import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadRecipes } from '../scripts/kit/recipes';
import { readSkylines, SKYLINE_LEAST, SKYLINE_SHARE, skylineOf } from '../scripts/lib/designPipeline';
import { MODELS_DIR, NEXT_MODELS_DIR, readBudgets } from '../scripts/lib/modelPipeline';
import { CIVIC } from '../src/data/civic';
import { MODULES } from '../src/data/modules';
import { bakeModel } from '../src/models/bake';
import { DRIVEN_GROUPS } from '../src/models/baked';
import { inspectModel } from '../src/models/check';
import { makeDesign } from '../src/models/kit/design';
import { recipeGlb } from '../src/models/kit/glb';
import { PIECES } from '../src/models/kit/pieces';
import { buildRecipe, type Recipe } from '../src/models/kit/recipe';
import { targetOf } from '../src/models/spec';
import { ModelBuilder } from '../src/render/assets/builder';
import { clearPlace } from '../src/render/assets/handmade';
import { annexPlace } from '../src/render/assets/registry';
import { plane } from '../src/render/assets/specialModels';
import { PLANE_ROUND, planeAt, type Placed } from '../src/render/portTracks';

/**
 * Transport, digging and the big projects (batch 10c). Each on its site and in its budget, no side of any building
 * blank, and everything the game drives through them (planes, a crowd, a rocket, a pump's head) with its way clear.
 */
const TRANSPORT = ['busdepot', 'station', 'tramdepot', 'railfreight', 'freighthub', 'airport', 'seaport'];
const DIGGING = ['works', 'oremine', 'oilwell', 'techpark'];
const PROJECTS = ['stadium', 'launchsite', 'skyneedle'];
const PLACED = [...TRANSPORT, ...DIGGING, ...PROJECTS];
const ALL = [...PLACED, 'annex-busBay'];

const budgets = readBudgets('.');
const was = readSkylines('.');
const recipes = (await loadRecipes()).filter((r) => ALL.includes(r.id));
const byId = new Map(recipes.map((r) => [r.id, r]));
const partsOf = (id: string) => buildRecipe(byId.get(id)!);
const designOf = (r: Recipe) => {
  const t = targetOf(r.id)!;
  return makeDesign(r, { kind: t.kind, def: t.def, design: t.design, skyline: skylineOf(r.id, was) });
};

type Box = { lo: number[]; hi: number[]; name: string };
/** A box round every triangle of a building. */
const boxesOf = (id: string): Box[] =>
  partsOf(id).flatMap((p) =>
    Array.from({ length: p.tris.length / 9 }, (_, i) => {
      const on = (c: number) => [0, 3, 6].map((k) => p.tris[i * 9 + k + c]!);
      return {
        lo: [0, 1, 2].map((c) => Math.min(...on(c))),
        hi: [0, 1, 2].map((c) => Math.max(...on(c))),
        name: p.name,
      };
    }),
  );

/** How high a building stands under a point (m), looking down on it. */
function heightAt(id: string, spots: [number, number][]): number[] {
  const top = spots.map(() => -Infinity);
  for (const { tris: t } of partsOf(id))
    for (let i = 0; i < t.length; i += 9) {
      const [ax, ay, az, bx, by, bz, cx, cy, cz] = Array.from(t.slice(i, i + 9)) as [
        number,
        number,
        number,
        number,
        number,
        number,
        number,
        number,
        number,
      ];
      const area = (bx - ax) * (cz - az) - (cx - ax) * (bz - az);
      if (Math.abs(area) < 1e-9) continue;
      spots.forEach(([x, z], k) => {
        const u = ((bx - x) * (cz - z) - (cx - x) * (bz - z)) / area;
        const v = ((cx - x) * (az - z) - (ax - x) * (cz - z)) / area;
        if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6)
          top[k] = Math.max(top[k]!, u * ay + v * by + (1 - u - v) * cy);
      });
    }
  return top;
}

