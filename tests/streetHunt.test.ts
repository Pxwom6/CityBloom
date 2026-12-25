import { describe, expect, it } from 'vitest';
import { roadAt } from '../src/client/roadAt';
import type { ClientWorld } from '../src/client/world';
import { ToyCar, type Pedals } from '../src/street/car';
import { partsFor } from '../src/street/garage';
import { bodyFor } from '../src/street/garageRide';
import { Arrive } from '../src/street/jobs/arrive';
import type { Stop } from '../src/street/jobs/types';
import { CityMap } from '../src/street/jobs/cityMap';
import { landing, streetAt } from '../src/street/landing';
import { SolidPlace, Standing, type Place } from '../src/street/place';
import { FOLLOW, Shoulder } from '../src/street/shoulder';
import { Solid, type Post } from '../src/street/solid';
import { Walker } from '../src/street/walker';
import { VehicleLights } from '../src/render/vehicleLights';
import { Mover, RoadFlow } from '../src/render/roadFlow';
import { INNER } from '../src/render/roadShape';
import { worldOf } from './drawn';
import { drives } from './longDrive';
import { streetTown } from './streetTown';
import { connectPoint, newSim, road } from './helpers';

/** What playing the street by hand turned up (docs/plans/street-hunt.md). */

/** Lamp posts as the renderer has them: a matrix each. */
const lampsAt = (...at: [number, number][]) => ({
  at: at.flatMap(([x, z]) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, 0, z, 1]),
  count: at.length,
});

describe('set down in the street', () => {
  /** A stub of a street so many metres long, off the road to town. */
  const stub = (long: number): { world: ClientWorld; x: number; z: number } => {
    const sim = newSim({ seed: 'x' });
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 9e6 });
    const { x, z } = connectPoint(sim);
    road(sim, [
      { x, z },
      { x: x + 200, z },
    ]);
    road(sim, [
      { x: x + 100, z },
      { x: x + 100, z: z + long },
    ]);
    return { world: worldOf(sim), x: x + 100, z: z + long / 2 };
  };
  const near = (l: { x: number; z: number }, lamps: ReturnType<typeof lampsAt>) => {
    let least = Infinity;
    for (let k = 0; k < lamps.count; k++)
      least = Math.min(least, Math.hypot(lamps.at[k * 16 + 12]! - l.x, lamps.at[k * 16 + 14]! - l.z));
    return least;
  };

  it('nobody stands behind a lamp post, not in the shortest street either', () => {
    for (const long of [24, 32, 60]) {
      const { world, x, z } = stub(long);
      for (const side of [1, -1]) {
        const free = landing(world, x + side * 6, z, 0);
        const lamps = lampsAt([free.x, free.z + 0.5]);
        const at = landing(world, x + side * 6, z, 0, lamps);
        expect(near(at, lamps), `a street of ${long} m`).toBeGreaterThan(4);
        expect(Math.hypot(at.x - free.x, at.z - free.z)).toBeLessThan(16);
      }
    }
  });
});

describe('the camera behind a car', () => {
  /** Where a post is in the picture, as a share of a right angle from its middle. */
  const seen = (posts: Post[], speed: number) => {
    const place = new SolidPlace([], posts);
    const view = new Shoulder();
    const car = { x: 0, y: 0, z: 0, heading: 0, speed };
    view.set(car, true);
    for (let k = 0; k < 90; k++) view.follow(place, car, 1 / 30);
    // How far the post stands from the camera's line to the car.
    const [dx, dz] = [car.x - view.x, car.z - view.z];
    const long = Math.hypot(dx, dz);
    return Math.min(...posts.map((p) => Math.abs((p.x - view.x) * dz - (p.z - view.z) * dx) / long));
  };

  it('looks past a lamp post while the car stands', () => {
    for (const back of [2.8, 4, 5.8])
      expect(seen([{ x: -back, z: 0.1, r: 0.12, y0: 0, y1: 6 }], 0), `${back} m behind`).toBeGreaterThan(0.9);
  });
  it('and stays behind the car on the move, whatever goes by', () => {
    const place = new SolidPlace([], [{ x: -4, z: 0.1, r: 0.12, y0: 0, y1: 6 }]);
    const view = new Shoulder();
    const car = { x: 0, y: 0, z: 0, heading: 0, speed: 12 };
    view.set(car, true);
    for (let k = 0; k < 30; k++) view.follow(place, car, 1 / 30);
    expect(view.look).toBeCloseTo(0, 5);
  });
});

