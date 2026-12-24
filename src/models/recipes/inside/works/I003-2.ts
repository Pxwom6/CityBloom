import { steam } from '../../../kit/shelves/insideHome';
import { count, piece, size } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  drum,
  facing,
  lathe,
  p,
  type P2,
  pipe,
  round,
  soft,
  type Tris,
  v,
} from '../../../../inside/shapes';
import { speck } from '../../../../inside/shell';
import {
  appears,
  around,
  bx,
  chip,
  disc,
  egg,
  eyes,
  facing2,
  fish,
  flat,
  lit,
  loop,
  matt,
  rod,
  satin,
  shiny,
  SIDES,
  someone,
} from './_shed';

/** The fish smokery: everything has gone brown but the cat, who has a deckchair and a napkin. */

/** A kipper hung by its tail, opened out flat, `l` long; its zero is where it hangs. */
function kipper(t: Tris, x: number, y: number, z: number, l: number): void {
  const at = (a: number, b: number): P2 => p(x + a * l, y - b * l);
  board(
    t,
    [
      at(0.02, 0.2),
      at(0.16, 0.38),
      at(0.19, 0.6),
      at(0.13, 0.86),
      at(0, 0.98),
      at(-0.13, 0.86),
      at(-0.19, 0.6),
      at(-0.16, 0.38),
      at(-0.02, 0.2),
    ],
    z,
    0.05,
    0.015,
  );
  board(t, [at(0.03, 0.24), at(0.14, 0.0), at(0, 0.07), at(-0.14, 0.0), at(-0.03, 0.24)], z, 0.05, 0.01);
}

/** Rows of them, as in a good shop for ties. One is a tie. */
export const ties = piece({
  id: 'in_i003_2_ties',
  name: 'Kippers, hung like ties',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 4, 1.5, 7, 0.1),
    rows: count('Rows', 2, 1, 3),
    h: size('From how high', 3.1, 1.5, 4, 0.1),
  },
  build(o, m) {
    const n = Math.round(o.w / 0.44);
    for (let j = 0; j < o.rows; j++) {
      const [y, z] = [o.h - j * 0.98, -0.3 - (o.rows - 1 - j) * 0.06];
      m.part('cocoa', (t) => {
        rod(t, v(-o.w / 2 - 0.1, y, z), v(o.w / 2 + 0.1, y, z), 0.035, 7);
        for (const s of SIDES) rod(t, v((s * o.w) / 2, y, z), v((s * o.w) / 2, y + 0.06, 0), 0.028, 5);
      });
      const shades = ['ginger', 'copper', 'marigold', 'crust'];
      for (let k = 0; k < 4; k++)
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, y, z], by: 0.05, every: 2.2 + k * 0.4 }, () => {
          m.part(
            shades[(k + j) % 4]!,
            (t) => {
              for (let i = k; i < n; i += 4)
                if (!(j === 0 && i === n - 3))
                  kipper(t, -o.w / 2 + ((i + 0.5) * o.w) / n, y + 0.03, z - 0.03, 0.86);
            },
            { gloss: 0.9 },
          );
          m.part(
            'gold',
            (t) => {
              for (let i = k; i < n; i += 4)
                if (!(j === 0 && i === n - 3)) {
                  const x = -o.w / 2 + ((i + 0.5) * o.w) / n;
                  for (let q = 0; q < 3; q++)
                    chip(t, x, y - 0.42 - q * 0.12, z - 0.034, 0.17 - q * 0.02, 0.025);
                }
            },
            flat,
          );
        });
      if (j) continue;
      const x = -o.w / 2 + ((n - 2.5) * o.w) / n;
      m.toy(
        {
          name: 'tie',
          kind: 'once',
          secs: 2.4,
          sound: 'squeak',
          says: [
            'That one’s a tie.',
            'We sold it as a kipper once. He came back for another.',
            'Dry-clean only. Do not grill.',
          ],
        },
        () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [x, y, z], by: 0.3, every: 0.6 }, () => {
            m.part(
              'blue',
              (t) => {
                board(
                  t,
                  [
                    p(x - 0.05, y + 0.03),
                    p(x + 0.05, y + 0.03),
                    p(x + 0.13, y - 0.7),
                    p(x, y - 0.86),
                    p(x - 0.13, y - 0.7),
                  ],
                  z - 0.06,
                  0.04,
                  0.01,
                );
                bx(t, x, y - 0.06, z - 0.05, 0.13, 0.12, 0.08, 0.02);
              },
              matt,
            );
            m.part(
              'snow',
              (t) => {
                for (let q = 0; q < 4; q++)
                  facing2(t, [
                    v(x - 0.07 - q * 0.013, y - 0.2 - q * 0.15, z - 0.065),
                    v(x + 0.07 + q * 0.013, y - 0.13 - q * 0.15, z - 0.065),
                    v(x + 0.07 + q * 0.013, y - 0.17 - q * 0.15, z - 0.065),
                    v(x - 0.07 - q * 0.013, y - 0.24 - q * 0.15, z - 0.065),
                  ]);
              },
              flat,
            );
          }),
      );
    }
  },
});

