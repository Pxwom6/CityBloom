import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { Color } from 'three';
import { describe, expect, it } from 'vitest';
import { buildModels, MODELS_DIR, NEXT_MODELS_DIR, readBudgets } from '../scripts/lib/modelPipeline';
import { loadRecipes } from '../scripts/kit/recipes';
import { CIVIC } from '../src/data/civic';
import { inspectModel } from '../src/models/check';
import { decodeModels, encodeModels } from '../src/models/codec';
import { makeDesign } from '../src/models/kit/design';
import { recipeGlb } from '../src/models/kit/glb';
import { buildRecipe, readRecipe, RECIPE_LIMITS, triangles, type Recipe } from '../src/models/kit/recipe';
import { targetOf } from '../src/models/spec';
import { nearestPalette } from '../src/render/assets/handmade';
import { PALETTES } from '../src/render/assets/models';

const recipes = await loadRecipes();
const budgets = readBudgets('.');
/**
 * Places in the open air, and halls of glass, with no rooms to light: the least panes each has all the same (a
 * café's, an arch's lamps, a glasshouse's walls).
 */
const OPEN_AIR: Record<string, number> = {
  park_small: 0,
  park_large: 0,
  plaza: 1,
  grandarch: 1,
  convention: 20,
  gardenexpo: 20,
  // The works that are a machine and a keeper's lodge, or no lodge at all.
  wind: 4,
  solar: 6,
  pump: 6,
  riverpump: 6,
  outflow: 0,
  treatment: 6,
  septic: 0,
  landfill: 6,
  recycling: 6,
  'annex-garbageTruck': 2,
  // And those lit by panes of other names: a bus's bands, a hard hat's shopfront, a saucer's ring, a yard's lamp, a
  // signal cabin's, a stand's boxes.
  'annex-busBay': 6,
  busdepot: 12,
  railfreight: 18,
  techpark: 12,
  stadium: 5,
  works: 10,
  skyneedle: 5,
  oilwell: 1,
  // (Under a hard hat too: a ring of glass, and the lamp on the front.)
  digbones: 12,
  // The zoo's enclosures: animals and what they live among, a lantern at two corners, and here and there a house.
  zoo_penguin: 2,
  zoo_kangaroo: 5,
  zoo_turtle: 2,
  zoo_flamingo: 2,
  zoo_lion: 2,
  zoo_monkey: 2,
  zoo_giraffe: 6,
  zoo_echidna: 2,
  zoo_capybara: 7,
  zoo_elephant: 9,
  zoo_koala: 8,
  zoo_panda: 2,
  zoosnacks: 5,
  zoogate: 6,
};

describe('the building recipes', () => {
  it('has the four samples', () => {
    expect(recipes.map((r) => r.id)).toEqual(
      expect.arrayContaining(['C013-2', 'I101-2', 'R013-2', 'R201-2']),
    );
  });

  for (const r of recipes) {
    it(`${r.id} makes the same bytes every time, and the file waiting in the folder`, () => {
      const a = Buffer.from(recipeGlb(r));
      const sent = readRecipe(JSON.parse(JSON.stringify(r)));
      expect(sent.notes).toEqual([]);
      expect(a.equals(Buffer.from(recipeGlb(sent.recipe!)))).toBe(true);
      expect(a.equals(readFileSync(join(NEXT_MODELS_DIR, `${r.id}.glb`)))).toBe(true);
    });

    it(`${r.id} passes the game's check, within its budget`, () => {
      const { report, file } = inspectModel(recipeGlb(r), `${r.id}.glb`, budgets);
      expect(report.errors).toEqual([]);
      // A design with no prompt of its own (C021-3) has its type's budget, as the check gives it.
      expect(report.triangles).toBeLessThanOrEqual(budgets.get(r.id) ?? budgets.get(r.id.split('-')[0]!)!);
      // Something to light up at night: windows, or for a shop or a workshop of one storey its other panes too.
      const panes = file!.parts.filter((p) => p.material === 'glass' || p.material === 'shop_glass');
      if (r.id in OPEN_AIR) expect(panes.length).toBeGreaterThanOrEqual(OPEN_AIR[r.id]!);
      else expect(/^[CI]0/.test(r.id) ? panes.length : report.windows).toBeGreaterThan(5);
      // Small enough to send to a friend.
      expect(JSON.stringify(r).length).toBeLessThan(16_000);
    });
  }
});

