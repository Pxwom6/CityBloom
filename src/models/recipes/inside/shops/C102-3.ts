import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  board,
  box,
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
import { flat, patch, shiny, tagOn, TAU } from './_highstreet';

/** The twin-gabled warehouse: furniture that comes flat, in through the roof, and goes together more or less. */

/** One of the two gables, seen from behind: beams, a round window, and its point up in the roof. */
export const gable = piece({
  id: 'in_c102_3_gable',
  name: 'Gable',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 5, 3, 7, 0.1), h: size('Height', 4.4, 3, 6, 0.1), skin: skin('honey') },
  build(o, m) {
    const [x, h] = [o.w / 2, o.h];
    const eave = h * 0.56;
    m.part(o.skin, (t) => board(t, [p(-x, eave), p(x, eave), p(0, h)], -0.08, 0.08), {
      gloss: 0.1,
      crease: 10,
    });
    m.part(
      'walnut',
      (t) => {
        pipe(
          t,
          [v(-x - 0.1, eave - 0.05, -0.12), v(0, h + 0.05, -0.12), v(x + 0.1, eave - 0.05, -0.12)],
          0.1,
          6,
        );
        soft(t, -x, x, eave - 0.1, eave + 0.1, -0.2, 0, 0.02);
        for (const s of [-1, 1]) {
          soft(t, s * (x - 0.1) - 0.1, s * (x - 0.1) + 0.1, 0, eave, -0.2, 0, 0.02);
          pipe(t, [v(s * (x - 0.1), eave - 0.75, -0.1), v(s * (x - 0.85), eave - 0.05, -0.1)], 0.07, 5);
        }
      },
      { gloss: 0.2 },
    );
    m.part(
      'snow',
      (t) => {
        const q = round(16, 0.36, 0, eave + (h - eave) * 0.36).map(([a, b]) => v(a, b, -0.1));
        pipe(t, [...q, q[0]!], 0.055, 5);
      },
      { gloss: 0.4 },
    );
    m.part(
      'powder',
      (t) => {
        board(t, round(16, 0.35, 0, eave + (h - eave) * 0.36), -0.095, 0.01);
      },
      { ...flat, gloss: 1 },
    );
  },
});

