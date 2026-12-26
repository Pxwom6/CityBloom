import type { RoomRecipe } from '../../../../inside/recipe';
import type { RoomMaker } from '../../../../inside/maker';
import { count, piece, size, skin } from '../../../../inside/furniture';
import { ball, bend, box, drum, facing, hoop, lathe, p, pipe, soft, v } from '../../../../inside/shapes';
import { steam, fire } from '../../../kit/shelves/insideHome';
import { shiny, satin, matt, flat, rod, around, disc, bird, prints, block } from './_terraces';

/** Bricks that catch the light, here and there on a face looking to −z. */
function bricks(m: RoomMaker, c: string, z: number, at: readonly (readonly [number, number])[]): void {
  m.part(`${c}+`, (t) => {
    for (const [x, y] of at) soft(t, x - 0.11, x + 0.11, y, y + 0.09, z - 0.014, z + 0.02, 0.012);
  });
}

/** A black hearth in a brick face at `z`, `w` wide and `h` high, its foot at `y`. */
function hole(m: RoomMaker, x: number, w: number, h: number, z: number, deep: number): void {
  m.part(
    'soot',
    (t) => {
      const [a, b] = [x - w / 2, x + w / 2];
      facing(t, [v(a, 0, z + deep), v(b, 0, z + deep), v(b, h, z + deep), v(a, h, z + deep)], [0, 0, -1]);
      facing(t, [v(a, 0, z), v(a, h, z), v(a, h, z + deep), v(a, 0, z + deep)], [1, 0, 0]);
      facing(t, [v(b, 0, z), v(b, h, z), v(b, h, z + deep), v(b, 0, z + deep)], [-1, 0, 0]);
      facing(t, [v(a, h, z), v(b, h, z), v(b, h, z + deep), v(a, h, z + deep)], [0, -1, 0]);
    },
    { crease: 0 },
  );
}

/**
 * The great stack, coming down through the house from the roof: two hearths side by side, one alight and one with
 * somebody in it, and on its shoulder the pots, which are an organ.
 */
