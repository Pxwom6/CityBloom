import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import { ball, bend, board, cos, facing, lathe, p, pipe, sin, v } from '../../../../inside/shapes';
import { TAU, around, bx, disc, egg, eyes, flat, goose, gull, half, lit, plate, rod, shiny } from './_town';

/** The airport, under the great white gull. Everybody here is going somewhere, or round and round. */

/** A suitcase, stood up, `k` its size. */
function suitcase(m: RoomMaker, x: number, y: number, z: number, k: number, c: string, band: string): void {
  m.part(c, (t) => bx(t, x, y + 0.03 * k, z, 0.56 * k, 0.42 * k, 0.2 * k, 0.035 * k), { gloss: 0.5 });
  m.part(
    band,
    (t) => {
      for (const s of [-1, 1])
        bx(t, x + s * 0.15 * k, y + 0.028 * k, z, 0.045 * k, 0.424 * k, 0.206 * k, 0.006);
      pipe(
        t,
        bend([x - 0.08 * k, y + 0.45 * k, z], [x, y + 0.56 * k, z], [x + 0.08 * k, y + 0.45 * k, z], 5),
        0.014 * k,
        5,
      );
    },
    half,
  );
}

/** One aeroplane, small, with a suitcase. It has got as far as the desk. */
export const plane = piece({
  id: 'in_airport_plane',
  name: 'Aeroplane, checking in',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { s: size('How big', 1, 0.7, 1.4, 0.05), skin: skin('poppy') },
  build(o, m) {
    m.at({ at: [0, 0, 0], scale: o.s }, () => {
      const y = 1.02;
      m.toy(
        {
          name: 'aeroplane',
          kind: 'once',
          secs: 3,
          sound: 'whirr',
          says: [
            '“Window seat, please. I’m the window.”',
            '“Did you pack your bag yourself?” “I packed my SELF myself.”',
            '“I’m flying. I just thought I’d ask first.”',
          ],
        },
        () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.3, 0], by: 0.07, every: 1 }, () => {
            m.part(
              'snow',
              (t) => {
                pipe(
                  t,
                  [
                    v(0, y - 0.02, -0.95),
                    v(0, y, -0.8),
                    v(0, y + 0.02, -0.35),
                    v(0, y + 0.06, 0.25),
                    v(0, y + 0.2, 0.85),
                    v(0, y + 0.32, 1.25),
                  ],
                  [0.36, 0.5, 0.58, 0.54, 0.3, 0.13],
                  16,
                );
              },
              shiny,
            );
            m.part(
              o.skin,
              (t) => {
                // Wings held like elbows on a counter, and a tail like a good haircut.
                for (const s of [-1, 1]) {
                  pipe(
                    t,
                    [v(s * 0.4, y - 0.08, -0.1), v(s * 0.95, y - 0.12, -0.04), v(s * 1.42, y + 0.02, 0.06)],
                    [0.2, 0.16, 0.1],
                    8,
                  );
                  egg(t, s * 0.5, y + 0.34, 1.12, 0.36, 0.06, 0.17, 10, 5);
                  facing(
                    t,
                    [
                      v(s * 0.4, y - 0.02, -0.36),
                      v(s * 1.42, y + 0.05, -0.16),
                      v(s * 1.42, y + 0.05, 0.24),
                      v(s * 0.4, y + 0.02, 0.36),
                    ],
                    [0, 1, 0],
                  );
                  facing(
                    t,
                    [
                      v(s * 0.4, y - 0.1, -0.36),
                      v(s * 1.42, y - 0.01, -0.16),
                      v(s * 1.42, y - 0.01, 0.24),
                      v(s * 0.4, y - 0.08, 0.36),
                    ],
                    [0, -1, 0],
                  );
                }
                pipe(
                  t,
                  [v(0, y + 0.36, 1.1), v(0, y + 0.72, 1.2), v(0, y + 0.98, 1.36)],
                  [0.16, 0.14, 0.09],
                  8,
                );
                pipe(t, [v(0, y - 0.02, -0.98), v(0, y - 0.02, -0.9)], 0.385, 16);
              },
              shiny,
            );
            m.part(
              'blue',
              (t) => {
                // A stripe, and its windows.
                for (const s of [-1, 1])
                  for (let i = 0; i < 4; i++)
                    egg(
                      t,
                      s * (0.555 - i * 0.022),
                      y + 0.16 + i * 0.024,
                      -0.1 + i * 0.21,
                      0.03,
                      0.07,
                      0.06,
                      8,
                      5,
                    );
              },
              shiny,
            );
            // Its face: the windscreen, more or less.
            m.part(
              'milk',
              (t) => {
                for (const s of [-1, 1]) egg(t, s * 0.2, y + 0.5, -0.5, 0.18, 0.2, 0.16, 12, 7);
              },
              shiny,
            );
            eyes(m, y + 0.52, -0.63, 0.18, 0.082);
            m.part(
              'coral',
              (t) => {
                for (const s of [-1, 1]) egg(t, s * 0.4, y + 0.08, -0.72, 0.09, 0.055, 0.06, 9, 4);
              },
              flat,
            );
            m.part(
              'ink',
              (t) =>
                pipe(
                  t,
                  bend([-0.17, y - 0.1, -0.93], [0, y - 0.27, -0.99], [0.17, y - 0.1, -0.93], 6),
                  0.018,
                  4,
                ),
              flat,
            );
            m.part('sunflower', (t) => egg(t, 0, y + 0.02, -1.04, 0.1, 0.1, 0.12, 10, 6), shiny);
            m.move({ k: 'spin', axis: [0, 0, 1], at: [0, y + 0.02, -1.1], rate: 1.5 }, () =>
              m.part(
                'gunmetal',
                (t) => {
                  for (let i = 0; i < 3; i++) {
                    const a = i * 2.094 + 0.5;
                    pipe(
                      t,
                      [
                        v(cos(a) * 0.06, y + 0.02 + sin(a) * 0.06, -1.09),
                        v(cos(a) * 0.26, y + 0.02 + sin(a) * 0.26, -1.1),
                        v(cos(a) * 0.4, y + 0.02 + sin(a) * 0.4, -1.09),
                      ],
                      [0.025, 0.055, 0.03],
                      6,
                    );
                  }
                },
                half,
              ),
            );
          }),
      );
      m.part(
        'gunmetal',
        (t) => {
          for (const s of [-1, 1]) rod(t, v(s * 0.26, y - 0.4, -0.2), v(s * 0.34, 0.16, -0.2), 0.035, 6);
          rod(t, v(0, y - 0.1, 0.8), v(0, 0.12, 0.9), 0.03, 6);
        },
        shiny,
      );
      m.part(
        'rubber',
        (t) => {
          for (const s of [-1, 1]) pipe(t, [v(s * 0.29, 0.18, -0.2), v(s * 0.42, 0.18, -0.2)], 0.18, 14);
          pipe(t, [v(-0.05, 0.1, 0.9), v(0.05, 0.1, 0.9)], 0.1, 11);
        },
        { gloss: 0.3 },
      );
      m.part(
        'snow',
        (t) => {
          for (const s of [-1, 1]) pipe(t, [v(s * 0.28, 0.18, -0.2), v(s * 0.43, 0.18, -0.2)], 0.08, 10);
        },
        half,
      );
    });
    m.solid(-0.6 * o.s, 0.6 * o.s, -1.1 * o.s, 1.2 * o.s, 1.6 * o.s);
  },
});

