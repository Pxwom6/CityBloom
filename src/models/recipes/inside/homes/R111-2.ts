import type { RoomRecipe } from '../../../../inside/recipe';
import { piece, size, skin } from '../../../../inside/furniture';
import {
  ball,
  board,
  box,
  cos,
  drum,
  lathe,
  p,
  pipe,
  rad,
  round,
  sin,
  soft,
  v,
  type Tris,
} from '../../../../inside/shapes';
import { shiny, satin, matt, flat, TAU, show, rod, ring, lamp, eyes, animal, flower } from './_terraces';

/** The seat that goes all the way round the bay, with cushions, a book left open and a draught. */
export const seat = piece({
  id: 'in_r111_2_seat',
  name: 'Window seat',
  shelf: 'seats',
  zero: 'back',
  params: {
    w: size('Width', 2, 0.6, 7, 0.05),
    skin: skin('pine'),
    pad: skin('tomato', 'Cushion'),
    n: size('Drawers', 3, 0, 8, 1),
  },
  build(o, m) {
    const w = o.w / 2;
    m.part(o.skin, (t) => soft(t, -w, w, 0, 0.4, -0.5, 0, 0.015), satin);
    m.part(
      `${o.skin}+`,
      (t) => {
        for (let i = 0; i < o.n; i++) {
          const e = (o.w - 0.1) / o.n;
          const x = -w + 0.05 + e * (i + 0.5);
          soft(t, x - e / 2 + 0.03, x + e / 2 - 0.03, 0.08, 0.34, -0.52, -0.49, 0.01);
        }
      },
      satin,
    );
    m.part(
      'brass',
      (t) => {
        for (let i = 0; i < o.n; i++) {
          const e = (o.w - 0.1) / o.n;
          ball(t, -w + 0.05 + e * (i + 0.5), 0.22, -0.535, 0.024, 1, 6, 4);
        }
      },
      shiny,
    );
    m.part(o.pad, (t) => soft(t, -w + 0.01, w - 0.01, 0.4, 0.51, -0.51, -0.02, 0.05), matt);
    const seats = Math.max(1, Math.floor(o.w / 1.3));
    for (let i = 0; i < seats; i++) m.place([-w + (o.w * (i + 0.5)) / seats, 0.48, -0.3], 'rest', 'sit');
  },
});

