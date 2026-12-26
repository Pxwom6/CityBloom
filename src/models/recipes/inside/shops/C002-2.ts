import { count, piece, pick, size, skin } from '../../../../inside/furniture';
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
  hoop,
  lathe,
  p,
  pipe,
  sin,
  soft,
  v,
  type P2,
} from '../../../../inside/shapes';
import { disc, eyes, flat, matt, paws, satin, shiny, splat, tillOn } from './_folk';

/** The paint shop: the tin on the corner has run over, and some of it came in here. */

const wet = { gloss: 1, crease: 70 } as const;

/** Paint that has come through the ceiling, down the wall and out over the floor. */
export const pour = piece({
  id: 'in_c002_2_pour',
  name: 'Paint, coming in',
  shelf: 'show',
  zero: 'back',
  solid: 'none',
  params: {
    skin: skin('one'),
    w: size('How wide', 0.9, 0.4, 2, 0.05),
    h: size('From how high', 3.5, 2, 5, 0.1),
    r: size('How far out', 1.2, 0.4, 3, 0.1),
    seed: count('Shape', 1, 1, 9),
  },
  build(o, m) {
    const { w, h, r, seed } = o;
    // One wide run, fat at the top and wide again at the foot, and what ran beside it and gave up.
    const j = (k: number) => (speck(k, seed) - 0.5) * 0.12 * w;
    const side = (s: number, from: number): P2[] =>
      [
        [0.98, h],
        [0.7, h - 0.22],
        [0.52, h - 0.6],
        [0.46, h * 0.62],
        [0.4, h * 0.4],
        [0.42, h * 0.2],
        [0.52, 0.14],
        [0.7, 0],
      ].map(([k, y], i) => p(s * k! * w + j(i + from), y!));
    m.part(o.skin, (t) => board(t, [...side(-1, 1), ...side(1, 11).reverse()], -0.13, 0.12, 0.05), wet);
    m.part(
      o.skin,
      (t) => {
        for (const [x, l, q] of [
          [-0.86, 0.9 + speck(seed, 2) * 0.7, 0.075],
          [0.84, 0.6 + speck(seed, 5) * 1.1, 0.09],
          [0.62, 1.5 + speck(seed, 8) * 0.6, 0.06],
        ] as const) {
          pipe(
            t,
            [v(x * w, h - 0.02, -0.07), v(x * w, h - l * 0.7, -0.05), v(x * w, h - l, -0.06)],
            [q * 1.5, q * 0.7, q],
            7,
          );
          ball(t, x * w, h - l - 0.03, -0.07, q * 1.25, 1.35, 9, 6);
        }
      },
      wet,
    );
    m.part(
      `${o.skin}+`,
      (t) =>
        pipe(
          t,
          [v(-0.22 * w, h - 0.3, -0.12), v(-0.2 * w, h * 0.5, -0.125), v(-0.24 * w, h * 0.3, -0.12)],
          [0.02, 0.035, 0.012],
          5,
        ),
      wet,
    );
    m.part(o.skin, (t) => splat(t, 0, 0.009 + seed * 0.0012, -r * 0.72, r, seed, 36, -0.02), {
      crease: 0,
      casts: false,
      gloss: 1,
    });
    m.part(`${o.skin}+`, (t) => splat(t, -r * 0.1, 0.0095 + seed * 0.0012, -r * 0.7, r * 0.36, seed + 3), {
      crease: 0,
      casts: false,
      gloss: 1,
    });
  },
});

