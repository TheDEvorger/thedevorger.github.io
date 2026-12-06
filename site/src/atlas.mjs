// GitHub primary-language labels, once per repository, including forks/archives.
// This measures repository distribution, never language bytes or proficiency.
export function technologyAtlas(repos) {
  const counts = new Map();
  for (const repo of repos) counts.set(repo.language || '', (counts.get(repo.language || '') || 0) + 1);
  return [...counts].map(([language, count]) => ({language, count, share:repos.length ? count / repos.length : 0}))
    .sort((a,b) => b.count - a.count || a.language.localeCompare(b.language));
}

export function renderAtlas(container, repos, {translate:t, locale, onFilter}) {
  const doc = container.ownerDocument;
  const rows = technologyAtlas(repos).map(({language, count, share}) => {
    const row = doc.createElement('tr');
    const label = doc.createElement('th'); label.scope = 'row';
    if (language) {
      const button = doc.createElement('button'); button.type = 'button'; button.textContent = language;
      button.setAttribute('aria-label', `${t('filterTechnology')}: ${language}`);
      button.addEventListener('click', () => onFilter(language));
      label.append(button);
    } else label.textContent = t('unclassified');
    const amount = doc.createElement('td'); amount.textContent = count.toLocaleString(locale);
    const proportion = doc.createElement('td'); proportion.textContent = new Intl.NumberFormat(locale, {style:'percent', maximumFractionDigits:1}).format(share);
    row.append(label, amount, proportion); return row;
  });
  container.replaceChildren(...rows);
}
