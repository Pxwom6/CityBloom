import { MAP_SIZE, type MapPreset } from '../../data/world';
import { DMath } from '../dmath';
import type { Rng } from '../rng';
import { clamp, lerp, smoothstep, type Noise2D } from './noise';

/**
 * City Life's two lands (docs/plans/city-life.md, feature 6): the islands and the desert. Each has a shape
 * of its own, laid out from the map's dice when the generator is made (`layIslands`, `layDesert`) and read
 * at a point by `islandHeight` and `desertHeight`, everywhere, the scenery beyond the map too. Pure
 * arithmetic, the same in every engine. The four first presets never come here (DESIGN.md §2.1).
 *
 * Both are laid out round where the highway comes in, so the first streets always have room: the generator
 * doesn't look for a flat spot, it makes one.
 */

/** The noises a land reads: the generator's own. */
export interface LandNoise {
  base: Noise2D;
  hills: Noise2D;
  detail: Noise2D;
}

/** One island: an ellipse turned by an angle, and how high its middle stands (0: low and level). */
export interface Isle {
  x: number;
  z: number;
  rx: number;
  rz: number;
  /** Cosine and sine of its turn. */
  c: number;
  s: number;
  hill: number;
  /** An old volcano: a cone with a crater. */
  crater?: boolean;
}

export interface IslandsLayout {
  kind: 'islands';
  /** The main island's parts, joined; then the others, each on its own. */
  main: Isle[];
  others: Isle[];
  /** Islands beyond the map: scenery. */
  far: Isle[];
  /** Where the railway's causeway comes in (z). The highway's is at `highway.connectZ`. */
  railZ: number;
}

/** A mesa: a flat-topped rock with steep sides and a skirt of scree. */
export interface Mesa {
  x: number;
  z: number;
  rx: number;
  rz: number;
  c: number;
  s: number;
  h: number;
  /** A second step on top, as a share of its size (0: none). */
  step: number;
}

export interface DesertLayout {
  kind: 'desert';
  mesas: Mesa[];
  /** The dry riverbeds: from where each begins to where it meets the river. */
  washes: Wash[];
  /** Where the river widens into a pool, the oasis. */
  pool: { x: number; z: number; r: number };
  /** The tableland: ground that rises in one cliff along the map's far side, from this corner. */
  table: { x: number; z: number; r: number; h: number };
  /** The dunes: rows of sand hills in a corner. */
  dunes: { x: number; z: number; r: number };
}

/** A dry riverbed, from its source to the river, and the box it lies in. */
export interface Wash {
  points: [number, number][];
  halfWidth: number;
  box: { x0: number; z0: number; x1: number; z1: number };
}

export type LandLayout = IslandsLayout | DesertLayout;

export const isNewLand = (p: MapPreset): boolean => p === 'islands' || p === 'desert';

/**
 * The regional highway and railway run on this strip (m from the highway's line, eastward positive). Off the
 * islands it is a long sandbar, and only the ground under them is held level.
 */
const SPINE = {
  islands: { from: -24, to: 66, fall: 26 },
  desert: { from: -44, to: 78, fall: 40 },
};
/** The highway comes in at this height on the islands' causeways (over most floods), and the desert's floor lies about here. */
export const CAUSEWAY_HEIGHT = 5.6;
export const DESERT_FLOOR = 9;

// ———————————————————————————————————————————— Islands ————————————————————————————————————————————

/** Metres in from an island's shore (negative: out to sea), before the shore's own wandering. */
function inIsle(i: Isle, x: number, z: number): number {
  const dx = x - i.x;
  const dz = z - i.z;
  const u = (dx * i.c + dz * i.s) / i.rx;
  const v = (dz * i.c - dx * i.s) / i.rz;
  const q = Math.sqrt(u * u + v * v);
  return (1 - q) * Math.min(i.rx, i.rz);
}

/** The greater of two distances, rounded where they meet (`k` m), so two parts join without a crease. */
function join(a: number, b: number, k: number): number {
  const h = Math.max(0, k - Math.abs(a - b)) / k;
  return Math.max(a, b) + h * h * k * 0.25;
}

function isle(rng: Rng, x: number, z: number, rx: number, rz: number, hill: number): Isle {
  const a = rng.range(0, Math.PI);
  return { x, z, rx, rz, c: DMath.cos(a), s: DMath.sin(a), hill };
}

/**
 * The islands: a main one with the highway's causeway to its shoulder, in one of four shapes (a bent arm
 * round a bay, half of a pair, a crescent round a lagoon, a long ridge running out to sea); the others set
 * off its shore across straits a bridge can span and a ferry can sail.
 */
