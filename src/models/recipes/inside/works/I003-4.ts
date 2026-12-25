import { piece, size } from '../../../../inside/furniture';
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
  pipe,
  round,
  sin,
  v,
} from '../../../../inside/shapes';
import { speck } from '../../../../inside/shell';
import {
  appears,
  around,
  asleep,
  bx,
  chip,
  disc,
  egg,
  eyes,
  facing2,
  flat,
  glass,
  lit,
  loop,
  plate,
  rod,
  satin,
  shiny,
  SIDES,
  smile,
  someone,
  TAU,
} from './_shed';

/** The cider orchard: the tree comes in at the wall, the apples come down the chute, and the foreman wears a hat. */

/** An apple. */
function apple(m: RoomMaker, x: number, y: number, z: number, r: number, c = 'tomato'): void {
  m.part(
    c,
    (t) => {
      lathe(
        t,
        [
          p(0, y - r * 0.72),
          p(r * 0.45, y - r * 0.86),
          p(r * 0.95, y - r * 0.25),
          p(r * 0.98, y + r * 0.3),
          p(r * 0.55, y + r * 0.8),
          p(0, y + r * 0.62),
        ],
        11,
        x,
        z,
      );
    },
    shiny,
  );
  m.part('leaf', (t) => egg(t, x + r * 0.4, y + r * 1.02, z, r * 0.38, r * 0.09, r * 0.2, 7, 3));
  m.part('walnut', (t) => rod(t, v(x, y + r * 0.6, z), v(x + r * 0.08, y + r * 1.1, z), r * 0.07, 4));
}

