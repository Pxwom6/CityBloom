// Dev (City Life): the sticker book in a real town, on a laptop and a phone upright and sideways: pages, one
// held up close, the looks, the moment one is won, and each look on the streets.
// Usage: serve a test build (`npx vite --mode test --port 4275 --strictPort`), then
//   node scripts/dev/stickershot.mjs <out> [--url http://localhost:4275/] [--devices laptop,phone,side]
//     [--only pages,close,looks,note,city,town] [--full] [--save Saves/legacy/v34-coast.citybloom]
import { chromium, devices } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { clickMain } from './menu.mjs';

const args = process.argv.slice(2);
const out = args[0] ?? 'test-results/stickers';
const opt = (name, def) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : def);
const url = opt('url', 'http://localhost:4275/');
const which = opt('devices', 'laptop,phone,side').split(',');
const only = opt('only', '').split(',').filter(Boolean);
const save = opt('save', 'Saves/legacy/v34-coast.citybloom');
const want = (name) => !only.length || only.includes(name);
mkdirSync(out, { recursive: true });

const { defaultBrowserType: _b, ...iphone } = devices['iPhone 13'];
const { defaultBrowserType: _c, ...side } = devices['iPhone 13 landscape'];
const DEVICES = { laptop: { viewport: { width: 1280, height: 800 } }, phone: iphone, side };

/** A book some way along: what is won, and what has been counted. */
const DAY = 86_400_000;
const at = Date.now() - 9 * DAY;
const WON = (
  args.includes('--full')
    ? 'firstStreet lightsOn skyline topFloor cutTheRibbon village safeStreets scholars metropolis secondTerm debtFree nestEgg payday lightTouch windowShopping greenGrid greenThumb secondLife freshAir clearStream roundWeGo roomForOneMore dingDing allAboard upAndOver snowPatrol keepCool fourSeasons flashPhoto bitOfEverything comeback blueLights onlyAScratch fullSet souvenir touristTrap goodNeighbours nowBoarding landAhoy buriedTreasure underTheDome firstBomb fallIn notToday shakeOnIt twoHeads fullTable onYourMarks overTheFence mayorOfTheWeek sayCheese rollFilm mapMaker brightSpark myOwnWork nightOwl areWeThereYet dizzy roomWithAView noWayBack stormChaser'
    : 'firstStreet lightsOn topFloor skyline cutTheRibbon village safeStreets debtFree payday greenThumb secondLife roundWeGo dingDing roomForOneMore snowPatrol flashPhoto keepCool blueLights comeback touristTrap landAhoy sayCheese brightSpark nightOwl dizzy stormChaser fallIn twoHeads'
).split(' ');
const book = {
  won: Object.fromEntries(WON.map((id, k) => [id, at + (k % 9) * DAY])),
  places: Object.fromEntries(WON.map((id, k) => [id, ['Ashford', 'Little Sorrel', 'Port Marrow'][k % 3]])),
  counts: { fires: 10, photos: 12, lessons: 3 },
  seen: { weatherSeen: ['clear', 'cloudy', 'rain', 'snow', 'fog'], photoSeasons: ['spring', 'summer'] },
  looks: {},
};

