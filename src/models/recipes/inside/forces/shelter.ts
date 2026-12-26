import { books } from '../../../kit/shelves/insideHome';
import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import { ball, board, cos, dome, drum, lathe, p, pipe, round, sin, v } from '../../../../inside/shapes';
import {
  appears,
  around,
  bx,
  chip,
  disc,
  egg,
  eyes,
  flat,
  half,
  lit,
  matt,
  plate,
  rod,
  shiny,
  TAU,
} from './_toys';

/** Under the toadstool: a burrow for a rainy day, with jam for a rainy year, and the worms next door. */

/** How wide a round shelf is, `q` of the way from its middle to its top. */
const bulge = (q: number): number => Math.sqrt(Math.max(0.05, 1 - q * q));

/** The rim of the toadstool's cap, along the top of a wall: red, with spots, and its gills behind. */
export const rim = piece({
  id: 'in_shelter_rim',
  name: 'Rim of the cap',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 2, 0.8, 4, 0.1), i: count('Which', 0, 0, 20), skin: skin('poppy') },
  build(o, m) {
    const x = o.w / 2;
    m.part(
      o.skin,
      (t) => {
        pipe(t, [v(-x, 0.12, -0.21), v(x, 0.12, -0.21)], 0.34, 10);
      },
      { gloss: 0.7 },
    );
    m.part(
      'snow',
      (t) => {
        for (const [a, b, r] of [
          [-0.55, 0.16, 0.17],
          [0.12, 0.02, 0.12],
          [0.62, 0.2, 0.15],
        ] as const)
          egg(t, [a * x * (o.i % 2 ? -1 : 1), b, -0.49], r, r * 0.9, 0.09, 9, 4);
      },
      half,
    );
    m.part(
      'cream',
      (t) => {
        const n = Math.round(o.w / 0.2);
        for (let i = 0; i < n; i++)
          board(
            t,
            [
              p(-x + (i + 0.35) * (o.w / n), -0.18),
              p(-x + (i + 0.62) * (o.w / n), -0.18),
              p(-x + (i + 0.5) * (o.w / n), -0.52),
            ],
            -0.06,
            0.04,
          );
      },
      matt,
    );
  },
});

/** The stalk, with a stove in it. */
export const stove = piece({
  id: 'in_shelter_stove',
  name: 'Stove in the stalk',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 3.6, 2, 5, 0.1), skin: skin('vanilla') },
  build(o, m) {
    m.part(
      o.skin,
      (t) =>
        lathe(
          t,
          [p(1.0, 0), p(0.86, 0.3), p(0.68, 0.9), p(0.6, 1.9), p(0.66, o.h - 0.4), p(1.0, o.h), p(0, o.h)],
          20,
        ),
      matt,
    );
    // Its frill, half way up: a shelf, if you're careful.
    m.part(
      'snow',
      (t) => lathe(t, [p(0.6, 1.9), p(0.9, 1.78), p(1.0, 1.76), p(0.95, 1.84), p(0.6, 1.98)], 20),
      half,
    );
    for (const [a, c] of [
      [-0.8, 'pool'],
      [-1.25, 'sunflower'],
      [-1.85, 'flamingo'],
      [-2.35, 'leaf'],
    ] as const)
      m.part(
        c,
        (t) => {
          drum(t, cos(a) * 0.8, sin(a) * 0.8, 1.88, 2.02, 0.07, 9, 0.02);
        },
        shiny,
      );
    m.part(
      'brick',
      (t) => {
        for (let i = 0; i <= 8; i++) {
          const a = (i / 8) * 3.1416;
          bx(t, cos(a) * 0.46, 0.55 + sin(a) * 0.46 - 0.08, -0.78 + sin(a) * 0.05, 0.2, 0.17, 0.2, 0.04);
        }
        for (const s of [-1, 1])
          for (let j = 0; j < 3; j++) bx(t, s * 0.46, j * 0.18, -0.86, 0.2, 0.16, 0.22, 0.03);
      },
      matt,
    );
    m.part(
      'soot',
      (t) =>
        board(
          t,
          [
            p(-0.38, 0.02),
            p(0.38, 0.02),
            p(0.38, 0.55),
            ...Array.from({ length: 7 }, (_, i) =>
              p(cos(((i + 0.5) / 7) * 3.1416) * 0.38, 0.55 + sin(((i + 0.5) / 7) * 3.1416) * 0.38),
            ),
            p(-0.38, 0.55),
          ],
          -0.86,
          0.1,
        ),
      matt,
    );
    m.part('stone', (t) => drum(t, 0, -1.0, 0, 0.06, 0.72, 20, 0.02), matt);
    m.toy(
      {
        name: 'stove',
        on: true,
        sound: 'fire',
        says: ['It’s a very safe one. It asks first.', 'Marshmallows are in the jar marked “emergency”.'],
      },
      () => {
        m.part(
          'bark',
          (t) => {
            rod(t, v(-0.24, 0.14, -0.94), v(0.24, 0.16, -0.9), 0.055, 7);
            rod(t, v(-0.2, 0.12, -1.0), v(0.18, 0.22, -0.9), 0.05, 7);
          },
          matt,
        );
        for (const [x, h, c] of [
          [-0.12, 0.34, 'flame'],
          [0.1, 0.4, 'flame'],
          [0, 0.28, 'bulb'],
        ] as const)
          m.move({ k: 'flicker', at: [x, 0.18, -0.95], by: 0.18, rate: 1.2 }, () =>
            m.part(
              c,
              (t) =>
                lathe(
                  t,
                  [p(0, 0.16), p(0.1, 0.24), p(0.07, 0.18 + h * 0.6), p(0, 0.18 + h)],
                  7,
                  x,
                  c === 'bulb' ? -1.0 : -0.95,
                ),
              lit,
            ),
          );
        m.lamp([0, 0.6, -1.45], 'flame', 2.2, 5);
      },
    );
    m.solidRound(0, 0, 0.98, 3);
    m.solidRound(0, -1.0, 0.5, 0.6);
  },
});

