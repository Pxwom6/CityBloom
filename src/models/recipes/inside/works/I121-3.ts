import { piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  drum,
  facing,
  lathe,
  p,
  pipe,
  sin,
  soft,
  v,
  type P2,
} from '../../../../inside/shapes';
import {
  appears,
  beltOf,
  bx,
  chip,
  disc,
  flat,
  lit,
  mat,
  rod,
  satin,
  shiny,
  SIDES,
  slab,
  strip,
  TAU,
} from './_works-two';

/** The chip works: two orders came in on one form, and the computer couldn't be happier. */

/** A computer's chip: black, gold feet along two sides, a spot in one corner. */
function silicon(m: RoomMaker, w: number, h: number, legs = 5): void {
  m.part('coal', (t) => soft(t, -w / 2, w / 2, h * 0.35, h, -w / 2, w / 2, Math.min(0.03, h * 0.2)), {
    gloss: 0.8,
  });
  m.part(
    'gold',
    (t) => {
      const q = w * 0.09;
      for (let i = 0; i < legs; i++)
        for (const s of SIDES) {
          const x = ((i + 0.5) / legs - 0.5) * w * 0.92;
          slab(t, x, h * 0.5, s * (w / 2 + q * 0.5), q, q * 0.5, q * 1.6);
          slab(t, x, 0, s * (w / 2 + q * 1.1), q, h * 0.5 + q * 0.4, q * 0.5);
        }
    },
    shiny,
  );
  m.part('snow', (t) => disc(t, -w * 0.32, h + 0.003, -w * 0.32, w * 0.07, 8), flat);
}
/** A potato's chip, lying down. */
function fry(m: RoomMaker, l: number, i = 0): void {
  m.at({ deg: 70 + ((i * 37) % 50) }, () =>
    m.part(
      i % 3 ? 'honey' : 'amber',
      (t) => soft(t, -l / 2, l / 2, 0, l * 0.2, -l * 0.1, l * 0.1, l * 0.03),
      { gloss: 0.35 },
    ),
  );
}

