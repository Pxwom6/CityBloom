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
  rad,
  sin,
  soft,
  v,
  type V3,
} from '../../../../inside/shapes';
import {
  shiny,
  satin,
  flat,
  TAU,
  rod,
  around,
  disc,
  laidOut,
  blot,
  cloth,
  lamp,
  eyes,
  bedding,
  duckling,
} from './_terraces';

/** The tank, whose floor is our ceiling. It holds nine thousand baths and leaks about one of them. */
export const tank = piece({
  id: 'in_r103_4_tank',
  name: 'Bottom of the water tank',
  shelf: 'show',
  zero: 'ceiling',
  solid: 'own',
  params: {
    r: size('Radius', 1.3, 0.8, 2.2, 0.05),
    h: size('How far through', 1.15, 0.4, 2, 0.05),
    high: size('Height of the room', 3.6, 2.4, 4.5, 0.05),
    skin: skin('larch'),
  },
  build(o, m) {
    const { r, h, high } = o;
    m.solidRound(0, 0, 0.3, 0.6);
    const n = 20;
    for (const [c, odd] of [
      [o.skin, 0],
      [`${o.skin}-`, 1],
    ] as const)
      m.part(
        c,
        (t) => {
          for (let i = odd; i < n; i += 2) {
            const [a, b] = [(i * TAU) / n, ((i + 1) * TAU) / n];
            const at = (k: number, y: number, q = r): V3 => v(cos(k) * q, y, sin(k) * q);
            facing(
              t,
              [at(a, -h), at(b, -h), at(b, 0.02), at(a, 0.02)],
              [cos((a + b) / 2), 0, sin((a + b) / 2)],
            );
            facing(t, [at(a, -h), at(b, -h), v(0, -h, 0)], [0, -1, 0]);
          }
        },
        { crease: 0, gloss: 0.3 },
      );
    // (Nobody but a bird sees this: the water, and who is out on it.)
    m.part('pool', (t) => disc(t, 0, -0.1, 0, r - 0.01, n), { gloss: 1, crease: 0, casts: false });
    m.at({ at: [-0.3, -0.12, -0.2], deg: 40 }, () => duckling(m, 'sunflower', 1.1));
    m.part(
      'gunmetal',
      (t) => {
        for (const y of [-h + 0.14, -h * 0.5, -0.08])
          for (let i = 0; i < n; i++) {
            const [a, b] = [(i * TAU) / n, ((i + 1) * TAU) / n];
            const at = (k: number, q: number): V3 => v(cos(k) * (r + 0.02), y + q, sin(k) * (r + 0.02));
            facing(
              t,
              [at(a, -0.04), at(b, -0.04), at(b, 0.04), at(a, 0.04)],
              [cos((a + b) / 2), 0, sin((a + b) / 2)],
            );
          }
        around(8, (_, c, s) => ball(t, c * (r + 0.02), -h + 0.14, s * (r + 0.02), 0.04, 1, 6, 3));
      },
      satin,
    );
    m.part(
      'brass',
      (t) => {
        drum(t, 0, 0, -h - 0.12, -h, 0.26, 12, 0.02);
        rod(t, v(0, -h, 0), v(0, -high, 0), 0.11, 9);
        drum(t, 0, 0, -high, -high + 0.1, 0.24, 12, 0.02);
      },
      shiny,
    );
    // The gauge, in which there lives a fish, who goes up and down with the baths.
    const [y0, y1] = [-high + 0.5, -h - 0.35];
    m.part(
      'brass',
      (t) => {
        for (const y of [y0, y1]) {
          rod(t, v(0, y, -0.1), v(0, y, -0.32), 0.06, 7);
          drum(t, 0, -0.32, y - 0.09, y + 0.09, 0.15, 11, 0.02);
        }
      },
      shiny,
    );
    m.toy(
      {
        name: 'the big tap',
        kind: 'once',
        secs: 3.6,
        sound: 'glug',
        says: [
          'Somebody upstairs is having a bath.',
          'Down he goes. Up he comes. He quite likes it.',
          'Nine thousand baths. Eight thousand, nine hundred and ninety-nine.',
          'He’s the only goldfish in the city with a lift.',
        ],
      },
      () => {
        m.move(
          { k: 'spin', axis: [0, 0, 1], at: [0, (y0 + y1) / 2 - 0.42, -0.12], rate: 0.6 },
          () =>
            m.at({ at: [0, (y0 + y1) / 2 - 0.42, -0.14] }, () =>
              m.at({ at: [0.42, 0, 0] }, () => {
                m.part(
                  'tomato',
                  (t) => {
                    pipe(
                      t,
                      Array.from({ length: 13 }, (_, i) => {
                        const a = (i * TAU) / 12;
                        return v(cos(a) * 0.17, sin(a) * 0.17, -0.06);
                      }),
                      0.03,
                      6,
                    );
                    around(4, (_, c, s) => rod(t, v(0, 0, -0.06), v(c * 0.17, s * 0.17, -0.06), 0.02, 5));
                  },
                  shiny,
                );
              }),
            ),
          false,
        );
        m.move({ k: 'bob', way: [0, -(y1 - y0) * 0.62, 0], every: 1.8 }, () => {
          m.part('pool', (t) => drum(t, 0, -0.32, (y0 + y1) / 2 - 0.2, y1 - 0.2, 0.09, 10), {
            gloss: 1,
            casts: false,
            glow: 0.12,
          });
          m.at({ at: [0, y1 - 0.42, -0.42], deg: 90, scale: 1.05 }, () => {
            m.part(
              'tangerine',
              (t) => {
                ball(t, 0, 0, 0, 0.1, 0.9, 9, 5);
                pipe(t, [v(0, 0, 0.08), v(0, 0.02, 0.2)], [0.03, 0.07], 5);
              },
              shiny,
            );
            eyes(m, 0, 0.02, -0.075, 0.05, 0.02);
          });
        });
      },
    );
    m.part('ice', (t) => drum(t, 0, -0.32, y0, y1, 0.13, 12), { clear: true, casts: false, gloss: 1 });
  },
});

