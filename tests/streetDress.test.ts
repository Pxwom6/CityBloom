import { Vector3, type BufferAttribute } from 'three';
import { describe, expect, it } from 'vitest';
import { isRail } from '../src/data/roads';
import type { WeatherLook } from '../src/render/weather';
import { CityPlace } from '../src/street/cityPlace';
import { Lawn } from '../src/street/lawn';
import { sidesOf, Stonework } from '../src/street/stonework';
import { offTheTrack } from '../src/street/trains';
import { streetTown } from './streetTown';

/** What the street view adds to the ground near the player, and the trains that go by (src/street/). */
const SPRING: WeatherLook = {
  ...{ snow: 0, wet: 0 },
  season: [1, 0, 0, 0],
} as unknown as WeatherLook;
const UNIFORMS = { uSeason: { value: null } } as unknown as ConstructorParameters<typeof Lawn>[0];

describe('the ground near the player', () => {
  it('has stones on every plinth that stands out of a hill, in front of it and down into the ground', async () => {
    const town = await streetTown('public/demo.citybloom');
    const place = new CityPlace(town.city);
    const stones = new Stonework();
    let dressed = 0;
    let most = 0;
    let n = 0;
    for (const b of town.world.buildings.values()) {
      if (b.state === 0 || n++ % 25) continue;
      place.look(b.x, b.z);
      for (let k = 0; k < 40; k++) {
        place.look(b.x, b.z);
        stones.update(place);
      }
      const [courses, rest] = stones.meshes;
      if (!courses!.visible) continue;
      dressed++;
      const at = courses!.geometry.getAttribute('position') as BufferAttribute;
      const face = courses!.geometry.getAttribute('normal') as BufferAttribute;
      most = Math.max(most, at.count + (rest!.geometry.getAttribute('position')?.count ?? 0));
      for (let i = 0; i < at.count; i += 99) {
        const [a, b, c] = [0, 1, 2].map((k) => new Vector3().fromBufferAttribute(at, i + k)) as [
          Vector3,
          Vector3,
          Vector3,
        ];
        const out = new Vector3().fromBufferAttribute(face, i);
        const { x, y, z } = a.clone().add(b).add(c).divideScalar(3);
        // Seen from outside, not from within the hill.
        expect(b.sub(a).cross(c.sub(a)).dot(out)).toBeGreaterThan(0);
        // A step back from it is the lot it holds up: some building's own ground, no lower than the stones' top.
        const [bx, bz] = [x - out.x * 0.2, z - out.z * 0.2];
        const held = place.buildings.some((o) => o.standing.floor(bx, bz, y + 8) >= y - 0.35);
        expect(held, `${x.toFixed(1)},${y.toFixed(1)},${z.toFixed(1)}`).toBe(true);
      }
    }
    expect(dressed).toBeGreaterThan(5);
    // (All of it in two draws, and no more than one house's worth of triangles or two.)
    expect(most / 3).toBeLessThan(16_000);
    stones.dispose();
  }, 120_000);

  it('knows a plinth from a wall: four sides to a lot, as wide and as deep as it is', async () => {
    const town = await streetTown('Saves/Ashton.citybloom');
    for (const b of [...town.world.buildings.values()].filter((b) => b.state !== 0).slice(0, 60)) {
      const sides = sidesOf(town.city.building(b));
      const long = sides.reduce((sum, s) => sum + Math.hypot(s.bx - s.ax, s.bz - s.az), 0);
      expect(long, b.def).toBeCloseTo((b.w + b.d) * 16, 0);
    }
  }, 60_000);

  it('has tufts in the grass and none on the road, and none under snow', async () => {
    const town = await streetTown('Saves/Ashton.citybloom');
    const place = new CityPlace(town.city);
    const lawn = new Lawn(UNIFORMS);
    const onRoad = (x: number, z: number) => town.roads.onRoad(x, z, 0.3);
    let seen = 0;
    for (const b of [...town.world.buildings.values()].slice(0, 40)) {
      place.look(b.x, b.z);
      lawn.update(place, b.x, b.z, SPRING, onRoad);
      seen += lawn.mesh.count;
      const m = lawn.mesh.instanceMatrix.array;
      for (let i = 0; i < lawn.mesh.count; i++) {
        const [x, z] = [m[i * 16 + 12]!, m[i * 16 + 14]!];
        expect(Math.hypot(x - b.x, z - b.z)).toBeLessThan(20);
        const lot = town.world.buildingAt(x, z) || town.world.civicAt(x, z) !== null;
        expect(onRoad(x, z) && !lot, `${x},${z}`).toBe(false);
      }
    }
    expect(seen).toBeGreaterThan(400);
    lawn.update(place, 500, 500, { ...SPRING, snow: 1 }, onRoad);
    expect(lawn.mesh.count + lawn.blooms.count).toBe(0);
    lawn.dispose();
  }, 60_000);
});

describe('a train that comes by', () => {
  it('has whoever stands on the track hop off it, and leaves everybody else alone', async () => {
    const town = await streetTown('Saves/Town20k.citybloom');
    const { net, netState } = town.world;
    const rails = [...netState.segments.values()].filter((s) => isRail(s.type));
    expect(rails.length).toBeGreaterThan(0);
    for (const s of rails.slice(0, 12)) {
      const curve = net.curve(s.id);
      const p = curve.pointAt(curve.length / 2);
      const t = curve.tangentAt(curve.length / 2);
      for (const off of [-3, -0.4, 0, 1.2, 3.8]) {
        const at = { x: p.x - t.z * off, y: 5, z: p.z + t.x * off };
        const train = [{ kind: 'train', x: p.x + t.x * 20, y: 5, z: p.z + t.z * 20 }];
        const to = offTheTrack(town.world, train, at, 0.3)!;
        expect(to).not.toBeNull();
        expect(net.nearestSegment(to, 40, (id) => id === s.id)!.d).toBeGreaterThan(4.5);
        // Once there they are left in peace, and so is anybody while there is only a tram, or one far below.
        expect(offTheTrack(town.world, train, { ...to, y: 5 }, 0.3)).toBeNull();
        expect(offTheTrack(town.world, [{ ...train[0]!, kind: 'tram' }], at, 0.3)).toBeNull();
        expect(offTheTrack(town.world, train, { ...at, y: 14 }, 0.3)).toBeNull();
        expect(offTheTrack(town.world, [], at, 0.3)).toBeNull();
      }
    }
  }, 60_000);
});
