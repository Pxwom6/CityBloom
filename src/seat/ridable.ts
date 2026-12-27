import { coasterName, PARK_THING, type ParkKind } from '../data/park';
import { coasterOf, type ParkThing } from '../sim/park/plan';

import { HAUNT } from './rides/bedway';
import { DODGE } from './rides/wheels';
import { DROP } from './rides/drop';
import { CAROUSEL } from './rides/gallop';
import { TEA } from './rides/stir';
import { RACE } from './rides/race';
import { SWAY } from './rides/sway';
import { WHEEL } from './rides/way';

/** What in the park a player can sit down in, what it is called and how long once round takes: for whoever only asks. */

type Asked = Pick<ParkThing, 'kind' | 'ring' | 'called'>;

/** Seconds once round; null: nobody can sit in it. */
export function roundOf(t: Asked | undefined): number | null {
  if (t?.kind === 'wheel') return WHEEL.seconds;
  if (t?.kind === 'tower') return DROP.seconds;
  if (t?.kind === 'ship') return SWAY.seconds;
  if (t?.kind === 'carousel') return CAROUSEL.seconds;
  if (t?.kind === 'teacups') return TEA.seconds;
  if (t?.kind === 'haunted') return HAUNT.seconds;
  if (t?.kind === 'slide') return RACE.seconds;
  if (t?.kind === 'dodgems') return DODGE.seconds;
  if (t?.kind !== 'coaster' || !t.ring) return null;
  const { ride } = coasterOf(t.ring);
  return ride.stops ? null : ride.seconds;
}

/**
 * There is one of it for everybody: whoever comes while it goes gets on then and there. (A coaster sends out a train
 * for each lot.)
 */
export const oneForAll = (t: Asked | undefined): boolean => !!t && t.kind !== 'coaster';

/** "Grandad’s Dipper"; "Sunflower wheel", and in a sentence "the sunflower wheel". */
export function rideName(t: Asked | undefined, the = false): string {
  if (!t || t.kind === 'coaster') return coasterName(t?.called ?? [0, 0]);
  const name = PARK_THING.get(t.kind as ParkKind)?.name ?? 'Ride';
  return the ? `the ${name.toLowerCase()}` : name;
}
