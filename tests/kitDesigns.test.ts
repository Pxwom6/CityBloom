import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { loadRecipes } from '../scripts/kit/recipes';
import { buildDesigns, keyOf, readSkylines, skylineOf } from '../scripts/lib/designPipeline';
import { MODELS_DIR, buildModels, readBudgets } from '../scripts/lib/modelPipeline';
import { bakeModel } from '../src/models/bake';
import { TRI_FAR, TRI_NEAR, TRI_SKY } from '../src/models/baked';
import { inspectModel } from '../src/models/check';
import { decodeModels } from '../src/models/codec';
import { parseGlb, type GlbPart } from '../src/models/glb';
import { kitFile, makeDesign } from '../src/models/kit/design';
import { levelParts, STAND_INS } from '../src/models/kit/distance';
import { recipeGlb } from '../src/models/kit/glb';
import { designBytes, readDesignFile, unpackRecipes } from '../src/models/kit/pack';
import { PIECES } from '../src/models/kit/pieces';
import { buildRecipe, readRecipe, type Recipe } from '../src/models/kit/recipe';
import { stubOf } from '../src/models/kit/stubs';
import { ROLE_INDEX } from '../src/models/roles';
import { appearance, buildHandModel, handmade } from '../src/render/assets/handmade';
import { assets } from '../src/render/assets/registry';
import { Sim } from '../src/sim/sim';

const recipes = await loadRecipes();
const skylines = readSkylines();
const built = buildDesigns(recipes, readBudgets('.'), skylines);
const file = readDesignFile(built.bytes);
const back = unpackRecipes(file);

/** Marks the half metres a triangle covers, seen along the ground: `across` is x (0) or z (2). */
function shade(on: Set<string>, p: number[], q: number[], s: number[], across: number): void {
  const [a, b, c] = [p, q, s].map((v) => [v[across]! * 2, v[1]! * 2]) as [number[], number[], number[]];
  const turn = (i: number[], j: number[], x: number, y: number) =>
    (j[0]! - i[0]!) * (y - i[1]!) - (j[1]! - i[1]!) * (x - i[0]!);
  for (let y = Math.max(0, Math.floor(Math.min(a[1]!, b[1]!, c[1]!))); y < Math.max(a[1]!, b[1]!, c[1]!); y++)
    for (let x = Math.floor(Math.min(a[0]!, b[0]!, c[0]!)); x < Math.max(a[0]!, b[0]!, c[0]!); x++) {
      const at = [turn(a, b, x + 0.5, y + 0.5), turn(b, c, x + 0.5, y + 0.5), turn(c, a, x + 0.5, y + 0.5)];
      if (at.every((v) => v >= 0) || at.every((v) => v <= 0)) on.add(`${x},${y}`);
    }
}

