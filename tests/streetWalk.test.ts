import { beforeAll, describe, expect, it } from 'vitest';
import { ROAD_TYPES } from '../src/data/roads';
import type { Stranger } from '../src/render/roadFlow';
import { Around } from '../src/street/body';
import { DRIVE, ToyCar } from '../src/street/car';
import { CityPlace } from '../src/street/cityPlace';
import { backOnRoad, lead } from '../src/street/guide';
import { WALK, Walker } from '../src/street/walker';
import { along, tour } from '../src/street/tour';
import { streetTown, type StreetTown } from './streetTown';

/** Dice that fall the same every time. */
function dice(seed: number): () => number {
  let s = seed >>> 0;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 2 ** 32;
}

interface Trouble {
  what: string;
  at: string;
  step: number;
}

/**
 * Somebody who can't make up their mind walks `steps` thirtieths of a second about a town: off one way for a while,
 * then another, now and then a jump, and set down somewhere else every so often.
 */
function wander(town: StreetTown, seed: number, steps: number) {
  const place = new CityPlace(town.city);
  const w = new Walker();
  const roll = dice(seed);
  const around = new Around();
  const trouble: Trouble[] = [];
  const say = (what: string, step: number) =>
    trouble.push({ what, step, at: `${w.x.toFixed(2)},${w.y.toFixed(2)},${w.z.toFixed(2)}` });
  let way = 0;
  let pace = 1;
  let gone = 0;
  let still = 0;
  for (let k = 0; k < steps; k++) {
    if (k % 1500 === 0) {
      const t = tour(town.world, { seed: seed + k, length: 60, by: 'foot' })[0]!;
      place.look(t.x, t.z);
      if (!w.put(place, t.x, t.z, t.y + 3)) say('nowhere to stand', k);
      place.look(w.x, w.z);
    }
    if (k % 45 === 0) {
      way = roll() * Math.PI * 2;
      pace = roll() < 0.1 ? 0 : 0.3 + roll() * 0.7;
    }
    const [px, py, pz] = [w.x, w.y, w.z];
    place.look(w.x, w.z);
    w.step(place, { x: Math.cos(way) * pace, z: Math.sin(way) * pace, jump: roll() < 0.01 }, 1 / 30);
    const d = Math.hypot(w.x - px, w.z - pz);
    gone += d;
    if (d > (WALK.run + 0.5) / 30 + 0.05) say(`leapt ${d.toFixed(2)} m`, k);
    // (A low wall may be stepped over from the side where the ground is high, and dropped off on the other.)
    const y = Math.max(py, w.y);
    around.gather(place, px, pz, 1, y + 0.55, y + 1.5);
    if (around.between(px, pz, w.x, w.z)) say('through a wall', k);
    const ground = town.world.ground.h(w.x, w.z);
    if (w.y < ground - 0.05) say(`${(ground - w.y).toFixed(2)} m under the ground`, k);
    if (![w.x, w.y, w.z, w.heading].every(Number.isFinite)) throw new Error(`lost at step ${k}`);
    // Stuck is: whichever way they try, nowhere to go.
    still = d < 0.002 && pace > 0 ? still + 1 : 0;
    if (still > 30 * 6) {
      const free = [...Array(16).keys()].some((n) => {
        const t = new Walker();
        t.put(place, w.x, w.z, w.y + 0.5);
        const a = (n / 16) * Math.PI * 2;
        for (let i = 0; i < 20; i++) t.step(place, { x: Math.cos(a), z: Math.sin(a), jump: false }, 1 / 30);
        return Math.hypot(t.x - w.x, t.z - w.z) > 0.8;
      });
      if (!free) say('stuck', k);
      still = 0;
    }
  }
  return { gone, trouble };
}

const TOWNS: [string, number][] = [
  ['Saves/Ashton.citybloom', 11],
  ['Saves/Town20k.citybloom', 12],
  ['Saves/legacy/v34-coast.citybloom', 13],
  ['Saves/legacy/v24-river.citybloom', 14],
];

