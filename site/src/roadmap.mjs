// Curated from the existing owner-provided TASKS.md; no delivery dates inferred.
export const roadmap = Object.freeze([
  {id:'archive', task:'NEX-101', status:'available'},
  {id:'features', task:'NX2-020', status:'available'},
  {id:'forge', task:'NX2-060', status:'available'},
  {id:'cv', task:'NEX-104', status:'content'},
  {id:'chronicles', task:'NEX-201', status:'content'},
  {id:'playground', task:'NEX-202', status:'content'},
  {id:'glyphs', task:'NEX-206', status:'assets'}
]);

export function renderRoadmap(container, translate) {
  const doc = container.ownerDocument;
  container.replaceChildren(...roadmap.map(item => {
    const entry = doc.createElement('li'); entry.dataset.status = item.status;
    const status = doc.createElement('span'); status.className = 'roadmap-status'; status.textContent = translate('roadmap_' + item.status);
    const heading = doc.createElement('h3'); heading.textContent = translate('roadmap_' + item.id + 'Title');
    const description = doc.createElement('p'); description.textContent = translate('roadmap_' + item.id + 'Desc');
    entry.append(status, heading, description); return entry;
  }));
}
