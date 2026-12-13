import {lstat, readdir, readFile, realpath} from 'node:fs/promises';
import {resolve, relative, sep, extname} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {parseSnapshot, safeRepo} from '../site/src/model.mjs';
import {parseApprovedContent} from '../site/src/content.mjs';

const DEFAULT_ROOT = fileURLToPath(new URL('../site/', import.meta.url));
const MiB = 1024 * 1024;
const SECRET = /(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{40,}|-----BEGIN (?:[A-Z ]+ )?PRIVATE KEY-----)/;
const PRIVATE_PATH = /(?:^|[\/.\-_])(?:drafts?|private|confidential|secrets?|fixtures?|tests?|backups?|scratch|temp|tmp)(?:$|[\/.\-_])/i;
const SNAPSHOT_FIELDS = ['profile','repos','fetchedAt','complete','kind'];
const REPO_FIELDS = ['name','description','language','stargazers_count','forks_count','updated_at','pushed_at','archived','fork','private'];
const inside = (root, path) => path === root || path.startsWith(root + sep);
const key = value => process.platform === 'win32' ? value.toLowerCase() : value;
const fail = code => { const error = new Error(`Content audit failed [${code}]`); error.code = code; throw error; };

// JSON.parse otherwise silently accepts a later duplicate publicationStatus or
// locale field. Scan keys before decoding; never include values in diagnostics.
export function parseContentJson(text) {
  if (typeof text !== 'string') fail('JSON_ENCODING');
  let cursor = 0;
  const whitespace = () => { while (/[\t\n\r ]/.test(text[cursor] ?? 'x')) cursor++; };
  const string = () => {
    const start = cursor++;
    while (cursor < text.length) {
      const character = text[cursor++];
      if (character === '\\') cursor++;
      else if (character === '"') {
        try { return JSON.parse(text.slice(start, cursor)); } catch { fail('JSON_ENCODING'); }
      }
    }
    fail('JSON_ENCODING');
  };
  function value(depth = 0) {
    if (depth > 64) fail('JSON_DEPTH');
    whitespace();
    if (text[cursor] === '"') { string(); return; }
    if (text[cursor] === '{') {
      cursor++; whitespace(); const keys = new Set();
      if (text[cursor] === '}') { cursor++; return; }
      while (cursor < text.length) {
        whitespace(); if (text[cursor] !== '"') fail('JSON_ENCODING');
        const name = string();
        if (keys.has(name)) fail('JSON_DUPLICATE_KEY'); keys.add(name);
        whitespace(); if (text[cursor++] !== ':') fail('JSON_ENCODING');
        value(depth + 1); whitespace();
        const end = text[cursor++]; if (end === '}') return;
        if (end !== ',') fail('JSON_ENCODING');
      }
      fail('JSON_ENCODING');
    }
    if (text[cursor] === '[') {
      cursor++; whitespace(); if (text[cursor] === ']') { cursor++; return; }
      while (cursor < text.length) {
        value(depth + 1); whitespace(); const end = text[cursor++];
        if (end === ']') return;
        if (end !== ',') fail('JSON_ENCODING');
      }
      fail('JSON_ENCODING');
    }
    const literal = /^(?:true|false|null|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)/.exec(text.slice(cursor));
    if (!literal) fail('JSON_ENCODING'); cursor += literal[0].length;
  }
  value(); whitespace(); if (cursor !== text.length) fail('JSON_ENCODING');
  try { return JSON.parse(text); } catch { fail('JSON_ENCODING'); }
}

