import { good } from '../../../kit/shelves/insideGoods';
import { count, piece, size, skin } from '../../../../inside/furniture';
import { speck } from '../../../../inside/shell';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  drum,
  facing,
  hoop,
  lathe,
  p,
  pipe,
  sin,
  v,
} from '../../../../inside/shapes';
import { TAU, bx, canary, chip, egg, flat, goose, half, lit, plate, rod, shiny } from './_town';

/** The gem mine: a cart that goes round behind the rock and comes back with somebody else in it. */

/** A lump of rock: rings of corners, no two the same, darker below. */
function rock(t: number[], x: number, z: number, r: number, h: number, seed: number, k = 1, n = 9): void {
  const at = (j: number, i: number): [number, number, number] => {
    const u = [1, 0.96, 0.72, 0.4][j]!;
    const y = [0, 0.28, 0.72, 1][j]! * h;
    const a = ((i % n) / n) * TAU + seed;
    const q = r * u * (0.84 + speck(i % n, seed * 7 + j) * 0.3);
    return v(x + cos(a) * q, y * (0.92 + speck(i % n, seed * 5 + j) * 0.16), z + sin(a) * q * k);
  };
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) / n) * TAU + seed;
      facing(t, [at(j, i), at(j, i + 1), at(j + 1, i + 1), at(j + 1, i)], [cos(a), 0.4, sin(a)]);
    }
  facing(
    t,
    Array.from({ length: n }, (_, i) => at(3, i)),
    [0, 1, 0],
  );
}

/** A crystal: six sides and a point, standing out of the rock however it liked. */
function gem(t: number[], r: number, h: number): void {
  lathe(t, [p(r * 0.8, -0.05), p(r, h * 0.2), p(r * 0.92, h * 0.68), p(0, h)], 6);
}

/** The mole. Velvet, small glasses, enormous hands. He has a season ticket. */
function mole(m: RoomMaker, hat?: string): void {
  m.part(
    'ink+',
    (t) => {
      egg(t, 0, 0.24, 0, 0.17, 0.25, 0.16, 12, 8);
      egg(t, 0, 0.5, -0.03, 0.14, 0.13, 0.14, 12, 7);
    },
    { gloss: 0.15 },
  );
  m.part(
    'blush',
    (t) => {
      egg(t, 0, 0.48, -0.18, 0.05, 0.045, 0.08, 9, 5);
      for (const s of [-1, 1]) {
        egg(t, s * 0.18, 0.27, -0.12, 0.055, 0.075, 0.03, 8, 5);
        for (let i = -1; i <= 1; i++)
          rod(t, v(s * 0.18 + i * 0.03, 0.32, -0.13), v(s * 0.18 + i * 0.045, 0.37, -0.15), 0.013, 4);
        egg(t, s * 0.08, 0.02, -0.1, 0.06, 0.025, 0.09, 8, 4);
      }
    },
    half,
  );
  m.part('poppy', (t) => ball(t, 0, 0.485, -0.262, 0.024, 1, 7, 4), shiny);
  m.part(
    'gold',
    (t) => {
      for (const s of [-1, 1])
        pipe(
          t,
          Array.from({ length: 11 }, (_, i) =>
            v(s * 0.055 + cos((i / 10) * TAU) * 0.04, 0.545 + sin((i / 10) * TAU) * 0.04, -0.158),
          ),
          0.008,
          4,
        );
      rod(t, v(-0.015, 0.55, -0.162), v(0.015, 0.55, -0.162), 0.007, 3);
    },
    shiny,
  );
  m.part(
    'snow',
    (t) => {
      for (const s of [-1, 1]) plate(t, s * 0.055, 0.545, -0.15, 0.036, 0.004, 9);
    },
    flat,
  );
  m.part(
    'ink',
    (t) => {
      for (const s of [-1, 1])
        pipe(
          t,
          bend(
            [s * 0.055 - 0.02, 0.548, -0.158],
            [s * 0.055, 0.535, -0.16],
            [s * 0.055 + 0.02, 0.548, -0.158],
            3,
          ),
          0.005,
          3,
        );
    },
    flat,
  );
  if (hat) helmet(m, 0, 0.59, -0.02, 0.135, hat);
}

