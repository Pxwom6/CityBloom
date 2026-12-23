// Dev: City Life's pictures for the README, and `docs/screenshots/city-life.jpg`, the tall sheet that shows a
// friend at a glance what is new. Every picture on it is the game's own, taken here in the two towns the playthrough
// grew (`e2e/life-finale.spec.ts` leaves them in test-results/life-finale), played on through the rest of the year.
// Usage: npm run build:e2e && node scripts/dev/citylifesheet.mjs [dir of the two towns] [out dir] [--only laptop,desert,phone,sheet]
//   env DIST (dist-e2e), PORT (4188), ANGLE (metal on a Mac, else swiftshader); no window is opened.
import { chromium, devices } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { clickMain } from './menu.mjs';

const args = process.argv.slice(2).filter((a, i, all) => !a.startsWith('--') && all[i - 1] !== '--only');
const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;
const from = args[0] ?? 'test-results/life-finale';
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
async function open(town, options, settings) {
  const ctx = await browser.newContext(options);
  const page = await ctx.newPage();
  const tap = !!options.hasTouch;
  await page.addInitScript((s) => localStorage.setItem('citybloom.settings', JSON.stringify(s)), {
    tips: false,
    graphicsChecked: true,
    reportsNotice: true,
    autosaveMinutes: 0,
    timelapse: false,
    ...settings,
  });
  await page.goto(base);
  await clickMain(page, 'main-load', { tap });
  await Promise.all([
    page.waitForURL(/\?load=/),
    page.getByTestId('import-file').setInputFiles(`${from}/${town}.citybloom`),
  ]);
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
        // (Their own code shows and hides them every frame.)
        document.getElementById('no-names')?.remove();
        if (!on)
          document.head.insertAdjacentHTML(
            'beforeend',
            '<style id="no-names">.street-labels, .people-tags { display: none !important }</style>',
          );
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
      await page.waitForFunction(() => !document.querySelector('[data-testid=toast]'), null, {
        timeout: 60_000,
      });
    },
  };
  return it;
}

const HOT = ['heat', 1, 30];
const FINE = ['clear', 0, 60];

/** July on the bay, a diary, the cup final, its front page, New Year and the sticker book. */
async function laptop() {
  const t = await open(
    'biscuit-bay',
    { viewport: { width: 1600, height: 1000 } },
    { quality: 'high', shadows: true, drawDistance: 'far' },
  );
  const { page, g } = t;
  const at = await t.civic('plaza');
  const ground = await t.civic('stadium');
  const close = async () => {
    for (const x of await page.locator('aside.panel').getByLabel('Close', { exact: true }).all())
      await x.click().catch(() => undefined);
  };
  for (const festival of ['midsummer', 'newyear'])
    await t.send({ type: 'setFestival', festival, size: 'big', at: at.id });

  // July, the hottest day of the year: the bay, the beach and the street fair.
  await t.playTo(6, 9);
  await t.weather(...HOT);
  await t.playTo(6, 13.5);
  await t.ui(false);
  await t.look({ x: 480, z: 1430, distance: 260, yaw: 0.9, tilt: -0.15 });
  await t.live(() => window.__game.getWaterLife().then((w) => w.drawn.bathers > 20));
  await t.shot('bay');
  await t.look({ x: 350, z: 1405, distance: 110, yaw: 0.2, tilt: -0.1 });
  await t.shot('beach');
  await t.playTo(6, 16.5);
  await t.look({ x: at.x - 6, z: at.z + 14, distance: 46, yaw: 1.05, tilt: -0.06 });
  await t.live(() => window.__game.getFestivals().then((f) => f.drawn.crowd > 60));
  await t.shot('fair');

  // Somebody the player follows, and what they wrote.
  await t.ui(true);
  await t.quiet();
  await page.getByTestId('open-people').click();
  await page
    .getByTestId('people-card')
    .filter({ hasNotText: 'Looking for work' })
    .first()
    .getByTestId('people-open')
    .click();
  await page.getByTestId('people-diary').waitFor();
  await page.locator('[data-testid=people-panel]').screenshot({ path: `${raw}/diary.png` });
  await close();

  // November: the last match of the season, under the lights, and the paper that tells of it.
  await t.playTo(10, 18);
  await t.weather(...FINE);
  await t.playTo(10, 20.4);
  await t.ui(false);
  await t.look({ x: ground.x, z: ground.z, distance: 150, yaw: 0.6, tilt: 0.2 });
  await t.live(() => window.__game.getFestivals().then((f) => f.drawn.stands > 200));
  await t.shot('final');
  await t.playTo(11, 0.1);
  await t.ui(true);
  await page.waitForFunction(() => !window.__game.getPaper().writing);
  await page.getByTestId('open-paper').click();
  await page.getByTestId('paper-page').waitFor();
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByTestId('paper-share').click()]);
  await file.saveAs(`${raw}/paper.png`);
  await close();

  // The book, open at the page with the most in it.
  await page.getByTestId('open-stickers').click();
  await page.getByTestId('sticker-page-building').click();
  // (Each new one is stuck in as its page is turned to.)
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .every((a) => a.playState !== 'running' || a.effect?.getComputedTiming().iterations === Infinity),
  );
  await page.locator('[data-testid=stickers-panel]').screenshot({ path: `${raw}/stickers.png` });
  await close();

  // New Year over the bay.
  await t.playTo(0, 12);
  await t.weather(...FINE);
  await t.playTo(0, 21.5);
  await t.ui(false);
  await t.look({ x: at.x, z: at.z + 20, distance: 190, yaw: 0.35, tilt: -0.25 });
  // The brightest of a dozen moments, a third of a second or so apart.
  let best = -1;
  for (let k = 0; k < 12; k++) {
    await t.live((k) => window.__game.getFestivals().then((f) => f.drawn.sparks > 300 + k), k);
    await page.waitForTimeout(350);
    const { white, warm, lum } = await g(() => window.__game.frameStats());
    if (white + warm + lum <= best) continue;
    best = white + warm + lum;
    await t.shot('night', { clip: { x: 0, y: 0, width: 1600, height: 800 } });
  }
  await page.context().close();
}

