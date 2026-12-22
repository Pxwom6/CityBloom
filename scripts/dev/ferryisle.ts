// Dev: an island reached only by ferry (City Life): a first town by the highway, a pier on each side, streets,
// homes, shops, power and water over there, and what becomes of it month by month: who lives there, where they
// work, what the boats carry and what room is left.
// Usage: npx tsx scripts/dev/ferryisle.ts [seed=isle1] [months=24] [--deep m] [--save out.citybloom] [--log]
//   --deep: how far inland from the pier its streets go (m)
import { writeFileSync } from 'node:fs';
import { gzipSync, strToU8 } from 'fflate';
import { ferryTown } from '../../tests/ferryTown';
import { Sim } from '../../src/sim/sim';
import { advise } from '../../src/sim/systems/advisors';
import { TICKS_PER_MONTH } from '../../src/sim/time';

const args = process.argv.slice(2);
const opt = (n: string, d: string) => (args.includes(`--${n}`) ? args[args.indexOf(`--${n}`) + 1]! : d);
const plain = args.filter((a, i) => !a.startsWith('--') && !['--save', '--deep'].includes(args[i - 1] ?? ''));
const seed = plain[0] ?? 'isle1';
const months = Number(plain[1] ?? 24);
const sim = Sim.create({ seed, preset: 'islands', disasters: false });
const town = ferryTown(sim, { deep: Number(opt('deep', '400')) });
console.log(
  `${seed}: piers ${town.piers.join(', ')}, ${Math.round(town.over)} m of water, ${town.isle.length} roads over there, boats to it: ${JSON.stringify(sim.boatsTo(town.isle[0]!))}`,
);
for (let m = 1; m <= months; m++) {
  sim.advance(TICKS_PER_MONTH);
  const f = town.figures();
  const [line] = sim.transitData().lines.filter((l) => l.mode === 'ferry');
  const c = line?.crossing;
  console.log(
    `m${m}: city ${sim.state.totals.population}; isle ${f.pop} living, ${f.employed}/${f.workers} at work, ${f.jobs}/${f.cap} jobs, mood ${f.mood.toFixed(2)}, commute ${Math.round(f.commute / 60)} min, shops ${f.shop.toFixed(2)}, ${f.empty} empty; riders ${line?.riders ?? 0} (${line?.buses ?? 0} boats, every ${Math.round(line?.headway ?? 0)} s), over ${c?.people}/${c?.room.people} people ${c?.vans}/${c?.room.vans} vans ${JSON.stringify(sim.boatsTo(town.isle[0]!))}`,
  );
  if (args.includes('--log'))
    for (const a of advise(sim)) if (a.severity > 1) console.log(`    ${a.severity} ${a.title}: ${a.text}`);
}
if (args.includes('--save')) writeFileSync(opt('save', ''), gzipSync(strToU8(JSON.stringify(sim.save()))));
