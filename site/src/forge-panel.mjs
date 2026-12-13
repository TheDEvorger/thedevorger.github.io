import {fetchForge, forgeRepositories, selectForge, assetFormat} from './forge.mjs';

export const FORGE_MESSAGES = {
  en: {
    forgeTitle: 'Releases & downloads', forgeIntro: 'Discover published releases across the current public catalogue.',
    forgeMethod: 'Loads only when requested: up to 20 repositories, one at a time. Results may be partial. Files stay on GitHub; a download link is not a safety guarantee.',
    forgeProject: 'Repository', forgeAll: 'All catalogue repositories', forgeSearch: 'Search repositories, tags and filenames',
    forgeLoad: 'Load releases', forgeCancel: 'Cancel loading', forgeIdle: 'Releases have not been requested.',
    forgeLoading: 'Loading releases…', forgeReady: 'Release discovery finished.',
    forgeCancelled: 'Loading cancelled; already retrieved results remain visible.',
    forgePartial: 'Partial coverage; some repositories or releases may be missing.', forgeError: 'Release discovery failed. Try again.',
    forgeRateLimited: 'GitHub rate limit reached.', forgeRetryAt: 'Retry after', forgeChecked: 'Repositories checked',
    forgeEmpty: 'No matching releases in the retrieved results.', forgeFormat: 'File format', forgeUnknownFormat: 'Unknown',
    forgeCompatibility: 'File formats do not establish platform compatibility. Check the publisher’s release notes.',
    forgeChecksum: 'Publisher-provided checksum (not independently verified)'
  },
  tr: {
    forgeTitle: 'Sürümler ve indirmeler', forgeIntro: 'Güncel açık katalogdaki yayımlanmış sürümleri keşfedin.',
    forgeMethod: 'Yalnız istek üzerine, sırayla en fazla 20 depo yüklenir. Sonuçlar kısmi olabilir. Dosyalar GitHub üzerinde kalır; indirme bağlantısı güvenlik garantisi değildir.',
    forgeProject: 'Depo', forgeAll: 'Katalogdaki tüm depolar', forgeSearch: 'Depo, etiket ve dosya adı ara',
    forgeLoad: 'Sürümleri yükle', forgeCancel: 'Yüklemeyi iptal et', forgeIdle: 'Sürümler henüz istenmedi.',
    forgeLoading: 'Sürümler yükleniyor…', forgeReady: 'Sürüm keşfi tamamlandı.',
    forgeCancelled: 'Yükleme iptal edildi; alınmış sonuçlar görünür kalır.',
    forgePartial: 'Kısmi kapsam; bazı depolar veya sürümler eksik olabilir.', forgeError: 'Sürümler alınamadı. Yeniden deneyin.',
    forgeRateLimited: 'GitHub istek sınırına ulaşıldı.', forgeRetryAt: 'Yeniden deneme zamanı', forgeChecked: 'Kontrol edilen depolar',
    forgeEmpty: 'Alınan sonuçlarda eşleşen sürüm yok.', forgeFormat: 'Dosya biçimi', forgeUnknownFormat: 'Bilinmiyor',
    forgeCompatibility: 'Dosya biçimi platform uyumluluğunu kanıtlamaz. Yayıncının sürüm notlarını inceleyin.',
    forgeChecksum: 'Yayıncı tarafından sağlanan sağlama toplamı (bağımsız doğrulanmadı)'
  },
  de: {
    forgeTitle: 'Versionen & Downloads', forgeIntro: 'Veröffentlichte Versionen im aktuellen öffentlichen Katalog entdecken.',
    forgeMethod: 'Lädt nur auf Anfrage: bis zu 20 Repositorys nacheinander. Ergebnisse können unvollständig sein. Dateien bleiben auf GitHub; ein Download-Link ist keine Sicherheitsgarantie.',
    forgeProject: 'Repository', forgeAll: 'Alle Repositorys im Katalog', forgeSearch: 'Repositorys, Tags und Dateinamen suchen',
    forgeLoad: 'Versionen laden', forgeCancel: 'Laden abbrechen', forgeIdle: 'Versionen wurden noch nicht angefordert.',
    forgeLoading: 'Versionen werden geladen…', forgeReady: 'Versionssuche abgeschlossen.',
    forgeCancelled: 'Laden abgebrochen; bereits geladene Ergebnisse bleiben sichtbar.',
    forgePartial: 'Begrenzte Abdeckung; einige Repositorys oder Versionen können fehlen.', forgeError: 'Versionen konnten nicht geladen werden. Erneut versuchen.',
    forgeRateLimited: 'GitHub-Anfragelimit erreicht.', forgeRetryAt: 'Erneuter Versuch nach', forgeChecked: 'Geprüfte Repositorys',
    forgeEmpty: 'Keine passenden Versionen in den geladenen Ergebnissen.', forgeFormat: 'Dateiformat', forgeUnknownFormat: 'Unbekannt',
    forgeCompatibility: 'Dateiformate belegen keine Plattformkompatibilität. Bitte die Versionshinweise des Herausgebers prüfen.',
    forgeChecksum: 'Vom Herausgeber bereitgestellte Prüfsumme (nicht unabhängig geprüft)'
  }
};

