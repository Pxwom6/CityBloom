import { swivel } from '../../../kit/shelves/insideWork';
import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  box,
  cos,
  drum,
  facing,
  hoop,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  v,
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import { appears, duck, figure, flat, folk, hat, matt, mouse, satin, shiny, smile, TAU } from './_towers';

/** The ruler tower: everything in it has been measured. A yawn, a duck, a Tuesday. */

/** Marks along a rule: long, short, short, short, short. `at(along, into)` puts a point where it belongs. */
function marks(
  t: Tris,
  l: number,
  deep: number,
  at: (a: number, b: number) => V3,
  look: V3,
  every = 0.1,
): void {
  const n = Math.round(l / every);
  for (let i = 1; i < n; i++) {
    const [a, d, w] = [
      -l / 2 + i * every,
      deep * (i % 10 === 0 ? 1 : i % 5 === 0 ? 0.72 : 0.42),
      i % 5 ? 0.008 : 0.014,
    ];
    facing(t, [at(a - w, 0), at(a + w, 0), at(a + w, d), at(a - w, d)], look);
  }
}

/** A rule for a carpet. */
export const carpet = piece({
  id: 'in_c203_2_rule',
  name: 'Ruler for a carpet',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { w: size('Length', 8, 2, 12, 0.5), d: size('Width', 1.5, 0.6, 3, 0.1), skin: skin('sunflower') },
  build(o, m) {
    const [x, d] = [o.w / 2, o.d / 2];
    m.part(o.skin, (t) => box(t, -x, x, 0, 0.022, -d, d, ['y-']), { gloss: 0.5 });
    m.part(
      'ink',
      (t) => {
        const up: V3 = [0, 1, 0];
        marks(t, o.w, o.d * 0.34, (a, b) => v(a, 0.026, d - b), up);
        marks(t, o.w, o.d * 0.2, (a, b) => v(a, 0.026, -d + b), up, 0.25);
        for (let i = 1; i < o.w; i++)
          figure(t, i % 10, o.d * 0.26, (r, u) => v(x - i - r, 0.026, d - o.d * 0.52 + u), up);
      },
      flat,
    );
  },
});

/** A pencil, floor to ceiling, holding the upstairs up. */
export const pencil = piece({
  id: 'in_c203_2_pencil',
  name: 'Pencil for a pillar',
  shelf: 'walls',
  zero: 'middle',
  solid: 'own',
  params: {
    h: size('Height', 3.7, 1.5, 5, 0.05),
    r: size('How thick', 0.26, 0.12, 0.5, 0.02),
    skin: skin('tomato'),
  },
  build(o, m) {
    const { h, r } = o;
    m.part('flamingo', (t) => drum(t, 0, 0, 0, r * 0.9, r * 0.92, 14, 0.04), { gloss: 0.3 });
    m.part(
      'gold',
      (t) => {
        for (let i = 0; i < 3; i++)
          lathe(
            t,
            [
              p(r * 0.96, r * (0.9 + i * 0.26)),
              p(r * 1.04, r * (1.02 + i * 0.26)),
              p(r * 0.96, r * (1.16 + i * 0.26)),
            ],
            14,
          );
      },
      shiny,
    );
    m.part(o.skin, (t) => drum(t, 0, 0, r * 1.68, h - r * 2.6, r, 6, 0), { gloss: 0.9, crease: 10 });
    m.part('birch', (t) => lathe(t, [p(r, h - r * 2.6), p(r * 0.3, h - r * 0.6)], 6), { crease: 10 });
    m.part('ink', (t) => lathe(t, [p(r * 0.3, h - r * 0.6), p(r * 0.08, h), p(0, h)], 6), satin);
    m.part('gold', (t) => figure(t, 2, r * 0.9, (a, u) => v(-a, h * 0.42 + u, -r * 0.88), [0, 0, -1]), flat);
    m.solidRound(0, 0, r, h);
  },
});

