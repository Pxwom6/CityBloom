// Dev (new buildings): a district of towers photographed through the game: a grid of streets with towers of flats
// in the middle and houses and small shops round the edge, mixed as a city mixes them, in the game's own paints.
// Usage: node scripts/dev/towerstreet.mjs outDir [--dist dist-next] [--views street,above,…] [--seed 1]
//        [--mix show|city|poor|rich] [--size 1600x1000] [--port 4380] [--name show] [--low 0.25]
//        [--day 13]  another hour for the views by day
//        `--low`: the share of houses and shops among the towers (the outer streets are all houses and shops)
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const argv = process.argv.slice(2);
const flag = (name, d) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : d;
};
const out = argv[0];
if (!out || out.startsWith('--')) throw new Error('usage: node scripts/dev/towerstreet.mjs outDir');
const [W, H] = flag('size', '1600x1000').split('x').map(Number);
const PORT = Number(flag('port', '4380'));
const mix = flag('mix', 'show');
const name = flag('name', mix);
mkdirSync(out, { recursive: true });

const all = (type, n, each = 1) =>
  Object.fromEntries(Array.from({ length: n }, (_, k) => [k ? `${type}-${k + 1}` : type, each]));
/** How often each tower stands: as grown cities have them (a census of the 100,000-people one), or all alike. */
const MIXES = {
  city: {
    ...all('R213', 5, 24),
    ...all('R212', 4, 5),
    ...all('R211', 2, 3),
    'R203-2': 1,
    'R203-3': 2,
    'R203-6': 2,
    'R203-7': 2,
  },
  poor: {
    ...all('R201', 2, 12),
    'R203-2': 5,
    'R203-3': 9,
    'R203-6': 9,
    'R203-7': 9,
    'R202-2': 5,
    'R202-3': 5,
    R203: 1,
    R202: 1,
  },
  rich: { ...all('R221', 2), ...all('R222', 4), ...all('R223', 5) },
  show: {
    ...all('R201', 2),
    ...all('R202', 4),
    ...all('R203', 5),
    ...all('R211', 2),
    ...all('R212', 4),
    ...all('R213', 5),
    ...all('R221', 2),
    ...all('R222', 4),
    ...all('R223', 5),
  },
};
/** The houses and small shops of a middling city. */
const LOW = {
  'R003-2': 2,
  'R003-3': 2,
  'R012-2': 2,
  'R012-3': 2,
  'R013-2': 5,
  'R013-3': 5,
  'R013-4': 5,
  'C012-2': 2,
  'C012-3': 2,
  C013: 2,
  'C013-2': 4,
  'C013-3': 4,
};

/** The same of the shopping and office towers. */
const OFFICES = {
  city: { C213: 8, 'C213-2': 8, 'C213-3': 7, 'C213-4': 8, 'C213-5': 7, ...all('C212', 4, 5), ...all('C211', 2, 5), ...all('C201', 2, 2), ...all('C202', 4), ...all('C203', 5) }, // prettier-ignore
  poor: { ...all('C201', 2, 6), ...all('C202', 4, 3), ...all('C203', 5) },
  rich: { ...all('C221', 2), ...all('C222', 4), ...all('C223', 5) },
};
OFFICES.show = Object.fromEntries(Object.values(OFFICES).flatMap((m) => Object.keys(m).map((id) => [id, 1])));
/** The high streets round a downtown. */
const HIGH_STREETS = { ...all('C101', 2), ...all('C102', 3), ...all('C103', 3), ...all('C111', 2, 2), ...all('C112', 3, 2), ...all('C113', 4, 3), ...all('C121', 2), ...all('C122', 3), ...all('C123', 3) }; // prettier-ignore
const offices = flag('of', 'flats') === 'offices';