async function regularFile(path, maximum) {
  let stat;
  try { stat = await lstat(path); } catch { fail('FILE_MISSING'); }
  if (!stat.isFile() || stat.isSymbolicLink() || stat.nlink !== 1) fail('FILE_LINK_OR_TYPE');
  if (stat.size > maximum) fail('FILE_SIZE');
  let bytes;
  try { bytes = await readFile(path); } catch { fail('FILE_READ'); }
  if (bytes.length > maximum) fail('FILE_SIZE');
  if (SECRET.test(bytes.toString('latin1'))) fail('CREDENTIAL_PATTERN');
  return bytes;
}
async function jsonFile(path, maximum) {
  const bytes = await regularFile(path, maximum);
  let text;
  try { text = new TextDecoder('utf-8', {fatal:true}).decode(bytes); } catch { fail('JSON_ENCODING'); }
  return parseContentJson(text);
}
function allowedPath(path) {
  if (path.startsWith('src/')) return path.split('/').length === 2 && extname(path) === '.mjs';
  if (path.startsWith('data/')) return ['data/github.json','data/content.json','data/project-evidence.json'].includes(path);
  if (path.startsWith('assets/')) return ['.css','.svg','.png','.webp','.jpg','.jpeg','.pdf'].includes(extname(path));
  return !path.includes('/') && (extname(path) === '.html' || ['robots.txt','sitemap.xml'].includes(path));
}
async function inventory(siteRoot) {
  let rootStat, canonical;
  try { rootStat = await lstat(siteRoot); canonical = await realpath(siteRoot); } catch { fail('SITE_ROOT'); }
  if (!rootStat.isDirectory() || rootStat.isSymbolicLink() || key(canonical) !== key(siteRoot)) fail('SITE_LINK_OR_TYPE');
  const files = new Map(), seen = new Set(); let total = 0;
  async function visit(directory) {
    for (const entry of await readdir(directory, {withFileTypes:true})) {
      const full = resolve(directory, entry.name);
      const path = relative(siteRoot, full).split(sep).join('/');
      if (!inside(siteRoot, full) || entry.name.startsWith('.') || !/^[\w.-]{1,120}$/.test(entry.name) || PRIVATE_PATH.test(path)) fail('PRIVATE_OR_UNSAFE_PATH');
      const folded = path.toLowerCase(); if (seen.has(folded)) fail('PATH_DUPLICATE'); seen.add(folded);
      if (seen.size > 5000) fail('FILE_COUNT');
      const stat = await lstat(full);
      if (stat.isSymbolicLink()) fail('FILE_LINK_OR_TYPE');
      const resolved = await realpath(full);
      if (!inside(key(canonical), key(resolved))) fail('PATH_ESCAPE');
      if (stat.isDirectory()) {
        if (!['assets','src','data'].includes(path.split('/')[0])) fail('UNAPPROVED_DIRECTORY');
        await visit(full);
      } else {
        if (!stat.isFile() || stat.nlink !== 1) fail('FILE_LINK_OR_TYPE');
        if (!allowedPath(path)) fail('UNAPPROVED_FILE');
        total += stat.size; if (total > 64 * MiB) fail('SITE_SIZE');
        files.set(path, {full, size:stat.size});
      }
    }
  }
  await visit(siteRoot);
  return files;
}

