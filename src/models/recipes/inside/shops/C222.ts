import { piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  board,
  cos,
  drum,
  facing,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  v,
  type P2,
} from '../../../../inside/shapes';
import { TAU, appears, around, bird, bx, egg, flat, lay, lit, matt, rod, satin, shiny } from './_tall';

/** Inside the egg: round, pale and warm. It is a very good place for breakfast, and nobody mentions the knocking. */

/** A slice of toast cut into a soldier, `h` tall, who takes it seriously. */
function soldier(m: RoomMaker, h: number, o: { hat?: boolean; jam?: boolean } = {}): void {
  m.part('toast', (t) => soft(t, -0.24, 0.24, 0.08, h, -0.11, 0.11, 0.05), { gloss: 0.1 });
  m.part('bread+', (t) => soft(t, -0.19, 0.19, 0.13, h - 0.05, -0.128, 0.128, 0.03), { gloss: 0.05 });
  m.part(o.jam ? 'jam' : 'butter', (t) => soft(t, -0.14, 0.14, h * 0.24, h * 0.52, -0.15, -0.1, 0.03), {
    gloss: 0.9,
  });
  m.part(
    'gold',
    (t) => {
      for (const y of [0.3, 0.38, 0.46]) ball(t, 0, h * y, -0.155, 0.026, 1, 6, 4);
    },
    shiny,
  );
  m.part('toast-', (t) => {
    for (const s of [-1, 1]) {
      bx(t, s * 0.12, 0, -0.03, 0.17, 0.12, 0.26, 0.04);
      rod(t, v(s * 0.23, h * 0.52, 0), v(s * 0.33, h * 0.3, -0.05), 0.045, 6);
    }
  });
  m.part(
    'ink',
    (t) => {
      for (const s of [-1, 1]) ball(t, s * 0.08, h * 0.72, -0.13, 0.026, 1.3, 7, 4);
      // A moustache, for morale.
      pipe(
        t,
        [
          v(-0.12, h * 0.64, -0.13),
          v(-0.05, h * 0.655, -0.15),
          v(0, h * 0.64, -0.15),
          v(0.05, h * 0.655, -0.15),
          v(0.12, h * 0.64, -0.13),
        ],
        [0.012, 0.024, 0.016, 0.024, 0.012],
        5,
      );
    },
    shiny,
  );
  if (o.hat !== false) {
    m.part(
      'black',
      (t) => {
        egg(t, 0, h + 0.17, 0.0, 0.26, 0.29, 0.2, 12, 7);
        soft(t, -0.25, 0.25, h - 0.06, h + 0.12, -0.15, 0.15, 0.07);
      },
      matt,
    );
    m.part(
      'gold',
      (t) =>
        pipe(
          t,
          [
            v(-0.22, h - 0.02, -0.12),
            v(-0.14, h * 0.62, -0.15),
            v(0, h * 0.585, -0.16),
            v(0.14, h * 0.62, -0.15),
            v(0.22, h - 0.02, -0.12),
          ],
          0.013,
          4,
        ),
      shiny,
    );
  }
}

/** On guard, with a teaspoon. */
export const guard = piece({
  id: 'in_c222_guard',
  name: 'Toast soldier',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 1.45, 0.8, 2, 0.05), skin: skin('tomato') },
  build(o, m) {
    m.part(o.skin, (t) => drum(t, 0, 0, 0, 0.1, 0.42, 16, 0.03), satin);
    m.toy(
      {
        name: 'toast soldier',
        kind: 'once',
        secs: 2.4,
        sound: 'drum',
        says: ['“Halt! Who goes there? Butter?”', 'He’s been standing since breakfast.', '“We dip at dawn.”'],
      },
      () =>
        m.at({ at: [0, 0.1, 0] }, () =>
          m.move({ k: 'bob', way: [0, 0.12, 0], every: 0.5 }, () => {
            soldier(m, o.h);
            m.move({ k: 'swing', axis: [0, 0, 1], at: [-0.33, o.h * 0.3, -0.06], by: 0.3, every: 0.9 }, () =>
              m.part(
                'chrome',
                (t) => {
                  rod(t, v(-0.36, 0.02, -0.08), v(-0.36, o.h * 0.82, -0.08), 0.018, 6);
                  egg(t, -0.36, o.h * 0.9, -0.08, 0.075, 0.12, 0.03, 9, 6);
                },
                shiny,
              ),
            );
          }),
        ),
    );
    m.solidRound(0, 0, 0.36, o.h);
  },
});

