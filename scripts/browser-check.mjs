import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {access, mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {delimiter, extname, join, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
import {locales} from '../site/src/i18n.mjs';

// Test fixtures live only in this runner. They never enter the published artifact.
const fixtureRepos = [
  {name: 'Nexus-Zeta', description: '<img src=x onerror="window.__nexusHostile=true">', language: 'JavaScript', stargazers_count: 1, forks_count: 0, updated_at: '2025-01-03T00:00:00Z'},
  {name: 'Nexus-Alpha', description: 'Browser test alpha', language: 'C#', stargazers_count: 2, forks_count: 1, updated_at: '2025-01-01T00:00:00Z'},
  {name: 'Nexus-Beta', description: 'Browser test beta', language: 'JavaScript', stargazers_count: 8, forks_count: 2, updated_at: '2025-01-02T00:00:00Z'},
].map(repo => ({...repo, private: false, archived: false, fork: false}));
const snapshot = {kind: 'snapshot', fetchedAt: new Date().toISOString(), complete: true, profile: {public_repos: 3, followers: 2}, repos: fixtureRepos};
const hostileReadme = '# Hostile README fixture\n\nTürkçe · Deutsch · English\n\n<script>window.__nexusHostile=true</script>\n<img src=x onerror="window.__nexusHostile=true">\n\n[Unsafe](javascript:alert(1))\n\n[Guide](docs/guide.md)\n\n```html\n<iframe src="javascript:alert(1)"></iframe>\n```\n';
const siteRoot = fileURLToPath(new URL('../site/', import.meta.url));
const mime = {'.html': 'text/html; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8'};
let serveFixture = true;
let forceStaleSnapshot = false;
let unavailableSnapshot = false;
let readmeMode = 'ready';
let releaseMode = 'empty';
let activityMode = 'populated';
const heldReadmes = [];
const externalRequests = [];
const canceledRequests = [];
let browser;
let profile;
let cdp;
let stderr = '';
const exceptions = [];
const consoleErrors = [];
const protocolErrors = [];
const checks = [];
const contrast = {normalText: {samples: 0, minimum: Infinity}, largeText: {samples: 0, minimum: Infinity}, controlBorder: {samples: 0, minimum: Infinity}, focusIndicator: {samples: 0, minimum: Infinity}};

async function browserPath() {
  const candidates = [
    process.env.NEXUS_BROWSER,
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    ...(process.env.PATH ?? '').split(delimiter).filter(Boolean).flatMap(dir => ['google-chrome', 'chromium', 'chrome.exe', 'msedge.exe'].map(name => join(dir, name))),
  ];
  for (const candidate of candidates.filter(Boolean)) {
    try { await access(candidate); return candidate; } catch {}
  }
  throw Error('Chrome/Chromium/Edge not found. Set NEXUS_BROWSER to its executable path.');
}

async function waitUntil(check, label, timeout = 10000) {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    if (await check()) return;
    await delay(50);
  }
  throw Error(`Timed out: ${label}`);
}

class CDP {
  constructor(socket) {
    this.socket = socket;
    this.sequence = 0;
    this.pending = new Map();
    this.handlers = new Map();
    socket.addEventListener('message', ({data}) => {
      const message = JSON.parse(data);
      if (message.id) {
        const pending = this.pending.get(message.id);
        if (!pending) return;
        clearTimeout(pending.timer);
        this.pending.delete(message.id);
        if (message.error) pending.reject(Error(JSON.stringify(message.error)));
        else pending.resolve(message.result);
      } else {
        for (const handler of this.handlers.get(message.method) ?? []) {
          Promise.resolve(handler(message.params)).catch(error => protocolErrors.push(error.message));
        }
      }
    });
  }
  static async open(url) {
    const socket = new WebSocket(url);
    await new Promise((resolveOpen, reject) => {
      socket.addEventListener('open', resolveOpen, {once: true});
      socket.addEventListener('error', reject, {once: true});
    });
    return new CDP(socket);
  }
  on(method, handler) {
    const handlers = this.handlers.get(method) ?? [];
    handlers.push(handler);
    this.handlers.set(method, handlers);
  }
  send(method, params = {}) {
    const id = ++this.sequence;
    return new Promise((resolveMessage, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(Error(`CDP timeout: ${method}`));
      }, 10000);
      this.pending.set(id, {resolve: resolveMessage, reject, timer});
      this.socket.send(JSON.stringify({id, method, params}));
    });
  }
  close() { this.socket.close(); }
}

async function evaluate(expression) {
  const result = await cdp.send('Runtime.evaluate', {expression, returnByValue: true, awaitPromise: true});
  if (result.exceptionDetails) throw Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
  return result.result.value;
}
const repoNames = () => evaluate("Array.from(document.querySelectorAll('#repo-list h3'), e => e.textContent)");
const setValue = (id, value, event = 'change') => evaluate(`(() => {const e=document.getElementById(${JSON.stringify(id)}); e.value=${JSON.stringify(value)}; e.dispatchEvent(new Event(${JSON.stringify(event)},{bubbles:true}));})()`);
async function key(keyName, code, keyCode, modifiers = 0) {
  await cdp.send('Input.dispatchKeyEvent', {type: 'keyDown', key: keyName, code, windowsVirtualKeyCode: keyCode, modifiers, ...(keyName === 'Enter' ? {text: '\r', unmodifiedText: '\r'} : {})});
  await cdp.send('Input.dispatchKeyEvent', {type: 'keyUp', key: keyName, code, windowsVirtualKeyCode: keyCode, modifiers});
}
async function navigate(url, populated = true) {
  await cdp.send('Page.navigate', {url});
  const target = new URL(url).href;
  await waitUntil(() => evaluate(`location.href===${JSON.stringify(target)} && document.readyState==='complete' && ${populated ? "document.getElementById('repo-list')?.children.length>0" : "Boolean(document.getElementById('repo-list'))"}`), 'rendered catalogue');
}
async function assertNoOverflow(label) {
  const layout = await evaluate('({viewport:document.documentElement.clientWidth,width:document.documentElement.scrollWidth,bodyWidth:document.body.scrollWidth})');
  assert.ok(layout.width <= layout.viewport && layout.bodyWidth <= layout.viewport, `${label}: horizontal overflow ${JSON.stringify(layout)}`);
}
async function screenshot(name) {
  if (!process.env.NEXUS_SCREENSHOT_DIR) return;
  const directory = resolve(process.env.NEXUS_SCREENSHOT_DIR);
  await mkdir(directory, {recursive: true});
  const modal = name.endsWith('-dialog');
  if (modal) await evaluate("document.getElementById('project-dialog').scrollTop=0");
  const clip = modal ? undefined : await evaluate('({x:0,y:0,width:Math.max(innerWidth,document.documentElement.scrollWidth),height:document.documentElement.scrollHeight,scale:1})');
  const {data} = await cdp.send('Page.captureScreenshot', {format: 'png', captureBeyondViewport: !modal, ...(clip ? {clip} : {})});
  await writeFile(join(directory, `${name}.png`), Buffer.from(data, 'base64'));
}

