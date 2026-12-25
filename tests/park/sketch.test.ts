import { describe, expect, it } from 'vitest';
import {
  fromLine,
  offer,
  ownOf,
  pulled,
  runAt,
  settled,
  siteOfOwn,
  type Drawn,
} from '../../src/client/parkSketch';
import { READY_COASTERS } from '../../src/data/park';
import { passageOf } from '../../src/sim/park/plan';
import { readRing, TRICKS, type Mood, type P2 } from '../../src/sim/park/ring';
import { drawn } from './parkSection';

/** A coaster being drawn (src/client/parkSketch.ts): the sums between a finger and the city's order. */

const MOODS: Mood[] = ['gentle', 'classic', 'wild'];
const moved = (l: P2[], u: number, v: number): P2[] => l.map(([x, z]) => [x + u, z + v]);
const ok = (d: ReturnType<typeof fromLine>): Drawn => {
  if ('say' in d) throw new Error(d.say);
  return d;
};

describe('a line drawn in the park', () => {
  it('is a coaster where it was drawn, on the park’s grid, as a stranger’s page would read it', () => {
    for (const shape of ['oval', 'eight', 'bean'] as const)
      for (const mood of MOODS)
        for (const k of [0.35, 0.6, 1]) {
          const line = moved(drawn(shape, k), 13, 90);
          const { own, at } = ok(fromLine(line, mood));
          const what = `${shape} ${mood} ${k}`;
          expect(own.coaster.say, what).toBeNull();
          expect([at.u % 4, at.v % 4], what).toEqual([0, 0]);
          expect(readRing(own.ring), what).toEqual(own.ring);
          // Its middle is where the line's is, or near it: it cuts the corners of the line, and what grew went round them.
          const [us, vs] = [line.map((p) => p[0]), line.map((p) => p[1])];
          const mid = [us, vs].map((l) => (Math.min(...l) + Math.max(...l)) / 2);
          expect(Math.hypot(at.u - mid[0]!, at.v - mid[1]!), what).toBeLessThan(12);
          const { w, d } = siteOfOwn(own);
          expect(Math.max(w, d), what).toBeLessThan(220);
          expect([own.look, own.line], what).toEqual([{ gentle: 'caterpillar', classic: 'dipper', wild: 'noodle' }[mood], line]); // prettier-ignore
        }
  });

  it('says what is wrong with a dab', () => {
    const d = fromLine(moved(drawn('oval', 0.05), 0, 60), 'classic');
    expect('say' in d && d.say.length).toBeGreaterThan(10);
    expect(fromLine([[0, 0]], 'wild')).toHaveProperty('say');
  });

  it('keeps its name and the colours somebody chose when its mood changes', () => {
    const first = ok(fromLine(moved(drawn('bean'), 0, 80), 'classic'));
    const own = { ...first.own, called: [3, 4] as [number, number] };
    expect(ok(fromLine(own.line!, 'wild', own)).own).toMatchObject({ called: [3, 4], look: 'noodle' });
    expect(ok(fromLine(own.line!, 'wild', { ...own, look: 'caterpillar' })).own.look).toBe('caterpillar');
  });
});

describe('a coaster pulled about', () => {
  it('goes along with the corner a finger has, and is put about its own middle again', () => {
    const d = ok(fromLine(moved(drawn('oval'), 0, 90), 'classic'));
    const c = d.own.ring.corners[2]!;
    const own = pulled(d.own, 2, c.x + 12, c.z + 20);
    expect(own.ring.corners[2]).toMatchObject({ x: c.x + 12, z: c.z + 20 });
    expect(own.line).toBeNull();
    const after = settled(own, d.at);
    const [a, b] = [new Set<number>(), new Set<number>()];
    // The very squares it goes over stay where they are.
    for (const [q, into] of [
      [{ own, at: d.at }, a],
      [after, b],
    ] as const)
      for (const k of passageOf({ ...q.at, turn: 0, ring: q.own.ring }).keys()) into.add(k);
    const both = [...a].filter((k) => b.has(k)).length;
    expect(both / Math.max(a.size, b.size)).toBeGreaterThan(0.97);
  });

  it('knows which stretch a tap is on, and offers what goes there: nothing it offers is refused', () => {
    for (const r of READY_COASTERS) {
      const own = ownOf(readRing(r.ring)!, r.id, r.called);
      const n = own.ring.corners.length;
      const seen = new Set<number>();
      for (let i = 0; i < own.coaster.track.n; i++) seen.add(runAt(own.coaster, i, n));
      expect([...seen].every((k) => k >= 0 && k < n)).toBe(true);
      expect(seen.size).toBeGreaterThan(n - 2);
    }
    const { own } = ok(fromLine(moved(drawn('oval'), 0, 90), 'classic'));
    let some = 0;
    for (let run = 0; run < own.ring.corners.length; run++)
      for (const t of TRICKS) {
        const o = offer(own, run, t);
        if (o.own) {
          some++;
          expect(o.own.coaster.say).toBeNull();
          expect(o.more).toBeCloseTo(o.own.coaster.thrill.score - own.coaster.thrill.score, 9);
        } else expect(o.say.length).toBeGreaterThan(5);
      }
    expect(some).toBeGreaterThan(4);
  });
});
