// Dev (new buildings): saved cities from the heights people play at, by day, dusk and night, in one build or in two
// side by side, without a window (headless on the Mac's own graphics).
// Usage: node scripts/dev/againcity.mjs out.jpg --save city.gz --dist dist-next [--old dist-live]
//          --cams "x,z,distance,yaw,pitch;…" [--hours 13,18.8,22] [--size 1500x940] [--cols 1] [--port 4484]
//          [--labels "Today,The new set"] [--title …] [--quality 80] [--count]
//   A camera is looked through at every hour; with `--old`, that build stands on the left and `--dist` on the right.
//   `--save a,b` takes a city for each camera. `--count` prints what the buildings wear, on show or not.
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { clickMain } from './menu.mjs';

const argv = process.argv.slice(2);
const flag = (name, d) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : d;
};
const out = argv[0];
const saves = flag('save', '').split(',').filter(Boolean);
const cams = flag('cams', '')
  .split(';')
  .filter(Boolean)
  .map((c) => c.split(',').map(Number));
if (!out || !saves.length || !cams.length) throw new Error('usage: againcity.mjs out.jpg --save … --cams …');
const hours = flag('hours', '13').split(',').map(Number);
const [W, H] = flag('size', '1500x940').split('x').map(Number);
const PORT = Number(flag('port', '4484'));
const dists = [flag('old', ''), flag('dist', 'dist-next')].filter(Boolean);
const labels = flag('labels', '').split(',').filter(Boolean);
const lean = (d) => {
  const t = Math.min(1, Math.max(0, (d - 25) / 2575));
  return 0.32 + 0.68 * t * t * (3 - 2 * t);
};

const browser = await chromium.launch({ args: ['--use-angle=metal'] });
/** Pictures by build, camera and hour. */
const shots = new Map();
try {
  for (const [k, dist] of dists.entries()) {
    const server = spawn(
      'npx',
      [
        'vite',
        'preview',
        '--outDir',
        dist,
        '--port',
        String(PORT + k),
        '--strictPort',
        '--host',
        '127.0.0.1',
      ],
      { stdio: 'ignore', detached: true },
    );
    try {
      for (let t = 0; t < 120; t++) {
        const up = await fetch(`http://127.0.0.1:${PORT + k}/`).then(
          (r) => r.ok,
          () => false,
        );
        if (up) break;
        await new Promise((r) => setTimeout(r, 250));
      }
      let open = null;
      let page = null;
      for (const [c, cam] of cams.entries()) {
        const file = saves[Math.min(c, saves.length - 1)];
        if (file !== open) {
          await page?.close();
          page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
          page.on('pageerror', (e) => console.log(`${dist}: ${e}`));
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
          await page.goto(`http://127.0.0.1:${PORT + k}/`);
          await clickMain(page, 'main-load');
          await Promise.all([
            page.waitForURL(/\?load=/),
            page.getByTestId('import-file').setInputFiles(file),
          ]);
          await page.waitForFunction(
            () => window.__game?.ready && window.__game.getShell().mode === 'play',
            null,
            { timeout: 180_000 },
          );
          await page.addStyleTag({ content: '#ui { display: none !important; }' });
          await page.waitForTimeout(1500);
          await page.evaluate(() => {
            const g = window.__game;
            g.setSpeed(0);
            g.setWeatherLook({ season: [0, 1, 0, 0], kind: 'clear', strength: 0, snow: 0, wet: 0 });
            g.showGroup('icons', false);
          });
          open = file;
          if (argv.includes('--count')) {
            const worn = await page.evaluate(() => {
              const n = {};
              for (const m of window.__game.getModels()) n[m.hand ?? '-'] = (n[m.hand ?? '-'] ?? 0) + 1;
              return n;
            });
            console.log(
              `${file}: ${Object.entries(worn)
                .sort((a, b) => b[1] - a[1])
                .map(([id, n]) => `${id} ${n}`)
                .join(', ')}`,
            );
          }
        }
        const [x, z, distance, yaw, pitch] = cam;
        for (const hour of hours) {
          await page.evaluate(
            async ({ x, z, distance, yaw, tilt, hour }) => {
              const g = window.__game;
              g.setHour(hour);
              g.setCamera({ x, z, distance, yaw, tilt });
              await g.waitFrames(20);
            },
            { x, z, distance, yaw, tilt: pitch - lean(distance), hour },
          );
          await page.waitForTimeout(250);
          const png = await page.screenshot({ type: 'jpeg', quality: 93 });
          shots.set(`${k}-${c}-${hour}`, `data:image/jpeg;base64,${png.toString('base64')}`);
        }
      }
      await page?.close();
    } finally {
      process.kill(-server.pid);
    }
  }
  const cols = Number(flag('cols', String(dists.length)));
  const cell = W + 8;
  const tiles = cams.flatMap((_, c) =>
    hours.flatMap((h) =>
      dists.map(
        (_, k) =>
          `<figure><img src="${shots.get(`${k}-${c}-${h}`)}">${labels[k] && c === 0 && h === hours[0] ? `<figcaption>${labels[k]}</figcaption>` : ''}</figure>`,
      ),
    ),
  );
  const title = flag('title', '');
  const page = await browser.newPage({ viewport: { width: cols * cell + (title ? 40 : -8), height: 600 } });
  await page.setContent(`<!doctype html><meta charset="utf8"><style>
    body { margin: 0; ${title ? 'padding: 22px 24px 24px;' : ''} background: #fbf7ee; color: #2f3a46;
      font: 700 26px ui-rounded, 'SF Pro Rounded', system-ui, sans-serif; }
    h1 { margin: 0 0 14px; font-size: 38px; }
    main { display: grid; grid-template-columns: repeat(${cols}, 1fr); gap: 8px; }
    figure { margin: 0; position: relative; } img { display: block; width: 100%; ${title ? 'border-radius: 14px;' : ''} }
    figcaption { position: absolute; left: 16px; top: 14px; background: #fffd; border-radius: 12px; padding: 4px 14px; }
  </style>${title ? `<h1>${title}</h1>` : ''}<main>${tiles.join('')}</main>`);
  await page.waitForTimeout(400);
  await page.screenshot({ path: out, fullPage: true, type: 'jpeg', quality: Number(flag('quality', '80')) });
  console.log(out);
} finally {
  await browser.close();
}
