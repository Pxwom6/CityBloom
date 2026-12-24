import { steam } from '../../../kit/shelves/insideHome';
import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  box,
  cos,
  dome,
  drum,
  facing,
  hoop,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  v,
  type P2,
} from '../../../../inside/shapes';
import { appears, flat, shiny, someone, tagOn, TAU } from './_highstreet';

/** The triple-vaulted store: three round roofs, a department under each. Breakfast, bath, bed; people do them in order. */

/** One vault: its end wall in its own colour, and the ribs that hold up what you can't see. */
export const vault = piece({
  id: 'in_c103_3_vault',
  name: 'Vault',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 3.5, 2, 6, 0.1),
    h: size('Height', 3.7, 2.4, 5, 0.1),
    deep: size('Reaches out', 3.4, 0, 8, 0.1),
    n: count('Ribs', 2, 0, 5),
    skin: skin('rose'),
    rib: skin('snow', 'Ribs'),
  },
  build(o, m) {
    const r = o.w / 2;
    const up = o.h - r * 0.82;
    const arc = (k: number, y = 0): P2[] =>
      Array.from({ length: 15 }, (_, i) =>
        p(cos((i / 14) * 3.14159) * k, up + sin((i / 14) * 3.14159) * k * 0.82 + y),
      );
    m.part(o.skin, (t) => board(t, [p(-r, 0), p(r, 0), ...arc(r)], -0.05, 0.05), { gloss: 0.08, crease: 20 });
    // Sunbeams of the same colour, going up from the middle.
    m.part(
      `${o.skin}+`,
      (t) => {
        for (let i = 0; i < 7; i += 1) {
          const [a, b] = [((i + 0.28) / 7) * 3.14159, ((i + 0.72) / 7) * 3.14159];
          board(
            t,
            [
              p(cos(a) * r * 0.42, up + sin(a) * r * 0.34),
              p(cos(a) * r * 0.92, up + sin(a) * r * 0.75),
              p(cos(b) * r * 0.92, up + sin(b) * r * 0.75),
              p(cos(b) * r * 0.42, up + sin(b) * r * 0.34),
            ],
            -0.06,
            0.012,
          );
        }
      },
      flat,
    );
    m.part(
      o.rib,
      (t) => {
        for (let k = 0; k <= o.n; k++) {
          const z = -0.08 - (k * o.deep) / Math.max(1, o.n);
          pipe(
            t,
            arc(r - 0.04).map(([x, y]) => v(x, y, z)),
            0.07,
            6,
          );
        }
        if (o.n)
          for (const i of [4, 7, 10]) {
            const [x, y] = arc(r - 0.04)[i]!;
            pipe(t, [v(x, y, -0.05), v(x, y, -0.08 - o.deep)], 0.035, 5);
          }
      },
      { gloss: 0.4 },
    );
  },
});

/** A pillar where two vaults come down, square and stout, with a clock's worth of tiles round its foot. */
export const pier = piece({
  id: 'in_c103_3_pier',
  name: 'Pier',
  shelf: 'walls',
  zero: 'middle',
  params: { h: size('Height', 2.3, 1, 4, 0.1), skin: skin('snow') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        soft(t, -0.17, 0.17, 0, o.h, -0.17, 0.17, 0.04, true);
        soft(t, -0.24, 0.24, 0, 0.2, -0.24, 0.24, 0.03, true);
        soft(t, -0.24, 0.24, o.h - 0.14, o.h, -0.24, 0.24, 0.04);
      },
      { gloss: 0.4 },
    );
  },
});

