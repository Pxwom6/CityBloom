import { TRI_FAR, TRI_NEAR, TRI_SKY } from '../../baked';
import { asin, hypot } from '../../maths';
import type { Role } from '../../roles';
import {
  box,
  cap,
  cosSin,
  lathe,
  loft,
  offset,
  plan,
  prismX,
  prismY,
  prismZ,
  quad,
  softRect,
  sweep,
  tri,
  wound,
  type P2,
  type Tris,
  type V3,
} from '../geometry';
import { count, pick, piece, size, wallAndGround, yes, type Maker } from '../piece';
import { WALL_SKINS } from '../walls';
import { FINE, arc, ball, rod, spun } from './factories';

/**
 * What the big works and the high-tech labs needed that the kit had not: for each the one thing it is known by
 * from above, big enough to be its roof, its chimney or the building itself. Whatever has many sides says what a
 * plainer one looks like from afar and on the skyline (`drawn`), so a city's edge full of them stays cheap.
 */

/** The colours a toy may wear. */
const SKINS = [
  'accent',
  'awning',
  'sign',
  'metal',
  'trim',
  'wood',
  'roof',
  'wall',
  'wall_alt',
  'door',
] as const;

type Make = (t: Tris) => void;

// ---------------------------------------------------------------- how a thing is drawn from afar

/** One part, and what is drawn in its place from afar and on the skyline, where it says (null: nothing). */
function drawn(m: Maker, name: string, role: Role, near: Make, far?: Make, sky?: Make | null): void {
  if (!m.levels || (!far && sky === undefined)) return m.part(name, role, near);
  m.only(TRI_NEAR | (far ? 0 : TRI_FAR) | (sky === undefined ? TRI_SKY : 0), () => m.part(name, role, near));
  // (Smoke rises from each part called a smoke stack: from the one close up, and not from its stand-ins too.)
  const as = name === 'smoke_stack' ? 'stack' : name;
  if (far) m.only(TRI_FAR, () => m.part(as, role, far), true);
  if (sky) m.only(TRI_SKY, () => m.part(as, role, sky), true);
}

/** Close up and from afar, and not on the skyline: a pixel there, and dear for one. */
const nearer = (m: Maker, name: string, role: Role, make: Make): void =>
  drawn(m, name, role, make, undefined, null);

/** Close up only: what nobody misses from afar. */
const fine = (m: Maker, role: Role, make: Make): void => m.part(FINE, role, make);

// ---------------------------------------------------------------- shapes

const minus = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const times = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: V3): V3 => times(a, 1 / (hypot(a[0], a[1], a[2]) || 1));
/** A place `by` along each of some directions from another. */
const along = (p: V3, ...by: readonly [V3, number][]): V3 =>
  by.reduce((q, [d, k]): V3 => [q[0] + d[0] * k, q[1] + d[1] * k, q[2] + d[2] * k], p);

/** Triangles turned (in quarter turns) about x, then y, then z, and set down at a place. */
function put(t: Tris, from: Tris, at: V3 = [0, 0, 0], x = 0, y = 0, z = 0): void {
  const [[cx, sx], [cy, sy], [cz, sz]] = [cosSin(x), cosSin(y), cosSin(z)];
  for (let i = 0; i < from.length; i += 3) {
    const [a, b, c] = [from[i]!, from[i + 1]!, from[i + 2]!];
    const [b1, c1] = [b * cx - c * sx, b * sx + c * cx];
    const [a2, c2] = [a * cy + c1 * sy, -a * sy + c1 * cy];
    t.push(a2 * cz - b1 * sz + at[0], a2 * sz + b1 * cz + at[1], c2 + at[2]);
  }
}

/** Triangles made on their own, to be turned and set down. */
function made(make: Make): Tris {
  const t: Tris = [];
  make(t);
  return t;
}

interface TubeOptions {
  /** The way comes round to where it began. */
  closed?: boolean;
  /** Its two ends are left open: they run into something. */
  open?: boolean;
  /** Which of its flats are made: a striped tube is two of them. */
  only?: (flat: number) => boolean;
  /** How much of its own thickness it is high (1: round). */
  high?: number;
}

