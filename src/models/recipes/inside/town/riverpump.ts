import { good } from '../../../kit/shelves/insideGoods';
import { cog } from '../../../kit/shelves/insideWork';
import { count, piece, size, skin } from '../../../../inside/furniture';
import { speck } from '../../../../inside/shell';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import { ball, bend, board, cos, drum, facing, lathe, p, pipe, sin, v } from '../../../../inside/shapes';
import { TAU, bx, disc, egg, eyes, flat, gull, half, mat, plate, rod, shiny } from './_town';

/** The river pump: the bucket wheel comes up through the floor, over, and down. Water, water, fish, water, duck. */

/** A straw hat, somebody's. */
function hat(m: RoomMaker, x: number, y: number, z: number, k: number, c: string, band: string): void {
  m.part(
    c,
    (t) => {
      lathe(
        t,
        [
          p(0, y),
          p(0.2 * k, y),
          p(0.2 * k, y + 0.015 * k),
          p(0.115 * k, y + 0.03 * k),
          p(0.1 * k, y + 0.12 * k),
          p(0.06 * k, y + 0.145 * k),
          p(0, y + 0.15 * k),
        ],
        14,
        x,
        z,
      );
    },
    { gloss: 0.1 },
  );
  m.part(band, (t) => lathe(t, [p(0.121 * k, y + 0.03 * k), p(0.114 * k, y + 0.07 * k)], 14, x, z), half);
}

