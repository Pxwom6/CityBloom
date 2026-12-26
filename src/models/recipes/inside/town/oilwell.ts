import { fire } from '../../../kit/shelves/insideHome';
import { piece, size, skin } from '../../../../inside/furniture';
import { speck } from '../../../../inside/shell';
import type { RoomRecipe } from '../../../../inside/recipe';
import { ball, bend, board, cos, drum, lathe, p, pipe, sin, v } from '../../../../inside/shapes';
import { TAU, around, bx, disc, egg, eyes, flat, half, lit, plate, rod, shiny } from './_town';

/** The oil well: the donkey's stable. He nods. He has nodded since they built it. He agrees with everything. */

/** The donkey, as big as the stable will take, nodding over his bucket. */
export const donkey = piece({
  id: 'in_oilwell_donkey',
  name: 'The nodding donkey',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: { s: size('How big', 1, 0.6, 1.3, 0.05), skin: skin('periwinkle'), saddle: skin('tomato') },
  build(o, m) {
    m.at({ at: [0, 0, 0], scale: o.s }, () => {
      const c = o.skin;
      // Four thick legs, a barrel of a body, a saddle nobody has ever dared to sit on.
      m.part(
        c,
        (t) => {
          egg(t, 0, 1.32, 0.35, 0.56, 0.55, 0.98, 18, 11);
          for (const x of [-1, 1])
            for (const z of [-0.28, 0.98])
              pipe(
                t,
                [v(x * 0.3, 1.2, z), v(x * 0.33, 0.6, z), v(x * 0.33, 0.12, z)],
                [0.21, 0.15, 0.165],
                10,
              );
        },
        { gloss: 0.15 },
      );
      m.part(
        'ink',
        (t) => {
          for (const x of [-1, 1])
            for (const z of [-0.28, 0.98]) drum(t, x * 0.33, z, 0, 0.17, 0.185, 12, 0.03);
        },
        half,
      );
      m.part('milk', (t) => egg(t, 0, 1.1, 0.3, 0.46, 0.4, 0.82, 14, 8), { gloss: 0.1 });
      m.part(
        o.saddle,
        (t) => {
          const q = bend([-0.6, 1.2, 0.38], [0, 2.62, 0.38], [0.6, 1.2, 0.38], 10);
          for (const z of [-0.26, -0.09, 0.09, 0.26])
            pipe(
              t,
              q.map(([x, y]) => v(x, y, 0.38 + z)),
              0.095,
              6,
            );
        },
        { gloss: 0.1 },
      );
      m.part(
        'sunflower',
        (t) => {
          const q = bend([-0.61, 1.16, 0.38], [0, 2.7, 0.38], [0.61, 1.16, 0.38], 10);
          for (const z of [-0.4, 0.4])
            pipe(
              t,
              q.map(([x, y]) => v(x, y, 0.38 + z)),
              0.035,
              5,
            );
          for (const s of [-1, 1])
            for (let i = 0; i < 4; i++) ball(t, s * 0.63, 1.07, 0.1 + i * 0.19, 0.045, 1.2, 7, 4);
        },
        half,
      );
      // His tail, which has been told about nodding and has views.
      m.toy(
        {
          name: 'tail',
          kind: 'once',
          secs: 1.8,
          sound: 'swish',
          says: ['Swish. That’s a no. It’s the only no he does.'],
        },
        () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 1.6, 1.3], by: 0.5, every: 0.9 }, () => {
            m.part(
              c,
              (t) => pipe(t, [v(0, 1.62, 1.26), v(0, 1.5, 1.44), v(0, 1.02, 1.5)], [0.06, 0.045, 0.035], 7),
              { gloss: 0.15 },
            );
            m.part('ink', (t) => egg(t, 0, 0.86, 1.5, 0.1, 0.2, 0.09, 9, 6), { gloss: 0.1 });
          }),
      );
      // The head on its long neck: down, up, down, up.
      const neck = v(0, 1.62, -0.42);
      m.move({ k: 'swing', axis: [1, 0, 0], at: [neck[0], neck[1], neck[2]], by: 0.24, every: 3.2 }, () => {
        m.part(
          c,
          (t) => {
            pipe(t, [v(0, 1.42, -0.2), v(0, 1.86, -0.62), v(0, 2.12, -0.98)], [0.36, 0.27, 0.24], 12);
            egg(t, 0, 2.14, -1.16, 0.27, 0.28, 0.42, 14, 9);
            for (const s of [-1, 1]) m1(t, s);
          },
          { gloss: 0.15 },
        );
        m.part(
          'milk',
          (t) => {
            egg(t, 0, 2.0, -1.5, 0.235, 0.2, 0.24, 14, 8);
            for (const s of [-1, 1]) egg(t, s * 0.13, 2.24, -1.4, 0.1, 0.12, 0.08, 9, 6);
          },
          { gloss: 0.1 },
        );
        eyes(m, 2.25, -1.47, 0.125, 0.05);
        m.part(
          'ink',
          (t) => {
            for (const s of [-1, 1]) ball(t, s * 0.085, 2.05, -1.72, 0.028, 1, 7, 4);
            pipe(t, bend([-0.12, 1.92, -1.69], [0, 1.84, -1.76], [0.12, 1.92, -1.69], 6), 0.014, 4);
          },
          half,
        );
        m.part(
          'ink',
          (t) => {
            for (let i = 0; i < 6; i++) egg(t, 0, 2.3 - i * 0.13, -0.92 + i * 0.13, 0.07, 0.15, 0.1, 7, 5);
            egg(t, 0, 2.4, -1.3, 0.09, 0.07, 0.15, 8, 5);
          },
          { gloss: 0.1 },
        );
        // The hat: straw, with holes for the ears, and a flower he has been meaning to eat.
        m.part(
          'honey',
          (t) => {
            lathe(
              t,
              [p(0.46, 2.42), p(0.47, 2.44), p(0.24, 2.475), p(0.2, 2.68), p(0.12, 2.74), p(0, 2.75)],
              18,
              0,
              -1.06,
            );
            lathe(t, [p(0, 2.41), p(0.46, 2.42)], 18, 0, -1.06);
          },
          { gloss: 0.1 },
        );
        m.part(
          o.saddle,
          (t) => lathe(t, [p(0.25, 2.475), p(0.245, 2.55), p(0.22, 2.56)], 18, 0, -1.06),
          half,
        );
        m.part(
          'snow',
          (t) => around(6, 0.055, (x, y) => ball(t, 0.2 + x, 2.55 + y, -1.27, 0.032, 1, 6, 4)),
          flat,
        );
        m.part('sunflower', (t) => ball(t, 0.2, 2.55, -1.3, 0.036, 1, 7, 4), flat);
      });
      m.toy(
        {
          name: 'donkey',
          kind: 'once',
          secs: 3.2,
          sound: 'honk',
          says: [
            'Hee.',
            'Haw.',
            'He says yes. Whatever it was.',
            'Ask him if he wants a holiday. …Yes. Ask him if he wants to stay. …Yes.',
          ],
        },
        () => {
          for (let i = 0; i < 4; i++)
            m.move({ k: 'flicker', at: [(i - 1.5) * 0.3, 2.4, -1.75], by: 0, rate: 0.6, rise: 0.5 }, () =>
              m.part(
                ['neonpink', 'neonyellow'][i % 2]!,
                (t) =>
                  board(
                    t,
                    [
                      p(0, -0.09),
                      p(0.1, 0.02),
                      p(0.1, 0.07),
                      p(0.055, 0.1),
                      p(0, 0.06),
                      p(-0.055, 0.1),
                      p(-0.1, 0.07),
                      p(-0.1, 0.02),
                    ].map(([a, b]) => p(a + (i - 1.5) * 0.3, b + 2.35 + (i % 2) * 0.12)),
                    -1.8,
                    0.03,
                  ),
                lit,
              ),
            );
          // (So that a finger on his nose finds him.)
          m.part(
            'blush',
            (t) => {
              for (const s of [-1, 1]) egg(t, s * 0.17, 1.2, -0.52, 0.05, 0.05, 0.03, 6, 4);
            },
            flat,
          );
        },
      );
    });
    m.solid(-0.6 * o.s, 0.6 * o.s, -0.75 * o.s, 1.4 * o.s, 1.9 * o.s);
    m.solid(-0.34 * o.s, 0.34 * o.s, -2.0 * o.s, -0.7 * o.s, 1.0);
    m.place([1.05 * o.s, 0, -0.9 * o.s], 'work', 'work', 90);
  },
});
/** An ear. */
function m1(t: number[], s: number): void {
  pipe(t, [v(s * 0.16, 2.34, -1.0), v(s * 0.27, 2.62, -0.96), v(s * 0.36, 2.9, -0.98)], [0.07, 0.1, 0.03], 8);
}

