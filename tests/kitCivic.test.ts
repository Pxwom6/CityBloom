import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadRecipes } from '../scripts/kit/recipes';
import { loadWide, problemsOf } from '../scripts/kit/wide';
import { readSkylines, skylineOf } from '../scripts/lib/designPipeline';
import { MODELS_DIR, NEXT_MODELS_DIR, readBudgets } from '../scripts/lib/modelPipeline';
import { CIVIC } from '../src/data/civic';
import { MODULES } from '../src/data/modules';
import { bakeModel } from '../src/models/bake';
import { DRIVEN_GROUPS } from '../src/models/baked';
import { inspectModel } from '../src/models/check';
import { makeDesign } from '../src/models/kit/design';
import { recipeGlb } from '../src/models/kit/glb';
import { PIECES } from '../src/models/kit/pieces';
import { buildRecipe, RECIPE_LIMITS, type Recipe } from '../src/models/kit/recipe';
import { targetOf } from '../src/models/spec';
import { clearPlace } from '../src/render/assets/handmade';
import { annexPlace } from '../src/render/assets/registry';
import { FREE } from '../src/render/festivalPlan';

/**
 * The buildings a player places by hand (batch 10a): the services, the schools, the parks and the sights, and the
 * add-ons of the first two. Each on its site and in its budget, no side of any building blank, room for its
 * add-ons and for a festival, and what the game drives still there to drive.
 */
const SERVICES = ['police', 'firestation', 'clinic', 'hospital'];
const LEARNING = ['primary', 'highschool', 'university', 'library'];
const ADDONS = ['patrolWing', 'engineBay', 'ambulanceBay', 'ward', 'classrooms', 'lectureHall'];
const PARKS = ['park_small', 'park_large', 'plaza', 'gardenexpo'];
const SIGHTS = ['clocktower', 'conservatory', 'wheel', 'hotel', 'convention', 'grandarch'];
const PLACED = [...SERVICES, ...LEARNING, ...PARKS, ...SIGHTS];
const ALL = [...PLACED, ...ADDONS.map((id) => `annex-${id}`)];

const budgets = readBudgets('.');
const was = readSkylines('.');
const wide = (await loadWide()).filter((r) => ALL.includes(r.id));
const recipes = [...(await loadRecipes()), ...wide].filter((r) => ALL.includes(r.id));
const byId = new Map(recipes.map((r) => [r.id, r]));
const designOf = (r: Recipe) => {
  const t = targetOf(r.id)!;
  return makeDesign(r, { kind: t.kind, def: t.def, design: t.design, skyline: skylineOf(r.id, was) });
};

/** Which way the face at `i` looks, as its normal's x and z. */
function facing(t: ArrayLike<number>, i: number): { x: number; z: number } {
  const [ux, uy, uz] = [t[i + 3]! - t[i]!, t[i + 4]! - t[i + 1]!, t[i + 5]! - t[i + 2]!];
  const [vx, vy, vz] = [t[i + 6]! - t[i]!, t[i + 7]! - t[i + 1]!, t[i + 8]! - t[i + 2]!];
  const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx] as const;
  const l = Math.hypot(...n) || 1;
  return { x: n[0] / l, z: n[2] / l };
}

