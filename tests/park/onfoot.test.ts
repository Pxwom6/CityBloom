import { Color, Matrix4, Vector3 } from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { ClientWorld } from '../../src/client/world';
import { closeBy, Crowd, endCloseBy, nextCloseBy } from '../../src/render/crowd';
import { ParkFolk } from '../../src/render/parkFolk';
import { LIFT, ParkGround } from '../../src/render/parkGround';
import type { WeatherLook, WeatherUniforms } from '../../src/render/weather';
import { fineOf, frameOf, toPark, toWorld, type ParkFrame } from '../../src/sim/park/plan';
import { Blobs } from '../../src/street/blobs';
import { CityPlace } from '../../src/street/cityPlace';
import { Lawn } from '../../src/street/lawn';
import { Townsfolk } from '../../src/street/people';
import { underfoot } from '../../src/street/underfoot';
import { Walker } from '../../src/street/walker';
import { streetTown } from '../streetTown';

/** What lies in a park, and who strolls in it, to the player who has come in on foot. */
let world: ClientWorld;
let place: CityPlace;
let f: ParkFrame;
const none = {} as WeatherUniforms;
const summer = { season: [0, 1, 0, 0], snow: 0 } as unknown as WeatherLook;

beforeAll(async () => {
  const { sim, city } = await streetTown('Saves/Ashton.citybloom');
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 1e6 });
  const near = [60, 70, 80, 90, 100].flatMap((x) => [1440, 1450, 1460].map((z) => ({ x, z })));
  expect(near.some((at) => sim.dispatch({ type: 'buildPark', ...at }).ok)).toBe(true);
  for (const kind of ['carousel', 'teacups'] as const) {
    const spots = [32, 40, 48, 56].flatMap((v) => [-24, 24, -12, 12, 0].map((u) => ({ u, v })));
    expect(spots.some((at) => sim.dispatch({ type: 'placeRide', kind, turn: 0, ...at }).ok)).toBe(true);
  }
  world = new ClientWorld(sim.snapshot());
  f = frameOf(world.park!)!;
  const ground = new ParkGround(world, none);
  ground.drawPaths(world.park!, f);
  const park = () => ({ things: [], edge: [], laid: ground.laid.values() });
  place = new CityPlace({ ...city, world, park });
}, 120_000);

/** The path from the gate on: is this on it (well within), or well off it? */
const onPath = (x: number, z: number, by: number): boolean => {
  const at = toPark(f, x, z);
  return [-by, by].every((du) =>
    [-by, by].every((dv) => world.park!.paths[fineOf(at.x + du, at.z + dv)] === 1),
  );
};

describe('on foot in a park', () => {
  it('feet stand on its paths, not in them, and hear them', () => {
    const w = new Walker();
    const to = toWorld(f, 0, 14);
    place.look(to.x, to.z);
    expect(onPath(to.x, to.z, 0.5)).toBe(true);
    expect(w.put(place, to.x, to.z, 40)).toBe(true);
    const ground = world.ground.h(w.x, w.z);
    expect(w.y - ground).toBeGreaterThan(LIFT - 0.04);
    expect(w.y - ground).toBeLessThan(LIFT + 0.04);
    const under = (x: number, y: number, z: number) => underfoot(world, () => false, 0, x, y, z);
    expect(under(w.x, w.y, w.z)).toBe('stone');
    expect(under(w.x, ground, w.z)).toBe('grass');
  });

  it('no grass grows through them, and beside them it does', () => {
    const lawn = new Lawn(none);
    const at = toWorld(f, 0, 14);
    place.look(at.x, at.z);
    lawn.update(place, at.x, at.z, summer, () => false);
    const m = new Matrix4();
    const p = new Vector3();
    let [on, off] = [0, 0];
    for (const mesh of [lawn.mesh, lawn.blooms])
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, m);
        p.setFromMatrixPosition(m);
        // (Its outer corners are cut off: there it is grass.)
        if (onPath(p.x, p.z, 1.4)) on++;
        else off++;
      }
    expect(on).toBe(0);
    expect(off).toBeGreaterThan(40);
  });

  it('its guests near the player are handed over to the street, each once, and given back', () => {
    const folk = new ParkFolk(world, 60);
    folk.lay(world.park!);
    const at = toWorld(f, 0, 14);
    folk.update(f, 200, 13, 0, 0);
    const all = folk.crowd.count;
    expect(all).toBeGreaterThan(20);
    try {
      Object.assign(closeBy, { on: true, x: at.x, z: at.z });
      folk.update(f, 200, 13, 0, 0);
      const near = [...closeBy.list];
      expect(near.length).toBeGreaterThan(5);
      expect(folk.crowd.count + near.length).toBe(all);
      expect(new Set(near.map((g) => g.id)).size).toBe(near.length);
      for (const g of near) expect(g.y - world.ground.h(g.x, g.z)).toBeCloseTo(LIFT, 5);
      const street = new Townsfolk();
      const me = { x: at.x, z: at.z, heading: 0, speed: 0, half: 0.3, wide: 0.3 };
      street.update([], near, at, me, 1 / 60, 0, new Blobs());
      street.end();
      // (Head, shirt, hair, arms and legs of each; and nobody is near enough to a computer's player to be plainer.)
      const drawn = street.group.children.map((c) => (c as unknown as { count: number }).count);
      expect(drawn).toEqual([...Array<number>(7).fill(near.length), 0]);
    } finally {
      Object.assign(closeBy, { on: false, list: [] });
    }
    folk.update(f, 200, 13, 0, 0);
    expect(folk.crowd.count).toBe(all);
    expect(closeBy.list).toEqual([]);
  });

  it('of a crowd too big for the street it is the nearest who have faces', () => {
    const crowd = new Crowd(400, 1);
    // (In no order at all: the nearest come last as often as first.)
    const all = Array.from({ length: 300 }, (_, i) => ({ i, off: 1 + ((i * 97) % 300) / 12 }));
    const frame = () => {
      crowd.begin();
      for (const { i, off } of all) crowd.stroll(i, 50 + off, 0, 70, 0, new Color(), 0, 1);
      crowd.end(0);
      return closeBy.list.map((g) => g.x - 50).sort((a, b) => a - b);
    };
    try {
      for (const [phone, most] of [
        [true, 40],
        [false, 120],
      ] as const) {
        endCloseBy();
        nextCloseBy(50, 70, phone);
        frame();
        nextCloseBy(50, 70, phone);
        const near = frame();
        expect(near).toHaveLength(most);
        expect(near.at(-1)).toBeCloseTo(1 + (most - 1) / 12, 6);
        expect(crowd.count + near.length).toBe(all.length);
        // They go, and whoever is left is handed over again however far off.
        const left = all.splice(20);
        nextCloseBy(50, 70, phone);
        frame();
        nextCloseBy(50, 70, phone);
        expect(frame()).toHaveLength(20);
        all.push(...left);
      }
    } finally {
      endCloseBy();
    }
  });
});