function png(bytes) {
  if (bytes.length < 45 || !bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) fail('ASSET_SIGNATURE');
  let cursor = 8, count = 0, hasData = false, ended = false;
  while (cursor + 12 <= bytes.length) {
    if (++count > 4096) fail('ASSET_STRUCTURE');
    const length = bytes.readUInt32BE(cursor), type = bytes.toString('ascii', cursor + 4, cursor + 8);
    if (!/^[A-Za-z]{4}$/.test(type) || cursor + 12 + length > bytes.length) fail('ASSET_STRUCTURE');
    if (count === 1) {
      if (type !== 'IHDR' || length !== 13) fail('ASSET_STRUCTURE');
      const width = bytes.readUInt32BE(cursor + 8), height = bytes.readUInt32BE(cursor + 12);
      if (!width || !height || width > 8192 || height > 8192) fail('ASSET_DIMENSIONS');
    }
    // Text, EXIF and C2PA content-credential chunks can carry authors, devices, prompts or accounts.
    if (['tEXt','zTXt','iTXt','eXIf','caBX'].includes(type)) fail('ASSET_PRIVATE_METADATA');
    if (type === 'IDAT') hasData = true;
    cursor += length + 12;
    if (type === 'IEND') { if (length || cursor !== bytes.length) fail('ASSET_STRUCTURE'); ended = true; break; }
  }
  if (!ended || !hasData) fail('ASSET_STRUCTURE');
}
function webp(bytes) {
  if (bytes.length < 20 || bytes.toString('ascii',0,4) !== 'RIFF' || bytes.toString('ascii',8,12) !== 'WEBP' || bytes.readUInt32LE(4) + 8 !== bytes.length) fail('ASSET_SIGNATURE');
  let cursor = 12, count = 0, hasImage = false;
  while (cursor + 8 <= bytes.length) {
    if (++count > 4096) fail('ASSET_STRUCTURE');
    const type = bytes.toString('ascii',cursor,cursor+4), length = bytes.readUInt32LE(cursor+4);
    if (cursor + length + 8 + (length % 2) > bytes.length) fail('ASSET_STRUCTURE');
    if (['VP8 ','VP8L','ANMF'].includes(type) && length > 0) hasImage = true;
    if (['EXIF','XMP ','C2PA'].includes(type)) fail('ASSET_PRIVATE_METADATA');
    cursor += length + 8 + (length % 2);
  }
  if (cursor !== bytes.length || !hasImage) fail('ASSET_STRUCTURE');
}
// Header segments before the scan: APP1 (EXIF/XMP), APP11 (JUMBF/C2PA) and COM are refused.
function jpeg(bytes) {
  let cursor = 2, count = 0;
  while (cursor + 4 <= bytes.length) {
    if (++count > 4096 || bytes[cursor] !== 0xff) fail('ASSET_STRUCTURE');
    const marker = bytes[cursor + 1];
    if (marker === 0xda) return;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { cursor += 2; continue; }
    const length = bytes.readUInt16BE(cursor + 2);
    if (length < 2 || cursor + 2 + length > bytes.length) fail('ASSET_STRUCTURE');
    if ([0xe1, 0xeb, 0xfe].includes(marker)) fail('ASSET_PRIVATE_METADATA');
    cursor += 2 + length;
  }
  fail('ASSET_STRUCTURE');
}
function media(bytes, path) {
  const extension = extname(path);
  if (extension === '.png') png(bytes);
  else if (extension === '.webp') webp(bytes);
  else if (extension === '.pdf') {
    if (!/^%PDF-(?:1\.[0-7]|2\.0)(?:\r?\n|\r)/.test(bytes.toString('ascii',0,12)) || !/%%EOF\s*$/.test(bytes.subarray(-1024).toString('latin1'))) fail('ASSET_SIGNATURE');
    if (/\/(?:JavaScript|JS|Launch|OpenAction|AA|RichMedia|EmbeddedFile)\b/.test(bytes.toString('latin1'))) fail('PDF_ACTIVE_CONTENT');
  } else if (extension === '.jpg' || extension === '.jpeg') {
    if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes.at(-2) !== 0xff || bytes.at(-1) !== 0xd9) fail('ASSET_SIGNATURE');
    jpeg(bytes);
  } else if (extension === '.svg') {
    let text; try { text = new TextDecoder('utf-8',{fatal:true}).decode(bytes); } catch { fail('ASSET_SIGNATURE'); }
    if (!/^\s*<svg(?:\s|>)/u.test(text) || !/<\/svg>\s*$/u.test(text) || /<!DOCTYPE|<!ENTITY|<script\b|<foreignObject\b|\bon\w+\s*=|(?:href|src)\s*=\s*["']\s*(?!#)[^"']|@import|url\(\s*["']?\s*(?!#)/iu.test(text)) fail('SVG_ACTIVE_OR_EXTERNAL');
  }
}
function contentAssetReferences(content) {
  return [...Object.values(content.cv?.pdfs ?? {}), ...content.glyphs.map(item => item.asset)];
}
function contentCount(content) { return content.journey.length + Number(Boolean(content.cv)) + content.laboratory.length + content.glyphs.length + content.principles.length; }
function validateContent(raw, repos, options) {
  try { return parseApprovedContent(raw, repos, options); } catch { fail('CONTENT_SCHEMA'); }
}
function validSnapshot(raw) {
  const object = value => value && typeof value === 'object' && !Array.isArray(value);
  const count = value => value === null || Number.isSafeInteger(value) && value >= 0;
  const date = value => typeof value === 'string' && Number.isFinite(Date.parse(value)) && new Date(value).toISOString() === value;
  return object(raw) && Object.keys(raw).every(name => SNAPSHOT_FIELDS.includes(name)) &&
    object(raw.profile) && Object.keys(raw.profile).length === 2 && Object.keys(raw.profile).every(name => ['public_repos','followers'].includes(name)) && count(raw.profile.public_repos) && count(raw.profile.followers) &&
    date(raw.fetchedAt) && ['snapshot','live'].includes(raw.kind) && typeof raw.complete === 'boolean' &&
    Array.isArray(raw.repos) && raw.repos.length <= 2000 && raw.repos.every(repo => object(repo) && safeRepo(repo) && repo.private === false &&
      Object.keys(repo).every(name => REPO_FIELDS.includes(name)) &&
      (repo.description === null || typeof repo.description === 'string' && repo.description.length <= 4096) &&
      (repo.language === null || typeof repo.language === 'string' && repo.language.length <= 256) &&
      count(repo.stargazers_count) && count(repo.forks_count) && (repo.updated_at === null || date(repo.updated_at) || typeof repo.updated_at === 'string' && Number.isFinite(Date.parse(repo.updated_at))) &&
      (repo.pushed_at === undefined || repo.pushed_at === null || typeof repo.pushed_at === 'string' && Number.isFinite(Date.parse(repo.pushed_at))) &&
      typeof repo.archived === 'boolean' && typeof repo.fork === 'boolean');
}

/** Read-only prepublication gate. It validates actual bytes without copying,
 * serializing, logging or publishing any approved candidate document. */
export async function auditContent({siteRoot = DEFAULT_ROOT, contentFile, demoOrigins = [], siteOrigin = 'https://thedevorger.github.io'} = {}) {
  siteRoot = resolve(siteRoot);
  const files = await inventory(siteRoot);
  const rawSnapshot = await jsonFile(resolve(siteRoot,'data/github.json'),4 * MiB);
  if (!validSnapshot(rawSnapshot)) fail('SNAPSHOT_SCHEMA');
  let snapshot; try { snapshot = parseSnapshot(rawSnapshot); } catch { fail('SNAPSHOT_SCHEMA'); }
  if (!snapshot.fetchedAt || snapshot.repos.length !== rawSnapshot.repos.length || rawSnapshot.complete && !snapshot.complete) fail('SNAPSHOT_SCHEMA');
  const options = {demoOrigins,siteOrigin};
  const content = validateContent(files.has('data/content.json') ? await jsonFile(resolve(siteRoot,'data/content.json'),2 * MiB) : null, snapshot.repos, options);
  let candidate = null;
  if (contentFile !== undefined) {
    const path = resolve(contentFile); let canonical;
    try { canonical = await realpath(path); } catch { fail('CANDIDATE_MISSING'); }
    if (inside(key(siteRoot),key(path)) || inside(key(siteRoot),key(canonical))) fail('CANDIDATE_MUST_STAY_OUTSIDE_SITE');
    candidate = validateContent(await jsonFile(path,2 * MiB),snapshot.repos,options);
  }
  let projectBriefs = 0;
  if (files.has('data/project-evidence.json')) {
    const raw = await jsonFile(resolve(siteRoot,'data/project-evidence.json'),64 * 1024);
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) fail('PROJECT_EVIDENCE_SCHEMA');
    try {
      const {parseProjectEvidence} = await import('../site/src/project-evidence.mjs');
      const evidence = parseProjectEvidence(raw,snapshot.repos);
      projectBriefs = Array.isArray(evidence) ? evidence.length : evidence.projects.length;
    } catch { fail('PROJECT_EVIDENCE_SCHEMA'); }
  }
  const referenced = new Set();
  for (const bundle of [content, candidate].filter(Boolean)) {
    const withinDocument = new Set();
    for (const asset of contentAssetReferences(bundle)) {
      const folded = asset.toLowerCase(); if (withinDocument.has(folded)) fail('ASSET_REFERENCE_DUPLICATE'); withinDocument.add(folded); referenced.add(folded);
      if (!files.has(asset)) fail('ASSET_MISSING');
    }
  }
  for (const [path,{full}] of files) {
    if ((path.startsWith('assets/cv/') || path.startsWith('assets/glyphs/')) && !referenced.has(path.toLowerCase())) fail('ASSET_UNREFERENCED');
    if (path.endsWith('.pdf') && !path.startsWith('assets/cv/')) fail('PDF_LOCATION');
    const bytes = await regularFile(full, path.endsWith('.pdf') ? 10 * MiB : 8 * MiB);
    if (path.startsWith('assets/')) media(bytes,path);
  }
  return {files:files.size, contentRecords:contentCount(content), candidateRecords:candidate ? contentCount(candidate) : 0, projectBriefs, referencedAssets:referenced.size};
}

