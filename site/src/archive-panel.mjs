import {catalogueFilters, cataloguePage, CATALOGUE_PAGE_SIZE} from './catalogue-state.mjs';
import {projectCard} from './portfolio.mjs';

/** The archive owns its filter/visible-page state. Search never rebuilds the
 * atlas, featured cards, open README or other independently loaded panels. */
export function archivePanel({translate:t, number, repositories, phase, onOpen, onChange, initial = {}}) {
  const $ = id => document.getElementById(id);
  let filters = catalogueFilters(initial);
  let limit = CATALOGUE_PAGE_SIZE;
  let shown = 0;
  let localeRevision = '';
  let source = null;

  function applyControls() {
    $('search').value = filters.query;
    $('language').value = filters.language;
    $('sort').value = filters.sort;
    $('repo-type').value = filters.type;
    $('repo-state').value = filters.status;
  }

  function render({append = false} = {}) {
    const repos = repositories();
    const currentLocaleRevision = t('allLanguages');
    if (source !== repos || localeRevision !== currentLocaleRevision) {
      const languages = [...new Set((repos ?? []).map(repo => repo.language).filter(Boolean))].sort();
      if (repos && !languages.includes(filters.language)) filters.language = '';
      $('language').replaceChildren(new Option(t('allLanguages'), ''), ...languages.map(value => new Option(value, value)));
      $('language').value = filters.language;
      source = repos; localeRevision = currentLocaleRevision;
    }
    const page = cataloguePage(repos ?? [], filters, limit);
    const cards = $('repo-list');
    const retained = append && cards.children.length === shown &&
      [...cards.children].every((card, index) => card.dataset.repository === page.items[index]?.name);
    const createCard = repo => {
      const card = projectCard(repo, {translate:t, number, onOpen});
      card.dataset.repository = repo.name;
      return card;
    };
    if (retained) cards.append(...page.items.slice(shown).map(createCard));
    else cards.replaceChildren(...page.items.map(createCard));
    shown = page.items.length;
    $('result-count').textContent = repos ? `${t('results')}: ${number(page.total)}` : '';
    $('catalogue-shown').textContent = repos ? `${t('showingProjects')}: ${number(shown)} / ${number(page.total)}` : '';
    $('catalogue-more').hidden = !page.hasMore;
    $('catalogue-more').textContent = t('showMoreProjects');
    $('empty').hidden = !repos || page.total > 0 || phase() === 'loading';
    $('filters-reset').disabled = !filters.query && !filters.language && filters.sort === 'updated' && !filters.type && !filters.status;
  }

  function changed() {
    filters = catalogueFilters({query:$('search').value, language:$('language').value, sort:$('sort').value, type:$('repo-type').value, status:$('repo-state').value});
    limit = CATALOGUE_PAGE_SIZE;
    render(); onChange(filters);
  }
  $('search').maxLength = 160;
  $('search').addEventListener('input', changed);
  for (const id of ['language', 'sort', 'repo-type', 'repo-state']) $(id).addEventListener('change', changed);
  $('filters-reset').addEventListener('click', () => {
    filters = catalogueFilters(); limit = CATALOGUE_PAGE_SIZE;
    applyControls(); render(); onChange(filters); $('search').focus();
  });
  $('catalogue-more').addEventListener('click', () => {
    const firstNew = shown;
    limit += CATALOGUE_PAGE_SIZE; render({append:true});
    $('repo-list').children[firstNew]?.querySelector('button')?.focus({preventScroll:true});
  });
  applyControls();
  return {
    render,
    filters:() => ({...filters}),
    setFilters(next, {notify = false} = {}) {
      filters = catalogueFilters(next); limit = CATALOGUE_PAGE_SIZE;
      const repos = repositories();
      if (repos && !repos.some(repo => repo.language === filters.language)) filters.language = '';
      // render first creates language options for a newly available catalogue.
      render(); applyControls();
      if (notify) onChange(filters);
    }
  };
}
