/** What the sticker book's "On foot" page is won with, read off the street once a second (`src/client/streetStickers.ts`). */
import { describe, expect, it } from 'vitest';
import { StreetWatch, type StreetSeen } from '../src/client/streetStickers';
import { ALL_STICKERS, PAGE_SETS } from '../src/data/stickers';
import { JOBS } from '../src/street/jobs/types';

const up: StreetSeen = {
  ...{ down: false, walked: 0, driving: false, speed: 0, door: null, won: null, dressed: false },
};
const on: StreetSeen = { ...up, down: true };

describe('the street’s stickers', () => {
  it('counts each time down once', () => {
    const w = new StreetWatch();
    expect(w.see(up, 1)).toBeNull();
    expect(w.see(on, 1)?.counts).toEqual({ streets: 1 });
    expect(w.see(on, 1)).toBeNull();
    w.see(up, 1);
    expect(w.see(on, 1)?.counts).toEqual({ streets: 1 });
  });

  it('tells metres in stretches and loses none on the way up', () => {
    const w = new StreetWatch();
    let walked = 0;
    let told = 0;
    const add = (e: ReturnType<StreetWatch['see']>) => (told += e?.counts.walked ?? 0);
    w.see(on, 1);
    let times = 0;
    for (let k = 0; k < 60; k++) {
      walked += 2.3;
      const e = w.see({ ...on, walked }, 1);
      if (e?.counts.walked) times++;
      add(e);
    }
    expect(times).toBeLessThan(4);
    add(w.see(up, 1));
    expect(told).toBe(Math.floor(walked));
    // Down again, their steps begin from nothing.
    w.see(on, 1);
    for (let k = 1; k < 30; k++) add(w.see({ ...on, walked: k * 2 }, 1));
    add(w.see(up, 1));
    expect(told).toBeGreaterThanOrEqual(Math.floor(walked + 58) - 1);
  });

  it('counts driving by how fast, and only at a wheel', () => {
    const w = new StreetWatch();
    let far = 0;
    for (let k = 0; k < 20; k++) far += w.see({ ...on, driving: true, speed: 12 }, 1)?.counts.driven ?? 0;
    far += w.see(up, 1)?.counts.driven ?? 0;
    expect(far).toBe(240);
  });

  it('counts a door each time another is gone in at, whether from the street or from the map', () => {
    const w = new StreetWatch();
    expect(w.see({ ...up, door: 'a' }, 1)?.counts).toEqual({ rooms: 1 });
    expect(w.see({ ...up, door: 'a' }, 1)).toBeNull();
    expect(w.see({ ...up, door: 'b' }, 1)?.counts).toEqual({ rooms: 1 });
    w.see(up, 1);
    expect(w.see({ ...up, door: 'b' }, 1)?.counts).toEqual({ rooms: 1 });
  });

  it('takes a job done once, however long its card stays, and own clothes once a way down', () => {
    const w = new StreetWatch();
    const card = {};
    expect(w.see({ ...on, won: { card, kind: 'taxi' } }, 1)?.job).toBe('taxi');
    expect(w.see({ ...on, won: { card, kind: 'taxi' } }, 1)).toBeNull();
    expect(w.see({ ...on, won: { card: {}, kind: 'taxi' } }, 1)?.job).toBe('taxi');
    expect(w.see({ ...on, dressed: true }, 1)?.counts).toEqual({ dressed: 1 });
    expect(w.see({ ...on, dressed: true }, 1)).toBeNull();
  });

  it('the set of jobs is every job there is', () => {
    expect([...PAGE_SETS.jobsDone].sort()).toEqual([...JOBS].sort());
    expect(ALL_STICKERS.filter((s) => s.page === 'street')).toHaveLength(6);
  });
});
