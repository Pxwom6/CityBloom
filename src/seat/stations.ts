import type { ClientWorld } from '../client/world';
import { coasterName } from '../data/park';
import { coasterOf, frameOf, spin, toWorld } from '../sim/park/plan';

export interface Station {
  id: number;
  name: string;
  /** Its rails from one end to the other. */
  a: { x: number; z: number };
  b: { x: number; z: number };
}

/** Where everybody gets on each of the park's coasters that runs. */
export function stationsOf({ park }: Pick<ClientWorld, 'park'>): Station[] {
  const f = frameOf(park);
  const out: Station[] = [];
  if (!park || !f) return out;
  for (const t of park.things.values()) {
    if (t.kind !== 'coaster' || !t.ring) continue;
    const { track, ride } = coasterOf(t.ring);
    const k = track.plan.pieces.findIndex((p) => p.p === 'station');
    if (k < 0 || ride.stops) continue;
    const end = (i: number) => {
      const p = spin(t, track.at[i * 3]!, track.at[i * 3 + 2]!);
      return toWorld(f, p.x, p.z);
    };
    out.push({
      ...{ id: t.id, name: coasterName(t.called ?? [0, 0]) },
      ...{ a: end(track.first[k]!), b: end(track.first[k + 1]! - 1) },
    });
  }
  return out;
}
