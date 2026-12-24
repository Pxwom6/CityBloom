import { count, pick, piece, size, skin, yes } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  dome,
  drum,
  hoop,
  lathe,
  p,
  pipe,
  sin,
  star,
  v,
  type V3,
} from '../../../../inside/shapes';
import {
  TAU,
  appears,
  around,
  bx,
  critter,
  disc,
  egg,
  eyes,
  flat,
  half,
  lit,
  matt,
  ring,
  rod,
  shiny,
  warp,
} from './_rest';

/** Bath night for the whole town's water: in it goes, brown; out it comes, with a bow on. */

/** A round pool: mud, suds or clean. */
export const pool = piece({
  id: 'in_treatment_pool',
  name: 'Pool',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {
    r: size('How big', 1.4, 0.7, 2, 0.05),
    what: pick('What is in it', ['mud', 'suds', 'clean'], 'suds'),
    skin: skin('snow'),
  },
  build(o, m) {
    m.part(
      o.skin,
      (t) =>
        lathe(
          t,
          [
            p(0, 0),
            p(o.r, 0),
            p(o.r * 1.06, 0.12),
            p(o.r * 1.02, 0.6),
            p(o.r * 1.07, 0.66),
            p(o.r * 0.98, 0.7),
            p(o.r * 0.92, 0.6),
            p(o.r * 0.92, 0.45),
            p(0, 0.45),
          ],
          34,
        ),
      { gloss: 1, crease: 40 },
    );
    m.part(
      'gold',
      (t) => {
        hoop(t, 0, 0.14, 0, o.r * 1.055, 0.03, 34, 5);
      },
      shiny,
    );
    const top = o.what === 'mud' ? 'choc' : 'pool';
    m.part(top, (t) => disc(t, 0, 0.52, 0, o.r * 0.95, 32), { ...flat, gloss: 1 });
    if (o.what === 'mud') {
      m.part(
        'coffee',
        (t) => {
          for (const r of [0.4, 0.74]) ring(t, 0.05, 0.528, 0, o.r * r, o.r * (r + 0.05), 24);
        },
        flat,
      );
      m.toy(
        {
          name: 'muddy pool',
          kind: 'once',
          secs: 3,
          sound: 'bubbles',
          says: [
            'Blop. …Blop. That’s Tuesday.',
            'We’ve found a sock, a spoon and somebody’s Dave.',
            'You should have seen it before.',
          ],
        },
        () => {
          for (let i = 0; i < 6; i++) {
            const a = i * 1.9;
            m.move(
              { k: 'flicker', at: [cos(a) * o.r * 0.55, 0.52, sin(a) * o.r * 0.55], by: 0.7, rate: 0.6 },
              () =>
                m.part(
                  'coffee',
                  (t) =>
                    dome(
                      t,
                      cos(a) * o.r * 0.55,
                      0.52,
                      sin(a) * o.r * 0.55,
                      0.13 + (i % 3) * 0.04,
                      0.12,
                      10,
                      4,
                    ),
                  shiny,
                ),
              false,
            );
          }
          // Dave. He likes it.
          m.move({ k: 'bob', way: [0, 0.14, 0], every: 1.5 }, () =>
            m.at({ at: [-0.1, 0.02, 0.05], deg: -8, scale: 1.25 }, () =>
              critter(m, {
                c: 'icing',
                muzzle: 'flamingo',
                inner: 'flamingo',
                ear: 'cat',
                arms: 'up',
                belly: 'icing',
                head: () => {
                  m.part(
                    'choc',
                    (t) => {
                      for (const [x, y] of [
                        [-0.12, 0.13],
                        [0.09, 0.16],
                        [0.13, -0.08],
                      ] as const)
                        ball(t, x, y, -0.15, 0.045, 0.8, 7, 4);
                    },
                    matt,
                  );
                  m.part(
                    'sunflower',
                    (t) => {
                      dome(t, 0, 0.1, 0.0, 0.215, 0.12, 14, 4);
                    },
                    shiny,
                  );
                },
              }),
            ),
          );
          // The sock.
          m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.33 }, () =>
            m.at({ at: [o.r * 0.64, 0.52, 0], deg: 40 }, () => {
              m.part(
                'poppy',
                (t) => {
                  bx(t, 0, 0, 0, 0.17, 0.07, 0.42, 0.03);
                  bx(t, 0.11, 0, -0.17, 0.3, 0.07, 0.16, 0.03);
                },
                matt,
              );
              m.part(
                'snow',
                (t) => {
                  bx(t, 0, 0.004, 0.13, 0.175, 0.074, 0.07, 0.02);
                  bx(t, 0, 0.004, -0.0, 0.175, 0.074, 0.07, 0.02);
                },
                matt,
              );
            }),
          );
        },
      );
    } else if (o.what === 'suds') {
      m.part(
        'snow',
        (t) => {
          for (let i = 0; i < 34; i++) {
            const [a, r] = [i * 2.4, o.r * (0.45 + 0.45 * Math.sqrt((i % 17) / 17))];
            ball(
              t,
              cos(a) * r,
              0.55 + ((i * 7) % 5) * 0.035,
              sin(a) * r,
              0.16 + ((i * 5) % 4) * 0.035,
              0.85,
              8,
              5,
            );
          }
        },
        { gloss: 0.5 },
      );
    } else {
      m.part(
        'snow',
        (t) => {
          for (const r of [0.34, 0.66]) ring(t, 0.06, 0.528, 0, o.r * r, o.r * (r + 0.03), 26);
        },
        flat,
      );
      m.toy(
        {
          name: 'clean pool',
          kind: 'once',
          secs: 3,
          sound: 'splash',
          says: [
            'So clean you can see tomorrow in it.',
            'Nobody’s allowed in. (Plop.)',
            'That sparkle’s extra. We do it by hand.',
          ],
        },
        () => {
          for (let i = 0; i < 7; i++) {
            const [a, r] = [i * 2.3, o.r * (0.25 + (i % 4) * 0.17)];
            const at: V3 = [cos(a) * r, 0.62 + (i % 3) * 0.12, sin(a) * r];
            m.move(
              { k: 'flicker', at, by: 0.9, rate: 0.7 },
              () =>
                m.part('butter', (t) => board(t, star(4, 0.13, 0.035, at[0], at[1]), at[2], 0.02, 0), lit),
              false,
            );
          }
        },
      );
    }
  },
});