/** The check-in desk: a belt for your bag, scales that are being kind, and a sign with a plane on. */
export const desk = piece({
  id: 'in_airport_desk',
  name: 'Check-in desk',
  shelf: 'work',
  zero: 'back',
  solid: 'own',
  params: { w: size('Width', 3, 2.2, 5, 0.1), skin: skin('flamingo') },
  build(o, m) {
    const w = o.w;
    const x0 = w / 2 - 0.55;
    m.part(
      o.skin,
      (t) => {
        bx(t, 0.45, 0, -1.25, w - 0.95, 1.0, 0.5, 0.07);
      },
      shiny,
    );
    m.part(
      'snow',
      (t) => {
        bx(t, 0.45, 1.0, -1.27, w - 0.87, 0.07, 0.62, 0.025);
        for (let i = 0; i < 3; i++) bx(t, x0 - i * 0.62 + 0.1, 0.2, -1.51, 0.2, 0.6, 0.02, 0.01);
        rod(t, v(w / 2 - 0.1, 0, -0.12), v(w / 2 - 0.1, 2.7, -0.12), 0.04, 6);
        rod(t, v(-w / 2 + 0.1, 0, -0.12), v(-w / 2 + 0.1, 2.7, -0.12), 0.04, 6);
      },
      half,
    );
    m.part('blue', (t) => bx(t, 0, 2.3, -0.16, w, 0.62, 0.1, 0.04), half);
    m.part(
      'snow',
      (t) => {
        // The aeroplane on the sign, going up.
        board(
          t,
          [
            p(0.36, 2.5),
            p(0.02, 2.62),
            p(-0.3, 2.76),
            p(-0.4, 2.77),
            p(-0.38, 2.7),
            p(-0.1, 2.56),
            p(-0.18, 2.38),
            p(-0.1, 2.38),
            p(0.1, 2.52),
            p(0.3, 2.45),
          ].map(([a, b]) => p(-a, b)),
          -0.235,
          0.02,
        );
        for (const s of [-1, 1])
          for (let i = 0; i < 2; i++)
            bx(t, s * (w * 0.32), 2.52 + i * 0.13, -0.225, w * 0.2 - i * 0.08, 0.05, 0.014, 0.004);
      },
      half,
    );
    m.toy(
      {
        name: 'screen',
        kind: 'once',
        secs: 1.4,
        sound: 'beep',
        says: ['“Any sharp objects?” “My wit.”', '“You’re in seat 1A. You’re also seats 1B to 9F.”'],
      },
      () => {
        m.part('ink', (t) => bx(t, x0 - 0.1, 1.14, -1.2, 0.5, 0.36, 0.05, 0.02), half);
        m.part('gunmetal', (t) => rod(t, v(x0 - 0.1, 1.05, -1.18), v(x0 - 0.1, 1.2, -1.18), 0.03, 6), half);
      },
    );
    m.part(
      'gold',
      (t) => lathe(t, [p(0.07, 1.07), p(0.065, 1.09), p(0.03, 1.13), p(0, 1.14)], 10, 0.02, -1.36),
      shiny,
    );
    // The belt, with somebody's bag on, and the dial that says it is fine.
    const bxx = -w / 2 + 0.42;
    m.part(
      'steel',
      (t) => {
        bx(t, bxx, 0, -0.85, 0.78, 0.26, 1.5, 0.04);
        for (const s of [-1, 1]) bx(t, bxx + s * 0.37, 0.24, -0.85, 0.05, 0.1, 1.5, 0.015);
      },
      half,
    );
    m.part('rubber', (t) => bx(t, bxx, 0.24, -0.85, 0.66, 0.05, 1.46, 0.01), { gloss: 0.2 });
    m.move({ k: 'ride', way: [0, 0, 1.0], every: 7, phase: 0.2 }, () =>
      suitcase(m, bxx, 0.28, -1.35, 0.95, 'sunflower', 'crust'),
    );
    m.toy(
      {
        name: 'scales',
        kind: 'once',
        secs: 1.6,
        sound: 'click',
        says: ['It says “that’s fine, love”. It always does.'],
      },
      () => {
        m.part('snow', (t) => plate(t, bxx + 0.62, 1.3, -1.32, 0.17, 0.05, 18), half);
        m.move({ k: 'swing', axis: [0, 0, 1], at: [bxx + 0.62, 1.3, -1.38], by: 1.1, every: 0.8 }, () =>
          m.part(
            'poppy',
            (t) => board(t, [p(bxx + 0.605, 1.28), p(bxx + 0.635, 1.28), p(bxx + 0.62, 1.44)], -1.395, 0.012),
            half,
          ),
        );
        m.part(
          'gunmetal',
          (t) => rod(t, v(bxx + 0.62, 1.05, -1.3), v(bxx + 0.62, 1.16, -1.3), 0.025, 5),
          half,
        );
      },
    );
    m.place([0.75, 0, -0.62], 'serve', 'serve');
    m.solid(-w / 2, w / 2, -1.6, 0, 1.1);
  },
});

