import { count, piece, size } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  facing,
  lathe,
  p,
  type P2,
  pipe,
  prismY,
  round,
  sin,
  soft,
  star,
  v,
  type V3,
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
  mat,
  matt,
  plate,
  rod,
  satin,
  shiny,
  SIDES,
  smile,
  splat,
  warp,
} from './_shed';

/** The seed lab: one of them took. It's through the roof, and somebody up there has noticed. */

/** The beanstalk, and whose foot that is. */
export const beanstalk = piece({
  id: 'in_i023_3_beanstalk',
  name: 'Beanstalk, and who’s coming down it',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Up to', 4.6, 2.5, 7, 0.1) },
  build(o, m) {
    const h = o.h;
    m.part(
      'terracotta',
      (t) =>
        lathe(
          t,
          [p(0, 0), p(0.62, 0), p(0.78, 0.5), p(0.86, 0.5), p(0.86, 0.66), p(0.72, 0.66), p(0, 0.58)],
          22,
        ),
      satin,
    );
    m.part('cocoa', (t) => disc(t, 0, 0.6, 0, 0.72, 20), matt);
    const way = (k: number, turn: number): V3 =>
      v(cos(k * 9 + turn) * (0.2 - k * 0.05), 0.5 + k * (h - 0.5), sin(k * 9 + turn) * (0.2 - k * 0.05));
    m.toy(
      {
        name: 'beanstalk',
        kind: 'once',
        secs: 5,
        sound: 'thump',
        says: [
          'FEE. FI. FO. “Mind your heads, love, I’m coming down.”',
          'He’s only after his seeds back. And a hen.',
          'Size ninety-four. He’s had to knit them himself.',
          '“I smell… is that toast?”',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.5, 0], by: 0.035, every: 1.4 }, () => {
          for (const [c, turn] of [
            ['leaf', 0],
            ['green', 2.1],
            ['meadow', 4.2],
          ] as const)
            m.part(
              c,
              (t) =>
                pipe(
                  t,
                  Array.from({ length: 22 }, (_, i) => way(i / 21, turn)),
                  Array.from({ length: 22 }, (_, i) => 0.13 - i * 0.0025),
                  7,
                ),
              satin,
            );
          m.part(
            'meadow',
            (t) => {
              for (let i = 0; i < 9; i++) {
                const a = i * 2.2 + 0.4;
                const y = 0.95 + i * ((h - 1.7) / 8);
                const [x, z] = [cos(a), sin(a)];
                // A leaf to climb by: a heart of a thing, lying flat.
                const r = 0.44 - i * 0.018;
                const q: P2[] = [
                  p(0.18, 0),
                  p(0.3, r * 0.42),
                  p(0.55, r * 0.5),
                  p(0.18 + r * 1.9, 0),
                  p(0.55, -r * 0.5),
                  p(0.3, -r * 0.42),
                ];
                prismY(
                  t,
                  q.map(([u, w]) => p(x * u - z * w, z * u + x * w)),
                  y,
                  y + 0.05,
                );
              }
            },
            { gloss: 0.4 },
          );
          m.part(
            'lime',
            (t) => {
              for (let i = 0; i < 5; i++) {
                const a = i * 2.7 + 1.5;
                const y = 1.25 + i * ((h - 2.2) / 5);
                pipe(
                  t,
                  bend(
                    [cos(a) * 0.2, y + 0.3, sin(a) * 0.2],
                    [cos(a) * 0.55, y + 0.35, sin(a) * 0.55],
                    [cos(a) * 0.5, y - 0.12, sin(a) * 0.5],
                    6,
                  ),
                  [0.02, 0.05, 0.075, 0.075, 0.06, 0.015],
                  7,
                );
              }
            },
            satin,
          );
        });
        // The foot.
        m.move({ k: 'open', way: [0, -1.05, 0], time: 1.1 }, () =>
          m.at({ at: [0.12, h - 0.42, -0.35], deg: 18 }, () => {
            m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.6, 0.2], by: 0.09, every: 0.7 }, () => {
              const at = (k: number): P2 => p(0.31 + k * 0.05, 0.35 + k * 1.15);
              for (const [i, c] of (['tomato', 'snow', 'tomato', 'snow', 'tomato'] as const).entries())
                m.part(
                  c,
                  (t) => {
                    const [a, b] = [at(i / 5), at((i + 1) / 5)];
                    lathe(t, [p(a[0], a[1]), p(b[0], b[1])], 18, 0, 0.25);
                  },
                  matt,
                );
              m.part(
                'snow',
                (t) =>
                  warp(
                    t,
                    (q) => egg(q, 0, 0.22, -0.12, 0.35, 0.27, 0.72, 18, 9),
                    (x, y, z) => v(x, Math.max(0.0, y), z),
                  ),
                matt,
              );
              m.part(
                'tomato',
                (t) => {
                  warp(
                    t,
                    (q) => egg(q, 0, 0.2, -0.62, 0.34, 0.25, 0.26, 14, 8),
                    (x, y, z) => v(x, Math.max(-0.005, y), z),
                  );
                  warp(
                    t,
                    (q) => egg(q, 0, 0.2, 0.36, 0.33, 0.24, 0.26, 14, 8),
                    (x, y, z) => v(x, Math.max(-0.005, y), z),
                  );
                },
                matt,
              );
              // His big toe's come through.
              m.part('peach', (t) => ball(t, 0.12, 0.2, -0.86, 0.13, 0.95, 11, 7));
              m.part('blush', (t) => egg(t, 0.12, 0.25, -0.965, 0.07, 0.055, 0.03, 9, 5), shiny);
            });
          }),
        );
      },
    );
    m.solidRound(0, 0, 0.8, 2);
  },
});

