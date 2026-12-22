// Dev (City Life, feature 4): pictures of life on the water. Opens a town grown by watertown.ts and shoots its
// ferries, beach, marina and piers, by day and night, in summer, rain and winter, and the brush and cards.
// Usage: npm run build:test && node scripts/dev/watershot.mjs town.citybloom outDir
//   ONLY=bay,ferry,pier,beach,sand,marina,fishing,night,rain,winter,brush,cards,ducks,models   DIST=dist-test
//   GPU=1 (headless on this Mac's GPU by default, METAL=0 for software), PORT, QUALITY=high|medium|low|phone,
//   DEVICE=iphone[-landscape]
import { chromium, devices } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { clickMain } from './menu.mjs';

const [file, out] = process.argv.slice(2);
const only = process.env.ONLY?.split(',');
const want = (k) => !only || only.includes(k);
const port = process.env.PORT ?? '4196';
const quality = process.env.QUALITY ?? 'high';
mkdirSync(out, { recursive: true });
const server = spawn(
  'npx',
  ['vite', 'preview', '--outDir', process.env.DIST ?? 'dist-test', '--port', port, '--strictPort'],
  { stdio: 'ignore', detached: true },
);
await new Promise((r) => setTimeout(r, 1800));
const browser = await chromium.launch({
  args:
    process.env.METAL === '0'
      ? ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist']
      : [
          '--use-angle=metal',
          ...(only?.includes('bench') ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : []),
        ],
});
const device = process.env.DEVICE;
const { defaultBrowserType: _no, ...phone } = device
  ? devices[device.includes('landscape') ? 'iPhone 13 landscape' : 'iPhone 13']
  : {};
