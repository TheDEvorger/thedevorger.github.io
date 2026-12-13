import {locales} from './i18n.mjs';
import {parseSnapshot, isFreshSnapshot} from './model.mjs';
import {fetchGithub, loadSnapshot} from './github.mjs';
import {projectPanel} from './project-panel.mjs';
import {renderAtlas} from './atlas.mjs';
import {activityPanel} from './activity-panel.mjs';
import {renderRoadmap} from './roadmap.mjs';
import {featuredProjects, projectCard, renderEvidence} from './portfolio.mjs';
import {commandPalette} from './palette.mjs';
import {forgePanel} from './forge-panel.mjs';
import {parseApprovedContent} from './content.mjs';
import {renderApprovedContent} from './content-panel.mjs';
import {archivePanel} from './archive-panel.mjs';
import {catalogueFilters, readCatalogueLocation} from './catalogue-state.mjs';
import {projectNavigation} from './project-navigation.mjs';
import {copyLinkAction} from './share-link.mjs';
import {parseProjectEvidence, loadProjectEvidence, renderProjectEvidence, evidenceTechnologies} from './project-evidence.mjs';

const $ = id => document.getElementById(id);
const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
const save = (key, value) => { try { localStorage.setItem(key, value); } catch {} };
let lang = Object.hasOwn(locales, read('nexus-lang')) ? read('nexus-lang') : 'en';
let theme = read('nexus-theme') === 'parchment' ? 'parchment' : 'obsidian';
let state = null, phase = 'loading', refreshFailed = false, controller = null, request = 0;
let refreshing = false, failure = null, retryAt = 0, cancelled = false, missingProject = false;
let cooldownTimer, evidenceController, evidenceRequest = 0, navigation, archiveShare, projectShare;
let evidence = parseProjectEvidence(null);
const t = key => locales[lang][key] ?? key;
const number = n => Number.isSafeInteger(n) && n >= 0 ? n.toLocaleString(lang) : '—';
const panel = projectPanel({translate:t, locale:() => lang, number, evidence:() => evidence,
  onSelect:() => projectShare?.clear(),
  onClose:(name, origin) => { projectShare?.clear(); navigation.closed(name, origin); }
});
const openProject = (repo, origin) => navigation.open(repo, origin);
const archive = archivePanel({translate:t, number, repositories:() => state?.repos ?? null, phase:() => phase,
  initial:readCatalogueLocation(location.href), onOpen:openProject,
  onChange:() => { archiveShare?.clear(); navigation.updateFilters(); }
});
navigation = projectNavigation({panel, repositories:() => state?.repos, filters:archive.filters,
  onFilters:next => {
    if (JSON.stringify(archive.filters()) !== JSON.stringify(catalogueFilters(next))) archive.setFilters(next);
  },
  onMissing:value => { missingProject = value; $('project-navigation-status').textContent = value ? t('projectUnavailable') : ''; }
});
archiveShare = copyLinkAction({button:$('catalogue-share'), input:$('catalogue-share-url'), status:$('share-status'), url:() => navigation.link(), translate:t});
projectShare = copyLinkAction({button:$('project-permalink-copy'), input:$('project-permalink-url'), status:$('project-link-status'), url:() => panel.selectedName ? navigation.link(panel.selectedName) : null, translate:t});
const activity = activityPanel({translate:t, locale:() => lang, repositories:() => state?.repos});
const forge = forgePanel({translate:t, locale:() => lang, repositories:() => state?.repos ?? []});
const changeLanguage = code => { if (!Object.hasOwn(locales, code)) return; lang = code; save('nexus-lang', lang); apply(); };
const changeTheme = () => {
  theme = theme === 'obsidian' ? 'parchment' : 'obsidian';
  save('nexus-theme', theme); document.documentElement.dataset.theme = theme;
};
const commands = commandPalette({translate:t, locale:() => lang, repositories:() => state?.repos ?? [], onProject:repo => openProject(repo, $('command-open')), onTheme:changeTheme, onLocale:changeLanguage});
const filterLanguage = language => {
  archive.setFilters({...archive.filters(), query:'', language}, {notify:true});
  location.hash = 'projects'; $('language').focus({preventScroll:true});
};

function renderSource() {
  const repos = state?.repos ?? [];
  if (state || phase !== 'loading') {
    $('repo-count').textContent = number(state?.profile.public_repos);
    $('follower-count').textContent = number(state?.profile.followers);
    $('star-count').textContent = state?.complete && repos.every(repo => repo.stars !== null) ? number(repos.reduce((sum, repo) => sum + repo.stars, 0)) : '—';
    $('sync-status').textContent = t(state?.kind ?? phase);
    const time = state?.fetchedAt ? new Date(state.fetchedAt).toLocaleString(lang) : '';
    $('sync-time').textContent = [time, state && !state.complete ? t('partial') : '', state && !isFreshSnapshot(state) ? t('stale') : '', refreshFailed ? t('refreshFailed') : ''].filter(Boolean).join(' · ');
  }
  if (state) $('static-catalogue').hidden = true;
  const cooldown = retryAt > Date.now();
  $('catalogue-refresh').disabled = phase === 'loading' || refreshing || cooldown;
  $('catalogue-cancel').hidden = !refreshing;
  $('catalogue-status').textContent = [refreshing ? t('loading') : '', cancelled ? t('catalogueCancelled') : '', failure ? t(failure.rateLimited ? 'catalogueRateLimited' : 'catalogueError') : '', cooldown ? t('catalogueRetryAt') + ': ' + new Date(retryAt).toLocaleString(lang) : ''].filter(Boolean).join(' · ');
  $('project-navigation-status').textContent = missingProject ? t('projectUnavailable') : '';
}

