import { describe, expect, it } from 'vitest';
import { ALONG, DOINGS, HANDS, StreetDesk, cleanStreet, type StreetNews, type StreetPlace } from '../street';
import { FakeClock } from './harness';

/** Two in one car (docs/plans/two-in-a-car.md): what the relay lets through of it, and to whom. */
const [INSIDE, DRIVE, AWAY] = (['inside', 'drive', 'away'] as const).map((d) => DOINGS.indexOf(d)) as [
  number,
  number,
  number,
];
const at = (x: number, doing = DRIVE, speed = 900): StreetPlace['s'] => [0, x * 100, 0, 0, 0, speed, doing];
const rides = (driver: number, seat = 0, throws = 0, hose = 0, x = 0): StreetPlace => ({
  t: 'st',
  s: at(x, seat < 0 ? 0 : INSIDE, 0),
  a: [driver, seat, throws, hose],
});

function desk(ids = [1, 2, 3]) {
  const clock = new FakeClock();
  const got = new Map<number, StreetNews[]>(ids.map((id) => [id, []]));
  const here = new Set(ids);
  const d = new StreetDesk({ now: () => clock.now() }, () =>
    [...here].map((id) => ({ id, send: (m: StreetNews) => void got.get(id)!.push(m) })),
  );
  const of = (id: number) => got.get(id)!.splice(0) as (StreetPlace & { from: number; up?: true })[];
  const say = (from: number, m: object, after = 200) => {
    clock.advance(after);
    d.message(from, m as never);
  };
  return { clock, d, of, say, here };
}

describe('what a page says of riding along', () => {
  it('is four small numbers beside `inside`, or beside the car at a fire', () => {
    expect(cleanStreet({ ...rides(2, 1, 3, 0) })).toEqual(rides(2, 1, 3, 0));
    expect(cleanStreet({ ...rides(2, -1, 3, 4) })).toEqual(rides(2, -1, 3, 4));
    for (const bad of [
      ...[null, 'x', {}, [], [2, 0, 0], [2, 0, 0, 0, 0]],
      ...[
        [0, 0, 0, 0],
        [2, ALONG.seats, 0, 0],
        [2, -2, 0, 0],
        [2, 0, -1, 0],
        [2, 0, 0, ALONG.hose + 1],
      ],
      ...[
        ['2', 0, 0, 0],
        [NaN, 0, 0, 0],
        [2, 0, Infinity, 0],
      ],
    ])
      expect(cleanStreet({ ...rides(2), a: bad }), JSON.stringify(bad)).toEqual({ t: 'st', s: rides(2).s });
    // In a seat while they walk about, or out at a fire while they are indoors: neither is so.
    expect(cleanStreet({ ...rides(2, 0), s: at(0, 0, 0) })).toEqual({ t: 'st', s: at(0, 0, 0) });
    expect(cleanStreet({ ...rides(2, -1), s: at(0, INSIDE, 0) })).toEqual({ t: 'st', s: at(0, INSIDE, 0) });
    // They wave from the seat as they do in a room; and nobody is in a room and in a car.
    expect(cleanStreet({ ...rides(2), h: 4 })).toEqual({ ...rides(2), h: 4 });
    const r = [0, 7, 0, 0, 0, 100, 0, 0, 0];
    expect(cleanStreet({ ...rides(2), r })).toEqual({ t: 'st', s: rides(2).s, r });
  });

  it('what is thrown out of a car is a few whole numbers, and only from somebody who sits in one', () => {
    expect(cleanStreet({ ...rides(2), o: [82, 19_999_999] })).toEqual({ ...rides(2), o: [82, 19_999_999] });
    for (const o of ['x', {}, [], [1.5], ['1'], [null], [-1], [ALONG.most * 2 + 2], [1, 2, 3, 4], [Infinity]])
      expect(cleanStreet({ ...rides(2), o }), JSON.stringify(o)).toEqual(rides(2));
    expect(cleanStreet({ ...rides(2, -1), o: [1] })).toEqual(rides(2, -1));
    expect(cleanStreet({ t: 'st', s: at(0), o: [1] })).toEqual({ t: 'st', s: at(0) });
  });

  it('a job is so many whole numbers and never a word', () => {
    const word = { t: 'st', s: at(0) };
    expect(cleanStreet({ ...word, j: [0, 1, -30, 400_000] })).toEqual({ ...word, j: [0, 1, -30, 400_000] });
    for (const j of [
      ...['x', {}, [1.5], ['1'], [null], [ALONG.most * 2], [Infinity]],
      Array.from({ length: ALONG.job + 1 }, () => 1),
    ])
      expect(cleanStreet({ ...word, j }), JSON.stringify(j)).toEqual(word);
    expect(cleanStreet({ t: 'st', s: at(0, AWAY, 0), j: [1] })).toEqual({ t: 'st', s: at(0, AWAY, 0) });
  });

  it('is on a ride of the park’s or in a car, never both; and how they drive a dodgem goes with the ride alone', () => {
    const k = [9, 2, 1_700_000_000_000, 1, 0];
    const both = { ...rides(2, 0, 3), k, d: [12, 'AAB_'], o: [82], j: [0, 1], h: 4 };
    expect(cleanStreet(both)).toEqual({ t: 'st', s: rides(2).s, k, d: [12, 'AAB_'] });
    expect(cleanStreet({ ...both, k: undefined })).toEqual({ ...rides(2, 0, 3), o: [82], h: 4 });
    expect(cleanStreet({ ...both, s: at(0), a: undefined })).toEqual({ t: 'st', s: at(0), j: [0, 1] });
  });

  it('the longest there is goes through a region', () => {
    // (`relay/regionStreet.ts` reads none of 600 or more: a fire with six flames and a new coat besides.)
    const j = [2, 60, 1, 0, 1200, 100, 7, 0, 0, 0, 0, 0, 0, 1, 99_999, 40_000, 1].concat(
      Array.from({ length: 6 }, () => [-2700, 950, -2700, 628, 100]).flat(),
    );
    expect(j.length).toBeLessThanOrEqual(ALONG.job);
    const l = Array.from({ length: 24 }, () => 99);
    const w = { cap: '#112233', car: ['icecream', '#112233'], l };
    const m = { t: 'st', s: [9_999_999_999, -1e6, -9999, -1e6, -7000, 6000, DRIVE], w, b: 1e6, c: 1e6, j };
    // (And they were at a dig a moment ago: what their hands did there is said again for a while.)
    const g = [1e6, ...Array.from({ length: HANDS.last }, () => HANDS.parts)];
    expect(cleanStreet({ ...m, g })).toMatchObject({ j, g });
    expect(JSON.stringify({ ...m, g }).length).toBeLessThan(600);
  });
});

