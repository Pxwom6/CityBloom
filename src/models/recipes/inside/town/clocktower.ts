import { piece, size, skin } from '../../../../inside/furniture';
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
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import { cog } from '../../../kit/shelves/insideWork';
import {
  TAU,
  arc,
  around,
  bird,
  bx,
  chip,
  egg,
  lit,
  matt,
  mouse,
  plate,
  rod,
  satin,
  shell,
  shiny,
} from './_out';

/** Behind the clock face. From in here the time goes backwards, which is how the lunch breaks are so long. */

/** The back of the great dial: milky glass, the hours the wrong way round, and hands that go the other way. */
export const dial = piece({
  id: 'in_clocktower_dial',
  name: 'Clock face, from behind',
  shelf: 'show',
  zero: 'wall',
  params: { r: size('How big', 1.75, 1, 2.4, 0.05) },
  build(o, m) {
    const r = o.r;
    m.part(
      'walnut',
      (t) => {
        plate(t, 0, 0, 0, r + 0.26, 0.07, 40);
      },
      satin,
    );
    m.part('verdigris', (t) => arc(t, 0, 0, -0.16, r - 0.02, r + 0.14, 0, TAU, 0.16, 40), satin);
    m.part('cream', (t) => plate(t, 0, 0, -0.068, r, 0.012, 40), { glow: 0.55, casts: false, crease: 0 });
    // The bars that hold the glass, and the hours.
    m.part(
      'navy',
      (t) => {
        arc(t, 0, 0, -0.1, r * 0.66, r * 0.69, 0, TAU, 0.025, 34);
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * TAU;
          const w = i % 3 ? 0.05 : 0.1;
          const [c, s] = [cos(a), sin(a)];
          const q = (k: number, d: number): V3 => [c * k - s * d, s * k + c * d, -0.1];
          facing(t, [q(r * 0.74, -w), q(r * 0.94, -w), q(r * 0.94, w), q(r * 0.74, w)], [0, 0, -1]);
          rod(t, v(c * 0.3, s * 0.3, -0.085), v(c * r * 0.66, s * r * 0.66, -0.085), 0.014, 4);
        }
      },
      { gloss: 0.4, crease: 0 },
    );
    m.toy(
      {
        name: 'clock face',
        sound: 'clunk',
        dusk: true,
        says: [
          'It’s backwards. No, you are. You’re behind it.',
          'Quarter to something. Or quarter past.',
          'Somebody’s waving. No, that’s the minute hand.',
          'From out there it’s the time. From in here it’s Dave.',
        ],
      },
      () => {
        m.part(
          'bulb',
          (t) => around(12, (c, s) => ball(t, c * (r + 0.06), s * (r + 0.06), -0.17, 0.055, 1, 7, 4)),
          lit,
        );
        m.lamp([0, 0, -1.1], 'bulb', 1.9, 5.4);
      },
    );
    const hand = (len: number, w: number, z: number) => (t: Tris) => {
      board(
        t,
        [
          p(-w * 0.6, -len * 0.22),
          p(w * 0.6, -len * 0.22),
          p(w, len * 0.55),
          p(w * 1.9, len * 0.68),
          p(0, len),
          p(-w * 1.9, len * 0.68),
          p(-w, len * 0.55),
        ],
        z,
        0.035,
        0.008,
      );
    };
    m.move({ k: 'hand', axis: [0, 0, -1], at: [0, 0, 0], of: 'hour' }, () =>
      m.part('ink', hand(r * 0.58, 0.07, -0.17), satin),
    );
    m.move({ k: 'hand', axis: [0, 0, -1], at: [0, 0, 0], of: 'minute' }, () =>
      m.part('ink', hand(r * 0.9, 0.05, -0.23), satin),
    );
    // The pin that turns them.
    m.part(
      'gold',
      (t) => {
        plate(t, 0, 0, -0.2, 0.17, 0.12, 18);
        rod(t, v(0, 0, -0.2), v(0, 0, -0.62), 0.05, 8);
      },
      shiny,
    );
  },
});

