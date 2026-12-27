import { Box3, BufferAttribute, BufferGeometry, Color } from 'three';
import { describe, expect, it } from 'vitest';
import { DrawnGround } from '../src/client/drawnGround';
import type { ClientWorld } from '../src/client/world';
import { DIG, FINDS, PIT_STATES, type FindId } from '../src/data/dig';
import { HEIGHT_RES } from '../src/data/world';
import { SURF_CAR } from '../src/render/assets/builder';
import { buildingYaw } from '../src/render/buildings';
import {
  brushed,
  crust,
  earthOf,
  earthSoup,
  farGnome,
  firstSeen,
  GENERAL,
  girth,
  GNOMES,
  gnomeSoup,
  plainGnome,
  slimGnome,
  tall,
} from '../src/render/dig/gnomes';
import { gnomes } from '../src/render/dig/gnomeFind';
import { cutLawn, Hole, toCity, toLot } from '../src/render/dig/hole';
import { Lamplight } from '../src/render/dig/lamplight';
import { pathTo } from '../src/render/dig/path';
import { cellsOf, DEEPEST, FLOORS, floorAt, pitModel, RIM } from '../src/render/dig/pit';
import { aside } from '../src/render/dig/show';
import { Soup } from '../src/render/dig/soup';
import { TramShow } from '../src/render/dig/tram';
import { CAR } from '../src/render/dig/tramShape';
import type { CivicData } from '../src/sim/protocol';
import type { Place } from '../src/street/place';
import { Standing } from '../src/street/place';
import { ShutIn } from '../src/street/shutIn';
import { solidOf } from '../src/street/cityPlace';
import { Walker } from '../src/street/walker';

/**
 * The pit of something under the hill (docs/plans/the-dig.md), without a screen: that it is a hole one can walk down
 * into and out of, that the lawn is cut where it is and nowhere else, and that the gnomes come out of the earth piece by
 * piece and all of them in the end.
 */

const STATES = [1, 2, 3, 4] as const;
const SHADE = new Color('#888888');
const pitOf = (state: number, find?: FindId) => pitModel(state, gnomes.bones, find);
/** The pit they all have, and the tram's: how much bigger each hole is than the one before. */
const SHAPES = [['gnomes', 1.4], ['tram', 1.2]] as const; // prettier-ignore
const SEAT = { x: 812, y: 14, z: 640, yaw: 2.3 };

/** A pit in a flat field, as somebody on foot has it (`CityPlace`): under the land is nowhere. */
function placeOf(state: number, find?: FindId): Place {
  const standing = new Standing(solidOf(pitOf(state, find)), { x: 0, y: 0, z: 0, yaw: 0 });
  return {
    floor: (x, z, up) => {
      const y = floorAt(state, x, z, find);
      const ground = y === null ? 0 : y - 0.03;
      const best = Math.max(ground <= up ? ground : -Infinity, standing.floor(x, z, up));
      return best < ground - 0.02 && ground > up ? null : best;
    },
    walls: (x, z, r, lo, hi, each) => standing.walls(x, z, r, lo, hi, each),
    posts: () => undefined,
  };
}

