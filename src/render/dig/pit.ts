/**
 * The pit (docs/plans/the-dig.md): the hole of each state, made in code. A pit is a handful of rectangles, each with
 * its floor or a slope; the walls between them, their layers of earth and the trodden rim follow from those. The same
 * rectangles say where the lawn is cut (`hole.ts`) and where somebody stands. Local space as `builder.ts` has it:
 * x along the road, z away from it (the road is at −z), y up from the lawn, the lot's middle at 0, 0; metres.
 */
import { Color } from 'three';
import { DIG, PIT_STATES, type FindId } from '../../data/dig';
import { IN_FAR, ModelBuilder, modelRng, NEAR_ONLY, type ModelData } from '../assets/builder';

/** A rectangle of the pit: how deep it is along its front edge (z0) and along its back one (z1). */
export interface Cell {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  y0: number;
  y1: number;
}
const flat = (x0: number, z0: number, x1: number, z1: number, y: number): Cell => ({
  ...{ x0, z0, x1, z1 },
  ...{ y0: y, y1: y },
});

/** The rim lies this high over the lawn, and is this wide (m). */
export const RIM = 0.07;
const RIM_WIDE = 1.1;

/** How deep each state's floor lies (m): the same finds stand on the last one all along, and show as the earth goes. */
export const FLOORS = [-1.4, -2.4, -3.25, -4] as const;
export const DEEPEST = FLOORS[PIT_STATES - 1]!;

/** Each state's rectangles: the floor, the way down along the left, and from the third on a step to look from. */
const CELLS: readonly (readonly Cell[])[] = [
  [{ x0: -3, z0: 0, x1: -0.2, z1: 8.5, y0: RIM, y1: FLOORS[0] }, flat(-3, 8.5, 7, 17, FLOORS[0])],
  [{ x0: -11, z0: -12, x1: -7.6, z1: 1.5, y0: RIM, y1: FLOORS[1] }, flat(-11, 1.5, 15, 17, FLOORS[1])],
  [
    { x0: -17, z0: -19.5, x1: -13.8, z1: 1, y0: RIM, y1: FLOORS[2] },
    flat(-17, 1, -13.8, 16.5, FLOORS[2]),
    flat(-13.8, -6.7, 17, 16.5, FLOORS[2]),
    flat(-13.8, -8, 18.5, -6.7, -1.9),
    flat(17, -6.7, 18.5, 18, -1.9),
    flat(-17, 16.5, 17, 18, -1.9),
  ],
  [
    { x0: -21, z0: -19.5, x1: -17.4, z1: 3, y0: RIM, y1: FLOORS[3] },
    flat(-21, 3, -17.4, 16.7, FLOORS[3]),
    flat(-17.4, -12, 19.7, 16.7, FLOORS[3]),
    flat(-17.4, -13.5, 21.5, -12, -1.16),
    flat(19.7, -12, 21.5, 18.5, -1.16),
    flat(-21, 16.7, 19.7, 18.5, -1.16),
  ],
];

/**
 * And the tram's from the third on: as long as the others, and only as far toward the road as anybody needs who walks
 * round it. In a wide one it is lost.
 */
const LONG: readonly (readonly Cell[])[] = [
  ...CELLS.slice(0, 2),
  [
    { x0: -17, z0: -19.5, x1: -13.8, z1: 1, y0: RIM, y1: FLOORS[2] },
    flat(-17, 1, -13.8, 16.5, FLOORS[2]),
    flat(-13.8, 1, 17, 16.5, FLOORS[2]),
    flat(-13.8, -0.4, 18.5, 1, -1.9),
    flat(17, 1, 18.5, 18, -1.9),
    flat(-17, 16.5, 17, 18, -1.9),
  ],
  [
    { x0: -21, z0: -19.5, x1: -17.4, z1: 3, y0: RIM, y1: FLOORS[3] },
    flat(-21, 3, -17.4, 16.7, FLOORS[3]),
    flat(-17.4, 1.2, 19.7, 16.7, FLOORS[3]),
    flat(-17.4, -0.4, 21.5, 1.2, -1.16),
    flat(19.7, 1.2, 21.5, 18.5, -1.16),
    flat(-21, 16.7, 19.7, 18.5, -1.16),
  ],
];

/** Has it a pit of its own shape in this state, or the one they all have? */
export const longPit = (state: number, find?: FindId): boolean => find === 'tram' && state > 2;

/** The rectangles of a state; the hall is built over the last one's. */
export const cellsOf = (state: number, find?: FindId): readonly Cell[] =>
  (longPit(state, find) ? LONG : CELLS)[Math.min(state, PIT_STATES) - 1]!;

/** How deep the pit of a find is at a place of the lot; null: that is lawn. */
export function floorAt(state: number, x: number, z: number, find?: FindId): number | null {
  for (const c of cellsOf(state, find))
    if (x >= c.x0 && x <= c.x1 && z >= c.z0 && z <= c.z1)
      return c.y0 + ((c.y1 - c.y0) * (z - c.z0)) / (c.z1 - c.z0);
  return null;
}

