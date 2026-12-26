import type { RoomRecipe } from '../../../../inside/recipe';
import { count, piece, size, skin } from '../../../../inside/furniture';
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
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import { shiny, satin, matt, flat, lit, rod, around, laidOut, lamp, eyes, bird } from './_terraces';

/** The walls are cake: sponge, jam, sponge, and icing that hasn't quite stopped. */
export const layers = piece({
  id: 'in_r122_3_layers',
  name: 'Layers of cake',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 3, 0.4, 10, 0.01),
    h: size('Height', 3.4, 2, 5, 0.05),
    seed: count('Drips', 0, 0, 9),
    at: size('Window along', 0, -4, 4, 0.05),
    win: size('Window wide', 0, 0, 3, 0.05),
    a: skin('honey', 'Sponge'),
    b: skin('jam', 'Jam'),
    c: skin('icing', 'Icing'),
  },
  build(o, m) {
    const w = o.w / 2 + 0.01;
    // Where the window is, somebody has had a bite.
    const [h0, h1] = [o.at - o.win / 2, o.at + o.win / 2];
    const bitten = (x: number) => o.win > 0 && x > h0 - 0.06 && x < h1 + 0.06;
    const layer = (t: Tris, y0: number, y1: number, z: number, but: readonly ('z+' | 'y-')[] = []) => {
      if (o.win > 0 && y1 > 0.95) {
        // (A bite at its very edge leaves only the other side.)
        if (h0 > -w) box(t, -w, h0, y0, y1, -z, 0, but);
        if (w > h1) box(t, h1, w, y0, y1, -z, 0, but);
      } else box(t, -w, w, y0, y1, -z, 0, but);
    };
    m.part(
      o.a,
      (t) => {
        layer(t, 0, 0.94, 0.03, ['z+', 'y-']);
        layer(t, 0.94, 1.02, 0.03, ['z+']);
        layer(t, 1.24, 2.2, 0.03, ['z+']);
      },
      flat,
    );
    m.part(
      `${o.a}-`,
      (t) => {
        const n = Math.round(o.w * 6);
        for (let i = 0; i < n; i++) {
          const x = -w + 0.08 + (((i + o.seed) * 0.618) % 1) * (o.w - 0.16);
          const u = (i * 0.37) % 1;
          const y = i % 2 ? 0.08 + u * 0.86 : 1.32 + u * 0.8;
          if (!bitten(x) || y < 0.85) board(t, round(6, 0.022 + (i % 3) * 0.012, x, y, 0.75), -0.034, 0.008);
        }
      },
      flat,
    );
    m.part(
      o.b,
      (t) => {
        layer(t, 1.09, 1.18, 0.07);
      },
      { gloss: 0.9 },
    );
    m.part(
      'snow',
      (t) => {
        layer(t, 1.0, 1.1, 0.055);
        layer(t, 1.17, 1.26, 0.055);
      },
      { gloss: 0.3 },
    );
    // The icing comes down as far as it likes.
    const edge = (x: number) =>
      (bitten(x) ? 0.16 : 0) + 2.32 - 0.13 * sin(x * 5.1 + o.seed) - 0.08 * sin(x * 11.3 + o.seed * 2);
    m.part(
      o.c,
      (t) => {
        const n = Math.max(3, Math.round(o.w / 0.2));
        for (let i = 0; i < n; i++) {
          const [a, b] = [-w + (i * 2 * w) / n, -w + ((i + 1) * 2 * w) / n];
          facing(
            t,
            [v(a, edge(a), -0.075), v(b, edge(b), -0.075), v(b, o.h, -0.075), v(a, o.h, -0.075)],
            [0, 0, -1],
          );
          facing(
            t,
            [v(a, edge(a), 0), v(b, edge(b), 0), v(b, edge(b), -0.075), v(a, edge(a), -0.075)],
            [0, -1, 0],
          );
        }
        for (let i = 0; i < Math.round(o.w / 0.62); i++) {
          const x = -w + 0.25 + i * 0.62 + ((i * 0.37 + o.seed * 0.13) % 0.25);
          if (x < w - 0.08 && !bitten(x)) {
            const y = edge(x) - 0.12 - ((i * 5 + o.seed) % 4) * 0.09;
            pipe(t, [v(x, edge(x) + 0.1, -0.05), v(x, y, -0.06)], [0.055, 0.045], 6);
            ball(t, x, y, -0.062, 0.06, 1.15, 8, 5);
          }
        }
      },
      { gloss: 0.8 },
    );
    m.part(
      'snow',
      (t) => {
        const n = Math.max(1, Math.round(o.w / 0.34));
        for (let i = 0; i < n; i++) ball(t, -w + ((i + 0.5) * 2 * w) / n, o.h - 0.1, -0.08, 0.13, 0.85, 8, 4);
      },
      { gloss: 0.6 },
    );
    m.part(
      'tomato',
      (t) => {
        const n = Math.max(1, Math.round(o.w / 0.34));
        for (let i = 1; i < n; i += 3)
          ball(t, -w + ((i + 0.5) * 2 * w) / n, o.h + 0.0, -0.12, 0.085, 1, 8, 5);
      },
      shiny,
    );
  },
});

