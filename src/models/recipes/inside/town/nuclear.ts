import { good } from '../../../kit/shelves/insideGoods';
import { steam } from '../../../kit/shelves/insideHome';
import { count, piece, size, skin } from '../../../../inside/furniture';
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
  v,
} from '../../../../inside/shapes';
import { TAU, around, asleep, bx, chip, cloud, disc, egg, flat, half, lit, plate, rod, shiny } from './_town';

/** The nuclear station: the calmest room in town, a warm blue pool, and one red button, for tea. */

/** The pool: it glows because it is happy. There is a duck, a ladder, and a notice about running. */
export const pool = piece({
  id: 'in_nuclear_pool',
  name: 'The blue pool',
  shelf: 'civic',
  zero: 'middle',
  solid: 'own',
  params: { r: size('Size', 1.6, 1, 2.4, 0.1) },
  build(o, m) {
    const r = o.r;
    m.part(
      'snow',
      (t) =>
        lathe(
          t,
          [
            p(r * 1.16, 0),
            p(r * 1.18, 0.05),
            p(r * 1.18, 0.4),
            p(r * 1.12, 0.48),
            p(r * 1.0, 0.48),
            p(r * 0.97, 0.42),
            p(r * 0.97, 0.2),
          ],
          34,
        ),
      { gloss: 0.7, crease: 35 },
    );
    m.part(
      'verdigris',
      (t) => lathe(t, [p(r * 1.185, 0.16), p(r * 1.192, 0.18), p(r * 1.192, 0.28), p(r * 1.185, 0.3)], 34),
      shiny,
    );
    m.toy(
      {
        name: 'pool',
        on: true,
        sound: 'hum',
        says: [
          'Bath temperature. We’ve checked. Often.',
          'No running, no bombing, no dive-bombing.',
          'It’s that colour because it’s thinking of something nice.',
        ],
      },
      () => {
        m.part('neonblue', (t) => disc(t, 0, 0.36, 0, r * 0.98, 32), { glow: 0.6, casts: false, crease: 0 });
        // The rods, standing about on the bottom like candles on a cake.
        m.part('snow', (t) => around(9, r * 0.5, (x, z) => drum(t, x, z, 0.362, 0.372, 0.1, 12, 0)), {
          glow: 1,
          casts: false,
        });
        m.part(
          'bulb',
          (t) => around(5, r * 0.22, (x, z) => drum(t, x, z, 0.362, 0.372, 0.09, 12, 0), 0.4),
          lit,
        );
        for (let i = 0; i < 6; i++)
          m.move(
            {
              k: 'flicker',
              at: [cos(i * 2.4) * r * 0.55, 0.38, sin(i * 2.4) * r * 0.55],
              by: 0,
              rate: 0.22 + i * 0.02,
              rise: 0.5,
            },
            () =>
              m.part(
                'ice',
                (t) => ball(t, cos(i * 2.4) * r * 0.55, 0.42, sin(i * 2.4) * r * 0.55, 0.06, 1, 8, 5),
                { clear: true, glow: 0.4 },
              ),
          );
        m.lamp([0, 0.3, 0], 'neonblue', 2, 5.5);
      },
    );
    m.part('sky', (t) => disc(t, 0, 0.34, 0, r * 0.98, 32), { gloss: 1, casts: false, crease: 0 });
    m.toy(
      {
        name: 'duck',
        kind: 'once',
        secs: 1.4,
        sound: 'quack',
        says: ['She’s the safety officer. Quack means fine.', 'She did a course.'],
      },
      () =>
        m.move(
          { k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.03 },
          () =>
            m.move(
              { k: 'bob', way: [0, 0.035, 0], every: 1.7 },
              () => m.at({ at: [r * 0.68, 0.36, 0], deg: 180, scale: 2.6 }, () => good(m, 'ducks', 0)),
              false,
            ),
          false,
        ),
    );
    // The steps in, and a ring in case of a big splash.
    m.part(
      'chrome',
      (t) => {
        for (const s of [-1, 1])
          pipe(
            t,
            bend([s * 0.2, 0.0, -r * 1.3], [s * 0.2, 1.9, -r * 1.1], [s * 0.2, 0.2, -r * 0.85], 9),
            0.032,
            7,
          );
        for (const y of [0.16, 0.34]) rod(t, v(-0.2, y, -r * 1.27), v(0.2, y, -r * 1.27), 0.026, 6);
      },
      shiny,
    );
    m.at({ at: [-r * 0.98, 0.52, -r * 0.62], lean: 0 }, () => {
      m.part('poppy', (t) => hoop(t, 0, 0.05, 0, 0.26, 0.075, 20, 8), half);
      m.part(
        'snow',
        (t) => {
          for (let i = 0; i < 4; i++) {
            const a = (i / 4) * TAU + 0.4;
            pipe(
              t,
              [
                v(cos(a - 0.2) * 0.26, 0.05, sin(a - 0.2) * 0.26),
                v(cos(a) * 0.265, 0.05, sin(a) * 0.265),
                v(cos(a + 0.2) * 0.26, 0.05, sin(a + 0.2) * 0.26),
              ],
              0.081,
              8,
            );
          }
        },
        half,
      );
    });
    m.solidRound(0, 0, r * 1.18, 0.48);
    m.place([r * 0.75, 0, -r * 1.25], 'watch', 'stand', 150);
  },
});

