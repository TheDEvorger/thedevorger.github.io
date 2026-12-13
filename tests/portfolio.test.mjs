import test from 'node:test';
import assert from 'node:assert/strict';
import {featuredProjects,evidenceBranches} from '../site/src/portfolio.mjs';
import {normalize} from '../site/src/model.mjs';
const repo=(name,extra={})=>normalize({name,language:'JavaScript',description:'Public description',updated_at:'2026-12-01T00:00:00Z',...extra});
test('featured ranking excludes fork/archive/profile and stays deterministic without mutation',()=>{
  const input=[repo('Empty',{description:''}),repo('B',{stargazers_count:2}),repo('A',{stargazers_count:2}),repo('Fork',{fork:true}),repo('Archive',{archived:true}),repo('Unknown',{language:null}),repo('TheDEvorger'),repo('thedevorger.github.io')];
  assert.deepEqual(featuredProjects(input).map(item=>item.name),['A','B','Empty']);
  assert.equal(input[0].name,'Empty');assert.deepEqual(featuredProjects(input,0),[]);assert.deepEqual(featuredProjects([]),[]);
});
test('featured ranking follows the latest code push, not stars or metadata-only updates',()=>{
  const input=[
    repo('Starred',{stargazers_count:9,pushed_at:'2026-10-01T00:00:00Z',updated_at:'2026-12-10T00:00:00Z'}),
    repo('Pushed',{stargazers_count:0,pushed_at:'2026-11-23T00:00:00Z',updated_at:'2026-10-15T00:00:00Z'}),
    repo('LegacySnapshot',{stargazers_count:0,updated_at:'2026-11-01T00:00:00Z'}),
    repo('NewestUndescribed',{description:'',pushed_at:'2026-12-12T00:00:00Z'})];
  assert.deepEqual(featuredProjects(input).map(item=>item.name),['Pushed','LegacySnapshot','Starred']);
  assert.equal(normalize({name:'Bad',pushed_at:'invalid'}).pushed,null);
});
test('relationship nodes require actual language and creative description evidence',()=>{
  const result=evidenceBranches([repo('Creative',{description:'A local-first creative workspace'}),repo('Plain',{language:'C#',description:'Runtime'})]);
  assert.equal(result.length,3);assert.deepEqual(result[0].nodes.map(node=>node.label),['C#','JavaScript']);assert.deepEqual(result[1].nodes,[]);
  assert.deepEqual(result[2].nodes.map(node=>node.repos.map(item=>item.name)),[['Creative']]);
  assert.ok(result.every(branch=>branch.nodes.every(node=>!('level' in node)&&!('score' in node))));
});
