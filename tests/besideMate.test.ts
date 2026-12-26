/**
 * Two friends who go down stand side by side (docs/plans/first-ride.md): whoever comes second comes out beside the
 * first, if the first is on foot out there. (In two browsers: e2e/first-ride.spec.ts.)
 */
import { describe, expect, it, vi } from 'vitest';
import { walkDown } from '../src/client/wayDown';
import type { Game } from '../src/game';
import { BState } from '../src/sim/world/buildings';
import { Mates } from '../src/street/mates/mates';

vi.mock('virtual:citybloom-doors', () => ({ NAMES: {} }));

interface Out {
  x: number;
  car?: object;
  inside?: boolean;
  away?: boolean;
  hides?: boolean;
  rides?: boolean;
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

  it('leaves whoever looks at the far end of a big city there, but not whoever was told they would meet', async () => {
    expect(await goes([{ x: 1_300 }])).toBe(OWN);
    expect(await goes([{ x: 1_300 }], true)).toBe('beside 2');
  });
});