export function layIslands(rng: Rng, connectZ: number): IslandsLayout {
  // Which way it bends: towards the side with more room.
  const side = connectZ < MAP_SIZE / 2 ? 1 : -1;
  const shape = rng.int(4);
  const at = (dx: number, dz: number, rx: number, rz: number, hill: number) =>
    isle(rng, dx, connectZ + side * dz, rx, rz, hill);
  const volcano = (i: Isle): Isle => ({ ...i, crater: true });
  // The shoulder, where the highway comes ashore 40 m in: always big enough for a first town, and level.
  const wide = rng.range(400, 470);
  const main: Isle[] = [
    { x: 40 + wide, z: connectZ, rx: wide, rz: rng.range(420, 510), c: 1, s: 0, hill: 0 },
  ];
  if (shape === 0)
    main.push(
      at(rng.range(800, 900), rng.range(470, 560), 400, 330, rng.range(16, 30)),
      at(rng.range(860, 960), -rng.range(260, 340), 300, 250, rng.range(0, 14)),
      at(rng.range(330, 480), rng.range(560, 680), 300, 220, rng.range(0, 12)),
    );
  else if (shape === 1)
    main.push(
      at(rng.range(560, 700), rng.range(400, 500), 340, 280, rng.range(10, 24)),
      at(rng.range(700, 800), -rng.range(200, 330), 270, 230, rng.range(0, 10)),
    );
  else if (shape === 2) {
    // Round a lagoon off the shoulder's far side, narrowing towards its end.
    const cx = rng.range(960, 1040);
    const r = rng.range(430, 490);
    for (const [turn, wide, long] of [
      [0.68, 195, 300],
      [0.42, 180, 290],
      [0.17, 160, 260],
      [-0.72, 190, 280],
    ] as const) {
      const a = turn * Math.PI;
      const [x, z] = [cx + DMath.cos(a) * r, connectZ + side * (60 + DMath.sin(a) * r)];
      // (Each part lies along the ring.)
      main.push({
        ...isle(rng, x, z, long, wide, rng.range(0, 18)),
        c: -DMath.sin(a),
        s: side * DMath.cos(a),
      });
    }
  } else
    main.push(
      at(rng.range(860, 940), rng.range(60, 220), 360, 290, rng.range(8, 20)),
      at(rng.range(1260, 1340), rng.range(-160, 200), 340, 260, rng.range(8, 24)),
      volcano(at(rng.range(1590, 1680), rng.range(-240, 260), 250, 235, rng.range(75, 100))),
    );
  const others: Isle[] = [];
  const out = (x: number, z: number) => {
    let d = -Infinity;
    for (const i of main) d = Math.max(d, inIsle(i, x, z));
    for (const i of others) d = Math.max(d, inIsle(i, x, z));
    return -d;
  };
  /** Set an island `rx` by `rz` down off the others' shores, across a strait of about `gap` m. */
  const settle = (rx: number, rz: number, gap: number, hill: number, crater = false): void => {
    const r = Math.min(rx, rz);
    let best: Isle | null = null;
    let bestScore = Infinity;
    for (let k = 0; k < 60; k++) {
      const spot = isle(rng, rng.range(120, MAP_SIZE - 60), rng.range(60, MAP_SIZE - 60), rx, rz, hill);
      // How wide the strait would be, measured from a few points of its own shore.
      let near = Infinity;
      for (let a = 0; a < 8; a++) {
        const t = (a / 8) * Math.PI * 2;
        const u = DMath.cos(t) * rx;
        const v = DMath.sin(t) * rz;
        near = Math.min(near, out(spot.x + u * spot.c - v * spot.s, spot.z + u * spot.s + v * spot.c));
      }
      const middle = DMath.hypot(spot.x - MAP_SIZE / 2, spot.z - MAP_SIZE / 2);
      const score =
        (near < gap ? (gap - near) * 8 : near - gap) + middle * 0.05 + (spot.x < 420 && r > 100 ? 80 : 0);
      if (score < bestScore) {
        bestScore = score;
        best = spot;
      }
    }
    if (best && bestScore < 420) others.push(crater ? volcano(best) : best);
  };
  // The second town's island (the pair's other half is as big as the first), and the old volcano.
  if (shape === 1) settle(rng.range(430, 490), rng.range(340, 390), 115, rng.range(14, 30));
  settle(rng.range(330, 390), rng.range(250, 300), 145, rng.range(8, 20));
  if (shape !== 3) settle(rng.range(235, 275), rng.range(225, 260), 150, rng.range(80, 105), true);
  else settle(rng.range(330, 380), rng.range(240, 280), 135, rng.range(4, 18));
  settle(rng.range(230, 280), rng.range(150, 190), 135, rng.range(0, 14));
  settle(rng.range(170, 220), rng.range(130, 160), 125, rng.range(0, 16));
  settle(rng.range(130, 180), rng.range(100, 140), 120, 0);
  for (let k = 0; k < 4; k++) settle(rng.range(45, 90), rng.range(36, 60), 70, rng.range(0, 10));
  const far: Isle[] = [];
  for (let k = 0; k < 18; k++) {
    const a = rng.range(-0.9, 0.9) * Math.PI * 0.62;
    const d = rng.range(1500, 3300);
    const x = MAP_SIZE / 2 + DMath.cos(a) * d;
    const z = MAP_SIZE / 2 + DMath.sin(a) * d;
    const r = rng.range(110, 330);
    const clear = Math.max(-x, x - MAP_SIZE, -z, z - MAP_SIZE);
    if (clear < r + 160 || x < 250) continue;
    far.push(isle(rng, x, z, r * rng.range(1, 1.5), r, rng.range(15, 150)));
  }
  // The railway's causeway: 400 to 540 m from the highway's (a whole number of the 20 m steps the sim looks
  // for a way in by), on the side of the shoulder the arm bends to.
  const railZ = connectZ + side * 20 * (20 + rng.int(8));
  return { kind: 'islands', main, others, far, railZ };
}

