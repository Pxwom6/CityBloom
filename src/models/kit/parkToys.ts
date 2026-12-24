import { cos, hypot, sin } from '../maths';
import { TRI_NEAR } from '../baked';
import type { Role } from '../roles';
import { drawn, nearer } from './drawing';
import { box, cap, lathe, loft, quad, rect, tri, volume6, type P2, type Tris, type V3 } from './geometry';
import { pick, yes, type Maker } from './piece';

/**
 * What the theme park's toys are drawn with (`shelves/park.ts`, `shelves/parkFair.ts`, the coasters' train): bars, stripes,
 * balls, lamps, flags, stars, and the toy people themselves.
 */

export const TURN = Math.PI * 2;
export const BRIGHT = ['awning', 'sign', 'accent', 'door', 'frame', 'trim', 'metal', 'wood'] as const;

export type Paints = readonly Role[];
/** Shirts, in turn. */
export const SHIRTS: Paints = ['door', 'sign', 'frame', 'awning', 'accent'];

export const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const less = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const unit = (a: V3): V3 => {
  const l = hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/** Points round a line from `a` on along `d`, anticlockwise seen from its far end. */
export function about(at: V3, d: V3, r: number, n: number): V3[] {
  const u = unit(cross(d, Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [0, 0, 1]));
  const v = cross(d, u);
  return Array.from({ length: n }, (_, i) => {
    const a = ((i + 0.5) * TURN) / n;
    return add(add(at, u, cos(a) * r), v, sin(a) * r);
  });
}

/** A bar from one point to another, `n` sides, closed at both ends. */
export function rod(t: Tris, a: V3, b: V3, r: number, n = 4, to = r): void {
  const d = unit(less(b, a));
  const k = 1 / cos(Math.PI / n);
  const [p, q] = [about(a, d, r * k, n), about(b, d, to * k, n)];
  loft(t, [p, q]);
  cap(t, p, [-d[0], -d[1], -d[2]]);
  cap(t, q, d);
}

/**
 * Skin over rings of points and a lid on each end, looking the way it says (`null`: none, it sits on something). The
 * rings may run either way round: the skin is made to look out as the lids do.
 */
export function solid(t: Tris, rings: readonly V3[][], first: V3 | null, last: V3 | null): void {
  const [r, look, out] = first ? [rings[0]!, first, -1] : [rings[rings.length - 1]!, last!, 1];
  // Which way the ring runs: its area, as a way to look.
  const n: V3 = [0, 0, 0];
  r.forEach((p, i) => {
    const q = r[(i + 1) % r.length]!;
    n[0] += (p[1] - q[1]) * (p[2] + q[2]);
    n[1] += (p[2] - q[2]) * (p[0] + q[0]);
    n[2] += (p[0] - q[0]) * (p[1] + q[1]);
  });
  const right = (n[0] * look[0] + n[1] * look[1] + n[2] * look[2]) * out > 0;
  loft(t, right ? rings : rings.map((q) => [...q].reverse()));
  if (first) cap(t, r, first);
  if (last) cap(t, rings[rings.length - 1]!, last);
}

/** Something closed, made whichever way round came easiest and turned to face outwards. */
export function outward(t: Tris, make: (t: Tris) => void): void {
  const own: Tris = [];
  make(own);
  if (volume6(own) < 0)
    for (let i = 0; i < own.length; i += 9)
      for (let c = 0; c < 3; c++) [own[i + 3 + c], own[i + 6 + c]] = [own[i + 6 + c]!, own[i + 3 + c]!];
  for (const v of own) t.push(v);
}

/** Something made about the middle, turned by `a` (the way a turn about the upright axle goes) and set down. */
export function put(out: Tris, at: V3, a: number, make: (t: Tris) => void, k = 1): void {
  const t: Tris = [];
  make(t);
  const [c, s] = [cos(a) * k, sin(a) * k];
  for (let i = 0; i < t.length; i += 3)
    out.push(t[i]! * c + t[i + 2]! * s + at[0], t[i + 1]! * k + at[1], -t[i]! * s + t[i + 2]! * c + at[2]);
}

/** A point out from the middle: `a` round from the front (−z), towards the right as you stand looking at it. */
export const out = (a: number, r: number, y: number): V3 => [-sin(a) * r, y, -cos(a) * r];

/**
 * Some of the sides of a round thing, those `which` picks: stripes, each colour a part of its own. The outline is
 * [radius, y] going up the outside; the corners are where `lathe`'s are.
 */
export function sides(
  t: Tris,
  line: readonly P2[],
  n: number,
  which: (i: number) => boolean,
  scallop: (i: number, k: number) => number = () => 0,
): void {
  const at = (i: number, k: number, side: number): V3 => {
    const [r, y] = line[k]!;
    const a = ((i + 0.5) * TURN) / n;
    const q = r / cos(Math.PI / n);
    return [cos(a) * q, y + scallop(side, k), sin(a) * q];
  };
  for (let i = 0; i < n; i++)
    if (which(i))
      for (let k = 0; k + 1 < line.length; k++)
        quad(t, at(i + 1, k, i), at(i, k, i), at(i, k + 1, i), at(i + 1, k + 1, i));
}

/** Both colours of a striped round thing. */
export function striped(
  m: Maker,
  name: string,
  [a, b]: readonly [Role, Role],
  line: readonly P2[],
  n: number,
  make: (name: string, role: Role, tris: (t: Tris) => void) => void = (x, r, f) => m.part(x, r, f),
): void {
  make(name, a, (t) => sides(t, line, n, (i) => i % 2 === 0));
  make(name, b, (t) => sides(t, line, n, (i) => i % 2 === 1));
}

/** A ball, a little plain: `n` sides and four rows. */
export function ball(t: Tris, [x, y, z]: V3, r: number, n = 6, tall = r): void {
  lathe(
    t,
    [
      [0, y - tall],
      [r * 0.8, y - tall * 0.56],
      [r * 0.8, y + tall * 0.56],
      [0, y + tall],
    ],
    n,
    x,
    z,
  );
}

/** A lamp's glass: eight sides close up, four from afar. */
export function gem(t: Tris, [x, y, z]: V3, r: number): void {
  loft(t, [
    [[x, y - r, z]],
    [
      [x + r, y, z],
      [x, y, z - r],
      [x - r, y, z],
      [x, y, z + r],
    ],
    [[x, y + r, z]],
  ]);
}
export function shard(t: Tris, [x, y, z]: V3, r: number): void {
  const foot: V3[] = [
    [x + r, y - r * 0.6, z],
    [x - r * 0.6, y - r * 0.6, z + r],
    [x - r * 0.6, y - r * 0.6, z - r],
  ];
  solid(t, [foot, [[x, y + r, z]]], [0, -1, 0], null);
}

/** Lamps: small bright studs, lit all night; from afar every other one, and larger, or a fair would go dark. */
export function bulbs(m: Maker, at: readonly V3[], r = 0.12): void {
  drawn(
    m,
    'bulb',
    'light',
    (t) => at.forEach((p) => gem(t, p, r)),
    (t) => at.forEach((p, i) => i % 2 || shard(t, p, r * 2.4)),
    null,
  );
}

/** A pennant on a short pole that flies whichever way the wind blows. */
export function pennant(m: Maker, at: V3, h: number, l: number, role: Role, pole: Role = 'trim'): void {
  nearer(m, 'flag_pole', pole, (t) =>
    box(t, at[0] - 0.06, at[0] + 0.06, at[1], at[1] + h, at[2] - 0.06, at[2] + 0.06, ['y-']),
  );
  m.turn({ at, axis: [0, 1, 0], by: 'vane', rate: 11, swing: 0.16, rest: Math.PI }, () =>
    nearer(m, 'flag', role, (t) => {
      const [x, y, z] = [at[0] - 0.05, at[1] + h, at[2]];
      const w = l * 0.55;
      const line: V3[] = [
        [x, y - w, z],
        [x, y, z],
        [x - l, y - w / 2, z],
      ];
      cap(
        t,
        line.map(([a, b, c]): V3 => [a, b, c + 0.03]),
        [0, 0, 1],
      );
      cap(
        t,
        line.map(([a, b, c]): V3 => [a, b, c - 0.03]),
        [0, 0, -1],
      );
      for (let i = 0; i < 3; i++) {
        const [p, q] = [line[i]!, line[(i + 1) % 3]!];
        quad(
          t,
          [p[0], p[1], p[2] - 0.03],
          [q[0], q[1], q[2] - 0.03],
          [q[0], q[1], q[2] + 0.03],
          [p[0], p[1], p[2] + 0.03],
        );
      }
    }),
  );
}

/** One of the toy people. */
export interface Folk {
  /** Where they sit, or stand. */
  at: V3;
  /** Which way they look: 0 to the road (−z), then as `put` turns. */
  yaw?: number;
  shirt: Role;
  hair?: Role;
  /** Light or dark: one in three is dark, if nobody says. */
  skin?: Role;
  /** Hands in the air, on the bar in front, or by their sides; null: drawn by somebody else, who moves them. */
  arms?: 'up' | 'bar' | 'down' | null;
  stand?: boolean;
  /** As large as life is 1. */
  k?: number;
}

/**
 * Toy people, all the parts of a colour in one: whole close up, a body and a head as two dabs of colour from afar (never
 * a shirt without its head), and nobody on the skyline.
 */
export function folk(m: Maker, list: readonly Folk[]): void {
  const parts = new Map<string, { near: Tris; far: Tris }>();
  const of = (name: string, role: Role) => {
    const key = `${name}|${role}`;
    let t = parts.get(key);
    if (!t) parts.set(key, (t = { near: [], far: [] }));
    return t;
  };
  const into = (name: string, role: Role): Tris => of(name, role).near;
  for (const [i, f] of list.entries()) {
    const skin = f.skin ?? (i % 3 === 1 ? 'metal' : 'wood');
    const hair = f.hair && f.hair !== skin ? f.hair : skin === 'metal' ? 'door' : 'metal';
    const place = (t: Tris, make: (t: Tris) => void) => put(t, f.at, f.yaw ?? 0, make, f.k ?? 1);
    const y = f.stand ? 0.72 : 0;
    if (f.stand)
      place(into('rider_legs', f.shirt === 'door' ? 'metal' : 'door'), (t) => {
        box(t, 0.03, 0.2, 0, y, -0.1, 0.1, ['y-', 'y+']);
        box(t, -0.2, -0.03, 0, y, -0.1, 0.1, ['y-', 'y+']);
      });
    place(into('rider_shirt', f.shirt), (t) => {
      const ring = (w: number, d: number, h: number): V3[] => rect(w, d).map(([x, z]) => [x, y + h, z]);
      const [low, high] = [ring(0.42, 0.28, 0), ring(0.52, 0.32, 0.6)];
      solid(t, [low, high], [0, -1, 0], [0, 1, 0]);
    });
    place(into('rider_skin', skin), (t) => {
      lathe(
        t,
        [
          [0, y + 0.58],
          [0.2, y + 0.66],
          [0.26, y + 0.88],
          [0, y + 0.9],
        ],
        6,
      );
      const reach: V3 =
        f.arms === 'up' ? [0.42, 1.24, -0.12] : f.arms === 'bar' ? [0.2, 0.34, -0.5] : [0.36, 0.05, -0.06];
      if (f.arms !== null)
        for (const s of [-1, 1])
          rod(t, [s * 0.27, y + 0.52, 0], [s * reach[0], y + reach[1], reach[2]], 0.065, 3);
    });
    place(into('rider_hair', hair), (t) =>
      lathe(
        t,
        [
          [0, y + 0.86],
          [0.29, y + 0.88],
          [0.24, y + 1.08],
          [0, y + 1.18],
        ],
        6,
        0,
        0.02,
      ),
    );
    place(of('rider_shirt', f.shirt).far, (t) => {
      const ring = (w: number, d: number, h: number): V3[] => rect(w, d).map(([x, z]) => [x, h, z]);
      solid(t, [ring(0.4, 0.28, 0), ring(0.52, 0.32, y + 0.6)], [0, -1, 0], [0, 1, 0]);
    });
    place(of('rider_hair', hair).far, (t) =>
      lathe(
        t,
        [
          [0, y + 0.58],
          [0.28, y + 0.86],
          [0, y + 1.18],
        ],
        5,
      ),
    );
  }
  for (const [key, { near, far }] of parts) {
    const [name, role] = key.split('|') as [string, Role];
    const as = (tris: Tris) => (t: Tris) => void t.push(...tris);
    if (far.length || !m.levels) drawn(m, name, role, as(near), as(far), null);
    else m.only(TRI_NEAR, () => m.part(name, role, as(near)));
  }
}

export const TWO = (def: Role) => pick('Colour', BRIGHT, def as (typeof BRIGHT)[number]);
export const SECOND = (def: Role) => pick('Second colour', BRIGHT, def as (typeof BRIGHT)[number]);
export const RIDERS = yes('Riders', true);

/** A five-pointed star standing up, its face to the front (`way` −1) or the back, about a middle. */
export function star(t: Tris, [x, y, z]: V3, r: number, deep: number, way = -1): void {
  const line: V3[] = Array.from({ length: 10 }, (_, i) => {
    const a = (i * TURN) / 10;
    const q = i % 2 ? r * 0.46 : r;
    return [x + sin(a) * q, y + cos(a) * q, z];
  });
  // A low pyramid on each side, so that it catches the light.
  for (const s of [way, -way]) {
    const tip: V3 = [x, y, z + s * deep * (s === way ? 2 : 1)];
    for (let i = 0; i < 10; i++) {
      const [a, b] = [line[i]!, line[(i + 1) % 10]!];
      if (s < 0) tri(t, a, b, tip);
      else tri(t, b, a, tip);
    }
  }
}
