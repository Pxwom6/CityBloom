/**
 * Two friends who go down stand side by side (docs/plans/first-ride.md): whoever comes second comes out beside the
 * first, if the first is on foot out there. (In two browsers: e2e/first-ride.spec.ts.)
 */
import { describe, expect, it, vi } from 'vitest';
import { walkDown } from '../src/client/wayDown';
import type { Game } from '../src/game';
import { BState } from '../src/sim/world/buildings';
import { beside, landing } from '../src/street/landing';
import { Mates } from '../src/street/mates/mates';
import { worldOf } from './drawn';
import { connectPoint, newSim, road } from './helpers';

vi.mock('virtual:citybloom-doors', () => ({ NAMES: {} }));

interface Out {
  x: number;
  car?: object;
  inside?: boolean;
  away?: boolean;
  hides?: boolean;
  rides?: boolean;
  /** In the game that is on. */
  plays?: 'in' | 'found' | 'done';
}
/** Where the button brings a player who looks at (130, 90), with these friends about, all of them on that street. */
async function goes(friends: Out[], meet?: boolean): Promise<string> {
  let went = '';
  const all = new Map(
    friends.map((f, i) => [
      i + 2,
      { car: f.car ?? null, inside: !!f.inside, away: !!f.away, track: { last: { x: f.x, z: 90 } } },
    ]),
  );
  const here = {
    friends: all,
    hides: (id: number) => !!friends[id - 2]!.hides,
    rideOf: (id: number) => (friends[id - 2]!.rides ? [7, 0, 0, 0] : null),
    on: true,
    game: { players: friends.flatMap((f, i) => (f.plays ? [{ id: i + 2, state: f.plays }] : [])) },
    near: Mates.prototype.near,
    goTo: (id: number) => Promise.resolve(void (went = `beside ${id}`)),
  };
  const g = {
    street: {},
    mates: { here: friends.length ? here : null },
    goDown: (at: { x: number; z: number }) => Promise.resolve(!!(went = `${at.x}, ${at.z}`)),
    world: { buildings: new Map([[1, { id: 1, x: 100, z: 100, def: 'R001', state: BState.Active }]]) },
    renderer: { controller: { goal: { x: 130, z: 90 } } },
  };
  expect(await walkDown(g as unknown as Game, meet)).toBe(true);
  return went;
}
const OWN = '130, 90';

describe('beside a friend', () => {
  const sim = newSim({ seed: 'x' });
  const c = connectPoint(sim);
  road(sim, [c, { x: c.x + 300, z: c.z }]);
  const world = worldOf(sim);
  /** How far off the friend is, and how far to the side of the way one looks (degrees). */
  const seen = (to: { x: number; y: number; z: number; heading: number }) => {
    const l = beside(world, to, 0);
    const way = Math.atan2(to.z - l.z, to.x - l.x) - l.heading;
    return { far: Math.hypot(to.x - l.x, to.z - l.z), aside: Math.abs((Math.atan2(Math.sin(way), Math.cos(way)) * 180) / Math.PI) }; // prettier-ignore
  };

  it('is a few steps from where they stand, not on their toes, with them in sight beside one’s own back', () => {
    // (They came down here themselves: it is the very spot the pavement has for whoever asks for it.)
    for (const x of [60, 150, 240]) {
      const them = landing(world, c.x + x, c.z + 6, 0);
      const { far, aside } = seen(them);
      expect(far).toBeCloseTo(2.4, 1);
      expect(aside).toBeGreaterThan(30);
      expect(aside).toBeLessThan(45);
    }
  });

  it('is on the pavement when they are in the road or on a lawn, and by them on another floor', () => {
    const lawn = seen({ x: c.x + 150, y: landing(world, c.x + 150, c.z, 0).y, z: c.z + 14, heading: 0 });
    expect(lawn.far).toBeGreaterThan(1.8);
    expect(lawn.far).toBeLessThan(14);
    expect(lawn.aside).toBeGreaterThan(5);
    const bridge = seen({ x: c.x + 150, y: 9, z: c.z + 6, heading: 1 });
    expect(bridge.far).toBeCloseTo(2.4, 1);
  });
});

describe('going down', () => {
  it('comes out where the player looks, with nobody about', async () => {
    expect(await goes([])).toBe(OWN);
  });

  it('comes out beside a friend on foot (170 m off, as it was played), and the nearer of two', async () => {
    expect(await goes([{ x: 300 }])).toBe('beside 2');
    expect(await goes([{ x: 300 }, { x: 200 }])).toBe('beside 3');
  });

  it('isn’t brought to somebody in a car, behind a door, on a ride, gone from their page, or hiding', async () => {
    for (const no of [{ car: {} }, { inside: true }, { rides: true }, { away: true }, { hides: true }])
      expect(await goes([{ x: 200, ...no }]), JSON.stringify(no)).toBe(OWN);
    expect(await goes([{ x: 140, car: {} }, { x: 300 }])).toBe('beside 3');
  });

  it('leaves whoever races or hides alone, whether the player is in that game or not, but not once they are out of it', async () => {
    expect(await goes([{ x: 200, plays: 'in' }])).toBe(OWN);
    expect(await goes([{ x: 200, plays: 'in' }, { x: 300 }], true)).toBe('beside 3');
    for (const plays of ['found', 'done'] as const) expect(await goes([{ x: 200, plays }])).toBe('beside 2');
  });

  it('leaves whoever looks at the far end of a big city there, but not whoever was told they would meet', async () => {
    expect(await goes([{ x: 1_300 }])).toBe(OWN);
    expect(await goes([{ x: 1_300 }], true)).toBe('beside 2');
  });
});