/** An egg you could go for a swim in. Its hat comes off. */
export const egg = piece({
  id: 'in_c103_3_egg',
  name: 'Boiled egg',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1, 0.6, 1.6, 0.05), skin: skin('teal') },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part(
        o.skin,
        (t) =>
          lathe(
            t,
            [
              p(0, 0),
              p(0.42, 0),
              p(0.42, 0.06),
              p(0.16, 0.18),
              p(0.16, 0.26),
              p(0.4, 0.46),
              p(0.5, 0.78),
              p(0.45, 0.78),
              p(0.3, 0.5),
              p(0, 0.45),
            ],
            18,
          ),
        shiny,
      );
      m.part('snow', (t) => lathe(t, [p(0.471, 0.58), p(0.486, 0.62), p(0.505, 0.7), p(0.51, 0.73)], 18), {
        gloss: 0.6,
      });
      const shell = (y: number) =>
        0.47 * Math.sqrt(Math.max(0, 1 - ((y - 0.95) / 0.64) * ((y - 0.95) / 0.64)));
      m.part(
        'peach',
        (t) =>
          lathe(
            t,
            [
              p(0.3, 0.52),
              ...[0.62, 0.8, 0.95, 1.1, 1.2].map((y) => p(shell(y), y)),
              p(shell(1.2) - 0.05, 1.21),
            ],
            18,
          ),
        { gloss: 0.35 },
      );
      m.part('snow', (t) => drum(t, 0, 0, 1.13, 1.17, 0.4, 18, 0), { gloss: 0.4 });
      m.part('sunflower', (t) => ball(t, 0, 1.13, 0, 0.25, 0.5, 14, 6), { gloss: 0.9 });
      m.toy(
        {
          name: 'egg',
          kind: 'once',
          secs: 3.4,
          sound: 'pop',
          says: [
            'Four minutes. We rang a bell.',
            'Runny in the middle. It has been runny since Easter.',
            'It tips its hat. It’s a very polite egg.',
          ],
        },
        () => {
          m.move({ k: 'open', axis: [0, 0, 1], at: [0.4, 1.2, 0], by: -1.0, time: 0.3 }, () => {
            m.part(
              'peach',
              (t) =>
                lathe(
                  t,
                  [
                    p(shell(1.2) + 0.01, 1.2),
                    ...[1.32, 1.44, 1.53].map((y) => p(shell(y) + 0.01, y)),
                    p(0, 1.6),
                  ],
                  18,
                ),
              { gloss: 0.35 },
            );
            m.part('peach-', (t) => drum(t, 0, 0, 1.2, 1.215, shell(1.2), 18, 0), flat);
          });
          steam(m, 0, 1.3, 0, 2, 'snow', 1.6);
          // A soldier, on parade.
          m.move({ k: 'bob', way: [0, 0.42, 0], every: 1.7 }, () =>
            m.at({ at: [-0.1, 0.72, 0.1], tip: 14 }, () => {
              m.part('toast', (t) => soft(t, -0.1, 0.1, 0, 0.46, -0.05, 0.05, 0.02), { gloss: 0.1 });
              m.part(
                'ink',
                (t) => {
                  for (const s of [-1, 1]) ball(t, s * 0.04, 0.34, -0.055, 0.015, 1, 6, 4);
                },
                shiny,
              );
            }),
          );
        },
      );
    });
    m.place([0.35 * o.s, 0, -1.0 * o.s], 'watch', 'stand', 170);
  },
});

