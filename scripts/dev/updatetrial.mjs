/**
 * A browser that has played the live game gets the next version, as from GitHub Pages: does a city still open?
 * No other test goes from one real version to the next, and one that would have shut every returning player out got
 * through all of them (docs/DECISIONS.md, "The update trap"). Run it before a pull request is called ready.
 *
 *   BASE_PATH=/CityBloom/ BUILD_ID=trial npx vite build --outDir dist-trial
 *   node scripts/dev/updatetrial.mjs [from] <to> [--engines chromium,webkit]
 *
 * `from` and `to` are folders built with that base; `from` is the live game, fetched, when it is left out.
 * Each engine goes twice: ten minutes after the last visit (GitHub Pages lets a file be kept that long) and at once.
 */
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, extname, join } from 'node:path';
import * as playwright from 'playwright';

/** A Mac draws on its graphics card, a machine without one in software. */
const GPU =
  process.platform === 'darwin'
    ? ['--use-angle=metal', '--ignore-gpu-blocklist']
    : ['--enable-unsafe-swiftshader'];
const LIVE = 'https://pxwom6.github.io/CityBloom/';
const BASE = '/CityBloom/';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml' };

const args = process.argv.slice(2);
const at = args.indexOf('--engines');
const engines = (at < 0 ? 'chromium,webkit' : args.splice(at, 2)[1]).split(',');
const to = args.pop();
if (!to) throw new Error('Name the folder of the new version.');

/** The live game as its service worker lists it, in a folder of its own. */
async function fetchLive() {
  const dir = await mkdtemp(join(tmpdir(), 'citybloom-live-'));
  const get = async (file) => {
    const res = await fetch(LIVE + file);
    if (!res.ok) throw new Error(`${file}: ${res.status}`);
    const bytes = Buffer.from(await res.arrayBuffer());
    await mkdir(dirname(join(dir, file)), { recursive: true });
    await writeFile(join(dir, file), bytes);
    return bytes;
  };
  const sw = (await get('sw.js')).toString();
  const files = JSON.parse(/const FILES = (\[.*?\]);/s.exec(sw)[1]);
  const extras = Object.keys(JSON.parse(/Object\.entries\((\{.*?\})\)/s.exec(sw)[1]));
  const all = [...new Set(['index.html', ...files, ...extras])].filter((f) => f && f !== './');
  for (let i = 0; i < all.length; i += 16) await Promise.all(all.slice(i, i + 16).map(get));
  return dir;
}

let failed = false;

async function trial(engine, from, age) {
  const say = (...a) => console.log(`${engine}, ${age ? 'at once' : 'ten minutes on'}:`, ...a);
  let dir = from;
  const missing = new Set();
  const server = createServer(async (req, res) => {
    const file = decodeURIComponent(new URL(req.url, 'http://x').pathname).slice(BASE.length) || 'index.html';
    const bytes = await readFile(join(dir, file)).catch(() => null);
    if (!bytes) return (missing.add(file), res.writeHead(404).end());
    const etag = `"${createHash('sha1').update(bytes).digest('hex')}"`;
    const headers = { etag, 'cache-control': `max-age=${age}` };
    if (req.headers['if-none-match'] === etag) return res.writeHead(304, headers).end();
    const type = TYPES[extname(file)] ?? 'application/octet-stream';
    return res.writeHead(200, { ...headers, 'content-type': type }).end(bytes);
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  const game = `http://localhost:${server.address().port}${BASE}`;
  const browser = await playwright[engine].launch(engine === 'chromium' ? { args: GPU } : {});
  const { defaultBrowserType: _, ...phone } = playwright.devices['iPhone 13 landscape'];
  const page = await (await browser.newContext(phone)).newPage();
  await page.addInitScript(() => {
    const mine = { tips: false, graphicsChecked: true, reportsNotice: true, quality: 'low' };
    if (!localStorage.getItem('citybloom.settings'))
      localStorage.setItem('citybloom.settings', JSON.stringify(mine));
  });
  const menu = async () => {
    await page.goto(game);
    await page.getByTestId('main-play').waitFor({ timeout: 60_000 });
  };
  /** From the menu into a town whose address is the same each time, as Continue's is. */
  const play = async (when) => {
    await page.goto(`${game}?screen=scenarios&n=${missing.size}${when.length}`);
    const opens = await (async () => {
      await page.getByTestId('scenario-play').first().tap({ timeout: 40_000 });
      await page.getByTestId('tool-build').waitFor({ timeout: 40_000 });
      return true;
    })().catch(() => false);
    if (!opens) failed = true;
    say(when, opens ? 'a city opens' : `NO CITY OPENS; gone: ${[...missing].slice(0, 5).join(' ')}`);
  };
  try {
    await menu();
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
    await menu();
    await play('before the update');
    // (What a city fetches behind the player's back is in by then.)
    await page.waitForTimeout(6000);
    dir = to;
    missing.clear();
    await menu();
    const took = await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.getRegistration();
      await reg.update();
      for (let i = 0; i < 240 && !reg.waiting; i++) await new Promise((ok) => setTimeout(ok, 250));
      if (!reg.waiting) return false;
      const changed = new Promise((ok) => navigator.serviceWorker.addEventListener('controllerchange', ok));
      reg.waiting.postMessage('skipWaiting');
      await changed;
      return true;
    });
    if (!took) throw new Error('no new version came: are the two the same?');
    await page.reload();
    missing.clear();
    await play('after the update');
  } catch (e) {
    failed = true;
    say('STOPPED', e.message.slice(0, 300));
  }
  await browser.close();
  server.close();
}

const live = args[0] ? null : await fetchLive();
const from = args[0] ?? live;
for (const age of [0, 600]) await Promise.all(engines.map((e) => trial(e, from, age)));
if (live) await rm(live, { recursive: true, force: true });
process.exit(failed ? 1 : 0);