/** The bucket it all goes in. Drip. */
export const bucket = piece({
  id: 'in_oilwell_bucket',
  name: 'Bucket, and drip',
  shelf: 'work',
  zero: 'middle',
  solid: 'none',
  params: { r: size('Size', 0.42, 0.2, 0.7, 0.02) },
  build(o, m) {
    const r = o.r;
    m.part(
      'chrome',
      (t) => {
        lathe(
          t,
          [
            p(0, 0.02),
            p(r * 0.74, 0.02),
            p(r, r * 1.5),
            p(r * 1.05, r * 1.52),
            p(r * 0.95, r * 1.5),
            p(r * 0.86, r * 1.1),
          ],
          20,
        );
        pipe(t, bend([-r, r * 1.46, 0], [0, r * 0.7, -r * 2.1], [r, r * 1.46, 0], 9), 0.02, 5);
      },
      shiny,
    );
    m.part('ink', (t) => disc(t, 0, r * 1.2, 0, r * 0.9, 20), { gloss: 1 });
    m.toy(
      {
        name: 'bucket',
        kind: 'once',
        secs: 1.6,
        sound: 'splash',
        says: ['Thirty years, that bucket. We’re nearly half way.', 'Smells of money. And donkey.'],
      },
      () => {
        for (let i = 0; i < 5; i++)
          m.move(
            {
              k: 'flicker',
              at: [cos(i * 1.257) * r * 0.5, r * 1.3, sin(i * 1.257) * r * 0.5],
              by: 0,
              rate: 1.2,
              rise: 0.4,
            },
            () =>
              m.part(
                'ink',
                (t) => ball(t, cos(i * 1.257) * r * 0.5, r * 1.3, sin(i * 1.257) * r * 0.5, 0.045, 1.2, 7, 5),
                shiny,
              ),
          );
      },
    );
    m.move({ k: 'ride', way: [0, -0.5, 0], every: 3.2, phase: 0 }, () =>
      m.part('ink', (t) => egg(t, 0, r * 1.2 + 0.5, 0, 0.035, 0.055, 0.035, 7, 5), shiny),
    );
  },
});

