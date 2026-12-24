import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  dome,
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
  type V3,
} from '../../../../inside/shapes';
import { bow, eyes, facing2, flat, matt, mouse, satin, shiny, strip, tillOn } from './_folk';

/** The shoe shop, down inside the boot: laced up at the back, and the quick way down is the shoe horn. */

/** The front of the boot, from behind: its tongue, its eyelets, and a lace somebody has done up properly. */
export const laces = piece({
  id: 'in_c012_3_laces',
  name: 'Laces',
  shelf: 'walls',
  zero: 'back',
  solid: 'none',
  params: {
    w: size('Width', 2.3, 1.2, 4, 0.1),
    h: size('Height', 4, 2, 5, 0.1),
    n: count('Holes', 6, 3, 9),
    lace: skin('snow'),
  },
  build(o, m) {
    const { w, h, n } = o;
    m.part(
      'flamingo-',
      (t) =>
        board(
          t,
          [
            p(-w * 0.36, 0.1),
            p(w * 0.36, 0.1),
            p(w * 0.42, h * 0.8),
            ...Array.from({ length: 9 }, (_, i) =>
              p(cos((i / 8) * 3.1416) * w * 0.42, h * 0.8 + sin((i / 8) * 3.1416) * h * 0.15),
            ),
            p(-w * 0.42, h * 0.8),
          ],
          -0.05,
          0.05,
          0.015,
        ),
      { gloss: 0.3 },
    );
    m.part(
      'snow',
      (t) => {
        for (const s of [-1, 1])
          for (let i = 0; i < 16; i++)
            soft(
              t,
              s * w * 0.33 - 0.015,
              s * w * 0.33 + 0.015,
              0.25 + i * (h * 0.045),
              0.35 + i * (h * 0.045),
              -0.062,
              -0.045,
              0.004,
            );
      },
      flat,
    );
    m.part(
      'walnut',
      (t) => {
        for (const s of [-1, 1])
          board(
            t,
            [
              p(s * w * 0.4, 0.05),
              p(s * w * 0.56, 0.05),
              p(s * w * 0.6, h * 0.82),
              p(s * w * 0.44, h * 0.82),
            ],
            -0.12,
            0.12,
            0.03,
          );
      },
      satin,
    );
    const at = (i: number, s: number) =>
      v(s * w * (0.475 + 0.045 * (i / n)), 0.35 + (i / (n - 1)) * h * 0.66, -0.14);
    m.part(
      'gold',
      (t) => {
        for (let i = 0; i < n; i++)
          for (const s of [-1, 1]) {
            const q = at(i, s);
            pipe(
              t,
              Array.from({ length: 11 }, (_, k) =>
                v(q[0] + cos((k / 10) * 6.28318) * 0.075, q[1] + sin((k / 10) * 6.28318) * 0.075, -0.135),
              ),
              0.028,
              5,
            );
          }
      },
      shiny,
    );
    m.toy(
      {
        name: 'laces',
        kind: 'once',
        secs: 2.4,
        sound: 'creak',
        says: [
          'Breathe in!',
          'Over, under, round the tree. We lost the tree.',
          'Double knot. We’re not made of bows.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0, -0.05], every: 0.8 }, () => {
          m.part(
            o.lace,
            (t) => {
              for (let i = 0; i + 1 < n; i++)
                for (const s of [-1, 1]) {
                  const [a, b] = [at(i, s), at(i + 1, -s)];
                  pipe(
                    t,
                    [a, v((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, -0.24 - (s > 0 ? 0.05 : 0)), b],
                    0.046,
                    6,
                  );
                }
              pipe(t, [at(0, -1), v(0, 0.33, -0.2), at(0, 1)], 0.046, 6);
              // The bow, and two ends that nearly reach the floor.
              const [a, b] = [at(n - 1, -1), at(n - 1, 1)];
              const k = v(0, a[1] + 0.02, -0.3);
              pipe(t, [a, k, b], 0.046, 6);
              for (const s of [-1, 1]) {
                pipe(
                  t,
                  [
                    k,
                    ...bend(
                      [s * 0.08, k[1] + 0.05, -0.32],
                      [s * 0.72, k[1] + 0.62, -0.42],
                      [s * 0.74, k[1] - 0.02, -0.4],
                      6,
                    ),
                    ...bend(
                      [s * 0.7, k[1] - 0.1, -0.4],
                      [s * 0.5, k[1] - 0.24, -0.36],
                      [s * 0.05, k[1] - 0.02, -0.32],
                      4,
                    ),
                  ],
                  0.048,
                  6,
                );
                pipe(
                  t,
                  bend([0, k[1], -0.33], [s * 0.3, k[1] - 0.4, -0.45], [s * 0.36, k[1] - 1.15, -0.34], 7),
                  0.046,
                  6,
                );
              }
              ball(t, 0, k[1], -0.33, 0.1, 0.85, 9, 5);
            },
            matt,
          );
          m.part(
            'tomato',
            (t) => {
              const y = at(n - 1, 1)[1] + 0.02;
              for (const s of [-1, 1])
                pipe(t, [v(s * 0.36, y - 1.13, -0.342), v(s * 0.365, y - 1.36, -0.33)], 0.052, 7);
            },
            shiny,
          );
        }),
    );
  },
});

/** What you are standing on: an insole, stitched. */
export const insole = piece({
  id: 'in_c012_3_insole',
  name: 'Insole',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { l: size('Length', 5.4, 2, 8, 0.1), w: size('Width', 2.2, 1, 4, 0.1), skin: skin('cream2') },
  build(o, m) {
    // Heel to the left, toes to the right, as the boot stands.
    const line = (k: number): P2[] => {
      const out: P2[] = [];
      for (let i = 0; i < 40; i++) {
        const a = (i / 40) * 6.28318;
        const [c, s] = [cos(a), sin(a)];
        const waist = 1 - 0.26 * Math.max(0, 1 - Math.abs(c - 0.22) * 1.9);
        out.push(
          p(
            c * o.l * 0.5 * (k > 0 ? 1 - k / (o.l * 0.5) : 1),
            s * o.w * 0.5 * (c < 0 ? 1.08 : 0.8) * waist * (1 - k / (o.w * 0.5)),
          ),
        );
      }
      return out;
    };
    const lay = (t: Tris, q: readonly P2[], y: number) => {
      const n = q.length;
      for (let i = 0; i < n; i++)
        facing(
          t,
          [v(0, y, 0), v(q[i]![0], y, q[i]![1]), v(q[(i + 1) % n]![0], y, q[(i + 1) % n]![1])],
          [0, 1, 0],
        );
    };
    m.part('walnut', (t) => lay(t, line(0), 0.008), flat);
    m.part(o.skin, (t) => lay(t, line(0.07), 0.012), { ...flat, gloss: 0.15 });
    m.part(
      'snow',
      (t) => {
        const q = line(0.19);
        for (let i = 0; i < q.length; i += 2) {
          const [a, b] = [q[i]!, q[(i + 1) % q.length]!];
          strip(t, [v(a[0], 0.016, a[1]), v(b[0], 0.016, b[1])], 0.035);
        }
      },
      flat,
    );
    m.part(
      'gold',
      (t) => {
        const q = star(5, 0.34, 0.15).map(([x, z]) => v(x + o.l * 0.3, 0.016, -z));
        for (let i = 0; i < q.length; i++)
          facing(t, [v(o.l * 0.3, 0.016, 0), q[i]!, q[(i + 1) % q.length]!], [0, 1, 0]);
      },
      flat,
    );
  },
});

/** Up the shoeboxes, down the shoe horn. */
export const horn = piece({
  id: 'in_c012_3_horn',
  name: 'Shoe horn slide',
  shelf: 'fun',
  zero: 'back',
  solid: 'own',
  params: { h: size('How high', 1.9, 1.2, 2.6, 0.05) },
  build(o, m) {
    const { h } = o;
    // The landing: big boxes, stacked. Its middle is zero; the steps come up from −x, the horn goes down to −z.
    const cs = ['teal', 'sunflower', 'tomato', 'periwinkle', 'marigold', 'lagoon', 'plum'];
    const pile = (x: number, z: number, w: number, d: number, up: number, k: number) => {
      m.part(
        cs[k % 7]!,
        (t) =>
          soft(t, x - w / 2 + 0.03, x + w / 2 - 0.03, 0, up - 0.1, z - d / 2 + 0.03, z + d / 2 - 0.03, 0.02),
        { gloss: 0.3 },
      );
      m.part(
        `${cs[k % 7]!}+`,
        (t) => soft(t, x - w / 2, x + w / 2, up - 0.13, up, z - d / 2, z + d / 2, 0.025),
        { gloss: 0.3 },
      );
      m.part(
        'snow',
        (t) =>
          soft(
            t,
            x - 0.13,
            x + 0.13,
            up * 0.5 - 0.09,
            up * 0.5 + 0.07,
            z - d / 2 + 0.018,
            z - d / 2 + 0.04,
            0.005,
          ),
        flat,
      );
    };
    const each = h / 3;
    for (let j = 0; j < 3; j++)
      m.at({ at: [0, j * each, 0], deg: 0 }, () => pile((j - 1) * 0.03, -0.72, 1.6, 1.4, each, j * 2 + 1));
    m.step(-0.8, 0.8, -1.42, -0.02, h);
    m.solid(-0.78, 0.78, -1.4, -0.02, h - 0.33);
    const n = Math.round(h / 0.3) - 1;
    const rise = h / (n + 1);
    for (let i = 0; i < n; i++) {
      const x = -0.8 - (n - i - 0.5) * 0.34;
      pile(x, -0.66, 0.36, 1.0, (i + 1) * rise, i);
      m.step(x - 0.17, x + 0.19, -1.16, -0.16, (i + 1) * rise);
      if (i > 0) m.solid(x - 0.1, x + 0.17, -1.14, -0.18, i * rise - 0.06);
    }
    // The horn.
    const way: V3[] = [
      v(0, h + 0.03, -1.3),
      v(0, h - 0.06, -1.6),
      v(0, h * 0.68, -2.12),
      v(0, h * 0.36, -2.68),
      v(0, h * 0.14, -3.16),
      v(0, 0.09, -3.6),
      v(0, 0.08, -3.95),
    ];
    m.part(
      'sunflower',
      (t) => {
        const ring = (i: number) => {
          const c = way[i]!;
          const w = 0.46 - (i / 6) * 0.08;
          return Array.from({ length: 9 }, (_, j) => {
            const a = (j / 8 - 0.5) * 2.5;
            return v(c[0] + sin(a) * w, c[1] + (1 - cos(a)) * 0.34, c[2]);
          });
        };
        for (let i = 0; i < 6; i++) {
          const [a, b] = [ring(i), ring(i + 1)];
          for (let j = 0; j < 8; j++) facing2(t, [a[j]!, a[j + 1]!, b[j + 1]!, b[j]!]);
        }
        for (const s of [0, 8])
          pipe(
            t,
            way.map((_, i) => ring(i)[s]!),
            0.035,
            6,
          );
        pipe(t, ring(6), 0.035, 6);
      },
      { gloss: 1, crease: 50 },
    );
    m.part(
      'walnut',
      (t) => {
        for (const s of [-1, 1]) pipe(t, [v(s * 0.3, 0, -2.5), v(s * 0.24, h * 0.42, -2.5)], 0.035, 6);
      },
      satin,
    );
    m.toy(
      {
        name: 'shoe horn',
        kind: 'once',
        secs: 3,
        sound: 'whee',
        says: ['Wheeee! Size four, coming down.', 'Mind the heel at the bottom.', 'Again. Again. Again.'],
      },
      () =>
        m.move({ k: 'open', way: [0, -h * 0.84, -1.95], time: 0.9 }, () =>
          m.at({ at: [0, h + 0.05, -1.48], lean: 30 }, () => {
            // A slipper, with a mouse at the wheel.
            m.part(
              'tomato',
              (t) => {
                soft(t, -0.15, 0.15, 0, 0.09, -0.3, 0.28, 0.04);
                dome(t, 0, 0.06, -0.14, 0.155, 0.17, 11, 4);
              },
              matt,
            );
            m.part(
              'snow',
              (t) => {
                ball(t, 0, 0.24, -0.16, 0.06, 1, 8, 5);
              },
              matt,
            );
            m.at({ at: [0, 0.07, 0.11] }, () => mouse(m, 'mist', 1.1));
          }),
        ),
    );
    m.solid(-0.42, 0.42, -3.1, -1.42, h * 0.8);
    m.solid(-0.42, 0.42, -3.95, -3.1, 0.3);
    m.place([0.35, h, -0.55], 'play', 'stand', 20);
  },
});

/** He has come for shoes. He will be here a while. */
export const centipede = piece({
  id: 'in_c012_3_centipede',
  name: 'Centipede with a loyalty card',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: { n: count('How long', 11, 5, 16) },
  build(o, m) {
    const at = (i: number) => v(-1.55 + i * 0.32, 0, sin(i * 0.62) * 0.3);
    const shoes = ['tomato', 'blue', 'sunflower', 'plum', 'teal', 'marigold', 'flamingo'];
    m.toy(
      {
        name: 'centipede',
        kind: 'once',
        secs: 4,
        sound: 'tap',
        says: [
          'Buy ninety-nine, get the hundredth free.',
          'Twenty-two on. Forty to go. He’s lost count, too.',
          'He came in for laces.',
          'Don’t ask him which is the left.',
        ],
      },
      () => {
        for (let i = 1; i < o.n; i++)
          m.move({ k: 'bob', way: [0, 0.07, 0], every: 0.7, phase: i * 0.13 }, () => {
            const [x, , z] = at(i);
            const r = 0.2 - Math.max(0, i - o.n + 4) * 0.018;
            m.part(i % 2 ? 'leaf' : 'lettuce', (t) => ball(t, x, 0.34, z, r, 1, 11, 6), { gloss: 0.35 });
            m.part('ink', (t) => {
              for (const s of [-1, 1]) pipe(t, [v(x, 0.24, z + s * 0.12), v(x, 0.08, z + s * 0.2)], 0.022, 5);
            });
            // Shoes as far as he has got; then socks; then toes.
            const c = i < 6 ? shoes[i % 7]! : i < 9 ? 'snow' : '';
            if (c)
              m.part(
                c,
                (t) => {
                  for (const s of [-1, 1]) {
                    soft(t, x - 0.17, x + 0.07, 0, 0.09, z + s * 0.2 - 0.06, z + s * 0.2 + 0.06, 0.03);
                    if (i < 6)
                      soft(t, x - 0.03, x + 0.07, 0.05, 0.16, z + s * 0.2 - 0.055, z + s * 0.2 + 0.055, 0.02);
                    else pipe(t, [v(x, 0.06, z + s * 0.2), v(x, 0.17, z + s * 0.19)], 0.05, 7);
                  }
                },
                i < 6 ? shiny : matt,
              );
            else
              m.part('ink', (t) => {
                for (const s of [-1, 1]) ball(t, x - 0.03, 0.045, z + s * 0.2, 0.05, 0.7, 7, 4);
              });
          });
        const h = at(0);
        m.at({ at: [h[0] - 0.05, 0.62, h[2]], deg: 24 }, () => {
          m.part(
            'lettuce',
            (t) => {
              ball(t, 0, 0, 0, 0.29, 0.95, 14, 8);
              pipe(t, [v(0, -0.2, 0.05), v(0, -0.36, 0.16)], 0.17, 9);
            },
            { gloss: 0.35 },
          );
          eyes(m, 0, 0.09, -0.2, 0.11, 0.085);
          m.part('ink', (t) => {
            pipe(t, bend([-0.09, -0.09, -0.262], [0, -0.16, -0.29], [0.09, -0.09, -0.262], 5), 0.013, 4);
            for (const s of [-1, 1])
              pipe(t, bend([s * 0.08, 0.24, 0], [s * 0.12, 0.46, 0], [s * 0.22, 0.46, -0.06], 4), 0.016, 5);
          });
          m.part(
            'tomato',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.23, 0.46, -0.06, 0.05, 1, 8, 5);
            },
            shiny,
          );
          m.part('coral', (t) => {
            for (const s of [-1, 1]) ball(t, s * 0.19, -0.04, -0.2, 0.035, 0.7, 7, 3);
          });
          m.at({ at: [0, -0.24, -0.16] }, () => bow(m, 'tomato', 0.26, 0));
          // The card, nearly full.
          m.at({ at: [0.3, -0.14, -0.3], deg: -8, lean: -14 }, () => {
            m.part('lettuce', (t) => pipe(t, [v(-0.1, -0.1, 0.24), v(0.02, -0.08, 0.02)], 0.03, 6));
            m.part('snow', (t) => soft(t, -0.17, 0.17, -0.12, 0.12, -0.012, 0.012, 0.005), matt);
            m.part(
              'tomato',
              (t) => {
                for (let k = 0; k < 10; k++)
                  if (k < 7)
                    board(
                      t,
                      star(5, 0.028, 0.013, -0.12 + (k % 5) * 0.06, 0.045 - Math.floor(k / 5) * 0.075),
                      -0.016,
                      0.005,
                    );
              },
              flat,
            );
            m.part(
              'mist',
              (t) => {
                for (let k = 7; k < 10; k++)
                  board(
                    t,
                    round(7, 0.022, -0.12 + (k % 5) * 0.06, 0.045 - Math.floor(k / 5) * 0.075),
                    -0.016,
                    0.005,
                  );
              },
              flat,
            );
          });
        });
      },
    );
    for (let i = 0; i < o.n; i += 2) {
      const q = at(i);
      m.solidRound(q[0] + 0.1, q[2], 0.3, i ? 0.5 : 0.95);
    }
    m.place([-0.4, 0, 0.98], 'look', 'stand', 0);
  },
});