describe('a car with its back to a wall', () => {
  /** A wall across the way behind it, so far from its middle. */
  const against = (behind: number, half = 2.2): Shoulder => {
    const wall = new Solid(
      new Float32Array([...[0, 0, -20, 0, 9, -20, 0, 9, 20], ...[0, 0, -20, 0, 9, 20, 0, 0, 20]]),
    );
    const place = new SolidPlace([new Standing(wall, { x: -behind, y: 0, z: 0, yaw: 0 })]);
    const view = new Shoulder();
    view.half = half;
    const car = { x: 0, y: 0, z: 0, heading: 0, speed: 0 };
    view.set(car, true);
    for (let k = 0; k < 90; k++) view.follow(place, car, 1 / 30);
    return view;
  };

  it('is looked at from over it, not from inside its boot', () => {
    for (const [behind, half] of [
      [2.6, 2.2],
      [4.6, 4],
      [6, 5.5],
    ] as const) {
      const v = against(behind, half);
      expect(-v.x, `${behind} m behind it`).toBeLessThan(behind);
      expect(v.y, 'over its roof').toBeGreaterThan(3.6);
      // It is still in the picture: the camera looks down at it.
      const down = Math.atan2(v.y - 1, -v.x);
      expect(Math.abs(down + v.tip)).toBeLessThan(0.35);
    }
  });
  it('and from where it always was with room enough', () => {
    const v = against(12);
    expect(v.y).toBeLessThan(3.4);
    expect(v.tip).toBeCloseTo(FOLLOW.car.pitch, 3);
  });
});