/** The yolk: warm, round, and it wobbles. Two soldiers are already in. */
export const yolk = piece({
  id: 'in_c222_yolk',
  name: 'Yolk to sit on',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How big', 1.02, 0.6, 1.6, 0.05) },
  build(o, m) {
    // The white of it, spilt round about.
    m.part(
      'snow',
      (t) => {
        const q: P2[] = Array.from({ length: 40 }, (_, i) => {
          const a = (i / 40) * TAU;
          const r = o.r * (1.72 + 0.16 * sin(a * 3 + 0.8) + 0.12 * sin(a * 5 + 2));
          return [cos(a) * r, sin(a) * r * 0.92];
        });
        lay(t, q, 0.045);
        for (let i = 0; i < q.length; i++) {
          const [a, b] = [q[i]!, q[(i + 1) % q.length]!];
          facing(
            t,
            [
              v(a[0], 0.045, a[1]),
              v(b[0], 0.045, b[1]),
              v(b[0] * 1.03, 0, b[1] * 1.03),
              v(a[0] * 1.03, 0, a[1] * 1.03),
            ],
            [a[0], 0.6, a[1]],
          );
        }
      },
      { gloss: 0.9, casts: false },
    );
    m.toy(
      {
        name: 'yolk',
        kind: 'once',
        secs: 1.8,
        sound: 'boing',
        says: [
          'Runny in the middle. Lovely.',
          'Four minutes. It’s always four minutes.',
          'Careful. If it goes, it goes everywhere.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [1, 0, 0.6], at: [0, 0, 0], by: 0.07, every: 0.34 }, () => {
          m.part(
            'sunflower',
            (t) =>
              lathe(
                t,
                [
                  p(0, 0.04),
                  p(o.r, 0.04),
                  p(o.r * 1.04, 0.16),
                  p(o.r * 0.95, 0.31),
                  p(o.r * 0.7, 0.42),
                  p(o.r * 0.35, 0.47),
                  p(0, 0.48),
                ],
                28,
              ),
            { gloss: 1 },
          );
          m.part('cream2', (t) => egg(t, o.r * 0.42, 0.405, o.r * 0.18, 0.2, 0.035, 0.12, 10, 5), {
            gloss: 1,
            casts: false,
          });
        });
        m.move({ k: 'bob', way: [0, -0.2, 0], every: 0.9 }, () => {
          m.at({ at: [-o.r * 0.2, 0.18, o.r * 0.34], deg: 16, lean: -6 }, () =>
            soldier(m, 0.92, { hat: false, jam: true }),
          );
        });
      },
    );
    m.solidRound(0, 0, o.r * 0.98, 0.45);
    m.place([o.r * 0.35, 0.02, -o.r * 0.62], 'rest', 'sit', 10);
    m.place([-o.r * 0.62, 0.02, -o.r * 0.42], 'eat', 'sit', 30);
  },
});

