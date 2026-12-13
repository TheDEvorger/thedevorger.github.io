import test from 'node:test';
import assert from 'node:assert/strict';
import {fetchProjectReadme, assertGithubRequestAllowed, observeGithubError} from '../site/src/project-api.mjs';
import {fetchGithub} from '../site/src/github.mjs';
import {fetchProjectReleases} from '../site/src/releases.mjs';
import {fetchPublicActivity} from '../site/src/activity.mjs';

const metadata = {name: 'Example', private: false, owner: {login: 'TheDEvorger'}, default_branch: 'main'};
const content = '# Ałek’ryŧhæ\n<script>alert(1)</script>\n';
const readme = {
  type: 'file', encoding: 'base64', path: 'docs/README.md',
  size: Buffer.byteLength(content), content: Buffer.from(content).toString('base64'),
  html_url: 'javascript:alert(1)', download_url: 'https://attacker.invalid/README.md'
};

function api(responses, calls = []) {
  return async (url, options) => {
    calls.push({url, options});
    const next = responses.shift();
    if (next instanceof Error) throw next;
    if (next instanceof Response) return next;
    return new Response(JSON.stringify(next), {headers: {'content-type': 'application/json'}});
  };
}

test('fetches verified public README as UTF-8 text and constructs source URL', async () => {
  const calls = [];
  const result = await fetchProjectReadme('Example', {fetchImpl: api([metadata, {...readme, content: readme.content + '\n'}], calls)});
  assert.equal(result.text, content);
  assert.equal(result.path, 'docs/README.md');
  assert.equal(result.defaultBranch, 'main');
  assert.equal(result.htmlUrl, 'https://github.com/TheDEvorger/Example/blob/main/docs/README.md');
  assert.equal(calls[1].url, 'https://api.github.com/repos/TheDEvorger/Example/readme?ref=main');
  for (const {options} of calls) {
    assert.equal(options.credentials, 'omit');
    assert.equal(options.redirect, 'error');
    assert.equal(options.headers['X-GitHub-Api-Version'], '2026-03-10');
    assert.equal(options.headers.Authorization, undefined);
    assert.ok(options.signal instanceof AbortSignal);
  }
});

test('rejects hostile names before making any request', async () => {
  for (const name of ['..', '.', '../Example', 'Example/name', 'https://evil.invalid', '%2e', '', null, 'x'.repeat(101)]) {
    await assert.rejects(fetchProjectReadme(name, {fetchImpl: () => assert.fail('Unexpected request')}), /Invalid repository name/);
  }
});

test('rejects private, foreign, missing ownership and mismatched repositories before README request', async () => {
  for (const alteration of [
    {private: true}, {private: undefined}, {owner: {login: 'other'}}, {owner: null},
    {name: 'Different'}, {visibility: 'private'}, {default_branch: ''}, {default_branch: '\nmain'}, null
  ]) {
    const calls = [];
    await assert.rejects(fetchProjectReadme('Example', {fetchImpl: api([alteration === null ? null : {...metadata, ...alteration}], calls)}), /verified public/);
    assert.equal(calls.length, 1);
  }
});

test('404 README is absent; missing repository and remote errors propagate', async () => {
  assert.equal(await fetchProjectReadme('Example', {fetchImpl: api([metadata, new Response('', {status: 404})])}), null);
  for (const status of [403, 404, 429, 500]) {
    await assert.rejects(fetchProjectReadme('Example', {fetchImpl: api([new Response('', {status})])}), new RegExp(`HTTP ${status}`));
  }
  await assert.rejects(fetchProjectReadme('Example', {fetchImpl: api([metadata, new Response('', {status: 403})])}), /HTTP 403/);
  await assert.rejects(fetchProjectReadme('Example', {fetchImpl: api([new TypeError('Network failure')])}), /Network failure/);
});

test('rejects malformed Base64, non-UTF8, unsafe path, wrong type and size', async () => {
  for (const alteration of [
    {encoding: 'none'}, {type: 'symlink'}, {content: '!!!!'}, {content: 'QQ'},
    {content: 'QR==', size: 1}, {content: '/w==', size: 1}, {size: -1},
    {size: 512 * 1024 + 1}, {size: 1}, {path: '../README.md'},
    {path: '/README.md'}, {path: 'docs\\README.md'}, {path: 'README\u0000.md'}
  ]) {
    await assert.rejects(fetchProjectReadme('Example', {fetchImpl: api([metadata, {...readme, ...alteration}])}));
  }
});

