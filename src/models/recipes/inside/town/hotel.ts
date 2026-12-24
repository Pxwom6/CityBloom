import { piece, size, skin } from '../../../../inside/furniture';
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
  pipe,
  round,
  sin,
  soft,
  star,
  v,
  type P2,
  type Tris,
} from '../../../../inside/shapes';
import {
  TAU,
  arc,
  around,
  bow,
  bx,
  chip,
  egg,
  facing2,
  flat,
  folk,
  hat,
  lit,
  matt,
  plate,
  ring,
  rod,
  satin,
  shiny,
} from './_out';

/** The grand hotel. There is a room for everybody, and one of them is on the moon. */

/** A key as long as an arm: its bow at the top, zero at the ring. */
function keyShape(t: Tris, x: number, y: number, z: number, s: number): void {
  arc(t, x, y - 0.06 * s, z - 0.012 * s, 0.03 * s, 0.058 * s, 0, TAU, 0.024 * s, 12);
  rod(t, v(x, y - 0.115 * s, z), v(x, y - 0.3 * s, z), 0.013 * s, 5);
  for (const k of [0.25, 0.29])
    bx(t, x + 0.028 * s, y - k * s, z, 0.045 * s, 0.024 * s, 0.018 * s, 0.003 * s);
}

/** The keys: a pigeon-hole each, and the one for the moon, which glows. */
export const keys = piece({
  id: 'in_hotel_keys',
  name: 'Rack of room keys',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 2.7, 1.4, 4, 0.1) },
  build(o, m) {
    const [n, r] = [Math.round(o.w / 0.36), 3];
    const w = o.w / n;
    m.part(
      'walnut',
      (t) => {
        soft(t, -o.w / 2 - 0.08, o.w / 2 + 0.08, -0.08, r * 0.46 + 0.08, -0.05, 0, 0.02);
        for (let i = 0; i <= n; i++) bx(t, -o.w / 2 + i * w, 0, -0.12, 0.035, r * 0.46, 0.16, 0.005);
        for (let j = 0; j <= r; j++) bx(t, 0, j * 0.46 - 0.015, -0.12, o.w + 0.06, 0.035, 0.18, 0.006);
        board(
          t,
          Array.from({ length: 14 }, (_, i) =>
            p(cos((i / 13) * Math.PI) * o.w * 0.3, r * 0.46 + 0.06 + sin((i / 13) * Math.PI) * 0.34),
          ),
          -0.1,
          0.1,
          0.02,
        );
      },
      satin,
    );
    const moon = [Math.floor(n / 2), 2] as const;
    m.part(
      'gold',
      (t) => {
        for (let i = 0; i < n; i++)
          for (let j = 0; j < r; j++)
            if (!(i === moon[0] && j === moon[1]) && (i * 5 + j * 3) % 7)
              keyShape(t, -o.w / 2 + (i + 0.5) * w, j * 0.46 + 0.4, -0.15, 1.05);
        board(t, star(5, 0.15, 0.075, 0, r * 0.46 + 0.22), -0.13, 0.04, 0.01);
      },
      shiny,
    );
    m.part(
      'tomato',
      (t) => {
        for (let i = 0; i < n; i++)
          for (let j = 0; j < r; j++)
            if ((i * 5 + j * 3) % 7)
              board(t, round(8, 0.035, -o.w / 2 + (i + 0.5) * w - 0.045, j * 0.46 + 0.06), -0.16, 0.02);
      },
      satin,
    );
    const mx = -o.w / 2 + (moon[0] + 0.5) * w;
    m.toy(
      {
        name: 'moon key',
        dusk: true,
        sound: 'chime',
        says: [
          'Room 384,400. It’s a bit of a walk.',
          'Breakfast floats up at eight.',
          'No baths. Lovely views of here.',
        ],
      },
      () => {
        m.part(
          'neonyellow',
          (t) => {
            keyShape(t, mx, moon[1] * 0.46 + 0.4, -0.17, 1.15);
            const q: P2[] = [];
            for (let i = 0; i <= 8; i++)
              q.push(
                p(
                  mx - 0.08 + cos(-1.4 + (i / 8) * 2.8 + Math.PI) * 0.075,
                  moon[1] * 0.46 + 0.1 + sin(-1.4 + (i / 8) * 2.8 + Math.PI) * 0.075,
                ),
              );
            board(t, q, -0.17, 0.02);
          },
          lit,
        );
        m.lamp([0, r * 0.3, -0.7], 'bulb', 1.6, 4.4);
      },
    );
  },
});

