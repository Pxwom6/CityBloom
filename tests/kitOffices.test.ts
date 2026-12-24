import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { loadRecipes } from '../scripts/kit/recipes';
import { readSkylines, skylineOf } from '../scripts/lib/designPipeline';
import { MODELS_DIR, readBudgets } from '../scripts/lib/modelPipeline';
import { tileOfPiece } from '../src/builder/catalogue';
import { inspectModel } from '../src/models/check';
import { makeDesign } from '../src/models/kit/design';
import { recipeGlb } from '../src/models/kit/glb';
import { PIECES } from '../src/models/kit/pieces';
import { buildRecipe } from '../src/models/kit/recipe';

/**
 * The shopping and office towers: thirty-three of them, no two alike, windows on every side, a way in from the
 * street, on the lots of the models before them, and none heavier on the skyline than its share, since a big
 * city's skyline is mostly these.
 */

const budgets = readBudgets('.');
const skylines = readSkylines('.');
const offices = (await loadRecipes()).filter((r) => r.id.startsWith('C2'));
const old = readdirSync(MODELS_DIR)
  .filter((f) => /^C2\d\d(-\d)?\.glb$/.test(f))
  .map((f) => f.replace('.glb', ''))
  .sort();

/** Which way the face at `i` looks, as a unit normal's x and z, and how high its middle is. */
function facing(t: ArrayLike<number>, i: number): { x: number; z: number; y: number } {
  const [ux, uy, uz] = [t[i + 3]! - t[i]!, t[i + 4]! - t[i + 1]!, t[i + 5]! - t[i + 2]!];
  const [vx, vy, vz] = [t[i + 6]! - t[i]!, t[i + 7]! - t[i + 1]!, t[i + 8]! - t[i + 2]!];
  const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx] as const;
  const l = Math.hypot(...n) || 1;
  return { x: n[0] / l, z: n[2] / l, y: (t[i + 1]! + t[i + 4]! + t[i + 7]!) / 3 };
}

describe('the shopping and office towers', () => {
  it('are all there, each with an idea of its own', () => {
    expect(offices.map((r) => r.id).sort()).toEqual(old);
    expect(new Set(offices.map((r) => r.name)).size).toBe(offices.length);
  });

  it('are light on the skyline, each and together, those that fill ordinary cities most of all', () => {
    const total = { old: 0, new: 0 };
    const common = { old: 0, new: 0 };
    for (const r of offices) {
      // What the game draws of it, before anything is left out to keep to its share: nothing has to be.
      const { counts } = makeDesign(r, { kind: 'zoned', def: r.id.split('-')[0]!, design: 1 });
      expect(counts.sky, `${r.id} on the skyline`).toBeLessThanOrEqual(skylineOf(r.id, skylines));
      for (const sum of r.id.startsWith('C213') ? [total, common] : [total]) {
        sum.old += skylines[r.id]!;
        sum.new += counts.sky;
      }
    }
    expect(total.new).toBeLessThanOrEqual(total.old * 0.85);
    expect(common.new).toBeLessThanOrEqual(common.old * 0.85);
  });

  it('have ledges that cover the piers under them: ends in one plane with its top flicker through it', () => {
    /** The heights of the level faces of such parts that look up. */
    const tops = (r: (typeof offices)[number], name: string) => {
      const out = new Set<number>();
      for (const { tris: t } of buildRecipe(r).filter((q) => q.name === name))
        for (let i = 0; i < t.length; i += 9) {
          const level = Math.abs(t[i + 1]! - t[i + 4]!) + Math.abs(t[i + 1]! - t[i + 7]!) < 1e-6;
          const up =
            (t[i + 5]! - t[i + 2]!) * (t[i + 6]! - t[i]!) - (t[i + 3]! - t[i]!) * (t[i + 8]! - t[i + 2]!) > 0;
          if (level && up) out.add(t[i + 1]!);
        }
      return [...out];
    };
    let ledges = 0;
    for (const r of offices)
      for (const y of tops(r, 'cornice_lip')) {
        ledges++;
        for (const end of tops(r, 'pier_end'))
          expect(Math.abs(end - y), `${r.id} at ${y} m`).toBeGreaterThan(0.01);
      }
    expect(ledges).toBeGreaterThan(8);
  });

  for (const r of offices)
    it(`${r.id} (${r.name}) stands on its lot, with windows on every side and its way in at the front`, () => {
      const { report } = inspectModel(recipeGlb(r), `${r.id}.glb`, budgets);
      expect(report.errors).toEqual([]);
      const glass = { front: 0, back: 0, left: 0, right: 0 };
      let door = false;
      for (const p of buildRecipe(r)) {
        const isDoor = /^(door|entrance)/.test(p.name);
        if (!isDoor && p.role !== 'glass' && p.role !== 'shop_glass') continue;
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
      // Two faces a window: six windows on each side at the very least (the radio station is four storeys).
      for (const [side, n] of Object.entries(glass)) expect(n, side).toBeGreaterThanOrEqual(12);
    });
});

describe('the offices’ shelf of the kit', () => {
  const mine = [...PIECES.values()].filter((p) => p.id.startsWith('off_'));

  it('has no piece that neither a tower nor the builder’s tray uses', () => {
    const used = new Set(offices.flatMap((r) => r.pieces.map((u) => u.p)));
    expect(mine.filter((p) => !used.has(p.id) && !tileOfPiece(p.id)).map((p) => p.id)).toEqual([]);
    expect(mine.length).toBeGreaterThan(0);
  });

  // Two faces that meet run the edge between them opposite ways, so no edge of one skin is run the same way twice.
  for (const p of mine)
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
