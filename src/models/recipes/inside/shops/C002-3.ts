import { books, catSitting } from '../../../kit/shelves/insideHome';
import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import { speck } from '../../../../inside/shell';
import {
  ball,
  bend,
  board,
  box,
  cos,
  drum,
  facing,
  lathe,
  p,
  pipe,
  sin,
  soft,
  star,
  v,
} from '../../../../inside/shapes';
import { flat, matt, mouse, satin, shiny, strip, tillOn } from './_folk';

/** The bookshop under the open book: a stair of them, a door of them, and one that opens by itself. */

const SPINES = ['tomato', 'teal', 'sunflower', 'plum', 'navy', 'coral', 'moss', 'marigold', 'lagoon', 'wine'];

/** One book lying down: w along x, d deep, h thick; its back to −z. */
function lying(m: RoomMaker, w: number, d: number, h: number, c: string, bands = true): void {
  const k = Math.min(0.035, h * 0.18);
  m.part(
    c,
    (t) => {
      soft(t, -w / 2, w / 2, 0, k, -d / 2, d / 2, 0.012);
      soft(t, -w / 2, w / 2, h - k, h, -d / 2, d / 2, 0.012);
      soft(t, -w / 2, w / 2, 0, h, -d / 2 - 0.012, -d / 2 + k, k * 0.45);
    },
    satin,
  );
  m.part(
    'cream2',
    (t) => box(t, -w / 2 + 0.03, w / 2 - 0.03, k, h - k, -d / 2 + k, d / 2 - 0.035, ['y-', 'y+', 'z-']),
    { gloss: 0, crease: 0 },
  );
  if (bands)
    m.part(
      'gold',
      (t) => {
        for (const s of [-1, 1])
          box(
            t,
            s * w * 0.34 - 0.025,
            s * w * 0.34 + 0.025,
            h * 0.1,
            h * 0.9,
            -d / 2 - 0.018,
            -d / 2 - 0.005,
          );
      },
      shiny,
    );
}

/** A stair of books, up to a landing of books. */
export const stairs = piece({
  id: 'in_c002_3_stairs',
  name: 'Stairs of books',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { n: count('Steps', 6, 3, 8), w: size('Landing', 1.7, 1.2, 3, 0.1) },
  build(o, m) {
    const { n, w } = o;
    const [H, D, run] = [0.25, 1.15, 0.36];
    // The landing: as many as there are steps, each a little askew. Its middle is zero; the stair comes up from +x.
    for (let j = 0; j < n; j++)
      m.at({ at: [(speck(j, 3) - 0.5) * 0.08, j * H, -0.72], deg: (speck(j, 5) - 0.5) * 7 }, () =>
        lying(m, w, 1.3, H - 0.008, SPINES[(j * 3 + 1) % SPINES.length]!),
      );
    for (let i = 0; i < n - 1; i++) {
      const x = w / 2 + (n - 1 - i) * run - run / 2 + 0.03;
      for (let j = 0; j <= i; j++)
        m.at({ at: [x, j * H, -D / 2 - 0.05], deg: 90 + (speck(i, j) - 0.5) * 5 }, () => {
          if (j === i || j === 0 || i - j < 2)
            lying(m, D, run + 0.09, H - 0.008, SPINES[(i * 2 + j * 5) % SPINES.length]!, false);
          else
            m.part(
              `${SPINES[(i * 2 + j * 5) % SPINES.length]!}`,
              (t) => soft(t, -D / 2, D / 2, 0, H - 0.008, -run / 2 - 0.045, run / 2 + 0.045, 0.02),
              satin,
            );
        });
      m.step(x - run / 2, x + run / 2 + 0.02, -D - 0.05, -0.05, (i + 1) * H);
      if (i > 0) m.solid(x - run / 2 + 0.06, x + run / 2, -D, -0.05, i * H - 0.06);
    }
    m.step(-w / 2, w / 2 + 0.04, -1.36, -0.05, n * H);
    m.solid(-w / 2, w / 2, -1.34, -0.05, n * H - 0.31);
    // A lamp up there, for the last chapter.
    m.at({ at: [-w / 2 + 0.26, n * H, -0.3] }, () =>
      m.toy(
        {
          name: 'reading lamp',
          on: true,
          dusk: true,
          sound: 'click',
          says: ['One more chapter.', 'Shh. It’s the good bit.'],
        },
        () => {
          m.part(
            'brass',
            (t) => {
              drum(t, 0, 0, 0, 0.04, 0.13, 12, 0.015);
              pipe(t, bend([0, 0.03, 0], [-0.12, 0.95, 0], [0.26, 0.96, -0.04], 6), 0.02, 6);
            },
            shiny,
          );
          m.part('leaf', (t) => lathe(t, [p(0.19, 0.84), p(0.1, 0.99), p(0, 1.01)], 14, 0.27, -0.04), {
            gloss: 0.8,
            glow: 0.35,
            casts: false,
          });
          m.part('bulb', (t) => ball(t, 0.27, 0.87, -0.04, 0.07, 1, 8, 5), { glow: 1 });
          m.lamp([0.27, 0.7, -0.2], 'bulb', 1.2, 4.5);
        },
      ),
    );
  },
});

