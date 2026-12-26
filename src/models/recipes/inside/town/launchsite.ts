import { count, pick, piece, size, skin } from '../../../../inside/furniture';
import { speck } from '../../../../inside/shell';
import type { RoomRecipe } from '../../../../inside/recipe';
import { ball, board, cos, drum, hoop, lathe, p, pipe, round, sin, v } from '../../../../inside/shapes';
import { TAU, bx, chip, egg, eyes, flat, half, lit, plate, rod, shiny } from './_town';

/** The launch site: mission control, where everybody is holding their breath and one person is holding a sandwich. */

/** The big window: the rocket on its pad outside, and somebody at its porthole, waving. */
export const view = piece({
  id: 'in_launchsite_view',
  name: 'The big window',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { w: size('Width', 5.2, 3.4, 8, 0.1), h: size('Height', 2.6, 2, 3.4, 0.1) },
  build(o, m) {
    const [w, h] = [o.w, o.h];
    const y0 = 0.7;
    const at = (i: number): [number, number] => {
      const a = (i / 28) * TAU;
      const [c, s] = [cos(a), sin(a)];
      const k = 1 / Math.sqrt(Math.sqrt(c * c * c * c + s * s * s * s));
      return [(c * k * w) / 2, y0 + h / 2 + (s * k * h) / 2];
    };
    m.part('gunmetal', (t) => bx(t, 0, 0, -0.16, w * 0.86, y0 + 0.1, 0.28, 0.04), half);
    // The sky, which gets darker the further up you go.
    m.part(
      'dusk',
      (t) =>
        board(
          t,
          Array.from({ length: 28 }, (_, i) => p(...at(i))),
          -0.03,
          0.02,
        ),
      { glow: 0.45, crease: 0, casts: false },
    );
    m.part(
      'pool',
      (t) =>
        board(
          t,
          [
            p(-w * 0.44, y0 + h * 0.16),
            p(w * 0.44, y0 + h * 0.16),
            p(w * 0.48, y0 + h * 0.42),
            p(-w * 0.48, y0 + h * 0.42),
          ],
          -0.036,
          0.004,
        ),
      { glow: 0.4, crease: 0, casts: false },
    );
    m.part(
      'meadow',
      (t) => {
        board(
          t,
          [
            p(-w * 0.41, y0 + h * 0.1),
            p(-w * 0.2, y0 + h * 0.035),
            p(w * 0.2, y0 + h * 0.035),
            p(w * 0.41, y0 + h * 0.1),
            p(w * 0.45, y0 + h * 0.2),
            p(w * 0.2, y0 + h * 0.27),
            p(-w * 0.1, y0 + h * 0.21),
            p(-w * 0.45, y0 + h * 0.25),
          ],
          -0.045,
          0.006,
        );
      },
      { glow: 0.35, crease: 0, casts: false },
    );
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 14; i++) {
          const [x, y] = [(speck(i, 1) - 0.5) * w * 0.8, y0 + h * (0.55 + speck(i, 2) * 0.36)];
          board(t, round(4, 0.02 + speck(i, 3) * 0.02, x, y), -0.04, 0.004);
        }
        for (const [x, y, r] of [
          [-w * 0.33, y0 + h * 0.46, 0.13],
          [-w * 0.29, y0 + h * 0.5, 0.17],
          [-w * 0.24, y0 + h * 0.46, 0.13],
          [w * 0.34, y0 + h * 0.36, 0.1],
          [w * 0.3, y0 + h * 0.38, 0.13],
        ] as const)
          plate(t, x, y, -0.042, r, 0.01, 12);
      },
      { glow: 0.6, crease: 0, casts: false },
    );
    // The red tower.
    m.part(
      'tomato',
      (t) => {
        const x = w * 0.2;
        for (const s of [-1, 1])
          rod(t, v(x + s * 0.16, y0 + h * 0.18, -0.07), v(x + s * 0.12, y0 + h * 0.78, -0.07), 0.025, 5);
        for (let i = 0; i < 5; i++) {
          const y = y0 + h * (0.2 + i * 0.115);
          rod(t, v(x - 0.15, y, -0.07), v(x + 0.14, y + h * 0.1, -0.07), 0.014, 4);
          rod(t, v(x + 0.15, y, -0.07), v(x - 0.14, y + h * 0.1, -0.07), 0.014, 4);
        }
        rod(t, v(x, y0 + h * 0.6, -0.07), v(w * 0.06, y0 + h * 0.6, -0.07), 0.025, 5);
      },
      half,
    );
    m.toy(
      {
        name: 'the rocket',
        kind: 'once',
        secs: 6,
        sound: 'roar',
        says: [
          'We have lift-off! …Who left the kettle on?',
          'He took a packed lunch. He’s got two.',
          'Up a bit. Up a bit. That’s it. Keep doing that.',
        ],
      },
      () => {
        for (let i = 0; i < 9; i++) {
          const x = (speck(i, 5) - 0.5) * w * 0.36;
          m.move({ k: 'flicker', at: [x, y0 + h * 0.17, -0.1], by: 0, rate: 0.4 + speck(i, 6) * 0.2 }, () =>
            m.part(
              i % 3 ? 'snow' : 'cream2',
              (t) => egg(t, x, y0 + h * 0.18 + (i % 3) * 0.05, -0.11, 0.2, 0.16, 0.05, 9, 5),
              { glow: 0.3, casts: false },
            ),
          );
        }
        m.move({ k: 'bob', way: [0, h * 0.42, 0], every: 6 }, () => {
          m.move(
            { k: 'flicker', at: [0, y0 + h * 0.24, -0.1], by: 0.2, rate: 1.4 },
            () => {
              m.part(
                'flame',
                (t) =>
                  board(
                    t,
                    [
                      p(-0.13, y0 + h * 0.25),
                      p(0.13, y0 + h * 0.25),
                      p(0.05, y0 + h * 0.08),
                      p(0, y0 - h * 0.02),
                      p(-0.05, y0 + h * 0.08),
                    ],
                    -0.08,
                    0.02,
                  ),
                lit,
              );
              m.part(
                'neonyellow',
                (t) =>
                  board(
                    t,
                    [p(-0.07, y0 + h * 0.25), p(0.07, y0 + h * 0.25), p(0, y0 + h * 0.08)],
                    -0.1,
                    0.02,
                  ),
                lit,
              );
            },
            false,
          );
          rocket();
        });
      },
    );
    function rocket(): void {
      const b = y0 + h * 0.24;
      const k = h * 0.52;
      m.part(
        'snow',
        (t) =>
          lathe(
            t,
            [
              p(0, b),
              p(0.15, b),
              p(0.23, b + k * 0.3),
              p(0.22, b + k * 0.55),
              p(0.13, b + k * 0.84),
              p(0, b + k),
            ],
            16,
            0,
            -0.1,
          ),
        { gloss: 0.8, glow: 0.12 },
      );
      m.part(
        'poppy',
        (t) => {
          lathe(t, [p(0.155, b + k * 0.78), p(0.09, b + k * 0.92), p(0, b + k * 1.01)], 16, 0, -0.1);
          for (const s of [-1, 1])
            board(
              t,
              [
                p(s * 0.15, b + k * 0.3),
                p(s * 0.2, b + k * 0.06),
                p(s * 0.36, b - k * 0.12),
                p(s * 0.38, b + k * 0.12),
              ],
              -0.12,
              0.04,
              0.01,
            );
          board(
            t,
            [p(-0.02, b + k * 0.26), p(0.02, b + k * 0.26), p(0.02, b - k * 0.1), p(-0.02, b - k * 0.1)],
            -0.34,
            0.05,
          );
        },
        shiny,
      );
      m.part(
        'sunflower',
        (t) =>
          pipe(
            t,
            Array.from({ length: 17 }, (_, i) =>
              v(cos((i / 16) * TAU) * 0.115, b + k * 0.55 + sin((i / 16) * TAU) * 0.115, -0.325),
            ),
            0.022,
            5,
          ),
        shiny,
      );
      m.part('ice', (t) => plate(t, 0, b + k * 0.55, -0.31, 0.105, 0.012, 14), { glow: 0.4 });
      // The pilot.
      m.part('crema', (t) => egg(t, 0, b + k * 0.53, -0.325, 0.062, 0.066, 0.022, 10, 5), { casts: false });
      eyes(m, b + k * 0.545, -0.346, 0.024, 0.011);
      m.move(
        { k: 'swing', axis: [0, 0, 1], at: [-0.1, b + k * 0.42, 0], by: 0.45, every: 0.8 },
        () =>
          m.part(
            'snow',
            (t) => {
              rod(t, v(-0.1, b + k * 0.42, -0.33), v(-0.24, b + k * 0.56, -0.35), 0.022, 5);
              ball(t, -0.255, b + k * 0.58, -0.355, 0.036, 1, 7, 4);
            },
            half,
          ),
        false,
      );
    }
    // The frame.
    m.part(
      'snow',
      (t) =>
        pipe(
          t,
          Array.from({ length: 29 }, (_, i) => v(at(i % 28)[0], at(i % 28)[1], -0.1)),
          0.1,
          8,
        ),
      half,
    );
    m.part(
      'gunmetal',
      (t) => {
        for (let i = 0; i < 28; i += 2) plate(t, at(i)[0], at(i)[1], -0.19, 0.026, 0.02, 6);
      },
      half,
    );
    m.lamp([0, y0 + h * 0.5, 0], 'pool', 1.6, 6);
    m.solid(-w * 0.43, w * 0.43, -0.3, 0, y0 + 0.1);
  },
});

