import { cos, sin } from '../maths';
import { Crayon, orb, set } from './crayon';
import { box, lathe, type P2, type Tris, type V3 } from '../kit/geometry';
import type { Colour } from '../kit/colours';
import { hoop, star } from '../kit/rounded';
import type { Coloured } from './train';

/**
 * A dodgem as somebody drives one (docs/plans/theme-park.md, "The dodgems"): a fat ring of rubber to bump with, a tub to sit
 * in, a face in front, and a pole up to the wires. It looks along +x and stands on the floor of its own metres. Pure.
 */

/**
 * Where whoever drives it has their hips, where its wheel is and how far it leans back (radians), and its pole: behind their
 * right shoulder (in the middle it would stand before the hats of everybody one sees from behind).
 */
export const CAR = {
  seat: { x: -0.2, y: 0.6 },
  wheel: { x: 0.24, y: 1.02, r: 0.2, lean: 0.9 },
  pole: { x: -0.8, y: 3.92, z: 0.52 },
} as const;
/** A little longer than wide. */
const LONG: [number, number, number] = [1.1, 1, 0.92];

/** Half a ball, flat below: its top is all there is to see of it. */
const mound = (t: Tris, r: number, tall: number, n: number) =>
  lathe(t, [[r, -tall * 0.12], [r * 0.92, tall * 0.42], [r * 0.6, tall * 0.8], [0, tall]], n); // prettier-ignore

/** `skin`: a colour to know it by; `side` goes round it. (There are nine of them, so no more corners than one can see.) */
export function carShape(skin: Colour, side: Colour = 'snow'): Coloured {
  const c = new Crayon();
  const long = (line: readonly P2[], n: number) => (t: Tris) =>
    set(t, (q) => lathe(q, line, n), [0, 0, 0], { k: LONG });
  // Rubber, all the way round, and the tub, outside and in.
  c.part('soot', long([[0.9, 0.07], [1.0, 0.17], [1.02, 0.29], [0.86, 0.45]], 16)); // prettier-ignore
  c.part(side, long([[1.0, 0.23], [1.04, 0.28], [1.0, 0.33]], 16)); // prettier-ignore
  c.part(skin, long([[0.84, 0.42], [0.91, 0.58], [0.85, 0.78], [0.76, 0.81], [0.7, 0.75]], 16)); // prettier-ignore
  c.part('walnut', long([[0.71, 0.77], [0.6, 0.54], [0, 0.5]], 12)); // prettier-ignore
  // Its bonnet, with a stripe over it.
  c.part(skin, (t) => set(t, (q) => mound(q, 0.6, 0.34, 14), [0.42, 0.72, 0], { k: [1, 1, 1.12] }));
  c.part(side, (t) => set(t, (q) => mound(q, 0.61, 0.348, 12), [0.424, 0.725, 0], { k: [1, 1, 0.3] }));
  // Eyes wide open, and it grins.
  c.part('white', (t) => {
    for (const s of [-1, 1]) orb(t, [0.93, 0.79, s * 0.24], 0.135, 0.15, 9);
  });
  c.part('coal', (t) => {
    for (const s of [-1, 1]) orb(t, [1.035, 0.79, s * 0.215], 0.062, 0.075, 6);
    for (let i = -2; i <= 2; i++) {
      const at: V3 = [1.02 - i * i * 0.026, 0.545 + i * i * 0.018, i * 0.095];
      set(t, (q) => box(q, -0.03, 0.03, -0.024, 0.024, -0.05, 0.05), at, { x: -i * 0.35, y: -i * 0.12 });
    }
  });
  // Something to lean on.
  c.part(skin, (t) =>
    set(t, (q) => orb(q, [0, 0, 0], 0.4, 0.42, 10), [-0.62, 0.98, 0], { k: [0.34, 1, 1.2], z: 0.16 }),
  );
  c.part(side, (t) =>
    set(t, (q) => orb(q, [0, 0, 0], 0.27, 0.28, 8), [-0.545, 1.0, 0], { k: [0.3, 1, 1.2], z: 0.16 }),
  );
  // The wheel on its stalk.
  c.part('soot', (t) => {
    const { x, y, r, lean } = CAR.wheel;
    set(t, (q) => hoop(q, 0, 0, 0, r, 0.034, 10, 4), [x, y, 0], { z: lean });
    set(t, (q) => box(q, -0.03, 0.03, -0.32, 0, -0.03, 0.03), [x, y, 0], { z: lean });
  });
  // Up to the wires, where it sparks.
  const { x, y, z } = CAR.pole;
  c.part('steel', (t) => lathe(t, [[0.036, 0.7], [0.032, y]], 5, x, z)); // prettier-ignore
  c.part('sunflower', (t) => {
    orb(t, [x, y, z], 0.075, 0.075, 6);
    orb(t, [x, 0.8, z], 0.1, 0.1, 6);
  });
  return c.done();
}

/**
 * What lies on the floor round somebody's own car, so that it is the plainest thing there: a broad ring with a point in
 * front, and a thin one round that, for a floor as bright as the ring is.
 */
export function markShape(colour: Colour, round: Colour): Coloured {
  const c = new Crayon();
  const n = 28;
  const ring = (from: number, to: number) => (t: Tris) => {
    const at = (i: number, r: number): V3 => {
      const a = (i / n) * 2 * Math.PI;
      return [cos(a) * r * LONG[0], 0, sin(a) * r * LONG[2]];
    };
    for (let i = 0; i < n; i++) {
      const [a, b, d, e] = [at(i, from), at(i + 1, from), at(i + 1, to), at(i, to)];
      t.push(...a, ...b, ...d, ...a, ...d, ...e);
    }
  };
  c.part(colour, ring(1.08, 1.34));
  c.part(round, ring(1.34, 1.4));
  c.part(colour, (t) => t.push(1.44, 0, -0.4, 1.44, 0, 0.4, 1.98, 0, 0));
  return c.done();
}

/** "That's you": a fat arrow that points down at somebody's hats. Its tip is at 0, and it looks the same from all sides. */
export function arrowShape(colour: Colour, round: Colour): Coloured {
  const c = new Crayon();
  c.part(colour, (t) => lathe(t, [[0, 0], [0.46, 0.5], [0.2, 0.52], [0.2, 0.98], [0, 0.98]], 10)); // prettier-ignore
  c.part(round, (t) =>
    lathe(
      t,
      [
        [0.44, 0.47],
        [0.5, 0.53],
        [0.44, 0.59],
        [0.2, 0.59],
      ],
      10,
    ),
  );
  return c.done();
}

/** A star, as thick as a biscuit, that flies off where two of them met. */
export function starShape(colour: Colour): Coloured {
  const c = new Crayon();
  c.part(colour, (t) => {
    const p = star(5, 0.15, 0.07);
    for (const [z, s] of [
      [0.04, 1],
      [-0.04, -1],
    ] as const)
      for (let i = 0; i < p.length; i++) {
        const [a, b] = s > 0 ? [p[i]!, p[(i + 1) % p.length]!] : [p[(i + 1) % p.length]!, p[i]!];
        t.push(0, 0, z * 1.6, a[0], a[1], z * 0.3, b[0], b[1], z * 0.3);
      }
  });
  return c.done();
}