/** The great spoon that hangs over it all, with a light in its bowl. */
export const spoon = piece({
  id: 'in_c222_spoon',
  name: 'Spoon chandelier',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: { l: size('How long', 3, 1.6, 4, 0.1), drop: size('How far down', 1, 0.5, 2.4, 0.1) },
  build(o, m) {
    const y = -o.drop;
    const k = o.l / 2;
    m.part(
      'ink',
      (t) => {
        for (const x of [-k * 0.55, k * 0.5]) rod(t, v(x * 0.3, 0, 0), v(x, y + 0.02, 0), 0.012, 4);
      },
      { casts: false },
    );
    m.toy(
      {
        name: 'great spoon',
        sound: 'chime',
        dusk: true,
        says: ['Ting. Attention, everyone. Eggs.', 'It’s for a very big breakfast.'],
      },
      () => {
        m.move(
          { k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.03, every: 4 },
          () => {
            m.part(
              'gold',
              (t) => {
                pipe(
                  t,
                  [v(k, y, 0), v(k * 0.72, y + 0.02, 0), v(0, y + 0.03, 0), v(-k * 0.3, y, 0)],
                  [0.075, 0.055, 0.04, 0.055],
                  7,
                );
                egg(t, -k * 0.62, y, 0, k * 0.36, 0.14, k * 0.25, 16, 7);
                ball(t, k, y, 0, 0.1, 0.9, 9, 5);
              },
              shiny,
            );
            m.part('bulb', (t) => egg(t, -k * 0.62, y - 0.06, 0, k * 0.29, 0.12, k * 0.19, 14, 6), lit);
            m.part(
              'bulb',
              (t) => {
                for (const x of [0.7, 0.42, 0.14]) ball(t, k * x, y - 0.17, 0, 0.075, 1.1, 8, 5);
              },
              lit,
            );
            m.part(
              'gold',
              (t) => {
                for (const x of [0.7, 0.42, 0.14]) rod(t, v(k * x, y, 0), v(k * x, y - 0.12, 0), 0.012, 4);
              },
              shiny,
            );
            m.lamp([-k * 0.62, y - 0.35, 0], 'bulb', 1.9, 5.6);
            m.lamp([k * 0.42, y - 0.35, 0], 'bulb', 1.1, 4);
          },
          false,
        );
      },
    );
  },
});

/** A crack in the wall. Knock, and something knocks back. */
export const crack = piece({
  id: 'in_c222_crack',
  name: 'Crack in the shell',
  shelf: 'walls',
  zero: 'wall',
  params: { s: size('Size', 1.1, 0.6, 1.8, 0.05) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part(
        'ink',
        (t) => {
          const zig = (q: readonly P2[], w: number) => {
            for (let i = 0; i + 1 < q.length; i++) {
              const [a, b] = [q[i]!, q[i + 1]!];
              const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
              const l = Math.sqrt(dx * dx + dy * dy) || 1;
              const [nx, ny] = [(-dy / l) * w, (dx / l) * w];
              const j = i + 2 === q.length ? 0 : 1;
              facing(
                t,
                [
                  v(a[0] + nx, a[1] + ny, -0.012),
                  v(b[0] + nx * j, b[1] + ny * j, -0.012),
                  v(b[0] - nx * j, b[1] - ny * j, -0.012),
                  v(a[0] - nx, a[1] - ny, -0.012),
                ],
                [0, 0, -1],
              );
            }
          };
          zig(
            [
              [0.3, 0.1],
              [0.5, 0.26],
              [0.62, 0.18],
              [0.84, 0.44],
              [0.8, 0.62],
            ],
            0.024,
          );
          zig(
            [
              [-0.3, 0.06],
              [-0.5, -0.1],
              [-0.66, 0.06],
              [-0.92, -0.08],
            ],
            0.024,
          );
          zig(
            [
              [0.08, -0.34],
              [0.22, -0.56],
              [0.08, -0.7],
              [0.16, -0.94],
            ],
            0.022,
          );
          zig(
            [
              [-0.1, 0.36],
              [-0.24, 0.56],
              [-0.14, 0.7],
            ],
            0.02,
          );
        },
        flat,
      );
      m.toy(
        {
          name: 'wall',
          sound: 'tap',
          says: [
            'Knock knock. …Knock knock.',
            'Who’s there? “You first.”',
            'It’s been doing that since Easter.',
            'Don’t look at me. I only work here.',
          ],
        },
        () => {
          const hole: P2[] = [
            [0.36, 0.02],
            [0.3, 0.24],
            [0.1, 0.24],
            [0.02, 0.4],
            [-0.16, 0.28],
            [-0.34, 0.24],
            [-0.32, 0.02],
            [-0.4, -0.16],
            [-0.18, -0.24],
            [-0.04, -0.38],
            [0.14, -0.26],
            [0.32, -0.24],
          ];
          // The dark behind, somebody in it, and the piece of shell that swings away.
          m.part('ink', (t) => board(t, hole, -0.02, 0.012), { gloss: 1, casts: false });
          appears(m, [0, -0.05, -0.02], () => {
            m.move({ k: 'swing', axis: [0, 0, 1], at: [0, -0.2, 0], by: 0.16, every: 0.8 }, () => {
              m.part(
                'lemon',
                (t) => {
                  egg(t, 0, -0.02, -0.12, 0.23, 0.22, 0.17, 12, 7);
                  for (const x of [-0.05, 0.02, 0.07])
                    rod(t, v(x, 0.17, -0.12), v(x * 2.1, 0.32, -0.13), 0.016, 4);
                },
                matt,
              );
              m.part(
                'marigold',
                (t) => pipe(t, [v(0, -0.04, -0.26), v(0, -0.06, -0.42)], [0.065, 0.006], 6),
                satin,
              );
              m.part(
                'ink',
                (t) => {
                  for (const s of [-1, 1]) ball(t, s * 0.09, 0.05, -0.265, 0.03, 1.2, 7, 4);
                },
                shiny,
              );
              m.part('snow', (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.09 + 0.01, 0.066, -0.292, 0.01, 1, 5, 3);
              });
            });
            m.part(
              'ivory',
              (t) => {
                // A bit of shell for a hat.
                lathe(t, [p(0.17, 0.17), p(0.16, 0.24), p(0.09, 0.31), p(0, 0.33)], 9, 0, -0.12);
              },
              satin,
            );
          });
          m.move({ k: 'open', axis: [0, 1, 0.3], at: [0.36, 0, -0.03], by: -2.2 }, () => {
            m.part(
              'ivory',
              (t) =>
                board(
                  t,
                  hole.map(([x, y]) => [x * 0.96, y * 0.96]),
                  -0.055,
                  0.03,
                  0.008,
                ),
              satin,
            );
            m.part(
              'oat',
              (t) => {
                for (const [x, y] of [
                  [0.1, 0.08],
                  [-0.16, 0.12],
                  [-0.05, -0.18],
                ] as const)
                  board(
                    t,
                    Array.from(
                      { length: 6 },
                      (_, i) => [x + cos(i * 1.05) * 0.03, y + sin(i * 1.05) * 0.03] as P2,
                    ),
                    -0.058,
                    0.004,
                  );
              },
              flat,
            );
          });
        },
      );
      m.place([0.1, -1.4, -1.1], 'watch', 'stand', 180);
    });
  },
});