/** The one red button. It has a teapot on it. */
export const button = piece({
  id: 'in_nuclear_button',
  name: 'The one red button (tea)',
  shelf: 'civic',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Width', 3.4, 2.4, 5, 0.1), skin: skin('one') },
  build(o, m) {
    const w = o.w;
    m.part(
      'snow',
      (t) => {
        bx(t, 0, 0, 0.1, w, 0.72, 0.7, 0.05);
        board(t, [p(-w / 2, 0.68), p(w / 2, 0.68), p(w / 2, 1.0), p(-w / 2, 1.0)], 0.26, 0.2, 0.03);
      },
      { gloss: 0.7 },
    );
    m.part(
      o.skin,
      (t) => {
        bx(t, 0, 0, 0.1, w + 0.06, 0.1, 0.76, 0.03);
        bx(t, 0, 0.7, 0.02, w + 0.08, 0.06, 0.62, 0.025);
      },
      half,
    );
    // Dials that all say the same thing: a smile.
    m.part('ink', (t) => bx(t, 0, 0.78, 0.25, w - 0.16, 0.19, 0.03, 0.012), { gloss: 0.8 });
    const n = Math.floor((w - 0.4) / 0.5);
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 0.5;
      m.part(
        ['neongreen', 'neonyellow', 'neonblue'][i % 3]!,
        (t) => {
          for (const s of [-1, 1]) plate(t, x + s * 0.035, 0.905, 0.232, 0.013, 0.006, 6);
          pipe(t, bend([x - 0.06, 0.865, 0.228], [x, 0.825, 0.228], [x + 0.06, 0.865, 0.228], 5), 0.009, 4);
        },
        lit,
      );
    }
    // Its button.
    m.part('sunflower', (t) => drum(t, 0, -0.04, 0.76, 0.8, 0.34, 24, 0.012), half);
    m.part(
      'ink',
      (t) => {
        for (let i = 0; i < 10; i++) {
          const [a, b] = [(i / 10) * TAU, ((i + 0.5) / 10) * TAU];
          facing(
            t,
            [
              v(cos(a) * 0.27, 0.803, -0.04 + sin(a) * 0.27),
              v(cos(b) * 0.27, 0.803, -0.04 + sin(b) * 0.27),
              v(cos(b + 0.1) * 0.33, 0.803, -0.04 + sin(b + 0.1) * 0.33),
              v(cos(a + 0.1) * 0.33, 0.803, -0.04 + sin(a + 0.1) * 0.33),
            ],
            [0, 1, 0],
          );
        }
      },
      flat,
    );
    m.toy(
      {
        name: 'red button',
        kind: 'once',
        secs: 5,
        sound: 'whee',
        says: [
          'TEA! Stand by for tea. This is not a drill.',
          'Milk in second. This isn’t the oil well.',
          'We run a town on what’s left over.',
        ],
      },
      () => {
        m.move({ k: 'open', way: [0, -0.05, 0] }, () =>
          m.part(
            'poppy',
            (t) => {
              drum(t, 0, -0.04, 0.8, 0.91, 0.2, 22, 0.035);
            },
            { gloss: 1, glow: 0.35 },
          ),
        );
        // A hatch opens in the ceiling of the desk, and up it comes.
        m.move({ k: 'flicker', at: [w * 0.31, 0.78, 0], by: 0, rate: 0.1 }, () => {
          m.at({ at: [w * 0.31, 0.77, 0], scale: 3.1 }, () => good(m, 'teapots', 0));
          for (const [x, z, i] of [
            [-0.34, -0.12, 0],
            [-0.52, 0.08, 1],
          ] as const)
            m.at({ at: [w * 0.31 + x, 0.77, z], scale: 1.7 }, () => good(m, 'cups', i));
        });
        steam(m, w * 0.31, 1.5, 0, 3, 'snow', 1.6);
        for (const s of [-1, 1])
          m.move({ k: 'spin', axis: [0, 1, 0], at: [s * (w / 2 - 0.15), 0, 0.3], rate: 1 }, () => {
            m.part(
              'neonyellow',
              (t) =>
                board(
                  t,
                  [
                    p(s * (w / 2 - 0.15), 1.12),
                    p(s * (w / 2 - 0.15) + 0.42, 1.32),
                    p(s * (w / 2 - 0.15) + 0.42, 0.98),
                  ],
                  0.29,
                  0.02,
                ),
              { glow: 0.8, clear: true, casts: false },
            );
          });
        m.lamp([0, 1.6, -0.5], 'poppy', 0.8, 4);
      },
    );
    m.part(
      'poppy',
      (t) => {
        for (const s of [-1, 1])
          lathe(t, [p(0.09, 1.0), p(0.085, 1.12), p(0, 1.17)], 12, s * (w / 2 - 0.15), 0.3);
      },
      { gloss: 1, glow: 0.2 },
    );
    // The notice: a cup, so that nobody can mistake it.
    m.part('snow', (t) => bx(t, 0, 1.12, 0.36, 0.72, 0.52, 0.05, 0.02), half);
    m.part(
      o.skin,
      (t) => {
        board(t, [p(-0.14, 1.24), p(0.1, 1.24), p(0.15, 1.42), p(-0.19, 1.42)], 0.315, 0.02);
        pipe(t, bend([-0.17, 1.39, 0.31], [-0.32, 1.36, 0.31], [-0.15, 1.27, 0.31], 6), 0.017, 5);
        for (const x of [-0.08, 0.04])
          pipe(
            t,
            [v(x, 1.46, 0.31), v(x + 0.03, 1.5, 0.31), v(x, 1.54, 0.31), v(x + 0.03, 1.58, 0.31)],
            0.012,
            4,
          );
      },
      flat,
    );
    m.part('gunmetal', (t) => rod(t, v(0, 0.95, 0.38), v(0, 1.2, 0.38), 0.03, 6), half);
    m.solid(-w / 2, w / 2, -0.3, 0.45, 1);
    m.place([w * 0.18, 0, 0.95], 'desk', 'work');
    m.place([-w * 0.3, 0, 0.95], 'work', 'work');
  },
});