describe('low things on foot', () => {
  /** A box as the renderer has it: triangles. */
  const box = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number): number[] => {
    const q = (...c: [number, number, number][]) => [c[0]!, c[1]!, c[2]!, c[0]!, c[2]!, c[3]!].flat();
    return [
      ...q([x0, y1, z0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0]),
      ...q([x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [x1, y0, z0]),
      ...q([x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]),
      ...q([x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [x0, y0, z1]),
      ...q([x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [x0, y0, z0]),
    ];
  };
  const among = (...pos: number[][]) =>
    new SolidPlace(
      [
        new Standing(new Solid([...box(-20, 20, -20, 20, -1, 0), ...pos.flat()]), {
          ...{ x: 0, y: 0, z: 0, yaw: 0 },
        }),
      ],
      [],
    );
  const walk = (place: Place, from: number, seconds = 2) => {
    const w = new Walker();
    w.put(place, from, 0, 0.5, 0);
    for (let t = 0; t < seconds; t += 1 / 60) w.step(place, { x: 1, z: 0, jump: false }, 1 / 60);
    return w;
  };
  it('a planter stops them at its rim, not with their feet in it', () => {
    // (`streetProps.ts`: a stone box half a metre high, and a hedge a hand's breadth in.)
    const place = among(box(-0.45, 0.45, -0.8, 0.8, 0, 0.5), box(-0.33, 0.33, -0.66, 0.66, 0.5, 1));
    const w = walk(place, -3);
    expect(w.x).toBeLessThan(-0.45 - 0.2);
    expect(w.x).toBeGreaterThan(-0.45 - 0.4);
    expect(w.y).toBeCloseTo(0, 2);
  });
  it('steps with room on them are climbed as ever, along a wall and up to a door', () => {
    const stairs = [0, 1, 2].map((k) => box(k * 0.4, 1.6, -1, 1, 0, 0.3 * (k + 1)));
    const place = among(...stairs, box(-3, 3, 0.32, 0.6, 0, 3), box(1.6, 2, -1, 1, 0, 3));
    const w = walk(place, -2);
    expect(w.y).toBeCloseTo(0.9, 2);
    expect(w.x).toBeCloseTo(1.3, 1);
  });
  it('a round one is stepped on to and over as well, and a high one is walked round', () => {
    const stone = (r: number, tall: number): Place => ({
      floor: (x, z, up) => (x * x + z * z < r * r && tall <= up ? tall : 0),
      walls: () => undefined,
      posts: (_x, _z, _r, lo, hi, each) => {
        if (tall > lo && 0 < hi) each({ x: 0, z: 0, r, y0: 0, y1: tall });
      },
    });
    const w = walk(stone(0.8, 0.3), -3, 0.55);
    expect(w.y).toBeCloseTo(0.3, 2);
    expect(Math.abs(w.x)).toBeLessThan(0.8);
    expect(walk(stone(0.8, 0.3), -3).x).toBeGreaterThan(3);
    expect(walk(stone(0.8, 1), -3).x).toBeLessThan(-0.8);
  });
});

describe('a car shut in on every side', () => {
  /** A yard just bigger than the car. */
  const yard: Place = {
    floor: () => 0,
    walls: (x, z, r, y0, y1, see) => {
      const [a, b] = [2.9, 1.5];
      const w = (ax: number, az: number, bx: number, bz: number) => see({ ax, az, bx, bz, y0: 0, y1: 3 });
      void [x, z, r, y0, y1];
      w(-a, -b, a, -b);
      w(a, -b, a, b);
      w(a, b, -a, b);
      w(-a, b, -a, -b);
    },
    posts: () => undefined,
  };
  it('is lost whether its driver only pushes on or goes to and fro', () => {
    for (const back of [0, 2.8]) {
      const c = new ToyCar({ half: 2.2, wide: 0.88, axle: 1.35 });
      c.put(yard, 0, 0, 1, 0);
      let t = 0;
      while (!c.lost && t < 20) {
        const go = t % (1.8 + back) < 1.8;
        c.step(yard, { go: +go, brake: +!go, steer: 0 }, 1 / 60, () => true);
        t += 1 / 60;
      }
      expect(t, `backing ${back} s at a time`).toBeLessThan(16);
    }
  });
});

describe('on a steep bank', () => {
  /** Level, 14 m up in 20, level, and down again, with the crests a little rounded. */
  const h = (x: number) => {
    const up = (k: number) => 14 * (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k) * 0.35 + k * 0.65);
    return up((x - 30) / 20) - up((x - 80) / 20);
  };
  /** As the city answers: under the land is nowhere. */
  const hill: Place = {
    floor: (x, _z, up) => (h(x) <= up ? h(x) : null),
    walls: () => undefined,
    posts: () => undefined,
  };
  it('a car, a fire engine and a bus go up and down it, and never into it', () => {
    for (const [name, half, axle] of [
      ['a car', 2.2, 1.35],
      ['a fire engine', 4, 2.6],
      ['a bus', 5.5, 3.4],
    ] as const) {
      const c = new ToyCar({ half, wide: 1, axle });
      c.put(hill, 5, 0, 1, 0);
      let deep = 0;
      let t = 0;
      for (; c.x < 125 && t < 30; t += 1 / 60) {
        c.step(hill, { go: 1, brake: 0, steer: 0 }, 1 / 60, () => true);
        deep = Math.max(deep, h(c.x) - c.y);
      }
      expect(c.x, `${name} is over it in half a minute`).toBeGreaterThanOrEqual(125);
      expect(deep, `${name}, how deep in the ground`).toBeLessThan(0.4);
    }
  });
});

describe('the brake', () => {
  const place: Place = { floor: () => 0, walls: () => undefined, posts: () => undefined };
  const drive = (seconds: number, ask: Partial<Pedals>, car: ToyCar) => {
    for (let t = 0; t < seconds; t += 1 / 60)
      car.step(place, { go: 0, brake: 0, steer: 0, ...ask }, 1 / 60, () => true);
  };
  const car = () => {
    const c = new ToyCar({ half: 2.2, wide: 0.88, axle: 1.35 });
    c.put(place, 0, 0, 1, 0);
    return c;
  };

  it('held on in a passenger’s ring lets it stand there long enough to count, and then backs away', () => {
    const c = car();
    drive(2, { go: 1 }, c);
    const ring = new Arrive();
    let there = 0;
    for (let t = 0; t < 4; t += 1 / 60) {
      drive(1 / 60, { brake: 1 }, c);
      const me = {
        x: c.x,
        z: c.z,
        heading: 0,
        speed: c.v,
        driving: true,
        bump: 0,
        rough: false,
        held: false,
      };
      const stop = { x: c.x, z: c.z, r: 7, px: 0, pz: 0 } as Stop;
      if (ring.step(me, 1 / 60, [stop]) && c.v === 0) there++;
    }
    expect(there).toBeGreaterThan(0);
    expect(c.v).toBeLessThan(-3);
  });
  it('pressed where it stands backs at once', () => {
    const c = car();
    drive(0.3, { brake: 1 }, c);
    expect(c.v).toBeLessThan(-1.5);
  });
});

describe('blue lights in the traffic', () => {
  it('cars ahead and coming pull aside for a fire engine, which goes between them and hardly ever stands', async () => {
    const run = async (blue: boolean) => {
      const town = await streetTown('Saves/Ashton.citybloom');
      const b = bodyFor('fire', partsFor('fire'));
      b.blue = blue;
      let [stood, aside] = [0, 0];
      const r = drives(town, b, 21, 4, () => {
        if (Math.abs(b.v) < 0.5) stood++;
        for (const m of town.flow.movers)
          if (m.kind === 'car' && !m.parked && m.side > 0.9 && Math.hypot(m.x - b.x, m.z - b.z) < 40) aside++;
      });
      return { stood: stood / 30, aside: aside / 30, metres: r.metres, leaps: r.leaps.length };
    };
    const dark = await run(false);
    const blue = await run(true);
    console.log('a fire engine without and with its blue lights:', JSON.stringify([dark, blue]));
    // (Some have gone in to the kerb of their own accord: round a van that stands there, say.)
    expect(blue.aside).toBeGreaterThan(dark.aside * 2);
    expect(blue.stood).toBeLessThan(dark.stood / 3);
    expect(blue.metres).toBeGreaterThan(dark.metres * 1.15);
    expect(blue.leaps).toBeLessThanOrEqual(dark.leaps);
  }, 240_000);
});

describe('a flyover and the street under it', () => {
  /** A motorway over a street, and where they cross. */
  const crossing = () => {
    const sim = newSim({ seed: 'x' });
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 9e6 });
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    const { x, z } = connectPoint(sim);
    const line = (...at: [number, number][]) => at.map(([dx, dz]) => ({ x: x + dx, z: z + dz }));
    road(sim, line([0, 0], [420, 0]));
    road(sim, line([200, 0], [200, 420]));
    expect(
      sim.dispatch({ type: 'buildRoad', road: 'motorway', points: line([60, 200], [400, 200]) }).ok,
    ).toBe(true);
    const world = worldOf(sim);
    const [cx, cz] = [x + 200, z + 200];
    const ids = [...world.net.segHash.queryPoint(cx, cz, 4)];
    const over = ids.find((id) => world.netState.segments.get(id)!.type === 'motorway')!;
    const under = ids.find((id) => world.netState.segments.get(id)!.type === 'street')!;
    const high = (id: number) =>
      world.roadHeight(id, world.net.curve(id).project({ x: cx, z: cz }).s, cx, cz);
    return { world, x: cx, z: cz, over, under, up: high(over), low: high(under) };
  };

  it('is the road of whoever stands on it, and the other of whoever stands below', () => {
    const { world, x, z, over, under, up, low } = crossing();
    expect(up - low).toBeGreaterThan(4);
    const [a, b] = [over, under].map((id) => world.netState.segments.get(id)!.name);
    expect(a).not.toBe(b);
    // (Nearer the middle of the other one, each time.)
    expect(streetAt(world, { x: x + 3, y: low, z: z + 0.5 })).toBe(b);
    expect(streetAt(world, { x: x + 0.5, y: up, z: z + 6 })).toBe(a);
    expect(roadAt(world, { x: x + 3, z: z + 0.5 }, 20)!.seg).toBe(over);
    const map = new CityMap(world, []);
    expect(map.on(x + 3, z + 0.5, 20, low)!.seg).toBe(under);
    expect(map.on(x + 0.5, z + 6, 20, up)!.seg).toBe(over);
  });

  it('the traffic below drives on under a car that stands on the flyover', () => {
    const { world, x, z, under, up, low } = crossing();
    const drive = (y: number): number => {
      const flow = new RoadFlow(world, (seg, s, px, pz) => world.roadHeight(seg, s, px, pz));
      const { length } = world.net.curve(under);
      const down = world.net.curve(under).pointAt(0).z < z;
      const m = new Mover(
        1,
        'car',
        [{ seg: under, s0: down ? 0 : length, s1: down ? length : 0 }],
        INNER,
        2,
        1.2,
      );
      flow.strangers.push({ x, y, z, heading: 0, half: 4, wide: 6 });
      flow.follow();
      flow.add(m, 0, Math.max(0, length / 2 - 70));
      for (let k = 1; k < 400 && !m.gone; k++) flow.advance(480 + k);
      return m.z - z;
    };
    expect(drive(low)).toBeLessThan(-6);
    // (Its road ends ten metres on.)
    expect(drive(up)).toBeGreaterThan(8);
  });
});

