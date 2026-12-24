import { cos, hypot, sin } from '../../maths';
import type { Role } from '../../roles';
import { drawn, drum, hand, nearer, pipe, turnsFor } from '../drawing';
import {
  box,
  cap,
  cosSin,
  lathe,
  loft,
  ngon,
  normalOf,
  offset,
  prismX,
  prismZ,
  quad,
  rect,
  softRect,
  tri,
  wound,
  type P2,
  type Tris,
  type V3,
} from '../geometry';
import { count, pick, piece, size, yes, type Maker } from '../piece';
import { arc, ball, laid, leant, rod, spun } from './factories';

/**
 * The second go (docs/plans/new-buildings.md): the buildings their makers called the weakest, and the ten that
 * looked worst or most like another beside all the rest, each with a new idea of its own. Mostly one whole toy a
 * piece: a saucer house, a sardine-sided shop, a popcorn box, a traffic light forty storeys high. Every one says
 * itself what a plainer make of it looks like from afar (`drawn`).
 */

/** The colours a toy may wear. */
const SKINS = ['accent', 'awning', 'sign', 'metal', 'trim', 'wood', 'roof', 'wall', 'wall_alt'] as const;
/** What shines nine nights in ten: glass by a name the game takes for a shop's. */
const LAMP = 'shop_lantern';

// ---------------------------------------------------------------- faces

/** A four-cornered face seen from outside: foot left, foot right, top right, top left. */
type Face4 = readonly [V3, V3, V3, V3];

const mix = (a: V3, b: V3, k: number): V3 => [
  a[0] + (b[0] - a[0]) * k,
  a[1] + (b[1] - a[1]) * k,
  a[2] + (b[2] - a[2]) * k,
];

/** A point of a face, `u` of the way across it and `v` of the way up, `out` metres in front of it. */
function on(f: Face4, u: number, v: number, out: number): V3 {
  const t = [...f[0], ...f[1], ...mix(f[3], f[2], 0.5)];
  const n = normalOf(t, 0);
  const p = mix(mix(f[0], f[1], u), mix(f[3], f[2], u), v);
  return [p[0] + n[0] * out, p[1] + n[1] * out, p[2] + n[2] * out];
}

/** A flat card on a face, over a part of it. */
function card(t: Tris, f: Face4, u: P2, v: P2, out: number): void {
  quad(t, on(f, u[0], v[0], out), on(f, u[1], v[0], out), on(f, u[1], v[1], out), on(f, u[0], v[1], out));
}

/** The sides of a round (`n`-sided) shape between two heights, each as a face; the first ones face the back. */
function sides(n: number, r0: number, y0: number, r1: number, y1: number, twist = 0.5): Face4[] {
  const [low, high] = [ngon(n, r0, twist), ngon(n, r1, twist)];
  const up = (p: P2, y: number): V3 => [p[0], y, p[1]];
  return low.map((a, i): Face4 => {
    const k = (i + 1) % n;
    return [up(a, y0), up(low[k]!, y0), up(high[k]!, y1), up(high[i]!, y1)];
  });
}

/** Which way a face looks: (0, −1) is the road. */
const looking = (f: Face4): P2 => {
  const n = normalOf([...f[0], ...f[1], ...mix(f[3], f[2], 0.5)], 0);
  const l = hypot(n[0], n[2]) || 1;
  return [n[0] / l, n[2] / l];
};

/** How far in front of what it hangs on a frame's card lies, and the glass on it (m). */
const CARD = 0.05;
const GLASS = 0.1;

/** A window laid flat on a face: a pale card and its pane, drawn from near and far. */
function pane(
  m: Maker,
  f: Face4,
  u: P2,
  v: P2,
  o: { rim?: number; lit?: string; role?: Role; frame?: Role; out?: number; sky?: boolean } = {},
): void {
  const W = hypot(f[1][0] - f[0][0], f[1][2] - f[0][2]) || 1;
  const H = hypot(f[3][0] - f[0][0], f[3][1] - f[0][1], f[3][2] - f[0][2]) || 1;
  const rim = Math.min(o.rim ?? 0.14, (u[1] - u[0]) * W * 0.18, (v[1] - v[0]) * H * 0.18);
  const out = o.out ?? 0;
  const lay: typeof drawn = o.sky === false ? nearer : drawn;
  const make = () => {
    lay(m, 'window_card', o.frame ?? 'frame', (t) =>
      card(t, f, [u[0] - rim / W, u[1] + rim / W], [v[0] - rim / H, v[1] + rim / H], out + CARD),
    );
    lay(m, o.lit ?? 'window_glass', o.role ?? 'glass', (t) => card(t, f, u, v, out + GLASS));
  };
  if (o.lit) make();
  else m.in('window', make);
}

/** Rows and columns of windows over a part of a face; `some` leaves out those it says no to. */
function windows(
  m: Maker,
  f: Face4,
  [cols, rows]: P2,
  [u0, u1]: P2,
  [v0, v1]: P2,
  o: {
    w?: number;
    h?: number;
    rim?: number;
    lit?: string;
    role?: Role;
    some?: (c: number, r: number) => boolean;
  } = {},
): void {
  const [du, dv] = [(u1 - u0) / cols, (v1 - v0) / rows];
  const [w, h] = [(o.w ?? 0.62) * du, (o.h ?? 0.62) * dv];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      if (o.some && !o.some(c, r)) continue;
      const [u, v] = [u0 + (c + 0.5) * du, v0 + (r + 0.5) * dv];
      pane(m, f, [u - w / 2, u + w / 2], [v - h / 2, v + h / 2], o);
    }
}

/** The four upright faces of a box: front, left as seen from the road (+x), back, right. */
function boxSides(w: number, d: number, y0: number, y1: number, z = 0): [Face4, Face4, Face4, Face4] {
  const [x, a, b] = [w / 2, z - d / 2, z + d / 2];
  const f = (p: P2, q: P2): Face4 => [
    [p[0], y0, p[1]],
    [q[0], y0, q[1]],
    [q[0], y1, q[1]],
    [p[0], y1, p[1]],
  ];
  return [f([x, a], [-x, a]), f([x, b], [x, a]), f([-x, b], [x, b]), f([-x, a], [-x, b])];
}

/** Points of a flat shape (x right, y up) laid on a face about (u, v), `z` metres in front of it. */
function laidOn(f: Face4, u: number, v: number, line: readonly P2[], z: number): V3[] {
  const right: V3 = [f[1][0] - f[0][0], f[1][1] - f[0][1], f[1][2] - f[0][2]];
  const l = hypot(...right) || 1;
  const n = normalOf([...f[0], ...f[1], ...mix(f[3], f[2], 0.5)], 0);
  const r: V3 = [right[0] / l, right[1] / l, right[2] / l];
  // Up the face: square to the other two.
  const w: V3 = [n[1] * r[2] - n[2] * r[1], n[2] * r[0] - n[0] * r[2], n[0] * r[1] - n[1] * r[0]];
  const c = on(f, u, v, 0);
  return line.map(([x, y]) => [
    c[0] + r[0] * x + w[0] * y + n[0] * z,
    c[1] + r[1] * x + w[1] * y + n[1] * z,
    c[2] + r[2] * x + w[2] * y + n[2] * z,
  ]);
}

const facing = (f: Face4): V3 => normalOf([...f[0], ...f[1], ...mix(f[3], f[2], 0.5)], 0);

/** A flat shape as a solid standing on a face, its middle at (u, v): a star, a heart, an eye. */
function badge(t: Tris, f: Face4, u: number, v: number, line: readonly P2[], from: number, to: number): void {
  const n = facing(f);
  const ring = wound(line, true);
  const [low, high] = [laidOn(f, u, v, ring, from), laidOn(f, u, v, ring, to)];
  loft(t, [low, high]);
  cap(t, high, n);
  cap(t, low, [-n[0], -n[1], -n[2]]);
}

/** The same shape as paint: one flat face a finger's breadth in front of what it is on. */
const patch = (t: Tris, f: Face4, u: number, v: number, line: readonly P2[], out = CARD): void =>
  cap(t, laidOn(f, u, v, wound(line, true), out), facing(f));

/** A board standing on a part of a face, `out` metres thick. */
const board = (t: Tris, f: Face4, u: P2, v: P2, out: number): void => {
  const at = (z: number): V3[] => [on(f, u[0], v[0], z), on(f, u[1], v[0], z), on(f, u[1], v[1], z), on(f, u[0], v[1], z)]; // prettier-ignore
  loft(t, [at(0), at(out)]);
  cap(t, at(out), facing(f));
};

/** A disc of `n` flats, a star of `n` points, or a heart, about the middle. */
const disc = (n: number, r: number): P2[] => arc(r, 0.5 / n, 4 + 0.5 / n, n).slice(0, n);
const starLine = (n: number, r: number, inner = 0.45): P2[] =>
  Array.from({ length: n * 2 }, (_, i): P2 => {
    const [c, s] = cosSin(1 + (i * 2) / n);
    const q = i % 2 ? r * inner : r;
    return [c * q, s * q];
  });
const scaled = (line: readonly P2[], k: number): P2[] => line.map(([x, y]) => [x * k, y * k]);
const HEART: readonly P2[] = [
  [0, -1],
  [0.62, -0.38],
  [0.95, 0.12],
  [0.86, 0.56],
  [0.5, 0.74],
  [0, 0.4],
  [-0.5, 0.74],
  [-0.86, 0.56],
  [-0.95, 0.12],
  [-0.62, -0.38],
];

/** An outline [x, y] carried front to back past stations [z, how much of the sag it takes]. */
function sagged(t: Tris, line: readonly P2[], stations: readonly P2[], drop: (y: number) => number): void {
  const ring = wound(line, true);
  const rings = stations.map(([z, k]) => ring.map(([x, y]): V3 => [x, y - drop(y) * k, z]));
  loft(t, rings);
  cap(t, rings[0]!, [0, 0, -1]);
  cap(t, rings[rings.length - 1]!, [0, 0, 1]);
}

// ---------------------------------------------------------------- homes

/**
 * A storybook cottage, whole: one side of its roof sweeps nearly down to the grass over the front door, the other
 * stops at the wall, and the ridge has sagged in the middle.
 */
export const storybook = piece({
  id: 'again_storybook',
  name: 'Storybook cottage',
  shelf: 'walls',
  sits: 'ground',
  params: {
    w: size('Width', 6, 4, 12),
    d: size('Depth', 7, 3, 16),
    wall: size('Height of the wall', 2.75, 2, 5),
    ridge: size('Height of the ridge', 6, 4, 12),
    low: size('The long side comes down to', 0.9, 0.25, 2, 0.05),
    sag: size('Sag', 0.4, 0, 1, 0.05),
    skin: pick('Walls', ['wall', 'wall_alt', 'trim', 'accent'], 'wall'),
    edge: pick('Roof’s edge', ['trim', 'wood', 'accent', 'roof'], 'trim'),
  },
  build(o, m) {
    const x = o.w / 2;
    const [H, R, L] = [o.wall, Math.max(o.ridge, o.wall + 1.25), Math.min(o.low, o.wall - 1)];
    const up = R - H;
    // The underside of the roof, from the long side's foot (+x, left from the road) over the ridge.
    const under: P2[] = [
      [x + 0.35, L],
      [x * 0.82, L + (H - L) * 0.42],
      [x * 0.56, H + up * 0.04],
      [x * 0.27, H + up * 0.5],
      [0, R],
      [-x * 0.28, H + up * 0.52],
      [-x * 0.62, H + up * 0.16],
      [-x - 0.4, H - 0.3],
    ];
    const thick = 0.26;
    // Over it, in courses: each one's lower edge stands over the one below.
    const lift = offset(under, -thick, false);
    const over: P2[] = [];
    lift.forEach((p, i) => {
      if (i === 0 || i === lift.length - 1 || i === 4) over.push(i === 4 ? [p[0], p[1] + 0.12] : p);
      else if (i < 4) over.push([p[0] - 0.02, p[1] - 0.03], [p[0] + 0.02, p[1] + 0.13]);
      else over.push([p[0] - 0.02, p[1] + 0.13], [p[0] + 0.02, p[1] - 0.03]);
    });
    const drop = (y: number) => {
      const k = Math.min(1, Math.max(0, (y - L) / (R - L)));
      return o.sag * k * k;
    };
    const at = (z: number, bend: boolean): P2[] =>
      bend
        ? [
            [-z, 0],
            [0, 1],
            [z, 0],
          ]
        : [
            [-z, 0],
            [z, 0],
          ];
    const z = o.d / 2 + 0.4;
    const line: P2[] = [...over, ...[...under].reverse()];
    drawn(
      m,
      'roof',
      'roof',
      (t) => sagged(t, line, at(z, o.sag > 0), drop),
      undefined,
      (t) =>
        sagged(
          t,
          [...lift.filter((_, i) => i !== 2 && i !== 5), under[7]!, under[4]!, under[0]!],
          at(z, false),
          drop,
        ),
    );
    // Its cut ends, a paler board each.
    if (o.edge !== 'roof')
      m.stay(() => {
        const board = wound(
          [...offset(under, -thick * 0.94, false), ...offset(under, 0.1, false).reverse()],
          true,
        );
        for (const s of [-1, 1])
          m.part('barge_board', o.edge, (t) => {
            const at = (q: number) => board.map(([a, b]): V3 => [a, b, q]);
            const [out, back] = [at(s * (z + 0.12)), at(s * z)];
            loft(t, s < 0 ? [out, back] : [back, out]);
            cap(t, out, [0, 0, s]);
          });
      });
    const inner = under.slice(1, 7).map(([a, b]): P2 => [a, b + 0.06]);
    const foot = L + 0.32;
    m.part(o.skin === 'wall_alt' ? 'wall_alt' : 'wall', o.skin, (t) =>
      sagged(t, [[-x, 0], [x, 0], [x, foot], ...inner, [-x, H]], at(o.d / 2, o.sag > 0), drop),
    );
  },
});

/** A chimney that has leant about a bit over the years. */
export const crookedChimney = piece({
  id: 'again_crooked_chimney',
  name: 'Crooked chimney',
  shelf: 'roofs',
  sits: 'top',
  params: {
    w: size('Width', 0.9, 0.5, 2, 0.05),
    h: size('Height', 3, 1, 8),
    bend: size('Bend', 0.3, 0, 1, 0.05),
    skin: pick('Colour', ['accent', 'wall', 'wall_alt', 'trim'], 'accent'),
  },
  build(o, m) {
    const r = o.w / 2;
    const way: [number, number, number][] = [
      [0, 0, 1.15],
      [o.bend, o.h * 0.4, 0.95],
      [-o.bend * 0.4, o.h * 0.78, 0.85],
      [0.02, o.h, 0.85],
    ];
    const ring = (cx: number, y: number, k: number): V3[] =>
      rect(r * 2 * k, r * 2 * k).map(([a, b]) => [a + cx, y, b]);
    const solid = (t: Tris, rings: V3[][]) => {
      loft(t, rings);
      cap(t, rings[0]!, [0, -1, 0]);
      cap(t, rings[rings.length - 1]!, [0, 1, 0]);
    };
    drawn(
      m,
      'chimney',
      o.skin,
      (t) =>
        solid(
          t,
          way.map((p) => ring(...p)),
        ),
      undefined,
      (t) =>
        solid(
          t,
          [way[0]!, way[3]!].map((p) => ring(...p)),
        ),
    );
    m.part('chimney_cap', 'trim', (t) => solid(t, [ring(0, o.h, 1.25), ring(0, o.h + 0.28, 1.2)]));
    m.part('chimney_pot', o.skin, (t) =>
      drum(
        t,
        [
          [r * 0.42, o.h + 0.28],
          [r * 0.34, o.h + 0.85],
        ],
        4,
      ),
    );
  },
});

/** A toadstool to live in: a pale stem with its own windows and door, and a spotted cap. */
export const toadstool = piece({
  id: 'again_toadstool',
  name: 'Toadstool house',
  shelf: 'walls',
  sits: 'ground',
  params: {
    r: size('Radius of the stem', 2.25, 0.75, 4, 0.05),
    h: size('Height of the stem', 3, 1, 7),
    cap: size('Radius of the cap', 3.75, 1.25, 7),
    rise: size('Height of the cap', 3.25, 1, 7),
    skin: pick('Stem', ['wall', 'wall_alt', 'trim'], 'wall'),
    top: pick('Cap', ['awning', 'accent', 'roof', 'sign', 'metal'], 'awning'),
    windows: yes('Windows', true),
  },
  build(o, m) {
    const [r, h, R, k] = [o.r, o.h, Math.max(o.cap, o.r * 1.25), o.rise];
    const small = r < 1.25;
    const n = small ? 6 : 10;
    const stem: P2[] = [
      [r * 1.16, 0],
      [r * 1.02, h * 0.16],
      [r, h + 0.1],
    ];
    drawn(
      m,
      o.skin === 'wall_alt' ? 'wall_alt' : 'wall',
      o.skin,
      (t) => drum(t, stem, 8),
      undefined,
      (t) => drum(t, [stem[0]!, stem[2]!], small ? 4 : 5),
    );
    const over: P2[] = [
      [R, h + k * 0.1],
      [R * 0.92, h + k * 0.48],
      [R * 0.62, h + k * 0.82],
      [R * 0.24, h + k * 0.98],
    ];
    drawn(
      m,
      'toadstool_cap',
      o.top,
      (t) => lathe(t, [[R * 0.9, h - 0.02], ...over, [0, h + k]], n),
      undefined,
      (t) =>
        lathe(
          t,
          [
            [R * 0.8, h],
            [R, h + k * 0.12],
            [R * 0.7, h + k * 0.75],
            [0, h + k],
          ],
          small ? 4 : 7,
        ),
    );
    // The gills: a paler ring under the cap.
    m.part('toadstool_gills', 'trim', (t) =>
      drum(
        t,
        [
          [R * 0.93, h - 0.12],
          [R * 0.96, h],
        ],
        n,
      ),
    );
    // Spots, a big one and two small ones by turns, each lying on one flat of the cap.
    const rings = [0, 1, 2].map((i) => {
      const [a, b] = [over[i]!, over[i + 1]!];
      return sides(n, a[0], a[1], b[0], b[1]);
    });
    const spot = (f: Face4, s: number, v = 0.5) => {
      const tall = hypot(f[3][0] - f[0][0], f[3][1] - f[0][1], f[3][2] - f[0][2]);
      m.part('toadstool_spot', 'trim', (t) => patch(t, f, 0.5, v, disc(6, Math.min(s, tall * 0.42)), 0.06));
    };
    m.stay(() => {
      for (let i = 0; i < n; i += 2) spot(rings[0]![i]!, R * 0.17);
      for (let i = 1; i < n; i += 2) spot(rings[1]![i]!, R * 0.2, 0.45);
      if (!small) for (const i of [1, 6]) spot(rings[2]![i]!, R * 0.12);
    });
    if (!o.windows) return;
    for (const f of sides(8, stem[1]![0], stem[1]![1], stem[2]![0], stem[2]![1])) {
      const [nx, nz] = looking(f);
      // Not at the front and the back, where a door goes.
      if (Math.abs(nz) > 0.9 || (Math.abs(nx) < 0.8 && nz > 0)) continue;
      pane(m, f, [0.22, 0.78], [0.3, 0.72]);
    }
  },
});

/** A flying saucer that landed and stayed: a round house of windows on a stem and three legs. */
export const saucer = piece({
  id: 'again_saucer',
  name: 'Flying-saucer house',
  shelf: 'walls',
  sits: 'ground',
  params: {
    r: size('Radius', 3.75, 2, 12),
    legs: size('Height of its legs', 2.25, 1, 8),
    h: size('Height of the saucer', 3, 1.5, 9),
    skin: pick('Shell', SKINS, 'wall'),
    band: pick('Rim', SKINS, 'awning'),
  },
  build(o, m) {
    const [R, y, h] = [o.r, o.legs, o.h];
    const n = 12;
    const low: P2[] = [
      [R * 0.34, y],
      [R * 0.86, y + h * 0.26],
      [R, y + h * 0.36],
      [R, y + h * 0.44],
    ];
    const high: P2[] = [
      [R * 0.84, y + h * 0.44],
      [R * 0.78, y + h * 0.72],
      [R * 0.86, y + h * 0.76],
      [R * 0.62, y + h * 0.9],
      [R * 0.3, y + h * 0.98],
    ];
    drawn(
      m,
      'wall',
      o.skin,
      (t) => drum(t, [...low, ...high], n),
      undefined,
      (t) => drum(t, [low[0]!, [R, y + h * 0.42], [R * 0.55, y + h * 0.95]], 6),
    );
    const rim: P2[] = [
      [R * 0.95, y + h * 0.32],
      [R * 1.03, y + h * 0.36],
      [R * 1.03, y + h * 0.44],
      [R * 0.95, y + h * 0.445],
    ];
    drawn(m, 'saucer_rim', o.band, (t) => lathe(t, rim, n), undefined, null);
    // A dome of glass on top, lit like a lamp.
    drawn(
      m,
      LAMP,
      'shop_glass',
      (t) =>
        lathe(
          t,
          [
            [R * 0.28, y + h * 0.97],
            [R * 0.24, y + h * 1.12],
            [0, y + h * 1.2],
          ],
          8,
        ),
      undefined,
      null,
    );
    // Windows all the way round, and the stem with its door.
    for (const f of sides(n, high[0]![0], high[0]![1], high[1]![0], high[1]![1]))
      pane(m, f, [0.1, 0.9], [0.14, 0.9], { rim: 0.08 });
    const s = R * 0.3;
    drawn(
      m,
      'saucer_stem',
      'wall_alt',
      (t) =>
        drum(
          t,
          [
            [s, 0],
            [s * 0.9, y + 0.15],
          ],
          8,
        ),
      undefined,
      (t) => box(t, -s * 0.8, s * 0.8, 0, y + 0.1, -s * 0.8, s * 0.8, ['y-']),
    );
    for (const q of [0.5, 1.5, 2.5, 3.5]) {
      const [c, d] = cosSin(q);
      m.part('saucer_leg', o.band, (t) =>
        rod(t, [c * R * 0.86, 0, d * R * 0.86], [c * R * 0.62, y + h * 0.2, d * R * 0.62], 0.15),
      );
    }
  },
});

// ---------------------------------------------------------------- little shops

