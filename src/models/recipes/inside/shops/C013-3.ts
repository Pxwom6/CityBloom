import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import { speck } from '../../../../inside/shell';
import {
  ball,
  bend,
  board,
  box,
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
} from '../../../../inside/shapes';
import { around, eyes, flat, matt, satin, shiny, tillOn } from './_folk';

/** The record shop: the floor goes round, the counter is a tape, and the cat sleeps in the loud part. */

/** Four colours of stripe that go up and down all round the room, as they did that year. */
export const wave = piece({
  id: 'in_c013_3_wave',
  name: 'Wavy stripes',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 1.85, 0.5, 8, 0.01),
    k: count('Which bit of the wave', 0, 0, 14),
    h: size('Each stripe', 0.17, 0.08, 0.4, 0.01),
  },
  build(o, m) {
    const y = (x: number) => 0.32 * sin((o.k + x / o.w + 0.5) * 1.35);
    ['tomato', 'marigold', 'butter', 'teal'].forEach((c, j) =>
      m.part(
        c,
        (t) => {
          for (let i = 0; i < 8; i++) {
            const [a, b] = [(i / 8 - 0.5) * o.w, ((i + 1) / 8 - 0.5) * o.w];
            const q = (x: number, e: number) => v(x, y(x) - (j + e) * o.h, -0.012);
            facing(t, [q(a, 0), q(b, 0), q(b, 1), q(a, 1)], [0, 0, -1]);
          }
        },
        flat,
      ),
    );
  },
});

/** A sleeve, 0.34 across: all our own bands. */
function sleeve(m: RoomMaker, k: number, s = 0.34): void {
  const back = ['tomato', 'teal', 'sunflower', 'plum', 'navy', 'flamingo', 'lagoon', 'marigold'][k % 8]!;
  const h = s / 2;
  m.part(back, (t) => soft(t, -h, h, -h, h, -0.012, 0.004, 0.004), { gloss: 0.5 });
  const on = (c: string, q: readonly P2[]) =>
    m.part(
      c,
      (t) =>
        board(
          t,
          q.map(([x, y]) => p(x * s, y * s)),
          -0.018,
          0.007,
        ),
      flat,
    );
  if (k % 8 === 0) {
    on('sunflower', round(14, 0.3));
    on(
      'ink',
      [
        p(-0.24, 0.02),
        p(0.24, 0.02),
        p(0.2, 0.14),
        p(0.03, 0.12),
        p(0, 0.06),
        p(-0.03, 0.12),
        p(-0.2, 0.14),
      ].map(([x, y]) => p(x, y)),
    );
  } else if (k % 8 === 1) {
    on('cream2', [
      p(-0.28, -0.28),
      p(0.28, -0.28),
      p(0.28, 0.1),
      p(0.18, 0.28),
      p(-0.18, 0.28),
      p(-0.28, 0.1),
    ]);
    on('marigold', heart(0.3));
  } else if (k % 8 === 2) {
    on('leaf', [p(-0.09, -0.4), p(0.09, -0.4), p(0.09, 0.3), p(-0.09, 0.3)]);
    on('leaf', [p(0.05, -0.12), p(0.3, -0.06), p(0.3, 0.16), p(0.2, 0.16), p(0.2, 0.04), p(0.05, 0)]);
    on('leaf', [
      p(-0.05, -0.02),
      p(-0.28, 0.04),
      p(-0.28, 0.24),
      p(-0.18, 0.24),
      p(-0.18, 0.12),
      p(-0.05, 0.08),
    ]);
  } else if (k % 8 === 3) {
    on('butter', round(16, 0.3, 0, 0.02));
    on('plum', round(14, 0.26, 0.12, 0.08));
  } else if (k % 8 === 4) {
    for (let i = 0; i < 5; i++)
      on(['tomato', 'marigold', 'sunflower', 'leaf', 'sky'][i]!, [
        p(-0.38 + i * 0.16, -0.36),
        p(-0.26 + i * 0.16, -0.36),
        p(-0.26 + i * 0.16, [0.1, 0.34, 0.02, 0.24, -0.1][i]!),
        p(-0.38 + i * 0.16, [0.1, 0.34, 0.02, 0.24, -0.1][i]!),
      ]);
  } else if (k % 8 === 5) {
    on('snow', star(5, 0.36, 0.16));
  } else if (k % 8 === 6) {
    on('snow', [p(-0.36, -0.2), p(0.36, -0.2), p(0.2, 0.18), p(-0.02, -0.02), p(-0.16, 0.12)]);
    on('sunflower', round(10, 0.1, 0.22, 0.26));
  } else {
    on('ink', round(18, 0.36));
    on('tomato', round(12, 0.13));
  }
}