const C = (hex: string) => new Color(hex);
/** The layers of earth from the lawn down: where each begins. */
const LAYERS: readonly { to: number; col: Color }[] = [
  { to: -0.45, col: C('#6b4a33') },
  { to: -1.7, col: C('#b9794a') },
  { to: -2.7, col: C('#cf9a66') },
  { to: -9, col: C('#9a6643') },
];
export const EARTH = {
  floor: C('#c99a69'),
  trodden: C('#b98a5c'),
  rim: C('#a87a50'),
  heap: C('#9c6b45'),
  heapTop: C('#b98256'),
  plank: C('#d9b47e'),
  pole: C('#a9794c'),
  string: C('#f4efe2'),
  steel: C('#7d8b96'),
  red: C('#d9442f'),
  tent: C('#f3ead6'),
  stripe: C('#e2643f'),
  bucket: C('#3f8fc4'),
  yellow: C('#f0b93a'),
  green: C('#1f7a55'),
  dark: C('#3a3f45'),
  lamp: C('#fff2c4'),
  hat: C('#d8362a'),
  root: C('#5a4030'),
  worm: C('#ef9aa2'),
  worm2: C('#dd7f8a'),
};

export type P = [number, number, number];

/** A flat face of four corners, turned to look the way it is told. */
export function face(b: ModelBuilder, p: readonly P[], n: P, col: Color): void {
  const put = (i: P, j: P, k: P) => {
    const ux = j[0] - i[0];
    const uy = j[1] - i[1];
    const uz = j[2] - i[2];
    const vx = k[0] - i[0];
    const vy = k[1] - i[1];
    const vz = k[2] - i[2];
    const [cx, cy, cz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    if (cx * cx + cy * cy + cz * cz < 1e-9) return;
    if (cx * n[0] + cy * n[1] + cz * n[2] >= 0) b.tri(i, j, k, n[0], n[1], n[2], col);
    else b.tri(i, k, j, n[0], n[1], n[2], col);
  };
  put(p[0]!, p[1]!, p[2]!);
  put(p[0]!, p[2]!, p[3]!);
}

/**
 * A wall along an edge from a to b (x, z each), from its foot to its head, which may both slope; in its layers. `n`: the
 * way it looks.
 */
function wall(
  out: ModelBuilder,
  a: readonly [number, number],
  b: readonly [number, number],
  foot: readonly [number, number],
  head: readonly [number, number],
  n: P,
): void {
  const at = (v: readonly [number, number], t: number) => v[0] + (v[1] - v[0]) * t;
  // Where its foot or head crosses from one layer into the next, the wall is cut in two.
  const cuts = new Set([0, 1]);
  for (const v of [foot, head])
    for (const { to } of LAYERS) {
      const t = (to - v[0]) / (v[1] - v[0]);
      if (t > 0.001 && t < 0.999) cuts.add(t);
    }
  const ts = [...cuts].sort((x, y) => x - y);
  for (let k = 0; k + 1 < ts.length; k++) {
    const [t0, t1] = [ts[k]!, ts[k + 1]!];
    const p = (t: number, y: number): P => [a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t];
    let from = 1;
    for (const { to, col } of LAYERS) {
      const clip = (y: number) => Math.min(from, Math.max(to, y));
      const [h0, h1] = [clip(at(head, t0)), clip(at(head, t1))];
      const [f0, f1] = [clip(at(foot, t0)), clip(at(foot, t1))];
      if (h0 - f0 > 0.004 || h1 - f1 > 0.004) face(out, [p(t0, f0), p(t1, f1), p(t1, h1), p(t0, h0)], n, col);
      from = to;
    }
  }
}

/** The hole itself: floors, slopes, walls and the rim. */
function hole(b: ModelBuilder, cells: readonly Cell[]): void {
  const lines = (k: 'x' | 'z') =>
    [...new Set(cells.flatMap((c) => [c[`${k}0`], c[`${k}1`]]))].sort((p, q) => p - q);
  const [xs, zs] = [lines('x'), lines('z')];
  const cell = (i: number, j: number): Cell | null => {
    if (i < 0 || j < 0 || i + 1 >= xs.length || j + 1 >= zs.length) return null;
    const x = (xs[i]! + xs[i + 1]!) / 2;
    const z = (zs[j]! + zs[j + 1]!) / 2;
    return cells.find((c) => x > c.x0 && x < c.x1 && z > c.z0 && z < c.z1) ?? null;
  };
  const deep = (c: Cell | null, z: number) => (c ? c.y0 + ((c.y1 - c.y0) * (z - c.z0)) / (c.z1 - c.z0) : RIM);
  for (let i = 0; i < xs.length; i++)
    for (let j = 0; j < zs.length; j++) {
      const me = cell(i, j);
      const [x0, z0] = [xs[i]!, zs[j]!];
      const [x1, z1] = [xs[i + 1] ?? x0, zs[j + 1] ?? z0];
      if (me) {
        const [y0, y1] = [deep(me, z0), deep(me, z1)];
        const l = Math.hypot(z1 - z0, y1 - y0);
        const n: P = [0, (z1 - z0) / l, (y0 - y1) / l];
        const slope = me.y0 !== me.y1;
        const corners: P[] = [
          [x0, y0, z0],
          [x0, y1, z1],
          [x1, y1, z1],
          [x1, y0, z0],
        ];
        face(b, corners, n, slope ? EARTH.trodden : EARTH.floor);
      }
      // To the left of it, and in front of it: whoever lies lower shows the wall.
      const left = cell(i - 1, j);
      if (me !== left && z1 > z0) {
        const [a0, a1] = [deep(me, z0), deep(me, z1)];
        const [b0, b1] = [deep(left, z0), deep(left, z1)];
        const low = a0 + a1 < b0 + b1;
        const [foot, head] = low ? [[a0, a1], [b0, b1]] as const : [[b0, b1], [a0, a1]] as const; // prettier-ignore
        wall(b, [x0, z0], [x0, z1], foot, head, [low ? 1 : -1, 0, 0]);
      }
      const front = cell(i, j - 1);
      if (me !== front && x1 > x0) {
        const [a, f] = [deep(me, z0), deep(front, z0)];
        const low = a < f;
        wall(
          b,
          [x0, z0],
          [x1, z0],
          [Math.min(a, f), Math.min(a, f)],
          [Math.max(a, f), Math.max(a, f)],
          [0, 0, low ? 1 : -1],
        );
      }
    }
  // The rim: a strip of trodden earth round every edge there is lawn behind; it hides where the lawn is cut.
  for (let i = 0; i < xs.length - 1; i++)
    for (let j = 0; j < zs.length - 1; j++) {
      if (!cell(i, j)) continue;
      const [x0, z0, x1, z1] = [xs[i]!, zs[j]!, xs[i + 1]!, zs[j + 1]!];
      const w = RIM_WIDE;
      const strip = (a0: number, c0: number, a1: number, c1: number) =>
        b.ground(
          Math.max(-DIG.w / 2, a0),
          Math.min(DIG.w / 2, a1),
          Math.max(-DIG.d / 2, c0),
          Math.min(DIG.d / 2, c1),
          RIM,
          EARTH.rim,
        );
      const [L, R, F, K] = [cell(i - 1, j), cell(i + 1, j), cell(i, j - 1), cell(i, j + 1)];
      if (!L) strip(x0 - w, z0, x0, z1);
      if (!R) strip(x1, z0, x1 + w, z1);
      if (!F) strip(x0, z0 - w, x1, z0);
      if (!K) strip(x0, z1, x1, z1 + w);
      if (!L && !F && !cell(i - 1, j - 1)) strip(x0 - w, z0 - w, x0, z0);
      if (!R && !F && !cell(i + 1, j - 1)) strip(x1, z0 - w, x1 + w, z0);
      if (!L && !K && !cell(i - 1, j + 1)) strip(x0 - w, z1, x0, z1 + w);
      if (!R && !K && !cell(i + 1, j + 1)) strip(x1, z1, x1 + w, z1 + w);
    }
}

/** A heap of what came out: a lump with corners. */
function heap(
  b: ModelBuilder,
  cx: number,
  cz: number,
  rx: number,
  rz: number,
  h: number,
  seed: number,
): void {
  const r = modelRng(seed);
  const sides = 11;
  const rings = [
    { at: 1, y: 0.03 },
    { at: 0.74, y: 0.5 },
    { at: 0.38, y: 0.9 },
  ].map((o) =>
    Array.from({ length: sides }, (_, k): P => {
      const a = ((k + r() * 0.35) / sides) * Math.PI * 2;
      const f = o.at * (0.9 + r() * 0.2);
      return [
        cx + Math.cos(a) * rx * f,
        o.y * h * (o.y > 0.1 ? 0.86 + r() * 0.28 : 1),
        cz + Math.sin(a) * rz * f,
      ];
    }),
  );
  const top: P = [cx + (r() - 0.5) * rx * 0.2, h, cz + (r() - 0.5) * rz * 0.2];
  const tri = (p: P, q: P, s: P, col: Color) => {
    const n = normal(p, q, s);
    if (n[1] >= 0) b.tri(p, q, s, n[0], n[1], n[2], col);
    else b.tri(p, s, q, -n[0], -n[1], -n[2], col);
  };
  for (let k = 0; k < sides; k++) {
    const n = (k + 1) % sides;
    for (let j = 0; j < 2; j++) {
      tri(rings[j]![k]!, rings[j + 1]![k]!, rings[j]![n]!, EARTH.heap);
      tri(rings[j + 1]![k]!, rings[j + 1]![n]!, rings[j]![n]!, EARTH.heap);
    }
    tri(rings[2]![k]!, top, rings[2]![n]!, EARTH.heapTop);
  }
}

function normal(p: P, q: P, s: P): P {
  const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]] as const;
  const v = [s[0] - p[0], s[1] - p[1], s[2] - p[2]] as const;
  const n: P = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const l = Math.hypot(...n) || 1;
  return [n[0] / l, n[1] / l, n[2] / l];
}

