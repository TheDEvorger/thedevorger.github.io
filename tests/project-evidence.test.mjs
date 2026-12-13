import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parseSnapshot} from '../site/src/model.mjs';
import {parseProjectEvidence, isProjectEvidence, loadProjectEvidence, summaryFor, evidenceTechnologies, renderProjectEvidence, EVIDENCE_MESSAGES} from '../site/src/project-evidence.mjs';

const repositories = [{name: 'Example', url: 'https://github.com/TheDEvorger/Example'}];
const sourceUrl = `https://github.com/TheDEvorger/Example/blob/${'a'.repeat(40)}/README.md`;
const record = () => ({repositoryFullName: 'TheDEvorger/Example', observedAt: '2026-01-01T00:00:00.000Z',
  sources: [{id: 'readme', url: sourceUrl}], paragraphs: {en: ['Purpose.', 'Architecture and limits.'], tr: ['Amaç.', 'Mimari ve sınırlar.'], de: ['Zweck.', 'Architektur und Grenzen.']},
  technologies: [{name: 'JavaScript', sourceIds: ['readme']}]});
const document = project => ({schemaVersion: 1, projects: [project ?? record()]});

test('missing project evidence has no public content; valid bundles are deeply immutable', () => {
  assert.deepEqual(parseProjectEvidence(null), {projects: []});
  const raw = document();
  const parsed = parseProjectEvidence(raw, repositories);
  assert.equal(isProjectEvidence(parsed), true);
  assert.equal(isProjectEvidence({...parsed}), false);
  raw.projects[0].paragraphs.en[0] = 'Changed';
  raw.projects[0].technologies[0].sourceIds.push('evil');
  assert.equal(summaryFor(parsed, 'Example', 'en'), 'Purpose.');
  assert.equal(summaryFor(parsed, 'Absent', 'tr'), null);
  assert.throws(() => parsed.projects[0].sources.push({}), TypeError);
  assert.throws(() => summaryFor({...parsed}, 'Example'), /validated bundle/);
  assert.throws(() => summaryFor(parsed, 'Example', 'fr'), /locale/);
});

test('unknown fields, editorial approval claims, missing locales and invalid schema fail closed', () => {
  for (const input of [{...document(), schemaVersion: 2}, {...document(), secret: 'fixture'}, document({...record(), publicationStatus: 'draft'}),
    document({...record(), contributions: 'Invented'}), document({...record(), paragraphs: {en: ['Only English']}}),
    document({...record(), paragraphs: {...record().paragraphs, fr: ['Unexpected']}})]) {
    assert.throws(() => parseProjectEvidence(input, repositories), /Invalid project evidence/);
  }
  assert.throws(() => parseProjectEvidence(document({...record(), paragraphs: {...record().paragraphs, tr: ['Unequal']}}), repositories), /parity/);
  assert.throws(() => parseProjectEvidence(document({...record(), paragraphs: {...record().paragraphs, en: ['1', '2', '3']}}), repositories), /count/);
  assert.throws(() => parseProjectEvidence({schemaVersion: 1, projects: [record(), record()]}, repositories), /identity/);
});

test('technical summaries require current public owner identity and cannot attach to absent or private repositories', () => {
  for (const input of [[], [{...repositories[0], private: true}], [{...repositories[0], owner: {login: 'Foreign'}}], [{...repositories[0], url: 'https://evil.invalid/Example'}]]) {
    assert.throws(() => parseProjectEvidence(document(), input), /identity/);
  }
  for (const repositoryFullName of ['Foreign/Example', 'TheDEvorger/Absent', 'TheDEvorger/Example/../Other']) {
    assert.throws(() => parseProjectEvidence(document({...record(), repositoryFullName}), repositories), /identity/);
  }
});

test('provenance requires immutable exact-repository HTTPS blob URLs without traversal or credentials', () => {
  for (const url of ['javascript:alert(1)', '//github.com/TheDEvorger/Example', sourceUrl.replace('github.com', 'github.com.evil.invalid'),
    sourceUrl.replace('https://', 'https://user@'), sourceUrl.replace('/TheDEvorger/', '/Foreign/'), sourceUrl.replace('/Example/', '/Other/'),
    sourceUrl.replace('a'.repeat(40), 'main'), sourceUrl + '?token=fixture', sourceUrl + '#h', sourceUrl.replace('README.md', '../README.md'),
    sourceUrl.replace('README.md', '%2e%2e/README.md'), sourceUrl.replace('README.md', 'docs\\README.md'), sourceUrl.replace('README.md', '%52EADME.md')]) {
    assert.throws(() => parseProjectEvidence(document({...record(), sources: [{id: 'readme', url}]}), repositories), /source/, url);
  }
  assert.throws(() => parseProjectEvidence(document({...record(), sources: []}), repositories), /source/);
  assert.throws(() => parseProjectEvidence(document({...record(), sources: [...record().sources, ...record().sources]}), repositories), /duplicate source/);
});

test('every technology requires existing source references; source-backed atlas nodes retain current repository identity', () => {
  for (const change of [{name: 'JavaScript', sourceIds: []}, {name: 'JavaScript', sourceIds: ['missing']}, {name: 'JavaScript', sourceIds: ['readme', 'readme']},
    {name: 'JavaScript', sourceIds: ['readme'], score: 100}]) {
    assert.throws(() => parseProjectEvidence(document({...record(), technologies: [change]}), repositories), /technology/);
  }
  const parsed = parseProjectEvidence(document(), repositories);
  assert.deepEqual(evidenceTechnologies(parsed, repositories), [{name: 'JavaScript', repositories, sources: [sourceUrl]}]);
  assert.deepEqual(evidenceTechnologies(parsed, []), []);
});

