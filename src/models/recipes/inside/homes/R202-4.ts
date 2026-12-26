import { catSitting } from '../../../kit/shelves/insideHome';
import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import type { RoomMaker } from '../../../../inside/maker';
import {
  ball,
  bend,
  board,
  box,
  cos,
  drum,
  facing,
  heart,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  star,
  v,
  type P2,
  type V3,
} from '../../../../inside/shapes';
import { cloth, disc, eyes, flat, glasses, lit, matt, satin, shiny } from './_tower';
import { mat } from './_pair';
import { flower } from './_terraces';

/** Print on the wall: a page of it, with a great painted letter that isn't one. */
export const print = piece({
  id: 'in_r202_4_print',
  name: 'A page for a wall',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 2, 0.4, 8, 0.1),
    h: size('Height', 1.2, 0.2, 3, 0.1),
    start: { kind: 'yes', name: 'Begins a chapter', def: false },
  },
  build(o, m) {
    const step = 0.15;
    const n = Math.floor(o.h / step);
    const box0 = o.start ? 0.62 : 0;
    m.part(
      'mist-',
      (t) => {
        for (let i = 0; i < n; i++) {
          const y = o.h - (i + 0.5) * step;
          // (Words, by their lengths; a paragraph ends short.)
          let x = o.w / 2 - (o.start && i * step < 0.62 ? box0 + 0.08 : 0);
          const end = -o.w / 2 + (i % 5 === 4 ? o.w * 0.45 : 0);
          for (let k = 0; x > end + 0.08; k++) {
            const l = 0.09 + 0.05 * ((i * 7 + k * 5) % 5);
            const to = Math.max(end, x - l);
            box(t, to, x, y - 0.022, y + 0.022, -0.012, 0, ['z+']);
            x = to - 0.06;
          }
        }
      },
      flat,
    );
    if (o.start) {
      const [x, y] = [o.w / 2 - 0.29, o.h - 0.3];
      m.part('tomato', (t) => soft(t, x - 0.29, x + 0.29, y - 0.29, y + 0.29, -0.02, 0, 0.01), flat);
      m.part(
        'gold',
        (t) => {
          for (const s of [-1, 1]) {
            box(t, x - 0.26, x + 0.26, y + s * 0.25 - 0.012, y + s * 0.25 + 0.012, -0.026, -0.018);
            box(t, x + s * 0.25 - 0.012, x + s * 0.25 + 0.012, y - 0.26, y + 0.26, -0.026, -0.018);
          }
          board(t, star(8, 0.19, 0.1, x, y), -0.034, 0.014);
        },
        { ...flat, gloss: 1 },
      );
      m.part(
        'leaf',
        (t) => {
          for (const s of [-1, 1])
            pipe(
              t,
              bend(
                [x + s * 0.2, y + 0.2, -0.03],
                [x + s * 0.05, y + 0.02, -0.03],
                [x + s * 0.2, y - 0.2, -0.03],
                5,
              ),
              [0.012, 0.018, 0.022, 0.018, 0.012, 0.008],
              5,
            );
        },
        flat,
      );
    }
  },
});

/** A spine: `w` wide, `h` high, standing with its back to us at −z. Bands, a label with a picture. */
function spine(m: RoomMaker, w: number, h: number, d: number, c: string, c2: string, sign: number): void {
  m.part(
    c,
    (t) => {
      soft(t, -w / 2, w / 2, 0, h, -d, -d + 0.09, 0.04);
      for (const s of [-1, 1])
        soft(t, s * (w / 2 - 0.02) - 0.02, s * (w / 2 - 0.02) + 0.02, 0, h, -d + 0.03, 0, 0.015);
    },
    satin,
  );
  m.part(
    'cream2',
    (t) => soft(t, -w / 2 + 0.035, w / 2 - 0.035, 0.03, h - 0.05, -d + 0.06, -0.02, 0.01),
    matt,
  );
  m.part(
    c2,
    (t) => {
      for (const y of [0.13, 0.2, h - 0.2, h - 0.13])
        box(t, -w / 2 + 0.01, w / 2 - 0.01, y - 0.016, y + 0.016, -d - 0.008, -d + 0.02);
    },
    flat,
  );
  const y = h * 0.62;
  m.part(
    c2,
    (t) => {
      if (sign === 0) board(t, star(5, w * 0.3, w * 0.14, 0, y), -d - 0.012, 0.014);
      else if (sign === 1) {
        for (let i = 0; i < 3; i++)
          box(t, -w * 0.28, w * 0.28 - i * w * 0.1, y - i * 0.09 - 0.02, y - i * 0.09 + 0.02, -d - 0.01, -d);
      } else if (sign === 2)
        board(
          t,
          [p(0, y + w * 0.32), p(-w * 0.22, y), p(0, y - w * 0.32), p(w * 0.22, y)],
          -d - 0.012,
          0.014,
        );
      else drum(t, 0, -d, y - 0.02, y + 0.02, w * 0.2, 12, 0.01);
    },
    flat,
  );
}

