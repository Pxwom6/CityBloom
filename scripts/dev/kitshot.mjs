// Dev (new buildings): photographs designs one at a time, in two builds of the game, from the very same
// camera in the same light: `dist-test` (the models as they are) and `dist-next` (the remodelled ones from
// assets/models/next standing in: MODELS_NEXT=1 npx vite build --mode test --outDir dist-next).
// Usage: node scripts/dev/kitshot.mjs outDir R013-2 [id …] [--views street,above,night,back,low,far,sky]
//        [--dists old=dist-test,new=dist-next] (any folders) [--size 760] [--look 0] [--port 4191]
// `--look n` takes the design's nth paint. Draws on the Mac's graphics chip, without a window (METAL=0: in software).
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const argv = process.argv.slice(2);
const flags = ['views', 'dists', 'size', 'look', 'port'];
const flag = (name, d) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : d;
};
const [out, ...ids] = argv.filter((a, i) => !a.startsWith('--') && !flags.includes(argv[i - 1]?.slice(2)));
if (!out || !ids.length) throw new Error('usage: node scripts/dev/kitshot.mjs outDir id …');
const views = flag('views', 'street,above,night').split(',');
const dists = flag('dists', 'old=dist-test,new=dist-next')
  .split(',')
  .map((d) => d.split('='));
const SIZE = Number(flag('size', '760'));
const LOOK = Number(flag('look', '0'));
mkdirSync(out, { recursive: true });

/** A view: how far round, how steeply down, how far off (times the building's reach), the hour, the detail. */
const VIEWS = {
  street: { yaw: 0.62, pitch: 0.24, far: 1.45, hour: 13 },
  other: { yaw: -0.62, pitch: 0.24, far: 1.45, hour: 13 },
  back: { yaw: Math.PI - 0.6, pitch: 0.3, far: 1.45, hour: 13 },
  above: { yaw: 0.5, pitch: 0.72, far: 2.1, hour: 13 },
  top: { yaw: 0.5, pitch: 1.1, far: 1.45, hour: 13 },
  night: { yaw: 0.62, pitch: 0.24, far: 1.45, hour: 21.5 },
  far: { yaw: 0.62, pitch: 0.24, far: 1.45, hour: 13, lod: 'far' },
  sky: { yaw: 0.62, pitch: 0.24, far: 1.45, hour: 13, lod: 'sky' },
  // The middle of the fade from near to far, as the game draws it: a frame missing from either is speckled.
  fade: { yaw: 0.5, pitch: 0.4, at: 200, hour: 13 },
  'fade-near': { yaw: 0.5, pitch: 0.4, at: 200, hour: 13, lod: 'near' },
  'fade-far': { yaw: 0.5, pitch: 0.4, at: 200, hour: 13, lod: 'far' },
  // From where one takes over from the next (m), a small building a few pixels tall.
  'far-there': { yaw: 0.62, pitch: 0.4, at: 230, hour: 13, lod: 'far' },
  'near-there': { yaw: 0.62, pitch: 0.4, at: 230, hour: 13, lod: 'near' },
  'sky-there': { yaw: 0.62, pitch: 0.5, at: 620, hour: 13, lod: 'sky' },
  'far-beyond': { yaw: 0.62, pitch: 0.5, at: 620, hour: 13, lod: 'far' },
};
/** The camera's own lean at a distance (src/render/camera.ts), which `tilt` is added to. */
const lean = (d) => {
  const t = Math.min(1, Math.max(0, (d - 25) / (2600 - 25)));
  return 0.32 + (1 - 0.32) * t * t * (3 - 2 * t);
};

