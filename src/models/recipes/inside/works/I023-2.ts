import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  drum,
  heart,
  lathe,
  p,
  type P2,
  pipe,
  sin,
  star,
  v,
} from '../../../../inside/shapes';
import { speck } from '../../../../inside/shell';
import {
  appears,
  bx,
  egg,
  eyes,
  flat,
  glass,
  lit,
  loop,
  mat,
  matt,
  rod,
  satin,
  shiny,
  SIDES,
  smile,
  someone,
  warp,
} from './_shed';

/** The potion lab: tap a bottle, it pours itself in, and out comes something. Not always what it says. */

/** A frog, sitting; as big as `s`. */
function frog(m: RoomMaker, s: number, c = 'green', belly = 'lime'): void {
  m.at({ scale: s }, () => {
    m.part(
      c,
      (t) => {
        egg(t, 0, 0.3, 0.06, 0.36, 0.28, 0.36, 14, 8);
        egg(t, 0, 0.52, -0.12, 0.33, 0.2, 0.27, 14, 7);
        for (const q of SIDES) {
          egg(t, q * 0.34, 0.2, 0.16, 0.14, 0.2, 0.24, 9, 6);
          egg(t, q * 0.36, 0.045, -0.12, 0.13, 0.045, 0.16, 9, 4);
          pipe(t, [v(q * 0.2, 0.34, -0.2), v(q * 0.24, 0.06, -0.34)], [0.07, 0.05], 6);
          egg(t, q * 0.26, 0.035, -0.4, 0.09, 0.035, 0.1, 8, 4);
          ball(t, q * 0.17, 0.71, -0.14, 0.12, 1, 10, 6);
        }
      },
      { gloss: 0.8 },
    );
    m.part(belly, (t) => egg(t, 0, 0.3, -0.16, 0.25, 0.23, 0.2, 12, 6), matt);
    eyes(m, 0, 0.73, -0.2, 0.17, 0.085);
    smile(m, 0, 0.5, -0.375, 0.36, 0.017);
  });
}

const COLOURS = ['flamingo', 'lagoon', 'sunflower', 'plum'] as const;

