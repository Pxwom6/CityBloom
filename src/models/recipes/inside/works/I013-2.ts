import { count, piece, size } from '../../../../inside/furniture';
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
import {
  appears,
  around,
  asleep,
  bx,
  disc,
  egg,
  eyes,
  facing2,
  flat,
  loop,
  matt,
  patch,
  rod,
  satin,
  shiny,
  SIDES,
  smile,
  splat,
  TAU,
  warp,
} from './_shed';

/** The water mill: the river turns the stones, the stones turn the shaft, and the shaft does everything else. */

/** A cog facing you, turning. */
function gear(
  m: RoomMaker,
  x: number,
  y: number,
  z: number,
  r: number,
  c: string,
  rate: number,
  teeth: number,
): void {
  m.move({ k: 'spin', axis: [0, 0, 1], at: [x, y, z], rate }, () => {
    m.part(
      c,
      (t) => {
        board(t, round(teeth * 2, r * 0.9, x, y), z - 0.06, 0.12, 0.01);
        for (let i = 0; i < teeth; i++) {
          const a = (i / teeth) * TAU;
          const [cc, s] = [cos(a), sin(a)];
          board(
            t,
            [
              p(x + cc * r * 0.86 - s * r * 0.09, y + s * r * 0.86 + cc * r * 0.09),
              p(x + cc * r * 0.86 + s * r * 0.09, y + s * r * 0.86 - cc * r * 0.09),
              p(x + cc * r * 1.06 + s * r * 0.055, y + s * r * 1.06 - cc * r * 0.055),
              p(x + cc * r * 1.06 - s * r * 0.055, y + s * r * 1.06 + cc * r * 0.055),
            ],
            z - 0.06,
            0.12,
          );
        }
      },
      satin,
    );
    m.part(
      `${c}-`,
      (t) => {
        board(t, round(18, r * 0.22, x, y), z - 0.11, 0.1, 0.02);
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * TAU + 0.4;
          board(t, round(9, r * 0.17, x + cos(a) * r * 0.55, y + sin(a) * r * 0.55), z - 0.066, 0.01);
        }
      },
      satin,
    );
  });
}

