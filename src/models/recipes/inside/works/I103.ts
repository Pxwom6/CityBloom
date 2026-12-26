import { piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  star,
  ball,
  board,
  box,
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
  type P2,
} from '../../../../inside/shapes';
import { steam } from '../../../kit/shelves/insideHome';
import { folk } from '../../../kit/shelves/insideFolk';
import { appears, beltOf, flat, lit, mouse, sandwich, shiny, someone, TAU } from './_works-one';

/** The bottle works: ten green ones on a wall, a ship in the biggest, and a man who blew one too large and went with it. */

const OUT: P2[] = [
  p(0, 0),
  p(0.24, 0),
  p(0.27, 0.03),
  p(0.27, 0.52),
  p(0.22, 0.64),
  p(0.09, 0.74),
  p(0.08, 0.95),
  p(0.105, 0.96),
  p(0.105, 1),
  p(0, 1),
];
/** A bottle 1 tall at `s`. */
const bottleOn = (m: RoomMaker, s: number, c: string, clear = false, n = 14): void =>
  m.part(
    c,
    (t) =>
      lathe(
        t,
        OUT.map(([a, b]) => p(a * s, b * s)),
        n,
      ),
    { gloss: 1, clear, casts: true },
  );

/** A bottle on its side on a cradle, four metres of it, with a ship in, and somebody aboard. */
export const ship = piece({
  id: 'in_i103_ship',
  name: 'Ship in a bottle',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { l: size('How long', 4.6, 2.5, 6, 0.1), skin: skin('meadow') },
  build(o, m) {
    const { l } = o;
    const r = l * 0.235;
    const y = r + 0.42;
    m.part(
      'wood',
      (t) => {
        for (const x of [-l * 0.3, l * 0.08]) {
          soft(t, x - 0.13, x + 0.13, 0, 0.55, -r * 0.85, r * 0.85, 0.03);
          for (const s of [-1, 1])
            soft(t, x - 0.13, x + 0.13, 0.4, 0.98, s * r * 0.86 - 0.12, s * r * 0.86 + 0.12, 0.04);
        }
        soft(t, -l * 0.42, l * 0.2, 0.08, 0.24, -0.12, 0.12, 0.02);
      },
      { gloss: 0.4 },
    );
    // The sea: as high as his boots, and never quite still.
    m.toy(
      {
        name: 'ship in a bottle',
        kind: 'once',
        secs: 5,
        sound: 'bell',
        says: [
          '“Land ho!” It’s the wall. It’s always the wall.',
          'He went in as cabin boy. He can’t get out as captain.',
          'How did they get it in? Very, very slowly.',
        ],
      },
      () => {
        m.part(
          'pool',
          (t) => {
            const N = 10;
            for (let i = 0; i < N; i++) {
              const [x0, x1] = [-l * 0.46 + (i * l * 0.56) / N, -l * 0.46 + ((i + 1) * l * 0.56) / N];
              const h = (x: number) => y - r * 0.34 + sin(x * 6) * 0.05;
              const w = (x: number) => {
                const d = h(x) - y;
                return Math.sqrt(Math.max(0, r * r * 0.86 - d * d));
              };
              facing(
                t,
                [v(x0, h(x0), -w(x0)), v(x1, h(x1), -w(x1)), v(x1, h(x1), w(x1)), v(x0, h(x0), w(x0))],
                [0, 1, 0],
              );
            }
          },
          { gloss: 1 },
        );
        m.move({ k: 'swing', axis: [0, 0, 1], at: [-l * 0.18, y - r * 0.4, 0], by: 0.1, every: 1.7 }, () =>
          m.at({ at: [-l * 0.18, y - r * 0.46, 0], scale: r * 1.12 }, () => {
            m.part(
              'mahogany',
              (t) => {
                const side = (z: number) => [
                  v(-0.72, 0.36, z * 0.5),
                  v(0.62, 0.36, z * 0.5),
                  v(0.42, 0, z * 0.3),
                  v(-0.5, 0, z * 0.3),
                ];
                for (const s of [-1, 1]) {
                  facing(t, side(s * 0.62), [0, 0, s]);
                  facing(t, [v(0.62, 0.36, s * 0.31), v(1.0, 0.44, 0), v(0.42, 0, s * 0.186)], [1, -0.3, s]);
                }
                facing(
                  t,
                  [
                    v(-0.72, 0.36, -0.31),
                    v(0.62, 0.36, -0.31),
                    v(1, 0.44, 0),
                    v(0.62, 0.36, 0.31),
                    v(-0.72, 0.36, 0.31),
                  ],
                  [0, 1, 0],
                );
                facing(
                  t,
                  [v(-0.72, 0.36, -0.31), v(-0.72, 0.36, 0.31), v(-0.5, 0, 0.18), v(-0.5, 0, -0.18)],
                  [-1, 0, 0],
                );
                soft(t, -0.72, -0.34, 0.34, 0.56, -0.28, 0.28, 0.03);
              },
              { gloss: 0.5 },
            );
            m.part(
              'snow',
              (t) => {
                for (const s of [-1, 1])
                  facing(
                    t,
                    [
                      v(-0.7, 0.3, s * 0.305),
                      v(0.62, 0.3, s * 0.3),
                      v(0.62, 0.35, s * 0.312),
                      v(-0.72, 0.35, s * 0.312),
                    ],
                    [0, 0, s],
                  );
              },
              flat,
            );
            m.part('birch', (t) => {
              pipe(t, [v(0.08, 0.34, 0), v(0.08, 1.34, 0)], 0.028, 6);
              pipe(t, [v(0.52, 0.34, 0), v(0.52, 1.1, 0)], 0.024, 6);
            });
            for (const [x, y0, w, h, c] of [
              [0.08, 0.5, 0.42, 0.7, 'cream2'],
              [0.52, 0.52, 0.3, 0.5, 'tomato'],
            ] as const)
              m.part(
                c,
                (t) => {
                  for (let i = 0; i < 4; i++) {
                    const [a, b] = [i / 4, (i + 1) / 4];
                    const q = (k: number, z: number) => v(x + 0.03 + sin(k * Math.PI) * 0.16, y0 + h * k, z);
                    facing(t, [q(a, -w), q(b, -w), q(b, w), q(a, w)], [1, 0, 0]);
                    facing(
                      t,
                      [q(a, -w), q(b, -w), q(b, w), q(a, w)].map(([e, f, g]) => v(e - 0.012, f, g)),
                      [-1, 0, 0],
                    );
                  }
                },
                { gloss: 0.1 },
              );
            m.part('sunflower', (t) => board(t, [p(0.08, 1.36), p(-0.2, 1.29), p(0.08, 1.22)], -0.01, 0.02));
            m.at({ at: [-0.5, 0.56, 0], deg: -70, scale: 0.72 }, () => mouse(m, 'mist', 'cap'));
          }),
        );
      },
    );
    // The bottle, over all of it, and its cork, which is a door.
    m.at({ at: [-l / 2, y, 0], tip: -90 }, () => {
      m.part(
        o.skin,
        (t) =>
          lathe(
            t,
            [
              p(0, 0),
              p(r * 0.86, 0),
              p(r, l * 0.03),
              p(r, l * 0.56),
              p(r * 0.8, l * 0.68),
              p(r * 0.4, l * 0.77),
              p(r * 0.36, l * 0.95),
              p(r * 0.44, l * 0.96),
              p(r * 0.44, l),
              p(r * 0.34, l),
            ],
            26,
          ),
        { gloss: 1, clear: true, casts: false },
      );
      // (Below the water it is as green as it can be, or nobody would see it was a bottle.)
      m.part(
        o.skin,
        (t) => {
          const q: P2[] = [
            p(0, 0),
            p(r * 0.86, 0),
            p(r * 1.01, l * 0.03),
            p(r * 1.01, l * 0.56),
            p(r * 0.81, l * 0.68),
            p(r * 0.41, l * 0.77),
          ];
          const [a0, a1] = [-1.18, 1.18];
          for (let i = 0; i < 12; i++)
            for (let k = 0; k + 1 < q.length; k++) {
              const [g, e] = [a0 + ((a1 - a0) * i) / 12, a0 + ((a1 - a0) * (i + 1)) / 12];
              const at = (u: number, c: P2) => v(cos(u) * c[0], c[1], sin(u) * c[0]);
              facing(
                t,
                [at(g, q[k]!), at(e, q[k]!), at(e, q[k + 1]!), at(g, q[k + 1]!)],
                [cos((g + e) / 2), k === 0 ? -1 : 0, sin((g + e) / 2)],
              );
            }
          for (const [y0, R] of [
            [l * 0.03, r],
            [l * 0.56, r],
            [l * 0.96, r * 0.42],
          ] as const)
            hoop(t, 0, y0, 0, R, 0.045, 28, 5);
        },
        { gloss: 1 },
      );
      m.part('waffle', (t) => drum(t, 0, 0, l * 0.93, l * 1.07, r * 0.35, 16, 0.03), { gloss: 0.1 });
    });
    m.lamp([-l * 0.18, y + r * 0.6, -r * 0.5], 'bulb', 0.9, 2.6);
    m.solid(-l / 2, l * 0.22, -r, r, y + r);
    m.solid(l * 0.22, l * 0.55, -r * 0.4, r * 0.4, y + r * 0.4, y - r * 0.4);
    m.place([-l * 0.1, 0, -r - 0.65], 'watch', 'stand', 180);
  },
});

