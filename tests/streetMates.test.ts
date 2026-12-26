import { describe, expect, it } from 'vitest';
import type { StreetMsg, StreetSample } from '../relay/street';
import { STREET_LIMITS } from '../relay/street';
import { RoomClock } from '../src/street/mates/roomClock';
import { PACE, Teller, type Watcher } from '../src/street/mates/teller';
import { ahead, fromSample, toSample, Track, type Pose } from '../src/street/mates/track';
import { course, Field, grid, type Roads } from '../src/street/mates/course';
import { Sim } from '../src/sim/sim';
import { buildTown } from './helpers';

/** Friends in the street, without a page: what is said of a walk or a drive, and what the others make of it. */
const LOOK = { cap: '#d8433b', car: null };
const pose = (p: Partial<Pose> = {}): Pose => ({
  x: 0,
  y: 0,
  z: 0,
  heading: 0,
  speed: 0,
  doing: 'stand',
  ...p,
});
const near: Watcher[] = [{ x: 5, z: 5, reach: 0 }];

/** Somebody about town: runs, turns, drives, stops, a frame at a time. */
function* about(seconds: number, drives: boolean, fps = 60): Generator<{ t: number; p: Pose }> {
  const p = pose({ doing: drives ? 'drive' : 'run' });
  for (let k = 0; k < seconds * fps; k++) {
    const t = k / fps;
    const stop = t % 13 > 10;
    const top = drives ? 16 : 5.6;
    p.speed += ((stop ? 0 : top) - p.speed) * (drives ? 0.03 : 0.15);
    if (p.speed < 0.05) p.speed = 0;
    if (!stop) p.heading += Math.sin(t * 0.9) * (drives ? 0.012 : 0.03);
    p.x += (Math.cos(p.heading) * p.speed) / fps;
    p.z += (Math.sin(p.heading) * p.speed) / fps;
    p.doing = drives ? 'drive' : p.speed > 3 ? 'run' : p.speed > 0.3 ? 'walk' : 'stand';
    yield { t: 10_000 + t * 1000, p: { ...p } };
  }
}

describe('what is sent', () => {
  it('a place survives the way there and back, to a centimetre', () => {
    const p = pose({ x: 1234.567, y: -2.345, z: 9.87, heading: 9, speed: -3.21, doing: 'drive' });
    const q = fromSample(toSample(p, 5));
    for (const k of ['x', 'y', 'z', 'speed'] as const) expect(q[k]).toBeCloseTo(p[k], 1);
    expect(Math.cos(q.heading)).toBeCloseTo(Math.cos(9), 2);
    expect(q.doing).toBe('drive');
  });

  it('nothing with nobody there; nothing more once they stand still, but for the last word said twice', () => {
    const t = new Teller();
    for (let k = 0; k < 100; k++) expect(t.next(pose(), LOOK, null, k * 100)).toBeNull();
    const said: StreetMsg[] = [];
    for (let k = 0; k < 6000; k++) {
      const m = t.next(pose(), LOOK, near, 20_000 + k * 16);
      if (m) said.push(m);
    }
    expect(said).toHaveLength(2);
    expect(said[0]).toMatchObject({ w: LOOK });
    expect(said[1]).not.toHaveProperty('w');
  });

  it('less from further off, less with nobody in front of their screen, and never past what a room takes', () => {
    const count = (others: Watcher[], drives: boolean, slow = false) => {
      const t = new Teller();
      t.slow = slow;
      let last = -Infinity;
      for (const { t: now, p } of about(120, drives)) {
        if (!t.next(p, LOOK, others, now)) continue;
        expect(now - last).toBeGreaterThanOrEqual(PACE.near.every - 17);
        last = now;
      }
      return t.count / 120;
    };
    for (const drives of [false, true]) {
      const close = count([{ x: 0, z: 0, reach: 5000 }], drives);
      const mid = count([{ x: 0, z: 0, reach: -120 }], drives);
      const far = count([{ x: 90_000, z: 0, reach: 0 }], drives);
      expect(close).toBeGreaterThan(1.2);
      expect(close).toBeLessThan(STREET_LIMITS.rate);
      expect(mid).toBeLessThan(close);
      expect(far).toBeLessThanOrEqual(1.01);
      expect(count([], drives)).toBeLessThan(0.25);
      expect(count([{ x: 0, z: 0, reach: 5000 }], drives, true)).toBeLessThanOrEqual(1.01);
    }
  });

  it('a horn, a wave, a new car and a newcomer are told of soon', () => {
    const t = new Teller();
    t.next(pose(), LOOK, near, 0);
    t.next(pose(), LOOK, near, 5000);
    t.beep();
    expect(t.next(pose(), LOOK, near, 5200)).toMatchObject({ b: 1 });
    expect(t.next(pose(), LOOK, near, 5400)).toBeNull();
    expect(t.next(pose({ doing: 'wave' }), LOOK, near, 5600)).toMatchObject({ b: 1 });
    const w = { cap: '#d8433b', car: ['van', '#112233'] as [string, string] };
    expect(t.next(pose({ doing: 'drive' }), w, near, 5750)).toMatchObject({ w });
    t.fresh();
    expect(t.next(pose({ doing: 'drive' }), w, near, 5760)).toMatchObject({ w });
  });
});

