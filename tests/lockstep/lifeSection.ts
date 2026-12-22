/**
 * City Life across browsers: the `life` section of the determinism run, in a coast town of its own at the
 * end, so every section before it stays as it was. The mayor's festivals are chosen, changed and called
 * off; a beach is painted along the first sand there is, undone to nothing, put back, partly taken up;
 * then a month played, saved and loaded. Each of City Life's sim features adds what it does here
 * (docs/plans/city-life-parts.md), so every browser must give Node's hashes for it.
 */
import type { Command, CommandResult } from '../../src/sim/commands';
import { GRID_CELL, GRID_RES } from '../../src/data/world';
import { checkInvariants } from '../../src/sim/invariants';
import { Sim } from '../../src/sim/sim';
import { checksum } from '../../src/sim/sync';
import { beachCells, sandyCell } from '../../src/sim/systems/waterLeisure';
import { TICKS_PER_MONTH } from '../../src/sim/time';
import { buildTown, placeAlong } from '../helpers';

/** The middle of the longest north–south run of sand (raster cells), as two points for a brush. */
export function sandyRun(sim: Sim): { x: number; z: number }[] {
  let best = { i: 0, from: 0, n: 0 };
  for (let i = 0; i < GRID_RES; i++) {
    let n = 0;
    for (let j = 0; j <= GRID_RES; j++) {
      if (j < GRID_RES && sandyCell(sim, j * GRID_RES + i)) {
        n++;
        if (n > best.n) best = { i, from: j - n + 1, n };
      } else n = 0;
    }
  }
  const x = (best.i + 0.5) * GRID_CELL;
  return [
    { x, z: (best.from + 0.5) * GRID_CELL },
    { x, z: (best.from + best.n - 0.5) * GRID_CELL },
  ];
}

export function runLifeSection(note: (cmd: Command, r: CommandResult) => CommandResult): string[] {
  const sim = Sim.create({ seed: 'life-xb', preset: 'coast' });
  sim.testMode = true;
  const go = (cmd: Command) => note(cmd, sim.dispatch(cmd));
  go({ type: 'cheat', cheat: 'unlockAll' });
  go({ type: 'cheat', cheat: 'addMoney', amount: 250_000 });
  const town = buildTown(sim, { length: 420, streets: 3 });
  const park = placeAlong(sim, 'park_small', town.streets[1]!);
  const plain = sim.hash();
  const out: string[] = [];

  // Chosen, moved to a park, and changed; one called off again before it is ever held.
  go({ type: 'setFestival', festival: 'harvest', size: 'small' });
  go({ type: 'setFestival', festival: 'harvest', size: 'big', at: park });
  go({ type: 'setFestival', festival: 'lights', size: 'small', at: park });
  out.push(JSON.stringify(sim.state.festivals!.choice));
  go({ type: 'setFestival', festival: 'harvest', size: 'none' });
  go({ type: 'setFestival', festival: 'lights', size: 'none' });
  // Nothing chosen and nothing held: the city is as it was, to the bit.
  out.push(`${sim.hash() === plain} ${'festivals' in sim.state}`);
  go({ type: 'setFestival', festival: 'townday', size: 'big' });
  // Not a park.
  const street = town.streets[0]!;
  go({ type: 'setFestival', festival: 'newyear', size: 'small', at: street });

  const before = sim.hash();
  const shore = sandyRun(sim);
  go({ type: 'paintBeach', on: true, area: { kind: 'brush', points: shore, radius: 24 } });
  out.push(`beach ${beachCells(sim.state.beach)} ${sim.hash()}`);
  go({ type: 'undo' });
  out.push(`${sim.hash() === before} ${'beach' in sim.state}`);
  go({ type: 'redo' });
  go({ type: 'paintBeach', on: false, area: { kind: 'brush', points: [shore[0]!], radius: 30 } });
  out.push(`beach ${beachCells(sim.state.beach)} ${sim.hash()} ${checksum(sim)}`);
  // Nowhere near water.
  go({ type: 'paintBeach', on: true, area: { kind: 'brush', points: [{ x: 300, z: 300 }], radius: 24 } });

  sim.advance(TICKS_PER_MONTH);
  checkInvariants(sim);
  out.push(sim.hash());
  const back = Sim.fromSave(JSON.parse(JSON.stringify(sim.save('Life', true))) as ReturnType<Sim['save']>);
  back.advance(TICKS_PER_MONTH);
  sim.advance(TICKS_PER_MONTH);
  out.push(`${back.hash()} ${sim.hash()}`);
  return out;
}
