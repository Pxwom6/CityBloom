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

/** How much more a new building may cost on the skyline than the one it replaces, where hundreds stand. */
const MORE = 1.3;
/**
 * Flats whose outline needs more than that, and the triangles they may use: a chest's drawers and a balcony for
 * every tree (which hardly ever stand), and a barrel on legs and a mansard with its chimneys, each a few over a
 * very plain old one. The other four are over by a hair.
 */
const HEAVIER: Record<string, number> = {
  'R102-2': 268,
  R102: 252,
  'R103-2': 368,
  'R103-4': 166,
  R113: 400,
  'R113-3': 156,
  'R113-4': 94,
  'R123-3': 292,
};

const budgets = readBudgets('.');
const read = (bytes: Uint8Array, name: string, recipe?: Recipe) => {
  const { file, report } = inspectModel(bytes, name, budgets);
  expect(report.errors, name).toEqual([]);
  const model = bakeModel(file!, report);
  const counts = recipe ? countsOf(recipe, file!, report) : model.counts;
  return { ...counts, lot: report.footprint!, party: model.party, windows: report.windows };
};
const old = readdirSync(MODELS_DIR)
  .filter((f) => /^R1\d\d(-\d)?\.glb$/.test(f))
  .map((f) => f.replace('.glb', ''))
  .sort();
const flats = (await loadRecipes()).filter((r) => r.id.startsWith('R1'));

describe('the terraces and flats made again', () => {
  it('are all there, each with an idea of its own', () => {
    expect(flats.map((r) => r.id).sort()).toEqual(old);
    expect(new Set(flats.map((r) => r.name)).size).toBe(flats.length);
  });

  it('stand on the same lots, and cost little more on the skyline', () => {
    const total = { old: 0, new: 0 };
    for (const r of flats) {
      const was = read(readFileSync(join(MODELS_DIR, `${r.id}.glb`)), `${r.id}.glb`);
      const now = read(recipeGlb(r), `${r.id}.glb`, r);
      expect({ w: now.lot.w, d: now.lot.d }, r.id).toEqual({ w: was.lot.w, d: was.lot.d });
      expect(now.sky, `${r.id} on the skyline`).toBeLessThanOrEqual(HEAVIER[r.id] ?? was.sky * MORE);
      total.old += was.sky;
      total.new += now.sky;
    }
    expect(total.new).toBeLessThanOrEqual(total.old * MORE);
  });

  it('stand wall to wall where two or three share a lot, with light at the back of every one', () => {
    for (const r of flats) {
      const now = read(recipeGlb(r), `${r.id}.glb`, r);
      // The narrow ones stand side by side on the wide lots, and the game hides the walls between them.
      if (r.w === 8) expect(now.party, `${r.id} fills its width`).toBe(true);
      expect(now.windows, r.id).toBeGreaterThan(10);
      const back = r.pieces.filter((p) => p.turn === 4 && /^(window|door)$/.test(p.p));
      // (A container's own back, and a cup, have their windows all the way round.)
      const round = r.pieces.some(
        (p) => (p.p === 'flat_container' && p.o?.back !== 'shut') || p.p === 'again_latte_cup',
      );
      expect(back.length > 0 || round, `${r.id} has a back worth walking round to`).toBe(true);
    }
  });
});
