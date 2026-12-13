import {OWNER, safeRepo} from './model.mjs';
import {readGithubJson} from './project-api.mjs';

export const MAX_EVIDENCE_BYTES = 64 * 1024;
const LOCALES = ['en', 'tr', 'de'];
const validated = new WeakSet();
const fail = reason => { throw new TypeError(`Invalid project evidence: ${reason}`); };
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value) &&
  [Object.prototype, null].includes(Object.getPrototypeOf(value));

function fields(value, names, reason) {
  if (!object(value) || Object.keys(value).some(key => !names.includes(key)) || names.some(key => !Object.hasOwn(value, key))) fail(reason);
}
function text(value, maximum = 900) {
  if (typeof value !== 'string' || !value.trim() || value.length > maximum || /[\u0000-\u001f\u007f]/u.test(value)) fail('text');
  return value;
}
function freeze(value) {
  for (const child of Object.values(value)) if (child && typeof child === 'object') freeze(child);
  return Object.freeze(value);
}
function catalogue(repositories) {
  if (!Array.isArray(repositories)) fail('catalogue');
  return new Map(repositories.filter(repo => safeRepo(repo) && repo.url === `https://github.com/${OWNER}/${encodeURIComponent(repo.name)}`)
    .map(repo => [`${OWNER}/${repo.name}`, repo]));
}
function source(raw, repositoryFullName) {
  fields(raw, ['id', 'url'], 'source fields');
  if (typeof raw.id !== 'string' || !/^[a-z][a-z0-9-]{0,39}$/.test(raw.id)) fail('source identifier');
  if (typeof raw.url !== 'string' || raw.url.length > 2048 || /[\\\s%\u0000-\u001f\u007f]/u.test(raw.url)) fail('source URL');
  let url;
  try { url = new URL(raw.url); } catch { fail('source URL'); }
  const prefix = `/${repositoryFullName}/blob/`;
  if (url.origin !== 'https://github.com' || url.username || url.password || url.port || url.search || url.hash ||
      url.href !== raw.url || !url.pathname.startsWith(prefix)) fail('source ownership');
  const segments = url.pathname.slice(prefix.length).split('/');
  if (!/^[a-f0-9]{40}$/.test(segments.shift()) || !segments.length ||
      segments.some(part => !/^[A-Za-z0-9_.-]+$/.test(part) || part === '.' || part === '..')) fail('immutable source path');
  return {id: raw.id, url: raw.url};
}

/** Public-source technical briefs are distinct from owner-approved biography.
 * Any invalid record rejects the document instead of publishing a partial draft. */
export function parseProjectEvidence(raw, repositories = [], {now = Date.now()} = {}) {
  const allowed = catalogue(repositories);
  if (!Number.isFinite(now)) fail('clock');
  const result = {projects: []};
  if (raw !== null && raw !== undefined) {
    let encoded;
    try { encoded = JSON.stringify(raw); } catch { fail('encoding'); }
    if (typeof encoded !== 'string' || encoded.length > MAX_EVIDENCE_BYTES || new TextEncoder().encode(encoded).length > MAX_EVIDENCE_BYTES) fail('byte limit');
    fields(raw, ['schemaVersion', 'projects'], 'document fields');
    if (raw.schemaVersion !== 1 || !Array.isArray(raw.projects) || raw.projects.length > 12) fail('document contract');
    const seen = new Set();
    result.projects = raw.projects.map(record => {
      fields(record, ['repositoryFullName', 'observedAt', 'sources', 'paragraphs', 'technologies'], 'project fields');
      const repositoryFullName = record.repositoryFullName;
      if (typeof repositoryFullName !== 'string' || !allowed.has(repositoryFullName) || seen.has(repositoryFullName)) fail('current public identity');
      seen.add(repositoryFullName);
      if (typeof record.observedAt !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(record.observedAt) ||
          !Number.isFinite(Date.parse(record.observedAt)) || new Date(record.observedAt).toISOString() !== record.observedAt || Date.parse(record.observedAt) > now) fail('observation date');
      if (!Array.isArray(record.sources) || !record.sources.length || record.sources.length > 4) fail('source list');
      const sources = record.sources.map(value => source(value, repositoryFullName));
      if (new Set(sources.map(item => item.id)).size !== sources.length || new Set(sources.map(item => item.url)).size !== sources.length) fail('duplicate source');
      fields(record.paragraphs, LOCALES, 'paragraph locales');
      const paragraphs = Object.fromEntries(LOCALES.map(locale => {
        const values = record.paragraphs[locale];
        if (!Array.isArray(values) || !values.length || values.length > 2) fail('paragraph count');
        return [locale, values.map(value => text(value))];
      }));
      if (new Set(LOCALES.map(locale => paragraphs[locale].length)).size !== 1) fail('paragraph locale parity');
      if (!Array.isArray(record.technologies) || record.technologies.length > 12) fail('technology list');
      const names = new Set();
      const technologies = record.technologies.map(technology => {
        fields(technology, ['name', 'sourceIds'], 'technology fields');
        const name = text(technology.name, 48);
        if (names.has(name.toLowerCase())) fail('duplicate technology');
        names.add(name.toLowerCase());
        const sourceIds = technology.sourceIds;
        if (!Array.isArray(sourceIds) || !sourceIds.length || sourceIds.length > 4 || new Set(sourceIds).size !== sourceIds.length ||
            sourceIds.some(id => typeof id !== 'string' || !sources.some(item => item.id === id))) fail('technology provenance');
        return {name, sourceIds: [...sourceIds]};
      });
      return {repositoryFullName, observedAt: record.observedAt, sources, paragraphs, technologies};
    });
  }
  freeze(result); validated.add(result); return result;
}