/** The glass one. There is only the one. */
export const slipper = piece({
  id: 'in_c012_3_slipper',
  name: 'Glass slipper',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.part(
      'snow',
      (t) => {
        drum(t, 0, 0, 0, 0.1, 0.36, 18, 0.03);
        drum(t, 0, 0, 0.1, 0.72, 0.24, 16, 0.02, 0.2);
        drum(t, 0, 0, 0.72, 0.82, 0.34, 18, 0.025);
      },
      satin,
    );
    m.part('plum', (t) => soft(t, -0.25, 0.25, 0.82, 0.96, -0.2, 0.2, 0.06), { gloss: 0.5 });
    m.part(
      'gold',
      (t) => {
        for (const x of [-1, 1]) for (const z of [-1, 1]) ball(t, x * 0.24, 0.89, z * 0.19, 0.035, 1, 7, 4);
      },
      shiny,
    );
    m.toy(
      {
        name: 'glass slipper',
        kind: 'once',
        secs: 3,
        sound: 'chime',
        says: [
          'Size: hers.',
          'Returned at midnight. No receipt.',
          'We’ve only the one. She has the other. We think.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.3 }, () => {
          m.part(
            'ice',
            (t) => {
              // Heel, sole, toe.
              pipe(t, [v(0, 0.97, 0.11), v(0, 1.08, 0.12)], [0.012, 0.03], 7);
              pipe(
                t,
                [v(0, 1.1, 0.13), v(0, 1.08, 0.05), v(0, 1.0, -0.06), v(0, 0.99, -0.15)],
                [0.042, 0.05, 0.05, 0.032],
                9,
              );
              pipe(t, [v(0, 1.12, 0.14), v(0, 1.17, 0.13)], [0.05, 0.045], 9);
              ball(t, 0, 1.005, -0.12, 0.052, 0.8, 9, 5);
            },
            { gloss: 1, glow: 0.55 },
          );
          m.part('snow', (t) => board(t, star(4, 0.035, 0.012, 0, 1.06), -0.17, 0.01), { glow: 1 });
        });
        m.lamp([0, 1.35, -0.2], 'ice', 0.7, 2.2);
      },
    );
    m.part(
      'ice',
      (t) => {
        lathe(t, [p(0.29, 0.82), p(0.29, 1.2), p(0.2, 1.42), p(0, 1.48)], 16);
      },
      { clear: true, gloss: 1, casts: false },
    );
    m.part('gold', (t) => ball(t, 0, 1.51, 0, 0.04, 1, 8, 5), shiny);
    m.place([0.1, 0, -0.95], 'look', 'stand', 180);
  },
});