/** A tape measure as big as an armchair: it goes all the way to the other side, and comes back faster. */
export const tape = piece({
  id: 'in_c203_2_tape',
  name: 'Tape measure',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { l: size('How far it goes', 3.6, 1, 6, 0.1), skin: skin('tomato') },
  build(o, m) {
    const n = Math.max(2, Math.round(o.l / 0.6));
    m.toy(
      {
        name: 'the tape measure',
        kind: 'once',
        secs: 2.6,
        sound: 'zap',
        says: [
          'Fingers! Mind your— thank you.',
          'Four metres and a bit. The bit is the important bit.',
          'It bites. It’s been told.',
          'We measured it with a bigger one.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.035, every: 0.18 }, () => {
          m.part(
            o.skin,
            (t) => {
              soft(t, -0.42, 0.42, 0.02, 0.86, -0.27, 0.27, 0.13);
              soft(t, -0.42, -0.2, 0.02, 0.3, -0.27, 0.27, 0.05);
            },
            shiny,
          );
          m.part(
            'ink',
            (t) => {
              soft(t, -0.36, 0.36, 0, 0.09, -0.29, 0.29, 0.03);
              soft(t, -0.12, 0.16, 0.84, 0.91, -0.09, 0.09, 0.03);
            },
            satin,
          );
          m.part(
            'chrome',
            (t) => {
              for (const s of [-1, 1]) pipe(t, [v(0.02, 0.45, s * 0.25), v(0.02, 0.45, s * 0.3)], 0.25, 20);
            },
            shiny,
          );
          m.part(
            'snow',
            (t) => {
              for (const s of [-1, 1])
                facing(
                  t,
                  round(20, 0.2, 0.02, 0.45).map(([x, y]) => v(x, y, s * 0.302)),
                  [0, 0, s],
                );
            },
            flat,
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) {
                for (const e of [-1, 1]) ball(t, 0.02 + e * 0.075, 0.5, s * 0.303, 0.024, 1.3, 7, 4);
                smile(t, 0.02, 0.42, s * 0.306, 0.15, 0.011);
              }
            },
            shiny,
          );
        });
        // It is kept in lengths, one inside the other, and goes out like a trunk.
        for (let i = 0; i < n; i++)
          m.move({ k: 'open', way: [-(i + 1) * 0.6 + 0.12, 0, 0] }, () => {
            m.part(
              'neonyellow',
              (t) => box(t, -0.36, 0.26, 0.1 - i * 0.001, 0.112 - i * 0.001, -0.17, 0.17),
              { gloss: 0.6 },
            );
            m.part(
              'ink',
              (t) => {
                marks(t, 0.6, 0.2, (a, b) => v(a - 0.05, 0.114 - i * 0.001, 0.17 - b), [0, 1, 0], 0.075);
                figure(t, i + 1, 0.13, (r, u) => v(-0.1 - r, 0.114 - i * 0.001, -0.08 + u), [0, 1, 0]);
              },
              flat,
            );
            if (i === n - 1)
              m.part(
                'chrome',
                (t) => {
                  box(t, -0.375, -0.35, 0.0, 0.125, -0.17, 0.17);
                },
                shiny,
              );
          });
      },
    );
    m.solid(-0.42, 0.42, -0.28, 0.28, 0.9);
  },
});

