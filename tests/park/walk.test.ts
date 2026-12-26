import { describe, expect, it } from 'vitest';
import { dressed } from '../../src/client/parkModels';
import { READY_COASTERS } from '../../src/data/park';
import { makeDesign } from '../../src/models/kit/design';
import '../../src/models/kit/parkPieces';
import { readRecipe, type Recipe } from '../../src/models/kit/recipe';
import { coasterModel } from '../../src/models/park/coaster';
import { COASTER_LOOKS } from '../../src/models/park/looks';
import { readyRing } from '../../src/sim/park/ring';
import { rideSolid } from '../../src/street/parkSolid';
import { SolidPlace, Standing } from '../../src/street/place';
import { ShutIn } from '../../src/street/shutIn';
import { Solid } from '../../src/street/solid';
import { solidOf } from '../../src/street/cityPlace';
import { Walker } from '../../src/street/walker';

/** The theme park to somebody on foot: they walk round its rides and stalls, not through them, and in at its gate. */
const files = import.meta.glob('../../src/models/recipes/park/*.ts', { eager: true, import: 'default' });
const recipes = Object.values(files) as Recipe[];
const zoo = Object.values(
  import.meta.glob('../../src/models/recipes/zoo_*.ts', { eager: true, import: 'default' }),
) as Recipe[];
const F = 300;
const field = new Solid([-F, 0, -F, -F, 0, F, F, 0, F, -F, 0, -F, F, 0, F, F, 0, -F]);
const NOWHERE = { x: 0, y: 0, z: 0, yaw: 0 };
const model = (r: Recipe) =>
  dressed(
    makeDesign(readRecipe(JSON.parse(JSON.stringify(r))).recipe!, { kind: 'civic', def: r.id, design: 1 }),
  );
const about = (solid: Solid) => new SolidPlace([new Standing(field, NOWHERE), new Standing(solid, NOWHERE)]);

/** Where whoever is shut in by one of these is set down; null: nothing shuts them in. */
function outOf(place: SolidPlace, holders: Standing[], w: Walker) {
  const search = new ShutIn(
    place,
    holders.map((standing) => ({ standing })),
    w,
  );
  if (search.look(Infinity)) return null;
  const out = search.beside();
  expect(out, 'a way out').not.toBeNull();
  return out;
}

/** From (x, z) straight on for so long, by the stick alone: where they end up. */
function walk(place: SolidPlace, x: number, z: number, way: number, seconds: number): Walker {
  const w = new Walker();
  expect(w.put(place, x, z, 1, way)).toBe(true);
  for (let k = 0; k < seconds * 60; k++)
    w.step(place, { x: Math.cos(way), z: Math.sin(way), jump: false }, 1 / 60);
  return w;
}

describe('on foot in the zoo', () => {
  expect(zoo.length).toBe(12);
  for (const r of zoo)
    it(`${r.id}: whoever it goes up round is set down outside it, in none of the others`, () => {
      const solid = solidOf(model(r));
      const size = new Standing(solid, NOWHERE);
      const pens = [0, 1].map((k) => new Standing(solid, { ...NOWHERE, x: k * (size.x1 - size.x0) }));
      const place = new SolidPlace([new Standing(field, NOWHERE), ...pens]);
      for (const [x, z] of [
        [0, 0],
        [8, 5],
        [-9, -6],
      ] as const) {
        const w = new Walker();
        expect(w.put(place, x, z, 1)).toBe(true);
        // (By the stick alone there is no way out, or it isn't a pen.)
        for (let k = 0; k < 16; k++) {
          const a = (k / 16) * Math.PI * 2;
          const t = walk(place, w.x, w.z, a, 6);
          expect(pens.some((p) => p.reaches(t.x, t.z, 0))).toBe(true);
        }
        const out = outOf(place, pens, w);
        expect(out).not.toBeNull();
        expect(w.put(place, out!.x, out!.z, w.y + 3)).toBe(true);
        expect(pens.some((p) => p.reaches(w.x, w.z, 0))).toBe(false);
        expect(outOf(place, pens, w)).toBeNull();
      }
    });
});