/** A bookcase of our own: to the ceiling, too full, with somebody's tea on it. */
export const shelves = piece({
  id: 'in_c002_3_case',
  name: 'Wall of books',
  shelf: 'storage',
  zero: 'back',
  params: {
    w: size('Width', 1.8, 0.8, 4, 0.1),
    h: size('Height', 2.8, 1, 4, 0.1),
    skin: skin('walnut'),
    seed: count('Whose', 1, 1, 30),
  },
  build(o, m) {
    caseOf(m, o.w, o.h, o.skin, o.seed);
    m.place([0, 0, -0.95], 'shop', 'stand', 180);
  },
});
function caseOf(m: RoomMaker, w: number, h: number, c: string, seed: number, d = 0.36): void {
  const n = Math.max(2, Math.round(h / 0.44));
  const each = (h - 0.16) / n;
  m.part(
    c,
    (t) => {
      for (const s of [-1, 1])
        soft(t, s * (w / 2 - 0.035) - 0.035, s * (w / 2 - 0.035) + 0.035, 0, h, -d, 0, 0.012);
      soft(t, -w / 2 - 0.05, w / 2 + 0.05, h - 0.03, h + 0.07, -d - 0.05, 0, 0.02);
      soft(t, -w / 2, w / 2, 0, 0.1, -d + 0.02, 0, 0.01);
      for (let i = 1; i < n; i++)
        box(t, -w / 2 + 0.05, w / 2 - 0.05, 0.08 + i * each, 0.115 + i * each, -d + 0.02, 0, ['z+']);
    },
    { gloss: 0.35 },
  );
  m.part(`${c}-`, (t) => box(t, -w / 2 + 0.05, w / 2 - 0.05, 0.1, h, -0.03, -0.01, ['z+']), { crease: 0 });
  for (let i = 0; i < n; i++)
    books(m, -w / 2 + 0.08, w / 2 - 0.08, 0.115 + i * each, -d + 0.21, each - 0.07, seed * 7 + i * 3);
}