/** The press, and the barrel under it. */
export const press = piece({
  id: 'in_i003_4_press',
  name: 'Press, and a barrel with a face',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { s: size('How big', 1, 0.6, 1.4, 0.05) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part(
        'brickred',
        (t) => {
          for (const s of SIDES) {
            bx(t, s * 1.05, 0, 0, 0.26, 2.55, 0.34, 0.05);
            bx(t, s * 1.05, 0, 0, 0.42, 0.16, 1.1, 0.05);
          }
          bx(t, 0, 2.3, 0, 2.5, 0.36, 0.42, 0.06);
          bx(t, 0, 0.95, 0, 2.1, 0.18, 0.9, 0.05);
        },
        satin,
      );
      m.part('larch', (t) => {
        around(18, (c, s) =>
          m.at({}, () => rod(t, v(c * 0.52, 1.16, s * 0.52), v(c * 0.52, 1.75, s * 0.52), 0.065, 5)),
        );
      });
      m.part(
        'gold',
        (t) => {
          for (const y of [1.25, 1.62])
            lathe(t, [p(0.57, y - 0.035), p(0.615, y - 0.03), p(0.615, y + 0.03), p(0.57, y + 0.035)], 18);
          lathe(t, [p(0, 1.12), p(0.78, 1.12), p(0.8, 1.2), p(0.72, 1.2), p(0.7, 1.16), p(0, 1.16)], 20);
          rod(t, v(0, 1.13, -0.72), v(0, 1.05, -0.95), 0.07, 7);
        },
        shiny,
      );
      m.part(
        'tomato',
        (t) => around(9, (c, s, i) => ball(t, c * 0.32, 1.78 + (i % 2) * 0.05, s * 0.32, 0.17, 0.9, 9, 5)),
        shiny,
      );
      m.part('leaf', (t) => ball(t, 0, 1.84, 0, 0.17, 0.9, 9, 5), shiny);
      m.toy(
        {
          name: 'press',
          kind: 'once',
          secs: 4,
          sound: 'glug',
          says: ['Squeeeeeze.', '“Ooh. Ooh, that’s a good year.”', 'Don’t stop! Said the barrel.'],
        },
        () => {
          m.move({ k: 'open', way: [0, -0.32, 0], time: 1.4 }, () => {
            m.part('oak', (t) => drum(t, 0, 0, 2.02, 2.16, 0.46, 16, 0.03));
            m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 2.4, 0], rate: 0.45 }, () => {
              m.part(
                'chrome',
                (t) => {
                  drum(t, 0, 0, 2.1, 3.05, 0.09, 10, 0.02);
                  for (let i = 0; i < 6; i++)
                    lathe(
                      t,
                      [p(0.08, 2.24 + i * 0.13), p(0.125, 2.27 + i * 0.13), p(0.08, 2.3 + i * 0.13)],
                      10,
                    );
                },
                shiny,
              );
              m.part(
                'oak',
                (t) => {
                  rod(t, v(-0.75, 2.98, 0), v(0.75, 2.98, 0), 0.05, 7);
                  for (const s of SIDES) ball(t, s * 0.78, 2.98, 0, 0.085, 1, 8, 5);
                },
                satin,
              );
            });
          });
          appears(m, [0, 1.0, -0.95], () => {
            m.part(
              'honey',
              (t) =>
                pipe(t, [v(0, 1.05, -0.95), v(0, 0.92, -1.05), v(0, 0.72, -1.07)], [0.05, 0.045, 0.05], 7),
              { gloss: 1, glow: 0.2 },
            );
            for (let i = 0; i < 3; i++)
              m.move({ k: 'ride', way: [(i - 1) * 0.25, 0.6, -0.3], every: 1.4, phase: i / 3 }, () =>
                m.part('neonpink', (t) => board(t, heart(0.08, (i - 1) * 0.2, 0.8), -1.4, 0.03), lit),
              );
          });
        },
      );
      // The barrel, mouth open, eyes shut.
      m.at({ at: [0, 0, -1.07] }, () => {
        m.part(
          'larch',
          (t) =>
            lathe(
              t,
              [
                p(0, 0),
                p(0.32, 0),
                p(0.41, 0.3),
                p(0.38, 0.56),
                p(0.33, 0.68),
                p(0.28, 0.68),
                p(0.28, 0.6),
                p(0, 0.6),
              ],
              18,
            ),
          satin,
        );
        m.part('honey', (t) => disc(t, 0, 0.61, 0, 0.28, 16), shiny);
        m.part(
          'ink',
          (t) => {
            for (const [y, r] of [
              [0.13, 0.375],
              [0.58, 0.385],
            ] as const)
              lathe(
                t,
                [
                  p(r - 0.02, y - 0.03),
                  p(r + 0.015, y - 0.03),
                  p(r + 0.015, y + 0.03),
                  p(r - 0.02, y + 0.03),
                ],
                18,
              );
          },
          satin,
        );
        asleep(m, 0.41, -0.4, 0.13, 0.05);
        smile(m, 0, 0.27, -0.405, 0.2, 0.017);
        m.part('icing', (t) => {
          for (const s of SIDES) egg(t, s * 0.23, 0.31, -0.35, 0.055, 0.04, 0.02, 8, 4);
        });
      });
    });
    const k = o.s;
    m.solid(-1.25 * k, 1.25 * k, -0.5 * k, 0.5 * k, 2);
    m.solidRound(0, -1.07 * k, 0.42 * k, 0.7);
    m.place([-0.95 * k, 0, -1.1 * k], 'work', 'work', 160);
  },
});

