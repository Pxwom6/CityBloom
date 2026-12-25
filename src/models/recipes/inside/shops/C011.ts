import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import { speck } from '../../../../inside/shell';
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
  type Tris,
} from '../../../../inside/shapes';
import { around, bow, flat, folk, matt, mouse, satin, shiny } from './_folk';

/** The barber: the pole comes in at the roof and goes out through the floor, and the chair would like to follow it. */

/** The pole. It has never stopped. */
export const pole = piece({
  id: 'in_c011_pole',
  name: 'Striped pole',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {
    r: size('Radius', 0.36, 0.1, 1, 0.02),
    h: size('Height', 3.6, 1, 6, 0.1),
    turns: count('Turns', 4, 1, 10),
  },
  build(o, m) {
    const { r, h, turns } = o;
    m.part(
      'sunflower',
      (t) => {
        lathe(t, [p(r + 0.16, 0), p(r + 0.16, 0.12), p(r + 0.06, 0.2), p(r + 0.06, 0.28), p(r, 0.3)], 20);
        lathe(
          t,
          [p(r, h - 0.32), p(r + 0.06, h - 0.3), p(r + 0.06, h - 0.2), p(r + 0.18, h - 0.1), p(r + 0.18, h)],
          20,
        );
      },
      shiny,
    );
    m.toy(
      {
        name: 'pole',
        on: true,
        sound: 'whirr',
        says: [
          'It goes up. Has it always gone up?',
          'Nobody has found the top. Barry went to look.',
          'Don’t watch it for too long. Oh. You are.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.22 }, () => {
          const N = turns * 12;
          const cs = ['tomato', 'snow', 'blue', 'snow'];
          for (const c of ['tomato', 'snow', 'blue'])
            m.part(
              c,
              (t) => {
                cs.forEach((q, k) => {
                  if (q !== c) return;
                  for (let i = 0; i < N; i++) {
                    const at = (j: number, e: number) => {
                      const a = (j / 12) * 6.28318 + (k + e) * 1.5708;
                      const y = 0.28 + (j / N) * (h - 0.58);
                      return v(cos(a) * r, y, sin(a) * r);
                    };
                    for (const e of [0, 0.5]) {
                      const ring = [at(i, e), at(i, e + 0.5), at(i + 1, e + 0.5), at(i + 1, e)];
                      facing(t, ring, [ring[0]![0] + ring[2]![0], 0, ring[0]![2] + ring[2]![2]]);
                    }
                  }
                });
              },
              { gloss: 1, crease: 60 },
            );
        });
      },
    );
  },
});

/** A barber’s chair: foot, bar, seat and step, the seat’s top at 0.62. */
function seat(m: RoomMaker, c: string, high: number): void {
  m.part(
    'chrome',
    (t) => {
      lathe(t, [p(0, 0), p(0.36, 0), p(0.34, 0.05), p(0.12, 0.09), p(0.1, 0.42), p(0, 0.42)], 18);
    },
    shiny,
  );
  m.move({ k: 'open', way: [0, high, 0], time: 1.4 }, () => {
    m.part(
      'chrome',
      (t) => {
        drum(t, 0, 0, 0.42 - high, 0.5, 0.062, 10, 0.004);
        for (const s of [-1, 1])
          pipe(t, bend([s * 0.34, 0.86, 0.2], [s * 0.36, 0.9, -0.24], [s * 0.34, 0.6, -0.26], 5), 0.028, 6);
        for (const s of [-1, 1]) pipe(t, [v(s * 0.14, 0.46, -0.2), v(s * 0.14, 0.18, -0.5)], 0.02, 5);
        soft(t, -0.2, 0.2, 0.16, 0.2, -0.62, -0.44, 0.015);
      },
      shiny,
    );
    m.part(
      c,
      (t) => {
        soft(t, -0.32, 0.32, 0.48, 0.63, -0.32, 0.3, 0.06);
        soft(t, -0.31, 0.31, 0.6, 1.24, 0.22, 0.36, 0.06);
        soft(t, -0.16, 0.16, 1.26, 1.44, 0.22, 0.34, 0.05);
      },
      { gloss: 0.8 },
    );
    m.part(`${c}-`, (t) => {
      for (const y of [0.78, 0.95, 1.12]) soft(t, -0.25, 0.25, y - 0.012, y + 0.012, 0.212, 0.24, 0.004);
    });
  });
}

