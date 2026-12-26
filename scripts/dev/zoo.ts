/**
 * What a zoo is worth (docs/plans/zoo.md): the same city left alone, with a zoo of each size, with parks for the
 * same money and with a stadium, a few months on. Money a month, visitors, moods, land.
 *
 *   npx tsx scripts/dev/zoo.ts <city.citybloom | city.gz> [months=6]
 */
import { readFileSync } from 'node:fs';
import { gunzipSync, strFromU8 } from 'fflate';
import { decodeSave } from '../../src/client/saves';
import { CIVIC } from '../../src/data/civic';
import { ANIMALS, type AnimalId } from '../../src/data/zoo';
import { Sim } from '../../src/sim/sim';
import { monthlyRates } from '../../src/sim/systems/economy';
import { roadsidePose } from '../../src/sim/world/civic';
import { TICKS_PER_MONTH } from '../../src/sim/time';
import { layZoo } from '../../tests/zooTown';
import { zooSite } from '../lib/zooSite';

const [file = 'Saves/Town20k.citybloom', months = '6'] = process.argv.slice(2);
const bytes = readFileSync(file);
const save = file.endsWith('.gz') ? JSON.parse(strFromU8(gunzipSync(bytes))) : decodeSave(bytes);

const cost = (def: string) => CIVIC.get(def)!.cost;
const priceOf = (animals: readonly AnimalId[], keepers: number, stalls: number) =>
  cost('zoogate') +
  animals.reduce((n, a) => n + cost(`zoo_${a}`), 0) +
  keepers * cost('zookeeper') +
  stalls * cost('zoosnacks');

/** Put up `n` of a building along the streets, one at a time where homes are thickest and it knocks nothing down. */
function spread(sim: Sim, def: string, n: number): number {
  const d = CIVIC.get(def)!;
  const spots: { pose: ReturnType<typeof roadsidePose>; homes: number }[] = [];
  for (const seg of [...sim.state.net.segments.values()].sort((a, b) => a.id - b.id)) {
    const len = sim.net.curve(seg.id).length;
    for (let s = d.w / 2; s <= len - d.w / 2; s += 24)
      for (const side of [1, -1] as const) {
        const pose = roadsidePose(sim.net, seg.id, s, side, d.d);
        const r = sim.preview({ type: 'placeBuilding', def, ...pose });
        if (!r.ok || r.info?.demolish) continue;
        let homes = 0;
        for (const id of sim.bldHash.queryPoint(pose.x, pose.z, 220))
          homes += sim.state.buildings.get(id)?.pop ?? 0;
        spots.push({ pose, homes });
      }
  }
  spots.sort((a, b) => b.homes - a.homes);
  let built = 0;
  for (const { pose } of spots) {
    if (built >= n) break;
    if (sim.dispatch({ type: 'placeBuilding', def, ...pose }).ok) built++;
  }
  return built;
}

interface Case {
  name: string;
  price: number;
  make: (sim: Sim) => string | void;
}
const zoo = (name: string, animals: readonly AnimalId[], keepers: number, stalls: number): Case => ({
  name,
  price: priceOf(animals, keepers, stalls),
  make: (sim) => {
    const pens = Math.ceil(animals.length / 3);
    const at = zooSite(sim, 100, 32 * pens + 16) ?? zooSite(sim, 96, 32 * pens);
    if (!at) return 'no room';
    const before = sim.state.buildings.size;
    layZoo(sim, animals, { keepers, stalls, gate: at });
    return `${before - sim.state.buildings.size} knocked down`;
  },
});
const first3: AnimalId[] = ['penguin', 'kangaroo', 'flamingo'];
const cases: Case[] = [
  { name: 'left alone', price: 0, make: () => {} },
  zoo('zoo, 3 kinds', first3, 1, 1),
  zoo('zoo, 6 kinds', [...first3, 'lion', 'monkey', 'giraffe'], 1, 2),
  zoo('zoo, 12 kinds', ANIMALS, 3, 3),
  zoo('zoo, 6 kinds, no keeper or snacks', [...first3, 'lion', 'monkey', 'giraffe'], 0, 0),
  {
    name: 'large parks, as many as 12 kinds cost',
    price: 0,
    make: (sim) =>
      `${spread(sim, 'park_large', Math.round(priceOf(ANIMALS, 3, 3) / cost('park_large')))} parks`,
  },
  {
    name: 'stadium (finished)',
    price: CIVIC.get('stadium')!.project!.stages.reduce((a, s) => a + s.cost, 0),
    make: (sim) => {
      const n = spread(sim, 'stadium', 1);
      for (const c of sim.state.civics.values())
        if (c.def === 'stadium') sim.dispatch({ type: 'cheat', cheat: 'finishStages', civic: c.id });
      return n ? undefined : 'no room';
    },
  },
];

const sumOf = (r: Record<string, number>, test: (k: string) => boolean) =>
  Object.entries(r).reduce((n, [k, v]) => n + (test(k) ? v : 0), 0);
const rows: Record<string, string | number>[] = [];
let base: { net: number; mood: number; visitors: number; pop: number } | null = null;
for (const c of cases) {
  const sim = Sim.fromSave(structuredClone(save));
  sim.testMode = true;
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 5_000_000 });
  sim.dispatch({ type: 'setWeather', seasons: false, intensity: 0 });
  let note = '';
  try {
    note = c.make(sim) ?? '';
  } catch (e) {
    note = String((e as Error).message);
  }
  for (let i = 0; i < Number(months) * TICKS_PER_MONTH; i++) sim.step();
  const st = sim.stats();
  const r = monthlyRates(sim);
  const net = sumOf(r, () => true);
  let [mood, people] = [0, 0];
  for (const b of sim.state.buildings.values())
    if (b.pop > 0 && b.zone === 1) {
      mood += b.happiness * b.pop;
      people += b.pop;
    }
  mood = people ? (mood / people) * 100 : 0;
  base ??= { net, mood, visitors: st.visitors, pop: st.population };
  rows.push({
    what: c.name,
    price: c.price,
    residents: st.population,
    'net/month': Math.round(net),
    'change/month': Math.round(net - base.net),
    tickets: Math.round(r.zoo ?? 0),
    'visitors/day': st.visitors,
    'zoo guests': st.zoo?.guests ?? 0,
    mood: +(mood - base.mood).toFixed(2),
    'pays back (years)': net - base.net > 0 && c.price ? +(c.price / (net - base.net) / 12).toFixed(1) : '',
    note,
  });
  console.error(c.name, note);
}
console.log(file, `after ${months} months; mood ${base!.mood.toFixed(1)} of 100 left alone`);
console.table(rows);
