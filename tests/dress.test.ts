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
import { DRESS_MOST, trims } from '../src/render/dress/sets';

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

describe('what dressing up costs', () => {
  it('a few faces a building: close up, from afar and on the skyline', () => {
    const over: string[] = [];
    for (const id of zoned)
      for (const set of SETS)
        for (let look = 0; look < 6; look++) {
          const m = made(id);
          const [near, far, sky] = trims(m, alone(false), useOf(m.def), set, look).map(
            (t) => t.triangles,
          ) as [number, number, number];
          if (near > DRESS_MOST || far > 26 || sky > 3 || near < 12)
            over.push(`${id} ${set} ${look}: ${near}, ${far}, ${sky}`);
        }
    expect(over).toEqual([]);
  });
});

beforeAll(() => void zoned.map(made), 60_000);
afterAll(() => designs.clear());
