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
  heart,
  hoop,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  v,
  type P2,
  type V3,
} from '../../../../inside/shapes';
import { flatOutline } from '../../../kit/shelves/insideHome';
import {
  shiny,
  satin,
  matt,
  flat,
  SIDES,
  egg,
  mat,
  chip,
  squiggle,
  around,
  strip,
  eyes,
  bird,
  facing2,
  beltOf,
} from './_works-three';

/** The envelope works: you are in the envelope yourself, under its flap, and somebody has to lick them all. */

/** Slanted red and blue along the top of a wall, as every letter from abroad has them. */
export const airmail = piece({
  id: 'in_i211_2_airmail',
  name: 'Airmail stripes',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 6, 1, 14, 0.1), h: size('Height', 0.26, 0.1, 0.6, 0.02) },
  build(o, m) {
    const n = Math.round(o.w / 0.34);
    for (const [k, c] of ['tomato', 'blue'].entries())
      m.part(
        c,
        (t) => {
          for (let i = k; i < n; i += 2) {
            const x = o.w / 2 - ((i + 0.15) * o.w) / n;
            const wide = (o.w / n) * 0.62;
            facing(
              t,
              [
                v(x, 0, -0.02),
                v(x - wide, 0, -0.02),
                v(x - wide - 0.14, o.h, -0.02),
                v(x - 0.14, o.h, -0.02),
              ],
              [0, 0, -1],
            );
          }
        },
        flat,
      );
  },
});

/** A duck on a stamp, on a seal, on a postmark: `s` tall, flat, its feet at 0 and looking to the left. */
function duck(m: RoomMaker, s: number, z: number, c = 'sunflower'): void {
  m.part(
    c,
    (t) => {
      board(t, round(16, s * 0.3, 0.02 * s, s * 0.28, 0.72), z - 0.02, 0.02);
      board(t, round(14, s * 0.2, s * 0.17, s * 0.66), z - 0.022, 0.02);
      board(t, [p(-s * 0.2, s * 0.3), p(-s * 0.42, s * 0.52), p(-s * 0.28, s * 0.14)], z - 0.018, 0.018);
    },
    { gloss: 0.6, casts: false },
  );
  m.part(
    'marigold',
    (t) => board(t, [p(s * 0.34, s * 0.7), p(s * 0.52, s * 0.62), p(s * 0.34, s * 0.57)], z - 0.024, 0.02),
    flat,
  );
  m.part(`${c}-`, (t) => board(t, round(10, s * 0.14, -0.04 * s, s * 0.32, 0.6), z - 0.03, 0.01), flat);
  m.part('ink', (t) => board(t, round(8, s * 0.035, s * 0.22, s * 0.71), z - 0.03, 0.008), flat);
}

/** The back of the envelope: its flap comes down to a seal, and its two sides fold in under it. */
export const flap = piece({
  id: 'in_i211_2_flap',
  name: 'The flap',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 11, 4, 14, 0.1),
    h: size('Height of the wall', 3.6, 2.6, 5, 0.1),
    deep: size('How far down', 2, 0.8, 3, 0.1),
    skin: skin('cream'),
  },
  build(o, m) {
    const { w, h } = o;
    // The folds of the sides, drawn on the wall behind.
    m.part(
      'oat',
      (t) => {
        for (const s of SIDES)
          facing(
            t,
            [
              v(s * w * 0.5, 0.15, -0.012),
              v(s * w * 0.5, 0.42, -0.012),
              v(s * 0.2, h - o.deep + 0.12, -0.012),
              v(s * 0.2, h - o.deep - 0.1, -0.012),
            ],
            [0, 0, -1],
          );
      },
      flat,
    );
    const tip = p(0, h - o.deep);
    const flapOf = (grow: number): P2[] => [
      p(-w / 2, h - 0.03),
      p(-w / 2, h - 0.2 - grow),
      p(-0.5, tip[1] + 0.14 - grow),
      p(0, tip[1] - grow),
      p(0.5, tip[1] + 0.14 - grow),
      p(w / 2, h - 0.2 - grow),
      p(w / 2, h - 0.03),
    ];
    m.part('larch', (t) => board(t, flapOf(0.07), -0.05, 0.04), { casts: false, gloss: 0.1 });
    m.part(o.skin, (t) => board(t, flapOf(0), -0.09, 0.05, 0.012), { gloss: 0.15 });
    m.toy(
      {
        name: 'seal',
        kind: 'once',
        secs: 1.6,
        sound: 'thump',
        says: [
          'Sealed. You live here now.',
          'Best before: opened.',
          'It’s jam. Don’t tell the queen of anywhere.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0, -0.16], every: 0.8 }, () => {
          m.part(
            'tomato',
            (t) => {
              const q: P2[] = [];
              around(28, (c, s, i) =>
                q.push(
                  p(
                    c * (0.56 + (i % 4 < 2 ? 0.035 : -0.02)),
                    h - o.deep + 0.12 + s * (0.54 + (i % 5 < 2 ? 0.03 : 0)),
                  ),
                ),
              );
              board(t, q, -0.24, 0.15, 0.04);
            },
            shiny,
          );
          m.part('tomato-', (t) => board(t, round(22, 0.4, 0, h - o.deep + 0.12), -0.25, 0.02), shiny);
          m.at({ at: [0, h - o.deep - 0.2, -0.25] }, () => duck(m, 0.6, 0, 'coral'));
        }),
    );
  },
});