/** Dustwater, under its mesas, with the river that is all its water. */
async function desert() {
  const t = await open(
    'dustwater',
    { viewport: { width: 1600, height: 1000 } },
    { quality: 'high', shadows: true, drawDistance: 'far' },
  );
  await t.playTo(5, 12);
  await t.weather(...FINE);
  await t.playTo(5, 17.5);
  await t.ui(false);
  await t.look({ x: 430, z: 960, distance: 420, yaw: 0.15, tilt: -0.12 });
  await t.shot('desert');
  await t.page.context().close();
}

/** The same town in a player's hand. */
async function phone() {
  const { defaultBrowserType: _webkit, ...iphone } = devices['iPhone 13'];
  const t = await open(
    'biscuit-bay',
    { ...iphone, deviceScaleFactor: 2 },
    { quality: 'high', shadows: true },
  );
  const { page } = t;
  await t.playTo(6, 9);
  await t.weather(...HOT);
  await t.playTo(6, 13.5);
  await t.quiet();
  await t.look({ x: 400, z: 1420, distance: 190, yaw: 0.5, tilt: -0.05 });
  await t.live(() => window.__game.getWaterLife().then((w) => w.drawn.bathers > 10));
  await t.shot('phone');
  await page.context().close();
}

/** Two pages of a browser's own: the pictures under each other with a few words, and nothing else. */
async function sheet() {
  const pic = (name) => `data:image/png;base64,${readFileSync(`${raw}/${name}.png`).toString('base64')}`;
  const card = (cls, name, title, words) =>
    `<figure class="${cls}"><img src="${pic(name)}" alt=""><figcaption><b>${title}</b><span>${words}</span></figcaption></figure>`;
  const html = `<!doctype html><meta charset="utf-8"><style>
    * { box-sizing: border-box; margin: 0; }
    body { width: 1200px; background: #f4eedf; color: #24303c; font: 500 21px/1.35 Inter, system-ui, sans-serif; }
    header { position: relative; height: 640px; overflow: hidden; }
    header img { width: 100%; height: 100%; object-fit: cover; object-position: 50% 0; display: block; }
    header div { position: absolute; left: 44px; top: 34px; color: #1d3a4f; }
    h1 { font-size: 92px; line-height: 1; letter-spacing: -2.5px; font-weight: 850; }
    header p { font-size: 28px; font-weight: 650; margin-top: 10px; }
    main { display: grid; grid-template-columns: repeat(6, 1fr); gap: 22px; padding: 26px 30px 30px; }
    figure { background: #fffdf8; border-radius: 20px; overflow: hidden; display: flex; flex-direction: column;
      box-shadow: 0 2px 0 #d9cfb8, 0 10px 26px rgba(60, 48, 20, .12); }
    figure img { width: 100%; display: block; object-fit: cover; flex: 1; min-height: 0; }
    figcaption { padding: 14px 20px 17px; }
    figcaption b { display: block; font-size: 27px; font-weight: 800; letter-spacing: -.3px; }
    figcaption span { color: #55606c; }
    .third { grid-column: span 2; height: 556px; } .half { grid-column: span 3; height: 440px; }
    .page img { object-position: top; }
    .paper img { object-fit: contain; background: #f6eedc; }
    .most { grid-column: span 4; height: 600px; } .hand { grid-column: span 2; height: 600px; }
    footer { padding: 4px 0 34px; text-align: center; font-weight: 700; font-size: 25px; }
  </style>
  <header><img src="${pic('bay')}" alt=""><div><h1>City Life</h1><p>New in Citybloom</p></div></header>
  <main>
    ${card('third page', 'diary', 'Everybody has a name', 'Follow six. They keep diaries.')}
    ${card('third page paper', 'paper', 'A newspaper, monthly', 'Only what happened. Plus jokes.')}
    ${card('third page', 'stickers', '69 stickers to win', 'Some repaint your town.')}
    ${card('half', 'fair', 'Festivals', 'Pick from six. The street shuts.')}
    ${card('half', 'final', 'Your own team', 'Five rounds, then the cup final.')}
    ${card('half', 'beach', 'The seaside', 'Paint a beach. Hope for sun.')}
    ${card('half', 'desert', 'The Desert', 'Mesas, one river, flash floods.')}
    ${card('most', 'night', 'The Islands', 'A warm sea, ferries, and New Year over the bay.')}
    ${card('hand page', 'phone', 'On your phone too', 'All of it, by thumb.')}
  </main>
  <footer>Free, in your browser: pxwom6.github.io/CityBloom</footer>`;
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
  await page.setContent(html, { waitUntil: 'load' });
  await jpeg((quality) => page.screenshot({ type: 'jpeg', quality, fullPage: true }), `${out}/city-life.jpg`);
  await page.close();
}

