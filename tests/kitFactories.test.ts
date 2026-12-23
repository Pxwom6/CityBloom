import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MODELS_DIR, readBudgets } from '../scripts/lib/modelPipeline';
import { loadRecipes } from '../scripts/kit/recipes';
import { bakeModel } from '../src/models/bake';
import { inspectModel } from '../src/models/check';
import { recipeGlb } from '../src/models/kit/glb';
import type { Recipe } from '../src/models/kit/recipe';
import { buildRecipe } from '../src/models/kit/recipe';
import { countsOf } from './kitCounts';

/** How much more a new building may cost on the skyline than the one it replaces, where hundreds stand. */
const MORE = 1.3;
/**
 * Works whose outline needs more than that, and the triangles they may use: the old brickworks was one of the
 * four samples, the thread mill's reel stands on a tower of its own, and the others hardly ever stand in a
 * city: 22 saved ones have ten buildings of the I102s, I112s and I122s between them, and 19 of I103-4 and
 * I103-5.
 */
const HEAVIER: Record<string, number> = {
  'I101-2': 685,
  'I101-3': 350,
  'I102-2': 327,
  'I102-3': 398,
  'I103-4': 696,
  'I103-5': 365,
  'I112-2': 294,
  'I112-3': 386,
  I122: 516,
  'I122-3': 594,
};

const budgets = readBudgets('.');
const look = (bytes: Uint8Array, name: string, recipe?: Recipe) => {
  const { file, report } = inspectModel(bytes, name, budgets);
  expect(report.errors, name).toEqual([]);
  const own = recipe ? countsOf(recipe, file!, report) : bakeModel(file!, report).counts;
  return { ...own, lot: report.footprint! };
};
const old = readdirSync(MODELS_DIR)
  .filter((f) => /^I1\d\d(-\d)?\.glb$/.test(f))
  .map((f) => f.replace('.glb', ''))
  .sort();
const works = (await loadRecipes()).filter((r) => r.id.startsWith('I1'));

describe('the factories made again', () => {
  it('are all there, each making something of its own', () => {
    expect(works.map((r) => r.id).sort()).toEqual(old);
    expect(new Set(works.map((r) => r.name)).size).toBe(works.length);
  });

  it('stand on the same lots, and cost little more on the skyline', () => {
    const total = { old: 0, new: 0 };
    for (const r of works) {
      const was = look(readFileSync(join(MODELS_DIR, `${r.id}.glb`)), `${r.id}.glb`);
      const now = look(recipeGlb(r), `${r.id}.glb`, r);
      expect({ w: now.lot.w, d: now.lot.d }, r.id).toEqual({ w: was.lot.w, d: was.lot.d });
      expect(now.sky, `${r.id} on the skyline`).toBeLessThanOrEqual(HEAVIER[r.id] ?? was.sky * MORE);
      total.old += was.sky;
      total.new += now.sky;
    }
    expect(total.new).toBeLessThanOrEqual(total.old * MORE);
  });

  it('smoke where they are heavy, from chimneys taller than their roofs, and nowhere else', () => {
    for (const r of works) {
      const parts = buildRecipe(r);
      const top = (name: RegExp) =>
        Math.max(
          0,
          ...parts
            .filter((p) => name.test(p.name))
            .map((p) => Math.max(...p.tris.filter((_, i) => i % 3 === 1))),
        );
      const stack = top(/^smoke_stack$/);
      if (r.id.startsWith('I10')) expect(stack, `${r.id}'s chimney`).toBeGreaterThan(top(/^(roof|wall)$/));
      else expect(stack, `${r.id} should not smoke`).toBe(0);
    }
  });

  it('have a way in or out at the back', () => {
    for (const r of works) {
      const behind = buildRecipe(r).filter((p) => {
        if (!/^(garage_door|door|dock)$/.test(p.name)) return false;
        const z = p.tris.filter((_, i) => i % 3 === 2);
        return Math.min(...z) > 0 && Math.max(...z) - Math.min(...z) < 3;
      });
      expect(behind.length, `${r.id}'s back`).toBeGreaterThan(0);
    }
  });
});