describe('the kit’s buildings, as the game gets them', () => {
  it('are every recipe, all fit for the game', () => {
    expect(built.reports.flatMap((r) => r.errors)).toEqual([]);
    expect(file.id).toEqual(recipes.map((r) => r.id));
  });

  it('are fitted to their skylines’ budgets without making again what hasn’t changed', () => {
    // How often each part’s triangles are worked out: a phone makes over three hundred of these on its first visit.
    class Worked extends Map<GlbPart, [number, number, number, number]> {
      times = 0;
      override set(p: GlbPart, n: [number, number, number, number]) {
        this.times++;
        return super.set(p, n);
      }
    }
    let [times, parts, most] = [0, 0, 0];
    for (const [i, { target, skyline }] of built.designs.entries()) {
      if (i % 8) continue;
      const tally = new Worked();
      makeDesign(back[i]!, { ...target, skyline: skyline || undefined, tally });
      times += tally.times;
      parts += tally.size;
      most = Math.max(most, tally.times / tally.size);
    }
    expect(parts).toBeGreaterThan(1000);
    // (All of them again after every change was 3.8 times each, and up to six; now it is 1.1, and up to 1.4.)
    expect(times / parts).toBeLessThan(1.6);
    expect(most).toBeLessThan(3);
  });

  for (const [i, r] of recipes.entries()) {
    const { target, skyline, key, made } = built.designs[i]!;
    const info = { ...target, skyline: skyline || undefined };

    it(`${r.id} comes out of the file as it went in`, () => {
      expect(back[i]).toEqual({ ...r, name: r.id });
    });

    it(`${r.id} is made on the player’s device into the very bytes the build makes`, () => {
      const bytes = designBytes(back[i]!, info);
      expect(keyOf(bytes)).toBe(key);
      expect(decodeModels(bytes)[0]).toEqual(made);
      // And again: nothing is left over from one design to the next.
      expect(keyOf(designBytes(back[i]!, info))).toBe(key);
    });

    it(`${r.id} is close up what its model file is`, () => {
      const glb = recipeGlb(r);
      const plain = (p: GlbPart) => ({ ...p, node: 0, tris: [...p.tris] });
      expect(kitFile(r, buildRecipe(r)).parts.map(plain)).toEqual(parseGlb(glb).parts.map(plain));
      const { report, file: read } = inspectModel(glb, `${r.id}.glb`, new Map());
      const near = (m: ReturnType<typeof bakeModel>) => {
        const out: string[] = [];
        m.triFlags.forEach((f, t) => {
          if (!(f & TRI_NEAR)) return;
          const at = [0, 1, 2].flatMap((k) => [...m.positions.slice(m.index[t * 3 + k]! * 3).slice(0, 3)]);
          out.push(
            `${m.triRole[t]} ${m.units[m.triUnit[t]! - 1] ?? '-'} ${at.map((v) => v.toFixed(3)).join()}`,
          );
        });
        return out;
      };
      const [device, shop] = [makeDesign(r, info), bakeModel(read!, report)];
      expect(near(device)).toEqual(near(shop));
      expect({ ...device.counts, far: 0, sky: 0 }).toEqual({ ...shop.counts, far: 0, sky: 0 });
      expect([device.trees, device.stacks, device.over, device.h]).toEqual([
        shop.trees,
        shop.stacks,
        shop.over,
        shop.h,
      ]);
    });

    it(`${r.id} is known before it is made: its lot, its size and its paint`, () => {
      const stub = stubOf(file, i, target);
      const { waiting, positions, counts, ...known } = stub;
      expect([waiting, positions.length, counts.near]).toEqual([true, 0, 0]);
      for (const k of ['id', 'kind', 'def', 'design', 'w', 'd', 'h', 'over', 'party', 'colors'] as const)
        expect(known[k], k).toEqual(made[k]);
      for (let look = 0; look < 12; look++)
        for (const across of [1, 2]) {
          const o = { W: made.w * across, D: made.d, seed: look, rank: look, mirror: true };
          expect(appearance(stub, o)).toBe(appearance(made, o));
        }
      // Drawn as it is, it is its bare lot.
      const bare = buildHandModel(stub, { W: r.w, D: r.d, seed: 0, lit: 0.5, mirror: true, base: null });
      expect(bare.pos).toHaveLength(0);
    });

    it(`${r.id} keeps to the triangles a skyline may have for the building it takes the place of`, () => {
      const limit = skylineOf(r.id, skylines);
      expect(limit).toBeGreaterThan(0);
      // (Or is made of nothing but what makes it what it is: its walls, its roof, its outline.)
      const least = makeDesign(r, { ...target, skyline: 1 }).counts.sky;
      expect(made.counts.sky).toBeLessThanOrEqual(Math.max(limit, least));
    });

    it(`${r.id} keeps its outline and its colours on the skyline`, () => {
      // Its shadow on a wall in front of it and on one beside it, in half metres, and what each colour covers.
      const see = (level: number) => {
        const shadows = [new Set<string>(), new Set<string>()] as const;
        const roles = new Map<number, number>();
        made.triFlags.forEach((f, t) => {
          if (!(f & level)) return;
          const [p, q, s] = [0, 1, 2].map((k) => [
            ...made.positions.slice(made.index[t * 3 + k]! * 3).slice(0, 3),
          ]) as [number[], number[], number[]];
          for (const [k, across] of [0, 2].entries()) shade(shadows[k]!, p, q, s, across);
          const u = [q[0]! - p[0]!, q[1]! - p[1]!, q[2]! - p[2]!];
          const w = [s[0]! - p[0]!, s[1]! - p[1]!, s[2]! - p[2]!];
          // (What looks at the ground is never seen.)
          const up = u[2]! * w[0]! - u[0]! * w[2]!;
          if (up < 0 && u[1] === 0 && w[1] === 0) return;
          const a = Math.hypot(u[1]! * w[2]! - u[2]! * w[1]!, up, u[0]! * w[1]! - u[1]! * w[0]!) / 2;
          roles.set(made.triRole[t]!, (roles.get(made.triRole[t]!) ?? 0) + a);
        });
        return { shadows, roles };
      };
      const [near, sky] = [see(TRI_NEAR), see(TRI_SKY)];
      near.shadows.forEach((all, k) => {
        const left = [...all].filter((cell) => sky.shadows[k]!.has(cell)).length / all.size;
        // (The models of before keep 0.96 of theirs on the whole, and 0.7 at the worst.)
        expect(left, k ? 'from beside it' : 'from in front').toBeGreaterThan(0.67);
      });
      // Whatever colour covers a quarter of what stands there is there from afar.
      const flat = new Set(['grass', 'paving', 'asphalt', 'water'].map((g) => ROLE_INDEX.get(g)!));
      const standing = [...near.roles].filter(([k]) => !flat.has(k));
      const all = standing.reduce((s, [, a]) => s + a, 0);
      for (const [k, a] of standing) if (a > all / 4) expect(sky.roles.has(k), `role ${k}`).toBe(true);
    });
  }

  it('pack small', () => {
    // Four alone; the more there are, the less each adds.
    expect(gzipSync(built.bytes, { level: 9 }).length / recipes.length).toBeLessThan(800);
  });

  it('knows the skyline of every model there is', () => {
    for (const r of recipes)
      if (existsSync(join(MODELS_DIR, `${r.id}.glb`))) expect(skylines[r.id]).toBeGreaterThan(0);
    expect(Object.keys(skylines).length).toBeGreaterThanOrEqual(318);
  });
});