/** A counter: one very large shoebox, with the lid half off. */
export const counter = piece({
  id: 'in_c012_3_counter',
  name: 'Shoebox counter',
  shelf: 'shop',
  zero: 'middle',
  params: { w: size('Width', 1.9, 1.4, 3, 0.1) },
  build(o, m) {
    const { w } = o;
    m.part('teal', (t) => soft(t, -w / 2, w / 2, 0, 0.84, -0.36, 0.34, 0.03), { gloss: 0.4 });
    m.part(
      'snow',
      (t) => {
        soft(t, -w / 2 - 0.06, w / 2 + 0.06, 0.72, 0.93, -0.42, 0.4, 0.03);
        soft(t, -0.42, 0.42, 0.2, 0.56, -0.372, -0.35, 0.01);
      },
      { gloss: 0.5 },
    );
    m.part(
      'tomato',
      (t) => {
        board(
          t,
          [p(-0.26, 0.29), p(0.16, 0.29), p(0.17, 0.35), p(0.02, 0.4), p(-0.07, 0.5), p(-0.26, 0.5)],
          -0.385,
          0.012,
        );
      },
      flat,
    );
    m.part(
      'ink',
      (t) => {
        soft(t, -0.27, 0.18, 0.262, 0.292, -0.387, -0.37, 0.004);
        for (let i = 0; i < 5; i++)
          soft(t, 0.24 + i * 0.028, 0.252 + i * 0.028, 0.28, 0.48, -0.38, -0.37, 0.002);
      },
      flat,
    );
    m.at({ at: [w / 2 - 0.36, 0.93, 0] }, () =>
      tillOn(m, 'sunflower', [
        'Ker-ching. That’s for the left one.',
        'Would you like the box? You’re in it.',
      ]),
    );
    // One pair, in tissue.
    m.part(
      'icing',
      (t) => {
        for (let i = 0; i < 7; i++)
          ball(t, -w / 2 + 0.34 + cos(i * 0.9) * 0.17, 0.96, sin(i * 0.9) * 0.12, 0.1, 0.55, 7, 4);
      },
      { ...matt, crease: 20 },
    );
    m.part(
      'red',
      (t) => {
        for (const s of [-1, 1]) {
          const x = -w / 2 + 0.34 + s * 0.09;
          pipe(t, [v(x, 1.12, 0.1), v(x, 1.08, 0.02), v(x, 1.03, -0.12)], [0.055, 0.052, 0.05], 8);
          pipe(t, [v(x, 1.0, 0.12), v(x, 1.14, 0.11)], [0.016, 0.05], 6);
        }
      },
      shiny,
    );
    m.place([0.1, 0, 0.78], 'serve', 'serve', 0);
    m.place([0, 0, -0.95], 'shop', 'stand', 180);
  },
});

