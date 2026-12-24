import { describe, expect, it } from 'vitest';
import { loadRecipes } from '../../scripts/kit/recipes';
import { fromCode, toCode } from '../../src/builder/code';
import { STARTS } from '../../src/builder/starts';
import { recipeText } from '../../src/builder/text';
import { TooMuch } from '../../src/models/kit/piece';
import { buildRecipe, readRecipe, triangles, type Recipe } from '../../src/models/kit/recipe';
import { worthMaking } from '../../src/models/kit/theirs';
import { MyBuildings } from '../../src/client/myBuildings';
import { modelHash } from '../../src/client/modelCheck';
import { pageHere } from './pageHere';

/**
 * A recipe that is a few letters long and thirteen million triangles big: every value of it is one the kit takes, so
 * only making it tells, and a phone that makes all of it closes the page. It may come in a link, through a room or in
 * a save, and then the city it stands in closes the page each time it is opened.
 */
pageHere();

const monster: Recipe = {
  v: 1,
  id: 'mine',
  name: 'Mine',
  w: 32,
  d: 32,
  pieces: [
    {
      p: 'tow_moon_gate',
      at: [0, 0, 0],
      // (Its floors, windows and bars at their most: some ten thousand triangles.)
      o: {
        w: 32,
        d: 16,
        floors: 30,
        win: 0.5,
        apart: 1,
        fill: true,
        bars: 'middle',
        life: 'boxes',
        on: 'all',
      },
      row: [40, 0.05],
      up: [30, 0.05],
    },
  ],
};

describe('a building far too big to make', () => {
  it('is a proper recipe, as far as anyone can tell by reading it', () => {
    const { recipe, notes } = readRecipe(monster);
    expect(notes).toEqual([]);
    expect(
      triangles(buildRecipe({ ...recipe!, pieces: [{ ...recipe!.pieces[0]!, row: [1, 0], up: [1, 0] }] })),
    ).toBeGreaterThan(5_000);
  });

  it('stops being made as soon as it is plainly too much', () => {
    expect(() => buildRecipe(monster, worthMaking(monster))).toThrow(TooMuch);
  });

  it('is no building when it comes as a code', () => {
    const t0 = performance.now();
    expect(fromCode(toCode(monster))).toEqual({
      why: expect.stringMatching(/isn’t for a building/) as string,
    });
    // (Whole it takes gigabytes and never ends; this is a safety net, not a stopwatch.)
    expect(performance.now() - t0).toBeLessThan(10_000);
  });

  it('is left out of a city that brings it', async () => {
    const text = recipeText(monster);
    const mine = new MyBuildings();
    const hash = await modelHash(new TextEncoder().encode(text));
    expect(await mine.adopt([{ hash, name: '', target: { kind: 'landmark', size: 4 }, recipe: text }])).toBe(
      0,
    );
    expect(mine.all()).toEqual([]);
  });

  it('stops none of the game’s own buildings, nor those to begin with', async () => {
    const all = [...(await loadRecipes()), ...STARTS.map((s) => s.recipe)];
    expect(all.length).toBeGreaterThan(300);
    for (const r of all) expect(() => buildRecipe(r, worthMaking(r)), r.id).not.toThrow();
  });
});