const POTS = [
  { c: 'tomato', r: 0.2, h: 0.2, says: 'Plink.' },
  { c: 'cream2', r: 0.12, h: 0.18, says: 'Plonk. That’s the good cup.' },
  { c: 'lagoon', r: 0.22, h: 0.34, says: 'Bong. That’s the bucket.' },
  { c: 'sunflower', r: 0.15, h: 0.24, says: 'Ting!' },
  { c: 'coral', r: 0.19, h: 0.16, says: 'Splip. It’s the frying pan. It’s doing its best.' },
] as const;
/** The leak, which has been given something to do. Five pots, five notes: it knows two tunes and a half. */
export const drips = piece({
  id: 'in_r103_4_drips',
  name: 'Drips that play a tune',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { y: size('From how high', 2.45, 1, 4, 0.05) },
  build(o, m) {
    m.solid(-1.15, 1.15, -0.26, 0.26, 0.35);
    m.part(
      'pool',
      (t) => {
        for (const [x, z, r, s] of [
          [-0.3, -0.26, 0.4, 1],
          [0.7, -0.2, 0.26, 3],
          [-1.0, 0.1, 0.24, 5],
        ] as const)
          laidOut(t, blot(r, x, z, s, 14, 0.6), 0.009);
      },
      { ...flat, gloss: 1 },
    );
    POTS.forEach((q, i) => {
      const x = 0.96 - i * 0.48;
      const z = i % 2 ? 0.05 : -0.05;
      m.toy(
        {
          name: [
            'drip in the saucepan',
            'drip in the cup',
            'drip in the bucket',
            'drip in the jug',
            'drip in the frying pan',
          ][i]!,
          kind: 'once',
          secs: 0.8,
          sound: 'bell',
          note: [0, 4, 7, 9, 12][i]!,
          says: [q.says, i === 2 ? 'There’s a frog in this one. He conducts.' : 'Drip.'],
        },
        () => {
          m.move({ k: 'bob', way: [0, 0.07, 0], every: 0.26 }, () => {
            m.part(
              q.c,
              (t) =>
                lathe(
                  t,
                  [
                    p(0, 0),
                    p(q.r * 0.82, 0),
                    p(q.r, q.h),
                    p(q.r * 1.06, q.h + 0.012),
                    p(q.r * 0.93, q.h),
                    p(q.r * 0.88, q.h - 0.05),
                    p(0, q.h - 0.05),
                  ],
                  14,
                  x,
                  z,
                ),
              shiny,
            );
            m.part('aqua', (t) => disc(t, x, q.h - 0.04, z, q.r * 0.89, 12), {
              gloss: 1,
              crease: 0,
              casts: false,
            });
            m.part(
              i === 2 ? 'gunmetal' : 'larch',
              (t) => {
                if (i === 0 || i === 4)
                  rod(t, v(x + q.r, q.h - 0.04, z), v(x + q.r + 0.24, q.h + 0.01, z - 0.02), 0.022, 6);
                else if (i === 1)
                  pipe(
                    t,
                    bend(
                      [x - q.r * 0.95, q.h - 0.03, z],
                      [x - q.r * 1.9, q.h * 0.6, z],
                      [x - q.r * 0.88, 0.05, z],
                      5,
                    ),
                    0.018,
                    5,
                  );
                else if (i === 2)
                  pipe(t, bend([x - q.r, q.h, z], [x, q.h + 0.36, z + 0.05], [x + q.r, q.h, z], 7), 0.013, 5);
                else
                  pipe(
                    t,
                    bend(
                      [x + q.r * 0.98, q.h - 0.03, z],
                      [x + q.r * 1.9, q.h * 0.6, z],
                      [x + q.r * 0.86, 0.05, z],
                      5,
                    ),
                    0.02,
                    5,
                  );
              },
              satin,
            );
            if (i === 2)
              m.at({ at: [x, q.h - 0.06, z], scale: 1.1 }, () => {
                m.part(
                  'meadow',
                  (t) => {
                    ball(t, 0, 0.02, 0.02, 0.11, 0.9, 9, 5);
                    for (const s of [-1, 1]) ball(t, s * 0.055, 0.12, -0.04, 0.04, 1, 7, 4);
                  },
                  shiny,
                );
                eyes(m, 0, 0.13, -0.06, 0.055, 0.03);
                m.part(
                  'leaf-',
                  (t) =>
                    pipe(t, bend([-0.06, 0.05, -0.09], [0, 0.02, -0.12], [0.06, 0.05, -0.09], 4), 0.008, 3),
                  flat,
                );
              });
          });
        },
      );
      const drop = o.y - q.h;
      m.move({ k: 'ride', way: [0, -drop, 0], every: 1.1 + (i % 3) * 0.3, phase: (i * 0.37) % 1 }, () =>
        m.part('aqua', (t) => ball(t, x, o.y, z, 0.034, 1.7, 6, 4), { gloss: 1, casts: false, glow: 0.1 }),
      );
      m.part('aqua', (t) => ball(t, x, o.y + 0.01, z, 0.045, 0.6, 6, 3), { gloss: 1, casts: false });
    });
  },
});