const browser = await chromium.launch({
  args:
    process.platform === 'darwin'
      ? ['--use-angle=metal']
      : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist'],
});
for (const d of which) {
  const ctx = await browser.newContext(DEVICES[d]);
  await ctx.addInitScript((book) => {
    localStorage.setItem(
      'citybloom.settings',
      JSON.stringify({ graphicsChecked: true, reportsNotice: true, tips: false }),
    );
    if (!localStorage.getItem('citybloom.stickers'))
      localStorage.setItem('citybloom.stickers', JSON.stringify(book));
  }, book);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log(`${d}: ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && console.log(`${d}: ${m.text()}`));
  const shot = (name) => page.screenshot({ path: `${out}/${name}-${d}.png`, scale: 'css' });
  const tap = (id) => page.getByTestId(id).click({ timeout: 8_000 });
  await page.goto(url);
  await clickMain(page, 'main-load', { timeout: 120_000 });
  await Promise.all([page.waitForURL(/\?load=/), page.getByTestId('import-file').setInputFiles(save)]);
  await page.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'play', null, {
    timeout: 180_000,
  });
  await page.evaluate(() => window.__game.waitFrames(3));

  if (want('note')) {
    // Opened on an old city: what it has earned is stuck in at once.
    await page.getByTestId('sticker-note').waitFor({ timeout: 15_000 });
    for (const [k, ms] of [0, 250, 250, 250, 900].entries()) {
      await page.waitForTimeout(ms);
      await shot(`note-${k}`);
    }
  }
  const open = () => page.evaluate(() => window.__game.openPanel('stickers'));
  const put = async (name, id) => {
    await tap(id);
    await page.waitForTimeout(350);
    await shot(name);
  };
  if (want('pages') || want('close') || want('looks')) {
    await open();
    await page.waitForTimeout(500);
    await shot('open');
    await page.waitForTimeout(1500);
  }
  if (want('pages'))
    for (const p of 'building people money green travel weather disasters trade war friends making silly'.split(
      ' ',
    ))
      await put(`page-${p}`, `sticker-page-${p}`);
  if (want('close')) {
    await tap('sticker-page-building');
    await put('close-won', 'sticker-lightsOn');
    await tap('sticker-back');
    await tap('sticker-page-weather');
    await put('close-todo', 'sticker-bitOfEverything');
    await tap('sticker-back');
    await tap('sticker-page-silly');
    await put('close-secret', 'sticker-noWayBack');
    await tap('sticker-back');
  }
  if (want('looks')) await put('looks', 'sticker-looks-tab');
  if (want('city')) {
    await page.evaluate(() => window.__game.openPanel('city'));
    await put('city', 'city-tab-achievements');
  }
  if (want('town') && d === 'laptop') {
    // Each look on a shopping street, close to and further off, by day and one by night.
    await page.evaluate(() => window.__game.openPanel('stickers'));
    await tap('sticker-looks-tab');
    const spot = await page.evaluate(
      (spot) => {
        if (spot) return { x: spot[0], z: spot[1] };
        const shops = window.__game.getBuildings().filter((b) => b.zone === 2);
        let best = shops[0];
        let most = 0;
        for (const a of shops) {
          const n = shops.filter((b) => Math.hypot(a.x - b.x, a.z - b.z) < 70).length;
          if (n > most) [best, most] = [a, n];
        }
        return { x: best.x, z: best.z };
      },
      opt('spot', '') && opt('spot', '').split(',').map(Number),
    );
    const view = async (name, pose, hour) => {
      await page.evaluate(({ spot, pose }) => window.__game.setCamera({ ...spot, ...pose }), { spot, pose });
      if (hour !== undefined)
        await page.evaluate(async (h) => {
          const g = window.__game;
          const now = (((await g.getState()).tick + 420) % 1440) / 60;
          await g.advance(Math.round(((((h - now) % 24) + 24) % 24) * 60));
        }, hour);
      await page.evaluate(() => window.__game.waitFrames(30));
      await page.waitForTimeout(400);
      await shot(name);
    };
    const near = { distance: 48, yaw: 0.3, tilt: 0.2 };
    const far = { distance: 260, yaw: 0.6, tilt: 0.6 };
    await view('town-own-near', near, 11);
    await view('town-own-far', far);
    const sets = [
      ['lamp-lantern', 'bench-green', 'car-bright', 'bus-red', 'roof-terracotta', 'flag-stripes'],
      ['lamp-globe', 'bench-red', 'car-pastel', 'bus-blue', 'roof-slate', 'flag-smile'],
      ['lamp-candy', 'bench-rainbow', 'car-taxi', 'bus-bee', 'roof-candy', 'flag-sun'],
      ['roof-moss', 'flag-cross'],
      ['flag-chequers'],
    ];
    for (const [k, set] of sets.entries()) {
      for (const id of set) await tap(`look-${id}`);
      await view(`town-${k}-near`, near);
      await view(`town-${k}-far`, far);
    }
    await view('town-night-near', near, 21.5);
    await view('town-night-far', far);
  }
  await ctx.close();
}
await browser.close();