/** The great shelf along the back wall: every spine a cupboard, but one of them, which is a door to somewhere. */
export const shelf = piece({
  id: 'in_r202_4_spines',
  name: 'Shelf of great books',
  shelf: 'storage',
  zero: 'back',
  solid: 'own',
  params: {},
  build(_o, m) {
    const d = 0.62;
    const row: [number, number, string, string, number][] = [
      [0.55, 2.35, 'tomato', 'cream2', 0],
      [0.42, 2.05, 'lagoon', 'sunflower', 1],
      [0.6, 2.5, 'navy', 'gold', 2],
      [0.62, 2.2, 'sunflower', 'tomato', 0],
      [0.4, 1.95, 'plum', 'icing', 1],
      [0.52, 2.4, 'teal', 'cream2', 2],
      [0.36, 1.8, 'coral', 'navy', 1],
    ];
    const W = row.reduce((s, r) => s + r[0] + 0.02, 0) + 0.7;
    m.solid(-W / 2, W / 2, -d, 0, 2.4);
    m.part(
      'trim',
      (t) => {
        soft(t, -W / 2 - 0.08, W / 2 + 0.08, 0, 0.12, -d - 0.12, 0, 0.03);
      },
      satin,
    );
    let x = W / 2;
    row.forEach(([w, h, c, c2, sign], i) => {
      x -= w / 2 + 0.01;
      const put = () => m.at({ at: [x, 0.12, 0] }, () => spine(m, w, h, d, c, c2, sign));
      if (i === 3) {
        m.toy(
          {
            name: 'one of the books',
            sound: 'creak',
            says: [
              'Every shelf has one of these.',
              'Shh. He’s at the exciting bit.',
              'You found it. Everybody finds it.',
            ],
          },
          () => {
            const at = x;
            m.move({ k: 'open', way: [0, 0, -0.02] }, () =>
              m.move({ k: 'open', axis: [0, 1, 0], at: [at + w / 2, 0, -d], by: 1.9 }, put),
            );
            // Behind it: a cat, a lamp, and a book of his own.
            m.part('mahogany', (t) => box(t, at - w / 2, at + w / 2, 0.12, 2.2, -0.05, -0.02), matt);
            m.at({ at: [at, 0.12, -0.3] }, () => {
              m.part('three', (t) => drum(t, 0, 0, 0, 0.42, 0.24, 14, 0.05), matt);
              m.at({ at: [0, 0.42, 0.02], scale: 1.15 }, () => catSitting(m, 'tabby'));
            });
            m.part('bulb', (t) => ball(t, at, 1.62, -0.32, 0.09, 1, 10, 6), lit);
            m.part('brass', (t) => pipe(t, [v(at, 1.7, -0.32), v(at, 2.3, -0.32)], 0.01, 4));
            m.lamp([at, 1.5, -0.6], 'bulb', 1.1, 3.4);
          },
        );
      } else put();
      x -= w / 2 + 0.01;
    });
    // The last one has been leaning on the others for years.
    m.at({ at: [x - 0.36, 0.14, 0], tip: -11 }, () => spine(m, 0.4, 2.1, d, 'leaf', 'cream2', 0));
  },
});