/** The toaster. It has been on the whole time. */
export const toaster = piece({
  id: 'in_c103_3_toaster',
  name: 'Toaster',
  shelf: 'kitchen',
  zero: 'middle',
  solid: 'none',
  params: { skin: skin('tomato'), s: size('How big', 1.6, 1, 3, 0.1) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part(o.skin, (t) => soft(t, -0.24, 0.24, 0.02, 0.3, -0.12, 0.12, 0.07), shiny);
      m.part(
        'chrome',
        (t) => {
          soft(t, -0.19, 0.19, 0.285, 0.305, -0.085, 0.085, 0.01);
          for (const s of [-1, 1]) soft(t, s * 0.24 - 0.02, s * 0.24 + 0.02, 0, 0.07, -0.11, 0.11, 0.01);
          ball(t, -0.26, 0.2, 0, 0.026, 1, 7, 4);
        },
        shiny,
      );
      m.toy(
        {
          name: 'toaster',
          kind: 'once',
          secs: 1.4,
          sound: 'pop',
          says: ['Ping! That’s another ceiling.', 'Golden. Well. Brown. Well. It’s warm.'],
        },
        () => {
          for (const z of [-0.045, 0.045])
            m.move({ k: 'bob', way: [0, 0.75, 0], every: 0.8, phase: z > 0 ? 0 : -0.08 }, () => {
              m.part(
                'bread',
                (t) =>
                  board(
                    t,
                    [
                      p(-0.12, 0.12),
                      p(0.12, 0.12),
                      p(0.13, 0.32),
                      p(0.09, 0.37),
                      p(-0.09, 0.37),
                      p(-0.13, 0.32),
                    ],
                    z - 0.018,
                    0.036,
                    0.008,
                  ),
                { gloss: 0.05 },
              );
            });
        },
      );
    });
  },
});

/** A bath on claws, run over with foam, and somebody's duck. */
export const bath = piece({
  id: 'in_c103_3_bath',
  name: 'Bath, full',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Length', 2.1, 1.4, 3, 0.1), skin: skin('pool') },
  build(o, m) {
    const [a, b] = [o.w / 2, 0.52];
    const ring = (k: number, y: number) =>
      Array.from({ length: 22 }, (_, i) =>
        v(cos((i / 22) * TAU) * (a - 0.52 + 0.52 * k), y, sin((i / 22) * TAU) * b * k),
      );
    const rows = [ring(0.55, 0.2), ring(0.85, 0.34), ring(1, 0.72), ring(1.04, 0.8)];
    m.part(
      o.skin,
      (t) => {
        for (let r = 0; r + 1 < rows.length; r++)
          for (let i = 0; i < 22; i++) {
            const j = (i + 1) % 22;
            const q = [rows[r]![i]!, rows[r]![j]!, rows[r + 1]![j]!, rows[r + 1]![i]!];
            facing(t, q, [q[0]![0], -0.4, q[0]![2] * 2]);
          }
      },
      shiny,
    );
    m.part('snow', (t) => pipe(t, [...ring(1.03, 0.8), ring(1.03, 0.8)[0]!], 0.055, 6), shiny);
    m.part(
      'gold',
      (t) => {
        for (const s of [-1, 1])
          for (const z of [-1, 1]) {
            pipe(
              t,
              [
                v(s * (a - 0.4), 0.32, z * 0.32),
                v(s * (a - 0.22), 0.18, z * 0.4),
                v(s * (a - 0.3), 0.05, z * 0.42),
              ],
              [0.09, 0.07, 0.05],
              7,
            );
            ball(t, s * (a - 0.3), 0.05, z * 0.44, 0.08, 0.7, 8, 5);
          }
        pipe(
          t,
          [
            v(a - 0.02, 0.8, 0),
            v(a + 0.02, 1.12, 0),
            v(a - 0.12, 1.24, 0),
            v(a - 0.3, 1.18, 0),
            v(a - 0.3, 1.1, 0),
          ],
          0.045,
          7,
        );
        for (const z of [-0.14, 0.14]) {
          pipe(t, [v(a, 0.84, z), v(a, 0.98, z)], 0.026, 6);
          hoop(t, a, 1.0, z, 0.055, 0.02, 9, 4);
        }
      },
      shiny,
    );
    m.toy(
      {
        name: 'bath',
        kind: 'once',
        secs: 4.5,
        sound: 'bubbles',
        says: ['It’s only on display. That’s not stopping anyone.', 'Blub.', 'The duck is staff.'],
      },
      () => {
        m.part(
          'snow',
          (t) => {
            for (let i = 0; i < 17; i++) {
              const an = i * 2.4;
              const k = Math.sqrt((i + 0.5) / 17);
              ball(
                t,
                cos(an) * (a - 0.18) * k,
                0.8 + (1 - k) * 0.18,
                sin(an) * (b - 0.08) * k,
                0.17 + ((i * 5) % 4) * 0.025,
                0.85,
                8,
                5,
              );
            }
            ball(t, -a * 0.6, 0.66, -b - 0.02, 0.13, 1.1, 8, 5);
            ball(t, -a * 0.5, 0.45, -b + 0.02, 0.08, 1.2, 7, 4);
          },
          { gloss: 0.3 },
        );
        m.move(
          { k: 'bob', way: [0, 0.07, 0], every: 1.4 },
          () =>
            m.at({ at: [-0.18, 0.98, -0.12], deg: -35, scale: 1.9 }, () => {
              m.part(
                'sunflower',
                (t) => {
                  ball(t, 0, 0.06, 0.02, 0.1, 0.72, 10, 5);
                  ball(t, 0, 0.17, -0.06, 0.062, 1, 9, 5);
                },
                { gloss: 0.9 },
              );
              m.part('marigold', (t) => soft(t, -0.025, 0.025, 0.155, 0.175, -0.16, -0.1, 0.008));
              m.part(
                'ink',
                (t) => {
                  for (const s of [-1, 1]) ball(t, s * 0.033, 0.19, -0.105, 0.009, 1, 5, 3);
                },
                shiny,
              );
              m.part('tomato', (t) => lathe(t, [p(0.07, 0.215), p(0.05, 0.25), p(0, 0.265)], 9, 0, -0.06), {
                gloss: 0.4,
              });
            }),
          false,
        );
        for (let i = 0; i < 9; i++) {
          const [x, z] = [cos(i * 2.4) * a * 0.6, sin(i * 2.4) * 0.3];
          m.move(
            {
              k: 'ride',
              way: [cos(i * 1.7) * 0.3, 1.7, sin(i) * 0.2],
              every: 2.4 + (i % 3) * 0.5,
              phase: (i * 0.29) % 1,
            },
            () =>
              appears(m, [x, 1, z], () =>
                m.part('ice', (t) => ball(t, x, 1, z, 0.07 + (i % 3) * 0.025, 1, 9, 6), { gloss: 1 }),
              ),
          );
        }
      },
    );
    m.solid(-a, a, -b, b, 0.85);
    m.place([-0.5, 0, -b - 0.55], 'shop', 'stand', 180);
  },
});

