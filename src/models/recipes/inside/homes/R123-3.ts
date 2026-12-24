import type { RoomRecipe } from '../../../../inside/recipe';
import { count, piece, size, skin, yes } from '../../../../inside/furniture';
import {
  ball,
  bend,
  board,
  box,
  cos,
  drum,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  v,
  type Tris,
} from '../../../../inside/shapes';
import {
  shiny,
  satin,
  matt,
  flat,
  rod,
  disc,
  laidOut,
  ring,
  blot,
  lamp,
  eyes,
  flower,
  sheet,
} from './_terraces';

/** The tree was here first. There's a flat in it, and it's got a better letter box than ours. */
export const tree = piece({
  id: 'in_r123_3_tree',
  name: 'Tree with a flat in it',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 3.4, 2.2, 6, 0.05), skin: skin('umber') },
  build(o, m) {
    const h = o.h;
    m.solidRound(0, 0, 0.62, h);
    m.part(
      o.skin,
      (t) => {
        lathe(
          t,
          [
            p(0, 0),
            p(0.86, 0),
            p(0.62, 0.16),
            p(0.5, 0.5),
            p(0.44, 1.2),
            p(0.46, h * 0.68),
            p(0.56, h * 0.82),
            p(0, h * 0.86),
          ],
          13,
        );
        for (let i = 0; i < 6; i++) {
          const a = i * 1.047 + 0.3;
          pipe(
            t,
            [
              v(cos(a) * 0.42, 0.34, sin(a) * 0.42),
              v(cos(a) * 0.8, 0.1, sin(a) * 0.8),
              v(cos(a) * 1.12, 0.0, sin(a) * 1.12),
            ],
            [0.16, 0.12, 0.03],
            7,
          );
        }
        for (const [a, l, y] of [
          [2.6, 1.7, 0.6],
          [0.5, 1.75, 0.55],
          [1.6, 1.2, 0.7],
          [3.6, 1.2, 0.72],
          [-0.3, 1.25, 0.72],
        ] as const)
          pipe(
            t,
            [
              v(cos(a) * 0.3, h * y, sin(a) * 0.3),
              v(cos(a) * l * 0.65, h * (y + 0.16), sin(a) * l * 0.65),
              v(cos(a) * l, h * (y + 0.32), sin(a) * l),
            ],
            [0.2, 0.13, 0.05],
            8,
          );
      },
      { gloss: 0, crease: 24 },
    );
    m.part(
      `${o.skin}-`,
      (t) => {
        for (let i = 0; i < 9; i++) {
          const a = i * 0.7 + 0.35;
          if (cos(a) * 0 + sin(a) < -0.35) continue;
          rod(
            t,
            v(cos(a) * 0.5, 0.5, sin(a) * 0.5),
            v(cos(a) * 0.455, 1.2 + (i % 3) * 0.4, sin(a) * 0.455),
            0.018,
            4,
          );
        }
      },
      flat,
    );
    for (const [c, k] of [
      ['leaf', 0],
      ['meadow', 1],
      ['leaf-', 2],
    ] as const)
      m.part(
        c,
        (t) => {
          for (let i = k; i < 15; i += 3) {
            const a = i * 2.4;
            const r = 0.5 + (i % 5) * 0.36;
            ball(
              t,
              cos(a) * r,
              h * 0.93 + ((i * 7) % 5) * 0.05,
              sin(a) * r * 0.8,
              0.44 - (i % 4) * 0.05,
              0.6,
              9,
              5,
            );
          }
        },
        { gloss: 0, crease: 20 },
      );
    // The flat: ground floor right.
    m.at({ at: [0, 0, -0.5] }, () => {
      m.part(
        'tomato',
        (t) =>
          board(
            t,
            [
              p(-0.15, 0.13),
              p(0.15, 0.13),
              ...Array.from({ length: 9 }, (_, i) =>
                p(cos((i * Math.PI) / 8) * 0.15, 0.42 + sin((i * Math.PI) / 8) * 0.15),
              ),
            ],
            -0.075,
            0.12,
            0.012,
          ),
        satin,
      );
      m.part(
        'cream2',
        (t) => {
          pipe(
            t,
            [
              v(-0.17, 0.13, -0.05),
              v(-0.17, 0.42, -0.05),
              ...Array.from({ length: 7 }, (_, i) =>
                v(-cos((i * Math.PI) / 6) * 0.17, 0.42 + sin((i * Math.PI) / 6) * 0.17, -0.05),
              ),
              v(0.17, 0.13, -0.05),
            ],
            0.026,
            6,
          );
          soft(t, -0.24, 0.24, 0.08, 0.13, -0.3, 0.05, 0.015);
        },
        satin,
      );
      m.part(
        'brass',
        (t) => {
          ball(t, 0.09, 0.34, -0.095, 0.02, 1, 6, 4);
          box(t, -0.06, 0.06, 0.24, 0.27, -0.09, -0.07);
        },
        shiny,
      );
      for (const [x, y, r] of [
        [-0.02, 0.98, 0.11],
        [0.2, 1.36, 0.085],
        [-0.2, 1.42, 0.08],
      ] as const) {
        m.part('cream2', (t) => board(t, round(14, r + 0.035, x, y), 0.02, 0.09, 0.01), satin);
        m.part('butter', (t) => board(t, round(12, r, x, y), 0.008, 0.03), { glow: 0.95, casts: false });
        m.part(
          'cream2',
          (t) => {
            box(t, x - 0.01, x + 0.01, y - r, y + r, 0.0, 0.01);
            box(t, x - r, x + r, y - 0.01, y + 0.01, 0.0, 0.01);
          },
          flat,
        );
      }
      m.part(
        'verdigris',
        (t) => {
          soft(t, -0.16, 0.12, 0.79, 0.86, -0.06, 0.1, 0.015);
        },
        satin,
      );
      m.part(
        'flamingo',
        (t) => {
          for (let i = 0; i < 5; i++) ball(t, -0.12 + i * 0.05, 0.88, -0.01, 0.03, 1, 5, 3);
        },
        matt,
      );
      m.part(
        'blue',
        (t) => {
          soft(t, 0.24, 0.4, 0.36, 0.5, -0.13, 0.0, 0.03);
        },
        satin,
      );
      m.part(
        'snow',
        (t) => {
          box(t, 0.28, 0.36, 0.44, 0.455, -0.134, -0.12);
        },
        flat,
      );
    });
    m.lamp([0, 1, -0.95], 'butter', 0.9, 3);
    m.toy(
      {
        name: 'squirrel',
        kind: 'once',
        secs: 2.4,
        sound: 'squeak',
        says: [
          '“If it’s about the acorns, I’ve never seen them.”',
          '“We’ve got FOUR rooms.”',
          '“Could you keep it down? Some of us hibernate.”',
          '“You’ve got our post again.”',
        ],
      },
      () =>
        m.move({ k: 'open', way: [-0.34, 0, -0.1], time: 0.22 }, () =>
          m.at({ at: [-0.36, 0.13, -0.5], deg: 12 }, () => {
            m.part(
              'ginger',
              (t) => {
                lathe(t, [p(0, 0), p(0.1, 0.02), p(0.12, 0.12), p(0.075, 0.25), p(0, 0.27)], 11);
                ball(t, 0, 0.33, -0.02, 0.095, 0.95, 11, 6);
                for (const s of [-1, 1]) {
                  lathe(t, [p(0.03, 0.4), p(0, 0.49)], 4, s * 0.05, -0.01);
                  pipe(t, [v(s * 0.08, 0.2, -0.03), v(s * 0.07, 0.17, -0.13)], 0.026, 6);
                }
                pipe(
                  t,
                  bend([0, 0.05, 0.08], [0, 0.16, 0.34], [0, 0.5, 0.17], 6),
                  [0.04, 0.075, 0.1, 0.11, 0.11, 0.09, 0.03],
                  9,
                );
              },
              matt,
            );
            m.part(
              'cream2',
              (t) => {
                ball(t, 0, 0.13, -0.065, 0.075, 1.2, 9, 5);
                ball(t, 0, 0.3, -0.09, 0.045, 0.8, 7, 4);
              },
              matt,
            );
            eyes(m, 0, 0.355, -0.1, 0.045, 0.02);
            m.part(
              'verdigris',
              (t) => {
                lathe(t, [p(0.1, 0.22), p(0.11, 0.25), p(0.08, 0.27)], 11);
              },
              matt,
            );
            m.part('chestnut', (t) => ball(t, 0, 0.17, -0.16, 0.05, 1.15, 8, 5), shiny);
            m.part('umber', (t) => lathe(t, [p(0.058, 0.19), p(0.03, 0.235), p(0, 0.24)], 9, 0, -0.16), matt);
          }),
        ),
    );
  },
});