/** They measured the room, and then they measured the sofa. In that order. */
export const halfSofa = piece({
  id: 'in_r122_3_sofa',
  name: 'Half a sofa',
  shelf: 'seats',
  zero: 'back',
  solid: 'own',
  params: { skin: skin('verdigris') },
  build(o, m) {
    m.solid(-0.62, 0.6, -0.9, 0, 0.95);
    m.part(
      o.skin,
      (t) => {
        soft(t, -0.56, 0.4, 0.12, 0.46, -0.9, 0, 0.05);
        soft(t, -0.56, 0.4, 0.4, 1.04, -0.26, 0, 0.09);
        soft(t, 0.36, 0.62, 0.12, 0.72, -0.92, 0, 0.09);
        soft(t, -0.55, 0.36, 0.44, 0.58, -0.86, -0.24, 0.05);
      },
      matt,
    );
    // The cut side: what a sofa is made of.
    m.part(
      'cream2',
      (t) => {
        box(t, -0.585, -0.56, 0.12, 0.56, -0.88, 0);
        box(t, -0.585, -0.56, 0.5, 1.02, -0.24, 0);
      },
      matt,
    );
    m.part(
      'oak',
      (t) => {
        box(t, -0.6, -0.58, 0.14, 0.2, -0.86, -0.02);
        box(t, -0.6, -0.58, 0.18, 0.98, -0.05, -0.0);
        for (const [x, z] of [
          [-0.48, -0.8],
          [0.5, -0.8],
          [-0.48, -0.1],
          [0.5, -0.1],
        ] as const)
          rod(t, v(x, 0, z), v(x, 0.14, z), 0.03, 6);
      },
      satin,
    );
    m.part(
      'steel',
      (t) => {
        for (const z of [-0.72, -0.5, -0.28])
          pipe(
            t,
            Array.from({ length: 9 }, (_, i) => v(-0.6, 0.22 + i * 0.028, z + (i % 2 ? 0.05 : -0.05))),
            0.01,
            4,
          );
      },
      shiny,
    );
    m.part('sunflower', (t) => soft(t, 0.02, 0.34, 0.58, 0.9, -0.36, -0.2, 0.07), matt);
    m.toy(
      {
        name: 'half a sofa',
        kind: 'once',
        secs: 1.6,
        sound: 'boing',
        says: [
          'Boinnng. That’s the half with the springs.',
          'The other half lives next door. We get it at Christmas.',
          'It’s a one-and-a-half-seater. Bring a small friend.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.5, -0.4], by: 0.2, every: 0.35 }, () =>
          m.part(
            'steel',
            (t) => {
              pipe(
                t,
                Array.from({ length: 21 }, (_, i) => {
                  const a = i * 1.1;
                  return v(-0.3 + cos(a) * 0.06, 0.56 + i * 0.016, -0.5 + sin(a) * 0.06);
                }),
                0.012,
                4,
              );
            },
            shiny,
          ),
        ),
    );
    m.place([-0.12, 0.58, -0.5], 'rest', 'sit');
  },
});

/** The bath is a slice too. You get in at the wide end. */
export const bath = piece({
  id: 'in_r122_3_bath',
  name: 'Bath in a slice',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('icing') },
  build(o, m) {
    m.solid(-0.8, 0.8, -0.65, 0.95, 0.65);
    const wedge = (k: number, up = 0): P2[] => {
      const q: P2[] = [
        p(-0.78 * k, -0.6 * k + up),
        p(-0.5 * k, -0.7 * k + up),
        p(0, -0.74 * k + up),
        p(0.5 * k, -0.7 * k + up),
        p(0.78 * k, -0.6 * k + up),
        p(0.1 * k, 0.98 * k + up),
        p(-0.1 * k, 0.98 * k + up),
      ];
      return q;
    };
    const wall = (t: Tris, a: readonly P2[], y0: number, b: readonly P2[], y1: number, out: number) =>
      a.forEach((_, i) => {
        const j = (i + 1) % a.length;
        const n: V3 = [((a[i]![0] + a[j]![0]) / 2) * out, 0, ((a[i]![1] + a[j]![1]) / 2) * out];
        facing(
          t,
          [
            v(a[i]![0], y0, a[i]![1]),
            v(a[j]![0], y0, a[j]![1]),
            v(b[j]![0], y1, b[j]![1]),
            v(b[i]![0], y1, b[i]![1]),
          ],
          n,
        );
      });
    m.part(o.skin, (t) => wall(t, wedge(0.86), 0.06, wedge(1), 0.58, 1), shiny);
    m.part(
      'snow',
      (t) => {
        wall(t, wedge(1.03), 0.56, wedge(1.03), 0.64, 1);
        wall(t, wedge(0.9), 0.4, wedge(0.9), 0.64, -1);
        const [a, b] = [wedge(1.03), wedge(0.9)];
        a.forEach((_, i) => {
          const j = (i + 1) % a.length;
          facing(
            t,
            [
              v(a[i]![0], 0.64, a[i]![1]),
              v(a[j]![0], 0.64, a[j]![1]),
              v(b[j]![0], 0.64, b[j]![1]),
              v(b[i]![0], 0.64, b[i]![1]),
            ],
            [0, 1, 0],
          );
        });
      },
      shiny,
    );
    m.part(
      'gold',
      (t) => {
        for (const [x, z] of [
          [-0.55, -0.45],
          [0.55, -0.45],
          [0, 0.7],
        ] as const)
          ball(t, x, 0.05, z, 0.07, 0.9, 8, 4);
        pipe(t, [v(0, 0.6, 1.02), v(0, 0.98, 1.02), v(0, 1.02, 0.92), v(0, 0.94, 0.8)], 0.03, 7);
        for (const s of [-1, 1]) ball(t, s * 0.1, 0.82, 1.02, 0.04, 0.8, 7, 4);
      },
      shiny,
    );
    m.part('pool', (t) => laidOut(t, wedge(0.9), 0.545), { gloss: 1, crease: 0, casts: false });
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 9; i++) {
          const k = (i * 0.618) % 1;
          ball(t, (k - 0.5) * 1.0, 0.56, -0.52 + ((i * 0.31) % 0.4), 0.08 + (i % 3) * 0.025, 0.8, 8, 4);
        }
      },
      { gloss: 0.8 },
    );
    m.toy(
      {
        name: 'duck’s end of the bath',
        kind: 'once',
        secs: 2.2,
        sound: 'quack',
        says: ['Quack. “This is the pointy end. It’s MY end.”', 'Quack. “Reserved.”'],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.05, 0], every: 0.5 }, () =>
          m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0.55, 0.42], by: 0.6, every: 1.1 }, () =>
            m.at({ at: [0, 0.52, 0.42], scale: 0.42 }, () => bird(m, 'sunflower', { beak: 'tomato' })),
          ),
        ),
    );
  },
});

