import { piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  box,
  cos,
  dome,
  drum,
  facing,
  hoop,
  lathe,
  p,
  pipe,
  sin,
  soft,
  v,
  type P2,
} from '../../../../inside/shapes';
import { appears, beltOf, flat, folk, mouse, ribbon, shiny, someone, TAU, through } from './_works-one';

/** The chocolate works: it falls down one wall and runs out under the other; there is a lever for milk, and one for nuts. */

/** The river's way over the floor: from the foot of the fall, round the room, and off to the right. */
const WAY: P2[] = through(
  [
    p(2.7, 2.7),
    p(2.6, 1.5),
    p(1.2, 0.55),
    p(-0.6, 0.75),
    p(-2.4, -0.1),
    p(-3.4, -1.5),
    p(-5.0, -2.1),
    p(-6.4, -2.0),
  ],
  6,
);

/** The river, its bank of biscuits, and the bridge. */
export const river = piece({
  id: 'in_i113_river',
  name: 'Chocolate river',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: { w: size('How wide', 1.25, 0.7, 2, 0.05), skin: skin('choc') },
  build(o, m) {
    const n = WAY.length;
    const wide = WAY.map((_, i) => o.w * (i < 5 ? 1.35 - i * 0.05 : 1.05 + sin(i * 0.7) * 0.1));
    m.part(
      'biscuit',
      (t) =>
        ribbon(
          t,
          WAY,
          wide.map((q) => q + 0.34),
          0.02,
        ),
      { ...flat, gloss: 0.1 },
    );
    m.part(o.skin, (t) => ribbon(t, WAY, wide, 0.045), { ...flat, gloss: 1 });
    // Its bank, of bourbons, standing up.
    for (const odd of [0, 1])
      m.part(
        odd ? 'cocoa' : 'toast',
        (t) => {
          for (let i = odd; i + 1 < n; i += 1) {
            const [a, b] = [WAY[i]!, WAY[i + 1]!];
            const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
            const q = Math.sqrt(dx * dx + dz * dz) || 1;
            if ((i % 2 ? 1 : 0) !== odd) continue;
            for (const s of [-1, 1]) {
              const k = (wide[i]! / 2 + 0.1) * s;
              const [x, z] = [a[0] - (dz / q) * k, a[1] + (dx / q) * k];
              if (x < -6.2) continue;
              const [ux, uz] = [(dx / q) * 0.13, (dz / q) * 0.13];
              const y = 0.17;
              const [wx, wz] = [(-dz / q) * 0.05, (dx / q) * 0.05];
              const c = [
                v(x - ux - wx, 0, z - uz - wz),
                v(x + ux - wx, 0, z + uz - wz),
                v(x + ux + wx, 0, z + uz + wz),
                v(x - ux + wx, 0, z - uz + wz),
              ];
              const u = c.map(([e, , g]) => v(e, y, g));
              facing(t, u, [0, 1, 0]);
              for (let j = 0; j < 4; j++) {
                const l = (j + 1) % 4;
                facing(
                  t,
                  [c[j]!, c[l]!, u[l]!, u[j]!],
                  [(c[j]![0] + c[l]![0]) / 2 - x, 0, (c[j]![2] + c[l]![2]) / 2 - z],
                );
              }
            }
          }
        },
        { gloss: 0.15 },
      );
    m.toy(
      {
        name: 'river',
        on: true,
        sound: 'glug',
        says: [
          'Please do not drink the river. Please stop.',
          'It’s seventy per cent. It says so at the source.',
          'No dogs. No divers. No spoons.',
        ],
      },
      () => {
        for (let i = 0; i < 9; i++) {
          const a = WAY[4 + i * 4];
          const b = WAY[Math.min(n - 1, 7 + i * 4)];
          if (!a || !b) continue;
          m.move({ k: 'ride', way: [b[0] - a[0], 0, b[1] - a[1]], every: 3.2, phase: (i * 0.29) % 1 }, () =>
            m.part(
              'coffee',
              (t) => {
                pipe(
                  t,
                  bend([a[0] - 0.22, 0.06, a[1]], [a[0], 0.065, a[1] + 0.1], [a[0] + 0.22, 0.06, a[1]], 5),
                  [0.004, 0.016, 0.02, 0.02, 0.016, 0.004],
                  4,
                );
              },
              { gloss: 1, casts: false },
            ),
          );
        }
      },
    );
  },
});