/** A tin as tall as the door, run over at the rim: its label is whatever is in it. */
export const tin = piece({
  id: 'in_c002_2_tin',
  name: 'The big tin',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { r: size('How big', 0.85, 0.4, 1.6, 0.05), skin: skin('tomato') },
  build(o, m) {
    const { r } = o;
    const h = r * 2.25;
    m.part(
      'steel',
      (t) =>
        lathe(
          t,
          [
            p(0, 0),
            p(r, 0),
            p(r, h - 0.08),
            p(r + 0.05, h - 0.08),
            p(r + 0.05, h),
            p(r - 0.05, h),
            p(r - 0.05, h - 0.12),
            p(0, h - 0.12),
          ],
          22,
        ),
      shiny,
    );
    m.part('snow', (t) => lathe(t, [p(r + 0.012, h * 0.2), p(r + 0.012, h * 0.76)], 22), { gloss: 0.4 });
    m.part(
      o.skin,
      (t) => {
        lathe(t, [p(r + 0.016, h * 0.28), p(r + 0.016, h * 0.4)], 22);
        disc(t, 0, h - 0.05, 0, r - 0.03, 20);
        // Over the side, three ways.
        for (const [a, l, q] of [
          [4.3, h * 0.72, 0.17],
          [4.95, h * 0.42, 0.22],
          [5.6, h * 0.55, 0.15],
          [3.6, h * 0.35, 0.18],
        ] as const) {
          const at = (k: number, y: number) => v(cos(a) * k, y, sin(a) * k);
          pipe(
            t,
            [
              at(r * 0.7, h - 0.04),
              at(r + 0.05, h + 0.02),
              at(r + 0.09, h - 0.2),
              at(r + 0.05, h - l),
              at(r + 0.02, h - l - 0.1),
            ],
            [q, q, q * 0.9, q * 0.85, 0.05],
            8,
          );
        }
      },
      wet,
    );
    m.part(
      'chrome',
      (t) =>
        pipe(
          t,
          bend([-r - 0.05, h * 0.86, 0], [0, h * 0.2, -r * 2.6], [r + 0.05, h * 0.86, 0], 10),
          0.028,
          6,
        ),
      shiny,
    );
    m.toy(
      {
        name: 'big tin',
        kind: 'once',
        secs: 2.6,
        sound: 'glug',
        says: ['Glug.', 'It’s called “Fire Engine at Lunchtime”.', 'We did have a lid.'],
      },
      () => {
        for (let i = 0; i < 3; i++)
          m.move(
            {
              k: 'flicker',
              at: [(i - 1) * r * 0.45, h - 0.05, (i % 2) * 0.2 - 0.1],
              by: 0.2,
              rate: 0.9 + i * 0.3,
            },
            () =>
              m.part(
                o.skin,
                (t) => ball(t, (i - 1) * r * 0.45, h - 0.05, (i % 2) * 0.2 - 0.1, 0.2, 0.9, 10, 6),
                wet,
              ),
          );
      },
    );
  },
});

