import { count, piece, size } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  drum,
  facing,
  lathe,
  p,
  type P2,
  pipe,
  sin,
  v,
} from '../../../../inside/shapes';
import { speck } from '../../../../inside/shell';
import {
  around,
  bx,
  egg,
  eyes,
  facing2,
  glass,
  loop,
  matt,
  rod,
  satin,
  shiny,
  SIDES,
  slab,
  smile,
  splat,
  TAU,
} from './_shed';

/** The honey farm: walls of cells, some of them let, and a queue for the Queen. */

/** A bee, `s` big, looking at the street, hovering or standing: the head is at about 0.72. `wasp`: one who isn't. */
function bumble(m: RoomMaker, s: number, head?: () => void, wasp = false): void {
  m.at({ scale: s }, () => {
    m.part(
      wasp ? 'lemon' : 'sunflower',
      (t) => {
        egg(t, 0, 0.36, 0.06, wasp ? 0.15 : 0.23, 0.27, wasp ? 0.15 : 0.22, 12, 7);
        ball(t, 0, 0.72, -0.02, 0.2, 0.95, 12, 7);
      },
      { gloss: 0.3 },
    );
    m.part(
      'ink',
      (t) => {
        for (const y of [0.24, 0.36, 0.48]) {
          const k = 1 - ((y - 0.36) / 0.27) * ((y - 0.36) / 0.27);
          const r = (wasp ? 0.153 : 0.232) * Math.sqrt(k);
          lathe(
            t,
            [p(r - 0.01, y - 0.035), p(r + 0.008, y - 0.03), p(r + 0.008, y + 0.03), p(r - 0.01, y + 0.035)],
            14,
            0,
            0.055,
          );
        }
        for (const q of SIDES) {
          pipe(t, bend([q * 0.06, 0.88, 0], [q * 0.09, 1.04, -0.02], [q * 0.18, 1.06, -0.08], 4), 0.013, 4);
          ball(t, q * 0.19, 1.06, -0.09, 0.03, 1, 6, 4);
          pipe(t, [v(q * 0.08, 0.14, 0.04), v(q * 0.09, 0.02, 0.0)], 0.028, 5);
          pipe(t, [v(q * 0.18, 0.46, 0), v(q * 0.26, 0.38, -0.12), v(q * 0.12, 0.42, -0.24)], 0.024, 5);
        }
        if (wasp) pipe(t, [v(0, 0.14, 0.12), v(0, 0.06, 0.24)], [0.05, 0.004], 5);
      },
      satin,
    );
    m.part(
      'ice',
      (t) => {
        for (const q of SIDES) egg(t, q * 0.26, 0.62, 0.2, 0.2, 0.13, 0.02, 10, 4);
      },
      glass,
    );
    eyes(m, 0, 0.76, -0.2, 0.08, 0.045, wasp ? 'lemon' : undefined);
    if (!wasp) smile(m, 0, 0.65, -0.205, 0.11, 0.011);
    head?.();
  });
}

const hex = (r: number, x = 0, y = 0): P2[] =>
  Array.from({ length: 6 }, (_, i) =>
    p(x + cos((i / 6) * TAU + TAU / 12) * r, y + sin((i / 6) * TAU + TAU / 12) * r),
  );