/** Shoes in pairs, boot-high, each pair on its own step. Some of them match. */
export const wall = piece({
  id: 'in_c012_3_wall',
  name: 'Wall of pairs',
  shelf: 'shop',
  zero: 'back',
  params: { n: count('Across', 3, 1, 6), rows: count('Shelves', 4, 1, 5), seed: count('Whose', 1, 1, 20) },
  build(o, m) {
    const [W, H] = [0.62, 0.52];
    const w = o.n * W + 0.1;
    const h = o.rows * H + 0.2;
    m.part(
      'walnut',
      (t) => {
        for (const s of [-1, 1]) soft(t, s * (w / 2) - 0.035, s * (w / 2) + 0.035, 0, h, -0.42, 0, 0.012);
        for (let j = 0; j <= o.rows; j++)
          soft(t, -w / 2, w / 2, 0.12 + j * H - 0.03, 0.15 + j * H, -0.42, 0, 0.01);
      },
      { gloss: 0.35 },
    );
    const cs = ['tomato', 'teal', 'sunflower', 'blue', 'flamingo', 'plum', 'leaf', 'marigold', 'ink'];
    for (let i = 0; i < o.n * o.rows; i++) {
      const [x, y] = [((i % o.n) + 0.5) * W - (o.n * W) / 2, 0.15 + Math.floor(i / o.n) * H];
      const kind = (i * 3 + o.seed) % 5;
      const c = cs[(i * 5 + o.seed) % 9]!;
      for (const s of [-1, 1])
        m.at({ at: [x + s * 0.115, y, -0.2], deg: s * -7, scale: 1.15 }, () => {
          const col = i === 4 && s > 0 ? 'lagoon' : c;
          if (kind === 0) {
            m.part(
              col,
              (t) => {
                pipe(t, [v(0, 0.3, 0.07), v(0, 0.1, 0.07)], [0.07, 0.062], 8);
                pipe(t, [v(0, 0.075, 0.08), v(0, 0.065, -0.12)], [0.068, 0.06], 8);
                ball(t, 0, 0.065, -0.12, 0.062, 0.9, 8, 4);
              },
              shiny,
            );
            m.part('ink', (t) => soft(t, -0.06, 0.06, 0, 0.03, -0.18, 0.14, 0.01));
          } else if (kind === 1) {
            m.part('snow', (t) => soft(t, -0.065, 0.065, 0, 0.045, -0.18, 0.14, 0.02), satin);
            m.part(
              col,
              (t) => {
                pipe(t, [v(0, 0.075, 0.08), v(0, 0.06, -0.12)], [0.066, 0.055], 8);
                pipe(t, [v(0, 0.08, 0.07), v(0, 0.17, 0.09)], [0.064, 0.058], 8);
              },
              matt,
            );
            m.part(
              'snow',
              (t) => {
                for (let k = 0; k < 3; k++)
                  soft(
                    t,
                    -0.04,
                    0.04,
                    0.12 - k * 0.012,
                    0.132 - k * 0.012,
                    -0.01 - k * 0.04,
                    0.005 - k * 0.04,
                    0.003,
                  );
              },
              flat,
            );
          } else if (kind === 2) {
            m.part(
              col,
              (t) => {
                pipe(
                  t,
                  [v(0, 0.14, 0.11), v(0, 0.12, 0.04), v(0, 0.045, -0.06), v(0, 0.035, -0.15)],
                  [0.045, 0.05, 0.048, 0.028],
                  8,
                );
                pipe(t, [v(0, 0, 0.12), v(0, 0.13, 0.12)], [0.013, 0.036], 6);
              },
              shiny,
            );
          } else if (kind === 3) {
            m.part(
              col,
              (t) => {
                soft(t, -0.065, 0.065, 0, 0.05, -0.17, 0.14, 0.02);
                dome(t, 0, 0.03, -0.08, 0.075, 0.09, 9, 3);
              },
              matt,
            );
            m.part('snow', (t) => ball(t, 0, 0.12, -0.09, 0.034, 1, 7, 4), matt);
          } else {
            m.part(
              col,
              (t) => {
                pipe(t, [v(0, 0.075, 0.09), v(0, 0.07, -0.1)], [0.07, 0.064], 8);
                ball(t, 0, 0.075, -0.11, 0.066, 1, 8, 4);
                lathe(t, [p(0.03, 0.05), p(0, 0.13)], 6, 0, -0.17);
              },
              satin,
            );
            m.part('birch', (t) => {
              soft(t, -0.06, 0.06, 0, 0.03, -0.16, 0.13, 0.01);
            });
          }
        });
    }
    m.place([0, 0, -1.05], 'shop', 'stand', 180);
  },
});

