import { TRI_FAR, TRI_NEAR, TRI_SKY } from '../baked';
import { hypot } from '../maths';
import type { Role } from '../roles';
import { cap, cosSin, lathe, loft, plan, quad, type P2, type Tris, type V3 } from './geometry';
import type { Maker } from './piece';

/** Helpers the shelves share: parts that say what they look like from afar, and round, bent and sloping solids. */

/** What is left out of far and sky (a part by this name: src/models/bake.ts). */
const FINE = 'tile';

export type Make = (t: Tris) => void;

/** Turns a minute for something this big (its radius, m), its rim going at so many metres a second: great things go slowly. */
export const turnsFor = (r: number, speed = 2, most = 10): number =>
  Math.min(most, Math.round((speed * 600) / (Math.PI * 2 * r)) / 10);

/**
 * A clock's hand, made where it shows a time: `shown` is how far round it is there (0 to 1, clockwise from the
 * top), `out` the way the clock's face looks. In the city it tells the time.
 */
export const hand = (
  m: Maker,
  which: 'hours' | 'minutes',
  shown: number,
  at: V3,
  out: V3,
  make: () => void,
): void =>
  m.turn(
    { at, axis: out, by: 'hour', rate: which === 'hours' ? 1 / 12 : 1, rest: shown * Math.PI * 2 },
    make,
  );

/** One part, and what is drawn in its place from afar and on the skyline, where it says (null: nothing). */
export function drawn(m: Maker, name: string, role: Role, near: Make, far?: Make, sky?: Make | null): void {
  if (!m.levels || (!far && sky === undefined)) return m.part(name, role, near);
  m.only(TRI_NEAR | (far ? 0 : TRI_FAR) | (sky === undefined ? TRI_SKY : 0), () => m.part(name, role, near));
  // (Smoke rises from each part called a smoke stack: from the one close up, and not from its stand-ins too.)
  const as = name === 'smoke_stack' ? 'stack' : name;
  if (far) m.only(TRI_FAR, () => m.part(as, role, far), true);
  if (sky) m.only(TRI_SKY, () => m.part(as, role, sky), true);
}

/** Close up and from afar, and not on the skyline: a pixel there, and dear for one. */
export const nearer = (m: Maker, name: string, role: Role, make: Make): void =>
  drawn(m, name, role, make, undefined, null);

/** Close up only: what nobody misses from afar. */
export const fine = (m: Maker, role: Role, make: Make): void => m.part(FINE, role, make);

/** A round solid, foot and top closed: [radius, y] going up. */
export const drum = (t: Tris, line: readonly P2[], n: number, x = 0, z = 0): void =>
  lathe(t, [[0, line[0]![1]], ...line, [0, line[line.length - 1]![1]]], n, x, z);

/** An upright ring (a wheel's rim): its middle, outer and inner radius, from z0 back to z1, in `n` flats. */
export function hoop(
  t: Tris,
  [cx, cy]: P2,
  R: number,
  r: number,
  z0: number,
  z1: number,
  n: number,
  thin = false,
): void {
  const at = (q: number, i: number, z: number): V3 => {
    const [c, s] = cosSin(((i + 0.5) * 4) / n);
    return [cx + c * q, cy + s * q, z];
  };
  for (let i = 0; i < n; i++) {
    quad(t, at(R, i, z1), at(R, i + 1, z1), at(r, i + 1, z1), at(r, i, z1));
    quad(t, at(R, i + 1, z0), at(R, i, z0), at(r, i, z0), at(r, i + 1, z0));
    if (thin) continue;
    quad(t, at(R, i, z1), at(R, i, z0), at(R, i + 1, z0), at(R, i + 1, z1));
    quad(t, at(r, i, z0), at(r, i, z1), at(r, i + 1, z1), at(r, i + 1, z0));
  }
}

/**
 * Faces made one after another round a ring (a `lathe` between two of its rings, a `hoop`), shared out in `n` equal
 * sectors: those of the sectors `is` says. For paint on what goes round: one plain colour looks the same whichever way
 * round it is, and seems to stand still. (Two and two: a face of four corners stays whole.)
 */
export function sectors(t: Tris, ring: Tris, n: number, is: (sector: number) => boolean): void {
  const pairs = ring.length / 18;
  for (let i = 0; i < pairs; i++)
    if (is(Math.floor((i * n) / pairs))) t.push(...ring.slice(i * 18, (i + 1) * 18));
}

/** A bent pipe in the upright plane facing the road: its middle line [x, y], its radius at each point (0: a tip). */
export function pipe(t: Tris, way: readonly P2[], r: readonly number[], n: number, z = 0): void {
  const last = way.length - 1;
  const rings = way.map(([x, y], i): V3[] => {
    if (!r[i]) return [[x, y, z]];
    const [a, b] = [way[Math.max(0, i - 1)]!, way[Math.min(last, i + 1)]!];
    const l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [ux, uy] = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    return Array.from({ length: n }, (_, k): V3 => {
      const [c, s] = cosSin(((k + 0.5) * 4) / n);
      return [x + ux * c * r[i]!, y + uy * c * r[i]!, z + s * r[i]!];
    });
  });
  loft(t, rings);
  const dir = (a: P2, b: P2): V3 => [b[0] - a[0], b[1] - a[1], 0];
  if (r[0]) cap(t, rings[0]!, dir(way[1]!, way[0]!));
  if (r[last]) cap(t, rings[last]!, dir(way[last - 1]!, way[last]!));
}

/** A flat shape [x, z] between two sloping faces, its foot and top at heights of their own at each point. */
export function slab(t: Tris, line: readonly P2[], y0: (p: P2) => number, y1: (p: P2) => number): void {
  const p = plan(line);
  const [low, high] = [y0, y1].map((y) => p.map((q): V3 => [q[0], y(q), q[1]])) as [V3[], V3[]];
  loft(t, [low, high]);
  cap(t, low, [0, -1, 0]);
  cap(t, high, [0, 1, 0]);
}

/** Both sides of a shape given down its left side (+x), from the back to the front. */
export const mirrored = (half: readonly P2[]): P2[] => [
  ...half,
  ...half
    .filter(([x]) => x !== 0)
    .reverse()
    .map(([x, y]): P2 => [-x, y]),
];
