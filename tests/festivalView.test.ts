import { describe, expect, it } from 'vitest';
import { SKY, alongStreet, clearest, inTheFree, standsRound } from '../src/client/clearView';
import { poseFor, skyReady } from '../src/client/paperPicture';
import { partyNow } from '../src/client/paper';
import type { ClientWorld } from '../src/client/world';
import type { CityStats } from '../src/sim/protocol';
import { TICKS_PER_HOUR, TICKS_PER_MONTH } from '../src/sim/time';
import { SpatialHash } from '../src/sim/world/spatial';
import { tellApart, waitWords } from '../src/ui/Festivals';

/** A park at the middle of nowhere, with towers (24 m square, 95 m tall) where they are said to be. */
function world(towers: { x: number; z: number }[]): ClientWorld {
  const bldHash = new SpatialHash(64);
  const buildings = new Map(towers.map((t, id) => [id, { id, ...t, density: 2 }]));
  for (const b of buildings.values())
    bldHash.insert(b.id, { minX: b.x - 12, minZ: b.z - 12, maxX: b.x + 12, maxZ: b.z + 12 });
  const park = { id: 900, def: 'park_large', x: 0, z: 0, angle: 0, side: 1 };
  return {
    buildings,
    civics: new Map([[park.id, park]]),
    bldHash,
    civHash: new SpatialHash(64),
  } as unknown as ClientWorld;
}
const HERE = { x: 0, z: 0 };

describe('where to stand to see something', () => {
  it('is the first way asked for when nothing is in it', () => {
    expect(clearest(world([]), HERE, [0.4, 2, 4], 175, { low: 0 })).toEqual({
      ...HERE,
      distance: 175,
      yaw: 0.4,
      tilt: 0,
    });
  });

  it('down a street, from the end nearest to how one looks already, and never through what stands on it', () => {
    // A street from west to east, with a tower at every 26 m on both sides of it.
    const row = [-91, -65, -39, -13, 13, 39, 65, 91];
    const w = world(row.flatMap((x) => [-22, 22].map((z) => ({ x, z }))));
    for (let k = 0; k < 16; k++) {
      const yaw = (k * Math.PI) / 8 - 0.05;
      const pose = alongStreet(w, HERE, { x: 1, z: 0 }, 110, yaw);
      const [x, z] = [Math.sin(pose.yaw), Math.cos(pose.yaw)];
      // The camera stands off over the street itself, low, and at the end one would have thought of.
      expect(Math.abs(z) * 100).toBeLessThan(48);
      expect(pose.tilt).toBeLessThan(0.3);
      if (Math.abs(Math.sin(yaw)) > 0.2) expect(Math.sign(x)).toBe(Math.sign(Math.sin(yaw)));
    }
    // With nothing built there it is a little off the line, so that what stands on it isn't in one row.
    const free = alongStreet(world([]), HERE, { x: 1, z: 0 }, 110, 1.2);
    expect(Math.abs(Math.cos(free.yaw))).toBeCloseTo(Math.sin(0.3), 5);
  });

  it('beside a card, a rail and a bar: what is looked at is in the middle of what they leave', () => {
    const pose = { x: 10, z: 20, distance: 100, yaw: 0.8, tilt: 0.1 };
    const none = { left: 0, right: 0, top: 0, foot: 0 };
    expect(inTheFree(pose, none, 45, 2)).toEqual(pose);
    const on = (c: Partial<typeof none>) => {
      const to = inTheFree(pose, { ...none, ...c }, 45, 2);
      const [dx, dz] = [to.x - pose.x, to.z - pose.z];
      return {
        right: dx * Math.cos(pose.yaw) - dz * Math.sin(pose.yaw),
        near: dx * Math.sin(pose.yaw) + dz * Math.cos(pose.yaw),
      };
    };
    // (Two fifths of the picture, halved, to the right: the camera goes that way, so the house goes to the left.)
    const half = Math.tan(Math.PI / 8) * 100;
    expect(on({ right: 0.4 }).right).toBeCloseTo((2 * half * 2 * 0.4) / 2, 6);
    expect(on({ right: 0.4 }).near).toBeCloseTo(0, 6);
    expect(on({ right: 0.4, left: 0.4 }).right).toBeCloseTo(0, 6);
    // A sheet from below: the camera looks at what is nearer to it, so the house goes up.
    expect(on({ foot: 0.5, top: 0.2 }).near).toBeGreaterThan(0.3 * half);
    expect(on({ foot: 0.5, top: 0.2 }).right).toBeCloseTo(0, 6);
  });

  it('is another when a tower is (Watch showed a tower, not the match)', () => {
    // The camera stands off along (sin yaw, cos yaw): at 0 it looks from +z.
    const w = world([{ x: 0, z: 120 }]);
    expect(clearest(w, HERE, [0, Math.PI], 175, { low: 0 })).toMatchObject({ yaw: Math.PI, tilt: 0 });
    // Towers all round: from higher up.
    const ring = world(
      Array.from({ length: 30 }, (_, k) => ({
        x: 110 * Math.sin((k * Math.PI) / 15),
        z: 110 * Math.cos((k * Math.PI) / 15),
      })),
    );
    expect(clearest(ring, HERE, standsRound({ angle: 0, side: 1 }, 1), 175, { low: 0 }).tilt).toBeGreaterThan(
      0,
    );
  });

  it('for fireworks is far enough back that the highest of them are in the picture', () => {
    const top = ({ distance, tilt }: { distance: number; tilt: number }) => {
      // (`CameraController.pitchFor`, and the view's half of 45° less the top bar's share of it.)
      const pitch = Math.max(0.1, 0.33 + tilt);
      return distance * Math.sin(pitch) + distance * Math.cos(pitch) * Math.tan(0.39 - pitch);
    };
    // Shells open up to 72 m over a big one's park and are 27 m to the edge; a small one's, 44 and 19.
    expect(top({ distance: SKY.big, tilt: SKY.tilt })).toBeGreaterThan(72 + 27);
    expect(top({ distance: SKY.small, tilt: SKY.tilt })).toBeGreaterThan(44 + 19);
    // And the paper's front page has them in it too.
    const pose = poseFor(world([]), HERE, 100, 1, true);
    expect(top(pose)).toBeGreaterThan(72);
    expect(poseFor(world([]), HERE, 100, 1).distance).toBeLessThan(140);
  });
});

