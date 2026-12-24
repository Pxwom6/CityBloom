// Dev (theme park): a whole park in the game's own light, and what it costs to draw.
// Usage: node scripts/dev/parkscene.mjs outDir [--size 1200x700] [--port 4270] [--phone] [--hours 13,21.5]
import { mkdirSync } from 'node:fs';
import { open } from './park/open.mjs';

const argv = process.argv.slice(2);
const VALUES = ['size', 'port', 'hours'];
const flag = (name, d) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : d;
};
const [out] = argv.filter((a, i) => !a.startsWith('--') && !VALUES.includes(argv[i - 1]?.slice(2)));
if (!out) throw new Error('usage: node scripts/dev/parkscene.mjs outDir');
const [width, height] = flag('size', '1200x700').split('x').map(Number);
const phone = argv.includes('--phone');
mkdirSync(out, { recursive: true });

// Metres from the park's middle; the gate is to the south, where every front looks.
const THINGS = [
  ['coaster-noodle', -72, -64],
  ['coaster-dipper', 74, -50],
  ['coaster-caterpillar', -52, 34],
  ['park-gate', 0, 96],
  ['park-carousel', 20, 72],
  ['park-teacups', 20, 44],
  ['park-slide', 18, 16],
  ['park-dodgems', 48, 72],
  ['park-haunted', 48, 42],
  ['park-tower', 44, 16],
  ['park-wheel', 78, 66],
  ['park-ship', 78, 38],
  ['park-popcorn', -10, 84],
  ['park-icecream', -10, 74],
  ['park-balloons', -10, 64],
  ['park-bench', -10, 4],
  ['park-bench', 32, 58],
  ['park-queue', -26, 8],
  ['park-queue', 70, 8],
];
const PATHS = [
  [-4, -2, 4, 98],
  [-120, -6, 120, 0],
  [4, 54, 94, 58],
  [4, 26, 94, 30],
  [-96, 56, -4, 60],
];
const VIEWS = {
  all: { eye: [70, 84, 176], at: [0, 2, 10], fov: 45 },
  gate: { eye: [-7, 4.4, 122], at: [10, 11, 30], fov: 60 },
  walk: { eye: [-2, 2.6, 66], at: [34, 6, 6], fov: 65 },
};

const { page, all, close } = await open({ port: Number(flag('port', '4270')), width, height, scale: phone ? 3 : 2, phone }); // prettier-ignore
try {
  const kinds = new Map(all.map((r) => [r.id, r]));
  const mid = { x: 1000, z: 1000 };
  const stats = () => page.evaluate(async () => {
    const g = window.__game;
    // (What is near and far is sorted out over some frames: once it has stopped changing.)
    let was = '';
    for (let i = 0, same = 0; i < 40 && same < 4; i++) {
      await g.waitFrames(6);
      await new Promise((r) => setTimeout(r, 120));
      const { calls, triangles } = (await g.getState()).renderStats;
      same = was === `${calls} ${triangles}` ? same + 1 : 0;
      was = `${calls} ${triangles}`;
    }
    const [calls, triangles] = was.split(' ').map(Number);
    return { calls, triangles };
  }); // prettier-ignore
  const look = (v) =>
    page.evaluate(
      async ({ v, mid }) => {
        const g = window.__game;
        const y = await window.__stage.ground(mid.x, mid.z);
        const put = ([x, up, z]) => [mid.x + x, y + up, mid.z + z];
        g.setCamera({ x: mid.x, z: mid.z, distance: 200, yaw: 0, tilt: 0 });
        await window.__stage.look({ eye: put(v.eye), at: put(v.at), fov: v.fov });
      },
      { v, mid },
    );
  if (phone) await page.evaluate(() => window.__game.setSettings({ quality: 'phone' }));
  await page.evaluate(
    async ({ things, paths, mid }) => {
      const g = window.__game;
      g.showCivics(
        things.map(([def, x, z]) => ({ def, on: { x: mid.x + x, z: mid.z + z, angle: 0 } })),
        mid,
        400,
      );
      window.__stage.clear();
      for (const [x0, z0, x1, z1] of paths)
        await window.__stage.path(mid.x + x0, mid.z + z0, mid.x + x1, mid.z + z1);
      for (const [def, x, z] of things)
        if (def.startsWith('coaster-')) await window.__stage.board(def, mid.x + x, mid.z + z);
      await g.waitFrames(30);
    },
    { things: THINGS, paths: PATHS, mid },
  );
  const sum = (k) => THINGS.reduce((s, [id]) => s + kinds.get(id)[k], 0);
  console.log(`all of it: near ${sum('near')}, far ${sum('far')}, sky ${sum('sky')} triangles`);
  const shown = [];
  for (const hour of flag('hours', '13,21.5').split(',').map(Number)) {
    await page.evaluate((h) => window.__game.setHour(h), hour);
    for (const [name, v] of Object.entries(VIEWS)) {
      await look(v);
      const { calls, triangles } = await stats();
      shown.push({ name, v, hour, calls, triangles });
      await page.waitForTimeout(500);
      await page.screenshot({
        path: `${out}/${name}-${hour >= 19 ? 'night' : 'day'}${phone ? '-phone' : ''}.png`,
      });
    }
  }
  // The same views once more with the park taken away.
  await page.evaluate(async () => {
    await window.__stage.empty();
    await window.__game.waitFrames(30);
  });
  for (const { name, v, hour, ...on } of shown) {
    await page.evaluate((h) => window.__game.setHour(h), hour);
    await look(v);
    const off = await stats();
    console.log(`${name} at ${hour}: the park is ${on.calls - off.calls} calls, ${on.triangles - off.triangles} triangles (${on.calls} and ${on.triangles} in all)`); // prettier-ignore
  }
} finally {
  await close();
}