/** The wheel, in its slot in the floor, and the river under it. */
export const wheel = piece({
  id: 'in_riverpump_wheel',
  name: 'The bucket wheel',
  shelf: 'civic',
  zero: 'middle',
  solid: 'own',
  params: {
    r: size('Size', 1.75, 1.1, 2.2, 0.05),
    n: count('Buckets', 8, 6, 10),
    secs: size('Seconds to go round', 20, 8, 40, 1),
  },
  build(o, m) {
    const r = o.r;
    const y = r * 0.62;
    const long = r * 0.92;
    // The slot, with the river in it, and a kerb so that nobody else goes up.
    m.part('pool', (t) => mat(t, -long - 0.2, long + 0.2, -0.42, 0.42, 0.02), {
      gloss: 1,
      crease: 0,
      casts: false,
    });
    m.part(
      'ice',
      (t) => {
        for (let i = 0; i < 5; i++)
          mat(
            t,
            -long + i * long * 0.45,
            -long + i * long * 0.45 + 0.4,
            -0.3 + (i % 3) * 0.2,
            -0.27 + (i % 3) * 0.2,
            0.024,
          );
      },
      flat,
    );
    m.part(
      'stone',
      (t) => {
        for (const s of [-1, 1]) {
          bx(t, 0, 0, s * 0.5, long * 2 + 0.62, 0.22, 0.18, 0.04);
          bx(t, s * (long + 0.27), 0, 0, 0.18, 0.22, 0.86, 0.04);
        }
      },
      { gloss: 0.15 },
    );
    // The posts it hangs from.
    m.part(
      'crust',
      (t) => {
        for (const s of [-1, 1]) {
          rod(t, v(-0.6, 0.2, s * 0.5), v(0, y + 0.1, s * 0.46), 0.075, 7);
          rod(t, v(0.6, 0.2, s * 0.5), v(0, y + 0.1, s * 0.46), 0.075, 7);
        }
      },
      half,
    );
    m.part('gunmetal', (t) => pipe(t, [v(0, y, -0.56), v(0, y, 0.56)], 0.075, 10), shiny);
    m.toy(
      {
        name: 'bucket wheel',
        on: true,
        sound: 'splash',
        says: [
          'Water, water, fish, water, duck, water, hat, water.',
          'That duck’s been round four hundred times. She’s got a pass.',
          'We drink it, we wash in it, we give the hats back on Fridays.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 0, 1], at: [0, y, 0], rate: 1 / o.secs }, () => {
          m.part(
            'crust',
            (t) => {
              for (const s of [-1, 1]) {
                pipe(
                  t,
                  Array.from({ length: 33 }, (_, i) =>
                    v(cos((i / 32) * TAU) * (r - 0.12), y + sin((i / 32) * TAU) * (r - 0.12), s * 0.27),
                  ),
                  0.045,
                  6,
                );
                for (let i = 0; i < o.n; i++)
                  rod(
                    t,
                    v(0, y, s * 0.27),
                    v(cos((i / o.n) * TAU) * (r - 0.12), y + sin((i / o.n) * TAU) * (r - 0.12), s * 0.27),
                    0.034,
                    5,
                  );
              }
            },
            half,
          );
          m.part('sunflower', (t) => pipe(t, [v(0, y, -0.33), v(0, y, 0.33)], 0.17, 12), shiny);
          for (let i = 0; i < o.n; i++) {
            const a = (i / o.n) * TAU;
            const [bxx, by] = [cos(a) * r, y + sin(a) * r];
            // Each hangs level, whatever the wheel is doing.
            m.move({ k: 'spin', axis: [0, 0, 1], at: [bxx, by, 0], rate: -1 / o.secs }, () => {
              m.part(
                'blue',
                (t) => {
                  lathe(
                    t,
                    [
                      p(0, by - 0.42),
                      p(0.16, by - 0.42),
                      p(0.22, by - 0.1),
                      p(0.235, by - 0.09),
                      p(0.205, by - 0.1),
                      p(0.19, by - 0.18),
                    ],
                    12,
                    bxx,
                    0,
                  );
                },
                shiny,
              );
              m.part(
                'gunmetal',
                (t) => {
                  pipe(
                    t,
                    bend([bxx - 0.22, by - 0.12, 0], [bxx, by + 0.24, 0], [bxx + 0.22, by - 0.12, 0], 6),
                    0.015,
                    4,
                  );
                  rod(t, v(bxx, by, -0.3), v(bxx, by, 0.3), 0.022, 5);
                },
                shiny,
              );
              m.part('pool', (t) => disc(t, bxx, by - 0.15, 0, 0.198, 12), {
                gloss: 1,
                crease: 0,
                casts: false,
              });
              // Water, water, fish, water, duck, water, somebody's hat, water.
              const what = i % 8;
              if (what === 2) {
                m.part(
                  'marigold',
                  (t) => {
                    egg(t, bxx, by - 0.04, 0, 0.07, 0.15, 0.06, 9, 6);
                    board(
                      t,
                      [p(bxx, by + 0.08), p(bxx + 0.09, by + 0.2), p(bxx - 0.09, by + 0.2)],
                      -0.015,
                      0.03,
                      0.006,
                    );
                  },
                  shiny,
                );
                eyes(m, by - 0.07, -0.055, 0.03, 0.013, bxx);
              } else if (what === 4)
                m.at({ at: [bxx, by - 0.17, 0], scale: 1.9, deg: 20 }, () => good(m, 'ducks', 0));
              else if (what === 6) hat(m, bxx, by - 0.14, 0, 1.15, 'honey', 'tomato');
              else if (i % 2 === 0)
                m.at({ at: [bxx, by - 0.16, 0], scale: 1 }, () =>
                  m.part('leaf', (t) => egg(t, 0.03, 0.01, 0, 0.1, 0.012, 0.07, 8, 3), half),
                );
            });
          }
        });
      },
    );
    m.solid(-long - 0.36, long + 0.36, -0.6, 0.6, 1.4);
    m.place([-long * 0.55, 0, -1.2], 'watch', 'stand', 180);
    m.place([long * 0.9, 0, -1.15], 'work', 'work', 180);
  },
});

