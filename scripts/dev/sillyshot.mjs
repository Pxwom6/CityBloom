// Dev: a flying saucer's or a giant duck's visit to a saved city, a picture for each moment asked for.
// Usage: npm run build:test && node scripts/dev/sillyshot.mjs <save.citybloom> <outDir> ufo|duck act@k[:distance[:yaw[:tilt]]] …
//   coming@0: its card before it is here; act@k: as beam@0.6 (six tenths of the way through the first beam), beam#2@0.5 (the second one); `after@6` six hours
//   after it left; `mark:circle@1` a crop circle (or duck, egg, car, shed, foot) that many hours after the visit.
// Env: AT=x,z (where it is set loose; the middle of the town), HOUR=19.5, BREAD=x,z, DARK=1 (the lights out as it looks round),
//   SEASON=winter|snow, DEVICE=land|up (a phone sideways, 874 × 402, or upright), UI=1 (the interface stays), QUALITY, SETTINGS='{…}',
//   WATCH=1 (each moment through the card's own "Watch it"), SOFT=1 (SwiftShader in place of the GPU), PORT=4531.
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';
import { clickMain } from './menu.mjs';

const [file, out, kind, ...shots] = process.argv.slice(2);
if (!file || !out || !kind) throw new Error('usage: sillyshot.mjs save outDir ufo|duck act@k …');
mkdirSync(out, { recursive: true });
const env = process.env;
const PORT = Number(env.PORT ?? 4531);
const point = (s) => (s ? { x: Number(s.split(',')[0]), z: Number(s.split(',')[1]) } : null);
const server = spawn(
  'node_modules/.bin/vite',
  [
    'preview',
    '--outDir',
    env.DIST ?? 'dist-test',
    '--host',
    '127.0.0.1',
    '--port',
    String(PORT),
    '--strictPort',
  ],
  { stdio: 'ignore' },
);
await new Promise((r) => setTimeout(r, 1500));
const browser = await chromium.launch({
  args: env.SOFT ? ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] : ['--use-angle=metal'],
});
try {
  const context = await browser.newContext(
    env.DEVICE
      ? {
          viewport: env.DEVICE === 'up' ? { width: 402, height: 874 } : { width: 874, height: 402 },
          deviceScaleFactor: 2,
          hasTouch: true,
          isMobile: true,
        }
      : { viewport: { width: 1280, height: 800 } },
  );
  const page = await context.newPage();
  page.on('console', (m) => m.type() === 'error' && console.log('console error:', m.text().slice(0, 600)));
  page.on('pageerror', (e) => console.log('page error:', e.stack ?? String(e)));
  await page.addInitScript((p) => localStorage.setItem('citybloom.settings', JSON.stringify(p)), {
    tips: false,
    graphicsChecked: true,
    quality: env.QUALITY ?? (env.DEVICE ? 'phone' : 'high'),
    shadows: true,
    drawDistance: 'medium',
    ...JSON.parse(env.SETTINGS ?? '{}'),
  });
  await page.goto(`http://127.0.0.1:${PORT}/`);
  await clickMain(page, 'main-load');
  await Promise.all([page.waitForURL(/\?load=/), page.getByTestId('import-file').setInputFiles(file)]);
  await page.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'play', null, {
    timeout: 120_000,
  });
  if (!env.UI)
    await page.addStyleTag({
      content: '#ui, .street-labels, .people-tags { visibility: hidden !important; }',
    });
  await page.evaluate((season) => {
    const g = window.__game;
    g.setSpeed(0);
    g.showGroup('icons', false);
    g.setWeatherLook(
      season
        ? {
            season: [0, 0, 0, 1],
            kind: season === 'snow' ? 'snow' : 'clear',
            strength: season === 'snow' ? 0.6 : 0,
            snow: 1,
            wet: 0,
          }
        : { season: [0, 1, 0, 0], kind: 'clear', strength: 0, snow: 0, wet: 0 },
    );
  }, env.SEASON);
  const hour = Number(env.HOUR ?? (kind === 'ufo' ? 19 : 10));
  const started = await page.evaluate(
    async ({ kind, at, hour, bread }) => {
      const g = window.__game;
      const { tick } = await g.getState();
      const now = ((tick + 420) % 1440) / 60;
      const d = Math.round(((((hour - now) % 24) + 24) % 24) * 60);
      if (d > 0) await g.advance(d);
      if (!at) {
        // The middle of the town.
        const all = await g.getBuildings();
        at = {
          x: all.reduce((s, b) => s + b.x, 0) / all.length,
          z: all.reduce((s, b) => s + b.z, 0) / all.length,
        };
      }
      const r = await g.dispatch({ type: 'disaster', kind, at });
      if (!bread || !r.ok) return r;
      return g.dispatch({ type: 'layBread', at: bread });
    },
    { kind, at: point(env.AT), hour, bread: point(env.BREAD) },
  );
  if (!started.ok) console.log('not loose, or no bread:', started.reason);
  if (env.UI) {
    // (What the city had to say on opening is out of the way first.)
    const press = (id) =>
      page
        .getByTestId(id)
        .click({ timeout: 6000 })
        .then(() => true)
        .catch(() => false);
    if (await press('sticker-note')) await page.keyboard.press('Escape');
    await press('paper-notice-close');
    await page.waitForTimeout(8000);
  }
  let k = 0;
  for (const shot of shots) {
    const [head, ...cam] =
      shot.split(':').length > 1 && shot.startsWith('mark:')
        ? [shot.split(':').slice(0, 2).join(':'), ...shot.split(':').slice(2)]
        : shot.split(':');
    const [what, when] = head.split('@');
    const [act, nth = '1'] = what.split('#');
    const [distance = '170', yaw = '0.6', tilt = '0.85'] = cam;
    const got = await page.evaluate(
      async ({ act, nth, when, distance, yaw, tilt, dark, watch }) => {
        const g = window.__game;
        let at = null;
        if (act === 'after' || act.startsWith('mark:')) {
          while (g.getSilly().visit) await g.advance(60);
          await g.advance(when * 60);
          const m = g
            .getSilly()
            .silly?.marks.filter((m) => m.k === act.slice(5))
            .at(-1);
          at = m ?? g.getSilly().silly?.marks.at(-1) ?? null;
        } else if (act === 'coming') {
          // (The card, before it is here.)
          at = g.getSilly().silly?.coming;
        } else {
          let seen = 0;
          let last = '';
          for (let i = 0; i < 6000; i++) {
            const v = g.getSilly().visit;
            const s = `${v?.act}:${v?.kind}`;
            if (v?.act === act && last !== s) seen++;
            last = s;
            if (dark && v?.act === 'look') await g.dispatch({ type: 'lightsOut', on: true });
            if (v?.act === act && seen >= nth && v.k >= when) break;
            await g.advance(1);
          }
          at = g.getSilly().visit;
        }
        if (!at) return null;
        const place = () => {
          const v = act.startsWith('mark') || act === 'after' ? at : (g.getSilly().visit ?? at);
          g.setCamera({ x: v.x, z: v.z, distance, yaw, tilt });
        };
        if (!watch) place();
        g.setSpeed(1);
        await g.waitFrames(12);
        if (watch) {
          // (The camera flies there while the clock waits.)
          g.setSpeed(0);
          document.querySelector('[data-testid="silly-watch"][aria-pressed="false"]')?.click();
          await g.waitFrames(120);
          g.setSpeed(1);
        } else place();
        await g.waitFrames(3);
        return { at, silly: { ...g.getSilly(), silly: undefined } };
      },
      {
        act,
        nth: Number(nth),
        when: Number(when),
        distance: Number(distance),
        yaw: Number(yaw),
        tilt: Number(tilt),
        dark: !!env.DARK,
        // (Nobody to watch once it has gone.)
        watch: !!env.WATCH && !/^(mark|after|coming)/.test(act),
      },
    );
    const f = `${out}/${String(++k).padStart(2, '0')}-${kind}-${head.replace(/[:@.#]/g, '-')}.png`;
    await page.screenshot({ path: f });
    await page.evaluate(() => window.__game.setSpeed(0));
    console.log(f, JSON.stringify(got?.silly ?? got));
    if (env.SAY) console.log(await page.evaluate(env.SAY));
  }
} finally {
  await browser.close();
  server.kill();
}