/** A building of one piece on a block, or on the ground. */
const alone = (p: string, o?: Recipe['pieces'][number]['o'], y = 0): Recipe =>
  readRecipe({ v: 1, id: 'X1', w: 32, d: 32, pieces: [{ p, at: [0, y, 0], o }] }).recipe!;

describe('a piece from far off', () => {
  it('stands in only for pieces there are', () => {
    for (const id of STAND_INS) expect(PIECES.has(id), id).toBe(true);
  });

  for (const piece of PIECES.values())
    it(`${piece.id} costs no more on the skyline, and stays where it stands`, () => {
      // Its usual settings, and the largest of every size.
      const big = Object.fromEntries(
        Object.entries(piece.params).map(([k, p]) => [
          k,
          p.kind === 'size' || p.kind === 'count' ? p.max : p.def,
        ]),
      );
      for (const o of [undefined, big]) {
        const parts = levelParts(alone(piece.id, o));
        const count = (level: number) =>
          parts.reduce((s, p) => (p.on === undefined || p.on & level ? s + p.tris.length / 9 : s), 0);
        expect(count(TRI_SKY)).toBeLessThanOrEqual(count(TRI_NEAR));
        // A card behind each window, no more, is what the far version may have over the near one.
        const cards = parts.filter((p) => p.name === 'window_card').map((p) => p.tris.length / 9);
        expect(count(TRI_FAR) - count(TRI_NEAR)).toBeLessThanOrEqual(cards.reduce((a, b) => a + b, 0));
        expect(Math.max(0, ...cards)).toBeLessThanOrEqual(8);
        const wide = (level: number) =>
          Math.max(
            0,
            ...parts
              .filter((p) => p.on === undefined || p.on & level)
              .flatMap((p) => p.tris.map((v) => Math.abs(v))),
          );
        expect(wide(TRI_SKY)).toBeLessThanOrEqual(wide(TRI_NEAR) + 0.3);
        // Its file is what it is close up, stand-ins or not.
        const file = levelParts(alone(piece.id, o)).filter((p) => p.on === undefined || p.on & TRI_NEAR);
        expect(file.map((p) => p.tris)).toEqual(buildRecipe(alone(piece.id, o)).map((p) => p.tris));
      }
    });
});