/** It comes in through the ceiling. It always has. Nobody has told it about the door. */
export const hoist = piece({
  id: 'in_c102_3_hoist',
  name: 'Wardrobe on the hoist',
  shelf: 'show',
  zero: 'ceiling',
  params: { skin: skin('two'), up: size('Hangs down', 1.0, 0, 2.5, 0.1) },
  build(o, m) {
    const high = m.high;
    m.part('walnut', (t) => soft(t, -0.11, 0.11, -0.02, 0.2, -1.1, 1.2, 0.03), { gloss: 0.3 });
    m.at({ at: [0, -0.2, 0], tip: 90 }, () =>
      m.part(
        'iron',
        (t) => {
          drum(t, 0, 0, -0.07, 0.07, 0.19, 14, 0.03);
        },
        shiny,
      ),
    );
    const [w, h, d] = [0.62, 1.75, 0.32];
    const y = -o.up - h;
    const down = -(high + y) + 0.03;
    // (A row on the floor to say where it lands.)
    m.part(
      'sunflower',
      (t) => {
        for (const s of [-1, 1]) {
          box(t, s * 0.85 - 0.04, s * 0.85 + 0.04, -high + 0.004, -high + 0.012, -0.55, 0.55, ['y-']);
          box(t, -0.85, 0.85, -high + 0.004, -high + 0.012, s * 0.55 - 0.04, s * 0.55 + 0.04, ['y-']);
        }
      },
      flat,
    );
    m.toy(
      {
        name: 'wardrobe',
        sound: 'creak',
        says: [
          'Down a bit. Down a bit. That’s the customer. Up a bit.',
          'Delivered. Assembled, even. It must be somebody else’s.',
        ],
      },
      () =>
        m.move({ k: 'open', way: [0, down, 0], time: 1.4 }, () => {
          m.part('crust', (t) => {
            pipe(t, [v(0, y + h + 0.34, 0), v(0, 0.9, 0)], 0.024, 5);
            for (const s of [-1, 1]) {
              pipe(
                t,
                [v(0, y + h + 0.36, 0), v(s * (w + 0.02), y + h + 0.02, 0), v(s * (w + 0.03), y + 0.02, 0)],
                0.028,
                5,
              );
            }
            pipe(t, [v(-w, y + h * 0.5, -d - 0.02), v(w, y + h * 0.5, -d - 0.02)], 0.024, 5);
            pipe(t, [v(-w - 0.03, y - 0.02, 0), v(w + 0.03, y - 0.02, 0)], 0.028, 5);
          });
          m.part(
            o.skin,
            (t) => {
              soft(t, -w, w, y + 0.06, y + h - 0.06, -d, d, 0.03);
              soft(t, -w - 0.05, w + 0.05, y + h - 0.1, y + h, -d - 0.05, d + 0.05, 0.03);
              for (const s of [-1, 1])
                for (const z of [-1, 1])
                  soft(
                    t,
                    s * (w - 0.1) - 0.05,
                    s * (w - 0.1) + 0.05,
                    y,
                    y + 0.1,
                    z * (d - 0.08) - 0.05,
                    z * (d - 0.08) + 0.05,
                    0.02,
                  );
            },
            { gloss: 0.5 },
          );
          m.part(
            `${o.skin}+`,
            (t) => {
              for (const s of [-1, 1])
                soft(
                  t,
                  s * w * 0.5 - w * 0.42,
                  s * w * 0.5 + w * 0.42,
                  y + 0.16,
                  y + h - 0.2,
                  -d - 0.025,
                  -d + 0.01,
                  0.02,
                );
            },
            { gloss: 0.5 },
          );
          m.part(
            'gold',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.09, y + h * 0.46, -d - 0.05, 0.04, 1, 8, 5);
            },
            shiny,
          );
          m.at({ at: [w * 0.55, y + 0.62, -d - 0.05], tip: -8 }, () => tagOn(m, 0.24, 3));
          // A sleeve has been shut in it.
          m.part('tomato', (t) =>
            pipe(
              t,
              [v(0, y + 0.95, -d), v(-0.03, y + 0.84, -d - 0.09), v(-0.02, y + 0.6, -d - 0.08)],
              [0.05, 0.07, 0.06],
              7,
            ),
          );
        }),
    );
  },
});

/** The chair. They did follow the pictures. */
export const chair = piece({
  id: 'in_c102_3_chair',
  name: 'Chair with a leg on its seat',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1.5, 0.8, 2.4, 0.1), skin: skin('birch') },
  build(o, m) {
    m.part('snow', (t) => drum(t, 0, 0, 0, 0.26, 0.92, 26, 0.03), { gloss: 0.6 });
    m.part('tomato', (t) => lathe(t, [p(0.925, 0.07), p(0.935, 0.08), p(0.935, 0.17), p(0.925, 0.18)], 26), {
      gloss: 0.6,
    });
    m.toy(
      {
        name: 'chair',
        kind: 'once',
        secs: 4,
        sound: 'whirr',
        says: [
          'We followed the pictures.',
          'It’s our best seller. People buy it to sit near.',
          'There’s nothing wrong with it. There’s a leg over.',
        ],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.25 }, () =>
          m.at({ at: [0, 0.26, 0], scale: o.s, deg: 28 }, () => {
            m.part(
              o.skin,
              (t) => {
                soft(t, -0.25, 0.25, 0.4, 0.46, -0.24, 0.24, 0.02);
                for (const [x, z] of [
                  [-0.2, -0.19],
                  [0.2, 0.19],
                  [-0.2, 0.19],
                ] as const)
                  pipe(t, [v(x, 0.42, z), v(x * 1.1, 0, z * 1.1)], [0.036, 0.028], 7);
                for (const x of [-0.2, 0.2]) pipe(t, [v(x, 0.44, 0.21), v(x, 1.02, 0.27)], 0.03, 6);
                for (const y of [0.68, 0.86, 1.0])
                  soft(
                    t,
                    -0.23,
                    0.23,
                    y - 0.04,
                    y + 0.04,
                    0.23 + (y - 0.4) * 0.06,
                    0.26 + (y - 0.4) * 0.06,
                    0.012,
                  );
              },
              { gloss: 0.5 },
            );
            // …and the fourth, where it fitted best.
            m.part(
              'tomato',
              (t) => {
                pipe(t, [v(0.04, 0.46, -0.05), v(0.06, 0.87, -0.05)], [0.036, 0.028], 7);
              },
              { gloss: 0.5 },
            );
            m.part(
              'brass',
              (t) => {
                for (const [x, z] of [
                  [-0.2, -0.19],
                  [0.2, 0.19],
                  [-0.2, 0.19],
                  [0.04, -0.05],
                ] as const)
                  drum(t, x, z, 0.46, 0.475, 0.022, 7, 0);
              },
              shiny,
            );
            // The corner it was meant for stands on a book.
            m.part(
              'navy',
              (t) => {
                for (let i = 0; i < 5; i++) soft(t, 0.08, 0.34, i * 0.08, i * 0.08 + 0.07, -0.3, -0.1, 0.01);
              },
              { gloss: 0.3 },
            );
            m.part(
              'snow',
              (t) => {
                for (let i = 0; i < 5; i++)
                  box(t, 0.09, 0.345, i * 0.08 + 0.015, i * 0.08 + 0.055, -0.305, -0.11);
              },
              flat,
            );
          }),
        ),
    );
    m.place([1.25, 0, -0.5], 'shop', 'stand', 120);
  },
});

