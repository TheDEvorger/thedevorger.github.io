import test from 'node:test';
import assert from 'node:assert/strict';
import {normalize, parseSnapshot, selectRepos, isFreshSnapshot} from '../site/src/model.mjs';
import {locales} from '../site/src/i18n.mjs';

test('reject private, foreign and unsafe repository names', () => {
  for (const repo of [null, {name: 'x', private: true}, {name: 'x', private: 'true'},
    {name: '../x'}, {name: '..'}, {name: '.'}, {name: 'x'.repeat(101)},
    {name: 'x', owner: {login: 'other'}}, {name: 'x', owner: {login: 4}}, {name: 'x', owner: null}]) {
    assert.equal(normalize(repo), null);
  }
  assert.ok(normalize({name: 'x'.repeat(100)}));
});

test('construct trusted URL and preserve unknown counts and dates', () => {
  const repo = normalize({name: 'A.B', html_url: 'javascript:bad', stargazers_count: -1,
    forks_count: 1.5, updated_at: 'invalid'});
  assert.equal(repo.url, 'https://github.com/TheDEvorger/A.B');
  assert.equal(repo.stars, null);
  assert.equal(repo.forks, null);
  assert.equal(repo.updated, null);
  assert.equal(normalize({name: 'Zero', stargazers_count: 0}).stars, 0);
});

test('filter and sort with unknown values and stable name ties', () => {
  const repos = [normalize({name: 'B', language: 'C#', stargazers_count: 2}),
    normalize({name: 'A', language: 'C#', stargazers_count: 5}), normalize({name: 'C', language: 'JS'})];
  assert.deepEqual(selectRepos(repos, {language: 'C#', sort: 'stars'}).map(repo => repo.name), ['A', 'B']);
  assert.equal(selectRepos(repos, {query: ' js '}).length, 1);
  assert.deepEqual(selectRepos(repos, {sort: 'updated'}).map(repo => repo.name), ['A', 'B', 'C']);
  assert.deepEqual(selectRepos(repos, {sort: 'stars'}).map(repo => repo.name), ['A', 'B', 'C']);
  assert.deepEqual(repos.map(repo => repo.name), ['B', 'A', 'C']);
});

test('snapshot validates profile, dates and completeness', () => {
  const raw = {kind: 'snapshot', complete: true, repos: [{name: 'A'}],
    profile: {public_repos: 1, followers: 0, email: 'private@example.invalid'}, fetchedAt: '2026-12-05T01:00:00Z'};
  const parsed = parseSnapshot(raw);
  assert.equal(parsed.complete, true);
  assert.deepEqual(parsed.profile, {public_repos: 1, followers: 0});
  assert.equal(parsed.fetchedAt, '2026-12-05T01:00:00.000Z');
  assert.equal(parseSnapshot({...raw, profile: {public_repos: 2}}).complete, false);
  assert.equal(parseSnapshot({...raw, kind: 'starter'}).complete, false);
  assert.equal(parseSnapshot({...raw, kind: 'invalid'}).kind, 'starter');
  assert.deepEqual(parseSnapshot({...raw, profile: {public_repos: -1, followers: '0'}}).profile,
    {public_repos: null, followers: null});
  assert.equal(parseSnapshot({...raw, profile: null}).complete, false);
  assert.equal(parseSnapshot({...raw, fetchedAt: 'invalid'}).fetchedAt, null);
  assert.throws(() => parseSnapshot({repos: null}), /Invalid snapshot/);
});

test('snapshot de-duplicates names without claiming filtered catalogues are complete', () => {
  const parsed = parseSnapshot({kind: 'snapshot', complete: true,
    profile: {public_repos: 1}, repos: [{name: 'Example'}, {name: 'example'}, {name: 'Private', private: true}]});
  assert.deepEqual(parsed.repos.map(repo => repo.name), ['Example']);
  assert.equal(parsed.complete, false);
  assert.equal(parseSnapshot({repos: [], kind: 'starter'}).complete, false);
});

test('snapshot freshness rejects missing, invalid, future and expired dates', () => {
  const now = Date.parse('2026-12-05T12:00:00Z');
  const snapshot = offset => ({fetchedAt: new Date(now + offset).toISOString()});
  assert.equal(isFreshSnapshot(snapshot(0), now), true);
  assert.equal(isFreshSnapshot(snapshot(-24 * 3600 * 1000), now), true);
  assert.equal(isFreshSnapshot(snapshot(-24 * 3600 * 1000 - 1), now), false);
  assert.equal(isFreshSnapshot(snapshot(1), now), false);
  for (const value of [null, {}, {fetchedAt: null}, {fetchedAt: ''}, {fetchedAt: 'invalid'}, {fetchedAt: 0}]) {
    assert.equal(isFreshSnapshot(value, now), false);
  }
  assert.equal(isFreshSnapshot(snapshot(0), NaN), false);
});

test('locale keys match', () => {
  for (const locale of Object.values(locales)) assert.deepEqual(Object.keys(locale).sort(), Object.keys(locales.en).sort());
});