/** The cloud's office. It is a cloud's job to sit on the tower; it does the paperwork here, and has a lie-down on it. */
export const office = piece({
  id: 'in_nuclear_office',
  name: 'The cloud’s office',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Width', 2.3, 1.8, 3, 0.1), skin: skin('sky') },
  build(o, m) {
    const w = o.w;
    // Three padded screens the colour of a good day, and a peg for its umbrella.
    m.part('snow', (t) => bx(t, 0, 0, 0, w, 0.06, 1.8, 0.025), half);
    m.part(
      'pool',
      (t) => {
        bx(t, 0, 0.05, 0.85, w, 1.75, 0.1, 0.045);
        for (const s of [-1, 1]) bx(t, s * (w / 2 - 0.05), 0.05, 0.36, 0.1, 1.3, 0.96, 0.045);
      },
      { gloss: 0 },
    );
    m.part(
      'snow',
      (t) => {
        // (Somebody has drawn its mother on the wall.)
        for (const [x, y, r] of [
          [-0.5, 1.42, 0.12],
          [-0.34, 1.48, 0.15],
          [-0.17, 1.42, 0.12],
        ] as const)
          plate(t, x, y, 0.8, r, 0.02, 12);
        bx(t, 0, 1.78, 0.85, w + 0.04, 0.05, 0.13, 0.02);
      },
      { gloss: 0, casts: false },
    );
    m.part(
      'ink',
      (t) => {
        for (const x of [-0.4, -0.28]) plate(t, x, 1.47, 0.778, 0.014, 0.005, 6);
        pipe(t, bend([-0.42, 1.41, 0.775], [-0.34, 1.36, 0.775], [-0.26, 1.41, 0.775], 5), 0.008, 4);
      },
      flat,
    );
    m.part(o.skin, (t) => disc(t, 0, 0.068, -0.05, w * 0.42, 20, 0.75), {
      gloss: 0,
      crease: 0,
      casts: false,
    });
    // The desk, with a little drawn-back chair of fluff.
    m.part(
      'larch',
      (t) => {
        bx(t, 0, 0.7, -0.28, w * 0.64, 0.06, 0.62, 0.025);
        for (const s of [-1, 1]) bx(t, s * w * 0.27, 0.06, -0.28, 0.08, 0.66, 0.5, 0.02);
      },
      half,
    );
    m.toy(
      {
        name: 'the cloud',
        kind: 'once',
        secs: 3,
        sound: 'whee',
        says: [
          'Shh. It’s in a meeting. With a pillow.',
          'Forecast: light snoring, clearing later.',
          'It does mornings on the left tower and afternoons on the right.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.08, 0], every: 3 }, () => {
          m.at({ at: [0.02, 1.26, 0.02], scale: 1.4 }, () => {
            cloud(m, 0.36);
            asleep(m, 0.02, -0.4, 0.11, 0.045);
            m.part(
              'blush',
              (t) => {
                for (const s of [-1, 1]) egg(t, s * 0.21, -0.06, -0.36, 0.05, 0.035, 0.02, 8, 4);
              },
              flat,
            );
            // A tie, for the look of it.
            m.part(
              'tomato',
              (t) =>
                board(
                  t,
                  [
                    p(-0.045, -0.13),
                    p(0.045, -0.13),
                    p(0.03, -0.18),
                    p(0.07, -0.38),
                    p(0, -0.45),
                    p(-0.07, -0.38),
                    p(-0.03, -0.18),
                  ],
                  -0.42,
                  0.025,
                  0.008,
                ),
              half,
            );
          });
        });
        for (let i = 0; i < 5; i++)
          m.move(
            { k: 'flicker', at: [(i - 2) * 0.17, 0.76, -0.62], by: 0.1, rate: 0.9 + i * 0.1, rise: -0.6 },
            () =>
              m.part(
                'pool',
                (t) => ball(t, (i - 2) * 0.17, 0.62, -0.6 + (i % 2) * 0.12, 0.028, 1.6, 6, 4),
                shiny,
              ),
          );
      },
    );
    m.at({ at: [w * 0.22, 0.76, -0.36], scale: 1.5 }, () => good(m, 'cups', 1));
    m.part(
      'paper',
      (t) => {
        for (let i = 0; i < 5; i++)
          bx(t, -w * 0.21, 0.76 + i * 0.014, -0.32, 0.26 - (i % 2) * 0.02, 0.012, 0.2, 0.003);
      },
      flat,
    );
    m.part('sunflower', (t) => bx(t, -0.02, 0.76, -0.55, 0.34, 0.08, 0.07, 0.015), half);
    m.part(
      'ink',
      (t) => {
        for (let i = 0; i < 5; i++) chip(t, -0.13 + i * 0.056, 0.785, -0.588, 0.035, 0.03);
      },
      flat,
    );
    m.solid(-w / 2, w / 2, -0.6, 0.9, 1.6);
  },
});

