import test from 'node:test';
import assert from 'node:assert/strict';
import {parseApprovedContent, laboratoryIndex, isApprovedContent} from '../site/src/content.mjs';
import {renderApprovedContent, CONTENT_MESSAGES} from '../site/src/content-panel.mjs';

const repositories = [{name:'Example', url:'https://github.com/TheDEvorger/Example'}];
const localized = value => ({en:value, tr:value, de:value});
const base = () => ({id:'test-record', publicationStatus:'approved', repositoryFullName:'TheDEvorger/Example', sourceUrl:'https://github.com/TheDEvorger/Example/blob/main/README.md'});
const article = () => ({...base(), slug:'test-article', titles:localized('Fixture article'), summaries:localized('Test-only summary'), type:'article', status:'prototype', sourceLocale:'en', content:{en:'# Fixture\n\n<script>globalThis.pwned=true</script> [unsafe](javascript:alert)'}});
const cv = () => ({...base(), titles:localized('Fixture CV'), summaries:localized('Test-only summary'), sections:[{id:'section', headings:localized('Fixture heading'), texts:localized('Test-only content')}], pdfs:{en:'assets/cv/fixture.pdf'}});
const document = changes => ({schemaVersion:1, ...changes});

test('no supplied owner content yields a validated empty bundle without fabricated entries', () => {
  const empty = parseApprovedContent(null);
  assert.deepEqual(empty, {journey:[], cv:null, laboratory:[], glyphs:[], principles:[]});
  assert.equal(isApprovedContent(empty), true);
  assert.equal(isApprovedContent({...empty}), false);
  assert.deepEqual(laboratoryIndex(empty, 'de'), []);
});

test('only approved known schema fields and complete multilingual personal copy are accepted', () => {
  for (const publicationStatus of ['draft', 'private', 'published', undefined]) {
    assert.throws(() => parseApprovedContent(document({cv:{...cv(), publicationStatus}}), repositories), /approval/);
  }
  assert.throws(() => parseApprovedContent({schemaVersion:2}, repositories), /schema version/);
  assert.throws(() => parseApprovedContent({schemaVersion:1, secret:'private'}, repositories), /fields/);
  assert.throws(() => parseApprovedContent(document({cv:{...cv(), email:'not-authorized'}}), repositories), /fields/);
  assert.throws(() => parseApprovedContent(document({cv:{...cv(), summaries:{en:'Only English'}}}), repositories), /text/);
  assert.throws(() => parseApprovedContent(document({cv:{...cv(), sections:[]}}), repositories), /empty CV/);
});

test('content cannot attach to foreign, private, absent or forged repository identities', () => {
  for (const repositoryFullName of ['Another/Example', 'TheDEvorger/Missing', 'TheDEvorger/Example/../Other']) {
    assert.throws(() => parseApprovedContent(document({laboratory:[{...article(), repositoryFullName}]}), repositories), /identity/);
  }
  for (const repos of [[], [{...repositories[0], private:true}], [{...repositories[0], owner:{login:'Another'}}], [{...repositories[0], url:'https://evil.test'}]]) {
    assert.throws(() => parseApprovedContent(document({laboratory:[article()]}), repos), /identity/);
  }
  const parsed = parseApprovedContent(document({laboratory:[{...article(), repositoryFullName:'thedevorger/example'}]}), repositories);
  assert.equal(parsed.laboratory[0].repositoryFullName, 'TheDEvorger/Example');
});

test('source links reject executable schemes, userinfo, deceptive hosts and encoded traversal', () => {
  for (const sourceUrl of ['javascript:alert(1)', '//github.com/TheDEvorger/Example', 'https://github.com.evil.test/TheDEvorger/Example', 'https://user@github.com/TheDEvorger/Example', 'https://github.com/TheDEvorger/Example-other', 'https://github.com/Foreign/Example', 'https://github.com/TheDEvorger/Example/%2e%2e/x', 'https://github.com/TheDEvorger/Example/../Example', 'https://github.com:444/TheDEvorger/Example', 'https://github.com/TheDEvorger/Example\\x', 'https://github.com/TheDEvorger/Example?token=fixture-secret']) {
    assert.throws(() => parseApprovedContent(document({laboratory:[{...article(), sourceUrl}]}), repositories), /source/, sourceUrl);
  }
});

test('timeline strictly validates real calendar dates and sorts newest first', () => {
  const journey = { ...base(), type:'education', start:'2021-04-03', end:null, titles:localized('Fixture'), descriptions:localized('Fixture')};
  const parsed = parseApprovedContent(document({journey:[journey, {...journey, id:'newer', start:'2023-01-01', end:'2024-01-01'}]}), repositories);
  assert.deepEqual(parsed.journey.map(item => item.id), ['newer', 'test-record']);
  for (const change of [{start:'2023-02-29'}, {start:'bad'}, {end:'2020-01-01'}, {type:'employer-secret'}]) {
    assert.throws(() => parseApprovedContent(document({journey:[{...journey, ...change}]}), repositories));
  }
});