/** The cat's place: a deckchair in the best of the smell. */
export const deckchair = piece({
  id: 'in_i003_2_deckchair',
  name: 'Cat in a deckchair',
  shelf: 'pets',
  zero: 'middle',
  params: { hangs: size('His hangs from', 3.4, 2, 5, 0.1) },
  build(o, m) {
    m.part('larch', (t) => {
      for (const s of SIDES) {
        rod(t, v(s * 0.46, 0.02, -0.72), v(s * 0.46, 1.3, 0.6), 0.04, 6);
        rod(t, v(s * 0.46, 0.02, 0.5), v(s * 0.46, 0.6, -0.45), 0.04, 6);
      }
      rod(t, v(-0.46, 1.28, 0.58), v(0.46, 1.28, 0.58), 0.04, 6);
      rod(t, v(-0.46, 0.58, -0.44), v(0.46, 0.58, -0.44), 0.04, 6);
    });
    for (let i = 0; i < 6; i++)
      m.part(
        i % 2 ? 'snow' : 'lagoon',
        (t) => {
          const [a, b] = [-0.42 + i * 0.14, -0.28 + i * 0.14];
          const way = [p(1.27, 0.57), p(0.75, 0.38), p(0.4, 0.12), p(0.36, -0.12), p(0.57, -0.44)];
          for (let k = 0; k < 4; k++)
            facing2(t, [
              v(a, way[k]![0], way[k]![1]),
              v(b, way[k]![0], way[k]![1]),
              v(b, way[k + 1]![0], way[k + 1]![1]),
              v(a, way[k + 1]![0], way[k + 1]![1]),
            ]);
        },
        matt,
      );
    m.toy(
      {
        name: 'cat',
        kind: 'once',
        secs: 3.4,
        sound: 'meow',
        says: [
          'He’s been waiting for that one since Tuesday.',
          'Slightly to the left. Down a bit. Lovely.',
          'Quality control. He’s very thorough.',
        ],
      },
      () => {
        m.at({ at: [0, 0.42, 0.12], lean: 26, scale: 1.25 }, () => {
          m.part('ginger', (t) => {
            egg(t, 0, 0.16, 0, 0.21, 0.24, 0.19, 12, 7);
            ball(t, 0, 0.5, -0.05, 0.185, 0.92, 13, 8);
            for (const s of SIDES) {
              lathe(t, [p(0, 0.8), p(0.075, 0.62), p(0, 0.6)], 5, s * 0.115, -0.03);
              pipe(t, [v(s * 0.12, 0.05, -0.1), v(s * 0.15, 0.0, -0.36)], [0.075, 0.06], 7);
            }
            pipe(
              t,
              bend([0.12, 0.05, 0.1], [0.5, 0.0, 0.05], [0.42, 0.36, -0.05], 5),
              [0.045, 0.045, 0.04, 0.04, 0.03, 0.02],
              6,
            );
          });
          m.part('snow', (t) => {
            egg(t, 0, 0.45, -0.19, 0.085, 0.06, 0.05, 9, 5);
            // A napkin, tucked in.
            facing2(t, [
              v(0, 0.37, -0.2),
              v(0.14, 0.33, -0.17),
              v(0.02, 0.06, -0.225),
              v(-0.14, 0.33, -0.17),
            ]);
            for (const s of SIDES) egg(t, s * 0.15, 0.02, -0.4, 0.065, 0.07, 0.04, 7, 4);
          });
          m.part(
            'tomato',
            (t) => {
              for (const x of [-0.06, 0, 0.06])
                facing2(t, [
                  v(x - 0.012, 0.345, -0.205),
                  v(x + 0.012, 0.345, -0.205),
                  v(x * 0.4 + 0.012, 0.13, -0.226),
                  v(x * 0.4 - 0.012, 0.13, -0.226),
                ]);
            },
            flat,
          );
          eyes(m, 0, 0.53, -0.2, 0.07, 0.045);
          m.part('icing', (t) => egg(t, 0, 0.475, -0.237, 0.02, 0.014, 0.012, 6, 3));
          // Knife and fork, at the ready.
          for (const s of SIDES) {
            m.part('ginger', (t) =>
              pipe(
                t,
                [v(s * 0.17, 0.27, -0.03), v(s * 0.3, 0.2, -0.16), v(s * 0.29, 0.31, -0.24)],
                [0.06, 0.05, 0.055],
                7,
              ),
            );
            m.part(
              'chrome',
              (t) => {
                rod(t, v(s * 0.29, 0.22, -0.25), v(s * 0.29, 0.56, -0.27), 0.013, 5);
                if (s < 0) bx(t, s * 0.29, 0.44, -0.27, 0.05, 0.2, 0.012, 0.005);
                else
                  for (const q of [-0.03, 0, 0.03])
                    rod(t, v(0.29 + q, 0.5, -0.27), v(0.29 + q, 0.62, -0.275), 0.008, 4);
              },
              shiny,
            );
          }
        });
        // The one he has his eye on, on a string.
        m.move({ k: 'open', way: [0, -0.78, 0], time: 1.1 }, () => {
          m.part('straw', (t) => rod(t, v(0, 2.62, -0.62), v(0, o.hangs + 0.7, -0.62), 0.012, 4));
          m.part('marigold', (t) => kipper(t, 0, 2.65, -0.65, 0.95), { gloss: 1 });
          m.part(
            'gold',
            (t) => {
              for (let q = 0; q < 3; q++) chip(t, 0, 2.13 - q * 0.14, -0.655, 0.2 - q * 0.02, 0.03);
            },
            flat,
          );
        });
      },
    );
  },
});

