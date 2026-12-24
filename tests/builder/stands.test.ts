import { describe, expect, it } from 'vitest';
import { paintOne } from '../../src/builder/paint';
import { apart, asItStands, colourNamed, colourNear } from '../../src/builder/stands';
import { PAINTS as SETS } from '../../src/data/paints';
import { COLOURS } from '../../src/models/kit/colours';
import { makeDesign } from '../../src/models/kit/design';
import type { Recipe } from '../../src/models/kit/recipe';
import { REPAINTED } from '../../src/models/roles';
import { targetOf } from '../../src/models/spec';
import { buildHandModel, REPAINTS, standing } from '../../src/render/assets/handmade';
import type { ModelData } from '../../src/render/assets/builder';
import { OWN_GLOW } from '../../src/render/assets/builder';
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
        [...[0, 1, 2].map((k) => n(pos[i + k]!, 50)), ...[0, 1, 2].map((k) => n(col[i + k]!, 100))].join(),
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

  it('opens a house in a painted city in that paint, as near as the kit has it', async () => {
    const homes = (await loadRecipes()).filter((r) => /^R/.test(r.id)).filter((_, i) => i % 9 === 0);
    let [painted, all, far] = [0, 0, 0];
    for (const r of homes) {
      const t = targetOf(r.id)!;
      const m = makeDesign(r, { kind: t.kind, def: t.def, design: t.design });
      const lot = { W: r.w, D: r.d, seed: 1, rank: 1, mirror: true };
      const plain = standing(m, lot)[0]!;
      for (const { id } of SETS) {
        const copies = standing(m, { ...lot, paint: id });
        const [c] = copies;
        expect(c!.mirror).toBe(plain.mirror);
        const { paint } = asItStands(r, copies);
        if (c!.paint.wall !== plain.paint.wall) painted++;
        for (const role of ['wall', 'roof', 'door'] as const) {
          if (!c!.paint[role]) continue;
          expect(paint![role]).toBe(colourNear(c!.paint[role]));
          const off = apart(COLOURS[paint![role]!], c!.paint[role]);
          expect(off, `${id}: ${c!.paint[role]} as ${paint![role]}`).toBeLessThan(0.11);
          all++;
          if (off > 0.075) far++;
        }
      }
    }
    expect(painted).toBeGreaterThan(homes.length * 6);
    // (Nine in ten are hard to tell from the paint's own.)
    expect(far / all).toBeLessThan(0.1);
  });

  it('a paint leaves a piece’s own colour alone, and lights nothing of it at night', async () => {
    const [design] = (await loadRecipes()).filter((r) => r.pieces.some((u) => u.p === 'awning'));
    const at = design!.pieces.findIndex((u) => u.p === 'awning');
    const t = targetOf(design!.id)!;
    const drawn = (r: Recipe) => {
      const m = makeDesign(r, { kind: t.kind, def: t.def, design: t.design });
      const lot = { W: r.w, D: r.d, seed: 0, lit: 0, mirror: false, base: null };
      return buildHandModel(m, { ...lot, paint: 'neon' as const });
    };
    const glowing = (m: ModelData) => [...m.emi].filter((e) => e >= OWN_GLOW).length;
    const own = paintOne(paintOne(design!, at, 'awning', 'poppy'), at, 'trim', 'poppy');
    expect(glowing(drawn(design!))).toBeGreaterThan(glowing(drawn(own)));
    const poppy = (m: ModelData) => {
      const { col } = m;
      let n = 0;
      for (let i = 0; i < col.length; i += 3)
        if (col[i]! > 0.6 && col[i + 1]! < 0.07 && col[i + 2]! < 0.04) n++;
      return n;
    };
    expect(poppy(drawn(design!))).toBe(0);
    expect(poppy(drawn(own))).toBeGreaterThan(20);
  });
});
