import { cos, sin } from '../maths';
import { lathe, type V3 } from '../kit/geometry';
import { ball, outward, rod, solid, TURN } from '../kit/parkToys';
import { nearer } from '../kit/drawing';
import { Maker } from '../kit/piece';
import type { Role } from '../roles';
import { FAIR } from './colours';
import { aloft, coloured, type Coloured } from './train';

/**
 * A flower pot of the sunflower wheel as somebody sits in it (docs/plans/theme-park.md, "The other rides, sat in"): the
 * wheel's own (`park_wheel`) are made to be seen from the path. This one has a floor, a round bench with a cushion, a
 * little table to hold on to, a lantern, and petals for a roof, high enough for a top hat and for a view under them. Its middle is the bar it hangs
 * from; what it hangs by lies along z.
 */

/** Where its people sit (m from the bar it hangs from): how far out, to the side, and the floor under their feet. */
export const POT = { out: 0.52, side: 0.25, feet: -1.86, rim: 1.04 } as const;

/** The pots' colours, one for each on the wheel in turn. */
const POTS: readonly Role[] = ['awning', 'door', 'frame', 'accent'];

export function potShape(nth: number): Coloured {
  const m = new Maker(true);
  const skin = POTS[nth % POTS.length]!;
  const n = 14;
  // Up the outside, over the rim and down again to the bench.
  m.part('pot', skin, (t) =>
    lathe(
      t,
      [
        [0, -2.02],
        [0.62, -2.02],
        [0.88, -1.14],
        [0.84, -1.14],
        [0.8, -1.3],
        [0, -1.3],
      ],
      n,
    ),
  );
  m.part('pot_rim', skin === 'accent' ? 'sign' : 'trim', (t) =>
    lathe(
      t,
      [
        [0.85, -1.16],
        [1, -1.14],
        [POT.rim, -0.98],
        [1, -0.9],
        [0.88, -0.9],
        [0.84, -0.98],
        [0.84, -1.16],
      ],
      n,
    ),
  );
  // The bench goes all the way round: a cushion, and in the middle a well for their feet (and what they stick out of it).
  nearer(m, 'pot_bench', 'sign', (t) =>
    lathe(
      t,
      [
        [0.34, -1.3],
        [0.84, -1.3],
        [0.84, -1.24],
        [0.78, -1.2],
        [0.4, -1.2],
        [0.34, -1.24],
      ],
      n,
    ),
  );
  // A little round table on a stalk, for whoever would rather hold on.
  nearer(m, 'pot_stalk', 'accent', (t) => rod(t, [0, -1.32, 0], [0, -0.82, 0], 0.045, 6));
  nearer(m, 'pot_table', 'trim', (t) =>
    lathe(
      t,
      [
        [0, -0.84],
        [0.17, -0.84],
        [0.21, -0.8],
        [0.17, -0.76],
        [0, -0.76],
      ],
      12,
    ),
  );
  m.part('pot_post', 'accent', (t) => {
    for (const s of [-1, 1]) {
      rod(t, [0, -0.94, s * 0.95], [0, 0.03, s * 0.95], 0.055, 6);
      // (Thinner where there is something to see past them.)
      rod(t, [0, 0.03, s * 0.95], [0, 0.98, s * 0.42], 0.036, 6);
      // (It hangs by a stub on either side: a bar all the way across would be before everybody's eyes.)
      rod(t, [0, 0, s * 0.9], [0, 0, s * 1.2], 0.08, 8);
    }
  });
  // The roof is a flower looking down: a green cup, and petals round it.
  m.part('pot_roof', 'accent', (t) =>
    lathe(
      t,
      [
        [0, 0.92],
        [0.46, 0.9],
        [0.5, 0.98],
        [0.23, 1.28],
        [0, 1.35],
      ],
      n,
    ),
  );
  const petals = 11;
  m.part('pot_petal', 'sign', (t) => {
    for (let i = 0; i < petals; i++) {
      const a = (i * TURN) / petals;
      const at = (r: number, w: number, y: number): V3 => [
        cos(a) * r - sin(a) * w,
        y,
        sin(a) * r + cos(a) * w,
      ];
      const ring = (r: number, w: number, y: number): V3[] => [
        at(r, -w, y),
        at(r, 0, y + 0.035),
        at(r, w, y),
        at(r, 0, y - 0.035),
      ];
      outward(t, (q) =>
        solid(
          q,
          [ring(0.42, 0.09, 0.96), ring(0.66, 0.18, 0.95), ring(0.86, 0.15, 0.89), ring(0.97, 0.03, 0.83)],
          [-cos(a), 0, -sin(a)],
          [cos(a), 0, sin(a)],
        ),
      );
    }
  });
  nearer(m, 'pot_lamp', 'light', (t) => ball(t, [0, 0.79, 0], 0.09, 8, 0.12));
  return coloured(aloft(m), FAIR);
}