/** Pull the red one: round it goes, and there is the office. */
export const secret = piece({
  id: 'in_c002_3_secret',
  name: 'Shelf that turns round',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { w: size('Width', 1.7, 1.2, 2.4, 0.1), h: size('Height', 2.6, 2, 3.4, 0.1) },
  build(o, m) {
    const { w, h } = o;
    // The dark it turns in.
    m.part(
      'walnut',
      (t) => {
        for (const s of [-1, 1])
          soft(t, s * (w / 2 + 0.09) - 0.07, s * (w / 2 + 0.09) + 0.07, 0, h + 0.12, -0.86, 0, 0.02);
        soft(t, -w / 2 - 0.24, w / 2 + 0.24, h + 0.1, h + 0.26, -0.92, 0, 0.03);
      },
      { gloss: 0.35 },
    );
    m.toy(
      {
        name: 'the red book',
        sound: 'creak',
        says: [
          'Oh. Excuse us. We’ll knock next time.',
          'The accounts department. Do not feed.',
          'Everybody pulls the red one.',
        ],
      },
      () =>
        m.move({ k: 'open', axis: [0, 1, 0], at: [0, 0, -0.45], by: 3.14159, time: 1 }, () => {
          m.at({ at: [0, 0, -0.45] }, () => {
            caseOf(m, w, h, 'walnut', 4, 0.36);
            m.part('red', (t) => soft(t, 0.18, 0.3, h * 0.5 - 0.02, h * 0.5 + 0.34, -0.47, -0.05, 0.02), {
              gloss: 0.8,
            });
            m.part(
              'gold',
              (t) => {
                for (const y of [0.05, 0.25])
                  box(t, 0.178, 0.302, h * 0.5 + y, h * 0.5 + y + 0.025, -0.475, -0.46);
              },
              shiny,
            );
            // Round the back: a desk, a lamp, a chart going up, and the head of accounts.
            m.at({ deg: 180 }, () => {
              m.part('wine', (t) => box(t, -w / 2, w / 2, 0.02, h, -0.03, 0), { crease: 0 });
              m.part(
                'larch',
                (t) => {
                  soft(t, -w / 2 + 0.08, w / 2 - 0.08, 0.72, 0.8, -0.42, -0.02, 0.02);
                  for (const s of [-1, 1])
                    soft(t, s * (w / 2 - 0.34) - 0.2, s * (w / 2 - 0.34) + 0.2, 0, 0.73, -0.38, -0.03, 0.02);
                },
                satin,
              );
              m.part(
                'gold',
                (t) => {
                  for (const s of [-1, 1])
                    for (const y of [0.2, 0.44]) ball(t, s * (w / 2 - 0.34), y, -0.39, 0.03, 1, 7, 4);
                },
                shiny,
              );
              m.at({ at: [0.02, 0.8, -0.2], scale: 1.5 }, () => {
                catSitting(m, 'ginger');
                m.part(
                  'ink',
                  (t) => {
                    for (const s of [-1, 1])
                      pipe(
                        t,
                        Array.from({ length: 9 }, (_, i) =>
                          v(
                            s * 0.034 + cos((i / 8) * 6.28) * 0.032,
                            0.315 + sin((i / 8) * 6.28) * 0.032,
                            -0.118,
                          ),
                        ),
                        0.007,
                        4,
                      );
                  },
                  shiny,
                );
              });
              m.part(
                'paper',
                (t) => {
                  soft(t, 0.36, 0.62, 0.8, 0.9, -0.34, -0.12, 0.01);
                  soft(t, -0.62, -0.4, 0.8, 0.84, -0.3, -0.12, 0.01);
                },
                matt,
              );
              m.part(
                'paper',
                (t) => board(t, [p(-0.55, 1.62), p(0.55, 1.62), p(0.55, 2.2), p(-0.55, 2.2)], -0.05, 0.03),
                matt,
              );
              m.part(
                'tomato',
                (t) =>
                  pipe(
                    t,
                    [
                      v(0.45, 1.72, -0.06),
                      v(0.2, 1.86, -0.06),
                      v(0.05, 1.8, -0.06),
                      v(-0.2, 2.02, -0.06),
                      v(-0.45, 2.12, -0.06),
                    ],
                    0.022,
                    5,
                  ),
                satin,
              );
              m.part(
                'sunflower',
                (t) => lathe(t, [p(0.13, 0.98), p(0.07, 1.14), p(0, 1.15)], 10, -0.5, -0.2),
                { glow: 0.8 },
              );
              m.part('brass', (t) => pipe(t, [v(-0.5, 0.8, -0.2), v(-0.5, 1.02, -0.2)], 0.018, 5), shiny);
              m.lamp([-0.4, 1.2, -0.7], 'bulb', 0.9, 3.5);
            });
          });
        }),
    );
    m.solid(-w / 2 - 0.16, w / 2 + 0.16, -0.86, 0, 2.6);
  },
});