/** Where the camera looks (from the middle of the district), from which side, how steeply and how far off. */
const VIEWS = {
  street: { x: -40, z: 1, yaw: 1.5, pitch: 0.1, distance: 60, top: 0.02, hour: 13 },
  streetNight: { x: -40, z: 1, yaw: 1.5, pitch: 0.1, distance: 60, top: 0.02, hour: 21.5 },
  avenue: { x: 60, z: 1, yaw: 1.57, pitch: 0.12, distance: 285, top: 0, hour: 13 },
  avenueNight: { x: 60, z: 1, yaw: 1.57, pitch: 0.12, distance: 285, top: 0, hour: 21.5 },
  edge: { x: 0, z: 60, yaw: 0.42, pitch: 0.2, distance: 420, top: 0.1, hour: 13 },
  edgeNight: { x: 0, z: 60, yaw: 0.42, pitch: 0.2, distance: 420, top: 0.1, hour: 21.5 },
  downtown: { x: -10, z: 20, yaw: 0.36, pitch: 0.24, distance: 430, top: 0.12, hour: 13 },
  downtownNight: { x: -10, z: 20, yaw: 0.36, pitch: 0.24, distance: 430, top: 0.12, hour: 21.5 },
  corner: { x: 0, z: 0, yaw: 0.75, pitch: 0.2, distance: 110, top: 0.05, hour: 13 },
  picture: { x: 0, z: -70, yaw: 0.5, pitch: 0.2, distance: 330, top: 0.05, hour: 13 },
  pictureNight: { x: 0, z: -70, yaw: 0.5, pitch: 0.2, distance: 330, top: 0.05, hour: 21.5 },
  above: { x: 0, z: -10, yaw: 0.5, pitch: 0.62, distance: 430, top: 0.12, hour: 13 },
  aboveNight: { x: 0, z: -10, yaw: 0.5, pitch: 0.62, distance: 430, top: 0.12, hour: 21.5 },
  other: { x: 0, z: -10, yaw: 3.7, pitch: 0.5, distance: 430, top: 0.12, hour: 13 },
  skyline: { x: 0, z: -100, yaw: 0.35, pitch: 0.1, distance: 900, top: 0, hour: 13 },
  far: { x: 0, z: 0, yaw: 0.5, pitch: 0.45, distance: 1100, top: 0.09, hour: 13 },
};
/** Another hour for the views by day, to try the light. */
const DAY = Number(flag('day', '0'));
if (DAY) for (const v of Object.values(VIEWS)) if (v.hour === 13) v.hour = DAY;
const views = flag('views', 'picture,above,pictureNight,skyline').split(',');
const lean = (d) => {
  const t = Math.min(1, Math.max(0, (d - 25) / (2600 - 25)));
  return 0.32 + (1 - 0.32) * t * t * (3 - 2 * t);
};