/** The one that was left over, on velvet. */
export const screw = piece({
  id: 'in_c102_3_screw',
  name: 'The screw that was left over',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('plum') },
  build(o, m) {
    m.part(
      'ivory',
      (t) =>
        lathe(
          t,
          [
            p(0, 0),
            p(0.34, 0),
            p(0.34, 0.08),
            p(0.24, 0.16),
            p(0.22, 0.7),
            p(0.33, 0.78),
            p(0.33, 0.86),
            p(0, 0.86),
          ],
          16,
        ),
      { gloss: 0.6 },
    );
    m.part(
      o.skin,
      (t) => {
        soft(t, -0.27, 0.27, 0.86, 1.0, -0.27, 0.27, 0.07);
      },
      { gloss: 0.1 },
    );
    m.part(
      'gold',
      (t) => {
        for (const a of [-1, 1]) for (const b of [-1, 1]) ball(t, a * 0.28, 0.92, b * 0.28, 0.045, 1, 7, 5);
      },
      shiny,
    );
    m.toy(
      {
        name: 'screw',
        kind: 'once',
        secs: 3.5,
        sound: 'gong',
        says: [
          'There was one left over. Nobody knows what from.',
          'Everything still stands. We walk past it all quite softly.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.5 }, () =>
          m.at({ at: [0, 1.0, 0], tip: 24 }, () => {
            m.part(
              'chrome',
              (t) => {
                const y = (i: number) => 0.06 + i * 0.05;
                lathe(
                  t,
                  [
                    p(0, 0),
                    p(0.03, 0.05),
                    ...Array.from({ length: 7 }, (_, i) => [p(0.05, y(i)), p(0.08, y(i) + 0.025)]).flat(),
                    p(0.05, 0.42),
                    p(0.14, 0.5),
                    p(0.14, 0.53),
                    p(0, 0.54),
                  ],
                  14,
                );
              },
              { gloss: 1, crease: 25 },
            );
            m.part(
              'iron',
              (t) => {
                box(t, -0.1, 0.1, 0.535, 0.546, -0.02, 0.02);
                box(t, -0.02, 0.02, 0.535, 0.546, -0.1, 0.1);
              },
              flat,
            );
          }),
        );
        m.lamp([0, 1.7, -0.5], 'bulb', 0.6, 2.4);
      },
    );
    m.part('ice', (t) => lathe(t, [p(0.31, 0.86), p(0.31, 1.5), p(0.22, 1.7), p(0, 1.76)], 16), {
      clear: true,
      gloss: 1,
    });
    m.place([0, 0, -0.85], 'watch', 'stand', 180);
  },
});