/** A wall of cells: honey in most of them, tenants in the rest. */
export const comb = piece({
  id: 'in_i013_comb',
  name: 'Wall of cells',
  shelf: 'walls',
  zero: 'wall',
  params: {
    n: count('Across', 3, 1, 9),
    rows: count('Up', 5, 1, 8),
    r: size('Cell', 0.42, 0.2, 0.8, 0.02),
    let: count('Tenants', 1, 0, 3),
    seed: count('Whose', 1, 1, 9),
  },
  build(o, m) {
    const [r, dx, dy] = [o.r, o.r * 1.74, o.r * 1.5];
    const cells: [number, number, number][] = [];
    for (let j = 0; j < o.rows; j++)
      for (let i = 0; i < o.n - (j % 2); i++)
        cells.push([(i - (o.n - 1 - (j % 2)) / 2) * dx, r * 1.05 + j * dy, j * 9 + i]);
    m.part(
      'honey',
      (t) => {
        for (const [x, y] of cells) {
          const [a, b] = [hex(r * 1.0, x, y), hex(r * 0.84, x, y)];
          for (let k = 0; k < 6; k++) {
            const l = (k + 1) % 6;
            facing(
              t,
              [
                v(a[k]![0], a[k]![1], -0.14),
                v(a[l]![0], a[l]![1], -0.14),
                v(b[l]![0], b[l]![1], -0.16),
                v(b[k]![0], b[k]![1], -0.16),
              ],
              [0, 0, -1],
            );
            facing(
              t,
              [
                v(b[k]![0], b[k]![1], -0.16),
                v(b[l]![0], b[l]![1], -0.16),
                v(b[l]![0], b[l]![1], -0.03),
                v(b[k]![0], b[k]![1], -0.03),
              ],
              [x - (b[k]![0] + b[l]![0]) / 2, y - (b[k]![1] + b[l]![1]) / 2, 0],
            );
          }
        }
      },
      { gloss: 0.6, crease: 20 },
    );
    // Who lives where.
    const home = Array.from({ length: o.let }, (_, k) =>
      cells.findIndex(
        (_c, i) => i >= Math.floor(((k + 0.55) * cells.length) / Math.max(1, o.let)) - (o.seed % 2),
      ),
    );
    const amber = ['marigold', 'sunflower', 'honey', 'crust'];
    for (let c = 0; c < 4; c++)
      m.part(
        amber[c]!,
        (t) => {
          cells.forEach(([x, y, k], i) => {
            if (home.includes(i) || Math.floor(speck(k, o.seed) * 4) !== c) return;
            facing(
              t,
              hex(r * 0.85, x, y).map(([a, b]) => v(a, b, -0.05)),
              [0, 0, -1],
            );
          });
        },
        { gloss: 1, crease: 20 },
      );
    m.part(
      'marigold',
      (t) => {
        cells.forEach(([x, y, k], i) => {
          if (home.includes(i) || speck(k, o.seed + 2) > 0.22) return;
          pipe(
            t,
            [
              v(x + r * 0.2, y - r * 0.7, -0.15),
              v(x + r * 0.2, y - r * 1.1, -0.19),
              v(x + r * 0.2, y - r * 1.35, -0.18),
            ],
            [0.05, 0.035, 0.055],
            7,
          );
        });
      },
      { gloss: 1 },
    );
    const says = [
      ['“Chapter nine: The Flower Did It.”', '“Lights out at ten. TEN, Barry.”'],
      ['She’s having a bath. In honey. It takes hours.', '“Room service?”'],
      ['Gone to Provence. Back Tuesday.', '“Two bed, south facing, very sticky.”'],
    ];
    home.forEach((i, k) => {
      const c = cells[i];
      if (!c) return;
      const [x, y] = c;
      m.toy({ name: 'tenant', dusk: true, sound: 'click', says: says[(k + o.seed) % 3]! }, () => {
        m.part(
          'bulb',
          (t) =>
            facing(
              t,
              hex(r * 0.85, x, y).map(([a, b]) => v(a, b, -0.05)),
              [0, 0, -1],
            ),
          { glow: 0.85, casts: false, crease: 0 },
        );
        m.lamp([x, y, -0.7], 'bulb', 0.55, 2.6);
      });
      // A bee in bed, with a book.
      m.move({ k: 'bob', way: [0, 0.015, 0], every: 1.8 }, () => {
        m.part(
          'tomato',
          (t) => bx(t, x - r * 0.12, y - r * 0.58, -0.15, r * 1.0, r * 0.42, 0.14, 0.03),
          matt,
        );
        m.part(
          'snow',
          (t) => {
            bx(t, x + r * 0.45, y - r * 0.5, -0.12, r * 0.34, r * 0.62, 0.1, 0.03);
            for (const s of SIDES)
              facing2(t, [
                v(x - r * 0.05, y - r * 0.02, -0.26),
                v(x - r * 0.05 + s * r * 0.24, y + r * 0.02, -0.23),
                v(x - r * 0.05 + s * r * 0.24, y + r * 0.34, -0.21),
                v(x - r * 0.05, y + r * 0.3, -0.24),
              ]);
          },
          matt,
        );
        m.part('sunflower', (t) => ball(t, x + r * 0.36, y + r * 0.2, -0.17, r * 0.25, 0.95, 10, 6));
        m.part(
          'ink',
          (t) => {
            for (const s of SIDES) {
              loop(t, x + r * 0.32 + s * r * 0.09, y + r * 0.24, -0.27, r * 0.075, 0.008, 10, 3);
              rod(
                t,
                v(x + r * 0.36 + s * r * 0.08, y + r * 0.4, -0.17),
                v(x + r * 0.36 + s * r * 0.16, y + r * 0.62, -0.19),
                0.01,
                4,
              );
            }
          },
          satin,
        );
      });
    });
  },
});

