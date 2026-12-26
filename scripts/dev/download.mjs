// What a visit downloads (M49): serves a built site at /CityBloom/ as Pages does, opens the main menu
// in a phone's emulation, and lists every file fetched with its gzipped size (as Pages sends it),
// then a second visit in the same browser (the service worker's copy) and what it still fetches.
// What had to arrive before the page could be used is counted apart from what came behind it (the parts of
// `src/late/`, which the page brings once a city is on show; what the service worker fetches to keep the
// whole game for offline play is in neither, but on the line after them).
// Usage: BASE_PATH=/CityBloom/ npx vite build --outDir dist-m49 && node scripts/dev/download.mjs dist-m49 [--city] [--no-sw] [--metal]
//   --city also opens a new city (the city's own page, and later the rest); by then the service worker has
//   nearly everything, so --no-sw shows what a city takes where there is none. --metal draws on a Mac's own graphics
//   (drawn in software on a busy Mac the menu may not let go of the page in time).
import { spawn } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';
import { chromium, devices } from 'playwright';

const dir = process.argv[2] ?? 'dist-m49';
const withCity = process.argv.includes('--city');
const noWorker = process.argv.includes('--no-sw');
const PORT = Number(process.env.PORT ?? 4190);
const server = spawn('node', ['e2e/serve.mjs', dir, String(PORT), '/CityBloom/'], { stdio: 'ignore' });
process.on('exit', () => server.kill());
for (let i = 0; i < 50; i++) {
  try {
    if ((await fetch(`http://localhost:${PORT}/CityBloom/`)).ok) break;
  } catch {
    /* not yet */
  }
  await new Promise((r) => setTimeout(r, 200));
}

const gz = new Map();
function gzipped(path) {
  if (!gz.has(path)) {
    const file = join(dir, path || 'index.html');
    gz.set(path, existsSync(file) ? gzipSync(readFileSync(file), { level: 9 }).length : 0);
  }
  return gz.get(path);
}

const browser = await chromium.launch({
  args: process.argv.includes('--metal')
    ? ['--use-angle=metal']
    : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
});
const ctx = await browser.newContext({
  ...devices['iPhone 13'],
  ...(noWorker ? { serviceWorkers: 'block' } : {}),
});
const kb = (n) => (n / 1024).toFixed(0);
async function visit(label) {
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log(`  page error: ${e.message}`));
  /** Every answer from the network or the service worker, in stages: the menu, then the city. */
  const got = [];
  let stage = 'menu';
  let shown = false;
  page.on('response', (r) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith('/CityBloom/')) return;
    const path = u.pathname.slice('/CityBloom/'.length) || 'index.html';
    got.push({ path, sw: r.fromServiceWorker(), ok: r.status() < 400, stage, shown });
  });
  const open = async (to, query, ms) => {
    stage = to;
    shown = false;
    await page.goto(`http://localhost:${PORT}/CityBloom/${query}`);
    await page.waitForFunction(() => document.getElementById('boot')?.classList.contains('hidden'), null, {
      timeout: 120_000,
    });
    shown = true;
    await page.waitForTimeout(ms);
  };
  await open('menu', '', 4000);
  if (withCity) await open('city', '?new=1&name=Phone', 8000);
  await page.close();
  const seen = new Set();
  const count = (list) => {
    const rows = [];
    for (const g of list) {
      if (g.sw || !g.ok || seen.has(g.path)) continue;
      seen.add(g.path);
      rows.push([g.path, gzipped(g.path)]);
    }
    return rows.sort((a, b) => b[1] - a[1]);
  };
  console.log(`\n${label} visit`);
  for (const at of withCity ? ['menu', 'city'] : ['menu'])
    for (const after of [false, true]) {
      const rows = count(got.filter((g) => g.stage === at && g.shown === after));
      if (!rows.length && after) continue;
      const total = rows.reduce((n, [, v]) => n + v, 0);
      console.log(
        `  ${after ? 'behind' : 'before'} the ${at}: ${rows.length} files from the network, ${kb(total)} KB gzipped`,
      );
      for (const [p, n] of rows.slice(0, 14)) console.log(`  ${(n / 1024).toFixed(1).padStart(8)} KB  ${p}`);
    }
  console.log(`  (${got.filter((g) => g.sw).length} answered by the service worker)`);
}
await visit('first');
// Let the service worker finish keeping the files for offline play.
await new Promise((r) => setTimeout(r, 8000));
await visit('second');
if (noWorker) process.exit(0);
const kept = await ctx.newPage();
await kept.goto(`http://localhost:${PORT}/CityBloom/manifest.webmanifest`);
const all = await kept.evaluate(async () => {
  const names = [];
  for (const c of await caches.keys())
    for (const r of await (await caches.open(c)).keys()) names.push(new URL(r.url).pathname);
  return names;
});
const whole = all.reduce((n, p) => n + gzipped(p.slice('/CityBloom/'.length)), 0);
console.log(`\nkept for offline play: ${all.length} files, ${kb(whole)} KB gzipped`);
await browser.close();
server.kill();
process.exit(0);