async function auditContrast(label, inDialog = false) {
  const results = await evaluate(`(() => {
    const rgb = color => {const parts=color.match(/[\\d.]+/g)?.map(Number); if(!parts||parts.length<3)throw Error('Unsupported color '+color);return parts.length===3?[...parts,1]:parts;};
    const composite = (front,back) => [...front.slice(0,3).map((part,i)=>part*front[3]+back[i]*(1-front[3])),1];
    const background = e => {if(!e)return [255,255,255,1];const own=rgb(getComputedStyle(e).backgroundColor);return own[3]===1?own:composite(own,background(e.parentElement));};
    const luminance = color => color.slice(0,3).map(v=>{const s=v/255;return s<=.04045?s/12.92:((s+.055)/1.055)**2.4;}).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);
    const ratio = (a,b) => {const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
    const visible = e => {const style=getComputedStyle(e);return e.getClientRects().length>0 && style.visibility!=='hidden' && !e.closest('[hidden]');};
    const selector = ${JSON.stringify(inDialog ? '#project-dialog h2,#project-dialog h3,#project-dialog p,#project-dialog dt,#project-dialog dd,#project-dialog a,#project-dialog button,#project-readme code,#release-catalogue summary,.release li,.release time,#release-search' : 'h1,h1 span,.intro,.micro,nav a,.brand,.repo h3,.repo p,.repo-kicker,.meta,.telemetry span,.telemetry strong,.disciplines h3,.disciplines p,.tags,.about blockquote p,.footer,#search,#language,#sort,#lang,#theme,.primary,.secondary,[data-project],.atlas-table td,.atlas-table th,[data-i=atlasMethod],[data-i=atlasIntro],[data-i=activityTitle],[data-i=activityMethod],#activity-status,#activity-count,#activity-summary dt,#activity-summary dd,#activity-list a,#activity-list span,#activity-list time,#activity-load,#roadmap h2,#roadmap p,#roadmap-list h3,#roadmap-list span')};
    const text = [...document.querySelectorAll(selector)].filter(visible).map(e=>{const s=getComputedStyle(e),size=parseFloat(s.fontSize),weight=parseFloat(s.fontWeight)||400;const bg=background(e);return {element:e.id||e.className||e.tagName,kind:'text',ratio:ratio(composite(rgb(s.color),bg),bg),minimum:size>=24||(size>=18.6667&&weight>=700)?3:4.5};});
    if(!${inDialog}){const input=document.getElementById('search'),s=getComputedStyle(input,'::placeholder'),bg=background(input);text.push({element:'search placeholder',kind:'text',ratio:ratio(composite(rgb(s.color),bg),bg),minimum:4.5});}
    const controls=[...document.querySelectorAll(${JSON.stringify(inDialog ? '#project-dialog button,#project-dialog .secondary' : 'button,input,select,.secondary')})].filter(visible).map(e=>{const s=getComputedStyle(e);const border=rgb(s.borderTopColor);return {element:e.id||e.className,kind:'control border',ratio:Math.min(ratio(border,background(e)),ratio(border,background(e.parentElement))),minimum:3};});
    const focus=[...document.querySelectorAll('a:focus-visible,button:focus-visible,input:focus-visible,select:focus-visible,summary:focus-visible')].filter(visible).map(e=>{const s=getComputedStyle(e);return {element:e.id||e.className,kind:'focus indicator',ratio:s.outlineStyle==='none'||parseFloat(s.outlineWidth)<2?0:ratio(rgb(s.outlineColor),background(e.parentElement)),minimum:3};});
    return [...text,...controls,...focus];
  })()`);
  for (const sample of results) {
    assert.ok(sample.ratio >= sample.minimum, `${label}: ${sample.element} ${sample.kind} contrast ${sample.ratio.toFixed(2)} < ${sample.minimum}:1`);
    const group = sample.kind === 'control border' ? 'controlBorder' : sample.kind === 'focus indicator' ? 'focusIndicator' : sample.minimum === 3 ? 'largeText' : 'normalText';
    contrast[group].samples++;
    contrast[group].minimum = Math.min(contrast[group].minimum, sample.ratio);
  }
  return results.length;
}

