import { pick, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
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
  type P2,
  type V3,
} from '../../../../inside/shapes';
import {
  TAU,
  arc,
  around,
  bowTie,
  bx,
  egg,
  flat,
  forward,
  lit,
  matt,
  ring,
  rod,
  satin,
  shell,
  shiny,
} from './_tall';

/** The ballroom at the top of the needle. The band wore what they stood up in. */

/** A penguin a metre tall, facing −z: `up` lifts its flippers to play. */
function pen(m: RoomMaker, o: { tie?: string; flippers?: 'down' | 'front'; asleep?: boolean } = {}): void {
  m.part(
    'ink',
    (t) => {
      lathe(t, [p(0, 0.05), p(0.2, 0.05), p(0.27, 0.22), p(0.25, 0.46), p(0.17, 0.66), p(0, 0.72)], 13);
      ball(t, 0, 0.8, -0.01, 0.185, 0.95, 13, 7);
      for (const s of [-1, 1])
        if (o.flippers === 'front')
          pipe(
            t,
            [v(s * 0.2, 0.58, -0.02), v(s * 0.29, 0.5, -0.18), v(s * 0.17, 0.5, -0.36)],
            [0.055, 0.065, 0.045],
            7,
          );
        else
          pipe(
            t,
            [v(s * 0.19, 0.6, 0), v(s * 0.3, 0.42, 0), v(s * 0.36, 0.22, -0.02)],
            [0.05, 0.065, 0.03],
            7,
          );
    },
    { gloss: 0.6 },
  );
  m.part(
    'snow',
    (t) => {
      egg(t, 0, 0.34, -0.075, 0.195, 0.27, 0.19, 12, 7);
      for (const s of [-1, 1]) egg(t, s * 0.08, 0.8, -0.075, 0.095, 0.105, 0.115, 9, 6);
    },
    satin,
  );
  m.part(
    'marigold',
    (t) => {
      lathe2(t);
      for (const s of [-1, 1]) egg(t, s * 0.12, 0.035, -0.1, 0.1, 0.035, 0.15, 8, 4);
    },
    satin,
  );
  m.part(
    'ink',
    (t) => {
      for (const s of [-1, 1])
        if (o.asleep) bx(t, s * 0.075, 0.82, -0.193, 0.06, 0.013, 0.012, 0.004);
        else ball(t, s * 0.075, 0.83, -0.178, 0.024, 1.2, 7, 4);
    },
    shiny,
  );
  if (o.tie) bowTie(m, o.tie, 0.63, -0.235);
}
/** Its beak. */
function lathe2(t: number[]): void {
  pipe(t, [v(0, 0.77, -0.17), v(0, 0.755, -0.3)], [0.045, 0.006], 7);
}

