import type { Colour } from '../../kit/colours';
import { box, prismZ, type P2, type Tris, type V3 } from '../../kit/geometry';
import { rod, solid, TURN } from '../../kit/parkToys';
import { Crayon, orb } from '../crayon';
import type { Coloured } from '../train';
import { FLAP } from './bedroom';
import { HALL } from './hall';
import { face } from './walls';

/**
 * What is outside the two doors of the haunted house's inside (docs/plans/theme-park.md, "The haunted house"): the house's
 * own front round the mouth and its side round the cat flap, as they are in the park. So a bed goes through a hole in a wall
 * there, which it can't in the park, where the mouth is only painted on.
 */

/** The floor in there is so much higher than the ground before the mouth, and before the flap (m). */
export const DROP = { mouth: 0.46, flap: 0.36 } as const;

/** A wall for all one sees of it, with a hole in it: seen from where `n` points. `hole`: all the way round, from its middle. */
function round(t: Tris, mid: P2, hole: readonly P2[], to: (u: number, y: number, out: number) => V3, n: V3) {
  hole.forEach((a, i) => {
    const b = hole[(i + 1) % hole.length]!;
    const far = ([u, y]: P2): P2 => {
      const [du, dy] = [u - mid[0], y - mid[1]];
      const k = 9 / Math.hypot(du, dy);
      return [mid[0] + du * k, mid[1] + dy * k];
    };
    const [p, q] = [far(a), far(b)];
    face(t, to(...a, 0), to(...b, 0), to(...q, 0), to(...p, 0), n);
  });
}

/** What there is of the park and the town out there, for the moment one sees it through a door: a hedge, trees, a few roofs. */
function yonder(c: Crayon): void {
  c.part('leaf', (t) => box(t, -16, 16, 0, 1.05, -5.6, -5.2, ['y-', 'z-']));
  const homes: readonly (readonly [number, number, number, Colour, Colour])[] = [
    [-10.4, 2.7, 3.1, 'vanilla', 'poppy'],
    [-7.3, 2.3, 4.0, 'rose', 'navy'],
    [-4.6, 2.6, 2.9, 'sky', 'terracotta'],
    [4.3, 2.8, 3.6, 'coral', 'navy'],
    [7.4, 2.4, 2.8, 'cream', 'poppy'],
    [10.2, 2.7, 4.1, 'mint', 'terracotta'],
  ];
  for (const [x, w, h, wall, roof] of homes) {
    const [a, b] = [x - w / 2, x + w / 2];
    c.part(wall, (t) => box(t, a, b, 0, h, -6.4, -6, ['y-', 'y+', 'z-']));
    c.part(roof, (t) => prismZ(t, [[a - 0.12, h], [b + 0.12, h], [x, h + 1.1]], -6.42, -5.9)); // prettier-ignore
    c.part('navy', (t) => {
      for (const u of [-0.26, 0.26]) for (const y of [1.35, 2.25]) box(t, x + w * u - 0.22, x + w * u + 0.22, y, y + 0.5, -6, -5.97, ['z-']); // prettier-ignore
    });
  }
  for (const [x, z, r] of [
    [-3.1, -4.9, 0.85],
    [2.6, -5, 1],
    [5.9, -4.6, 0.75],
    [-8.6, -4.7, 0.95],
  ] as const) {
    // prettier-ignore
    c.part('walnut', (t) => rod(t, [x, 0, z], [x, 1.3, z], 0.12, 7));
    c.part('meadow', (t) => orb(t, [x, 1.3 + r * 0.7, z], r, r * 1.1, 10));
  }
}

/** The front of the house, about its mouth: purple, with two teeth, a red tongue for a carpet, and the step it stands on. */
export function frontShape(): Coloured {
  const c = new Crayon();
  const z0 = HALL.z0;
  c.put([-6, -DROP.mouth, z0], {}, yonder);
  const to = (u: number, y: number, out: number): V3 => [-6 + u, y, z0 - out];
  // (Its grin, as it is in the park.)
  const grin = (x: number, y: number): P2[] => [[-x, -0.16], [x, -0.16], [x * 1.12, y * 0.62], [x * 0.86, y * 0.94], [0, y * 0.86], [-x * 0.86, y * 0.94], [-x * 1.12, y * 0.62]]; // prettier-ignore
  const low = (all: P2[]): P2[] => all.map(([u, y], i) => (i < 2 ? [u, y] : [u, y - 0.51]));
  const [lips, hole] = [low(grin(1.75, 3.15)), low(grin(1.5, 2.86))];
  c.part('plum', (t) => round(t, [0, 1.2], lips, (u, y, o) => to(u, y, o + 0.01), [0, 0, -1]));
  c.part('snow', (t) => {
    lips.forEach((a, i) => {
      const j = (i + 1) % lips.length;
      const [b, p, q] = [lips[j]!, hole[i]!, hole[j]!];
      face(t, to(...a, 0.08), to(...b, 0.08), to(...q, 0.08), to(...p, 0.08), [0, 0, -1]);
      // Round the edge of it, towards the hole, as deep as the wall is thick.
      const mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 1.2] as const;
      face(t, to(...p, 0.08), to(...q, 0.08), to(...q, -0.12), to(...p, -0.12), [-mid[0], -mid[1], 0]);
      face(t, to(...a, 0.08), to(...b, 0.08), to(...b, -0.12), to(...a, -0.12), [mid[0], mid[1], 0]);
    });
    for (const [x, k, lean] of [
      [-0.62, 0.85, 0.06],
      [0.48, 0.62, -0.09],
    ] as const) {
      const tooth = (out: number): V3[] => [to(x - 0.3, 2.11, out), to(x - 0.26 + lean, 2.11 - k, out), to(x + 0.26 + lean, 2.11 - k, out), to(x + 0.3, 2.11, out)]; // prettier-ignore
      solid(t, [tooth(0.2), tooth(0.06)], [0, 0, -1], [0, 0, 1]);
    }
    box(t, -11, -1, -DROP.mouth, -0.11, z0 - 0.5, z0, ['y-', 'z+']);
  });
  c.part('poppy', (t) => {
    const way: readonly (readonly [number, number, number])[] = [[0.12, 0.01, 0.85], [-0.8, -0.03, 0.92], [-2, -0.39, 1], [-3, -0.39, 0.62]]; // prettier-ignore
    way.slice(1).forEach(([z, y, w], i) => {
      const [z1, y1, w1] = way[i]!;
      face(t, [-6 - w, y, z0 + z], [-6 + w, y, z0 + z], [-6 + w1, y1, z0 + z1], [-6 - w1, y1, z0 + z1], [0, 1, 0]); // prettier-ignore
    });
  });
  return c.done();
}

/** Its side, about the cat flap (whose frame is there already, seen from both sides). */
export function sideShape(): Coloured {
  const c = new Crayon();
  const { x, z, wide, high } = FLAP;
  c.put([x, -DROP.flap, z], { y: TURN / 4 }, yonder);
  const to = (u: number, y: number, out: number): V3 => [x - out, y, z + u];
  const w = wide / 2 + 0.1;
  c.part('plum', (t) => round(t, [0, high / 2], [[-w, -0.1], [w, -0.1], [w, high + 0.1], [-w, high + 0.1]], to, [-1, 0, 0])); // prettier-ignore
  c.part('snow', (t) => box(t, x - 1.1, x, -DROP.flap, -0.02, z - 5, z + 5, ['y-', 'x+']));
  return c.done();
}
