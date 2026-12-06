import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {access, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve, sep} from 'node:path';

const assets = new URL('../site/assets/', import.meta.url);
const svgTarget = new URL('share-card.svg', assets);
const pngTarget = new URL('share-card.png', assets);
const originalArt = (await readFile(new URL('astrolabe.svg', assets), 'utf8')).trim();
assert.ok(originalArt.startsWith('<svg ') && originalArt.endsWith('</svg>'), 'Original astrolabe SVG is available');
const art = originalArt.replace('<svg ', '<svg x="735" y="80" width="410" height="410" ');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630" role="img" aria-labelledby="title description">
  <title id="title">Ałek’ryŧhæ Nexus · TheDEvorger</title>
  <desc id="description">Engineering, software and creative systems. Existing provisional astrolabe artwork; no canonical glyphs.</desc>
  <rect width="1200" height="630" fill="#0c1017"/>
  <rect x="24" y="24" width="1152" height="582" rx="12" fill="#101620" stroke="#303641"/>
  <path d="M48 104V48h56M1096 48h56v56M48 526v56h56M1096 582h56v-56" fill="none" stroke="#d4bd88" stroke-width="2" opacity=".7"/>
  <text x="80" y="112" fill="#d4bd88" font-family="Arial,sans-serif" font-size="13" letter-spacing="4">THE ENGINEERING ARCHIVE</text>
  <g font-family="Georgia,'Times New Roman',serif" font-size="80">
    <text x="76" y="250" fill="#eee9df">Ałek’ryŧhæ</text>
    <text x="80" y="340" fill="#d4bd88">Nexus</text>
  </g>
  <path d="M80 385h570" stroke="#303641"/>
  <text x="80" y="442" fill="#eee9df" font-family="Arial,sans-serif" font-size="26">TheDEvorger</text>
  <text x="80" y="490" fill="#aeb7c5" font-family="Arial,sans-serif" font-size="20">Engineering · Software · Creative systems</text>
  ${art}
</svg>
`;
await writeFile(svgTarget, svg, 'utf8');

const candidates = [process.env.NEXUS_BROWSER, process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
let executable;
for (const candidate of candidates) {
  try { await access(candidate); executable = candidate; break; } catch {}
}
if (!executable) throw Error('Chrome/Edge/Chromium required to rasterize the SVG; set NEXUS_BROWSER to its executable path.');

const profile = await mkdtemp(join(tmpdir(), 'nexus-share-card-'));
const screenshot = join(profile, 'share-card.png');
const server = createServer((request, response) => {
  if (request.url !== '/share-card.svg') { response.writeHead(404).end(); return; }
  response.writeHead(200, {'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'}).end(svg);
});
let browser;
try {
  await new Promise(resolveListen => server.listen(0, '127.0.0.1', resolveListen));
  const args = ['--headless=new', '--disable-gpu', '--disable-background-networking', '--disable-extensions', '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--force-device-scale-factor=1', '--window-size=1200,630', `--user-data-dir=${profile}`, `--screenshot=${screenshot}`, `http://127.0.0.1:${server.address().port}/share-card.svg`];
  if (process.env.NEXUS_BROWSER_NO_SANDBOX === '1') args.unshift('--no-sandbox');
  let stderr = '';
  browser = spawn(executable, args, {stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true});
  browser.stderr.on('data', chunk => { stderr = (stderr + chunk).slice(-2000); });
  await new Promise((resolveExit, reject) => {
    const timeout = setTimeout(() => { browser.kill(); reject(Error('Share card rasterization timed out')); }, 20000);
    browser.once('error', error => { clearTimeout(timeout); reject(error); });
    browser.once('close', code => { clearTimeout(timeout); code === 0 ? resolveExit() : reject(Error(`Chrome exited ${code}: ${stderr}`)); });
  });
  const png = await readFile(screenshot);
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', 'PNG signature');
  assert.equal(png.subarray(12, 16).toString('ascii'), 'IHDR', 'PNG image header');
  assert.equal(png.readUInt32BE(16), 1200, 'Share card width');
  assert.equal(png.readUInt32BE(20), 630, 'Share card height');
  await writeFile(pngTarget, png);
  console.log(`Share card: 1200 × 630 PNG, ${png.length} bytes, SHA-256 ${createHash('sha256').update(png).digest('hex')}`);
} finally {
  if (browser?.exitCode === null) browser.kill();
  await new Promise(resolveClose => server.close(resolveClose));
  const target = resolve(profile);
  assert.ok(target.startsWith(resolve(tmpdir()) + sep) && target.split(sep).at(-1).startsWith('nexus-share-card-'), 'Cleanup stays inside its temporary profile');
  await rm(target, {recursive: true, force: true, maxRetries: 10, retryDelay: 100});
}