/** Towels, rolled, to the top; one of them has ears. */
export const towels = piece({
  id: 'in_c103_3_towels',
  name: 'Towels',
  shelf: 'shop',
  zero: 'back',
  params: { w: size('Width', 1.7, 1, 3, 0.1), n: count('Shelves', 4, 2, 5) },
  build(o, m) {
    const cs = ['pool', 'snow', 'icing', 'mintice', 'butter', 'lilac'];
    const each = 0.42;
    const H = o.n * each + 0.12;
    m.part(
      'snow',
      (t) => {
        for (const s of [-1, 1]) soft(t, s * (o.w / 2) - 0.03, s * (o.w / 2) + 0.03, 0, H, -0.46, 0, 0.012);
        for (let i = 0; i <= o.n; i++) box(t, -o.w / 2, o.w / 2, 0.08 + i * each, 0.12 + i * each, -0.45, 0);
      },
      { gloss: 0.5 },
    );
    const k = Math.floor((o.w - 0.1) / 0.3);
    for (let i = 0; i < o.n; i++)
      for (let j = 0; j < k; j++) {
        const [x, y] = [(j - (k - 1) / 2) * 0.3, 0.26 + i * each];
        const c = cs[(i * 2 + j) % 6]!;
        m.at({ at: [x, y, -0.23], lean: 90 }, () => {
          m.part(c, (t) => drum(t, 0, 0, -0.22, 0.24, 0.14, 11, 0.03), { gloss: 0 });
          m.part(
            `${c}-`,
            (t) => {
              for (const q of [0.05, 0.095]) hoop(t, 0, 0.24, 0, q, 0.011, 9, 3);
            },
            flat,
          );
        });
      }
    m.toy(
      {
        name: 'towel',
        kind: 'once',
        secs: 1.8,
        sound: 'squeak',
        says: ['That one’s a rabbit. Lovely and soft. Please put it back.', 'Extra fluffy. Extra surprised.'],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.1, 0], every: 0.6 }, () => {
          const y = 0.12 + o.n * each;
          m.part(
            'snow',
            (t) => {
              ball(t, 0.3, y + 0.14, -0.24, 0.16, 0.9, 10, 6);
              ball(t, 0.3, y + 0.28, -0.33, 0.1, 1, 9, 5);
              for (const s of [-1, 1]) ball(t, 0.3 + s * 0.05, y + 0.46, -0.31, 0.035, 3, 7, 5);
            },
            { gloss: 0 },
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) ball(t, 0.3 + s * 0.04, y + 0.3, -0.42, 0.013, 1, 5, 3);
            },
            shiny,
          );
          m.part('icing', (t) => ball(t, 0.3, y + 0.265, -0.43, 0.014, 1, 5, 3));
        }),
    );
    m.place([0, 0, -1], 'shop', 'stand', 180);
  },
});