/** The gramophone. The horn came off a ship, or a very large flower. */
export const gramophone = piece({
  id: 'in_r111_2_gramophone',
  name: 'Gramophone',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { s: size('How big', 1, 0.5, 2, 0.05), skin: skin('sunflower') },
  build(o, m) {
    m.solid(-0.42 * o.s, 0.42 * o.s, -0.4 * o.s, 0.4 * o.s, 1);
    m.at({ scale: o.s }, () => {
      m.part(
        'oak',
        (t) => {
          soft(t, -0.42, 0.42, 0.06, 0.62, -0.38, 0.38, 0.02);
          soft(t, -0.46, 0.46, 0.62, 0.68, -0.42, 0.42, 0.015);
          for (const x of [-0.36, 0.36]) for (const z of [-0.32, 0.32]) ball(t, x, 0.04, z, 0.05, 0.9, 7, 4);
        },
        satin,
      );
      m.part(
        'larch',
        (t) => {
          for (const x of [-0.2, 0.2]) soft(t, x - 0.17, x + 0.17, 0.12, 0.56, -0.4, -0.37, 0.012);
        },
        satin,
      );
      m.toy(
        {
          name: 'gramophone',
          kind: 'once',
          secs: 7,
          sound: 'jukebox',
          says: [
            'Grandma’s record. She’s on it, coughing.',
            'It only plays the one. It’s a good one.',
            'Everybody up. Mind the seedlings.',
            'You have to wind it, and hum the middle bit.',
          ],
        },
        () => {
          m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.6 }, () => {
            m.part(
              'ink',
              (t) => {
                drum(t, 0, 0, 0.7, 0.722, 0.33, 22);
              },
              shiny,
            );
            m.part('tomato', (t) => ring(t, 0, 0.725, 0, 0, 0.12, 14), flat);
            m.part('snow', (t) => box(t, 0.05, 0.1, 0.725, 0.727, -0.02, 0.02), flat);
          });
          // The horn breathes in and out.
          m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.8, 0.3], by: 0.06, every: 0.6 }, () =>
            m.at({ at: [0, 0.98, 0.16], lean: 34 }, () => {
              const petals = 9;
              const at = (k: number, a: number): [number, number, number] => {
                const R = 0.045 + 0.72 * k * k * (1 + 0.1 * k * cos(a * petals));
                const z = 0.35 - k * 1.05 + 0.1 * k * k * k * k;
                return [cos(a) * R, sin(a) * R, z];
              };
              const N = petals * 4;
              const K = [0, 0.25, 0.45, 0.62, 0.76, 0.88, 1];
              const skinOf = (t: Tris, inside: boolean, only: (i: number) => boolean) => {
                for (let i = 0; i < N; i++) {
                  if (!only(i)) continue;
                  const [a, b] = [(i * TAU) / N, ((i + 1) * TAU) / N];
                  for (let j = 0; j + 1 < K.length; j++) {
                    const q = [at(K[j]!, a), at(K[j]!, b), at(K[j + 1]!, b), at(K[j + 1]!, a)];
                    const r = inside ? q : [...q].reverse();
                    t.push(...r[0]!, ...r[1]!, ...r[2]!, ...r[0]!, ...r[2]!, ...r[3]!);
                  }
                }
              };
              m.part(o.skin, (t) => skinOf(t, true, (i) => i % 4 < 2), { gloss: 1, crease: 80 });
              m.part(
                `${o.skin}-`,
                (t) => {
                  skinOf(t, true, (i) => i % 4 >= 2);
                },
                { gloss: 1, crease: 80 },
              );
              m.part('tomato', (t) => skinOf(t, false, () => true), { gloss: 1, crease: 80 });
            }),
          );
          m.part(
            'brass',
            (t) => {
              pipe(
                t,
                [v(0, 0.68, 0.34), v(0, 1.0, 0.42), v(0, 1.18, 0.34), v(0, 1.17, 0.4)],
                [0.05, 0.05, 0.05, 0.045],
                8,
              );
              pipe(
                t,
                [v(0.3, 0.72, 0.28), v(0.3, 0.82, 0.28), v(0.14, 0.8, 0.06), v(0.12, 0.74, 0.02)],
                0.02,
                6,
              );
              drum(t, 0.12, 0.02, 0.735, 0.8, 0.045, 9, 0.01);
            },
            shiny,
          );
          m.move({ k: 'spin', axis: [1, 0, 0], at: [0, 0.4, 0], rate: 0.8 }, () =>
            m.part(
              'brass',
              (t) => {
                rod(t, v(0.42, 0.4, 0), v(0.54, 0.4, 0), 0.02, 6);
                rod(t, v(0.54, 0.4, 0), v(0.54, 0.24, 0), 0.02, 6);
                rod(t, v(0.54, 0.24, 0), v(0.64, 0.24, 0), 0.03, 7);
              },
              shiny,
            ),
          );
          // And what comes out.
          (['tomato', 'lagoon', 'plum', 'leaf'] as const).forEach((c, i) =>
            m.move({ k: 'ride', way: [i % 2 ? 0.4 : -0.5, 0.9, -1.3], every: 2.4, phase: i / 4 }, () =>
              show(m, [0, 1.6, -0.6], () =>
                m.part(
                  c,
                  (t) => {
                    ball(t, 0, 1.6, -0.6, 0.07, 0.8, 8, 5);
                    rod(t, v(0.06, 1.6, -0.6), v(0.06, 1.88, -0.6), 0.016, 5);
                    board(t, [p(0.06, 1.88), p(0.06, 1.78), p(0.18, 1.74), p(0.17, 1.8)], -0.61, 0.02);
                  },
                  { gloss: 0.7, casts: false },
                ),
              ),
            ),
          );
        },
      );
    });
  },
});

