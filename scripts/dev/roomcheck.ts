/**
 * Checks rooms, and says what each is made of: `npx tsx scripts/dev/roomcheck.ts [R001 C011-2 …] [--dressed]`. With no
 * names, every room there is; `--dressed`, every design that has none of its own, as it is dressed for its trade. `--pieces` lists the
 * furniture with its settings.
 */
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gather } from '../../src/inside/gather';
import { FURNITURE } from '../../src/inside/pieces';
import { TRADES } from '../../src/inside/trades';
import { checkRoom } from '../lib/roomCheck';

if (process.argv.includes('--pieces')) {
  // What there is to furnish with: every piece, its zero, and its settings with what each may be.
  const shelves = new Map<string, string[]>();
  for (const p of FURNITURE.values()) {
    const set = Object.entries(p.params).map(([k, q]) => {
      if (q.kind === 'pick')
        return q.of.length > 30
          ? `${k}: ${q.of.includes('teddies') ? 'goods' : 'colour'} (${q.def})`
          : `${k}: ${q.of.map((v) => (v === q.def ? `**${v}**` : v)).join('/')}`;
      if (q.kind === 'yes') return `${k}: ${q.def ? 'yes' : 'no'}`;
      return `${k}: ${q.min}–${q.max} (${q.def})`;
    });
    const line = `- \`${p.id}\` ${p.name}, ${p.zero}. ${set.join('; ')}`;
    shelves.set(p.shelf, [...(shelves.get(p.shelf) ?? []), line]);
  }
  for (const [shelf, lines] of shelves) console.log(`\n**${shelf}**\n\n${lines.join('\n')}`);
  process.exit(0);
}

const DIR = 'src/models/recipes/inside';
const files: Record<string, unknown> = {};
for (const zone of readdirSync(DIR))
  for (const f of readdirSync(join(DIR, zone)))
    if (f.endsWith('.ts')) files[`${zone}/${f}`] = await import(pathToFileURL(join(DIR, zone, f)).href);
const rooms = gather(files);
const asked = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const homes = readdirSync('src/models/recipes').flatMap((f) =>
  /^R.*\d\.ts$/.test(f) ? [f.slice(0, -3)] : [],
);
const dressed = [...homes, ...Object.keys(TRADES)].filter((id) => !rooms.has(id));
const ids = asked.length ? asked : process.argv.includes('--dressed') ? dressed : [...rooms.keys()];
let bad = 0;
for (const id of ids) {
  const r = checkRoom(id, rooms.get(id) ?? null);
  bad += r.problems.length ? 1 : 0;
  console.log(
    `${r.problems.length ? 'NO' : 'ok'}  ${id}: ${r.tris} triangles, ${Math.round(r.open * 100)} % open floor, ${r.places} places; ${r.toys.join(', ')}`,
  );
  for (const p of r.problems) console.log(`      ${p}`);
}
console.log(`${ids.length} rooms, ${bad} with something wrong`);
process.exitCode = bad ? 1 : 0;