/** The duck. She is as big as a car, and she is in charge. */
export const duck = piece({
  id: 'in_treatment_duck',
  name: 'Rubber duck the size of a car',
  shelf: 'fun',
  zero: 'middle',
  solid: 'none',
  params: { s: size('How big', 1, 0.5, 1.3, 0.05), up: size('How high she floats', 0.5, 0, 1, 0.05) },
  build(o, m) {
    m.toy(
      {
        name: 'rubber duck',
        kind: 'once',
        secs: 3,
        sound: 'quack',
        says: [
          'SQUEAK.',
          'She’s in charge. She’s got a whistle. She IS a whistle.',
          'She came in the post. The box was the size of a duck.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, -0.16, 0], every: 1.5 }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, o.up, 0], by: 0.07, every: 1.5 }, () =>
            m.at({ at: [0, o.up, 0], scale: o.s }, () => {
              m.part(
                'sunflower',
                (t) => {
                  warp(
                    t,
                    (q) => ball(q, 0, 0, 0, 1, 1, 24, 12),
                    (x, y, z) => [x * 0.82, 0.42 + y * 0.52 + (z > 0 ? z * z * 0.3 : 0), z * 1.12],
                  );
                  ball(t, 0, 1.42, -0.62, 0.56, 0.95, 20, 11);
                  for (const s of [-1, 1])
                    warp(
                      t,
                      (q) => ball(q, 0, 0, 0, 1, 1, 14, 8),
                      (x, y, z) => [
                        s * 0.78 + x * 0.14,
                        0.62 + y * 0.28 + (z > 0 ? z * 0.2 : 0),
                        0.18 + z * 0.55,
                      ],
                    );
                },
                shiny,
              );
              m.part(
                'marigold',
                (t) => {
                  warp(
                    t,
                    (q) => ball(q, 0, 0, 0, 1, 1, 16, 8),
                    (x, y, z) => [x * 0.27, 1.36 + y * 0.07 + (z < 0 ? 0.05 : 0), -1.14 + z * 0.24],
                  );
                  warp(
                    t,
                    (q) => ball(q, 0, 0, 0, 1, 1, 14, 6),
                    (x, y, z) => [x * 0.22, 1.28 + y * 0.05, -1.08 + z * 0.18],
                  );
                },
                shiny,
              );
              eyes(m, 1.6, -1.05, 0.26, 0.085);
              // A flowered bathing cap, for the look of it.
              m.part(
                'flamingo',
                (t) => {
                  m.at({}, () => {
                    warp(
                      t,
                      (q) => dome(q, 0, 0, 0, 0.545, 0.38, 20, 5),
                      (x, y, z) => [x, 1.66 + y, -0.56 + z * 0.98],
                    );
                  });
                  hoop(t, 0, 1.66, -0.56, 0.55, 0.05, 22, 6);
                },
                half,
              );
              m.part(
                'snow',
                (t) => {
                  for (const [x, y, z] of [
                    [-0.24, 1.9, -0.86],
                    [0.26, 1.86, -0.88],
                    [0.02, 2.03, -0.66],
                    [-0.38, 1.82, -0.5],
                    [0.4, 1.84, -0.5],
                  ] as const)
                    around(5, 0.085, (a, b) => ball(t, x + a, y + 0.02, z + b, 0.05, 0.7, 6, 3));
                },
                matt,
              );
              m.part(
                'sunflower',
                (t) => {
                  for (const [x, y, z] of [
                    [-0.24, 1.94, -0.86],
                    [0.26, 1.9, -0.88],
                    [0.02, 2.07, -0.66],
                  ] as const)
                    ball(t, x, y, z, 0.045, 1, 6, 4);
                },
                half,
              );
            }),
          ),
        ),
    );
  },
});

