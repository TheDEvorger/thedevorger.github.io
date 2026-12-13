import test from 'node:test';
import assert from 'node:assert/strict';
import {fetchProjectReleases} from '../site/src/releases.mjs';

const metadata = {name: 'Example', private: false, owner: {login: 'TheDEvorger'}, default_branch: 'main'};
const asset = (name = 'app.zip', tag = 'v1') => ({name, state: 'uploaded', size: 42, download_count: 0,
  browser_download_url: `https://github.com/TheDEvorger/Example/releases/download/${encodeURIComponent(tag)}/${encodeURIComponent(name)}`});
const release = (tag = 'v1') => ({tag_name: tag, name: 'Version ' + tag, draft: false, prerelease: false,
  published_at: '2026-12-05T12:00:00Z', html_url: `https://github.com/TheDEvorger/Example/releases/tag/${encodeURIComponent(tag)}`,
  assets: [asset('app.zip', tag)]});
function api(responses, calls = []) {
  return async (url, options) => {
    calls.push({url, options});
    const next = responses.shift();
    if (next instanceof Error) throw next;
    return next instanceof Response ? next : new Response(JSON.stringify(next));
  };
}

test('release catalogue verifies owner and returns bounded metadata without downloading files', async () => {
  const calls = [];
  const result = await fetchProjectReleases('Example', {fetchImpl: api([metadata, [release()]], calls)});
  assert.deepEqual(result.releases, [{tag: 'v1', name: 'Version v1',
    url: 'https://github.com/TheDEvorger/Example/releases/tag/v1',
    publishedAt: '2026-12-05T12:00:00.000Z', prerelease: false,
    assets: [{name: 'app.zip', url: 'https://github.com/TheDEvorger/Example/releases/download/v1/app.zip', size: 42, downloads: 0}]}]);
  assert.equal(result.complete, true);
  assert.ok(Number.isFinite(Date.parse(result.fetchedAt)));
  assert.equal(calls.length, 2);
  assert.equal(calls[1].url, 'https://api.github.com/repos/TheDEvorger/Example/releases?per_page=100&page=1');
  for (const {options} of calls) {
    assert.equal(options.credentials, 'omit');
    assert.equal(options.redirect, 'error');
    assert.equal(options.headers.Authorization, undefined);
    assert.equal(options.headers['X-GitHub-Api-Version'], '2026-03-10');
  }
});

test('empty release list is complete while missing repos and release failures propagate', async () => {
  assert.deepEqual((await fetchProjectReleases('Example', {fetchImpl: api([metadata, []])})).releases, []);
  for (const status of [403, 404, 429, 500]) {
    await assert.rejects(fetchProjectReleases('Example', {fetchImpl: api([metadata, new Response('', {status})])}), new RegExp(`HTTP ${status}`));
  }
  await assert.rejects(fetchProjectReleases('Example', {fetchImpl: api([new Response('', {status: 404})])}), /HTTP 404/);
});

test('private and foreign projects are rejected before release request', async () => {
  for (const alteration of [{private: true}, {owner: {login: 'other'}}, {name: 'Different'}, {visibility: 'private'}]) {
    const calls = [];
    await assert.rejects(fetchProjectReleases('Example', {fetchImpl: api([{...metadata, ...alteration}], calls)}), /verified public/);
    assert.equal(calls.length, 1);
  }
  await assert.rejects(fetchProjectReleases('../Example', {fetchImpl: () => assert.fail('Unexpected request')}), /Invalid repository name/);
});

test('draft, private, unsafe URLs, duplicate tags and malformed rows are dropped and disclosed', async () => {
  const urls = ['javascript:alert(1)', 'https://evil.invalid/TheDEvorger/Example/releases/tag/v1',
    'https://github.com/other/Example/releases/tag/v1', 'https://github.com/TheDEvorger/Other/releases/tag/v1',
    'https://user:pass@github.com/TheDEvorger/Example/releases/tag/v1',
    'https://github.com/TheDEvorger/Example/releases/tag/v1?download=1',
    'https://github.com/TheDEvorger/Example/releases/tag/v1#x',
    'https://github.com/TheDEvorger/Example/releases/tag/%2e%2e/v1'];
  const rows = [{...release(), draft: true}, {...release(), private: true}, release('invalid tag'), null,
    ...urls.map(html_url => ({...release(), html_url})), release(), release()];
  const result = await fetchProjectReleases('Example', {fetchImpl: api([metadata, rows])});
  assert.equal(result.releases.length, 1);
  assert.equal(result.complete, false);
});

test('untrusted, traversing, unuploaded and duplicate asset links never reach the catalogue', async () => {
  const urls = ['https://evil.invalid/file.zip', 'http://github.com/TheDEvorger/Example/releases/download/v1/app.zip',
    'https://github.com/Other/Example/releases/download/v1/app.zip',
    'https://github.com/TheDEvorger/Example/releases/download/v2/app.zip',
    'https://github.com/TheDEvorger/Example/releases/download/v1/../app.zip',
    'https://github.com/TheDEvorger/Example/releases/download/v1/%2e%2e/app.zip',
    'https://github.com/TheDEvorger/Example/releases/download/v1/%252e%252e/app.zip',
    'https://github.com/TheDEvorger/Example/releases/download/v1/app.zip?x=1',
    'https://github.com/TheDEvorger/Example/releases/download/v1/app.zip#x',
    'https://github.com@evil.invalid/TheDEvorger/Example/releases/download/v1/app.zip'];
  const row = {...release(), assets: [...urls.map(browser_download_url => ({...asset(), browser_download_url})),
    {...asset(), state: 'new'}, {...asset(), name: '../app.zip'}, asset(), asset()]};
  const result = await fetchProjectReleases('Example', {fetchImpl: api([metadata, [row]])});
  assert.equal(result.releases[0].assets.length, 1);
  assert.equal(result.complete, false);
});

