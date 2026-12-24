// Dev (theme park): pictures of the ready-made coasters in the game's own light, their trains at the best spot.
// Usage: node scripts/dev/coastershot.mjs outDir [caterpillar|dipper|noodle …] [--views park,train,front,…]
//        [--size 1200x700] [--port 4270] [--sheet sheet.jpg] [--cols 3] [--title …] [--phone]
// Views: `park` (all of it), `train` (beside the train), `front` (the front seat), `frontNN` (NN seconds in),
// `above`, `road` (from the gate), `station`; each with `@night` or `@dusk` after it for another hour, `@far`, `@sky`.
import { mkdirSync } from 'node:fs';
import { open, sheet } from './park/open.mjs';

const argv = process.argv.slice(2);
const VALUES = ['views', 'size', 'port', 'sheet', 'cols', 'title', 'note'];
const flag = (name, d) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : d;
};
const [out, ...ids] = argv.filter((a, i) => !a.startsWith('--') && !VALUES.includes(argv[i - 1]?.slice(2)));
if (!out) throw new Error('usage: node scripts/dev/coastershot.mjs outDir [id …]');
const views = flag('views', 'park,train,front').split(',');
const [width, height] = flag('size', '1200x700').split('x').map(Number);
const HOURS = { night: 21.5, dusk: 18.4, day: 13 };
mkdirSync(out, { recursive: true });

const { page, browser, all, close } = await open({
  port: Number(flag('port', '4270')),
  width,
  height,
  scale: argv.includes('--phone') ? 3 : 2,
  phone: argv.includes('--phone'),
});
try {
  const list = all.filter((r) => r.id.startsWith('coaster-') && (!ids.length || ids.includes(r.id.slice(8))));
  const pictures = [];
  const shot = new Map();
  const hourOf = (v) => HOURS[v.split('@')[1]] ?? 13;
  for (const hour of [...new Set(views.map(hourOf))].sort((a, b) => a - b)) {
    await page.evaluate((h) => window.__game.setHour(h), hour);
    for (const r of list) {
      const at = await page.evaluate(async (def) => {
        const g = window.__game;
        const [c] = g.showCivics([{ def }], { x: 1000, z: 900 }, 100);
        window.__stage.clear();
        await window.__stage.board(def, c.x, c.z);
        await g.waitFrames(4);
        return { x: c.x, z: c.z, y: await window.__stage.ground(c.x, c.z) };
      }, r.id);
      for (const v of views.filter((q) => hourOf(q) === hour)) {
        const [view, how] = v.split('@');
        const spot = await page.evaluate(
          async ({ view, lod }) => {
            window.__game.setLod(lod);
            const sec = /^front(\d+)$/.exec(view);
            return window.__stage.run(sec ? Number(sec[1]) : 'best');
          },
          { view, lod: how === 'far' || how === 'sky' ? how : null },
        );
        const reach = Math.hypot(r.w, r.d);
        const beside = [-spot.way[2], spot.way[0]];
        const l = Math.hypot(...beside) || 1;
        // From whichever side the picture has more of the coaster in it: the one the middle lies beyond.
        const side = (beside[0] * (at.x - spot.x) + beside[1] * (at.z - spot.z)) / l > 0 ? -1 : 1;
        const [sx, sz] = [(beside[0] / l) * side, (beside[1] / l) * side];
        const [y, back] = [at.y, spot.way];
        const cameras = {
          park: { eye: [at.x - reach * 0.34, y + reach * 0.34, at.z + reach * 0.62], at: [at.x, y + 5, at.z + r.d * 0.05], fov: 42 }, // prettier-ignore
          above: { eye: [at.x, y + reach * 1.15, at.z + reach * 0.35], at: [at.x, y, at.z], fov: 45 },
          road: {
            eye: [at.x + r.w * 0.2, y + 2.2, at.z + r.d * 0.5 + 26],
            at: [at.x - 6, y + 9, at.z],
            fov: 55,
          },
          station: { eye: [at.x + r.w * 0.34, y + 7, at.z + r.d * 0.5 + 8], at: [at.x, y + 3, at.z + r.d * 0.2], fov: 45 }, // prettier-ignore
          train: { eye: [spot.x + sx * 13 + back[0] * 9, spot.y + 2.5, spot.z + sz * 13 + back[2] * 9], at: [spot.x - back[0] * 4, spot.y - 1, spot.z - back[2] * 4], fov: 45 }, // prettier-ignore
          close: { eye: [spot.x + sx * 6 + back[0] * 5, spot.y + 1.2, spot.z + sz * 6 + back[2] * 5], at: [spot.x - back[0] * 3, spot.y - 1, spot.z - back[2] * 3], fov: 45 }, // prettier-ignore
        };
        await page.evaluate(
          async ({ how, at }) => {
            const g = window.__game;
            g.setCamera({ x: at.x, z: at.z, distance: 200, yaw: 0.4, tilt: 0 });
            await window.__stage.look(how);
            await g.waitFrames(12);
          },
          { how: view.startsWith('front') ? { seat: 0, fov: 72 } : cameras[view], at },
        );
        await page.waitForTimeout(400);
        const file = `${out}/${r.id}-${v.replace('@', '-')}.png`;
        await page.screenshot({ path: file });
        await page.evaluate(() => window.__stage.look(null));
        shot.set(`${r.id} ${v}`, file);
      }
    }
  }
  for (const r of list) {
    const f = r.facts;
    console.log(`${r.id}: near ${r.near}, far ${r.far}, sky ${r.sky}; ${JSON.stringify(f)}`);
    views.forEach((v, i) =>
      pictures.push([
        shot.get(`${r.id} ${v}`),
        i === 0 ? `${r.name}: ${f.score} of 10, ${f.drop} m drop, ${f.speed} km/h` : '',
      ]),
    );
  }
  const to = flag('sheet');
  if (to)
    await sheet(browser, to, {
      title: flag('title', 'The three ready-made coasters'),
      note: flag('note', ''),
      cols: Number(flag('cols', String(views.length))),
      pictures,
    });
} finally {
  await close();
}