describe('the hole', () => {
  it.each(SHAPES)(
    'is deeper and wider each time, on its own lot, and one walks in from the road (%s)',
    (find, more) => {
      let was = 0;
      for (const s of STATES) {
        const cells = cellsOf(s, find);
        for (const c of cells) {
          expect(Math.max(-c.x0, c.x1), `${s}`).toBeLessThan(DIG.w / 2 - 1);
          expect(Math.max(-c.z0, c.z1), `${s}`).toBeLessThan(DIG.d / 2);
          expect(c.x1 - c.x0).toBeGreaterThan(1);
        }
        const size = cells.reduce((a, c) => a + (c.x1 - c.x0) * (c.z1 - c.z0), 0);
        expect(size).toBeGreaterThan(was * more);
        was = size;
        // The way down begins level with the lawn and ends on the floor.
        expect([cells[0]!.y0, cells[0]!.y1]).toEqual([RIM, FLOORS[s - 1]]);
        expect(floorAt(s, 0, -DIG.d / 2 + 0.01, find)).toBeNull();
        // No two of its rectangles lie over each other.
        cells.forEach((a, i) =>
          cells.slice(i + 1).forEach((b) => {
            const w = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
            const d = Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0);
            expect(w > 1e-6 && d > 1e-6, `state ${s}`).toBe(false);
          }),
        );
      }
      // (The hall goes up over the last one.)
      expect(cellsOf(5, find)).toBe(cellsOf(PIT_STATES, find));
    },
  );

  it.each(SHAPES)('buries nobody who is down there as it is dug on, wherever they stand (%s)', (find) => {
    const w = new Walker();
    const lost: string[] = [];
    for (const s of [1, 2, 3]) {
      const [now, next] = [placeOf(s, find), placeOf(s + 1, find)];
      for (let x = -20.5; x < 21; x += 1.5)
        for (let z = -19.25; z < 19; z += 1.5) {
          if (floorAt(s, x, z, find) === null || !w.put(now, x, z, 1)) continue;
          for (let k = 0; k < 40; k++) w.step(next, { x: 0, z: 0, jump: false }, 1 / 30);
          const under = next.floor(w.x, w.z, w.y + 0.3);
          const far = Math.hypot(w.x - x, w.z - z);
          if (under === null || Math.abs(under - w.y) > 0.06 || far > 4)
            lost.push(`${s}: ${x},${z} is at ${w.x.toFixed(1)},${w.y.toFixed(1)},${w.z.toFixed(1)}`);
        }
    }
    expect(lost.slice(0, 8), `${lost.length} of them`).toEqual([]);
  });

  it('is made of faces that look into it, and costs a phone little from afar', () => {
    for (const m of [...[...STATES, 5].map((s) => pitOf(s)), ...[3, 4, 5].map((s) => pitOf(s, 'tram'))]) {
      for (const v of [m, m.far!, m.sky!]) {
        for (let t = 0; t < v.pos.length; t += 9) {
          const p = Array.from(v.pos.slice(t, t + 9));
          const u = [p[3]! - p[0]!, p[4]! - p[1]!, p[5]! - p[2]!];
          const w = [p[6]! - p[0]!, p[7]! - p[1]!, p[8]! - p[2]!];
          const n = [
            u[1]! * w[2]! - u[2]! * w[1]!,
            u[2]! * w[0]! - u[0]! * w[2]!,
            u[0]! * w[1]! - u[1]! * w[0]!,
          ];
          expect(n[0]! * v.nrm[t]! + n[1]! * v.nrm[t + 1]! + n[2]! * v.nrm[t + 2]!).toBeGreaterThanOrEqual(
            -1e-6,
          );
        }
        for (const c of v.col) expect(c).toBeGreaterThanOrEqual(0);
        for (const e of v.emi) expect(e).toBeGreaterThanOrEqual(SURF_CAR);
      }
      expect(m.pos.length / 9).toBeLessThan(3_600);
      expect(m.sky!.pos.length / 9).toBeLessThan(1_100);
    }
  });

  it('has nobody standing between somebody bent over a piece and the piece, nor in a wall because of it', () => {
    const line = { eye: { x: 0, z: 14 }, at: { x: 1, z: 10 } };
    for (const s of STATES)
      for (let u = -3; u <= 7; u += 0.5)
        for (let v = 8.6; v < 17; v += 0.4) {
          if (floorAt(s, u, v) === null) continue;
          const to = aside(line, u, v, s);
          if (!to) continue;
          expect(floorAt(s, ...to)).toBe(floorAt(s, u, v));
          // How far off the line it is, anywhere along it but at the very piece (behind that anybody may stand).
          for (let k = 0; k <= 0.9; k += 0.1) {
            const off = Math.hypot(line.at.x * k - to[0], line.eye.z + (line.at.z - line.eye.z) * k - to[1]);
            expect(off, `${s}: ${u}, ${v}`).toBeGreaterThan(0.55);
          }
        }
    // Whoever isn't in the way stays where they are.
    expect(aside(line, 5, 12, 4)).toEqual([5, 12]);
    expect(aside(line, 0, 16, 4)).toEqual([0, 16]);
  });

  it('is lit by its lamps after dark, below the lawn and nowhere else, and not at all by day', () => {
    const light = new Lamplight();
    light.update(1);
    expect(light.mesh.visible).toBe(false);
    for (const s of STATES) {
      light.shine(pitOf(s).far!, [[3, 12]]);
      light.update(1);
      expect(light.mesh.visible, `state ${s}`).toBe(true);
      const pos = light.mesh.geometry.getAttribute('position') as BufferAttribute;
      expect(pos.count).toBeGreaterThan(30);
      let [low, high] = [Infinity, -Infinity];
      for (let k = 0; k < pos.count; k++) {
        low = Math.min(low, pos.getY(k));
        high = Math.max(high, pos.getY(k));
      }
      expect(high).toBeLessThanOrEqual(RIM + 0.011);
      expect(low).toBeLessThan(FLOORS[s - 1]! + 0.1);
      light.update(0);
      expect(light.mesh.visible).toBe(false);
    }
    light.shine(null, []);
    light.update(1);
    expect(light.mesh.visible).toBe(false);
    light.dispose();
  });

  it('is walked down into from the road, along the whole front rank, and out again', () => {
    for (const s of STATES) {
      const place = placeOf(s);
      const w = new Walker();
      const way = cellsOf(s)[0]!;
      const u = (way.x0 + way.x1) / 2;
      expect(w.put(place, u, -DIG.d / 2 + 0.1, 1)).toBe(true);
      const go = (x: number, z: number): number => {
        for (let k = 0; k < 900; k++) {
          const [dx, dz] = [x - w.x, z - w.z];
          const l = Math.hypot(dx, dz);
          if (l < 0.25) return 0;
          w.step(place, { x: dx / l, z: dz / l, jump: false }, 1 / 30);
        }
        return Math.hypot(x - w.x, z - w.z);
      };
      const floor = FLOORS[s - 1]!;
      expect(go(u, way.z1 + 0.6), `down into ${s}`).toBe(0);
      expect(w.y).toBeCloseTo(floor, 1);
      // To the piece one brushes first, and to the last.
      for (const piece of [0, FINDS.gnomes.pieces[s - 1]! - 1]) {
        const g = GNOMES[brushed(s, piece)!.gnome]!;
        expect(go(g.x, g.z - 1.3), `${s}, piece ${piece}`).toBeLessThan(0.3);
        expect(w.y).toBeCloseTo(floor, 1);
      }
      expect(go(u, way.z1 + 0.6), `back in ${s}`).toBeLessThan(0.3);
      expect(go(u, -DIG.d / 2 + 0.2), `up out of ${s}`).toBeLessThan(0.3);
      expect(w.y).toBeGreaterThan(-0.1);
    }
  });
});