describe('on foot in real towns', () => {
  for (const [file, seed] of TOWNS)
    describe(file, () => {
      let town: StreetTown;
      beforeAll(async () => {
        town = await streetTown(file);
      }, 120_000);

      it('never goes through a wall or under the ground, and is never stuck, in ten thousand steps', () => {
        const { gone, trouble } = wander(town, seed, 10_500);
        if (trouble.length) console.log(file, trouble.length, JSON.stringify(trouble.slice(0, 8)));
        expect(trouble).toEqual([]);
        expect(gone).toBeGreaterThan(400);
      }, 120_000);
    });
});

/** Do two boxes on the ground overlap (`slack` metres are let go by)? */
function overlap(a: Stranger, b: Stranger, slack: number): boolean {
  for (const [p, q] of [
    [a, b],
    [b, a],
  ] as const) {
    const c = Math.cos(p.heading);
    const s = Math.sin(p.heading);
    const dx = q.x - p.x;
    const dz = q.z - p.z;
    const turn = q.heading - p.heading;
    const u = Math.abs(Math.cos(turn)) * q.half + Math.abs(Math.sin(turn)) * q.wide;
    const v = Math.abs(Math.sin(turn)) * q.half + Math.abs(Math.cos(turn)) * q.wide;
    if (Math.abs(dx * c + dz * s) > p.half + u - slack) return false;
    if (Math.abs(dz * c - dx * s) > p.wide + v - slack) return false;
  }
  return true;
}

const SEDAN = { half: 2.2, wide: 0.88, axle: 1.35 };

