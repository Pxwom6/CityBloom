// What the street view costs (Step Inside): opens a saved city as a phone would (the owner's, sideways) with the
// CPU slowed, moves the camera along its streets at walking and driving pace, day and night, and prints per run
// the game's own work a frame (middle, 95th, worst), frames over the 33 ms a steady 30 leaves, chunk meshes built
// on the way, draw calls and triangles. Drawn on this Mac's graphics without a window, uncapped.
// Usage: npm run build:test && node scripts/dev/streetprobe.mjs [--city Saves/Town20k.citybloom] [--quality phone]
//   [--throttle 4] [--hours 13,22] [--pace walk,drive] [--seconds 10] [--seed 3] [--out dir] [--profile]
//   [--shadows 60 (the phone's quality with real shadows, so far (m))] [--init "js run in the page first"] [--laptop] [--set '{"back":6}']
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { chromium, devices } from 'playwright';
import { clickMain } from './menu.mjs';

const flag = (name, d) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : d;
};
const on = (name) => process.argv.includes(`--${name}`);
const city = flag('city', 'Saves/Town20k.citybloom');
const quality = flag('quality', 'phone');
const throttle = Number(flag('throttle', '4'));
const seconds = Number(flag('seconds', '10'));
const out = flag('out', '');
const laptop = on('laptop');
const PORT = Number(flag('port', '4510'));
const PACE = {
  walk: { speed: 3, by: 'foot', back: 4, up: 2.4 },
  run: { speed: 6, by: 'foot', back: 4.4, up: 2.5 },
  drive: { speed: 16, by: 'lane', back: 8, up: 3.4 },
};
const SETTINGS = {
  phone: { quality: 'phone', shadows: false, drawDistance: 'near', fpsCap: 0 },
  low: { quality: 'low', shadows: false, drawDistance: 'near' },
  medium: { quality: 'medium', shadows: true, drawDistance: 'medium' },
  high: { quality: 'high', shadows: true, drawDistance: 'medium' },
};
if (out) mkdirSync(out, { recursive: true });
const serve = ['vite', 'preview', '--outDir', flag('dist', 'dist-test'), '--host', '127.0.0.1'];
const server = spawn('npx', [...serve, '--port', String(PORT), '--strictPort'], {
  stdio: 'ignore',
  detached: true,
});
process.on('exit', () => {
  try {
    process.kill(-server.pid);
  } catch {
    /* gone */
  }
});
for (let k = 0; k < 60; k++) {
  if (await fetch(`http://127.0.0.1:${PORT}/`).catch(() => null)) break;
  await new Promise((r) => setTimeout(r, 300));
}

const pct = (a, p) => {
  const s = [...a].sort((x, y) => x - y);
  return s[Math.min(s.length - 1, Math.floor(p * s.length))] ?? 0;
};
const f1 = (v) => v.toFixed(1);

/** The costliest functions of a profile, by their own time (ms). */
function costly(prof, top = 14) {
  const by = new Map(prof.nodes.map((n) => [n.id, n]));
  const self = new Map();
  prof.samples.forEach((id, i) => {
    const c = by.get(id)?.callFrame;
    if (!c || ['(idle)', '(program)', '(root)'].includes(c.functionName)) return;
    const k = `${c.functionName || '(anonymous)'} ${c.url.split('/').pop()?.split('-')[0] ?? ''}:${c.lineNumber + 1}`;
    self.set(k, (self.get(k) ?? 0) + (prof.timeDeltas[i + 1] ?? 0) / 1000);
  });
  return [...self].sort((a, b) => b[1] - a[1]).slice(0, top);
}