/** The Queen, on her chair of cells, receiving. */
export const queen = piece({
  id: 'in_i013_queen',
  name: 'The Queen, receiving',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    m.part(
      'plum',
      (t) => {
        drum(t, 0, 0, 0, 0.2, 1.35, 6, 0.04);
        drum(t, 0, 0.1, 0.2, 0.38, 0.95, 6, 0.04);
      },
      satin,
    );
    m.part(
      'gold',
      (t) => {
        for (const [x, y, r] of [
          [0, 2.0, 0.42],
          [-0.62, 1.62, 0.36],
          [0.62, 1.62, 0.36],
          [0, 1.25, 0.42],
        ] as const)
          board(t, hex(r, x, y), 0.5, 0.14, 0.03);
        for (const s of SIDES) {
          bx(t, s * 0.62, 0.38, 0.1, 0.18, 0.62, 0.72, 0.05);
          ball(t, s * 0.62, 1.05, -0.22, 0.12, 1, 9, 5);
        }
        bx(t, 0, 0.38, 0.12, 1.1, 0.3, 0.75, 0.05);
      },
      shiny,
    );
    m.part('tomato', (t) => bx(t, 0, 0.67, 0.06, 0.98, 0.12, 0.66, 0.05), matt);
    m.toy(
      {
        name: 'Queen',
        kind: 'once',
        secs: 3,
        sound: 'cheer',
        says: [
          '“And what do YOU do? Honey. How lovely.”',
          '“One is a little sticky today.”',
          'Curtsey. No, lower. You’re stuck, aren’t you?',
          '“Next!”',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.75, 0], by: 0.05, every: 1.2 }, () =>
          m.at({ at: [0, 0.6, 0.02], scale: 1 }, () => {
            bumble(m, 1.35, () => {
              m.part(
                'gold',
                (t) => {
                  lathe(t, [p(0.13, 0.88), p(0.145, 0.9), p(0.14, 0.97), p(0.12, 0.96)], 12);
                  around(6, (c, s) =>
                    lathe(t, [p(0, 1.08), p(0.035, 0.95), p(0, 0.94)], 4, c * 0.13, s * 0.13),
                  );
                },
                shiny,
              );
              m.part('tomato', (t) => ball(t, 0, 0.94, -0.145, 0.026, 1, 6, 4), shiny);
              m.part(
                'snow',
                (t) => lathe(t, [p(0.1, 0.56), p(0.27, 0.53), p(0.29, 0.57), p(0.1, 0.61)], 14),
                matt,
              );
            });
            // One hand, waving from the wrist.
            m.move({ k: 'swing', axis: [0, 0, 1], at: [0.45, 0.65, -0.2], by: 0.35, every: 0.6 }, () => {
              m.part('ink', (t) => rod(t, v(0.3, 0.6, -0.1), v(0.52, 0.95, -0.25), 0.032, 5));
              m.part('snow', (t) => ball(t, 0.53, 0.99, -0.26, 0.065, 1, 8, 5));
            });
          }),
        );
      },
    );
    m.solidRound(0, 0.05, 1.3, 2.3);
  },
});

