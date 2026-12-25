// The pictures of What's new (src/client/news.ts), made from the game itself into public/news.
// Usage: npm run build:test && node scripts/dev/newsshots.mjs [out=public/news] [--only walk,inside,jobs,look,zoo]
//   [--dist dist-test] [--port 4512] [--zoo zoo.citybloom (npx tsx scripts/dev/zootown.ts zoo.citybloom)]
import { spawn } from 'node:child_process';
import { mkdirSync, statSync } from 'node:fs';
import { chromium } from 'playwright';
import { clickMain } from './menu.mjs';

const flag = (name, d) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : d;
};
const out = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'public/news';
const only = flag('only', 'walk,inside,jobs,look,zoo').split(',');
const PORT = Number(flag('port', '4512'));
mkdirSync(out, { recursive: true });
const args = ['vite', 'preview', '--outDir', flag('dist', 'dist-test'), '--host', '127.0.0.1'];
const server = spawn('npx', [...args, '--port', `${PORT}`, '--strictPort'], {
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
const browser = await chromium.launch({ args: ['--use-angle=metal'] });

/** A city on show at `hour`, with nothing of the interface over it. */
async function city(file, hour) {
  const page = await browser.newPage({ viewport: { width: 480, height: 320 }, deviceScaleFactor: 2 });
  page.on('pageerror', (e) => console.log('page error:', e.message));
  await page.addInitScript(() =>
    localStorage.setItem(
      'citybloom.settings',
      JSON.stringify({
        ...{ tips: false, graphicsChecked: true, crashReports: false, reportsNotice: true, streetCard: true },
        ...{ quality: 'high', shadows: true, drawDistance: 'medium' },
      }),
    ),
  );
  await page.goto(`http://127.0.0.1:${PORT}/`);
  await clickMain(page, 'main-load', { timeout: 120_000 });
  await Promise.all([page.waitForURL(/\?load=/), page.getByTestId('import-file').setInputFiles(file)]);
  await page.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'play', null, {
    timeout: 180_000,
  });
  await page.evaluate(async (h) => {
    const g = window.__game;
    g.setSpeed(0);
    const now = ((await g.getState()).tick + 7 * 60) % 1440;
    await g.advance((h * 60 - now + 1440) % 1440 || 1);
    g.setWeatherLook({ kind: 'clear', strength: 0 });
    g.setSpeed(1);
  }, hour);
  return page;
}
const bare = (page) =>
  page.addStyleTag({ content: '#ui > *, .street, .ins-over, .ins > *:not(canvas) { visibility: hidden }' });
const down = async (page, at, heading) => {
  await page.evaluate(async (s) => {
    const g = window.__game;
    const spot = s ?? g.street.spot(3);
    g.setCamera({ x: spot.x, z: spot.z, distance: 200, yaw: 0.4, tilt: 0 });
    await g.waitFrames(20);
    await g.street.goDown(spot);
  }, at);
  await page.waitForFunction(() => window.__game.street.now()?.phase === 'on', null, { timeout: 60_000 });
  if (at && heading !== undefined)
    await page.evaluate(([a, h]) => window.__game.street.put(a.x, a.z, h), [at, heading]);
};
const keep = async (page, name) => {
  await page.waitForTimeout(700);
  const path = `${out}/${name}.jpg`;
  await page.screenshot({ path, type: 'jpeg', quality: 58, scale: 'device' });
  console.log(name, `${Math.round(statSync(path).size / 1000)} kB`);
};

const Ashton = 'Saves/Ashton.citybloom';
const SCENES = {
  async walk() {
    const page = await city(Ashton, 11);
    await down(page);
    await bare(page);
    await page.keyboard.down('KeyW');
    await page.waitForTimeout(1600);
    await keep(page, 'walk');
    await page.close();
  },
  async inside() {
    const page = await city(Ashton, 13);
    const id = await page.evaluate(async () => {
      const g = window.__game;
      const shop = (await g.getBuildings()).find((b) => b.def.startsWith('C') && b.state === 1);
      g.goInside({ building: shop.id });
      return shop.def;
    });
    console.log('in a', id);
    await page.waitForFunction(() => window.__game.getInside()?.phase === 'open', null, { timeout: 60_000 });
    await bare(page);
    await page.waitForTimeout(1500);
    await keep(page, 'inside');
    await page.close();
  },
  async jobs() {
    const page = await city(Ashton, 14);
    await down(page);
    await page.evaluate(() => window.__game.street.takeJob('taxi'));
    await page.waitForTimeout(2500);
    await bare(page);
    await page.evaluate(() => window.__game.street.pilot(true));
    await page.waitForTimeout(3500);
    await keep(page, 'jobs');
    await page.close();
  },
  async look() {
    const page = await city(Ashton, 11);
    await down(page);
    await page.evaluate(() => {
      const s = window.__game.street;
      const list = [...s.look().list];
      list[12] = 5;
      s.look(list);
    });
    await bare(page);
    // Round to their face.
    await page.mouse.move(120, 160);
    await page.mouse.down();
    await page.mouse.move(420, 150, { steps: 8 });
    await page.mouse.up();
    await page.keyboard.down('KeyH');
    await page.waitForTimeout(400);
    await keep(page, 'look');
    await page.close();
  },
  async zoo() {
    const page = await city(flag('zoo', 'zoo.citybloom'), 11);
    const at = await page.evaluate(async () => {
      const gate = (await window.__game.getCivics()).find((c) => c.def === 'zoogate');
      return { x: gate.x, z: gate.z };
    });
    await page.evaluate(
      ({ x, z }) => window.__game.setCamera({ x, z, distance: 150, yaw: 0.6, tilt: 0.1 }),
      at,
    );
    await bare(page);
    await page.waitForTimeout(1500);
    await keep(page, 'zoo');
    await page.close();
  },
};
let bad = 0;
for (const name of only)
  await SCENES[name]().catch((e) => {
    bad++;
    console.log(name, 'did not come out:', String(e).split('\n')[0]);
  });
await browser.close();
process.exit(bad ? 1 : 0);
