import test from 'node:test';
import assert from 'node:assert/strict';
import {fetchGithub, loadSnapshot} from '../site/src/github.mjs';

const repository = name => ({name, private: false, owner: {login: 'TheDEvorger'}, stargazers_count: 1});
const response = data => new Response(JSON.stringify(data));

test('public API pagination, filter, safe snapshot fields and partial disclosure', async t => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push({url, options});
    if (!url.includes('/repos?')) return response({public_repos: 101, followers: 8, email: 'private@example.invalid'});
    if (url.endsWith('page=1')) return response(Array.from({length: 100}, (_, index) => repository('Repo' + index)));
    return response([{...repository('Private'), private: true}, {...repository('Other'), owner: {login: 'other'}},
      {...repository('Last'), owner: {login: 'thedevorger'}}]);
  });
  const output = await fetchGithub();
  assert.equal(calls.length, 3);
  assert.equal(output.repos.length, 101);
  assert.equal(output.complete, false);
  assert.deepEqual(output.profile, {public_repos: 101, followers: 8});
  assert.equal(output.repos.at(-1).name, 'Last');
  assert.equal(output.repos[0].owner, undefined);
  for (const {options} of calls) {
    assert.equal(options.credentials, 'omit');
    assert.equal(options.redirect, 'error');
    assert.equal(options.headers['X-GitHub-Api-Version'], '2026-03-10');
    assert.equal(options.headers.Authorization, undefined);
    assert.ok(options.signal instanceof AbortSignal);
  }
});

test('complete public pagination and exact 100-row boundary', async t => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async url => {
    calls.push(url);
    return response(!url.includes('/repos?') ? {public_repos: 100, followers: 0}
      : url.endsWith('page=1') ? Array.from({length: 100}, (_, index) => repository('Repo' + index)) : []);
  });
  const output = await fetchGithub();
  assert.equal(output.complete, true);
  assert.equal(output.repos.length, 100);
  assert.equal(calls.length, 3);
});

test('20-page hard limit stays partial even when profile count matches', async t => {
  let pages = 0;
  t.mock.method(globalThis, 'fetch', async url => {
    if (!url.includes('/repos?')) return response({public_repos: 2000});
    pages++;
    return response(Array.from({length: 100}, (_, index) => repository(`Repo-${pages}-${index}`)));
  });
  const output = await fetchGithub();
  assert.equal(pages, 20);
  assert.equal(output.repos.length, 2000);
  assert.equal(output.complete, false);
});

test('deduplication, unsafe entries, unknown counts and profile mismatch stay partial', async t => {
  let profile = {public_repos: 1, followers: -1};
  let repos = [repository('Example'), repository('example'), repository('../bad'), null, {name: 'Unverified'}];
  t.mock.method(globalThis, 'fetch', async url => response(url.includes('/repos?') ? repos : profile));
  const output = await fetchGithub();
  assert.deepEqual(output.repos.map(repo => repo.name), ['Example']);
  assert.equal(output.complete, false);
  assert.equal(output.profile.followers, null);
  repos = [repository('Example')];
  profile = {public_repos: 2};
  assert.equal((await fetchGithub()).complete, false);
  profile = {public_repos: '1'};
  assert.equal((await fetchGithub()).profile.public_repos, null);
  assert.equal((await fetchGithub()).complete, false);
});

test('API failures and failures after an earlier page propagate without partial success', async t => {
  let requests = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    requests++;
    if (requests === 1) return response({public_repos: 101});
    if (requests === 2) return response(Array.from({length: 100}, (_, index) => repository('Repo' + index)));
    return {ok: false, status: 500};
  });
  await assert.rejects(fetchGithub(), /HTTP 500/);
  assert.equal(requests, 3);
  t.mock.method(globalThis, 'fetch', async () => ({ok: false, status: 403}));
  await assert.rejects(fetchGithub(), /HTTP 403/);
  t.mock.method(globalThis, 'fetch', async () => { throw new DOMException('Timed out', 'TimeoutError'); });
  await assert.rejects(fetchGithub(), {name: 'TimeoutError'});
});

test('malformed profile, repository page and JSON responses reject', async t => {
  let profile = null;
  let repos = {};
  t.mock.method(globalThis, 'fetch', async url => response(url.includes('/repos?') ? repos : profile));
  for (const invalid of [null, [], 'profile', {login: 'other'}]) {
    profile = invalid;
    await assert.rejects(fetchGithub(), /Invalid GitHub profile/);
  }
  profile = {public_repos: 0};
  await assert.rejects(fetchGithub(), /Invalid repository response/);
  repos = Array.from({length: 101}, (_, index) => repository('Repo' + index));
  await assert.rejects(fetchGithub(), /Invalid repository response/);
  t.mock.method(globalThis, 'fetch', async () => new Response('{invalid json'));
  await assert.rejects(fetchGithub(), /Invalid JSON/);
});

test('optional CI token stays only in API request headers, never snapshot data', async t => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push(options);
    return response(url.includes('/repos?') ? [] : {public_repos: 0});
  });
  const output = await fetchGithub('test-token');
  assert.equal(calls[0].headers.Authorization, 'Bearer test-token');
  assert.equal(JSON.stringify(output).includes('test-token'), false);
  assert.equal(output.complete, true);
});

test('snapshot loader rejects network/format errors and normalizes valid data', async t => {
  t.mock.method(globalThis, 'fetch', async () => ({ok: false, status: 404}));
  await assert.rejects(loadSnapshot(), /Snapshot unavailable/);
  t.mock.method(globalThis, 'fetch', async () => response({repos: null}));
  await assert.rejects(loadSnapshot(), /Invalid snapshot/);
  t.mock.method(globalThis, 'fetch', async () => response({kind: 'snapshot', repos: [], complete: true, profile: {public_repos: 0}}));
  assert.equal((await loadSnapshot()).complete, true);
});

test('catalogue and snapshot stream budgets, cancellation and a shared deadline are enforced', async t => {
  const signals = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    signals.push(options.signal);
    return response(url.includes('/repos?') ? [] : {public_repos: 0});
  });
  await fetchGithub();
  assert.equal(signals[0], signals[1]);
  t.mock.method(globalThis, 'fetch', async () => new Response('{}', {headers: {'content-length': String(5 * 1024 * 1024)}}));
  await assert.rejects(fetchGithub(), /size limit/);
  await assert.rejects(loadSnapshot(), /size limit/);
  const controller = new AbortController(); controller.abort();
  const options = {signal: controller.signal, fetchImpl: () => assert.fail('Canceled request continued')};
  await assert.rejects(fetchGithub(undefined, options), {name: 'AbortError'});
  await assert.rejects(loadSnapshot(options), {name: 'AbortError'});
});

test('catalogue rate limits retain Retry-After metadata for a controlled user retry', async t => {
  t.mock.method(globalThis, 'fetch', async () => new Response('', {status: 429, headers: {'retry-after': '120'}}));
  const start = Date.now();
  await assert.rejects(fetchGithub(), error => error.status === 429 && error.rateLimited === true && error.retryAt >= start + 120000);
});