/** The gold fan behind the band, and the step they stand on. */
export const fan = piece({
  id: 'in_c223_fan',
  name: 'Golden fan stage',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { r: size('How big', 2.9, 1.6, 3.6, 0.1), skin: skin('navy') },
  build(o, m) {
    const r = o.r;
    // A half-round step, in three tiers of black gloss and gold.
    for (const [i, q] of [1, 0.93].entries()) {
      m.part(
        i ? 'ink' : 'gold',
        (t) => {
          const n = 20;
          const at = (j: number, y: number): V3 => [
            cos((j / n) * Math.PI) * r * q,
            y,
            -sin((j / n) * Math.PI) * 1.9 * q,
          ];
          const y1 = 0.14 + i * 0.1;
          for (let j = 0; j < n; j++) {
            const a = ((j + 0.5) / n) * Math.PI;
            facing(
              t,
              [at(j, y1 - 0.14), at(j + 1, y1 - 0.14), at(j + 1, y1), at(j, y1)],
              [cos(a), 0, -sin(a)],
            );
            facing(t, [v(0, y1, 0), at(j, y1), at(j + 1, y1)], [0, 1, 0]);
          }
        },
        { gloss: 1, crease: 30 },
      );
    }
    // The fan: scales in rows, each with its rim of gold, over the wall.
    m.part(o.skin, (t) => arc(t, 0, 0.24, -0.08, 0, r * 0.98, 0, Math.PI, 0.08, 26), satin);
    const [n, k] = [13, 3];
    for (let i = 0; i < k; i++) {
      const c = ['periwinkle', 'lagoon', 'plum'][i]!;
      const [r0, r1] = [r * (0.3 + i * 0.22), r * (0.52 + i * 0.22)];
      m.part(
        c,
        (t) => {
          for (let j = 0; j < n; j++) {
            const [a, b] = [((j + 0.12) / n) * Math.PI, ((j + 0.88) / n) * Math.PI];
            const mid = (a + b) / 2;
            const q = (rr: number, aa: number): P2 => [cos(aa) * rr, 0.24 + sin(aa) * rr];
            board(
              t,
              [
                q(r0, mid),
                q(r1 * 0.93, a),
                q(r1, mid - (mid - a) * 0.5),
                q(r1 * 1.03, mid),
                q(r1, mid + (mid - a) * 0.5),
                q(r1 * 0.93, b),
              ],
              -0.11 - i * 0.012,
              0.03,
            );
          }
        },
        satin,
      );
    }
    m.part(
      'gold',
      (t) => {
        for (let j = 0; j <= n; j++) {
          const a = (j / n) * Math.PI;
          rod(
            t,
            v(cos(a) * r * 0.24, 0.24 + sin(a) * r * 0.24, -0.12),
            v(cos(a) * r, 0.24 + sin(a) * r, -0.1),
            0.026,
            5,
          );
        }
        arc(t, 0, 0.24, -0.15, r, r + 0.09, 0, Math.PI, 0.15, 26);
        arc(t, 0, 0.24, -0.18, 0, r * 0.26, 0, Math.PI, 0.18, 14);
      },
      shiny,
    );
    m.toy(
      { name: 'footlights', sound: 'click', dusk: true, says: ['Houselights down. Fish down. And…'] },
      () => {
        m.part(
          'bulb',
          (t) => {
            for (let j = 1; j < 12; j++)
              ball(
                t,
                cos((j / 12) * Math.PI) * r * 0.965,
                0.17,
                -sin((j / 12) * Math.PI) * 1.9 * 0.965,
                0.05,
                1,
                7,
                4,
              );
          },
          lit,
        );
        m.lamp([-r * 0.5, 0.5, -1.5], 'bulb', 1.1, 3.6);
        m.lamp([r * 0.5, 0.5, -1.5], 'bulb', 1.1, 3.6);
      },
    );
    m.solid(-r, r, -0.12, 0, 2);
    // (What stands on it is told apart by what it is; the step itself can be walked on.)
    m.step(-r * 0.86, r * 0.86, -1.15, -0.1, 0.24);
  },
});

