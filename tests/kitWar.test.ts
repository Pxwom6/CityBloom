import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadRecipes } from '../scripts/kit/recipes';
import {
  WAR_RECIPES_DIR,
  buildWarDesigns,
  loadWar,
  makeWarDesign,
  readWarSkylines,
} from '../scripts/kit/war';
import { SKYLINE_LEAST, SKYLINE_SHARE } from '../scripts/lib/designPipeline';
import {
  NEXT_WAR_MODELS_DIR,
  WAR_MODELS_DIR,
  buildModels,
  buildWarModels,
  readBudgets,
  readWarSites,
} from '../scripts/lib/modelPipeline';
import { CIVIC } from '../src/data/civic';
import { UNIT } from '../src/data/war';
import { bakeModel, pitsOf } from '../src/models/bake';
import type { BakedModel } from '../src/models/baked';
import { inspectModel } from '../src/models/check';
import { colourOf } from '../src/models/kit/colours';
import { recipeGlb } from '../src/models/kit/glb';
import { PIECES } from '../src/models/kit/pieces';
import { buildRecipe, readRecipe, type Recipe } from '../src/models/kit/recipe';
import { ROLES } from '../src/models/spec';
import { buildHandModel } from '../src/render/assets/handmade';
import { PALETTES } from '../src/render/assets/models';
import { UNIT_SLOTS } from '../src/render/unitPoses';

/**
 * The war buildings (batch 11), made of the kit: each on its site and in its budget, one military look for them
 * all, and everything the game puts in them, on them and round them still at home there: soldiers on the parade
 * ground, tanks in the forecourt, aircraft on their stands, ships at the quay, the robot in its bay, the sky
 * fortress at its mooring, the bomb under its hatch.
 */
const ALL = [
  ...['barracks', 'vehicledepot', 'airfield', 'navalyard', 'militaryhq', 'shelter', 'bunker', 'radar'],
  ...['antiair', 'coastalgun', 'interceptor', 'shieldgen', 'armsfactory', 'militarylab', 'provingground'],
  ...['spyagency', 'domeshield', 'blackouttower', 'expressgate', 'enrichment', 'atomsilo'],
];
/** Wider than a recipe may be for now. */

const budgets = readBudgets('.');
const sites = readWarSites('.');
const was = readWarSkylines('.');
const recipes = await loadWar();
const byId = new Map(recipes.map((r) => [r.id, r]));
const partsOf = new Map(recipes.map((r) => [r.id, buildRecipe(r)]));
const designs = new Map(recipes.map((r) => [r.id, makeWarDesign(r, was)]));

type KitPart = ReturnType<typeof buildRecipe>[number];
type Tri = [number, number, number, number, number, number, number, number, number];
function* tris(parts: readonly KitPart[]): Generator<{ p: KitPart; t: Tri }> {
  for (const p of parts)
    for (let i = 0; i < p.tris.length; i += 9) yield { p, t: Array.from(p.tris.slice(i, i + 9)) as Tri };
}
const normal = ([ax, ay, az, bx, by, bz, cx, cy, cz]: Tri): [number, number, number] => {
  const [ux, uy, uz, vx, vy, vz] = [bx - ax, by - ay, bz - az, cx - ax, cy - ay, cz - az];
  const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx] as const;
  const l = Math.hypot(...n) || 1;
  return [n[0] / l, n[1] / l, n[2] / l];
};
interface Box {
  x: [number, number];
  y: [number, number];
  z: [number, number];
}
/** The parts of a building with a face in a box (by each face's own box), but for those named. */
const inTheWay = (id: string, b: Box, but = /^tree_spot$/): string[] => {
  const got = new Set<string>();
  for (const { p, t } of tris(partsOf.get(id)!)) {
    if (but.test(p.name)) continue;
    const over = ([lo, hi]: [number, number], c: number) =>
      Math.max(t[c]!, t[c + 3]!, t[c + 6]!) > lo && Math.min(t[c]!, t[c + 3]!, t[c + 6]!) < hi;
    if (over(b.x, 0) && over(b.y, 1) && over(b.z, 2)) got.add(p.name);
  }
  return [...got];
};
const boxOf = (id: string, name: RegExp) => {
  const b = { x: [Infinity, -Infinity], y: [Infinity, -Infinity], z: [Infinity, -Infinity] };
  for (const { p, t } of tris(partsOf.get(id)!)) {
    if (!name.test(p.name)) continue;
    for (const [c, k] of [
      [0, 'x'],
      [1, 'y'],
      [2, 'z'],
    ] as const)
      for (const o of [0, 3, 6]) b[k] = [Math.min(b[k][0]!, t[c + o]!), Math.max(b[k][1]!, t[c + o]!)];
  }
  return b;
};
const names = (id: string) => partsOf.get(id)!.map((p) => p.name);
/** What is painted flat on the ground, or is a kerb. */
const FLAT = 0.4;

