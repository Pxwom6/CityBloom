// Dev (paints): one view of a saved city in each paint (src/data/paints.ts), headless on the Mac's own graphics.
// Usage: node scripts/dev/paintshot.mjs out.jpg --save city.citybloom --dist dist-test --cam "x,z,distance,yaw,pitch;…"
//          [--paints built,seaside,sweets] [--hours 13,21.5] [--size 1200x760] [--cols 3] [--port 4500]
//          [--title "…"] [--quality 82] [--look '{"snow":0.9,"wet":0,…}'] [--each dir] [--labels]
//   Rows go by camera, then hour; `--each dir` also keeps every picture on its own.
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { clickMain } from './menu.mjs';

const argv = process.argv.slice(2);
const flag = (name, d) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : d;
};
const NAMES = {
  built: 'As built',
  seaside: 'Seaside',
  sweets: 'Sweet shop',
  rainbow: 'Rainbow',
  autumn: 'Autumn',
  forest: 'Forest',
  oldtown: 'Old Town',
  paper: 'Paper',
  neon: 'Neon Night',
};
const out = argv[0];
const save = flag('save', '');
const cams = flag('cam', '')
  .split(';')
  .filter(Boolean)
  .map((c) => c.split(',').map(Number));
if (!out || !save || !cams.length) throw new Error('usage: paintshot.mjs out.jpg --save … --cam …');
const paints = flag('paints', Object.keys(NAMES).join(',')).split(',');
const hours = flag('hours', '13').split(',').map(Number);
const [W, H] = flag('size', '1200x760').split('x').map(Number);
const PORT = Number(flag('port', '4500'));
const cols = Number(flag('cols', '3'));
const look = JSON.parse(flag('look', '{"season":[0,1,0,0],"kind":"clear","strength":0,"snow":0,"wet":0}'));
const each = flag('each', '');
if (each) mkdirSync(each, { recursive: true });
const lean = (d) => {
  const t = Math.min(1, Math.max(0, (d - 25) / 2575));
  return 0.32 + 0.68 * t * t * (3 - 2 * t);
};

const server = spawn(
  'npx',
  [
    'vite',
    'preview',
    '--outDir',
    flag('dist', 'dist-test'),
    '--port',
    `${PORT}`,
    '--strictPort',
    '--host',
    '127.0.0.1',
  ],
  { stdio: 'ignore', detached: true },
);
const browser = await chromium.launch({ args: ['--use-angle=metal'] });
try {
  for (let t = 0; t < 120; t++) {
    const up = await fetch(`http://127.0.0.1:${PORT}/`).then(
      (r) => r.ok,
      () => false,
    );
    if (up) break;
    await new Promise((r) => setTimeout(r, 250));
  }
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => console.log(`${e}`));
  await page.addInitScript(() =>
    localStorage.setItem(
      'citybloom.settings',
      JSON.stringify({
        tips: false,
        graphicsChecked: true,
        quality: 'high',
        shadows: true,
        drawDistance: 'far',
      }),
    ),
  );
  await page.goto(`http://127.0.0.1:${PORT}/`);
  await clickMain(page, 'main-load');
  await Promise.all([page.waitForURL(/\?load=/), page.getByTestId('import-file').setInputFiles(save)]);
  await page.waitForFunction(() => window.__game?.ready && window.__game.getShell().mode === 'play', null, {
    timeout: 180_000,
  });
  await page.addStyleTag({ content: '#ui { display: none !important; }' });
  await page.waitForTimeout(1500);
  await page.evaluate((look) => {
    const g = window.__game;
    g.setSpeed(0);
    g.setWeatherLook(look);
    g.showGroup('icons', false);
  }, look);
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
      for (const paint of paints) {
        await page.evaluate(async (p) => {
          const g = window.__game;
          g.tryPaint(p === 'built' ? null : p);
          await g.waitFrames(2);
        }, paint);
        await page.waitForFunction(() => !window.__game.getPaint().busy, null, { timeout: 60_000 });
        await page.evaluate(() => window.__game.waitFrames(20));
        await page.waitForTimeout(700);
        const png = await page.screenshot({ type: 'jpeg', quality: 93 });
        if (each) writeFileSync(`${each}/${paint}-${c}-${hour}.jpg`, png);
        tiles.push({ paint, c, hour, src: `data:image/jpeg;base64,${png.toString('base64')}` });
      }
    }
  await page.close();
  const title = flag('title', '');
  const sheet = await browser.newPage({ viewport: { width: cols * (W + 10) + 48, height: 600 } });
  await sheet.setContent(`<!doctype html><meta charset="utf8"><style>
    body { margin: 0; padding: 22px 24px 24px; background: #fbf7ee; color: #2f3a46;
      font: 700 30px ui-rounded, 'SF Pro Rounded', system-ui, sans-serif; }
    h1 { margin: 0 0 16px; font-size: 42px; }
    main { display: grid; grid-template-columns: repeat(${cols}, 1fr); gap: 10px; }
    figure { margin: 0; position: relative; } img { display: block; width: 100%; border-radius: 14px; }
    figcaption { position: absolute; left: 16px; top: 14px; background: #fffd; border-radius: 12px; padding: 4px 16px; }
  </style>${title ? `<h1>${title}</h1>` : ''}<main>${tiles
    .map((t) => `<figure><img src="${t.src}"><figcaption>${NAMES[t.paint]}</figcaption></figure>`)
    .join('')}</main>`);
  await sheet.waitForTimeout(400);
  await sheet.screenshot({ path: out, fullPage: true, type: 'jpeg', quality: Number(flag('quality', '82')) });
  console.log(out);
} finally {
  await browser.close();
  process.kill(-server.pid);
}