/** One of the band. */
export const player = piece({
  id: 'in_c223_player',
  name: 'Penguin in the band',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {
    of: pick('Playing', ['trumpet', 'bass', 'drums'], 'trumpet'),
    s: size('Size', 1.25, 0.8, 1.6, 0.05),
  },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      if (o.of === 'trumpet')
        m.toy(
          {
            name: 'trumpet',
            sound: 'brass',
            says: [
              'Bwap ba-dap baaaa!',
              'He learned it to get the attention of a ship.',
              'That’s a top C. As in “sea”.',
            ],
          },
          () =>
            m.move(
              { k: 'swing', axis: [1, 0, 0], at: [0, 0.1, 0], by: 0.17, every: 0.8, phase: 0.75 },
              () => {
                pen(m, { flippers: 'front' });
                m.part(
                  'gold',
                  (t) => {
                    forward(t, 0, 0.73, -0.24, (q) =>
                      lathe(
                        q,
                        [
                          p(0.03, 0),
                          p(0.016, 0.03),
                          p(0.018, 0.36),
                          p(0.035, 0.46),
                          p(0.075, 0.54),
                          p(0.13, 0.58),
                          p(0.115, 0.575),
                        ],
                        12,
                      ),
                    );
                    pipe(
                      t,
                      [
                        v(0, 0.72, -0.34),
                        v(0, 0.6, -0.34),
                        v(0, 0.58, -0.38),
                        v(0, 0.58, -0.56),
                        v(0, 0.6, -0.6),
                        v(0, 0.72, -0.6),
                      ],
                      0.016,
                      5,
                    );
                    for (const z of [-0.42, -0.47, -0.52]) rod(t, v(0, 0.62, z), v(0, 0.79, z), 0.018, 6);
                  },
                  shiny,
                );
                m.part('ink', (t) => forward(t, 0, 0.73, -0.24, (q) => plate2(q, 0.565, 0.1)), matt);
                note(m, 0.18, 1.05, -0.6, 0);
              },
            ),
        );
      else if (o.of === 'bass')
        m.toy(
          {
            name: 'double bass',
            sound: 'thump',
            says: [
              'Dum. Dum. Dum. Dum.',
              'It’s taller than her. She’s never mentioned it.',
              'She can’t reach the high notes. Or the medium ones.',
            ],
          },
          () =>
            m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.07, every: 1.6 }, () => {
              m.at({ at: [0.28, 0, 0.1] }, () => pen(m, { flippers: 'front' }));
              m.at({ at: [-0.02, 0, -0.3], tip: 7 }, () => {
                const line: P2[] = [];
                for (const s of [1, -1]) {
                  const half: P2[] = [
                    [0.1, 0.1],
                    [0.3, 0.16],
                    [0.36, 0.36],
                    [0.24, 0.6],
                    [0.23, 0.7],
                    [0.29, 0.88],
                    [0.2, 1.04],
                    [0.05, 1.1],
                  ];
                  (s > 0 ? half : [...half].reverse()).forEach(([x, y]) => line.push([s * x, y]));
                }
                m.part('rust', (t) => board(t, line, -0.13, 0.2, 0.025), { gloss: 0.9 });
                m.part(
                  'ink',
                  (t) => {
                    bx(t, 0, 0.72, -0.165, 0.07, 1.02, 0.03, 0.008);
                    rod(t, v(0, 0, -0.04), v(0, 0.12, -0.04), 0.015, 5);
                    for (const s of [-1, 1])
                      pipe(
                        t,
                        [
                          v(s * 0.13, 0.68, -0.14),
                          v(s * 0.1, 0.6, -0.14),
                          v(s * 0.14, 0.48, -0.14),
                          v(s * 0.11, 0.4, -0.14),
                        ],
                        0.011,
                        4,
                      );
                    bx(t, 0, 0.42, -0.17, 0.16, 0.05, 0.04, 0.01);
                  },
                  satin,
                );
                m.part(
                  'rust-',
                  (t) => {
                    bx(t, 0, 1.08, -0.08, 0.075, 0.6, 0.06, 0.015);
                    pipe(
                      t,
                      [v(0, 1.68, -0.06), v(0, 1.8, -0.06), v(0, 1.8, -0.14), v(0, 1.74, -0.13)],
                      [0.045, 0.045, 0.04, 0.03],
                      7,
                    );
                  },
                  satin,
                );
                m.part(
                  'gold',
                  (t) => {
                    for (const x of [-0.022, 0, 0.022])
                      rod(t, v(x, 0.3, -0.19), v(x * 0.8, 1.68, -0.125), 0.005, 3);
                    for (const s of [-1, 1]) rod(t, v(0, 1.62, -0.07), v(s * 0.13, 1.64, -0.07), 0.014, 5);
                  },
                  shiny,
                );
              });
              note(m, -0.3, 1.3, -0.4, 1);
            }),
        );
      else
        m.toy(
          {
            name: 'drums',
            sound: 'drum',
            says: [
              'Ba-dum tssh.',
              'He only knows one joke. It’s this.',
              'He keeps very good time. He keeps it in a tin.',
            ],
          },
          () => {
            m.at({ at: [0, 0.16, 0.18] }, () =>
              m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.1, every: 0.5 }, () =>
                pen(m, { flippers: 'front' }),
              ),
            );
            m.part(
              'tomato',
              (t) => {
                forward(t, 0, 0.36, -0.22, (q) => lathe(q, [p(0.33, 0), p(0.33, 0.34)], 18));
                drum(t, 0.42, -0.26, 0.42, 0.6, 0.17, 14, 0.01);
              },
              shiny,
            );
            m.part(
              'snow',
              (t) => {
                forward(t, 0, 0.36, -0.22, (q) => plate2(q, 0.35, 0.31));
                drum(t, 0.42, -0.26, 0.6, 0.615, 0.16, 14, 0.004);
              },
              satin,
            );
            m.part(
              'gold',
              (t) => {
                for (const z of [0, 0.33])
                  forward(t, 0, 0.36, -0.22, (q) =>
                    lathe(q, [p(0.335, z), p(0.355, z + 0.01), p(0.335, z + 0.03)], 18),
                  );
                rod(t, v(-0.46, 0, -0.2), v(-0.46, 0.98, -0.2), 0.014, 5);
                for (let i = 0; i < 3; i++)
                  rod(
                    t,
                    v(0.42, 0.42, -0.26),
                    v(0.42 + cos(i * 2.1) * 0.14, 0, -0.26 + sin(i * 2.1) * 0.14),
                    0.012,
                    4,
                  );
              },
              shiny,
            );
            // A fish on the front of the bass drum. It is the name of the band.
            m.part(
              'lagoon',
              (t) => {
                const z = -0.59;
                board(
                  t,
                  Array.from({ length: 14 }, (_, i) =>
                    p(cos((i / 14) * TAU) * 0.15 + 0.03, 0.36 + sin((i / 14) * TAU) * 0.085),
                  ),
                  z,
                  0.012,
                );
                board(t, [p(-0.1, 0.36), p(-0.22, 0.45), p(-0.22, 0.27)], z, 0.012);
              },
              flat,
            );
            m.move({ k: 'swing', axis: [1, 0, 0.6], at: [-0.46, 0.98, -0.2], by: 0.16, every: 0.4 }, () =>
              m.part(
                'gold',
                (t) => lathe(t, [p(0, 1.0), p(0.23, 0.975), p(0.235, 0.985), p(0, 1.02)], 16, -0.46, -0.2),
                shiny,
              ),
            );
            for (const s of [-1, 1])
              m.move(
                {
                  k: 'swing',
                  axis: [1, 0, 0],
                  at: [s * 0.17, 0.66, -0.18],
                  by: 0.3,
                  every: 0.4,
                  phase: s > 0 ? 0.5 : 0,
                },
                () =>
                  m.part(
                    'birch',
                    (t) => rod(t, v(s * 0.17, 0.66, -0.18), v(s * 0.3, 0.76, -0.42), 0.012, 5),
                    matt,
                  ),
              );
          },
        );
    });
  },
});
const plate2 = (t: number[], y: number, r: number): void => drum(t, 0, 0, y - 0.01, y, r, 16, 0.002);
/** A note that floats up while the music plays. */
function note(m: RoomMaker, x: number, y: number, z: number, i: number): void {
  for (const [k, c] of ['sunflower', 'neonpink'].entries())
    m.move(
      { k: 'flicker', at: [x + k * 0.22, y, z], by: 0.1, rate: 0.6 + k * 0.17 + i * 0.05, rise: 0.75 },
      () =>
        m.part(
          c,
          (t) => {
            const q = x + k * 0.22;
            egg(t, q, y, z, 0.075, 0.055, 0.03, 9, 5);
            rod(t, v(q + 0.065, y, z), v(q + 0.065, y + 0.24, z), 0.014, 4);
            rod(t, v(q + 0.065, y + 0.24, z), v(q + 0.17, y + 0.17, z), 0.022, 4);
          },
          lit,
        ),
    );
}