/** How far beyond the city limit a point is (m), 0 on the map. */
const beyond = (x: number, z: number): number => Math.max(0, -x, x - MAP_SIZE, -z, z - MAP_SIZE);
/** The islands beyond the map keep this far off the city limit (m), their shores wandering up to 90 m of it. */
const FAR_OFF = 230;

/** Metres in from the nearest shore at a point, its bays and points and all (negative: out to sea). */
export function shoreIn(l: IslandsLayout, n: LandNoise, x: number, z: number, connectZ: number): number {
  let d = -Infinity;
  for (const i of l.main) d = d === -Infinity ? inIsle(i, x, z) : join(d, inIsle(i, x, z), 140);
  for (const i of l.others) d = Math.max(d, inIsle(i, x, z));
  // The sandbar the highway runs along, and the two causeways in from it.
  if (x < 200) {
    d = Math.max(d, 60 - Math.abs(x + 92));
    if (x > -92 && x < 160) d = Math.max(d, 27 - Math.abs(z - connectZ), 21 - Math.abs(z - l.railZ));
  }
  const past = beyond(x, z);
  if (past > 0) {
    // (Kept back from the city limit, where the map's own ground knows nothing of them: a shore that ran up
    // to it was cut off with a ruler.)
    for (const i of l.far) d = Math.max(d, Math.min(inIsle(i, x, z), past - FAR_OFF));
    // Low keys strung along the highway, away from the way in.
    if (x < 0) {
      const open = 1 - smoothstep(200, 420, Math.abs(z - connectZ));
      const key = 170 * n.hills.noise(z / 340, 8.1) - 40 - Math.abs(x + 185) * 0.75 - 220 * open;
      d = Math.max(d, Math.min(key, past - 40));
    }
    // The mainland the highway comes from, across the lagoon to the west.
    d = Math.max(d, (-1080 - x) * 0.8 + 260 * n.base.noise(z / 1100, 4.2));
  }
  // Far out to sea the shore's wandering changes nothing.
  if (d < -330) return d;
  const start = smoothstep(190, 470, DMath.hypot(x - 180, z - connectZ));
  return (
    d +
    (75 * n.hills.fbm(x / 430 + 11, z / 430 - 5, 3) + 14 * n.detail.noise(x / 95, z / 95)) *
      (0.1 + 0.9 * start)
  );
}