/** A box round a middle. */
const block = (
  b: ModelBuilder,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  col: Color,
  top?: Color,
) => b.box(x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2, col, top);

/** A tent with a table under it, open to the road and to the pit. */
function tent(b: ModelBuilder, x: number, z: number): void {
  const [w, d, h] = [3.4, 1.9, 2.3];
  for (const u of [-w, w]) for (const v of [-d, d]) block(b, x + u, 0, z + v, 0.12, h, 0.12, EARTH.pole);
  const n = 7;
  for (let k = 0; k < n; k++) {
    const [u0, u1] = [-w - 0.3 + (k / n) * (2 * w + 0.6), -w - 0.3 + ((k + 1) / n) * (2 * w + 0.6)];
    const col = k % 2 ? EARTH.stripe : EARTH.tent;
    for (const s of [-1, 1]) {
      const eave: [P, P] = [
        [x + u0, h - 0.1, z + s * (d + 0.35)],
        [x + u1, h - 0.1, z + s * (d + 0.35)],
      ];
      const ridge: [P, P] = [
        [x + u0, h + 1.15, z],
        [x + u1, h + 1.15, z],
      ];
      const up = normal(eave[0], ridge[0], eave[1]);
      const f = up[1] < 0 ? -1 : 1;
      const m: P = [up[0] * f, up[1] * f, up[2] * f];
      face(b, [eave[0], ridge[0], ridge[1], eave[1]], m, col);
      face(b, [eave[0], ridge[0], ridge[1], eave[1]], [-m[0], -m[1], -m[2]], col);
      const drop = (y: number): [P, P] => [
        [eave[0][0], y, eave[0][2]],
        [eave[1][0], y, eave[1][2]],
      ];
      const [lo, hi] = [drop(h - 0.42), drop(h - 0.1)];
      face(b, [lo[0], hi[0], hi[1], lo[1]], [0, 0, s], col);
      face(b, [lo[0], hi[0], hi[1], lo[1]], [0, 0, -s], col);
    }
  }
  // The table, with what has been found: a boot, a kettle, a plan of it all that somebody holds the wrong way up.
  b.detail(NEAR_ONLY, () => {
    b.box(x - 1.9, x + 1.9, 0.82, 0.9, z - 0.55, z + 0.55, EARTH.plank);
    for (const u of [-1.7, 1.7])
      for (const v of [-0.4, 0.4]) block(b, x + u, 0, z + v, 0.08, 0.82, 0.08, EARTH.pole);
    block(b, x + 0.3, 0.9, z, 1.2, 0.012, 0.8, EARTH.string);
    block(b, x - 1.2, 0.9, z + 0.1, 0.16, 0.34, 0.18, EARTH.dark);
    block(b, x - 1.12, 0.9, z + 0.1, 0.34, 0.12, 0.18, EARTH.dark);
    b.cylinder(x + 1.45, z - 0.1, 0.16, 0.9, 1.16, EARTH.bucket, 8);
    b.cylinder(x + 1.45, z - 0.1, 0.05, 1.16, 1.22, EARTH.yellow, 6);
  });
}