function renderEvidenceViews() {
  const repos = state?.repos ?? [];
  for (const mount of document.querySelectorAll('[data-featured-evidence]')) renderProjectEvidence(mount, evidence, mount.dataset.featuredEvidence, {locale:lang, translate:t, compact:true});
  renderEvidence($('evidence-network'), repos, {translate:t, onFilter:filterLanguage, onOpen:openProject, technologies:evidenceTechnologies(evidence, repos)});
  panel.render();
}

function renderPortfolio() {
  const repos = state?.repos ?? [];
  const featured = featuredProjects(repos);
  $('featured-list').replaceChildren(...featured.map(repo => {
    const card = projectCard(repo, {translate:t, number, onOpen:openProject});
    const brief = document.createElement('div'); brief.className = 'card-evidence'; brief.dataset.featuredEvidence = repo.name;
    card.insertBefore(brief, card.querySelector('.meta')); return card;
  }));
  $('featured-empty').hidden = featured.length > 0 || phase === 'loading';
  renderAtlas($('atlas-rows'), repos, {translate:t, locale:lang, onFilter:filterLanguage});
  $('atlas-empty').hidden = repos.length > 0;
  $('atlas-partial').hidden = !state || state.complete;
  renderEvidenceViews();
}

function renderAll() {
  archive.render(); renderSource(); renderPortfolio();
  activity.render(); forge.render(); commands.render(); renderRoadmap($('roadmap-list'), t);
  renderApprovedContent(Object.fromEntries(['journey','cv','laboratory','glyphs','principles'].map(id => [id, $(id)])), parseApprovedContent(null, state?.repos ?? []), {locale:lang, translate:t});
}

function apply() {
  document.documentElement.lang = lang;
  document.documentElement.dataset.theme = theme;
  $('lang').value = lang;
  document.querySelectorAll('[data-i]').forEach(node => { node.textContent = t(node.dataset.i); });
  document.querySelectorAll('[data-i-aria]').forEach(node => { node.setAttribute('aria-label', t(node.dataset.iAria)); });
  $('theme').title = t('theme'); $('search').placeholder = t('search');
  archiveShare.clear(); projectShare.clear(); renderAll();
}

async function loadEvidence() {
  evidenceController?.abort(); evidenceController = new AbortController();
  const ticket = ++evidenceRequest;
  try {
    const bundle = await loadProjectEvidence(state.repos, {signal:evidenceController.signal});
    if (ticket !== evidenceRequest) return;
    evidence = bundle; renderEvidenceViews();
  } catch { /* Missing or incompatible public evidence stays hidden. */ }
}

function catalogueChanged() {
  evidence = parseProjectEvidence(null, state.repos);
  renderAll(); navigation.reconcile(); void loadEvidence();
}

async function refresh() {
  if (phase === 'loading' || refreshing || retryAt > Date.now()) return;
  controller?.abort(); controller = new AbortController(); const ticket = ++request;
  refreshing = true; failure = null; cancelled = false; renderSource();
  try {
    const result = parseSnapshot(await fetchGithub(undefined, {signal:controller.signal}));
    if (ticket !== request) return;
    state = result; phase = 'live'; refreshFailed = false; catalogueChanged();
  } catch (error) {
    if (ticket !== request) return;
    failure = error; retryAt = error.retryAt ?? 0; refreshFailed = Boolean(state);
    if (!state) phase = 'unavailable';
  } finally {
    if (ticket === request) {
      refreshing = false; renderSource(); clearTimeout(cooldownTimer);
      if (retryAt > Date.now()) cooldownTimer = setTimeout(renderSource, Math.min(retryAt - Date.now() + 50, 2147483647));
    }
  }
}
$('catalogue-refresh').addEventListener('click', refresh);
$('catalogue-cancel').addEventListener('click', () => { request++; controller?.abort(); refreshing = false; cancelled = true; renderSource(); });
$('lang').addEventListener('change', event => changeLanguage(event.target.value));
$('theme').addEventListener('click', changeTheme);
$('year').textContent = new Date().getFullYear();
const menu = $('menu-toggle');
const closeMenu = () => { menu.setAttribute('aria-expanded', 'false'); document.documentElement.classList.remove('nav-open'); };
menu.addEventListener('click', () => {
  const open = menu.getAttribute('aria-expanded') !== 'true';
  menu.setAttribute('aria-expanded', String(open)); document.documentElement.classList.toggle('nav-open', open);
});
$('main-nav').addEventListener('click', event => { if (event.target.closest('a')) closeMenu(); });
document.addEventListener('keydown', event => { if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') { closeMenu(); menu.focus(); } });
document.documentElement.classList.add('js');
$('main').addEventListener('click', closeMenu);
apply();
try { state = await loadSnapshot(); phase = state.kind; catalogueChanged(); }
catch { phase = 'unavailable'; renderAll(); }
if (!isFreshSnapshot(state)) await refresh();
