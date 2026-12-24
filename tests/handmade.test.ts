import { readFileSync } from 'node:fs';
import { Color } from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { bakeModel, TRI_GROUND, TRI_NEAR, UNIT_BAND, UNIT_DARK, type BakedModel } from '../src/models/bake';
import { groundLift, inspectModel } from '../src/models/check';
import { decodeModels, encodeModels } from '../src/models/codec';
import { loadRecipes } from '../scripts/kit/recipes';
import { readBudgets } from '../scripts/lib/modelPipeline';
import { makeDesign } from '../src/models/kit/design';
import { GROUND_FLOOR, targetOf } from '../src/models/spec';
import {
  SURF_CAR,
  SURF_GRASS,
  rimCode,
  rimColour,
  rimShape,
  type ModelData,
} from '../src/render/assets/builder';
import {
  BASE_TOP,
  HandmadeModels,
  buildHandModel,
  clearPlace,
  handmade,
  nearestPalette,
} from '../src/render/assets/handmade';
import { PALETTES } from '../src/render/assets/models';
import { VARIANTS, annexPlace, assets } from '../src/render/assets/registry';
import { Arrays, appendModel } from '../src/render/modelMerge';

const budgets = readBudgets();
const bake = (id: string): BakedModel => {
  const { report, file } = inspectModel(
    readFileSync(`tests/fixtures/models/good/${id}.glb`),
    `${id}.glb`,
    budgets,
  );
  return bakeModel(file!, report);
};
// As the game gets them: through the packed file.
const M = Object.fromEntries(
  decodeModels(
    encodeModels(
      ['R103', 'R001', 'R201', 'I021', 'police', 'coal', 'landfill', 'convention', 'annex-patrolWing'].map(
        bake,
      ),
    ),
  ).map((m) => [m.id, m]),
) as Record<string, BakedModel>;

const kit = async (id: string): Promise<BakedModel> => {
  const [r] = await loadRecipes([id]);
  const t = targetOf(id)!;
  return makeDesign(r!, { kind: t.kind, def: t.def, design: t.design });
};

const tris = (m: ModelData) => m.pos.length / 9;
const opts = (W: number, D: number, seed = 0) => ({
  W,
  D,
  seed,
  lit: 0.58,
  mirror: true,
  base: PALETTES.pave,
});
/** Vertex extents (of what stands above the lot base, if `above`). */
function box(m: ModelData, above = false) {
  const b = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  for (let i = 0; i < m.pos.length; i += 3) {
    if (above && m.pos[i + 1]! <= BASE_TOP + 0.001) continue;
    for (let k = 0; k < 3; k++) {
      b.min[k] = Math.min(b.min[k]!, m.pos[i + k]!);
      b.max[k] = Math.max(b.max[k]!, m.pos[i + k]!);
    }
  }
  return b;
}
/** The colour a copy's front wall is painted: that of the biggest face looking at the road, by x range. */
function wallColour(m: ModelData, x0: number, x1: number): string {
  // (Unpacked each time they are asked for: once is enough.)
  const { nrm, col } = m;
  let best = '';
  let bestArea = 0;
  for (let t = 0; t < m.pos.length; t += 9) {
    const x = (m.pos[t]! + m.pos[t + 3]! + m.pos[t + 6]!) / 3;
    const y = Math.min(m.pos[t + 1]!, m.pos[t + 4]!, m.pos[t + 7]!);
    if (x < x0 || x > x1 || y < 3.5 || nrm[t + 2]! > -0.9) continue;
    const ux = m.pos[t + 3]! - m.pos[t]!;
    const uy = m.pos[t + 4]! - m.pos[t + 1]!;
    const vx = m.pos[t + 6]! - m.pos[t]!;
    const vy = m.pos[t + 7]! - m.pos[t + 1]!;
    const area = Math.abs(ux * vy - uy * vx) / 2;
    if (area <= bestArea) continue;
    bestArea = area;
    // The upper corner's colour (the foot of a wall is darkened).
    const top = [0, 3, 6].reduce((a, k) => (m.pos[t + k + 1]! > m.pos[t + a + 1]! ? k : a), 0);
    best = [0, 1, 2].map((c) => col[t + top + c]!.toFixed(3)).join(',');
  }
  return best;
}