/** The chandelier: three rings of glass rods and a drop. */
export const chandelier = piece({
  id: 'in_c223_chandelier',
  name: 'Stepped chandelier',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: { drop: size('How far down', 0.5, 0.2, 2, 0.1), r: size('How wide', 0.62, 0.3, 1.2, 0.02) },
  build(o, m) {
    const y = -o.drop;
    m.part(
      'gold',
      (t) => {
        rod(t, v(0, 0, 0), v(0, y, 0), 0.025, 6);
        for (let i = 0; i < 3; i++) {
          const [r, q] = [o.r * (1 - i * 0.3), y - 0.05 - i * 0.24];
          drum(t, 0, 0, q, q + 0.045, r + 0.03, 22, 0.012);
        }
        lathe(t, [p(0, y - 0.95), p(0.06, y - 0.86), p(0.03, y - 0.76), p(0, y - 0.7)], 8);
      },
      shiny,
    );
    m.toy(
      {
        name: 'chandelier',
        sound: 'chime',
        dusk: true,
        says: [
          'Tinkle, tinkle.',
          'Nine hundred bits of glass. Eight hundred and ninety-nine.',
          'Please don’t swing on it again.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.03 }, () => {
          for (let i = 0; i < 3; i++) {
            const [r, q] = [o.r * (1 - i * 0.3), y - 0.05 - i * 0.24];
            m.part(
              i % 2 ? 'bulb' : 'cream',
              (t) => around(20 - i * 6, (c, s) => bx(t, c * r, q - 0.21, s * r, 0.045, 0.21, 0.045, 0.008)),
              { glow: 0.85, casts: false, gloss: 1 },
            );
          }
        });
        m.lamp([0, y - 0.7, 0], 'bulb', 2.1, 6.5);
      },
    );
  },
});