/** The mixer on the counter; and the counter, which can't help it; and the chameleon, who is part of the service. */
export const mixer = piece({
  id: 'in_c002_2_mixer',
  name: 'Mixing counter',
  shelf: 'shop',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Width', 2.6, 1.8, 4, 0.1), skin: skin('snow') },
  build(o, m) {
    const { w } = o;
    m.toy(
      {
        name: 'mixer',
        kind: 'once',
        secs: 3.6,
        sound: 'buzz',
        says: [
          'H-h-h-hold o-o-on.',
          'N-n-n-nearly d-d-done.',
          'It’ll stop. The floor will stop a bit after.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.028, every: 0.13 }, () => {
          m.part(o.skin, (t) => soft(t, -w / 2, w / 2, 0, 0.9, -0.34, 0.34, 0.04), satin);
          m.part('slate', (t) => soft(t, -w / 2 - 0.05, w / 2 + 0.05, 0.9, 0.97, -0.4, 0.38, 0.02), shiny);
          // Its front: brushfuls, side by side, every one a different go.
          const cs = ['tomato', 'marigold', 'sunflower', 'leaf', 'lagoon', 'blue', 'plum', 'flamingo'];
          const n = Math.round(w / 0.3);
          for (let i = 0; i < n; i++)
            m.part(
              cs[i % 8]!,
              (t) => {
                const x = ((i + 0.5) / n - 0.5) * (w - 0.12);
                const low = 0.12 + speck(i, 7) * 0.3;
                soft(t, x - 0.115, x + 0.115, low, 0.84, -0.36, -0.3, 0.02);
                pipe(t, [v(x + 0.05, low + 0.05, -0.345), v(x + 0.05, low - 0.08, -0.35)], [0.04, 0.028], 6);
              },
              satin,
            );
          // The mixer.
          m.at({ at: [-w / 2 + 0.62, 0.97, 0] }, () => {
            m.part(
              'sunflower',
              (t) => {
                soft(t, -0.42, 0.42, 0, 0.12, -0.28, 0.28, 0.04);
                for (const s of [-1, 1])
                  soft(t, s * 0.36 - 0.06, s * 0.36 + 0.06, 0.1, 0.62, -0.12, 0.12, 0.03);
              },
              shiny,
            );
            m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.42, 0], by: 0.6, every: 0.22 }, () => {
              m.part(
                'steel',
                (t) => {
                  drum(t, 0, 0, 0.16, 0.66, 0.215, 16, 0.02);
                  pipe(t, [v(-0.36, 0.42, 0), v(0.36, 0.42, 0)], 0.045, 7);
                },
                shiny,
              );
              m.part('two', (t) => lathe(t, [p(0.22, 0.24), p(0.22, 0.56)], 16), satin);
              m.part(
                'snow',
                (t) => {
                  for (const s of [-1, 1]) ball(t, s * 0.07, 0.45, -0.21, 0.04, 1.2, 7, 4);
                },
                shiny,
              );
              m.part(
                'ink',
                (t) => {
                  for (const s of [-1, 1]) ball(t, s * 0.07, 0.45, -0.245, 0.018, 1, 6, 3);
                },
                shiny,
              );
            });
          });
          // The chameleon: tapped with the rest, and then it is all the colours at once.
          m.at({ at: [w / 2 - 0.62, 0.97, -0.02], deg: 18 }, () => {
            const body = (c: string, k: number) =>
              m.part(
                c,
                (t) => {
                  pipe(
                    t,
                    bend([0.3, 0.2, 0.05], [0.05, 0.42, 0.05], [-0.22, 0.24, 0], 6),
                    [0.09 * k, 0.15 * k, 0.175 * k, 0.18 * k, 0.16 * k, 0.13 * k, 0.1 * k],
                    9,
                  );
                  ball(t, -0.33, 0.3, -0.04, 0.15 * k, 0.92, 11, 6);
                  lathe(t, [p(0.1 * k, 0.36), p(0.03, 0.52), p(0, 0.54)], 7, -0.29, 0.02);
                },
                { gloss: 0.4 },
              );
            body('slime', 1);
            m.part(
              'leaf',
              (t) => {
                const q = Array.from({ length: 13 }, (_, i) =>
                  v(
                    0.36 + cos(i * 0.62) * (0.17 - i * 0.011) + 0.02,
                    0.24 + sin(i * 0.62) * (0.17 - i * 0.011) - 0.05,
                    0.05,
                  ),
                );
                pipe(t, [v(0.26, 0.2, 0.05), ...q], 0.036, 6);
                for (const x of [-0.16, 0.16])
                  for (const z of [-0.11, 0.11])
                    pipe(t, [v(x, 0.2, z * 0.7), v(x * 1.15, 0.02, z * 1.5)], [0.045, 0.03], 6);
              },
              { gloss: 0.4 },
            );
            eyes(m, -0.36, 0.36, -0.12, 0.1, 0.062);
            m.part('coral', (t) =>
              pipe(t, bend([-0.42, 0.24, -0.17], [-0.34, 0.2, -0.22], [-0.26, 0.24, -0.18], 4), 0.012, 4),
            );
            for (const [i, c] of ['tomato', 'sunflower', 'blue', 'flamingo'].entries())
              m.move({ k: 'flicker', at: [0.2 - i * 0.14, 0.27, 0.04], by: 0.1, rate: 0.5 }, () =>
                m.part(
                  c,
                  (t) => {
                    const x = 0.2 - i * 0.14;
                    const y = 0.265 + (i === 1 || i === 2 ? 0.045 : i === 3 ? 0.03 : 0);
                    const ring = Array.from({ length: 13 }, (_, k) =>
                      v(x, y + sin((k / 12) * 6.28318) * 0.19, 0.04 + cos((k / 12) * 6.28318) * 0.19),
                    );
                    pipe(t, ring, 0.034, 5);
                  },
                  satin,
                ),
              );
          });
        }),
    );
    m.at({ at: [0.08, 0.97, 0.02] }, () =>
      tillOn(m, 'tomato', [
        'Ker-ching. And a stirring stick.',
        'That’s one tin, and one tin for the mistake.',
      ]),
    );
    m.solid(-w / 2, w / 2, -0.4, 0.38, 1);
    m.place([0.1, 0, 0.78], 'serve', 'serve', 0);
    m.place([-w / 2 + 0.6, 0, 0.78], 'work', 'work', 0);
    m.place([0.35, 0, -0.95], 'shop', 'stand', 180);
  },
});