/** The tank it goes into: planks and hoops, a tap, and a ladder for looking in. */
export const tank = piece({
  id: 'in_riverpump_tank',
  name: 'Wooden tank',
  shelf: 'civic',
  zero: 'middle',
  solid: 'round',
  params: { r: size('Size', 0.95, 0.6, 1.4, 0.05), h: size('Height', 1.7, 1, 2.6, 0.1) },
  build(o, m) {
    const [r, h] = [o.r, o.h];
    for (const [k, c] of ['crust', 'larch'].entries())
      m.part(
        c,
        (t) => {
          const n = 20;
          for (let i = k; i < n; i += 2) {
            const [a, b] = [(i / n) * TAU, ((i + 1) / n) * TAU];
            for (const [q, s] of [
              [1, 1],
              [0.93, -1],
            ] as const)
              facing(
                t,
                [
                  v(cos(a) * r * q * 1.04, 0, sin(a) * r * q * 1.04),
                  v(cos(b) * r * q * 1.04, 0, sin(b) * r * q * 1.04),
                  v(cos(b) * r * q * 0.98, h, sin(b) * r * q * 0.98),
                  v(cos(a) * r * q * 0.98, h, sin(a) * r * q * 0.98),
                ],
                [cos((a + b) / 2) * s, 0, sin((a + b) / 2) * s],
              );
            facing(
              t,
              [
                v(cos(a) * r * 0.91, h, sin(a) * r * 0.91),
                v(cos(b) * r * 0.91, h, sin(b) * r * 0.91),
                v(cos(b) * r * 0.98, h, sin(b) * r * 0.98),
                v(cos(a) * r * 0.98, h, sin(a) * r * 0.98),
              ],
              [0, 1, 0],
            );
          }
        },
        { gloss: 0.3, crease: 0 },
      );
    m.part(
      'gunmetal',
      (t) => {
        for (const y of [0.18, 0.5, 0.82])
          pipe(
            t,
            Array.from({ length: 27 }, (_, i) =>
              v(
                cos((i / 26) * TAU) * r * (1.05 - y * 0.06),
                h * y,
                sin((i / 26) * TAU) * r * (1.05 - y * 0.06),
              ),
            ),
            0.028,
            5,
          );
      },
      shiny,
    );
    m.part('pool', (t) => disc(t, 0, h - 0.16, 0, r * 0.92, 24), { gloss: 1, crease: 0, casts: false });
    // Somebody is having a float in it.
    m.toy(
      {
        name: 'floater',
        kind: 'once',
        secs: 2.4,
        sound: 'splash',
        says: ['He’s testing it. He’s been testing it since May.', 'Backstroke only. It’s drinking water.'],
      },
      () =>
        m.move(
          { k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.04 },
          () =>
            m.move({ k: 'bob', way: [0, 0.03, 0], every: 1.4 }, () =>
              m.at({ at: [r * 0.4, h - 0.16, 0], deg: 60 }, () => {
                m.part(
                  'poppy',
                  (t) =>
                    pipe(
                      t,
                      Array.from({ length: 17 }, (_, i) =>
                        v(cos((i / 16) * TAU) * 0.25, 0.03, sin((i / 16) * TAU) * 0.25),
                      ),
                      0.075,
                      7,
                    ),
                  half,
                );
                m.part(
                  'snow',
                  (t) => {
                    for (let i = 0; i < 4; i++)
                      pipe(
                        t,
                        [
                          v(cos(i * 1.57 - 0.2) * 0.25, 0.03, sin(i * 1.57 - 0.2) * 0.25),
                          v(cos(i * 1.57 + 0.2) * 0.25, 0.03, sin(i * 1.57 + 0.2) * 0.25),
                        ],
                        0.079,
                        7,
                      );
                  },
                  half,
                );
                m.at({ at: [0, -0.06, 0.02], scale: 1.15 }, () => gull(m));
                m.part(
                  'ink',
                  (t) => {
                    for (const s of [-1, 1]) plate(t, s * 0.036, 0.36, -0.06 - 0.07, 0.035, 0.012, 9);
                    rod(t, v(-0.02, 0.365, -0.14), v(0.02, 0.365, -0.14), 0.007, 3);
                  },
                  shiny,
                );
              }),
            ),
          false,
        ),
    );
    m.toy({ name: 'tap', kind: 'once', secs: 1.6, sound: 'water', says: ['Lovely. Notes of trout.'] }, () => {
      m.move({ k: 'flicker', at: [0, 0.36, -r - 0.16], by: 0, rate: 3 }, () =>
        m.part('pool', (t) => pipe(t, [v(0, 0.36, -r - 0.17), v(0, 0.12, -r - 0.17)], 0.035, 7), shiny),
      );
      m.part(
        'brass',
        (t) => {
          pipe(t, [v(0, 0.48, -r * 0.98), v(0, 0.48, -r - 0.13), v(0, 0.38, -r - 0.17)], 0.05, 8);
          rod(t, v(-0.09, 0.58, -r - 0.06), v(0.09, 0.58, -r - 0.06), 0.025, 6);
          rod(t, v(0, 0.48, -r - 0.06), v(0, 0.58, -r - 0.06), 0.025, 6);
        },
        shiny,
      );
    });
    m.part(
      'blue',
      (t) => lathe(t, [p(0, 0), p(0.13, 0), p(0.18, 0.24), p(0.165, 0.24), p(0.14, 0.05)], 12, 0, -r - 0.2),
      shiny,
    );
    m.part(
      'larch',
      (t) => {
        for (const s of [-1, 1])
          rod(t, v(-r * 1.2, 0, -0.3 + s * 0.18), v(-r * 0.94, h + 0.3, -0.3 + s * 0.18), 0.03, 6);
        for (let i = 1; i < 7; i++)
          rod(
            t,
            v(-r * 1.2 + r * 0.26 * (i / 7), (i / 7) * (h + 0.3), -0.48),
            v(-r * 1.2 + r * 0.26 * (i / 7), (i / 7) * (h + 0.3), -0.12),
            0.022,
            5,
          );
      },
      half,
    );
  },
});

