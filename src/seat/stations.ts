import type { ClientWorld } from '../client/world';
import { coasterOf, frameOf, siteOf, spin, toWorld } from '../sim/park/plan';
import { rideName, roundOf } from './ridable';

export interface Station {
  id: number;
  name: string;
  /** Its rails from one end to the other; of another ride, its front. (They wait on the left of the way from a to b.) */
  a: { x: number; z: number };
  b: { x: number; z: number };
}

/** Where everybody gets on each of the park's rides that can be sat in. */
export function stationsOf({ park }: Pick<ClientWorld, 'park'>): Station[] {
  const f = frameOf(park);
  const out: Station[] = [];
  if (!park || !f) return out;
  for (const t of park.things.values()) {
    if (roundOf(t) === null) continue;
    const at = (x: number, z: number) => {
      const p = spin(t, x, z);
      return toWorld(f, p.x, p.z);
    };
    const is = { id: t.id, name: rideName(t) };
    if (!t.ring) {
      const [w, d] = siteOf(t);
      out.push({ ...is, a: at(w * 0.2, -d / 4), b: at(-w * 0.2, -d / 4) });
      continue;
    }
    const { track } = coasterOf(t.ring);
    const k = track.plan.pieces.findIndex((p) => p.p === 'station');
    if (k < 0) continue;
    const end = (i: number) => at(track.at[i * 3]!, track.at[i * 3 + 2]!);
    out.push({ ...is, a: end(track.first[k]!), b: end(track.first[k + 1]! - 1) });
  }
  return out;
}

/** Beside the middle of a station, a few steps from its rails, looking at them. */
export function beside(
  { a, b }: Pick<Station, 'a' | 'b'>,
  off = 5,
): { x: number; z: number; heading: number } {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const l = Math.hypot(dx, dz) || 1;
  return {
    ...{ x: (a.x + b.x) / 2 - (dz / l) * off, z: (a.z + b.z) / 2 + (dx / l) * off },
    heading: Math.atan2(-dx, dz),
  };
}