/** Chess, unfinished. It has been the postman's move for a week; the cat has been waiting for him to see it. */
export const chess = piece({
  id: 'in_r111_2_chess',
  name: 'Chess with the cat',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { cat: skin('ginger') },
  build(o, m) {
    m.solidRound(0, 0, 0.42, 0.7);
    m.solid(-0.28, 0.28, 0.5, 1.05, 0.9);
    m.part(
      'oak',
      (t) => {
        lathe(
          t,
          [p(0, 0), p(0.26, 0), p(0.22, 0.06), p(0.06, 0.12), p(0.05, 0.56), p(0.14, 0.62), p(0, 0.62)],
          12,
        );
        soft(t, -0.44, 0.44, 0.62, 0.68, -0.44, 0.44, 0.02);
      },
      satin,
    );
    const e = 0.1;
    for (const [c, odd] of [
      ['cream2', 0],
      ['pine', 1],
    ] as const)
      m.part(
        c,
        (t) => {
          for (let i = 0; i < 8; i++)
            for (let j = 0; j < 8; j++)
              if ((i + j) % 2 === odd) {
                const [x, z] = [-0.4 + i * e, -0.4 + j * e];
                t.push(
                  x,
                  0.684,
                  z,
                  x,
                  0.684,
                  z + e,
                  x + e,
                  0.684,
                  z + e,
                  x,
                  0.684,
                  z,
                  x + e,
                  0.684,
                  z + e,
                  x + e,
                  0.684,
                  z,
                );
              }
        },
        flat,
      );
    const man = (t: Tris, i: number, j: number, h: number) =>
      lathe(
        t,
        [
          p(0, 0.684),
          p(0.036, 0.684),
          p(0.03, 0.7),
          p(0.014, 0.72),
          p(0.014, 0.684 + h * 0.65),
          p(0.03, 0.684 + h * 0.75),
          p(0.022, 0.684 + h),
          p(0, 0.684 + h),
        ],
        7,
        -0.35 + i * e,
        -0.35 + j * e,
      );
    m.part(
      'snow',
      (t) => {
        for (const [i, j, h] of [
          [0, 7, 0.12],
          [2, 6, 0.09],
          [3, 7, 0.17],
          [4, 5, 0.09],
          [5, 6, 0.09],
          [6, 7, 0.14],
        ] as const)
          man(t, i, j, h);
      },
      shiny,
    );
    m.part(
      'tomato',
      (t) => {
        for (const [i, j, h] of [
          [1, 1, 0.09],
          [3, 0, 0.17],
          [4, 1, 0.09],
          [6, 1, 0.09],
          [7, 0, 0.12],
        ] as const)
          man(t, i, j, h);
      },
      shiny,
    );
    m.toy(
      {
        name: 'the cat’s move',
        sound: 'clunk',
        says: [
          'Knight to there. “Mrow.” (Check.)',
          'He’s put it back. He’d like you to see it for yourself.',
          'It’s been a week. He’s a very patient cat.',
        ],
      },
      () => {
        // Knight: across, and then along.
        m.move({ k: 'open', way: [e, 0, 0], time: 0.2 }, () =>
          m.move({ k: 'open', way: [0, 0, -e * 2], time: 0.4 }, () =>
            m.at({ at: [-0.35 + 2 * e, 0.684, -0.35 + 4 * e], scale: 0.17 }, () => {
              m.part(
                'snow',
                (t) => {
                  drum(t, 0, 0, 0, 0.16, 0.26, 9, 0.04);
                  board(
                    t,
                    [
                      p(-0.18, 0.16),
                      p(0.2, 0.16),
                      p(0.24, 0.7),
                      p(0.1, 1.05),
                      p(0.02, 1.15),
                      p(-0.05, 0.98),
                      p(-0.36, 0.72),
                      p(-0.32, 0.56),
                      p(-0.08, 0.62),
                    ],
                    -0.11,
                    0.22,
                    0.04,
                  );
                },
                shiny,
              );
              m.part(
                'ink',
                (t) => {
                  for (const s of [-1, 1]) ball(t, -0.08, 0.84, s * 0.11, 0.04, 1, 5, 3);
                },
                shiny,
              );
            }),
          ),
        );
      },
    );
    // His chair, and him.
    m.part(
      'tomato',
      (t) => {
        soft(t, -0.27, 0.27, 0.34, 0.44, 0.52, 1.04, 0.04);
        soft(t, -0.27, 0.27, 0.42, 1.0, 0.96, 1.06, 0.05);
      },
      matt,
    );
    m.part(
      'oak',
      (t) => {
        for (const x of [-0.22, 0.22])
          for (const z of [0.57, 1.0]) rod(t, v(x, 0, z), v(x, 0.36, z), 0.024, 6);
      },
      satin,
    );
    m.at({ at: [0, 0.44, 0.78] }, () =>
      animal(
        m,
        {
          c: o.cat,
          belly: 'snow',
          ear: 'cat',
          inner: 'blush',
          muzzle: 'snow',
          nose: 'coral',
          arms: 'front',
          sit: true,
          tail: 'long',
          nods: { k: 'swing', axis: [0, 0, 1], at: [0, 0.6, 0], by: 0.05, every: 5 },
          head: () => {
            m.part(
              'brass',
              (t) => {
                for (const s of [-1, 1])
                  pipe(
                    t,
                    Array.from({ length: 11 }, (_, i) => {
                      const a = (i * TAU) / 10;
                      return v(s * 0.085 + cos(a) * 0.062, 0.03 + sin(a) * 0.062, -0.215);
                    }),
                    0.009,
                    4,
                  );
                rod(t, v(-0.024, 0.04, -0.215), v(0.024, 0.04, -0.215), 0.009, 4);
              },
              shiny,
            );
          },
        },
        0.72,
      ),
    );
  },
});

