import { describe, expect, it } from 'vitest';
import {
  DOINGS,
  ROOM_TOYS,
  StreetDesk,
  cleanRoom,
  cleanStreet,
  cleanToys,
  type RoomSpot,
  type StreetNews,
  type StreetPlace,
} from '../street';
import { FakeClock } from './harness';

/** Friends in a room (docs/plans/mates-inside.md): what the relay lets through of what is said in there, and to whom. */
const INSIDE = DOINGS.indexOf('inside');
const spot = (id: number, x = 0, doing: (typeof DOINGS)[number] = 'stand', door = 0): RoomSpot => [
  ...([0, id, door, x, 0, 100, 0, 0, DOINGS.indexOf(doing)] as const),
];
const word = (r?: RoomSpot, more: object = {}): StreetPlace => ({
  t: 'st',
  s: [0, 1000, 0, 2000, 0, 0, r ? INSIDE : 0],
  ...(r ? { r } : {}),
  ...more,
});

function desk(ids = [1, 2, 3]) {
  const clock = new FakeClock();
  const got = new Map<number, StreetNews[]>(ids.map((id) => [id, []]));
  const d = new StreetDesk({ now: () => clock.now() }, () =>
    ids.map((id) => ({ id, send: (m: StreetNews) => void got.get(id)!.push(m) })),
  );
  const of = (id: number) => got.get(id)!.splice(0) as (StreetPlace & { from: number; up?: true })[];
  const say = (from: number, m: object) => {
    clock.advance(400);
    d.message(from, m as never);
  };
  return { clock, d, of, say, ids };
}

describe('what a page says of a room', () => {
  it('is whole numbers in their bounds, or it isn’t passed on; and nothing it says is text', () => {
    expect(cleanRoom(spot(7, 120))).toEqual(spot(7, 120));
    expect(cleanRoom([0, 7, 0, 1.4, 0, 2.6, 0, 0, 1])).toEqual([0, 7, 0, 1, 0, 3, 0, 0, 1]);
    for (const bad of [
      ...[null, 'x', {}, [], spot(7).slice(1), [...spot(7), 1]],
      ...[2, -1, '0', NaN].map((v) => [v, ...spot(7).slice(1)]),
      [0, -1, 0, 0, 0, 0, 0, 0, 0],
      [0, 7, 1e6, 0, 0, 0, 0, 0, 0],
      [0, 7, 0, 4001, 0, 0, 0, 0, 0],
      [0, 7, 0, 0, 1e5, 0, 0, 0, 0],
      [0, 7, 0, 0, 0, Infinity, 0, 0, 0],
      [0, 7, 0, 0, 0, 0, 9999, 0, 0],
      [0, 7, 0, 0, 0, 0, 0, 1001, 0],
      [0, 7, 0, 0, 0, 0, 0, 0, DOINGS.length],
      [0, 7, 0, 0, 0, 0, 0, 0, 'sit'],
    ])
      expect(cleanRoom(bad), JSON.stringify(bad)).toBeNull();
    // The word itself stands without what was wrong in it: they are indoors, and nobody knows where.
    const m = cleanStreet({ ...word(spot(7)), r: ['<b>'], y: ['x', 1, 1], h: 'x', c: {}, more: 'hello' });
    expect(m).toEqual({ t: 'st', s: word(spot(7)).s });
  });

  it('things going: threes of small numbers, and only so many', () => {
    const three = [40_000, 3, 1];
    expect(cleanToys(three)).toEqual(three);
    expect(cleanToys(Array.from({ length: ROOM_TOYS.most }, () => three).flat())).not.toBeNull();
    for (const bad of [
      ...[null, 'x', [], [1], [1, 2], [70_000, 1, 1], [1, 1, 2], [1, -1, 1], [1, 1.5, 1], [1, '1', 1]],
      [1, ROOM_TOYS.touches + 1, 1],
      Array.from({ length: ROOM_TOYS.most + 1 }, () => three).flat(),
    ])
      expect(cleanToys(bad), JSON.stringify(bad)).toBeNull();
  });

  it('counts for nothing from somebody who isn’t in one', () => {
    const m = cleanStreet({ t: 'st', s: [0, 1, 0, 1, 0, 0, 1], r: spot(7), y: [1, 1, 1], h: 2, c: 3 });
    expect(m).toEqual({ t: 'st', s: [0, 1, 0, 1, 0, 0, 1], c: 3 });
  });
});

