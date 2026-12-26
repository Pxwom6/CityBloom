/**
 * The first find: an army of garden gnomes, each the size of a person (docs/plans/the-dig.md). Where each stands, what
 * he is like, how much of him is out of the earth in each state, and what he is made of. A gnome's own metres: he
 * stands at 0, 0 and looks at −z.
 */
import { Color } from 'three';
import { FINDS, PIT_STATES } from '../../data/dig';
import { modelRng } from '../assets/builder';
import { cellsOf, DEEPEST, FLOORS, floorAt } from './pit';
import { Soup, type P } from './soup';

const C = (hex: string) => new Color(hex);

/** Which way one of the pit looks who looks at the road, turned about the y axis; and to its back. */
export const TO_ROAD = 0;

export interface Gnome {
  /** Where he stands on the lot (m), and which way he was put (radians about y). */
  x: number;
  z: number;
  yaw: number;
  /** His rank, from the road, and his place in it; the general has none. */
  row: number;
  col: number;
  /** How much bigger than the others, and how tall his hat is. */
  size: number;
  hat: number;
  /** How his hat bends, and to which side. */
  bend: number;
  colours: { hat: Color; coat: Color; beard: Color; trousers: Color };
  hobby: Hobby;
}

export const HOBBIES = [
  'umbrella',
  'fishing',
  'lantern',
  'watering',
  'tea',
  'book',
  'spade',
  'snail',
  'telescope',
  'trumpet',
  'lollipop',
  'duck',
  'flower',
] as const;
export type Hobby = (typeof HOBBIES)[number] | 'ladle';

const HATS = ['#d8362a', '#e04a34', '#c92f2b', '#e2582f'].map(C);
const ODD_HATS = ['#2f7fc1', '#3f9a56', '#e8a92c', '#8a5bb5'].map(C);
const COATS = ['#2f7fc1', '#3f9a56', '#e8a92c', '#8a5bb5', '#3aa6a0', '#e07b9a', '#5a6fb8', '#c98b3a'].map(C);
const BEARDS = ['#f6f3ec', '#f6f3ec', '#f6f3ec', '#d9d6cf', '#e39a4c', '#b5713c', '#f0dc9a'].map(C);
const TROUSERS = ['#4b5a7a', '#6d5640', '#3d6b5e', '#7a4a5a'].map(C);

/** Ranks and places in them, four metres apart: in the road's sight from the first to the last. */
const RANKS = { rows: 5, cols: 8, x: -12, z: -8, step: 4 };
export const GENERAL = RANKS.rows * RANKS.cols;

/** All of them: forty in ranks and their general, who sees over every hat. */
export const GNOMES: readonly Gnome[] = (() => {
  const out: Gnome[] = [];
  const r = modelRng(1911);
  const pick = <T>(list: readonly T[]): T => list[Math.floor(r() * list.length)]!;
  // (Every hobby comes round before any comes again, and no two neighbours share one.)
  for (let k = 0; k < GENERAL; k++) {
    const [row, col] = [Math.floor(k / RANKS.cols), k % RANKS.cols];
    out.push({
      x: RANKS.x + col * RANKS.step,
      z: RANKS.z + row * RANKS.step,
      // (Nobody stands quite straight, and one was told the wrong way.)
      yaw: row === 2 && col === 5 ? Math.PI : (r() - 0.5) * 0.16,
      row,
      col,
      size: 1,
      hat: 0.92,
      bend: (r() - 0.5) * (r() < 0.3 ? 0.9 : 0.22),
      colours: {
        // Those that show first are red, one and all: a row of tips.
        hat: row < 3 && r() < 0.34 ? pick(ODD_HATS) : pick(HATS),
        coat: pick(COATS),
        beard: pick(BEARDS),
        trousers: pick(TROUSERS),
      },
      hobby: HOBBIES[(k * 5 + row) % HOBBIES.length]!,
    });
  }
  out.push({
    ...{ x: 2, z: 13, yaw: TO_ROAD, row: -1, col: -1, size: 1.25, hat: 2.25, bend: 0.12, hobby: 'ladle' },
    colours: { hat: C('#e2452c'), coat: C('#2c4f9e'), beard: C('#f8f5ee'), trousers: C('#f0ead8') },
  });
  return out;
})();

