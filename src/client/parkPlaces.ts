import { PARK } from '../data/park';
import { ROAD_TYPES } from '../data/roads';
import { MAP_SIZE, SHORE_HEIGHT } from '../data/world';
import {
  FINE,
  FINE_M,
  FINE_SIZE,
  LAND_M,
  boxOf,
  doors,
  fineAt,
  fineKey,
  infoOf,
  landAt,
  landOf,
  passageOf,
  reachedPaths,
  siteOf,
  squaresOf,
  standing,
  whole,
  whyNot,
  type ParkFrame,
  type ParkLayout,
  type ParkThing,
  type Turn,
} from '../sim/park/plan';
import type { ClientWorld } from './world';

/**
 * Where the next thing in the park could go, as the page sees it: a first place to offer a finger, so that a ride is one
 * tap on its picture and one on Build. The city has the last word.
 */

export type ToPlace = Pick<ParkThing, 'kind' | 'ring' | 'w' | 'd'>;
export interface Spot {
  u: number;
  v: number;
  turn: Turn;
}
const TURNS: readonly Turn[] = [0, 1, 2, 3];
/** Metres off the path a door may be, against metres from where the player is looking. */
const FAR_DOOR = 1.4;

/** Nobody stands here, nothing comes past, and no path would have to go: a byte for each 4 m square. */
function freeSquares(p: ParkLayout, but: number, high: number): Uint8Array {
  const out = new Uint8Array(FINE_SIZE);
  const there = standing(p, but);
  for (let k = 0; k < FINE_SIZE; k++) {
    const [a, b] = fineAt(k);
    const wayIn = b < 4 && a >= -3 && a < 3;
    if (p.land[landOf(k)] && !there.has(k) && !p.paths[k] && !wayIn) out[k] = 1;
  }
  for (const c of p.things.values())
    if (c.kind === 'coaster' && c.id !== but)
      for (const [k, [low]] of passageOf(c)) if (k >= 0 && low - 0.6 < high) out[k] = 0;
  return out;
}

/** How far each free square is from a path people can walk to (squares), or 999. */
function fromPaths(p: ParkLayout, free: Uint8Array): Uint16Array {
  const out = new Uint16Array(FINE_SIZE).fill(999);
  const line: number[] = [];
  const reached = reachedPaths(p);
  for (let k = 0; k < FINE_SIZE; k++)
    if (reached[k]) {
      out[k] = 0;
      line.push(k);
    }
  for (let n = 0; n < line.length; n++) {
    const [a, b] = fineAt(line[n]!);
    for (const [i, j] of [
      [0, 1],
      [1, 0],
      [0, -1],
      [-1, 0],
    ] as const) {
      const q = fineKey(a + i, b + j);
      if (q < 0 || !free[q] || out[q] !== 999) continue;
      out[q] = out[line[n]!]! + 1;
      line.push(q);
    }
  }
  return out;
}

/** The best place for a thing near `at` (the park's own metres), or null where there is no room for it. */
export function bestSpot(p: ParkLayout, t: ToPlace, at: { x: number; z: number }, but = -1): Spot | null {
  const [w, d] = siteOf(t);
  const free = freeSquares(p, but, t.kind === 'coaster' ? 40 : (infoOf(t)?.top ?? 8));
  const away = fromPaths(p, free);
  // Sums over the squares, so that a whole site is asked about at once.
  const sum = new Int32Array((FINE + 1) * (FINE + 1));
  for (let b = 0; b < FINE; b++)
    for (let a = 0; a < FINE; a++)
      sum[(b + 1) * (FINE + 1) + a + 1] =
        free[b * FINE + a]! + sum[b * (FINE + 1) + a + 1]! + sum[(b + 1) * (FINE + 1) + a]! - sum[b * (FINE + 1) + a]!; // prettier-ignore
  const room = (a: number, b: number, nw: number, nd: number) =>
    sum[(b + nd) * (FINE + 1) + a + nw]! - sum[b * (FINE + 1) + a + nw]! - sum[(b + nd) * (FINE + 1) + a]! + sum[b * (FINE + 1) + a]!; // prettier-ignore
  let best: Spot | null = null;
  let least = Infinity;
  for (const turn of TURNS) {
    const [nw, nd] = (turn % 2 ? [d, w] : [w, d]).map((m) => Math.round(m / FINE_M)) as [number, number];
    for (let b = 0; b + nd <= FINE; b++)
      for (let a = 0; a + nw <= FINE; a++) {
        if (room(a, b, nw, nd) !== nw * nd) continue;
        const spot = { u: (a - FINE / 2 + nw / 2) * FINE_M, v: (b + nd / 2) * FINE_M, turn };
        const near = Math.hypot(spot.u - at.x, spot.v - at.z) + turn * 0.4;
        if (near >= least) continue;
        const door = t.kind === 'coaster' ? 0 : Math.min(...doors({ ...t, ...spot }).slice(0, 2).map((k) => (k < 0 ? 999 : p.paths[k] ? 0 : away[k]!))); // prettier-ignore
        const cost = near + door * FINE_M * FAR_DOOR;
        if (cost < least) [least, best] = [cost, spot];
      }
  }
  if (best || t.kind !== 'coaster') return best;
  // A coaster may go over what stands there already, where it is high enough: looked for in bigger steps.
  for (const turn of TURNS)
    for (let k = 0; k < FINE_SIZE; k++) {
      const [a, b] = fineAt(k);
      if (a % 2 || b % 2 || !p.land[landOf(k)]) continue;
      const spot = { u: a * FINE_M, v: b * FINE_M, turn };
      const near = Math.hypot(spot.u - at.x, spot.v - at.z) + turn;
      if (near < least && !whyNot(p, { ...t, ...spot }, but)) [least, best] = [near, spot];
    }
  return best;
}

