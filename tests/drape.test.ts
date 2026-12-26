import { Color, type Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import { DrawnGround, FINE_SHORE, SCENERY_RES } from '../src/client/drawnGround';
import { HEIGHT_RES } from '../src/data/world';
import { Drape, SURFACE, type Ground } from '../src/render/drape';
import { GeoBuffer, mergeChunks } from '../src/render/geoBuffer';
import { buildSegmentRibbon, mitreLean, Ribbon } from '../src/render/roadMesh';
import { ROAD_STYLES } from '../src/render/roadStyle';
import { TerrainRenderer } from '../src/render/terrain';
import { Curve, v2 } from '../src/sim/geom';
import { Drawn, lawn, pointsOn, worldOf } from './drawn';
import { newSim } from './helpers';

const GREY = new Color('#808080');

/** Steep, broken ground: every sample at a height of its own, up to 3 m apart. */
function rough(): Float32Array {
  const h = new Float32Array(HEIGHT_RES * HEIGHT_RES);
  let r = 12345;
  for (let k = 0; k < h.length; k++) {
    r = (r * 1103515245 + 12345) & 0x7fffffff;
    h[k] = 10 + (r / 0x7fffffff) * 3;
  }
  return h;
}

describe('the drawn ground', () => {
  it('is the terrain mesh, inside the map and out in the scenery', () => {
    const w = worldOf(newSim({ seed: 'hill', preset: 'highlands' }));
    const t = new TerrainRenderer(w);
    let checked = 0;
    for (const o of t.group.children) {
      const g = (o as Mesh).geometry;
      const pos = g.getAttribute('position');
      const idx = g.getIndex()!;
      for (let k = 0; k < idx.count; k += 3 * 37) {
        const v = [0, 1, 2].map((d) => idx.getX(k + d));
        const x = (pos.getX(v[0]!) + pos.getX(v[1]!) + pos.getX(v[2]!)) / 3;
        const z = (pos.getZ(v[0]!) + pos.getZ(v[1]!) + pos.getZ(v[2]!)) / 3;
        const y = (pos.getY(v[0]!) + pos.getY(v[1]!) + pos.getY(v[2]!)) / 3;
        // The skirts hanging from the edges stand upright, or hide under the ground.
        const e1 = [pos.getX(v[1]!) - pos.getX(v[0]!), pos.getZ(v[1]!) - pos.getZ(v[0]!)];
        const e2 = [pos.getX(v[2]!) - pos.getX(v[0]!), pos.getZ(v[2]!) - pos.getZ(v[0]!)];
        if (Math.abs(e1[0]! * e2[1]! - e1[1]! * e2[0]!) < 1) continue;
        expect(w.ground.h(x, z)).toBeCloseTo(y, 3);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(4000);
  });
});

describe('the edge of the map', () => {
  /** What hangs at the city limit under a mesh's edge along the map's north side: each piece's top, foot and light. */
  function skirts(mesh: Mesh): { x: number; top: number; foot: number; lit: number }[] {
    const pos = mesh.geometry.getAttribute('position');
    const nor = mesh.geometry.getAttribute('normal');
    const idx = mesh.geometry.getIndex()!;
    const out: { x: number; top: number; foot: number; lit: number }[] = [];
    for (let k = 0; k < idx.count; k += 3) {
      const v = [0, 1, 2].map((d) => idx.getX(k + d));
      if (v.some((i) => pos.getZ(i) !== 0)) continue;
      const ys = v.map((i) => pos.getY(i));
      const lit = Math.min(...v.map((i) => Math.hypot(nor.getX(i), nor.getY(i), nor.getZ(i))));
      const x = Math.min(...v.map((i) => pos.getX(i)));
      out.push({ x, top: Math.max(...ys), foot: Math.min(...ys), lit });
    }
    return out;
  }

  it('is closed where the ground beyond it lies higher or lower, and as light as the hillside', () => {
    // (An island over the limit, a shore of it drawn finer beyond; and a cliff 12 m high on a coast.)
    for (const [seed, preset, at] of [
      ['s1', 'islands', 1545],
      ['a', 'coast', 1361],
    ] as const) {
      const w = worldOf(newSim({ seed, preset }));
      const t = new TerrainRenderer(w);
      // (One drawing from up here, and several squares from the street.)
      const squares = (t.group.children as Mesh[]).filter((o) => o.name === 'terrain-scenery');
      const scenery = squares.flatMap(skirts);
      expect(scenery.length).toBeGreaterThan(200);
      for (const s of scenery) expect(s.lit, `${preset}: the skirt at x ${s.x}`).toBeCloseTo(1, 3);
      const over = scenery.filter((s) => s.x <= at && at < s.x + 32);
      expect(Math.min(...over.map((s) => s.foot)), preset).toBeLessThan(w.heightAt(at, 0));
    }
  });
});

describe('the islands’ shore beyond the map', () => {
  const w = worldOf(newSim({ seed: 'sandy1', preset: 'islands' }));
  const g = w.ground;
  const cells: [number, number][] = [];
  for (let j = 0; j < SCENERY_RES; j++)
    for (let i = 0; i < SCENERY_RES; i++) if (g.isFine(i, j)) cells.push([i, j]);

  it('is cut finer near the map, and what is drawn is what things are laid on', () => {
    expect(cells.length).toBeGreaterThan(300);
    // (Some 30 triangles more a cell: a phone draws it too.)
    expect(cells.length).toBeLessThan(1300);
    const t = new TerrainRenderer(w);
    const shores = t.group.getObjectByName('terrain-shores') as Mesh;
    const pos = shores.geometry.getAttribute('position');
    const idx = shores.geometry.getIndex()!;
    expect(idx.count / 3).toBe(cells.length * 2 * FINE_SHORE.cut ** 2);
    for (let k = 0; k < idx.count; k += 3 * 41) {
      const v = [0, 1, 2].map((d) => idx.getX(k + d));
      const mean = (at: (i: number) => number) => (at(v[0]!) + at(v[1]!) + at(v[2]!)) / 3;
      const x = mean((i) => pos.getX(i));
      const z = mean((i) => pos.getZ(i));
      expect(g.h(x, z)).toBeCloseTo(
        mean((i) => pos.getY(i)),
        3,
      );
      expect(g.cell(x, z)).toBe(8);
    }
  });

  it('opens no crack where it meets the coarser ground', () => {
    const { cut } = FINE_SHORE;
    let edges = 0;
    for (const [i, j] of cells) {
      if (g.isFine(i - 1, j)) continue;
      const a = g.sceneryAt(i, j);
      const b = g.sceneryAt(i, j + 1);
      for (let v = 0; v <= cut; v++)
        expect(g.fineAt(i * cut, j * cut + v)).toBeCloseTo(a + ((b - a) * v) / cut, 4);
      edges++;
    }
    expect(edges).toBeGreaterThan(50);
  });

  it('is as it was on every other land', () => {
    for (const preset of ['coast', 'river'] as const) {
      const o = worldOf(newSim({ seed: 'sandy1', preset })).ground;
      let fine = 0;
      for (let j = 0; j < SCENERY_RES; j += 3)
        for (let i = 0; i < SCENERY_RES; i += 3) if (o.isFine(i, j)) fine++;
      expect(fine).toBe(0);
    }
  });

  it('but for the desert: along the banks of its river, and nowhere else', () => {
    const world = worldOf(newSim({ seed: 'sandy1', preset: 'desert' }));
    let [fine, dry] = [0, 0];
    for (let j = 0; j < SCENERY_RES; j++)
      for (let i = 0; i < SCENERY_RES; i++) {
        if (!world.ground.isFine(i, j)) continue;
        fine++;
        const at = [0, 1].flatMap((di) => [0, 1].map((dj) => world.ground.sceneryAt(i + di, j + dj)));
        if (Math.min(...at) >= FINE_SHORE.high) dry++;
      }
    expect(fine).toBeGreaterThan(40);
    expect(fine).toBeLessThan(700);
    expect(dry).toBe(0);
  });
});

describe('laying things on the ground', () => {
  const H = rough();
  const ground: Ground = new DrawnGround(H, () => 0);

  it('keeps a face within its slack of the ground everywhere, and loses none of it', () => {
    const out = new GeoBuffer();
    const d = new Drape(out, ground);
    for (let k = 0; k < 60; k++) {
      const x = 200 + k * 25.3;
      const z = 300 + ((k * 37) % 900);
      const a = k * 0.37;
      const at = (u: number, v: number) =>
        d.pt(x + u * Math.cos(a) - v * Math.sin(a), z + u * Math.sin(a) + v * Math.cos(a));
      d.face([at(0, 0), at(24, 0), at(24, 12), at(0, 12)], 0.2, GREY);
    }
    const drawn = new Drawn(mergeChunks([out.trimmed()]));
    let area = 0;
    for (const t of drawn.tris) {
      expect(t.n[1]).toBeGreaterThan(0);
      area +=
        Math.abs((t.p[3]! - t.p[0]!) * (t.p[8]! - t.p[2]!) - (t.p[5]! - t.p[2]!) * (t.p[6]! - t.p[0]!)) / 2;
      for (const [x, y, z] of pointsOn(t)) {
        const off = y - 0.2 - lawn(H, x, z);
        expect(off).toBeLessThan(SURFACE.up + 1e-3);
        expect(off).toBeGreaterThan(-SURFACE.down - 1e-3);
      }
    }
    expect(area).toBeCloseTo(60 * 24 * 12, 1);
  });

  it('closes the seam between neighbours however each is cut', () => {
    // Two carriageways and a narrow strip side by side over the same broken ground.
    const out = new GeoBuffer();
    const d = new Drape(out, ground);
    const strip = (from: number, to: number) =>
      d.face(
        [d.pt(400, 500 + from), d.pt(400, 500 + to), d.pt(424, 503 + to), d.pt(424, 503 + from)],
        0,
        GREY,
      );
    strip(0, 9);
    strip(9, 9.3);
    strip(9.3, 18);
    const drawn = new Drawn(mergeChunks([out.trimmed()]));
    for (const off of [9, 9.3])
      for (let u = 0.1; u < 23.9; u += 0.05) {
        const z = 500 + off + u / 8;
        const [a] = drawn.over(400 + u, z - 1e-4);
        const [b] = drawn.over(400 + u, z + 1e-4);
        expect(Math.abs(a! - b!)).toBeLessThan(1e-3);
      }
  });

  it('level ground costs a face no more than two triangles', () => {
    const out = new GeoBuffer();
    const d = new Drape(out, new DrawnGround(new Float32Array(HEIGHT_RES * HEIGHT_RES).fill(5), () => 5));
    d.face([d.pt(100, 100), d.pt(100, 112), d.pt(160, 112), d.pt(160, 100)], 0.2, GREY);
    expect(out.n).toBe(6);
  });
});

describe('two roads meeting at a slight bend', () => {
  it('end on one line: every strip of one meets its own in the other', () => {
    const flat: Ground = { h: () => 0, cell: () => 0 };
    for (const deg of [5, 12, 20, 29])
      for (const type of ['street', 'boulevard', 'rail'] as const) {
        const a = (deg * Math.PI) / 180;
        const joint = v2(200, 200);
        const far = v2(200 + 90 * Math.cos(a), 200 + 90 * Math.sin(a));
        const one = new Curve(v2(100, 200), v2(150, 200), joint);
        // The second piece drawn away from the joint, and drawn towards it: its left is then its right.
        for (const back of [false, true]) {
          const [p, q] = back ? [far, joint] : [joint, far];
          const two = new Curve(p, v2((p.x + q.x) / 2, (p.z + q.z) / 2), q);
          const d1 = v2(-1, 0);
          const d2 = v2(Math.cos(a), Math.sin(a));
          const style = ROAD_STYLES[type];
          const d = new Drape(new GeoBuffer(), flat);
          const r1 = new Ribbon(d, one, 0, one.length, style.totalHalf, [0, mitreLean(v2(1, 0), d1, d2)]);
          const k = mitreLean(two.tangentAt(back ? two.length : 0), d2, d1);
          const r2 = new Ribbon(d, two, 0, two.length, style.totalHalf, back ? [0, k] : [k, 0]);
          for (const off of [...new Set(style.strips.flatMap((s) => [s.from, s.to]))]) {
            const end = r1.sec(r1.n, off);
            const start = back ? r2.sec(r2.n, -off) : r2.sec(0, off);
            expect(Math.hypot(end.x - start.x, end.z - start.z)).toBeLessThan(1e-6);
          }
        }
      }
  });
});

describe('a median', () => {
  it('is closed off where it stops at a junction, and runs on where the road does', () => {
    const flat: Ground = { h: () => 0, cell: () => 0 };
    const curve = new Curve(v2(100, 200), v2(150, 200), v2(200, 200));
    for (const type of ['avenue', 'motorway'] as const) {
      const out = new GeoBuffer();
      buildSegmentRibbon(out, curve, ROAD_STYLES[type], 0, curve.length, flat, { through: [false, true] });
      const { tris } = new Drawn(mergeChunks([out.trimmed()]));
      const facing = (x: number, sign: number) =>
        tris.filter((t) => [0, 3, 6].every((k) => Math.abs(t.p[k]! - x) < 1e-3) && t.n[0] * sign > 0.9);
      const half = ROAD_STYLES[type].medianHalf;
      const width = facing(100, -1).flatMap((t) => [t.p[2]!, t.p[5]!, t.p[8]!]);
      expect(Math.max(...width) - Math.min(...width)).toBeCloseTo(2 * half, 3);
      expect(facing(200, 1)).toEqual([]);
    }
  });
});