const browser = await chromium.launch({
  args:
    process.env.METAL === '0'
      ? ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist']
      : ['--use-angle=metal'],
});
let port = Number(flag('port', '4191')) - 1;
try {
  for (const [label, dist] of dists) {
    port++;
    const server = spawn(
      'npx',
      ['vite', 'preview', '--outDir', dist, '--port', String(port), '--strictPort', '--host', '127.0.0.1'],
      {
        stdio: 'ignore',
        detached: true,
      },
    );
    try {
      for (let k = 0; k < 60; k++) {
        const up = await fetch(`http://127.0.0.1:${port}/`).then(
          (r) => r.ok,
          () => false,
        );
        if (up) break;
        await new Promise((r) => setTimeout(r, 500));
      }
      const page = await browser.newPage({
        viewport: { width: SIZE, height: Math.round(SIZE * 1.4) },
        deviceScaleFactor: 2,
      });
      page.on('pageerror', (e) => console.log(`${label}: ${e}`));
      await page.addInitScript(() =>
        localStorage.setItem('citybloom.settings', JSON.stringify({ tips: false, graphicsChecked: true })),
      );
      // The map editor's flat, empty land: nothing in front of the building.
      await page.goto(`http://127.0.0.1:${port}/?editor=new&flat=1&seed=models&preset=lakes&name=Studio`);
      await page.waitForFunction(() => window.__game?.ready, null, { timeout: 60000 });
      await page.waitForTimeout(2500); // the loading screen's fade
      await page.addStyleTag({ content: '#ui { display: none !important; }' });
      // The hours in order, so the clock only ever runs on.
      const hours = [...new Set(views.map((v) => VIEWS[v].hour))].sort((a, b) => a - b);
      for (const hour of hours) {
        // The editor's own clock stands still, at dawn.
        await page.evaluate((hour) => window.__game.setHour(hour), hour);
        for (const id of ids) {
          const at = await page.evaluate(
            async ({ id, LOOK }) => {
              const g = window.__game;
              const d = g.getHandDesigns().find((x) => x.id === id);
              if (!d) return null;
              const row = `${d.def}@${d.w / 8}x${d.d / 8}`;
              const at = { x: 1000, z: 900 };
              // Look by look on its own until it wears this design. A building keeps its look while its
              // type and lot stay the same, so another type stands there in between.
              const other = d.def === 'R001' ? 'C001' : 'R001';
              const one = () => g.getModels().find((m) => m.id === 9_000_000);
              for (let variant = 0, met = 0; ; variant++) {
                if (variant > 96) throw new Error(`${id} is never worn on ${row}`);
                g.showGallery([other], at, 1);
                await g.waitFrames(2);
                g.showGallery([row], at, 1, [{ variant }]);
                await g.waitFrames(3);
                if (one()?.hand === id && met++ === LOOK) break;
              }
              const b = g.getBuildings().find((x) => x.id === 9_000_000);
              return { x: b.x, z: b.z, w: d.w, d: d.d };
            },
            { id, LOOK },
          );
          if (!at) {
            console.log(`${label}: no design ${id}`);
            continue;
          }
          const tall = { R2: 56, C2: 62, I1: 19, I2: 24 }[id.slice(0, 2)] ?? 10;
          const reach = Math.hypot(at.w, at.d) * 0.75 + tall * 0.95;
          for (const v of views.filter((x) => VIEWS[x].hour === hour)) {
            const o = VIEWS[v];
            const distance = o.at ?? reach * o.far + 8;
            await page.evaluate(
              async ({ at, o, distance, tilt }) => {
                const g = window.__game;
                g.setLod(o.lod ?? null);
                g.setCamera({ x: at.x, z: at.z, distance, yaw: o.yaw, tilt });
                await g.waitFrames(8);
              },
              { at, o, distance, tilt: o.pitch - lean(distance) },
            );
            // The camera looks at the building's foot: keep more of the picture above it than below.
            await page.screenshot({
              path: `${out}/${id}-${v}-${label}.png`,
              clip: { x: 0, y: SIZE * (0.7 - 0.66), width: SIZE, height: SIZE },
            });
          }
        }
      }
      await page.close();
    } finally {
      process.kill(-server.pid);
    }
  }
} finally {
  await browser.close();
}