/** An envelope lying down, `w` across, shut with a heart. */
function letter(m: RoomMaker, w: number, c: string, shut = true): void {
  const d = w * 0.68;
  m.part(c, (t) => soft(t, -w / 2, w / 2, 0, 0.035, -d / 2, d / 2, 0.01), { gloss: 0.2 });
  const y = 0.038;
  m.part(
    `${c}-`,
    (t) => {
      if (shut)
        for (const s of SIDES)
          facing(
            t,
            [
              v(s * w * 0.49, y, d * 0.47),
              v(s * w * 0.42, y, d * 0.47),
              v(0, y, -d * 0.1),
              v(0, y, -d * 0.02),
            ],
            [0, 1, 0],
          );
      for (const s of SIDES)
        facing(
          t,
          [
            v(s * w * 0.49, y, -d * 0.47),
            v(s * w * 0.44, y, -d * 0.47),
            v(s * w * 0.14, y, 0),
            v(s * w * 0.16, y, 0.03),
          ],
          [0, 1, 0],
        );
    },
    flat,
  );
  if (shut)
    m.at({ at: [0, 0, -0.02] }, () =>
      m.part('tomato', (t) => flatOutline(t, heart(w * 0.22), 0.044), { ...flat, gloss: 1 }),
    );
  else
    m.part(
      `${c}+`,
      (t) =>
        facing(
          t,
          [v(-w * 0.49, 0.03, d * 0.49), v(w * 0.49, 0.03, d * 0.49), v(0, 0.16, d * 0.98)],
          [0, 1, -0.4],
        ),
      { ...flat },
    );
}