/** Hay bales, made up as a sofa. The donkey has started on one arm. */
export const bales = piece({
  id: 'in_oilwell_bales',
  name: 'Hay sofa',
  shelf: 'seats',
  zero: 'back',
  params: { w: size('Width', 2.2, 1.6, 3.4, 0.1), rug: skin('tomato') },
  build(o, m) {
    const w = o.w;
    m.part(
      'honey',
      (t) => {
        bx(t, 0, 0, -0.42, w, 0.44, 0.82, 0.06);
        bx(t, 0, 0.42, -0.16, w - 0.06, 0.48, 0.34, 0.06);
        for (const s of [-1, 1]) bx(t, s * (w / 2 - 0.13), 0.42, -0.52, 0.28, 0.26, 0.5, 0.05);
      },
      { gloss: 0.05 },
    );
    m.part(
      'honey-',
      (t) => {
        for (const s of [-0.32, 0.32]) {
          bx(t, s * w, -0.002, -0.42, 0.035, 0.45, 0.835, 0.01);
          bx(t, s * w, 0.42, -0.16, 0.035, 0.49, 0.355, 0.01);
        }
      },
      { gloss: 0.1 },
    );
    m.part(
      'sunflower',
      (t) => {
        for (let i = 0; i < 26; i++) {
          const [x, z] = [(speck(i, 1) - 0.5) * w * 1.1, -0.08 - speck(i, 2) * 0.85];
          const a = speck(i, 3) * 6;
          const y = speck(i, 4) > 0.5 && Math.abs(z + 0.42) < 0.3 ? 0.45 : 0.01;
          rod(t, v(x, y, z), v(x + cos(a) * 0.12, y + 0.05, z + sin(a) * 0.1), 0.008, 3);
        }
      },
      flat,
    );
    m.part(
      o.rug,
      (t) => {
        bx(t, -w * 0.12, 0.43, -0.5, w * 0.34, 0.035, 0.7, 0.012);
        bx(t, -w * 0.12, 0.44, -0.315, w * 0.34, 0.5, 0.03, 0.01);
      },
      { gloss: 0 },
    );
    m.part(
      'snow',
      (t) => {
        for (const q of [-0.24, 0, 0.24])
          bx(t, -w * 0.12 + q * w * 0.5, 0.434, -0.5, 0.03, 0.036, 0.702, 0.008);
      },
      flat,
    );
    m.place([-w * 0.12, 0.47, -0.55], 'rest', 'sit');
    m.place([w * 0.24, 0.45, -0.55], 'work', 'sit');
    m.solid(-w / 2, w / 2, -0.83, 0, 0.7);
  },
});