/** The trough, from the top of the wheel to the tank. Whatever comes along it, comes along it. */
export const trough = piece({
  id: 'in_riverpump_trough',
  name: 'Trough',
  shelf: 'civic',
  zero: 'middle',
  solid: 'none',
  params: {
    l: size('Length', 2.6, 1.4, 5, 0.1),
    h: size('High end', 2.35, 1.4, 3, 0.05),
    low: size('Low end', 1.85, 1, 2.8, 0.05),
  },
  build(o, m) {
    const [a, b] = [o.l / 2, -o.l / 2];
    const at = (x: number): number => o.low + ((x - b) / o.l) * (o.h - o.low);
    m.part(
      'larch',
      (t) => {
        for (const s of [-1, 1])
          for (const f of [-1, 1])
            facing(
              t,
              [
                v(a, at(a) - 0.03, s * 0.17 + f * 0.015),
                v(b, at(b) - 0.03, s * 0.17 + f * 0.015),
                v(b, at(b) + 0.17, s * 0.21 + f * 0.015),
                v(a, at(a) + 0.17, s * 0.21 + f * 0.015),
              ],
              [0, 0, f],
            );
        for (const s of [-1, 1])
          facing(
            t,
            [
              v(a, at(a) + 0.17, s * 0.21 - 0.02),
              v(b, at(b) + 0.17, s * 0.21 - 0.02),
              v(b, at(b) + 0.17, s * 0.21 + 0.02),
              v(a, at(a) + 0.17, s * 0.21 + 0.02),
            ],
            [0, 1, 0],
          );
        facing(
          t,
          [
            v(a, at(a) - 0.03, -0.19),
            v(b, at(b) - 0.03, -0.19),
            v(b, at(b) - 0.03, 0.19),
            v(a, at(a) - 0.03, 0.19),
          ],
          [0, -1, 0],
        );
        for (const k of [0.15, 0.7])
          for (const s of [-1, 1])
            rod(
              t,
              v(a + (b - a) * k, 0, s * 0.3),
              v(a + (b - a) * k, at(a + (b - a) * k) + 0.05, s * 0.2),
              0.035,
              6,
            );
      },
      { gloss: 0.3, crease: 0 },
    );
    m.part(
      'pool',
      (t) =>
        facing(
          t,
          [
            v(a, at(a) + 0.09, -0.19),
            v(b, at(b) + 0.09, -0.19),
            v(b, at(b) + 0.09, 0.19),
            v(a, at(a) + 0.09, 0.19),
          ],
          [0, 1, 0],
        ),
      { gloss: 1, crease: 0, casts: false },
    );
    m.move(
      { k: 'ride', way: [b - a, at(b) - at(a), 0], every: 5, phase: 0 },
      () => m.at({ at: [a, at(a) + 0.09, 0], deg: 90, scale: 1.5 }, () => good(m, 'boats', 0)),
      false,
    );
    m.move(
      { k: 'ride', way: [b - a, at(b) - at(a), 0], every: 5, phase: 0.5 },
      () =>
        m.part(
          'snow',
          (t) => {
            for (let i = 0; i < 4; i++)
              ball(t, a - i * 0.06, at(a) + 0.095, i % 2 ? 0.08 : -0.06, 0.035, 0.5, 6, 3);
          },
          flat,
        ),
      false,
    );
  },
});