/** Suitcases go round. So does one toddler. So does a tuba. */
export const carousel = piece({
  id: 'in_airport_carousel',
  name: 'Baggage carousel',
  shelf: 'fun',
  zero: 'middle',
  solid: 'round',
  params: { r: size('Size', 1.65, 1.2, 2.4, 0.05), secs: size('Seconds to go round', 26, 10, 60, 1) },
  build(o, m) {
    const r = o.r;
    m.part(
      'steel',
      (t) =>
        lathe(t, [p(r, 0), p(r * 1.02, 0.05), p(r * 1.02, 0.3), p(r * 0.985, 0.34), p(r * 0.96, 0.34)], 32),
      shiny,
    );
    m.part(
      'sunflower',
      (t) =>
        pipe(
          t,
          Array.from({ length: 33 }, (_, i) =>
            v(cos((i / 32) * TAU) * r * 1.025, 0.2, sin((i / 32) * TAU) * r * 1.025),
          ),
          0.035,
          5,
        ),
      half,
    );
    // The hill in the middle that it all comes out of.
    m.part(
      'snow',
      (t) =>
        lathe(t, [p(r * 0.44, 0.3), p(r * 0.4, 0.42), p(r * 0.27, 0.86), p(r * 0.24, 0.92), p(0, 0.94)], 24),
      half,
    );
    m.part('flamingo', (t) => lathe(t, [p(r * 0.402, 0.44), p(r * 0.36, 0.56)], 24), half);
    m.part(
      'poppy',
      (t) => {
        rod(t, v(0, 0.9, 0), v(0, 1.7, 0), 0.035, 6);
        pipe(t, [v(-0.3, 1.72, 0), v(0.3, 1.72, 0)], 0.06, 7);
      },
      half,
    );
    m.part(
      'blue',
      (t) => board(t, [p(-0.42, 1.55), p(0.42, 1.55), p(0.42, 1.98), p(-0.42, 1.98)], -0.05, 0.1, 0.03),
      half,
    );
    m.part(
      'snow',
      (t) => {
        board(t, [p(-0.2, 1.63), p(0.2, 1.63), p(0.2, 1.84), p(-0.2, 1.84)], -0.075, 0.03, 0.01);
        pipe(t, bend([-0.07, 1.84, -0.06], [0, 1.93, -0.06], [0.07, 1.84, -0.06], 4), 0.014, 4);
      },
      half,
    );
    m.toy(
      {
        name: 'carousel',
        on: true,
        sound: 'hum',
        says: [
          'Is that yours? No? Is the tuba yours?',
          'He’s been round nine times. His mum’s getting him on the tenth.',
          'Whoever packed a tuba packed only a tuba.',
        ],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 1 / o.secs }, () => {
          m.part('rubber', (t) => lathe(t, [p(r * 0.965, 0.32), p(r * 0.43, 0.38)], 30), { gloss: 0.25 });
          m.part(
            'gunmetal',
            (t) => {
              around(15, 1, (_x, _z, a) => {
                const [c, s] = [cos(a), sin(a)];
                facing(
                  t,
                  [
                    v(c * r * 0.44 - s * 0.012, 0.386, s * r * 0.44 + c * 0.012),
                    v(c * r * 0.44 + s * 0.012, 0.386, s * r * 0.44 - c * 0.012),
                    v(c * r * 0.96 + s * 0.012, 0.328, s * r * 0.96 - c * 0.012),
                    v(c * r * 0.96 - s * 0.012, 0.328, s * r * 0.96 + c * 0.012),
                  ],
                  [0, 1, 0],
                );
              });
            },
            flat,
          );
          const cases: [string, string][] = [
            ['poppy', 'cream2'],
            ['verdigris', 'sunflower'],
            ['tuba', ''],
            ['blue', 'snow'],
            ['toddler', ''],
            ['plum', 'gold'],
            ['leaf', 'crust'],
          ];
          for (const [i, [c, b]] of cases.entries()) {
            const a = (i / cases.length) * TAU + 0.35;
            const deg = 90 - (a / TAU) * 360;
            m.at({ at: [cos(a) * r * 0.71, 0.35, sin(a) * r * 0.71], deg: deg + 180 }, () => {
              if (c === 'tuba') tuba(m, 1.25);
              else if (c === 'toddler') toddler(m, 1.25);
              else if (i % 2) suitcase(m, 0, 0, 0, 1.05, c, b);
              else m.at({ at: [0, 0.23, 0], lean: 84 }, () => suitcase(m, 0, -0.2, 0, 1.05, c, b));
            });
          }
        }),
    );
    m.solidRound(0, 0, r * 1.03, 0.5);
    m.place([-r - 0.55, 0, -0.5], 'watch', 'stand', -115);
  },
});
/** A tuba, sitting down. */
function tuba(m: RoomMaker, k: number): void {
  m.part(
    'brass',
    (t) => {
      lathe(
        t,
        [
          p(0.045 * k, 0.32 * k),
          p(0.06 * k, 0.46 * k),
          p(0.11 * k, 0.58 * k),
          p(0.24 * k, 0.66 * k),
          p(0.25 * k, 0.67 * k),
          p(0.1 * k, 0.6 * k),
          p(0, 0.5 * k),
        ],
        16,
        0.06 * k,
        0,
      );
      pipe(
        t,
        [
          v(0.06 * k, 0.34 * k, 0),
          v(0.08 * k, 0.16 * k, 0),
          v(0.0, 0.07 * k, 0),
          v(-0.13 * k, 0.1 * k, 0),
          v(-0.17 * k, 0.26 * k, 0),
          v(-0.1 * k, 0.4 * k, 0),
          v(-0.02 * k, 0.33 * k, 0),
          v(-0.03 * k, 0.18 * k, 0),
        ],
        [0.05 * k, 0.055 * k, 0.05 * k, 0.045 * k, 0.04 * k, 0.034 * k, 0.03 * k, 0.026 * k],
        8,
      );
      for (let i = 0; i < 3; i++)
        rod(
          t,
          v((-0.12 + i * 0.05) * k, 0.2 * k, -0.06 * k),
          v((-0.12 + i * 0.05) * k, 0.32 * k, -0.06 * k),
          0.018 * k,
          6,
        );
      pipe(
        t,
        [v(-0.12 * k, 0.4 * k, 0), v(-0.2 * k, 0.44 * k, -0.06 * k), v(-0.24 * k, 0.45 * k, -0.1 * k)],
        [0.02 * k, 0.018 * k, 0.03 * k],
        6,
      );
    },
    shiny,
  );
}
/** A toddler having the best day of anybody's life. */
function toddler(m: RoomMaker, k: number): void {
  m.at({ at: [0, 0, 0], scale: k }, () => {
    m.part('apricot', (t) => {
      ball(t, 0, 0.45, 0, 0.135, 0.96, 13, 8);
      for (const s of [-1, 1]) ball(t, s * 0.135, 0.44, 0.005, 0.028, 1, 6, 4);
    });
    m.part(
      'choc',
      (t) => {
        egg(t, 0, 0.52, 0.025, 0.128, 0.085, 0.125, 11, 5);
        pipe(t, [v(0, 0.59, 0.0), v(0.02, 0.65, -0.02), v(0.06, 0.66, -0.04)], [0.022, 0.018, 0.006], 5);
      },
      { gloss: 0.3 },
    );
    eyes(m, 0.45, -0.128, 0.05, 0.016);
    m.part(
      'coral',
      (t) => {
        egg(t, 0, 0.395, -0.124, 0.032, 0.022, 0.012, 8, 4);
        for (const s of [-1, 1]) egg(t, s * 0.085, 0.41, -0.103, 0.02, 0.014, 0.01, 6, 3);
      },
      flat,
    );
    m.part('sunflower', (t) => egg(t, 0, 0.2, 0, 0.125, 0.15, 0.105, 11, 7));
    m.part('blue', (t) => {
      egg(t, 0, 0.11, 0, 0.14, 0.11, 0.12, 11, 6);
      bx(t, 0, 0.14, -0.108, 0.14, 0.12, 0.03, 0.012);
      for (const s of [-1, 1]) pipe(t, [v(s * 0.07, 0.07, -0.04), v(s * 0.1, 0.055, -0.22)], 0.05, 7);
    });
    m.part(
      'poppy',
      (t) => {
        for (const s of [-1, 1]) egg(t, s * 0.105, 0.07, -0.26, 0.045, 0.06, 0.05, 8, 5);
      },
      half,
    );
    for (const s of [-1, 1])
      m.move(
        { k: 'swing', axis: [0, 0, 1], at: [s * 0.1, 0.28, 0], by: 0.4, every: 0.7, phase: s > 0 ? 0 : 0.5 },
        () => {
          m.part('sunflower', (t) => pipe(t, [v(s * 0.1, 0.28, 0), v(s * 0.2, 0.4, -0.03)], 0.036, 6));
          m.part('apricot', (t) => ball(t, s * 0.225, 0.435, -0.035, 0.036, 1, 7, 5));
        },
        false,
      );
  });
}

