/**
 * What life on the water costs a big city (City Life, feature 4): the saved bench city as it is, and with eight
 * ferry piers, two marinas and every sandy cell of its shore a beach, a month each: ticks, and its own systems.
 *
 *   npx tsx scripts/dev/waterbench.ts bench-results/city.gz [days=1] [--save out.citybloom]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync, strFromU8, strToU8 } from 'fflate';
import { GRID_CELL, GRID_RES } from '../../src/data/world';
import { Sim } from '../../src/sim/sim';
import { ferryWays } from '../../src/sim/systems/ferries';
import { beachCells, sandyCell } from '../../src/sim/systems/waterLeisure';
import { TICKS_PER_MONTH } from '../../src/sim/time';
import { scatterPiers } from './ferries';

const [file = 'bench-results/city.gz', days = '1'] = process.argv.slice(2);
const save = JSON.parse(strFromU8(gunzipSync(readFileSync(file)))) as Parameters<typeof Sim.fromSave>[0];

function play(name: string, sim: Sim): void {
  const by = new Map<string, { n: number; all: number; worst: number }>();
  sim.timer = (system, fn) => {
    const t = performance.now();
    fn();
    const ms = performance.now() - t;
    const b = by.get(system) ?? { n: 0, all: 0, worst: 0 };
    b.n++;
    b.all += ms;
    b.worst = Math.max(b.worst, ms);
    by.set(system, b);
  };
  const ticks: number[] = [];
  for (let k = 0; k < Number(days) * TICKS_PER_MONTH; k++) {
    const t = performance.now();
    sim.step();
    ticks.push(performance.now() - t);
  }
  const sorted = [...ticks].sort((a, b) => a - b);
  const avg = ticks.reduce((a, b) => a + b, 0) / ticks.length;
  console.log(
    `${name}: ${sim.state.totals.population.toLocaleString('en-US')} residents, a tick ${avg.toFixed(3)} ms on average, p99 ${sorted[Math.floor(sorted.length * 0.99)]!.toFixed(2)}, worst ${sorted[sorted.length - 1]!.toFixed(2)}`,
  );
  for (const s of ['water', 'landValue', 'happiness', 'matcher', 'economy']) {
    const b = by.get(s);
    if (b)
      console.log(
        `  ${s.padEnd(10)} ${(b.all / b.n).toFixed(3)} ms, worst ${b.worst.toFixed(2)} (${b.n} times)`,
      );
  }
}

const plain = Sim.fromSave(structuredClone(save));
play('as it is', plain);
const sim = Sim.fromSave(structuredClone(save));
sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 5_000_000 });
scatterPiers(sim, 8, 'bench');
for (const c of scatterPiers(sim, 2, 'marinas')) c.def = 'marina';
sim.transitChanged();
for (let k = 0; k < GRID_RES * GRID_RES; k++)
  if (sandyCell(sim, k))
    sim.dispatch({
      type: 'paintBeach',
      on: true,
      area: {
        kind: 'brush',
        points: [{ x: ((k % GRID_RES) + 0.5) * GRID_CELL, z: (Math.floor(k / GRID_RES) + 0.5) * GRID_CELL }],
        radius: 8,
      },
    });
const t0 = performance.now();
const ways = ferryWays(sim);
console.log(
  `${beachCells(sim.state.beach)} cells of beach, ${ways.map((w) => w.piers.length).join('+')} piers on ${ways.length} lines, found in ${(performance.now() - t0).toFixed(1)} ms`,
);
play('with it all', sim);
const out = process.argv.indexOf('--save');
if (out > 0) writeFileSync(process.argv[out + 1]!, gzipSync(strToU8(JSON.stringify(sim.save()))));