/** A pipe along any way at all, `n` flats round, as thick at each point as `r` says (0: a tip). */
function tube(
  t: Tris,
  way: readonly V3[],
  r: number | readonly number[],
  n: number,
  o: TubeOptions = {},
): void {
  const last = way.length - 1;
  const thick = (i: number) => (typeof r === 'number' ? r : r[i]!);
  const dirs = way.map((_, i) => {
    const a = o.closed ? way[(i + last) % (last + 1)]! : way[Math.max(0, i - 1)]!;
    const b = o.closed ? way[(i + 1) % (last + 1)]! : way[Math.min(last, i + 1)]!;
    return unit(minus(b, a));
  });
  // A side square to the way, carried along it without twisting.
  let u = unit(cross(Math.abs(dirs[0]![1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], dirs[0]!));
  const rings = way.map((p, i): V3[] => {
    const d = dirs[i]!;
    u = unit(along(u, [d, -dot(u, d)]));
    const v = cross(d, u);
    const q = thick(i);
    if (!q) return [p];
    return Array.from({ length: n }, (_, k) => {
      const [c, s] = cosSin(((k + 0.5) * 4) / n);
      return along(p, [u, c * q], [v, s * q * (o.high ?? 1)]);
    });
  });
  if (o.closed) rings.push(rings[0]!);
  if (!o.only) loft(t, rings);
  else
    for (let j = 0; j + 1 < rings.length; j++) {
      const at = (ring: V3[], i: number) => (ring.length === 1 ? ring[0]! : ring[i % n]!);
      for (let i = 0; i < n; i++)
        if (o.only(i))
          quad(t, at(rings[j]!, i), at(rings[j]!, i + 1), at(rings[j + 1]!, i + 1), at(rings[j + 1]!, i));
    }
  if (o.closed || o.open || o.only) return;
  if (rings[0]!.length > 1) cap(t, rings[0]!, times(dirs[0]!, -1));
  if (rings[last]!.length > 1) cap(t, rings[last]!, dirs[last]!);
}

/** A flat ring standing in the upright plane that faces the road, its middle at 0: a wheel's rim, a hoop. */
function hoop(t: Tris, R: number, r: number, half: number, n: number, thin = false): void {
  const at = (q: number, i: number, z: number): V3 => {
    const [c, s] = cosSin(((i + 0.5) * 4) / n);
    return [c * q, s * q, z];
  };
  for (let i = 0; i < n; i++) {
    quad(t, at(R, i, half), at(R, i + 1, half), at(r, i + 1, half), at(r, i, half));
    quad(t, at(R, i + 1, -half), at(R, i, -half), at(r, i, -half), at(r, i + 1, -half));
    if (thin) continue;
    quad(t, at(R, i, half), at(R, i, -half), at(R, i + 1, -half), at(R, i + 1, half));
    quad(t, at(r, i, -half), at(r, i, half), at(r, i + 1, half), at(r, i + 1, -half));
  }
}

/** A round solid, foot and top closed: [radius, y] going up. */
const drum = (t: Tris, line: readonly P2[], n: number, x = 0, z = 0): void =>
  lathe(t, [[0, line[0]![1]], ...line, [0, line[line.length - 1]![1]]], n, x, z);

/** A box with all its edges cut: half its size each way, its middle, and how much is cut. */
function softBox(t: Tris, half: V3, mid: V3, c: number): void {
  const q = (p: V3): V3 => [mid[0] + p[0], mid[1] + p[1], mid[2] + p[2]];
  const signs = [-1, 1] as const;
  for (let a = 0; a < 3; a++) {
    const [b, k] = [(a + 1) % 3, (a + 2) % 3];
    for (const s of signs) {
      const n: V3 = [0, 0, 0];
      n[a] = s;
      const face = (
        [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ] as const
      ).map(([u, v]) => {
        const p: V3 = [0, 0, 0];
        [p[a], p[b], p[k]] = [s * half[a]!, u * (half[b]! - c), v * (half[k]! - c)];
        return q(p);
      });
      cap(t, face, n);
      // The cut edges that run along k, between this face and the next.
      for (const e of signs) {
        const edge = (
          [
            [0, -1],
            [0, 1],
            [1, 1],
            [1, -1],
          ] as const
        ).map(([w, v]) => {
          const p: V3 = [0, 0, 0];
          p[a] = s * (half[a]! - (w ? c : 0));
          p[b] = e * (half[b]! - (w ? 0 : c));
          p[k] = v * (half[k]! - c);
          return q(p);
        });
        const o: V3 = [0, 0, 0];
        [o[a], o[b]] = [s, e];
        cap(t, edge, o);
      }
    }
  }
  for (const x of signs)
    for (const y of signs)
      for (const z of signs) {
        const s: V3 = [x, y, z];
        const p = [0, 1, 2].map((a) => q([0, 1, 2].map((k) => s[k]! * (half[k]! - (k === a ? 0 : c))) as V3));
        cap(t, p, s);
      }
}

/** One of the six ways a face can look: outward, to its right and up, as seen by whoever looks at it. */
interface Way {
  n: V3;
  u: V3;
  v: V3;
}
const way = (n: V3, v: V3 = [0, 1, 0]): Way => ({ n, u: cross(v, n), v });
const FRONT = way([0, 0, -1]);
const BACK = way([0, 0, 1]);
const LEFT = way([1, 0, 0]);
const RIGHT = way([-1, 0, 0]);
const TOP = way([0, 1, 0], [0, 0, 1]);

/** A flat disc facing some way, `out` in front of a place. */
function disc(t: Tris, at: V3, w: Way, r: number, n: number, out = 0): void {
  cap(
    t,
    Array.from({ length: n }, (_, i) => {
      const [c, s] = cosSin(((i + 0.5) * 4) / n);
      return along(at, [w.u, c * r], [w.v, s * r], [w.n, out]);
    }),
    w.n,
  );
}

/** A round pane in its frame on a face that looks any way: it lights up at night like any window. */
function porthole(m: Maker, at: V3, w: Way, r: number, n = 8, framed = true): void {
  const ring = (q: number, out: number) =>
    Array.from({ length: n }, (_, i) => {
      const [c, s] = cosSin(((i + 0.5) * 4) / n);
      return along(at, [w.u, c * q], [w.v, s * q], [w.n, out]);
    });
  m.in('window', () => {
    if (framed)
      nearer(m, 'window_frame', 'frame', (t) =>
        loft(t, [ring(r, 0), ring(r * 0.84, 0.16), ring(r * 0.78, 0.06)]),
      );
    m.part('window_glass', 'glass', (t) => cap(t, ring(framed ? r * 0.78 : r, 0.06), w.n));
  });
}

/** A square pane facing any way: its middle, its size, `out` in front. */
function sheet(t: Tris, at: V3, w: Way, wide: number, high: number, out: number): void {
  const [x, y] = [wide / 2, high / 2];
  const p = (a: number, b: number) => along(at, [w.u, a], [w.v, b], [w.n, out]);
  quad(t, p(-x, -y), p(x, -y), p(x, y), p(-x, y));
}

/** Lamps that aren't windows are lit nine nights in ten under this name, in `shop_glass`. */
const LAMP = 'lobby_lamp';

/** Seven colours the game never repaints, if the recipe chooses them so: red, orange, yellow, green, blue … */
const RAINBOW: readonly Role[] = ['accent', 'wood', 'roof', 'hedge', 'sign', 'wall_alt', 'door'];

// ---------------------------------------------------------------- the big works, that smoke

/**
 * A roof of paper: a giant roll lies along the back of a tall wall, and the sheet runs down from it over the
 * hall and hangs over the front, ruled in lines like a page of an exercise book.
 */
export const paperRoof = piece({
  id: 'tech_paper_roof',
  name: 'Paper-roll roof',
  shelf: 'roofs',
  sits: 'top',
  params: {
    w: size('Width of the walls', 18, 4, 32),
    d: size('Depth of the walls', 16, 6, 32),
    rise: size('Roll above the walls', 7, 2, 14),
    r: size('Roll', 2, 0.75, 4),
    hang: size('Hangs down', 1.5, 0.25, 4),
    lines: count('Ruled lines', 7, 0, 12),
    skin: pick('Paper', SKINS, 'trim'),
    line: pick('Lines', SKINS, 'metal'),
    core: pick('Core', SKINS, 'wood'),
    walls: pick('Walls', WALL_SKINS, 'wall'),
  },
  build(o, m) {
    const r = Math.min(o.r, o.d / 4);
    const front = -o.d / 2;
    const back = o.d / 2;
    const zr = back - r;
    const yr = o.rise + r;
    const [x, wide] = [o.w / 2, o.w / 2 + 0.35];
    /** The underside of the sheet from the roll down to the eaves, `n` straight stretches of it. */
    const swoop = (n: number): P2[] =>
      Array.from({ length: n + 1 }, (_, i) => {
        const k = i / n;
        const [a, b, c] = [(1 - k) * (1 - k), 2 * k * (1 - k), k * k];
        const z = a * (zr - r) + b * (zr - r - o.d * 0.08) + c * front;
        return [z, a * (o.rise + r * 0.6) + b * o.rise * 0.1 + c * 0.1];
      });
    const hem: P2[] = [
      [front - 0.55, -0.15],
      [front - 0.7, -0.15 - o.hang * 0.6],
      [front - 1.1, -0.15 - o.hang],
    ];
    const paper =
      (n: number): Make =>
      (t) => {
        const line = [...swoop(n), ...hem];
        prismX(t, [...line, ...offset(line, -0.22, false).reverse()], -wide, wide);
      };
    const cheeks =
      (n: number): Make =>
      (t) =>
        prismX(
          t,
          [[front, 0], ...swoop(n).slice(0, -1).reverse(), [back, o.rise + r * 0.6], [back, 0]],
          -x,
          x,
        );
    drawn(m, 'wall', o.walls, cheeks(7), undefined, cheeks(3));
    drawn(m, 'paper', o.skin, paper(7), undefined, paper(3));
    const roll =
      (n: number): Make =>
      (t) =>
        spun(
          t,
          'x',
          [
            [0, -wide],
            [r, -wide],
            [r, wide],
            [0, wide],
          ],
          n,
          [0, yr, zr],
        );
    drawn(m, 'paper_roll', o.skin, roll(14), roll(10), roll(6));
    nearer(m, 'roll_core', o.core, (t) =>
      spun(
        t,
        'x',
        [
          [0, -wide - 0.3],
          [r * 0.4, -wide - 0.3],
          [r * 0.4, wide + 0.3],
          [0, wide + 0.3],
        ],
        8,
        [0, yr, zr],
      ),
    );
    // The end of the sheet as it goes round the roll, seen on both its ends.
    fine(m, o.line, (t) => {
      for (const s of [-1, 1])
        put(
          t,
          made((q) => hoop(q, r * 0.78, r * 0.7, 0.05, 10, true)),
          [s * wide, yr, zr],
          0,
          1,
        );
    });
    if (o.lines)
      nearer(m, 'line', o.line, (t) => {
        const top = offset(swoop(7), -0.27, false);
        for (let k = 0; k < o.lines; k++) {
          // How far along the sheet, in stretches of it.
          const s = ((k + 0.5) / o.lines) * 7;
          const i = Math.min(6, Math.floor(s));
          const at = (f: number): P2 => {
            const [p, q] = [top[i]!, top[i + 1]!];
            return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
          };
          const f = Math.min(0.88, Math.max(0.04, s - i));
          const [a, b] = [at(f), at(f + 0.08)];
          quad(t, [-wide, a[1], a[0]], [wide, a[1], a[0]], [wide, b[1], b[0]], [-wide, b[1], b[0]]);
        }
      });
  },
  host(o) {
    // The walls under it, and what the sheet hangs in front of.
    const t: Tris = [];
    box(t, -99, 99, -9, 0, -(o.d as number) / 2, 99);
    return t;
  },
});

const POSES = ['standing', 'lying', 'half sunk'] as const;

/** A barrel of staves and hoops: on its foot, on its side, or half sunk in the ground and big enough to work in. */
export const barrel = piece({
  id: 'tech_barrel',
  name: 'Giant barrel',
  shelf: 'industry',
  sits: 'ground',
  params: {
    r: size('Radius', 1, 0.5, 10),
    l: size('Length', 2.5, 1, 28),
    pose: pick('It is', POSES, 'standing'),
    hoops: count('Hoops', 2, 0, 6),
    skin: pick('Staves', SKINS, 'wood'),
    second: pick('Every other stave', SKINS, 'wood'),
    hoop: pick('Hoops’ colour', SKINS, 'metal'),
    cork: yes('Cork on top', false),
  },
  build(o, m) {
    const { r, l } = o;
    const bulge = Math.min(r * 0.2, l * 0.12);
    const wide = (s: number) => r - bulge * s * s; // s: −1 at one end, 1 at the other
    const spans = l > 6 ? 5 : 3;
    const line = (k: number): P2[] =>
      Array.from({ length: k + 1 }, (_, i) => [wide((2 * i) / k - 1), (l * i) / k]);
    const lip = Math.min(0.35, r * 0.12);
    const inset = Math.min(0.3, l * 0.08);
    const hoops = Array.from({ length: o.hoops }, (_, i) => {
      // In pairs from the ends inward, as a cooper drives them on.
      const s = o.hoops === 1 ? 0 : -0.84 + (1.68 * i) / (o.hoops - 1);
      return ((s + 1) / 2) * l;
    });
    const hw = Math.min(0.5, l * 0.06);
    const at = (y: number) => wide((2 * y) / l - 1);

    if (o.pose !== 'half sunk') {
      const n = r > 2 ? 12 : 8;
      const lie = o.pose === 'lying';
      const pose =
        (make: Make): Make =>
        (t) =>
          lie ? put(t, made(make), [0, r, -l / 2], 1) : make(t);
      const whole =
        (k: number, sides: number): Make =>
        (t) => {
          const p = line(k);
          const e = p[0]![0];
          lathe(
            t,
            [
              [0, inset],
              [e - lip, inset],
              [e - lip, 0],
              ...p,
              [e - lip, l],
              [e - lip, l - inset],
              [0, l - inset],
            ],
            sides,
          );
        };
      drawn(
        m,
        'barrel',
        o.skin,
        pose(whole(spans, n)),
        undefined,
        // (One as big as a person is a pixel there.)
        r < 1.5 ? null : pose((t) => drum(t, line(2), 6)),
      );
      nearer(
        m,
        'barrel_hoop',
        o.hoop,
        pose((t) => {
          for (const y of hoops)
            lathe(
              t,
              [
                [at(y - hw / 2) - 0.05, y - hw / 2],
                [at(y) + 0.08, y - hw / 2],
                [at(y) + 0.08, y + hw / 2],
                [at(y + hw / 2) - 0.05, y + hw / 2],
              ],
              n,
            );
        }),
      );
      return;
    }

    // Half sunk: its middle a third of its radius up, so its sides lean in a little at the ground.
    const up = r * 0.35;
    const n = 12;
    const ring = (q: number, z: number, k = n): V3[] => {
      // From the ground on its left over the top to the ground on its right.
      const from = -asin(Math.min(1, up / q)) / (Math.PI / 2);
      return Array.from({ length: k + 1 }, (_, i): V3 => {
        const [c, s] = cosSin(from + ((2 - from * 2) * i) / k);
        return [c * q, i === 0 || i === k ? 0 : up + s * q, z];
      });
    };
    const zs = (k: number) => Array.from({ length: k + 1 }, (_, i) => -l / 2 + (l * i) / k);
    const rings = (k: number, sides: number) => zs(k).map((z) => ring(wide((2 * z) / l), z, sides));
    const skin = (t: Tris, k: number, sides: number, only: (i: number) => boolean) => {
      const all = rings(k, sides);
      for (let j = 0; j < k; j++)
        for (let i = 0; i < sides; i++)
          if (only(i)) quad(t, all[j]![i]!, all[j]![i + 1]!, all[j + 1]![i + 1]!, all[j + 1]![i]!);
    };
    const same = o.second === o.skin;
    drawn(
      m,
      'barrel',
      o.skin,
      (t) => skin(t, spans, n, (i) => same || i % 2 === 0),
      undefined,
      (t) => skin(t, 2, 6, () => true),
    );
    if (!same) nearer(m, 'barrel_stave', o.second, (t) => skin(t, spans, n, (i) => i % 2 === 1));
    const end =
      (s: number, sides: number, flat: boolean): Make =>
      (t) => {
        const q = wide(1);
        const z = (s * l) / 2;
        if (flat) return cap(t, ring(q, z, sides), [0, 0, s]);
        const [a, b, c] = [ring(q, z), ring(q - lip, z), ring(q - lip, z - s * inset)];
        for (let i = 0; i < n; i++)
          for (const [p, e] of [
            [a, b],
            [b, c],
          ] as const)
            if (s > 0) quad(t, p[i]!, p[i + 1]!, e[i + 1]!, e[i]!);
            else quad(t, p[i + 1]!, p[i]!, e[i]!, e[i + 1]!);
        cap(t, c, [0, 0, s]);
      };
    for (const s of [-1, 1]) drawn(m, 'barrel_end', o.skin, end(s, n, false), undefined, end(s, 6, true));
    drawn(
      m,
      'barrel_hoop',
      o.hoop,
      (t) => {
        for (const y of hoops) {
          const [z0, z1] = [y - l / 2 - hw / 2, y - l / 2 + hw / 2];
          const q = at(y) + 0.12;
          const [a, b, c, d] = [ring(q - 0.2, z0), ring(q, z0), ring(q, z1), ring(q - 0.2, z1)];
          for (const [p, e] of [
            [a, b],
            [b, c],
            [c, d],
          ] as const)
            for (let i = 0; i < n; i++) quad(t, p[i]!, p[i + 1]!, e[i + 1]!, e[i]!);
        }
      },
      undefined,
      (t) => {
        // (Two, over the plainer barrel: its hoops are what tell it from a hill.)
        for (const s of o.hoops ? [-1, 1] : []) {
          const z = s * l * 0.27;
          const q = r - bulge * 0.54 + 0.12;
          const [b, c] = [ring(q, z - hw * 0.8, 6), ring(q, z + hw * 0.8, 6)];
          for (let i = 0; i < 6; i++) quad(t, b[i]!, b[i + 1]!, c[i + 1]!, c[i]!);
        }
      },
    );
    if (o.cork)
      drawn(
        m,
        'cork',
        o.hoop,
        (t) =>
          put(
            t,
            made((q) =>
              drum(
                q,
                [
                  [r * 0.16, 0],
                  [r * 0.14, r * 0.2],
                ],
                8,
              ),
            ),
            [0, up + r - 0.15, 0],
          ),
        undefined,
        null,
      );
  },
});

/** A fish in a tin, its head to the front: laid on something at height 0. */
function fishInto(m: Maker, x: number, y: number, l: number, r: number, skin: Role, tail: Role): void {
  const shape: P2[] = [
    [0, 0],
    [0.62, 0.07],
    [1, 0.22],
    [0.95, 0.5],
    [0.5, 0.78],
    [0.2, 0.88],
  ];
  const body =
    (line: readonly P2[], n: number): Make =>
    (t) =>
      tube(
        t,
        line.map(([, k]): V3 => [x, y, -l / 2 + k * l]),
        line.map(([q]) => q * r),
        n,
        { high: 0.72 },
      );
  drawn(
    m,
    'fish',
    skin,
    body(shape, 7),
    undefined,
    body(
      [
        [0, 0],
        [1, 0.25],
        [0.3, 0.88],
      ],
      4,
    ),
  );
  nearer(m, 'fish_tail', tail, (t) => {
    const [a, b] = [l / 2 - l * 0.14, l / 2];
    prismY(
      t,
      [
        [x - r * 0.16, a],
        [x + r * 0.16, a],
        [x + r * 0.85, b],
        [x, b - l * 0.045],
        [x - r * 0.85, b],
      ],
      y - 0.12,
      y + 0.14,
    );
  });
  fine(m, 'trim', (t) => {
    for (const s of [-1, 1])
      ball(t, [x + s * r * 0.55, y + r * 0.4, -l / 2 + l * 0.115], [r * 0.2, r * 0.2, r * 0.2], 5, 2);
  });
  fine(m, 'door', (t) => {
    for (const s of [-1, 1])
      ball(t, [x + s * r * 0.6, y + r * 0.5, -l / 2 + l * 0.108], [r * 0.12, r * 0.12, r * 0.12], 4, 2);
  });
}

/** A tin of sardines as big as a works, its lid rolled back on its key. */
export const sardineTin = piece({
  id: 'tech_sardine_tin',
  name: 'Tin of sardines',
  shelf: 'industry',
  sits: 'ground',
  params: {
    w: size('Width', 18, 6, 28),
    d: size('Depth', 24, 8, 30),
    h: size('Height', 7, 3, 12),
    fish: count('Fish', 5, 1, 7),
    r: size('Round corners', 3, 0.5, 6),
    skin: pick('Tin', SKINS, 'metal'),
    label: pick('Label', SKINS, 'wall'),
    second: pick('Fish’s colour', SKINS, 'accent'),
    tail: pick('Tails', SKINS, 'trim'),
    oil: pick('In the tin', SKINS, 'wood'),
  },
  build(o, m) {
    const { w, d, h } = o;
    const r = Math.min(o.r, w / 3, d / 3);
    const line = (k: number) => softRect(w, d, r, k);
    const deep = 0.9;
    drawn(
      m,
      'tin',
      o.skin,
      (t) => prismY(t, line(3), 0, h - deep, { open: 'both' }),
      undefined,
      (t) => prismY(t, line(1), 0, h - deep, { open: 'both' }),
    );
    // The bead round its top, and the inside down to the oil.
    drawn(
      m,
      'tin_rim',
      o.skin,
      (t) =>
        sweep(t, line(3), [
          [0, h - deep],
          [0.45, h - 0.75],
          [0.45, h - 0.1],
          [0, h],
          [-0.35, h - 0.1],
          [-0.35, h - deep],
        ]),
      undefined,
      (t) =>
        sweep(t, line(1), [
          [0, h - deep],
          [0.35, h],
          [-0.35, h],
          [-0.35, h - deep],
        ]),
    );
    drawn(
      m,
      'oil',
      o.oil,
      (t) =>
        cap(
          t,
          offset(plan(line(3)), -0.35).map(([x, z]): V3 => [x, h - deep, z]),
          [0, 1, 0],
        ),
      undefined,
      (t) =>
        cap(
          t,
          offset(plan(line(1)), -0.35).map(([x, z]): V3 => [x, h - deep, z]),
          [0, 1, 0],
        ),
    );
    const [y0, y1] = [h * 0.16, h - deep - h * 0.08];
    drawn(
      m,
      'wall',
      o.label,
      (t) =>
        sweep(t, line(3), [
          [0, y0],
          [0.12, y0 + 0.05],
          [0.12, y1 - 0.05],
          [0, y1],
        ]),
      undefined,
      (t) =>
        sweep(t, line(1), [
          [0.12, y0],
          [0.12, y1],
        ]),
    );
    // The fish, side by side, and the lid behind them.
    const roll = Math.min(1.7, d * 0.08);
    const room = w - 1.6;
    const apart = room / o.fish;
    const long = d - roll * 2 - 2.2;
    m.at({ at: [0, 0, -(roll + 0.3)] }, () => {
      for (let i = 0; i < o.fish; i++)
        fishInto(m, -room / 2 + apart * (i + 0.5), h - 0.55, long, apart * 0.47, o.second, o.tail);
    });
    const [zr, yr] = [d / 2 - roll - 0.1, h + roll * 0.85];
    const x = w / 2 - r * 0.55;
    const scroll =
      (n: number): Make =>
      (t) =>
        spun(
          t,
          'x',
          [
            [0, -x],
            [roll, -x],
            [roll, x],
            [0, x],
          ],
          n,
          [0, yr, zr],
        );
    drawn(m, 'tin_lid', o.skin, scroll(12), scroll(8), scroll(6));
    nearer(m, 'tin_key', o.oil, (t) => {
      const e = x + 0.9;
      spun(
        t,
        'x',
        [
          [0, -e],
          [roll * 0.24, -e],
          [roll * 0.24, -x + 0.1],
          [0, -x + 0.1],
        ],
        6,
        [0, yr, zr],
      );
      put(
        t,
        made((q) => hoop(q, roll * 1.05, roll * 0.68, 0.2, 10)),
        [e + 0.05, yr + roll * 1.1, zr],
        0,
        1,
      );
      spun(
        t,
        'x',
        [
          [0, x - 0.1],
          [roll * 0.24, x - 0.1],
          [roll * 0.24, e],
          [0, e],
        ],
        6,
        [0, yr, zr],
      );
    });
  },
});

/** A roof of tiles as big as boats: half pipes in rows down both its slopes, each row lapped over the next. */
export const bigTiles = piece({
  id: 'tech_big_tiles',
  name: 'Roof of giant tiles',
  shelf: 'roofs',
  sits: 'top',
  params: {
    w: size('Along the ridge', 18, 4, 32),
    d: size('Across', 14, 4, 32),
    rise: size('Rise', 4, 1, 9),
    n: count('Tiles along', 7, 2, 12),
    rows: count('Rows', 2, 1, 4),
    eave: size('Eaves', 0.5, 0, 1.5, 0.05),
    skin: pick('Tiles', SKINS, 'roof'),
    second: pick('Every other tile', SKINS, 'roof'),
    ends: pick('End walls', WALL_SKINS, 'wall'),
  },
  build(o, m) {
    const D = o.d / 2;
    const k = o.rise / D;
    const l = hypot(D, o.rise);
    /** Down the slope from the ridge (s in metres), out from it, along the ridge. */
    const at = (side: number, x: number, s: number, out: number): V3 => [
      x,
      o.rise - (s * o.rise) / l + (out * D) / l,
      side * ((s * D) / l + (out * o.rise) / l),
    ];
    const long = l * (1 + o.eave / D);
    m.part('gable', o.ends, (t) =>
      prismX(
        t,
        [
          [-D, 0],
          [0, o.rise],
          [D, 0],
        ],
        -o.w / 2,
        o.w / 2,
      ),
    );
    const wide = o.w / o.n;
    const a = wide / 2;
    const high = Math.min(a * 0.85, 1.1);
    const flats = 4;
    /** One tile from s0 down to s1, a little wider and higher at its foot. */
    const tile = (t: Tris, side: number, x: number, s0: number, s1: number, n: number) => {
      const ring = (s: number, q: number) =>
        Array.from({ length: n + 1 }, (_, i) => {
          const [c, h] = cosSin((2 * i) / n);
          return at(side, x + c * a * q, s, h * high * q);
        });
      const [p, q] = [ring(s0, 0.82), ring(s1, 1)];
      for (let i = 0; i < n; i++)
        if (side > 0) quad(t, p[i]!, p[i + 1]!, q[i + 1]!, q[i]!);
        else quad(t, p[i + 1]!, p[i]!, q[i]!, q[i + 1]!);
      const down = minus(at(side, 0, 1, 0), at(side, 0, 0, 0));
      cap(t, q, down);
      cap(t, p, times(down, -1));
    };
    // What the tiles lie on.
    m.part('roof', o.skin, (t) => {
      const thick = 0.18;
      const line: P2[] = [-1, 1].flatMap((s) => {
        const [p, q] = [at(s, 0, long, 0.02), at(s, 0, long, -thick)];
        return s < 0
          ? [[q[2], q[1]] as P2, [p[2], p[1]] as P2, [0, o.rise + 0.05] as P2]
          : [[p[2], p[1]] as P2, [q[2], q[1]] as P2];
      });
      prismX(t, [...line, [0, o.rise - thick * 1.2]], -o.w / 2 - 0.25, o.w / 2 + 0.25);
    });
    for (const odd of [0, 1]) {
      const all =
        (n: number, rows: number, from = 0): Make =>
        (t) => {
          for (const side of [-1, 1])
            for (let i = odd; i < o.n; i += 2)
              for (let j = from; j < rows; j++) {
                const s0 = Math.max(0.25, (long * j) / rows - 0.35);
                tile(t, side, -o.w / 2 + wide * (i + 0.5), s0, (long * (j + 1)) / rows, n);
              }
        };
      if (odd && o.n < 2) continue;
      drawn(m, 'big_tile', odd ? o.second : o.skin, all(flats, o.rows), all(flats, 1), all(2, 1));
    }
    // The ridge tiles.
    const ridge =
      (n: number): Make =>
      (t) =>
        prismX(
          t,
          [
            ...arc(0.75, 0, 2, n, 0, o.rise),
            [-0.75, o.rise - 0.75 * k - 0.1],
            [0, o.rise - 0.2],
            [0.75, o.rise - 0.75 * k - 0.1],
          ],
          -o.w / 2 - 0.4,
          o.w / 2 + 0.4,
        );
    drawn(m, 'ridge', o.second, ridge(4), undefined, ridge(2));
  },
});

/** The drum of a cement mixer, striped like a sweet and big enough to live in, tipped up with its mouth to the front. */
export const mixerDrum = piece({
  id: 'tech_mixer_drum',
  name: 'Giant cement mixer',
  shelf: 'industry',
  sits: 'top',
  params: {
    r: size('Radius', 4.5, 1, 7),
    l: size('Length', 11, 3, 18),
    up: size('Middle above its foot', 5, 1, 14),
    lean: size('Lean', 0.35, 0, 0.7, 0.05),
    skin: pick('Colour', SKINS, 'accent'),
    second: pick('Stripes', SKINS, 'trim'),
    frame: pick('Frame', SKINS, 'metal'),
  },
  build(o, m) {
    const { r, l } = o;
    const up = Math.max(o.up, r * 0.55 + l * 0.25);
    const shape: P2[] = [
      [0.5, -0.5],
      [0.78, -0.38],
      [0.94, -0.26],
      [1, -0.14],
      [1, -0.02],
      [0.92, 0.12],
      [0.76, 0.26],
      [0.52, 0.42],
      [0.58, 0.5],
    ];
    const line = shape.map(([q, k]): P2 => [q * r, k * l]);
    // Its own length goes up and to the front.
    const set = (t: Tris, from: Tris) => put(t, from, [0, up, 0], -(1 - o.lean));
    const n = 12;
    const rings = line.map(([q, y], j) =>
      Array.from({ length: n }, (_, i): V3 => {
        // (Each ring a little further round than the last, so the stripes wind.)
        // (To its flats, as `lathe` measures.)
        const [c, s] = cosSin(((i + 0.5 + j * 0.5) * 4) / n).map((k) => (k * q) / cosSin(2 / n)[0]) as P2;
        return [c, y, -s];
      }),
    );
    const flights =
      (odd: number): Make =>
      (t) => {
        const one: Tris = [];
        for (let j = 0; j + 1 < rings.length; j++)
          for (let i = 0; i < n; i++)
            if (Math.floor((i % 4) / 2) === odd)
              quad(
                one,
                rings[j]![(i + 1) % n]!,
                rings[j + 1]![(i + 1) % n]!,
                rings[j + 1]![i]!,
                rings[j]![i]!,
              );
        if (!odd) cap(one, rings[0]!, [0, -1, 0]);
        set(t, one);
      };
    const plain: Make = (t) =>
      set(
        t,
        made((q) => drum(q, [line[0]!, line[2]!, line[4]!, line[7]!], 8)),
      );
    drawn(m, 'mixer_drum', o.skin, flights(0), undefined, plain);
    drawn(m, 'mixer_stripe', o.second, flights(1), undefined, null);
    // Its mouth: a lip, and the dark inside.
    nearer(m, 'mixer_mouth', o.frame, (t) =>
      set(
        t,
        made((q) => {
          const [a, y] = line[line.length - 1]!;
          lathe(
            q,
            [
              [a, y],
              [a, y + 0.3],
              [a * 0.8, y + 0.3],
              [a * 0.6, y - l * 0.1],
              [0, y - l * 0.12],
            ],
            n,
          );
        }),
      ),
    );
    // The ring it turns on, and the frame that holds it up by both sides.
    nearer(m, 'mixer_ring', o.frame, (t) =>
      set(
        t,
        made((q) =>
          lathe(
            q,
            [
              [r * 0.93, -l * 0.08],
              [r * 1.1, -l * 0.07],
              [r * 1.1, l * 0.01],
              [r * 0.93, l * 0.02],
              [r * 0.93, -l * 0.08],
            ],
            n,
          ),
        ),
      ),
    );
    for (const s of [-1, 1])
      m.part('mixer_leg', o.frame, (t) => {
        const x = s * (r * 1.1 + 0.35);
        const foot = Math.min(r * 0.75, up * 0.8);
        prismX(
          t,
          [
            [-foot, 0],
            [-foot + 1, 0],
            [0, up - 1.1],
            [foot - 1, 0],
            [foot, 0],
            [0.55, up + 0.5],
            [-0.55, up + 0.5],
          ].map(([z, y]): P2 => [z!, y!]),
          x - 0.35,
          x + 0.35,
        );
      });
  },
});

/** A belt that climbs from the yard to wherever its load is wanted, under a little roof, on legs. */
export const conveyor = piece({
  id: 'tech_conveyor',
  name: 'Climbing conveyor',
  shelf: 'industry',
  sits: 'ground',
  params: {
    l: size('Length along the ground', 10, 2, 28),
    low: size('Its foot above the ground', 1, 0.5, 12),
    high: size('Its head above the ground', 8, 0.75, 24),
    w: size('Width', 1.75, 0.75, 4),
    legs: count('Legs', 2, 1, 5),
    hood: yes('Roof', true),
    skin: pick('Colour', SKINS, 'metal'),
    second: pick('Roof’s colour', SKINS, 'awning'),
  },
  build(o, m) {
    const [z0, z1] = [-o.l / 2, o.l / 2];
    const y = (z: number) => o.low + ((o.high - o.low) * (z - z0)) / o.l;
    const x = o.w / 2;
    const e = 0.45;
    m.part('conveyor', o.skin, (t) =>
      prismX(
        t,
        [
          [z0, y(z0) - e],
          [z1, y(z1) - e],
          [z1, y(z1)],
          [z0, y(z0)],
        ],
        -x,
        x,
      ),
    );
    if (o.hood) {
      const [a, b] = [z0 + o.l * 0.22, z1];
      m.part('conveyor_hood', o.second, (t) => {
        const ring = (z: number): V3[] =>
          (
            [
              [x + 0.15, 0],
              [x + 0.15, 0.9],
              [0, 1.6],
              [-x - 0.15, 0.9],
              [-x - 0.15, 0],
            ] as P2[]
          ).map(([p, q]) => [p, y(z) + q - 0.05, z]);
        const [p, q] = [ring(a), ring(b)];
        loft(t, [p, q]);
        cap(t, p, [0, 0, -1]);
        cap(t, q, [0, 0, 1]);
      });
    }
    for (let i = 0; i < o.legs; i++) {
      const z = z0 + (o.l * (i + 0.7)) / (o.legs + 0.2);
      const top = y(z) - e;
      if (top < 0.6) continue;
      m.part('conveyor_leg', o.skin, (t) => {
        for (const s of [-1, 1])
          box(t, s * (x - 0.2) - 0.18, s * (x - 0.2) + 0.18, 0, top + 0.1, z - 0.18, z + 0.18, ['y-']);
      });
    }
  },
  host(o) {
    // The ground, and the belt its legs run up into.
    const t = wallAndGround();
    t.length = 0;
    box(t, -99, 99, -2, 0, -99, 99);
    const l = (o.l as number) / 2;
    const [a, b] = [o.low as number, o.high as number];
    const top = (z: number) => a + ((b - a) * (z + l)) / (2 * l);
    prismX(
      t,
      [
        [-l, top(-l) - 0.45],
        [l, top(l) - 0.45],
        [l, top(l)],
        [-l, top(-l)],
      ],
      -(o.w as number) / 2,
      (o.w as number) / 2,
    );
    return t;
  },
});

/**
 * A ship being built: her bow and her bridge are done, painted and smoking, while her stern is still a row of
 * bare ribs. Her bow is to the right, seen from the road.
 */
export const ship = piece({
  id: 'tech_ship',
  name: 'Ship on the stocks',
  shelf: 'industry',
  sits: 'ground',
  params: {
    l: size('Length', 28, 8, 30),
    b: size('Breadth', 8, 3, 12),
    h: size('Height of the deck', 8, 3, 14),
    bare: count('Ribs still bare', 4, 0, 7),
    smokes: yes('Funnel smokes', true),
    skin: pick('Hull', SKINS, 'metal'),
    second: pick('Below the water', SKINS, 'accent'),
    deck: pick('Bridge', SKINS, 'trim'),
    funnel: pick('Funnel', SKINS, 'awning'),
    rib: pick('Ribs', SKINS, 'wood'),
  },
  build(o, m) {
    const { l, b, h } = o;
    const up = 0.75; // the blocks under her keel
    const water = up + (h - up) * 0.42;
    /** How broad she is and how high her deck, from her stern (0) to her bow (1). */
    const broad = (k: number) => (k < 0.55 ? 0.86 + 0.25 * k : 1 - 2.1 * (k - 0.55) * (k - 0.55) * 2.2);
    const sheer = (k: number) => h + (k > 0.6 ? (k - 0.6) * (k - 0.6) * h * 1.3 : 0);
    const x = (k: number) => l / 2 - k * l;
    const plated = o.bare ? 0.3 : 0;
    // Half of a station: foot, turn of the bilge, waterline, deck. The stem leans forward with height.
    const half = (k: number): V3[] => {
      const w = (Math.max(0, broad(k)) * b) / 2;
      const rake = (y: number) => (k > 0.88 ? ((h - y) / h) * l * 0.075 * ((k - 0.88) / 0.12) : 0);
      const p = (q: number, y: number): V3 => [x(k) + rake(y), y, q];
      return [p(w * 0.5, up), p(w * 0.92, up + (water - up) * 0.45), p(w, water), p(w * 1.04, sheer(k))];
    };
    const bow = (): V3[] =>
      [up, up + (water - up) * 0.45, water, sheer(1)].map((y): V3 => [
        x(1) + ((h - Math.min(y, h)) / h) * l * 0.075,
        y,
        0,
      ]);
    const strake =
      (ks: number[], from: number, to: number): Make =>
      (t) => {
        const st = [...ks.map(half), bow()];
        for (const s of [-1, 1])
          for (let j = 0; j + 1 < st.length; j++)
            for (let i = from; i < to; i++) {
              const p = (r: V3[], q: number): V3 => [r[q]![0], r[q]![1], r[q]![2] * s];
              const [a, c, d, e] = [p(st[j]!, i), p(st[j + 1]!, i), p(st[j + 1]!, i + 1), p(st[j]!, i + 1)];
              if (s > 0) quad(t, a, e, d, c);
              else quad(t, a, c, d, e);
            }
      };
    const ks = [plated, 0.5, 0.72, 0.88];
    const few = [plated, 0.72];
    const across = (r: V3[], i: number): [V3, V3] => [r[i]!, [r[i]![0], r[i]![1], -r[i]![2]]];
    const keel =
      (of: number[]): Make =>
      (t) => {
        strake(of, 0, 2)(t);
        const st = [...of.map(half), bow()];
        for (let j = 0; j + 1 < st.length; j++) {
          const [[a, c], [d, e]] = [across(st[j]!, 0), across(st[j + 1]!, 0)];
          quad(t, a, d, e, c);
        }
      };
    const above =
      (of: number[]): Make =>
      (t) => {
        strake(of, 2, 3)(t);
      };
    const decks =
      (of: number[]): Make =>
      (t) => {
        const st = [...of.map(half), bow()];
        for (let j = 0; j + 1 < st.length; j++) {
          const [[a, c], [d, e]] = [across(st[j]!, 3), across(st[j + 1]!, 3)];
          quad(t, a, c, e, d);
        }
      };
    drawn(m, 'hull', o.second, keel(ks), undefined, keel(few));
    drawn(m, 'hull', o.skin, above(ks), undefined, above(few));
    drawn(m, 'ship_deck', o.rib, decks(ks), undefined, decks(few));
    const bulkhead = half(plated);
    m.part('bulkhead', o.skin, (t) => {
      cap(t, [...bulkhead, ...bulkhead.map(([a, y, z]): V3 => [a, y, -z]).reverse()], [1, 0, 0]);
    });
    // A pale line along her side, and an anchor's eye at her bow.
    fine(m, o.deck, (t) => {
      const st = ks.slice(0, 3).map(half);
      for (const s of [-1, 1])
        for (let j = 0; j + 1 < st.length; j++) {
          const at = (r: V3[], k: number): V3 => {
            const [p, q] = [r[2]!, r[3]!];
            return [p[0], p[1] + (q[1] - p[1]) * k, s * (p[2] + (q[2] - p[2]) * k + 0.05)];
          };
          const [a, c, d, e] = [
            at(st[j]!, 0.72),
            at(st[j + 1]!, 0.72),
            at(st[j + 1]!, 0.84),
            at(st[j]!, 0.84),
          ];
          if (s > 0) quad(t, a, e, d, c);
          else quad(t, a, c, d, e);
        }
    });

    // The ribs of the stern, a keel under them, and the planks that hold them.
    for (let i = 0; i < o.bare; i++) {
      const k = (plated * (i + 0.15)) / o.bare;
      const [p1, p2, p3, p4] = half(k) as [V3, V3, V3, V3];
      const out: P2[] = [
        [p1[2], p1[1]],
        [p2[2], p2[1]],
        [p3[2], p3[1]],
        [p4[2], p4[1]],
      ];
      const line: P2[] = [...out.map(([z, y]): P2 => [-z, y]).reverse(), ...out];
      const q = Math.min(0.4, b * 0.08);
      const inner = offset(line, q, false);
      const rib = area(line, inner);
      const wide = Math.min(0.5, l * 0.02);
      drawn(
        m,
        'ship_rib',
        o.rib,
        (t) => prismX(t, rib, x(k) - wide / 2, x(k) + wide / 2),
        undefined,
        (t) => {
          const w = p3[2];
          for (const s of [-1, 1])
            box(t, x(k) - wide / 2, x(k) + wide / 2, up, h, s * w - 0.25, s * w + 0.25, ['y-']);
        },
      );
    }
    if (o.bare) {
      m.part('ship_keel', o.rib, (t) =>
        box(t, x(plated) - 0.1, x(0), up - 0.25, up + 0.35, -b * 0.08, b * 0.08),
      );
      const [r0, r1] = [half(0), half(plated)];
      nearer(m, 'ship_plank', o.skin, (t) => {
        for (const s of [-1, 1]) {
          const at = (r: V3[], i: number, e: number): V3 => [r[i]![0], r[i]![1] - e, s * (r[i]![2] + 0.06)];
          rod(t, at(r0, 3, 0.35), at(r1, 3, 0.35), 0.22);
          rod(t, at(r0, 2, 0), at(r1, 2, 0), 0.22);
        }
      });
    }

    // Her bridge, two storeys of it, and the funnel.
    const [bx, bw] = [x(0.6), b * 0.62];
    const top = sheer(0.6);
    const storey = Math.min(2.6, h * 0.32);
    const long = l * 0.24;
    m.part('ship_bridge', o.deck, (t) =>
      box(t, bx - long / 2, bx + long / 2, top - 0.2, top + storey, -bw / 2, bw / 2),
    );
    m.part('ship_bridge', o.deck, (t) =>
      box(t, bx - long * 0.46, bx + long * 0.12, top + storey, top + storey * 1.9, -bw * 0.4, bw * 0.4, [
        'y-',
      ]),
    );
    const glass = (at: V3, w: Way, n: number, apart: number, high: number) => {
      const step = w.u;
      const pane = Math.min(1.5, apart * 0.84);
      for (let i = 0; i < n; i++)
        m.in('window', () =>
          m.part('window_glass', 'glass', (t) =>
            sheet(t, along(at, [step, (i - (n - 1) / 2) * apart]), w, pane, high, 0.06),
          ),
        );
    };
    for (const s of [FRONT, BACK]) {
      glass([bx, top + storey * 0.55, (s.n[2] * bw) / 2], s, 4, long * 0.235, storey * 0.42);
      glass([bx - long * 0.17, top + storey * 1.48, s.n[2] * bw * 0.4], s, 2, long * 0.25, storey * 0.4);
    }
    glass([bx - long / 2, top + storey * 0.55, 0], RIGHT, 2, bw * 0.4, storey * 0.42);
    glass([bx - long * 0.46, top + storey * 1.48, 0], RIGHT, 2, bw * 0.36, storey * 0.4);
    const [fx, fr] = [bx + long * 0.32, b * 0.15];
    const [f0, f1] = [top + storey - 0.2, top + storey * 1.9 + h * 0.36];
    drawn(
      m,
      o.smokes ? 'smoke_stack' : 'funnel',
      o.funnel,
      (t) =>
        drum(
          t,
          [
            [fr, f0],
            [fr * 0.92, f1],
          ],
          8,
          fx,
        ),
      undefined,
      (t) =>
        drum(
          t,
          [
            [fr, f0],
            [fr * 0.92, f1],
          ],
          5,
          fx,
        ),
    );
    nearer(m, 'funnel_band', o.deck, (t) => {
      const y = f0 + (f1 - f0) * 0.62;
      lathe(
        t,
        [
          [fr * 0.93, y],
          [fr * 1.06, y],
          [fr * 1.05, y + (f1 - f0) * 0.16],
          [fr * 0.9, y + (f1 - f0) * 0.16],
        ],
        8,
        fx,
      );
    });

    // Blocks under her keel, and props to hold her up.
    nearer(m, 'keel_block', o.rib, (t) => {
      for (let i = 0; i < 6; i++) {
        const q = x(0.06 + i * 0.15);
        box(t, q - 0.4, q + 0.4, 0, up, -b * 0.16, b * 0.16, ['y-']);
      }
    });
    nearer(m, 'ship_prop', o.rib, (t) => {
      for (const s of [-1, 1])
        for (const k of [0.1, 0.36, 0.56, 0.74]) {
          const p = half(k)[2]!;
          rod(t, [x(k), 0.05, s * (p[2] + h * 0.22)], [x(k), water, s * (p[2] - 0.1)], 0.16);
        }
    });
  },
});

/** A band between two lines that run the same way, as one outline. */
function area(a: readonly P2[], b: readonly P2[]): P2[] {
  return [...a, ...[...b].reverse()];
}

/** A tuba standing on its foot, its bell to the sky: a brass works' chimney. Smoke puffs out of it. */
export const tuba = piece({
  id: 'tech_tuba',
  name: 'Giant tuba',
  shelf: 'industry',
  sits: 'ground',
  params: {
    h: size('Height', 16, 4, 26),
    smokes: yes('It smokes', true),
    skin: pick('Brass', SKINS, 'accent'),
    second: pick('Valves', SKINS, 'trim'),
    dark: pick('Inside its bell', SKINS, 'wood'),
  },
  build(o, m) {
    const u = o.h / 16;
    const foot = 0.6 * u;
    // Its bell, from the bend at the bottom up to the rim.
    const shape: P2[] = [
      [0.85, 3.2],
      [1.1, 7],
      [1.55, 10.6],
      [2.4, 13.4],
      [3.9, 15.5],
      [4, 16],
    ];
    const bell =
      (line: readonly P2[], n: number): Make =>
      (t) =>
        lathe(
          t,
          [
            [0, 3 * u],
            ...line.map(([r, y]): P2 => [r * u, y * u]),
            [3.7 * u, 16 * u],
            [2 * u, 13.6 * u],
            [0, 13 * u],
          ],
          n,
        );
    drawn(m, o.smokes ? 'smoke_stack' : 'tuba_bell', o.skin, bell(shape, 12), undefined, (t) =>
      lathe(
        t,
        [
          [0.9 * u, 3 * u],
          [1.5 * u, 10.4 * u],
          [3.9 * u, 15.6 * u],
          [0, 15.6 * u],
        ],
        7,
      ),
    );
    nearer(m, 'tuba_dark', o.dark, (t) =>
      lathe(
        t,
        [
          [2.9 * u, 15 * u],
          [0, 14.6 * u],
        ],
        12,
      ),
    );
    // The coil: down, round, up beside the bell, over the top and down again.
    const coil: V3[] = [
      [0, 3.6, 0],
      [0.25, 2.2, 0],
      [1.4, 1.2, 0],
      [3, 1.2, 0],
      [4.2, 2.3, 0],
      [4.4, 4, 0],
      [4.4, 8.4, 0],
      [4, 9.7, -0.3],
      [3, 10.1, -0.7],
      [2.1, 9.4, -1.1],
      [1.9, 8, -1.4],
      [1.9, 4.6, -1.4],
    ];
    const r = [0.85, 0.85, 0.82, 0.8, 0.76, 0.74, 0.62, 0.56, 0.52, 0.48, 0.46, 0.46];
    const way = coil.map((p) => times(p, u));
    drawn(
      m,
      'tuba_coil',
      o.skin,
      (t) =>
        tube(
          t,
          way,
          r.map((q) => q * u),
          7,
        ),
      undefined,
      (t) =>
        tube(
          t,
          [0, 2, 4, 6, 8, 11].map((i) => way[i]!),
          0.7 * u,
          4,
        ),
    );
    // Three valves with white tops, and the pipe to the mouth.
    for (let i = 0; i < 3; i++) {
      const [x, y] = [(1.1 + i * 1.05) * u, (4.6 + i * 0.35) * u];
      nearer(m, 'tuba_valve', o.skin, (t) =>
        drum(
          t,
          [
            [0.42 * u, y],
            [0.42 * u, y + 2.6 * u],
          ],
          7,
          x,
          -1.9 * u,
        ),
      );
      fine(m, o.second, (t) =>
        lathe(
          t,
          [
            [0.16 * u, y + 2.5 * u],
            [0.16 * u, y + 3.1 * u],
            [0.4 * u, y + 3.1 * u],
            [0.4 * u, y + 3.4 * u],
            [0, y + 3.4 * u],
          ],
          7,
          x,
          -1.9 * u,
        ),
      );
    }
    nearer(m, 'tuba_pipe', o.skin, (t) =>
      tube(
        t,
        (
          [
            [3.2, 6, -1.9],
            [5, 6.6, -1.9],
            [5.7, 8.6, -1.9],
            [5.5, 11, -2.1],
            [4.8, 11.8, -2.6],
          ] as V3[]
        ).map((p) => times(p, u)),
        [0.26 * u, 0.26 * u, 0.26 * u, 0.26 * u, 0.62 * u],
        5,
      ),
    );
    m.part('tuba_foot', o.second, (t) => box(t, -1.4 * u, 5 * u, 0, foot, -1.8 * u, 1.4 * u, ['y-']));
    m.part('tuba_foot', o.second, (t) => box(t, 0.2 * u, 2.6 * u, foot - 0.05, 0.9 * u, -0.8 * u, 0.8 * u));
  },
});

/** An amusement arcade's claw machine, as big as a yard: four posts, a lit sign on top, and a claw on a rope. */
export const clawMachine = piece({
  id: 'tech_claw_machine',
  name: 'Giant claw machine',
  shelf: 'industry',
  sits: 'ground',
  params: {
    w: size('Width', 13, 5, 22),
    d: size('Depth', 11, 5, 18),
    h: size('Height', 14, 7, 22),
    pit: size('Walls of the pit', 2.5, 0.5, 6),
    drop: size('Claw hangs down', 4, 1, 12),
    catch: yes('It has caught a car', true),
    skin: pick('Colour', SKINS, 'awning'),
    second: pick('Pit', WALL_SKINS, 'wall_alt'),
    claw: pick('Claw', SKINS, 'metal'),
    lamp: yes('Lamps', true),
  },
  build(o, m) {
    const [x, z] = [o.w / 2, o.d / 2];
    const head = Math.min(2.5, o.h * 0.2);
    const top = o.h - head;
    const pit = Math.min(o.pit, top - 3);
    const p = Math.min(0.55, o.w * 0.05);
    // The pit: four walls round what lies in it.
    m.part('wall_alt', o.second, (t) => {
      const line = plan([
        [-x, -z],
        [x, -z],
        [x, z],
        [-x, z],
      ]);
      sweep(t, line, [
        [0, 0],
        [0, pit],
      ]);
      sweep(t, line, [
        [-0.4, pit],
        [-0.4, 0],
      ]);
    });
    m.part('coping', 'trim', (t) =>
      sweep(
        t,
        plan([
          [-x, -z],
          [x, -z],
          [x, z],
          [-x, z],
        ]),
        [
          [0.12, pit],
          [0.12, pit + 0.25],
          [-0.52, pit + 0.25],
          [-0.52, pit],
        ],
        { ring: true },
      ),
    );
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        m.part('claw_post', o.skin, (t) =>
          box(t, a * (x - p) - p, a * (x - p) + p, 0, top + 0.1, b * (z - p) - p, b * (z - p) + p, ['y-']),
        );
    // Its head: a deep rim with cut edges and lamps along it, open in the middle, so that whoever looks down
    // sees the claw and what it is after.
    const inner = Math.min(1.1, o.w * 0.12, o.d * 0.14);
    m.part('claw_head', o.skin, (t) =>
      sweep(
        t,
        plan([
          [-x, -z],
          [x, -z],
          [x, z],
          [-x, z],
        ]),
        [
          [0.35, top],
          [0.6, top + head * 0.2],
          [0.6, top + head * 0.8],
          [0.1, o.h],
          [-inner, o.h],
          [-inner, top],
        ],
        { ring: true },
      ),
    );
    for (const s of [-1, 1])
      m.part('claw_rail', o.claw, (t) => {
        const q = s * Math.min(0.9, o.d * 0.1);
        box(t, -x + inner - 0.1, x - inner + 0.1, top + 0.1, top + 0.5, q - 0.2, q + 0.2, ['x-', 'x+']);
      });
    if (o.lamp)
      nearer(m, LAMP, 'shop_glass', (t) => {
        const n = Math.max(3, Math.round(o.w / 1.5));
        for (const w of [FRONT, BACK])
          for (let i = 0; i < n; i++)
            disc(
              t,
              [((i + 0.5) / n - 0.5) * o.w * 0.94, top + head * 0.5, w.n[2] * (z + 0.6)],
              w,
              0.32,
              6,
              0.06,
            );
      });
    // The claw.
    const y = Math.max(pit + 1.5, top - o.drop);
    const s = Math.min(2.2, o.w * 0.17, (y - 0.2) / 2);
    m.part('claw_rope', o.claw, (t) => box(t, -0.12, 0.12, y + 0.1, top + 0.05, -0.12, 0.12));
    m.part('claw_trolley', o.second, (t) => box(t, -1.1, 1.1, top + 0.4, top + 1.1, -1.2, 1.2));
    m.part('claw_trolley', o.claw, (t) => box(t, -0.6, 0.6, top - 0.35, top + 0.45, -0.6, 0.6));
    drawn(
      m,
      'claw_hub',
      o.claw,
      (t) =>
        drum(
          t,
          [
            [s * 0.3, y - s * 0.35],
            [s * 0.42, y - s * 0.1],
            [s * 0.2, y + 0.25],
          ],
          8,
        ),
      undefined,
      null,
    );
    m.part('claw', o.claw, (t) => {
      for (let i = 0; i < 4; i++) {
        const line: P2[] = [
          [s * 0.25, y - s * 0.05],
          [s * 0.95, y - s * 0.35],
          [s * 1.02, y - s * 0.95],
          [s * 0.55, y - s * 1.5],
        ];
        const bar = [
          ...line,
          [s * 0.75, y - s * 0.93] as P2,
          [s * 0.72, y - s * 0.5] as P2,
          [s * 0.25, y - s * 0.3] as P2,
        ];
        put(
          t,
          made((q) => prismZ(q, bar, -s * 0.13, s * 0.13)),
          [0, 0, 0],
          0,
          i + 0.5,
        );
      }
    });
    if (o.catch) carCube(m, [0, y - s * 1.35, 0], s * 0.62, 0.2, o.lamp ? 'wood' : 'sign', 'trim');
  },
});

/** A car squashed into a cube: its middle, half its size, how far it is turned. */
function carCube(m: Maker, at: V3, half: number, turn: number, skin: Role, light: Role): void {
  drawn(
    m,
    'car_cube',
    skin,
    (t) => {
      const one: Tris = [];
      const h = half;
      // Two halves folded one on the other, not quite square.
      box(one, -h, h, -h, -h * 0.08, -h, h);
      box(one, -h * 0.9, h * 0.94, h * 0.08, h, -h * 0.92, h);
      put(t, one, at, 0, turn);
    },
    undefined,
    (t) =>
      put(
        t,
        made((q) => box(q, -half, half, -half, half, -half, half, ['y-'])),
        at,
        0,
        turn,
      ),
  );
  nearer(m, 'car_crease', 'metal', (t) =>
    put(
      t,
      made((q) =>
        box(q, -half * 0.86, half * 0.86, -half * 0.1, half * 0.1, -half * 0.86, half * 0.86, ['y-', 'y+']),
      ),
      at,
      0,
      turn,
    ),
  );
  fine(m, light, (t) =>
    put(
      t,
      made((q) => {
        for (const s of [-1, 1]) disc(q, [s * half * 0.55, -half * 0.5, -half], FRONT, half * 0.2, 6, 0.05);
      }),
      at,
      0,
      turn,
    ),
  );
}

/** A heap of squashed cars, each a cube of its own colour. */
export const carCubes = piece({
  id: 'tech_car_cubes',
  name: 'Heap of squashed cars',
  shelf: 'industry',
  sits: 'ground',
  params: {
    n: count('Along', 3, 1, 5),
    deep: count('Deep', 2, 1, 4),
    tiers: count('Tiers', 2, 1, 4),
    s: size('Size', 2, 0.75, 4),
  },
  build(o, m) {
    const skins: Role[] = ['accent', 'wood', 'door', 'metal', 'trim'];
    const h = o.s / 2;
    let i = 0;
    for (let k = 0; k < o.tiers; k++) {
      const [n, deep] = [Math.max(1, o.n - k), Math.max(1, o.deep - k)];
      for (let b = 0; b < deep; b++)
        for (let a = 0; a < n; a++) {
          const lean = (((i * 7) % 5) - 2) * 0.06;
          const at: V3 = [
            (a - (n - 1) / 2) * o.s * 1.16,
            h + k * o.s * 1.01,
            (b - (deep - 1) / 2) * o.s * 1.16,
          ];
          carCube(m, at, h, lean, skins[(i * 3 + k) % skins.length]!, i % 5 === 4 ? 'metal' : 'trim');
          i++;
        }
    }
  },
});

/** A digger as tall as a house, its bucket full: side on, its arm to the right seen from the road. */
export const digger = piece({
  id: 'tech_digger',
  name: 'Giant digger',
  shelf: 'industry',
  sits: 'ground',
  params: {
    s: size('Size', 10, 3, 14),
    skin: pick('Colour', SKINS, 'accent'),
    dark: pick('Tracks', SKINS, 'metal'),
    second: pick('Trim', SKINS, 'trim'),
    load: pick('In its bucket', SKINS, 'wood'),
  },
  build(o, m) {
    // (A little one is a pixel or two on the skyline.)
    if (m.levels && o.s < 6) m.only(TRI_NEAR | TRI_FAR, () => digInto(m, o));
    else digInto(m, o);
  },
});

function digInto(m: Maker, o: { s: number; skin: Role; dark: Role; second: Role; load: Role }): void {
  // Drawn 10 m long from the tail of its cab to the front of its tracks, and scaled.
  const u = o.s / 10;
  const at = (line: readonly P2[]): P2[] => line.map(([x, y]) => [-x * u, y * u]);
  const slab =
    (line: readonly P2[], z0: number, z1: number): Make =>
    (t) =>
      prismZ(t, at(line), z0 * u, z1 * u);
  // (Drawn with its arm toward +x; seen from the road that is turned round, so its arm is to the right.)
  for (const s of [-1, 1]) {
    const [z0, z1] = s < 0 ? [-3.1, -1.5] : [1.5, 3.1];
    drawn(
      m,
      'digger_track',
      o.dark,
      slab(
        [
          [-4, 0.7],
          [-3.4, 0],
          [3.4, 0],
          [4, 0.7],
          [4, 1.5],
          [3.3, 2.1],
          [-3.3, 2.1],
          [-4, 1.5],
        ],
        z0,
        z1,
      ),
      undefined,
      slab(
        [
          [-4, 0],
          [4, 0],
          [4, 1.5],
          [3.3, 2.1],
          [-3.3, 2.1],
          [-4, 1.5],
        ],
        z0,
        z1,
      ),
    );
    fine(m, o.second, (t) => {
      for (const x of [-2.9, -0.95, 0.95, 2.9])
        disc(t, [x * u, 1.05 * u, (s < 0 ? z0 : z1) * u], s < 0 ? FRONT : BACK, 0.66 * u, 8, 0.05);
    });
  }
  m.part('digger_turn', o.dark, (t) =>
    drum(
      t,
      [
        [1.9 * u, 1.4 * u],
        [1.9 * u, 2.6 * u],
      ],
      10,
    ),
  );
  // The body: a heavy tail, a deck, and the cab at one side.
  m.part(
    'digger_body',
    o.skin,
    slab(
      [
        [-4.6, 2.9],
        [-4.1, 2.5],
        [2.6, 2.5],
        [2.6, 3.4],
        [-0.6, 3.6],
        [-0.9, 5.2],
        [-3.9, 5.2],
        [-4.6, 4.5],
      ],
      -2.5,
      2.5,
    ),
  );
  m.part(
    'digger_cab',
    o.skin,
    slab(
      [
        [-0.7, 3.3],
        [2.7, 3.3],
        [2.7, 5.2],
        [1.8, 7.3],
        [-0.7, 7.3],
      ],
      -2.4,
      0.1,
    ),
  );
  m.part(
    'digger_cap',
    o.second,
    slab(
      [
        [-1, 7.25],
        [2.1, 7.25],
        [2.1, 7.65],
        [-1, 7.65],
      ],
      -2.6,
      0.3,
    ),
  );
  const panes: [P2[], number, 1 | -1][] = [
    [
      [
        [-0.3, 4.2],
        [2.3, 4.2],
        [2.3, 5.15],
        [1.6, 6.9],
        [-0.3, 6.9],
      ],
      -2.4,
      -1,
    ],
    [
      [
        [-0.3, 5.4],
        [2.2, 5.4],
        [1.6, 6.9],
        [-0.3, 6.9],
      ],
      0.1,
      1,
    ],
  ];
  for (const [line, z, s] of panes)
    m.in('window', () =>
      m.part('window_glass', 'glass', (t) =>
        cap(
          t,
          at(line).map(([x, y]): V3 => [x, y, z * u + s * 0.06]),
          [0, 0, s],
        ),
      ),
    );
  // (Its windscreen leans with the front of the cab.)
  m.in('window', () =>
    m.part('window_glass', 'glass', (t) => {
      const p = (y: number, z: number): V3 => [-(2.7 - ((y - 5.2) * 0.9) / 2.1 + 0.06) * u, y * u, z * u];
      quad(t, p(5.35, -2.15), p(5.35, -0.15), p(7.1, -0.15), p(7.1, -2.15));
    }),
  );
  nearer(m, 'digger_vent', o.dark, (t) => {
    for (const y of [3.4, 4, 4.6])
      box(t, 1.6 * u, 3.9 * u, y * u, (y + 0.3) * u, -2.56 * u, -2.4 * u, ['z+']);
  });
  // The arm: up and over, then down to the bucket.
  const boom: P2[] = [
    [1.6, 3.2],
    [2.8, 3.2],
    [5.6, 9.4],
    [9.9, 11.4],
    [9.6, 12.4],
    [4.7, 10.6],
  ];
  const stick: P2[] = [
    [9.2, 13],
    [10, 13.1],
    [12.2, 5.6],
    [11.5, 5.3],
    [9.2, 11],
  ];
  m.part('digger_boom', o.skin, slab(boom, 0.45, 1.55));
  m.part('digger_stick', o.skin, slab(stick, 0.6, 1.4));
  nearer(m, 'digger_ram', o.second, (t) => {
    const p = (x: number, y: number): V3 => [-x * u, y * u, u];
    rod(t, p(3.4, 3.6), p(6, 8.7), 0.26 * u);
    rod(t, p(5.6, 11.6), p(9.2, 13.1), 0.26 * u);
  });
  const bucket: P2[] = [
    [11.2, 6],
    [12.6, 5.7],
    [13, 3.4],
    [11.6, 2.2],
    [9.2, 2.5],
    [8.7, 3.6],
    [10.2, 3.5],
    [11.4, 4.2],
  ];
  m.part('digger_bucket', o.dark, slab(bucket, -0.5, 2.5));
  m.part(
    'digger_load',
    o.load,
    slab(
      [
        [9, 3.4],
        [12.4, 3.2],
        [12.1, 4.7],
        [10.8, 5.2],
        [9.5, 4.5],
      ],
      -0.3,
      2.3,
    ),
  );
  fine(m, o.second, (t) => {
    for (const z of [-0.2, 0.6, 1.4, 2.2])
      prismZ(
        t,
        at([
          [9.2, 2.45],
          [8.75, 3.6],
          [7.9, 3.4],
        ]),
        (z - 0.25) * u,
        (z + 0.25) * u,
      );
  });
}

// ---------------------------------------------------------------- the clean works, that don't

/** Where the spots of a die go on a face, for each number: across and up, in shares of its side. */
const SPOTS: readonly (readonly P2[])[] = [
  [],
  [[0, 0]],
  [
    [-1, 1],
    [1, -1],
  ],
  [
    [-1, 1],
    [0, 0],
    [1, -1],
  ],
  [
    [-1, 1],
    [1, 1],
    [-1, -1],
    [1, -1],
  ],
  [
    [-1, 1],
    [1, 1],
    [0, 0],
    [-1, -1],
    [1, -1],
  ],
  [
    [-1, 1],
    [-1, 0],
    [-1, -1],
    [1, 1],
    [1, 0],
    [1, -1],
  ],
];

/** A die, its edges rounded off, its spots round windows if it is big enough to work in. */
export const die = piece({
  id: 'tech_die',
  name: 'Giant die',
  shelf: 'walls',
  sits: 'top',
  params: {
    s: size('Size', 4, 1, 16),
    front: count('Spots at the front', 5, 1, 6),
    top: count('Spots on top', 6, 1, 6),
    windows: yes('Spots are windows', false),
    skin: pick('Colour', SKINS, 'wall'),
    spot: pick('Spots’ colour', SKINS, 'metal'),
  },
  build(o, m) {
    const h = o.s / 2;
    m.part(o.skin === 'wall' ? 'wall' : 'die', o.skin, (t) => softBox(t, [h, h, h], [0, h, 0], o.s * 0.085));
    // Opposite sides add up to seven; its sides take whichever two are left.
    const used = [o.front, 7 - o.front];
    const top = used.includes(o.top) ? [1, 2, 3, 4, 5, 6].find((k) => !used.includes(k))! : o.top;
    const side = [1, 2, 3, 4, 5, 6].find((k) => ![...used, top, 7 - top].includes(k))!;
    const faces: [Way, number][] = [
      [FRONT, o.front],
      [BACK, 7 - o.front],
      [LEFT, side],
      [RIGHT, 7 - side],
      [TOP, top],
    ];
    const r = o.s * 0.105;
    for (const [w, n] of faces) {
      const mid = along([0, h, 0], [w.n, h]);
      const places = SPOTS[n]!.map(([a, b]) => along(mid, [w.u, a * o.s * 0.25], [w.v, b * o.s * 0.25]));
      if (o.windows) for (const at of places) porthole(m, at, w, r);
      else
        nearer(m, 'spot', o.spot, (t) => {
          for (const at of places) disc(t, at, w, r, 6, 0.06);
        });
    }
  },
});

/**
 * A low roof folded like the back of an envelope: four flaps that meet in the middle, the back one laid over the
 * rest, and a wax seal where they meet.
 */
export const envelopeRoof = piece({
  id: 'tech_envelope_roof',
  name: 'Envelope roof',
  shelf: 'roofs',
  sits: 'top',
  params: {
    w: size('Width of the walls', 20, 4, 32),
    d: size('Depth of the walls', 15, 4, 32),
    rise: size('Rise', 2.5, 0.75, 8),
    eave: size('Eaves', 0.4, 0, 1.5, 0.05),
    seal: size('Seal', 2, 0, 4),
    skin: pick('Paper', SKINS, 'trim'),
    flap: pick('Flap', SKINS, 'trim'),
    wax: pick('Wax', SKINS, 'accent'),
  },
  build(o, m) {
    const [x, z] = [o.w / 2 + o.eave, o.d / 2 + o.eave];
    const edge = 0.35;
    const top: V3 = [0, o.rise + edge, 0];
    const at = (a: number, b: number, y: number): V3 => [a * x, y, b * z];
    m.part('roof', o.skin, (t) => {
      // The front and the two side flaps, and the rim all round.
      tri(t, at(1, -1, edge), at(-1, -1, edge), top);
      tri(t, at(-1, -1, edge), at(-1, 1, edge), top);
      tri(t, at(1, 1, edge), at(1, -1, edge), top);
      tri(t, at(-1, 1, edge), at(1, 1, edge), top);
      box(t, -x, x, 0, edge, -z, z, ['y+']);
    });
    // The flap that closes it, over the back, its tip past the middle.
    const over = 0.18;
    const tip = 0.24;
    m.part('envelope_flap', o.flap, (t) => {
      /** A place on the paper (in shares of the way out to the eaves), and just over it. */
      const on = (a: number, b: number): V3 => [
        a * x,
        edge + o.rise * (1 - Math.max(Math.abs(a), Math.abs(b))) + over,
        b * z,
      ];
      const [k, e] = [0.16, 0.0686];
      const peak = on(0, 0);
      const line = [on(-0.98, 1), on(0.98, 1), on(k, k), on(e, -e), on(0, -tip), on(-e, -e), on(-k, k)];
      // Its back half lies on the back of the roof; the tip folds down over the front.
      quad(t, line[0]!, line[1]!, line[2]!, line[6]!);
      tri(t, line[6]!, line[2]!, peak);
      for (let i = 2; i < 6; i++) tri(t, peak, line[i]!, line[i + 1]!);
      // Its edges, down to the paper under it.
      line.forEach((p, i) => {
        const q = line[(i + 1) % line.length]!;
        const under = (v: V3): V3 => [v[0], v[1] - over - 0.12, v[2]];
        quad(t, under(p), under(q), q, p);
      });
    });
    if (o.seal) {
      const y = o.rise + edge - 0.35;
      drawn(
        m,
        'wax_seal',
        o.wax,
        (t) =>
          drum(
            t,
            [
              [o.seal, y],
              [o.seal * 1.06, y + 0.5],
              [o.seal * 0.92, y + 0.85],
            ],
            11,
          ),
        undefined,
        (t) =>
          drum(
            t,
            [
              [o.seal, y],
              [o.seal * 0.92, y + 0.85],
            ],
            6,
          ),
      );
      fine(m, o.skin, (t) => prismY(t, heart(o.seal * 0.52), y + 0.8, y + 0.98));
    }
  },
});

/** A heart lying flat, its point to the front. */
function heart(s: number): P2[] {
  const half: P2[] = [
    [0, 0.62],
    [0.32, 0.95],
    [0.75, 0.95],
    [1, 0.62],
    [0.95, 0.2],
    [0, -0.95],
  ];
  return [
    ...half,
    ...half
      .slice(1, -1)
      .reverse()
      .map(([a, b]): P2 => [-a, b]),
  ].map(([a, b]): P2 => [a * s, b * s]);
}

/** The edge of an airmail envelope: slanting stripes of two colours along a white band. */
export const airmailBand = piece({
  id: 'tech_airmail_band',
  name: 'Airmail stripes',
  shelf: 'walls',
  sits: 'wall',
  params: {
    w: size('Width', 16, 1, 32),
    h: size('Height', 0.75, 0.25, 2),
    out: size('Stands out', 0.15, 0.05, 0.5, 0.05),
    n: count('Stripes', 12, 2, 32),
    skin: pick('Band', SKINS, 'trim'),
    a: pick('One stripe', SKINS, 'accent'),
    b: pick('The other', SKINS, 'metal'),
  },
  build(o, m) {
    const x = o.w / 2;
    m.part('airmail', o.skin, (t) => box(t, -x, x, 0, o.h, -o.out, 0, ['z+']));
    const step = o.w / o.n;
    const slant = Math.min(o.h * 0.7, step * 0.5);
    for (const [odd, skin] of [o.a, o.b].entries())
      nearer(m, 'airmail_stripe', skin, (t) => {
        for (let i = odd; i < o.n; i += 2) {
          const a = x - i * step - slant * 0.1;
          const b = Math.max(-x + slant, a - step * 0.5);
          quad(
            t,
            [a, 0.02, -o.out - 0.04],
            [b, 0.02, -o.out - 0.04],
            [b - slant, o.h - 0.02, -o.out - 0.04],
            [a - slant, o.h - 0.02, -o.out - 0.04],
          );
        }
      });
  },
});

/** Balls of gum, or anything else round: five colours in turn. */
const GUMS: readonly Role[] = ['accent', 'sign', 'wood', 'door', 'awning'];

/** A gumball machine three storeys high, its globe full to the shoulders. */
export const gumball = piece({
  id: 'tech_gumball',
  name: 'Giant gumball machine',
  shelf: 'industry',
  sits: 'ground',
  params: {
    r: size('Globe', 5, 1.5, 8),
    foot: size('Height of its stand', 7, 2, 14),
    skin: pick('Colour', SKINS, 'wall'),
    trim: pick('Trim', SKINS, 'metal'),
  },
  build(o, m) {
    const { r, foot: h } = o;
    const n = 12;
    const cy = h + r * 0.86;
    const stand: P2[] = [
      [r * 0.95, 0],
      [r * 0.95, h * 0.1],
      [r * 0.66, h * 0.24],
      [r * 0.6, h * 0.72],
      [r * 0.82, h * 0.9],
      [r * 0.82, h],
    ];
    drawn(
      m,
      'wall',
      o.skin,
      (t) => drum(t, stand, n),
      undefined,
      (t) => drum(t, [stand[0]!, stand[2]!, stand[5]!], 8),
    );
    nearer(m, 'gum_rim', o.trim, (t) =>
      lathe(
        t,
        [
          [r * 0.8, h - 0.05],
          [r * 0.92, h],
          [r * 0.92, h + 0.35],
          [0, h + 0.4],
        ],
        n,
      ),
    );
    // The globe: glass at its shoulders, and the gum behind it lower down.
    m.part(LAMP, 'shop_glass', (t) => {
      const [k, s] = [6, 10];
      lathe(
        t,
        [
          [0, cy - r * 0.8],
          ...Array.from({ length: k + 1 }, (_, i): P2 => {
            const [c, q] = cosSin(-0.62 + (1.62 * i) / k);
            return [i === k ? 0 : c * r * 0.97, cy + q * r * 0.97];
          }),
        ],
        s,
      );
    });
    // A cap with a knob.
    drawn(
      m,
      'gum_cap',
      o.skin,
      (t) =>
        lathe(
          t,
          [
            [0, cy + r * 0.77],
            [r * 0.6, cy + r * 0.77],
            [r * 0.62, cy + r * 0.86],
            [r * 0.5, cy + r * 1.08],
            [r * 0.16, cy + r * 1.16],
            [r * 0.2, cy + r * 1.3],
            [0, cy + r * 1.38],
          ],
          n,
        ),
      undefined,
      (t) =>
        lathe(
          t,
          [
            [r * 0.6, cy + r * 0.8],
            [0, cy + r * 1.35],
          ],
          6,
        ),
    );
    // Rows of balls against the glass, five colours of them.
    const rows: [number, number][] = [
      [-0.5, 7],
      [-0.24, 10],
      [0.03, 11],
    ];
    const g = r * 0.27;
    GUMS.forEach((skin, c) => {
      // (On the skyline, only the top row of them.)
      const balls =
        (sides: number, k: number, from = 0): Make =>
        (t) => {
          let i = 0;
          for (const [row, [up, count]] of rows.entries())
            for (let j = 0; j < count; j++, i++) {
              if (i % GUMS.length !== c || row < from) continue;
              const [ch, sh] = cosSin(up);
              const [cx, sx] = cosSin((4 * (j + (up < -0.4 ? 0.5 : up < 0 ? 0 : 0.25))) / count);
              ball(t, [cx * ch * r * 0.86, cy + sh * r * 0.86, sx * ch * r * 0.86], [g, g, g], sides, k);
            }
        };
      drawn(m, 'gum', skin, balls(7, 4), balls(6, 4), balls(5, 3, 2));
    });
    // The knob you turn, and its slot.
    nearer(m, 'gum_knob', o.trim, (t) =>
      spun(
        t,
        'z',
        [
          [0, -r * 0.72],
          [r * 0.2, -r * 0.72],
          [r * 0.2, -r * 0.55],
          [0, -r * 0.55],
        ],
        8,
        [0, h * 0.56, 0],
      ),
    );
    fine(m, 'trim', (t) =>
      box(t, -r * 0.05, r * 0.05, h * 0.56 - r * 0.17, h * 0.56 + r * 0.17, -r * 0.77, -r * 0.71),
    );
  },
});

/** A tube of toothpaste lying on a roof, squeezed: a ribbon of striped paste runs over the edge and down. */
export const pasteTube = piece({
  id: 'tech_paste_tube',
  name: 'Giant toothpaste tube',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    l: size('Length', 15, 4, 24),
    r: size('Radius', 2.5, 0.75, 5),
    fall: size('Paste falls', 6, 0, 16),
    past: size('… past its nozzle', 2.5, 1, 6),
    skin: pick('Tube', SKINS, 'trim'),
    band: pick('Band', SKINS, 'awning'),
    cap: pick('Nozzle', SKINS, 'metal'),
    stripe: pick('Paste’s stripe', SKINS, 'accent'),
  },
  build(o, m) {
    const { l, r } = o;
    const n = 12;
    // From its crimped tail at the back to its shoulder: how wide and how high it is, lying on the roof.
    const oval = (z: number, wide: number, high: number, k = n): V3[] =>
      Array.from({ length: k }, (_, i) => {
        const [c, s] = cosSin(((i + 0.5) * 4) / k);
        return [-c * wide, high + s * high, z];
      });
    const tail = l / 2;
    const at: [number, number, number][] = [
      [tail - l * 0.05, r * 1.42, 0.16],
      [tail - l * 0.3, r * 1.28, r * 0.52],
      [tail - l * 0.55, r * 1.08, r * 0.86],
      [-l * 0.32, r, r],
    ];
    const body =
      (from: number, to: number, k = n): Make =>
      (t) => {
        const rings = at.slice(from, to + 1).map(([z, a, b]) => oval(z, a, b, k));
        loft(t, rings);
        if (!from) cap(t, rings[0]!, [0, 0, 1]);
      };
    const nose =
      (k: number): Make =>
      (t) => {
        const [z, a, b] = at[3]!;
        const neck = oval(-l * 0.4, r * 0.42, r * 0.42, k).map(([x, y, q]): V3 => [x, y + r * 0.58, q]);
        loft(t, [oval(z, a, b, k), neck]);
      };
    drawn(
      m,
      'paste_tube',
      o.skin,
      (t) => {
        body(0, 1)(t);
        body(2, 3)(t);
        nose(n)(t);
      },
      undefined,
      (t) => {
        body(0, 3, 6)(t);
        nose(6)(t);
      },
    );
    drawn(m, 'paste_band', o.band, body(1, 2), undefined, (t) => {
      // A band of the same six sides a hand's breadth above it.
      const [a, b] = [at[1]!, at[2]!];
      loft(t, [oval(a[0], a[1] + 0.12, a[2] + 0.12, 6), oval(b[0], b[1] + 0.12, b[2] + 0.12, 6)]);
    });
    // Its tail is folded over and pressed flat.
    m.part('paste_crimp', o.band, (t) => box(t, -r * 1.46, r * 1.46, 0, 0.5, tail - l * 0.07, tail, ['y-']));
    const y = r;
    const mouth = -l * 0.4;
    drawn(
      m,
      'paste_nozzle',
      o.cap,
      (t) =>
        spun(
          t,
          'z',
          [
            [0, mouth - l * 0.08],
            [r * 0.4, mouth - l * 0.08],
            [r * 0.5, mouth + 0.1],
            [0, mouth + 0.1],
          ],
          10,
          [0, y, 0],
        ),
      undefined,
      (t) =>
        spun(
          t,
          'z',
          [
            [0, mouth - l * 0.08],
            [r * 0.45, mouth - l * 0.08],
            [r * 0.45, mouth + 0.1],
            [0, mouth + 0.1],
          ],
          5,
          [0, y, 0],
        ),
    );
    // The paste: out, down, and round in a coil where it lands.
    const q = r * 0.32;
    const z0 = mouth - l * 0.08;
    const foot = y - r - o.fall + q;
    const coil = o.fall > r * 1.5 ? q * 1.15 : 0;
    const zc = z0 - o.past;
    const drop: V3[] = [
      [0, y, z0 + 0.04],
      [0, y, z0 - o.past * 0.3],
      [coil * 0.2, y - r * 0.18, z0 - o.past * 0.68],
      [coil * 0.6, y - r * 0.62, z0 - o.past * 0.94],
      [coil, y - r * 1.3, zc],
    ];
    const turns = 9;
    if (coil) {
      drop.push([coil * 1.15, (y - r * 1.3 + foot + q * 2.6) / 2, zc]);
      for (let i = 0; i <= turns; i++) {
        const [c, k] = cosSin((i * 4) / 7);
        const R = coil * (0.8 + (0.55 * i) / turns);
        drop.push([c * R, foot + q * 1.9 * Math.max(0, 1 - i / 5), zc + k * R]);
      }
    } else drop.push([0, y - r * 0.9 - o.fall, zc]);
    const tip = drop[drop.length - 1]!;
    const back = minus(tip, drop[drop.length - 2]!);
    drop.push(along(tip, [back, 0.6]));
    const thick = drop.map((_, i) => (i === drop.length - 1 ? 0 : q));
    for (const [k, skin] of [o.skin, o.stripe].entries())
      drawn(
        m,
        'paste',
        skin,
        (t) => tube(t, drop, thick, 6, { only: (i) => i % 2 === k }),
        undefined,
        k ? null : (t) => tube(t, [drop[0]!, drop[2]!, drop[4]!, [coil, foot, zc]], q, 4),
      );
  },
  host(o) {
    // The roof it lies on, and the open air its paste falls through.
    const t: Tris = [];
    box(t, -99, 99, -2, 0, -(o.l as number) * 0.48, 99);
    return t;
  },
});