/** Sit down. It's ninety years old. It's had worse. */
export const stump = piece({
  id: 'in_r123_3_stump',
  name: 'Stump to sit on',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: {
    r: size('How big', 0.3, 0.2, 0.8, 0.02),
    h: size('Height', 0.44, 0.2, 1, 0.02),
    moss: yes('Moss', true),
  },
  build(o, m) {
    const { r, h } = o;
    m.solidRound(0, 0, r, h);
    m.part(
      'umber',
      (t) => {
        lathe(t, [p(0, 0), p(r * 1.25, 0), p(r * 1.02, h * 0.3), p(r, h), p(r * 0.86, h)], 13);
      },
      { gloss: 0, crease: 24 },
    );
    m.part('birch', (t) => disc(t, 0, h + 0.002, 0, r * 0.93, 18), flat);
    m.part(
      'crust',
      (t) => {
        for (const k of [0.75, 0.5, 0.25]) ring(t, 0, h + 0.005, 0, r * k - 0.012, r * k + 0.006, 18);
      },
      flat,
    );
    if (o.moss)
      m.part(
        'moss',
        (t) => {
          ball(t, r * 0.75, h * 0.6, -r * 0.55, r * 0.35, 0.8, 7, 4);
          ball(t, -r * 0.8, h * 0.25, -r * 0.5, r * 0.4, 0.7, 7, 4);
        },
        matt,
      );
    m.place([0, h, 0], 'rest', 'sit');
  },
});