/** A waffle tub as big as a kiosk with a swirl of soft ice cream on it, sauce over the top and a flake in it. */
export const softServe = piece({
  id: 'again_soft_serve',
  name: 'Tub of soft ice cream',
  shelf: 'rooftop',
  sits: 'ground',
  params: {
    r: size('Radius of the tub', 2.75, 1, 6),
    h: size('Height of the tub', 3, 1, 7),
    swirl: size('Height of the ice cream', 4, 1.5, 9),
    skin: pick('Ice cream', SKINS, 'wall'),
    sauce: pick('Sauce', SKINS, 'awning'),
    tub: pick('Tub', SKINS, 'wood'),
    line: pick('Waffle lines', SKINS, 'accent'),
    windows: yes('Windows', true),
  },
  build(o, m) {
    const [r, h, k] = [o.r, o.h, o.swirl];
    const n = 8;
    const crossed = (f: Face4) => Math.abs(looking(f)[0]) > 0.3 && Math.abs(looking(f)[0]) < 0.9;
    const foot = r * 0.8;
    drawn(
      m,
      'tub',
      o.tub,
      (t) => {
        drum(
          t,
          [
            [foot, 0],
            [r, h],
            [r * 1.1, h],
            [r * 1.1, h + 0.35],
          ],
          n,
        );
      },
      undefined,
      (t) =>
        lathe(
          t,
          [
            [foot, 0],
            [r * 1.05, h + 0.35],
          ],
          6,
        ),
    );
    // The waffle: a slanting line each way over every other side, a window in the rest (the hatch goes in front).
    const round = sides(n, foot, 0, r, h);
    for (const f of round)
      if (o.windows && looking(f)[1] > -0.5 && !crossed(f))
        pane(m, f, [0.24, 0.76], [0.42, 0.8], {
          lit: 'shop_window',
          role: 'shop_glass',
          rim: 0.16,
          sky: false,
        });
    nearer(m, 'tub_line', o.line, (t) => {
      for (const f of round.filter((f) => !o.windows || crossed(f)))
        for (const [a, b] of [
          [0.07, 0.93],
          [0.93, 0.07],
        ] as const) {
          const e = a < b ? 0.05 : -0.05;
          const q = [on(f, a - e, 0.02, 0.04), on(f, a + e, 0.02, 0.04), on(f, b + e, 0.98, 0.04), on(f, b - e, 0.98, 0.04)] as const; // prettier-ignore
          if (a < b) quad(t, ...q);
          else quad(t, q[1], q[0], q[3], q[2]);
        }
    });
    // Three turns of the nozzle, each fatter in its middle than where it lies on the next.
    const y = h + 0.3;
    const turns: P2[] = [
      [r * 0.98, y],
      [r * 1.12, y + k * 0.11],
      [r * 0.86, y + k * 0.24],
      [r * 0.9, y + k * 0.34],
      [r * 0.62, y + k * 0.47],
      [r * 0.64, y + k * 0.56],
      [r * 0.36, y + k * 0.69],
      [r * 0.3, y + k * 0.79],
    ];
    drawn(
      m,
      'ice_cream',
      o.skin,
      (t) => lathe(t, [...turns, [0, y + k]], 10),
      undefined,
      (t) => lathe(t, [turns[0]!, [r * 0.92, y + k * 0.3], [0, y + k]], 6),
    );
    // Sauce over the top turn, running down in points.
    drawn(
      m,
      'ice_cream_sauce',
      o.sauce,
      (t) => {
        const top = ngon(10, 1);
        const ring = (q: number, up: number, run = 0): V3[] =>
          top.map(([a, b], i) => [a * q, up - (i % 2 ? run : 0), b * q]);
        const rings = [
          ring(r * 0.72, y + k * 0.5, k * 0.14),
          ring(r * 0.73, y + k * 0.55),
          ring(r * 0.44, y + k * 0.7),
          ring(r * 0.36, y + k * 0.8),
        ];
        loft(t, [...rings, [[0, y + k * 1.03, 0]]]);
        cap(t, rings[0]!, [0, -1, 0]);
      },
      undefined,
      (t) =>
        lathe(
          t,
          [
            [r * 0.72, y + k * 0.5],
            [0, y + k * 1.04],
          ],
          5,
        ),
    );
    nearer(m, 'ice_cream_flake', 'metal', (t) => {
      const one: Tris = [];
      box(one, -r * 0.1, r * 0.1, 0, k * 0.6, -r * 0.1, r * 0.1);
      const over: Tris = [];
      leant(over, one, 'z', 0.32);
      laid(t, over, 'y', [-r * 0.28, y + k * 0.52, -r * 0.1]);
    });
  },
});

/** A great fish lying on its side of ice along the front of a roof, its head to the left as you look at it. */
export const greatFish = piece({
  id: 'again_fish',
  name: 'Great fish',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    l: size('Length', 7.5, 2, 20),
    h: size('Height', 3.25, 1, 8),
    skin: pick('Back', SKINS, 'awning'),
    belly: pick('Belly', SKINS, 'trim'),
    fins: pick('Fins', SKINS, 'accent'),
  },
  build(o, m) {
    const L = o.l / 2;
    const H = o.h / 2;
    const y0 = H * 1.02;
    // Along it from the nose (+x): how far, how high and how thick (of half its height), and how far up its middle is.
    const cuts: [number, number, number, number][] = [
      [0.98, 0.3, 0.24, 0],
      [0.78, 0.66, 0.5, 0],
      [0.38, 1, 0.68, 0],
      [-0.1, 0.92, 0.6, 0.02],
      [-0.46, 0.5, 0.32, 0.12],
      [-0.66, 0.26, 0.15, 0.22],
    ];
    const n = 8;
    const ring = ([x, a, b, c]: (typeof cuts)[number], half: 1 | -1): V3[] =>
      Array.from({ length: n / 2 + 1 }, (_, i): V3 => {
        const [p, q] = cosSin((half < 0 ? 2 : 0) + (i * 4) / n);
        return [x * L, y0 + (c + q * a) * H, p * b * H];
      });
    const half = (t: Tris, which: 1 | -1, use: typeof cuts) => {
      const rings = use.map((c) => ring(c, which));
      for (let j = 0; j + 1 < rings.length; j++)
        for (let i = 0; i < n / 2; i++)
          quad(t, rings[j]![i]!, rings[j]![i + 1]!, rings[j + 1]![i + 1]!, rings[j + 1]![i]!);
      cap(t, rings[0]!, [1, 0, 0]);
      cap(t, rings[rings.length - 1]!, [-1, 0, 0]);
    };
    const few = [cuts[0]!, cuts[2]!, cuts[5]!];
    drawn(
      m,
      'fish_back',
      o.skin,
      (t) => half(t, 1, cuts),
      undefined,
      (t) => half(t, 1, few),
    );
    drawn(
      m,
      'fish_belly',
      o.belly,
      (t) => half(t, -1, cuts),
      undefined,
      (t) => half(t, -1, few),
    );
    // Its tail stands up, its back fin and the one on each side lie along it.
    const tail: P2[] = [
      [-0.58 * L, y0 + 0.22 * H],
      [-L, y0 + 1.15 * H],
      [-0.86 * L, y0 + 0.28 * H],
      [-L, y0 - 0.62 * H],
    ];
    drawn(
      m,
      'fish_tail',
      o.skin,
      (t) => prismZ(t, tail, -0.13 * H, 0.13 * H),
      undefined,
      (t) => prismZ(t, [tail[0]!, tail[1]!, tail[3]!], -0.13 * H, 0.13 * H),
    );
    m.part('fish_fin', o.fins, (t) =>
      prismZ(
        t,
        [
          [0.42 * L, y0 + 0.9 * H],
          [0.12 * L, y0 + 1.42 * H],
          [-0.3 * L, y0 + 1.12 * H],
          [-0.28 * L, y0 + 0.62 * H],
        ],
        -0.1 * H,
        0.1 * H,
      ),
    );
    for (const s of [-1, 1] as const) {
      const f: Face4 =
        s < 0
          ? [[L, y0 - H, -0.72 * H], [-L, y0 - H, -0.72 * H], [-L, y0 + H, -0.72 * H], [L, y0 + H, -0.72 * H]] // prettier-ignore
          : [
              [-L, y0 - H, 0.72 * H],
              [L, y0 - H, 0.72 * H],
              [L, y0 + H, 0.72 * H],
              [-L, y0 + H, 0.72 * H],
            ];
      const u = (x: number) => (s < 0 ? (1 - x) / 2 : (1 + x) / 2);
      const r = 0.2 * H;
      m.stay(() => {
        m.part('fish_eye', 'trim', (t) => badge(t, f, u(0.66), 0.62, disc(8, r), -0.36 * H, 0));
        m.part('fish_pupil', 'metal', (t) =>
          badge(t, f, u(0.66), 0.62, disc(6, r * 0.55), -0.1 * H, 0.05 * H),
        );
      });
      nearer(m, 'fish_fin', o.fins, (t) =>
        badge(
          t,
          f,
          u(0.12),
          0.42,
          [
            [s * 0.5 * H * -1, 0.16 * H],
            [s * 0.55 * H, 0.3 * H],
            [s * 0.7 * H, -0.42 * H],
          ],
          -0.12 * H,
          0.02 * H,
        ),
      );
    }
  },
});

/** A café in a cup: a tall round cup with its own door and windows, a handle, a saucer, and a heart in its milk. */
export const latteCup = piece({
  id: 'again_latte_cup',
  name: 'Café in a cup',
  shelf: 'walls',
  sits: 'ground',
  params: {
    r: size('Radius at the brim', 3, 1.25, 8, 0.05),
    h: size('Height', 5, 2, 12),
    skin: pick('Cup', SKINS, 'wall'),
    band: pick('Stripe', SKINS, 'awning'),
    coffee: pick('Coffee', SKINS, 'wood'),
    saucer: pick('Saucer', SKINS, 'trim'),
    steam: yes('Steam', true),
    full: yes('Full', true),
    doors: yes('Doors', true),
    rows: count('Rows of windows, if a home (0: a shop)', 0, 0, 3),
  },
  build(o, m) {
    const [R, h] = [o.r, o.h];
    const n = 12;
    // (A cup that is one of a pile is a plainer thing on the skyline.)
    const few = o.rows ? 6 : 8;
    const foot = R * 0.84;
    const y1 = Math.min(h * 0.12, 0.6);
    const y2 = h * 0.66;
    const mid = R * 0.95;
    const outside: P2[] = [
      [foot * 0.86, 0.25],
      [foot, y1],
      [mid, y2],
      [R, h],
    ];
    drawn(
      m,
      'cup',
      o.skin,
      (t) => {
        // (Open inside the brim, where the coffee is, and on its saucer.)
        lathe(t, o.full ? [...outside, [R * 0.9, h], [R * 0.88, h - 0.45]] : [...outside, [0, h]], n);
      },
      undefined,
      (t) =>
        lathe(
          t,
          o.full
            ? [
                [foot, 0],
                [R, h],
              ]
            : [
                [foot, 0],
                [R, h],
                [0, h],
              ],
          few,
        ),
    );
    const at = (y: number) => mid + ((R - mid) * (y - y2)) / (h - y2);
    const [a, b] = [h * 0.72, h * 0.86];
    drawn(
      m,
      'cup_stripe',
      o.band,
      (t) =>
        lathe(
          t,
          [
            [at(a) + 0.07, a],
            [at(b) + 0.07, b],
          ],
          n,
        ),
      undefined,
      (t) => {
        const far = (y: number) => foot + ((R - foot) * y) / h + 0.12;
        lathe(
          t,
          [
            [far(a), a],
            [far(b), b],
          ],
          few,
        );
      },
    );
    // The coffee, its heart, and a paler ring where the two meet.
    const top = (k: number, r: number, y: number) => (t: Tris) =>
      cap(
        t,
        ngon(k, r).map(([x, z]): V3 => [x, y, z]),
        [0, 1, 0],
      );
    if (o.full) drawn(m, 'cup_coffee', o.coffee, top(n, R * 0.88, h - 0.45), undefined, top(8, R, h));
    const milk = (k: number, y: number) => (t: Tris) =>
      cap(
        t,
        HEART.map(([x, z]): V3 => [x * k * R, y, (z + 0.05) * k * R]),
        [0, 1, 0],
      );
    if (o.full) m.stay(() => m.part('cup_milk', 'trim', milk(0.62, h - 0.38)));
    // Its handle, on the left.
    const outer = arc(1, 1.12, -1.12, 6).map(([x, y]): P2 => [
      R * 0.86 + x * R * 0.44,
      h * 0.52 + y * h * 0.33,
    ]);
    const inner = arc(1, 1.12, -1.12, 6).map(([x, y]): P2 => [
      R * 0.86 + x * R * 0.24,
      h * 0.52 + y * h * 0.2,
    ]);
    drawn(
      m,
      'cup_handle',
      o.skin,
      (t) => prismZ(t, [...outer, ...inner.reverse()], -R * 0.12, R * 0.12),
      undefined,
      (t) => box(t, R * 0.8, R * 1.28, h * 0.25, h * 0.8, -R * 0.1, R * 0.1, ['x-']),
    );
    drawn(
      m,
      'cup_saucer',
      o.saucer,
      (t) =>
        drum(
          t,
          [
            [R * 1.12, 0],
            [R * 1.28, 0.28],
          ],
          n,
        ),
      undefined,
      null,
    );
    // A door at the front and one behind, and a tall shop window on every side between.
    for (const f of sides(n, foot, y1, mid, y2)) {
      const [nx, nz] = looking(f);
      if (o.rows && (!o.doors || Math.abs(nz) < 0.95)) {
        // (The handle hides the middle of the left side.)
        if (nx < 0.95) windows(m, f, [1, o.rows], [0, 1], [0.06, 1], { w: 0.56, h: 0.6 });
        continue;
      }
      if (o.doors && (nz < -0.95 || nz > 0.95)) {
        const front = nz < 0;
        m.part('door_card', 'frame', (t) => card(t, f, [0.02, 0.98], [0, 0.94], CARD));
        m.part('door', 'door', (t) => card(t, f, [0.12, 0.88], [0, 0.86], GLASS));
        m.part('door_light', 'shop_glass', (t) =>
          card(t, f, [0.24, 0.76], front ? [0.12, 0.78] : [0.48, 0.78], GLASS + 0.03),
        );
        continue;
      }
      // (Not under the handle.)
      if (nx > 0.95) continue;
      pane(m, f, [0.1, 0.9], nz > 0.3 ? [0.4, 0.88] : [0.16, 0.92], {
        lit: 'shop_window',
        role: 'shop_glass',
        rim: 0.1,
      });
    }
    if (!o.steam) return;
    // Two wisps of steam, each a ribbon with an S in it.
    for (const s of [-1, 1])
      nearer(m, 'steam', 'trim', (t) => {
        const way: P2[] = [
          [0, 0],
          [0.16, 0.22],
          [-0.02, 0.42],
          [0.14, 0.62],
        ].map(([x, y]): P2 => [(s * 0.3 + x!) * R, h - 0.35 + (y! + (s > 0 ? 0.08 : 0)) * R]);
        const w = [0.09, 0.12, 0.1, 0.02].map((k) => k * R);
        prismZ(
          t,
          [
            ...way.map(([x, y], i): P2 => [x + w[i]!, y]),
            ...way.map(([x, y], i): P2 => [x - w[i]!, y]).reverse(),
          ],
          0.5 * R,
          0.6 * R,
        );
      });
  },
});

// ---------------------------------------------------------------- homes of flats

/** A flower pot as big as a house, with windows in it, and whatever grows on top. */
export const pot = piece({
  id: 'again_pot',
  name: 'Flower-pot flats',
  shelf: 'walls',
  sits: 'ground',
  params: {
    r: size('Radius at the brim', 7, 2, 14),
    h: size('Height', 10, 3, 40),
    taper: size('Narrows to', 0.75, 0.5, 1, 0.05),
    brim: size('Height of the brim', 2, 0.5, 6),
    rows: count('Rows of windows', 2, 0, 12),
    skin: pick('Pot', SKINS, 'wall'),
    rim: pick('Brim', SKINS, 'wall'),
    top: pick('On top', ['grass', 'paving', 'wood'], 'grass'),
  },
  build(o, m) {
    const n = 12;
    const [R, h] = [o.r, o.h];
    const brim = Math.min(o.brim, h * 0.5);
    const y = h - brim;
    const at = (v: number) => R * 0.9 * (o.taper + (1 - o.taper) * (v / y));
    drawn(
      m,
      o.skin === 'wall_alt' ? 'wall_alt' : 'wall',
      o.skin,
      (t) =>
        drum(
          t,
          [
            [at(0), 0],
            [at(y), y + 0.1],
          ],
          n,
        ),
      undefined,
      (t) =>
        lathe(
          t,
          [
            [at(0), 0],
            [at(y), y + 0.1],
          ],
          8,
        ),
    );
    drawn(
      m,
      'pot_brim',
      o.rim,
      (t) =>
        drum(
          t,
          [
            [R * 0.985, y],
            [R, h],
          ],
          n,
        ),
      undefined,
      (t) =>
        lathe(
          t,
          [
            [R, y],
            [R, h],
          ],
          8,
        ),
    );
    const lid = (k: number, r: number, up: number) => (t: Tris) =>
      cap(
        t,
        ngon(k, r).map(([x, z]): V3 => [x, up, z]),
        [0, 1, 0],
      );
    drawn(m, 'roof_garden', o.top as Role, lid(n, R * 0.92, h + 0.05), undefined, lid(8, R, h));
    if (o.rows)
      for (const f of sides(n, at(0), 0, at(y), y))
        // (Its front and its back have doors.)
        windows(m, f, [1, o.rows], [0, 1], [0.04, 1], {
          w: 0.5,
          h: Math.min(0.62, (1.9 * o.rows) / y),
          some: (_, r) => r > 0 || Math.abs(looking(f)[1]) < 0.95,
        });
  },
});

/** What makes a bird box of a house: a round hole with its ring, a perch, and somebody looking out. */
export const birdHole = piece({
  id: 'again_bird_hole',
  name: 'Bird-box hole',
  shelf: 'windows',
  sits: 'wall',
  params: {
    r: size('Radius', 2, 0.5, 5),
    ring: pick('Ring', SKINS, 'trim'),
    dark: pick('Hole', SKINS, 'metal'),
    bird: pick('Bird', SKINS, 'awning'),
    beak: pick('Beak', SKINS, 'sign'),
    perch: yes('Perch', true),
  },
  build(o, m) {
    const r = o.r;
    const y = r * 1.75;
    const wall: Face4 = [
      [r, y - r, 0],
      [-r, y - r, 0],
      [-r, y + r, 0],
      [r, y + r, 0],
    ];
    drawn(
      m,
      'hole_ring',
      o.ring,
      (t) => badge(t, wall, 0.5, 0.5, disc(12, r * 1.22), 0.02, r * 0.16),
      undefined,
      (t) => patch(t, wall, 0.5, 0.5, disc(8, r * 1.22), 0.08),
    );
    drawn(
      m,
      'hole',
      o.dark,
      (t) => patch(t, wall, 0.5, 0.5, disc(12, r), r * 0.16 + 0.05),
      undefined,
      (t) => patch(t, wall, 0.5, 0.5, disc(6, r), 0.16),
    );
    // The bird: a round head and shoulders in the bottom of the hole, eyes and a beak.
    const z = -r * 0.3;
    drawn(
      m,
      'bird',
      o.bird,
      (t) => ball(t, [0, y - r * 0.2, z], [r * 0.68, r * 0.72, r * 0.62], 8, 5),
      undefined,
      null,
    );
    m.part('bird_beak', o.beak, (t) => {
      const foot = rect(r * 0.4, r * 0.34).map(([a, b]): V3 => [a, y - r * 0.12 + b, z - r * 0.5]);
      loft(t, [foot, [[0, y - r * 0.2, z - r * 1.15]]]);
      cap(t, foot, [0, 0, 1]);
    });
    for (const s of [-1, 1])
      m.part('bird_eye', 'trim', (t) =>
        ball(t, [s * r * 0.3, y + r * 0.14, z - r * 0.46], [r * 0.16, r * 0.16, r * 0.12], 5, 3),
      );
    if (o.perch)
      m.part('perch', o.ring, (t) =>
        spun(
          t,
          'z',
          [
            [0, 0],
            [r * 0.13, 0],
            [r * 0.13, r * 1.1],
            [0, r * 1.1],
          ],
          6,
          [0, y - r * 1.62, -r * 1.1],
        ),
      );
  },
});

/** A birdcage over a roof garden: thin bars from its floor to a ring at the top, hoops round them, a swing in it. */
export const birdcage = piece({
  id: 'again_birdcage',
  name: 'Birdcage',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    r: size('Radius', 5, 1.5, 12),
    h: size('Height', 9, 3, 24),
    n: count('Bars', 10, 6, 16),
    skin: pick('Bars’ colour', SKINS, 'accent'),
    swing: yes('Bird on a swing', true),
    bird: pick('Bird', SKINS, 'awning'),
  },
  build(o, m) {
    const [R, h] = [o.r, o.h];
    const w = Math.max(0.1, R * 0.035);
    const line: P2[] = [
      [R, 0],
      [R, h * 0.5],
      [R * 0.86, h * 0.72],
      [R * 0.52, h * 0.88],
      [R * 0.08, h * 0.96],
    ];
    for (let i = 0; i < o.n; i++) {
      const [c, s] = cosSin(((i + 0.5) * 4) / o.n);
      drawn(
        m,
        'cage_bar',
        o.skin,
        (t) => {
          // Three-sided: a flat to the outside, an edge to the middle.
          const ring = ([r, y]: P2): V3[] =>
            [
              [r, w],
              [r, -w],
              [r - w * 1.7, 0],
            ].map(([a, b]) => [c * a! - s * b!, y, s * a! + c * b!]);
          const rings = line.map(ring);
          loft(t, rings);
          cap(t, rings[0]!, [0, -1, 0]);
          cap(t, rings[4]!, [0, 1, 0]);
        },
        undefined,
        i % 2
          ? null
          : (t) => {
              const at = ([r, y]: P2, b: number): V3 => [c * r - s * b, y, s * r + c * b];
              const far = [line[0]!, line[1]!, line[3]!, line[4]!];
              for (let j = 0; j < 3; j++) {
                const q = [at(far[j]!, -w), at(far[j]!, w), at(far[j + 1]!, w), at(far[j + 1]!, -w)] as const;
                quad(t, q[1], q[0], q[3], q[2]);
                quad(t, q[0], q[1], q[2], q[3]);
              }
            },
      );
    }
    for (const [r, y] of [line[0]!, line[1]!])
      nearer(m, 'cage_hoop', o.skin, (t) =>
        lathe(
          t,
          [
            [r - w * 1.8, y],
            [r + w * 1.4, y],
            [r + w * 1.2, y + w * 3],
            [r - w * 1.8, y],
          ],
          o.n,
        ),
      );
    m.part('cage_crown', o.skin, (t) => {
      drum(
        t,
        [
          [R * 0.13, h * 0.94],
          [R * 0.13, h * 0.975],
        ],
        6,
      );
      ball(t, [0, h * 0.975 + R * 0.12, 0], [R * 0.12, R * 0.12, R * 0.12], 6, 4);
    });
    if (!o.swing) return;
    const y = h * 0.46;
    m.part('swing', o.skin, (t) => {
      for (const s of [-1, 1]) rod(t, [s * R * 0.2, y, 0], [0, h * 0.94, 0], w * 0.6);
      box(t, -R * 0.24, R * 0.24, y - w, y + w * 0.4, -w, w);
    });
    nearer(m, 'bird', o.bird, (t) => {
      ball(t, [0, y + R * 0.15, 0], [R * 0.17, R * 0.15, R * 0.13], 6, 3);
      ball(t, [R * 0.12, y + R * 0.31, 0], [R * 0.095, R * 0.095, R * 0.095], 5, 3);
      prismZ(t, [[-R * 0.1, y + R * 0.2], [-R * 0.4, y + R * 0.02], [-R * 0.36, y - R * 0.08], [-R * 0.08, y + R * 0.08]], -R * 0.04, R * 0.04); // prettier-ignore
    });
    m.part('bird_beak', 'sign', (t) =>
      prismZ(
        t,
        [
          [R * 0.2, y + R * 0.35],
          [R * 0.2, y + R * 0.26],
          [R * 0.32, y + R * 0.29],
        ],
        -R * 0.03,
        R * 0.03,
      ),
    );
  },
});

// ---------------------------------------------------------------- towers

