import { moves, type Goings, type Mat, type Moment } from './motion';
import type { Part } from './maker';
import type { Built } from './recipe';

/**
 * Where a room's toys are about to be: what is in use is watched through the seconds to come, without drawing it, so
 * that whatever is said about it can keep out of its way (`bubble.ts`).
 */

/** So many triangles go in a box together: few enough that a rope's boxes lie along the rope. */
const TOGETHER = 10;
/** So often is it looked at (s): twice as often at first, while what was thrown is in the air and gets past in between. */
const EVERY = 0.2;
const AT_FIRST = { secs: 1, every: 0.1 };
/** What has moved less than this (m) since it was last looked at is where it was. */
const SAME = 0.02;

const same = (a: Mat, b: Mat | undefined): boolean => !!b && a.every((v, i) => Math.abs(v - b[i]!) < SAME);
/** Grown to nothing: it isn't there. */
const gone = (m: Mat): boolean => m.slice(0, 9).every((v) => Math.abs(v) < 0.02);

/** The corners (three numbers each, eight to a box) of some of a room's parts, from now on for so many seconds (0: now). */
export function stir(
  room: Pick<Built, 'parts' | 'movers'>,
  /** Their state now: it is taken into the future, so it is a twin of the real one. */
  go: Goings,
  now: Moment,
  which: (p: Part) => boolean,
  secs: number,
): Float32Array {
  const boxes: { mover: number; min: number[]; max: number[] }[] = [];
  for (const p of room.parts) {
    if (!which(p)) continue;
    const { t, mover } = p;
    for (let i = 0; i < t.length; i += TOGETHER * 9) {
      const min = [Infinity, Infinity, Infinity];
      const max = [-Infinity, -Infinity, -Infinity];
      for (let k = i; k < Math.min(t.length, i + TOGETHER * 9); k++) {
        min[k % 3] = Math.min(min[k % 3]!, t[k]!);
        max[k % 3] = Math.max(max[k % 3]!, t[k]!);
      }
      boxes.push({ mover, min, max });
    }
  }
  const used = new Set(boxes.map((b) => b.mover));
  const last: Mat[] = [];
  const out: number[] = [];
  for (let time = 0, on = 0; time <= secs; time += on) {
    if (time) go.step(on);
    on = time < AT_FIRST.secs - 0.001 ? AT_FIRST.every : EVERY;
    const at: Mat[] = [];
    moves(room.movers, go, now, (i, m) => {
      if (used.has(i) && !gone(m) && !same(m, last[i])) at[i] = last[i] = m;
    });
    for (const { mover, min, max } of boxes) {
      const m = at[mover];
      if (!m) continue;
      for (let c = 0; c < 8; c++) {
        const [x, y, z] = [c & 1 ? max[0]! : min[0]!, c & 2 ? max[1]! : min[1]!, c & 4 ? max[2]! : min[2]!];
        out.push(
          m[0]! * x + m[3]! * y + m[6]! * z + m[9]!,
          m[1]! * x + m[4]! * y + m[7]! * z + m[10]!,
          m[2]! * x + m[5]! * y + m[8]! * z + m[11]!,
        );
      }
    }
  }
  return Float32Array.from(out);
}