function bucket(b: ModelBuilder, x: number, y: number, z: number, full = true): void {
  b.frustum(x, z, 0.15, 0.21, y, y + 0.34, EARTH.bucket, 8, false);
  b.cylinder(x, z, 0.185, y + 0.2, y + (full ? 0.3 : 0.22), full ? EARTH.heapTop : EARTH.dark, 8);
}

/** A barrow of earth, on its wheel. */
function barrow(b: ModelBuilder, x: number, y: number, z: number): void {
  b.box(x - 0.75, x + 0.45, y + 0.34, y + 0.72, z - 0.38, z + 0.38, EARTH.red, EARTH.heapTop);
  b.box(x + 0.5, x + 0.86, y, y + 0.36, z - 0.06, z + 0.06, EARTH.dark);
  for (const v of [-0.32, 0.32]) {
    b.box(x - 1.45, x + 0.6, y + 0.4, y + 0.47, z + v - 0.03, z + v + 0.03, EARTH.pole);
    b.box(x - 0.66, x - 0.58, y, y + 0.4, z + v - 0.03, z + v + 0.03, EARTH.steel);
  }
}

/** A spade, upright in the ground. */
export function spade(b: ModelBuilder, x: number, y: number, z: number): void {
  b.box(x - 0.13, x + 0.13, y - 0.05, y + 0.22, z - 0.02, z + 0.02, EARTH.steel);
  b.box(x - 0.025, x + 0.025, y + 0.2, y + 1.02, z - 0.025, z + 0.025, EARTH.pole);
  b.box(x - 0.13, x + 0.13, y + 1.02, y + 1.08, z - 0.03, z + 0.03, EARTH.red);
}

/** A lamp on a pole, for whoever digs on at night. */
function light(b: ModelBuilder, x: number, z: number, y = 0): void {
  block(b, x, y, z, 0.1, 3, 0.1, EARTH.steel);
  b.box(x - 0.3, x + 0.3, y + 2.95, y + 3.3, z - 0.12, z + 0.12, EARTH.dark);
  const s = z > 0 ? -1 : 1;
  const fz = z + s * 0.125;
  b.quad(
    ...((s < 0
      ? [[x - 0.24, y + 3, fz], [x - 0.24, y + 3.25, fz], [x + 0.24, y + 3.25, fz], [x + 0.24, y + 3, fz]]
      : [[x + 0.24, y + 3, fz], [x + 0.24, y + 3.25, fz], [x - 0.24, y + 3.25, fz], [x - 0.24, y + 3, fz]]) as [P, P, P, P]), // prettier-ignore
    EARTH.lamp,
    1,
  );
}

/** Where the lamps stand in each state, on the lawn beside the hole. */
const LAMPS: readonly (readonly (readonly [number, number])[])[] = [
  [[8.6, 17.4]],
  [[16.6, 0.2], [-12.4, 15.6]],
  [[20, -8.4], [20, 19], [-18.5, 19], [-11.9, -9.7]],
  [[22.6, -13], [22.6, 19.3], [-22.3, 19.3], [-15.4, -15.2]],
]; // prettier-ignore
const LONG_LAMPS: typeof LAMPS = [
  ...LAMPS.slice(0, 2),
  [[20, -1.6], [20, 19], [-18.5, 19], [-11.9, -2]],
  [[22.6, -1.6], [22.6, 19.3], [-22.3, 19.3], [-15.4, -2]],
]; // prettier-ignore
export const lampsOf = (state: number, find?: FindId): readonly (readonly [number, number])[] =>
  (longPit(state, find) ? LONG_LAMPS : LAMPS)[Math.min(state, PIT_STATES) - 1]!;

/** Where the tent stands with their sandwiches in it, from the third state on: before the pit, on the road's side. */
export const tentAt = (state: number, find?: FindId): readonly [number, number] =>
  longPit(state, find)
    ? state > 3
      ? [-4.5, -11.6]
      : [-5.4, -8.6]
    : state > 3
      ? [2.5, -16.8]
      : [-4.6, -13.6];