/** A letter of strokes, each a convex shape in a square from −1 to 1. */
const LETTERS: Record<string, readonly (readonly P2[])[]> = {
  A: [
    [
      [-0.85, -1],
      [-0.4, -1],
      [0.18, 1],
      [-0.2, 1],
    ],
    [
      [0.4, -1],
      [0.85, -1],
      [0.2, 1],
      [-0.18, 1],
    ],
    [
      [-0.42, -0.42],
      [0.42, -0.42],
      [0.3, -0.02],
      [-0.3, -0.02],
    ],
  ],
  B: [
    [
      [-0.75, -1],
      [-0.3, -1],
      [-0.3, 1],
      [-0.75, 1],
    ],
    [
      [-0.32, 0.62],
      [0.4, 0.62],
      [0.2, 1],
      [-0.32, 1],
    ],
    [
      [-0.32, -0.18],
      [0.35, -0.18],
      [0.35, 0.18],
      [-0.32, 0.18],
    ],
    [
      [-0.32, -1],
      [0.4, -1],
      [0.62, -0.62],
      [-0.32, -0.62],
    ],
    [
      [0.18, 0.16],
      [0.42, 0.1],
      [0.68, 0.42],
      [0.62, 0.8],
      [0.2, 1],
      [0.24, 0.6],
    ],
    [
      [0.4, -1],
      [0.78, -0.68],
      [0.78, -0.24],
      [0.42, 0.12],
      [0.2, -0.18],
      [0.34, -0.62],
    ],
  ],
  C: [
    [
      [-0.8, -0.45],
      [-0.35, -0.3],
      [-0.35, 0.3],
      [-0.8, 0.45],
    ],
    [
      [-0.8, 0.45],
      [-0.35, 0.3],
      [-0.05, 0.6],
      [-0.25, 1],
    ],
    [
      [-0.25, 1],
      [-0.05, 0.6],
      [0.35, 0.58],
      [0.45, 1],
    ],
    [
      [0.45, 1],
      [0.35, 0.58],
      [0.45, 0.42],
      [0.85, 0.55],
    ],
    [
      [-0.35, -0.3],
      [-0.8, -0.45],
      [-0.25, -1],
      [-0.05, -0.6],
    ],
    [
      [-0.05, -0.6],
      [-0.25, -1],
      [0.45, -1],
      [0.35, -0.58],
    ],
    [
      [0.35, -0.58],
      [0.45, -1],
      [0.85, -0.55],
      [0.45, -0.42],
    ],
  ],
  star: [starLine(5, 1.1, 0.5)],
  heart: [HEART.map(([x, y]): P2 => [x * 1.05, y * 1.05 + 0.1])],
  ball: [disc(12, 0.95)],
};

/** A child's wooden block, as big as four storeys: framed sides, a letter that shines at night, windows round it. */
export const letterBlock = piece({
  id: 'again_letter_block',
  name: 'Letter block',
  shelf: 'walls',
  sits: 'ground',
  params: {
    w: size('Width', 13, 3, 24),
    d: size('Depth', 13, 3, 24),
    h: size('Height', 14, 3, 24),
    twist: size('Turned', 0, -0.5, 0.5, 0.05),
    sign: pick('Letter', ['A', 'B', 'C', 'star', 'heart', 'ball', 'none'], 'A'),
    skin: pick('Colour', SKINS, 'wall'),
    edge: pick('Frame', SKINS, 'trim'),
    windows: yes('Windows', true),
  },
  build(o, m) {
    const { w, d, h } = o;
    const [c, s] = cosSin(o.twist * 0.5);
    const turned = (make: (t: Tris) => void) => (t: Tris) => {
      const one: Tris = [];
      make(one);
      for (let i = 0; i < one.length; i += 3)
        t.push(one[i]! * c - one[i + 2]! * s, one[i + 1]!, one[i]! * s + one[i + 2]! * c);
    };
    const turn = (f: Face4): Face4 =>
      f.map(([x, y, z]): V3 => [x * c - z * s, y, x * s + z * c]) as unknown as Face4;
    m.part(
      o.skin === 'wall_alt' ? 'wall_alt' : 'wall',
      o.skin,
      turned((t) => box(t, -w / 2, w / 2, 0, h, -d / 2, d / 2)),
    );
    for (const f of boxSides(w, d, 0, h).map(turn)) {
      const W = hypot(f[1][0] - f[0][0], f[1][2] - f[0][2]);
      const [a, b] = [Math.min(0.14, 0.95 / W), Math.min(0.14, 0.95 / h)];
      // The frame: four boards laid on the face.
      drawn(
        m,
        'block_frame',
        o.edge,
        (t) => {
          card(t, f, [0, 1], [0, b], 0.12);
          card(t, f, [0, 1], [1 - b, 1], 0.12);
          card(t, f, [0, a], [b, 1 - b], 0.12);
          card(t, f, [1 - a, 1], [b, 1 - b], 0.12);
        },
        undefined,
        (t) => {
          card(t, f, [0, 1], [0, b * 1.3], 0.15);
          card(t, f, [0, 1], [1 - b * 1.3, 1], 0.15);
        },
      );
      const k = Math.min(W, h) * 0.24;
      if (o.sign !== 'none')
        m.stay(() =>
          m.part(LAMP, 'shop_glass', (t) => {
            for (const line of LETTERS[o.sign]!) patch(t, f, 0.5, 0.5, scaled(line, k), 0.14);
          }),
        );
      if (!o.windows) continue;
      const cols = Math.max(4, Math.round(W / 2.9));
      const rows = Math.max(3, Math.round(h / 3.1));
      // None where the letter is.
      const free = (i: number, j: number) =>
        o.sign === 'none' ||
        Math.abs((i + 0.5) / cols - 0.5) * (1 - 2 * a) * W > k * 1.02 + 0.4 ||
        Math.abs((j + 0.5) / rows - 0.5) * (1 - 2 * b) * h > k * 1.12 + 0.4;
      windows(m, f, [cols, rows], [a, 1 - a], [b, 1 - b], { w: 0.56, h: 0.52, some: free });
    }
  },
});

/** One great leaf that stands up from the ground, leaning out and coming to a point. */
export const greatLeaf = piece({
  id: 'again_leaf',
  name: 'Great leaf',
  shelf: 'rooftop',
  sits: 'ground',
  params: {
    h: size('Height', 28, 2, 60),
    w: size('Width', 7, 0.5, 14),
    out: size('Leans out', 4, 0, 12),
    skin: pick('Colour', ['accent', 'hedge', 'awning', 'sign', 'roof', 'metal'], 'hedge'),
  },
  build(o, m) {
    const thick = Math.max(0.2, o.w * 0.06);
    const rows: P2[] = [
      [0, 0.34],
      [0.3, 0.5],
      [0.62, 0.42],
      [0.86, 0.22],
    ];
    // Three points across: its two edges and the fold down its middle, which lies further back.
    const at = (v: number, half: number, z: number): V3[] => {
      const lean = -o.out * v * v + z;
      return [
        [half * o.w, v * o.h, lean],
        [0, v * o.h, lean + half * o.w * 0.5],
        [-half * o.w, v * o.h, lean],
      ];
    };
    const blade = (use: P2[]) => (t: Tris) => {
      const [front, back] = [0, thick].map((z) => use.map(([v, k]) => at(v, k, z)));
      const tip: V3 = [0, o.h, -o.out];
      for (let j = 0; j < use.length; j++)
        for (const i of [0, 1]) {
          const [a, b, p, q] = [front![j]!, front![j + 1], back![j]!, back![j + 1]];
          if (b && q) {
            quad(t, a[i]!, a[i + 1]!, b[i + 1]!, b[i]!);
            quad(t, p[i + 1]!, p[i]!, q[i]!, q[i + 1]!);
          } else {
            tri(t, a[i]!, a[i + 1]!, tip);
            tri(t, p[i + 1]!, p[i]!, tip);
          }
        }
      for (let j = 0; j < use.length; j++) {
        const [a, b, p, q] = [front![j]!, front![j + 1], back![j]!, back![j + 1]];
        if (b && q) {
          quad(t, p[0]!, a[0]!, b[0]!, q[0]!);
          quad(t, a[2]!, p[2]!, q[2]!, b[2]!);
        } else {
          tri(t, p[0]!, a[0]!, tip);
          tri(t, a[2]!, p[2]!, tip);
        }
      }
      const [a, p] = [front![0]!, back![0]!];
      for (const i of [0, 1]) quad(t, a[i + 1]!, a[i]!, p[i]!, p[i + 1]!);
    };
    drawn(m, 'leaf', o.skin, blade(rows), undefined, blade([rows[0]!, rows[2]!]));
  },
});

/** The knight of a chess set, twenty storeys tall from its collar to its ears. */
const KNIGHT: readonly P2[] = [
  [0.3, 0],
  [0.4, 0.13],
  [0.37, 0.28],
  [0.2, 0.42],
  [0.34, 0.45],
  [0.55, 0.41],
  [0.63, 0.49],
  [0.58, 0.6],
  [0.36, 0.75],
  [0.27, 0.87],
  [0.24, 1],
  [0.08, 0.9],
  [-0.14, 0.84],
  [-0.3, 0.68],
  [-0.38, 0.45],
  [-0.38, 0.2],
  [-0.34, 0],
];
export const knight = piece({
  id: 'again_knight',
  name: 'Chess knight',
  shelf: 'rooftop',
  sits: 'ground',
  params: {
    h: size('Height', 28, 4, 60),
    thick: size('Thickness', 7, 1, 16),
    skin: pick('Colour', SKINS, 'wall'),
    mane: pick('Mane', SKINS, 'accent'),
    eye: pick('Eye', SKINS, 'metal'),
    rows: count('Rows of windows', 6, 0, 14),
  },
  build(o, m) {
    const { h } = o;
    const z = o.thick / 2;
    const line = KNIGHT.map(([x, y]): P2 => [x * h * 0.66, y * h]);
    const few = [0, 1, 3, 5, 6, 8, 10, 12, 14, 16].map((i) => line[i]!);
    drawn(m, o.skin === 'wall_alt' ? 'wall_alt' : 'wall', o.skin, (t) => prismZ(t, line, -z, z), undefined, (t) => prismZ(t, few, -z, z)); // prettier-ignore
    // The mane: a comb of steps down the back of the neck, narrower than it.
    const back = line.slice(11);
    const comb: P2[] = [];
    back.forEach(([x, y], i) => {
      comb.push([x - h * (i === back.length - 1 ? 0.02 : 0.075), y + h * 0.012]);
      const next = back[i + 1];
      if (next) comb.push([(x + next[0]) / 2 - h * 0.02, (y + next[1]) / 2 + h * 0.03]);
    });
    drawn(
      m,
      'mane',
      o.mane,
      (t) =>
        prismZ(t, [...back.map(([x, y]): P2 => [x + h * 0.06, y]).reverse(), ...comb], -z * 0.5, z * 0.5),
      undefined,
      (t) => prismZ(t, [back[5]!, back[0]!, [back[0]![0], back[0]![1] + h * 0.05], [back[2]![0] - h * 0.07, back[2]![1]], [back[5]![0] - h * 0.05, 0]], -z * 0.5, z * 0.5), // prettier-ignore
    );
    const [front, , behind] = boxSides(h * 1.056, o.thick, 0, h);
    for (const f of [front, behind]) {
      const across = (x: number) => (f === front ? 0.5 - x / 1.6 : 0.5 + x / 1.6);
      m.stay(() => {
        m.part('knight_eye', 'trim', (t) => patch(t, f, across(0.29), 0.68, disc(8, h * 0.042), 0.1));
        m.part('knight_pupil', o.eye, (t) => patch(t, f, across(0.3), 0.675, disc(6, h * 0.024), 0.2));
      });
      m.part('knight_nostril', o.eye, (t) => patch(t, f, across(0.55), 0.5, disc(6, h * 0.014), 0.1));
      m.part(
        'knight_mouth',
        o.eye,
        (t) =>
        patch(t, f, across(0.47),
          0.455, [[-0.05 * h, -0.006 * h], [0.05 * h, -0.006 * h], [0.05 * h, 0.006 * h], [-0.05 * h, 0.006 * h]], 0.1), // prettier-ignore
      );
      // Rows of rooms down the neck.
      for (let k = 0; k < o.rows; k++) {
        const y = 0.05 + (k * 0.6) / o.rows;
        const right = y < 0.3 ? 0.3 : y < 0.42 ? 0.16 : y < 0.5 ? 0.1 : 0.12;
        const n = y < 0.3 ? 4 : 3;
        const [a, b] = [across(right), across(-0.28)].sort((p, q) => p - q) as [number, number];
        windows(m, f, [n, 1], [a, b], [y, y + 0.6 / o.rows], { w: 0.56, h: 0.5 });
      }
    }
  },
});

// ---------------------------------------------------------------- offices and stores

/** An abacus as tall as the building behind it: rods across a frame, and beads for whoever does the sums. */
export const abacus = piece({
  id: 'again_abacus',
  name: 'Abacus',
  shelf: 'windows',
  sits: 'wall',
  params: {
    w: size('Width', 14, 4, 32),
    h: size('Height', 28, 4, 60),
    rows: count('Rods', 6, 2, 14),
    beads: count('Beads on a rod', 5, 2, 9),
    out: size('Stands out', 2.5, 0.75, 5),
    frame: pick('Frame', SKINS, 'wood'),
    one: pick('Beads', SKINS, 'awning'),
    two: pick('Every other rod', SKINS, 'accent'),
  },
  build(o, m) {
    const { w, h } = o;
    const x = w / 2;
    const post = Math.min(0.9, w * 0.07);
    const z = -o.out / 2;
    const deep = o.out * 0.5;
    drawn(m, 'abacus_frame', o.frame, (t) => {
      for (const s of [-1, 1])
        box(t, s < 0 ? -x : x - post, s < 0 ? -x + post : x, 0, h, z - deep * 0.6, 0, ['z+']);
      box(t, -x, x, h, h + post, z - deep * 0.75, 0, ['z+']);
      box(t, -x + post, x - post, 0, post, z - deep * 0.6, 0, ['z+', 'x+', 'x-']);
    });
    const pitch = (h - post) / o.rows;
    const inner = w - post * 2;
    const len = inner / (o.beads + 2.2);
    const r = Math.min(pitch * 0.4, o.out * 0.48);
    for (let k = 0; k < o.rows; k++) {
      const y = post + (k + 0.5) * pitch;
      nearer(m, 'abacus_rod', 'metal', (t) =>
        box(t, -x + post, x - post, y - 0.09, y + 0.09, z - 0.09, z + 0.09, ['x+', 'x-']),
      );
      // So many pushed over to the left, the rest to the right: another sum on every rod.
      const left = (k * 2 + 1) % (o.beads + 1);
      for (const [n, from] of [
        [left, -inner / 2],
        [o.beads - left, inner / 2 - (o.beads - left) * len],
      ] as const) {
        if (!n) continue;
        const line: P2[] = [[0, 0.04]];
        for (let i = 0; i < n; i++)
          line.push([r * 0.5, i * len + 0.04], [r, (i + 0.5) * len], [r * 0.5, (i + 1) * len - 0.04]);
        line.push([0, n * len - 0.04]);
        // (Beads that touch share one ring.)
        const lean = line.filter((p, i) => !(i % 3 === 0 && i > 0 && i < line.length - 2 && p[0] < r));
        drawn(
          m,
          'abacus_beads',
          k % 2 ? o.two : o.one,
          (t) => spun(t, 'x', lean, 8, [from, y, z]),
          undefined,
          (t) => box(t, from, from + n * len, y - r * 0.8, y + r * 0.8, z - r * 0.8, z + r * 0.8, ['z+']),
        );
      }
    }
  },
});

/** An old telephone with a dial, as big as an exchange: windows in its sides, a lamp in every hole of its dial. */
export const telephone = piece({
  id: 'again_telephone',
  name: 'Dial telephone',
  shelf: 'walls',
  sits: 'top',
  params: {
    w: size('Width', 13, 4, 24),
    d: size('Depth', 14, 4, 28),
    h: size('Height', 10, 3, 24),
    skin: pick('Colour', SKINS, 'awning'),
    dial: pick('Dial', SKINS, 'trim'),
    hand: pick('Receiver', SKINS, 'awning'),
    rows: count('Rows of windows', 3, 0, 6),
  },
  build(o, m) {
    const { w, d, h } = o;
    const [x, z] = [w / 2, d / 2];
    // Seen from the side, front to back: a low nose, the slope of the dial, a flat top, a straight back.
    const nose = h * 0.16;
    const flat = -z + d * 0.52;
    const side: P2[] = [
      [-z, 0],
      [-z, nose],
      [flat, h],
      [z, h],
      [z, 0],
    ];
    m.part('wall', o.skin, (t) => prismX(t, side, -x, x));
    const slope: Face4 = [
      [x, nose, -z],
      [-x, nose, -z],
      [-x, h, flat],
      [x, h, flat],
    ];
    const long = hypot(h - nose, flat + z);
    const r = Math.min(w * 0.36, long * 0.42);
    m.stay(() => {
      m.part('dial_plate', o.dial, (t) => badge(t, slope, 0.5, 0.5, disc(14, r), 0, r * 0.12));
      m.part('dial_middle', o.skin, (t) => patch(t, slope, 0.5, 0.5, disc(10, r * 0.4), r * 0.12 + 0.06));
    });
    m.part(LAMP, 'shop_glass', (t) => {
      for (let i = 0; i < 10; i++) {
        const [c, s] = cosSin(-0.65 + (i * 3.3) / 9);
        patch(
          t,
          slope,
          0.5 + (c * r * 0.7) / w,
          0.5 + (s * r * 0.7) / long,
          disc(6, r * 0.145),
          r * 0.12 + 0.06,
        );
      }
    });
    // Its cradle, and the receiver lying across it.
    const y = h;
    const cz = flat + d * 0.2;
    m.part('cradle', 'metal', (t) => {
      for (const s of [-1, 1])
        box(t, s * w * 0.24 - 0.35, s * w * 0.24 + 0.35, y - 0.05, y + h * 0.16, cz - d * 0.1, cz + d * 0.1, [
          'y-',
        ]);
    });
    const X = Math.min(w * 0.62, w / 2 + 1.25);
    const by = y + h * 0.12;
    const grip: P2[] = [
      [-X * 0.74, by + h * 0.05],
      [X * 0.74, by + h * 0.05],
      [X * 0.98, by - h * 0.02],
      [X, by + h * 0.18],
      [X * 0.7, by + h * 0.27],
      [-X * 0.7, by + h * 0.27],
      [-X, by + h * 0.18],
      [-X * 0.98, by - h * 0.02],
    ];
    drawn(m, 'receiver', o.hand, (t) => prismZ(t, grip, cz - d * 0.09, cz + d * 0.09));
    const cup = Math.min(d, w) * 0.17;
    for (const s of [-1, 1])
      drawn(
        m,
        'receiver_cup',
        o.hand,
        (t) =>
          drum(
            t,
            [
              [cup * 1.12, by - h * 0.16],
              [cup, by - h * 0.02],
              [cup * 0.7, by + h * 0.14],
            ],
            8,
            s * X * 0.86,
            cz,
          ),
        undefined,
        (t) =>
          box(t, s * X * 0.86 - cup, s * X * 0.86 + cup, by - h * 0.16, by + h * 0.12, cz - cup, cz + cup),
      );
    if (!o.rows) return;
    const [, left, back, right] = boxSides(w, d, 0, h);
    windows(m, back, [Math.max(2, Math.round(w / 3.2)), o.rows], [0.06, 0.94], [0.06, 0.92], {
      w: 0.5,
      h: 0.56,
    });
    const cols = Math.max(2, Math.round(d / 3.2));
    for (const f of [left, right])
      windows(m, f, [cols, o.rows], [0.04, 0.96], [0.06, 0.92], {
        w: 0.5,
        h: 0.56,
        some: (c, r) => {
          // Only where the side is wall right up to the window's front top corner.
          const back = f === left ? (c + 0.22) / cols : 1 - (c + 0.78) / cols;
          const front = d * (0.04 + 0.92 * (f === left ? 1 - (c + 0.78) / cols : (c + 0.22) / cols));
          const top = h * (0.06 + (0.86 * (r + 0.82)) / o.rows);
          return back >= 0 && top < nose + ((h - nose) * front) / (flat + z) - 0.3;
        },
      });
  },
});

/** A jukebox four storeys tall: a round-headed front with bands of light over it, records behind its glass. */
export const jukebox = piece({
  id: 'again_jukebox',
  name: 'Jukebox',
  shelf: 'walls',
  sits: 'ground',
  params: {
    w: size('Width', 13, 5, 24),
    h: size('Height', 15, 5, 32),
    d: size('Depth', 10, 2, 24),
    skin: pick('Case', SKINS, 'wall'),
    band: pick('Outer band', SKINS, 'accent'),
    second: pick('Inner band', SKINS, 'awning'),
    record: pick('Records', SKINS, 'metal'),
  },
  build(o, m) {
    const { w, h } = o;
    const x = w / 2;
    const z = o.d / 2;
    const cy = Math.max(h - x, h * 0.4);
    const ry = h - cy;
    // A round-headed outline, `k` of the way out from its middle, its foot at `y`.
    const head = (k: number, n = 10): P2[] =>
      arc(1, 0, 2, n).map(([c, s]) => [c * x * k, cy + s * (ry - x * (1 - k))]);
    const whole: P2[] = [[x, 0], ...head(1), [-x, 0]];
    drawn(
      m,
      o.skin === 'wall_alt' ? 'wall_alt' : 'wall',
      o.skin,
      (t) => prismZ(t, whole, -z, z),
      undefined,
      (t) => prismZ(t, [[x, 0], ...head(1, 6), [-x, 0]], -z, z),
    );
    // Bands of light round its head and down its sides, each a strip on the front.
    const strip =
      (from: number, to: number, y: number, out: number, n = 10) =>
      (t: Tris) => {
        const [a, b] = [head(from, n), head(to, n)].map((l) => [[l[0]![0], y] as P2, ...l, [l[l.length - 1]![0], y] as P2]) as [P2[], P2[]]; // prettier-ignore
        for (let i = 0; i + 1 < a.length; i++) {
          const q = (p: P2): V3 => [p[0], p[1], -z - out];
          quad(t, q(a[i]!), q(b[i]!), q(b[i + 1]!), q(a[i + 1]!));
        }
      };
    const foot = h * 0.3;
    m.stay(() => {
      m.part('juke_band', o.band, strip(1, 0.9, foot * 0.35, 0.12));
      m.part(LAMP, 'shop_glass', strip(0.88, 0.78, foot * 0.35, 0.12));
      m.part('juke_band', o.second, strip(0.76, 0.66, foot, 0.12));
    });
    // The glass, with records on their arms behind it.
    m.part('juke_glass', 'glass', (t) =>
      cap(
        t,
        [[x * 0.64, foot] as P2, ...head(0.64), [-x * 0.64, foot] as P2].map(([a, b]): V3 => [
          a,
          b,
          -z - 0.1,
        ]),
        [0, 0, -1],
      ),
    );
    const R = x * 0.36;
    const f: Face4 = [
      [x, 0, -z],
      [-x, 0, -z],
      [-x, h, -z],
      [x, h, -z],
    ];
    const v = (cy + ry * 0.1) / h;
    m.stay(() => {
      drawn(
        m,
        'record',
        o.record,
        (t) => badge(t, f, 0.5, v, disc(12, R), 0.12, 0.45),
        undefined,
        (t) => patch(t, f, 0.5, v, disc(8, R), 0.45),
      );
      drawn(
        m,
        'record_label',
        o.second,
        (t) => patch(t, f, 0.5, v, disc(8, R * 0.4), 0.52),
        undefined,
        (t) => patch(t, f, 0.5, v, disc(5, R * 0.42), 0.7),
      );
    });
    nearer(m, 'record_hole', 'trim', (t) => patch(t, f, 0.5, v, disc(5, R * 0.1), 0.6));
    // Its keys, a row of them under the glass.
    m.part('juke_keys', 'trim', (t) =>
      box(t, -x * 0.7, x * 0.7, foot * 0.96, foot * 1.16, -z - 0.6, -z, ['z+']),
    );
    nearer(m, 'juke_key', o.second, (t) => {
      for (let i = 0; i < 5; i++) {
        const a = (i - 2) * x * 0.26;
        quad(t, [a + x * 0.09, foot, -z - 0.66], [a - x * 0.09, foot, -z - 0.66], [a - x * 0.09, foot * 1.12, -z - 0.66], [a + x * 0.09, foot * 1.12, -z - 0.66]); // prettier-ignore
      }
    });
    const [, left, back, right] = boxSides(w, o.d, 0, cy);
    const rows = Math.max(1, Math.round(cy / 3.4));
    for (const g of [left, right])
      windows(m, g, [Math.max(1, Math.round(o.d / 3)), rows], [0.05, 0.95], [0.02, 1], { w: 0.5, h: 0.52 });
    windows(m, back, [Math.max(2, Math.round(w / 3.2)), rows], [0.05, 0.95], [0.02, 1], {
      w: 0.5,
      h: 0.52,
      some: (c, r) => r > 0 || c > 0,
    });
  },
});