/** As good as fits in 400 KB. */
async function jpeg(take, file) {
  for (let q = 90; q >= 40; q -= 4) {
    const data = await take(q);
    if (data.length > MOST) continue;
    writeFileSync(file, data);
    console.log(`${file}: ${Math.round(data.length / 1024)} KB at ${q}`);
    return;
  }
  throw new Error(`${file} won't fit`);
}

/** The README's own: the same pictures one by one, no wider than the page shows them. */
async function readme() {
  const page = await browser.newPage();
  for (const [name, file, width] of [
    ['bay', 'life-town', 1280],
    ['paper', 'life-paper', 1080],
    ['fair', 'life-fair', 1280],
    ['night', 'life-night', 1280],
    ['phone', 'life-phone', 780],
  ]) {
    await page.setContent(
      `<body style="margin:0"><img src="data:image/png;base64,${readFileSync(`${raw}/${name}.png`).toString('base64')}" style="display:block;width:${width}px">`,
    );
    const box = await page.locator('img').boundingBox();
    await page.setViewportSize({ width: Math.round(box.width), height: Math.round(box.height) });
    await jpeg((quality) => page.screenshot({ type: 'jpeg', quality }), `${out}/${file}.jpg`);
  }
  await page.close();
}

const wanted = (what) => !only || only.split(',').includes(what);
try {
  if (wanted('laptop')) await laptop();
  if (wanted('desert')) await desert();
  if (wanted('phone')) await phone();
  await sheet();
  await readme();
} finally {
  await browser.close();
  server.kill();
}
