import { describe, expect, it } from 'vitest';
import { soles } from '../../src/inside/hand';
import { lumps } from '../../src/inside/lumps';
import { RoomMaker, type Motion } from '../../src/inside/maker';
import { Goings, moves, type Mat } from '../../src/inside/motion';
import { soft, type Tris } from '../../src/inside/shapes';
import { open, rooms } from './house';

/**
 * Two things in a room that come to something together: what is there only while both of them are on, and what is said
 * of it. (That both players see it: together.test.ts, and e2e/mates-toys.spec.ts in a browser.)
 */

const box = (t: Tris, x = 0) => soft(t, x - 0.2, x + 0.2, 0, 0.4, -0.2, 0.2);
function going(m: RoomMaker) {
  const go = new Goings(m.toys, m.cues);
  go.step(1 / 30, true);
  return {
    go,
    run: (s: number) => {
      for (let k = 0; k < Math.round(s * 30); k++) go.step(1 / 30);
    },
    /** How large a part is just now, and how far along x and y it has gone: 1 as made, 0 not there. */
    is: (part: number) => {
      const out: Mat[] = [];
      moves(m.movers, go, { hour: 12, folds: [], h: 3, calm: false }, (i, mat) => (out[i] = mat));
      const q = out[m.parts[part]!.mover]!;
      return { size: Math.hypot(q[0]!, q[1]!, q[2]!), x: q[9]!, y: q[10]! };
    },
  };
}

describe('two toys that come to something', () => {
  const make = () => {
    const m = new RoomMaker();
    const [a, b] = [-1, 1].map((x) =>
      m.toy({ name: `at ${x}`, kind: 'once', secs: 4 }, () => m.part('red', (t) => box(t, x), { glow: 1 })),
    ) as [number, number];
    const part = m.parts.length;
    m.pair(a, b, { says: ['Both!'], then: [['cheer', 0.5]], after: 0.5 }, () => m.part('blue', box));
    return { m, a, b, part };
  };

  it('is there only while both are on, whichever was first', () => {
    for (const order of [
      [0, 1],
      [1, 0],
    ]) {
      const { m, part } = make();
      const r = going(m);
      expect(r.is(part).size).toBe(0);
      r.go.press(order[0]!);
      r.run(2);
      expect(r.is(part).size).toBe(0);
      r.go.press(order[1]!);
      r.run(0.4);
      expect(r.is(part).size).toBe(0);
      r.run(1);
      expect(r.is(part).size).toBeCloseTo(1, 5);
      // The first of them has had its time: it is over for both.
      r.run(1);
      expect(r.go.toys[order[0]!]!.on).toBe(false);
      expect(r.go.toys[order[1]!]!.on).toBe(true);
      expect(r.is(part).size).toBe(0);
    }
  });

  it('is told of by both of them, and is no place for a finger', () => {
    const { m, a, b } = make();
    expect(m.toys[a]!.pair).toEqual({ says: ['Both!'], then: [['cheer', 0.5]], with: b });
    expect(m.toys[b]!.pair!.with).toBe(a);
    for (const [i, x] of [
      [a, -1],
      [b, 1],
    ] as const)
      for (const q of lumps(m.parts, i, m.toys[i]!.box)) {
        expect(q.min[0]).toBeGreaterThan(x - 0.25);
        expect(q.max[0]).toBeLessThan(x + 0.25);
      }
  });

  it('what is of both moves twice as far for two, and is a finger’s place if it is near', () => {
    for (const near of [false, true]) {
      const m = new RoomMaker();
      const [a, b] = [-2, 2].map((x) =>
        m.toy({ name: `at ${x}`, kind: 'once', secs: 4 }, () => m.part('red', (t) => box(t, x), { glow: 1 })),
      ) as [number, number];
      const part = m.parts.length;
      const up: Motion = { k: 'open', way: [0, 0.5, 0], time: 0.3 };
      m.of(a, () => m.move(up, () => m.of(b, () => m.move(up, () => m.part('blue', box)), near)));
      const r = going(m);
      expect(r.is(part).y).toBe(0);
      r.go.press(a);
      r.run(1);
      expect(r.is(part).y).toBeCloseTo(0.5, 2);
      r.go.press(b);
      r.run(1);
      expect(r.is(part).y).toBeCloseTo(1, 2);
      expect(lumps(m.parts, b, m.toys[b]!.box).some((q) => q.min[0] < 0.2)).toBe(near);
      // (What is made afterwards is nobody's.)
      m.part('green', box);
      expect(m.parts.at(-1)!.toy).toBe(-1);
    }
  });

  it('one way and the other way are no way at all', () => {
    const m = new RoomMaker();
    const [a, b] = [-2, 2].map((x) =>
      m.toy({ name: `at ${x}`, kind: 'once', secs: 6 }, () => m.part('red', (t) => box(t, x), { glow: 1 })),
    ) as [number, number];
    const part = m.parts.length;
    const spin = (rate: number): Motion => ({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate });
    m.of(a, () =>
      m.move(spin(0.1), () => m.of(b, () => m.move(spin(-0.1), () => m.part('blue', (t) => box(t, 1))))),
    );
    const turned = (r: ReturnType<typeof going>) => {
      const out: Mat[] = [];
      moves(m.movers, r.go, { hour: 12, folds: [], h: 3, calm: false }, (i, mat) => (out[i] = mat));
      const q = out[m.parts[part]!.mover]!;
      return Math.atan2(q[2]!, q[0]!);
    };
    const r = going(m);
    r.go.press(a);
    r.run(1);
    const one = turned(r);
    r.run(0.5);
    expect(Math.abs(turned(r) - one)).toBeGreaterThan(0.2);
    r.go.press(b);
    r.run(0.6);
    const two = turned(r);
    r.run(2);
    expect(turned(r)).toBeCloseTo(two, 3);
  });
});

it('in every room that has a pair, the two agree, and there is time to see it', () => {
  const found: string[] = [];
  for (const design of rooms.keys()) {
    const { toys } = open(design).built;
    toys.forEach((t, i) => {
      if (!t.pair) return;
      const other = toys[t.pair.with]!;
      const where = `${design}: ${t.name}`;
      expect(t.pair.with, where).not.toBe(i);
      expect(other.pair!.with, where).toBe(i);
      expect(other.pair!.says, where).toEqual(t.pair.says);
      expect(t.pair.says.length, where).toBeGreaterThan(1);
      for (const line of t.pair.says) expect(line.length, `${where}: ${line}`).toBeLessThanOrEqual(90);
      // Both are things that play by themselves and are over, that feet can set going, and in different places.
      for (const k of [t, other]) expect([k.kind, k.tread], where).toEqual(['once', true]);
      const [a, b] = [t, other].map((k) => soles(k)[0]!);
      const apart = Math.hypot(a!.min[0] - b!.min[0], a!.min[2] - b!.min[2]);
      expect(apart, `${where}: one stands on the other’s mat`).toBeGreaterThan(0.6);
      if (i < t.pair.with) found.push(design);
    });
  }
  expect(found.length).toBeGreaterThanOrEqual(16);
});
