/**
 * Dev: what the residents with names cost a page (City Life, feature 1): six followed in a saved city, the
 * time of a frame of the game's, of looking for them in the street, of a home's faces and of a question to
 * the sim. Usage: npx tsx scripts/dev/peoplecost.ts <save or city.gz> [hours]
 */
import { readFileSync } from 'node:fs';
import { decodeSave } from '../../src/sim/saveBytes';
import type { FrameDiff } from '../../src/sim/protocol';
import { Sim } from '../../src/sim/sim';
import { PeoplePage } from '../../tests/peoplePage';

const [file, hours = '48'] = process.argv.slice(2);
if (!file) throw new Error('usage: npx tsx scripts/dev/peoplecost.ts <save> [hours]');
const sim = Sim.fromSave(decodeSave(new Uint8Array(readFileSync(file))));
sim.advance(60 * 12);
const page = new PeoplePage(sim);
const { people, world } = page;
console.log(
  `${world.stats.population} residents, ${world.buildings.size} buildings, ${world.trips.length} trips`,
);
const homes = page.homes(3);
const step = Math.floor(homes.length / 7);
for (let k = 0; !people.full; k++) await page.follow(homes[k * step]!);

const timed = (what: string, n: number, f: (k: number) => unknown) => {
  const each: number[] = [];
  for (let k = 0; k < n; k++) {
    const t = performance.now();
    f(k);
    each.push(performance.now() - t);
  }
  each.sort((a, b) => a - b);
  const avg = each.reduce((s, x) => s + x, 0) / n;
  console.log(
    `${what}: ${avg.toFixed(3)} ms on average, ${each[Math.floor(n * 0.99)]!.toFixed(3)} at the 99th, ${each[n - 1]!.toFixed(3)} at worst`,
  );
};
const diffs: FrameDiff[] = [];
for (let h = 0; h < Number(hours) * 4; h++) {
  sim.advance(15);
  const d = structuredClone(sim.collectFrame());
  world.applyFrame(d);
  diffs.push(d);
}
timed('a frame', diffs.length, (k) => people.frame(diffs[k]!));
await new Promise((r) => setTimeout(r, 50));
timed('a month’s first frame', 24, (k) => people.frame({ ...diffs[0]!, tick: sim.tick + (k + 1) * 1440 }));
// A street full of them: 240 walkers and 1,500 cars on the trips there are.
const out = (n: number) =>
  Array.from({ length: n }, (_, id) => ({ id, trip: world.trips[id % world.trips.length]! }));
Object.assign(page.game.renderer.pedestrians, { walkers: out(240) });
Object.assign(page.game.renderer.traffic, { cars: out(1500) });
timed('looking for them in the street', 200, () => people.sightings());
const facts = await page.facts(homes.at(-1)!);
timed('a home’s five faces, jobs and thoughts', 200, () => {
  const copy = { ...facts };
  for (const p of people.residents(copy, 0, 5)) people.mind(p, copy);
});
timed('the `home` query', 500, (k) => sim.query({ type: 'home', id: homes[k % homes.length]! }));
const add = {};
people.save(add);
console.log(`in the save: ${JSON.stringify(add).length} bytes`);