/** Ten green bottles, standing on a wall. You know how it goes. */
export const ten = piece({
  id: 'in_i103_ten',
  name: 'Ten green bottles',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    w: size('Width', 5, 3, 7, 0.1),
    h: size('The wall', 1.15, 0.6, 1.8, 0.05),
    skin: skin('brickred'),
  },
  build(o, m) {
    const { w, h } = o;
    m.part(
      o.skin,
      (t) => {
        soft(t, -w / 2, w / 2, 0, h, -0.17, 0.17, 0.015, true);
      },
      { gloss: 0.08 },
    );
    for (const odd of [0, 1])
      m.part(
        odd ? `${o.skin}-` : `${o.skin}+`,
        (t) => {
          const [bw, bh] = [0.36, 0.145];
          for (let r = 0; (r + 1) * bh < h; r++)
            for (let i = 0; i * bw < w; i++) {
              if ((i * 3 + r * 5) % 4 !== odd) continue;
              const a = -w / 2 + i * bw + (r % 2 ? bw / 2 : 0) + 0.01;
              const b = Math.min(w / 2, a + bw - 0.02);
              if (b - a > 0.06)
                box(t, a, b, r * bh + 0.012, (r + 1) * bh - 0.012, -0.176, -0.17, [
                  'z+',
                  'y-',
                  'x-',
                  'x+',
                  'y+',
                ]);
            }
        },
        flat,
      );
    m.part('stone', (t) => soft(t, -w / 2 - 0.05, w / 2 + 0.05, h, h + 0.09, -0.23, 0.23, 0.02), {
      gloss: 0.3,
    });
    // Somebody has thought ahead: a mattress.
    m.part('periwinkle', (t) => soft(t, -w / 2 + 0.1, w / 2 - 0.1, 0.02, 0.26, -0.98, -0.3, 0.1), {
      gloss: 0.05,
    });
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 12; i++) {
          const x = -w / 2 + 0.3 + (i * (w - 0.6)) / 11;
          soft(t, x - 0.045, x + 0.045, 0.24, 0.268, -0.93, -0.35, 0.01);
        }
      },
      flat,
    );
    for (let i = 0; i < 10; i++) {
      const x = w / 2 - 0.28 - (i * (w - 0.56)) / 9;
      m.toy(
        {
          name: 'green bottle',
          kind: 'once',
          secs: 2.6,
          sound: 'pop',
          note: 9 - i,
          says: [
            'Nine.',
            'And if one green bottle…',
            'It’s all right. It’s back.',
            'Whoops.',
            'There’ll be ten again in a minute. There always are.',
          ],
        },
        () =>
          m.move({ k: 'bob', way: [0, -h + 0.42, -0.62], every: 2.6 }, () =>
            m.move({ k: 'swing', axis: [1, 0, 0], at: [x, h + 0.35, 0], by: -0.5, every: 1.3 }, () =>
              m.at({ at: [x, h + 0.09, 0], scale: 1 }, () => {
                bottleOn(m, 0.68, i % 3 === 1 ? 'leaf' : 'green', false, 12);
                m.part('snow', (t) => soft(t, -0.09, 0.09, 0.13, 0.27, -0.19, -0.17, 0.01), { gloss: 0.4 });
              }),
            ),
          ),
      );
    }
    m.solid(-w / 2, w / 2, -0.98, 0.2, h);
    m.place([0.4, 0, -1.6], 'watch', 'stand', 180);
  },
});