const INSIDE = ['sun', 'rain', 'snail', 'sun', 'carrot', 'sun', 'mole', 'cactus'] as const;
/** What a drawer has growing in it, about 0.3 m across. */
function growing(m: RoomMaker, k: number): void {
  const what = INSIDE[k % INSIDE.length]!;
  if (what === 'sun') {
    m.move({ k: 'spin', axis: [0, 0, 1], at: [0, 0.2, 0], rate: 0.15 }, () =>
      m.part('sunflower', (t) => board(t, star(9, 0.2, 0.125, 0, 0.2), -0.02, 0.04), { glow: 0.8 }),
    );
    m.part('butter', (t) => ball(t, 0, 0.2, -0.01, 0.115, 1, 11, 7), { glow: 0.8 });
    eyes(m, 0, 0.22, -0.1, 0.04, 0.022);
    smile(m, 0, 0.175, -0.125, 0.07, 0.008);
    m.lamp([0, 0.2, -0.4], 'sunflower', 0.4, 1.8);
  } else if (what === 'rain') {
    m.part(
      'snow',
      (t) => {
        for (const [x, y, r] of [
          [0, 0.32, 0.1],
          [0.11, 0.29, 0.075],
          [-0.11, 0.29, 0.08],
        ] as const)
          ball(t, x, y, 0, r, 0.9, 9, 6);
      },
      matt,
    );
    for (let i = 0; i < 4; i++)
      m.move({ k: 'ride', way: [0, -0.22, 0], every: 0.7, phase: i / 4 }, () =>
        m.part('pool', (t) => ball(t, -0.12 + i * 0.08, 0.24, -0.02, 0.018, 1.6, 6, 4), {
          gloss: 1,
          casts: false,
        }),
      );
  } else if (what === 'snail') {
    m.part(
      'biscuit',
      (t) =>
        pipe(
          t,
          [v(0.17, 0.04, 0), v(0, 0.05, 0), v(-0.13, 0.06, 0), v(-0.18, 0.17, 0)],
          [0.015, 0.045, 0.045, 0.04],
          7,
        ),
      satin,
    );
    m.part('rose', (t) => board(t, round(14, 0.11, 0.03, 0.17), -0.05, 0.1, 0.03), satin);
    eyes(m, -0.18, 0.22, -0.02, 0.028, 0.022);
  } else if (what === 'carrot') {
    m.part('marigold', (t) => lathe(t, [p(0, 0), p(0.1, 0.02), p(0.12, 0.2), p(0, 0.26)], 11), satin);
    m.part('leaf', (t) => {
      for (const x of [-0.06, 0, 0.06]) rod(t, v(x * 0.4, 0.25, 0), v(x * 1.8, 0.46, 0), 0.022, 5);
    });
    m.at({ at: [0, 0.16, -0.115] }, () => asleep(m, 0, 0, 0.04, 0.02));
  } else if (what === 'mole') {
    m.part(
      'cocoa',
      (t) => {
        egg(t, 0, 0.03, 0, 0.22, 0.07, 0.14, 12, 5);
      },
      matt,
    );
    m.move({ k: 'bob', way: [0, 0.06, 0], every: 0.6 }, () => {
      m.part('dusk', (t) => egg(t, 0, 0.13, 0, 0.1, 0.13, 0.1, 11, 7), { gloss: 0.3 });
      m.part('icing', (t) => ball(t, 0, 0.17, -0.11, 0.03, 1, 7, 4), shiny);
      m.part(
        'sunflower',
        (t) => lathe(t, [p(0.12, 0.22), p(0.1, 0.24), p(0.08, 0.3), p(0, 0.32)], 11),
        shiny,
      );
    });
  } else {
    m.part(
      'green',
      (t) => {
        egg(t, 0, 0.18, 0, 0.09, 0.18, 0.09, 10, 7);
        for (const s of SIDES)
          pipe(
            t,
            [v(0, 0.14 + s * 0.03, 0), v(s * 0.15, 0.16 + s * 0.03, 0), v(s * 0.16, 0.28 + s * 0.03, 0)],
            0.035,
            6,
          );
      },
      satin,
    );
    m.part('flamingo', (t) => ball(t, 0, 0.38, 0, 0.045, 1, 8, 5));
    eyes(m, 0, 0.24, -0.075, 0.035, 0.02);
  }
}

