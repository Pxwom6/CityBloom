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
import { trims } from '../../src/render/dress/sets';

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
  const cost = new Map(sets.map((s) => [s, [0, 0, 0, 0, 0, 0, 0]]));
  zoned.forEach((r, n) => {
    const { kind, def, design } = targetOf(r.id)!;
    const m = makeDesign(r, { kind, def, design });
    for (const set of sets) {
      if (argv.includes('--cost')) {
        const c = cost.get(set)!;
        for (let look = 0; look < 6; look++) {
          const t = trims(m, alone(false), useOf(def), set, look).map((x) => x.triangles);
          t.forEach((v, i) => (c[i]! += v / 6));
          c[6] = Math.max(c[6]!, t[0]!);
          if (look === 0 && ids.length)
            console.log(r.id, set, t.join(' / '), 'of', m.counts.near, m.counts.far, m.counts.sky);
        }
        [m.counts.near, m.counts.far, m.counts.sky].forEach((v, i) => (c[i + 3 > 5 ? 5 : i + 3]! += v));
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
      `near ${(c[0]! / zoned.length).toFixed(0)} (${((100 * c[0]!) / c[3]!).toFixed(1)} %, at most ${c[6]})`,
      `far ${(c[1]! / zoned.length).toFixed(1)} (${((100 * c[1]!) / c[4]!).toFixed(1)} %)`,
      `sky ${(c[2]! / zoned.length).toFixed(1)} (${((100 * c[2]!) / c[5]!).toFixed(1)} %)`,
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