/** The brake: a lever as tall as you are, that nobody has ever needed. */
export const brake = piece({
  id: 'in_riverpump_brake',
  name: 'Brake and cogs',
  shelf: 'work',
  zero: 'middle',
  params: { skin: skin('poppy') },
  build(o, m) {
    m.part(
      'gunmetal',
      (t) => {
        bx(t, 0, 0, 0, 0.9, 0.18, 0.5, 0.04);
        for (const s of [-1, 1]) bx(t, 0.2, 0.14, s * 0.13, 0.12, 0.95, 0.05, 0.015);
      },
      half,
    );
    m.toy(
      {
        name: 'brake',
        kind: 'once',
        secs: 2,
        sound: 'creak',
        says: [
          'That stops it. It’s never been stopped. Where would the duck go?',
          'More of a leaning post, really.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [-0.28, 0.16, 0], by: 0.5, every: 2 }, () => {
          m.part('chrome', (t) => rod(t, v(-0.28, 0.14, 0), v(-0.36, 1.3, 0), 0.035, 7), shiny);
          m.part(
            o.skin,
            (t) => {
              rod(t, v(-0.355, 1.24, 0), v(-0.375, 1.52, 0), 0.052, 8);
              ball(t, -0.376, 1.54, 0, 0.06, 1, 9, 6);
            },
            half,
          );
        });
      },
    );
    m.move({ k: 'spin', axis: [0, 0, 1], at: [0.2, 0.92, 0], rate: 0.1 }, () =>
      m.at({ at: [0.2, 0.92, 0] }, () => cog(m, 'sunflower', 0.4, 12)),
    );
    m.move({ k: 'spin', axis: [0, 0, 1], at: [0.2, 0.32, 0], rate: -0.17 }, () =>
      m.at({ at: [0.2, 0.32, 0.04] }, () => cog(m, 'verdigris', 0.24, 7)),
    );
  },
});