/** Up it goes. There is a lion in it. */
export const lion = piece({
  id: 'in_c011_lion',
  name: 'Chair that goes up',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('two'), high: size('How far up', 1.7, 0.4, 4, 0.1) },
  build(o, m) {
    m.toy(
      {
        name: 'chair',
        kind: 'switch',
        sound: 'steam',
        says: [
          'Going up. Roots, tips and ceiling.',
          'He asked for a bit off the top. We’re getting him to it.',
          'It only stops if you say please. And tap it.',
        ],
      },
      () => {
        seat(m, o.skin, o.high);
        m.move({ k: 'open', way: [0, o.high, 0], time: 1.4 }, () =>
          m.at({ at: [0, 0.63, 0], scale: 1.12 }, () => {
            folk(m, {
              c: 'marigold',
              belly: 'cream2',
              ear: 'none',
              muzzle: 'cream2',
              arms: 'front',
              sit: true,
              fat: 1.08,
              nods: { k: 'swing', axis: [1, 0, 0], at: [0, 0.5, 0], by: 0.06, every: 2.4 },
              body: () => {
                // The cape, and what he is reading.
                m.part(
                  'blue',
                  (t) =>
                    lathe(t, [p(0.34, 0.08), p(0.3, 0.3), p(0.2, 0.46), p(0.13, 0.54), p(0.1, 0.55)], 16),
                  { gloss: 0.7 },
                );
                m.part('snow', (t) =>
                  around(14, (c, s) => ball(t, c * 0.135, 0.53, s * 0.135, 0.032, 0.8, 6, 3)),
                );
                m.at({ at: [0, 0.4, -0.4], lean: -28 }, () => {
                  m.part(
                    'flamingo',
                    (t) => {
                      for (const s of [-1, 1]) facingPage(t, s, 0);
                    },
                    satin,
                  );
                  m.part(
                    'snow',
                    (t) => {
                      for (const s of [-1, 1]) facingPage(t, s, 0.012);
                    },
                    matt,
                  );
                  m.part(
                    'marigold',
                    (t) => {
                      board(t, round(10, 0.055, 0.09, 0.03), -0.05, 0.012);
                    },
                    flat,
                  );
                });
              },
              head: () => {
                m.part(
                  'rust',
                  (t) =>
                    around(11, (c, s, i) =>
                      ball(t, c * 0.28, 0.01 + s * 0.27, 0.05 + (i % 2) * 0.03, 0.125, 1, 9, 5),
                    ),
                  matt,
                );
                // Curlers: one a tuft.
                m.part(
                  'flamingo',
                  (t) => {
                    for (let i = 1; i < 6; i++) {
                      const a = (i / 6) * 3.14159;
                      const [x, y] = [cos(a) * 0.3, 0.04 + sin(a) * 0.32];
                      pipe(
                        t,
                        [
                          v(x - sin(a) * 0.075, y + cos(a) * 0.075, -0.03),
                          v(x + sin(a) * 0.075, y - cos(a) * 0.075, -0.03),
                        ],
                        0.062,
                        9,
                      );
                    }
                  },
                  shiny,
                );
                m.part(
                  'snow',
                  (t) => {
                    for (let i = 1; i < 6; i++) {
                      const a = (i / 6) * 3.14159;
                      ball(t, cos(a) * 0.3, 0.04 + sin(a) * 0.32, -0.095, 0.02, 1, 6, 3);
                    }
                  },
                  shiny,
                );
              },
            });
          }),
        );
      },
    );
    m.solidRound(0, 0, 0.42, 2.4);
    m.place([-0.85, 0, 0.25], 'serve', 'work', -80);
  },
});
function facingPage(t: Tris, s: number, up: number): void {
  const at = (x: number, y: number) => v(s * x, y, -0.02 - x * 0.16 + up);
  facing(t, [at(0, -0.12), at(0.17, -0.12), at(0.17, 0.12), at(0, 0.12)], up ? [0, 0, 1] : [0, 0, -1]);
}