/** A miner's hat with its lamp lit. */
function helmet(m: RoomMaker, x: number, y: number, z: number, r: number, c: string): void {
  m.part(
    c,
    (t) => {
      lathe(
        t,
        [
          p(r * 1.25, y - 0.01),
          p(r * 1.25, y + 0.01),
          p(r, y + 0.02),
          p(r * 0.72, y + r * 0.62),
          p(0, y + r * 0.8),
        ],
        13,
        x,
        z,
      );
    },
    shiny,
  );
  m.part('bulb', (t) => plate(t, x, y + r * 0.34, z - r * 0.86, r * 0.3, 0.04, 10), lit);
}

/** The rock in the middle, the rails round it, and three carts. You only ever see two of them. */
export const roundabout = piece({
  id: 'in_oremine_roundabout',
  name: 'Carts round the crag',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How far round', 2.25, 1.6, 3.2, 0.05), secs: size('Seconds to go round', 18, 8, 40, 1) },
  build(o, m) {
    const R = o.r;
    const y = 0.16;
    // The bed, the sleepers, the rails.
    m.part(
      'stone',
      (t) => {
        const n = 36;
        for (let i = 0; i < n; i++) {
          const [a, b] = [(i / n) * TAU, ((i + 1) / n) * TAU];
          const [r0, r1] = [R - 0.42, R + 0.42];
          facing(
            t,
            [
              v(cos(a) * r0, 0.05, sin(a) * r0),
              v(cos(b) * r0, 0.05, sin(b) * r0),
              v(cos(b) * r1, 0.05, sin(b) * r1),
              v(cos(a) * r1, 0.05, sin(a) * r1),
            ],
            [0, 1, 0],
          );
          facing(
            t,
            [
              v(cos(a) * r1, 0.05, sin(a) * r1),
              v(cos(b) * r1, 0.05, sin(b) * r1),
              v(cos(b) * (r1 + 0.06), 0, sin(b) * (r1 + 0.06)),
              v(cos(a) * (r1 + 0.06), 0, sin(a) * (r1 + 0.06)),
            ],
            [cos(a), 0.5, sin(a)],
          );
        }
      },
      { gloss: 0.1, casts: false },
    );
    m.part(
      'crust',
      (t) => {
        for (let i = 0; i < 26; i++) {
          const a = (i / 26) * TAU;
          const [c, s] = [cos(a), sin(a)];
          facing(
            t,
            [
              v(c * (R - 0.36) - s * 0.06, 0.085, s * (R - 0.36) + c * 0.06),
              v(c * (R + 0.36) - s * 0.06, 0.085, s * (R + 0.36) + c * 0.06),
              v(c * (R + 0.36) + s * 0.06, 0.085, s * (R + 0.36) - c * 0.06),
              v(c * (R - 0.36) + s * 0.06, 0.085, s * (R - 0.36) - c * 0.06),
            ],
            [0, 1, 0],
          );
        }
      },
      flat,
    );
    m.part(
      'steel',
      (t) => {
        for (const q of [R - 0.22, R + 0.22]) hoop(t, 0, 0.115, 0, q, 0.03, 40, 5);
      },
      shiny,
    );
    // The crag.
    m.part(
      'slate',
      (t) => {
        rock(t, 0, 0.1, R - 0.62, 2.35, 1, 0.92, 11);
        rock(t, 0.75, -0.55, 0.62, 1.05, 2);
        rock(t, -0.85, -0.35, 0.58, 1.35, 3);
      },
      { gloss: 0.15, crease: 0 },
    );
    m.part(
      'slate+',
      (t) => {
        rock(t, 0.1, -0.95, 0.42, 0.6, 4, 1, 7);
        rock(t, -0.35, 0.75, 0.7, 1.7, 5);
      },
      { gloss: 0.15, crease: 0 },
    );
    m.solidRound(0, 0, R - 0.46, 2);
    const scene: [number, number, number, number, number, string, string, number][] = [
      [0.62, 0.95, -1.12, -22, 0.8, 'neonpink', 'pink', 0],
      [-0.72, 1.0, -1.02, 24, 0.72, 'neonblue', 'blue', 4],
      [0.05, 1.75, -0.85, -3, 0.85, 'neonyellow', 'yellow', 7],
    ];
    for (const [x, gy, z, tip, k, c, name, note] of scene) {
      m.at({ at: [x, gy, z], tip, lean: -24 }, () => {
        for (const [dx, t1, r, l] of [
          [0.17, -24, 0.13, 0.62],
          [-0.17, 26, 0.117, 0.5],
        ] as const)
          m.at({ at: [dx * k, 0, 0.02], tip: t1 }, () =>
            m.part(c, (t) => gem(t, r * k, l * k), { glow: 0.6, crease: 0, gloss: 1 }),
          );
      });
      m.lamp([x, gy + 0.25, z - 0.6], c, 0.5, 2.6);
      m.toy(
        {
          name: `${name} crystal`,
          kind: 'once',
          secs: 2,
          sound: 'chime',
          note,
          says: note === 7 ? ['It hums when you’re not listening. So, now.'] : [],
        },
        () => {
          m.at({ at: [x, gy, z], tip, lean: -24 }, () =>
            m.part(c, (t) => gem(t, 0.22 * k, k), { glow: 0.8, crease: 0, gloss: 1 }),
          );
          m.move({ k: 'flicker', at: [x, gy + 0.3, z], by: 0, rate: 0.9, rise: 0.5 }, () =>
            m.part(
              'snow',
              (t) => {
                for (let i = 0; i < 5; i++)
                  ball(
                    t,
                    x + cos(i * 2.4) * 0.28,
                    gy + 0.3 + (i % 3) * 0.2,
                    z - 0.2 + sin(i * 2.4) * 0.12,
                    0.028,
                    1,
                    5,
                    3,
                  );
              },
              lit,
            ),
          );
          m.lamp([x, gy + 0.25, z - 0.6], c, 0.6, 3);
        },
      );
    }
    // Three carts, a third of a turn apart. The back third is behind the rock.
    m.toy(
      {
        name: 'carts',
        on: true,
        sound: 'belt',
        says: [
          'Went round the back a canary. Came out a mole.',
          'We’ve stopped asking what happens round the back.',
          'Next one’s got a goose in it. There’s always a goose.',
        ],
      },
      () => {
        const cart = (a: number, c: string, who: () => void): void =>
          m.at({ at: [cos(a) * R, y, sin(a) * R], deg: 180 - (a * 180) / Math.PI }, () => {
            m.part(
              c,
              (t) => {
                for (const s of [-1, 1])
                  facing(
                    t,
                    [
                      v(s * 0.2, 0.16, -0.32),
                      v(s * 0.2, 0.16, 0.32),
                      v(s * 0.3, 0.52, 0.42),
                      v(s * 0.3, 0.52, -0.42),
                    ],
                    [s, -0.2, 0],
                  );
                for (const s of [-1, 1])
                  facing(
                    t,
                    [
                      v(-0.2, 0.16, s * 0.32),
                      v(0.2, 0.16, s * 0.32),
                      v(0.3, 0.52, s * 0.42),
                      v(-0.3, 0.52, s * 0.42),
                    ],
                    [0, -0.2, s],
                  );
                facing(
                  t,
                  [v(-0.2, 0.16, -0.32), v(0.2, 0.16, -0.32), v(0.2, 0.16, 0.32), v(-0.2, 0.16, 0.32)],
                  [0, -1, 0],
                );
                for (const s of [-1, 1])
                  facing(
                    t,
                    [
                      v(s * 0.17, 0.2, -0.29),
                      v(s * 0.17, 0.2, 0.29),
                      v(s * 0.27, 0.51, 0.39),
                      v(s * 0.27, 0.51, -0.39),
                    ],
                    [-s, 0.2, 0],
                  );
                for (const s of [-1, 1])
                  facing(
                    t,
                    [
                      v(-0.17, 0.2, s * 0.29),
                      v(0.17, 0.2, s * 0.29),
                      v(0.27, 0.51, s * 0.39),
                      v(-0.27, 0.51, s * 0.39),
                    ],
                    [0, 0.2, -s],
                  );
              },
              half,
            );
            m.part(
              'ink',
              (t) =>
                facing(
                  t,
                  [v(-0.24, 0.42, -0.36), v(0.24, 0.42, -0.36), v(0.24, 0.42, 0.36), v(-0.24, 0.42, 0.36)],
                  [0, 1, 0],
                ),
              flat,
            );
            m.part(
              'gold',
              (t) => {
                const q = [
                  v(-0.3, 0.53, -0.42),
                  v(0.3, 0.53, -0.42),
                  v(0.3, 0.53, 0.42),
                  v(-0.3, 0.53, 0.42),
                  v(-0.3, 0.53, -0.42),
                ];
                for (let i = 0; i < 4; i++) rod(t, q[i]!, q[i + 1]!, 0.03, 6);
              },
              shiny,
            );
            m.part(
              'gunmetal',
              (t) => {
                for (const s of [-1, 1])
                  for (const z of [-0.2, 0.2]) pipe(t, [v(s * 0.19, 0.07, z), v(s * 0.26, 0.07, z)], 0.1, 10);
              },
              shiny,
            );
            m.at({ at: [0, 0.4, 0] }, who);
          });
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 1 / o.secs }, () => {
          cart(-1.35, 'tomato', () => {
            m.at({ at: [0, 0, 0], scale: 2.1 }, () => canary(m, { scarf: 'tomato' }));
            helmet(m, 0, 0.43, -0.05, 0.12, 'sunflower');
          });
          cart(-1.35 + TAU / 3, 'verdigris', () => {
            mole(m, 'tomato');
            // With the paper.
            m.part(
              'paper',
              (t) => {
                for (const s of [-1, 1])
                  facing(
                    t,
                    [v(0, 0.12, -0.3), v(s * 0.22, 0.14, -0.24), v(s * 0.22, 0.4, -0.24), v(0, 0.38, -0.3)],
                    [0, 0, -1],
                  );
              },
              flat,
            );
            m.part(
              'ink',
              (t) => {
                for (let i = 0; i < 4; i++)
                  facing(
                    t,
                    [
                      v(0.03, 0.17 + i * 0.05, -0.298),
                      v(0.19, 0.18 + i * 0.05, -0.256),
                      v(0.19, 0.195 + i * 0.05, -0.256),
                      v(0.03, 0.185 + i * 0.05, -0.298),
                    ],
                    [0, 0, -1],
                  );
              },
              flat,
            );
          });
          cart(-1.35 + (TAU * 2) / 3, 'plum', () =>
            m.at({ at: [0, -0.02, 0], scale: 1.1 }, () => goose(m, true)),
          );
        });
      },
    );
    m.place([R * 0.55, 0, -R - 0.95], 'work', 'stand', 180);
  },
});