/** The front desk; its bell; and the boy who comes when you ring, somewhere behind the luggage. */
export const desk = piece({
  id: 'in_hotel_desk',
  name: 'Front desk and a tower of cases',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { w: size('How long', 2.7, 1.8, 4, 0.1), skin: skin('verdigris') },
  build(o, m) {
    const k = o.w / 2;
    m.part(o.skin, (t) => soft(t, -k, k, 0.08, 0.94, -0.32, 0.32, 0.05, true), satin);
    m.part(
      'gold',
      (t) => {
        bx(t, 0, 0, 0, o.w + 0.06, 0.09, 0.7, 0.02);
        const n = Math.round(o.w / 0.5);
        for (let i = 0; i < n; i++) {
          const x = -k + (i + 0.5) * (o.w / n);
          // A fan on every panel, as on the front of the hotel.
          for (let j = 0; j < 5; j++) {
            const a = 0.4 + j * 0.585;
            rod(t, v(x, 0.32, -0.325), v(x + cos(a) * 0.17, 0.32 + sin(a) * 0.3, -0.325), 0.012, 4);
          }
          arc(t, x, 0.32, -0.335, 0.19, 0.21, 0, Math.PI, 0.02, 10);
        }
      },
      shiny,
    );
    m.part('ivory', (t) => soft(t, -k - 0.06, k + 0.06, 0.93, 1.0, -0.4, 0.4, 0.03), shiny);
    // The book everybody signs.
    m.at({ at: [k - 0.55, 1.0, -0.05], deg: 8 }, () => {
      m.part(
        'paper',
        (t) => {
          for (const s of [-1, 1])
            (facing(
              t,
              [v(0, 0.05, -0.17), v(s * 0.13, 0.065, -0.17), v(s * 0.13, 0.065, 0.17), v(0, 0.05, 0.17)],
              [0, 1, 0],
            ),
              facing(
                t,
                [
                  v(s * 0.13, 0.065, -0.17),
                  v(s * 0.27, 0.03, -0.17),
                  v(s * 0.27, 0.03, 0.17),
                  v(s * 0.13, 0.065, 0.17),
                ],
                [0, 1, 0],
              ));
        },
        matt,
      );
      m.part('tomato', (t) => bx(t, 0, 0, 0, 0.58, 0.028, 0.38, 0.008), matt);
      m.part(
        'ink',
        (t) => {
          for (let i = 0; i < 4; i++)
            facing(
              t,
              [
                v(-0.22, 0.072, -0.1 + i * 0.06),
                v(-0.06 - (i % 2) * 0.05, 0.072, -0.1 + i * 0.06),
                v(-0.06 - (i % 2) * 0.05, 0.072, -0.088 + i * 0.06),
                v(-0.22, 0.072, -0.088 + i * 0.06),
              ],
              [0, 1, 0],
            );
        },
        flat,
      );
    });
    // The lamp by the book.
    m.part(
      'gold',
      (t) => {
        drum(t, k - 0.12, 0.12, 1.0, 1.03, 0.1, 14, 0.01);
        rod(t, v(k - 0.12, 1.02, 0.12), v(k - 0.12, 1.34, 0.12), 0.016, 6);
      },
      shiny,
    );
    m.toy(
      { name: 'desk lamp', sound: 'click', dusk: true, says: ['We never close. The night porter’s an owl.'] },
      () => {
        m.part(
          'flamingo',
          (t) => lathe(t, [p(0.17, 1.3), p(0.12, 1.42), p(0.05, 1.47), p(0, 1.48)], 14, k - 0.12, 0.12),
          { glow: 0.7, casts: false },
        );
        m.lamp([k - 0.12, 1.25, -0.1], 'bulb', 1.4, 3.8);
      },
    );
    // The bell. Then the cases, out past the end of the desk.
    const bx0 = -k + 0.5;
    const tx = -k - 0.75;
    const cases: [string, number, number, number][] = [
      ['crust', 0.82, 0.3, 4],
      ['lagoon', 0.66, 0.26, -7],
      ['tomato', 0.56, 0.24, 9],
      ['sunflower', 0.7, 0.2, -4],
      ['plum', 0.42, 0.24, 12],
      ['snow', 0.5, 0.17, -10],
      ['flamingo', 0.3, 0.2, 6],
    ];
    m.toy(
      {
        name: 'desk bell',
        sound: 'ring',
        says: [
          'Ding! “Coming, madam!” says a pile of suitcases.',
          '“Are you sure it’s only one night?”',
          'The little pink one’s for the dog’s dog.',
          '“I can see where I’m going!” He can’t.',
        ],
      },
      () => {
        m.part(
          'gold',
          (t) => lathe(t, [p(0.15, 1.01), p(0.13, 1.08), p(0.07, 1.13), p(0, 1.14)], 16, bx0, -0.12),
          shiny,
        );
        m.part('ink', (t) => drum(t, bx0, -0.12, 1.0, 1.02, 0.17, 16, 0.006), satin);
        m.move({ k: 'bob', way: [0, -0.02, 0], every: 0.3 }, () =>
          m.part('tomato', (t) => ball(t, bx0, 1.16, -0.12, 0.03, 1, 7, 4), shiny),
        );
        let y = 0.66;
        cases.forEach(([c, w, h, tip], i) => {
          const at = y;
          const one = () =>
            m.move({ k: 'swing', axis: [0, 0, 1], at: [tx, 0.4, 0], by: 0.012 + i * 0.01, every: 0.8 }, () =>
              m.at({ at: [tx, at, -0.1], deg: tip }, () => {
                m.part(c, (t) => soft(t, -w / 2, w / 2, 0, h - 0.015, -w * 0.36, w * 0.36, 0.045), satin);
                m.part(
                  'walnut',
                  (t) => {
                    for (const s of [-1, 1])
                      bx(t, s * w * 0.28, -0.004, 0, 0.05, h - 0.005, w * 0.72 + 0.015, 0.006);
                    pipe(
                      t,
                      [
                        v(-0.08, h * 0.5, -w * 0.36),
                        v(-0.06, h * 0.5, -w * 0.36 - 0.05),
                        v(0.06, h * 0.5, -w * 0.36 - 0.05),
                        v(0.08, h * 0.5, -w * 0.36),
                      ],
                      0.014,
                      5,
                    );
                  },
                  satin,
                );
                m.part(
                  'gold',
                  (t) => {
                    for (const s of [-1, 1]) chip(t, s * w * 0.28, h * 0.35, -w * 0.36 - 0.012, 0.06, 0.06);
                  },
                  shiny,
                );
              }),
            );
          if (i < 2) one();
          else m.move({ k: 'flicker', at: [tx, at, -0.1], by: 0, rate: 0 }, one, true);
          y += h;
        });
      },
    );
    // What can be seen of the bellboy.
    m.at({ at: [tx, 0, 0.02] }, () => {
      m.part(
        'tomato',
        (t) => {
          lathe(t, [p(0.17, 0.26), p(0.21, 0.34), p(0.2, 0.62), p(0.1, 0.66)], 14);
          for (const s of [-1, 1])
            pipe(
              t,
              [v(s * 0.18, 0.58, 0), v(s * 0.34, 0.52, -0.08), v(s * 0.36, 0.68, -0.16)],
              [0.06, 0.055, 0.05],
              7,
            );
        },
        satin,
      );
      m.part(
        'navy',
        (t) => {
          for (const s of [-1, 1]) pipe(t, [v(s * 0.09, 0.3, 0), v(s * 0.1, 0.06, 0)], 0.07, 8);
        },
        satin,
      );
      m.part(
        'ink',
        (t) => {
          for (const s of [-1, 1]) egg(t, s * 0.1, 0.04, -0.05, 0.08, 0.045, 0.12, 8, 5);
        },
        shiny,
      );
      m.part(
        'snow',
        (t) => {
          for (const s of [-1, 1]) ball(t, s * 0.37, 0.72, -0.18, 0.06, 1, 8, 5);
        },
        matt,
      );
      m.part(
        'gold',
        (t) => {
          for (const s of [-1, 1])
            for (const yy of [0.38, 0.48, 0.58]) ball(t, s * 0.06, yy, -0.205, 0.018, 1, 6, 4);
        },
        shiny,
      );
    });
    m.solid(-k, k, -0.38, 0.38, 1);
    m.solidRound(tx, -0.05, 0.4, 1.4);
    m.place([0.25, 0, 0.75], 'serve', 'serve', 0);
    m.place([0.15, 0, -1.0], 'shop', 'stand', 180);
  },
});