/** A bath on four feet, full to the brim with bubbles that have started down the outside. */
export const bubbleBath = piece({
  id: 'tech_bubble_bath',
  name: 'Giant bubble bath',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    l: size('Length', 16, 5, 24),
    d: size('Width', 9, 3, 14),
    h: size('Height', 6, 2, 10),
    foam: count('Bubbles', 14, 0, 22),
    skin: pick('Bath', SKINS, 'trim'),
    outside: pick('Outside', SKINS, 'awning'),
    brass: pick('Taps and feet', SKINS, 'metal'),
    bubble: pick('Foam', SKINS, 'trim'),
  },
  build(o, m) {
    const { l, d, h } = o;
    const feet = Math.min(0.9, h * 0.16);
    const out = (k: number) => softRect(l, d, d * 0.48, k);
    const y = (k: number) => feet + (h - feet) * k;
    const side: P2[] = [
      [-d * 0.2, y(0)],
      [-d * 0.08, y(0.14)],
      [-d * 0.03, y(0.5)],
      [0, y(0.92)],
    ];
    const tub =
      (k: number, line: readonly P2[]): Make =>
      (t) => {
        const rings = line.map(([by, v]) => offset(plan(out(k)), by).map(([x, z]): V3 => [x, v, z]));
        cap(t, rings[0]!, [0, -1, 0]);
        loft(t, rings);
      };
    drawn(m, 'bath', o.outside, tub(4, side), undefined, tub(1, [side[0]!, side[3]!]));
    const lip = Math.min(0.55, d * 0.06);
    const rim =
      (k: number): Make =>
      (t) =>
        sweep(t, out(k), [
          [0, y(0.92)],
          [lip, y(0.94)],
          [lip, y(0.99)],
          [0, y(1)],
          [-lip, y(0.98)],
          [-lip, y(0.86)],
        ]);
    drawn(m, 'bath_rim', o.skin, rim(4), undefined, (t) =>
      sweep(t, out(1), [
        [0, y(0.92)],
        [lip, y(0.96)],
        [-lip, y(0.96)],
        [-lip, y(0.86)],
      ]),
    );
    m.part('bath_water', 'water', (t) =>
      cap(
        t,
        offset(plan(out(4)), -lip).map(([x, z]): V3 => [x, y(0.86), z]),
        [0, 1, 0],
      ),
    );
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        drawn(
          m,
          'bath_foot',
          o.brass,
          (t) => {
            const [x, z] = [a * l * 0.3, b * d * 0.24];
            drum(
              t,
              [
                [feet * 0.75, 0],
                [feet * 0.85, feet * 0.4],
                [feet * 0.5, feet * 1.5],
              ],
              6,
              x,
              z,
            );
          },
          undefined,
          (t) => {
            const [x, z] = [a * l * 0.3, b * d * 0.24];
            box(t, x - feet * 0.6, x + feet * 0.6, 0, feet * 1.5, z - feet * 0.6, z + feet * 0.6, [
              'y-',
              'y+',
            ]);
          },
        );
    // A tap over one end, and its two handles.
    const tx = l / 2 - lip - 0.2;
    const q = Math.min(0.55, h * 0.09);
    drawn(
      m,
      'bath_tap',
      o.brass,
      (t) =>
        tube(
          t,
          [
            [tx, y(0.9), 0],
            [tx, y(1.28), 0],
            [tx - q * 1.6, y(1.42), 0],
            [tx - q * 4, y(1.42), 0],
            [tx - q * 5, y(1.3), 0],
          ],
          q,
          7,
        ),
      undefined,
      (t) =>
        tube(
          t,
          [
            [tx, y(0.95), 0],
            [tx, y(1.4), 0],
            [tx - q * 5, y(1.4), 0],
          ],
          q,
          4,
        ),
    );
    nearer(m, 'bath_tap', o.brass, (t) => {
      for (const s of [-1, 1]) {
        const z = s * Math.min(d * 0.24, 2.4);
        drum(
          t,
          [
            [q * 0.7, y(0.94)],
            [q * 0.5, y(1.12)],
          ],
          6,
          tx,
          z,
        );
        box(t, tx - q * 1.5, tx + q * 1.5, y(1.12), y(1.12) + q * 0.6, z - q * 0.4, z + q * 0.4);
        box(t, tx - q * 0.4, tx + q * 0.4, y(1.12), y(1.12) + q * 0.6, z - q * 1.5, z + q * 1.5);
      }
    });
    // The foam: heaped at the far end, thinner by the taps, and a few over the side.
    const at: [number, number, number, number][] = [
      [-0.3, 0.16, 0.95, 1.9],
      [-0.12, -0.18, 0.95, 1.7],
      [-0.34, -0.14, 1.02, 1.5],
      [0.08, 0.14, 0.92, 1.6],
      [-0.2, 0, 1.2, 1.5],
      [0.22, -0.12, 0.9, 1.35],
      [0.3, 0.16, 0.88, 1.1],
      [-0.05, -0.47, 0.84, 1.25],
      [-0.15, -0.55, 0.6, 1.05],
      [-0.42, 0.02, 0.98, 1.2],
      [0.02, 0, 1.08, 1.15],
      [-0.07, -0.56, 0.38, 0.8],
      [-0.28, 0.02, 1.4, 1],
      [0.14, -0.3, 0.94, 0.95],
      [0.24, 0.02, 1, 0.8],
      [-0.24, 0.5, 0.86, 1.1],
      [-0.34, 0.54, 0.62, 0.8],
      [-0.02, 0.24, 1.1, 0.9],
      [-0.4, -0.26, 1, 0.8],
      [0.1, 0.3, 0.95, 0.8],
      [-0.16, -0.2, 1.3, 0.8],
      [-0.2, 0.2, 1.3, 0.8],
    ];
    const k = Math.min(l / 16, d / 9, h / 5);
    const foam =
      (few: number, sides: number, rows: number, big = 1): Make =>
      (t) => {
        for (const [x, z, v, r] of at.slice(0, Math.min(few, o.foam)))
          ball(t, [x * l, y(v), z * d], [r * k * big, r * k * big, r * k * big], sides, rows);
      };
    if (o.foam) drawn(m, 'foam', o.bubble, foam(22, 7, 4), foam(12, 6, 3), foam(5, 5, 2, 1.25));
  },
});