/** A stove with one egg in one pan. It slides. It has never once stuck. */
export const eggpan = piece({
  id: 'in_oilwell_egg',
  name: 'One egg, not stuck',
  shelf: 'kitchen',
  zero: 'back',
  params: { skin: skin('verdigris') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        bx(t, 0, 0.14, -0.4, 1, 0.66, 0.68, 0.06);
        bx(t, 0, 0.78, -0.4, 1.12, 0.07, 0.8, 0.03);
      },
      shiny,
    );
    m.part(
      'gunmetal',
      (t) => {
        for (const x of [-0.4, 0.4])
          for (const z of [-0.14, -0.66]) rod(t, v(x, 0, z), v(x, 0.16, z), 0.045, 6);
        pipe(t, [v(0.28, 0.85, -0.2), v(0.28, 3.1, -0.2)], 0.1, 10);
        bx(t, 0, 0.26, -0.745, 0.56, 0.38, 0.02, 0.02);
      },
      half,
    );
    m.part('soot', (t) => bx(t, 0, 0.3, -0.757, 0.44, 0.28, 0.02, 0.01), flat);
    m.at({ at: [0, 0.3, -0.75], scale: 0.52 }, () => fire(m, 0, 0, 0, true));
    m.part('chrome', (t) => rod(t, v(-0.3, 0.72, -0.78), v(0.3, 0.72, -0.78), 0.016, 5), shiny);
    m.toy(
      {
        name: 'egg',
        kind: 'once',
        secs: 2.4,
        sound: 'sizzle',
        says: [
          'Look at that. Slides like a curling stone.',
          'We’ve got a lot of oil. We’ve got the one egg.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [-0.12, 1.0, 0], by: 0.13, every: 1.2 }, () => {
          m.part(
            'coal',
            (t) => {
              lathe(
                t,
                [p(0, 0.86), p(0.25, 0.86), p(0.31, 0.95), p(0.29, 0.95), p(0.24, 0.885), p(0, 0.885)],
                20,
                -0.12,
                -0.44,
              );
              rod(t, v(-0.4, 0.93, -0.5), v(-0.82, 0.99, -0.62), 0.03, 6);
            },
            half,
          );
          m.move(
            { k: 'swing', axis: [0, 0, 1], at: [-0.12, 1.9, 0], by: 0.13, every: 1.2, phase: 0.2 },
            () => {
              m.part(
                'snow',
                (t) => {
                  egg(t, -0.12, 0.898, -0.44, 0.13, 0.018, 0.115, 12, 4);
                  egg(t, -0.05, 0.896, -0.4, 0.075, 0.015, 0.07, 9, 4);
                },
                half,
              );
              m.part('marigold', (t) => egg(t, -0.13, 0.912, -0.44, 0.052, 0.036, 0.052, 9, 5), shiny);
            },
          );
        }),
    );
    m.solid(-0.56, 0.56, -0.8, 0, 0.85);
    m.place([-0.1, 0, -1.2], 'cook', 'work', 180);
  },
});