function islandHeight(l: IslandsLayout, n: LandNoise, x: number, z: number, connectZ: number): number {
  const d = shoreIn(l, n, x, z, connectZ);
  // Some shores are wide sand and shallows, some shelve steeply (a harbour's side), some are low bluffs.
  const kind = n.base.noise(x / 520 + 40, z / 520 - 9);
  const sand = smoothstep(-0.35, 0.3, kind);
  if (d <= 0) {
    // Under the shore line (0.6 m) the ground goes down at once, whatever the shore: sand left lying dry
    // there looked like beach and counted as water. Then the shallows, long off a beach, short off a bluff;
    // even the longest is deep enough for a small boat (`FERRY.depth`) at a pier's end.
    const out = -d;
    const step = Math.min(1, out / 11);
    const shelf = lerp(14, 58, sand);
    const shallow = 0.6 - 1.55 * step * (2 - step) - 0.95 * clamp((out - 3) / (shelf - 3), 0, 1);
    return lerp(shallow, -13, smoothstep(shelf * 0.9, shelf * 0.9 + 78, out));
  }
  const beach = lerp(22, 74, sand);
  let h = 0.6 + 2.1 * smoothstep(0, beach, d) + 5.6 * smoothstep(beach * 0.7, beach + 190, d);
  const start = smoothstep(420, 760, DMath.hypot(x - 100, (z - connectZ) * 0.9));
  const bluff = (1 - smoothstep(-0.6, -0.3, kind)) * start;
  if (bluff > 0) h += bluff * 5 * smoothstep(3, 20, d);
  h +=
    (1.3 * n.base.fbm(x / 330 + 3, z / 330, 3) + 0.5 * n.detail.fbm(x / 140, z / 140, 2)) *
    smoothstep(20, 110, d);
  // Hills: each island's own, rising from its middle; the volcano's cone with its crater.
  if (start > 0) {
    let rise = 0;
    const hill = (i: Isle, share = 1) => {
      if (i.hill * share <= 0) return;
      const t = inIsle(i, x, z) / Math.min(i.rx, i.rz);
      if (t <= 0) return;
      if (i.crater) {
        const k = t - 0.86;
        rise = Math.max(rise, share * i.hill * (k > 0 ? 1 - k * 1.9 : DMath.pow(t / 0.86, 1.5)));
      } else {
        const rough = 0.6 + 0.4 * n.hills.fbm(x / 260 + 50, z / 260, 3);
        rise = Math.max(rise, share * i.hill * smoothstep(0.18, 0.95, t) * rough);
      }
    };
    for (const i of l.main) hill(i);
    for (const i of l.others) hill(i);
    const past = beyond(x, z);
    if (past > 0) {
      const share = smoothstep(FAR_OFF, FAR_OFF + 190, past);
      for (const i of l.far) hill(i, share);
      const inland = smoothstep(60, 1500, d) * (x < -1000 ? 1 : 0);
      if (inland > 0) rise = Math.max(rise, inland * (40 + 190 * n.base.ridged(x / 1100, z / 1100, 4)));
    }
    h += rise * start;
  }
  return h;
}

// ———————————————————————————————————————————— Desert ————————————————————————————————————————————

/** Distance to a line of points and how far along it (0 to 1) the nearest one is. */
export function alongPath(
  points: [number, number][],
  x: number,
  z: number,
  from = 0,
  to = points.length - 2,
): { d: number; t: number } {
  let best = Infinity;
  let at = 0;
  for (let i = from; i <= to; i++) {
    const [ax, az] = points[i]!;
    const [bx, bz] = points[i + 1]!;
    if (x < Math.min(ax, bx) - best || x > Math.max(ax, bx) + best) continue;
    if (z < Math.min(az, bz) - best || z > Math.max(az, bz) + best) continue;
    const dx = bx - ax;
    const dz = bz - az;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1);
    const px = ax + dx * t - x;
    const pz = az + dz * t - z;
    const d = Math.sqrt(px * px + pz * pz);
    if (d < best) {
      best = d;
      at = (i + t) / (points.length - 1);
    }
  }
  return { d: best, t: at };
}

/** How the desert's river is drawn: a point every `RIVER_STEP` m from north to south. */
const RIVER_FROM = -3024;
const RIVER_STEP = 84;

/**
 * The desert's one river: winding down the map from north to south, 600 to 730 m in from where the highway
 * comes in.
 */
export function layDesertRiver(
  rng: Rng,
  connectZ: number,
): { points: [number, number][]; halfWidth: number } {
  const phase = rng.range(0, Math.PI * 2);
  const amp = rng.range(90, 165);
  const wave = rng.range(1250, 1750);
  const lean = rng.range(-0.09, 0.09);
  const at = (z: number) =>
    amp * DMath.sin((z / wave) * Math.PI * 2 + phase) +
    24 * DMath.sin(z / 118 + phase * 3) +
    lean * (z - connectZ);
  let x0 = rng.range(600, 730) - at(connectZ);
  // It bends no nearer than this to the highway's end of the first streets.
  let nearest = Infinity;
  for (let dz = -280; dz <= 280; dz += 40) nearest = Math.min(nearest, x0 + at(connectZ + dz));
  x0 += Math.max(0, 570 - nearest);
  const points: [number, number][] = [];
  for (let i = 0; i <= 96; i++) {
    const z = RIVER_FROM + i * RIVER_STEP;
    // (It never comes up to the highway, whichever way it leans.)
    points.push([Math.max(360, x0 + at(z)), z]);
  }
  return { points, halfWidth: rng.range(14, 18) };
}

/** Where the river is at a line across the map. */
function riverAt(points: [number, number][], z: number): number {
  const f = clamp((z - RIVER_FROM) / RIVER_STEP, 0, points.length - 1.001);
  const i = Math.floor(f);
  return lerp(points[i]![0], points[i + 1]![0], f - i);
}