/** The smoker (of fish), who has been in here a while. */
export const smoker = piece({
  id: 'in_i003_2_smoker',
  name: 'The smoker',
  shelf: 'work',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.toy(
      {
        name: 'smoker',
        kind: 'once',
        secs: 2.6,
        sound: 'swish',
        says: [
          '“Tan? What tan?”',
          '“I was ginger when I started.”',
          'He took his goggles off once. Everyone clapped.',
        ],
      },
      () => {
        const brown = (c: string): string =>
          c === 'ink' || c === 'black' ? c : /^#?[a-z]*(skin|f[0-9a-f])/.test(c) ? 'crust' : 'toast';
        m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.12, every: 1.3 }, () => {
          someone(
            m,
            { face: { skin: 3, hair: 1, cut: 0, hat: 0, shirt: 2, glasses: false }, age: 50, wear: 'apron' },
            { armR: [70, 10], armL: [12, -8] },
            true,
            brown,
          );
          // Where his goggles were: the man himself.
          m.part(
            'peach',
            (t) => {
              for (const s of SIDES) board(t, round(14, 0.1, s * 0.088, 1.46), -0.262, 0.02);
            },
            flat,
          );
          eyes(m, 0, 1.46, -0.27, 0.088, 0.045);
          m.part(
            'ink',
            (t) => {
              for (const s of SIDES) loop(t, s * 0.088, 1.69, -0.24, 0.075, 0.022, 12, 5);
            },
            shiny,
          );
          // A fan, for the smoke: it's a big flat kipper.
          m.at({ at: [-0.3, 0.92, -0.5], tip: 30 }, () =>
            m.part('copper', (t) => kipper(t, 0, 0.75, 0, 0.8), { gloss: 0.8 }),
          );
        });
      },
    );
  },
});

