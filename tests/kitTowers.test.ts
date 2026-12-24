import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MODELS_DIR, readBudgets } from '../scripts/lib/modelPipeline';
import { loadRecipes } from '../scripts/kit/recipes';
import { bakeModel } from '../src/models/bake';
import { inspectModel } from '../src/models/check';
import { recipeGlb } from '../src/models/kit/glb';
import type { Recipe } from '../src/models/kit/recipe';
import { PIECES } from '../src/models/kit/pieces';
import { buildRecipe } from '../src/models/kit/recipe';
import { ADDED, countsOf, withAdded } from './kitCounts';

/**
 * The towers of flats: thirty-three of them, no two alike, no side of any left blank, on the lots of the
 * models before them, and about as light on the skyline, which they fill in a big city.
 */

/** How much more a new building may cost on the skyline than the one it replaces, where hundreds stand. */
const MORE = 1.3;
/**
 * The towers that need more than that, and the triangles they may use. Most had blank backs before. None but
 * the first four stands often, and the ones that fill big cities (R213 to R213-5) weigh less than they did.
 */
const HEAVIER: Record<string, number> = {
  R201: 510,
  R211: 530,
  R212: 690,
  R213: 890,
  R202: 740,
  R203: 1260,
  'R203-4': 1300,
  'R203-5': 1360,
  R221: 640,
  'R221-2': 830,
  R222: 780,
  R223: 1050,
};

const budgets = readBudgets('.');
const towers = (await loadRecipes()).filter((r) => r.id.startsWith('R2'));
const old = readdirSync(MODELS_DIR)
  .filter((f) => /^R2\d\d(-\d)?\.glb$/.test(f))
  .map((f) => f.replace('.glb', ''))
  .sort();
const counts = (bytes: Uint8Array, name: string, recipe?: Recipe) => {
  const { file, report } = inspectModel(bytes, name, budgets);
  expect(report.errors, name).toEqual([]);
  const own = recipe ? countsOf(recipe, file!, report) : bakeModel(file!, report).counts;
  return { ...own, lot: report.footprint! };
};

/** Which way the face at `i` looks, as a unit normal's x and z, and how high its middle is. */
function facing(t: ArrayLike<number>, i: number): { x: number; z: number; y: number } {
  const [ux, uy, uz] = [t[i + 3]! - t[i]!, t[i + 4]! - t[i + 1]!, t[i + 5]! - t[i + 2]!];
  const [vx, vy, vz] = [t[i + 6]! - t[i]!, t[i + 7]! - t[i + 1]!, t[i + 8]! - t[i + 2]!];
  const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx] as const;
  const l = Math.hypot(...n) || 1;
  return { x: n[0] / l, z: n[2] / l, y: (t[i + 1]! + t[i + 4]! + t[i + 7]!) / 3 };
}

describe('the towers of flats', () => {
  it('are all there, each with an idea of its own', () => {
    expect(towers.map((r) => r.id).sort()).toEqual(withAdded(old, /^R2/));
    expect(new Set(towers.map((r) => r.name)).size).toBe(towers.length);
  });

  it('stand on the same lots, about as tall, and cost little more on the skyline', () => {
    const total = { old: 0, new: 0 };
    const common = { old: 0, new: 0 };
    for (const r of towers) {
      const before = ADDED[r.id] ?? r.id;
      const was = counts(readFileSync(join(MODELS_DIR, `${before}.glb`)), `${before}.glb`);
      const now = counts(recipeGlb(r), `${r.id}.glb`, r);
      expect({ w: now.lot.w, d: now.lot.d }, r.id).toEqual({ w: was.lot.w, d: was.lot.d });
      expect(now.sky, `${r.id} on the skyline`).toBeLessThanOrEqual(HEAVIER[r.id] ?? was.sky * MORE);
      for (const sum of r.id.startsWith('R213') ? [total, common] : [total]) {
        sum.old += was.sky;
        sum.new += now.sky;
      }
    }
    expect(total.new).toBeLessThanOrEqual(total.old * 1.1);
    expect(common.new).toBeLessThanOrEqual(common.old);
  });

  for (const r of towers)
    it(`${r.id} (${r.name}) has windows on every side, and its way in at the front`, () => {
      const parts = buildRecipe(r);
      // Faces of glass above the ground floor, by the side it looks to.
      const glass = { front: 0, back: 0, left: 0, right: 0 };
      let door = false;
      for (const p of parts) {
        const isDoor = /^(door|entrance)/.test(p.name);
        if (!isDoor && p.role !== 'glass') continue;
        for (let i = 0; i < p.tris.length; i += 9) {
          const f = facing(p.tris, i);
          if (isDoor) door ||= f.z < -0.9 && f.y < 5;
          else if (f.y > 6) {
            if (f.z < -0.6) glass.front++;
            else if (f.z > 0.6) glass.back++;
            else if (f.x > 0.6) glass.left++;
            else if (f.x < -0.6) glass.right++;
          }
        }
      }
      expect(door).toBe(true);
      // Two faces a window: seven windows on each side at the very least.
      for (const [side, n] of Object.entries(glass)) expect(n, side).toBeGreaterThanOrEqual(14);
    });
});

describe('the towers’ shelf of the kit', () => {
  const mine = [...PIECES.values()].filter((p) => p.id.startsWith('tow_'));

  it('has no piece that no tower uses', () => {
    const used = new Set(towers.flatMap((r) => r.pieces.map((u) => u.p)));
    expect(mine.filter((p) => !used.has(p.id)).map((p) => p.id)).toEqual([]);
    expect(mine.length).toBeGreaterThan(0);
  });

  // A passage through a tower once faced into its walls: seen from inside there was nothing there. Two faces
  // that meet run the edge between them opposite ways, so no edge of one skin is run the same way twice.
  for (const p of mine.filter((x) => x.id !== 'tow_slant'))
    it(`${p.name}: neighbouring faces look the same way out`, () => {
      const parts = buildRecipe({
        v: 1,
        id: 'X',
        name: 'x',
        w: 32,
        d: 32,
        pieces: [{ p: p.id, at: [0, 0, 0] }],
      });
      for (const part of parts) {
        const seen = new Set<string>();
        const corner = (i: number) =>
          [0, 1, 2].map((c) => (Math.round(part.tris[i + c]! * 1000) / 1000 + 0).toFixed(3)).join(',');
        for (let i = 0; i < part.tris.length; i += 9)
          for (let e = 0; e < 3; e++) {
            const [a, b] = [corner(i + e * 3), corner(i + ((e + 1) % 3) * 3)];
            if (a === b) continue;
            expect(seen.has(`${a}>${b}`), `${part.name}: ${a} to ${b}`).toBe(false);
            seen.add(`${a}>${b}`);
          }
      }
    });
});