/** Barrels in every colour. Each one says what it is for: lamps, bikes, chips. */
export const barrels = piece({
  id: 'in_oilwell_barrels',
  name: 'Barrels, all colours',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { r: size('Size', 0.34, 0.22, 0.5, 0.02) },
  build(o, m) {
    const r = o.r;
    const h = r * 2.5;
    const at: [number, number, number, string][] = [
      [r * 1.06, 0, 0, 'tomato'],
      [-r * 1.06, 0, 0, 'sunflower'],
      [0, 0, r * 1.84, 'pool'],
      [0, h, r * 0.6, 'leaf'],
    ];
    for (const [i, [x, y, z, c]] of at.entries()) {
      const body = (): void => {
        m.part(
          c,
          (t) =>
            lathe(
              t,
              [
                p(0, y),
                p(r * 0.94, y),
                p(r, y + 0.04),
                p(r, y + h - 0.05),
                p(r * 0.94, y + h - 0.01),
                p(r * 0.88, y + h - 0.01),
                p(r * 0.86, y + h - 0.04),
                p(0, y + h - 0.04),
              ],
              18,
              x,
              z,
            ),
          { gloss: 0.7, crease: 35 },
        );
        m.part(
          `${c}-`,
          (t) => {
            for (const q of [0.34, 0.66])
              lathe(
                t,
                [p(r * 1.0, y + h * q - 0.03), p(r * 1.05, y + h * q), p(r * 1.0, y + h * q + 0.03)],
                18,
                x,
                z,
              );
          },
          half,
        );
        m.part('snow', (t) => plate(t, x, y + h * 0.5, z - r * 1.0, r * 0.36, 0.03, 14), half);
        m.part(
          'ink',
          (t) => {
            const [cx, cy, cz] = [x, y + h * 0.5, z - r * 1.0 - 0.045];
            if (i === 0) egg(t, cx, cy - r * 0.05, cz, r * 0.13, r * 0.18, 0.012, 8, 4);
            else if (i === 1)
              for (const s of [-1, 1])
                pipe(
                  t,
                  Array.from({ length: 9 }, (_, k) =>
                    v(
                      cx + s * r * 0.16 + cos((k / 8) * TAU) * r * 0.1,
                      cy - r * 0.06 + sin((k / 8) * TAU) * r * 0.1,
                      cz,
                    ),
                  ),
                  0.008,
                  3,
                );
            else
              for (let k = -1; k <= 1; k++)
                bx(t, cx + k * r * 0.13, cy - r * 0.2, cz, r * 0.07, r * 0.4, 0.012, 0.003);
          },
          flat,
        );
      };
      if (i < 3) body();
      else
        m.toy(
          {
            name: 'barrel',
            kind: 'once',
            secs: 1.6,
            sound: 'drum',
            says: ['Lamps, bikes and chips. That’s oil for you.', 'Empty. That’s why it’s on top.'],
          },
          () => m.move({ k: 'bob', way: [0, 0.1, 0], every: 0.4 }, body),
        );
    }
    m.solidRound(0, r * 0.6, r * 2, h);
  },
});