/** The toaster: it knows when. Nobody has ever caught what it throws. */
export const toaster = piece({
  id: 'in_c222_toaster',
  name: 'Great toaster',
  shelf: 'kitchen',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('tomato'), s: size('Size', 1, 0.6, 1.4, 0.05) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part(o.skin, (t) => soft(t, -0.72, 0.72, 0.1, 1.05, -0.42, 0.42, 0.17), { gloss: 1 });
      m.part(
        'gold',
        (t) => {
          for (const x of [-0.5, 0.5]) for (const z of [-0.26, 0.26]) drum(t, x, z, 0, 0.12, 0.09, 9, 0.02);
          soft(t, -0.62, 0.62, 0.98, 1.075, -0.3, 0.3, 0.04);
          board(t, round(16, 0.17, -0.4, 0.42), -0.46, 0.05, 0.02);
          bx(t, -0.4, 0.43, -0.47, 0.03, 0.13, 0.03, 0.008);
        },
        shiny,
      );
      m.part(
        'ink',
        (t) => {
          for (const z of [-0.14, 0.14]) bx(t, 0, 1.06, z, 1.02, 0.022, 0.15, 0.008);
          bx(t, 0.5, 0.35, -0.425, 0.07, 0.5, 0.02, 0.005);
        },
        satin,
      );
      m.toy(
        {
          name: 'toaster',
          kind: 'once',
          secs: 1.7,
          sound: 'pop',
          says: ['Pop! Two more for the army.', 'Setting six. That’s nearly a tan.', 'Mind your hat.'],
        },
        () => {
          m.move({ k: 'open', way: [0, -0.36, 0] }, () =>
            m.part('gold', (t) => bx(t, 0.5, 0.72, -0.48, 0.2, 0.09, 0.1, 0.03), shiny),
          );
          for (const [z, up] of [
            [-0.14, 0.95],
            [0.14, 1.25],
          ] as const)
            m.move({ k: 'bob', way: [0, up, 0], every: 1.7 }, () => {
              m.part(
                'toast',
                (t) => {
                  soft(t, -0.42, 0.42, 0.55, 1.16, z - 0.055, z + 0.055, 0.05);
                  for (const s of [-1, 1]) egg(t, s * 0.21, 1.16, z, 0.24, 0.13, 0.055, 9, 5);
                },
                matt,
              );
              m.part('bread+', (t) => soft(t, -0.34, 0.34, 0.6, 1.17, z - 0.065, z + 0.065, 0.04), matt);
            });
        },
      );
    });
    m.solid(-0.74 * o.s, 0.74 * o.s, -0.45 * o.s, 0.45 * o.s, 1.1 * o.s);
    m.place([0.2, 0, -0.95], 'cook', 'work', 180);
  },
});