describe('a hand-made model on a lot', () => {
  it('stands three abreast on a 24 m lot, each copy painted differently', () => {
    const m = buildHandModel(M.R103!, opts(24, 24));
    const b = box(m);
    // Three 8 m copies across the lot (their cornices and window boxes overhang a little).
    expect(b.min[0]).toBeGreaterThan(-12.7);
    expect(b.min[0]).toBeLessThan(-12);
    expect(b.max[0]).toBeGreaterThan(12);
    // 16 m deep on a 24 m lot: at the front, its steps and awning inside the lot, a yard behind.
    const up = box(m, true);
    expect(up.min[2]).toBeCloseTo(-12 + 0.3, 1);
    expect(up.max[2]).toBeLessThan(12 - 5);
    // The lot base covers the whole lot and reaches down to hide a slope.
    expect([b.min[2], b.max[2], b.min[1]]).toEqual([-12, 12, -5]);
    const paint = [wallColour(m, -12, -4), wallColour(m, -4, 4), wallColour(m, 4, 12)];
    expect(paint.every((p) => p !== '')).toBe(true);
    expect(paint[0]).not.toBe(paint[1]);
    expect(paint[1]).not.toBe(paint[2]);
    // Brick stays brick: every copy's walls are from the brick palette.
    const brick = PALETTES.brick.map((c) => [c.r, c.g, c.b].map((v) => v.toFixed(3)).join(','));
    for (const p of paint) expect(brick).toContain(p);
    expect(m.hand).toBe('R103');
    expect(m.height).toBeCloseTo(25.8, 1);
  });

  it('marks the cars parked in the yard behind it, so snow only dusts them', () => {
    const cars = (yard?: 'C') => {
      let n = 0;
      for (let seed = 0; seed < 6; seed++)
        for (const e of buildHandModel(M.R103!, { ...opts(24, 24, seed), yard }).emi) if (e === SURF_CAR) n++;
      return n;
    };
    // Each car is two open-bottomed boxes: 20 triangles.
    expect(cars('C')).toBeGreaterThan(0);
    expect(cars('C') % 60).toBe(0);
    expect(cars()).toBe(0);
  });

  it('puts a garden shed with a pitched roof and a door behind a house', () => {
    const lids = new Set<string>();
    for (let seed = 0; seed < VARIANTS; seed++) {
      const m = buildHandModel(M.R001!, { ...opts(8, 24, seed), base: PALETTES.grass, yard: 'R' });
      // What stands at the back of the lot, close up and from afar.
      const at = (d: ModelData) => {
        const { pos, nrm, col } = d;
        const found: { up: number; side: number; front: boolean; colour: string }[] = [];
        for (let t = 0; t < pos.length; t += 9) {
          const y = Math.min(pos[t + 1]!, pos[t + 4]!, pos[t + 7]!);
          const top = Math.max(pos[t + 1]!, pos[t + 4]!, pos[t + 7]!);
          if (Math.min(pos[t + 2]!, pos[t + 5]!, pos[t + 8]!) < 9 || top < BASE_TOP + 0.5) continue;
          const colour = [0, 1, 2].map((k) => col[t + k]!.toFixed(2)).join();
          found.push({ up: nrm[t + 1]!, side: nrm[t]!, front: nrm[t + 2]! < -0.9 && y < 1, colour });
        }
        return found;
      };
      const [near, far] = [at(m), at(m.far!)];
      for (const shed of [near, far]) {
        // Two slopes, one each way, and no flat lid: snow would make that the colour of the ground.
        expect(shed.filter((f) => f.up > 0.3 && f.side > 0.3).length, `${seed}`).toBe(2);
        expect(shed.filter((f) => f.up > 0.3 && f.side < -0.3).length, `${seed}`).toBe(2);
        expect(shed.filter((f) => f.up > 0.95)).toEqual([]);
      }
      // The door looks at the house, in a colour the boards aren't.
      expect(new Set(near.filter((f) => f.front).map((f) => f.colour)).size).toBeGreaterThan(1);
      expect(far.length).toBeLessThan(near.length);
      lids.add(near.find((f) => f.up > 0.3)!.colour);
    }
    // Not the same shed in every garden.
    expect(lids.size).toBeGreaterThan(2);
  });

  it('drops the windows a neighbour in the row hides, and keeps the outer ones', () => {
    const one = buildHandModel(M.R103!, opts(8, 16));
    const two = buildHandModel(M.R103!, opts(16, 16));
    const three = buildHandModel(M.R103!, opts(24, 24));
    // Base: 10 triangles. A lone copy keeps both side walls' windows.
    const alone = tris(one) - 10;
    expect(alone).toBe(M.R103!.counts.near);
    // Each join hides one side of each of the two copies that meet.
    const perSide = (2 * alone - (tris(two) - 10)) / 2;
    expect(perSide).toBeGreaterThan(150);
    expect(tris(three) - 10).toBe(3 * alone - 4 * perSide);
    // Two abreast on a 16 m lot, centred: nothing to spare in depth.
    const b = box(two);
    expect(b.min[0]).toBeLessThan(-8);
    expect(b.max[0]).toBeGreaterThan(8);
    // Nothing of a window is left on the shared wall (x = 0), but the outer walls keep theirs.
    const sideGlass = (m: ModelData, at: number) => {
      let n = 0;
      for (let t = 0; t < m.pos.length; t += 9)
        if (m.win![t / 3] && [0, 3, 6].every((k) => Math.abs(Math.abs(m.pos[t + k]!) - at) < 0.3)) n++;
      return n;
    };
    expect(sideGlass(two, 0)).toBe(0);
    expect(sideGlass(two, 8.16)).toBeGreaterThan(50);
  });

  it('mirrors copies without turning them inside out', () => {
    let mirrored = 0;
    for (let seed = 0; seed < VARIANTS; seed++) {
      const m = buildHandModel(M.R103!, opts(8, 16, seed));
      const { nrm, col } = m;
      // The door is left of centre as drawn; mirrored, right of it.
      let doorX = 0;
      let n = 0;
      const door = new Color(...M.R103!.colors[7]!);
      for (let t = 0; t < m.pos.length; t += 9)
        if (Math.abs(col[t]! / 0.78 - door.r) < 0.12 && m.pos[t + 1]! < 3.2 && nrm[t + 2]! < -0.9) {
          doorX += m.pos[t]!;
          n++;
        }
      if (n && doorX / n > 0) mirrored++;
      // Roof tops still look up, and the front wall still looks at the road.
      for (let t = 0; t < m.pos.length; t += 9) {
        const flat = Math.abs(nrm[t + 1]!) > 0.99;
        if (flat && m.pos[t + 1]! > 18.8 && m.pos[t + 1]! < 19 && Math.abs(m.pos[t]!) < 3)
          expect(nrm[t + 1]!).toBeGreaterThan(0);
      }
    }
    expect(mirrored).toBeGreaterThan(1);
    expect(mirrored).toBeLessThan(VARIANTS - 1);
  });

  it('is as tall before it is painted as it turns out to be', () => {
    for (const m of Object.values(M))
      for (const deep of [m.d, m.d + 8]) {
        const look = buildHandModel(m, opts(m.w, deep, 1));
        const told = look.height;
        expect(told).toBeCloseTo(box(look).max[1]!, 4);
        expect(look.far!.height).toBe(told);
      }
  });

  it('has a far and a skyline version in the same paint', () => {
    const m = buildHandModel(M.R201!, opts(16, 24, 3));
    expect(m.far && m.sky).toBeTruthy();
    expect(tris(m.far!)).toBeLessThan(tris(m) * 0.65);
    expect(tris(m.sky!)).toBeLessThan(tris(m.far!));
    expect(m.far!.height).toBe(m.height);
    const colours = (x: ModelData) => {
      const s = new Set<string>();
      const { pos, col } = x;
      for (let i = 0; i < pos.length; i += 3)
        if (pos[i + 1]! > 3.2 && x.emi[i / 3] === 0 && !x.win![i / 3])
          s.add([0, 1, 2].map((c) => col[i + c]!.toFixed(3)).join(','));
      return s;
    };
    const near = colours(m);
    for (const c of colours(m.far!)) expect(near.has(c)).toBe(true);
    for (const c of colours(m.sky!)) expect(near.has(c)).toBe(true);
    // Each has the plinth's sides: without them a lot on a slope showed its edge going as the skyline took over.
    expect(box(m.far!).min[1]).toBe(-5);
    expect(box(m.sky!).min[1]).toBe(-5);
    // Every window that lights is in every version, under the same number (the unlit strips
    // between a long band's runs are left out of the skyline).
    const lights = (x: ModelData) => new Set([...x.win!].filter((w) => w && m.winChance![w - 1]! > 0));
    expect([...lights(m.sky!)].sort()).toEqual([...lights(m)].sort());
    expect([...lights(m.far!)].sort()).toEqual([...lights(m)].sort());
  });

  it('never lights the strips between the runs of a long band', () => {
    // The convention centre's long glass is lit in runs; between two runs, glass that stays dark
    // whatever the hour.
    const m = buildHandModel(M.convention!, { ...opts(M.convention!.w, M.convention!.d), lit: 1 });
    const strips = M.convention!.units.indexOf(UNIT_DARK) + 1;
    expect(strips).toBeGreaterThan(0);
    expect(m.winChance![strips - 1]).toBe(0);
    const out = new Arrays(false);
    appendModel(out, m, 0, 0, 0, 0, false, undefined, 7);
    let strip = 0;
    for (let i = 0; i < out.n; i++)
      if (m.win![i] === strips) {
        strip++;
        expect(out.glow(i)).toBe(0);
      }
    expect(strip).toBeGreaterThan(0);
    // Every run lights at a chance of 1.
    const runs = [...M.convention!.units].filter((k) => k === UNIT_BAND).length;
    expect([...m.winChance!].filter((c) => c === 1).length).toBeGreaterThanOrEqual(runs);
  });

  it('face the way they stand, whichever way their street runs', async () => {
    // (A round porch and a round roof, whose sides look every way there is.)
    for (const id of ['C012-2', 'convention']) {
      const m = buildHandModel(await kit(id), opts(24, 24, 3));
      const { nrm } = m.packed!;
      const off = new Set<string>();
      for (let deg = 0; deg < 360; deg++) {
        const out = new Arrays(false);
        const yaw = (deg * Math.PI) / 180;
        appendModel(out, m, 0, 0, 0, yaw);
        const face = out.geometry().getAttribute('face').array;
        for (let t = 0; t < out.n; t += 3) {
          const [x, z] = [nrm[t * 3]!, nrm[t * 3 + 2]!];
          const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
          const [dx, dz] = [face[t * 4]! - (x * c + z * s), face[t * 4 + 2]! - (z * c - x * s)];
          if (Math.max(Math.abs(dx), Math.abs(dz)) > 1) off.add(`${x} ${z} at ${deg}`);
        }
      }
      expect([...off], id).toEqual([]);
    }
  });

  it('go into a block straight from their packed numbers as they do corner by corner', async () => {
    const [w, d] = [24, 24];
    const near = buildHandModel(M.R103!, opts(w, d));
    // (A kit building from afar has windows drawn with their frames.)
    const framed = buildHandModel(await kit('R103-2'), opts(24, 24, 3)).far!;
    expect(framed.pane).toBeTruthy();
    for (const m of [near, near.far!, near.sky!, framed]) {
      const { pos, nrm, col, emi, win, winChance, shade, pane, rim, height } = m;
      const loose: ModelData = { pos, nrm, col, emi, win, winChance, shade, pane, rim, height };
      expect(m.packed).toBeTruthy();
      const [quick, slow] = [m, loose].map((x) => {
        const out = new Arrays(true, true);
        appendModel(out, m, 1, 2, 3, 0, false, undefined, 5);
        appendModel(out, x, 310.5, 21, -77, 0.7, false, 40, 12, -9);
        return out.geometry();
      });
      expect(quick!.userData.casters).toBe(slow!.userData.casters);
      for (const name of ['position', 'face', 'paint', 'pane', 'clipY']) {
        const [a, b] = [quick, slow].map((g) => g!.getAttribute(name).array);
        expect(a!.length, name).toBe(b!.length);
        // (A normal unpacked and packed again may round the other way.)
        const slack = name === 'face' ? 1 : 0;
        let off = 0;
        for (let i = 0; i < a!.length; i++) off = Math.max(off, Math.abs(a![i]! - b![i]!));
        expect(off, name).toBeLessThanOrEqual(slack);
      }
    }
  });

  it('each copy of a building lights its own windows, the same ones every time', () => {
    const m = buildHandModel(M.R103!, opts(24, 24));
    // 64 windows and a shopfront in each of three copies.
    expect(m.winChance).toHaveLength(65 * 3);
    expect([...m.winChance!].filter((c) => Math.abs(c - 0.9) < 1e-6)).toHaveLength(3);
    const lit = (seed: number, look: boolean | number = false) => {
      const out = new Arrays(false);
      appendModel(out, m, 0, 0, 0, 0, look, undefined, seed);
      const on = new Set<number>();
      for (let i = 0; i < out.n; i++) if (m.win![i] && out.glow(i) > 0) on.add(m.win![i]!);
      return on;
    };
    const a = lit(101);
    const b = lit(102);
    expect([...lit(101)]).toEqual([...a]);
    expect([...a]).not.toEqual([...b]);
    // About 58 % of the windows that are there (those on the row's party walls aren't).
    const there = new Set([...m.win!].filter((w) => w > 0)).size;
    expect(there).toBe(195 - 4 * 17);
    for (const s of [a, b]) {
      expect(s.size).toBeGreaterThan(there * 0.42);
      expect(s.size).toBeLessThan(there * 0.74);
    }
    // Lit panes glow at 0.6 to 1; an abandoned building is dark.
    expect(lit(101, true).size).toBe(0);
    expect(lit(101, 0.8).size).toBe(0);
  });

  it('packs a vertex into 28 bytes and loses nothing the eye would miss', () => {
    const out = new Arrays(false);
    const turn = Math.sqrt(0.5);
    out.push(1234.5, 6.25, -77, 0, turn, -turn, 0.25, 0.5, 1, SURF_GRASS, 0);
    out.push(1, 2, 3, 1, 0, 0, 0, 0.001, 0.2, 0.9, 0);
    out.frame(0, 32767, rimCode(0.8, 0.8, 0.7, rimShape(0.2, 0.06)));
    const g = out.geometry();
    const names = ['position', 'face', 'paint', 'pane'];
    expect(names.map((k) => g.getAttribute(k).count)).toEqual([2, 2, 2, 2]);
    const bytes = names.reduce((s, k) => s + (g.getAttribute(k).array as Uint8Array).byteLength, 0);
    expect(bytes / 2).toBe(28);
    expect([out.at(0), out.at(1)]).toEqual([
      [1234.5, 6.25, -77],
      [1, 2, 3],
    ]);
    const [face, paint, pane] = [g.getAttribute('face'), g.getAttribute('paint'), g.getAttribute('pane')];
    [0, turn, -turn].forEach((v, k) => expect(face.getComponent(0, k)).toBeCloseTo(v, 1));
    expect(Math.abs(out.glow(0) - SURF_GRASS)).toBeLessThan(0.02);
    expect(Math.abs(out.glow(1) - 0.9)).toBeLessThan(0.02);
    expect(paint.getX(0)).toBeCloseTo(0.25, 4);
    expect(paint.getY(1)).toBeCloseTo(0.001, 4);
    // Only the second is in a window drawn with its frame.
    expect([pane.getX(0), pane.getY(0), pane.getY(1)]).toEqual([0, 0, 1]);
    const code = Math.round(paint.getW(1) * 65535);
    const [r, , b] = rimColour(code);
    expect(Math.abs(r - 0.8)).toBeLessThan(0.07);
    expect(Math.abs(b - 0.7)).toBeLessThan(0.07);
    expect(code >> 12).toBe(rimShape(0.2, 0.06));
  });

  it('plants the game trees where the model marks them, wherever the copy stands', () => {
    const plain = buildHandModel(M.R001!, { ...opts(8, 16), mirror: false });
    expect(plain.trees).toHaveLength(3);
    const [x, y, z] = plain.trees!;
    expect(Math.abs(x!)).toBeLessThan(4);
    expect(y).toBeCloseTo(0.05, 1);
    expect(z!).toBeGreaterThan(4);
    // On a deeper lot the cottage is at the front: its tree moves with it.
    const deep = buildHandModel(M.R001!, { ...opts(8, 24), mirror: false });
    expect(deep.trees![2]).toBeCloseTo(z! - 4, 5);
    // The lot's own grass shows behind it, tagged to follow the seasons.
    const lawn = buildHandModel(M.R001!, { ...opts(8, 24), base: PALETTES.grass, mirror: false });
    expect(lawn.emi[0]).toBe(SURF_GRASS);
    // Mirrored copies carry their trees across.
    const xs = new Set<string>();
    for (let seed = 0; seed < VARIANTS; seed++)
      xs.add(buildHandModel(M.R001!, opts(8, 16, seed)).trees![0]!.toFixed(2));
    expect([...xs].sort()).toEqual([(-x!).toFixed(2), x!.toFixed(2)].sort());
  });
});