/** The worms' own front doors. Each has a mat, a lamp and a very small letterbox. */
export const wormDoors = piece({
  id: 'in_shelter_worms',
  name: 'Worms’ front doors',
  shelf: 'fun',
  zero: 'back',
  solid: 'none',
  params: { n: count('How many', 3, 1, 4), i: count('Which', 0, 0, 6) },
  build(o, m) {
    const cs = ['leaf', 'poppy', 'blue', 'sunflower', 'plum', 'teal'];
    for (let i = 0; i < o.n; i++) {
      const x = (i - (o.n - 1) / 2) * 0.98;
      const k = i + o.i;
      m.at({ at: [x, 0, 0], scale: 1.4 }, () => {
        m.part('umber', (t) => plate(t, 0, 0.32, 0, 0.29, 0.05, 18), matt);
        m.part(
          'birch',
          (t) => {
            for (let q = 0; q < 12; q++) {
              const a = (q / 12) * TAU;
              bx(t, cos(a) * 0.3, 0.32 + sin(a) * 0.3 - 0.045, -0.04, 0.11, 0.09, 0.08, 0.03);
            }
          },
          half,
        );
        m.toy(
          {
            name: 'worm’s front door',
            kind: 'once',
            secs: 3,
            note: [0, 4, 7, 12][i]!,
            sound: 'chime',
            says: [
              ['Not today, thank you.', 'Oh! It’s you. I’m not dressed. I’m never dressed.'],
              ['Next door. No, the other next door.', 'We’re all out. Except me.'],
              ['Shh, I’ve just got the string to sleep.', 'Is it raining? Lovely!'],
              ['Wrong end. Try round the back.'],
            ][k % 4]!,
          },
          () => {
            m.move({ k: 'open', axis: [0, 1, 0], at: [-0.23, 0, -0.06], by: -1.9, time: 0.4 }, () => {
              m.part(cs[k % 6]!, (t) => plate(t, 0, 0.32, -0.05, 0.25, 0.035, 18), half);
              m.part(
                'gold',
                (t) => {
                  ball(t, 0.16, 0.32, -0.1, 0.022, 1, 6, 4);
                  bx(t, -0.03, 0.36, -0.092, 0.13, 0.035, 0.012, 0.004);
                },
                shiny,
              );
            });
            appears(m, [0, 0.2, 0], () =>
              m.at({ at: [0, 0.14, 0] }, () => {
                m.part(
                  'salmon',
                  (t) =>
                    pipe(
                      t,
                      [v(0, 0.0, -0.02), v(0, 0.02, -0.07), v(0, 0.1, -0.13), v(0, 0.24, -0.12)],
                      [0.06, 0.07, 0.07, 0.076],
                      9,
                    ),
                  half,
                );
                eyes(m, 0.26, -0.19, 0.033, 0.016);
                if (k % 3 === 0)
                  m.part(
                    'ink',
                    (t) => {
                      drum(t, 0, -0.12, 0.3, 0.32, 0.1, 12, 0.005);
                      drum(t, 0, -0.12, 0.31, 0.42, 0.065, 12, 0.01);
                    },
                    half,
                  );
                if (k % 3 === 1)
                  m.part(
                    'snow',
                    (t) => around(7, 0.055, (a, b) => ball(t, a, 0.31, b - 0.12, 0.034, 1, 6, 3)),
                    matt,
                  );
                if (k % 3 === 2)
                  m.part(
                    'blue',
                    (t) => {
                      dome(t, 0, 0.3, -0.12, 0.08, 0.07, 10, 3);
                      bx(t, 0, 0.29, -0.21, 0.1, 0.018, 0.1, 0.008);
                    },
                    half,
                  );
              }),
            );
          },
        );
        m.part(cs[(k + 3) % 6]!, (t) => bx(t, 0, 0, -0.24, 0.34, 0.02, 0.2, 0.006), matt);
        m.part('bulb', (t) => ball(t, 0.3, 0.72, -0.07, 0.04, 1, 7, 4), lit);
        m.part('ink', (t) => rod(t, v(0.3, 0.76, 0), v(0.3, 0.78, -0.07), 0.01, 4), flat);
      });
    }
    m.lamp([0, 0.8, -0.35], 'bulb', 0.55, 2.2);
  },
});