/** Little drawers, and what's come up in them. */
export const drawers = piece({
  id: 'in_i023_3_drawers',
  name: 'Seed drawers',
  shelf: 'storage',
  zero: 'back',
  params: {
    n: count('Across', 6, 2, 9),
    rows: count('Down', 4, 1, 6),
    s: size('Drawer', 0.56, 0.4, 0.8, 0.02),
  },
  build(o, m) {
    const [s, w, h] = [o.s, o.n * o.s, o.rows * o.s];
    const y0 = 0.32;
    m.part(
      'walnut',
      (t) => {
        bx(t, 0, y0 - 0.06, -0.24, w + 0.16, h + 0.14, 0.44, 0.03);
        bx(t, 0, y0 + h + 0.06, -0.27, w + 0.3, 0.09, 0.54, 0.03);
        for (const q of SIDES)
          for (const z of [-0.08, -0.4]) bx(t, q * (w / 2 - 0.05), 0, z, 0.12, 0.3, 0.12, 0.02);
      },
      satin,
    );
    const cs = ['sunflower', 'pistachio', 'coral', 'powder', 'butter', 'mint', 'mauve'];
    const says = [
      ['A small sun. It’s for seedlings who can’t get out.'],
      ['It’s raining in this one. Shut it, shut it.'],
      ['He’s in with the lettuces again.'],
      ['Another sun! Tuesday’s.'],
      ['Shh. Early carrot.'],
      ['This one’s setting. Come back at six.'],
      ['Knock first! He’s reading.'],
      ['A hug? …Are you sure?'],
    ];
    const isToy = (i: number, j: number): boolean => (i * 3 + j * 5) % 3 === 0;
    let k = 0;
    cs.forEach((c, q) =>
      m.part(
        c,
        (t) => {
          for (let j = 0; j < o.rows; j++)
            for (let i = 0; i < o.n; i++)
              if (!isToy(i, j) && (i * 2 + j * 3) % 7 === q)
                bx(
                  t,
                  w / 2 - (i + 0.5) * s,
                  y0 + (o.rows - 1 - j) * s + 0.03,
                  -0.46,
                  s - 0.06,
                  s - 0.06,
                  0.05,
                  0.02,
                );
        },
        satin,
      ),
    );
    m.part(
      'gold',
      (t) => {
        for (let j = 0; j < o.rows; j++)
          for (let i = 0; i < o.n; i++)
            if (!isToy(i, j))
              ball(t, w / 2 - (i + 0.5) * s, y0 + (o.rows - 0.62 - j) * s - 0.05, -0.505, 0.035, 1, 7, 4);
      },
      shiny,
    );
    for (let j = 0; j < o.rows; j++)
      for (let i = 0; i < o.n; i++) {
        if (!isToy(i, j)) continue;
        const [x, y] = [w / 2 - (i + 0.5) * s, y0 + (o.rows - 1 - j) * s + 0.03];
        const at = k++;
        m.toy({ name: 'seed drawer', kind: 'once', secs: 3.6, sound: 'slide', says: says[at % 8]! }, () => {
          m.move({ k: 'open', way: [0, 0, -0.48], time: 0.35 }, () => {
            m.part(
              cs[(i * 2 + j * 3) % 7]!,
              (t) => bx(t, x, y, -0.46, s - 0.06, s - 0.06, 0.05, 0.02),
              satin,
            );
            m.part('gold', (t) => ball(t, x, y + s * 0.38 - 0.05, -0.505, 0.035, 1, 7, 4), shiny);
            m.part(
              'larch',
              (t) => {
                bx(t, x, y + 0.02, -0.24, s - 0.12, 0.03, 0.42, 0.005);
                for (const q of SIDES)
                  bx(t, x + q * (s / 2 - 0.08), y + 0.02, -0.24, 0.03, s * 0.5, 0.42, 0.005);
              },
              satin,
            );
            m.part(
              'cocoa',
              (t) => mat(t, x - s / 2 + 0.09, x + s / 2 - 0.09, -0.44, -0.04, y + s * 0.42),
              flat,
            );
          });
          appears(m, [x, y + s * 0.4, -0.7], () =>
            m.at({ at: [x, y + s * 0.45, -0.72], scale: s / 0.42 }, () => growing(m, at)),
          );
        });
      }
    m.solid(-w / 2 - 0.08, w / 2 + 0.08, -0.5, 0, h + 0.4);
  },
});