/** A nosebag on a hook, with a carrot looking out. */
export const nosebag = piece({
  id: 'in_oilwell_nosebag',
  name: 'Nosebag and rosettes',
  shelf: 'walls',
  zero: 'wall',
  params: { skin: skin('crust') },
  build(o, m) {
    m.part('walnut', (t) => bx(t, 0, 0.12, -0.02, 2.1, 0.12, 0.04, 0.015), half);
    m.part(
      'gunmetal',
      (t) => {
        for (const x of [-0.75, 0, 0.75])
          pipe(t, [v(x, 0.18, -0.03), v(x, 0.12, -0.13), v(x, 0.17, -0.17)], 0.016, 5);
      },
      shiny,
    );
    m.toy(
      {
        name: 'nosebag',
        kind: 'once',
        secs: 1.4,
        sound: 'thump',
        says: ['Oats, carrot, oats, sock.', 'He’s allowed one between nods.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0.75, 0.15, -0.12], by: 0.12, every: 0.7 }, () => {
          m.part(
            'walnut',
            (t) => pipe(t, [v(0.52, -0.22, -0.14), v(0.75, 0.15, -0.13), v(0.98, -0.22, -0.14)], 0.014, 5),
            half,
          );
          m.part(
            o.skin,
            (t) =>
              lathe(
                t,
                [p(0, -0.72), p(0.19, -0.7), p(0.25, -0.5), p(0.24, -0.2), p(0.21, -0.22), p(0.2, -0.3)],
                14,
                0.75,
                -0.26,
              ),
            { gloss: 0 },
          );
          m.part(
            'marigold',
            (t) => {
              lathe(t, [p(0, -0.36), p(0.055, -0.1), p(0.035, -0.05), p(0, -0.04)], 9, 0.68, -0.28);
              lathe(t, [p(0, -0.36), p(0.045, -0.15), p(0.03, -0.1), p(0, -0.1)], 9, 0.83, -0.24);
            },
            half,
          );
          m.part(
            'leaf',
            (t) => {
              for (const [x, y, z] of [
                [0.68, -0.04, -0.28],
                [0.83, -0.1, -0.24],
              ] as const)
                for (let i = -1; i <= 1; i++) rod(t, v(x, y, z), v(x + i * 0.05, y + 0.13, z), 0.013, 4);
            },
            flat,
          );
        }),
    );
    // First prize for agreeing. Eleven years running.
    for (const [x, c, y] of [
      [0, 'tomato', -0.02],
      [-0.3, 'pool', 0.02],
      [-0.62, 'sunflower', -0.04],
    ] as const) {
      m.part(
        c,
        (t) => {
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * TAU;
            egg(t, x + cos(a) * 0.1, y - 0.18 + sin(a) * 0.1, -0.05, 0.042, 0.042, 0.02, 6, 4);
          }
          for (const s of [-1, 1])
            board(
              t,
              [
                p(x + s * 0.01, y - 0.26),
                p(x + s * 0.09, y - 0.26),
                p(x + s * 0.12, y - 0.55),
                p(x + s * 0.065, y - 0.5),
                p(x + s * 0.02, y - 0.55),
              ],
              -0.03,
              0.012,
            );
        },
        { gloss: 0.1 },
      );
      m.part('snow', (t) => plate(t, x, y - 0.18, -0.06, 0.075, 0.02, 12), half);
      m.part('ink', (t) => bx(t, x, y - 0.215, -0.085, 0.02, 0.07, 0.006, 0.002), flat);
    }
  },
});