/** The other chair: free, if you are quick. */
export const chair = piece({
  id: 'in_c011_chair',
  name: 'Barber’s chair',
  shelf: 'seats',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('two') },
  build(o, m) {
    m.toy(
      {
        name: 'free chair',
        kind: 'once',
        secs: 3,
        sound: 'steam',
        says: ['Next!', 'Just a trim? We only do too much.'],
      },
      () => seat(m, o.skin, 0.3),
    );
    m.place([0, 0.62, 0], 'shop', 'sit', 0);
  },
});

/** The poodle: half done. The dryer has opinions about the other half. */
export const poodle = piece({
  id: 'in_c011_poodle',
  name: 'Poodle under the dryer',
  shelf: 'show',
  zero: 'middle',
  params: { c: skin('icing') },
  build(o, m) {
    m.part('snow', (t) => soft(t, -0.3, 0.3, 0, 0.42, -0.28, 0.28, 0.05), satin);
    m.part('lagoon', (t) => soft(t, -0.32, 0.32, 0.4, 0.5, -0.3, 0.3, 0.05), satin);
    m.at({ at: [0, 0.48, 0], scale: 1.12 }, () =>
      folk(m, {
        c: o.c,
        ear: 'none',
        muzzle: o.c,
        sit: true,
        arms: 'front',
        body: () =>
          m.part(
            'snow',
            (t) => {
              for (const s of [-1, 1]) {
                ball(t, s * 0.13, 0.1, -0.42, 0.105, 1, 10, 6);
                ball(t, s * 0.13, 0.34, -0.3, 0.085, 1, 9, 5);
              }
              around(9, (c, s) => ball(t, c * 0.15, 0.5, s * 0.14, 0.075, 0.9, 8, 4));
            },
            matt,
          ),
        head: () => {
          m.part(
            'snow',
            (t) => {
              for (const s of [-1, 1])
                for (let i = 0; i < 3; i++)
                  ball(t, s * (0.22 + i * 0.012), 0.06 - i * 0.1, 0.01, 0.082 + i * 0.012, 1, 9, 5);
              ball(t, 0, 0.23, 0.01, 0.16, 0.85, 12, 6);
            },
            matt,
          );
          m.at({ at: [0.1, 0.2, -0.15], deg: 0 }, () => bow(m, 'tomato', 0.2, 0));
        },
      }),
    );
    // The hood on its arm: it breathes.
    m.toy(
      {
        name: 'dryer',
        kind: 'once',
        secs: 4,
        sound: 'whirr',
        says: ['VRRRRRR. What? VRRRRRR.', 'Ten minutes or until fluffy.', 'She came in as a greyhound.'],
      },
      () => {
        m.part(
          'chrome',
          (t) => {
            pipe(
              t,
              [v(0.5, 0.03, 0.42), v(0.5, 1.9, 0.42), v(0.4, 2.02, 0.32), v(0.05, 2.02, 0.04)],
              0.032,
              7,
            );
            lathe(t, [p(0, 0), p(0.26, 0), p(0.22, 0.06), p(0, 0.08)], 14, 0.5, 0.42);
          },
          shiny,
        );
        m.move({ k: 'bob', way: [0, 0.035, 0], every: 0.25 }, () => {
          m.part(
            'mintice',
            (t) =>
              lathe(
                t,
                [p(0.33, 1.52), p(0.36, 1.54), p(0.36, 1.68), p(0.29, 1.9), p(0.14, 2.02), p(0, 2.05)],
                18,
              ),
            shiny,
          );
          m.part('tomato', (t) => lathe(t, [p(0.365, 1.56), p(0.375, 1.59), p(0.365, 1.62)], 18), shiny);
        });
        for (let i = 0; i < 3; i++)
          m.move({ k: 'flicker', at: [(i - 1) * 0.2, 1.5, -0.38], by: 0.3, rate: 3, rise: 0.18 }, () =>
            m.part('snow', (t) => ball(t, (i - 1) * 0.2, 1.44, -0.4, 0.05, 1, 7, 4), { casts: false }),
          );
      },
    );
    m.place([-0.75, 0, -0.35], 'shop', 'stand', -110);
  },
});