/** A pirate's chest with its lid up: a shop in the chest, and the treasure heaped to its brim, a few gems alight. */
export const chest = piece({
  id: 'again_chest',
  name: 'Treasure chest',
  shelf: 'walls',
  sits: 'ground',
  params: {
    w: size('Width', 7, 2, 20),
    d: size('Depth', 5, 1.5, 14),
    h: size('Height', 3.5, 1, 10),
    skin: pick('Wood', SKINS, 'wood'),
    band: pick('Bands', SKINS, 'metal'),
    lining: pick('Lining', SKINS, 'awning'),
    gold: pick('Gold', SKINS, 'accent'),
    gem: pick('Gems', SKINS, 'sign'),
  },
  build(o, m) {
    const { w, d, h } = o;
    const [x, z] = [w / 2, d / 2];
    m.part('wall', o.skin, (t) => box(t, -x, x, 0, h, -z, z));
    // The lid: half a barrel standing on its hinge, a little past upright.
    const back = 0.14;
    const lid = arc(1, -1, 1, 6).map(([a, b]): P2 => [a * d * 0.34, d / 2 + (b * d) / 2]);
    const up = (y: number, q: number): P2 => [z - 0.25 + y * back + q, h + y];
    const line = lid.map(([a, b]): P2 => up(b, a));
    drawn(
      m,
      'chest_lid',
      o.skin,
      (t) => prismX(t, line, -x, x),
      undefined,
      (t) => prismX(t, [line[0]!, line[2]!, line[4]!, line[6]!], -x, x),
    );
    const [a, b] = [up(0.35, 0), up(d - 0.35, 0)];
    const inside: Face4 = [
      [x - 0.35, a[1], a[0]],
      [-x + 0.35, a[1], a[0]],
      [-x + 0.35, b[1], b[0]],
      [x - 0.35, b[1], b[0]],
    ];
    m.stay(() => m.part('chest_lining', o.lining, (t) => card(t, inside, [0, 1], [0, 1], 0.08)));
    // Two bands over everything, and a lock.
    const bw = Math.max(0.12, w * 0.045);
    for (const s of [-1, 1]) {
      const c = s * x * 0.72;
      nearer(m, 'chest_band', o.band, (t) => {
        box(t, c - bw, c + bw, 0, h + 0.05, -z - 0.09, z + 0.09);
        const over = line.map(([p, q], i): P2 => {
          const k = lid[i]!;
          return [p + k[0] * 0.05 + 0.02, q + (k[1] - d / 2) * 0.03];
        });
        prismX(t, over, c - bw, c + bw);
      });
    }
    m.part('chest_rim', o.band, (t) => {
      box(t, -x - 0.08, x + 0.08, h - 0.28, h + 0.02, -z - 0.08, -z + 0.2);
      for (const s of [-1, 1]) box(t, s < 0 ? -x - 0.08 : x - 0.2, s < 0 ? -x + 0.2 : x + 0.08, h - 0.28, h + 0.02, -z, z); // prettier-ignore
    });
    // The heap: gold, coins sliding off it, gems.
    drawn(
      m,
      'gold',
      o.gold,
      (t) => {
        ball(t, [0, h - 0.1, -z * 0.12], [x * 0.88, d * 0.24, z * 0.84], 10, 6);
        for (const [cx, cz, q] of [
          [0.5, -0.55, 0.3],
          [-0.35, -0.6, -0.25],
          [0.05, -0.7, 0.1],
        ] as const) {
          const one: Tris = [];
          drum(
            one,
            [
              [d * 0.09, 0],
              [d * 0.09, d * 0.03],
            ],
            8,
          );
          const over: Tris = [];
          leant(over, one, 'x', -0.4 + q * 0.4);
          laid(t, over, 'y', [cx * x, h + d * 0.11, cz * z]);
        }
      },
      undefined,
      (t) =>
        lathe(
          t,
          [
            [z * 0.8, h],
            [0, h + d * 0.24],
          ],
          6,
        ),
    );
    const gem = (cx: number, cy: number, cz: number, r: number) => (t: Tris) =>
      lathe(t, [[0, h + cy], [r, h + cy + r * 0.9], [r * 0.6, h + cy + r * 1.35], [0, h + cy + r * 1.35]], 6, cx * x, cz * z); // prettier-ignore
    m.part('gem', o.gem, gem(0.36, d * 0.1, -0.2, d * 0.11));
    m.part('gem', o.lining, gem(-0.55, d * 0.07, -0.3, d * 0.09));
    m.part(LAMP, 'shop_glass', gem(-0.08, d * 0.17, -0.15, d * 0.13));
  },
});

/** A typewriter: its keys in steps down the front, its roller across the top, and a letter half written. */
export const typewriter = piece({
  id: 'again_typewriter',
  name: 'Typewriter',
  shelf: 'walls',
  sits: 'top',
  params: {
    w: size('Width', 13, 4, 24),
    d: size('Depth', 17, 5, 32),
    h: size('Height', 9, 3, 24),
    paper: size('Height of the paper', 9, 1, 24),
    skin: pick('Colour', SKINS, 'awning'),
    deck: pick('Under the keys', SKINS, 'metal'),
    keys: pick('Keys', SKINS, 'trim'),
    rows: count('Rows of windows', 2, 0, 5),
  },
  build(o, m) {
    const { w, d, h } = o;
    const [x, z] = [w / 2, d / 2];
    const front = -z + d * 0.46;
    // The housing, with its shoulders cut, and the four steps in front of it.
    m.part('wall', o.skin, (t) =>
      prismX(
        t,
        [
          [front, 0],
          [front, h * 0.62],
          [front + d * 0.14, h],
          [z, h],
          [z, 0],
        ],
        -x,
        x,
      ),
    );
    const step = (front + z) / 4;
    const y = (k: number) => h * (0.14 + 0.13 * k);
    drawn(
      m,
      'key_deck',
      o.deck,
      (t) => {
        const line: P2[] = [[-z, 0]];
        for (let k = 0; k < 4; k++) line.push([-z + k * step, y(k)], [-z + (k + 1) * step, y(k)]);
        line.push([front, 0]);
        prismX(t, line, -x + w * 0.06, x - w * 0.06);
      },
      undefined,
      (t) =>
        prismX(
          t,
          [
            [-z, 0],
            [-z, y(0)],
            [front, y(3)],
            [front, 0],
          ],
          -x + w * 0.06,
          x - w * 0.06,
        ),
    );
    for (const s of [-1, 1])
      m.part(
        'wall',
        o.skin,
        (t) =>
        prismX(t, [[-z - 0.2, 0], [-z - 0.2, y(0) + h * 0.06], [front + 0.05, y(3) + h * 0.1], [front + 0.05, 0]], s < 0 ? -x : x - w * 0.06, s < 0 ? -x + w * 0.06 : x), // prettier-ignore
      );
    const r = Math.min(step * 0.4, w * 0.058);
    for (let k = 0; k < 4; k++) {
      const n = k ? 6 : 1;
      drawn(
        m,
        'keys',
        o.keys,
        (t) => {
          const c = -z + (k + 0.5) * step;
          if (!k)
            return box(t, -w * 0.26, w * 0.26, y(k) - 0.02, y(k) + r * 0.6, c - r * 0.75, c + r * 0.75, [
              'y-',
            ]);
          for (let i = 0; i < n; i++)
            drum(t, [[r, y(k) - 0.02], [r * 0.9, y(k) + r * 0.7]], 6, ((i - (n - 1) / 2 + (k % 2 ? 0.2 : -0.2)) * w * 0.8) / n, c); // prettier-ignore
        },
        undefined,
        k % 2
          ? (t) =>
              box(t, -w * 0.36, w * 0.36, y(k) - 0.02, y(k) + r * 0.7, -z + (k + 0.15) * step, -z + (k + 0.85) * step, ['y-']) // prettier-ignore
          : null,
      );
    }
    // The carriage: a roller with a knob at each end, and a sheet of paper that has come up out of it.
    const cz = front + d * 0.3;
    const R = h * 0.17;
    drawn(m, 'roller', o.deck, (t) =>
      spun(
        t,
        'x',
        [
          [0, -x * 1.04],
          [R, -x * 1.04],
          [R, x * 1.04],
          [0, x * 1.04],
        ],
        8,
        [0, h + R * 0.7, cz],
      ),
    );
    for (const s of [-1, 1])
      m.part(
        'roller_knob',
        o.keys,
        (t) =>
        spun(t, 'x', [[0, 0], [R * 0.8, 0], [R * 0.8, w * 0.05], [0, w * 0.05]], 8, [s < 0 ? -x * 1.04 - w * 0.05 : x * 1.04, h + R * 0.7, cz]), // prettier-ignore
      );
    const px = x * 0.68;
    const sheet: P2[] = [
      [cz + R * 0.5, h + R],
      [cz + R * 0.75, h + o.paper * 0.55],
      [cz + R * 1.5, h + o.paper],
    ];
    m.part('paper', 'trim', (t) => prismX(t, [...sheet, ...sheet.map(([a, b]): P2 => [a + 0.3, b]).reverse()], -px, px)); // prettier-ignore
    const [a, b] = [sheet[0]!, sheet[1]!];
    const [c, e] = [sheet[1]!, sheet[2]!];
    const face = (p: P2, q: P2): Face4 => [
      [px, p[1], p[0]],
      [-px, p[1], p[0]],
      [-px, q[1], q[0]],
      [px, q[1], q[0]],
    ];
    // Its lines: windows for whoever works behind them, the last one short.
    const [low, high] = [face(a, b), face(c, e)];
    windows(m, low, [5, 2], [0.06, 0.94], [0.3, 1], {
      w: 0.78,
      h: 0.3,
      rim: 0,
      some: (i, k) => k > 0 || i < 3,
    });
    windows(m, high, [5, 2], [0.06, 0.94], [0.04, 0.88], {
      w: 0.78,
      h: 0.3,
      rim: 0,
      some: (i, k) => k < 1 || i < 4,
    });
    if (!o.rows) return;
    const [, left, behind, right] = boxSides(w, d * 0.54, 0, h, front + d * 0.27);
    windows(m, behind, [Math.max(2, Math.round(w / 3.2)), o.rows], [0.05, 0.95], [0.05, 0.95], {
      w: 0.5,
      h: 0.54,
    });
    for (const f of [left, right])
      windows(m, f, [Math.max(1, Math.round((d * 0.54) / 3.2)), o.rows], [0.05, 0.95], [0.05, 0.95], {
        w: 0.5,
        h: 0.54,
        // (Its front top corner is cut.)
        some: (i, k) => k < o.rows - 1 || (f === left ? i < Math.round((d * 0.54) / 3.2) - 1 : i > 0),
      });
  },
});

/** A roundabout: horses on their poles under a striped tent of a roof, lamps along its edge. */
export const carousel = piece({
  id: 'again_carousel',
  name: 'Carousel',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    r: size('Radius', 8.5, 2, 14),
    h: size('Height under the roof', 7, 2, 14),
    rise: size('Height of the roof', 5, 1, 12),
    n: count('Horses', 7, 3, 12),
    one: pick('Roof', SKINS, 'awning'),
    two: pick('Every other stripe', SKINS, 'trim'),
    horse: pick('Horses', SKINS, 'trim'),
    saddle: pick('Saddles', SKINS, 'accent'),
  },
  build(o, m) {
    const { r, h } = o;
    const n = 12;
    const deck = Math.max(0.3, h * 0.08);
    // All of it goes round, the way the horses look.
    m.turn({ at: [0, 0, 0], axis: [0, 1, 0], by: 'power', rate: turnsFor(r, 1.8, 6) }, () => {
      drawn(m, 'carousel_deck', o.saddle, (t) => drum(t, [[r, 0], [r, deck]], n), undefined, (t) => lathe(t, [[r, 0], [r, deck], [0, deck]], 8)); // prettier-ignore
      drawn(m, 'carousel_drum', o.two, (t) => drum(t, [[r * 0.3, deck - 0.05], [r * 0.3, h + 0.1]], 8), undefined, (t) => box(t, -r * 0.26, r * 0.26, deck, h, -r * 0.26, r * 0.26, ['y-', 'y+'])); // prettier-ignore
      // The roof: twelve stripes, a deep edge with its points, a ball on top.
      const over: P2[] = [
        [r * 1.12, h + o.rise * 0.16],
        [r * 0.5, h + o.rise * 0.52],
        [0, h + o.rise],
      ];
      const gore = (parity: number, k: number, line: readonly P2[]) => (t: Tris) => {
        const at = ([q, y]: P2, i: number): V3 => {
          const [c, s] = cosSin(((i + 0.5) * 4) / k);
          return [c * q, y, s * q];
        };
        for (let i = parity; i < k; i += 2)
          for (let j = 0; j + 1 < line.length; j++) {
            const [a, b] = [line[j]!, line[j + 1]!];
            if (b[0]) quad(t, at(a, i + 1), at(a, i), at(b, i), at(b, i + 1));
            else tri(t, at(a, i + 1), at(a, i), at(b, i));
          }
      };
      const few = [over[0]!, over[2]!];
      drawn(m, 'carousel_roof', o.one, gore(0, n, over), undefined, gore(0, 8, few));
      drawn(m, 'carousel_roof', o.two, gore(1, n, over), undefined, gore(1, 8, few));
      drawn(
        m,
        'carousel_edge',
        o.saddle,
        (t) =>
          drum(
            t,
            [
              [r * 1.14, h],
              [r * 1.12, h + o.rise * 0.16],
            ],
            n,
          ),
        undefined,
        (t) =>
          lathe(
            t,
            [
              [r * 1.12, h],
              [r * 1.12, h + o.rise * 0.16],
            ],
            8,
          ),
      );
      m.part('carousel_ball', o.saddle, (t) =>
        ball(t, [0, h + o.rise + r * 0.05, 0], [r * 0.09, r * 0.09, r * 0.09], 6, 4),
      );
      m.part(LAMP, 'shop_glass', (t) => {
        for (const f of sides(n, r * 1.13, h, r * 1.12, h + o.rise * 0.16))
          patch(t, f, 0.5, 0.55, disc(6, Math.min(0.5, o.rise * 0.07)), 0.1);
      });
      // The horses, nose to tail, up and down by turns.
      const k = Math.min(h * 0.3, r * 0.3);
      const body: P2[] = [
        [-0.82, 0.3],
        [-0.72, -0.62],
        [-0.5, -0.62],
        [-0.42, -0.08],
        [0.26, -0.1],
        [0.46, -0.56],
        [0.66, -0.46],
        [0.52, 0.02],
        [0.62, 0.42],
        [1, 0.42],
        [1.04, 0.62],
        [0.72, 0.98],
        [0.5, 0.86],
        [0.3, 0.34],
      ];
      for (let i = 0; i < o.n; i++) {
        const turn = (i * 4) / o.n + 0.36;
        const [c, s] = cosSin(turn);
        const y = deck + h * (i % 2 ? 0.46 : 0.34);
        const place = (from: Tris) => (t: Tris) => {
          for (let j = 0; j < from.length; j += 3) {
            const [a, b, q] = [from[j]!, from[j + 1]!, from[j + 2]!];
            t.push(c * (r * 0.72 - q) - s * a, y + b, s * (r * 0.72 - q) + c * a);
          }
        };
        const one: Tris = [];
        prismZ(one, scaled(body, k), -k * 0.17, k * 0.17);
        const small: Tris = [];
        box(small, -k * 0.8, k * 0.8, -k * 0.4, k * 0.5, -k * 0.17, k * 0.17);
        drawn(m, 'horse', o.horse, place(one), undefined, i % 2 ? null : place(small));
        const seat: Tris = [];
        box(seat, -k * 0.3, k * 0.14, k * 0.1, k * 0.42, -k * 0.21, k * 0.21);
        nearer(m, 'saddle', i % 2 ? o.saddle : o.one, place(seat));
        nearer(m, 'horse_pole', o.saddle, (t) =>
          rod(
            t,
            [c * r * 0.72, deck - 0.05, s * r * 0.72],
            [c * r * 0.72, h + o.rise * 0.2, s * r * 0.72],
            0.1,
          ),
        );
      }
    });
  },
});

/** A box of popcorn: striped sides that lean out to a zigzag brim, and a heap that has burst out of the top. */
export const popcorn = piece({
  id: 'again_popcorn',
  name: 'Popcorn box',
  shelf: 'walls',
  sits: 'ground',
  params: {
    w: size('Width at the foot', 15, 3, 28),
    d: size('Depth at the foot', 13, 3, 28),
    h: size('Height', 17, 4, 40),
    lean: size('Leans out', 2, 0, 6),
    n: count('Stripes', 7, 3, 11),
    one: pick('Stripes', SKINS, 'awning'),
    two: pick('Between them', SKINS, 'trim'),
    corn: pick('Popcorn', SKINS, 'wall_alt'),
    rows: count('Rows of windows', 4, 0, 10),
  },
  build(o, m) {
    const { h } = o;
    const [low, high] = [rect(o.w, o.d), rect(o.w + 2 * o.lean, o.d + 2 * o.lean)];
    const n = o.n | 1;
    // Each side in stripes, each stripe a point higher in its middle.
    const all = low.map((a, i): Face4 => {
      const k = (i + 1) % 4;
      const up = (p: P2, y: number): V3 => [p[0], y, p[1]];
      return [up(a, 0), up(low[k]!, 0), up(high[k]!, h), up(high[i]!, h)];
    });
    const point = Math.min(h * 0.09, 1.6);
    for (const [parity, skin] of [
      [0, o.one],
      [1, o.two],
    ] as const)
      drawn(
        m,
        parity ? 'wall_alt' : 'wall',
        skin,
        (t) => {
          for (const f of all)
            for (let k = parity; k < n; k += 2) {
              const [a, b] = [k / n, (k + 1) / n];
              quad(t, on(f, a, 0, 0), on(f, b, 0, 0), on(f, b, 1, 0), on(f, a, 1, 0));
              const tip = mix(on(f, a, 1, 0), on(f, b, 1, 0), 0.5);
              const [p, q, top] = [on(f, a, 1, 0), on(f, b, 1, 0), [tip[0], tip[1] + point, tip[2]] as V3];
              tri(t, p, q, top);
              tri(t, q, p, top);
            }
        },
        undefined,
        (t) => {
          for (const f of all)
            for (let k = parity; k < n; k += 2)
              quad(
                t,
                on(f, k / n, 0, 0),
                on(f, (k + 1) / n, 0, 0),
                on(f, (k + 1) / n, 1, 0),
                on(f, k / n, 1, 0),
              );
        },
      );
    drawn(m, 'roof_deck', o.corn, (t) => cap(t, high.map(([a, b]): V3 => [a, h - 0.02, b]), [0, 1, 0])); // prettier-ignore
    if (o.rows)
      for (const f of all)
        windows(m, f, [n, o.rows], [0, 1], [0.24, 0.98], { w: 0.5, h: 0.5, some: (c) => c % 2 === 1 });
    // The heap: big lumps in rings, no two the same size, the last on top of all.
    const [X, Z] = [o.w / 2 + o.lean, o.d / 2 + o.lean];
    const lumps: [number, number, number, number][] = [
      [0.55, -0.52, 0, 0.36],
      [0, -0.6, 0.04, 0.4],
      [-0.56, -0.5, 0.02, 0.35],
      [-0.6, 0.06, 0.05, 0.4],
      [-0.5, 0.56, 0, 0.36],
      [0.05, 0.58, 0.05, 0.38],
      [0.58, 0.5, 0.02, 0.37],
      [0.6, 0, 0.06, 0.39],
      [0.26, -0.14, 0.34, 0.4],
      [-0.28, 0.1, 0.38, 0.42],
      [0.08, 0.3, 0.3, 0.36],
      [0, 0, 0.66, 0.34],
    ];
    const size = Math.min(X, Z);
    lumps.forEach(([a, b, y, r], i) =>
      drawn(
        m,
        'popcorn',
        i % 4 === 1 ? 'trim' : o.corn,
        (t) =>
          ball(
            t,
            [a * X, h + (y + r * 0.35) * size, b * Z],
            [r * size, r * size * 0.84, r * size * 0.92],
            6,
            4,
          ),
        undefined,
        i % 2 && i < 8 ? null : (t) => lathe(t, [[r * size * 1.1, h + y * size * 0.9], [0, h + (y + r * 1.1) * size]], 5, a * X, b * Z), // prettier-ignore
      ),
    );
  },
});

// ---------------------------------------------------------------- works and labs

/** A barn's roof with the field running on over it: flowers in stripes up one side and down the other. */
export const flowerRoof = piece({
  id: 'again_flower_roof',
  name: 'Flower-field roof',
  shelf: 'roofs',
  sits: 'top',
  params: {
    w: size('Width of the walls', 9, 2, 24),
    d: size('Depth of the walls', 5.25, 2, 16),
    rise: size('Rise', 2.5, 0.75, 8),
    n: count('Rows', 6, 2, 12),
    a: pick('First colour', SKINS, 'accent'),
    b: pick('Second colour', SKINS, 'metal'),
    c: pick('Third colour', SKINS, 'wood'),
    ends: pick('End walls', ['wall', 'wall_alt', 'trim', 'accent'], 'wall'),
  },
  build(o, m) {
    const z = o.d / 2;
    const eave = 0.45;
    const k = o.rise / z;
    const [x0, wide] = [-o.w / 2 - 0.3, (o.w + 0.6) / o.n];
    // Rows side by side from end to end, every other one standing a little higher.
    for (let i = 0; i < o.n; i++) {
      const up = i % 2 ? 0.22 : 0.4;
      const line: P2[] = [
        [-z - eave, -eave * k],
        [-z - eave, -eave * k + up],
        [0, o.rise + up],
        [z + eave, -eave * k + up],
        [z + eave, -eave * k],
        [0, o.rise],
      ];
      const [a, b] = [x0 + i * wide, x0 + (i + 1) * wide];
      drawn(
        m,
        'roof',
        [o.a, o.b, o.c][i % 3]!,
        (t) => prismX(t, line, a, b),
        undefined,
        (t) => {
          for (const s of [-1, 1]) {
            const [p, q] = [line[s < 0 ? 1 : 3]!, line[2]!];
            const [l, r] = s < 0 ? [b, a] : [a, b];
            quad(t, [l, p[1], p[0]], [r, p[1], p[0]], [r, q[1], q[0]], [l, q[1], q[0]]);
          }
        },
      );
    }
    m.part(
      'gable',
      o.ends,
      (t) =>
      prismX(t, [[-z, 0], [0, o.rise - 0.02], [z, 0]], -o.w / 2, o.w / 2), // prettier-ignore
    );
  },
});