/** The queue: a scarf, a cake, and somebody who is not a bee. */
export const queue = piece({
  id: 'in_i013_queue',
  name: 'Queue behind the rope',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: { apart: size('Apart', 0.78, 0.5, 1.4, 0.02) },
  build(o, m) {
    const says = [
      ['“I made it myself.” It’s honey.', '“Is my stripe straight?”'],
      ['“I’ve been here since larva.”', '“There’s a loo, isn’t there?”'],
      [
        '“Bzz. Yes. I am also a bee. Bzz.”',
        '“No, no, big waist. It’s the jumper.”',
        'Nobody say anything. Just… nobody say anything.',
      ],
    ];
    const names = ['bee with a present', 'bee with a hat', 'definitely a bee'];
    for (let i = 0; i < 3; i++) {
      const x = -i * o.apart;
      m.toy({ name: names[i]!, kind: 'once', secs: 2.4, sound: 'buzz', says: says[i]! }, () =>
        m.move({ k: 'bob', way: [0, 0.1, 0], every: 0.55 }, () =>
          m.at({ at: [x, 0, 0], deg: -52 }, () =>
            bumble(
              m,
              i === 2 ? 1.12 : 0.98,
              () => {
                if (i === 0) {
                  m.part('lagoon', (t) => bx(t, 0, 0.32, -0.36, 0.28, 0.2, 0.24, 0.02), satin);
                  m.part('tomato', (t) => {
                    slab(t, 0, 0.32, -0.36, 0.05, 0.205, 0.245);
                    for (const s of SIDES) loop(t, s * 0.055, 0.56, -0.36, 0.05, 0.016, 10, 4);
                  });
                } else if (i === 1) {
                  m.part(
                    'ink',
                    (t) => {
                      drum(t, 0, -0.01, 0.88, 0.91, 0.2, 14, 0.01);
                      drum(t, 0, -0.01, 0.9, 1.12, 0.125, 14, 0.02);
                    },
                    satin,
                  );
                  m.part('leaf', (t) => rod(t, v(0.12, 0.42, -0.24), v(0.12, 0.72, -0.3), 0.012, 4));
                  m.part('flamingo', (t) =>
                    around(6, (c, s) => ball(t, 0.12 + c * 0.05, 0.75 + s * 0.05, -0.3, 0.035, 1, 6, 3)),
                  );
                } else {
                  // A stripy jumper that isn't his, and a hat with BEE ears on it, more or less.
                  m.part(
                    'tomato',
                    (t) => {
                      lathe(t, [p(0.13, 0.52), p(0.17, 0.54), p(0.17, 0.62), p(0.1, 0.63)], 12);
                      pipe(t, [v(0.12, 0.56, -0.12), v(0.16, 0.3, -0.2)], [0.045, 0.05], 6);
                    },
                    matt,
                  );
                  m.part(
                    'ink',
                    (t) => {
                      for (const s of SIDES) loop(t, s * 0.08, 0.76, -0.235, 0.065, 0.013, 12, 4);
                      pipe(
                        t,
                        bend([-0.12, 0.64, -0.2], [0, 0.7, -0.24], [0.12, 0.64, -0.2], 5),
                        [0.01, 0.03, 0.035, 0.03, 0.03, 0.01],
                        5,
                      );
                    },
                    shiny,
                  );
                }
              },
              i === 2,
            ),
          ),
        ),
      );
      m.solidRound(x, 0, 0.26, 1);
    }
    // The rope.
    const x1 = -2.55 * o.apart;
    m.part(
      'gold',
      (t) => {
        for (const x of [0.5 * o.apart, -o.apart, x1]) {
          drum(t, x, -0.52, 0, 0.05, 0.17, 12, 0.02);
          rod(t, v(x, 0.04, -0.52), v(x, 0.82, -0.52), 0.03, 6);
          ball(t, x, 0.87, -0.52, 0.065, 1, 8, 5);
        }
      },
      shiny,
    );
    m.part(
      'tomato',
      (t) => {
        for (const [a, b] of [
          [0.5 * o.apart, -o.apart],
          [-o.apart, x1],
        ] as const)
          pipe(t, bend([a, 0.76, -0.52], [(a + b) / 2, 0.36, -0.52], [b, 0.76, -0.52], 7), 0.038, 6);
      },
      matt,
    );
  },
});

