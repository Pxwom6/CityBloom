import { coasterName } from '../data/park';
import { coasterOf, frameOf, spin, toWorld } from '../sim/park/plan';
import type { MakePart, Offer } from './parts';

/** How near the station's rails one must stand to be asked aboard (m). */
const NEAR = 9;

interface Station {
  id: number;
  name: string;
  /** Its rails from one end to the other. */
  a: { x: number; z: number };
  b: { x: number; z: number };
}

/**
 * Down in the street, on foot, by a coaster's station in the theme park: a button to sit down in its front seat
 * (`src/seat`). The street waits meanwhile, and they get out where they got in.
 */
export const coasters: MakePart = (street) => {
  let seen = -1;
  let stations: Station[] = [];

  /** Where everybody gets on, by the park as it is now. */
  const look = (): void => {
    const { park, parkVersion } = street.game.world;
    if (seen === parkVersion) return;
    seen = parkVersion;
    stations = [];
    const f = frameOf(park);
    if (!park || !f) return;
    for (const t of park.things.values()) {
      if (t.kind !== 'coaster' || !t.ring) continue;
      const { track, ride } = coasterOf(t.ring);
      const k = track.plan.pieces.findIndex((p) => p.p === 'station');
      if (k < 0 || ride.stops) continue;
      const end = (i: number) => {
        const p = spin(t, track.at[i * 3]!, track.at[i * 3 + 2]!);
        return toWorld(f, p.x, p.z);
      };
      stations.push({
        ...{ id: t.id, name: coasterName(t.called ?? [0, 0]) },
        ...{ a: end(track.first[k]!), b: end(track.first[k + 1]! - 1) },
      });
    }
  };

  return {
    offer(): Offer | null {
      if (street.car || !street.game.world.park) return null;
      look();
      const { x, z } = street.self;
      let best: Offer | null = null;
      for (const { id, name, a, b } of stations) {
        const [dx, dz] = [b.x - a.x, b.z - a.z];
        const k = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
        const away = Math.hypot(x - a.x - dx * k, z - a.z - dz * k);
        if (away > NEAR || (best && best.away <= away)) continue;
        best = { label: 'Ride it!', note: name, away, go: () => void street.game.rideCoaster(id) };
      }
      return best;
    },
  };
};