/** Somebody's whole summer, in a box, in March. */
export const seeds = piece({
  id: 'in_r111_2_seeds',
  name: 'Seed box',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Width', 1.5, 0.8, 3, 0.1), skin: skin('sunflower') },
  build(o, m) {
    const w = o.w / 2;
    m.solid(-w, w, -0.24, 0.24, 0.6);
    m.part(
      'oak',
      (t) => {
        for (const x of [-w + 0.1, w - 0.1])
          for (const s of [-1, 1]) rod(t, v(x, 0, s * 0.2), v(x, 0.42, s * 0.12), 0.026, 5);
      },
      satin,
    );
    m.part(
      o.skin,
      (t) => {
        soft(t, -w, w, 0.36, 0.42, -0.22, 0.22, 0.01);
        for (const s of [-1, 1]) {
          soft(t, -w, w, 0.38, 0.62, s * 0.22 - 0.02, s * 0.22 + 0.02, 0.01);
          soft(t, s * w - 0.02, s * w + 0.02, 0.38, 0.62, -0.22, 0.22, 0.01);
        }
      },
      satin,
    );
    m.part('choc', (t) => box(t, -w + 0.02, w - 0.02, 0.4, 0.57, -0.2, 0.2), matt);
    const n = Math.round(o.w / 0.25);
    m.toy(
      {
        name: 'seed box',
        kind: 'once',
        secs: 4,
        sound: 'boing',
        says: [
          'Sunflower, sweet pea, sunflower, button.',
          'They’re up! And that one’s a spoon.',
          'One shouldn’t shout at them. It does work, though.',
          'And down again. It’s only March.',
        ],
      },
      () => {
        for (let i = 0; i < n; i++) {
          const x = -w + 0.14 + (i * (o.w - 0.28)) / (n - 1);
          const spoon = i === n - 2;
          const h = 0.36 + ((i * 5) % 3) * 0.12;
          m.move({ k: 'open', way: [0, h, 0], time: 0.3 + i * 0.12 }, () =>
            m.at({ at: [x, 0.62 - h, 0.02], deg: ((i * 37) % 30) - 15 }, () => {
              if (spoon) {
                m.part(
                  'chrome',
                  (t) => {
                    rod(t, v(0, 0, 0), v(0, h - 0.06, 0), 0.014, 5);
                    board(t, round(10, 0.055, 0, h, 1.4), -0.015, 0.02, 0.008);
                  },
                  shiny,
                );
                return;
              }
              m.part(
                'leaf',
                (t) => {
                  pipe(t, [v(0, -0.02, 0), v(0.012, h * 0.5, 0), v(0, h - 0.04, 0)], 0.012, 4);
                },
                matt,
              );
              const c = ['sunflower', 'flamingo', 'tomato', 'periwinkle', 'coral', 'snow'][i % 6]!;
              m.part(c, (t) => board(t, flower(7, 0.095, 0, h), -0.03, 0.02), satin);
              m.part(
                c === 'sunflower' ? 'choc' : 'sunflower',
                (t) => ball(t, 0, h, -0.035, 0.036, 0.9, 7, 4),
                matt,
              );
            }),
          );
        }
      },
    );
    m.part(
      'meadow',
      (t) => {
        for (let i = 0; i < n; i++) {
          const x = -w + 0.14 + (i * (o.w - 0.28)) / (n - 1);
          for (const s of [-1, 1])
            pipe(
              t,
              [v(x, 0.56, 0.02), v(x + s * 0.02, 0.62, 0), v(x + s * 0.055, 0.63, -0.02)],
              [0.008, 0.012, 0.004],
              4,
            );
        }
      },
      matt,
    );
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < n; i++) {
          const x = -w + 0.14 + (i * (o.w - 0.28)) / (n - 1);
          soft(t, x - 0.035, x + 0.035, 0.6, 0.7, -0.17, -0.16, 0.003);
          rod(t, v(x, 0.55, -0.155), v(x, 0.62, -0.155), 0.006, 3);
        }
      },
      flat,
    );
  },
});