/** Bins to flick through. One of them flicks back. */
export const bins = piece({
  id: 'in_c013_3_bins',
  name: 'Bins of records',
  shelf: 'shop',
  zero: 'middle',
  params: { n: count('Bins', 2, 1, 4), seed: count('Whose', 1, 1, 20), skin: skin('birch') },
  build(o, m) {
    const W = 0.46;
    const w = o.n * W + 0.08;
    m.part(
      o.skin,
      (t) => {
        soft(t, -w / 2, w / 2, 0.42, 0.5, -0.4, 0.4, 0.015);
        for (const z of [-1, 1])
          board(
            t,
            [p(-w / 2, 0.48), p(w / 2, 0.48), p(w / 2, z < 0 ? 0.68 : 0.86), p(-w / 2, z < 0 ? 0.68 : 0.86)],
            z * 0.39 - 0.02,
            0.04,
            0.008,
          );
        for (let i = 0; i <= o.n; i++)
          box(t, i * W - w / 2 + 0.02, i * W - w / 2 + 0.06, 0.48, 0.74, -0.38, 0.38);
        for (const x of [-1, 1])
          for (const z of [-1, 1])
            pipe(t, [v(x * (w / 2 - 0.08), 0.44, z * 0.3), v(x * (w / 2 - 0.02), 0, z * 0.36)], 0.032, 6);
      },
      { gloss: 0.4 },
    );
    for (let i = 0; i < o.n; i++) {
      const x = i * W - w / 2 + 0.04 + W / 2;
      const cs = ['tomato', 'teal', 'sunflower', 'plum', 'navy', 'flamingo', 'snow', 'marigold'];
      for (let j = 0; j < 9; j++) {
        const z = 0.3 - j * 0.066;
        const put = () =>
          m.at({ at: [x, 0.7 + speck(i * 9 + j, o.seed) * 0.03, z], lean: j < 5 ? -13 : 9 }, () =>
            j === 8
              ? m.at({ at: [0, 0.0, 0] }, () => sleeve(m, i * 3 + o.seed, 0.36))
              : m.part(
                  cs[(i * 5 + j * 3 + o.seed) % 8]!,
                  (t) => soft(t, -0.18, 0.18, -0.18, 0.18, -0.01, 0.01, 0.003),
                  { gloss: 0.4 },
                ),
          );
        if (i === 0 && j >= 5)
          m.toy(
            {
              name: 'records',
              kind: 'once',
              secs: 1.6,
              sound: 'match',
              says: [
                'Flick flick flick flick. Ooh.',
                'It’s filed under B, for “bit loud”.',
                'Best before you were born.',
              ],
            },
            () =>
              m.move(
                { k: 'open', axis: [1, 0, 0], at: [x, 0.52, z], by: -0.42, time: 0.15 + (8 - j) * 0.12 },
                put,
              ),
          );
        else put();
      }
    }
    m.place([0, 0, -0.85], 'shop', 'stand', 180);
  },
});