/** The puddle by the door, which has kept things. */
export const puddle = piece({
  id: 'in_i013_puddle',
  name: 'Sticky patch',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How big', 0.95, 0.4, 2, 0.05) },
  build(o, m) {
    m.part('marigold', (t) => splat(t, 0, 0.008, 0, o.r, 4), { gloss: 1, casts: false });
    m.part('honey', (t) => splat(t, -0.08, 0.013, 0.06, o.r * 0.62, 7), { gloss: 1, casts: false });
    m.toy(
      {
        name: 'sticky patch',
        kind: 'once',
        secs: 2,
        sound: 'squeak',
        tread: true,
        says: ['Schlup.', 'Don’t stop walking. DON’T STOP WALKING.', 'It’s kept three shoes and a postman.'],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.18, 0], every: 0.45 }, () => {
          m.part(
            'tomato',
            (t) => {
              lathe(t, [p(0, 0.02), p(0.09, 0.02), p(0.1, 0.33), p(0.085, 0.34), p(0, 0.3)], 11, 0.32, 0.12);
              egg(t, 0.32, 0.07, 0.0, 0.095, 0.075, 0.16, 9, 5);
            },
            shiny,
          );
          m.part('navy', (t) => egg(t, -0.32, 0.06, 0.1, 0.09, 0.06, 0.18, 9, 5), satin);
        });
        m.part(
          'marigold',
          (t) => {
            for (const [x, z] of [
              [0.32, 0.1],
              [-0.32, 0.12],
            ] as const)
              for (const s of SIDES) rod(t, v(x + s * 0.06, 0.12, z), v(x + s * 0.13, 0.01, z), 0.016, 4);
          },
          shiny,
        );
      },
    );
  },
});

