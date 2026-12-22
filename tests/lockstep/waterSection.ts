/**
 * Life on the water across browsers (City Life, feature 4): a beach painted along the longest sand a coast
 * town has, undone to nothing, put back and partly taken up, then two months played, one of them from a
 * save.
 */
import { GRID_CELL, GRID_RES } from '../../src/data/world';
import type { Command } from '../../src/sim/commands';
import { checkInvariants } from '../../src/sim/invariants';
import { Sim } from '../../src/sim/sim';
import { checksum } from '../../src/sim/sync';
import { beachCells, sandyCell } from '../../src/sim/systems/waterLeisure';
import { TICKS_PER_MONTH } from '../../src/sim/time';
import { buildTown } from '../helpers';
import type { Note } from './lifeSection';

/** The two ends of the longest north–south run of sand (raster cells): points for a brush. */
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

export function runWaterSection(note: Note): string[] {
  const sim = Sim.create({ seed: 'life-xb', preset: 'coast' });
  sim.testMode = true;
  const go = (cmd: Command) => note(cmd, sim.dispatch(cmd));
  go({ type: 'cheat', cheat: 'unlockAll' });
  go({ type: 'cheat', cheat: 'addMoney', amount: 250_000 });
  buildTown(sim, { length: 420, streets: 3 });
  const before = sim.hash();
  const shore = sandyRun(sim);
  const out: string[] = [];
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
