import test from 'node:test';
import assert from 'node:assert/strict';
import {fetchProjectReadme} from '../site/src/project-api.mjs';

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