/** The rule, and the puddle. */
export const rule = piece({
  id: 'in_i023_3_rule',
  name: 'The rule about watering',
  shelf: 'garden',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.part(
      'larch',
      (t) => {
        rod(t, v(0, 0, 0), v(0, 1.55, 0), 0.05, 6);
      },
      satin,
    );
    m.part('snow', (t) => soft(t, -0.55, 0.55, 0.82, 1.62, -0.1, -0.05, 0.03), satin);
    // A watering can, a moon, a line through. And, underneath, twelve drips.
    m.part(
      'pool',
      (t) => {
        board(t, [p(0.0, 1.0), p(0.32, 1.0), p(0.3, 1.28), p(0.03, 1.28)], -0.115, 0.02);
        board(t, [p(0.0, 1.06), p(-0.02, 1.13), p(-0.24, 1.33), p(-0.28, 1.28)], -0.115, 0.02);
      },
      flat,
    );
    m.part(
      'navy',
      (t) => {
        const q: P2[] = [];
        for (let i = 0; i <= 8; i++)
          q.push(p(-0.33 + cos(1.2 + (i / 8) * 3.9) * 0.12, 1.47 + sin(1.2 + (i / 8) * 3.9) * 0.1));
        for (let i = 8; i >= 0; i--)
          q.push(p(-0.28 + cos(1.35 + (i / 8) * 3.6) * 0.09, 1.47 + sin(1.35 + (i / 8) * 3.6) * 0.085));
        for (let i = 0; i + 1 < 9; i++)
          facing(
            t,
            [
              v(q[i]![0], q[i]![1], -0.112),
              v(q[i + 1]![0], q[i + 1]![1], -0.112),
              v(q[16 - i]![0], q[16 - i]![1], -0.112),
              v(q[17 - i]![0], q[17 - i]![1], -0.112),
            ],
            [0, 0, -1],
          );
      },
      flat,
    );
    m.part(
      'poppy',
      (t) => {
        loop(t, 0.02, 1.2, -0.12, 0.33, 0.035, 26, 6);
        rod(t, v(-0.21, 1.43, -0.12), v(0.25, 0.97, -0.12), 0.035, 6);
      },
      shiny,
    );
    m.toy(
      {
        name: 'puddle',
        kind: 'once',
        secs: 2.6,
        sound: 'splash',
        says: [
          'DO NOT WATER AFTER MIDNIGHT. So who did?',
          'It wasn’t me. I’ve got dry socks. Look. …Oh.',
          'Something’s drunk it. Something with a straw.',
        ],
      },
      () => {
        m.part('pool', (t) => splat(t, -0.55, 0.012, -0.45, 0.62, 5), { gloss: 1, casts: false });
        m.move({ k: 'bob', way: [0.03, 0, 0.02], every: 1 }, () =>
          m.part('sky', (t) => splat(t, -0.55, 0.016, -0.45, 0.4, 3), { gloss: 1, casts: false }),
        );
        m.move({ k: 'open', way: [0, 0.3, 0], time: 0.35 }, () =>
          m.at({ at: [-0.55, 0.0, -0.45] }, () => {
            // A seedling with a straw.
            m.part(
              'leaf',
              (t) => {
                pipe(t, bend([0, -0.3, 0], [0.05, 0.0, 0], [0, 0.12, 0], 4), 0.03, 6);
                for (const s of SIDES) egg(t, s * 0.13, 0.33, 0, 0.13, 0.035, 0.07, 9, 4);
              },
              satin,
            );
            m.part('lime', (t) => ball(t, 0, 0.2, 0, 0.12, 1, 10, 7), satin);
            eyes(m, 0, 0.23, -0.09, 0.05, 0.03);
          }),
        );
      },
    );
    // Wet feet, going away from it. Three toes.
    m.part(
      'ice',
      (t) => {
        for (let i = 0; i < 5; i++) {
          const [x, z] = [-1.15 - i * 0.34, -0.65 - (i % 2) * 0.24 + i * 0.05];
          disc(t, x, 0.008, z, 0.085, 9, 0.75);
          for (const q of SIDES) disc(t, x - 0.12, 0.008, z + q * 0.07, 0.035, 7);
          disc(t, x - 0.14, 0.008, z, 0.035, 7);
        }
      },
      flat,
    );
    m.solidRound(0, 0, 0.15, 1.6);
  },
});

