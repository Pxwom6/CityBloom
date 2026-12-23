// Dev (new buildings): the houses in real streets, photographed through the game: a grid of roads with houses on
// both sides of each, mixed as a town mixes them, in the paints the game gives them.
// Usage: node scripts/dev/housestreet.mjs outDir [--dist dist-next] [--views street,above,…] [--seed 1]
//        [--mix poor|middling|flats|works|allworks|young|small|allsmall|edge|allbig|show] [--far 1.3] [--aim -12] [--apart 64] (metres between the
//        streets) [--size 1600x1000] [--port 4335] [--name street] [--from -104]
//        [--rows "R001:0 R003-2:1/-/R012-3"]  each side of the streets by hand, in turn: a house and which of its
//        paints; `-` leaves a side empty, `_8` leaves 8 m
//        `--mix young` is the edge of a young town, its houses, shops and small works together; `small` and
//        `allsmall` are the small works and farms alone, as often as they stand and one of each
//        `--mix edge` is the edge of a grown city, its big works among factories, small works and flats, and
//        `allbig` the big works and labs alone, one of each (both want `--apart 84`: their lots are deep)
//        `--mix flats` is a street of flats, with the houses and corner shops that stand among them; tall streets
//        want `--far` to fit in the picture, and `--aim -12` looks that many metres beyond the street
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';

const argv = process.argv.slice(2);
const flag = (name, d) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : d;
};
const out = argv[0];
if (!out || out.startsWith('--')) throw new Error('usage: node scripts/dev/housestreet.mjs outDir');
const [W, H] = flag('size', '1600x1000').split('x').map(Number);
const PORT = Number(flag('port', '4335'));
const mix = flag('mix', 'poor');
const name = flag('name', mix);
mkdirSync(out, { recursive: true });

/**
 * How often each house stands in grown cities: a poor town (the demo town), a town of 20,000 and a city of
 * 100,000 of middling means. A few designs carry whole streets there, so they are looked at together.
 */
