// Dev (new buildings): one real street, a road laid through the game with buildings both sides, photographed
// in two builds from the very same camera: `dist-test` (the models as they are) and `dist-next` (the remodelled
// ones standing in, see kitshot.mjs). The same types stand on the same lots in the same paints in both.
// Usage: node scripts/dev/kitstreet.mjs outDir [--dists old=dist-test,new=dist-next] [--views street,above,…]
//        [--size 1600x1000]
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const argv = process.argv.slice(2);
const flag = (name, d) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : d;
};
const out = argv[0];
if (!out || out.startsWith('--')) throw new Error('usage: node scripts/dev/kitstreet.mjs outDir');
const dists = flag('dists', 'old=dist-test,new=dist-next')
  .split(',')
  .map((d) => d.split('='));
const [W, H] = flag('size', '1600x1000').split('x').map(Number);
mkdirSync(out, { recursive: true });

/** Each side of the street from where it starts (m from the middle): a design, and which of its paints. */
const NORTH = {
  from: -48,
  row: 'R013-2:1 C013-2:1 C013-2:2 R201-2:1 R013-2:0 R013-2:3 I101-2:1 C013-2:0 R013-2:2',
};
// Open on the right, where the camera stands.
const SOUTH = { from: -72, row: 'R013-2:3 C013-2:3 C013-2:4 R013-2:1 R201-2:3 R013-2:0' };

/** Where the camera looks (from the street's middle), from which side, how steeply and how far off; `top`: the crop. */
const VIEWS = {
  street: { x: 2, z: -10, yaw: 0.42, pitch: 0.16, distance: 94, top: 0, hour: 13 },
  above: { x: 0, z: 0, yaw: 0.45, pitch: 0.6, distance: 142, top: 0.09, hour: 13 },
  night: { x: 2, z: -10, yaw: 0.42, pitch: 0.16, distance: 94, top: 0, hour: 21.5 },
  aboveNight: { x: 0, z: 0, yaw: 0.45, pitch: 0.6, distance: 142, top: 0.09, hour: 21.5 },
};
const views = flag('views', Object.keys(VIEWS).join(',')).split(',');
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
let port = 4194;
try {
  for (const [label, dist] of dists) {
    port++;
    const server = spawn(
      'npx',
      ['vite', 'preview', '--outDir', dist, '--port', String(port), '--strictPort', '--host', '127.0.0.1'],
      { stdio: 'ignore', detached: true },
    );
    try {
      for (let k = 0; k < 60; k++) {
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
        viewport: { width: W, height: Math.round(H * 1.5) },
        deviceScaleFactor: 1.5,
      });
      page.on('pageerror', (e) => console.log(`${label}: ${e}`));
      await page.addInitScript(() =>
        localStorage.setItem('citybloom.settings', JSON.stringify({ tips: false, graphicsChecked: true })),
      );
      await page.goto(`http://127.0.0.1:${port}/?paused=1&seed=models&preset=lakes`);
      await page.waitForFunction(() => window.__game?.ready, null, { timeout: 60000 });
      await page.waitForTimeout(2500); // the loading screen's fade
      await page.addStyleTag({ content: '#ui { display: none !important; }' });
      const mid = await page.evaluate(
        async ({ NORTH, SOUTH }) => {
          const g = window.__game;
          const s = await g.getState();
          const z0 = s.highwayZ;
          await g.dispatch({ type: 'cheat', cheat: 'unlockAll' });
          await g.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 900000 });
          const road = async (a, b) => {
            const r = await g.dispatch({ type: 'buildRoad', road: 'street', points: [a, b] });
            if (!r.ok) console.log('road refused', r.reason);
            return r.ok;
          };
          const c = { x: 260, z: z0 };
          const lists = [NORTH.row.split(' '), SOUTH.row.split(' ')];
          await road({ x: 24, z: z0 }, { x: 440, z: z0 });
          await g.waitFrames(10);
          const width = 8.4;
          // Which look of a design's type wears it, by trying them (as kitshot.mjs does).
          const designs = new Map(g.getHandDesigns().map((d) => [d.id, d]));
          const looks = new Map();
          for (const id of new Set([...lists[0], ...lists[1]].map((x) => x.split(':')[0]))) {
            const d = designs.get(id);
            const found = [];
            for (let from = 0; from < 48 && found.length < 6; from += 12) {
              // Far apart, so none is another's neighbour; new ids, so each look is fresh.
              const items = Array.from({ length: 12 }, (_, k) => ({
                def: d.def,
                w: d.w / 8,
                d: d.d / 8,
                at: { x: 200 + k * 60, z: z0 + 700 },
                variant: from + k,
              }));
              const base = 1000 + looks.size * 100 + from;
              g.standBuildings(items, base);
              await g.waitFrames(3);
              for (const m of g.getModels())
                if (m.id >= 9_100_000 + base && m.id < 9_100_000 + base + 12 && m.hand === id)
                  found.push(from + (m.id - 9_100_000 - base));
            }
            looks.set(
              id,
              found.sort((a, b) => a - b),
            );
          }
          const items = [];
          const row = (list, from, north) => {
            let x = c.x + from;
            for (const one of list) {
              const [id, k] = one.split(':');
              const d = designs.get(id);
              const set = looks.get(id);
              items.push({
                def: d.def,
                w: d.w / 8,
                d: d.d / 8,
                at: { x: x + d.w / 2, z: c.z + (north ? -1 : 1) * (width + d.d / 2) },
                angle: north ? 0 : Math.PI,
                variant: set[Number(k) % set.length],
              });
              x += d.w;
            }
          };
          row(lists[0], NORTH.from, true);
          row(lists[1], SOUTH.from, false);
          g.standBuildings(items);
          await g.waitFrames(10);
          const worn = g.getModels().filter((m) => m.id >= 9_100_000 && m.id < 9_100_000 + items.length);
          console.log(worn.map((m) => m.hand).join(' '));
          return { ...c, worn: worn.map((m) => m.hand) };
        },
        { NORTH, SOUTH },
      );
      console.log(label, mid.worn.join(' '));
      for (const v of [...views].sort((a, b) => VIEWS[a].hour - VIEWS[b].hour)) {
        const o = VIEWS[v];
        await page.evaluate(
          async ({ o, mid, tilt }) => {
            const g = window.__game;
            g.setHour(o.hour);
            g.setCamera({ x: mid.x + o.x, z: mid.z + o.z, distance: o.distance, yaw: o.yaw, tilt });
            await g.waitFrames(20);
          },
          { o, mid, tilt: o.pitch - lean(o.distance) },
        );
        // The camera looks at the ground: keep what stands on it rather than the grass in front.
        await page.screenshot({
          path: `${out}/street-${v}-${label}.png`,
          clip: { x: 0, y: Math.round(H * o.top), width: W, height: H },
        });
      }
      await page.close();
    } finally {
      process.kill(-server.pid);
    }
  }
} finally {
  await browser.close();
}