/** Loofahs and brushes on long poles, for the pipes' backs. */
export const loofahs = piece({
  id: 'in_treatment_loofahs',
  name: 'Loofahs on poles',
  shelf: 'storage',
  zero: 'back',
  params: { n: count('How many', 4, 2, 6), skin: skin('larch') },
  build(o, m) {
    const w = o.n * 0.42 + 0.1;
    m.part(
      o.skin,
      (t) => {
        bx(t, 0, 0.9, -0.12, w, 0.08, 0.16, 0.02);
        bx(t, 0, 0, -0.24, w, 0.1, 0.4, 0.02);
      },
      half,
    );
    for (let i = 0; i < o.n; i++) {
      const x = (i - (o.n - 1) / 2) * 0.42;
      const h = 1.75 + ((i * 2) % 3) * 0.16;
      m.part(o.skin, (t) => rod(t, v(x, 0.08, -0.32), v(x, h, -0.14), 0.024, 6), half);
      if (i % 2) {
        m.part('snow', (t) => bx(t, x, h - 0.02, -0.18, 0.15, 0.42, 0.1, 0.03), matt);
        m.part(
          ['blue', 'poppy'][(i >> 1) % 2]!,
          (t) => bx(t, x, h - 0.04, -0.11, 0.18, 0.47, 0.06, 0.025),
          half,
        );
      } else
        m.part(
          ['honey', 'flamingo', 'leaf'][(i >> 1) % 3]!,
          (t) => egg(t, [x, h + 0.18, -0.15], 0.115, 0.27, 0.115, 11, 7),
          { gloss: 0, crease: 20 },
        );
    }
    m.place([0.2, 0, -0.95], 'work', 'work', 180);
  },
});

/** A chain. Pull it. It says "do not pull" on the other side. */
export const shower = piece({
  id: 'in_treatment_shower',
  name: 'Shower',
  shelf: 'fun',
  zero: 'middle',
  solid: 'none',
  params: { h: size('Height', 2.7, 2, 3.4, 0.1), skin: skin('gold') },
  build(o, m) {
    m.part(
      'teal',
      (t) => {
        drum(t, 0, 0, 0, 0.07, 0.75, 28, 0.03);
      },
      half,
    );
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU;
          disc(t, cos(a) * 0.48, 0.076, sin(a) * 0.48, 0.055, 8);
        }
        disc(t, 0, 0.076, 0, 0.16, 12);
      },
      flat,
    );
    m.part(
      o.skin,
      (t) => {
        rod(t, v(0, 0, 0.62), v(0, o.h - 0.2, 0.62), 0.045, 8);
        pipe(t, bend([0, o.h - 0.2, 0.62], [0, o.h + 0.05, 0.6], [0, o.h - 0.02, 0.05], 6), 0.045, 8);
        lathe(
          t,
          [p(0, o.h - 0.24), p(0.34, o.h - 0.24), p(0.33, o.h - 0.18), p(0.07, o.h - 0.05), p(0, o.h - 0.04)],
          20,
        );
      },
      { gloss: 1, crease: 45 },
    );
    m.toy(
      {
        name: 'shower chain',
        kind: 'once',
        secs: 4,
        sound: 'water',
        says: [
          'Aaah! Cold! …Ooh. Warm. Aaah! Cold!',
          'The other side of the sign says “told you”.',
          'La la LAAA. Everybody sings in it. Even the plumber.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, -0.14, 0], every: 4 }, () => {
          m.part('chrome', (t) => rod(t, v(0.27, o.h - 0.2, 0), v(0.27, 1.32, 0), 0.01, 4), shiny);
          m.part(
            'poppy',
            (t) => {
              ball(t, 0.27, 1.26, 0, 0.075, 1.2, 10, 6);
            },
            shiny,
          );
        });
        for (let i = 0; i < 14; i++) {
          const [a, r] = [i * 2.4, 0.06 + ((i * 5) % 6) * 0.045];
          const [x, z] = [cos(a) * r, sin(a) * r];
          appears(m, [x, o.h - 0.4, z], () =>
            m.move(
              { k: 'ride', way: [x * 0.8, -(o.h - 0.5), z * 0.8], every: 0.66, phase: ((i * 5) % 14) / 14 },
              () =>
                m.part(
                  'neonblue',
                  (t) => rod(t, v(x, o.h - 0.28, z), v(x * 1.1, o.h - 0.5, z * 1.1), 0.013, 4),
                  { glow: 0.4, casts: false },
                ),
            ),
          );
        }
      },
    );
    m.solid(-0.07, 0.07, 0.55, 0.7, 2);
    m.place([0.95, 0, -0.35], 'watch', 'stand', 70);
  },
});

