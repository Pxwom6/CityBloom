import type { RoomMaker } from '../../../../inside/maker';
import {
  board,
  cos,
  drum,
  facing,
  heart,
  round,
  sin,
  v,
  type P2,
  type Tris,
  type V3,
} from '../../../../inside/shapes';

/**
 * What rooms with something for two share: a mat to stand on, that is seen to be one. What the two come to together is
 * `RoomMaker.pair`. (A pad wants 0.9 m of clear floor round it, and to be seen past whoever stands on the other.)
 */

const flat = { crease: 0, casts: false, gloss: 0.3 } as const;

/** A flat outline on the floor. */
export const laid = (t: Tris, q: readonly P2[], y: number): void =>
  facing(
    t,
    q.map(([a, b]) => [a, y, b] as V3),
    [0, 1, 0],
  );

const sole = (x: number, z: number, deg: number, k: number): P2[] => {
  const [c, s] = [cos((deg * Math.PI) / 180), sin((deg * Math.PI) / 180)];
  const q: P2[] = [
    [-0.04, -0.1],
    [0.03, -0.115],
    [0.055, -0.05],
    [0.04, 0.03],
    [0.045, 0.09],
    [0, 0.115],
    [-0.045, 0.09],
    [-0.04, 0.02],
  ];
  return q.map(([a, b]) => [x + (a * c - b * s) * k, z + (a * s + b * c) * k] as P2);
};

/**
 * A round mat for one of two, made inside its toy: only the mat is what is stepped on, and it glows while its toy is
 * on. `mark`: two soles, or a heart. It is for the player, so nobody of the
 * house is told to stand there. The soles point to `face` (0: the street, 180: into the room).
 */
export function mat(
  m: RoomMaker,
  x: number,
  z: number,
  c: string,
  o: { r?: number; ring?: string; mark?: 'soles' | 'heart'; face?: number } = {},
): void {
  const r = o.r ?? 0.36;
  m.part(c, (t) => drum(t, x, z, 0.002, 0.022, r, 26, 0.008), { ...flat, pad: true, glow: 0.45 });
  m.part(
    o.ring ?? 'snow',
    (t) => {
      const [a, b] = [r * 0.8, r * 0.9];
      for (let i = 0; i < 26; i++) {
        const at = (j: number, q: number) =>
          v(x + cos((j / 26) * 6.28318) * q, 0.0245, z + sin((j / 26) * 6.28318) * q);
        facing(t, [at(i, a), at(i + 1, a), at(i + 1, b), at(i, b)], [0, 1, 0]);
      }
      if (o.mark === 'heart')
        laid(
          t,
          heart(r * 0.8).map(([a, b]) => [x + a, z + b] as P2),
          0.0245,
        );
      else
        for (const s of [-1, 1]) laid(t, sole(x + s * 0.09, z, (o.face ?? 180) + 180 + s * 8, 1.15), 0.0245);
    },
    flat,
  );
}

/** A flat picture on something that stands up, seen from the street. */
export const sign = (t: Tris, q: readonly P2[], z: number): void => board(t, q, z, 0.012);
export const spot = (t: Tris, x: number, y: number, z: number, r: number, n = 12): void =>
  board(t, round(n, r, x, y), z, 0.01);
