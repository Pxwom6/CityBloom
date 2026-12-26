import type { CoasterLookId, ParkKind } from '../../data/park';
import { DMath } from '../dmath';
import type { Vec2 } from '../geom';
import type { Ring } from './ring';

/**
 * Where a theme park is and what it is made of (docs/plans/theme-park.md), apart from the sums over its rides and paths
 * (`plan.ts`): all the page needs to know of a park before there is one.
 */

/** The field's window: this many 16 m squares along the road (half to each side) and back from it. */
export const LAND = 32;
export const LAND_SIZE = LAND * LAND;
export const LAND_M = 16;
/** The same window in the 4 m squares of paths and sites. */
export const FINE = LAND * 4;
export const FINE_SIZE = FINE * FINE;
export const FINE_M = 4;

/** The square `i` along (−16 to 15) and `j` back (0 to 31), or −1 beyond the window. */
export const landKey = (i: number, j: number): number =>
  i < -LAND / 2 || i >= LAND / 2 || j < 0 || j >= LAND ? -1 : i + LAND / 2 + j * LAND;
export const landAt = (k: number): [i: number, j: number] => [(k % LAND) - LAND / 2, Math.floor(k / LAND)];
export const fineKey = (a: number, b: number): number =>
  a < -FINE / 2 || a >= FINE / 2 || b < 0 || b >= FINE ? -1 : a + FINE / 2 + b * FINE;
export const fineAt = (k: number): [a: number, b: number] => [(k % FINE) - FINE / 2, Math.floor(k / FINE)];
/** The 16 m square a 4 m one is part of. */
export const landOf = (k: number): number => {
  const [a, b] = fineAt(k);
  return landKey(Math.floor(a / 4), Math.floor(b / 4));
};
export const fineOf = (u: number, v: number): number =>
  fineKey(Math.floor(u / FINE_M), Math.floor(v / FINE_M));
export const middleOf = (k: number): Vec2 => {
  const [a, b] = fineAt(k);
  return { x: (a + 0.5) * FINE_M, z: (b + 0.5) * FINE_M };
};

/** Where a park is: the middle of its gate at the road's edge, and the way its road runs there. */
export interface ParkFrame {
  x: number;
  z: number;
  angle: number;
}
export function toWorld(f: ParkFrame, u: number, v: number): Vec2 {
  const [c, s] = [DMath.cos(f.angle), DMath.sin(f.angle)];
  return { x: f.x + u * c - v * s, z: f.z + u * s + v * c };
}
/** `x` is `u`, `z` is `v`. */
export function toPark(f: ParkFrame, x: number, z: number): Vec2 {
  const [c, s] = [DMath.cos(f.angle), DMath.sin(f.angle)];
  const [dx, dz] = [x - f.x, z - f.z];
  return { x: dx * c + dz * s, z: dz * c - dx * s };
}

export type Turn = 0 | 1 | 2 | 3;

/** Something in the park: its gate, a ride, a stall, a bench, a coaster. */
export interface ParkThing {
  id: number;
  kind: ParkKind | 'gate' | 'coaster';
  /** The middle of its site, in the park's own metres, and how many quarter turns it is turned by. */
  u: number;
  v: number;
  turn: Turn;
  /** How high its ground is, and what it cost, and when it was put up. */
  y: number;
  cost: number;
  born: number;
  /** The travelling fair's present: a ride that cost nothing, so nothing comes back for it; a gate at `FUNFAIR.gate`. */
  gift?: true;
  /** The gate: where the park is, what a ticket costs, whether it is open, and its name by number. */
  at?: ParkFrame;
  price?: number;
  open?: boolean;
  name?: number;
  /** A coaster: its ring and everything that follows from it, its colours, its name by number, and how often it was changed. */
  ring?: Ring;
  look?: CoasterLookId;
  called?: [number, number];
  rev?: number;
  w?: number;
  d?: number;
  fun?: number;
  upkeep?: number;
  /** Tenths of a point. */
  score?: number;
}

/** What a park is made of, in the sim's state and in the page's copy alike. */
export interface ParkLayout {
  things: ReadonlyMap<number, ParkThing>;
  /** A byte a square: 1 where it is the park's. */
  land: Uint8Array;
  paths: Uint8Array;
  /** The page's copy: the fair's present waits to be put up. */
  present?: boolean;
}

export function gateOf(p: Pick<ParkLayout, 'things'> | null | undefined): ParkThing | null {
  if (p) for (const t of p.things.values()) if (t.kind === 'gate') return t;
  return null;
}
export const frameOf = (p: Pick<ParkLayout, 'things'> | null | undefined): ParkFrame | null =>
  gateOf(p)?.at ?? null;