/** Uprights, beams, and long flat boxes of what will one day be a bed. */
export const rack = piece({
  id: 'in_c102_3_rack',
  name: 'Flat packs on a rack',
  shelf: 'storage',
  zero: 'back',
  params: {
    w: size('Width', 2.6, 1.4, 4, 0.1),
    n: count('Shelves', 3, 1, 4),
    h: size('Each', 0.95, 0.5, 1.4, 0.05),
    skin: skin('navy'),
  },
  build(o, m) {
    const x = o.w / 2;
    const d = 0.8;
    m.part(
      o.skin,
      (t) => {
        for (const s of [-1, 1])
          for (const z of [-d + 0.05, -0.05])
            soft(t, s * x - 0.05, s * x + 0.05, 0, o.n * o.h + 0.16, z - 0.05, z + 0.05, 0.01);
      },
      { gloss: 0.6 },
    );
    m.part(
      'marigold',
      (t) => {
        for (let i = 0; i < o.n; i++)
          for (const z of [-d + 0.05, -0.05])
            soft(t, -x, x, i * o.h + 0.1, i * o.h + 0.21, z - 0.04, z + 0.04, 0.01);
      },
      { gloss: 0.6 },
    );
    for (let i = 0; i < o.n; i++) {
      const y = i * o.h + 0.21;
      let at = y;
      for (let k = 0; at < y + o.h - 0.34 && k < 4; k++) {
        const thick = 0.12 + ((i * 3 + k * 5) % 4) * 0.035;
        const long = x * (0.78 + ((i + k * 2) % 3) * 0.09);
        const off = (((i + k) % 3) - 1) * 0.08;
        m.part(
          k % 3 === 1 ? 'waffle' : 'crust',
          (t) => soft(t, -long + off, long + off, at, at + thick - 0.01, -d + 0.02, -0.06, 0.012),
          { gloss: 0.1 },
        );
        m.part(
          k % 2 ? 'tomato' : 'leaf',
          (t) =>
            box(
              t,
              off - long * 0.7,
              off - long * 0.7 + 0.3,
              at + 0.02,
              at + thick - 0.03,
              -d + 0.012,
              -d + 0.03,
            ),
          flat,
        );
        m.part(
          'cocoa',
          (t) => {
            // (A picture of what's in it, about as helpful as ever.)
            const q = off + long * 0.6;
            box(t, q - 0.1, q + 0.1, at + thick * 0.55, at + thick * 0.7, -d + 0.014, -d + 0.03);
            for (const s of [-1, 1])
              box(
                t,
                q + s * 0.08 - 0.012,
                q + s * 0.08 + 0.012,
                at + 0.02,
                at + thick * 0.6,
                -d + 0.014,
                -d + 0.03,
              );
          },
          flat,
        );
        at += thick;
      }
    }
    m.place([0, 0, -d - 0.5], 'shop', 'stand', 180);
  },
});