export async function contentAuditCli(args = process.argv.slice(2), {stdout = console.log, stderr = console.error} = {}) {
  const options = {demoOrigins:[]}; const seen = new Set();
  try {
    if (args.length === 1 && args[0] === '--help') { stdout('Usage: node scripts/validate-content.mjs [--site-root <site>] [--content <approved-json-outside-site>] [--site-origin <https-origin>] [--demo-origin <approved-https-origin>]'); return 0; }
    for (let index = 0; index < args.length; index += 2) {
      const flag = args[index], value = args[index + 1];
      if (!['--site-root','--content','--site-origin','--demo-origin'].includes(flag) || typeof value !== 'string' || value.startsWith('--') || (flag !== '--demo-origin' && seen.has(flag))) fail('CLI_OPTIONS');
      seen.add(flag);
      if (flag === '--demo-origin') options.demoOrigins.push(value);
      else options[{'--site-root':'siteRoot','--content':'contentFile','--site-origin':'siteOrigin'}[flag]] = value;
    }
    const result = await auditContent(options);
    stdout(`Content audit passed: ${result.files} files; ${result.contentRecords} public content records; ${result.candidateRecords} external candidate records; ${result.projectBriefs} project briefs; ${result.referencedAssets} referenced assets.`);
    return 0;
  } catch (error) { stderr(error?.code ? `Content audit failed [${error.code}]` : 'Content audit failed [UNEXPECTED]'); return 1; }
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) process.exitCode = await contentAuditCli();