/** Hats, returned by the river. Nobody has ever come for the crown. */
export const hats = piece({
  id: 'in_riverpump_hats',
  name: 'Hats the river gave back',
  shelf: 'walls',
  zero: 'wall',
  params: { n: count('Across', 4, 3, 6) },
  build(o, m) {
    const w = o.n * 0.52;
    m.part(
      'crust',
      (t) => {
        for (const y of [0, 0.62]) {
          bx(t, 0, y - 0.03, -0.15, w + 0.16, 0.04, 0.3, 0.012);
          for (const s of [-1, 1]) bx(t, s * (w / 2 - 0.1), y - 0.16, -0.05, 0.05, 0.14, 0.1, 0.01);
        }
      },
      half,
    );
    const cs: [string, string][] = [
      ['honey', 'tomato'],
      ['ink', 'snow'],
      ['coral', 'sunflower'],
      ['verdigris', 'cream2'],
      ['plum', 'gold'],
      ['pool', 'poppy'],
    ];
    let k = 0;
    for (const y of [0.01, 0.63])
      for (let i = 0; i < o.n; i++, k++) {
        const x = ((o.n - 1) / 2 - i) * 0.52;
        if (k === o.n + 1) {
          m.toy(
            {
              name: 'a crown',
              kind: 'once',
              secs: 1.2,
              sound: 'chime',
              says: [
                'Size seven and a half. If you’re the king, it’s here.',
                'We put it on the duck once. She got ideas.',
              ],
            },
            () =>
              m.move({ k: 'bob', way: [0, 0.12, 0], every: 0.6 }, () =>
                m.at({ at: [x, y, -0.16], scale: 2 }, () => good(m, 'crowns', 0)),
              ),
          );
        } else if (k % 5 === 3) m.at({ at: [x, y, -0.16], scale: 1.9 }, () => good(m, 'hats', k));
        else hat(m, x, y, -0.17, 0.95 + speck(k, 2) * 0.2, cs[k % 6]![0], cs[k % 6]![1]);
        m.part('paper', (t) => bx(t, x + 0.12, y - 0.02, -0.306, 0.1, 0.055, 0.008, 0.002), flat);
      }
  },
});