/** The train of wheels: the big one is taller than you, and the little one does all the work. */
export const gears = piece({
  id: 'in_clocktower_gears',
  name: 'Gears taller than you',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { s: size('Size', 1, 0.6, 1.3, 0.05) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      // Two frames of oak, and the shafts between.
      m.part(
        'oak',
        (t) => {
          for (const x of [-1.95, 1.3]) {
            bx(t, x, 0, 0.34, 0.17, 2.75, 0.17, 0.03);
            bx(t, x, 0, 0.12, 0.26, 0.14, 0.9, 0.03);
          }
          bx(t, -0.32, 2.62, 0.34, 3.6, 0.16, 0.19, 0.03);
          bx(t, -0.32, 0.62, 0.36, 3.3, 0.12, 0.13, 0.03);
        },
        satin,
      );
      m.part(
        'gunmetal',
        (t) => {
          for (const [x, y] of [
            [0.1, 1.32],
            [-1.28, 1.78],
            [-1.2, 0.72],
            [-0.63, 2.28],
          ] as const)
            rod(t, v(x, y, 0.42), v(x, y, -0.2), 0.06, 8);
        },
        shiny,
      );
      m.toy(
        {
          name: 'gears',
          sound: 'clunk',
          on: true,
          says: [
            'Tick. Everybody stops for a minute. The same minute.',
            'Mind your scarf.',
            'The big one goes round once a day. It says it’s tired.',
            'If you turn it back, you get Sunday again. We’ve been asked not to.',
          ],
        },
        () => {
          const one = (x: number, y: number, z: number, r: number, teeth: number, c: string, rate: number) =>
            m.at({ at: [x, y, z] }, () =>
              m.move({ k: 'spin', axis: [0, 0, 1], at: [0, 0, 0], rate }, () => cog(m, c, r, teeth, 0.12)),
            );
          one(0.1, 1.32, 0.1, 1.02, 22, 'gold', 0.03);
          one(-1.28, 1.78, 0.1, 0.42, 9, 'copper', -0.0733);
          one(-1.2, 0.72, 0.1, 0.42, 9, 'verdigris', -0.0733);
          one(-0.63, 2.28, -0.08, 0.27, 7, 'tomato', 0.114);
        },
      );
      // Somebody small, who has found the time to run on the top of the big one.
      m.at({ at: [0.1, 2.5, 0.02], deg: 90, scale: 1.5 }, () =>
        m.move({ k: 'bob', way: [0, 0.05, 0], every: 0.35 }, () => mouse(m, 'mist')),
      );
    });
    m.solid(-2.08 * o.s, 1.42 * o.s, -0.16 * o.s, 0.5 * o.s, 2);
  },
});

/** The pendulum. It has a swing on it, because you would. */
export const pendulum = piece({
  id: 'in_clocktower_pendulum',
  name: 'Pendulum with a swing on it',
  shelf: 'fun',
  zero: 'ceiling',
  solid: 'own',
  params: { drop: size('How long', 4.1, 2, 5.4, 0.1), skin: skin('gold') },
  build(o, m) {
    const y = -o.drop;
    m.part('oak', (t) => bx(t, 0, -0.2, 0, 0.5, 0.2, 0.4, 0.04), satin);
    m.toy(
      {
        name: 'pendulum',
        sound: 'creak',
        on: true,
        says: [
          'Tick. …Tock. …Wheee.',
          'He weighs nine ounces. We lose a second a week.',
          'You’ve stopped it. It’s going to be half past two for ages.',
          'Push me on the tock!',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, -0.1, 0], by: 0.17, every: 2.6 }, () => {
          m.part('oak', (t) => bx(t, 0, y + 0.62, 0, 0.11, o.drop - 0.75, 0.06, 0.015), satin);
          m.part(
            o.skin,
            (t) => {
              plate(t, 0, y + 0.88, 0.11, 0.38, 0.22, 30);
            },
            { gloss: 1, crease: 30 },
          );
          m.part('gold+', (t) => arc(t, 0, y + 0.88, -0.14, 0.27, 0.31, 0, TAU, 0.03, 24), shiny);
          m.part(
            'birch',
            (t) => {
              for (const s of [-1, 1])
                pipe(
                  t,
                  [v(s * 0.3, y + 0.72, 0), v(s * 0.34, y + 0.42, -0.02), v(s * 0.34, y + 0.1, -0.02)],
                  0.018,
                  5,
                );
            },
            matt,
          );
          m.part('tomato', (t) => bx(t, 0, y + 0.08, -0.02, 0.86, 0.06, 0.3, 0.02), satin);
          // A pigeon with a scarf, having a go.
          m.at({ at: [0, y + 0.13, -0.02], deg: 18, scale: 1.55 }, () => {
            bird(m, { c: 'steel', wing: 'gunmetal', belly: 'mauve', beak: 'coral', legs: 0.03, tail: 0.18 });
            m.part(
              'tomato',
              (t) => {
                lathe(t, [p(0.085, 0.245), p(0.105, 0.265), p(0.085, 0.29)], 12, 0, -0.115);
                pipe(
                  t,
                  [v(0.06, 0.25, -0.17), v(0.1, 0.17, -0.2), v(0.09, 0.08, -0.19)],
                  [0.026, 0.03, 0.03],
                  5,
                );
              },
              matt,
            );
          });
        }),
    );
    m.solidRound(0, 0, 0.45, 1);
  },
});