describe('the path to one behind the houses', () => {
  /** A street along z = 300, five metres to its kerb, and a dig whose front is so far from it. */
  const lies = (far: number, def = 'dig', state = 2) => {
    const ground = new DrawnGround(new Float32Array(HEIGHT_RES * HEIGHT_RES).fill(5), () => 5);
    const world = {
      ground,
      netState: { segments: new Map([[4, { type: 'street' }]]) },
      net: {
        nearestSegment: (p: { x: number; z: number }) => ({ seg: 4, x: p.x, z: 300, d: Math.abs(p.z - 300) }),
        halfWidth: () => 5,
      },
    } as unknown as ClientWorld;
    const at = { x: 400, y: 5, z: 300 + far + DIG.d / 2, angle: 0 };
    // (Its front is to the road.)
    const side = [1, -1].find((side) => Math.cos(buildingYaw({ ...at, side })) > 0.99)!;
    return pathTo(world, {
      ...at,
      side,
      id: 9,
      def,
      dig: { find: 'gnomes', state, free: 0 },
    } as unknown as CivicData);
  };

  it('is there when the road is not beside it, from the kerb to the way down, and nothing grows on it', () => {
    expect(lies(9)).toBeNull();
    for (const def of ['dig', 'dighall']) {
      const path = lies(60, def)!;
      const box = new Box3().setFromBufferAttribute(
        path.mesh.geometry.getAttribute('position') as BufferAttribute,
      );
      expect(box.min.z).toBeLessThan(306);
      expect(box.max.z).toBeGreaterThan(355);
      expect(box.max.x - box.min.x).toBeLessThan(def === 'dig' ? 18 : 6);
      expect(path.on(400, 290)).toBe(false);
      // Somewhere across it at every step of the way there is path, and four metres off there is none.
      for (let z = 308; z < 356; z += 4) {
        const at = Array.from({ length: 121 }, (_, k) => 385 + k * 0.25).filter((x) => path.on(x, z));
        expect(at.length, `${def} at ${z}`).toBeGreaterThan(5);
        expect(at.at(-1)! - at[0]!).toBeLessThan(4);
      }
    }
  });
});