/** A game on a mushroom, with every piece but one. The one is being used as a doorstop, a hat stand and a friend. */
export const game = piece({
  id: 'in_shelter_game',
  name: 'Board game',
  shelf: 'tables',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('marigold') },
  build(o, m) {
    m.part('vanilla', (t) => lathe(t, [p(0.3, 0), p(0.2, 0.3), p(0.24, 0.6)], 14), matt);
    m.part(
      o.skin,
      (t) => lathe(t, [p(0.24, 0.5), p(0.85, 0.52), p(0.92, 0.6), p(0.86, 0.68), p(0, 0.72)], 26),
      half,
    );
    m.part('snow', (t) => bx(t, 0, 0.7, 0, 1.06, 0.03, 1.06, 0.01), half);
    // Four corners, four colours, and a path that goes past the snake twice.
    const cs = ['poppy', 'blue', 'sunflower', 'leaf'];
    for (let i = 0; i < 4; i++) {
      const [x, z] = [i % 2 ? 0.33 : -0.33, i < 2 ? 0.33 : -0.33];
      m.part(
        cs[i]!,
        (t) => {
          disc(t, x, 0.735, z, 0.17, 16);
          for (let k = 0; k < 3; k++)
            disc(t, x * (0.08 + k * 0.12), 0.735, z < 0 ? -0.12 - k * 0.13 : 0.12 + k * 0.13, 0.045, 8);
        },
        flat,
      );
      if (i === 1) continue;
      m.part(
        cs[i]!,
        (t) => {
          for (const d of [0, 1]) {
            lathe(
              t,
              [p(0.07, 0.74), p(0.035, 0.86), p(0.03, 0.9)],
              9,
              x + d * 0.12 - 0.06,
              z + d * 0.08 - 0.04,
            );
            ball(t, x + d * 0.12 - 0.06, 0.94, z + d * 0.08 - 0.04, 0.05, 1, 8, 5);
          }
        },
        shiny,
      );
    }
    m.toy(
      {
        name: 'dice',
        kind: 'once',
        secs: 2,
        sound: 'tap',
        says: [
          'Six! Again! That’s eleven years running.',
          'You’re blue. Blue’s holding the door.',
          'We’ve been playing since the last war. It was with the badgers.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.55, 0], every: 1 }, () =>
          m.move({ k: 'spin', axis: [0.6, 0.5, 0.6], at: [0, 0.82, 0], rate: 1 }, () => {
            m.part('snow', (t) => bx(t, 0, 0.74, 0, 0.17, 0.17, 0.17, 0.035), shiny);
            m.part(
              'ink',
              (t) => {
                for (const [a, b] of [
                  [-0.04, 0.78],
                  [0.04, 0.78],
                  [-0.04, 0.825],
                  [0.04, 0.825],
                  [-0.04, 0.87],
                  [0.04, 0.87],
                ] as const)
                  chip(t, a, b, -0.088, 0.022, 0.022);
              },
              flat,
            );
          }),
        ),
    );
    m.solidRound(0, 0, 0.88, 0.75);
    // Stools: three small toadstools.
    for (const [x, z, c] of [
      [-1.25, -0.2, 'poppy'],
      [1.25, 0.1, 'flamingo'],
      [0.15, 1.25, 'pool'],
    ] as const) {
      m.part('vanilla', (t) => lathe(t, [p(0.16, 0), p(0.1, 0.18), p(0.13, 0.36)], 10, x, z), matt);
      m.part(c, (t) => dome(t, x, 0.32, z, 0.28, 0.15, 14, 4), half);
      m.part(
        'snow',
        (t) => {
          for (let i = 0; i < 4; i++)
            egg(t, [x + cos(i * 1.6) * 0.17, 0.42, z + sin(i * 1.6) * 0.17], 0.05, 0.03, 0.05, 6, 3);
        },
        half,
      );
      m.solidRound(x, z, 0.16, 0.4);
    }
    m.place([-1.25, 0, -0.2], 'work', 'sit', -80);
    m.place([1.25, 0, 0.1], 'work', 'sit', 95);
    m.place([0.15, 0, 1.25], 'watch', 'sit', 0);
  },
});