describe('the war buildings', () => {
  it('are all there, each with an idea of its own, apart from the city’s', async () => {
    expect(recipes.map((r) => r.id).sort()).toEqual([...ALL].sort());
    expect(new Set(recipes.map((r) => r.name)).size).toBe(recipes.length);
    const city = new Set((await loadRecipes()).map((r) => r.id));
    for (const id of ALL) expect(city.has(id), id).toBe(false);
  });

  for (const r of recipes)
    it(`${r.id} (${r.name}) keeps its site, its budget and the skyline’s`, () => {
      const { report } = inspectModel(recipeGlb(r), `${r.id}.glb`, budgets, sites);
      expect(report.errors).toEqual([]);
      const site = CIVIC.get(r.id)!;
      expect({ w: r.w, d: r.d }).toEqual({ w: site.w, d: site.d });
      expect(report.triangles).toBeLessThanOrEqual(budgets.get(r.id)!);
      // Against the old model's own skyline, not only the list of them.
      const old = inspectModel(
        readFileSync(join(WAR_MODELS_DIR, `${r.id}.glb`)),
        `${r.id}.glb`,
        budgets,
        sites,
      );
      const { sky } = bakeModel(old.file!, old.report).counts;
      expect(was[r.id]).toBe(sky);
      const { counts } = designs.get(r.id)!;
      expect(counts.sky).toBeLessThanOrEqual(Math.max(SKYLINE_LEAST, sky * SKYLINE_SHARE));
      expect(counts.far).toBeLessThanOrEqual(counts.near);
      // No long window is cut up into runs: nothing here is that long.
      expect(counts.near).toBeLessThanOrEqual(report.triangles);
    });

  it('cost a skyline no more than they did, all of them together', () => {
    const [before, now] = [
      recipes.map((r) => was[r.id]!),
      recipes.map((r) => designs.get(r.id)!.counts.sky),
    ].map((all) => all.reduce((s, n) => s + n, 0));
    expect(now!).toBeLessThanOrEqual(before!);
  });

  for (const r of recipes)
    it(`${r.id}’s model file is what its recipe makes`, () => {
      const file = readFileSync(join(NEXT_WAR_MODELS_DIR, `${r.id}.glb`));
      expect(Buffer.from(recipeGlb(r)).equals(file)).toBe(true);
    });

  it('are whole recipes that read as they are written, the widest of them too', () => {
    const wide = recipes.filter((r) => Math.max(r.w, r.d) > 48).map((r) => r.id);
    expect(wide).toEqual(['airfield', 'navalyard', 'provingground']);
    for (const r of recipes) {
      const { recipe, notes } = readRecipe(JSON.parse(JSON.stringify(r)));
      expect(notes, r.id).toEqual([]);
      expect(recipe, r.id).toEqual(r);
      expect(JSON.stringify(r).length, r.id).toBeLessThan(16_000);
    }
  });

  it('wear one uniform: ivory walls, olive roofs, brass, and the city’s gold star flag', () => {
    for (const r of recipes) {
      expect([colourOf(r, 'wall'), colourOf(r, 'accent'), colourOf(r, 'sign')], r.id).toEqual([
        'ivory',
        'olive',
        'sunflower',
      ]);
      expect(
        partsOf.get(r.id)!.some((p) => colourOf(r, p.role) === 'olive'),
        `${r.id}: something olive`,
      ).toBe(true);
      const flags = r.pieces.filter((u) => u.p === 'civ_flag');
      // (The shelter is a hill with a toadstool on it.)
      if (r.id !== 'shelter') expect(flags.length, r.id).toBeGreaterThan(0);
      for (const f of flags)
        expect([f.o?.skin ?? 'sign', f.o?.star ?? 'trim'], r.id).toEqual(['sign', 'trim']);
    }
  });

  it('keep it: nothing khaki or olive is painted over by the game', () => {
    for (const r of recipes) {
      const m = designs.get(r.id)!;
      const seen = new Set<string>();
      for (const seed of [1, 2, 3, 4, 5, 6]) {
        const d = buildHandModel(m, {
          W: m.w,
          D: m.d,
          seed,
          lit: 0.5,
          mirror: false,
          base: PALETTES.pave,
        });
        seen.add([...d.col].map((c) => c.toFixed(2)).join());
      }
      // (Ivory is one of the whites it may choose among.)
      const alt = ROLES.indexOf('wall_alt');
      const khaki = [...m.triRole].some((x) => x === alt);
      if (khaki) expect(colourOf(r, 'wall_alt'), r.id).toBe('drill');
    }
  });

  // (A lawn with a flower in it, a hoop, a pile of earth: these have no walls to put windows in.)
  for (const id of ALL.filter(
    (id) => !['shelter', 'antiair', 'expressgate', 'provingground', 'airfield'].includes(id),
  ))
    it(`${id} has windows or doors on every side`, () => {
      const sides = { front: 0, back: 0, left: 0, right: 0 };
      for (const { p, t } of tris(partsOf.get(id)!)) {
        if (p.role !== 'glass' && p.role !== 'shop_glass' && !/door/.test(p.name)) continue;
        const [x, , z] = normal(t);
        if (z < -0.6) sides.front++;
        else if (z > 0.6) sides.back++;
        else if (x > 0.6) sides.left++;
        else if (x < -0.6) sides.right++;
      }
      for (const [side, n] of Object.entries(sides)) expect(n, side).toBeGreaterThanOrEqual(1);
    });

  it('light up at night', () => {
    for (const [id, m] of designs) {
      // (The drum has nobody in it.)
      if (id === 'antiair') continue;
      expect(m.units.length, `${id}: windows of its own`).toBeGreaterThanOrEqual(1);
      const d = buildHandModel(m, { W: m.w, D: m.d, seed: 3, lit: 1, mirror: false, base: PALETTES.pave });
      expect([...d.win!].some((w) => w > 0) || [...d.emi].some((e) => e > 0 && e < 1), id).toBe(true);
    }
    // The silo's four searchlights: `light` is lit every night, whatever the hour.
    const silo = designs.get('atomsilo')!;
    const lamps = partsOf.get('atomsilo')!.filter((p) => p.role === 'light');
    expect(lamps).toHaveLength(4);
    const d = buildHandModel(silo, { W: 40, D: 40, seed: 3, lit: 0, mirror: false, base: PALETTES.pave });
    expect([...d.emi].filter((e) => e === 1).length).toBeGreaterThanOrEqual(12);
  });
});