/** Every tin there is, standing on one another. */
export const pyramid = piece({
  id: 'in_c002_2_pyramid',
  name: 'Pyramid of tins',
  shelf: 'shop',
  zero: 'middle',
  params: { n: count('Tins along the bottom', 4, 2, 6), s: size('How big', 1.5, 1, 2.2, 0.1) },
  build(o, m) {
    const cs = [
      'tomato',
      'marigold',
      'sunflower',
      'slime',
      'lagoon',
      'blue',
      'plum',
      'flamingo',
      'pool',
      'jam',
    ];
    const [r, h] = [0.155 * o.s, 0.29 * o.s];
    m.toy(
      {
        name: 'bottom tin',
        kind: 'once',
        secs: 2,
        sound: 'clunk',
        says: ['Not that one!', 'It’s the only one anybody ever wants.', 'Phew.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.05, every: 0.7 }, () => {
          let k = 0;
          for (let j = 0; j < o.n; j++)
            for (let i = 0; i < o.n - j; i++, k++) {
              const x = (i - (o.n - j - 1) / 2) * r * 2.08;
              const c = cs[(k * 3) % cs.length]!;
              m.part(
                'chrome',
                (t) =>
                  lathe(
                    t,
                    [
                      p(0, j * h),
                      p(r, j * h),
                      p(r, j * h + h - 0.03),
                      p(r + 0.012, j * h + h - 0.02),
                      p(r + 0.012, j * h + h - 0.004),
                      p(r * 0.86, j * h + h - 0.004),
                      p(r * 0.84, j * h + h - 0.02),
                      p(0, j * h + h - 0.02),
                    ],
                    12,
                    x,
                    0,
                  ),
                shiny,
              );
              m.part(
                c,
                (t) => {
                  lathe(t, [p(r + 0.006, j * h + 0.05), p(r + 0.006, j * h + h - 0.07)], 12, x, 0);
                  pipe(
                    t,
                    [
                      v(x - 0.05, j * h + h - 0.02, -r + 0.02),
                      v(x - 0.05, j * h + h - 0.05, -r - 0.018),
                      v(x - 0.05, j * h + h * 0.62, -r - 0.012),
                    ],
                    [0.05, 0.045, 0.02],
                    6,
                  );
                },
                satin,
              );
            }
        }),
    );
  },
});

/** The colour card. All of them are beige. */
export const card = piece({
  id: 'in_c002_2_card',
  name: 'Colour card',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 1.7, 1, 3, 0.1), of: pick('Colours', ['beige', 'rainbow'], 'beige') },
  build(o, m) {
    const { w } = o;
    const h = w * 0.86;
    m.part('paper', (t) => soft(t, -w / 2, w / 2, -h / 2, h / 2, -0.05, 0, 0.02), { gloss: 0.4 });
    const beige = [
      'oat',
      'cream',
      'linen',
      'sand',
      'wool',
      'birch',
      'crema',
      'ivory',
      'oat-',
      'cream2',
      'linen-',
      'stone',
      'sand+',
      'peach',
      'wool-',
      'cream-',
    ];
    const loud = [
      'tomato',
      'marigold',
      'sunflower',
      'slime',
      'leaf',
      'lagoon',
      'pool',
      'blue',
      'plum',
      'flamingo',
      'jam',
      'icing',
      'navy',
      'teal',
      'coral',
      'honey',
    ];
    const cs = o.of === 'beige' ? beige : loud;
    m.toy(
      {
        name: 'colour card',
        kind: 'once',
        secs: 2,
        sound: 'slide',
        says: [
          'Oat. Old Oat. Oat Again. Porridge.',
          'This one’s “Biscuit”. That one’s “Other Biscuit”.',
          'Number nine is a bit much.',
        ],
      },
      () =>
        cs.forEach((c, i) => {
          const [x, y] = [
            (((i % 4) + 0.5) / 4 - 0.5) * w * 0.92,
            (0.5 - (Math.floor(i / 4) + 0.5) / 4) * h * 0.9,
          ];
          m.move({ k: 'bob', way: [0, 0, -0.09], every: 0.8, phase: i * 0.07 }, () =>
            m.part(
              c,
              (t) => soft(t, x - w * 0.1, x + w * 0.1, y - h * 0.085, y + h * 0.085, -0.075, -0.04, 0.012),
              { gloss: 0.5 },
            ),
          );
        }),
    );
  },
});