describe('the fade from near to far', () => {
  // Whatever one of the two lacks is speckled with dots there, and bright trim on a wall shows it most.
  const trim: [piece: string, roles: string[], o?: Recipe['pieces'][number]['o']][] = [
    ['window', ['frame', 'glass'], { bars: 'cross' }],
    ['window', ['frame', 'glass'], { top: 'round', w: 0.75, bars: 'grid' }],
    ['round_window', ['frame', 'glass']],
    ['ribbon', ['frame', 'glass'], { runs: 3 }],
    ['bay', ['frame', 'glass']],
    ['taper_window', ['frame', 'glass'], { bars: 'cross' }],
    ['gable_window', ['frame', 'glass']],
    ['door', ['frame', 'door', 'shop_glass']],
    ['door', ['frame', 'door', 'shop_glass'], { top: 'round', leaves: 2, w: 2 }],
    ['roll_door', ['frame', 'door']],
    ['clock', ['accent', 'trim', 'door']],
    ['porch', ['trim']],
    ['veranda', ['trim'], { rail: 'open' }],
    ['chimney', ['metal'], { pots: 2 }],
  ];
  for (const [id, roles, o] of trim)
    it(`leaves nothing of a ${id}’s ${roles.join(', ')} behind ${o ? JSON.stringify(o) : ''}`, () => {
      // (Clear of the ground: a clock reaches as far below its middle as above.)
      const recipe = alone(id, o, PIECES.get(id)!.sits === 'wall' ? 2 : 0);
      const made = makeDesign(recipe, { kind: 'zoned', def: 'X', design: 1 });
      for (const role of roles) {
        /** How far left, right, down and up what is drawn in this colour reaches. */
        const reach = (level: number) => {
          const at = [Infinity, -Infinity, Infinity, -Infinity];
          made.triFlags.forEach((f, t) => {
            if (!(f & level)) return;
            // (A window's glass and its frame may be one face, the frame painted round the glass.)
            const [of, tx, tz, along, up, half, tall] = made.rims?.[(made.triRim?.[t] ?? 0) - 1] ?? [];
            const within = (v: number, mid: number, by: number) => Math.min(mid + by, Math.max(mid - by, v));
            if (
              of === undefined
                ? made.triRole[t] !== ROLE_INDEX.get(role as never)
                : !['glass', 'frame'].includes(role)
            )
              return;
            for (let k = 0; k < 3; k++) {
              const p = made.positions.slice(made.index[t * 3 + k]! * 3);
              let [x, y] = [p[0]!, p[1]!];
              if (of !== undefined && role === 'glass') {
                const s = x * tx! + p[2]! * tz!;
                x += (within(s, along!, half!) - s) * tx!;
                y = within(y, up!, tall!);
              }
              at[0] = Math.min(at[0]!, x);
              at[1] = Math.max(at[1]!, x);
              at[2] = Math.min(at[2]!, y);
              at[3] = Math.max(at[3]!, y);
            }
          });
          return at;
        };
        const [near, far] = [reach(TRI_NEAR), reach(TRI_FAR)];
        // (A frame reaches out of a slanting wall by as much as it stands out of it.)
        near.forEach((v, k) => expect(Math.abs(far[k]! - v), `${role}, side ${k}`).toBeLessThan(0.15));
      }
    });
});

