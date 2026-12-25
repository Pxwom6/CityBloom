import { pick, piece, size, skin } from '../../../../inside/furniture';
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
  round,
  sin,
  soft,
  star,
  v,
  type V3,
} from '../../../../inside/shapes';
import { good } from '../../../kit/shelves/insideGoods';
import {
  shiny,
  satin,
  matt,
  flat,
  lit,
  glass,
  TAU,
  SIDES,
  bx,
  egg,
  rod,
  plate,
  smile,
  disc,
  eyes,
  HEAD,
  folk,
  bird,
  facing2,
} from './_works-three';

/** The sky farm: beds up a stalk, a cow in the lift, and a rabbit under somebody else's carrot. */

/** What grows here, by the plant. */
const grow = (m: RoomMaker, of: string, i: number, s: number): void =>
  m.at({ scale: s, deg: i * 77 }, () => good(m, of, i));

/** The stalk everything is on: round beds one above another like the floors outside, and a can that goes round them. */
export const stalk = piece({
  id: 'in_i222_stalk',
  name: 'Beds up a stalk',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 3.95, 2.4, 5, 0.05), skin: skin('leaf') },
  build(o, m) {
    const h = o.h;
    const twist = (k: number, off: number): V3 => v(cos(k * 7 + off) * 0.1, k * h, sin(k * 7 + off) * 0.1);
    m.part(
      o.skin,
      (t) => {
        for (const off of [0, 2.1, 4.2])
          pipe(
            t,
            Array.from({ length: 13 }, (_, i) => twist(i / 12, off)),
            Array.from({ length: 13 }, (_, i) => 0.17 - i * 0.004),
            7,
          );
      },
      { gloss: 0.4 },
    );
    m.part(
      `${o.skin}+`,
      (t) => {
        for (const [y, a, s] of [
          [0.95, 0.6, 1],
          [1.75, 3.4, 0.9],
          [2.75, 5.2, 0.8],
          [3.3, 1.9, 0.7],
        ] as const) {
          const [c, q] = [cos(a), sin(a)];
          const at = (r: number, w: number, up: number): V3 => v(c * r - q * w, y + up, q * r + c * w);
          facing2(t, [
            at(0.15, 0, 0),
            at(0.4 * s, 0.18 * s, 0.12),
            at(0.8 * s, 0, 0.02),
            at(0.4 * s, -0.18 * s, 0.12),
          ]);
          facing2(t, [
            at(0.15, 0, -0.02),
            at(0.4 * s, 0.18 * s, 0.1),
            at(0.8 * s, 0, 0),
            at(0.4 * s, -0.18 * s, 0.1),
          ]);
        }
      },
      { gloss: 0.4, crease: 0 },
    );
    m.solidRound(0, 0, 1.15, 2.4);
    const beds: [number, number, number, number, string, string, number][] = [
      [0.42, 1.42, 0.0, 0.0, 'greens', 'waffle', 10],
      [1.38, 0.98, 0.22, -0.1, 'strawberries', 'apricot', 7],
      [2.2, 0.68, -0.16, -0.04, 'carrots', 'waffle', 5],
    ];
    beds.forEach(([y, r, x, z, of, c, n], j) => {
      m.part(
        c,
        (t) =>
          lathe(
            t,
            [
              p(0.1, y - 0.22),
              p(r * 0.6, y - 0.2),
              p(r * 0.98, y - 0.04),
              p(r, y + 0.13),
              p(r - 0.07, y + 0.13),
              p(r - 0.09, y + 0.03),
            ],
            26,
            x,
            z,
          ),
        matt,
      );
      m.part('cocoa', (t) => disc(t, x, y + 0.06, z, r - 0.08, 24), matt);
      m.toy(
        {
          name: ['lettuces', 'strawberries', 'carrots'][j]!,
          kind: 'once',
          secs: 1.2,
          sound: 'boing',
          note: j * 4,
          says: [
            ['Boing. Fresh.', 'First floor: salad.'],
            ['Second floor: pudding.', 'One for the basket, one for me, one for me.'],
            ['Third floor: carrots. Their feet are on the fourth.', 'They grow up. And also down.'],
          ][j]!,
        },
        () => {
          for (let g = 0; g < 2; g++)
            m.move({ k: 'bob', way: [0, 0.13 + g * 0.06, 0], every: 0.6 }, () => {
              for (let i = g; i < n; i += 2) {
                const a = (i / n) * TAU + j;
                m.at({ at: [x + cos(a) * (r - 0.32), y + 0.06, z + sin(a) * (r - 0.32)] }, () =>
                  grow(m, of, i, [2.1, 2.3, 2][j]!),
                );
              }
            });
        },
      );
    });
    // The can, going round the first floor.
    m.toy(
      {
        name: 'watering can',
        on: true,
        sound: 'water',
        says: ['It goes round once a morning.', 'You’ll want to duck about… now.'],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.045 }, () => {
          m.part(
            'chrome',
            (t) => pipe(t, [v(0, 1.72, 0), v(-0.8, 1.72, 0), v(-1.35, 1.66, 0)], 0.028, 6),
            shiny,
          );
          m.at({ at: [-1.38, 1.36, 0], tip: 24 }, () => {
            m.part(
              'pool',
              (t) => {
                drum(t, 0, 0, -0.12, 0.16, 0.16, 14, 0.02);
                pipe(t, [v(-0.12, -0.06, 0), v(-0.4, 0.12, 0)], [0.05, 0.035], 7);
                pipe(t, [v(-0.38, 0.1, 0), v(-0.47, 0.16, 0)], [0.04, 0.09], 9);
                pipe(t, bend([0.12, 0.14, 0], [0.42, 0.12, 0], [0.13, -0.08, 0], 6), 0.026, 6);
              },
              shiny,
            );
          });
          for (let i = 0; i < 7; i++)
            m.move({ k: 'ride', way: [-0.12, -0.95, 0], every: 0.9, phase: i / 7 }, () =>
              m.part(
                'pool',
                (t) => ball(t, -1.84 + (i % 3) * 0.05, 1.36, ((i * 3) % 5) * 0.035 - 0.07, 0.024, 1.5, 6, 4),
                { ...shiny, casts: false },
              ),
            );
        }),
    );
    m.place([-0.4, 0, -1.95], 'work', 'work', 170);
  },
});