/** What comes out at the end: a drop, in a towel, with a bow on. */
export const drop = piece({
  id: 'in_treatment_drop',
  name: 'What comes out',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: {
    s: size('How big', 1, 0.6, 1.5, 0.05),
    skin: skin('pool'),
    bow: skin('poppy', 'Bow'),
    tied: yes('Somebody is tying it', false),
  },
  build(o, m) {
    m.toy(
      {
        name: 'clean drop',
        kind: 'once',
        secs: 2,
        sound: 'chime',
        says: [
          'All done! Off to be somebody’s cup of tea.',
          'Behind the ears and everything. He hasn’t got ears.',
          'With a bow on. We don’t have to. We like to.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.14, 0], every: 1 }, () =>
          m.at({ scale: o.s }, () => {
            m.part(
              o.skin,
              (t) =>
                lathe(
                  t,
                  [
                    p(0, 0.06),
                    p(0.2, 0.1),
                    p(0.34, 0.26),
                    p(0.36, 0.44),
                    p(0.3, 0.64),
                    p(0.17, 0.88),
                    p(0.06, 1.08),
                    p(0, 1.2),
                  ],
                  20,
                ),
              { gloss: 1 },
            );
            m.part('snow', (t) => egg(t, [0.16, 0.74, -0.16], 0.04, 0.09, 0.03, 8, 5), shiny);
            eyes(m, 0.5, -0.32, 0.12, 0.045);
            m.part('coral', (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.22, 0.4, -0.28, 0.045, 0.7, 7, 4);
            });
            m.part(
              'navy',
              (t) => pipe(t, bend([-0.06, 0.4, -0.35], [0, 0.34, -0.365], [0.06, 0.4, -0.35], 4), 0.012, 4),
              flat,
            );
            m.part(
              'icing',
              (t) => {
                hoop(t, 0, 0.22, 0, 0.33, 0.07, 20, 6);
                lathe(t, [p(0.36, 0.05), p(0.37, 0.2)], 18);
              },
              matt,
            );
            m.part(
              o.bow,
              (t) => {
                for (const s of [-1, 1]) {
                  pipe(
                    t,
                    [
                      v(0, 0.95, -0.12),
                      v(s * 0.16, 1.05, -0.14),
                      v(s * 0.24, 0.94, -0.13),
                      v(s * 0.14, 0.86, -0.13),
                      v(0, 0.95, -0.12),
                    ],
                    [0.03, 0.06, 0.055, 0.05, 0.03],
                    7,
                  );
                  rod(t, v(0, 0.94, -0.13), v(s * 0.1, 0.72, -0.2), 0.028, 5);
                }
                ball(t, 0, 0.95, -0.15, 0.05, 1, 9, 6);
              },
              half,
            );
          }),
        ),
    );
    if (o.tied) m.place([0.85, 0, 0.1], 'work', 'work', 90);
  },
});