/** The fall itself, out of a pipe near the ceiling; and beside it a lever for milk and a lever for nuts. */
export const fall = piece({
  id: 'in_i113_fall',
  name: 'Chocolate fall, and its levers',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { h: size('Height', 3.5, 2, 5, 0.1), w: size('Width', 1.5, 0.8, 2.4, 0.1), skin: skin('choc') },
  build(o, m) {
    const { h, w } = o;
    const a = w / 2;
    // Three steps of wafer for it to fall over, each further out.
    const lips: P2[] = [p(h, -0.35), p(h * 0.66, -0.62), p(h * 0.33, -0.95), p(0.05, -1.3)];
    m.part(
      'waffle',
      (t) => {
        for (let i = 0; i < 3; i++) {
          const [y, z] = lips[i]!;
          const k = a + 0.28 + i * 0.16;
          soft(t, -k, k, i < 2 ? lips[i + 1]![0] - 0.1 : 0, y - 0.06, z + 0.04, 0, 0.04);
        }
      },
      { gloss: 0.2 },
    );
    m.part(
      'larch',
      (t) => {
        for (let i = 0; i < 3; i++) {
          const [y, z] = lips[i]!;
          const y1 = i < 2 ? lips[i + 1]![0] - 0.1 : 0;
          const k = a + 0.28 + i * 0.16;
          for (let j = 0; j <= 8; j++) {
            const x = -k + 0.04 + (j * (2 * k - 0.08)) / 8;
            soft(t, x - 0.02, x + 0.02, y1, y - 0.1, z + 0.02, z + 0.05, 0.004);
          }
          for (let q = y1 + 0.18; q < y - 0.1; q += 0.24)
            soft(t, -k, k, q - 0.02, q + 0.02, z + 0.02, z + 0.05, 0.004);
        }
      },
      { gloss: 0.2 },
    );
    m.part(
      'copper',
      (t) => {
        pipe(t, [v(0, h + 0.2, 0), v(0, h + 0.2, -0.3)], a * 0.62, 16);
        pipe(t, [v(0, h + 0.2, -0.26), v(0, h + 0.2, -0.36)], a * 0.7, 16);
      },
      shiny,
    );
    const sheet = (m1: RoomMaker, c: string, k: number, off: number, seed: number) =>
      m1.part(
        c,
        (t) => {
          const N = 9;
          for (let i = 0; i < 3; i++) {
            const [y0, z0] = lips[i]!;
            const [y1, z1] = lips[i + 1]!;
            const width = k * (1 + i * 0.13);
            const row = (y: number, z: number, j: number) => {
              const f = (j / N) * 2 - 1;
              return v(f * width, y, z - off - 0.05 - 0.05 * sin(j * 2.1 + seed + y) - 0.06 * (1 - f * f));
            };
            for (let j = 0; j < N; j++) {
              // (Over the lip, and then down.)
              const back = (q: number) => v(((q / N) * 2 - 1) * width, y0 - 0.02 + off * 0.5, z0 + 0.22);
              facing(
                t,
                [back(j), back(j + 1), row(y0 - 0.05, z0, j + 1), row(y0 - 0.05, z0, j)],
                [0, 1, -0.2],
              );
              facing(
                t,
                [
                  row(y0 - 0.05, z0, j),
                  row(y0 - 0.05, z0, j + 1),
                  row(y1 - 0.02, z1 + 0.18, j + 1),
                  row(y1 - 0.02, z1 + 0.18, j),
                ],
                [0, 0.2, -1],
              );
            }
          }
        },
        { gloss: 1, casts: false },
      );
    m.toy(
      {
        name: 'chocolate fall',
        on: true,
        sound: 'water',
        says: ['It comes out of the wall. We’ve never asked.', 'Four tonnes an hour. He’s had two of them.'],
      },
      () => {
        sheet(m, o.skin, a, 0, 1);
        for (let i = 0; i < 6; i++)
          m.move({ k: 'ride', way: [0, -h * 0.29, -0.13], every: 0.7, phase: (i * 0.37) % 1 }, () =>
            m.part(
              'coffee',
              (t) => {
                const q = i % 3;
                const [y, z] = lips[q]!;
                const x = ((i * 5) % 7) / 7 - 0.42;
                pipe(t, [v(x * w, y - 0.1, z - 0.13), v(x * w, y - 0.32, z - 0.14)], [0.03, 0.012], 5);
              },
              { gloss: 1, casts: false },
            ),
          );
        for (let i = 0; i < 5; i++)
          m.move({ k: 'flicker', at: [(i - 2) * w * 0.24, 0.06, -1.42], by: 0.3, rate: 0.9 + i * 0.13 }, () =>
            m.part(
              'coffee',
              (t) => dome(t, (i - 2) * w * 0.24, 0.05, -1.42 - (i % 2) * 0.12, 0.2, 0.13, 9, 3),
              { gloss: 1, casts: false },
            ),
          );
      },
    );
    // The levers.
    const lever = (x: number, c: string) => {
      m.part(
        'snow',
        (t) => {
          soft(t, x - 0.24, x + 0.24, 0, 0.86, -0.95, -0.6, 0.05);
        },
        { gloss: 0.6 },
      );
      m.part('soot', (t) => soft(t, x - 0.045, x + 0.045, 0.84, 0.87, -0.92, -0.63, 0.005), flat);
      m.move({ k: 'open', axis: [1, 0, 0], at: [x, 0.8, -0.78], by: -1.0 }, () => {
        m.part('chrome', (t) => pipe(t, [v(x, 0.8, -0.78), v(x, 1.36, -0.56)], 0.035, 7), shiny);
        m.part(c, (t) => ball(t, x, 1.42, -0.54, 0.115, 1, 11, 7), shiny);
      });
    };
    const lx = a + 1.05;
    m.toy(
      {
        name: 'milk',
        kind: 'switch',
        sound: 'clunk',
        says: ['Milk! …Milk off.', 'There’s a cow on the roof. She’s got a lever too.'],
      },
      () => {
        lever(lx, 'milk');
        m.part(
          'milk',
          (t) => {
            board(
              t,
              [
                p(lx - 0.07, 0.3),
                p(lx + 0.07, 0.3),
                p(lx + 0.07, 0.5),
                p(lx + 0.035, 0.6),
                p(lx - 0.035, 0.6),
                p(lx - 0.07, 0.5),
              ],
              -0.965,
              0.02,
            );
          },
          flat,
        );
        m.part(
          'pool',
          (t) =>
            board(
              t,
              [p(lx - 0.09, 0.26), p(lx + 0.09, 0.26), p(lx + 0.09, 0.44), p(lx - 0.09, 0.44)],
              -0.96,
              0.01,
            ),
          flat,
        );
        appears(m, [0.1, h * 0.95, -0.4], () => {
          sheet(m, 'milk', a * 0.4, 0.035, 2.4);
          m.part(
            'milk',
            (t) =>
              ribbon(
                t,
                WAY.slice(0, 12).map(([x, z]) => p(x - 2.7, z - 3.9)),
                [0.55, 0.5, 0.45, 0.42, 0.4, 0.36, 0.33, 0.3, 0.26, 0.2, 0.12, 0.03],
                0.075,
              ),
            { ...flat, gloss: 1 },
          );
        });
      },
    );
    m.toy(
      {
        name: 'nuts',
        kind: 'switch',
        sound: 'clunk',
        says: ['Nuts!', 'May contain nuts. WILL contain nuts.', 'Mind your — nuts!'],
      },
      () => {
        lever(lx + 0.62, 'tangerine');
        m.part(
          'toast',
          (t) => {
            ball(t, lx + 0.62, 0.42, -0.95, 0.075, 1.25, 8, 5);
          },
          { gloss: 0.4 },
        );
        m.part('coffee', (t) => dome(t, lx + 0.62, 0.47, -0.95, 0.08, 0.05, 8, 3), { gloss: 0.2 });
        for (let i = 0; i < 9; i++)
          m.move(
            { k: 'ride', way: [0, -h * 0.9, -1.05], every: 1.2 + (i % 3) * 0.2, phase: (i * 0.31) % 1 },
            () =>
              appears(m, [0, h, -0.5], () =>
                m.part('toast', (t) => ball(t, (((i * 5) % 9) / 9 - 0.45) * w, h, -0.5, 0.085, 1.2, 7, 5), {
                  gloss: 0.4,
                }),
              ),
          );
      },
    );
    m.solid(-a - 0.6, a + 0.6, -1.0, 0, h);
    m.solid(lx - 0.26, lx + 0.9, -0.96, -0.58, 1.3);
    m.place([lx + 0.3, 0, -1.4], 'work', 'work', 180);
  },
});