/** Where his hat's brim is, and his top (m over his feet). */
const BRIM = 1.27;
export const tall = (g: Gnome): number => BRIM * g.size + g.hat;

/** How stout he is at a height over his feet, without what he holds (m). */
export function girth(g: Gnome, y: number): number {
  const brim = BRIM * g.size;
  if (y >= brim) return Math.max(0, 0.42 * g.size * Math.pow(Math.max(0, 1 - (y - brim) / g.hat), 0.8));
  const k = y / g.size;
  return g.size * (k < 0.3 ? 0.42 : k < 1.05 ? 0.56 : 0.44);
}

/** The top of his hat leans this far at a height over his feet. */
export function lean(g: Gnome, y: number): number {
  const t = Math.max(0, (y - BRIM * g.size) / g.hat);
  return g.bend * t * t * 0.7;
}

// ---------------------------------------------------------------- the earth on them

/** Earth on a gnome: which piece it belongs to, from where to where up him, and round how much of him (radians). */
export interface Earth {
  gnome: number;
  piece: number;
  y0: number;
  y1: number;
  a0: number;
  a1: number;
}

/** A turn all round, from his back: whatever is in halves is halved down his nose. */
const ROUND = [Math.PI / 2, Math.PI / 2 + Math.PI * 2] as const;
const HALVES = [
  [Math.PI / 2, (Math.PI * 3) / 2],
  [(Math.PI * 3) / 2, (Math.PI * 5) / 2],
] as const;

/** Does he stand in the hole of a state, and high enough to show? */
function shows(state: number, g: Gnome): boolean {
  const floor = floorAt(state, g.x, g.z);
  return (
    floor !== null && floor < DEEPEST + tall(g) - 0.05 && floor === FLOORS[Math.min(state, PIT_STATES) - 1]
  );
}

/** The state he first shows in. */
export const firstSeen = (g: Gnome): number => {
  for (let s = 1; s <= PIT_STATES; s++) if (shows(s, g)) return s;
  return PIT_STATES;
};

/** All the earth of a state: what a month's digging, or eight times brushing, takes off them. */
export function earthOf(state: number): Earth[] {
  if (state < 1 || state > PIT_STATES) return [];
  const out: Earth[] = [];
  const under = (s: number) => FLOORS[s - 1]! - DEEPEST;
  const pieces = FINDS.gnomes.pieces[state - 1]!;
  // (The places in a rank that show, from the left: a piece each.)
  const cols = GNOMES.filter((g) => g.row >= 0 && shows(state, g)).map((g) => g.col);
  const first = Math.min(...cols);
  GNOMES.forEach((g, gnome) => {
    if (!shows(state, g)) return;
    const y0 = under(state);
    const y1 = state > 1 && shows(state - 1, g) ? under(state - 1) : tall(g);
    if (gnome !== GENERAL) {
      out.push({ gnome, piece: g.col - first, y0, y1, a0: ROUND[0], a1: ROUND[1] });
      return;
    }
    if (state === 1) {
      const third = (Math.PI * 2) / 3;
      for (let k = 0; k < pieces; k++)
        out.push({ gnome, piece: k, y0, y1, a0: ROUND[0] + k * third, a1: ROUND[0] + (k + 1) * third });
      return;
    }
    HALVES.forEach(([a0, a1], k) => out.push({ gnome, piece: pieces / 2 - 1 + k, y0, y1, a0, a1 }));
  });
  return out;
}

/**
 * Where somebody brushes a piece: the first of its gnomes one comes to from the way down, or the general's own side while
 * nobody else is out. The rest of a piece shakes itself clean.
 */
