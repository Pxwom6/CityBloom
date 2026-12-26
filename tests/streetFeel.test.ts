import { Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { ROAD_TYPES } from '../src/data/roads';
import { afloat, MOTOR, OARS, pull, rise, sail, sweep, ToyBoat, type Way } from '../src/street/boat';
import { Around } from '../src/street/body';
import { DRIVE, ToyCar, type Pedals } from '../src/street/car';
import { OwnCar } from '../src/street/cars';
import { CityPlace } from '../src/street/cityPlace';
import { GARAGE_KINDS, VEHICLES } from '../src/street/garage';
import { bodyFor } from '../src/street/garageRide';
import { partsFor } from '../src/street/garage';
import { LongCar, swing } from '../src/street/long';
import { lead, leapTo, turnedRound } from '../src/street/guide';
import type { Place } from '../src/street/place';
import { railsAt, railsOf } from '../src/street/rails';
import { laneFor } from '../src/street/rescue';
import { along, tour } from '../src/street/tour';
import { bendAt, paceAt, ToyTram, Track, TRAM_CARS, TRAMWAY, tramSpeed } from '../src/street/tram';
import { drives, TOWNS } from './longDrive';
import { streetTown } from './streetTown';

/** Open ground, as high as `h` says (null: water). */
const open = (h: (x: number, z: number) => number | null = () => 0): Place => ({
  floor: h,
  walls: () => undefined,
  posts: () => undefined,
});
const onRoad = () => true;
const GO: Pedals = { go: 1, brake: 0, steer: 0 };
const dt = 1 / 60;

function dice(seed: number): () => number {
  let s = seed >>> 0;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32;
}

const ROAD = GARAGE_KINDS.filter((k) => VEHICLES[k].on === 'road');

describe('each has a feel of its own', () => {
  const run = (kind: (typeof GARAGE_KINDS)[number], ask: Pedals, seconds: number, v = 0) => {
    const b = bodyFor(kind, partsFor(kind));
    b.put(open(), 0, 0, 1, 0, v);
    b.v = v;
    for (let t = 0; t < seconds; t += dt) b.step(open(), ask, dt, onRoad);
    return b;
  };

  for (const kind of ROAD)
    it(`${kind}: gets near its top, no farther, and stops again`, () => {
      const top = VEHICLES[kind].feel.top ?? DRIVE.top;
      const b = run(kind, GO, 14);
      expect(b.v).toBeGreaterThan(top * 0.9);
      expect(b.v).toBeLessThanOrEqual(top + 0.01);
      let far = b.x;
      for (let t = 0; t < 4 && b.v > 0.1; t += dt) b.step(open(), { go: 0, brake: 1, steer: 0 }, dt, onRoad);
      far = b.x - far;
      expect(b.v).toBeLessThan(0.2);
      // A bus takes its time over it, and still stops in under twenty metres.
      expect(far).toBeLessThan(20);
    });

  it('a bus is slow away and wide round a corner, a scooter neither', () => {
    const [bus, scooter] = (['bus', 'scooter'] as const).map((k) => run(k, GO, 1));
    expect(scooter!.v).toBeGreaterThan(bus!.v * 1.5);
    const circle = (k: 'bus' | 'scooter') => {
      const b = run(k, { go: 0.25, brake: 0, steer: 1 }, 6);
      return b.v / (b.turnRate() * b.wheel);
    };
    expect(circle('bus')).toBeGreaterThan(circle('scooter') * 2);
  });

  it('those that go off the road for a living hardly slow there', () => {
    const off = (k: 'pickup' | 'bus') => {
      const b = bodyFor(k, partsFor(k));
      b.put(open(), 0, 0, 1, 0);
      for (let t = 0; t < 10; t += dt) b.step(open(), GO, dt, () => false);
      return b.v;
    };
    expect(off('pickup')).toBeGreaterThan(off('bus') * 2);
  });

  it('the middle of a long one swings out as its tail follows round', () => {
    expect(swing(0, 3, 10)).toBe(0);
    expect(swing(0.5, 3, 5)).toBeGreaterThan(0.2);
    expect(swing(-0.5, 3, 5)).toBeLessThan(-0.2);
    const b = run('bus', { go: 0.3, brake: 0, steer: 1 }, 5);
    expect(b).toBeInstanceOf(LongCar);
    // Its back wheels go the way it points: nothing scrubs sideways.
    const rear = (at: ToyCar) => ({
      x: at.x - Math.cos(at.heading) * at.size.axle,
      z: at.z - Math.sin(at.heading) * at.size.axle,
    });
    const [p, h] = [rear(b), b.heading];
    b.step(open(), { go: 0.3, brake: 0, steer: 1 }, dt, onRoad);
    const q = rear(b);
    const off = Math.atan2(q.z - p.z, q.x - p.x) - h;
    expect(Math.abs(Math.atan2(Math.sin(off), Math.cos(off)))).toBeLessThan(0.12);
  });
});

describe('how one lies on the ground', () => {
  /** Where a spot on the car (its own metres) is in the world. */
  const spot = (car: OwnCar, x: number, y: number, z: number, of = car.group) => {
    car.group.updateMatrixWorld(true);
    return of.localToWorld(new Vector3(x, y, z));
  };

  it('its right side is down where the ground is lower on the right, its nose up on the way up', () => {
    // Right is +z with its nose along x.
    const slope = open((x, z) => 10 + x * 0.1 - z * 0.2);
    for (const kind of ['sedan', 'taxi', 'bus'] as const) {
      const car = new OwnCar(kind, '#ffffff');
      car.body.put(slope, 0, 0, 12, 0);
      car.show(0, false);
      const [l, r] = [spot(car, 0, 0, -1), spot(car, 0, 0, 1)];
      expect(r.y - l.y).toBeCloseTo(-0.4, 1);
      expect(spot(car, 1, 0, 0).y - spot(car, -1, 0, 0).y).toBeCloseTo(0.2, 1);
      car.dispose();
    }
  });

  it('its body leans out of a bend, and a scooter leans into it', () => {
    const lean = (kind: 'taxi' | 'scooter') => {
      const car = new OwnCar(kind, '#ffffff');
      car.body.put(open(), 0, 0, 1, 0, 12);
      for (let t = 0; t < 0.8; t += dt) car.body.step(open(), { go: 0.7, brake: 0, steer: 1 }, dt, onRoad);
      car.show(dt, false);
      // To the right: is the right side of its body up or down?
      const body = car.group.children.find((o) => o.children.length > 1)!;
      const c = car.body.heading;
      void c;
      const up = spot(car, 0, 1, 1, body as never).y - spot(car, 0, 1, -1, body as never).y;
      car.dispose();
      return up;
    };
    expect(lean('taxi')).toBeGreaterThan(0.02);
    expect(lean('scooter')).toBeLessThan(-0.2);
  });
});

describe('a bus in real towns', () => {
  for (const [file, seed] of [
    ['Saves/Ashton.citybloom', 21],
    ['Saves/Town20k.citybloom', 22],
    ['Saves/legacy/v24-river.citybloom', 23],
  ] as const)
    it(`${file}: never through a wall or a lamp post, however it is driven`, async () => {
      const town = await streetTown(file);
      const place = new CityPlace(town.city);
      const b = bodyFor('bus', partsFor('bus')) as LongCar;
      const around = new Around();
      const roll = dice(seed);
      const road = (x: number, z: number) => town.roads.onRoad(x, z, 0.5);
      let ask: Pedals = GO;
      let gone = 0;
      const trouble: string[] = [];
      for (let k = 0; k < 6000; k++) {
        if (k % 1000 === 0) {
          const t = along(tour(town.world, { seed: seed + k, length: 120, by: 'lane' }), 40);
          place.look(t.x, t.z);
          b.put(place, t.x, t.z, t.y + 3, t.heading);
        }
        if (k % 24 === 0)
          ask = {
            go: roll() < 0.75 ? 1 : 0,
            brake: roll() < 0.3 ? 1 : 0,
            steer: roll() < 0.4 ? 0 : roll() * 2 - 1,
          };
        place.look(b.x, b.z);
        const was = { x: b.x, z: b.z, heading: b.heading };
        b.step(place, ask, 1 / 30, road);
        gone += Math.hypot(b.x - was.x, b.z - was.z);
        if (![b.x, b.y, b.z, b.heading, b.v].every(Number.isFinite)) throw new Error(`lost at ${k}`);
        // Along the middle of it, end to end, nothing may have come through.
        // (What its tail still lies over, its wheels off a deck already, is under it: never anything high, though.)
        around.gather(place, b.x, b.z, 7, Math.max(b.y + 0.6, b.low), b.y + 1.3);
        if (b.low > b.y + 0.95) trouble.push(`on top of something at ${k}`);
        const [c, s] = [Math.cos(b.heading), Math.sin(b.heading)];
        const reach = b.size.half - b.size.wide;
        if (
          around.between(b.x - c * reach, b.z - s * reach, b.x + c * reach, b.z + s * reach) &&
          k % 1000 > 5
        )
          trouble.push(`a wall in it at ${k}`);
        if (around.between(was.x, was.z, b.x, b.z)) trouble.push(`through a wall at ${k}`);
      }
      if (trouble.length) console.log(file, trouble.length, trouble.slice(0, 6));
      expect(trouble).toEqual([]);
      expect(gone).toBeGreaterThan(300);
    }, 240_000);
});

describe('with Go held and nobody steering', () => {
  it('every one of them keeps to its lane, as well as its size lets it', async () => {
    const town = await streetTown('Saves/Ashton.citybloom');
    const quiet = { ...town.city, movers: [] };
    const said: string[] = [];
    for (const kind of ROAD) {
      const b = bodyFor(kind, partsFor(kind));
      const place = new CityPlace(quiet);
      let [on, all, gone] = [0, 0, 0];
      for (let run = 0; run < 4; run++) {
        const way = tour(town.world, { seed: 21 + run, length: 200, by: 'lane' });
        const [p, q] = [along(way, 10 + run * 14), along(way, 12 + run * 14)];
        place.look(p.x, p.z);
        b.put(place, p.x, p.z, p.y + 3, Math.atan2(q.z - p.z, q.x - p.x));
        for (let k = 0; k < 30 * 20; k++) {
          place.look(b.x, b.z);
          lead(town.world, town.flow.shape, b);
          const was = { x: b.x, z: b.z };
          b.step(place, GO, 1 / 30, (x, z) => town.roads.onRoad(x, z, 0.4));
          gone += Math.hypot(b.x - was.x, b.z - was.z);
          all++;
          const hit = town.world.net.nearestSegment(b, 40);
          const wide = hit && ROAD_TYPES[town.world.netState.segments.get(hit.seg)!.type].width;
          if (hit && hit.d < wide! / 2 + 0.6) on++;
        }
      }
      said.push(`${kind} ${(on / all).toFixed(2)} ${Math.round(gone / 4)} m`);
      expect(on / all, `${kind} on the road`).toBeGreaterThan(0.85);
      expect(gone / 4, `${kind} gets along`).toBeGreaterThan(120);
      expect(b.hang.every((h) => Math.abs(h) <= 0.161)).toBe(true);
    }
    console.log('Go alone, on the road:', said.join(', '));
  }, 240_000);

  it('and in the traffic they queue, get round what stands in the way, and need lifting out hardly ever', async () => {
    const said: string[] = [];
    for (const file of TOWNS) {
      const town = await streetTown(file);
      // (All of them as good as the bus: `scripts/dev/longdrive.ts`.)
      const kinds = TOWNS.indexOf(file) < 2 ? (['bus', 'fire', 'taxi'] as const) : (['bus'] as const);
      for (const kind of kinds) {
        const r = drives(town, bodyFor(kind, partsFor(kind)), 9, 10);
        const alone = r.stops.filter((s) => !s.traffic);
        const name = `${kind} in ${file.split('/').at(-1)!.split('.')[0]}`;
        said.push(
          `${name} ${Math.round(r.metres / 10)} m a minute, ${r.stops.length} stops, ${r.leaps.length} leaps, ` +
            `${r.lifts.length} lifts, ${r.turns} turns`,
        );
        expect(r.metres / 10, name).toBeGreaterThan(400);
        // (More than five seconds in one spot that nobody else has anything to do with.)
        expect(alone, name).toEqual([]);
        expect(r.leaps.length, name).toBeLessThanOrEqual(8);
        expect(r.lifts.length, name).toBeLessThanOrEqual(3);
      }
    }
    console.log('Ten minutes of Go alone in the traffic:\n ', said.join('\n  '));
  }, 900_000);
});

describe('too long to turn round in a road', () => {
  it('is turned where the road just ends, on to the lane back, all of it clear of everything', async () => {
    const { world, roads, city, flow } = await streetTown('Saves/Town20k.citybloom');
    const place = new CityPlace({ ...city, movers: [] });
    const b = bodyFor('bus', partsFor('bus')) as LongCar;
    // (Its street ends to the west, at the edge of the town.)
    place.look(314, 1515);
    const road = world.net.nearestSegment({ x: 330, z: 1515 }, 20)!;
    const curve = world.net.curve(road.seg);
    const [p, t] = [curve.pointAt(road.s), curve.tangentAt(road.s)];
    const west = Math.atan2(t.z, t.x * 1) + (t.x > 0 ? Math.PI : 0);
    b.put(place, p.x, p.z, world.ground.h(p.x, p.z) + 2, west);
    b.v = 8;
    let quickest = 0;
    let k = 0;
    for (; k < 60 * 20 && !b.ends; k++) {
      place.look(b.x, b.z);
      lead(world, flow.shape, b, [], 8, dt);
      quickest = Math.max(quickest, Math.abs(b.v));
      b.step(place, GO, dt, (x, z) => roads.onRoad(x, z, 0.4));
    }
    expect(b.ends).toBe(true);
    expect(b.v, 'slowly by then').toBeLessThan(3.01);
    const to = turnedRound(world, flow.shape, place, b)!;
    expect(Math.cos(to.heading - b.heading), 'the other way').toBeLessThan(-0.95);
    expect(Math.hypot(to.x - b.x, to.z - b.z)).toBeLessThan(14);
    const around = new Around().gather(place, to.x, to.z, 6, to.y + 0.5, to.y + 1.4);
    for (const u of [-1, -0.5, 0, 0.5, 1]) {
      const [x, z] = [
        to.x + Math.cos(to.heading) * b.size.half * u,
        to.z + Math.sin(to.heading) * b.size.half * u,
      ];
      expect(around.clearance(x, z, 3)).toBeGreaterThan(b.size.wide);
    }
  });

  it('leaps over a queue to where its lane is free, never on to a junction', async () => {
    const { world, city, flow } = await streetTown('Saves/Town20k.citybloom');
    const b = bodyFor('bus', partsFor('bus')) as LongCar;
    // (Where its lane runs straight on for long enough.)
    const way = tour(world, { seed: 4, length: 900, by: 'lane' });
    const p = [...Array(40).keys()]
      .map((k) => along(way, k * 20))
      // (A walk's heading is the camera's.)
      .map((q) => ({ ...q, heading: Math.PI / 2 - q.heading }))
      .find((q) => {
        const on = world.net.nearestSegment(q, 10)!;
        const curve = world.net.curve(on.seg);
        const t = curve.tangentAt(on.s);
        const ahead = Math.cos(q.heading) * t.x + Math.sin(q.heading) * t.z > 0;
        return (ahead ? curve.length - on.s : on.s) > 70;
      })!;
    const [c, s] = [Math.cos(p.heading), Math.sin(p.heading)];
    // Three of them, nose to tail, before it.
    const queue = [9, 15, 21].map((d) => ({
      ...{ x: p.x + c * d, y: p.y, z: p.z + s * d, heading: p.heading, v: 0, half: 2.2, size: 1 },
      ...{ gone: false, kind: 'car' as const },
    }));
    const place = new CityPlace({ ...city, movers: queue as never });
    place.look(p.x, p.z);
    b.put(place, p.x, p.z, p.y + 2, p.heading);
    const to = leapTo(world, flow.shape, place, b)!;
    const far = (to.x - p.x) * c + (to.z - p.z) * s;
    expect(far).toBeGreaterThan(23 + b.size.half);
    expect(far).toBeLessThan(60);
    for (const m of queue) expect(Math.hypot(m.x - to.x, m.z - to.z)).toBeGreaterThan(m.half + b.size.half);
    const on = world.net.nearestSegment(to, 10)!;
    expect(Math.min(on.s, world.net.curve(on.seg).length - on.s)).toBeGreaterThan(b.size.half);
  });
});

describe('wedged', () => {
  it('counts the seconds it gets nowhere with a pedal down, and only those', () => {
    const b = new ToyCar({ half: 2, wide: 0.9, axle: 1.4 });
    const wall = { ax: 4, az: -50, bx: 4, bz: 50, y0: -1, y1: 9 };
    const back = { ...wall, ax: -4, bx: -4 };
    const sides = [-3, 3].map((z) => ({ ...wall, ax: -4, bx: 4, az: z, bz: z }));
    const box: Place = {
      ...open(),
      walls: (_x, _z, _r, _lo, _hi, each) => [wall, back, ...sides].forEach(each),
    };
    b.put(box, 0, 0, 1, 0);
    for (let t = 0; t < 3; t += dt) b.step(box, { go: 0, brake: 0, steer: 0 }, dt, onRoad);
    expect(b.held).toBe(0);
    for (let t = 0; t < 5; t += dt) b.step(box, GO, dt, onRoad);
    expect(b.held).toBeGreaterThan(1);
    b.put(open(), 0, 0, 1, 0);
    expect(b.held).toBe(0);
    for (let t = 0; t < 4; t += dt) b.step(open(), GO, dt, onRoad);
    expect(b.held).toBeLessThan(0.5);
  });

  it('is lifted out on to a lane with room for all of it, wherever wild driving got it stuck', async () => {
    const town = await streetTown('Saves/Ashton.citybloom');
    const quiet = { ...town.city, movers: [] };
    for (const [kind, seed] of [
      ['bus', 5],
      ['fire', 6],
      ['taxi', 7],
    ] as const) {
      const place = new CityPlace(quiet);
      const b = bodyFor(kind, partsFor(kind));
      const roll = dice(seed);
      let [lifted, longest] = [0, 0];
      let ask = GO;
      const p = along(tour(town.world, { seed: 41, length: 200, by: 'lane' }), 12);
      place.look(p.x, p.z);
      b.put(place, p.x, p.z, p.y + 3, p.heading);
      for (let k = 0; k < 30 * 240; k++) {
        place.look(b.x, b.z);
        if (k % 24 === 0) ask = { go: 1, brake: 0, steer: roll() < 0.5 ? 0 : roll() * 2 - 1 };
        lead(town.world, town.flow.shape, b);
        b.step(place, ask, 1 / 30, (x, z) => town.roads.onRoad(x, z, 0.4));
        longest = Math.max(longest, b.held);
        if (b.held < 2.5) continue;
        const to = laneFor(town.world, town.flow.shape, place, b)!;
        expect(to, `${kind} at ${b.x.toFixed(0)}, ${b.z.toFixed(0)}`).not.toBeNull();
        expect(town.roads.onRoad(to.x, to.z, 0.4)).toBe(true);
        b.put(place, to.x, to.z, to.y + 1, to.heading);
        expect(Math.abs(b.y - to.y)).toBeLessThan(0.4);
        lifted++;
      }
      expect(lifted, kind).toBeGreaterThan(0);
      expect(longest).toBeLessThan(2.6);
    }
  }, 240_000);
});

describe('a tram', () => {
  /** An oval of rails: two straights and two half circles of `r` metres. */
  const oval = (r: number, long: number) => {
    const pts: number[] = [];
    const n = Math.ceil((Math.PI * r) / 1.5);
    for (let x = 0; x < long; x += 1.5) pts.push(x, 0, -r);
    for (let k = 0; k < n; k++)
      pts.push(long + Math.sin((k / n) * Math.PI) * r, 0, -Math.cos((k / n) * Math.PI) * r);
    for (let x = long; x > 0; x -= 1.5) pts.push(x, 0, r);
    for (let k = 0; k < n; k++)
      pts.push(-Math.sin((k / n) * Math.PI) * r, 0, Math.cos((k / n) * Math.PI) * r);
    return new Track(pts, true);
  };

  it('its rails know how long they are, and turn right where they turn right', () => {
    const t = oval(20, 100);
    expect(t.long).toBeCloseTo(200 + Math.PI * 40, 0);
    expect(bendAt(t, 50)).toBeCloseTo(0, 5);
    // Off along x and round to +z: that is to the right.
    expect(bendAt(t, 100 + Math.PI * 10)).toBeCloseTo(1 / 20, 2);
  });

  it('is slow away, slow to stop, and rolls on by itself', () => {
    let v = 0;
    for (let t = 0; t < 2; t += dt) v = tramSpeed(v, GO, dt, TRAMWAY.top);
    expect(v).toBeGreaterThan(4);
    expect(v).toBeLessThan(9);
    const was = v;
    for (let t = 0; t < 2; t += dt) v = tramSpeed(v, { go: 0, brake: 0 }, dt, TRAMWAY.top);
    expect(v).toBeGreaterThan(was - 1);
  });

  it('takes a bend at a pace its passengers can stand in, however hard the pedal is pressed', () => {
    const rails = oval(16, 160);
    const tram = new ToyTram({ half: 4.5, wide: 1.25, axle: 3 });
    tram.set(rails, 30);
    let [fast, worst] = [0, 0];
    for (let t = 0; t < 60; t += dt) {
      tram.step(open(), GO, dt);
      fast = Math.max(fast, tram.v);
      worst = Math.max(worst, Math.abs(bendAt(rails, tram.s)) * tram.v * tram.v);
    }
    expect(fast).toBeGreaterThan(14);
    expect(worst).toBeLessThan(TRAMWAY.bend * 1.35);
    expect(paceAt(rails, 160 + 8, 10)).toBeLessThan(7);
  });

  it('every car of it keeps to the rails, all the way round', () => {
    const rails = oval(16, 80);
    const tram = new ToyTram({ half: 4.5, wide: 1.25, axle: 3 });
    tram.set(rails, 40);
    for (let t = 0; t < 40; t += dt) {
      tram.step(open(), GO, dt);
      for (const c of tram.cars) expect(rails.nearest(c.x, c.z).d).toBeLessThan(1.1);
      for (let k = 0; k < 2; k++) {
        const [a, b] = [tram.cars[k]!, tram.cars[k + 1]!];
        expect(Math.abs(Math.hypot(a.x - b.x, a.z - b.z) - TRAM_CARS[1].back)).toBeLessThan(0.6);
      }
    }
    expect(tram.clicks).toBeGreaterThan(20);
  });

  it('stops short of whatever stands on its rails, and at the buffers', () => {
    const line = new Track([0, 0, 0, 300, 0, 0], false);
    const tram = new ToyTram({ half: 4.5, wide: 1.25, axle: 3 });
    tram.set(line, 30);
    for (let t = 0; t < 40; t += dt) {
      tram.room.ahead = 150 - (tram.s + 4.5);
      tram.step(open(), GO, dt);
      expect(tram.s + 4.5).toBeLessThan(150);
    }
    expect(tram.s + 4.5).toBeGreaterThan(144);
    tram.room.ahead = Infinity;
    for (let t = 0; t < 40; t += dt) tram.step(open(), GO, dt);
    expect(tram.s + 4.5).toBeLessThan(300.5);
    expect(tram.s + 4.5).toBeGreaterThan(295);
    // Back again, slowly, and no farther than the other end.
    for (let t = 0; t < 120; t += dt) tram.step(open(), { go: 0, brake: 1, steer: 0 }, dt);
    expect(tram.s - TRAM_CARS[2].back - TRAM_CARS[2].half).toBeGreaterThan(-0.5);
    expect(tram.s).toBeLessThan(30);
  });

  it('runs on a real town’s own rails: where the city’s trams run, and never off them', async () => {
    const town = await streetTown('tests/fixtures/streets/rail.citybloom');
    town.step(8);
    const { rail, flow } = town;
    const loop = rail.trams.loops[0]!;
    const tracks = railsOf(loop, flow.shape);
    expect(tracks.length).toBeGreaterThan(0);
    const m = loop.movers[0]!;
    let met = 0;
    for (let k = 0; k < 400; k++) {
      town.step(2);
      if (m.gone || m.join?.flip) continue;
      const on = railsAt(tracks, m.x, m.z, m.heading);
      expect(on, `at ${m.x.toFixed(1)}, ${m.z.toFixed(1)}`).not.toBeNull();
      expect(on!.d).toBeLessThan(1);
      met++;
    }
    expect(met).toBeGreaterThan(200);
    // Taken out by the player, the line runs one short until it is brought back.
    const n = loop.movers.length;
    const got = rail.trams.lend(m)!;
    town.step(40);
    expect(loop.movers.length).toBeLessThan(n);
    expect(loop.movers).not.toContain(m);
    got.back();
    for (let k = 0; k < 100 && loop.movers.length < n; k++) town.step(8);
    expect(loop.movers.length).toBe(n);
    for (const t of tracks) {
      const tram = new ToyTram({ half: 4.5, wide: 1.25, axle: 3 });
      tram.set(t, 28);
      let far = 0;
      for (let k = 0; k < 60 * 60; k++) {
        const [x, z, h] = [tram.x, tram.z, tram.heading];
        tram.step(open(), GO, dt);
        const d = Math.hypot(tram.x - x, tram.z - z);
        far += d;
        expect(d).toBeLessThan(0.6);
        const turn = Math.abs(Math.atan2(Math.sin(tram.heading - h), Math.cos(tram.heading - h)));
        expect(turn).toBeLessThan(0.12);
      }
      expect(far).toBeGreaterThan(60);
    }
  }, 240_000);
});

describe('a boat', () => {
  it('has no brakes: let go, it runs on, slower and slower', () => {
    let w: Way = { ahead: 0, aside: 0, spin: 0 };
    for (let t = 0; t < 8; t += dt) w = sail(w, MOTOR, GO, dt);
    expect(w.ahead).toBeGreaterThan(MOTOR.top * 0.75);
    const was = w.ahead;
    for (let t = 0; t < 3; t += dt) w = sail(w, MOTOR, { go: 0, brake: 0, steer: 0 }, dt);
    expect(w.ahead).toBeGreaterThan(was * 0.5);
    expect(w.ahead).toBeLessThan(was);
    // Full astern: that does stop it, and then takes it back.
    for (let t = 0; t < 6; t += dt) w = sail(w, MOTOR, { go: 0, brake: 1, steer: 0 }, dt);
    expect(w.ahead).toBeLessThan(-1);
  });

  it('slides out of a bend: it points one way and goes another for a while', () => {
    const b = new ToyBoat({ half: 3, wide: 1, axle: 2 }, MOTOR);
    const sea = open(() => null);
    b.put(sea, 1000, 1000, 0, 0, 13);
    let most = 0;
    for (let t = 0; t < 2; t += dt) {
      b.step(sea, { go: 1, brake: 0, steer: 1 }, dt);
      most = Math.max(most, -b.run.aside);
    }
    expect(b.heading).toBeGreaterThan(0.8);
    expect(most).toBeGreaterThan(1.5);
  });

  it('its nose comes up as it gets under way, and down again on top of its wave', () => {
    expect(rise(0, 15)).toBeLessThan(0.02);
    expect(rise(6, 15)).toBeGreaterThan(rise(15, 15) * 1.8);
  });

  it('is rowed in strokes: pulled, and gliding while the oars go back', () => {
    expect(pull(0.24)).toBeGreaterThan(0.95);
    expect(pull(0.7)).toBe(0);
    expect(sweep(0).reach).toBeCloseTo(-sweep(0.48).reach, 5);
    expect(sweep(0.2).lift).toBe(0);
    expect(sweep(0.75).lift).toBeGreaterThan(0.2);
    const b = new ToyBoat({ half: 2, wide: 0.7, axle: 1 }, OARS);
    const sea = open(() => null);
    b.put(sea, 1000, 1000, 0, 0);
    const speeds: number[] = [];
    for (let t = 0; t < 6; t += dt) {
      b.step(sea, GO, dt);
      speeds.push(b.v);
    }
    const late = speeds.slice(-Math.round(1.15 * 60));
    expect(Math.max(...late) - Math.min(...late)).toBeGreaterThan(0.4);
    expect(Math.min(...late)).toBeGreaterThan(1.5);
  });

  it('is never on land in a real town, and can be stepped out of by the shore', async () => {
    const town = await streetTown('Saves/legacy/v34-coast.citybloom');
    const place = new CityPlace(town.city);
    const b = new ToyBoat({ half: 3, wide: 1.05, axle: 2 }, MOTOR);
    const roll = dice(5);
    // Water by the shore, looked for out from the town's streets.
    const starts: { x: number; z: number }[] = [];
    for (let k = 0; k < 4000 && starts.length < 6; k++) {
      const [x, z] = [40 + roll() * (b.sea.x1 - 80), 40 + roll() * (b.sea.z1 - 80)];
      const h = town.world.ground.h.bind(town.world.ground);
      const by = Math.max(h(x + 30, z), h(x - 30, z), h(x, z + 30), h(x, z - 30));
      if (h(x, z) < -1.5 && by > 0.5 && starts.every((s) => Math.hypot(s.x - x, s.z - z) > 60))
        starts.push({ x, z });
    }
    expect(starts.length).toBeGreaterThan(2);
    let [gone, ashore] = [0, 0];
    for (const s of starts) {
      place.look(s.x, s.z);
      if (!b.floats(place, s.x, s.z, 0)) continue;
      b.put(place, s.x, s.z, 0, 0);
      let ask: Pedals = GO;
      for (let k = 0; k < 2400; k++) {
        if (k % 40 === 0)
          ask = { go: roll() < 0.8 ? 1 : 0, brake: roll() < 0.25 ? 1 : 0, steer: roll() * 2 - 1 };
        place.look(b.x, b.z);
        const [x, z] = [b.x, b.z];
        b.step(place, ask, 1 / 30);
        gone += Math.hypot(b.x - x, b.z - z);
        // (Hills are no water, however high they are over it.)
        if (!afloat(place, b.x, b.z) || town.world.ground.h(b.x, b.z) > -0.4)
          throw new Error(`on land at ${b.x.toFixed(1)}, ${b.z.toFixed(1)}`);
        if (k % 60 === 0) {
          const at = b.ashore(place);
          if (at) {
            ashore++;
            expect(place.floor(at.x, at.z, at.y + 0.5)).not.toBeNull();
          }
        }
      }
    }
    expect(gone).toBeGreaterThan(1500);
    expect(ashore).toBeGreaterThan(3);
  }, 240_000);

  it('gets away from the shore it is boarded at', async () => {
    const town = await streetTown('Saves/Town20k.citybloom');
    const place = new CityPlace(town.city);
    const b = new ToyBoat({ half: 3, wide: 1.05, axle: 2 }, MOTOR);
    // Somebody stands at the water's edge here; the lake is to the east, a hill behind them.
    const from = { x: 1030, z: 1390 };
    place.look(from.x, from.z);
    expect(afloat(place, from.x - 6, from.z)).toBe(false);
    let out = 1;
    while (out < 8 && !b.floats(place, from.x + out, from.z, 0)) out += 0.5;
    expect(out).toBeLessThan(6.5);
    b.put(place, from.x + out, from.z, 0, 0);
    for (let t = 0; t < 4; t += dt) {
      place.look(b.x, b.z);
      b.step(place, GO, dt);
    }
    expect(b.x - from.x - out).toBeGreaterThan(20);
  }, 120_000);
});