/** One on its golden legs, as on the outside, but this one is a table. It has things on its mind. */
export const bigChip = piece({
  id: 'in_i121_3_chip',
  name: 'Biggest chip',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { w: size('How big', 2.7, 1.4, 3.4, 0.1), line: skin('neongreen', 'Lines') },
  build(o, m) {
    const { w } = o;
    const [y, h] = [0.42, 0.34];
    m.part('coal', (t) => soft(t, -w / 2, w / 2, y, y + h, -w / 2, w / 2, 0.06), { gloss: 0.7 });
    m.part(
      'gold',
      (t) => {
        for (let i = 0; i < 5; i++)
          for (const s of SIDES) {
            const x = ((i + 0.5) / 5 - 0.5) * w * 0.94;
            bx(t, s * (w / 2 + 0.12), y + 0.1, x, 0.3, 0.1, 0.24, 0.02);
            bx(t, s * (w / 2 + 0.24), 0, x, 0.1, y + 0.2, 0.24, 0.02);
          }
      },
      shiny,
    );
    const top = y + h + 0.006;
    m.part('slate', (t) => mat(t, -w * 0.24, w * 0.24, -w * 0.24, w * 0.24, top), flat);
    m.toy(
      {
        name: 'biggest chip',
        dusk: true,
        sound: 'arcade',
        says: [
          'It’s thinking about salt.',
          'Two billion switches, and it can’t find the ketchup.',
          'Don’t put a cup on it. It’ll drink it.',
        ],
      },
      () => {
        m.part(
          o.line,
          (t) => {
            for (const [sx, sz] of [
              [1, 1],
              [1, -1],
              [-1, 1],
              [-1, -1],
            ] as const)
              for (let k = 0; k < 3; k++) {
                const a = w * (0.07 + k * 0.07);
                const [u, q] = [w * 0.24, w * (0.31 + k * 0.05)];
                strip(
                  t,
                  [
                    v(sx * a, top + 0.004, sz * u),
                    v(sx * a, top + 0.004, sz * q),
                    v(sx * (a + w * 0.06), top + 0.004, sz * (q + w * 0.045)),
                  ],
                  0.035,
                );
                strip(
                  t,
                  [
                    v(sx * u, top + 0.005, sz * a),
                    v(sx * q, top + 0.005, sz * a),
                    v(sx * (q + w * 0.045), top + 0.005, sz * (a + w * 0.06)),
                  ],
                  0.035,
                );
              }
          },
          lit,
        );
        // Something small and quick, going round its thoughts.
        for (let i = 0; i < 4; i++)
          m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.22 + i * 0.07 }, () =>
            m.part(
              ['neonyellow', 'neonpink', 'neonblue', 'neongreen'][i]!,
              (t) => ball(t, w * (0.28 + i * 0.05), top + 0.05, 0, 0.055, 1, 7, 4),
              lit,
            ),
          );
        m.lamp([0, 1.5, 0], o.line, 1.5, 4.4);
      },
    );
    // One order of the other sort, on a plate, for the night shift.
    m.at({ at: [0, top, 0] }, () => {
      m.part(
        'snow',
        (t) => lathe(t, [p(0.24, 0), p(0.46, 0.07), p(0.44, 0.09), p(0.22, 0.03), p(0, 0.03)], 16),
        shiny,
      );
      for (let i = 0; i < 14; i++)
        m.at(
          {
            at: [((i * 7) % 11) / 34 - 0.15, 0.05 + (i % 4) * 0.055, ((i * 5) % 9) / 30 - 0.13],
            tip: (i % 5) * 12 - 24,
          },
          () => fry(m, 0.34, i),
        );
      m.part('poppy', (t) => ball(t, 0.26, 0.1, -0.2, 0.1, 0.4, 9, 4), shiny);
    });
    m.solid(-w / 2 - 0.28, w / 2 + 0.28, -w / 2, w / 2, y + h);
    m.place([-w * 0.2, 0, -w / 2 - 0.35], 'work', 'work', 180);
    m.place([w * 0.42, 0, -w / 2 - 0.4], 'eat', 'stand', 180);
  },
});

