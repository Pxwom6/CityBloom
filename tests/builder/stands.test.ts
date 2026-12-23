import { describe, expect, it } from 'vitest';
import { paintOne } from '../../src/builder/paint';
import { asItStands, colourNamed } from '../../src/builder/stands';
import { COLOURS } from '../../src/models/kit/colours';
import { makeDesign } from '../../src/models/kit/design';
import type { Recipe } from '../../src/models/kit/recipe';
import { REPAINTED } from '../../src/models/roles';
import { targetOf } from '../../src/models/spec';
import { buildHandModel, REPAINTS, standing } from '../../src/render/assets/handmade';
import type { ModelData } from '../../src/render/assets/builder';
import { loadRecipes } from '../../scripts/kit/recipes';

/** "Make it mine" opens a building of the city's in the colours and the way round that copy stands in. */

/** Every corner drawn close up, where it is and what colour, to the centimetre. */
function corners(m: ModelData): Set<string> {
  const out = new Set<string>();
  const n = (v: number, by: number) => Math.round(v * by) || 0;
  // (Its lot's own base, under the ground, is the game's.)
  // (Its colours are unpacked each time they are asked for.)
  const { pos, col } = m;
  for (let i = 0; i < pos.length; i += 3)
    if (pos[i + 1]! > 0.045)
      out.add(
        [
          ...[0, 1, 2].map((k) => n(pos[i + k]!, 50)),
          ...[0, 1, 2].map((k) => n(col[i + k]!, 100)),
        ].join(),
      );
  return out;
}

describe('Make it mine', () => {
  it('has a name for every colour the city paints its copies in', () => {
    for (const c of REPAINTS) {
      const name = colourNamed(`#${c.getHexString()}`);
      expect(name, c.getHexString()).toBeDefined();
      expect(COLOURS[name!]).toBe(`#${c.getHexString()}`);
    }
  });

  it('opens a copy as it stands: its paint, mirrored or not, and those beside it in a row', async () => {
    const zoned = (await loadRecipes()).filter((r) => targetOf(r.id)?.kind === 'zoned');
    expect(zoned.length).toBeGreaterThan(150);
    let [mirrors, rows] = [0, 0];
    zoned.forEach((design, k) => {
      if (k % 6) return;
      // (One piece of some has a colour of its own already: it keeps it.)
      const r: Recipe = k % 12 ? design : paintOne(design, design.pieces.length - 1, 'wall', 'poppy');
      const t = targetOf(r.id)!;
      const info = { kind: t.kind, def: t.def, design: t.design };
      const m = makeDesign(r, info);
      for (const across of [1, 2]) {
        const lot = { W: r.w * across, D: r.d, seed: k, rank: k + across, mirror: true };
        const copies = standing(m, lot);
        expect(copies.length).toBe(across);
        const mine = asItStands(r, copies);
        const city = corners(buildHandModel(m, { ...lot, lit: 0, base: null }));
        const made = makeDesign(mine, { kind: 'civic', def: 'landmark4', design: 1 });
        const own = corners(
          buildHandModel(made, {
            W: mine.w,
            D: mine.d,
            seed: 0,
            lit: 0,
            mirror: false,
            base: null,
            own: REPAINTED,
          }),
        );
        if (mine.w !== lot.W) continue;
        if (across > 1) rows++;
        if (copies.some((c) => c.mirror)) mirrors++;
        const place = (c: string) => c.split(',', 3).join();
        const there = new Set([...own].map(place));
        const missing = [...city].filter((c) => !own.has(c));
        const wrong = missing.filter((c) => there.has(place(c)));
        const what = `${r.id} × ${across}`;
        expect(wrong.length / city.size, `${what}, colours: ${wrong.slice(0, 3).join(' | ')}`).toBeLessThan(
          0.02,
        );
        // (In a row, what its copies hide of one another is left out.)
        expect(missing.length / city.size, what).toBeLessThan(across > 1 ? 0.25 : 0.005);
      }
    });
    expect(mirrors).toBeGreaterThan(15);
    expect(rows).toBeGreaterThan(8);
  });
});