export const stack = piece({
  id: 'in_r101_2_stack',
  name: 'Chimney stack',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { skin: skin('brick') },
  build(o, m) {
    const [W, D, H] = [1.6, 1.05, 1.42];
    m.solid(-W, W, -D, 0, 3);
    m.part(
      o.skin,
      (t) => {
        for (const [a, b] of [
          [-W, -1.3],
          [-0.3, 0.3],
          [1.3, W],
        ] as const)
          soft(t, a, b, 0, H, -D, 0, 0.03);
        soft(t, -W, W, 0.98, H, -D + 0.01, 0, 0.03);
        soft(t, -W + 0.25, W - 0.25, H - 0.02, m.high - 0.02, -0.46, 0, 0.03);
      },
      matt,
    );
    bricks(m, o.skin, -D, [
      [-1.45, 0.25],
      [-1.44, 0.62],
      [0.05, 0.2],
      [-0.1, 0.5],
      [0.1, 0.8],
      [1.45, 0.4],
      [1.46, 0.85],
      [-0.9, 1.1],
      [-0.35, 1.2],
      [0.2, 1.06],
      [0.75, 1.18],
      [1.2, 1.1],
      [-1.4, 1.2],
    ]);
    bricks(m, o.skin, -0.46, [
      [-1.1, 1.7],
      [-0.4, 2.3],
      [0.3, 2.0],
      [0.9, 2.5],
      [-0.8, 2.65],
      [1.1, 1.8],
    ]);
    for (const x of [-0.8, 0.8]) {
      hole(m, x, 1.0, 0.98, -D + 0.02, 0.75);
      m.part(`${o.skin}+`, (t) => {
        for (let i = 0; i < 8; i++)
          soft(
            t,
            x - 0.45 + i * 0.129 - 0.055,
            x - 0.45 + i * 0.129 + 0.055,
            0.92,
            1.07,
            -D - 0.02,
            -D + 0.03,
            0.012,
          );
      });
    }
    m.part('stone', (t) => soft(t, -W - 0.1, W + 0.1, 0, 0.06, -D - 0.42, -D + 0.1, 0.02), { casts: false });
    m.part('cream2', (t) => soft(t, -W - 0.1, W + 0.1, H, H + 0.09, -D - 0.08, 0, 0.025), satin);
    fire(m, 0.8, 0.06, -D + 0.38, true, 1.2);
    // He is early. He'll be down in a minute.
    m.part('soot+', (t) => {
      rod(t, v(-1.15, 0.1, -D + 0.3), v(-0.45, 0.1, -D + 0.3), 0.02);
      for (const x of [-1.05, -0.88, -0.72, -0.55])
        rod(t, v(x, 0.02, -D + 0.18), v(x, 0.1, -D + 0.5), 0.016, 5);
    });
    m.part('snow', (t) => drum(t, -0.36, -D - 0.2, 0.06, 0.08, 0.13, 12, 0.008), shiny);
    m.part('toast', (t) => {
      for (const [x, z] of [
        [-0.4, -0.22],
        [-0.3, -0.17],
        [-0.36, -0.12],
      ] as const)
        drum(t, x, -D + z, 0.08, 0.125, 0.045, 8, 0.012, 0.055);
    });
    m.toy(
      {
        name: 'boots up the chimney',
        kind: 'once',
        secs: 2.6,
        sound: 'thump',
        says: [
          'He’s early. He’ll be down in a minute.',
          '“Ho ho — is this number nine?”',
          'It’s the pudding. It was the third one.',
          'Leave him. He says it’s warm.',
        ],
      },
      () => {
        for (const s of [-1, 1])
          m.move(
            { k: 'swing', axis: [1, 0, 0], at: [-0.8, 1.05, -D + 0.32], by: 0.34 * s, every: 0.55 },
            () => {
              const x = -0.8 + s * 0.13;
              m.part(
                'poppy',
                (t) => rod(t, v(x, 1.1, -D + 0.36), v(x + s * 0.02, 0.62, -D + 0.3), 0.105, 9),
                matt,
              );
              m.part(
                'snow',
                (t) => rod(t, v(x + s * 0.02, 0.66, -D + 0.305), v(x + s * 0.02, 0.56, -D + 0.295), 0.13, 9),
                matt,
              );
              m.part(
                'coal',
                (t) => {
                  rod(t, v(x + s * 0.02, 0.58, -D + 0.3), v(x + s * 0.02, 0.38, -D + 0.29), 0.095, 9);
                  soft(t, x - 0.08 + s * 0.03, x + 0.1 + s * 0.03, 0.3, 0.44, -D + 0.02, -D + 0.38, 0.05);
                },
                shiny,
              );
            },
          );
      },
    );
    // The pots, big and little, in a row: each has a note of its own, and a ring of its own to send up.
    const pots = [0.62, 0.5, 0.42, 0.34, 0.28];
    pots.forEach((h, i) => {
      const x = 1.12 - i * 0.56;
      const r = 0.1 + h * 0.13;
      m.toy(
        {
          name: 'chimney pot',
          kind: 'once',
          secs: 2.2,
          sound: 'toot',
          note: [0, 4, 7, 9, 12][i]!,
          says: ['O.', 'O o .', 'It says “O”.', 'It says nothing, beautifully.'],
        },
        () => {
          m.at({ at: [x, H + 0.09, -0.74] }, () => {
            m.part(
              'terracotta',
              (t) => {
                lathe(
                  t,
                  [
                    p(r * 1.12, 0),
                    p(r * 1.12, 0.05),
                    p(r, 0.07),
                    p(r * 0.82, h - 0.08),
                    p(r * 1.05, h - 0.06),
                    p(r * 1.05, h),
                    p(r * 0.72, h),
                    p(r * 0.6, h - 0.12),
                  ],
                  12,
                );
              },
              { gloss: 0.25 },
            );
            m.part('soot', (t) => disc(t, 0, h - 0.08, 0, r * 0.75, 10), flat);
            for (let q = 0; q < 2; q++)
              m.move({ k: 'flicker', at: [0, h, 0], by: 0.05, rate: 0.55 + q * 0.08, rise: 0.85 }, () =>
                m.part('steel+', (t) => hoop(t, 0, h + 0.05, 0, r * 1.5, 0.045, 14, 5), {
                  gloss: 0,
                  casts: false,
                }),
              );
          });
        },
      );
    });
  },
});