export function brushed(state: number, piece: number): Earth | null {
  const list = earthOf(state).filter((e) => e.piece === piece);
  const others = list.filter((e) => e.gnome !== GENERAL);
  const row = (e: Earth) => GNOMES[e.gnome]!.row;
  return (others.length ? others : list).sort((a, b) => row(a) - row(b))[0] ?? null;
}

/** Bits of rnd that stay the same for a corner of a lump of earth. */
const rough = (a: number, b: number, c: number): number => {
  const s = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453;
  return s - Math.floor(s);
};

/** How far from his middle the earth on him goes at a height and a turn round him. */
export function crust(g: Gnome, e: Earth, y: number, a: number): number {
  const foot = Math.max(0, 1 - (y - e.y0) / 0.35);
  const lump = 0.05 * Math.sin(a * 3 + g.x * 2.1 + y * 5) + 0.035 * Math.sin(a * 5 - g.z + y * 9);
  return girth(g, y) + (0.13 + lump) * Math.min(1, 0.45 + (tall(g) + 0.1 - y)) + foot * foot * 0.26;
}

const EARTHS = ['#7d5336', '#8d6040', '#9c6d49'].map(C);

/** The earth on him as it is drawn from the map and by whoever walks past; `coarse`: on a phone. */
export function earthSoup(e: Earth, coarse = false): Soup {
  const g = GNOMES[e.gnome]!;
  const s = new Soup();
  const full = e.y1 >= tall(g) - 0.01;
  const whole = e.a1 - e.a0 > 6;
  const sides = whole ? (coarse ? 7 : 11) : Math.max(4, Math.round((e.a1 - e.a0) * 2));
  const rows = Math.max(
    2,
    Math.min(6, Math.round((e.y1 - e.y0) / (coarse ? 0.45 : 0.24)) + (coarse ? 0 : 1)),
  );
  const at = (i: number, j: number): P => {
    const a = e.a0 + ((e.a1 - e.a0) * (whole ? i % sides : i)) / sides;
    const y = e.y0 + ((e.y1 - e.y0) * j) / rows;
    // (Its upper edge, where it stops halfway up him, goes in to him.)
    const r =
      !full && j === rows
        ? girth(g, y) + 0.02
        : crust(g, e, y, a) + (rough(i % sides, j, g.x + g.z) - 0.5) * 0.09;
    return [Math.cos(a) * r + lean(g, y), y - (j ? 0 : 0.05), Math.sin(a) * r];
  };
  const tri = (p: P, q: P, t: P, k: number) => {
    const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]] as const;
    const v = [t[0] - p[0], t[1] - p[1], t[2] - p[2]] as const;
    const n: P = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...n);
    if (l < 1e-6) return;
    const m: P = [n[0] / l, n[1] / l, n[2] / l];
    const col = EARTHS[k % 3]!;
    s.patch([p, q, t, p], [m, m, m, m], [col, col, col, col]);
  };
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < sides; i++) {
      const k = Math.floor(rough(i, j, g.x) * 3);
      tri(at(i, j), at(i, j + 1), at(i + 1, j + 1), k);
      tri(at(i, j), at(i + 1, j + 1), at(i + 1, j), k + 1);
    }
  if (full) {
    const y = tall(g) + 0.1;
    const top: P = [lean(g, y), y, 0];
    for (let i = 0; i < sides; i++) tri(at(i, rows), top, at(i + 1, rows), 2);
  }
  // (Half a lump has an edge: from it in to his coat.)
  if (!whole)
    for (const i of [0, sides])
      for (let j = 0; j < rows; j++) {
        const [p, q] = [at(i, j), at(i, j + 1)];
        const inside = (o: P): P => [o[0] * 0.55, o[1], o[2] * 0.55];
        const [a, b] = [inside(p), inside(q)];
        if (i) {
          tri(p, q, b, 1);
          tri(p, b, a, 1);
        } else {
          tri(p, b, q, 1);
          tri(p, a, b, 1);
        }
      }
  return s;
}