/** A desk for two people to be calm at. */
export const console = piece({
  id: 'in_launchsite_console',
  name: 'Mission control desk',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: {
    w: size('Width', 1.9, 1.2, 2.8, 0.1),
    skin: skin('one'),
    of: pick('Shows', ['orbit', 'graph', 'lunch'], 'orbit'),
    i: count('Look', 0, 0, 9),
  },
  build(o, m) {
    const w = o.w;
    m.part(
      'snow',
      (t) => {
        for (const s of [-1, 1]) bx(t, s * (w / 2 - 0.05), 0, 0.04, 0.09, 0.78, 0.6, 0.03);
        bx(t, 0, 0.08, 0.26, w - 0.1, 0.66, 0.06, 0.02);
      },
      half,
    );
    m.part(o.skin, (t) => bx(t, 0, 0.74, -0.02, w, 0.07, 0.74, 0.03), half);
    // Its screens lean back; the people sit on the street's side and look at the window over the top of them.
    m.at({ at: [0, 0.8, 0.18], lean: 14 }, () => {
      for (const s of [-1, 1]) {
        m.part('gunmetal', (t) => bx(t, s * w * 0.24, 0, 0, w * 0.44, 0.42, 0.14, 0.05), half);
        m.part('ink', (t) => bx(t, s * w * 0.24, 0.04, -0.07, w * 0.38, 0.33, 0.02, 0.02), shiny);
        const x = s * w * 0.24;
        const kind = s > 0 ? o.of : 'graph';
        if (kind === 'orbit') {
          m.part(
            'neonblue',
            (t) => {
              plate(t, x, 0.2, -0.084, 0.05, 0.004, 12);
              pipe(
                t,
                Array.from({ length: 19 }, (_, i) =>
                  v(x + cos((i / 18) * TAU) * 0.13, 0.2 + sin((i / 18) * TAU) * 0.09, -0.086),
                ),
                0.006,
                3,
              );
            },
            lit,
          );
          m.move({ k: 'spin', axis: [0, 0, 1], at: [x, 0.2, 0], rate: 0.2 }, () =>
            m.part('neonpink', (t) => plate(t, x + 0.115, 0.2, -0.09, 0.02, 0.004, 8), lit),
          );
        } else if (kind === 'graph')
          m.part(
            o.i % 2 ? 'neongreen' : 'neonyellow',
            (t) => {
              pipe(
                t,
                Array.from({ length: 9 }, (_, i) =>
                  v(
                    x + w * 0.15 - i * w * 0.0375,
                    0.1 + (i / 8) * 0.16 + speck(i, o.i + (s > 0 ? 1 : 4)) * 0.06,
                    -0.086,
                  ),
                ),
                0.008,
                3,
              );
              for (const q of [0.08, 0.3]) chip(t, x, q, -0.0845, w * 0.32, 0.005);
            },
            lit,
          );
        else
          m.at({ at: [x, 0.09, -0.09], scale: 1 }, () => {
            // Somebody is looking at a picture of a sandwich.
            m.part(
              'honey',
              (t) => {
                board(t, [p(-0.12, 0.02), p(0.12, 0.02), p(0.12, 0.06), p(-0.12, 0.06)], 0, 0.004, 0);
                board(t, [p(-0.12, 0.11), p(0.12, 0.11), p(0.09, 0.17), p(-0.09, 0.17)], 0, 0.004, 0);
              },
              { glow: 0.8, casts: false },
            );
            m.part(
              'neongreen',
              (t) => board(t, [p(-0.13, 0.06), p(0.13, 0.06), p(0.13, 0.085), p(-0.13, 0.085)], 0, 0.004),
              lit,
            );
            m.part(
              'neonpink',
              (t) => board(t, [p(-0.125, 0.085), p(0.125, 0.085), p(0.125, 0.11), p(-0.125, 0.11)], 0, 0.004),
              lit,
            );
          });
      }
    });
    for (const [k, c] of ['poppy', 'sunflower', 'leaf', 'pool'].entries())
      m.part(
        c,
        (t) => {
          for (let i = k; i < 14; i += 4)
            drum(
              t,
              w * 0.42 - (i % 7) * w * 0.14,
              -0.14 - Math.floor(i / 7) * 0.09,
              0.8,
              0.825,
              0.026,
              8,
              0.005,
            );
        },
        shiny,
      );
    for (const s of [-1, 1]) {
      m.part(
        o.skin,
        (t) => {
          drum(t, s * w * 0.24, -0.74, 0.44, 0.52, 0.22, 16, 0.03);
          bx(t, s * w * 0.24, 0.62, -0.95, 0.4, 0.36, 0.07, 0.03);
        },
        half,
      );
      m.part(
        'chrome',
        (t) => {
          rod(t, v(s * w * 0.24, 0.05, -0.74), v(s * w * 0.24, 0.45, -0.74), 0.03, 6);
          rod(t, v(s * w * 0.24, 0.47, -0.8), v(s * w * 0.24, 0.72, -0.94), 0.02, 5);
          for (let i = 0; i < 5; i++)
            rod(
              t,
              v(s * w * 0.24, 0.07, -0.74),
              v(s * w * 0.24 + cos(i * 1.257) * 0.22, 0.04, -0.74 + sin(i * 1.257) * 0.22),
              0.018,
              4,
            );
        },
        shiny,
      );
      m.place([s * w * 0.24, 0.5, -0.74], s > 0 ? 'desk' : 'work', 'sit', 180);
    }
    m.solid(-w / 2, w / 2, -0.36, 0.36, 1.1);
    m.solid(-w * 0.24 - 0.2, w * 0.24 + 0.2, -0.96, -0.56, 0.6);
  },
});