/** Those who have come to wait for the 8:14, one behind the other, from the way down on: the first one's place (m). */
export const queueAt = (state: number): readonly [number, number] => [
  -14.4,
  state > PIT_STATES ? -6.8 : -2.4,
];
const QUEUE_STEP = 1.35;
export const queuer = (state: number, k: number): readonly [number, number] => {
  const [u, v] = queueAt(state);
  return [u + (k + (k > 3 ? 0.5 : 0)) * QUEUE_STEP, v + 0.18 * Math.sin(k * 2.3)];
};

/**
 * What sticks out of the walls: stones, all sorts, a root or two under the lawn, and a worm who lives there. Along the
 * back wall and both sides, where one looks; the front one is behind whoever comes down.
 */
function odds(b: ModelBuilder, state: number, find?: FindId): void {
  const r = modelRng(500 + state);
  const f = cellsOf(state, find)[state > 2 ? 2 : 1]!;
  const ledge = state > 2 ? (state > 3 ? 1.8 : 1.5) : 0;
  const top = state > 2 ? cellsOf(state, find)[3]!.y0 : 0;
  /** A place on a wall: so far along it (0 to 1), how high, and out of it by so much. */
  const walls: ((t: number, out: number) => readonly [number, number])[] = [
    (t, o) => [f.x0 + 1 + (f.x1 - f.x0 - 2) * t, f.z1 - o],
    (t, o) => [f.x1 - o, f.z0 + 1 + (f.z1 - f.z0 - 2) * t],
  ];
  const n = state < 2 ? 7 : 15;
  for (let k = 0; k < n; k++) {
    const side = k % 3 === 2 ? 1 : 0;
    // (Below the step, or above it and as far back as it is wide.)
    const over = ledge > 0 && k % 4 === 1;
    const y = over ? top * (0.35 + r() * 0.35) : top + (f.y0 - top) * (0.25 + r() * 0.55);
    const [x, z] = walls[side]!((k + 0.2 + r() * 0.6) / n, over ? -ledge : 0);
    const s = 0.1 + r() * 0.17;
    stone(b, x, y, z, s * (1 + r() * 0.7), s, side, STONES[Math.floor(r() * STONES.length)]!);
  }
  // Roots, from the lawn down.
  for (const t of [0.18, 0.62]) {
    const [x, z] = walls[0]!(t, 0.03 - ledge);
    beam(b, [x, -0.12, z], [x + 0.3, -0.62, z - 0.12], 0.035, EARTH.root);
    beam(b, [x + 0.3, -0.62, z - 0.12], [x + 0.22, -0.98, z - 0.06], 0.022, EARTH.root);
    beam(b, [x + 0.3, -0.62, z - 0.12], [x + 0.62, -0.84, z - 0.1], 0.02, EARTH.root);
  }
  // The worm: he looks to the left, and has seen it all before.
  const [x, z] = walls[0]!(0.42, 0);
  const y = top + (f.y0 - top) * 0.42;
  const at: P[] = [[x, y, z + 0.05], [x, y + 0.02, z - 0.2], [x - 0.02, y + 0.16, z - 0.34], [x - 0.13, y + 0.24, z - 0.38]]; // prettier-ignore
  for (let k = 0; k < 3; k++) beam(b, at[k]!, at[k + 1]!, 0.055, k === 1 ? EARTH.worm2 : EARTH.worm);
  block(b, x - 0.15, y + 0.29, z - 0.4, 0.035, 0.05, 0.035, EARTH.dark);
}

const STONES = ['#a9a49a', '#8f8a80', '#c9bfa8', '#b8a07c', '#9aa3a8'].map(C);

/** A stone, half in the wall: `side` 0 in the back wall, 1 in the right one. */
function stone(
  b: ModelBuilder,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  side: number,
  col: Color,
): void {
  const out = h * 0.8;
  const at = (u: number, v: number, o: number): P => (side ? [x - o, y + v, z + u] : [x + u, y + v, z - o]);
  const ring = [at(-w, -h * 0.3, 0), at(-w * 0.5, h, 0), at(w * 0.6, h * 0.8, 0), at(w, -h * 0.2, 0), at(w * 0.2, -h, 0)]; // prettier-ignore
  const tip = at(w * 0.1, h * 0.1, out);
  for (let k = 0; k < 5; k++) {
    const [p, q] = [ring[k]!, ring[(k + 1) % 5]!];
    const m = normal(p, q, tip);
    const s = (side ? -m[0] : -m[2]) < 0 ? -1 : 1;
    face(b, [p, q, tip, tip], [m[0] * s, m[1] * s, m[2] * s], col);
  }
}

/** Planks across the way down, every so often, so that nobody slides. */
function treads(b: ModelBuilder, c: Cell): void {
  const run = c.z1 - c.z0;
  const n = Math.floor(run / 1.15);
  for (let k = 1; k < n; k++) {
    const z = c.z0 + (k / n) * run;
    const y = c.y0 + ((c.y1 - c.y0) * (z - c.z0)) / run;
    b.box(c.x0 + 0.25, c.x1 - 0.25, y - 0.1, y + 0.05, z - 0.11, z + 0.11, EARTH.plank);
  }
}

/** Strings over the floor in squares, as those who dig for a living do it, with pegs at the ends. */
function strings(b: ModelBuilder, f: Cell, xs: readonly number[], zs: readonly number[]): void {
  const y = f.y0;
  for (const x of xs) {
    b.ground(x - 0.025, x + 0.025, f.z0 + 0.3, f.z1 - 0.3, y + 0.035, EARTH.string);
    for (const z of [f.z0 + 0.3, f.z1 - 0.3]) block(b, x, y, z, 0.09, 0.3, 0.09, EARTH.yellow);
  }
  for (const z of zs) {
    b.ground(f.x0 + 0.3, f.x1 - 0.3, z - 0.025, z + 0.025, y + 0.035, EARTH.string);
    for (const x of [f.x0 + 0.3, f.x1 - 0.3]) block(b, x, y, z, 0.09, 0.3, 0.09, EARTH.yellow);
  }
}