/** Light off the water, wandering about the wall. */
export const ripples = piece({
  id: 'in_r103_4_ripples',
  name: 'Ripples of light',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 3, 0.8, 9, 0.1), h: size('Height', 1.4, 0.4, 3, 0.1), skin: skin('ice') },
  build(o, m) {
    const rows = Math.round(o.h / 0.24);
    for (let j = 0; j < rows; j++)
      m.move({ k: 'bob', way: [j % 2 ? 0.14 : -0.14, 0.03, 0], every: 4 + (j % 3), phase: j * 0.3 }, () =>
        m.part(
          o.skin,
          (t) => {
            const y = (j + 0.5) * (o.h / rows);
            const n = Math.round(o.w / 0.8);
            for (let k = 0; k < n; k++) {
              const x0 = -o.w / 2 + 0.2 + ((k + (j % 2) * 0.4) * (o.w - 0.4)) / n;
              const l = 0.42 + ((j * 3 + k * 5) % 4) * 0.08;
              const N = 7;
              const at = (i: number, s: number): V3 => {
                const q = i / N;
                const th = 0.028 * sin(q * 3.1416);
                return v(x0 + q * l, y + 0.045 * sin(q * 7 + j + k * 2) + s * th, -0.012);
              };
              for (let i = 0; i < N; i++)
                if (x0 + l < o.w / 2)
                  facing(t, [at(i, -1), at(i + 1, -1), at(i + 1, 1), at(i, 1)], [0, 0, -1]);
            }
          },
          { ...flat, glow: 0.3 },
        ),
      );
  },
});