/** Who? Seven. Seven who? */
export const owl = piece({
  id: 'in_r123_3_owl',
  name: 'Owl alarm clock',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Up to the perch', 1.3, 0.5, 2.4, 0.05) },
  build(o, m) {
    const h = o.h;
    m.solidRound(0, 0, 0.22, h + 0.6);
    m.part(
      'umber',
      (t) => {
        lathe(t, [p(0, 0), p(0.22, 0), p(0.1, 0.1), p(0, 0.12)], 10);
        pipe(t, [v(0, 0, 0), v(0.03, h * 0.5, 0.02), v(0, h, 0)], [0.07, 0.055, 0.05], 8);
        pipe(t, [v(-0.34, h + 0.02, 0), v(0, h, 0), v(0.36, h + 0.04, 0)], [0.035, 0.05, 0.03], 7);
      },
      { gloss: 0, crease: 24 },
    );
    m.part(
      'meadow',
      (t) => {
        for (const [x, y] of [
          [-0.36, h + 0.08],
          [0.38, h + 0.1],
        ] as const)
          sheet(t, [v(x, y - 0.06, 0), v(x + 0.07, y, -0.03), v(x, y + 0.09, 0), v(x - 0.07, y, 0.03)]);
      },
      flat,
    );
    m.toy(
      {
        name: 'owl',
        kind: 'once',
        secs: 2.8,
        sound: 'ring',
        says: [
          'Twit-twoo! It’s to-whit o’clock.',
          '“WHO set me for six?”',
          'Rrring! …He’s been up all night anyway.',
          'Snooze is under the left wing.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, h, 0], by: 0.14, every: 0.22 }, () =>
          m.at({ at: [0, h + 0.04, 0] }, () => {
            m.part(
              'chestnut',
              (t) => {
                lathe(
                  t,
                  [p(0, 0), p(0.14, 0.01), p(0.22, 0.16), p(0.21, 0.38), p(0.15, 0.52), p(0, 0.55)],
                  14,
                );
                for (const s of [-1, 1]) {
                  lathe(t, [p(0.05, 0.48), p(0, 0.65)], 4, s * 0.12, -0.02);
                  pipe(
                    t,
                    [v(s * 0.2, 0.38, 0.02), v(s * 0.26, 0.2, 0.02), v(s * 0.18, 0.05, 0.04)],
                    [0.05, 0.075, 0.02],
                    7,
                  );
                }
              },
              matt,
            );
            m.part(
              'biscuit',
              (t) => {
                const q: Tris = [];
                ball(q, 0, 0, 0, 0.16, 1.1, 11, 6);
                for (let i = 0; i < q.length; i += 3) t.push(q[i]!, q[i + 1]! + 0.17, q[i + 2]! * 0.5 - 0.15);
              },
              matt,
            );
            m.part(
              'snow',
              (t) => {
                for (const s of [-1, 1]) board(t, round(16, 0.1, s * 0.095, 0.4), -0.225, 0.05, 0.012);
              },
              satin,
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1])
                  for (let i = 0; i < 4; i++) {
                    const a = i * 1.5708;
                    ball(t, s * 0.095 + cos(a) * 0.078, 0.4 + sin(a) * 0.078, -0.235, 0.008, 1, 4, 3);
                  }
              },
              flat,
            );
            for (const s of [-1, 1]) {
              m.move(
                { k: 'hand', axis: [0, 0, 1], at: [s * 0.095, 0.4, 0], of: 'hour' },
                () =>
                  m.part(
                    'ink',
                    (t) => rod(t, v(s * 0.095, 0.4, -0.24), v(s * 0.095, 0.45, -0.24), 0.012, 4),
                    flat,
                  ),
                false,
              );
              m.move(
                { k: 'hand', axis: [0, 0, 1], at: [s * 0.095, 0.4, 0], of: 'minute' },
                () =>
                  m.part(
                    'ink',
                    (t) => rod(t, v(s * 0.095, 0.4, -0.245), v(s * 0.095, 0.47, -0.245), 0.008, 4),
                    flat,
                  ),
                false,
              );
            }
            m.part(
              'amber',
              (t) => {
                pipe(t, [v(0, 0.36, -0.2), v(0, 0.3, -0.27)], [0.035, 0.005], 6);
              },
              satin,
            );
            m.part(
              'brass',
              (t) => {
                for (const s of [-1, 1]) {
                  ball(t, s * 0.075, 0.62, 0.0, 0.065, 0.75, 9, 5);
                }
                rod(t, v(0, 0.55, 0), v(0, 0.68, 0), 0.014, 5);
              },
              shiny,
            );
          }),
        ),
    );
  },
});