/** One balloon on its string, drifting whichever way it likes. */
export const balloon = piece({
  id: 'tech_balloon',
  name: 'Giant balloon',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    r: size('Radius', 2, 0.5, 5),
    up: size('String', 7, 1, 20),
    x: size('Drifts left', 0, -8, 8),
    z: size('Drifts back', 0, -8, 8),
    skin: pick('Colour', SKINS, 'awning'),
    string: pick('String’s colour', SKINS, 'trim'),
  },
  build(o, m) {
    const { r } = o;
    const shape: P2[] = [
      [0, 0],
      [0.3, 0.16],
      [0.82, 0.78],
      [1, 1.4],
      [0.86, 1.98],
      [0.46, 2.34],
      [0, 2.44],
    ];
    const at =
      (n: number, line: readonly P2[]): Make =>
      (t) =>
        put(
          t,
          made((q) =>
            lathe(
              q,
              line.map(([a, y]): P2 => [a * r, y * r]),
              n,
            ),
          ),
          [o.x, o.up, o.z],
        );
    drawn(
      m,
      'balloon',
      o.skin,
      at(9, shape),
      at(8, shape),
      at(6, [shape[0]!, [0.6, 0.5], shape[3]!, [0.62, 2.2], shape[6]!]),
    );
    nearer(m, 'balloon_knot', o.skin, (t) =>
      put(
        t,
        made((q) =>
          drum(
            q,
            [
              [r * 0.17, -r * 0.16],
              [r * 0.06, r * 0.06],
            ],
            5,
          ),
        ),
        [o.x, o.up, o.z],
      ),
    );
    nearer(m, 'balloon_string', o.string, (t) => rod(t, [0, 0, 0], [o.x, o.up, o.z], 0.08));
  },
});