/** The line: open envelopes go under a tongue on a roller, and come out shut; then a stamp, from a long way up. */
export const licker = piece({
  id: 'in_i211_2_licker',
  name: 'The licker',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Belts', 9.4, 6, 11, 0.1), skin: skin('sunflower'), belt: skin('one', 'Belts’ colour') },
  build(o, m) {
    const { w } = o;
    const [L, K] = [w * 0.3, w * 0.62];
    const says = ['Second class goes slower. Watch.', 'That one’s a bill. Let it go by.'];
    m.at({ at: [-w / 2 + L / 2, 0, 0] }, () =>
      beltOf(m, { w: L, n: 4, h: 0.68, d: 0.9, skin: o.belt, slow: 12, says }, () =>
        m.at({ at: [0, 0.02, 0] }, () => letter(m, 0.78, 'paper', false)),
      ),
    );
    m.at({ at: [w / 2 - K / 2, 0, 0] }, () =>
      beltOf(m, { w: K, n: 5, h: 0.68, d: 0.9, skin: o.belt, slow: 12, says }, () =>
        m.at({ at: [0, 0.02, 0] }, () => letter(m, 0.78, 'paper')),
      ),
    );
    const x = -w / 2 + L + (w - L - K) / 2;
    m.at({ at: [x, 0, 0] }, () => {
      // Somebody with a big smile and nothing to say, since the mouth is busy.
      m.part(
        o.skin,
        (t) => {
          soft(t, -0.95, 0.95, 1.2, 2.5, 0.0, 0.75, 0.22);
          for (const s of SIDES) soft(t, s * 0.8 - 0.13, s * 0.8 + 0.13, 0, 1.4, 0.5, 0.75, 0.05);
        },
        shiny,
      );
      m.part(
        `${o.skin}-`,
        (t) => {
          for (const s of SIDES) ball(t, s * 0.98, 1.85, 0.4, 0.17, 1, 10, 6);
        },
        shiny,
      );
      m.part('wine', (t) => soft(t, -0.62, 0.62, 1.33, 1.6, -0.03, 0.1, 0.06), satin);
      eyes(m, 0, 2.08, -0.02, 0.32, 0.2);
      m.part(
        'coral',
        (t) => {
          for (const s of SIDES) board(t, round(12, 0.13, s * 0.7, 1.74), -0.012, 0.02);
        },
        flat,
      );
      m.toy(
        {
          name: 'tongue',
          on: true,
          sound: 'squeak',
          says: [
            'Lick.',
            'Nine thousand a day. Peppermint on Fridays.',
            'It asked for a glass of water in 1987.',
          ],
        },
        () =>
          m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 1.46, 0], by: 0.2, every: 1.5 }, () => {
            m.part(
              'flamingo',
              (t) => {
                const way = bend([0, 1.46, 0.1], [0, 1.52, -0.42], [0, 0.78, -0.36], 7);
                const side = (i: number, s: number, up: number): V3 => {
                  const k = i / 7;
                  const wide = 0.4 * (k > 0.8 ? Math.sqrt(1 - ((k - 0.8) / 0.22) * ((k - 0.8) / 0.22)) : 1);
                  return v(s * wide, way[i]![1] + up * (1 - k * 0.3), way[i]![2] - up * k);
                };
                for (let i = 0; i < 7; i++) {
                  facing(
                    t,
                    [side(i, -1, 0.05), side(i + 1, -1, 0.05), side(i + 1, 1, 0.05), side(i, 1, 0.05)],
                    [0, 1, -1],
                  );
                  facing(
                    t,
                    [side(i, -1, -0.05), side(i + 1, -1, -0.05), side(i + 1, 1, -0.05), side(i, 1, -0.05)],
                    [0, -1, 1],
                  );
                  for (const s of SIDES)
                    facing(
                      t,
                      [side(i, s, -0.05), side(i + 1, s, -0.05), side(i + 1, s, 0.05), side(i, s, 0.05)],
                      [s, 0, 0],
                    );
                }
              },
              shiny,
            );
            m.part(
              'flamingo-',
              (t) => pipe(t, bend([0, 1.52, 0.05], [0, 1.58, -0.46], [0, 0.92, -0.42], 6), 0.018, 4),
              satin,
            );
          }),
      );
      m.solid(-0.95, 0.95, -0.5, 0.75, 2.4);
    });
    // The stamp, over the second belt.
    const sx = w / 2 - K * 0.42;
    m.at({ at: [sx, 0, 0] }, () => {
      m.part(
        'gunmetal',
        (t) => {
          for (const s of SIDES) soft(t, s * 0.52 - 0.06, s * 0.52 + 0.06, 0, 2.1, 0.5, 0.64, 0.03);
          soft(t, -0.58, 0.58, 2.0, 2.16, -0.14, 0.64, 0.04);
        },
        shiny,
      );
      m.toy(
        {
          name: 'postmark',
          on: true,
          sound: 'thump',
          says: ['Thump. Collected. Thump. Collected.', 'It stamped its own lunch once.'],
        },
        () =>
          m.move({ k: 'bob', way: [0, -0.5, 0], every: 1.2 }, () => {
            m.part(
              'mahogany',
              (t) =>
                lathe(
                  t,
                  [p(0.07, 1.42), p(0.06, 1.75), p(0.15, 1.92), p(0.15, 2.12), p(0.08, 2.24), p(0, 2.26)],
                  14,
                ),
              shiny,
            );
            m.part('navy', (t) => soft(t, -0.27, 0.27, 1.26, 1.44, -0.27, 0.27, 0.05), shiny);
          }),
      );
      m.solid(-0.58, 0.58, 0.4, 0.66, 2);
    });
    m.place([-w * 0.32, 0, -1.0], 'work', 'work', 180);
    m.place([w * 0.02, 0, -1.05], 'work', 'work', 180);
    m.place([w * 0.42, 0, -1.0], 'work', 'work', 180);
  },
});

