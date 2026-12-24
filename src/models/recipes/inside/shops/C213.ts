import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  drum,
  facing,
  hoop,
  lathe,
  p,
  pipe,
  sin,
  soft,
  v,
} from '../../../../inside/shapes';
import {
  appears,
  bow,
  disc,
  during,
  eyes,
  flat,
  lit,
  matt,
  offside,
  satin,
  shiny,
  smile,
  TAU,
} from './_towers';

/** The tuning fork: tap it, and everything in the room that can hum, hums. Slippers only, please. */

/** The fork. Two rings a second, along the floor and out of the door. */
export const fork = piece({
  id: 'in_c213_fork',
  name: 'The tuning fork',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 3.1, 1.6, 4, 0.05), skin: skin('steel') },
  build(o, m) {
    const h = o.h;
    m.part(
      'walnut',
      (t) => {
        drum(t, 0, 0, 0, 0.14, 0.72, 28, 0.03);
        drum(t, 0, 0, 0.13, 0.34, 0.5, 24, 0.04, 0.42);
      },
      { gloss: 0.8 },
    );
    m.part('gold', (t) => hoop(t, 0, 0.14, 0, 0.62, 0.025, 28, 5), shiny);
    m.toy(
      {
        name: 'the fork',
        kind: 'once',
        secs: 4.5,
        sound: 'chime',
        says: [
          'Hmmmmmmmmmmmmmm.',
          'That’s an A. It’s always an A. We’re very happy with it.',
          'Hold on to your tea.',
          'You can feel it in your slippers.',
          'Lovely. The teaspoons are joining in.',
        ],
      },
      () => {
        m.part(
          o.skin,
          (t) => {
            lathe(t, [p(0.15, 0.3), p(0.11, 0.5), p(0.1, h * 0.34)], 14);
            pipe(
              t,
              [
                v(-0.34, h * 0.56, 0),
                v(-0.32, h * 0.46, 0),
                v(-0.2, h * 0.39, 0),
                v(0, h * 0.36, 0),
                v(0.2, h * 0.39, 0),
                v(0.32, h * 0.46, 0),
                v(0.34, h * 0.56, 0),
              ],
              [0.12, 0.125, 0.135, 0.15, 0.135, 0.125, 0.12],
              10,
            );
            ball(t, 0, h * 0.34, 0, 0.15, 1, 12, 7);
          },
          shiny,
        );
        for (const s of [-1, 1])
          m.move(
            { k: 'swing', axis: [0, 0, 1], at: [s * 0.34, h * 0.5, 0], by: s * 0.035, every: 0.09 },
            () =>
              m.part(
                o.skin,
                (t) =>
                  pipe(
                    t,
                    [v(s * 0.34, h * 0.54, 0), v(s * 0.34, h - 0.06, 0), v(s * 0.34, h, 0)],
                    [0.12, 0.12, 0.09],
                    10,
                  ),
                shiny,
              ),
          );
        // A face on it, eyes shut, enjoying the note.
        m.part(
          'ink',
          (t) => {
            for (const s of [-1, 1])
              pipe(
                t,
                bend(
                  [s * 0.08 - 0.035, h * 0.385, -0.15],
                  [s * 0.08, h * 0.37, -0.16],
                  [s * 0.08 + 0.035, h * 0.385, -0.15],
                  3,
                ),
                0.01,
                4,
              );
            smile(t, 0, h * 0.35, -0.155, 0.1, 0.01);
          },
          flat,
        );
        offside(m, () => {
          for (let i = 0; i < 9; i++)
            for (const t0 of [0, 1.5, 3])
              during(m, t0 + i * 0.13, t0 + i * 0.13 + 0.26, () =>
                m.part(
                  i % 2 ? 'neonblue' : 'snow',
                  (t) => hoop(t, 0, 0.05, 0, 0.8 + i * 0.36, 0.03 - i * 0.0018, 36, 3),
                  lit,
                ),
              );
          for (let i = 0; i < 6; i++)
            for (const s of [-1, 1])
              during(m, i * 0.75, i * 0.75 + 0.5, () =>
                m.part(
                  'neonblue',
                  (t) => {
                    for (const k of [0.34, 0.52])
                      pipe(
                        t,
                        Array.from({ length: 6 }, (_, j) => {
                          const a = (j / 5 - 0.5) * 1.5;
                          return v(s * (0.42 + cos(a) * k), h * 0.86 + sin(a) * k, 0);
                        }),
                        0.022,
                        4,
                      );
                  },
                  lit,
                ),
              );
          // Everybody's tea.
          hums(m);
        });
      },
    );
    m.solidRound(0, 0, 0.7, h);
    m.place([0.25, 0, -1.35], 'watch', 'stand', 180);
  },
});

