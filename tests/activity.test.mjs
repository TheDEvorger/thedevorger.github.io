import test from 'node:test';
import assert from 'node:assert/strict';
import {fetchPublicActivity, summarizeActivity, activityCategory} from '../site/src/activity.mjs';

const now = Date.parse('2026-12-05T12:00:00Z');
const options = {now, allowedRepos: [{name: 'Example'}]};
const rawEvent = (id = '1', type = 'PushEvent', offset = -3600000) => ({
  id, type, actor: {login: 'TheDEvorger'}, public: true,
  repo: {name: 'TheDEvorger/Example', url: 'javascript:alert(1)'},
  created_at: new Date(now + offset).toISOString(),
  payload: {size: 9999, commits: [{message: 'Untrusted payload'}]}, html_url: 'https://attacker.invalid'
});
function api(responses, calls = []) {
  return async (url, fetchOptions) => {
    calls.push({url, options: fetchOptions});
    const next = responses.shift();
    if (next instanceof Error) throw next;
    return next instanceof Response ? next : new Response(JSON.stringify(next));
  };
}

test('public activity returns only the safe event contract and trusted owner repository links', async () => {
  const calls = [];
  const result = await fetchPublicActivity({...options, fetchImpl: api([[rawEvent()]], calls)});
  assert.deepEqual(result.events, [{id: '1', type: 'PushEvent', createdAt: '2026-12-05T11:00:00.000Z',
    repo: 'TheDEvorger/Example', url: 'https://github.com/TheDEvorger/Example'}]);
  assert.equal(result.fetchedAt, '2026-12-05T12:00:00.000Z');
  assert.equal(result.complete, false);
  assert.deepEqual(result.coverage, {oldest: '2026-12-05T11:00:00.000Z', newest: '2026-12-05T11:00:00.000Z', limited: false});
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://api.github.com/users/TheDEvorger/events/public?per_page=100&page=1');
  assert.equal(calls[0].options.credentials, 'omit');
  assert.equal(calls[0].options.redirect, 'error');
  assert.equal(calls[0].options.headers.Authorization, undefined);
  assert.equal(calls[0].options.headers['X-GitHub-Api-Version'], '2026-03-10');
  assert.ok(calls[0].options.signal instanceof AbortSignal);
  assert.equal(JSON.stringify(result).includes('Untrusted payload'), false);
});

test('empty activity has zero groups and no history completeness claim', async () => {
  const result = await fetchPublicActivity({...options, fetchImpl: api([[]])});
  assert.deepEqual(result.events, []);
  assert.deepEqual(result.coverage, {oldest: null, newest: null, limited: false});
  assert.equal(result.complete, false);
  assert.deepEqual(summarizeActivity(result.events), ['pushes', 'pullrequests', 'issues', 'releases', 'other']
    .map(key => ({key, count: 0})));
});

test('private, foreign actors, foreign/deleted repositories and malformed fields are excluded', async () => {
  const rows = [{...rawEvent(), public: false}, {...rawEvent(), public: 'true'},
    {...rawEvent(), actor: {login: 'someone'}}, {...rawEvent(), actor: {login: null}},
    {...rawEvent(), repo: {name: 'Other/Example'}}, {...rawEvent(), repo: {name: 'TheDEvorger/Deleted'}},
    {...rawEvent(), repo: {name: 'TheDEvorger/../Example'}}, {...rawEvent(), repo: {name: 'TheDEvorger/%2e%2e'}},
    {...rawEvent(), repo: {name: 'TheDEvorger/..'}}, {...rawEvent(), id: 'javascript:bad'},
    {...rawEvent(), id: -1}, {...rawEvent(), type: '<script>'}, null, rawEvent('2')];
  const result = await fetchPublicActivity({...options, fetchImpl: api([rows])});
  assert.deepEqual(result.events.map(event => event.id), ['2']);
  assert.equal(result.coverage.limited, true);
});

test('allowlist is required and validated before requests; absent repositories never appear', async () => {
  const fetchImpl = () => assert.fail('Unexpected request');
  await assert.rejects(fetchPublicActivity({fetchImpl}), /allowlist required/);
  for (const allowedRepos of [[{name: 'Private', private: true}], ['../Example'], [{name: 'Example', owner: {login: 'other'}}]]) {
    await assert.rejects(fetchPublicActivity({fetchImpl, allowedRepos}), /Invalid public repository allowlist/);
  }
  const excluded = await fetchPublicActivity({now, allowedRepos: [], fetchImpl: api([[rawEvent()]])});
  assert.deepEqual(excluded.events, []);
  assert.equal(excluded.coverage.limited, true);
});