/** Metres from the desert's river bank or its pool's (negative: in the water), exact within some 400 m. */
export function bankOut(
  l: DesertLayout,
  n: LandNoise,
  river: { points: [number, number][]; halfWidth: number },
  x: number,
  z: number,
): number {
  const pts = river.points;
  let d2 = Infinity;
  const mid = Math.floor((z - RIVER_FROM) / RIVER_STEP);
  // Far out in the desert it only matters that the river is far.
  const here = pts[clamp(mid, 0, pts.length - 1)]!;
  if (Math.abs(x - here[0]) > 700) return 450;
  // Its points are a step apart down the map, so only the few by this line can be near.
  for (let i = Math.max(0, mid - 4); i <= Math.min(pts.length - 2, mid + 4); i++) {
    const [ax, az] = pts[i]!;
    const dx = pts[i + 1]![0] - ax;
    const t = clamp(((x - ax) * dx + (z - az) * RIVER_STEP) / (dx * dx + RIVER_STEP * RIVER_STEP), 0, 1);
    const px = ax + dx * t - x;
    const pz = az + RIVER_STEP * t - z;
    d2 = Math.min(d2, px * px + pz * pz);
  }
  const d = Math.sqrt(d2) - river.halfWidth;
  // The pool, its shore wandering in and out.
  const p = l.pool;
  let out = DMath.hypot(x - p.x, z - p.z) - p.r;
  if (out < 130) out += 26 * n.detail.noise(x / 74, z / 74) * (1 - smoothstep(20, 130, out));
  return Math.min(d, out);
}

/**
 * The desert's washes and mesas: a dry riverbed on the highway's side of the river and one on the far side,
 * and mesas kept off the river, the washes and the first town's ground.
 */
export function layDesert(rng: Rng, river: [number, number][], connectZ: number): DesertLayout {
  const wash = (fromX: number, fromZ: number, toZ: number, halfWidth: number): Wash => {
    const toX = riverAt(river, toZ);
    const points: [number, number][] = [];
    const n = 16;
    const phase = rng.range(0, Math.PI * 2);
    const amp = rng.range(40, 75);
    const turns = rng.range(3.4, 5.2);
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      // Winding most in the middle: it leaves its source and meets the river where they are.
      const sway =
        amp * DMath.sin(t * Math.PI * turns + phase) * smoothstep(0, 0.2, t) * (1 - smoothstep(0.8, 1, t));
      points.push([lerp(fromX, toX, t), lerp(fromZ, toZ, t) + sway]);
    }
    const xs = points.map((p) => p[0]);
    const zs = points.map((p) => p[1]);
    const reach = halfWidth * 1.2 + 45;
    const box = {
      x0: Math.min(...xs) - reach,
      z0: Math.min(...zs) - reach,
      x1: Math.max(...xs) + reach,
      z1: Math.max(...zs) + reach,
    };
    return { points, halfWidth, box };
  };
  // On the highway's side: north or south of the town, whichever has more room.
  const side = connectZ < MAP_SIZE / 2 ? 1 : -1;
  const near = connectZ + side * rng.range(500, 600);
  const washes = [wash(-560, near - side * 30, near + side * rng.range(60, 200), rng.range(17, 23))];
  // On the far side a tableland rises in one corner and dunes lie in the other, with a wash between.
  const up = rng.next() < 0.5 ? 0 : MAP_SIZE;
  const table = {
    x: MAP_SIZE + rng.range(20, 160),
    z: up + (up ? 1 : -1) * rng.range(-60, 120),
    r: rng.range(430, 600),
    h: rng.range(52, 74),
  };
  const dunes = { x: MAP_SIZE + rng.range(-60, 160), z: MAP_SIZE - up, r: rng.range(430, 640) };
  const farZ = MAP_SIZE / 2 + (up ? -1 : 1) * rng.range(-60, 200);
  washes.push(
    wash(MAP_SIZE + 300, farZ, clamp(farZ + rng.range(-300, 300), 260, MAP_SIZE - 260), rng.range(20, 27)),
  );
  // The pool, up or down the river from the town.
  const poolZ = clamp(connectZ - side * rng.range(160, 420), 160, MAP_SIZE - 160);
  const pool = { x: riverAt(river, poolZ), z: poolZ, r: rng.range(58, 92) };

  const mesas: Mesa[] = [];
  const mesa = (x: number, z: number, r: number, h: number, step: number): Mesa => {
    const a = rng.range(0, Math.PI);
    return { x, z, rx: r * rng.range(1, 1.65), rz: r, c: DMath.cos(a), s: DMath.sin(a), h, step };
  };
  const clearOf = (x: number, z: number, reach: number): boolean => {
    if (DMath.hypot(x - 260, z - connectZ) < reach + 480) return false;
    if (DMath.hypot(x - table.x, z - table.z) < reach + table.r + 60) return false;
    if (DMath.hypot(x - dunes.x, z - dunes.z) < dunes.r * 0.8) return false;
    if (alongPath(river, x, z).d < reach + 130) return false;
    for (const w of washes) if (alongPath(w.points, x, z).d < reach + 70) return false;
    for (const m of mesas)
      if (DMath.hypot(x - m.x, z - m.z) < reach + Math.max(m.rx, m.rz) + 60) return false;
    return true;
  };
  // The big ones first, then the slender buttes between them.
  const sizes: [number, number, number][] = [
    [rng.range(120, 160), rng.range(58, 80), 0.55],
    [rng.range(100, 140), rng.range(46, 70), rng.next() < 0.5 ? 0.5 : 0],
    [rng.range(80, 120), rng.range(40, 60), 0],
    [rng.range(70, 100), rng.range(36, 56), 0.45],
    [rng.range(60, 90), rng.range(34, 50), 0],
  ];
  for (let k = 0; k < 6; k++) sizes.push([rng.range(24, 42), rng.range(34, 62), 0]);
  for (const [r, h, step] of sizes)
    for (let k = 0; k < 26; k++) {
      // (Whole on the map: across its edge the coarse ground beyond meets a cliff badly.)
      const edge = r * 1.3 + 60;
      const x = rng.range(edge, MAP_SIZE - edge);
      const z = rng.range(edge, MAP_SIZE - edge);
      const m = mesa(x, z, r, h, step);
      if (!clearOf(x, z, Math.max(m.rx, m.rz) + 40)) continue;
      mesas.push(m);
      break;
    }
  return { kind: 'desert', mesas, washes, pool, table, dunes };
}