/** The boat: half a walnut, a biscuit for a sail, and a captain with his spoon. */
export const boat = piece({
  id: 'in_i113_boat',
  name: 'Boat with a biscuit sail',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1.25, 0.6, 2, 0.05) },
  build(o, m) {
    m.toy(
      {
        name: 'boat',
        kind: 'once',
        secs: 4,
        sound: 'horn',
        says: [
          '“Two sugars to starboard!”',
          'He eats the sail. Then he rows. Then he orders a sail.',
          '“She’s taking on chocolate, Captain!” “Good.”',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0.24, 0, 0.08], every: 3.4 }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.07, every: 1.9 }, () =>
            m.at({ scale: o.s }, () => {
              m.part(
                'pinewood',
                (t) => {
                  lathe(
                    t,
                    [p(0.2, 0.02), p(0.42, 0.14), p(0.52, 0.34), p(0.48, 0.34), p(0.36, 0.16), p(0, 0.1)],
                    16,
                  );
                },
                { gloss: 0.4 },
              );
              m.part(
                'larch-',
                (t) => {
                  for (let i = 0; i < 9; i++) {
                    const g = (i / 9) * TAU;
                    pipe(
                      t,
                      [
                        v(cos(g) * 0.24, 0.045, sin(g) * 0.24),
                        v(cos(g + 0.12) * 0.42, 0.14, sin(g + 0.12) * 0.42),
                        v(cos(g) * 0.525, 0.33, sin(g) * 0.525),
                      ],
                      0.018,
                      4,
                    );
                  }
                },
                { gloss: 0.4 },
              );
              m.part('icing', (t) => pipe(t, [v(0.14, 0.12, 0.1), v(0.14, 1.72, 0.1)], 0.035, 7), {
                gloss: 0.6,
              });
              m.part(
                'snow',
                (t) => {
                  for (let i = 0; i < 6; i++) hoop(t, 0.14, 0.4 + i * 0.22, 0.1, 0.036, 0.012, 9, 4);
                },
                flat,
              );
              // A custard cream of a sail, with a mouthful gone.
              const N = 5;
              for (const [k, z, c] of [
                [1, 0.02, 'biscuit'],
                [0.93, 0.05, 'butter'],
                [1, 0.08, 'biscuit'],
              ] as const)
                m.part(
                  c,
                  (t) => {
                    const q: P2[] = [
                      p(-0.5 * k, 0.62),
                      p(0.44 * k, 0.62),
                      p(0.44 * k, 1.56),
                      p(-0.12 * k, 1.56),
                      ...Array.from({ length: N }, (_, i) =>
                        p(
                          -0.33 * k + cos(-0.2 - (i / (N - 1)) * 1.5) * 0.2,
                          1.5 - (i / (N - 1)) * 0.24 - 0.03 * (i % 2),
                        ),
                      ),
                      p(-0.5 * k, 1.2),
                    ];
                    board(t, q, z, 0.035, 0.006);
                  },
                  { gloss: 0.15 },
                );
              m.part(
                'toast',
                (t) => {
                  for (const x of [-0.36, -0.12, 0.12, 0.32])
                    for (const y of [0.74, 1.0, 1.26])
                      if (x > -0.2 || y < 1.2) ball(t, x, y, 0.018, 0.024, 1, 5, 3);
                },
                flat,
              );
              m.at({ at: [-0.2, 0.18, -0.12], deg: 24 }, () => mouse(m, 'mist', 'cap'));
              m.part(
                'chrome',
                (t) => {
                  pipe(t, [v(-0.42, 0.62, -0.3), v(-0.6, 0.12, -0.5)], 0.02, 5);
                  ball(t, -0.63, 0.04, -0.54, 0.085, 1.3, 8, 5);
                },
                shiny,
              );
            }),
          ),
        ),
    );
  },
});