describe('a recipe from a stranger', () => {
  const good: Recipe = {
    v: 1,
    id: 'mine',
    name: 'Mine',
    w: 8,
    d: 8,
    pieces: [{ p: 'block', at: [0, 0, 0], o: { w: 6, d: 6, h: 3 } }],
  };

  it('is refused when it is no recipe at all', () => {
    for (const bad of [
      null,
      7,
      'x',
      [],
      {},
      { ...good, v: 2 },
      { ...good, id: '../../etc' },
      { ...good, w: Infinity },
      { ...good, d: 4000 },
      { ...good, w: RECIPE_LIMITS.side + 1 },
      { ...good, pieces: [] },
      { ...good, pieces: 'block' },
      { ...good, pieces: [{ p: 'constructor', at: [0, 0, 0] }] },
      { ...good, pieces: Array.from({ length: RECIPE_LIMITS.uses + 1 }, () => good.pieces[0]) },
      {
        ...good,
        pieces: Array.from({ length: 9 }, () => ({ ...good.pieces[0], row: [40, 1], up: [40, 1] })),
      },
    ])
      expect(readRecipe(bad).recipe, JSON.stringify(bad)?.slice(0, 60)).toBeNull();
  });

  it('loses what the kit does not know and has the rest brought into range', () => {
    const { recipe, notes } = readRecipe({
      ...good,
      name: 'n'.repeat(500),
      paint: { wall: 'javascript', nonsense: 'cream', roof: 'slate' },
      pieces: [
        {
          p: 'block',
          at: [0, 0, 0],
          turn: 99,
          o: { w: 1e9, d: NaN, h: '3', corner: 'bent', __proto__: { h: 9 } },
        },
        { p: 'block', at: [0, null, 0] },
        { p: 'block', at: [400, 0, 0] },
        { p: 'no_such', at: [0, 0, 0] },
        { p: 'block', at: [0, 0, 0], row: [3, 1e12] },
      ],
    });
    expect(notes).toHaveLength(5);
    expect(recipe!.name).toHaveLength(RECIPE_LIMITS.name);
    expect(recipe!.paint).toEqual({ roof: 'slate' });
    expect(recipe!.pieces).toHaveLength(2);
    expect(recipe!.pieces[0]!.o).toMatchObject({ w: 32, d: 6, h: 3, corner: 'square' });
    expect(recipe!.pieces[0]!.turn).toBe(3);
    expect(recipe!.pieces[1]!.row).toEqual([3, RECIPE_LIMITS.side]);
    expect(buildRecipe(recipe!).every((p) => p.tris.every(Number.isFinite))).toBe(true);
  });

  it('is refused where it is too big for the lot it is meant for', () => {
    // A recipe may be as wide as the widest site there is; a friend's house may not.
    const wide = { ...good, id: 'R001', w: 144, d: 112 };
    expect(readRecipe(wide).recipe).not.toBeNull();
    const t = targetOf('R001')!;
    const sent = readRecipe(wide, t);
    expect(sent.recipe).toBeNull();
    expect(sent.notes.join()).toContain(`too big for one of ${t.w} × ${t.d} m`);
    expect(readRecipe({ ...good, w: t.w, d: t.d }, t).recipe).not.toBeNull();
    // Nor may what stands on a lot of the right size reach out of it: the check of its model says so.
    const reaches = readRecipe({
      ...good,
      id: 'R001',
      w: t.w,
      d: t.d,
      pieces: [{ p: 'block', at: [0, 0, 0], o: { w: 32, d: 8, h: 6 } }],
    }).recipe!;
    expect(inspectModel(recipeGlb(reaches), 'R001.glb', new Map()).report.errors.join()).toMatch(
      /lot|outside|wide/,
    );
  });

  it('may be as wide as the widest site in the game, and comes through to the centimetre', () => {
    const widest = Math.max(...[...CIVIC.values()].map((c) => Math.max(c.w, c.d)));
    expect(RECIPE_LIMITS.side).toBe(widest);
    const airport = readRecipe({
      v: 1,
      id: 'airport',
      w: 300,
      d: 130,
      pieces: [
        ...[-1, 1].map((x) => ({ p: 'block', at: [x * 144, 0, 59], o: { w: 12, d: 12, h: 20 } })),
        ...[-1, 1].map((x) => ({ p: 'window', at: [x * 144, 3, 53], row: [3, 3], up: [4, 4] })),
        { p: 'ground', at: [0, 0, 0], o: { w: 32, d: 32, of: 'paving' }, row: [9, 32] },
      ],
    }).recipe!;
    const made = makeDesign(airport, { kind: 'civic', def: 'airport', design: 1 });
    const back = decodeModels(encodeModels([made]))[0]!;
    let off = 0;
    made.positions.forEach((v, i) => (off = Math.max(off, Math.abs(v - back.positions[i]!))));
    expect(off).toBeLessThan(0.005);
    const xs = [...back.positions].filter((_, i) => i % 3 === 0);
    expect([Math.min(...xs), Math.max(...xs)].map((v) => Math.round(v * 100) / 100)).toEqual([-150, 150]);
  });

  it('cannot hold the game up: the largest allowed is made in good time', () => {
    const { recipe } = readRecipe({
      ...good,
      pieces: Array.from({ length: 30 }, () => ({
        p: 'window',
        at: [0, 1, 0],
        o: { bars: 'grid' },
        row: [40, 0.5],
      })),
    });
    const t0 = performance.now();
    const parts = buildRecipe(recipe!);
    expect(performance.now() - t0).toBeLessThan(4000);
    expect(triangles(parts)).toBeGreaterThan(1000);
  });
});

