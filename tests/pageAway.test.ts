import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AWAY_SAVE_MS, PageAway, type AwayCity } from '../src/client/pageAway';
import type { Speed } from '../src/sim/time';

/** A stand-in for the game: its chosen speed, how fast its worker was told to go, and what it was asked. */
class City implements AwayCity {
  worker: Speed;
  hides = 0;
  autosaves = 0;
  said: string[] = [];
  constructor(
    public chosen: Speed,
    public alone = true,
  ) {
    this.worker = chosen;
  }
  speed = () => this.chosen;
  playedAlone = () => this.alone;
  run = (s: Speed) => void (this.worker = s);
  saveOnHide = () => Promise.resolve(++this.hides > 0);
  autosave = () => Promise.resolve(++this.autosaves > 0);
  say = (t: string) => void this.said.push(t);
}
const city = (speed: Speed, alone = true) => new City(speed, alone);

describe('a page out of sight', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it('stops a city played alone, saved as it stands, and gives its speed back with one short word', () => {
    const c = city(3);
    const page = new PageAway(c);
    page.hide(false, 1_000);
    expect(c).toMatchObject({ worker: 0, chosen: 3, hides: 1 });
    expect(page.waits).toBe(true);
    // Told twice over (a phone's lock screen over another app), it is still away since the first.
    page.hide(false, 3_599_000);
    expect(c).toMatchObject({ worker: 0, chosen: 3 });
    vi.advanceTimersByTime(3_600_000);
    expect(c.autosaves, 'nothing changes while it waits').toBe(0);
    page.show(3_600_000);
    expect(c).toMatchObject({ worker: 3, said: ['Your city waited while you were away.'] });
    expect(page.waits).toBe(false);
    page.show(3_700_000);
    expect(c.said).toHaveLength(1);
  });

  it('is back with the moment it went, by the calendar, unless it was a glance', () => {
    const back: number[] = [];
    const page = new PageAway(Object.assign(city(1), { cameBack: (at: number) => back.push(at) }));
    vi.setSystemTime(1_000_000);
    page.hide(false, 0);
    vi.setSystemTime(1_001_000);
    page.show(1_000);
    expect(back).toEqual([]);
    page.hide(false, 2_000);
    // (A phone that slept: the page's own clock says no time has passed.)
    vi.setSystemTime(4_600_000);
    page.show(2_100);
    page.show(2_200);
    expect(back).toEqual([1_001_000]);
  });

  it('says nothing about a glance away, or a city that was paused or has stopped by itself', () => {
    const glance = city(2);
    const page = new PageAway(glance);
    page.hide(false, 0);
    page.show(900);
    expect(glance).toMatchObject({ worker: 2, said: [] });
    for (const c of [city(0), city(1)]) {
      const p = new PageAway(c);
      p.hide(false, 0);
      // (A scenario won on its last tick stops the city as the page goes.)
      c.chosen = 0;
      p.show(60_000);
      expect(c).toMatchObject({ worker: 0, said: [] });
    }
  });

  it('leaves a room, a region, a match and a video being made going, and keeps them saved', () => {
    const c = city(3, false);
    const page = new PageAway(c);
    page.hide(false, 0);
    expect(c).toMatchObject({ worker: 3, hides: 1 });
    expect(page.waits).toBe(false);
    vi.advanceTimersByTime(AWAY_SAVE_MS * 10);
    expect(c.autosaves).toBe(10);
    page.show(AWAY_SAVE_MS * 10);
    vi.advanceTimersByTime(AWAY_SAVE_MS * 10);
    expect(c.autosaves).toBe(10);
    expect(c.said).toEqual([]);
  });

  it('waits once what had to go on is done: the video made, or the region closed', () => {
    const c = city(3, false);
    const page = new PageAway(c);
    page.hide(false, 0);
    vi.advanceTimersByTime(AWAY_SAVE_MS * 2);
    page.wait();
    expect(c.worker, 'not while it is being made').toBe(3);
    c.alone = true;
    page.wait();
    vi.advanceTimersByTime(AWAY_SAVE_MS * 10);
    // (Saved as it stands: what it did since the last autosave would go with a page the browser closes.)
    expect(c).toMatchObject({ worker: 0, chosen: 3, autosaves: 2, hides: 2 });
    page.show(AWAY_SAVE_MS * 12);
    expect(c).toMatchObject({ worker: 3, said: ['Your city waited while you were away.'] });
    // With the page on show it goes on.
    page.wait();
    expect(c).toMatchObject({ worker: 3, hides: 2 });
  });

  it('keeps to the others’ time if the city was shared while its page was away', () => {
    const c = city(1);
    const page = new PageAway(c);
    page.hide(false, 0);
    // (A room's speed is the game's too.)
    Object.assign(c, { alone: false, chosen: 2, worker: 2 });
    page.show(60_000);
    expect(c).toMatchObject({ worker: 2, said: [] });
  });

  it('waits for a page that was already out of sight when its city opened, with nothing to save', () => {
    const c = city(1);
    const page = new PageAway(c);
    page.hide(true, 0);
    expect(c).toMatchObject({ worker: 0, hides: 0 });
    page.show(20_000);
    expect(c.worker).toBe(1);
  });
});
