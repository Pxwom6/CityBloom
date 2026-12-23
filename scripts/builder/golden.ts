/**
 * Adds what is new in the kit (pieces, colours) to what players' buildings are held to. What is there already is
 * never changed: if the kit makes something else of it now, that is said, and it is the kit that has to give way
 * (src/models/kit/piece.ts, "What may and may not change").
 *
 *   npx tsx scripts/builder/golden.ts             add what is new
 *   npx tsx scripts/builder/golden.ts --unshipped write all of it again: only while no player has the builder yet
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { GOLDEN_FILE, goldensNow, hashOf, type Goldens } from './goldens';

const now = goldensNow();
const all = process.argv.includes('--unshipped') || !existsSync(GOLDEN_FILE);
const had: Goldens = all
  ? { colours: {}, pieces: {}, built: {} }
  : (JSON.parse(readFileSync(GOLDEN_FILE, 'utf8')) as Goldens);

let changed = 0;
for (const kind of ['pieces', 'built'] as const)
  for (const [id, g] of Object.entries(had[kind]))
    if (hashOf(g.text) !== g.hash) {
      console.error(`${id} is no longer what it was`);
      changed++;
    }
let added = 0;
for (const kind of ['colours', 'pieces', 'built'] as const)
  for (const [id, g] of Object.entries(now[kind]))
    if (!(id in had[kind])) {
      (had[kind] as Record<string, unknown>)[id] = g;
      added++;
    }
writeFileSync(GOLDEN_FILE, `${JSON.stringify(had, null, 1)}\n`);
console.log(`${added} added, ${changed} changed`);
process.exit(changed ? 1 : 0);
