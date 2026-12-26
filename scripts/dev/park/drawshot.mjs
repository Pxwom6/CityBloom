// Dev (theme park, step 3): a coaster drawn with a finger in a saved city: the chalk, what it becomes in three moods, a dot
// pulled, a trick on a stretch, built and bent again, with a picture at each.
// Usage: npm run build:test && node scripts/dev/park/drawshot.mjs <out> [--save …] [--held side|up] [--shape oval|eight|bean] (env PORT, DIST)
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
  const cdp = await ctx.newCDPSession(page);
  const finger = (type, p) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p.x, y: p.y, id: 1 }] : [] });
  const on = (u, v) => page.evaluate(([u, v]) => window.__game.parkToScreen(u, v), [u, v]);
  const say = () =>
    page.evaluate(() =>
      document.querySelector('[data-testid=park-options]')?.innerText.replace(/\n/g, ' | '),
    );
  await press('tool-build');
  await press('tool-park');
  await page.waitForFunction(() => window.__game.getPark().then((p) => !!p.tool?.gate), null, {
    timeout: 30_000,
  });
  await press('park-gate');
  await page.waitForFunction(() => window.__game.getPark().then((p) => p.things.length === 1), null, {
    timeout: 20_000,
  });
  await rest();
  await press('park-tab-coasters');
  await shot('tab');
  await press('park-draw');
  await rest(20);
  await shot('chalk-out');
  // The line, in the park's own metres: how a hurried thumb draws it.
  const shape = opt('shape', 'oval');
  const size = Number(opt('size', '1'));
  const line = Array.from({ length: 60 }, (_, i) => {
    const a = (i / 58) * Math.PI * 2 - Math.PI / 2;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const w = 1 + 0.06 * Math.sin(a * 5);
    if (shape === 'eight') return [c * 40 * size, 42 + Math.sin(2 * a) * 26 * size];
    if (shape === 'bean') return [c * 38 * w * size, 44 + (s * 24 + 9 * Math.cos(2 * a)) * size];
    return [c * 38 * w * size, 44 + s * 28 * w * size];
  });
  const pts = [];
  for (const [u, v] of line) pts.push(await on(u, v));
  await finger('touchStart', pts[0]);
  for (let k = 1; k < pts.length; k++) {
    await finger('touchMove', pts[k]);
    await page.waitForTimeout(12);
    if (k === 40) await page.screenshot({ path: `${out}/line-${kind}.png` });
  }
  const t0 = Date.now();
  await finger('touchEnd');
  await page.waitForFunction(
    () =>
      document.querySelector('[data-testid=park-score]') ||
      !/Draw your coaster/.test(document.querySelector('[data-testid=park-say]')?.innerText ?? ''),
    null,
    { timeout: 20_000 },
  );
  console.log('from the line to a coaster', Date.now() - t0, 'ms;', await say());
  await page.screenshot({ path: `${out}/at-once-${kind}.png` });
  await shot('drawn');
  for (const m of ['gentle', 'wild']) {
    await press(`park-mood-${m}`);
    await shot(m);
    console.log(m, await say());
  }
  // A dot, pulled.
  const own = () => page.evaluate(() => window.__game.getPark().then((p) => p.tool.own));
  let o = await own();
  if (o) {
    const b = o.corners.reduce((a, q) => (q.v > a.v ? q : a));
    const [p, q] = [await on(b.u, b.v), await on(b.u + 8, b.v - 10)];
    await finger('touchStart', p);
    for (let k = 1; k <= 8; k++) {
      await finger('touchMove', { x: p.x + ((q.x - p.x) * k) / 8, y: p.y + ((q.y - p.y) * k) / 8 });
      await page.waitForTimeout(30);
    }
    await page.screenshot({ path: `${out}/pulling-${kind}.png` });
    await finger('touchEnd');
    await shot('pulled');
    console.log('pulled', await say());
    // A stretch of it, tapped: the one across from the station.
    o = await own();
    const n = o.corners.length;
    const [c1, c2] = [o.corners[1], o.corners[2 % n]];
    const r = await on((c1.u + c2.u) / 2, (c1.v + c2.v) / 2);
    await page.touchscreen.tap(r.x, r.y);
    await page.waitForTimeout(400);
    await shot('stretch');
    console.log('stretch', await say());
    for (const t of ['hill', 'loop', 'corkscrew']) {
      const el = page.getByTestId(`park-trick-${t}`);
      if (!(await el.count()) || (await el.getAttribute('aria-disabled')) === 'true') continue;
      await el.tap();
      await shot(`trick-${t}`);
      console.log(t, await say());
      break;
    }
    if (await page.getByTestId('park-run-done').count()) await press('park-run-done');
  }
  if (await page.getByTestId('park-room').count()) {
    await press('park-room');
    await page.waitForTimeout(1500);
    if (await page.getByTestId('tool-question-yes').isVisible()) await press('tool-question-yes');
    await shot('room');
  }
  console.log('to build', await say());
  if (await page.getByTestId('park-build').isEnabled()) {
    await press('park-build');
    await page.waitForFunction(() => window.__game.getPark().then((p) => p.things.length === 2), null, {
      timeout: 20_000,
    });
    await page.evaluate(() => window.__game.setSpeed(1));
    await page.waitForTimeout(4000);
    await shot('built');
  }
} finally {
  await browser.close();
  process.kill(-server.pid);
}