/** Departures. Everything is on time but Gull 1, who is always Gull 1. */
export const departures = piece({
  id: 'in_airport_board',
  name: 'Departures board',
  shelf: 'walls',
  zero: 'wall',
  solid: 'none',
  params: { w: size('Width', 3.4, 2, 5, 0.1), n: count('Flights', 6, 4, 8) },
  build(o, m) {
    const w = o.w;
    const row = 0.27;
    const h = o.n * row + 0.42;
    m.part('navy', (t) => bx(t, 0, -h / 2, -0.07, w, h, 0.14, 0.05), half);
    m.part(
      'sunflower',
      (t) => {
        board(
          t,
          [
            p(0.36, 0),
            p(0.02, 0.12),
            p(-0.3, 0.26),
            p(-0.4, 0.27),
            p(-0.38, 0.2),
            p(-0.1, 0.06),
            p(-0.18, -0.12),
            p(-0.1, -0.12),
            p(0.1, 0.02),
            p(0.3, -0.05),
          ].map(([a, b]) => p(w / 2 - 0.34 - a * 0.6, h / 2 - 0.24 + b * 0.6)),
          -0.16,
          0.02,
        );
        bx(t, w / 2 - 1.15, h / 2 - 0.24, -0.145, 0.7, 0.07, 0.012, 0.004);
      },
      half,
    );
    const late = Math.min(o.n - 1, 3);
    m.toy(
      {
        name: 'departures',
        kind: 'once',
        secs: 2.4,
        sound: 'clunk',
        says: [
          'On time. On time. On time. Gull.',
          'Clack-clack-clack-clack. Nobody’s going anywhere, it just likes doing it.',
          '“DELAYED: found chips.”',
        ],
      },
      () => {
        for (let i = 0; i < o.n; i++) {
          const y = h / 2 - 0.42 - (i + 0.5) * row;
          // Flaps: they flip, one row after another.
          m.move(
            { k: 'swing', axis: [1, 0, 0], at: [0, y + 0.1, -0.15], by: 0.5, every: 0.8, phase: i * 0.12 },
            () => {
              m.part(
                i === late ? 'marigold' : 'slate',
                (t) => {
                  for (const [x, q] of [
                    [w * 0.42, 0.3],
                    [w * 0.16, w * 0.42],
                    [-w * 0.24, w * 0.3],
                  ] as const)
                    bx(t, x - (q === 0.3 ? 0.02 : 0), y - 0.1, -0.155, q, 0.21, 0.02, 0.008);
                },
                half,
              );
              m.part(
                'snow',
                (t) => {
                  const q = [0.62, 0.42, 0.72, 0.5, 0.66, 0.36, 0.58, 0.46][i]!;
                  bx(
                    t,
                    w * 0.16 + w * 0.19 - (w * 0.4 * q) / 2,
                    y - 0.025,
                    -0.169,
                    w * 0.4 * q,
                    0.055,
                    0.008,
                    0.002,
                  );
                  bx(t, w * 0.42 - 0.02, y - 0.025, -0.169, 0.2, 0.055, 0.008, 0.002);
                  bx(
                    t,
                    -w * 0.24 + w * 0.02,
                    y - 0.025,
                    -0.169,
                    w * (i === late ? 0.24 : 0.16),
                    0.055,
                    0.008,
                    0.002,
                  );
                },
                flat,
              );
            },
          );
        }
      },
    );
    // A light a flight: green, green, green, gull.
    m.part(
      'neongreen',
      (t) => {
        for (let i = 0; i < o.n; i++)
          if (i !== late) plate(t, -w * 0.45, h / 2 - 0.42 - (i + 0.5) * row, -0.14, 0.06, 0.03, 12);
      },
      { glow: 0.6, casts: false },
    );
    m.move(
      { k: 'flicker', at: [-w * 0.45, h / 2 - 0.42 - (late + 0.5) * row, -0.15], by: 0.12, rate: 1 },
      () =>
        m.part(
          'neonpink',
          (t) => plate(t, -w * 0.45, h / 2 - 0.42 - (late + 0.5) * row, -0.14, 0.07, 0.03, 12),
          { glow: 0.6, casts: false },
        ),
    );
  },
});

