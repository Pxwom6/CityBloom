import { describe, expect, it } from 'vitest';
import { readBudgets } from '../scripts/lib/modelPipeline';
import { loadRecipes } from '../scripts/kit/recipes';
import { bakeModel } from '../src/models/bake';
import { inspectModel } from '../src/models/check';
import { normalOf } from '../src/models/kit/geometry';
import { recipeGlb } from '../src/models/kit/glb';

/**
 * The small shops: twenty-five of them, no two alike, each with something to look at from behind, a lit
 * front, and a skyline that costs about what the models before them did.
 */

/** What each shop's model before this one drew on the skyline (triangles). */
const BEFORE: Record<string, number> = {
  C001: 30,
  'C001-2': 20,
  C002: 46,
  'C002-2': 24,
  'C002-3': 58,
  C003: 179,
  'C003-2': 66,
  'C003-3': 76,
  C011: 30,
  'C011-2': 58,
  C012: 46,
  'C012-2': 24,
  'C012-3': 48,
  C013: 179,
  'C013-2': 66,
  'C013-3': 58,
  C021: 30,
  'C021-2': 185,
  'C021-3': 190,
  C022: 46,
  'C022-2': 68,
  'C022-3': 80,
  C023: 243,
  'C023-2': 264,
  'C023-3': 99,
};

/** The few whose shape needs more than 1.4 times that, and how many triangles each may have. */
const MORE: Record<string, number> = { 'C001-2': 56, 'C002-2': 40, 'C012-3': 70, 'C013-2': 190, C021: 48 };

const budgets = readBudgets('.');
const shops = (await loadRecipes()).filter((r) => r.id.startsWith('C0'));
const made = new Map(shops.map((r) => [r.id, inspectModel(recipeGlb(r), `${r.id}.glb`, budgets)]));

describe('the small shops', () => {
  it('has them all, each with a trade of its own', () => {
    expect(shops.map((r) => r.id).sort()).toEqual(Object.keys(BEFORE).sort());
    expect(new Set(shops.map((r) => r.name)).size).toBe(shops.length);
  });

  for (const r of shops)
    it(`${r.id} (${r.name}) has a lit front and a back worth walking round to`, () => {
      const parts = made.get(r.id)!.file!.parts;
      const faces = (tris: Float32Array, z: number) => normalOf(tris, 0)[2] * z > 0.6;
      expect(parts.some((p) => p.material === 'shop_glass' && faces(p.tris, -1))).toBe(true);
      expect(parts.some((p) => /^(garage_)?door$/.test(p.name) && faces(p.tris, 1))).toBe(true);
    });

  it('costs the skyline about what the shops before did', () => {
    const now = new Map(
      shops.map((r) => {
        const { file, report } = made.get(r.id)!;
        return [r.id, bakeModel(file!, report).counts.sky];
      }),
    );
    for (const [id, sky] of now) expect(sky, id).toBeLessThanOrEqual(MORE[id] ?? BEFORE[id]! * 1.4);
    const sum = (n: Iterable<number>) => [...n].reduce((a, b) => a + b, 0);
    expect(sum(now.values())).toBeLessThan(sum(Object.values(BEFORE)) * 1.15);
  });
});