/** Glasses on glasses on glasses, and what happens when you pour. */
export const glasses = piece({
  id: 'in_c223_glasses',
  name: 'Tower of glasses',
  shelf: 'shop',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.part(
      'ink',
      (t) => {
        drum(t, 0, 0, 0, 0.06, 0.34, 18, 0.02);
        drum(t, 0, 0, 0.05, 0.72, 0.13, 10, 0.02);
      },
      shiny,
    );
    m.part('gold', (t) => drum(t, 0, 0, 0.7, 0.76, 0.52, 22, 0.02), shiny);
    const spots: V3[] = [];
    for (let i = 0; i < 3; i++) {
      const n = [8, 4, 1][i]!;
      for (let j = 0; j < n; j++) {
        const a = (j / n) * TAU + i * 0.4;
        const r = [0.36, 0.17, 0][i]!;
        spots.push([cos(a) * r, 0.76 + i * 0.25, sin(a) * r]);
      }
    }
    m.part(
      'ice',
      (t) => {
        for (const [x, y, z] of spots)
          shell(
            t,
            [p(0.055, y), p(0.012, y + 0.02), p(0.012, y + 0.12), p(0.11, y + 0.18), p(0.125, y + 0.25)],
            8,
            x,
            z,
          );
      },
      { clear: true, gloss: 1, casts: false },
    );
    m.toy(
      {
        name: 'glasses',
        sound: 'glug',
        kind: 'once',
        secs: 3.4,
        says: [
          'Fizz! It’s lemonade. It’s always been lemonade.',
          'Nobody breathe.',
          'He built it on his own. Nobody’s allowed to dance near it. Everybody dances near it.',
        ],
      },
      () => {
        m.move({ k: 'open', way: [0, 0.062, 0] }, () =>
          m.part(
            'sunflower',
            (t) => {
              for (const [x, y, z] of spots) drum(t, x, z, y + 0.13, y + 0.165, 0.062, 8, 0.002, 0.095);
            },
            { glow: 0.35, gloss: 1 },
          ),
        );
        for (let i = 0; i < 6; i++)
          m.move(
            { k: 'flicker', at: [cos(i) * 0.3, 1.1, sin(i) * 0.3], by: 0.1, rate: 0.8 + i * 0.09, rise: 0.7 },
            () => m.part('snow', (t) => ball(t, cos(i) * 0.3, 1.1, sin(i) * 0.3, 0.035, 1, 6, 4), lit),
          );
      },
    );
  },
});

/** The waiter, and tonight's special, which has other plans. */
export const waiter = piece({
  id: 'in_c223_waiter',
  name: 'Penguin with the special',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.at({ scale: 1.35 }, () => {
      pen(m, { flippers: 'front', tie: 'tomato' });
      m.part(
        'snow',
        (t) => {
          soft(t, 0.2, 0.36, 0.3, 0.5, -0.24, -0.16, 0.01);
        },
        matt,
      );
      m.part('chrome', (t) => plate3(t), shiny);
      m.toy(
        {
          name: 'the special',
          kind: 'once',
          secs: 2.6,
          sound: 'ring',
          says: [
            'Ta-da! …He was here a minute ago.',
            'The fish. He’s off. No, he’s *off*. He’s left.',
            'It comes with peas.',
          ],
        },
        () => {
          m.move({ k: 'open', way: [0.05, 0.42, 0.1] }, () => {
            m.part(
              'chrome',
              (t) => {
                lathe(t, [p(0.21, 0.555), p(0.205, 0.64), p(0.15, 0.74), p(0, 0.79)], 16, 0, -0.42);
                ball(t, 0, 0.81, -0.42, 0.03, 1, 7, 4);
              },
              shiny,
            );
          });
          m.move({ k: 'bob', way: [0, 0.5, -0.1], every: 1.3 }, () =>
            m.at({ at: [0, 0.6, -0.42], tip: 26 }, () => {
              m.part(
                'lagoon',
                (t) => {
                  egg(t, 0, 0, 0, 0.13, 0.07, 0.045, 11, 7);
                  board(t, [p(0.1, 0), p(0.2, 0.075), p(0.2, -0.075)], -0.012, 0.024, 0.006);
                  board(t, [p(-0.03, 0.06), p(0.05, 0.11), p(0.05, 0.05)], -0.01, 0.02, 0.004);
                },
                shiny,
              );
              m.part(
                'ink',
                (t) => {
                  for (const s of [-1, 1]) ball(t, -0.08, 0.015, s * 0.036, 0.013, 1, 6, 3);
                },
                shiny,
              );
            }),
          );
        },
      );
    });
  },
});
const plate3 = (t: number[]): void => drum(t, 0, -0.42, 0.535, 0.555, 0.24, 20, 0.008);

