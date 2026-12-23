// Dev (the new buildings): the kit's buildings as the player's device makes them.
//   node scripts/dev/designs.mjs check <dist> [--browsers chromium,webkit]
//     Opens the menu, waits until every design is made and kept, and holds each to the hash the build gave it
//     (so every browser makes the build's own bytes); then opens it again (nothing is made), and once more with
//     storage refused (made again, nothing lost).
//   node scripts/dev/designs.mjs time old=<dist>,new=<dist> [--saves menu,file.citybloom,…] [--cpu 1,4,6]
//        [--runs 3] [--json out.json] [--size 1440x900] [--quality high]
//     Times a city from the address to its first drawn frame, on a first visit (nothing kept) and a second,
//     builds in turn, run by run. `--cpu` slows the page that many times (the browser does it) and the workers
//     that make the buildings as much (they do it themselves: the browser slows only the page). The sim's own
//     worker runs at full speed in both builds, so on a real phone the city opens later than here, and the
//     buildings hide behind it better.
// Headless, on the Mac's graphics (Metal) or in WebKit; serves the builds itself, on 4320 and up.
import { chromium, webkit } from '@playwright/test';
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { basename, extname, join, normalize, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { clickMain } from './menu.mjs';

const [what, builds] = process.argv.slice(2);
const flag = (name, d) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : d;
};
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
};
let port = 4320;
function serve(dir) {
  const root = resolve(dir);
  const zipped = new Map();
  const server = createServer((req, res) => {
    const rel = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname.slice(1)) || 'index.html';
    const file = normalize(join(root, rel));
    try {
      if (!file.startsWith(root) || !statSync(file).isFile()) throw new Error('no');
    } catch {
      return res.writeHead(404).end();
    }
    if (!zipped.has(file)) zipped.set(file, gzipSync(readFileSync(file)));
    res.writeHead(200, {
      'content-type': TYPES[extname(file)] ?? 'application/octet-stream',
      'content-encoding': 'gzip',
      'cache-control': 'max-age=600',
    });
    res.end(zipped.get(file));
  });
  server.listen(port, '127.0.0.1');
  return { url: `http://localhost:${port++}`, server };
}

const settings = (quality) =>
  JSON.stringify({
    tips: false,
    graphicsChecked: true,
    reportsNotice: true,
    sound: false,
    music: false,
    quality,
  });
const up = (page, mode) =>
  page.waitForFunction((m) => window.__game?.ready && window.__game.getShell().mode === m, mode, {
    timeout: 240_000,
    polling: 25,
  });
const whole = (page) =>
  page.waitForFunction(() => window.__game.getDesigns().whole, null, { timeout: 240_000, polling: 100 });

/** What the device keeps, each held to the hash in its name. */
const kept = (page) =>
  page.evaluate(async () => {
    const db = await new Promise((ok, no) => {
      const r = indexedDB.open('citybloom-designs');
      r.onsuccess = () => ok(r.result);
      r.onerror = () => no(r.error);
    });
    const s = db.transaction('designs').objectStore('designs');
    const all = (r) => new Promise((ok) => (r.onsuccess = () => ok(r.result)));
    const [names, bytes] = await Promise.all([all(s.getAllKeys()), all(s.getAll())]);
    db.close();
    const wrong = [];
    let size = 0;
    for (const [i, name] of names.entries()) {
      size += bytes[i].length;
      const h = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes[i]));
      const key = btoa(String.fromCharCode(...h))
        .replaceAll('+', '-')
        .replaceAll('/', '_')
        .slice(0, 7);
      if (key !== name.split(':')[1]) wrong.push(`${name} came out ${key}`);
    }
    return { kept: names.length, size, wrong };
  });