/** The yawn department. Tapped, he yawns, and the pointer goes up. */
export const yawn = piece({
  id: 'in_c203_2_yawn',
  name: 'A yawn, being measured',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('periwinkle'), h: size('The rule', 2.5, 1.6, 3.2, 0.05) },
  build(o, m) {
    m.toy(
      {
        name: 'the yawn',
        kind: 'once',
        secs: 3.2,
        sound: 'horn',
        says: [
          'Aaaaaaaah. Thirty-one.',
          'New record. Somebody write it— aaaah. No, now I’m doing it.',
          'He trains. Mostly on Mondays.',
          'It’s catching. Don’t look straight at it.',
        ],
      },
      () => {
        // In his dressing-gown, on the edge of his chair.
        m.part(
          'navy',
          (t) => {
            lathe(t, [p(0, 0.3), p(0.42, 0.3), p(0.52, 0.52), p(0.47, 0.8), p(0.3, 1.04), p(0, 1.08)], 16);
            for (const s of [-1, 1])
              pipe(
                t,
                bend([s * 0.38, 0.88, 0], [s * 0.62, 0.62, -0.1], [s * 0.36, 0.5, -0.44], 4),
                [0.14, 0.13, 0.12, 0.115],
                8,
              );
          },
          { gloss: 0.1 },
        );
        m.part(
          'snow',
          (t) => {
            for (let i = 0; i < 9; i++) {
              const a = (i / 9) * TAU;
              ball(t, cos(a) * 0.49, 0.5 + (i % 3) * 0.14, sin(a) * 0.49, 0.035, 1, 6, 3);
            }
          },
          flat,
        );
        m.part(
          o.skin,
          (t) => {
            for (const s of [-1, 1]) {
              pipe(
                t,
                [v(s * 0.24, 0.42, -0.2), v(s * 0.26, 0.4, -0.52), v(s * 0.26, 0.12, -0.55)],
                [0.17, 0.155, 0.14],
                9,
              );
              ball(t, s * 0.33, 0.51, -0.5, 0.105, 0.9, 8, 5);
            }
          },
          { gloss: 0.4 },
        );
        m.part(
          'tomato',
          (t) => {
            for (const s of [-1, 1]) soft(t, s * 0.26 - 0.15, s * 0.26 + 0.15, 0, 0.13, -0.78, -0.42, 0.06);
          },
          { gloss: 0.1 },
        );
        // Lower jaw and tongue stay; the rest of his head goes back.
        m.part(
          o.skin,
          (t) => {
            ball(t, 0, 1.17, -0.02, 0.34, 0.8, 14, 8);
            soft(t, -0.32, 0.32, 1.0, 1.2, -0.68, 0.0, 0.095);
          },
          { gloss: 0.4 },
        );
        m.part('jam', (t) => soft(t, -0.27, 0.27, 1.17, 1.215, -0.62, -0.02, 0.02), satin);
        m.part('flamingo', (t) => soft(t, -0.16, 0.16, 1.19, 1.245, -0.56, -0.1, 0.025), shiny);
        m.part(
          'ivory',
          (t) => {
            for (const s of [-1, 1]) drum(t, s * 0.21, -0.55, 1.18, 1.31, 0.05, 8, 0.02, 0.04);
          },
          satin,
        );
        m.move({ k: 'open', axis: [1, 0, 0], at: [0, 1.25, 0.06], by: 0.85 }, () => {
          m.part(
            o.skin,
            (t) => {
              soft(t, -0.35, 0.35, 1.22, 1.5, -0.76, 0.02, 0.12);
              ball(t, 0, 1.42, 0.02, 0.34, 0.86, 14, 8);
              for (const s of [-1, 1]) {
                ball(t, s * 0.27, 1.66, 0.1, 0.085, 1, 8, 5);
                ball(t, s * 0.18, 1.62, -0.12, 0.1, 1, 9, 5);
                ball(t, s * 0.17, 1.5, -0.66, 0.08, 0.8, 8, 4);
              }
            },
            { gloss: 0.4 },
          );
          m.part('jam', (t) => soft(t, -0.29, 0.29, 1.205, 1.24, -0.7, -0.02, 0.015), satin);
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) {
                ball(t, s * 0.17, 1.545, -0.725, 0.03, 0.8, 7, 4);
                soft(t, s * 0.18 - 0.05, s * 0.18 + 0.05, 1.625, 1.645, -0.22, -0.19, 0.006);
              }
            },
            shiny,
          );
          m.part(
            'tomato',
            (t) => {
              lathe(t, [p(0.27, 1.68), p(0.25, 1.76), p(0.12, 1.96), p(0.05, 2.0)], 12, 0, 0.12);
              pipe(t, bend([0, 1.96, 0.12], [0.1, 2.16, 0.12], [0.34, 1.86, 0.12], 4), [0.08, 0.06, 0.03], 7);
            },
            { gloss: 0.1 },
          );
          m.part(
            'snow',
            (t) => {
              hoop(t, 0, 1.69, 0.12, 0.27, 0.055, 14, 6);
              ball(t, 0.35, 1.8, 0.12, 0.075, 1, 8, 5);
            },
            matt,
          );
        });
        // The rule beside him, and the pointer.
        m.at({ at: [-0.72, 0, -0.3] }, () => {
          m.part('sunflower', (t) => soft(t, -0.11, 0.11, 0, o.h, -0.03, 0.03, 0.01), { gloss: 0.6 });
          m.part(
            'ink',
            (t) => {
              marks(t, o.h - 0.2, 0.14, (a, b) => v(-0.11 + b, o.h / 2 + a, -0.034), [0, 0, -1], 0.08);
            },
            flat,
          );
          m.part('walnut', (t) => soft(t, -0.26, 0.26, 0, 0.07, -0.2, 0.2, 0.02), satin);
          m.move({ k: 'open', way: [0, 0.78, 0] }, () =>
            m.part(
              'tomato',
              (t) => {
                soft(t, -0.17, 0.17, 1.38, 1.48, -0.07, 0.06, 0.03);
                board(t, [p(0.16, 1.5), p(0.44, 1.43), p(0.16, 1.36)], -0.03, 0.05);
              },
              shiny,
            ),
          );
        });
        for (const [i, s] of [0.1, 0.15, 0.21].entries())
          appears(m, [0.5 + i * 0.12, 1.9 + i * 0.2, -0.1], () =>
            m.move({ k: 'bob', way: [0, 0.1, 0], every: 1.3, phase: i / 3 }, () =>
              m.part(
                'lagoon',
                (t) => {
                  const [x, y] = [0.5 + i * 0.2, 1.75 + i * 0.28];
                  pipe(
                    t,
                    [
                      v(x + s, y + s, -0.2),
                      v(x - s, y + s, -0.2),
                      v(x + s, y - s, -0.2),
                      v(x - s, y - s, -0.2),
                    ],
                    s * 0.24,
                    5,
                  );
                },
                { glow: 0.6, casts: false },
              ),
            ),
          );
      },
    );
    m.solidRound(0, -0.05, 0.52, 1.9);
    m.solid(-0.95, -0.55, -0.5, -0.1, 2.4);
    m.place([0.35, 0, -1.35], 'work', 'work', 180);
  },
});