/** Peas: a pod to sit in. */
export const pod = piece({
  id: 'in_i023_3_pod',
  name: 'Pea-pod settee',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: { n: count('Peas', 4, 2, 6) },
  build(o, m) {
    const w = o.n * 0.5 + 0.7;
    m.part(
      'green',
      (t) => {
        const n = 16;
        const cut = (k: number): V3[] => {
          const x = -w / 2 + k * w;
          const fat = Math.sqrt(Math.max(0, 1 - (2 * k - 1) * (2 * k - 1))) + 0.02;
          const lift = (2 * k - 1) * (2 * k - 1) * 0.3;
          return [
            v(x, 0.42 * fat * 0.7 + lift + 0.02, -0.46 * fat),
            v(x, 0.12 + lift, -0.4 * fat),
            v(x, 0.02 + lift, 0),
            v(x, 0.12 + lift, 0.42 * fat),
            v(x, 0.5 * fat + lift, 0.52 * fat),
            v(x, 0.86 * fat + lift, 0.46 * fat),
          ];
        };
        for (let i = 0; i < n; i++) {
          const [a, b] = [cut(i / n), cut((i + 1) / n)];
          for (let k = 0; k < 5; k++) facing2(t, [a[k]!, b[k]!, b[k + 1]!, a[k + 1]!]);
        }
      },
      { gloss: 0.7 },
    );
    m.part('leaf', (t) =>
      pipe(
        t,
        bend([w / 2 - 0.02, 0.34, 0], [w / 2 + 0.2, 0.4, 0], [w / 2 + 0.25, 0.65, 0.05], 4),
        [0.05, 0.045, 0.04, 0.03],
        6,
      ),
    );
    m.toy(
      {
        name: 'peas',
        kind: 'once',
        secs: 2.4,
        sound: 'boing',
        says: [
          'Boing. Four peas. One’s a cushion. Guess which.',
          '“Budge up.” “YOU budge up.”',
          'We’re all very close.',
        ],
      },
      () => {
        for (let i = 0; i < o.n; i++) {
          const x = -((o.n - 1) / 2) * 0.5 + i * 0.5;
          m.move({ k: 'bob', way: [0, 0.12, 0], every: 0.6, phase: i / o.n }, () => {
            m.part('lime', (t) => ball(t, x, 0.3, 0.02, 0.255, 0.95, 14, 9), { gloss: 0.8 });
            eyes(m, x, 0.33, -0.2, 0.075, 0.045);
            smile(m, x, 0.24, -0.225, 0.1, 0.011);
          });
        }
      },
    );
    m.solid(-w / 2 + 0.2, w / 2 - 0.2, -0.42, 0.45, 0.6);
    for (const s of SIDES) m.place([s * 0.5, 0.54, 0], 'rest', 'sit', 0);
  },
});

