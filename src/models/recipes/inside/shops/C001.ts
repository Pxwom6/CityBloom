import { good } from '../../../kit/shelves/insideGoods';
import { catSitting, steam } from '../../../kit/shelves/insideHome';
import { count, piece, size } from '../../../../inside/furniture';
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
  sin,
  soft,
  v,
  type P2,
} from '../../../../inside/shapes';
import { drawn, eyes, flat, matt, paws, satin, shiny, splat, tillOn } from './_folk';

/** The bakery: the loaf from its roof is the counter, and the oven is pleased to see you. */

/** Half a circle and a bit, for a mouth: flat on top, round below. */
const grin = (w: number, h: number, y: number): P2[] => [
  p(-w / 2, y),
  ...Array.from({ length: 11 }, (_, i) =>
    p(-cos((i / 10) * 3.14159) * (w / 2) * 0.98, y - sin((i / 10) * 3.14159) * h),
  ),
  p(w / 2, y),
];

/** A brick oven with a face: two dampers for eyes, a grin full of rolls, and a peel for a tongue. */
export const oven = piece({
  id: 'in_c001_oven',
  name: 'Oven with a grin',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { w: size('Width', 2.7, 2, 3.6, 0.1), h: size('To the ceiling', 3.2, 2.6, 5, 0.1) },
  build(o, m) {
    const r = o.w / 2;
    const [y0, D] = [1.05, 1.15];
    const front: P2[] = [
      p(-r, 0),
      p(r, 0),
      ...Array.from({ length: 13 }, (_, i) =>
        p(cos((i / 12) * 3.14159) * r, y0 + sin((i / 12) * 3.14159) * r),
      ),
    ];
    m.part('brickred', (t) => board(t, front, -D, D, 0.16), { gloss: 0.2, crease: 35 });
    m.part('brickred+', (t) => {
      // Bricks let in here and there.
      for (const [x, y] of [
        [-1.05, 0.3],
        [-0.75, 0.16],
        [1.02, 0.42],
        [0.78, 0.2],
        [0.2, 0.14],
        [-0.1, 2.18],
        [0.62, 2.02],
        [-0.78, 1.96],
      ] as const)
        soft(
          t,
          x * (r / 1.35) - 0.15,
          x * (r / 1.35) + 0.15,
          y - 0.06,
          y + 0.06,
          -D - 0.025,
          -D + 0.05,
          0.02,
        );
    });
    m.part('brickred-', (t) => {
      soft(t, -0.42, 0.42, y0 + r - 0.12, o.h - 0.02, -0.95, -0.12, 0.05);
      soft(t, -0.52, 0.52, y0 + r - 0.02, y0 + r + 0.14, -1.05, -0.04, 0.04);
    });
    m.part(
      'copper',
      (t) => {
        for (const s of [-1, 1]) {
          ball(t, s * 0.92, 1.0, -D - 0.02, 0.14, 0.8, 10, 5);
          pipe(
            t,
            bend([s * 0.2, 1.88, -D - 0.04], [s * 0.45, 2.08, -D - 0.04], [s * 0.68, 1.9, -D - 0.04], 4),
            0.045,
            6,
          );
        }
      },
      shiny,
    );
    m.part('coral', (t) => {
      for (const s of [-1, 1]) ball(t, s * 1.0, 1.2, -D + 0.02, 0.15, 0.8, 10, 5);
    });
    m.toy(
      {
        name: 'oven',
        on: true,
        sound: 'fire',
        says: ['Two hundred and twenty degrees, and delighted.', 'It hums while it bakes. Listen.'],
      },
      () => {
        m.part('flame', (t) => board(t, grin(1.62, 0.56, 1.24), -D - 0.03, 0.04), { glow: 0.45 });
        m.part('sunflower', (t) => board(t, grin(1.2, 0.3, 1.02), -D - 0.034, 0.03), { glow: 0.55 });
        m.lamp([0, 0.45, -D - 1.25], 'flame', 1.1, 5);
      },
    );
    // Its eyes are two little round windows, looking at whoever is at the door.
    m.part(
      'snow',
      (t) => {
        for (const s of [-1, 1]) ball(t, s * 0.4, 1.63, -D - 0.02, 0.2, 1.1, 14, 7);
      },
      shiny,
    );
    m.part(
      'ink',
      (t) => {
        for (const s of [-1, 1]) ball(t, s * 0.4 + 0.045, 1.6, -D - 0.14, 0.105, 1.15, 10, 6);
      },
      shiny,
    );
    m.part('snow', (t) => {
      for (const s of [-1, 1]) ball(t, s * 0.4 + 0.075, 1.67, -D - 0.225, 0.032, 1, 6, 4);
    });
    // Lips, and teeth: four rolls keeping warm.
    m.part('brickred+', (t) => {
      const q = grin(1.72, 0.62, 1.26);
      pipe(t, [...q.map(([x, y]) => v(x, y, -D - 0.03)), v(q[0]![0], q[0]![1], -D - 0.03)], 0.055, 6);
    });
    m.part('cream2', (t) => {
      for (let i = 0; i < 4; i++)
        soft(t, -0.62 + i * 0.31, -0.33 + i * 0.31, 1.06, 1.24, -D - 0.12, -D, 0.07);
    });
    // The peel: in and out with two loaves on it.
    m.toy(
      {
        name: 'peel',
        kind: 'once',
        secs: 2.6,
        sound: 'swish',
        says: ['Mind out, tongue coming through.', 'Two more. They went in as twins.'],
      },
      () =>
        m.move({ k: 'open', way: [0, -0.02, -0.55], time: 0.4 }, () => {
          m.part('pinewood', (t) => {
            soft(t, -0.36, 0.36, 0.76, 0.81, -D - 0.62, -D + 0.02, 0.025);
          });
          for (const s of [-1, 1])
            m.at({ at: [s * 0.17, 0.81, -D - 0.28], deg: 90, scale: 2 }, () => good(m, 'bread', 0));
        }),
    );
    m.solid(-r, r, -D, 0, 2.6);
    m.place([0.5, 0, -D - 0.75], 'cook', 'work', 180);
  },
});

