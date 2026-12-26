import type { RoomRecipe } from '../../../../inside/recipe';
import { piece, size, skin } from '../../../../inside/furniture';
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
  round,
  sin,
  soft,
  v,
  type P2,
} from '../../../../inside/shapes';
import { shiny, satin, matt, flat, lit, rod, rope, lamp, eyes, bedding, block, castors } from './_terraces';

/** The box's own steel, folded in and out: a stretch of it, for between the windows. */
export const ribs = piece({
  id: 'in_r102_ribs',
  name: 'Corrugated wall',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 2, 0.4, 10, 0.02), h: size('Height', 2.9, 0.3, 4, 0.05), skin: skin('wall') },
  build(o, m) {
    const n = Math.max(1, Math.round(o.w / 0.4));
    const e = o.w / n;
    for (const [c, a, b] of [
      [`${o.skin}-`, 0, 0.12],
      [`${o.skin}+`, 0.12, 0.38],
      [`${o.skin}--`, 0.38, 0.5],
    ] as const)
      m.part(
        c,
        (t) => {
          for (let i = 0; i < n; i++) {
            const x = -o.w / 2 + i * e + e * 0.25;
            const [x0, x1] = [x + a * e, x + b * e];
            const [z0, z1] = a === 0 ? [-0.002, -0.07] : b === 0.5 ? [-0.07, -0.002] : [-0.07, -0.07];
            facing(t, [v(x0, 0, z0), v(x1, 0, z1), v(x1, o.h, z1), v(x0, o.h, z0)], [0, 0, -1]);
          }
        },
        { crease: 0, casts: false, gloss: 0.3 },
      );
  },
});

/** The end of the box, which is two great doors. They have not been opened since the sofa came in. */
export const doors = piece({
  id: 'in_r102_doors',
  name: 'Container doors',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 3.2, 1.6, 6, 0.1), skin: skin('tomato') },
  build(o, m) {
    const [w, h] = [o.w / 2, 2.6];
    m.part(
      o.skin,
      (t) => {
        for (const s of [-1, 1]) {
          const [a, b] = s < 0 ? [-w, -0.02] : [0.02, w];
          soft(t, a, b, 0.08, h, -0.07, 0, 0.015);
          for (const [y0, y1] of [
            [0.2, 0.92],
            [1.02, 1.74],
            [1.84, 2.5],
          ] as const)
            soft(t, a + 0.1, b - 0.1, y0, y1, -0.11, -0.05, 0.03);
        }
      },
      satin,
    );
    m.toy(
      {
        name: 'container doors',
        kind: 'once',
        secs: 1.8,
        sound: 'clunk',
        says: [
          'Clunk. Still shut.',
          'It says Rotterdam. We don’t know anybody in Rotterdam.',
          'Do not open at sea.',
        ],
      },
      () => {
        for (const x of [-w * 0.72, -w * 0.26, w * 0.26, w * 0.72]) {
          m.part(
            'steel',
            (t) => {
              rod(t, v(x, 0.12, -0.16), v(x, h - 0.06, -0.16), 0.026, 7);
              for (const y of [0.3, 1.36, 2.3])
                soft(t, x - 0.06, x + 0.06, y - 0.05, y + 0.05, -0.17, -0.06, 0.012);
            },
            shiny,
          );
          m.move({ k: 'swing', axis: [0, 0, 1], at: [x, 1.0, 0], by: 0.4, every: 0.6 }, () =>
            m.part('sunflower', (t) => soft(t, x - 0.03, x + 0.34, 0.96, 1.04, -0.23, -0.18, 0.015), shiny),
          );
        }
      },
    );
  },
});