/** He started at the front door, and he's nearly all here. */
export const dachshund = piece({
  id: 'in_r122_3_dog',
  name: 'Very long dog',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: { l: size('How long', 3.2, 1.2, 6, 0.1), skin: skin('chestnut'), wear: skin('tomato', 'Coat') },
  build(o, m) {
    const { l } = o;
    // From the head at x = −l/2, along, and round the corner towards the back.
    const way: V3[] = [
      v(-l / 2 + 0.2, 0.3, 0),
      v(-l / 4, 0.32, 0),
      v(0, 0.31, 0),
      v(l / 4 - 0.1, 0.31, 0.02),
      v(l / 2 - 0.42, 0.31, 0.12),
      v(l / 2 - 0.2, 0.31, 0.42),
      v(l / 2 - 0.14, 0.31, 0.85),
    ];
    m.part(
      o.skin,
      (t) => {
        pipe(t, way, [0.15, 0.16, 0.15, 0.15, 0.15, 0.155, 0.12], 10);
        for (const [x, z] of [
          [-l / 2 + 0.3, -0.09],
          [-l / 2 + 0.34, 0.1],
          [l / 2 - 0.05, 0.72],
          [l / 2 - 0.25, 0.76],
        ] as const) {
          rod(t, v(x, 0.05, z), v(x, 0.26, z), 0.05, 7);
          ball(t, x - 0.03, 0.045, z, 0.06, 0.7, 7, 4);
        }
      },
      matt,
    );
    m.part(
      o.wear,
      (t) => {
        pipe(
          t,
          [v(-l / 4 - 0.1, 0.325, 0), v(0, 0.325, 0), v(l / 4 - 0.1, 0.32, 0.02)],
          [0.172, 0.175, 0.17],
          11,
        );
      },
      matt,
    );
    m.part(
      'cream2',
      (t) => {
        for (let i = 0; i < 4; i++) {
          const x = -l / 4 + (i * (l / 2 - 0.2)) / 3.4;
          pipe(t, [v(x, 0.325, 0), v(x + 0.07, 0.325, 0)], 0.18, 11);
        }
      },
      matt,
    );
    m.toy(
      {
        name: 'long dog',
        kind: 'once',
        secs: 2.6,
        sound: 'woof',
        says: [
          'Woof. (The tail hears about it later.)',
          'His other end’s in the hall.',
          'It takes two people to say good night to him.',
          'Woof! …wag.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [-l / 2 + 0.2, 0.36, 0], by: 0.12, every: 0.5 }, () => {
          m.part(
            o.skin,
            (t) => {
              pipe(t, [v(-l / 2 + 0.22, 0.34, 0), v(-l / 2 + 0.08, 0.5, 0)], [0.13, 0.13], 9);
              ball(t, -l / 2 + 0.02, 0.56, 0, 0.16, 0.95, 12, 7);
              pipe(t, [v(-l / 2 - 0.05, 0.54, 0), v(-l / 2 - 0.3, 0.49, 0)], [0.11, 0.07], 9);
            },
            matt,
          );
          m.part(
            `${o.skin}-`,
            (t) => {
              for (const s of [-1, 1])
                pipe(
                  t,
                  [
                    v(-l / 2 + 0.05, 0.67, s * 0.11),
                    v(-l / 2 + 0.08, 0.54, s * 0.19),
                    v(-l / 2 + 0.07, 0.38, s * 0.18),
                  ],
                  [0.04, 0.07, 0.05],
                  7,
                );
            },
            matt,
          );
          m.at({ at: [-l / 2 + 0.02, 0, 0], deg: 90 }, () => eyes(m, 0, 0.62, -0.13, 0.06, 0.032));
          m.part('ink', (t) => ball(t, -l / 2 - 0.35, 0.5, 0, 0.038, 0.9, 7, 4), shiny);
        });
        m.move({ k: 'swing', axis: [0, 1, 0], at: [l / 2 - 0.14, 0.34, 0.92], by: 0.6, every: 0.25 }, () =>
          m.part(
            o.skin,
            (t) =>
              pipe(
                t,
                [v(l / 2 - 0.14, 0.34, 0.92), v(l / 2 - 0.13, 0.46, 1.08), v(l / 2 - 0.12, 0.64, 1.14)],
                [0.045, 0.035, 0.01],
                6,
              ),
            matt,
          ),
        );
      },
    );
  },
});