const LOAF: P2[] = [
  p(-0.36, 0),
  p(-0.47, 0.16),
  p(-0.5, 0.45),
  p(-0.44, 0.76),
  p(-0.26, 0.94),
  p(0, 0.98),
  p(0.26, 0.94),
  p(0.44, 0.76),
  p(0.5, 0.45),
  p(0.47, 0.16),
  p(0.36, 0),
];

/** The loaf that isn't on the roof: a counter, sliced at one end for whoever has to get through. */
export const loaf = piece({
  id: 'in_c001_loaf',
  name: 'Loaf for a counter',
  shelf: 'shop',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Length', 3.6, 2, 6, 0.1) },
  build(o, m) {
    const h = o.w / 2;
    m.part(
      'crust',
      (t) =>
        drawn(t, LOAF, [
          [-h + 0.5, 1, 1],
          [h - 0.75, 1, 1],
          [h - 0.3, 0.9, 0.95],
          [h - 0.08, 0.66, 0.78],
          [h, 0.38, 0.52],
        ]),
      { gloss: 0.45, crease: 60 },
    );
    // Slashes along its top, floury inside.
    m.part(
      'cream2',
      (t) => {
        for (let x = -h + 0.95; x < h - 0.5; x += 0.62)
          for (const [z, y, q] of [
            [-0.462, 0.7, 1],
            [-0.36, 0.875, 0.8],
          ] as const)
            m.at({}, () =>
              pipe(
                t,
                [v(x - 0.13 * q, y - 0.05, z - 0.012), v(x, y, z), v(x + 0.13 * q, y + 0.05, z + 0.02)],
                [0.02, 0.055, 0.02],
                5,
              ),
            );
      },
      matt,
    );
    const crumb = (x: number, thick: number) => {
      m.part(
        'crust',
        (t) =>
          drawn(t, LOAF, [
            [x - thick / 2, 1, 1],
            [x + thick / 2, 1, 1],
          ]),
        { gloss: 0.4 },
      );
      m.part(
        'cream2',
        (t) => {
          for (const s of [-1, 1])
            facing(
              t,
              LOAF.map(([z, y]) => v(x + s * (thick / 2 + 0.006), 0.06 + y * 0.88, z * 0.88)),
              [s, 0, 0],
            );
        },
        flat,
      );
    };
    // The cut end, and the slice that is the way in behind it.
    m.part(
      'cream2',
      (t) =>
        facing(
          t,
          LOAF.map(([z, y]) => v(-h + 0.494, 0.06 + y * 0.88, z * 0.88)),
          [-1, 0, 0],
        ),
      flat,
    );
    m.toy(
      {
        name: 'slice',
        kind: 'once',
        secs: 3,
        sound: 'thump',
        says: ['Staff only. And toast.', 'One slice. It feeds a street.'],
      },
      () =>
        m.move({ k: 'open', axis: [0, 0, 1], at: [-h + 0.12, 0, 0], by: 0.8, time: 0.3 }, () =>
          crumb(-h + 0.24, 0.17),
        ),
    );
    // A board on it, for the till and for whatever is winking.
    m.part('birch', (t) => soft(t, -h + 0.75, h - 0.55, 0.97, 1.03, -0.27, 0.3, 0.02), { gloss: 0.4 });
    m.at({ at: [-h + 1.15, 1.03, 0.02] }, () =>
      tillOn(m, 'brass', ['Ker-ching. That’s a dozen.', 'A baker’s dozen: thirteen, and one for the walk.']),
    );
    for (let i = 0; i < 4; i++)
      m.at({ at: [-h + 1.75 + i * 0.36, 1.03, -0.02], deg: (i - 1.5) * -7 }, () => {
        m.part(
          i % 2 ? 'toast+' : 'bread',
          (t) =>
            lathe(t, [p(0, 0), p(0.14, 0), p(0.17, 0.05), p(0.15, 0.15), p(0.09, 0.21), p(0, 0.225)], 12),
          satin,
        );
        eyes(m, 0, 0.13, -0.135, 0.055, 0.038);
        m.toy(
          {
            name: 'bun',
            kind: 'once',
            secs: 0.9,
            sound: 'pop',
            note: i * 2,
            says: ['It winked. You saw that?', 'Bun number four never winks. Watch it.'],
          },
          () => {
            m.move({ k: 'flicker', at: [0.055, 0.13, -0.145], by: 0, rate: 0 }, () =>
              m.part(i % 2 ? 'toast+' : 'bread', (t) => ball(t, 0.055, 0.132, -0.147, 0.047, 1, 8, 5), satin),
            );
            m.part('jam', (t) => ball(t, 0, 0.23, 0, 0.035, 0.9, 7, 4), shiny);
          },
        );
      });
    m.solid(-h + 0.45, h, -0.5, 0.5, 1.05);
    m.place([-h + 1.2, 0, 0.85], 'serve', 'serve', 0);
    m.place([h - 1, 0, 0.85], 'serve', 'serve', 0);
    m.place([-h + 1.3, 0, -0.95], 'shop', 'stand', 180);
    m.place([0.6, 0, -0.95], 'shop', 'stand', 180);
  },
});

