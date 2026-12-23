import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadRecipes } from '../scripts/kit/recipes';
import { readSkylines, SKYLINE_LEAST, SKYLINE_SHARE, skylineOf } from '../scripts/lib/designPipeline';
import { MODELS_DIR, NEXT_MODELS_DIR, readBudgets } from '../scripts/lib/modelPipeline';
import { CIVIC } from '../src/data/civic';
import { bakeModel } from '../src/models/bake';
import { DRIVEN_GROUPS, TRI_NEAR, TRI_SKY } from '../src/models/baked';
import { inspectModel } from '../src/models/check';
import { makeDesign } from '../src/models/kit/design';
import { levelParts } from '../src/models/kit/distance';
import { recipeGlb } from '../src/models/kit/glb';
import { PIECES } from '../src/models/kit/pieces';
import { buildRecipe, type Recipe } from '../src/models/kit/recipe';
import { targetOf } from '../src/models/spec';
import { clearPlace } from '../src/render/assets/handmade';
import { annexPlace } from '../src/render/assets/registry';

/**
 * What brings the city its light and its water and takes away what it throws out (batch 10b). Each on its site and
 * in its budget; smoke, blades, a landfill's heap, the sun on its tower and the lights at night where the game
 * looks for them; room at the back for the bin lorries' garages; and clean ones that look clean beside the dirty.
 */
const POWER = ['coal', 'gas', 'nuclear', 'wind', 'solar', 'helioarray'];
const WATER = ['pump', 'riverpump', 'outflow', 'treatment', 'septic'];
const WASTE = ['landfill', 'recycling', 'incinerator'];
const PLACED = [...POWER, ...WATER, ...WASTE];
const ALL = [...PLACED, 'annex-garbageTruck'];

const budgets = readBudgets('.');
const was = readSkylines('.');
const recipes = (await loadRecipes()).filter((r) => ALL.includes(r.id));
const byId = new Map(recipes.map((r) => [r.id, r]));
const designOf = (r: Recipe) => {
  const t = targetOf(r.id)!;
  return makeDesign(r, { kind: t.kind, def: t.def, design: t.design, skyline: skylineOf(r.id, was) });
};
const partsOf = (id: string) => buildRecipe(byId.get(id)!);
/** The least and the most of a list of triangles, along x, y or z. */
const reach = (tris: ArrayLike<number>, axis: number): [number, number] => {
  let [lo, hi] = [Infinity, -Infinity];
  for (let i = axis; i < tris.length; i += 3) {
    lo = Math.min(lo, tris[i]!);
    hi = Math.max(hi, tris[i]!);
  }
  return [lo, hi];
};
/** The same of the corners a model gives a group the game drives, at a distance. */
function group(id: string, name: string, level = TRI_NEAR) {
  const d = designOf(byId.get(id)!);
  const g = DRIVEN_GROUPS.indexOf(name as (typeof DRIVEN_GROUPS)[number]) + 1;
  expect(g, name).toBeGreaterThan(0);
  const [mine, others]: [number[], number[]] = [[], []];
  for (let i = 0; i < d.triGroup.length; i++) {
    if (!(d.triFlags[i]! & level)) continue;
    const to = d.triGroup[i] === g ? mine : others;
    for (let k = 0; k < 3; k++) {
      const v = d.index[i * 3 + k]! * 3;
      to.push(d.positions[v]!, d.positions[v + 1]!, d.positions[v + 2]!);
    }
  }
  return { mine, others };
}