/** The works: water, cogs, stones, shaft, and what hangs off it. It's one machine, so it's one piece. */
export const works = piece({
  id: 'in_i013_2_works',
  name: 'The whole works',
  shelf: 'work',
  zero: 'back',
  solid: 'own',
  params: { w: size('How far the shaft goes', 8.4, 6, 11, 0.1), h: size('Shaft at', 2.85, 2, 4, 0.05) },
  build(o, m) {
    const [w, h] = [o.w / 2, o.h];
    // Posts, and the brackets of the shaft.
    m.part(
      'walnut',
      (t) => {
        for (const x of [w - 0.05, 0.15, -w + 0.05]) {
          bx(t, x, 0, -0.35, 0.2, h + 0.2, 0.2, 0.03);
          rod(t, v(x, h - 0.7, -0.4), v(x, h - 0.12, -0.95), 0.06, 5);
          bx(t, x, h - 0.16, -0.7, 0.16, 0.14, 0.75, 0.02);
        }
      },
      satin,
    );
    // The table the stones are on, its hopper and its spout.
    const sx = 0.95;
    m.part(
      'terracotta',
      (t) => {
        drum(t, sx, -1.35, 0.68, 0.82, 1.12, 20, 0.03);
        around(4, (c, s) => bx(t, sx + c * 0.8, 0, -1.35 + s * 0.8, 0.2, 0.7, 0.2, 0.03), 0.78, 0.78 + TAU);
      },
      satin,
    );
    m.part(
      'larch',
      (t) => {
        warp(
          t,
          (q) => bx(q, sx, 1.75, -1.35, 0.5, 0.55, 0.5, 0.02),
          (x, y, z) =>
            v(sx + (x - sx) * (1 + (y - 1.75) * 1.3), y, -1.35 + (z + 1.35) * (1 + (y - 1.75) * 1.3)),
        );
        for (const s of SIDES) rod(t, v(sx + s * 0.62, 0.8, -1.35), v(sx + s * 0.42, 2.1, -1.35), 0.04, 5);
        m.at({}, () =>
          facing2(t, [
            v(sx - 0.17, 0.82, -2.36),
            v(sx + 0.17, 0.82, -2.36),
            v(sx + 0.13, 0.62, -2.68),
            v(sx - 0.13, 0.62, -2.68),
          ]),
        );
      },
      satin,
    );
    m.part('honey', (t) => egg(t, sx, 2.26, -1.35, 0.42, 0.14, 0.42, 12, 4), matt);
    m.toy(
      {
        name: 'mill',
        on: true,
        sound: 'belt',
        says: [
          'Whole valley’s on that river. Don’t splash.',
          'Stop it for a second and the baby knows.',
          'Rumble rumble rumble. You get used to it.',
          'If the trout sneezes, we all speed up.',
        ],
      },
      () => {
        // Under it all, the wheel's own cog and the one it drives.
        gear(m, w - 1.05, 1.55, -0.62, 1.1, 'tomato', 0.12, 18);
        gear(m, w - 2.32, 2.62, -0.62, 0.56, 'sunflower', -0.24, 9);
        gear(m, w - 1.05, 1.55, -0.86, 0.34, 'teal', 0.12, 8);
        m.move({ k: 'spin', axis: [1, 0, 0], at: [0, h, -0.98], rate: 0.5 }, () => {
          m.part('oak', (t) => rod(t, v(-w, h, -0.98), v(w, h, -0.98), 0.075, 8), satin);
          for (const [x, c, r] of [
            [sx, 'teal', 0.3],
            [-1.35, 'tomato', 0.26],
            [-2.7, 'sunflower', 0.22],
            [-3.75, 'teal', 0.26],
          ] as const) {
            m.part(
              c,
              (t) => {
                const q = Array.from({ length: 2 }, (_, i) => v(x + (i ? 0.08 : -0.08), h, -0.98));
                pipe(t, q, r, 14);
              },
              satin,
            );
            m.part('snow', (t) => {
              for (const s of SIDES)
                for (let i = 0; i < 3; i++)
                  ball(
                    t,
                    x + s * 0.085,
                    h + cos(i * 2.094) * r * 0.65,
                    -0.98 + sin(i * 2.094) * r * 0.65,
                    0.04,
                    1,
                    6,
                    3,
                  );
            });
          }
        });
        // The stones.
        m.move({ k: 'spin', axis: [0, 1, 0], at: [sx, 1, -1.35], rate: 0.32 }, () => {
          m.part('concrete', (t) => drum(t, sx, -1.35, 1.14, 1.46, 0.92, 22, 0.05), matt);
          m.part(
            'slate',
            (t) => {
              for (let i = 0; i < 8; i++) {
                const a = (i / 8) * TAU;
                const [c, s] = [cos(a), sin(a)];
                patch(
                  t,
                  [
                    p(sx + c * 0.25 - s * 0.02, -1.35 + s * 0.25 + c * 0.02),
                    p(sx + c * 0.88 - s * 0.035, -1.35 + s * 0.88 + c * 0.035),
                    p(sx + c * 0.88 + s * 0.035, -1.35 + s * 0.88 - c * 0.035),
                    p(sx + c * 0.25 + s * 0.02, -1.35 + s * 0.25 - c * 0.02),
                  ],
                  1.468,
                );
              }
            },
            flat,
          );
          m.part(
            'tomato',
            (t) =>
              m.at({}, () =>
                patch(
                  t,
                  heart(0.3, sx + 0.0, 0).map(([x, z]) => p(x, z - 0.75)),
                  1.47,
                ),
              ),
            flat,
          );
        });
        // Flour, coming off them.
        for (let i = 0; i < 4; i++)
          m.move({ k: 'ride', way: [0, -0.4, -0.1], every: 0.7, phase: i / 4 }, () =>
            m.part('snow', (t) => ball(t, sx + (i % 2) * 0.06 - 0.03, 0.66, -2.68, 0.085, 0.9, 7, 4), {
              gloss: 0,
              casts: false,
            }),
          );
        // The cradle: a rod from a crank.
        m.move({ k: 'swing', axis: [0, 0, 1], at: [-1.35, 1.05, -1.75], by: 0.16, every: 2 }, () => {
          m.part(
            'teal',
            (t) => {
              lathe(
                t,
                [p(0, 0), p(0.3, 0), p(0.42, 0.34), p(0.38, 0.34), p(0.28, 0.08), p(0, 0.08)],
                14,
                0,
                0,
              );
              t.splice(0, t.length);
              warp(
                t,
                (q) =>
                  lathe(
                    q,
                    [p(0, 0.3), p(0.32, 0.3), p(0.42, 0.68), p(0.38, 0.68), p(0.3, 0.42), p(0, 0.4)],
                    16,
                  ),
                (x, y, z) => v(-1.35 + x * 1.35, y, -1.75 + z),
              );
              warp(
                t,
                (q) => lathe(q, [p(0.4, 0.66), p(0.4, 0.9), p(0.24, 1.08), p(0, 1.12)], 16),
                (x, y, z) => v(-1.35 + (x < 0.05 ? 0.05 + x * 0.05 : x * 1.35), y, -1.75 + z),
              );
            },
            satin,
          );
          m.part(
            'snow',
            (t) => {
              egg(t, -1.3, 0.62, -1.75, 0.44, 0.13, 0.33, 12, 5);
            },
            matt,
          );
          // The baby: dough. It's rising.
          m.move({ k: 'bob', way: [0, 0.045, 0], every: 1.7 }, () => {
            m.part(
              'crema',
              (t) => {
                egg(t, -1.4, 0.7, -1.76, 0.33, 0.16, 0.22, 13, 7);
                ball(t, -1.08, 0.82, -1.8, 0.19, 0.92, 12, 7);
              },
              satin,
            );
            m.part(
              'icing',
              (t) => lathe(t, [p(0.17, 0.86), p(0.225, 0.89), p(0.21, 0.98), p(0, 1.05)], 14, -1.07, -1.76),
              matt,
            );
            asleep(m, 0.83, -1.985, 0.065, 0.03, -1.08);
            smile(m, -1.08, 0.75, -1.985, 0.06, 0.009);
          });
        });
        m.part('birch', (t) => rod(t, v(-1.35, h - 0.1, -1.02), v(-1.35, 1.1, -1.72), 0.022, 5));
        // The whisk.
        m.move({ k: 'spin', axis: [0, 1, 0], at: [-2.7, 1, -1.3], rate: 1.1 }, () => {
          m.part(
            'chrome',
            (t) => {
              rod(t, v(-2.7, 2.6, -1.3), v(-2.7, 1.3, -1.3), 0.03, 6);
              for (let i = 0; i < 4; i++) {
                const a = (i / 4) * (TAU / 2);
                pipe(
                  t,
                  [
                    v(-2.7, 1.35, -1.3),
                    v(-2.7 + cos(a) * 0.16, 1.1, -1.3 + sin(a) * 0.16),
                    v(-2.7, 0.93, -1.3),
                    v(-2.7 - cos(a) * 0.16, 1.1, -1.3 - sin(a) * 0.16),
                    v(-2.7, 1.35, -1.3),
                  ],
                  0.012,
                  4,
                );
              }
            },
            shiny,
          );
        });
        // The music box.
        m.move({ k: 'spin', axis: [0, 1, 0], at: [-3.75, 1, -1.25], rate: 0.25 }, () => {
          m.part('flamingo', (t) => {
            lathe(t, [p(0.25, 1.22), p(0.06, 1.4), p(0.055, 1.52), p(0, 1.54)], 14, -3.75, -1.25);
            rod(t, v(-3.75, 0.98, -1.25), v(-3.75, 1.25, -1.25), 0.014, 5);
            rod(t, v(-3.75, 1.25, -1.25), v(-3.5, 1.12, -1.25), 0.014, 5);
          });
          m.part('peach', (t) => {
            ball(t, -3.75, 1.61, -1.25, 0.075, 1, 9, 5);
            for (const s of SIDES)
              pipe(
                t,
                bend(
                  [-3.75 + s * 0.05, 1.48, -1.25],
                  [-3.75 + s * 0.2, 1.65, -1.25],
                  [-3.75, 1.82, -1.25],
                  4,
                ),
                0.016,
                4,
              );
          });
          m.part('walnut', (t) => ball(t, -3.75, 1.69, -1.25, 0.045, 1, 7, 4));
        });
      },
    );
    // What they stand on: a table with a bowl, and the box itself.
    m.part(
      'terracotta',
      (t) => {
        bx(t, -3.2, 0.72, -1.3, 1.9, 0.1, 0.85, 0.03);
        for (const s of SIDES)
          for (const z of SIDES) bx(t, -3.2 + s * 0.8, 0, -1.3 + z * 0.3, 0.12, 0.73, 0.12, 0.02);
        bx(t, -1.35, 0, -1.4, 1.1, 0.07, 0.1, 0.02);
      },
      satin,
    );
    m.part(
      'lagoon',
      (t) =>
        lathe(
          t,
          [p(0, 0.82), p(0.2, 0.82), p(0.38, 1.08), p(0.34, 1.08), p(0.2, 0.9), p(0, 0.9)],
          18,
          -2.7,
          -1.3,
        ),
      shiny,
    );
    m.part('butter', (t) => disc(t, -2.7, 1.0, -1.3, 0.29, 14), shiny);
    m.part('plum', (t) => bx(t, -3.75, 0.82, -1.25, 0.52, 0.18, 0.46, 0.03), shiny);
    // The sack that gets it.
    m.part(
      'straw',
      (t) => {
        lathe(
          t,
          [p(0, 0), p(0.3, 0), p(0.38, 0.16), p(0.33, 0.42), p(0.36, 0.5), p(0.28, 0.46), p(0, 0.4)],
          14,
          sx,
          -2.72,
        );
      },
      matt,
    );
    m.part(
      'snow',
      (t) => {
        egg(t, sx, 0.42, -2.72, 0.27, 0.1, 0.27, 11, 5);
        splat(t, sx, 0.007, -2.75, 0.75, 3);
      },
      matt,
    );
    m.solidRound(sx, -1.35, 1.12, 1.5);
    m.solidRound(sx, -2.72, 0.34, 0.5);
    m.solid(-4.15, -2.25, -1.72, 0, 1.2);
    m.solidRound(-1.35, -1.75, 0.6, 1);
    m.solid(0.15, w, -1.0, 0, 2.6);
    m.place([-2.75, 0, -2.1], 'cook', 'work', 180);
    m.place([sx - 0.95, 0, -2.45], 'work', 'work', 160);
  },
});