describe('a car set down', () => {
  it('further down than the road is, it stands on the road, not under the ground', () => {
    const bank: Place = {
      floor: (_x, _z, up) => (up >= 6 ? 6 : null),
      walls: () => undefined,
      posts: () => undefined,
    };
    const car = new ToyCar({ half: 2, wide: 0.9, axle: 1.2 });
    car.put(bank, 0, 0, 1, 0);
    expect(car.y).toBeCloseTo(6, 1);
  });
});

describe('a car between the camera and the player', () => {
  it('fades away with its lamps: none of them hangs in the air without it', () => {
    const lit = (at: { x: number; z: number }) => {
      const l = new VehicleLights();
      l.night = 1;
      // Looked at from the west, eight metres behind.
      l.past = { eye: { x: -8, z: 0 }, x: 0, y: 0, z: 0, clear: 2.5 };
      l.begin();
      l.add({ ...at, y: 0, heading: 0, pitch: 0 }, 2, 2, 0.6, 0.7);
      return l.count;
    };
    // In the way, and half a metre beside it: its outer lamp is over a metre from the line of sight.
    expect(lit({ x: -5.5, z: 0 })).toBe(0);
    expect(lit({ x: -5.5, z: 0.5 })).toBe(0);
    // Their own car, one that passes, one behind the camera, and one on the road below.
    expect(lit({ x: 0, z: 0 })).toBe(4);
    expect(lit({ x: -5.5, z: 3 })).toBe(4);
    expect(lit({ x: -14, z: 0 })).toBe(4);
  });
});
