import { Group } from 'three';
import { describe, expect, it } from 'vitest';
import type { OwnCar } from '../src/street/cars';
import { CityPlace } from '../src/street/cityPlace';
import { GaragePart } from '../src/street/garagePart';
import type { StreetHost } from '../src/street/parts';
import type { Place } from '../src/street/place';
import { ToyBoat } from '../src/street/boat';
import { ToyTram } from '../src/street/tram';
import { streetTown, type StreetTown } from './streetTown';

const RAIL = 'tests/fixtures/streets/rail.citybloom';

/** The street as the garage's part is given it, without a screen: whoever boards is written down. */
function downIn(town: StreetTown, at: { x: number; y: number; z: number }) {
  const info = { render: { frame: 0 } };
  const place = new CityPlace(town.city);
  const boarded: OwnCar[] = [];
  const gone: unknown[] = [];
  const renderer = {
    traffic: { flow: town.flow },
    transit: town.transit,
    railVehicles: town.rail,
    vehicleLights: { night: 0 },
    calm: { soft: false },
    renderer: { info },
  };
  const pressed: string[] = [];
  const down = { act: null as string | null, controls: { press: (p: string) => pressed.push(p) } };
  const host = {
    game: { renderer, street: down },
    sounds: { play: () => undefined },
    self: { ...at, heading: 0, speed: 0, colours: { cap: '#d8433b', shirt: '#2f7fd0' } },
    scene: new Group(),
    place,
    car: null as OwnCar | null,
    board(car: OwnCar) {
      host.scene.add(car.group);
      host.car = car;
      boarded.push(car);
    },
    inTheWay(body: unknown) {
      town.flow.strangers.push(body as never);
      return () => gone.push(body);
    },
    sound: () => null,
    say: () => undefined,
  };
  const part = new GaragePart(host as unknown as StreetHost);
  /** Frames of the city, the player's own turn first, as the game has them. */
  const run = (ticks: number) => {
    for (let k = 0; k < ticks; k++) {
      part.frame(1 / 8);
      town.step(1);
      info.render.frame++;
    }
  };
  return { host, part, run, boarded, gone, pressed, down };
}

const drawn = (g: Group, name: string) =>
  (g.children.find((o) => o.name === name) as unknown as { count: number } | undefined)?.count ?? 0;

