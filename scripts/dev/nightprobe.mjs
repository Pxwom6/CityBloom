// Dev (polish): how bright the town is on screen by hour and by the camera's height, with pictures.
// Usage: a dev server or a served test build, then
//   node scripts/dev/nightprobe.mjs <out dir> [--url http://localhost:4200/] [--hours 13,19.65,22] [--at 110,380,760,2000]
//     [--quality high] [--tone 1.5]
// `lum` is the mean brightness of the finished frame, 0 to 255. Drawn headless (a Mac's graphics chip).
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const args = process.argv.slice(2);
const out = args.find((a) => !a.startsWith('--')) ?? 'test-results/night';
const opt = (n, d) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : d);
const hours = opt('hours', '13,18.5,19.65,21,1').split(',').map(Number);
const heights = opt('at', '110,380,760,2000').split(',').map(Number);
const tone = Number(opt('tone', '1'));
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  args:
    process.platform === 'darwin'
      ? ['--use-angle=metal']
      : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist'],
});
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.addInitScript(
    (quality) =>
      localStorage.setItem(
        'citybloom.settings',
        JSON.stringify({ graphicsChecked: true, reportsNotice: true, tips: false, quality }),
      ),
    opt('quality', 'high'),
  );
  await page.goto(`${opt('url', 'http://localhost:4200/')}?paused=1&seed=${opt('seed', 'night')}`);
  await page.waitForFunction(() => window.__game?.ready === true, null, { timeout: 60_000 });
  const cz = await page.evaluate(async () => {
    const g = window.__game;
    const z = (await g.getState()).highwayZ;
    const road = (road, points) => g.dispatch({ type: 'buildRoad', road, points });
    await road('avenue', [
      { x: 24, z },
      { x: 504, z },
    ]);
    for (const x of [120, 216, 312, 408])
      await road('street', [
        { x, z: z - 160 },
        { x, z: z + 160 },
      ]);
    const brush = (zone, a, b, radius) =>
      g.dispatch({ type: 'zone', zone, area: { kind: 'brush', points: [a, b], radius } });
    await brush('R', { x: 44, z: z - 100 }, { x: 504, z: z - 100 }, 70);
    await brush('C', { x: 44, z: z + 20 }, { x: 504, z: z + 20 }, 22);
    await brush('R', { x: 44, z: z + 90 }, { x: 264, z: z + 90 }, 50);
    await brush('I', { x: 284, z: z + 110 }, { x: 504, z: z + 110 }, 50);
    await g.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    await g.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 200_000 });
    for (const def of ['wind', 'wind', 'wind', 'pump', 'septic'])
      await g.placeCivic(def, { x: 300, z: z + 170 }).catch(() => null);
    await g.advance(3 * 1440);
    g.setWeatherLook({ overcast: 0, rain: 0, snowfall: 0, fog: 0, haze: 0, snow: 0 });
    return z;
  });
  if (tone !== 1) await page.evaluate((k) => window.__game.setTone('neutral', k), tone);
  for (const h of hours) {
    await page.evaluate(async (h) => {
      const g = window.__game;
      const now = (((await g.getState()).tick + 420) % 1440) / 60;
      await g.advance(Math.round(((h - now + 24) % 24) * 60));
    }, h);
    const row = [];
    for (const distance of heights) {
      await page.evaluate(
        ([z, distance]) =>
          window.__game.setCamera({ x: 264, z, distance, yaw: 0.35, tilt: distance > 1500 ? 0.3 : 0.45 }),
        [cz, distance],
      );
      await page.evaluate(() => window.__game.waitFrames(6));
      const s = await page.evaluate(() => window.__game.frameStats());
      row.push(`${distance} m ${(s.lum * 255).toFixed(0)}`);
      await page.screenshot({ path: `${out}/h${h}-${distance}.png`, scale: 'css' });
    }
    console.log(`${String(h).padStart(5)} h: ${row.join('   ')}`);
  }
} finally {
  await browser.close();
}
