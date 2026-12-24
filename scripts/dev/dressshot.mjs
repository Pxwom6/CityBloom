// Dev (dressing up): views of a saved city in each set (src/data/dress.ts), headless on the Mac's own graphics.
// Usage: node scripts/dev/dressshot.mjs out.jpg --save city.citybloom --cam "x,z,distance,yaw,pitch;…"
//          [--dist dist-test | --url http://127.0.0.1:4230/] [--sets none,winter,…] [--hours 13,21.5] [--paint seaside]
//          [--size 1200x760] [--cols 3] [--port 4231] [--title "…"] [--quality 82] [--snow 0.9 | --suits]
//          [--each dir] [--lod near|far|sky] [--gfx high] [--phone] [--browser webkit] [--no-sheet]
//   `--suits` gives each set its own weather: snow on the ground for the winter lights.
import { chromium, webkit } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { clickMain } from './menu.mjs';

const argv = process.argv.slice(2);
const flag = (name, d) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : d;
};
const NAMES = {
  none: 'Undressed',
  winter: 'Winter lights',
  spooky: 'Spooky',
  blossom: 'Spring blossom',
  fete: 'Summer fête',
  lanterns: 'Harvest lanterns',
};
const LOOKS = {
  winter: { season: [0, 0, 0, 1], snow: 0.8 },
  spooky: { season: [0, 0, 1, 0], snow: 0 },
  lanterns: { season: [0, 0, 1, 0], snow: 0 },
  blossom: { season: [1, 0, 0, 0], snow: 0 },
};
const out = argv[0];
const save = flag('save', '');
const cams = flag('cam', '')
  .split(';')
  .filter(Boolean)
  .map((c) => c.split(',').map(Number));
if (!out || !save || !cams.length) throw new Error('usage: dressshot.mjs out.jpg --save … --cam …');
const sets = flag('sets', Object.keys(NAMES).join(',')).split(',');
const hours = flag('hours', '13').split(',').map(Number);
const phone = argv.includes('--phone');
const [W, H] = flag('size', phone ? '844x390' : '1200x760')
  .split('x')
  .map(Number);
const PORT = Number(flag('port', '4231'));
const cols = Number(flag('cols', '3'));
const each = flag('each', '');
if (each) mkdirSync(each, { recursive: true });
const url = flag('url', `http://127.0.0.1:${PORT}/`);
const lean = (d) => {
  const t = Math.min(1, Math.max(0, (d - 25) / 2575));
  return 0.32 + 0.68 * t * t * (3 - 2 * t);
};

const server = argv.includes('--url')
  ? null
  : spawn(
      'npx',
      ['vite', 'preview', '--outDir', flag('dist', 'dist-test'), '--port', `${PORT}`, '--strictPort'].concat(
        '--host',
        '127.0.0.1',
      ),
      { stdio: 'ignore', detached: true },
    );
const browser =
  flag('browser', 'chromium') === 'webkit'
    ? await webkit.launch()
    : await chromium.launch({ args: ['--use-angle=metal'] });
try {
  for (let t = 0; t < 240; t++) {
    const up = await fetch(url).then(
      (r) => r.ok,
      () => false,
    );
    if (up) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  const context = await browser.newContext({
    viewport: { width: W, height: H },
    deviceScaleFactor: phone ? 2 : 1,
    ...(phone ? { hasTouch: true, isMobile: true } : {}),
    serviceWorkers: 'block',
  });
  const page = await context.newPage();
  page.on('pageerror', (e) => console.log(`${e}`));
  await page.addInitScript(
    (quality) =>
      localStorage.setItem(
        'citybloom.settings',
        JSON.stringify({
          tips: false,
          graphicsChecked: true,
          reportsNotice: true,
          ...(quality === 'high' ? { quality, shadows: true, drawDistance: 'far' } : { quality }),
        }),
      ),
    flag('gfx', phone ? 'phone' : 'high'),
  );
  await page.goto(url, { timeout: 180_000 });
  await clickMain(page, 'main-load');
  await Promise.all([
    page.waitForURL(/\?load=/, { timeout: 120_000 }),
    page.getByTestId('import-file').setInputFiles(save),
  ]);
  await page.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'play', null, {
    timeout: 240_000,
  });
  await page.addStyleTag({ content: '#ui { display: none !important; }' });
  await page.waitForTimeout(1500);
  await page.evaluate(
    (lod) => {
      const g = window.__game;
      g.setSpeed(0);
      g.showGroup('icons', false);
      if (lod) g.setLod(lod);
    },
    flag('lod', ''),
  );
  const paint = flag('paint', '');
  if (paint) await page.evaluate((p) => window.__game.tryPaint(p), paint);
  const tiles = [];
  for (const [c, [x, z, distance, yaw, pitch]] of cams.entries())
    for (const hour of hours) {
      await page.evaluate(
        ({ hour, ...pose }) => {
          window.__game.setHour(hour);
          window.__game.setCamera(pose);
        },
        { x, z, distance, yaw, tilt: pitch - lean(distance), hour },
      );
      for (const set of sets) {
        const suits = argv.includes('--suits') ? LOOKS[set] : null;
        const look = {
          ...{ season: [0, 1, 0, 0], kind: 'clear', strength: 0, snow: Number(flag('snow', '0')), wet: 0 },
          ...suits,
        };
        await page.evaluate(
          async ({ set, look }) => {
            const g = window.__game;
            g.setWeatherLook(look);
            g.tryDress(set === 'none' ? null : set);
            await g.waitFrames(2);
          },
          { set, look },
        );
        await page.waitForFunction(() => !window.__game.getDress().busy, null, { timeout: 120_000 });
        await page.evaluate(() => window.__game.waitFrames(20));
        await page.waitForTimeout(700);
        const png = await page.screenshot({ type: 'jpeg', quality: 93 });
        if (each) writeFileSync(`${each}/${set}-${c}-${hour}.jpg`, png);
        const tris = await page.evaluate(() => window.__game.getLod?.());
        console.log(set, c, hour, JSON.stringify(tris));
        tiles.push({ set, c, hour, src: `data:image/jpeg;base64,${png.toString('base64')}` });
      }
    }
  await context.close();
  if (!argv.includes('--no-sheet')) {
    const title = flag('title', '');
    const dpr = 1;
    const sheet = await browser.newPage({ viewport: { width: cols * (W * dpr + 10) + 48, height: 600 } });
    await sheet.setContent(`<!doctype html><meta charset="utf8"><style>
    body { margin: 0; padding: 22px 24px 24px; background: #fbf7ee; color: #2f3a46;
      font: 700 30px ui-rounded, 'SF Pro Rounded', system-ui, sans-serif; }
    h1 { margin: 0 0 16px; font-size: 42px; }
    main { display: grid; grid-template-columns: repeat(${cols}, 1fr); gap: 10px; }
    figure { margin: 0; position: relative; } img { display: block; width: 100%; border-radius: 14px; }
    figcaption { position: absolute; left: 16px; top: 14px; background: #fffd; border-radius: 12px; padding: 4px 16px; }
  </style>${title ? `<h1>${title}</h1>` : ''}<main>${tiles
    .map((t) => `<figure><img src="${t.src}"><figcaption>${NAMES[t.set]}</figcaption></figure>`)
    .join('')}</main>`);
    await sheet.waitForTimeout(400);
    await sheet.screenshot({
      path: out,
      fullPage: true,
      type: 'jpeg',
      quality: Number(flag('quality', '82')),
    });
    console.log(out);
  }
} finally {
  await browser.close();
  if (server) process.kill(-server.pid);
}