/** Steps between two and four, evenly. */
const every = (from: number, to: number, step: number): number[] =>
  Array.from({ length: Math.floor((to - from) / step + 1.001) }, (_, k) => from + k * step);

/** Scaffold all round; in its middle stand the bones of the hall, by what it is built over (`FindKind.bones`). */
export const SCAFFOLD = { w: 22.6, d: 18.9, decks: [2.4, 4.7] as const, h: 5.8 };

function scaffold(b: ModelBuilder): void {
  const { w, d, h, decks } = SCAFFOLD;
  const post = (x: number, z: number) => block(b, x, 0, z, 0.16, h, 0.16, EARTH.steel);
  for (const x of every(-w, w, 7.533)) for (const z of [-d, d]) post(x, z);
  for (const z of every(-d + 7.56, d - 7.56, 7.56)) for (const x of [-w, w]) post(x, z);
  for (const y of decks) {
    for (const z of [-d, d]) b.box(-w - 0.5, w + 0.5, y, y + 0.1, z - 0.45, z + 0.45, EARTH.plank);
    for (const x of [-w, w]) b.box(x - 0.45, x + 0.45, y, y + 0.1, -d, d, EARTH.plank);
  }
}

/** Cloth between four corners, to be seen from both sides. */
export function sheet(b: ModelBuilder, p: readonly [P, P, P, P], col: Color): void {
  const n = normal(p[0], p[1], p[2]);
  for (const s of [1, -1]) face(b, p, [n[0] * s, n[1] * s, n[2] * s], col);
}

/** A square beam from p to q, half as thick as `r` says. */
export function beam(b: ModelBuilder, p: P, q: P, r: number, col: Color): void {
  const w = [q[0] - p[0], q[1] - p[1], q[2] - p[2]] as const;
  const l = Math.hypot(...w) || 1;
  const flat = Math.hypot(w[0], w[2]);
  // Its two ways across: level, and square to that.
  const u: P = flat < 1e-6 ? [1, 0, 0] : [w[2] / flat, 0, -w[0] / flat];
  const v: P = [(w[1] * u[2]) / l, (w[2] * u[0] - w[0] * u[2]) / l, (-w[1] * u[0]) / l];
  const side = (c: P, i: number, j: number): P =>
    [0, 1, 2].map((k) => c[k]! + (u[k]! * i + v[k]! * j) * r) as P;
  for (const [i, j, m, n] of [
    [1, -1, 1, 1],
    [1, 1, -1, 1],
    [-1, 1, -1, -1],
    [-1, -1, 1, -1],
  ] as const)
    // prettier-ignore
    face(
      b,
      [side(p, i, j), side(q, i, j), side(q, m, n), side(p, m, n)],
      [0, 1, 2].map((k) => (u[k]! * (i + m) + v[k]! * (j + n)) / 2) as P,
      col,
    );
}

/** What stands about in a state, beside the hole. */
/** What makes a small hole look like the beginning of something. */
function begun(b: ModelBuilder, state: number): void {
  b.detail(IN_FAR, () => {
    // How far it is to go on, in chalk: whoever drew it was sure of it.
    const next = cellsOf(state + 1).slice(1);
    const [x0, x1] = [Math.min(...next.map((c) => c.x0)), Math.max(...next.map((c) => c.x1))];
    const [z0, z1] = [Math.min(...next.map((c) => c.z0)), Math.max(...next.map((c) => c.z1))];
    const free = (x: number, z: number) => [-0.5, 0.5].every((o) => floorAt(state, x + o, z) === null && floorAt(state, x, z + o) === null); // prettier-ignore
    for (let x = x0; x < x1; x += 1.3)
      for (const z of [z0, z1])
        if (free(x + 0.4, z)) b.ground(x, x + 0.8, z - 0.09, z + 0.09, RIM + 0.01, EARTH.string);
    for (let z = z0; z < z1; z += 1.3)
      for (const x of [x0, x1])
        if (free(x, z + 0.4)) b.ground(x - 0.09, x + 0.09, z, z + 0.8, RIM + 0.01, EARTH.string);
    for (const x of [x0, x1])
      for (const z of [z0, z1]) {
        block(b, x, 0, z, 0.09, 1.1, 0.09, EARTH.pole);
        b.box(x, x + 0.5, 0.75, 1.08, z - 0.02, z + 0.02, EARTH.red);
      }
    // Where everybody has walked to it from the road.
    const { x0: r0, x1: r1, z0: way } = cellsOf(state)[0]!;
    const mid = (r0 + r1) / 2;
    for (let z = -DIG.d / 2, k = 0; z < way; z += 2.4, k++) {
      const [w, off] = [0.75 + 0.2 * Math.sin(k * 2.1), 0.22 * Math.sin(k * 1.3)];
      b.ground(mid + off - w, mid + off + w, z, Math.min(way, z + 2.4), RIM - 0.02, EARTH.rim);
    }
    const first = state === 1;
    hut(b, first ? -7.6 : -3.6, first ? -4.2 : -13.6);
    cart(b, first ? 4.2 : 0.6, first ? -7.6 : -9.6);
  });
  // A sandwich, in the hand of whoever has come to look (`show.ts`).
  if (state === 1)
    b.detail(NEAR_ONLY, () => {
      b.box(7.42, 7.62, 1.06, 1.1, 12.2, 12.42, EARTH.string);
      b.box(7.42, 7.62, 1.1, 1.13, 12.18, 12.44, EARTH.green);
      b.box(7.42, 7.62, 1.13, 1.17, 12.2, 12.42, EARTH.string);
    });
}