/** The great flask in the middle, and four bottles which go into it. */
export const mix = piece({
  id: 'in_i023_2_mix',
  name: 'Great flask, and four bottles',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    // The bench: a round table, thick, with a ring burnt into it.
    m.part(
      'walnut',
      (t) => {
        drum(t, 0, 0, 0.72, 0.84, 1.35, 30, 0.03);
        lathe(t, [p(0, 0), p(0.6, 0), p(0.5, 0.1), p(0.26, 0.3), p(0.3, 0.72), p(0, 0.72)], 14);
      },
      satin,
    );
    m.part(
      'gold',
      (t) => {
        for (let i = 0; i < 3; i++)
          rod(
            t,
            v(cos(i * 2.09) * 0.45, 0.84, sin(i * 2.09) * 0.45),
            v(cos(i * 2.09) * 0.32, 1.12, sin(i * 2.09) * 0.32),
            0.03,
            6,
          );
        loop(t, 0, 0, 0, 0.001, 0.001, 3, 3);
        lathe(t, [p(0.31, 1.1), p(0.36, 1.1), p(0.36, 1.15), p(0.31, 1.15)], 20);
      },
      shiny,
    );
    m.move({ k: 'flicker', at: [0, 0.86, 0], by: 0.16, rate: 5 }, () =>
      m.part(
        'neonblue',
        (t) => {
          for (const [x, z, h] of [
            [0, 0, 0.26],
            [0.1, 0.05, 0.18],
            [-0.09, 0.07, 0.16],
            [0.02, -0.1, 0.17],
          ] as const)
            lathe(t, [p(0, 0.85), p(0.06, 0.92), p(0, 0.85 + h)], 7, x, z);
        },
        lit,
      ),
    );
    m.lamp([0, 1.3, -0.5], 'flamingo', 1.2, 4.6);
    // The flask: glass outside, and what's in it.
    const pot: P2[] = [
      p(0, 1.14),
      p(0.3, 1.16),
      p(0.56, 1.36),
      p(0.62, 1.62),
      p(0.5, 1.9),
      p(0.24, 2.1),
      p(0.2, 2.4),
      p(0.27, 2.46),
    ];
    m.part('ice', (t) => lathe(t, pot, 24), glass);
    m.part(
      'mauve',
      (t) => lathe(t, [p(0, 1.17), p(0.28, 1.19), p(0.53, 1.38), p(0.58, 1.62), p(0, 1.62)], 22),
      { gloss: 1, glow: 0.45 },
    );
    for (let i = 0; i < 6; i++)
      m.move({ k: 'ride', way: [0, 0.42, 0], every: 1.6 + (i % 3) * 0.4, phase: i / 6 }, () =>
        m.part(
          'snow',
          (t) =>
            ball(t, cos(i * 2.4) * 0.36, 1.26, sin(i * 2.4) * 0.36 - 0.1, 0.035 + (i % 3) * 0.012, 1, 6, 4),
          { gloss: 1, glow: 0.3, casts: false },
        ),
      );
    // Four bottles. Each lifts, tips and pours; and something comes of it.
    const names = ['pink bottle', 'blue bottle', 'yellow bottle', 'purple bottle'];
    const sounds = ['bubbles', 'steam', 'boing', 'pop'] as const;
    const says = [
      ['Pink! It’s gone pink. It was a bit pink before.', 'Smells of birthdays.'],
      ['PUFF. That’s the lift button to nowhere.', 'Puff! Has anyone seen my eyebrows?'],
      [
        'Ribbit. That’s… not what it says on the bottle.',
        'Every time! It’s meant to be SHAMPOO.',
        'He’s called Gerald. He’s all right about it.',
      ],
      ['Ribbit. (ribbit.) (r.)', 'A smaller frog! We’ve done it! What have we done?'],
    ];
    for (let i = 0; i < 4; i++) {
      const s = i < 2 ? 1 : -1;
      const far = i % 2 === 0;
      const [x, z] = [s * (far ? 0.98 : 0.86), far ? 0.05 : -0.62];
      const c = COLOURS[i]!;
      m.toy({ name: names[i]!, kind: 'once', secs: 3.6, sound: sounds[i]!, says: says[i]! }, () => {
        m.move({ k: 'open', way: [-s * 0.34, 1.75, far ? 0 : 0.55], time: 0.45 }, () =>
          m.move({ k: 'open', axis: [0, 0, 1], at: [x, 1.1, z], by: s * 1.95, time: 0.6 }, () => {
            m.part(
              c,
              (t) => {
                if (i === 0)
                  lathe(t, [p(0, 0.85), p(0.2, 0.86), p(0.22, 1.0), p(0.08, 1.2), p(0, 1.2)], 16, x, z);
                else if (i === 1) lathe(t, [p(0, 0.85), p(0.14, 0.86), p(0.14, 1.18), p(0, 1.2)], 16, x, z);
                else if (i === 2) ball(t, x, 1.02, z, 0.18, 0.92, 14, 8);
                else lathe(t, [p(0, 0.85), p(0.1, 0.86), p(0.2, 1.05), p(0.12, 1.2), p(0, 1.21)], 6, x, z);
              },
              { gloss: 1, glow: 0.35, crease: i === 3 ? 5 : undefined },
            );
            m.part('ice', (t) => drum(t, x, z, 1.17, 1.36, 0.055, 10, 0.01), glass);
            m.part('crust', (t) => drum(t, x, z, 1.33, 1.42, 0.05, 9, 0.01));
          }),
        );
        appears(m, [0, 2.4, 0], () => {
          if (i === 0) {
            m.part(
              'neonpink',
              (t) => lathe(t, [p(0, 1.165), p(0.29, 1.185), p(0.545, 1.37), p(0.6, 1.63), p(0, 1.64)], 22),
              { glow: 0.9, casts: false },
            );
            for (let k = 0; k < 7; k++)
              m.move(
                { k: 'ride', way: [cos(k * 0.9) * 0.5, 1.1, sin(k * 0.9) * 0.4], every: 1.6, phase: k / 7 },
                () =>
                  m.part(
                    'neonpink',
                    (t) => board(t, heart(0.16, cos(k * 0.9) * 0.1, 2.5), sin(k * 0.9) * 0.1, 0.05, 0.01),
                    lit,
                  ),
              );
          } else if (i === 1) {
            m.move({ k: 'bob', way: [0, 0.14, 0], every: 0.8 }, () =>
              m.part(
                'pool',
                (t) => {
                  for (const [a, y, b, r] of [
                    [0, 2.85, 0, 0.42],
                    [0.38, 2.75, 0.05, 0.28],
                    [-0.38, 2.78, 0.0, 0.3],
                    [0.15, 3.12, 0.05, 0.3],
                    [-0.2, 3.1, -0.05, 0.27],
                    [0, 2.55, 0, 0.18],
                  ] as const)
                    ball(t, a, y, b, r, 0.9, 11, 7);
                },
                matt,
              ),
            );
            m.at({ at: [0, 2.9, -0.36] }, () => {
              eyes(m, 0, 0.05, 0, 0.12, 0.06);
              m.part('ink', (t) => ball(t, 0, -0.1, -0.02, 0.045, 1.2, 8, 5));
            });
          } else if (i === 2) {
            m.at({ at: [0, 2.42, 0], deg: 10 }, () => frog(m, 0.95));
          } else {
            // (She sits on Gerald, if Gerald's there; and on the rim if he isn't.)
            m.move({ k: 'bob', way: [0, 0.22, 0], every: 0.7 }, () =>
              m.at({ at: [-0.72, 0.84, -0.72], deg: -20 }, () => frog(m, 0.42, 'aqua', 'butter')),
            );
            m.move({ k: 'bob', way: [0, 0.2, 0], every: 0.45 }, () =>
              m.at({ at: [-0.28, 0.84, -1.02], deg: -10 }, () => frog(m, 0.22, 'marigold', 'butter')),
            );
          }
        });
      });
    }
    m.part(
      'paper',
      (t) => {
        for (const [x, z] of [
          [-0.1, -1.05],
          [0.35, -0.95],
        ] as const)
          mat(t, x - 0.13, x + 0.13, z - 0.17, z + 0.17, 0.845);
      },
      flat,
    );
    m.solidRound(0, 0, 1.3, 0.9);
    m.place([0.35, 0, -1.75], 'work', 'work', 180);
  },
});

