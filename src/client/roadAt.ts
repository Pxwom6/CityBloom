import type { ClientWorld } from './world';

export interface OnRoad {
  seg: number;
  s: number;
  d: number;
  x: number;
  z: number;
}

/** So far above or below somebody is another road's floor, not theirs: a flyover, or the street under it (m). */
export const FLOOR = 3.5;
/** A road on another floor counts as so much further off (m). */
const OTHER = 30;

/**
 * The road at a spot, of those `which` lets through: the nearest within so far, and where one goes over another, the one
 * at the height (`y`) of whoever asks.
 */
export function roadAt(
  world: ClientWorld,
  at: { x: number; y?: number; z: number },
  within: number,
  which?: (id: number) => boolean,
): OnRoad | null {
  const { net } = world;
  let best: OnRoad | null = null;
  let least = Infinity;
  for (const seg of net.segHash.queryPoint(at.x, at.z, within + 1)) {
    if (which && !which(seg)) continue;
    const p = net.curve(seg).project(at);
    if (p.d > within || p.d >= least) continue;
    const off = at.y === undefined ? 0 : Math.abs(world.roadHeight(seg, p.s, p.x, p.z) - at.y);
    const cost = p.d + (off > FLOOR ? OTHER : 0);
    if (cost < least) [best, least] = [{ seg, s: p.s, d: p.d, x: p.x, z: p.z }, cost];
  }
  return best;
}