/** A brush as long as a boat, half way through the wall. */
export const brush = piece({
  id: 'in_c002_2_brush',
  name: 'Big brush',
  shelf: 'show',
  zero: 'wall',
  params: { w: size('How far it has got', 2.6, 1, 6, 0.1), skin: skin('three') },
  build(o, m) {
    const x1 = o.w / 2;
    m.part(
      o.skin,
      (t) => {
        // The stripe it has painted, with the bristles' marks at both ends.
        const rows = 7;
        for (let i = 0; i < rows; i++) {
          const y = -0.36 + (i / rows) * 0.72;
          const [a, b] = [-x1 + speck(i, 3) * 0.24, x1 - 0.4 + speck(i, 9) * 0.05];
          box(t, a, b, y, y + 0.72 / rows + 0.002, -0.012 - (i % 2) * 0.004, -0.004);
        }
        for (const [x, l] of [
          [-x1 + 0.5, 0.35],
          [-0.1, 0.5],
          [x1 - 0.8, 0.28],
        ] as const)
          pipe(
            t,
            [v(x, -0.33, -0.015), v(x, -0.36 - l, -0.03), v(x, -0.42 - l, -0.025)],
            [0.035, 0.045, 0.02],
            6,
          );
      },
      { gloss: 0.8 },
    );
    m.toy(
      {
        name: 'big brush',
        kind: 'once',
        secs: 3,
        sound: 'swish',
        says: [
          'Swish. And… swish.',
          'One coat. It’s a very large coat.',
          'It started in 1988. It’s doing its best.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [-0.55, 0, 0], every: 1.5 }, () =>
          m.at({ at: [x1 - 0.42, 0, -0.1], tip: 0 }, () => {
            m.part(o.skin, (t) => soft(t, -0.02, 0.22, -0.36, 0.36, -0.13, 0.07, 0.04), wet);
            m.part('linen', (t) => soft(t, 0.18, 0.46, -0.35, 0.35, -0.12, 0.06, 0.03), matt);
            m.part('chrome', (t) => soft(t, 0.44, 0.66, -0.37, 0.37, -0.14, 0.08, 0.02), shiny);
            m.part(
              'tomato',
              (t) => {
                soft(t, 0.64, 0.86, -0.3, 0.3, -0.13, 0.07, 0.07);
                pipe(t, [v(0.8, 0, -0.03), v(1.1, 0, -0.03), v(1.5, 0, -0.03)], [0.17, 0.09, 0.12], 9);
              },
              shiny,
            );
          }),
        ),
    );
  },
});

/** The colour wheel, for standing on while you make up your mind. */
export const wheelRug = piece({
  id: 'in_c002_2_wheel',
  name: 'Colour wheel',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How big', 1, 0.5, 2, 0.1) },
  build(o, m) {
    const cs = [
      'tomato',
      'coral',
      'marigold',
      'sunflower',
      'slime',
      'leaf',
      'lagoon',
      'pool',
      'blue',
      'dusk',
      'plum',
      'flamingo',
    ];
    m.toy(
      {
        name: 'colour wheel',
        kind: 'once',
        secs: 4,
        sound: 'whirr',
        tread: true,
        says: ['Round and round. It lands on beige.', 'Stand on the one you like.'],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.2 }, () => {
          cs.forEach((c, i) =>
            m.part(
              c,
              (t) => {
                const pts = Array.from({ length: 4 }, (_, k) => {
                  const a = ((i + k / 3) / 12) * 6.28318;
                  return v(cos(a) * o.r, 0.014, sin(a) * o.r);
                });
                facing(t, [v(0, 0.014, 0), ...pts], [0, 1, 0]);
              },
              flat,
            ),
          );
          m.part('snow', (t) => disc(t, 0, 0.017, 0, o.r * 0.3, 16), flat);
        }),
    );
    m.part('snow', (t) => hoop(t, 0, 0.006, 0, o.r + 0.04, 0.025, 28, 4), flat);
  },
});