/** The assistant: all there, down to the knees. */
export const assistant = piece({
  id: 'in_i023_2_assistant',
  name: 'Assistant, mostly',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.toy(
      {
        name: 'assistant',
        kind: 'once',
        secs: 2.8,
        sound: 'cheer',
        says: [
          '“I’ve lost my legs!” She’s never been happier.',
          '“Look! No socks! …I think I’m wearing socks.”',
          '“It’s saved me a fortune in trousers.”',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.16, 0], every: 0.7 }, () => {
          someone(
            m,
            { face: { skin: 2, hair: 5, cut: 3, hat: 0, shirt: 0, glasses: true }, age: 30, wear: 'coat' },
            { armL: [20, 118], armR: [20, -118] },
          );
        });
        // What's left of the rest: an outline you could walk through.
        m.part(
          'ice',
          (t) => {
            for (const s of SIDES) {
              pipe(t, [v(s * 0.1, 0.46, 0), v(s * 0.11, 0.09, 0)], [0.085, 0.075], 9);
              egg(t, s * 0.11, 0.06, -0.06, 0.09, 0.06, 0.14, 9, 5);
            }
          },
          glass,
        );
        for (let i = 0; i < 5; i++)
          m.move({ k: 'ride', way: [0, 0.5, 0], every: 1.7, phase: i / 5 }, () =>
            m.part(
              'neonblue',
              (t) => board(t, star(4, 0.05, 0.016, cos(i * 2.4) * 0.26, 0.05), sin(i * 2.4) * 0.2, 0.015),
              lit,
            ),
          );
      },
    );
    // Her shoes. Somewhere over there.
    m.part(
      'tomato',
      (t) => {
        egg(t, 0.62, 0.07, 0.15, 0.09, 0.07, 0.15, 9, 5);
        egg(t, 0.86, 0.08, 0.02, 0.07, 0.09, 0.15, 9, 5);
      },
      shiny,
    );
    m.solidRound(0, 0, 0.35, 1.2);
  },
});