/** The computer: it has been sent the wrong half of the order for years. */
export const eater = piece({
  id: 'in_i121_3_computer',
  name: 'Delighted computer',
  shelf: 'show',
  zero: 'back',
  params: { skin: skin('ivory') },
  build(o, m) {
    const w = 2.3;
    m.part(
      o.skin,
      (t) => {
        soft(t, -w / 2, w / 2, 0.75, 2.75, -0.95, 0, 0.12);
        soft(t, -0.55, 0.55, 0.42, 0.8, -0.85, -0.1, 0.06);
        soft(t, -w / 2 - 0.1, w / 2 + 0.1, 0, 0.45, -1.2, 0, 0.08, true);
      },
      { gloss: 0.7 },
    );
    m.part('ink', (t) => soft(t, -0.95, 0.95, 1.12, 2.55, -1.0, -0.9, 0.06), shiny);
    m.part('slate', (t) => {
      for (let i = 0; i < 6; i++) slab(t, -0.62 + i * 0.12, 0.12, -1.205, 0.06, 0.2, 0.02);
    });
    const z = -1.02;
    // A napkin, tucked in where a neck would be.
    m.part('tomato', (t) => board(t, [p(-0.62, 0.98), p(0.62, 0.98), p(0, 0.3)], -1.26, 0.03, 0.01));
    m.part(
      'snow',
      (t) => {
        for (const [x, y] of [
          [-0.3, 0.86],
          [0, 0.86],
          [0.3, 0.86],
          [-0.15, 0.7],
          [0.15, 0.7],
          [0, 0.52],
        ] as const)
          chip(t, x, y, -1.268, 0.07, 0.07);
      },
      flat,
    );
    m.toy(
      {
        name: 'delighted computer',
        kind: 'once',
        secs: 5,
        sound: 'arcade',
        says: [
          'MORE.',
          'Error 404: ketchup not found.',
          'It asked for memory. It got supper. It remembers THAT.',
          'Nom. Nom. Processing.',
        ],
      },
      () => {
        // The face: eyes that shut with pleasure, and a mouth that goes.
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 1.8, z], by: 0.05, every: 0.8 }, () => {
          m.part(
            'neongreen',
            (t) => {
              for (const s of SIDES)
                pipe(
                  t,
                  bend([s * 0.42 - 0.2, 2.05, z], [s * 0.42, 2.42, z], [s * 0.42 + 0.2, 2.05, z], 6),
                  0.05,
                  5,
                );
            },
            { glow: 1, casts: false },
          );
          m.part(
            'neonpink',
            (t) => {
              for (const s of SIDES) disc2(t, s * 0.74, 1.86, z - 0.004, 0.1);
            },
            lit,
          );
        });
        m.move({ k: 'bob', way: [0, -0.1, 0], every: 0.5 }, () => {
          m.part(
            'neongreen',
            (t) => {
              pipe(t, bend([-0.42, 1.72, z], [0, 1.1, z], [0.42, 1.72, z], 8), 0.05, 5);
            },
            { glow: 1, casts: false },
          );
        });
        m.lamp([0, 1.9, -1.5], 'neongreen', 1.0, 3.4);
      },
    );
    m.part(
      'neongreen',
      (t) => {
        for (const s of SIDES)
          pipe(
            t,
            bend([s * 0.42 - 0.2, 2.05, z], [s * 0.42, 2.42, z], [s * 0.42 + 0.2, 2.05, z], 6),
            0.047,
            5,
          );
        pipe(t, [v(-0.44, 1.72, z), v(0.44, 1.72, z)], 0.045, 5);
      },
      { glow: 0.8, casts: false },
    );
    m.part(
      'poppy',
      (t) => {
        ball(t, 0.5, 1.6, z, 0.07, 1.3, 8, 4);
        ball(t, 0.42, 1.44, z, 0.045, 1.3, 7, 4);
      },
      shiny,
    );
    // One arm on a cable, and the fork.
    m.move(
      { k: 'swing', axis: [1, 0, 0], at: [w / 2, 1.2, -0.5], by: 0.16, every: 1.6 },
      () => {
        m.part(
          'slate',
          (t) =>
            pipe(
              t,
              bend([w / 2, 1.2, -0.5], [w / 2 + 0.6, 0.9, -1.1], [w / 2 + 0.12, 1.5, -1.5], 7),
              0.055,
              6,
            ),
          satin,
        );
        m.part(
          'chrome',
          (t) => {
            rod(t, v(w / 2 + 0.24, 1.32, -1.5), v(w / 2 - 0.2, 1.8, -1.5), 0.03, 5);
            for (let k = -1; k < 2; k++)
              rod(
                t,
                v(w / 2 - 0.2 + k * 0.055, 1.8 + k * 0.055, -1.5),
                v(w / 2 - 0.37 + k * 0.055, 1.98 + k * 0.055, -1.5),
                0.016,
                4,
              );
          },
          shiny,
        );
        m.at({ at: [w / 2 - 0.4, 1.94, -1.5], tip: 45 }, () => fry(m, 0.62, 1));
      },
      false,
    );
  },
});
/** A round spot on a screen. */
const disc2 = (t: number[], x: number, y: number, z: number, r: number): void =>
  facing(
    t,
    Array.from({ length: 10 }, (_, i) =>
      v(x + cos((i / 10) * TAU) * r, y + sin((i / 10) * TAU) * r * 0.6, z),
    ),
    [0, 0, -1],
  );