/** A battery on its side for a factory hall: windows down both sides, four bars of charge alight over them. */
export const batteryHall = piece({
  id: 'again_battery_hall',
  name: 'Battery hall',
  shelf: 'industry',
  sits: 'ground',
  params: {
    r: size('Radius', 6.5, 2, 12),
    l: size('Length', 19, 5, 32),
    skin: pick('Can', SKINS, 'accent'),
    tip: pick('Copper end', SKINS, 'wood'),
    pole: pick('Poles', SKINS, 'metal'),
    windows: count('Windows along it', 6, 0, 12),
  },
  build(o, m) {
    const { r } = o;
    const z = o.l / 2;
    const cy = r * 0.454;
    // Round, but for a flat foot.
    const line = arc(r, -0.3, 2.3, 10, 0, cy);
    const few = [0, 2, 4, 6, 8, 10].map((i) => line[i]!);
    const split = -z + o.l * 0.3;
    for (const [skin, a, b] of [
      [o.tip, -z, split],
      [o.skin, split, z],
    ] as const)
      drawn(
        m,
        'wall',
        skin,
        (t) => prismZ(t, line, a, b),
        undefined,
        (t) => prismZ(t, few, a, b),
      );
    nearer(m, 'battery_ring', 'trim', (t) => {
      const [low, high] = [split - 0.2, split + 0.2].map((q) => arc(r + 0.08, -0.3, 2.3, 10, 0, cy).map(([a, b]): V3 => [a, b, q])); // prettier-ignore
      for (let i = 0; i < 10; i++) quad(t, low![i]!, low![i + 1]!, high![i + 1]!, high![i]!);
    });
    // The pole at the front, and a plus over it; a minus at the back.
    m.part('battery_pole', o.pole, (t) =>
      spun(
        t,
        'z',
        [
          [0, 0],
          [r * 0.34, 0],
          [r * 0.34, r * 0.22],
          [0, r * 0.22],
        ],
        10,
        [0, cy + r * 0.12, -z - r * 0.22],
      ),
    );
    const [front, , back] = boxSides(r * 2, o.l, 0, cy + r);
    const H = cy + r;
    const bar = (a: number, b: number): P2[] => [[-a, -b], [a, -b], [a, b], [-a, b]]; // prettier-ignore
    m.stay(() => {
      m.part(LAMP, 'shop_glass', (t) => {
        const v = (cy + r * 0.68) / H;
        patch(t, front, 0.5, v, bar(r * 0.2, r * 0.055), 0.12);
        patch(t, front, 0.5, v, bar(r * 0.055, r * 0.2), 0.14);
        patch(t, back, 0.5, (cy + r * 0.62) / H, bar(r * 0.24, r * 0.06), 0.12);
      });
    });
    // Down its sides: bars of charge high up, the last one not full yet, and windows below them.
    const long = z - split;
    for (const s of [0, 1]) {
      const seg = (i: number): Face4 => {
        const [a, b] = s ? [line[10 - i]!, line[9 - i]!] : [line[i]!, line[i + 1]!];
        const q = s ? [-1, 1] : [1, -1];
        const [p0, p1] = [q[0]! > 0 ? z : split, q[1]! > 0 ? z : split];
        return [[a[0], a[1], p0], [a[0], a[1], p1], [b[0], b[1], p1], [b[0], b[1], p0]]; // prettier-ignore
      };
      m.part(LAMP, 'shop_glass', (t) => {
        for (let i = 0; i < 4; i++) {
          const u = 0.1 + i * 0.21;
          card(t, seg(3), s ? [1 - u - 0.15, 1 - u] : [u, u + 0.15], [0.14, i === 3 ? 0.4 : 0.9], 0.1);
        }
      });
      if (!o.windows) continue;
      windows(m, seg(1), [o.windows, 1], [0.03, 0.97], [0, 1], { w: Math.min(0.62, (2.2 * o.windows) / long), h: 0.7 }); // prettier-ignore
    }
  },
});

/** A computer chip on its legs, walking height over the ground: gold legs down both sides, lines alight on its back. */
export const chipHouse = piece({
  id: 'again_chip',
  name: 'Chip on legs',
  shelf: 'industry',
  sits: 'ground',
  params: {
    w: size('Width', 10.5, 4, 24),
    d: size('Depth', 18, 4, 30),
    under: size('Stands over the ground', 3.5, 1, 10),
    h: size('Height of the chip', 4, 1, 12),
    n: count('Legs to a side', 5, 2, 10),
    skin: pick('Chip', SKINS, 'wall'),
    leg: pick('Legs', SKINS, 'metal'),
    middle: pick('Middle', SKINS, 'sign'),
  },
  build(o, m) {
    const { w, d, h, under: y } = o;
    const [x, z] = [w / 2, d / 2];
    m.part('wall', o.skin, (t) => box(t, -x, x, y, y + h, -z, z));
    const out = Math.min(2.25, w * 0.22);
    const pitch = d / o.n;
    const wide = Math.min(pitch * 0.28, 0.8);
    const k = 0.4;
    // A leg: out of the side, down, and a foot turned out.
    const leg: P2[] = [
      [x, y + h * 0.36],
      [x + out * 0.62, y + h * 0.36],
      [x + out * 0.62, 0],
      [x + out, 0],
      [x + out, k],
      [x + out * 0.62 + k, k * 1.6],
      [x + out * 0.62 + k, y + h * 0.36 + k],
      [x, y + h * 0.36 + k],
    ];
    for (let i = 0; i < o.n; i++) {
      const c = -z + (i + 0.5) * pitch;
      for (const s of [-1, 1])
        drawn(
          m,
          'chip_leg',
          o.leg,
          (t) =>
            prismZ(
              t,
              leg.map(([a, b]): P2 => [a * s, b]),
              c - wide,
              c + wide,
            ),
          undefined,
          (t) => box(t, s < 0 ? -x - out * 0.9 : x, s < 0 ? -x : x + out * 0.9, 0, y + h * 0.4, c - wide, c + wide, ['y-']), // prettier-ignore
        );
    }
    // Its back: the die in the middle, lines running out from it to the legs, a dot at the first one.
    const up = y + h;
    const lid = (a: number, b: number, c: number, e: number, q: number) => (t: Tris) =>
      quad(t, [b, up + q, c], [a, up + q, c], [a, up + q, e], [b, up + q, e]);
    m.stay(() => m.part('chip_die', o.middle, (t) => box(t, -w * 0.2, w * 0.2, up - 0.05, up + 0.5, -w * 0.2, w * 0.2))); // prettier-ignore
    m.part(LAMP, 'shop_glass', (t) => {
      lid(-w * 0.12, w * 0.12, -w * 0.12, w * 0.12, 0.56)(t);
      for (let i = 0; i < o.n; i++) {
        const c = -z + (i + 0.5) * pitch;
        const near = (c * w * 0.3) / d;
        for (const s of [-1, 1]) {
          const b = w * 0.32;
          lid(s < 0 ? -x : b, s < 0 ? -b : x, c - 0.16, c + 0.16, 0.07)(t);
          const [p, q] = [s * w * 0.2, s * (b + 0.16)];
          const run: [V3, V3, V3, V3] = [[p, up + 0.07, near - 0.16], [q, up + 0.07, c - 0.16], [q, up + 0.07, c + 0.16], [p, up + 0.07, near + 0.16]]; // prettier-ignore
          if (s < 0) quad(t, ...run);
          else quad(t, run[1], run[0], run[3], run[2]);
        }
      }
    });
    m.part(
      'chip_dot',
      o.leg,
      (t) =>
      cap(t, disc(8, Math.min(w, d) * 0.05).map(([a, b]): V3 => [x * 0.72 + a, up + 0.08, -z * 0.86 + b]), [0, 1, 0]), // prettier-ignore
    );
    const [front, left, back, right] = boxSides(w, d, y, y + h);
    for (const f of [front, back])
      windows(m, f, [Math.max(2, Math.round(w / 2.6)), 1], [0.06, 0.94], [0.1, 0.9], { w: 0.62, h: 0.56 });
    for (const f of [left, right]) windows(m, f, [o.n * 2, 1], [0, 1], [0.52, 0.98], { w: 0.5, h: 0.72 });
  },
});

/** A television from long ago: a wooden case on four legs, a rabbit-ear aerial, and a face on its screen. */
export const television = piece({
  id: 'again_television',
  name: 'Television',
  shelf: 'industry',
  sits: 'ground',
  params: {
    w: size('Width', 14, 4, 26),
    d: size('Depth', 11, 3, 26),
    h: size('Height', 10.5, 3, 24),
    legs: size('Height of its legs', 1.75, 0.25, 8),
    aerial: size('Height of the aerial', 6, 0, 16),
    skin: pick('Case', SKINS, 'wood'),
    front: pick('Front', SKINS, 'trim'),
    knob: pick('Knobs', SKINS, 'accent'),
    face: yes('A face on it', true),
    rows: count('Rows of windows', 2, 0, 5),
  },
  build(o, m) {
    const { w, d, h, legs: y } = o;
    const [x, z] = [w / 2, d / 2];
    const cut = Math.min(w, h) * 0.12;
    const line = softRect(w, h, cut, 2).map(([a, b]): P2 => [a, y + h / 2 + b]);
    drawn(
      m,
      'wall',
      o.skin,
      (t) => prismZ(t, line, -z, z),
      undefined,
      (t) => box(t, -x, x, y, y + h, -z, z),
    );
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ] as const)
      // prettier-ignore
      drawn(
        m,
        'tv_leg',
        o.skin,
        (t) => {
          const [p, q] = [a * x * 0.72, b * z * 0.7];
          const r = w * 0.035;
          const ring = (cx: number, up: number, cz: number, k: number): V3[] =>
            rect(r * 2 * k, r * 2 * k).map(([i, j]) => [cx + i, up, cz + j]);
          const rings = [ring(p + a * y * 0.25, 0, q + b * y * 0.2, 0.7), ring(p, y + 0.3, q, 1.2)];
          loft(t, rings);
          cap(t, rings[0]!, [0, -1, 0]);
          cap(t, rings[1]!, [0, 1, 0]);
        },
        undefined,
        null,
      );
    const [f, , back] = boxSides(w, d, y, y + h);
    // The front board, the screen in its bulging frame, and the knobs beside it.
    const u = 0.42;
    const [W, H] = [w * 0.33, h * 0.36];
    const soft = (a: number, b: number, k: number): P2[] => softRect(a * 2, b * 2, Math.min(a, b) * k, 2);
    m.stay(() => {
      m.part('tv_front', o.front, (t) => patch(t, f, 0.5, 0.5, soft(x - 0.5, h / 2 - 0.5, 0.18), 0.06));
      m.part('tv_frame', o.skin, (t) => badge(t, f, u, 0.52, soft(W + 0.45, H + 0.45, 0.4), 0, 0.5));
      m.part(LAMP, 'shop_glass', (t) => patch(t, f, u, 0.52, soft(W, H, 0.42), 0.56));
    });
    if (o.face)
      m.stay(() =>
        m.part('tv_face', 'metal', (t) => {
          const e = Math.min(W * 0.8, H);
          for (const s of [-1, 1])
            patch(t, f, u + (s * W * 0.36) / w, 0.52 + (H * 0.22) / h, disc(8, e * 0.13), 0.64);
          const smile = [...arc(e * 0.56, 2.25, 3.75, 6), ...arc(e * 0.4, 3.7, 2.3, 6)];
          patch(t, f, u, 0.52 + (H * 0.02) / h, smile, 0.64);
        }),
      );
    const side = 0.86;
    for (const [v, r] of [
      [0.78, 0.075],
      [0.6, 0.075],
    ] as const)
      nearer(m, 'tv_knob', o.knob, (t) => badge(t, f, side, v, disc(8, h * r), 0.05, 0.55));
    nearer(m, 'tv_grille', 'metal', (t) => {
      for (let i = 0; i < 4; i++) {
        const v = 0.2 + i * 0.07;
        card(t, f, [side - 0.055, side + 0.055], [v, v + 0.035], 0.12);
      }
    });
    if (o.aerial > 1) {
      const top = y + h;
      m.part('aerial', o.knob, (t) => ball(t, [0, top, 0], [w * 0.09, w * 0.06, w * 0.09], 8, 4));
      for (const s of [-1, 1]) {
        const tip: V3 = [s * o.aerial * 0.62, top + o.aerial, 0];
        m.part('aerial', 'metal', (t) => rod(t, [s * w * 0.03, top + w * 0.03, 0], tip, 0.14));
        m.part('aerial', o.knob, (t) => ball(t, tip, [w * 0.028, w * 0.028, w * 0.028], 6, 3));
      }
    }
    if (!o.rows) return;
    const cols = Math.max(2, Math.round(d / 3.2));
    for (const g of [boxSides(w, d, y, y + h)[1], boxSides(w, d, y, y + h)[3]])
      windows(m, g, [cols, o.rows], [0.06, 0.94], [0.16, 0.86], { w: 0.56, h: 0.5 });
    windows(m, back, [Math.max(2, Math.round(w / 3.4)), o.rows], [0.1, 0.9], [0.16, 0.9], {
      w: 0.5,
      h: 0.5,
      some: (_, r) => r > 0 || y > 2.5,
    });
  },
});

/** A pile of biscuits, chips of chocolate in every one, a bite out of the last. */
export const biscuits = piece({
  id: 'again_biscuits',
  name: 'Pile of biscuits',
  shelf: 'industry',
  sits: 'top',
  params: {
    r: size('Radius', 7, 1, 14),
    n: count('Biscuits', 4, 1, 8),
    thick: size('Thickness', 1.75, 0.25, 4),
    skin: pick('Biscuit', SKINS, 'wood'),
    chip: pick('Chips', SKINS, 'accent'),
    bite: yes('A bite out of the last', true),
  },
  build(o, m) {
    const { r, thick } = o;
    const away: P2[] = [
      [0, 0],
      [0.09, -0.06],
      [-0.08, 0.05],
      [0.05, 0.08],
    ];
    for (let k = 0; k < o.n; k++) {
      const last = k === o.n - 1;
      const [cx, cz] = away[k % 4]!.map((v) => v * r) as [number, number];
      const y = k * thick;
      const R = r * (1 - 0.035 * ((k * 3) % 4));
      const round = ngon(12, R, k * 0.3);
      // The bite: three teeth marks where the front left of its edge was.
      const bitten = last && o.bite;
      const ring = (q: number): P2[] => {
        const out = round.map(([a, b]): P2 => [a * q, b * q]);
        if (!bitten) return out;
        const from = out.reduce((best, [a, b], i) => (a - b > out[best]![0] - out[best]![1] ? i : best), 0);
        const [a, b, c] = [out[(from + 11) % 12]!, out[from]!, out[(from + 1) % 12]!];
        const inn = (p: P2, k: number): P2 => [p[0] * k, p[1] * k];
        const mid = (p: P2, q: P2): P2 => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
        out.splice(from, 1, inn(mid(a, b), 0.66), inn(b, 0.72), inn(mid(b, c), 0.62));
        // (The first corner of the ring may have been the one before it.)
        return out;
      };
      const at = (q: number, up: number): V3[] => ring(q).map(([a, b]) => [cx + a, up, cz + b]);
      drawn(
        m,
        'biscuit',
        o.skin,
        (t) => {
          const rings = [
            at(0.93, y),
            at(1, y + thick * 0.36),
            at(0.97, y + thick * 0.76),
            at(0.84, y + thick),
          ];
          loft(t, rings);
          cap(t, rings[0]!, [0, -1, 0]);
          cap(t, rings[3]!, [0, 1, 0]);
        },
        undefined,
        (t) => lathe(t, last ? [[R, y], [R * 0.95, y + thick], [0, y + thick]] : [[R, y], [R * 0.95, y + thick]], 8, cx, cz), // prettier-ignore
      );
      // Chips round its edge, and over the top of the last one.
      nearer(m, 'biscuit_chip', o.chip, (t) => {
        const f = sides(12, R, y + thick * 0.36, R * 0.97, y + thick * 0.76, k * 0.3).map((g) =>
          g.map(([a, b, c]): V3 => [a + cx, b, c + cz]),
        ) as unknown as Face4[];
        f.forEach((g, i) => {
          if ((i + k) % 2 || (bitten && looking(g)[0] - looking(g)[1] > 1.1)) return;
          patch(t, g, 0.3 + ((i * 5 + k) % 4) * 0.13, 0.4, disc(5, Math.min(thick * 0.17, R * 0.09)), 0.08);
        });
      });
      if (!last) continue;
      m.stay(() =>
        m.part('biscuit_chip', o.chip, (t) => {
          for (const [a, b, q] of [
            [0.1, 0.05, 1],
            [-0.45, -0.3, 0.8],
            [-0.5, 0.3, 1],
            [0, -0.5, 0.9],
            [0.05, 0.6, 0.8],
            [0.55, 0.3, 0.9],
          ] as const)
            lathe(t, [[0, y + thick - 0.05], [r * 0.1 * q, y + thick - 0.05], [r * 0.055 * q, y + thick + r * 0.05], [0, y + thick + r * 0.05]], 5, cx + a * R, cz + b * R); // prettier-ignore
        }),
      );
    }
  },
});

/** A tall glass of milk with a straw in it. */
export const milkGlass = piece({
  id: 'again_milk',
  name: 'Glass of milk',
  shelf: 'industry',
  sits: 'ground',
  params: {
    r: size('Radius', 2.5, 0.75, 7),
    h: size('Height', 9, 2, 24),
    milk: pick('Milk', SKINS, 'trim'),
    straw: pick('Straw', SKINS, 'awning'),
  },
  build(o, m) {
    const { r, h } = o;
    drawn(
      m,
      'milk',
      o.milk,
      (t) =>
        drum(
          t,
          [
            [r * 0.72, h * 0.06],
            [r * 0.93, h * 0.86],
          ],
          10,
        ),
      undefined,
      (t) =>
        lathe(
          t,
          [
            [r * 0.74, 0],
            [r * 0.95, h * 0.86],
            [0, h * 0.86],
          ],
          6,
        ),
    );
    // The glass: its foot, and the clear ring over the milk.
    m.part('glass_foot', 'shop_glass', (t) =>
      drum(
        t,
        [
          [r * 0.76, 0],
          [r * 0.76, h * 0.07],
        ],
        10,
      ),
    );
    m.part('glass_rim', 'shop_glass', (t) =>
      lathe(
        t,
        [
          [r * 0.95, h * 0.84],
          [r, h],
          [r * 0.9, h],
          [r * 0.86, h * 0.84],
          [r * 0.95, h * 0.84],
        ],
        10,
      ),
    );
    m.part('straw', o.straw, (t) => {
      const w = r * 0.1;
      rod(t, [-r * 0.2, h * 0.84, 0], [r * 0.55, h * 1.24, 0], w);
      rod(t, [r * 0.5, h * 1.22, 0], [r * 1.05, h * 1.3, 0], w);
    });
  },
});

/** A wristwatch standing on its strap: its face to the road, the strap going over the hall and down behind. */
export const watch = piece({
  id: 'again_watch',
  name: 'Standing watch',
  shelf: 'industry',
  sits: 'ground',
  params: {
    r: size('Radius of the watch', 4.5, 1.5, 9),
    w: size('Width of the strap', 6, 1, 14),
    d: size('Depth', 12, 4, 24),
    h: size('Height', 10, 3, 24),
    strap: pick('Strap', SKINS, 'accent'),
    stitch: pick('Its stripe', SKINS, 'trim'),
    rim: pick('Case', SKINS, 'metal'),
    hand: pick('Hands', SKINS, 'wall_alt'),
  },
  build(o, m) {
    const { r, w, d, h } = o;
    const x = w / 2;
    const loop = (n: number, by = 0): P2[] =>
      arc(1, -0.72, 2.72, n).map(([c, s]) => [c * (d / 2 + by), h * 0.45 + s * (h * 0.55 + by)] as P2).map(([a, b]) => [a, Math.max(b, 0)]); // prettier-ignore
    drawn(
      m,
      'wall',
      o.strap,
      (t) => prismX(t, loop(12), -x, x),
      undefined,
      (t) => prismX(t, loop(7), -x, x),
    );
    // A stripe along the strap, holes in it over the top, and its buckle behind.
    drawn(
      m,
      'strap_stripe',
      o.stitch,
      (t) => {
        const line = loop(12, 0.07);
        for (let i = 0; i + 1 < line.length; i++) {
          const [a, b] = [line[i]!, line[i + 1]!];
          for (const s of [-1, 1]) {
            const [p, q] = [s * x * 0.72 - w * 0.03, s * x * 0.72 + w * 0.03];
            quad(t, [p, a[1], a[0]], [q, a[1], a[0]], [q, b[1], b[0]], [p, b[1], b[0]]);
          }
        }
      },
      undefined,
      null,
    );
    nearer(m, 'strap_hole', o.hand, (t) => {
      const line = loop(12, 0.09);
      for (const i of [5, 6]) {
        const [a, b] = [line[i]!, line[i + 1]!];
        const f: Face4 = [[-x, a[1], a[0]], [x, a[1], a[0]], [x, b[1], b[0]], [-x, b[1], b[0]]]; // prettier-ignore
        patch(t, f, 0.5, 0.5, disc(6, w * 0.07), 0.02);
      }
    });
    // The watch itself, leaning back a little: case, crown, face, hours, hands at ten past ten.
    const cy = Math.max(r + 0.3, h * 0.5);
    const lean = 0.16;
    const f: Face4 = [
      [r, cy - r, -d / 2 - r * lean - 0.25],
      [-r, cy - r, -d / 2 - r * lean - 0.25],
      [-r, cy + r, -d / 2 + r * lean - 0.25],
      [r, cy + r, -d / 2 + r * lean - 0.25],
    ];
    drawn(m, 'watch_case', o.rim, (t) => badge(t, f, 0.5, 0.5, disc(14, r), -r * 0.36, r * 0.1), undefined, (t) => badge(t, f, 0.5, 0.5, disc(8, r), -r * 0.36, r * 0.1)); // prettier-ignore
    m.part(
      'watch_crown',
      o.rim,
      (t) =>
      badge(t, f, 0.5 - 0.52, 0.5, [[-r * 0.12, -r * 0.14], [r * 0.12, -r * 0.14], [r * 0.12, r * 0.14], [-r * 0.12, r * 0.14]], -r * 0.24, 0), // prettier-ignore
    );
    m.stay(() =>
      m.part(LAMP, 'shop_glass', (t) => patch(t, f, 0.5, 0.5, disc(14, r * 0.84), r * 0.1 + 0.06)),
    );
    m.part('watch_hours', o.hand, (t) => {
      for (let i = 0; i < 12; i++) {
        const [c, s] = cosSin(i / 3);
        const [a, b] = [r * (i % 3 ? 0.68 : 0.6), r * 0.77];
        const e = r * (i % 3 ? 0.025 : 0.045);
        patch(t, f, 0.5, 0.5, [[c * a - s * e, s * a + c * e], [c * a + s * e, s * a - c * e], [c * b + s * e, s * b - c * e], [c * b - s * e, s * b + c * e]], r * 0.1 + 0.13); // prettier-ignore
      }
    });
    m.stay(() => {
      for (const [which, q, long, e] of [
        ['hours', 1.64, 0.4, 0.06],
        ['minutes', 0.36, 0.62, 0.045],
      ] as const)
        hand(m, which, (1 - q) / 4, [0, cy, -d / 2 - 0.25], [0, lean, -1], () =>
          m.part('watch_hand', o.hand, (t) => {
            const [c, s] = cosSin(q);
            patch(t, f, 0.5, 0.5, [[-c * r * 0.1 - s * r * e, -s * r * 0.1 + c * r * e], [-c * r * 0.1 + s * r * e, -s * r * 0.1 - c * r * e], [c * r * long, s * r * long]], r * 0.1 + 0.16); // prettier-ignore
          }),
        );
    });
    // Rooms along the loop's two flat sides.
    const [, left, , right] = boxSides(w, d * 0.72, h * 0.14, h * 0.82, d * 0.04);
    for (const g of [left, right]) windows(m, g, [3, 2], [0, 1], [0, 1], { w: 0.56, h: 0.52 });
  },
});