/** The shelf of glasses, the lamp and the cups, wherever they are in the room: they are the fork's, and hum when it does. */
function hums(m: RoomMaker): void {
  const shiver = (make: () => void, every: number, by = 0.03) =>
    m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by, every }, make);
  // Along the back wall, in order of size: every glass on its shelf.
  for (let i = 0; i < 9; i++) {
    const s = 0.62 + i * 0.075;
    m.at({ at: [4.4 - i * 0.62, 1.66, 3.05] }, () =>
      m.move({ k: 'bob', way: [0, 0.05, 0], every: 0.11 + i * 0.013 }, () =>
        shiver(
          () => {
            m.part(
              'ice',
              (t) => {
                lathe(
                  t,
                  [
                    p(0.16 * s, 0),
                    p(0.03 * s, 0.03 * s),
                    p(0.02 * s, 0.28 * s),
                    p(0.12 * s, 0.4 * s),
                    p(0.17 * s, 0.58 * s),
                    p(0.15 * s, 0.78 * s),
                  ],
                  14,
                );
              },
              { clear: true, gloss: 1 },
            );
            m.part(
              [
                'tomato',
                'marigold',
                'sunflower',
                'meadow',
                'lagoon',
                'pool',
                'periwinkle',
                'plum',
                'flamingo',
              ][i]!,
              (t) => {
                const y = 0.44 + ((9 - i) / 9) * 0.24;
                lathe(t, [p(0, 0.34 * s), p(0.1 * s, 0.4 * s), p(0.15 * s, y * s), p(0, y * s)], 13);
              },
              { gloss: 1, glow: 0.6 },
            );
          },
          0.13 + i * 0.01,
          0.06,
        ),
      ),
    );
  }
}

/** The shelf they stand on. */
export const shelf = piece({
  id: 'in_c213_shelf',
  name: 'Shelf for the glasses',
  shelf: 'storage',
  zero: 'wall',
  params: { w: size('Width', 5.7, 1, 9, 0.1), skin: skin('navy') },
  build(o, m) {
    const x = o.w / 2;
    m.part(
      o.skin,
      (t) => {
        soft(t, -x, x, -0.07, 0, -0.5, 0, 0.02);
        for (const s of [-1, 0, 1])
          board(
            t,
            [
              p(s * (x - 0.4) - 0.03, -0.07),
              p(s * (x - 0.4) + 0.03, -0.07),
              p(s * (x - 0.4) + 0.03, -0.3),
              p(s * (x - 0.4) - 0.03, -0.3),
            ],
            -0.3,
            0.3,
          );
      },
      satin,
    );
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 5; i++)
          pipe(t, [v(-x, 0.55 + i * 0.2, -0.015), v(x, 0.55 + i * 0.2, -0.015)], 0.012, 4);
      },
      flat,
    );
  },
});