describe('the works that bring light and water and take rubbish away', () => {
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
      if (!r.id.startsWith('annex-')) {
        const def = CIVIC.get(r.id)!;
        expect({ w: r.w, d: r.d }).toEqual({ w: def.w, d: def.d });
      }
      expect(report.triangles).toBeLessThanOrEqual(budgets.get(r.id)!);
      const { sky } = bakeModel(old.file!, old.report).counts;
      expect(designOf(r).counts.sky).toBeLessThanOrEqual(Math.max(SKYLINE_LEAST, sky * SKYLINE_SHARE));
    });

  it('fill the widest of their sites with a few kilobytes, their files the recipes’ own', () => {
    for (const id of ['helioarray', 'nuclear']) {
      const r = byId.get(id)!;
      expect(Math.max(r.w, r.d), r.id).toBeGreaterThan(48);
      expect(JSON.stringify(r).length).toBeLessThan(16_000);
      const file = readFileSync(join(NEXT_MODELS_DIR, `${r.id}.glb`));
      expect(Buffer.from(recipeGlb(r)).equals(file), r.id).toBe(true);
    }
  });

  it('smoke from the tops of their chimneys, and only the dirty ones smoke', () => {
    const stacks: Record<string, number> = { coal: 2, gas: 2, incinerator: 1 };
    for (const id of ALL) {
      const { stacks: smoke } = designOf(byId.get(id)!);
      expect(smoke.length / 3, id).toBe(stacks[id] ?? 0);
      if (id in stacks) expect(CIVIC.get(id)!.airPollution, id).toBeGreaterThan(0);
      const tops = partsOf(id).filter((p) => p.name === 'smoke_stack');
      for (let i = 0; i < smoke.length; i += 3) {
        const [x, y, z] = [smoke[i]!, smoke[i + 1]!, smoke[i + 2]!];
        // At the mouth of a chimney: the middle of its top, and nothing else of the building as high there.
        const own = tops.find((p) => Math.abs(reach(p.tris, 1)[1] - y) < 0.01)!;
        expect(own, `${id}: a chimney ${y} m high`).toBeTruthy();
        const [x0, x1] = reach(own.tris, 0);
        const [z0, z1] = reach(own.tris, 2);
        expect(Math.hypot((x0 + x1) / 2 - x, (z0 + z1) / 2 - z), id).toBeLessThan(0.3);
      }
    }
  });

  it('pile a landfill’s rubbish in the heap the game raises, all of it, standing on the ground', () => {
    for (const level of [TRI_NEAR, TRI_SKY]) {
      const { mine, others } = group('landfill', 'mound', level);
      expect(mine.length / 9).toBeGreaterThan(level === TRI_NEAR ? 1200 : 100);
      const [lo, hi] = reach(mine, 1);
      // Raised from the ground up: what it is scaled about is where it stands.
      expect(lo).toBeGreaterThanOrEqual(0);
      expect(lo).toBeLessThan(0.2);
      expect(hi).toBeGreaterThan(14);
      // Nothing that stays put stands on it, to hang in the air while it is low.
      const [x0, x1] = reach(mine, 0);
      const [z0, z1] = reach(mine, 2);
      for (let i = 0; i < others.length; i += 3) {
        const [x, y, z] = [others[i]!, others[i + 1]!, others[i + 2]!];
        if (y > 5.5) expect(x < x0 || x > x1 || z < z0 || z > z1, `${x}, ${y}, ${z}`).toBe(true);
      }
    }
  });

  it('hang the wind turbine’s sails about one middle, in a group of their own, clear of the mast', () => {
    const { mine } = group('wind', 'rotor');
    const [x0, x1] = reach(mine, 0);
    const [y0, y1] = reach(mine, 1);
    const sails = byId.get('wind')!.pieces.find((u) => u.p === 'util_pinwheel')!;
    const hub = [sails.at[0], sails.at[1] + (sails.o!.h as number)];
    // Its reach is the same on every side of the hub, so it turns on it; and no blade leaves the site.
    let far = 0;
    for (let i = 0; i < mine.length; i += 3)
      far = Math.max(far, Math.hypot(mine[i]! - hub[0]!, mine[i + 1]! - hub[1]!));
    for (const r of [hub[0]! - x0, x1 - hub[0]!, hub[1]! - y0, y1 - hub[1]!]) expect(r).toBeCloseTo(far, 0);
    expect(far).toBeLessThanOrEqual(8);
    expect(y0).toBeGreaterThan(12);
    const mast = reach(partsOf('wind').find((p) => p.name === 'mast')!.tris, 2)[0];
    expect(
      reach(
        partsOf('wind')
          .filter((p) => p.name === 'sail')
          .flatMap((p) => p.tris),
        2,
      )[1],
    ).toBeLessThan(mast + 0.6);
  });

  it('bring the sun to its tower last, in the group that waits for the end of the building', () => {
    for (const level of [TRI_NEAR, TRI_SKY]) {
      const { mine, others } = group('helioarray', 'receiver', level);
      const tower = byId.get('helioarray')!.pieces.find((u) => u.p === 'util_sun_tower')!;
      const h = tower.o!.h as number;
      expect(mine.length / 9).toBeGreaterThan(50);
      expect(reach(mine, 1)[0]).toBeGreaterThan(h - 2);
      // And a tower without it is whole: it ends in a flat top at its own height.
      expect(reach(others, 1)[1]).toBeGreaterThanOrEqual(h);
      expect(reach(others, 1)[1]).toBeLessThan(h + 1);
    }
    // Every mirror looks in and up, and none lights at night.
    const mirrors = partsOf('helioarray').filter((p) => p.name === 'mirror');
    expect(mirrors.length).toBe(4);
    for (const p of mirrors) {
      expect(p.role).toBe('glass');
      for (let i = 0; i < p.tris.length; i += 9) {
        const t = p.tris;
        const [ux, uy, uz] = [t[i + 3]! - t[i]!, t[i + 4]! - t[i + 1]!, t[i + 5]! - t[i + 2]!];
        const [vx, vy, vz] = [t[i + 6]! - t[i]!, t[i + 7]! - t[i + 1]!, t[i + 8]! - t[i + 2]!];
        const [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
        expect(ny).toBeGreaterThan(0);
        expect(nx * t[i]! + nz * t[i + 2]!).toBeLessThan(0);
      }
    }
  });

  it('light up at night as each should', () => {
    const lit = (id: string, name: RegExp) =>
      partsOf(id).filter((p) => (p.role === 'glass' || p.role === 'shop_glass') && name.test(p.name));
    // Fires, flames, the sun and an arcade's bulbs have names the game keeps lit almost every night.
    expect(lit('gas', /lobby/).length).toBeGreaterThan(0);
    expect(lit('helioarray', /lobby/).length).toBeGreaterThan(0);
    expect(lit('incinerator', /lobby/).length).toBeGreaterThan(1);
    for (const id of ['coal', 'incinerator'])
      expect(lit(id, /lobby|door|storefront/).length, id).toBeGreaterThan(0);
    // What is lit close up is lit from afar: one pane at every distance, or a face from afar that is the same
    // window (and so has the same light: `unit`), never a stand-in lit or dark on its own.
    for (const r of recipes) {
      const panes = levelParts(r).filter((p) => p.role === 'glass' || p.role === 'shop_glass');
      const near = panes.filter((p) => p.on === undefined || p.on & TRI_NEAR);
      const windows = new Set(near.flatMap((p) => p.unit ?? []));
      for (const p of panes)
        if (p.name !== 'solar_panel' && !near.includes(p))
          expect(p.rim && windows.has(p.unit!), `${r.id}: ${p.name}`).toBe(true);
    }
    // Panels never do.
    expect(lit('solar', /solar_panel/).length).toBe(10);
    // A window, or the lamp in a lodge, in all but the pipe and the privy.
    for (const id of ALL.filter((id) => !['outflow', 'septic'].includes(id)))
      expect(lit(id, /window_glass/).length, id).toBeGreaterThan(0);
  });

  it('show their water: a tap runs, a wheel lifts it, and it comes out of the works cleaner than it went in', () => {
    const water = (id: string) => partsOf(id).filter((p) => p.role === 'water');
    expect(water('pump').map((p) => p.name)).toEqual(expect.arrayContaining(['stream', 'basin_water']));
    expect(water('riverpump').map((p) => p.name)).toEqual(
      expect.arrayContaining(['bucket_water', 'trough_water']),
    );
    const pools = partsOf('treatment').filter((p) => p.name === 'pool');
    expect(pools.map((p) => p.role).sort()).toEqual(['water', 'water', 'wood']);
    expect(partsOf('treatment').some((p) => p.name === 'suds')).toBe(true);
    // The two by the shore reach the edge of their sites at the back, where the water is.
    for (const id of ['riverpump', 'outflow']) {
      const works = partsOf(id).filter((p) => /slime_pool|bucket$/.test(p.name));
      expect(
        reach(
          works.flatMap((p) => p.tris),
          2,
        )[1],
        id,
      ).toBeGreaterThan(byId.get(id)!.d / 2 - 3);
    }
  });

  it('look clean where they are clean: white, green copper and the city’s flag; the dirty ones fly none', () => {
    const flag = (id: string) => byId.get(id)!.pieces.filter((u) => u.p === 'civ_flag');
    for (const id of ['gas', 'nuclear', 'solar', 'helioarray', 'riverpump', 'treatment']) {
      expect(flag(id).length, id).toBe(1);
      expect(byId.get(id)!.paint?.sign, id).toBe('sunflower');
      expect(byId.get(id)!.paint?.wall, id).toBe('ivory');
      expect(byId.get(id)!.paint?.roof, id).toBe('verdigris');
    }
    for (const id of ['coal', 'outflow', 'landfill', 'incinerator', 'septic']) {
      expect(flag(id).length, id).toBe(0);
      expect(byId.get(id)!.paint?.wall ?? 'larch', id).not.toBe('ivory');
    }
  });

  it('leave room at the back for the bin lorries’ garages, full size, three of them', () => {
    const annex = byId.get('annex-garbageTruck')!;
    for (const id of WASTE) {
      const site = designOf(byId.get(id)!);
      const taken: { x: number; z: number; w: number; d: number }[] = [];
      for (let k = 0; k < 3; k++) {
        const want = annexPlace(site.w, site.d, k);
        const got = clearPlace(site, want, taken);
        expect(got.scale, `${id}, garage ${k + 1}`).toBe(want.scale);
        expect(got.turn, `${id}, garage ${k + 1}`).toBeUndefined();
        expect(Math.hypot(got.x - want.x, got.z - want.z), `${id}, garage ${k + 1}`).toBeLessThan(0.6);
        taken.push({ x: got.x, z: got.z, w: annex.w * got.scale, d: annex.d * got.scale });
      }
    }
  });
});

describe('the shelf of the works’ own pieces', () => {
  const mine = [...PIECES.values()].filter((p) => p.id.startsWith('util_'));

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
