import { describe, expect, it } from 'vitest';
import { APART, makeRoom, type Shape } from '../src/street/mates/apart';

const car = (id: number, x: number, z: number, heading = 0): Shape => ({
  ...{ id, x, z, heading, half: 2.1, wide: 0.95, drives: true },
});
const person = (id: number, x: number, z: number): Shape => ({
  ...{ id, x, z, heading: 0, half: 0.4, wide: 0.4, drives: false },
});
/** Both pages for `s` seconds at 60 frames, each moving its own player and seeing the other. */
function together(a: Shape, b: Shape, s: number, v = 0): void {
  for (let k = 0; k < s * 60; k++) {
    const [p, q] = [makeRoom(a, [{ ...b }], 1 / 60), makeRoom(b, [{ ...a }], 1 / 60)];
    for (const [me, go] of [
      [a, p],
      [b, q],
    ] as const) {
      me.x += (go?.x ?? 0) + (Math.cos(me.heading) * v) / 60;
      me.z += (go?.z ?? 0) + (Math.sin(me.heading) * v) / 60;
    }
  }
}

describe('two friends in one place', () => {
  it('come apart within a second or two, side by side, even from exactly the same spot', () => {
    for (const [a, b] of [
      [car(1, 0, 0), car(2, 0, 0)],
      [car(1, 0, 0), car(2, 0.5, 0.3)],
      [car(1, 0, 0), car(2, 0, 0, Math.PI)],
      [person(1, 0, 0), person(2, 0, 0)],
    ] as const) {
      together(a, b, 2.5);
      expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan((a.wide + b.wide) * 0.95);
    }
  });

  it('on foot, though each sees the other as they were a moment ago: they stop where they came in', () => {
    // Side by side through a door, at the same moment or nearly, whichever way it faces.
    for (const late of [6, 10, 16])
      for (const after of [0, 1, 3, 8])
        for (const way of [0, 1, 2.5, Math.PI, 4]) {
          const all = [person(1, 0, 0), person(2, 0, 0)];
          const were = all.map((p) => [{ ...p }]);
          let [last, far] = [0, 0];
          for (let k = 0; k < 600; k++) {
            all.forEach((me, i) => {
              const them = were[1 - i]!;
              const go = makeRoom(me, [them[Math.max(0, them.length - late)]!], 1 / 60);
              // (They walk in for half a second first.)
              const on = k >= i * after && k < 30 + i * after ? 1.6 / 60 : 0;
              me.x += (go?.x ?? 0) + Math.cos(way) * on;
              me.z += (go?.z ?? 0) + Math.sin(way) * on;
              if (go && Math.hypot(go.x, go.z) > 1e-4) last = k;
            });
            all.forEach((p, i) => were[i]!.push({ ...p }));
          }
          for (const p of all)
            far = Math.max(far, Math.hypot(p.x - Math.cos(way) * 0.8, p.z - Math.sin(way) * 0.8));
          const what = `${late} frames late, ${after} after, ${way}`;
          expect(last / 60, `${what}: still going after so many seconds`).toBeLessThan(2.5);
          expect(far, `${what}: so far from where they walked to`).toBeLessThan(1);
          expect(Math.hypot(all[0]!.x - all[1]!.x, all[0]!.z - all[1]!.z), what).toBeGreaterThan(0.7);
        }
  });

  it('are moved over sideways only, so that nobody is held up or pushed along', () => {
    const me = car(1, 0, 0, 0.7);
    for (const [x, z] of [
      [0.4, 0.2],
      [-1.5, 0.3],
      [1.8, 1],
    ] as const) {
      const go = makeRoom(me, [car(2, x, z, 0.7)], 1 / 60);
      if (!go) continue;
      expect(Math.abs(go.x * Math.cos(0.7) + go.z * Math.sin(0.7))).toBeLessThan(1e-9);
      expect(Math.hypot(go.x, go.z)).toBeLessThanOrEqual(APART.car / 60 + 1e-9);
    }
  });

  it('a crowd moves nobody faster than one friend does', () => {
    const go = makeRoom(
      car(1, 0, 0),
      [2, 3, 4, 5, 6, 7, 8].map((id) => car(id, 0, -0.3)),
      1 / 60,
    )!;
    expect(Math.hypot(go.x, go.z)).toBeCloseTo(APART.car / 60, 6);
  });

  it('nobody is moved by somebody a step away, and no car by a person', () => {
    expect(makeRoom(person(1, 0, 0), [person(2, 1, 0)], 1 / 60)).toBeNull();
    expect(makeRoom(car(1, 0, 0), [car(2, 5, 0), car(3, 0, 2.5)], 1 / 60)).toBeNull();
    expect(makeRoom(car(1, 0, 0), [person(2, 0.5, 0.2)], 1 / 60)).toBeNull();
    expect(makeRoom(person(1, 0, 0), [car(2, 0.5, 0.2)], 1 / 60)).not.toBeNull();
  });
});