/** The glass blower. He was told: little puffs. */
export const blower = piece({
  id: 'in_i103_blower',
  name: 'Glass blower',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { up: size('How high he goes', 1.6, 0.5, 2.4, 0.1), skin: skin('flamingo', 'Bubble') },
  build(o, m) {
    m.part('iron', (t) => drum(t, 0, 0, 0, 0.06, 0.52, 20, 0.02), { gloss: 0.6 });
    m.toy(
      {
        name: 'glass blower',
        kind: 'once',
        secs: 7,
        sound: 'whee',
        says: [
          '“Mmmmmf!” (He says don’t worry.)',
          'There he goes. Tuesdays, mostly.',
          'He’s never once let go. Sixteen years.',
          'Biggest one yet! Mind the lamp!',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, o.up, 0], every: 7 }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 2.5, 0], by: 0.13, every: 2.3 }, () => {
            m.at({ at: [0, 0.06, 0] }, () => {
              someone(
                m,
                {
                  face: { skin: 1, hair: 5, cut: 3, hat: 0, shirt: 3, glasses: false },
                  age: 45,
                  wear: 'apron',
                },
                { armL: [-158, -8], armR: [-158, 8], head: [16, 0] },
              );
              // His cheeks.
              m.part(
                'rose',
                (t) => {
                  for (const s of [-1, 1]) ball(t, s * 0.155, 1.19, -0.2, 0.105, 0.95, 9, 6);
                },
                { gloss: 0.5 },
              );
            });
            m.part('steel', (t) => pipe(t, [v(0, 1.3, -0.38), v(0, 2.06, -0.2)], 0.03, 7), shiny);
            m.move(
              { k: 'swing', axis: [0, 1, 0], at: [0, 2.1, -0.2], by: 0.3, every: 3 },
              () => {
                m.part(o.skin, (t) => ball(t, 0, 2.46, -0.16, 0.42, 1.02, 18, 10), {
                  gloss: 1,
                  clear: true,
                  glow: 0.5,
                  casts: false,
                });
                m.part(
                  'snow',
                  (t) => {
                    for (const [a, b] of [
                      [-0.16, 0.2],
                      [-0.23, 0.08],
                    ] as const)
                      ball(t, a, 2.46 + b, -0.46, 0.045, 1.4, 6, 4);
                  },
                  flat,
                );
              },
              false,
            );
            appears(m, [0, 2.06, -0.2], () =>
              m.part(o.skin, (t) => ball(t, 0, 2.8, -0.2, 0.78, 1, 20, 11), {
                gloss: 1,
                clear: true,
                glow: 0.3,
              }),
            );
          }),
        );
      },
    );
    m.lamp([0, 1.9, -0.9], 'flamingo', 0.5, 2.5);
    m.place([-1.1, 0, -0.5], 'watch', 'stand', 110);
  },
});