/** An apple tree that found the room warmer, the chute it uses, and who's at the bottom. */
export const chute = piece({
  id: 'in_i003_4_chute',
  name: 'Tree, chute and foreman',
  shelf: 'work',
  zero: 'back',
  solid: 'own',
  params: { l: size('Chute', 3.6, 2, 6, 0.1) },
  build(o, m) {
    const L = o.l;
    m.part(
      'walnut',
      (t) => {
        pipe(
          t,
          bend([0, 0, -0.75], [0.1, 1.2, -0.75], [-0.1, 2.5, -0.8], 5),
          [0.3, 0.2, 0.17, 0.15, 0.12],
          9,
        );
        rod(t, v(-0.05, 1.8, -0.78), v(0.65, 2.55, -0.8), 0.075, 6);
        for (const [x, z] of [
          [0.3, -0.95],
          [-0.3, -0.95],
          [0.05, -0.45],
        ] as const)
          pipe(t, [v(x * 0.4, 0.16, -0.75 + (z + 0.75) * 0.4), v(x, 0.02, z)], [0.12, 0.05], 6);
      },
      { gloss: 0.1 },
    );
    m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 1, -0.75], by: 0.02, every: 3.4 }, () => {
      m.part(
        'meadow',
        (t) => {
          egg(t, 0, 2.95, -0.85, 0.85, 0.6, 0.62, 12, 7);
          egg(t, 0.72, 2.7, -0.85, 0.55, 0.42, 0.5, 10, 6);
          egg(t, -0.7, 2.65, -0.8, 0.5, 0.4, 0.48, 10, 6);
        },
        { gloss: 0.1 },
      );
      m.part(
        'leaf',
        (t) => {
          egg(t, 0.25, 2.62, -1.02, 0.5, 0.32, 0.42, 10, 5);
          egg(t, -0.35, 3.08, -0.98, 0.42, 0.3, 0.42, 9, 5);
        },
        { gloss: 0.1 },
      );
      m.part(
        'tomato',
        (t) => {
          for (const [x, y, z] of [
            [0.55, 3.02, -1.32],
            [-0.1, 2.62, -1.42],
            [0.85, 2.52, -1.3],
            [-0.75, 2.75, -1.25],
            [0.15, 3.25, -1.35],
            [-0.5, 3.35, -1.2],
            [0.4, 2.35, -1.3],
          ] as const)
            ball(t, x, y, z, 0.13, 0.95, 9, 5);
        },
        shiny,
      );
    });
    // The chute, from the tree down to the hat.
    const a = v(0.75, 2.35, -1.0);
    const b = v(L, 1.92, -1.15);
    const c = v(L + 0.35, 1.87, -1.18);
    m.part(
      'sunflower',
      (t) => {
        for (const [q, r] of [
          [a, b],
          [b, c],
        ] as const)
          for (const [dz, dy] of [
            [-0.19, 0.12],
            [0, 0],
            [0.19, 0.12],
          ] as const) {
            const k = dz ? 0.12 : 0.27;
            facing2(t, [
              v(q[0], q[1] + dy - (dz ? 0.1 : 0), q[2] + dz - (dz ? 0 : k / 2)),
              v(r[0], r[1] + dy - (dz ? 0.1 : 0), r[2] + dz - (dz ? 0 : k / 2)),
              v(r[0], r[1] + dy, r[2] + dz + (dz ? (dz > 0 ? 0.05 : -0.05) : k / 2)),
              v(q[0], q[1] + dy, q[2] + dz + (dz ? (dz > 0 ? 0.05 : -0.05) : k / 2)),
            ]);
          }
      },
      satin,
    );
    m.part('oak', (t) => {
      for (const k of [0.12, 0.62]) {
        const [x, y, z] = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
        for (const s of SIDES) rod(t, v(x, y - 0.02, z + s * 0.1), v(x + s * 0.05, 0, z + s * 0.3), 0.035, 5);
        rod(t, v(x, y * 0.4, z - 0.24), v(x, y * 0.4, z + 0.24), 0.025, 4);
      }
    });
    const fx = L + 0.62;
    m.toy(
      {
        name: 'chute',
        kind: 'once',
        secs: 3.6,
        sound: 'clunk',
        says: [
          'BONK. “Ripe!”',
          '“That’s how we test ’em.”',
          'He says gravity was his idea.',
          'BONK. “Not that one.”',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [fx, 0, -1.2], by: 0.045, every: 0.45 }, () => {
          m.at({ at: [fx, 0, -1.2], deg: 6 }, () => {
            someone(
              m,
              {
                face: { skin: 0, hair: 4, cut: 0, hat: 0, shirt: 3, glasses: false },
                age: 55,
                wear: 'apron',
              },
              { armL: [40, -20], armR: [40, 20] },
              true,
            );
            m.part('mist', (t) => {
              for (const s of SIDES)
                pipe(
                  t,
                  bend([0, 1.36, -0.3], [s * 0.1, 1.4, -0.31], [s * 0.18, 1.29, -0.25], 4),
                  [0.035, 0.045, 0.03, 0.01],
                  6,
                );
            });
            m.part(
              'sunflower',
              (t) => {
                lathe(t, [p(0.4, 1.6), p(0.4, 1.63), p(0.29, 1.66), p(0.24, 1.86), p(0, 1.93)], 16);
              },
              shiny,
            );
            // A dent, and a plaster on it.
            m.part('icing', (t) =>
              m.at({}, () => rod(t, v(-0.14, 1.83, -0.16), v(0.0, 1.9, -0.14), 0.04, 6)),
            );
            m.part('navy', (t) => bx(t, 0, 0.72, -0.34, 0.3, 0.4, 0.035, 0.015));
            m.part('snow', (t) => chip(t, 0, 0.75, -0.36, 0.25, 0.32), flat);
          });
        });
        for (let i = 0; i < 3; i++)
          m.move(
            {
              k: 'ride',
              way: [b[0] - a[0] + 0.62, b[1] - a[1] + 0.02, b[2] - a[2]],
              every: 2.1,
              phase: i / 3,
            },
            () => apple(m, a[0], a[1] + 0.13, a[2], 0.13, i === 1 ? 'meadow' : 'tomato'),
          );
      },
    );
    m.solidRound(0, -0.75, 0.42, 2.6);
    m.solidRound(fx, -1.2, 0.35, 1.9);
  },
});