/** A bookworm in spectacles, looking out of chapter nine. */
export const worm = piece({
  id: 'in_r202_4_worm',
  name: 'Book with somebody in it',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: {
    skin: skin('navy', 'Cover'),
    worm: skin('leaf', 'Bookworm'),
    s: size('How big', 1, 0.6, 1.6, 0.05),
  },
  build: (o, m) =>
    m.at({ scale: o.s }, () => {
      const [w, h, d] = [1.05, 1.45, 0.34];
      m.solid(-w / 2, w / 2, -d, 0.02, h);
      // The book stands on its end, its covers a hand apart, with a hole eaten through its middle.
      m.part(
        o.skin,
        (t) => {
          soft(t, -w / 2 - 0.03, w / 2 + 0.03, 0, h + 0.04, -0.05, 0, 0.02);
          soft(t, -w / 2 - 0.04, -w / 2 + 0.03, 0, h + 0.04, -d, 0, 0.03);
        },
        satin,
      );
      const [cx, cy, r] = [0.03, 0.86, 0.26];
      m.part(
        'cream2',
        (t) => {
          const N = 20;
          const edge = (a: number): P2 => {
            const [c, s] = [cos(a), sin(a)];
            const k = Math.min(
              Math.abs(c) > 1e-6 ? (c > 0 ? w / 2 - 0.02 - cx : w / 2 - 0.02 + cx) / Math.abs(c) : 9,
              Math.abs(s) > 1e-6 ? (s > 0 ? h - cy : cy - 0.04) / Math.abs(s) : 9,
            );
            return [cx + c * k, cy + s * k];
          };
          const hole = (a: number, i: number): P2 => {
            const q = r * (1 + 0.05 * (i % 2 ? 1 : -1));
            return [cx + cos(a) * q, cy + sin(a) * q];
          };
          const corners = [0.7, 2.44, 3.84, 5.58];
          const turns = [...Array.from({ length: N }, (_, i) => (i / N) * 6.28319), ...corners].sort(
            (a, b) => a - b,
          );
          turns.forEach((a, i) => {
            const b = i + 1 < turns.length ? turns[i + 1]! : 6.28319;
            const [p0, p1, q0, q1] = [edge(a), edge(b), hole(a, i), hole(b, (i + 1) % turns.length)];
            facing(
              t,
              [
                v(p0[0], p0[1], -d + 0.05),
                v(p1[0], p1[1], -d + 0.05),
                v(q1[0], q1[1], -d + 0.05),
                v(q0[0], q0[1], -d + 0.05),
              ],
              [0, 0, -1],
            );
            facing(
              t,
              [
                v(q0[0], q0[1], -d + 0.05),
                v(q1[0], q1[1], -d + 0.05),
                v(q1[0], q1[1], -0.05),
                v(q0[0], q0[1], -0.05),
              ],
              [cx - q0[0], cy - q0[1], 0],
            );
          });
          box(t, w / 2 - 0.03, w / 2 - 0.015, 0.04, h, -d + 0.05, -0.04);
          box(t, -w / 2, w / 2 - 0.015, h - 0.01, h, -d + 0.05, -0.04);
        },
        { gloss: 0, crease: 20 },
      );
      m.part(
        'mist-',
        (t) => {
          for (let i = 0; i < 8; i++) {
            const y = h - 0.12 - i * 0.16;
            const near = Math.abs(y - cy) < r + 0.05;
            for (const [a, b] of near
              ? ([
                  [-w / 2 + 0.08, cx - r - 0.07],
                  [cx + r + 0.07, w / 2 - 0.09],
                ] as const)
              : ([[-w / 2 + 0.08, w / 2 - 0.09]] as const))
              box(t, a, b, y - 0.017, y + 0.017, -d + 0.042, -d + 0.05, ['z+']);
          }
        },
        flat,
      );
      m.toy(
        {
          name: 'bookworm',
          sound: 'pop',
          says: [
            '“Chapter nine. Delicious.”',
            '“Don’t tell me how it ends. I’m coming to it.”',
            '“I only read it for the paper.”',
          ],
        },
        () => {
          m.move(
            { k: 'open', way: [-0.02, 0.04, -0.3] },
            () =>
              m.move({ k: 'swing', axis: [0, 0, 1], at: [cx, cy - 0.2, 0], by: 0.05, every: 2.4 }, () => {
                m.part(
                  o.worm,
                  (t) => {
                    ball(t, cx, cy + 0.03, -d - 0.04, 0.22, 0.95, 14, 8);
                    pipe(t, [v(cx, cy - 0.02, -d + 0.1), v(cx, cy - 0.05, -0.02)], 0.16, 12);
                  },
                  satin,
                );
                m.part(
                  `${o.worm}+`,
                  (t) => {
                    ball(t, cx, cy - 0.06, -d - 0.17, 0.095, 0.6, 9, 4);
                  },
                  satin,
                );
                m.at({ at: [cx, 0, 0] }, () => {
                  eyes(m, 0.09, cy + 0.09, -d - 0.21, 0.07);
                  glasses(m, 0.094, cy + 0.09, -d - 0.29, 0.092, 'tomato');
                });
                m.part(
                  'ink',
                  (t) =>
                    pipe(
                      t,
                      bend(
                        [cx - 0.07, cy - 0.06, -d - 0.25],
                        [cx, cy - 0.13, -d - 0.27],
                        [cx + 0.07, cy - 0.06, -d - 0.25],
                        4,
                      ),
                      0.011,
                      4,
                    ),
                  flat,
                );
                m.part(
                  'sunflower',
                  (t) => {
                    for (const s of [-1, 1]) {
                      pipe(
                        t,
                        [v(cx + s * 0.07, cy + 0.2, -d + 0.02), v(cx + s * 0.11, cy + 0.34, -d)],
                        0.012,
                        5,
                      );
                      ball(t, cx + s * 0.11, cy + 0.36, -d, 0.032, 1, 7, 4);
                    }
                  },
                  satin,
                );
              }),
            false,
          );
        },
      );
      // A lamp clipped to the top of the page, so that it can finish the chapter.
      m.toy(
        {
          name: 'page lamp',
          sound: 'click',
          dusk: true,
          says: ['It reads in bed. It eats in bed. Same thing.'],
        },
        () => {
          m.part(
            'tomato',
            (t) => {
              soft(t, -0.3, -0.18, h - 0.04, h + 0.12, -d - 0.02, -0.08, 0.02);
              pipe(
                t,
                bend([-0.24, h + 0.1, -0.2], [-0.24, h + 0.5, -0.2], [-0.24, h + 0.36, -d - 0.24], 6),
                0.018,
                6,
              );
              lathe(t, [p(0.12, h + 0.2), p(0.05, h + 0.36), p(0, h + 0.38)], 12, -0.24, -d - 0.26);
            },
            shiny,
          );
          m.part('bulb', (t) => ball(t, -0.24, h + 0.22, -d - 0.26, 0.075, 1, 9, 5), lit);
          m.lamp([-0.2, h + 0.1, -d - 0.34], 'bulb', 1.15, 4.4);
        },
      );
      // Crumbs: the vowels, mostly.
      m.part(
        'cream2',
        (t) => {
          for (let i = 0; i < 7; i++)
            disc(t, -0.3 + ((i * 0.37) % 1) * 0.9, 0.012, -d - 0.08 - ((i * 0.53) % 1) * 0.3, 0.035, 6);
        },
        flat,
      );
    }),
});