/** The Duchess, or a very good poodle. Nobody has liked to ask. */
export const duchess = piece({
  id: 'in_hotel_duchess',
  name: 'Duchess in the best chair',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('plum') },
  build(o, m) {
    // The chair: buttoned, winged, and too big for anyone but her.
    m.part(
      o.skin,
      (t) => {
        soft(t, -0.62, 0.62, 0.2, 0.5, -0.44, 0.44, 0.08);
        board(
          t,
          [
            p(-0.6, 0.4),
            p(0.6, 0.4),
            p(0.66, 1.1),
            p(0.52, 1.5),
            p(0.2, 1.66),
            p(0, 1.7),
            p(-0.2, 1.66),
            p(-0.52, 1.5),
            p(-0.66, 1.1),
          ],
          0.3,
          0.18,
          0.06,
        );
        for (const s of [-1, 1]) {
          soft(t, s * 0.62 - 0.13, s * 0.62 + 0.13, 0.2, 0.76, -0.42, 0.42, 0.1);
          pipe(
            t,
            [v(s * 0.62, 0.8, 0.36), v(s * 0.68, 1.1, 0.22), v(s * 0.6, 1.36, 0.3)],
            [0.1, 0.13, 0.08],
            8,
          );
        }
      },
      { gloss: 0.3 },
    );
    m.part(
      'gold',
      (t) => {
        const q = [
          p(0.63, 0.8),
          p(0.7, 1.12),
          p(0.55, 1.54),
          p(0.21, 1.71),
          p(0, 1.76),
          p(-0.21, 1.71),
          p(-0.55, 1.54),
          p(-0.7, 1.12),
          p(-0.63, 0.8),
        ];
        pipe(
          t,
          q.map(([x, y]) => v(x, y, 0.32)),
          0.035,
          6,
        );
        for (const s of [-1, 1])
          for (const z of [-0.34, 0.34]) lathe(t, [p(0.03, 0), p(0.06, 0.12), p(0.05, 0.22)], 8, s * 0.52, z);
        for (const [x, y] of [
          [-0.28, 1.2],
          [0.28, 1.2],
          [0, 1.38],
          [-0.3, 0.92],
          [0.3, 0.92],
        ] as const)
          ball(t, x, y, 0.29, 0.028, 0.8, 6, 4);
      },
      shiny,
    );
    m.toy(
      {
        name: 'duchess',
        kind: 'once',
        secs: 3,
        sound: 'woof',
        says: [
          '“Woof,” said the Duchess, and everybody laughed politely.',
          'She’s had the penthouse since spring. She buried the bill.',
          '“One takes one’s biscuits with one’s tea.”',
          'Is that a poodle? “That is the DUCHESS.” …Is it, though?',
        ],
      },
      () => {
        m.at({ at: [0, 0.5, 0.02], scale: 1.5 }, () => {
          m.part(
            'snow',
            (t) => {
              egg(t, 0, 0.2, 0.05, 0.13, 0.2, 0.12, 12, 8);
              for (const s of [-1, 1]) {
                pipe(t, [v(s * 0.09, 0.08, -0.04), v(s * 0.11, 0.05, -0.28)], [0.055, 0.04], 7);
                pipe(
                  t,
                  [v(s * 0.1, 0.28, 0), v(s * 0.15, 0.17, -0.1), v(s * 0.08, 0.16, -0.21)],
                  [0.035, 0.032, 0.03],
                  7,
                );
              }
              egg(t, 0, 0.5, -0.06, 0.085, 0.09, 0.1, 11, 7);
              pipe(t, [v(0, 0.47, -0.12), v(0, 0.455, -0.23)], [0.05, 0.036], 8);
            },
            matt,
          );
          // Done by a professional.
          m.part(
            'blush',
            (t) => {
              for (const [x, y, z, r] of [
                [0, 0.32, -0.02, 0.15],
                [-0.07, 0.36, 0.05, 0.11],
                [0.08, 0.35, 0.04, 0.11],
                [0, 0.66, -0.03, 0.12],
                [-0.075, 0.62, -0.02, 0.085],
                [0.075, 0.62, -0.02, 0.085],
                [0, 0.63, 0.06, 0.09],
              ] as const)
                ball(t, x, y, z, r, 1, 10, 6);
              for (const s of [-1, 1]) {
                ball(t, s * 0.13, 0.45, 0, 0.075, 1.35, 9, 6);
                ball(t, s * 0.11, 0.05, -0.3, 0.07, 0.95, 9, 5);
                ball(t, s * 0.08, 0.165, -0.21, 0.05, 1, 8, 5);
              }
            },
            matt,
          );
          m.part(
            'ink',
            (t) => {
              ball(t, 0, 0.465, -0.255, 0.022, 0.9, 7, 4);
              for (const s of [-1, 1]) {
                ball(t, s * 0.042, 0.515, -0.145, 0.016, 1.2, 7, 4);
                pipe(
                  t,
                  [v(s * 0.03, 0.535, -0.145), v(s * 0.055, 0.542, -0.14), v(s * 0.075, 0.535, -0.12)],
                  0.006,
                  4,
                );
              }
            },
            shiny,
          );
          m.part(
            'gold',
            (t) => {
              for (let i = 0; i < 7; i++) {
                const a = Math.PI * (1.12 + (i / 6) * 0.76);
                const h = 0.07 + 0.06 * sin((i / 6) * Math.PI);
                lathe(t, [p(0.024, 0.7), p(0, 0.7 + h)], 5, cos(a) * 0.12, -0.03 + sin(a) * 0.12);
              }
            },
            shiny,
          );
          m.part(
            'snow',
            (t) =>
              around(12, (c, s) => ball(t, c * 0.135, 0.405 - s * 0.03, -0.03 + s * 0.125, 0.022, 1, 6, 4)),
            shiny,
          );
          m.part('neonpink', (t) => ball(t, 0, 0.8, -0.155, 0.018, 1, 6, 4), shiny);
        });
        m.move({ k: 'bob', way: [0, 0.16, 0.04], every: 1.5 }, () => {
          m.part(
            'snow',
            (t) => {
              lathe(t, [p(0, 0.76), p(0.05, 0.76), p(0.1, 0.86), p(0.09, 0.86), p(0, 0.8)], 13, -0.12, -0.34);
              drum(t, -0.12, -0.34, 0.74, 0.76, 0.13, 14, 0.006);
            },
            shiny,
          );
          m.part(
            'gold',
            (t) => pipe(t, [v(-0.22, 0.84, -0.34), v(-0.28, 0.81, -0.34), v(-0.21, 0.78, -0.34)], 0.012, 4),
            shiny,
          );
        });
      },
    );
    // Her footstool, and her small table with one very good biscuit.
    m.part(o.skin, (t) => drum(t, 0, -0.95, 0.16, 0.32, 0.27, 18, 0.05), { gloss: 0.3 });
    m.part(
      'gold',
      (t) => {
        lathe(t, [p(0.275, 0.15), p(0.285, 0.18), p(0.275, 0.21)], 18, 0, -0.95);
        around(4, (c, s) =>
          rod(t, v(c * 0.18, 0.16, -0.95 + s * 0.18), v(c * 0.22, 0, -0.95 + s * 0.22), 0.025, 5),
        );
      },
      shiny,
    );
    m.solid(-0.75, 0.75, -0.45, 0.5, 1.6);
    m.solidRound(0, -0.95, 0.28, 0.32);
  },
});