/** A small round table with a fringed lamp, and chairs with shells for backs. */
export const table = piece({
  id: 'in_c223_table',
  name: 'Supper table',
  shelf: 'tables',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('tomato'), seat: skin('periwinkle') },
  build(o, m) {
    m.part(
      'ink',
      (t) => {
        drum(t, 0, 0, 0, 0.05, 0.27, 16, 0.015);
        drum(t, 0, 0, 0.04, 0.68, 0.055, 9);
      },
      shiny,
    );
    m.part(
      'snow',
      (t) => {
        const n = 24;
        drum(t, 0, 0, 0.7, 0.73, 0.5, n, 0.01);
        for (let i = 0; i < n; i++) {
          const q = (j: number, y: number): V3 => {
            const r = 0.5 + (y < 0.6 ? (j % 2 ? 0.05 : 0) : 0);
            return [cos((j / n) * TAU) * r, y, sin((j / n) * TAU) * r];
          };
          const a = ((i + 0.5) / n) * TAU;
          facing(t, [q(i, 0.72), q(i + 1, 0.72), q(i + 1, 0.42), q(i, 0.42)], [cos(a), 0, sin(a)]);
        }
      },
      matt,
    );
    m.part(
      'gold',
      (t) => {
        drum(t, 0, 0.08, 0.73, 0.76, 0.09, 12, 0.01);
        rod(t, v(0, 0.75, 0.08), v(0, 1.02, 0.08), 0.014, 5);
      },
      shiny,
    );
    m.toy(
      { name: 'table lamp', sound: 'click', dusk: true, says: ['Click. Romantic. Or it’s time to go home.'] },
      () => {
        m.part(
          o.skin,
          (t) => lathe(t, [p(0.19, 0.96), p(0.15, 1.06), p(0.05, 1.13), p(0, 1.14)], 14, 0, 0.08),
          { glow: 0.6, casts: false },
        );
        m.part(
          'gold',
          (t) =>
            around(16, (c, s) =>
              rod(t, v(c * 0.187, 0.97, 0.08 + s * 0.187), v(c * 0.187, 0.9, 0.08 + s * 0.187), 0.008, 3),
            ),
          shiny,
        );
        m.lamp([0, 0.95, 0], 'bulb', 1.3, 3.4);
      },
    );
    m.part(
      'ice',
      (t) => {
        for (const x of [-0.27, 0.27])
          shell(t, [p(0.04, 0.735), p(0.01, 0.75), p(0.01, 0.83), p(0.065, 0.9)], 8, x, -0.12);
      },
      { gloss: 1, casts: false },
    );
    for (const s of [-1, 1])
      m.at({ at: [s * 0.86, 0, 0.05], deg: s * 90 }, () => {
        m.part(o.seat, (t) => drum(t, 0, 0, 0.34, 0.46, 0.25, 16, 0.04), { gloss: 0.3 });
        m.part(
          'gold',
          (t) =>
            around(4, (c, q) =>
              rod(
                t,
                v(c * 0.17 - q * 0.17, 0.36, q * 0.17 + c * 0.17),
                v(c * 0.2 - q * 0.2, 0, q * 0.2 + c * 0.2),
                0.018,
                5,
              ),
            ),
          shiny,
        );
        // The shell of its back: five fat ribs in a fan.
        m.part(
          o.seat,
          (t) => {
            for (let i = 0; i < 5; i++) {
              const a = Math.PI / 2 + (i - 2) * 0.42;
              pipe(
                t,
                [
                  v(cos(a) * 0.05, 0.46, 0.2),
                  v(cos(a) * 0.17, 0.46 + sin(a) * 0.2, 0.24),
                  v(cos(a) * 0.3, 0.46 + sin(a) * 0.42, 0.27),
                ],
                [0.035, 0.06, 0.062],
                6,
              );
            }
          },
          { gloss: 0.3 },
        );
        m.place([0, 0, 0], s > 0 ? 'eat' : 'rest', 'sit', 0);
        m.solidRound(0, 0.02, 0.26, 0.95);
      });
    m.solidRound(0, 0, 0.46, 1);
  },
});

