import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  cos,
  drum,
  facing,
  hoop,
  pipe,
  sin,
  soft,
  v,
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import {
  bod,
  bx,
  disc,
  eyes,
  facing2,
  flat,
  HAIRS,
  mat,
  matt,
  rod,
  satin,
  shiny,
  SIDES,
  SKINTONES,
  slab,
  TAU,
} from './_works-two';

/** The paper mill: it comes in as a roll and goes out as a plane; rock, paper and scissors are having their lunch. */

const PAGE = { gloss: 0, crease: 0 } as const;

/** The floor is a page out of an exercise book. */
export const page = piece({
  id: 'in_i201_page',
  name: 'Page to walk on',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { w: size('Width', 9, 3, 13, 0.1), d: size('Depth', 5, 2, 9, 0.1) },
  build(o, m) {
    const [x, z] = [o.w / 2, o.d / 2];
    m.part(
      'snow',
      (t) => {
        facing(
          t,
          [v(-x + 0.7, 0.02, -z), v(x, 0.02, -z), v(x, 0.02, z), v(-x, 0.02, z), v(-x, 0.02, -z + 0.7)],
          [0, 1, 0],
        );
        // The corner is turned over.
        facing(
          t,
          [v(-x + 0.7, 0.02, -z), v(-x, 0.02, -z + 0.7), v(-x + 0.62, 0.12, -z + 0.62)],
          [-0.3, 1, -0.3],
        );
      },
      flat,
    );
    m.part(
      'sky',
      (t) => {
        const n = Math.floor((o.d - 0.9) / 0.42);
        for (let i = 0; i <= n; i++)
          mat(
            t,
            i < 1 ? -x + 0.95 : -x + 0.05,
            x - 0.05,
            -z + 0.45 + i * 0.42 - 0.018,
            -z + 0.45 + i * 0.42 + 0.018,
            0.031,
          );
      },
      flat,
    );
    m.part('tomato', (t) => mat(t, x - 1.12, x - 1.06, -z, z, 0.036), flat);
    m.part(
      'slate',
      (t) => {
        for (const k of [-0.36, 0, 0.36]) disc(t, x - 0.5, 0.03, k * o.d, 0.13, 14);
      },
      flat,
    );
  },
});

/** A sheet along a way, seen from both sides, `w` wide in z. */
const sheet = (t: Tris, way: readonly V3[], w: number): void => {
  for (let i = 0; i + 1 < way.length; i++) {
    const [a, b] = [way[i]!, way[i + 1]!];
    facing2(t, [v(a[0], a[1], -w / 2), v(b[0], b[1], -w / 2), v(b[0], b[1], w / 2), v(a[0], a[1], w / 2)]);
  }
};

/** One of them: a dart, nose at −z, `s` long. */
function dart(m: RoomMaker, s: number, c = 'snow'): void {
  m.part(
    c,
    (t) => {
      for (const e of SIDES) {
        facing2(t, [v(0, 0, -s * 0.55), v(e * s * 0.36, s * 0.07, s * 0.45), v(e * s * 0.03, 0, s * 0.45)]);
        facing2(t, [v(0, 0, -s * 0.55), v(e * s * 0.03, 0, s * 0.45), v(0, -s * 0.17, s * 0.4)]);
      }
    },
    { ...PAGE, glow: 0.06 },
  );
}