/** Flight Gull 1. He has brought a neck pillow. He knew. */
export const delayed = piece({
  id: 'in_airport_gull',
  name: 'Seats, and one delayed gull',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: { n: count('Seats', 4, 2, 6), skin: skin('blue') },
  build(o, m) {
    const w = o.n * 0.66;
    m.part(
      'chrome',
      (t) => {
        pipe(t, [v(-w / 2, 0.34, 0.06), v(w / 2, 0.34, 0.06)], 0.035, 7);
        for (const s of [-1, 1]) {
          rod(t, v(s * (w / 2 - 0.3), 0.34, 0.06), v(s * (w / 2 - 0.3), 0.03, 0.06), 0.035, 6);
          rod(t, v(s * (w / 2 - 0.3), 0.03, -0.24), v(s * (w / 2 - 0.3), 0.03, 0.32), 0.03, 6);
        }
      },
      shiny,
    );
    m.part(
      o.skin,
      (t) => {
        for (let i = 0; i < o.n; i++) {
          const x = ((o.n - 1) / 2 - i) * 0.66;
          bx(t, x, 0.38, 0, 0.58, 0.09, 0.52, 0.04);
          pipe(t, [v(x, 0.5, 0.27), v(x, 0.72, 0.31), v(x, 0.98, 0.36)], [0.05, 0.06, 0.05], 6);
          board(
            t,
            [p(x - 0.28, 0.5), p(x + 0.28, 0.5), p(x + 0.26, 0.98), p(x - 0.26, 0.98)],
            0.27,
            0.07,
            0.025,
          );
        }
      },
      half,
    );
    const x = ((o.n - 1) / 2 - 1) * 0.66;
    m.toy(
      {
        name: 'delayed gull',
        kind: 'once',
        secs: 2,
        sound: 'quack',
        says: [
          'Three hours. He could have flown there. He IS a— never mind.',
          'He’s got a neck pillow and he’s not afraid to use it.',
          'Now boarding: everybody except you, mate.',
        ],
      },
      () =>
        m.move(
          { k: 'swing', axis: [0, 0, 1], at: [x, 0.47, 0], by: 0.07, every: 2 },
          () =>
            m.at({ at: [x, 0.45, -0.02], scale: 1.75 }, () => {
              gull(m);
              m.part(
                'flamingo',
                (t) =>
                  pipe(
                    t,
                    Array.from({ length: 13 }, (_, i) => {
                      const a = -0.9 + (i / 12) * 4.94;
                      return v(cos(a) * 0.09, 0.285, -0.045 + sin(a) * 0.085);
                    }),
                    0.036,
                    7,
                  ),
                { gloss: 0.1 },
              );
              m.part(
                'snow',
                (t) => {
                  for (let i = 0; i < 3; i++)
                    ball(
                      t,
                      cos(0.3 + i * 1.3) * 0.105,
                      0.312,
                      -0.045 + sin(0.3 + i * 1.3) * 0.1,
                      0.012,
                      1,
                      5,
                      3,
                    );
                },
                flat,
              );
              // Boarding pass. Very ready.
              m.part('paper', (t) => bx(t, 0.02, 0.2, -0.16, 0.13, 0.06, 0.008, 0.002), flat);
              m.part('poppy', (t) => bx(t, 0.065, 0.2, -0.1655, 0.03, 0.062, 0.004, 0.001), flat);
            }),
          false,
        ),
    );
    suitcase(m, x - 0.05, 0, -0.55, 0.66, 'coral', 'snow');
    for (const i of [0, 2, 3])
      if (i < o.n) m.place([((o.n - 1) / 2 - i) * 0.66, 0.47, -0.04], i === 0 ? 'rest' : 'watch', 'sit');
    m.solid(-w / 2, w / 2, -0.3, 0.4, 1);
  },
});