/** They come up overnight. The red ones are for sitting under. */
export const mushrooms = piece({
  id: 'in_r123_3_mushrooms',
  name: 'Mushrooms with a light on',
  shelf: 'lights',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 1.1, 0.4, 2.2, 0.05), skin: skin('tomato') },
  build(o, m) {
    const h = o.h;
    m.solidRound(0, 0, 0.2, h);
    const hat = (t: Tris, x: number, z: number, y: number, r: number) =>
      lathe(
        t,
        [
          p(r * 0.94, y - r * 0.08),
          p(r, y),
          p(r * 0.86, y + r * 0.34),
          p(r * 0.5, y + r * 0.6),
          p(0, y + r * 0.7),
        ],
        16,
        x,
        z,
      );
    const all = [
      [0, 0, h, 0.42],
      [0.4, -0.16, h * 0.52, 0.24],
      [-0.34, -0.22, h * 0.34, 0.18],
    ] as const;
    m.part(
      'cream2',
      (t) => {
        for (const [x, z, y, r] of all)
          lathe(t, [p(0, 0), p(r * 0.4, 0), p(r * 0.26, y * 0.5), p(r * 0.3, y), p(0, y)], 10, x, z);
      },
      matt,
    );
    lamp(
      m,
      {
        name: 'mushroom lamp',
        at: [0, h - 0.1, -0.5],
        c: 'amber',
        power: 1.5,
        reach: 5,
        says: [
          'Click. Don’t eat that one, it’s sixty watts.',
          'It came up on Tuesday with the light already on.',
        ],
      },
      () => {
        m.part(
          'butter',
          (t) => {
            for (const [x, z, y, r] of all)
              lathe(t, [p(0, y - r * 0.02), p(r * 0.94, y - r * 0.08)], 16, x, z);
          },
          { glow: 1, casts: false },
        );
        m.part(
          o.skin,
          (t) => {
            for (const [x, z, y, r] of all) hat(t, x, z, y, r);
          },
          { gloss: 0.7, glow: 0.25, casts: false },
        );
        m.part(
          'snow',
          (t) => {
            for (const [x, z, y, r] of all)
              for (let i = 0; i < 6; i++) {
                const a = i * 2.4;
                const k = 0.25 + (i % 3) * 0.28;
                const up = k < 0.5 ? 0.6 - k * 0.2 : 0.34 + (0.86 - k) * 0.7;
                ball(t, x + cos(a) * r * k, y + r * up, z + sin(a) * r * k, r * 0.12, 0.6, 7, 4);
              }
          },
          { glow: 0.3, casts: false },
        );
      },
    );
  },
});