test('rejects oversized JSON by advertised and streamed size', async () => {
  const advertised = new Response('{}', {headers: {'content-length': String(1024 * 1024)}});
  await assert.rejects(fetchProjectReadme('Example', {fetchImpl: api([metadata, advertised])}), /size limit/);
  const streamed = new Response(' '.repeat(768 * 1024 + 1));
  await assert.rejects(fetchProjectReadme('Example', {fetchImpl: api([metadata, streamed])}), /size limit/);
});

test('allows empty README and case insensitive public identity; safely encodes branch and path', async () => {
  const result = await fetchProjectReadme('Example', {fetchImpl: api([
    {...metadata, name: 'example', owner: {login: 'thedevorger'}, default_branch: 'feature/docs'},
    {...readme, content: '', size: 0, path: 'docs/READ ME.md'}
  ])});
  assert.equal(result.text, '');
  assert.equal(result.htmlUrl, 'https://github.com/TheDEvorger/Example/blob/feature%2Fdocs/docs/READ%20ME.md');
});

test('passes caller cancellation combined with bounded timeout', async () => {
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(fetchProjectReadme('Example', {signal: controller.signal, fetchImpl: async (_url, {signal}) => {
    signal.throwIfAborted();
    assert.fail('Canceled request continued');
  }}), {name: 'AbortError'});
});

test('shared GitHub cooldown survives project reopening and suppresses other API workflows', async () => {
  let calls = 0;
  let retryAt;
  const fetchImpl = async () => { calls++; return new Response('', {status: 429, headers: {'retry-after': '120'}}); };
  await assert.rejects(fetchProjectReadme('Example', {fetchImpl}), error => {
    retryAt = error.retryAt; return error.status === 429 && error.rateLimited && !error.cooldown;
  });
  for (const request of [
    () => fetchProjectReadme('Example', {fetchImpl}),
    () => fetchProjectReadme('Different', {fetchImpl}),
    () => fetchGithub(undefined, {fetchImpl}),
    () => fetchProjectReleases('Example', {fetchImpl}),
    () => fetchPublicActivity({fetchImpl, allowedRepos: ['Example']})
  ]) {
    await assert.rejects(request(), error => error.cooldown === true && error.status === 429 && error.retryAt === retryAt);
  }
  assert.equal(calls, 1, 'Reopening or switching panels must not bypass Retry-After');
  const independent = await fetchProjectReadme('Example', {fetchImpl: api([metadata, readme])});
  assert.equal(independent.text, content, 'Unrelated transport identities remain isolated');
  assertGithubRequestAllowed(fetchImpl, retryAt);
  await assert.rejects(fetchProjectReadme('Example', {fetchImpl}), error => error.status === 429 && !error.cooldown);
  assert.equal(calls, 2, 'The transport is called again after the recorded cooldown expires');
});

test('shared cooldown cannot be shortened, expires without waiting, and leaves ordinary 403 requests alone', async () => {
  const fetchImpl = () => {};
  const now = 1000000;
  observeGithubError({status: 403, rateLimited: true, retryAt: now + 300000}, fetchImpl, now);
  observeGithubError({status: 429, rateLimited: true, retryAt: now + 60000}, fetchImpl, now);
  assert.throws(() => assertGithubRequestAllowed(fetchImpl, now + 120000), error => error.status === 403 && error.retryAt === now + 300000);
  assert.doesNotThrow(() => assertGithubRequestAllowed(fetchImpl, now + 300000));
  let calls = 0;
  const forbidden = async () => { calls++; return new Response('', {status: 403}); };
  for (let attempt = 0; attempt < 2; attempt++) {
    await assert.rejects(fetchProjectReadme('Example', {fetchImpl: forbidden}), error => error.status === 403 && !error.rateLimited && !error.cooldown);
  }
  assert.equal(calls, 2);
});