/** How it goes together, in four pictures. */
export const steps = piece({
  id: 'in_c102_3_steps',
  name: 'Instructions',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 3.2, 2, 5, 0.1), h: size('Height', 1.2, 0.8, 2, 0.1) },
  build(o, m) {
    const { w, h } = o;
    m.part('snow', (t) => soft(t, -w / 2, w / 2, -h / 2, h / 2, -0.04, 0, 0.01), { gloss: 0.1 });
    const each = w / 4;
    const k = Math.min(each, h) * 0.9;
    const X = (i: number) => w / 2 - (i + 0.5) * each;
    m.part(
      'ink',
      (t) => {
        const z = -0.05;
        const line = (q: readonly P2[], r = 0.014 * k) =>
          pipe(
            t,
            q.map(([a, b]) => v(a, b, z)),
            r,
            4,
          );
        for (let i = 1; i < 4; i++)
          box(
            t,
            w / 2 - i * each - 0.008,
            w / 2 - i * each + 0.008,
            -h / 2 + 0.08,
            h / 2 - 0.08,
            -0.046,
            -0.04,
          );
        // One: planks, and a screw.
        for (let i = 0; i < 3; i++)
          line(
            [p(X(0) - 0.3 * k, -0.28 * k + i * 0.14 * k), p(X(0) + 0.3 * k, -0.2 * k + i * 0.14 * k)],
            0.03 * k,
          );
        line([p(X(0) + 0.05 * k, 0.24 * k), p(X(0) + 0.05 * k, 0.38 * k)], 0.03 * k);
        // Two: a person, an arrow, a box.
        for (const [i, sad] of [
          [1, 0],
          [2, 1],
        ] as const) {
          const x = X(i) + (sad ? 0 : 0.2 * k);
          const q = round(12, 0.11 * k, x, 0.16 * k);
          line([...q, q[0]!]);
          line([
            p(x - 0.13 * k, -0.36 * k),
            p(x - 0.1 * k, 0.03 * k),
            p(x + 0.1 * k, 0.03 * k),
            p(x + 0.13 * k, -0.36 * k),
          ]);
          board(t, round(6, 0.017 * k, x - 0.04 * k, 0.18 * k), -0.06, 0.01);
          board(t, round(6, 0.017 * k, x + 0.04 * k, 0.18 * k), -0.06, 0.01);
          line(
            sad
              ? [p(x - 0.05 * k, 0.09 * k), p(x, 0.11 * k), p(x + 0.05 * k, 0.09 * k)]
              : [p(x - 0.05 * k, 0.11 * k), p(x, 0.09 * k), p(x + 0.05 * k, 0.11 * k)],
          );
          line(
            sad
              ? [p(x - 0.1 * k, 0), p(x - 0.26 * k, 0.12 * k), p(x - 0.12 * k, 0.24 * k)]
              : [p(x - 0.1 * k, 0), p(x - 0.3 * k, -0.05 * k)],
          );
        }
        line([
          p(X(1) - 0.34 * k, -0.34 * k),
          p(X(1) - 0.34 * k, 0.05 * k),
          p(X(1) - 0.05 * k, 0.05 * k),
          p(X(1) - 0.05 * k, -0.34 * k),
          p(X(1) - 0.34 * k, -0.34 * k),
        ]);
      },
      flat,
    );
    // Three: a cloud over his head. Four: it is a boat.
    m.part(
      'tomato',
      (t) => {
        const x = X(2) + 0.02 * k;
        pipe(
          t,
          [
            v(x - 0.07 * k, 0.4 * k, -0.05),
            v(x, 0.48 * k, -0.05),
            v(x + 0.08 * k, 0.41 * k, -0.05),
            v(x, 0.33 * k, -0.05),
            v(x, 0.31 * k, -0.05),
          ],
          0.02 * k,
          4,
        );
        board(t, round(7, 0.022 * k, x, 0.27 * k), -0.055, 0.01);
        const b = X(3);
        board(
          t,
          [
            p(b - 0.32 * k, -0.08 * k),
            p(b + 0.32 * k, -0.08 * k),
            p(b + 0.2 * k, -0.28 * k),
            p(b - 0.2 * k, -0.28 * k),
          ],
          -0.05,
          0.01,
        );
      },
      flat,
    );
    m.part(
      'sunflower',
      (t) =>
        board(
          t,
          [p(X(3) + 0.02 * k, -0.02 * k), p(X(3) + 0.02 * k, 0.36 * k), p(X(3) + 0.28 * k, -0.02 * k)],
          -0.05,
          0.01,
        ),
      flat,
    );
    m.part(
      'pool',
      (t) => {
        for (let i = 0; i < 4; i++)
          board(t, round(8, 0.09 * k, X(3) + (i - 1.5) * 0.16 * k, -0.34 * k, 0.5), -0.052, 0.01);
      },
      flat,
    );
  },
});

