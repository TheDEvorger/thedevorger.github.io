import {OWNER} from './model.mjs';

const API = 'https://api.github.com';
const MAX_README_BYTES = 512 * 1024;
const MAX_RESPONSE_BYTES = 768 * 1024;
const TIMEOUT_MS = 10000;
// Per transport identity: the browser's native fetch is shared across every API
// panel, while isolated test adapters never leak cooldowns into one another.
const cooldowns = new WeakMap();

export function assertGithubRequestAllowed(fetchImpl = globalThis.fetch, now = Date.now()) {
  const previous = cooldowns.get(fetchImpl);
  if (!previous) return;
  if (previous.retryAt <= now) { cooldowns.delete(fetchImpl); return; }
  throw Object.assign(Error(`GitHub HTTP ${previous.status}`), {...previous, rateLimited: true, cooldown: true});
}

export function observeGithubError(error, fetchImpl = globalThis.fetch, now = Date.now()) {
  if (error?.rateLimited === true && Number.isSafeInteger(error.retryAt) && error.retryAt > now &&
      (typeof fetchImpl === 'function' || (typeof fetchImpl === 'object' && fetchImpl !== null))) {
    const previous = cooldowns.get(fetchImpl);
    if (!previous || previous.retryAt < error.retryAt) cooldowns.set(fetchImpl, {status: error.status, retryAt: error.retryAt});
  }
  return error;
}

/** Preserve safe response metadata, never remote response text or credentials. */
export function githubHttpError(response, now = Date.now()) {
  const error = Error(`GitHub HTTP ${response.status}`);
  error.status = response.status;
  const header = name => response.headers?.get?.(name);
  const retry = header('retry-after');
  const remaining = header('x-ratelimit-remaining');
  error.rateLimited = response.status === 429 || (response.status === 403 && (remaining === '0' || Boolean(retry)));
  if (error.rateLimited) {
    const seconds = typeof retry === 'string' && /^\d+$/.test(retry) ? Number(retry) : NaN;
    const httpDate = typeof retry === 'string' && /^(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun), \d{2} (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4} \d{2}:\d{2}:\d{2} GMT$/.test(retry);
    const retryDate = Number.isFinite(seconds) ? now + seconds * 1000 : httpDate ? Date.parse(retry) : NaN;
    const reset = header('x-ratelimit-reset');
    const resetDate = remaining === '0' && typeof reset === 'string' && /^\d+$/.test(reset) ? Number(reset) * 1000 : NaN;
    const dates = [retryDate, resetDate].filter(value => Number.isSafeInteger(value) && value > now && value <= 8640000000000000);
    error.retryAt = dates.length ? Math.max(...dates) : now + 60000;
  }
  return error;
}

function validName(name) {
  return typeof name === 'string' && /^[\w.-]{1,100}$/.test(name) && name !== '.' && name !== '..';
}

function validPath(path) {
  return typeof path === 'string' && path.length > 0 && path.length <= 4096 &&
    !/[\\\u0000-\u001f\u007f]/.test(path) &&
    path.split('/').every(part => part && part !== '.' && part !== '..');
}

// Bound the body before parsing; a malicious response cannot allocate unbounded JSON.
export async function readGithubJson(response, maxBytes) {
  const length = response.headers?.get('content-length');
  if (length !== null && length !== undefined && Number(length) > maxBytes) {
    await response.body?.cancel();
    throw Error('GitHub response exceeds size limit');
  }
  if (!response.body?.getReader) throw Error('GitHub response body unavailable');
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        throw Error('GitHub response exceeds size limit');
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    return JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(bytes));
  } catch (cause) {
    throw Error('Invalid JSON response', {cause});
  }
}

async function request(url, {fetchImpl, signal}, allowMissing = false, maxBytes = MAX_RESPONSE_BYTES) {
  signal.throwIfAborted();
  assertGithubRequestAllowed(fetchImpl);
  const response = await fetchImpl(url, {
    headers: {'Accept': 'application/vnd.github+json', 'X-GitHub-Api-Version': '2026-03-10'},
    credentials: 'omit',
    redirect: 'error',
    signal
  });
  if (allowMissing && response.status === 404) {
    await response.body?.cancel();
    return null;
  }
  if (!response.ok) {
    await response.body?.cancel();
    throw observeGithubError(githubHttpError(response), fetchImpl);
  }
  return readGithubJson(response, maxBytes);
}

function decodeReadme(readme) {
  if (!readme || readme.type !== 'file' || readme.encoding !== 'base64' ||
      typeof readme.content !== 'string' || !validPath(readme.path) ||
      !Number.isSafeInteger(readme.size) || readme.size < 0 || readme.size > MAX_README_BYTES) {
    throw Error('Invalid or oversized README');
  }
  const encoded = readme.content.replace(/[\r\n]/g, '');
  if (encoded.length > Math.ceil(MAX_README_BYTES / 3) * 4 ||
      !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(encoded)) {
    throw Error('Invalid README base64');
  }
  const binary = atob(encoded);
  if (btoa(binary) !== encoded || binary.length !== readme.size) throw Error('Invalid README base64 size');
  const bytes = Uint8Array.from(binary, character => character.charCodeAt(0));
  return new TextDecoder('utf-8', {fatal: true}).decode(bytes);
}

/** Shared bounded, unauthenticated requests scoped to one verified public repository. */
export async function openPublicProject(repoName, {fetchImpl = globalThis.fetch, signal} = {}) {
  if (!validName(repoName)) throw Error('Invalid repository name');
  const timeout = AbortSignal.timeout(TIMEOUT_MS);
  const requestOptions = {fetchImpl, signal: signal ? AbortSignal.any([signal, timeout]) : timeout};
  const endpoint = `${API}/repos/${OWNER}/${encodeURIComponent(repoName)}`;
  const repo = await request(endpoint, requestOptions, false, 128 * 1024);
  if (!repo || repo.private !== false ||
      typeof repo.owner?.login !== 'string' || repo.owner.login.toLowerCase() !== OWNER.toLowerCase() ||
      typeof repo.name !== 'string' || repo.name.toLowerCase() !== repoName.toLowerCase() ||
      (repo.visibility !== undefined && repo.visibility !== 'public') ||
      typeof repo.default_branch !== 'string' || !repo.default_branch ||
      repo.default_branch.length > 1024 || /[\u0000-\u001f\u007f]/.test(repo.default_branch)) {
    throw Error('Repository is not a verified public owner repository');
  }
  return {
    defaultBranch: repo.default_branch,
    request: (path, {allowMissing = false, maxBytes = MAX_RESPONSE_BYTES} = {}) => {
      // Resource paths are code-owned; never permit an origin or directory escape.
      if (!/^\/(?:readme|releases)\?[^#\\\r\n]*$/.test(path)) throw Error('Invalid project API path');
      return request(`${endpoint}${path}`, requestOptions, allowMissing, maxBytes);
    }
  };
}

/** Fetch an unrendered README only after verifying public ownership. No browser token is accepted. */
export async function fetchProjectReadme(repoName, options = {}) {
  const project = await openPublicProject(repoName, options);
  const readme = await project.request(`/readme?ref=${encodeURIComponent(project.defaultBranch)}`, {allowMissing: true});
  if (readme === null) return null;
  const text = decodeReadme(readme);
  return {
    text,
    path: readme.path,
    defaultBranch: project.defaultBranch,
    htmlUrl: `https://github.com/${OWNER}/${encodeURIComponent(repoName)}/blob/${encodeURIComponent(project.defaultBranch)}/${readme.path.split('/').map(encodeURIComponent).join('/')}`
  };
}