/** A chair on the ceiling: nobody's got it down, or its cat. */
export const chair = piece({
  id: 'in_i023_2_chair',
  name: 'Chair on the ceiling',
  shelf: 'seats',
  zero: 'ceiling',
  params: { c: skin('sunflower', 'Chair') },
  build(o, m) {
    m.toy(
      {
        name: 'chair on the ceiling',
        kind: 'once',
        secs: 3,
        sound: 'meow',
        says: [
          'It drank the lemonade. The CHAIR drank the lemonade.',
          '“Mrrow.” (Upside down, that’s “worrrM”.)',
          'He says it’s us who are upside down.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.35, every: 1.6 }, () => {
          m.part(
            o.c,
            (t) => {
              for (const s of SIDES)
                for (const q of SIDES)
                  rod(t, v(s * 0.24, 0, q * 0.22), v(s * 0.21, -0.45, q * 0.2), 0.032, 6);
              bx(t, 0, -0.53, 0, 0.56, 0.09, 0.52, 0.03);
              for (const s of SIDES) rod(t, v(s * 0.23, -0.5, 0.23), v(s * 0.23, -1.12, 0.3), 0.032, 6);
              bx(t, 0, -1.14, 0.3, 0.54, 0.2, 0.06, 0.03);
              bx(t, 0, -0.86, 0.27, 0.46, 0.1, 0.05, 0.02);
            },
            satin,
          );
          // The cat, asleep on it; that is, under it.
          m.part(
            'ink+',
            (t) => {
              egg(t, 0, -0.68, 0, 0.25, 0.15, 0.22, 13, 7);
              ball(t, 0.1, -0.78, -0.17, 0.13, 0.92, 11, 7);
              for (const s of SIDES)
                lathe(
                  t,
                  [p(0, 0)]
                    .concat([p(0.05, 0), p(0, 0.09)])
                    .map(([a, b]) => p(a, b - 0.98))
                    .reverse(),
                  5,
                  0.1 + s * 0.075,
                  -0.17,
                );
              pipe(
                t,
                bend([-0.2, -0.65, 0.05], [-0.42, -0.72, 0.05], [-0.36, -1.02, 0.0], 5),
                [0.045, 0.04, 0.035, 0.03, 0.02],
                6,
              );
            },
            { gloss: 0.2 },
          );
          eyes(m, 0.1, -0.76, -0.285, 0.05, 0.03);
        }),
    );
  },
});