describe('palettes', () => {
  it('repaints from the palette nearest the model colour, and leaves its own colours alone', () => {
    expect(nearestPalette('wall', new Color('#a85a44'))).toBe(PALETTES.brick);
    expect(nearestPalette('wall', new Color('#f3e3c3'))).toBe(PALETTES.wallsR);
    expect(nearestPalette('wall', new Color('#ffffff'))).toBe(PALETTES.wallsRich);
    expect(nearestPalette('wall_alt', new Color('#c9c4ba'))).toBe(PALETTES.wallsI);
    expect(nearestPalette('roof', new Color('#5b6470'))).toBe(PALETTES.roofs);
    expect(nearestPalette('awning', new Color('#d9534f'))).toBe(PALETTES.awnings);
    expect(nearestPalette('sign', new Color('#ffcf3f'))).toBe(PALETTES.signs);
    // A fire-engine red wall isn't in any wall palette: it stays as drawn.
    expect(nearestPalette('wall', new Color('#d01010'))).toBeNull();
    // Roles the game doesn't repaint have no palette.
    expect(nearestPalette('trim', new Color('#fbf8f1'))).toBeNull();
  });
});

describe('which buildings wear a hand-made model', () => {
  it('a design fits a lot as wide as it, twice or three times as wide, and no shallower', () => {
    const t = M.R103!;
    expect(HandmadeModels.fits(t, 8, 16)).toBe(true);
    expect(HandmadeModels.fits(t, 16, 16)).toBe(true);
    expect(HandmadeModels.fits(t, 24, 24)).toBe(true);
    expect(HandmadeModels.fits(t, 32, 32)).toBe(false);
    expect(HandmadeModels.fits(t, 12, 16)).toBe(false);
    expect(HandmadeModels.fits(t, 8, 8)).toBe(false);
    expect(HandmadeModels.fits(M.R201!, 16, 24)).toBe(true);
    expect(HandmadeModels.fits(M.R201!, 16, 16)).toBe(false);
    expect(HandmadeModels.fits(M.R201!, 24, 24)).toBe(false);
  });

  it('uses only hand-made looks where two designs fit, and mixes one with the generator', () => {
    const h = new HandmadeModels();
    const looks = (n: number) => {
      h.set(Array.from({ length: n }, (_, i) => ({ ...M.R103!, design: i + 1, id: `R103-${i + 1}` })));
      return Array.from({ length: VARIANTS }, (_, look) => h.zoned('R103', 24, 24, look)?.design ?? 0);
    };
    expect(looks(1)).toEqual([1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0]);
    expect(looks(2)).toEqual([1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2]);
    // Each design's looks in turn: its paint, then mirrored.
    expect(Array.from({ length: VARIANTS }, (_, look) => h.rank('R103', 24, 24, look))).toEqual([
      0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5,
    ]);
    expect(looks(3)).toEqual([1, 2, 3, 1, 2, 3, 1, 2, 3, 1, 2, 3]);
    expect(looks(4).every((d) => d > 0)).toBe(true);
    // A lot no design fits is generated.
    expect(h.zoned('R103', 8, 8, 0)).toBeNull();
    expect(h.zoned('R102', 24, 24, 0)).toBeNull();
  });
});