/** Four kettles who have been practising. */
export const choir = piece({
  id: 'in_c213_choir',
  name: 'Choir of kettles',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { n: count('Kettles', 4, 2, 6) },
  build(o, m) {
    const w = o.n * 0.72;
    m.part(
      'plum',
      (t) => {
        soft(t, -w / 2 - 0.1, w / 2 + 0.1, 0, 0.32, -0.75, -0.05, 0.04);
        soft(t, -w / 2 - 0.1, w / 2 + 0.1, 0, 0.66, -0.05, 0.65, 0.04);
      },
      satin,
    );
    m.part(
      'sunflower',
      (t) => {
        for (const [y, z] of [
          [0.27, -0.752],
          [0.61, -0.052],
        ] as const)
          facing(
            t,
            [
              v(-w / 2 - 0.06, y - 0.03, z),
              v(w / 2 + 0.06, y - 0.03, z),
              v(w / 2 + 0.06, y, z),
              v(-w / 2 - 0.06, y, z),
            ],
            [0, 0, -1],
          );
      },
      flat,
    );
    m.toy(
      {
        name: 'the choir',
        kind: 'once',
        secs: 5,
        sound: 'steam',
        says: [
          'Ooooooo, on the boil!',
          'Tenors, you’re under. Turn yourselves up.',
          'They only know the one song. It’s “Tea for Two Hundred”.',
          'The small one’s always first to whistle.',
        ],
      },
      () => {
        for (let i = 0; i < o.n; i++) {
          const back = i % 2;
          const s = 0.92 + ((i * 3) % 4) * 0.09;
          const c = ['tomato', 'teal', 'sunflower', 'periwinkle', 'coral', 'snow'][i % 6]!;
          m.at({ at: [w / 2 - (i + 0.5) * 0.72, back ? 0.66 : 0.32, back ? 0.28 : -0.4], scale: s }, () =>
            m.move(
              { k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.08, every: 1.1, phase: i * 0.21 },
              () => {
                m.part(
                  c,
                  (t) => {
                    lathe(
                      t,
                      [p(0, 0.02), p(0.25, 0.02), p(0.32, 0.12), p(0.3, 0.3), p(0.19, 0.44), p(0.12, 0.47)],
                      18,
                    );
                    pipe(
                      t,
                      [v(0.25, 0.2, -0.04), v(0.4, 0.3, -0.04), v(0.44, 0.44, -0.04)],
                      [0.08, 0.055, 0.045],
                      8,
                    );
                  },
                  shiny,
                );
                m.part(
                  'ink',
                  (t) => {
                    pipe(t, bend([-0.22, 0.4, 0], [0, 0.92, 0], [0.22, 0.4, 0], 8), 0.03, 6);
                  },
                  satin,
                );
                eyes(m, 0, 0.31, -0.255, 0.085, 0.052);
                m.part('jam', (t) => ball(t, 0, 0.17, -0.305, 0.065, 1.15, 9, 5), satin);
                m.part('coral', (t) => {
                  for (const k of [-1, 1]) ball(t, k * 0.17, 0.2, -0.27, 0.032, 0.7, 6, 3);
                });
                m.at({ at: [0, 0.06, -0.31] }, () => bow(m, i % 2 ? 'tomato' : 'navy', 0.2, 0));
                m.move({ k: 'bob', way: [0, 0.12, 0], every: 0.42, phase: i * 0.3 }, () =>
                  m.part(
                    `${c}-`,
                    (t) => {
                      lathe(t, [p(0.13, 0.465), p(0.1, 0.51), p(0, 0.53)], 14);
                      ball(t, 0, 0.56, 0, 0.04, 1, 7, 4);
                    },
                    shiny,
                  ),
                );
              },
            ),
          );
          const hx = w / 2 - (i + 0.5) * 0.72 + 0.42 * s;
          for (let k = 0; k < 2; k++)
            m.move(
              {
                k: 'flicker',
                at: [hx, (back ? 0.66 : 0.32) + 0.55, back ? 0.24 : -0.44],
                by: 0,
                rate: 0.55 + i * 0.06,
                rise: 0.85,
              },
              () =>
                m.at({ at: [hx, (back ? 0.66 : 0.32) + 0.6 + k * 0.12, back ? 0.24 : -0.44] }, () =>
                  k
                    ? m.part(
                        ['neonpink', 'neonyellow', 'neonblue', 'neongreen'][i % 4]!,
                        (t) => {
                          ball(t, 0, 0, 0, 0.055, 0.8, 7, 4);
                          pipe(t, [v(-0.045, 0, 0), v(-0.045, 0.25, 0), v(-0.15, 0.19, 0)], 0.015, 4);
                        },
                        lit,
                      )
                    : m.part(
                        'snow',
                        (t) => {
                          ball(t, 0, 0, 0, 0.09, 1, 8, 5);
                          ball(t, 0.08, 0.06, 0, 0.065, 1, 7, 4);
                        },
                        matt,
                      ),
                ),
            );
        }
      },
    );
    m.solid(-w / 2 - 0.1, w / 2 + 0.1, -0.75, 0.65, 1);
    m.place([0, 0, -1.6], 'watch', 'stand', 180);
  },
});