/** Six of the best, framed. */
export const covers = piece({
  id: 'in_c013_3_covers',
  name: 'Sleeves on the wall',
  shelf: 'walls',
  zero: 'wall',
  params: {
    n: count('Across', 2, 1, 6),
    rows: count('Down', 2, 1, 4),
    seed: count('Which', 0, 0, 7),
    s: size('Each', 0.6, 0.3, 1, 0.05),
  },
  build(o, m) {
    const g = o.s * 1.16;
    for (let i = 0; i < o.n * o.rows; i++)
      m.at(
        {
          at: [((i % o.n) + 0.5 - o.n / 2) * g, ((o.rows - 1) / 2 - Math.floor(i / o.n)) * g, -0.03],
          tip: (speck(i, o.seed) - 0.5) * 5,
        },
        () => {
          m.part(
            'ink',
            (t) =>
              board(
                t,
                [
                  p(-o.s * 0.55, -o.s * 0.55),
                  p(o.s * 0.55, -o.s * 0.55),
                  p(o.s * 0.55, o.s * 0.55),
                  p(-o.s * 0.55, o.s * 0.55),
                ],
                -0.01,
                0.03,
                0.005,
              ),
            satin,
          );
          sleeve(m, i * 3 + o.seed, o.s);
        },
      );
  },
});

/** A counter that is a tape: side A faces the shop. */
export const tape = piece({
  id: 'in_c013_3_tape',
  name: 'Cassette counter',
  shelf: 'shop',
  zero: 'middle',
  params: { w: size('Width', 2.1, 1.4, 3, 0.1), skin: skin('tomato') },
  build(o, m) {
    const { w } = o;
    m.part(
      o.skin,
      (t) => {
        soft(t, -w / 2, w / 2, 0.04, 0.94, -0.28, 0.28, 0.06);
        board(
          t,
          [p(-w * 0.34, 0.03), p(w * 0.34, 0.03), p(w * 0.29, 0.26), p(-w * 0.29, 0.26)],
          -0.33,
          0.66,
          0.02,
        );
      },
      shiny,
    );
    m.part('cream2', (t) => soft(t, -w * 0.42, w * 0.42, 0.33, 0.86, -0.295, -0.25, 0.02), satin);
    m.part(
      'marigold',
      (t) => {
        for (const [y, h] of [
          [0.74, 0.05],
          [0.34, 0.06],
        ] as const)
          box(t, -w * 0.41, w * 0.41, y, y + h, -0.3, -0.29, ['z+']);
      },
      { ...flat },
    );
    m.part(
      'ink',
      (t) => {
        soft(t, -w * 0.25, w * 0.25, 0.43, 0.71, -0.305, -0.26, 0.05);
        for (const x of [-0.2, 0, 0.2]) board(t, round(8, 0.025, x * w, 0.13), -0.336, 0.01);
      },
      shiny,
    );
    m.toy(
      {
        name: 'tape',
        on: true,
        sound: 'whirr',
        says: [
          'Side A. Side B’s the same, but shy.',
          'Mixed it myself. It’s all the one song.',
          'Has anybody got a pencil?',
        ],
      },
      () => {
        for (const s of [-1, 1]) {
          const x = s * w * 0.14;
          m.move({ k: 'spin', axis: [0, 0, 1], at: [x, 0.57, 0], rate: 0.3 }, () => {
            m.part(
              'snow',
              (t) => {
                board(t, round(16, 0.115, x, 0.57), -0.315, 0.02);
              },
              satin,
            );
            m.part(
              'ink',
              (t) => {
                board(t, round(12, 0.06, x, 0.57), -0.322, 0.02);
              },
              satin,
            );
            m.part(
              'snow',
              (t) => {
                for (let i = 0; i < 6; i++) {
                  const [c, q] = [cos(i * 1.0472), sin(i * 1.0472)];
                  board(
                    t,
                    [
                      p(x + c * 0.03 - q * 0.01, 0.57 + q * 0.03 + c * 0.01),
                      p(x + c * 0.03 + q * 0.01, 0.57 + q * 0.03 - c * 0.01),
                      p(x + c * 0.064 + q * 0.01, 0.57 + q * 0.064 - c * 0.01),
                      p(x + c * 0.064 - q * 0.01, 0.57 + q * 0.064 + c * 0.01),
                    ],
                    -0.33,
                    0.012,
                  );
                }
              },
              satin,
            );
          });
        }
      },
    );
    m.at({ at: [w / 2 - 0.38, 0.94, 0] }, () =>
      tillOn(m, 'sunflower', [
        'Ker-ching! In the key of G.',
        'Swaps only on a Tuesday. It’s always Tuesday.',
      ]),
    );
    m.place([0, 0, 0.72], 'serve', 'serve', 0);
    m.place([-0.35, 0, -0.95], 'shop', 'stand', 180);
  },
});