/** A croissant to sit in. */
export const croissant = piece({
  id: 'in_c001_croissant',
  name: 'Croissant sofa',
  shelf: 'seats',
  zero: 'middle',
  params: { r: size('How big', 0.95, 0.6, 1.4, 0.05) },
  build(o, m) {
    const { r } = o;
    const way = Array.from({ length: 15 }, (_, i) => {
      const a = 3.14159 * (-0.12 + (i / 14) * 1.24);
      return { a, k: 1 - Math.abs(i / 7 - 1) };
    });
    // In rolls, each one tucked under the next.
    for (let i = 0; i < 7; i++) {
      const q = way.slice(i * 2, i * 2 + 3);
      const fat = [0.13, 0.24, 0.32, 0.36, 0.32, 0.24, 0.13][i]! * (r / 0.95);
      m.part(
        i % 2 ? 'crust' : 'bread',
        (t) =>
          pipe(
            t,
            q.map((e) => v(cos(e.a) * r * 0.82, fat * 0.86, -0.25 + sin(e.a) * r * 0.72)),
            i < 3
              ? [fat * 0.82, fat, fat * 1.02]
              : i > 3
                ? [fat * 1.02, fat, fat * 0.82]
                : [fat * 0.98, fat * 1.06, fat * 0.98],
            10,
          ),
        { gloss: 0.6, crease: 60 },
      );
    }
    m.part('tomato', (t) => soft(t, -0.32, 0.32, 0.36, 0.5, -0.1, 0.36, 0.07), matt);
    m.place([0, 0.5, 0.02], 'rest', 'sit', 0);
  },
});