/** In at one end, over and under, and by the time it is out it is a plane. */
export const machine = piece({
  id: 'in_i201_machine',
  name: 'Paper machine',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('teal'), l: size('How long', 7, 5, 9, 0.1) },
  build(o, m) {
    const x = o.l / 2;
    const w = 1.05;
    const rolls: [number, number, number][] = [
      [x - 2.0, 2.15, 0.2],
      [x - 2.75, 0.95, 0.26],
      [x - 3.5, 2.15, 0.2],
      [x - 4.25, 0.95, 0.26],
      [x - 5.0, 2.15, 0.2],
    ];
    m.part(
      o.skin,
      (t) => {
        for (const s of SIDES) {
          soft(t, x - 5.35, x - 1.65, 0.1, 0.36, s * (w / 2 + 0.2) - 0.1, s * (w / 2 + 0.2) + 0.1, 0.03);
          for (const [q, y] of rolls)
            if (y > 2)
              soft(
                t,
                q - 0.12,
                q + 0.12,
                0.3,
                y + 0.1,
                s * (w / 2 + 0.2) - 0.07,
                s * (w / 2 + 0.2) + 0.07,
                0.03,
              );
          for (const k of [x - 5.2, x - 1.8])
            soft(t, k - 0.2, k + 0.2, 0, 0.14, s * (w / 2 + 0.2) - 0.16, s * (w / 2 + 0.2) + 0.16, 0.02);
          // The stand for the roll.
          facing2(t, [
            v(x - 1.15, 0, s * (w / 2 + 0.2)),
            v(x - 0.15, 0, s * (w / 2 + 0.2)),
            v(x - 0.5, 1.12, s * (w / 2 + 0.2)),
            v(x - 0.8, 1.12, s * (w / 2 + 0.2)),
          ]);
        }
      },
      satin,
    );
    m.solid(-x - 0.1, x, -w / 2 - 0.35, w / 2 + 0.35, 2.3);
    m.toy(
      {
        name: 'paper machine',
        kind: 'once',
        secs: 6,
        sound: 'whirr',
        says: [
          'Tree. Porridge. Paper. Plane. In that order.',
          'Mind your finger. It’ll fold it.',
          'It only does planes. We’ve asked for swans.',
          'Flight one to the kitchen, now boarding.',
        ],
      },
      () => {
        // The roll.
        m.move({ k: 'spin', axis: [0, 0, 1], at: [x - 0.65, 1.1, 0], rate: 0.3 }, () => {
          m.part('snow', (t) => pipe(t, [v(x - 0.65, 1.1, -w / 2), v(x - 0.65, 1.1, w / 2)], 0.68, 22), {
            gloss: 0.1,
          });
          m.part(
            'oak',
            (t) => pipe(t, [v(x - 0.65, 1.1, -w / 2 - 0.24), v(x - 0.65, 1.1, w / 2 + 0.24)], 0.11, 9),
            satin,
          );
          m.part(
            'sand',
            (t) => {
              for (const s of SIDES)
                for (const r of [0.26, 0.42, 0.57]) {
                  const q = Array.from({ length: 13 }, (_, i) =>
                    v(
                      x - 0.65 + cos((i / 13) * TAU + r * 5) * r,
                      1.1 + sin((i / 13) * TAU + r * 5) * r,
                      s * (w / 2 + 0.004),
                    ),
                  );
                  pipe(t, q, 0.01, 3);
                }
            },
            { casts: false },
          );
        });
        rolls.forEach(([q, y, r], i) =>
          m.move({ k: 'spin', axis: [0, 0, 1], at: [q, y, 0], rate: i % 2 ? 0.7 : -0.7 }, () => {
            m.part('chrome', (t) => pipe(t, [v(q, y, -w / 2 - 0.12), v(q, y, w / 2 + 0.12)], r, 14), shiny);
            m.part(
              'tomato',
              (t) => {
                for (const s of SIDES) {
                  pipe(t, [v(q, y, s * (w / 2 + 0.28)), v(q, y, s * (w / 2 + 0.32))], r * 0.75, 12);
                }
              },
              shiny,
            );
            m.part('snow', (t) => {
              for (const s of SIDES)
                rod(t, v(q, y, s * (w / 2 + 0.335)), v(q + r * 0.55, y, s * (w / 2 + 0.335)), 0.022, 4);
            });
          }),
        );
        // Out of the last one: the box that folds, and the plane that comes out and goes round.
        m.move({ k: 'swing', axis: [0, 0, 1], at: [-x + 0.7, 0.2, 0], by: 0.03, every: 0.3 }, () => {
          m.part(o.skin, (t) => soft(t, -x, -x + 1.35, 0.2, 1.5, -w / 2 - 0.18, w / 2 + 0.18, 0.12), shiny);
          m.part(
            'tomato',
            (t) => {
              soft(t, -x - 0.04, -x + 0.2, 0.55, 0.62, -w / 2, w / 2, 0.02);
              soft(t, -x - 0.35, -x + 0.05, 0.5, 0.56, -w / 2 + 0.05, w / 2 - 0.05, 0.02);
            },
            satin,
          );
          eyes(m, -x + 0.66, 1.1, -w / 2 - 0.16, 0.3, 0.17);
          m.part('ink', (t) =>
            pipe(
              t,
              bend(
                [-x + 0.4, 0.72, -w / 2 - 0.19],
                [-x + 0.66, 0.5, -w / 2 - 0.2],
                [-x + 0.94, 0.72, -w / 2 - 0.19],
                5,
              ),
              0.022,
              4,
            ),
          );
        });
        m.move({ k: 'bob', way: [0, 1.7, 0], every: 6 }, () =>
          m.move({ k: 'spin', axis: [0, 1, 0], at: [-2, 0, -2.6], rate: -1 / 6 }, () =>
            m.at({ at: [-x - 0.35, 1.25, -0.6], deg: 45, lean: -10 }, () => dart(m, 0.95, 'sunflower')),
          ),
        );
      },
    );
    // The paper itself.
    m.part(
      'snow',
      (t) => {
        const way: V3[] = [v(x - 0.85, 1.76, 0), v(x - 1.7, 2.3, 0), v(x - 2.0, 2.37, 0)];
        rolls.forEach(([q, y, r], i) => {
          if (i % 2)
            way.push(v(q + r + 0.02, y + 0.05, 0), v(q, y - r - 0.02, 0), v(q - r - 0.02, y + 0.05, 0));
          else if (i) way.push(v(q + r, y + 0.06, 0), v(q, y + r + 0.02, 0));
          if (i % 2 === 0) way.push(v(q - r, y + 0.06, 0));
        });
        way.push(v(-x + 1.1, 1.52, 0));
        sheet(t, way, w - 0.06);
      },
      PAGE,
    );
    m.lamp([-x + 0.8, 1.9, -1.4], 'bulb', 1.5, 4);
    m.place([-x + 0.7, 0, -1.5], 'work', 'work', 180);
  },
});

