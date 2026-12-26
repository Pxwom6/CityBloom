import { describe, expect, it } from 'vitest';
import { PACE, SharedPace } from '../src/sim/sharedPace';
import { KeepUp, KEEP_UP } from '../src/net/keepUp';
import { showTime } from '../src/client/showTime';
import { Glide, nearTurn } from '../src/render/glide';

/** A shared city run by the worker's loop: the room says how far every half a second, `lag` ms late. */
function city(tps: number, opts: { start?: number; stall?: [number, number]; order?: number } = {}) {
  const pace = new SharedPace();
  const log: { t: number; tick: number; behind: number }[] = [];
  let tick = -(opts.start ?? 0);
  for (let t = 0; t < 20_000; t += 50) {
    const allowed = (Math.floor(t / 500) * 500 * tps) / 1000;
    const behind = Math.floor(allowed) - tick;
    const [from, to] = opts.stall ?? [Infinity, Infinity];
    if (t < from || t >= to) {
      const ordered = opts.order !== undefined && opts.order <= allowed ? Math.max(0, opts.order - tick) : 0;
      const n = pace.turn(50, tps, behind, ordered);
      tick += n;
      pace.ran(n, behind - n);
    }
    log.push({ t, tick, behind: Math.floor(allowed) - tick });
  }
  return log;
}

describe('how a shared city runs between the room’s words (net-smooth)', () => {
  for (const tps of [8, 16, 24]) {
    it(`at ${tps} ticks a second a game that fell behind comes level again and stays so`, () => {
      // Three seconds put away: it used to stay as far behind for good, and with it all its player did.
      const log = city(tps, { stall: [5000, 8000] });
      expect(log.find((l) => l.t === 7950)!.behind).toBeGreaterThan(tps * 2);
      for (const l of log.filter((l) => l.t > 11_000)) expect(l.behind).toBeLessThanOrEqual(tps * PACE.slack);
    });

    it(`at ${tps} ticks a second time moves evenly on a good line`, () => {
      const log = city(tps).filter((l) => l.t > 2000);
      let last = log[0]!.tick;
      for (let i = 10; i < log.length; i += 10) {
        // Half a second at a time: never more than half as much again, nor less than half.
        const ran = log[i]!.tick - last;
        expect(ran).toBeGreaterThanOrEqual(tps * 0.25);
        expect(ran).toBeLessThanOrEqual(tps * 0.75);
        last = log[i]!.tick;
      }
    });
  }

  it('goes straight to what a player did, and never past what the room allows', () => {
    const pace = new SharedPace();
    expect(pace.turn(50, 8, 4, 4)).toBe(4);
    pace.ran(4, 0);
    // The ticks it ran ahead of its time aren't run twice.
    expect(pace.turn(50, 8, 4)).toBe(0);
    expect(new SharedPace().turn(50, 8, 3, 9)).toBe(3);
  });

  it('paused, or far behind, it runs straight there', () => {
    expect(new SharedPace().turn(50, 0, 7)).toBe(7);
    expect(new SharedPace().turn(50, 24, 500)).toBe(500);
  });
});

/** A phone that manages `can` of the speed on a line that takes `trip`, in a city at the pace `KeepUp` gives. */
function slowPhone(can: number, tps: number, seconds: number, trip = 0.1, says = true) {
  const keep = new KeepUp();
  let tick = 0;
  const allowed = [0];
  const lags: number[] = [];
  const paces: number[] = [];
  for (let k = 1; k <= seconds * 20; k++) {
    allowed.push(allowed.at(-1)! + (keep.pace([1]) * tps) / 20);
    // What it has heard: the room's word of a moment ago, twice a second.
    const heard = allowed[Math.max(0, Math.floor((k - trip * 20) / 10) * 10)]!;
    tick = Math.min(heard, tick + (can * tps) / 20);
    if (k % 20) continue;
    const far = allowed.at(-1)!;
    keep.note(
      1,
      Math.floor(tick),
      says ? Math.floor(heard - tick) : null,
      Math.floor(far),
      tps,
      (k / 20) * 1000,
    );
    lags.push((far - tick) / tps);
    paces.push(keep.pace([1]));
  }
  return { lags, paces };
}
const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;