/** Crystals growing up a wall, or out of the floor. Tap one and it sings. */
export const crystals = piece({
  id: 'in_oremine_crystals',
  name: 'Singing crystals',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {
    s: size('Size', 1, 0.5, 2, 0.05),
    c: skin('neonpink'),
    note: count('Note', 0, 0, 12),
    n: count('How many', 5, 3, 8),
  },
  build(o, m) {
    const k = o.s;
    m.part('slate', (t) => rock(t, 0, 0, 0.5 * k, 0.3 * k, o.note + 1, 1, 8), { gloss: 0.15, crease: 0 });
    // The small ones glow all night. The big one wakes when it is spoken to.
    for (let i = 1; i < o.n; i++) {
      const a = i * 2.4;
      const q = (0.17 + i * 0.03) * k;
      m.at({ at: [cos(a) * q, 0.2 * k, sin(a) * q], tip: -cos(a) * 26, lean: sin(a) * 24 }, () =>
        m.part(o.c, (t) => gem(t, 0.1 * k, (0.75 - i * 0.05) * k), { glow: 0.6, gloss: 1, crease: 0 }),
      );
    }
    m.lamp([0, 0.6 * k, -0.6 * k], o.c, 0.6 * k, 3);
    m.toy({ name: 'crystal', kind: 'once', secs: 1.8, sound: 'chime', note: o.note, says: [] }, () => {
      m.at({ at: [0, 0.2 * k, 0], tip: -3 }, () =>
        m.part(o.c, (t) => gem(t, 0.16 * k, 1.25 * k), { glow: 0.8, gloss: 1, crease: 0 }),
      );
      m.move({ k: 'flicker', at: [0, 0.9 * k, 0], by: 0, rate: 0.9, rise: 0.4 }, () =>
        m.part(
          'snow',
          (t) => {
            for (let i = 0; i < 6; i++)
              ball(
                t,
                cos(i * 2.4) * 0.35 * k,
                (0.7 + (i % 3) * 0.3) * k,
                sin(i * 2.4) * 0.35 * k,
                0.03,
                1,
                5,
                3,
              );
          },
          lit,
        ),
      );
      m.lamp([0, 0.8 * k, -0.4 * k], o.c, 0.8 * k, 3.4);
    });
  },
});