describe('nobody is shut in it', () => {
  it('there is a way out from all over its floor, past whoever stands there', () => {
    const shut: string[] = [];
    for (const s of [...STATES, 5]) {
      const all = GNOMES.filter((g) => firstSeen(g) <= s);
      const posts: Place['posts'] = (x, z, r, lo, hi, each) => {
        for (const g of all) {
          const p = { x: g.x, z: g.z, r: 0.5 * g.size, y0: DEEPEST, y1: DEEPEST + tall(g) };
          if (p.y1 > lo && p.y0 < hi && Math.hypot(p.x - x, p.z - z) < p.r + r) each(p);
        }
      };
      const place: Place = { ...placeOf(s), posts };
      const standing = new Standing(solidOf(pitOf(s)), { x: 0, y: 0, z: 0, yaw: 0 });
      const lost: string[] = [];
      for (let x = -20; x <= 20; x += 2.6)
        for (let z = -18; z <= 18; z += 2.6) {
          const floor = floorAt(s, x, z);
          if (floor === null) continue;
          const w = new Walker();
          if (!w.put(place, x, z, floor + 0.6)) continue;
          const search = new ShutIn(place, [{ standing }], { x: w.x, y: w.y, z: w.z });
          if (!search.look(Infinity)) lost.push(`${w.x.toFixed(1)}, ${w.y.toFixed(1)}, ${w.z.toFixed(1)}`);
        }
      shut.push(...lost.map((l) => `state ${s}: ${l}`));
    }
    expect(shut).toEqual([]);
  });

  it('nor in the tram’s, with the tram in it, still in the earth or up on its rails', () => {
    const shut: string[] = [];
    for (const [s, free] of [
      [3, 0],
      [4, 0],
      [4, 15],
    ] as const) {
      const show = new TramShow(s, free, 'phone');
      const [pit, car] = [placeOf(s, 'tram'), new Standing(show.solid!, { x: 0, y: DEEPEST, z: 0, yaw: 0 })];
      const place: Place = {
        floor: (x, z, up) => {
          const [a, b] = [pit.floor(x, z, up), car.floor(x, z, up)];
          return a === null ? null : Math.max(a, b);
        },
        walls: (...o) => (pit.walls(...o), car.walls(...o)),
        posts: (x, z, r, lo, hi, each) => {
          for (const p of show.posts())
            if (p.y1 > lo && p.y0 < hi && Math.hypot(p.x - x, p.z - z) < p.r + r) each(p);
        },
      };
      const earth = new Standing(solidOf(pitOf(s, 'tram')), { x: 0, y: 0, z: 0, yaw: 0 });
      let n = 0;
      for (let x = -20; x <= 20; x += 2.6)
        for (let z = -18; z <= 18; z += 2.6) {
          const floor = floorAt(s, x, z, 'tram');
          const w = new Walker();
          if (floor === null || !w.put(place, x, z, floor + 0.6)) continue;
          // (Nobody can be within its cars: they are shut.)
          const half = free ? CAR.saloon : CAR.half;
          const within = (c: { x: number; z: number }) => Math.abs(w.x - c.x) < half && Math.abs(w.z - c.z) < CAR.wide; // prettier-ignore
          if (show.places().some(within)) continue;
          n++;
          const search = new ShutIn(place, [{ standing: earth }], { x: w.x, y: w.y, z: w.z });
          if (!search.look(Infinity)) shut.push(`state ${s}, free ${free}: ${w.x.toFixed(1)}, ${w.y.toFixed(1)}, ${w.z.toFixed(1)}`); // prettier-ignore
        }
      expect(n).toBeGreaterThan(50);
      show.dispose();
    }
    expect(shut).toEqual([]);
  });
});