/** One big book open on a stand. Turn the page: up it pops. */
export const popup = piece({
  id: 'in_c002_3_popup',
  name: 'Pop-up book',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { w: size('How big', 2, 1.2, 3.4, 0.1) },
  build(o, m) {
    const { w } = o;
    const d = w * 0.36;
    m.part(
      'walnut',
      (t) => {
        soft(t, -w * 0.3, w * 0.3, 0, 0.08, -d * 0.6, d * 0.6, 0.03);
        soft(t, -w * 0.12, w * 0.12, 0.06, 0.46, -d * 0.35, d * 0.35, 0.04);
      },
      satin,
    );
    const page = (s: number, lift: number) =>
      [0, 0.16, 0.38, 0.68, 1].map(
        (k) =>
          [
            s * k * w * 0.49,
            0.56 + lift * [0.3, 0.95, 1, 0.72, 0.42][Math.round([0, 0.16, 0.38, 0.68, 1].indexOf(k))]!,
          ] as const,
      );
    m.part(
      'teal',
      (t) => {
        for (const s of [-1, 1])
          board(
            t,
            [p(0, 0.46), p(s * w * 0.52, 0.52), p(s * w * 0.52, 0.56), p(0, 0.51)],
            -d - 0.05,
            d * 2 + 0.1,
          );
      },
      satin,
    );
    m.part(
      'cream2',
      (t) => {
        for (const s of [-1, 1]) {
          const q = page(s, 0.1);
          for (let i = 0; i + 1 < q.length; i++) {
            const [a, b] = [q[i]!, q[i + 1]!];
            facing(t, [v(a[0], a[1], -d), v(b[0], b[1], -d), v(b[0], b[1], d), v(a[0], a[1], d)], [0, 1, 0]);
            for (const z of [-1, 1])
              facing(
                t,
                [v(a[0], 0.52, z * d), v(b[0], 0.54, z * d), v(b[0], b[1], z * d), v(a[0], a[1], z * d)],
                [0, 0, z],
              );
          }
          const e = q[4]!;
          facing(t, [v(e[0], 0.54, -d), v(e[0], 0.54, d), v(e[0], e[1], d), v(e[0], e[1], -d)], [s, 0, 0]);
        }
      },
      { gloss: 0.1, crease: 60 },
    );
    // What it says: a story, with a picture.
    m.part(
      'dusk',
      (t) => {
        for (let i = 0; i < 6; i++)
          box(
            t,
            w * 0.14,
            w * (0.4 - (i % 3) * 0.05),
            0.664 - i * 0.0005,
            0.668,
            d * 0.62 - i * 0.17 * w * 0.5,
            d * 0.62 - i * 0.17 * w * 0.5 + 0.03,
          );
      },
      { ...flat, gloss: 0 },
    );
    m.part(
      'meadow',
      (t) =>
        facing(
          t,
          [
            v(-w * 0.44, 0.665, -d * 0.8),
            v(-w * 0.1, 0.675, -d * 0.8),
            v(-w * 0.1, 0.675, d * 0.1),
            v(-w * 0.44, 0.665, d * 0.1),
          ],
          [0, 1, 0],
        ),
      flat,
    );
    m.toy(
      {
        name: 'big book',
        kind: 'once',
        secs: 5,
        sound: 'pop',
        says: [
          'Once upon a time, POP.',
          'Chapter two is all dragon.',
          'It’s never the same castle twice. Well, it is.',
        ],
      },
      () => {
        const up = (rate: number, make: () => void) =>
          m.move({ k: 'flicker', at: [0, 0.64, 0], by: 0.012, rate }, make);
        up(0.5, () => {
          m.part(
            'periwinkle',
            (t) => {
              board(
                t,
                [
                  p(-0.62, 0.62),
                  p(0.62, 0.62),
                  p(0.62, 1.12),
                  p(0.5, 1.12),
                  p(0.5, 1.02),
                  p(0.36, 1.02),
                  p(0.36, 1.12),
                  p(0.2, 1.12),
                  p(0.2, 1.02),
                  p(-0.2, 1.02),
                  p(-0.2, 1.12),
                  p(-0.36, 1.12),
                  p(-0.36, 1.02),
                  p(-0.5, 1.02),
                  p(-0.5, 1.12),
                  p(-0.62, 1.12),
                ],
                0.12,
                0.05,
              );
            },
            matt,
          );
          for (const [x, h, c] of [
            [-0.62, 1.42, 'lilac'],
            [0.62, 1.5, 'lilac'],
            [0, 1.72, 'powder'],
          ] as const) {
            m.part(
              c,
              (t) =>
                board(
                  t,
                  [p(x - 0.16, 0.62), p(x + 0.16, 0.62), p(x + 0.16, h), p(x - 0.16, h)],
                  x ? 0.02 : 0.2,
                  0.05,
                ),
              matt,
            );
            m.part(
              'tomato',
              (t) => board(t, [p(x - 0.22, h), p(x + 0.22, h), p(x, h + 0.36)], x ? 0.01 : 0.19, 0.06),
              matt,
            );
            m.part(
              'sunflower',
              (t) =>
                board(
                  t,
                  [
                    p(x - 0.05, h - 0.32),
                    p(x + 0.05, h - 0.32),
                    p(x + 0.05, h - 0.18),
                    p(x, h - 0.12),
                    p(x - 0.05, h - 0.18),
                  ],
                  x ? 0.005 : 0.185,
                  0.02,
                ),
              { glow: 0.6 },
            );
          }
          m.part(
            'oak',
            (t) =>
              board(t, [p(-0.12, 0.62), p(0.12, 0.62), p(0.12, 0.86), p(0, 0.95), p(-0.12, 0.86)], 0.1, 0.03),
            matt,
          );
        });
        up(0.8, () => {
          m.part(
            'leaf',
            (t) => {
              board(
                t,
                [
                  p(0.12, 0.62),
                  p(0.66, 0.62),
                  p(0.72, 0.84),
                  p(0.56, 0.94),
                  p(0.5, 1.2),
                  p(0.3, 1.28),
                  p(0.1, 1.2),
                  p(0.26, 1.08),
                  p(0.3, 0.9),
                  p(0.12, 0.8),
                ],
                -0.34,
                0.05,
              );
            },
            matt,
          );
          m.part(
            'sunflower',
            (t) => {
              board(t, [p(0.58, 0.95), p(0.68, 1.1), p(0.72, 0.9)], -0.33, 0.04);
              board(t, [p(0.53, 1.06), p(0.66, 1.2), p(0.62, 1.0)], -0.33, 0.04);
            },
            matt,
          );
          m.part('flame', (t) => board(t, star(6, 0.17, 0.07, -0.08, 1.16), -0.35, 0.04), { glow: 0.9 });
          m.part('ink', (t) => ball(t, 0.26, 1.2, -0.355, 0.022, 1, 6, 3), shiny);
        });
      },
    );
    m.solid(-w * 0.5, w * 0.5, -d, d, 0.72);
    m.place([-w * 0.24, 0, -d - 0.42], 'learn', 'stand', 180);
  },
});