try {
  const page = await browser.newPage(device ? phone : { viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript((q) => {
    localStorage.setItem(
      'citybloom.settings',
      JSON.stringify({
        tips: false,
        graphicsChecked: true,
        quality: q,
        shadows: q !== 'low' && q !== 'phone',
      }),
    );
  }, quality);
  await page.goto(`http://localhost:${port}/`);
  await clickMain(page, 'main-load', { timeout: 120_000 });
  await Promise.all([page.waitForURL(/\?load=/), page.getByTestId('import-file').setInputFiles(file)]);
  await page.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'play', null, {
    timeout: 180_000,
  });
  // BARE=1: the picture without the interface.
  if (process.env.BARE) await page.addStyleTag({ content: '#ui { visibility: hidden !important; }' });
  const frames = (n = 3) => page.evaluate((n) => window.__game.waitFrames(n), n);
  /** Move the clock on to the next time it shows `h`. */
  const hour = (h) =>
    page.evaluate(async (h) => {
      const g = window.__game;
      const s = await g.getState();
      const now = (s.tick + 420) % 1440;
      await g.advance((h * 60 - now + 1440) % 1440 || 1);
    }, h);
  const weather = (kind, strength = 0.8) =>
    page.evaluate(
      ([kind, strength]) =>
        window.__game.dispatch({ type: 'cheat', cheat: 'weather', kind, strength, hours: 60 }),
      [kind, strength],
    );
  const civ = await page.evaluate(() => window.__game.getCivics());
  const [first] = civ.filter((c) => c.def === 'ferrypier');
  const marina = civ.find((c) => c.def === 'marina');
  const fishing = civ.find((c) => c.def === 'fishingpier');
  const sand = await page.evaluate(async () => (await window.__game.getWaterLife()).sand);
  const shot = async (name, pose, wait = 6) => {
    if (pose) await page.evaluate((p) => window.__game.setCamera(p), pose);
    await frames(wait);
    await page.waitForTimeout(400);
    await frames(2);
    await page.screenshot({ path: `${out}/${name}.png` });
    const s = await page.evaluate(async () => ({
      w: await window.__game.getWaterLife(),
      r: (await window.__game.getState()).renderStats,
    }));
    console.log(
      name,
      JSON.stringify(s.w.drawn),
      `crowd ${s.w.report.crowd}`,
      `calls ${s.r.calls} tris ${s.r.triangles}`,
    );
  };
  const beachAt = sand ?? (marina ? { x: marina.x, z: marina.z + 260 } : { x: 1400, z: 1000 });
  const pose = (at, distance, yaw, tilt) => ({ x: at.x, z: at.z, distance, yaw, tilt });
  const views = {
    bay: () =>
      shot('bay', pose({ x: (marina ?? first).x + 40, z: (marina ?? first).z + 80 }, 620, -1.2, 0.62)),
    far: () => shot('far', pose({ x: (marina ?? first).x, z: (marina ?? first).z + 60 }, 1700, 0.3, 0.8)),
    pier: () => shot('pier', pose(first, 95, first.angle + 2.2, 0.42)),
    marina: () => marina && shot('marina', pose(marina, 150, marina.angle + 2.4, 0.5)),
    marinafront: () => marina && shot('marinafront', pose(marina, 110, marina.angle - 0.6, 0.45)),
    fishing: () => fishing && shot('fishing', pose(fishing, 80, fishing.angle + 2.3, 0.4)),
    beach: () => shot('beach', pose(beachAt, 150, -1.1, 0.5)),
    sand: () => shot('sand', pose(beachAt, 52, -0.9, 0.42)),
  };
  await weather('clear');
  await hour(13);
  for (const k of Object.keys(views)) if (want(k)) await views[k]();
  if (want('ferry')) {
    // Out in the middle of the way.
    let p = null;
    for (let k = 0; k < 60 && !p; k++) {
      p = await page.evaluate(() =>
        window.__game.getWaterLife().then((w) => w.ferries.find((f) => f.speed > 0.95) ?? null),
      );
      if (!p) {
        await page.evaluate(() => window.__game.advance(4));
        await frames(1);
      }
    }
    if (p) {
      await shot('ferry', pose(p, 70, p.heading + 0.9, 0.35), 3);
      await shot('ferryfar', pose(p, 260, p.heading + 0.7, 0.5), 3);
    }
  }
  if (want('berth')) {
    // One lying at a pier.
    let p = null;
    for (let k = 0; k < 200 && !p; k++) {
      p = await page.evaluate(() =>
        window.__game.getWaterLife().then((w) => w.ferries.find((f) => f.speed === 0) ?? null),
      );
      if (!p) {
        await page.evaluate(() => window.__game.advance(3));
        await frames(1);
      }
    }
    if (p) await shot('berth', pose(p, 85, p.heading + 0.5, 0.36), 2);
  }
  if (want('ducks')) {
    const at = JSON.parse(process.env.DUCKS ?? 'null') ?? { x: first.x, z: first.z };
    await shot('ducks', pose(at, 48, 0.6, 0.4));
  }
  if (want('brush')) {
    await page.evaluate((p) => window.__game.setCamera(p), pose(beachAt, 420, -1.1, 0.75));
    if (device) {
      await page.getByTestId('tool-build').tap();
      await page.getByTestId('tool-parks').tap();
      await page.getByTestId('tool-beach').tap();
    } else {
      await page.getByTestId('tool-parks').click();
      await frames(2);
      await page.screenshot({ path: `${out}/parks.png` });
      await page.getByTestId('tool-beach').click();
    }
    const v = page.viewportSize();
    if (!device) await page.mouse.move(v.width * 0.52, v.height * Number(process.env.AT ?? 0.42));
    await shot('brush', null);
    if (!device) {
      await page.mouse.move(v.width * 0.5, v.height * 0.72);
      await shot('brushno', null);
      await page.keyboard.press('Escape');
    }
    await page.evaluate(() => window.__game.waitFrames(2));
    await page.getByTestId(device ? 'tool-select' : 'tool-select').click();
  }
  if (want('cards')) {
    for (const [name, at] of [
      ['card-pier', first],
      ['card-marina', marina],
      ['card-fishing', fishing],
      ['card-beach', sand],
    ]) {
      if (!at) continue;
      await page.evaluate((p) => window.__game.setCamera(p), pose(at, 260, -1.1, 0.7));
      await frames(3);
      const p = await page.evaluate((c) => window.__game.worldToScreen(c.x, c.z), at);
      if (device) await page.touchscreen.tap(p.x, p.y);
      else await page.mouse.click(p.x, p.y);
      await page.waitForTimeout(900);
      await shot(name, null);
      await page.keyboard.press('Escape');
    }
  }
  if (only?.includes('bench')) {
    // What it costs a frame: the same view with it shown and hidden by turns, the frame rate let go.
    await weather('heat', 1);
    await page.evaluate(() => window.__game.advance(1));
    for (const [name, at, distance, yaw, tilt] of [
      ['beach', beachAt, 150, -1.1, 0.5],
      ['shore', beachAt, 420, -1.1, 0.7],
      ['far', { x: 1024, z: 1024 }, 2300, 0, 0.9],
    ]) {
      // (Eleven in the morning each time: the clock runs while it is timed.)
      await hour(11);
      await page.evaluate((p) => window.__game.setCamera(p), pose(at, distance, yaw, tilt));
      await page.evaluate(() => window.__game.setSpeed(1));
      await page.waitForTimeout(2500);
      const ms = { shown: [], hidden: [] };
      const drawn = {};
      for (let k = 0; k < 14; k++) {
        const how = k % 2 ? 'hidden' : 'shown';
        await page.evaluate((v) => window.__game.showGroup('life', v), how === 'shown');
        await page.waitForTimeout(400);
        const r = await page.evaluate(() => window.__game.recordFrames(1500));
        ms[how].push(r.interval.reduce((a, b) => a + b, 0) / r.interval.length);
        const st = (await page.evaluate(() => window.__game.getState())).renderStats;
        drawn[how] = `${st.calls} calls, ${Math.round(st.triangles / 1000)}k triangles`;
      }
      await page.evaluate(() => window.__game.showGroup('life', true));
      // (The quietest turns: whatever else the machine is drawing only ever adds.)
      const mean = (a) => {
        const best = [...a].sort((x, y) => x - y).slice(0, 3);
        return (best.reduce((x, y) => x + y, 0) / best.length).toFixed(2);
      };
      const own = (await page.evaluate(() => window.__game.getWaterLife())).drawn;
      console.log(
        `bench ${name}: ${mean(ms.shown)} ms a frame with it, ${mean(ms.hidden)} without (${ms.shown.map((v) => v.toFixed(2))} / ${ms.hidden.map((v) => v.toFixed(2))}); its own work ${own.ms.toFixed(2)} ms · ${own.bathers} bathers, ${own.boats} boats · ${drawn.shown} / ${drawn.hidden}`,
      );
      await page.evaluate(() => window.__game.setSpeed(0));
    }
  }
  if (want('rain')) {
    await weather('rain', 0.9);
    await page.evaluate(() => window.__game.advance(2));
    await page.waitForTimeout(6000);
    await shot('rain', pose(beachAt, 150, -1.1, 0.5));
    await weather('clear');
  }
  if (want('night')) {
    await hour(22);
    await shot('night', pose({ x: (marina ?? first).x + 30, z: (marina ?? first).z + 40 }, 320, -1.2, 0.5));
    await shot('nightpier', pose(first, 95, first.angle + 2.2, 0.42));
  }
  if (want('winter')) {
    // On to January.
    for (let m = 0; m < 12; m++) {
      const month = await page.evaluate(async () => (await window.__game.getState()).date?.month);
      if (month === 0) break;
      await page.evaluate(() => window.__game.advance(1440));
    }
    await weather('snow', 0.8);
    await page.evaluate(() => window.__game.advance(600));
    await hour(13);
    await shot('winter', pose(beachAt, 190, -1.1, 0.5));
    if (marina) await shot('wintermarina', pose(marina, 170, marina.angle + 2.4, 0.5));
  }
  if (errors.length) console.log('ERRORS', errors.slice(0, 5).join('\n'));
} finally {
  await browser.close();
  try {
    process.kill(-server.pid);
  } catch {
    console.log(`(nothing was serving on ${port}: is the port taken?)`);
  }
}