export function isProjectEvidence(bundle) { return object(bundle) && validated.has(bundle); }

/** One bounded same-origin data request, never a per-repository API fan-out. */
export async function loadProjectEvidence(repositories, {fetchImpl = globalThis.fetch, signal} = {}) {
  const deadline = AbortSignal.timeout(5000);
  const combined = signal ? AbortSignal.any([signal, deadline]) : deadline;
  combined.throwIfAborted();
  const response = await fetchImpl(new URL('../data/project-evidence.json', import.meta.url), {credentials: 'omit', redirect: 'error', signal: combined});
  if (!response.ok) { await response.body?.cancel(); throw Error('Project evidence unavailable'); }
  return parseProjectEvidence(await readGithubJson(response, MAX_EVIDENCE_BYTES), repositories);
}

function brief(bundle, name, locale) {
  if (!isProjectEvidence(bundle) || !LOCALES.includes(locale)) fail('validated bundle or locale');
  return bundle.projects.find(item => item.repositoryFullName === `${OWNER}/${name}`) ?? null;
}

export function summaryFor(bundle, name, locale = 'en') { return brief(bundle, name, locale)?.paragraphs[locale][0] ?? null; }

/** Every node retains source URLs and references to current catalogue records. */
export function evidenceTechnologies(bundle, repositories) {
  if (!isProjectEvidence(bundle)) fail('validated bundle');
  const allowed = catalogue(repositories);
  const rows = new Map();
  for (const project of bundle.projects) {
    const repo = allowed.get(project.repositoryFullName);
    if (!repo) continue;
    for (const technology of project.technologies) {
      const key = technology.name.toLowerCase();
      if (!rows.has(key)) rows.set(key, {name: technology.name, repositories: [], sources: []});
      const row = rows.get(key);
      row.repositories.push(repo);
      row.sources.push(...technology.sourceIds.map(id => project.sources.find(item => item.id === id).url));
    }
  }
  return [...rows.values()].map(row => ({...row, sources: [...new Set(row.sources)]})).sort((a, b) => a.name.localeCompare(b.name, 'en'));
}

export const EVIDENCE_MESSAGES = {
  en: {projectEvidenceTitle: 'Technical brief', projectEvidenceNote: 'A summary of public documentation, with sources pinned to a commit. It does not establish personal contributions or independent verification.', projectEvidenceSource: 'Pinned documentation', projectEvidenceObserved: 'Source observed', projectEvidenceTechnologies: 'Documented technologies'},
  tr: {projectEvidenceTitle: 'Teknik özet', projectEvidenceNote: 'Commit sürümüne sabitlenmiş açık belgelerden derlenmiştir. Kişisel katkı veya bağımsız doğrulama iddiası içermez.', projectEvidenceSource: 'Sürüme sabitlenmiş belge', projectEvidenceObserved: 'Kaynak inceleme zamanı', projectEvidenceTechnologies: 'Belgelenen teknolojiler'},
  de: {projectEvidenceTitle: 'Technischer Überblick', projectEvidenceNote: 'Zusammenfassung öffentlicher Dokumentation mit Quellen aus einem festen Commit. Daraus werden weder persönliche Beiträge noch eine unabhängige Prüfung abgeleitet.', projectEvidenceSource: 'Versionsgebundene Dokumentation', projectEvidenceObserved: 'Quelle eingesehen', projectEvidenceTechnologies: 'Dokumentierte Technologien'}
};

/** Empty/missing briefs stay hidden; all source content enters through text nodes. */
export function renderProjectEvidence(root, bundle, repositoryName, {locale = 'en', translate, compact = false} = {}) {
  if (!root) return;
  root.replaceChildren(); root.hidden = true;
  const project = brief(bundle, repositoryName, locale);
  if (!project) return;
  const doc = root.ownerDocument;
  const t = translate ?? (key => EVIDENCE_MESSAGES[locale][key]);
  const node = (tag, value, className) => { const el = doc.createElement(tag); if (value !== undefined) el.textContent = value; if (className) el.className = className; return el; };
  const link = (label, href) => { const el = node('a', label); el.href = href; el.target = '_blank'; el.rel = 'noopener noreferrer'; return el; };
  if (!compact) root.append(node('h3', t('projectEvidenceTitle')), node('p', t('projectEvidenceNote'), 'micro'));
  for (const paragraph of (compact ? project.paragraphs[locale].slice(0, 1) : project.paragraphs[locale])) root.append(node('p', paragraph));
  if (!compact && project.technologies.length) {
    root.append(node('h4', t('projectEvidenceTechnologies')));
    const list = node('ul', undefined, 'evidence-technologies');
    for (const technology of project.technologies) {
      const item = node('li');
      item.append(link(technology.name, project.sources.find(source => source.id === technology.sourceIds[0]).url)); list.append(item);
    }
    root.append(list);
  }
  const sources = node('p', undefined, 'micro');
  for (const item of project.sources) {
    if (sources.childNodes.length) sources.append(doc.createTextNode(' · '));
    sources.append(link(`${t('projectEvidenceSource')} (${item.id}) ↗`, item.url));
  }
  root.append(sources);
  if (!compact) {
    const observed = node('p', `${t('projectEvidenceObserved')}: `, 'micro');
    const time = node('time', new Intl.DateTimeFormat(locale, {dateStyle: 'medium', timeZone: 'UTC'}).format(new Date(project.observedAt)));
    time.dateTime = project.observedAt; observed.append(time); root.append(observed);
  }
  root.hidden = false;
}