/** A letter for the building itself: opened every morning, on a cushion, with a trumpet. */
export const ceremony = piece({
  id: 'in_i211_2_ceremony',
  name: 'The morning letter',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('red'), s: size('How big', 1, 0.7, 1.6, 0.05) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part(o.skin, (t) => soft(t, -0.75, 0.75, 0, 0.014, -2.1, 0.9, 0.005), { ...flat, gloss: 0 });
      m.part(
        'gold',
        (t) => {
          for (const s of SIDES) mat(t, s * 0.66 - 0.03, s * 0.66 + 0.03, -2.05, 0.85, 0.034);
        },
        flat,
      );
      m.part(
        'snow',
        (t) => {
          lathe(
            t,
            [
              p(0, 0.02),
              p(0.46, 0.02),
              p(0.46, 0.14),
              p(0.34, 0.2),
              p(0.27, 0.66),
              p(0.36, 0.76),
              p(0.42, 0.78),
              p(0.42, 0.86),
              p(0, 0.86),
            ],
            20,
          );
        },
        shiny,
      );
      m.part('plum', (t) => soft(t, -0.42, 0.42, 0.85, 1.0, -0.34, 0.34, 0.07), matt);
      m.part(
        'gold',
        (t) => {
          for (const x of SIDES) for (const z of SIDES) ball(t, x * 0.43, 0.92, z * 0.35, 0.05, 1, 7, 4);
        },
        shiny,
      );
      m.solidRound(0, 0, 0.46, 1.2);
      m.toy(
        {
          name: 'letter to the building',
          sound: 'brass',
          says: [
            '“Dear Building. I like your windows. Yours, the building opposite.”',
            '“Dear Building. Are you in?”',
            'It writes back at Christmas.',
          ],
        },
        () =>
          m.at({ at: [0, 1.02, -0.05], lean: 0 }, () => {
            m.part('butter', (t) => soft(t, -0.36, 0.36, 0, 0.5, -0.03, 0.03, 0.012), { gloss: 0.3 });
            m.part(
              'butter--',
              (t) => {
                for (const s of SIDES)
                  facing(
                    t,
                    [
                      v(s * 0.35, 0.02, -0.034),
                      v(s * 0.35, 0.05, -0.034),
                      v(s * 0.04, 0.29, -0.034),
                      v(s * 0.02, 0.26, -0.034),
                    ],
                    [0, 0, -1],
                  );
              },
              flat,
            );
            m.move({ k: 'open', way: [0, 0.44, 0] }, () => {
              m.part('paper', (t) => soft(t, -0.3, 0.3, 0.04, 0.47, -0.012, 0.012, 0.004), flat);
              m.part('tomato', (t) => board(t, heart(0.2, 0.14, 0.33), -0.018, 0.005), flat);
              m.part(
                'blue',
                (t) => {
                  for (let i = 0; i < 3; i++) squiggle(t, 0.24, -0.24, 0.2 - i * 0.065, -0.016, 0.04, i);
                },
                flat,
              );
            });
            m.move({ k: 'open', axis: [1, 0, 0], at: [0, 0.5, 0], by: 2.7 }, () =>
              m.part(
                'butter-',
                (t) => {
                  board(t, [p(-0.36, 0.5), p(0.36, 0.5), p(0, 0.18)], -0.05, 0.016, 0.004);
                },
                { gloss: 0.3 },
              ),
            );
          }),
      );
      for (const s of SIDES) {
        m.part(
          'brass',
          (t) => {
            lathe(
              t,
              [
                p(0, 0),
                p(0.13, 0),
                p(0.12, 0.03),
                p(0.025, 0.05),
                p(0.025, 0.78),
                p(0.05, 0.8),
                p(0.04, 0.88),
                p(0, 0.9),
              ],
              12,
              s * 0.92,
              -1.5,
            );
            lathe(
              t,
              [
                p(0, 0),
                p(0.13, 0),
                p(0.12, 0.03),
                p(0.025, 0.05),
                p(0.025, 0.78),
                p(0.05, 0.8),
                p(0.04, 0.88),
                p(0, 0.9),
              ],
              12,
              s * 0.92,
              0.3,
            );
          },
          shiny,
        );
        m.part(
          'red',
          (t) =>
            pipe(t, bend([s * 0.92, 0.76, -1.5], [s * 0.92, 0.42, -0.6], [s * 0.92, 0.76, 0.3], 8), 0.035, 6),
          matt,
        );
        m.solid(s * 0.92 - 0.06, s * 0.92 + 0.06, -1.55, 0.35, 0.8);
      }
    });
    m.place([0, 0, -1.15], 'watch', 'stand', 180);
  },
});