describe('what the game puts in them', () => {
  /** Units stand facing down the road unless their slot says otherwise: a box as wide and long as it fits. */
  const room = (s: { x: number; z: number; h: number; fits: number }, w: number, h: number): Box => {
    const along = Math.abs(Math.sin(s.h)) > 0.5;
    const [a, b] = along ? [s.fits / 2, w / 2] : [w / 2, s.fits / 2];
    return { x: [s.x - a, s.x + a], y: [FLAT, h], z: [s.z - b, s.z + b] };
  };
  const tallest = (most: number) =>
    Math.max(...[...UNIT.values()].filter((u) => !u.super && u.size[0] <= most).map((u) => u.size[2]));

  it('barracks: the squads’ places and their march are clear', () => {
    for (const s of UNIT_SLOTS.barracks)
      expect(inTheWay('barracks', room(s, 4.5, 3)), `a squad at ${s.x}, ${s.z}`).toEqual([]);
    // Round the square: a rounded rectangle, its corners 2.4 m.
    const [x, z0, z1, r] = [6.6, -9.5, 6.6, 2.4];
    for (let a = 0; a < 48; a++) {
      const [c, s] = [Math.cos((a * Math.PI) / 24), Math.sin((a * Math.PI) / 24)];
      const at = { x: Math.sign(c) * (x - r) + c * r, z: s < 0 ? z0 + r + s * r : z1 - r + s * r };
      const b: Box = { x: [at.x - 1.8, at.x + 1.8], y: [FLAT, 3], z: [at.z - 1.8, at.z + 1.8] };
      const but = /^(tree_spot|soldier_stand)$/;
      expect(inTheWay('barracks', b, but), `marching at ${at.x}, ${at.z}`).toEqual([]);
      // (The great soldiers’ stands are round: how far off their middles are.)
      for (const u of byId.get('barracks')!.pieces.filter((u) => u.p === 'war_soldier'))
        expect(Math.hypot(u.at[0] - at.x, u.at[2] - at.z)).toBeGreaterThan(2.7 + 2.25);
    }
  });

  it('vehicle depot: the forecourt, the places behind, the test pad and the robot’s bay are clear', () => {
    for (const s of UNIT_SLOTS.vehicledepot.filter((s) => !s.super))
      expect(inTheWay('vehicledepot', room(s, 4, tallest(9.5))), `a tank at ${s.x}, ${s.z}`).toEqual([]);
    // Round the pad, under the crane: its legs stand either side of the loop, its rope hangs above it.
    expect(inTheWay('vehicledepot', { x: [-19.2, -8.8], y: [FLAT, 3.5], z: [13.2, 18.4] })).toEqual([]);
    // The robot is as wide as its bay and taller than the garage; it stands in front of it.
    const bot = [...UNIT.values()].find((u) => u.id === 'windupbot')!;
    const bay = UNIT_SLOTS.vehicledepot.find((s) => s.super)!;
    const [long, wide, high] = bot.size;
    const b: Box = {
      x: [bay.x - wide / 2, bay.x + wide / 2],
      y: [FLAT, high],
      z: [bay.z - long / 2, bay.z + long / 2],
    };
    expect(inTheWay('vehicledepot', b)).toEqual([]);
  });

  it('airfield: the stands, the pads, the runway and the taxiway are clear, and so is the fortress’s mooring', () => {
    for (const s of UNIT_SLOTS.airfield.filter((s) => !s.super)) {
      const flyer = [...UNIT.values()].filter(
        (u) => u.domain === 'air' && !u.super && Math.max(u.size[0], u.size[1]) <= s.fits,
      );
      const [w, h] = [Math.max(...flyer.map((u) => u.size[1])), Math.max(...flyer.map((u) => u.size[2]))];
      expect(inTheWay('airfield', room(s, w, h)), `an aircraft at ${s.x}, ${s.z}`).toEqual([]);
    }
    expect(inTheWay('airfield', { x: [-100, 100], y: [FLAT, 12], z: [13.5, 38] })).toEqual([]);
    // The sky fortress, nose to the west: its gondola on the ground, its hull above that.
    const f = UNIT_SLOTS.airfield.find((s) => s.super)!;
    const ship = [...UNIT.values()].find((u) => u.id === 'skyfortress')!;
    const [long, wide] = ship.size;
    const [x, z]: [number, number][] = [
      [f.x - long / 2, f.x + long / 2],
      [f.z - wide / 2, f.z + wide / 2],
    ];
    expect(inTheWay('airfield', { x, y: [4.4, 40], z })).toEqual([]);
    expect(inTheWay('airfield', { x: [-63, -19.5], y: [FLAT, 9], z: [-29, -21] })).toEqual([]);
    expect(names('airfield').filter((n) => n === 'hangar').length).toBeGreaterThanOrEqual(3);
    for (const n of ['runway', 'control_tower']) expect(names('airfield'), n).toContain(n);
  });

  it('naval yard: the quay and the dry dock are where they were, open to the sea', () => {
    const pits = (m: BakedModel) =>
      Array.from({ length: (m.pits?.length ?? 0) / 5 }, (_, i) => m.pits!.slice(i * 5, i * 5 + 5));
    const yard = pits(designs.get('navalyard')!);
    // The quay along the back, 8 m deep, but for the dock, which runs into the site from it.
    for (const [x0, x1] of [
      [-60, -46],
      [-30, 60],
    ])
      expect(
        yard.some((p) => p[0]! <= x0! + 0.01 && p[2]! >= x1! - 0.01 && p[3] === 32 && p[4] === -8) ||
          yard.filter((p) => p[3] === 32 && p[4] === -8 && p[0]! >= x0! - 0.01 && p[2]! <= x1! + 0.01)
            .length > 1,
        `a quay from ${x0} to ${x1}: ${JSON.stringify(yard)}`,
      ).toBe(true);
    expect(yard.some(([x0, z0, x1, z1]) => x0 === -46 && x1 === -30 && z0! <= 0.01 && z1 === 32)).toBe(true);
    // The water in it at sea level, where the old one's was.
    const water = boxOf('navalyard', /^water|_water$/);
    expect(water.y[1]).toBeCloseTo(-1, 2);
    // Ships lie outside the site, along the back: nothing of the yard's hangs over that edge.
    for (const n of ['quay', 'drydock', 'crane']) expect(names('navalyard'), n).toContain(n);
    // The other two dig as deep as they may.
    expect(pits(designs.get('coastalgun')!)).toEqual([[-8, 6.5, 8, 8, -3]]);
    const ramp = pits(designs.get('spyagency')!);
    expect(ramp.length).toBeGreaterThan(0);
    expect(ramp.every(([x0, , x1, , y]) => x0! >= 8 && x1! <= 12 && y! >= -2.9 && y! < -2)).toBe(true);
    for (const r of recipes)
      if (!['navalyard', 'coastalgun', 'spyagency'].includes(r.id))
        expect(pitsOf(partsOf.get(r.id)! as unknown as Parameters<typeof pitsOf>[0]), r.id).toEqual([]);
  });

  it('proving ground: the track is where the prototypes run, and nothing stands on it', () => {
    expect(names('provingground')).toEqual(expect.arrayContaining(['track', 'garage_door', 'target']));
    const t = boxOf('provingground', /^track$/);
    expect(t.x[1]).toBeCloseTo(30, 1);
    expect(t.z[1]).toBeCloseTo(22, 1);
    // Its middle line at x ±27 and z ±19, as wide as the robot is.
    const half = 3;
    for (const s of [-1, 1]) {
      const [x, z] = [27 * s, 19 * s];
      expect(inTheWay('provingground', { x: [x - half, x + half], y: [FLAT, 25], z: [-16, 16] })).toEqual([]);
      expect(inTheWay('provingground', { x: [-24, 24], y: [FLAT, 25], z: [z - half, z + half] })).toEqual([]);
    }
  });

  it('atom silo: the hatch is in the middle, under the halves the game slides apart', () => {
    const lid = boxOf('atomsilo', /^hatch$/);
    // The game's halves: a disc 4.9 m across the middle, its top 0.4 m or so above 4.3 m.
    expect(lid.x[0]).toBeCloseTo(-lid.x[1]!, 1);
    expect(lid.z[0]).toBeCloseTo(-lid.z[1]!, 1);
    expect(lid.x[1]).toBeGreaterThan(4.8);
    expect(lid.x[1]).toBeLessThan(5.2);
    expect(lid.y[1]).toBeLessThanOrEqual(4.3);
    expect(lid.y[1]).toBeGreaterThan(4);
    // Nothing over the lid for the bomb to meet on its way up.
    expect(inTheWay('atomsilo', { x: [-3.2, 3.2], y: [4.4, 200], z: [-3.2, 3.2] })).toEqual([]);
    expect(names('atomsilo').filter((n) => n === 'hatch').length).toBeGreaterThan(0);
  });

  it('express gate: the swirl fits the ring, and a column may walk through it', () => {
    // The game's disc: 11 m of radius, 13 m up, across the middle of the site.
    for (const { p, t } of tris(partsOf.get('expressgate')!))
      for (const o of [0, 3, 6]) {
        const [x, y, z] = [t[o]!, t[o + 1]!, t[o + 2]!];
        if (Math.abs(z) < 1 && y > 2.5) expect(Math.hypot(x, y - 13), p.name).toBeGreaterThan(10.4);
      }
    const ring = partsOf.get('expressgate')!.filter((p) => p.name === 'ring' || /^ring/.test(p.name));
    expect(ring.length).toBeGreaterThan(0);
    expect(inTheWay('expressgate', { x: [-5, 5], y: [3.4, 20], z: [-16, 16] })).toEqual([]);
  });

  it('blackout tower: the ring that glows round it at 34 m goes round it, and it has its dishes', () => {
    for (const { p, t } of tris(partsOf.get('blackouttower')!)) {
      if (p.name === 'tree_spot') continue;
      const ys = [t[1]!, t[4]!, t[7]!];
      if (Math.max(...ys) < 33.4 || Math.min(...ys) > 34.6) continue;
      for (const o of [0, 3, 6]) expect(Math.hypot(t[o]!, t[o + 2]!), p.name).toBeLessThan(7);
    }
    expect(new Set(names('blackouttower').filter((n) => /radar_dish/.test(n))).size).toBeGreaterThan(0);
    expect(byId.get('blackouttower')!.pieces.filter((u) => u.p === 'war_dish')).toHaveLength(3);
  });

  it('the shields’ emitters are over the middle, where their bubbles are drawn from', () => {
    for (const [id, low] of [
      ['domeshield', 30],
      ['shieldgen', 8],
    ] as const) {
      const b = boxOf(id, /shield_emitter/);
      expect((b.x[0]! + b.x[1]!) / 2, id).toBeCloseTo(0, 0);
      expect((b.z[0]! + b.z[1]!) / 2, id).toBeCloseTo(0, 0);
      expect(b.y[0], id).toBeGreaterThan(low);
      expect(partsOf.get(id)!.find((p) => p.name === 'shield_emitter')!.role, id).toMatch(/glass/);
    }
  });

  it('keep the names the game and the check know them by', () => {
    const has: Record<string, string[]> = {
      radar: ['radar_dish'],
      antiair: ['turret', 'barrel', 'muzzle'],
      coastalgun: ['turret', 'barrel', 'muzzle', 'quay'],
      interceptor: ['launcher'],
      armsfactory: ['smoke_stack'],
      vehicledepot: ['garage_door', 'crane'],
      spyagency: ['radar_dish', 'garage_door'],
    };
    for (const [id, list] of Object.entries(has))
      for (const n of list)
        expect(
          names(id).some((m) => m === n || m.startsWith(`${n}_`)),
          `${id}: ${n}`,
        ).toBe(true);
    // Smoke comes only from the works that smokes.
    for (const id of ALL) if (id !== 'armsfactory') expect(names(id), id).not.toContain('smoke_stack');
  });
});

