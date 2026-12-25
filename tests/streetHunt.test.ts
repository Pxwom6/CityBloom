import { describe, expect, it } from 'vitest';
import type { ClientWorld } from '../src/client/world';
import { landing } from '../src/street/landing';
import { SolidPlace } from '../src/street/place';
import { Shoulder } from '../src/street/shoulder';
import type { Post } from '../src/street/solid';
import { worldOf } from './drawn';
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