/** The doorframe with everybody's heights on it. The boss is on it twice: as he is, and as he would like to be. */
export const heights = piece({
  id: 'in_c203_2_heights',
  name: 'Everybody’s heights',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { h: size('Height', 2.5, 2, 3, 0.05) },
  build(o, m) {
    m.part(
      'snow',
      (t) => {
        soft(t, -0.62, 0.62, 0, o.h, -0.07, 0, 0.02);
      },
      satin,
    );
    m.part('sunflower', (t) => soft(t, 0.4, 0.62, 0, o.h, -0.1, 0, 0.02), { gloss: 0.6 });
    m.part(
      'ink',
      (t) => {
        marks(t, o.h - 0.1, 0.17, (a, b) => v(0.62 - b, o.h / 2 + a, -0.104), [0, 0, -1], 0.08);
      },
      flat,
    );
    // Lines, and beside each a face: a mouse, a hen, a tall somebody.
    const who: [number, string, string][] = [
      [0.24, 'mist', 'icing'],
      [0.52, 'tomato', 'snow'],
      [0.78, 'ginger', 'biscuit'],
      [1.34, 'plum', 'biscuit'],
      [1.62, 'teal', 'crust'],
      [2.32, 'honey', 'choc'],
    ];
    for (const [y, c, f] of who) {
      m.part(
        c,
        (t) => {
          box(t, -0.3, 0.38, y - 0.012, y + 0.012, -0.076, -0.07, ['z+']);
          board(t, round(12, 0.085, -0.42, y), -0.09, 0.02);
        },
        flat,
      );
      m.part(f, (t) => ball(t, -0.42, y - 0.01, -0.085, 0.055, 1, 8, 5), { casts: false });
    }
    m.part(
      'tomato',
      (t) => {
        for (const [y, w] of [
          [0.99, 0.016],
          [1.98, 0.03],
        ] as const)
          box(t, -0.3, 0.38, y - w, y + w, -0.08, -0.07, ['z+']);
      },
      flat,
    );
    m.part(
      'gold',
      (t) => {
        for (const [y, s] of [
          [0.99, 0.6],
          [1.98, 1.2],
        ] as const)
          board(
            t,
            [
              p(-0.52, -0.06),
              p(-0.3, -0.06),
              p(-0.28, 0.08),
              p(-0.36, 0.01),
              p(-0.41, 0.1),
              p(-0.46, 0.01),
              p(-0.54, 0.08),
            ].map(([a, b]) => p(-0.41 + (a + 0.41) * s, y + b * s)),
            -0.1,
            0.03,
            0.006,
          );
      },
      shiny,
    );
    m.toy(
      {
        name: 'the boss',
        kind: 'once',
        secs: 2.4,
        sound: 'boing',
        says: [
          'The top one’s right. The other one was a cold day.',
          'One metre ninety-eight. In the hat. In the air.',
          'Write it down. Quickly. QUICKLY.',
          'I’m not standing on anything. I’m standing on my work.',
        ],
      },
      () => {
        m.at({ at: [-0.08, 0, -0.42] }, () => {
          m.part('tomato', (t) => soft(t, -0.27, 0.27, 0, 0.1, -0.2, 0.2, 0.02), satin);
          m.part('teal', (t) => soft(t, -0.24, 0.25, 0.1, 0.18, -0.19, 0.19, 0.02), satin);
          m.part('sunflower', (t) => soft(t, -0.26, 0.24, 0.18, 0.28, -0.18, 0.2, 0.02), satin);
          m.move({ k: 'bob', way: [0, 0.34, 0], every: 0.6 }, () =>
            m.at({ at: [0, 0.28, 0], scale: 0.92 }, () =>
              folk(m, {
                c: 'crust',
                belly: 'cream2',
                ear: 'small',
                muzzle: 'cream2',
                arms: 'down',
                fat: 1.3,
                head: () => hat(m, 'ink', 'tomato', 0.17, 0.2, 0.42, 0.14),
                body: () =>
                  m.part(
                    'tomato',
                    (t) =>
                      board(
                        t,
                        [p(-0.03, 0.5), p(0.03, 0.5), p(0.05, 0.27), p(0, 0.2), p(-0.05, 0.27)],
                        -0.27,
                        0.05,
                        0.01,
                      ),
                    satin,
                  ),
              }),
            ),
          );
        });
      },
    );
    m.solid(-0.62, 0.62, -0.62, 0, 1.6);
    m.place([0.1, 0, -1.3], 'watch', 'stand', 180);
  },
});

