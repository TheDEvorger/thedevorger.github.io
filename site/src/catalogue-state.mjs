import {safeRepo, selectRepos} from './model.mjs';

export const CATALOGUE_PAGE_SIZE = 40;
const KEYS = ['q', 'language', 'sort', 'type', 'status', 'project'];
const cleanText = (value, limit) => typeof value === 'string' && value.length <= limit && !/[\u0000-\u001f\u007f]/u.test(value) ? value.trim() : '';
const choice = (value, options, fallback = '') => options.includes(value) ? value : fallback;

export function catalogueFilters(input = {}) {
  return {
    query: cleanText(input.query, 160),
    language: cleanText(input.language, 80),
    sort: choice(input.sort, ['updated', 'stars', 'name'], 'updated'),
    type: choice(input.type, ['original', 'fork']),
    status: choice(input.status, ['active', 'archived'])
  };
}

function pageUrl(value) {
  const url = new URL(value);
  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) throw Error('Invalid catalogue URL');
  return url;
}

/** Parse data, never navigation destinations. First duplicate wins deterministically. */
export function readCatalogueLocation(value) {
  const {searchParams:params} = pageUrl(value);
  const candidate = params.get('project');
  return {
    ...catalogueFilters({query:params.get('q'), language:params.get('language'), sort:params.get('sort'), type:params.get('type'), status:params.get('status')}),
    project: safeRepo({name:candidate}) ? candidate : null,
    hasProject:params.has('project')
  };
}

/** Shared URLs deliberately exclude every unrelated incoming query/fragment. */
export function catalogueLocation(value, input, {project = null, share = false} = {}) {
  const url = pageUrl(value);
  const filters = catalogueFilters(input);
  if (share) { url.search = ''; url.hash = 'projects'; }
  else for (const key of KEYS) url.searchParams.delete(key);
  for (const [key, item] of Object.entries({q:filters.query, language:filters.language, sort:filters.sort === 'updated' ? '' : filters.sort, type:filters.type, status:filters.status})) {
    if (item) url.searchParams.set(key, item);
  }
  if (project !== null) {
    if (!safeRepo({name:project})) throw Error('Invalid project link');
    url.searchParams.set('project', project);
  }
  return url.href;
}

export function projectFromLocation(value, repositories) {
  const {project} = readCatalogueLocation(value);
  return project ? repositories.find(repo => safeRepo(repo) && repo.name.toLowerCase() === project.toLowerCase()) ?? null : null;
}

export function cataloguePage(repositories, input, limit = CATALOGUE_PAGE_SIZE) {
  const filters = catalogueFilters(input);
  const matches = selectRepos(repositories, filters).filter(repo =>
    (!filters.type || (filters.type === 'fork' ? repo.fork : !repo.fork)) &&
    (!filters.status || (filters.status === 'archived' ? repo.archived : !repo.archived)));
  const maximum = Number.isSafeInteger(limit) ? Math.max(CATALOGUE_PAGE_SIZE, Math.min(2000, limit)) : CATALOGUE_PAGE_SIZE;
  return {items:matches.slice(0, maximum), total:matches.length, hasMore:matches.length > maximum};
}