/** The lift, its dial, and the top floor. */
export const lift = piece({
  id: 'in_hotel_lift',
  name: 'Lift that goes to the moon',
  shelf: 'show',
  zero: 'wall',
  solid: 'none',
  params: { w: size('Width', 1.7, 1.2, 2.4, 0.1), h: size('Height', 2.4, 2, 3, 0.1) },
  build(o, m) {
    const [k, h] = [o.w / 2, o.h];
    m.part(
      'gold',
      (t) => {
        for (const s of [-1, 1]) bx(t, s * (k + 0.1), 0, -0.08, 0.2, h + 0.1, 0.16, 0.03);
        bx(t, 0, h, -0.08, o.w + 0.4, 0.15, 0.18, 0.03);
        arc(t, 0, h + 0.15, -0.1, 0.5, 0.58, 0, Math.PI, 0.1, 20);
      },
      shiny,
    );
    m.part('ivory', (t) => arc(t, 0, h + 0.15, -0.05, 0, 0.52, 0, Math.PI, 0.05, 20), satin);
    m.part(
      'ink',
      (t) => {
        for (let i = 0; i < 6; i++) {
          const a = Math.PI * (0.92 - i * 0.168);
          plate(t, cos(a) * 0.41, h + 0.15 + sin(a) * 0.41, -0.05, 0.026, 0.012, 8);
        }
      },
      flat,
    );
    m.part(
      'neonyellow',
      (t) => {
        const [x, y] = [cos(0.22) * 0.4, h + 0.15 + sin(0.22) * 0.4];
        const q: P2[] = [];
        for (let i = 0; i <= 8; i++)
          q.push(p(x + cos(1.7 + (i / 8) * 2.9) * 0.05, y + sin(1.7 + (i / 8) * 2.9) * 0.05));
        board(t, q, -0.075, 0.02);
      },
      lit,
    );
    m.toy(
      {
        name: 'lift',
        sound: 'chime',
        says: [
          'Ping! Top floor. Mind the gap. It’s quite a gap.',
          '“Going up?” It’s already up.',
          'Second floor: linen. Third: brunch. Fourth: moon.',
          'You can see the hotel from here. It’s that dot.',
        ],
      },
      () => {
        // The view when it opens: grey dust, stars, and home, small and blue.
        m.part('navy', (t) => chip(t, 0, 0.02, -0.01, o.w, h - 0.02), { casts: false });
        m.part(
          'mist',
          (t) => {
            const line: P2[] = [
              p(-k, 0.03),
              ...Array.from({ length: 9 }, (_, i) => p(-k + (i / 8) * o.w, h * 0.3 + sin(i * 1.3) * 0.07)),
              p(k, 0.03),
            ];
            board(t, line, -0.02, 0.008);
          },
          { glow: 0.35, casts: false },
        );
        m.part(
          'steel',
          (t) => {
            for (const [x, y, r] of [
              [-0.45, 0.4, 0.13],
              [0.3, 0.52, 0.09],
              [0.5, 0.24, 0.15],
              [-0.1, 0.2, 0.08],
            ] as const)
              board(t, round(12, r, x, y, 0.45), -0.028, 0.008);
          },
          flat,
        );
        m.part(
          'snow',
          (t) => {
            for (let i = 0; i < 12; i++)
              board(
                t,
                star(
                  4,
                  0.035 + (i % 3) * 0.012,
                  0.012,
                  (((i * 37) % 100) / 100 - 0.5) * (o.w - 0.2),
                  h * (0.42 + ((i * 53) % 52) / 100),
                ),
                -0.024,
                0.006,
              );
          },
          lit,
        );
        m.part('neonblue', (t) => board(t, round(16, 0.2, -0.35, h * 0.72), -0.03, 0.01), lit);
        m.part(
          'neongreen',
          (t) => {
            board(t, round(8, 0.07, -0.42, h * 0.75, 0.7), -0.036, 0.008);
            board(t, round(7, 0.055, -0.27, h * 0.69), -0.036, 0.008);
          },
          lit,
        );
        // Somebody has left a flag, and a bath towel to keep the place.
        m.part(
          'tomato',
          (t) => {
            facing2(t, [
              v(0.3, 1.02, -0.04),
              v(0.62, 0.95, -0.04),
              v(0.62, 1.15, -0.04),
              v(0.3, 1.22, -0.04),
            ]);
          },
          matt,
        );
        m.part('birch', (t) => rod(t, v(0.3, 0.55, -0.04), v(0.3, 1.24, -0.04), 0.014, 4), matt);
        m.lamp([0, h * 0.6, -0.7], 'neonblue', 1.5, 3.6);
        m.move({ k: 'open', axis: [0, 0, 1], at: [0, h + 0.15, 0], by: -2.4 }, () =>
          m.part('tomato', (t) => rod(t, v(0, h + 0.15, -0.09), v(-0.36, h + 0.32, -0.09), 0.018, 5), satin),
        );
        for (const s of [-1, 1])
          m.move({ k: 'open', way: [s * (k * 0.86), 0, 0] }, () => {
            m.part('brass', (t) => bx(t, s * k * 0.5, 0.02, -0.055, k - 0.01, h - 0.03, 0.035, 0.008), shiny);
            m.part(
              'gold',
              (t) => {
                for (let i = 0; i < 4; i++) {
                  const a = 0.2 + i * 0.4;
                  rod(
                    t,
                    v(s * 0.05, 0.5, -0.08),
                    v(s * (0.05 + cos(a) * (k - 0.18)), 0.5 + sin(a) * 1.5, -0.08),
                    0.016,
                    4,
                  );
                }
                bx(t, s * k * 0.5, 0.35, -0.08, k - 0.12, 0.05, 0.02, 0.005);
              },
              shiny,
            );
          });
      },
    );
    m.part('gold', (t) => plate(t, k + 0.38, 1.1, 0, 0.09, 0.03, 12), shiny);
    m.part('tomato', (t) => plate(t, k + 0.38, 1.1, -0.03, 0.045, 0.02, 10), shiny);
  },
});