/** The line: every other one is supper. */
export const line = piece({
  id: 'in_i121_3_line',
  name: 'Mixed belt',
  shelf: 'work',
  zero: 'middle',
  params: { w: size('Length', 5.6, 3, 8, 0.2) },
  build(o, m) {
    beltOf(
      m,
      {
        w: o.w,
        n: 8,
        slow: 12,
        skin: 'marigold',
        legs: 'steel',
        name: 'mixed belt',
        says: [
          'Chip. Chip. Chip? Chip.',
          'One of these goes in a rocket. One goes with peas. It’s printed on the form.',
          'Salt it anyway.',
        ],
      },
      (i) => {
        if (i % 2) m.at({ deg: 90 }, () => silicon(m, 0.32, 0.12, 4));
        else {
          m.part('snow', (t) => soft(t, -0.18, 0.18, 0, 0.07, -0.14, 0.14, 0.03, true));
          for (let k = 0; k < 7; k++)
            m.at(
              {
                at: [((k * 5) % 7) / 40 - 0.08, 0.06 + (k % 3) * 0.045, ((k * 3) % 5) / 40 - 0.05],
                tip: (k % 3) * 14 - 14,
              },
              () => fry(m, 0.3, k),
            );
        }
      },
    );
    m.place([o.w * 0.28, 0, 0.75], 'work', 'work', 0);
    m.place([-o.w * 0.24, 0, 0.75], 'work', 'work', 0);
  },
});

/** Vinegar. It goes on everything. */
export const vinegar = piece({
  id: 'in_i121_3_vinegar',
  name: 'Vinegar',
  shelf: 'show',
  zero: 'ceiling',
  solid: 'none',
  params: { drop: size('How far down', 1.35, 0.5, 2, 0.05) },
  build(o, m) {
    m.part(
      'iron',
      (t) => {
        for (const s of SIDES) rod(t, v(s * 0.3, 0, 0), v(s * 0.24, -o.drop + 0.62, 0), 0.016, 4);
      },
      { casts: false },
    );
    m.toy(
      {
        name: 'vinegar',
        kind: 'once',
        secs: 2.4,
        sound: 'swish',
        says: [
          'Shake, shake, shake. It’s good for the circuits.',
          'Say when. It’s a computer. It says “when” in numbers.',
        ],
      },
      () =>
        m.at({ at: [0, -o.drop, 0], tip: 0 }, () =>
          m.move({ k: 'bob', way: [0, 0.16, 0], every: 0.4 }, () => {
            m.at({ lean: 180 }, () => {
              m.part(
                'ice',
                (t) =>
                  lathe(t, [p(0.1, 0.24), p(0.12, 0.05), p(0.3, -0.18), p(0.32, -0.75), p(0, -0.78)], 12),
                { clear: true, gloss: 1 },
              );
              m.part('coffee', (t) => lathe(t, [p(0.27, -0.2), p(0.29, -0.73), p(0, -0.75)], 12), shiny);
              m.part('coffee', (t) => drum(t, 0, 0, -0.22, -0.2, 0.27, 12, 0), shiny);
              m.part(
                'tomato',
                (t) => lathe(t, [p(0.14, 0.05), p(0.15, 0.2), p(0.04, 0.36), p(0, 0.36)], 10),
                shiny,
              );
              m.part('snow', (t) => lathe(t, [p(0.325, -0.32), p(0.33, -0.6)], 12), { gloss: 0.2 });
              m.part('tomato', (t) => {
                for (let k = 0; k < 8; k++) {
                  const a = (k / 8) * TAU;
                  ball(t, cos(a) * 0.32, -0.46, sin(a) * 0.32, 0.05, 1, 6, 3);
                }
              });
            });
            for (let i = 0; i < 6; i++)
              m.move(
                {
                  k: 'ride',
                  way: [((i % 3) - 1) * 0.2, -0.65, ((i % 2) - 0.5) * 0.3],
                  every: 0.5,
                  phase: i / 6,
                },
                () =>
                  appears(m, [0, -0.4, 0], () =>
                    m.part('coffee', (t) => ball(t, 0, -0.42, 0, 0.035, 1.6, 6, 4), {
                      gloss: 1,
                      casts: false,
                    }),
                  ),
              );
          }),
        ),
    );
  },
});