/** The hedgehog on quality: the good ones go on his back. */
export const hedgehog = piece({
  id: 'in_i003_4_hedgehog',
  name: 'Hedgehog on quality',
  shelf: 'pets',
  zero: 'middle',
  params: {},
  build(_o, m) {
    m.part(
      'oak',
      (t) => {
        bx(t, 0, 0.6, -0.35, 1.7, 0.1, 0.62, 0.03);
        for (const s of SIDES) bx(t, s * 0.72, 0, -0.35, 0.12, 0.62, 0.5, 0.03);
        drum(t, 0, 0.32, 0, 0.42, 0.24, 12, 0.03);
      },
      satin,
    );
    m.at({ at: [0, 0.36, 0.3] }, () => {
      m.part(
        'umber',
        (t) => {
          egg(t, 0, 0.42, 0.06, 0.4, 0.45, 0.34, 13, 8);
          for (let i = 0; i < 30; i++) {
            const a = speck(i, 1) * TAU;
            const h = 0.1 + speck(i, 2) * 0.75;
            const [c, s] = [cos(a), sin(a)];
            if (s < -0.25) continue;
            const r = 0.4 * (1 - (h - 0.42) * (h - 0.42) * 2.4);
            rod(
              t,
              v(c * r * 0.9, h, 0.06 + s * r * 0.8),
              v(c * (r + 0.14), h + 0.09, 0.06 + s * (r + 0.12)),
              0.024,
              3,
            );
          }
        },
        { gloss: 0.1, crease: 40 },
      );
      m.part(
        'biscuit',
        (t) => {
          egg(t, 0, 0.36, -0.12, 0.29, 0.34, 0.24, 12, 7);
          ball(t, 0, 0.72, -0.2, 0.2, 0.92, 12, 7);
          pipe(t, [v(0, 0.7, -0.33), v(0, 0.69, -0.5)], [0.09, 0.035], 8);
          for (const s of SIDES) ball(t, s * 0.18, 0.85, -0.12, 0.06, 1, 7, 4);
        },
        { gloss: 0.15 },
      );
      m.part('ink', (t) => ball(t, 0, 0.7, -0.53, 0.042, 1, 8, 5), shiny);
      eyes(m, 0, 0.77, -0.36, 0.085, 0.04);
      m.part('tomato', (t) =>
        board(t, [p(-0.03, 0.52), p(0.03, 0.52), p(0.05, 0.25), p(0, 0.18), p(-0.05, 0.25)], -0.38, 0.03),
      );
      for (const [x, y, z, c] of [
        [0.3, 0.86, 0.22, 'tomato'],
        [-0.28, 0.93, 0.18, 'sunflower'],
        [0.02, 1.02, 0.25, 'tomato'],
      ] as const)
        apple(m, x, y, z, 0.11, c);
    });
    // The one in question, and the glass he looks at it through.
    apple(m, 0.3, 0.8, -0.35, 0.16, 'tomato');
    apple(m, 0.65, 0.76, -0.25, 0.12, 'meadow');
    m.toy(
      {
        name: 'hedgehog',
        kind: 'once',
        secs: 2.6,
        sound: 'thump',
        says: [
          'PASSED. On the back it goes.',
          '“Hm. Hmm. Hmmmm. It’s an apple.”',
          '“No stickers. I AM the sticker.”',
        ],
      },
      () => {
        m.move({ k: 'open', way: [-0.22, 0.12, -0.02], time: 0.3 }, () => {
          m.part(
            'gold',
            (t) => {
              loop(t, 0.02, 1.12, -0.42, 0.14, 0.022, 16, 5);
              rod(t, v(-0.08, 1.01, -0.42), v(-0.22, 0.83, -0.42), 0.026, 5);
            },
            shiny,
          );
          m.part('ice', (t) => plate(t, 0.02, 1.12, -0.42, 0.13, 0.015, 14), glass);
        });
        appears(m, [-0.55, 0.7, -0.4], () => {
          m.part('green', (t) => board(t, round(18, 0.22, -0.55, 0.98), -0.62, 0.04, 0.01));
          m.part('snow', (t) => {
            pipe(t, [v(-0.45, 0.98, -0.65), v(-0.54, 0.89, -0.65), v(-0.67, 1.07, -0.65)], 0.026, 5);
          });
        });
      },
    );
    m.solid(-0.85, 0.85, -0.66, 0.6, 0.9);
  },
});