/** The revolving door. The gentleman went in at Easter. */
export const revolver = piece({
  id: 'in_hotel_revolver',
  name: 'Revolving door',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How big', 1.05, 0.8, 1.4, 0.05), h: size('Height', 2.25, 1.9, 2.8, 0.05) },
  build(o, m) {
    const [r, h] = [o.r, o.h];
    m.part(
      'gold',
      (t) => {
        drum(t, 0, 0, 0, 0.05, r + 0.1, 30, 0.015);
        lathe(t, [p(r + 0.02, h), p(r + 0.12, h), p(r + 0.12, h + 0.2), p(r + 0.02, h + 0.2)], 30);
        for (const a of [0.55, 2.59, 3.7, 5.73])
          rod(t, v(cos(a) * r, 0.04, sin(a) * r), v(cos(a) * r, h, sin(a) * r), 0.045, 8);
      },
      shiny,
    );
    m.part(
      'ice',
      (t) => {
        for (const [a0, a1] of [
          [-0.55, 0.55],
          [2.59, 3.7],
        ] as const)
          for (let i = 0; i < 6; i++) {
            const [a, b] = [a0 + ((a1 - a0) * i) / 6, a0 + ((a1 - a0) * (i + 1)) / 6];
            facing(
              t,
              [
                v(cos(a) * r, 0.06, sin(a) * r),
                v(cos(b) * r, 0.06, sin(b) * r),
                v(cos(b) * r, h, sin(b) * r),
                v(cos(a) * r, h, sin(a) * r),
              ],
              [cos(a), 0, sin(a)],
            );
          }
      },
      { clear: true, gloss: 1, casts: false },
    );
    m.toy(
      {
        name: 'revolving door',
        sound: 'swish',
        on: true,
        says: [
          '“Good morning!” …“Good morning!” …“Good morning!”',
          'He went in at Easter. He’s seen everybody twice.',
          'You’ve stopped it. He’s so happy. He’s going back in.',
          '“After you.” “No, after you.” “No, after—”',
        ],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.12 }, () => {
          m.part(
            'gold',
            (t) => {
              rod(t, v(0, 0.04, 0), v(0, h, 0), 0.05, 9);
              for (let i = 0; i < 4; i++) {
                const [c, s] = [cos((i * Math.PI) / 2), sin((i * Math.PI) / 2)];
                for (const y of [0.1, 1.0, h - 0.04])
                  rod(t, v(0, y, 0), v(c * (r - 0.06), y, s * (r - 0.06)), 0.028, 6);
                rod(
                  t,
                  v(c * (r - 0.06), 0.1, s * (r - 0.06)),
                  v(c * (r - 0.06), h - 0.04, s * (r - 0.06)),
                  0.028,
                  6,
                );
              }
            },
            shiny,
          );
          m.part(
            'powder',
            (t) => {
              for (let i = 0; i < 4; i++) {
                const [c, s] = [cos((i * Math.PI) / 2), sin((i * Math.PI) / 2)];
                facing2(t, [
                  v(c * 0.05, 0.1, s * 0.05),
                  v(c * (r - 0.08), 0.1, s * (r - 0.08)),
                  v(c * (r - 0.08), h - 0.05, s * (r - 0.08)),
                  v(c * 0.05, h - 0.05, s * 0.05),
                ]);
              }
            },
            { clear: true, gloss: 1, casts: false },
          );
          // A fox in a bowler hat, with a newspaper from some time ago.
          m.at({ at: [0.42, 0.05, -0.42], deg: 45, scale: 1.3 }, () =>
            folk(m, {
              c: 'marigold',
              belly: 'snow',
              ear: 'cat',
              inner: 'cream',
              muzzle: 'snow',
              arms: 'front',
              tail: 'none',
              fat: 0.95,
              body: () => {
                m.part(
                  'navy',
                  (t) => lathe(t, [p(0.212, 0.09), p(0.214, 0.2), p(0.197, 0.33), p(0.14, 0.48)], 12),
                  satin,
                );
                m.part('snow', (t) => egg(t, 0, 0.4, -0.13, 0.055, 0.1, 0.05, 8, 5), matt);
                bow(m, 'tomato', 0.001, 0);
                m.part('paper', (t) => bx(t, 0, 0.26, -0.36, 0.34, 0.26, 0.015, 0.003), matt);
                m.part(
                  'steel',
                  (t) => {
                    for (let i = 0; i < 4; i++) chip(t, 0, 0.3 + i * 0.045, -0.37, 0.26, 0.015);
                  },
                  flat,
                );
              },
              head: () => hat(m, 'ink', 'steel', 0.15, 0.2, 0.17, 0.14),
            }),
          );
        }),
    );
    m.solidRound(0, 0, r + 0.08, h);
  },
});

