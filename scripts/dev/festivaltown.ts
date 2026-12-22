/**
 * City Life: the 20,000 town with room to celebrate in: a city park, a plaza and a finished stadium, saved
 * at noon for the pictures (`festivalshot.mjs`), and where each stands.
 *   npx tsx scripts/dev/festivaltown.ts out.citybloom [save=Saves/Town20k.citybloom] [--months n]
 * `--months`: played on that long with some of the year chosen and the team backed, for the panel's pictures.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { CIVIC } from '../../src/data/civic';
import { decodeSave, encodeSave } from '../../src/client/saves';
import { Sim } from '../../src/sim/sim';
import { roadsidePose } from '../../src/sim/world/civic';
import { TICKS_PER_MONTH, hourOfDay } from '../../src/sim/time';

const argv = process.argv.slice(2);
const months = argv.includes('--months') ? Number(argv.splice(argv.indexOf('--months'), 2)[1]) : 0;
const [out, from = 'Saves/Town20k.citybloom'] = argv;
if (!out) throw new Error('usage: npx tsx scripts/dev/festivaltown.ts out.citybloom [save]');
const sim = Sim.fromSave(decodeSave(readFileSync(from)));
sim.testMode = true;
sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 9_000_000 });
let cx = 0;
let cz = 0;
let n = 0;
for (const b of sim.state.buildings.values()) {
  cx += b.x;
  cz += b.z;
  n++;
}
cx /= n;
cz /= n;

/** Put one down beside the nearest road to the middle of town that will take it, a street before an avenue. */
function place(def: string, roads: readonly string[]): number | null {
  const d = CIVIC.get(def)!;
  const segs = [...sim.state.net.segments.values()]
    .filter((s) => roads.includes(s.type) && sim.isSegmentConnected(s.id))
    .map((s) => {
      const p = sim.net.curve(s.id).pointAt(sim.net.curve(s.id).length / 2);
      return { id: s.id, d: Math.hypot(p.x - cx, p.z - cz) };
    })
    .sort((a, b) => a.d - b.d);
  for (const { id } of segs) {
    const len = sim.net.curve(id).length;
    for (let s = d.w / 2 + 6; s < len - d.w / 2 - 6; s += 8)
      for (const side of [1, -1] as const) {
        const pose = roadsidePose(sim.net, id, s, side, d.d);
        let r = sim.dispatch({ type: 'placeBuilding', def, ...pose });
        if (!r.ok && /in the way/i.test(r.reason ?? '')) {
          // Clear what stands there: it is a town for pictures.
          for (const b of [...sim.state.buildings.values()])
            if (Math.hypot(b.x - pose.x, b.z - pose.z) < Math.hypot(d.w, d.d) / 2 + 14)
              sim.dispatch({ type: 'bulldoze', target: { kind: 'building', id: b.id } });
          r = sim.dispatch({ type: 'placeBuilding', def, ...pose });
        }
        if (r.ok) return r.created![0]!;
      }
  }
  return null;
}

const list = [...sim.state.civics.values()].filter((c) => CIVIC.get(c.def)!.category === 'parks');
for (const c of list) console.log(`already: ${c.def} ${c.id} at ${c.x.toFixed(0)},${c.z.toFixed(0)}`);
for (const [def, roads] of [
  ['park_large', ['street']],
  ['plaza', ['street']],
  ['park_small', ['street']],
  ['stadium', ['avenue', 'boulevard', 'street']],
] as const) {
  const id = place(def, roads);
  const c = id !== null ? sim.state.civics.get(id)! : null;
  if (c?.build) sim.dispatch({ type: 'cheat', cheat: 'finishStages', civic: c.id });
  console.log(c ? `${def} ${c.id} at ${c.x.toFixed(0)},${c.z.toFixed(0)}` : `${def}: no room`);
}
if (months) {
  sim.state.options.cityName = 'Ashford';
  sim.dispatch({ type: 'setFestival', festival: 'harvest', size: 'big' });
  sim.dispatch({ type: 'setFestival', festival: 'lights', size: 'small' });
  sim.dispatch({ type: 'setFestival', festival: 'newyear', size: 'big' });
  sim.dispatch({ type: 'setClub', size: 'big' });
  sim.advance(months * TICKS_PER_MONTH);
}
while (Math.abs(hourOfDay(sim.tick) - 12) > 0.02) sim.step();
writeFileSync(out, encodeSave(sim.save(new Date(0).toISOString())));
console.log(`${out}: ${sim.state.totals.population} residents, middle ${cx.toFixed(0)},${cz.toFixed(0)}`);