/** Jars, and a dipper standing in the biggest. */
export const jars = piece({
  id: 'in_i013_jars',
  name: 'Honey, by the jar',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    const one = (x: number, z: number, r: number, h: number, c: string): void => {
      m.part(
        c,
        (t) =>
          lathe(
            t,
            [p(0, 0.03), p(r * 0.88, 0.03), p(r * 0.94, 0.1), p(r * 0.94, h * 0.78), p(0, h * 0.8)],
            16,
            x,
            z,
          ),
        { gloss: 1, glow: 0.12 },
      );
      m.part(
        'ice',
        (t) =>
          lathe(
            t,
            [p(r * 0.9, 0), p(r, 0.08), p(r, h * 0.85), p(r * 0.82, h * 0.95), p(r * 0.82, h)],
            16,
            x,
            z,
          ),
        glass,
      );
      m.part('snow', (t) => board(t, hex(r * 0.5, x, h * 0.42), z - r * 1.03, 0.04, 0.01));
    };
    one(0, 0.1, 0.62, 1.25, 'marigold');
    one(-0.85, -0.15, 0.32, 0.62, 'sunflower');
    one(0.72, -0.45, 0.27, 0.5, 'crust');
    m.part(
      'tomato',
      (t) => {
        drum(t, -0.85, -0.15, 0.6, 0.7, 0.3, 14, 0.03);
        drum(t, 0.72, -0.45, 0.48, 0.57, 0.25, 14, 0.03);
      },
      satin,
    );
    m.toy(
      {
        name: 'dipper',
        kind: 'once',
        secs: 2.8,
        sound: 'glug',
        says: ['Going… going… still going.', 'It’ll drip by Friday.', 'One lump or two? It’s all one lump.'],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.22, 0], every: 1.4 }, () => {
          m.part(
            'larch',
            (t) => {
              rod(t, v(0, 0.9, 0.1), v(0.22, 2.15, 0.2), 0.055, 7);
              for (let i = 0; i < 4; i++)
                lathe(
                  t,
                  [
                    p(0.05, 0.62 + i * 0.11),
                    p(0.24 - (i === 0 || i === 3 ? 0.05 : 0), 0.66 + i * 0.11),
                    p(0.05, 0.7 + i * 0.11),
                  ],
                  14,
                  -0.02,
                  0.1,
                );
              ball(t, 0.23, 2.2, 0.2, 0.09, 1, 8, 5);
            },
            satin,
          );
          m.part(
            'honey',
            (t) =>
              pipe(t, [v(0.1, 1.45, 0.14), v(0.2, 1.4, 0.05), v(0.22, 1.1, 0.02)], [0.07, 0.05, 0.03], 7),
            shiny,
          );
        });
      },
    );
    m.solidRound(0, 0.1, 0.65, 1.2);
    m.solidRound(-0.85, -0.15, 0.33, 0.6);
    m.solidRound(0.72, -0.45, 0.28, 0.5);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I013',
  name: 'Honey farm',
  w: 9.8,
  d: 7.4,
  h: 3.7,
  shape: 'eight',
  floor: 'tiles',
  paper: 'plain',
  dim: 0.3,
  paint: {
    floor: 'butter',
    floor2: 'honey',
    wall: 'sunflower',
    wall2: 'honey',
    trim: 'waffle',
    wood: 'waffle',
    one: 'plum',
    two: 'tomato',
    three: 'lagoon',
  },
  says: [
    'Don’t touch the door handle. Too late.',
    'Bow to the Queen. Not that near.',
    'I came for a job. That was my shoe.',
    'The third one in the queue’s a bit… waspy.',
  ],
  openings: [
    { kind: 'door', wall: 0, along: 0, w: 1.8, h: 2.4, c: 'walnut', top: 'round' },
    { kind: 'window', wall: 1, along: 0, w: 1.3, h: 1.3, up: 1.2, top: 'round' },
    { kind: 'window', wall: 7, along: 0, w: 1.3, h: 1.3, up: 1.2, top: 'round' },
  ],
  pieces: [
    { p: 'in_i013_comb', wall: [4, 0], o: { n: 5, rows: 5, r: 0.44, let: 2, seed: 3 } },
    { p: 'in_i013_comb', wall: [5, 0], o: { n: 4, rows: 5, r: 0.44, let: 1, seed: 2 } },
    { p: 'in_i013_comb', wall: [3, 0], o: { n: 4, rows: 5, r: 0.44, let: 1, seed: 5 } },
    { p: 'in_i013_comb', wall: [6, 0], o: { n: 3, rows: 5, r: 0.44, let: 1, seed: 6 } },
    { p: 'in_i013_queen', at: [0.9, 0, 1.75], deg: -4 },
    { p: 'in_i013_queue', at: [-0.95, 0, 0.55], deg: 0, o: { apart: 0.95 } },
    { p: 'in_i013_jars', at: [3.45, 0, -0.35], deg: 26 },
    { p: 'in_i013_puddle', at: [-0.35, 0, -2.25], o: { r: 0.95 } },
    {
      p: 'in_rug',
      at: [0.8, 0, -0.45],
      deg: -3,
      o: { w: 1.1, d: 1.7, kind: 'border', a: 'tomato', b: 'gold' },
    },
    { p: 'in_beanbag', at: [-2.6, 0, -1.7], deg: -30, o: { skin: 'plum' } },
    { p: 'in_pendant', at: [0.9, 0, 0.2], o: { skin: 'honey', drop: 0.6, kind: 'ball', power: 1.4 } },
    { p: 'in_pendant', at: [-2.6, 0, -0.9], o: { skin: 'honey', drop: 0.9, kind: 'ball' } },
  ],
};
export default room;
