/**
 * Life on the water across browsers (City Life, feature 4): a beach painted along the longest sand a coast
 * town has, undone to nothing, put back and partly taken up, then two months played, one of them from a
 * save; and a river town with a ferry past its one bridge, its way over the water and its riders for a month.
 */
import { lifeReady } from '../../src/data/cityLife';
import { GRID_CELL, GRID_RES } from '../../src/data/world';
import type { Command } from '../../src/sim/commands';
import { checkInvariants } from '../../src/sim/invariants';
import { Sim } from '../../src/sim/sim';
import { checksum } from '../../src/sim/sync';
import { beachCells, sandyCell } from '../../src/sim/systems/waterLeisure';
import { TICKS_PER_MONTH } from '../../src/sim/time';
import { ferryWays } from '../../src/sim/systems/ferries';
import { ferryTown } from '../ferryTown';
import { buildTown } from '../helpers';
import { placeOnShore, riverTown } from '../waterTown';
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
  // (A build with the feature off knows no piers.)
  return lifeReady('water') ? [...out, ...runFerries(note)] : out;
}

function runFerries(note: Note): string[] {
  const sim = Sim.create({ seed: 'd', preset: 'river', disasters: false });
  sim.testMode = true;
  const town = riverTown(sim);
  town.piers();
  placeOnShore(sim, 'ferrypier', town.south);
  placeOnShore(sim, 'marina', { x: town.south.x, z: town.south.z + 60 });
  note({ type: 'cheat', cheat: 'unlockAll' }, sim.dispatch({ type: 'cheat', cheat: 'unlockAll' }));
  sim.advance(TICKS_PER_MONTH);
  const [way] = ferryWays(sim);
  const ways = way!.path.reduce(
    (h, p) => Math.imul(h ^ Math.round(p.x * 100 + p.z), 16777619) >>> 0,
    2166136261,
  );
  const out = [`ferry ${way!.piers.length} piers ${way!.path.length} points ${way!.dist.join()} ${ways}`];
  // Their riders, round by round for a month.
  const riders: string[] = [];
  for (let k = 0; k < 6; k++) {
    sim.advance(TICKS_PER_MONTH / 6);
    riders.push([...sim.state.transit.riders].map(([id, n]) => `${id}:${n}`).join());
  }
  out.push(riders.join(' '), `${sim.hash()} ${checksum(sim)}`);
  return [...out, ...runIsle(note)];
}

/** An island only a ferry reaches: where its piers went, who crossed, round by round, and a storm. */
function runIsle(note: Note): string[] {
  const sim = Sim.create({ seed: 'isle2', preset: 'islands', disasters: false });
  sim.testMode = true;
  const town = ferryTown(sim);
  const out = [`isle ${town.piers.join()} ${town.isle.length} roads ${town.over} m ${sim.hash()}`];
  const over: string[] = [];
  for (let k = 0; k < 6; k++) {
    if (k === 4) {
      const storm: Command = { type: 'cheat', cheat: 'weather', kind: 'storm', strength: 0.8, hours: 4 };
      note(storm, sim.dispatch(storm));
    }
    sim.advance(TICKS_PER_MONTH / 3);
    over.push(JSON.stringify([[...(sim.state.transit.crossing ?? [])], sim.boatsTo(town.isle[0]!)]));
  }
  checkInvariants(sim);
  sim.finishMatching();
  const back = Sim.fromSave(JSON.parse(JSON.stringify(sim.save('Life', true))) as ReturnType<Sim['save']>);
  back.advance(TICKS_PER_MONTH / 2);
  sim.advance(TICKS_PER_MONTH / 2);
  out.push(over.join(' '), `${sim.hash()} ${back.hash() === sim.hash()} ${checksum(sim)}`);
  return out;
}
