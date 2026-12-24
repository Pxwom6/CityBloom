/**
 * Dev: what turns on every building, from its recipe: which piece, what drives it, how fast, how big and how much of a
 * turn shows (`shows`: how far the picture of it differs a part of a turn on, 0 for something round and plain).
 *
 *   npx tsx scripts/dev/turnlist.ts [ids …]
 */
import { loadRecipes } from '../kit/recipes';
import { loadWar, makeWarDesign, readWarSkylines, warRecipeIds } from '../kit/war';
import { makeDesign } from '../../src/models/kit/design';
import { targetOf } from '../../src/models/spec';
import type { BakedModel } from '../../src/models/baked';
import { shownTurns } from '../lib/turnShow';

const ids = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const war = new Set(warRecipeIds());
const f = (v: number, n = 1) => v.toFixed(n).padStart(6);
let models = 0;
const line = (m: BakedModel) => {
  if (!m.turns?.length) return;
  models++;
  console.log(`${m.id} (${m.turns.length} turns)`);
  const had = new Map<string, number>();
  for (const s of shownTurns(m)) {
    const { turn: t } = s;
    const text =
      `  ${t.by.padEnd(5)} rate ${f(t.rate, 2)}${t.swing === undefined ? '' : ` swing ${t.swing.toFixed(3)}`}` +
      ` r ${f(s.radius)} m, rim ${f(s.speed, 2)} m/s, axle ${t.axis.map((v) => v.toFixed(2)).join(' ')}` +
      `, area ${f(s.area)}, off ${s.off.toFixed(3)}, differs ${f(s.least * 100, 0)}..${f(s.most * 100, 0)} %, again ${s.again.toFixed(3)}${t.on ? ` on ${t.on}` : ''}`;
    had.set(text, (had.get(text) ?? 0) + 1);
  }
  for (const [text, n] of had) console.log(`${text}${n > 1 ? `  x${n}` : ''}`);
};
for (const r of await loadRecipes(
  ids.filter((i) => !war.has(i)).length || !ids.length ? ids.filter((i) => !war.has(i)) : ['none'].slice(1),
)) {
  if (ids.length && !ids.includes(r.id)) continue;
  const t = targetOf(r.id)!;
  line(makeDesign(r, { kind: t.kind, def: t.def, design: t.design }));
}
const sky = readWarSkylines();
if (!ids.length || ids.some((i) => war.has(i)))
  for (const r of await loadWar(ids.filter((i) => war.has(i)))) line(makeWarDesign(r, sky));
console.log(`${models} buildings with something that turns`);