/** Bells. Three of them; the big one sleeps in, and has asked not to be rung at night. */
export const bells = piece({
  id: 'in_clocktower_bells',
  name: 'Bells, one in a nightcap',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    m.part(
      'oak',
      (t) => {
        for (const s of [-1, 1]) {
          rod(t, v(s * 1.45, 0, -0.5), v(s * 1.35, 2.6, 0), 0.08, 6);
          rod(t, v(s * 1.45, 0, 0.5), v(s * 1.35, 2.6, 0), 0.08, 6);
          rod(t, v(s * 1.42, 0.9, -0.33), v(s * 1.42, 0.9, 0.33), 0.05, 5);
        }
        bx(t, 0, 2.52, 0, 3.0, 0.2, 0.22, 0.03);
      },
      satin,
    );
    const row: [number, number, string, number, string[]][] = [
      [
        -0.78,
        0.58,
        'verdigris',
        0,
        [
          'Bonnggg. Oh, now you’ve done it.',
          'Shh! It’s only half past. She’ll be up all night.',
          '“Five more minutes,” says the bell.',
        ],
      ],
      [0.25, 0.4, 'gold', 7, ['Dang!', 'That one’s Mondays.']],
      [0.95, 0.28, 'copper', 12, ['Ding!', 'That one’s for tea.']],
    ];
    for (const [i, [x, r, c, note, says]] of row.entries()) {
      m.toy(
        {
          name: ['big bell', 'middle bell', 'little bell'][i]!,
          kind: 'once',
          secs: 3,
          sound: 'bell',
          note,
          says,
        },
        () =>
          m.move({ k: 'swing', axis: [1, 0, 0], at: [x, 2.52, 0], by: 0.4, every: 1.1 + r }, () => {
            const y = 2.44 - r * 1.75;
            m.part(
              c,
              (t) => {
                lathe(
                  t,
                  [
                    p(r * 0.9, y + 0.02),
                    p(r, y),
                    p(r * 1.02, y + r * 0.1),
                    p(r * 0.72, y + r * 0.5),
                    p(r * 0.6, y + r * 1.1),
                    p(r * 0.42, y + r * 1.45),
                    p(0, y + r * 1.55),
                  ],
                  22,
                  x,
                  0,
                );
                rod(t, v(x, y + r * 1.4, 0), v(x, 2.55, 0), 0.05, 6);
              },
              shiny,
            );
            m.part(
              `${c}--`,
              (t) => shell(t, [p(r * 0.94, y + 0.01), p(r * 0.5, y + r * 0.9)], 18, x, 0),
              matt,
            );
            m.part(
              'gunmetal',
              (t) => {
                rod(t, v(x, y + r, 0), v(x, y - r * 0.08, 0), 0.02, 5);
                ball(t, x, y - r * 0.1, 0, r * 0.17, 1, 9, 6);
              },
              shiny,
            );
            if (!i) {
              // Eyes shut, and her nightcap.
              m.part(
                'ink',
                (t) => {
                  for (const s of [-1, 1])
                    pipe(
                      t,
                      [
                        v(x + s * 0.24, y + 0.38, -0.42),
                        v(x + s * 0.17, y + 0.34, -0.455),
                        v(x + s * 0.1, y + 0.38, -0.46),
                      ],
                      0.016,
                      5,
                    );
                  pipe(
                    t,
                    [v(x - 0.06, y + 0.22, -0.5), v(x, y + 0.2, -0.505), v(x + 0.06, y + 0.22, -0.5)],
                    0.012,
                    4,
                  );
                },
                matt,
              );
              m.part(
                'flamingo',
                (t) => {
                  for (const s of [-1, 1]) egg(t, x + s * 0.27, y + 0.24, -0.43, 0.06, 0.04, 0.03, 7, 4);
                },
                matt,
              );
              m.part(
                'periwinkle',
                (t) => {
                  pipe(
                    t,
                    [
                      v(x, y + 0.72, 0),
                      v(x + 0.04, y + 1.0, -0.02),
                      v(x + 0.24, y + 1.12, -0.08),
                      v(x + 0.48, y + 0.9, -0.16),
                    ],
                    [0.38, 0.27, 0.15, 0.04],
                    13,
                  );
                },
                matt,
              );
              m.part(
                'snow',
                (t) => {
                  lathe(
                    t,
                    [p(0.34, y + 0.64), p(0.42, y + 0.68), p(0.42, y + 0.76), p(0.34, y + 0.8)],
                    16,
                    x,
                    0,
                  );
                  ball(t, x + 0.5, y + 0.85, -0.17, 0.085, 1, 9, 6);
                },
                matt,
              );
            }
          }),
      );
    }
    // A rope with a woolly grip, tied well out of reach.
    m.part('birch', (t) => rod(t, v(-0.25, 2.5, -0.14), v(-0.22, 1.05, -0.16), 0.018, 5), matt);
    m.part(
      'tomato',
      (t) =>
        pipe(
          t,
          [v(-0.225, 1.5, -0.16), v(-0.22, 1.3, -0.16), v(-0.22, 1.08, -0.16)],
          [0.045, 0.055, 0.045],
          8,
        ),
      matt,
    );
    for (const s of [-1, 1]) m.solid(s * 1.42 - 0.1, s * 1.42 + 0.1, -0.55, 0.55, 2);
    m.solidRound(-0.78, 0, 0.6, 2.4);
    m.place([0.35, 0, -0.75], 'watch', 'stand', 175);
  },
});