/** It's for the coats. It was for the cake, but nobody had a big enough plate. */
export const fork = piece({
  id: 'in_r122_3_fork',
  name: 'Fork for the coats',
  shelf: 'storage',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 2.1, 1.4, 3, 0.05) },
  build(o, m) {
    const h = o.h;
    m.solidRound(0, 0, 0.24, h);
    m.part(
      'honey',
      (t) => {
        lathe(t, [p(0, 0), p(0.34, 0), p(0.32, 0.12), p(0, 0.16)], 13);
      },
      matt,
    );
    m.part(
      'silver',
      (t) => {
        rod(t, v(0, 0.08, 0), v(0, h * 0.6, 0), 0.035, 8);
        lathe(
          t,
          [p(0, h * 0.58), p(0.06, h * 0.6), p(0.16, h * 0.68), p(0.17, h * 0.72), p(0, h * 0.72)],
          12,
        );
        for (const x of [-0.27, -0.09, 0.09, 0.27])
          pipe(t, [v(x * 0.4, h * 0.68, 0), v(x, h * 0.75, 0), v(x, h, -0.04)], [0.04, 0.032, 0.012], 7);
      },
      shiny,
    );
    m.at({ at: [-0.27, h * 0.9, -0.03], lean: 6 }, () => {
      m.part(
        'jam',
        (t) => {
          lathe(t, [p(0.0, 0.02), p(0.07, 0.0), p(0.16, -0.32), p(0.22, -0.74), p(0, -0.72)], 11);
        },
        matt,
      );
      m.part(
        'snow',
        (t) => {
          for (const y of [-0.25, -0.42, -0.59]) ball(t, 0, y, -0.17 - (-0.25 - y) * 0.12, 0.022, 1, 5, 3);
        },
        satin,
      );
    });
    m.part(
      'verdigris',
      (t) => {
        lathe(
          t,
          [
            p(0.17, h * 0.98),
            p(0.27, h * 0.96),
            p(0.27, h * 0.985),
            p(0.13, h * 1.0),
            p(0.1, h * 1.1),
            p(0, h * 1.12),
          ],
          13,
          0.27,
          -0.05,
        );
      },
      matt,
    );
  },
});

