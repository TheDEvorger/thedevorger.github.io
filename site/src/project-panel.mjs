import {fetchProjectReadme} from './project-api.mjs';
import {renderMarkdown} from './markdown.mjs';
import {releasePanel} from './release-panel.mjs';
import {renderProjectEvidence} from './project-evidence.mjs';

export function projectPanel({translate, locale, number, evidence, onClose = () => {}, onSelect = () => {}}) {
  const $ = id => document.getElementById(id);
  const dialog = $('project-dialog');
  let selected = null;
  let opener = null;
  let controller = null;
  let phase = 'loading';
  let readme = null;
  let request = 0;
  let failure = null;
  let renderedReadme = null;
  let ignoredCloseEvents = 0;
  const cache = new Map();
  const releases = releasePanel({translate, locale});

  function render() {
    if (!selected) return;
    const t = translate;
    releases.render();
    $('project-name').textContent = selected.name;
    $('project-description').textContent = selected.description || t('noDesc');
    $('project-source').href = selected.url;
    $('project-releases').href = selected.url + '/releases';
    if (evidence) renderProjectEvidence($('project-evidence'), evidence(), selected.name, {locale:locale(), translate});
    const fields = [
      [t('primaryLanguage'), selected.language || t('unknown')],
      [t('stars'), number(selected.stars)], [t('forks'), number(selected.forks)],
      [t('updated'), Number.isFinite(Date.parse(selected.updated)) ? new Date(selected.updated).toLocaleDateString(locale()) : t('unknown')],
      [t('repositoryType'), selected.fork ? t('forked') : t('original')],
      [t('repositoryState'), selected.archived ? t('archived') : t('notArchived')]
    ];
    $('project-meta').replaceChildren(...fields.map(([label, value]) => {
      const group = document.createElement('div');
      const dt = document.createElement('dt'); dt.textContent = label;
      const dd = document.createElement('dd'); dd.textContent = value;
      group.append(dt, dd); return group;
    }));
    $('project-status').textContent = t('readme_' + phase);
    if(failure?.rateLimited) $('project-status').textContent+=' · '+t('catalogueRateLimited')+(failure.retryAt?' · '+t('catalogueRetryAt')+': '+new Date(failure.retryAt).toLocaleString(locale()):'');
    $('project-retry').hidden = phase !== 'error';
    $('project-retry').disabled = Boolean(failure?.retryAt > Date.now());
    $('project-readme').setAttribute('aria-busy', String(phase === 'loading'));
    if (phase === 'ready' && readme) {
      try {
        if (renderedReadme !== readme) renderMarkdown($('project-readme'), readme.text, {name:selected.name, ...readme});
        renderedReadme = readme;
      }
      catch {
        phase = 'error';
        cache.delete(selected.name);
        $('project-readme').replaceChildren();
        $('project-status').textContent = t('readme_error');
        $('project-retry').hidden = false;
      }
      $('readme-source').href = readme.htmlUrl;
      $('readme-source').hidden = false;
    } else {
      $('project-readme').replaceChildren();
      renderedReadme = null;
      $('readme-source').hidden = true;
    }
  }

  async function load() {
    if(failure?.retryAt>Date.now())return;
    controller?.abort();
    controller = new AbortController();
    const ticket = ++request;
    const repo = selected;
    phase = 'loading'; readme = null; failure=null; render();
    try {
      const result = cache.has(repo.name) ? cache.get(repo.name) : await fetchProjectReadme(repo.name, {signal:controller.signal});
      if (ticket !== request || !dialog.open) return;
      cache.set(repo.name, result);
      if (cache.size > 8) cache.delete(cache.keys().next().value);
      readme = result;
      phase = result && result.text.trim() ? 'ready' : 'missing';
    } catch (error) {
      if (ticket !== request || !dialog.open) return;
      phase = 'error';
      failure=error;
      if(error.retryAt>Date.now())setTimeout(()=>{if(ticket===request)render();},Math.min(error.retryAt-Date.now()+50,2147483647));
    }
    render();
  }

  function close({notify = true, restore = true} = {}) {
    if (!selected) return;
    const name = selected.name;
    request++; controller?.abort(); selected = null; releases.select(null);
    if (dialog.open) { ignoredCloseEvents++; dialog.close(); }
    const origin = opener;
    const restoreFocus = () => {
      if (dialog.open) return;
      const fallback = [...document.querySelectorAll('[data-project]')].find(button => button.dataset.project === name);
      (origin?.isConnected ? origin : fallback || $('search')).focus({preventScroll:true});
    };
    // History traversal can restore the old anchor's focus after popstate.
    // Reapply the modal opener on the next frame, unless another modal opened.
    if (restore) { restoreFocus(); requestAnimationFrame(restoreFocus); }
    opener = null;
    if (notify) onClose(name, restore ? origin : null);
  }
  $('project-close').addEventListener('click', () => close());
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
  $('project-retry').addEventListener('click', load);
  dialog.addEventListener('keydown', event => {
    if (event.key === 'Escape') { event.preventDefault(); close(); return; }
    if (event.key !== 'Tab') return;
    const controls = [...dialog.querySelectorAll('a[href],button,input,select,textarea,summary,[tabindex]')]
      .filter(node => !node.disabled && node.tabIndex >= 0 && node.getClientRects().length > 0);
    if (!controls.length) return;
    const current = controls.indexOf(document.activeElement);
    const next = event.shiftKey ? (current <= 0 ? controls.length - 1 : current - 1) : (current + 1) % controls.length;
    event.preventDefault(); controls[next].focus();
  });
  dialog.addEventListener('close', () => {
    if (ignoredCloseEvents) { ignoredCloseEvents--; return; }
    close();
  });
  return {
    open(repo, origin = document.activeElement) {
      onSelect();
      opener = origin;
      selected = repo; phase = 'loading'; readme = null; failure=null; releases.select(repo); render();
      if (!dialog.open) dialog.showModal();
      $('project-close').focus(); load();
    },
    render, close,
    get selectedName() { return selected?.name ?? null; }
  };
}