/** Knitting. It goes on for as long as nothing happens. Nothing has happened for forty years. */
export const knitting = piece({
  id: 'in_nuclear_knitting',
  name: 'The longest scarf',
  shelf: 'fun',
  zero: 'middle',
  params: { l: size('Length', 3.4, 1.5, 7, 0.1), n: count('Colours', 3, 2, 3) },
  build(o, m) {
    m.part(
      'larch',
      (t) => {
        for (const s of [-1, 1]) {
          pipe(t, bend([s * 0.34, 0.05, -0.45], [s * 0.34, -0.02, 0], [s * 0.34, 0.07, 0.48], 7), 0.035, 6);
          rod(t, v(s * 0.3, 0.04, -0.28), v(s * 0.3, 0.68, -0.26), 0.028, 6);
          rod(t, v(s * 0.3, 0.04, 0.24), v(s * 0.3, 1.2, 0.34), 0.028, 6);
          rod(t, v(s * 0.31, 0.66, -0.32), v(s * 0.31, 0.66, 0.3), 0.032, 6);
        }
        bx(t, 0, 0.4, 0, 0.64, 0.05, 0.6, 0.02);
        for (let i = 0; i < 4; i++) bx(t, (i - 1.5) * 0.15, 0.5, 0.3, 0.06, 0.66, 0.03, 0.012);
        bx(t, 0, 1.12, 0.33, 0.66, 0.12, 0.05, 0.025);
      },
      half,
    );
    const cs = ['coral', 'sunflower', 'lagoon'];
    m.part('lagoon', (t) => bx(t, 0, 0.44, 0, 0.54, 0.09, 0.5, 0.04), { gloss: 0 });
    m.toy(
      {
        name: 'knitting',
        kind: 'once',
        secs: 2.4,
        sound: 'tap',
        says: [
          'Forty years without an incident. Forty years of scarf.',
          'It’s for the tower. It gets a cold neck.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.8, -0.2], by: 0.12, every: 0.3 }, () =>
          m.part(
            'chrome',
            (t) => {
              for (const s of [-1, 1]) {
                rod(t, v(s * 0.02, 0.7, -0.2), v(s * 0.26, 0.92, -0.24), 0.013, 5);
                ball(t, s * 0.27, 0.93, -0.24, 0.025, 1, 6, 4);
              }
            },
            shiny,
          ),
        );
        for (let k = 0; k < o.n; k++)
          m.part(
            cs[k]!,
            (t) => {
              // Off the lap, down to the floor, and away.
              const at = (u: number): [number, number, number] => {
                const d = u * o.l;
                if (d < 0.3) return [0, 0.6 - d * 0.1, -0.1 - d];
                if (d < 0.85) return [0, 0.57 - (d - 0.3) * 1.0, -0.4 - (d - 0.3) * 0.15];
                const q = d - 0.85;
                return [sin(q * 1.6) * 0.35, 0.025, -0.48 - q * 0.8];
              };
              const n = Math.round(o.l * 7);
              for (let i = k; i < n; i += o.n) {
                const [a, b] = [at(i / n), at((i + 1) / n)];
                facing(
                  t,
                  [
                    v(a[0] - 0.16, a[1], a[2]),
                    v(a[0] + 0.16, a[1], a[2]),
                    v(b[0] + 0.16, b[1], b[2]),
                    v(b[0] - 0.16, b[1], b[2]),
                  ],
                  [0, 1, -0.6],
                );
              }
            },
            { gloss: 0, casts: false },
          );
      },
    );
    m.at({ at: [0.58, 0, -0.15], scale: 2.2 }, () => good(m, 'wool', 0));
    m.at({ at: [0.55, 0, 0.2], scale: 2 }, () => good(m, 'wool', 1));
    m.place([0, 0.52, 0], 'rest', 'sit');
    m.solid(-0.36, 0.36, -0.4, 0.45, 0.8);
  },
});