/** A mesa's height at a point: scree, cliff, top (and the step on it). */
function mesaHeight(m: Mesa, x: number, z: number, wobble: number): number {
  const dx = x - m.x;
  const dz = z - m.z;
  const u = (dx * m.c + dz * m.s) / m.rx;
  const v = (dz * m.c - dx * m.s) / m.rz;
  const r = Math.min(m.rx, m.rz);
  // Metres out from its edge.
  const d = (Math.sqrt(u * u + v * v) - 1) * r + wobble * Math.min(1, r / 90);
  if (d > 50) return 0;
  const scree = m.h * 0.24 * DMath.pow(1 - clamp(d / 50, 0, 1), 1.7);
  let h = scree + (m.h - scree) * smoothstep(5, -13, d);
  if (m.step > 0) h += m.h * 0.34 * smoothstep(-r * m.step + 6, -r * m.step - 10, d);
  return h;
}

/** How near the river's green strip a point is, `bank` m from the water: 1 on it, 0 out in the desert. */
export function oasis(n: LandNoise, bank: number, x: number, z: number): number {
  if (bank > 190) return 0;
  const width = 88 + 34 * n.detail.noise(x / 260 + 5, z / 260);
  return 1 - smoothstep(width, width + 62, bank);
}

/** Dry sand between low banks: how much of a wash is at a point (0 to 1), and how high its bed lies. */
export function washAt(
  l: DesertLayout,
  n: LandNoise,
  x: number,
  z: number,
): { k: number; bed: number } | null {
  for (const w of l.washes) {
    const b = w.box;
    if (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1) continue;
    // Its points are evenly spaced across the map, so only the few by this line can be near.
    const last = w.points.length - 1;
    const x0 = w.points[0]![0];
    const mid = Math.floor(((x - x0) / (w.points[last]![0] - x0)) * last);
    const { d, t } = alongPath(w.points, x, z, clamp(mid - 1, 0, last - 1), clamp(mid + 1, 0, last - 1));
    if (d >= w.halfWidth * 1.2 + 32) continue;
    const half = w.halfWidth * (0.75 + 0.45 * t) + 5 * n.detail.noise(x / 80 - 7, z / 80);
    if (d >= half + 27) continue;
    return {
      k: 1 - smoothstep(half, half + 27, d),
      bed: lerp(6.1, 2.2, smoothstep(0, 1, t)) + 0.35 * n.detail.noise(x / 40, z / 40),
    };
  }
  return null;
}

/** Rows of dunes, their steep sides all facing one way. */
function duneHeight(n: LandNoise, x: number, z: number): number {
  const u = x * 0.94 + z * 0.34 + 46 * n.detail.noise(x / 210, z / 210);
  const f = u / 118 - Math.floor(u / 118);
  // A long slope up the wind and a short one down.
  return (
    (f < 0.72 ? smoothstep(0, 0.72, f) : 1 - smoothstep(0.72, 1, f)) *
    (0.55 + 0.45 * n.hills.noise(x / 260, z / 170))
  );
}