/** The bed. It arrived like this, and it seemed a shame to go any further. */
export const crateBed = piece({
  id: 'in_r102_bed',
  name: 'Crate bed',
  shelf: 'beds',
  zero: 'back',
  params: { quilt: skin('sunflower', 'Quilt') },
  build(o, m) {
    const [w, l] = [1.6, 2.05];
    castors(m, w, l, -l / 2, 0.07);
    m.part(
      'larch',
      (t) => {
        soft(t, -w / 2, w / 2, 0.14, 0.24, -l, 0, 0.015);
        for (const s of [-1, 1])
          for (const y of [0.25, 0.44])
            soft(t, s * (w / 2 - 0.03) - 0.03, s * (w / 2 - 0.03) + 0.03, y, y + 0.165, -l, 0, 0.012);
        for (const y of [0.25, 0.44, 0.63, 0.82]) soft(t, -w / 2, w / 2, y, y + 0.165, -0.06, 0, 0.012);
        for (const y of [0.25, 0.44]) soft(t, -w / 2, w / 2, y, y + 0.165, -l, -l + 0.06, 0.012);
      },
      satin,
    );
    m.part('oak', (t) => {
      for (const sx of [-1, 1])
        for (const z of [-l + 0.05, -l / 2, -0.06])
          soft(
            t,
            sx * (w / 2 + 0.01) - 0.035,
            sx * (w / 2 + 0.01) + 0.035,
            0.18,
            z > -0.1 ? 1.02 : 0.66,
            z - 0.05,
            z + 0.05,
            0.012,
          );
    });
    // This way up, it says, pointing at the floor. And a glass, which is upside down as well.
    for (const s of [-1, 1])
      m.at({ at: [s * (w / 2 + 0.002), 0.43, -l * 0.3], deg: s < 0 ? 90 : -90 }, () =>
        m.part(
          'ink',
          (t) => {
            for (const x of [-0.12, 0.12])
              board(
                t,
                [
                  p(x - 0.035, 0.15),
                  p(x + 0.035, 0.15),
                  p(x + 0.035, -0.02),
                  p(x + 0.09, -0.02),
                  p(x, -0.15),
                  p(x - 0.09, -0.02),
                  p(x - 0.035, -0.02),
                ],
                -0.006,
                0.005,
              );
            board(
              t,
              [
                p(-s * 0.85, 0.13),
                p(-s * 0.65, 0.13),
                p(-s * 0.65, 0.1),
                p(-s * 0.73, 0.08),
                p(-s * 0.73, 0.0),
                p(-s * 0.62, -0.13),
                p(-s * 0.88, -0.13),
                p(-s * 0.77, 0.0),
                p(-s * 0.77, 0.08),
                p(-s * 0.85, 0.1),
              ],
              -0.006,
              0.005,
            );
          },
          flat,
        ),
      );
    m.at({ at: [0, 0, -0.08] }, () =>
      bedding(m, w - 0.16, l - 0.18, 0.28, o.quilt, { kind: 'stripes', c2: 'snow' }),
    );
  },
});