describe('the skyline’s budget', () => {
  const tower: Recipe = readRecipe({
    v: 1,
    id: 'X2',
    w: 24,
    d: 24,
    pieces: [
      // (A plinth as wide as all of it, so that no fitting makes its outline.)
      { p: 'block', at: [0, 0, 0], o: { w: 23, d: 23, h: 3 } },
      { p: 'block', at: [0, 0, 0], o: { w: 16, d: 16, h: 20 } },
      { p: 'gable_roof', at: [0, 20, 0], o: { w: 16, d: 16, rise: 4 } },
      { p: 'window', at: [0, 4, -8], o: { w: 2, h: 2 }, row: [4, 3.5], up: [4, 4] },
      { p: 'duct', at: [8, 6, 0], turn: 6, o: { size: 3, out: 3, up: 3 } },
      { p: 'heap', at: [0, 3, 10], o: { w: 6, d: 3, h: 3 } },
      { p: 'turret', at: [-9, 3, 0], o: { r: 1.5, h: 5, skin: 'trim' } },
    ],
  }).recipe!;
  const target = { kind: 'zoned' as const, def: 'X', design: 1 };
  const roles = (m: ReturnType<typeof makeDesign>) =>
    new Set([...m.triRole].filter((_, t) => m.triFlags[t]! & TRI_SKY));

  it('leaves out what shows least for what it costs, and never its walls and roof', () => {
    const has = (m: ReturnType<typeof makeDesign>, r: string) => roles(m).has(ROLE_INDEX.get(r)!);
    const free = makeDesign(tower, target);
    const all = ['metal', 'accent', 'trim', 'glass'] as const;
    for (const r of ['wall', 'roof', ...all]) expect(has(free, r), r).toBe(true);
    // As it loses ever more of it, triangle by triangle, down to those two.
    const last = new Map<string, number>();
    const bare = makeDesign(tower, { ...target, skyline: 1 }).counts.sky;
    for (let skyline = free.counts.sky; skyline >= bare; skyline -= 1) {
      const m = makeDesign(tower, { ...target, skyline });
      expect(m.counts.sky).toBeLessThanOrEqual(skyline);
      expect([has(m, 'wall'), has(m, 'roof')], `at ${skyline}`).toEqual([true, true]);
      for (const r of all) if (has(m, r)) last.set(r, skyline);
    }
    expect(all.map((r) => has(makeDesign(tower, { ...target, skyline: bare }), r))).toEqual(
      all.map(() => false),
    );
    // A duct of many small faces is gone long before the windows, big and dark on the wall, two triangles each.
    expect(last.get('metal')!).toBeGreaterThan(last.get('glass')!);
    const tight = makeDesign(tower, { ...target, skyline: free.counts.sky - 10 });
    // Close up and from the next street nothing changes.
    expect([tight.counts.near, tight.counts.far]).toEqual([free.counts.near, free.counts.far]);
  });

  it('never leaves a lid floating over what it lay on', () => {
    const tank = readRecipe({
      v: 1,
      id: 'X3',
      w: 16,
      d: 16,
      pieces: [
        { p: 'block', at: [0, 0, 0], o: { w: 14, d: 14, h: 12 } },
        { p: 'water_tank', at: [0, 12, 0], o: { r: 2.25, h: 3.25, legs: 0 } },
        { p: 'reel', at: [4, 12, 4], o: {} },
        { p: 'window', at: [-5, 2, -7], row: [4, 3.5], up: [3, 3.25] },
      ],
    }).recipe!;
    const free = makeDesign(tank, target).counts.sky;
    for (let skyline = free; skyline > 10; skyline -= 3) {
      const m = makeDesign(tank, { ...target, skyline });
      /** The heights something on the roof is drawn at, in quarters of a metre. */
      const at = new Set<number>();
      m.triFlags.forEach((f, t) => {
        if (!(f & TRI_SKY)) return;
        const y = [0, 1, 2].map((k) => m.positions[m.index[t * 3 + k]! * 3 + 1]!);
        for (let q = Math.floor(Math.min(...y) * 4); q <= Math.max(...y) * 4; q++) at.add(q);
      });
      const top = Math.max(...at);
      for (let q = 12 * 4; q < top; q++) expect(at.has(q), `${q / 4} m up at ${skyline}`).toBe(true);
    }
  });

  it('gives room only to what is not drawn plainer already, and never for what holds something up', () => {
    // The port: a lighthouse's striped shaft under its lamp, and piles of boxes, each one great box from far off.
    const port = makeDesign(
      recipes.find((r) => r.id === 'seaport')!,
      {
        kind: 'civic',
        def: 'seaport',
        design: 1,
        skyline: skylineOf('seaport', skylines),
      },
    );
    const seen = (level: number, x0: number, x1: number, z0: number, z1: number) => {
      const at = new Set<number>();
      let n = 0;
      port.triFlags.forEach((f, t) => {
        if (!(f & level)) return;
        const v = [0, 1, 2].map((k) => [0, 1, 2].map((c) => port.positions[port.index[t * 3 + k]! * 3 + c]!));
        const [x, z] = [0, 2].map((c) => (v[0]![c]! + v[1]![c]! + v[2]![c]!) / 3);
        if (x! < x0 || x! > x1 || z! < z0 || z! > z1) return;
        const y = v.map((q) => q[1]!);
        if (Math.max(...y) > 1) n++;
        for (let q = Math.floor(Math.min(...y)); q <= Math.max(...y); q++) at.add(q);
      });
      return { at, n };
    };
    const shaft = seen(TRI_SKY, 82, 96, 27, 41).at;
    for (let y = 1; y < 34; y++) expect(shaft.has(y), `the lighthouse, ${y} m up`).toBe(true);
    // Four piles in a row: a box each, not the thirty they are made of.
    const [far, sky] = [TRI_FAR, TRI_SKY].map((l) => seen(l, -87, -69, -9, 23).n);
    expect(far).toBeGreaterThan(150);
    expect(sky).toBeLessThanOrEqual(48);
  });
});