// ---------------------------------------------------------------- what he is made of

const SKIN = C('#f0b48c');
const NOSE = C('#e8866a');
const BOOT = C('#4a3527');
const BELT = C('#33281f');
const GOLD = C('#f2c23e');
const WHITE = C('#f7f3ea');
const INK = C('#2a2320');
const STEEL = C('#97a4ad');
const WOOD = C('#a9794c');
const GREEN = C('#4f9a4a');
const RED = C('#d9442f');
const BLUE = C('#3f8fc4');
const YELLOW = C('#ffd23f');
const PINK = C('#f08aa6');
const ORANGE = C('#f08a2c');

/** The rolled brim: his hat's own colour, a good deal paler. */
const band = (hat: Color): Color => hat.clone().lerp(WHITE, 0.78);

/** Him, close up. `props`: with what he holds, once there is room for it. */
export function gnomeSoup(g: Gnome, props = true): Soup {
  const k = g.size;
  const { hat, coat, beard, trousers } = g.colours;
  const body = new Soup();
  for (const u of [-1, 1]) body.egg([u * 0.19, 0.1, -0.1], [0.17, 0.13, 0.29], BOOT, 7, 4);
  body.lathe([0, 0, 0], [[0.3, 0.12], [0.4, 0.3], [0.45, 0.52]], 9, trousers, { squash: 0.86 }); // prettier-ignore
  body.lathe([0, 0, 0], [[0.52, 0.44], [0.53, 0.62], [0.48, 0.86], [0.34, 1.08], [0.12, 1.16]], 11, coat, { squash: 0.88 }); // prettier-ignore
  body.lathe(
    [0, 0, 0],
    [
      [0.545, 0.6],
      [0.55, 0.7],
    ],
    11,
    BELT,
    { squash: 0.89 },
  );
  body.box([0, 0.65, -0.485], [0.17, 0.14, 0.05], GOLD);
  // Arms: down to what he holds, or on his hips.
  const holds = HOLDS[g.hobby];
  for (const u of [-1, 1] as const) {
    const hand: P = holds[u < 0 ? 0 : 1];
    const elbow: P = [u * 0.6, 0.72, -0.02];
    body.pipe([u * 0.36, 1, 0], elbow, 0.13, coat, 6, 0.12);
    body.pipe(elbow, hand, 0.12, coat, 6, 0.1);
    body.egg(hand, [0.1, 0.1, 0.1], SKIN, 6, 4);
  }
  // His head: a nose first of all.
  body.egg([0, 1.2, 0], [0.34, 0.26, 0.31], SKIN, 9, 5);
  for (const u of [-1, 1]) {
    body.egg([u * 0.34, 1.18, 0], [0.06, 0.09, 0.07], SKIN, 5, 4);
    body.egg([u * 0.125, 1.225, -0.29], [0.036, 0.048, 0.03], INK, 6, 4);
    body.egg([u * 0.2, 1.13, -0.25], [0.07, 0.05, 0.05], NOSE, 5, 3);
    body.egg([u * 0.13, 1.05, -0.36], [0.14, 0.055, 0.07], beard, 6, 4);
  }
  body.egg([0, 1.14, -0.37], [0.095, 0.085, 0.1], NOSE, 7, 5);
  body.egg([0, 0.86, -0.3], [0.31, 0.32, 0.2], beard, 9, 5, 0.75);
  if (g.hobby === 'ladle') {
    for (const u of [-1, 1]) body.box([u * 0.42, 1.03, 0], [0.24, 0.07, 0.3], GOLD);
    for (const u of [-0.32, -0.2]) body.box([u, 0.88, -0.44], [0.08, 0.1, 0.04], GOLD);
  }
  if (props) HOBBY[g.hobby](body);
  const out = new Soup().add(body, k);
  // His hat, with a rolled brim, going round to a point that may have been sat on.
  const brim = BRIM * k;
  const over = (y: number): P => [lean(g, y + brim), 0, 0];
  const shape = [0, 0.18, 0.4, 0.62, 0.82, 0.95, 1].map((t): [number, number] => [
    0.41 * k * Math.pow(1 - t, 0.8),
    t * g.hat,
  ]);
  const bent = (y: number) => [over(y)[0], 0] as const;
  out.lathe([0, brim, 0], shape, 11, hat, { lean: bent });
  out.lathe([0, brim, 0], [[0.38 * k, -0.07 * k], [0.45 * k, -0.02 * k], [0.45 * k, 0.05 * k], [0.36 * k, 0.1 * k]], 11, band(hat)); // prettier-ignore
  return out;
}