test('dates outside the 30-day window, future dates and malformed timestamps are excluded', async () => {
  const rows = [{...rawEvent(), created_at: 'not-a-date'}, {...rawEvent(), created_at: null},
    {...rawEvent(), created_at: '2026-11-31T12:00:00Z'}, {...rawEvent(), created_at: '2026-12-05T24:00:00Z'},
    rawEvent('1', 'PushEvent', 1), rawEvent('2', 'PushEvent', -30 * 24 * 3600 * 1000 - 1),
    rawEvent('3', 'PushEvent', -30 * 24 * 3600 * 1000), rawEvent('4', 'PushEvent', 0)];
  const result = await fetchPublicActivity({...options, fetchImpl: api([rows])});
  assert.deepEqual(result.events.map(event => event.id), ['4', '3']);
  assert.equal(result.coverage.oldest, '2026-11-05T12:00:00.000Z');
  assert.equal(result.coverage.newest, '2026-12-05T12:00:00.000Z');
  assert.equal(result.coverage.limited, true);
  for (const invalid of [NaN, Infinity, '2026-12-05', 9e20]) {
    await assert.rejects(fetchPublicActivity({...options, now: invalid, fetchImpl: () => assert.fail('Unexpected request')}), /Invalid activity clock/);
  }
});

test('event IDs deduplicate across page boundaries and public owner spelling is case insensitive', async () => {
  const first = Array.from({length: 100}, (_, index) => rawEvent(String(index)));
  const second = [rawEvent('0'), {...rawEvent(100), actor: {login: 'thedevorger'}, repo: {name: 'thedevorger/example'}}];
  const result = await fetchPublicActivity({now, allowedRepos: ['Example'], fetchImpl: api([first, second])});
  assert.equal(result.events.length, 101);
  assert.equal(result.coverage.limited, true);
  assert.equal(result.events.find(event => event.id === '100').repo, 'TheDEvorger/Example');
});

test('activity pagination never exceeds 300 rows or three pages', async () => {
  const pages = Array.from({length: 3}, (_, page) => Array.from({length: 100}, (_, index) => rawEvent(String(page * 100 + index))));
  const calls = [];
  const result = await fetchPublicActivity({...options, fetchImpl: api(pages, calls)});
  assert.equal(calls.length, 3);
  assert.equal(result.events.length, 300);
  assert.equal(result.coverage.limited, true);
  assert.equal(result.complete, false);
});

test('malformed schema, remote errors, invalid JSON and later-page errors propagate', async () => {
  for (const invalid of [null, {}, 'events', Array.from({length: 101}, (_, index) => rawEvent(String(index)))]) {
    await assert.rejects(fetchPublicActivity({...options, fetchImpl: api([invalid])}), /Invalid GitHub activity response/);
  }
  for (const status of [403, 404, 429, 500]) {
    await assert.rejects(fetchPublicActivity({...options, fetchImpl: api([new Response('', {status})])}), new RegExp(`HTTP ${status}`));
  }
  await assert.rejects(fetchPublicActivity({...options, fetchImpl: api([new Response('{')])}), SyntaxError);
  await assert.rejects(fetchPublicActivity({...options, fetchImpl: api([new TypeError('Network failure')])}), /Network failure/);
  const first = Array.from({length: 100}, (_, index) => rawEvent(String(index)));
  await assert.rejects(fetchPublicActivity({...options, fetchImpl: api([first, new Response('', {status: 500})])}), /HTTP 500/);
});

test('streamed and advertised response bytes are capped at 1MiB and invalid UTF-8 rejects', async () => {
  for (const response of [new Response('{}', {headers: {'content-length': String(1024 * 1024 + 1)}}),
    new Response(' '.repeat(1024 * 1024 + 1))]) {
    await assert.rejects(fetchPublicActivity({...options, fetchImpl: api([response])}), /size limit/);
  }
  await assert.rejects(fetchPublicActivity({...options, fetchImpl: api([new Response(new Uint8Array([255]))])}), TypeError);
});

test('caller cancellation is honored before any request and signals remain shared across pages', async () => {
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(fetchPublicActivity({...options, signal: controller.signal,
    fetchImpl: () => assert.fail('Unexpected canceled request')}), {name: 'AbortError'});
  const calls = [];
  const first = Array.from({length: 100}, (_, index) => rawEvent(String(index)));
  await fetchPublicActivity({...options, fetchImpl: api([first, []], calls)});
  assert.equal(calls[0].options.signal, calls[1].options.signal);
});

test('summary counts events once, never payload commits or comments as primary actions', () => {
  const types = ['PushEvent', 'PullRequestEvent', 'IssuesEvent', 'ReleaseEvent', 'IssueCommentEvent',
    'PullRequestReviewEvent', 'PullRequestReviewCommentEvent', 'CreateEvent', 'FutureEvent'];
  const events = types.map((type, index) => ({id: String(index), type, payload: {commits: Array(100)}}));
  const result = summarizeActivity([...events, events[0], {id: null, type: 'PushEvent'}, null]);
  assert.deepEqual(result, [{key: 'pushes', count: 1}, {key: 'pullrequests', count: 1},
    {key: 'issues', count: 1}, {key: 'releases', count: 1}, {key: 'other', count: 5}]);
  assert.throws(() => summarizeActivity(null), /Invalid activity events/);
});

test('activity categories are shared between row labels and summaries with a safe unknown fallback', () => {
  for (const [type, category] of Object.entries({PushEvent: 'pushes', PullRequestEvent: 'pullrequests',
    IssuesEvent: 'issues', ReleaseEvent: 'releases'})) assert.equal(activityCategory(type), category);
  for (const type of ['IssueCommentEvent', 'PullRequestReviewEvent', 'PullRequestReviewCommentEvent',
    'FutureEvent', 'constructor', '__proto__', null, {}, undefined]) assert.equal(activityCategory(type), 'other');
});