/** Two wafers over, and a fence of finger biscuits. */
export const bridge = piece({
  id: 'in_i113_bridge',
  name: 'Wafer bridge',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { l: size('How long', 2.5, 1.5, 4, 0.1), w: size('How wide', 1.1, 0.7, 2, 0.1) },
  build(o, m) {
    const a = o.l / 2;
    const n = 8;
    const y = (x: number) => 0.1 + 0.34 * (1 - (x / a) * (x / a));
    for (const [up, c] of [
      [0, 'waffle'],
      [0.05, 'icing'],
      [0.09, 'waffle'],
    ] as const)
      m.part(
        c,
        (t) => {
          for (let i = 0; i < n; i++) {
            const [x0, x1] = [-a + (i * o.l) / n, -a + ((i + 1) * o.l) / n];
            const z = o.w / 2;
            const q = (x: number, dy: number, s: number) => v(x, y(x) + up + dy, s * z);
            facing(t, [q(x0, 0.045, -1), q(x1, 0.045, -1), q(x1, 0.045, 1), q(x0, 0.045, 1)], [0, 1, 0]);
            for (const s of [-1, 1])
              facing(t, [q(x0, 0, s), q(x1, 0, s), q(x1, 0.045, s), q(x0, 0.045, s)], [0, 0, s]);
          }
        },
        { gloss: 0.2 },
      );
    m.part(
      'larch',
      (t) => {
        for (let i = 0; i <= n; i++) {
          const x = -a + (i * o.l) / n;
          pipe(t, [v(x, y(x) + 0.14, -o.w / 2), v(x, y(x) + 0.14, o.w / 2)], 0.012, 3);
        }
      },
      { ...flat },
    );
    m.part(
      'honey',
      (t) => {
        for (let i = 0; i <= 5; i++) {
          const x = -a + 0.12 + (i * (o.l - 0.24)) / 5;
          for (const s of [-1, 1]) {
            soft(
              t,
              x - 0.045,
              x + 0.045,
              y(x) + 0.1,
              y(x) + 0.62,
              s * o.w * 0.46 - 0.03,
              s * o.w * 0.46 + 0.03,
              0.03,
            );
          }
        }
      },
      { gloss: 0.1 },
    );
    m.part(
      'choc',
      (t) => {
        for (const s of [-1, 1])
          pipe(
            t,
            Array.from({ length: 11 }, (_, i) => {
              const x = -a + 0.08 + (i * (o.l - 0.16)) / 10;
              return v(x, y(x) + 0.62, s * o.w * 0.46);
            }),
            0.045,
            7,
          );
      },
      shiny,
    );
    for (const s of [-1, 1]) m.solid(-a, a, s * o.w * 0.46 - 0.05, s * o.w * 0.46 + 0.05, 1.0);
    m.step(-a, a, -o.w / 2 + 0.05, o.w / 2 - 0.05, 0, 0.42);
  },
});