/** A bell to stand under, with one song in it. */
export const bell = piece({
  id: 'in_c013_3_bell',
  name: 'Listening bell',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { h: size('To the ceiling', 3.6, 2.5, 5, 0.1), c: skin('marigold') },
  build(o, m) {
    m.part('chrome', (t) => pipe(t, [v(0, 2.5, 0), v(0, o.h, 0)], 0.02, 5), shiny);
    m.toy(
      {
        name: 'listening bell',
        kind: 'switch',
        sound: 'musicbox',
        says: [
          'La la la la la. (That’s all of the words.)',
          'Only you can hear it. We can see you, though.',
          'It’s the one that goes “doo”.',
        ],
      },
      () => {
        m.part(
          o.c,
          (t) =>
            lathe(
              t,
              [
                p(0.62, 1.62),
                p(0.66, 1.64),
                p(0.6, 1.95),
                p(0.46, 2.22),
                p(0.22, 2.42),
                p(0.08, 2.5),
                p(0, 2.52),
              ],
              22,
            ),
          shiny,
        );
        m.part(`${o.c}-`, (t) => lathe(t, [p(0, 2.36), p(0.4, 2.18), p(0.56, 1.92), p(0.62, 1.63)], 22), {
          gloss: 0.3,
          casts: false,
        });
        m.part(
          'snow',
          (t) => {
            lathe(t, [p(0.64, 1.7), p(0.655, 1.74), p(0.63, 1.8)], 22);
          },
          shiny,
        );
        m.part('bulb', (t) => ball(t, 0, 2.2, 0, 0.12, 0.8, 10, 5), { glow: 1 });
        m.lamp([0, 1.7, -0.3], 'bulb', 1, 3);
        ['tomato', 'teal', 'plum'].forEach((c, i) =>
          m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.12 + i * 0.05 }, () =>
            m.move({ k: 'bob', way: [0, 0.14, 0], every: 1.1 + i * 0.3 }, () =>
              m.move(
                { k: 'flicker', at: [cos(i * 2.1) * 0.8, 1.45, sin(i * 2.1) * 0.8], by: 0, rate: 0 },
                () =>
                  m.at({ at: [cos(i * 2.1) * 0.8, 1.35, sin(i * 2.1) * 0.8], deg: i * 100 }, () =>
                    m.part(
                      c,
                      (t) => {
                        ball(t, 0, 0, 0, 0.065, 0.8, 8, 5);
                        pipe(t, [v(0.055, 0, 0), v(0.055, 0.25, 0), v(0.15, 0.19, 0)], 0.015, 5);
                      },
                      shiny,
                    ),
                  ),
              ),
            ),
          ),
        );
      },
    );
    m.part(
      'teal',
      (t) => {
        drum(t, 0, 0, 0.42, 0.54, 0.24, 16, 0.05);
      },
      satin,
    );
    m.part(
      'chrome',
      (t) => {
        drum(t, 0, 0, 0.03, 0.44, 0.04, 8, 0.004);
        drum(t, 0, 0, 0, 0.05, 0.24, 16, 0.015);
      },
      shiny,
    );
    m.solidRound(0, 0, 0.24, 0.5);
    m.place([0, 0.54, 0], 'rest', 'sit', 0);
  },
});