/** A bowl of dough under its cloth: tapped, it gets up. */
export const dough = piece({
  id: 'in_c001_dough',
  name: 'Dough, rising',
  shelf: 'kitchen',
  zero: 'middle',
  params: {},
  build(_o, m) {
    m.part('pinewood', (t) => {
      soft(t, -0.42, 0.42, 0.48, 0.55, -0.42, 0.42, 0.02);
      for (const x of [-0.34, 0.34])
        for (const z of [-0.34, 0.34]) soft(t, x - 0.04, x + 0.04, 0, 0.5, z - 0.04, z + 0.04, 0.01);
    });
    m.part(
      'pool',
      (t) =>
        lathe(
          t,
          [p(0, 0.55), p(0.16, 0.55), p(0.34, 0.76), p(0.39, 0.9), p(0.35, 0.9), p(0.3, 0.78), p(0, 0.7)],
          16,
        ),
      shiny,
    );
    m.part('snow', (t) => lathe(t, [p(0.372, 0.84), p(0.394, 0.885), p(0.394, 0.905)], 16), shiny);
    m.toy(
      {
        name: 'dough',
        kind: 'once',
        secs: 4,
        sound: 'boing',
        says: ['It’s getting up. Let it.', 'Give it an hour. It wants Tuesday off.'],
      },
      () =>
        m.move({ k: 'open', way: [0, 0.3, 0], time: 1 }, () => {
          m.part(
            'cream2',
            (t) =>
              lathe(
                t,
                [p(0.24, 0.5), p(0.31, 0.72), p(0.33, 0.86), p(0.29, 1), p(0.16, 1.09), p(0, 1.11)],
                14,
              ),
            { gloss: 0.3 },
          );
          eyes(m, 0, 0.95, -0.27, 0.075, 0.045);
          m.part(
            'tomato',
            (t) => {
              m.at({}, () => lathe(t, [p(0.27, 1.035), p(0.17, 1.115), p(0, 1.14)], 8));
            },
            matt,
          );
          m.part('snow', (t) => lathe(t, [p(0.31, 0.99), p(0.272, 1.045), p(0.24, 1.07)], 8), matt);
        }),
    );
  },
});

/** A basket of buns, one of which is a cat. */
export const basket = piece({
  id: 'in_c001_basket',
  name: 'Bun basket',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { n: count('Buns', 8, 3, 12) },
  build(o, m) {
    m.part(
      'larch',
      (t) =>
        lathe(
          t,
          [p(0, 0), p(0.42, 0), p(0.54, 0.3), p(0.55, 0.34), p(0.49, 0.32), p(0.42, 0.1), p(0, 0.1)],
          18,
        ),
      { gloss: 0.2, crease: 20 },
    );
    m.part('oak', (t) => {
      for (const y of [0.09, 0.2])
        lathe(t, [p(0.435 + y * 0.36, y), p(0.452 + y * 0.36, y + 0.03), p(0.45 + y * 0.36, y + 0.06)], 18);
    });
    m.part('snow', (t) => drum(t, 0, 0, 0.1, 0.2, 0.46, 14, 0.04), matt);
    for (let i = 0; i < o.n; i++) {
      const a = 0.9 + (i / o.n) * 5.6;
      m.part(
        i % 2 ? 'bread' : 'crust',
        (t) => dome(t, cos(a) * 0.3, 0.2, sin(a) * 0.3, 0.14, 0.14, 10, 4),
        satin,
      );
    }
    m.at({ at: [0, 0.2, -0.04], scale: 1.35 }, () =>
      m.toy(
        {
          name: 'cat',
          kind: 'once',
          secs: 2,
          sound: 'meow',
          says: ['Not a bun. We’ve checked twice.', 'It’s proving.'],
        },
        () => catSitting(m, 'cream2'),
      ),
    );
  },
});

