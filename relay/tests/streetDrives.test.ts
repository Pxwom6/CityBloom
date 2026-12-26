import { describe, expect, it } from 'vitest';
import { DRIVES, StreetDesk, cleanStreet, type StreetNews, type StreetPlace } from '../street';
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
    for (const bad of [[0, 'A'.repeat(DRIVES.beats + 1)], [0, '<b>'], 'AAB', [1, 2, 3], { 0: 1 }])
      expect(cleanStreet(word(1, bad)), JSON.stringify(bad)).toEqual(word(1));
  });

  it('comes to everybody who is near, as it was said, with the room’s own time on it', () => {
    const { clock, d, of } = desk();
    const whole = [0, 'AB'.repeat(DRIVES.beats / 2)] as [number, string];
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