/** An angler, in a hole in the floor. He hasn't caught anything. It all goes up the wheel. */
export const angler = piece({
  id: 'in_riverpump_angler',
  name: 'A hole for fishing',
  shelf: 'fun',
  zero: 'middle',
  solid: 'none',
  params: { r: size('Size', 0.6, 0.4, 1, 0.05) },
  build(o, m) {
    const r = o.r;
    m.part('pool', (t) => disc(t, 0, 0.016, 0, r, 20), { gloss: 1, crease: 0, casts: false });
    m.part(
      'crust',
      (t) =>
        pipe(
          t,
          Array.from({ length: 23 }, (_, i) => v(cos((i / 22) * TAU) * r, 0.03, sin((i / 22) * TAU) * r)),
          0.055,
          6,
        ),
      half,
    );
    m.part(
      'larch',
      (t) => {
        drum(t, r + 0.55, 0.05, 0.42, 0.48, 0.21, 14, 0.02);
        for (let i = 0; i < 3; i++)
          rod(
            t,
            v(r + 0.55 + cos(i * 2.094) * 0.1, 0.43, 0.05 + sin(i * 2.094) * 0.1),
            v(r + 0.55 + cos(i * 2.094) * 0.19, 0, 0.05 + sin(i * 2.094) * 0.19),
            0.024,
            5,
          );
      },
      half,
    );
    m.toy(
      {
        name: 'fishing rod',
        kind: 'once',
        secs: 9.4,
        sound: 'splash',
        then: [
          ['whirr', 0.4],
          ['splash', 1.9, 3],
          ['whirr', 2.5, 3],
          ['ring', 3.0],
          ['splash', 4.0, 3],
          ['whirr', 4.6, -4],
          ['bubbles', 4.9],
          ['splash', 5.4, -5],
          ['toot', 6.6],
          ['splash', 8.7, -3],
        ],
        says: [
          '“Caught anything?” said the fish.',
          'A boot. A telephone. And… oh. Good morning.',
          'It’s for you. It’s the river.',
          'He threw it back. The fish threw him back as well.',
        ],
      },
      () => {
        // What is on the hook: his other boot, somebody's telephone, and somebody with a rod of his own.
        const lands = (after: number, lasts: number, up: number, make: () => void) =>
          m.cue({ after, lasts }, () =>
            m.move({ k: 'show', at: [-r * 0.1, 0, 0], flat: true }, () =>
              m.move({ k: 'open', way: [0, up, 0], time: 0.5 }, () =>
                m.at({ at: [-r * 0.1, 0.02 - up, 0] }, make),
              ),
            ),
          );
        m.far(() => {
          lands(0.5, 1.5, 0.75, () => {
            m.part(
              'leaf',
              (t) => {
                pipe(t, [v(0, 0.98, 0.02), v(0, 0.84, 0.02), v(0, 0.76, 0)], [0.1, 0.095, 0.1], 10);
                egg(t, 0, 0.75, -0.11, 0.1, 0.075, 0.19, 11, 6);
              },
              shiny,
            );
            m.part('ink', (t) => bx(t, 0, 0.66, -0.07, 0.19, 0.035, 0.38, 0.012));
          });
          lands(2.6, 1.5, 0.75, () => {
            m.part(
              'tomato',
              (t) => {
                lathe(t, [p(0.17, 0.72), p(0.16, 0.77), p(0.09, 0.9), p(0, 0.92)], 12);
                pipe(
                  t,
                  bend([-0.19, 0.9, 0], [0, 1.04, 0], [0.19, 0.9, 0], 6),
                  [0.06, 0.035, 0.03, 0.03, 0.03, 0.035, 0.06],
                  7,
                );
              },
              shiny,
            );
            m.part('snow', (t) => egg(t, 0, 0.82, -0.11, 0.07, 0.07, 0.03, 12, 5), shiny);
          });
          lands(4.8, 4.0, 1.15, () => {
            m.at({ at: [0, 0.75, 0], deg: 8 }, () => {
              m.part(
                'salmon',
                (t) => {
                  egg(t, 0, 0, 0, 0.3, 0.52, 0.25, 16, 10);
                  for (const q of [-1, 1]) egg(t, q * 0.32, -0.06, -0.06, 0.14, 0.07, 0.05, 9, 5);
                },
                { gloss: 0.9 },
              );
              m.part('cream', (t) => egg(t, 0, -0.12, -0.1, 0.2, 0.36, 0.18, 12, 7), { gloss: 0.6 });
              eyes(m, 0.2, -0.2, 0.13, 0.075);
              m.part(
                'poppy',
                (t) => pipe(t, bend([-0.08, 0.04, -0.25], [0, 0.0, -0.28], [0.08, 0.04, -0.25], 5), 0.022, 6),
                shiny,
              );
              m.at({ at: [0, 0.47, 0], tip: -8 }, () => hat(m, 0, 0, 0, 0.75, 'butter', 'blue'));
              // His own. He's been at it all morning, on the other side.
              m.part(
                'oak',
                (t) =>
                  pipe(
                    t,
                    [v(-0.42, -0.1, -0.12), v(-0.62, 0.5, -0.2), v(-0.95, 0.78, -0.28)],
                    [0.024, 0.018, 0.01],
                    6,
                  ),
                half,
              );
              m.part('ink', (t) => rod(t, v(-0.95, 0.78, -0.28), v(-0.95, -0.35, -0.28), 0.006, 3), {
                casts: false,
              });
            });
          });
          for (const [i, at] of [0.5, 2.0, 2.6, 4.1, 4.8, 4.95, 8.7].entries())
            for (let k = 0; k < 5; k++)
              m.passes(
                [cos(k * 1.257 + i) * r * 0.9, 0, sin(k * 1.257 + i) * r * 0.9],
                () => m.part('pool', (t) => ball(t, -r * 0.1, 0.03, 0, 0.06, 1, 6, 4), shiny),
                { after: at, lasts: 0.5, up: 0.45 },
              );
        });
        m.part(
          'oak',
          (t) =>
            pipe(
              t,
              [v(r + 0.3, 0.02, -0.12), v(r + 0.1, 0.72, -0.06), v(-r * 0.1, 1.5, 0)],
              [0.026, 0.02, 0.01],
              6,
            ),
          half,
        );
        m.part('ink', (t) => rod(t, v(-r * 0.1, 1.5, 0), v(-r * 0.15, 0.1, 0), 0.005, 3), flat);
        m.move({ k: 'bob', way: [0, 0.32, 0], every: 0.9 }, () => {
          m.part('poppy', (t) => egg(t, -r * 0.15, 0.09, 0, 0.055, 0.045, 0.055, 9, 5), shiny);
          m.part('snow', (t) => egg(t, -r * 0.15, 0.055, 0, 0.05, 0.03, 0.05, 9, 4), half);
        });
      },
    );
    m.place([r + 0.55, 0.48, 0.05], 'rest', 'sit', -90);
    m.solid(r + 0.33, r + 0.77, -0.17, 0.27, 0.5);
    m.at({ at: [r + 0.55, 0, -0.62], scale: 1.7 }, () => good(m, 'fish', 1));
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'riverpump',
  name: 'Bucket wheel pier',
  w: 10.2,
  d: 7,
  h: 3.7,
  floor: 'boards',
  paper: 'half',
  paint: {
    floor: 'birch',
    floor2: 'larch',
    wall: 'ivory',
    wall2: 'blue',
    trim: 'snow',
    one: 'blue',
    two: 'sunflower',
    three: 'poppy',
    wood: 'crust',
    metal: 'gunmetal',
  },
  says: [
    'Water. Water. Fish! Water. Morning, duck.',
    'If you’ve lost a hat upstream, it’ll be along.',
    'The river goes up, has a look round, and goes down again.',
    'Creak, splosh. Creak, splosh. It’s got a good beat.',
    'Don’t get in a bucket. Colin got in a bucket.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 1.4, w: 1.3, h: 2.3, c: 'blue' },
    { kind: 'window', wall: 'back', along: 0.6, w: 2.8, h: 1.7, up: 1.35 },
    { kind: 'window', wall: 'left', along: 0.8, w: 1.7, h: 1.5, up: 1.3 },
    { kind: 'window', wall: 'left', along: -1.7, w: 1.7, h: 1.5, up: 1.3 },
    { kind: 'window', wall: 'front', along: -2.9, w: 2, h: 1.5, up: 1.1 },
  ],
  pieces: [
    { p: 'in_riverpump_wheel', at: [0.9, 0, 1.15], o: { r: 1.8, n: 8, secs: 20 } },
    { p: 'in_riverpump_trough', at: [-1.85, 0, 1.15], o: { l: 2.0, h: 2.35, low: 1.85 } },
    { p: 'in_riverpump_tank', at: [-3.75, 0, 1.6], deg: -24, o: { r: 1.0, h: 1.7 } },
    { p: 'in_riverpump_brake', at: [4.1, 0, 1.6], deg: 26 },
    { p: 'in_riverpump_hats', wall: ['back', -3.55, 2.35], o: { n: 4 } },
    { p: 'in_riverpump_angler', at: [2.4, 0, -1.9], o: { r: 0.62 } },
    { p: 'in_armchair', at: [-3.7, 0, -1.3], deg: -62, o: { skin: 'blue', pillow: 'sunflower' } },
    { p: 'in_floor_lamp', at: [-4.5, 0, -0.35], o: { skin: 'sunflower', kind: 'shade' } },
    { p: 'in_side_table', at: [-3.4, 0, -2.4], o: { on: 'tea' } },
    { p: 'in_pegs', wall: ['right', 0.2, 1.55], o: { n: 3, of: 'coats', boots: true } },
    { p: 'in_pendant', at: [4.3, 0, -1.6], o: { skin: 'one', drop: 0.6, power: 1.4 } },
    { p: 'in_pendant', at: [-1.3, 0, -2.6], o: { skin: 'one', drop: 0.6, power: 1.4 } },
  ],
};
export default room;