/** The bookmark, let down from the roof all the way to the door. */
export const bookmark = piece({
  id: 'in_c002_3_bookmark',
  name: 'Bookmark runner',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { l: size('Length', 3.4, 1, 6, 0.1), w: size('Width', 1.1, 0.4, 2, 0.05) },
  build(o, m) {
    const { l, w } = o;
    m.part(
      'sunflower',
      (t) => {
        facing(
          t,
          [
            v(-w / 2, 0.012, -l / 2 + w * 0.42),
            v(w / 2, 0.012, -l / 2 + w * 0.42),
            v(w / 2, 0.012, l / 2),
            v(-w / 2, 0.012, l / 2),
          ],
          [0, 1, 0],
        );
        for (const s of [-1, 1])
          facing(
            t,
            [
              v(0, 0.012, -l / 2 + w * 0.42),
              v((s * w) / 2, 0.012, -l / 2 + w * 0.42),
              v((s * w) / 2, 0.012, -l / 2),
            ],
            [0, 1, 0],
          );
      },
      { ...flat, gloss: 0.4 },
    );
    m.part(
      'marigold',
      (t) => {
        for (const s of [-1, 1])
          strip(t, [v(s * w * 0.4, 0.015, l / 2 - 0.05), v(s * w * 0.4, 0.015, -l / 2 + w * 0.36)], 0.05);
      },
      flat,
    );
  },
});