/** Cats, in flour. Blow on them. */
export const ghosts = piece({
  id: 'in_i013_2_ghosts',
  name: 'Flour ghosts',
  shelf: 'pets',
  zero: 'middle',
  params: { n: count('How many', 2, 1, 3) },
  build(o, m) {
    m.part('snow', (t) => splat(t, 0, 0.007, 0, 0.35 + o.n * 0.3, 6), matt);
    for (let i = 0; i < o.n; i++) {
      const x = (i - (o.n - 1) / 2) * 0.72;
      m.toy(
        {
          name: 'flour cat',
          kind: 'once',
          secs: 2.6,
          sound: 'meow',
          says: [
            ['Woooo. Meow. Wooooo.', 'Atchoo! Oh, it’s Ginger.'],
            ['He was black this morning.', 'Self-raising cat.'],
            ['Puff.', 'Boo.'],
          ][i]!,
        },
        () => {
          m.move({ k: 'swing', axis: [0, 0, 1], at: [x, 0, 0], by: 0.12, every: 0.35 }, () =>
            m.at({ at: [x, 0, (i % 2) * 0.12], deg: i * 24 - 12, scale: 1.1 }, () => {
              m.part(
                'snow',
                (t) => {
                  egg(t, 0, 0.24, 0.05, 0.2, 0.25, 0.2, 12, 7);
                  ball(t, 0, 0.56, -0.05, 0.175, 0.92, 12, 7);
                  for (const s of SIDES) {
                    lathe(t, [p(0, 0.83), p(0.068, 0.68), p(0, 0.66)], 5, s * 0.1, -0.03);
                    egg(t, s * 0.08, 0.04, -0.17, 0.05, 0.045, 0.07, 7, 4);
                  }
                  pipe(
                    t,
                    bend([0.12, 0.06, 0.18], [0.45, 0.04, 0.15], [0.36, 0.3, -0.02], 5),
                    [0.045, 0.045, 0.04, 0.035, 0.02],
                    6,
                  );
                },
                matt,
              );
              m.part(['ginger', 'black', 'tabby'][i]!, (t) => {
                // Where they've washed.
                for (const s of SIDES) egg(t, s * 0.07, 0.59, -0.17, 0.058, 0.062, 0.05, 9, 5);
              });
              eyes(m, 0, 0.59, -0.215, 0.07, 0.038);
              m.part('icing', (t) => ball(t, 0, 0.53, -0.225, 0.016, 0.8, 5, 3));
            }),
          );
          appears(m, [x, 0.4, 0], () => {
            for (let k = 0; k < 5; k++)
              m.move(
                {
                  k: 'ride',
                  way: [cos(k * 1.26) * 0.6, 0.35 + (k % 2) * 0.2, sin(k * 1.26) * 0.6],
                  every: 0.9,
                  phase: k / 5,
                },
                () =>
                  m.part(
                    'snow',
                    (t) => ball(t, x + cos(k * 1.26) * 0.2, 0.4, sin(k * 1.26) * 0.2, 0.13, 0.9, 7, 4),
                    { gloss: 0, casts: false },
                  ),
              );
          });
        },
      );
    }
  },
});

