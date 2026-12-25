import type { Sim } from '../sim';
import type { Factor } from './demand';
import { happinessFactors } from './happiness';
import { BState } from '../world/buildings';
import { ZONE_R } from '../../data/zones';

/**
 * What a home knows about the people in it (City Life, feature 1; the `home` query). The sim keeps numbers,
 * never people: `src/client/people.ts` works out who they are from `id` and `born`, and these say how many
 * there are, how many work, learn and are ill, and what is on their minds.
 */
export interface HomeFacts {
  id: number;
  /** The tick it was built: another building on the same lot is other people. */
  born: number;
  /** False once it stands empty (abandoned, or a ruin). */
  lived: boolean;
  x: number;
  z: number;
  density: number;
  wealth: number;
  level: number;
  pop: number;
  /** Residents of working age, those with work, and those of them who work in a neighbouring town. */
  workers: number;
  employed: number;
  toRegion: number;
  /** Seconds door to door, on average. */
  commute: number;
  /** Share of the home's pupils with a seat at a primary school, a high school and the university. */
  seats: [number, number, number];
  /** Average education (0–3). */
  edu: number;
  sick: number;
  happiness: number;
  /** The home's real happiness factors, as the inspector lists them. */
  factors: Factor[];
}

/** A home's facts, or null when there is no such home. */
export function homeFacts(sim: Sim, id: number): HomeFacts | null {
  const at = sim.state.buildings.get(id);
  if (!at || at.zone !== ZONE_R) return null;
  // (Asked in the middle of a matching round, its people had all lost their jobs, and a diary said so for good.)
  const b = sim.shown(at);
  const lived = b.pop > 0 && b.state !== BState.Abandoned && b.state !== BState.Rubble;
  return {
    id: b.id,
    born: b.born,
    lived,
    x: b.x,
    z: b.z,
    density: b.density,
    wealth: b.wealth,
    level: b.level,
    pop: b.pop,
    workers: b.seekers,
    employed: b.employed,
    toRegion: b.toRegion ?? 0,
    commute: b.commute,
    seats: [b.seat1, b.seat2, b.seat3],
    edu: b.edu,
    sick: b.sick,
    happiness: b.happiness,
    factors: lived ? happinessFactors(sim, b) : [],
  };
}