test('observations are real, nonfuture UTC dates and serialized input stays within its byte budget', () => {
  for (const observedAt of ['not-a-date', '2026-02-30T00:00:00.000Z', '2200-01-01T00:00:00.000Z']) {
    assert.throws(() => parseProjectEvidence(document({...record(), observedAt}), repositories), /date/);
  }
  assert.throws(() => parseProjectEvidence({...document(), oversized: 'ş'.repeat(33000)}, repositories), /byte limit/);
  assert.throws(() => parseProjectEvidence(document(), repositories, {now: NaN}), /clock/);
});

test('local evidence loader performs one bounded credential-free request and handles missing/malformed/cancelled input', async () => {
  const calls = [];
  const bundle = await loadProjectEvidence(repositories, {fetchImpl: async (url, options) => {
    calls.push({url, options}); return new Response(JSON.stringify(document()));
  }});
  assert.equal(bundle.projects.length, 1);
  assert.equal(calls.length, 1);
  assert.match(calls[0].url.pathname, /\/site\/data\/project-evidence\.json$/);
  assert.equal(calls[0].options.credentials, 'omit');
  assert.equal(calls[0].options.redirect, 'error');
  assert.ok(calls[0].options.signal instanceof AbortSignal);
  for (const response of [new Response('', {status: 404}), new Response('{invalid'), new Response('x'.repeat(65537))]) {
    await assert.rejects(loadProjectEvidence(repositories, {fetchImpl: async () => response}));
  }
  const controller = new AbortController(); controller.abort();
  await assert.rejects(loadProjectEvidence(repositories, {signal: controller.signal, fetchImpl: () => assert.fail('Unexpected request')}), {name: 'AbortError'});
});

function fakeDocument() {
  const doc = {};
  class Element {
    constructor(tag) { this.tagName = tag; this.ownerDocument = doc; this.childNodes = []; }
    append(...nodes) { this.childNodes.push(...nodes); }
    replaceChildren(...nodes) { this.childNodes = nodes; }
    set innerHTML(_value) { assert.fail('Unsafe HTML insertion'); }
  }
  doc.createElement = tag => { assert.ok(!['script', 'iframe', 'img', 'object'].includes(tag)); return new Element(tag); };
  doc.createTextNode = text => ({textContent: text});
  return doc;
}
const descendants = root => [root, ...(root.childNodes ?? []).flatMap(descendants)];

test('rendering uses safe text nodes and pinned manual links, hides missing content, and supports compact cards', () => {
  const doc = fakeDocument(); const root = doc.createElement('section');
  const input = record(); input.paragraphs.en[0] = '<script>globalThis.pwned=true</script>';
  const bundle = parseProjectEvidence(document(input), repositories);
  renderProjectEvidence(root, bundle, 'Example');
  assert.equal(root.hidden, false);
  const nodes = descendants(root);
  assert.ok(nodes.some(node => node.textContent === input.paragraphs.en[0]));
  assert.ok(nodes.filter(node => node.tagName === 'a').every(node => node.href === sourceUrl && node.target === '_blank' && node.rel === 'noopener noreferrer'));
  assert.equal(nodes.filter(node => node.tagName === 'time').length, 1);
  renderProjectEvidence(root, bundle, 'Example', {locale: 'de', compact: true});
  assert.equal(descendants(root).some(node => node.tagName === 'h3' || node.tagName === 'h4' || node.tagName === 'time'), false);
  assert.ok(descendants(root).some(node => node.textContent === input.paragraphs.de[0]));
  renderProjectEvidence(root, bundle, 'Absent');
  assert.equal(root.hidden, true); assert.equal(root.childNodes.length, 0);
  assert.throws(() => renderProjectEvidence(root, {...bundle}, 'Example'), /validated bundle/);
});

test('real project evidence has three public technical briefs with locale parity and no personal or metric fields', async () => {
  const snapshot = parseSnapshot(JSON.parse(await readFile(new URL('../site/data/github.json', import.meta.url), 'utf8')));
  const raw = JSON.parse(await readFile(new URL('../site/data/project-evidence.json', import.meta.url), 'utf8'));
  const bundle = parseProjectEvidence(raw, snapshot.repos);
  assert.deepEqual(bundle.projects.map(project => project.repositoryFullName), ['TheDEvorger/Alekrythae-Core', 'TheDEvorger/Alekrythae-Vector', 'TheDEvorger/Alekrythae-WorldBuilder-FaeraTh']);
  for (const project of bundle.projects) {
    assert.deepEqual(Object.keys(project.paragraphs).sort(), ['de', 'en', 'tr']);
    assert.ok(Object.values(project.paragraphs).every(paragraphs => paragraphs.length === 2));
  }
  assert.ok(evidenceTechnologies(bundle, snapshot.repos).some(row => row.name === 'SQLite'));
  const keys = Object.keys(EVIDENCE_MESSAGES.en).sort();
  for (const locale of ['tr', 'de']) assert.deepEqual(Object.keys(EVIDENCE_MESSAGES[locale]).sort(), keys);
});
