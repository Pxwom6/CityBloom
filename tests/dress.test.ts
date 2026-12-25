import { Vector4 } from 'three';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { loadRecipes } from '../scripts/kit/recipes';
import { ZONED_DEFS } from '../src/data/buildings';
import { alone, tried } from '../scripts/lib/dressCheck';
import { DRESSES } from '../src/data/dress';
import type { BakedModel } from '../src/models/baked';
import { makeDesign } from '../src/models/kit/design';
import { targetOf } from '../src/models/spec';
import { useOf } from '../src/render/assets/handmade';
import { hooksOf } from '../src/render/dress/hooks';
import { codeOf, FarLights, KIND, RECORD, simpler, stand, type FarItem } from '../src/render/dress/afar';
import { DRESS_MOST, trimmed } from '../src/render/dress/sets';

/**
 * Dressing up, over every design there is: nothing floats, nothing cuts through a wall, nothing leaves its lot. The
 * places are found by one way of looking at a building (`hooks.ts`: what stands over a point) and tried here by
 * another (`scripts/lib/dressCheck.ts`: how much of the building one sees all round from a point).
 */

const recipes = await loadRecipes();
const designs = new Map<string, BakedModel>();
const made = (id: string): BakedModel => {
  let m = designs.get(id);
  if (!m) {
    const { kind, def, design } = targetOf(id)!;
    designs.set(
      id,
      (m = makeDesign(
        recipes.find((r) => r.id === id)!,
        { kind, def, design },
      )),
    );
  }
  return m;
};
const zoned = recipes.filter((r) => ZONED_DEFS.has(r.id.slice(0, 4))).map((r) => r.id);
const SETS = DRESSES.map((d) => d.id);

describe('the places to dress a building up at', () => {
  it('are on every design a town is made of', () => {
    const bare = zoned.filter((id) => !hooksOf(made(id)).lines.length);
    expect(bare).toEqual([]);
    // (A few have no door a person could walk up to and knock on: a caravan, a glasshouse, a tower on legs.)
    const shut = zoned.filter((id) => !hooksOf(made(id)).doors.length);
    expect(shut.length).toBeLessThan(zoned.length * 0.06);
    const homes = zoned.filter((id) => id.startsWith('R0'));
    const paved = homes.filter((id) => !hooksOf(made(id)).yard.some((s) => s.lawn));
    expect(paved).toEqual([]);
  });

  it('come out the same however often they are asked for, and for a building not of the game’s own', () => {
    const m = made('R001');
    expect(hooksOf(m)).toBe(hooksOf(m));
    const again = hooksOf({ ...m, id: 'mine', positions: m.positions.slice() });
    expect(again).toEqual(hooksOf(m));
  });
});

for (const set of SETS)
  describe(`dressed for ${set}`, () => {
    for (const kind of ['R', 'C', 'I'])
      it(`${{ R: 'homes', C: 'shops and offices', I: 'works' }[kind]!} have nothing floating, nothing through a wall and nothing off the lot`, () => {
        const wrong: string[] = [];
        let things = 0;
        zoned
          .filter((id) => id.startsWith(kind))
          .forEach((id, n) => {
            const { faults, things: many } = tried(made(id), set, n % 7, n % 2 === 1);
            things += many;
            for (const { what, why, at } of faults)
              wrong.push(`${id}: ${what} ${why} at ${at.map((v) => v.toFixed(2)).join(', ')}`);
          });
        expect(things).toBeGreaterThan(500);
        expect(wrong).toEqual([]);
      });
  });