describe('transport, digging and the big projects', () => {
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
      const def = CIVIC.get(r.id);
      if (def) expect({ w: def.w, d: def.d }).toEqual({ w: r.w, d: r.d });
      expect(report.triangles).toBeLessThanOrEqual(budgets.get(r.id)!);
      const { sky } = bakeModel(old.file!, old.report).counts;
      expect(designOf(r).counts.sky).toBeLessThanOrEqual(Math.max(SKYLINE_LEAST, sky * SKYLINE_SHARE));
      // Its file is the recipe's own.
      const file = join(NEXT_MODELS_DIR, `${r.id}.glb`);
      expect(existsSync(file)).toBe(true);
      expect(Buffer.from(recipeGlb(r)).equals(readFileSync(file))).toBe(true);
    });

  it('fill the widest sites the game has with a few kilobytes', () => {
    const wide = recipes.filter((r) => Math.max(r.w, r.d) > 48);
    expect(wide.map((r) => r.id)).toEqual(expect.arrayContaining(['airport', 'seaport', 'stadium']));
    expect([byId.get('airport')!.w, byId.get('airport')!.d]).toEqual([300, 130]);
    for (const r of wide) expect(JSON.stringify(r).length, r.id).toBeLessThan(16_000);
  });

  it('fly the city’s flag: gold, with a white star', () => {
    for (const id of PLACED) {
      const r = byId.get(id)!;
      const flags = r.pieces.filter((u) => u.p === 'civ_flag');
      expect(flags.length, id).toBeGreaterThan(0);
      for (const f of flags) expect([f.o?.skin ?? 'sign', f.o?.star ?? 'trim'], id).toEqual(['sign', 'trim']);
      expect(['sunflower', 'lemon'], id).toContain(r.paint?.sign);
    }
  });

  for (const id of PLACED.filter((id) => !['railfreight', 'oilwell', 'seaport', 'oremine'].includes(id)))
    it(`${id} has windows on every side, and its way in at the front`, () => {
      const glass = { front: 0, back: 0, left: 0, right: 0 };
      let door = false;
      for (const p of partsOf(id)) {
        const isDoor = /door|entrance/.test(p.name);
        if (!isDoor && p.role !== 'glass' && p.role !== 'shop_glass') continue;
        const t = p.tris;
        for (let i = 0; i < t.length; i += 9) {
          const [ux, uy, uz] = [t[i + 3]! - t[i]!, t[i + 4]! - t[i + 1]!, t[i + 5]! - t[i + 2]!];
          const [vx, vy, vz] = [t[i + 6]! - t[i]!, t[i + 7]! - t[i + 1]!, t[i + 8]! - t[i + 2]!];
          const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx] as const;
          const l = Math.hypot(...n) || 1;
          const [x, z] = [n[0] / l, n[2] / l];
          if (isDoor) door ||= z < -0.6;
          if (p.role !== 'glass' && p.role !== 'shop_glass') continue;
          if (z < -0.6) glass.front++;
          else if (z > 0.6) glass.back++;
          else if (x > 0.6) glass.left++;
          else if (x < -0.6) glass.right++;
        }
      }
      expect(door).toBe(true);
      for (const [side, n] of Object.entries(glass)) expect(n, side).toBeGreaterThanOrEqual(2);
    });

  it('leave room for a bus bay beside the bus depot, full size', () => {
    const site = designOf(byId.get('busdepot')!);
    const bay = byId.get('annex-busBay')!;
    expect(MODULES.filter((m) => m.for.includes('busdepot')).map((m) => m.id)).toEqual(['busBay']);
    const want = annexPlace(site.w, site.d, 0);
    const got = clearPlace(site, want, []);
    expect(got).toMatchObject({ scale: want.scale });
    expect(got.turn).toBeUndefined();
    expect(Math.hypot(got.x - want.x, got.z - want.z)).toBeLessThan(0.6);
    expect(bay.w * got.scale).toBeLessThanOrEqual(site.w / 2);
  });
});

