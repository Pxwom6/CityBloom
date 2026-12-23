// Dev (new buildings): one sheet of buildings, each as it was beside each as it is now, photographed in the same
// place from the same camera, with plain labels.
// Usage: node scripts/dev/housesheet.mjs out.jpg --old dist-test --new dist-next --list "R001=Loaf cottage,…"
//        [--title "The houses"] [--note "…"] [--cols 3] [--cell 300] [--quality 80] [--port 4337] [--hour 13]
//        [--far 1.45] (how far off the camera stands; for one tall building alone, "C113=Garden hotel@2.6")
//        [--tall 1.25]  how much taller than wide each picture is; `id=Name=1.5` stands the camera half as far
//        again from a tall one; `I002:2=Boat builder` picks which of its looks (paint and mirroring) is shown
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';

const argv = process.argv.slice(2);
const flag = (name, d) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : d;
};
const out = argv[0];
const list = (flag('list', '') || '')
  .split(',')
  .filter(Boolean)
  .map((s) => {
    const [what, far] = s.split('@');
    const [which, name, further] = what.split('=');
    const [id, look] = which.split(':');
    return [id, name, further, far, look];
  });
if (!out || out.startsWith('--') || !list.length)
  throw new Error('usage: node scripts/dev/housesheet.mjs out.jpg --list "id=Name,…"');
const CELL = Number(flag('cell', '300'));
const TALL = Number(flag('tall', '1'));
const HOUR = Number(flag('hour', '13'));
const PORT = Number(flag('port', '4337'));
const VIEW = { yaw: 0.62, pitch: 0.3, far: Number(flag('far', '1.45')) };
const lean = (d) => {
  const t = Math.min(1, Math.max(0, (d - 25) / 2575));
  return 0.32 + 0.68 * t * t * (3 - 2 * t);
};

const browser = await chromium.launch({
  args:
    process.env.METAL === '0'
      ? ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist']
      : ['--use-angle=metal'],
});
const shots = {};
try {
  for (const [label, dist, port] of [
    ['old', flag('old', 'dist-test'), PORT],
    ['new', flag('new', 'dist-next'), PORT + 1],
  ]) {
    const server = spawn(
      'npx',
      ['vite', 'preview', '--outDir', dist, '--port', String(port), '--strictPort', '--host', '127.0.0.1'],
      { stdio: 'ignore', detached: true },
    );
    try {
      for (let k = 0; k < 120; k++) {
        if (
          await fetch(`http://127.0.0.1:${port}/`).then(
            (r) => r.ok,
            () => false,
          )
        )
          break;
        await new Promise((r) => setTimeout(r, 500));
      }
      const page = await browser.newPage({
        viewport: { width: CELL, height: Math.round(CELL * (1.4 + (TALL - 1) * 3)) },
        deviceScaleFactor: 2,
      });
      page.on('pageerror', (e) => console.log(`${label}: ${e}`));
      await page.addInitScript(() =>
        localStorage.setItem('citybloom.settings', JSON.stringify({ tips: false, graphicsChecked: true })),
      );
      await page.goto(
        `http://127.0.0.1:${port}/?editor=new&flat=1&seed=models&preset=lakes&name=Studio&paused=1`,
      );
      await page.waitForFunction(() => window.__game?.ready, null, { timeout: 180000 });
      await page.waitForTimeout(3000);
      await page.addStyleTag({ content: '#ui { display: none !important; }' });
      await page.evaluate((h) => window.__game.setHour(h), HOUR);
      for (const [k, [id, , further = '1', far, look]] of list.entries()) {
        // The same look of the design in both builds, another for each, so the sheet shows the paints.
        const at = await page.evaluate(
          async ({ id, look }) => {
            const g = window.__game;
            const d = g.getHandDesigns().find((x) => x.id === id);
            const row = `${d.def}@${d.w / 8}x${d.d / 8}`;
            const at = { x: 1000, z: 900 };
            const other = d.def === 'R001' ? 'C001' : 'R001';
            const one = () => g.getModels().find((m) => m.id === 9_000_000);
            for (let variant = 0, met = 0; variant < 200; variant++) {
              g.showGallery([other], at, 1);
              await g.waitFrames(2);
              g.showGallery([row], at, 1, [{ variant }]);
              await g.waitFrames(3);
              if (one()?.hand === id && met++ === look) break;
            }
            const b = g.getBuildings().find((x) => x.id === 9_000_000);
            return { x: b.x, z: b.z, w: d.w, d: d.d };
          },
          { id, look: Number(look ?? k % 5) },
        );
        const distance =
          (((Math.hypot(at.w, at.d) * 0.75 + 9.5) * Number(far ?? VIEW.far) + 8) / 1.27) * Number(further);
        await page.evaluate(
          async ({ at, distance, yaw, tilt }) => {
            const g = window.__game;
            g.setCamera({ x: at.x, z: at.z, distance, yaw, tilt });
            await g.waitFrames(8);
          },
          { at, distance, yaw: VIEW.yaw, tilt: VIEW.pitch - lean(distance) },
        );
        const shot = await page.screenshot({
          type: 'jpeg',
          quality: 92,
          clip: { x: 0, y: 0, width: CELL, height: Math.round(CELL * TALL) },
        });
        shots[`${id}-${label}`] = `data:image/jpeg;base64,${shot.toString('base64')}`;
      }
      await page.close();
    } finally {
      process.kill(-server.pid);
    }
  }
  const cols = Number(flag('cols', '3'));
  const card = ([id, name]) =>
    `<section><h2>${name}</h2><div><img src="${shots[`${id}-old`]}"><img src="${shots[`${id}-new`]}"></div></section>`;
  const width = 60 + cols * (2 * CELL * 0.92) + (cols - 1) * 28;
  const page = await browser.newPage({ viewport: { width: Math.round(width), height: 1000 } });
  await page.setContent(`<!doctype html><meta charset="utf8"><style>
    body { margin: 0; padding: 26px 30px 34px; box-sizing: border-box; background: #fbf7ee; color: #2f3a46;
      font: 600 20px ui-rounded, 'SF Pro Rounded', system-ui, sans-serif; }
    h1 { font-size: 40px; font-weight: 800; margin: 0 0 4px; }
    p { margin: 0 0 14px; opacity: 0.75; }
    main { display: grid; grid-template-columns: repeat(${cols}, 1fr); gap: 16px 28px; }
    h2 { font-size: 22px; font-weight: 800; margin: 0 0 6px; }
    div { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
    img { display: block; width: 100%; border-radius: 14px; }
  </style><h1>${flag('title', 'Old and new')}</h1><p>${flag('note', 'The old one on the left, the new one on the right: same place, same light, same camera.')}</p>
  <main>${list.map(card).join('')}</main>`);
  await page.waitForTimeout(500);
  await page.screenshot({
    path: out,
    fullPage: true,
    type: 'jpeg',
    quality: Number(flag('quality', '80')),
  });
} finally {
  await browser.close();
}