/** The big pipe the drops come out of, one after another, on to a mat, in time for tea. */
export const spout = piece({
  id: 'in_treatment_pipe',
  name: 'Pipes from pool to pool',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 9, 3, 14, 0.1),
    a: skin('poppy'),
    b: skin('sunflower', 'And'),
    c: skin('leaf', 'And'),
  },
  build(o, m) {
    const x = o.w / 2;
    const run = (y: number, c: string, cut: number) => {
      m.part(
        c,
        (t) => {
          rod(t, v(-x + cut, y, -0.2), v(x - cut * 0.4, y, -0.2), 0.12, 10);
          for (const s of [-1, 1])
            pipe(
              t,
              bend(
                [s * (s > 0 ? x - cut * 0.4 : x - cut), y, -0.2],
                [s * (s > 0 ? x - cut * 0.4 : x - cut) + s * 0.35, y, -0.2],
                [s * (s > 0 ? x - cut * 0.4 : x - cut) + s * 0.35, y - 0.5, -0.2],
                5,
              ),
              0.12,
              10,
            );
        },
        shiny,
      );
      m.part(
        'snow',
        (t) => {
          const n = Math.round(o.w / 1.6);
          for (let i = 1; i < n; i++)
            warp(
              t,
              (q) => drum(q, 0, 0, -0.06, 0.06, 0.165, 14, 0.02),
              (a, b, d) => [-x + cut + ((x * 2 - cut * 1.4) * i) / n + b, y + a, -0.2 + d],
            );
        },
        shiny,
      );
    };
    run(0, o.a, 0.4);
    run(-0.42, o.b, 1.5);
    m.toy(
      {
        name: 'tap',
        kind: 'once',
        secs: 2,
        sound: 'creak',
        says: [
          'Lefty loosey. Righty… everybody out!',
          'That one’s hot. That one’s cold. That one’s custard, don’t ask.',
        ],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 0, 1], at: [x * 0.1, 0, -0.5], rate: 0.5 }, () =>
          m.part(
            o.c,
            (t) => {
              warp(
                t,
                (q) => hoop(q, 0, 0, 0, 0.27, 0.04, 20, 6),
                (a, b, d) => [x * 0.1 + a, d, -0.5 + b],
              );
              for (let i = 0; i < 3; i++) {
                const a = (i / 3) * TAU;
                rod(t, v(x * 0.1, 0, -0.5), v(x * 0.1 + cos(a) * 0.27, sin(a) * 0.27, -0.5), 0.025, 5);
              }
              rod(t, v(x * 0.1, 0, -0.2), v(x * 0.1, 0, -0.55), 0.04, 7);
            },
            shiny,
          ),
        ),
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'treatment',
  name: 'Bath night',
  w: 13.8,
  d: 8.6,
  h: 3.4,
  floor: 'check',
  paper: 'tiles',
  paint: { wall: 'aqua', wall2: 'snow', floor: 'butter', floor2: 'honey', trim: 'blue', wood: 'larch' },
  says: [
    'In you go. Brown one end, clear the other.',
    'Don’t pull the chain. …You pulled the chain.',
    'The duck’s the boss. She started as a small duck.',
    'Every drop in this town’s had a bath. Have you?',
    'Has anybody seen Dave?',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0.6, w: 1.6, h: 2.3, top: 'arch', c: 'blue' },
    {
      kind: 'window',
      wall: 'left',
      along: 0.2,
      w: 1.5,
      h: 1.5,
      up: 1.3,
      top: 'round',
      bars: 'none',
      c: 'blue',
    },
  ],
  pieces: [
    { p: 'in_treatment_pipe', wall: ['back', 0, 2.75], o: { w: 11 } },
    { p: 'in_treatment_pool', at: [4.4, 0, 1.7], o: { what: 'mud', r: 1.4 } },
    { p: 'in_treatment_pool', at: [0.6, 0, 1.75], o: { what: 'suds', r: 1.75 } },
    { p: 'in_treatment_duck', at: [0.6, 0, 1.85], deg: 14, o: { s: 1, up: 0.5 } },
    { p: 'in_treatment_pool', at: [-3.1, 0, 1.8], o: { what: 'clean', r: 1.4 } },
    { p: 'in_treatment_loofahs', wall: ['back', 5.6], o: { n: 4 } },
    { p: 'in_treatment_shower', at: [3.7, 0, -1.6], deg: -18 },
    { p: 'in_treatment_drop', at: [-3.2, 0, -1.4], deg: 14, o: { s: 1.15, tied: true } },
    { p: 'in_treatment_drop', at: [-4.5, 0, -0.7], deg: 26, o: { s: 0.85, bow: 'sunflower' } },
    { p: 'in_treatment_drop', at: [-4.9, 0, -2.0], deg: 30, o: { s: 0.7, bow: 'flamingo' } },
    { p: 'in_rest_lantern', at: [3.0, 0, 0.0], o: { drop: 0, skin: 'blue', power: 2.1, s: 1.6 } },
    { p: 'in_rest_lantern', at: [-2.6, 0, 0.0], o: { drop: 0, skin: 'blue', power: 2.1, s: 1.6 } },
    { p: 'in_doormat', at: [0.6, 0, -3.8], o: { w: 1.6, skin: 'flamingo' } },
  ],
};
export default room;