/** The sandwich. Everybody has seen it. Nobody has seen whose it is. */
export const sandwich = piece({
  id: 'in_launchsite_sandwich',
  name: 'Somebody’s sandwich',
  shelf: 'kitchen',
  zero: 'middle',
  solid: 'none',
  params: { s: size('How big', 1, 0.5, 6, 0.1) },
  build(o, m) {
    const k = o.s;
    m.part(
      'snow',
      (t) =>
        lathe(
          t,
          [
            p(0, 0),
            p(0.13 * k, 0),
            p(0.19 * k, 0.03 * k),
            p(0.18 * k, 0.036 * k),
            p(0.12 * k, 0.012 * k),
            p(0, 0.012 * k),
          ],
          18,
        ),
      shiny,
    );
    m.toy(
      {
        name: 'sandwich',
        kind: 'once',
        secs: 1.6,
        sound: 'squeak',
        says: [
          'Whose is this?',
          'It’s cheese and moon. Mostly cheese.',
          'Not now, we’re LAUNCHING. …Is there pickle in it?',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.09 * k, 0], every: 0.8 }, () => {
          const tri = (g: number): [number, number][] => [
            p(-0.12 * k - g, -0.075 * k - g * 0.5),
            p(0.12 * k + g, -0.075 * k - g * 0.5),
            p(0, 0.13 * k + g),
          ];
          m.part(
            'honey',
            (t) => {
              m0(t, tri(0), 0.02 * k, 0.03 * k);
              m0(t, tri(0), 0.105 * k, 0.034 * k);
            },
            { gloss: 0.1 },
          );
          m.part('lettuce', (t) => m0(t, tri(0.014 * k), 0.05 * k, 0.014 * k), half);
          m.part('poppy', (t) => m0(t, tri(0.002 * k), 0.064 * k, 0.018 * k), half);
          m.part('cheese', (t) => m0(t, tri(0.01 * k), 0.083 * k, 0.02 * k), half);
        }),
    );
  },
});