/** They only ever talk about one thing. */
export const three = piece({
  id: 'in_i201_three',
  name: 'Rock, paper and scissors',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_, m) {
    m.part(
      'tomato',
      (t) => {
        drum(t, 0, 0, 0.6, 0.68, 0.62, 22, 0.02);
        drum(t, 0, 0, 0.0, 0.62, 0.07, 9, 0.01);
        drum(t, 0, 0, 0, 0.05, 0.34, 16, 0.02);
      },
      satin,
    );
    m.solidRound(0, 0, 0.62, 0.7);
    m.part(
      'snow',
      (t) => {
        for (const a of [0.4, 2.5, 4.6]) drum(t, cos(a) * 0.38, sin(a) * 0.38, 0.68, 0.79, 0.055, 9, 0.01);
      },
      shiny,
    );
    const say = {
      rock: [
        '“I win against HIM. I lose against HIM. I can’t enjoy my soup.”',
        '“Best of three?” “We’ve been here since 1911, Rock.”',
      ],
      paper: ['“I just give him a hug, really. That’s my whole move.”', '“I had a bad crease on Tuesday.”'],
      scissors: [
        '“Nobody ever says scissors, paper, rock. NOBODY.”',
        '“I’m not running. I’m never allowed to run.”',
      ],
    };
    const at = (deg: number, make: () => void) =>
      m.at({ deg }, () =>
        m.at({ at: [0, 0, 1.0] }, () => {
          m.part(
            'larch',
            (t) => {
              drum(t, 0, 0, 0.36, 0.43, 0.27, 14, 0.02);
              for (const k of [0, 1, 2])
                rod(
                  t,
                  v(cos(k * 2.09) * 0.18, 0.38, sin(k * 2.09) * 0.18),
                  v(cos(k * 2.09) * 0.24, 0, sin(k * 2.09) * 0.24),
                  0.028,
                  5,
                );
            },
            satin,
          );
          m.solidRound(0, 0, 0.28, 1.2);
          make();
        }),
      );
    at(84, () =>
      m.toy({ name: 'rock', kind: 'once', secs: 2, sound: 'thump', says: say.rock }, () =>
        m.move({ k: 'bob', way: [0, 0.1, 0], every: 1 }, () => {
          m.part(
            'steel',
            (t) => {
              const n = 11;
              const ring = (y: number, r: number, k: number) =>
                Array.from({ length: n }, (_, i) =>
                  v(
                    cos((i / n) * TAU) * r * (1 + ((i * 7 + k * 5) % 5) * 0.035),
                    y,
                    sin((i / n) * TAU) * r * (0.86 + ((i * 3 + k * 4) % 4) * 0.04),
                  ),
                );
              const rows = [
                ring(0.43, 0.3, 0),
                ring(0.62, 0.43, 1),
                ring(0.92, 0.42, 2),
                ring(1.16, 0.26, 3),
              ];
              for (let j = 0; j < 3; j++)
                for (let i = 0; i < n; i++) {
                  const k = (i + 1) % n;
                  const [a, b] = [rows[j]!, rows[j + 1]!];
                  facing(
                    t,
                    [a[i]!, a[k]!, b[k]!],
                    [cos(((i + 0.5) / n) * TAU), 0.1 * j, sin(((i + 0.5) / n) * TAU)],
                  );
                  facing(
                    t,
                    [a[i]!, b[k]!, b[i]!],
                    [cos(((i + 0.5) / n) * TAU), 0.1 * j, sin(((i + 0.5) / n) * TAU)],
                  );
                }
              facing(t, rows[3]!, [0, 1, 0]);
            },
            { gloss: 0.2, crease: 10 },
          );
          eyes(m, 0, 0.92, -0.35, 0.2, 0.1);
          m.part('ink', (t) =>
            pipe(t, bend([-0.12, 0.66, -0.4], [0, 0.72, -0.42], [0.12, 0.66, -0.4], 4), 0.016, 4),
          );
          m.part('leaf', (t) => ball(t, 0.12, 1.17, 0.02, 0.15, 0.4, 8, 4), matt);
        }),
      ),
    );
    at(-84, () =>
      m.toy({ name: 'scissors', kind: 'once', secs: 2, sound: 'click', says: say.scissors }, () => {
        for (const s of SIDES)
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 1.0, 0], by: s * 0.16, every: 0.5 }, () =>
            m.at({ at: [0, 1.0, s * 0.025], tip: s * 15 }, () => {
              m.part(
                'chrome',
                (t) => {
                  facing2(t, [
                    v(-0.085, -0.02, 0),
                    v(0.085, -0.02, 0),
                    v(0.07, 0.42, 0),
                    v(s * 0.055, 0.74, 0),
                    v(-0.07, 0.4, 0),
                  ]);
                  bx(t, 0, -0.1, 0, 0.12, 0.2, 0.04, 0.01);
                },
                shiny,
              );
              m.part(
                'lagoon',
                (t) => {
                  const q = Array.from({ length: 15 }, (_, i) =>
                    v(s * 0.07 + cos((i / 14) * TAU) * 0.15, -0.32 + sin((i / 14) * TAU) * 0.2, 0),
                  );
                  pipe(t, q, 0.055, 7);
                },
                shiny,
              );
            }),
          );
        m.at({ at: [0, 1.02, -0.05] }, () => {
          m.part('chrome', (t) => pipe(t, [v(0, 0, 0), v(0, 0, -0.06)], 0.07, 10), shiny);
          eyes(m, 0, 0.1, -0.06, 0.19, 0.09);
        });
      }),
    );
    at(0, () =>
      m.toy({ name: 'paper', kind: 'once', secs: 2, sound: 'swish', says: say.paper }, () =>
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.43, 0], by: 0.12, every: 1 }, () => {
          const fold = Array.from({ length: 6 }, (_, i) =>
            v(0, 0.44 + i * 0.18, 0.02 + sin((i / 5) * 3.14) * 0.09),
          );
          m.part(
            'snow',
            (t) => {
              for (let i = 0; i < 5; i++)
                facing2(t, [
                  v(-0.36, fold[i]![1], fold[i]![2]),
                  v(0.36, fold[i]![1], fold[i]![2]),
                  v(0.36, fold[i + 1]![1], fold[i + 1]![2]),
                  v(-0.36, fold[i + 1]![1], fold[i + 1]![2]),
                ]);
            },
            PAGE,
          );
          m.part(
            'sky',
            (t) => {
              for (const y of [0.56, 0.66, 0.76]) slab(t, 0, y, 0.0, 0.58, 0.012, 0.004);
            },
            { casts: false },
          );
          eyes(m, 0, 1.1, 0.03, 0.2, 0.09);
          m.part('ink', (t) =>
            pipe(t, bend([-0.1, 0.92, 0.03], [0, 0.84, 0.02], [0.1, 0.92, 0.03], 4), 0.014, 4),
          );
        }),
      ),
    );
  },
});