/** The lift. She was told grass is on six. */
export const lift = piece({
  id: 'in_i222_lift',
  name: 'Lift, with a cow',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {
    h: size('Height', 3.95, 2.4, 5, 0.05),
    r: size('How wide', 0.82, 0.6, 1.2, 0.02),
    skin: skin('sunflower'),
  },
  build(o, m) {
    const { h, r } = o;
    m.part(
      o.skin,
      (t) => {
        drum(t, 0, 0, 0, 0.14, r + 0.12, 26, 0.04);
        drum(t, 0, 0, h - 0.16, h - 0.01, r + 0.12, 26, 0.03);
        for (let i = 0; i < 3; i++) {
          const a = 0.55 + (i / 3) * TAU;
          pipe(t, [v(cos(a) * r, 0.1, sin(a) * r), v(cos(a) * r, h - 0.1, sin(a) * r)], 0.05, 7);
        }
      },
      shiny,
    );
    m.part('ice', (t) => lathe(t, [p(r - 0.02, 0.14), p(r - 0.02, h - 0.16)], 26), glass);
    m.toy(
      {
        name: 'lift',
        on: true,
        sound: 'moo',
        says: [
          'Mooooving up.',
          'Second floor: strawberries. No, madam. Not here, madam.',
          'She only wanted the grass on six.',
          'She holds the door for people. She’s very well brought up.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, h - 2.15, 0], every: 13 }, () => {
          m.part('snow', (t) => drum(t, 0, 0, 0.15, 0.22, r - 0.07, 22, 0.02), satin);
          m.part('ink', (t) => rod(t, v(0, 1.9, 0.3), v(0, h, 0.3), 0.012, 4));
          m.at({ at: [0, 0.22, 0.05], deg: -14, scale: 1.38 }, () =>
            folk(m, {
              c: 'snow',
              belly: 'icing',
              muzzle: 'icing',
              ear: 'floppy',
              arms: 'front',
              tail: 'long',
              nose: 'plum',
              feet: 'ink',
              fat: 1.2,
              head: () => {
                m.part(
                  'larch',
                  (t) => {
                    for (const s of SIDES)
                      pipe(
                        t,
                        [v(s * 0.13, 0.14, 0), v(s * 0.2, 0.24, 0), v(s * 0.16, 0.32, 0)],
                        [0.036, 0.028, 0.006],
                        6,
                      );
                  },
                  satin,
                );
                m.part('ink', (t) => egg(t, 0.12, 0.09, -0.12, 0.1, 0.1, 0.075, 9, 5), matt);
              },
              body: () => {
                m.part(
                  'ink',
                  (t) => {
                    egg(t, 0.2, 0.42, 0.02, 0.085, 0.12, 0.13, 9, 5);
                    egg(t, -0.17, 0.24, 0.06, 0.09, 0.085, 0.13, 9, 5);
                  },
                  matt,
                );
                m.part('tomato', (t) => hoop(t, 0, 0.51, -0.02, 0.165, 0.025, 14, 5), satin);
                m.part(
                  'gold',
                  (t) => lathe(t, [p(0, 0.5), p(0.03, 0.49), p(0.06, 0.4), p(0, 0.4)], 10, 0, -0.2),
                  shiny,
                );
                // A bag, for the shopping.
                m.at({ at: [0.27, 0.12, -0.1] }, () => {
                  m.part(
                    'teal',
                    (t) => {
                      soft(t, -0.1, 0.1, 0, 0.17, -0.05, 0.05, 0.02);
                      pipe(t, bend([-0.06, 0.16, 0], [0, 0.36, 0], [0.06, 0.16, 0], 5), 0.013, 5);
                    },
                    satin,
                  );
                });
              },
            }),
          );
        });
      },
    );
    // Which floor: it goes to six, and one that nobody talks about.
    m.at({ at: [0, 0, -r - 0.12] }, () => {
      for (let i = 0; i < 6; i++)
        m.move(
          { k: 'flicker', at: [(i - 2.5) * -0.13, 0.07, 0], by: 0.2, rate: 0.3 + i * 0.05 },
          () =>
            m.part(
              ['neonpink', 'neonyellow', 'neongreen'][i % 3]!,
              (t) => ball(t, (i - 2.5) * -0.13, 0.07, 0.015, 0.04, 1, 7, 4),
              lit,
            ),
          false,
        );
    });
  },
});