/** Somebody who drives a car as wildly as `wander` walks, among the town's own traffic. */
function joyride(town: StreetTown, seed: number, steps: number, forward = false, hands = true) {
  const place = new CityPlace(town.city);
  const car = new ToyCar(SEDAN);
  const roll = dice(seed);
  const around = new Around();
  const me: Stranger = { x: 0, z: 0, heading: 0, ...SEDAN };
  town.flow.strangers.push(me);
  const trouble: Trouble[] = [];
  const say = (what: string, step: number) =>
    trouble.push({ what, step, at: `${car.x.toFixed(2)},${car.y.toFixed(2)},${car.z.toFixed(2)}` });
  const onRoad = (x: number, z: number) => town.roads.onRoad(x, z, 0.5);
  let [go, brake, steer] = [1, 0, 0];
  let gone = 0;
  let top = 0;
  let still = 0;
  let met = 0;
  let escape = -1;
  let last = { x: 0, z: 0 };
  let held = 0;
  let bumps = 0;
  let hops = 0;
  for (let k = 0; k < steps; k++) {
    if (k % 1500 === 0) {
      const path = tour(town.world, { seed: seed + k, length: 200, by: 'lane' });
      const clear = (m: number) => {
        const p = along(path, m);
        return town.flow.movers.every((o) => Math.hypot(o.x - p.x, o.z - p.z) > 9);
      };
      // (Room to set it down: the town is let go on until there is some.)
      const spots = [...Array(60).keys()].map((n) => 4 + n * 3);
      for (let n = 0; n < 200 && !spots.some(clear); n++) town.step(1);
      const t = along(path, spots.find(clear) ?? 4);
      place.look(t.x, t.z);
      car.put(place, t.x, t.z, t.y + 3, t.heading);
    }
    if (forward) {
      // A thumb that only ever pushes on, and steers now and then.
      [go, brake] = [1, 0];
      if (k % 25 === 0) steer = !hands || roll() < 0.6 ? 0 : (roll() * 2 - 1) ** 3;
    } else if (still > 20 && escape < k) {
      // Up against something: back out of it for a second and a bit with the wheel over, as anybody would.
      escape = k + 36;
      [go, brake, steer] = go ? [0, 1, roll() < 0.5 ? -1 : 1] : [1, 0, roll() * 2 - 1];
    }
    if (!forward && k % 20 === 0 && k > escape) {
      const d = roll();
      [go, brake] = d < 0.72 ? [1, 0] : d < 0.92 ? [0, 1] : [0, 0];
      steer = roll() < 0.4 ? 0 : (roll() * 2 - 1) ** 3;
    }
    town.step(8 / 30);
    place.look(car.x, car.z);
    let [px, pz] = [car.x, car.z];
    lead(town.world, town.flow.shape, car, town.flow.movers, 8, 1 / 30);
    car.step(place, { go, brake, steer }, 1 / 30, onRoad);
    if (car.bumped > 3) bumps++;
    if (car.lost) {
      const to = backOnRoad(town.world, town.flow.shape, car, town.flow.movers);
      if (to) {
        hops++;
        place.look(to.x, to.z);
        car.put(place, to.x, to.z, to.y + 1.5, to.heading);
        [px, pz] = [car.x, car.z];
      }
    }
    const d = Math.hypot(car.x - px, car.z - pz);
    gone += d;
    top = Math.max(top, Math.abs(car.v));
    if (d > (DRIVE.top + 2) / 30 + 0.05) say(`leapt ${d.toFixed(2)} m`, k);
    around.gather(place, px, pz, 2, car.y + 0.6, car.y + 1.3);
    if (around.between(px, pz, car.x, car.z)) say('through a wall', k);
    const ground = town.world.ground.h(car.x, car.z);
    if (car.y < ground - 0.35) say(`${(ground - car.y).toFixed(2)} m under the ground`, k);
    if (![car.x, car.y, car.z, car.heading, car.v].every(Number.isFinite)) throw new Error(`lost at ${k}`);
    Object.assign(me, { x: car.x, z: car.z, heading: car.heading });
    for (const m of town.flow.movers) {
      if (m.size < 0.6 || m.gone || Math.abs(m.x - me.x) > 9 || Math.abs(m.z - me.z) > 9) continue;
      met++;
      if (Math.abs(m.y - car.y) < 2 && overlap(me, { ...m, wide: 0.85 }, 0.45)) say(`in a ${m.kind}`, k);
    }
    still = d < 0.01 ? still + 1 : 0;
    // Held up by something for this long is stuck, whatever else it does there.
    if (k % 150 === 0) {
      if (forward && k % 1500 && Math.hypot(car.x - last.x, car.z - last.z) < 0.5) held++;
      last = { x: car.x, z: car.z };
    }
    if (still > 30 * 10) {
      say('stuck', k);
      still = 0;
    }
  }
  town.flow.strangers.length = 0;
  return { gone, top, met, trouble, held, bumps, hops };
}

describe('what is underfoot', () => {
  for (const [file, seed] of TOWNS)
    it(`${file}: on a pavement they stand on the pavement as it is drawn, not in the ground under it`, async () => {
      const town = await streetTown(file);
      const place = new CityPlace(town.city);
      const path = tour(town.world, { seed, length: 600, by: 'foot' });
      let on = 0;
      for (let m = 20; m < 600; m += 10) {
        const p = along(path, m);
        place.look(p.x, p.z);
        const walker = new Walker();
        if (!walker.put(place, p.x, p.z, p.y + 3, 0)) continue;
        // (`roadHeight` is what the game lays people and cars on; the ground is a third of a metre lower.)
        const ground = town.world.ground.h(walker.x, walker.z);
        if (walker.y > ground + 0.12) on++;
        else if (town.roads.onRoad(walker.x, walker.z, 0)) expect(walker.y - ground).toBeGreaterThan(0.12);
      }
      expect(on).toBeGreaterThan(40);
    }, 120_000);
});