/** A bed that is a paperback, and the quilt another, left open face down to keep the place. */
export const paperback = piece({
  id: 'in_r202_4_bed',
  name: 'Paperback bed',
  shelf: 'beds',
  zero: 'back',
  params: { w: size('Width', 1.6, 0.9, 2, 0.1), skin: skin('two', 'Cover'), quilt: skin('one', 'Quilt') },
  build(o, m) {
    const [w, l] = [o.w, 1.95];
    m.part(
      o.skin,
      (t) => {
        soft(t, -w / 2 - 0.05, w / 2 + 0.05, 0.03, 0.09, -l, -0.02, 0.02);
        soft(t, -w / 2 - 0.05, w / 2 + 0.05, 0.34, 0.4, -l, -0.02, 0.02);
        soft(t, w / 2 - 0.02, w / 2 + 0.07, 0.03, 0.4, -l, -0.02, 0.03);
      },
      satin,
    );
    m.part('cream2', (t) => soft(t, -w / 2, w / 2 - 0.02, 0.08, 0.35, -l + 0.04, -0.05, 0.01), matt);
    m.part(
      'linen-',
      (t) => {
        for (let i = 0; i < 3; i++)
          box(t, -w / 2 - 0.004, w / 2, 0.13 + i * 0.07, 0.14 + i * 0.07, -l + 0.036, -0.05);
      },
      flat,
    );
    m.part(
      'snow',
      (t) => {
        soft(t, -w / 2 + 0.03, w / 2 - 0.03, 0.39, 0.5, -l + 0.06, -0.06, 0.04);
        for (const s of w > 1.2 ? [-1, 1] : [0])
          soft(t, s * w * 0.24 - 0.28, s * w * 0.24 + 0.28, 0.48, 0.62, -0.46, -0.1, 0.06);
      },
      matt,
    );
    // The quilt: open, face down, its spine along the middle.
    const roof = (x: number) => 0.52 + 0.17 * (1 - Math.abs(x) / (w / 2 + 0.1));
    m.part(
      o.quilt,
      (t) => {
        for (const s of [-1, 1])
          cloth(t, [
            [v(s * 0.03, roof(0), -l - 0.03), v(s * 0.03, roof(0), -0.62)],
            [v(s * (w / 4), roof(w / 4), -l - 0.03), v(s * (w / 4), roof(w / 4), -0.62)],
            [
              v(s * (w / 2 + 0.1), roof(w / 2 + 0.1) - 0.03, -l - 0.03),
              v(s * (w / 2 + 0.1), roof(w / 2 + 0.1) - 0.03, -0.62),
            ],
          ]);
        pipe(t, [v(0, roof(0) - 0.005, -l - 0.03), v(0, roof(0) - 0.005, -0.62)], 0.04, 7);
      },
      satin,
    );
    m.part(
      'trim',
      (t) => {
        for (const s of [-1, 1]) {
          const at = (x: number, z: number): V3 => [s * x, roof(x) + 0.012, z];
          const q: V3[] = Array.from({ length: 10 }, (_, i) => {
            const a = (i / 10) * 6.28319;
            const k = i % 2 ? 0.1 : 0.21;
            return at(w / 4 + cos(a) * k, -1.25 + sin(a) * k);
          });
          for (let i = 0; i < 10; i++) facing(t, [at(w / 4, -1.25), q[i]!, q[(i + 1) % 10]!], [0, 1, 0]);
        }
      },
      flat,
    );
    for (const s of w > 1.2 ? [-1, 1] : [0]) m.place([s * w * 0.24, 0.5, -l / 2], 'sleep', 'lie');
  },
});

/** A reading lamp that clips on to the page, for a page this size. */
export const clip = piece({
  id: 'in_r202_4_lamp',
  name: 'Great reading lamp',
  shelf: 'lights',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('sunflower') },
  build(o, m) {
    m.part(o.skin, (t) => drum(t, 0, 0, 0, 0.09, 0.27, 16, 0.03), shiny);
    m.part(
      'chrome',
      (t) => pipe(t, bend([0, 0.06, 0], [0.15, 1.9, 0.35], [0, 1.78, -0.42], 10), 0.028, 7),
      shiny,
    );
    m.toy(
      {
        name: 'reading lamp',
        sound: 'click',
        dusk: true,
        says: ['Just to the end of the chapter.', 'You said that at the last chapter.'],
      },
      () => {
        m.at({ at: [0, 1.76, -0.44], lean: -24 }, () => {
          m.part(
            o.skin,
            (t) => lathe(t, [p(0.26, -0.16), p(0.12, 0.1), p(0.05, 0.16), p(0, 0.17)], 16),
            shiny,
          );
          m.part(
            'bulb',
            (t) => {
              disc(t, 0, -0.13, 0, 0.2, 12);
              ball(t, 0, -0.13, 0, 0.12, 0.8, 10, 5);
            },
            lit,
          );
          m.lamp([0, -0.3, -0.1], 'bulb', 1.3, 5);
        });
      },
    );
  },
});