test('CV uses approved locale-specific local PDF paths, with no fallback contact invention', () => {
  const parsed = parseApprovedContent(document({cv:cv()}), repositories);
  assert.deepEqual(parsed.cv.pdfs, {en:'assets/cv/fixture.pdf'});
  for (const path of ['https://evil.test/a.pdf', '../cv.pdf', '/assets/cv/a.pdf', 'assets/cv/../a.pdf', 'assets/cv/a.html', 'assets/cv/%61.pdf', 'assets/cv/a.pdf?download']) {
    assert.throws(() => parseApprovedContent(document({cv:{...cv(), pdfs:{en:path}}}), repositories), /asset/);
  }
});

test('article index explicitly identifies the source-locale fallback and preserves translated bodies', () => {
  const parsed = parseApprovedContent(document({laboratory:[{...article(), content:{en:'English', tr:'Türkçe'}}]}), repositories);
  assert.equal(laboratoryIndex(parsed, 'tr')[0].contentLocale, 'tr');
  assert.equal(laboratoryIndex(parsed, 'tr')[0].fallback, false);
  assert.equal(laboratoryIndex(parsed, 'de')[0].contentLocale, 'en');
  assert.equal(laboratoryIndex(parsed, 'de')[0].fallback, true);
  assert.throws(() => laboratoryIndex(parsed, 'xx'));
  assert.throws(() => parseApprovedContent(document({laboratory:[{...article(), sourceLocale:'de'}]}), repositories), /source language/);
});

test('article records reject malformed IDs, duplicate slugs, invalid dates and oversized Markdown', () => {
  for (const change of [{slug:'../script'}, {status:'successful'}, {updatedAt:'2026-02-30'}, {id:'<script>'}, {content:{en:'x\n'.repeat(4001)}}]) {
    assert.throws(() => parseApprovedContent(document({laboratory:[{...article(), ...change}]}), repositories));
  }
  assert.throws(() => parseApprovedContent(document({laboratory:[article(), {...article(), id:'different'}]}), repositories), /slug/);
  assert.throws(() => parseApprovedContent(document({laboratory:Array.from({length:81}, () => article())}), repositories), /list limit/);
  assert.throws(() => parseApprovedContent(document({laboratory:[{...article(), content:{en:'ş'.repeat(1024*1024)}}]}), repositories), /byte limit/);
});

test('demos require explicit approved separate origins; inline scripts and same-origin URLs are rejected', () => {
  const demo = {...base(), slug:'demo', titles:localized('Fixture demo'), summaries:localized('Test only'), type:'demo', status:'prototype', sourceLocale:'en', demoUrl:'https://demo.example.test/demo'};
  const options = {demoOrigins:['https://demo.example.test']};
  assert.equal(parseApprovedContent(document({laboratory:[demo]}), repositories, options).laboratory[0].demoUrl, demo.demoUrl);
  assert.throws(() => parseApprovedContent(document({laboratory:[demo]}), repositories), /demo origin/);
  for (const demoUrl of ['https://thedevorger.github.io/demo', 'https://demo.example.test.evil.test/demo', 'https://user@demo.example.test/demo', 'javascript:alert(1)', '//demo.example.test/demo', 'https://demo.example.test/%2e%2e/demo']) {
    assert.throws(() => parseApprovedContent(document({laboratory:[{...demo, demoUrl}]}), repositories, options));
  }
  assert.throws(() => parseApprovedContent(document({laboratory:[{...demo, content:{en:'<script>'}}]}), repositories, options), /inline/);
  for (const config of [{demoOrigins:'https://demo.example.test'}, {demoOrigins:['https://demo.example.test/path']}, {siteOrigin:'https://thedevorger.github.io/path'}]) assert.throws(() => parseApprovedContent(document({laboratory:[demo]}), repositories, config), /configuration/);
});

test('glyphs require canonical provenance/version and approved dedicated raster assets', () => {
  const glyph = {...base(), names:localized('Fixture glyph'), transliteration:'x', version:'test-fixture', asset:'assets/glyphs/fixture.webp'};
  assert.equal(parseApprovedContent(document({glyphs:[glyph]}), repositories).glyphs.length, 1);
  for (const change of [{asset:'assets/sigil.svg'}, {asset:'assets/glyphs/fake.svg'}, {version:''}, {publicationStatus:'draft'}]) {
    assert.throws(() => parseApprovedContent(document({glyphs:[{...glyph, ...change}]}), repositories));
  }
  assert.throws(() => parseApprovedContent(document({glyphs:Array.from({length:241}, () => glyph)}), repositories), /limit/);
});

test('normalized content is deeply immutable and input references cannot alter approved links', () => {
  const input = document({laboratory:[article()]});
  const parsed = parseApprovedContent(input, repositories);
  input.laboratory[0].content.en = 'Changed';
  assert.notEqual(parsed.laboratory[0].content.en, 'Changed');
  assert.throws(() => { parsed.laboratory[0].sourceUrl = 'javascript:alert(1)'; }, TypeError);
  assert.throws(() => { parsed.laboratory[0].content.en = 'Changed'; }, TypeError);
});