describe('a city at the pace of the machines in it (net-smooth)', () => {
  for (const tps of [8, 24])
    for (const can of [0.4, 0.66, 0.9])
      it(`where the best of them manages ${can * 100} % of ${tps} ticks a second, it is kept close behind`, () => {
        const { lags, paces } = slowPhone(can, tps, 120);
        expect(Math.max(...lags)).toBeLessThan(3.5);
        // Settled: a second or so behind, and the city near what the phone can do.
        expect(mean(lags.slice(20))).toBeLessThan(1.5);
        expect(Math.max(...lags.slice(20))).toBeLessThan(2.2);
        expect(mean(paces.slice(20))).toBeGreaterThan(can * 0.85);
        expect(mean(paces.slice(20))).toBeLessThan(can * 1.1);
      });

  it('a machine that keeps up costs nobody anything, however long its line', () => {
    for (const trip of [0.1, 0.6, 1.5])
      expect(slowPhone(3, 24, 60, trip).paces.every((p) => p === 1)).toBe(true);
    expect(slowPhone(3, 24, 60, 0.4, false).paces.every((p) => p === 1)).toBe(true);
  });

  it('nor does a slow machine beside one that keeps up', () => {
    const keep = new KeepUp();
    for (let s = 0; s < 20; s++) {
      keep.note(1, s * 12, 40 + s * 12, 40 + s * 24, 24, s * 1000);
      keep.note(2, s * 24, 6, 6 + s * 24, 24, s * 1000);
    }
    expect(keep.pace([1])).toBeLessThan(0.6);
    expect(keep.pace([1, 2])).toBe(1);
  });

  it('nor does a slow phone on a long line drag the city down to nothing', () => {
    expect(mean(slowPhone(0.6, 24, 120, 1.1).paces.slice(20))).toBeGreaterThan(0.5);
  });

  it('one held up for a moment is not a slow one', () => {
    const keep = new KeepUp();
    keep.note(1, 0, 10, 10, 24, 0);
    keep.note(1, 24, 10, 34, 24, 1000);
    // Three seconds without a word, then it hurries.
    keep.note(1, 24, 82, 106, 24, 4000);
    expect(keep.pace([1])).toBe(1);
    keep.note(1, 70, 60, 130, 24, 5000);
    expect(keep.pace([1])).toBe(1);
    keep.note(1, 140, 14, 154, 24, 6000);
    expect(keep.pace([1])).toBe(1);
  });

  it('once it can keep up again the speed comes back', () => {
    const keep = new KeepUp();
    let tick = 0;
    for (let s = 0; s < 8; s++) keep.note(1, (tick += 12), 40 + s * 12, 40 + tick + s * 12, 24, s * 1000);
    expect(keep.pace([1])).toBeLessThan(0.6);
    expect(keep.pace([1])).toBeGreaterThanOrEqual(KEEP_UP.least);
    // (Only whom the city waits for counts.)
    expect(keep.pace([2])).toBe(1);
    for (let s = 8; s < 80; s++) keep.note(1, (tick += 24), 6, tick + 6, 24, s * 1000);
    expect(keep.pace([1])).toBe(1);
  });
});

describe('the time on show in a shared city (net-smooth)', () => {
  /** Run the time on show at 60 frames a second against a city whose tick is `at(seconds)`. */
  const watch = (tps: number, at: (s: number) => number, seconds: number) => {
    let shown = at(0);
    const steps: number[] = [];
    for (let k = 1; k <= seconds * 60; k++) {
      const next = showTime(shown, Math.floor(at(k / 60)), 1 / 60, tps);
      steps.push((next - shown) / (tps / 60));
      shown = next;
    }
    return { steps, off: Math.abs(shown - at(seconds)) };
  };

  it('never goes back, and follows a city that hurries and waits without a jolt', () => {
    // Half a second's ticks at once, every half second.
    const { steps, off } = watch(24, (s) => Math.floor(s * 2) * 12, 10);
    expect(Math.min(...steps)).toBeGreaterThan(0.2);
    expect(Math.max(...steps)).toBeLessThan(2);
    expect(off).toBeLessThan(16);
  });

  it('goes at the pace of a city slowed for somebody, without stopping and starting', () => {
    const { steps } = watch(24, (s) => s * 16, 20);
    for (const v of steps.slice(300)) expect(v).toBeGreaterThan(0.5);
  });

  it('comes to rest when the city stands', () => {
    const { steps } = watch(8, (s) => Math.min(s, 3) * 8, 20);
    expect(steps.at(-1)!).toBeLessThan(0.02);
  });
});

describe('what a mate’s page says a few times a second, moved evenly (net-smooth)', () => {
  it('glides from word to word, and leaps where a hand couldn’t have gone', () => {
    const g = new Glide(280, 400);
    expect(g.now(0)).toBeNull();
    g.aim([0, 0], 0);
    expect(g.now(0)).toEqual([0, 0]);
    g.aim([28, 0], 100);
    expect(g.now(240)![0]).toBeCloseTo(14);
    // (Said again: it goes on, and doesn't start over.)
    g.aim([28, 0], 240);
    expect(g.now(380)).toEqual([28, 0]);
    g.aim([900, 0], 400);
    expect(g.now(401)).toEqual([900, 0]);
    g.aim(null, 500);
    expect(g.now(500)).toBeNull();
  });

  it('turns a view the short way round', () => {
    expect(nearTurn(3.1, -3.1)).toBeCloseTo(-3.183, 2);
    expect(nearTurn(0.2, 0)).toBeCloseTo(0.2);
    expect(nearTurn(0.2, 4 * Math.PI)).toBeCloseTo(4 * Math.PI + 0.2);
  });
});