/** The weather vane, brought in for the winter. It points at whatever is nicest. */
export const tongue = piece({
  id: 'in_i113_tongue',
  name: 'Weather vane',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { h: size('How tall', 2.5, 1.5, 4, 0.1), skin: skin('flamingo') },
  build(o, m) {
    const { h } = o;
    m.part(
      'gold',
      (t) => {
        drum(t, 0, 0, 0, 0.1, 0.36, 18, 0.03);
        pipe(t, [v(0, 0.08, 0), v(0, h, 0)], 0.045, 8);
        for (let i = 0; i < 4; i++) {
          const g = (i / 4) * TAU;
          pipe(t, [v(0, h - 0.62, 0), v(cos(g) * 0.5, h - 0.62, sin(g) * 0.5)], 0.024, 6);
          ball(t, cos(g) * 0.5, h - 0.62, sin(g) * 0.5, 0.065, 1, 8, 5);
        }
      },
      shiny,
    );
    m.toy(
      {
        name: 'weather vane',
        kind: 'once',
        secs: 3,
        sound: 'slide',
        says: [
          'Slllllp. Wind’s from the caramel end.',
          'It points to pudding.',
          'Forecast: sticky, with a chance of hundreds and thousands.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 1, 0], at: [0, h, 0], by: 0.7, every: 1.5 }, () => {
          m.move(
            { k: 'swing', axis: [0, 1, 0], at: [0, h, 0], by: 0.2, every: 4 },
            () =>
              m.at({ at: [0, h, 0], deg: -24 }, () => {
                // Lips and teeth at the back, and all the rest is tongue.
                m.part(
                  'tomato',
                  (t) => {
                    pipe(
                      t,
                      Array.from({ length: 21 }, (_, i) =>
                        v(0.34, 0.14 + sin((i / 20) * TAU) * 0.21, cos((i / 20) * TAU) * 0.33),
                      ),
                      0.085,
                      8,
                    );
                  },
                  shiny,
                );
                m.part('soot', (t) => ball(t, 0.36, 0.14, 0, 0.27, 0.72, 12, 7), flat);
                m.part(
                  'snow',
                  (t) => {
                    soft(t, 0.22, 0.31, 0.2, 0.31, -0.2, 0.2, 0.02);
                  },
                  shiny,
                );
                m.part(
                  o.skin,
                  (t) =>
                    pipe(
                      t,
                      bend([0.34, 0.07, 0], [-0.4, 0.3, 0], [-0.95, 0.02, 0], 9),
                      [0.13, 0.16, 0.18, 0.19, 0.195, 0.195, 0.185, 0.165, 0.13, 0.06],
                      12,
                    ),
                  { gloss: 1 },
                );
                m.part(
                  `${o.skin}-`,
                  (t) => pipe(t, bend([0.2, 0.28, 0], [-0.4, 0.5, 0], [-0.8, 0.22, 0], 6), 0.02, 5),
                  { gloss: 0.8 },
                );
              }),
            false,
          );
        }),
    );
  },
});

