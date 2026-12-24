import type { Dept } from '../data/economy';
import type { BudgetReport } from '../sim/protocol';
import { TICKS_PER_MONTH } from '../sim/time';
import type { ClientWorld } from './world';

/**
 * What each department is paid, for whoever draws its buildings (`Surroundings.funding`): the budget is read as a city
 * opens and once a month from then on, which is soon enough for what a friend changes in a shared city. While the
 * budget is open what it shows is passed on too (`BudgetPanel`).
 */
export function watchFunding(
  world: Pick<ClientWorld, 'on' | 'stats'>,
  ask: () => Promise<Pick<BudgetReport, 'funding'>>,
  heard: (funding: Partial<Record<Dept, number>>) => void,
): () => void {
  let read = NaN;
  let asking = false;
  const look = () => {
    const month = Math.floor(world.stats.tick / TICKS_PER_MONTH);
    if (month === read || asking) return;
    asking = true;
    ask().then(
      (b) => {
        read = month;
        asking = false;
        heard(b.funding);
      },
      // (The worker is busy or gone: asked again another month.)
      () => {
        read = month;
        asking = false;
      },
    );
  };
  const stop = world.on('stats', look);
  look();
  return stop;
}