/** The way in: five, four, three, two, one, on one leg. The last one is the good one. */
export const hops = piece({
  id: 'in_launchsite_hops',
  name: 'Countdown hopscotch',
  shelf: 'fun',
  zero: 'middle',
  solid: 'none',
  params: { n: count('Hops', 5, 3, 9), apart: size('How far apart', 0.82, 0.6, 1.1, 0.02) },
  build(o, m) {
    const cs = ['poppy', 'marigold', 'sunflower', 'leaf', 'pool', 'periwinkle', 'plum', 'flamingo', 'coral'];
    for (let i = 0; i < o.n; i++) {
      const left = o.n - i;
      const x = ((o.n - 1) / 2 - i) * o.apart;
      const z = i % 2 ? 0.16 : -0.16;
      m.toy(
        {
          name: 'hop',
          kind: 'once',
          secs: 0.8,
          sound: i === o.n - 1 ? 'zap' : 'beep',
          tread: true,
          note: i * 2,
          says: i === o.n - 1 ? ['Lift off! …Just you, this time.', 'WHOOSH. Again. Again!'] : [],
        },
        () => {
          m.part('snow', (t) => plate2(t, x, z, 0.37, 0.012), { gloss: 0.4, casts: false });
          m.part(cs[left - 1]!, (t) => plate2(t, x, z, 0.32, 0.018), { gloss: 0.6, casts: false });
          // How many are left, in dots, for those who can't count yet, which is most of mission control.
          m.part(
            'snow',
            (t) => {
              for (let k = 0; k < left; k++) {
                const a = (k / left) * TAU + 1.57;
                const q = left === 1 ? 0 : 0.17;
                plate2(t, x + cos(a) * q, z + sin(a) * q, left === 1 ? 0.12 : 0.055, 0.024);
              }
            },
            { gloss: 0, casts: false },
          );
          m.move({ k: 'flicker', at: [x, 0.03, z], by: 0, rate: 2 }, () =>
            m.part(
              'neonyellow',
              (t) => {
                for (let k = 0; k < 8; k++) {
                  const a = (k / 8) * TAU;
                  plate2(t, x + cos(a) * 0.42, z + sin(a) * 0.42, 0.035, 0.03);
                }
              },
              { glow: 0.7, casts: false },
            ),
          );
        },
      );
    }
  },
});
/** A flat round on the floor. */
function plate2(t: number[], x: number, z: number, r: number, h: number): void {
  drum(t, x, z, 0, h, r, r > 0.2 ? 22 : 10, 0);
}

