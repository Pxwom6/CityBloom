import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { RoomClock } from '../src/net/roomClock';
import { StreetBox } from '../src/net/streetLine';

/** A phone whose own clock is `wrong` ms ahead of the room's, on a line of `way` ms each way and now and then more. */
function phone(wrong: number, way: number, seed: number, measured = true, drift = 0) {
  let r = seed;
  const roll = () => (r = (r * 16807) % 2147483647) / 2147483647;
  // (The room's time is the test's: 1,000,000 at page time 0.)
  const wall = (at: number) => 1e6 + at * (1 + drift) + wrong;
  const clock = new RoomClock(wall);
  return {
    clock,
    /** A word the room sent at `t`. */
    word: (t: number) => clock.hear(1e6 + t, t + way + roll() ** 3 * way),
    ask: () => measured && clock.trip(way * 2 + roll() ** 3 * way),
    /** How far out it has the room's time at `t`. */
    out: (t: number) => clock.now(t) - (1e6 + t),
  };
}

describe('the room’s clock on every phone', () => {
  it('goes by the phone’s own until the room has said something, then by the room’s', () => {
    const p = phone(0, 30, 7);
    expect(p.out(10)).toBe(0);
    // Set by hand, and a quarter of an hour out.
    const q = phone(-900_000, 30, 7);
    expect(q.out(10)).toBe(-900_000);
    q.ask();
    q.word(20);
    expect(Math.abs(q.out(120))).toBeLessThan(35);
  });

  it('two phones on lines of different lengths are within a twentieth of a second of each other', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const [a, b] = [phone(700, 8, seed), phone(-450, 70, seed * 31)];
      let worst = 0;
      for (let t = 0; t <= 120_000; t += 100) {
        // Three words early on, one every couple of seconds after that; the line is measured every ten.
        if (t % 2000 === 0 || t < 300) for (const p of [a, b]) p.word(t);
        if (t % 10_000 === 0) for (const p of [a, b]) p.ask();
        if (t > 15_000) worst = Math.max(worst, Math.abs(a.out(t + 200) - b.out(t + 200)));
      }
      expect(worst, `seed ${seed}`).toBeLessThan(50);
    }
  });

  it('a small correction is gone into, a large one is made at once, and a clock that runs fast is followed', () => {
    const p = phone(60, 0, 3, false);
    p.word(0);
    p.clock.now(0);
    const q = phone(0, 0, 3, false);
    q.clock.now(0);
    q.clock.hear(1e6 + 50, 0);
    const steps = [1, 2, 3].map((k) => q.out(k * 250));
    expect(steps[0]).toBeCloseTo(10, 5);
    expect(steps[2]).toBeCloseTo(30, 5);
    expect(q.out(5000)).toBeCloseTo(50, 5);
    // A clock that gains a second in a quarter of an hour, listened to all that while.
    const fast = phone(0, 5, 9, true, 1 / 900);
    fast.ask();
    for (let t = 0; t <= 900_000; t += 1000) {
      fast.word(t);
      if (t > 60_000) expect(Math.abs(fast.out(t + 20))).toBeLessThan(75);
    }
  });

  it('takes no notice of what isn’t a time, and keeps what it knew when the line is quiet', () => {
    const p = phone(5000, 10, 5);
    p.ask();
    p.word(0);
    for (const bad of [undefined, null, 'x', NaN, Infinity, {}]) p.clock.hear(bad, 100);
    expect(Math.abs(p.out(3_600_000))).toBeLessThan(15);
  });

  it('a room on a friend’s own page may say anything: no time before there were any, and none past the last date', () => {
    for (const bad of [-1, -1e13, -1e308, 8.65e15, 1e18, 1e308]) {
      const p = phone(0, 10, 5);
      p.clock.hear(bad, 0);
      expect(p.out(20), String(bad)).toBe(0);
    }
    // One that could be a time is believed for as long as the room says so, and forgotten within a minute after.
    const q = phone(0, 0, 5, false);
    q.clock.hear(9e12, 0);
    expect(q.clock.now(0)).toBe(9e12);
    for (let t = 1000; t <= 62_000; t += 1000) q.word(t);
    expect(Math.abs(q.out(62_000))).toBeLessThan(1);
  });

  it('a room that begins again (whose page it was has been reloaded) is gone by at its first word', () => {
    // (This device's own clock is held still: it tells whole milliseconds, and the page's parts of one.)
    vi.useFakeTimers({ toFake: ['Date', 'performance'] });
    onTestFinished(() => void vi.useRealTimers());
    const box = new StreetBox();
    const say = (now: number, at: number) => box.hear({ t: 'sg', game: null, now }, at);
    for (let t = 0; t <= 40_000; t += 1000) say(3_600_000 + t, t);
    expect(box.clock.now(40_000)).toBeCloseTo(3_640_000, 0);
    box.hear({ t: 'gone' }, 41_000);
    // (Until then it keeps what it knew: nobody's dance stops for a line that drops.)
    expect(box.clock.now(42_000)).toBeCloseTo(3_642_000, 0);
    say(500, 45_000);
    expect(box.clock.now(45_000)).toBeCloseTo(500, 0);
  });
});
