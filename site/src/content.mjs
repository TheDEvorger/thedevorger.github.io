import {OWNER, safeRepo} from './model.mjs';
import {parseMarkdown} from './markdown.mjs';

const LANGUAGES = ['en', 'tr', 'de'];
const bundles = new WeakSet();
const own = (value, key) => Object.hasOwn(value, key);
const fail = message => { throw new TypeError(`Invalid approved content: ${message}`); };
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
function freeze(value) {
  for (const child of Object.values(value)) if (child && typeof child === 'object') freeze(child);
  return Object.freeze(value);
}
function fields(value, allowed, label) {
  if (!object(value) || Object.keys(value).some(key => !allowed.includes(key))) fail(label);
}
function text(value, limit = 2000) {
  if (typeof value !== 'string' || !value.trim() || value.length > limit || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(value)) fail('text');
  return value;
}
function identifier(value) {
  if (typeof value !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) || value.length > 80) fail('identifier');
  return value;
}
function localized(value, limit = 2000) {
  fields(value, LANGUAGES, 'locales');
  return Object.fromEntries(LANGUAGES.map(lang => [lang, text(value[lang], limit)]));
}
function approved(value) {
  if (value.publicationStatus !== 'approved') fail('publication approval required');
}
function list(value, maximum, parser) {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > maximum) fail('list limit');
  const seen = new Set();
  return value.map(item => {
    const result = parser(item);
    if (seen.has(result.id)) fail('duplicate ID');
    seen.add(result.id);
    return result;
  });
}
function date(value, optional = false) {
  if (optional && (value === null || value === undefined)) return null;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0, 10) !== value) fail('date');
  return value;
}
function localAsset(value, folder, extensions) {
  if (typeof value !== 'string' || !new RegExp(`^assets/${folder}/[a-zA-Z0-9][a-zA-Z0-9._-]{0,100}\\.(${extensions})$`).test(value)) fail('local asset');
  return value;
}
function source(value, repository) {
  if (typeof value !== 'string' || /[\\\s\u0000-\u001f\u007f%]/u.test(value) || /\/(?:\.|\.\.)(?:\/|$)/u.test(value)) fail('source URL');
  let url;
  try { url = new URL(value); } catch { fail('source URL'); }
  const prefix = `/${repository}`.toLowerCase();
  const path = url.pathname.toLowerCase();
  if (url.protocol !== 'https:' || url.hostname !== 'github.com' || url.port || url.username || url.password || url.search || !(path === prefix || path.startsWith(prefix + '/'))) fail('source ownership');
  return url.href;
}
function projectReference(value, allowed) {
  if (typeof value !== 'string' || !allowed.has(value.toLowerCase())) fail('repository identity');
  return allowed.get(value.toLowerCase());
}
function secureOrigin(value) {
  if (typeof value !== 'string') return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.port && !url.username && !url.password && url.origin === value;
  } catch { return false; }
}
function record(value, allowedFields, allowed) {
  fields(value, ['id', 'publicationStatus', 'repositoryFullName', 'sourceUrl', ...allowedFields], 'record fields');
  approved(value);
  const repositoryFullName = projectReference(value.repositoryFullName, allowed);
  return {id:identifier(value.id), repositoryFullName, sourceUrl:source(value.sourceUrl, repositoryFullName)};
}

/** A missing document publishes nothing. A supplied document fails closed rather
 * than silently including a draft, unknown field or unverified repository. */
