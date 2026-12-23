// Dev: City Life's pictures for the README, and `docs/screenshots/city-life.jpg`, the tall sheet that shows a
// friend at a glance what is new. Every picture on it is the game's own, taken here in the town the playthrough
// grew (`e2e/life-finale.spec.ts` leaves it in test-results/life-finale), played on through the rest of its year.
// Usage: npm run build:e2e && node scripts/dev/citylifesheet.mjs [town.citybloom] [out dir] [--only sheet]
//   env DIST (dist-e2e), PORT (4188), ANGLE (metal on a Mac, else swiftshader); no window is opened.
import { chromium, devices } from '@playwright/test';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { clickMain } from './menu.mjs';

const args = process.argv.slice(2).filter((a, i, all) => !a.startsWith('--') && all[i - 1] !== '--only');
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;
const town = args[0] ?? 'test-results/life-finale/biscuit-bay.citybloom';
const out = args[1] ?? 'docs/screenshots';
const raw = process.env.RAW ?? 'test-results/life-sheet';
const PORT = Number(process.env.PORT ?? 4188);
const ANGLE = process.env.ANGLE ?? (process.platform === 'darwin' ? 'metal' : 'swiftshader');
const MOST = 400 * 1024;
mkdirSync(raw, { recursive: true });

const base = `http://localhost:${PORT}/CityBloom/`;
const server = spawn('node', ['e2e/serve.mjs', process.env.DIST ?? 'dist-e2e', String(PORT), '/CityBloom/'], {
  stdio: 'ignore',
});
await new Promise((r) => setTimeout(r, 800));
const browser = await chromium.launch({ args: [`--use-angle=${ANGLE}`, '--enable-unsafe-swiftshader'] });

/** The town open on a page of its own, the clock stood still. */
async function open(options, settings) {
  const ctx = await browser.newContext(options);
  const page = await ctx.newPage();
  const tap = !!options.hasTouch;
  await page.addInitScript(
    (s) => localStorage.setItem('citybloom.settings', JSON.stringify(s)),
    { tips: false, graphicsChecked: true, reportsNotice: true, autosaveMinutes: 0, timelapse: false, ...settings },
  );
  await page.goto(base);
  await clickMain(page, 'main-load', { tap });
  await Promise.all([page.waitForURL(/\?load=/), page.getByTestId('import-file').setInputFiles(town)]);
  await page.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'play', null, {
    timeout: 180_000,
  });
  const g = (f, a) => page.evaluate(f, a);
  await g(() => window.__game.setSpeed(0));
  const it = {
    page,
    g,
    send: (cmd) =>
      g(async (cmd) => {
        const r = await window.__game.dispatch(cmd);
        if (!r.ok) throw new Error(`${cmd.type}: ${r.reason}`);
      }, cmd),
    weather: (kind, strength, hours) => it.send({ type: 'cheat', cheat: 'weather', kind, strength, hours }),
    /** On to the next `month` (0 = January) at `hour`, a few hours at a time so each paper has its picture. */
    async playTo(month, hour) {
      const t = (await g(async () => (await window.__game.getState()).tick)) + 420;
      const into = Math.round(hour * 60) - (t % 1440);
      let months = (((month - (Math.floor(t / 1440) + 2)) % 12) + 12) % 12;
      if (months === 0 && into < 0) months = 12;
      for (let left = months * 1440 + into; left > 0; left -= 180) {
        await g((n) => window.__game.advance(n), Math.min(left, 180));
        await g(() => window.__game.waitFrames(1));
      }
    },
    /** Run the clock until `ready` (the crowd is out, a rocket has burst), then hold it. */
    async live(ready, arg) {
      await g(() => window.__game.setSpeed(1));
      await page.waitForFunction(ready, arg, { timeout: 60_000 });
      await g(() => window.__game.setSpeed(0));
    },
    look: async (cam) => {
      await g((c) => window.__game.setCamera(c), cam);
      await g(() => window.__game.waitFrames(20));
    },
    /** Words and buttons off, or on. */
    ui: (on) =>
      g((on) => {
        document.getElementById('ui').style.visibility = on ? '' : 'hidden';
        for (const k of ['icons', 'zones']) window.__game.showGroup(k, on);
      }, on),
    shot: async (name, o = {}) => {
      await g(() => window.__game.waitFrames(4));
      await page.screenshot({ path: `${raw}/${name}.png`, animations: 'disabled', ...o });
      console.log(name);
    },
    civic: (def) => g((def) => window.__game.getCivics().find((c) => c.def === def), def),
    quiet: async () => {
      const banner = page.getByTestId('milestone-banner');
      while (await banner.count()) await banner.click({ timeout: 2_000 }).catch(() => undefined);
      await page.waitForFunction(() => !document.querySelector('[data-testid=toast]'), null, { timeout: 60_000 });
    },
  };
  return it;
}

const HOT = ['heat', 1, 30];
const FINE = ['clear', 0, 60];

async function laptop() {
  const t = await open(
    { viewport: { width: 1600, height: 1000 } },
    { quality: 'high', shadows: true, drawDistance: 'far' },
  );
  const { page, g } = t;
  const at = await t.civic('plaza');
  const ground = await t.civic('stadium');
  for (const festival of ['midsummer', 'newyear'])
    await t.send({ type: 'setFestival', festival, size: 'big', at: at.id });

  // July, the hottest day of the year: the bay, the beach and the street fair.
  await t.playTo(6, 9);
  await t.weather(...HOT);
  await t.playTo(6, 14.2);
  await t.ui(false);
  await t.look({ x: 430, z: 1400, distance: 520, yaw: 3.3, tilt: 0.85 });
  await t.shot('town');
  await t.look({ x: 360, z: 1412, distance: 130, yaw: 2.6, tilt: 0.9 });
  await t.shot('beach');
  await t.playTo(6, 17);
  await t.look({ x: at.x, z: at.z, distance: 105, yaw: 0.4, tilt: 0.72 });
  await t.live(() => window.__game.getFestivals().then((f) => f.drawn.crowd > 60));
  await t.shot('fair');

  // The people followed, with the last page of a diary.
  await t.ui(true);
  await t.quiet();
  await page.getByTestId('open-people').click();
  await page.getByTestId('people-open').first().click();
  await page.getByTestId('people-diary').waitFor();
  await t.shot('diary');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');

  // November: the last match of the season, under the lights.
  await t.playTo(10, 18);
  await t.weather(...FINE);
  await t.playTo(10, 19.6);
  await t.ui(false);
  await t.look({ x: ground.x, z: ground.z, distance: 230, yaw: 0.5, tilt: 0.62 });
  await t.live(() => window.__game.getFestivals().then((f) => f.drawn.stands > 200));
  await t.shot('final');

  // New Year over the rooftops.
  await t.playTo(0, 12);
  await t.weather(...FINE);
  await t.playTo(0, 21.5);
  await t.look({ x: 330, z: 1350, distance: 420, yaw: -0.2, tilt: 1.08 });
  await t.live(() => window.__game.getFestivals().then((f) => f.drawn.sparks > 900));
  await t.shot('night');
  await t.ui(true);
  await g(() => window.__game.setSpeed(0));
  await page.context().close();
}

try {
  if (only !== 'sheet') await laptop();
  if (!existsSync(town)) throw new Error(`no town at ${town}`);
} finally {
  await browser.close();
  server.kill();
}
void [out, devices, MOST, readFileSync, statSync];