/** The old gramophone. Its horn is the warmest bed in the shop. */
export const horn = piece({
  id: 'in_c013_3_horn',
  name: 'Cat in the horn',
  shelf: 'show',
  zero: 'middle',
  params: { s: size('How big', 1, 0.6, 1.5, 0.05) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part(
        'walnut',
        (t) => {
          soft(t, -0.42, 0.42, 0.5, 0.82, -0.4, 0.4, 0.03);
          soft(t, -0.47, 0.47, 0.44, 0.52, -0.45, 0.45, 0.02);
          for (const x of [-1, 1])
            for (const z of [-1, 1])
              lathe(
                t,
                [p(0, 0), p(0.03, 0.02), p(0.055, 0.24), p(0.035, 0.44), p(0, 0.44)],
                8,
                x * 0.38,
                z * 0.36,
              );
        },
        satin,
      );
      m.toy(
        {
          name: 'gramophone',
          kind: 'once',
          secs: 5,
          sound: 'brass',
          says: [
            'PAAARP. Good morning, cat.',
            'He’s heard them all. He’s slept through them all.',
            'Turn it up. He likes the draught.',
          ],
        },
        () => {
          m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, -0.05], rate: 0.7 }, () => {
            m.part('ink', (t) => drum(t, 0, -0.05, 0.82, 0.86, 0.33, 24, 0.006), shiny);
            m.part(
              'tomato',
              (t) => {
                drum(t, 0, -0.05, 0.86, 0.866, 0.11, 14, 0.002);
                soft(t, 0.13, 0.28, 0.861, 0.864, -0.07, -0.03, 0.001);
              },
              satin,
            );
          });
          m.move({ k: 'spin', axis: [1, 0, 0], at: [0, 0.66, 0.05], rate: 0.5 }, () =>
            m.part(
              'brass',
              (t) => {
                pipe(
                  t,
                  [v(0.42, 0.66, 0.05), v(0.56, 0.66, 0.05), v(0.56, 0.5, 0.05), v(0.66, 0.5, 0.05)],
                  0.02,
                  6,
                );
                ball(t, 0.68, 0.5, 0.05, 0.04, 1, 7, 4);
              },
              shiny,
            ),
          );
          m.part(
            'brass',
            (t) => {
              pipe(
                t,
                bend([0, 0.92, 0.34], [0, 1.3, 0.62], [0, 1.5, 0.3], 6),
                [0.045, 0.05, 0.06, 0.07, 0.08, 0.09, 0.1],
                10,
              );
              pipe(t, [v(0.02, 0.9, -0.16), v(0, 0.95, 0.36)], 0.025, 6);
              ball(t, 0.02, 0.9, -0.17, 0.05, 0.8, 8, 4);
            },
            shiny,
          );
          m.at({ at: [0, 1.48, 0.34], lean: -78 }, () => {
            const line: P2[] = [p(0.095, 0), p(0.14, 0.2), p(0.24, 0.42), p(0.42, 0.6), p(0.66, 0.72)];
            m.part(
              'sunflower',
              (t) => {
                lathe(t, line, 18);
                lathe(
                  t,
                  [...line].reverse().map(([r, y]) => p(r - 0.012, y + 0.004)),
                  18,
                );
              },
              shiny,
            );
            m.part(
              'tomato',
              (t) => {
                pipe(
                  t,
                  Array.from({ length: 25 }, (_, i) =>
                    v(cos((i / 24) * 6.28318) * 0.66, 0.72, sin((i / 24) * 6.28318) * 0.66),
                  ),
                  0.035,
                  6,
                );
              },
              shiny,
            );
          });
          // The lodger, curled up in the mouth of it.
          m.move(
            { k: 'bob', way: [0, 0.03, 0], every: 1.4 },
            () =>
              m.at({ at: [0, 1.29, -0.22], deg: 14, scale: 1.5 }, () => {
                m.part(
                  'mist',
                  (t) => {
                    ball(t, 0.03, 0.09, 0.03, 0.17, 0.62, 12, 6);
                    ball(t, -0.12, 0.11, -0.07, 0.092, 0.92, 11, 6);
                    for (const s of [-1, 1])
                      lathe(t, [p(0.034, 0.16), p(0, 0.24)], 5, -0.12 + s * 0.05, -0.06);
                    pipe(
                      t,
                      bend([0.18, 0.05, 0.04], [0.16, 0.03, -0.18], [-0.05, 0.035, -0.17], 5),
                      [0.045, 0.045, 0.04, 0.03, 0.02],
                      7,
                    );
                  },
                  { gloss: 0.15 },
                );
                m.part('snow', (t) => ball(t, -0.13, 0.085, -0.14, 0.045, 0.75, 8, 4), matt);
                m.part('ink', (t) => {
                  for (const s of [-1, 1])
                    soft(
                      t,
                      -0.12 + s * 0.045 - 0.018,
                      -0.12 + s * 0.045 + 0.018,
                      0.125,
                      0.133,
                      -0.158,
                      -0.14,
                      0.003,
                    );
                });
                m.part('flamingo', (t) => ball(t, -0.13, 0.1, -0.182, 0.012, 0.8, 5, 3), satin);
              }),
            false,
          );
        },
      );
    });
    m.place([0.35, 0, -1.05], 'look', 'stand', 170);
  },
});

