import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  board,
  cos,
  drum,
  facing,
  heart,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  star,
  v,
  type P2,
  type V3,
} from '../../../../inside/shapes';
import { catSitting } from '../../../kit/shelves/insideHome';
import {
  shiny,
  satin,
  matt,
  flat,
  lit,
  glass,
  SIDES,
  egg,
  rod,
  plate,
  mat,
  appears,
  someone,
  eyes,
  facing2,
  mouse,
  townie,
} from './_works-three';

/** The light lab: one white beam in, seven ducks out; and a very small mouse with a very large shadow. */

const SEVEN = ['tomato', 'marigold', 'sunflower', 'leaf', 'teal', 'blue', 'plum'];
const RAYS = ['red', 'flame', 'neonyellow', 'neongreen', 'neonblue', 'blue', 'plum'];

/** The beam, the glass, and what comes out of it: a duck for every colour. They were all white this morning. */
export const prism = piece({
  id: 'in_i223_prism',
  name: 'The prism, and seven ducks',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    from: size('The lamp is this far left', 3.6, 1.5, 6, 0.1),
    to: size('The ducks this far right', 4.2, 2, 6, 0.1),
    fan: size('How far apart they sit', 0.72, 0.4, 1, 0.02),
  },
  build(o, m) {
    const Y = 1.35;
    // The glass, on its stand.
    m.part(
      'gunmetal',
      (t) => {
        drum(t, 0, 0, 0, 0.12, 0.62, 24, 0.03);
        pipe(t, [v(0, 0.1, 0), v(0, Y - 0.52, 0)], [0.16, 0.12], 12);
        soft(t, -0.62, 0.62, Y - 0.55, Y - 0.46, -0.5, 0.5, 0.03);
      },
      satin,
    );
    m.solidRound(0, 0, 0.6, 2.2);
    const tri = [p(-0.58, Y - 0.46), p(0.58, Y - 0.46), p(0, Y + 0.6)];
    m.part('ice', (t) => board(t, tri, -0.42, 0.84, 0.03), { ...glass, glow: 0.2 });
    m.part(
      'paper',
      (t) => {
        for (const z of [-0.425, 0.425])
          tri.forEach((a, i) =>
            rod(t, v(a[0], a[1], z), v(tri[(i + 1) % 3]![0], tri[(i + 1) % 3]![1], z), 0.018, 4),
          );
        for (const a of tri) rod(t, v(a[0], a[1], -0.42), v(a[0], a[1], 0.42), 0.018, 4);
      },
      { ...lit, glow: 0.6 },
    );
    // The lamp it comes from.
    m.at({ at: [o.from, 0, 0] }, () => {
      m.part(
        'gunmetal',
        (t) => {
          for (const [x, z] of [
            [0.3, 0],
            [-0.2, 0.3],
            [-0.2, -0.3],
          ] as const)
            rod(t, v(0, Y - 0.2, 0), v(x, 0, z), 0.035, 6);
        },
        satin,
      );
      m.part(
        'sunflower',
        (t) => {
          soft(t, -0.3, 0.42, Y - 0.27, Y + 0.27, -0.27, 0.27, 0.07);
          pipe(t, [v(-0.28, Y, 0), v(-0.46, Y, 0)], [0.17, 0.23], 14);
        },
        shiny,
      );
      m.part(
        'ink',
        (t) => {
          for (let i = 0; i < 3; i++)
            soft(t, 0.0 + i * 0.12, 0.05 + i * 0.12, Y + 0.26, Y + 0.285, -0.16, 0.16, 0.005);
        },
        flat,
      );
      m.solidRound(0, 0, 0.35, 1.7);
    });
    const spread = (i: number): number => (3 - i) * o.fan;
    m.toy(
      {
        name: 'white light',
        on: true,
        sound: 'chime',
        says: [
          'White goes in. Everybody comes out.',
          'They were all white this morning.',
          'It’s all in there. You just have to ask it nicely.',
          'Off. Now nobody’s anything.',
        ],
      },
      () => {
        m.part(
          'paper',
          (t) => {
            pipe(t, [v(o.from - 0.47, Y, 0), v(0.28, Y, 0)], [0.1, 0.07], 8);
          },
          lit,
        );
        m.part('paper', (t) => pipe(t, [v(o.from - 0.47, Y, 0), v(0.28, Y, 0)], 0.17, 9), {
          clear: true,
          glow: 0.6,
          casts: false,
        });
        m.lamp([o.from * 0.5, Y + 0.5, -0.5], 'paper', 0.9, 3.5);
        SEVEN.forEach((_, i) =>
          m.part(
            RAYS[i]!,
            (t) => {
              const [y0, z0] = [Y + 0.1 - i * 0.03, (3 - i) * 0.05];
              const [x1, y1, z1] = [-o.to + 0.24, 0.52, spread(i)];
              facing2(t, [
                v(-0.25, y0 + 0.03, z0 - 0.03),
                v(-0.25, y0 + 0.03, z0 + 0.03),
                v(x1, y1 + 0.05, z1 + o.fan * 0.3),
                v(x1, y1 + 0.05, z1 - o.fan * 0.3),
              ]);
              facing2(t, [
                v(-0.25, y0 - 0.02, z0 + 0.03),
                v(-0.25, y0 - 0.02, z0 - 0.03),
                v(x1, y1, z1 - o.fan * 0.3),
                v(x1, y1, z1 + o.fan * 0.3),
              ]);
            },
            { ...lit, crease: 80 },
          ),
        );
        m.lamp([-o.to * 0.6, 1.5, 1.1], 'neonpink', 0.8, 3.2);
        m.lamp([-o.to * 0.6, 1.5, -1.1], 'neonblue', 0.9, 3.2);
      },
    );
    // A shelf of ducks.
    m.part(
      'snow',
      (t) => soft(t, -o.to - 0.32, -o.to + 0.3, 0, 0.26, -o.fan * 3.6, o.fan * 3.6, 0.05, true),
      satin,
    );
    m.solid(-o.to - 0.35, -o.to + 0.32, -o.fan * 3.6, o.fan * 3.6, 0.9);
    SEVEN.forEach((c, i) =>
      m.toy(
        {
          name: 'duck',
          kind: 'once',
          secs: 0.8,
          sound: 'quack',
          note: [0, 2, 4, 5, 7, 9, 11][i]!,
          says: [
            'Quack.',
            'He was white this morning.',
            'She’d like to swap with the yellow one. They all would.',
          ],
        },
        () =>
          m.move({ k: 'bob', way: [0, 0.14, 0], every: 0.4 }, () =>
            m.at({ at: [-o.to, 0.26, spread(i)], deg: -38, scale: 0.78 }, () => {
              m.part(
                c,
                (t) => {
                  egg(t, 0, 0.2, 0.05, 0.24, 0.2, 0.33, 12, 7);
                  ball(t, 0, 0.5, -0.12, 0.19, 1, 12, 7);
                  pipe(t, [v(0, 0.28, 0.3), v(0, 0.42, 0.45)], [0.1, 0.02], 6);
                },
                { gloss: 0.8 },
              );
              m.part('snow', (t) => egg(t, 0, 0.46, -0.32, 0.1, 0.032, 0.1, 8, 4), shiny);
              eyes(m, 0, 0.57, -0.27, 0.08, 0.042);
            }),
          ),
      ),
    );
    m.place([0.3, 0, -1.15], 'work', 'work', 170);
  },
});

