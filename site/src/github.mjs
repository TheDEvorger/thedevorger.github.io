import {OWNER, parseSnapshot, safeRepo} from './model.mjs';
import {githubHttpError, readGithubJson, assertGithubRequestAllowed, observeGithubError} from './project-api.mjs';

const API = 'https://api.github.com';
const count = value => Number.isSafeInteger(value) && value >= 0 ? value : null;

async function get(url, token, {fetchImpl, signal}, maxBytes = 2 * 1024 * 1024) {
  signal.throwIfAborted();
  assertGithubRequestAllowed(fetchImpl);
  const response = await fetchImpl(url, {
    headers: {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2026-03-10',
      ...(token ? {Authorization: `Bearer ${token}`} : {})
    },
    credentials: 'omit',
    redirect: 'error',
    signal
  });
  if (!response.ok) {
    await response.body?.cancel();
    throw observeGithubError(githubHttpError(response), fetchImpl);
  }
  return readGithubJson(response, maxBytes);
}

export async function fetchGithub(token, {fetchImpl = globalThis.fetch, signal} = {}) {
  const deadline = AbortSignal.timeout(10000);
  const options = {fetchImpl, signal: signal ? AbortSignal.any([signal, deadline]) : deadline};
  const input = await get(`${API}/users/${OWNER}`, token, options, 128 * 1024);
  if (!input || typeof input !== 'object' || Array.isArray(input) ||
      (input.login !== undefined && (typeof input.login !== 'string' ||
        input.login.toLowerCase() !== OWNER.toLowerCase()))) throw Error('Invalid GitHub profile');
  const profile = {public_repos: count(input.public_repos), followers: count(input.followers)};
  const repos = [];
  const seen = new Set();
  let reachedEnd = false;
  let dropped = false;
  for (let page = 1; page <= 20; page++) {
    const part = await get(`${API}/users/${OWNER}/repos?type=owner&sort=updated&per_page=100&page=${page}`, token, options);
    if (!Array.isArray(part) || part.length > 100) throw Error('Invalid repository response');
    for (const repo of part) {
      if (!safeRepo(repo) || repo.private !== false ||
          typeof repo.owner?.login !== 'string' ||
          repo.owner.login.toLowerCase() !== OWNER.toLowerCase() ||
          seen.has(repo.name.toLowerCase())) {
        dropped = true;
        continue;
      }
      seen.add(repo.name.toLowerCase());
      const {name, description, language, stargazers_count, forks_count, updated_at, pushed_at, archived, fork} = repo;
      repos.push({name, description, language, stargazers_count, forks_count, updated_at, pushed_at, archived, fork, private: false});
    }
    if (part.length < 100) {
      reachedEnd = true;
      break;
    }
  }
  return {
    profile,
    repos,
    fetchedAt: new Date().toISOString(),
    complete: reachedEnd && !dropped && profile.public_repos !== null && repos.length === profile.public_repos,
    kind: 'live'
  };
}

export async function loadSnapshot({fetchImpl = globalThis.fetch, signal} = {}) {
  const deadline = AbortSignal.timeout(10000);
  const combined = signal ? AbortSignal.any([signal, deadline]) : deadline;
  combined.throwIfAborted();
  const response = await fetchImpl(new URL('../data/github.json', import.meta.url), {signal: combined, credentials: 'omit', redirect: 'error'});
  if (!response.ok) throw Error('Snapshot unavailable');
  return parseSnapshot(await readGithubJson(response, 4 * 1024 * 1024));
}