/** What is being read, by whom nobody will say: a heap to sit on. */
export const pouffe = piece({
  id: 'in_r202_4_heap',
  name: 'Heap of books to sit on',
  shelf: 'seats',
  zero: 'middle',
  params: { n: count('How many', 4, 2, 7) },
  build(o, m) {
    const skins = ['teal', 'tomato', 'sunflower', 'plum', 'navy', 'coral', 'leaf'];
    let y = 0;
    for (let i = 0; i < o.n; i++) {
      const h = 0.1 + 0.025 * (i % 3);
      m.at({ at: [0, y, 0], deg: ((i * 47) % 40) - 18 }, () => {
        const [a, b] = [0.34 - 0.02 * (i % 2), 0.26];
        m.part(
          skins[i]!,
          (t) => {
            soft(t, -a, a, 0, 0.022, -b, b, 0.008);
            soft(t, -a, a, h - 0.022, h, -b, b, 0.008);
            soft(t, a - 0.03, a + 0.015, 0, h, -b, b, 0.012);
          },
          satin,
        );
        m.part('cream2', (t) => box(t, -a + 0.02, a - 0.02, 0.02, h - 0.02, -b + 0.02, b - 0.02), matt);
      });
      y += h;
    }
    m.part('three', (t) => soft(t, -0.24, 0.24, y, y + 0.09, -0.2, 0.2, 0.04), matt);
    m.place([0, y + 0.06, 0], 'rest', 'sit');
  },
});

/** A card that lies on its back on the page, `at` metres from the reader, and stands up when its toy is on. */
function pop(m: RoomMaker, at: number, after: number, make: () => void): void {
  m.cue({ after, lasts: 7 - after }, () =>
    m.move({ k: 'open', axis: [1, 0, 0], at: [0, 0.17, at], by: -1.5, time: 0.3 }, () =>
      m.at({ at: [0, 0.17, at], lean: 89 }, make),
    ),
  );
}
const card = (m: RoomMaker, c: string, q: readonly P2[], up = 0): void =>
  m.part(c, (t) => board(t, q, -0.004 - up * 0.012, up ? 0.012 : 0.02), flat);
const dot = (r: number, x: number, y: number, n = 14, sy = 1): P2[] => round(n, r, x, y, sy);

/** A castle, and who lives in it, as wide as a page. */
function castle(m: RoomMaker): void {
  const teeth = (x: number, w: number, y: number, n: number): P2[] => {
    // (Along the top from the right hand to the left.)
    const q: P2[] = [];
    for (let i = 0; i < n; i++) {
      const [a, b] = [x + w / 2 - (i * w) / (n - 0.45), x + w / 2 - ((i + 0.55) * w) / (n - 0.45)];
      q.push(p(a, y + 0.07), p(b, y + 0.07));
      if (i < n - 1) q.push(p(b, y), p(x + w / 2 - ((i + 1) * w) / (n - 0.45), y));
    }
    return q;
  };
  pop(m, -0.32, 0, () => {
    card(m, 'pool', [p(-0.62, 0), p(0.62, 0), ...teeth(0, 1.24, 0.5, 8), p(-0.62, 0)]);
    for (const s of [-1, 1]) {
      card(
        m,
        'periwinkle',
        [p(s * 0.47 - 0.14, 0), p(s * 0.47 + 0.14, 0), p(s * 0.47 + 0.14, 0.78), p(s * 0.47 - 0.14, 0.78)],
        1,
      );
      card(m, 'tomato', [p(s * 0.47 - 0.19, 0.76), p(s * 0.47 + 0.19, 0.76), p(s * 0.47, 1.08)], 1);
      card(m, 'navy', dot(0.055, s * 0.47, 0.52, 10, 1.4), 2);
    }
    card(
      m,
      'periwinkle',
      [p(-0.19, 0.3), p(0.19, 0.3), p(0.19, 0.9), ...teeth(0, 0.38, 0.9, 3), p(-0.19, 0.9)],
      1,
    );
    card(m, 'navy', [p(-0.11, 0.6), p(0.11, 0.6), p(0.11, 0.76), p(0, 0.86), p(-0.11, 0.76)], 2);
    card(m, 'walnut', [p(-0.15, 0), p(0.15, 0), p(0.15, 0.2), p(0.08, 0.3), p(-0.08, 0.3), p(-0.15, 0.2)], 2);
    card(m, 'gold', dot(0.025, 0.09, 0.14, 8), 3);
  });
  pop(m, -0.62, 0.12, () => {
    card(m, 'leaf', [
      p(-0.66, 0),
      p(0.66, 0),
      ...bend([0.66, 0.12, 0], [0.35, 0.3, 0], [0.02, 0.1, 0], 6).map(([a, b]) => p(a, b)),
      ...bend([-0.02, 0.1, 0], [-0.4, 0.34, 0], [-0.66, 0.1, 0], 6).map(([a, b]) => p(a, b)),
    ]);
    for (const [x, y, c] of [
      [0.5, 0.1, 'icing'],
      [0.28, 0.13, 'sunflower'],
      [-0.25, 0.13, 'icing'],
      [-0.48, 0.12, 'snow'],
    ] as const)
      card(m, c, flower(5, 0.05, x, y), 1);
  });
  // Who lives there: out on the tower, waving a hanky.
  m.appear(
    [0, 1.02, -0.3],
    () =>
      m.at({ at: [0, 1.02, -0.29] }, () => {
        card(m, 'fuchsia', [p(-0.17, 0), p(0.17, 0), p(0.09, 0.22), p(-0.09, 0.22)]);
        card(m, 'marigold', dot(0.17, 0, 0.32), 0.5);
        card(m, 'blush', dot(0.125, 0, 0.3), 1);
        card(
          m,
          'gold',
          [
            p(-0.12, 0.41),
            p(0.12, 0.41),
            p(0.14, 0.56),
            p(0.06, 0.48),
            p(0, 0.58),
            p(-0.06, 0.48),
            p(-0.14, 0.56),
          ],
          1.5,
        );
        m.part(
          'ink',
          (t) => {
            for (const s of [-1, 1]) board(t, dot(0.017, s * 0.05, 0.32, 8, 1.3), -0.03, 0.01);
            pipe(t, bend([-0.05, 0.27, -0.026], [0, 0.22, -0.026], [0.05, 0.27, -0.026], 4), 0.008, 4);
          },
          flat,
        );
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0.13, 0.16, 0], by: 0.45, every: 0.5 }, () => {
          card(m, 'blush', [p(0.1, 0.13), p(0.14, 0.1), p(0.28, 0.34), p(0.24, 0.37)], 1);
          card(m, 'snow', star(4, 0.11, 0.07, 0.29, 0.42), 1.5);
        });
      }),
    { after: 0.35, lasts: 6.5 },
  );
}