/** Flour: the sack it came in, where it went, and who has walked through it since. */
export const flour = piece({
  id: 'in_c001_flour',
  name: 'Flour, mostly in the sack',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    m.part('snow', (t) => splat(t, -0.35, 0.006, -0.25, 0.75, 3), flat);
    for (const [x, z, k, tip] of [
      [0.12, 0.22, 1, 0],
      [0.62, 0.3, 0.9, 0],
      [0.1, -0.35, 0.86, 74],
    ] as const)
      m.at({ at: [x, tip ? 0.2 : 0, z], tip, scale: k }, () => {
        m.part(
          'linen',
          (t) =>
            lathe(
              t,
              [
                p(0, 0),
                p(0.2, 0),
                p(0.27, 0.1),
                p(0.27, 0.44),
                p(0.17, 0.62),
                p(0.22, 0.7),
                p(0.19, 0.7),
                p(0, 0.62),
              ],
              12,
            ),
          matt,
        );
        m.part('tomato', (t) => lathe(t, [p(0.172, 0.6), p(0.192, 0.62), p(0.186, 0.65)], 12));
        m.part('marigold', (t) => {
          for (const s of [-1, 1])
            pipe(
              t,
              bend([0, 0.14, -0.275], [s * 0.12, 0.28, -0.29], [s * 0.05, 0.42, -0.262], 3),
              [0.02, 0.03, 0.012],
              4,
            );
        });
      });
    m.toy(
      {
        name: 'flour',
        kind: 'once',
        secs: 2,
        sound: 'thump',
        says: ['Poof.', 'It wasn’t the cat, says the cat.'],
      },
      () => {
        for (let i = 0; i < 4; i++)
          m.move(
            {
              k: 'flicker',
              at: [-0.5 + i * 0.16, 0.1, -0.35 + (i % 2) * 0.2],
              by: 0.1,
              rate: 0.6 + i * 0.1,
              rise: 0.8,
            },
            () =>
              m.part('snow', (t) => ball(t, -0.5 + i * 0.16, 0.1, -0.35 + (i % 2) * 0.2, 0.17, 0.9, 8, 5), {
                clear: true,
                casts: false,
                gloss: 0,
              }),
          );
        m.part('snow', (t) => dome(t, -0.42, 0.005, -0.28, 0.34, 0.12, 12, 3), matt);
      },
    );
    paws(
      m,
      'snow',
      [
        p(-0.9, -0.5),
        p(-1.2, -0.72),
        p(-1.52, -0.86),
        p(-1.86, -0.92),
        p(-2.2, -0.86),
        p(-2.54, -0.74),
        p(-2.86, -0.6),
        p(-3.16, -0.44),
        p(-3.44, -0.26),
      ],
      0.008,
      1.5,
    );
    m.solid(-0.2, 0.9, 0, 0.55, 0.65);
    m.solid(-0.6, 0.15, -0.6, -0.1, 0.45);
  },
});