/** The key that winds it all, eight turns a night. It takes two, and one of them is a mouse. */
export const key = piece({
  id: 'in_clocktower_key',
  name: 'Great winding key',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('gold') },
  build(o, m) {
    m.part(
      'walnut',
      (t) => {
        drum(t, 0, 0, 0, 0.14, 0.62, 24, 0.03);
        drum(t, 0, 0, 0.12, 0.54, 0.5, 24, 0.03);
      },
      satin,
    );
    m.part(
      'gold',
      (t) => {
        for (const y of [0.17, 0.44])
          lathe(t, [p(0.505, y), p(0.525, y + 0.02), p(0.525, y + 0.05), p(0.505, y + 0.07)], 24);
      },
      shiny,
    );
    m.toy(
      {
        name: 'winding key',
        sound: 'whirr',
        says: [
          'Crick-crick-crick. That’s tomorrow sorted.',
          'Eight turns. If you do nine, it’s Christmas.',
          'One more! …No, that’s next Tuesday.',
        ],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.24 }, () => {
          m.part(
            o.skin,
            (t) => {
              rod(t, v(0, 0.5, 0), v(0, 1.12, 0), 0.085, 10);
              drum(t, 0, 0, 0.94, 1.02, 0.14, 12, 0.02);
              for (const s of [-1, 1]) arc(t, s * 0.34, 1.32, -0.06, 0.17, 0.36, 0, TAU, 0.12, 20);
            },
            shiny,
          );
          m.at({ at: [0, 1.36, 0], scale: 1.5 }, () => mouse(m, 'biscuit'));
        }),
    );
    m.solidRound(0, 0, 0.62, 1.5);
    m.place([0.35, 0, -1.0], 'work', 'work', 170);
  },
});