/** Everywhere anybody in this family has ever been, and what they brought back instead of sending a card. */
export const souvenirs = piece({
  id: 'in_r111_2_trunk',
  name: 'Trunk of souvenirs',
  shelf: 'storage',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('oak') },
  build(o, m) {
    m.solid(-0.6, 0.6, -0.36, 0.36, 0.7);
    m.part(
      o.skin,
      (t) => {
        soft(t, -0.58, 0.58, 0.02, 0.48, -0.34, 0.34, 0.02);
      },
      satin,
    );
    m.part(
      'brass',
      (t) => {
        for (const x of [-0.5, 0.5])
          for (const z of [-0.345, 0.345]) box(t, x - 0.09, x + 0.09, 0.02, 0.1, z - 0.006, z + 0.006);
        soft(t, -0.07, 0.07, 0.3, 0.44, -0.36, -0.34, 0.01);
      },
      shiny,
    );
    m.part(
      'sienna',
      (t) => {
        for (const x of [-0.32, 0.32]) box(t, x - 0.045, x + 0.045, 0.02, 0.485, -0.348, 0.348);
      },
      matt,
    );
    (
      [
        ['tomato', -0.16, 0.2, 0.08],
        ['lagoon', 0.18, 0.16, 0.09],
        ['sunflower', 0.45, 0.3, 0.07],
        ['snow', -0.47, 0.32, 0.075],
      ] as const
    ).forEach(([c, x, y, r], i) =>
      m.part(
        c,
        (t) =>
          board(
            t,
            i % 2
              ? round(12, r, x, y)
              : [
                  p(x - r, y - r * 0.7),
                  p(x + r, y - r * 0.6),
                  p(x + r * 0.96, y + r * 0.75),
                  p(x - r, y + r * 0.66),
                ],
            -0.355,
            0.012,
          ),
        flat,
      ),
    );
    m.toy(
      {
        name: 'trunk',
        kind: 'once',
        secs: 2.8,
        sound: 'creak',
        says: [
          'Out of it: a hat, a hat, a maraca, Uncle.',
          'It’s been round the world twice and to the shops once.',
          'It’s not allowed to be tidied. It’s all still going somewhere.',
        ],
      },
      () => {
        m.move({ k: 'open', axis: [1, 0, 0], at: [0, 0.48, 0.34], by: 1.15, time: 0.3 }, () => {
          m.part(o.skin, (t) => soft(t, -0.58, 0.58, 0.485, 0.6, -0.34, 0.34, 0.03), satin);
          m.part(
            'brass',
            (t) => {
              for (const x of [-0.32, 0.32]) box(t, x - 0.045, x + 0.045, 0.485, 0.605, -0.347, -0.33);
            },
            shiny,
          );
        });
        m.move({ k: 'open', way: [0, 0.5, 0], time: 0.35 }, () =>
          m.at({ at: [0.02, 0.22, 0.02] }, () => {
            m.part(
              'straw',
              (t) => {
                lathe(
                  t,
                  [p(0, 0.2), p(0.3, 0.16), p(0.3, 0.19), p(0.13, 0.23), p(0.1, 0.36), p(0, 0.38)],
                  14,
                );
              },
              matt,
            );
            m.part('tomato', (t) => lathe(t, [p(0.134, 0.235), p(0.126, 0.28)], 14), matt);
            m.part('ginger', (t) => ball(t, 0, 0.1, 0, 0.12, 1, 10, 6), matt);
            eyes(m, 0, 0.12, -0.11, 0.045, 0.028);
          }),
        );
      },
    );
  },
});