/** Loud. The plant on top has asked twice. */
export const speaker = piece({
  id: 'in_c013_3_speaker',
  name: 'Speaker with a plant',
  shelf: 'show',
  zero: 'back',
  params: { h: size('Height', 1.7, 1, 2.6, 0.1), skin: skin('walnut') },
  build(o, m) {
    const { h } = o;
    m.part(o.skin, (t) => soft(t, -0.42, 0.42, 0, h, -0.66, 0, 0.04), satin);
    m.part('ink', (t) => soft(t, -0.36, 0.36, 0.06, h - 0.06, -0.675, -0.6, 0.02), { gloss: 0.2 });
    m.toy(
      {
        name: 'speaker',
        kind: 'once',
        secs: 4,
        sound: 'disco',
        says: [
          'Doof. Doof. Doof. Doof.',
          'That’s only the quiet bit.',
          'It’s good for the plant. It’s not good for the wall.',
        ],
      },
      () => {
        for (const [y, r, k] of [
          [h * 0.3, 0.29, 0],
          [h * 0.72, 0.2, 1],
        ] as const) {
          m.part(
            'chrome',
            (t) =>
              pipe(
                t,
                Array.from({ length: 21 }, (_, i) =>
                  v(cos((i / 20) * 6.28318) * r, y + sin((i / 20) * 6.28318) * r, -0.68),
                ),
                0.022,
                5,
              ),
            shiny,
          );
          m.part(k ? 'sunflower' : 'tomato', (t) => board(t, round(18, r * 0.94, 0, y), -0.684, 0.02), satin);
          m.move(
            { k: 'flicker', at: [0, y, -0.66], by: 0.13, rate: 2 + k },
            () =>
              m.at({ at: [0, y, -0.69], lean: -90 }, () => {
                m.part(
                  k ? 'sunflower' : 'tomato',
                  (t) => lathe(t, [p(r * 0.95, 0.05), p(r * 0.4, 0.01), p(0, 0)], 18),
                  satin,
                );
                m.part('ink', (t) => ball(t, 0, 0.03, 0, r * 0.34, 0.5, 10, 5), shiny);
              }),
            false,
          );
        }
        m.move({ k: 'bob', way: [0, 0.12, 0], every: 0.28 }, () =>
          m.at({ at: [0, h, -0.33] }, () => {
            m.part(
              'coral',
              (t) =>
                lathe(t, [p(0, 0), p(0.12, 0), p(0.16, 0.22), p(0.13, 0.22), p(0.12, 0.18), p(0, 0.18)], 12),
              satin,
            );
            m.part(
              'leaf',
              (t) => {
                ball(t, 0, 0.42, 0, 0.13, 1.7, 10, 6);
                for (const s of [-1, 1])
                  pipe(t, bend([s * 0.1, 0.38, 0], [s * 0.26, 0.36, 0], [s * 0.24, 0.54, 0], 4), 0.05, 7);
              },
              { gloss: 0.3 },
            );
            eyes(m, 0, 0.5, -0.115, 0.05, 0.034);
            m.part(
              'flamingo',
              (t) => around(5, (c, q) => ball(t, c * 0.05, 0.66, q * 0.05, 0.035, 0.8, 6, 3)),
              matt,
            );
          }),
        );
      },
    );
  },
});