/** Inflatable, for two, with oars. One ought to be ready. */
export const dinghy = piece({
  id: 'in_r103_4_dinghy',
  name: 'Dinghy bed',
  shelf: 'beds',
  zero: 'back',
  solid: 'own',
  params: { skin: skin('sunflower'), quilt: skin('lagoon', 'Quilt') },
  build(o, m) {
    m.solid(-0.95, 0.95, -2.2, 0, 0.55);
    const L = 2.2;
    const [w, r] = [0.74, 0.2];
    const way = (y: number): V3[] => {
      const q: V3[] = [v(w, y, -r)];
      for (let i = 0; i <= 8; i++) {
        const a = (i / 8) * Math.PI;
        q.push(v(cos(a) * w, y, -L + 0.92 - sin(a) * (0.92 - r)));
      }
      q.push(v(-w, y, -r), v(w, y, -r));
      return q;
    };
    m.part(
      o.skin,
      (t) => {
        pipe(t, way(0.2), r, 9);
        pipe(t, way(0.46), r * 0.82, 9);
      },
      shiny,
    );
    m.part(
      'navy',
      (t) => {
        pipe(
          t,
          way(0.33)
            .map(([x, y, z]) => v(x * 1.2, y, z < -0.3 ? z - 0.13 : z))
            .slice(0, -1),
          0.024,
          5,
        );
      },
      satin,
    );
    m.at({ at: [0, 0, -0.32] }, () =>
      bedding(m, 1.24, 1.42, 0.22, o.quilt, { c2: 'snow', two: true, kind: 'stripes' }),
    );
    m.part(
      'larch',
      (t) => {
        for (const s of [-1, 1]) {
          rod(t, v(s * 0.98, 0.52, -0.3), v(s * 0.9, 0.62, -1.7), 0.028, 6);
        }
      },
      satin,
    );
    m.part(
      'tomato',
      (t) => {
        for (const s of [-1, 1]) m2(t, s);
      },
      satin,
    );
  },
});
const m2 = (t: number[], s: number): void =>
  soft(t, s * 0.9 - 0.12, s * 0.9 + 0.12, 0.6, 0.64, -2.1, -1.68, 0.02);