/** Upstairs grows carrots. Downstairs there is a rabbit with a napkin on. He can wait. */
export const carrot = piece({
  id: 'in_i222_carrot',
  name: 'Carrot from upstairs',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { h: size('The ceiling', 4, 2.4, 6, 0.05), l: size('How far through', 1.35, 0.6, 2, 0.05) },
  build(o, m) {
    const { h, l } = o;
    m.part(
      'cocoa',
      (t) => {
        for (let i = 0; i < 9; i++) {
          const a = i * 0.7;
          ball(t, cos(a) * 0.42, h - 0.05, sin(a) * 0.42, 0.13 + (i % 3) * 0.03, 0.6, 7, 4);
        }
      },
      matt,
    );
    m.toy(
      {
        name: 'carrot from upstairs',
        sound: 'creak',
        says: [
          'Any day now.',
          'Creeeeak… nearly.',
          'He’s been coming since it was a radish.',
          'It belongs to the third floor. The end of it doesn’t.',
        ],
      },
      () => {
        m.move({ k: 'open', way: [0, -0.62, 0] }, () => {
          m.part(
            'marigold',
            (t) => {
              lathe(
                t,
                [
                  p(0, h - l),
                  p(0.05, h - l + 0.03),
                  p(0.13, h - l * 0.78),
                  p(0.24, h - l * 0.45),
                  p(0.34, h - l * 0.12),
                  p(0.4, h + 0.42),
                  p(0.3, h + 0.56),
                  p(0, h + 0.6),
                ],
                16,
              );
            },
            { gloss: 0.4 },
          );
          m.part(
            'leaf',
            (t) => {
              for (let i = 0; i < 7; i++) {
                const a = i * 0.9;
                pipe(
                  t,
                  bend(
                    [cos(a) * 0.08, h + 0.55, sin(a) * 0.08],
                    [cos(a) * 0.1, h + 0.95, sin(a) * 0.1],
                    [cos(a) * (0.3 + (i % 2) * 0.15), h + 1.05, sin(a) * 0.3],
                    4,
                  ),
                  [0.05, 0.06, 0.06, 0.045, 0.02],
                  5,
                );
              }
            },
            matt,
          );
          m.part(
            'apricot',
            (t) => {
              for (const [k, a] of [
                [0.7, 4],
                [0.5, 5.2],
                [0.3, 4.4],
                [0.18, 5.6],
                [0.55, 3.4],
              ] as const) {
                const r = 0.36 * (1 - k) + 0.05;
                const way: V3[] = [];
                for (let i = 0; i <= 4; i++)
                  way.push(v(cos(a - 0.4 + i * 0.2) * r, h - l * k, sin(a - 0.4 + i * 0.2) * r));
                pipe(t, way, 0.014, 4);
              }
              pipe(t, [v(0, h - l + 0.02, 0), v(0.03, h - l - 0.16, 0)], [0.02, 0.004], 5);
            },
            matt,
          );
        });
      },
    );
    m.at({ at: [0, 0, 0], scale: 1.25, deg: -8 }, () => {
      folk(m, {
        c: 'snow',
        belly: 'cream2',
        ear: 'rabbit',
        inner: 'icing',
        tail: 'puff',
        arms: 'up',
        nods: { k: 'swing', axis: [1, 0, 0], at: HEAD, by: 0.1, every: 2.8 },
        body: () => {
          m.part(
            'tomato',
            (t) => {
              board(
                t,
                [p(-0.15, 0.5), p(0.15, 0.5), p(0.1, 0.3), p(0, 0.22), p(-0.1, 0.3)].reverse(),
                -0.235,
                0.02,
                0.005,
              );
            },
            matt,
          );
          m.part(
            'paper',
            (t) => {
              for (const [x, y] of [
                [-0.07, 0.44],
                [0.05, 0.4],
                [-0.01, 0.31],
                [0.08, 0.47],
              ] as const)
                board(t, round(7, 0.017, x, y), -0.242, 0.006);
            },
            flat,
          );
        },
      });
      // Knife and fork, and he is ready with them.
      m.part(
        'chrome',
        (t) => {
          for (const s of SIDES) rod(t, v(s * 0.27, 0.66, -0.13), v(s * 0.27, 1.0, -0.15), 0.014, 5);
          for (const k of [-0.035, 0, 0.035])
            rod(t, v(0.27 + k, 0.97, -0.15), v(0.27 + k, 1.08, -0.15), 0.009, 4);
          board(
            t,
            [p(-0.29, 0.94), p(-0.25, 0.94), p(-0.24, 1.08), p(-0.27, 1.14), p(-0.29, 1.1)],
            -0.158,
            0.012,
          );
        },
        shiny,
      );
    });
  },
});

