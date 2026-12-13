import {OWNER} from './model.mjs';
import {openPublicProject} from './project-api.mjs';

const MAX_PAGES = 5;
const MAX_ASSETS = 2000;
const MAX_RELEASE_ASSETS = 100;
const MAX_PAGE_BYTES = 2 * 1024 * 1024;
const count = value => Number.isSafeInteger(value) && value >= 0 ? value : null;

// Reject traversal even when a value has been encoded repeatedly.
function safeValue(value, allowSlash = false) {
  if (typeof value !== 'string' || !value || value.length > 1024) return false;
  let decoded = value;
  for (let pass = 0; pass < 4; pass++) {
    if (/[\\\u0000-\u001f\u007f]/.test(decoded) || (!allowSlash && decoded.includes('/')) ||
        decoded.split('/').some(part => !part || part === '.' || part === '..')) return false;
    if (!decoded.includes('%')) return true;
    try {
      const next = decodeURIComponent(decoded);
      if (next === decoded) return true;
      decoded = next;
    } catch {
      return false;
    }
  }
  return false;
}

function trustedPath(raw, repoName, section, tag, fileName) {
  if (typeof raw !== 'string' || raw.length > 8192 || /[\\\u0000-\u0020\u007f]/.test(raw) ||
      !/^https:\/\/github\.com\//i.test(raw)) return null;
  try {
    const url = new URL(raw);
    if (url.origin !== 'https://github.com' || url.username || url.password || url.search || url.hash) return null;
    // Inspect the original path before URL() can normalize dot segments away.
    const parts = raw.slice('https://github.com/'.length).split('/').map(decodeURIComponent);
    if (parts.some(part => !safeValue(part, true)) || parts[0].toLowerCase() !== OWNER.toLowerCase() ||
        parts[1].toLowerCase() !== repoName.toLowerCase() || parts[2] !== 'releases' || parts[3] !== section) return null;
    const actualTag = (fileName === undefined ? parts.slice(4) : parts.slice(4, -1)).join('/');
    if (actualTag !== tag || (fileName !== undefined && parts.at(-1) !== fileName)) return null;
    return `https://github.com/${OWNER}/${encodeURIComponent(repoName)}/releases/${section}/${encodeURIComponent(tag)}` +
      (fileName === undefined ? '' : `/${encodeURIComponent(fileName)}`);
  } catch {
    return null;
  }
}

/** List published releases and links only; binary downloads require an explicit user click. */
export async function fetchProjectReleases(repoName, options = {}) {
  const project = await openPublicProject(repoName, options);
  const releases = [];
  const seenTags = new Set();
  let assetCount = 0;
  let dropped = false;
  let reachedEnd = false;
  for (let page = 1; page <= MAX_PAGES; page++) {
    const rows = await project.request(`/releases?per_page=100&page=${page}`, {maxBytes: MAX_PAGE_BYTES});
    if (!Array.isArray(rows) || rows.length > 100) throw Error('Invalid release response');
    for (const row of rows) {
      if (!row || row.draft !== false || row.private === true || !safeValue(row.tag_name, true) || /\s/.test(row.tag_name) ||
          seenTags.has(row.tag_name) || !Array.isArray(row.assets)) {
        dropped = true;
        continue;
      }
      const url = trustedPath(row.html_url, repoName, 'tag', row.tag_name);
      if (!url) {
        dropped = true;
        continue;
      }
      seenTags.add(row.tag_name);
      const assets = [];
      const seenAssets = new Set();
      if (row.assets.length > MAX_RELEASE_ASSETS) dropped = true;
      for (const asset of row.assets.slice(0, MAX_RELEASE_ASSETS)) {
        if (assetCount >= MAX_ASSETS) {
          dropped = true;
          break;
        }
        if (!asset || asset.state !== 'uploaded' || !safeValue(asset.name) || seenAssets.has(asset.name)) {
          dropped = true;
          continue;
        }
        const assetUrl = trustedPath(asset.browser_download_url, repoName, 'download', row.tag_name, asset.name);
        if (!assetUrl) {
          dropped = true;
          continue;
        }
        seenAssets.add(asset.name);
        const digest = typeof asset.digest === 'string' && /^sha256:[a-fA-F0-9]{64}$/.test(asset.digest) ? asset.digest.toLowerCase() : null;
        assets.push({name: asset.name, url: assetUrl, size: count(asset.size), downloads: count(asset.download_count),
          ...(digest ? {digest} : {})});
        assetCount++;
      }
      releases.push({
        tag: row.tag_name,
        name: typeof row.name === 'string' && row.name ? row.name.slice(0, 1024) : row.tag_name,
        url,
        publishedAt: typeof row.published_at === 'string' && Number.isFinite(Date.parse(row.published_at))
          ? new Date(row.published_at).toISOString() : null,
        prerelease: row.prerelease === true,
        assets
      });
    }
    if (rows.length < 100) {
      reachedEnd = true;
      break;
    }
  }
  return {releases, complete: reachedEnd && !dropped, fetchedAt: new Date().toISOString()};
}