/** An umbrella the wrong way up, which is the right way up for a pond. */
export const umbrella = piece({
  id: 'in_r103_4_umbrella',
  name: 'Upside-down umbrella',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { a: skin('tomato'), b: skin('snow') },
  build(o, m) {
    m.solidRound(0, 0, 0.6, 1);
    const n = 8;
    const at = (i: number, k: number): V3 => {
      const a = (i * TAU) / n;
      const R = 0.82 * sin(k * 1.35);
      return v(cos(a) * R, 0.36 + 0.66 * (1 - cos(k * 1.35)) * 1.1, sin(a) * R);
    };
    for (const [c, odd] of [
      [o.a, 0],
      [o.b, 1],
    ] as const)
      m.part(
        c,
        (t) => {
          for (let i = odd; i < n; i += 2) {
            const col = (q: number) => [0.02, 0.4, 0.72, 1].map((k) => at(q, k));
            cloth(t, [col(i), col(i + 1)]);
          }
        },
        { crease: 30, gloss: 0.5 },
      );
    m.part(
      'larch',
      (t) => {
        lathe(t, [p(0, 0), p(0.24, 0), p(0.2, 0.22), p(0, 0.24)], 12);
      },
      satin,
    );
    m.part(
      'oak',
      (t) => {
        rod(t, v(0, 0.2, 0), v(0, 1.35, 0), 0.02, 6);
        pipe(t, bend([0, 1.33, 0], [0, 1.62, 0], [0.18, 1.42, 0], 6), 0.03, 6);
      },
      satin,
    );
    m.part('pool', (t) => disc(t, 0, 0.76, 0, 0.66, 16), { gloss: 1, crease: 0, casts: false });
    m.toy(
      {
        name: 'umbrella pond',
        kind: 'once',
        secs: 2.4,
        sound: 'splash',
        says: [
          'Ribbit. Occupied.',
          'It’s bad luck to open one indoors. We’ve got two ducks out of it so far.',
          'Room for one more, if you’ve brought a towel.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.4 }, () => {
          m.at({ at: [-0.26, 0.74, -0.24], deg: 70 }, () => duckling(m, 'sunflower', 0.95));
          m.at({ at: [0.32, 0.74, 0.16], deg: -110 }, () => duckling(m, 'butter', 0.72));
        });
      },
    );
  },
});

/** Four ducklings, in the order they came in. */
export const shelf = piece({
  id: 'in_r103_4_ducklings',
  name: 'Ducklings on a shelf',
  shelf: 'pets',
  zero: 'wall',
  params: { skin: skin('larch') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        soft(t, -0.95, 0.95, -0.06, 0, -0.34, 0, 0.015);
        for (const x of [-0.7, 0.7])
          board(
            t,
            [p(x - 0.02, -0.26), p(x + 0.02, -0.26), p(x + 0.02, -0.05), p(x - 0.02, -0.05)],
            -0.26,
            0.26,
          );
      },
      satin,
    );
    m.toy(
      {
        name: 'ducklings',
        kind: 'once',
        secs: 2,
        sound: 'quack',
        says: [
          'Peep. Peep. Peep. Quack. (He’s nearly six months.)',
          'Eyes front!',
          'They’re waiting for the tide.',
          'The goggles were his own idea.',
        ],
      },
      () => {
        for (let i = 0; i < 4; i++)
          m.move({ k: 'bob', way: [0, 0.1, 0], every: 0.5, phase: i * 0.25 }, () =>
            m.at({ at: [0.66 - i * 0.44, 0, -0.17], deg: 62 }, () =>
              duckling(
                m,
                i === 3 ? 'butter' : 'sunflower',
                0.95,
                i === 2
                  ? () => {
                      m.part(
                        'tomato',
                        (t) =>
                          pipe(
                            t,
                            Array.from({ length: 9 }, (_, k) => {
                              const a = (k * TAU) / 8;
                              return v(cos(a) * 0.094, 0.285, -0.06 + sin(a) * 0.094);
                            }),
                            0.012,
                            4,
                          ),
                        flat,
                      );
                      m.part(
                        'aqua',
                        (t) => {
                          for (const s of [-1, 1]) ball(t, s * 0.042, 0.285, -0.145, 0.034, 1, 7, 4);
                        },
                        shiny,
                      );
                    }
                  : i === 0
                    ? () =>
                        m.part(
                          'navy',
                          (t) => {
                            drum(t, 0, -0.06, 0.32, 0.37, 0.07, 9, 0.01);
                            soft(t, -0.05, 0.05, 0.32, 0.335, -0.17, -0.1, 0.006);
                          },
                          satin,
                        )
                    : undefined,
              ),
            ),
          );
      },
    );
  },
});