/** The red button, under a jam jar, with a notice. */
export const jar = piece({
  id: 'in_launchsite_jar',
  name: 'Red button, jam jar',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('two') },
  build(o, m) {
    m.part(
      'snow',
      (t) =>
        lathe(
          t,
          [
            p(0, 0),
            p(0.38, 0),
            p(0.38, 0.06),
            p(0.22, 0.14),
            p(0.2, 0.76),
            p(0.32, 0.84),
            p(0.32, 0.92),
            p(0, 0.92),
          ],
          20,
        ),
      half,
    );
    m.part(
      'ink',
      (t) => {
        for (let i = 0; i < 9; i += 1) {
          const a = (i / 9) * TAU;
          bx(t, cos(a) * 0.327, 0.845, sin(a) * 0.327, 0.05, 0.07, 0.05, 0.005);
        }
      },
      flat,
    );
    m.part('sunflower', (t) => drum(t, 0, 0, 0.92, 0.95, 0.3, 20, 0.01), half);
    m.toy(
      {
        name: 'jam jar',
        kind: 'once',
        secs: 2.6,
        sound: 'alarm',
        says: [
          'DON’T— oh, it’s only the doorbell.',
          'It was strawberry. The jar, not the button.',
          'Three, two, one… and that’s lunch.',
        ],
      },
      () => {
        m.move({ k: 'open', axis: [0, 0, 1], at: [-0.24, 0.97, 0], by: 1.0 }, () => {
          m.part(
            'ice',
            (t) => lathe(t, [p(0.24, 0.96), p(0.245, 1.32), p(0.2, 1.4), p(0.2, 1.44), p(0, 1.44)], 18),
            { clear: true, gloss: 1 },
          );
          m.part('tomato', (t) => drum(t, 0, 0, 1.43, 1.52, 0.215, 18, 0.015), half);
          m.part(
            'snow',
            (t) => {
              drum(t, 0, 0, 1.52, 1.525, 0.14, 12, 0);
            },
            flat,
          );
        });
        m.move({ k: 'bob', way: [0, -0.04, 0], every: 0.65 }, () =>
          m.part(
            'poppy',
            (t) => {
              drum(t, 0, 0, 0.95, 1.08, 0.17, 20, 0.04);
            },
            { gloss: 1, glow: 0.45 },
          ),
        );
        m.lamp([0, 1.2, -0.4], 'poppy', 0.5, 2.4);
      },
    );
    m.at({ at: [0, 0.4, -0.23], lean: -6 }, () => {
      m.part(o.skin, (t) => bx(t, 0, 0, 0, 0.42, 0.26, 0.03, 0.01), half);
      m.part(
        'ink',
        (t) => {
          // A hand, and a line through it.
          bx(t, 0, 0.05, -0.02, 0.1, 0.09, 0.01, 0.003);
          for (let i = 0; i < 4; i++) bx(t, -0.036 + i * 0.024, 0.13, -0.02, 0.017, 0.06, 0.01, 0.003);
        },
        flat,
      );
      m.part('poppy', (t) => rod(t, v(-0.13, 0.04, -0.03), v(0.13, 0.22, -0.03), 0.011, 4), flat);
    });
  },
});