/** Two acorns that light up. The squirrel has asked about them. */
export const acorns = piece({
  id: 'in_r123_3_acorns',
  name: 'Acorn lamps',
  shelf: 'lights',
  zero: 'wall',
  params: {},
  build(_o, m) {
    m.part(
      'umber',
      (t) => {
        pipe(t, bend([0, 0.24, 0], [0, 0.42, -0.2], [0.02, 0.24, -0.34], 5), 0.026, 6);
        pipe(t, [v(0, 0.33, -0.12), v(-0.14, 0.34, -0.2), v(-0.2, 0.18, -0.24)], 0.02, 5);
      },
      matt,
    );
    lamp(
      m,
      {
        name: 'acorn lamps',
        at: [0, -0.1, -0.6],
        c: 'flame',
        power: 1.35,
        reach: 4.8,
        says: ['Click.', '“Are those… are those ACORNS?” (Somebody’s at the letter box.)'],
      },
      () =>
        m.part(
          'amber',
          (t) => {
            for (const [x, y, z, k] of [
              [0.02, 0.12, -0.34, 1],
              [-0.2, 0.08, -0.24, 0.8],
            ] as const)
              lathe(
                t,
                [
                  p(0, y - 0.26 * k),
                  p(0.04 * k, y - 0.2 * k),
                  p(0.1 * k, y - 0.1 * k),
                  p(0.11 * k, y),
                  p(0, y),
                ],
                12,
                x,
                z,
              );
          },
          { glow: 0.85, casts: false },
        ),
    );
    m.part(
      'chestnut',
      (t) => {
        for (const [x, y, z, k] of [
          [0.02, 0.12, -0.34, 1],
          [-0.2, 0.08, -0.24, 0.8],
        ] as const)
          lathe(
            t,
            [
              p(0.11 * k, y - 0.02),
              p(0.13 * k, y + 0.0),
              p(0.11 * k, y + 0.07 * k),
              p(0.05 * k, y + 0.12 * k),
              p(0, y + 0.12 * k),
            ],
            12,
            x,
            z,
          );
      },
      matt,
    );
    m.part(
      'meadow',
      (t) => {
        for (const [x, y, z, s] of [
          [0.06, 0.36, -0.14, 1],
          [-0.08, 0.38, -0.1, -1],
        ] as const)
          sheet(t, [
            v(x, y, z),
            v(x + s * 0.1, y + 0.1, z - 0.03),
            v(x + s * 0.24, y + 0.08, z - 0.05),
            v(x + s * 0.1, y, z - 0.06),
          ]);
      },
      flat,
    );
  },
});