/** A lamp with slow weather in it. */
export const lava = piece({
  id: 'in_c013_3_lava',
  name: 'Slow lamp',
  shelf: 'lights',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1, 0.4, 1.6, 0.05), a: skin('plum'), b: skin('marigold') },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part(
        'chrome',
        (t) => {
          lathe(t, [p(0, 0), p(0.3, 0), p(0.15, 0.3), p(0.2, 0.4), p(0, 0.4)], 16);
          lathe(t, [p(0, 1.32), p(0.13, 1.32), p(0.09, 1.54), p(0, 1.56)], 14);
        },
        shiny,
      );
      m.toy(
        {
          name: 'slow lamp',
          on: true,
          sound: 'glug',
          says: ['Bloop. …Bloop.', 'It’s thinking. It’s been thinking since 1971.'],
        },
        () => {
          m.part(o.a, (t) => lathe(t, [p(0.19, 0.4), p(0.235, 0.62), p(0.2, 0.95), p(0.13, 1.32)], 16), {
            glow: 0.35,
            gloss: 1,
          });
          for (let i = 0; i < 4; i++)
            m.move({ k: 'bob', way: [0, 0.4, 0], every: 3.4 + i * 0.9, phase: i * 0.27 }, () =>
              m.part(
                o.b,
                (t) =>
                  ball(
                    t,
                    cos(i * 2.2 - 1.6) * 0.1,
                    0.6 + i * 0.05,
                    -0.15 - (i % 2) * 0.02,
                    0.085 - i * 0.008,
                    1.25,
                    9,
                    6,
                  ),
                { glow: 1 },
              ),
            );
          m.lamp([0, 1, -0.5], o.b, 0.9, 3.2);
        },
      );
    });
  },
});