/** The barrel it all comes out of, chimney hat and all. */
export const barrel = piece({
  id: 'in_i003_2_barrel',
  name: 'Smoking barrel',
  shelf: 'work',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1, 0.5, 1.5, 0.05) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part('stone', (t) =>
        around(11, (c, s, i) => egg(t, c * 0.78, 0.08, s * 0.78, 0.2, 0.14 + (i % 3) * 0.02, 0.17, 7, 4)),
      );
      m.part(
        'rust',
        (t) =>
          lathe(
            t,
            [p(0.62, 0.16), p(0.74, 0.7), p(0.7, 1.3), p(0.6, 1.62), p(0.52, 1.62), p(0.52, 1.5), p(0, 1.5)],
            20,
          ),
        satin,
      );
      m.part(
        'ink',
        (t) => {
          for (const [y, r] of [
            [0.36, 0.69],
            [1.2, 0.735],
            [1.58, 0.63],
          ] as const)
            lathe(
              t,
              [p(r, y - 0.05), p(r + 0.03, y - 0.05), p(r + 0.03, y + 0.05), p(r - 0.02, y + 0.05)],
              20,
            );
        },
        satin,
      );
      m.toy(
        {
          name: 'smoking barrel',
          sound: 'fire',
          on: true,
          says: ['Oak chips, apple wood, and a bit of old shed.', 'Hold your washing!'],
        },
        () => {
          // Its door is a mouth, with a fire in it.
          m.part(
            'flame',
            (t) =>
              board(
                t,
                [p(-0.3, 0.52), p(0.3, 0.52), p(0.34, 0.72), p(0.2, 0.92), p(-0.2, 0.92), p(-0.34, 0.72)],
                -0.755,
                0.05,
                0.02,
              ),
            lit,
          );
          m.part(
            'neonyellow',
            (t) =>
              board(
                t,
                [
                  p(-0.2, 0.52),
                  p(0.2, 0.52),
                  p(0.12, 0.66),
                  p(0.05, 0.6),
                  p(0, 0.8),
                  p(-0.07, 0.62),
                  p(-0.13, 0.7),
                ],
                -0.775,
                0.03,
                0.005,
              ),
            lit,
          );
          m.lamp([0, 0.75, -1.2], 'flame', 1.9, 6);
          for (let i = 0; i < 6; i++)
            m.move({ k: 'ride', way: [(speck(i, 3) - 0.5) * 1.3, 2.0, 0.5], every: 5, phase: i / 6 }, () =>
              m.part(
                i % 2 ? 'steel' : 'mist',
                (t) => egg(t, (speck(i, 5) - 0.5) * 0.3, 1.8, 0, 0.26 + speck(i, 7) * 0.12, 0.2, 0.24, 9, 5),
                { clear: true, casts: false, gloss: 0 },
              ),
            );
        },
      );
      m.part(
        'snow',
        (t) => {
          for (const s of SIDES) ball(t, s * 0.24, 1.18, -0.68, 0.1, 1.1, 10, 6);
        },
        shiny,
      );
      m.part(
        'ink',
        (t) => {
          for (const s of SIDES) ball(t, s * 0.225, 1.16, -0.765, 0.05, 1.1, 8, 5);
        },
        shiny,
      );
    });
  },
});