describe('a window from afar', () => {
  const target = { kind: 'zoned' as const, def: 'X', design: 1 };
  const role = (r: string) => ROLE_INDEX.get(r)!;

  it('is its glass and its frame in one face, whichever way its wall looks', () => {
    for (const turn of [0, 2, 4, 6]) {
      const r = readRecipe({
        v: 1,
        id: 'X4',
        w: 32,
        d: 32,
        pieces: [{ p: 'window', at: [3, 5, -4], turn, o: { w: 1.5, h: 2 } }],
      }).recipe!;
      const m = makeDesign(r, target);
      const far = [...m.triFlags.keys()].filter((t) => m.triFlags[t]! & TRI_FAR);
      expect(far.length).toBe(2);
      expect(far.map((t) => m.triRole[t])).toEqual([role('glass'), role('glass')]);
      const [of, tx, tz, along, up, half, tall, outer, inner] = m.rims![m.triRim![far[0]!]! - 1]!;
      expect(of).toBe(role('frame'));
      // Where it says the glass is, the glass close up is.
      const glass = [...m.triFlags.keys()].filter(
        (t) => m.triFlags[t]! & TRI_NEAR && m.triRole[t] === role('glass'),
      );
      const [across, high]: [number[], number[]] = [[], []];
      for (const t of glass)
        for (let k = 0; k < 3; k++) {
          const [x, y, z] = m.positions.slice(m.index[t * 3 + k]! * 3) as unknown as [number, number, number];
          across.push(x * tx! + z * tz!);
          high.push(y);
        }
      expect(Math.min(...across)).toBeCloseTo(along! - half!, 2);
      expect(Math.max(...across)).toBeCloseTo(along! + half!, 2);
      expect(Math.min(...high)).toBeCloseTo(up! - tall!, 2);
      expect(Math.max(...high)).toBeCloseTo(up! + tall!, 2);
      expect(outer).toBeGreaterThanOrEqual(0);
      expect(inner).toBeGreaterThan(0);
      // And close up it is drawn as before: nothing there is painted on.
      m.triFlags.forEach((f, t) => {
        if (f & TRI_NEAR) expect(m.triRim![t]).toBe(0);
      });
    }
  });

  it('keeps its own shape where it isn’t square', () => {
    const m = makeDesign(alone('window', { top: 'round' }, 2), target);
    expect(m.rims).toBeUndefined();
    const drawn = new Set([...m.triRole].filter((_, t) => m.triFlags[t]! & TRI_FAR));
    expect([drawn.has(role('glass')), drawn.has(role('frame'))]).toEqual([true, true]);
  });
});

describe('the skyline of a real city', () => {
  // A design may have far more triangles than the old one it takes the place of; what counts is what cities wear:
  // the same city, with every building in the old models and in these (a lot may wear another design than it did).
  const before = buildModels('.', MODELS_DIR).models;
  const skylineIn = (sim: Sim, models: typeof before): number => {
    handmade.set(models);
    const sky = new Map(models.map((m) => [m.id, m.counts.sky]));
    let total = 0;
    for (const b of sim.state.buildings.values()) {
      const m = assets.zonedDesign(b.def, b.w, b.d, b.variant);
      if (m) total += sky.get(m.id)! * Math.max(1, Math.round((b.w * 8) / m.w));
    }
    handmade.set([]);
    return total;
  };
  for (const save of ['public/demo.citybloom', 'Saves/Town20k.citybloom'])
    it(`${save} costs little more than it did`, () => {
      const sim = Sim.fromSave(JSON.parse(gunzipSync(readFileSync(save)).toString('utf8')));
      const was = skylineIn(sim, before);
      const is = skylineIn(
        sim,
        built.designs.map((d) => d.made),
      );
      expect(was).toBeGreaterThan(100_000);
      expect(is / was).toBeLessThan(1.35);
    });
});