/** Every key anybody ever forgot to hand in, hung up where the light catches them. */
export const chandelier = piece({
  id: 'in_hotel_chandelier',
  name: 'Chandelier of keys',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: { drop: size('How far down', 0.5, 0.2, 1.6, 0.1), r: size('How wide', 0.72, 0.4, 1.2, 0.02) },
  build(o, m) {
    const y = -o.drop;
    m.part(
      'gold',
      (t) => {
        rod(t, v(0, 0, 0), v(0, y + 0.3, 0), 0.02, 5);
        for (const [r, q] of [
          [o.r, y],
          [o.r * 0.6, y + 0.18],
        ] as const)
          pipe(
            t,
            Array.from({ length: 25 }, (_, i) => v(cos((i / 24) * TAU) * r, q, sin((i / 24) * TAU) * r)),
            0.025,
            5,
          );
        around(6, (c, s) => rod(t, v(0, y + 0.3, 0), v(c * o.r, y, s * o.r), 0.012, 4));
      },
      shiny,
    );
    m.toy(
      {
        name: 'chandelier',
        sound: 'chime',
        dusk: true,
        says: [
          'Jingle jingle.',
          'Every key anybody forgot to hand in.',
          'Room 12’s up there. We’ve been letting them in with a spoon.',
        ],
      },
      () => {
        m.part(
          'bulb',
          (t) => {
            around(8, (c, s) =>
              lathe(t, [p(0.03, y + 0.02), p(0.05, y + 0.07), p(0, y + 0.17)], 7, c * o.r, s * o.r),
            );
            ball(t, 0, y - 0.02, 0, 0.13, 1, 11, 7);
          },
          lit,
        );
        m.lamp([0, y - 0.35, 0], 'bulb', 2.1, 6.2);
      },
    );
    m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.02 }, () =>
      m.part(
        'gold',
        (t) => {
          around(14, (c, s) => keyShape(t, c * o.r, y - 0.03, s * o.r, 1.0));
          around(8, (c, s) => keyShape(t, c * o.r * 0.6, y + 0.14, s * o.r * 0.6, 1.35), 0.2, 0.2 + TAU);
        },
        shiny,
      ),
    );
  },
});