/** The arch you walk through and the box your bag goes through. It has found a duck. It always finds a duck. */
export const xray = piece({
  id: 'in_airport_xray',
  name: 'Arch and X-ray',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('verdigris') },
  build(o, m) {
    const x = 1.46;
    m.part(
      o.skin,
      (t) => {
        const pr = (r: number): [number, number][] =>
          Array.from({ length: 13 }, (_, i) =>
            p(x + cos((i / 12) * 3.1416) * r, 1.62 + sin((i / 12) * 3.1416) * r),
          );
        const [a, b] = [pr(0.68), pr(0.5)];
        board(
          t,
          [p(x + 0.68, 0), ...a, p(x - 0.68, 0), p(x - 0.5, 0), ...b.reverse(), p(x + 0.5, 0)],
          -0.2,
          0.4,
          0.03,
        );
      },
      half,
    );
    m.toy(
      {
        name: 'arch',
        kind: 'once',
        secs: 1.2,
        sound: 'chime',
        tread: true,
        says: ['All clear. Lovely walk, too. Do it again.', 'It only beeps at spoons. How many spoons?'],
      },
      () => {
        m.part(
          'snow',
          (t) => {
            bx(t, x, 0.004, 0, 0.92, 0.012, 0.5, 0.003);
          },
          flat,
        );
        m.part(
          'neongreen',
          (t) => {
            for (let i = 0; i < 9; i++) {
              const a = (i / 8) * 3.1416;
              plate(t, x + cos(a) * 0.59, 1.62 + sin(a) * 0.59, -0.195, 0.045, 0.03, 9);
            }
          },
          { glow: 0.7, casts: false },
        );
      },
    );
    m.part(
      'ice',
      (t) => {
        for (let i = 0; i < 9; i++) {
          const a = (i / 8) * 3.1416;
          plate(t, x + cos(a) * 0.59, 1.62 + sin(a) * 0.59, -0.19, 0.055, 0.02, 9);
        }
      },
      shiny,
    );
    // The box, its curtain, and its screen.
    m.part(
      'snow',
      (t) => {
        bx(t, -0.55, 0.62, 0, 1.0, 0.78, 0.8, 0.08);
      },
      shiny,
    );
    m.part(
      o.skin,
      (t) => {
        bx(t, -0.55, 0, 0, 0.9, 0.6, 0.66, 0.03);
        bx(t, -0.55, 0.55, 0, 2.5, 0.1, 0.62, 0.03);
        for (const s of [-1, 1]) rod(t, v(-0.55 + s * 1.12, 0, 0), v(-0.55 + s * 1.12, 0.56, 0), 0.05, 7);
      },
      half,
    );
    m.part(
      'rubber',
      (t) => {
        bx(t, -0.55, 0.64, 0, 2.46, 0.03, 0.5, 0.008);
        for (const s of [-1, 1])
          for (let i = 0; i < 5; i++)
            bx(t, -0.55 + s * 0.505, 0.68, -0.2 + i * 0.1, 0.02, 0.42, 0.085, 0.004);
      },
      { gloss: 0.3 },
    );
    suitcase(m, 0.4, 0.66, 0, 0.72, 'marigold', 'tomato');
    m.part('ink', (t) => bx(t, -0.55, 0.78, -0.4, 0.78, 0.48, 0.03, 0.02), half);
    m.toy(
      {
        name: 'X-ray',
        kind: 'switch',
        on: true,
        sound: 'beep',
        says: ['One toothbrush, two socks, one duck.', 'It’s always a duck. Everybody packs a duck.'],
      },
      () => {
        m.part(
          'neonblue',
          (t) => {
            // A suitcase with its lid off, as a light picture.
            const f = [p(-0.88, 0.85), p(-0.22, 0.85), p(-0.22, 1.14), p(-0.88, 1.14)];
            for (let i = 0; i < 4; i++)
              rod(
                t,
                v(f[i]![0], f[i]![1], -0.425),
                v(f[(i + 1) % 4]![0], f[(i + 1) % 4]![1], -0.425),
                0.012,
                4,
              );
            pipe(t, bend([-0.62, 1.14, -0.425], [-0.55, 1.22, -0.425], [-0.48, 1.14, -0.425], 4), 0.01, 4);
            // Toothbrush.
            rod(t, v(-0.3, 0.88, -0.425), v(-0.3, 1.08, -0.425), 0.01, 4);
            rod(t, v(-0.28, 1.04, -0.425), v(-0.28, 1.09, -0.425), 0.014, 4);
          },
          { glow: 0.6, casts: false },
        );
        m.part(
          'neonyellow',
          (t) => {
            plate(t, -0.63, 0.945, -0.42, 0.085, 0.012, 14);
            plate(t, -0.55, 1.035, -0.42, 0.052, 0.012, 12);
            board(t, [p(-0.505, 1.05), p(-0.45, 1.03), p(-0.51, 1.01)], -0.432, 0.012);
            board(t, [p(-0.7, 0.96), p(-0.76, 1.03), p(-0.68, 0.99)], -0.432, 0.012);
          },
          { glow: 0.6, casts: false },
        );
      },
    );
    m.solid(x + 0.5, x + 0.68, -0.2, 0.2, 1.7);
    m.solid(x - 0.68, x - 0.5, -0.2, 0.2, 1.7);
    m.solid(-1.8, 0.35, -0.42, 0.42, 1.2);
    m.place([-0.6, 0, 0.85], 'work', 'work');
  },
});