/** Six to a box: the best seats in the house. One is taken, and mustn't be woken. */
export const box = piece({
  id: 'in_c222_box',
  name: 'Egg-box bench',
  shelf: 'seats',
  zero: 'back',
  solid: 'own',
  params: { n: size('How many along', 4, 2, 5, 1), skin: skin('powder') },
  build(o, m) {
    const n = Math.round(o.n);
    const [w, d] = [0.62, 0.66];
    const W = n * w + 0.16;
    m.part(
      o.skin,
      (t) => {
        soft(t, -W / 2, W / 2, 0, 0.36, -d - 0.12, 0, 0.07, true);
        // The lid, folded back.
        soft(t, -W / 2, W / 2, 0.3, 0.98, -0.13, 0.0, 0.06);
        for (let i = 0; i < n; i++) bx(t, (i - (n - 1) / 2) * w, 0.5, -0.12, w * 0.72, 0.38, 0.12, 0.05);
        // The points between the cups.
        for (let i = 0; i <= n; i++)
          for (const z of [-0.12, -d - 0.02])
            lathe(t, [p(0.15, 0.32), p(0.08, 0.5), p(0.05, 0.53), p(0, 0.54)], 8, (i - n / 2) * w, z);
      },
      { gloss: 0.05 },
    );
    m.part(
      `${o.skin}-`,
      (t) => {
        for (let i = 0; i < n; i++) drum(t, (i - (n - 1) / 2) * w, -d / 2 - 0.06, 0.35, 0.4, 0.27, 14, 0.02);
      },
      { gloss: 0.05 },
    );
    // Whoever is asleep in the third.
    m.toy(
      {
        name: 'egg',
        kind: 'once',
        secs: 2,
        sound: 'hum',
        says: ['“Five more minutes.” That’s a hard-boiled one.', 'Shh. It’s not hatched. It’s resting.'],
      },
      () =>
        m.move(
          {
            k: 'swing',
            axis: [0, 0, 1],
            at: [w * (n > 2 ? -0.5 : 0.5), 0.4, -d / 2 - 0.06],
            by: 0.12,
            every: 1,
          },
          () =>
            m.at({ at: [w * (n > 2 ? -0.5 : 0.5), 0.36, -d / 2 - 0.06] }, () => {
              m.part('blush', (t) => egg(t, 0, 0.3, 0, 0.235, 0.32, 0.235, 14, 8), satin);
              m.part(
                'ink',
                (t) => {
                  for (const s of [-1, 1])
                    pipe(
                      t,
                      [
                        v(s * 0.09 - 0.035, 0.36, -0.228),
                        v(s * 0.09, 0.345, -0.236),
                        v(s * 0.09 + 0.035, 0.36, -0.228),
                      ],
                      0.009,
                      4,
                    );
                },
                { casts: false },
              );
              m.part(
                'verdigris',
                (t) => {
                  lathe(t, [p(0.225, 0.42), p(0.2, 0.5), p(0.11, 0.62), p(0, 0.68)], 14);
                  pipe(t, [v(0, 0.64, 0), v(0.13, 0.7, -0.02), v(0.24, 0.56, -0.06)], [0.06, 0.045, 0.02], 6);
                },
                matt,
              );
              m.part(
                'snow',
                (t) => {
                  ball(t, 0.25, 0.52, -0.06, 0.05, 1, 7, 4);
                  lathe(t, [p(0.225, 0.39), p(0.245, 0.42), p(0.215, 0.46)], 14);
                },
                matt,
              );
            }),
        ),
    );
    m.solid(-W / 2, W / 2, -d - 0.12, 0, 0.45);
    for (let i = 0; i < n; i++) {
      if (i === (n > 2 ? n / 2 - 1 : 1)) continue;
      m.place([(i - (n - 1) / 2) * w, 0, -d / 2 - 0.14], i % 2 ? 'eat' : 'rest', 'sit', 0);
    }
  },
});