/** One of the older bottles. It has been a while since anybody took the cork out, and he had just got off to sleep. */
export const genie = piece({
  id: 'in_i103_genie',
  name: 'Bottle with somebody in it',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('lagoon', 'Who is in it'), s: size('How big he is', 1.9, 1, 2.6, 0.05) },
  build(o, m) {
    m.part('oak', (t) => {
      drum(t, 0, 0, 0, 0.12, 0.42, 16, 0.03);
      for (let i = 0; i < 3; i++)
        ball(t, cos(i * 2.094) * 0.34, 0.03, sin(i * 2.094) * 0.34, 0.07, 0.8, 7, 4);
    });
    m.part('plum', (t) => drum(t, 0, 0, 0.12, 0.17, 0.36, 16, 0.02), shiny);
    // Round, with a very long neck.
    m.part(
      'violet',
      (t) =>
        lathe(
          t,
          [
            p(0.12, 0.17),
            p(0.27, 0.22),
            p(0.33, 0.38),
            p(0.26, 0.55),
            p(0.1, 0.68),
            p(0.065, 0.95),
            p(0.1, 1.0),
          ],
          18,
        ),
      { gloss: 1, clear: true, glow: 0.35, casts: true },
    );
    m.part(
      'gold',
      (t) => {
        hoop(t, 0, 0.69, 0, 0.1, 0.026, 14, 6);
        hoop(t, 0, 0.98, 0, 0.085, 0.024, 14, 6);
        for (let i = 0; i < 7; i++)
          ball(t, cos(i * 0.898) * 0.33, 0.38, sin(i * 0.898) * 0.33, 0.035, 1, 7, 4);
      },
      shiny,
    );
    const talk = 2.0;
    m.toy(
      {
        name: 'old bottle',
        kind: 'once',
        secs: 12,
        sound: 'pop',
        hush: 0.6,
        then: [
          ['steam', 0.2],
          ['gong', 1.1, 3],
          ['chime', talk + 0.6, 7],
          ['chime', talk + 2.2, 9],
          ['chime', talk + 3.8, 11],
          ['snore', talk + 5.8],
          ['pop', 11.2, -4],
        ],
        says: [
          'You have three wishes. That was one of them. Sorry.',
          'A thousand years! In THERE! With no window!',
          'Wish number one: tea. Wish two: a biscuit. Anyone got a three?',
          'He says he can do anything. Not Mondays.',
          'He only wanted somebody to rub the other side.',
        ],
      },
      () => {
        m.far(() => {
          // The cork leaves.
          m.passes(
            [1.9, -0.9, -0.7],
            () => m.part('waffle', (t) => drum(t, 0, 0, 0.98, 1.14, 0.075, 10, 0.02)),
            {
              after: 0,
              lasts: 1.2,
              up: 1.6,
            },
          );
          // Out he comes, thin end first.
          const s = o.s;
          const body = () =>
            m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 1, 0], by: 0.07, every: 3.2 }, () =>
              m.move({ k: 'bob', way: [0, 0.14, 0], every: 2.6 }, () => {
                m.part(
                  o.skin,
                  (t) =>
                    pipe(
                      t,
                      [
                        v(0, 0.98, 0),
                        v(0.16, 1.12, 0.03),
                        v(0.06, 1.3, 0.06),
                        v(-0.18, 1.42, 0.02),
                        v(-0.04, 1.6, 0),
                      ],
                      [0.05, 0.09, 0.14, 0.22, 0.2 * s],
                      12,
                    ),
                  { gloss: 0.3, glow: 0.35, casts: false },
                );
                m.at({ at: [0, 1.42, 0], scale: s }, () => {
                  folk(m, {
                    ...{ c: o.skin, belly: 'pool', ear: 'cat', inner: 'pool', muzzle: 'pool', nose: 'plum' },
                    ...{ arms: 'front', tail: 'none', fat: 1.05, feet: o.skin },
                    body: () => {
                      m.part(
                        'plum',
                        (t) => {
                          for (const q of [-1, 1])
                            pipe(
                              t,
                              [v(q * 0.13, 0.5, -0.02), v(q * 0.2, 0.32, -0.02), v(q * 0.17, 0.14, -0.03)],
                              [0.055, 0.05, 0.035],
                              7,
                            );
                        },
                        shiny,
                      );
                      m.part(
                        'gold',
                        (t) => {
                          hoop(t, 0, 0.13, 0, 0.21, 0.026, 18, 6);
                          for (const q of [-1, 1]) ball(t, q * 0.13, 0.34, -0.25, 0.066, 0.7, 8, 4);
                        },
                        shiny,
                      );
                    },
                    head: () => {
                      m.part('gold', (t) => ball(t, 0, 0.13, -0.185, 0.032, 1, 8, 5), lit);
                      // Eyebrows. He has been practising them.
                      m.part('plum', (t) => {
                        for (const q of [-1, 1])
                          pipe(
                            t,
                            [v(q * 0.04, 0.1, -0.2), v(q * 0.09, 0.125, -0.19), v(q * 0.14, 0.105, -0.17)],
                            0.014,
                            5,
                          );
                      });
                    },
                  });
                });
              }),
            );
          m.appear([0, 1, 0], body, { after: 0.55, lasts: 10.3 });
          m.cue({ after: 0.5, lasts: 10.5 }, () => m.lamp([0, 2.1, -1.1], 'aqua', 2.4, 5.5));
          // Three wishes: three stars; each does what it can.
          for (const i of [0, 1, 2])
            m.appear(
              [0, 1.9, -0.6],
              () =>
                m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.16 }, () =>
                  m.move(
                    {
                      k: 'swing',
                      axis: [0, 0, 1],
                      at: [cos(i * 2.094) * 0.95, 2.0, sin(i * 2.094) * 0.95],
                      by: 0.5,
                      every: 1.3,
                    },
                    () =>
                      m.at({ at: [cos(i * 2.094) * 0.95, 2.0, sin(i * 2.094) * 0.95] }, () => {
                        const c = ['sunflower', 'rose', 'mint'][i]!;
                        for (const deg of [0, 90])
                          m.at({ deg }, () =>
                            m.part(c, (t) => board(t, star(5, 0.17, 0.075), -0.02, 0.04), lit),
                          );
                      }),
                  ),
                ),
              { after: talk + 0.6 + i * 1.6, lasts: 9 - i * 1.6 - 0.9 },
            );
          for (let i = 0; i < 9; i++)
            m.passes(
              [cos(i * 2.4) * 0.7, 0.9, sin(i * 2.4) * 0.7],
              () =>
                m.part(i % 2 ? 'pool' : o.skin, (t) => ball(t, 0, 1.05, 0, 0.1 + 0.03 * (i % 3), 0.9, 8, 5), {
                  glow: 0.3,
                  casts: false,
                }),
              { after: 0.1 + i * 0.09, lasts: 0.9, up: 0.3 },
            );
        });
        m.vanish([0, 1.02, 0], () => m.part('waffle', (t) => drum(t, 0, 0, 0.98, 1.14, 0.075, 10, 0.02)), {
          flat: true,
        });
      },
    );
    m.solidRound(0, 0, 0.42, 1.1);
  },
});