/** The winding gear from the tower upstairs: gold wheel, red legs, and a bucket with the sandwiches coming down. */
export const winder = piece({
  id: 'in_oremine_winder',
  name: 'Winding wheel',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 3, 2.2, 3.6, 0.1) },
  build(o, m) {
    const h = o.h;
    const r = 0.52;
    const y = h - r - 0.1;
    m.part(
      'tomato',
      (t) => {
        for (const z of [-0.26, 0.26]) {
          rod(t, v(-0.75, 0, z), v(-0.06, y, z), 0.06, 7);
          rod(t, v(0.75, 0, z), v(0.06, y, z), 0.06, 7);
          rod(t, v(-0.5, h * 0.27, z), v(0.5, h * 0.27, z), 0.045, 6);
        }
        rod(t, v(0, y, -0.32), v(0, y, 0.32), 0.06, 8);
      },
      half,
    );
    m.toy(
      {
        name: 'winding wheel',
        on: true,
        sound: 'creak',
        says: [
          'Lunch is coming down. Lunch is going up. That’s the trouble with ropes.',
          'Third floor: gems, gravel, more gravel.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, y, 0], by: 2.2, every: 8 }, () =>
          m.part(
            'gold',
            (t) => {
              for (const q of [r, r * 0.86])
                pipe(
                  t,
                  Array.from({ length: 25 }, (_, i) =>
                    v(cos((i / 24) * TAU) * q, y + sin((i / 24) * TAU) * q, 0),
                  ),
                  0.04,
                  6,
                );
              for (let i = 0; i < 6; i++)
                rod(t, v(0, y, 0), v(cos((i / 6) * TAU) * r, y + sin((i / 6) * TAU) * r, 0), 0.026, 5);
              pipe(t, [v(0, y, -0.09), v(0, y, 0.09)], 0.12, 12);
            },
            shiny,
          ),
        );
        m.move({ k: 'bob', way: [0, h * 0.42, 0], every: 8 }, () => {
          m.part(
            'crust',
            (t) => {
              drum(t, r, 0, 0.12, 0.42, 0.2, 14, 0.02, 0.24);
              pipe(t, [v(r - 0.22, 0.42, 0), v(r, 0.72, 0), v(r + 0.22, 0.42, 0)], 0.014, 4);
            },
            { gloss: 0.1 },
          );
          m.part(
            'tomato',
            (t) => {
              for (let i = 0; i < 4; i++)
                for (let j = 0; j < 4; j++)
                  if ((i + j) % 2)
                    facing(
                      t,
                      [
                        v(r - 0.2 + i * 0.1, 0.44, -0.2 + j * 0.1),
                        v(r - 0.1 + i * 0.1, 0.44, -0.2 + j * 0.1),
                        v(r - 0.1 + i * 0.1, 0.44, -0.1 + j * 0.1),
                        v(r - 0.2 + i * 0.1, 0.44, -0.1 + j * 0.1),
                      ],
                      [0, 1, 0],
                    );
            },
            flat,
          );
          m.at({ at: [r + 0.02, 0.4, 0], scale: 1.5 }, () => good(m, 'bread', 0));
          m.part('oat', (t) => rod(t, v(r, 0.72, 0), v(r, y - h * 0.42, 0), 0.014, 4), flat);
        });
      },
    );
    m.part('oat', (t) => rod(t, v(r, y - 0.05, 0), v(r, y - h * 0.3, 0), 0.0145, 4), flat);
    m.solid(-0.8, 0.8, -0.32, 0.32, 2);
  },
});