/** He was beige this morning. */
export const dog = piece({
  id: 'in_c002_2_dog',
  name: 'Dog, repainted',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: {},
  build(_o, m) {
    m.toy(
      {
        name: 'dog',
        kind: 'once',
        secs: 2.4,
        sound: 'woof',
        says: [
          'He was beige this morning.',
          'He likes it. He’s asked for the tail in yellow.',
          'Woof. Two coats.',
        ],
      },
      () => {
        m.at({ scale: 1.35 }, () => {
          // Front half one colour, back half another, and the beige bit on top that they missed.
          m.part(
            'lagoon',
            (t) => {
              lathe(t, [p(0, 0), p(0.14, 0), p(0.16, 0.09), p(0.125, 0.26)], 10);
              for (const s of [-1, 1]) ball(t, s * 0.12, 0.05, 0.02, 0.07, 0.8, 8, 4);
            },
            wet,
          );
          m.part(
            'flamingo',
            (t) => {
              lathe(t, [p(0.127, 0.25), p(0.115, 0.33), p(0.09, 0.4), p(0, 0.42)], 10);
              for (const s of [-1, 1]) {
                pipe(t, [v(s * 0.07, 0.28, -0.09), v(s * 0.08, 0.02, -0.14)], [0.045, 0.038], 6);
                ball(t, s * 0.08, 0.025, -0.16, 0.045, 0.7, 7, 4);
              }
            },
            wet,
          );
          m.part('oat', (t) => {
            ball(t, 0, 0.5, -0.05, 0.125, 0.95, 11, 6);
            soft(t, -0.055, 0.055, 0.42, 0.51, -0.24, -0.1, 0.04);
          });
          m.part(
            'sunflower',
            (t) => {
              ball(t, 0.12, 0.49, -0.02, 0.045, 1.8, 7, 5);
              ball(t, 0.05, 0.58, -0.06, 0.07, 0.6, 8, 4);
            },
            wet,
          );
          m.part('oat-', (t) => ball(t, -0.12, 0.49, -0.02, 0.045, 1.8, 7, 5));
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.05, 0.545, -0.155, 0.016, 1.3, 6, 4);
              ball(t, 0, 0.5, -0.235, 0.026, 0.9, 7, 4);
            },
            shiny,
          );
          m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0.12], by: 0.7, every: 0.4 }, () => {
            m.part(
              'lagoon',
              (t) =>
                pipe(
                  t,
                  bend([0, 0.06, 0.13], [0, 0.08, 0.3], [0, 0.24, 0.33], 4),
                  [0.034, 0.03, 0.026, 0.026, 0.022],
                  6,
                ),
              wet,
            );
            m.part('sunflower', (t) => ball(t, 0, 0.25, 0.33, 0.045, 1.2, 7, 4), wet);
          });
        });
      },
    );
  },
});

/** A shelf of what's left: brushes in jars, rollers, tape. */
export const kit = piece({
  id: 'in_c002_2_brushes',
  name: 'Jar of brushes',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1, 0.5, 3, 0.1) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part(
        'steel',
        (t) =>
          lathe(
            t,
            [p(0, 0), p(0.24, 0), p(0.24, 0.46), p(0.26, 0.48), p(0.22, 0.48), p(0.21, 0.4), p(0, 0.4)],
            14,
          ),
        shiny,
      );
      m.part('sunflower', (t) => lathe(t, [p(0.245, 0.12), p(0.245, 0.34)], 14), satin);
      const cs = ['tomato', 'lagoon', 'plum', 'leaf', 'blue'];
      cs.forEach((c, i) => {
        const a = i * 1.257 + 0.4;
        const d = v(cos(a) * 0.12, 0.2, sin(a) * 0.12);
        const e = v(cos(a) * 0.3, 0.98 + (i % 2) * 0.14, sin(a) * 0.26);
        m.part(i % 2 ? 'oak' : 'birch', (t) => pipe(t, [d, e], [0.03, 0.045], 6), satin);
        m.at({ at: [e[0], e[1], e[2]], tip: -cos(a) * 16 }, () => {
          m.part('chrome', (t) => soft(t, -0.085, 0.085, -0.02, 0.09, -0.04, 0.04, 0.01), shiny);
          m.part('linen', (t) => soft(t, -0.08, 0.08, 0.08, 0.2, -0.035, 0.035, 0.01), matt);
          m.part(c, (t) => soft(t, -0.085, 0.085, 0.18, 0.3, -0.04, 0.04, 0.02), wet);
        });
      });
    });
  },
});

