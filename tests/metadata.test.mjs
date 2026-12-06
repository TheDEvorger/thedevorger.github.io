import test from 'node:test';
import assert from 'node:assert/strict';
import {createMetadata} from '../scripts/metadata.mjs';

const INDEX = '<!doctype html>\n<html lang="en"><head><title>Ałek’ryŧhæ Nexus | TheDEvorger</title><meta name="description" content="Owner copy"><link rel="stylesheet" href="assets/nexus.css"></head><body><main>Existing content &amp; identity.</main><script type="module" src="src/app.mjs"></script></body></html>\n';
const ROOT = 'https://thedevorger.github.io/';
const START = '<!-- nexus:metadata:start -->';
const END = '<!-- nexus:metadata:end -->';

function structuredData(html) {
  return JSON.parse(/<script type="application\/ld\+json">([^]*?)<\/script>/.exec(html)[1]);
}

test('configured root Pages URL generates a single truthful canonical and sitemap', () => {
  const result = createMetadata(INDEX, ROOT);
  assert.match(result.html, /<link rel="canonical" href="https:\/\/thedevorger\.github\.io\/">/);
  assert.match(result.html, /property="og:type" content="website"/);
  for (const key of ['og:title', 'og:site_name', 'og:url', 'og:description']) assert.ok(result.html.includes(`property="${key}"`));
  for (const key of ['twitter:card', 'twitter:title', 'twitter:description']) assert.ok(result.html.includes(`name="${key}"`));
  assert.deepEqual(structuredData(result.html), {'@context':'https://schema.org', '@type':'WebSite', name:'Ałek’ryŧhæ Nexus', url:ROOT});
  assert.match(result.sitemap, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  assert.match(result.sitemap, /xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9"/);
  assert.equal(result.sitemap.match(/<loc>/g).length, 1);
  assert.ok(result.sitemap.includes(`<loc>${ROOT}</loc>`));
  assert.equal(result.robots, `User-agent: *\nAllow: /\nSitemap: ${ROOT}sitemap.xml\n`);
  assert.doesNotMatch(result.html + result.sitemap, /hreflang|"Person"|jobTitle|datePublished|lastmod|twitter:site/);
  assert.ok(result.html.includes('property="og:image" content="https://thedevorger.github.io/assets/share-card.png"'));
  assert.ok(result.html.includes('name="twitter:card" content="summary_large_image"'));
});

test('root and project URLs normalize trailing slash without guessing a route', () => {
  for (const [input, expected] of [
    ['https://thedevorger.github.io', ROOT],
    ['HTTPS://TheDEvorger.GitHub.io/Nexus', ROOT + 'Nexus/'],
    [ROOT + 'Nexus/', ROOT + 'Nexus/'],
    [ROOT + 'Ałekrythæ', ROOT + 'A%C5%82ekryth%C3%A6/']
  ]) {
    const result = createMetadata(INDEX, input);
    assert.equal(structuredData(result.html).url, expected);
    assert.ok(result.robots.endsWith(`Sitemap: ${expected}sitemap.xml\n`));
    assert.ok(result.html.includes(`property="og:image" content="${expected}assets/share-card.png"`));
  }
});

test('canonical URL must be explicit and restricted to the configured owner Pages host', () => {
  for (const input of [
    undefined, null, '', 12, {}, 'http://thedevorger.github.io/', '//thedevorger.github.io/',
    'https://example.com/', 'https://other.github.io/', 'https://thedevorger.github.io.evil.test/',
    'https://user:password@thedevorger.github.io/', 'https://@thedevorger.github.io/',
    'https://thedevorger.github.io:443/', 'https://thedevorger.github.io./',
    ROOT + '?', ROOT + '#', ROOT + '?token=private', ROOT + '#projects',
    ' ' + ROOT, ROOT + '\n', ROOT + '\\other', ROOT + 'bad\u0000path',
    ROOT + 'project/../escape', ROOT + './project/', ROOT + 'project//nested',
    ROOT + '%2e%2e/', ROOT + '%2fother/', ROOT + '%5cother/', ROOT + '%00/', ROOT + '%C2%85/',
    ROOT + '%252e%252e/', ROOT + 'bad%encoding/', ROOT + '%23fragment/',
    ROOT + '%3fquery/', ROOT + '%22attribute/', ROOT + '<script>/', ROOT + 'a'.repeat(2048)
  ]) assert.throws(() => createMetadata(INDEX, input), /NEXUS_SITE_URL/, String(input));
});

test('URL values are escaped for HTML, XML and JSON script contexts', () => {
  const canonical = ROOT + 'archive&tools/';
  const result = createMetadata(INDEX, canonical);
  assert.ok(result.html.includes(`href="${ROOT}archive&amp;tools/"`));
  assert.ok(result.html.includes(`property="og:url" content="${ROOT}archive&amp;tools/"`));
  assert.ok(result.sitemap.includes(`<loc>${ROOT}archive&amp;tools/</loc>`));
  assert.ok(result.html.includes('archive\\u0026tools/'));
  assert.equal(structuredData(result.html).url, canonical);
  assert.equal(result.robots, `User-agent: *\nAllow: /\nSitemap: ${canonical}sitemap.xml\n`);
});

test('managed metadata insertion is idempotent and replaces changed Pages URLs', () => {
  const first = createMetadata(INDEX, ROOT);
  const second = createMetadata(first.html, ROOT);
  assert.deepEqual(second, first);
  const updatedUrl = ROOT + 'project/';
  const updated = createMetadata(first.html, updatedUrl);
  assert.deepEqual(createMetadata(updated.html, updatedUrl), updated);
  assert.equal(updated.html.split(START).length - 1, 1);
  assert.equal(updated.html.split(END).length - 1, 1);
  assert.equal(updated.html.match(/rel="canonical"/g).length, 1);
  assert.equal(structuredData(updated.html).url, updatedUrl);
  assert.equal(updated.html.split(/<link rel="canonical"[^>]+>/)[1].includes(`content="${ROOT}"`), false);
});

test('generation preserves existing head content, body, scripts and relative asset URLs', () => {
  const {html} = createMetadata(INDEX, ROOT + 'project/');
  assert.equal(html.slice(0, html.indexOf('\n' + START)), INDEX.slice(0, INDEX.indexOf('</head>')));
  assert.equal(html.slice(html.indexOf('</head>')), INDEX.slice(INDEX.indexOf('</head>')));
  assert.ok(html.includes('href="assets/nexus.css"'));
  assert.ok(html.includes('src="src/app.mjs"'));
  assert.ok(html.indexOf(START) > html.indexOf('<head>'));
  assert.ok(html.indexOf(END) < html.indexOf('</head>'));
});

test('malformed markers and invalid HTML heads fail rather than duplicating metadata', () => {
  for (const html of [
    null, '', '<body>No head</body>', '<head></head><head></head>',
    `<head>${START}</head>`, `<head>${END}</head>`,
    `<head>${END}${START}</head>`, `<head>${START}${START}${END}</head>`,
    `<head>${START}${END}${END}</head>`,
    `<head></head><body>${START}${END}</body>`
  ]) assert.throws(() => createMetadata(html, ROOT), /HTML|head|markers/);
});

test('existing owner metadata outside managed markers requires deliberate review', () => {
  for (const tag of [
    '<link rel="canonical" href="https://example.com/">',
    "<link href='https://example.com/' rel='alternate canonical'>",
    '<meta property="og:url" content="https://example.com/">',
    '<meta name="twitter:card" content="summary">',
    '<script type="application/ld+json">{}</script>'
  ]) assert.throws(() => createMetadata(INDEX.replace('</head>', tag + '</head>'), ROOT), /requires review/);
});