/** A little hearth for a corner, with something of its own over the fire. */
export const cornerHearth = piece({
  id: 'in_r101_2_corner',
  name: 'Corner hearth',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('brick'), pot: count('Pot over it', 1, 0, 1) },
  build(o, m) {
    m.solid(-0.62, 0.62, -0.32, 0.4, 2);
    m.part(
      o.skin,
      (t) => {
        for (const s of [-1, 1]) soft(t, s * 0.52 - 0.13, s * 0.52 + 0.13, 0, 1.12, -0.34, 0.2, 0.025);
        soft(t, -0.65, 0.65, 0.84, 1.12, -0.33, 0.2, 0.025);
        soft(t, -0.4, 0.4, 1.1, m.high - 0.02, -0.12, 0.42, 0.03);
      },
      matt,
    );
    bricks(m, o.skin, -0.34, [
      [-0.52, 0.3],
      [0.52, 0.55],
      [-0.2, 0.95],
      [0.3, 0.98],
      [-0.52, 0.75],
    ]);
    bricks(m, o.skin, -0.12, [
      [-0.15, 1.5],
      [0.2, 1.9],
      [-0.1, 2.3],
      [0.1, 2.6],
    ]);
    hole(m, 0, 0.8, 0.84, -0.32, 0.45);
    m.part('stone', (t) => soft(t, -0.72, 0.72, 0, 0.05, -0.62, -0.1, 0.02), { casts: false });
    m.part('cream2', (t) => soft(t, -0.72, 0.72, 1.12, 1.2, -0.42, 0.2, 0.02), satin);
    if (o.pot) {
      m.part(
        'gunmetal',
        (t) => {
          rod(t, v(-0.38, 0.72, -0.16), v(0.38, 0.72, -0.16), 0.018);
          rod(t, v(0, 0.72, -0.16), v(0, 0.56, -0.16), 0.012, 4);
        },
        shiny,
      );
      m.toy(
        {
          name: 'stew',
          kind: 'once',
          secs: 3,
          sound: 'bubbles',
          says: [
            'Since Thursday.',
            'It’s ready when it’s ready.',
            'Mostly carrot. Slightly robin. (He fell in. He’s fine.)',
          ],
        },
        () => {
          m.part(
            'coal',
            (t) =>
              lathe(
                t,
                [p(0, 0.3), p(0.17, 0.32), p(0.22, 0.44), p(0.2, 0.54), p(0.23, 0.57), p(0.17, 0.57)],
                13,
                0,
                -0.16,
              ),
            satin,
          );
          m.part('marigold', (t) => disc(t, 0, 0.545, -0.16, 0.185, 12), flat);
          steam(m, 0, 0.58, -0.18, 3, 'snow', 1.3);
        },
      );
      m.part(
        'brass',
        (t) => pipe(t, bend([-0.2, 0.54, -0.16], [0, 0.72, -0.16], [0.2, 0.54, -0.16], 5), 0.012, 4),
        shiny,
      );
    }
    fire(m, 0, 0.04, -0.06, true, 0.72);
    m.part(
      'brass',
      (t) => {
        for (const x of [-0.42, 0.42]) {
          drum(t, x, -0.2, 1.2, 1.24, 0.07, 10, 0.01);
          rod(t, v(x, 1.22, -0.2), v(x, 1.42, -0.2), 0.02);
        }
      },
      shiny,
    );
    m.part('two', (t) => ball(t, 0, 1.32, -0.2, 0.1, 1.1, 10, 6), shiny);
    m.part('two', (t) => pipe(t, [v(0, 1.4, -0.2), v(0, 1.48, -0.2)], [0.03, 0.05], 8), shiny);
  },
});

/** The coal scuttle. It isn't coal on top. */
export const scuttle = piece({
  id: 'in_r101_2_scuttle',
  name: 'Coal scuttle with a robin',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.part(
      'brass',
      (t) => {
        lathe(t, [p(0, 0), p(0.17, 0), p(0.19, 0.03), p(0.25, 0.32), p(0.24, 0.34), p(0.2, 0.3)], 14);
        pipe(t, bend([-0.24, 0.3, 0], [0, 0.78, 0.06], [0.24, 0.3, 0], 8), 0.016, 5);
      },
      shiny,
    );
    m.part(
      'soot+',
      (t) => {
        around(6, (_, c, s, i) => ball(t, c * 0.13, 0.29 + (i % 2) * 0.03, s * 0.13, 0.085, 0.9, 6, 4));
        ball(t, 0, 0.33, 0, 0.1, 0.8, 6, 4);
      },
      { gloss: 0.5, crease: 15 },
    );
    m.toy(
      {
        name: 'robin',
        kind: 'once',
        secs: 1.8,
        sound: 'tweet',
        says: [
          'Tweet. (Shut the lid, there’s a draught.)',
          'He comes with the coal.',
          'He’s not lost. He’s warm.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.14, 0], every: 0.45 }, () =>
          m.at({ at: [0, 0.36, 0], deg: -15, scale: 1.05 }, () =>
            bird(m, 'oak', { belly: 'poppy', wing: 'walnut', beak: 'gold' }),
          ),
        ),
    );
  },
});

