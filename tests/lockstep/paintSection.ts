/**
 * Paints across browsers: a small town given a paint, a district another and one left as built, undone, redone and
 * taken off, a district removed and brought back, then a month played and a save loaded to the same city. Then the
 * colours themselves: which a set gives to made-up designs, all in whole numbers, summed up.
 */
import { PAINTS } from '../../src/data/paints';
import { paintCopy, type Canvas, type Tone, type Use } from '../../src/render/paints';
import type { Command, CommandResult } from '../../src/sim/commands';
import { checkInvariants } from '../../src/sim/invariants';
import { Sim } from '../../src/sim/sim';
import { TICKS_PER_MONTH } from '../../src/sim/time';
import { buildTown, connectPoint } from '../helpers';

/** One number for every colour the sets give: 6 designs of each use and tone, 5 looks, 3 copies. */
export function paintSums(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const { id } of PAINTS) {
    let h = 2166136261;
    const add = (n: number) => (h = Math.imul(h ^ n, 16777619) >>> 0);
    for (const use of ['homes', 'shops', 'offices', 'works'] as Use[])
      for (const wall of ['pale', 'sunny', 'brick', null] as (Tone | null)[])
        for (let d = 0; d < 6; d++) {
          const c: Canvas = {
            ...{ id: `${use}-${d}`, use, wall, wall_alt: 'pale', own: 0xa07850, glass: [0x46708f] },
            ...{ roof: true, awning: true, sign: true, door: true, trim: true },
          };
          for (let rank = 0; rank < 5; rank++)
            for (let copy = 0; copy < 3; copy++)
              for (const s of Object.values(paintCopy(id, c, rank, copy))) add(s.code);
        }
    out[id] = h.toString(16);
  }
  return out;
}

export function runPaintSection(note: (cmd: Command, r: CommandResult) => CommandResult): string[] {
  const sim = Sim.create({ seed: 'paint-xb', preset: 'river' });
  sim.testMode = true;
  const go = (cmd: Command) => note(cmd, sim.dispatch(cmd));
  go({ type: 'cheat', cheat: 'addMoney', amount: 100_000 });
  buildTown(sim, { length: 300, streets: 2 });
  const bare = sim.hash();
  const c = connectPoint(sim);
  const worn = () =>
    `${sim.state.paint ?? '-'} ${[...sim.state.districts.values()].map((d) => `${d.name}:${d.paint ?? '-'}`).join(' ')}`;
  const out: string[] = [];
  go({ type: 'setPaint', paint: 'seaside' });
  go({ type: 'undo' });
  // (Taken back, it leaves nothing behind.)
  out.push(`${sim.hash() === bare}`);
  go({ type: 'redo' });
  const ids = ['Harbour', 'Old End'].map((name, k) => {
    const r = go({ type: 'createDistrict', name });
    const district = r.ok ? r.created![0]! : 0;
    const points = [{ x: c.x + 60 + k * 120, z: c.z }];
    go({ type: 'paintDistrict', district, area: { kind: 'brush', points, radius: 60 } });
    return district;
  });
  go({ type: 'setPaint', paint: 'neon', district: ids[0]! });
  go({ type: 'setPaint', paint: 'built', district: ids[1]! });
  out.push(worn());
  go({ type: 'removeDistrict', district: ids[0]! });
  out.push(worn());
  go({ type: 'undo' });
  go({ type: 'setPaint', paint: null, district: ids[1]! });
  out.push(worn());
  sim.advance(TICKS_PER_MONTH);
  checkInvariants(sim);
  const back = Sim.fromSave(JSON.parse(JSON.stringify(sim.save('Paints', true))) as ReturnType<Sim['save']>);
  back.advance(TICKS_PER_MONTH);
  sim.advance(TICKS_PER_MONTH);
  out.push(`${back.hash()} ${sim.hash()}`, JSON.stringify(paintSums()));
  return out;
}
