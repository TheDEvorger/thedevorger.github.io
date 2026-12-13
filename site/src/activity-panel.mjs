import {fetchPublicActivity, summarizeActivity, activityCategory} from './activity.mjs';

export function activityPanel({translate:t, locale, repositories}) {
  const $ = id => document.getElementById(id);
  let phase = 'idle';
  let data = null;
  let controller = null;
  let request=0,failure=null;

  function render() {
    $('activity-load').disabled = phase === 'loading' || !repositories() || failure?.retryAt>Date.now();
    $('activity-load').textContent = t(phase === 'error' ? 'retry' : data ? 'activityRefresh' : 'activityLoad');
    $('activity-status').textContent = [t(!repositories() ? 'activityNeedsCatalogue' : 'activity_' + phase), data ? new Date(data.fetchedAt).toLocaleString(locale()) : ''].filter(Boolean).join(' · ');
    if(failure?.rateLimited)$('activity-status').textContent+=' · '+t('catalogueRateLimited')+(failure.retryAt?' · '+t('catalogueRetryAt')+': '+new Date(failure.retryAt).toLocaleString(locale()):'');
    $('activity-content').hidden = phase !== 'ready';
    if (!data || phase !== 'ready') return;
    $('activity-count').textContent = `${t('activityEvents')}: ${data.events.length.toLocaleString(locale())}`;
    $('activity-coverage').textContent = data.coverage.oldest && data.coverage.newest
      ? `${t('activityObserved')}: ${new Date(data.coverage.oldest).toLocaleDateString(locale())} — ${new Date(data.coverage.newest).toLocaleDateString(locale())}` : t('activityNoRange');
    $('activity-summary').replaceChildren(...summarizeActivity(data.events).map(({key,count}) => {
      const item = document.createElement('div');
      const label = document.createElement('dt'); label.textContent = t('activity_' + key);
      const amount = document.createElement('dd'); amount.textContent = count.toLocaleString(locale());
      item.append(label, amount); return item;
    }));
    $('activity-list').replaceChildren(...data.events.slice(0,20).map(event => {
      const item = document.createElement('li');
      const link = document.createElement('a'); link.href = event.url; link.textContent = event.repo;
      link.target = '_blank'; link.rel = 'noopener noreferrer';
      const time = document.createElement('time'); time.dateTime = event.createdAt; time.textContent = new Date(event.createdAt).toLocaleString(locale());
      const type = document.createElement('span'); type.textContent = t('activity_' + activityCategory(event.type));
      item.append(link, type, time); return item;
    }));
    $('activity-empty').hidden = data.events.length > 0;
  }
  $('activity-load').addEventListener('click', async () => {
    const allowedRepos = repositories();
    if (!allowedRepos || phase==='loading' || failure?.retryAt>Date.now()) return;
    controller?.abort(); controller = new AbortController();
    const ticket=++request;
    phase = 'loading';failure=null; render();
    try {const result=await fetchPublicActivity({allowedRepos:allowedRepos.map(repo => repo.name), signal:controller.signal});if(ticket!==request)return;data=result; phase = 'ready'; }
    catch(error) {if(ticket!==request)return; data = null; phase = 'error';failure=error;if(error.retryAt>Date.now())setTimeout(()=>{if(ticket===request)render();},Math.min(error.retryAt-Date.now()+50,2147483647)); }
    render();
  });
  return {render};
}