/** The bed they can't sell. */
export const bed = piece({
  id: 'in_c103_3_bed',
  name: 'Bed with somebody in it',
  shelf: 'beds',
  zero: 'back',
  solid: 'own',
  params: { w: size('Width', 1.9, 1.2, 2.6, 0.1), l: size('Length', 2.5, 1.8, 3, 0.1), quilt: skin('dusk') },
  build(o, m) {
    const [x, l] = [o.w / 2, o.l];
    m.part(
      'gold',
      (t) => {
        const arc = (y: number, h: number, z: number) => {
          const q = Array.from({ length: 11 }, (_, i) =>
            v(cos((i / 10) * 3.14159) * x, y + sin((i / 10) * 3.14159) * h, z),
          );
          pipe(t, q, 0.045, 7);
          for (const s of [-1, 1]) {
            pipe(t, [v(s * x, 0, z), v(s * x, y, z)], 0.05, 7);
            ball(t, s * x, y + 0.04, z, 0.08, 1, 8, 5);
          }
          for (let i = 2; i < 9; i += 1.5)
            pipe(
              t,
              [
                v(cos((i / 10) * 3.14159) * x, 0.4, z),
                v(cos((i / 10) * 3.14159) * x, y + sin((i / 10) * 3.14159) * h, z),
              ],
              0.02,
              5,
            );
        };
        arc(1.0, 0.5, -0.08);
        arc(0.6, 0.22, -l + 0.06);
      },
      shiny,
    );
    m.part(
      'snow',
      (t) => {
        soft(t, -x + 0.04, x - 0.04, 0.3, 0.6, -l + 0.12, -0.12, 0.09);
        soft(t, -0.52, 0.52, 0.58, 0.8, -0.6, -0.16, 0.09);
      },
      { gloss: 0.05 },
    );
    m.toy(
      {
        name: 'somebody asleep',
        kind: 'once',
        secs: 4,
        sound: 'creak',
        says: [
          'Zzz… five more minutes… zzz…',
          'He came in to try it. That was the January sale.',
          'He’s included. We’ve had to put a price on him.',
        ],
      },
      () => {
        m.at({ at: [0, 0.68, -0.98], lean: 90 }, () =>
          m.at({ at: [0, -0.95, 0], lean: 0 }, () =>
            someone(
              m,
              { face: { skin: 2, hair: 6, cut: 0, hat: 0, shirt: 2, glasses: false }, age: 58, wear: 'none' },
              { armL: [10, -20], armR: [10, 20] },
            ),
          ),
        );
        m.part(
          'tomato',
          (t) =>
            pipe(
              t,
              [v(0, 0.84, -0.3), v(0.12, 0.9, -0.16), v(0.34, 0.86, -0.18), v(0.42, 0.78, -0.22)],
              [0.17, 0.12, 0.07, 0.03],
              9,
            ),
          { gloss: 0 },
        );
        m.part('snow', (t) => ball(t, 0.44, 0.76, -0.24, 0.06, 1, 8, 5), { gloss: 0 });
        // The quilt, and the lump, which goes up and down.
        m.move(
          { k: 'bob', way: [0, 0.07, 0], every: 2.6 },
          () => {
            m.part(
              o.quilt,
              (t) => {
                ball(t, 0, 0.62, -1.35, 0.44, 0.75, 13, 7);
                soft(t, -x - 0.02, x + 0.02, 0.36, 0.68, -l + 0.34, -0.86, 0.12);
              },
              { gloss: 0.05 },
            );
            m.part(
              'butter',
              (t) => {
                for (let i = 0; i < 8; i++) {
                  const [a, b] = [((i % 4) - 1.5) * x * 0.5, -1.55 - Math.floor(i / 4) * 0.42];
                  if (Math.abs(a) > 0.3) ball(t, a, 0.68, b, 0.055, 0.35, 7, 3);
                }
              },
              { gloss: 0.2 },
            );
          },
          false,
        );
        m.part('snow', (t) => soft(t, -x - 0.03, x + 0.03, 0.42, 0.71, -0.98, -0.78, 0.08), { gloss: 0.05 });
        // Two feet out at the end, and what they come to.
        m.part(
          '#e8b48f',
          (t) => {
            for (const s of [-1, 1]) {
              ball(t, s * 0.13, 0.78, -l + 0.26, 0.085, 1.5, 9, 6);
              for (let k = 0; k < 4; k++)
                ball(t, s * 0.13 + (k - 1.5) * 0.04, 0.9, -l + 0.24, 0.026, 1, 6, 4);
            }
          },
          { gloss: 0.3 },
        );
        m.move({ k: 'swing', axis: [0, 0, 1], at: [-0.13, 0.9, -l + 0.16], by: 0.3, every: 0.9 }, () => {
          m.part('tomato', (t) => pipe(t, [v(-0.13, 0.86, -l + 0.17), v(-0.2, 0.7, -l + 0.02)], 0.012, 4));
          m.at({ at: [-0.3, 0.58, -l - 0.02], tip: -10 }, () => tagOn(m, 0.36, 3));
        });
        for (let i = 0; i < 3; i++)
          m.move({ k: 'flicker', at: [-0.2, 1.0, -0.3], by: 0.3, rate: 0.4 + i * 0.11, rise: 0.8 }, () =>
            appears(m, [-0.2, 1, -0.3], () =>
              m.part('powder', (t) => ball(t, -0.22 - i * 0.05, 1.06, -0.3, 0.075, 1, 8, 5), {
                gloss: 0.2,
                casts: false,
              }),
            ),
          );
      },
    );
    m.solid(-x, x, -l, 0, 0.9);
  },
});