/** The ladder that goes along the shelves by itself when it is wanted. */
export const ladder = piece({
  id: 'in_c002_3_ladder',
  name: 'Ladder on a rail',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { w: size('Length of the rail', 3.4, 1.4, 6, 0.1), h: size('Height', 2.5, 1.6, 3.6, 0.1) },
  build(o, m) {
    const { w, h } = o;
    m.part('brass', (t) => pipe(t, [v(-w / 2, h, -0.46), v(w / 2, h, -0.46)], 0.025, 6), shiny);
    m.toy(
      {
        name: 'ladder',
        kind: 'once',
        secs: 4,
        sound: 'slide',
        says: ['Whee, quietly.', 'It knows where you’re going.', 'Hold on. Not to the books.'],
      },
      () =>
        m.move({ k: 'bob', way: [w - 0.9, 0, 0], every: 4 }, () => {
          const x = -w / 2 + 0.45;
          m.part(
            'larch',
            (t) => {
              for (const s of [-1, 1])
                pipe(t, [v(x + s * 0.24, 0.07, -0.95), v(x + s * 0.24, h + 0.12, -0.48)], 0.036, 6);
              for (let i = 1; i < 8; i++) {
                const k = i / 8;
                pipe(
                  t,
                  [v(x - 0.24, 0.07 + k * h, -0.95 + k * 0.45), v(x + 0.24, 0.07 + k * h, -0.95 + k * 0.45)],
                  0.026,
                  5,
                );
              }
            },
            satin,
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) ball(t, x + s * 0.24, 0.06, -0.96, 0.06, 1, 8, 4);
            },
            shiny,
          );
          // Its passenger.
          m.at({ at: [x, 0.09 + (5 / 8) * h, -0.95 + (5 / 8) * 0.45], deg: 12 }, () =>
            mouse(m, 'mist', 1.15),
          );
        }),
    );
  },
});