/** Goes to the icing, stops for penguins. */
export const lift = piece({
  id: 'in_r122_3_lift',
  name: 'Lift with somebody in it',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { skin: skin('verdigris') },
  build(o, m) {
    m.solid(-0.72, 0.72, -0.62, 0, 2.3);
    m.part(
      o.skin,
      (t) => {
        for (const s of [-1, 1]) soft(t, s * 0.63 - 0.1, s * 0.63 + 0.1, 0, 2.1, -0.62, 0, 0.03);
        soft(t, -0.76, 0.76, 2.06, 2.34, -0.66, 0, 0.04);
      },
      satin,
    );
    m.part(
      'gold',
      (t) => {
        half(t, 0, 2.34, 0.42);
        soft(t, -0.55, 0.55, 0, 0.05, -0.6, 0, 0.01);
        for (const s of [-1, 1]) box(t, s * 0.53 - 0.012, s * 0.53 + 0.012, 0.05, 2.06, -0.63, -0.6);
      },
      shiny,
    );
    m.part('butter', (t) => box(t, -0.54, 0.54, 0.05, 2.06, -0.08, -0.05, ['z+']), { ...flat, glow: 0.45 });
    m.lamp([0, 1.7, -0.7], 'butter', 0.9, 3);
    m.toy(
      {
        name: 'lift',
        kind: 'once',
        secs: 4.2,
        sound: 'bell',
        says: [
          'Ding! “Is this the cold floor?”',
          'Ding! “I’ll wait for the next one.”',
          'Ding! Fourth floor: icing, candles, penguins.',
          '“I was told there’d be a fridge.”',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 2.36, -0.64], by: 0.9, every: 4 }, () =>
          m.part('tomato', (t) => rod(t, v(0, 2.36, -0.65), v(0, 2.66, -0.65), 0.018, 5), shiny),
        );
        for (const s of [-1, 1])
          m.move({ k: 'open', way: [s * 0.46, 0, 0], time: 0.6 }, () =>
            m.part(
              'gold',
              (t) => {
                for (let i = 0; i < 5; i++) {
                  const x = s * (0.03 + i * 0.11);
                  rod(t, v(x, 0.06, -0.5), v(x, 2.04, -0.5), 0.014, 4);
                  if (i < 4)
                    for (let k = 0; k < 3; k++) {
                      rod(
                        t,
                        v(x, 0.1 + k * 0.64, -0.505),
                        v(x + s * 0.11, 0.74 + k * 0.64, -0.505),
                        0.008,
                        3,
                      );
                      rod(
                        t,
                        v(x + s * 0.11, 0.1 + k * 0.64, -0.505),
                        v(x, 0.74 + k * 0.64, -0.505),
                        0.008,
                        3,
                      );
                    }
                }
              },
              shiny,
            ),
          );
        m.move({ k: 'open', way: [0, 0, -0.24], time: 1 }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.05, -0.28], by: 0.09, every: 0.4 }, () =>
            m.at({ at: [0, 0.05, -0.28] }, () => {
              m.part(
                'ink',
                (t) => {
                  lathe(
                    t,
                    [p(0, 0.06), p(0.2, 0.08), p(0.26, 0.3), p(0.2, 0.62), p(0.17, 0.72), p(0, 0.72)],
                    14,
                  );
                  ball(t, 0, 0.86, 0, 0.2, 0.98, 13, 7);
                  for (const s of [-1, 1])
                    pipe(
                      t,
                      [v(s * 0.2, 0.62, 0), v(s * 0.31, 0.4, -0.02), v(s * 0.3, 0.22, -0.04)],
                      [0.03, 0.055, 0.02],
                      6,
                    );
                },
                satin,
              );
              m.part(
                'snow',
                (t) => {
                  const q: Tris = [];
                  ball(q, 0, 0, 0, 0.2, 1.35, 13, 8);
                  for (let i = 0; i < q.length; i += 3)
                    t.push(q[i]! * 0.92, q[i + 1]! + 0.36, q[i + 2]! * 0.62 - 0.145);
                  ball(t, 0, 0.84, -0.075, 0.145, 0.85, 11, 6);
                },
                matt,
              );
              m.part(
                'tomato',
                (t) => {
                  rod(t, v(0, 0.83, -0.2), v(0, 0.81, -0.33), 0.035, 6);
                },
                satin,
              );
              m.part(
                'amber',
                (t) => {
                  for (const s of [-1, 1]) ball(t, s * 0.1, 0.03, -0.1, 0.09, 0.4, 8, 4);
                },
                satin,
              );
              eyes(m, 0, 0.91, -0.205, 0.06, 0.03);
              m.part(
                'oak',
                (t) => {
                  soft(t, 0.3, 0.42, 0.0, 0.3, -0.24, 0.14, 0.03);
                },
                satin,
              );
              m.part(
                'straw',
                (t) => {
                  lathe(
                    t,
                    [p(0.16, 1.02), p(0.26, 1.0), p(0.26, 1.03), p(0.13, 1.05), p(0.12, 1.15), p(0, 1.16)],
                    13,
                  );
                },
                matt,
              );
            }),
          ),
        );
      },
    );
  },
});
const half = (t: Tris, x: number, y: number, r: number): void =>
  board(
    t,
    Array.from({ length: 15 }, (_, i) => p(x + cos((i * Math.PI) / 14) * r, y + sin((i * Math.PI) / 14) * r)),
    -0.62,
    0.08,
    0.01,
  );