/** A pigeon who came to deliver one and stayed for the biscuits. */
export const pigeon = piece({
  id: 'in_i211_2_pigeon',
  name: 'Postman pigeon',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 2, 1, 3, 0.1) },
  build(o, m) {
    m.at({ scale: o.s }, () =>
      m.toy(
        {
          name: 'postman pigeon',
          kind: 'once',
          secs: 2.4,
          sound: 'tweet',
          says: ['Sign here. And here. And have you any crumbs?', 'Air mail. Well, I walked the last bit.'],
        },
        () =>
          m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.1, 0], by: 0.14, every: 0.6 }, () => {
            bird(m, {
              c: 'steel',
              wing: 'gunmetal',
              belly: 'mist',
              beak: 'marigold',
              neck: 0.05,
              legs: 0.12,
              head: () => {
                m.part(
                  'blue',
                  (t) => {
                    drum(t, 0, 0.01, 0.055, 0.12, 0.082, 12, 0.015, 0.095);
                    soft(t, -0.06, 0.06, 0.05, 0.065, -0.14, -0.05, 0.006);
                  },
                  satin,
                );
                m.part('gold', (t) => ball(t, 0, 0.09, -0.088, 0.018, 1, 6, 4), shiny);
              },
            });
            m.part(
              'crust',
              (t) => {
                soft(t, 0.13, 0.22, 0.12, 0.29, -0.1, 0.08, 0.025);
                pipe(t, bend([0.17, 0.28, 0], [0.02, 0.44, 0.05], [-0.13, 0.3, 0], 5), 0.012, 4);
              },
              satin,
            );
            m.part('paper', (t) => soft(t, 0.15, 0.2, 0.24, 0.36, -0.08, 0.04, 0.004), flat);
          }),
      ),
    );
  },
});

/** Stamps for the wall: one of them was printed the wrong way up. */
export const stamps = piece({
  id: 'in_i211_2_stamps',
  name: 'Duck stamps',
  shelf: 'walls',
  zero: 'wall',
  params: { n: count('How many', 3, 1, 5), s: size('How tall', 1.3, 0.6, 2, 0.05) },
  build(o, m) {
    const [h, w] = [o.s, o.s * 0.82];
    const cs = ['lagoon', 'coral', 'periwinkle', 'honey', 'pistachio'];
    for (let i = 0; i < o.n; i++) {
      const wrong = i === (o.n > 1 ? 1 : 0);
      const make = () => {
        m.part(
          'paper',
          (t) => {
            const [a, b] = [w / 2, h / 2];
            const q: P2[] = [];
            const side = (
              x0: number,
              y0: number,
              x1: number,
              y1: number,
              nx: number,
              ny: number,
              k: number,
            ) => {
              for (let j = 0; j < k; j++)
                for (const [f, d] of [
                  [0.12, 0],
                  [0.38, 0],
                  [0.5, -0.05],
                  [0.88, -0.05],
                ] as const)
                  q.push(p(x0 + ((x1 - x0) * (j + f)) / k + nx * d, y0 + ((y1 - y0) * (j + f)) / k + ny * d));
            };
            side(-a, -b, a, -b, 0, -1, 5);
            side(a, -b, a, b, 1, 0, 6);
            side(a, b, -a, b, 0, 1, 5);
            side(-a, b, -a, -b, -1, 0, 6);
            board(t, q, -0.05, 0.04);
          },
          { gloss: 0.2 },
        );
        m.part(cs[i % 5]!, (t) => chip(t, 0, -h * 0.4, -0.053, w * 0.78, h * 0.8), flat);
        m.at({ at: [0, -h * 0.26, -0.055] }, () => duck(m, h * 0.56, 0));
      };
      m.at({ at: [(i - (o.n - 1) / 2) * -(w + 0.3), 0, 0], tip: [4, 0, -3, 5, -2][i % 5] }, () => {
        if (wrong)
          m.toy(
            {
              name: 'upside-down duck',
              sound: 'quack',
              says: ['Printed the wrong way up. Worth more than the building.', 'Don’t. It loses its value.'],
            },
            () =>
              m.move({ k: 'open', axis: [0, 0, 1], at: [0, 0, 0], by: Math.PI }, () =>
                m.at({ tip: 180 }, make),
              ),
          );
        else make();
      });
    }
  },
});