describe('the city’s own buildings', () => {
  it('are all there, each with an idea of its own', () => {
    expect(recipes.map((r) => r.id).sort()).toEqual([...ALL].sort());
    expect(new Set(recipes.map((r) => r.name)).size).toBe(recipes.length);
  });

  for (const r of recipes)
    it(`${r.id} (${r.name}) keeps its site, its budget and the skyline’s`, () => {
      const { report } = inspectModel(recipeGlb(r), `${r.id}.glb`, budgets);
      expect(report.errors).toEqual([]);
      const old = inspectModel(readFileSync(join(MODELS_DIR, `${r.id}.glb`)), `${r.id}.glb`, budgets);
      const site = old.report.footprint!;
      expect({ w: r.w, d: r.d }).toEqual({ w: Math.round(site.w), d: Math.round(site.d) });
      expect(report.triangles).toBeLessThanOrEqual(budgets.get(r.id)!);
      // As the game makes it, and against the old model's own skyline, not only the list of them.
      const { sky } = bakeModel(old.file!, old.report).counts;
      expect(designOf(r).counts.sky).toBeLessThanOrEqual(Math.max(40, sky * 1.3));
    });

  it('keeps those too wide for a recipe of today apart, their files made all the same', () => {
    const mine = wide.filter((r) => ALL.includes(r.id));
    expect(mine.map((r) => r.id)).toEqual(['convention', 'gardenexpo', 'university']);
    for (const r of mine) {
      expect(Math.max(r.w, r.d), r.id).toBeGreaterThan(RECIPE_LIMITS.side);
      expect(problemsOf(r)).toEqual([]);
      expect(JSON.stringify(r).length).toBeLessThan(16_000);
      const file = readFileSync(join(NEXT_MODELS_DIR, `${r.id}.glb`));
      expect(Buffer.from(recipeGlb(r)).equals(file), r.id).toBe(true);
    }
  });

  for (const id of [...SERVICES, ...LEARNING, 'conservatory', 'hotel', ...ADDONS.map((a) => `annex-${a}`)])
    it(`${id} has windows on every side, and its way in at the front`, () => {
      const glass = { front: 0, back: 0, left: 0, right: 0 };
      let door = false;
      for (const p of buildRecipe(byId.get(id)!)) {
        const isDoor = /door|entrance/.test(p.name);
        if (!isDoor && p.role !== 'glass' && p.role !== 'shop_glass') continue;
        for (let i = 0; i < p.tris.length; i += 9) {
          const f = facing(p.tris, i);
          if (isDoor) door ||= f.z < -0.9;
          if (p.role !== 'glass' && p.role !== 'shop_glass') continue;
          if (f.z < -0.6) glass.front++;
          else if (f.z > 0.6) glass.back++;
          else if (f.x > 0.6) glass.left++;
          else if (f.x < -0.6) glass.right++;
        }
      }
      expect(door).toBe(true);
      // (An add-on that is a garage has its doors at the front, and no room for more.)
      const garage = ['annex-patrolWing', 'annex-engineBay', 'annex-ambulanceBay'].includes(id);
      for (const [side, n] of Object.entries(glass))
        if (side !== 'front' || !garage) expect(n, side).toBeGreaterThanOrEqual(2);
    });

  it('fly the city’s flag: gold, with a white star', () => {
    for (const id of PLACED.filter((id) => id !== 'park_small')) {
      const r = byId.get(id)!;
      const flags = r.pieces.filter((u) => u.p === 'civ_flag');
      expect(flags.length, id).toBeGreaterThan(0);
      for (const f of flags) expect([f.o?.skin ?? 'sign', f.o?.star ?? 'trim'], id).toEqual(['sign', 'trim']);
      expect(r.paint?.sign, id).toBe('sunflower');
    }
  });

  it('leave room for their add-ons in their own corner, full size', () => {
    for (const id of [...SERVICES, ...LEARNING]) {
      const site = designOf(byId.get(id)!);
      const fits = MODULES.filter((m) => m.for.includes(id));
      const taken: { x: number; z: number; w: number; d: number }[] = [];
      fits.forEach((m, k) => {
        const annex = byId.get(`annex-${m.id}`)!;
        const want = annexPlace(site.w, site.d, k);
        const got = clearPlace(site, want, taken);
        expect(got.scale, `${m.id} by ${id}`).toBe(want.scale);
        expect(got.turn, `${m.id} by ${id}`).toBeUndefined();
        expect(Math.hypot(got.x - want.x, got.z - want.z), `${m.id} by ${id}`).toBeLessThan(0.6);
        taken.push({ x: got.x, z: got.z, w: annex.w * got.scale, d: annex.d * got.scale });
      });
      expect(fits.length, id).toBe({ library: 0, clinic: 2, hospital: 2 }[id] ?? 1);
    }
  });

  for (const id of Object.keys(FREE))
    it(`${id} keeps the ground a festival is set out on free`, () => {
      // Everything that stands higher than a kerb, by the ground each of its faces covers.
      const boxes: [number, number, number, number, string][] = [];
      for (const p of buildRecipe(byId.get(id)!)) {
        // (A band has the large park's bandstand; people stand under a tree.)
        if (/^(bandstand|step|tree_spot)/.test(p.name)) continue;
        for (let i = 0; i < p.tris.length; i += 9) {
          const on = (c: number) => [p.tris[i + c]!, p.tris[i + c + 3]!, p.tris[i + c + 6]!];
          if (Math.max(...on(1)) < 0.4) continue;
          const [x, z] = [on(0), on(2)];
          boxes.push([Math.min(...x), Math.max(...x), Math.min(...z), Math.max(...z), p.name]);
        }
      }
      const inTheWay = (x0: number, x1: number, z0: number, z1: number) => [
        ...new Set(boxes.filter((b) => b[0] < x1 && b[1] > x0 && b[2] < z1 && b[3] > z0).map((b) => b[4])),
      ];
      const spot = ([x, z]: [number, number], r: number) => inTheWay(x - r, x + r, z - r, z + r);
      const f = FREE[id]!;
      if (f.band && id !== 'park_large') expect(spot(f.band, 1.2), 'the band').toEqual([]);
      if (f.big) expect(spot(f.big, 1.9), 'the big thing').toEqual([]);
      for (const p of f.small) expect(spot(p, 0.9), `a small thing at ${String(p)}`).toEqual([]);
      for (const [x0, x1, z0, z1] of f.stand)
        expect(inTheWay(x0, x1, z0, z1), `people from ${x0}, ${z0} to ${x1}, ${z1}`).toEqual([]);
      for (const p of f.poles) expect(spot(p, 0.15), `a pole at ${String(p)}`).toEqual([]);
    });

  it('has the large park’s bandstand where its band plays, its floor at their feet', () => {
    const stand = byId.get('park_large')!.pieces.find((u) => u.p === 'civ_bandstand')!;
    expect([stand.at[0], stand.at[2]]).toEqual(FREE.park_large!.band);
    expect(stand.at[1] + (stand.o!.base as number)).toBeCloseTo(0.56, 1);
  });

  it('keep what the game drives and lights by name', () => {
    const wheel = designOf(byId.get('wheel')!);
    const rotor = DRIVEN_GROUPS.indexOf('wheel_rotor') + 1;
    expect(rotor).toBeGreaterThan(0);
    expect(wheel.triGroup.filter((g) => g === rotor).length).toBeGreaterThan(200);
    const names = (id: string) => buildRecipe(byId.get(id)!).map((p) => p.name);
    expect(names('wheel').filter((n) => n === 'gondola_cabin').length).toBe(12);
    // A face for every side of town, each with its hands.
    for (const id of ['clocktower', 'highschool'])
      expect(names(id).filter((n) => n === 'clock_hand').length, id).toBe(4);
    for (const id of ['hospital'])
      expect(names(id), id).toEqual(expect.arrayContaining(['helipad', 'helipad_h']));
    for (const id of ['firestation', 'hospital', 'police'])
      expect(names(id).filter((n) => n === 'garage_door').length, id).toBeGreaterThanOrEqual(2);
    // The big ones go up stage by stage from the ground, so each has to be its site from the first.
    for (const id of PLACED)
      expect({ w: CIVIC.get(id)!.w, d: CIVIC.get(id)!.d }, id).toEqual({
        w: byId.get(id)!.w,
        d: byId.get(id)!.d,
      });
  });
});

describe('the shelf of the city’s own pieces', () => {
  const mine = [...PIECES.values()].filter((p) => p.id.startsWith('civ_'));

  it('has no piece that no building uses', () => {
    const used = new Set(recipes.flatMap((r) => r.pieces.map((u) => u.p)));
    expect(mine.filter((p) => !used.has(p.id)).map((p) => p.id)).toEqual([]);
    expect(mine.length).toBeGreaterThan(25);
  });

  for (const p of mine)
    it(`${p.name}: neighbouring faces look the same way out`, () => {
      const parts = buildRecipe({
        v: 1,
        id: 'X',
        name: 'x',
        w: 48,
        d: 48,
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