/** One year old. It's been one year old for a hundred and ten years. */
export const candle = piece({
  id: 'in_r122_3_candle',
  name: 'Birthday-candle lamp',
  shelf: 'lights',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 1.5, 0.6, 2.4, 0.05), skin: skin('coral') },
  build(o, m) {
    const h = o.h;
    m.solidRound(0, 0, 0.2, h);
    m.part(
      'snow',
      (t) => {
        around(8, (_, c, s) => ball(t, c * 0.17, 0.05, s * 0.17, 0.09, 0.8, 7, 4));
        drum(t, 0, 0, 0, h, 0.1, 13, 0.015);
      },
      { gloss: 0.5 },
    );
    m.part(
      o.skin,
      (t) =>
        pipe(
          t,
          Array.from({ length: Math.round(h * 14) }, (_, i) => {
            const a = i * 0.62;
            return v(cos(a) * 0.098, 0.08 + i * ((h - 0.12) / Math.round(h * 14)), sin(a) * 0.098);
          }),
          0.026,
          5,
        ),
      { gloss: 0.5 },
    );
    lamp(
      m,
      {
        name: 'birthday candle',
        at: [0, h + 0.05, -0.4],
        c: 'flame',
        power: 1.5,
        reach: 5.2,
        says: ['Hip hip!', 'Don’t blow. It’s the only light on this side.', 'Make a wish. Not that one.'],
      },
      () => {
        m.part('ink', (t) => rod(t, v(0, h, 0), v(0, h + 0.09, 0), 0.012, 4), flat);
        m.move({ k: 'flicker', at: [0, h + 0.08, 0], by: 0.1, rate: 3 }, () =>
          m.part(
            'flame',
            (t) => lathe(t, [p(0, h + 0.06), p(0.07, h + 0.13), p(0.075, h + 0.18), p(0, h + 0.36)], 11),
            lit,
          ),
        );
      },
    );
  },
});