/** The sweep's brushes, in the umbrella stand, with one umbrella that would rather not be asked. */
export const brushes = piece({
  id: 'in_r101_2_brushes',
  name: 'Sweep’s brushes',
  shelf: 'storage',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.part(
      'one',
      (t) =>
        lathe(
          t,
          [p(0, 0), p(0.2, 0), p(0.22, 0.04), p(0.19, 0.3), p(0.23, 0.56), p(0.2, 0.57), p(0.17, 0.3)],
          14,
        ),
      shiny,
    );
    m.part(
      'snow',
      (t) => {
        for (const y of [0.12, 0.42]) lathe(t, [p(0.212 - y * 0.02, y), p(0.214 - y * 0.01, y + 0.05)], 14);
      },
      shiny,
    );
    const up: [number, number, number, number][] = [
      [-0.1, 0.05, 1.5, 0.24],
      [0.1, 0.02, 1.25, 0.19],
      [0.02, -0.1, 1.72, 0.16],
    ];
    m.toy(
      {
        name: 'sweep’s brushes',
        kind: 'once',
        secs: 1.8,
        sound: 'swish',
        says: [
          'A-choo.',
          'The big one’s for the chimney. The small one’s for his ears.',
          'Good luck if you shake its hand. It hasn’t got one.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.2, 0], by: 0.12, every: 0.4 }, () => {
          for (const [x, z, h, r] of up) {
            const [tx, tz] = [x * 2.6, z * 2.2];
            m.part('larch', (t) => rod(t, v(x * 0.6, 0.1, z * 0.6), v(tx, h, tz), 0.018, 5));
            m.part(
              'coal',
              (t) => {
                around(14, (_, c, s) => {
                  for (const q of [-0.35, 0.1, 0.5]) {
                    const k = Math.sqrt(1 - q * q);
                    pipe(t, [v(tx, h, tz), v(tx + c * r * k, h + q * r, tz + s * r * k)], [0.012, 0.006], 3);
                  }
                });
                ball(t, tx, h, tz, r * 0.42, 1, 8, 5);
              },
              matt,
            );
          }
        }),
    );
  },
});

/** A white cat, who was. */
export const sootyCat = piece({
  id: 'in_r101_2_cat',
  name: 'Cat who has been up the chimney',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: {},
  build(_o, m) {
    m.toy(
      {
        name: 'cat',
        kind: 'once',
        secs: 2.4,
        sound: 'meow',
        says: [
          'What footprints?',
          'She was grey when she went up. And white before that.',
          'Those could be anybody’s.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.18, every: 0.8 }, () => {
          m.part(
            'snow',
            (t) => {
              lathe(t, [p(0, 0), p(0.13, 0), p(0.15, 0.08), p(0.12, 0.23), p(0.07, 0.33), p(0, 0.34)], 11);
              pipe(
                t,
                bend([0.03, 0.04, 0.1], [0.27, 0.03, 0.18], [0.29, 0.16, 0.03], 5),
                [0.04, 0.037, 0.03, 0.024],
                6,
              );
            },
            matt,
          );
          m.part(
            'soot',
            (t) => {
              ball(t, 0, 0.4, -0.04, 0.115, 0.92, 11, 6);
              for (const s of [-1, 1]) {
                lathe(t, [p(0.045, 0.48), p(0, 0.56)], 5, s * 0.064, -0.03);
                ball(t, s * 0.06, 0.025, -0.12, 0.042, 0.8, 7, 4);
              }
            },
            matt,
          );
          m.part(
            'sunflower',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.046, 0.42, -0.138, 0.024, 1.1, 7, 4);
            },
            shiny,
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.046, 0.42, -0.157, 0.011, 1.6, 5, 4);
            },
            shiny,
          );
        });
      },
    );
  },
});