/** The scrap-eater: a shed with a mouth, teeth along both jaws, two lamps for eyes, and a tongue to roll cars up. */
export const scrapEater = piece({
  id: 'again_scrap_eater',
  name: 'Scrap-eater',
  shelf: 'industry',
  sits: 'ground',
  params: {
    w: size('Width', 12, 4, 24),
    d: size('Depth', 13, 4, 26),
    h: size('Height', 9.5, 4, 22),
    skin: pick('Colour', SKINS, 'accent'),
    dark: pick('Inside its mouth', SKINS, 'roof'),
    tongue: pick('Tongue', SKINS, 'awning'),
    pupil: pick('Pupils', SKINS, 'roof'),
    rows: count('Rows of windows', 2, 0, 4),
  },
  build(o, m) {
    const { w, d, h } = o;
    const [x, z] = [w / 2, d / 2];
    const throat = -z + d * 0.36;
    const [low, high] = [h * 0.16, h * 0.56];
    m.part('wall', o.skin, (t) => {
      // From the side: a jaw, the back of the mouth, and the snout over it.
      const side: P2[] = [
        [z, 0],
        [z, h * 0.9],
        [z - d * 0.12, h],
        [-z + d * 0.2, h],
        [-z, h * 0.84],
        [-z, high],
        [throat, high],
        [throat, low],
        [-z - d * 0.04, low],
        [-z - d * 0.04, 0],
      ];
      prismX(t, side, -x, x);
    });
    // Cheeks shut the mouth's corners, inside is dark.
    for (const s of [-1, 1])
      m.part('wall', o.skin, (t) => {
        const [a, b] = s < 0 ? [-x, -x + w * 0.07] : [x - w * 0.07, x];
        prismX(t, [[throat, low], [-z + d * 0.16, low], [-z + d * 0.08, (low + high) / 2], [-z + d * 0.16, high], [throat, high]], a, b); // prettier-ignore
      });
    m.stay(() =>
      m.part(
        'mouth',
        o.dark,
        (t) =>
        quad(t, [x * 0.86, low, throat - 0.08], [-x * 0.86, low, throat - 0.08], [-x * 0.86, high, throat - 0.08], [x * 0.86, high, throat - 0.08]), // prettier-ignore
      ),
    );
    const n = Math.max(4, Math.round(w / 1.9));
    const tooth = (w * 0.96) / n;
    drawn(
      m,
      'teeth',
      'trim',
      (t) => {
        for (let i = 0; i < n; i++) {
          const c = -w * 0.48 + (i + 0.5) * tooth;
          prismZ(t, [[c - tooth * 0.46, high + 0.05], [c, high - h * 0.13], [c + tooth * 0.46, high + 0.05]], -z + 0.1, -z + 0.7); // prettier-ignore
          // (None below where the tongue lies.)
          if (Math.abs(c) < w * 0.24) continue;
          prismZ(
            t,
            [
              [c - tooth * 0.4, low - 0.05],
              [c + tooth * 0.4, low - 0.05],
              [c, low + h * 0.1],
            ],
            -z,
            -z + 0.6,
          );
        }
      },
      undefined,
      (t) => {
        for (let i = 0; i < 4; i++) {
          const c = -w * 0.48 + (i + 0.5) * w * 0.24;
          tri(
            t,
            [c + w * 0.11, high, -z - 0.05],
            [c - w * 0.11, high, -z - 0.05],
            [c, high - h * 0.14, -z - 0.05],
          );
        }
      },
    );
    m.part('tongue', o.tongue, (t) => {
      const e = w * 0.2;
      prismX(t, [[throat, low + 0.05], [throat, low + 0.45], [-z - d * 0.02, low + 0.45], [-z - d * 0.24, 0.35], [-z - d * 0.24, 0], [-z - d * 0.05, low * 0.6]], -e, e); // prettier-ignore
    });
    // Two lamps for eyes, their lids half down: it has seen a lot of cars.
    const r = Math.min(w * 0.13, h * 0.17);
    for (const s of [-1, 1]) {
      const c: V3 = [s * x * 0.5, h + r * 0.35, -z + d * 0.2];
      m.part('eye', o.skin, (t) =>
        ball(t, [c[0], c[1], c[2] + r * 0.25], [r * 1.22, r * 1.2, r * 1.15], 8, 4),
      );
      const f: Face4 = [
        [c[0] + r, c[1] - r, c[2] - r * 1.02],
        [c[0] - r, c[1] - r, c[2] - r * 1.02],
        [c[0] - r, c[1] + r, c[2] - r * 0.86],
        [c[0] + r, c[1] + r, c[2] - r * 0.86],
      ];
      m.stay(() => {
        m.part(LAMP, 'shop_glass', (t) => badge(t, f, 0.5, 0.42, disc(10, r * 0.8), -r * 0.5, 0.05));
        m.part('pupil', o.pupil, (t) => patch(t, f, 0.5 + s * 0.08, 0.36, disc(6, r * 0.32), 0.12));
      });
    }
    m.part('nostril', o.dark, (t) => {
      const f: Face4 = [[x, high, -z], [-x, high, -z], [-x, h * 0.84, -z], [x, h * 0.84, -z]]; // prettier-ignore
      for (const s of [-1, 1]) patch(t, f, 0.5 + s * 0.08, 0.62, disc(6, h * 0.035), 0.06);
    });
    if (!o.rows) return;
    const [, left, back, right] = boxSides(w, d * 0.6, 0, h * 0.9, z - d * 0.3);
    for (const f of [left, right])
      windows(m, f, [Math.max(2, Math.round((d * 0.6) / 3)), o.rows], [0.04, 0.96], [0.08, 0.98], {
        w: 0.56,
        h: 0.5,
      });
    windows(m, back, [Math.max(2, Math.round(w / 3)), o.rows], [0.04, 0.96], [0.08, 0.98], {
      w: 0.56,
      h: 0.5,
      some: (_, k) => k > 0,
    });
  },
});

/** The back half of a fish, tail up, gone head first into whatever it stands on. */
export const divingFish = piece({
  id: 'again_diving_fish',
  name: 'Diving fish',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    h: size('Height', 6, 1, 16),
    w: size('Width of the tail', 5, 1, 12),
    skin: pick('Fish', SKINS, 'accent'),
    tail: pick('Tail', SKINS, 'accent'),
    belly: pick('Belly', SKINS, 'trim'),
  },
  build(o, m) {
    const { h, w } = o;
    const k = 6;
    const rows: [number, number, number][] = [
      [0, w * 0.27, w * 0.2],
      [h * 0.32, w * 0.22, w * 0.16],
      [h * 0.62, w * 0.09, w * 0.065],
    ];
    // Its belly to the road, its back behind.
    const half = (from: number) => (t: Tris) => {
      const ring = ([y, a, b]: [number, number, number]) =>
        Array.from({ length: k / 2 + 1 }, (_, i): V3 => {
          const [c, s] = cosSin(from + (i * 4) / k);
          return [c * a, y, s * b];
        });
      const rings = rows.map(ring);
      for (let j = 0; j + 1 < rings.length; j++)
        for (let i = 0; i < k / 2; i++)
          quad(t, rings[j]![i + 1]!, rings[j]![i]!, rings[j + 1]![i]!, rings[j + 1]![i + 1]!);
      cap(t, rings[2]!, [0, 1, 0]);
      cap(t, rings[0]!, [0, -1, 0]);
    };
    m.part('fish_back', o.skin, half(0));
    nearer(m, 'fish_belly', o.belly, half(2));
    m.stay(() =>
      m.part('fish_tail', o.tail, (t) =>
        prismZ(
          t,
          [
            [-w * 0.07, h * 0.5],
            [w * 0.07, h * 0.5],
            [w * 0.5, h * 0.96],
            [w * 0.36, h],
            [0, h * 0.8],
            [-w * 0.36, h],
            [-w * 0.5, h * 0.96],
          ],
          -w * 0.045,
          w * 0.045,
        ),
      ),
    );
  },
});

/** The front of an envelope laid on a sloping roof: a stamp in the corner, its postmark, three lines of address. */
export const address = piece({
  id: 'again_address',
  name: 'Address and stamp',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    w: size('Width of the roof', 21, 4, 32),
    d: size('Depth of the roof', 17.5, 4, 32),
    rise: size('Rise of the roof', 3.5, 0, 12),
    ink: pick('Ink', SKINS, 'wall_alt'),
    stamp: pick('Stamp', SKINS, 'accent'),
    head: pick('On the stamp', SKINS, 'sign'),
  },
  build(o, m) {
    const [x, z] = [o.w / 2, o.d / 2];
    // The slope over the front wall: a triangle up to the middle of the roof.
    const f: Face4 = [
      [x, 0, -z],
      [-x, 0, -z],
      [-x, o.rise, 0],
      [x, o.rise, 0],
    ];
    const long = hypot(o.rise, z);
    const out = 0.12;
    const at = (u: number, v: number): P2 => [u, v];
    // Its lines, each shorter than the one below, as the slope is.
    m.stay(() =>
      m.part('address', o.ink, (t) => {
        for (const [a, b, v] of [
          [0.37, 0.66, 0.24],
          [0.37, 0.6, 0.4],
          [0.42, 0.56, 0.56],
        ] as const)
          card(t, f, at(a, b), at(v, v + 0.06), out);
      }),
    );
    const s = Math.min(long * 0.15, x * 0.14);
    const [u, v] = [0.77, 0.24];
    const square = (k: number): P2[] => [[-k * 0.84, -k], [k * 0.84, -k], [k * 0.84, k], [-k * 0.84, k]]; // prettier-ignore
    m.stay(() => {
      m.part('stamp', 'trim', (t) => patch(t, f, u, v, square(s * 1.15), out));
      m.part('stamp', o.stamp, (t) => patch(t, f, u, v, square(s * 0.95), out + 0.06));
    });
    m.part('stamp', o.head, (t) => patch(t, f, u, v, starLine(5, s * 0.6), out + 0.12));
    nearer(m, 'postmark', o.ink, (t) => {
      for (let i = 0; i < 3; i++) card(t, f, [0.24, 0.34], [0.16 + i * 0.08, 0.185 + i * 0.08], out);
    });
  },
  // The slope it lies on.
  host: (o) => {
    const t: Tris = [];
    const [w, d, rise] = [o.w as number, o.d as number, o.rise as number];
    prismX(t, [[-d / 2, -1], [-d / 2, 0.2], [0, rise + 0.2], [d / 2, 0.2], [d / 2, -1]], -w / 2, w / 2); // prettier-ignore
    return t;
  },
});

/** A rainbow: six bands of colour in one great arch. */
export const rainbow = piece({
  id: 'again_rainbow',
  name: 'Rainbow',
  shelf: 'rooftop',
  sits: 'ground',
  params: {
    w: size('Width', 22, 4, 32),
    h: size('Height', 15, 3, 40),
    band: size('Width of a band', 0.75, 0.15, 3, 0.05),
    thick: size('Thickness', 1.5, 0.25, 6),
    a: pick('Outside', SKINS, 'accent'),
    b: pick('Second', SKINS, 'wood'),
    c: pick('Third', SKINS, 'roof'),
    d: pick('Fourth', SKINS, 'awning'),
    e: pick('Fifth', SKINS, 'sign'),
    f: pick('Inside', SKINS, 'wall_alt'),
  },
  build(o, m) {
    const z = o.thick / 2;
    const band = Math.min(o.band, o.w * 0.06, o.h * 0.1);
    const line = (k: number, n: number) => arc(1, 0, 2, n).map(([c, s]): P2 => [c * (o.w / 2 - k * band), s * (o.h - k * band)]); // prettier-ignore
    const colours = [o.a, o.b, o.c, o.d, o.e, o.f];
    colours.forEach((skin, k) => {
      const make = (n: number) => (t: Tris) => {
        const [out, inn] = [line(k, n), line(k + 1, n)];
        for (let i = 0; i < n; i++) {
          const [p, q, r, s] = [out[i]!, out[i + 1]!, inn[i + 1]!, inn[i]!];
          const at = (v: P2, side: number): V3 => [v[0], v[1], side * z];
          quad(t, at(p, 1), at(q, 1), at(r, 1), at(s, 1));
          quad(t, at(q, -1), at(p, -1), at(s, -1), at(r, -1));
          if (k === 0 || k === 5) quad(t, at(p, -1), at(q, -1), at(q, 1), at(p, 1));
          if (k === 5) quad(t, at(r, -1), at(s, -1), at(s, 1), at(r, 1));
        }
      };
      drawn(m, 'rainbow', skin, make(12), undefined, make(6));
    });
  },
});

/** A jar of jam: chequered cloth tied over the lid, a paper label, a berry on it. */
export const jamJar = piece({
  id: 'again_jam_jar',
  name: 'Jar of jam',
  shelf: 'industry',
  sits: 'ground',
  params: {
    r: size('Radius', 4.5, 0.5, 8),
    h: size('Height', 13, 1.5, 24),
    jam: pick('Jam', SKINS, 'accent'),
    cloth: pick('Cloth', SKINS, 'trim'),
    check: pick('Its checks', SKINS, 'awning'),
    label: yes('Label', true),
  },
  build(o, m) {
    const { r, h } = o;
    const [n, big] = [o.r < 2.5 ? 8 : 12, o.r > 2.5];
    const cut = 0.62;
    drawn(
      m,
      'jar',
      o.jam,
      (t) => {
        cap(
          t,
          ngon(n, r * 0.88).map(([a, b]): V3 => [a, 0, b]),
          [0, -1, 0],
        );
        lathe(
          t,
          [
            [r * 0.88, 0],
            [r, h * 0.05],
            [r, h * cut],
            [r * 0.8, h * 0.74],
            [r * 0.8, h * 0.8],
            [0, h * 0.8],
          ],
          n,
        );
      },
      undefined,
      !big
        ? null
        : (t) =>
            lathe(
              t,
              [
                [r * 0.95, 0],
                [r, h * cut],
                [r * 0.8, h * 0.76],
              ],
              8,
            ),
    );
    // The cloth, its hem standing out in folds under the string.
    const hem = (q: number, y: number): V3[] =>
      Array.from({ length: n * 2 }, (_, i): V3 => {
        const [c, s] = cosSin((i * 2) / n + 1 / n);
        const e = i % 2 ? q * 1.08 : q * 0.96;
        return [c * e, y - (i % 2 ? h * 0.012 : 0), -s * e];
      });
    drawn(
      m,
      'jar_cloth',
      o.cloth,
      (t) => {
        loft(t, [hem(r * 1.0, h * 0.7), hem(r * 0.86, h * 0.8), hem(r * 0.84, h * 0.93)]);
        cap(t, hem(r * 0.84, h * 0.93), [0, 1, 0]);
        cap(t, hem(r * 1.0, h * 0.7), [0, -1, 0]);
      },
      undefined,
      !big
        ? null
        : (t) =>
            lathe(
              t,
              [
                [r * 0.98, h * 0.72],
                [r * 0.84, h * 0.93],
                [0, h * 0.93],
              ],
              6,
            ),
    );
    nearer(m, 'jar_check', o.check, (t) => {
      // Over the top, in stripes.
      const y = h * 0.93 + 0.05;
      for (const k of [-0.42, 0, 0.42]) {
        const [c, e] = [k * r, r * 0.09];
        const z = r * 0.84 * (k ? 0.7 : 0.88);
        quad(t, [c + e, y, -z], [c - e, y, -z], [c - e, y, z], [c + e, y, z]);
        quad(t, [z, y + 0.03, c - e], [-z, y + 0.03, c - e], [-z, y + 0.03, c + e], [z, y + 0.03, c + e]);
      }
    });
    nearer(m, 'jar_string', o.check, (t) => {
      lathe(
        t,
        [
          [r * 0.86, h * 0.785],
          [r * 0.93, h * 0.785],
          [r * 0.93, h * 0.81],
          [r * 0.86, h * 0.81],
        ],
        n,
      );
      lathe(
        t,
        [
          [r * 0.86, h * 0.81],
          [r * 0.86, h * 0.785],
        ],
        n,
      );
    });
    if (!o.label) return;
    // A label to the road, and one to each side, wrapped round three flats.
    const flats = sides(n, r + 0.03, h * 0.14, r + 0.03, h * 0.54);
    const near = (a: number, b: number) =>
      flats.map((f, i) => ({ i, k: looking(f)[0] * a + looking(f)[1] * b })).sort((p, q) => q.k - p.k)[0]!.i;
    for (const [k, at] of [near(0, -1), near(1, 0.3), near(-1, 0.3)].entries()) {
      const paper = (t: Tris) => {
        for (const d of big ? [n - 1, 0, 1] : [0]) card(t, flats[(at + d) % n]!, [0.01, 0.99], [0, 1], 0.05);
      };
      if (k === 0)
        drawn(
          m,
          'jar_label',
          'trim',
          paper,
          undefined,
          big ? (t) => card(t, flats[at]!, [-0.4, 1.4], [0, 1], 0.05) : null,
        );
      else nearer(m, 'jar_label', 'trim', paper);
      const berry = (t: Tris) => badge(t, flats[at]!, 0.5, 0.46, scaled(BERRY, r * 0.38), -r * 0.08, 0.12);
      nearer(m, 'jar_fruit', o.jam, berry);
      nearer(m, 'jar_leaf', 'hedge', (t) =>
        badge(t, flats[at]!, 0.5, 0.46 + (r * 0.36) / (h * 0.4), starLine(5, r * 0.2, 0.4), -r * 0.08, 0.17),
      );
    }
  },
});

// ---------------------------------------------------------------- towers

const PIPS: Readonly<Record<number, readonly P2[]>> = {
  1: [[0, 0]],
  2: [[-1, 1], [1, -1]], // prettier-ignore
  3: [[-1, 1], [0, 0], [1, -1]], // prettier-ignore
  4: [[-1, 1], [1, 1], [-1, -1], [1, -1]], // prettier-ignore
  5: [[-1, 1], [1, 1], [0, 0], [-1, -1], [1, -1]], // prettier-ignore
  6: [[-1, 1], [1, 1], [-1, 0], [1, 0], [-1, -1], [1, -1]], // prettier-ignore
};

/** A domino stood on its end: every pip a round window two storeys high. */
export const domino = piece({
  id: 'again_domino',
  name: 'Domino',
  shelf: 'walls',
  sits: 'top',
  params: {
    w: size('Width', 13, 4, 24),
    d: size('Thickness', 9, 1, 24),
    h: size('Height', 48, 8, 110),
    over: count('Pips above', 5, 1, 6),
    under: count('Pips below', 3, 1, 6),
    skin: pick('Domino', SKINS, 'wall'),
    line: pick('Line and rims', SKINS, 'accent'),
    pin: pick('Pin', SKINS, 'metal'),
    rows: count('Rows of windows in its sides', 12, 0, 24),
  },
  build(o, m) {
    const { w, d, h } = o;
    const r = Math.min(w, h) * 0.12;
    const body = (n: number) => softRect(w, h, r, n).map(([a, b]): P2 => [a, b + h / 2]);
    drawn(m, 'wall', o.skin, (t) => prismZ(t, body(3), -d / 2, d / 2), undefined, (t) => prismZ(t, body(1), -d / 2, d / 2)); // prettier-ignore
    const [front, left, back, right] = boxSides(w, d, 0, h);
    const q = Math.min(w * 0.145, h * 0.052);
    for (const f of [front, back]) {
      m.stay(() => m.part('domino_line', o.line, (t) => card(t, f, [0.09, 0.91], [0.5 - (w * 0.03) / h, 0.5 + (w * 0.03) / h], 0.1))); // prettier-ignore
      nearer(m, 'domino_pin', o.pin, (t) => badge(t, f, 0.5, 0.5, disc(8, w * 0.07), 0.05, 0.6));
      for (const [n, mid] of [
        [o.over, 0.75],
        [o.under, 0.25],
      ] as const)
        for (const [a, b] of PIPS[n]!) {
          const [u, v] = [0.5 + a * 0.29, mid + b * 0.155];
          nearer(m, 'domino_rim', o.line, (t) => badge(t, f, u, v, disc(12, q * 1.2), 0, 0.3));
          drawn(m, LAMP, 'shop_glass', (t) => patch(t, f, u, v, disc(12, q), 0.35), undefined, (t) => patch(t, f, u, v, disc(6, q * 1.1), 0.35)); // prettier-ignore
          nearer(m, 'domino_bar', o.line, (t) => {
            const [e, k] = [0.06 * q, q];
            patch(t, f, u, v, [[-k, -e], [k, -e], [k, e], [-k, e]], 0.4); // prettier-ignore
            patch(t, f, u, v, [[-e, -k], [e, -k], [e, k], [-e, k]], 0.42); // prettier-ignore
          });
        }
    }
    if (o.rows)
      for (const f of [left, right])
        windows(m, f, [Math.max(1, Math.round(d / 3.6)), o.rows], [0.08, 0.92], [0.06, 0.94], {
          w: 0.62,
          h: 0.5,
        });
  },
});

/** A lava lamp: a metal foot, a glass that bulges and draws in, a cap, and great soft blobs alight on their way up. */
export const lavaLamp = piece({
  id: 'again_lava_lamp',
  name: 'Lava lamp',
  shelf: 'walls',
  sits: 'top',
  params: {
    r: size('Radius', 8, 2, 12),
    h: size('Height', 78, 12, 130),
    skin: pick('Glass', SKINS, 'accent'),
    foot: pick('Foot and cap', SKINS, 'metal'),
    collar: pick('Collars', SKINS, 'sign'),
    rows: count('Rows of windows', 11, 3, 24),
    /** (Added later: off, they rise and fall as they always did.) */
    lively: yes('Drops that dance', false),
  },
  build(o, m) {
    const { r, h } = o;
    const n = 10;
    // Up it: the foot like a waist, the glass out and in again, the cap.
    const [y1, y2, y3] = [h * 0.2, h * 0.4, h * 0.86];
    const [r1, r2, r3] = [r * 0.66, r * 0.94, r * 0.56];
    drawn(
      m,
      'lamp_foot',
      o.foot,
      (t) =>
        drum(
          t,
          [
            [r, 0],
            [r, h * 0.015],
            [r * 0.6, y1 * 0.9],
          ],
          n,
        ),
      undefined,
      (t) =>
        lathe(
          t,
          [
            [r, 0],
            [r * 0.6, y1],
          ],
          6,
        ),
    );
    drawn(
      m,
      'wall',
      o.skin,
      (t) =>
        drum(
          t,
          [
            [r1, y1 * 0.9],
            [r2, y2],
            [r3, y3],
          ],
          n,
        ),
      undefined,
      (t) =>
        lathe(
          t,
          [
            [r1, y1],
            [r2, y2],
            [r3, y3],
          ],
          n,
        ),
    );
    drawn(
      m,
      'lamp_cap',
      o.foot,
      (t) =>
        drum(
          t,
          [
            [r3 * 1.12, y3 - 0.2],
            [r3 * 0.82, h * 0.97],
            [r3 * 0.5, h],
          ],
          n,
        ),
      undefined,
      (t) =>
        lathe(
          t,
          [
            [r3 * 1.1, y3],
            [r3 * 0.75, h],
            [0, h],
          ],
          6,
        ),
    );
    nearer(m, 'lamp_collar', o.collar, (t) => {
      for (const [y, q] of [
        [y1 * 0.9, r1],
        [y3 - 0.3, r3],
      ] as const)
        drum(
          t,
          [
            [q * 1.12, y - h * 0.008],
            [q * 1.12, y + h * 0.008],
          ],
          n,
        );
    });
    // The blobs: each as [quarters round, height, size], the biggest low down where the glass is widest.
    const at = (y: number) =>
      y < y2 ? r1 + ((r2 - r1) * (y - y1)) / (y2 - y1) : r2 + ((r3 - r2) * (y - y2)) / (y3 - y2);
    const blobs = (
      [
        [-1.05, 0.36, 0.52],
        [0.25, 0.44, 0.4],
        [1.2, 0.33, 0.46],
        [2.1, 0.42, 0.5],
        [-0.7, 0.575, 0.38],
        [0.9, 0.6, 0.42],
        [2.4, 0.64, 0.32],
        [-1.4, 0.74, 0.28],
        [0.1, 0.76, 0.26],
        [1.8, 0.79, 0.22],
      ] as const
    ).map(([a, y, k]) => {
      const [c, s] = cosSin(a);
      const q = at(y * h) * 0.86;
      return { at: [c * q, y * h, s * q] as V3, r: [k * r * 0.86, k * r * 1.25, k * r * 0.86] as V3 };
    });
    // Each rises and sinks a little, no two together and none out of the gap its windows leave it.
    for (const [i, b] of blobs.entries())
      m.bob(
        b.r[1] * (o.lively ? 0.13 : 0.1),
        o.lively ? 1.7 + ((i * 7) % 5) * 0.26 : 1.1 + ((i * 7) % 5) * 0.17,
        'power',
        () =>
          drawn(
            m,
            LAMP,
            'shop_glass',
            (t) => ball(t, b.at, b.r, 8, 6),
            undefined,
            i < 6 ? (t) => ball(t, b.at, b.r, 5, 3) : null,
          ),
      );
    const clear = (p: V3) =>
      blobs.every((b) => {
        const [x, y, q] = [0, 1, 2].map((k) => (p[k]! - b.at[k]!) / (b.r[k]! * 1.14)) as V3;
        return x * x + y * y + q * q > 1;
      });
    const low = Math.max(1, Math.round(o.rows * 0.3));
    for (const [k, y0, y9, q0, q9] of [
      [low, y1 * 0.95, y2, r1 + (r2 - r1) * 0.05, r2],
      [o.rows - low, y2, y3 - h * 0.01, r2, r3],
    ] as const)
      for (const f of sides(n, q0, y0, q9, y9))
        windows(m, f, [1, k], [0.1, 0.9], [0.03, 0.97], {
          w: 0.74,
          h: 0.42,
          some: (_, row) => clear(on(f, 0.5, 0.03 + ((row + 0.5) * 0.94) / k, 0)),
        });
    for (const f of sides(n, r * 0.985, h * 0.02, r * 0.61, y1 * 0.88))
      windows(m, f, [1, 3], [0.14, 0.86], [0.06, 0.86], { w: 0.6, h: 0.5 });
  },
});

