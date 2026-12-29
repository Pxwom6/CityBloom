import { expect, it } from 'vitest';
import { insidePlan } from '../../src/inside/plan';
import type { Built } from '../../src/inside/recipe';
import { SHADE, shadeBox, shadeOf } from '../../src/inside/shade';
import { open, rooms } from './house';

/** As it was worked out before, square by square: every thing in the room asked about every square of the floor. */
function plainly(room: Built, but: number): Float32Array {
  const N = SHADE;
  const [W, D] = shadeBox(room);
  let a = new Float32Array(N * N);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const [x, z] = [((i + 0.5) / N - 0.5) * W, ((j + 0.5) / N - 0.5) * D];
      let v = insidePlan(room.walls, x, z) ? 0 : 0.7;
      for (const s of room.solids) {
        if (s.y0 > 0.9 || s.of === but) continue;
        const [dx, dz] = [x - s.x, z - s.z];
        const q = 'r' in s ? 0 : (s.deg * Math.PI) / 180;
        const [c, n] = [Math.cos(q), Math.sin(q)];
        const within =
          'r' in s
            ? dx * dx + dz * dz < s.r * s.r
            : Math.abs(dx * c - dz * n) < s.w / 2 && Math.abs(dx * n + dz * c) < s.d / 2;
        if (within) v = Math.max(v, s.y0 > 0.3 ? 0.45 : 0.85);
      }
      a[j * N + i] = v;
    }
  for (let pass = 0; pass < 4; pass++) {
    const b = new Float32Array(N * N);
    const in_ = (v: number) => Math.min(N - 1, Math.max(0, v));
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        let s = 0;
        for (let k = -3; k <= 3; k++) s += pass % 2 ? a[in_(j + k) * N + i]! : a[j * N + in_(i + k)]!;
        b[j * N + i] = s / 7;
      }
    a = b;
  }
  return a;
}

it('the shadows on the floor of every room are the same as when every thing was asked about every square', () => {
  const some = [...rooms.keys()].filter((_, i) => i % 7 === 0);
  expect(some.length).toBeGreaterThan(20);
  for (const design of some) {
    const { built } = open(design);
    for (const but of [-1, 2]) expect(shadeOf(built, but), design).toEqual(plainly(built, but));
  }
}, 60_000);