/** A salmon who came for the sauna. */
export const sauna = piece({
  id: 'in_i003_2_sauna',
  name: 'Salmon at the sauna',
  shelf: 'pets',
  zero: 'middle',
  params: {},
  build(_o, m) {
    m.part('larch', (t) => {
      for (const z of [-0.2, 0, 0.2]) bx(t, 0, 0.36, z, 1.5, 0.07, 0.17, 0.02);
      for (const s of SIDES) bx(t, s * 0.6, 0, 0, 0.1, 0.36, 0.5, 0.02);
      drum(t, -1.0, -0.15, 0, 0.36, 0.2, 12, 0.02);
      rod(t, v(-1.0, 0.3, -0.15), v(-0.78, 0.78, -0.3), 0.022, 5);
    });
    m.part('pool', (t) => disc(t, -1.0, 0.365, -0.15, 0.17, 12), shiny);
    m.toy(
      {
        name: 'salmon',
        kind: 'once',
        secs: 3,
        sound: 'steam',
        says: [
          'He thinks it’s a sauna. Nobody’s told him.',
          '“Ooh, that’s doing my gills good.”',
          '“Same time next week?”',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0.05, 0.43, 0], by: 0.05, every: 1.5 }, () => {
          m.at({ at: [0.05, 0.95, 0], tip: 90, deg: 0 }, () =>
            m.at({ deg: 0 }, () => fish(m, 'salmon', 'shell', 1.15, 0.46)),
          );
          m.part(
            'snow',
            (t) => {
              lathe(t, [p(0.21, 0.42), p(0.27, 0.44), p(0.26, 0.78), p(0.2, 0.8)], 14, 0.05, 0);
              // And one round his head.
              egg(t, 0.05, 1.56, 0, 0.17, 0.12, 0.16, 11, 6);
              egg(t, 0.09, 1.7, 0.02, 0.1, 0.07, 0.1, 9, 5);
            },
            matt,
          );
          m.part(
            'lagoon',
            (t) => lathe(t, [p(0.275, 0.48), p(0.28, 0.5), p(0.278, 0.55)], 14, 0.05, 0),
            matt,
          );
        });
        appears(m, [0, 1, 0], () => steam(m, 0.05, 1.5, -0.1, 4, 'snow', 2.6));
      },
    );
    m.place([0.5, 0.43, 0], 'rest', 'sit', 0);
  },
});

/** The colour it was: a clean place on the wall in the shape of whoever sat there. */
export const clean = piece({
  id: 'in_i003_2_clean',
  name: 'Where the clock was',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 0.9, 0.4, 1.6, 0.05) },
  build(o, m) {
    m.part('periwinkle', (t) => chip(t, 0, 0, -0.006, o.w, o.w * 0.8), flat);
    m.toy(
      {
        name: 'picture',
        kind: 'once',
        secs: 2.6,
        sound: 'creak',
        says: ['Oh! It used to be blue in here.', 'Quick, put it back. He’ll want to paint.'],
      },
      () =>
        m.move({ k: 'open', axis: [0, 0, 1], at: [o.w / 2, o.w * 0.8, 0], by: -1.0, time: 0.4 }, () => {
          m.part('cocoa', (t) =>
            soft(t, -o.w / 2 - 0.02, o.w / 2 + 0.02, -0.02, o.w * 0.8 + 0.02, -0.06, -0.012, 0.015),
          );
          m.part('crust', (t) => chip(t, 0, 0.06, -0.064, o.w - 0.14, o.w * 0.8 - 0.12), flat);
          m.part(
            'toast',
            (t) => {
              patch2(t, round(12, 0.13, 0.05, o.w * 0.5), -0.068);
              chip(t, 0, 0.07, -0.067, o.w - 0.16, 0.13);
            },
            flat,
          );
        }),
    );
  },
});
/** And a clean cat on the wall, where somebody always sits. */
export const ghost = piece({
  id: 'in_i003_2_ghost',
  name: 'Clean cat on the wall',
  shelf: 'walls',
  zero: 'wall',
  params: { s: size('How big', 1, 0.5, 2, 0.05) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part(
        'periwinkle',
        (t) => {
          patch2(t, round(18, 0.36, 0, 0.36, 1.05), -0.008);
          patch2(t, round(16, 0.25, 0, 0.88, 0.9), -0.009);
          for (const s of SIDES)
            patch2(t, [p(s * 0.23, 0.95), p(s * 0.22, 1.24), p(s * 0.04, 1.09)], -0.0085);
          patch2(
            t,
            [p(0.3, 0.1), p(0.62, 0.05), p(0.7, 0.3), p(0.62, 0.32), p(0.55, 0.16), p(0.3, 0.24)],
            -0.0085,
          );
        },
        flat,
      );
    });
  },
});
/** A flat shape standing up, facing you. */
function patch2(t: Tris, q: readonly P2[], z: number): void {
  facing(
    t,
    q.map(([x, y]) => v(x, y, z)),
    [0, 0, -1],
  );
}