export function parseApprovedContent(raw, repositories = [], {demoOrigins = [], siteOrigin = 'https://thedevorger.github.io'} = {}) {
  if (!Array.isArray(repositories)) fail('repositories');
  if (!secureOrigin(siteOrigin) || !Array.isArray(demoOrigins) || demoOrigins.length > 32 || !demoOrigins.every(secureOrigin)) fail('demo origin configuration');
  const allowed = new Map(repositories.filter(repo => safeRepo(repo) && repo.url === `https://github.com/${OWNER}/${encodeURIComponent(repo.name)}`).map(repo => [`${OWNER}/${repo.name}`.toLowerCase(), `${OWNER}/${repo.name}`]));
  const result = {journey:[], cv:null, laboratory:[], glyphs:[], principles:[]};
  if (raw === null || raw === undefined) { freeze(result); bundles.add(result); return result; }
  let serialized;
  try { serialized = JSON.stringify(raw); } catch { fail('document encoding'); }
  if (typeof serialized !== 'string' || serialized.length > 2 * 1024 * 1024 || new TextEncoder().encode(serialized).length > 2 * 1024 * 1024) fail('document byte limit');
  fields(raw, ['schemaVersion', 'journey', 'cv', 'laboratory', 'glyphs', 'principles'], 'document fields');
  if (raw.schemaVersion !== 1) fail('schema version');
  result.journey = list(raw.journey, 80, value => {
    const base = record(value, ['type', 'start', 'end', 'titles', 'descriptions'], allowed);
    if (!['career', 'education'].includes(value.type)) fail('journey type');
    const start = date(value.start);
    const end = date(value.end, true);
    if (end !== null && end < start) fail('date order');
    return {...base, type:value.type, start, end, titles:localized(value.titles, 200), descriptions:localized(value.descriptions)};
  }).sort((a, b) => b.start.localeCompare(a.start) || a.id.localeCompare(b.id));
  if (raw.cv !== undefined && raw.cv !== null) {
    const value = raw.cv;
    const base = record(value, ['titles', 'summaries', 'sections', 'pdfs'], allowed);
    const sections = list(value.sections, 20, section => {
      fields(section, ['id', 'headings', 'texts'], 'CV section');
      return {id:identifier(section.id), headings:localized(section.headings, 200), texts:localized(section.texts, 10000)};
    });
    if (!sections.length) fail('empty CV');
    const pdfs = {};
    if (value.pdfs !== undefined) {
      fields(value.pdfs, LANGUAGES, 'PDF locales');
      for (const lang of LANGUAGES) if (own(value.pdfs, lang)) pdfs[lang] = localAsset(value.pdfs[lang], 'cv', 'pdf');
    }
    result.cv = {...base, titles:localized(value.titles, 200), summaries:localized(value.summaries), sections, pdfs};
  }
  const slugs = new Set();
  result.laboratory = list(raw.laboratory, 80, value => {
    const base = record(value, ['slug', 'titles', 'summaries', 'type', 'status', 'sourceLocale', 'content', 'updatedAt', 'demoUrl'], allowed);
    const slug = identifier(value.slug);
    if (slugs.has(slug)) fail('duplicate slug');
    slugs.add(slug);
    if (!['article', 'demo'].includes(value.type) || !['concept', 'prototype', 'active', 'released', 'archived'].includes(value.status) || !LANGUAGES.includes(value.sourceLocale)) fail('laboratory kind/status/locale');
    const item = {...base, slug, titles:localized(value.titles, 200), summaries:localized(value.summaries), type:value.type, status:value.status, sourceLocale:value.sourceLocale, updatedAt:date(value.updatedAt, true)};
    if (value.type === 'article') {
      if (value.demoUrl !== undefined) fail('article demo URL');
      fields(value.content, LANGUAGES, 'article locales');
      if (!own(value.content, value.sourceLocale)) fail('missing source language');
      item.content = {};
      for (const lang of LANGUAGES) if (own(value.content, lang)) {
        item.content[lang] = text(value.content[lang], 512 * 1024);
        parseMarkdown(item.content[lang], {name:base.repositoryFullName.split('/')[1]});
      }
    } else {
      if (value.content !== undefined) fail('demo inline code');
      let url;
      try { url = new URL(value.demoUrl); } catch { fail('demo URL'); }
      if (typeof value.demoUrl !== 'string' || /[\\\s\u0000-\u001f\u007f%]/u.test(value.demoUrl) || url.protocol !== 'https:' || url.username || url.password || url.port || url.origin === siteOrigin || !demoOrigins.includes(url.origin)) fail('approved separate demo origin');
      item.demoUrl = url.href;
    }
    return item;
  });
  result.glyphs = list(raw.glyphs, 240, value => {
    const base = record(value, ['names', 'transliteration', 'version', 'asset'], allowed);
    return {...base, names:localized(value.names, 200), transliteration:text(value.transliteration, 100), version:text(value.version, 100), asset:localAsset(value.asset, 'glyphs', 'png|webp')};
  });
  result.principles = list(raw.principles, 12, value => {
    const base = record(value, ['titles', 'descriptions'], allowed);
    return {...base, titles:localized(value.titles, 200), descriptions:localized(value.descriptions)};
  });
  freeze(result);
  bundles.add(result);
  return result;
}

export function isApprovedContent(value) { return object(value) && bundles.has(value); }

export function laboratoryIndex(content, locale = 'en') {
  if (!isApprovedContent(content) || !LANGUAGES.includes(locale)) fail('index input');
  return content.laboratory.map(item => ({...item, contentLocale:item.content && own(item.content, locale) ? locale : item.sourceLocale, fallback:item.type === 'article' && !own(item.content, locale)}));
}
