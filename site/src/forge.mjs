import {OWNER, safeRepo} from './model.mjs';
import {fetchProjectReleases} from './releases.mjs';

export const MAX_FORGE_PROJECTS = 20;
export const MAX_FORGE_RELEASES = 500;
export const MAX_FORGE_ASSETS = 2000;

/** File format only: an extension does not establish platform compatibility. */
export function assetFormat(name) {
  const match = typeof name === 'string' && /\.(exe|msi|apk|zip|7z|tar\.gz|tgz|dmg|deb|rpm|pdf|sig|asc|sha256)$/i.exec(name);
  return match ? match[1].toUpperCase() : null;
}

/** Current validated catalogue is the allowlist; selections never supply URLs. */
export function forgeRepositories(repositories) {
  const seen = new Set();
  return (Array.isArray(repositories) ? repositories : []).filter(repo => {
    if (!safeRepo(repo) || repo.url !== `https://github.com/${OWNER}/${encodeURIComponent(repo.name)}` || seen.has(repo.name.toLowerCase())) return false;
    seen.add(repo.name.toLowerCase());
    return true;
  }).sort((a, b) => a.name.localeCompare(b.name));
}

/** On-demand serial queue, bounded body/page budgets inherited from releases.mjs. */
export async function fetchForge(repositories, {project = '', signal, fetchReleases = fetchProjectReleases, onProgress, cache = new Map()} = {}) {
  const allowed = forgeRepositories(repositories);
  const requested = project ? allowed.filter(repo => repo.name === project) : allowed;
  if (project && requested.length !== 1) throw Error('Project is not in the verified public catalogue');
  const selected = requested.slice(0, MAX_FORGE_PROJECTS);
  const deadline = AbortSignal.timeout(60000);
  const combined = signal ? AbortSignal.any([signal, deadline]) : deadline;
  const result = {projects: [], errors: [], complete: selected.length === requested.length, checked: 0,
    total: requested.length, limited: selected.length < requested.length, stopped: false, fetchedAt: null};
  let releaseCount = 0;
  let assetCount = 0;
  for (const repo of selected) {
    combined.throwIfAborted();
    try {
      const data = cache.get(repo.name) ?? await fetchReleases(repo.name, {signal: combined});
      combined.throwIfAborted();
      cache.set(repo.name, data);
      if (cache.size > MAX_FORGE_PROJECTS) cache.delete(cache.keys().next().value);
      const releases = [];
      for (const release of data.releases) {
        if (releaseCount >= MAX_FORGE_RELEASES || assetCount >= MAX_FORGE_ASSETS) {
          result.complete = false; result.limited = true; result.stopped = true; break;
        }
        const assets = release.assets.slice(0, MAX_FORGE_ASSETS - assetCount);
        if (assets.length < release.assets.length) {
          result.complete = false; result.limited = true; result.stopped = true;
        }
        releases.push({...release, assets});
        releaseCount++; assetCount += assets.length;
      }
      result.projects.push({...data, releases, repository: repo.name});
      if (!data.complete) result.complete = false;
    } catch (error) {
      combined.throwIfAborted();
      result.complete = false;
      result.errors.push({repository: repo.name, status: error.status ?? null, rateLimited: error.rateLimited === true,
        retryAt: error.retryAt ?? null});
      // Stop the queue on forbidden/rate-limited responses instead of amplifying API failures.
      if (error.status === 403 || error.status === 429) result.stopped = true;
    }
    result.checked++;
    result.fetchedAt = new Date().toISOString();
    if ((releaseCount >= MAX_FORGE_RELEASES || assetCount >= MAX_FORGE_ASSETS) && result.checked < selected.length) {
      result.complete = false; result.limited = true; result.stopped = true;
    }
    onProgress?.({...result, projects: [...result.projects], errors: [...result.errors]});
    if (result.stopped) break;
  }
  return result;
}

export function selectForge(projects, {query = '', project = ''} = {}) {
  const needle = query.trim().toLowerCase();
  return projects.filter(row => !project || row.repository === project).flatMap(row => row.releases
    .filter(release => `${row.repository} ${release.name} ${release.tag} ${release.assets.map(asset => asset.name).join(' ')}`.toLowerCase().includes(needle))
    .map(release => ({repository: row.repository, ...release})));
}
