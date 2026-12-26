// What a street full of the garage's vehicles costs (Step Inside): stands `n` of them along the lanes round the player
// in a saved city, as the owner's phone sees it (sideways, the CPU slowed), and prints frames with none, with them all
// from close by and with them all as from afar, turn and turn about so that a busy Mac bothers each alike.
// Usage: npm run build:test && node scripts/dev/garagecost.mjs [--city Saves/Town20k.citybloom] [--n 30] [--rounds 4]
//   [--ms 2500] [--throttle 4] [--quality phone] [--hour 13] [--dist dist-test] [--port 4285] [--shot out.png]
import { spawn } from 'node:child_process';
import { chromium, devices } from 'playwright';
import { clickMain } from './menu.mjs';

const flag = (name, d) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : d;
};
const PORT = Number(flag('port', '4285'));
const n = Number(flag('n', '30'));
const quality = flag('quality', 'phone');
const serve = ['vite', 'preview', '--outDir', flag('dist', 'dist-test'), '--host', '127.0.0.1'];
const server = spawn('npx', [...serve, '--port', `${PORT}`, '--strictPort'], {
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
const pct = (a, p) => [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(p * a.length))] ?? 0;
const browser = await chromium.launch({
  args: ['--use-angle=metal', '--disable-gpu-vsync', '--disable-frame-rate-limit'],
});
try {
  const { defaultBrowserType: _b, viewport: _v, ...iphone } = devices['iPhone 13'];
  const size = { width: 844, height: 390 };
  const ctx = await browser.newContext({ ...iphone, viewport: size, screen: size });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('page error:', e.message));
  await page.addInitScript((s) => localStorage.setItem('citybloom.settings', JSON.stringify(s)), {
    ...{ tips: false, graphicsChecked: true, crashReports: false, reportsNotice: true, streetCard: true },
    ...{ quality, shadows: quality === 'high', drawDistance: 'near', fpsCap: 0, sound: false, music: false },
  });
  await page.goto(`http://127.0.0.1:${PORT}/`);
  await clickMain(page, 'main-load', { timeout: 120_000 });
  const city = flag('city', 'Saves/Town20k.citybloom');
  await Promise.all([page.waitForURL(/\?load=/), page.getByTestId('import-file').setInputFiles(city)]);
  await page.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'play', null, {
    timeout: 180_000,
  });
  await page.evaluate(
    async (h) => {
      const g = window.__game;
      g.setSpeed(0);
      const now = ((await g.getState()).tick + 7 * 60) % 1440;
      await g.advance((h * 60 - now + 1440) % 1440 || 1);
      const spot = g.street.spot(3);
      g.setCamera({ x: spot.x, z: spot.z, distance: 260, yaw: 0.4, tilt: 0 });
      await g.waitFrames(20);
      g.setSpeed(1);
      await g.street.goDown(spot);
    },
    Number(flag('hour', '13')),
  );
  await page.waitForFunction(() => window.__game.street.now()?.phase === 'on', null, { timeout: 60_000 });
  const cdp = await ctx.newCDPSession(page);
  const runs = { none: [], near: [], far: [] };
  for (let k = 0; k < Number(flag('rounds', '4')); k++)
    for (const what of Object.keys(runs)) {
      await page.evaluate(
        ([n, what]) => window.__game.street.fleet(what === 'none' ? 0 : n, what),
        [n, what],
      );
      await page.waitForTimeout(400);
      if (what === 'near' && !k && flag('shot', '')) await page.screenshot({ path: flag('shot', '') });
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: Number(flag('throttle', '4')) });
      const r = await page.evaluate((ms) => window.__game.recordFrames(ms), Number(flag('ms', '2500')));
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
      const { calls, triangles } = await page.evaluate(
        async () => (await window.__game.getState()).renderStats,
      );
      runs[what].push({ work: r.work, interval: r.interval, calls, triangles });
    }
  for (const [what, all] of Object.entries(runs)) {
    const work = all.flatMap((r) => r.work);
    const interval = all.flatMap((r) => r.interval);
    const mid = (k) =>
      pct(
        all.map((r) => r[k]),
        0.5,
      );
    console.log(
      `${what === 'none' ? 'without' : `${n} ${what}`}`.padEnd(10),
      `work ${pct(work, 0.5).toFixed(2)} / ${pct(work, 0.95).toFixed(2)} ms, every ${pct(interval, 0.5).toFixed(2)} ms,`,
      `${mid('calls')} calls, ${(mid('triangles') / 1e3).toFixed(0)}k triangles (${work.length} frames)`,
    );
  }
} finally {
  await browser.close();
}
process.exit(0);
