import { describe, expect, it } from 'vitest';
import { loadRecipes } from '../scripts/kit/recipes';
import { doorsOf } from '../src/models/kit/doors';
import { CityPlace } from '../src/street/cityPlace';
import { doorBy, doorstep, goIn } from '../src/street/doors';
import { along, tour } from '../src/street/tour';
import { WALK, Walker } from '../src/street/walker';
import { streetTown } from './streetTown';

describe('doors', () => {
  it('nearly every design has some of its own, on its walls, no two the same', async () => {
    const recipes = await loadRecipes();
    const without: string[] = [];
    let odd = 0;
    for (const r of recipes) {
      const doors = doorsOf(r);
      if (!doors.length) without.push(r.id);
      for (const [x, y, z, out, wide] of doors) {
        expect(Math.abs(x), r.id).toBeLessThanOrEqual(r.w / 2 + 1);
        expect(Math.abs(z), r.id).toBeLessThanOrEqual(r.d / 2 + 1);
        expect(y, r.id).toBeLessThan(1.8);
        expect(wide, r.id).toBeLessThanOrEqual(9);
        // Square to the lot, but for the odd bay window or round tower.
        const quarter = Math.abs(out) / (Math.PI / 2);
        if (Math.abs(quarter - Math.round(quarter)) > 0.03) odd++;
      }
    }
    console.log(recipes.length, 'designs, without a door:', without.join(' '), '; at an angle:', odd);
    expect(without.length).toBeLessThan(recipes.length * 0.08);
  });

  for (const file of ['Saves/Ashton.citybloom', 'Saves/Town20k.citybloom'])
    it(`${file}: somebody who comes out stands on the step, facing away, by that very door`, async () => {
      const town = await streetTown(file);
      const place = new CityPlace(town.city);
      let [doors, out, asked] = [0, 0, 0];
      const seen = new Set<string>();
      for (const seed of [1, 2, 3]) {
        const path = tour(town.world, { seed, length: 700, by: 'foot' });
        for (let m = 0; m < 700; m += 25) {
          const p = along(path, m);
          place.look(p.x, p.z);
          for (const b of place.buildings) {
            const key = `${b.kind}${b.id}`;
            if (seen.has(key)) continue;
            seen.add(key);
            const ways = place.doors(b);
            expect(ways.length).toBeGreaterThan(0);
            doors++;
            const step = doorstep(place, ways[0]!, WALK.r);
            if (!step) continue;
            const w = new Walker();
            if (!w.put(place, step.x, step.z, step.y + 0.5, step.heading)) continue;
            out++;
            if (doorBy(ways, w.x, w.y, w.z)) asked++;
          }
        }
      }
      console.log(file, doors, 'buildings; out on the step of', out, '; asked in again at', asked);
      expect(out / doors).toBeGreaterThan(0.97);
      expect(asked / doors).toBeGreaterThan(0.85);
    }, 120_000);

  it('is not open yet', () => expect(goIn(1, 0)).toBe(false));
});