/** The bottom of the control tower: a stick of rock, with the goose in charge at the window. */
export const tower = piece({
  id: 'in_airport_tower',
  name: 'Control tower',
  shelf: 'walls',
  zero: 'middle',
  solid: 'round',
  params: {
    r: size('Size', 0.72, 0.5, 1.2, 0.02),
    h: size('Height', 3.9, 2.6, 5, 0.1),
    skin: skin('flamingo'),
  },
  build(o, m) {
    const [r, h] = [o.r, o.h];
    const top = h * 0.42;
    // The stripes go round, as they do.
    for (const [k, c] of [o.skin, 'snow'].entries())
      m.part(
        c,
        (t) => {
          const rows = 14;
          for (let i = k; i < 6; i += 2)
            for (let j = 0; j < rows; j++)
              for (let q = 0; q < 4; q++) {
                // (Each strip leans as it goes up, so the stripes climb.)
                const at = (e: number, l: number) => {
                  const a = ((i + e / 4) / 6 + (l / rows) * 0.42) * TAU;
                  return v(cos(a) * r, (l / rows) * top, sin(a) * r);
                };
                const mid = ((i + (q + 0.5) / 4) / 6 + ((j + 0.5) / rows) * 0.42) * TAU;
                facing(t, [at(q, j), at(q + 1, j), at(q + 1, j + 1), at(q, j + 1)], [cos(mid), 0, sin(mid)]);
              }
        },
        { gloss: 0.8, crease: 0.3 },
      );
    m.part(
      'snow',
      (t) => {
        lathe(
          t,
          [
            p(r, top - 0.02),
            p(r * 1.25, top + 0.08),
            p(r * 1.25, top + 0.2),
            p(r * 1.12, top + 0.24),
            p(0, top + 0.24),
          ],
          22,
        );
        lathe(
          t,
          [
            p(0, top + 1.58),
            p(r * 0.98, top + 1.58),
            p(r * 1.0, top + 1.66),
            p(r * 0.85, top + 1.76),
            p(r * 0.25, top + 1.86),
            p(0, top + 1.87),
          ],
          22,
        );
        around(7, r * 1.14, (x, z) => rod(t, v(x, top + 0.2, z), v(x * 0.82, top + 1.6, z * 0.82), 0.03, 5));
      },
      shiny,
    );
    m.toy(
      {
        name: 'control tower',
        kind: 'once',
        secs: 2.4,
        sound: 'honk',
        says: [
          '“Gull 1, you are cleared to wait.”',
          '“HONK.” That means yes. “HONK.” That means no.',
          'She’s landed four hundred planes and shouted at all of them.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.5, every: 2.4 }, () =>
          m.at({ at: [0, top + 0.24, 0.02], scale: 1.15 }, () => {
            goose(m);
            // A headset.
            m.part(
              'ink',
              (t) => {
                const q = 0.7;
                pipe(t, bend([-0.08, q, -0.19], [0, q + 0.2, -0.2], [0.08, q, -0.19], 6), 0.022, 5);
              },
              half,
            );
            m.part(
              'poppy',
              (t) => {
                for (const s of [-1, 1]) egg(t, s * 0.075, 0.7, -0.19, 0.035, 0.06, 0.06, 8, 5);
              },
              half,
            );
          }),
        );
      },
    );
    m.part('ice', (t) => lathe(t, [p(r * 1.17, top + 0.24), p(r * 0.97, top + 1.58)], 22), {
      clear: true,
      gloss: 1,
    });
    // The door, with a picture of stairs on: there are a lot of stairs.
    m.part('blue', (t) => bx(t, 0, 0, -r * 0.93, r * 0.86, 1.35, 0.14, 0.05), half);
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 4; i++)
          bx(t, -0.15 + i * 0.1, 0.78, -r * 0.93 - 0.075, 0.1, 0.06 + i * 0.07, 0.012, 0.002);
      },
      flat,
    );
    m.part('gold', (t) => ball(t, r * 0.3, 0.66, -r * 0.93 - 0.09, 0.035, 1, 7, 5), shiny);
    m.toy({ name: 'tower lights', dusk: true, sound: 'click', says: [] }, () => {
      m.part('bulb', (t) => disc(t, 0, top + 1.57, 0, r * 0.7, 16), lit);
      m.lamp([0, top + 1.45, 0], 'bulb', 1.2, 5);
    });
  },
});