/** A lamp made of a tuba: it was that or practise. */
export const tuba = piece({
  id: 'in_r111_2_tuba',
  name: 'Tuba lamp',
  shelf: 'lights',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 1.4, 0.8, 2, 0.1) },
  build(o, m) {
    const k = o.h / 1.4;
    m.solidRound(0, 0, 0.32, o.h);
    m.at({ scale: k }, () => {
      m.part(
        'brass',
        (t) => {
          pipe(
            t,
            Array.from({ length: 15 }, (_, i) => {
              const a = rad(-90 + (i * 360) / 14);
              return v(cos(a) * 0.24, 0.42 + sin(a) * 0.3, 0.02 - i * 0.006);
            }),
            Array.from({ length: 15 }, (_, i) => 0.05 + i * 0.004),
            8,
          );
          pipe(
            t,
            [v(0.02, 0.12, -0.06), v(-0.2, 0.34, -0.07), v(-0.05, 0.72, -0.05), v(0, 0.98, 0)],
            [0.09, 0.1, 0.1, 0.12],
            9,
          );
          lathe(
            t,
            [
              p(0.12, 0.96),
              p(0.14, 1.08),
              p(0.24, 1.22),
              p(0.38, 1.3),
              p(0.36, 1.31),
              p(0.2, 1.22),
              p(0, 1.05),
            ],
            18,
          );
          for (let i = 0; i < 3; i++) {
            rod(t, v(0.02 + i * 0.09, 0.3, -0.14), v(0.02 + i * 0.09, 0.56, -0.14), 0.03, 7);
            ball(t, 0.02 + i * 0.09, 0.61, -0.14, 0.026, 0.6, 6, 3);
          }
        },
        shiny,
      );
      m.part('oak', (t) => drum(t, 0, 0, 0, 0.09, 0.26, 14, 0.02), satin);
      lamp(
        m,
        {
          name: 'tuba lamp',
          at: [0, 1.42, -0.42],
          c: 'flame',
          power: 1.5,
          reach: 5.2,
          says: ['Oom. (Click.) Pah.', 'It was this or lessons.'],
        },
        () => m.part('butter', (t) => ball(t, 0, 1.3, 0, 0.2, 0.8, 12, 6), { glow: 0.95, casts: false }),
      );
    });
  },
});

