import { HEIGHT_STEP } from '../data/world';
import type { ORect } from '../sim/geom';
import type { DrawnGround } from './drawnGround';

/**
 * How a building stands on the ground as it is drawn. The sim seats it at the highest ground under a
 * few points of its lot, on the smooth ground it reckons with; the lawn is drawn as flat triangles and
 * may rise between those points, or fall away further than a lot's base reaches. The sim's height is
 * part of the city, so both are put right where it is drawn.
 */

/** The lot's own surface is this far above the building's height, and lies this far in from its edges (m). */
const LOT_TOP = 0.06;
const INSET = 0.2;
/** A lot's base goes this far down (m) in every model that has one. */
export const BASE_DEPTH = 5;
/** How far into the ground its foot goes where it has to go further. */
const BURIED = 0.5;

/** The highest and lowest ground under a lot (the lowest round its edges, where its base shows). */
export function groundUnder(ground: DrawnGround, r: ORect): { hi: number; lo: number } {
  const c = Math.cos(r.angle);
  const s = Math.sin(r.angle);
  const hw = r.hw - INSET;
  const hd = r.hd - INSET;
  let hi = -Infinity;
  let lo = Infinity;
  const corners = [
    [-hw, -hd],
    [hw, -hd],
    [hw, hd],
    [-hw, hd],
  ].map(([u, v]) => ({ x: r.x + u! * c - v! * s, z: r.z + u! * s + v! * c }));
  const edge = (x: number, z: number) => {
    const h = ground.h(x, z);
    hi = Math.max(hi, h);
    lo = Math.min(lo, h);
  };
  // The ground is highest and lowest where an edge crosses one of its folds, at a corner of the lot…
  corners.forEach((a, k) => {
    const b = corners[(k + 1) % 4]!;
    edge(a.x, a.z);
    for (const [fa, fb] of [
      [a.x, b.x],
      [a.z, b.z],
      [a.x + a.z, b.x + b.z],
    ] as const) {
      const from = Math.min(fa, fb);
      const to = Math.max(fa, fb);
      for (let v = Math.ceil(from / HEIGHT_STEP) * HEIGHT_STEP; v < to; v += HEIGHT_STEP) {
        const t = (v - fa) / (fb - fa);
        edge(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t);
      }
    }
  });
  // … or at one of the ground's own corners inside it.
  const reach = Math.abs(hw * c) + Math.abs(hd * s);
  const reachZ = Math.abs(hw * s) + Math.abs(hd * c);
  for (let x = Math.ceil((r.x - reach) / HEIGHT_STEP) * HEIGHT_STEP; x <= r.x + reach; x += HEIGHT_STEP)
    for (let z = Math.ceil((r.z - reachZ) / HEIGHT_STEP) * HEIGHT_STEP; z <= r.z + reachZ; z += HEIGHT_STEP) {
      const dx = x - r.x;
      const dz = z - r.z;
      if (Math.abs(dx * c + dz * s) <= hw && Math.abs(dz * c - dx * s) <= hd)
        hi = Math.max(hi, ground.h(x, z));
    }
  return { hi, lo };
}

/** The height a building is drawn at: its own, or higher where the lawn would come up through its lot. */
export function drawnSeat(ground: DrawnGround, r: ORect, y: number): number {
  return Math.max(y, groundUnder(ground, r).hi - LOT_TOP + 0.02);
}

/** How far down its base has to go (from the building's height, negative) to reach the ground all round. */
export function drawnFoot(ground: DrawnGround, r: ORect, y: number): number {
  return Math.min(-BASE_DEPTH, groundUnder(ground, r).lo - y - BURIED);
}
