// Dev (City Life): festivals and match days, in the 20,000 town with a city park, a plaza and a stadium
// (`npx tsx scripts/dev/festivaltown.ts town.citybloom`, which also prints where each stands).
// Usage: npm run build:test && GPU=1 node scripts/dev/festivalshot.mjs town.citybloom outDir [scene …]
// Env DEVICE=phone|land: an iPhone 13, upright or sideways. `ui@15` is the City panel's Festivals tab, top to bottom.
//   scene: festival:size:place@hour[:distance[:yaw[:tilt[:age]]]], as harvest:big:park_large@20:90 (`age`: hours it has been open);
//   a place alone (`park_large@12`)
//   shoots it with nothing on, and `sand@13` the middle of the beach; `match@15.5` the stadium on a match day; `ui`, `ui-phone`, `ui-land` the City panel's tab.
// Env: GPU=1 (headed Chrome on the GPU), QUALITY, PORT=4287, URL=http://localhost:4274/ (a dev server in place of dist-test),
//   BENCH=2500 (ms a sample: the frame cap off, each scene's frame time with the festival shown and hidden, in turn),
//   SETTINGS='{"reduceFlashes":true}', INIT='js run first', SAY='js whose answer is printed after each', FRAMES=20 (drawn after the hour is reached).
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { clickMain } from './menu.mjs';
import { devices } from 'playwright';
import { launchBrowser, QUALITY, SHADOWS } from './gpuLaunch.mjs';

const [file, out, ...scenes] = process.argv.slice(2);
if (!file || !out)
  throw new Error('usage: node scripts/dev/festivalshot.mjs town.citybloom outDir [scene …]');
mkdirSync(out, { recursive: true });
const PORT = Number(process.env.PORT ?? 4287);
const url = process.env.URL ?? `http://localhost:${PORT}/`;
const server = process.env.URL
  ? null
  : spawn('npx', ['vite', 'preview', '--outDir', 'dist-test', '--port', String(PORT), '--strictPort'], {
      stdio: 'ignore',
      detached: true,
    });
