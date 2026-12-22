// Dev (City Life, "A ferry joins"): pictures of an island only a ferry reaches. Opens a city saved by
// `npx tsx scripts/dev/ferryisle.ts <seed> <months> --save town.citybloom` and shoots both shores, the pier at the
// rush hour, its card, a street's card over there, a storm with the boats in port, and the island cut off.
// Usage: npm run build:test && node scripts/dev/isleshot.mjs town.citybloom outDir
//   ONLY=both,pier,card,street,night,storm,cut   DIST=dist-test   PORT, QUALITY, METAL=0 for software
//   DEVICE=iphone[-landscape]
import { chromium, devices } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { clickMain } from './menu.mjs';

const [file, out] = process.argv.slice(2);
const only = process.env.ONLY?.split(',');
const want = (k) => !only || only.includes(k);
const port = process.env.PORT ?? '4197';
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
      : ['--use-angle=metal'],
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
  const frames = (n = 3) => page.evaluate((n) => window.__game.waitFrames(n), n);
  const hour = (h) =>
    page.evaluate(async (h) => {
      const g = window.__game;
      const now = ((await g.getState()).tick + 420) % 1440;
      await g.advance((h * 60 - now + 1440) % 1440 || 1);
    }, h);
  const weather = (kind, strength, hours) =>
    page.evaluate(
      ([kind, strength, hours]) =>
        window.__game.dispatch({ type: 'cheat', cheat: 'weather', kind, strength, hours }),
      [kind, strength, hours],
    );
  const look = async (x, z, distance, yaw, tilt) => {
    await page.evaluate((c) => window.__game.setCamera(c), { x, z, distance, yaw, tilt });
    await frames(3);
  };
  const shoot = async (name, wait = 1500) => {
    await page.waitForTimeout(wait);
    await frames(2);
    await page.screenshot({ path: `${out}/${name}.png` });
    console.log(name);
  };
  const press = async (x, z) => {
    const p = await page.evaluate(([x, z]) => window.__game.worldToScreen(x, z), [x, z]);
    if (device) await page.touchscreen.tap(p.x, p.y);
    else await page.mouse.click(p.x, p.y);
    await frames(3);
  };
  const { piers, over, boats } = await page.evaluate(() => ({
    piers: window.__game.getCivics().filter((c) => c.def === 'ferrypier'),
    ...window.__game.getRoadIslands(),
  }));
  console.log(`${piers.length} piers, ${over.length} roads by boat only, ${JSON.stringify(boats)}`);
  const [a, b] = [piers[0], piers[piers.length - 1]];
  const mid = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
  // Looking across the water from behind the first pier.
  const yaw = Math.atan2(a.x - b.x, a.z - b.z);
  const gap = Math.hypot(a.x - b.x, a.z - b.z);

  await weather('clear', 0, 100);
  await page.evaluate(() => window.__game.setSpeed(1));
  await hour(8.5);
  if (want('both')) {
    await look(mid.x, mid.z, Math.max(700, gap * 2), yaw, 0.75);
    await shoot('both', 4000);
  }
  if (want('pier')) {
    await look(b.x, b.z, 170, yaw + 0.6, 0.95);
    await shoot('pier', 6000);
  }
  if (want('card')) {
    await look(b.x, b.z, 300, yaw + 0.5, 0.7);
    await press(b.x, b.z);
    await shoot('card');
    await page.keyboard.press('Escape');
  }
  if (want('night')) {
    await hour(21);
    await look(mid.x, mid.z, Math.max(520, gap * 1.6), yaw, 0.9);
    await shoot('night', 3000);
  }
  if (want('storm')) {
    await hour(13);
    await weather('storm', 1, 5);
    await look(mid.x, mid.z, Math.max(420, gap * 1.4), yaw, 0.85);
    await shoot('storm', 9000);
    await page.evaluate(() => window.__game.setSpeed(0));
    await page.keyboard.press('j');
    await shoot('storm-advice');
    await page.keyboard.press('Escape');
    await page.evaluate(() => window.__game.advance(330));
    await weather('clear', 0, 100);
  }
  if (want('cut')) {
    await page.evaluate(() => window.__game.setSpeed(0));
    await page.evaluate(
      (id) => window.__game.dispatch({ type: 'bulldoze', target: { kind: 'civic', id } }),
      a.id,
    );
    await look(b.x, b.z, 700, yaw, 0.7);
    await page.keyboard.press('j');
    await shoot('cut');
  }
  if (errors.length) console.log(errors.slice(0, 5));
} finally {
  await browser.close();
  process.kill(-server.pid);
}