describe('the models waiting for a word', () => {
  it('stand in only when asked, and only for their own', () => {
    const dir = mkdtempSync(join(tmpdir(), 'kit-'));
    try {
      // One with a new model waiting, and one without: every design has its new one now, so the folder of the
      // new ones is a copy that holds the first alone.
      const other = 'R001';
      for (const f of ['R013-2.glb', `${other}.glb`])
        writeFileSync(join(dir, f), readFileSync(join(MODELS_DIR, f)));
      const waiting = join(dir, 'next');
      mkdirSync(waiting);
      writeFileSync(join(waiting, 'R013-2.glb'), readFileSync(join(NEXT_MODELS_DIR, 'R013-2.glb')));
      const model = (b: ReturnType<typeof buildModels>, id: string) => b.models.find((m) => m.id === id)!;
      const from = relative('.', dir);
      const [now, next] = [buildModels('.', from), buildModels('.', from, relative('.', waiting))];
      expect(model(next, other).counts).toEqual(model(now, other).counts);
      expect(model(now, 'R013-2').counts.file).toBe(550);
      expect(model(next, 'R013-2').counts.file).toBe(
        triangles(buildRecipe(recipes.find((r) => r.id === 'R013-2')!)),
      );
      expect(buildModels('.', from).bytes).toEqual(now.bytes);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('bring sunny walls that no earlier model is repainted with', () => {
    let seen = 0;
    for (const f of readdirSync(MODELS_DIR).filter((x) => x.endsWith('.glb'))) {
      const bytes = readFileSync(join(MODELS_DIR, f));
      const json = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString('utf8')) as {
        materials?: { name?: string; pbrMetallicRoughness?: { baseColorFactor?: number[] } }[];
      };
      for (const m of json.materials ?? []) {
        if (m.name !== 'wall' && m.name !== 'wall_alt') continue;
        const [r, g, b] = m.pbrMetallicRoughness?.baseColorFactor ?? [1, 1, 1];
        seen++;
        expect(nearestPalette(m.name, new Color(r, g, b)), `${f} ${m.name}`).not.toBe(PALETTES.sunny);
      }
    }
    expect(seen).toBeGreaterThan(300);
  });
});
