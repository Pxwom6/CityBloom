// Dev (docs/plans/zoo.md): pictures of a zoo, by day and by night, with its row of pieces and its cards.
// Usage: npx tsx scripts/dev/zootown.ts zoo.citybloom && npx vite build --mode test --outDir dist-zoo
//        node scripts/dev/zooshot.mjs zoo.citybloom outDir
//   ONLY=above,gate,far,night,row,card,swap,pens,<animal>…,cost (frame times with and without what moves)   HOUR=11   QUALITY=high|medium|low|phone   DIST=dist-zoo
//   PORT=4211   DEVICE=iphone|iphone-landscape   GPU: Metal, headless (METAL=0 for software)   BARE=1 no interface
import { chromium, devices } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { clickMain } from './menu.mjs';

const [file, out] = process.argv.slice(2);
const only = process.env.ONLY?.split(',');
const want = (k) => !only || only.includes(k);
const port = process.env.PORT ?? '4211';
const quality = process.env.QUALITY ?? 'high';
const HOUR = Number(process.env.HOUR ?? 11);
mkdirSync(out, { recursive: true });
const server = spawn(
  'npx',
  [
    'vite',
    'preview',
    '--outDir',
    process.env.DIST ?? 'dist-zoo',
    '--port',
    port,
    '--strictPort',
    '--host',
    '127.0.0.1',
  ],
  { stdio: 'ignore', detached: true },
);
for (let k = 0; k < 300; k++) {
  if (
    await fetch(`http://127.0.0.1:${port}/`).then(
      (r) => r.ok,
      () => false,
    )
  )
    break;
  await new Promise((r) => setTimeout(r, 200));
}
const browser = await chromium.launch({
  args:
    process.env.METAL === '0'
      ? ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist']
      : [
          '--use-angle=metal',
          ...(only?.includes('cost') ? ['--disable-gpu-vsync', '--disable-frame-rate-limit'] : []),
        ],
});
const device = process.env.DEVICE;
const { defaultBrowserType: _no, ...phone } = device
  ? devices[device.includes('landscape') ? 'iPhone 13 landscape' : 'iPhone 13']
  : {};
