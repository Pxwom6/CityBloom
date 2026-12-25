// Dev (theme park): a park built in a saved city by touch, as a player does it, with a picture at each step.
// Usage: npm run build:test && node scripts/dev/park/gameshot.mjs <out> [--save Saves/Town20k.citybloom] [--held side|up|laptop]
//        [--hour 13,21.5] [--winter] [--cost] (env PORT 4271, DIST dist-test); --cost: what the park adds to a frame, shown and hidden
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { clickMain } from '../menu.mjs';

const args = process.argv.slice(2);
const out = args[0];
const opt = (n, d) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1] : d);
const file = opt('save', 'Saves/Town20k.citybloom');
const kind = opt('held', 'side');
const port = Number(process.env.PORT ?? 4271);
const HELD = {
  side: { use: { viewport: { width: 874, height: 402 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }, insets: { left: 62, right: 62, bottom: 20, top: 0 } }, // prettier-ignore
  up: { use: { viewport: { width: 402, height: 874 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }, insets: { left: 0, right: 0, bottom: 34, top: 62 } }, // prettier-ignore
  laptop: { use: { viewport: { width: 1440, height: 860 }, deviceScaleFactor: 1 }, insets: null },
};
mkdirSync(out, { recursive: true });
const server = spawn('npx', ['vite', 'preview', '--outDir', process.env.DIST ?? 'dist-test', '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { stdio: 'ignore', detached: true }); // prettier-ignore
// (A busy machine takes its time.)
for (
  let i = 0;
  i < 240 &&
  !(await fetch(`http://127.0.0.1:${port}/`).then(
    (r) => r.ok,
    () => false,
  ));
  i++
)
  await new Promise((r) => setTimeout(r, 250));
const browser = await chromium.launch({ args: ['--use-angle=metal'] });
const { use, insets } = HELD[kind];
const touch = !!use.hasTouch;
try {
  const ctx = await browser.newContext(use);
  const page = await ctx.newPage();
  page.on('console', (m) => m.type() === 'error' && console.log('console error:', m.text()));
  page.on('pageerror', (e) => console.log('page error:', String(e).slice(0, 400)));
  if (insets) await (await ctx.newCDPSession(page)).send('Emulation.setSafeAreaInsetsOverride', { insets });
  await page.addInitScript(() =>
    localStorage.setItem('citybloom.settings', JSON.stringify({ tips: false, graphicsChecked: true })),
  );
  await page.goto(`http://127.0.0.1:${port}/`);
  await clickMain(page, 'main-load', { tap: touch });
  await Promise.all([page.waitForURL(/\?load=/), page.getByTestId('import-file').setInputFiles(file)]);
  await page.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'play', null, { timeout: 180_000 }); // prettier-ignore
  await page.evaluate(() =>
    window.__game.dispatch?.({ type: 'cheat', cheat: 'addMoney', amount: 2_000_000 }),
  );
  const hour = opt('hour', '');
  const press = (id) => (touch ? page.getByTestId(id).tap() : page.getByTestId(id).click());
  const park = () => page.evaluate(() => window.__game.getPark());
  const rest = async (n = 6) => {
    await page.waitForFunction(() => window.__game.getPark().then((p) => !p.drawn.waiting), null, { timeout: 60_000 }); // prettier-ignore
    await page.waitForTimeout(1200);
    await page.evaluate((k) => window.__game.waitFrames(k), n);
  };
  let i = 0;
  const shot = async (name) => {
    await rest();
    await page.screenshot({ path: `${out}/${String(++i).padStart(2, '0')}-${kind}-${name}.png` });
    const p = await park();
    console.log(name, JSON.stringify({ tool: p.tool, land: p.land, paths: p.paths, n: p.things.length, drawn: p.drawn, why: p.report?.why, now: p.report?.now })); // prettier-ignore
  };
  // The Build sheet, or the Parks row.
  if (touch) await press('tool-build');
  else await press('tool-parks');
  await page.getByTestId('tool-park').waitFor();
  await shot('way-in');
  await press('tool-park');
  if (!touch) {
    await page.waitForTimeout(1500);
    // Along the roads until the gate has room.
    search: for (let y = 240; y < 640; y += 26)
      for (let x = 320; x < 1200; x += 60) {
        await page.mouse.move(x, y);
        await page.waitForTimeout(110);
        const g = (await park()).tool?.gate;
        if (g?.ok && g.squares >= 30) break search;
      }
  } else await page.waitForFunction(() => window.__game.getPark().then((p) => !!p.tool?.gate), null, { timeout: 30_000 }).catch(() => {}); // prettier-ignore
  await shot('gate');
  if (touch) await press('park-gate');
  else await page.mouse.down().then(() => page.mouse.up());
  await page.waitForFunction(() => window.__game.getPark().then((p) => p.things.length === 1), null, { timeout: 20_000 }); // prettier-ignore
  await shot('empty');
  const put = async (tab, id, name) => {
    await press(`park-tab-${tab}`);
    await press(`park-${id}`);
    await page.waitForFunction(() => window.__game.getPark().then((p) => p.tool?.said || document.querySelector('[data-testid=tool-question]')), null, { timeout: 30_000 }); // prettier-ignore
    if (await page.getByTestId('tool-question').isVisible()) {
      await shot(`${id}-room`);
      await press('tool-question-yes');
      await page.waitForFunction(() => window.__game.getPark().then((p) => p.tool?.said), null, { timeout: 30_000 }); // prettier-ignore
    }
    if (name) await shot(name);
    const n = (await park()).things.length;
    await page.getByTestId('park-build').click();
    await page.waitForFunction((k) => window.__game.getPark().then((p) => p.things.length > k), n, { timeout: 20_000 }); // prettier-ignore
    if ((await park()).tool?.hand) await page.keyboard.press('Escape');
  };
  await put('rides', 'carousel', 'carousel-hand');
  await shot('carousel');
  await put('stalls', 'icecream');
  await put('coasters', 'caterpillar', 'grub-hand');
  for (const [t, r] of [
    ['rides', 'wheel'],
    ['rides', 'ship'],
    ['stalls', 'balloons'],
    ['stalls', 'popcorn'],
  ])
    await put(t, r).catch((e) => console.log(r, String(e).slice(0, 200)));
  await press('park-tab-rides');
  await page.evaluate(() => window.__game.setSpeed(1));
  await page.waitForTimeout(6000);
  await shot('busy');
  await press('park-me');
  await shot('card');
  await page.evaluate(() => window.__game.select?.(null));
  if (args.includes('--winter'))
    await page.evaluate(() =>
      window.__game.setWeatherLook({ season: [0, 0, 0, 1], kind: 'snow', strength: 0.5, snow: 1, wet: 0 }),
    );
  // Close to, by day and after dark.
  const hours = hour ? hour.split(',').map(Number) : [];
  await page.evaluate(() => document.querySelector('aside.panel [aria-label=Close]')?.click());
  if (touch) await press('tool-select');
  else await page.keyboard.press('Escape');
  const mid = await page.evaluate(() => window.__game.getPark().then((p) => p.mid));
  for (const h of hours) {
    await page.evaluate((x) => window.__game.setHour(x), h);
    for (const [name, pose] of [
      ['far', { distance: 420, tilt: 0.2, yaw: mid.open }],
      ['near', { distance: 120, tilt: 0.05, yaw: mid.open + 0.3 }],
    ]) {
      await page.evaluate(({ mid, pose }) => window.__game.setCamera({ x: mid.x, z: mid.z, ...pose }), {
        mid,
        pose,
      });
      await shot(`${name}-${h}`);
    }
  }
  if (args.includes('--cost')) {
    console.log('quality', await page.evaluate(() => window.__game.getShell().settings.quality));
    await page.evaluate(() => window.__game.setHour(13));
    for (const [name, pose] of [
      ['town', { distance: 700, tilt: 0.45, yaw: mid.open }],
      ['far', { distance: 420, tilt: 0.2, yaw: mid.open }],
      ['near', { distance: 120, tilt: 0.05, yaw: mid.open + 0.3 }],
    ]) {
      await page.evaluate(({ mid, pose }) => window.__game.setCamera({ x: mid.x, z: mid.z, ...pose }), {
        mid,
        pose,
      });
      const seen = [];
      for (const on of [true, false, true, false]) {
        await page.evaluate((v) => window.__game.showGroup('life', v), on);
        await page.evaluate(() => window.__game.waitFrames(20));
        const r = await page.evaluate(async () => {
          const { interval, work } = await window.__game.recordFrames(4000);
          const mean = (l) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);
          const s = (await window.__game.getState()).renderStats;
          return {
            work: mean(work),
            every: mean(interval),
            calls: s.calls,
            triangles: s.triangles,
          };
        });
        seen.push({ on, ...r });
      }
      const half = (on, k) => seen.filter((q) => q.on === on).reduce((a, q) => a + q[k], 0) / 2;
      for (const k of ['work', 'every', 'calls', 'triangles'])
        console.log(
          name,
          k,
          half(true, k).toFixed(2),
          'with the park,',
          half(false, k).toFixed(2),
          'without',
        );
    }
    await page.evaluate(() => window.__game.showGroup('life', true));
    console.log('park alone', JSON.stringify((await park()).drawn));
  }
} finally {
  await browser.close();
  process.kill(-server.pid);
}