/** Slippers, by size. Somebody's a six and a seven. */
export const slippers = piece({
  id: 'in_c213_slippers',
  name: 'Slippers only',
  shelf: 'storage',
  zero: 'back',
  solid: 'own',
  params: { n: count('Across', 5, 2, 9), skin: skin('larch') },
  build(o, m) {
    const w = o.n * 0.42;
    const h = 1.18;
    m.part(
      o.skin,
      (t) => {
        for (let i = 0; i <= o.n; i++)
          soft(t, -w / 2 + i * 0.42 - 0.02, -w / 2 + i * 0.42 + 0.02, 0.05, h, -0.42, 0, 0.01);
        for (let j = 0; j <= 3; j++)
          soft(t, -w / 2 - 0.02, w / 2 + 0.02, 0.05 + j * 0.37, 0.09 + j * 0.37, -0.43, 0, 0.01);
      },
      { gloss: 0.5 },
    );
    const cs = ['tomato', 'lagoon', 'flamingo', 'sunflower', 'navy', 'meadow', 'plum'];
    m.toy(
      {
        name: 'the slippers',
        kind: 'once',
        secs: 2,
        sound: 'squeak',
        says: [
          'Slippers only. Boots make it go flat.',
          'The bunny ones are the manager’s.',
          'One’s missing. He’s hopping about it.',
        ],
      },
      () => {
        for (let i = 0; i < o.n * 3; i++) {
          if (i === 7) continue;
          const [a, b] = [-w / 2 + ((i % o.n) + 0.5) * 0.42, 0.09 + Math.floor(i / o.n) * 0.37];
          m.move({ k: 'bob', way: [0, 0.07, 0], every: 0.3, phase: (i * 0.37) % 1 }, () => {
            m.part(
              cs[i % 7]!,
              (t) => {
                for (const s of [-1, 1]) {
                  ball(t, a + s * 0.085, b + 0.065, -0.3, 0.075, 0.85, 8, 5);
                  soft(t, a + s * 0.085 - 0.065, a + s * 0.085 + 0.065, b, b + 0.035, -0.34, -0.06, 0.012);
                }
              },
              matt,
            );
            if (i % 4 === 1)
              m.part(
                'snow',
                (t) => {
                  for (const s of [-1, 1])
                    for (const e of [-1, 1])
                      pipe(
                        t,
                        [
                          v(a + s * 0.085 + e * 0.025, b + 0.12, -0.29),
                          v(a + s * 0.085 + e * 0.04, b + 0.24, -0.27),
                        ],
                        [0.02, 0.014],
                        5,
                      );
                },
                matt,
              );
            if (i % 4 === 3)
              m.part(
                'snow',
                (t) => {
                  for (const s of [-1, 1]) ball(t, a + s * 0.085, b + 0.12, -0.35, 0.034, 1, 7, 4);
                },
                matt,
              );
          });
        }
      },
    );
    // Not these: a boot, crossed out.
    m.at({ at: [0, h + 0.42, -0.12] }, () => {
      m.part('snow', (t) => pipe(t, [v(0, 0, 0), v(0, 0, -0.05)], 0.3, 22), satin);
      m.part(
        'ink',
        (t) =>
          board(
            t,
            [p(0.1, 0.17), p(-0.03, 0.17), p(-0.03, -0.02), p(-0.17, -0.07), p(-0.17, -0.15), p(0.1, -0.15)],
            -0.07,
            0.02,
            0.005,
          ),
        satin,
      );
      m.part(
        'red',
        (t) => {
          pipe(
            t,
            Array.from({ length: 23 }, (_, i) =>
              v(cos((i / 22) * TAU) * 0.3, sin((i / 22) * TAU) * 0.3, -0.05),
            ),
            0.035,
            6,
          );
          pipe(t, [v(0.2, 0.2, -0.09), v(-0.2, -0.2, -0.09)], 0.03, 5);
        },
        shiny,
      );
    });
    m.solid(-w / 2, w / 2, -0.43, 0, h);
  },
});