/** The second well. They were hoping for oil. They are not cross about it. */
export const custard = piece({
  id: 'in_oilwell_custard',
  name: 'Little well, just in case',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    h: size('How tall', 1.7, 1.2, 2.2, 0.05),
    skin: skin('tomato'),
    up: size('How far it goes up', 3, 2, 4, 0.1),
  },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        for (const [a, b] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ] as const) {
          rod(t, v(a * 0.52, 0, b * 0.52), v(a * 0.17, o.h, b * 0.17), 0.035, 6);
          for (const k of [0.33, 0.66]) {
            const [r, y] = [0.52 - 0.35 * k, o.h * k];
            rod(t, v(a * r, y, b * r), a * b > 0 ? v(-a * r, y, b * r) : v(a * r, y, -b * r), 0.022, 5);
          }
        }
        board(
          t,
          [
            [-0.22, o.h],
            [0.22, o.h],
            [0.22, o.h + 0.05],
            [-0.22, o.h + 0.05],
          ],
          -0.22,
          0.44,
          0.01,
        );
      },
      half,
    );
    m.part(
      'steel',
      (t) => {
        drum(t, 0, 0, 0, 0.16, 0.24, 16, 0.02);
        drum(t, 0, 0, 0.16, 0.24, 0.17, 14, 0.02);
      },
      shiny,
    );
    m.solid(-0.5, 0.5, -0.5, 0.5, 1.6);
    const START = 1.3;
    const DONE = 7.4;
    const duck = (c: string) => {
      m.part(
        c,
        (t) => {
          egg(t, 0, 0.12, 0.02, 0.15, 0.12, 0.2, 11, 6);
          ball(t, 0, 0.3, -0.1, 0.1, 1, 10, 6);
        },
        half,
      );
      m.part('marigold', (t) => egg(t, 0, 0.285, -0.21, 0.05, 0.022, 0.06, 8, 4), half);
      m.part('ink', (t) => {
        for (const s of [-1, 1]) ball(t, s * 0.05, 0.33, -0.175, 0.014, 1.2, 5, 3);
      });
    };
    m.toy(
      {
        name: 'little well',
        kind: 'once',
        secs: 10.5,
        sound: 'glug',
        then: [
          ['glug', 0.5, 3],
          ['drum', 0.9, 3],
          ['pop', START],
          ['splash', START + 0.15],
          ['bubbles', START + 0.8],
          ['quack', START + 1.6],
          ['cheer', START + 2.2],
          ['splash', START + 3.4, 3],
          ['glug', DONE],
          ['parp', DONE + 0.8, 4],
        ],
        says: [
          'We’ve struck… custard! CUSTARD! Fetch a spoon! Fetch a BIGGER spoon!',
          'It’s not oil. Nobody tell them. Has anyone got a crumble?',
          'That’s the third time this week. We’ve had it on everything.',
          'Lumps and all. That lump’s a duck.',
        ],
      },
      () => {
        // The lid. Off it goes; it lands where it started, for once.
        const top = () => m.part('brass', (t) => drum(t, 0, 0, 0.24, 0.3, 0.19, 14, 0.015), shiny);
        m.vanish([0, 0.24, 0], top, { after: START, lasts: DONE + 0.9 - START, flat: true });
        m.passes([0, 0, 0], top, { after: DONE, lasts: 0.92, up: 2.6 });
        const custardy = { gloss: 0.9, glow: 0.18 };
        m.cue({ after: START, lasts: DONE - START }, () => {
          m.move({ k: 'show', at: [0, 0.2, 0] }, () => {
            m.part(
              'sunflower',
              (t) =>
                pipe(
                  t,
                  [v(0, 0.2, 0), v(0, 0.6, 0), v(0, o.up * 0.75, 0), v(0, o.up, 0)],
                  [0.15, 0.12, 0.13, 0.2],
                  12,
                ),
              custardy,
            );
            m.move({ k: 'bob', way: [0, 0.16, 0], every: 0.5 }, () => {
              m.part(
                'sunflower',
                (t) => {
                  egg(t, 0, o.up, 0, 0.42, 0.17, 0.42, 14, 6);
                  for (let i = 0; i < 6; i++)
                    ball(t, cos(i * 1.047) * 0.38, o.up - 0.1, sin(i * 1.047) * 0.38, 0.14, 1.1, 8, 5);
                },
                custardy,
              );
              m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.25 }, () =>
                m.at({ at: [0, o.up + 0.13, 0], scale: 1.15 }, () => duck('snow')),
              );
            });
          });
        });
        m.far(() => {
          // Lumps of it, everywhere; and where they land they stay, for a while.
          for (let i = 0; i < 14; i++) {
            const a = i * 2.4;
            const r = 0.7 + 0.14 * (i % 5);
            const [x, z] = [cos(a) * r, sin(a) * r];
            const at = START + 0.25 + i * 0.36;
            m.passes(
              [x, 0.05 - o.up, z],
              () => m.part('sunflower', (t) => ball(t, 0, o.up, 0, 0.1 + 0.02 * (i % 3), 1, 7, 5), custardy),
              { after: at, lasts: 0.7, up: 0.5 },
            );
            m.appear(
              [x, 0.05, z],
              () =>
                m.part(
                  'sunflower',
                  (t) => {
                    disc(t, x, 0.05 + (i % 4) * 0.004, z, 0.2 + 0.05 * (i % 3), 14);
                    ball(t, x, 0.045, z, 0.1, 0.5, 8, 4);
                  },
                  custardy,
                ),
              { after: at + 0.68, lasts: 10.4 - at - 0.68 },
            );
          }
        });
      },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'oilwell',
  name: 'Nodding donkey',
  w: 9.2,
  d: 6.8,
  h: 3.7,
  floor: 'boards',
  paper: 'planks',
  paint: {
    floor: 'birch',
    floor2: 'honey',
    wall: 'redbrick',
    wall2: 'brick',
    trim: 'snow',
    one: 'periwinkle',
    two: 'tomato',
    three: 'sunflower',
    wood: 'walnut',
    metal: 'gunmetal',
  },
  says: [
    'He’s very agreeable. That’s the whole job.',
    'Up, down. Up, down. You get used to it. Up. Down.',
    'Don’t lend him your hat.',
    'We tried him on Sundays off. He nodded all through it.',
    'Oilskin’s on the peg if he sneezes.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0.6, w: 2, h: 2.4, c: 'pine' },
    { kind: 'window', wall: 'left', along: 0.9, w: 1.4, h: 1.2, up: 1.3, bars: 'cross' },
    { kind: 'window', wall: 'left', along: -1.4, w: 1.4, h: 1.2, up: 1.3, bars: 'cross' },
    { kind: 'window', wall: 'back', along: 0.2, w: 1.5, h: 1.2, up: 1.6, bars: 'cross' },
  ],
  pieces: [
    { p: 'in_oilwell_donkey', at: [0.95, 0, 1.1], deg: 28, o: { s: 1.14 } },
    { p: 'in_oilwell_bucket', at: [-0.1, 0, -1.0], o: { r: 0.45 } },
    { p: 'in_oilwell_egg', wall: ['back', 3.35] },
    { p: 'in_oilwell_bales', wall: ['right', 0.2], o: { w: 2.4, rug: 'periwinkle' } },
    { p: 'in_oilwell_nosebag', wall: ['back', -3.05, 1.9] },
    { p: 'in_oilwell_barrels', at: [3.6, 0, 2.2], deg: 20, o: { r: 0.36 } },
    { p: 'in_oilwell_custard', at: [-2.45, 0, -1.95], deg: 10 },
    { p: 'in_pegs', wall: ['right', 2.4, 1.6], o: { n: 2, of: 'coats', boots: true } },
    { p: 'in_rug', at: [-2.3, 0, -0.3], o: { w: 1.7, d: 2, kind: 'stripes', a: 'periwinkle', b: 'snow' } },
    { p: 'in_pallet', at: [3.75, 0, -1.15], deg: 80, o: { n: 5, of: 'none', shape: 'sacks' } },
    { p: 'in_giant', at: [2.6, 0, -1.6], deg: 30, o: { of: 'hens', s: 1.6, i: 0 } },
    { p: 'in_giant', at: [3.1, 0, -2.5], deg: -20, o: { of: 'hens', s: 1.5, i: 1 } },
    { p: 'in_pendant', at: [-2.1, 0, -0.6], o: { skin: 'three', drop: 0.7 } },
    { p: 'in_pendant', at: [3.2, 0, 0.1], o: { skin: 'three', drop: 0.7 } },
  ],
};
export default room;