/** Mask, snorkel and flippers, on their hook, for getting up in the night. */
export const snorkel = piece({
  id: 'in_r103_4_snorkel',
  name: 'Snorkel and flippers',
  shelf: 'walls',
  zero: 'wall',
  params: { skin: skin('tomato') },
  build(o, m) {
    m.part('larch', (t) => soft(t, -0.42, 0.42, 0.5, 0.6, -0.04, 0, 0.012), satin);
    m.part(
      'brass',
      (t) => {
        for (const x of [-0.28, 0, 0.28]) rod(t, v(x, 0.55, -0.03), v(x, 0.58, -0.12), 0.014, 5);
      },
      shiny,
    );
    m.part(
      o.skin,
      (t) => {
        for (const s of [-1, 1])
          board(
            t,
            [
              p(s * 0.28 - 0.05, 0.5),
              p(s * 0.28 + 0.05, 0.5),
              p(s * 0.28 + 0.13, 0.02),
              p(s * 0.28, 0.06),
              p(s * 0.28 - 0.13, 0.02),
            ],
            -0.1,
            0.035,
            0.008,
          );
        pipe(t, [v(0.1, 0.62, -0.1), v(0.12, 0.2, -0.1), v(0.06, 0.12, -0.12), v(0, 0.14, -0.13)], 0.022, 6);
      },
      shiny,
    );
    m.part(
      'ice',
      (t) => board(t, [p(-0.11, 0.3), p(0.09, 0.3), p(0.09, 0.44), p(-0.11, 0.44)], -0.12, 0.04, 0.03),
      { gloss: 1 },
    );
    m.part(
      'ink',
      (t) =>
        pipe(
          t,
          [
            v(-0.12, 0.29, -0.11),
            v(0.1, 0.29, -0.11),
            v(0.1, 0.45, -0.11),
            v(-0.12, 0.45, -0.11),
            v(-0.12, 0.29, -0.11),
          ],
          0.016,
          4,
        ),
      satin,
    );
  },
});

/** A diver's helmet with the light left on in it. */
export const helmet = piece({
  id: 'in_r103_4_helmet',
  name: 'Diver’s helmet lamp',
  shelf: 'lights',
  zero: 'middle',
  solid: 'own',
  params: { up: size('How high', 0.5, 0, 1.2, 0.05), skin: skin('copper') },
  build(o, m) {
    m.solidRound(0, 0, 0.3, o.up + 0.6);
    if (o.up > 0)
      m.part(
        'larch',
        (t) => {
          box(t, -0.27, 0.27, 0, o.up, -0.27, 0.27);
        },
        satin,
      );
    if (o.up > 0)
      m.part(
        'larch-',
        (t) => {
          for (const y of [o.up * 0.33, o.up * 0.66])
            box(t, -0.274, 0.274, y - 0.01, y + 0.01, -0.274, 0.274);
        },
        flat,
      );
    m.at({ at: [0, o.up, 0] }, () => {
      lamp(
        m,
        {
          name: 'diver’s helmet',
          at: [0, 0.36, -0.6],
          c: 'flame',
          power: 1.5,
          reach: 5,
          says: [
            'Glub. Anybody in?',
            'Uncle came home in it. He didn’t say much.',
            'It’s watertight. It’s the only thing here that is.',
          ],
        },
        () => {
          m.part(
            'butter',
            (t) => {
              board(
                t,
                Array.from({ length: 14 }, (_, i) => {
                  const a = (i * TAU) / 14;
                  return p(cos(a) * 0.115, 0.34 + sin(a) * 0.115);
                }),
                -0.262,
                0.03,
              );
              for (const s of [-1, 1]) ball(t, s * 0.235, 0.36, 0, 0.07, 1, 8, 5);
            },
            { glow: 0.9, casts: false },
          );
        },
      );
      m.part(
        o.skin,
        (t) => {
          ball(t, 0, 0.33, 0, 0.27, 1.02, 14, 9);
          lathe(t, [p(0, 0), p(0.29, 0), p(0.27, 0.07), p(0.17, 0.12), p(0, 0.12)], 14);
          drum(t, 0, 0, 0.58, 0.66, 0.07, 8, 0.02);
        },
        shiny,
      );
      m.part(
        'brass',
        (t) => {
          pipe(
            t,
            Array.from({ length: 13 }, (_, i) => {
              const a = (i * TAU) / 12;
              return v(cos(a) * 0.125, 0.34 + sin(a) * 0.125, -0.255);
            }),
            0.024,
            5,
          );
          around(8, (_, c, s) => ball(t, c * 0.245, 0.055, s * 0.245, 0.022, 1, 5, 3), rad(20));
          rod(t, v(-0.11, 0.34, -0.29), v(0.11, 0.34, -0.29), 0.011, 4);
          rod(t, v(0, 0.23, -0.29), v(0, 0.45, -0.29), 0.011, 4);
        },
        shiny,
      );
    });
  },
});

