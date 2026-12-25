// The pictures of What's new (src/client/news.ts), made from the game itself into public/news.
// Usage: npm run build:test && node scripts/dev/newsshots.mjs [out=public/news] [--only walk,inside,jobs,look,zoo,park]
//   [--dist dist-test] [--port 4512] [--zoo zoo.citybloom (npx tsx scripts/dev/zootown.ts zoo.citybloom)]
import { spawn } from 'node:child_process';
import { mkdirSync, statSync } from 'node:fs';
import { chromium } from 'playwright';
import { clickMain } from './menu.mjs';

const flag = (name, d) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : d;
};
/** The browser, the page's address, and where the pictures go. */
let [browser, base, out] = [null, '', 'public/news'];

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
  await page.goto(base);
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
/** Nothing of the interface over it, nor any street's name. */
const bare = (page) =>
  page.addStyleTag({
    content:
      '#ui *, #ui ~ *, .street-names, .road-names { visibility: hidden } #ui .ins, #ui .ins-canvas, #ui .ins-canvas canvas { visibility: visible }',
  });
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
const keep = async (page, name, quality = 46) => {
  await page.waitForTimeout(700);
  const path = `${out}/${name}.jpg`;
  await page.screenshot({ path, type: 'jpeg', quality, scale: 'device' });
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
    await page.waitForTimeout(1000);
    // Nearer: the room fills the picture.
    await page.mouse.move(240, 190);
    for (let k = 0; k < 5; k++) {
      await page.mouse.wheel(0, -160);
      await page.waitForTimeout(120);
    }
    await page.waitForTimeout(700);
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
    await page.waitForTimeout(1800);
    await keep(page, 'jobs');
    await page.close();
  },
  async look() {
    const page = await city(Ashton, 11);
    await down(page);
    await page.evaluate(() => {
      const s = window.__game.street;
      const list = [...s.look().list];
      // (`SLOTS` in src/look/look.ts, `SUITS` in wardrobe.ts: the dinosaur, with no hat and no bag.)
      [list[4], list[13], list[15]] = [0, 0, 2];
      s.look(list);
      const me = s.now();
      s.put(me.x - 6, me.z, me.heading);
    });
    await bare(page);
    // Round to their face, and a wave.
    await page.keyboard.down('KeyE');
    await page.waitForTimeout(1450);
    await page.keyboard.up('KeyE');
    await page.keyboard.press('KeyV');
    await page.waitForTimeout(500);
    await keep(page, 'look');
    await page.close();
  },
  async zoo() {
    const page = await city(flag('zoo', 'zoo.citybloom'), 11);
    const at = await page.evaluate(async () => {
      const all = (await window.__game.getCivics()).filter((c) => c.def.startsWith('zoo'));
      const gate = all.find((c) => c.def === 'zoogate');
      const mid = (k) => all.reduce((sum, c) => sum + c[k], 0) / all.length;
      return { x: (gate.x + mid('x')) / 2, z: (gate.z + mid('z')) / 2 };
    });
    await page.evaluate(
      ({ x, z }) => window.__game.setCamera({ x, z, distance: 100, yaw: 3.9, tilt: 0.25 }),
      at,
    );
    await page.evaluate(() => window.__game.showGroup('icons', false));
    await bare(page);
    await page.waitForTimeout(1500);
    await keep(page, 'zoo', 32);
    await page.close();
  },
  /** Built through the tool itself, with room for its buttons; then a small window again. */
  async park() {
    const page = await city('Saves/Town20k.citybloom', 13);
    await page.setViewportSize({ width: 1280, height: 800 });
    const park = () => page.evaluate(() => window.__game.getPark());
    const press = (id) => page.getByTestId(id).click();
    const until = (f, arg) => page.waitForFunction(f, arg, { timeout: 30_000 });
    await page.evaluate(async () => {
      const g = window.__game;
      await g.dispatch({ type: 'cheat', cheat: 'unlockAll' });
      await g.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 3_000_000 });
    });
    await press('tool-parks');
    await press('tool-park');
    search: for (let y = 240; y < 640; y += 26)
      for (let x = 320; x < 1100; x += 60) {
        await page.mouse.move(x, y);
        await page.waitForTimeout(110);
        const gate = (await park()).tool?.gate;
        if (gate?.ok && gate.squares >= 30) break search;
      }
    await page.mouse.down();
    await page.mouse.up();
    await until(() => window.__game.getPark().then((p) => p.things.length === 1));
    for (const [tab, id] of [
      ['rides', 'carousel'],
      ['rides', 'wheel'],
      ['stalls', 'icecream'],
      ['coasters', 'dipper'],
      ['rides', 'teacups'],
      ['stalls', 'balloons'],
      ['rides', 'ship'],
    ]) {
      const n = (await park()).things.length;
      await press(`park-tab-${tab}`);
      await press(`park-${id}`);
      const more = page.getByTestId('tool-question-yes');
      await until(() => window.__game.getPark().then((p) => p.tool?.said || document.querySelector('[data-testid=tool-question]'))); // prettier-ignore
      if (await more.isVisible()) await more.click();
      await until(() => window.__game.getPark().then((p) => p.tool?.said?.ok));
      await press('park-build');
      await until((k) => window.__game.getPark().then((p) => p.things.length > k), n);
      if ((await park()).tool?.hand) await page.keyboard.press('Escape');
    }
    await press('tool-select');
    await page.setViewportSize({ width: 480, height: 320 });
    await page.waitForTimeout(6000);
    const { mid } = await park();
    await page.evaluate(
      ([m, by, far, tilt]) => {
        window.__game.showGroup('icons', false);
        window.__game.setCamera({ x: m.x, z: m.z, distance: far, yaw: m.open + by, tilt });
      },
      [mid, ...flag('pose', '0.35,112,0.1').split(',').map(Number)],
    );
    await until(() => window.__game.getPark().then((p) => !p.drawn.waiting));
    await bare(page);
    await page.waitForTimeout(1500);
    await keep(page, 'park', 26);
    await page.close();
  },
};
/** Take these pictures with a browser of the caller's, from a test build served at `at`. */
export async function shoot(b, at, names, folder) {
  [browser, base, out] = [b, at, folder];
  mkdirSync(out, { recursive: true });
  let bad = 0;
  for (const name of names)
    await SCENES[name]().catch((e) => {
      bad++;
      console.log(name, 'did not come out:', String(e).split('\n')[0]);
    });
  return bad;
}

if (process.argv[1]?.endsWith('newsshots.mjs')) {
  const folder = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : out;
  const only = flag('only', 'walk,inside,jobs,look,zoo,park').split(',');
  const PORT = Number(flag('port', '4512'));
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
  const own = await chromium.launch({ args: ['--use-angle=metal'] });

  const bad = await shoot(own, `http://127.0.0.1:${PORT}/`, only, folder);
  await own.close();
  process.exit(bad ? 1 : 0);
}