/** A white cat under three lamps. What colour is she? It depends who is asking. */
export const cat = piece({
  id: 'in_i223_cat',
  name: 'White cat, three lamps',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { s: size('How big', 1, 0.7, 1.5, 0.05) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part(
        'snow',
        (t) => {
          drum(t, 0, 0, 0, 0.5, 0.56, 26, 0.04);
          // A sheet behind her, as for a photograph.
          const N = 10;
          for (let i = 0; i < N; i++) {
            const at = (k: number, x: number): V3 =>
              v(
                x * 1.35,
                k < 0.3 ? 0.02 : (k - 0.3) * 3.0,
                k < 0.3 ? 0.5 + k * 1.2 : 0.86 + (k - 0.3) * 0.05,
              );
            facing(t, [at(i / N, -1), at(i / N, 1), at((i + 1) / N, 1), at((i + 1) / N, -1)], [0, 0.5, -1]);
          }
        },
        matt,
      );
      m.part(
        'gunmetal',
        (t) => {
          for (const s of SIDES) rod(t, v(s * 1.42, 0, 0.9), v(s * 1.42, 2.15, 0.9), 0.035, 6);
          rod(t, v(-1.42, 2.12, 0.9), v(1.42, 2.12, 0.9), 0.035, 6);
        },
        satin,
      );
      m.place([-1.75, 0, -0.75], 'work', 'work', 120);
      m.solid(-1.45, 1.45, -0.5, 0.95, 1.6);
      m.at({ at: [0, 0.5, 0.05], scale: 2 }, () => catSitting(m, 'dalmatian'));
      const lamps: [number, string, string, string, string[]][] = [
        [1.05, 'neonpink', 'tomato', 'red lamp', ['Now she’s a red cat.', 'She doesn’t feel any different.']],
        [
          0,
          'neongreen',
          'leaf',
          'green lamp',
          ['Now she’s a green cat. She’s not sure about it.', 'Red AND green? Go on. Try it.'],
        ],
        [
          -1.05,
          'neonblue',
          'blue',
          'blue lamp',
          ['A blue cat. Very expensive.', 'All three: and she’s white again. She was right all along.'],
        ],
      ];
      lamps.forEach(([x, c, hood, name, says], i) =>
        m.toy({ name, sound: 'click', note: i * 4, says, on: i === 0 }, () => {
          m.at({ at: [x, 0, -1.35 - (x === 0 ? 0.25 : 0)] }, () => {
            m.part(
              'gunmetal',
              (t) => {
                drum(t, 0, 0, 0, 0.05, 0.2, 14, 0.015);
                rod(t, v(0, 0.03, 0), v(0, 0.3, 0), 0.03, 6);
              },
              satin,
            );
            m.at({ at: [0, 0.4, 0], lean: 16, deg: x * -34 }, () => {
              m.part(hood, (t) => pipe(t, [v(0, 0, -0.16), v(0, 0, 0.14)], [0.12, 0.19], 14), shiny);
              m.part(c, (t) => plate(t, 0, 0, 0.17, 0.165, 0.02, 14), { ...lit, glow: 0.35 });
              appears(m, [0, 0, 0.2], () => {
                m.part(c, (t) => ball(t, 0, 0, 0.16, 0.16, 1, 11, 6), lit);
                m.part(c, (t) => pipe(t, [v(0, 0, 0.2), v(0, 0.06, 1.15)], [0.15, 0.4], 14), {
                  clear: true,
                  glow: 0.8,
                  casts: false,
                });
              });
            });
          });
          m.lamp([x * 0.55, 1.25, -0.75], c, 2.4, 2.6);
        }),
      );
    });
  },
});