/** A suitcase standing on its end, as tall as an office: corners, straps and a handle. Windows go in its sides. */
export const suitcase = piece({
  id: 'tech_suitcase',
  name: 'Giant suitcase',
  shelf: 'walls',
  sits: 'ground',
  params: {
    w: size('Width', 17, 4, 26),
    h: size('Height', 13, 3, 24),
    d: size('Depth', 8, 2, 14),
    r: size('Round corners', 1.75, 0.5, 4),
    straps: count('Straps', 2, 0, 4),
    skin: pick('Colour', SKINS, 'wall'),
    leather: pick('Leather', SKINS, 'wood'),
    brass: pick('Locks', SKINS, 'metal'),
  },
  build(o, m) {
    const { w, h, d } = o;
    const r = Math.min(o.r, w / 3, h / 3);
    const line = (k: number, by = 0): P2[] =>
      offset(plan(softRect(w, h, r, k)), by).map(([x, y]) => [x, y + h / 2]);
    const z = d / 2;
    drawn(
      m,
      'wall',
      o.skin,
      (t) => prismZ(t, line(3), -z, z),
      undefined,
      (t) => prismZ(t, line(1), -z, z),
    );
    /** What goes round its edge: a band from z0 back to z1, `by` proud of it. */
    const round = (t: Tris, z0: number, z1: number, by: number) => {
      const [a, b] = [line(3), line(3, by)].map((q) => q.map(([x, y]): P2 => [x, Math.max(0, y)])) as [
        P2[],
        P2[],
      ];
      const ring = (q: P2[], v: number) => q.map(([x, y]): V3 => [x, y, v]);
      const rings = [ring(a, z0), ring(b, z0), ring(b, z1), ring(a, z1)];
      loft(t, area2Up(b) ? rings : rings.map((q) => [...q].reverse()));
    };
    // Where its two halves shut, and the piping round each face.
    nearer(m, 'case_rim', o.brass, (t) => round(t, -0.22, 0.22, 0.12));
    nearer(m, 'case_piping', o.leather, (t) => {
      round(t, -z - 0.02, -z + 0.4, 0.14);
      round(t, z - 0.4, z + 0.02, 0.14);
    });
    // Straps over its front, top and back.
    for (let i = 0; i < o.straps; i++) {
      const x = o.straps === 1 ? 0 : (i / (o.straps - 1) - 0.5) * (w - 2 * r - 1.4);
      const half = Math.min(0.6, w * 0.05);
      m.part('case_strap', o.leather, (t) => {
        const q = 0.24;
        box(t, x - half, x + half, 0, h + q, -z - q, -z + 0.05, ['y-', 'z+']);
        box(t, x - half, x + half, 0, h + q, z - 0.05, z + q, ['y-', 'z-']);
        box(t, x - half, x + half, h - 0.05, h + q, -z, z, ['z-', 'z+', 'y-']);
      });
      nearer(m, 'case_buckle', o.brass, (t) => {
        const y = h * 0.66;
        box(t, x - half - 0.2, x + half + 0.2, y, y + half * 2.2, -z - 0.36, -z - 0.2, ['z+']);
      });
      fine(m, o.leather, (t) => {
        const y = h * 0.66;
        box(t, x - half * 0.6, x + half * 0.6, y + half * 0.5, y + half * 1.7, -z - 0.4, -z - 0.34, ['z+']);
      });
    }
    // The handle.
    const [hw, hh] = [Math.min(2.6, w * 0.16), Math.min(1.9, h * 0.15)];
    const grip: V3[] = [
      [-hw, h - 0.1, 0],
      [-hw, h + hh * 0.6, 0],
      [-hw * 0.7, h + hh, 0],
      [hw * 0.7, h + hh, 0],
      [hw, h + hh * 0.6, 0],
      [hw, h - 0.1, 0],
    ];
    const thick = Math.min(0.42, w * 0.03);
    drawn(
      m,
      'case_handle',
      o.leather,
      (t) => tube(t, grip, thick, 6),
      undefined,
      (t) => tube(t, [grip[0]!, grip[1]!, grip[4]!, grip[5]!], thick * 1.2, 4),
    );
    nearer(m, 'case_mount', o.brass, (t) => {
      for (const s of [-1, 1])
        box(t, s * hw - thick * 2, s * hw + thick * 2, h - 0.05, h + 0.3, -thick * 2.4, thick * 2.4, ['y-']);
    });
  },
});

/** Does an outline in (x, y) run anticlockwise as seen from the back (+z)? */
function area2Up(p: readonly P2[]): boolean {
  let a = 0;
  p.forEach(([x, y], i) => {
    const [u, v] = p[(i + 1) % p.length]!;
    a += x * v - u * y;
  });
  return a > 0;
}

/** The bellows of an accordion: a hall that is all folds, to go between two solid ends. */
export const bellows = piece({
  id: 'tech_bellows',
  name: 'Accordion bellows',
  shelf: 'walls',
  sits: 'ground',
  params: {
    w: size('Width', 10, 2, 24),
    d: size('Depth', 12, 3, 24),
    h: size('Height', 7, 2, 16),
    arch: size('Rises in the middle', 1.5, 0, 6),
    n: count('Folds', 6, 2, 12),
    deep: size('Depth of a fold', 0.9, 0.25, 2),
    skin: pick('One fold', SKINS, 'awning'),
    second: pick('The next', SKINS, 'trim'),
  },
  build(o, m) {
    const deep = Math.min(o.deep, o.d * 0.2, o.h * 0.3);
    const ring = (x: number, by: number): V3[] => {
      const k = (2 * x) / o.w;
      const [a, y] = [o.d / 2 - by, o.h - by + o.arch * (1 - k * k)];
      return [
        [x, 0, a],
        [x, 0, -a],
        [x, y, -a],
        [x, y, a],
      ];
    };
    /** Every other fold of `n`, both its slopes. */
    const folds =
      (n: number, odd: 0 | 1): Make =>
      (t) => {
        const s = o.w / n;
        for (let i = odd; i < n; i += 2) {
          const x = -o.w / 2 + i * s;
          const rings = [ring(x, deep), ring(x + s / 2, 0), ring(x + s, deep)];
          // (Their feet are open, on the ground.)
          for (let j = 0; j < 2; j++)
            for (let k = 1; k < 4; k++) {
              const [a, b] = [rings[j]!, rings[j + 1]!];
              quad(t, a[(k + 1) % 4]!, b[(k + 1) % 4]!, b[k]!, a[k]!);
            }
        }
      };
    const far = Math.max(3, Math.ceil(o.n / 2));
    drawn(m, 'bellows', o.skin, folds(o.n, 0), undefined, folds(far, 0));
    drawn(m, 'bellows', o.second, folds(o.n, 1), undefined, folds(far, 1));
  },
  host(o) {
    // The ground, and the solid ends it is stretched between.
    const t: Tris = [];
    const x = (o.w as number) / 2;
    box(t, -99, 99, -2, 0, -99, 99);
    box(t, x, x + 9, 0, 99, -99, 99);
    box(t, -x - 9, -x, 0, 99, -99, 99);
    return t;
  },
});

/** The keys of a piano or an accordion, up a wall or down one: white ones side by side, black ones between. */
export const wallKeys = piece({
  id: 'tech_wall_keys',
  name: 'Piano keys on a wall',
  shelf: 'walls',
  sits: 'wall',
  params: {
    w: size('Length of the row', 8, 2, 24),
    h: size('Length of a key', 2.5, 0.75, 8),
    n: count('White keys', 9, 3, 22),
    skin: pick('White', SKINS, 'trim'),
    second: pick('Black', SKINS, 'metal'),
    upright: yes('The row runs up', false),
  },
  build(o, m) {
    const step = o.w / o.n;
    // Along the row (from 0 to w) and across it, as a place on the wall.
    const slab = (t: Tris, a0: number, a1: number, b0: number, b1: number, z0: number, z1: number) =>
      o.upright
        ? box(t, b0 - o.h / 2, b1 - o.h / 2, a0, a1, -z1, -z0, ['z+'])
        : box(t, a0 - o.w / 2, a1 - o.w / 2, b0, b1, -z1, -z0, ['z+']);
    m.part('key', o.skin, (t) => {
      for (let i = 0; i < o.n; i++)
        slab(t, i * step + step * 0.05, (i + 1) * step - step * 0.05, 0, o.h, 0, 0.35);
    });
    nearer(m, 'key_black', o.second, (t) => {
      for (let i = 1; i < o.n; i++)
        if (i % 7 !== 0 && i % 7 !== 3)
          slab(t, i * step - step * 0.28, i * step + step * 0.28, o.h * 0.4, o.h, 0.33, 0.62);
    });
  },
  host(o) {
    // The wall, and the white keys the black ones lie on.
    const t: Tris = [];
    box(t, -99, 99, -99, 199, 0, 2);
    box(t, -(o.w as number), o.w as number, 0, 99, -0.35, 0);
    return t;
  },
});

