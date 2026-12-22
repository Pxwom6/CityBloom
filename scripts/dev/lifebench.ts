/**
 * What City Life costs a city with all of it in it (docs/plans/city-life-parts.md, "Budgets"): a saved city as
 * it is, and with a stadium and its team, every festival held big, ferries, a marina, a fishing pier, its sand
 * all beach and a bus line (`tests/lifeTown.ts`), a year each: ticks, the frames a page is sent, and the
 * systems that do the work.
 *
 *   npx tsx scripts/dev/lifebench.ts [bench-results/city.gz] [months=12] [--save out.citybloom]
 */
import { writeFileSync } from 'node:fs';
import { encodeSave } from '../../src/client/saves';
import type { Sim } from '../../src/sim/sim';
import { TICKS_PER_MONTH } from '../../src/sim/time';
import { lifeTown, openSave } from '../../tests/lifeTown';
import { scatterPiers } from './ferries';

const args = process.argv.slice(2);
const at = args.indexOf('--save');
const out = at >= 0 ? args.splice(at, 2)[1]! : null;
const [file = 'bench-results/city.gz', months = '12'] = args;

const SYSTEMS = ['festivals', 'water', 'landValue', 'happiness', 'matcher', 'economy', 'month', 'progress'];

function play(name: string, sim: Sim): void {
  // (The first hours of any of them are the engine warming up.)
  sim.advance(TICKS_PER_MONTH);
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
  let bytes = 0;
  for (let k = 0; k < Number(months) * TICKS_PER_MONTH; k++) {
    const t = performance.now();
    sim.step();
    ticks.push(performance.now() - t);
    if (k % 97 === 0) bytes = Math.max(bytes, JSON.stringify(sim.stats().festivals).length);
  }
  sim.timer = null;
  const sorted = [...ticks].sort((a, b) => a - b);
  const avg = ticks.reduce((a, b) => a + b, 0) / ticks.length;
  console.log(
    `${name}: ${sim.state.totals.population.toLocaleString('en-US')} residents, a tick ${avg.toFixed(3)} ms on average, p99 ${sorted[Math.floor(sorted.length * 0.99)]!.toFixed(2)}, worst ${sorted[sorted.length - 1]!.toFixed(2)}; festivals in a frame's figures: at most ${bytes} bytes`,
  );
  for (const s of SYSTEMS) {
    const b = by.get(s);
    if (b)
      console.log(
        `  ${s.padEnd(10)} ${(b.all / b.n).toFixed(3)} ms, worst ${b.worst.toFixed(2)} (${b.n} times)`,
      );
  }
}

play('as it is', openSave(file));
const { sim, stadium, piers, shore, beach } = lifeTown(file);
if (piers.length < 2) {
  scatterPiers(sim, 8, 'bench');
  sim.transitChanged();
}
console.log(
  `with a stadium (${stadium ? 'yes' : 'no room'}), ${sim
    .lines()
    .map((l) => `${l.mode} ${l.stops.length}`)
    .join(', ')}, ${shore.length} on the shore, ${beach} cells of beach`,
);
play('with it all', sim);
const season = sim.state.festivals?.season;
console.log(
  `held ${Object.keys(sim.state.festivals!.last).join(', ')}; ${season ? `${season.results.length} matches` : 'no season'}; visitors ${Math.round(sim.state.tourism.visitors)}`,
);
if (out) writeFileSync(out, encodeSave(sim.save()));