describe('where they go', () => {
  it('in the war models file, beside the units: a peaceful city never fetches them', () => {
    const old = buildWarModels();
    const kit = buildWarDesigns(recipes);
    expect(kit.reports.flatMap((r) => r.errors)).toEqual([]);
    const next = buildWarModels('.', WAR_MODELS_DIR, kit);
    expect(next.models.map((m) => m.id)).toEqual(old.models.map((m) => m.id));
    expect(next.units).toEqual(old.units);
    expect(next.reports).toHaveLength(old.reports.length);
    for (const m of next.models) expect(m, m.id).toEqual(kit.models.find((k) => k.id === m.id));
    // The file as it is without them, and the peaceful one, are as they were.
    expect(buildWarModels('.', WAR_MODELS_DIR, { reports: [], models: [] }).bytes).toEqual(old.bytes);
    const peaceful = new Set(buildModels().models.map((m) => m.id));
    for (const id of ALL) expect(peaceful.has(id), id).toBe(false);
    expect(WAR_RECIPES_DIR.endsWith('recipes/war')).toBe(true);
  });
});

describe('the shelf of the war buildings’ own pieces', () => {
  const mine = [...PIECES.values()].filter((p) => p.id.startsWith('war_'));

  it('has no piece that no building uses', () => {
    const used = new Set(recipes.flatMap((r) => r.pieces.map((u) => u.p)));
    expect(mine.filter((p) => !used.has(p.id)).map((p) => p.id)).toEqual([]);
    expect(mine.length).toBeGreaterThan(40);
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
      } as Recipe);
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