/** Him with no more on him than shows from a few steps off: what most of them are drawn with, most of the time. */
export function plainGnome(g: Gnome, props = true): Soup {
  const k = g.size;
  const { hat, coat, beard, trousers } = g.colours;
  const body = new Soup();
  for (const u of [-1, 1]) body.box([u * 0.19, 0.1, -0.12], [0.3, 0.2, 0.52], BOOT);
  body.lathe([0, 0, 0], [[0.32, 0.14], [0.45, 0.5]], 7, trousers, { squash: 0.86 }); // prettier-ignore
  body.lathe([0, 0, 0], [[0.53, 0.44], [0.5, 0.84], [0.2, 1.16]], 7, coat, { squash: 0.88 }); // prettier-ignore
  body.lathe([0, 0, 0], [[0.55, 0.6], [0.55, 0.7]], 7, BELT, { squash: 0.89 }); // prettier-ignore
  for (const u of [-1, 1] as const) {
    const hand = HOLDS[g.hobby][u < 0 ? 0 : 1];
    body.pipe([u * 0.36, 1, 0], [u * 0.6, 0.72, -0.02], 0.13, coat, 4);
    body.pipe([u * 0.6, 0.72, -0.02], hand, 0.12, coat, 4, 0.09);
  }
  body.egg([0, 1.2, 0], [0.34, 0.26, 0.31], SKIN, 6, 3);
  for (const u of [-1, 1]) body.box([u * 0.125, 1.225, -0.3], [0.06, 0.08, 0.04], INK);
  body.egg([0, 1.14, -0.37], [0.095, 0.085, 0.1], NOSE, 5, 3);
  body.egg([0, 0.9, -0.28], [0.32, 0.36, 0.22], beard, 6, 3, 0.75);
  if (props) HOBBY[g.hobby](body);
  const out = new Soup().add(body, k);
  const brim = BRIM * k;
  const shape = [0, 0.3, 0.7, 1].map((t): [number, number] => [0.41 * k * Math.pow(1 - t, 0.8), t * g.hat]);
  out.lathe([0, brim, 0], shape, 7, hat, { lean: (y) => [lean(g, y + brim), 0] });
  out.lathe([0, brim, 0], [[0.45 * k, -0.06 * k], [0.41 * k, 0.09 * k]], 7, band(hat)); // prettier-ignore
  return out;
}

