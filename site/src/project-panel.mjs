import {fetchProjectReadme} from './project-api.mjs';
import {renderMarkdown} from './markdown.mjs';
import {releasePanel} from './release-panel.mjs';

export function projectPanel({translate, locale, number}) {
  const $ = id => document.getElementById(id);
  const dialog = $('project-dialog');
  let selected = null;
  let controller = null;
  let phase = 'loading';
  let readme = null;
  let request = 0;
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
    $('project-retry').hidden = phase !== 'error';
    $('project-readme').setAttribute('aria-busy', String(phase === 'loading'));
    if (phase === 'ready' && readme) {
      try { renderMarkdown($('project-readme'), readme.text, {name:selected.name, ...readme}); }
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
      $('readme-source').hidden = true;
    }
  }

  async function load() {
    controller?.abort();
    controller = new AbortController();
    const ticket = ++request;
    const repo = selected;
    phase = 'loading'; readme = null; render();
    try {
      const result = cache.has(repo.name) ? cache.get(repo.name) : await fetchProjectReadme(repo.name, {signal:controller.signal});
      if (ticket !== request || !dialog.open) return;
      cache.set(repo.name, result);
      if (cache.size > 8) cache.delete(cache.keys().next().value);
      readme = result;
      phase = result && result.text.trim() ? 'ready' : 'missing';
    } catch {
      if (ticket !== request || !dialog.open) return;
      phase = 'error';
    }
    render();
  }

  $('project-close').addEventListener('click', () => dialog.close());
  $('project-retry').addEventListener('click', load);
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const controls = [...dialog.querySelectorAll('a[href],button,input,select,textarea,summary,[tabindex]')]
      .filter(node => !node.disabled && node.tabIndex >= 0 && node.getClientRects().length > 0);
    if (!controls.length) return;
    const current = controls.indexOf(document.activeElement);
    const next = event.shiftKey ? (current <= 0 ? controls.length - 1 : current - 1) : (current + 1) % controls.length;
    event.preventDefault(); controls[next].focus();
  });
  dialog.addEventListener('close', () => {
    request++; controller?.abort();
    const name = selected?.name;
    selected = null;
    releases.select(null);
    // Cards can be rebuilt when the locale or live catalogue changes.
    const origin = [...document.querySelectorAll('[data-project]')].find(button => button.dataset.project === name);
    (origin || $('search')).focus({preventScroll:true});
  });
  return {
    open(repo) {
      selected = repo; phase = 'loading'; readme = null; releases.select(repo); render();
      dialog.showModal(); $('project-close').focus(); load();
    },
    render
  };
}
