// Dev: every zoned type, every lot it can stand on, and how many hand-made designs fit each lot
// (two or more: every look hand-made; one: it takes turns with the generator; none: generated).
// The lots are scripts/lib/zonedLots.ts.
// Usage: npx tsx scripts/dev/modelcoverage.ts [root of another checkout to compare] [--all]
import { HandmadeModels } from '../../src/render/assets/handmade';
import { ZONED_DEFS } from '../../src/data/buildings';
import { CELL } from '../../src/data/zones';
import { buildModels } from '../lib/modelPipeline';
import { reachable } from '../lib/zonedLots';
import type { BakedModel } from '../../src/models/baked';

const argv = process.argv.slice(2);
const other = argv.find((a) => !a.startsWith('--'));
const all = argv.includes('--all');

function designsByDef(root: string): Map<string, BakedModel[]> {
  const by = new Map<string, BakedModel[]>();
  for (const m of buildModels(root).models) {
    if (m.kind !== 'zoned') continue;
    by.set(m.def, [...(by.get(m.def) ?? []), m]);
  }
  return by;
}

const lots = reachable();
const now = designsByDef('.');
const before = other ? designsByDef(other) : null;

let pairs = 0;
const short = { now: [0, 0], before: [0, 0] }; // [no design, one design]
const rows: string[] = [];
for (const def of ZONED_DEFS.values()) {
  const reach = lots.get(`${def.zone}${def.density}${def.level}`)!;
  for (const [w, d] of reach) {
    pairs++;
    const W = w * CELL;
    const D = d * CELL;
    const fit = (by: Map<string, BakedModel[]>): BakedModel[] =>
      (by.get(def.id) ?? []).filter((m) => HandmadeModels.fits(m, W, D));
    const n = fit(now);
    const b = before ? fit(before) : null;
    if (n.length < 2) short.now[n.length]!++;
    if (b && b.length < 2) short.before[b.length]!++;
    const base = w === def.w && d === def.d ? ' (its own shape)' : '';
    if (all || n.length < 2 || (b && b.length < 2)) {
      rows.push(
        `  ${`${def.id}@${W}×${D}${base}`.padEnd(30)} ` +
          (b ? `${String(b.length).padStart(2)} → ` : '') +
          `${String(n.length).padStart(2)}  ${n.map((m) => m.id).join(' ')}`,
      );
    }
  }
}
console.log(`${ZONED_DEFS.size} zoned types, ${pairs} type-and-lot pairs they can stand on`);
if (before) {
  console.log(
    `before (${other}): ${short.before[0]} with no design, ${short.before[1]} with one (takes turns with the generator)`,
  );
}
console.log(`now: ${short.now[0]} with no design, ${short.now[1]} with one (takes turns with the generator)`);
console.log(all ? 'every pair:' : 'pairs with fewer than two designs (before or now):');
for (const r of rows) console.log(r);