/** Sheep, going over the bed one at a time so that anybody can count them. */
export const sheep = piece({
  id: 'in_c103_3_sheep',
  name: 'Sheep to count',
  shelf: 'show',
  zero: 'wall',
  params: { r: size('How far', 1.2, 0.6, 2, 0.05), n: count('Sheep', 4, 1, 6) },
  build(o, m) {
    m.toy(
      {
        name: 'sheep',
        on: true,
        sound: 'chime',
        says: ['Forty-one… forty-two… you made me lose my place.', 'That one’s been round before.'],
      },
      () => {
        m.part(
          'gold',
          (t) => {
            const q = round(28, o.r).map(([x, y]) => v(x, y, -0.1));
            pipe(t, [...q, q[0]!], 0.022, 5);
            ball(t, 0, 0, -0.08, 0.07, 1, 8, 5);
            for (let i = 0; i < 4; i++)
              pipe(t, [v(0, 0, -0.08), v(cos(i * 1.57) * o.r, sin(i * 1.57) * o.r, -0.1)], 0.014, 4);
          },
          shiny,
        );
        for (let i = 0; i < o.n; i++)
          m.move({ k: 'spin', axis: [0, 0, 1], at: [0, 0, 0], rate: 0.05 }, () =>
            m.at({ tip: (i * 360) / o.n }, () =>
              m.at({ at: [0, o.r + 0.1, -0.16] }, () => {
                m.part(
                  'snow',
                  (t) => {
                    ball(t, 0, 0.1, 0, 0.16, 0.75, 9, 5);
                    for (const [x, y] of [
                      [-0.1, 0.17],
                      [0.03, 0.21],
                      [0.12, 0.14],
                    ] as const)
                      ball(t, x, y, -0.02, 0.075, 1, 7, 4);
                  },
                  { gloss: 0 },
                );
                m.part(
                  'ink',
                  (t) => {
                    ball(t, -0.2, 0.14, -0.02, 0.07, 1, 8, 5);
                    for (const x of [-0.08, 0.09])
                      for (const z of [-0.05, 0.05]) pipe(t, [v(x, 0.05, z), v(x, -0.09, z)], 0.02, 4);
                  },
                  { gloss: 0.5 },
                );
              }),
            ),
          );
      },
    );
  },
});