if (server) await new Promise((r) => setTimeout(r, 1800));
const BENCH = Number(process.env.BENCH ?? 0);
const browser = await launchBrowser(
  BENCH
    ? {
        channel: 'chrome',
        headless: false,
        args: [
          '--disable-gpu-vsync',
          '--disable-frame-rate-limit',
          '--disable-backgrounding-occluded-windows',
          '--disable-renderer-backgrounding',
        ],
      }
    : {},
);
try {
  const { defaultBrowserType: _, ...phone } =
    devices[process.env.DEVICE === 'land' ? 'iPhone 13 landscape' : 'iPhone 13'];
  const context = await browser.newContext(
    process.env.DEVICE ? phone : { viewport: { width: 1280, height: 800 } },
  );
  const page = await context.newPage();
  page.on('console', (m) => m.type() === 'error' && console.log('console error:', m.text()));
  page.on('pageerror', (e) => console.log('page error:', e.stack ?? String(e)));
  await page.addInitScript((p) => localStorage.setItem('citybloom.settings', JSON.stringify(p)), {
    tips: false,
    graphicsChecked: true,
    quality: QUALITY,
    shadows: SHADOWS,
    drawDistance: 'medium',
    ...JSON.parse(process.env.SETTINGS ?? '{}'),
  });
  await page.goto(url);
  await clickMain(page, 'main-load');
  await Promise.all([page.waitForURL(/\?load=/), page.getByTestId('import-file').setInputFiles(file)]);
  await page.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'play', null, {
    timeout: 180_000,
  });
  await page.evaluate(() => {
    const g = window.__game;
    g.setSpeed(0);
    g.showGroup('icons', false);
    g.setWeatherLook({ season: [0, 1, 0, 0], kind: 'clear', strength: 0, snow: 0, wet: 0 });
  });
  if (process.env.INIT) await page.evaluate(process.env.INIT);
  if (!scenes.some((s) => s.startsWith('ui')))
    await page.addStyleTag({ content: '#ui { visibility: hidden !important; }' });
  const toHour = (hour) =>
    page.evaluate(async (hour) => {
      const g = window.__game;
      const { tick } = await g.getState();
      const now = ((tick + 420) % 1440) / 60;
      const d = Math.round(((((hour - now) % 24) + 24) % 24) * 60);
      if (d > 0) await g.advance(d);
    }, hour);
  const frames = Number(process.env.FRAMES ?? 20);
  let k = 0;
  for (const scene of scenes) {
    const [what, rest = ''] = scene.split('@');
    const [hour, distance = '95', yaw = '0.7', tilt = '0.95', age = '0.7'] = rest.split(':');
    const [fest, size, place] =
      what.includes(':') && !what.startsWith('ui') ? what.split(':') : [null, null, what];
    if (what === 'match') {
      // On to a match day, then to the hour.
      await page.evaluate(async () => {
        const g = window.__game;
        for (let h = 0; h < 80 && !(await g.getFestivals()).summary?.match; h++) await g.advance(60);
      });
    }
    if (what.startsWith('ui')) {
      // (`ui:1@15`: a month on.)
      for (let m = 0; m < Number(what.split(':')[1] ?? 0); m++)
        await page.evaluate(() => window.__game.advance(1440));
      await toHour(Number(hour));
      await page.evaluate(() => document.querySelector('[data-testid="more-open"]')?.click());
      const tap = (id) => page.evaluate((id) => document.querySelector(`[data-testid="${id}"]`)?.click(), id);
      if (!(await page.getByTestId('city-panel').count())) await tap('open-city');
      await page.waitForTimeout(500);
      await tap('city-tab-festivals');
      await page.getByTestId('festivals-tab').waitFor();
      await page.waitForTimeout(700);
      const name = `${what.replace(':', '')}-${process.env.DEVICE ?? 'laptop'}-${String(hour).replace('.', '-')}`;
      const steps = await page.evaluate(() => {
        const el = document.querySelector('[data-testid="festivals-tab"]').closest('.advisors-list');
        return Math.ceil(el.scrollHeight / Math.max(1, el.clientHeight - 30));
      });
      for (let i = 0; i < Math.min(6, steps); i++) {
        await page.evaluate((i) => {
          const el = document.querySelector('[data-testid="festivals-tab"]').closest('.advisors-list');
          el.scrollTop = i * (el.clientHeight - 30);
        }, i);
        await page.waitForTimeout(150);
        await page.screenshot({ path: `${out}/${name}-${i + 1}.png` });
      }
      console.log(`${out}/${name}-*.png (${steps})`);
      continue;
    }
    if (fest) {
      await toHour(Number(hour) - Number(age));
      const r = await page.evaluate(
        async ({ fest, size, place }) => {
          const g = window.__game;
          const at = (await g.getCivics()).filter((c) => c.def === place).at(-1);
          await g.dispatch({ type: 'cheat', cheat: 'unlockAll' });
          await g.dispatch({ type: 'setFestival', festival: fest, size, at: at?.id ?? null });
          return g.dispatch({ type: 'cheat', cheat: 'festival', festival: fest, size });
        },
        { fest, size, place },
      );
      if (!r.ok) console.log(`${scene}: ${r.reason}`);
      await toHour(Number(hour));
    } else await toHour(Number(hour));
    await page.evaluate(
      async ({ place, distance, yaw, tilt, frames }) => {
        const g = window.__game;
        const c =
          place === 'sand'
            ? (await g.getWaterLife()).sand
            : (await g.getCivics()).filter((c) => c.def === place).at(-1);
        if (c) g.setCamera({ x: c.x, z: c.z, distance, yaw, tilt });
        g.setSpeed(1);
        await g.waitFrames(frames);
      },
      {
        place: what === 'match' ? 'stadium' : place,
        distance: Number(distance),
        yaw: Number(yaw),
        tilt: Number(tilt),
        frames,
      },
    );
    const f = `${out}/${String(++k).padStart(2, '0')}-${scene.replace(/[:@.]/g, '-')}.png`;
    await page.screenshot({ path: f });
    const said = await page.evaluate(async () => {
      const g = window.__game;
      g.setSpeed(0);
      return JSON.stringify((await g.getFestivals()).drawn);
    });
    console.log(f, said);
    if (BENCH) {
      const r = await page.evaluate(async (ms) => {
        const g = window.__game;
        const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
        const p95 = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length * 0.95)];
        const runs = { on: [], off: [], onWork: [], offWork: [] };
        for (let k = 0; k < 4; k++)
          for (const on of k % 2 ? [false, true] : [true, false]) {
            g.showGroup('life', on);
            await g.waitFrames(20);
            const s = await g.recordFrames(ms);
            runs[on ? 'on' : 'off'].push(...s.interval);
            runs[on ? 'onWork' : 'offWork'].push(...s.work);
          }
        g.showGroup('life', true);
        await g.waitFrames(3);
        const passes = g.passBreakdown().find((x) => x.name === 'life');
        const f = (a) => `${mean(a).toFixed(2)} (95th ${p95(a).toFixed(2)})`;
        return {
          shown: f(runs.on),
          hidden: f(runs.off),
          work: f(runs.onWork),
          workHidden: f(runs.offWork),
          passes,
        };
      }, BENCH);
      console.log(JSON.stringify(r));
    }
    if (process.env.SAY) console.log(await page.evaluate(process.env.SAY));
  }
} finally {
  await browser.close();
  try {
    if (server) process.kill(-server.pid);
  } catch {
    // Gone already.
  }
}