/** The gate, and the mole at it, holding up the queue while he finds his season ticket. */
export const gate = piece({
  id: 'in_oremine_gate',
  name: 'Turnstile, with a mole',
  shelf: 'civic',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    m.part(
      'verdigris',
      (t) => {
        bx(t, 0.42, 0, 0, 0.34, 0.95, 0.72, 0.06);
        bx(t, 0.42, 0.93, 0, 0.4, 0.07, 0.78, 0.03);
      },
      half,
    );
    m.part(
      'sunflower',
      (t) => {
        board(t, [p(0.3, 0.55), p(0.54, 0.55), p(0.54, 0.72), p(0.3, 0.72)], -0.38, 0.02, 0.006);
      },
      half,
    );
    m.toy(
      {
        name: 'turnstile',
        kind: 'once',
        secs: 1.5,
        sound: 'type',
        says: [
          'He’s got a season ticket. The season’s spring. 1987.',
          'Mind the doors. There aren’t any. Mind them anyway.',
          'He says the tunnel to the sweet shop is staff only.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [1, 0, 0], at: [0.2, 0.72, 0], rate: 0.222 }, () =>
          m.part(
            'chrome',
            (t) => {
              for (let i = 0; i < 3; i++)
                rod(
                  t,
                  v(0.22, 0.72, 0),
                  v(-0.18, 0.72 + sin(i * 2.094 + 1.0) * 0.36, cos(i * 2.094 + 1.0) * 0.36),
                  0.028,
                  6,
                );
              pipe(t, [v(0.16, 0.72, 0), v(0.27, 0.72, 0)], 0.08, 10);
            },
            shiny,
          ),
        );
        m.move({ k: 'bob', way: [0, 0.09, 0], every: 0.5 }, () =>
          m.at({ at: [-0.18, 0, -0.62], deg: -14, scale: 1.45 }, () => {
            mole(m, 'sunflower');
            m.at({ at: [-0.21, 0.38, -0.17], tip: 10 }, () => {
              m.part('coral', (t) => bx(t, 0, 0, 0, 0.2, 0.13, 0.012, 0.004), flat);
              m.part(
                'snow',
                (t) => {
                  chip(t, 0, 0.09, -0.008, 0.15, 0.018);
                  chip(t, 0.05, 0.02, -0.008, 0.055, 0.055);
                },
                flat,
              );
            });
          }),
        );
      },
    );
    m.solid(0.24, 0.62, -0.38, 0.38, 1);
    m.solid(-0.45, 0.1, -0.9, -0.35, 0.8);
  },
});