/** Central release discovery. Only explicit load/refresh clicks contact GitHub. */
export function forgePanel({translate: t, locale, repositories}) {
  const $ = id => document.getElementById(id);
  const node = (tag, text) => { const item = document.createElement(tag); if (text !== undefined) item.textContent = text; return item; };
  const link = (label, url) => { const item = node('a', label); item.href = url; item.target = '_blank'; item.rel = 'noopener noreferrer'; return item; };
  const cache = new Map();
  let data = null;
  let phase = 'idle';
  let controller = null;
  let ticket = 0;
  let cooldownTimer = null;
  let cooldown = null;

  function render() {
    clearTimeout(cooldownTimer);
    const selected = $('forge-project').value;
    const allowed = forgeRepositories(repositories());
    $('forge-project').replaceChildren(new Option(t('forgeAll'), ''), ...allowed.map(repo => new Option(repo.name, repo.name)));
    $('forge-project').value = allowed.some(repo => repo.name === selected) ? selected : '';
    const retryAt = cooldown && cooldown > Date.now() ? cooldown : null;
    if (retryAt) cooldownTimer = setTimeout(render, Math.min(retryAt - Date.now() + 10, 2147483647));
    $('forge-load').disabled = phase === 'loading' || Boolean(retryAt) || !allowed.length;
    $('forge-load').textContent = t('forgeLoad');
    $('forge-cancel').hidden = phase !== 'loading';
    $('forge-cancel').textContent = t('forgeCancel');
    if ($('forge-refresh')) {
      $('forge-refresh').hidden = !data || phase === 'loading';
      $('forge-refresh').disabled = Boolean(retryAt) || !allowed.length;
      $('forge-refresh').textContent = t('refreshReleases');
    }
    $('forge-search').placeholder = t('forgeSearch');
    const failures = data?.errors ?? [];
    $('forge-status').textContent = [t('forge' + phase[0].toUpperCase() + phase.slice(1)),
      data ? `${t('forgeChecked')}: ${new Intl.NumberFormat(locale()).format(data.checked)} / ${new Intl.NumberFormat(locale()).format(data.total)}` : '',
      data?.fetchedAt ? new Date(data.fetchedAt).toLocaleString(locale()) : '',
      data && !data.complete ? t('forgePartial') : '',
      failures.length ? failures.map(error => `${error.repository}${error.status ? ` (HTTP ${error.status})` : ''}`).join(', ') : '',
      retryAt ? `${t('forgeRateLimited')} ${t('forgeRetryAt')}: ${new Date(retryAt).toLocaleString(locale())}` : ''
    ].filter(Boolean).join(' · ');
    const releases = selectForge(data?.projects ?? [], {query: $('forge-search').value, project: $('forge-project').value});
    $('forge-list').setAttribute('aria-busy', String(phase === 'loading'));
    $('forge-list').replaceChildren(...releases.map(release => {
      const article = node('article'); article.className = 'release';
      const heading = node('h3'); heading.append(link(`${release.repository} · ${release.name}`, release.url));
      article.append(heading, node('p', `${t('tag')}: ${release.tag}${release.prerelease ? ' · ' + t('prerelease') : ''}`));
      if (release.publishedAt) {
        const time = node('time', new Date(release.publishedAt).toLocaleDateString(locale()));
        time.dateTime = release.publishedAt; article.append(time);
      }
      const assets = node('ul');
      for (const asset of release.assets) {
        const item = node('li');
        const size = asset.size === null ? '—' : `${new Intl.NumberFormat(locale()).format(asset.size)} ${t('bytes')}`;
        item.append(link(asset.name, asset.url), node('span', ` · ${size} · ${t('forgeFormat')}: ${assetFormat(asset.name) ?? t('forgeUnknownFormat')}`));
        if (asset.digest) {
          const checksum = node('p', `${t('forgeChecksum')}: `); checksum.append(node('code', asset.digest)); item.append(checksum);
        }
        assets.append(item);
      }
      if (release.assets.length) article.append(assets);
      else article.append(node('p', t('noAssets')));
      return article;
    }));
    // A failed/cancelled request cannot establish that there are no releases.
    $('forge-empty').hidden = phase !== 'ready' || releases.length > 0 || !data?.projects.length;
  }

  function cancel() {
    ticket++; controller?.abort(); controller = null;
    if (phase === 'loading') { phase = 'cancelled'; if (data) data = {...data, complete: false}; }
    render();
  }

  async function load(refresh = false) {
    if (phase === 'loading' || (cooldown && cooldown > Date.now())) return;
    const project = $('forge-project').value;
    if (refresh) {
      if (project) cache.delete(project);
      else cache.clear();
    }
    const request = ++ticket;
    controller = new AbortController();
    phase = 'loading'; data = null; render();
    try {
      const result = await fetchForge(repositories(), {project, signal: controller.signal, cache, onProgress: progress => {
        if (request !== ticket) return;
        data = progress; render();
      }});
      if (request !== ticket) return;
      data = result;
      cooldown = Math.max(0, ...result.errors.map(error => error.retryAt ?? 0)) || null;
      phase = result.projects.length || !result.errors.length ? 'ready' : 'error';
    } catch {
      if (request !== ticket) return;
      phase = 'error';
    }
    if (request !== ticket) return;
    controller = null; render();
  }

  $('forge-load').addEventListener('click', () => load());
  $('forge-refresh')?.addEventListener('click', () => load(true));
  $('forge-cancel').addEventListener('click', cancel);
  $('forge-project').addEventListener('change', () => { if (phase === 'loading') cancel(); else render(); });
  $('forge-search').addEventListener('input', render);
  return {render, cancel};
}