/** The deck’s own knobs, as big as dustbin lids, for a record as big as a shop. */
export const knobs = piece({
  id: 'in_c013_3_knobs',
  name: 'Knobs for the big record',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { r: size('The record’s size', 1.7, 0.8, 3, 0.1) },
  build(o, m) {
    const [x, z] = [-o.r + 0.02, -o.r + 0.16];
    m.part(
      'cream2',
      (t) => {
        for (let i = 0; i < 11; i++) {
          const a = 2.6 + i * 0.41;
          const [c, q] = [cos(a), sin(a)];
          const [w, l0, l1] = [0.018, 0.3, i === 10 ? 0.42 : 0.36];
          facing(
            t,
            [
              v(x + c * l0 - q * w, 0.146, z + q * l0 + c * w),
              v(x + c * l1 - q * w, 0.146, z + q * l1 + c * w),
              v(x + c * l1 + q * w, 0.146, z + q * l1 - c * w),
              v(x + c * l0 + q * w, 0.146, z + q * l0 - c * w),
            ],
            [0, 1, 0],
          );
        }
      },
      flat,
    );
    m.toy(
      {
        name: 'volume',
        kind: 'once',
        secs: 2,
        sound: 'disco',
        says: ['WHAT?', 'It goes up to Tuesday.', 'PARDON? …Oh. That’s just my jumper.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 1, 0], at: [x, 0, z], by: 0.9, every: 0.9 }, () => {
          m.part(
            'marigold',
            (t) => {
              drum(t, x, z, 0.14, 0.34, 0.25, 20, 0.04);
            },
            satin,
          );
          m.part(
            'cream2',
            (t) => {
              soft(t, x - 0.025, x + 0.025, 0.33, 0.352, z - 0.22, z - 0.04, 0.008);
            },
            flat,
          );
        }),
    );
    // Go, and stop.
    const X = o.r + 0.24;
    m.toy(
      {
        name: 'stop button',
        kind: 'switch',
        sound: 'clunk',
        says: ['Everybody stop! …And carry on.', 'Don’t press that. Oh well.'],
      },
      () => {
        m.part('gunmetal', (t) => soft(t, X - 0.2, X + 0.2, 0.13, 0.17, z - 0.18, z + 0.18, 0.03), satin);
        m.move({ k: 'open', way: [0, -0.045, 0], time: 0.1 }, () =>
          m.part('tomato', (t) => drum(t, X, z, 0.16, 0.25, 0.14, 16, 0.03), { gloss: 1, glow: 0.4 }),
        );
      },
    );
    // How fast: a slider nobody can agree about.
    m.part('ink', (t) => soft(t, X - 0.03, X + 0.03, 0.135, 0.15, z + 0.42, z + 1.5, 0.005), flat);
    m.part(
      'cream2',
      (t) => {
        for (let i = 0; i < 5; i++)
          soft(t, X - 0.13, X - 0.07, 0.138, 0.148, z + 0.46 + i * 0.25, z + 0.48 + i * 0.25, 0.002);
      },
      flat,
    );
    m.move({ k: 'bob', way: [0, 0, 0.36], every: 7 }, () =>
      m.part('chrome', (t) => soft(t, X - 0.1, X + 0.1, 0.145, 0.24, z + 0.9, z + 1.02, 0.02), shiny),
    );
    m.solidRound(x, z, 0.24, 0.34);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C013-3',
  name: 'Record shop',
  w: 8.8,
  d: 7,
  h: 3.7,
  shape: 'round',
  floor: 'carpet',
  paper: 'plain',
  paint: {
    floor: 'peach',
    floor2: 'peach',
    wall: 'periwinkle',
    wall2: 'periwinkle',
    trim: 'navy',
    one: 'tomato',
    two: 'marigold',
    three: 'teal',
    wood: 'walnut',
  },
  says: [
    'Hop on. Hop off at the chorus.',
    'We have both kinds: loud and Sunday.',
    'That one jumps. So do we.',
    'He’s been in the horn since the second verse.',
    'It’s round here somewhere. It’s all round here.',
  ],
  openings: [
    { kind: 'door', wall: 1, along: 0, w: 1.4, h: 2.4, glass: true, c: 'tomato' },
    { kind: 'window', wall: 13, along: 0, w: 1.4, h: 1.7, up: 0.7, c: 'tomato' },
    { kind: 'window', wall: 11, along: 0, w: 1.1, h: 1.1, up: 1.3, top: 'round', c: 'tomato' },
  ],
  pieces: [
    ...[2, 3, 4, 5, 6, 7, 8, 9, 10, 12].map((k) => ({
      p: 'in_c013_3_wave',
      wall: [k, 0, 2.85] as [number, number, number],
      o: { w: 1.9, k },
    })),
    { p: 'in_record', at: [-0.05, 0, -0.55], o: { r: 1.7, skin: 'tomato', arm: true, ride: true } },
    { p: 'in_c013_3_knobs', at: [-0.05, 0, -0.55], o: { r: 1.7 } },
    { p: 'in_c013_3_tape', at: [0.35, 0, 2.05], o: { w: 2.1 } },
    { p: 'in_c013_3_horn', at: [-2.05, 0, 1.75], deg: 24 },
    { p: 'in_c013_3_bins', at: [2.85, 0, 0.62], deg: -58, o: { n: 3, seed: 2 } },
    { p: 'in_c013_3_bins', at: [3.05, 0, -1.25], deg: -106, o: { n: 2, seed: 5 } },
    { p: 'in_c013_3_bell', at: [-2.95, 0, -0.75], deg: 40, o: { h: 3.7, c: 'marigold' } },
    { p: 'in_c013_3_speaker', wall: [9, -0.15], o: { h: 1.5 } },
    { p: 'in_c013_3_covers', wall: [8, 0.1, 1.8], o: { n: 2, rows: 2, seed: 1, s: 0.62 } },
    { p: 'in_c013_3_covers', wall: [6, 0, 1.75], o: { n: 2, rows: 2, seed: 4, s: 0.62 } },
    { p: 'in_pendant', at: [0.9, 0, 1.3], o: { kind: 'ball', skin: 'marigold', drop: 0.8 } },
    { p: 'in_pendant', at: [2.5, 0, -0.6], o: { kind: 'ball', skin: 'tomato', drop: 1 } },
    { p: 'in_c013_3_lava', at: [-3.3, 0, 0.85], o: { s: 1 } },
    { p: 'in_mirror_ball', at: [0.1, 0, -0.2], o: { r: 0.32, drop: 0.7 } },
  ],
};
export default room;
