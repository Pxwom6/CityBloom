import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { readSkylines, skylineOf } from '../scripts/lib/designPipeline';
import { MODELS_DIR, readBudgets } from '../scripts/lib/modelPipeline';
import { loadRecipes } from '../scripts/kit/recipes';
import { inspectModel } from '../src/models/check';
import { decodeModels, encodeModels } from '../src/models/codec';
import { makeDesign } from '../src/models/kit/design';
import { recipeGlb } from '../src/models/kit/glb';
import { PIECES } from '../src/models/kit/pieces';
import { buildRecipe, type Recipe } from '../src/models/kit/recipe';
import * as shelf from '../src/models/kit/shelves/tech';
import { targetOf } from '../src/models/spec';
import { ADDED, withAdded } from './kitCounts';

const budgets = readBudgets('.');
const skylines = readSkylines('.');
const old = readdirSync(MODELS_DIR)
  .filter((f) => /^I2\d\d(-\d)?\.glb$/.test(f))
  .map((f) => f.replace('.glb', ''))
  .sort();
const all = await loadRecipes();
const works = all.filter((r) => r.id.startsWith('I2'));
/** What a recipe's own shelf gave it: the thing it is known by from above. */
const known = (r: Recipe) => [...new Set(r.pieces.map((p) => p.p).filter((p) => /^(tech|again)_/.test(p)))];
/** Belts and passages: any works may have one. (A cup is a café's, or one of a pile of flats.) */
const SHARED = /^(tech_(conveyor|tube_walk)|again_latte_cup)$/;

describe('the big works and the high-tech made again', () => {
  it('are all there, each with a name no other building has', () => {
    expect(works.map((r) => r.id).sort()).toEqual(withAdded(old, /^I2/));
    expect(old).toHaveLength(27);
    for (const r of works) expect(all.filter((q) => q.name === r.name).map((q) => q.id)).toEqual([r.id]);
  });

  it('are each known by a thing no other building has', () => {
    const seen = new Map<string, string>();
    for (const r of all) {
      const own = known(r).filter((p) => !SHARED.test(p));
      // (The added ones are the plain buildings between the others.)
      if (r.id.startsWith('I2') && !ADDED[r.id]) expect(own.length, r.id).toBeGreaterThan(0);
      for (const p of own) {
        expect(seen.get(p), `${p} of ${r.id}`).toBeUndefined();
        seen.set(p, r.id);
      }
    }
  });

  it('use every piece of their shelf', () => {
    const used = new Set(works.flatMap(known));
    const made = Object.values(shelf).map((p) => p.id);
    expect(made.filter((id) => !used.has(id))).toEqual([]);
    for (const id of made) expect(PIECES.has(id), id).toBe(true);
  });

  it('keep to their triangles, close up and on the skyline', () => {
    for (const r of works) {
      const { report } = inspectModel(recipeGlb(r), `${r.id}.glb`, budgets);
      expect(report.errors, r.id).toEqual([]);
      expect(report.triangles, r.id).toBeLessThanOrEqual(report.budget!);
      const t = targetOf(r.id)!;
      const skyline = skylineOf(r.id, skylines);
      const info = { kind: t.kind, def: t.def, design: t.design, skyline };
      const { counts } = decodeModels(encodeModels([makeDesign(r, info)]))[0]!;
      expect(counts.sky, `${r.id} on the skyline`).toBeLessThanOrEqual(skyline);
    }
  });

  it('smoke where they are heavy, from above their roofs, and nowhere else', () => {
    for (const r of works) {
      const parts = buildRecipe(r);
      const top = (name: RegExp) =>
        parts
          .filter((p) => name.test(p.name))
          .reduce((m, p) => p.tris.reduce((k, v, i) => (i % 3 === 1 ? Math.max(k, v) : k), m), 0);
      const stack = top(/^smoke_stack$/);
      if (r.id.startsWith('I20')) expect(stack, `${r.id}'s chimney`).toBeGreaterThan(top(/^(roof|wall)$/));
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