/** The keeper's corner: a chair, a kettle, and forty clocks that all want to know what he thinks. */
export const bench = piece({
  id: 'in_clocktower_bench',
  name: 'Clock doctor’s bench',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { w: size('How long', 1.9, 1.4, 3, 0.1) },
  build(o, m) {
    const k = o.w / 2;
    m.part(
      'oak',
      (t) => {
        bx(t, 0, 0.72, 0, o.w, 0.09, 0.76, 0.025);
        for (const s of [-1, 1])
          for (const z of [-0.28, 0.28]) bx(t, s * (k - 0.1), 0, z, 0.1, 0.73, 0.1, 0.015);
        bx(t, 0, 0.2, 0.05, o.w - 0.2, 0.05, 0.56, 0.015);
      },
      satin,
    );
    // The patient: an alarm clock with a thermometer in, and two waiting.
    m.toy(
      {
        name: 'poorly clock',
        kind: 'once',
        secs: 2,
        sound: 'alarm',
        says: [
          'Say “tick”.',
          'It’s a bit fast. Aren’t we all.',
          'He sets the big one by his phone. Don’t tell anyone.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.06, 0], every: 0.16 }, () => {
          m.at({ at: [0.1, 1.06, -0.05], lean: 8 }, () => {
            m.part(
              'tomato',
              (t) => {
                plate(t, 0, 0, 0.09, 0.24, 0.18, 24);
                for (const s of [-1, 1]) {
                  rod(t, v(s * 0.12, -0.18, 0), v(s * 0.18, -0.27, 0), 0.026, 6);
                  egg(t, s * 0.13, 0.25, 0, 0.09, 0.06, 0.09, 10, 5);
                }
              },
              shiny,
            );
            m.part('snow', (t) => plate(t, 0, 0, -0.09, 0.2, 0.012, 22), satin);
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) chip(t, s * 0.075, 0.02, -0.106, 0.075, 0.014);
                pipe(t, [v(-0.05, -0.08, -0.106), v(0, -0.065, -0.108), v(0.05, -0.08, -0.106)], 0.008, 4);
              },
              matt,
            );
            m.part('ice', (t) => rod(t, v(0.02, -0.08, -0.11), v(0.17, -0.13, -0.24), 0.014, 5), shiny);
            m.part('poppy', (t) => ball(t, 0.18, -0.133, -0.25, 0.022, 1, 6, 4), shiny);
          });
        }),
    );
    for (const [x, c, r] of [
      [-0.45, 'verdigris', 0.13],
      [0.62, 'sunflower', 0.15],
      [0.72, 'periwinkle', 0.1],
    ] as const) {
      const z = x === 0.72 ? -0.22 : 0.08;
      m.part(
        c,
        (t) => {
          plate(t, x, 0.81 + r, z, r, 0.1, 18);
          bx(t, x, 0.8, z - 0.05, r * 1.2, 0.03, 0.12, 0.01);
        },
        shiny,
      );
      m.part('snow', (t) => plate(t, x, 0.81 + r, z - 0.1, r * 0.8, 0.01, 16), satin);
      m.part(
        'ink',
        (t) => {
          chip(t, x, 0.81 + r, z - 0.112, 0.012, r * 0.6);
          chip(t, x + r * 0.2, 0.81 + r - 0.006, z - 0.112, r * 0.44, 0.012);
        },
        matt,
      );
    }
    // Oil, in a can with a nose as long as an anteater's.
    m.part(
      'copper',
      (t) => {
        lathe(t, [p(0.13, 0.25), p(0.13, 0.31), p(0.04, 0.45), p(0.02, 0.5)], 14, -0.3, -0.05);
        pipe(t, [v(-0.3, 0.48, -0.05), v(-0.38, 0.62, -0.18), v(-0.6, 0.66, -0.3)], [0.018, 0.014, 0.008], 5);
      },
      shiny,
    );
    m.part(
      'tomato',
      (t) => {
        drum(t, 0.05, 0.82, 0.4, 0.49, 0.22, 14, 0.03);
        around(3, (c, s) =>
          rod(t, v(0.05 + c * 0.1, 0.42, 0.82 + s * 0.1), v(0.05 + c * 0.2, 0, 0.82 + s * 0.2), 0.025, 5),
        );
      },
      satin,
    );
    m.solid(-k, k, -0.4, 0.4, 0.95);
    m.place([0.05, 0.02, 0.82], 'desk', 'sit', 0);
  },
});

/** The cuckoo. She has heard there is a vacancy. */
export const cuckoo = piece({
  id: 'in_clocktower_cuckoo',
  name: 'Ambitious cuckoo',
  shelf: 'walls',
  zero: 'wall',
  params: {},
  build(_o, m) {
    m.part(
      'walnut',
      (t) => {
        board(t, [p(-0.32, -0.34), p(0.32, -0.34), p(0.32, 0.16), p(-0.32, 0.16)], -0.24, 0.24, 0.02);
        for (const s of [-1, 1])
          board(t, [p(0, 0.5), p(s * 0.46, 0.1), p(s * 0.42, 0.03), p(0, 0.39)], -0.32, 0.32, 0.015);
      },
      satin,
    );
    m.part('rust', (t) => board(t, [p(-0.3, 0.14), p(0.3, 0.14), p(0, 0.4)], -0.24, 0.2), satin);
    m.part('snow', (t) => plate(t, 0, -0.12, -0.24, 0.17, 0.02, 18), satin);
    m.part(
      'ink',
      (t) => {
        chip(t, 0, -0.12, -0.266, 0.014, 0.12);
        chip(t, 0.035, -0.127, -0.266, 0.08, 0.014);
        board(t, [p(-0.08, 0.1), p(0.08, 0.1), p(0.08, 0.24), p(0, 0.29), p(-0.08, 0.24)], -0.245, 0.01);
      },
      matt,
    );
    m.toy(
      {
        name: 'cuckoo',
        kind: 'once',
        secs: 2,
        sound: 'cuckoo',
        says: [
          'CUCKOO! Did you hear that? I could do the whole town.',
          'She’s applied four times.',
          '“Cuckoo,” but professionally.',
        ],
      },
      () =>
        m.move({ k: 'open', way: [0, 0, -0.44] }, () => {
          m.part(
            'chrome',
            (t) => {
              for (let i = 0; i < 5; i++) plate(t, 0, 0.17, 0.05 - i * 0.06, 0.075, 0.025, 10);
              rod(t, v(0, 0.17, 0.06), v(0, 0.17, -0.1), 0.03, 5);
            },
            shiny,
          );
          m.at({ at: [0, 0.08, -0.05], scale: 0.62 }, () => {
            bird(m, { c: 'sunflower', wing: 'marigold', legs: 0, crest: 'tomato' });
            m.part(
              'navy',
              (t) =>
                board(
                  t,
                  [p(-0.018, 0.24), p(0.018, 0.24), p(0.035, 0.1), p(0, 0.05), p(-0.035, 0.1)],
                  -0.19,
                  0.02,
                ),
              satin,
            );
          });
        }),
    );
    m.part(
      'gold',
      (t) => {
        for (const [x, y] of [
          [-0.12, -0.85],
          [0.12, -0.68],
        ] as const) {
          rod(t, v(x, -0.34, -0.12), v(x, y, -0.12), 0.008, 3);
          egg(t, x, y - 0.09, -0.12, 0.05, 0.1, 0.05, 8, 6);
        }
      },
      shiny,
    );
  },
});