/** All holding hands; one of them has seen somebody he knows. */
export const dolls = piece({
  id: 'in_i201_dolls',
  name: 'Paper people',
  shelf: 'walls',
  zero: 'wall',
  params: { n: count('How many', 9, 3, 14), c: skin('snow') },
  build(o, m) {
    const step = 0.62;
    const drop = (i: number) => 0.24 * ((2 * i) / (o.n - 1) - 1) * ((2 * i) / (o.n - 1) - 1);
    const doll = (i: number, hi: boolean) => {
      const [x, y] = [((o.n - 1) / 2 - i) * step, drop(i) - 0.1];
      m.part(
        i === 6 ? 'tomato' : o.c,
        (t) => {
          for (const z of [-0.05]) {
            facing(
              t,
              Array.from({ length: 12 }, (_, k) =>
                v(x + cos((k / 12) * TAU) * 0.13, y + 0.3 + sin((k / 12) * TAU) * 0.13, z),
              ),
              [0, 0, -1],
            );
            facing(
              t,
              [
                v(x - 0.08, y + 0.2, z),
                v(x + 0.08, y + 0.2, z),
                v(x + 0.1, y - 0.12, z),
                v(x - 0.1, y - 0.12, z),
              ],
              [0, 0, -1],
            );
            facing(
              t,
              [
                v(x - 0.1, y - 0.1, z),
                v(x + 0.1, y - 0.1, z),
                v(x + 0.19, y - 0.36, z),
                v(x - 0.19, y - 0.36, z),
              ],
              [0, 0, -1],
            );
            for (const s of SIDES)
              facing(
                t,
                [
                  v(x + s * 0.03, y - 0.34, z),
                  v(x + s * 0.12, y - 0.34, z),
                  v(x + s * 0.12, y - 0.55, z),
                  v(x + s * 0.03, y - 0.55, z),
                ],
                [0, 0, -1],
              );
            for (const s of SIDES) {
              const up = hi && s > 0;
              const j = i - s;
              const y2 = up ? y + 0.5 : (drop(Math.max(0, Math.min(o.n - 1, j))) - 0.1 + y) / 2 + 0.02;
              const x2 = up ? x + 0.26 : x + (s * step) / 2;
              strip2(t, v(x + s * 0.06, y + 0.15, z), v(x2, y2, z), 0.075);
            }
          }
        },
        PAGE,
      );
    };
    for (let i = 0; i < o.n; i++) if (i !== 3) doll(i, false);
    m.toy(
      {
        name: 'paper people',
        kind: 'once',
        secs: 2.4,
        sound: 'swish',
        says: [
          'We go everywhere together. It’s a lot of doors.',
          'One’s waving! Wave back. It’s only polite.',
        ],
      },
      () => {
        const [x, y] = [((o.n - 1) / 2 - 3) * step, drop(3)];
        m.move({ k: 'swing', axis: [0, 0, 1], at: [x, y, 0], by: 0.14, every: 0.6 }, () => doll(3, true));
      },
    );
  },
});
/** An arm of paper from a to b, facing the room. */
function strip2(t: Tris, a: V3, b: V3, w: number): void {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const l = Math.sqrt(dx * dx + dy * dy) || 1;
  const [nx, ny] = [(-dy / l) * (w / 2), (dx / l) * (w / 2)];
  facing(
    t,
    [
      v(a[0] + nx, a[1] + ny, a[2]),
      v(b[0] + nx, b[1] + ny, b[2]),
      v(b[0] - nx, b[1] - ny, b[2]),
      v(a[0] - nx, a[1] - ny, a[2]),
    ],
    [0, 0, -1],
  );
}