/** A xylophone to go on a roof: bars from long to short, each its own colour, and two beaters laid across them. */
export const xylophone = piece({
  id: 'tech_xylophone',
  name: 'Giant xylophone',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    w: size('Across the bars', 24, 6, 30),
    long: size('Longest bar', 24, 4, 30),
    short: size('Shortest bar', 13, 3, 28),
    n: count('Bars', 8, 3, 10),
    up: size('Above the roof', 1, 0.5, 6),
    thick: size('Thickness', 0.75, 0.25, 2),
    beaters: yes('Beaters', true),
    rail: pick('Rails', SKINS, 'metal'),
    beater: pick('Beaters’ colour', SKINS, 'trim'),
  },
  build(o, m) {
    const short = Math.min(o.short, o.long);
    const step = o.w / o.n;
    const top = o.up + o.thick;
    for (let i = 0; i < o.n; i++) {
      const x = o.w / 2 - (i + 0.5) * step;
      const half = (o.long - ((o.long - short) * i) / (o.n - 1)) / 2;
      const e = step * 0.43;
      m.part('bar', RAINBOW[i % RAINBOW.length]!, (t) => box(t, x - e, x + e, o.up, top, -half, half));
      fine(m, o.rail, (t) => {
        for (const s of [-1, 1]) disc(t, [x, top, s * half * 0.55], TOP, step * 0.13, 6, 0.05);
      });
    }
    // The two rails under them, closing in with the bars.
    for (const s of [-1, 1])
      m.part('bar_rail', o.rail, (t) => {
        const [a, b] = [(o.long * 0.55) / 2, (short * 0.55) / 2];
        const x = o.w / 2 - step * 0.2;
        prismY(
          t,
          [
            [x, s * a - 0.4],
            [x, s * a + 0.4],
            [-x, s * b + 0.4],
            [-x, s * b - 0.4],
          ],
          0,
          o.up + 0.02,
        );
      });
    if (!o.beaters) return;
    const r = Math.min(1.3, o.w * 0.055);
    for (const [x, z, turn] of [
      [0.12, -0.12, 0.2],
      [-0.08, 0.14, -0.26],
    ] as const) {
      const at: V3 = [x * o.w, top + r * 0.95, z * short];
      const l = Math.min(o.w * 0.42, 11);
      drawn(
        m,
        'beater',
        o.beater,
        (t) => {
          put(
            t,
            made((q) => ball(q, [-l / 2, 0, 0], [r, r, r], 8, 4)),
            at,
            0,
            turn,
          );
        },
        undefined,
        (t) =>
          put(
            t,
            made((q) => ball(q, [-l / 2, 0, 0], [r, r, r], 5, 2)),
            at,
            0,
            turn,
          ),
      );
      nearer(m, 'beater_stick', o.beater, (t) =>
        put(
          t,
          made((q) =>
            spun(
              q,
              'x',
              [
                [0, -l / 2],
                [r * 0.2, -l / 2],
                [r * 0.2, l / 2],
                [0, l / 2],
              ],
              5,
            ),
          ),
          at,
          0,
          turn,
        ),
      );
    }
  },
});

// ---------------------------------------------------------------- the labs

/** A flat-sided shape's face, looking away from a place inside the shape. */
function away(t: Tris, ring: readonly V3[], inside: V3): void {
  const mid = times(
    ring.reduce((a, b): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]),
    1 / ring.length,
  );
  const [a, b] = [minus(ring[1]!, ring[0]!), minus(ring[2]!, ring[1]!)];
  const n = cross(a, b);
  cap(t, ring, dot(n, minus(mid, inside)) > 0 ? n : times(n, -1));
}

/** A box laid square to some way: along its right, its up and out of it, from a place. */
function brick(t: Tris, w: Way, at: V3, u: P2, v: P2, n: P2, open = false): void {
  const p = (a: number, b: number, c: number) => along(at, [w.u, a], [w.v, b], [w.n, c]);
  const mid = p((u[0] + u[1]) / 2, (v[0] + v[1]) / 2, (n[0] + n[1]) / 2);
  for (const c of open ? [n[1]] : n)
    away(t, [p(u[0], v[0], c), p(u[1], v[0], c), p(u[1], v[1], c), p(u[0], v[1], c)], mid);
  for (const a of u) away(t, [p(a, v[0], n[0]), p(a, v[1], n[0]), p(a, v[1], n[1]), p(a, v[0], n[1])], mid);
  for (const b of v) away(t, [p(u[0], b, n[0]), p(u[1], b, n[0]), p(u[1], b, n[1]), p(u[0], b, n[1])], mid);
}

/** A flat shape laid square to some way: its outline along its right and its up, and from how far out to how far. */
function plate(t: Tris, w: Way, at: V3, shape: readonly P2[], n0: number, n1: number): void {
  const ring = wound(shape, true);
  const p = ([a, b]: P2, out: number) => along(at, [w.u, a], [w.v, b], [w.n, out]);
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length]!;
    quad(t, p(a, n0), p(b, n0), p(b, n1), p(a, n1));
  });
  cap(
    t,
    ring.map((q) => p(q, n1)),
    w.n,
  );
  cap(
    t,
    ring.map((q) => p(q, n0)),
    times(w.n, -1),
  );
}

/** A pane and its frame on a face that looks any way. */
function pane(m: Maker, at: V3, w: Way, wide: number, high: number): void {
  m.in('window', () => {
    nearer(m, 'window_frame', 'frame', (t) => sheet(t, at, w, wide, high, 0.05));
    m.part('window_glass', 'glass', (t) => sheet(t, at, w, wide - 0.35, high - 0.35, 0.09));
  });
}

/** The keys of a laptop as a roof: rows of them, a space bar and a pad to stroke. */
export const laptopKeys = piece({
  id: 'tech_laptop_keys',
  name: 'Laptop keys',
  shelf: 'roofs',
  sits: 'top',
  params: {
    w: size('Width', 20, 4, 32),
    d: size('Depth', 12, 3, 28),
    rows: count('Rows of keys', 4, 2, 6),
    n: count('Keys in a row', 9, 6, 14),
    skin: pick('Case', SKINS, 'trim'),
    bed: pick('Under the keys', SKINS, 'metal'),
    key: pick('Keys', SKINS, 'trim'),
    pad: pick('Pad', SKINS, 'metal'),
    enter: pick('One key', SKINS, 'accent'),
  },
  build(o, m) {
    const [x, z] = [o.w / 2, o.d / 2];
    m.part('laptop_case', o.skin, (t) => box(t, -x, x, 0, 0.5, -z, z));
    // The keys take the back two thirds, in a bed; the pad is in front of them.
    const [kx, z0, z1] = [x * 0.9, -z + o.d * 0.34, z - o.d * 0.07];
    m.part('laptop_bed', o.bed, (t) => box(t, -kx, kx, 0.45, 0.6, z0, z1, ['y-']));
    const step = [(2 * kx) / o.n, (z1 - z0) / o.rows] as const;
    const gap = Math.min(step[0], step[1]) * 0.1;
    const key = (t: Tris, a: number, b: number, row: number) =>
      box(t, a + gap, b - gap, 0.55, 0.95, z0 + row * step[1] + gap, z0 + (row + 1) * step[1] - gap, ['y-']);
    drawn(
      m,
      'laptop_key',
      o.key,
      (t) => {
        for (let row = 1; row < o.rows; row++)
          for (let i = 0; i < o.n; i++)
            if (row !== 1 || i) key(t, -kx + i * step[0], -kx + (i + 1) * step[0], row);
        key(t, -kx + step[0], -kx + 2 * step[0], 0);
        key(t, -kx + 2 * step[0], kx - 2 * step[0], 0);
        key(t, kx - 2 * step[0], kx - step[0], 0);
      },
      (t) => {
        for (let row = 1; row < o.rows; row++) key(t, row === 1 ? -kx + step[0] : -kx, kx, row);
        key(t, -kx + 2 * step[0], kx - 2 * step[0], 0);
      },
      (t) => key(t, -kx * 0.94, kx * 0.94, (o.rows - 1) / 2),
    );
    nearer(m, 'laptop_key', o.enter, (t) => {
      key(t, -kx, -kx + step[0], 1);
      key(t, kx - step[0], kx, 0);
      key(t, -kx, -kx + step[0], 0);
    });
    nearer(m, 'laptop_pad', o.pad, (t) =>
      box(t, -x * 0.26, x * 0.26, 0.45, 0.62, -z + o.d * 0.05, z0 - o.d * 0.05, ['y-']),
    );
  },
});

/** The lid of a laptop, standing open: its screen lights up, with windows on it and an arrow. */
export const laptopLid = piece({
  id: 'tech_laptop_lid',
  name: 'Laptop screen',
  shelf: 'walls',
  sits: 'ground',
  params: {
    w: size('Width', 20, 4, 32),
    h: size('Height', 10, 3, 24),
    lean: size('Leans back', 1.5, 0, 8),
    thick: size('Thickness', 0.8, 0.3, 2),
    skin: pick('Case', SKINS, 'trim'),
    screen: pick('Edge of the screen', SKINS, 'metal'),
    a: pick('One window', SKINS, 'accent'),
    b: pick('Another', SKINS, 'awning'),
    c: pick('A third', SKINS, 'sign'),
  },
  build(o, m) {
    const v = unit([0, o.h, o.lean]);
    const w = way([0, v[2], -v[1]], v);
    const long = hypot(o.h, o.lean);
    const at: V3 = [0, 0, 0];
    const x = o.w / 2;
    m.part('laptop_lid', o.skin, (t) => {
      // (Its foot is level, on what it stands on.)
      const e = o.thick / Math.max(0.5, v[1]);
      prismX(
        t,
        [
          [0, 0],
          [o.lean, o.h],
          [o.lean + e, o.h],
          [e, 0],
        ],
        -x,
        x,
      );
    });
    // A badge on its back.
    const back = way(times(w.n, -1), v);
    nearer(m, 'laptop_badge', o.a, (t) => {
      const R = o.h * 0.16;
      const from = along(at, [v, long * 0.52], [back.n, o.thick - 0.1]);
      plate(t, back, from, heart(R), 0, 0.25);
    });
    const edge = Math.min(0.8, o.h * 0.08);
    m.part('laptop_screen', o.screen, (t) =>
      brick(t, w, at, [-x + edge * 0.6, x - edge * 0.6], [edge * 0.8, long - edge * 0.6], [-0.05, 0.08]),
    );
    m.part(LAMP, 'shop_glass', (t) =>
      brick(t, w, at, [-x + edge, x - edge], [edge * 1.2, long - edge], [0, 0.14]),
    );
    // Windows open on it, each with a bar along its top.
    const [sw, sh] = [o.w - 2 * edge, long - 2.2 * edge];
    const on = (a: number, b: number): V3 => along(at, [w.u, (a - 0.5) * sw], [w.v, edge * 1.2 + b * sh]);
    const wins: [number, number, number, number, Role][] = [
      [0.08, 0.3, 0.42, 0.56, o.a],
      [0.56, 0.42, 0.34, 0.44, o.b],
      [0.4, 0.14, 0.32, 0.36, o.c],
    ];
    wins.forEach(([a, b, ww, wh, skin], i) => {
      const out = 0.14 + i * 0.1;
      const [p, q] = [on(a, b), [ww * sw, wh * sh] as const];
      nearer(m, 'app', 'trim', (t) => brick(t, w, p, [0, q[0]], [0, q[1]], [out, out + 0.08], true));
      drawn(
        m,
        'app',
        skin,
        (t) => {
          brick(t, w, p, [0, q[0]], [q[1] * 0.8, q[1]], [out + 0.06, out + 0.14], true);
          if (i === 0)
            for (let k = 0; k < 4; k++)
              brick(
                t,
                w,
                p,
                [q[0] * (0.1 + k * 0.21), q[0] * (0.24 + k * 0.21)],
                [q[1] * 0.08, q[1] * (0.25 + 0.12 * k)],
                [out + 0.06, out + 0.12],
                true,
              );
          else
            brick(
              t,
              w,
              p,
              [q[0] * 0.12, q[0] * 0.88],
              [q[1] * 0.14, q[1] * 0.62],
              [out + 0.06, out + 0.12],
              true,
            );
        },
        undefined,
        (t) => sheet(t, along(p, [w.u, q[0] / 2], [w.v, q[1] / 2]), w, q[0], q[1], 0.24),
      );
    });
    // The arrow.
    const s = Math.min(o.h * 0.16, 1.8);
    const arrow: P2[] = [
      [0, 0],
      [0, -1.45],
      [0.34, -1.12],
      [0.62, -1.7],
      [0.9, -1.56],
      [0.62, -1],
      [1.02, -0.98],
    ];
    const tip = on(0.76, 0.42);
    for (const [k, skin, out] of [
      [1, o.screen, 0.46],
      [0.74, 'trim', 0.54],
    ] as const)
      nearer(m, 'cursor', skin, (t) =>
        plate(
          t,
          w,
          tip,
          arrow.map(([a, b]): P2 => [((a - 0.36) * k + 0.36) * s, ((b + 0.75) * k - 0.75) * s]),
          out - 0.12,
          out,
        ),
      );
  },
});

/** A wind tunnel: a tube with a wide mouth, a fan in it as tall as a house, and glass round its waist. */
export const windTunnel = piece({
  id: 'tech_wind_tunnel',
  name: 'Wind tunnel',
  shelf: 'industry',
  sits: 'ground',
  params: {
    l: size('Length', 20, 6, 32),
    r: size('Mouth', 5, 1.5, 9),
    up: size('Clear of the ground', 0.75, 0.25, 6),
    blades: count('Blades', 6, 3, 9),
    skin: pick('Tube', SKINS, 'trim'),
    band: pick('Bands', SKINS, 'accent'),
    blade: pick('Blades’ colour', SKINS, 'awning'),
    dark: pick('Inside', SKINS, 'metal'),
    foot: pick('Feet', SKINS, 'wall_alt'),
  },
  build(o, m) {
    const { l, r } = o;
    const y = o.up + r;
    const [z0, z1] = [-l / 2, l / 2];
    const at: V3 = [0, y, 0];
    const waist = r * 0.6;
    const line: P2[] = [
      [r * 0.9, z0],
      [r, z0 + 0.15],
      [r, z0 + l * 0.05],
      [r * 0.92, z0 + l * 0.13],
      [waist, z0 + l * 0.32],
      [waist, z0 + l * 0.56],
      [r * 0.86, z1],
      [r * 0.72, z1],
    ];
    const deep = z0 + Math.min(1.8, l * 0.12);
    drawn(
      m,
      'tunnel',
      o.skin,
      (t) => spun(t, 'z', line, 16, at),
      undefined,
      (t) => spun(t, 'z', [line[0]!, line[2]!, line[4]!, line[5]!, line[6]!, [0, z1]], 8, at),
    );
    // The dark inside, front and back.
    drawn(
      m,
      'tunnel_inside',
      o.dark,
      (t) =>
        spun(
          t,
          'z',
          [
            [0, deep],
            [r * 0.82, deep],
            [r * 0.9, z0],
          ],
          16,
          at,
        ),
      undefined,
      (t) =>
        spun(
          t,
          'z',
          [
            [0, deep],
            [r * 0.9, z0],
          ],
          8,
          at,
        ),
    );
    nearer(m, 'tunnel_inside', o.dark, (t) =>
      spun(
        t,
        'z',
        [
          [r * 0.72, z1],
          [0, z1],
        ],
        16,
        at,
      ),
    );
    const band =
      (a: number, b: number, q: number): Make =>
      (t) =>
        spun(
          t,
          'z',
          [
            [q, a],
            [q + 0.22, a],
            [q + 0.22, b],
            [q, b],
          ],
          16,
          at,
        );
    nearer(m, 'tunnel_band', o.band, (t) => {
      band(z0 + 0.15, z0 + l * 0.05, r - 0.02)(t);
      band(z1 - l * 0.04, z1, r * 0.84)(t);
    });
    // Glass round its waist, where whatever is being tried stands in the wind.
    m.part('window_band', 'glass', (t) =>
      spun(
        t,
        'z',
        [
          [waist, z0 + l * 0.35],
          [waist + 0.12, z0 + l * 0.35],
          [waist + 0.12, z0 + l * 0.53],
          [waist, z0 + l * 0.53],
        ],
        16,
        at,
      ),
    );
    fine(m, o.band, (t) => {
      for (const k of [0.34, 0.44, 0.54])
        spun(
          t,
          'z',
          [
            [waist, z0 + l * k - 0.15],
            [waist + 0.25, z0 + l * k - 0.15],
            [waist + 0.25, z0 + l * k + 0.15],
            [waist, z0 + l * k + 0.15],
          ],
          16,
          at,
        );
    });
    // The fan.
    const fan = z0 + 0.9;
    const blades =
      (n: number, thick: number): Make =>
      (t) => {
        for (let i = 0; i < n; i++) {
          const [c, s] = cosSin(1 + (4 * i) / n);
          const flat = way([0, 0, -1], [c, s, 0]);
          const w = way(unit(along(flat.n, [flat.u, 0.45])), flat.v);
          const hub: V3 = [c * r * 0.14, y + s * r * 0.14, fan];
          const half = (Math.min(0.62, 2 / n) * r) / 2;
          const p = (a: number, b: number, e: number) => along(hub, [w.u, a], [w.v, b], [w.n, e]);
          const ring = (b: number, k: number, e: number) => [p(-half * k, b, e), p(half * k, b, e)] as const;
          const [[a0, b0], [a1, b1], [a2, b2], [a3, b3]] = [
            ring(0, 0.45, thick),
            ring(r * 0.68, 1, thick),
            ring(0, 0.45, 0),
            ring(r * 0.68, 1, 0),
          ];
          const mid = p(0, r * 0.34, thick / 2);
          for (const f of [
            [a0, b0, b1, a1],
            [a2, b2, b3, a3],
            [a0, a1, a3, a2],
            [b0, b1, b3, b2],
            [a1, b1, b3, a3],
            [a0, b0, b2, a2],
          ])
            away(t, f, mid);
        }
      };
    drawn(m, 'fan', o.blade, blades(o.blades, 0.2), undefined, blades(5, 0.2));
    nearer(m, 'fan_hub', o.band, (t) =>
      spun(
        t,
        'z',
        [
          [0, fan - 0.9],
          [r * 0.12, fan - 0.6],
          [r * 0.18, fan],
          [r * 0.18, deep],
          [0, deep],
        ],
        8,
        at,
      ),
    );
    // Its feet.
    m.part('tunnel_foot', o.foot, (t) => {
      for (const [k, q] of [
        [0.15, 0.9],
        [0.44, 0.6],
        [0.93, 0.8],
      ] as const) {
        const z = z0 + l * k;
        const [half, d] = [r * q * 0.62, Math.min(0.75, l * 0.04)];
        box(t, -half, half, 0, y - r * q * 0.74, z - d, z + d, ['y-']);
      }
    });
  },
});

/** A kite on its string, blown out straight. */
export const kite = piece({
  id: 'tech_kite',
  name: 'Kite',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    s: size('Size', 3, 1, 8),
    up: size('Height', 9, 2, 20),
    z: size('Blown back', 5, -12, 12),
    skin: pick('Colour', SKINS, 'accent'),
    second: pick('Other half', SKINS, 'sign'),
    post: pick('Post', SKINS, 'metal'),
  },
  build(o, m) {
    const { s } = o;
    const low = Math.min(1.5, o.up / 3);
    nearer(m, 'kite_post', o.post, (t) => {
      drum(
        t,
        [
          [0.16, 0],
          [0.12, low],
        ],
        5,
      );
      rod(t, [0, low, 0], [0, o.up, o.z], 0.05);
    });
    // Two halves of a diamond, folded a little along its spine and leant into the wind.
    const [top, foot]: V3[] = [
      [0, o.up + s * 0.55, o.z + s * 0.35],
      [0, o.up - s * 0.75, o.z - s * 0.45],
    ];
    for (const [e, skin] of [
      [1, o.skin],
      [-1, o.second],
    ] as const)
      m.part('kite', skin, (t) => {
        const side: V3 = [e * s * 0.6, o.up + s * 0.12, o.z + s * 0.24];
        const back = (p: V3): V3 => [p[0], p[1] - 0.08, p[2] + 0.14];
        const ring = [top!, foot!, side];
        const mid = times(
          ring.reduce((a, b): V3 => along(a, [b, 1])),
          1 / 3,
        );
        const inside = along(mid, [[0, -0.04, 0.07], 1]);
        away(t, ring, inside);
        away(t, ring.map(back), inside);
        ring.forEach((p, i) => away(t, [p, ring[(i + 1) % 3]!, back(ring[(i + 1) % 3]!), back(p)], inside));
      });
    // Bows along its tail.
    nearer(m, 'kite_tail', o.second, (t) => {
      const way: V3[] = Array.from({ length: 5 }, (_, i) => [
        (i % 2 ? 0.16 : -0.16) * s * (i ? 1 : 0),
        foot![1] - s * 0.05 * i - s * 0.05,
        foot![2] + s * 0.42 * i,
      ]);
      for (let i = 0; i < 4; i++) rod(t, way[i]!, way[i + 1]!, 0.05);
      for (let i = 1; i < 5; i++) ball(t, way[i]!, [s * 0.15, s * 0.07, s * 0.07], 4, 2);
    });
  },
});