/** A bench of pots, with grow-lamps over; the seedlings lean the way they please. */
export const potting = piece({
  id: 'in_i023_3_potting',
  name: 'Potting bench',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Width', 2.2, 1.2, 4, 0.1) },
  build(o, m) {
    const w = o.w;
    m.part(
      'larch',
      (t) => {
        bx(t, 0, 0.76, 0, w, 0.08, 0.8, 0.02);
        for (const s of SIDES)
          for (const z of SIDES) bx(t, s * (w / 2 - 0.1), 0, z * 0.32, 0.09, 0.77, 0.09, 0.01);
        bx(t, 0, 0.22, 0, w - 0.2, 0.05, 0.66, 0.01);
        for (const s of SIDES)
          rod(t, v(s * (w / 2 - 0.08), 0.8, 0.3), v(s * (w / 2 - 0.08), 1.75, 0.3), 0.03, 6);
      },
      satin,
    );
    const n = Math.floor(w / 0.48);
    m.part(
      'terracotta',
      (t) => {
        for (let i = 0; i < n; i++)
          lathe(
            t,
            [p(0, 0.84), p(0.12, 0.84), p(0.16, 1.02), p(0.18, 1.02), p(0.18, 1.07), p(0, 1.05)],
            13,
            w / 2 - 0.3 - i * ((w - 0.6) / Math.max(1, n - 1)),
            0.08,
          );
        for (let i = 0; i < 3; i++)
          lathe(t, [p(0, 0.27), p(0.14, 0.27), p(0.2, 0.52), p(0, 0.5)], 11, -w / 2 + 0.45 + i * 0.44, 0);
      },
      satin,
    );
    const says = [
      'It’s a daisy. It’s a daisy with OPINIONS.',
      'Grow! Grow! …It’s blushing.',
      'He’s in shades. It’s the lamps.',
      'This one’s going to be a hat stand.',
      'Ooh, look, it waved.',
    ];
    for (let i = 0; i < n; i++) {
      const x = w / 2 - 0.3 - i * ((w - 0.6) / Math.max(1, n - 1));
      m.toy({ name: 'seedling', kind: 'once', secs: 2.2, sound: 'squeak', says: [says[i % 5]!] }, () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [x, 1.05, 0.08], by: 0.2, every: 0.6 + i * 0.1 }, () => {
          const tall = 1.25 + (i % 3) * 0.1;
          m.part('leaf', (t) => {
            rod(t, v(x, 1.03, 0.08), v(x, tall, 0.08), 0.02, 5);
            for (const s of SIDES) egg(t, x + s * 0.09, 1.14, 0.08, 0.085, 0.022, 0.05, 8, 4);
          });
          m.part(['snow', 'flamingo', 'sunflower', 'coral', 'mauve'][i % 5]!, (t) =>
            around(8, (c, s) => egg(t, x + c * 0.11, tall + 0.08 + s * 0.11, 0.06, 0.055, 0.055, 0.02, 7, 4)),
          );
          m.part('butter', (t) => ball(t, x, tall + 0.08, 0.05, 0.075, 1, 9, 6));
          if (i === 2)
            m.part(
              'ink',
              (t) => {
                for (const s of SIDES) plate(t, x + s * 0.035, tall + 0.1, -0.03, 0.032, 0.02, 9);
                rod(t, v(x - 0.07, tall + 0.105, -0.03), v(x + 0.07, tall + 0.105, -0.03), 0.007, 4);
              },
              shiny,
            );
          else eyes(m, x, tall + 0.1, -0.015, 0.03, 0.018);
        }),
      );
    }
    m.toy(
      {
        name: 'grow lamp',
        dusk: true,
        sound: 'click',
        says: ['Lights on, everybody! Up you get!', 'Left on all night. They like a story too.'],
      },
      () => {
        m.part('snow', (t) => bx(t, 0, 1.74, 0.16, w - 0.05, 0.1, 0.34, 0.03), satin);
        m.part('neonpink', (t) => bx(t, 0, 1.71, 0.16, w - 0.25, 0.035, 0.14, 0.01), {
          glow: 0.95,
          casts: false,
        });
        m.lamp([0, 1.5, -0.35], 'flamingo', 1.1, 3.6);
      },
    );
    m.solid(-w / 2, w / 2, -0.4, 0.4, 0.85);
    m.place([0.1, 0, -0.75], 'work', 'work', 180);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I023-3',
  name: 'Seed lab',
  w: 10.2,
  d: 6.4,
  h: 3.5,
  floor: 'check',
  paper: 'plain',
  dim: 0.25,
  paint: {
    floor: 'snow',
    floor2: 'mintice',
    wall: 'pistachio',
    wall2: 'mint',
    trim: 'teal',
    wood: 'larch',
    one: 'teal',
    two: 'terracotta',
    three: 'sunflower',
  },
  says: [
    'We planted ONE. On Tuesday.',
    'The roof was like that when we came. In a way.',
    'If you hear “fum”, get under the bench.',
    'Talk to them nicely. That one’s sensitive.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 2.4, w: 1.7, h: 2.5, glass: true, c: 'teal' },
    { kind: 'window', wall: 'front', along: -2.4, w: 2, h: 1.6, up: 0.9 },
    { kind: 'window', wall: 'left', along: 0.2, w: 2.4, h: 1.7, up: 1.0, bars: 'cross' },
  ],
  pieces: [
    { p: 'in_i023_3_beanstalk', at: [0.75, 0, 1.0], o: { h: 4.5 } },
    { p: 'in_i023_3_drawers', wall: ['back', 3.05], o: { n: 5, rows: 4, s: 0.58 } },
    { p: 'in_i023_3_potting', at: [3.45, 0, 1.35], deg: 24, o: { w: 2.3 } },
    { p: 'in_i023_3_pod', at: [-2.75, 0, -0.35], deg: -18, o: { n: 4 } },
    { p: 'in_i023_3_rule', at: [2.45, 0, -0.75], deg: 14 },
    { p: 'in_pendant', at: [-1.2, 0, -1.0], o: { skin: 'sunflower', drop: 0.75, kind: 'ball' } },
    { p: 'in_pendant', at: [-3.9, 0, 0.6], o: { skin: 'sunflower', drop: 0.75, kind: 'ball' } },
    { p: 'in_doormat', at: [2.4, 0, -2.8], o: { w: 1.4 } },
  ],
};
export default room;
