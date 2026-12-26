import { describe, expect, it } from 'vitest';
import { BEATS, Driven, HeardDrive, HOLDS, OwnWheel, WAYS } from '../../src/seat/rides/wheels';
import { PROTOCOL_VERSION } from '../protocol';
import { MemoryRegionStore, RegionRoom, type RegionConn, type RegionRoomMsg } from '../region';
import { streetWords } from '../regionStreet';
import { DRIVES, LOOK, StreetDesk, cleanStreet, type DriveWord, type StreetNews, type StreetPlace } from '../street'; // prettier-ignore
import { FakeClock } from './harness';

/** How somebody drives a dodgem (docs/plans/theme-park.md, "The dodgems"): what the room lets through, and to whom. */
const NOW = 1_700_000_000_000;
const INSIDE = 6;
const word = (state: number, d?: unknown, more: object = {}) => ({
  ...{ t: 'st', s: [5, 100, 0, 100, 0, 0, INSIDE], k: [9, 2, NOW, state, 0] },
  ...(d === undefined ? {} : { d }),
  ...more,
});

function desk(ids = [1, 2, 3]) {
  const clock = new FakeClock();
  clock.advance(NOW - clock.now());
  const got = new Map<number, StreetNews[]>(ids.map((id) => [id, []]));
  const d = new StreetDesk({ now: () => clock.now() }, () =>
    ids.map((id) => ({ id, send: (m: StreetNews) => void got.get(id)!.push(m) })),
  );
  return { clock, d, of: (id: number) => got.get(id)!.splice(0) as (StreetPlace & { from: number; at?: number })[] }; // prettier-ignore
}

describe('how somebody drives a dodgem', () => {
  it('goes along with the ride they are on, once it has set out, and with nothing else', () => {
    expect(cleanStreet(word(1, [12, 'AAB_']))).toEqual(word(1, [12, 'AAB_']));
    expect(cleanStreet(word(1, [12, 'AAB_', 4]))).toEqual(word(1, [12, 'AAB_', 4]));
    // In the station nobody has driven yet; and in the street nobody does.
    expect(cleanStreet(word(0, [12, 'AAB_']))).toEqual(word(0));
    expect(cleanStreet({ ...word(1, [12, 'AAB_']), k: undefined })).not.toHaveProperty('d');
    expect(cleanStreet(word(1, [12, 'AAB_'], { s: [5, 100, 0, 100, 0, 0, 0] }))).not.toHaveProperty('d');
    // What isn't that is left out, and the ride itself is heard of all the same.
    for (const bad of [[0, 'A'.repeat(DRIVES.most + 1)], [0, '<b>'], 'AAB', [1, 2, 3], { 0: 1 }])
      expect(cleanStreet(word(1, bad)), JSON.stringify(bad)).toEqual(word(1));
  });

  it('comes to everybody who is near, as it was said, with the room’s own time on it', () => {
    const { clock, d, of } = desk();
    const whole = [0, 'AB'.repeat(DRIVES.most / 2)] as [number, string];
    d.message(1, cleanStreet(word(1, whole)) as StreetPlace);
    for (const id of [2, 3]) expect(of(id)).toEqual([{ ...word(1, whole), from: 1, at: NOW }]);
    expect(of(1)).toEqual([]);
    // Whoever looks in later is told where they are, and not what was said long ago: they say it again themselves.
    clock.advance(500);
    d.message(1, cleanStreet(word(1, [40, 'QQ'])) as StreetPlace);
    expect(of(2)).toEqual([{ ...word(1, [40, 'QQ']), from: 1, at: NOW + 500 }]);
  });

  it('is not kept of a ride that left last week, or will next', () => {
    const { d, of } = desk();
    for (const at of [NOW - 700_000, NOW + 60_000]) {
      d.message(1, cleanStreet({ ...word(1, [0, 'A']), k: [9, 2, at, 1, 0] }) as StreetPlace);
      expect(of(2).at(-1)).not.toHaveProperty('d');
    }
  });
});

