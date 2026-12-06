import {locales} from './i18n.mjs';
import {parseSnapshot, selectRepos, isFreshSnapshot} from './model.mjs';
import {fetchGithub, loadSnapshot} from './github.mjs';
import {projectPanel} from './project-panel.mjs';
import {renderAtlas} from './atlas.mjs';
import {activityPanel} from './activity-panel.mjs';
import {renderRoadmap} from './roadmap.mjs';

const $ = id => document.getElementById(id);
const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
const save = (key,value) => { try { localStorage.setItem(key,value); } catch {} };
let lang = Object.hasOwn(locales, read('nexus-lang')) ? read('nexus-lang') : 'en';
let theme = read('nexus-theme') === 'parchment' ? 'parchment' : 'obsidian';
let state = null;
let phase = 'loading';
let refreshFailed = false;
const t = key => locales[lang][key] ?? key;
const number = n => Number.isSafeInteger(n) && n >= 0 ? n.toLocaleString(lang) : '—';
const panel = projectPanel({translate:t, locale:() => lang, number});
const activity = activityPanel({translate:t, locale:() => lang, repositories:() => state?.repos});

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function link(label, url) {
  const node = element('a', `${label} ↗`);
  node.href = url; node.target = '_blank'; node.rel = 'noopener noreferrer';
  return node;
}
function render() {
  const repos = state?.repos ?? [];
  const old = $('language').value;
  const languages = [...new Set(repos.map(repo => repo.language).filter(Boolean))].sort();
  $('language').replaceChildren(new Option(t('allLanguages'), ''), ...languages.map(value => new Option(value, value)));
  $('language').value = languages.includes(old) ? old : '';
  const filtered = selectRepos(repos, {query:$('search').value, language:$('language').value, sort:$('sort').value});
  $('repo-list').replaceChildren(...filtered.map(repo => {
    const card = element('article', undefined, 'repo');
    card.append(element('div', `${repo.language || t('unknown')}${repo.archived ? ' · ' + t('archived') : ''}`, 'repo-kicker'), element('h3', repo.name), element('p', repo.description || t('noDesc')));
    const metadata = element('div', `★ ${number(repo.stars)}    ⑂ ${number(repo.forks)}`, 'meta');
    metadata.setAttribute('aria-label', `${t('stars')}: ${number(repo.stars)}, ${t('forks')}: ${number(repo.forks)}`);
    const links = element('div', undefined, 'links');
    const details = element('button', t('details'), 'detail-button');
    details.type = 'button'; details.dataset.project = repo.name;
    details.setAttribute('aria-label', `${t('details')}: ${repo.name}`);
    details.setAttribute('aria-haspopup', 'dialog');
    details.addEventListener('click', () => panel.open(repo));
    links.append(details, link(t('code'), repo.url), link(t('releases'), repo.url + '/releases'));
    card.append(metadata, links);
    return card;
  }));
  $('result-count').textContent = `${t('results')}: ${number(filtered.length)}`;
  $('empty').hidden = filtered.length > 0 || phase === 'loading';
  $('repo-count').textContent = number(state?.profile.public_repos);
  $('follower-count').textContent = number(state?.profile.followers);
  $('star-count').textContent = state?.complete && repos.every(repo => repo.stars !== null) ? number(repos.reduce((sum, repo) => sum + repo.stars, 0)) : '—';
  $('sync-status').textContent = t(state?.kind ?? phase);
  const time = state?.fetchedAt ? new Date(state.fetchedAt).toLocaleString(lang) : '';
  $('sync-time').textContent = [time, state && !state.complete ? t('partial') : '', refreshFailed ? t('refreshFailed') : ''].filter(Boolean).join(' · ');
  panel.render();
  renderAtlas($('atlas-rows'), repos, {translate:t, locale:lang, onFilter:language => {
    $('search').value = ''; $('language').value = language; render();
    location.hash = 'projects'; $('language').focus({preventScroll:true});
  }});
  $('atlas-empty').hidden = repos.length > 0;
  $('atlas-partial').hidden = !state || state.complete;
  activity.render();
  renderRoadmap($('roadmap-list'), t);
}
function apply() {
  document.documentElement.lang = lang;
  document.documentElement.dataset.theme = theme;
  $('lang').value = lang;
  document.querySelectorAll('[data-i]').forEach(node => { node.textContent = t(node.dataset.i); });
  document.querySelectorAll('[data-i-aria]').forEach(node => { node.setAttribute('aria-label', t(node.dataset.iAria)); });
  $('theme').title = t('theme');
  $('search').placeholder = t('search');
  render();
}
$('lang').addEventListener('change', event => { lang = event.target.value; save('nexus-lang', lang); apply(); });
$('theme').addEventListener('click', () => { theme = theme === 'obsidian' ? 'parchment' : 'obsidian'; save('nexus-theme', theme); apply(); });
$('search').addEventListener('input', render);
$('language').addEventListener('change', render);
$('sort').addEventListener('change', render);
$('year').textContent = new Date().getFullYear();
apply();
try { state = await loadSnapshot(); phase = state.kind; render(); }
catch { phase = 'unavailable'; render(); }
// Only a verified, recent snapshot can suppress a public API request.
if (!isFreshSnapshot(state)) {
  try { state = parseSnapshot(await fetchGithub()); phase = 'live'; render(); }
  catch { refreshFailed = Boolean(state); if (!state) phase = 'unavailable'; render(); }
}