describe('the lawn', () => {
  /** A flat bit of lawn, eight metres a cell, as `TerrainRenderer` makes it. */
  const lawn = (n = 12) => {
    const pos: number[] = [];
    const idx: number[] = [];
    const [x0, z0] = [SEAT.x - (n / 2) * 8, SEAT.z - (n / 2) * 8];
    for (let j = 0; j <= n; j++)
      for (let i = 0; i <= n; i++) pos.push(x0 + i * 8, 14 + ((i * 7 + j * 3) % 5) * 0.01, z0 + j * 8);
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const a = j * (n + 1) + i;
        idx.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2);
      }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(Float32Array.from(pos), 3));
    g.setAttribute(
      'color',
      new BufferAttribute(
        Float32Array.from(pos, (_, k) => (k % 7) / 7),
        3,
      ),
    );
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  const triangles = (g: BufferGeometry) => {
    const p = g.getAttribute('position');
    const i = g.getIndex()!;
    return Array.from({ length: i.count / 3 }, (_, t) =>
      [0, 1, 2].map((k) => [p.getX(i.getX(t * 3 + k)), p.getZ(i.getX(t * 3 + k))] as const),
    );
  };
  const size = (t: readonly (readonly [number, number])[]) =>
    ((t[1]![0] - t[0]![0]) * (t[2]![1] - t[0]![1]) - (t[1]![1] - t[0]![1]) * (t[2]![0] - t[0]![0])) / 2;

  it.each(SHAPES)('is cut along the pit and nowhere else, whichever way it lies (%s)', (find) => {
    for (const s of STATES)
      for (const yaw of [0, 0.7, 2.3, -Math.PI / 2, Math.PI]) {
        const hole = new Hole({ ...SEAT, yaw }, s, find);
        const whole = lawn();
        const all = triangles(whole).reduce((a, t) => a + size(t), 0);
        const was = whole.getIndex()!.count / 3;
        const cut = cutLawn(whole, [hole]);
        const left = triangles(cut);
        const gone = cellsOf(s, find).reduce((a, c) => a + (c.x1 - c.x0) * (c.z1 - c.z0), 0);
        const now = left.reduce((a, t) => a + size(t), 0);
        // (The same way round as before, every one of them.)
        for (const t of left) expect(Math.sign(size(t))).toBe(Math.sign(all));
        expect(Math.abs(all) - Math.abs(now), `state ${s}, ${yaw}`).toBeCloseTo(gone, 1);
        for (const t of left) {
          const [x, z] = [0, 1].map((k) => (t[0]![k]! + t[1]![k]! + t[2]![k]!) / 3);
          if (Math.abs(size(t)) > 0.01) expect(hole.under(x!, z!)).toBeNull();
        }
        expect(left.length).toBeLessThan(was + 420);
        for (const name of ['position', 'color', 'normal'])
          for (const v of cut.getAttribute(name).array) expect(Number.isFinite(v)).toBe(true);
      }
  });

  it('is left alone where there is no hole', () => {
    const g = lawn(4);
    expect(cutLawn(g, [])).toBe(g);
    expect(cutLawn(g, [new Hole({ ...SEAT, x: SEAT.x + 400 }, 4)])).toBe(g);
  });

  it('knows how deep it is under a foot', () => {
    const hole = new Hole(SEAT, 4);
    for (const [u, v] of [
      [0, 0],
      [-19, -10],
      [20, 17],
      [23, -19],
    ] as const) {
      const p = toCity(SEAT, u, v);
      const back = toLot(SEAT, p.x, p.z);
      expect(back.x).toBeCloseTo(u, 6);
      expect(back.z).toBeCloseTo(v, 6);
      const y = floorAt(4, u, v);
      if (y === null) expect(hole.under(p.x, p.z)).toBeNull();
      else expect(hole.under(p.x, p.z)).toBeCloseTo(SEAT.y + y - 0.03, 6);
    }
  });
});