describe('what is made of it', () => {
  /** The words of one walk, as they come over a line with these delays; `sleeps`: so long their computer did, on the way (ms). */
  const play = (drives: boolean, delay: (k: number) => number, sleeps = 0) => {
    const teller = new Teller();
    const track = new Track();
    const line: { at: number; s: StreetSample }[] = [];
    const real = new Map<number, Pose>();
    let shown: Pose | null = null;
    let worst = 0;
    let jerk = 0;
    let k = 0;
    // (The other page's clock has nothing to do with ours.)
    let ours = 777_000;
    let free = 0;
    let woke = Infinity;
    for (const { t, p } of about(60, drives)) {
      real.set(Math.round(t), p);
      if (sleeps && t > 25_000 && woke === Infinity) {
        // (Their clock stands still meanwhile, and ours goes on.)
        for (let k = 0; k < sleeps; k += 1000 / 60) shown = { ...track.at(t + ours + k, 1 / 60)! };
        ours += sleeps;
        woke = t;
      }
      const m = teller.next(
        p,
        LOOK,
        near.map((w) => ({ ...w, reach: 5000 })),
        t,
      );
      // (One line: nothing overtakes.)
      if (m && 's' in m) line.push({ at: (free = Math.max(free, t + ours + delay(k++))), s: m.s });
      while (line[0] && line[0].at <= t + ours) track.hear(line.shift()!.s, t + ours);
      const now = track.at(t + ours, 1 / 60);
      if (!now) continue;
      // (Up again, they are given a moment to be seen where they are.)
      const wakes = t >= woke && t < woke + 2500;
      if (shown && !wakes) {
        const step = Math.hypot(now.x - shown.x, now.z - shown.z) * 60;
        jerk = Math.max(jerk, step - (drives ? 16 : 5.6));
      }
      shown = { ...now };
      if (t < 12_000 || wakes) continue;
      // Behind the truth by no more than the wait and the line's own.
      let best = Infinity;
      for (let b = 0; b < 40; b++) {
        const r = real.get(Math.round(t - (b * 1000) / 60));
        if (r) best = Math.min(best, Math.hypot(r.x - now.x, r.z - now.z));
      }
      worst = Math.max(worst, best);
    }
    return { worst, jerk };
  };

  it('on a good line and a bad one they go where they went, without a jolt', () => {
    for (const drives of [false, true])
      for (const delay of [
        () => 40,
        (k: number) => 60 + ((k * 37) % 90),
        (k: number) => (k % 9 === 0 ? 420 : 80),
      ]) {
        const { worst, jerk } = play(drives, delay);
        expect(worst).toBeLessThan(drives ? 1.6 : 0.7);
        // (Never much faster than they can go: catching up is spread out.)
        expect(jerk).toBeLessThan(drives ? 14 : 6);
      }
  });

  it('after their computer slept they go where they go, and not seconds ahead of it and back again', () => {
    for (const drives of [false, true])
      for (const delay of [() => 40, (k: number) => 60 + ((k * 37) % 90)])
        for (const sleeps of [10_000, 3_600_000]) {
          const { worst, jerk } = play(drives, delay, sleeps);
          expect(worst).toBeLessThan(drives ? 1.6 : 0.7);
          expect(jerk).toBeLessThan(drives ? 14 : 6);
        }
  });

  it('a line that is stuck for five seconds and then brings it all at once is not a computer that slept', () => {
    const track = new Track();
    const says = (at: number, now: number) => track.hear(toSample(pose({ x: at / 200, speed: 5, doing: 'run' }), at), now); // prettier-ignore
    const shows = (now: number) => track.at(now, 1 / 60)!.x;
    for (let at = 0; at <= 5000; at += 250) says(at, at + 40);
    for (let now = 5050; now < 10_000; now += 16) shows(now);
    for (let at = 5250; at <= 10_000; at += 250) says(at, 10_040);
    for (let now = 10_040; now < 10_250; now += 16) shows(now);
    for (let at = 10_250; at <= 12_000; at += 250) {
      says(at, at + 40);
      for (let now = at + 40; now < at + 290; now += 16) shows(now);
    }
    // (A fifth of a second for the line and the wait for the next word, at five metres a second.)
    expect(Math.abs(shows(12_290) - (12_290 - 200) / 200)).toBeLessThan(0.3);
  });

  it('nothing heard for a while: they go on a little and stop; a leap is a leap', () => {
    const track = new Track();
    expect(track.at(0, 0.016)).toBeNull();
    track.hear(toSample(pose({ speed: 10, doing: 'drive' }), 0), 0);
    let p = track.at(0, 0.016)!;
    for (let t = 0; t < 20_000; t += 16) p = track.at(t, 0.016)!;
    expect(p.x).toBeGreaterThan(8);
    expect(p.x).toBeLessThan(25);
    expect(Math.abs(p.speed)).toBeLessThan(0.1);
    track.hear(toSample(pose({ x: 900, z: 40 }), 20_100), 20_100);
    expect(track.at(20_300, 0.016)).toMatchObject({ x: 900, z: 40 });
    // Words that come out of order or twice change nothing.
    track.hear(toSample(pose({ x: -900 }), 20_100), 20_310);
    track.hear(toSample(pose({ x: -900 }), 19_900), 20_320);
    expect(track.at(20_400, 0.016)).toMatchObject({ x: 900 });
  });

  it('the sender knows what is thought of them: the same sum on both sides', () => {
    const p = pose({ x: 3, z: 4, heading: 1, speed: 6, doing: 'run' });
    const a = ahead(p, 0.5, pose());
    expect(a.x).toBeCloseTo(3 + Math.cos(1) * 3);
    expect(ahead(p, 60, pose()).speed).toBeLessThan(0.01);
  });
});