/** A mirror with its bulbs, a shelf, and everything that smells of lemons. */
export const station = piece({
  id: 'in_c011_station',
  name: 'Mirror and bottles',
  shelf: 'shop',
  zero: 'back',
  params: { r: size('Mirror', 0.6, 0.35, 1, 0.05), skin: skin('two'), seed: count('Whose', 1, 1, 20) },
  build(o, m) {
    const { r } = o;
    const y = 1.35 + r;
    m.part(o.skin, (t) => soft(t, -0.8, 0.8, 0.52, 0.8, -0.36, 0, 0.03), satin);
    m.part('snow', (t) => soft(t, -0.86, 0.86, 0.8, 0.87, -0.42, 0, 0.025), shiny);
    m.part(
      'sunflower',
      (t) => {
        for (const s of [-1, 1]) ball(t, s * 0.4, 0.66, -0.37, 0.03, 1, 7, 4);
        pipe(
          t,
          Array.from({ length: 23 }, (_, i) =>
            v(cos((i / 22) * 6.28318) * r, y + sin((i / 22) * 6.28318) * r, -0.05),
          ),
          0.05,
          7,
        );
      },
      shiny,
    );
    m.at({ at: [0, y, -0.03] }, () => {
      m.part('ice', (t) => board(t, round(22, r), 0, 0.02), { gloss: 1, casts: false });
      m.part(
        'snow',
        (t) => {
          for (const [x, w] of [
            [-0.24, 0.12],
            [-0.02, 0.05],
          ] as const)
            board(
              t,
              [
                p((x * r) / 0.6 - 0.12, -0.3 * r),
                p((x * r) / 0.6 - 0.12 + w, -0.3 * r),
                p((x * r) / 0.6 + 0.2 + w, 0.5 * r),
                p((x * r) / 0.6 + 0.2, 0.5 * r),
              ],
              -0.008,
              0.006,
            );
        },
        flat,
      );
    });
    m.toy(
      {
        name: 'mirror bulbs',
        on: true,
        dusk: true,
        sound: 'click',
        says: ['There. You were lovely all along.', 'Both sides match. More or less.'],
      },
      () => {
        m.part(
          'bulb',
          (t) => {
            for (let i = -3; i <= 3; i++) {
              const a = 1.5708 + i * 0.44;
              ball(t, cos(a) * (r + 0.02), y + sin(a) * (r + 0.02), -0.12, 0.06, 1, 8, 5);
            }
          },
          { glow: 1 },
        );
        m.lamp([0, y + 0.1, -0.7], 'bulb', 0.95, 4.2);
      },
    );
    const cs = ['tomato', 'teal', 'sunflower', 'flamingo', 'blue', 'marigold', 'plum'];
    for (let i = 0; i < 7; i++) {
      const x = -0.66 + i * 0.22;
      const h = 0.18 + speck(i, o.seed) * 0.16;
      m.part(
        cs[(i * 3 + o.seed) % 7]!,
        (t) =>
          lathe(
            t,
            [
              p(0, 0.87),
              p(0.055, 0.87),
              p(0.06, 0.87 + h * 0.6),
              p(0.024, 0.87 + h * 0.8),
              p(0.024, 0.87 + h),
            ],
            9,
            x,
            -0.18 - (i % 2) * 0.09,
          ),
        shiny,
      );
      m.part('snow', (t) => ball(t, x, 0.88 + h, -0.18 - (i % 2) * 0.09, 0.032, 1, 7, 4), shiny);
    }
  },
});

