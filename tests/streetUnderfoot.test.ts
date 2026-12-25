import { beforeAll, describe, expect, it } from 'vitest';
import { CityPlace } from '../src/street/cityPlace';
import { tour } from '../src/street/tour';
import { underfoot } from '../src/street/underfoot';
import { Walker } from '../src/street/walker';
import { streetTown, type StreetTown } from './streetTown';

/** What footsteps sound like is what is under them, where somebody really stands. */
describe('underfoot', () => {
  let town: StreetTown;
  beforeAll(async () => {
    town = await streetTown('Saves/Ashton.citybloom');
  }, 120_000);

  const at = (w: { x: number; y: number; z: number }, snow = 0) =>
    underfoot(town.world, (x, z, m) => town.roads.onRoad(x, z, m), snow, w.x, w.y, w.z);

  it('a pavement and a lane are stone all along the streets, and snow when it lies deep', () => {
    const place = new CityPlace(town.city);
    const w = new Walker();
    for (const by of ['foot', 'lane'] as const)
      for (const seed of [1, 2, 3]) {
        const points = tour(town.world, { seed, length: 600, by });
        const other: string[] = [];
        for (const p of points) {
          place.look(p.x, p.z);
          if (!w.put(place, p.x, p.z, p.y + 3)) continue;
          // (Set down beside a parked car or a post rather than on it, still on the road.)
          if (Math.hypot(w.x - p.x, w.z - p.z) > 1) continue;
          const under = at(w);
          if (under !== 'stone')
            other.push(`${under} at ${w.x.toFixed(1)},${w.y.toFixed(2)},${w.z.toFixed(1)}`);
          expect(at(w, 0.6)).toBe('snow');
        }
        expect(points.length).toBeGreaterThan(200);
        expect(other, `${by} ${seed}`).toEqual([]);
      }
  });

  it("a garden is grass, a shop's yard is paved, open country is grass, and wading is water", () => {
    const { world } = town;
    let homes = 0;
    let shops = 0;
    for (const b of world.buildings.values()) {
      if (town.roads.onRoad(b.x, b.z, 0.6)) continue;
      const under = at({ x: b.x, y: b.y + 0.05, z: b.z });
      if (b.def.startsWith('R')) homes += under === 'grass' ? 1 : 0;
      else shops += under === 'stone' ? 1 : 0;
      expect(under).toBe(b.def.startsWith('R') ? 'grass' : 'stone');
    }
    expect(homes).toBeGreaterThan(20);
    expect(shops).toBeGreaterThan(5);
    let country = 0;
    for (let x = 60; x < 2000; x += 97)
      for (let z = 60; z < 2000; z += 89) {
        const y = world.ground.h(x, z);
        if (y < 3 || world.buildingAt(x, z) || world.civicAt(x, z) !== null) continue;
        if (town.roads.onRoad(x, z, 0.6)) continue;
        expect(at({ x, y, z })).toBe('grass');
        country++;
      }
    expect(country).toBeGreaterThan(50);
    expect(at({ x: 500, y: -0.3, z: 500 })).toBe('water');
  });
});
