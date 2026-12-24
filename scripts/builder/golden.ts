/**
 * Adds what is new in the kit (pieces, settings, colours) to what players' buildings are held to, and to the lists
 * their codes are written by. What is there already is
 * never changed: if the kit makes something else of it now, that is said, and it is the kit that has to give way
 * (src/models/kit/piece.ts, "What may and may not change").
 *
 *   npx tsx scripts/builder/golden.ts             add what is new
 *   npx tsx scripts/builder/golden.ts --unshipped write all of it again: only while no player has the builder yet
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { grown, LIST_MODULE, LISTS_FILE, moduleOf, moved, type CodeLists } from './codeLists';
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
// The lists a building's code is written by: they grow at their ends.
const was: CodeLists =
  all || !existsSync(LISTS_FILE)
    ? { colours: [], roles: [], pieces: [] }
    : (JSON.parse(readFileSync(LISTS_FILE, 'utf8')) as CodeLists);
const wrong = moved(was);
if (wrong.length) {
  console.error(`New settings and choices go after the last:\n  ${wrong.join('\n  ')}`);
  process.exit(1);
}
const lists = grown(was);
writeFileSync(LISTS_FILE, `${JSON.stringify(lists)}\n`);
writeFileSync(LIST_MODULE, moduleOf(lists));
execFileSync('npx', ['prettier', '--write', LIST_MODULE]);
console.log(`${added} added, ${changed} changed`);
process.exit(changed ? 1 : 0);