/** How much of a dune field a point `out` m beyond the map (0: on it) lies in: 0 to 1, more far off. */
export function dunesAt(l: DesertLayout, n: LandNoise, x: number, z: number, out: number): number {
  const own = 1 - smoothstep(l.dunes.r * 0.55, l.dunes.r, DMath.hypot(x - l.dunes.x, z - l.dunes.z));
  if (out <= 0) return own;
  const far = smoothstep(120, 700, out) * smoothstep(-0.1, 0.3, n.base.noise(x / 2600 + 9, z / 2600)) * 1.3;
  return Math.max(own, far);
}

function desertHeight(
  l: DesertLayout,
  n: LandNoise,
  x: number,
  z: number,
  river: { points: [number, number][]; halfWidth: number },
): number {
  // The floor: as good as flat, with the long low swells sand has.
  let h = DESERT_FLOOR + 1.9 * n.base.fbm(x / 900, z / 900, 2) + 0.5 * n.detail.fbm(x / 130, z / 130, 2);
  const ox = Math.max(0, -x, x - MAP_SIZE);
  const oz = Math.max(0, -z, z - MAP_SIZE);
  const out = DMath.hypot(ox, oz);
  const sand = dunesAt(l, n, x, z, out);
  if (out > 0) {
    // Beyond the map: tablelands in steps, higher the farther off.
    const country = n.base.fbm(x / 1150 + 21, z / 1150, 4) + 0.2 * smoothstep(900, 2700, out);
    const tier = 34 + 44 * smoothstep(400, 1800, out);
    h +=
      smoothstep(260, 640, out) *
      tier *
      (smoothstep(0.2, 0.25, country) + smoothstep(0.38, 0.43, country) + smoothstep(0.55, 0.6, country));
  }
  if (sand > 0) h += sand * 13 * duneHeight(n, x, z);
  let rock = 0;
  let rough = 0;
  const ragged = () => (rough ||= 17 * n.detail.noise(x / 74, z / 74) + 6 * n.hills.noise(x / 37, z / 37));
  for (const m of l.mesas) {
    const reach = Math.max(m.rx, m.rz) + 90;
    if (Math.abs(x - m.x) > reach || Math.abs(z - m.z) > reach) continue;
    rock = Math.max(rock, mesaHeight(m, x, z, ragged()));
  }
  const t = l.table;
  const edge = DMath.hypot(x - t.x, z - t.z) - t.r;
  if (edge < 230) {
    // The tableland's cliff is cut by gullies.
    const d = edge + 150 * n.hills.fbm(x / 330, z / 330, 3) + ragged();
    if (d < 60) {
      const scree = t.h * 0.22 * DMath.pow(1 - clamp(d / 60, 0, 1), 1.7);
      rock = Math.max(rock, scree + (t.h - scree) * smoothstep(6, -14, d) + 16 * smoothstep(-120, -138, d));
    }
  }
  h += rock;
  // (Beyond the map the ground is drawn coarsely: a channel as narrow as the river's own would break up.)
  const bank = bankOut(l, n, river, x, z) - 20 * smoothstep(-10, 90, out);
  const w = washAt(l, n, x, z);
  if (w) h = lerp(h, Math.min(h, w.bed), w.k);
  // The river: a green strip a few metres below the floor, and the channel in it.
  if (bank < 190) {
    const green = oasis(n, bank, x, z);
    if (green > 0) {
      const strip = 2.2 + 1.5 * smoothstep(0, 110, bank) + 0.3 * n.detail.noise(x / 90, z / 90);
      h = lerp(h, Math.min(h, strip), green);
    }
    if (bank < 17) h = lerp(lerp(-3.4, -7.5, smoothstep(-24, -60, bank)), h, smoothstep(-7, 17, bank));
  }
  return h;
}

/** A hollow that would spill over above this is in a rock: the floor and its dunes stay as they are. */
const ROCK = 22;

/**
 * Pits in the flat tops of the desert's rocks, where a cliff's raggedness reached in behind its edge, are
 * filled to where they would spill over: up to 58 m deep, they looked like bomb craters. Works on the map's own
 * height samples, in place.
 */
export function fillPits(h: Float32Array, n: number): void {
  const fill = new Float32Array(h.length);
  for (let k = 0; k < h.length; k++) {
    const i = k % n;
    fill[k] = !i || i === n - 1 || k < n || k >= h.length - n ? h[k]! : Infinity;
  }
  // Down from everywhere at once to the lowest way out, there and back until nothing moves.
  for (let again = true; again;) {
    again = false;
    for (const way of [1, -1]) {
      for (let k = way > 0 ? n : h.length - n - 1; k >= n && k < h.length - n; k += way) {
        if (fill[k] === h[k]) continue;
        const v = Math.max(h[k]!, Math.min(fill[k - 1]!, fill[k + 1]!, fill[k - n]!, fill[k + n]!));
        if (v >= fill[k]!) continue;
        fill[k] = v;
        again = true;
      }
    }
  }
  for (let k = 0; k < h.length; k++) if (fill[k]! > h[k]! && fill[k]! > ROCK) h[k] = fill[k]!;
}