if (device?.includes('landscape')) phone.viewport = { width: 844, height: 390 };
try {
  const page = await browser.newPage(device ? phone : { viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e.stack ?? e)));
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
  await page.goto(`http://127.0.0.1:${port}/`);
  await clickMain(page, 'main-load', { timeout: 120_000 });
  await Promise.all([page.waitForURL(/\?load=/), page.getByTestId('import-file').setInputFiles(file)]);
  await page.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'play', null, {
    timeout: 180_000,
  });
  if (process.env.BARE) await page.addStyleTag({ content: '#ui { visibility: hidden !important; }' });
  const frames = (n = 3) => page.evaluate((n) => window.__game.waitFrames(n), n);
  await page.evaluate(() => {
    window.__game.setWeatherLook?.({ kind: 'clear', strength: 0 });
  });
  const hour = (h) =>
    page.evaluate(async (h) => {
      const g = window.__game;
      const now = ((await g.getState()).tick + 420) % 1440;
      await g.advance((h * 60 - now + 1440) % 1440 || 1);
    }, h);
  await page.waitForFunction(() => window.__game.getZoo().drawn.animals >= 0);
  const civ = (await page.evaluate(() => window.__game.getCivics())).filter((c) => c.def.startsWith('zoo'));
  const gate = civ.find((c) => c.def === 'zoogate');
  const mid = civ.reduce((a, c) => ({ x: a.x + c.x / civ.length, z: a.z + c.z / civ.length }), {
    x: 0,
    z: 0,
  });
  // The way the gate looks: a building's front is −z of its own space.
  const face = (c) => -c.angle + (c.side === 1 ? Math.PI : 0);
  const pose = (at, distance, yaw, tilt) => ({ x: at.x, z: at.z, distance, yaw, tilt });
  const shot = async (name, at, wait = 8, live = 2500) => {
    if (at) await page.evaluate((p) => window.__game.setCamera(p), at);
    await frames(wait);
    // The clock runs a moment, so that everybody is about their day.
    await page.evaluate(() => window.__game.setSpeed(1));
    await page.waitForTimeout(live);
    await page.evaluate(() => window.__game.setSpeed(0));
    await frames(2);
    await page.screenshot({ path: `${out}/${name}.png` });
    const z = await page.evaluate(() => window.__game.getZoo());
    console.log(name, JSON.stringify(z.drawn));
  };
  const front = face(gate) + Math.PI;
  await hour(HOUR);
  console.log(JSON.stringify((await page.evaluate(() => window.__game.getZoo())).summary));
  if (want('gate')) await shot('gate', pose(gate, 62, front + 0.35, 0.1));
  if (want('above')) await shot('above', pose(mid, 185, front + 0.5, 0.35));
  if (want('far')) await shot('far', pose(mid, 520, front + 0.5, 0.35));
  for (const c of civ) {
    const animal = c.def.startsWith('zoo_') ? c.def.slice(4) : c.def === 'zoogate' ? '' : c.def;
    if (!animal || !(only?.includes(animal) || only?.includes('pens'))) continue;
    await shot(animal, pose(c, c.def.startsWith('zoo_') ? 46 : 32, front + 0.45, 0.22));
  }
  // What the animals and the visitors cost a frame, against the same view without them: by turns, six times.
  if (only?.includes('cost'))
    for (const [name, at] of [
      ['the whole zoo', pose(mid, 230, front + 0.5, 0.35)],
      ['one enclosure', pose(civ.find((c) => c.def === 'zoo_flamingo') ?? mid, 46, front + 0.45, 0.22)],
    ]) {
      await page.evaluate((p) => window.__game.setCamera(p), at);
      await page.evaluate(() => window.__game.setSpeed(1));
      await frames(10);
      const seen = { with: [], without: [] };
      for (let k = 0; k < 6; k++)
        for (const on of [true, false]) {
          const s = await page.evaluate(async (on) => {
            window.__game.showGroup('zoo', on);
            await window.__game.waitFrames(5);
            return window.__game.recordFrames(1500);
          }, on);
          seen[on ? 'with' : 'without'].push(...s.interval);
        }
      await page.evaluate(() => window.__game.showGroup('zoo', true));
      const say = (a) => {
        a.sort((x, y) => x - y);
        return `${(a.reduce((n, x) => n + x, 0) / a.length).toFixed(2)} ms a frame, middle ${a[a.length >> 1].toFixed(2)}, p95 ${a[Math.floor(a.length * 0.95)].toFixed(2)} (${a.length})`;
      };
      const { drawn } = await page.evaluate(() => window.__game.getZoo());
      console.log(`${name}: with ${say(seen.with)}; without ${say(seen.without)}`, JSON.stringify(drawn));
      await page.evaluate(() => window.__game.setSpeed(0));
    }
  if (want('row')) {
    if (device) await page.getByTestId('tool-build').tap();
    if (device) await page.getByTestId('tool-zoo').tap();
    else {
      await page.getByTestId('tool-parks').click();
      await page.getByTestId('tool-zoo').click();
    }
    await page.getByTestId('zoo-options').waitFor();
    await shot('row', pose(mid, 185, front + 0.5, 0.35));
    if (device) await page.getByTestId('tool-select').tap();
    else await page.keyboard.press('Escape');
  }
  const pick = async (c) => {
    await page.evaluate((p) => window.__game.setCamera(p), pose(c, 90, front + 0.4, 0.3));
    await frames(4);
    const p = await page.evaluate(([x, z]) => window.__game.worldToScreen(x, z), [c.x, c.z]);
    if (device) await page.touchscreen.tap(p.x, p.y);
    else await page.mouse.click(p.x, p.y);
    await page.getByTestId('zoo-section').waitFor();
  };
  const lion = civ.find((c) => c.def === 'zoo_lion') ?? civ.find((c) => c.def.startsWith('zoo_'));
  if (want('card') || want('swap')) {
    await pick(lion);
    if (want('card')) await shot('card');
    if (want('swap')) {
      await page.getByTestId('zoo-swap').click();
      await shot('swap');
    }
  }
  if (want('night')) {
    await hour(22);
    await shot('night', pose(mid, 150, front + 0.5, 0.35));
    const el = civ.find((c) => c.def === 'zoo_elephant') ?? lion;
    await shot('asleep', pose(el, 44, front + 0.45, 0.22));
  }
  if (errors.length) console.log('ERRORS', errors.slice(0, 5));
} finally {
  await browser.close();
  process.kill(-server.pid);
}