/** A dragon, as wide as a page. It has brought a fork for the toast. */
function dragon(m: RoomMaker): void {
  pop(m, -0.32, 0, () => {
    // Wings, a tail, horns; then himself.
    for (const s of [-1, 1])
      card(m, 'fuchsia', [
        p(s * 0.15, 0.35),
        p(s * 0.62, 0.5),
        p(s * 0.68, 0.86),
        p(s * 0.52, 0.74),
        p(s * 0.42, 0.92),
        p(s * 0.32, 0.72),
        p(s * 0.18, 0.8),
      ]);
    card(
      m,
      'violet',
      bend([-0.2, 0.02, 0], [-0.62, 0, 0], [-0.62, 0.34, 0], 6)
        .map(([a, b]) => p(a, b))
        .concat(bend([-0.56, 0.32, 0], [-0.5, 0.16, 0], [-0.2, 0.18, 0], 6).map(([a, b]) => p(a, b))),
      0.5,
    );
    card(m, 'gold', [p(-0.52, 0.3), p(-0.72, 0.36), p(-0.58, 0.52)], 1);
    for (const s of [-1, 1]) card(m, 'butter', [p(s * 0.12, 0.92), p(s * 0.24, 0.9), p(s * 0.26, 1.12)], 0.5);
    card(m, 'violet', dot(0.34, 0, 0.32, 20, 0.96), 1);
    card(m, 'honey', dot(0.23, 0, 0.28, 18, 1), 2);
    card(m, 'violet', dot(0.28, 0, 0.76, 20, 0.86), 2.5);
    for (const s of [-1, 1]) {
      card(m, 'violet', dot(0.13, s * 0.24, 0.05, 12, 0.62), 2);
      card(m, 'butter', dot(0.035, s * 0.25, 0.03, 8), 3);
      card(m, 'snow', dot(0.075, s * 0.105, 0.84, 12), 3.5);
      card(m, 'ink', dot(0.036, s * 0.095, 0.835, 9, 1.2), 4.5);
      card(m, 'icing', dot(0.045, s * 0.2, 0.7, 9, 0.7), 3.5);
    }
    card(m, 'lavender', dot(0.17, 0, 0.66, 16, 0.62), 3.5);
    for (const s of [-1, 1]) card(m, 'plum', dot(0.02, s * 0.06, 0.7, 8), 4.5);
    card(
      m,
      'ink',
      bend([-0.09, 0.63, 0], [0, 0.55, 0], [0.09, 0.63, 0], 5)
        .map(([a, b]) => p(a, b))
        .concat([p(0.08, 0.645), p(0, 0.6), p(-0.08, 0.645)]),
      4.5,
    );
  });
  pop(m, -0.62, 0.12, () => {
    card(m, 'marigold', [
      p(-0.66, 0),
      p(0.66, 0),
      p(0.6, 0.16),
      p(0.4, 0.08),
      p(0.22, 0.2),
      p(0, 0.08),
      p(-0.24, 0.18),
      p(-0.44, 0.07),
      p(-0.6, 0.18),
    ]);
    for (const [x, y] of [
      [0.46, 0.05],
      [0.1, 0.06],
      [-0.3, 0.06],
    ] as const)
      card(m, 'sunflower', dot(0.045, x, y, 8, 0.7), 1);
  });
  // The fork, and what is on it, over his own nose.
  m.appear(
    [0.42, 0.5, -0.35],
    () => {
      m.move({ k: 'swing', axis: [0, 0, 1], at: [0.36, 0.45, -0.36], by: 0.12, every: 0.9 }, () => {
        m.part('steel', (t) => pipe(t, [v(0.42, 0.42, -0.38), v(0.3, 0.98, -0.42)], 0.014, 5), shiny);
        m.part('crust', (t) => soft(t, 0.18, 0.4, 0.94, 1.16, -0.45, -0.4, 0.02), matt);
        m.part('butter', (t) => soft(t, 0.22, 0.36, 0.98, 1.12, -0.457, -0.45, 0.003), matt);
      });
      for (let i = 0; i < 3; i++)
        m.move({ k: 'ride', way: [0.12, 0.8, 0], every: 1.6, phase: i / 3 }, () =>
          m.part('snow', (t) => ball(t, 0.06, 0.98, -0.42, 0.05 + i * 0.012, 1, 7, 4), {
            casts: false,
            clear: true,
          }),
        );
    },
    { after: 0.4, lasts: 6.4 },
  );
}