/** The sun let into the dance floor. */
export const sunburst = piece({
  id: 'in_c223_sunburst',
  name: 'Sun in the floor',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How big', 2, 1, 3.4, 0.1) },
  build(o, m) {
    m.part('ink', (t) => ring(t, 0, 0.006, 0, 0, o.r + 0.16, 36), { gloss: 1, crease: 0, casts: false });
    m.part(
      'gold',
      (t) => {
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * TAU;
          const r = o.r * (i % 2 ? 0.8 : 1);
          const q = (rr: number, d: number): V3 => [cos(a + d) * rr, 0.012, sin(a + d) * rr];
          facing(t, [q(0.42, -0.12), q(r, -0.07), q(r, 0.07), q(0.42, 0.15)], [0, 1, 0]);
        }
        ring(t, 0, 0.014, 0, 0, 0.42, 20);
      },
      { gloss: 1, crease: 0, casts: false },
    );
    m.part('periwinkle', (t) => ring(t, 0, 0.02, 0, 0, 0.26, 16), { gloss: 1, crease: 0, casts: false });
    m.place([0.55, 0, 0.25], 'play', 'dance', 120);
    m.place([-0.35, 0, -0.35], 'play', 'dance', -60);
    m.place([1.35, 0, -0.8], 'play', 'dance', 20);
  },
});

/** Gold steps over blue: a bit of the needle's own top, for a bare wall. */
export const frieze = piece({
  id: 'in_c223_frieze',
  name: 'Stepped gold sun',
  shelf: 'walls',
  zero: 'wall',
  params: { s: size('Size', 1, 0.5, 1.6, 0.05) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part('periwinkle', (t) => arc(t, 0, -0.4, -0.05, 0, 0.62, 0, Math.PI, 0.05, 18), satin);
      m.part(
        'gold',
        (t) => {
          for (const r of [0.2, 0.62]) arc(t, 0, -0.4, -0.08, r, r + 0.05, 0, Math.PI, 0.08, 16);
          for (let i = 0; i <= 8; i++) {
            const a = (i / 8) * Math.PI;
            rod(
              t,
              v(cos(a) * 0.24, -0.4 + sin(a) * 0.24, -0.07),
              v(cos(a) * (i % 2 ? 0.78 : 0.98), -0.4 + sin(a) * (i % 2 ? 0.78 : 0.98), -0.05),
              0.022,
              5,
            );
          }
          for (let i = 0; i < 3; i++) bx(t, 0, -0.5 - i * 0.12, -0.04, 1.4 - i * 0.44, 0.06, 0.06, 0.01);
        },
        shiny,
      );
    });
  },
});

