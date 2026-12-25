import type { ClientWorld } from '../client/world';
import { siteOf } from '../sim/park/plan';
import { rideName, roundOf } from '../seat/ridable';
import { coasterOf, frameOf, spin, toWorld } from '../sim/park/plan';
import type { MakePart, Offer } from './parts';

/** How near the station's rails (or the foot of a wheel) one must stand to be asked aboard (m). */
const NEAR = 9;

interface Station {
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
      if (street.car || !world.park) return null;
      if (seen !== world.parkVersion) {
        seen = world.parkVersion;
        stations = stationsOf(world);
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