/** A great book open on the floor, its pictures lying down until somebody stands at the bottom of the page. */
export const popup = piece({
  id: 'in_r202_4_popup',
  name: 'Pop-up book for two',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('tomato', 'Cover'), s: size('How big', 1.15, 0.7, 1.4, 0.05) },
  build: (o, m) =>
    m.at({ scale: o.s }, () => {
      const [W, D] = [1.52, 0.88];
      m.solid(-W, W, -D, D, 0.5);
      m.part(o.skin, (t) => soft(t, -W - 0.07, W + 0.07, 0, 0.05, -D - 0.07, D + 0.07, 0.02), satin);
      m.part(
        'gold',
        (t) => {
          for (const s of [-1, 1])
            for (const q of [-1, 1])
              soft(
                t,
                Math.min(s * (W - 0.12), s * (W + 0.085)),
                Math.max(s * (W - 0.12), s * (W + 0.085)),
                0.02,
                0.07,
                Math.min(q * (D - 0.12), q * (D + 0.085)),
                Math.max(q * (D - 0.12), q * (D + 0.085)),
                0.015,
              );
        },
        shiny,
      );
      m.part(
        'milk',
        (t) => {
          // Its pages: up from the edge, and down into the fold.
          const line = [p(W, 0.1), p(W * 0.8, 0.15), p(W * 0.35, 0.16), p(0.1, 0.13), p(0, 0.08)];
          for (const s of [-1, 1])
            for (let i = 0; i + 1 < line.length; i++) {
              const [a, b] = [line[i]!, line[i + 1]!];
              facing(
                t,
                [v(s * a[0], a[1], -D), v(s * b[0], b[1], -D), v(s * b[0], b[1], D), v(s * a[0], a[1], D)],
                [0, 1, 0],
              );
              for (const q of [-1, 1])
                facing(
                  t,
                  [
                    v(s * a[0], 0.04, q * D),
                    v(s * b[0], 0.04, q * D),
                    v(s * b[0], b[1], q * D),
                    v(s * a[0], a[1], q * D),
                  ],
                  [0, 0, q],
                );
            }
          for (const s of [-1, 1])
            facing(
              t,
              [v(s * W, 0.04, -D), v(s * W, 0.04, D), v(s * W, 0.1, D), v(s * W, 0.1, -D)],
              [s, 0, 0],
            );
        },
        { gloss: 0.1 },
      );
      const pages = ([1, -1] as const).map((s) =>
        m.toy(
          {
            name: s > 0 ? 'the castle page' : 'the dragon page',
            kind: 'once',
            secs: 7,
            sound: 'swish',
            tread: true,
            note: s > 0 ? 0 : -4,
            then:
              s > 0
                ? [
                    ['chime', 0.4],
                    ['creak', 6.8],
                  ]
                : [
                    ['parp', 0.4, -3],
                    ['creak', 6.8],
                  ],
            says:
              s > 0
                ? [
                    'Once upon a time there was a princess with a very good kettle.',
                    '“Coo-ee!” says page four.',
                    'Mind your fingers in the castle.',
                  ]
                : [
                    'Page five: a dragon! He’s bringing the toast.',
                    '“Rar,” says the dragon. “Sorry. Crumb.”',
                    'He only breathes on bread.',
                  ],
          },
          () => {
            mat(m, s * 0.78, -D - 0.52, s > 0 ? 'blue' : 'violet');
            m.at({ at: [s * 0.77, 0, 0] }, () => (s > 0 ? castle(m) : dragon(m)));
          },
        ),
      ) as [number, number];
      m.pair(
        pages[0],
        pages[1],
        {
          at: [0, 0.2, -0.45],
          after: 0.55,
          then: [
            ['pop', 0.5],
            ['musicbox', 0.7],
            ['cheer', 0.9],
          ],
          says: [
            'So THAT’S how it ends. With toast.',
            'They’ve been having tea since page four.',
            'She does the tea, he does the toast. The end!',
          ],
        },
        () => {
          m.at({ at: [0, 0.16, -0.5] }, () => {
            m.part(
              'mahogany',
              (t) => {
                drum(t, 0, 0, 0, 0.03, 0.12, 10, 0.01);
                drum(t, 0, 0, 0.02, 0.36, 0.035, 8);
              },
              satin,
            );
            m.part('snow', (t) => lathe(t, [p(0.31, 0.27), p(0.29, 0.38), p(0, 0.39)], 16), matt);
            m.part(
              'tomato',
              (t) => {
                ball(t, 0, 0.5, 0, 0.12, 0.85, 12, 7);
                pipe(t, [v(0.1, 0.48, 0), v(0.18, 0.52, 0), v(0.22, 0.61, 0)], [0.035, 0.026, 0.018], 6);
                pipe(t, bend([-0.1, 0.55, 0], [-0.24, 0.52, 0], [-0.1, 0.43, 0], 5), 0.014, 5);
                ball(t, 0, 0.61, 0, 0.025, 1, 7, 4);
              },
              shiny,
            );
            for (const s of [-1, 1])
              m.part(
                s > 0 ? 'blue' : 'violet',
                (t) => drum(t, s * 0.22, -0.12, 0.39, 0.46, 0.04, 9, 0.008),
                shiny,
              );
          });
          for (let i = 0; i < 6; i++)
            m.move(
              { k: 'ride', way: [(i - 2.5) * 0.12, 1.3, 0], every: 1.7 + (i % 3) * 0.3, phase: i / 6 },
              () =>
                m.part(
                  i % 2 ? 'fuchsia' : 'tomato',
                  (t) => board(t, heart(0.1, (i - 2.5) * 0.09, 0.9), -0.52, 0.02),
                  { crease: 0, casts: false, glow: 0.3 },
                ),
            );
          // Flags from the castle to the dragon's horn.
          for (const [c, k] of [
            ['tomato', 0],
            ['sunflower', 1],
            ['lagoon', 2],
          ] as const)
            m.part(
              c,
              (t) => {
                for (let i = k; i < 9; i += 3) {
                  const u = (i + 0.5) / 9;
                  const [x, y] = [0.62 - u * 1.24, 1.32 - 0.5 * u * (1 - u) * 1.6];
                  board(t, [p(x - 0.055, y), p(x + 0.055, y), p(x, y - 0.13)], -0.36, 0.01);
                }
              },
              flat,
            );
        },
      );
    }),
});

