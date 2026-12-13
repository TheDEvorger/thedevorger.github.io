import test from 'node:test';
import assert from 'node:assert/strict';
import {assetFormat, fetchForge, forgeRepositories, MAX_FORGE_PROJECTS, selectForge} from '../site/src/forge.mjs';
import {githubHttpError} from '../site/src/project-api.mjs';

const repo = name => ({name, url: `https://github.com/TheDEvorger/${name}`});
const catalogue = {releases: [{name: 'First release', tag: 'v1', assets: [{name: 'installer.zip'}]}], complete: true, fetchedAt: '2026-12-06T00:00:00.000Z'};

test('Forge only accepts current verified public catalogue identities, never supplied URLs', async () => {
  const invalid = [null, {...repo('Foreign'), owner: {login: 'other'}}, {...repo('Private'), private: true},
    {...repo('Spoof'), url: 'https://github.com@evil.invalid/TheDEvorger/Spoof'}, repo('../escape'), repo('One'), repo('One')];
  assert.deepEqual(forgeRepositories(invalid).map(row => row.name), ['One']);
  await assert.rejects(fetchForge([repo('One')], {project: 'Other', fetchReleases: () => assert.fail('Unexpected request')}), /verified public catalogue/);
});

test('Forge queues repositories serially and reports progress without startup requests', async () => {
  let active = 0;
  let maximum = 0;
  const calls = [];
  const progress = [];
  const result = await fetchForge([repo('Beta'), repo('Alpha')], {
    fetchReleases: async (name, {signal}) => {
      active++; maximum = Math.max(maximum, active); calls.push(name);
      assert.ok(signal instanceof AbortSignal);
      await Promise.resolve(); active--; return catalogue;
    }, onProgress: value => progress.push(value)
  });
  assert.deepEqual(calls, ['Alpha', 'Beta']);
  assert.equal(maximum, 1);
  assert.equal(result.complete, true);
  assert.equal(result.checked, 2);
  assert.equal(progress[0].projects.length, 1);
  assert.equal(progress[1].projects.length, 2);
});

test('Forge project selection and memory cache avoid repeat API requests', async () => {
  const cache = new Map();
  let calls = 0;
  const options = {project: 'Beta', cache, fetchReleases: async name => { calls++; assert.equal(name, 'Beta'); return catalogue; }};
  await fetchForge([repo('Alpha'), repo('Beta')], options);
  const result = await fetchForge([repo('Alpha'), repo('Beta')], options);
  assert.equal(calls, 1);
  assert.deepEqual(result.projects.map(row => row.repository), ['Beta']);
});

test('Forge hard catalogue limit is disclosed and the cache stays bounded', async () => {
  const repositories = Array.from({length: MAX_FORGE_PROJECTS + 2}, (_, i) => repo(`Repo${String(i).padStart(2, '0')}`));
  let calls = 0;
  const cache = new Map([['Old', catalogue]]);
  const result = await fetchForge(repositories, {cache, fetchReleases: async () => { calls++; return catalogue; }});
  assert.equal(calls, MAX_FORGE_PROJECTS);
  assert.equal(result.total, MAX_FORGE_PROJECTS + 2);
  assert.equal(result.limited, true);
  assert.equal(result.complete, false);
  assert.equal(cache.size, MAX_FORGE_PROJECTS);
  assert.equal(cache.has('Old'), false);
});

test('Forge stops immediately on rate limit and retains earlier verified results as partial', async () => {
  let calls = 0;
  const error = githubHttpError(new Response('', {status: 429, headers: {'retry-after': '120'}}), 1000);
  const result = await fetchForge([repo('A'), repo('B'), repo('C')], {fetchReleases: async () => {
    calls++; if (calls === 2) throw error; return catalogue;
  }});
  assert.equal(calls, 2);
  assert.equal(result.complete, false);
  assert.equal(result.stopped, true);
  assert.equal(result.projects.length, 1);
  assert.deepEqual(result.errors, [{repository: 'B', status: 429, rateLimited: true, retryAt: 121000}]);
});

test('Forge can report per-project server errors without converting them to empty releases', async () => {
  const result = await fetchForge([repo('A'), repo('B')], {fetchReleases: async name => {
    if (name === 'A') throw Object.assign(Error('server'), {status: 500});
    return {...catalogue, complete: false};
  }});
  assert.equal(result.projects.length, 1);
  assert.equal(result.errors[0].repository, 'A');
  assert.equal(result.complete, false);
  assert.equal(result.checked, 2);
});

test('Forge cancellation blocks queued and late results even when an adapter ignores the signal', async () => {
  const controller = new AbortController();
  let calls = 0;
  await assert.rejects(fetchForge([repo('A'), repo('B')], {signal: controller.signal, fetchReleases: async () => {
    calls++; controller.abort(); return catalogue;
  }}), {name: 'AbortError'});
  assert.equal(calls, 1);
  await assert.rejects(fetchForge([repo('A')], {signal: controller.signal, fetchReleases: () => assert.fail('Unexpected request')}), {name: 'AbortError'});
});

test('Forge has an aggregate DOM budget across repositories, rather than multiplying per-project limits', async () => {
  let calls = 0;
  const large = {...catalogue, releases: [{name: 'Large', tag: 'v1', assets: Array.from({length: 2000}, () => ({name: 'file.zip'}))}]};
  const result = await fetchForge([repo('A'), repo('B')], {fetchReleases: async () => { calls++; return large; }});
  assert.equal(calls, 1);
  assert.equal(result.complete, false);
  assert.equal(result.limited, true);
  assert.equal(result.projects[0].releases[0].assets.length, 2000);
});

test('Forge selectors search loaded repository, release, tag and filename without changing metadata', () => {
  const rows = [{...catalogue, repository: 'Alpha'}, {...catalogue, repository: 'Beta'}];
  for (const query of ['alpha', ' FIRST ', 'V1', 'installer.zip']) assert.ok(selectForge(rows, {project: 'Alpha', query}).length);
  assert.equal(selectForge(rows, {query: '<script>'}).length, 0);
  assert.equal(selectForge(rows, {project: 'Beta'}).length, 1);
  assert.equal(rows[0].releases[0].repository, undefined);
  assert.equal(assetFormat('App.EXE'), 'EXE');
  assert.equal(assetFormat('source.tar.gz'), 'TAR.GZ');
  assert.equal(assetFormat('setup.apk'), 'APK');
  assert.equal(assetFormat('installer.zip.exe.unknown'), null);
});

test('GitHub errors expose bounded rate metadata without remote body text or automatic retry', () => {
  const now = 1000000;
  const retry = githubHttpError(new Response('SECRET', {status: 403, headers: {
    'retry-after': '120', 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1300'
  }}), now);
  assert.equal(retry.status, 403);
  assert.equal(retry.rateLimited, true);
  assert.equal(retry.retryAt, 1300000);
  assert.equal(retry.message, 'GitHub HTTP 403');
  assert.equal(githubHttpError(new Response('', {status: 403}), now).rateLimited, false);
  assert.equal(githubHttpError(new Response('', {status: 429}), now).retryAt, now + 60000);
  assert.equal(githubHttpError(new Response('', {status: 429, headers: {'retry-after': '-1'}}), now).retryAt, now + 60000);
});