/** The furnace: round, white hot in every hole, with its cone up through the roof. */
export const furnace = piece({
  id: 'in_i103_furnace',
  name: 'Glass furnace',
  shelf: 'work',
  zero: 'middle',
  solid: 'round',
  params: {
    r: size('How big', 1.1, 0.7, 1.6, 0.05),
    h: size('How tall', 4, 2.5, 5, 0.1),
    skin: skin('ivory'),
  },
  build(o, m) {
    const { r, h } = o;
    m.part(
      o.skin,
      (t) =>
        lathe(
          t,
          [
            p(0, 0),
            p(r * 1.05, 0),
            p(r * 1.05, 0.16),
            p(r, 0.2),
            p(r, 1.25),
            p(r * 0.92, 1.55),
            p(r * 0.55, 2.1),
            p(r * 0.42, h),
            p(0, h),
          ],
          24,
        ),
      { gloss: 0.35 },
    );
    m.part(
      'brick',
      (t) => {
        for (const [y, k] of [
          [1.28, 1.01],
          [0.2, 1.03],
        ] as const)
          hoop(t, 0, y, 0, r * k, 0.06, 24, 6);
        hoop(t, 0, 2.12, 0, r * 0.56, 0.05, 20, 5);
      },
      { gloss: 0.3 },
    );
    const holes = [-62, -20, 22, 64];
    m.toy(
      {
        name: 'furnace',
        on: true,
        sound: 'fire',
        says: [
          'Fourteen hundred degrees. Bring a jumper anyway.',
          'Sand goes in. Jam jars come out. Nobody’s sure of the middle.',
        ],
      },
      () => {
        for (const [i, deg] of holes.entries())
          m.at({ deg }, () => {
            const q = (k: number): P2[] =>
              Array.from({ length: 12 }, (_, j) =>
                p(cos((j / 12) * TAU) * 0.21 * k, 0.82 + sin((j / 12) * TAU) * 0.24 * k),
              );
            m.part('tangerine', (t) => board(t, q(1), -r - 0.03, 0.1), { ...flat, glow: 0.7 });
            m.move({ k: 'flicker', at: [0, 0.82, -r - 0.04], by: 0.22, rate: 0.5 + i * 0.1 }, () =>
              m.part('neonyellow', (t) => board(t, q(0.62), -r - 0.045, 0.01), { ...flat, glow: 1 }),
            );
          });
        m.lamp([-0.7, 0.9, -r - 0.9], 'flame', 1.6, 5);
      },
    );
    for (const deg of holes)
      m.at({ deg }, () =>
        m.part(
          'brick',
          (t) =>
            pipe(
              t,
              Array.from({ length: 15 }, (_, j) =>
                v(cos((j / 14) * TAU) * 0.24, 0.82 + sin((j / 14) * TAU) * 0.27, -r - 0.02),
              ),
              0.045,
              6,
            ),
          { gloss: 0.3 },
        ),
      );
    steam(m, 0, h, 0, 2, 'snow', 2);
    m.place([0.2, 0, -r - 0.7], 'work', 'work', 180);
  },
});

