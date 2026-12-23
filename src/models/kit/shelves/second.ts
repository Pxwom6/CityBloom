import { hypot } from '../../maths';
import type { Role } from '../../roles';
import { drawn, drum, nearer } from '../drawing';
import {
  box,
  cap,
  cosSin,
  lathe,
  loft,
  ngon,
  normalOf,
  offset,
  prismZ,
  quad,
  rect,
  wound,
  type P2,
  type Tris,
  type V3,
} from '../geometry';
import { pick, piece, size, yes, type Maker } from '../piece';
import { arc, laid, leant, rod } from './factories';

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
  const rim = o.rim ?? 0.14;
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

/** A disc of `n` flats, a star of `n` points, or a heart, about the middle. */
const disc = (n: number, r: number): P2[] => arc(r, 0.5 / n, 4 + 0.5 / n, n).slice(0, n);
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
  },
  build(o, m) {
    const [R, h] = [o.r, o.h];
    const n = 12;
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
        lathe(t, [...outside, [R * 0.9, h], [R * 0.88, h - 0.45]], n);
      },
      undefined,
      (t) =>
        lathe(
          t,
          [
            [foot, 0],
            [R, h],
          ],
          8,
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
            [at(a), a],
            [at(a) + 0.07, a + 0.02],
            [at(b) + 0.07, b - 0.02],
            [at(b), b],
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
          8,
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
    drawn(m, 'cup_coffee', o.coffee, top(n, R * 0.88, h - 0.45), undefined, top(8, R, h));
    const milk = (k: number, y: number) => (t: Tris) =>
      cap(
        t,
        HEART.map(([x, z]): V3 => [x * k * R, y, (z + 0.05) * k * R]),
        [0, 1, 0],
      );
    m.stay(() => m.part('cup_milk', 'trim', milk(0.62, h - 0.38)));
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
      (t) => box(t, R * 0.8, R * 1.28, h * 0.25, h * 0.8, -R * 0.1, R * 0.1),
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
      if (nz < -0.95 || nz > 0.95) {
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
