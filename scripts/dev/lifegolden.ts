// Dev (City Life): what a save plays on to in two months, part by part, for tests/legacy/v34.test.ts.
// The golden is what the code *before* City Life made of it, so it is only ever taken there: on the polish
// update's last commit, in a checkout of that commit with this file copied in. Never on City Life's own.
// Usage: npx tsx scripts/dev/lifegolden.ts <save.citybloom> <out.json>
import { readFileSync, writeFileSync } from 'node:fs';
import { decodeSave } from '../../src/client/saves';
import { SAVE_VERSION } from '../../src/sim/save';
import { Sim } from '../../src/sim/sim';
import { partHashes } from '../../src/sim/sync';
import { TICKS_PER_MONTH } from '../../src/sim/time';

const [save, out] = process.argv.slice(2);
if (!save || !out) throw new Error('Usage: npx tsx scripts/dev/lifegolden.ts <save.citybloom> <out.json>');
if ((SAVE_VERSION as number) !== 34)
  throw new Error(`Save v${SAVE_VERSION}: take this golden on the code before City Life`);
const sim = Sim.fromSave(decodeSave(new Uint8Array(readFileSync(save))));
sim.advance(2 * TICKS_PER_MONTH);
const parts = partHashes(sim);
delete parts.version;
writeFileSync(out, `${JSON.stringify(parts, null, 2)}\n`);
console.log(
  `${save}: ${sim.state.totals.population} residents two months on, ${Object.keys(parts).length} parts`,
);
