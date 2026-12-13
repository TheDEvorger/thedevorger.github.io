import {readFile, writeFile, rename, unlink} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const START = '<!-- nexus:metadata:start -->';
const END = '<!-- nexus:metadata:end -->';
const SITE_NAME = 'Ałek’ryŧhæ Nexus';
const TITLE = 'Ałek’ryŧhæ Nexus | TheDEvorger';
const DESCRIPTION = 'TheDEvorger — engineering, software and creative systems.';

function canonicalUrl(value) {
  if (typeof value !== 'string' || !value || value.length >= 2048 || /[\s\\\u0000-\u001f\u007f-\u009f?#]/u.test(value)) {
    throw Error('NEXUS_SITE_URL must be an explicit HTTPS GitHub Pages URL');
  }
  // Validate before URL parsing, which would otherwise silently remove dot
  // segments and normalize backslashes, whitespace or an empty query/hash.
  const match = /^https:\/\/([^/]+)(\/.*)?$/iu.exec(value);
  if (!match || match[1].toLowerCase() !== 'thedevorger.github.io') {
    throw Error('NEXUS_SITE_URL must use the approved thedevorger.github.io host');
  }
  const path = match[2] || '/';
  const segments = path.split('/');
  for (let i = 1; i < segments.length; i++) {
    const part = segments[i];
    if (!part && i === segments.length - 1) continue;
    let decoded;
    try { decoded = decodeURIComponent(part); }
    catch { throw Error('NEXUS_SITE_URL contains invalid path encoding'); }
    if (!part || decoded === '.' || decoded === '..' || /[\s\\/\u0000-\u001f\u007f-\u009f%?#<>"']/u.test(decoded)) {
      throw Error('NEXUS_SITE_URL contains an unsafe path segment');
    }
  }
  const url = new URL(value);
  if (!url.pathname.endsWith('/')) url.pathname += '/';
  if (url.href.length >= 2048) throw Error('NEXUS_SITE_URL exceeds the sitemap URL limit');
  return url.href;
}

function escapeMarkup(value) {
  return value.replace(/[&<>"']/g, character => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&apos;'}[character]));
}

function scriptJson(value) {
  return JSON.stringify(value).replace(/[<>&\u2028\u2029]/gu, character => `\\u${character.charCodeAt(0).toString(16).padStart(4, '0')}`);
}

/** Generate metadata only from a Pages URL supplied by the configured build. */
export function createMetadata(indexHtml, siteUrl) {
  const canonical = canonicalUrl(siteUrl);
  if (typeof indexHtml !== 'string') throw Error('Expected index HTML text');
  const heads = [...indexHtml.matchAll(/<head(?:\s[^>]*)?>/giu)];
  const closes = [...indexHtml.matchAll(/<\/head\s*>/giu)];
  if (heads.length !== 1 || closes.length !== 1 || heads[0].index >= closes[0].index) throw Error('Expected one HTML head');

  const start = indexHtml.indexOf(START);
  const end = indexHtml.indexOf(END);
  if ((start < 0) !== (end < 0) || (start >= 0 && (
    indexHtml.indexOf(START, start + START.length) >= 0 ||
    indexHtml.indexOf(END, end + END.length) >= 0 ||
    start < heads[0].index + heads[0][0].length || end < start || end + END.length > closes[0].index
  ))) throw Error('Invalid Nexus metadata markers');

  const outside = start < 0 ? indexHtml : indexHtml.slice(0, start) + indexHtml.slice(end + END.length);
  // Existing owner-authored canonical/structured metadata requires a deliberate
  // migration; silently adding another block could create conflicting URLs.
  if (/<link\b[^>]*\brel\s*=\s*(?:"[^"]*\bcanonical\b[^"]*"|'[^']*\bcanonical\b[^']*'|canonical(?:\s|\/?>))/iu.test(outside) ||
      /<meta\b[^>]*\b(?:property|name)\s*=\s*["']?(?:og:|twitter:)/iu.test(outside) ||
      /<script\b[^>]*\btype\s*=\s*["']?application\/ld\+json\b/iu.test(outside)) {
    throw Error('Existing metadata outside the managed block requires review');
  }

  const meta = (attribute, key, value) => `<meta ${attribute}="${key}" content="${escapeMarkup(value)}">`;
  const block = [
    START,
    `<link rel="canonical" href="${escapeMarkup(canonical)}">`,
    meta('property', 'og:title', TITLE),
    meta('property', 'og:type', 'website'),
    meta('property', 'og:site_name', SITE_NAME),
    meta('property', 'og:url', canonical),
    meta('property', 'og:description', DESCRIPTION),
    meta('property', 'og:image', new URL('assets/share-card.png', canonical).href),
    meta('property', 'og:image:width', '1200'),
    meta('property', 'og:image:height', '630'),
    meta('property', 'og:image:alt', SITE_NAME + ' · TheDEvorger'),
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:title', TITLE),
    meta('name', 'twitter:description', DESCRIPTION),
    meta('name', 'twitter:image', new URL('assets/share-card.png', canonical).href),
    meta('name', 'twitter:image:alt', SITE_NAME + ' · TheDEvorger'),
    `<script type="application/ld+json">${scriptJson({'@context':'https://schema.org', '@type':'WebSite', name:SITE_NAME, url:canonical})}</script>`,
    END
  ].join('\n');
  const html = start < 0
    ? indexHtml.slice(0, closes[0].index) + '\n' + block + '\n' + indexHtml.slice(closes[0].index)
    : indexHtml.slice(0, start) + block + indexHtml.slice(end + END.length);
  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${escapeMarkup(canonical)}</loc></url>\n</urlset>\n`;
  const robots = `User-agent: *\nAllow: /\nSitemap: ${new URL('sitemap.xml', canonical).href}\n`;
  return {html, sitemap, robots};
}

export function createNotFoundMetadata(html, siteUrl) {
  const canonical=canonicalUrl(siteUrl);
  const start='<!-- nexus:base:start -->',end='<!-- nexus:base:end -->';
  const first=html.indexOf(start),last=html.indexOf(end);
  if(first<0||last<first||html.indexOf(start,first+start.length)>=0||html.indexOf(end,last+end.length)>=0)throw Error('Invalid 404 base markers');
  return html.slice(0,first)+start+`<base href="${escapeMarkup(canonical)}">`+end+html.slice(last+end.length);
}

async function main() {
  const root = new URL('../site/', import.meta.url);
  const source = await readFile(new URL('index.html', root), 'utf8');
  const metadata = createMetadata(source, process.env.NEXUS_SITE_URL);
  const notFound=createNotFoundMetadata(await readFile(new URL('404.html',root),'utf8'),process.env.NEXUS_SITE_URL);
  const pending = [];
  try {
    // Prepare the complete output first; each rename then replaces one file
    // atomically. Any failure aborts the build before artifact publication.
    for (const [name, text] of [['sitemap.xml', metadata.sitemap], ['robots.txt', metadata.robots], ['404.html',notFound], ['index.html', metadata.html]]) {
      const target = new URL(name, root);
      const temporary = new URL(`.nexus-metadata-${randomUUID()}.tmp`, root);
      pending.push({target, temporary});
      await writeFile(temporary, text, {encoding:'utf8', flag:'wx'});
    }
    for (const {target, temporary} of pending) await rename(temporary, target);
  } finally {
    await Promise.all(pending.map(({temporary}) => unlink(temporary).catch(() => {})));
  }
  console.log('Pages canonical URL, sitemap and share metadata generated.');
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  main().catch(error => { console.error('Metadata generation failed:', error.message); process.exitCode = 1; });
}