/** It has never been out of this room, and dreams of ponds. */
export const swan = piece({
  id: 'in_i201_crane',
  name: 'Paper bird, big',
  shelf: 'show',
  zero: 'middle',
  params: { c: skin('coral') },
  build(o, m) {
    m.toy(
      {
        name: 'paper bird',
        kind: 'once',
        secs: 3,
        sound: 'swish',
        says: [
          'Forty-one folds, and one she regrets.',
          'She’s frightened of rain. And of him, with the scissors.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.22, 0], every: 1 }, () => {
          m.part(
            o.c,
            (t) => {
              for (const s of SIDES) {
                facing2(t, [v(0, 0.1, -0.3), v(s * 0.24, 0.42, 0), v(0, 0.1, 0.3)]);
                facing2(t, [v(0, 0.68, 0), v(s * 0.24, 0.42, 0), v(0, 0.1, -0.3)]);
                facing2(t, [v(0, 0.68, 0), v(s * 0.24, 0.42, 0), v(0, 0.1, 0.3)]);
                // Neck, head, tail.
                facing2(t, [
                  v(s * 0.075, 0.26, -0.24),
                  v(0, 0.16, -0.32),
                  v(0, 1.2, -0.86),
                  v(s * 0.02, 1.18, -0.74),
                ]);
                facing2(t, [v(0, 1.22, -0.84), v(s * 0.05, 1.12, -0.86), v(0, 1.0, -1.16)]);
                facing2(t, [v(s * 0.075, 0.26, 0.24), v(0, 0.16, 0.32), v(0, 1.08, 0.94)]);
              }
            },
            { gloss: 0.1, crease: 0 },
          );
          for (const s of SIDES)
            m.move({ k: 'swing', axis: [0, 0, 1], at: [s * 0.08, 0.5, 0], by: s * 0.5, every: 1 }, () =>
              m.part(
                `${o.c}+`,
                (t) => {
                  facing2(t, [v(s * 0.06, 0.56, -0.26), v(s * 0.06, 0.56, 0.26), v(s * 1.22, 0.92, 0.12)]);
                  facing2(t, [v(s * 0.06, 0.56, -0.26), v(s * 1.22, 0.92, 0.12), v(s * 0.72, 0.66, -0.2)]);
                },
                { gloss: 0.1, crease: 0 },
              ),
            );
          m.part(
            'ink',
            (t) => {
              for (const s of SIDES) ball(t, s * 0.035, 1.12, -0.94, 0.022, 1, 6, 4);
            },
            shiny,
          );
        }),
    );
  },
});