/** Bottles for everything: milk, pop, ink, a letter, and feet. */
export const line = piece({
  id: 'in_i103_belt',
  name: 'Bottles, going by',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Length', 4.4, 2, 8, 0.1), skin: skin('three') },
  build(o, m) {
    beltOf(
      m,
      {
        w: o.w,
        n: 7,
        slow: 15,
        skin: o.skin,
        sound: 'chime',
        says: [
          'One’s got a letter in. It says “Dear bottle”.',
          'That one’s for feet. It’s had a jumper knitted.',
          'Clink. Clink. Clink. Clonk? Oh. That one’s plastic.',
        ],
      },
      (i) => {
        if (i === 3) {
          // The hot water bottle, in its jumper.
          m.at({ lean: 6 }, () => {
            m.part(
              'tomato',
              (t) => {
                soft(t, -0.17, 0.17, 0, 0.42, -0.07, 0.07, 0.07);
                for (const s of [-1, 1]) pipe(t, [v(s * 0.15, 0.36, 0), v(s * 0.25, 0.22, -0.02)], 0.045, 6);
              },
              { gloss: 0.05 },
            );
            m.part(
              'snow',
              (t) => {
                for (const y of [0.12, 0.24]) soft(t, -0.175, 0.175, y, y + 0.045, -0.078, 0.078, 0.02);
              },
              { gloss: 0.05 },
            );
            m.part(
              'pool',
              (t) => {
                drum(t, 0, 0, 0.41, 0.52, 0.05, 9, 0.01);
              },
              shiny,
            );
          });
          return;
        }
        const c = ['leaf', 'pool', 'marigold', '', 'flamingo', 'green', 'plum'][i]!;
        bottleOn(m, 0.52 + (i % 3) * 0.07, c, i === 1, 12);
        if (i === 1) m.part('cream2', (t) => pipe(t, [v(-0.05, 0.06, 0), v(0.05, 0.34, 0)], 0.055, 8));
        else
          m.part(
            'snow',
            (t) => lathe(t, [p(0.146, 0.1), p(0.152, 0.12), p(0.152, 0.22), p(0.146, 0.24)], 12),
            { gloss: 0.3 },
          );
      },
    );
    m.place([0.5, 0, 0.8], 'work', 'work', 0);
    m.place([-o.w * 0.28, 0, 0.8], 'work', 'work', 0);
  },
});

