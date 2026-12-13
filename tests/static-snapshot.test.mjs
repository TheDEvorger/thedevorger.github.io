import test from 'node:test';
import assert from 'node:assert/strict';
import {staticSnapshot} from '../scripts/static-snapshot.mjs';
import {createNotFoundMetadata} from '../scripts/metadata.mjs';
const shell='<strong id="repo-count">—</strong><strong id="follower-count">—</strong><strong id="star-count">—</strong><!-- nexus:snapshot:start --><!-- nexus:snapshot:end -->';
test('static snapshot escapes descriptions, drops private records and is idempotent',()=>{
  const raw={kind:'snapshot',complete:true,profile:{public_repos:1,followers:0},repos:[{name:'Example',description:'<img src=x onerror=alert(1)> & "test"',private:false,stargazers_count:0},{name:'Secret',private:true}],fetchedAt:'2026-12-06T00:00:00Z'};
  const html=staticSnapshot(shell,raw);assert.ok(html.includes('&lt;img'));assert.ok(!html.includes('<img')&&!html.includes('Secret'));assert.ok(html.includes('Partial catalogue'));
  assert.ok(html.includes('https://github.com/TheDEvorger/Example'));assert.ok(html.includes('id="follower-count">0'));assert.ok(html.includes('id="star-count">—'));
  assert.equal(staticSnapshot(html,raw),html);assert.throws(()=>staticSnapshot('',raw),/markers/);
});
test('404 base is validated, idempotent and preserves project paths',()=>{
  const source='<head><!-- nexus:base:start --><base href="/"><!-- nexus:base:end --></head><a href="./#projects">Projects</a>';
  const generated=createNotFoundMetadata(source,'https://thedevorger.github.io/Nexus/');
  assert.ok(generated.includes('<base href="https://thedevorger.github.io/Nexus/">'));assert.equal(createNotFoundMetadata(generated,'https://thedevorger.github.io/Nexus/'),generated);
  for(const url of ['https://evil.test/','javascript:x','https://thedevorger.github.io/../'])assert.throws(()=>createNotFoundMetadata(source,url));
  assert.throws(()=>createNotFoundMetadata('<head></head>','https://thedevorger.github.io/'),/markers/);
});