/** The bat hears everything. He heard you think that. */
export const bat = piece({
  id: 'in_c213_bat',
  name: 'Bat, in earmuffs',
  shelf: 'show',
  zero: 'ceiling',
  solid: 'none',
  params: { drop: size('How far down', 1.1, 0.4, 2.2, 0.05), skin: skin('plum') },
  build(o, m) {
    const y = -o.drop;
    m.part(
      'gold',
      (t) => {
        for (const s of [-1, 1]) pipe(t, [v(s * 0.36, 0, 0), v(s * 0.36, y, 0)], 0.014, 4);
        pipe(t, [v(-0.42, y, 0), v(0.42, y, 0)], 0.03, 7);
      },
      shiny,
    );
    m.toy(
      {
        name: 'the listener',
        kind: 'once',
        secs: 2.8,
        sound: 'squeak',
        says: [
          'Shhh. I can hear a biscuit.',
          'Somebody’s stirring. Anticlockwise.',
          'It’s you who’s upside down. I can hear it in your voice.',
          'I heard that. I heard the next one, too.',
        ],
      },
      () => {
        m.at({ at: [0, y - 0.02, 0] }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.16, every: 1.4 }, () => {
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) pipe(t, [v(s * 0.07, 0.03, 0), v(s * 0.07, -0.12, 0)], 0.022, 5);
              },
              satin,
            );
            m.part(
              o.skin,
              (t) => {
                ball(t, 0, -0.34, 0, 0.23, 1.2, 14, 9);
                ball(t, 0, -0.7, -0.04, 0.2, 0.92, 13, 8);
              },
              { gloss: 0.12 },
            );
            m.part(
              `${o.skin}-`,
              (t) => {
                for (const s of [-1, 1]) {
                  pipe(
                    t,
                    [v(s * 0.13, -0.82, 0), v(s * 0.24, -1.02, 0.0), v(s * 0.29, -1.16, 0.0)],
                    [0.075, 0.1, 0.02],
                    8,
                  );
                  const q = [
                    v(s * 0.17, -0.12, -0.05),
                    v(s * 0.34, -0.2, -0.14),
                    v(s * 0.3, -0.52, -0.2),
                    v(s * 0.05, -0.6, -0.25),
                    v(s * 0.02, -0.2, -0.24),
                  ];
                  facing(t, q, [0, 0, -1]);
                  facing(t, q, [0, 0, 1]);
                }
              },
              { gloss: 0.12 },
            );
            m.part(
              'flamingo',
              (t) => {
                pipe(t, bend([-0.22, -0.7, 0], [0, -1.1, 0.0], [0.22, -0.7, 0], 7), 0.025, 5);
                for (const s of [-1, 1])
                  pipe(t, [v(s * 0.19, -0.7, -0.02), v(s * 0.27, -0.7, -0.02)], 0.095, 11);
              },
              matt,
            );
            m.part(
              'snow',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.075, -0.72, -0.205, 0.05, 1, 9, 5);
              },
              shiny,
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.075, -0.725, -0.245, 0.025, 1, 7, 4);
                ball(t, 0, -0.66, -0.235, 0.022, 0.8, 6, 3);
                pipe(
                  t,
                  bend([-0.05, -0.605, -0.215], [0, -0.575, -0.22], [0.05, -0.605, -0.215], 4),
                  0.007,
                  4,
                );
              },
              shiny,
            );
          }),
        );
      },
    );
  },
});

