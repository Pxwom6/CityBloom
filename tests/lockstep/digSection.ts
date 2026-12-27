/**
 * A dig across browsers (docs/plans/the-dig.md): where the flag stands in a small town on every kind of land, and one
 * of them dug: pieces brushed free by hand and by the diggers, a state undone, a save that plays on to the same city,
 * and the hall over it.
 */
import { DRAWN } from '../../src/data/dig';
import type { Command, CommandResult } from '../../src/sim/commands';
import { checkInvariants } from '../../src/sim/invariants';
import { Sim } from '../../src/sim/sim';
import { checksum } from '../../src/sim/sync';
import { digIn, digSpot, dugOut } from '../../src/sim/systems/dig';
import { TICKS_PER_HOUR } from '../../src/sim/time';
import { buildTown, connectPoint, road } from '../helpers';

export function runDigSection(note: (cmd: Command, r: CommandResult) => CommandResult): string[] {
  const out: string[] = [];
  const town = (preset: 'river' | 'coast' | 'lakes' | 'highlands') => {
    const sim = Sim.create({ seed: 'dig-xb', preset });
    sim.testMode = true;
    const go = (cmd: Command) => note(cmd, sim.dispatch(cmd));
    go({ type: 'cheat', cheat: 'unlockAll' });
    go({ type: 'cheat', cheat: 'addMoney', amount: 400_000 });
    buildTown(sim, { length: 520, streets: 3 });
    // (A lane nobody has asked for a plot beside.)
    const c = connectPoint(sim);
    road(sim, [
      { x: c.x + 60, z: c.z },
      { x: c.x + 60, z: c.z - 420 },
    ]);
    sim.advance(24 * TICKS_PER_HOUR);
    return { sim, go };
  };
  for (const preset of ['coast', 'lakes', 'highlands'] as const) {
    const { sim } = town(preset);
    out.push(`${preset} ${JSON.stringify(digSpot(sim))}`);
    // And where everything beside a road is wanted for something else.
    for (const b of sim.state.net.blocks.values())
      for (let i = 0; i < b.zone.length; i++) if (b.valid[i] && !b.zone[i]) b.zone[i] = 1;
    out.push(`${preset}, zoned ${JSON.stringify(digSpot(sim))}`);
  }
  const { sim, go } = town('river');
  const at = digSpot(sim);
  out.push(`river ${JSON.stringify(at)}`);
  if (!at) return out;
  const { cost: _, on: __, ...spot } = at;
  go({ type: 'placeBuilding', def: 'dig', ...spot });
  const pit = () => digIn(sim.state)!;
  const say = () => out.push(`${sim.state.tick} ${pit().def} ${JSON.stringify(pit().dig)} ${checksum(sim)}`);
  for (let state = 1; state < 5; state++) {
    sim.advance(5 * TICKS_PER_HOUR);
    go({ type: 'digBrush', civic: pit().id, piece: state });
    say();
    for (let h = 0; h < 40 && !dugOut(pit().dig!); h++) sim.advance(TICKS_PER_HOUR);
    go({ type: 'digOn', civic: pit().id });
    if (state === 2) {
      go({ type: 'undo' });
      say();
      go({ type: 'redo' });
    }
    say();
  }
  checkInvariants(sim);
  const back = Sim.fromSave(JSON.parse(JSON.stringify(sim.save('Dig', true))) as ReturnType<Sim['save']>);
  for (const s of [back, sim]) s.advance(30 * TICKS_PER_HOUR);
  say();
  const same = `${back.hash()} ${sim.hash()}`;
  // And each of the finds there can be, half way out.
  for (const find of DRAWN) {
    go({ type: 'cheat', cheat: 'dig', find, state: 2, free: 1 });
    say();
  }
  out.push(same);
  return out;
}