/** The gull, from underneath: its two great wings, feather by feather, holding the roof up. */
export const wings = piece({
  id: 'in_airport_wings',
  name: 'Under the great gull',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: {
    w: size('Width', 12.8, 6, 16, 0.1),
    d: size('Depth', 7.4, 4, 10, 0.1),
    h: size('Height', 3.9, 2.6, 5, 0.1),
  },
  build(o, m) {
    const [w, d, h] = [o.w, o.d, o.h];
    const z = d / 2 - 0.12;
    m.part(
      'snow',
      (t) => {
        for (const s of [-1, 1])
          for (let i = 0; i < 6; i++) {
            const u = i / 5;
            // Feathers: long at the tip, short at the shoulder, all along the back wall under the roof.
            const x = s * (0.75 + u * (w / 2 - 1.25));
            const len = 0.5 + u * 0.75 - (i === 5 ? 0.15 : 0);
            const y = h - 0.12 - (1 - u) * 0.18 - u * u * 0.1;
            pipe(
              t,
              [
                v(x - s * 0.5, y, z - 0.04),
                v(x, y - 0.12, z - 0.08),
                v(x + s * 0.28, y - len * 0.6, z - 0.08),
                v(x + s * 0.34, y - len, z - 0.04),
              ],
              [0.16, 0.17, 0.13, 0.04],
              8,
            );
          }
        pipe(
          t,
          [
            v(-w / 2 + 0.2, h - 0.2, z),
            v(-w * 0.25, h - 0.06, z),
            v(0, h - 0.3, z),
            v(w * 0.25, h - 0.06, z),
            v(w / 2 - 0.2, h - 0.2, z),
          ],
          [0.08, 0.15, 0.24, 0.15, 0.08],
          9,
        );
      },
      half,
    );
    m.part(
      'steel',
      (t) => {
        for (const s of [-1, 1]) egg(t, s * (w / 2 - 0.35), h - 0.55, z - 0.02, 0.09, 0.4, 0.06, 8, 5);
      },
      half,
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'airport',
  name: 'Under the great gull',
  w: 13,
  d: 7.8,
  h: 4.1,
  floor: 'check',
  paper: 'half',
  paint: {
    floor: 'ivory',
    floor2: 'sky',
    wall: 'sky',
    wall2: 'blue',
    trim: 'snow',
    one: 'blue',
    two: 'poppy',
    three: 'sunflower',
    wood: 'birch',
    metal: 'steel',
  },
  says: [
    'Would the owner of a tuba please have a think.',
    'We’re going on holiday! We’re going on holiday! Where are we going?',
    'All flights are on time. Except the one with feathers.',
    'Mind the aeroplane, madam. It’s in the queue.',
    'I packed everything. Everything. Help me lift it.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0.4, w: 2.4, h: 2.6, c: 'poppy' },
    { kind: 'window', wall: 'back', along: 3.4, w: 2.6, h: 1.5, up: 1.1, top: 'round' },
    { kind: 'window', wall: 'right', along: 1.4, w: 2.4, h: 1.7, up: 1.1 },
    { kind: 'window', wall: 'front', along: 4.4, w: 2.4, h: 1.7, up: 0.9 },
    { kind: 'window', wall: 'front', along: -4.2, w: 2.4, h: 1.7, up: 0.9 },
  ],
  pieces: [
    { p: 'in_airport_wings', at: [0, 0, 0], o: { w: 12.8, d: 7.8, h: 4.0 } },
    { p: 'in_airport_desk', wall: ['left', 0.5], o: { w: 3 } },
    { p: 'in_airport_plane', at: [2.75, 0, 1.2], deg: -48, o: { s: 1 } },
    { p: 'in_airport_carousel', at: [-1.7, 0, 0.6], o: { r: 1.65 } },
    { p: 'in_airport_board', wall: ['back', -0.2, 2.35], o: { w: 3.4, n: 5 } },
    { p: 'in_airport_tower', at: [-5.3, 0, 2.5], deg: -24, o: { h: 4.0 } },
    { p: 'in_airport_gull', at: [-4.6, 0, -1.5], deg: -38, o: { n: 4 } },
    { p: 'in_airport_xray', at: [3.35, 0, -2.0], deg: 12 },
    { p: 'in_plant', at: [5.5, 0, 3.05], o: { h: 1.5 } },
    { p: 'in_pendant', at: [3.9, 0, -0.5], o: { skin: 'two', drop: 0.7, power: 1.5 } },
    { p: 'in_pendant', at: [-3.4, 0, -0.6], o: { skin: 'two', drop: 0.7, power: 1.5 } },
    { p: 'in_pendant', at: [0.4, 0, -0.9], o: { skin: 'two', drop: 0.7, power: 1.5 } },
  ],
};
export default room;