/** A round table with rings in the tea. */
export const tea = piece({
  id: 'in_c213_tea',
  name: 'Tea, with rings in it',
  shelf: 'tables',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How big', 0.72, 0.5, 1.2, 0.02), skin: skin('navy') },
  build(o, m) {
    const r = o.r;
    m.part(
      o.skin,
      (t) => {
        drum(t, 0, 0, 0.66, 0.73, r, 26, 0.025);
        pipe(t, [v(0, 0.05, 0), v(0, 0.67, 0)], 0.07, 9);
        drum(t, 0, 0, 0, 0.06, r * 0.5, 16, 0.02);
      },
      { gloss: 0.7 },
    );
    m.toy(
      {
        name: 'the coffee',
        kind: 'once',
        secs: 3,
        sound: 'glug',
        says: [
          'Rings in it. That’s how you know it’s fresh.',
          'It’s humming. I daren’t drink it.',
          'One lump or two? Listen: plip. Plip.',
        ],
      },
      () => {
        m.part(
          'snow',
          (t) => {
            drum(t, 0, 0, 0.73, 0.75, 0.42, 24, 0.008);
            lathe(t, [p(0.17, 0.75), p(0.3, 0.86), p(0.34, 1.1), p(0.31, 1.1), p(0.27, 0.9)], 22);
            pipe(t, bend([0.32, 1.02, 0], [0.55, 1.0, 0], [0.3, 0.86, 0], 6), 0.035, 6);
          },
          shiny,
        );
        m.part('coffee', (t) => disc(t, 0, 1.03, 0, 0.32, 24), { gloss: 1 });
        for (let k = 0; k < 3; k++)
          appears(m, [0, 1.035, 0], () =>
            m.move({ k: 'bob', way: [0, 0.03, 0], every: 0.4, phase: k / 3 }, () =>
              m.part('crema', (t) => hoop(t, 0, 1.03, 0, 0.08 + k * 0.09, 0.014, 22, 3), { casts: false }),
            ),
          );
        m.part(
          'crema',
          (t) => {
            for (let k = 0; k < 2; k++) hoop(t, 0, 1.03, 0, 0.12 + k * 0.1, 0.006, 22, 3);
          },
          { casts: false },
        );
      },
    );
    m.solidRound(0, 0, r, 1);
    m.place([0, 0, -r - 0.5], 'eat', 'stand', 180);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C213',
  name: 'Tuning-fork tower',
  w: 10.8,
  d: 8.2,
  h: 3.8,
  dim: 0.45,
  floor: 'carpet',
  paper: 'half',
  paint: {
    wall: 'verdigris',
    wall2: 'navy',
    floor: 'powder',
    floor2: 'powder',
    trim: 'snow',
    wood: 'larch',
    metal: 'steel',
    one: 'navy',
    two: 'tomato',
    three: 'sunflower',
  },
  says: [
    'Slippers.',
    'You’re a bit flat. Try breathing out.',
    'It’s a very quiet office. Then it isn’t.',
    'My desk is in B minor. I’ve asked to move.',
    'Hmmmm? Oh. I thought you were the kettle.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.7, h: 2.5, glass: true, c: 'navy' },
    { kind: 'window', wall: 'front', along: 3, w: 2.4, h: 1.9, up: 0.6, bars: 'middle' },
    { kind: 'window', wall: 'front', along: -3, w: 2.4, h: 1.9, up: 0.6, bars: 'middle' },
    { kind: 'window', wall: 'left', along: -1.3, w: 2.4, h: 1.5, up: 1.5, bars: 'middle' },
  ],
  pieces: [
    {
      p: 'in_rug',
      at: [0.3, 0, 0.1],
      o: { w: 6.2, d: 6.2, round: true, kind: 'rings', a: 'navy', b: 'periwinkle' },
    },
    { p: 'in_c213_fork', at: [0.3, 0, 0.1], o: { h: 3.1 } },
    { p: 'in_c213_shelf', wall: ['back', -2.2, 1.75], o: { w: 5.8 } },
    { p: 'in_c213_choir', at: [-3.3, 0, 2.6], deg: 18, o: { n: 4 } },
    { p: 'in_c213_slippers', wall: ['left', 1.9], o: { n: 5 } },
    { p: 'in_c213_bat', at: [3.7, 0, -1.7], o: { drop: 1.3 } },
    { p: 'in_c213_tea', at: [3.6, 0, 1.9], o: { r: 0.75 } },
    { p: 'in_armchair', at: [-3.9, 0, -1.1], deg: -130, o: { skin: 'tomato', pillow: 'sunflower' } },
    { p: 'in_tower_lamp', at: [2.6, 0, -3.2], o: { drop: 0.4, skin: 'navy', power: 2.7 } },
    { p: 'in_tower_lamp', at: [-3.2, 0, -3.1], o: { drop: 0.4, skin: 'navy', power: 2.7 } },
    { p: 'in_doormat', at: [0, 0, -3.7], o: { w: 1.4, skin: 'tomato' } },
  ],
};
export default room;