/** The watchman's hut, in stripes, and his kettle on the fire before it. Nobody has seen the watchman. */
function hut(b: ModelBuilder, x: number, z: number): void {
  const [w, h, n] = [0.95, 2.1, 5];
  for (let k = 0; k < n; k++) {
    const [y0, y1] = [(k / n) * h, ((k + 1) / n) * h];
    b.box(x - w, x + w, y0, y1, z - w, z + w, k % 2 ? EARTH.tent : EARTH.stripe);
  }
  b.box(x - 0.5, x + 0.5, 0, 1.75, z - w - 0.03, z - w, EARTH.dark);
  const top: P = [x, h + 0.75, z];
  const at = (i: number): P => [x + [-1, 1, 1, -1][i % 4]! * (w + 0.18), h - 0.02, z + [-1, -1, 1, 1][i % 4]! * (w + 0.18)]; // prettier-ignore
  for (let i = 0; i < 4; i++) {
    const n: P = [[0, 0.8, -0.6], [0.6, 0.8, 0], [0, 0.8, 0.6], [-0.6, 0.8, 0]][i] as P; // prettier-ignore
    face(b, [at(i), at(i + 1), top, top], n, i % 2 ? EARTH.tent : EARTH.stripe);
  }
  b.frustum(x + 0.4, z - 2.1, 0.3, 0.22, 0, 0.42, EARTH.steel, 7, false);
  b.cylinder(x + 0.4, z - 2.1, 0.2, 0.42, 0.72, EARTH.bucket, 7);
}

/** A hand cart of planks for the way down, its shafts on the grass and a lantern on a stick. */
function cart(b: ModelBuilder, x: number, z: number): void {
  b.box(x - 1.4, x + 1.4, 0.72, 0.84, z - 0.7, z + 0.7, EARTH.red);
  for (const s of [-1, 1]) {
    b.box(x - 1.4, x + 1.4, 0.84, 1.08, z + s * 0.7 - 0.05, z + s * 0.7 + 0.05, EARTH.red);
    beam(b, [x - 1.4, 0.74, z + s * 0.5], [x - 2.9, 0.12, z + s * 0.42], 0.04, EARTH.pole);
    // Its wheels: eight flats, a hub.
    const [cx, cy, zo] = [x + 0.25, 0.55, z + s * 0.86];
    const at = (k: number): P => [cx + Math.cos((k * Math.PI) / 4) * 0.55, cy + Math.sin((k * Math.PI) / 4) * 0.55, zo]; // prettier-ignore
    for (let k = 0; k < 8; k++)
      for (const side of [-1, 1]) face(b, [[cx, cy, zo], at(k), at(k + 1), at(k + 1)], [0, 0, side], EARTH.dark); // prettier-ignore
    b.box(cx - 0.12, cx + 0.12, cy - 0.12, cy + 0.12, zo - 0.05, zo + 0.05, EARTH.yellow);
  }
  for (let k = 0; k < 4; k++)
    b.box(x - 1.7 + k * 0.12, x + 1.9 - k * 0.1, 0.86 + k * 0.1, 0.94 + k * 0.1, z - 0.5 + (k % 2) * 0.1, z + 0.36 + (k % 2) * 0.1, k % 2 ? EARTH.plank : EARTH.pole); // prettier-ignore
  block(b, x + 1.3, 0.84, z - 0.55, 0.05, 1.3, 0.05, EARTH.pole);
  b.box(x + 1.16, x + 1.44, 2, 2.34, z - 0.69, z - 0.41, EARTH.lamp);
  b.box(x + 1.12, x + 1.48, 2.34, 2.42, z - 0.73, z - 0.37, EARTH.dark);
}

function things(b: ModelBuilder, state: number, find?: FindId): void {
  const cells = cellsOf(state, find);
  const ramp = cells[0]!;
  const floor = cells[state > 2 ? 2 : 1]!;
  b.detail(NEAR_ONLY, () => {
    treads(b, ramp);
    odds(b, state, find);
  });
  if (state < 3) begun(b, state);
  const lamps = () => lampsOf(state, find).forEach(([x, z]) => light(b, x, z));
  if (state === 1) {
    heap(b, 13.5, 11, 3.4, 4, 1.5, 11);
    b.detail(IN_FAR, () => {
      spade(b, 13, 1.4, 10.8);
      barrow(b, 9.6, RIM, 5.4);
      bucket(b, 5.9, floor.y0, 15.6);
      bucket(b, 8, RIM, 16.6, false);
      b.box(-0.2, 7, RIM, RIM + 0.06, 6.6, 7.2, EARTH.plank);
      lamps();
    });
    return;
  }
  if (state === 2) {
    heap(b, 11, -7.5, 6.5, 4.4, 2.3, 12);
    heap(b, 19.4, 6, 2.6, 5.4, 1.6, 13);
    b.detail(IN_FAR, () => {
      spade(b, 9.4, 1.9, -7);
      barrow(b, 3.2, RIM, -4.2);
      bucket(b, 14, floor.y0, 15.8);
      lamps();
    });
  } else {
    const last = state > 3;
    const long = longPit(state, find);
    if (long) heap(b, last ? 11.6 : 10.4, last ? -11.4 : -9.6, last ? 9.4 : 8.8, last ? 6 : 5, 3.4, 15);
    else if (last) heap(b, 15.6, -16.9, 6.2, 2.4, 1.9, 14);
    else heap(b, 12.4, -14.2, 8.8, 4, 2.8, 15);
    tent(b, ...tentAt(state, find));
    if (long) (last ? cases : tomatoes)(b, state);
    b.detail(IN_FAR, () => {
      lamps();
      // A ladder against the back wall, for whoever forgot his sandwiches.
      const [lx, back] = [last ? -13 : -10, floor.z1];
      for (const u of [-0.24, 0.24])
        b.box(lx + u - 0.04, lx + u + 0.04, floor.y0, floor.y0 + 3.4, back - 0.16, back - 0.08, EARTH.yellow);
    });
    b.detail(NEAR_ONLY, () => {
      const [lx, back] = [last ? -13 : -10, floor.z1];
      for (const y of every(0.35, 3.2, 0.38))
        b.box(
          lx - 0.24,
          lx + 0.24,
          floor.y0 + y,
          floor.y0 + y + 0.05,
          back - 0.15,
          back - 0.09,
          EARTH.yellow,
        );
      if (long) barrow(b, last ? 1.6 : 0.6, RIM, last ? -6.4 : -4.8);
      else barrow(b, last ? 8.6 : 2, RIM, last ? -15.2 : -11.2);
      bucket(b, floor.x1 - 0.7, floor.y0, floor.z0 + 0.8);
      bucket(b, floor.x1 - 1.3, floor.y0, floor.z0 + 0.6, false);
      bucket(b, floor.x0 + 1, floor.y0, floor.z1 - 0.8);
    });
  }
  b.detail(NEAR_ONLY, () =>
    strings(
      b,
      { ...floor, x0: Math.max(floor.x0, -12) },
      state === 2 ? [-6, 2, 10] : every(-10, 14, 8),
      state === 2 ? [6, 10.6] : longPit(state, find) ? [5] : every(state === 3 ? -2 : -10, 10.6, 4),
    ),
  );
}