/** Shelves of bottles, which glow after hours. */
export const bottles = piece({
  id: 'in_i023_2_bottles',
  name: 'Shelves of potions',
  shelf: 'storage',
  zero: 'back',
  params: {
    w: size('Width', 2.6, 1, 6, 0.1),
    rows: count('Shelves', 3, 1, 5),
    seed: count('What’s in', 3, 1, 9),
  },
  build(o, m) {
    const w = o.w;
    const n = Math.floor((w - 0.2) / 0.3);
    m.part(
      'walnut',
      (t) => {
        for (const s of SIDES) bx(t, s * (w / 2 - 0.03), 0, -0.2, 0.07, 0.3 + o.rows * 0.58, 0.4, 0.015);
        for (let j = 0; j <= o.rows; j++) bx(t, 0, 0.22 + j * 0.58, -0.2, w, 0.06, 0.4, 0.015);
        bx(t, 0, 0, -0.2, w - 0.05, 0.22, 0.36, 0.01);
      },
      satin,
    );
    const cs = ['neonpink', 'neonblue', 'neongreen', 'neonyellow', 'flamingo', 'plum', 'marigold', 'aqua'];
    const what = (i: number, j: number): number => Math.floor(speck(i * 7 + j * 13, o.seed) * 8);
    m.toy(
      {
        name: 'shelves of potions',
        dusk: true,
        sound: 'chime',
        note: 9,
        says: [
          'They glow in the dark. So do I, since Monday.',
          'This one says DRINK ME. That one says DON’T.',
          'Third from the left: “Thursday”.',
        ],
      },
      () => {
        cs.forEach((c, k) =>
          m.part(
            c,
            (t) => {
              for (let j = 0; j < o.rows; j++)
                for (let i = 0; i < n; i++) {
                  if (what(i, j) !== k) continue;
                  const [x, y] = [w / 2 - 0.27 - i * ((w - 0.54) / Math.max(1, n - 1)), 0.28 + j * 0.58];
                  const kind = (i + j * 2) % 3;
                  if (kind === 0) ball(t, x, y + 0.12, -0.2, 0.115, 1, 9, 6);
                  else if (kind === 1)
                    lathe(t, [p(0, y), p(0.12, y), p(0.04, y + 0.24), p(0, y + 0.24)], 9, x, -0.2);
                  else drum(t, x, -0.2, y, y + 0.26, 0.085, 9, 0.02);
                }
            },
            { gloss: 1, glow: 0.7 },
          ),
        );
        m.lamp([0, 0.3 + o.rows * 0.36, -0.9], 'aqua', 0.8, 3.2);
      },
    );
    m.part('crust', (t) => {
      for (let j = 0; j < o.rows; j++)
        for (let i = 0; i < n; i++)
          drum(
            t,
            w / 2 - 0.27 - i * ((w - 0.54) / Math.max(1, n - 1)),
            -0.2,
            0.28 + j * 0.58 + 0.23,
            0.28 + j * 0.58 + 0.34,
            0.035,
            6,
            0.005,
          );
    });
  },
});