/** A bed at the front with a pink lamp over it, and what grows there has dressed for it. */
export const bed = piece({
  id: 'in_i222_bed',
  name: 'Bed under a pink lamp',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    w: size('Length', 2.2, 1.2, 4, 0.1),
    of: pick('In it', ['sunflowers', 'melons', 'pumpkins', 'greens'], 'sunflowers'),
    power: size('How bright', 1.7, 0.3, 3, 0.1),
  },
  build(o, m) {
    const w = o.w;
    const tall = o.of === 'sunflowers';
    const top = tall ? 2.1 : 1.35;
    m.part('waffle', (t) => soft(t, -w / 2, w / 2, 0, 0.42, -0.36, 0.36, 0.05, true), matt);
    m.part('cocoa', (t) => soft(t, -w / 2 + 0.06, w / 2 - 0.06, 0.38, 0.45, -0.3, 0.3, 0.03), matt);
    m.part(
      'chrome',
      (t) => {
        for (const s of SIDES)
          pipe(
            t,
            [
              v(s * (w / 2 - 0.03), 0.3, 0.3),
              v(s * (w / 2 - 0.03), top + 0.12, 0.3),
              v(s * (w / 2 - 0.03), top + 0.16, 0.06),
            ],
            0.025,
            6,
          );
      },
      shiny,
    );
    m.solid(-w / 2, w / 2, -0.36, 0.36, tall ? 1.8 : 0.8);
    m.toy(
      {
        name: 'pink lamp',
        dusk: true,
        sound: 'hum',
        says: ['It’s always summer in here. It’s always pink summer.', 'Click. Morning, everybody.'],
      },
      () => {
        m.part('snow', (t) => soft(t, -w / 2, w / 2, top + 0.13, top + 0.2, -0.13, 0.16, 0.02), satin);
        m.part(
          'neonpink',
          (t) => soft(t, -w / 2 + 0.08, w / 2 - 0.08, top + 0.08, top + 0.135, -0.08, 0.1, 0.015),
          lit,
        );
        m.lamp([0, top - 0.1, -0.15], 'neonpink', o.power, 4.5);
      },
    );
    m.place([w * 0.2, 0, -0.85], 'work', 'work', 180);
    const n = Math.max(2, Math.round(w / (tall ? 0.62 : 0.52)));
    if (!tall) {
      for (let i = 0; i < n; i++)
        m.at({ at: [(i - (n - 1) / 2) * (w / n), 0.44, (i % 2) * 0.12 - 0.06] }, () => grow(m, o.of, i, 1.6));
      return;
    }
    m.toy(
      {
        name: 'sunflowers',
        kind: 'once',
        secs: 2.4,
        sound: 'jukebox',
        says: [
          'They’re very cool about it.',
          'It’s bright under there. They asked.',
          'They turn to the lamp. All day. All four of them.',
        ],
      },
      () => {
        for (let i = 0; i < n; i++) {
          const x = (i - (n - 1) / 2) * (w / n);
          const h = 1.0 + (i % 2) * 0.2;
          m.move(
            { k: 'swing', axis: [0, 0, 1], at: [x, 0.42, 0], by: 0.11, every: 0.8, phase: (i % 2) * 0.5 },
            () => {
              m.part(
                'leaf',
                (t) => {
                  rod(t, v(x, 0.42, 0), v(x, 0.44 + h, 0.0), 0.028, 6);
                  for (const s of SIDES)
                    facing2(t, [
                      v(x, 0.6 + h * 0.3, 0),
                      v(x + s * 0.13, 0.72 + h * 0.3, -0.06),
                      v(x + s * 0.24, 0.62 + h * 0.3, 0),
                      v(x + s * 0.12, 0.58 + h * 0.3, 0.05),
                    ]);
                },
                { gloss: 0.3, crease: 0 },
              );
              m.at({ at: [x, 0.5 + h, -0.03], lean: -14 }, () => {
                m.part('sunflower', (t) => board(t, star(11, 0.29, 0.17), -0.025, 0.04, 0.008), matt);
                m.part('choc', (t) => plate(t, 0, 0, -0.02, 0.165, 0.05, 16), matt);
                // Sunglasses.
                m.part(
                  'ink',
                  (t) => {
                    for (const s of SIDES)
                      board(
                        t,
                        [
                          p(s * 0.015, 0.06),
                          p(s * 0.13, 0.06),
                          p(s * 0.115, -0.02),
                          p(s * 0.06, -0.035),
                          p(s * 0.02, 0),
                        ],
                        -0.095,
                        0.025,
                      );
                    bx(t, 0, 0.04, -0.08, 0.07, 0.018, 0.02, 0.004);
                  },
                  shiny,
                );
                m.part(
                  'ice',
                  (t) => {
                    for (const s of SIDES)
                      facing(
                        t,
                        [
                          v(s * 0.075 + 0.02, 0.048, -0.097),
                          v(s * 0.075 + 0.036, 0.048, -0.097),
                          v(s * 0.075 + 0.012, 0.0, -0.097),
                          v(s * 0.075 - 0.004, 0.0, -0.097),
                        ],
                        [0, 0, -1],
                      );
                  },
                  flat,
                );
                smile(m, 0, -0.06, -0.078, 0.12, 0.009, 'oat');
              });
            },
          );
        }
      },
    );
  },
});