async function check() {
  const { url, server } = serve(builds);
  let bad = 0;
  const say = (ok, text) => {
    if (!ok) bad++;
    console.log(`${ok ? 'ok  ' : 'BAD '} ${text}`);
  };
  for (const name of flag('browsers', 'chromium,webkit').split(',')) {
    const browser = await (name === 'webkit'
      ? webkit.launch()
      : chromium.launch({ args: ['--use-angle=metal'] }));
    const open = async (context) => {
      const page = await context.newPage();
      page.on('pageerror', (e) => say(false, `${name}: ${e}`));
      await page.goto(url);
      await up(page, 'menu');
      await whole(page);
      return page;
    };
    const context = await browser.newContext({ viewport: { width: 900, height: 600 } });
    await context.addInitScript((s) => localStorage.setItem('citybloom.settings', s), settings('low'));
    const first = await open(context);
    const a = await first.evaluate(() => window.__game.getDesigns());
    await first.waitForTimeout(1_500);
    const k = await kept(first);
    say(
      a.made === a.all && k.kept === a.all,
      `${name}: ${a.made} of ${a.all} made, ${k.kept} kept (${(k.size / 1e6).toFixed(1)} MB)`,
    );
    say(
      !k.wrong.length,
      `${name}: the build's own bytes${k.wrong.length ? `, but not ${k.wrong.join(', ')}` : ''}`,
    );
    await first.close();
    const second = await open(context);
    const b = await second.evaluate(() => window.__game.getDesigns());
    say(
      b.made === 0 && b.found > 0 && !b.asked,
      `${name}: second visit ${b.made} made, ${b.found} read, ${b.worn} worn`,
    );
    await context.close();
    const closed = await browser.newContext({ viewport: { width: 900, height: 600 } });
    await closed.addInitScript((s) => {
      localStorage.setItem('citybloom.settings', s);
      const open = IDBFactory.prototype.open;
      IDBFactory.prototype.open = function (db, ...v) {
        if (db === 'citybloom-designs') throw new DOMException('No room', 'QuotaExceededError');
        return open.call(this, db, ...v);
      };
    }, settings('low'));
    const third = await open(closed);
    const c = await third.evaluate(() => window.__game.getDesigns());
    say(c.made === c.all && !c.keeps, `${name}: storage refused, ${c.made} of ${c.all} made`);
    await browser.close();
  }
  server.close();
  process.exitCode = bad ? 1 : 0;
}

async function time() {
  const dists = builds.split(',').map((d) => {
    const [label, dir] = d.split('=');
    return { label, ...serve(dir) };
  });
  const [width, height] = flag('size', '1440x900').split('x').map(Number);
  const runs = Number(flag('runs', '3'));
  const rows = [];
  const browser = await chromium.launch({ args: ['--use-angle=metal', '--js-flags=--expose-gc'] });
  for (const save of flag('saves', 'menu').split(','))
    for (const cpu of flag('cpu', '1').split(',').map(Number)) {
      const got = new Map(dists.map((d) => [d, { first: [], second: [] }]));
      const pages = new Map();
      for (const d of dists) {
        const context = await browser.newContext({ viewport: { width, height } });
        await context.addInitScript(
          ([s, slow]) => {
            localStorage.setItem('citybloom.settings', s);
            localStorage.setItem('citybloom.designSlow', String(slow));
          },
          [settings(flag('quality', 'high')), cpu],
        );
        const page = await context.newPage();
        page.on('pageerror', (e) => console.log('ERROR', d.label, String(e)));
        let url = `${d.url}/`;
        await page.goto(url);
        await up(page, 'menu');
        if (save !== 'menu') {
          await clickMain(page, 'main-load');
          await Promise.all([
            page.waitForURL(/\?load=/),
            page.getByTestId('import-file').setInputFiles(save),
          ]);
          url = page.url();
          await up(page, 'play');
          // (The address is put back to `/` once the city is open.)
        }
        pages.set(d, { context, page, url, cdp: await context.newCDPSession(page) });
      }
      const visit = async (d, second) => {
        const { page, url, cdp } = pages.get(d);
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
        await whole(page);
        await page.waitForTimeout(600);
        if (!second)
          await page.evaluate(
            () =>
              new Promise((done) => {
                const r = indexedDB.deleteDatabase('citybloom-designs');
                r.onsuccess = r.onerror = r.onblocked = () => done(null);
              }),
          );
        await page.goto('about:blank');
        await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
        await page.goto(url, { waitUntil: 'commit' });
        const mode = save === 'menu' ? 'menu' : 'play';
        await up(page, mode);
        return page.evaluate(async () => {
          const before = window.__game.getDesigns();
          await window.__game.waitFrames(1);
          return { ms: performance.now(), ...before };
        });
      };
      for (let r = 0; r < runs; r++)
        for (const d of r % 2 ? [...dists].reverse() : dists) {
          got.get(d).first.push(await visit(d, false));
          got.get(d).second.push(await visit(d, true));
        }
      for (const d of dists) {
        for (const [when, list] of Object.entries(got.get(d))) {
          const ms = list.map((x) => x.ms).sort((a, b) => a - b);
          const row = {
            save: basename(save),
            cpu,
            build: d.label,
            visit: when,
            median: Math.round(ms[ms.length >> 1]),
            least: Math.round(ms[0]),
            most: Math.round(ms.at(-1)),
            worn: list[0].worn,
            made: list[0].made,
          };
          rows.push(row);
          console.log(
            `${row.save.padEnd(20)} cpu/${cpu} ${d.label.padEnd(8)} ${when.padEnd(6)} ${row.median} ms (${row.least} to ${row.most}); ${row.worn} designs worn, ${row.made} made by then`,
          );
        }
        await pages.get(d).context.close();
      }
    }
  await browser.close();
  for (const d of dists) d.server.close();
  if (flag('json', '')) writeFileSync(flag('json', ''), JSON.stringify(rows, null, 1));
}

if (what === 'check') await check();
else if (what === 'time') await time();
else throw new Error('usage: node scripts/dev/designs.mjs check|time …');