/** The missing piece, holding the door. It has been given a hat and a biscuit. */
export const pawn = piece({
  id: 'in_shelter_pawn',
  name: 'The missing piece',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('blue'), h: size('Height', 1.3, 0.7, 2, 0.05) },
  build(o, m) {
    m.toy(
      {
        name: 'missing piece',
        kind: 'once',
        secs: 1.6,
        sound: 'thump',
        says: ['Blue. You’ve found blue! …Blue likes it here.', 'He’s got a view, and a job, and a hat.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.07, every: 0.4 }, () =>
          m.at({ scale: o.h / 1.3 }, () => {
            m.part(
              o.skin,
              (t) => {
                lathe(
                  t,
                  [
                    p(0, 0),
                    p(0.36, 0),
                    p(0.37, 0.1),
                    p(0.3, 0.2),
                    p(0.15, 0.55),
                    p(0.14, 0.72),
                    p(0.22, 0.78),
                    p(0.1, 0.84),
                  ],
                  18,
                );
                ball(t, 0, 1.02, 0, 0.24, 1, 14, 8);
              },
              shiny,
            );
            m.part(
              'waffle',
              (t) => {
                drum(t, 0, 0, 1.17, 1.2, 0.34, 18, 0.01);
                dome(t, 0, 1.18, 0, 0.21, 0.16, 14, 4);
              },
              matt,
            );
            m.part('poppy', (t) => drum(t, 0, 0, 1.19, 1.25, 0.215, 16, 0.004), half);
          }),
        ),
    );
  },
});

/** Glowing toadstools, small, middling and large: a tune, if you know it. */
export const glowing = piece({
  id: 'in_shelter_glow',
  name: 'Glowing toadstools',
  shelf: 'lights',
  zero: 'middle',
  solid: 'own',
  params: { c: skin('flamingo') },
  build(o, m) {
    for (const [i, [x, z, s]] of (
      [
        [-0.42, -0.1, 0.62],
        [0, 0.12, 0.95],
        [0.46, -0.12, 0.45],
      ] as const
    ).entries())
      m.toy(
        {
          name: 'glowing toadstool',
          on: true,
          dusk: true,
          note: [4, 0, 9][i]!,
          sound: 'chime',
          says: ['Bong.', 'It goes with the one next to it. And the kettle.'],
        },
        () => {
          m.part(
            'vanilla',
            (t) => lathe(t, [p(0.15 * s, 0), p(0.08 * s, 0.3 * s), p(0.1 * s, 0.62 * s)], 10, x, z),
            half,
          );
          m.part(
            ['pool', o.c, 'lime'][i]!,
            (t) =>
              lathe(
                t,
                [
                  p(0.08 * s, 0.6 * s),
                  p(0.36 * s, 0.56 * s),
                  p(0.34 * s, 0.72 * s),
                  p(0.2 * s, 0.9 * s),
                  p(0, 0.96 * s),
                ],
                14,
                x,
                z,
              ),
            { glow: 0.55, gloss: 0.5 },
          );
          if (i < 2) m.lamp([x, 0.5 * s + 0.35, z - 0.35], ['pool', o.c, 'lime'][i]!, 0.9, 2.6);
        },
      );
    m.solid(-0.62, 0.62, -0.25, 0.3, 0.8);
  },
});

