/**
 * Dressing up across browsers: a small town dressed for a season, a district another way and one not at all, undone,
 * redone and taken down, a district removed and brought back, then a month played and a save loaded to the same city.
 * Then the year: which set each month and each festival brings.
 */
import { seasonDress } from '../../src/data/dress';
import { FESTIVALS } from '../../src/data/festivals';
import type { Command, CommandResult } from '../../src/sim/commands';
import { checkInvariants } from '../../src/sim/invariants';
import { Sim } from '../../src/sim/sim';
import { TICKS_PER_MONTH } from '../../src/sim/time';
import { buildTown, connectPoint } from '../helpers';

export function runDressSection(note: (cmd: Command, r: CommandResult) => CommandResult): string[] {
  const sim = Sim.create({ seed: 'dress-xb', preset: 'river' });
  sim.testMode = true;
  const go = (cmd: Command) => note(cmd, sim.dispatch(cmd));
  go({ type: 'cheat', cheat: 'addMoney', amount: 100_000 });
  buildTown(sim, { length: 300, streets: 2 });
  const bare = sim.hash();
  const c = connectPoint(sim);
  const worn = () =>
    [sim.state.dress ?? '-', ...[...sim.state.districts.values()].map((d) => `${d.name}:${d.dress ?? '-'}`)]
      .sort()
      .join(' ');
  const out: string[] = [];
  go({ type: 'setDress', dress: 'season' });
  // (“Step inside” switched off and on again on the way: undo takes the dress and not the switch.)
  go({ type: 'setWalk', on: false });
  go({ type: 'undo' });
  go({ type: 'setWalk', on: true });
  // (Taken back, it leaves nothing behind.)
  out.push(`${sim.hash() === bare}`);
  go({ type: 'redo' });
  const ids = ['Harbour', 'Station'].map((name, k) => {
    const r = go({ type: 'createDistrict', name });
    const district = r.ok ? r.created![0]! : 0;
    const points = [{ x: c.x + 60 + k * 120, z: c.z }];
    go({ type: 'paintDistrict', district, area: { kind: 'brush', points, radius: 60 } });
    return district;
  });
  go({ type: 'setDress', dress: 'winter', district: ids[0]! });
  go({ type: 'setDress', dress: 'none', district: ids[1]! });
  out.push(worn());
  go({ type: 'removeDistrict', district: ids[0]! });
  out.push(worn());
  go({ type: 'undo' });
  go({ type: 'setDress', dress: null, district: ids[1]! });
  out.push(worn());
  // (And off for good, into the save.)
  go({ type: 'setWalk', on: false });
  sim.advance(TICKS_PER_MONTH);
  checkInvariants(sim);
  const back = Sim.fromSave(JSON.parse(JSON.stringify(sim.save('Dressed', true))) as ReturnType<Sim['save']>);
  back.advance(TICKS_PER_MONTH);
  sim.advance(TICKS_PER_MONTH);
  out.push(`${back.hash()} ${sim.hash()}`);
  out.push(
    Array.from({ length: 12 }, (_, m) =>
      [seasonDress(m), ...FESTIVALS.map((f) => seasonDress(m, f.id))].join(),
    ).join(' '),
  );
  return out;
}
