import { Later } from '../../client/later';
import type { ClientWorld } from '../../client/world';
import { seasonDress, type DressId } from '../../data/dress';
import { dateOf } from '../../sim/time';

/** What buildings are dressed up with, for a city that is: most never ask for it (docs/plans/dress-up.md). */
export const DRESSING = new Later('dress', () => import('../../late/dress'));

/** Is any of the city dressed up, so that the part above is wanted with it? */
export const dressedUp = (world: ClientWorld): boolean =>
  !!world.dress || [...world.districts.values()].some((d) => d.dress && d.dress !== 'none');

/** What a place that dresses by the season wears now: by the city's own calendar and the festival being held. */
export const seasonNow = (world: ClientWorld): DressId =>
  seasonDress(dateOf(world.displayTick).month, world.stats.festivals?.now?.id);

/** The sets that are at their best after dark: a card shows them then. */
const SHINE: ReadonlySet<DressId> = new Set(['winter', 'spooky', 'lanterns']);
export const shinesAtNight = (set: DressId): boolean => SHINE.has(set);