/** He only came in to get warm. He's been very good about the coats. */
export const deer = piece({
  id: 'in_r123_3_deer',
  name: 'Deer with the coats on',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('ginger') },
  build(o, m) {
    m.solid(-0.28, 0.28, -0.6, 0.55, 1.4);
    m.part(
      o.skin,
      (t) => {
        pipe(t, [v(0, 0.9, 0.5), v(0, 0.92, 0.1), v(0, 0.94, -0.34)], [0.2, 0.24, 0.21], 12);
        pipe(t, [v(0, 0.98, -0.36), v(0, 1.34, -0.5)], [0.17, 0.12], 10);
        for (const x of [-0.13, 0.13])
          for (const z of [-0.38, 0.42])
            pipe(t, [v(x, 0.82, z), v(x * 1.05, 0.42, z), v(x, 0.05, z)], [0.09, 0.05, 0.042], 8);
      },
      matt,
    );
    m.part(
      'ink',
      (t) => {
        for (const x of [-0.13, 0.13]) for (const z of [-0.38, 0.42]) drum(t, x, z, 0, 0.07, 0.052, 8);
      },
      satin,
    );
    m.part(
      'cream2',
      (t) => {
        for (let i = 0; i < 9; i++) {
          const s = i % 2 ? 1 : -1;
          const z = 0.42 - i * 0.075;
          ball(t, s * 0.14, 1.08 - (i % 3) * 0.03, z, 0.034, 0.6, 6, 3);
        }
        ball(t, 0, 0.98, 0.7, 0.085, 1.1, 8, 5);
      },
      matt,
    );
    m.toy(
      {
        name: 'deer',
        kind: 'once',
        secs: 2.4,
        sound: 'pop',
        says: [
          '“May I take your coat?”',
          '“The blue one’s been here since autumn.”',
          '“I’m not a stand. I’m STANDING.”',
          '“Is that tree new?”',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 1.3, -0.48], by: 0.13, every: 0.9 }, () => {
          m.part(
            o.skin,
            (t) => {
              ball(t, 0, 1.47, -0.54, 0.165, 0.98, 12, 7);
              pipe(t, [v(0, 1.45, -0.62), v(0, 1.39, -0.8)], [0.12, 0.08], 9);
              for (const s of [-1, 1])
                pipe(
                  t,
                  [v(s * 0.13, 1.55, -0.5), v(s * 0.28, 1.6, -0.5), v(s * 0.36, 1.57, -0.5)],
                  [0.04, 0.07, 0.01],
                  6,
                );
            },
            matt,
          );
          m.part('tomato', (t) => ball(t, 0, 1.41, -0.89, 0.045, 0.9, 8, 5), shiny);
          eyes(m, 0, 1.51, -0.67, 0.085, 0.034);
          m.part(
            'umber',
            (t) => {
              for (const s of [-1, 1]) {
                pipe(
                  t,
                  [v(s * 0.07, 1.6, -0.48), v(s * 0.2, 1.86, -0.44), v(s * 0.17, 2.14, -0.42)],
                  [0.035, 0.03, 0.012],
                  6,
                );
                pipe(t, [v(s * 0.15, 1.76, -0.45), v(s * 0.36, 1.92, -0.48)], [0.026, 0.012], 5);
                pipe(t, [v(s * 0.2, 1.9, -0.44), v(s * 0.36, 2.1, -0.4)], [0.024, 0.011], 5);
              }
            },
            matt,
          );
          m.part(
            'tomato',
            (t) => {
              lathe(t, [p(0.13, 2.02), p(0.15, 2.06), p(0.1, 2.18), p(0, 2.22)], 11, 0.17, -0.42);
            },
            matt,
          );
          m.part(
            'snow',
            (t) => {
              ball(t, 0.17, 2.25, -0.42, 0.05, 1, 7, 4);
            },
            matt,
          );
          m.part(
            'verdigris',
            (t) => {
              pipe(
                t,
                [v(-0.34, 2.02, -0.42), v(-0.37, 1.78, -0.45), v(-0.35, 1.5, -0.46)],
                [0.05, 0.055, 0.06],
                7,
              );
            },
            matt,
          );
          m.part(
            'cream2',
            (t) => {
              for (const y of [1.56, 1.68]) drum(t, -0.355, -0.46, y, y + 0.05, 0.066, 8);
            },
            matt,
          );
        }),
    );
    m.part(
      'denim',
      (t) => {
        pipe(
          t,
          [
            v(-0.26, 0.84, 0.12),
            v(-0.17, 1.12, 0.1),
            v(0, 1.2, 0.1),
            v(0.17, 1.12, 0.1),
            v(0.26, 0.84, 0.12),
          ],
          [0.03, 0.05, 0.05, 0.05, 0.03],
          6,
        );
        soft(t, 0.21, 0.29, 0.55, 1.05, -0.1, 0.32, 0.03);
        soft(t, -0.29, -0.21, 0.6, 1.05, -0.1, 0.32, 0.03);
        soft(t, -0.24, 0.24, 1.08, 1.2, -0.1, 0.32, 0.05);
      },
      matt,
    );
  },
});