async function auditLabels(label) {
  const issues = await evaluate(`(() => {
    const issues=[];
    if(!document.documentElement.lang)issues.push('Document language missing');
    if(document.querySelectorAll('main').length!==1)issues.push('One main landmark required');
    if(document.querySelectorAll('h1').length!==1)issues.push('One primary heading required');
    for(const e of document.querySelectorAll('button,input:not([type=hidden]),select')) {
      if(e.closest('[hidden]')||!e.getClientRects().length)continue;
      const label=e.getAttribute('aria-label')||e.textContent.trim()||[...e.labels??[]].map(x=>x.textContent).join('').trim();
      if(!label)issues.push('Unnamed control '+(e.id||e.tagName));
      const bounds=e.getBoundingClientRect();
      if(bounds.width<24||bounds.height<24)issues.push('Control target under 24px '+(e.id||e.tagName));
    }
    for(const img of document.querySelectorAll('img'))if(!img.hasAttribute('alt'))issues.push('Image missing alt');
    for(const a of document.querySelectorAll('a[target=_blank]'))if(!a.relList.contains('noopener')||!a.relList.contains('noreferrer'))issues.push('External link lacks isolation');
    for(const a of document.querySelectorAll('a[href]'))if(/^javascript:|^data:/i.test(a.getAttribute('href')))issues.push('Executable link');
    return issues;
  })()`);
  assert.deepEqual(issues, [], `${label}: semantic labels and links`);
}

async function assertActivityReady(lang, label) {
  await waitUntil(() => evaluate("!document.getElementById('activity-content').hidden && document.querySelectorAll('#activity-list li').length===3"), `${label}: public activity ready`);
  assert.ok(await evaluate(`document.getElementById('activity-status').textContent.includes(${JSON.stringify(locales[lang].activity_ready)})`), `${label}: activity status translated`);
  assert.equal(await evaluate("document.getElementById('activity-count').textContent"), `${locales[lang].activityEvents}: 3`, `${label}: only matching public events count`);
  const summary = await evaluate("Object.fromEntries([...document.querySelectorAll('#activity-summary > div')].map(item=>[item.querySelector('dt').textContent,item.querySelector('dd').textContent]))");
  assert.equal(summary[locales[lang].activity_pushes], '2', `${label}: push event count`);
  assert.equal(summary[locales[lang].activity_issues], '1', `${label}: issue event count`);
  assert.equal(Object.values(summary).reduce((sum, value) => sum + Number(value), 0), 3, `${label}: category counts total observed matches`);
  assert.deepEqual(await evaluate("[...document.querySelectorAll('#activity-list a')].map(a=>a.textContent.split('/').at(-1)).sort()"), ['Nexus-Alpha', 'Nexus-Alpha', 'Nexus-Beta'], `${label}: private, foreign and uncatalogued events excluded`);
  assert.ok(await evaluate("[...document.querySelectorAll('#activity-list time')].every(time=>Number.isFinite(Date.parse(time.dateTime)))"), `${label}: valid event dates exposed semantically`);
  assert.equal(await evaluate("document.getElementById('activity-empty').hidden"), true, `${label}: populated activity has no empty message`);
}

const server = createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    if (pathname === '/data/github.json' && unavailableSnapshot) { response.writeHead(503).end(); return; }
    if (pathname === '/data/github.json' && serveFixture) {
      response.writeHead(200, {'Content-Type': mime['.json'], 'Cache-Control': 'no-store'}).end(JSON.stringify(snapshot));
      return;
    }
    const target = resolve(siteRoot, `.${pathname === '/' ? '/index.html' : pathname}`);
    if (!target.startsWith(resolve(siteRoot) + sep) || !mime[extname(target)]) {
      response.writeHead(404).end();
      return;
    }
    const body = await readFile(target);
    const result = pathname === '/data/github.json' && forceStaleSnapshot ? JSON.stringify({...JSON.parse(body), fetchedAt: '2000-01-01T00:00:00Z'}) : body;
    response.writeHead(200, {'Content-Type': mime[extname(target)], 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'}).end(result);
  } catch { response.writeHead(404).end(); }
});