/** It was going to be a bookcase. */
export const boat = piece({
  id: 'in_c102_3_boat',
  name: 'What it turned out to be',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { l: size('Length', 2.5, 1.6, 3.6, 0.1), skin: skin('birch') },
  build(o, m) {
    const x = o.l / 2;
    const side = (y: number, k: number) => [
      v(-x * 0.92, y, -0.42 * k),
      v(-x * 0.2, y, -0.56 * k),
      v(x * 0.55, y, -0.4 * k),
      v(x * (0.9 + y * 0.2), y + 0.05, 0),
      v(x * 0.55, y, 0.4 * k),
      v(-x * 0.2, y, 0.56 * k),
      v(-x * 0.92, y, 0.42 * k),
    ];
    m.toy(
      {
        name: 'bookcase',
        kind: 'once',
        secs: 4,
        sound: 'creak',
        says: [
          'It was going to be a bookcase.',
          'Shelf four has a very good rudder.',
          'Row, row, row your books.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0, 0], by: 0.07, every: 1.6 }, () => {
          const rows = [side(0.06, 0.5), side(0.22, 0.86), side(0.4, 1), side(0.58, 1.08)];
          for (let r = 0; r < 3; r++)
            m.part(
              r % 2 ? 'waffle' : o.skin,
              (t) => {
                const [a, b] = [rows[r]!, rows[r + 1]!];
                for (let i = 0; i + 1 < a.length; i++) {
                  const q = [a[i]!, a[i + 1]!, b[i + 1]!, b[i]!];
                  const n: [number, number, number] = [0, 0, i < 3 ? -1 : 1];
                  for (const s of [1, -1]) {
                    const f = q.map(([u, y, w]) => v(u * (s > 0 ? 1 : 0.97), y, w * (s > 0 ? 1 : 0.94)));
                    facing(t, f, [n[0] * s, 0, n[2] * s]);
                  }
                }
                const [c, d] = [a[0]!, a[6]!];
                facing(t, [c, d, b[6]!, b[0]!], [-1, 0, 0]);
                facing(
                  t,
                  [c, d, b[6]!, b[0]!].map(([u, y, w]) => v(u + 0.03, y, w)),
                  [1, 0, 0],
                );
              },
              { gloss: 0.4, crease: 12 },
            );
          m.part(
            'waffle',
            (t) => {
              soft(t, -x * 0.9, x * 0.7, 0.08, 0.13, -0.24, 0.24, 0.01);
              for (const a of [-0.55, 0.12])
                soft(t, x * a - 0.12, x * a + 0.12, 0.38, 0.44, -0.5, 0.5, 0.015);
            },
            { gloss: 0.4 },
          );
          const cs = ['tomato', 'navy', 'leaf', 'sunflower', 'plum', 'teal'];
          for (let i = 0; i < 6; i++)
            m.part(
              cs[i]!,
              (t) =>
                soft(
                  t,
                  x * 0.32 + i * 0.075,
                  x * 0.32 + i * 0.075 + 0.065,
                  0.13,
                  0.52 + (i % 3) * 0.06,
                  -0.2,
                  0.18,
                  0.01,
                ),
              { gloss: 0.3 },
            );
          m.part('oak', (t) => pipe(t, [v(-x * 0.2, 0.13, 0), v(-x * 0.2, 1.75, 0)], 0.035, 6));
          m.part(
            'tomato',
            (t) => {
              for (const s of [-1, 1])
                facing(
                  t,
                  [
                    v(-x * 0.2 - 0.03, 0.75, 0.01 * s),
                    v(-x * 0.2 - 0.03, 1.72, 0.01 * s),
                    v(-x * 0.86, 0.75, 0.1),
                  ],
                  [0, 0, s],
                );
            },
            { gloss: 0.1 },
          );
          for (const s of [-1, 1])
            m.part('birch', (t) => {
              pipe(t, [v(-x * 0.3, 0.6, s * 0.52), v(-x * 0.65, 0.12, s * 0.98)], 0.024, 5);
              soft(t, -x * 0.72 - 0.1, -x * 0.72 + 0.1, 0.02, 0.06, s * 1.02 - 0.14, s * 1.02 + 0.14, 0.015);
            });
        }),
    );
    m.at({ at: [x * 0.55, 0.42, -0.45], tip: 6 }, () => tagOn(m, 0.26, 2));
    m.solid(-x * 0.95, x * 0.95, -0.55, 0.55, 0.6);
    m.place([-x * 0.55, 0.44, 0], 'rest', 'sit', -90);
  },
});