/** Salt and pepper, taller than whoever is passing. The salt works. */
export const salt = piece({
  id: 'in_c222_salt',
  name: 'Salt and pepper',
  shelf: 'kitchen',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 1.3, 0.7, 1.9, 0.05) },
  build(o, m) {
    const pot = (x: number, z: number, c: string, h: number) => {
      m.part(
        c,
        (t) =>
          lathe(
            t,
            [p(0, 0), p(0.3, 0), p(0.32, 0.05), p(0.22, h * 0.45), p(0.24, h * 0.72), p(0.25, h * 0.76)],
            16,
            x,
            z,
          ),
        shiny,
      );
      m.part(
        'chrome',
        (t) => lathe(t, [p(0.26, h * 0.75), p(0.26, h * 0.86), p(0.18, h * 0.97), p(0, h)], 16, x, z),
        shiny,
      );
    };
    m.toy(
      {
        name: 'salt',
        kind: 'once',
        secs: 2.4,
        sound: 'swish',
        says: ['Shaka shaka. It’s snowing on Tuesday.', 'A pinch. A pinch for a giant.'],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0.36, o.h * 0.2, 0], by: 0.14, every: 0.32 }, () => {
          pot(0.36, 0, 'snow', o.h);
          m.part('ink', (t) =>
            around(6, (c, s) => ball(t, 0.36 + c * 0.1, o.h * 0.985, s * 0.1, 0.018, 1, 5, 3)),
          );
        });
        for (let i = 0; i < 9; i++)
          m.move(
            {
              k: 'flicker',
              at: [0.36 + cos(i * 2.4) * 0.3, o.h + 0.05, sin(i * 2.4) * 0.24],
              by: 0.1,
              rate: 0.7 + (i % 3) * 0.13,
              rise: 0.4,
            },
            () =>
              m.part(
                'snow',
                (t) => ball(t, 0.36 + cos(i * 2.4) * 0.3, o.h + 0.05, sin(i * 2.4) * 0.24, 0.035, 1, 5, 3),
                { casts: false },
              ),
          );
      },
    );
    pot(-0.32, 0.12, 'black', o.h * 0.88);
    m.part('snow', (t) => ball(t, -0.32, o.h * 0.88, 0.12, 0.03, 1, 5, 3));
    m.solidRound(0.36, 0, 0.28, o.h);
    m.solidRound(-0.32, 0.12, 0.28, o.h * 0.88);
  },
});