/** A tall crate with air holes. It was meant to go to the zoo; nobody has had the heart to say so. */
export const zooCrate = piece({
  id: 'in_r102_crate',
  name: 'Crate with air holes',
  shelf: 'show',
  zero: 'middle',
  params: {},
  build(_o, m) {
    const [w, h] = [0.52, 1.25];
    castors(m, w * 2, w * 2, 0, 0.06);
    m.part(
      'larch',
      (t) => {
        for (let i = 0; i < 6; i++) soft(t, -w, w, 0.12 + i * 0.19, 0.3 + i * 0.19, -w, w, 0.014);
      },
      satin,
    );
    m.part('oak', (t) => {
      for (const s of [-1, 1]) {
        soft(t, s * (w - 0.04) - 0.06, s * (w - 0.04) + 0.06, 0.12, h, -w - 0.03, w + 0.01, 0.014);
      }
      soft(t, -w, w, 0.12, 0.24, -w - 0.028, -w + 0.02, 0.012);
      soft(t, -w, w, h - 0.12, h, -w - 0.028, -w + 0.02, 0.012);
    });
    m.part(
      'ink',
      (t) => {
        for (const x of [-0.24, 0, 0.24])
          for (const y of [0.88, 1.02]) board(t, round(9, 0.036, x, y), -w - 0.004, 0.004);
        board(
          t,
          [
            p(-0.08, 0.36),
            p(0.08, 0.36),
            p(0.08, 0.55),
            p(0.17, 0.55),
            p(0, 0.74),
            p(-0.17, 0.55),
            p(-0.08, 0.55),
          ],
          -w - 0.004,
          0.004,
        );
      },
      flat,
    );
    m.toy(
      {
        name: 'crate with air holes',
        kind: 'once',
        secs: 3.4,
        sound: 'thump',
        says: [
          'It’s for the zoo. We keep meaning to ring.',
          'It eats a lot of salad for a crate.',
          'She likes the window seat.',
          'Duck! No — giraffe.',
        ],
      },
      () =>
        m.move({ k: 'open', way: [0, 1.12, 0], time: 0.4 }, () => {
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.1, 0], by: 0.05, every: 1.9 }, () => {
            m.part(
              'sunflower',
              (t) => {
                pipe(t, [v(0, 0.14, 0.12), v(0, 0.62, 0.08), v(0, 0.98, 0.0)], [0.17, 0.14, 0.12], 9);
                ball(t, 0, 1.02, -0.04, 0.17, 0.9, 10, 6);
                pipe(t, [v(0, 1.0, -0.12), v(0, 0.95, -0.36)], [0.13, 0.1], 9);
                for (const s of [-1, 1])
                  pipe(t, [v(s * 0.13, 1.06, 0.02), v(s * 0.3, 1.1, 0.04)], [0.03, 0.05], 6);
              },
              matt,
            );
            m.part(
              'crust-',
              (t) => {
                for (const [a, y, r] of [
                  [0.4, 0.3, 0.07],
                  [2.6, 0.34, 0.06],
                  [1.6, 0.5, 0.07],
                  [4.4, 0.55, 0.06],
                  [5.4, 0.4, 0.06],
                  [3.6, 0.7, 0.06],
                  [5.0, 0.78, 0.055],
                  [2.4, 0.74, 0.05],
                ] as const)
                  ball(t, sin(a) * 0.115, y, 0.09 - y * 0.03 - cos(a) * 0.115, r, 1, 6, 4);
                for (const s of [-1, 1]) {
                  rod(t, v(s * 0.07, 1.14, 0), v(s * 0.08, 1.24, 0.01), 0.02, 5);
                  ball(t, s * 0.08, 1.26, 0.01, 0.035, 1, 6, 4);
                }
              },
              matt,
            );
            m.part('butter', (t) => ball(t, 0, 0.95, -0.35, 0.115, 0.85, 9, 5), matt);
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.045, 0.98, -0.45, 0.014, 1, 5, 3);
              },
              flat,
            );
            eyes(m, 0, 1.09, -0.15, 0.1, 0.04);
            // A sprig, still in her mouth.
            m.part('leaf', (t) => {
              for (const s of [-1, 0, 1])
                pipe(
                  t,
                  [v(s * 0.02, 0.9, -0.43), v(0.06 + s * 0.08, 0.84 + s * 0.05, -0.52)],
                  [0.012, 0.03],
                  4,
                );
            });
          });
          // The lid goes up with her, like a hat.
          m.at({ at: [0, 1.12, 0], tip: 7 }, () =>
            m.part('oak', (t) => soft(t, -w, w, 0.14, 0.2, -w, w, 0.014)),
          );
        }),
    );
  },
});

