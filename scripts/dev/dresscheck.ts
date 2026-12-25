// Dev (dressing up): what tests/dress.test.ts tries, over any designs, with its faults added up by kind.
// Usage: npx tsx scripts/dev/dresscheck.ts [ids…] [--sets winter,fete] [--list "bulb is"] [--many 12] [--cost]
//   --cost  the faces each design wears instead, close up / from afar / on the skyline, beside its own
import { loadRecipes } from '../kit/recipes';
import { alone, tried } from '../lib/dressCheck';
import { ZONED_DEFS } from '../../src/data/buildings';
import { DRESSES, type DressId } from '../../src/data/dress';
import { makeDesign } from '../../src/models/kit/design';
import { targetOf } from '../../src/models/spec';
import { useOf } from '../../src/render/assets/handmade';
import { RECORD } from '../../src/render/dress/afar';
import { trimmed } from '../../src/render/dress/sets';

const argv = process.argv.slice(2);
const flag = (name: string, d: string) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1]! : d;
};
const ids = argv.filter((a) => /^[RCI]\d{3}(-\d)?$/.test(a));
const sets = flag('sets', DRESSES.map((d) => d.id).join(',')).split(',') as DressId[];

async function main() {
  const zoned = (await loadRecipes(ids)).filter((r) => ZONED_DEFS.has(r.id.slice(0, 4)));
  const kinds = new Map<string, number>();
  const lines: string[] = [];
  let things = 0;
  /** By set: faces close up, records from afar, the building's own faces, and the most of either on one. */
  const cost = new Map(sets.map((s) => [s, [0, 0, 0, 0, 0]]));
  zoned.forEach((r, n) => {
    const { kind, def, design } = targetOf(r.id)!;
    const m = makeDesign(r, { kind, def, design });
    for (const set of sets) {
      if (argv.includes('--cost')) {
        const c = cost.get(set)!;
        for (let look = 0; look < 6; look++) {
          const { near, afar } = trimmed(m, alone(false), useOf(def), set, look);
          const t = [near.triangles, afar.length / RECORD];
          t.forEach((v, i) => {
            c[i]! += v / 6;
            c[3 + i] = Math.max(c[3 + i]!, v);
          });
          if (look === 0 && ids.length) console.log(r.id, set, t.join(' / '), 'of', m.counts.near);
        }
        c[2]! += m.counts.near;
        continue;
      }
      const { faults, things: many } = tried(m, set, n % 7, n % 2 === 1);
      things += many;
      for (const f of faults) {
        const k = `${f.what} ${f.why.replace(/ [\d.]+ m/, '')}`;
        kinds.set(k, (kinds.get(k) ?? 0) + 1);
        lines.push(
          `${r.id} ${set}: ${f.what} ${f.why} at ${f.at.map((v, i) => (i === 0 && n % 2 === 1 ? -v : v).toFixed(2)).join(', ')}`,
        );
      }
    }
  });
  for (const [set, c] of argv.includes('--cost') ? cost : [])
    console.log(
      set.padEnd(9),
      `${(c[0]! / zoned.length).toFixed(0)} faces close up (${((100 * c[0]!) / c[2]!).toFixed(1)} %, at most ${c[3]}),`,
      `${(c[1]! / zoned.length).toFixed(1)} records from afar (at most ${c[4]})`,
    );
  if (things) console.log(`${things} things on ${zoned.length} designs, ${lines.length} at fault`);
  for (const [k, n] of [...kinds].sort((a, b) => b[1] - a[1])) console.log(String(n).padStart(6), k);
  const want = flag('list', '');
  const some = lines.filter((l) => l.includes(want));
  const many = Number(flag('many', '12'));
  if (want || ids.length)
    for (let i = 0; i < Math.min(many, some.length); i++)
      console.log(some[Math.floor((i * some.length) / Math.min(many, some.length))]);
}
void main();