describe('the asset registry with hand-made models', () => {
  beforeAll(() => handmade.set(Object.values(M)));

  it('gives zoned buildings hand-made and generated looks, never the same model twice for one key', () => {
    const hand = assets.zoned('R103', 3, 3, 0);
    expect(hand.hand).toBe('R103');
    expect(hand.far && hand.sky && hand.win).toBeTruthy();
    expect(assets.zoned('R103', 3, 3, 0)).toBe(hand);
    const gen = assets.zoned('R103', 3, 3, 1);
    expect(gen.hand).toBeUndefined();
    // A generated look has its distant versions too (M28), its windows lit as drawn (no per-copy lighting).
    expect(gen.far && gen.sky).toBeTruthy();
    expect(gen.win).toBeUndefined();
    // A type with no model, or a lot its model doesn't fit: generated.
    expect(assets.zoned('R102', 2, 3, 0).hand).toBeUndefined();
    expect(assets.zoned('R201', 2, 2, 0).hand).toBeUndefined();
    expect(assets.zoned('R201', 2, 3, 0).hand).toBe('R201');
    // Two hand-made looks of one type differ in paint.
    expect(assets.zoned('R103', 3, 3, 2).col).not.toEqual(hand.col);
  });

  it("raises the landfill's mound as it fills", () => {
    const top = (fill: number) => {
      const m = assets.civic('landfill', 0, fill);
      let y = 0;
      // The heap is in the middle of the site; its buildings are along the front.
      for (let i = 0; i < m.pos.length; i += 3)
        if (m.pos[i + 2]! > -8 && Math.abs(m.pos[i]!) < 16) y = Math.max(y, m.pos[i + 1]!);
      return y;
    };
    expect(top(0)).toBeLessThan(2);
    expect(top(0.5)).toBeGreaterThan(5);
    expect(top(0.5)).toBeLessThan(9);
    expect(top(1)).toBeGreaterThan(12.5);
    expect(assets.civic('landfill', 0, 1).hand).toBe('landfill');
    // Its height (what picking and icons go by) is the heap's, as full as it is.
    expect(assets.civic('landfill', 0, 0).height).toBeLessThan(8);
    expect(assets.civic('landfill', 0, 1).height).toBeGreaterThan(12.5);
  });

  it('sends smoke from the tops of the smoke stacks', () => {
    const m = assets.civic('coal', 0);
    expect(m.stacks).toHaveLength(6);
    expect(m.stacks![1]).toBeGreaterThan(48);
    // A civic site isn't mirrored: the stacks stay at the back right, as the prompt puts them.
    for (const v of [0, 1, 2, 3]) {
      const s = assets.civic('coal', v).stacks!;
      expect(s[0]).toBeGreaterThan(5);
      expect(s[2]).toBeGreaterThan(5);
    }
  });

  it('raises a big project stage by stage inside its hoarding, and finishes it whole', () => {
    const done = assets.civic('convention', 0);
    const h = M.convention!.h;
    expect(done.hand).toBe('convention');
    expect(done.height).toBeCloseTo(h, 1);
    expect(done.trees!.length).toBeGreaterThan(0);
    // Model triangles (not the cranes'): tallest point of anything in a role colour below the cut.
    const raised = [0, 1, 2].map((stage) => assets.civic('convention', 0, 0, [], stage));
    for (const [stage, m] of raised.entries()) {
      // Cranes stand over the site.
      expect(m.height).toBeGreaterThan(30);
      // A building cut off part-way is open at the top, so its walls are drawn from inside too.
      expect(tris(m)).toBeLessThan(tris(done) * 2 + 400);
      // Nothing lit, no smoke; trees only once the grounds are laid.
      expect(m.win!.every((w) => w === 0)).toBe(true);
      expect(m.stacks).toHaveLength(0);
      expect(m.trees!.length > 0).toBe(stage === 2);
      expect(m.far && m.sky).toBeTruthy();
    }
    // More of the building each stage.
    const built = (m: ModelData) => {
      let n = 0;
      for (let i = 1; i < m.pos.length; i += 3)
        if (m.pos[i]! > 3 && m.pos[i]! <= h * 0.78 && Math.abs(m.pos[i - 1]!) < 40) n++;
      return n;
    };
    expect(built(raised[0]!)).toBeLessThan(built(raised[1]!));
    expect(built(raised[1]!)).toBeLessThan(built(raised[2]!));
  });

  it('tells apart how looks appear: the same design and paint on a deeper lot looks the same', () => {
    handmade.set([M.R001!, { ...M.R001!, design: 2, id: 'R001-2' }]);
    // The cottage (8 × 16 m) on its own lot and on a deeper one: the same look appears the same.
    for (let look = 0; look < VARIANTS; look++)
      expect(assets.zonedAppearance('R001', 1, 3, look)).toBe(assets.zonedAppearance('R001', 1, 2, look));
    // Every look of the type on a lot differs, and none is generated.
    const seen = new Set(Array.from({ length: VARIANTS }, (_, l) => assets.zonedAppearance('R001', 1, 2, l)));
    expect(seen.size).toBe(VARIANTS);
    for (let look = 0; look < VARIANTS; look++)
      expect(assets.zoned('R001', 1, 2, look).hand).toMatch(/^R001/);
    // A generated look is its own.
    expect(assets.zonedAppearance('R002', 2, 2, 0)).not.toBe(assets.zonedAppearance('R002', 2, 2, 1));
    handmade.set(Object.values(M));
  });

  it("lifts a model's own ground clear of the lot base, all of it alike", () => {
    // The narrow villa (batch 2) lays its lawn at 1 cm and its paths at 4 cm: under and level
    // with the game's lot base (4 cm), where they hid or flickered.
    const { report, file } = inspectModel(
      readFileSync('tests/fixtures/models/good/R013-2.glb'),
      'R013-2.glb',
      budgets,
    );
    expect(report.warnings.join(' ')).toMatch(/lawns and paving lie 0\.01 m up.*lifts them 0\.04 m/);
    const v = bakeModel(file!, report);
    const heights = new Set<number>();
    for (let t = 0; t < v.triFlags.length; t++) {
      if (!(v.triFlags[t]! & TRI_GROUND)) continue;
      for (let k = 0; k < 3; k++) {
        const y = v.positions[v.index[t * 3 + k]! * 3 + 1]!;
        expect(y).toBeGreaterThanOrEqual(GROUND_FLOOR - 0.001);
        heights.add(Math.round(y * 100));
      }
    }
    // The lawn at 5 cm and the paths still 3 cm above it.
    expect(Math.min(...heights)).toBe(5);
    expect(heights.has(8)).toBe(true);
    // A model whose ground already lies clear is left alone.
    const { report: r001, file: f001 } = inspectModel(
      readFileSync('tests/fixtures/models/good/R001.glb'),
      'R001.glb',
      budgets,
    );
    expect(r001.warnings.join(' ')).not.toMatch(/lawns and paving/);
    expect(groundLift(f001!.parts)).toBe(0);
  });

  it('mirrors every other look and turns the roof with the walls', () => {
    handmade.set([M.R001!, { ...M.R001!, design: 2, id: 'R001-2' }]);
    const looks = Array.from({ length: VARIANTS }, (_, l) => assets.zonedAppearance('R001', 1, 2, l));
    // Looks 0, 2, 4 … are the first design's ranks 0, 1, 2 …: mirrored every other one.
    expect(looks.map((a) => a.includes('~'))).toEqual([
      false,
      false,
      true,
      true,
      false,
      false,
      true,
      true,
      false,
      false,
      true,
      true,
    ]);
    // The same design two lots along under another roof.
    const roof = (a: string) => a.split(':')[1]!.split(',')[3];
    for (let l = 0; l + 2 < VARIANTS; l++) expect(roof(looks[l]!), `look ${l}`).not.toBe(roof(looks[l + 2]!));
    handmade.set(Object.values(M));
  });

  it('paints every look of a design differently until the combinations run out', () => {
    // Hi-tech industry repaints only its walls, from a palette of three: with one design the
    // six hand-made looks are those three colours, then the same three mirrored.
    handmade.set([M.I021!]);
    const seen = new Set<string>();
    let looks = 0;
    for (let look = 0; look < VARIANTS; look++) {
      if (!handmade.zoned('I021', 16, 16, look)) continue;
      looks++;
      const m = assets.zoned('I021', 2, 2, look);
      seen.add(`${[...m.col.subarray(0, 3000)].map((v) => v.toFixed(3)).join()}|${m.pos[0]!.toFixed(3)}`);
    }
    expect(looks).toBe(6);
    expect(seen.size).toBe(6);
    handmade.set(Object.values(M));
  });

  it('sets add-on annexes into the back corners of a site', () => {
    const bare = assets.civic('police', 0);
    const wing = assets.civic('police', 0, 0, ['patrolWing']);
    const extra = tris(wing) - tris(bare);
    // The annex without its own ground: the site has its paving already (the two would flicker).
    const annex = M['annex-patrolWing']!;
    let standing = 0;
    for (let t = 0; t < annex.triFlags.length; t++)
      if (annex.triFlags[t]! & TRI_NEAR && !(annex.triFlags[t]! & TRI_GROUND)) standing++;
    expect(standing).toBeLessThan(annex.counts.near);
    expect(extra).toBe(standing);
    // The generator's place for the first annex: the back right corner, its 9 × 8 m shrunk to a
    // third of a 24 m site.
    const p = annexPlace(24, 24, 0);
    expect(p).toEqual({ x: 12 - 1 - 4, z: 12 - 1 - 4, scale: 8 / 9 });
    // A second goes in the other corner; on a small site they shrink.
    expect(annexPlace(24, 24, 1).x).toBeLessThan(0);
    expect(annexPlace(14, 14, 0).scale).toBeCloseTo(14 / 3 / 9, 5);
    // The third and fourth stand beside the first two, not on top of them.
    expect(annexPlace(48, 48, 2).x).toBeLessThan(annexPlace(48, 48, 0).x - 9);
    // On a hand-made site that corner may be built on: the annex takes the clear spot nearest it.
    const site = M.police!;
    const cols = Math.ceil(site.w);
    const taken = (x: number, z: number) =>
      (site.occupied[(Math.floor(z + site.d / 2) * cols + Math.floor(x + site.w / 2)) >> 3]! >>
        ((Math.floor(z + site.d / 2) * cols + Math.floor(x + site.w / 2)) & 7)) &
      1;
    // The station itself stands on its site…
    let built = 0;
    for (let x = -11.5; x < 12; x++) for (let z = -11.5; z < 12; z++) built += taken(x, z);
    expect(built).toBeGreaterThan(80);
    expect(built).toBeLessThan(24 * 24 * 0.8);
    // … and the wing stands clear of it, inside the site, as near the back corner as there is room.
    const at = clearPlace(site, p, []);
    const [w, d] = [9 * at.scale, 8 * at.scale];
    for (let x = at.x - w / 2 + 0.25; x < at.x + w / 2; x += 0.5)
      for (let z = at.z - d / 2 + 0.25; z < at.z + d / 2; z += 0.5) expect(taken(x, z)).toBe(0);
    expect(Math.abs(at.x) + w / 2).toBeLessThanOrEqual(12);
    expect(Math.abs(at.z) + d / 2).toBeLessThanOrEqual(12);
    // A second annex doesn't stand on the first.
    const next = clearPlace(site, annexPlace(24, 24, 1), [{ x: at.x, z: at.z, w, d }]);
    expect(Math.abs(next.x - at.x) >= w * 0.9 || Math.abs(next.z - at.z) >= d * 0.9).toBe(true);
    // A site with no room at all: a small annex, still in its back corner.
    const full = { ...site, occupied: new Uint8Array(site.occupied.length).fill(255) };
    const squeezed = clearPlace(full, p, []);
    expect(squeezed.scale).toBeLessThan(p.scale);
    expect(squeezed.x).toBeGreaterThan(5);
    expect(squeezed.z).toBeGreaterThan(5);
    // The wing is painted as the station: the same wall and roof colours.
    // Its windows are lit with the building's.
    expect(wing.winChance!.length).toBeGreaterThan(bare.winChance!.length);
    // A module with no model of its own gets the generated wing.
    const generated = assets.civic('police', 0, 0, ['nosuch']);
    expect(tris(generated)).toBeGreaterThan(tris(bare));
  });
});