/** The countdown: ten lamps, that go out one by one and then lose their nerve and start again. */
export const countdown = piece({
  id: 'in_launchsite_countdown',
  name: 'Countdown',
  shelf: 'lights',
  zero: 'wall',
  params: { w: size('Width', 3.6, 2, 6, 0.1), skin: skin('metal') },
  build(o, m) {
    const w = o.w;
    m.part(o.skin, (t) => bx(t, 0, -0.22, -0.06, w, 0.44, 0.1, 0.04), half);
    m.toy(
      {
        name: 'countdown',
        kind: 'once',
        secs: 5,
        sound: 'beep',
        says: ['Ten, nine, eight, seven… sorry, where was I?', 'We always stop at one. It’s the suspense.'],
      },
      () => {
        for (let i = 0; i < 10; i++)
          m.move({ k: 'open', way: [0, 0, -0.02 - i * 0.001] }, () =>
            m.move(
              { k: 'flicker', at: [((4.5 - i) * w) / 10.6, 0, -0.13], by: 0.35, rate: 0.6 + i * 0.03 },
              () =>
                m.part(
                  i < 7 ? 'neongreen' : i < 9 ? 'neonyellow' : 'poppy',
                  (t) => plate(t, ((4.5 - i) * w) / 10.6, 0, -0.13, w * 0.036, 0.02, 14),
                  lit,
                ),
            ),
          );
      },
    );
    for (const [c, a, b] of [
      ['leaf', 0, 7],
      ['sunflower', 7, 9],
      ['tomato', 9, 10],
    ] as const)
      m.part(
        c,
        (t) => {
          for (let i = a; i < b; i++) plate(t, ((4.5 - i) * w) / 10.6, 0, -0.1, w * 0.036, 0.03, 14);
        },
        shiny,
      );
  },
});

/** Goldfish, first class. His helmet is full of water; the rest of the suit is empty. */
export const suit = piece({
  id: 'in_launchsite_suit',
  name: 'Space suit, with a goldfish',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('three') },
  build(o, m) {
    m.part('gunmetal', (t) => drum(t, 0, 0, 0, 0.08, 0.42, 20, 0.02), half);
    m.part(
      'snow',
      (t) => {
        egg(t, 0, 0.98, 0, 0.28, 0.32, 0.2, 14, 8);
        for (const s of [-1, 1]) {
          pipe(
            t,
            [v(s * 0.12, 0.78, 0), v(s * 0.15, 0.45, -0.01), v(s * 0.15, 0.2, 0)],
            [0.13, 0.115, 0.115],
            9,
          );
          egg(t, s * 0.15, 0.15, -0.05, 0.13, 0.09, 0.19, 10, 6);
        }
        pipe(t, [v(0.24, 1.14, 0), v(0.4, 0.94, -0.03), v(0.38, 0.72, -0.12)], [0.1, 0.09, 0.08], 8);
        bx(t, 0, 0.82, 0.24, 0.42, 0.5, 0.18, 0.06);
      },
      half,
    );
    m.part(
      o.skin,
      (t) => {
        for (const y of [0.32, 0.5])
          for (const s of [-1, 1]) drum(t, s * 0.15, -0.005, y, y + 0.04, 0.128, 10, 0.01);
        bx(t, 0, 0.92, -0.18, 0.24, 0.17, 0.05, 0.02);
        ball(t, 0.375, 0.68, -0.14, 0.085, 1, 9, 6);
      },
      half,
    );
    m.part('sunflower', (t) => drum(t, 0, 0, 1.24, 1.3, 0.21, 18, 0.02), shiny);
    m.part(
      'ink',
      (t) => {
        for (let i = 0; i < 3; i++) plate(t, -0.065 + i * 0.065, 1.0, -0.21, 0.02, 0.01, 7);
      },
      flat,
    );
    m.toy(
      {
        name: 'space suit',
        kind: 'once',
        secs: 2.4,
        sound: 'bubbles',
        says: [
          'Commander Bubbles. Two missions. Remembers neither.',
          'He’s waving. Or it’s the pump.',
          'One small splash for a fish.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [-0.24, 1.14, 0], by: 0.35, every: 0.8 }, () => {
          m.part(
            'snow',
            (t) =>
              pipe(t, [v(-0.24, 1.14, 0), v(-0.42, 1.2, -0.03), v(-0.46, 1.44, -0.06)], [0.1, 0.09, 0.08], 8),
            half,
          );
          m.part(o.skin, (t) => ball(t, -0.465, 1.5, -0.065, 0.085, 1, 9, 6), half);
        });
        m.move(
          { k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.21 },
          () =>
            m.at({ at: [0, 1.53, -0.1], deg: 90 }, () => {
              m.part(
                'marigold',
                (t) => {
                  egg(t, 0, 0, 0, 0.05, 0.06, 0.09, 10, 6);
                  egg(t, 0, 0.01, 0.12, 0.012, 0.07, 0.05, 7, 4);
                },
                shiny,
              );
              eyes(m, 0.015, -0.06, 0.036, 0.012);
            }),
          false,
        );
      },
    );
    m.part('ice', (t) => ball(t, 0, 1.53, 0, 0.29, 1, 18, 11), { clear: true, gloss: 1 });
    m.part(
      'pool',
      (t) => lathe(t, [p(0.12, 1.285), p(0.24, 1.4), p(0.275, 1.53), p(0.25, 1.64), p(0, 1.64)], 18),
      { clear: true, gloss: 1, casts: false },
    );
  },
});