describe('on foot in the theme park', () => {
  for (const r of recipes.filter((r) => !['park-gate', 'park-bench', 'park-queue'].includes(r.id)))
    it(`${r.id}: nobody walks through it`, () => {
      const m = model(r);
      const solid = rideSolid(m);
      const place = about(solid);
      const near: number[] = [];
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        const w = new Walker();
        expect(w.put(place, -Math.cos(a) * 16, -Math.sin(a) * 16, 1, a)).toBe(true);
        let least = Infinity;
        for (let i = 0; i < 330; i++) {
          w.step(place, { x: Math.cos(a), z: Math.sin(a), jump: false }, 1 / 60);
          least = Math.min(least, Math.hypot(w.x, w.z));
        }
        near.push(least);
      }
      // (Its middle is within its walls: they were stopped, or went round.)
      expect(Math.min(...near)).toBeGreaterThan(0.5);
    });

  for (const r of recipes.filter((r) => !['park-gate', 'park-bench', 'park-queue'].includes(r.id)))
    it(`${r.id}: whoever it is built over stands beside it, and can walk away`, () => {
      const here = new Standing(rideSolid(model(r)), NOWHERE);
      const place = new SolidPlace([new Standing(field, NOWHERE), here]);
      for (const [x, z] of [
        [0, 0],
        [0.6, 0.4],
        [-1.5, 1],
        [2.5, -2],
        [-4, -3],
      ] as const) {
        const w = new Walker();
        expect(w.put(place, x, z, 1)).toBe(true);
        const out = outOf(place, [here], w);
        if (out) expect(w.put(place, out.x, out.z, 3)).toBe(true);
        expect(outOf(place, [here], w)).toBeNull();
        const from = { x: w.x, z: w.z };
        // (Some way or other, by the stick alone.)
        const most = Array.from({ length: 24 }, (_, k) => {
          const a = (k / 24) * Math.PI * 2;
          const t = new Walker();
          t.put(place, from.x, from.z, 1);
          for (let i = 0; i < 270; i++)
            t.step(place, { x: Math.cos(a), z: Math.sin(a), jump: false }, 1 / 60);
          return Math.hypot(t.x - from.x, t.z - from.z);
        });
        expect(Math.max(...most), `from ${x}, ${z}`).toBeGreaterThan(15);
      }
    });

  it('cups on saucers and horses on cranks are worked out about as fast as a haunted house', () => {
    // (It was forty times as long for the teacups: the picture stood still as the player came up to the park.)
    const best = (id: string) => {
      const r = recipes.find((r) => r.id === id)!;
      const took = Array.from({ length: 4 }, () => {
        const m = model(r);
        const t = performance.now();
        rideSolid(m);
        return performance.now() - t;
      });
      return Math.min(...took);
    };
    const house = best('park-haunted');
    expect(best('park-teacups') / house).toBeLessThan(12);
    expect(best('park-carousel') / house).toBeLessThan(8);
  });

  it('the gate: in and out again between its towers, and not through them', () => {
    const place = about(rideSolid(model(recipes.find((r) => r.id === 'park-gate')!), true));
    // (Its front is towards the road, at −z.)
    for (const x of [-1.5, 0, 1.5]) {
      expect(walk(place, x, -9, Math.PI / 2, 4).z, `in at ${x}`).toBeGreaterThan(6);
      expect(walk(place, x, 9, -Math.PI / 2, 4).z, `out at ${x}`).toBeLessThan(-6);
    }
    const stopped = [-6, -5.5, 5.5, 6].map((x) => walk(place, x, -9, Math.PI / 2, 4).z);
    expect(Math.min(...stopped)).toBeLessThan(2);
  });

  it('a coaster: nobody wades through its platform', () => {
    for (const { id, ring } of READY_COASTERS) {
      const { track } = readyRing(ring);
      const m = dressed(coasterModel('coaster', track, COASTER_LOOKS[id]!, { w: 90, d: 60 }));
      const solid = rideSolid(m);
      const place = about(solid);
      const k = track.plan.pieces.findIndex((p) => p.p === 'station');
      const [i, j] = [track.first[k]!, track.first[k + 1]! - 1];
      const [ax, az, bx, bz] = [
        track.at[i * 3]!,
        track.at[i * 3 + 2]!,
        track.at[j * 3]!,
        track.at[j * 3 + 2]!,
      ];
      const l = Math.hypot(bx - ax, bz - az);
      const [nx, nz] = [-(bz - az) / l, (bx - ax) / l];
      const mid = { x: (ax + bx) / 2, z: (az + bz) / 2 };
      for (const side of [1, -1]) {
        const way = Math.atan2(-nz * side, -nx * side);
        const w = walk(place, mid.x + nx * 12 * side, mid.z + nz * 12 * side, way, 3);
        const off = (w.x - mid.x) * nx * side + (w.z - mid.z) * nz * side;
        expect(off).toBeGreaterThan(0.5);
      }
    }
  });

  it('a coaster: up the steps on either side, along the platform, and down again', () => {
    for (const { id, ring } of READY_COASTERS) {
      const { track } = readyRing(ring);
      const m = dressed(coasterModel('coaster', track, COASTER_LOOKS[id]!, { w: 90, d: 60 }));
      const place = about(rideSolid(m));
      const k = track.plan.pieces.findIndex((p) => p.p === 'station');
      const [i, j] = [track.first[k]!, track.first[k + 1]! - 1];
      const spot = (n: number) => ({ x: track.at[n * 3]!, z: track.at[n * 3 + 2]! });
      const [a, b] = [spot(i), spot(j)];
      const l = Math.hypot(b.x - a.x, b.z - a.z);
      const [c, q] = [(b.x - a.x) / l, (b.z - a.z) / l];
      // Those who come in do so at the far end on the left of the rails, those who go out at the near end on the right.
      for (const end of [1, -1]) {
        const at = (x: number, z: number) => ({
          x: (a.x + b.x) / 2 + x * end * c - z * q,
          z: (a.z + b.z) / 2 + x * end * q + z * c,
        });
        const [from, back] = [at(l / 2 + 4, -2.3 * end), at(0, -2.3 * end)];
        const way = Math.atan2(-q * end, -c * end);
        const up = walk(place, from.x, from.z, way, 1.6);
        expect(up.y, `${id}, ${end}`).toBeCloseTo(track.at[i * 3 + 1]! + 0.35, 1);
        const down = new Walker();
        expect(down.put(place, back.x, back.z, up.y, way)).toBe(true);
        for (let n = 0; n < 200; n++) down.step(place, { x: c * end, z: q * end, jump: false }, 1 / 60);
        expect(down.y, `${id}, ${end}`).toBeLessThan(0.1);
      }
    }
  });
});