/** A palm in a pot. Every grand hotel has one, and somebody asleep behind it. */
export const palm = piece({
  id: 'in_hotel_palm',
  name: 'Lobby palm',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 2.1, 1, 3, 0.1) },
  build(o, m) {
    m.part(
      'gold',
      (t) => lathe(t, [p(0, 0), p(0.24, 0), p(0.34, 0.3), p(0.36, 0.44), p(0.3, 0.44), p(0, 0.38)], 18),
      shiny,
    );
    m.part(
      'oak',
      (t) =>
        pipe(
          t,
          bend([0, 0.35, 0], [0.12, o.h * 0.6, 0], [0.0, o.h, 0], 5),
          [0.075, 0.07, 0.065, 0.06, 0.06, 0.055],
          8,
        ),
      matt,
    );
    for (const q of [0, 1])
      m.part(
        q ? 'leaf' : 'meadow-',
        (t) => {
          for (let i = q; i < 9; i += 2) {
            const a = (i / 9) * TAU + 0.2;
            const l = 0.85 + (i % 3) * 0.1;
            const way = bend(
              [0, o.h, 0],
              [cos(a) * l * 0.55, o.h + 0.42, sin(a) * l * 0.55],
              [cos(a) * l, o.h - 0.28, sin(a) * l],
              5,
            );
            for (let j = 0; j < 5; j++) {
              const w = (k: number) => 0.13 * sin(((k + 0.25) / 5.25) * Math.PI);
              const [b, c] = [way[j]!, way[j + 1]!];
              const [sx, sz] = [-sin(a), cos(a)];
              facing2(t, [
                v(b[0] - sx * w(j), b[1] - 0.03, b[2] - sz * w(j)),
                v(b[0], b[1], b[2]),
                v(c[0], c[1], c[2]),
                v(c[0] - sx * w(j + 1), c[1] - 0.03, c[2] - sz * w(j + 1)),
              ]);
              facing2(t, [
                v(b[0] + sx * w(j), b[1] - 0.03, b[2] + sz * w(j)),
                v(b[0], b[1], b[2]),
                v(c[0], c[1], c[2]),
                v(c[0] + sx * w(j + 1), c[1] - 0.03, c[2] + sz * w(j + 1)),
              ]);
            }
          }
        },
        { gloss: 0.4, crease: 0 },
      );
    m.solidRound(0, 0, 0.34, 0.5);
  },
});