const browser = await chromium.launch({
  args: ['--use-angle=metal', '--disable-gpu-vsync', '--disable-frame-rate-limit'],
});
try {
  const { defaultBrowserType: _b, viewport: _v, ...iphone } = devices['iPhone 13'];
  const ctx = await browser.newContext(
    laptop
      ? { viewport: { width: 1440, height: 860 }, deviceScaleFactor: 2 }
      : { ...iphone, viewport: { width: 874, height: 402 }, screen: { width: 874, height: 402 } },
  );
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('page error:', e.message));
  await page.addInitScript((s) => localStorage.setItem('citybloom.settings', JSON.stringify(s)), {
    tips: false,
    graphicsChecked: true,
    crashReports: false,
    reportsNotice: true,
    sound: false,
    music: false,
    ...SETTINGS[quality],
    ...(flag('shadows', '') ? { shadows: true } : {}),
  });
  await page.goto(`http://127.0.0.1:${PORT}/`);
  await clickMain(page, 'main-load', { timeout: 120_000 });
  await Promise.all([page.waitForURL(/\?load=/), page.getByTestId('import-file').setInputFiles(city)]);
  await page.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'play', null, {
    timeout: 180_000,
  });
  await page.evaluate(() => window.__game.waitFrames(20));
  const init = flag('init', '');
  if (init) await page.evaluate(init);
  const cdp = await ctx.newCDPSession(page);
  const rows = [];
  for (const hour of flag('hours', '13,22').split(',').map(Number)) {
    await page.evaluate(async (h) => {
      const g = window.__game;
      g.setSpeed(0);
      const now = ((await g.getState()).tick + 7 * 60) % 1440;
      await g.advance((h * 60 - now + 1440) % 1440 || 1);
      g.setCamera('street');
      await g.waitFrames(10);
      g.setSpeed(1);
    }, hour);
    for (const pace of flag('pace', 'walk,drive').split(',')) {
      const look = { slice: 3, haze: 0.5, shadows: Number(flag('shadows', '170')) };
      const set = JSON.parse(flag('set', '{}'));
      const o = { seed: Number(flag('seed', '3')), seconds, look, ...PACE[pace], ...set };
      await page.waitForTimeout(1000);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
      if (on('profile')) {
        await cdp.send('Profiler.enable');
        await cdp.send('Profiler.setSamplingInterval', { interval: 250 });
        await cdp.send('Profiler.start');
      }
      const r = await page.evaluate((o) => window.__game.street.tour(o), o);
      const prof = on('profile') ? (await cdp.send('Profiler.stop')).profile : null;
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
      // (The first moments build the blocks round the start: told apart from what comes on the way.)
      let t = 0;
      const from = r.interval.findIndex((v) => (t += v) > 1500);
      const work = r.work.slice(from);
      const row = {
        hour,
        pace,
        frames: work.length,
        p50: pct(work, 0.5),
        p95: pct(work, 0.95),
        worst: Math.max(...work),
        long: work.filter((v) => v > 33).length,
        first: Math.max(...r.work.slice(0, from)),
        built: r.built.slice(from).reduce((a, b) => a + b, 0),
        interval: pct(r.interval.slice(from), 0.5),
        calls: pct(r.calls.slice(from), 0.95),
        triangles: pct(r.triangles.slice(from), 0.95),
        metres: r.metres,
      };
      rows.push(row);
      console.log(
        `${String(hour).padStart(2)}:00 ${pace.padEnd(5)} ${row.frames} frames over ${f1(row.metres)} m: work p50 ${f1(row.p50)} p95 ${f1(row.p95)} worst ${f1(row.worst)} ms (${row.long} over 33; ${f1(row.first)} setting out), drawn every ${f1(row.interval)} ms, ${row.built} meshes built, ${row.calls} calls, ${(row.triangles / 1e6).toFixed(2)}M triangles`,
      );
      if (prof) for (const [k, ms] of costly(prof)) console.log(`      ${f1(ms).padStart(7)} ms ${k}`);
      if (out) {
        for (const m of [30, 90]) {
          await page.evaluate((p) => window.__game.street.stand(p), { ...o, m });
          await page.evaluate(() => window.__game.waitFrames(4));
          await page.screenshot({ path: `${out}/${quality}-${hour}-${pace}-${m}.png` });
        }
        await page.evaluate(() => window.__game.street.stand(null));
      }
    }
  }
  if (out) writeFileSync(`${out}/numbers.json`, JSON.stringify({ city, quality, throttle, rows }, null, 2));
} finally {
  await browser.close();
}
process.exit(0);