/** A cat, posted. */
export const posted = piece({
  id: 'in_i211_2_posted',
  name: 'A cat in an envelope',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('ginger') },
  build(o, m) {
    m.part('butter', (t) => soft(t, -0.85, 0.85, 0, 0.16, -0.5, 0.55, 0.05), { gloss: 0.2 });
    m.part(
      'butter-',
      (t) => {
        for (const s of SIDES)
          facing(
            t,
            [v(s * 0.8, 0.164, -0.46), v(s * 0.72, 0.164, -0.46), v(0, 0.164, 0.02), v(0, 0.164, 0.08)],
            [0, 1, 0],
          );
      },
      flat,
    );
    m.part('butter+', (t) => facing2(t, [v(-0.8, 0.14, 0.52), v(0.8, 0.14, 0.52), v(0, 0.5, 1.0)]), flat);
    m.part('tomato', (t) => mat(t, -0.72, -0.44, -0.4, -0.08, 0.166), flat);
    m.solid(-0.85, 0.85, -0.5, 0.55, 0.3);
    m.toy(
      {
        name: 'cat, first class',
        kind: 'once',
        secs: 2.2,
        sound: 'meow',
        says: [
          'First class. He insisted.',
          'Return to sender: he is the sender.',
          'Weighed as a parcel. He took it badly.',
        ],
      },
      () =>
        m.move(
          { k: 'flicker', at: [0, 0.1, 0.2], by: 0.02, rate: 0.12 },
          () => {
            m.part('butter', (t) => egg(t, 0, 0.2, 0.0, 0.5, 0.14, 0.34, 12, 6), { gloss: 0.2 });
            m.at({ at: [0, 0.26, 0.42], scale: 1.9 }, () => {
              m.part(
                o.skin,
                (t) => {
                  ball(t, 0, 0.02, 0, 0.1, 0.92, 11, 7);
                  for (const s of SIDES) {
                    lathe(t, [p(0.04, 0.085), p(0, 0.16)], 5, s * 0.058, 0.0);
                    ball(t, s * 0.1, -0.03, -0.08, 0.035, 0.7, 7, 4);
                  }
                },
                matt,
              );
              m.part('snow', (t) => ball(t, 0, -0.008, -0.075, 0.04, 0.75, 8, 4), matt);
              m.part(
                'ink',
                (t) => {
                  for (const s of SIDES)
                    pipe(
                      t,
                      bend([s * 0.055, 0.04, -0.092], [s * 0.04, 0.022, -0.1], [s * 0.022, 0.04, -0.098], 3),
                      0.006,
                      4,
                    );
                },
                flat,
              );
              m.part('coral', (t) => ball(t, 0, 0.008, -0.114, 0.011, 0.8, 5, 3), shiny);
            });
          },
          false,
        ),
    );
  },
});