describe('what the game drives through them', () => {
  it('finds the rocket and the pump’s head by name, to hold back and to nod', () => {
    for (const [id, name, least] of [
      ['launchsite', 'rocket', 150],
      ['oilwell', 'pumpjack_beam', 150],
    ] as const) {
      const g = DRIVEN_GROUPS.indexOf(name) + 1;
      expect(g).toBeGreaterThan(0);
      expect(designOf(byId.get(id)!).triGroup.filter((x) => x === g).length, id).toBeGreaterThan(least);
    }
    const names = (id: string) => new Set(partsOf(id).map((p) => p.name));
    expect(names('oremine')).toContain('smoke_stack');
    expect(names('seaport')).toContain('quay');
  });

  it('keeps the airport clear of its own planes, from the runway to the gate and out again', () => {
    const m = new ModelBuilder();
    plane(m, 0, 0, 0, 30, [1, 1, 1] as never);
    const { pos } = m.build();
    // Its corners, and between them, so a wing does not slip past a pole.
    const own: number[][] = [];
    for (let i = 0; i < pos.length; i += 9)
      for (const [a, b, c] of [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
        [0.5, 0.5, 0],
        [0, 0.5, 0.5],
        [0.5, 0, 0.5],
      ] as const)
        own.push([0, 1, 2].map((k) => a * pos[i + k]! + b * pos[i + 3 + k]! + c * pos[i + 6 + k]!));
    const solid = boxesOf('airport').filter((b) => b.hi[1]! > 0.4);
    const at: Placed = { x: 0, y: 0, z: 0, h: 0, pitch: 0, size: 1 };
    const hit = new Set<string>();
    let stood = 0;
    for (let k = 0; k < 3; k++)
      for (let t = 0; t < PLANE_ROUND; t += 2) {
        if (!planeAt(k, t, at) || at.y > 60 || Math.abs(at.x) > 170) continue;
        stood++;
        const [c, s] = [Math.cos(at.h), Math.sin(at.h)];
        const near = solid.filter(
          (b) => b.lo[0]! < at.x + 24 && b.hi[0]! > at.x - 24 && b.lo[2]! < at.z + 24 && b.hi[2]! > at.z - 24,
        );
        if (!near.length) continue;
        for (const [x, y, z] of own as [number, number, number][]) {
          const p = [at.x + (x * c + z * s) * at.size, at.y + y * at.size, at.z + (z * c - x * s) * at.size];
          for (const b of near)
            if (p.every((q, i) => q > b.lo[i]! && q < b.hi[i]!))
              hit.add(`${b.name} at tick ${t} by plane ${k}`);
        }
      }
    expect(stood).toBeGreaterThan(300);
    expect([...hit].slice(0, 5)).toEqual([]);
  });

  it('seats the stadium’s crowd on its steps, lights its lamps and opens its gates', () => {
    // As src/render/matchDay.ts has them: how far out each row is, and how high its people's feet are.
    const rows = [
      [47.2, 32.2, 4.06],
      [49, 34, 4.06],
      [51.2, 36, 9.06],
      [53, 37.6, 9.06],
      [55.2, 39.4, 14.06],
      [57, 41, 14.06],
    ] as const;
    for (const [a, b, y] of rows) {
      const spots = Array.from({ length: 48 }, (_, i): [number, number] => [
        a * Math.cos((i * Math.PI) / 24 + 0.03),
        b * Math.sin((i * Math.PI) / 24 + 0.03),
      ]);
      for (const h of heightAt('stadium', spots)) expect(Math.abs(h - y), `${a} by ${b}`).toBeLessThan(0.35);
    }
    // The pitch its players run about on.
    for (const h of heightAt('stadium', [
      [0, 0],
      [-29, -19],
      [29, 19],
      [15, -10],
    ]))
      expect(Math.abs(h - 0.24)).toBeLessThan(0.08);
    const lamps = partsOf('stadium').filter((p) => /lamp|flood/.test(p.name));
    for (const x of [-50.6, 50.6])
      for (const z of [-39, 39]) {
        const near = lamps.some((p) => {
          for (let i = 0; i < p.tris.length; i += 3)
            if (Math.hypot(p.tris[i]! - x, p.tris[i + 1]! - 31.5, p.tris[i + 2]! - z) < 3.5) return true;
          return false;
        });
        expect(near, `a lamp at ${x}, ${z}`).toBe(true);
      }
    const gates = boxesOf('stadium').filter((b) => /door/.test(b.name));
    for (const x of [-30, -10, 10, 30])
      expect(
        gates.some((b) => b.lo[0]! < x && b.hi[0]! > x && Math.abs(b.lo[2]! + 47) < 0.6),
        `a gate at ${x}`,
      ).toBe(true);
  });

  it('leaves the rocket’s way up open', () => {
    const boxes = boxesOf('launchsite');
    const rocket = partsOf('launchsite').filter((p) => /^(rocket|lobby_porthole)/.test(p.name));
    const xs = rocket.flatMap((p) => Array.from(p.tris).filter((_, i) => i % 3 === 0));
    const zs = rocket.flatMap((p) => Array.from(p.tris).filter((_, i) => i % 3 === 2));
    const [x, z] = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2];
    // Nothing leans over its nose.
    expect(
      boxes
        .filter(
          (b) =>
            b.lo[1]! > 52 &&
            !/^rocket/.test(b.name) &&
            b.lo[0]! < x + 6 &&
            b.hi[0]! > x - 6 &&
            b.lo[2]! < z + 6 &&
            b.hi[2]! > z - 6,
        )
        .map((b) => b.name),
    ).toEqual([]);
  });
});

describe('the shelf of transport pieces', () => {
  const mine = [...PIECES.values()].filter((p) => p.id.startsWith('move_'));

  it('has no piece that no building uses', () => {
    const used = new Set(recipes.flatMap((r) => r.pieces.map((u) => u.p)));
    expect(mine.filter((p) => !used.has(p.id)).map((p) => p.id)).toEqual([]);
    expect(mine.length).toBeGreaterThan(35);
  });
});