/** Pretzels on a string, big enough to be let down by. */
export const pretzels = piece({
  id: 'in_c001_pretzels',
  name: 'Pretzels on a line',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Length', 3, 1.4, 6, 0.1), n: count('Pretzels', 5, 2, 9) },
  build(o, m) {
    m.part('birch', (t) => {
      const line = Array.from({ length: 11 }, (_, i) =>
        v((i / 10 - 0.5) * o.w, -0.16 * (1 - (i / 5 - 1) * (i / 5 - 1)), -0.09),
      );
      pipe(t, line, 0.012, 4);
    });
    for (let i = 0; i < o.n; i++) {
      const x = ((i + 0.5) / o.n - 0.5) * o.w * 0.96;
      const k = (x / (o.w / 2)) * (x / (o.w / 2));
      m.move(
        {
          k: 'swing',
          axis: [0, 0, 1],
          at: [x, -0.16 * (1 - k), -0.09],
          by: 0.06,
          every: 2.6,
          phase: i * 0.23,
        },
        () =>
          m.at({ at: [x, -0.16 * (1 - k) - 0.24, -0.1] }, () => {
            m.part(
              i % 2 ? 'toast' : 'crust',
              (t) => {
                const way = Array.from({ length: 17 }, (_, j) => {
                  const a = -0.9 + (j / 16) * 4.95;
                  return v(cos(a) * 0.21, 0.02 + sin(a) * 0.19, (j < 3 ? -1 : j > 13 ? 1 : 0) * 0.03);
                });
                pipe(t, [v(-0.1, 0.1, -0.05), ...way, v(0.1, 0.1, 0.03)], 0.042, 6);
              },
              satin,
            );
            m.part('snow', (t) => {
              for (let j = 0; j < 6; j++)
                ball(t, cos(j * 0.6 + 0.3) * 0.21, 0.02 + sin(j * 0.6 + 0.3) * 0.19, -0.042, 0.014, 1, 5, 3);
            });
          }),
      );
    }
  },
});

/** Loaves as long as you are, stood in a tub. */
export const sticks = piece({
  id: 'in_c001_sticks',
  name: 'Tub of long loaves',
  shelf: 'shop',
  zero: 'middle',
  solid: 'round',
  params: { n: count('Loaves', 7, 3, 12) },
  build(o, m) {
    m.part(
      'teal',
      (t) => lathe(t, [p(0, 0), p(0.27, 0), p(0.33, 0.55), p(0.3, 0.55), p(0.27, 0.3), p(0, 0.3)], 16),
      shiny,
    );
    m.part('snow', (t) => lathe(t, [p(0.297, 0.24), p(0.314, 0.36)], 16), shiny);
    for (let i = 0; i < o.n; i++) {
      const a = i * 2.4;
      const q = 0.06 + (i % 3) * 0.07;
      const [x, z] = [cos(a) * q, sin(a) * q];
      const [X, Z] = [x * 2.6, z * 2.2];
      m.part(
        i % 2 ? 'crust' : 'bread',
        (t) =>
          pipe(
            t,
            [
              v(x, 0.12, z),
              v((x + X) / 2, 0.62, (z + Z) / 2),
              v(X, 1.12 + (i % 3) * 0.1, Z),
              v(X * 1.1, 1.24 + (i % 3) * 0.1, Z * 1.1),
            ],
            [0.05, 0.075, 0.07, 0.02],
            7,
          ),
        satin,
      );
    }
  },
});