/** The counter is a slice of toast on its side with the crust still on. A hen runs the till, and says nothing. */
export const counter = piece({
  id: 'in_c222_counter',
  name: 'Breakfast counter',
  shelf: 'shop',
  zero: 'middle',
  solid: 'own',
  params: { w: size('How long', 2.6, 1.8, 3.6, 0.1), skin: skin('verdigris') },
  build(o, m) {
    const k = o.w / 2;
    m.part(o.skin, (t) => soft(t, -k + 0.06, k - 0.06, 0, 0.82, -0.28, 0.28, 0.06, true), satin);
    m.part(
      'snow',
      (t) => {
        const n = Math.round(o.w / 0.36);
        for (let i = 0; i < n; i += 2)
          bx(t, -k + 0.1 + ((i + 0.5) * (o.w - 0.2)) / n, 0.04, -0.27, (o.w - 0.2) / n, 0.76, 0.05, 0.015);
      },
      satin,
    );
    m.part('toast', (t) => soft(t, -k, k, 0.8, 0.96, -0.37, 0.37, 0.07), matt);
    m.part('bread+', (t) => soft(t, -k + 0.07, k - 0.07, 0.86, 0.972, -0.3, 0.3, 0.04), matt);
    m.part(
      'butter',
      (t) => {
        for (const [x, z, s] of [
          [-0.55, 0.05, 0.24],
          [0.1, -0.1, 0.18],
        ] as const)
          bx(t, x, 0.965, z, s, 0.05, s * 0.8, 0.02);
      },
      shiny,
    );
    // Eggs in cups, dressed for the weather.
    for (const [i, c] of (['tomato', 'sunflower', 'blue'] as const).entries())
      m.at({ at: [k - 0.32 - i * 0.34, 0.965, -0.06], scale: 1.25 }, () => {
        m.part(
          c,
          (t) => lathe(t, [p(0, 0), p(0.07, 0), p(0.03, 0.05), p(0.08, 0.1), p(0.09, 0.14), p(0, 0.12)], 12),
          shiny,
        );
        m.part('ivory', (t) => egg(t, 0, 0.19, 0, 0.075, 0.1, 0.075, 10, 6), satin);
        if (i !== 1)
          m.part(
            i ? 'marigold' : 'verdigris',
            (t) => {
              lathe(t, [p(0.082, 0.21), p(0.075, 0.26), p(0.03, 0.31), p(0, 0.315)], 10);
              ball(t, 0, 0.33, 0, 0.028, 1, 6, 4);
            },
            matt,
          );
      });
    m.toy(
      {
        name: 'hen',
        kind: 'once',
        secs: 2.2,
        sound: 'cluck',
        says: ['Bok. (That’s two pounds.)', 'She lays the prices herself.', 'She’s made one. It’s for you.'],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.14, 0], every: 0.4 }, () =>
          m.at({ at: [-k + 0.42, 0.97, 0.02], deg: 14, scale: 1.25 }, () => {
            bird(m, {
              c: 'cream2',
              wing: 'waffle',
              belly: 'snow',
              beak: 'marigold',
              legs: 0.06,
              tail: 0.18,
              neck: 0.05,
              crest: 'tomato',
            });
          }),
        );
        appears(m, [-k + 0.86, 0.97, -0.1], () =>
          m.part('blush', (t) => egg(t, -k + 0.86, 1.06, -0.1, 0.075, 0.095, 0.075, 10, 6), satin),
        );
      },
    );
    m.solid(-k, k, -0.36, 0.36, 0.97);
    m.place([0.15, 0, 0.66], 'serve', 'serve', 0);
    m.place([0.35, 0, -0.95], 'shop', 'stand', 180);
  },
});