describe('who hears of it', () => {
  it('hears no more of the job once they are out of the car and on the dodgems, and everybody hears of those', () => {
    const { clock, of, say } = desk();
    const job = { t: 'st', s: at(0), j: [0, 1] };
    // (The third stands by, or would be told only now and then.)
    say(3, { t: 'st', s: at(0) });
    say(1, job);
    say(2, rides(1));
    for (const id of [1, 2, 3]) of(id);
    say(1, job);
    expect(of(2).at(-1)).toMatchObject({ from: 1, j: [0, 1] });
    expect(of(3).at(-1)).not.toHaveProperty('j');
    const k = [9, 2, clock.now(), 1, 0];
    say(2, { t: 'st', s: at(0, INSIDE, 0), k, d: [0, 'AAB_'] });
    for (const id of [1, 3]) {
      const w = of(id).at(-1)!;
      expect(w).toMatchObject({ from: 2, k, d: [0, 'AAB_'] });
      expect(w).not.toHaveProperty('a');
    }
    say(1, job);
    const w = of(2).at(-1)!;
    expect(w).toMatchObject({ from: 1, s: at(0) });
    expect(w).not.toHaveProperty('j');
  });

  it('hands on a dig are for everybody near, and neither for whoever sits in a car nor from somebody muted', () => {
    const { clock, d, of, say } = desk();
    for (const id of [1, 2, 3]) say(id, { t: 'st', s: at(0, 0, 0) });
    for (const id of [1, 2, 3]) of(id);
    const digs = { t: 'st', s: at(1, 0, 0), g: [1, 5] };
    say(1, digs);
    for (const id of [2, 3]) expect(of(id)).toEqual([{ ...digs, from: 1 }]);
    // (In a friend's car, or on the dodgems, they have no hands down there; and `d` there is something else. Every word
    // is cleaned as it comes in, before the desk has it.)
    say(1, cleanStreet({ ...rides(2), g: [2, 5, 6] }));
    expect(of(3).at(-1)).toEqual({ ...rides(2), from: 1 });
    const k = [9, 2, clock.now(), 1, 0];
    say(1, cleanStreet({ t: 'st', s: at(0, INSIDE, 0), k, d: [0, 'AAB_'], g: [2, 5, 6] }));
    const on = of(3).at(-1)!;
    expect(on).toMatchObject({ k, d: [0, 'AAB_'] });
    expect(on).not.toHaveProperty('g');
    clock.advance(200);
    d.message(1, { ...digs, g: [3, 5, 6, 7] } as never, true);
    const w = of(3).at(-1)!;
    expect(w).toMatchObject({ from: 1, s: digs.s });
    expect(w).not.toHaveProperty('g');
  });

  it('getting in and out is news to everybody, however far off; what is done in the seat is for those near', () => {
    const { of, say } = desk();
    say(2, { t: 'st', s: at(0) });
    say(3, { t: 'st', s: at(5000) });
    for (const id of [1, 2, 3]) of(id);
    say(1, rides(2));
    for (const id of [2, 3]) expect(of(id)).toEqual([{ ...rides(2), from: 1 }]);
    // (A second later still: 3 is five kilometres away.)
    say(1, rides(2, 0, 1), 100);
    expect(of(2)).toEqual([{ ...rides(2, 0, 1), from: 1 }]);
    expect(of(3)).toEqual([]);
    say(1, { t: 'st', s: at(2, 0, 0) });
    expect(of(3)).toEqual([{ t: 'st', s: at(2, 0, 0), from: 1 }]);
  });

  it('whoever rides hears every word of whoever drives, however long since they said where they are', () => {
    const { of, say } = desk();
    say(2, { t: 'st', s: at(0) });
    say(1, rides(2));
    of(1);
    let heard = 0;
    for (let k = 1; k <= 40; k++) {
      say(2, { t: 'st', s: at(k * 40) });
      heard += of(1).length;
    }
    expect(heard).toBe(40);
    // And they count as being there: one who stands by the road there hears them, one by their last word's place less.
    say(3, { t: 'st', s: at(1600, 0, 0) });
    of(3);
    say(1, rides(2, 0, 1), 60);
    expect(of(3)).toHaveLength(1);
  });

  it('the job goes to those who are along with the driver, in the car or at the fire, and to nobody else', () => {
    const { of, say } = desk([1, 2, 3, 4]);
    const j = [0, 1, 2, 3];
    say(2, { t: 'st', s: at(0) });
    say(1, rides(2));
    say(4, rides(2, -1));
    for (const id of [1, 3, 4]) of(id);
    say(2, { t: 'st', s: at(1), j });
    expect(of(1)).toEqual([{ t: 'st', s: at(1), j, from: 2 }]);
    expect(of(4)).toEqual([{ t: 'st', s: at(1), j, from: 2 }]);
    expect(of(3)).toEqual([{ t: 'st', s: at(1), from: 2 }]);
  });

  it('what is thrown is for whoever drives and for nobody else, and is not said again to those who come later', () => {
    const { d, of, say } = desk([1, 2, 3, 4]);
    say(2, { t: 'st', s: at(0) });
    say(3, rides(2, 1));
    say(1, rides(2));
    for (const id of [2, 3, 4]) of(id);
    say(1, { ...rides(2, 0, 1), o: [82] });
    expect(of(2)).toEqual([{ ...rides(2, 0, 1), o: [82], from: 1 }]);
    expect(of(3)).toEqual([{ ...rides(2, 0, 1), from: 1 }]);
    d.came(4);
    expect(of(4).some((m) => m.o)).toBe(false);
  });

  it('whoever comes later hears who sits with whom', () => {
    const { d, of, say } = desk();
    say(2, { t: 'st', s: at(0), w: { cap: '#112233', car: ['taxi', '#ffcc00'] } });
    say(1, { ...rides(2, 0, 2), w: { cap: '#445566', car: null } });
    of(3);
    d.came(3);
    const said = of(3);
    expect(said).toContainEqual(expect.objectContaining({ from: 1, a: [2, 0, 2, 0] }));
    expect(said).toContainEqual(expect.objectContaining({ from: 2, w: expect.anything() as object }));
  });

  it('nobody rides with themselves, and one who rides with somebody who is gone is where they last said', () => {
    const { d, of, say } = desk();
    say(1, rides(1));
    expect(of(2)).toEqual([{ t: 'st', s: rides(1).s, from: 1 }]);
    say(2, { t: 'st', s: at(0) });
    say(1, rides(2));
    d.message(2, { t: 'st', up: true });
    say(3, { t: 'st', s: at(0, 0, 0) });
    of(3);
    say(1, rides(2, 0, 1), 60);
    expect(of(3)).toHaveLength(1);
  });
});
