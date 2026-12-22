import { runningCostScale } from '../data/economy';
import type { ClientWorld } from './world';

/**
 * A monthly running cost as this city pays it at full funding (its difficulty and its size count), for
 * every price the page quotes: the ledger and the inspector charge the same.
 */
export function upkeepHere(world: Pick<ClientWorld, 'options' | 'stats'>, base: number): number {
  return Math.round(base * runningCostScale(world.options.difficulty, world.stats.population));
}