/** A plant that's had some. */
export const plant = piece({
  id: 'in_i023_2_plant',
  name: 'Plant that had some',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { h: size('How tall', 2.1, 1, 3.5, 0.1) },
  build(o, m) {
    const h = o.h;
    m.part(
      'lagoon',
      (t) =>
        lathe(
          t,
          [p(0, 0), p(0.3, 0), p(0.4, 0.42), p(0.45, 0.42), p(0.45, 0.52), p(0.36, 0.52), p(0, 0.48)],
          16,
        ),
      satin,
    );
    m.toy(
      {
        name: 'plant',
        kind: 'once',
        secs: 2.8,
        sound: 'match',
        says: [
          'CHOMP. That was a biscuit. Good boy.',
          'It only had a drop. It ate the dropper.',
          'He’s vegetarian. Which is awkward, for a plant.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.45, 0], by: 0.1, every: 0.9 }, () => {
          m.part(
            'leaf',
            (t) => {
              pipe(t, bend([0, 0.4, 0], [0.45, h * 0.6, 0.15], [0, h - 0.25, 0], 7), 0.065, 7);
              for (const [y, s] of [
                [0.75, 1],
                [1.05, -1],
                [1.3, 1],
              ] as const)
                egg(t, s * 0.34 + 0.12, y, 0.05, 0.24, 0.05, 0.12, 10, 4);
            },
            satin,
          );
          m.at({ at: [0, h - 0.05, -0.1], lean: 14 }, () => {
            const half = (up: number): void => {
              m.part(
                'rose',
                (t) =>
                  warp(
                    t,
                    (q) => egg(q, 0, 0, 0, 0.4, 0.34, 0.42, 16, 9),
                    (x, y, z) => v(x, up > 0 ? Math.max(0.0, y) : Math.min(0, y) * 0.8, z),
                  ),
                { gloss: 0.8 },
              );
              m.part('butter', (t) => {
                for (const [x, y, z] of [
                  [0.18, 0.2, -0.26],
                  [-0.2, 0.17, -0.26],
                  [0.0, 0.29, -0.16],
                  [0.3, 0.14, 0],
                  [-0.31, 0.12, 0.04],
                ] as const)
                  if (up > 0) ball(t, x, y + 0.025, z, 0.05, 0.6, 7, 4);
              });
              m.part('snow', (t) => {
                for (let i = 0; i < 6; i++) {
                  const a = 0.45 + i * 0.45;
                  const [x, z] = [cos(a) * 0.36, -sin(a) * 0.38];
                  pipe(t, [v(x, 0, z), v(x, -up * 0.1, z)], [0.04, 0.004], 5);
                }
              });
            };
            m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0, 0.35], by: 0.34, every: 0.55 }, () => half(1));
            m.at({ lean: 14 }, () => half(-1));
          });
        }),
    );
    m.solidRound(0, 0, 0.42, 1.5);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I023-2',
  name: 'Potion lab',
  w: 10,
  d: 6.4,
  h: 3.7,
  shape: 'cut',
  floor: 'boards',
  paper: 'dado',
  dim: 0.35,
  paint: {
    floor: 'honey',
    floor2: 'larch',
    wall: 'mauve',
    wall2: 'plum',
    trim: 'snow',
    wood: 'walnut',
    one: 'plum',
    two: 'lagoon',
    three: 'sunflower',
  },
  says: [
    'Don’t drink that. Or that. That’s tea. …Was tea.',
    'Has anyone seen Gerald? He was taller.',
    'One drop. ONE drop. Oh dear.',
    'The recipe just says “be careful”.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0.8, w: 1.7, h: 2.5, glass: true, c: 'plum' },
    { kind: 'window', wall: 5, along: 0, w: 1.7, h: 1.6, up: 1.1, top: 'round' },
  ],
  pieces: [
    { p: 'in_i023_2_mix', at: [0.35, 0, 0.35] },
    { p: 'in_i023_2_bottles', wall: ['back', 1.75], o: { w: 2.3, rows: 3, seed: 3 } },
    { p: 'in_i023_2_bottles', wall: ['back', -1.5], o: { w: 2.5, rows: 3, seed: 6 } },
    { p: 'in_i023_2_assistant', at: [-2.6, 0, 0.35], deg: -18 },
    { p: 'in_i023_2_plant', at: [3.75, 0, 0.75], deg: 32, o: { h: 2.2 } },
    { p: 'in_i023_2_chair', at: [-1.45, 0, 2.25], deg: -20, o: { c: 'sunflower' } },
    { p: 'in_armchair', at: [3.4, 0, -1.25], deg: 40, o: { skin: 'lagoon' } },
    {
      p: 'in_rug',
      at: [-2.5, 0, 0.1],
      o: { w: 2.2, d: 1.9, round: true, kind: 'stars', a: 'plum', b: 'sunflower' },
    },
    { p: 'in_pendant', at: [2.7, 0, -0.6], o: { skin: 'sunflower', drop: 0.9, kind: 'paper' } },
    { p: 'in_pendant', at: [-3.6, 0, 0.2], o: { skin: 'sunflower', drop: 0.9, kind: 'paper' } },
    { p: 'in_doormat', at: [0.8, 0, -2.8], o: { w: 1.4 } },
  ],
};
export default room;