describe('the gnomes', () => {
  it('are forty and a general, on the last floor, clear of its walls and of each other', () => {
    expect(GNOMES).toHaveLength(41);
    expect(GNOMES[GENERAL]!.hobby).toBe('ladle');
    GNOMES.forEach((g, k) => {
      for (const [u, v] of [
        [0, 0],
        [0.9, 0],
        [-0.9, 0],
        [0, -0.9],
        [0, 0.9],
      ] as const)
        expect(floorAt(4, g.x + u, g.z + v), `${k}`).toBe(DEEPEST);
      expect(DEEPEST + tall(g)).toBeLessThan(0);
      for (const o of GNOMES.slice(k + 1)) expect(Math.hypot(o.x - g.x, o.z - g.z)).toBeGreaterThan(2.5);
    });
    // One was told the wrong way.
    expect(GNOMES.filter((g) => Math.abs(g.yaw) > 3)).toHaveLength(1);
    // Neighbours in a rank don't have the same hobby.
    for (const g of GNOMES) {
      const next = GNOMES.find((o) => o.row === g.row && o.col === g.col + 1);
      if (g.row >= 0 && next) expect(next.hobby).not.toBe(g.hobby);
    }
  });

  it('show themselves as the paper has it: one tip, a row of tips, beards, all of them', () => {
    const seen = STATES.map((s) => GNOMES.filter((g) => firstSeen(g) <= s).length);
    expect(seen).toEqual([1, 13, 33, 41]);
    // How much of them stands out of the floor: a hat's tip; no face before the third.
    const face = (g: (typeof GNOMES)[number]) => DEEPEST + 1.27 * g.size;
    for (const g of GNOMES) {
      expect(face(g)).toBeLessThan(FLOORS[1]);
      expect(face(g) - 0.35 * g.size).toBeGreaterThan(FLOORS[3]);
      expect(face(g) - 0.1).toBeGreaterThan(FLOORS[2]);
    }
  });

  it('have as many pieces as the city counts, each with somebody to brush, and no bit of them is forgotten', () => {
    for (const s of STATES) {
      const earth = earthOf(s);
      const n = FINDS.gnomes.pieces[s - 1]!;
      expect([...new Set(earth.map((e) => e.piece))].sort((a, b) => a - b)).toEqual(Array.from({ length: n }, (_, k) => k)); // prettier-ignore
      for (let k = 0; k < n; k++) {
        const e = brushed(s, k)!;
        expect(e.piece).toBe(k);
        const g = GNOMES[e.gnome]!;
        expect(floorAt(s, g.x, g.z - 1.2), `${s}: ${k}`).toBe(FLOORS[s - 1]);
        // At a height a hand reaches: from the floor up to over one's head at most.
        expect(e.y1 - e.y0).toBeGreaterThan(0.5);
        expect(e.y1 - e.y0).toBeLessThan(2.6);
      }
      for (const e of earth) {
        expect(DEEPEST + e.y0).toBeCloseTo(FLOORS[s - 1]!, 6);
        for (let k = 0; k <= 8; k++)
          expect(crust(GNOMES[e.gnome]!, e, e.y0 + ((e.y1 - e.y0) * k) / 8, e.a0 + k)).toBeGreaterThan(
            girth(GNOMES[e.gnome]!, e.y0 + ((e.y1 - e.y0) * k) / 8),
          );
      }
    }
    // From his hat to his boots, whatever stood out at last was covered once, all the way round.
    GNOMES.forEach((g, k) => {
      const mine = STATES.flatMap((s) => earthOf(s)).filter((e) => e.gnome === k);
      const covered = mine.reduce((a, e) => a + (e.y1 - e.y0) * (e.a1 - e.a0), 0);
      expect(covered).toBeCloseTo(tall(g) * Math.PI * 2, 4);
    });
    expect(earthOf(5)).toEqual([]);
  });

  it('are no more than a phone can draw', () => {
    const count = (make: (g: (typeof GNOMES)[number]) => Soup) => GNOMES.map((g) => make(g).triangles);
    const [near, mid, slim, far] = [gnomeSoup, plainGnome, slimGnome, farGnome].map(count) as number[][] as [number[], number[], number[], number[]]; // prettier-ignore
    const sum = (l: number[]) => l.reduce((a, b) => a + b, 0);
    expect(Math.max(...near)).toBeLessThan(1_900);
    expect(sum(mid)).toBeLessThan(16_000);
    // (On a phone: all forty-one of them, and what is left of the earth on them.)
    expect(sum(slim)).toBeLessThan(5_700);
    expect(sum(far)).toBeLessThan(3_000);
    const earth = (s: number, coarse: boolean) => sum(earthOf(s).map((e) => earthSoup(e, coarse).triangles));
    for (const s of STATES) {
      expect(earth(s, false)).toBeLessThan(6_500);
      expect(earth(s, true)).toBeLessThan(2_600);
    }
  });
});

