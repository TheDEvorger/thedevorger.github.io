import {OWNER, safeRepo} from './model.mjs';

// Last code push is the activity signal; metadata-only updated_at is the fallback for older snapshots.
const lastActivity = repo => Date.parse(repo.pushed ?? repo.updated) || 0;

// This is a disclosed metadata ranking, not editorial endorsement or skill scoring.
export function featuredProjects(repos, limit = 3) {
  return repos.filter(repo => safeRepo(repo) && !repo.fork && !repo.archived && repo.language &&
    ![OWNER.toLowerCase(), 'thedevorger.github.io'].includes(repo.name.toLowerCase()))
    .sort((a,b) => Number(Boolean(b.description)) - Number(Boolean(a.description)) ||
      lastActivity(b) - lastActivity(a) || a.name.localeCompare(b.name, 'en'))
    .slice(0, Math.min(4, Math.max(0, limit)));
}

export function projectCard(repo, {translate:t, number, onOpen, document:doc = globalThis.document}) {
  const node = (tag,text,cls) => { const el=doc.createElement(tag); if(text!==undefined)el.textContent=text; if(cls)el.className=cls; return el; };
  const card=node('article',undefined,'repo');
  card.append(node('div',`${repo.language || t('unknown')} · ${t(repo.archived ? 'archived' : repo.fork ? 'forked' : 'original')}`,'repo-kicker'),node('h3',repo.name),node('p',repo.description || t('noDesc')));
  const metadata=node('div',`★ ${number(repo.stars)}    ⑂ ${number(repo.forks)}`,'meta');
  metadata.setAttribute('aria-label',`${t('stars')}: ${number(repo.stars)}, ${t('forks')}: ${number(repo.forks)}`);
  const links=node('div',undefined,'links');
  const details=node('button',t('details'),'detail-button'); details.type='button'; details.dataset.project=repo.name;
  details.setAttribute('aria-label',`${t('details')}: ${repo.name}`); details.setAttribute('aria-haspopup','dialog');
  details.addEventListener('click',()=>onOpen(repo,details)); links.append(details);
  for(const [label,url] of [[t('code'),repo.url],[t('releases'),repo.url+'/releases']]) {
    const a=node('a',label+' ↗'); a.href=url; a.target='_blank'; a.rel='noopener noreferrer'; links.append(a);
  }
  card.append(metadata,links); return card;
}

// Only objective repository language evidence activates nodes. Existing professional
// disciplines remain visible without implying that all have public code evidence.
export function evidenceBranches(repos, technologies = []) {
  const languages=[...new Set(repos.map(repo=>repo.language).filter(Boolean))].sort();
  const branches = [
    {id:'software',nodes:languages.map(language=>({label:language,language,repos:repos.filter(repo=>repo.language===language)}))},
    {id:'automation',nodes:[]},
    {id:'creative',nodes:languages.map(language=>({label:language,language,repos:repos.filter(repo=>repo.language===language && /(?:creative|world.build|interface|vector|slideshow)/i.test(repo.description))})).filter(node=>node.repos.length)}
  ];
  for (const [index, eligible] of [[0, () => true], [2, repo => /(?:creative|world.build|interface|vector|slideshow)/i.test(repo.description)]]) {
    for (const technology of technologies) {
      const matches = technology.repositories.filter(repo => repos.includes(repo) && eligible(repo));
      if (!matches.length) continue;
      const existing = branches[index].nodes.find(node => node.label === technology.name);
      if (existing) existing.sources = technology.sources;
      else branches[index].nodes.push({label:technology.name, language:'', repos:matches, sources:technology.sources});
    }
  }
  return branches;
}

export function renderEvidence(container, repos, {translate:t,onFilter,onOpen,technologies = []}) {
  const doc=container.ownerDocument;
  const node=(tag,text)=>{const el=doc.createElement(tag); if(text!==undefined)el.textContent=text;return el;};
  // Owner decision 2026-12-13: a discipline without public evidence is omitted, not shown as an empty card.
  container.replaceChildren(...evidenceBranches(repos, technologies).filter(branch=>branch.nodes.length).map(branch=>{
    const article=node('article'); const heading=node('h3',t(branch.id)); article.append(heading);
    for(const item of branch.nodes) {
      const disclosure=node('details'); const summary=node('summary',item.label); disclosure.append(summary);
      disclosure.append(node('p',t(item.sources?.length ? 'evidenceVerified' : 'evidenceLanguage')));
      for (const source of item.sources ?? []) {
        const link = node('a',t('projectEvidenceSource')+' ↗');
        link.href=source; link.target='_blank'; link.rel='noopener noreferrer'; disclosure.append(link);
      }
      const list=node('ul');
      for(const repo of item.repos) {
        const li=node('li'); const button=node('button',repo.name); button.type='button';
        button.setAttribute('aria-haspopup','dialog'); button.addEventListener('click',()=>onOpen(repo,button)); li.append(button);list.append(li);
      }
      const filter=node('button',t('filterTechnology')+': '+item.language);filter.type='button';filter.addEventListener('click',()=>onFilter(item.language));
      disclosure.append(list); if(item.language) disclosure.append(filter); article.append(disclosure);
    }
    return article;
  }));
}
