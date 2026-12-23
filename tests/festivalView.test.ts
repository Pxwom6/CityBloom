import { describe, expect, it } from 'vitest';
import { SKY, clearest, standsRound } from '../src/client/clearView';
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