/** The crane that brought the box has never quite left: a rail, a trolley, a hook, and somebody's palm tree. */
export const crane = piece({
  id: 'in_r102_crane',
  name: 'Crane hook',
  shelf: 'show',
  zero: 'ceiling',
  solid: 'none',
  params: { w: size('Rail', 9.6, 2, 14, 0.1), at: size('Trolley', 0, -5, 5, 0.1) },
  build(o, m) {
    m.part(
      'sunflower',
      (t) => {
        box(t, -o.w / 2, o.w / 2, -0.05, 0, -0.1, 0.1);
        box(t, -o.w / 2, o.w / 2, -0.2, -0.05, -0.025, 0.025);
        box(t, -o.w / 2, o.w / 2, -0.25, -0.2, -0.1, 0.1);
      },
      { crease: 0, gloss: 0.6 },
    );
    m.part(
      'ink',
      (t) => {
        for (let x = -o.w / 2 + 0.3; x < o.w / 2 - 0.2; x += 1.2)
          facing(
            t,
            [
              v(x, -0.25, -0.101),
              v(x + 0.14, -0.25, -0.101),
              v(x + 0.26, -0.2, -0.101),
              v(x + 0.12, -0.2, -0.101),
            ],
            [0, 0, -1],
          );
      },
      flat,
    );
    m.part('gunmetal', (t) => soft(t, o.at - 0.28, o.at + 0.28, -0.42, -0.16, -0.16, 0.16, 0.03), satin);
    m.toy(
      {
        name: 'crane hook',
        kind: 'once',
        secs: 4,
        sound: 'alarm',
        says: [
          'Beep. Beep. Beep. Palm tree.',
          'Left a bit. Left a bit. Lunch.',
          'Mind your heads, plant coming down.',
        ],
      },
      () =>
        m.move({ k: 'open', way: [0, -0.78, 0], time: 1 }, () => {
          m.part(
            'coal',
            (t) => {
              for (const s of [-1, 1])
                rod(t, v(o.at + s * 0.05, 0.3, 0), v(o.at + s * 0.05, -0.62, 0), 0.011, 4);
            },
            flat,
          );
          m.at({ at: [o.at, -0.62, 0] }, () => {
            m.part('tomato', (t) => soft(t, -0.13, 0.13, -0.18, 0.03, -0.08, 0.08, 0.03), shiny);
            m.part(
              'steel',
              (t) =>
                pipe(
                  t,
                  [
                    v(0, -0.18, 0),
                    v(0, -0.27, 0),
                    v(0.09, -0.34, 0),
                    v(0.05, -0.45, 0),
                    v(-0.06, -0.44, 0),
                    v(-0.09, -0.37, 0),
                  ],
                  [0.026, 0.028, 0.032, 0.03, 0.024, 0.008],
                  7,
                ),
              shiny,
            );
            for (const [x, z] of [
              [-0.22, -0.2],
              [0.22, -0.2],
              [-0.22, 0.2],
              [0.22, 0.2],
            ] as const)
              rope(m, [v(0, -0.42, 0), v(x, -0.98, z)], 'linen', 0.011);
            m.part(
              'lagoon',
              (t) =>
                lathe(t, [p(0, -1.32), p(0.17, -1.32), p(0.25, -1.0), p(0.27, -0.95), p(0.22, -0.95)], 13),
              shiny,
            );
            m.part('choc', (t) => lathe(t, [p(0.22, -0.985), p(0, -0.97)], 10), flat);
            m.part('bark', (t) => rod(t, v(0, -1, 0), v(0.02, -0.8, 0), 0.04, 6));
            m.part(
              'leaf',
              (t) => {
                for (let i = 0; i < 8; i++) {
                  const a = i * 0.785 + 0.3;
                  const [c, s] = [cos(a), sin(a)];
                  pipe(
                    t,
                    bend([0, -0.82, 0], [c * 0.3, -0.52, s * 0.3], [c * 0.5, -0.85, s * 0.5], 4),
                    [0.03, 0.06, 0.05, 0.03, 0.006],
                    4,
                  );
                }
              },
              { gloss: 0.4 },
            );
          });
        }),
    );
  },
});

/** A wall that holds the knives, the forks and, once, the dog's collar. */
export const magnet = piece({
  id: 'in_r102_magnet',
  name: 'Magnet wall',
  shelf: 'kitchen',
  zero: 'wall',
  params: {},
  build(_o, m) {
    m.part('gunmetal', (t) => soft(t, -1.0, 1.0, -0.36, 0.36, -0.05, 0, 0.02), satin);
    const u: P2[] = [];
    for (let i = 0; i <= 8; i++)
      u.push(p(cos((i / 8) * Math.PI) * 0.26, 0.02 + sin((i / 8) * Math.PI) * 0.26));
    for (let i = 8; i >= 0; i--)
      u.push(p(cos((i / 8) * Math.PI) * 0.12, 0.02 + sin((i / 8) * Math.PI) * 0.12));
    m.toy(
      {
        name: 'magnet',
        kind: 'once',
        secs: 2.4,
        sound: 'zap',
        says: [
          'Clang. Dinner’s ready.',
          'It has the dog’s collar. The dog is on the other side.',
          'Nobody here owns a watch any more.',
        ],
      },
      () => {
        m.part(
          'poppy',
          (t) => {
            board(t, u, -0.15, 0.1, 0.02);
            for (const s of [-1, 1])
              soft(t, s * 0.19 - 0.07, s * 0.19 + 0.07, -0.12, 0.03, -0.15, -0.05, 0.015);
          },
          shiny,
        );
        m.part(
          'chrome',
          (t) => {
            for (const s of [-1, 1])
              soft(t, s * 0.19 - 0.072, s * 0.19 + 0.072, -0.22, -0.12, -0.152, -0.048, 0.015);
          },
          shiny,
        );
        const bits: [number, number, number][] = [
          [-0.82, 0.02, 0],
          [-0.62, -0.06, 1],
          [-0.44, 0.04, 2],
          [0.46, -0.04, 2],
          [0.64, 0.05, 0],
          [0.84, -0.02, 1],
        ];
        for (const [x, y, k] of bits)
          m.move({ k: 'open', way: [-x * 0.55, -0.16 - y, -0.06], time: 0.15 }, () =>
            m.move({ k: 'swing', axis: [0, 0, 1], at: [x, y, 0], by: 0.2, every: 0.18 }, () => {
              m.part(
                'chrome',
                (t) => {
                  rod(t, v(x, y - 0.27, -0.075), v(x, y + 0.04, -0.075), 0.018, 5);
                  if (k === 0) board(t, round(9, 0.06, x, y + 0.12, 1.4), -0.09, 0.025, 0.008);
                  else if (k === 1) soft(t, x - 0.035, x + 0.035, y + 0.02, y + 0.26, -0.085, -0.07, 0.006);
                  else
                    for (const q of [-0.04, 0, 0.04])
                      rod(t, v(x + q, y + 0.03, -0.075), v(x + q, y + 0.24, -0.075), 0.012, 4);
                  if (k === 2) soft(t, x - 0.055, x + 0.055, y + 0.02, y + 0.07, -0.085, -0.065, 0.006);
                },
                shiny,
              );
            }),
          );
      },
    );
  },
});