/** Letters that come down a chute, and the basket which has given up. */
export const chute = piece({
  id: 'in_i211_2_chute',
  name: 'Letter chute',
  shelf: 'work',
  zero: 'back',
  params: { h: size('Height', 3.3, 2.2, 4, 0.1), skin: skin('red') },
  build(o, m) {
    const { h } = o;
    m.part(
      o.skin,
      (t) => {
        pipe(
          t,
          [v(0, h, -0.45), v(0, h - 0.6, -0.45), v(0, h - 1.0, -0.55), v(0, h - 1.25, -0.7)],
          [0.32, 0.32, 0.34, 0.42],
          14,
        );
      },
      shiny,
    );
    m.part(
      'gold',
      (t) => {
        hoop(t, 0, h - 0.55, -0.45, 0.33, 0.035, 14, 5);
      },
      shiny,
    );
    m.part(
      'crust',
      (t) =>
        lathe(t, [p(0, 0), p(0.42, 0), p(0.56, 0.52), p(0.5, 0.52), p(0.44, 0.3), p(0, 0.3)], 16, 0, -0.75),
      { gloss: 0.2 },
    );
    for (let i = 0; i < 9; i++)
      m.at(
        {
          at: [cos(i * 2.4) * 0.26, 0.42 + (i % 4) * 0.07, -0.75 + sin(i * 2.4) * 0.24],
          deg: i * 50,
          lean: (i % 3) * 16 - 14,
          tip: (i % 4) * 12 - 16,
        },
        () => letter(m, 0.42, ['paper', 'butter', 'powder', 'blush'][i % 4]!),
      );
    m.toy(
      {
        name: 'letter chute',
        on: true,
        sound: 'swish',
        says: ['Three for you. One for the cat.', 'Out of the way below!'],
      },
      () => {
        for (let i = 0; i < 4; i++)
          m.move({ k: 'ride', way: [0, -(h - 2.0), 0], every: 2.4, phase: i / 4 }, () =>
            m.move(
              { k: 'swing', axis: [0, 0, 1], at: [0, h + 0.4, -0.72], by: 0.14, every: 1.2, phase: i * 0.3 },
              () =>
                m.at({ at: [0, h - 1.4, -0.72], deg: i * 70, tip: i * 20 - 30 }, () =>
                  letter(m, 0.36, ['paper', 'butter', 'powder', 'blush'][i % 4]!),
                ),
            ),
          );
      },
    );
  },
});

/** Two paper planes that have not been told the day is over. */
export const planes = piece({
  id: 'in_i211_2_planes',
  name: 'Paper planes',
  shelf: 'fun',
  zero: 'ceiling',
  solid: 'none',
  params: { r: size('Round', 1.5, 0.6, 3, 0.1), drop: size('How far down', 0.9, 0.3, 2, 0.1) },
  build(o, m) {
    m.toy(
      { name: 'paper planes', on: true, sound: 'swish', says: ['Express.', 'That was somebody’s homework.'] },
      () => {
        for (let i = 0; i < 2; i++)
          m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.07 + i * 0.025 }, () =>
            m.at({ deg: i * 160 }, () =>
              m.move({ k: 'bob', way: [0, 0.3, 0], every: 5 + i }, () =>
                m.at({ at: [o.r + i * 0.4, -o.drop - i * 0.3, 0], tip: 12, scale: 1.7 }, () =>
                  m.part(
                    i ? 'butter' : 'paper',
                    (t) => {
                      for (const s of SIDES) {
                        facing2(t, [v(0, 0, -0.26), v(s * 0.2, 0.05, 0.2), v(s * 0.02, 0, 0.2)]);
                        facing2(t, [v(0, 0, -0.26), v(s * 0.02, 0, 0.2), v(0, -0.07, 0.2)]);
                      }
                    },
                    { crease: 0 },
                  ),
                ),
              ),
            ),
          );
      },
    );
  },
});