// —————————————————————————————————————— What the generator asks ——————————————————————————————————————

/** The ground of a new land at a point, the highway's and railway's ways in with it. */
export function landHeight(
  l: LandLayout,
  n: LandNoise,
  x: number,
  z: number,
  river: { points: [number, number][]; halfWidth: number } | null,
  highway: { lineX: number; connectZ: number; height: number },
): number {
  const h =
    l.kind === 'islands' ? islandHeight(l, n, x, z, highway.connectZ) : desertHeight(l, n, x, z, river!);
  // The strip the regional highway and railway run on, and the way in from it.
  const e = x - highway.lineX;
  if (e < -260 || x > 260) return h;
  const { from, to: end, fall } = SPINE[l.kind];
  const spine = (1 - smoothstep(-from, fall - from, -e)) * (1 - smoothstep(end, end + fall, e));
  const way = (at: number, half: number, to: number) =>
    e > 0 ? (1 - smoothstep(half, half + 22, Math.abs(z - at))) * (1 - smoothstep(to, to + 70, x)) : 0;
  let w: number;
  if (l.kind === 'islands') w = Math.max(spine, way(highway.connectZ, 18, 130), way(l.railZ, 13, 170));
  else w = Math.max(spine, way(highway.connectZ, 40, 60));
  return w > 0 ? lerp(h, highway.height, w) : h;
}

/** Forest density at a point, 0 to 1 (before water and steep ground are taken out). */
export function landForest(
  l: LandLayout,
  n: LandNoise,
  forest: Noise2D,
  x: number,
  z: number,
  river: { points: [number, number][]; halfWidth: number } | null,
  connectZ: number,
): number {
  if (l.kind === 'islands') {
    // Jungle inland in patches, and palms along the sand.
    const inland = smoothstep(-0.02, 0.4, forest.fbm(x / 330 + 900, z / 330 - 300, 4));
    const palms = 0.15 + 0.24 * forest.noise(x / 120, z / 120);
    return Math.max(inland, clamp(palms, 0, 1));
  }
  // Palms along the river; a cactus here and there on the desert floor, in loose company.
  const green = Math.max(oasis(n, bankOut(l, n, river!, x, z), x, z), wellAt(n, connectZ, x, z).green);
  const cacti = 0.02 + 0.2 * smoothstep(-0.1, 0.55, forest.fbm(x / 260, z / 260, 3));
  return Math.max(
    cacti,
    green * (0.18 + 0.62 * smoothstep(-0.15, 0.4, forest.fbm(x / 150 + 40, z / 150, 3))),
  );
}

/**
 * The desert's old well, the reason the highway stops where it does: good ground water in a patch by the way
 * in, `x` m along it, whole to `full` m from its middle and gone by `out`. The first pumps of a town there give
 * what they do on the wetter lands, dry air and all; a bigger town goes to the river for its water. (Without
 * it a first town paid for three pumps in place of one, and stood still at 900 residents for two years.)
 */
export const WELL = { x: 120, full: 90, out: 190, water: 0.95 };

/** How much of the well there is at a point (0 to 1); `green` a few palms and some grass right round it. */
export function wellAt(
  n: LandNoise,
  connectZ: number,
  x: number,
  z: number,
): { water: number; green: number } {
  const d = DMath.hypot(x - WELL.x, z - connectZ);
  if (d >= WELL.out) return { water: 0, green: 0 };
  // (Its grass runs out into the sand in tongues: a round lawn looked like a golf course.)
  const edge = 30 * n.detail.noise(x / 47 + 3, z / 47) + 12 * n.detail.noise(x / 17, z / 17 - 8);
  return { water: 1 - smoothstep(WELL.full, WELL.out, d), green: 0.86 * (1 - smoothstep(14, 74, d + edge)) };
}

/**
 * Ground water (about 0 to 1) at a point `away` m from the nearest water, with the map's `noise` (-1 to 1) and
 * how much of the desert's old well is there.
 */
export function landWater(l: LandLayout, away: number, noise: number, well = 0): number {
  // Rain that fell on an island lies under its middle: thin near the shore, and thinner on a small one.
  if (l.kind === 'islands') return 0.22 + 0.62 * smoothstep(20, 260, away) + 0.14 * noise;
  // In the desert it is near the river or not at all, but for the old well.
  const near = Math.max(0.72 * (1 - smoothstep(50, 310, away)), WELL.water * well);
  return 0.05 + 0.08 * Math.max(0, noise) + near;
}