/** Wasn't him. */
export const suspect = piece({
  id: 'in_i113_suspect',
  name: 'Somebody it wasn’t',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.toy(
      {
        name: 'somebody it wasn’t',
        kind: 'once',
        secs: 2,
        sound: 'pop',
        says: ['“Wasn’t me.”', '“I’ve always had a beard.”', '“It’s… gravy.”', '“I’m testing the LID.”'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.16, every: 0.5 }, () => {
          someone(m, folk(1, 'chef'), { armL: [6, 26], armR: [6, -26], head: [-4, 0] });
          m.part(
            'choc',
            (t) => {
              ball(t, 0, 1.13, -0.17, 0.155, 0.72, 11, 7);
              for (const s of [-1, 1]) {
                ball(t, s * 0.13, 1.17, -0.13, 0.095, 0.9, 8, 5);
                ball(t, s * 0.385, 0.62, -0.02, 0.085, 1, 8, 5);
              }
              ball(t, 0.08, 0.82, -0.27, 0.07, 1.2, 7, 4);
              ball(t, -0.07, 0.68, -0.29, 0.055, 1.1, 7, 4);
            },
            shiny,
          );
          m.part(
            'snow',
            (t) => pipe(t, bend([-0.06, 1.13, -0.31], [0, 1.09, -0.325], [0.06, 1.13, -0.31], 4), 0.018, 5),
            flat,
          );
        }),
    );
    m.at({ at: [0.62, 0, 0.1] }, () => {
      m.part(
        'sunflower',
        (t) => lathe(t, [p(0, 0), p(0.26, 0), p(0.29, 0.4), p(0.26, 0.4), p(0.24, 0.05)], 16),
        shiny,
      );
      m.part(
        'choc',
        (t) => {
          lathe(t, [p(0.255, 0.3), p(0, 0.3)], 16);
          pipe(t, [v(0.28, 0.4, 0), v(0.31, 0.2, 0)], 0.04, 6);
        },
        shiny,
      );
      m.part(
        'chrome',
        (t) => {
          pipe(t, [v(-0.05, 0.26, 0), v(-0.22, 0.78, 0.05)], 0.02, 5);
        },
        shiny,
      );
    });
    m.solidRound(0.62, 0.1, 0.28, 0.5);
  },
});