/** The weights: a sack of sand, a stone, and Gerald. */
export const weights = piece({
  id: 'in_clocktower_weights',
  name: 'Weights on ropes',
  shelf: 'fun',
  zero: 'ceiling',
  solid: 'own',
  params: { drop: size('How long', 3.6, 2, 5.4, 0.1) },
  build(o, m) {
    m.part(
      'oak',
      (t) => {
        onAxle(t, -0.4);
      },
      satin,
    );
    const way: [number, number, string][] = [
      [-0.55, 0, 'a'],
      [0, 0.55, 'b'],
      [0.55, 0.2, 'c'],
    ];
    m.part(
      'birch',
      (t) => {
        for (const [x, up] of way) rod(t, v(x, -0.35, 0), v(x, -o.drop + 0.6 + up, 0), 0.022, 5);
      },
      matt,
    );
    m.part(
      'gunmetal',
      (t) => {
        const [x, up] = [-0.55, 0];
        lathe(
          t,
          [
            p(0, -o.drop + up),
            p(0.21, -o.drop + up + 0.01),
            p(0.22, -o.drop + up + 0.42),
            p(0.07, -o.drop + up + 0.55),
            p(0, -o.drop + up + 0.66),
          ],
          16,
          x,
          0,
        );
      },
      shiny,
    );
    m.part(
      'biscuit',
      (t) => {
        const y = -o.drop + 0.55;
        lathe(
          t,
          [
            p(0, y),
            p(0.2, y + 0.02),
            p(0.24, y + 0.18),
            p(0.16, y + 0.4),
            p(0.05, y + 0.47),
            p(0.1, y + 0.58),
          ],
          13,
          0,
          0,
        );
      },
      matt,
    );
    m.toy(
      {
        name: 'Gerald',
        kind: 'once',
        secs: 2.4,
        sound: 'woof',
        says: [
          'The third weight’s off being mended. Gerald’s standing in.',
          'He’s exactly right. He’s not allowed biscuits.',
          'Woof. That’s ten past.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0.55, -0.35, 0], by: 0.08, every: 1.4 }, () =>
          m.at({ at: [0.55, -o.drop + 0.2, 0], deg: 12, scale: 1.15 }, () => {
            // A sausage dog in a harness, looking straight ahead with great dignity.
            m.part(
              'crust',
              (t) => {
                egg(t, 0, 0.1, 0.02, 0.13, 0.13, 0.34, 12, 7);
                egg(t, 0, 0.27, -0.3, 0.105, 0.1, 0.12, 11, 7);
                egg(t, 0, 0.23, -0.43, 0.055, 0.05, 0.11, 9, 5);
                for (const s of [-1, 1])
                  for (const z of [-0.2, 0.24])
                    pipe(t, [v(s * 0.08, 0.05, z), v(s * 0.1, -0.1, z - 0.02)], [0.045, 0.035], 6);
                pipe(t, bend([0, 0.14, 0.34], [0, 0.16, 0.5], [0.05, 0.3, 0.55], 3), [0.03, 0.02, 0.01], 5);
              },
              matt,
            );
            m.part(
              'cocoa',
              (t) => {
                for (const s of [-1, 1]) egg(t, s * 0.11, 0.24, -0.27, 0.035, 0.12, 0.07, 8, 5);
                ball(t, 0, 0.25, -0.54, 0.028, 0.9, 7, 4);
              },
              matt,
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.05, 0.31, -0.39, 0.016, 1.1, 6, 4);
              },
              shiny,
            );
            m.part(
              'tomato',
              (t) => {
                for (const z of [-0.12, 0.14])
                  pipe(
                    t,
                    Array.from({ length: 11 }, (_, i) =>
                      v(cos((i / 10) * TAU) * 0.14, 0.1 + sin((i / 10) * TAU) * 0.142, z),
                    ),
                    0.022,
                    5,
                  );
                for (const z of [-0.12, 0.14]) rod(t, v(0, 0.24, z), v(0, 0.48, 0), 0.014, 4);
              },
              matt,
            );
          }),
        ),
    );
    m.solid(-0.8, 0.8, -0.3, 0.3, 1.2);
  },
});
/** The drum the ropes wind on. */
function onAxle(t: Tris, y: number): void {
  pipe(t, [v(-0.95, y, 0), v(0.95, y, 0)], 0.13, 12);
  for (const s of [-1, 1]) soft(t, s * 0.95 - 0.06, s * 0.95 + 0.06, y - 0.2, 0, -0.16, 0.16, 0.02);
}