/** The low window, and the neighbour. */
export const trout = piece({
  id: 'in_i013_2_trout',
  name: 'Trout at the window',
  shelf: 'walls',
  zero: 'wall',
  params: { r: size('How big', 0.62, 0.3, 1, 0.02) },
  build(o, m) {
    const r = o.r;
    m.part('pool', (t) => board(t, round(26, r, 0, r * 1.2), -0.03, 0.02), {
      gloss: 1,
      glow: 0.3,
      casts: false,
    });
    m.part(
      'ice',
      (t) => {
        for (const y of [1.75, 1.6])
          for (let i = 0; i < 5; i++)
            board(
              t,
              [
                p((i - 2.5) * r * 0.3, r * y),
                p((i - 2.0) * r * 0.3, r * (y + 0.05)),
                p((i - 1.5) * r * 0.3, r * y),
                p((i - 2.0) * r * 0.3, r * (y - 0.02)),
              ],
              -0.035,
              0.005,
            );
      },
      flat,
    );
    m.part('leaf', (t) => {
      for (const x of [-0.5, -0.32, 0.55])
        pipe(
          t,
          bend([x * r, r * 0.4, -0.04], [x * r + 0.08, r * 0.75, -0.05], [x * r - 0.03, r * 1.05, -0.04], 4),
          [0.03, 0.03, 0.02, 0.005],
          4,
        );
    });
    m.toy(
      {
        name: 'trout',
        kind: 'once',
        secs: 3,
        sound: 'bubbles',
        says: [
          '“Is it flour again? It’s always flour.”',
          'He looks in every day at four. For the cake.',
          '“Nice and dry in there, is it?” Bit pointed.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, r * 1.2, 0], by: 0.12, every: 0.7 }, () =>
          m.at({ at: [0, r * 1.15, -0.09], scale: 0.85 }, () => {
            // (Nose to the glass, so mostly face.)
            m.part('sage', (t) => egg(t, 0, 0, 0, r * 0.5, r * 0.62, 0.06, 14, 7), shiny);
            m.part(
              'salmon',
              (t) => {
                for (const s of SIDES) egg(t, s * r * 0.55, -r * 0.1, 0.02, r * 0.2, r * 0.13, 0.02, 8, 4);
                loop(t, 0, -r * 0.24, -0.06, r * 0.15, r * 0.055, 14, 6);
              },
              shiny,
            );
            m.part('wine', (t) => egg(t, 0, -r * 0.24, -0.055, r * 0.12, r * 0.12, 0.01, 9, 3));
            eyes(m, 0, r * 0.25, -0.06, r * 0.27, r * 0.15);
            m.part('pine', (t) => {
              for (const [x, y] of [
                [-0.2, 0.5],
                [0.12, 0.52],
                [0.0, 0.42],
                [-0.36, 0.02],
                [0.36, 0.04],
              ] as const)
                ball(t, x * r, y * r, -0.04, r * 0.045, 1, 5, 3);
            });
          }),
        ),
    );
    m.part('terracotta', (t) => loop(t, 0, r * 1.2, -0.06, r * 1.08, 0.085, 28, 7), satin);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I013-2',
  name: 'Water mill',
  w: 10.2,
  d: 6.6,
  h: 3.6,
  floor: 'boards',
  paper: 'half',
  dim: 0.15,
  paint: {
    floor: 'larch',
    floor2: 'linen',
    wall: 'ivory',
    wall2: 'stone',
    trim: 'terracotta',
    wood: 'walnut',
    one: 'teal',
    two: 'terracotta',
    three: 'sunflower',
  },
  says: [
    'The river does the work. I do the sweeping.',
    'I’m not old. It’s flour.',
    'Four o’clock. There’s the trout.',
    'Shh. The bread’s asleep.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0.25, w: 1.7, h: 2.4, top: 'round', c: 'teal' },
    { kind: 'window', wall: 'front', along: 3.2, w: 1.4, h: 1.3, up: 1.1 },
    { kind: 'window', wall: 'front', along: -3, w: 1.4, h: 1.3, up: 1.1 },
    { kind: 'window', wall: 'back', along: 0.85, w: 1.2, h: 1.3, up: 1.3, top: 'arch' },
    { kind: 'window', wall: 'left', along: 1.5, w: 1.3, h: 1.4, up: 1.5, top: 'arch' },
  ],
  pieces: [
    { p: 'in_i013_2_works', wall: ['back', 0], o: { w: 9 } },
    { p: 'in_i013_2_ghosts', at: [-1.3, 0, -1.35], deg: -6, o: { n: 2 } },
    { p: 'in_i013_2_trout', wall: ['left', -0.9, 0.35], o: { r: 0.6 } },
    { p: 'in_pallet', at: [3.75, 0, -2.3], deg: 24, o: { n: 6, shape: 'sacks', skin: 'straw' } },
    { p: 'in_rocker', at: [3.2, 0, -0.55], deg: 40, o: { skin: 'teal' } },
    { p: 'in_pallet', at: [-4.2, 0, -2.4], deg: -14, o: { n: 4, shape: 'sacks', skin: 'straw' } },
    { p: 'in_pendant', at: [-1.0, 0, -0.9], o: { skin: 'butter', drop: 0.85, kind: 'ball' } },
    { p: 'in_pendant', at: [3.1, 0, -0.9], o: { skin: 'butter', drop: 1.05, kind: 'ball' } },
    { p: 'in_doormat', at: [0.25, 0, -2.9], o: { w: 1.4 } },
  ],
};
export default room;