/** The flatiron: a slice of the street, with somebody living in it. */
const room: RoomRecipe = {
  v: 1,
  id: 'R122-3',
  name: 'Flatiron flats',
  w: 9,
  d: 6.4,
  h: 3.4,
  shape: 'cut',
  floor: 'tiles',
  dim: 0.42,
  paint: { floor: 'blush', floor2: 'ivory', wood: 'pine', trim: 'snow', wall: 'ivory' },
  openings: [
    { kind: 'door', wall: 0, along: 0, w: 1.3, h: 2.3, top: 'round', c: 'pine' },
    { kind: 'window', wall: 3, along: 0.45, w: 1.1, h: 1.35, up: 0.95, top: 'arch' },
    { kind: 'window', wall: 5, along: 0, w: 1.3, h: 1.35, up: 0.95, top: 'arch' },
  ],
  pieces: [
    ...(
      [
        [2, 2.16, 1, 0, 0],
        [3, 5.92, 2, -0.45, 1.1],
        [4, 2.16, 3, 0, 0],
        [1, 4.86, 4, 0, 0],
        [5, 4.86, 5, 0, 1.3],
      ] as const
    ).map(([i, w, seed, at, win]) => ({
      p: 'in_r122_3_layers',
      wall: [i, 0, 0] as [number, number, number],
      o: { w, h: 3.4, seed, at, win },
    })),
    { p: 'in_r122_3_lift', wall: [3, 2.0] },
    { p: 'in_r122_3_sofa', wall: [3, -1.35] },
    { p: 'in_r122_3_candle', at: [2.75, 0, 2.3], o: { h: 1.6 } },
    { p: 'in_r122_3_candle', at: [-0.95, 0, 2.7], o: { h: 1.25, skin: 'verdigris' } },
    { p: 'in_r122_3_bath', at: [0.55, 0, 0.95], deg: 14 },
    { p: 'in_r122_3_dog', at: [-0.6, 0, -0.75], deg: 0, o: { l: 3 } },
    { p: 'in_r122_3_fork', at: [-3.45, 0, 1.75], deg: 40 },
    { p: 'in_counter', wall: [5, -0.1], o: { w: 1.9, skin: 'jam', has: 'both', top: 'snow' } },
    { p: 'in_terrace_sconce', wall: [4, 0, 1.75], o: { kind: 'globe', skin: 'butter', arm: 'gold' } },
    { nook: 'fond', at: [-1.9, 0, -2.15], deg: -70 },
    { nook: 'table', at: [2.15, 0, -1.5] },
    {
      p: 'in_bed',
      wall: [1, -0.95],
      o: { w: 1.5, l: 1.9, quilt: 'jam', pattern: 'dots', head: 'round', skin: 'gold' },
    },
    { nook: 'bed', wall: [1, 0.85] },
    { p: 'in_doormat', at: [0, 0, -2.8], o: { skin: 'jam' } },
  ],
};
export default room;