/** A mouse in front of a lamp. She has never looked round. */
export const shadow = piece({
  id: 'in_i223_shadow',
  name: 'Mouse, and her shadow',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { h: size('How big it gets', 2.7, 1.5, 3.4, 0.1), wall: skin('butter', 'The lit wall') },
  build(o, m) {
    const h = o.h;
    m.part(o.wall, (t) => board(t, round(34, 1.62, 0, 1.72, 0.97), -0.03, 0.02), {
      glow: 0.55,
      casts: false,
      crease: 0,
    });
    m.toy(
      {
        name: 'small mouse, large shadow',
        kind: 'once',
        secs: 2.4,
        sound: 'roar',
        says: [
          'ROAR. …Who said that?',
          'She thinks we’re all scared of her. We let her.',
          'She’s never looked round. Don’t tell her.',
          'Squeak. (It’s how you say it.)',
        ],
      },
      () => {
        // A lion, by the look of it.
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.2, 0], by: 0.07, every: 0.8 }, () =>
          m.part(
            'ink',
            (t) => {
              const s = h / 2.7;
              board(t, star(18, 0.86 * s, 0.68 * s, 0, 1.85 * s), -0.06, 0.02);
              board(t, round(16, 0.62 * s, 0, 0.75 * s, 1.05), -0.06, 0.02);
              for (const k of SIDES) {
                board(t, round(10, 0.17 * s, k * 0.5 * s, 2.42 * s), -0.06, 0.02);
                pipe(
                  t,
                  [
                    v(k * 0.45 * s, 0.95 * s, -0.05),
                    v(k * 0.95 * s, 1.25 * s, -0.05),
                    v(k * 0.92 * s, 1.6 * s, -0.05),
                  ],
                  [0.16 * s, 0.14 * s, 0.15 * s],
                  6,
                );
                // (Paws, not claws: it is only a mouse.)
                for (const e of [-0.12, 0, 0.12])
                  board(
                    t,
                    round(8, 0.075 * s, k * 0.92 * s + e * s, (1.74 - Math.abs(e) * 0.4) * s),
                    -0.06,
                    0.02,
                  );
              }
            },
            { ...flat, gloss: 0 },
          ),
        );
        m.part(
          o.wall,
          (t) => {
            const s = h / 2.7;
            for (const k of SIDES) board(t, round(12, 0.1 * s, k * 0.24 * s, 2.0 * s), -0.075, 0.012);
            board(
              t,
              heart(0.16 * s, 0, 1.8 * s)
                .map(([x, y]) => p(x, 3.6 * s - y))
                .reverse(),
              -0.075,
              0.012,
            );
            // A roar, with one tooth in it.
            const mouth: P2[] = [p(0.4 * s, 1.68 * s)];
            for (let i = 0; i <= 8; i++)
              mouth.push(p(0.4 * s * cos((-i / 8) * Math.PI), 1.66 * s + 0.3 * s * sin((-i / 8) * Math.PI)));
            board(t, [...mouth.slice(1)].reverse(), -0.075, 0.012);
          },
          { glow: 0.8, casts: false },
        );
        m.part(
          'ink',
          (t) => {
            const s = h / 2.7;
            for (const k of SIDES) board(t, round(8, 0.045 * s, k * 0.22 * s, 2.0 * s), -0.085, 0.01);
            for (const k of SIDES)
              board(
                t,
                [
                  p(k * 0.1 * s - 0.05 * s, 1.67 * s),
                  p(k * 0.1 * s + 0.05 * s, 1.67 * s),
                  p(k * 0.1 * s, 1.56 * s),
                ].reverse(),
                -0.085,
                0.01,
              );
          },
          { ...flat, gloss: 0 },
        );
        // Her, on a pile of books.
        m.at({ at: [0, 0, -0.95] }, () => {
          m.part('teal', (t) => soft(t, -0.3, 0.3, 0, 0.12, -0.2, 0.2, 0.02), satin);
          m.part('tomato', (t) => soft(t, -0.26, 0.27, 0.12, 0.23, -0.19, 0.19, 0.02), satin);
          m.part('sunflower', (t) => soft(t, -0.27, 0.23, 0.23, 0.33, -0.17, 0.18, 0.02), satin);
          m.move({ k: 'bob', way: [0, 0.07, 0], every: 0.4 }, () =>
            m.at({ at: [0, 0.33, 0], scale: 1.55 }, () => {
              mouse(m, 'mist');
              m.part(
                'mist',
                (t) => {
                  for (const s of SIDES)
                    pipe(t, [v(s * 0.06, 0.12, -0.02), v(s * 0.13, 0.19, -0.02)], 0.02, 5);
                },
                matt,
              );
            }),
          );
        });
      },
    );
    m.solid(-0.35, 0.35, -1.2, -0.7, 0.8);
    m.at({ at: [0, 0, -1.95] }, () => {
      m.part(
        'gunmetal',
        (t) => {
          soft(t, -0.17, 0.17, 0, 0.09, -0.13, 0.13, 0.02);
          pipe(t, [v(0, 0.2, -0.12), v(0, 0.22, 0.12)], [0.1, 0.14], 12);
        },
        satin,
      );
      m.part('bulb', (t) => plate(t, 0, 0.215, 0.14, 0.12, 0.02, 12), lit);
      m.solidRound(0, 0, 0.2, 0.4);
      m.lamp([0, 0.9, 0.7], 'bulb', 1.2, 3.5);
    });
  },
});

