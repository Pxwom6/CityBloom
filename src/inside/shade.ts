import { insidePlan } from './plan';
import type { Built } from './recipe';

/** The room's floor and a little beyond, in so many squares each way. */
export const SHADE = 96;
export const shadeBox = (room: Built): [number, number] => [room.w + 0.6, room.d + 0.6];

/**
 * Where furniture and walls keep the light off the floor: their footprints, blurred (0 light, 1 dark). `but`: a piece that
 * is off the floor. (Each thing is asked only about the squares it may lie on: this is done anew whenever something is
 * bought or picked up.)
 */
export function shadeOf(room: Built, but = -1): Float32Array {
  const N = SHADE;
  const [W, D] = shadeBox(room);
  const at = (i: number, size: number) => ((i + 0.5) / N - 0.5) * size;
  const first = (v: number, size: number) => Math.max(0, Math.floor((v / size + 0.5) * N) - 1);
  const last = (v: number, size: number) => Math.min(N - 1, Math.ceil((v / size + 0.5) * N) + 1);
  let a = new Float32Array(N * N);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) if (!insidePlan(room.walls, at(i, W), at(j, D))) a[j * N + i] = 0.7;
  for (const s of room.solids) {
    if (s.y0 > 0.9 || s.of === but) continue;
    const dark = Math.fround(s.y0 > 0.3 ? 0.45 : 0.85);
    const r = 'r' in s ? s.r : Math.hypot(s.w, s.d) / 2;
    const q = 'r' in s ? 0 : (s.deg * Math.PI) / 180;
    const [c, n] = [Math.cos(q), Math.sin(q)];
    const [i0, i1, j1] = [first(s.x - r, W), last(s.x + r, W), last(s.z + r, D)];
    for (let j = first(s.z - r, D); j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const k = j * N + i;
        if (a[k]! >= dark) continue;
        const [dx, dz] = [at(i, W) - s.x, at(j, D) - s.z];
        const within =
          'r' in s
            ? dx * dx + dz * dz < r * r
            : Math.abs(dx * c - dz * n) < s.w / 2 && Math.abs(dx * n + dz * c) < s.d / 2;
        if (within) a[k] = dark;
      }
  }
  // Blurred, along and across, twice.
  for (const [along, across] of [
    [1, N],
    [N, 1],
    [1, N],
    [N, 1],
  ] as const) {
    const b = new Float32Array(N * N);
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        let s = 0;
        for (let k = -BLUR; k <= BLUR; k++) s += a[j * across + Math.min(N - 1, Math.max(0, i + k)) * along]!;
        b[j * across + i * along] = s / (2 * BLUR + 1);
      }
    a = b;
  }
  return a;
}
const BLUR = 3;