/** A pineapple as a tower: a window in every diamond of its skin, and a crown of leaves. */
export const pineapple = piece({
  id: 'again_pineapple',
  name: 'Pineapple',
  shelf: 'walls',
  sits: 'top',
  params: {
    r: size('Radius', 9.5, 2, 14),
    h: size('Height', 34, 6, 80),
    crown: size('Height of its leaves', 13, 1, 30),
    a: pick('Skin', SKINS, 'sign'),
    b: pick('Every other row', SKINS, 'metal'),
    rim: pick('Round the windows', SKINS, 'wood'),
    leaf: pick('Leaves', [...SKINS, 'hedge'], 'accent'),
  },
  build(o, m) {
    const { r, h } = o;
    const n = 12;
    const shape = [0.74, 0.88, 0.97, 1.02, 1.03, 1, 0.93, 0.8, 0.58];
    const last = shape.length - 1;
    const rings = shape.map((k, j) =>
      ngon(n, r * k, j % 2 ? 0 : 0.5).map(([a, b]): V3 => [a, (h * j) / last, b]),
    );
    // Diamonds: each has its two corners side by side on a ring, one on the ring above and one below.
    const corner = (j: number, i: number): V3 => rings[j]![((i % n) + n) % n]!;
    /** On ring `j` between corners `i` and `i + 1`: the corner over (or under) the middle of them. */
    const beyond = (j: number, i: number, way: 1 | -1): V3 => {
      const [p, q] = [corner(j, i), corner(j, i + 1)];
      const mid: P2 = [(p[0] + q[0]) / 2, (p[2] + q[2]) / 2];
      return rings[j + way]!.reduce((best, c) => {
        const far = (v: V3) => hypot(v[0] - mid[0], v[2] - mid[1]);
        return far(c) < far(best) ? c : best;
      });
    };
    const facingOut = (t: Tris, a: V3, b: V3, c: V3) => {
      const s: Tris = [...a, ...b, ...c];
      const g = normalOf(s, 0);
      if (g[0] * (a[0] + b[0] + c[0]) + g[2] * (a[2] + b[2] + c[2]) > 0) t.push(...s);
      else t.push(...a, ...c, ...b);
    };
    for (const odd of [0, 1])
      drawn(
        m,
        'wall',
        odd ? o.b : o.a,
        (t) => {
          for (let j = odd; j <= last; j += 2)
            for (let i = 0; i < n; i++) {
              const [p, q] = [corner(j, i), corner(j, i + 1)];
              if (j < last) facingOut(t, p, q, beyond(j, i, 1));
              if (j > 0) facingOut(t, p, q, beyond(j, i, -1));
            }
          if (odd) return;
          cap(t, rings[0]!, [0, -1, 0]);
          cap(t, rings[last]!, [0, 1, 0]);
        },
        undefined,
        odd
          ? null
          : (t) =>
              lathe(
                t,
                [
                  [r * 0.74, 0],
                  [r * 0.99, h * 0.3],
                  [r * 0.99, h * 0.62],
                  [r * 0.6, h],
                  [0, h],
                ],
                8,
              ),
      );
    for (let j = 1; j < last; j++)
      for (let i = 0; i < n; i++) {
        const [p, q, up, down] = [corner(j, i), corner(j, i + 1), beyond(j, i, 1), beyond(j, i, -1)];
        const mid = mix(p, q, 0.5);
        const l = hypot(mid[0], mid[2]) || 1;
        const at = (c: V3, k: number, out: number): V3 => {
          const v = mix(mid, c, k);
          return [v[0] + (mid[0] / l) * out, v[1], v[2] + (mid[2] / l) * out];
        };
        const diamond = (t: Tris, k: number, out: number) => {
          facingOut(t, at(p, k, out), at(q, k, out), at(up, k, out));
          facingOut(t, at(p, k, out), at(q, k, out), at(down, k, out));
        };
        m.in('window', () => {
          nearer(m, 'window_card', o.rim, (t) => diamond(t, 0.62, 0.06));
          m.part('window_glass', 'glass', (t) => diamond(t, 0.46, 0.12));
        });
      }
    // Its leaves, in rounds: the outer ones bent right over, the middle ones straight up.
    const rounds = [
      [9, 0.52, 0.62, 1.1, 0.5],
      [8, 0.38, 0.85, 0.85, 0],
      [5, 0.2, 1, 0.35, 0.5],
    ] as const;
    for (const [k, [count, from, tall, reach, shift]] of rounds.entries()) {
      const leaves = (many: number, plain: boolean) => (t: Tris) => {
        for (let i = 0; i < many; i++) {
          const [c, s] = cosSin(((i + shift) * 4) / many);
          const wide = r * 0.2 * (plain ? 1.4 : 1);
          const p = (out: number, y: number, side: number): V3 => [
            c * out + s * side,
            h + y,
            s * out - c * side,
          ];
          const [tip, bend] = [p(r * reach, o.crown * tall, 0), o.crown * tall * 0.55];
          const foot = [p(r * from * 1.1, -0.1, 0), p(r * from * 0.8, -0.1, wide * 0.7), p(r * from * 0.8, -0.1, -wide * 0.7)]; // prettier-ignore
          const mid = r * (from + (reach - from) * 0.4);
          const waist = [p(mid * 1.05, bend * 0.9, 0), p(mid * 0.85, bend, wide), p(mid * 0.85, bend, -wide)];
          const one: Tris = [];
          if (!plain) loft(one, [foot, waist]);
          const last = plain ? foot : waist;
          for (let e = 0; e < 3; e++) tri(one, last[e]!, last[(e + 1) % 3]!, tip);
          tri(one, foot[2]!, foot[1]!, foot[0]!);
          t.push(...one);
        }
      };
      drawn(
        m,
        'pineapple_leaf',
        o.leaf,
        leaves(count, false),
        undefined,
        k < 2 ? leaves(k ? 5 : 6, true) : null,
      );
    }
  },
});

/** A great arched window several storeys tall, a coloured band at every floor of it: one pane of glass from afar. */
export const archWindow = piece({
  id: 'again_arch_window',
  name: 'Tall arched window',
  shelf: 'windows',
  sits: 'wall',
  params: {
    w: size('Width', 3.5, 1.5, 12),
    h: size('Height', 11.5, 2, 30),
    storeys: count('Storeys', 3, 1, 8),
    skin: pick('Surround', SKINS, 'trim'),
    floors: pick('Bands', SKINS, 'accent'),
  },
  build(o, m) {
    const { w, h } = o;
    const x = w / 2;
    const spring = Math.max(h - x, h * 0.5);
    const arch = (k: number, n: number): P2[] => [
      [-x + k, k],
      [x - k, k],
      ...arc(1, 0, 2, n).map(([c, s]): P2 => [c * (x - k), spring + s * (h - spring - k)]),
    ];
    const f: Face4 = [[x, 0, 0], [-x, 0, 0], [-x, h, 0], [x, h, 0]]; // prettier-ignore
    const flat = (line: readonly P2[]) => line.map(([a, b]): P2 => [a, b - h / 2]);
    const edge = Math.min(0.35, w * 0.12);
    nearer(m, 'surround', o.skin, (t) => badge(t, f, 0.5, 0.5, flat(arch(0, 6)), 0, 0.3));
    const tall = spring / Math.max(1, o.storeys - 1);
    for (let i = 0; i < o.storeys; i++) {
      const top = i === o.storeys - 1;
      const [y0, y1] = o.storeys === 1 ? [edge, h] : [i ? i * tall : edge, (i + 1) * tall];
      const line = top
        ? [[-x + edge, y0] as P2, [x - edge, y0] as P2, ...arch(edge, 6).slice(2)].filter(([, b]) => b >= y0)
        : ([[-x + edge, y0], [x - edge, y0], [x - edge, y1], [-x + edge, y1]] as P2[]); // prettier-ignore
      m.in('window', () =>
        m.stay(() => m.part('window_glass', 'glass', (t) => patch(t, f, 0.5, 0.5, flat(line), 0.36))),
      );
      if (i)
        nearer(m, 'spandrel', o.floors, (t) =>
          card(t, f, [edge / w, 1 - edge / w], [(y0 - h * 0.035) / h, (y0 + h * 0.035) / h], 0.42),
        );
    }
    nearer(m, 'mullion', 'frame', (t) =>
      card(t, f, [0.5 - 0.09 / w, 0.5 + 0.09 / w], [edge / h, 1 - edge / h], 0.4),
    );
  },
});

// ---------------------------------------------------------------- services

/** A made bed as big as a house, for the roof of a ward: pillow, turned-down sheet, a striped quilt, somebody under it. */
export const bed = piece({
  id: 'again_bed',
  name: 'Made bed',
  shelf: 'roofs',
  sits: 'top',
  params: {
    w: size('Length, head to foot', 8, 3, 16),
    d: size('Width of the bed', 6.25, 2, 14),
    down: size('The quilt hangs down', 1, 0, 3),
    foot: size('The bed ends reach down', 3, 0, 8),
    quilt: pick('Quilt', SKINS, 'accent'),
    stripe: pick('Its stripes', SKINS, 'sign'),
    frame: pick('Bed', SKINS, 'wood'),
    heart: pick('Heart on it', SKINS, 'awning'),
  },
  build(o, m) {
    const { d } = o;
    const [x, z] = [o.w / 2, o.d / 2];
    const thick = 0.7;
    // Head to the left as seen from the road (+x). The bed's two ends, each a board with a round top.
    const end = (tall: number, n: number): P2[] => [
      [-z - 0.15, -o.foot],
      [z + 0.15, -o.foot],
      [z + 0.15, tall * 0.55],
      ...arc(1, 0, 2, n).map(([c, s]): P2 => [c * z * 0.86, tall * 0.62 + s * tall * 0.38]),
      [-z - 0.15, tall * 0.55],
    ];
    for (const [side, tall] of [
      [1, 3],
      [-1, 1.75],
    ] as const) {
      const a = side > 0 ? x : -x - 0.35;
      const line = (n: number) => end(tall, n).map(([p, q]): P2 => [p, q]);
      drawn(m, 'bed_end', o.frame, (t) => prismX(t, line(4), a, a + 0.35), undefined, side > 0 ? (t) => prismX(t, line(1), a, a + 0.35) : null); // prettier-ignore
      nearer(m, 'bed_knob', o.stripe, (t) => {
        for (const s of [-1, 1]) ball(t, [a + 0.17, tall * 0.55 + 0.25, s * z], [0.32, 0.32, 0.32], 4, 2);
      });
    }
    // Sheet, quilt with somebody asleep under it, and its stripes.
    m.part('bed_sheet', 'trim', (t) => box(t, x * 0.2, x, 0, thick * 0.8, -z - 0.06, z + 0.06));
    const across: P2[] = [
      [-z - 0.2, -o.down],
      [z + 0.2, -o.down],
      [z + 0.2, thick * 0.85],
      [z * 0.3, thick + 0.75],
      [-z * 0.3, thick + 0.75],
      [-z - 0.2, thick * 0.85],
    ];
    const flat: P2[] = [across[0]!, across[1]!, across[2]!, [0, thick + 0.6], across[5]!];
    const top = x * 0.42;
    const n = 4;
    const wide = (top + x) / n;
    for (let i = 0; i < n; i++) {
      const [a, b] = [-x + i * wide, -x + (i + 1) * wide];
      drawn(m, 'quilt', i % 2 ? o.stripe : o.quilt, (t) => prismX(t, across, a, b), undefined, i ? null : (t) => prismX(t, flat, -x, top)); // prettier-ignore
    }
    nearer(m, 'quilt_turn', 'trim', (t) => {
      const line = across.map(([p, q]): P2 => [p * 1.03, q + 0.06]);
      prismX(t, line, top - 0.1, top + 0.5);
    });
    // The pillow, plump, against the board.
    drawn(
      m,
      'pillow',
      'trim',
      (t) => ball(t, [x * 0.77, thick + 0.35, 0], [x * 0.26, 0.62, d * 0.4], 8, 3),
      undefined,
      (t) => box(t, x * 0.55, x * 0.98, thick, thick + 0.7, -d * 0.35, d * 0.35),
    );
    m.stay(() =>
      m.part('quilt_heart', o.heart, (t) => {
        const y = thick + 0.75 + 0.06;
        const f: Face4 = [[-x, y, -z * 0.3], [-x, y, z * 0.3], [x, y, z * 0.3], [x, y, -z * 0.3]].map((p) => p as V3).reverse() as unknown as Face4; // prettier-ignore
        const g: Face4 = facing(f)[1] > 0 ? f : [f[1], f[0], f[3], f[2]];
        patch(t, g, 0.5, 0.5, scaled(HEART, d * 0.13), 0.02);
      }),
    );
  },
});

/**
 * An old bath on its four feet, run over: slime over the brim, bubbles on it, and a pipe from its plughole that
 * empties behind, where the water is.
 */
export const bath = piece({
  id: 'again_bath',
  name: 'Bath run over',
  shelf: 'industry',
  sits: 'ground',
  params: {
    l: size('Length', 9, 3, 24),
    w: size('Width', 4.75, 1.5, 12),
    h: size('Height', 3.75, 1.5, 12),
    reach: size('The pipe goes back', 8.5, 1.5, 30),
    skin: pick('Bath', SKINS, 'wall_alt'),
    feet: pick('Feet and taps', SKINS, 'sign'),
    ooze: pick('What it is full of', [...SKINS, 'hedge'], 'awning'),
    pipe: pick('Pipe', SKINS, 'accent'),
  },
  build(o, m) {
    const { l, w, h } = o;
    const low = h * 0.18;
    // One end higher than the other, to lean back on (+x: the left as seen from the road).
    const round = (k: number, n: number) =>
      softRect(l * k, w * (k - (1 - k) * 0.35), Math.min(l * k, w * (k - (1 - k) * 0.35)) * 0.4, n);
    const back = (x: number) => h * 0.24 * Math.max(0, (2 * x) / l) * Math.max(0, (2 * x) / l);
    const ring = (k: number, y: number, up: number, n: number) =>
      round(k, n).map(([x, z]): V3 => [x, y + back(x) * up, z]);
    drawn(
      m,
      'bath',
      o.skin,
      (t) => {
        const rings = [
          ring(0.7, low, 0, 2),
          ring(0.86, low + h * 0.16, 0, 2),
          ring(0.94, h * 0.93, 1, 2),
          ring(1.02, h, 1, 2),
          ring(0.9, h, 1, 2),
          ring(0.88, h * 0.86, 0, 2),
        ];
        loft(t, rings);
        cap(t, rings[0]!, [0, -1, 0]);
        cap(t, rings[5]!, [0, 1, 0]);
      },
      undefined,
      (t) => loft(t, [ring(0.76, low, 0, 1), ring(1, h, 1, 1)]),
    );
    const full = (n: number, y: number, k: number) => (t: Tris) => cap(t, ring(k, y, 0, n), [0, 1, 0]);
    drawn(m, 'slime', o.ooze, full(2, h * 0.93, 0.93), undefined, full(1, h * 0.98, 0.97));
    // Over the brim, down the sides the road and the water see.
    const [front, , behind] = boxSides(l, w * 0.95, 0, h);
    const drip = (a: number, b: number): P2[] => [[-a, 0], [-a * 0.7, -b * 0.7], [-a * 0.25, -b], [a * 0.3, -b * 0.92], [a * 0.75, -b * 0.55], [a, 0]]; // prettier-ignore
    for (const [f, u, a, b] of [
      [front, 0.62, 0.13, 0.62],
      [front, 0.4, 0.08, 0.36],
      [behind, 0.5, 0.14, 0.7],
    ] as const)
      nearer(m, 'slime', o.ooze, (t) => badge(t, f, u, 1.02, drip(l * a, h * b), -w * 0.16, 0.14));
    nearer(m, 'bubble', 'trim', (t) => {
      for (const [x, z, r] of [
        [0.16, -0.12, 0.17],
        [0.02, 0.16, 0.12],
        [-0.14, -0.1, 0.1],
      ] as const)
        lathe(
          t,
          [
            [r * w, h * 0.92],
            [r * w * 0.8, h * 0.92 + r * w * 0.75],
            [0, h * 0.92 + r * w],
          ],
          6,
          x * l,
          z * w,
        );
    });
    // Its feet, and the taps at the low end.
    nearer(m, 'bath_foot', o.feet, (t) => {
      for (const a of [-1, 1])
        for (const b of [-1, 1]) {
          const at = (k: number, y: number, q: number): V3[] =>
            rect(w * q, w * q).map(([x, z]) => [a * l * k + x, y, b * w * (k + 0.03) + z]);
          const rings = [at(0.36, 0, 0.17), at(0.27, low + h * 0.1, 0.1)];
          loft(t, rings);
          cap(t, rings[0]!, [0, -1, 0]);
          cap(t, rings[1]!, [0, 1, 0]);
        }
    });
    const x = -l * 0.42;
    nearer(m, 'bath_tap', o.feet, (t) => {
      const r = w * 0.055;
      const one: Tris = [];
      pipe(
        one,
        [
          [x, h * 0.94],
          [x, h * 1.36],
          [x + l * 0.05, h * 1.45],
          [x + l * 0.11, h * 1.36],
        ],
        [r, r, r, r],
        5,
      );
      t.push(...one);
      for (const s of [-1, 1]) drum(t, [[r * 0.8, h * 0.94], [r * 0.8, h * 1.12], [r * 2, h * 1.14], [r * 2, h * 1.2]], 5, x, s * w * 0.2); // prettier-ignore
    });
    // The pipe from its plughole: down, back, and out over the water.
    const [r, z] = [w * 0.15, Math.max(o.reach, w * 0.9)];
    const way: P2[] = [[0, low + 0.3], [0.05, r * 1.4], [r * 1.5, r * 1.15], [z, r * 1.15]]; // prettier-ignore
    const along = (line: readonly P2[], n: number) => (t: Tris) => {
      const one: Tris = [];
      pipe(
        one,
        line,
        line.map(() => r),
        n,
      );
      // (Drawn to the left, along x: turned to go back from the road.)
      for (let i = 0; i < one.length; i += 3) t.push(-one[i + 2]!, one[i + 1]!, one[i]!);
    };
    drawn(m, 'pipe', o.pipe, along(way, 7), undefined, along([way[2]!, way[3]!], 4));
    nearer(m, 'pipe_lip', o.pipe, (t) => {
      const lip = laidPipe(r * 1.25, z - r * 0.9, z);
      for (let i = 0; i < lip.length; i += 3) t.push(lip[i]!, lip[i + 1]! + r * 1.3, lip[i + 2]!);
    });
    m.stay(() =>
      m.part('slime_pool', o.ooze, (t) => {
        const line: P2[] = [[-r * 2.2, z - r], [r * 2, z - r * 1.2], [r * 3, z + r * 1.4], [r * 1.2, z + r * 2.6], [-r * 1.6, z + r * 2.3], [-r * 3, z + r]]; // prettier-ignore
        cap(
          t,
          line.map(([a, b]): V3 => [a, 0.05, b]),
          [0, 1, 0],
        );
      }),
    );
    nearer(m, 'slime', o.ooze, (t) =>
      box(t, -r * 0.7, r * 0.7, 0, r * 1.5, z - r * 0.4, z + r * 0.5, ['y-']),
    );
  },
  // The ground as far as its pipe goes, and the slime lying on it.
  host: () => {
    const t: Tris = [];
    box(t, -60, 60, -1, 0.1, -60, 60);
    return t;
  },
});

/** A short round collar lying along z, from one place to another. */
function laidPipe(r: number, z0: number, z1: number): Tris {
  const t: Tris = [];
  spun(
    t,
    'z',
    [
      [0, z0],
      [r, z0],
      [r, z1],
      [0, z1],
    ],
    7,
  );
  return t;
}

/** Coloured paving in the shape of petals, round a pond or a green: from above, one great flower. */
export const petals = piece({
  id: 'again_petal_beds',
  name: 'Petals of paving',
  shelf: 'garden',
  sits: 'ground',
  params: {
    from: size('From the middle', 4.25, 0.5, 30),
    to: size('To', 6.5, 1.5, 40),
    n: count('Petals', 12, 5, 24),
    gate: count('Left out at the front', 1, 0, 5),
    back: count('Left out at the back', 1, 0, 5),
    h: size('Height', 0.1, 0.05, 2, 0.05),
    a: pick('First colour', [...SKINS, 'hedge'], 'awning'),
    b: pick('Second colour', [...SKINS, 'hedge'], 'sign'),
  },
  build(o, m) {
    const step = 4 / o.n;
    const to = Math.max(o.to, o.from + 0.5);
    for (let i = 0; i < o.n; i++) {
      // The first is at the front, counting left and right from there.
      const k = Math.min(i, o.n - i);
      if (k * 2 < o.gate || (o.n / 2 - k) * 2 < o.back) continue;
      const mid = -1 + i * step;
      const p = (a: number, q: number): P2 => {
        const [c, s] = cosSin(mid + a * step);
        return [c * q, s * q];
      };
      const line: P2[] = [p(-0.28, o.from), p(-0.44, o.from + (to - o.from) * 0.55), p(-0.2, to), p(0.2, to), p(0.44, o.from + (to - o.from) * 0.55), p(0.28, o.from)]; // prettier-ignore
      line.reverse();
      const ring = (y: number, by: number): V3[] => {
        const [cx, cz] = p(0, (o.from + to) / 2);
        return line.map(([a, b]) => [cx + (a - cx) * by, y, cz + (b - cz) * by]);
      };
      drawn(
        m,
        'petal',
        i % 2 ? o.b : o.a,
        (t) => {
          loft(t, [ring(0, 1), ring(o.h, 0.86)]);
          cap(t, ring(o.h, 0.86), [0, 1, 0]);
        },
        undefined,
        (t) => cap(t, ring(o.h, 0.95), [0, 1, 0]),
      );
    }
  },
});