/** A giant bookshelf: you live between the covers, and mind the worm. */
const room: RoomRecipe = {
  v: 1,
  id: 'R202-4',
  name: 'Giant bookshelf',
  w: 9.2,
  d: 6,
  h: 3.6,
  floor: 'boards',
  paper: 'plain',
  dim: 0.2,
  paint: {
    wall: 'honey',
    floor: 'green',
    floor2: 'leaf',
    trim: 'snow',
    wood: 'mahogany',
    one: 'tomato',
    two: 'navy',
    three: 'coral',
  },
  openings: [
    { kind: 'door', wall: 'front', along: 0.7, w: 1.1, h: 2.3, c: 'tomato' },
    { kind: 'window', wall: 'front', along: 3, w: 1.7, h: 1.2 },
    { kind: 'window', wall: 'left', along: 1.35, w: 1.5, h: 1.6, up: 1.1, bars: 'middle' },
    { kind: 'window', wall: 'left', along: -1, w: 1.5, h: 1.3, up: 1.35, bars: 'middle' },
    { kind: 'window', wall: 'back', along: -3.55, w: 1.2, h: 1.5, up: 1.2, bars: 'middle' },
  ],
  pieces: [
    { p: 'in_r202_4_print', wall: ['right', 0.1, 1.55], o: { w: 1.7, h: 1.6, start: true } },
    { p: 'in_r202_4_spines', at: [0.75, 0, 2.98] },
    { p: 'in_r202_4_popup', at: [-0.45, 0, 0.6] },
    { p: 'in_r202_4_worm', at: [-2.35, 0, 2.55], deg: -24, o: { s: 1.45, skin: 'fuchsia' } },
    { p: 'in_r202_4_bed', wall: ['right', -1.12], o: { w: 1.6, skin: 'tomato', quilt: 'lagoon' } },
    { p: 'in_r202_4_lamp', at: [4, 0, 2.35], deg: 55 },
    { p: 'in_armchair', at: [3.1, 0, 1.5], deg: 40, o: { skin: 'tomato', pillow: 'three' } },
    { p: 'in_r202_4_heap', at: [2.1, 0, 1.2] },
    { p: 'in_counter', wall: ['left', -1.05], o: { w: 1.8, skin: 'two', has: 'both' } },
    { nook: 'table', at: [2.55, 0, -1.45] },
    { p: 'in_pendant', at: [2.55, 0, -1.45], o: { kind: 'cone', drop: 1.5, skin: 'one' } },
    { nook: 'bed', wall: ['right', 0.66] },
    { nook: 'bed', wall: ['right', 2.15] },
    { nook: 'fond', at: [-1.55, 0, -2.2], deg: 165 },
    { nook: 'pet', at: [1.95, 0, 0.1], deg: 30 },
    { p: 'in_doormat', at: [0.7, 0, -2.6], o: { skin: 'tomato' } },
  ],
};
export default room;