/** What those have brought who read of a greenhouse in the paper: tomatoes, in pots, to be put in it. */
function tomatoes(b: ModelBuilder): void {
  const [pot, leaf, ripe] = ['#b8623c', '#3f8f45', '#d8362a'].map((c) => new Color(c)) as [Color, Color, Color]; // prettier-ignore
  b.detail(IN_FAR, () => {
    for (const [k, [x, z]] of TOMATOES.entries()) {
      const h = 0.75 + 0.2 * ((k * 5) % 3);
      b.frustum(x, z, 0.17, 0.24, RIM, RIM + 0.38, pot, 7, false);
      b.frustum(x, z, 0.3, 0.16, RIM + 0.36, RIM + 0.36 + h, leaf, 6);
      b.detail(NEAR_ONLY, () => {
        block(b, x, RIM + 0.36, z, 0.035, h + 0.3, 0.035, EARTH.pole);
        for (let i = 0; i < 4; i++) {
          const a = i * 1.7 + k;
          block(b, x + Math.cos(a) * 0.27, RIM + 0.44 + i * 0.13, z + Math.sin(a) * 0.27, 0.12, 0.12, 0.12, ripe); // prettier-ignore
        }
      });
    }
  });
}
const TOMATOES: readonly (readonly [number, number])[] = [[-8.4, -2.2], [-7.7, -2.6], [-6.9, -2.2], [-3.9, -2.3], [-3.1, -2.6]]; // prettier-ignore

/** And what those have beside them who wait for the 8:14: a case each, or nearly; one of them has had time to sit down. */
function cases(b: ModelBuilder, state: number): void {
  const COLS = ['#a8623a', '#2f7fc1', '#e2452c', '#3f9a56', '#8a5bb5'].map((c) => new Color(c));
  b.detail(IN_FAR, () => {
    [0, 1, 3, 4, 6].forEach((k, i) => {
      const [x, z] = queuer(state, k);
      const h = 0.44 + 0.1 * (i % 3);
      block(b, x + 0.1, RIM, z - 0.55, 0.62, h, 0.24, COLS[i]!);
      b.detail(NEAR_ONLY, () => {
        block(b, x + 0.1, RIM + h, z - 0.55, 0.2, 0.06, 0.05, EARTH.dark);
        for (const u of [-0.18, 0.18])
          block(b, x + 0.1 + u, RIM, z - 0.55, 0.05, h + 0.01, 0.25, EARTH.yellow);
      });
    });
  });
}

/** Daylight down there: a bit darker with every metre, and no more than that (the builder's own is for walls' feet). */
const daylight = (y: number) => 1 - 0.07 * Math.min(4, -y);
const builders = (y: number) => 0.78 + 0.22 * Math.min(1, y / 3);

/** The pit of a state as it is drawn: 1 to 4, and 5 with the hall going up over it, of which `bones` are the bones. */
export function pitModel(state: number, bones: (b: ModelBuilder) => void, find?: FindId): ModelData {
  const b = new ModelBuilder();
  hole(b, cellsOf(state, find));
  things(b, state, find);
  if (state > PIT_STATES) {
    scaffold(b);
    bones(b);
  }
  const m = b.build();
  for (const v of [m, m.far!, m.sky!]) {
    for (let k = 0; k < v.pos.length; k += 3) {
      const y = v.pos[k + 1]!;
      if (y >= 0) continue;
      const f = daylight(y) / builders(y);
      for (let j = 0; j < 3; j++) v.col[k + j] = v.col[k + j]! * f;
    }
    // Its walls throw their shadow on the floor (a building's foot doesn't).
    for (let t = 0; t < v.shade!.length; t++)
      if (v.pos[t * 9 + 1]! < RIM + 0.01 && Math.abs(v.nrm[t * 9 + 1]!) < 0.5) v.shade![t] = 1;
  }
  return m;
}