/** The jar of blue. What is in it is private. */
export const jar = piece({
  id: 'in_c011_jar',
  name: 'Giant comb jar',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1, 0.3, 2, 0.05) },
  build(o, m) {
    m.toy(
      {
        name: 'comb jar',
        kind: 'once',
        secs: 3,
        sound: 'bubbles',
        says: ['It’s been blue since before we got here.', 'One of those combs is winning.', 'Blup.'],
      },
      () =>
        m.at({ scale: o.s }, () => {
          m.part(
            'chrome',
            (t) => {
              lathe(t, [p(0, 0), p(0.42, 0), p(0.42, 0.07), p(0.38, 0.1), p(0, 0.1)], 18);
              lathe(t, [p(0.385, 1.0), p(0.41, 1.02), p(0.41, 1.1), p(0.36, 1.12)], 18);
            },
            shiny,
          );
          m.part('neonblue', (t) => lathe(t, [p(0.36, 0.1), p(0.365, 0.78), p(0, 0.78)], 18), {
            gloss: 1,
            glow: 0.35,
            clear: true,
          });
          m.part('ice', (t) => lathe(t, [p(0.38, 0.1), p(0.385, 1.02)], 18), {
            gloss: 1,
            clear: true,
            casts: false,
          });
          const comb = (x: number, z: number, deg: number, tip: number, c: string, i: number) =>
            m.move({ k: 'bob', way: [0, 0.07, 0], every: 0.8 + i * 0.23 }, () =>
              m.at({ at: [x, 0.16, z], deg, tip }, () =>
                m.part(
                  c,
                  (t) => {
                    box(t, -0.1, -0.03, 0, 1.25, -0.02, 0.02);
                    for (let k = 0; k < 11; k++)
                      box(t, -0.03, 0.1, 0.42 + k * 0.074, 0.452 + k * 0.074, -0.014, 0.014, ['x-']);
                  },
                  { ...satin, crease: 0 },
                ),
              ),
            );
          comb(-0.08, 0.05, 20, 8, 'tomato', 0);
          comb(0.12, -0.06, -30, -9, 'sunflower', 1);
          comb(0.02, 0.14, 70, 3, 'ink', 2);
          // Scissors, handles up.
          m.part(
            'steel',
            (t) => {
              for (const s of [-1, 1])
                board(
                  t,
                  [p(s * 0.01, 0.2), p(s * 0.05, 0.2), p(s * -0.04, 1.0), p(s * -0.08, 1.0)],
                  -0.17,
                  0.02,
                );
            },
            shiny,
          );
          m.part(
            'red',
            (t) => {
              for (const s of [-1, 1])
                pipe(
                  t,
                  Array.from({ length: 13 }, (_, i) =>
                    v(
                      s * 0.1 + cos((i / 12) * 6.28318) * 0.085,
                      1.16 + sin((i / 12) * 6.28318) * 0.12,
                      -0.16,
                    ),
                  ),
                  0.026,
                  6,
                );
            },
            shiny,
          );
        }),
    );
  },
});

