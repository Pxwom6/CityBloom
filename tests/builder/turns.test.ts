import { describe, expect, it } from 'vitest';
import { asItStands } from '../../src/builder/stands';
import { paintOne, partsOf } from '../../src/builder/paint';
import { STARTS } from '../../src/builder/starts';
import { fromText, recipeText } from '../../src/builder/text';
import { decodeModels, encodeModels } from '../../src/models/codec';
import { makeDesign } from '../../src/models/kit/design';
import type { Recipe } from '../../src/models/kit/recipe';
import { targetOf } from '../../src/models/spec';
import { buildHandModel } from '../../src/render/assets/handmade';
import { loadRecipes } from '../../scripts/kit/recipes';

/** What goes round on a piece goes round on what a player builds with it, in the city and at a friend's. */

const LOT = { seed: 0, lit: 0, mirror: false, base: null };
const inCity = (r: Recipe) => {
  // As it is kept, sent and read again.
  const m = decodeModels(
    encodeModels([makeDesign(fromText(recipeText(r))!, { kind: 'civic', def: 'landmark4', design: 1 })]),
  )[0]!;
  return { m, look: buildHandModel(m, { ...LOT, W: r.w, D: r.d }) };
};

describe('what goes round', () => {
  it('goes round on a windmill of the player’s own, with a sail in a colour of its own', () => {
    const mill = STARTS.find((s) => s.id === 'windmill')!.recipe;
    const { m, look } = inCity(mill);
    expect(m.turns!.map((t) => t.by)).toContain('wind');
    expect(look.turns).toHaveLength(m.turns!.length);
    expect([...look.turning!].filter(Boolean).length).toBeGreaterThan(20);

    const sails = mill.pieces.findIndex((u) => inCity({ ...mill, pieces: [mill.pieces[0]!, u] }).m.turns);
    expect(sails).toBeGreaterThan(0);
    const red = inCity(paintOne(mill, sails, partsOf(mill.pieces[sails]!)[0]!.id, 'poppy'));
    expect(red.m.own).toHaveLength(1);
    expect(red.m.turns).toEqual(m.turns);
    // The same triangles go round, and some of them wear it.
    expect(red.m.triTurn).toEqual(m.triTurn);
    expect([...red.m.triOwn!].filter((o, t) => o && red.m.triTurn![t]).length).toBeGreaterThan(5);
  });

  it('goes round on the game’s own buildings that a player makes theirs, a row of them too', async () => {
    const r = (await loadRecipes()).find(
      (r) => r.w <= 16 && targetOf(r.id)?.kind === 'zoned' && inCity(r).m.turns,
    )!;
    const one = inCity(r).m.turns!;
    for (const copies of [1, 2]) {
      const mine = asItStands(
        r,
        Array.from({ length: copies }, (_, k) => ({ mirror: k === 1, paint: {} })),
      );
      expect(mine.w).toBe(r.w * copies);
      expect(inCity(mine).m.turns).toHaveLength(one.length * copies);
    }
  });
});