/** The desk: a till on somebody's collected works. */
export const desk = piece({
  id: 'in_c002_3_desk',
  name: 'Counter of books',
  shelf: 'shop',
  zero: 'middle',
  params: { w: size('Width', 1.7, 1, 3, 0.1) },
  build(o, m) {
    const { w } = o;
    for (const s of [-1, 1])
      for (let j = 0; j < 5; j++)
        m.at(
          {
            at: [s * (w / 2 - 0.36) + (speck(j, s + 2) - 0.5) * 0.07, j * 0.18, 0],
            deg: (speck(j, s + 5) - 0.5) * 16,
          },
          () => lying(m, 0.66, 0.52, 0.174, SPINES[(j * 2 + s + 4) % SPINES.length]!),
        );
    m.part('larch', (t) => soft(t, -w / 2 - 0.06, w / 2 + 0.06, 0.9, 0.98, -0.36, 0.34, 0.025), satin);
    m.at({ at: [w / 2 - 0.35, 0.98, 0] }, () =>
      tillOn(m, 'brass', ['Ker-ching. And you may finish the page.', 'We give change in bookmarks.']),
    );
    for (let j = 0; j < 4; j++)
      m.at({ at: [-w / 2 + 0.36, 0.98 + j * 0.08, 0.02], deg: j * 13 - 18 }, () =>
        lying(m, 0.36, 0.27, 0.076, SPINES[(j * 3) % SPINES.length]!, false),
      );
    m.part('leaf', (t) => ball(t, -w / 2 + 0.36, 1.36, 0.02, 0.075, 0.95, 9, 5), shiny);
    m.place([0.1, 0, 0.75], 'serve', 'serve', 0);
    m.place([0.2, 0, -0.85], 'shop', 'stand', 180);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C002-3',
  name: 'Bookshop',
  w: 8.4,
  d: 6,
  h: 3.6,
  floor: 'boards',
  paper: 'dado',
  paint: {
    floor: 'pinewood',
    floor2: 'larch',
    wall: 'verdigris',
    wall2: 'teal',
    trim: 'larch',
    wood: 'walnut',
    one: 'teal',
    two: 'tomato',
    three: 'sunflower',
  },
  says: [
    'He went up there in April. He’s on volume nine.',
    'Have you read it? No, me neither. It’s holding the desk up.',
    'If you can’t find it, ask the cat. Pull the red one.',
    'Shh. Oh, it’s a shop. Never mind. Shh anyway.',
    'All the endings are at the back.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.4, h: 2.4, glass: true, c: 'teal' },
    { kind: 'window', wall: 'front', along: 2.6, w: 1.9, h: 1.6, up: 0.8 },
    { kind: 'window', wall: 'front', along: -2.6, w: 1.9, h: 1.6, up: 0.8 },
    { kind: 'window', wall: 'right', along: 0.5, w: 1.4, h: 1.5, up: 1.05, bars: 'grid' },
    { kind: 'window', wall: 'back', along: -0.35, w: 1, h: 1.5, up: 1.35, top: 'arch', bars: 'grid' },
  ],
  pieces: [
    { p: 'in_c002_3_stairs', wall: ['back', 3], o: { n: 6, w: 1.7 } },
    { p: 'in_armchair', at: [-3.1, 1.5, 2.2], deg: 18, o: { skin: 'tomato', pillow: 'sunflower' } },
    { p: 'in_c002_3_secret', wall: ['back', -2.1], o: { w: 1.7, h: 2.7 } },
    { p: 'in_c002_3_case', wall: ['left', -1.25], o: { w: 1.9, h: 2.9, seed: 2 } },
    { p: 'in_c002_3_case', wall: ['left', 0.65], o: { w: 1.9, h: 2.9, seed: 5 } },
    { p: 'in_c002_3_ladder', wall: ['left', -0.3], o: { w: 3.7, h: 2.55 } },
    { p: 'in_c002_3_desk', at: [1.55, 0, 0.55], deg: 20, o: { w: 1.7 } },
    { p: 'in_c002_3_bookmark', at: [0, 0, -1.45], o: { l: 2.9, w: 1.15 } },
    { p: 'in_c002_3_popup', at: [-1.05, 0, 0.05], deg: -8, o: { w: 1.9 } },
    { p: 'in_book_pile', at: [-3.55, 0, -0.5], o: { n: 11, s: 1.7 } },
    { p: 'in_book_pile', at: [-2.75, 0, -2.2], o: { n: 8, s: 1.9 } },
    { p: 'in_beanbag', at: [-3.35, 0, -1.6], deg: 40, o: { skin: 'sunflower' } },
    {
      p: 'in_island',
      at: [2.55, 0, -2.0],
      deg: 12,
      o: { kind: 'crates', of: 'books', w: 1.2, skin: 'teal' },
    },
    { p: 'in_pendant', at: [1.55, 0, 0.4], o: { kind: 'ball', skin: 'sunflower', drop: 0.9 } },
    { p: 'in_pendant', at: [-1.05, 0, -0.6], o: { kind: 'ball', skin: 'sunflower', drop: 0.7 } },
  ],
};
export default room;
