import { PARK_PART } from '../render/parkShow';
import type { Station } from '../seat/stations';
import type { MakePart, Offer } from './parts';

/** How near the station's rails (or the foot of a wheel) one must stand to be asked aboard (m). */
const NEAR = 9;

/**
 * Down in the street, on foot, by a coaster's station in the theme park or at the foot of its wheel: a button to sit
 * down in its front seat (`src/seat`). The street waits meanwhile, and they get out where they got in.
 */
export const coasters: MakePart = (street) => {
  let seen = -1;
  let stations: Station[] = [];
  return {
    offer(): Offer | null {
      const { world } = street.game;
      const { here } = PARK_PART;
      if (street.car || !world.park || !here) return null;
      if (seen !== world.parkVersion) {
        seen = world.parkVersion;
        stations = here.stationsOf(world);
      }
      const { x, z } = street.self;
      let best: Offer | null = null;
      for (const { id, name, a, b } of stations) {
        const [dx, dz] = [b.x - a.x, b.z - a.z];
        const k = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
        const away = Math.hypot(x - a.x - dx * k, z - a.z - dz * k);
        if (away > NEAR || (best && best.away <= away)) continue;
        const who = street.game.mates.here?.rider(id);
        best = {
          label: who ? `Ride with ${who}` : 'Ride it!',
          note: name,
          away,
          go: () => void street.game.rideCoaster(id),
        };
      }
      return best;
    },
  };
};
