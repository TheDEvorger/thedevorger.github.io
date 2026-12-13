import {catalogueLocation, readCatalogueLocation, projectFromLocation} from './catalogue-state.mjs';

/** Project history never trusts a URL as a fetch destination. Every requested
 * name must resolve through the current validated public catalogue first. */
export function projectNavigation({panel, repositories, filters, onFilters, onMissing}) {
  let pendingFocus = null;
  const write = (method, url, state = history.state) => {
    try { history[method](state, '', url); } catch { /* UI still works if history is restricted. */ }
  };
  function reconcile() {
    if (!repositories()) return;
    const requested = readCatalogueLocation(location.href);
    onFilters(requested);
    const repo = projectFromLocation(location.href, repositories());
    onMissing(requested.hasProject && !repo);
    if (repo && panel.selectedName !== repo.name) {
      panel.close({notify:false, restore:false});
      panel.open(repo, document.getElementById('search'));
    } else if (!repo && panel.selectedName) panel.close({notify:false});
    if (pendingFocus && !repo) {
      const {name, origin} = pendingFocus; pendingFocus = null;
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (document.querySelector('dialog[open]')) return;
        const fallback = [...document.querySelectorAll('[data-project]')].find(button => button.dataset.project === name);
        (origin?.isConnected ? origin : fallback || document.getElementById('search')).focus({preventScroll:true});
      }));
    }
  }
  window.addEventListener('popstate', reconcile);
  return {
    reconcile,
    updateFilters() {
      write('replaceState', catalogueLocation(location.href, filters(), {project:panel.selectedName}));
    },
    open(repo, origin) {
      const current = repositories()?.find(item => item.name === repo.name && item.url === repo.url);
      if (!current || panel.selectedName === current.name) return;
      onMissing(false);
      write('pushState', catalogueLocation(location.href, filters(), {project:current.name}), {nexusProject:current.name});
      panel.open(current, origin);
    },
    closed(name, origin) {
      if (history.state?.nexusProject === name && readCatalogueLocation(location.href).project === name) {
        pendingFocus = {name, origin}; history.back();
      }
      else write('replaceState', catalogueLocation(location.href, filters()));
    },
    link(project = null) { return catalogueLocation(location.href, filters(), {project, share:true}); }
  };
}
