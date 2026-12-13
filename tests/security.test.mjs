import test from 'node:test';
import assert from 'node:assert/strict';
import {readdir, readFile, lstat} from 'node:fs/promises';
import {extname, relative, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {locales} from '../site/src/i18n.mjs';
import {parseSnapshot} from '../site/src/model.mjs';

const root = fileURLToPath(new URL('../site/', import.meta.url));
async function files(directory = root) {
  const result = [];
  for (const entry of await readdir(directory, {withFileTypes:true})) {
    const path = resolve(directory, entry.name);
    assert.equal((await lstat(path)).isSymbolicLink(), false, 'Publication must not follow symbolic links');
    if (entry.isDirectory()) result.push(...await files(path));
    else result.push(path);
  }
  return result;
}

test('publication boundary excludes tooling, credentials, drafts and unexpected executable types', async () => {
  const allowed = new Set(['.html','.css','.mjs','.json','.svg','.png','.webp','.jpg','.jpeg','.txt','.xml','.pdf']);
  for (const path of await files()) {
    const name = relative(root,path).replaceAll('\\','/');
    assert.ok(allowed.has(extname(name)), `Unreviewed publication type: ${name}`);
    assert.doesNotMatch(name, /(?:^|\/)(?:\.|node_modules|tests?|scripts?|docs|drafts?|private|fixtures?)(?:\/|$)/i, name);
    if (!['.png','.webp','.jpg','.jpeg','.pdf'].includes(extname(path))) {
      const source = await readFile(path,'utf8');
      assert.doesNotMatch(source, /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|\bgh[pousr]_[A-Za-z0-9]{20,}|\bgithub_pat_[A-Za-z0-9_]{20,}/, name);
      assert.doesNotMatch(source, /window\.__nexusHostile|Hostile README fixture|Browser test alpha|Browser test beta/, `Test fixture leaked: ${name}`);
    }
  }
});

test('published DOM code has no HTML execution sinks or third party scripts', async () => {
  for (const path of await files()) {
    if (!['.html','.mjs'].includes(extname(path))) continue;
    const source = await readFile(path,'utf8');
    assert.doesNotMatch(source, /\.(?:innerHTML|outerHTML)\s*=|\.insertAdjacentHTML\s*\(|\bdocument\.write\s*\(|\beval\s*\(|\bnew\s+Function\s*\(/, relative(root,path));
    if (extname(path) === '.html') {
      assert.doesNotMatch(source, /<script\b[^>]*\bsrc\s*=\s*["']?(?:https?:|\/\/)/i, relative(root,path));
      assert.doesNotMatch(source, /\shreflang\s*=/i, 'Single client-localized URL must not invent language routes');
    }
  }
});

test('published snapshot contains only public catalogue fields and no raw personal API records', async () => {
  const raw = JSON.parse(await readFile(new URL('../site/data/github.json',import.meta.url),'utf8'));
  assert.ok(['snapshot','live'].includes(raw.kind));
  assert.ok(Object.keys(raw).every(key=>['kind','fetchedAt','complete','profile','repos'].includes(key)));
  assert.ok(Object.keys(raw.profile).every(key=>['public_repos','followers'].includes(key)));
  const allowed = ['name','description','language','stargazers_count','forks_count','updated_at','pushed_at','archived','fork','private'];
  for (const repository of raw.repos) {
    assert.equal(repository.private,false);
    assert.ok(Object.keys(repository).every(key=>allowed.includes(key)),`Unexpected snapshot field in ${repository.name}`);
  }
  const parsed = parseSnapshot(raw);
  assert.equal(parsed.repos.length,raw.repos.length,'Every published repository must pass normalization without drops');
});

test('first-load HTML CSS and all ESM stay within the 300 KiB uncompressed budget', async () => {
  let bytes = 0;
  for (const path of await files()) {
    if (['.html','.css','.mjs'].includes(extname(path))) bytes += (await readFile(path)).length;
  }
  assert.ok(bytes <= 300 * 1024, `Runtime source budget exceeded: ${bytes} bytes`);
});

test('static localization markers resolve in every locale with nonempty equivalent dictionaries', async () => {
  const keys = Object.keys(locales.en).sort();
  for (const [locale, dictionary] of Object.entries(locales)) {
    assert.deepEqual(Object.keys(dictionary).sort(), keys, `${locale}: locale key parity`);
    for (const [key,value] of Object.entries(dictionary)) assert.ok(typeof value === 'string' && value.trim(), `${locale}.${key}: empty translation`);
  }
  for (const path of await files()) {
    if (extname(path) !== '.html') continue;
    const html = await readFile(path,'utf8');
    for (const [,key] of html.matchAll(/\bdata-i(?:-aria)?=["']([^"']+)["']/g)) {
      for (const dictionary of Object.values(locales)) assert.ok(Object.hasOwn(dictionary,key), `${relative(root,path)}: missing ${key}`);
    }
  }
});

test('static ESM import graph is local, resolvable and acyclic', async () => {
  const graph = new Map();
  for (const path of await files()) {
    if (extname(path) !== '.mjs') continue;
    const source = await readFile(path,'utf8');
    const imports = [...source.matchAll(/(?:\bfrom\s*|\bimport\s*)["']([^"']+)["']/g)].map(match=>match[1]);
    for (const specifier of imports) assert.ok(specifier.startsWith('./') || specifier.startsWith('../'), `External runtime dependency: ${specifier}`);
    graph.set(path,imports.map(specifier=>resolve(path,'..',specifier)));
  }
  const complete = new Set();
  function visit(path, stack = new Set()) {
    assert.ok(graph.has(path), `Missing module: ${relative(root,path)}`);
    assert.ok(!stack.has(path), `Circular module: ${relative(root,path)}`);
    if (complete.has(path)) return;
    const next = new Set(stack).add(path);
    for (const imported of graph.get(path)) visit(imported,next);
    complete.add(path);
  }
  for (const path of graph.keys()) visit(path);
});

test('Pages workflow preserves tested site-only artifact, pinned actions and deployment permissions', async () => {
  const workflow = await readFile(new URL('../.github/workflows/deploy.yml',import.meta.url),'utf8');
  assert.match(workflow,/permissions:\s*\n\s+contents: read/);
  assert.match(workflow,/path: site\s*\n/);
  assert.match(workflow,/include-hidden-files: false/);
  assert.match(workflow,/persist-credentials: false/);
  assert.match(workflow,/run: npm test/);
  assert.match(workflow,/run: npm run browser:check/);
  assert.match(workflow,/name: github-pages/);
  assert.equal(workflow.match(/pages: write/g)?.length,1);
  assert.equal(workflow.match(/id-token: write/g)?.length,1);
  for (const [,action] of workflow.matchAll(/uses:\s*([^\s#]+)/g)) assert.match(action,/^actions\/[\w-]+@[a-f0-9]{40}$/);
});
