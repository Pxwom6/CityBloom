/**
 * The way the bed goes that takes people through the haunted house (docs/plans/theme-park.md, "The haunted house"): from
 * its place before the door in at the mouth, round the house's four rooms, out at the cat flap in the side and home again.
 * How far along and when; and where that is, outside in the ride's own metres (the house's front at -z), inside in the
 * house's own, which is a good deal larger than it looks from the street. Pure.
 */

import { BED_RING as RING } from '../../models/park/bedSizes';

/** A spot on the way, and which way it goes there (radians from +x towards +z). */
export interface Spot {
  x: number;
  z: number;
  way: number;
}

type Piece = readonly ['on', number] | readonly ['bend', number, number];
const TURN = Math.PI / 2;

/** Straight on so many metres, or a quarter round (−1: to the left, 1: to the right) at so wide a radius. */
class Line {
  readonly long: number;
  private readonly parts: { s: number; long: number; from: Spot; bend?: number; r?: number }[] = [];
  constructor(from: Spot, pieces: readonly Piece[]) {
    let at = from;
    let s = 0;
    for (const p of pieces) {
      const long = p[0] === 'on' ? p[1] : TURN * p[2];
      this.parts.push({ s, long, from: at, ...(p[0] === 'bend' ? { bend: p[1], r: p[2] } : {}) });
      at = this.at(s + long);
      s += long;
    }
    this.long = s;
  }
  /** So far along; before its beginning and after its end it goes straight on. */
  at(s: number): Spot {
    const p = this.parts.findLast((q) => s >= q.s) ?? this.parts[0]!;
    const { x, z, way } = p.from;
    const u = s - p.s;
    const [c, q] = [Math.cos(way), Math.sin(way)];
    if (!p.bend || u <= 0) return { x: x + c * u, z: z + q * u, way };
    const b = Math.min(TURN, u / p.r!) * p.bend;
    // (Round a middle to its right, or to its left.)
    const r = p.r! * p.bend;
    const end = { x: x - q * r + Math.sin(way + b) * r, z: z + c * r - Math.cos(way + b) * r, way: way + b };
    const more = Math.max(0, u - TURN * p.r!);
    return { ...end, x: end.x + Math.cos(end.way) * more, z: end.z + Math.sin(end.way) * more };
  }
}

/** Where the house's front has its mouth, and its side the cat flap (m, in the ride's own metres). */
export const DOORS = { mouth: { x: 0, z: -3.62 }, flap: { x: -4.12, z: 0 } } as const;
/** (Where the bed on the map comes by on its way round: whoever sits down has that one stop for them.) */
const STANDS: Spot = { x: RING.x, z: RING.z - RING.r, way: 0 };
const R = 2.35;
/** From where it stands to the mouth; and from the flap back to where it stands. */
const THERE = new Line(STANDS, [
  ['on', -STANDS.x - R],
  ['bend', 1, R],
  ['on', DOORS.mouth.z - STANDS.z - R],
]);
const BACK = new Line({ ...DOORS.flap, way: Math.PI }, [
  ['on', 0.8],
  ['bend', 1, R],
  ['on', -STANDS.z - 2 * R],
  ['bend', 1, R],
  ['on', STANDS.x - DOORS.flap.x + 0.8],
]);

/**
 * The inside: a square ring round a core, so wide that a bend has room. Its first room goes from the mouth's wall, its last
 * one ends at a wall of the first.
 */
export const HOUSE = { out: 10, core: 3, mid: 6, high: 4.6, bend: 3 } as const;
const INSIDE = new Line({ x: -HOUSE.mid, z: -HOUSE.out, way: TURN }, [
  ['on', HOUSE.out + HOUSE.core],
  ['bend', -1, HOUSE.bend],
  ['on', HOUSE.core * 2],
  ['bend', -1, HOUSE.bend],
  ['on', HOUSE.core * 2],
  ['bend', -1, HOUSE.bend],
  ['on', HOUSE.core * 2],
]);

/** How far along the mouth is, the flap, and its place again (m). */
export const MOUTH = THERE.long;
export const FLAP = MOUTH + INSIDE.long;
export const HOME = FLAP + BACK.long;
/** Where one room ends and the next begins, and where it stands still in the last one (m along). */
export const WALL = 2.2;
const LEG = HOUSE.core * 2 + TURN * HOUSE.bend;
const DOOR = MOUTH + HOUSE.out + WALL;
export const ROOMS = [DOOR, DOOR + LEG, DOOR + 2 * LEG] as const;
export const BEDSIDE = FLAP - HOUSE.core;