/** Moon rock. It is a cheese, and nobody has liked to say so. */
export const moonrock = piece({
  id: 'in_launchsite_moonrock',
  name: 'Moon rock',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.part(
      'plum',
      (t) => {
        drum(t, 0, 0, 0, 0.72, 0.34, 20, 0.04);
        drum(t, 0, 0, 0.7, 0.78, 0.4, 20, 0.03);
      },
      half,
    );
    m.toy(
      {
        name: 'moon rock',
        kind: 'once',
        secs: 2,
        sound: 'squeak',
        says: [
          'Four billion years old. Goes well with crackers.',
          'There’s a bite out of it. Science did that.',
          'It’s… ripe. For a rock.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.12, 0], every: 1 }, () => {
          m.part(
            'sunflower',
            (t) => {
              const out = Array.from({ length: 11 }, (_, i) =>
                p(cos(0.35 + i * 0.5) * 0.28, sin(0.35 + i * 0.5) * 0.28),
              );
              m0(t, [p(0.02, 0.02), ...out], 0.8, 0.26);
            },
            half,
          );
          m.part(
            'marigold',
            (t) => {
              for (const [a, y, r] of [
                [-1.9, 0.94, 0.05],
                [-1.35, 0.88, 0.035],
                [-2.5, 0.88, 0.04],
                [-1.0, 0.98, 0.03],
              ] as const)
                ball(t, cos(a) * 0.268, y, sin(a) * 0.268, r, 1, 8, 5);
              for (const [x, z, r] of [
                [-0.1, -0.08, 0.05],
                [0.05, 0.14, 0.04],
                [-0.14, 0.1, 0.03],
              ] as const)
                ball(t, x, 1.05, z, r, 0.4, 8, 4);
            },
            half,
          );
        }),
    );
    m.part(
      'ice',
      (t) => lathe(t, [p(0.36, 0.78), p(0.36, 1.1), p(0.27, 1.32), p(0.1, 1.42), p(0, 1.43)], 20),
      { clear: true, gloss: 1 },
    );
    m.part(
      'gold',
      (t) => {
        ball(t, 0, 1.46, 0, 0.045, 1, 8, 5);
        bx(t, 0, 0.32, -0.33, 0.3, 0.16, 0.04, 0.012);
      },
      shiny,
    );
  },
});
/** A slab with that outline, lying down. */
function m0(t: number[], o: [number, number][], y: number, h: number): void {
  const q: number[] = [];
  board(
    q,
    o.map(([a, b]) => p(a, b)),
    0,
    h,
    0.02,
  );
  for (let i = 0; i < q.length; i += 3) t.push(q[i]!, y + q[i + 2]!, -q[i + 1]!);
}