/** Somebody at a desk, on whom it is about to dawn. */
export const idea = piece({
  id: 'in_i223_idea',
  name: 'Somebody having an idea',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { of: count('Who', 2, 0, 5) },
  build(o, m) {
    m.part(
      'larch',
      (t) => {
        soft(t, -0.72, 0.72, 0.62, 0.7, -0.55, 0.05, 0.03);
        for (const x of SIDES)
          for (const z of [-0.47, -0.03])
            soft(t, x * 0.62 - 0.04, x * 0.62 + 0.04, 0, 0.63, z - 0.04, z + 0.04, 0.012, true);
      },
      satin,
    );
    m.part(
      'paper',
      (t) => {
        for (const [x, z] of [
          [0.36, -0.3],
          [-0.05, -0.36],
          [-0.4, -0.2],
        ] as const)
          mat(t, x - 0.14, x + 0.14, z - 0.11, z + 0.13, 0.707);
        for (const [x, z, r] of [
          [0.95, -0.4, 0.09],
          [1.12, -0.15, 0.075],
          [0.9, 0.15, 0.085],
          [1.2, -0.55, 0.07],
          [-0.95, 0.1, 0.08],
        ] as const)
          ball(t, x, r, z, r, 0.9, 6, 4);
      },
      flat,
    );
    m.solid(-0.74, 0.74, -0.57, 0.5, 1.3);
    m.toy(
      {
        name: 'an idea',
        sound: 'bell',
        note: 12,
        says: [
          'Ping! …Lunch.',
          'I’ve got it! It’s gone.',
          'What if ducks, but MORE colours?',
          'That’s forty watts, that idea. We’ve had sixties.',
        ],
      },
      () => {
        m.part(
          'walnut',
          (t) => {
            drum(t, 0, 0.36, 0.38, 0.46, 0.25, 16, 0.02);
            for (let i = 0; i < 4; i++)
              rod(
                t,
                v(cos(i * 1.57 + 0.8) * 0.18, 0.4, 0.36 + sin(i * 1.57 + 0.8) * 0.18),
                v(cos(i * 1.57 + 0.8) * 0.24, 0, 0.36 + sin(i * 1.57 + 0.8) * 0.24),
                0.028,
                5,
              );
          },
          satin,
        );
        m.at({ at: [0, 0.09, 0.36] }, () => {
          someone(
            m,
            townie(o.of, 'coat'),
            { armL: [58, 14], armR: [128, -16], legL: [82, 5], legR: [82, -5], head: [10, 0] },
            true,
          );
        });
        m.at({ at: [0, 2.0, 0.33] }, () => {
          m.part(
            'ice',
            (t) => {
              ball(t, 0, 0.12, 0, 0.2, 1.05, 14, 9);
              pipe(t, [v(0, -0.02, 0), v(0, -0.14, 0)], [0.13, 0.085], 10);
            },
            { ...glass, glow: 0.15 },
          );
          m.part(
            'brass',
            (t) =>
              pipe(
                t,
                [v(0, -0.12, 0), v(0, -0.15, 0), v(0, -0.18, 0), v(0, -0.21, 0), v(0, -0.25, 0)],
                [0.085, 0.075, 0.085, 0.075, 0.04],
                10,
              ),
            shiny,
          );
          appears(m, [0, 0.12, 0], () => {
            m.part('neonyellow', (t) => ball(t, 0, 0.12, 0, 0.21, 1.05, 14, 9), lit);
            m.part(
              'neonyellow',
              (t) => {
                for (let i = 0; i < 7; i++) {
                  const a = -0.3 + (i / 6) * 3.74;
                  rod(
                    t,
                    v(cos(a) * 0.3, 0.12 + sin(a) * 0.3, 0),
                    v(cos(a) * 0.42, 0.12 + sin(a) * 0.42, 0),
                    0.02,
                    5,
                  );
                }
              },
              lit,
            );
          });
          m.lamp([0, 0.1, -0.35], 'neonyellow', 1.8, 4);
        });
      },
    );
  },
});