/** A lantern on a chain. */
export const lantern = piece({
  id: 'in_clocktower_lantern',
  name: 'Tower lantern',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: { drop: size('How far down', 1.6, 0.4, 3.4, 0.1) },
  build(o, m) {
    const y = -o.drop;
    m.part(
      'ink',
      (t) => {
        rod(t, v(0, 0, 0), v(0, y + 0.24, 0), 0.013, 4);
        lathe(t, [p(0.17, y - 0.2), p(0.18, y - 0.15), p(0.13, y - 0.15)], 4);
        lathe(t, [p(0.2, y + 0.12), p(0.06, y + 0.26), p(0, y + 0.27)], 4);
        around(4, (c, s) =>
          rod(t, v(c * 0.15, y - 0.17, s * 0.15), v(c * 0.17, y + 0.13, s * 0.17), 0.012, 4),
        );
      },
      satin,
    );
    m.toy({ name: 'lantern', sound: 'squeak', dusk: true, says: ['So the bats can read.'] }, () => {
      m.part(
        'bulb',
        (t) => lathe(t, [p(0, y - 0.15), p(0.12, y - 0.14), p(0.14, y + 0.12), p(0, y + 0.13)], 4),
        lit,
      );
      m.lamp([0, y - 0.1, 0], 'bulb', 2.1, 5.6);
    });
  },
});