describe('the garage down in the street', () => {
  it('draws the buses and trams that are near, and leaves the others to the city', async () => {
    const town = await streetTown(RAIL);
    town.step(4);
    const buses = () => town.transit.busPoses.length;
    const all = buses();
    expect(all).toBeGreaterThan(0);
    const m = town.rail.trams.loops[0]!.movers[0]!;
    const { part, run, host } = downIn(town, { x: m.x, y: m.y, z: m.z });
    run(2);
    const near = part.fleet.count;
    // A tram is three cars, and at least the one beside them is here.
    expect(
      drawn(part.fleet.group, 'fleet-tram-near') + drawn(part.fleet.group, 'fleet-tram-far'),
    ).toBeGreaterThanOrEqual(2);
    expect(buses()).toBe(all);
    const city = drawn(town.transit.group, 'buses');
    expect(city).toBeLessThanOrEqual(all);
    // Off to the far corner of the map: the city draws every one itself again.
    Object.assign(host.self, { x: 4000, z: 4000 });
    run(2);
    expect(near).toBeGreaterThan(0);
    expect(part.fleet.count).toBe(0);
    expect(drawn(town.transit.group, 'buses')).toBe(all);
    part.dispose();
    expect(town.flow.near).toBeNull();
  }, 120_000);

  it('a tram that stands can be driven off along its own rails; its line runs one short until it is left', async () => {
    const town = await streetTown(RAIL);
    const loop = town.rail.trams.loops[0] ?? (town.step(4), town.rail.trams.loops[0]!);
    town.step(4);
    const n = loop.movers.length;
    let m = loop.movers[0]!;
    for (let k = 0; k < 2000 && !(m.v === 0 && m.dwell > 2 && !m.join); k++) {
      town.step(1);
      m = loop.movers.find((o) => o.v === 0 && o.dwell > 2 && !o.join) ?? m;
    }
    const beside = {
      x: m.x - Math.sin(m.heading) * 2.4,
      y: m.y + 0.3,
      z: m.z + Math.cos(m.heading) * 2.4,
    };
    const { part, run, boarded, host, gone } = downIn(town, beside);
    const offer = part.offer();
    expect(offer?.label).toBe('Drive tram');
    offer!.go();
    const car = boarded[0]!;
    const tram = car.body as ToyTram;
    expect(tram).toBeInstanceOf(ToyTram);
    // It is where the city's own stood, all three cars of it.
    const mid = tram.cars[1]!;
    expect(Math.hypot(mid.x - m.x, mid.z - m.z)).toBeLessThan(1);
    expect(Math.cos(mid.heading - m.heading)).toBeGreaterThan(0.99);
    run(20);
    expect(loop.movers.length).toBe(n - 1);
    // Off it goes, and never into anybody.
    let far = 0;
    for (let k = 0; k < 240; k++) {
      const [x, z] = [tram.x, tram.z];
      for (let i = 0; i < 8; i++) tram.step(host.place, { go: 1, brake: 0, steer: 0 }, 1 / 64);
      Object.assign(host.self, { x: tram.x, y: tram.y, z: tram.z });
      far += Math.hypot(tram.x - x, tram.z - z);
      run(1);
      const [c, s] = [Math.cos(tram.heading), Math.sin(tram.heading)];
      for (const o of town.flow.movers) {
        if (o.gone || o.size < 0.6 || Math.abs(o.y - tram.y) > 2) continue;
        const [dx, dz] = [o.x - tram.x, o.z - tram.z];
        const [u, v] = [dx * c + dz * s, dz * c - dx * s];
        if (Math.abs(Math.cos(o.heading - tram.heading)) > 0.9 && Math.abs(v) < 1.2)
          expect(Math.abs(u), `a ${o.kind} in it`).toBeGreaterThan(4.5 + o.half - 1.5);
      }
    }
    expect(far).toBeGreaterThan(40);
    // Left and driven home: the line has it back.
    car.dispose();
    host.car = null;
    run(1);
    expect(gone.length).toBe(2);
    for (let k = 0; k < 400 && loop.movers.length < n; k++) run(2);
    expect(town.rail.trams.loops[0]!.movers.length).toBe(n);
    part.dispose();
  }, 240_000);

  it('by the water there is a boat, one with a motor and one with oars in turn, and up in the town there is none', async () => {
    const town = await streetTown('Saves/Town20k.citybloom');
    const { part, host, boarded, run } = downIn(town, { x: 1030, y: 0.5, z: 1390 });
    host.place.look(1030, 1390);
    const kinds = new Set<string>();
    for (let k = 0; k < 2; k++) {
      const offer = part.offer();
      expect(offer?.label).toBe('Boat');
      offer!.go();
      const car = boarded.at(-1)!;
      kinds.add(car.model);
      const boat = car.body as ToyBoat;
      expect(boat).toBeInstanceOf(ToyBoat);
      expect(boat.floats(host.place, boat.x, boat.z, boat.heading)).toBe(true);
      for (let i = 0; i < 40; i++) {
        boat.step(host.place, { go: 1, brake: 0, steer: 0 }, 1 / 30);
        run(1);
      }
      expect(car.lands(host.place) || boat.v > 1).toBe(true);
      host.car = null;
      car.dispose();
    }
    expect([...kinds].sort()).toEqual(['motorboat', 'rowboat']);
    Object.assign(host.self, { x: 413, y: 10.4, z: 961 });
    host.place.look(413, 961);
    expect(part.offer()?.label).not.toBe('Boat');
    part.dispose();
  }, 120_000);

  it('a second boat isn’t put on top of the first, and gets away from beside it', async () => {
    const town = await streetTown('Saves/Town20k.citybloom');
    const { part, host, boarded } = downIn(town, { x: 1030, y: 0.5, z: 1390 });
    const { place } = host;
    place.look(1030, 1390);
    part.offer()!.go();
    const first = boarded[0]!;
    // Out again where they got in: it lies there still.
    host.car = null;
    first.show(1 / 60, false);
    expect(Math.hypot(first.stranger.x - 1030, first.stranger.z - 1390)).toBeLessThan(8);
    place.parked.push(Object.assign(first.stranger, { y: 0 }) as never);
    const offer = part.offer();
    expect(offer?.label).toBe('Boat');
    offer!.go();
    const [a, b] = [first.body, boarded[1]!.body as ToyBoat];
    const [c, s] = [Math.cos(a.heading), Math.sin(a.heading)];
    for (const k of [-1, 0, 1]) {
      const [u, v] = [
        b.x + Math.cos(b.heading) * b.size.half * k - a.x,
        b.z + Math.sin(b.heading) * b.size.half * k - a.z,
      ];
      const beside = Math.abs(v * c - u * s) > a.size.wide + b.size.wide * 0.9;
      expect(beside || Math.abs(u * c + v * s) > a.size.half).toBe(true);
    }
    // Ahead or astern, as anybody would try: one of them takes it away.
    const from = { x: b.x, z: b.z, heading: b.heading };
    const far = [1, 0].map((go) => {
      b.put(place, from.x, from.z, 0, from.heading);
      for (let i = 0; i < 180; i++) {
        place.look(b.x, b.z);
        b.step(place, { go, brake: 1 - go, steer: 0 }, 1 / 30);
      }
      return Math.hypot(b.x - from.x, b.z - from.z);
    });
    expect(Math.max(...far)).toBeGreaterThan(5);
    part.dispose();
  }, 120_000);

  it('out in the middle of the water there is a way to the nearest bank, and ashore', async () => {
    const town = await streetTown('Saves/Town20k.citybloom');
    const { part, host, boarded, pressed, down } = downIn(town, { x: 1030, y: 0.5, z: 1390 });
    const { place } = host;
    place.look(1030, 1390);
    part.offer()!.go();
    const car = boarded[0]!;
    const boat = car.body as ToyBoat;
    // By the bank there is only Hop out.
    expect(car.lands(place)).toBe(true);
    expect(part.offer()).toBeNull();
    // (The river is some ninety metres wide here.)
    for (const [x, z] of [
      [1080, 1390],
      [1052, 1510],
      [1125, 1250],
    ] as const) {
      place.look(x, z);
      boat.put(place, x, z, 0, 0.4);
      expect(car.lands(place)).toBe(false);
      const from = { x: boat.x, z: boat.z };
      expect(part.offer()?.label).toBe('To the bank');
      part.offer()!.go();
      expect(car.lands(place)).toBe(true);
      expect(boat.floats(place, boat.x, boat.z, boat.heading)).toBe(true);
      expect(Math.hypot(boat.x - from.x, boat.z - from.z)).toBeLessThan(55);
      // (The street looks round for what can be done six times a second: before that there is no hopping out.)
      down.act = null;
      part.frame(1 / 60);
      expect(pressed).toEqual([]);
      down.act = 'out';
      part.frame(1 / 60);
      part.frame(1 / 60);
      expect(pressed.splice(0)).toEqual(['act']);
      // (They stand on it, not in the water.)
      const at = car.beside(1);
      expect(place.deep(at.x, at.z)).toBe(false);
    }
    part.dispose();
  }, 120_000);

  it('a wedged bus shows its button long enough to be tapped before it leaps by itself', async () => {
    const town = await streetTown('Saves/Town20k.citybloom');
    const { part, host } = downIn(town, { x: 1030, y: 0.5, z: 1390 });
    expect(part.bring('bus')).toBe(true);
    const b = host.car!.body;
    // A yard just bigger than the bus.
    const yard: Place = {
      floor: () => 0,
      walls: (_x, _z, _r, _y0, _y1, see) => {
        const [u, v] = [b.size.half + 0.6, b.size.wide + 0.5];
        const c = [
          [-u, -v],
          [u, -v],
          [u, v],
          [-u, v],
        ] as const;
        c.forEach(([ax, az], k) => {
          const [bx, bz] = c[(k + 1) % 4]!;
          see({ ax, az, bx, bz, y0: 0, y1: 4 });
        });
      },
      posts: () => undefined,
    };
    b.put(yard, 0, 0, 1, 0);
    let shown = 0;
    for (let t = 0; t < 20 && !b.lost; t += 1 / 60) {
      b.step(yard, { go: 1, brake: 0, steer: 0 }, 1 / 60, () => true);
      if (part.offer()?.label === 'Lift me out') shown += 1 / 60;
    }
    expect(b.lost).toBe(true);
    expect(shown).toBeGreaterThan(1.2);
    part.dispose();
  }, 120_000);
});