const TASH: readonly ((s: number) => P2[])[] = [
  // Handlebar, walrus, pencil, toothbrush, lampshade, horseshoe.
  (s) => [
    p(0, 0.02),
    p(s * 0.12, 0.07),
    p(s * 0.24, 0.03),
    p(s * 0.31, 0.1),
    p(s * 0.3, 0.17),
    p(s * 0.36, 0.11),
    p(s * 0.33, 0.0),
    p(s * 0.22, -0.07),
    p(s * 0.09, -0.06),
    p(0, -0.03),
  ],
  (s) => [
    p(0, 0.07),
    p(s * 0.13, 0.08),
    p(s * 0.25, 0.0),
    p(s * 0.27, -0.13),
    p(s * 0.2, -0.16),
    p(s * 0.12, -0.1),
    p(0, -0.09),
  ],
  (s) => [p(0, 0.03), p(s * 0.13, 0.05), p(s * 0.28, -0.03), p(s * 0.13, 0.0), p(0, -0.015)],
  (s) => [p(0, 0.08), p(s * 0.08, 0.08), p(s * 0.08, -0.08), p(0, -0.08)],
  (s) => [p(0, 0.09), p(s * 0.1, 0.09), p(s * 0.24, -0.09), p(0, -0.09)],
  (s) => [
    p(0, 0.08),
    p(s * 0.17, 0.09),
    p(s * 0.24, 0.02),
    p(s * 0.24, -0.2),
    p(s * 0.15, -0.2),
    p(s * 0.13, -0.02),
    p(0, -0.02),
  ],
];
/** Moustaches, to try. They know when they are looked at. */
export const moustaches = piece({
  id: 'in_c011_tash',
  name: 'Wall of moustaches',
  shelf: 'shop',
  zero: 'wall',
  params: { n: count('Across', 3, 1, 6), rows: count('Down', 3, 1, 5) },
  build(o, m) {
    const [W, H] = [0.78, 0.42];
    const [w, h] = [o.n * W, o.rows * H];
    m.part(
      'walnut',
      (t) => soft(t, -w / 2 - 0.1, w / 2 + 0.1, -h / 2 - 0.1, h / 2 + 0.1, -0.05, 0, 0.02),
      satin,
    );
    m.part('cream2', (t) => box(t, -w / 2, w / 2, -h / 2, h / 2, -0.056, -0.04, ['z+']), { crease: 0 });
    const cs = ['ink', 'rust', 'sunflower', 'walnut', 'mist', 'flamingo'];
    const says = [
      'The Handlebar. Rings when you turn left.',
      'The Walrus. Comes with soup.',
      'The Pencil. Can be rubbed out.',
      'The Very Small One. For evenings.',
      'The Lampshade. Sixty watts.',
      'The Horseshoe. Lucky, if you’re a horse.',
    ];
    for (let i = 0; i < o.n * o.rows; i++) {
      const [x, y] = [((i % o.n) + 0.5) * W - w / 2, h / 2 - (Math.floor(i / o.n) + 0.5) * H];
      const kind = (i * 5 + 1) % 6;
      const put = () =>
        m.part(
          cs[(i + Math.floor(i / 6)) % 6]!,
          (t) => {
            for (const s of [-1, 1])
              board(
                t,
                TASH[kind]!(s).map(([a, b]) => p(x + a, y + b)),
                -0.13,
                0.07,
                0.014,
              );
          },
          matt,
        );
      m.toy({ name: 'moustache', kind: 'once', secs: 1.5, sound: 'squeak', says: [says[kind]!] }, () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [x, y, 0], by: 0.24, every: 0.3 }, put),
      );
    }
  },
});