/** Places for something there is no room for yet, with the squares of field each would want: the fewest first. */
export function roomier(p: ParkLayout, t: ToPlace): { spot: Spot; squares: number[] }[] {
  const out: { spot: Spot; squares: number[]; cost: number }[] = [];
  const there = standing(p);
  const size = p.land.reduce((n, v) => n + v, 0);
  for (const turn of [0, 1] as const) {
    const [w, d] = siteOf(t);
    const [hu, hv] = turn ? [d / 2, w / 2] : [w / 2, d / 2];
    for (let j = 0; j < 14; j++)
      for (let i = -14; i <= 14; i++) {
        const spot: Spot = {
          u: Math.round((i * LAND_M) / FINE_M) * FINE_M + (hu % FINE_M),
          v: j * LAND_M + Math.ceil(hv / FINE_M) * FINE_M + (hv % FINE_M),
          turn,
        };
        const box = boxOf({ ...t, ...spot });
        if (box.v0 < 0 || (box.v0 < 16 && box.u0 < 12 && box.u1 > -12)) continue;
        const cells = squaresOf(box);
        if (cells.some((k) => k < 0 || there.has(k) || p.paths[k])) continue;
        const need = new Set(cells.map(landOf).filter((k) => !p.land[k]));
        if (size + need.size > PARK.squares) continue;
        // It has to hang together with the rest.
        const land = p.land.slice();
        for (const k of need) land[k] = 1;
        if (whole(land).size !== size + need.size) continue;
        out.push({ spot, squares: [...need].sort((a, b) => a - b), cost: need.size + Math.abs(i) * 0.2 + j * 0.1 }); // prettier-ignore
      }
  }
  return out.sort((a, b) => a.cost - b.cost);
}

/** Spots by the roads near a point where a gate and its first field might fit, the nearest first. */
export function gateOffers(
  world: ClientWorld,
  at: { x: number; z: number },
  reach = 900,
): { x: number; z: number }[] {
  const out: { x: number; z: number; d: number }[] = [];
  const [wide, deep] = [PARK.first[0] * LAND_M, PARK.first[1] * LAND_M];
  for (const id of world.net.segHash.queryPoint(at.x, at.z, reach)) {
    if (!ROAD_TYPES[world.net.segment(id).type].access) continue;
    const c = world.net.curve(id);
    for (let s = 12; s < c.length - 12; s += 24) {
      const p = c.pointAt(s);
      const t = c.tangentAt(s);
      for (const side of [1, -1]) {
        const [nx, nz] = [t.z * side, -t.x * side];
        const off = world.net.halfWidth(id) + 0.5;
        const f: ParkFrame = { x: p.x + nx * off, z: p.z + nz * off, angle: Math.atan2(-nx, nz) };
        if (clear(world, f, wide, deep)) {
          const x = f.x + nx * 8;
          const z = f.z + nz * 8;
          out.push({ x, z, d: Math.hypot(x + nx * 40 - at.x, z + nz * 40 - at.z) });
        }
      }
    }
  }
  return out.sort((a, b) => a.d - b.d);
}

/** Is a field behind this gate clear of houses, roads and water, as far as the page can see? */
function clear(world: ClientWorld, f: ParkFrame, wide: number, deep: number): boolean {
  const [c, s] = [Math.cos(f.angle), Math.sin(f.angle)];
  let [lo, hi] = [Infinity, -Infinity];
  for (let v = 4; v <= deep; v += 12)
    for (let u = -wide / 2; u <= wide / 2; u += 12) {
      const [x, z] = [f.x + u * c - v * s, f.z + u * s + v * c];
      if (x < 6 || z < 6 || x > MAP_SIZE - 6 || z > MAP_SIZE - 6) return false;
      const h = world.heightAt(x, z);
      if (h < SHORE_HEIGHT + 0.3) return false;
      [lo, hi] = [Math.min(lo, h), Math.max(hi, h)];
      if (hi - lo > 14) return false;
      if (world.buildingAt(x, z, 2) || world.civicAt(x, z)) return false;
      if (v > 12)
        for (const id of world.net.segHash.queryPoint(x, z, 8))
          if (world.net.curve(id).project({ x, z }).d < world.net.halfWidth(id) + 8) return false;
    }
  return true;
}

/** The field squares of a park as a box in its own metres, for the camera. */
export function fieldBox(p: ParkLayout): { u0: number; u1: number; v0: number; v1: number } {
  const out = { u0: Infinity, u1: -Infinity, v0: Infinity, v1: -Infinity };
  for (let k = 0; k < p.land.length; k++) {
    if (!p.land[k]) continue;
    const [i, j] = landAt(k);
    out.u0 = Math.min(out.u0, i * LAND_M);
    out.u1 = Math.max(out.u1, (i + 1) * LAND_M);
    out.v0 = Math.min(out.v0, j * LAND_M);
    out.v1 = Math.max(out.v1, (j + 1) * LAND_M);
  }
  return out;
}
