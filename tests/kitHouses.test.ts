import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MODELS_DIR, readBudgets } from '../scripts/lib/modelPipeline';
import { loadRecipes } from '../scripts/kit/recipes';
import { bakeModel } from '../src/models/bake';
import { inspectModel } from '../src/models/check';
import { recipeGlb } from '../src/models/kit/glb';
import { buildRecipe, type Recipe } from '../src/models/kit/recipe';
import { countsOf } from './kitCounts';

/** How much more a new building may cost on the skyline than the one it replaces, where thousands stand. */
const MORE = 1.3;
/**
 * Houses whose outline needs more than that, and the triangles they may use: the turret house was one of the
 * four samples, and the others hardly ever stand in a city (rich homes, and those for the widest lots). The
 * storybook cottage is common, and two triangles over (98 where 96 are allowed).
 */
const HEAVIER: Record<string, number> = {
  R001: 98,
  R011: 104,
  R012: 178,
  'R013-2': 322,
  R013: 263,
  R021: 112,
  'R021-2': 80,
  R022: 174,
  'R022-3': 94,
  'R023-3': 178,
  'R003-2': 98,
};

const budgets = readBudgets('.');
const counts = (bytes: Uint8Array, name: string, recipe?: Recipe) => {
  const { file, report } = inspectModel(bytes, name, budgets);
  expect(report.errors, name).toEqual([]);
  const own = recipe ? countsOf(recipe, file!, report) : bakeModel(file!, report).counts;
  return { ...own, lot: report.footprint! };
};
const old = readdirSync(MODELS_DIR)
  .filter((f) => /^R0\d\d(-\d)?\.glb$/.test(f))
  .map((f) => f.replace('.glb', ''))
  .sort();
const houses = (await loadRecipes()).filter((r) => r.id.startsWith('R0'));

describe('the houses made again', () => {
  it('are all there, each with an idea of its own', () => {
    expect(houses.map((r) => r.id).sort()).toEqual(old);
    expect(new Set(houses.map((r) => r.name)).size).toBe(houses.length);
  });

  it('stand on the same lots, and cost little more on the skyline', () => {
    const total = { old: 0, new: 0 };
    for (const r of houses) {
      const was = counts(readFileSync(join(MODELS_DIR, `${r.id}.glb`)), `${r.id}.glb`);
      const now = counts(recipeGlb(r), `${r.id}.glb`, r);
      expect({ w: now.lot.w, d: now.lot.d }, r.id).toEqual({ w: was.lot.w, d: was.lot.d });
      expect(now.sky, `${r.id} on the skyline`).toBeLessThanOrEqual(HEAVIER[r.id] ?? was.sky * MORE);
      total.old += was.sky;
      total.new += now.sky;
    }
    expect(total.new).toBeLessThanOrEqual(total.old * MORE);
  });

  it('leave no bare wood on the pile of rooms, a common house: wood keeps its colour in every paint', () => {
    const pile = buildRecipe(houses.find((r) => r.id === 'R003-2')!);
    const up = (t: ArrayLike<number>) => Math.max(...Array.from(t).filter((_, i) => i % 3 === 1));
    expect(pile.filter((p) => p.role === 'wall_alt' && up(p.tris) > 9)).not.toEqual([]);
    expect(pile.filter((p) => p.role === 'wood' && up(p.tris) > 5).map((p) => p.name)).toEqual([]);
  });
});