/** A farm on a stalk: round gardens, one over another, each turned on from the last like leaves up a stem. */
export const skyFarm = piece({
  id: 'tech_sky_farm',
  name: 'Sky farm',
  shelf: 'garden',
  sits: 'ground',
  params: {
    r: size('Stem', 2.75, 1, 6),
    n: count('Gardens', 5, 2, 8),
    wide: size('A garden’s radius', 5.5, 2, 9),
    first: size('The first’s height', 3.5, 1, 10),
    step: size('From one to the next', 3.25, 1.5, 6),
    out: size('Out from the stem', 3.5, 0, 6),
    turn: size('Turned on', 0.8, 0, 2),
    from: size('Turned to begin with', 0, 0, 4),
    skin: pick('Trays', SKINS, 'trim'),
    a: pick('Crop', SKINS, 'accent'),
    b: pick('Next crop', SKINS, 'sign'),
    c: pick('Next', SKINS, 'wood'),
    d: pick('And next', SKINS, 'awning'),
  },
  build(o, m) {
    const top = o.first + (o.n - 1) * o.step;
    m.part('stem', o.skin, (t) =>
      lathe(
        t,
        [
          [o.r * 0.94, 0],
          [o.r * 0.94, top + 0.4],
          [0, top + 0.4],
        ],
        10,
      ),
    );
    const glass =
      (n: number): Make =>
      (t) => {
        for (let i = 0; i < o.n; i++) {
          const y0 = i ? o.first + (i - 1) * o.step + 1.2 : 0.3;
          const y1 = o.first + i * o.step - 0.15;
          if (y1 - y0 > 0.5)
            lathe(
              t,
              [
                [o.r * 0.94, y0],
                [o.r, y0],
                [o.r, y1],
                [o.r * 0.94, y1],
              ],
              n,
            );
        }
      };
    nearer(m, 'window_band', 'glass', glass(10));
    const trays = Array.from({ length: o.n }, (_, i) => {
      const [c, s] = cosSin(o.from + i * o.turn);
      // (The higher, the smaller, so the sun gets to all of them.)
      const k = 1 - 0.07 * i;
      return { x: c * o.out * k, z: s * o.out * k, y: o.first + i * o.step, R: o.wide * k };
    });
    drawn(
      m,
      'tray',
      o.skin,
      (t) => {
        for (const { x, y, z, R } of trays)
          lathe(
            t,
            [
              [0, y - 0.1],
              [R * 0.72, y - 0.1],
              [R, y + 0.45],
              [R, y + 1.05],
              [R - 0.35, y + 1.05],
              [R - 0.35, y + 0.62],
              [0, y + 0.62],
            ],
            14,
            x,
            z,
          );
      },
      undefined,
      (t) => {
        for (const { x, y, z, R } of trays)
          lathe(
            t,
            [
              [R * 0.6, y],
              [R, y + 0.7],
              [0, y + 0.9],
            ],
            8,
            x,
            z,
          );
      },
    );
    nearer(m, 'grass', 'grass', (t) => {
      for (const { x, y, z, R } of trays)
        lathe(
          t,
          [
            [R - 0.35, y + 0.7],
            [0, y + 0.7],
          ],
          14,
          x,
          z,
        );
    });
    // Rows of whatever grows there.
    [o.a, o.b, o.c, o.d].forEach((skin, c) => {
      const mine = trays.filter((_, i) => i % 4 === c);
      if (!mine.length) return;
      const rows =
        (n: number, high: number): Make =>
        (t) => {
          for (const { x, y, z, R } of mine) {
            const q = R - 0.75;
            const step = (2 * q) / n;
            for (let i = 0; i < n; i++) {
              const a = -q + (i + 0.5) * step;
              const half = Math.sqrt(q * q - a * a) * 0.96;
              prismX(
                t,
                [
                  [z + a - step * 0.34, y + 0.68],
                  [z + a + step * 0.34, y + 0.68],
                  [z + a + step * 0.24, y + 0.68 + high],
                  [z + a - step * 0.24, y + 0.68 + high],
                ],
                x - half,
                x + half,
              );
            }
          }
        };
      drawn(m, 'crop', skin, rows(6, 0.4), undefined, rows(2, 0.4));
    });
  },
});

/** An egg as big as a house, cracked open, and a baby dinosaur looking out with the lid on its head. */
export const dinoEgg = piece({
  id: 'tech_dino_egg',
  name: 'Hatching dinosaur',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    r: size('Egg', 5, 1.5, 9),
    skin: pick('Shell', SKINS, 'trim'),
    spot: pick('Spots', SKINS, 'awning'),
    dino: pick('Dinosaur', SKINS, 'door'),
    pale: pick('Its nose and tummy', SKINS, 'sign'),
    crest: pick('Its crest', SKINS, 'accent'),
    dark: pick('Its eyes', SKINS, 'metal'),
  },
  build(o, m) {
    const u = o.r / 5;
    const at = (a: number, y: number, q: number): V3 => {
      const [c, s] = cosSin(-a);
      return [c * q * u, y * u, s * q * u];
    };
    const ring = (n: number, q: number, y: number, jag = 0) =>
      Array.from({ length: n }, (_, i) => at((i * 4) / n, y + (i % 2 ? jag : -jag), q));
    /** The lower half of the shell, its edge broken all round, and the inside of it. */
    const shell =
      (n: number): Make =>
      (t) => {
        const line = (
          [
            [2.9, 0],
            [4.3, 1.4],
            [5, 3.6],
            [4.85, 5.4],
          ] as P2[]
        ).map(([q, y]) => ring(n, q, y));
        loft(t, [
          [[0, 0, 0]],
          ...line,
          ring(n, 4.55, 6.9, 0.65),
          ring(n, 4.2, 6.9, 0.65),
          ring(n, 4.2, 5.6),
          [[0, 5.6 * u, 0]],
        ]);
      };
    drawn(m, 'shell', o.skin, shell(14), undefined, shell(6));
    nearer(m, 'spot', o.spot, (t) => {
      // Each in the middle of one flat of the shell: which flat, which row of them, how big.
      const spots: [number, number, number][] = [
        [10, 1, 0.85],
        [8, 2, 0.6],
        [12, 0, 0.6],
        [12, 2, 0.75],
        [1, 1, 0.8],
        [3, 2, 0.6],
        [4, 0, 0.7],
        [6, 1, 0.8],
        [0, 2, 0.5],
        [8, 0, 0.7],
      ];
      const rows: [P2, P2][] = [
        [
          [2.9, 0],
          [4.3, 1.4],
        ],
        [
          [4.3, 1.4],
          [5, 3.6],
        ],
        [
          [5, 3.6],
          [4.85, 5.4],
        ],
      ];
      for (const [i, row, q] of spots) {
        const [[r0, y0], [r1, y1]] = rows[row]!;
        const a = ((i + 0.5) * 4) / 14;
        const [p, e] = [at(a, y0, r0 * 0.975), at(a, y1, r1 * 0.975)];
        const [c, s] = cosSin(-a);
        const v = unit(minus(e, p));
        const n = unit(cross(v, cross([c, 0, s], v)));
        disc(t, times(along(p, [e, 1]), 0.5), way(n, v), q * u, 7, 0.07);
      }
    });
    // The dinosaur: neck, head and snout, looking at the road.
    const head: V3 = [0, 10.4 * u, -0.7 * u];
    const lump =
      (p: V3, q: V3, n: number, k: number): Make =>
      (t) =>
        ball(t, times(p, u), times(q, u), n, k);
    drawn(
      m,
      'dino',
      o.dino,
      (t) => {
        tube(
          t,
          [
            [0, 5.4 * u, 0.6 * u],
            [0, 7.4 * u, 0.5 * u],
            [0, 9.6 * u, 0],
          ],
          [2.7 * u, 2.2 * u, 1.7 * u],
          9,
        );
        ball(t, head, [2.5 * u, 2.1 * u, 2.4 * u], 9, 5);
        ball(t, [0, 9.75 * u, -2.7 * u], [1.75 * u, 1.25 * u, 1.75 * u], 8, 4);
        // Two short arms over the edge.
        for (const e of [-1, 1])
          tube(
            t,
            [
              [e * 1.9 * u, 7.6 * u, -1.2 * u],
              [e * 2.4 * u, 7.9 * u, -3.4 * u],
              [e * 2.3 * u, 7.2 * u, -4.7 * u],
            ],
            [0.6 * u, 0.55 * u, 0.5 * u],
            6,
          );
      },
      undefined,
      (t) => {
        tube(
          t,
          [
            [0, 5.4 * u, 0.4 * u],
            [0, 9.8 * u, 0],
          ],
          2 * u,
          5,
        );
        ball(t, head, [2.5 * u, 2.1 * u, 2.4 * u], 6, 3);
        ball(t, [0, 9.75 * u, -2.7 * u], [1.75 * u, 1.25 * u, 1.75 * u], 5, 2);
      },
    );
    nearer(m, 'dino_pale', o.pale, lump([0, 9.3, -2.85], [1.5, 1, 1.75], 8, 3));
    for (const e of [-1, 1]) {
      nearer(m, 'eye', 'trim', lump([e * 1.35, 11.5, -2.15], [0.75, 0.85, 0.65], 7, 4));
      nearer(m, 'eye', o.dark, lump([e * 1.4, 11.5, -2.62], [0.4, 0.52, 0.36], 6, 4));
      fine(m, 'trim', lump([e * 1.55, 11.75, -2.92], [0.14, 0.16, 0.12], 4, 2));
      fine(m, o.dark, lump([e * 0.6, 10.35, -4.1], [0.16, 0.13, 0.13], 4, 2));
      fine(m, o.crest, lump([e * 2, 10.2, -2.05], [0.35, 0.28, 0.35], 6, 2));
    }
    // A crest down the back of its neck.
    nearer(m, 'dino_crest', o.crest, (t) => {
      for (const [y, z, q] of [
        [11.3, 1.5, 0.95],
        [9.7, 2, 0.9],
        [8.2, 2.5, 0.8],
      ] as const)
        prismX(
          t,
          (
            [
              [-1.1, 0.75],
              [1.25, 0.3],
              [-0.6, -0.95],
            ] as P2[]
          ).map(([a, b]): P2 => [(z + a * q) * u, (y + b * q) * u]),
          -0.28 * u,
          0.28 * u,
        );
    });
    // And the top of the egg for a hat.
    const hat =
      (n: number): Make =>
      (t) =>
        put(
          t,
          made((q) =>
            loft(q, [
              [[0, 0.9 * u, 0]],
              ring(n, 1.9, 0.7),
              ring(n, 2.05, 0.2, 0.42),
              ring(n, 2.35, 0.2, 0.42),
              ring(n, 1.95, 1.4),
              ring(n, 1.05, 2.15),
              [[0, 2.4 * u, 0]],
            ]),
          ),
          [0.25 * u, 11.7 * u, -0.1 * u],
          0.12,
          0,
          -0.14,
        );
    drawn(m, 'shell_hat', o.skin, hat(12), undefined, hat(6));
  },
});

/** Two strands twisted round each other with coloured rungs between, lying along a roof: the ladder of life. */
export const helix = piece({
  id: 'tech_helix',
  name: 'Giant twisted ladder',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    l: size('Length', 18, 5, 30),
    r: size('Radius', 2.75, 0.75, 6),
    up: size('Clear of the roof', 0.75, 0, 8),
    turns: size('Turns', 1.5, 0.5, 4),
    n: count('Rungs', 13, 3, 24),
    thick: size('Thickness', 0.45, 0.15, 1),
    skin: pick('One strand', SKINS, 'trim'),
    second: pick('The other', SKINS, 'metal'),
    a: pick('Rung', SKINS, 'accent'),
    b: pick('Its other half', SKINS, 'sign'),
    c: pick('Next rung', SKINS, 'awning'),
    d: pick('Its other half too', SKINS, 'wood'),
    leg: pick('Legs', SKINS, 'metal'),
  },
  build(o, m) {
    const y = o.up + o.r + o.thick;
    const at = (k: number, half: 0 | 1, q = 1): V3 => {
      const [c, s] = cosSin(0.5 + k * o.turns * 4 + half * 2);
      return [o.l / 2 - k * o.l, y + s * o.r * q, c * o.r * q];
    };
    const strand =
      (half: 0 | 1, n: number, flats: number): Make =>
      (t) =>
        tube(
          t,
          Array.from({ length: n + 1 }, (_, i) => at(i / n, half)),
          o.thick,
          flats,
        );
    const steps = Math.max(5, Math.ceil(o.turns * 9));
    for (const [half, skin] of [
      [0, o.skin],
      [1, o.second],
    ] as const)
      drawn(
        m,
        'strand',
        skin,
        strand(half, steps, 6),
        undefined,
        strand(half, Math.max(4, Math.ceil(o.turns * 5)), 3),
      );
    const w = o.thick * 0.72;
    [o.a, o.b, o.c, o.d].forEach((skin, i) => {
      const half = (i % 2) as 0 | 1;
      const rungs =
        (every: number, flats: number, q: number): Make =>
        (t) => {
          for (let k = i < 2 ? 0 : 1; k < o.n; k += 2 * every) {
            const f = (k + 0.5) / o.n;
            tube(t, [at(f, half, 0), at(f, half, 0.97)], q, flats);
          }
        };
      drawn(m, 'rung', skin, rungs(1, 5, w), undefined, rungs(o.n > 8 ? 2 : 1, 3, w * 1.3));
    });
    // Legs in twos, wherever a strand comes lowest.
    m.part('ladder_leg', o.leg, (t) => {
      for (let j = 0; (j + 0.25) / o.turns < 2; j++) {
        const k = (j + 0.25) / (o.turns * 2);
        if (k < 0.02 || k > 0.98) continue;
        const [x, low] = at(k, j % 2 ? 0 : 1);
        for (const e of [-1, 1])
          rod(t, [x, 0, e * o.r * 0.55], [x, low, e * o.thick * 0.3], Math.min(0.3, o.thick * 0.6));
      }
    });
  },
});

/** A tower three-sided like a prism, all of glass: a flat face to the road and a corner to the back. */
export const prism = piece({
  id: 'tech_prism',
  name: 'Prism tower',
  shelf: 'walls',
  sits: 'ground',
  params: {
    s: size('Side', 11, 3, 24),
    h: size('Height', 14, 3, 60),
    rows: count('Storeys', 4, 1, 16),
    cols: count('Panes along a side', 3, 1, 8),
    foot: size('Below the glass', 0.5, 0, 8),
    skin: pick('Frame', SKINS, 'trim'),
    door: yes('Leave room for a door', true),
  },
  build(o, m) {
    const high = o.s * 0.866;
    // Front left, front right, and the corner at the back; its middle is over the piece's own.
    const p: P2[] = [
      [o.s / 2, -high / 3],
      [-o.s / 2, -high / 3],
      [0, (high * 2) / 3],
    ];
    m.part('prism', o.skin, (t) => prismY(t, p, 0, o.h, { open: 'start' }));
    const rows = (o.h - o.foot - 0.5) / o.rows;
    p.forEach((a, side) => {
      const b = p[(side + 1) % 3]!;
      const u = unit([b[0] - a[0], 0, b[1] - a[1]]);
      const w = way(unit(cross(u, [0, 1, 0])));
      const edge = Math.min(0.7, o.s * 0.08);
      const step = (o.s - 2 * edge) / o.cols;
      for (let i = 0; i < o.rows; i++)
        for (let k = 0; k < o.cols; k++) {
          if (o.door && !side && !i && k === (o.cols - 1) / 2) continue;
          const c = along([a[0], o.foot + 0.15 + (i + 0.5) * rows, a[1]], [u, edge + (k + 0.5) * step]);
          m.in('window', () =>
            m.part('window_glass', 'glass', (t) => sheet(t, c, w, step - 0.3, rows - 0.3, 0.08)),
          );
        }
    });
    // Its top, glass too: a triangle that shines at night.
    m.part(LAMP, 'shop_glass', (t) =>
      prismY(t, offset(plan(p), -Math.min(1.1, o.s * 0.12)), o.h - 0.05, o.h + 0.35, { open: 'start' }),
    );
  },
});

/** Six low halls spreading out from one place, each roof its own colour: what a prism makes of daylight. */
export const rainbowFan = piece({
  id: 'tech_rainbow_fan',
  name: 'Rainbow of halls',
  shelf: 'walls',
  sits: 'ground',
  params: {
    l: size('Length', 15, 8, 28),
    near: size('Width at its narrow end', 3, 0.75, 12),
    wide: size('Width at its wide end', 21, 3, 30),
    aim: size('Swings back', 0, -12, 12),
    low: size('Height at its narrow end', 3, 1.5, 12),
    high: size('Height at its wide end', 5.5, 1.5, 16),
    n: count('Colours', 6, 3, 7),
    step: size('Each higher than the last', 0.35, 0, 1.5, 0.05),
    skin: pick('Walls', WALL_SKINS, 'wall'),
    windows: yes('Windows', true),
  },
  build(o, m) {
    const x = o.l / 2;
    // Where colour `k` begins, front to back, at the narrow end (+x) and at the wide one.
    const z = (k: number, e: 0 | 1) => (e ? o.aim + (k / o.n - 0.5) * o.wide : (k / o.n - 0.5) * o.near);
    const y = (k: number, e: 0 | 1) => (e ? o.high : o.low) + (k - (o.n - 1) / 2) * o.step * (e ? 1 : 0.5);
    const P = (k: number, e: 0 | 1, high: number): V3 => [e ? -x : x, high, z(k, e)];
    m.part('wall', o.skin, (t) => {
      const mid: V3 = [0, 1, o.aim / 2];
      for (let k = 0; k < o.n; k++) {
        const [h0, h1] = [y(k, 0), y(k, 1)];
        away(t, [P(k, 1, 0), P(k + 1, 1, 0), P(k + 1, 1, h1), P(k, 1, h1)], mid);
        away(t, [P(k, 0, 0), P(k + 1, 0, 0), P(k + 1, 0, h0), P(k, 0, h0)], mid);
      }
      // (And the step up from each to the next.)
      for (let k = 1; k < o.n && o.step; k++)
        away(
          t,
          [P(k, 0, y(k - 1, 0)), P(k, 1, y(k - 1, 1)), P(k, 1, y(k, 1)), P(k, 0, y(k, 0))],
          [0, 1, o.wide * 2],
        );
      for (const [k, i] of [
        [0, 0],
        [o.n, o.n - 1],
      ] as const)
        away(t, [P(k, 0, 0), P(k, 1, 0), P(k, 1, y(i, 1)), P(k, 0, y(i, 0))], mid);
    });
    // The roofs, each a slab that hangs over a little.
    for (let k = 0; k < o.n; k++)
      m.part('roof', RAINBOW[k % RAINBOW.length]!, (t) => {
        const over = 0.35;
        const q = (i: number, e: 0 | 1, by: number, up: number): V3 => {
          const b = P(i, e, y(k, e) + up);
          if (!e) return [b[0], b[1], b[2] + by];
          // (Past the end wall, the way it was going.)
          const on = over / o.l;
          return [b[0] - over, b[1] + on * (y(k, 1) - y(k, 0)), b[2] + by + on * (z(i, 1) - z(i, 0))];
        };
        const [a, b] = [k ? 0 : -over, k === o.n - 1 ? over : 0];
        const [lo, hi] = [-0.1, 0.5];
        const c = [q(k, 0, a, lo), q(k + 1, 0, b, lo), q(k + 1, 1, b, lo), q(k, 1, a, lo)];
        const d = [q(k, 0, a, hi), q(k + 1, 0, b, hi), q(k + 1, 1, b, hi), q(k, 1, a, hi)];
        const mid = times(along(c[0]!, [c[2]!, 1], [d[0]!, 1], [d[2]!, 1]), 0.25);
        away(t, c, mid);
        away(t, d, mid);
        for (let i = 0; i < 4; i++) away(t, [c[i]!, c[(i + 1) % 4]!, d[(i + 1) % 4]!, d[i]!], mid);
      });
    if (!o.windows) return;
    const wide = o.wide / o.n;
    for (let k = 0; k < o.n && wide > 1.2; k++) {
      const h = y(k, 1) - 0.4;
      if (h > 1.2) pane(m, [-x, h * 0.5, z(k + 0.5, 1)], RIGHT, wide * 0.66, h * 0.62);
    }
    for (const [k, i, e] of [
      [0, 0, -1],
      [o.n, o.n - 1, 1],
    ] as const) {
      const [a, b] = [P(k, 0, 0), P(k, 1, 0)];
      const u = unit(minus(b, a));
      const n = unit(cross(u, [0, 1, 0]));
      const w = way(n[2] * e > 0 ? n : times(n, -1));
      const long = hypot(b[0] - a[0], b[2] - a[2]);
      const count = Math.max(1, Math.floor(long / 3.6));
      for (let j = 1; j < count; j++) {
        const f = (j + 0.5) / count;
        const h = y(i, 0) + (y(i, 1) - y(i, 0)) * f - 0.4;
        if (h > 1.2)
          pane(
            m,
            along([a[0], h * 0.5, a[2]], [u, f * long]),
            w,
            Math.min(2.5, long / count - 0.7),
            h * 0.55,
          );
      }
    }
  },
});