/** Everybody’s hair, swept up, and who has moved in. */
export const heap = piece({
  id: 'in_c011_heap',
  name: 'Heap of hair',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: {},
  build(_o, m) {
    const cs = ['rust', 'sunflower', 'walnut', 'ink', 'marigold', 'flamingo'];
    cs.forEach((c, k) =>
      m.part(
        c,
        (t) => {
          for (let i = k; i < 26; i += 6) {
            const a = i * 2.4;
            const q = 0.42 * (i / 26);
            const y = 0.3 * (1 - i / 26);
            pipe(
              t,
              Array.from({ length: 8 }, (_, j) =>
                v(
                  cos(a) * q + cos(j * 0.95 + i) * (0.12 - j * 0.011),
                  0.04 + y + (j % 3) * 0.012,
                  sin(a) * q + sin(j * 0.95 + i) * (0.12 - j * 0.011),
                ),
              ),
              0.036,
              5,
            );
          }
        },
        matt,
      ),
    );
    m.toy(
      {
        name: 'mouse',
        kind: 'once',
        secs: 2,
        sound: 'squeak',
        says: ['Mine. I found it.', 'It’s a nest. It’s mostly Barry.'],
      },
      () =>
        m.move({ k: 'open', way: [0, 0.12, 0], time: 0.3 }, () =>
          m.at({ at: [0, 0.26, 0], deg: 14 }, () => mouse(m, 'mist', 1.2)),
        ),
    );
    // The broom, let off for lunch.
    m.part('larch', (t) => pipe(t, [v(0.62, 0.05, 0.1), v(0.98, 1.5, 0.42)], 0.026, 6), satin);
    m.part(
      'sunflower',
      (t) => lathe(t, [p(0.17, 0), p(0.12, 0.2), p(0.05, 0.28), p(0, 0.28)], 8, 0.6, 0.08),
      matt,
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C011',
  name: 'Barber',
  w: 8,
  d: 5.8,
  h: 3.7,
  floor: 'check',
  paper: 'dado',
  paint: {
    floor: 'butter',
    floor2: 'lagoon',
    wall: 'lagoon',
    wall2: 'navy',
    trim: 'snow',
    one: 'navy',
    two: 'tomato',
    three: 'sunflower',
    wood: 'walnut',
    metal: 'sunflower',
  },
  says: [
    'What are we having? You’re having a fringe.',
    'He’ll be down in a minute. Or on Thursday.',
    'I cut my own. Can you tell? You can tell.',
    'Sit still. I said that to a hedge once.',
    'Been anywhere nice? Up. He’s been up.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0.3, w: 1.4, h: 2.5, glass: true, c: 'navy' },
    { kind: 'window', wall: 'front', along: 2.4, w: 1.8, h: 1.8, up: 0.7 },
    { kind: 'window', wall: 'front', along: -2, w: 1.8, h: 1.8, up: 0.7 },
    { kind: 'window', wall: 'left', along: 1.6, w: 1.2, h: 1.6, up: 1.1, bars: 'middle' },
    { kind: 'window', wall: 'right', along: 0, w: 1.3, h: 1.6, up: 1.1, bars: 'middle' },
  ],
  pieces: [
    { p: 'in_c011_pole', at: [-0.15, 0, 2.1], o: { r: 0.38, h: 3.7, turns: 4 } },
    { p: 'in_c011_station', wall: ['back', -2.35], o: { r: 0.62, seed: 3 } },
    { p: 'in_c011_station', wall: ['back', 2.15], o: { r: 0.62, seed: 7 } },
    { p: 'in_c011_lion', at: [2.2, 0, 0.95], deg: -8, o: { skin: 'tomato', high: 1.3 } },
    { p: 'in_c011_chair', at: [-2.1, 0, 0.85], deg: 10, o: { skin: 'tomato' } },
    { p: 'in_c011_tash', wall: ['left', -0.55, 1.95], o: { n: 3, rows: 3 } },
    { p: 'in_c011_jar', at: [-3.35, 0, -0.9], o: { s: 0.95 } },
    { p: 'in_c011_poodle', at: [2.6, 0, -1.55], deg: -14, o: { c: 'icing' } },
    { p: 'in_c011_heap', at: [-1.7, 0, -1.55] },
    { p: 'in_till', at: [0.0, 0, 0.55], o: { w: 1.2, skin: 'navy', kind: 'old', front: 'star' } },
    { p: 'in_pendant', at: [0.3, 0, -0.9], o: { kind: 'ball', skin: 'sunflower', drop: 0.7 } },
  ],
};
export default room;
