import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MODELS_DIR, readBudgets } from '../scripts/lib/modelPipeline';
import { loadRecipes } from '../scripts/kit/recipes';
import { bakeModel } from '../src/models/bake';
import { inspectModel } from '../src/models/check';
import { recipeGlb } from '../src/models/kit/glb';
import type { Recipe } from '../src/models/kit/recipe';
import { countsOf } from './kitCounts';

/** How much more a new building may cost on the skyline than the one it replaces, where thousands stand. */
const MORE = 1.3;
/**
 * Buildings whose outline needs more than that, and the triangles they may use. The old ones here were plain
 * boxes with bands of glass for windows; arches, turrets, a verandah's stripes and a drum on the corner are what
 * the new ones are known by.
 */
const HEAVIER: Record<string, number> = {
  'C101-2': 394,
  C102: 288,
  'C102-2': 307,
  C111: 236,
  'C111-2': 224,
  C112: 382,
  'C112-2': 365,
  'C112-3': 376,
  C121: 216,
  'C122-2': 332,
};

const budgets = readBudgets('.');
const counts = (bytes: Uint8Array, name: string, recipe?: Recipe) => {
  const { file, report } = inspectModel(bytes, name, budgets);
  expect(report.errors, name).toEqual([]);
  const own = recipe ? countsOf(recipe, file!, report) : bakeModel(file!, report).counts;
  return { ...own, lot: report.footprint! };
};
const old = readdirSync(MODELS_DIR)
  .filter((f) => /^C1\d\d(-\d)?\.glb$/.test(f))
  .map((f) => f.replace('.glb', ''))
  .sort();
const streets = (await loadRecipes()).filter((r) => r.id.startsWith('C1'));

describe('the high streets made again', () => {
  it('are all there, each with an idea of its own', () => {
    expect(streets.map((r) => r.id).sort()).toEqual(old);
    expect(new Set(streets.map((r) => r.name)).size).toBe(streets.length);
  });

  it('stand on the same lots, and cost little more on the skyline', () => {
    const total = { old: 0, new: 0 };
    for (const r of streets) {
      const was = counts(readFileSync(join(MODELS_DIR, `${r.id}.glb`)), `${r.id}.glb`);
      const now = counts(recipeGlb(r), `${r.id}.glb`, r);
      expect({ w: now.lot.w, d: now.lot.d }, r.id).toEqual({ w: was.lot.w, d: was.lot.d });
      expect(now.sky, `${r.id} on the skyline`).toBeLessThanOrEqual(HEAVIER[r.id] ?? was.sky * MORE);
      total.old += was.sky;
      total.new += now.sky;
    }
    expect(total.new).toBeLessThanOrEqual(total.old * MORE);
  });
});
