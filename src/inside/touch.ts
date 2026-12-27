import { moves, type Goings, type Moment } from './motion';
import type { Built } from './recipe';

/** Somebody in the room, as a finger finds them: a post, `r` round and `h` high, on the floor at `at`. */
export interface Post {
  at: readonly [number, number, number];
  r: number;
  h: number;
}

/**
 * What a line of sight meets first in a room as it is at this moment: a toy, somebody, or neither (null: a wall, the
 * floor, something that only stands there). Glass is looked through.
 */
export const touched = (...line: Parameters<typeof met>): { toy: number } | { who: number } | null =>
  met(...line).what;

/** The same, and how far along the line that is (in lengths of `way`; whatever it is). */
export function met(
  room: Pick<Built, 'parts' | 'movers'>,
  go: Goings,
  now: Moment,
  from: readonly [number, number, number],
  way: readonly [number, number, number],
  people: readonly Post[] = [],
): { what: { toy: number } | { who: number } | null; far: number } {
  const [ox, oy, oz] = from;
  const [dx, dy, dz] = way;
  let far = Infinity;
  let what: { toy: number } | { who: number } | null = null;
  const at: (readonly number[])[] = [];
  moves(room.movers, go, now, (i, m) => (at[i] = [...m]));
  for (const p of room.parts) {
    if (p.clear) continue;
    const m = at[p.mover]!;
    const t = p.t;
    for (let i = 0; i < t.length; i += 9) {
      const [x, y, z] = [t[i]!, t[i + 1]!, t[i + 2]!];
      const [ux, uy, uz] = [t[i + 3]! - x, t[i + 4]! - y, t[i + 5]! - z];
      const [wx, wy, wz] = [t[i + 6]! - x, t[i + 7]! - y, t[i + 8]! - z];
      // Its two sides and its corner, where they are now (Möller and Trumbore's way).
      const ax = m[0]! * ux + m[3]! * uy + m[6]! * uz;
      const ay = m[1]! * ux + m[4]! * uy + m[7]! * uz;
      const az = m[2]! * ux + m[5]! * uy + m[8]! * uz;
      const bx = m[0]! * wx + m[3]! * wy + m[6]! * wz;
      const by = m[1]! * wx + m[4]! * wy + m[7]! * wz;
      const bz = m[2]! * wx + m[5]! * wy + m[8]! * wz;
      const [px, py, pz] = [dy * bz - dz * by, dz * bx - dx * bz, dx * by - dy * bx];
      const det = ax * px + ay * py + az * pz;
      // (Only what faces us: the back of a shape isn't drawn.)
      if (det < 1e-9) continue;
      const sx = ox - (m[0]! * x + m[3]! * y + m[6]! * z + m[9]!);
      const sy = oy - (m[1]! * x + m[4]! * y + m[7]! * z + m[10]!);
      const sz = oz - (m[2]! * x + m[5]! * y + m[8]! * z + m[11]!);
      const u = sx * px + sy * py + sz * pz;
      if (u < 0 || u > det) continue;
      const [qx, qy, qz] = [sy * az - sz * ay, sz * ax - sx * az, sx * ay - sy * ax];
      const w = dx * qx + dy * qy + dz * qz;
      if (w < 0 || u + w > det) continue;
      const d = (bx * qx + by * qy + bz * qz) / det;
      if (d > 0.05 && d < far) [far, what] = [d, p.toy < 0 ? null : { toy: p.toy }];
    }
  }
  people.forEach(({ at: [x, y, z], r, h }, who) => {
    const a = dx * dx + dz * dz;
    const b = (ox - x) * dx + (oz - z) * dz;
    const c = (ox - x) * (ox - x) + (oz - z) * (oz - z) - r * r;
    const q = b * b - a * c;
    if (a < 1e-9 || q < 0) return;
    // (From above, a line may come in at the crown of the head.)
    for (const d of [(-b - Math.sqrt(q)) / a, dy < 0 ? (y + h - oy) / dy : -1]) {
      const up = oy + dy * d - y;
      const [ex, ez] = [ox + dx * d - x, oz + dz * d - z];
      if (d > 0.05 && d < far && up >= -1e-6 && up <= h + 1e-6 && ex * ex + ez * ez <= r * r + 1e-6)
        [far, what] = [d, { who }];
    }
  });
  return { what, far };
}
