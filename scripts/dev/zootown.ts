/**
 * A town with a zoo, for pictures and measurements (docs/plans/zoo.md).
 *
 *   npx tsx scripts/dev/zootown.ts out.citybloom [--in city.citybloom|city.gz] [--animals lion,panda] [--pens 12]
 *     [--keepers n] [--stalls n] [--none] [--seed s]
 * Without --in a street of homes and shops is grown beside it first. --pens above twelve starts the list again.
 * --none leaves the zoo out: the same city, to measure against.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync, strFromU8, strToU8 } from 'fflate';
import { decodeSave, encodeSave } from '../../src/client/saves';
import { ANIMALS, type AnimalId } from '../../src/data/zoo';
import { Sim } from '../../src/sim/sim';
import { TICKS_PER_MONTH } from '../../src/sim/time';
import { buildTown } from '../../tests/helpers';
import { layZoo, zooTurn } from '../../tests/zooTown';
import { zooSite } from '../lib/zooSite';

const argv = process.argv.slice(2);
const flag = (name: string): string | undefined => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : undefined;
};
const out = argv[0]!;
const from = flag('in');
let sim: Sim;
if (from) {
  const bytes = readFileSync(from);
  sim = Sim.fromSave(from.endsWith('.gz') ? JSON.parse(strFromU8(gunzipSync(bytes))) : decodeSave(bytes));
} else {
  sim = Sim.create({ seed: flag('seed') ?? 'zoo', disasters: false, cityName: 'Wattle Bay' });
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 1_000_000 });
  buildTown(sim);
  sim.advance(8 * TICKS_PER_MONTH);
}
sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 5_000_000 });
const n = Number(flag('pens') ?? 12);
const named = flag('animals')?.split(',') as AnimalId[] | undefined;
const animals = named ?? Array.from({ length: n }, (_, i) => ANIMALS[i % ANIMALS.length]!);
if (!argv.includes('--none')) {
  const deep = 32 * Math.ceil(animals.length / 4) + 16;
  const gate = zooSite(sim, 132, deep) ?? zooSite(sim, 100, deep) ?? zooSite(sim, 100, 96);
  if (!gate) throw new Error('no room for a zoo here');
  const o = { gate, ...(flag('keepers') ? { keepers: Number(flag('keepers')) } : {}) };
  const zoo = layZoo(sim, animals, { ...o, ...(flag('stalls') ? { stalls: Number(flag('stalls')) } : {}) });
  const g = sim.state.civics.get(zoo.gate)!;
  console.log(`gate at ${g.x.toFixed(0)}, ${g.z.toFixed(0)}; ${animals.length} enclosures`);
}
zooTurn(sim, 2);
console.log(sim.state.zoo ?? 'no zoo', `${sim.stats().population} residents`);
const save = sim.save();
writeFileSync(out, out.endsWith('.gz') ? gzipSync(strToU8(JSON.stringify(save))) : encodeSave(save));
