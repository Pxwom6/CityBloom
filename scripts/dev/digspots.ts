/**
 * Where the flag of something under the hill stands in saved cities, and how long the city thinks about it
 * (docs/plans/the-dig.md):
 *
 *   npx tsx scripts/dev/digspots.ts <save.citybloom | city.gz …> [--zoned]   (--zoned: every lot there is, zoned)
 */
import { readFileSync } from 'node:fs';
import { decodeSave } from '../../src/client/saves';
import { DIG } from '../../src/data/dig';
import { digForbids, digSpot } from '../../src/sim/systems/dig';
import { Sim } from '../../src/sim/sim';

const zoned = process.argv.includes('--zoned');
for (const file of process.argv.slice(2).filter((a) => !a.startsWith('--'))) {
  const sim = Sim.fromSave(await decodeSave(new Uint8Array(readFileSync(file))));
  const { state } = sim;
  state.progress.peak = Math.max(state.progress.peak, DIG.from);
  if (zoned)
    for (const b of state.net.blocks.values())
      for (let i = 0; i < b.zone.length; i++) if (b.valid[i] && !b.zone[i]) b.zone[i] = 1;
  const t = performance.now();
  const at = digSpot(sim);
  const ms = performance.now() - t;
  const again = performance.now();
  digSpot(sim);
  let [n, x, z] = [0, 0, 0];
  for (const b of state.buildings.values()) [n, x, z] = [n + 1, x + b.x, z + b.z];
  const away = at ? Math.round(Math.hypot(at.x - x / n, at.z - z / n)) : 0;
  const where = at
    ? `${at.on ?? 'free land'}, ${away} m from the middle, $${at.cost}`
    : `none (${digForbids(sim) ?? 'no room'})`;
  console.log(
    `${file.split('/').pop()}: ${n} buildings, ${state.net.segments.size} streets: ${where}; ` +
      `${ms.toFixed(0)} ms, again ${(performance.now() - again).toFixed(0)} ms`,
  );
}
