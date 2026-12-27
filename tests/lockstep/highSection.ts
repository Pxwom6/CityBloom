/**
 * A High Street across browsers (docs/plans/high-street.md): which street it would be and how full the way round it gets,
 * then closed, undone and closed again, a road behind it turned one way and back, a day of traffic going round, and a
 * save that plays on to the same town.
 */
import type { Command, CommandResult } from '../../src/sim/commands';
import { checkInvariants } from '../../src/sim/invariants';
import { Sim } from '../../src/sim/sim';
import { checksum } from '../../src/sim/sync';
import { stretchAt } from '../../src/sim/systems/highStreet';
import { TICKS_PER_HOUR } from '../../src/sim/time';
import { avenue, highTown, pieceAt } from '../highTown';

export function runHighSection(note: (cmd: Command, r: CommandResult) => CommandResult): string[] {
  const out: string[] = [];
  const sim = highTown('citybloom', 4);
  const go = (cmd: Command) => {
    const r = note(cmd, sim.dispatch(cmd));
    if (!r.ok) throw new Error(`${cmd.type}: ${r.reason}`);
    checkInvariants(sim);
  };
  const closed = () => {
    const h = sim.graph().high;
    return `${[...(h?.shut ?? [])].join()} ${h?.needed} ${JSON.stringify([...(h?.corner ?? [])])}`;
  };
  // (Its shops may be few yet: a street is a street.)
  for (const id of avenue(sim)) out.push(`stretch ${JSON.stringify(stretchAt(sim, id))}`);
  const seg = avenue(sim).find((id) => ((stretchAt(sim, id) as { shops?: number }).shops ?? 0) >= 3)!;
  go({ type: 'highStreet', step: 1, seg });
  go({ type: 'highStreet', step: 2 });
  out.push(`closed ${closed()} ${checksum(sim)}`);
  go({ type: 'undo' });
  out.push(`undone ${closed()} ${checksum(sim)}`);
  go({ type: 'redo' });
  const behind = pieceAt(sim, 240, 230);
  go({ type: 'setOneWay', seg: behind, dir: 1 });
  out.push(`one way ${closed()}`);
  go({ type: 'setOneWay', seg: behind, dir: 0 });
  go({ type: 'highStreet', step: 3 });
  sim.advance(24 * TICKS_PER_HOUR);
  sim.finishMatching();
  out.push(`a day ${closed()} ${checksum(sim)}`);
  const back = Sim.fromSave(JSON.parse(JSON.stringify(sim.save())) as ReturnType<Sim['save']>);
  back.testMode = true;
  for (const s of [sim, back]) s.advance(24 * TICKS_PER_HOUR);
  out.push(`saved ${sim.hash()} ${back.hash()}`);
  return out;
}