// Minimal DOM records actual node creation and assignments. No HTML parser is
// involved, so hostile fixture markup must remain ordinary text nodes.
function fakeDocument() {
  const doc = {defaultView:{print() { doc.printed = true; }}};
  class Element {
    constructor(tag) { this.tagName = tag; this.ownerDocument = doc; this.children = []; this.attributes = {}; this.listeners = {}; this.classList = {add(){}, remove(){}}; }
    append(...children) { this.children.push(...children); }
    replaceChildren(...children) { this.children = children; }
    setAttribute(name, value) { this.attributes[name] = value; }
    removeAttribute(name) { delete this.attributes[name]; }
    addEventListener(name, callback) { this.listeners[name] = callback; }
    get childElementCount() { return this.children.filter(child => child.tagName).length; }
    querySelector(tag) { return this.children.find(child => child.tagName === tag); }
  }
  doc.createElement = tag => new Element(tag);
  doc.createTextNode = text => ({textContent:text});
  return doc;
}
const descendants = root => [root, ...(root.children ?? []).flatMap(descendants)];

test('empty content mounts remain hidden and arbitrary unvalidated bundles cannot render', () => {
  const doc = fakeDocument();
  const mounts = Object.fromEntries(['journey','cv','laboratory','glyphs','principles'].map(key => [key, doc.createElement('section')]));
  renderApprovedContent(mounts, parseApprovedContent(null));
  assert.equal(Object.values(mounts).every(root => root.hidden && root.children.length === 0), true);
  assert.throws(() => renderApprovedContent(mounts, {journey:[]}), /validated/);
});

test('article renderer shows localized fallback and inert hostile text through the existing Markdown renderer', () => {
  const doc = fakeDocument(); const root = doc.createElement('section');
  renderApprovedContent({laboratory:root}, parseApprovedContent(document({laboratory:[article()]}), repositories), {locale:'de'});
  const details = descendants(root).find(node => node.tagName === 'details');
  details.open = true; details.listeners.toggle();
  const nodes = descendants(root);
  assert.equal(root.hidden, false);
  assert.equal(nodes.some(node => ['script','iframe','img'].includes(node.tagName)), false);
  assert.equal(nodes.some(node => node.textContent?.includes('<script>globalThis.pwned')), true);
  assert.equal(nodes.some(node => node.textContent?.includes('Keine Übersetzung verfügbar. Originalsprache: Englisch')), true);
  assert.equal(nodes.some(node => node.lang === 'en'), true);
  assert.equal(nodes.some(node => node.href?.startsWith('javascript:')), false);
});

test('demo iframe is user-initiated and never combines script and same-origin sandbox capabilities', () => {
  const doc = fakeDocument(); const root = doc.createElement('section');
  const demo = {...article(), type:'demo', content:undefined, demoUrl:'https://demo.example.test/demo'};
  const parsed = parseApprovedContent(document({laboratory:[demo]}), repositories, {demoOrigins:['https://demo.example.test']});
  renderApprovedContent({laboratory:root}, parsed);
  assert.equal(descendants(root).some(node => node.tagName === 'iframe'), false);
  const details = descendants(root).find(node => node.tagName === 'details');
  details.open = true; details.listeners.toggle();
  const frame = details.querySelector('iframe');
  assert.equal(frame.attributes.sandbox, 'allow-scripts');
  assert.equal(frame.referrerPolicy, 'no-referrer');
  assert.equal(frame.src, demo.demoUrl);
  assert.equal(frame.attributes.sandbox.includes('allow-same-origin'), false);
  doc.location = {origin:'https://demo.example.test'};
  assert.throws(() => renderApprovedContent({laboratory:root}, parsed), /separate origin/);
});

test('CV print action uses the document print API and only links PDFs supplied for current locale', () => {
  const doc = fakeDocument(); const root = doc.createElement('section');
  const parsed = parseApprovedContent(document({cv:cv()}), repositories);
  renderApprovedContent({cv:root}, parsed, {locale:'de'});
  let nodes = descendants(root);
  assert.equal(nodes.some(node => node.href?.endsWith('.pdf')), false);
  assert.equal(Object.hasOwn(root.attributes, 'data-print-cv'), true);
  nodes.find(node => node.tagName === 'button').listeners.click();
  assert.equal(doc.printed, true);
  renderApprovedContent({cv:root}, parsed, {locale:'en'});
  nodes = descendants(root);
  assert.equal(nodes.find(node => node.href?.endsWith('.pdf')).href, 'assets/cv/fixture.pdf');
});

test('content interface labels have complete EN/TR/DE key parity', () => {
  const keys = Object.keys(CONTENT_MESSAGES.en).sort();
  assert.deepEqual(Object.keys(CONTENT_MESSAGES.tr).sort(), keys);
  assert.deepEqual(Object.keys(CONTENT_MESSAGES.de).sort(), keys);
  for (const messages of Object.values(CONTENT_MESSAGES)) assert.equal(Object.values(messages).every(value => typeof value === 'string' && value.trim()), true);
});
