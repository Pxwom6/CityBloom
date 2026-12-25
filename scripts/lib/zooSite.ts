import { CIVIC } from '../../src/data/civic';
import { SHORE_HEIGHT } from '../../src/data/world';
import { pointRectDistance, rectsOverlap, type ORect } from '../../src/sim/geom';
import type { Sim } from '../../src/sim/sim';
import { civicRect, roadsidePose } from '../../src/sim/world/civic';
import { ROAD_TYPES, isRail } from '../../src/data/roads';

/**
 * Where a zoo would go in a city that is grown already: the pose for its gate that has the most room behind it
 * (`wide` by `deep` metres) for the fewest buildings knocked down. `near`: close to here if it can be.
 */
export function zooSite(sim: Sim, wide: number, deep: number, near?: { x: number; z: number }) {
  const gate = CIVIC.get('zoogate')!;
  let best: { x: number; z: number; angle: number; side: 1 | -1 } | null = null;
  let least = Infinity;
  for (const seg of [...sim.state.net.segments.values()].sort((a, b) => a.id - b.id)) {
    const type = ROAD_TYPES[seg.type];
    if (isRail(seg.type) || !type.buildable || !type.access) continue;
    const len = sim.net.curve(seg.id).length;
    for (let s = gate.w / 2; s <= len - gate.w / 2; s += 24)
      for (const side of [1, -1] as const) {
        const pose = roadsidePose(sim.net, seg.id, s, side, gate.d);
        const mid = roadsidePose(sim.net, seg.id, s, side, gate.d + deep);
        const lot: ORect = {
          x: mid.x,
          z: mid.z,
          angle: pose.angle,
          hw: wide / 2,
          hd: (gate.d + deep) / 2 - 1,
        };
        const cost = clear(sim, lot) + (near ? Math.hypot(mid.x - near.x, mid.z - near.z) / 60 : 0);
        if (cost >= least || !sim.preview({ type: 'placeBuilding', def: gate.id, ...pose }).ok) continue;
        [best, least] = [pose, cost];
      }
  }
  return best;
}

/** How many buildings stand on a lot, or Infinity where a road, the water, a cliff or a city building does. */
function clear(sim: Sim, lot: ORect): number {
  const [c, s] = [Math.cos(lot.angle), Math.sin(lot.angle)];
  let [lo, hi] = [Infinity, -Infinity];
  for (let u = -1; u <= 1.01; u += 0.25)
    for (let v = -1; v <= 1.01; v += 0.25) {
      const h = sim.terrain.heightAt(
        lot.x + u * lot.hw * c - v * lot.hd * s,
        lot.z + u * lot.hw * s + v * lot.hd * c,
      );
      lo = Math.min(lo, h);
      hi = Math.max(hi, h);
    }
  if (lo < SHORE_HEIGHT || hi - lo > 9) return Infinity;
  const r = Math.hypot(lot.hw, lot.hd);
  for (const id of sim.net.segHash.queryPoint(lot.x, lot.z, r + 16)) {
    const curve = sim.net.curve(id);
    const hw = sim.net.halfWidth(id);
    for (let i = 0; i < curve.xs.length; i++)
      if (pointRectDistance({ x: curve.xs[i]!, z: curve.zs[i]! }, lot) < hw) return Infinity;
  }
  for (const o of sim.state.civics.values()) if (rectsOverlap(lot, civicRect(o))) return Infinity;
  let n = 0;
  for (const id of sim.bldHash.queryPoint(lot.x, lot.z, r + 20)) {
    const b = sim.state.buildings.get(id);
    if (b && pointRectDistance(b, lot) < 5) n++;
  }
  return n;
}