describe('who is told', () => {
  it('which room somebody goes into: everybody. What they do in there: whoever is in it too', () => {
    const { of, say } = desk();
    say(2, word(spot(7)));
    say(3, word(spot(8)));
    say(1, word(spot(7, 0)));
    for (const id of [1, 2, 3]) of(id);
    for (let k = 1; k <= 5; k++) say(1, word(spot(7, k * 50, 'walk')));
    expect(of(2).map((m) => m.r![3])).toEqual([50, 100, 150, 200, 250]);
    expect(of(3)).toEqual([]);
    // Through the next door of the same building: another room, and news to both.
    say(1, word(spot(7, 0, 'stand', 1)));
    expect(of(2)).toHaveLength(1);
    expect(of(3)).toHaveLength(1);
    say(1, word(spot(7, 50, 'walk', 1)));
    expect([...of(2), ...of(3)]).toEqual([]);
    // Out into the street again.
    say(1, word());
    expect(of(2)[0]).not.toHaveProperty('r');
    expect(of(3)).toHaveLength(1);
  });

  it('a call, and a page put away and taken up again, is news to everybody', () => {
    const { of, say } = desk();
    say(1, word(spot(7)));
    say(2, word());
    say(3, word(spot(8)));
    for (const id of [1, 2, 3]) of(id);
    say(1, word(spot(7), { c: 1 }));
    expect([of(2)[0], of(3)[0]]).toMatchObject([{ c: 1 }, { c: 1 }]);
    // (Said again with the next word, as counts are: no news.)
    say(1, word(spot(7), { c: 1 }));
    expect([...of(2), ...of(3)]).toEqual([]);
    say(1, word(spot(7, 0, 'away'), { c: 1 }));
    expect(of(3)).toHaveLength(1);
    say(1, word(spot(7), { c: 1 }));
    expect(of(3)).toHaveLength(1);
    // From the street as well.
    say(2, word(undefined, { c: 1 }));
    expect(of(3)).toHaveLength(1);
  });

  it('whoever comes later hears which room each is in and where they stand', () => {
    const { d, of, say, ids } = desk([1, 2]);
    say(1, word(spot(7, 130, 'sit'), { w: { cap: '#112233', car: null }, h: 2, c: 1 }));
    ids.push(3);
    of(2);
    // (As a room does when a page has joined.)
    d.came(2);
    expect(of(2)[0]).toMatchObject({ from: 1, r: spot(7, 130, 'sit'), w: { cap: '#112233' }, c: 1 });
  });

  it('no faster than in the street, however much somebody sends', () => {
    const { d, of, clock } = desk([1, 2]);
    d.message(2, word(spot(7)));
    d.message(1, word(spot(7)));
    of(2);
    for (let k = 0; k < 1000; k++) {
      clock.advance(10);
      d.message(1, word(spot(7, k % 300, 'run')));
    }
    expect(of(2).length).toBeLessThan(100);
  });

  it('a whole word of a room, toys and all, is one a region lets in', () => {
    const y = Array.from({ length: ROOM_TOYS.most }, () => [65_535, ROOM_TOYS.touches, 1]).flat();
    const l = Array.from({ length: 24 }, () => 99);
    const r: RoomSpot = [1, 1e9, 999, -4000, -2000, -4000, -7000, -1000, 10];
    const m = { t: 'st', s: [9_999_999_999, -1e6, -9999, -1e6, -7000, 0, INSIDE], r, y, h: 1e6, c: 1e6 };
    expect(cleanStreet(m)).toMatchObject({ r, y });
    // (`relay/regionStreet.ts` reads no longer ones. A look goes with the first word, before much is touched.)
    expect(JSON.stringify(m).length).toBeLessThan(600);
    expect(
      JSON.stringify({ ...m, y: undefined, w: { cap: '#112233', car: ['icecream', '#112233'], l } }).length,
    ).toBeLessThan(600);
  });
});