/** A block of soap to sit on. Slowly, you get lower. */
export const soap = piece({
  id: 'in_c103_3_soap',
  name: 'Soap to sit on',
  shelf: 'seats',
  zero: 'middle',
  params: { skin: skin('mintice') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        soft(t, -0.46, 0.46, 0, 0.4, -0.3, 0.3, 0.12);
      },
      { gloss: 0.8 },
    );
    m.part(
      `${o.skin}-`,
      (t) => {
        const q = Array.from({ length: 17 }, (_, i) =>
          v(cos((i / 16) * TAU) * 0.28, 0.405, sin((i / 16) * TAU) * 0.15),
        );
        pipe(t, q, 0.014, 4);
      },
      flat,
    );
    m.part(
      'snow',
      (t) => {
        for (const [x, z, r] of [
          [-0.42, -0.26, 0.1],
          [-0.52, -0.1, 0.08],
          [0.45, 0.2, 0.11],
          [0.5, 0.02, 0.07],
        ] as const)
          dome(t, x, 0, z, r, r, 8, 3);
      },
      { gloss: 0.3 },
    );
    m.place([0, 0.41, 0], 'rest', 'sit');
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C103-3',
  name: 'Triple-vaulted store',
  w: 11.4,
  d: 6.8,
  h: 4.1,
  floor: 'tiles',
  paper: 'plain',
  paint: {
    floor: 'ivory',
    floor2: 'oat',
    wall: 'cream',
    trim: 'snow',
    wood: 'birch',
    one: 'teal',
    two: 'sunflower',
    three: 'rose',
  },
  says: [
    'Breakfast, bath, bed. Most people get as far as bed.',
    'Shh. Third department.',
    'You can try the bath. Do try the bath. You’ll need a ticket.',
    'We sell the toaster with the crumbs already in.',
    'He woke up in spring, and bought a pillow.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.6, h: 2.5, top: 'arch', glass: true, c: 'teal' },
    { kind: 'window', wall: 'front', along: 3.8, w: 2.2, h: 1.6, up: 0.9, top: 'arch', bars: 'middle' },
    { kind: 'window', wall: 'front', along: -3.8, w: 2.2, h: 1.6, up: 0.9, top: 'arch', bars: 'middle' },
    { kind: 'window', wall: 'left', along: 0.4, w: 1.6, h: 1.8, up: 0.9, top: 'arch', bars: 'cross' },
  ],
  pieces: [
    // Three floors, three roofs.
    { p: 'in_hs_dais', at: [3.8, 0, 0.9], o: { w: 3.7, d: 5, h: 0.08, skin: 'butter', edge: 'sunflower' } },
    { p: 'in_hs_dais', at: [0, 0, 0.9], o: { w: 3.7, d: 5, h: 0.08, skin: 'powder', edge: 'pool' } },
    { p: 'in_hs_dais', at: [-3.8, 0, 0.9], o: { w: 3.7, d: 5, h: 0.08, skin: 'mauve', edge: 'plum' } },
    { p: 'in_c103_3_vault', wall: ['back', -3.8], o: { w: 3.6, h: 3.75, deep: 3, n: 2, skin: 'marigold' } },
    { p: 'in_c103_3_vault', wall: ['back', 0], o: { w: 3.6, h: 3.75, deep: 3, n: 2, skin: 'verdigris' } },
    { p: 'in_c103_3_vault', wall: ['back', 3.8], o: { w: 3.6, h: 3.75, deep: 3, n: 2, skin: 'dusk' } },
    { p: 'in_c103_3_pier', at: [1.9, 0, 0.35], o: { h: 2.25 } },
    { p: 'in_c103_3_pier', at: [-1.9, 0, 0.35], o: { h: 2.25 } },
    // Breakfast.
    { p: 'in_c103_3_egg', at: [4.55, 0.08, 1.9], o: { s: 1.05, skin: 'teal' } },
    {
      p: 'in_table',
      at: [3.05, 0.08, 0.5],
      o: { w: 1.3, d: 0.9, laid: 'breakfast', places: 2, cloth: true, skin: 'tomato' },
    },
    { p: 'in_chair', at: [3.05, 0.08, -0.35], deg: 180, o: { skin: 'tomato' } },
    { p: 'in_chair', at: [4.05, 0.08, 0.5], deg: 90, o: { skin: 'tomato' } },
    {
      p: 'in_shelves',
      at: [2.75, 0.08, 3.3],
      o: { w: 1.6, h: 1.0, n: 1, of: 'honey', skin: 'snow', big: 1.8 },
    },
    { p: 'in_c103_3_toaster', at: [2.75, 1.13, 3.08], deg: 8, o: { s: 1.6 } },
    // Bath.
    { p: 'in_c103_3_bath', at: [-0.1, 0.08, 1.35], deg: 8, o: { w: 2.2 } },
    { p: 'in_c103_3_towels', at: [0.65, 0.08, 3.3], o: { w: 1.7, n: 4 } },
    { p: 'in_c103_3_soap', at: [0.95, 0.08, -0.75], deg: -20 },
    // Bed.
    { p: 'in_c103_3_bed', at: [-3.9, 0.08, 3.2], o: { w: 1.9, l: 2.5 } },
    { p: 'in_c103_3_sheep', wall: ['back', 3.8, 2.35], o: { r: 0.95, n: 4 } },
    { p: 'in_side_table', at: [-2.45, 0.08, 2.75], o: { on: 'lamp', skin: 'birch' } },
    { p: 'in_rug', at: [-3.9, 0.08, -0.4], o: { w: 1.9, d: 1.1, round: true, kind: 'plain', a: 'butter' } },
    // In the middle of all of it, somebody to pay.
    { p: 'in_till', at: [-2.0, 0, -2.25], deg: -10, o: { w: 1.6, skin: 'teal', front: 'dots' } },
    { p: 'in_plant', at: [5.2, 0, -2.6], o: { h: 1.1, kind: 0 } },
    { p: 'in_pendant', at: [3.1, 0, 0.4], o: { kind: 'teacup', drop: 0.9, skin: 'tomato' } },
    { p: 'in_pendant', at: [-0.1, 0, 0.2], o: { kind: 'ball', drop: 0.7, skin: 'ice' } },
    { p: 'in_pendant', at: [-3.3, 0, 0.1], o: { kind: 'star', drop: 0.8, skin: 'sunflower' } },
  ],
};
export default room;