/** The front-step terrace: one round bay, one long seat, three generations of never throwing anything away. */
const room: RoomRecipe = {
  v: 1,
  id: 'R111-2',
  also: ['R113-2'],
  name: 'Front-step terrace',
  w: 8.6,
  d: 6,
  h: 3.3,
  shape: 'cut',
  floor: 'parquet',
  paper: 'half',
  dim: 0.42,
  paint: { floor: 'larch', floor2: 'crust', wood: 'oak', trim: 'cream2', wall: 'peach', wall2: 'brick' },
  openings: [
    { kind: 'door', wall: 0, along: -1.5, w: 1.25, h: 2.3, c: 'pine' },
    { kind: 'window', wall: 0, along: 1.4, w: 1.5, h: 1.4, up: 0.9 },
    ...[-1.75, 0, 1.75].map((along) => ({
      kind: 'window' as const,
      wall: 3,
      along,
      w: 1.3,
      h: 2.05,
      up: 0.7,
      top: 'arch' as const,
      bars: 'middle' as const,
    })),
    { kind: 'window', wall: 2, along: 0, w: 1.15, h: 2.05, up: 0.7, top: 'arch', bars: 'middle' },
    { kind: 'window', wall: 4, along: 0, w: 1.15, h: 2.05, up: 0.7, top: 'arch', bars: 'middle' },
  ],
  pieces: [
    { p: 'in_r111_2_seat', wall: [3, 0], o: { w: 5.3, n: 6 } },
    { p: 'in_r111_2_seat', wall: [2, 0.05], o: { w: 1.55, n: 2 } },
    { p: 'in_r111_2_seat', wall: [4, -0.05], o: { w: 1.55, n: 2 } },
    { p: 'in_r111_2_gramophone', at: [2.95, 0, 1.0], deg: 28, o: { s: 1.05 } },
    { p: 'in_r111_2_chess', at: [0.35, 0, 0.55], deg: 12 },
    { p: 'in_chair', at: [0.25, 0, -0.25], deg: 188, o: { back: 'round', seat: 'pine' } },
    { p: 'in_r111_2_seeds', at: [-1.35, 0, 1.75], deg: -6, o: { w: 1.5 } },
    { p: 'in_r111_2_trunk', at: [1.75, 0, 2.05], deg: 10 },
    { p: 'in_r111_2_tuba', at: [-2.85, 0, 1.5], o: { h: 1.35 } },
    {
      p: 'in_rug',
      at: [0.35, 0, 0.45],
      deg: 0,
      o: { w: 2.4, d: 2.4, round: true, kind: 'rings', a: 'pine', b: 'cream2' },
    },
    { p: 'in_counter', wall: [5, -0.6], o: { w: 1.9, skin: 'pine', has: 'both' } },
    { p: 'in_terrace_sconce', wall: [3, 0.875, 1.95], o: { skin: 'butter' } },
    { p: 'in_terrace_sconce', wall: [3, -0.875, 1.95], o: { skin: 'butter' } },
    { p: 'in_terrace_sconce', wall: [5, 0.75, 1.9], o: { skin: 'butter' } },
    { nook: 'table', at: [2.0, 0, -1.55] },
    {
      p: 'in_bed',
      wall: [1, 0.35],
      o: { w: 1.5, l: 1.85, quilt: 'pine', pattern: 'patch', head: 'bars', skin: 'brass' },
    },
    { nook: 'bed', wall: [1, -1.25] },
    { nook: 'fond', at: [0.15, 0, -1.75], deg: 20 },
    { p: 'in_doormat', at: [-1.5, 0, -2.6], o: { skin: 'pine' } },
    { nook: 'two', at: [-1.4, 0, -0.7] },
  ],
};
export default room;