describe('a race’s course', () => {
  const sim = Sim.create({ seed: 'race', preset: 'river', cityName: 'Raceby' });
  buildTown(sim);
  const roads: Roads = { net: sim.net, state: sim.state.net };
  const c = sim.state.net.nodes.get(sim.state.highway.connect)!;
  const from = { x: c.x + 100, z: c.z + 6 };

  it('starts on the street one stands by and ends about as far off as asked, on a street that can be got to', () => {
    for (const want of [250, 450]) {
      const got = course(roads, from, want, 0.5)!;
      expect(got.length).toBeGreaterThan(want * 0.7);
      expect(got.length).toBeLessThan(want * 1.35);
      expect(got.street).toBeTruthy();
      const field = new Field(roads, got.to);
      expect(Math.abs(field.toGo(got.from)! - got.length)).toBeLessThan(25);
      // Following the way gets there, and it gets shorter all the while.
      let last = Infinity;
      const way = field.way(got.from, 2000, 10);
      for (const p of way) {
        const d = field.toGo(p)!;
        expect(d).toBeLessThan(last + 0.5);
        last = d;
      }
      expect(last).toBeLessThan(12);
      const faces = way[0]!;
      expect(Math.cos(faces.heading - got.from.heading)).toBeGreaterThan(0.7);
    }
  });

  it('is somewhere else by another roll, and nowhere without a street', () => {
    const ends = new Set([0, 0.3, 0.6, 0.99].map((r) => JSON.stringify(course(roads, from, 400, r)?.to)));
    expect(ends.size).toBeGreaterThan(1);
    expect(course(roads, { x: c.x + 100, z: c.z + 1500 }, 400, 0)).toBeNull();
  });

  it('the grid: two abreast behind the line, on the road, nobody on anybody else', () => {
    const got = course(roads, from, 400, 0)!;
    const spots = Array.from({ length: 8 }, (_, k) => grid(roads, got.from, k));
    for (const [i, p] of spots.entries()) {
      const on = (p.x - got.from.x) * Math.cos(p.heading) + (p.z - got.from.z) * Math.sin(p.heading);
      expect(on).toBeLessThan(0);
      for (const q of spots.slice(i + 1)) expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThan(3);
    }
  });
});

describe('the room’s clock', () => {
  it('is told by its quickest word, and one held up for ten seconds doesn’t put it back', () => {
    const c = new RoomClock();
    const room = 900_000;
    for (const [t, late] of [
      [0, 300],
      [1000, 80],
      [2000, 400],
    ] as const)
      c.hear(room + t, t + late);
    expect(c.at(5000)).toBe(room + 4920);
    // The line drops; what was said meanwhile comes all at once.
    for (const t of [4000, 9000, 13_000]) c.hear(room + t, 14_000);
    expect(c.at(20_000)).toBe(room + 19_920);
    c.hear(room + 15_000, 15_200);
    expect(c.at(20_000)).toBe(room + 19_920);
    // Another room's: far ahead at once, far behind once it has said so twice.
    c.hear(room + 90_000, 16_000);
    expect(c.at(16_000)).toBe(room + 90_000);
    c.hear(5000, 17_000);
    expect(c.at(17_000)).toBe(room + 91_000);
    c.hear(9000, 21_000);
    expect(c.at(21_000)).toBe(9000);
  });
});
