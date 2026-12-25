import type { ClientWorld } from './world';

type World = Pick<ClientWorld, 'options' | 'stats'>;

/**
 * How many residents a thing that opens at `population` opens at in this city, as the sim has it
 * (`Sim.isUnlocked`): a share of them in a quick match (M43), none where everything is open. The padlocks
 * and what they say go by this.
 */
export function opensAt(world: World, population: number): number {
  if (world.stats.unlockAll) return 0;
  const m = world.options.match;
  return m ? Math.ceil(population * m.unlock) : population;
}

/** Is it open? (Once reached, it stays open.) */
export const isOpen = (world: World, population: number): boolean =>
  world.stats.peak >= opensAt(world, population);