/** An egg cup turned over: a table, and two eggs' worth of breakfast. */
export const table = piece({
  id: 'in_c222_table',
  name: 'Egg-cup table',
  shelf: 'tables',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('tomato') },
  build(o, m) {
    m.part(
      o.skin,
      (t) =>
        lathe(
          t,
          [
            p(0, 0),
            p(0.34, 0),
            p(0.35, 0.05),
            p(0.12, 0.2),
            p(0.13, 0.32),
            p(0.46, 0.6),
            p(0.52, 0.68),
            p(0.52, 0.74),
            p(0, 0.74),
          ],
          20,
        ),
      shiny,
    );
    m.part(
      'snow',
      (t) => {
        around(10, (c, s) => ball(t, c * 0.51, 0.66, s * 0.51, 0.05, 1, 6, 4));
      },
      shiny,
    );
    // An egg with a light on inside.
    m.at({ at: [0.14, 0.74, -0.06], scale: 1.5 }, () => {
      m.part(
        'gold',
        (t) => lathe(t, [p(0, 0), p(0.07, 0), p(0.03, 0.05), p(0.08, 0.1), p(0.09, 0.14), p(0, 0.12)], 12),
        shiny,
      );
      m.toy(
        { name: 'egg lamp', sound: 'click', dusk: true, says: ['Somebody’s in. The light’s on.'] },
        () => {
          m.part('bulb', (t) => egg(t, 0, 0.21, 0, 0.085, 0.115, 0.085, 11, 7), { glow: 0.85, casts: false });
          m.lamp([0, 0.32, 0], 'bulb', 1.2, 3.4);
        },
      );
    });
    m.at({ at: [-0.2, 0.74, 0.08], scale: 1.15 }, () => {
      m.part('snow', (t) => drum(t, 0, 0, 0, 0.02, 0.17, 14, 0.006), shiny);
      m.part('milk', (t) => drum(t, 0, 0, 0.02, 0.035, 0.12, 10, 0.008), shiny);
      m.part('sunflower', (t) => egg(t, 0.02, 0.04, 0, 0.055, 0.03, 0.055, 9, 4), shiny);
    });
    for (const a of [-1, 1]) {
      const x = a * 0.86;
      m.part('sunflower', (t) => drum(t, x, 0.02, 0.36, 0.46, 0.21, 14, 0.04), satin);
      m.part(
        'metal',
        (t) => {
          rod(t, v(x, 0, 0.02), v(x, 0.38, 0.02), 0.045, 7);
          drum(t, x, 0.02, 0, 0.04, 0.18, 12, 0.015);
        },
        shiny,
      );
      m.solidRound(x, 0.02, 0.2, 0.46);
      m.place([x, 0, 0.02], 'eat', 'sit', a * 90);
    }
    m.solidRound(0, 0, 0.48, 0.74);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C222',
  name: 'Egg in its cup',
  w: 10,
  d: 8.4,
  h: 4,
  shape: 'round',
  floor: 'carpet',
  paper: 'half',
  paint: {
    floor: 'powder',
    floor2: 'powder',
    wall: 'ivory',
    wall2: 'verdigris',
    trim: 'snow',
    metal: 'gold',
    one: 'verdigris',
    two: 'tomato',
    three: 'sunflower',
  },
  dim: 0.3,
  says: [
    'How do you like your eggs? You’re standing in one.',
    'Mind the yolk. No, the other yolk.',
    'We don’t do omelettes. Not in here. Not out loud.',
    'It’s draughty by the crack.',
    'Soldiers! Butter arms!',
    'If it starts to boil, we go home early.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.5, h: 2.6, top: 'round', glass: true, c: 'verdigris' },
    { kind: 'window', wall: 1, along: 0, w: 1, h: 1.2, up: 1.4, top: 'round' },
    { kind: 'window', wall: 13, along: 0, w: 1, h: 1.2, up: 1.4, top: 'round' },
    { kind: 'window', wall: 5, along: 0, w: 1.15, h: 1.15, up: 1.75, top: 'round' },
    { kind: 'window', wall: 9, along: 0, w: 1.15, h: 1.15, up: 1.75, top: 'round' },
    { kind: 'window', wall: 11, along: 0, w: 1.15, h: 1.15, up: 1.75, top: 'round' },
  ],
  pieces: [
    { p: 'in_c222_yolk', at: [0.2, 0, -0.15], deg: 0, o: { r: 1.2 } },
    { p: 'in_c222_spoon', at: [0.6, 0, 0.6], deg: 12 },
    { p: 'in_c222_crack', wall: [7, 0.15, 2.35] },
    { p: 'in_c222_counter', at: [-2.95, 0, 1.6], deg: 38 },
    { p: 'in_c222_box', wall: [9, 0], o: { n: 3 } },
    { p: 'in_c222_guard', at: [1.6, 0, 2.9], deg: 12 },
    { p: 'in_c222_guard', at: [-1.65, 0, 2.95], deg: 10 },
    { p: 'in_c222_salt', at: [4.05, 0, -0.75], deg: 60 },
    { p: 'in_c222_toaster', at: [-0.1, 0, 3.0], deg: 6 },
    { p: 'in_c222_table', at: [2.55, 0, -2.0], deg: 18, o: { skin: 'tomato' } },
    { p: 'in_c222_table', at: [-2.95, 0, -1.5], deg: -24, o: { skin: 'blue' } },
  ],
};
export default room;