describe('at the wheel in real towns', () => {
  for (const [file, seed] of TOWNS)
    it(`${file}: never through a wall, a car or the ground, and never stuck, in ten thousand steps`, async () => {
      const town = await streetTown(file);
      const { gone, top, met, trouble } = joyride(town, seed, 10_500);
      console.log(file, 'm', Math.round(gone), 'top', top.toFixed(1), 'met', met, 'trouble', trouble.length);
      if (trouble.length) console.log(JSON.stringify(trouble.slice(0, 8)));
      expect(trouble).toEqual([]);
      // (That it drove about at all: this driver covers 1,600 m in an empty town, so wildly does it steer.)
      expect(gone).toBeGreaterThan(1200);
    }, 240_000);

  // Nobody who holds a phone thinks of reverse first: the pedal alone gets a car out of anything.
  for (const [file, seed] of TOWNS)
    it(`${file}: gets away from whatever it runs into with the pedal alone`, async () => {
      const town = await streetTown(file);
      const { gone, trouble, held, hops } = joyride(town, seed + 1, 6000, true);
      console.log(
        file,
        'pedal alone: m',
        Math.round(gone),
        'hops',
        hops,
        'five seconds in one spot',
        held,
        'of 40',
      );
      expect(trouble).toEqual([]);
      expect(held).toBeLessThanOrEqual(4);
      // (Set down on its road again because nothing else would do: hardly ever.)
      expect(hops).toBeLessThanOrEqual(3);
    }, 240_000);

  for (const [file, seed] of TOWNS)
    it(`${file}: with Go held and nobody steering it gets along in the traffic, behind whoever is in front`, async () => {
      const town = await streetTown(file);
      const { gone, trouble, held, bumps, hops, met } = joyride(town, seed + 2, 6000, true, false);
      console.log(
        file,
        'Go alone in traffic: m',
        Math.round(gone),
        'bumps',
        bumps,
        'hops',
        hops,
        'met',
        met,
        'held',
        held,
        'of 40',
      );
      expect(trouble).toEqual([]);
      expect(held).toBeLessThanOrEqual(4);
      // (Set down on its road again because nothing else would do: hardly ever.)
      expect(hops).toBeLessThanOrEqual(3);
      expect(gone).toBeGreaterThan(1500);
    }, 240_000);

  for (const [file, seed] of TOWNS)
    it(`${file}: with Go held and nobody steering it keeps to its lane, round bends and over junctions`, async () => {
      const town = await streetTown(file);
      const place = new CityPlace(town.city);
      const [car, dt] = [new ToyCar(SEDAN), 1 / 30];
      let [on, all, right] = [0, 0, 0];
      for (let run = 0; run < 10; run++) {
        const p = along(tour(town.world, { seed: seed + run, length: 200, by: 'lane' }), 10 + run * 14);
        place.look(p.x, p.z);
        const q = along(tour(town.world, { seed: seed + run, length: 200, by: 'lane' }), 12 + run * 14);
        car.put(place, p.x, p.z, p.y + 3, Math.atan2(q.z - p.z, q.x - p.x));
        // (No traffic: that is the other tests' business.)
        const quiet = { ...town.city, movers: [] };
        const empty = new CityPlace(quiet);
        for (let k = 0; k < 30 * 25; k++) {
          empty.look(car.x, car.z);
          lead(town.world, town.flow.shape, car);
          car.step(empty, { go: 1, brake: 0, steer: 0 }, dt, (x, z) => town.roads.onRoad(x, z, 0.4));
          const hit = town.world.net.nearestSegment(car, 40);
          all++;
          if (!hit) continue;
          const half = ROAD_TYPES[town.world.netState.segments.get(hit.seg)!.type].width / 2;
          if (hit.d < half + 0.6) on++;
          const t = town.world.net.curve(hit.seg).tangentAt(hit.s);
          const side = (car.x - hit.x) * -t.z + (car.z - hit.z) * t.x;
          if (side * (Math.cos(car.heading) * t.x + Math.sin(car.heading) * t.z) > -0.8) right++;
        }
      }
      console.log(
        file,
        'Go alone: on the road',
        (on / all).toFixed(3),
        'on its own side',
        (right / all).toFixed(3),
      );
      expect(on / all).toBeGreaterThan(0.9);
      expect(right / all).toBeGreaterThan(0.85);
    }, 240_000);
});