/** The scarecrow, and his best friend. He is not very good at it. */
export const scarecrow = piece({
  id: 'in_i222_scarecrow',
  name: 'Scarecrow, with a crow',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('plum') },
  build(o, m) {
    m.part(
      'oak',
      (t) => {
        rod(t, v(0, 0, 0.03), v(0, 1.25, 0.03), 0.045, 7);
        rod(t, v(-0.72, 1.1, 0.03), v(0.72, 1.1, 0.03), 0.035, 6);
      },
      matt,
    );
    m.part(
      o.skin,
      (t) => {
        soft(t, -0.23, 0.23, 0.62, 1.2, -0.13, 0.15, 0.08);
        for (const s of SIDES) pipe(t, [v(s * 0.18, 1.1, 0.02), v(s * 0.56, 1.1, 0.02)], [0.12, 0.095], 9);
      },
      matt,
    );
    m.part(
      'honey',
      (t) => {
        for (const s of SIDES)
          for (let i = 0; i < 5; i++)
            rod(t, v(s * 0.55, 1.1, 0.02), v(s * 0.75, 1.02 + i * 0.045, (i % 2) * 0.08 - 0.03), 0.014, 4);
        for (let i = 0; i < 7; i++)
          rod(t, v(-0.18 + i * 0.06, 0.64, 0), v(-0.21 + i * 0.07, 0.46, (i % 2) * 0.08 - 0.04), 0.014, 4);
      },
      matt,
    );
    m.part('oat', (t) => ball(t, 0, 1.44, 0.0, 0.21, 0.98, 13, 8), matt);
    m.part('sunflower', (t) => soft(t, 0.05, 0.17, 0.75, 0.88, -0.145, -0.12, 0.008), matt);
    eyes(m, 0, 1.49, -0.175, 0.08, 0.045);
    smile(m, 0, 1.37, -0.19, 0.17, 0.012);
    m.part('marigold', (t) => pipe(t, [v(0, 1.44, -0.18), v(0, 1.43, -0.32)], [0.03, 0.005], 6), satin);
    m.at({ at: [0, 1.59, 0.02], tip: 8 }, () => {
      m.part(
        'honey',
        (t) => {
          drum(t, 0, 0, 0, 0.03, 0.34, 20, 0.01);
          lathe(t, [p(0.18, 0.02), p(0.14, 0.2), p(0, 0.23)], 14);
        },
        matt,
      );
      m.part('tomato', (t) => lathe(t, [p(0.185, 0.03), p(0.17, 0.08)], 14), flat);
    });
    m.toy(
      {
        name: 'scarecrow’s crow',
        kind: 'once',
        secs: 1.4,
        sound: 'quack',
        note: -5,
        says: ['Caw.', 'They have lunch together. He does the talking.', 'He took the lift.'],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.16, 0], every: 0.7 }, () =>
          m.at({ at: [-0.47, 1.19, 0], deg: -40, scale: 1.15 }, () =>
            bird(m, { c: 'ink', wing: 'coal', beak: 'marigold', tail: 0.16 }),
          ),
        ),
    );
    // Half a sandwich each.
    m.at({ at: [0.42, 1.2, -0.02], deg: 20 }, () => {
      m.part(
        'bread',
        (t) => {
          for (const y of [0, 0.075]) soft(t, -0.1, 0.1, y, y + 0.045, -0.09, 0.09, 0.012);
        },
        matt,
      );
      m.part('lettuce', (t) => soft(t, -0.11, 0.11, 0.045, 0.07, -0.1, 0.1, 0.008), matt);
    });
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I222',
  name: 'Sky farm',
  w: 11.4,
  d: 9,
  h: 4,
  shape: 'round',
  floor: 'check',
  paper: 'planks',
  paint: {
    wall: 'mint',
    wall2: 'pistachio',
    trim: 'snow',
    floor: 'meadow',
    floor2: 'pistachio',
    wood: 'birch',
  },
  says: [
    'Fresh air? Third floor, second left.',
    'I milk her between two and three. Floors, I mean.',
    'The rain’s switched off till four.',
    'We tried a hen in the lift. She pressed everything.',
    'Mind your head on the parsnips.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.5, h: 2.3, c: 'tomato' },
    { kind: 'window', wall: 5, along: 0, w: 1.5, h: 1.9, up: 1.1, top: 'arch', bars: 'grid' },
    { kind: 'window', wall: 7, along: 0, w: 1.5, h: 1.9, up: 1.1, top: 'arch', bars: 'grid' },
    { kind: 'window', wall: 9, along: 0, w: 1.5, h: 1.9, up: 1.1, top: 'arch', bars: 'grid' },
    { kind: 'window', wall: 1, along: 0, w: 1.4, h: 1.5, up: 1, bars: 'grid' },
    { kind: 'window', wall: 13, along: 0, w: 1.4, h: 1.5, up: 1, bars: 'grid' },
  ],
  pieces: [
    { p: 'in_i222_stalk', at: [0, 0, 1.3], o: { h: 3.95 } },
    { p: 'in_i222_lift', at: [2.75, 0, 2.35], deg: 0, o: { h: 3.95, r: 0.86 } },
    { p: 'in_i222_carrot', at: [-2.7, 0, 2.0], o: { h: 4, l: 1.35 } },
    { p: 'in_i222_bed', at: [4.1, 0, -0.3], deg: 74, o: { w: 2.5, of: 'sunflowers' } },
    { p: 'in_i222_bed', at: [-4.25, 0, -0.3], deg: -74, o: { w: 2.4, of: 'pumpkins', power: 1.6 } },
    { p: 'in_i222_scarecrow', at: [2.1, 0, -1.5], deg: -14, o: { skin: 'plum' } },
    { p: 'in_i222_bed', at: [-2.2, 0, -2.4], deg: -28, o: { w: 1.6, of: 'melons', power: 1.2 } },
    { p: 'in_w3_lamp', at: [1.3, 0, -0.5], o: { drop: 0.2, skin: 'tomato', power: 1.7, reach: 5.5 } },
    { p: 'in_w3_lamp', at: [-1.5, 0, -0.4], o: { drop: 0.2, skin: 'tomato', power: 1.7, reach: 5.5 } },
    { p: 'in_doormat', at: [0, 0, -4.05], o: { w: 1.4 } },
  ],
};
export default room;
