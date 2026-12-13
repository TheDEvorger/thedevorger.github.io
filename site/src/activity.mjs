import {OWNER, safeRepo} from './model.mjs';
import {githubHttpError, assertGithubRequestAllowed, observeGithubError} from './project-api.mjs';

const API = `https://api.github.com/users/${OWNER}/events/public`;
const MAX_PAGE_BYTES = 1024 * 1024;
const MAX_PAGES = 3;
const WINDOW_MS = 30 * 24 * 3600 * 1000;
const GROUPS = ['pushes', 'pullrequests', 'issues', 'releases', 'other'];
const TYPE_GROUP = {PushEvent: 'pushes', PullRequestEvent: 'pullrequests', IssuesEvent: 'issues', ReleaseEvent: 'releases'};

const eventId = value => typeof value === 'string' && /^\d{1,30}$/.test(value) ? value
  : Number.isSafeInteger(value) && value >= 0 ? String(value) : null;
const eventType = value => typeof value === 'string' && /^[A-Z][A-Za-z0-9]{0,63}Event$/.test(value);

function eventDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(value)) return NaN;
  const timestamp = Date.parse(value);
  if (!Number.isFinite(timestamp)) return NaN;
  const expected = value.includes('.') ? value.replace(/\.(\d+)Z$/, (_match, digits) => `.${digits.padEnd(3, '0')}Z`)
    : value.replace(/Z$/, '.000Z');
  return new Date(timestamp).toISOString() === expected ? timestamp : NaN;
}

async function readPage(response) {
  const advertised = response.headers?.get('content-length');
  if (advertised !== null && advertised !== undefined && Number(advertised) > MAX_PAGE_BYTES) {
    await response.body?.cancel();
    throw Error('GitHub activity response exceeds size limit');
  }
  if (!response.body?.getReader) throw Error('GitHub activity response body unavailable');
  const reader = response.body.getReader();
  const chunks = [];
  let length = 0;
  try {
    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > MAX_PAGE_BYTES) {
        await reader.cancel();
        throw Error('GitHub activity response exceeds size limit');
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(bytes));
}

function allowlist(repos) {
  if (!Array.isArray(repos)) throw Error('Verified public repository allowlist required');
  const result = new Map();
  for (const input of repos) {
    const repo = typeof input === 'string' ? {name: input} : input;
    if (!safeRepo(repo)) throw Error('Invalid public repository allowlist');
    result.set(repo.name.toLowerCase(), repo.name);
  }
  return result;
}

function normalizeEvent(input, allowed, now) {
  if (!input || input.public !== true || typeof input.actor?.login !== 'string' ||
      input.actor.login.toLowerCase() !== OWNER.toLowerCase() ||
      !eventType(input.type) || typeof input.repo?.name !== 'string') return null;
  const id = eventId(input.id);
  const parts = input.repo.name.split('/');
  if (id === null || parts.length !== 2 || parts[0].toLowerCase() !== OWNER.toLowerCase() ||
      !safeRepo({name: parts[1]}) || !allowed.has(parts[1].toLowerCase())) return null;
  const timestamp = eventDate(input.created_at);
  if (!Number.isFinite(timestamp) || timestamp > now || timestamp < now - WINDOW_MS) return null;
  const name = allowed.get(parts[1].toLowerCase());
  return {
    id,
    type: input.type,
    createdAt: new Date(timestamp).toISOString(),
    repo: `${OWNER}/${name}`,
    url: `https://github.com/${OWNER}/${encodeURIComponent(name)}`
  };
}

/** A bounded public event sample, never a full contribution or commit history. */
export async function fetchPublicActivity({fetchImpl = globalThis.fetch, signal, now = Date.now(), allowedRepos} = {}) {
  if (!Number.isFinite(now) || !Number.isFinite(new Date(now).valueOf())) throw Error('Invalid activity clock');
  const allowed = allowlist(allowedRepos);
  const timeout = AbortSignal.timeout(10000);
  const requestSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;
  const events = [];
  const seen = new Set();
  let limited = false;
  let reachedEnd = false;
  for (let page = 1; page <= MAX_PAGES; page++) {
    requestSignal.throwIfAborted();
    assertGithubRequestAllowed(fetchImpl);
    const response = await fetchImpl(`${API}?per_page=100&page=${page}`, {
      headers: {Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2026-03-10'},
      credentials: 'omit',
      redirect: 'error',
      signal: requestSignal
    });
    if (!response.ok) {
      await response.body?.cancel();
      const error=githubHttpError(response);
      error.message=`GitHub activity HTTP ${response.status}`;
      throw observeGithubError(error, fetchImpl);
    }
    const rows = await readPage(response);
    if (!Array.isArray(rows) || rows.length > 100) throw Error('Invalid GitHub activity response');
    for (const input of rows) {
      const event = normalizeEvent(input, allowed, now);
      if (!event || seen.has(event.id)) {
        limited = true;
        continue;
      }
      seen.add(event.id);
      events.push(event);
    }
    if (rows.length < 100) {
      reachedEnd = true;
      break;
    }
  }
  events.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || a.id.localeCompare(b.id));
  return {
    fetchedAt: new Date(now).toISOString(),
    events,
    complete: false,
    coverage: {
      oldest: events.at(-1)?.createdAt ?? null,
      newest: events[0]?.createdAt ?? null,
      limited: limited || !reachedEnd
    }
  };
}

export function activityCategory(type) {
  return typeof type === 'string' && Object.hasOwn(TYPE_GROUP, type) ? TYPE_GROUP[type] : 'other';
}

/** Count unique events once; comment/review events belong to other, never commit totals. */
export function summarizeActivity(events) {
  if (!Array.isArray(events)) throw Error('Invalid activity events');
  const counts = Object.fromEntries(GROUPS.map(key => [key, 0]));
  const seen = new Set();
  for (const event of events) {
    const id = eventId(event?.id);
    if (id === null || !eventType(event?.type) || seen.has(id)) continue;
    seen.add(id);
    counts[activityCategory(event.type)]++;
  }
  return GROUPS.map(key => ({key, count: counts[key]}));
}