/** The white rug, and who has been across it. */
export const sootyRug = piece({
  id: 'in_r101_2_rug',
  name: 'White rug, once',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { w: size('Width', 2.8, 1, 5, 0.1), d: size('Depth', 1.7, 0.8, 3, 0.1) },
  build(o, m) {
    m.part('milk', (t) => soft(t, -o.w / 2, o.w / 2, 0, 0.03, -o.d / 2, o.d / 2, 0.012), {
      casts: false,
      gloss: 0,
    });
    m.part(
      'two',
      (t) => {
        for (const s of [-1, 1])
          for (let i = 0; i < 9; i++)
            box(
              t,
              s * (o.w / 2 + 0.05) - 0.05,
              s * (o.w / 2 + 0.05) + 0.05,
              0,
              0.014,
              -o.d / 2 + 0.06 + (i * (o.d - 0.12)) / 8 - 0.02,
              -o.d / 2 + 0.06 + (i * (o.d - 0.12)) / 8 + 0.02,
            );
      },
      flat,
    );
    prints(
      m,
      'soot',
      [
        [-0.95, o.d / 2 - 0.08],
        [-0.55, 0.35],
        [0.1, 0.1],
        [0.55, -0.35],
        [1.15, -0.3],
      ],
      0.035,
      1.25,
      0.21,
    );
  },
});

/** The coal: a neat heap of it, since there is always a neat heap of it. */
export const logs = piece({
  id: 'in_r101_2_logs',
  name: 'Wood for five fires',
  shelf: 'storage',
  zero: 'back',
  params: { n: count('Rows', 3, 1, 5) },
  build(o, m) {
    const ends: [number, number][] = [];
    for (let j = 0; j < o.n; j++)
      for (let i = 0; i < 5 - (j % 2); i++) ends.push([-0.4 + i * 0.2 + (j % 2) * 0.1, 0.1 + j * 0.175]);
    m.part(
      'umber',
      (t) => {
        for (const [x, y] of ends) rod(t, v(x, y, -0.55), v(x, y, -0.02), 0.095, 8);
      },
      matt,
    );
    m.part(
      'birch',
      (t) => {
        for (const [x, y] of ends) rod(t, v(x, y, -0.562), v(x, y, -0.55), 0.075, 8);
      },
      matt,
    );
    m.part(
      'gunmetal',
      (t) => {
        for (const s of [-1, 1]) block(t, s * 0.54, 0, -0.28, 0.04, 0.3 + o.n * 0.16, 0.5, 0.01);
      },
      shiny,
    );
  },
});

/** The chimney-pot terrace: the chimneys came first, and the house is what is left over between them. */
const room: RoomRecipe = {
  v: 1,
  id: 'R101-2',
  name: 'Chimney-pot terrace',
  w: 8.6,
  d: 5.9,
  h: 3.1,
  floor: 'boards',
  paper: 'half',
  dim: 0.4,
  paint: {
    floor: 'chestnut',
    floor2: 'umber',
    wood: 'oak',
    trim: 'cream2',
    wall: 'butter',
    wall2: 'verdigris',
  },
  openings: [
    { kind: 'door', wall: 'front', along: 1, w: 1.2, h: 2.3, top: 'arch', c: 'sunflower' },
    { kind: 'window', wall: 'front', along: -1.2, w: 1.7, h: 1.4, up: 0.9 },
    { kind: 'window', wall: 'left', along: -0.6, w: 1.3, h: 1.25, up: 1.15 },
    { kind: 'window', wall: 'back', along: 2.25, w: 0.8, h: 1.15, up: 1.3 },
  ],
  pieces: [
    { p: 'in_r101_2_stack', wall: ['back', 0] },
    { p: 'in_r101_2_corner', at: [3.55, 0, 2.2], deg: 42 },
    { p: 'in_r101_2_corner', at: [-3.55, 0, 2.2], deg: -42, o: { pot: 0 } },
    { p: 'in_r101_2_rug', at: [0.05, 0, 0.55], o: { w: 2.9, d: 1.7 } },
    { p: 'in_r101_2_cat', at: [1.85, 0, 0.15], deg: 15 },
    { p: 'in_r101_2_scuttle', at: [2.05, 0, 1.65], deg: -10 },
    { p: 'in_r101_2_brushes', at: [-2.15, 0, 2.45] },
    { p: 'in_rocker', at: [-1.35, 0, 0.75], deg: -128, o: { pillow: 'two' } },
    { p: 'in_counter', wall: ['left', -0.35], o: { w: 1.8, skin: 'one', has: 'both' } },
    { nook: 'table', at: [2.1, 0, -1.35] },
    {
      p: 'in_bed',
      wall: ['right', -0.15],
      o: { w: 1.5, l: 1.9, quilt: 'two', pattern: 'patch', head: 'bars', skin: 'brass' },
    },
    { nook: 'bed', wall: ['right', 1.75] },
    { nook: 'fond', at: [3.55, 0, -2.3], deg: 90 },
    { p: 'in_doormat', at: [1, 0, -2.55], o: { skin: 'coal' } },
    { nook: 'two', at: [-1.0, 0, -1.15] },
  ],
};
export default room;