/** Red carpet, with gold either side and brass at the ends. */
export const carpet = piece({
  id: 'in_hotel_carpet',
  name: 'Red carpet',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { w: size('Width', 1.6, 0.8, 3, 0.1), d: size('Length', 4.4, 1, 10, 0.1) },
  build(o, m) {
    const lay4 = (t: Tris, k: number, q: number, y: number) =>
      facing(t, [v(-k, y, -q), v(k, y, -q), v(k, y, q), v(-k, y, q)], [0, 1, 0]);
    m.part('gold', (t) => lay4(t, o.w / 2, o.d / 2, 0.008), { ...flat, casts: false });
    m.part('tomato', (t) => lay4(t, o.w / 2 - 0.09, o.d / 2 - 0.09, 0.013), {
      ...flat,
      gloss: 0,
      casts: false,
    });
    m.part(
      'gold',
      (t) => {
        const n = Math.round(o.d / 0.9);
        for (let i = 0; i < n; i++) ring(t, 0, 0.018, -o.d / 2 + ((i + 0.5) * o.d) / n, 0.14, 0.19, 16);
      },
      { ...flat, casts: false },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'hotel',
  name: 'Hotel lobby',
  w: 12.4,
  d: 7.3,
  h: 4.1,
  floor: 'check',
  paper: 'half',
  paint: {
    floor: 'ivory',
    floor2: 'blush',
    wall: 'flamingo',
    wall2: 'verdigris',
    trim: 'gold',
    one: 'plum',
    two: 'tomato',
    three: 'sunflower',
    metal: 'gold',
    wood: 'walnut',
  },
  dim: 0.3,
  says: [
    'I asked for a sea view. They’ve put a fish in the bath.',
    'Checkout’s at ten. Ten on the moon. Take your time.',
    'We’ve stolen the towels. They’re our towels.',
    'Do you think she’ll shake hands? Paws? Hands.',
    'My room’s so posh the chocolate’s got a chocolate.',
    'Is he still in there? Give him a wave.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 2.2, h: 2.8, top: 'arch', glass: true, c: 'gold' },
    { kind: 'window', wall: 'front', along: 3.8, w: 2, h: 2.2, up: 0.6, top: 'arch' },
    { kind: 'window', wall: 'front', along: -3.8, w: 2, h: 2.2, up: 0.6, top: 'arch' },
    { kind: 'window', wall: 'left', along: -0.6, w: 1.4, h: 2.2, up: 1.1, top: 'arch' },
    { kind: 'window', wall: 'left', along: 1.8, w: 1.4, h: 2.2, up: 1.1, top: 'arch' },
  ],
  pieces: [
    { p: 'in_hotel_carpet', at: [0.2, 0, -0.3], o: { w: 1.8, d: 6.2 } },
    { p: 'in_hotel_lift', wall: ['back', -0.2, 0] },
    { p: 'in_hotel_keys', wall: ['back', 3.6, 1.25] },
    { p: 'in_hotel_desk', at: [-3.4, 0, 1.25], deg: 0, o: { w: 2.7 } },
    { p: 'in_hotel_duchess', at: [2.6, 0, 0.7], deg: -8 },
    { p: 'in_hotel_revolver', at: [4.75, 0, 2.05] },
    { p: 'in_hotel_palm', at: [2.1, 0, 2.58], o: { h: 2.2 } },
    { p: 'in_hotel_palm', at: [-5.2, 0, -2.6], o: { h: 1.5 } },
    { p: 'in_hotel_chandelier', at: [-1.7, 0, -0.9], o: { drop: 0.3 } },
    { p: 'in_sofa', at: [4.7, 0, -1.3], deg: -66, o: { w: 2.1, skin: 'verdigris', pillow: 'flamingo' } },
    { p: 'in_side_table', at: [4.3, 0, -2.75], o: { on: 'lamp' } },
    { p: 'in_doormat', at: [0.1, 0, -3.3], o: { w: 1.8, skin: 'plum' } },
  ],
};
export default room;