/** Two pallets, four wheels and every cushion in the house. */
export const palletSofa = piece({
  id: 'in_r102_sofa',
  name: 'Pallet sofa',
  shelf: 'seats',
  zero: 'back',
  params: { w: size('Width', 2, 1.4, 3, 0.1), skin: skin('plum') },
  build(o, m) {
    const w = o.w / 2;
    castors(m, o.w, 0.9, -0.48, 0.06);
    m.part(
      'larch',
      (t) => {
        for (const y of [0.13, 0.24]) {
          for (let i = 0; i < 5; i++)
            soft(t, -w, w, y + 0.06, y + 0.09, -0.92 + i * 0.185, -0.77 + i * 0.185, 0.008);
          for (const x of [-w + 0.08, 0, w - 0.08])
            soft(t, x - 0.07, x + 0.07, y, y + 0.06, -0.92, -0.04, 0.008);
        }
        for (let i = 0; i < 3; i++) soft(t, -w, w, 0.42 + i * 0.2, 0.55 + i * 0.2, -0.06, -0.02, 0.008);
      },
      satin,
    );
    const n = Math.round(o.w / 0.95);
    const e = o.w / n;
    for (let i = 0; i < n; i++) {
      const x = -w + e * (i + 0.5);
      m.part(
        i % 2 ? `${o.skin}+` : o.skin,
        (t) => soft(t, x - e / 2 + 0.01, x + e / 2 - 0.01, 0.33, 0.5, -0.9, -0.1, 0.06),
        matt,
      );
      m.at({ at: [x, 0.48, -0.2], lean: 14, tip: i % 2 ? 4 : -4 }, () =>
        m.part(
          ['sunflower', 'lagoon', 'tomato'][i % 3]!,
          (t) => soft(t, -e / 2 + 0.05, e / 2 - 0.05, 0, 0.44, -0.08, 0.06, 0.06),
          matt,
        ),
      );
      m.place([x, 0.48, -0.55], 'rest', 'sit');
    }
  },
});

/** A ship's lamp in its cage, red for port or green for the other one. */
export const bulkhead = piece({
  id: 'in_r102_lamp',
  name: 'Ship’s lamp',
  shelf: 'lights',
  zero: 'wall',
  params: { c: skin('bulb', 'Light') },
  build(o, m) {
    m.part('gunmetal', (t) => soft(t, -0.17, 0.17, -0.24, 0.24, -0.07, 0, 0.03), satin);
    lamp(
      m,
      {
        name: 'ship’s lamp',
        at: [0, 0, -0.3],
        c: o.c,
        power: 1.2,
        reach: 4.6,
        says: ['Port. Or the other one.', 'Click. All ashore.'],
      },
      () => m.part(o.c, (t) => ball(t, 0, 0, -0.08, 0.13, 1.45, 11, 7), lit),
    );
    m.part(
      'sunflower',
      (t) => {
        for (const y of [-0.1, 0.08])
          pipe(t, bend([-0.15, y, -0.06], [0, y, -0.42], [0.15, y, -0.06], 6), 0.014, 4);
        pipe(t, bend([0, -0.22, -0.06], [0, 0, -0.46], [0, 0.22, -0.06], 6), 0.014, 4);
      },
      shiny,
    );
  },
});

