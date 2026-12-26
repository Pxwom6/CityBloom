/**
 * What the biggest zoo costs a big city (docs/plans/zoo.md): the saved bench city as it is and with 24 enclosures,
 * a game day each, by turns: ticks, and the zoo's own hour.
 *
 *   npx tsx scripts/dev/zoobench.ts bench-results/city.gz [days=1] [rounds=2]
 */
import { readFileSync } from 'node:fs';
import { gunzipSync, strFromU8 } from 'fflate';
import { ANIMALS } from '../../src/data/zoo';
import { Sim } from '../../src/sim/sim';
import { TICKS_PER_MONTH } from '../../src/sim/time';
import { layZoo } from '../../tests/zooTown';
import { zooSite } from '../lib/zooSite';

const [file = 'bench-results/city.gz', days = '1', rounds = '2'] = process.argv.slice(2);
const save = JSON.parse(strFromU8(gunzipSync(readFileSync(file)))) as Parameters<typeof Sim.fromSave>[0];
const city = (zoo: boolean): Sim => {
  const sim = Sim.fromSave(structuredClone(save));
  if (!zoo) return sim;
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 5_000_000 });
  const gate = zooSite(sim, 164, 176) ?? zooSite(sim, 132, 176) ?? zooSite(sim, 100, 112);
  if (!gate) throw new Error('no room for it');
  layZoo(sim, [...ANIMALS, ...ANIMALS], { gate });
  return sim;
};
const without = city(false);
const withZoo = city(true);
for (let r = 0; r < Number(rounds); r++)
  for (const [name, sim] of [
    ['as it is', without],
    ['with a zoo of 24', withZoo],
  ] as const) {
    const own: number[] = [];
    sim.timer = (system, fn) => {
      const t = performance.now();
      fn();
      if (system === 'zoo') own.push(performance.now() - t);
    };
    const ticks: number[] = [];
    for (let k = 0; k < Number(days) * TICKS_PER_MONTH; k++) {
      const t = performance.now();
      sim.step();
      ticks.push(performance.now() - t);
    }
    ticks.sort((a, b) => a - b);
    own.sort((a, b) => a - b);
    const avg = ticks.reduce((a, b) => a + b, 0) / ticks.length;
    console.log(
      `${name}: ${sim.state.totals.population.toLocaleString('en-US')} residents, a tick ${avg.toFixed(3)} ms on average, p99 ${ticks[Math.floor(ticks.length * 0.99)]!.toFixed(2)}, worst ${ticks.at(-1)!.toFixed(1)}` +
        (own.length
          ? `; the zoo's hour ${own[own.length >> 1]!.toFixed(3)} ms, worst ${own.at(-1)!.toFixed(3)}`
          : ''),
    );
  }
console.log(withZoo.state.zoo);
