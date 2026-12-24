/**
 * Festivals across browsers (City Life, feature 3): the mayor's choices made, changed and called off in a
 * small town, then two months played, one of them from a save, with Town Day held in the first and a street
 * fair in July; and a stadium's year, backed from its first match to finals day and into the next season.
 */
import type { Command } from '../../src/sim/commands';
import { checkInvariants } from '../../src/sim/invariants';
import { Sim } from '../../src/sim/sim';
import { checksum } from '../../src/sim/sync';
import { TICKS_PER_MONTH } from '../../src/sim/time';
import { lifeReady } from '../../src/data/cityLife';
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
  go({ type: 'setFestival', festival: 'midsummer', size: 'small' });
  sim.advance(3 * TICKS_PER_MONTH);
  checkInvariants(sim);
  // (Asked of the city as the page does: the places, the costs, the crowds to expect.)
  out.push(JSON.stringify([sim.state.festivals!.last, sim.query({ type: 'festivals' }), sim.hash()]));
  out.push(...season(note));
  return out;
}

/** A sandbox's stadium, a year and more of its season, and the same again from a save in the middle of a match. */
function season(note: Note): string[] {
  const sim = Sim.create({ seed: 'season-xb', preset: 'river', sandbox: true });
  sim.testMode = true;
  const { avenue } = buildTown(sim, { length: 900, streets: 1 });
  const longest = avenue
    .filter((id) => sim.isSegmentConnected(id))
    .sort((a, b) => sim.net.curve(b).length - sim.net.curve(a).length || a - b)[0]!;
  const stadium = placeAlong(sim, 'stadium', longest);
  sim.dispatch({ type: 'cheat', cheat: 'finishStages', civic: stadium });
  const backing: Command = { type: 'setClub', size: 'big' };
  note(backing, sim.dispatch(backing));
  const out: string[] = [];
  // (With the feature off no season is played.)
  if (!lifeReady('festivals')) return out;
  // To just after the first kick-off.
  for (let h = 0; h < 24 * 3 && !sim.state.festivals?.season?.match?.backed; h++) sim.advance(60);
  const back = Sim.fromSave(JSON.parse(JSON.stringify(sim.save('Life', true))) as ReturnType<Sim['save']>);
  for (const s of [sim, back]) s.advance(11 * TICKS_PER_MONTH);
  checkInvariants(sim);
  const { year, round, table, results, titles, honours } = sim.state.festivals!.season!;
  out.push(JSON.stringify({ year, round, table, results, titles, honours }));
  out.push(`${back.hash()} ${sim.hash()} ${checksum(sim)}`);
  return out;
}