describe('the picture of a festival', () => {
  const on = (id: string, size: string, from: number, until: number) =>
    ({ festivals: { now: { id, size, civic: 1, from, until }, match: null } }) as unknown as CityStats;

  it('is taken while the rockets are up, with time enough for it at full speed', () => {
    for (const [id, size] of [
      ['newyear', 'big'],
      ['newyear', 'small'],
      ['townday', 'big'],
    ] as const) {
      const stats = on(id, size, 1000, 1360);
      const ticks = Array.from({ length: 360 }, (_, k) => 1000 + k).filter((t) => partyNow(stats, t));
      expect(partyNow(stats, ticks[0]!)).toMatchObject({ sky: true });
      // (24 ticks a second at 3×.)
      expect(ticks.length, `${id} ${size}`).toBeGreaterThan(24 * 1.5);
      expect(ticks.at(-1)).toBeLessThan(1360 - 12);
    }
    expect(partyNow(on('harvest', 'big', 1000, 1360), 1200)).toMatchObject({ sky: false });
  });
});

describe('how long until a festival', () => {
  // November, seven minutes to one: the month starts at tick 17 × 60 into the city's life.
  const start = (month: number) => month * TICKS_PER_MONTH - 7 * TICKS_PER_HOUR;
  const nov = start(8) + 53;
  const at = (month: number, hour: number) => start(month) + hour * TICKS_PER_HOUR;

  it('goes by the months of the calendar, and by hours on the day', () => {
    expect(waitWords(nov, at(9, 16))).toBe('next month');
    expect(waitWords(nov, at(10, 18))).toBe('in 2 months');
    expect(waitWords(nov, at(8, 16))).toBe('in 15 hours');
    expect(waitWords(at(8, 23), at(9, 16))).toBe('in 17 hours');
    expect(waitWords(at(8, 15) + 30, at(8, 16))).toBe('any minute now');
  });
});

describe('the parks a festival can be held in', () => {
  it('are told apart: by the part of town, or counted', () => {
    const park = (street: string, area: string) => ({ name: `Pocket park, ${street}`, area });
    expect(
      tellApart([
        park('Orchid Parade', 'Beechcroft'),
        park('Station Way', 'Old Town'),
        park('Orchid Parade', 'Larkspur'),
        park('Cobbler Road', 'Old Town'),
        park('Cobbler Road', 'Old Town'),
      ]),
    ).toEqual([
      'Pocket park, Orchid Parade, Beechcroft',
      'Pocket park, Station Way',
      'Pocket park, Orchid Parade, Larkspur',
      'Pocket park, Cobbler Road, Old Town (1)',
      'Pocket park, Cobbler Road, Old Town (2)',
    ]);
  });
});

describe('the paper’s picture of fireworks', () => {
  it('waits for shells to open, less choosily as it goes on, and never gives up on a paused sky', () => {
    expect(skyReady(2, 0)).toBe(true);
    expect(skyReady(1, 0)).toBe(false);
    expect(skyReady(1, 2_000)).toBe(true);
    expect(skyReady(0, 3_900)).toBe(false);
    expect(skyReady(0, 4_100)).toBe(true);
    // (Paused, no time runs: `ran` stays where it was.)
    expect(skyReady(0, 0)).toBe(false);
  });
});