/** The key to all of it. */
export const key = piece({
  id: 'in_c102_3_key',
  name: 'The little bent key',
  shelf: 'show',
  zero: 'back',
  params: { h: size('How big', 2.1, 1, 3.4, 0.1) },
  build(o, m) {
    m.toy(
      {
        name: 'little bent key',
        kind: 'once',
        secs: 2,
        sound: 'clunk',
        says: ['Everyone has nine of these at home. This is the big one.', 'Lefty tighty. No. Righty… no.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.1, 0], by: 0.05, every: 1 }, () =>
          m.part(
            'chrome',
            (t) =>
              pipe(
                t,
                [v(-0.5, 0.12, -0.42), v(-0.1, 0.1, -0.42), v(0, 0.2, -0.41), v(0.06, o.h, -0.1)],
                0.1,
                6,
              ),
            { gloss: 1, crease: 25 },
          ),
        ),
    );
  },
});

/** Follow the arrows. They know the way. They have never said where. */
export const arrows = piece({
  id: 'in_c102_3_arrows',
  name: 'Arrows on the floor',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: {
    w: size('Across', 5, 2, 10, 0.1),
    d: size('Back', 2.6, 1, 7, 0.1),
    n: count('Arrows', 10, 4, 20),
    skin: skin('sunflower'),
  },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        for (let i = 0; i < o.n; i++) {
          const a = (i / o.n) * TAU;
          const [x, z] = [cos(a) * o.w * 0.5, sin(a) * o.d * 0.5];
          const [dx, dz] = [-sin(a) * o.w, cos(a) * o.d];
          const l = Math.sqrt(dx * dx + dz * dz);
          const [ux, uz] = [dx / l, dz / l];
          const at = (f: number, s: number) => p(x + ux * f - uz * s, z + uz * f + ux * s);
          patch(t, [at(0.3, 0), at(0.02, 0.2), at(0.02, -0.2)], 0.007);
          patch(t, [at(0.03, 0.08), at(0.03, -0.08), at(-0.24, -0.08), at(-0.24, 0.08)], 0.007);
        }
      },
      flat,
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C102-3',
  name: 'Twin-gabled warehouse',
  w: 11,
  d: 7,
  h: 4.4,
  floor: 'concrete',
  paper: 'planks',
  paint: {
    floor: 'stone',
    floor2: 'mist',
    wall: 'pistachio',
    trim: 'snow',
    wood: 'walnut',
    one: 'navy',
    two: 'lagoon',
    three: 'sunflower',
  },
  says: [
    'All you need is one of these. No, the other one of these.',
    'It’s two people, twenty minutes. Or one person, a weekend.',
    'The way out? Follow the arrows. See you again shortly.',
    'If there’s one left over, you did it right.',
    'Mind your heads. That’s your wardrobe.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 3.2, w: 1.6, h: 2.5, glass: true, c: 'pine' },
    { kind: 'window', wall: 'front', along: -1.5, w: 3.4, h: 1.5, up: 0.9, bars: 'middle' },
    { kind: 'window', wall: 'back', along: -2.75, w: 1.5, h: 1.5, up: 0.7, bars: 'cross' },
  ],
  pieces: [
    { p: 'in_c102_3_gable', wall: ['back', -2.75], o: { w: 5.3, h: 4.35, skin: 'honey' } },
    { p: 'in_c102_3_gable', wall: ['back', 2.75], o: { w: 5.3, h: 4.35, skin: 'honey' } },
    { p: 'in_c102_3_arrows', at: [0.5, 0, -0.45], o: { w: 5.2, d: 3.3, n: 12 } },
    { p: 'in_c102_3_hoist', at: [-0.1, 0, 1.9], o: { skin: 'tomato', up: 0.95 } },
    { p: 'in_c102_3_steps', wall: ['back', 3.2, 1.5], o: { w: 3.8, h: 1.2 } },
    { p: 'in_c102_3_rack', wall: ['left', 1.7], o: { w: 2.8, n: 3 } },
    { p: 'in_c102_3_rack', wall: ['left', -1.4], o: { w: 2.8, n: 2 } },
    { p: 'in_c102_3_chair', at: [0.75, 0, -0.55], o: { s: 2 } },
    { p: 'in_c102_3_screw', at: [-1.95, 0, 0.55] },
    { p: 'in_c102_3_key', wall: ['back', 0.95], flip: true },
    // Somebody's living room, nearly.
    { p: 'in_rug', at: [-3.9, 0, 1.6], o: { w: 2.6, d: 1.9, kind: 'stripes', a: 'tomato', b: 'butter' } },
    { p: 'in_sofa', at: [-3.7, 0, 2.95], o: { w: 1.9, skin: 'lagoon', pillow: 'sunflower' } },
    { p: 'in_floor_lamp', at: [-5, 0, 2.7], o: { kind: 'arc', skin: 'sunflower' } },
    { p: 'in_c102_3_boat', at: [-3.35, 0, -1.9], deg: 12 },
    { p: 'in_till', at: [2.9, 0, 1.55], deg: 30, o: { w: 1.5, skin: 'sunflower', front: 'plain' } },
    { p: 'in_pendant', at: [2.6, 0, 0.2], o: { kind: 'cone', drop: 1.4, skin: 'navy', power: 1.3 } },
    { p: 'in_pendant', at: [-2.9, 0, 0], o: { kind: 'cone', drop: 1.4, skin: 'navy', power: 1.3 } },
  ],
};
export default room;