/** A paper cone taller than whoever ordered it, filled by somebody who didn't look. */
export const cone = piece({
  id: 'in_i121_3_cone',
  name: 'Large, mixed',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1, 0.5, 1.4, 0.05), skin: skin('poppy', 'Stripes') },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      const n = 14;
      const at = (i: number, k: number, y: number) => v(cos((i / n) * TAU) * k, y, sin((i / n) * TAU) * k);
      for (const odd of [0, 1])
        m.part(
          odd ? 'snow' : o.skin,
          (t) => {
            for (let i = odd; i < n; i += 2) {
              const q = [
                at(i, 0.42, 0),
                at(i + 1, 0.42, 0),
                at(i + 1, 0.76, 1.25 + ((i + 1) % 4 < 2 ? 0.12 : 0)),
                at(i, 0.76, 1.25 + (i % 4 < 2 ? 0.12 : 0)),
              ];
              facing(t, q, [cos(((i + 0.5) / n) * TAU), 0, sin(((i + 0.5) / n) * TAU)]);
            }
          },
          { gloss: 0.1, crease: 0 },
        );
      m.part('amber-', (t) => disc(t, 0, 1.12, 0, 0.7, 14), { gloss: 0 });
      for (let i = 0; i < 17; i++) {
        const a = i * 2.4;
        const r = 0.58 * Math.sqrt((i + 0.5) / 17);
        m.at({ at: [cos(a) * r, 1.0, sin(a) * r], tip: -cos(a) * r * 40, lean: sin(a) * r * 40 }, () =>
          m.part(
            i % 3 ? 'honey' : 'amber',
            (t) => soft(t, -0.085, 0.085, 0, 0.7 + ((i * 7) % 5) * 0.09, -0.085, 0.085, 0.02),
            { gloss: 0.35 },
          ),
        );
      }
      for (const [x, z, d, l] of [
        [0.32, -0.42, 20, -62],
        [-0.35, -0.3, -30, -70],
      ] as const)
        m.at({ at: [x, 1.42, z], deg: d, lean: l }, () => silicon(m, 0.5, 0.16, 4));
    });
  },
});