/** Chocolates go by, in their good clothes; one has already been tried. */
export const line = piece({
  id: 'in_i113_belt',
  name: 'Chocolates, going by',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Length', 4.6, 2, 8, 0.1), skin: skin('three') },
  build(o, m) {
    beltOf(
      m,
      {
        w: o.w,
        n: 6,
        slow: 15,
        skin: o.skin,
        says: [
          'Truffle. Truffle. Rabbit. Half a rabbit.',
          'We count them in. We count them out. It never matches.',
          'That one’s coffee. Nobody wants the coffee one. Hello, coffee one.',
        ],
      },
      (i) => {
        const gold = () =>
          m.part(
            'gold',
            (t) => lathe(t, [p(0, 0), p(0.13, 0), p(0.2, 0.1), p(0.185, 0.1), p(0.12, 0.02)], 14),
            shiny,
          );
        if (i === 0) {
          gold();
          m.part('choc', (t) => ball(t, 0, 0.18, 0, 0.16, 0.95, 12, 7), { gloss: 0.8 });
          m.part(
            'icing',
            (t) =>
              pipe(
                t,
                Array.from({ length: 13 }, (_, k) =>
                  v(cos(k * 0.9) * 0.12 * (1 - k / 14), 0.27 + k * 0.006, sin(k * 0.9) * 0.12 * (1 - k / 14)),
                ),
                0.018,
                5,
              ),
            shiny,
          );
        }
        if (i === 1 || i === 4) {
          const c = i === 1 ? 'choc' : 'milk';
          m.part(
            c,
            (t) => {
              ball(t, 0, 0.16, 0, 0.15, 1.05, 11, 7);
              if (i === 1) {
                ball(t, 0, 0.39, -0.04, 0.11, 1, 10, 6);
                for (const s of [-1, 1])
                  pipe(t, [v(s * 0.05, 0.46, -0.02), v(s * 0.08, 0.66, 0)], [0.04, 0.032], 6);
              }
              for (const s of [-1, 1]) ball(t, s * 0.08, 0.04, -0.11, 0.06, 0.7, 7, 4);
            },
            shiny,
          );
          if (i === 1)
            m.part(
              'tomato',
              (t) => {
                hoop(t, 0, 0.29, -0.02, 0.09, 0.025, 11, 5);
              },
              { gloss: 0.6 },
            );
          else
            m.part(
              'bread',
              (t) => {
                ball(t, 0, 0.29, -0.01, 0.075, 0.25, 8, 4);
              },
              flat,
            );
        }
        if (i === 2) {
          m.part(
            'choc',
            (t) => {
              box(t, -0.24, 0.24, 0, 0.07, -0.2, 0.2, []);
              for (let a = 0; a < 4; a++)
                for (let b = 0; b < 3; b++)
                  soft(
                    t,
                    -0.225 + a * 0.115,
                    -0.12 + a * 0.115,
                    0.06,
                    0.12,
                    -0.18 + b * 0.125,
                    -0.07 + b * 0.125,
                    0.02,
                  );
            },
            shiny,
          );
          m.part('tomato', (t) => soft(t, 0.05, 0.27, -0.002, 0.135, -0.22, 0.22, 0.01), { gloss: 0.6 });
        }
        if (i === 3) {
          gold();
          m.part(
            'icing',
            (t) => {
              ball(t, 0, 0.17, 0, 0.16, 0.85, 12, 7);
            },
            shiny,
          );
          m.part('jam', (t) => ball(t, 0, 0.32, 0, 0.055, 1, 8, 5), shiny);
        }
        if (i === 5) {
          m.part(
            'coffee',
            (t) => {
              soft(t, -0.15, 0.15, 0, 0.2, -0.15, 0.15, 0.04);
            },
            shiny,
          );
          m.part(
            'crema',
            (t) => {
              for (const x of [-0.08, 0, 0.08])
                pipe(t, [v(x - 0.04, 0.205, -0.12), v(x + 0.04, 0.205, 0.12)], 0.015, 4);
            },
            shiny,
          );
        }
      },
    );
    m.place([0.3, 0, 0.8], 'work', 'work', 0);
  },
});