/** The planets, hung from the ceiling, going round at different speeds and never bumping. */
export const planets = piece({
  id: 'in_launchsite_planets',
  name: 'Hanging planets',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: { r: size('How far out', 1.7, 1, 3, 0.1), drop: size('How far down', 0.9, 0.5, 1.6, 0.05) },
  build(o, m) {
    const y = -o.drop;
    m.toy(
      {
        name: 'planets',
        dusk: true,
        sound: 'musicbox',
        says: [
          'That one’s ours. The one with the thumbprint.',
          'Don’t blow on them. We had weather for a week.',
        ],
      },
      () => {
        m.part('bulb', (t) => ball(t, 0, y, 0, 0.27, 1, 16, 10), lit);
        m.lamp([0, y, 0], 'bulb', 1.2, 6);
      },
    );
    m.part('sunflower', (t) => ball(t, 0, y, 0, 0.26, 1, 16, 10), { glow: 0.4 });
    m.part('gunmetal', (t) => rod(t, v(0, 0, 0), v(0, y, 0), 0.012, 4), half);
    for (const [k, r, c, c2, q] of [
      [0.36, 0.1, 'coral', 'poppy', 0],
      [0.58, 0.14, 'pool', 'leaf', 0.35],
      [0.8, 0.19, 'apricot', 'cream2', 0.7],
      [1, 0.15, 'plum', 'gold', 0.15],
    ] as const)
      m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.05 / k }, () => {
        const [x, z] = [cos(q * TAU) * o.r * k, sin(q * TAU) * o.r * k];
        m.part(
          'gunmetal',
          (t) => {
            rod(t, v(0, y + 0.42, 0), v(x, y + 0.36, z), 0.009, 4);
            rod(t, v(x, y + 0.36, z), v(x, y, z), 0.006, 3);
          },
          half,
        );
        m.part(c, (t) => ball(t, x, y, z, r, 1, 13, 8), half);
        m.part(
          c2,
          (t) => {
            if (c2 === 'gold') hoop(t, x, y, z, r * 1.7, 0.022, 20, 5);
            else if (c2 === 'leaf')
              for (let i = 0; i < 4; i++)
                ball(
                  t,
                  x + cos(i * 1.8) * r * 0.62,
                  y + (i % 2 ? 0.4 : -0.3) * r,
                  z + sin(i * 1.8) * r * 0.62,
                  r * 0.5,
                  0.9,
                  7,
                  5,
                );
            else if (c2 === 'cream2')
              for (const s of [-0.35, 0.15, 0.55])
                hoop(t, x, y + s * r, z, r * Math.sqrt(1 - s * s) * 0.94, r * 0.12, 16, 5);
            else
              for (let i = 0; i < 5; i++)
                ball(
                  t,
                  x + cos(i * 2.4) * r * 0.85,
                  y + ((i % 3) - 1) * r * 0.45,
                  z + sin(i * 2.4) * r * 0.85,
                  r * 0.2,
                  1,
                  6,
                  4,
                );
          },
          half,
        );
      });
  },
});
const room: RoomRecipe = {
  v: 1,
  id: 'launchsite',
  name: 'Toy-rocket launch site',
  w: 11.8,
  d: 7.6,
  h: 4,
  dim: 0.22,
  floor: 'carpet',
  paper: 'half',
  paint: {
    floor: 'periwinkle',
    floor2: 'blue',
    wall: 'ivory',
    wall2: 'blue',
    trim: 'snow',
    one: 'poppy',
    two: 'sunflower',
    three: 'blue',
    wood: 'oak',
    metal: 'gunmetal',
  },
  says: [
    'Ten. Nine. Has anyone seen my sandwich? Eight.',
    'Everybody hold your breath. Not you, Colin, you’ve gone purple.',
    'He’s waving! Wave back! He can’t see us. Wave anyway.',
    'It isn’t rocket science. Well. It is.',
    'If it comes down in the pond, that was the plan.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.8, h: 2.5, c: 'plum' },
    { kind: 'window', wall: 'front', along: 3.6, w: 1.4, h: 1.4, up: 1.2, top: 'round', bars: 'none' },
    { kind: 'window', wall: 'front', along: -3.6, w: 1.4, h: 1.4, up: 1.2, top: 'round', bars: 'none' },
    { kind: 'window', wall: 'left', along: -1.6, w: 1.4, h: 1.4, up: 1.4, top: 'round', bars: 'none' },
    { kind: 'window', wall: 'right', along: 1.4, w: 1.4, h: 1.4, up: 1.4, top: 'round', bars: 'none' },
  ],
  pieces: [
    { p: 'in_launchsite_view', wall: ['back', 0], o: { w: 5.6, h: 2.6 } },
    { p: 'in_launchsite_countdown', wall: ['back', 4.35, 2.7], o: { w: 2.5 } },
    { p: 'in_screen', wall: ['back', -4.35, 2.4], o: { w: 1.9, h: 1.1, of: 'moon' } },
    { p: 'in_launchsite_console', at: [1.35, 0, 1.75], o: { w: 2, of: 'orbit', i: 1 } },
    { p: 'in_launchsite_console', at: [-1.35, 0, 1.75], o: { w: 2, of: 'graph', i: 2 } },
    { p: 'in_launchsite_console', at: [2.5, 0, -0.55], o: { w: 2, of: 'lunch', i: 3 } },
    { p: 'in_launchsite_console', at: [-2.5, 0, -0.55], o: { w: 2, of: 'orbit', i: 4 } },
    { p: 'in_launchsite_jar', at: [0, 0, -0.55] },
    { p: 'in_launchsite_hops', at: [-0.2, 0, -2.45], o: { n: 5, apart: 0.86 } },
    { p: 'in_launchsite_sandwich', at: [2.5, 0.81, -0.75], deg: 20, o: { s: 1.4 } },
    { p: 'in_launchsite_suit', at: [4.75, 0, 1.6], deg: 28 },
    { p: 'in_launchsite_moonrock', at: [-4.75, 0, 1.6], deg: -28 },
    { p: 'in_launchsite_planets', at: [0, 0, -1.0], o: { r: 1.8, drop: 0.65 } },
    { p: 'in_giant', at: [4.85, 0, -2.6], deg: 30, o: { of: 'planes', s: 3, i: 1 } },
    { p: 'in_flag', wall: ['left', 1.4, 3.1], o: { w: 3, kind: 'bunting' } },
    { p: 'in_water_cooler', wall: ['right', -1.0] },
    { p: 'in_pendant', at: [3.4, 0, -2.2], o: { skin: 'sunflower', kind: 'star', drop: 0.8, power: 1.4 } },
    { p: 'in_pendant', at: [-3.6, 0, -2.2], o: { skin: 'sunflower', kind: 'star', drop: 0.8, power: 1.4 } },
  ],
};
export default room;