/** Racks to the ceiling, too full, and still warm. */
export const rack = piece({
  id: 'in_c001_rack',
  name: 'Bread rack',
  shelf: 'shop',
  zero: 'back',
  params: { w: size('Width', 2.6, 1.4, 4, 0.1), n: count('Shelves', 4, 2, 5) },
  build(o, m) {
    const { w, n } = o;
    const top = 0.42 + n * 0.5;
    m.part('birch', (t) => {
      for (const s of [-1, 1]) {
        soft(t, s * (w / 2) - 0.035, s * (w / 2) + 0.035, 0, top, -0.5, -0.43, 0.015);
        soft(t, s * (w / 2) - 0.035, s * (w / 2) + 0.035, 0, top, -0.09, -0.02, 0.015);
      }
      soft(t, -w / 2 - 0.06, w / 2 + 0.06, top, top + 0.07, -0.55, 0, 0.02);
    });
    const rows = [
      ['bread', 'bread', 'buns', 'bread', 'bread', 'buns', 'bread'],
      ['buns', 'doughnuts', 'buns', 'doughnuts', 'buns', 'doughnuts'],
      ['cake', 'bread', 'cake', 'bread', 'cake', 'bread'],
      ['bread', 'buns', 'bread', 'buns', 'bread', 'buns', 'bread'],
      ['bread', 'bread', 'bread', 'bread', 'bread', 'bread'],
    ];
    for (let j = 0; j < n; j++) {
      const y = 0.32 + j * 0.5;
      m.at({ at: [0, y, -0.27], lean: -9 }, () => {
        m.part('pinewood', (t) => soft(t, -w / 2, w / 2, -0.035, 0, -0.24, 0.24, 0.01));
        const row = rows[j % rows.length]!;
        const c = Math.max(2, Math.round((w / 2.6) * row.length));
        for (let i = 0; i < c; i++)
          m.at(
            {
              at: [((i + 0.5) / c - 0.5) * (w - 0.1), 0, 0],
              deg: ((i * 7 + j * 3) % 5) * 6 - 12,
              scale: 1.55,
            },
            () => good(m, row[i % row.length]!, i + j),
          );
      });
    }
    steam(m, -w * 0.2, 1.4, -0.35, 2, 'snow', 0.9);
    steam(m, w * 0.24, 0.9, -0.35, 1, 'snow', 0.9);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C001',
  name: 'Bakery',
  w: 8.2,
  d: 5.8,
  h: 3.3,
  floor: 'tiles',
  paper: 'tiles',
  paint: {
    floor: 'powder',
    floor2: 'powder',
    wall: 'shell',
    wall2: 'snow',
    trim: 'snow',
    wood: 'larch',
    one: 'teal',
    two: 'tomato',
    three: 'sunflower',
  },
  says: [
    'The big one? That’s holding the till up.',
    'We’re up at three. The dough’s up at four.',
    'Yes, they wink. No, we don’t know why.',
    'Croissant for sitting, croissant for eating. Don’t mix them up.',
    'Still warm. Mind your fingers.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 2.3, w: 1.3, h: 2.4, glass: true, c: 'navy' },
    { kind: 'window', wall: 'front', along: -0.9, w: 3.4, h: 1.6, up: 0.8, bars: 'middle' },
    { kind: 'window', wall: 'left', along: 0.2, w: 1.35, h: 1.6, up: 1, top: 'arch' },
    { kind: 'window', wall: 'right', along: 0, w: 1.35, h: 1.6, up: 1, top: 'arch' },
  ],
  pieces: [
    { p: 'in_c001_oven', wall: ['back', 1.75], o: { w: 2.7, h: 3.3 } },
    { p: 'in_c001_rack', wall: ['back', -2.1], o: { w: 2.9, n: 4 } },
    { p: 'in_c001_loaf', at: [1.75, 0, 0.35], o: { w: 3.9 } },
    { p: 'in_c001_pretzels', wall: ['left', 0.3, 3.05], o: { w: 3.2, n: 5 } },
    { p: 'in_c001_dough', at: [-3.6, 0, 1.75], deg: 12 },
    { p: 'in_c001_flour', at: [2.95, 0, -1.55] },
    { p: 'in_c001_sticks', at: [0.35, 0, -1.9] },
    { p: 'in_c001_basket', at: [-1.35, 0, -1.7], deg: 14 },
    { p: 'in_c001_croissant', at: [-3.05, 0, -1.05], deg: 32 },
    { p: 'in_pendant', at: [2.6, 0, 0.2], o: { kind: 'cone', skin: 'tomato', drop: 0.8 } },
    { p: 'in_pendant', at: [0.9, 0, 0.2], o: { kind: 'cone', skin: 'tomato', drop: 0.8 } },
  ],
};
export default room;
