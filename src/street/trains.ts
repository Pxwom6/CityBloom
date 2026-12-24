import type { ClientWorld } from '../client/world';
import { isRail, ROAD_TYPES } from '../data/roads';

/** A train is as near as this while any of it might be (m), and this much room is left beside the track. */
const NEAR = 48;
const ROOM = 0.5;

/** The front of a train, tram or goods train (`RailVehicleRenderer.fronts`). */
export interface Front {
  kind: string;
  x: number;
  y: number;
  z: number;
}

/**
 * Trains stop for nobody, and nobody down here is ever hurt: whoever stands on a railway as one comes by hops aside.
 * Where to, for somebody `half` a body long; null while there is no need. (Trams stop, as the cars do.)
 */
export function offTheTrack(
  world: ClientWorld,
  fronts: readonly Front[],
  at: { x: number; y: number; z: number },
  half: number,
): { x: number; z: number } | null {
  const coming = fronts.some(
    (f) => f.kind !== 'tram' && Math.abs(f.y - at.y) < 3 && Math.hypot(f.x - at.x, f.z - at.z) < NEAR + half,
  );
  if (!coming) return null;
  const { net, netState } = world;
  const type = (id: number) => netState.segments.get(id)!.type;
  const hit = net.nearestSegment(at, 8 + half, (id) => isRail(type(id)));
  if (!hit) return null;
  const clear = ROAD_TYPES[type(hit.seg)].width / 2 + half + ROOM;
  if (hit.d >= clear - 0.1) return null;
  const t = net.curve(hit.seg).tangentAt(hit.s);
  const side = (at.x - hit.x) * -t.z + (at.z - hit.z) * t.x >= 0 ? 1 : -1;
  return { x: hit.x - t.z * side * clear, z: hit.z + t.x * side * clear };
}