/** One duck, in callipers. It is one duck. */
export const oneDuck = piece({
  id: 'in_c203_2_duck',
  name: 'Duck in callipers',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('two') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        soft(t, -0.95, 0.95, 0.62, 0.72, -0.42, 0.42, 0.04);
        for (const s of [-1, 1]) soft(t, s * 0.7 - 0.12, s * 0.7 + 0.12, 0, 0.64, -0.34, 0.34, 0.03);
      },
      satin,
    );
    m.toy(
      {
        name: 'the duck',
        kind: 'once',
        secs: 2.4,
        sound: 'quack',
        says: [
          'One duck.',
          'Still one duck.',
          'One duck, plus one quack.',
          'It’s exactly as long as a duck.',
        ],
      },
      () => {
        m.at({ at: [0.12, 0.72, 0.04], deg: 90 }, () =>
          m.move({ k: 'bob', way: [0, 0.1, 0], every: 0.4 }, () => duck(m, 0.62)),
        );
        m.part(
          'chrome',
          (t) => {
            soft(t, -0.62, 0.78, 0.735, 0.78, 0.36, 0.44, 0.01);
          },
          shiny,
        );
        m.part(
          'ink',
          (t) => marks(t, 1.3, 0.05, (a, b) => v(a + 0.08, 0.784, 0.44 - b), [0, 1, 0], 0.065),
          flat,
        );
        m.part(
          'chrome',
          (t) => board(t, [p(-0.62, 0.74), p(-0.5, 0.74), p(-0.42, 1.24), p(-0.56, 1.24)], 0.3, 0.1, 0.02),
          shiny,
        );
        m.move({ k: 'bob', way: [0.16, 0, 0], every: 0.6 }, () =>
          m.part(
            'chrome',
            (t) => {
              board(t, [p(0.62, 0.74), p(0.76, 0.74), p(0.7, 1.24), p(0.56, 1.24)], 0.3, 0.1, 0.02);
              soft(t, 0.56, 0.82, 0.72, 0.84, 0.33, 0.47, 0.02);
            },
            shiny,
          ),
        );
        // The result: 1.
        appears(m, [0.1, 1.5, 0], () => {
          m.part('snow', (t) => soft(t, -0.12, 0.36, 1.52, 2.02, -0.03, 0.03, 0.05), satin);
          m.part(
            'tomato',
            (t) => figure(t, 1, 0.36, (r, u) => v(0.04 - r, 1.77 + u, -0.034), [0, 0, -1]),
            flat,
          );
        });
      },
    );
    m.at({ at: [0, 0, 0.82] }, () => swivel(m, 'tomato'));
    m.solid(-0.95, 0.95, -0.42, 0.42, 0.75);
    m.place([0, 0.47, 0.78], 'work', 'sit', 0);
  },
});

