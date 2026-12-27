import { TRI_FAR, TRI_NEAR, TRI_SKY } from '../../baked';
import { cos, sin } from '../../maths';
import { pipe } from '../drawing';
import { lathe, type P2, type Tris, type V3 } from '../geometry';
import { count, pick, piece, size, yes, type Maker } from '../piece';

/**
 * Bones, once somebody has dug them up (docs/plans/the-dig.md): ribs to walk through, and a tail to have lie about the lawn,
 * with a bow on the end of it. Each is a row of closed solids.
 */

const BONES = ['trim', 'wall', 'wall_alt', 'sign', 'accent', 'awning', 'metal', 'wood'] as const;
const near = (m: Maker, make: () => void): void => (m.levels ? m.only(TRI_NEAR | TRI_FAR, make) : make());
const afar = (m: Maker, make: () => void): void => m.only(TRI_SKY, make, true);

/** An egg, turned about the upright axis (radians). */
function egg(t: Tris, at: V3, r: V3, n: number, k: number, yaw = 0): void {
  const one: Tris = [];
  lathe(one, Array.from({ length: k + 1 }, (_, i): P2 => {
    const a = (i * Math.PI) / k;
    return [i % k ? sin(a) : 0, -cos(a)];
  }), n); // prettier-ignore
  const [c, s] = [cos(yaw), sin(yaw)];
  for (let i = 0; i < one.length; i += 3) {
    const [x, y, z] = [one[i]! * r[0], one[i + 1]! * r[1], one[i + 2]! * r[2]];
    t.push(at[0] + x * c + z * s, at[1] + y, at[2] - x * s + z * c);
  }
}

/** A row of ribs one behind the other over a path, the backbone along the top. */
export const digRibs = piece({
  id: 'dig_ribs',
  name: 'Ribs over a path',
  shelf: 'garden',
  sits: 'ground',
  params: {
    w: size('Width', 5, 2, 16),
    h: size('Height', 4.5, 2, 16),
    n: count('Pairs of ribs', 4, 1, 10),
    apart: size('Apart', 1.75, 0.75, 5),
    skin: pick('Colour', BONES, 'trim'),
  },
  build(o, m) {
    const { w, h, n, apart } = o;
    const r = Math.min(0.5, 0.07 * Math.min(w, h) + 0.05);
    const long = (n - 1) * apart;
    const z = (k: number) => -long / 2 + k * apart;
    // (The middle ones are the widest, as in anybody.)
    const wide = (k: number) => (w / 2) * (n < 3 ? 1 : 0.86 + 0.14 * sin((Math.PI * (k + 0.5)) / n));
    const ribs = (t: Tris, sides: number, far: boolean) => {
      for (let k = 0; k < n; k++)
        for (const s of [-1, 1]) {
          const u = wide(k) * s;
          const way: P2[] = far
            ? [[0, h - r], [u * 0.95, h * 0.62], [u * 0.8, 0]]
            : [[0, h - r], [u * 0.55, h - r * 1.6], [u * 0.93, h * 0.72], [u, h * 0.42], [u * 0.8, 0]]; // prettier-ignore
          pipe(t, way, far ? [r, r, r * 0.7] : [r * 0.9, r, r, r * 0.9, r * 0.6], sides, z(k));
        }
    };
    near(m, () => {
      m.part('rib', o.skin, (t) => ribs(t, 6, false));
      m.part('spine', o.skin, (t) => {
        const many = Math.max(2, Math.round((long + apart) / (r * 2.6)));
        for (let k = 0; k < many; k++) {
          const at = -(long + apart) / 2 + ((k + 0.5) / many) * (long + apart);
          egg(t, [0, h, at], [r * 1.5, r * 1.3, r * 1.15], 7, 4);
          egg(t, [0, h + r * 1.5, at], [r * 0.4, r * 1.2, r * 0.6], 5, 4);
        }
      });
    });
    afar(m, () => m.part('rib', o.skin, (t) => ribs(t, 3, true)));
  },
});

/** A tail, from where it comes out of something, round toward the road, down to its thin end on the grass. */
export const digTail = piece({
  id: 'dig_tail',
  name: 'Dinosaur’s tail',
  shelf: 'garden',
  sits: 'ground',
  params: {
    r: size('Goes round so wide', 8, 2, 20),
    turn: count('How far round, eighths', 4, 1, 7),
    thick: size('Thickness', 1.25, 0.25, 3),
    high: size('Height where it begins', 3, 0.5, 10),
    bow: yes('Bow on the end', true),
    skin: pick('Colour', BONES, 'trim'),
    ribbon: pick('Bow’s colour', BONES, 'awning'),
  },
  build(o, m) {
    const all = (o.turn / 4) * Math.PI;
    /** A share of its length along: where, which way it goes, and how thick it is there. */
    const at = (u: number): { p: V3; yaw: number; r: number } => {
      const a = u * all;
      const r = o.thick * (1 - 0.82 * u);
      const drop = (1 - u) * (1 - u);
      return { p: [sin(a) * o.r, r + (o.high - r) * drop, -(1 - cos(a)) * o.r], yaw: a, r };
    };
    const row = (t: Tris, sides: number, down: number, more: number, fins: boolean) => {
      let u = 0;
      for (let k = 0; k < 60 && u < 1; k++) {
        const { p, yaw, r } = at(u);
        egg(t, p, [r * 0.9 * more, r, r], sides, down, yaw);
        if (fins && r > 0.25)
          egg(t, [p[0], p[1] + r * 1.05, p[2]], [r * 0.45, r * 0.55, r * 0.22], 5, 3, yaw);
        u += (r * 1.45 * more) / (o.r * all);
      }
    };
    near(m, () => {
      m.part('tail', o.skin, (t) => row(t, 7, 4, 1, true));
      if (!o.bow) return;
      const { p, yaw, r } = at(1);
      const b = Math.max(0.35, r * 1.9);
      m.stay(() =>
        m.part('bow', o.ribbon, (t) => {
          egg(t, [p[0], p[1] + r * 0.6, p[2]], [b * 0.4, b * 0.4, b * 0.4], 6, 4);
          for (const s of [-1, 1])
            egg(t, [p[0] + sin(yaw) * s * b, p[1] + r * 0.6 + b * 0.35, p[2] + cos(yaw) * s * b], [b * 0.3, b * 0.6, b * 0.85], 7, 4, yaw); // prettier-ignore
        }),
      );
    });
    afar(m, () => m.part('tail', o.skin, (t) => row(t, 5, 3, 1.8, false)));
  },
});
