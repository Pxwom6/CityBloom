// Dev (theme park): pictures of the park's rides in the game's own light, each from the same few places.
// Usage: node scripts/dev/parkshot.mjs outDir [id …] [--views day,back,above,night,far,sky,small] [--size 760x700]
//        [--port 4270] [--url http://…] [--sheet sheet.jpg] [--cols 4] [--run 0.6]
// A Vite dev server is started on the port unless one answers there already (leave one running to be quick:
// npx vite --config scripts/dev/park/vite.config.ts --mode test --port 4270 --strictPort --host 127.0.0.1). Draws on the Mac's graphics chip, without a window.
import { chromium } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import { serve } from './park/serve.mjs';

const argv = process.argv.slice(2);
const VALUES = ['views', 'size', 'port', 'sheet', 'cols', 'run', 'title'];
const flag = (name, d) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : d;
};
const [out, ...ids] = argv.filter((a, i) => !a.startsWith('--') && !VALUES.includes(argv[i - 1]?.slice(2)));
if (!out) throw new Error('usage: node scripts/dev/parkshot.mjs outDir [id …]');
const views = flag('views', 'day,night').split(',');
const [W, H] = flag('size', '760x700').split('x').map(Number);
mkdirSync(out, { recursive: true });

/** How far round, how steeply down, how far off (times its reach), the hour, the detail. */
const VIEWS = {
  day: { yaw: 0.62, pitch: 0.3, far: 1.5, hour: 13 },
  other: { yaw: -0.62, pitch: 0.3, far: 1.5, hour: 13 },
  back: { yaw: Math.PI - 0.6, pitch: 0.34, far: 1.5, hour: 13 },
  above: { yaw: 0.5, pitch: 0.8, far: 1.9, hour: 13 },
  close: { yaw: 0.5, pitch: 0.2, far: 0.85, hour: 13 },
  night: { yaw: 0.62, pitch: 0.3, far: 1.5, hour: 21.5 },
  far: { yaw: 0.62, pitch: 0.3, far: 1.5, hour: 13, lod: 'far' },
  sky: { yaw: 0.62, pitch: 0.3, far: 1.5, hour: 13, lod: 'sky' },
  small: { yaw: 0.6, pitch: 0.7, at: 160, hour: 13 },
};
/** The camera's own lean at a distance (src/render/camera.ts), which `tilt` is added to. */
const lean = (d) => {
  const t = Math.min(1, Math.max(0, (d - 25) / (2600 - 25)));
  return 0.32 + (1 - 0.32) * t * t * (3 - 2 * t);
};

const { url, stop } = await serve(Number(flag('port', '4270')));
const browser = await chromium.launch({ args: ['--use-angle=metal'] });
try {
  const page = await browser.newPage({
    viewport: { width: W, height: Math.round(H * 1.3) },
    deviceScaleFactor: 2,
  });
  page.on('pageerror', (e) => console.log(`page: ${e}`));
  await page.addInitScript(() =>
    localStorage.setItem('citybloom.settings', JSON.stringify({ tips: false, graphicsChecked: true })),
  );
  await page.goto(`${url}/?editor=new&flat=1&seed=models&preset=lakes&name=Studio`);
  await page.waitForFunction(() => window.__game?.ready, null, { timeout: 120000 });
  await page.waitForTimeout(2500);
  await page.addStyleTag({ content: '#ui { display: none !important; }' });
  const all = await page.evaluate(async () => {
    const stage = await import('/scripts/dev/park/stage.ts');
    return stage.rides();
  });
  const list = ids.length ? all.filter((r) => ids.some((id) => r.id === id || r.id === `park-${id}`)) : all;
  for (const r of list) console.log(`${r.id}: near ${r.near}, far ${r.far}, sky ${r.sky}`);
  await page.evaluate((s) => window.__game.setSpeed?.(s), 1);
  const hours = [...new Set(views.map((v) => VIEWS[v].hour))].sort((a, b) => a - b);
  for (const hour of hours) {
    await page.evaluate((hour) => window.__game.setHour(hour), hour);
    for (const r of list) {
      const at = await page.evaluate(async (def) => {
        const g = window.__game;
        const [c] = g.showCivics([{ def }], { x: 1000, z: 900 }, 100);
        await g.waitFrames(4);
        return { x: c.x, z: c.z, tall: g.getCivics?.().find((k) => k.id === c.id)?.height };
      }, r.id);
      const tall =
        {
          'park-tower': 27,
          'park-ship': 12,
          'park-wheel': 17,
          'park-slide': 17,
          'park-haunted': 13,
          'park-gate': 9,
        }[r.id] ?? Math.min(r.w, 8);
      const reach = Math.max(Math.hypot(r.w, r.d) * 0.62, tall * 1.02);
      for (const v of views.filter((x) => VIEWS[x].hour === hour)) {
        const o = VIEWS[v];
        const distance = o.at ?? reach * o.far + 8;
        await page.evaluate(
          async ({ at, o, distance, tilt }) => {
            const g = window.__game;
            g.setLod(o.lod ?? null);
            g.setCamera({ x: at.x, z: at.z, distance, yaw: o.yaw, tilt });
            await g.waitFrames(10);
          },
          { at, o, distance, tilt: o.pitch - lean(distance) },
        );
        await page.waitForTimeout(Number(flag('run', '0')) * 1000);
        // The camera looks at its foot: keep more of the picture above that than below.
        await page.screenshot({
          path: `${out}/${r.id}-${v}.png`,
          clip: { x: 0, y: H * 0.02, width: W, height: H },
        });
      }
    }
  }
  await page.close();
  const sheet = flag('sheet');
  if (sheet) {
    const cols = Number(flag('cols', '4'));
    const src = (f) => `data:image/png;base64,${readFileSync(`${out}/${f}.png`).toString('base64')}`;
    const html = `<!doctype html><meta charset="utf8"><style>
      body { margin: 0; padding: 24px; width: 1600px; box-sizing: border-box; background: #fbf7ee; color: #2f3a46;
        font: 700 19px ui-rounded, 'SF Pro Rounded', system-ui, sans-serif; }
      h1 { font-size: 34px; margin: 0 0 14px; }
      .grid { display: grid; grid-template-columns: repeat(${cols}, 1fr); gap: 14px; }
      img { display: block; width: 100%; border-radius: 14px; }
      p { margin: 5px 4px 8px; }</style>
      <h1>${flag('title', 'The theme park’s rides')}</h1><div class="grid">${list
        .flatMap((r) =>
          views.map((v, i) => `<div><img src="${src(`${r.id}-${v}`)}"><p>${i ? '&nbsp;' : r.name}</p></div>`),
        )
        .join('')}</div>`;
    const p = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
    await p.setContent(html, { waitUntil: 'load' });
    await p.screenshot({ path: sheet, fullPage: true, type: 'jpeg', quality: 84 });
  }
} finally {
  await browser.close();
  stop();
}
