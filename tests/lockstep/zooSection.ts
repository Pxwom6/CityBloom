/**
 * The zoo across browsers (docs/plans/zoo.md): a small town with a gate, enclosures, a keeper's house and a snack
 * stall; another animal moves in, a star gets a name, both are undone and redone, a piece is refused where it can't
 * go; then a month of visitors, and a save that plays on to the same city.
 */
import { zooId } from '../../src/data/zoo';
import type { Command, CommandResult } from '../../src/sim/commands';
import { checkInvariants } from '../../src/sim/invariants';
import { Sim } from '../../src/sim/sim';
import { zooPieces } from '../../src/sim/systems/zoo';
import { TICKS_PER_MONTH } from '../../src/sim/time';
import { zooSpots } from '../../src/sim/world/zooPlan';
import { buildTown } from '../helpers';
import { placeGate } from '../zooTown';

export function runZooSection(note: (cmd: Command, r: CommandResult) => CommandResult): string[] {
  const sim = Sim.create({ seed: 'zoo-xb', preset: 'river' });
  sim.testMode = true;
  const go = (cmd: Command) => note(cmd, sim.dispatch(cmd));
  go({ type: 'cheat', cheat: 'unlockAll' });
  go({ type: 'cheat', cheat: 'addMoney', amount: 250_000 });
  buildTown(sim, { length: 420, streets: 2 });
  placeGate(sim, 60);
  const add = (def: string): number => {
    for (const at of zooSpots(zooPieces(sim.state), def)) {
      const cmd = { type: 'placeBuilding', def, ...at } as const;
      const r = sim.dispatch(cmd);
      if (!r.ok) continue;
      note(cmd, r);
      return r.created![0]!;
    }
    return -1;
  };
  const pens = (['penguin', 'kangaroo', 'turtle', 'flamingo'] as const).map((a) => add(zooId(a)));
  const houses = [add('zookeeper'), add('zoosnacks')];
  go({ type: 'zooPen', civic: pens[0]!, animal: 'capybara' });
  go({ type: 'zooPen', civic: pens[1]!, name: 'Pavlova' });
  const who = () =>
    zooPieces(sim.state)
      .map((c) => `${c.id}:${c.def}:${c.star ?? '-'}`)
      .join(' ');
  const out = [who(), `${pens} ${houses}`];
  go({ type: 'undo' });
  go({ type: 'undo' });
  out.push(who(), sim.hash());
  go({ type: 'redo' });
  go({ type: 'redo' });
  out.push(who());
  sim.advance(TICKS_PER_MONTH);
  checkInvariants(sim);
  const back = Sim.fromSave(JSON.parse(JSON.stringify(sim.save('Zoo', true))) as ReturnType<Sim['save']>);
  back.advance(TICKS_PER_MONTH);
  sim.advance(TICKS_PER_MONTH);
  out.push(`${back.hash()} ${sim.hash()}`, JSON.stringify(sim.state.zoo));
  return out;
}
