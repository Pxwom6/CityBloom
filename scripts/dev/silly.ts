/**
 * A silly disaster's whole visit to a saved city, act by act, without a screen (docs/plans/silly-disasters.md):
 *
 *   npx tsx scripts/dev/silly.ts <save.citybloom> ufo|duck [x,z] [--bread x,z …] [--dark]
 *
 * or, for how often they come by themselves: `npx tsx scripts/dev/silly.ts odds [years]`.
 */
import { readFileSync } from 'node:fs';
import { SILLY, SILLY_KINDS, type SillyKind } from '../../src/data/silly';
import { Rng } from '../../src/sim/rng';
import { decodeSave } from '../../src/sim/saveBytes';
import { Sim } from '../../src/sim/sim';
import { cityCentre } from '../../src/sim/systems/disasters';
import { sillyAt, sillyVisitors } from '../../src/sim/systems/silly';
import { TICKS_PER_MONTH } from '../../src/sim/time';

const args = process.argv.slice(2);
if (args[0] === 'odds') {
  // The same dice as `sillyHour`, for a hundred towns.
  const years = Number(args[1] ?? 30);
  const gaps: number[] = [];
  for (let town = 0; town < 100; town++) {
    let last = -Infinity;
    for (let m = SILLY.from; m < years * 12; m++) {
      if (m - last < SILLY.gap) continue;
      if (!SILLY_KINDS.some((k) => Rng.fromSeed(`town${town}:silly:${k}:${m}`).chance(1 / SILLY.every)))
        continue;
      if (last > 0) gaps.push(m - last);
      last = m;
    }
  }
  const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length;
  console.log(
    `${gaps.length} visits to 100 towns in ${years} years; ${(mean / 12).toFixed(1)} years from one to the next`,
  );
  process.exit();
}
const spot = (t: string) => {
  const [x, z] = t.split(',').map(Number);
  return { x: x!, z: z! };
};
const [file, kind] = args as [string, SillyKind];
const sim = Sim.fromSave(await decodeSave(new Uint8Array(readFileSync(file))));
const s = sim.state;
const at = /^[\d.]+,[\d.]+$/.test(args[2] ?? '') ? spot(args[2]!) : cityCentre(sim);
const treasury = s.treasury;
const r = sim.dispatch({ type: 'disaster', kind, at });
console.log(
  `${s.cityName}, ${s.totals.population} people, seed ${s.options.seed}: ${kind} at ${Math.round(at.x)},${Math.round(at.z)}`,
  r,
);
console.log('coming', s.silly?.coming);
if (args.includes('--dark')) console.log('dark', sim.dispatch({ type: 'lightsOut', on: true }));
args.forEach((a, i) => {
  if (a === '--bread')
    console.log('bread', args[i + 1], sim.dispatch({ type: 'layBread', at: spot(args[i + 1]!) }));
});
const t0 = s.tick;
let was = '';
/** The slowest tick, and the slowest a visit's own work has made one (ms, and when). */
let worst = 0;
let own = { ms: 0, at: '' };
let mine = 0;
sim.timer = (system, run) => {
  const b = performance.now();
  run();
  if (system === 'disasters') mine = performance.now() - b;
};
while (s.silly?.coming || s.disasters.length) {
  const b = performance.now();
  sim.step();
  worst = Math.max(worst, performance.now() - b);
  if (mine > own.ms) own = { ms: mine, at: `${s.tick - t0} (${was})` };
  for (const e of sim.events.splice(0))
    if (['disasterOver', 'squashed', 'beamed', 'sillyComing', 'civicDamaged'].includes(e.kind))
      console.log(`  ${s.tick - t0}: ${e.kind} ${e.id}`, e.info ?? '');
  const d = s.disasters.find((x) => x.visit);
  if (!d) continue;
  const v = d.visit!;
  const key = `${v.act}:${v.from}`;
  if (key !== was) {
    const p = sillyAt(v, s.tick);
    const q = sillyAt(v, v.until);
    console.log(
      `${s.tick - t0} ${v.act} ${v.until - v.from} ticks, ${Math.round(p.x)},${Math.round(p.z)} to ${Math.round(q.x)},${Math.round(q.z)}`,
      v.now ? `${v.now.what}${v.now.down ? ' (down)' : ''}` : '',
    );
    was = key;
  }
}
const marks: Record<string, number> = {};
for (const m of s.silly!.marks) marks[m.k] = (marks[m.k] ?? 0) + 1;
console.log(
  `over in ${s.tick - t0} ticks (${Math.round((s.tick - t0) / 8)} s at 1x); roads shut ${s.roadDamage.size}; marks`,
  marks,
);
console.log(
  `visitors a day: ${sillyVisitors(sim)}; slowest tick ${worst.toFixed(1)} ms, the visit's own work at most ${own.ms.toFixed(1)} ms at ${own.at}; saved size ${JSON.stringify(s.silly).length} bytes`,
);
let tourism = 0;
for (let m = 0; m < 6; m++) {
  sim.advance(TICKS_PER_MONTH);
  const h = s.economy.history.at(-1)!;
  tourism += h.lines.tourism ?? 0;
  console.log(
    `month ${m + 1}: tourism ${h.lines.tourism ?? 0}, repairs ${h.lines.repairs ?? 0}, visitors ${sillyVisitors(sim)}, marks ${s.silly!.marks.length}`,
  );
}
console.log(`tourism in all ${tourism}; treasury ${treasury} → ${s.treasury}`);