test('prerelease, tag slashes and unknown asset counts remain explicit', async () => {
  const row = {...release('preview/v2'), prerelease: true, published_at: 'invalid', name: null,
    assets: [{...asset('app.zip', 'preview/v2'), size: -1, download_count: '0'}]};
  const result = await fetchProjectReleases('Example', {fetchImpl: api([metadata, [row]])});
  assert.equal(result.complete, true);
  assert.equal(result.releases[0].prerelease, true);
  assert.equal(result.releases[0].name, 'preview/v2');
  assert.equal(result.releases[0].publishedAt, null);
  assert.equal(result.releases[0].assets[0].size, null);
  assert.equal(result.releases[0].assets[0].downloads, null);
});

test('Unicode filenames and encoded spaces remain usable trusted links', async () => {
  const row = {...release(), assets: [asset('Ałek’ryŧhæ setup.zip'), asset('Setup App.exe')]};
  const result = await fetchProjectReleases('Example', {fetchImpl: api([metadata, [row]])});
  assert.equal(result.complete, true);
  assert.equal(result.releases[0].assets[0].name, 'Ałek’ryŧhæ setup.zip');
  assert.equal(result.releases[0].assets[0].url,
    'https://github.com/TheDEvorger/Example/releases/download/v1/A%C5%82ek%E2%80%99ry%C5%A7h%C3%A6%20setup.zip');
  assert.equal(result.releases[0].assets[1].url,
    'https://github.com/TheDEvorger/Example/releases/download/v1/Setup%20App.exe');
});

test('release pagination fetches final empty page at an exact boundary', async () => {
  const calls = [];
  const first = Array.from({length: 100}, (_, index) => release('v' + index));
  const result = await fetchProjectReleases('Example', {fetchImpl: api([metadata, first, []], calls)});
  assert.equal(result.complete, true);
  assert.equal(result.releases.length, 100);
  assert.equal(calls.length, 3);
});

test('five-page limit and global asset budget mark truncation incomplete', async () => {
  const pages = Array.from({length: 5}, (_, page) => Array.from({length: 100}, (_, index) => release(`v${page}-${index}`)));
  const calls = [];
  const result = await fetchProjectReleases('Example', {fetchImpl: api([metadata, ...pages], calls)});
  assert.equal(calls.length, 6);
  assert.equal(result.releases.length, 500);
  assert.equal(result.complete, false);
  const manyAssets = Array.from({length: 21}, (_, index) => ({...release('v' + index),
    assets: Array.from({length: 100}, (_, number) => asset(`file${number}.zip`, 'v' + index))}));
  const limited = await fetchProjectReleases('Example', {fetchImpl: api([metadata, manyAssets])});
  assert.equal(limited.releases.reduce((sum, row) => sum + row.assets.length, 0), 2000);
  assert.equal(limited.complete, false);
});

test('per-release asset budget, malformed list and second-page failure do not claim success', async () => {
  const row = {...release(), assets: Array.from({length: 101}, (_, index) => asset(`file${index}.zip`))};
  const limited = await fetchProjectReleases('Example', {fetchImpl: api([metadata, [row]])});
  assert.equal(limited.releases[0].assets.length, 100);
  assert.equal(limited.complete, false);
  await assert.rejects(fetchProjectReleases('Example', {fetchImpl: api([metadata, {}])}), /Invalid release response/);
  const first = Array.from({length: 100}, (_, index) => release('v' + index));
  await assert.rejects(fetchProjectReleases('Example', {fetchImpl: api([metadata, first, new Response('', {status: 500})])}), /HTTP 500/);
});

test('oversized responses and caller cancellation are bounded', async () => {
  await assert.rejects(fetchProjectReleases('Example', {fetchImpl: api([metadata,
    new Response('{}', {headers: {'content-length': String(2 * 1024 * 1024 + 1)}})])}), /size limit/);
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(fetchProjectReleases('Example', {signal: controller.signal, fetchImpl: async (_url, {signal}) => {
    signal.throwIfAborted();
  }}), {name: 'AbortError'});
});

test('publisher SHA-256 digests are preserved only when strictly valid, never invented', async () => {
  const digest = 'sha256:' + 'aB'.repeat(32);
  const row = {...release(), assets: [{...asset('valid.zip'), digest}, {...asset('invalid.zip'), digest: 'sha256:<script>'}, asset('unknown.zip')]};
  const result = await fetchProjectReleases('Example', {fetchImpl: api([metadata, [row]])});
  assert.equal(result.releases[0].assets[0].digest, digest.toLowerCase());
  assert.equal(result.releases[0].assets[1].digest, undefined);
  assert.equal(result.releases[0].assets[2].digest, undefined);
});