/** Bunting round the inside of the tower: white ribs that lean in, with little flags between. */
export const ribs = piece({
  id: 'in_nuclear_ribs',
  name: 'Ribs of the tower',
  shelf: 'walls',
  zero: 'wall',
  solid: 'none',
  params: { w: size('Width', 4, 2, 12, 0.1), h: size('Height', 3.4, 2, 5, 0.1), n: count('Ribs', 4, 2, 9) },
  build(o, m) {
    const at = (i: number): number => -o.w / 2 + (i * o.w) / (o.n - 1);
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < o.n; i++)
          pipe(
            t,
            [
              v(at(i), -o.h / 2, -0.05),
              v(at(i), o.h * 0.1, -0.1),
              v(at(i), o.h * 0.36, -0.24),
              v(at(i), o.h / 2, -0.5),
            ],
            [0.09, 0.075, 0.065, 0.055],
            6,
          );
      },
      half,
    );
    for (const [k, c] of ['one', 'two', 'three'].entries())
      m.part(
        c,
        (t) => {
          for (let i = 0; i < o.n - 1; i++)
            for (let j = 0; j < 5; j++)
              if ((i * 5 + j) % 3 === k) {
                const u = (j + 0.5) / 5;
                const x = at(i) + u * (at(i + 1) - at(i));
                const y = o.h * 0.3 - sin(u * Math.PI) * 0.26;
                board(t, [p(x - 0.1, y), p(x + 0.1, y), p(x, y - 0.24)], -0.2, 0.012);
              }
        },
        { gloss: 0, casts: false },
      );
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < o.n - 1; i++)
          pipe(
            t,
            Array.from({ length: 7 }, (_, j) =>
              v(at(i) + (j / 6) * (at(i + 1) - at(i)), o.h * 0.3 - sin((j / 6) * Math.PI) * 0.26, -0.2),
            ),
            0.01,
            4,
          );
      },
      flat,
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'nuclear',
  name: 'Cloud-topped cooling towers',
  w: 11.4,
  d: 7.6,
  h: 3.9,
  shape: 'eight',
  floor: 'tiles',
  paper: 'half',
  paint: {
    floor: 'snow',
    floor2: 'sky',
    wall: 'mint',
    wall2: 'teal',
    trim: 'snow',
    one: 'teal',
    two: 'sunflower',
    three: 'coral',
    metal: 'steel',
    wood: 'larch',
  },
  says: [
    'Everything’s fine. It’s been fine since 1984.',
    'Slippers on past the line, please.',
    'We’ve got a button. It’s for tea. That’s the only button.',
    'Hmmmm. That’s not me, that’s the pool.',
    'The cloud will see you now. No, wait. It’s dropped off.',
  ],
  openings: [
    { kind: 'door', wall: 0, along: 0, w: 1.7, h: 2.4, c: 'teal' },
    { kind: 'window', wall: 2, along: 0, w: 2, h: 1.7, up: 1.3, bars: 'none', top: 'round' },
    { kind: 'window', wall: 6, along: 0, w: 2, h: 1.7, up: 1.3, bars: 'none', top: 'round' },
  ],
  pieces: [
    { p: 'in_nuclear_pool', at: [0.3, 0, 0.1], o: { r: 1.45 } },
    { p: 'in_nuclear_button', at: [0, 0, 2.35], o: { w: 3.4 } },
    { p: 'in_nuclear_office', at: [3.75, 0, 1.0], deg: 32, o: { w: 2.3 } },
    { p: 'in_nuclear_knitting', at: [-3.6, 0, 0.2], deg: -38, o: { l: 3.2 } },
    { p: 'in_nuclear_ribs', wall: [4, 0, 2.1], o: { w: 4.2, h: 3.5, n: 4 } },
    { p: 'in_plant', at: [-3.3, 0, 2.3], o: { h: 1.6, kind: 4 } },
    { p: 'in_plant', at: [2.9, 0, -2.4], o: { h: 1.1, kind: 2 } },
    { p: 'in_fairy_lights', wall: [3, 0, 2.9], o: { w: 2.6, skin: 'warm' } },
    { p: 'in_floor_lamp', at: [-4.5, 0, -0.6], o: { skin: 'sunflower', kind: 'arc' } },
    {
      p: 'in_rug',
      at: [-3.5, 0, -0.1],
      o: { w: 2.6, d: 2.6, round: true, kind: 'rings', a: 'verdigris', b: 'snow' },
    },
    {
      p: 'in_table',
      at: [-1.7, 0, -2.45],
      o: { w: 0.95, round: true, laid: 'tea', places: 2, skin: 'verdigris' },
    },
    { p: 'in_cat', at: [1.4, 0, -2.5], deg: 30, o: { pose: 'sitting', skin: 'ginger' } },
    { p: 'in_pendant', at: [0.9, 0, -2.2], o: { skin: 'teal', kind: 'paper', drop: 0.7, power: 1.3 } },
  ],
};
export default room;
