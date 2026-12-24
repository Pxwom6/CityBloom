// Dev (theme park): pictures of the park's rides in the game's own light, each from the same few places.
// Usage: node scripts/dev/parkshot.mjs outDir [id …] [--views day,back,above,night,far,sky,small] [--size 760x700]
//        [--port 4270] [--url http://…] [--sheet sheet.jpg] [--cols 4] [--run 0.6]
// A Vite dev server is started on the port unless one answers there already (leave one running to be quick:
// npx vite --config scripts/dev/park/vite.config.ts --mode test --port 4270 --strictPort --host 127.0.0.1). Draws on the Mac's graphics chip, without a window.
import { mkdirSync } from 'node:fs';
import { open, sheet } from './park/open.mjs';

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
const FOV = 34;
/** The camera's own lean at a distance (src/render/camera.ts), which `tilt` is added to. */
const lean = (d) => {
  const t = Math.min(1, Math.max(0, (d - 25) / (2600 - 25)));
  return 0.32 + (1 - 0.32) * t * t * (3 - 2 * t);
};

const { page, browser, all, close } = await open({
  port: Number(flag('port', '4270')),
  width: W,
  height: H,
});
try {
  const list = all.filter((r) =>
    ids.length ? ids.some((id) => r.id === id || r.id === `park-${id}`) : r.id.startsWith('park-'),
  );
  for (const r of list) console.log(`${r.id}: near ${r.near}, far ${r.far}, sky ${r.sky}`);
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
          'park-wheel': 16,
          'park-slide': 16,
          'park-haunted': 12.5,
          'park-gate': 10,
          'park-dodgems': 8,
          'park-popcorn': 6.5,
          'park-icecream': 8.5,
          'park-balloons': 7.5,
        }[r.id] ?? Math.min(r.w, 8);
      // A ball round all of it, and the camera so far off that the ball fills the picture.
      const reach = Math.hypot(Math.hypot(r.w, r.d) * 0.4, tall * 0.52);
      for (const v of views.filter((x) => VIEWS[x].hour === hour)) {
        const o = VIEWS[v];
        const distance = o.at ?? ((reach * 1.04) / Math.sin((FOV / 360) * Math.PI)) * (o.far / 1.5);
        await page.evaluate(
          async ({ at, o, distance, tilt, tall, fov }) => {
            const g = window.__game;
            g.setLod(o.lod ?? 'near');
            g.setCamera({ x: at.x, z: at.z, distance, yaw: o.yaw, tilt });
            const y = (await window.__stage.ground(at.x, at.z)) + tall * 0.48;
            const flat = Math.cos(o.pitch) * distance;
            await window.__stage.look({
              eye: [
                at.x + Math.sin(o.yaw) * flat,
                y + Math.sin(o.pitch) * distance,
                at.z + Math.cos(o.yaw) * flat,
              ],
              at: [at.x, y, at.z],
              fov,
            });
            await g.waitFrames(10);
          },
          { at, o, distance, tilt: o.pitch - lean(distance), tall, fov: FOV },
        );
        await page.waitForTimeout(Number(flag('run', '0')) * 1000);
        await page.screenshot({ path: `${out}/${r.id}-${v}.png` });
      }
    }
  }
  const to = flag('sheet');
  if (to)
    await sheet(browser, to, {
      title: flag('title', 'The theme park’s rides'),
      cols: Number(flag('cols', '4')),
      pictures: list.flatMap((r) => views.map((v, i) => [`${out}/${r.id}-${v}.png`, i ? '' : r.name])),
    });
} finally {
  await close();
}