/** A bit of the forest floor. It's been hoovered. */
export const moss = piece({
  id: 'in_r123_3_moss',
  name: 'Moss for a rug',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How big', 1.9, 0.6, 3.5, 0.1) },
  build(o, m) {
    m.part('moss', (t) => laidOut(t, blot(o.r, 0, 0, 2, 34, 0.72), 0.009), flat);
    m.part(
      'meadow-',
      (t) => {
        for (const [x, z, r, s] of [
          [-0.5, 0.15, 0.32, 4],
          [0.45, -0.25, 0.4, 7],
          [0.1, 0.4, 0.22, 3],
        ] as const)
          laidOut(t, blot(r * o.r, x * o.r, z * o.r, s, 16, 0.75), 0.011);
      },
      flat,
    );
    m.part(
      'amber',
      (t) => {
        for (let i = 0; i < 12; i++) {
          const a = i * 2.4;
          const d = o.r * (0.25 + (i % 4) * 0.19);
          const [x, z] = [cos(a) * d, sin(a) * d * 0.7];
          laidOut(t, [p(x - 0.07, z), p(x, z - 0.035), p(x + 0.08, z), p(x, z + 0.035)], 0.014);
        }
      },
      flat,
    );
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 8; i++) {
          const a = i * 2.4 + 1;
          const d = o.r * (0.3 + (i % 3) * 0.22);
          laidOut(t, flower(5, 0.045, cos(a) * d, sin(a) * d * 0.7), 0.015);
        }
      },
      flat,
    );
  },
});

/** Other people's trees, painted on, as far as the skirting board goes. */
export const birches = piece({
  id: 'in_r123_3_birches',
  name: 'Birches along the wall',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 4, 1, 10, 0.1),
    h: size('Height', 3.4, 2, 5, 0.05),
    of: count('Which', 0, 0, 6),
  },
  build(o, m) {
    const n = Math.max(2, Math.round(o.w / 0.62));
    const x = (i: number) => -o.w / 2 + ((i + 0.5) * o.w) / n + ((((i + o.of) * 0.37) % 1) - 0.5) * 0.3;
    m.part(
      'sage',
      (t) => {
        for (let i = 0; i < n; i++)
          if ((i + o.of) % 3 === 2) {
            const r = 0.07;
            board(
              t,
              [p(x(i) - r, 0), p(x(i) + r, 0), p(x(i) + r * 0.7, o.h), p(x(i) - r * 0.7, o.h)],
              -0.012,
              0.01,
            );
          }
      },
      flat,
    );
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < n; i++)
          if ((i + o.of) % 3 !== 2) {
            const r = 0.085 + (i % 2) * 0.02;
            board(
              t,
              [p(x(i) - r, 0), p(x(i) + r, 0), p(x(i) + r * 0.75, o.h), p(x(i) - r * 0.75, o.h)],
              -0.024,
              0.02,
            );
          }
      },
      flat,
    );
    m.part(
      'gunmetal',
      (t) => {
        for (let i = 0; i < n; i++)
          if ((i + o.of) % 3 !== 2)
            for (let k = 0; k < 5; k++) {
              const s = (k + i) % 2 ? 1 : -1;
              const y = 0.35 + k * 0.62 + (i % 3) * 0.13;
              board(
                t,
                [p(x(i) + s * 0.08, y), p(x(i) + s * 0.01, y + 0.02), p(x(i) + s * 0.08, y + 0.055)],
                -0.028,
                0.006,
              );
            }
      },
      flat,
    );
  },
});

