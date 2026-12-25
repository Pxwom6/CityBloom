import { describe, expect, it } from 'vitest';
import { loadRecipes } from '../scripts/kit/recipes';
import { doorsOf } from '../src/models/kit/doors';
import { CityPlace } from '../src/street/cityPlace';
import { doorBy, doorstep, doorUp, type StreetDoor } from '../src/street/doors';
import { along, tour } from '../src/street/tour';
import { Standing } from '../src/street/place';
import { WALK, Walker, type Steps } from '../src/street/walker';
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

  // Half the lots in the hills stand on a wall of a metre or more, and nobody can walk up it.
  for (const file of ['Saves/Ashton.citybloom', 'public/demo.citybloom'])
    it(`${file}: whoever walks from the pavement straight at a front door is asked in, up a wall or not`, async () => {
      const town = await streetTown(file);
      const place = new CityPlace(town.city);
      const seen = new Set<string>();
      let [doors, asked, up] = [0, 0, 0];
      for (const seed of [1, 2, 3, 4, 5]) {
        const path = tour(town.world, { seed, length: 900, by: 'foot' });
        for (let m = 0; m < 900; m += 12) {
          const p = along(path, m);
          place.look(p.x, p.z);
          for (const b of place.buildings) {
            const ways = place.doors(b);
            const d = ways[0]!;
            const [ox, oz] = [Math.cos(d.out), Math.sin(d.out)];
            const far = (p.x - d.x) * ox + (p.z - d.z) * oz;
            if (seen.has(b.kind + b.id) || far < 1 || far > 16 || Math.hypot(p.x - d.x, p.z - d.z) > 22)
              continue;
            seen.add(b.kind + b.id);
            const w = new Walker();
            if (!w.put(place, d.x + ox * far, d.z + oz * far, p.y + 0.5, d.out + Math.PI)) continue;
            if (Math.abs(w.y - p.y) > 1) continue;
            doors++;
            for (let k = 0; k < 60 * 12; k++) {
              const by = doorBy(ways, w.x, w.y, w.z);
              const above = by ? null : doorUp(ways, b.standing, w.x, w.y, w.z);
              if (by || above) {
                asked++;
                if (above) up++;
                break;
              }
              const to = { x: d.x - w.x, z: d.z - w.z };
              const n = Math.max(1, Math.hypot(to.x, to.z)) / 0.6;
              w.step(place, { x: to.x / n, z: to.z / n, jump: false, side: 0 } as Steps, 1 / 60);
            }
          }
        }
      }
      console.log(file, doors, 'front doors, asked in at', asked, 'of them from below:', up);
      expect(doors).toBeGreaterThan(100);
      expect(asked / doors).toBeGreaterThan(0.95);
    }, 120_000);

  it('from below only a door straight above, at the lot’s own edge, and never one they can walk to', () => {
    // (A lot 16 m wide and 12 deep, its house 4 m back from the front, two metres above the pavement.)
    const lot = new Standing({ x0: -8, x1: 8, z0: -6, z1: 6 } as ConstructorParameters<typeof Standing>[0], {
      x: 100,
      y: 12,
      z: 50,
      yaw: 0,
    });
    const door: StreetDoor = { x: 100, y: 12, z: 48, out: -Math.PI / 2, wide: 1.2 };
    const at = (x: number, y: number, z: number) => doorUp([door], lot, x, y, z)?.door ?? null;
    expect(at(100, 10, 43.6)).toBe(0);
    expect(at(101.5, 10, 43.6)).toBe(0);
    // Too far along the wall, too far out in the road, on the lawn, and at the back.
    expect(at(103, 10, 43.6)).toBeNull();
    expect(at(100, 10, 42)).toBeNull();
    expect(at(100, 12, 43.6)).toBeNull();
    expect(at(100, 10, 56.5)).toBeNull();
    // A cliff is no wall.
    expect(at(100, 5, 43.6)).toBeNull();
  });
});