/** Ideas, and where they go. Most miss. */
export const misses = piece({
  id: 'in_i201_misses',
  name: 'Basket, missed',
  shelf: 'work',
  zero: 'middle',
  params: { n: count('Missed', 14, 0, 24), skin: skin('sunflower') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        hoop(t, 0, 0.62, 0, 0.34, 0.03, 18, 5);
        hoop(t, 0, 0.03, 0, 0.24, 0.03, 16, 5);
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * TAU;
          rod(
            t,
            v(cos(a) * 0.24, 0.03, sin(a) * 0.24),
            v(cos(a + 0.25) * 0.34, 0.62, sin(a + 0.25) * 0.34),
            0.012,
            4,
          );
        }
      },
      satin,
    );
    m.solidRound(0, 0, 0.35, 0.7);
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < o.n; i++) {
          const a = i * 2.4 + 0.5;
          const r = 0.5 + ((i * 7) % 10) * 0.075;
          lump(t, cos(a) * r, 0.085, sin(a) * r, 0.095 + (i % 3) * 0.014, i);
        }
      },
      { gloss: 0, crease: 10 },
    );
    m.toy(
      {
        name: 'one more go',
        kind: 'once',
        secs: 1.8,
        sound: 'swish',
        says: ['Oh! Rim!', 'Nothing but floor.', 'It went in! …That was my hat.'],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.95, 0], every: 1.8 }, () =>
          m.move({ k: 'spin', axis: [0, 0, 1], at: [0, 0.72, 0], rate: 1.6 }, () =>
            m.part('snow', (t) => lump(t, 0, 0.72, 0, 0.13, 3), { gloss: 0, crease: 10 }),
          ),
        );
      },
    );
  },
});
const lump = (t: Tris, x: number, y: number, z: number, r: number, seed: number): void => {
  const q: Tris = [];
  ball(q, 0, 0, 0, r, 1, 7, 4);
  for (let i = 0; i < q.length; i += 3) {
    const k =
      1 +
      (((Math.round(q[i]! * 900) * 13 +
        Math.round(q[i + 1]! * 900) * 7 +
        Math.round(q[i + 2]! * 900) * 5 +
        seed * 3) %
        7) -
        3) *
        0.055;
    t.push(x + q[i]! * k, y + q[i + 1]! * k, z + q[i + 2]! * k);
  }
};

