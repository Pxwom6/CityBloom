// The town newspaper, for looking at (City Life): a small town grown for some months in a test build (or a
// saved city played on), then the notice, the newsstand, the whole page, each issue's own picture and the
// page as it is shared, with what writing and photographing an issue cost. For the words alone, a year of
// them in seconds, use `npx tsx scripts/dev/paper.ts`.
// Usage (after `npm run build:test`): node scripts/dev/papershot.mjs <outDir> [months=6]
// Env: VIEW=laptop|phone|side, SAVE=city.citybloom, NAME=…, PORT (4183), DIST=dist-test, GPU=1 (headed Chrome) or
// METAL=1 (headless on a Mac's GPU; else software)
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { devices } from 'playwright';
import { launchBrowser } from './gpuLaunch.mjs';
import { clickMain } from './menu.mjs';

const out = process.argv[2] ?? 'shots/paper';
const months = Number(process.argv[3] ?? 6);
const { VIEW: view = 'laptop', SAVE: save, NAME: name = 'Marlow Bridge' } = process.env;
const port = Number(process.env.PORT ?? 4183);
mkdirSync(out, { recursive: true });
const server = spawn('node', ['e2e/serve.mjs', process.env.DIST ?? 'dist-test', String(port), '/'], {
  stdio: 'ignore',
});
process.on('exit', () => server.kill());
const game = `http://localhost:${port}/index.html`;
for (let i = 0; i < 50; i++) {
  if (
    await fetch(game).then(
      (r) => r.ok,
      () => false,
    )
  )
    break;
  await new Promise((r) => setTimeout(r, 200));
}
const browser = await launchBrowser(
  process.env.METAL ? { args: ['--use-angle=metal', '--ignore-gpu-blocklist'] } : {},
);
const { defaultBrowserType: _webkit, ...upright } = devices['iPhone 13'];
const { defaultBrowserType: _too, ...sideways } = devices['iPhone 13 landscape'];
const ctx = await browser.newContext({
  ...(view === 'phone' ? upright : view === 'side' ? sideways : { viewport: { width: 1280, height: 800 } }),
  ...(view === 'laptop' ? { deviceScaleFactor: 2 } : {}),
  acceptDownloads: true,
});
await ctx.addInitScript(
  (quality) =>
    localStorage.setItem(
      'citybloom.settings',
      JSON.stringify({ tips: false, graphicsChecked: true, reportsNotice: true, quality }),
    ),
  view === 'laptop' ? 'high' : 'phone',
);
const page = await ctx.newPage();
page.on('pageerror', (e) => console.log(`[page] ${e.message}`));
const playing = () =>
  page.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'play', null, {
    timeout: 240_000,
  });
if (save) {
  await page.goto(game);
  await clickMain(page, 'main-load');
  await Promise.all([page.waitForURL(/\?load=/), page.getByTestId('import-file').setInputFiles(save)]);
  await playing();
  await page.evaluate(() => window.__game.setSpeed(0));
} else {
  await page.goto(`${game}?seed=paper1&preset=river&paused=1&name=${encodeURIComponent(name)}`);
  await playing();
  await page.evaluate(async () => {
    const g = window.__game;
    const c = { x: 24, z: (await g.getState()).highwayZ };
    await g.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 900_000 });
    await g.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    const road = (road, a, b) => g.dispatch({ type: 'buildRoad', road, points: [a, b] });
    await road('avenue', c, { x: c.x + 700, z: c.z });
    for (let x = c.x + 100; x <= c.x + 600; x += 100)
      await road('street', { x, z: c.z - 220 }, { x, z: c.z + 220 });
    for (const [zone, dz, radius] of [
      ['R', -120, 90],
      ['C', 20, 22],
      ['R', 120, 60],
      ['I', 190, 40],
    ])
      await g.dispatch({
        type: 'zone',
        zone,
        area: { kind: 'brush', radius, points: [20, 690].map((dx) => ({ x: c.x + dx, z: c.z + dz })) },
      });
    for (const def of ['coal', 'pump', 'pump', 'treatment', 'landfill'])
      await g.placeCivic(def, { x: c.x + 350, z: c.z + 240 });
  });
}
const paper = () => page.evaluate(() => window.__game.getPaper());
const BUILT = [
  ['clinic', 'park_small'],
  ['firestation'],
  ['primary', 'plaza'],
  ['clocktower'],
  ['library'],
  ['police'],
  ['park_large'],
  ['wheel'],
];
for (let m = 0; m < months; m++) {
  if (!save)
    await page.evaluate(async (defs) => {
      const g = window.__game;
      const { highwayZ } = await g.getState();
      for (const d of defs) await g.placeCivic(d, { x: 330, z: highwayZ - 60 });
    }, BUILT[m] ?? []);
  const had = (await paper()).issues[0]?.no ?? 0;
  // (In steps short enough to catch a festival, or a cup final, in the act.)
  for (let k = 0; k < 48; k++) {
    await page.evaluate(() => window.__game.advance(30));
    await page.evaluate(() => window.__game.waitFrames(2));
  }
  await page.waitForFunction((had) => (window.__game.getPaper().issues[0]?.no ?? 0) > had, had);
  const r = await paper();
  console.log(
    `no. ${r.issues[0].no} [${r.issues[0].weight}] ${r.issues[0].lead.headline}: words ${r.ms.toFixed(1)} ms, picture ${r.pictureMs.toFixed(1)} ms, ${r.pictures[0]} bytes`,
  );
  await page.waitForTimeout(1_000);
  if (r.notice) await page.screenshot({ path: `${out}/${view}-notice.png` });
}
// Each issue's own picture, oldest first.
const pictures = await page.evaluate(async () => {
  const get = (r) => new Promise((ok) => (r.onsuccess = () => ok(r.result)));
  const db = await get(indexedDB.open('citybloom-paper'));
  const all = await get(db.transaction('issues').objectStore('issues').getAll());
  const text = (blob) =>
    new Promise((ok) => {
      const f = new FileReader();
      f.onload = () => ok(f.result.split(',')[1]);
      f.readAsDataURL(blob);
    });
  return Promise.all(all.map((r) => (r.picture ? text(r.picture) : null)));
});
pictures.forEach((b64, k) => b64 && writeFileSync(`${out}/picture-${k + 1}.jpg`, Buffer.from(b64, 'base64')));
if (await page.getByTestId('open-more').isVisible()) await page.getByTestId('open-more').click();
await page.getByTestId('open-paper').click();
await page.waitForTimeout(500);
await page.screenshot({ path: `${out}/${view}-panel.png` });
const [file] = await Promise.all([page.waitForEvent('download'), page.getByTestId('paper-share').click()]);
await file.saveAs(`${out}/${view}-shared.png`);
await page
  .getByTestId('paper-stand')
  .scrollIntoViewIfNeeded({ timeout: 3_000 })
  .catch(() => undefined);
await page.waitForTimeout(200);
await page.screenshot({ path: `${out}/${view}-stand.png` });
// (Last, and never sideways: a picture taller than the window resizes it, and a phone's layout with it.)
if (view !== 'side') {
  await page.setViewportSize({ width: view === 'laptop' ? 1280 : 390, height: 2400 });
  await page.waitForTimeout(400);
  await page.getByTestId('paper-page').screenshot({ path: `${out}/${view}-page.png` });
}
await browser.close();
process.exit(0);