/** A bandstand under a striped top like a sweet shop's, a flag on it. */
export const bandstand = piece({
  id: 'again_bandstand',
  name: 'Striped bandstand',
  shelf: 'garden',
  sits: 'ground',
  params: {
    r: size('Radius', 1.75, 1, 6),
    h: size('Height of its posts', 2.25, 1.5, 6),
    rise: size('Rise of its top', 1.5, 0.5, 5),
    a: pick('First stripe', SKINS, 'awning'),
    b: pick('Second stripe', SKINS, 'trim'),
    floor: pick('Floor', SKINS, 'wood'),
  },
  build(o, m) {
    const { r, h } = o;
    const n = 8;
    m.part('bandstand_floor', o.floor, (t) =>
      drum(
        t,
        [
          [r * 1.05, 0],
          [r, 0.35],
        ],
        n,
      ),
    );
    drawn(
      m,
      'bandstand_post',
      'trim',
      (t) => {
        for (const [x, z] of ngon(n, r * 0.9).filter((_, i) => i % 2 === 0))
          rod(t, [x, 0.3, z], [x, h + 0.4, z], 0.1);
      },
      undefined,
      (t) => box(t, -r * 0.95, r * 0.95, 0.35, h + 0.3, -r * 0.95, r * 0.95, ['y-', 'y+']),
    );
    const y = h + 0.3;
    const [out, up] = [r * 1.3, y + o.rise];
    [o.a, o.b].forEach((skin, odd) =>
      drawn(
        m,
        'bandstand_top',
        skin,
        (t) => {
          sides(n, out, y, out * 0.5, y + o.rise * 0.7).forEach((f, i) => {
            if (i % 2 !== odd) return;
            quad(t, f[0], f[1], f[2], f[3]);
            tri(t, f[3], f[2], [0, up, 0]);
            // The hem hangs down in a point.
            const tip: V3 = [(f[0][0] + f[1][0]) / 2, y - 0.4, (f[0][2] + f[1][2]) / 2];
            tri(t, f[1], f[0], tip);
            tri(t, f[0], f[1], tip);
            tri(t, f[1], f[0], [0, y, 0]);
          });
        },
        undefined,
        odd
          ? null
          : (t) =>
              lathe(
                t,
                [
                  [out, y],
                  [0, up],
                ],
                6,
              ),
      ),
    );
    nearer(m, 'bandstand_flag', o.a, (t) => {
      const at = up + 0.8;
      rod(t, [0, up - 0.1, 0], [0, at + 0.1, 0], 0.05);
      tri(t, [0, up, 0], [0, at, 0], [-0.9, at - 0.25, 0]);
      tri(t, [0, at, 0], [0, up, 0], [-0.9, at - 0.25, 0]);
    });
  },
});

/** Ducklings in a line behind their mother, each no more than a ball, a head and a beak. */
export const ducklings = piece({
  id: 'again_ducklings',
  name: 'Ducklings',
  shelf: 'garden',
  sits: 'ground',
  params: {
    n: count('Ducklings', 3, 1, 6),
    s: size('Size', 0.75, 0.25, 4),
    apart: size('Apart', 1.1, 0.3, 6),
    skin: pick('Duckling', SKINS, 'sign'),
    beak: pick('Beak', SKINS, 'awning'),
  },
  build(o, m) {
    const s = o.s;
    for (let i = 0; i < o.n; i++) {
      const [x, z] = [(i - (o.n - 1) / 2) * o.apart, (i % 2 ? 0.12 : -0.12) * s];
      nearer(m, 'duckling', o.skin, (t) => {
        ball(t, [x, s * 0.25, z], [s * 0.5, s * 0.36, s * 0.34], 5, 3);
        ball(t, [x - s * 0.34, s * 0.72, z], [s * 0.28, s * 0.28, s * 0.26], 5, 2);
      });
      nearer(m, 'duckling_beak', o.beak, (t) => {
        const at = x - s * 0.55;
        lathe(
          t,
          [
            [0, s * 0.62],
            [s * 0.12, s * 0.69],
            [0, s * 0.76],
          ],
          3,
          at,
          z,
        );
      });
    }
  },
});

/** An oil barrel, standing or lying: hoops round it, a drop on its side. */
export const oilBarrel = piece({
  id: 'again_oil_barrel',
  name: 'Oil barrel',
  shelf: 'industry',
  sits: 'ground',
  params: {
    r: size('Radius', 2.5, 0.4, 8),
    h: size('Height', 6, 0.75, 20),
    skin: pick('Barrel', SKINS, 'awning'),
    hoop: pick('Hoops', SKINS, 'sign'),
    drop: yes('A drop on it', true),
    hoops: count('Hoops', 2, 0, 3),
  },
  build(o, m) {
    const { r, h } = o;
    const n = r < 1.5 ? 6 : 10;
    drawn(m, 'barrel', o.skin, (t) => drum(t, [[r, 0], [r, h]], n), undefined, r < 1.5 ? null : (t) => lathe(t, [[r, 0], [r, h], [0, h]], 5)); // prettier-ignore
    for (let i = 0; i < o.hoops; i++)
      nearer(m, 'barrel_hoop', o.hoop, (t) => {
        const y = (h * (i + 1)) / (o.hoops + 1);
        for (const f of sides(n, r, y - h * 0.03, r, y + h * 0.03)) card(t, f, [0.01, 0.99], [0, 1], 0.07);
      });
    if (!o.drop) return;
    const line: P2[] = [[0, 1], [-0.45, 0.2], [-0.5, -0.3], [-0.2, -0.65], [0.2, -0.65], [0.5, -0.3], [0.45, 0.2]]; // prettier-ignore
    const flats = sides(n, r, 0, r, h);
    const to = (a: number, b: number) =>
      flats.reduce((best, f) => (looking(f)[0] * a + looking(f)[1] * b > looking(best)[0] * a + looking(best)[1] * b ? f : best)); // prettier-ignore
    for (const [a, b] of [[-0.4, -1]] as const)
      nearer(m, 'barrel_drop', 'metal', (t) => {
        badge(t, to(a, b), 0.5, 0.5, scaled(line, Math.min(r, h * 0.36) * 0.62), 0, 0.22);
      });
  },
});

/** Clean cloud heaped up and leaning a little on the wind: big round puffs over small ones. */
export const cloud = piece({
  id: 'again_cloud',
  name: 'Heaped cloud',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    r: size('Radius of what it rises from', 9.5, 1, 20),
    drift: size('Drifts', 0.25, -1, 1, 0.05),
    skin: pick('Colour', SKINS, 'trim'),
  },
  build(o, m) {
    const { r } = o;
    const k = o.drift * r;
    // [x, y, z, size], by the radius; the first few are what the skyline sees.
    const puffs = [
      [0.05, 0.75, 0, 1],
      [0.35, 1.5, 0.05, 0.78],
      [-0.82, 0.62, -0.25, 0.62],
      [0.85, 0.72, 0.3, 0.64],
      [-0.4, 1.35, 0.12, 0.56],
      [0.1, 0.62, -0.88, 0.6],
      [-0.1, 0.66, 0.92, 0.58],
      [0.95, 1.55, -0.1, 0.42],
    ] as const;
    puffs.forEach(([x, y, z, q], i) => {
      const at: V3 = [x * r + k * y * 0.5, y * r, z * r];
      const e: V3 = [q * r, q * r * 0.84, q * r];
      drawn(
        m,
        'cloud',
        o.skin,
        (t) => ball(t, at, e, i < 2 ? 11 : 9, i < 2 ? 6 : 5),
        (t) => ball(t, at, e, 8, 4),
        i < 4 ? (t) => ball(t, at, e, 6, 4) : null,
      );
    });
  },
});

/**
 * A quay's crane: a tall frame on rails, a boom of lattice over the water, its cabin and a box on its ropes. The
 * boom hinges at the front legs: level when it works, lifted when it waits.
 */
export const quayCrane = piece({
  id: 'again_quay_crane',
  name: 'Quay crane',
  shelf: 'industry',
  sits: 'ground',
  params: {
    h: size('Height of its head', 42, 10, 70),
    w: size('Width', 14, 3, 30),
    d: size('Its legs stand apart', 12, 2, 24),
    out: size('Its boom reaches', 24, 3, 60),
    back: size('Arm goes back', 16, 2, 40),
    lift: size('Boom lifted (part of straight up)', 0, 0, 0.85, 0.05),
    skin: pick('Colour', SKINS, 'awning'),
    second: pick('Cabin', SKINS, 'trim'),
    load: pick('Box', SKINS, 'sign'),
  },
  build(o, m) {
    const [x, z, h] = [o.w / 2, o.d / 2, o.h];
    const arm = h * 0.6;
    const e = 0.4 + h * 0.014;
    m.part('crane_leg', o.skin, (t) => {
      for (const s of [-1, 1]) {
        // Each side an A: broad feet, close together at the arm.
        for (const f of [-1, 1]) {
          const [a, b] = [f * z, f * z * 0.55];
          prismX(
            t,
            [
              [a - e, 0],
              [a + e, 0],
              [b + e * 0.8, arm],
              [b - e * 0.8, arm],
            ],
            s * x - e,
            s * x + e,
          );
        }
      }
    });
    m.part('crane_beam', o.skin, (t) => {
      const [y, q] = [arm * 0.42, z * 0.81];
      for (const s of [-1, 1]) box(t, s * x - e * 0.7, s * x + e * 0.7, y - e, y + e, -q, q);
      for (const f of [-1, 1]) box(t, -x, x, arm - e, arm + e * 1.2, f * z * 0.55 - e, f * z * 0.55 + e);
    });
    nearer(m, 'crane_foot', 'metal', (t) => {
      for (const s of [-1, 1])
        box(t, s * x - e * 1.5, s * x + e * 1.5, 0, e * 1.4, -z - e * 2, z + e * 2, ['y-']);
    });
    // The arm behind, and the boom from its hinge.
    const g = e * 2;
    const hinge: P2 = [z * 0.55, arm + e * 1.8];
    m.part('crane_arm', o.skin, (t) => box(t, -g, g, arm + e, arm + e * 2.6, -Math.max(o.back, z), hinge[0]));
    const [c, s] = cosSin(o.lift);
    const at = (along: number, up: number): P2 => [
      hinge[0] + along * c - up * s,
      hinge[1] + along * s + up * c,
    ];
    const long = Math.max(o.out, 3);
    m.part('crane_boom', o.skin, (t) => {
      for (const k of [-1, 1])
        prismX(t, [at(0, -e * 0.8), at(long, -e * 0.5), at(long, e * 0.5), at(0, e * 0.8)], k * g - e * 0.5, k * g + e * 0.5); // prettier-ignore
    });
    const n = Math.max(3, Math.round(long / 5));
    nearer(m, 'crane_boom', o.skin, (t) => {
      for (let i = 0; i <= n; i++) {
        const [a, b] = [
          at(0.5 + ((long - 1) * i) / n, 0),
          at(0.5 + ((long - 1) * Math.min(i + 1, n)) / n, 0),
        ];
        const side = i % 2 ? 1 : -1;
        rod(t, [side * g, a[1], a[0]], [-side * g, b[1], b[0]], e * 0.35);
      }
    });
    // Its head over the front legs, and the stays.
    m.part('crane_mast', o.skin, (t) => {
      for (const k of [-1, 1])
        prismX(t, [[z * 0.55 - e, arm], [z * 0.55 + e, arm], [z * 0.3 + e * 0.6, h], [z * 0.3 - e * 0.6, h]], k * g - e * 0.6, k * g + e * 0.6); // prettier-ignore
      box(t, -g - e * 0.6, g + e * 0.6, h - e * 0.5, h + e * 0.7, z * 0.3 - e, z * 0.3 + e);
    });
    const stay = (t: Tris) => {
      const tip = at(long * 0.86, e);
      rod(t, [0, h, z * 0.3], [0, tip[1], tip[0]], e * 0.3);
      rod(t, [0, h, z * 0.3], [0, arm + e * 2.6, -Math.max(o.back, z) + e * 2], e * 0.3);
    };
    m.stay(() => m.part('crane_stay', 'metal', stay));
    m.part('crane_house', o.second, (t) =>
      box(
        t,
        -x * 0.42,
        x * 0.42,
        arm + e * 2.6,
        arm + e * 2.6 + h * 0.1,
        -Math.max(o.back, z) * 0.95,
        -z * 0.5,
      ),
    );
    // The cabin hangs under the arm; the box on its ropes under the boom, or by the legs when that is up.
    const run = o.lift > 0.1 ? 0 : hinge[0] + long * 0.62;
    const cab = o.lift > 0.1 ? z * 0.2 : hinge[0] + long * 0.32;
    m.part('crane_cabin', o.second, (t) => box(t, g * 0.4, g * 0.4 + e * 4, arm - e * 3.4, arm + e * 1.2, cab - e * 2, cab + e * 2)); // prettier-ignore
    nearer(m, 'cabin_glass', 'glass', (t) => {
      const [, side, back, right] = boxSides(e * 4, e * 4, arm - e * 2.8, arm - e * 0.9, cab);
      for (const f of [side, back, right])
        card(t, f.map((p): V3 => [p[0] + g * 0.4 + e * 2, p[1], p[2]]) as unknown as Face4, [0.12, 0.88], [0, 1], 0.06); // prettier-ignore
    });
    const [bx, by, bz] = [Math.min(6, x * 0.84), h * 0.36, h * 0.04];
    nearer(m, 'crane_rope', 'metal', (t) => {
      for (const k of [-1, 1]) rod(t, [k * g * 0.8, by, run], [k * g * 0.8, arm + e * 1.4, run], e * 0.16);
    });
    m.part('shipping_box', o.load, (t) => box(t, -bx, bx, by - h * 0.08, by, run - bz, run + bz));
  },
});

/** The hall a rocket is built in: doors as tall as itself, its roof open like a box, the next rocket's red nose out. */
export const rocketHall = piece({
  id: 'again_rocket_hall',
  name: 'Rocket hall',
  shelf: 'industry',
  sits: 'ground',
  params: {
    w: size('Width', 32, 8, 60),
    d: size('Depth', 32, 8, 60),
    h: size('Height', 28, 8, 70),
    nose: size('The nose stands out', 14, 0, 40),
    skin: pick('Walls', SKINS, 'wall'),
    trim: pick('Corners and doors', SKINS, 'accent'),
    red: pick('The nose', SKINS, 'awning'),
    star: pick('Stars', SKINS, 'sign'),
  },
  build(o, m) {
    const { w, d, h } = o;
    const [x, z] = [w / 2, d / 2];
    m.part('wall', o.skin, (t) => box(t, -x, x, 0, h, -z, z));
    const e = w * 0.06;
    m.part('hall_corner', o.trim, (t) => {
      for (const a of [-1, 1])
        for (const b of [-1, 1])
          box(t, a * (x - e / 2) - e / 2 - 0.3, a * (x - e / 2) + e / 2 + 0.3, 0, h + 1, b * (z - e / 2) - e / 2 - 0.3, b * (z - e / 2) + e / 2 + 0.3); // prettier-ignore
    });
    nearer(m, 'hall_rim', o.trim, (t) => {
      for (const b of [-1, 1]) {
        box(t, -x + e, x - e, h, h + 1, b * z - 0.3, b * z + 0.3);
        box(t, b * x - 0.3, b * x + 0.3, h, h + 1, -z + e, z - e);
      }
    });
    // Doors nearly to the top, front and back, in leaves that slide up one behind another; the lowest are up.
    const [front, left, back, right] = boxSides(w, d, 0, h);
    const [half, top] = [0.23, 0.9];
    for (const f of [front, back]) {
      m.stay(() => {
        m.part(LAMP, 'shop_glass', (t) => card(t, f, [0.5 - half, 0.5 + half], [0, top], 0.12));
        m.part('hall_door', o.trim, (t) => {
          const n = 5;
          for (let i = 1; i < n; i++) {
            const [a, b] = [(i * top) / n, ((i + 1) * top) / n];
            board(t, f, [0.5 - half, 0.5 + half], [a + 0.012, b], 0.2 + i * 0.08);
          }
        });
      });
      nearer(m, 'door_frame', 'trim', (t) => {
        const k = 0.03;
        board(t, f, [0.5 - half - k, 0.5 - half], [0, top + k], 0.7);
        board(t, f, [0.5 + half, 0.5 + half + k], [0, top + k], 0.7);
        board(t, f, [0.5 - half, 0.5 + half], [top, top + k], 0.7);
      });
      m.stay(() =>
        m.part('hall_star', o.star, (t) => badge(t, f, 0.5, 0.62, starLine(5, w * 0.14), 0.2, 0.8)),
      );
    }
    // Down each side a row of tall lights, and stripes over them.
    for (const f of [left, right]) {
      windows(m, f, [5, 2], [0.12, 0.88], [0.08, 0.62], { w: 0.5, h: 0.72 });
      m.stay(() => m.part('hall_stripe', o.red, (t) => card(t, f, [e / d, 1 - e / d], [0.7, 0.78], 0.1)));
      m.stay(() => m.part('hall_stripe', o.trim, (t) => card(t, f, [e / d, 1 - e / d], [0.82, 0.9], 0.1)));
    }
    if (!o.nose) return;
    // The roof's two halves stand open on their hinges either side of the next one's nose.
    m.part('hall_lid', 'trim', (t) => {
      for (const s of [-1, 1]) {
        const [a, l] = [s * x * 0.8, w * 0.3];
        const [p, q]: [P2, P2] = [[a, h - 0.1], [a + s * l * 0.42, h + l * 0.9]]; // prettier-ignore
        const k = 0.5;
        prismZ(
          t,
          [
            [p[0] - k, p[1]],
            [p[0] + k, p[1]],
            [q[0] + k, q[1]],
            [q[0] - k, q[1]],
          ],
          -z * 0.72,
          z * 0.72,
        );
      }
    });
    const r = Math.min(w, d) * 0.2;
    const up = h + o.nose * 0.4;
    drawn(m, 'nose_body', 'trim', (t) => drum(t, [[r, h - 0.2], [r, up]], 10), undefined, (t) => lathe(t, [[r, h], [r, up]], 7)); // prettier-ignore
    drawn(
      m,
      'nose',
      o.red,
      (t) => drum(t, [[r * 1.08, up], [r * 0.86, up + o.nose * 0.24], [r * 0.44, up + o.nose * 0.46], [r * 0.1, up + o.nose * 0.6]], 10), // prettier-ignore
      undefined,
      (t) =>
        lathe(
          t,
          [
            [r * 1.08, up],
            [r * 0.7, up + o.nose * 0.34],
            [0, up + o.nose * 0.6],
          ],
          7,
        ),
    );
    nearer(m, LAMP, 'shop_glass', (t) => {
      for (const f of sides(10, r, h, r, up).filter((_, i) => i % 5 < 2 && i % 2 === 0))
        patch(t, f, 0.5, 0.6, disc(8, r * 0.2), 0.1);
    });
  },
});

/**
 * What stands under the lip of a shell-shaped hall (its measures are the shell's): striped posts between the
 * panes with a lamp on each, tall doors in the middle, and starfish that have climbed the glass.
 */
export const shellFront = piece({
  id: 'again_shell_front',
  name: 'Under the shell’s lip',
  shelf: 'windows',
  sits: 'ground',
  params: {
    w: size('Width of the shell', 60, 10, 116, 1),
    d: size('Its depth', 40, 8, 80, 1),
    lip: size('Height of its way in', 9, 2, 30, 0.5),
    ribs: count('Its ribs', 9, 5, 17),
    post: pick('Posts', SKINS, 'trim'),
    a: pick('First starfish', SKINS, 'awning'),
    b: pick('Second starfish', SKINS, 'sign'),
    door: pick('Doors', [...SKINS, 'door'], 'door'),
  },
  build(o, m) {
    const { w, d, lip, ribs } = o;
    // Where the glass stands: the shell's own arithmetic, at its step 0.86 from hinge to lip.
    const at = (u: number): V3 => {
      const [c, s] = [cos(u * 1.78), sin(u * 1.78)];
      const [hx, hz] = [u * w * 0.09, d / 2 - d * 0.03 * (1 - u * u) - d * 0.015];
      const [lx, lz] = [(w / 2) * 0.955 * s, d * 0.14 - d * 0.6 * c * (c > 0 ? 1 : 0.55)];
      const edge = lip * Math.max(0, c) * (1.35 - 0.35 * Math.max(0, c));
      return [hx + (lx - hx) * 0.86, edge * 0.86, hz + (lz - hz) * 0.86];
    };
    const bays: Face4[] = [];
    for (let k = 1; k + 1 < ribs; k++) {
      const [a, b] = [at(-1 + (2 * k) / ribs), at(-1 + (2 * (k + 1)) / ribs)];
      if (Math.min(a[1], b[1]) < 1.2) continue;
      bays.push([[b[0], 0, b[2]], [a[0], 0, a[2]], a, b]);
    }
    const middle = (bays.length - 1) / 2;
    bays.forEach((f, i) => {
      const wide = hypot(f[1][0] - f[0][0], f[1][2] - f[0][2]);
      const tall = Math.min(f[2][1], f[3][1]);
      const off = Math.abs(i - middle);
      const s = Math.min(wide, tall);
      // Two tall doors in the middle three, under a round light.
      if (off < 1.5)
        for (const u of [0.28, 0.72])
          nearer(m, 'shell_door', o.door, (t) => {
            const [a, b] = [s * 0.17, s * 0.42];
            badge(t, f, u, b / 2 / tall, [[-a, -b / 2], [a, -b / 2], [a, b * 0.2], [a * 0.7, b * 0.42], [0, b / 2], [-a * 0.7, b * 0.42], [-a, b * 0.2]], -0.5, 0.5); // prettier-ignore
          });
      // A starfish on every other pane, each turned its own way.
      if (i % 2 === 0) {
        const [q, u, v] = [s * 0.27, 0.5 + (i % 4 ? 0.1 : -0.08), off < 1.5 ? 0.7 : 0.52];
        const [c, e] = cosSin((i * 0.37) % 1);
        const line = starLine(5, q, 0.42).map(([x, y]): P2 => [x * c - y * e, x * e + y * c]);
        m.stay(() => m.part('starfish', i % 4 ? o.b : o.a, (t) => badge(t, f, u, v, line, -0.4, 0.6)));
      }
      // The post at its left, a ball of light on it, and one more at the very end.
      for (const p of i === bays.length - 1 ? [f[0], f[1]] : [f[1]]) {
        const n = facing(f);
        const [px, pz] = [p[0] + n[0] * 1.4, p[2] + n[2] * 1.4];
        const y = Math.max(2, Math.min(lip * 0.42, tall * 0.7));
        nearer(m, 'shell_post', o.post, (t) => rod(t, [px, 0, pz], [px, y, pz], 0.35));
        nearer(m, LAMP, 'shop_glass', (t) => ball(t, [px, y + 0.5, pz], [0.85, 0.85, 0.85], 6, 4));
      }
    });
  },
});

/** A cow's patches on a wall: where each lies from the middle of the foot, its size, and how far it is turned. */
const PATCHES = {
  /** Round a barn's door and windows, up into its gable. */
  gable: [
    [-3, 4.6, 1.05, 0.75, 0],
    [2.7, 5.5, 0.75, 0.95, 2],
    [0.3, 7, 0.95, 0.5, 4],
    [4.3, 3.3, 0.6, 0.75, 1],
    [-4.35, 0.8, 0.5, 0.6, 3],
  ],
  /** Between a long wall's windows. */
  side: [
    [-4.6, 2.3, 0.45, 0.75, 1],
    [-1.6, 1.1, 0.5, 0.65, 4],
    [1.6, 2.7, 0.55, 0.55, 2],
    [4.6, 1.2, 0.45, 0.7, 5],
  ],
} as const;

/** What tells a dairy's barn from the next: its walls have the cow's own coat, and its roof may be any colour. */
export const cowhide = piece({
  id: 'again_cowhide',
  name: 'Cowhide patches',
  shelf: 'walls',
  sits: 'wall',
  params: {
    on: pick('Wall', ['gable', 'side'], 'gable'),
    skin: pick('Patches', SKINS, 'metal'),
  },
  build(o, m) {
    const wall: Face4 = [
      [5, 0, 0],
      [-5, 0, 0],
      [-5, 10, 0],
      [5, 10, 0],
    ];
    for (const [x, y, w, h, turn] of PATCHES[o.on as keyof typeof PATCHES]) {
      // Not quite round, no two the same way up.
      const line = [1, 0.82, 1.05, 0.78, 1, 0.9, 0.74].map((r, k): P2 => {
        const [c, s] = cosSin(((k + turn) * 4) / 7);
        return [c * r * w, s * r * h];
      });
      drawn(m, 'hide_patch', o.skin, (t) => patch(t, wall, 0.5 + x / 10, y / 10, line), undefined, null);
    }
  },
});

/** Outline of a strawberry, a metre or so across at size 1. */
const BERRY: readonly P2[] = [
  [0, -1],
  [0.45, -0.62],
  [0.82, 0],
  [0.8, 0.5],
  [0.4, 0.78],
  [-0.4, 0.78],
  [-0.8, 0.5],
  [-0.82, 0],
  [-0.45, -0.62],
];