describe('from afar', () => {
  /** How far a point is from the nearest of a building's lines. */
  const off = (lines: readonly { at: number[] }[], [x, y, z]: readonly number[]): number =>
    Math.min(
      ...lines.flatMap(({ at }) =>
        Array.from({ length: at.length / 3 - 1 }, (_, k) => {
          const [a, b] = [at.slice(k * 3, k * 3 + 3), at.slice(k * 3 + 3, k * 3 + 6)];
          const d = a.map((v, i) => b[i]! - v);
          const p = [x! - a[0]!, y! - a[1]!, z! - a[2]!];
          const l = d.reduce((s, v) => s + v * v, 0) || 1;
          const t = Math.min(1, Math.max(0, p.reduce((s, v, i) => s + v * d[i]!, 0) / l));
          return Math.hypot(...p.map((v, i) => v - t * d[i]!));
        }),
      ),
    );

  it('a string runs where the near one hangs, and what stands in a yard stands there', () => {
    const wrong: string[] = [];
    let [strings, marks] = [0, 0];
    for (const id of zoned)
      for (const set of SETS) {
        const m = made(id);
        const { afar } = trimmed(m, alone(false), useOf(m.def), set, 1);
        const { lines, yard } = hooksOf(m);
        for (let i = 0; i < afar.length; i += RECORD) {
          const [x, y, z, code, dx, dy, dz, thick] = [...afar.slice(i, i + RECORD)] as number[];
          const kind = Math.floor(code! / 1024) % 4;
          if (kind === KIND.lights || kind === KIND.flags) {
            strings++;
            // Its ends and its middle: no further off than a curly gable's corners are smoothed over.
            for (const t of [0, 0.5, 1]) {
              const far = off(lines, [x! + t * dx!, y! + t * dy!, z! + t * dz!]);
              if (far > 1.5) wrong.push(`${id} ${set}: a string ${far.toFixed(2)} m off its line`);
            }
          } else {
            marks++;
            if (!yard.some((s) => Math.hypot(s.x - x!, s.z - z!) < 1e-3))
              wrong.push(`${id} ${set}: something in no yard`);
          }
          if (!(thick! > 0.1 && thick! < 3) || Math.hypot(dx!, dy!, dz!) > 80)
            wrong.push(`${id} ${set}: ${thick} thick`);
        }
      }
    expect(wrong).toEqual([]);
    expect(strings).toBeGreaterThan(zoned.length * SETS.length);
    expect(marks).toBeGreaterThan(100);
  });

  it('leaves out only the corners that don’t matter, and turns with its building', () => {
    const bend = [0, 0, 0, 1, 0.1, 0, 2, 0, 0, 3, 0, 4];
    expect(simpler(bend, 0.35)).toEqual([0, 0, 0, 2, 0, 0, 3, 0, 4]);
    expect(simpler(bend, 0.05)).toEqual(bend);
    const out = new Float32Array(RECORD * 2);
    const records = Float32Array.from([1, 2, 3, 77, 4, 0, 0, 0.2]);
    stand(out, RECORD, { x: 100, y: 10, z: 200, yaw: Math.PI / 2, height: 5, records });
    expect([...out.slice(RECORD)].map((v) => Math.round(v * 1000) / 1000)).toEqual([
      ...[103, 12, 199, 77, 0, 0, -4, 0.2],
    ]);
  });

  it('is made block by block, and gone with the last building that wears it', () => {
    const town = new Map<number, FarItem>();
    const stands = (id: number, x: number, records: number) =>
      town.set(id, { x, y: 0, z: 40, yaw: 0, height: 6, records: new Float32Array(RECORD * records) });
    const uniforms = { uNight: { value: 0 }, uLod: { value: new Vector4() }, uOverlayOn: { value: 0 } };
    const lights = new FarLights(uniforms, (id) => town.get(id) ?? null);
    const put = (id: number) => lights.set(id, town.get(id) ?? null);
    expect(lights.count).toEqual({ buildings: 0, blocks: 0, records: 0 });
    stands(1, 10, 3);
    stands(2, 300, 4);
    stands(3, 900, 5);
    for (const id of [1, 2, 3]) put(id);
    // One block a frame, so a town that is dressed all at once doesn't hold a frame up.
    lights.update(390, false, 0);
    expect(lights.count.blocks).toBe(1);
    lights.update(390, false, 16);
    expect(lights.count).toEqual({ buildings: 3, blocks: 2, records: 12 });
    // Dressed otherwise: made again, but not every frame while a whole street changes.
    stands(1, 10, 1);
    put(1);
    lights.update(390, false, 100);
    expect(lights.count.records).toBe(12);
    lights.update(390, false, 1000);
    expect(lights.count.records).toBe(10);
    // Pulled down, and with the last of them the block goes.
    lights.set(3, null);
    lights.update(390, false, 2000);
    expect(lights.count).toEqual({ buildings: 2, blocks: 1, records: 5 });
    lights.reset();
    expect(lights.count.blocks).toBe(0);
    lights.update(390, true);
    expect(lights.count.records).toBe(5);
    lights.set(1, null);
    lights.set(2, null);
    lights.update(390, true);
    expect(lights.count).toEqual({ buildings: 0, blocks: 0, records: 0 });
    expect(lights.group.children).toEqual([]);
  });

  it('says in one number what it is, which a float holds to the last digit', () => {
    const most = codeOf([], KIND.round, 1.9, 7.7) + 127 + 128 * 7;
    expect(most).toBeLessThan(2 ** 24);
    expect(Math.fround(most)).toBe(most);
  });
});

describe('what dressing up costs', () => {
  it('a few faces a building close up, and a few numbers from afar', () => {
    const over: string[] = [];
    for (const id of zoned)
      for (const set of SETS)
        for (let look = 0; look < 6; look++) {
          const m = made(id);
          const { near, afar } = trimmed(m, alone(false), useOf(m.def), set, look);
          const faces = near.triangles;
          const records = afar.length / RECORD;
          if (faces > DRESS_MOST || faces < 12 || records < 1 || records > 19)
            over.push(`${id} ${set} ${look}: ${faces}, ${records}`);
        }
    expect(over).toEqual([]);
  });
});

beforeAll(() => void zoned.map(made), 60_000);
afterAll(() => designs.clear());