/** The barrel-top flats, with nine thousand baths just over the ceiling, and one of them on its way down. */
const room: RoomRecipe = {
  v: 1,
  id: 'R103-4',
  also: ['R201'],
  name: 'Barrel-top flats',
  w: 8.6,
  d: 5.8,
  h: 3.5,
  floor: 'tiles',
  paper: 'dado',
  dim: 0.42,
  paint: { floor: 'sky', floor2: 'snow', wood: 'larch', trim: 'snow', wall: 'periwinkle', wall2: 'lagoon' },
  openings: [
    { kind: 'door', wall: 'front', along: -1.2, w: 1.3, h: 2.3, c: 'tomato' },
    { kind: 'window', wall: 'front', along: 1.5, w: 1.5, h: 1.4, up: 0.9 },
    { kind: 'window', wall: 'back', along: -2.75, w: 1.3, h: 1.3, up: 1.2, top: 'round', bars: 'cross' },
    { kind: 'window', wall: 'left', along: -0.6, w: 1.2, h: 1.2, up: 1.2 },
  ],
  pieces: [
    { p: 'in_r103_4_ripples', wall: ['back', -2.7, 2.55], o: { w: 3, h: 0.7 } },
    { p: 'in_r103_4_ripples', wall: ['back', 2.6, 1.95], o: { w: 3.2, h: 1.3 } },
    { p: 'in_r103_4_ripples', wall: ['left', 1.6, 1.3], o: { w: 2.2, h: 1.9 } },
    { p: 'in_r103_4_tank', at: [0.35, 0, 1.55], deg: 8, o: { r: 1.25, h: 1, high: 3.5 } },
    { p: 'in_r103_4_drips', at: [0.45, 0, 0.35], o: { y: 2.4 } },
    { p: 'in_r103_4_umbrella', at: [3.4, 0, 2.0], deg: 20 },
    { p: 'in_r103_4_ducklings', wall: ['back', 2.15, 1.2] },
    { p: 'in_r103_4_helmet', at: [-1.35, 0, 2.45], deg: -14, o: { up: 0.45 } },
    { p: 'in_r103_4_helmet', at: [3.85, 0, 0.72], deg: 60, o: { up: 0.55 } },
    { p: 'in_r103_4_snorkel', wall: ['back', 3.72, 1.05] },
    { p: 'in_counter', wall: ['left', -0.85], o: { w: 2, skin: 'lagoon', has: 'both' } },
    { p: 'in_r103_4_dinghy', wall: ['right', -1.35] },
    { nook: 'bed', wall: ['right', 0.65] },
    { nook: 'table', at: [2.05, 0, -1.2] },
    { nook: 'fond', at: [-2.9, 0, -2.05], deg: -80 },
    { nook: 'pet', at: [-1.7, 0, 0.45], deg: 20 },
    { p: 'in_doormat', at: [-1.2, 0, -2.5], o: { skin: 'tomato' } },
    { nook: 'two', at: [-1.2, 0, -0.85] },
  ],
};
export default room;