/** Timber props, leaning in to hold the roof up, or up to hold each other. A lantern on each. */
export const props = piece({
  id: 'in_oremine_props',
  name: 'Props and lanterns',
  shelf: 'walls',
  zero: 'wall',
  solid: 'none',
  params: { w: size('Width', 3, 1.4, 6, 0.1), h: size('Height', 3, 2, 4, 0.1), skin: skin('crust') },
  build(o, m) {
    const [w, h] = [o.w, o.h];
    m.part(
      o.skin,
      (t) => {
        for (const s of [-1, 1])
          rod(t, v(s * (w / 2), -h / 2, -0.1), v(s * (w / 2 - 0.12), h / 2 - 0.12, -0.16), 0.1, 8);
        rod(t, v(-w / 2 - 0.12, h / 2 - 0.08, -0.16), v(w / 2 + 0.12, h / 2 - 0.02, -0.16), 0.11, 8);
        for (const s of [-1, 1])
          rod(
            t,
            v(s * (w / 2 - 0.12), h / 2 - 0.65, -0.14),
            v(s * (w / 2 - 0.6), h / 2 - 0.1, -0.16),
            0.06,
            6,
          );
      },
      { gloss: 0.1 },
    );
    m.toy(
      { name: 'lantern', on: true, sound: 'click', says: ['Leave one on. For the spiders. They read.'] },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, h / 2 - 0.12, 0], by: 0.07, every: 2.6 }, () => {
          m.part('bulb', (t) => egg(t, 0, h / 2 - 0.52, -0.3, 0.075, 0.1, 0.075, 9, 6), lit);
          m.part(
            'tomato',
            (t) => {
              drum(t, 0, -0.3, h / 2 - 0.68, h / 2 - 0.62, 0.13, 12, 0.01);
              lathe(t, [p(0.13, h / 2 - 0.4), p(0.05, h / 2 - 0.32), p(0, h / 2 - 0.31)], 12, 0, -0.3);
              pipe(t, [v(0, h / 2 - 0.32, -0.3), v(0, h / 2 - 0.12, -0.16)], 0.012, 4);
            },
            half,
          );
          m.part('ice', (t) => drum(t, 0, -0.3, h / 2 - 0.62, h / 2 - 0.4, 0.11, 12, 0.01), {
            clear: true,
            gloss: 1,
          });
        });
        m.lamp([0, h / 2 - 0.6, -0.8], 'bulb', 1.1, 5);
      },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'oremine',
  name: 'Gem mine',
  w: 10.8,
  d: 8.2,
  h: 3.6,
  shape: 'eight',
  dim: 0.3,
  floor: 'stone',
  paper: 'bricks',
  paint: {
    floor: 'mauve',
    floor2: 'dusk',
    wall: 'plum',
    wall2: 'navy',
    trim: 'crust',
    one: 'tomato',
    two: 'sunflower',
    three: 'verdigris',
    wood: 'crust',
    metal: 'gunmetal',
  },
  says: [
    'Careful, that’s precious. That’s gravel. That’s precious.',
    'I came down for one shift in the spring. Is it still spring?',
    'If it glows, say hello. If it says hello, come and get me.',
    'The canary’s the boss. The mole’s the boss’s boss.',
    'Sandwiches at one. Mind the rope.',
  ],
  openings: [{ kind: 'arch', wall: 0, along: 0, w: 1.9, h: 2.5, c: 'crust' }],
  pieces: [
    { p: 'in_oremine_roundabout', at: [0.2, 0, 0.35], o: { r: 2.25, secs: 18 } },
    { p: 'in_oremine_winder', at: [-3.6, 0, 1.7], deg: -40, o: { h: 3.1 } },
    { p: 'in_oremine_gate', at: [3.35, 0, -2.2], deg: 24 },
    { p: 'in_oremine_crystals', at: [4.2, 0, 1.2], o: { s: 1.25, c: 'neongreen', note: 2, n: 6 } },
    { p: 'in_oremine_crystals', at: [-4.5, 0, -0.4], o: { s: 1, c: 'neonblue', note: 9, n: 5 } },
    { p: 'in_oremine_crystals', at: [2.6, 0, 3.1], o: { s: 1.1, c: 'neonpink', note: 5, n: 5 } },
    { p: 'in_oremine_props', wall: [4, 0, 1.75], o: { w: 3.2, h: 3.3 } },
    { p: 'in_oremine_props', wall: [6, 0, 1.75], o: { w: 2.6, h: 3.3 } },
    {
      p: 'in_island',
      at: [-2.9, 0, -2.3],
      deg: -20,
      o: { of: 'gems', and: 'cups', kind: 'crates', skin: 'crust', w: 1.2, d: 0.6 },
    },
  ],
};
export default room;