/** Where everybody has walked about with a full tin. */
export const dribbles = piece({
  id: 'in_c002_2_dribbles',
  name: 'Dribbles',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { n: count('How many', 26, 5, 60) },
  build(o, m) {
    const cs = ['tomato', 'lagoon', 'sunflower', 'plum', 'flamingo', 'blue', 'slime'];
    cs.forEach((c, k) =>
      m.part(
        c,
        (t) => {
          for (let i = k; i < o.n; i += cs.length)
            splat(
              t,
              (speck(i, 2) - 0.5) * 7,
              0.006,
              (speck(i, 9) - 0.5) * 5,
              0.07 + speck(i, 4) * 0.17,
              i,
              12,
            );
        },
        { crease: 0, casts: false, gloss: 1 },
      ),
    );
    // And one who came back through the green.
    paws(
      m,
      'lagoon',
      [p(-1.5, 0.7), p(-1.05, 0.35), p(-0.6, 0), p(-0.2, -0.38), p(0.1, -0.8), p(0.38, -1.25), p(0.62, -1.7)],
      0.012,
      1.4,
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C002-2',
  name: 'Paint shop',
  w: 8,
  d: 6,
  h: 3.6,
  shape: 'cut',
  floor: 'carpet',
  paper: 'plain',
  paint: {
    floor: 'birch',
    floor2: 'birch',
    wall: 'snow',
    wall2: 'mist',
    trim: 'snow',
    one: 'lagoon',
    two: 'coral',
    three: 'sunflower',
    wood: 'birch',
  },
  says: [
    'We’re called “Magnolia”. We’ve not sold any.',
    'Careful where you step. And there. And there.',
    'What’s it for? A wall? Good. We’ve had all sorts.',
    'It dries lighter. Or darker. It does dry.',
    'The ceiling did that by itself.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 2.2, w: 1.3, h: 2.4, glass: true, c: 'navy' },
    { kind: 'window', wall: 'front', along: -1.4, w: 2.2, h: 1.6, up: 0.8 },
    { kind: 'window', wall: 'left', along: 0.45, w: 1.3, h: 1.5, up: 1 },
    { kind: 'window', wall: 'right', along: 0, w: 1.3, h: 1.5, up: 1 },
  ],
  pieces: [
    { p: 'in_c002_2_dribbles', at: [0, 0, 0] },
    { p: 'in_c002_2_pour', wall: ['back', 1.05], o: { skin: 'flamingo', w: 0.55, h: 3.6, r: 1.35, seed: 3 } },
    { p: 'in_c002_2_pour', wall: ['back', -0.95], o: { skin: 'sunflower', w: 0.5, h: 3.6, r: 1.2, seed: 2 } },
    { p: 'in_c002_2_pour', wall: ['back', 0.1], o: { skin: 'lagoon', w: 0.72, h: 3.6, r: 1.95, seed: 5 } },
    { p: 'in_c002_2_tin', at: [-2.75, 0, 1.35], deg: 24, o: { r: 0.85, skin: 'tomato' } },
    { p: 'in_c002_2_mixer', at: [1.95, 0, 0.4], deg: -10, o: { w: 2.7 } },
    { p: 'in_c002_2_card', wall: [4, 0, 2.15], o: { w: 1.6 } },
    { p: 'in_c002_2_brush', wall: ['left', 0.3, 2.95], o: { w: 2.1, skin: 'tomato' } },
    {
      p: 'in_shelves',
      wall: ['left', 0.1],
      o: { w: 2.2, h: 0.95, n: 2, of: 'paint', skin: 'birch', big: 1.5 },
    },
    { p: 'in_c002_2_pyramid', at: [-2.75, 0, -1.2], deg: 18, o: { n: 4, s: 1.45 } },
    { p: 'in_c002_2_wheel', at: [-0.65, 0, -1.75], o: { r: 0.95 } },
    { p: 'in_c002_2_dog', at: [0.85, 0, -2.0], deg: -20 },
    { p: 'in_c002_2_brushes', at: [3.4, 0, -2.2], o: { s: 1 } },
    { p: 'in_pendant', at: [2.6, 0, 0.1], o: { kind: 'cone', skin: 'sunflower', drop: 1 } },
    { p: 'in_pendant', at: [1.2, 0, 0.1], o: { kind: 'cone', skin: 'lagoon', drop: 1 } },
    { p: 'in_pendant', at: [-1.6, 0, -0.6], o: { kind: 'cone', skin: 'flamingo', drop: 0.8 } },
  ],
};
export default room;