/** Him on a phone from a few steps off and further: all that a hundred and some triangles can say of him. */
export function slimGnome(g: Gnome, props = true): Soup {
  const k = g.size;
  const { hat, coat, beard, trousers } = g.colours;
  const body = new Soup(5);
  // (His boots are where his trousers grow dark; his face is all he has of a head.)
  body.lathe([0, 0, 0], [[0.37, 0], [0.46, 0.46]], 5, (y) => (y < 0.1 ? BOOT : trousers), { squash: 0.9 }); // prettier-ignore
  body.lathe([0, 0, 0], [[0.54, 0.44], [0.52, 0.86], [0.24, 1.25]], 5, coat, { squash: 0.88 }); // prettier-ignore
  for (const u of [-1, 1] as const)
    body.pipe([u * 0.42, 1, 0], HOLDS[g.hobby][u < 0 ? 0 : 1], 0.085, coat, 6);
  body.dot([0, 1.14, -0.32], 0.56, 0.3, SKIN);
  for (const u of [-1, 1]) body.dot([u * 0.125, 1.225, -0.335], 0.06, 0.085, INK);
  body.egg([0, 1.13, -0.37], [0.1, 0.09, 0.1], NOSE, 4, 2);
  body.egg([0, 0.88, -0.29], [0.32, 0.36, 0.22], beard, 4, 3, 0.75);
  if (props) HOBBY[g.hobby](body);
  const out = new Soup().add(body, k);
  const brim = BRIM * k;
  const shape = [0, 0.45, 1].map((t): [number, number] => [0.45 * k * Math.pow(1 - t, 0.85), t * g.hat]);
  out.lathe([0, brim, 0], shape, 5, hat, { lean: (y) => [lean(g, y + brim), 0] });
  out.lathe([0, brim, 0], [[0.47 * k, -0.06 * k], [0.45 * k, 0.09 * k]], 5, band(hat)); // prettier-ignore
  return out;
}

/** Him from the map: a hat, a coat and a beard. */
export function farGnome(g: Gnome): Soup {
  const k = g.size;
  const s = new Soup();
  const { hat, coat, beard } = g.colours;
  s.lathe([0, 0, 0], [[0.42 * k, 0], [0.54 * k, 0.6 * k], [0.36 * k, 1.2 * k]], 6, coat); // prettier-ignore
  s.egg([0, 0.92 * k, -0.26 * k], [0.3 * k, 0.34 * k, 0.24 * k], beard, 5, 3);
  s.lathe([0, BRIM * k, 0], [[0.45 * k, -0.04], [0, g.hat]], 6, hat); // prettier-ignore
  return s;
}

/** Where his hands are for each hobby: the left one (at −x), the right one. */
const HIP: P = [-0.55, 0.56, -0.12];
const HOLDS: Record<Hobby, readonly [P, P]> = {
  umbrella: [HIP, [0.5, 0.95, -0.34]],
  fishing: [[0.2, 0.62, -0.52], [0.46, 0.76, -0.42]], // prettier-ignore
  lantern: [HIP, [0.6, 0.86, -0.42]],
  watering: [HIP, [0.62, 0.58, -0.3]],
  tea: [[-0.2, 0.74, -0.55], [0.2, 0.82, -0.55]], // prettier-ignore
  book: [[-0.3, 0.74, -0.52], [0.3, 0.74, -0.52]], // prettier-ignore
  spade: [HIP, [0.62, 0.8, -0.24]],
  snail: [HIP, [0.6, 0.6, -0.28]],
  telescope: [[-0.02, 1.06, -0.72], [0.2, 1.12, -0.52]], // prettier-ignore
  trumpet: [[-0.06, 1, -0.66], [0.12, 0.98, -0.54]], // prettier-ignore
  lollipop: [HIP, [0.56, 0.86, -0.38]],
  duck: [[-0.12, 0.6, -0.56], [0.34, 0.62, -0.54]], // prettier-ignore
  flower: [[-0.2, 0.62, -0.56], [0.2, 0.62, -0.56]], // prettier-ignore
  ladle: [HIP, [0.62, 0.98, -0.36]],
};