/** What is left of the dark. They keep it in a jar, because of the lights. */
export const dark = piece({
  id: 'in_i223_dark',
  name: 'A jar of dark',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1, 0.6, 1.6, 0.05) },
  build(o, m) {
    m.place([-0.9, 0, -0.35], 'watch', 'stand', 100);
    m.at({ scale: o.s }, () => {
      m.part('birch', (t) => drum(t, 0, 0, 0, 0.42, 0.36, 18, 0.03), satin);
      m.toy(
        {
          name: 'jar of dark',
          sound: 'creak',
          says: [
            'Careful. It’s all we’ve got left.',
            'It blinked.',
            'He’s not scared of the light. He just prefers it in there.',
            'Lid ON at bedtime.',
          ],
        },
        () => {
          m.part(
            'ink',
            (t) =>
              lathe(
                t,
                [p(0, 0.45), p(0.26, 0.45), p(0.29, 0.52), p(0.29, 0.95), p(0.2, 1.04), p(0, 1.04)],
                18,
              ),
            { gloss: 0 },
          );
          m.part(
            'ice',
            (t) => lathe(t, [p(0.29, 0.43), p(0.325, 0.5), p(0.325, 0.96), p(0.23, 1.07), p(0.23, 1.14)], 18),
            glass,
          );
          appears(m, [0, 0.76, -0.3], () => {
            for (const s of SIDES) {
              m.part('neonyellow', (t) => egg(t, s * 0.095, 0.77, -0.29, 0.07, 0.085, 0.03, 10, 6), lit);
              m.part('ink', (t) => egg(t, s * 0.085, 0.77, -0.318, 0.025, 0.05, 0.02, 8, 4), flat);
            }
          });
          m.move({ k: 'open', way: [0.05, 0.42, 0.05] }, () => {
            m.part(
              'walnut',
              (t) => {
                drum(t, 0, 0, 1.12, 1.26, 0.225, 16, 0.03, 0.25);
              },
              matt,
            );
          });
          for (let i = 0; i < 4; i++)
            m.move({ k: 'ride', way: [(i - 1.5) * 0.13, 0.5, 0], every: 2.2, phase: i / 4 }, () =>
              appears(m, [0, 1.15, 0], () =>
                m.part('dusk', (t) => ball(t, 0, 1.12, 0, 0.09, 1, 8, 5), { gloss: 0 }),
              ),
            );
        },
      );
    });
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I223',
  name: 'Light lab',
  w: 12.4,
  d: 7.8,
  h: 3.8,
  dim: 0.65,
  floor: 'carpet',
  paper: 'half',
  paint: { wall: 'dusk', wall2: 'plum', trim: 'snow', floor: 'dusk', floor2: 'navy', wood: 'larch' },
  says: [
    'Who had the last of the dark?',
    'I’m not green. It’s the lamp. Is it the lamp?',
    'Don’t look at it. Look at the ducks.',
    'Light’s the fastest thing there is. Then lunch.',
    'We turn it off at night and it goes home.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0.2, w: 1.5, h: 2.3, c: 'sunflower' },
    { kind: 'window', wall: 'left', along: 1.6, w: 1.1, h: 1.6, up: 1.5, bars: 'none' },
    { kind: 'window', wall: 'left', along: 0, w: 1.1, h: 1.6, up: 1.5, bars: 'none' },
    { kind: 'window', wall: 'front', along: 4, w: 1.6, h: 1.4, up: 1.1 },
    { kind: 'window', wall: 'front', along: -3.6, w: 1.6, h: 1.4, up: 1.1 },
  ],
  pieces: [
    { p: 'in_i223_prism', at: [-0.4, 0, -0.2], o: { from: 3.6, to: 4.5, fan: 0.66 } },
    { p: 'in_i223_shadow', wall: ['back', 0.3], o: { h: 2.7 } },
    { p: 'in_i223_cat', at: [3.9, 0, 2.55], deg: 10, o: { s: 0.98 } },
    { p: 'in_i223_idea', at: [-3.6, 0, 2.75], deg: -8, o: { of: 2 } },
    { p: 'in_i223_dark', at: [2.6, 0, -2.3], deg: 14, o: { s: 1.05 } },
    { p: 'in_w3_lamp', at: [4.6, 0, -1.6], o: { drop: 0.5, skin: 'sunflower', power: 1.5, reach: 5 } },
    { p: 'in_doormat', at: [0.2, 0, -3.55], o: { w: 1.4 } },
  ],
};
export default room;