describe('a whole round, to somebody who is only visiting the city', () => {
  /** A region with a city of Ada's in it, and Sam looking round there. */
  function region() {
    const clock = new FakeClock();
    clock.advance(NOW - clock.now());
    const room = new RegionRoom('7DODGE', 'online', new MemoryRegionStore(), clock);
    const page = (mayor: string, extra: object) => {
      const r = { got: [] as RegionRoomMsg[], closed: null as string | null, say: (m: object) => room.message(conn, JSON.stringify(m)) }; // prettier-ignore
      const conn: RegionConn = { send: (m) => r.got.push(m), close: (_c, why) => (r.closed ??= why) };
      room.open(conn);
      r.say({ t: 'rhello', v: PROTOCOL_VERSION, mayor, color: 0, city: `${mayor}ton`, ...extra });
      return r;
    };
    const ada = page('Ada', { create: { name: 'Vale' } });
    const sam = page('Sam', { visitor: true });
    sam.say({ t: 'stin', city: 1 });
    return { clock, ada, sam };
  }
  /** As much as a page ever says of anybody in one word: the furthest corner, the longest numbers, a new coat and all. */
  const longest = (d: DriveWord, state = 1) => ({
    ...{ t: 'st', s: [9_999_999_999, -1e6, -9999, -1e6, -7000, 0, INSIDE] },
    w: { cap: '#112233', car: ['icecream', '#112233'], l: Array(LOOK.slots).fill(LOOK.most) },
    ...{ b: 1e6, h: 1e6, c: 1e6, k: [999_999_999, 9, NOW, state, 1], d },
  });

  it('is short enough in every part of it, whatever else is said with it', () => {
    const raw = JSON.stringify(longest([DRIVES.beats - DRIVES.most, 'A'.repeat(DRIVES.most), 9]));
    expect(cleanStreet(JSON.parse(raw))).toHaveProperty('d');
    expect(raw.length).toBeLessThan(560);
    expect(streetWords(raw)).toBe(true);
  });

  it('comes to them from the one whose city it is, and the other way round, and nobody’s line is closed', () => {
    const { clock, ada, sam } = region();
    // Both have driven all of it, no tenth like the one before; and each tells of somebody who has got off, too.
    const all = [ada, sam].map((page, i) => {
      const drives = new Driven();
      const gone = new OwnWheel();
      for (let b = 0; b < BEATS; b++) {
        drives.own.push(b, 1 + ((b * 7 + i) % WAYS) + (b % 5 ? 0 : HOLDS));
        gone.push(b, 1 + ((b * 11 + i) % WAYS));
      }
      drives.take([{ drove: { left: NOW, seat: 4, wheel: gone, past: new Map() } }], NOW, i);
      drives.tells(clock.now(), null, [], 0);
      return { page, drives, gone, i };
    });
    let longestWord = 0;
    for (let ms = 0; ms < 4000; ms += 40) {
      clock.advance(40);
      for (const { page, drives, i } of all) {
        const d = drives.word(clock.now(), 1, 1);
        if (!d) continue;
        const m = { ...longest(d), k: [9, i, NOW, 1, 0] };
        longestWord = Math.max(longestWord, JSON.stringify(m).length);
        page.say(m);
      }
    }
    expect(longestWord).toBeGreaterThan(450);
    for (const { page } of all) {
      expect(page.closed).toBeNull();
      expect(page.got.filter((m) => m.t === 'error')).toEqual([]);
    }
    for (const [to, by] of [
      [sam, all[0]!],
      [ada, all[1]!],
    ] as const) {
      const heard = new HeardDrive();
      for (const m of to.got as unknown as StreetPlace[]) if (m.t === 'st') heard.hear(m.k, m.d);
      const { wheel, past } = heard.now!;
      for (let b = 0; b < BEATS; b++) {
        expect(wheel.known(b)).toBe(by.drives.own.known(b));
        expect(past.get(4)!.known(b)).toBe(by.gone.known(b));
      }
    }
    // (And the line is still good for the next thing.)
    const n = ada.got.length;
    sam.say({ t: 'cheer', e: 1 });
    expect(ada.got.length).toBe(n + 1);
  });
});