/** Twelve o'clock, by mouse. One for every hour, and they are all in bed by one. */
export const noon = piece({
  id: 'in_clocktower_noon',
  name: 'Twelve o’clock, by mouse',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How big', 1.15, 0.8, 1.6, 0.05) },
  build(o, m) {
    const y = 0.02;
    const at = (i: number, r: number): readonly [number, number] => [
      -sin((i / 12) * TAU) * r,
      cos((i / 12) * TAU) * r,
    ];
    m.part(
      'ivory',
      (t) => {
        const n = 32;
        for (let i = 0; i < n; i++)
          facing(
            t,
            [
              v(0, y, 0),
              ...[i, i + 1].map((k) =>
                v(cos((k / n) * TAU) * (o.r + 0.22), y, sin((k / n) * TAU) * (o.r + 0.22)),
              ),
            ],
            [0, 1, 0],
          );
      },
      { crease: 0, casts: false },
    );
    // A trapdoor for each of them.
    m.part(
      'walnut',
      (t) => {
        for (let i = 1; i <= 12; i++) {
          const [x, z] = at(i, o.r);
          const big = i % 3 ? 0.13 : 0.16;
          const n = 10;
          facing(
            t,
            Array.from({ length: n }, (_, k) =>
              v(x + cos((k / n) * TAU) * big, y + 0.012, z + sin((k / n) * TAU) * big),
            ),
            [0, 1, 0],
          );
        }
      },
      { crease: 0, casts: false },
    );
    const BONG = 0.62;
    const HATS = ['tomato', 'marigold', 'sunflower', 'leaf', 'teal', 'blue'];
    const little = (i: number) => {
      m.part(
        i % 2 ? 'mist' : 'crust',
        (t) => {
          ball(t, 0, 0.11, 0.01, 0.1, 1.1, 7, 5);
          ball(t, 0, 0.25, -0.03, 0.085, 0.95, 7, 5);
          for (const q of [-1, 1]) ball(t, q * 0.08, 0.33, 0, 0.05, 1, 6, 3);
        },
        matt,
      );
      m.part('ink', (t) => {
        for (const q of [-1, 1]) ball(t, q * 0.035, 0.265, -0.108, 0.013, 1.2, 4, 3);
        ball(t, 0, 0.235, -0.118, 0.013, 1, 4, 3);
      });
      m.part(HATS[i % 6]!, (t) => lathe(t, [p(0.062, 0.32), p(0, 0.47)], 6), satin);
    };
    m.toy(
      {
        name: 'twelve o’clock',
        kind: 'once',
        secs: 1 + 12 * BONG + 3.6,
        sound: 'creak',
        hush: 0.6,
        then: [
          ...Array.from({ length: 12 }, (_, i): ['bell', number, number] => ['bell', 0.8 + i * BONG, -5]),
          ['cheer', 1 + 12 * BONG],
          ['snore', 1 + 12 * BONG + 2.2, 7],
        ],
        says: [
          'Eleven… TWELVE! Thank you, everybody. Same again tomorrow.',
          'Four is always late. It throws five off.',
          'They do it at midnight as well. Nobody claps.',
          'That’s lunch! …Which twelve is it?',
        ],
      },
      () => {
        // The hand: it goes round to each of them, once.
        for (let i = 1; i <= 12; i++) {
          const [x, z] = at(i, o.r);
          const up = 0.8 + (i - 1) * BONG;
          m.appear(
            [x, y, z],
            () =>
              m.move({ k: 'bob', way: [0, 0.1, 0], every: 0.4, phase: (i % 3) / 3 }, () =>
                m.at({ at: [x, y, z], scale: i % 3 ? 1.15 : 1.4 }, () => little(i)),
              ),
            {
              after: i === 4 ? up + 0.45 : up,
              lasts: 1 + 12 * BONG + 2.4 - up,
            },
          );
          m.appear(
            [0, y + 0.02, 0],
            () => {
              const l = o.r * 0.72;
              const [dx, dz] = at(i, 1);
              m.part(
                'navy',
                (t) => {
                  facing(
                    t,
                    [
                      v(dz * 0.045, y + 0.03, -dx * 0.045),
                      v(dx * l, y + 0.03, dz * l),
                      v(-dz * 0.045, y + 0.03, dx * 0.045),
                    ],
                    [0, 1, 0],
                  );
                },
                { crease: 0, casts: false },
              );
            },
            { after: up - 0.1, lasts: i === 12 ? 3.4 : BONG, flat: true },
          );
        }
        m.part('gold', (t) => drum(t, 0, 0, y, y + 0.07, 0.09, 14, 0.015), shiny);
      },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'clocktower',
  name: 'Behind the clock',
  w: 11,
  d: 7.6,
  h: 4.8,
  floor: 'boards',
  paper: 'brick',
  paint: {
    floor: 'oak',
    floor2: 'larch',
    wall: 'redbrick',
    wall2: 'redbrick',
    trim: 'ivory',
    one: 'navy',
    two: 'tomato',
    three: 'verdigris',
    metal: 'gold',
    wood: 'oak',
  },
  dim: 0.3,
  says: [
    'It’s a hundred and twelve steps. The kettle’s at the bottom.',
    'We’re never late. We just decide.',
    'You get used to the tick. It’s the tock that gets you.',
    'Twice a year we all push.',
    'Pigeons are free. Mice are half price.',
    'What time is it? Wrong side, love.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.7, h: 2.6, top: 'arch', c: 'walnut' },
    { kind: 'window', wall: 'front', along: 3.4, w: 1.2, h: 2, up: 0.9, top: 'arch' },
    { kind: 'window', wall: 'front', along: -3.4, w: 1.2, h: 2, up: 0.9, top: 'arch' },
    { kind: 'window', wall: 'right', along: 0.6, w: 1.1, h: 2, up: 1.5, top: 'arch' },
  ],
  pieces: [
    { p: 'in_clocktower_dial', wall: ['back', 0.1, 2.7] },
    { p: 'in_clocktower_gears', at: [-3.0, 0, 2.9], deg: 0 },
    { p: 'in_clocktower_pendulum', at: [-0.1, 0, 1.75], o: { drop: 4.2 } },
    { p: 'in_clocktower_bells', at: [3.55, 0, 2.2], deg: -20 },
    { p: 'in_clocktower_key', at: [-2.35, 0, 0.55] },
    { p: 'in_clocktower_bench', at: [-3.7, 0, -1.5], deg: 12 },
    { p: 'in_clocktower_noon', at: [0.35, 0, -0.75] },
    { p: 'in_clocktower_cuckoo', wall: ['left', -1.75, 2.6] },
    { p: 'in_clocktower_weights', at: [4.35, 0, 0.35], deg: -62, o: { drop: 3.9 } },
    { p: 'in_clocktower_lantern', at: [-4.9, 0, -2.9], o: { drop: 2.2 } },
    { p: 'in_clocktower_lantern', at: [0.9, 0, -2.7], o: { drop: 2.3 } },
    { p: 'in_rug', at: [3.0, 0, -2.0], o: { w: 2.3, d: 2.3, round: true, a: 'navy', b: 'ivory' } },
    { p: 'in_armchair', at: [3.35, 0, -1.85], deg: 24, o: { skin: 'verdigris', pillow: 'tomato' } },
    { p: 'in_side_table', at: [2.35, 0, -1.55], o: { on: 'lamp' } },
    { p: 'in_doormat', at: [0, 0, -3.3], o: { w: 1.5, skin: 'navy' } },
  ],
};
export default room;
