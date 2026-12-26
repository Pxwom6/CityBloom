import { Crayon, orb, set } from './crayon';
import { box, lathe, type Tris } from '../kit/geometry';
import type { Colour } from '../kit/colours';
import { hoop, star } from '../kit/rounded';
import type { Coloured } from './train';

/**
 * A dodgem as somebody drives one (docs/plans/theme-park.md, "The dodgems"): a fat ring of rubber to bump with, a tub to sit
 * in, a face in front, and a pole up to the wires. It looks along +x and stands on the floor of its own metres. Pure.
 */

/** Where whoever drives it has their hips, where its wheel is and how far it leans back (radians), and the end of its pole. */
export const CAR = {
  seat: { x: -0.2, y: 0.6 },
  wheel: { x: 0.24, y: 1.02, r: 0.2, lean: 0.9 },
  pole: 3.92,
} as const;
/** A little longer than wide. */
const LONG: [number, number, number] = [1.1, 1, 0.92];

/** `skin`: a colour to know it by; `side` goes round it. */
export function carShape(skin: Colour, side: Colour = 'snow'): Coloured {
  const c = new Crayon();
  const long = (make: (t: Tris) => void) => (t: Tris) => set(t, make, [0, 0, 0], { k: LONG });
  // Rubber, all the way round.
  c.part('soot', long((t) => lathe(t, [[0, 0.1], [0.72, 0.1], [0.9, 0.07], [1.0, 0.16], [1.02, 0.28], [0.98, 0.39], [0.86, 0.45]], 22))); // prettier-ignore
  c.part(side, long((t) => lathe(t, [[1.0, 0.235], [1.035, 0.25], [1.035, 0.31], [1.0, 0.325]], 22))); // prettier-ignore
  // The tub, outside and in.
  c.part(skin, long((t) => lathe(t, [[0.84, 0.42], [0.9, 0.52], [0.9, 0.66], [0.84, 0.78], [0.77, 0.82], [0.71, 0.78]], 22))); // prettier-ignore
  c.part(
    'walnut',
    long((t) =>
      lathe(
        t,
        [
          [0.71, 0.78],
          [0.66, 0.6],
          [0.5, 0.5],
          [0, 0.48],
        ],
        16,
      ),
    ),
  );
  // Its bonnet, with a stripe over it.
  c.part(skin, (t) => set(t, (q) => orb(q, [0, 0, 0], 0.6, 0.34, 18), [0.42, 0.72, 0], { k: [1, 1, 1.12] }));
  c.part(side, (t) =>
    set(t, (q) => orb(q, [0, 0, 0], 0.61, 0.345, 18), [0.424, 0.725, 0], { k: [1, 1, 0.3] }),
  );
  // Eyes wide open, and it grins.
  c.part('white', (t) => {
    for (const s of [-1, 1]) orb(t, [0.93, 0.79, s * 0.24], 0.135, 0.15, 12);
  });
  c.part('coal', (t) => {
    for (const s of [-1, 1]) orb(t, [1.035, 0.79, s * 0.215], 0.062, 0.075, 9);
    for (let i = -3; i <= 3; i++)
      orb(t, [1.012 - i * i * 0.012, 0.545 + i * i * 0.008, i * 0.066], 0.036, 0.03, 6);
  });
  // Something to lean on.
  c.part(skin, (t) =>
    set(t, (q) => orb(q, [0, 0, 0], 0.4, 0.42, 14), [-0.62, 0.98, 0], { k: [0.34, 1, 1.2], z: 0.16 }),
  );
  c.part(side, (t) =>
    set(t, (q) => orb(q, [0, 0, 0], 0.27, 0.28, 12), [-0.545, 1.0, 0], { k: [0.3, 1, 1.2], z: 0.16 }),
  );
  // The wheel on its stalk.
  c.part('soot', (t) => {
    const { x, y, r, lean } = CAR.wheel;
    set(t, (q) => hoop(q, 0, 0, 0, r, 0.032, 14, 6), [x, y, 0], { z: lean });
    set(t, (q) => box(q, -0.03, 0.03, -0.32, 0, -0.03, 0.03), [x, y, 0], { z: lean });
  });
  // Up to the wires, where it sparks.
  c.part('steel', (t) =>
    lathe(
      t,
      [
        [0.034, 0.7],
        [0.03, CAR.pole],
      ],
      6,
      -0.95,
      0,
    ),
  );
  c.part('sunflower', (t) => {
    orb(t, [-0.95, CAR.pole, 0], 0.075, 0.075, 8);
    orb(t, [-0.95, 0.78, 0], 0.1, 0.1, 8);
  });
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