/** A tall lamp like a frozen fountain. */
export const uplight = piece({
  id: 'in_c223_uplight',
  name: 'Fountain lamp',
  shelf: 'lights',
  zero: 'middle',
  solid: 'round',
  params: { h: size('Height', 1.75, 1, 2.6, 0.05) },
  build(o, m) {
    m.part(
      'gold',
      (t) => {
        drum(t, 0, 0, 0, 0.08, 0.24, 16, 0.02);
        for (let i = 0; i < 3; i++)
          rod(
            t,
            v(cos(i * 2.1) * 0.07, 0.06, sin(i * 2.1) * 0.07),
            v(cos(i * 2.1) * 0.05, o.h * 0.8, sin(i * 2.1) * 0.05),
            0.02,
            6,
          );
      },
      shiny,
    );
    m.toy(
      {
        name: 'fountain lamp',
        sound: 'click',
        dusk: true,
        says: ['Glow. That’s all it does. It does it very well.'],
      },
      () => {
        m.part(
          'bulb',
          (t) => {
            for (let i = 0; i < 3; i++)
              shell(
                t,
                [
                  p(0.05, o.h * (0.74 + i * 0.06)),
                  p(0.16 - i * 0.02, o.h * (0.84 + i * 0.06)),
                  p(0.25 - i * 0.045, o.h * (0.88 + i * 0.07)),
                ],
                12,
              );
          },
          { glow: 0.8, casts: false },
        );
        m.lamp([0, o.h, 0], 'bulb', 1.2, 4);
      },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C223',
  name: 'Jazz-age needle',
  w: 11.4,
  d: 7.8,
  h: 4.5,
  shape: 'cut',
  floor: 'check',
  paper: 'half',
  paint: {
    floor: 'periwinkle',
    floor2: 'navy',
    wall: 'ivory',
    wall2: 'navy',
    trim: 'gold',
    one: 'periwinkle',
    two: 'tomato',
    three: 'sunflower',
    metal: 'gold',
    wood: 'walnut',
  },
  dim: 0.36,
  says: [
    'Darling, the view! That’s our bus stop.',
    'They came for a birthday in June. They haven’t stopped.',
    'Do you know anything slower? “No,” says the penguin.',
    'I’ve come as I am. So have they.',
    'Requests in the bucket. So far it’s all “more fish”.',
    'One-two-three, one-two… is it four?',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.9, h: 2.9, top: 'arch', glass: true, c: 'gold' },
    { kind: 'window', wall: 'front', along: 3, w: 1.6, h: 2.5, up: 0.5, top: 'arch' },
    { kind: 'window', wall: 'front', along: -3, w: 1.6, h: 2.5, up: 0.5, top: 'arch' },
    { kind: 'window', wall: 'left', along: 1.1, w: 1.1, h: 2.5, up: 1, top: 'arch' },
    { kind: 'window', wall: 'left', along: -0.6, w: 1.1, h: 2.5, up: 1, top: 'arch' },
    { kind: 'window', wall: 'right', along: 0.8, w: 1.1, h: 2.5, up: 1, top: 'arch' },
    { kind: 'window', wall: 'right', along: -0.9, w: 1.1, h: 2.5, up: 1, top: 'arch' },
  ],
  pieces: [
    { p: 'in_c223_fan', wall: ['back', 0], o: { r: 2.8 } },
    { p: 'in_c223_player', at: [1.45, 0.24, 2.95], deg: -14, o: { of: 'trumpet' } },
    { p: 'in_c223_player', at: [-0.05, 0.24, 3.15], o: { of: 'drums', s: 1.2 } },
    { p: 'in_c223_player', at: [-1.55, 0.24, 2.95], deg: 12, o: { of: 'bass' } },
    { p: 'in_c223_sunburst', at: [0, 0, -0.5], o: { r: 1.8 } },
    { p: 'in_c223_chandelier', at: [0, 0, 2.5], o: { drop: 0.15, r: 0.56 } },
    { p: 'in_c223_glasses', at: [4.3, 0, 0.75] },
    { p: 'in_c223_uplight', at: [3.35, 0, 2.65] },
    { p: 'in_c223_uplight', at: [-3.35, 0, 2.65] },
    { p: 'in_c223_frieze', wall: [2, 0, 3.5] },
    { p: 'in_c223_frieze', wall: [4, 0, 3.5] },
    { p: 'in_c223_waiter', at: [2.8, 0, 0.45], deg: -24 },
    { p: 'in_c223_table', at: [3.85, 0, -1.4], deg: 12 },
    { p: 'in_c223_table', at: [-3.8, 0, -1.3], deg: -8, o: { skin: 'lagoon' } },
    { p: 'in_c223_table', at: [-3.75, 0, 1.0], deg: 10, o: { skin: 'sunflower' } },
    { p: 'in_doormat', at: [0, 0, -3.4], o: { w: 1.7, skin: 'tomato' } },
  ],
};
export default room;
