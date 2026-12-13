export const OWNER = 'TheDEvorger';

export const safeRepo = repo => Boolean(repo && typeof repo === 'object' &&
  typeof repo.name === 'string' && /^[\w.-]{1,100}$/.test(repo.name) &&
  repo.name !== '.' && repo.name !== '..' &&
  (repo.private === undefined || repo.private === false) &&
  (repo.owner === undefined || (repo.owner && typeof repo.owner.login === 'string' &&
    repo.owner.login.toLowerCase() === OWNER.toLowerCase())));

const count = value => Number.isSafeInteger(value) && value >= 0 ? value : null;
const date = value => typeof value === 'string' && Number.isFinite(Date.parse(value))
  ? new Date(value).toISOString() : null;

export function normalize(repo) {
  if (!safeRepo(repo)) return null;
  return {
    name: repo.name,
    description: typeof repo.description === 'string' ? repo.description : '',
    language: typeof repo.language === 'string' ? repo.language : '',
    stars: count(repo.stargazers_count),
    forks: count(repo.forks_count),
    updated: date(repo.updated_at),
    pushed: date(repo.pushed_at),
    archived: repo.archived === true,
    fork: repo.fork === true,
    url: `https://github.com/${OWNER}/${encodeURIComponent(repo.name)}`
  };
}

export function selectRepos(repos, {query = '', language = '', sort = 'updated'} = {}) {
  const q = query.trim().toLowerCase();
  return repos.filter(repo => (!language || repo.language === language) &&
    `${repo.name} ${repo.description} ${repo.language}`.toLowerCase().includes(q))
    .sort((a, b) => sort === 'stars'
      ? (b.stars ?? -1) - (a.stars ?? -1) || a.name.localeCompare(b.name)
      : sort === 'name' ? a.name.localeCompare(b.name)
        : (Date.parse(b.updated) || 0) - (Date.parse(a.updated) || 0) || a.name.localeCompare(b.name));
}

export function parseSnapshot(raw) {
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.repos)) throw Error('Invalid snapshot');
  const seen = new Set();
  const repos = [];
  let dropped = false;
  for (const input of raw.repos) {
    const repo = normalize(input);
    const key = repo?.name.toLowerCase();
    if (!repo || seen.has(key)) {
      dropped = true;
      continue;
    }
    seen.add(key);
    repos.push(repo);
  }
  const profile = {
    public_repos: count(raw.profile?.public_repos),
    followers: count(raw.profile?.followers)
  };
  const kind = raw.kind === 'live' ? 'live' : raw.kind === 'snapshot' ? 'snapshot' : 'starter';
  return {
    repos,
    profile,
    fetchedAt: date(raw.fetchedAt),
    complete: kind !== 'starter' && raw.complete === true && !dropped &&
      profile.public_repos !== null && repos.length === profile.public_repos,
    kind
  };
}

/** A future, malformed, missing or older-than-24h timestamp must trigger refresh. */
export function isFreshSnapshot(state, now = Date.now()) {
  if (typeof state?.fetchedAt !== 'string' || !Number.isFinite(now)) return false;
  const timestamp = Date.parse(state.fetchedAt);
  return Number.isFinite(timestamp) && timestamp <= now && now - timestamp <= 24 * 3600 * 1000;
}
