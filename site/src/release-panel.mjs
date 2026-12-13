import {fetchProjectReleases} from './releases.mjs';

export function releasePanel({translate:t, locale}) {
  const $ = id => document.getElementById(id);
  let selected = null;
  let data = null;
  let phase = 'idle';
  let controller = null;
  let request = 0;
  let failure=null;
  const cache = new Map();
  const node = (tag, text) => { const item = document.createElement(tag); if (text !== undefined) item.textContent = text; return item; };
  const link = (label, url) => { const item = node('a', label); item.href = url; item.target = '_blank'; item.rel = 'noopener noreferrer'; return item; };

  function render() {
    const query = $('release-search').value.trim().toLowerCase();
    const releases = (data?.releases || []).filter(release => `${release.name} ${release.tag} ${release.assets.map(asset => asset.name).join(' ')}`.toLowerCase().includes(query));
    $('release-status').textContent = [t('release_' + phase), data ? new Date(data.fetchedAt).toLocaleString(locale()) : '', data && !data.complete ? t('releasePartial') : ''].filter(Boolean).join(' · ');
    if(failure?.rateLimited)$('release-status').textContent+=' · '+t('catalogueRateLimited')+(failure.retryAt?' · '+t('catalogueRetryAt')+': '+new Date(failure.retryAt).toLocaleString(locale()):'');
    $('release-retry').hidden = phase !== 'error' && phase !== 'ready';
    $('release-retry').disabled=Boolean(failure?.retryAt>Date.now());
    $('release-search').hidden = phase !== 'ready';
    $('release-search-label').hidden = phase !== 'ready';
    $('release-search').placeholder = t('searchReleases');
    $('release-list').setAttribute('aria-busy', String(phase === 'loading'));
    $('release-list').replaceChildren(...releases.map(release => {
      const article = node('article'); article.className = 'release';
      const heading = node('h4'); heading.append(link(release.name || release.tag, release.url));
      article.append(heading, node('p', `${t('tag')}: ${release.tag}${release.prerelease ? ' · ' + t('prerelease') : ''}`));
      if (release.publishedAt) { const time = node('time', new Date(release.publishedAt).toLocaleDateString(locale())); time.dateTime = release.publishedAt; article.append(time); }
      const assets = node('ul');
      for (const asset of release.assets) {
        const item = node('li');
        const size = asset.size === null ? '—' : `${new Intl.NumberFormat(locale()).format(asset.size)} ${t('bytes')}`;
        item.append(link(asset.name, asset.url), node('span', ` · ${size}`)); assets.append(item);
      }
      if (release.assets.length) article.append(assets);
      else article.append(node('p', t('noAssets')));
      return article;
    }));
    $('release-empty').hidden = phase !== 'ready' || releases.length > 0;
  }

  async function load(force = false) {
    if (!selected || failure?.retryAt>Date.now()) return;
    controller?.abort(); controller = new AbortController();
    const ticket = ++request;
    const name = selected.name;
    phase = 'loading'; data = null; failure=null; render();
    try {
      const result = !force && cache.has(name) ? cache.get(name) : await fetchProjectReleases(name, {signal:controller.signal});
      if (ticket !== request) return;
      cache.set(name, result); if (cache.size > 4) cache.delete(cache.keys().next().value);
      data = result; phase = 'ready';
    } catch(error) { if (ticket !== request) return; phase = 'error';failure=error;if(error.retryAt>Date.now())setTimeout(()=>{if(ticket===request)render();},Math.min(error.retryAt-Date.now()+50,2147483647)); }
    render();
  }

  $('release-catalogue').addEventListener('toggle', () => { if ($('release-catalogue').open && selected && phase === 'idle') load(); });
  $('release-retry').addEventListener('click', () => load(true));
  $('release-search').addEventListener('input', render);
  return {
    select(repo) {
      request++; controller?.abort(); selected = repo; data = null; phase = 'idle';failure=null;
      $('release-catalogue').open = false; $('release-search').value = ''; render();
    },
    render
  };
}