const TOWNS = {
  poor: {
    R001: 68,
    'R001-2': 69,
    'R001-3': 65,
    'R002-2': 5,
    'R002-3': 5,
    'R003-2': 60,
    'R003-3': 60,
    'R003-4': 60,
    'R013-2': 15,
    'R013-3': 15,
    'R013-4': 10,
  },
  middling: {
    'R001-2': 4,
    'R001-3': 3,
    'R002-2': 3,
    'R002-3': 3,
    'R003-2': 25,
    'R003-3': 25,
    'R003-4': 22,
    R011: 6,
    'R011-2': 10,
    'R012-2': 12,
    'R012-3': 15,
    'R013-2': 95,
    'R013-3': 91,
    'R013-4': 104,
    'R023-3': 1,
  },
  flats: {
    R101: 20,
    'R101-2': 20,
    'R101-3': 20,
    R102: 2,
    'R102-2': 5,
    'R102-3': 8,
    R103: 25,
    'R103-2': 2,
    'R103-3': 25,
    'R103-4': 25,
    R111: 10,
    'R111-2': 10,
    R112: 2,
    'R112-2': 12,
    'R112-3': 14,
    R113: 2,
    'R113-2': 60,
    'R113-3': 60,
    'R113-4': 60,
    R121: 2,
    'R121-2': 2,
    R122: 1,
    'R122-2': 2,
    'R122-3': 2,
    R123: 1,
    'R123-2': 3,
    'R123-3': 3,
    'R013-2': 12,
    'R013-3': 12,
    'R013-4': 12,
    'R003-2': 4,
    'R003-3': 4,
    C001: 3,
    'C001-2': 3,
    'C001-3': 3,
    C011: 3,
    'C011-2': 3,
  },
};
/** The narrow blocks of flats share a 16 m lot, two of a kind, as they do in the game. */
const PAIRED = '^R1.3';
/** The factories of ordinary cities, as often as 22 saved ones wear them, and every one of them once. */
const WORKS = [
  ['I101', 201],
  ['I101-2', 240],
  ['I101-3', 200],
  ['I111', 138],
  ['I111-2', 146],
  ['I111-3', 136],
  ['I113-2', 91],
  ['I113-3', 123],
  ['I103-2', 38],
  ['I103-3', 39],
  ['I113', 19],
  ['I113-4', 12],
  ['I103-5', 11],
  ['I103-4', 8],
  ['I113-5', 8],
  ['I103', 6],
];
TOWNS.works = Object.fromEntries(WORKS);
TOWNS.allworks = Object.fromEntries(
  ['I101', 'I102', 'I103', 'I111', 'I112', 'I113', 'I121', 'I122', 'I123'].flatMap((d) =>
    [d, `${d}-2`, `${d}-3`, `${d}-4`, `${d}-5`].map((id) => [id, 1]),
  ),
);
/** The small works and farms, as often as 22 saved cities wear them (those that none wears, once). */
const SMALL = [
  ['I001', 132],
  ['I001-2', 123],
  ['I001-3', 119],
  ['I011', 101],
  ['I011-2', 85],
  ['I011-3', 110],
  ['I013-2', 43],
  ['I013-3', 42],
  ['I003-2', 8],
  ['I003-3', 7],
  ['I012-2', 4],
  ['I012-3', 4],
  ['I023-3', 4],
];
TOWNS.small = Object.fromEntries(SMALL);
TOWNS.allsmall = Object.fromEntries(
  ['I001', 'I002', 'I003', 'I011', 'I012', 'I013', 'I021', 'I022', 'I023'].flatMap((d) =>
    [d, `${d}-2`, `${d}-3`, `${d}-4`].map((id) => [id, 1]),
  ),
);
/** A young town: a small works to three houses or so, and a corner shop now and then. */
TOWNS.young = {
  ...Object.fromEntries(Object.entries(TOWNS.poor).map(([id, n]) => [id, n * 2.2])),
  ...TOWNS.small,
  C001: 20,
  'C001-2': 20,
  'C001-3': 20,
  C011: 12,
  'C011-2': 12,
};
/** The big works and the labs, as often as 24 saved cities wear them: the calm ones nearly always. */
const BIG = {
  I211: 50,
  'I211-2': 50,
  'I213-2': 40,
  'I213-3': 40,
  I201: 24,
  'I201-2': 24,
  I213: 8,
  'I213-4': 8,
  I203: 2,
  'I203-2': 2,
  'I203-3': 2,
  'I203-4': 2,
  I223: 3,
  'I223-2': 3,
  'I223-3': 3,
  'I223-4': 3,
};
/** The edge of a grown city: the big works, with the factories, the small works and the homes that stand there. */
TOWNS.edge = {
  ...BIG,
  ...Object.fromEntries(WORKS.map(([id, n]) => [id, n / 6])),
  ...Object.fromEntries(SMALL.map(([id, n]) => [id, n / 10])),
  'R113-2': 10,
  'R113-3': 10,
  'R103-3': 10,
  'R013-2': 12,
  'R013-4': 12,
  C001: 6,
};
TOWNS.allbig = Object.fromEntries(
  ['I201', 'I202', 'I203', 'I211', 'I212', 'I213', 'I221', 'I222', 'I223'].flatMap((d) =>
    [d, `${d}-2`, `${d}-3`, `${d}-4`].map((id) => [id, 1]),
  ),
);
/** Every house once or twice, for the picture of all of them. */
const SHOW = {
  R001: 1,
  'R001-2': 1,
  'R001-3': 1,
  R002: 1,
  'R002-2': 1,
  'R002-3': 1,
  R003: 1,
  'R003-2': 1,
  'R003-3': 1,
  'R003-4': 1,
  R011: 1,
  'R011-2': 1,
  R012: 1,
  'R012-2': 1,
  'R012-3': 1,
  R013: 1,
  'R013-2': 1,
  'R013-3': 1,
  'R013-4': 1,
  R021: 1,
  'R021-2': 1,
  R022: 1,
  'R022-2': 1,
  'R022-3': 1,
  R023: 1,
  'R023-2': 1,
  'R023-3': 1,
};
/** Each side of the first streets by hand, for the picture: a house, and which of its paints. */
const ROWS = (flag('rows', '') || '').split('/').filter(Boolean);

