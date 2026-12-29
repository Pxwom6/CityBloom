// Dev (theme park): one ride after another, as a player who can't have enough of it, and what the page holds after each: once
// the rubbish has gone, its own memory, what it has handed to the graphics card and not taken back, and its elements.
// Usage: npm run build:test && node scripts/dev/park/ridemem.mjs [--rides 24] [--only dodgems] [--held up|laptop] [--save Saves/Town20k.citybloom] [--quick] (jumps from
//        the start to the photo and from there to the end) [--heap <dir>] (heap snapshots after the first and the last time round) (env PORT 4273, DIST dist-test)
import { chromium, devices } from '@playwright/test';
import { spawn } from 'node:child_process';
import { createWriteStream, mkdirSync } from 'node:fs';
import { clickMain } from '../menu.mjs';
import { gpuTracker, processRss } from '../pageMemory.mjs';

const args = process.argv.slice(2);
const opt = (n, d) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : d);
const rides = Number(opt('rides', '24'));
const phone = opt('held', 'up') === 'up';
const quick = args.includes('--quick');
const heapTo = opt('heap', '');
const port = Number(process.env.PORT ?? 4273);
const { defaultBrowserType: _, ...iphone } = devices['iPhone 13'];
const server = spawn('npx', ['vite', 'preview', '--outDir', process.env.DIST ?? 'dist-test', '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { stdio: 'ignore', detached: true }); // prettier-ignore
const answers = () => fetch(`http://127.0.0.1:${port}/`).then((r) => r.ok, () => false); // prettier-ignore
for (let i = 0; i < 240 && !(await answers()); i++) await new Promise((r) => setTimeout(r, 250));
const browser = await chromium.launch({ args: ['--use-angle=metal'] });
const mb = (n) => Math.round((n / 1048576) * 10) / 10;
try {
  const ctx = await browser.newContext({
    ...(phone ? iphone : { viewport: { width: 1440, height: 860 } }),
    serviceWorkers: 'block',
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('page error:', String(e.stack ?? e).slice(0, 600)));
  await page.addInitScript((s) => localStorage.setItem('citybloom.settings', JSON.stringify(s)), {
    ...{ tips: false, graphicsChecked: true, crashReports: false, reportsNotice: true, timelapse: false },
    ...(phone ? { quality: 'phone' } : { quality: 'high' }),
  });
  await page.addInitScript(gpuTracker);
  // Every program the graphics card has just now, by what it is written from: the same text twice is one never let go.
  await page.addInitScript(() => {
    const live = (window.__programs = new Map());
    const P = WebGL2RenderingContext.prototype;
    const { linkProgram, deleteProgram } = P;
    P.linkProgram = function (p) {
      live.set(p, (this.getAttachedShaders(p) ?? []).map((s) => this.getShaderSource(s)).join('\n////\n'));
      return linkProgram.call(this, p);
    };
    P.deleteProgram = function (p) {
      live.delete(p);
      return deleteProgram.call(this, p);
    };
  });
  await page.goto(`http://127.0.0.1:${port}/`);
  const tap = phone;
  await clickMain(page, 'main-load', { tap });
  await Promise.all([page.waitForURL(/\?load=/), page.getByTestId('import-file').setInputFiles(opt('save', 'Saves/Town20k.citybloom'))]); // prettier-ignore
  await page.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'play', null, { timeout: 300_000 }); // prettier-ignore
  const press = (id) => (tap ? page.getByTestId(id).tap() : page.getByTestId(id).click());
  const park = () => page.evaluate(() => window.__game.getPark());
  const until = async (fn, arg = null, timeout = 90_000) => {
    const end = Date.now() + timeout;
    while (!(await page.evaluate(fn, arg))) {
      if (Date.now() > end) throw new Error(`waited ${timeout} ms for ${String(fn).slice(0, 160)}`);
      await page.waitForTimeout(60);
    }
  };
  await page.evaluate(() => window.__game.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 9_000_000 }));

  // A park with one of everything there is to sit in.
  await press(phone ? 'tool-build' : 'tool-parks');
  await press('tool-park');
  if (phone) {
    await until(() => window.__game.getPark().then((p) => !!p.tool?.gate));
    await press('park-gate');
  } else {
    await page.waitForTimeout(1500);
    search: for (let y = 240; y < 640; y += 26)
      for (let x = 320; x < 1200; x += 60) {
        await page.mouse.move(x, y);
        await page.waitForTimeout(110);
        const g = (await park()).tool?.gate;
        if (g?.ok && g.squares >= 30) break search;
      }
    await page.mouse.down().then(() => page.mouse.up());
  }
  await until(() => window.__game.getPark().then((p) => p.things.length === 1));
  const put = async (tab, id) => {
    await press(`park-tab-${tab}`);
    await press(`park-${id}`);
    await until(() => window.__game.getPark().then((p) => p.tool?.said || document.querySelector('[data-testid=tool-question]')), null, 15_000); // prettier-ignore
    if (await page.getByTestId('tool-question').isVisible()) {
      await press('tool-question-yes');
      await until(() => window.__game.getPark().then((p) => p.tool?.said), null, 15_000);
    }
    const n = (await park()).things.length;
    await page.waitForTimeout(450);
    await page.getByTestId('park-build').click();
    await until((k) => window.__game.getPark().then((p) => p.things.length > k), n, 15_000);
    if (!phone && (await park()).tool?.hand) await page.keyboard.press('Escape');
  };
  for (const [tab, id] of [
    ['coasters', 'dipper'],
    ...['wheel', 'tower', 'ship', 'carousel', 'teacups', 'haunted', 'slide', 'dodgems'].map((r) => [
      'rides',
      r,
    ]),
  ])
    // prettier-ignore
    await put(tab, id).catch(async (e) => {
      console.log(`no ${id}: ${String(e).slice(0, 140)}`);
      if (await page.getByTestId('tool-question').isVisible()) await press('tool-question-no');
    });
  await until(() => window.__game.getPark().then((p) => !p.drawn.waiting));
  await press('tool-select');
  // (The city stands still: what grows is the rides'. They go by the player's own time.)
  await page.evaluate(() => window.__game.setSpeed(0));
  await page.waitForTimeout(3000);
  const all = (await park()).things
    .filter((t) => t.kind !== 'gate' && t.kind.startsWith(opt('only', '')))
    .map((t) => ({ id: t.id, kind: t.kind }));
  console.log(`${phone ? 'phone' : 'laptop'}: ${all.map((t) => t.kind).join(', ')}`);

  const cdp = await ctx.newCDPSession(page);
  await cdp.send('HeapProfiler.enable');
  const held = async () => {
    for (let k = 0; k < 3; k++) {
      await cdp.send('HeapProfiler.collectGarbage');
      await page.waitForTimeout(300);
    }
    const heap = await cdp.send('Runtime.getHeapUsage');
    const dom = await cdp.send('Memory.getDOMCounters');
    const [gpu, objects, programs, texts] = await page.evaluate(() => [window.__gpuBytes(), window.__gpuObjects(), window.__programs.size, new Set(window.__programs.values()).size]); // prettier-ignore
    return {
      ...{ programs, texts },
      ...{ heap: mb(heap.usedSize), arrays: mb(heap.backingStorageSize ?? 0), chip: mb(gpu), on: objects },
      ...{ nodes: dom.nodes, ears: dom.jsEventListeners, page: processRss().private },
    };
  };
  const snapshot = async (name) => {
    if (!heapTo) return;
    mkdirSync(heapTo, { recursive: true });
    const file = createWriteStream(`${heapTo}/${name}.heapsnapshot`);
    const part = (e) => file.write(e.chunk);
    cdp.on('HeapProfiler.addHeapSnapshotChunk', part);
    await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false });
    cdp.off('HeapProfiler.addHeapSnapshotChunk', part);
    await new Promise((done) => file.end(done));
  };
  const say = (what, r) =>
    console.log(`${what.padEnd(16)} heap ${String(r.heap).padStart(6)} MB, arrays ${String(r.arrays).padStart(6)}, chip ${String(r.chip).padStart(6)} MB in ${r.on} and ${r.programs} programs (${r.texts} texts), ${r.nodes} nodes, ${r.ears} listeners, process ${r.page} MB`); // prettier-ignore
  // (What it does by itself, with nobody on anything: held against that.)
  for (let k = 0; k < 3; k++) {
    say(`nobody on it ${k + 1}`, await held());
    await page.waitForTimeout(10_000);
  }
  for (let n = 0; n < rides; n++) {
    const { id, kind } = all[n % all.length];
    await page.evaluate((id) => window.__game.pickPark(id), id);
    await page.getByTestId('park-ride').waitFor();
    await page.waitForTimeout(450);
    await press('park-ride');
    await until(() => window.__game.getPark().then((p) => p.seat?.phase === 'on'));
    // (Pressed as anybody would, all the way round.)
    const drum = setInterval(() => void page.evaluate(() => document.querySelector('[data-testid=seat-hands]')?.click()).catch(() => undefined), 1700); // prettier-ignore
    if (quick) {
      const { seconds, photoAt } = (await park()).seat;
      for (const t of [0.35 * seconds, (photoAt ?? 0.6 * seconds) - 1, seconds - 2]) {
        await page.evaluate((t) => window.__game.seatAt(t), t);
        await page.waitForTimeout(500);
        await page.evaluate(() => window.__game.seatAt(null));
        await page.waitForTimeout(1500);
      }
    }
    await until(() => window.__game.getPark().then((p) => p.seat?.phase === 'home'), null, 180_000);
    clearInterval(drum);
    await page.waitForTimeout(900);
    await press('seat-off');
    await until(() => window.__game.getPark().then((p) => !p.seat));
    await page.waitForTimeout(1200);
    say(`${String(n + 1).padStart(2)} ${kind}`, await held());
    if (n + 1 === all.length || n + 1 === rides) await snapshot(`after-${n + 1}`);
    if (n + 1 === all.length) await page.evaluate(() => (window.__first = new Set(window.__programs.keys())));
  }
  // What there is of them since the first time round, and what each is for.
  const since = await page.evaluate(() => {
    const what = (t) => `${/#define SHADER_NAME (\S+)/.exec(t)?.[1] ?? '?'}: ${[...new Set([...t.matchAll(/#define (USE_\w+|\w+_SIDED|NUM_\w+ \d+|TONE_MAPPING)/g)].map((m) => m[1]))].join(' ')}`; // prettier-ignore
    const old = new Set([...window.__programs].filter(([p]) => window.__first?.has(p)).map(([, t]) => t));
    return [...window.__programs].filter(([p]) => window.__first && !window.__first.has(p)).map(([, t]) => `${old.has(t) ? 'the same again' : 'new'}, ${what(t)}`); // prettier-ignore
  });
  for (const w of since) console.log(`  ${w}`.slice(0, 400));
} finally {
  await browser.close();
  process.kill(-server.pid);
}