/** Sit here. Foot there. Don’t giggle. */
export const fitting = piece({
  id: 'in_c012_3_fitting',
  name: 'Fitting bench',
  shelf: 'seats',
  zero: 'middle',
  params: { skin: skin('teal') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        for (let i = 0; i < 3; i++) soft(t, -0.72 + i * 0.48, -0.24 + i * 0.48, 0.3, 0.5, -0.26, 0.26, 0.07);
      },
      satin,
    );
    m.part(
      'walnut',
      (t) => {
        soft(t, -0.72, 0.72, 0.22, 0.31, -0.24, 0.24, 0.02);
        for (const x of [-0.62, 0.62])
          for (const z of [-0.17, 0.17])
            lathe(t, [p(0, 0), p(0.035, 0.02), p(0.05, 0.23), p(0, 0.23)], 8, x, z);
      },
      satin,
    );
    m.at({ at: [0.1, 0, -0.72] }, () => {
      m.part(
        'chrome',
        (t) => {
          soft(t, -0.17, 0.17, 0, 0.035, -0.32, 0.28, 0.012);
        },
        shiny,
      );
      m.part(
        'ink',
        (t) => {
          for (let i = 0; i < 8; i++)
            soft(t, 0.05, i % 2 ? 0.1 : 0.14, 0.035, 0.038, -0.26 + i * 0.06, -0.25 + i * 0.06, 0.001);
        },
        flat,
      );
      m.toy(
        {
          name: 'foot measurer',
          kind: 'once',
          secs: 1.6,
          sound: 'slide',
          says: [
            'You’re a nine. And a nine and a bit.',
            'Tickles, doesn’t it.',
            'Heel back. That’s your elbow.',
          ],
        },
        () =>
          m.move({ k: 'open', way: [0, 0, 0.18], time: 0.4 }, () =>
            m.part(
              'tomato',
              (t) => {
                soft(t, -0.19, 0.19, 0.03, 0.09, -0.32, -0.27, 0.012);
              },
              shiny,
            ),
          ),
      );
    });
    m.place([-0.42, 0.5, -0.02], 'shop', 'sit', 0);
  },
});