const HOBBY: Record<Hobby, (s: Soup) => void> = {
  umbrella: (s) => {
    s.pipe([0.5, 0.75, -0.34], [0.5, 2.55, -0.34], 0.025, WOOD);
    for (let k = 0; k < 8; k++) {
      const [from, to] = [(k / 8) * Math.PI * 2, ((k + 1) / 8) * Math.PI * 2];
      const col = k % 2 ? WHITE : RED;
      s.lathe([0.5, 2.12, -0.34], [[0.95, 0], [0.62, 0.26], [0, 0.4]], 1, col, { from, to }); // prettier-ignore
      if (!s.coarse) s.lathe([0.5, 2.11, -0.34], [[0, 0.38], [0.62, 0.24], [0.95, 0]], 1, col, { from, to }); // prettier-ignore
    }
  },
  fishing: (s) => {
    s.pipe([0.1, 0.5, -0.4], [0.75, 1.75, -1.5], 0.03, WOOD, 5, 0.012);
    s.pipe([0.75, 1.75, -1.5], [0.75, 0.62, -1.5], 0.008, WHITE, 3);
    // (A boot. It is always a boot.)
    s.box([0.75, 0.52, -1.5], [0.13, 0.24, 0.13], INK);
    s.box([0.75, 0.44, -1.6], [0.13, 0.1, 0.28], INK);
  },
  lantern: (s) => {
    s.box([0.6, 0.78, -0.46], [0.05, 0.12, 0.05], INK);
    s.lathe([0.6, 0.42, -0.46], [[0.12, 0], [0.12, 0.26]], 6, YELLOW); // prettier-ignore
    s.lathe([0.6, 0.68, -0.46], [[0.16, 0], [0, 0.1]], 6, INK); // prettier-ignore
    s.lathe([0.6, 0.38, -0.46], [[0.14, 0], [0.14, 0.05]], 6, INK); // prettier-ignore
  },
  watering: (s) => {
    s.lathe([0.64, 0.12, -0.42], [[0, 0], [0.19, 0], [0.17, 0.34], [0, 0.34]], 8, GREEN); // prettier-ignore
    s.pipe([0.64, 0.2, -0.56], [0.64, 0.52, -0.94], 0.035, GREEN);
    s.pipe([0.64, 0.5, -0.92], [0.64, 0.55, -0.99], 0.09, GOLD, 6);
    s.pipe([0.64, 0.44, -0.32], [0.62, 0.58, -0.3], 0.03, GREEN);
  },
  tea: (s) => {
    if (!s.coarse) s.lathe([0, 0.8, -0.62], [[0, 0], [0.2, 0.01], [0.21, 0.04]], 9, WHITE); // prettier-ignore
    s.lathe([0, 0.84, -0.62], [[0.07, 0], [0.13, 0.08], [0.14, 0.16]], 9, BLUE); // prettier-ignore
    s.lathe([0, 0.97, -0.62], [[0.13, 0], [0, 0.005]], 8, C('#8a4f28')); // prettier-ignore
  },
  book: (s) => {
    if (s.coarse) {
      s.box([0, 0.84, -0.6], [0.7, 0.05, 0.42], BLUE);
      s.box([0, 0.872, -0.6], [0.62, 0.03, 0.36], WHITE);
      return;
    }
    for (const u of [-1, 1]) {
      s.box([u * 0.17, 0.84, -0.6], [0.34, 0.05, 0.42], BLUE, u * 0.12, BLUE);
      s.box([u * 0.165, 0.872, -0.6], [0.3, 0.03, 0.36], WHITE, u * 0.12);
    }
    for (const v of [0, 1, 2]) s.box([0.165, 0.89, -0.7 + v * 0.1], [0.2, 0.008, 0.03], INK, 0.12);
  },
  spade: (s) => {
    s.pipe([0.62, 0.3, -0.24], [0.62, 1.42, -0.24], 0.03, WOOD);
    s.box([0.62, 0.18, -0.24], [0.26, 0.34, 0.04], STEEL);
    s.box([0.62, 1.44, -0.24], [0.24, 0.05, 0.05], RED);
  },
  snail: (s) => {
    s.pipe([0.6, 0.58, -0.3], [0.7, 0.2, -0.95], 0.01, RED, 3);
    s.egg([0.7, 0.07, -1.15], [0.1, 0.07, 0.3], PINK, 7, 4);
    s.egg([0.7, 0.24, -1.08], [0.11, 0.19, 0.19], ORANGE, 8, 5);
    for (const u of s.coarse ? [] : [-0.05, 0.05])
      s.pipe([0.7 + u, 0.1, -1.4], [0.7 + u * 1.6, 0.27, -1.46], 0.015, PINK, 4);
  },
  telescope: (s) => {
    s.pipe([0.12, 1.22, -0.34], [0.1, 1.3, -0.7], 0.055, GOLD, 7);
    s.pipe([0.1, 1.3, -0.7], [0.08, 1.38, -1.06], 0.075, C('#7a4a2c'), 7);
    s.pipe([0.08, 1.38, -1.06], [0.079, 1.39, -1.1], 0.09, GOLD, 7);
  },
  trumpet: (s) => {
    s.pipe([0.02, 1.04, -0.42], [0, 1.06, -0.95], 0.03, GOLD, 6);
    s.pipe([0, 1.06, -0.95], [0, 1.08, -1.16], 0.04, GOLD, 8, 0.17);
    s.pipe([0, 0.94, -0.52], [0, 0.95, -0.86], 0.025, GOLD, 5);
  },
  lollipop: (s) => {
    s.pipe([0.56, 0.6, -0.38], [0.56, 1.5, -0.38], 0.022, WHITE);
    for (const [r, col, w] of [
      [0.32, PINK, 0.06],
      [0.22, WHITE, 0.075],
      [0.12, PINK, 0.09],
    ].slice(s.coarse ? 2 : 0) as [number, Color, number][])
      // prettier-ignore
      s.pipe([0.56, 1.72, -0.38 + w / 2], [0.56, 1.72, -0.38 - w / 2], s.coarse ? 0.32 : r, col, 11);
  },
  duck: (s) => {
    s.egg([0.1, 0.72, -0.64], [0.24, 0.17, 0.2], YELLOW, 9, 5);
    s.egg([-0.08, 0.95, -0.66], [0.13, 0.13, 0.13], YELLOW, 8, 5);
    s.egg([-0.24, 0.93, -0.66], [0.09, 0.03, 0.07], ORANGE, s.coarse ? 4 : 6, s.coarse ? 2 : 3);
    if (!s.coarse) s.egg([-0.13, 0.99, -0.77], [0.02, 0.025, 0.02], INK, 5, 3);
  },
  flower: (s) => {
    s.lathe([0, 0.56, -0.66], s.coarse ? [[0.12, 0], [0.2, 0.32]] : [[0, 0], [0.12, 0], [0.18, 0.26], [0.2, 0.26], [0.2, 0.32]], 8, ORANGE); // prettier-ignore
    s.pipe([0, 0.86, -0.66], [0.02, 1.36, -0.72], 0.02, GREEN, 4);
    if (s.coarse) s.egg([0.02, 1.42, -0.73], [0.2, 0.2, 0.04], WHITE, 5, 3);
    for (let k = 0; k < (s.coarse ? 0 : 6); k++) {
      const a = (k / 6) * Math.PI * 2;
      s.egg([0.02 + Math.cos(a) * 0.13, 1.42 + Math.sin(a) * 0.13, -0.74], [0.075, 0.075, 0.03], WHITE, 6, 3);
    }
    if (!s.coarse) s.egg([0.02, 1.42, -0.76], [0.07, 0.07, 0.04], YELLOW, 6, 4);
  },
  ladle: (s) => {
    // (What a general points with.)
    s.pipe([0.62, 0.78, -0.3], [0.62, 1.95, -0.62], 0.03, STEEL, 6);
    s.egg([0.62, 2.02, -0.72], [0.17, 0.13, 0.17], STEEL, 8, 5);
  },
};

/** The rectangle all of them stand in, for whoever wants them in the picture. */
export const FIELD = cellsOf(PIT_STATES)[2]!;