/** An apple with a tenant. */
export const tenant = piece({
  id: 'in_i003_4_tenant',
  name: 'Apple, let',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { r: size('How big', 0.72, 0.4, 1.1, 0.02) },
  build(o, m) {
    const r = o.r;
    apple(m, 0, r * 0.84, 0, r, 'tomato');
    m.part('snow', (t) =>
      board(
        t,
        [p(-0.17, 0.12), p(0.17, 0.12), p(0.17, 0.5), p(0, 0.62), p(-0.17, 0.5)],
        -r * 0.99,
        0.06,
        0.01,
      ),
    );
    m.part(
      'leaf',
      (t) =>
        board(
          t,
          [p(-0.13, 0.13), p(0.13, 0.13), p(0.13, 0.47), p(0, 0.56), p(-0.13, 0.47)],
          -r * 0.99 - 0.02,
          0.05,
          0.01,
        ),
      satin,
    );
    m.part('butter', (t) => board(t, round(14, 0.17, 0.3, r * 1.12), -r * 0.88, 0.07), {
      glow: 0.7,
      casts: false,
    });
    m.toy(
      {
        name: 'tenant',
        kind: 'once',
        secs: 2.8,
        sound: 'pop',
        says: [
          '“Do you MIND? I’m in the bath.”',
          '“Two rooms, no core. Very handy for work.”',
          '“If it’s about the rent, I ate it.”',
        ],
      },
      () =>
        m.move({ k: 'open', way: [0, 0.1, -0.3], time: 0.3 }, () => {
          m.at({ at: [0.3, r * 1.12, -r * 0.86] }, () => {
            m.part(
              'slime',
              (t) => {
                pipe(
                  t,
                  bend([0, -0.02, 0.25], [0, -0.05, -0.1], [0, 0.18, -0.14], 5),
                  [0.1, 0.1, 0.1, 0.095, 0.09],
                  9,
                );
                ball(t, 0, 0.22, -0.14, 0.13, 0.95, 11, 7);
              },
              satin,
            );
            eyes(m, 0, 0.26, -0.25, 0.06, 0.045);
            m.part('periwinkle', (t) => {
              lathe(t, [p(0.135, 0.29), p(0.14, 0.33), p(0.08, 0.38), p(0, 0.39)], 12, 0, -0.14);
              ball(t, 0, 0.41, -0.14, 0.03, 1, 6, 4);
            });
          });
        }),
    );
    m.part('walnut', (t) => {
      bx(t, -0.42, 0, -r * 0.95, 0.05, 0.42, 0.05, 0.01);
      bx(t, -0.42, 0.4, -r * 0.95 - 0.02, 0.24, 0.15, 0.16, 0.02);
    });
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I003-4',
  name: 'Cider orchard',
  w: 10.4,
  d: 6.5,
  h: 3.7,
  floor: 'boards',
  paper: 'brick',
  dim: 0.1,
  paint: {
    floor: 'larch',
    floor2: 'honey',
    wall: 'butter',
    wall2: 'peach',
    trim: 'pine',
    wood: 'oak',
    one: 'tomato',
    two: 'leaf',
    three: 'sunflower',
  },
  says: [
    'An apple a day. Then about four hundred.',
    'Hat on. You’ll see. BONK. You’ve seen.',
    'The hedgehog’s very fair.',
    'It’s mostly squeezing, this job.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 2.4, w: 1.4, h: 2.4, c: 'teal' },
    { kind: 'window', wall: 'front', along: -1.6, w: 1.6, h: 1.4, up: 1.1 },
    { kind: 'window', wall: 'back', along: -0.35, w: 1.5, h: 1.5, up: 1.75, top: 'round' },
    { kind: 'window', wall: 'left', along: -1.0, w: 1.6, h: 1.5, up: 1.15 },
    { kind: 'window', wall: 'right', along: 0.8, w: 1.4, h: 1.4, up: 1.1 },
  ],
  pieces: [
    { p: 'in_i003_4_chute', wall: ['back', 3.9], o: { l: 6.3 } },
    { p: 'in_i003_4_press', at: [0.35, 0, 0.35], deg: 4, o: { s: 0.98 } },
    { p: 'in_i003_4_hedgehog', at: [3.2, 0, -0.85], deg: 28 },
    { p: 'in_i003_4_tenant', at: [-3.55, 0, -0.75], deg: -26 },
    { p: 'in_pallet', at: [-4.3, 0, 1.0], deg: 80, o: { n: 5, of: 'apples', skin: 'larch' } },
    { p: 'in_pallet', at: [4.35, 0, -2.5], deg: 10, o: { n: 3, shape: 'barrels', skin: 'larch' } },
    { p: 'in_pendant', at: [-1.9, 0, -0.5], o: { skin: 'honey', drop: 0.9, kind: 'ball' } },
    { p: 'in_pendant', at: [3.3, 0, -0.9], o: { skin: 'honey', drop: 1.05, kind: 'ball' } },
    { p: 'in_pendant', at: [-3.7, 0, -1.3], o: { skin: 'honey', drop: 1.15, kind: 'ball', power: 0.8 } },
    { p: 'in_doormat', at: [2.4, 0, -2.85], o: { w: 1.2 } },
  ],
};
export default room;