/** A boat you can wear. Regulation. */
const boatHat = (m: RoomMaker, c = 'snow'): void =>
  m.part(
    c,
    (t) => {
      for (const s of SIDES) {
        facing2(t, [v(-0.36, 0.1, 0), v(0, 0.06, s * 0.25), v(0, 0.46, 0)]);
        facing2(t, [v(0.36, 0.1, 0), v(0, 0.06, s * 0.25), v(0, 0.46, 0)]);
        facing2(t, [v(-0.36, 0.1, 0), v(0.0, 0.02, s * 0.27), v(0.36, 0.1, 0), v(0, 0.19, s * 0.262)]);
      }
    },
    { gloss: 0, crease: 0 },
  );

/** The admiral of the pond, which is blue paper. */
export const sailor = piece({
  id: 'in_i201_folder',
  name: 'Folder, with hats',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('tomato', 'Shirt') },
  build(o, m) {
    m.part(
      'larch',
      (t) => {
        soft(t, -0.85, 0.85, 0.66, 0.74, -0.42, 0.42, 0.02);
        for (const s of SIDES)
          for (const z of SIDES)
            soft(t, s * 0.74 - 0.05, s * 0.74 + 0.05, 0, 0.67, z * 0.34 - 0.05, z * 0.34 + 0.05, 0.01);
      },
      satin,
    );
    m.solid(-0.85, 0.85, -0.42, 0.95, 0.75);
    m.toy(
      {
        name: 'head folder',
        kind: 'once',
        secs: 2.4,
        sound: 'swish',
        says: [
          'Hat. Boat. Hat. Boat. It depends if you’re wet.',
          'Size? They’re all size paper.',
          'Don’t sneeze.',
        ],
      },
      () => {
        m.at({ at: [0, 0, 0.66] }, () =>
          bod(m, {
            shirt: o.skin,
            skin: SKINTONES[3],
            hair: HAIRS[1],
            cut: 'bun',
            left: [66, -10],
            right: [66, -10],
            waves: { arm: 'right', by: 0.3, every: 0.6 },
            nod: 10,
            head: () => boatHat(m),
          }),
        );
        (['sky', 'sunflower', 'flamingo'] as const).forEach((c, i) =>
          m.move({ k: 'bob', way: [0, 0.16, 0], every: 0.8, phase: i * 0.3 }, () =>
            m.at({ at: [0.52 - i * 0.52, 0.68, -0.08], deg: i * 14 - 14, scale: 0.72 }, () => boatHat(m, c)),
          ),
        );
      },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I201',
  name: 'Paper mill',
  w: 12.6,
  d: 7.8,
  h: 3.7,
  floor: 'boards',
  paper: 'half',
  paint: {
    wall: 'lagoon',
    wall2: 'slate',
    trim: 'tomato',
    floor: 'oak',
    floor2: 'oak',
    one: 'tomato',
    two: 'teal',
    three: 'sunflower',
    wood: 'larch',
  },
  says: [
    'I wrote it down. Then somebody folded it.',
    'Hats on. It’s the law. It’s written on the hats.',
    'It was a tree on Monday. It says it’s enjoying the change.',
    'Paper round? No, we do square.',
    'Don’t tell Scissors where you live.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0.4, w: 1.6, h: 2.3, c: 'tomato' },
    { kind: 'window', wall: 'back', along: -4.9, w: 1.9, h: 1.5, up: 1.6, bars: 'grid' },
    { kind: 'window', wall: 'left', along: -0.4, w: 2.4, h: 1.5, up: 1.6, bars: 'grid' },
    { kind: 'window', wall: 'front', along: 4.2, w: 1.8, h: 1.5, up: 1.1 },
    { kind: 'window', wall: 'front', along: -4, w: 1.8, h: 1.5, up: 1.1 },
  ],
  pieces: [
    { p: 'in_i201_page', at: [0.2, 0, -1.4], o: { w: 9.6, d: 4.4 } },
    { p: 'in_i201_machine', at: [1.6, 0, 2.4], o: { l: 7.2 } },
    { p: 'in_i201_dolls', wall: ['back', -0.6, 3.05], o: { n: 11 } },
    { p: 'in_i201_three', at: [2.7, 0, -1.7], deg: 14 },
    { p: 'in_i201_crane', at: [-0.5, 0, -0.6], deg: 32 },
    { p: 'in_i201_folder', at: [-3.4, 0, 0.0], deg: -20 },
    { p: 'in_i201_misses', at: [-3.1, 0, -2.4] },
    { p: 'in_pallet', at: [-4.7, 0, 2.6], deg: -8, o: { n: 5, of: 'none' } },
    { p: 'in_w2_lunch', at: [5.4, 0, -1.3], deg: 70, o: { skin: 'one' } },
    { p: 'in_w2_lamp', at: [2.6, 0, -1.2], o: { drop: 0.9, skin: 'tomato' } },
    { p: 'in_w2_lamp', at: [-3.2, 0, -0.7], o: { drop: 0.9, skin: 'tomato' } },
    { p: 'in_doormat', at: [0.4, 0, -3.55], o: { w: 1.4 } },
  ],
};
export default room;
