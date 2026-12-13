import test from 'node:test';
import assert from 'node:assert/strict';
import {catalogueFilters,readCatalogueLocation,catalogueLocation,projectFromLocation,cataloguePage} from '../site/src/catalogue-state.mjs';
import {normalize} from '../site/src/model.mjs';

test('URL state is bounded, enum-checked and rejects hostile project names without navigation',()=>{
  const state=readCatalogueLocation('https://thedevorger.github.io/Nexus/?q=%3Cscript%3E&sort=evil&type=fork&status=archived&project=..');
  assert.deepEqual(state,{query:'<script>',language:'',sort:'updated',type:'fork',status:'archived',project:null,hasProject:true});
  assert.equal(readCatalogueLocation('https://example.test/?q=first&q=second').query,'first');
  assert.equal(catalogueFilters({query:'x'.repeat(161),language:'a\n',sort:null}).query,'');
  assert.equal(catalogueFilters({language:'C#'}).language,'C#');
  for(const value of ['javascript:alert(1)','https://user:secret@example.test/','data:text/html,x'])assert.throws(()=>readCatalogueLocation(value));
});
test('shared links preserve Pages subpaths and exclude unrelated secrets and fragments',()=>{
  const link=catalogueLocation('https://thedevorger.github.io/Nexus/?token=private&tracking=secret#private',{query:'C# tools',language:'C#',sort:'stars',type:'original',status:'active'},{project:'A.B',share:true});
  const url=new URL(link);assert.equal(url.pathname,'/Nexus/');assert.equal(url.hash,'#projects');assert.equal(url.searchParams.get('q'),'C# tools');assert.equal(url.searchParams.get('project'),'A.B');
  assert.ok(!link.includes('private')&&!link.includes('secret')&&!link.includes('token'));
  assert.equal(catalogueLocation(link,catalogueFilters(),{share:true}),'https://thedevorger.github.io/Nexus/#projects');
  assert.throws(()=>catalogueLocation(link,{}, {project:'../secret',share:true}));
  const local=catalogueLocation('https://example.test/?smoke=1&q=old#about',{query:'new'});
  assert.equal(new URL(local).searchParams.get('smoke'),'1');assert.equal(new URL(local).hash,'#about');
});
test('project links require a current public catalogue identity before project access',()=>{
  const repos=[normalize({name:'Example',private:false})];
  assert.equal(projectFromLocation('https://example.test/?project=example',repos),repos[0]);
  for(const name of ['Private','Other/Example','%2e%2e','Missing'])assert.equal(projectFromLocation('https://example.test/?project='+encodeURIComponent(name),repos),null);
});
test('catalogue combines origin/archive filters and bounds initial DOM-sized pages',()=>{
  const repos=Array.from({length:101},(_,i)=>normalize({name:'Repo'+String(i).padStart(3,'0'),language:i%2?'C#':'JavaScript',fork:i%3===0,archived:i%5===0}));
  const original=repos.map(repo=>repo.name);
  const first=cataloguePage(repos,{sort:'name'});assert.equal(first.items.length,40);assert.equal(first.total,101);assert.equal(first.hasMore,true);
  const second=cataloguePage(repos,{sort:'name'},80);assert.equal(second.items.length,80);assert.deepEqual(second.items.slice(0,40),first.items);
  const filtered=cataloguePage(repos,{type:'fork',status:'archived',language:'JavaScript'});
  assert.ok(filtered.items.every(repo=>repo.fork&&repo.archived&&repo.language==='JavaScript'));
  assert.equal(cataloguePage(repos,{query:'missing'}).total,0);assert.equal(cataloguePage(repos,{},-1).items.length,40);
  assert.deepEqual(repos.map(repo=>repo.name),original);
});