/** Tuesday, with a rule along the bottom. It is longer than Monday. */
export const week = piece({
  id: 'in_c203_2_week',
  name: 'The week, measured',
  shelf: 'walls',
  zero: 'wall',
  params: { s: size('How big', 1, 0.6, 1.6, 0.05) },
  build(o, m) {
    const cs = ['coral', 'tomato', 'lagoon', 'sunflower', 'plum'];
    const ls = [0.8, 2.75, 0.95, 0.85, 0.42];
    m.toy(
      {
        name: 'Tuesday',
        kind: 'once',
        secs: 2.4,
        sound: 'cuckoo',
        says: [
          'Monday: fine. Tuesday: too long.',
          'We’ve checked Tuesday twice. It took all of Wednesday.',
          'Friday’s only this big. Somebody’s been at it.',
        ],
      },
      () => {
        cs.forEach((c, i) => {
          const y = (2 - i) * 0.3 * o.s;
          const l = ls[i]! * o.s;
          const x = 1.35 * o.s;
          const bar = () =>
            m.part(c, (t) => soft(t, x - l, x, y - 0.115 * o.s, y + 0.115 * o.s, -0.07, 0, 0.02), satin);
          if (i === 1) m.move({ k: 'open', way: [-0.34 * o.s, 0, 0] }, bar);
          else bar();
          m.part('snow', (t) => board(t, round(14, 0.13 * o.s, x + 0.2 * o.s, y), -0.05, 0.05, 0.01), satin);
          m.part(
            'ink',
            (t) => figure(t, i + 1, 0.16 * o.s, (r, u) => v(x + 0.2 * o.s - r, y + u, -0.055), [0, 0, -1]),
            flat,
          );
        });
      },
    );
    m.part('ink', (t) => box(t, 1.35 * o.s, 1.37 * o.s, -0.8 * o.s, 0.8 * o.s, -0.02, 0, ['z+']), flat);
  },
});