/** The forest flats. They were going to take the tree out, and then they met the people in it. */
const room: RoomRecipe = {
  v: 1,
  id: 'R123-3',
  name: 'Forest flats',
  w: 9.4,
  d: 6.4,
  h: 3.5,
  yaw: -0.22,
  floor: 'boards',
  dim: 0.42,
  paint: { floor: 'larch', floor2: 'birch', wood: 'oak', trim: 'larch', wall: 'mintice' },
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.9, h: 2.4, c: 'oak' },
    { kind: 'window', wall: 'back', along: -2.75, w: 1.7, h: 1.6, up: 1.0, bars: 'middle' },
    { kind: 'window', wall: 'back', along: 2.7, w: 1.7, h: 1.6, up: 1.0, bars: 'middle' },
    { kind: 'window', wall: 'right', along: -0.8, w: 1.3, h: 1.5, up: 1.1, bars: 'middle' },
  ],
  pieces: [
    { p: 'in_r123_3_birches', wall: ['back', 0, 0], o: { w: 3.5, of: 1 } },
    { p: 'in_r123_3_birches', wall: ['back', -4.15, 0], o: { w: 1, of: 2 } },
    { p: 'in_r123_3_birches', wall: ['back', 4.1, 0], o: { w: 1, of: 0 } },
    { p: 'in_r123_3_birches', wall: ['right', 1.5, 0], o: { w: 3, of: 3 } },
    { p: 'in_r123_3_birches', wall: ['left', 0, 0], o: { w: 6, of: 4 } },
    { p: 'in_r123_3_tree', at: [-0.35, 0, 1.55], o: { h: 3.4 } },
    { p: 'in_r123_3_moss', at: [-0.2, 0, 0.15], o: { r: 1.9 } },
    { p: 'in_r123_3_stump', at: [1.05, 0, 0.1], o: { r: 0.3 } },
    { p: 'in_r123_3_stump', at: [-1.4, 0, 0.35], o: { r: 0.32, h: 0.48 } },
    { p: 'in_r123_3_owl', at: [-2.35, 0, 2.55], deg: -12, o: { h: 1.15 } },
    { p: 'in_r123_3_mushrooms', at: [-3.95, 0, 2.4], o: { h: 1.25 } },
    { p: 'in_r123_3_mushrooms', at: [1.7, 0, 2.55], o: { h: 1.0, skin: 'coral' } },
    { p: 'in_r123_3_deer', at: [1.6, 0, -1.65], deg: -65 },
    { p: 'in_counter', wall: ['right', 0.75], o: { w: 2, skin: 'moss', has: 'both', top: 'birch' } },
    { p: 'in_r123_3_acorns', wall: ['right', 0, 2.0] },
    { p: 'in_r123_3_acorns', wall: ['left', -1.0, 2.0] },
    { nook: 'pet', at: [-0.9, 0, -1.9], deg: -20 },
    { nook: 'table', at: [-2.35, 0, -1.45] },
    {
      p: 'in_bed',
      wall: ['left', 1.55],
      o: { w: 1.6, l: 1.95, quilt: 'moss', pattern: 'patch', head: 'round', skin: 'umber' },
    },
    { nook: 'bed', wall: ['left', -0.45] },
    { p: 'in_doormat', at: [0, 0, -2.8], o: { skin: 'moss' } },
  ],
};
export default room;