/** Out of doors, so far along; and inside. (Each goes straight on through its doors.) */
export function outside(s: number): Spot {
  const on = ((s % HOME) + HOME) % HOME;
  // (Whatever is behind the first bed as it stands there is still on the way home.)
  return on < (MOUTH + FLAP) / 2 ? THERE.at(on) : BACK.at(on - FLAP);
}
export const inside = (s: number): Spot => INSIDE.at(s - MOUTH);

/**
 * How far round its ring (`BED_RING`) the bed on the map is that is so far along here: radians on from where people get on,
 * the way it goes. In the house nobody sees which of the two ways it takes.
 */
export function ringAt(s: number): number {
  const on = ((s % HOME) + HOME) % HOME;
  const round = (p: Spot) => (Math.atan2(p.x - RING.x, RING.z - p.z) + 4 * TURN) % (4 * TURN);
  if (on <= MOUTH || on >= FLAP) return round(outside(on));
  const [a, b] = [round(outside(MOUTH)), round(outside(FLAP))];
  return a + ((b - a) * (on - MOUTH)) / (FLAP - MOUTH);
}
/** … and the other way round: how far it is from there to its place (m, less than nothing: it has yet to come). */
export function homeFrom(ring: number): number {
  const [a, b] = [ringAt(MOUTH), ringAt(FLAP)];
  // (Not yet at the door it backs up; from anywhere in the house it comes out at the flap.)
  if (ring < a * 0.6) return (ring / a) * MOUTH;
  return -((4 * TURN - Math.max(b, ring)) / (4 * TURN - b)) * (HOME - FLAP);
}

/** When it is where (s, m), and how fast it goes then (m/s). */
const KEYS: readonly (readonly [t: number, s: number, v: number])[] = [
  // It gets up, and off it goes,
  [0, 0, 0],
  [1.5, 0, 0],
  [5.6, MOUTH, 1.55],
  [7.4, MOUTH + 2.7, 1.35],
  [14, ROOMS[0], 1.35],
  // past the bath and the loo,
  [19, ROOMS[0] + 6.1, 1.15],
  [23.6, ROOMS[1], 1.35],
  // to tea,
  [28.6, ROOMS[1] + 6, 1.15],
  [33, ROOMS[2], 1.3],
  // and on tiptoe past somebody who is asleep.
  [40, BEDSIDE, 0],
  [46.4, BEDSIDE, 0],
  // Run!
  [48.2, FLAP, 3.1],
  [50.4, FLAP + 6, 2.3],
  [54.8, HOME, 0],
  [57, HOME, 0],
];
export const HAUNT = { seconds: 57 } as const;
/** When the big moment begins, when it is at its worst, and when they are off (s). */
export const FRIGHT = { from: 40, up: 42.2, photo: 43.4, off: 46.4 } as const;

/** Between two of those: a curve that has their places and their speeds. */
function between(t: number): [(typeof KEYS)[number], (typeof KEYS)[number], number, number] {
  const next = KEYS.findIndex((k) => k[0] >= t);
  const i = next < 0 ? KEYS.length - 1 : Math.max(1, next);
  const [a, b] = [KEYS[i - 1]!, KEYS[i]!];
  const long = b[0] - a[0];
  return [a, b, long, Math.min(1, Math.max(0, (t - a[0]) / long))];
}
/** How far along it is, `t` seconds into the round (m); and how fast it goes (m/s). */
export function wayAt(t: number): number {
  const [a, b, long, u] = between(t);
  const [u2, u3] = [u * u, u * u * u];
  return (
    a[1] * (2 * u3 - 3 * u2 + 1) +
    a[2] * long * (u3 - 2 * u2 + u) +
    b[1] * (3 * u2 - 2 * u3) +
    b[2] * long * (u3 - u2)
  );
}
export function speedAt(t: number): number {
  const [a, b, long, u] = between(t);
  const u2 = u * u;
  return ((a[1] - b[1]) * (6 * u2 - 6 * u)) / long + a[2] * (3 * u2 - 4 * u + 1) + b[2] * (3 * u2 - 2 * u);
}
