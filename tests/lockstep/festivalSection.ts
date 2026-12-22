/**
 * Festivals across browsers (City Life, feature 3): the mayor's choices made, changed and called off in a
 * small town, then two months played, one of them from a save.
 */
import type { Command } from '../../src/sim/commands';
import { checkInvariants } from '../../src/sim/invariants';
import { Sim } from '../../src/sim/sim';
import { checksum } from '../../src/sim/sync';
import { TICKS_PER_MONTH } from '../../src/sim/time';
import { buildTown, placeAlong } from '../helpers';
import type { Note } from './lifeSection';

export function runFestivalSection(note: Note): string[] {
  const sim = Sim.create({ seed: 'festival-xb', preset: 'river' });
  sim.testMode = true;
  const go = (cmd: Command) => note(cmd, sim.dispatch(cmd));
  go({ type: 'cheat', cheat: 'unlockAll' });
  go({ type: 'cheat', cheat: 'addMoney', amount: 250_000 });
  const town = buildTown(sim, { length: 420, streets: 3 });
  const park = placeAlong(sim, 'park_small', town.streets[1]!);
  const plain = sim.hash();
  const out: string[] = [];
  go({ type: 'setFestival', festival: 'harvest', size: 'small' });
  go({ type: 'setFestival', festival: 'harvest', size: 'big', at: park });
  go({ type: 'setFestival', festival: 'lights', size: 'small', at: park });
  out.push(JSON.stringify(sim.state.festivals!.choice));
  go({ type: 'setFestival', festival: 'harvest', size: 'none' });
  go({ type: 'setFestival', festival: 'lights', size: 'none' });
  // Nothing chosen and nothing held: the city is as it was, to the bit.
  out.push(`${sim.hash() === plain} ${'festivals' in sim.state}`);
  go({ type: 'setFestival', festival: 'townday', size: 'big' });
  // A street is no park.
  go({ type: 'setFestival', festival: 'newyear', size: 'small', at: town.streets[0]! });
  sim.advance(TICKS_PER_MONTH);
  checkInvariants(sim);
  out.push(`${sim.hash()} ${checksum(sim)}`);
  const back = Sim.fromSave(JSON.parse(JSON.stringify(sim.save('Life', true))) as ReturnType<Sim['save']>);
  back.advance(TICKS_PER_MONTH);
  sim.advance(TICKS_PER_MONTH);
  out.push(`${back.hash()} ${sim.hash()}`);
  return out;
}