/** Half a circle for a table, with its degrees on; and a race on it that began last week. */
export const protractor = piece({
  id: 'in_c203_2_protractor',
  name: 'Protractor table',
  shelf: 'tables',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How big', 1.05, 0.7, 1.6, 0.05) },
  build(o, m) {
    const r = o.r;
    const half = (k: number, y: number) =>
      Array.from({ length: 17 }, (_, i) =>
        v(cos((i / 16) * 3.1416) * k, y, sin((i / 16) * 3.1416) * k - r * 0.45),
      );
    m.part(
      'ice',
      (t) => {
        facing(t, half(r, 0.74), [0, 1, 0]);
        facing(t, half(r, 0.68), [0, -1, 0]);
        const [a, b] = [half(r, 0.68), half(r, 0.74)];
        for (let i = 0; i < 16; i++)
          facing(t, [a[i]!, a[i + 1]!, b[i + 1]!, b[i]!], [a[i]![0], 0, a[i]![2] + r * 0.45]);
        facing(t, [a[0]!, a[16]!, b[16]!, b[0]!], [0, 0, -1]);
      },
      shiny,
    );
    m.part(
      'lagoon',
      (t) => {
        for (let i = 1; i < 24; i++) {
          const a = (i / 24) * 3.1416;
          const [c, s] = [cos(a), sin(a)];
          const k = i % 4 ? 0.9 : 0.8;
          const w = 0.009;
          facing(
            t,
            [
              v(c * r * k - s * w, 0.744, s * r * k + c * w - r * 0.45),
              v(c * r * k + s * w, 0.744, s * r * k - c * w - r * 0.45),
              v(c * r * 0.98 + s * w, 0.744, s * r * 0.98 - c * w - r * 0.45),
              v(c * r * 0.98 - s * w, 0.744, s * r * 0.98 + c * w - r * 0.45),
            ],
            [0, 1, 0],
          );
        }
      },
      flat,
    );
    m.part(
      'navy',
      (t) => {
        drum(t, 0, 0, 0, 0.05, 0.3, 14, 0.015);
        pipe(t, [v(0, 0.04, 0), v(0, 0.69, 0)], 0.06, 8);
      },
      satin,
    );
    m.toy(
      {
        name: 'the snail',
        kind: 'once',
        secs: 4,
        sound: 'cheer',
        says: [
          'Day four. He’s in the lead.',
          'He’s the only one in it. He’s still nervous.',
          'Two centimetres! Two whole ones! Get the tape!',
        ],
      },
      () => {
        m.part(
          'tomato',
          (t) => {
            box(t, 0.55, 0.57, 0.745, 0.75, -0.3, 0.05, ['y-']);
            box(t, -0.6, -0.55, 0.745, 0.75, -0.3, 0.05, ['y-']);
          },
          flat,
        );
        m.move({ k: 'open', way: [-0.12, 0, 0] }, () =>
          m.at({ at: [0.3, 0.745, -0.12], scale: 1.5 }, () => {
            m.part(
              'butter',
              (t) => {
                pipe(
                  t,
                  [v(0.14, 0.012, 0), v(0.05, 0.02, 0), v(-0.07, 0.03, 0), v(-0.11, 0.08, 0)],
                  [0.008, 0.028, 0.03, 0.028],
                  7,
                );
                for (const s of [-1, 1])
                  pipe(t, [v(-0.11, 0.09, s * 0.012), v(-0.135, 0.14, s * 0.02)], 0.006, 4);
              },
              shiny,
            );
            m.part(
              'coral',
              (t) => {
                pipe(t, [v(0.02, 0.085, -0.032), v(0.02, 0.085, 0.032)], 0.066, 12);
              },
              shiny,
            );
            m.part(
              'snow',
              (t) => {
                for (const s of [-1, 1])
                  facing(
                    t,
                    round(10, 0.035, 0.02, 0.085).map(([x, y]) => v(x, y, s * 0.034)),
                    [0, 0, s],
                  );
              },
              flat,
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, -0.136, 0.145, s * 0.021, 0.01, 1, 5, 3);
              },
              shiny,
            );
          }),
        );
        m.at({ at: [-0.72, 0.745, 0.12], deg: 40, scale: 1.1 }, () => {
          mouse(m, 'mist');
          m.part(
            'tomato',
            (t) => {
              pipe(t, [v(0.09, 0.02, -0.1), v(0.09, 0.42, -0.1)], 0.008, 4);
            },
            satin,
          );
        });
        m.move({ k: 'swing', axis: [0, 0, 1], at: [-0.75, 1.1, 0], by: 0.2, every: 0.5 }, () =>
          m.part('snow', (t) => box(t, -0.72, -0.44, 1.05, 1.24, -0.02, 0.0)),
        );
      },
    );
    m.solidRound(0, r * 0.02, r * 0.55, 0.8);
    m.place([0.1, 0, -r * 0.45 - 0.6], 'watch', 'stand', 180);
  },
});