/** He has come about the job. */
export const potato = piece({
  id: 'in_i121_3_potato',
  name: 'Potato, for the interview',
  shelf: 'pets',
  zero: 'middle',
  params: { s: size('How big', 1, 0.6, 1.6, 0.05), tie: skin('tomato', 'Tie') },
  build(o, m) {
    m.part(
      'teal',
      (t) => {
        soft(t, -0.34, 0.34, 0.38, 0.48, -0.3, 0.32, 0.04);
        soft(t, -0.34, 0.34, 0.45, 1.12, 0.26, 0.36, 0.05);
      },
      { gloss: 0.3 },
    );
    m.part(
      'chrome',
      (t) => {
        for (const s of SIDES)
          for (const k of SIDES) rod(t, v(s * 0.28, 0, k * 0.26), v(s * 0.28, 0.4, k * 0.24), 0.022, 5);
      },
      shiny,
    );
    m.toy(
      {
        name: 'potato',
        kind: 'once',
        secs: 2.4,
        sound: 'squeak',
        says: [
          'I’m here about the chip job?',
          'I see myself in computers. In five years. Not… sooner.',
          'My strengths: starch.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.48, 0], by: 0.09, every: 0.6 }, () =>
          m.at({ at: [0, 0.48, 0], scale: o.s }, () => {
            m.part(
              'biscuit-',
              (t) => {
                pipe(
                  t,
                  [v(0, 0.06, 0), v(0.01, 0.28, 0), v(-0.02, 0.56, 0.02), v(-0.02, 0.68, 0.03)],
                  [0.2, 0.29, 0.24, 0.12],
                  11,
                );
                for (const s of SIDES) {
                  pipe(
                    t,
                    [v(s * 0.11, 0.08, -0.1), v(s * 0.12, 0.05, -0.36), v(s * 0.12, -0.22, -0.38)],
                    0.032,
                    5,
                  );
                  pipe(
                    t,
                    [v(s * 0.24, 0.32, -0.04), v(s * 0.3, 0.16, -0.16), v(s * 0.12, 0.13, -0.32)],
                    0.03,
                    5,
                  );
                }
              },
              { gloss: 0.15 },
            );
            m.part('crust-', (t) => {
              for (const [x, y, z] of [
                [0.15, 0.55, -0.19],
                [-0.2, 0.2, -0.19],
                [0.22, 0.24, -0.15],
              ] as const)
                ball(t, x, y, z, 0.025, 0.7, 6, 3);
            });
            m.part(
              'snow',
              (t) => {
                for (const s of SIDES) ball(t, s * 0.075 - 0.01, 0.48, -0.23, 0.055, 1.15, 8, 5);
              },
              shiny,
            );
            m.part(
              'ink',
              (t) => {
                for (const s of SIDES) ball(t, s * 0.07 - 0.01, 0.475, -0.275, 0.026, 1.1, 6, 4);
                for (const s of SIDES)
                  soft(t, s * 0.12 - 0.06, s * 0.12 + 0.06, -0.27, -0.21, -0.5, -0.33, 0.025);
                pipe(t, bend([-0.06, 0.36, -0.28], [-0.01, 0.32, -0.3], [0.04, 0.36, -0.28], 3), 0.01, 4);
              },
              shiny,
            );
            m.part(o.tie, (t) =>
              board(
                t,
                [p(-0.035, 0.29), p(0.035, 0.29), p(0.055, 0.1), p(0, 0.04), p(-0.055, 0.1)],
                -0.325,
                0.03,
                0.006,
              ),
            );
            // The combing over of the sprout.
            m.part('leaf', (t) => {
              for (const k of [-1, 0, 1])
                pipe(
                  t,
                  bend([-0.02, 0.68, 0.02], [k * 0.05, 0.8, 0.02], [0.02 + k * 0.1, 0.78, -0.04], 3),
                  [0.018, 0.02, 0.006],
                  5,
                );
            });
          }),
        ),
    );
    m.part(
      'walnut',
      (t) => {
        soft(t, 0.42, 0.56, 0.0, 0.3, -0.2, 0.2, 0.03);
        pipe(t, bend([0.49, 0.29, -0.07], [0.49, 0.42, 0], [0.49, 0.29, 0.07], 4), 0.015, 4);
      },
      { gloss: 0.5 },
    );
  },
});

/** The floor's own circuit: gold lines to the chip, with something running along them. */
export const tracks = piece({
  id: 'in_i121_3_tracks',
  name: 'Golden lines',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: {},
  build(_, m) {
    const ways: P2[][] = [
      [p(5.6, -2.9), p(3.2, -2.9), p(1.9, -1.6), p(1.9, -0.6)],
      [p(5.6, -2.45), p(3.4, -2.45), p(2.35, -1.4), p(2.35, -0.35)],
      [p(-5.6, -2.9), p(-1.9, -2.9), p(-0.6, -1.6), p(-0.6, -0.6)],
      [p(-5.6, -2.45), p(-1.7, -2.45), p(-0.2, -1.0), p(-0.2, -0.6)],
      [p(-5.6, -2.0), p(-3.0, -2.0), p(-1.5, -0.5), p(-1.5, 0.2)],
      [p(5.6, 0.2), p(4.3, 0.2), p(3.6, 0.9), p(3.0, 0.9)],
    ];
    m.part(
      'gold',
      (t) => {
        for (const q of ways) {
          strip(
            t,
            q.map(([x, z]) => v(x, 0.012, z)),
            0.11,
          );
          for (const [x, z] of [q[0]!]) disc(t, x, 0.016, z, 0.16, 12);
        }
      },
      { ...flat, gloss: 1 },
    );
    m.part(
      'pine',
      (t) => {
        for (const q of ways) disc(t, q[0]![0], 0.02, q[0]![1], 0.07, 8);
      },
      flat,
    );
    ways.forEach((q, i) => {
      const [a, b] = [q[0]!, q[1]!];
      for (const ph of [0, 0.5])
        m.move(
          { k: 'ride', way: [b[0] - a[0], 0, 0], every: 2.2 + (i % 3) * 0.5, phase: ph + i * 0.13 },
          () =>
            m.part(
              i % 2 ? 'neongreen' : 'neonyellow',
              (t) => ball(t, a[0], 0.05, a[1], 0.07, 0.8, 7, 4),
              lit,
            ),
        );
    });
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I121-3',
  name: 'Chip works',
  w: 12.4,
  d: 7.4,
  h: 3.5,
  floor: 'carpet',
  paper: 'half',
  paint: {
    wall: 'mintice',
    wall2: 'coal',
    trim: 'gold',
    floor: 'leaf',
    floor2: 'leaf',
    one: 'marigold',
    two: 'sunflower',
    three: 'poppy',
    wood: 'larch',
  },
  says: [
    'Crisp? No, that’s next door.',
    'Two hundred thousand, no vinegar. No, computers. No, vinegar.',
    'I’ve been counting legs all day. The potatoes haven’t any.',
    'It runs much faster on gravy.',
    'This one has a spot. That’s the up side.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0.5, w: 1.6, h: 2.3, c: 'marigold' },
    { kind: 'window', wall: 'back', along: 0.6, w: 2.3, h: 1.1, up: 2.0, bars: 'grid' },
    { kind: 'window', wall: 'back', along: 4.3, w: 2.3, h: 1.1, up: 2.0, bars: 'grid' },
    { kind: 'window', wall: 'left', along: -1.4, w: 1.9, h: 1.3, up: 1.6, bars: 'grid' },
    { kind: 'window', wall: 'front', along: 4, w: 1.7, h: 1.5, up: 1.1 },
    { kind: 'window', wall: 'front', along: -3.8, w: 1.7, h: 1.5, up: 1.1 },
  ],
  pieces: [
    { p: 'in_i121_3_tracks', at: [0, 0, 0] },
    { p: 'in_i121_3_computer', wall: ['back', -4.2], flip: true },
    { p: 'in_i121_3_line', at: [-1.5, 0, 2.35], o: { w: 6.0 } },
    { p: 'in_i121_3_vinegar', at: [-0.7, 0, 2.35], o: { drop: 1.45 } },
    { p: 'in_i121_3_chip', at: [1.0, 0, -0.1], o: { w: 2.1 } },
    { p: 'in_i121_3_cone', at: [-4.6, 0, 0.3], o: { s: 1.05 } },
    { p: 'in_i121_3_potato', at: [4.75, 0, -0.75], deg: 32, o: { s: 1.1 } },
    { p: 'in_chair', at: [5.45, 0, -1.75], deg: 40, o: { skin: 'teal', seat: 'teal' } },
    { p: 'in_vat', at: [-5.3, 0, 2.7], o: { r: 0.6, h: 1.1, skin: 'steel', of: 'honey' } },
    { p: 'in_w2_lunch', at: [-3.4, 0, -1.4], deg: 20, o: { skin: 'one' } },
    { p: 'in_w2_lamp', at: [-3.2, 0, 0.9], o: { drop: 0.8, skin: 'poppy' } },
    { p: 'in_w2_lamp', at: [4.4, 0, -0.6], o: { drop: 0.8, skin: 'poppy', reach: 4 } },
    { p: 'in_doormat', at: [0.5, 0, -3.35], o: { w: 1.4 } },
  ],
};
export default room;