/** Lunch, for somebody who has had enough of all this: one lettuce. */
export const lettuce = piece({
  id: 'in_i113_lunch',
  name: 'A lettuce, thank goodness',
  shelf: 'work',
  zero: 'middle',
  params: {},
  build(_o, m) {
    m.part(
      'marigold',
      (t) => {
        drum(t, 0, 0, 0.5, 0.58, 0.4, 18, 0.02);
        for (let i = 0; i < 3; i++)
          pipe(
            t,
            [
              v(cos(i * 2.1) * 0.22, 0.52, sin(i * 2.1) * 0.22),
              v(cos(i * 2.1) * 0.34, 0, sin(i * 2.1) * 0.34),
            ],
            0.035,
            6,
          );
      },
      { gloss: 0.6 },
    );
    m.toy(
      {
        name: 'lunch',
        kind: 'once',
        secs: 1.6,
        sound: 'squeak',
        says: [
          'One lettuce. She looks forward to it all morning.',
          'Crunch. Bliss.',
          'There’s a chocolate in it. There’s ALWAYS a chocolate in it.',
        ],
      },
      () => {
        m.part('snow', (t) => lathe(t, [p(0, 0.58), p(0.2, 0.58), p(0.31, 0.62), p(0, 0.605)], 18), shiny);
        m.move({ k: 'bob', way: [0, 0.12, 0], every: 0.4 }, () => {
          m.part(
            'lettuce',
            (t) => {
              ball(t, 0, 0.76, 0, 0.17, 0.95, 11, 7);
              for (let i = 0; i < 6; i++) {
                const g = (i / 6) * TAU;
                ball(t, cos(g) * 0.13, 0.7, sin(g) * 0.13, 0.12, 1.05, 8, 5);
              }
            },
            { gloss: 0.3 },
          );
          m.part(
            'lettuce+',
            (t) => {
              for (let i = 0; i < 6; i++) {
                const g = (i / 6) * TAU + 0.5;
                pipe(t, [v(cos(g) * 0.2, 0.64, sin(g) * 0.2), v(cos(g) * 0.2, 0.8, sin(g) * 0.2)], 0.014, 4);
              }
            },
            flat,
          );
        });
      },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I113',
  name: 'Chocolate works',
  w: 13,
  d: 7.8,
  h: 4.1,
  floor: 'check',
  paper: 'stripes',
  paint: { floor: 'mintice', floor2: 'lagoon', wood: 'cocoa' },
  says: [
    'Wellies are by the door. You’ll want wellies.',
    'I only came in to fix the light.',
    'Is it raining? No. Good. Oh no.',
    'I’m not allowed near the nut lever. Again.',
    'We’ve lost the paddle. It was a biscuit.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 1.6, w: 1.9, h: 2.7, c: 'tomato' },
    { kind: 'window', wall: 'back', along: 1.6, w: 1.6, h: 1.7, up: 1.6, top: 'arch', bars: 'cross' },
    { kind: 'window', wall: 'back', along: 4.4, w: 1.6, h: 1.7, up: 1.6, top: 'arch', bars: 'cross' },
    { kind: 'window', wall: 'left', along: -0.6, w: 1.7, h: 1.7, up: 1.4, top: 'arch', bars: 'cross' },
    { kind: 'window', wall: 'front', along: -3.4, w: 1.8, h: 1.6, up: 1 },
  ],
  pieces: [
    { p: 'in_i113_fall', wall: ['back', -2.7, 0], o: { h: 3.4, w: 1.5 } },
    { p: 'in_i113_river', at: [0, 0, 0], o: { w: 1.25 } },
    { p: 'in_i113_bridge', at: [0.6, 0, 0.6], deg: 84, o: { l: 2.5, w: 1.1 } },
    { p: 'in_i113_boat', at: [-3.1, 0.05, -0.95], deg: -12, o: { s: 1.15 } },
    { p: 'in_i113_tongue', at: [-5.1, 0, 0.3], deg: 0 },
    { p: 'in_i113_belt', at: [-2.9, 0, 2.6], o: { w: 4.6 } },
    { p: 'in_i113_suspect', at: [3.1, 0, -1.3], deg: 14 },
    { p: 'in_i113_lunch', at: [5.3, 0, -1.9] },
    { p: 'in_w1_lamp', at: [3.9, 0, -0.5], o: { drop: 0.8, skin: 'three' } },
    { p: 'in_w1_lamp', at: [-0.3, 0, -0.7], o: { drop: 0.8, skin: 'three' } },
    { p: 'in_w1_lamp', at: [-4.0, 0, -0.4], o: { drop: 0.6, skin: 'three' } },
  ],
};
export default room;