/** Designs of any kind named there stand too, shops among houses. */
const NAMED = Object.fromEntries(
  ROWS.flatMap((r) => r.split(' '))
    .map((x) => x.split(':')[0])
    .filter((id) => /^[A-Z]/.test(id))
    .map((id) => [id, 0]),
);
/** How much further off than usual the camera stands, for taller buildings. */
const FAR = Number(flag('far', '1'));

/** Where the camera looks (from the street's middle), from which side, how steeply and how far off. */
const VIEWS = {
  street: { x: 0, z: -8, yaw: 0.42, pitch: 0.17, distance: 92, top: 0, hour: 13 },
  picture: { x: 0, z: -16, yaw: 0.36, pitch: 0.28, distance: 92, top: 0.1, hour: 13 },
  pictureNight: { x: 0, z: -16, yaw: 0.36, pitch: 0.28, distance: 92, top: 0.1, hour: 21.5 },
  low: { x: -20, z: -6, yaw: 0.95, pitch: 0.12, distance: 60, top: 0, hour: 13 },
  above: { x: 0, z: 0, yaw: 0.45, pitch: 0.62, distance: 150, top: 0.09, hour: 13 },
  play: { x: 0, z: 10, yaw: 0.5, pitch: 0.7, distance: 260, top: 0.09, hour: 13 },
  far: { x: 0, z: 0, yaw: 0.5, pitch: 0.5, distance: 620, top: 0.09, hour: 13 },
  // Factories are deeper and taller: their streets are looked at from further off and higher up, three deep.
  estate: { x: -2, z: 36, yaw: 0.36, pitch: 0.36, distance: 112, top: 0.06, hour: 13 },
  estateNight: { x: -2, z: 36, yaw: 0.36, pitch: 0.36, distance: 112, top: 0.06, hour: 21.5 },
  estateAbove: { x: 0, z: 2, yaw: 0.44, pitch: 0.78, distance: 215, top: 0.09, hour: 13 },
  night: { x: 0, z: -8, yaw: 0.42, pitch: 0.17, distance: 92, top: 0, hour: 21.5 },
};
const views = flag('views', 'street,above,play,night').split(',');
const lean = (d) => {
  const t = Math.min(1, Math.max(0, (d - 25) / (2600 - 25)));
  return 0.32 + (1 - 0.32) * t * t * (3 - 2 * t);
};