/** The padded top of the boot, all the way round, and the stitching under it. */
export const collar = piece({
  id: 'in_c012_3_collar',
  name: 'Padded boot top',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 4, 0.5, 12, 0.1),
    h: size('Top at', 4, 2, 6, 0.1),
    skin: skin('tomato'),
    low: size('Seam at', 0.55, 0, 3, 0.05),
  },
  build(o, m) {
    const n = Math.max(1, Math.round(o.w / 0.72));
    const s = o.w / n;
    m.part(
      o.skin,
      (t) => {
        for (let i = 0; i < n; i++)
          soft(
            t,
            (i - n / 2) * s + 0.01,
            (i + 1 - n / 2) * s - 0.01,
            o.h - 0.5,
            o.h - 0.02,
            -0.22,
            0.02,
            0.1,
          );
      },
      { gloss: 0.5 },
    );
    m.part(
      'butter',
      (t) => {
        const k = Math.round(o.w / 0.26);
        for (let i = 0; i < k; i++)
          for (const y of [o.h - 0.62, o.h - 0.72, ...(o.low > 0 ? [o.low, o.low + 0.1] : [])]) {
            const x = ((i + 0.5) / k - 0.5) * o.w;
            facing(
              t,
              [
                v(x - 0.075, y - 0.016, -0.012),
                v(x + 0.075, y - 0.016, -0.012),
                v(x + 0.075, y + 0.016, -0.012),
                v(x - 0.075, y + 0.016, -0.012),
              ],
              [0, 0, -1],
            );
          }
      },
      { crease: 0, casts: false, gloss: 0.3 },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C012-3',
  name: 'Shoe shop',
  w: 9,
  d: 6.4,
  h: 4,
  floor: 'carpet',
  paper: 'plain',
  paint: {
    floor: 'crust',
    floor2: 'crust',
    wall: 'rose',
    wall2: 'flamingo',
    trim: 'walnut',
    one: 'teal',
    two: 'sunflower',
    three: 'tomato',
    wood: 'walnut',
  },
  says: [
    'We’re in the boot. The other one’s in the other town.',
    'They’ll give a bit. They’ll give up, a bit.',
    'Left foot, left foot, left foot. Oh, it’s you again.',
    'Somebody lives in the heel. We don’t ask.',
    'Walk up and down in them. Now slide.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -0.75, w: 1.4, h: 2.4, glass: true, c: 'teal' },
    { kind: 'window', wall: 'front', along: 1.9, w: 2.6, h: 1.7, up: 0.7 },
    { kind: 'window', wall: 'left', along: -0.6, w: 1.2, h: 1.5, up: 2, top: 'round' },
    { kind: 'window', wall: 'right', along: 0.6, w: 1.3, h: 1.5, up: 1.1, top: 'round' },
  ],
  pieces: [
    { p: 'in_c012_3_insole', at: [0, 0, -0.9], o: { l: 5.6, w: 2.3 } },
    { p: 'in_c012_3_collar', wall: ['back', -2.45], o: { w: 4.1, h: 4 } },
    { p: 'in_c012_3_collar', wall: ['back', 3.2], o: { w: 2.6, h: 4 } },
    { p: 'in_c012_3_collar', wall: ['left', 0], o: { w: 6.35, h: 4 } },
    { p: 'in_c012_3_collar', wall: ['right', 0], o: { w: 6.35, h: 4 } },
    { p: 'in_c012_3_laces', wall: ['back', 0.75], o: { w: 2.1, h: 3.9, n: 6 } },
    { p: 'in_c012_3_horn', wall: ['back', -3.55], o: { h: 1.8 } },
    { p: 'in_c012_3_wall', wall: ['back', 3.2], o: { n: 3, rows: 4, seed: 2 } },
    { p: 'in_c012_3_counter', at: [-0.75, 0, 1.3], deg: 6, o: { w: 1.9 } },
    { p: 'in_c012_3_centipede', at: [-2.2, 0, -1.95], deg: 6 },
    { p: 'in_giant', at: [3.35, 0, -2.1], deg: 30, o: { of: 'shoes', s: 4.5, i: 2, turn: true } },
    { p: 'in_c012_3_slipper', at: [1.75, 0, -0.3] },
    { p: 'in_c012_3_fitting', at: [-3.2, 0, 0.35], deg: 40, o: { skin: 'teal' } },
    { p: 'in_pendant', at: [-0.7, 0, 0.6], o: { kind: 'cone', skin: 'teal', drop: 1.1 } },
    { p: 'in_pendant', at: [-2.9, 0, 0.4], o: { kind: 'cone', skin: 'teal', drop: 1.2 } },
    { p: 'in_pendant', at: [1.9, 0, -0.6], o: { kind: 'cone', skin: 'teal', drop: 1.1 } },
  ],
};
export default room;
