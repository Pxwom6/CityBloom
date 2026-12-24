/**
 * The flying saucer and the giant duck across browsers (docs/plans/silly-disasters.md): each has the run of a small
 * town, the city's hash at every act it begins, then the same again with the lights out half way and with bread put
 * in the duck's way, and once from a save in the middle. The last lines are the town two months on.
 */
import type { Command } from '../../src/sim/commands';
import { SILLY } from '../../src/data/silly';
import { checkInvariants } from '../../src/sim/invariants';
import type { SaveFile } from '../../src/sim/save';
import { Sim } from '../../src/sim/sim';
import { cityCentre } from '../../src/sim/systems/disasters';
import { sillyAt, sillyVisitors } from '../../src/sim/systems/silly';
import { checksum } from '../../src/sim/sync';
import { TICKS_PER_MONTH } from '../../src/sim/time';
import { buildTown, placeAlong } from '../helpers';
import type { Note } from './lifeSection';

export function runSillySection(note: Note): string[] {
  const start = Sim.create({ seed: 'silly-xb', preset: 'river', disasters: false });
  start.testMode = true;
  const go = (sim: Sim, cmd: Command) => note(cmd, sim.dispatch(cmd));
  go(start, { type: 'cheat', cheat: 'unlockAll' });
  go(start, { type: 'cheat', cheat: 'addMoney', amount: 250_000 });
  const town = buildTown(start, { length: 420, streets: 3 });
  placeAlong(start, 'park_small', town.streets[1]!);
  start.advance(TICKS_PER_MONTH);
  const copy = (sim: Sim): Sim => {
    const s = Sim.fromSave(JSON.parse(JSON.stringify(sim.save('Silly', true))) as SaveFile);
    s.testMode = true;
    return s;
  };
  const out: string[] = [];
  /** A visit from the tool to its end: the acts it goes through, and the city as each begins. */
  const visit = (
    kind: 'ufo' | 'duck',
    at: { x: number; z: number },
    each?: (sim: Sim, act: string) => void,
  ) => {
    let sim = copy(start);
    // Neither lever does anything with nobody about.
    go(sim, { type: 'lightsOut', on: true });
    go(sim, { type: 'layBread', at });
    go(sim, { type: 'disaster', kind, at });
    let was = '';
    let saved = false;
    for (let i = 0; i < 4000 && (sim.state.silly?.coming || sim.state.disasters.length); i++) {
      sim.step();
      const v = sim.state.disasters[0]?.visit;
      if (!v || `${v.act}${v.from}` === was) continue;
      was = `${v.act}${v.from}`;
      const p = sillyAt(v, sim.state.tick);
      out.push(
        `${sim.state.tick} ${v.act} ${p.x.toFixed(3)} ${p.z.toFixed(3)} ${p.a.toFixed(6)} ${checksum(sim)}`,
      );
      each?.(sim, v.act);
      // (From a save, on the way.)
      if (v.act !== 'go' && v.act !== 'walk') continue;
      if (saved) continue;
      saved = true;
      sim = copy(sim);
    }
    checkInvariants(sim);
    out.push(`${kind} ${sillyVisitors(sim)} ${sim.state.silly!.marks.length} ${sim.hash()}`);
    sim.advance(2 * TICKS_PER_MONTH);
    checkInvariants(sim);
    out.push(sim.hash());
  };
  const mid = cityCentre(start);
  visit('ufo', mid);
  visit('ufo', mid, (sim, act) => {
    if (act === 'beam' && sim.state.silly!.dark === undefined) go(sim, { type: 'lightsOut', on: true });
  });
  visit('duck', mid);
  visit('duck', mid, (sim, act) => {
    if (act !== 'walk' || sim.state.silly!.bread) return;
    const v = sim.state.disasters[0]!.visit!;
    const p = sillyAt(v, sim.state.tick);
    for (const by of [40, 80, 120]) go(sim, { type: 'layBread', at: { x: p.x + by, z: p.z } });
  });
  out.push(String(SILLY.bread.most));
  return out;
}