/** Jam: a row for every colour, a jar for every wet Thursday until the year after next. */
export const jam = piece({
  id: 'in_shelter_jam',
  name: 'Jam in rows',
  shelf: 'storage',
  zero: 'back',
  params: { w: size('Width', 2.2, 1, 3.4, 0.1) },
  build(o, m) {
    const r = o.w / 2;
    const top = 2.2;
    m.part('umber', (t) => board(t, round(26, r, 0, top / 2 + 0.1, 1.15 / r), -0.1, 0.1), matt);
    m.part(
      'birch',
      (t) => {
        const q = Array.from({ length: 27 }, (_, i) =>
          v(cos((i / 26) * TAU) * r, top / 2 + 0.1 + sin((i / 26) * TAU) * 1.15, -0.2),
        );
        pipe(t, q, 0.075, 6);
        for (const y of [0.42, 0.92, 1.42, 1.9]) {
          const k = bulge((y - top / 2 - 0.1) / 1.15) * r;
          bx(t, 0, y - 0.05, -0.22, k * 2, 0.05, 0.36, 0.01);
        }
      },
      half,
    );
    const cs = ['jam', 'marigold', 'leaf', 'plum'];
    m.toy(
      {
        name: 'jam',
        kind: 'once',
        secs: 2,
        sound: 'glug',
        says: ['Strawberry, apricot, gooseberry, and one we don’t open.', 'Enough for forty wet Thursdays.'],
      },
      () => {
        for (const [j, y] of [0.42, 0.92, 1.42].entries()) {
          const k = bulge((y + 0.15 - top / 2 - 0.1) / 1.15) * r - 0.12;
          const n = Math.floor((k * 2) / 0.3);
          for (let i = 0; i < n; i++) {
            const x = (i + 0.5 - n / 2) * 0.3;
            m.move({ k: 'bob', way: [0, 0.05, 0], every: 0.5, phase: i * 0.12 }, () => {
              m.part(cs[j]!, (t) => drum(t, x, -0.24, y, y + 0.24, 0.115, 9, 0.02), {
                gloss: 1,
                glow: 0.12,
                casts: false,
              });
              m.part(
                j % 2 ? 'poppy' : 'snow',
                (t) => drum(t, x, -0.24, y + 0.24, y + 0.3, 0.125, 9, 0.02),
                matt,
              );
            });
          }
        }
      },
    );
    m.at({ at: [0, 1.9, -0.22] }, () => books(m, -0.4, 0.4, 0, -0.14, 0.26, 3));
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'shelter',
  name: 'Toadstool burrow',
  w: 9.8,
  d: 8.6,
  h: 3.2,
  shape: 'round',
  floor: 'carpet',
  paint: { wall: 'biscuit', wall2: 'honey', floor: 'moss', trim: 'poppy', wood: 'chestnut' },
  says: [
    'Plenty of room! Budge up, Mr Worm.',
    'We practise once a week. Then we stay for the jam.',
    'Nothing gets in here. Except Tuesdays, and the damp.',
    'You’ll want blue. Everybody wants blue.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.7, h: 2.3, top: 'arch', c: 'poppy' },
    { kind: 'window', wall: 5, along: 0, w: 1.0, h: 1.0, up: 1.45, top: 'round', bars: 'cross', c: 'birch' },
  ],
  pieces: [
    ...[3, 4, 5, 6, 7, 8, 9, 10, 11].map((n) => ({
      p: 'in_shelter_rim',
      wall: [n, 0, 2.95] as [number, number, number],
      o: { w: 2.15, i: n },
    })),
    { p: 'in_shelter_stove', at: [0.1, 0, 2.05], o: { h: 3.4 } },
    { p: 'in_bunk', wall: [11, -0.1], o: { skin: 'birch', quilt: 'poppy', quilt2: 'pool' } },
    { p: 'in_bunk', wall: [4, 0], o: { skin: 'birch', quilt: 'sunflower', quilt2: 'flamingo' } },
    { p: 'in_shelter_jam', wall: [6, 0], o: { w: 1.8 } },
    { p: 'in_shelter_worms', wall: [8, 0], o: { n: 2, i: 1 } },
    { p: 'in_shelter_worms', wall: [9, 0], o: { n: 2, i: 3 } },
    { p: 'in_shelter_game', at: [-1.2, 0, -0.9], deg: 12 },
    { p: 'in_shelter_pawn', at: [1.35, 0, -3.0], deg: -10 },
    { p: 'in_shelter_glow', at: [2.9, 0, -2.0], deg: -25 },
    { p: 'in_rug', at: [2.0, 0, -0.2], o: { w: 2, d: 2, a: 'poppy', b: 'cream', kind: 'dots', round: true } },
    { p: 'in_toys_lantern', at: [-1.2, 0, -0.9], o: { drop: 0.5, skin: 'poppy', power: 1.8, s: 1.5 } },
    { p: 'in_doormat', at: [0, 0, -3.75], o: { w: 1.1 } },
    { p: 'in_beanbag', at: [2.1, 0, -0.1], deg: -20, o: { skin: 'marigold' } },
  ],
};
export default room;