/** A letter as big as a bed, for a rug. Whoever wrote it had a lot to say about the weather. */
export const rug = piece({
  id: 'in_i211_2_rug',
  name: 'A letter for a rug',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { w: size('Width', 2.6, 1.4, 4, 0.1), d: size('Length', 1.9, 1, 3, 0.1) },
  build(o, m) {
    const [w, d] = [o.w, o.d];
    m.part('paper', (t) => soft(t, -w / 2, w / 2, 0, 0.012, -d / 2, d / 2, 0.004), { ...flat, gloss: 0.1 });
    m.part(
      'blue',
      (t) => {
        for (let i = 0; i < 5; i++) {
          const z = d * 0.32 - i * d * 0.13;
          const l = [0.6, 0.86, 0.8, 0.88, 0.5][i]! * w;
          const way: V3[] = [];
          for (let k = 0; k <= 22; k++)
            way.push(v(w * 0.43 - (l * k) / 22, 0.032, z + sin(k * 2.1 + i) * 0.045));
          strip(t, way, 0.035);
        }
      },
      flat,
    );
    m.part(
      'tomato',
      (t) =>
        m.at({}, () =>
          flatOutline(
            t,
            heart(0.34).map(([x, y]) => p(x - w * 0.33, y - d * 0.33)),
            0.032,
          ),
        ),
      flat,
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I211-2',
  name: 'Envelope works',
  w: 12,
  d: 7.4,
  h: 3.7,
  floor: 'boards',
  paper: 'plain',
  paint: { wall: 'cream', floor: 'larch', floor2: 'pinewood', one: 'blue', two: 'tomato' },
  says: [
    'I do the corners. It’s the corners they notice.',
    'Peppermint today. Yesterday was leek.',
    'It’s addressed to the building. The building’s busy, so I open it.',
    'We never read them. We do hold them up to the light.',
    'Lick, stamp, thump. Lick, stamp, thump. I dream it.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -1.9, w: 1.5, h: 2.3, c: 'blue' },
    { kind: 'window', wall: 'back', along: 4.6, w: 1.4, h: 0.9, up: 1.55, bars: 'middle', c: 'blue' },
    { kind: 'window', wall: 'back', along: -4.6, w: 1.4, h: 0.9, up: 1.55, bars: 'middle', c: 'blue' },
    { kind: 'window', wall: 'left', along: 2.4, w: 1.1, h: 1.3, up: 1.4, c: 'blue' },
    { kind: 'window', wall: 'front', along: 2.2, w: 2, h: 1.5, up: 1 },
    { kind: 'window', wall: 'front', along: -4.6, w: 1.6, h: 1.5, up: 1 },
  ],
  pieces: [
    { p: 'in_i211_2_flap', wall: ['back', 0], o: { w: 11.9, h: 3.68, deep: 1.4, skin: 'paper' } },
    { p: 'in_i211_2_airmail', wall: ['left', 0, 3.36], o: { w: 7.2 } },
    { p: 'in_i211_2_licker', at: [0.4, 0, 2.35], o: { w: 8.8 } },
    { p: 'in_i211_2_stamps', wall: ['left', -0.9, 2.1], o: { n: 3, s: 1.25 } },
    { p: 'in_i211_2_ceremony', at: [1.6, 0, -0.9], o: { s: 1.05 } },
    { p: 'in_i211_2_rug', at: [-1.7, 0, -0.35], deg: 9 },
    { p: 'in_i211_2_pigeon', at: [3.25, 0, -0.9], deg: 40, o: { s: 2.2 } },
    { p: 'in_i211_2_chute', at: [-5.15, 0, 3.6], o: { h: 3.4 } },
    { p: 'in_i211_2_posted', at: [-4.3, 0, -0.5], deg: -14 },
    { p: 'in_i211_2_planes', at: [0.5, 0, -0.6], o: { r: 1.6, drop: 0.7 } },
    { p: 'in_pallet', at: [5.1, 0, 0.8], deg: 84, o: { n: 5, of: 'papers' } },
    { p: 'in_w3_lamp', at: [1.6, 0, -1.0], o: { drop: 0.8, skin: 'red', power: 1.7, reach: 5 } },
    { p: 'in_w3_lamp', at: [-2.9, 0, 1.2], o: { drop: 0.7, skin: 'blue', power: 1.6, reach: 5.5 } },
    { p: 'in_w3_lamp', at: [4.2, 0, 1.3], o: { drop: 0.7, skin: 'blue', power: 1.4, reach: 5 } },
    { p: 'in_doormat', at: [-1.9, 0, -3.35], o: { w: 1.3 } },
  ],
};
export default room;