try {
  const executable = await browserPath();
  profile = await mkdtemp(join(tmpdir(), 'nexus-browser-'));
  await new Promise(resolveListen => server.listen(0, '127.0.0.1', resolveListen));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const flags = ['--headless=new', '--disable-gpu', '--disable-background-networking', '--disable-component-update', '--disable-default-apps', '--disable-extensions', '--disable-sync', '--no-first-run', '--no-default-browser-check', '--remote-debugging-address=127.0.0.1', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'];
  if (process.env.NEXUS_BROWSER_NO_SANDBOX === '1') flags.unshift('--no-sandbox');
  browser = spawn(executable, flags, {stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true});
  let launchError;
  browser.once('error', error => { launchError = error; });
  browser.stderr.on('data', chunk => { stderr = (stderr + chunk).slice(-4000); });
  let debugPort;
  await waitUntil(async () => {
    if (launchError) throw launchError;
    if (browser.exitCode !== null) throw Error(`Browser exited ${browser.exitCode}: ${stderr}`);
    try { debugPort = Number((await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0]); return debugPort > 0; } catch { return false; }
  }, 'browser debugging endpoint', 15000);
  const targets = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json();
  const page = targets.find(target => target.type === 'page');
  assert.ok(page?.webSocketDebuggerUrl, 'Chrome exposed a page target');
  cdp = await CDP.open(page.webSocketDebuggerUrl);
  cdp.on('Runtime.exceptionThrown', event => exceptions.push(event.exceptionDetails.exception?.description ?? event.exceptionDetails.text));
  cdp.on('Runtime.consoleAPICalled', event => { if (['error', 'assert'].includes(event.type)) consoleErrors.push(event.args.map(argument => argument.value ?? argument.description).join(' ')); });
  cdp.on('Network.loadingFailed', event => { if (event.canceled) canceledRequests.push(event); });
  cdp.on('Fetch.requestPaused', async ({requestId, request}) => {
    externalRequests.push(request.url);
    if (request.method === 'OPTIONS') {
      await cdp.send('Fetch.fulfillRequest', {requestId, responseCode: 204, responseHeaders: [{name: 'Access-Control-Allow-Origin', value: '*'}, {name: 'Access-Control-Allow-Methods', value: 'GET, OPTIONS'}, {name: 'Access-Control-Allow-Headers', value: 'accept, x-github-api-version'}]});
      return;
    }
    const url = new URL(request.url);
    let status = 403;
    let body = {message: 'External network intentionally unavailable in browser smoke test'};
    if (url.origin === 'https://api.github.com' && /^\/repos\/TheDEvorger\/Nexus-(Alpha|Beta|Zeta)$/i.test(url.pathname)) {
      const name = url.pathname.split('/').at(-1);
      status = 200;
      body = {name, private: false, owner: {login: 'TheDEvorger'}, default_branch: 'main', html_url: `https://github.com/TheDEvorger/${name}`, description: 'Browser fixture metadata', language: 'C#', stargazers_count: 2, forks_count: 1, updated_at: '2025-01-01T00:00:00Z', archived: false, fork: false};
    } else if (url.origin === 'https://api.github.com' && /^\/repos\/TheDEvorger\/Nexus-(Alpha|Beta|Zeta)\/readme$/i.test(url.pathname)) {
      const name = url.pathname.split('/')[3];
      status = 200;
      body = {type: 'file', name: 'README.md', path: 'README.md', encoding: 'base64', content: Buffer.from(hostileReadme).toString('base64'), size: Buffer.byteLength(hostileReadme), html_url: `https://github.com/TheDEvorger/${name}/blob/main/README.md`};
      if (readmeMode === 'missing') { status = 404; body = {message: 'README fixture absent'}; }
      if (readmeMode === 'error') { status = 403; body = {message: 'README fixture rate limited'}; }
      if (readmeMode === 'slow') { heldReadmes.push({requestId, body}); return; }
    } else if (url.origin === 'https://api.github.com' && /^\/repos\/TheDEvorger\/Nexus-(Alpha|Beta|Zeta)\/releases$/i.test(url.pathname)) {
      status = 200;
      body = [];
      if (releaseMode === 'error') { status = 403; body = {message: 'Release fixture rate limited'}; }
      if (releaseMode === 'catalogue') {
        const repo = url.pathname.split('/')[3];
        body = [
          {id: 101, name: 'Fixture stable <img src=x onerror="window.__nexusHostile=true">', tag_name: 'v1.0.0', html_url: `https://github.com/TheDEvorger/${repo}/releases/tag/v1.0.0`, draft: false, prerelease: false, published_at: '2025-01-01T00:00:00Z', assets: [{id: 201, name: 'nexus-fixture.zip', size: 1024, download_count: 0, state: 'uploaded', browser_download_url: `https://github.com/TheDEvorger/${repo}/releases/download/v1.0.0/nexus-fixture.zip`}]},
          {id: 102, name: 'Fixture beta', tag_name: 'v2.0.0-beta', html_url: `https://github.com/TheDEvorger/${repo}/releases/tag/v2.0.0-beta`, draft: false, prerelease: true, published_at: '2025-01-02T00:00:00Z', assets: []},
        ];
      }
    } else if (url.origin === 'https://api.github.com' && url.pathname.toLowerCase() === '/users/thedevorger/events/public') {
      assert.ok(!Object.keys(request.headers).some(header => header.toLowerCase() === 'authorization'), 'Browser activity requests never contain authorization');
      status = activityMode === 'error' ? 403 : 200;
      const event = (id, type, repo, extra = {}) => ({id, type, actor: {login: 'TheDEvorger'}, repo: {name: repo}, public: true, created_at: new Date(Date.now() - 3600000).toISOString(), ...extra});
      body = activityMode === 'error' ? {message: 'Activity fixture rate limited'} : activityMode === 'empty' ? [] : [
        event('9001', 'PushEvent', 'TheDEvorger/Nexus-Alpha'),
        event('9002', 'PushEvent', 'TheDEvorger/Nexus-Beta'),
        event('9003', 'IssuesEvent', 'TheDEvorger/Nexus-Alpha'),
        event('9004', 'PushEvent', 'TheDEvorger/Nexus-Alpha', {public: false}),
        event('9005', 'PushEvent', 'TheDEvorger/Nexus-Alpha', {actor: {login: 'other'}}),
        event('9006', 'PushEvent', 'other/Nexus-Alpha'),
        event('9007', 'PushEvent', 'TheDEvorger/Unknown-Not-In-Catalogue'),
      ];
    }
    await cdp.send('Fetch.fulfillRequest', {requestId, responseCode: status, responseHeaders: [{name: 'Content-Type', value: 'application/json'}, {name: 'Access-Control-Allow-Origin', value: '*'}], body: Buffer.from(JSON.stringify(body)).toString('base64')});
  });
  await cdp.send('Runtime.enable');
  await cdp.send('Page.enable');
  await cdp.send('Network.enable');
  await cdp.send('Page.bringToFront');
  await cdp.send('Emulation.setFocusEmulationEnabled', {enabled: true});
  await cdp.send('Fetch.enable', {patterns: [{urlPattern: 'https://*', requestStage: 'Request'}, {urlPattern: 'http://api.github.com/*', requestStage: 'Request'}]});
  await navigate(origin);

  for (const width of [360, 1280]) {
    await cdp.send('Emulation.setDeviceMetricsOverride', {width, height: 900, deviceScaleFactor: 1, mobile: false});
    for (const lang of ['en', 'tr', 'de']) {
      for (const theme of ['obsidian', 'parchment']) {
        const label = `${width}px ${lang} ${theme}`;
        const activityBeforeLoad = externalRequests.filter(url => new URL(url).pathname.toLowerCase().endsWith('/events/public')).length;
        await evaluate(`localStorage.setItem('nexus-lang',${JSON.stringify(lang)}); localStorage.setItem('nexus-theme',${JSON.stringify(theme)});`);
        await navigate(`${origin}/?smoke=${width}-${lang}-${theme}`);
        assert.deepEqual(await evaluate('({lang:document.documentElement.lang,theme:document.documentElement.dataset.theme})'), {lang, theme}, `${label}: settings applied`);
        assert.equal(await evaluate("document.querySelector('[data-i=projectTitle]').textContent"), locales[lang].projectTitle, `${label}: translated heading`);
        assert.equal(await evaluate("document.getElementById('repo-list').querySelectorAll('img,script,iframe').length"), 0, `${label}: description is plain text`);
        await assertNoOverflow(label);
        await auditLabels(label);
        await auditContrast(label);
        assert.equal(await evaluate("document.querySelector('#roadmap [data-i=roadmapTitle]').textContent"), locales[lang].roadmapTitle, `${label}: roadmap heading translated`);
        assert.equal(await evaluate("document.querySelector('#roadmap [data-i=roadmapMethod]').textContent"), locales[lang].roadmapMethod, `${label}: roadmap scope translated`);
        assert.deepEqual(await evaluate("[...document.querySelectorAll('#roadmap-list > li')].map(item=>item.dataset.status)"), ['available', 'content', 'planned', 'planned', 'assets'], `${label}: five real roadmap milestones with disclosed status`);
        const roadmapStatuses = await evaluate("[...document.querySelectorAll('#roadmap-list > li')].map(item=>({status:item.dataset.status,text:item.querySelector('.roadmap-status').textContent}))");
        for (const item of roadmapStatuses) assert.equal(item.text, locales[lang]['roadmap_' + item.status], `${label}: ${item.status} roadmap status translated`);
        assert.equal(await evaluate("getComputedStyle(document.getElementById('roadmap-list')).gridTemplateColumns.trim().split(/\\s+/).length"), width === 360 ? 1 : 3, `${label}: roadmap follows responsive design grid`);
        assert.equal(await evaluate("document.querySelectorAll('#roadmap-list button,#roadmap-list a,#roadmap-list time,#roadmap-list [datetime]').length"), 0, `${label}: roadmap has no inert actions or invented dated milestones`);
        assert.ok(await evaluate("[...document.querySelectorAll('#roadmap-list .roadmap-status')].every(status=>status.textContent.trim().length>0)"), `${label}: roadmap statuses are readable`);
        assert.equal(await evaluate("document.querySelector('[data-i=activityTitle]').textContent"), {en: 'Public activity', tr: 'Açık etkinlikler', de: 'Öffentliche Aktivität'}[lang], `${label}: activity title Unicode preserved`);
        assert.equal(await evaluate("document.querySelector('[data-i=activityMethod]').textContent"), locales[lang].activityMethod, `${label}: activity limitations translated`);
        assert.equal(await evaluate("document.getElementById('activity-content').hidden"), true, `${label}: no activity counts before requesting data`);
        assert.equal(await evaluate("document.getElementById('activity-status').textContent"), locales[lang].activity_idle, `${label}: activity idle status`);
        assert.equal(externalRequests.filter(url => new URL(url).pathname.toLowerCase().endsWith('/events/public')).length, activityBeforeLoad, `${label}: activity is loaded on request`);
        await evaluate("document.getElementById('activity-load').focus()");
        await key('Enter', 'Enter', 13);
        await assertActivityReady(lang, label);
        assert.ok(externalRequests.filter(url => new URL(url).pathname.toLowerCase().endsWith('/events/public')).length > activityBeforeLoad, `${label}: activity button sends request`);
        await auditContrast(`${label} public activity`);
        await auditLabels(`${label} public activity`);
        await assertNoOverflow(`${label} public activity`);
        if ((width === 360 && lang === 'tr' && theme === 'obsidian') || (width === 1280 && lang === 'en' && theme === 'parchment')) {
          await evaluate('document.activeElement.blur()');
          await screenshot(`${width}-${lang}-${theme}-activity`);
        }
        assert.equal(await evaluate("document.querySelector('[data-i=atlasMethod]').textContent"), locales[lang].atlasMethod, `${label}: atlas methodology translated`);
        assert.deepEqual(await evaluate("[...document.querySelectorAll('#atlas-rows tr')].map(row=>[row.querySelector('th').textContent,row.querySelector('td').textContent])"), [['JavaScript', '2'], ['C#', '1']], `${label}: atlas counts reflect snapshot`);
        assert.equal(await evaluate("document.getElementById('atlas-partial').hidden"), true, `${label}: complete catalogue does not claim partial`);
        await evaluate("[...document.querySelectorAll('#atlas-rows button')].find(button=>button.textContent==='C#').focus()");
        await key('Enter', 'Enter', 13);
        assert.deepEqual(await repoNames(), ['Nexus-Alpha'], `${label}: atlas keyboard shortcut filters projects`);
        assert.equal(await evaluate("document.getElementById('language').value"), 'C#', `${label}: atlas sets language filter`);
        await setValue('language', '');

        await setValue('search', 'no-such-fixture-repository', 'input');
        assert.deepEqual(await repoNames(), [], `${label}: empty search`);
        assert.equal(await evaluate("document.getElementById('empty').hidden"), false, `${label}: visible empty state`);
        await setValue('search', 'alpha', 'input');
        assert.deepEqual(await repoNames(), ['Nexus-Alpha'], `${label}: matching search`);
        await setValue('search', '', 'input');
        await setValue('language', 'C#');
        assert.deepEqual(await repoNames(), ['Nexus-Alpha'], `${label}: language filter`);
        await setValue('language', '');
        await setValue('sort', 'name');
        assert.deepEqual(await repoNames(), ['Nexus-Alpha', 'Nexus-Beta', 'Nexus-Zeta'], `${label}: alphabetical order`);
        await setValue('sort', 'stars');
        assert.deepEqual(await repoNames(), ['Nexus-Beta', 'Nexus-Alpha', 'Nexus-Zeta'], `${label}: star order`);

        await evaluate("document.getElementById('theme').focus()");
        await key('Enter', 'Enter', 13);
        const toggled = theme === 'obsidian' ? 'parchment' : 'obsidian';
        assert.equal(await evaluate('document.documentElement.dataset.theme'), toggled, `${label}: keyboard activates theme`);
        assert.equal(await evaluate("localStorage.getItem('nexus-theme')"), toggled, `${label}: theme stored`);
        const otherLang = lang === 'de' ? 'en' : 'de';
        await setValue('lang', otherLang);
        assert.equal(await evaluate("localStorage.getItem('nexus-lang')"), otherLang, `${label}: locale stored`);
        await navigate(`${origin}/?persist=${width}-${lang}-${theme}`);
        assert.deepEqual(await evaluate('({lang:document.documentElement.lang,theme:document.documentElement.dataset.theme})'), {lang: otherLang, theme: toggled}, `${label}: settings survive reload`);
        await setValue('lang', lang);
        await evaluate("document.getElementById('theme').focus()");
        await key('Enter', 'Enter', 13);

        await evaluate('document.activeElement.blur()');
        await navigate(`${origin}/?keyboard=${width}-${lang}-${theme}`);
        await key('Tab', 'Tab', 9);
        assert.equal(await evaluate("document.activeElement.matches('a.skip')"), true, `${label}: skip link first in tab order`);
        assert.ok(await evaluate("document.activeElement.getBoundingClientRect().width>1"), `${label}: focused skip link visible`);
        await key('Enter', 'Enter', 13);
        assert.equal(await evaluate("document.activeElement.id"), 'main', `${label}: skip link moves focus to main`);
        await evaluate('document.activeElement.blur()');
        await screenshot(`${width}-${lang}-${theme}`);

        const hasDetails = await evaluate("Boolean(document.querySelector('[data-project]'))");
        const releasesBeforeOpen = externalRequests.filter(url => new URL(url).pathname.endsWith('/releases')).length;
        assert.equal(hasDetails, true, `${label}: project details controls exist`);
        if (hasDetails) {
          await evaluate("document.querySelector('[data-project=\"Nexus-Alpha\"]').focus()");
          await key('Enter', 'Enter', 13);
          await waitUntil(() => evaluate("document.getElementById('project-dialog')?.open && document.getElementById('project-readme')?.textContent.includes('Hostile README fixture')"), `${label}: README loaded`);
          assert.equal(await evaluate('window.__nexusHostile===undefined'), true, `${label}: hostile Markdown never executes`);
          assert.equal(await evaluate("document.querySelectorAll('#project-readme script,#project-readme iframe,#project-readme object,#project-readme embed,#project-readme [onerror],#project-readme [onload],#project-readme a[href^=\"javascript:\"]').length"), 0, `${label}: hostile DOM absent`);
          assert.ok(await evaluate("document.getElementById('project-readme').textContent.includes('Türkçe · Deutsch · English')"), `${label}: UTF-8 README preserved`);
          assert.equal(await evaluate("document.getElementById('project-dialog').getAttribute('aria-labelledby')"), 'project-name', `${label}: dialog has accessible name`);
          assert.equal(await evaluate("document.querySelectorAll('#project-meta dt').length"), 6, `${label}: six metadata labels`);
          assert.equal(externalRequests.filter(url => new URL(url).pathname.endsWith('/releases')).length, releasesBeforeOpen, `${label}: release API is loaded only on request`);
          await evaluate("document.querySelector('#release-catalogue summary').focus()");
          await key('Enter', 'Enter', 13);
          await waitUntil(() => evaluate("document.getElementById('release-empty').hidden===false"), `${label}: explicit empty release catalogue`);
          assert.equal(await evaluate("document.getElementById('release-list').children.length"), 0, `${label}: no fabricated releases`);
          assert.ok(await evaluate(`document.getElementById('release-status').textContent.includes(${JSON.stringify(locales[lang].release_ready)})`), `${label}: release status translated`);
          assert.equal(await evaluate("document.getElementById('release-search-label').hidden"), false, `${label}: release search has a visible label`);
          assert.equal(await evaluate("document.getElementById('release-search-label').textContent"), locales[lang].searchReleases, `${label}: visible release search label is translated`);
          await auditContrast(`${label} dialog`, true);
          await auditLabels(`${label} dialog`);
          await assertNoOverflow(`${label} project dialog`);
          for (let tab = 0; tab < 12; tab++) {
            await key('Tab', 'Tab', 9, tab < 6 ? 0 : 8);
            assert.ok(await evaluate("document.getElementById('project-dialog').contains(document.activeElement)"), `${label}: dialog traps ${tab < 6 ? 'Tab' : 'Shift+Tab'} focus at step ${tab + 1}; active=${await evaluate("document.activeElement.id||document.activeElement.tagName")}`);
          }
          await screenshot(`${width}-${lang}-${theme}-dialog`);
          await key('Escape', 'Escape', 27);
          await waitUntil(() => evaluate("document.activeElement.dataset.project==='Nexus-Alpha'"), `${label}: focus restored`);
          assert.equal(await evaluate("document.getElementById('project-dialog').open"), false, `${label}: Escape closes dialog`);
          assert.equal(await evaluate("document.activeElement.dataset.project"), 'Nexus-Alpha', `${label}: focus returns to opener`);
        }
        checks.push(`${label}: catalogue, roadmap, public activity, search/filter/sort, persistence, keyboard, overflow, sampled contrast, safe README and dialog`);
        console.log(`PASS ${checks.at(-1)}`);
      }
    }
  }

  await evaluate("localStorage.setItem('nexus-lang','en');localStorage.setItem('nexus-theme','obsidian')");
  await navigate(`${origin}/?activity-states=1`);
  activityMode = 'empty';
  await evaluate("document.getElementById('activity-load').focus()");
  await key('Enter', 'Enter', 13);
  await waitUntil(() => evaluate("!document.getElementById('activity-empty').hidden"), 'activity empty response');
  assert.equal(await evaluate("document.querySelectorAll('#activity-list li').length"), 0, 'Empty activity has no invented events');
  assert.equal(await evaluate("document.getElementById('activity-count').textContent"), `${locales.en.activityEvents}: 0`, 'Empty successful window has observed zero matches');
  checks.push('public activity empty response discloses no matching events in the retrieved window');
  activityMode = 'error';
  await evaluate("document.getElementById('activity-load').focus()");
  await key('Enter', 'Enter', 13);
  await waitUntil(() => evaluate(`document.getElementById('activity-status').textContent===${JSON.stringify(locales.en.activity_error)}`), 'activity HTTP 403 state');
  assert.equal(await evaluate("document.getElementById('activity-content').hidden"), true, 'Failed activity does not expose inferred counts');
  assert.equal(await evaluate("document.getElementById('activity-load').textContent"), locales.en.retry, 'Activity failure offers retry');
  activityMode = 'populated';
  await evaluate("document.getElementById('activity-load').focus()");
  await key('Enter', 'Enter', 13);
  await assertActivityReady('en', 'activity retry');
  checks.push('public activity HTTP 403 keeps counts hidden and keyboard retry recovers');

  await evaluate("localStorage.setItem('nexus-lang','en');localStorage.setItem('nexus-theme','obsidian')");
  await navigate(`${origin}/?release-states=1`);
  releaseMode = 'catalogue';
  await evaluate("document.querySelector('[data-project=\"Nexus-Alpha\"]').click()");
  await waitUntil(() => evaluate("document.getElementById('project-readme').textContent.includes('Hostile README fixture')"), 'release test README loaded');
  await evaluate("document.querySelector('#release-catalogue summary').focus()");
  await key('Enter', 'Enter', 13);
  await waitUntil(() => evaluate("document.querySelectorAll('#release-list article').length===2"), 'release catalogue rendered');
  assert.equal(await evaluate("document.querySelectorAll('#release-list script,#release-list img,#release-list iframe').length"), 0, 'Release names render as safe text');
  assert.equal(await evaluate("document.querySelector('#release-list a[href*=\"/download/\"]').href"), 'https://github.com/TheDEvorger/Nexus-Alpha/releases/download/v1.0.0/nexus-fixture.zip', 'Download link uses validated owner/repository URL');
  await setValue('release-search', 'beta', 'input');
  assert.equal(await evaluate("document.querySelectorAll('#release-list article').length"), 1, 'Release search matches prerelease');
  assert.ok(await evaluate(`document.getElementById('release-list').textContent.includes(${JSON.stringify(locales.en.prerelease)})`), 'Prerelease is labeled');
  assert.ok(await evaluate(`document.getElementById('release-list').textContent.includes(${JSON.stringify(locales.en.noAssets)})`), 'Release without binaries explains source fallback');
  await setValue('release-search', 'nexus-fixture.zip', 'input');
  assert.equal(await evaluate("document.querySelectorAll('#release-list article').length"), 1, 'Release search matches filenames');
  await setValue('release-search', 'no-matching-release', 'input');
  assert.equal(await evaluate("document.getElementById('release-empty').hidden"), false, 'Unmatched release search has an empty state');
  await setValue('release-search', '', 'input');
  await auditContrast('release catalogue dialog', true);
  await assertNoOverflow('release catalogue dialog');
  assert.ok(!externalRequests.some(url => new URL(url).pathname.includes('/releases/download/')), 'Binary assets are never requested automatically');
  releaseMode = 'error';
  await evaluate("document.getElementById('release-retry').focus()");
  await key('Enter', 'Enter', 13);
  await waitUntil(() => evaluate(`document.getElementById('release-status').textContent.includes(${JSON.stringify(locales.en.release_error)})`), 'release refresh error');
  releaseMode = 'catalogue';
  await evaluate("document.getElementById('release-retry').focus()");
  await key('Enter', 'Enter', 13);
  await waitUntil(() => evaluate("document.querySelectorAll('#release-list article').length===2"), 'release retry recovery');
  await key('Escape', 'Escape', 27);
  await waitUntil(() => evaluate("document.activeElement.dataset.project==='Nexus-Alpha'"), 'release dialog closes');
  releaseMode = 'empty';
  checks.push('release catalogue: safe assets, prerelease tags, filename search, empty state, retry, no automatic downloads');

  await evaluate("localStorage.setItem('nexus-lang','en');localStorage.setItem('nexus-theme','obsidian')");
  await navigate(`${origin}/?readme-states=1`);
  readmeMode = 'missing';
  await evaluate("document.querySelector('[data-project=\"Nexus-Beta\"]').click()");
  await waitUntil(() => evaluate(`document.getElementById('project-status').textContent===${JSON.stringify(locales.en.readme_missing)}`), 'README missing state');
  assert.equal(await evaluate("document.getElementById('project-retry').hidden"), true, 'Absent README does not pretend to be a retryable error');
  assert.equal(await evaluate("document.getElementById('readme-source').hidden"), true, 'Absent README has no source link');
  await key('Escape', 'Escape', 27);
  await waitUntil(() => evaluate("document.activeElement.dataset.project==='Nexus-Beta'"), 'missing dialog closed and focus restored');
  checks.push('missing README is explicit and has no invented content');

  readmeMode = 'error';
  await evaluate("document.querySelector('[data-project=\"Nexus-Zeta\"]').click()");
  await waitUntil(() => evaluate(`document.getElementById('project-status').textContent===${JSON.stringify(locales.en.readme_error)}`), 'README error state');
  assert.equal(await evaluate("document.getElementById('project-retry').hidden"), false, 'API error offers retry');
  readmeMode = 'ready';
  await evaluate("document.getElementById('project-retry').focus()");
  await key('Enter', 'Enter', 13);
  await waitUntil(() => evaluate("document.getElementById('project-readme').textContent.includes('Hostile README fixture')"), 'README retry succeeds');
  await key('Escape', 'Escape', 27);
  await waitUntil(() => evaluate("document.activeElement.dataset.project==='Nexus-Zeta'"), 'retry dialog closed and focus restored');
  checks.push('README HTTP 403 reports error and keyboard retry recovers');

  readmeMode = 'slow';
  const canceledBefore = canceledRequests.length;
  await evaluate("document.querySelector('[data-project=\"Nexus-Alpha\"]').click()");
  await waitUntil(() => heldReadmes.length > 0, 'pending slow README');
  assert.equal(await evaluate("document.getElementById('project-readme').getAttribute('aria-busy')"), 'true', 'README loading exposes busy state');
  await key('Escape', 'Escape', 27);
  await waitUntil(() => evaluate("document.activeElement.dataset.project==='Nexus-Alpha'"), 'cancel restores focus');
  await waitUntil(() => canceledRequests.length > canceledBefore, 'closing dialog aborts network request');
  readmeMode = 'ready';
  await evaluate("document.querySelector('[data-project=\"Nexus-Beta\"]').click()");
  await waitUntil(() => evaluate(`document.getElementById('project-status').textContent===${JSON.stringify(locales.en.readme_missing)}`), 'cached missing README after cancellation');
  for (const held of heldReadmes.splice(0)) {
    try { await cdp.send('Fetch.fulfillRequest', {requestId: held.requestId, responseCode: 200, responseHeaders: [{name: 'Content-Type', value: 'application/json'}, {name: 'Access-Control-Allow-Origin', value: '*'}], body: Buffer.from(JSON.stringify(held.body)).toString('base64')}); }
    catch (error) { if (!/Invalid InterceptionId|Invalid interceptionId/i.test(error.message)) throw error; }
  }
  assert.equal(await evaluate("document.getElementById('project-name').textContent"), 'Nexus-Beta', 'Canceled response cannot replace newer project');
  assert.equal(await evaluate("document.getElementById('project-readme').textContent"), '', 'Canceled README cannot leak into newer project');
  await key('Escape', 'Escape', 27);
  checks.push('dialog close aborts pending README and prevents stale response replacement');

  serveFixture = false;
  forceStaleSnapshot = true;
  const remoteBeforeFallback = externalRequests.length;
  await navigate(`${origin}/?offline-snapshot=1`);
  const actualSnapshot = JSON.parse(await readFile(new URL('../site/data/github.json', import.meta.url), 'utf8'));
  await waitUntil(() => evaluate(`document.querySelectorAll('#repo-list h3').length===${actualSnapshot.repos.length}`), 'actual local snapshot');
  await waitUntil(() => externalRequests.length > remoteBeforeFallback, 'stale snapshot attempts remote refresh');
  assert.deepEqual((await repoNames()).sort(), actualSnapshot.repos.map(repo => repo.name).sort(), 'Network failure retains actual local snapshot');
  assert.equal(await evaluate("document.getElementById('sync-status').textContent"), locales[await evaluate('document.documentElement.lang')][actualSnapshot.kind], 'Fallback source label remains honest');
  checks.push('actual local snapshot retained with remote network unavailable');
  unavailableSnapshot = true;
  await navigate(`${origin}/?all-data-unavailable=1`, false);
  await waitUntil(() => evaluate(`document.getElementById('sync-status').textContent===${JSON.stringify(locales.en.unavailable)}`), 'snapshot and remote error state');
  assert.equal(await evaluate("document.getElementById('repo-list').children.length"), 0, 'No fabricated repositories when both sources fail');
  checks.push('snapshot and remote failure show unavailable state with no fabricated data');
  assert.deepEqual(exceptions, [], 'No unhandled browser exceptions');
  assert.deepEqual(consoleErrors, [], 'No JavaScript console errors');
  assert.deepEqual(protocolErrors, [], 'No browser harness protocol errors');
  console.log(`PASS ${checks.at(-1)}`);
  const report = {browser: executable, node: process.version, scenarios: checks, scenarioCount: checks.length, browserExceptions: exceptions, javascriptConsoleErrors: consoleErrors, contrast, scope: 'Sampled computed text, placeholder, control-border and focus-indicator contrast; keyboard and semantic smoke checks. This is not a complete WCAG conformance assessment.'};
  if (process.env.NEXUS_SCREENSHOT_DIR) await writeFile(join(resolve(process.env.NEXUS_SCREENSHOT_DIR), 'browser-report.json'), JSON.stringify(report, null, 2) + '\n');
  console.log('Contrast samples:', JSON.stringify(contrast));
  console.log(`Browser smoke: ${checks.length} scenarios passed; 0 browser exceptions; 0 JavaScript console errors. Browser: ${executable}`);
} catch (error) {
  console.error(`Browser smoke FAILED: ${error.stack ?? error}`);
  if (exceptions.length) console.error('Browser exceptions:', exceptions);
  if (cdp) {
    try { console.error('Browser state:', await evaluate("({url:location.href,status:document.getElementById('project-status')?.textContent,source:document.getElementById('sync-status')?.textContent,activity:document.getElementById('activity-status')?.textContent})")); } catch {}
  }
  if (externalRequests.length) console.error('Last intercepted requests:', externalRequests.slice(-8));
  try { await screenshot('failure'); } catch {}
  process.exitCode = 1;
} finally {
  cdp?.close();
  if (browser && browser.exitCode === null) {
    const closed = new Promise(resolveClose => browser.once('close', resolveClose));
    browser.kill();
    await Promise.race([closed, delay(3000)]);
  }
  await new Promise(resolveClose => server.close(resolveClose));
  if (profile) {
    const target = resolve(profile);
    const temporaryRoot = resolve(tmpdir()) + sep;
    assert.ok(target.startsWith(temporaryRoot) && target.split(sep).at(-1).startsWith('nexus-browser-'), 'Temporary profile cleanup stays in its own directory');
    await rm(target, {recursive: true, force: true, maxRetries: 10, retryDelay: 100});
  }
}