/** A set square for a lean-to of files. */
export const square = piece({
  id: 'in_c203_2_square',
  name: 'Set square',
  shelf: 'walls',
  zero: 'wall',
  params: { s: size('How big', 1.7, 0.6, 2.6, 0.05), skin: skin('coral'), n: count('Turned', 0, 0, 1) },
  build(o, m) {
    const s = o.s;
    const k = o.n ? -1 : 1;
    m.part(
      o.skin,
      (t) => {
        const [a, b, c] = [p(0, 0), p(k * s, 0), p(0, s)];
        const q = 0.2;
        const [d, e, f] = [p(k * s * q, s * q * 0.8), p(k * s * 0.52, s * q * 0.8), p(k * s * q, s * 0.52)];
        for (const [i, j] of [
          [0, 1],
          [1, 2],
          [2, 0],
        ] as const) {
          const [o1, o2, i1, i2] = [[a, b, c][i]!, [a, b, c][j]!, [d, e, f][i]!, [d, e, f][j]!];
          board(t, [o1, o2, i2, i1], -0.05, 0.05);
        }
      },
      { gloss: 0.9 },
    );
    m.part(
      'ink',
      (t) => {
        for (let i = 1; i < s * 16; i++)
          facing(
            t,
            [
              v(k * i * 0.06 - 0.005, 0.01, -0.055),
              v(k * i * 0.06 + 0.005, 0.01, -0.055),
              v(k * i * 0.06 + 0.005, i % 5 ? 0.06 : 0.11, -0.055),
              v(k * i * 0.06 - 0.005, i % 5 ? 0.06 : 0.11, -0.055),
            ],
            [0, 0, -1],
          );
      },
      flat,
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C203-2',
  name: 'Ruler tower',
  w: 10.8,
  d: 8,
  h: 3.8,
  dim: 0.25,
  floor: 'carpet',
  paper: 'plain',
  paint: {
    wall: 'honey',
    wall2: 'cream',
    floor: 'periwinkle',
    floor2: 'navy',
    trim: 'snow',
    wood: 'larch',
    one: 'tomato',
    two: 'navy',
    three: 'coral',
  },
  says: [
    'You’re one and a half metres. Sorry. I can’t stop.',
    'It’s about that long. No. THAT long.',
    'Measure twice, biscuit once.',
    'The lift’s eleven seconds. The stairs are Thursday.',
    'We don’t say “a bit”. We say how many bits.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.7, h: 2.5, glass: true, c: 'navy' },
    { kind: 'window', wall: 'front', along: 3, w: 2.4, h: 1.9, up: 0.6, bars: 'middle' },
    { kind: 'window', wall: 'front', along: -3, w: 2.4, h: 1.9, up: 0.6, bars: 'middle' },
    {
      kind: 'window',
      wall: 'left',
      along: -0.6,
      w: 2.6,
      h: 1.4,
      up: 1.3,
      top: 'arch',
      bars: 'grid',
      c: 'snow',
    },
  ],
  pieces: [
    { p: 'in_c203_2_rule', at: [0, 0, -0.35], deg: -9, o: { w: 9.5, d: 1.7 } },
    { p: 'in_c203_2_pencil', at: [4.9, 0, 3.5], o: { h: 3.75, skin: 'tomato' } },
    { p: 'in_c203_2_pencil', at: [0.75, 0, 3.5], o: { h: 3.75, skin: 'lagoon' } },
    { p: 'in_c203_2_pencil', at: [-4.9, 0, 3.5], o: { h: 3.75, skin: 'coral' } },
    { p: 'in_c203_2_heights', wall: ['back', 1.95] },
    { p: 'in_c203_2_week', wall: ['back', -2.95, 2.85], o: { s: 1.05 } },
    { p: 'in_c203_2_yawn', at: [2.75, 0, 1.95], deg: 14 },
    { p: 'in_c203_2_tape', at: [-0.6, 0, -2.2], deg: -7, o: { l: 3 } },
    { p: 'in_c203_2_duck', at: [-3.55, 0, 1.2], deg: 18, o: { skin: 'navy' } },
    { p: 'in_c203_2_protractor', at: [3.6, 0, -1.9], deg: -18, o: { r: 1.1 } },
    { p: 'in_c203_2_square', wall: ['left', 2.5, 0.12], o: { s: 1.5, skin: 'coral' } },
    { p: 'in_tower_lamp', at: [2.9, 0, 0.1], o: { drop: 0.35, skin: 'tomato', power: 1.9 } },
    { p: 'in_tower_lamp', at: [-2.9, 0, 0.1], o: { drop: 0.35, skin: 'tomato', power: 1.9 } },
    { p: 'in_doormat', at: [0, 0, -3.6], o: { w: 1.4, skin: 'tomato' } },
  ],
};
export default room;