describe('round things', () => {
  it('look outwards', () => {
    const soups = [
      new Soup().lathe([1, 2, 3], [[0.5, 0], [0.7, 0.4], [0, 1]], 9, SHADE), // prettier-ignore
      new Soup().egg([0, 0, 0], [0.4, 0.7, 0.2], SHADE, 8, 5, 0.5),
      new Soup().pipe([0, 0, 0], [0.4, 1, -0.7], 0.2, SHADE, 6, 0.1),
      new Soup().pipe([0, 0, 0], [0, 1, 0], 0.2, SHADE),
      new Soup().box([1, 1, 1], [1, 2, 3], SHADE, 0.6),
      ...GNOMES.slice(0, 13).map((g) => gnomeSoup(g)),
      gnomeSoup(GNOMES[GENERAL]!),
    ];
    for (const s of soups) {
      let wrong = 0;
      for (let t = 0; t < s.pos.length; t += 9) {
        const p = s.pos.slice(t, t + 9);
        const u = [p[3]! - p[0]!, p[4]! - p[1]!, p[5]! - p[2]!];
        const w = [p[6]! - p[0]!, p[7]! - p[1]!, p[8]! - p[2]!];
        const n = [
          u[1]! * w[2]! - u[2]! * w[1]!,
          u[2]! * w[0]! - u[0]! * w[2]!,
          u[0]! * w[1]! - u[1]! * w[0]!,
        ];
        if (n[0]! * s.nrm[t]! + n[1]! * s.nrm[t + 1]! + n[2]! * s.nrm[t + 2]! < 0) wrong++;
      }
      expect(wrong).toBe(0);
      for (const v of [...s.pos, ...s.nrm, ...s.col]) expect(Number.isFinite(v)).toBe(true);
    }
  });
});