/** The end of a cable, or a low table. On wheels, since everything is. */
export const drumTable = piece({
  id: 'in_r102_drum',
  name: 'Cable-drum table',
  shelf: 'tables',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    castors(m, 0.75, 0.75, 0, 0.05);
    m.part(
      'birch',
      (t) => {
        drum(t, 0, 0, 0.1, 0.16, 0.5, 18, 0.015);
        drum(t, 0, 0, 0.42, 0.48, 0.5, 18, 0.015);
      },
      satin,
    );
    m.part(
      'tomato',
      (t) => {
        for (let i = 0; i < 4; i++) drum(t, 0, 0, 0.165 + i * 0.063, 0.225 + i * 0.063, 0.33, 14, 0.028);
      },
      { gloss: 0.6 },
    );
    m.part('coal', (t) => drum(t, 0, 0, 0.475, 0.485, 0.09, 10, 0.002), flat);
    m.at({ at: [0.2, 0.48, -0.12] }, () =>
      m.part(
        'lagoon',
        (t) => {
          lathe(t, [p(0, 0), p(0.06, 0), p(0.07, 0.12), p(0.06, 0.12), p(0.05, 0.02)], 10);
          pipe(t, bend([0.06, 0.1, 0], [0.14, 0.08, 0], [0.06, 0.03, 0], 4), 0.012, 4);
        },
        shiny,
      ),
    );
    m.part('snow', (t) => block(t, -0.18, 0.48, 0.05, 0.26, 0.02, 0.34, 0.004), flat);
  },
});

/** The container flats: a steel box with the sea still in its ears. Everything in it could be somewhere else by tea time. */
const room: RoomRecipe = {
  v: 1,
  id: 'R102',
  name: 'Container flats',
  w: 10,
  d: 4.8,
  h: 2.95,
  floor: 'boards',
  dim: 0.4,
  paint: { floor: 'sienna', floor2: 'chestnut', wood: 'larch', trim: 'snow', wall: 'lagoon' },
  openings: [
    { kind: 'door', wall: 'front', along: 0.5, w: 1.3, h: 2.3, glass: true, c: 'navy' },
    { kind: 'window', wall: 'front', along: -2.6, w: 2.4, h: 1.6, up: 0.6, bars: 'middle' },
    { kind: 'window', wall: 'front', along: 3, w: 2, h: 1.6, up: 0.6, bars: 'middle' },
    { kind: 'window', wall: 'back', along: 1.15, w: 2, h: 1.1, up: 1.2, bars: 'middle' },
  ],
  pieces: [
    { p: 'in_r102_ribs', wall: ['back', -2.52], o: { w: 4.9 } },
    { p: 'in_r102_ribs', wall: ['back', 3.6], o: { w: 2.7 } },
    { p: 'in_r102_ribs', wall: ['back', 1.15, 0], o: { w: 2.0, h: 1.1 } },
    { p: 'in_r102_doors', wall: ['left', 0], o: { w: 4.2, skin: 'tomato' } },
    { p: 'in_r102_crane', at: [0, 0, 1.6], o: { w: 9.8, at: 0.35 } },
    { p: 'in_counter', at: [3.35, 0, 2.31], o: { w: 2.3, skin: 'sunflower', has: 'both' } },
    { p: 'in_r102_magnet', at: [3.3, 1.72, 2.31] },
    { p: 'in_r102_crate', at: [1.55, 0, 1.7], deg: 6 },
    { p: 'in_r102_sofa', at: [-1.1, 0, 2.3], o: { w: 2, skin: 'plum' } },
    { p: 'in_r102_drum', at: [-0.95, 0, 0.55] },
    { p: 'in_r102_bed', wall: ['right', -1.4], o: { quilt: 'sunflower' } },
    { p: 'in_r102_lamp', wall: ['back', 2.6, 1.9], o: { c: 'neongreen' } },
    { p: 'in_r102_lamp', wall: ['back', -0.75, 2.05], o: { c: 'flame' } },
    { p: 'in_pendant', at: [2.7, 0, 0.3], o: { kind: 'cone', skin: 'tomato', drop: 0.7 } },
    { nook: 'table', at: [2.75, 0, -0.95] },
    { nook: 'bed', wall: ['right', 0.75] },
    { nook: 'fond', at: [0.45, 0, 0.7], deg: -60 },
    { nook: 'pet', at: [0.4, 0, -0.75], deg: 15 },
    { p: 'in_doormat', at: [0.5, 0, -2.0], o: { skin: 'navy' } },
    { nook: 'two', at: [-1.3, 0, -0.95] },
  ],
};
export default room;