const server = spawn(
  'npx',
  [
    'vite',
    'preview',
    '--outDir',
    flag('dist', 'dist-next'),
    '--port',
    String(PORT),
    '--strictPort',
    '--host',
    '127.0.0.1',
  ],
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
    async ({ weights, seed, ROWS, FROM, APART, PAIRED }) => {
      const g = window.__game;
      const wide = (d) => (d.w === 8 && new RegExp(PAIRED).test(d.def) ? 16 : d.w);
      const z0 = (await g.getState()).highwayZ;
      await g.dispatch({ type: 'cheat', cheat: 'unlockAll' });
      await g.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 900000 });
      const road = async (a, b) => {
        const r = await g.dispatch({ type: 'buildRoad', road: 'street', points: [a, b] });
        return r.ok;
      };
      const c = { x: 260, z: z0 };
      // Three streets side by side, joined at one end.
      const STREETS = [0, -APART, APART];
      await road({ x: 24, z: z0 }, { x: 400, z: z0 });
      const laid = [0];
      for (const dz of STREETS.slice(1))
        if (
          (await road({ x: 120, z: z0 }, { x: 120, z: z0 + dz })) &&
          (await road({ x: 120, z: z0 + dz }, { x: 400, z: z0 + dz }))
        )
          laid.push(dz);
      await g.waitFrames(10);
      const width = 8.4;
      const designs = new Map(g.getHandDesigns().map((d) => [d.id, d]));
      const ids = Object.keys(weights).filter((id) => designs.has(id));
      // Which look of a design's type wears it, by trying them.
      const looks = new Map();
      for (const id of ids) {
        const d = designs.get(id);
        const found = [];
        // The same twelve plots for every design. A building keeps its look while its type and lot stay the
        // same, and never looks like a neighbour it touches, so another type stands there in between.
        const other = d.def === 'R001' ? 'C001' : 'R001';
        const plots = Array.from({ length: 12 }, (_, k) => ({ x: 200 + k * 60, z: z0 + 700 }));
        for (let from = 0; from < 96 && found.length < 8; from += 12) {
          g.standBuildings(
            plots.map((at) => ({ def: other, w: 1, d: 1, at })),
            1000,
          );
          await g.waitFrames(2);
          g.standBuildings(
            plots.map((at, k) => ({ def: d.def, w: wide(d) / 8, d: d.d / 8, at, variant: from + k })),
            1000,
          );
          await g.waitFrames(3);
          for (const m of g.getModels())
            if (m.id >= 9_101_000 && m.id < 9_101_012 && m.hand === id) found.push(from + (m.id - 9_101_000));
        }
        looks.set(
          id,
          found.sort((a, b) => a - b),
        );
      }
      // A small generator of its own, so a seed always gives the same streets.
      let r = seed * 2654435761;
      const roll = () => {
        r = (Math.imul(r ^ (r >>> 15), 2246822519) + 0x9e3779b9) | 0;
        return ((r ^ (r >>> 13)) >>> 0) / 4294967296;
      };
      const total = ids.reduce((s, id) => s + weights[id], 0);
      const pick = (last) => {
        for (;;) {
          let at = roll() * total;
          const id = ids.find((x) => (at -= weights[x]) < 0) ?? ids[0];
          if (id !== last) return id;
        }
      };
      const items = [];
      const names = [];
      const used = new Map();
      let row = 0;
      for (const dz of laid)
        for (const north of [true, false]) {
          const list = ROWS[row++]?.split(' ');
          let x = c.x + FROM;
          let last = '';
          while (x < c.x + 104) {
            const [id, k] = list ? (list.shift() ?? '').split(':') : [pick(last)];
            if (!id || id === '-') break;
            if (id.startsWith('_')) {
              x += Number(id.slice(1));
              continue;
            }
            const d = designs.get(id);
            if (!d) break;
            const set = looks.get(id);
            const n = used.get(id) ?? 0;
            used.set(id, n + 1);
            items.push({
              def: d.def,
              w: wide(d) / 8,
              d: d.d / 8,
              at: { x: x + wide(d) / 2, z: c.z + dz + (north ? -1 : 1) * (width + d.d / 2) },
              angle: north ? 0 : Math.PI,
              variant: set[(k === undefined ? n + Math.floor(roll() * 3) : Number(k)) % set.length],
            });
            names.push(id);
            last = id;
            x += wide(d);
          }
        }
      g.standBuildings(items);
      await g.waitFrames(10);
      // A design asked for that the game gave another look (it keeps touching neighbours from looking alike).
      const worn = new Map(g.getModels().map((m) => [m.id, m.hand]));
      const swapped = names.filter((id, k) => worn.get(9_100_000 + k) !== id);
      return {
        ...c,
        swapped,
        names,
        laid,
        looks: [...looks].map(([id, l]) => `${id} ${l.length}`).join(', '),
      };
    },
    {
      weights: { ...(TOWNS[mix] ?? SHOW), ...NAMED },
      seed: Number(flag('seed', '1')),
      ROWS,
      FROM: Number(flag('from', '-104')),
      PAIRED,
      APART: Number(flag('apart', '64')),
    },
  );
  console.log(`${mid.names.length} houses on streets at ${mid.laid.join(', ')}; looks: ${mid.looks}`);
  if (mid.swapped.length) console.log(`wearing another design: ${mid.swapped.join(', ')}`);
  for (const v of [...views].sort((a, b) => VIEWS[a].hour - VIEWS[b].hour)) {
    const o = { ...VIEWS[v], distance: VIEWS[v].distance * FAR };
    o.z += Number(flag('aim', '0'));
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