/** A cloud, the sun looking out from behind it, and a few big drops on their way down. */
export const cloud = piece({
  id: 'tech_cloud',
  name: 'Giant cloud',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    w: size('Width', 15, 4, 28),
    d: size('Depth', 9, 2, 20),
    h: size('Height', 7, 2, 16),
    drops: count('Drops', 5, 0, 9),
    fall: size('Drops hang down', 2.5, 0.5, 10),
    sun: yes('Sun', true),
    skin: pick('Cloud', SKINS, 'trim'),
    gold: pick('Sun’s colour', SKINS, 'sign'),
    drop: pick('Drops’ colour', SKINS, 'metal'),
  },
  build(o, m) {
    const { w, d, h } = o;
    // Middles in shares of its size, front to back; how wide, how high, how deep.
    const puffs: [number, number, number, number, number, number][] = [
      [0.02, 0.5, 0.02, 0.27, 0.5, 0.42],
      [0.29, 0.34, -0.03, 0.2, 0.34, 0.36],
      [-0.27, 0.38, 0, 0.22, 0.38, 0.38],
      [0.14, 0.4, -0.2, 0.2, 0.36, 0.3],
      [-0.11, 0.34, -0.22, 0.21, 0.33, 0.28],
      [-0.08, 0.36, 0.22, 0.24, 0.36, 0.28],
      [0.19, 0.32, 0.22, 0.17, 0.3, 0.26],
      [0.42, 0.22, 0.04, 0.1, 0.2, 0.2],
      [-0.42, 0.24, 0.02, 0.11, 0.22, 0.22],
    ];
    const heap =
      (n: number, k: number, few: number): Make =>
      (t) => {
        for (const [x, y, z, a, b, c] of puffs.slice(0, few))
          ball(t, [x * w, y * h, z * d], [a * w, b * h, c * d], n, k);
      };
    drawn(m, 'cloud', o.skin, heap(11, 6, 9), heap(8, 5, 9), heap(6, 3, 6));
    if (o.sun) {
      const [r, at] = [h * 0.42, [w * 0.3, h * 0.86, d * 0.16] as V3];
      drawn(
        m,
        'sun',
        o.gold,
        (t) => ball(t, at, [r, r, r], 10, 5),
        undefined,
        (t) => ball(t, at, [r, r, r], 6, 3),
      );
      nearer(m, 'sun', o.gold, (t) => {
        // Its rays, in a ring that faces the road and the sky.
        for (let i = 0; i < 9; i++) {
          const [c, s] = cosSin((i * 4) / 9 + 0.2);
          const v: V3 = unit([c, s * 0.8, s * 0.6]);
          const foot = along(at, [v, r * 1.18]);
          tube(t, [foot, along(foot, [v, r * 0.5])], [r * 0.2, 0], 4);
        }
      });
    }
    if (!o.drops) return;
    const s = Math.min(0.62, h * 0.09);
    const places = Array.from({ length: o.drops }, (_, i): V3 => {
      const k = o.drops === 1 ? 0 : i / (o.drops - 1) - 0.5;
      return [k * w * 0.72, -o.fall * (0.35 + 0.65 * ((i * 3) % 5) * 0.25), (i % 2 ? 0.26 : -0.24) * d];
    });
    nearer(m, 'drop', o.drop, (t) => {
      for (const [x, y, z] of places)
        drum(
          t,
          [
            [s * 0.72, y - s * 0.7],
            [s, y],
            [s * 0.6, y + s],
            [0.02, y + s * 2.2],
          ],
          7,
          x,
          z,
        );
    });
    fine(m, 'trim', (t) => {
      for (const [x, y, z] of places) rod(t, [x, y + s * 2.1, z], [x, h * 0.3, z], 0.05);
    });
  },
});

/** A gyroscope: a heavy wheel in rings within rings, every one free to turn, on its stand. */
export const gyroscope = piece({
  id: 'tech_gyroscope',
  name: 'Giant gyroscope',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    r: size('Outer ring', 5, 1.5, 10),
    foot: size('Height of its stand', 1.5, 0.5, 8),
    skin: pick('Outer ring’s colour', SKINS, 'accent'),
    second: pick('Middle ring', SKINS, 'sign'),
    third: pick('Inner ring', SKINS, 'trim'),
    wheel: pick('Wheel', SKINS, 'awning'),
    metal: pick('Stand', SKINS, 'metal'),
  },
  build(o, m) {
    const { r } = o;
    const y = o.foot + r;
    const at: V3 = [0, y, 0];
    const ring =
      (R: number, n: number, half: number, deep: number, turn: V3): Make =>
      (t) =>
        put(
          t,
          made((q) => hoop(q, R, R - deep, half, n)),
          at,
          ...turn,
        );
    // How each is turned: the outer faces the road, the next swings about an upright line, the last leans.
    const [a, b, c]: V3[] = [
      [0, 0, 0],
      [0, 0.62, 0],
      [0.62, 0.35, 0],
    ];
    drawn(
      m,
      'ring',
      o.skin,
      ring(r, 18, r * 0.1, r * 0.11, a!),
      undefined,
      ring(r, 7, r * 0.1, r * 0.12, a!),
    );
    drawn(
      m,
      'ring',
      o.second,
      ring(r * 0.83, 16, r * 0.09, r * 0.1, b!),
      undefined,
      ring(r * 0.83, 6, r * 0.09, r * 0.12, b!),
    );
    drawn(m, 'ring', o.third, ring(r * 0.67, 14, r * 0.08, r * 0.09, c!), undefined, null);
    // The wheel lies level but for a lean, on its axle.
    const lean = [0.12, 0, 0.1] as const;
    const wheel =
      (n: number): Make =>
      (t) =>
        put(
          t,
          made((q) =>
            drum(
              q,
              [
                [r * 0.4, -r * 0.09],
                [r * 0.46, 0],
                [r * 0.4, r * 0.09],
              ],
              n,
            ),
          ),
          at,
          ...lean,
        );
    drawn(m, 'flywheel', o.wheel, wheel(12), undefined, wheel(6));
    nearer(m, 'axle', o.metal, (t) => {
      put(
        t,
        made((q) =>
          drum(
            q,
            [
              [r * 0.05, -r * 0.62],
              [r * 0.05, r * 0.62],
            ],
            6,
          ),
        ),
        at,
        ...lean,
      );
      // Where the rings hang in each other.
      for (const e of [-1, 1]) {
        ball(t, [0, y + e * r * 0.86, 0], [r * 0.09, r * 0.09, r * 0.09], 6, 3);
        ball(t, [e * r * 1, y, 0], [r * 0.1, r * 0.12, r * 0.12], 6, 3);
      }
    });
    // The stand: a foot, and two arms that hold the outer ring at its sides.
    drawn(
      m,
      'stand',
      o.metal,
      (t) =>
        drum(
          t,
          [
            [r * 0.5, 0],
            [r * 0.42, o.foot * 0.45],
            [r * 0.16, o.foot * 0.6],
            [r * 0.14, o.foot + r * 0.05],
          ],
          8,
        ),
      undefined,
      (t) =>
        drum(
          t,
          [
            [r * 0.45, 0],
            [r * 0.15, o.foot + r * 0.05],
          ],
          5,
        ),
    );
  },
});

/** One of a dome's triangles, and whether it points up. */
type Facet = [V3, V3, V3, boolean];

/** A dome of triangles like a football cut in half: every other one glass, or all of them. */
export const geodesic = piece({
  id: 'tech_geodesic',
  name: 'Dome of triangles',
  shelf: 'roofs',
  sits: 'ground',
  params: {
    r: size('Radius', 6, 1.5, 12),
    n: count('Triangles round', 10, 5, 16),
    foot: size('Wall under it', 0.75, 0, 6),
    glass: pick('Glass', ['half', 'all'] as const, 'half'),
    skin: pick('Colour', SKINS, 'trim'),
    base: pick('Foot', SKINS, 'metal'),
  },
  build(o, m) {
    const { r, n, foot: y0 } = o;
    const wall = Math.max(0.3, y0);
    const grid = (n: number, k: number): V3[][] =>
      Array.from({ length: k + 1 }, (_, j) => {
        const [c, s] = cosSin(j / k);
        if (j === k) return [[0, wall + r, 0]];
        return Array.from({ length: n }, (_, i): V3 => {
          const [x, z] = cosSin((4 * (i + (j % 2) / 2)) / n);
          return [x * c * r, wall + s * r, z * c * r];
        });
      });
    /** Its triangles, row by row: those that point up, then those that point down. */
    const faces = (rings: V3[][]): Facet[] => {
      const out: Facet[] = [];
      for (let j = 0; j + 1 < rings.length; j++) {
        const [a, b] = [rings[j]!, rings[j + 1]!];
        const k = a.length;
        for (let i = 0; i < k; i++) {
          if (b.length === 1) out.push([a[i]!, a[(i + 1) % k]!, b[0]!, true]);
          else {
            // Odd rings start half a step on.
            const e = j % 2;
            out.push([a[i]!, a[(i + 1) % k]!, b[(i + e) % k]!, true]);
            out.push([b[i]!, b[(i + 1) % k]!, a[(i + 1 - e) % k]!, false]);
          }
        }
      }
      return out;
    };
    const mid: V3 = [0, wall + r * 0.3, 0];
    const near = faces(grid(n, 3));
    const far = faces(grid(Math.max(5, Math.ceil(n * 0.6)), 2));
    const shell =
      (list: Facet[]): Make =>
      (t) => {
        for (const [a, b, c] of list) away(t, [a, b, c], mid);
      };
    drawn(m, 'dome', o.skin, shell(near), undefined, shell(far));
    const glass =
      (list: Facet[], k: number): Make =>
      (t) => {
        for (const [a, b, c] of list) {
          const g = times(along(a, [b, 1], [c, 1]), 1 / 3);
          const v = unit(cross(minus(b, a), minus(c, a)));
          const out = dot(v, minus(g, mid)) > 0 ? v : times(v, -1);
          away(
            t,
            [a, b, c].map((p) => along(g, [minus(p, g), k], [out, 0.07])),
            mid,
          );
        }
      };
    // (Each pane a window of its own, so that a dome isn't all lit or all dark.)
    const [some, few] = [near, far].map((list) => list.filter((f) => o.glass === 'all' || !f[3]));
    for (const f of some!) m.in('window', () => nearer(m, 'window_glass', 'glass', glass([f], 0.78)));
    // (The skyline's panes are fewer and elsewhere, so they are windows of their own too.)
    if (m.levels)
      for (const f of few!)
        m.only(TRI_SKY, () => m.in('window', () => m.part('window_glass', 'glass', glass([f], 0.8))), true);
    const base =
      (q: number, up: number, n: number): Make =>
      (t) =>
        drum(
          t,
          [
            [r * q, 0],
            [r * q, wall + up],
          ],
          n,
        );
    drawn(
      m,
      'dome_foot',
      o.base,
      base(1.04, 0.15, n),
      undefined,
      base(0.94, 0.1, Math.max(5, Math.ceil(n * 0.6))),
    );
  },
});

/** A round-topped passage from one dome to the next, glass along its top between hoops. */
export const tubeWalk = piece({
  id: 'tech_tube_walk',
  name: 'Tube to walk through',
  shelf: 'walls',
  sits: 'ground',
  params: {
    l: size('Length', 8, 1.5, 28),
    r: size('Half its width', 1.5, 0.75, 4),
    h: size('Height', 3, 1.5, 8),
    hoops: count('Hoops', 4, 2, 12),
    skin: pick('Colour', SKINS, 'trim'),
    hoop: pick('Hoops’ colour', SKINS, 'accent'),
  },
  build(o, m) {
    const z = o.l / 2;
    const r = Math.min(o.r, o.h * 0.9);
    const line = (by: number, n: number): P2[] => [
      [r + by, 0],
      ...arc(r + by, 0, 2, n, 0, o.h - r),
      [-r - by, 0],
    ];
    const s = o.r / r;
    const wide = (p: P2[]) => p.map(([x, y]): P2 => [x * s, y]);
    drawn(
      m,
      'tube_walk',
      o.skin,
      (t) => prismZ(t, wide(line(0, 6)), -z, z),
      undefined,
      (t) => prismZ(t, wide(line(0, 2)), -z, z),
    );
    nearer(m, 'window_band', 'glass', (t) => {
      const top = wide(arc(r, 0.33, 1.67, 4, 0, o.h - r));
      const over = wide(arc(r + 0.1, 0.33, 1.67, 4, 0, o.h - r));
      prismZ(t, [...top, ...over.reverse()], -z + 0.02, z - 0.02);
    });
    nearer(m, 'tube_hoop', o.hoop, (t) => {
      for (let i = 0; i < o.hoops; i++) {
        const at = -z + 0.25 + ((2 * z - 0.5) * i) / (o.hoops - 1);
        prismZ(t, [...wide(line(-0.05, 6)), ...wide(line(0.2, 6)).reverse()], at - 0.2, at + 0.2);
      }
    });
  },
});

/** A buggy for driving about on the moon: four fat wheels, two seats and a dish. */
export const moonBuggy = piece({
  id: 'tech_moon_buggy',
  name: 'Moon buggy',
  shelf: 'industry',
  sits: 'ground',
  params: {
    l: size('Length', 5, 2, 12),
    skin: pick('Colour', SKINS, 'accent'),
    wheel: pick('Wheels', SKINS, 'metal'),
    dish: pick('Dish', SKINS, 'trim'),
  },
  build(o, m) {
    const u = o.l / 5;
    m.part('buggy', o.skin, (t) => {
      box(t, -1.05 * u, 1.05 * u, 0.85 * u, 1.2 * u, -2.3 * u, 2.3 * u);
      box(t, -0.95 * u, 0.95 * u, 1.15 * u, 2.3 * u, 0.55 * u, 0.85 * u, ['y-']);
      box(t, -0.95 * u, 0.95 * u, 1.15 * u, 1.5 * u, -0.35 * u, 0.6 * u, ['y-', 'z+']);
    });
    const wheels =
      (n: number): Make =>
      (t) => {
        for (const x of [-1, 1])
          for (const z of [-1, 1])
            spun(
              t,
              'x',
              [
                [0, x * 1.4 * u - 0.38 * u],
                [0.75 * u, x * 1.4 * u - 0.38 * u],
                [0.75 * u, x * 1.4 * u + 0.38 * u],
                [0, x * 1.4 * u + 0.38 * u],
              ],
              n,
              [0, 0.75 * u, z * 1.55 * u],
            );
      };
    drawn(m, 'buggy_wheel', o.wheel, wheels(9), undefined, null);
    nearer(m, 'buggy_dish', o.dish, (t) => {
      rod(t, [0, 1.1 * u, -1.9 * u], [0, 2.9 * u, -1.9 * u], 0.08 * u);
      put(
        t,
        made((q) =>
          lathe(
            q,
            [
              [0, 0],
              [0.55 * u, 0.12 * u],
              [0.95 * u, 0.42 * u],
              [0.5 * u, 0.24 * u],
              [0, 0.16 * u],
            ],
            8,
          ),
        ),
        [0, 2.8 * u, -1.9 * u],
        -0.5,
      );
      box(t, -0.8 * u, 0.8 * u, 1.15 * u, 1.75 * u, 1.2 * u, 2.1 * u, ['y-']);
    });
  },
});

/** Somebody in a space suit, as tall as a tree, waving. */
export const spaceman = piece({
  id: 'tech_spaceman',
  name: 'Waving astronaut',
  shelf: 'garden',
  sits: 'ground',
  params: {
    h: size('Height', 6, 1.5, 18),
    skin: pick('Suit', SKINS, 'trim'),
    trim: pick('Boots and gloves', SKINS, 'accent'),
    pack: pick('Pack', SKINS, 'metal'),
    visor: pick('Visor', SKINS, 'sign'),
  },
  build(o, m) {
    const u = o.h / 6;
    const go = (...p: V3[]): V3[] => p.map((q) => times(q, u));
    drawn(
      m,
      'suit',
      o.skin,
      (t) => {
        for (const e of [-1, 1]) tube(t, go([e * 0.62, 0.5, 0], [e * 0.6, 2, 0]), [0.52 * u, 0.6 * u], 7);
        ball(t, [0, 2.75 * u, 0], [1.2 * u, 1.35 * u, 0.95 * u], 8, 5);
        // One arm up, one at its side.
        tube(t, go([0.9, 3.4, 0], [1.75, 3.7, -0.1], [2.1, 4.75, -0.2]), [0.42 * u, 0.42 * u, 0.36 * u], 6);
        tube(
          t,
          go([-0.9, 3.4, 0], [-1.6, 2.7, -0.1], [-1.55, 1.95, -0.3]),
          [0.42 * u, 0.42 * u, 0.36 * u],
          6,
        );
        ball(t, [0, 4.75 * u, 0], [1.22 * u, 1.2 * u, 1.15 * u], 9, 6);
      },
      undefined,
      (t) => {
        drum(
          t,
          [
            [0.9 * u, 0],
            [1.1 * u, 3 * u],
            [0.6 * u, 3.8 * u],
          ],
          5,
        );
        ball(t, [0, 4.75 * u, 0], [1.22 * u, 1.2 * u, 1.15 * u], 5, 3);
      },
    );
    nearer(m, 'suit_trim', o.trim, (t) => {
      for (const e of [-1, 1])
        box(t, (e * 0.62 - 0.56) * u, (e * 0.62 + 0.56) * u, 0, 0.62 * u, -0.85 * u, 0.55 * u, ['y-']);
      ball(t, [2.15 * u, 5.05 * u, -0.22 * u], [0.46 * u, 0.5 * u, 0.42 * u], 6, 4);
      ball(t, [-1.55 * u, 1.7 * u, -0.35 * u], [0.44 * u, 0.46 * u, 0.42 * u], 6, 4);
    });
    nearer(m, 'visor', o.visor, (t) =>
      ball(t, [0, 4.78 * u, -0.42 * u], [0.92 * u, 0.82 * u, 0.9 * u], 8, 5),
    );
    nearer(m, 'suit_pack', o.pack, (t) => {
      box(t, -0.85 * u, 0.85 * u, 1.9 * u, 4 * u, 0.6 * u, 1.35 * u);
      box(t, -0.5 * u, 0.5 * u, 2.7 * u, 3.3 * u, -1.05 * u, -0.7 * u);
    });
  },
});

/** A crater: a low ring of ground thrown up round a hollow. */
export const crater = piece({
  id: 'tech_crater',
  name: 'Crater',
  shelf: 'garden',
  sits: 'ground',
  params: {
    r: size('Radius', 2, 0.5, 8),
    h: size('Height', 0.5, 0.2, 2, 0.05),
    skin: pick('Colour', ['paving', 'asphalt', 'grass', 'wood', 'trim', 'metal'] as const, 'paving'),
  },
  build(o, m) {
    nearer(m, 'crater', o.skin, (t) =>
      drum(
        t,
        [
          [o.r, 0.02],
          [o.r * 0.78, o.h],
          [o.r * 0.66, o.h],
          [o.r * 0.46, 0.1],
        ],
        10,
      ),
    );
  },
});

/** Roof tiles in a stack, each as long as a boat, waiting for a roof. */
export const tileStack = piece({
  id: 'tech_tile_stack',
  name: 'Stack of giant tiles',
  shelf: 'industry',
  sits: 'ground',
  params: {
    w: size('Width of a tile', 2, 0.75, 6),
    l: size('Length', 3, 1, 10),
    n: count('Tiles', 4, 1, 8),
    skin: pick('Colour', SKINS, 'accent'),
    second: pick('Every other', SKINS, 'roof'),
  },
  build(o, m) {
    const r = o.w / 2;
    const thick = Math.min(0.35, r * 0.3);
    for (let i = 0; i < o.n; i++)
      nearer(m, 'tile_stack', i % 2 ? o.second : o.skin, (t) => {
        const outer = arc(r, 0, 2, 6).map(([x, y]): P2 => [x, y * 0.8 + i * thick * 1.15]);
        const inner = arc(r - thick, 0, 2, 6).map(([x, y]): P2 => [x, y * 0.8 + i * thick * 1.15]);
        prismZ(t, [...outer, ...inner.reverse()], -o.l / 2 + (i % 2) * 0.1, o.l / 2 - (i % 2) * 0.1);
      });
  },
});