const dist = flag('dist', 'dist-next');
const server = spawn(
  'npx',
  ['vite', 'preview', '--outDir', dist, '--port', String(PORT), '--strictPort', '--host', '127.0.0.1'],
  { stdio: 'ignore', detached: true },
);
const browser = await chromium.launch({
  args:
    process.env.METAL === '0'
      ? ['--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist']
      : ['--use-angle=metal'],
});
try {
  for (let k = 0; k < 60; k++) {
    if (
      await fetch(`http://127.0.0.1:${PORT}/`).then(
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
  page.on('pageerror', (e) => console.log(`page: ${e}`));
  await page.addInitScript(() =>
    localStorage.setItem('citybloom.settings', JSON.stringify({ tips: false, graphicsChecked: true })),
  );
  await page.goto(`http://127.0.0.1:${PORT}/?paused=1&seed=models&preset=lakes`);
  await page.waitForFunction(() => window.__game?.ready, null, { timeout: 120000 });
  await page.waitForTimeout(2500); // the loading screen's fade
  await page.addStyleTag({ content: '#ui { display: none !important; }' });
  const mid = await page.evaluate(
    async ({ towers, low, share, seed }) => {
      const g = window.__game;
      const z0 = (await g.getState()).highwayZ;
      await g.dispatch({ type: 'cheat', cheat: 'unlockAll' });
      await g.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 9_000_000 });
      const road = async (a, b) =>
        (await g.dispatch({ type: 'buildRoad', road: 'street', points: [a, b] })).ok;
      // Five streets, 74 m apart so that two of the deepest lots fit between them, and three across.
      const STREETS = [-148, -74, 0, 74, 148];
      const ACROSS = [120, 304, 488];
      await road({ x: 24, z: z0 }, { x: ACROSS[2], z: z0 });
      for (const x of ACROSS)
        for (const s of [-1, 1])
          for (const k of [0, 1]) await road({ x, z: z0 + s * 74 * k }, { x, z: z0 + s * 74 * (k + 1) });
      const laid = [];
      for (const dz of STREETS) {
        if (dz !== 0)
          for (const k of [0, 1]) await road({ x: ACROSS[k], z: z0 + dz }, { x: ACROSS[k + 1], z: z0 + dz });
        laid.push(dz);
      }
      await g.waitFrames(10);
      const width = 8.4;
      const designs = new Map(g.getHandDesigns().map((d) => [d.id, d]));
      const ids = [...Object.keys(towers), ...Object.keys(low)].filter((id) => designs.has(id));
      // Which look of a design's type wears it, by trying them, each well apart: the game gives a building
      // another look where its neighbour already wears the one it would have.
      const looks = new Map(ids.map((id) => [id, []]));
      const LOOKS = 12;
      const tried = ids.flatMap((id, n) =>
        Array.from({ length: LOOKS }, (_, k) => {
          const d = designs.get(id);
          const c = n * LOOKS + k;
          const at = { x: 80 + (c % 36) * 50, z: z0 + 260 + Math.floor(c / 36) * 45 };
          return { def: d.def, w: d.w / 8, d: d.d / 8, at, variant: k };
        }),
      );
      g.standBuildings(tried, 1000);
      await g.waitFrames(10);
      for (const m of g.getModels()) {
        const k = m.id - 9_101_000;
        const id = ids[Math.floor(k / LOOKS)];
        if (k >= 0 && k < tried.length && m.hand === id) looks.get(id).push(k % LOOKS);
      }
      // Out of the pictures with them: all to the far corner of the map, behind the camera.
      g.standBuildings(
        tried.map((it) => ({ ...it, at: { x: 20, z: 2020 } })),
        1000,
      );
      // A small generator of its own, so a seed always gives the same streets.
      let r = Math.imul(seed, 0x9e3779b9);
      const roll = () => {
        r = (r + 0x6d2b79f5) | 0;
        let t = Math.imul(r ^ (r >>> 15), 1 | r);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
      const recent = [];
      const pick = (weights) => {
        const from = Object.keys(weights).filter((id) => looks.get(id)?.length);
        const free = from.filter((id) => !recent.includes(id));
        const list = free.length ? free : from;
        const total = list.reduce((s, id) => s + weights[id], 0);
        let at = roll() * total;
        const id = list.find((x) => (at -= weights[x]) < 0) ?? list[0];
        recent.push(id);
        if (recent.length > Math.min(9, from.length - 1)) recent.shift();
        return id;
      };
      const items = [];
      const names = [];
      const used = new Map();
      for (const [row, dz] of laid.entries())
        for (const north of [true, false])
          for (const k of [0, 1]) {
            const [x0, x1] = [ACROSS[k] + width, ACROSS[k + 1] - width];
            const edge = (row === 0 && north) || (row === laid.length - 1 && !north);
            const line = [];
            let room = x1 - x0;
            for (let tries = 0; tries < 12 && room >= 8; tries++) {
              const id = edge || roll() < share ? pick(low) : pick(towers);
              const d = designs.get(id);
              if (d.w > room) continue;
              line.push([id, d]);
              room -= d.w;
            }
            // What is left over is shared out as gaps, on whole cells as lots are.
            let x = x0 + room / 2;
            for (const [id, d] of line) {
              const set = looks.get(id);
              const n = used.get(id) ?? Math.floor(roll() * set.length);
              used.set(id, n + 1);
              items.push({
                def: d.def,
                w: d.w / 8,
                d: d.d / 8,
                at: { x: x + d.w / 2, z: z0 + dz + (north ? -1 : 1) * (width + d.d / 2) },
                angle: north ? 0 : Math.PI,
                variant: set[n % set.length],
              });
              names.push(id);
              x += d.w;
            }
          }
      g.standBuildings(items);
      await g.waitFrames(10);
      return {
        x: ACROSS[1],
        z: z0,
        n: items.length,
        // How often each was wanted, and how often it stands: the game changes a look beside its twin.
        stood: ids
          .map((id) => {
            const wears = g.getModels().filter((m) => m.id >= 9_100_000 && m.id < 9_100_000 + items.length);
            return `${id} ${names.filter((n) => n === id).length}/${wears.filter((m) => m.hand === id).length}`;
          })
          .join(', '),
      };
    },
    {
      towers: (offices ? OFFICES : MIXES)[mix] ?? (offices ? OFFICES : MIXES).show,
      low: offices ? HIGH_STREETS : LOW,
      share: Number(flag('low', '0.25')),
      seed: Number(flag('seed', '1')),
    },
  );
  console.log(`${mid.n} buildings; ${mid.stood}`);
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
    await page.screenshot({
      path: `${out}/${name}-${v}.png`,
      clip: { x: 0, y: Math.round(H * o.top), width: W, height: H },
    });
  }
} finally {
  await browser.close();
  process.kill(-server.pid);
}
