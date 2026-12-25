import type { ClientWorld } from '../client/world';
import { CIVIC } from '../data/civic';
import { GRADING } from '../data/roads';
import { MAP_SIZE, SHORE_HEIGHT } from '../data/world';
import { pointRectDistance, rectsOverlap, type ORect } from '../sim/geom';
import { civicRect } from '../sim/world/civic';
import { isZoo, joinedPieces, zooSpots, type ZooPose } from '../sim/world/zooPlan';

/**
 * Where the next piece of the zoo would go (docs/plans/zoo.md): as the page sees it, so that a footprint can jump
 * from place to place under the pointer, and a first place be offered to a finger. The city has the last word.
 */

/** As far from the pointer as a piece still jumps to the zoo (m, from the middle of where it would stand). */
const PULL = 70;

export const zooGate = (world: ClientWorld) =>
  [...world.civics.values()].find((c) => c.def === 'zoogate') ?? null;

/** Pieces of a zoo that is laid out: those a new one could join on to. */
const pieces = (world: ClientWorld, but: number | null) =>
  [...world.civics.values()].filter((c) => isZoo(c.def) && c.id !== but);

/** Is there room here: dry, not too steep, and no road or city building in the way? How many homes and shops are? */
function room(world: ClientWorld, def: string, pose: ZooPose, but: number | null): number | null {
  const rect: ORect = civicRect({ ...pose, def });
  const inner: ORect = { ...rect, hw: rect.hw - 0.5, hd: rect.hd - 0.5 };
  const [c, s] = [Math.cos(pose.angle), Math.sin(pose.angle)];
  let [lo, hi] = [Infinity, -Infinity];
  for (const u of [-1, 0, 1])
    for (const v of [-1, 0, 1]) {
      const x = pose.x + u * rect.hw * c - v * rect.hd * s;
      const z = pose.z + u * rect.hw * s + v * rect.hd * c;
      if (x < 4 || z < 4 || x > MAP_SIZE - 4 || z > MAP_SIZE - 4) return null;
      const h = world.heightAt(x, z);
      if (h < SHORE_HEIGHT) return null;
      lo = Math.min(lo, h);
      hi = Math.max(hi, h);
    }
  if (hi - lo > GRADING.padMax) return null;
  const reach = Math.hypot(rect.hw, rect.hd);
  for (const id of world.civHash.queryPoint(pose.x, pose.z, reach + 80)) {
    const o = world.civics.get(id);
    if (o && id !== but && rectsOverlap(inner, civicRect(o))) return null;
  }
  for (const id of world.net.segHash.queryPoint(pose.x, pose.z, reach + 16)) {
    const curve = world.net.curve(id);
    const wide = world.net.halfWidth(id);
    for (let i = 0; i < curve.xs.length; i++)
      if (pointRectDistance({ x: curve.xs[i]!, z: curve.zs[i]! }, inner) < wide) return null;
  }
  let homes = 0;
  for (const id of world.bldHash.queryPoint(pose.x, pose.z, reach + 24)) {
    const b = world.buildings.get(id);
    if (b && pointRectDistance(b, inner) < 6) homes++;
  }
  return homes;
}

/** The places a piece could go, the best first: near the gate, and where nobody's home is in the way. */
export function zooOffers(world: ClientWorld, def: string, but: number | null = null): ZooPose[] {
  if (!CIVIC.get(def)?.zoo) return [];
  return zooSpots(pieces(world, but), def)
    .map((pose, i) => ({ pose, i, homes: room(world, def, pose, but) }))
    .filter((o): o is typeof o & { homes: number } => o.homes !== null)
    .sort((a, b) => Math.sign(a.homes) - Math.sign(b.homes) || a.i - b.i)
    .map((o) => o.pose);
}

/** The footprint for a pointer here: at the nearest place there is, or under the pointer with none near. */
export function zooSnap(
  world: ClientWorld,
  def: string,
  p: { x: number; z: number },
  but: number | null = null,
): ZooPose {
  let best: ZooPose | null = null;
  let near = PULL;
  for (const pose of zooOffers(world, def, but)) {
    const d = Math.hypot(pose.x - p.x, pose.z - p.z);
    if (d < near) [near, best] = [d, pose];
  }
  if (best) return best;
  const gate = joinedPieces(pieces(world, but)).values().next().value;
  return { x: p.x, z: p.z, angle: gate?.angle ?? 0, side: gate?.side ?? 1 };
}