const room: RoomRecipe = {
  v: 1,
  id: 'I003-2',
  name: 'Fish smokery',
  w: 9.8,
  d: 6.2,
  h: 3.7,
  floor: 'boards',
  paper: 'planks',
  dim: 0.3,
  paint: {
    floor: 'chestnut',
    floor2: 'umber',
    wall: 'sienna',
    wall2: 'russet',
    trim: 'cocoa',
    wood: 'walnut',
    one: 'periwinkle',
    two: 'tomato',
    three: 'marigold',
  },
  says: [
    'You stop noticing after a year. People don’t.',
    'My cat follows me home. So do the others.',
    'It was blue in here once.',
    'Best before: yes.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -1.8, w: 2.2, h: 2.6, style: 'barn', c: 'tomato' },
    { kind: 'window', wall: 'front', along: 2.6, w: 1.6, h: 1.3, up: 1.1 },
    { kind: 'window', wall: 'left', along: -1.7, w: 1.3, h: 1.3, up: 1.4 },
    { kind: 'window', wall: 'right', along: 0.4, w: 1.4, h: 1.3, up: 1.2 },
  ],
  pieces: [
    { p: 'in_i003_2_ties', wall: ['back', -0.65], o: { w: 4.6, rows: 2, h: 3.3 } },
    { p: 'in_i003_2_ties', wall: ['left', 0.75], o: { w: 2.6, rows: 1, h: 3.1 } },
    { p: 'in_i003_2_ghost', wall: ['back', 3.65, 0.7], o: { s: 1.15 } },
    { p: 'in_i003_2_clean', wall: ['back', 2.35, 1.75], o: { w: 1.0 } },
    { p: 'in_i003_2_barrel', at: [3.0, 0, 1.55], o: { s: 1.15 } },
    { p: 'in_i003_2_deckchair', at: [-1.35, 0, 0.35], deg: 22 },
    { p: 'in_i003_2_smoker', at: [0.95, 0, 0.35], deg: 12 },
    { p: 'in_i003_2_sauna', at: [3.2, 0, -1.05], deg: 34 },
    { p: 'in_pallet', at: [-3.7, 0, 2.2], deg: -14, o: { n: 5, of: 'fish', skin: 'larch' } },
    { p: 'in_vat', at: [-3.9, 0, -1.9], o: { r: 0.55, h: 0.7, skin: 'lagoon', of: 'ice' } },
    { p: 'in_pegs', wall: ['right', 1.2, 1.3], o: { n: 3, of: 'aprons', boots: true } },
    { p: 'in_pendant', at: [-1.9, 0, -0.7], o: { skin: 'marigold', drop: 0.95, kind: 'ball' } },
    { p: 'in_pendant', at: [-3.9, 0, -0.5], o: { skin: 'marigold', drop: 1.35, kind: 'ball', power: 0.8 } },
    { p: 'in_doormat', at: [-1.8, 0, -2.7], o: { w: 1.6 } },
  ],
};
export default room;