/** Lunch, in a jar. It went in easily. */
export const jar = piece({
  id: 'in_i103_lunch',
  name: 'Sandwich in a jar',
  shelf: 'work',
  zero: 'middle',
  params: {},
  build(_o, m) {
    m.part(
      'three',
      (t) => {
        drum(t, 0, 0, 0.5, 0.58, 0.36, 18, 0.02);
        for (let i = 0; i < 3; i++)
          pipe(
            t,
            [v(cos(i * 2.1) * 0.2, 0.52, sin(i * 2.1) * 0.2), v(cos(i * 2.1) * 0.32, 0, sin(i * 2.1) * 0.32)],
            0.035,
            6,
          );
      },
      { gloss: 0.6 },
    );
    m.toy(
      {
        name: 'sandwich in a jar',
        kind: 'once',
        secs: 1.8,
        sound: 'chime',
        says: [
          'He can see it. That’s the worst part.',
          'We’ve sent for longer arms.',
          'You try. No, everybody’s tried.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.58, 0], by: 0.12, every: 0.45 }, () => {
          m.at({ at: [0, 0.64, 0], deg: 25 }, () => sandwich(m, 1.75));
          m.part(
            'ice',
            (t) =>
              lathe(
                t,
                [
                  p(0, 0.58),
                  p(0.29, 0.58),
                  p(0.32, 0.64),
                  p(0.32, 1.1),
                  p(0.16, 1.26),
                  p(0.16, 1.36),
                  p(0.19, 1.37),
                  p(0.19, 1.42),
                  p(0.15, 1.42),
                ],
                18,
              ),
            { gloss: 1, clear: true, casts: false },
          );
        }),
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I103',
  name: 'Bottle works',
  w: 12.8,
  d: 7.8,
  h: 4.1,
  floor: 'tiles',
  paper: 'half',
  paint: { floor: 'biscuit', floor2: 'almond', wall2: 'teal' },
  says: [
    'Nine… ten. Phew.',
    'Little puffs. LITTLE puffs.',
    'It’s half full. No, half empty. No, it’s a vase.',
    'Don’t sneeze.',
    'There’s a letter in this one! It’s a bill.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -0.8, w: 1.9, h: 2.8, top: 'arch', c: 'sunflower' },
    { kind: 'window', wall: 'back', along: 3.4, w: 2.8, h: 1.3, up: 2.2, bars: 'grid' },
    { kind: 'window', wall: 'left', along: -0.5, w: 1.8, h: 1.7, up: 1.4, bars: 'grid' },
    { kind: 'window', wall: 'front', along: 3.4, w: 1.8, h: 1.6, up: 1 },
    { kind: 'window', wall: 'front', along: -4.4, w: 1.8, h: 1.6, up: 1 },
  ],
  pieces: [
    { p: 'in_i103_furnace', at: [0.35, 0, 2.5], o: { r: 1.05, h: 3.9 } },
    { p: 'in_i103_ten', at: [-3.7, 0, 3.05], o: { w: 5 } },
    { p: 'in_i103_ship', at: [3.95, 0, 0.75], deg: 10, flip: true, o: { l: 4.4 } },
    { p: 'in_i103_blower', at: [-0.7, 0, -0.55], deg: 8 },
    { p: 'in_i103_genie', at: [1.75, 0, -1.5] },
    { p: 'in_i103_belt', at: [-3.9, 0, -1.0], deg: 5, o: { w: 4 } },
    { p: 'in_i103_lunch', at: [3.2, 0, -2.4] },
    { p: 'in_w1_lamp', at: [3.6, 0, -1.4], o: { drop: 0.8, skin: 'three' } },
    { p: 'in_w1_lamp', at: [-1.9, 0, 0.9], o: { drop: 0.7, skin: 'three' } },
    { p: 'in_w1_lamp', at: [-4.3, 0, -1.9], o: { drop: 0.8, skin: 'three' } },
    { p: 'in_doormat', at: [-0.8, 0, -3.5], o: { w: 1.5 } },
  ],
};
export default room;
