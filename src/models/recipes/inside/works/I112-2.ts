import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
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
} from '../../../../inside/shapes';
import { catSitting, cup } from '../../../kit/shelves/insideHome';
import {
  appears,
  beltOf,
  blot,
  brolly,
  eyes,
  flat,
  folk,
  mouth,
  patch,
  sandwich,
  shiny,
  someone,
  TAU,
} from './_works-one';

/** The umbrella works: it rains indoors, on purpose, on everybody but one lady, who is standing under forty of them. */

const CS = ['tomato', 'marigold', 'sunflower', 'leaf', 'pool', 'blue', 'plum', 'flamingo'];

/** The testing corner: a cloud on a hook, plumbed in, and under it a very big umbrella and a dry tea. */
export const rain = piece({
  id: 'in_i112_2_rain',
  name: 'Rain, on tap',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    w: size('Width', 5, 3, 7, 0.1),
    d: size('Depth', 3.4, 2, 5, 0.1),
    h: size('Height', 3.8, 3, 5, 0.1),
    a: skin('tomato', 'Stripes'),
    b: skin('snow', 'And'),
  },
  build(o, m) {
    const [w, d] = [o.w / 2, o.d / 2];
    m.part(
      'pool',
      (t) => {
        patch(
          t,
          blot(1, 0, 0, 2, 26).map(([x, z]) => p(x * w * 1.02, z * d * 1.02)),
          0.025,
        );
      },
      { ...flat, gloss: 1 },
    );
    m.part(
      'ice',
      (t) => {
        patch(
          t,
          blot(1, 0, 0, 2, 26).map(([x, z]) => p(x * w * 0.8 + 0.2, z * d * 0.78 - 0.1)),
          0.045,
        );
      },
      { ...flat, gloss: 1 },
    );
    // The umbrella, a table for one and a cat, and not a drop on them.
    m.at({ at: [0.1, 0, 0.1] }, () => {
      m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.018, every: 2.2 }, () =>
        brolly(m, 1.75, 2.75, o.a, o.b, 14, 'none'),
      );
      m.part('chrome', (t) => pipe(t, [v(0, 0.05, 0), v(0, 1.4, 0)], 0.04, 8), shiny);
      m.part(
        'snow',
        (t) => {
          drum(t, 0, 0, 0.62, 0.68, 0.55, 20, 0.02);
        },
        { gloss: 0.6 },
      );
      m.part(
        'leaf',
        (t) => {
          drum(t, 0, 0, 0, 0.09, 0.4, 16, 0.03);
          for (const s of [-1, 1]) drum(t, s * 0.86, 0.1, 0.38, 0.45, 0.22, 14, 0.02);
          for (const s of [-1, 1])
            for (let i = 0; i < 3; i++)
              pipe(
                t,
                [
                  v(s * 0.86 + cos(i * 2.1) * 0.12, 0.4, 0.1 + sin(i * 2.1) * 0.12),
                  v(s * 0.86 + cos(i * 2.1) * 0.19, 0, 0.1 + sin(i * 2.1) * 0.19),
                ],
                0.025,
                5,
              );
        },
        { gloss: 0.5 },
      );
      m.at({ at: [0.27, 0.68, -0.2], scale: 1.8 }, () => cup(m, 0, 0, 0, 'pool'));
      m.at({ at: [-0.22, 0.68, -0.22], deg: 20 }, () => sandwich(m, 1.1));
      m.at({ at: [0.86, 0.45, 0.1], deg: -30, scale: 1.7 }, () => catSitting(m, 'ginger'));
    });
    // The cloud: it was only meant to be a sample. It is plumbed in at one end.
    m.at({ at: [0.1, o.h - 0.32, d * 0.62] }, () => {
      m.part(
        'steel',
        (t) => {
          pipe(t, [v(w * 0.72, 0.15, 0.1), v(w * 1.02, 0.15, 0.1), v(w * 1.02, -o.h + 0.5, 0.1)], 0.075, 9);
          for (const s of [-1, 1]) pipe(t, [v(s * w * 0.45, 0.2, 0), v(s * w * 0.45, 0.6, 0)], 0.025, 5);
        },
        shiny,
      );
      m.toy(
        {
          name: 'cloud',
          kind: 'once',
          secs: 3,
          sound: 'drum',
          note: -6,
          says: [
            'Rrrrumble. (He’s only little. It’s all bluster.)',
            'He was a sample. He’s stayed on.',
            'Sixty per cent chance of him.',
          ],
        },
        () =>
          m.move({ k: 'bob', way: [0, 0.09, 0], every: 0.3 }, () => {
            m.part(
              'mist',
              (t) => {
                for (const [x, y, z, r] of [
                  [0, 0.05, 0, 0.62],
                  [0.75, 0, 0.02, 0.5],
                  [-0.8, -0.02, 0, 0.52],
                  [1.35, -0.1, 0, 0.36],
                  [-1.42, -0.1, 0, 0.34],
                  [0.35, 0.26, 0.1, 0.44],
                  [-0.4, 0.22, 0.1, 0.44],
                ] as const)
                  ball(t, x * w * 0.42, y, z, r, 0.72, 14, 8);
              },
              { gloss: 0.1 },
            );
            eyes(m, 0, 0.1, -0.52, 0.11, 0.3, [0.1, -0.5]);
            m.part('ink', (t) => mouth(t, 0, -0.16, -0.6, 0.2, -1, 0.02), flat);
            m.part(
              'rose',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.34, -0.08, -0.5, 0.07, 0.7, 8, 4);
              },
              { gloss: 0.1 },
            );
          }),
      );
    });
    // The rain itself; and its tap.
    m.toy(
      {
        name: 'rain',
        on: true,
        sound: 'water',
        says: [
          'It’s raining! It’s Tuesday! We’re indoors!',
          'On. Off. On. Off. Nobody say “weather”.',
          'Hot’s on the left. It’s never hot.',
        ],
      },
      () => {
        for (let k = 0; k < 7; k++)
          m.move({ k: 'ride', way: [0, -o.h + 0.6, 0], every: 0.85 + (k % 3) * 0.12, phase: k / 7 }, () =>
            m.part(
              'pool',
              (t) => {
                for (let i = 0; i < 9; i++) {
                  const q = i * 7 + k * 3;
                  const x = ((q * 0.618) % 1) * 2 - 1;
                  const z = ((q * 0.755) % 1) * 2 - 1;
                  if (x * x + z * z > 1.05) continue;
                  const [X, Z] = [x * w * 0.95, z * d * 0.95];
                  if ((X - 0.1) * (X - 0.1) + (Z - 0.1) * (Z - 0.1) < 3.3) continue;
                  pipe(t, [v(X, o.h - 0.55, Z), v(X, o.h - 0.78, Z)], [0.008, 0.026], 5);
                }
              },
              { casts: false, gloss: 1 },
            ),
          );
        for (let i = 0; i < 7; i++) {
          const g = i * 0.95 + 0.3;
          const [x, z] = [cos(g) * w * 0.86, sin(g) * d * 0.84];
          m.move({ k: 'flicker', at: [x, 0.05, z], by: 0.05, rate: 0.7 + (i % 3) * 0.2 }, () =>
            m.part('snow', (t) => hoop(t, x, 0.06, z, 0.17, 0.014, 14, 4), flat),
          );
        }
        // Off the edge of the umbrella, in a fringe.
        for (let k = 0; k < 3; k++)
          m.move({ k: 'ride', way: [0, -1.7, 0], every: 0.9, phase: k / 3 }, () =>
            m.part(
              'pool',
              (t) => {
                for (let i = 0; i < 14; i += 1) {
                  if ((i + k) % 3) continue;
                  const g = (i / 14) * TAU;
                  pipe(
                    t,
                    [
                      v(0.1 + cos(g) * 1.77, 1.86, 0.1 + sin(g) * 1.77),
                      v(0.1 + cos(g) * 1.77, 1.68, 0.1 + sin(g) * 1.77),
                    ],
                    [0.01, 0.03],
                    5,
                  );
                }
              },
              { casts: false, gloss: 1 },
            ),
          );
      },
    );
    m.at({ at: [w * 1.02 + 0.1, 1.25, d * 0.62 + 0.02] }, () =>
      m.part(
        'tomato',
        (t) => {
          pipe(
            t,
            Array.from({ length: 13 }, (_, i) =>
              v(cos((i / 12) * TAU) * 0.17, sin((i / 12) * TAU) * 0.17, -0.1),
            ),
            0.035,
            6,
          );
          pipe(t, [v(-0.16, 0, -0.1), v(0.16, 0, -0.1)], 0.022, 5);
          pipe(t, [v(0, -0.16, -0.1), v(0, 0.16, -0.1)], 0.022, 5);
        },
        shiny,
      ),
    );
    // A duck, who has brought her own.
    m.move({ k: 'bob', way: [0.35, 0, 0.05], every: 4 }, () =>
      m.at({ at: [-w * 0.68, 0.02, -d * 0.66], deg: -20, scale: 1.45 }, () => {
        m.part(
          'lemon',
          (t) => {
            ball(t, 0, 0.1, 0.02, 0.17, 0.72, 12, 7);
            ball(t, 0, 0.29, -0.09, 0.105, 1, 11, 7);
          },
          shiny,
        );
        m.part('marigold', (t) => soft(t, -0.05, 0.05, 0.25, 0.285, -0.26, -0.17, 0.016), shiny);
        m.part(
          'ink',
          (t) => {
            for (const s of [-1, 1]) ball(t, s * 0.05, 0.32, -0.177, 0.017, 1.1, 6, 4);
          },
          shiny,
        );
        m.at({ at: [0.02, 0.1, 0.03] }, () => brolly(m, 0.3, 0.56, 'pool', 'snow', 8, 'none'));
      }),
    );
    m.solidRound(0.1, 0.1, 0.75, 2);
    m.solidRound(0.96, 0.2, 0.3, 1);
    m.solidRound(-0.76, 0.2, 0.25, 0.5);
    m.place([-w - 0.3, 0, -d * 0.4], 'watch', 'stand', 120);
  },
});

/** One lady. Forty umbrellas. She read the forecast. */
export const lady = piece({
  id: 'in_i112_2_lady',
  name: 'Lady under forty umbrellas',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {
    n: count('How many', 40, 8, 48),
    r: size('How wide', 0.78, 0.5, 1.2, 0.02),
    h: size('To the top', 3.75, 2.5, 5, 0.05),
  },
  build(o, m) {
    m.toy(
      {
        name: 'lady under forty umbrellas',
        kind: 'once',
        secs: 3.4,
        sound: 'creak',
        says: [
          '“You can’t be too careful.”',
          '“I’m quite dry, thank you.”',
          '“It said a CHANCE of rain.”',
          'Thirty-nine wasn’t enough. She checked.',
        ],
      },
      () => {
        someone(
          m,
          { face: { skin: 2, hair: 2, cut: 3, hat: 0, shirt: 5, glasses: true }, age: 60, wear: 'none' },
          { armL: [-150, -6], armR: [-10, 0], head: [0, 0] },
        );
        m.part(
          'sunflower',
          (t) => {
            lathe(t, [p(0.3, 0.28), p(0.29, 0.6), p(0.24, 0.92), p(0.16, 1.0)], 14);
            for (const s of [-1, 1]) soft(t, s * 0.11 - 0.08, s * 0.11 + 0.08, 0, 0.26, -0.2, 0.08, 0.04);
          },
          { gloss: 0.7 },
        );
        const y0 = 1.75;
        const step = (o.h - y0) / (o.n - 1);
        m.part('chrome', (t) => pipe(t, [v(0.12, 1.1, -0.1), v(0.06, y0, -0.02)], 0.022, 6), shiny);
        // They sway: the higher, the more. (Four lots, each on the last.)
        const lots = 4;
        const each = Math.ceil(o.n / lots);
        const go = (k: number): void => {
          if (k >= lots) return;
          m.move(
            {
              k: 'swing',
              axis: [0, 0, 1],
              at: [0.04, y0 + k * each * step - 0.4, 0],
              by: 0.05 + k * 0.02,
              every: 1.1,
              phase: 0,
            },
            () => {
              for (let i = k * each; i < Math.min(o.n, (k + 1) * each); i++) {
                const y = y0 + i * step;
                m.part(
                  CS[i % 8]!,
                  (t) => {
                    const N = 9;
                    const r = o.r - (i / o.n) * 0.16;
                    const rise = 0.27;
                    const at = (j: number, q: number, h: number) =>
                      v(
                        0.04 + cos(((j + (i % 2) / 2) / N) * TAU) * q,
                        h,
                        sin(((j + (i % 2) / 2) / N) * TAU) * q,
                      );
                    for (let j = 0; j < N; j++) {
                      const n: [number, number, number] = [
                        cos(((j + 0.5 + (i % 2) / 2) / N) * TAU),
                        0.8,
                        sin(((j + 0.5 + (i % 2) / 2) / N) * TAU),
                      ];
                      facing(
                        t,
                        [
                          at(j, r, y - rise),
                          at(j + 1, r, y - rise),
                          at(j + 1, r * 0.6, y - rise * 0.34),
                          at(j, r * 0.6, y - rise * 0.34),
                        ],
                        n,
                      );
                      if (i === 0)
                        facing(
                          t,
                          [at(j, r, y - rise), at(j + 1, r, y - rise), v(0.04, y - 0.02, 0)],
                          [-n[0], -n[1], -n[2]],
                        );
                      if (i > o.n - 2)
                        facing(
                          t,
                          [
                            at(j, r * 0.6, y - rise * 0.34),
                            at(j + 1, r * 0.6, y - rise * 0.34),
                            v(0.04, y, 0),
                          ],
                          [0, 1, 0],
                        );
                    }
                  },
                  { gloss: 0.35, crease: 20 },
                );
              }
              go(k + 1);
            },
            false,
          );
        };
        go(0);
        appears(m, [0.04, o.h, 0], () =>
          m.part(
            'pool',
            (t) => {
              ball(t, 0.04, o.h + 0.25, 0, 0.05, 1.3, 7, 4);
            },
            shiny,
          ),
        );
      },
    );
    m.place([1.2, 0, -0.5], 'watch', 'stand', 250);
  },
});

/** The wind, for testing, and Gerald, for testing. */
export const wind = piece({
  id: 'in_i112_2_wind',
  name: 'Wind machine, and Gerald',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { r: size('The fan', 0.95, 0.6, 1.3, 0.05), skin: skin('leaf') },
  build(o, m) {
    const { r } = o;
    const y = r + 0.35;
    m.at({ at: [1.75, 0, 0] }, () => {
      m.part(
        o.skin,
        (t) => {
          soft(t, -0.4, 0.4, 0, 0.14, -0.6, 0.6, 0.04);
          for (const s of [-1, 1]) pipe(t, [v(0.1, 0.1, s * 0.45), v(0.1, y, s * 0.1)], 0.06, 6);
        },
        { gloss: 0.6 },
      );
      m.at({ at: [0, y, 0], deg: 90 }, () => {
        m.part(
          o.skin,
          (t) => {
            for (const z of [-0.14, 0.2])
              pipe(
                t,
                Array.from({ length: 25 }, (_, i) => v(cos((i / 24) * TAU) * r, sin((i / 24) * TAU) * r, z)),
                0.055,
                7,
              );
          },
          { gloss: 0.7 },
        );
        m.part(
          'chrome',
          (t) => {
            for (const k of [0.36, 0.68])
              pipe(
                t,
                Array.from({ length: 21 }, (_, i) =>
                  v(cos((i / 20) * TAU) * r * k, sin((i / 20) * TAU) * r * k, -0.2),
                ),
                0.012,
                4,
              );
            for (let i = 0; i < 6; i++)
              pipe(t, [v(0, 0, -0.21), v(cos((i / 6) * TAU) * r, sin((i / 6) * TAU) * r, -0.15)], 0.012, 4);
          },
          shiny,
        );
        m.toy(
          {
            name: 'wind machine',
            on: true,
            sound: 'whirr',
            says: ['Gust. Bluster. Gale. Gerald.', 'Number five is “hold on to your trousers”.'],
          },
          () =>
            m.move({ k: 'spin', axis: [0, 0, 1], at: [0, 0, 0], rate: 1.1 }, () => {
              m.part(
                'sunflower',
                (t) => {
                  for (let i = 0; i < 4; i++) {
                    const g = (i / 4) * TAU;
                    const [c, s] = [cos(g), sin(g)];
                    const [c1, s1] = [cos(g + 0.62), sin(g + 0.62)];
                    facing(
                      t,
                      [
                        v(c * 0.1, s * 0.1, 0.06),
                        v(c * r * 0.88, s * r * 0.88, 0.1),
                        v(c1 * r * 0.9, s1 * r * 0.9, -0.06),
                        v(c1 * 0.12, s1 * 0.12, -0.02),
                      ],
                      [0, 0, -1],
                    );
                    facing(
                      t,
                      [
                        v(c * 0.1, s * 0.1, 0.06),
                        v(c * r * 0.88, s * r * 0.88, 0.1),
                        v(c1 * r * 0.9, s1 * r * 0.9, -0.06),
                        v(c1 * 0.12, s1 * 0.12, -0.02),
                      ],
                      [0, 0, 1],
                    );
                  }
                },
                { gloss: 0.6 },
              );
              m.part('tomato', (t) => pipe(t, [v(0, 0, -0.12), v(0, 0, 0.14)], 0.13, 12), shiny);
            }),
        );
      });
    });
    // Gerald, flat out, on his string.
    m.part(
      'chrome',
      (t) => {
        pipe(t, [v(0.72, 0, 0), v(0.72, 1.35, 0)], 0.045, 7);
        ball(t, 0.72, 1.38, 0, 0.075, 1, 8, 5);
        drum(t, 0.72, 0, 0, 0.06, 0.24, 14, 0.02);
      },
      shiny,
    );
    m.toy(
      {
        name: 'Gerald',
        kind: 'once',
        secs: 3,
        sound: 'whee',
        says: [
          '“IT’S HOLDING! I’M NOT!”',
          'It turned inside out. So did Gerald.',
          '“Is it LUNCH yet?”',
          'He signed up for Accounts.',
        ],
      },
      () =>
        m.move(
          { k: 'swing', axis: [0, 1, 0], at: [0.72, 1.4, 0], by: 0.28, every: 0.4 },
          () =>
            m.move(
              { k: 'swing', axis: [0, 0, 1], at: [0.72, 1.35, 0], by: 0.1, every: 0.7 },
              () => {
                m.part(
                  'tomato',
                  (t) => pipe(t, bend([0.72, 1.3, 0], [0.5, 1.2, 0.02], [0.3, 1.4, 0], 5), 0.022, 5),
                  { gloss: 0.1 },
                );
                m.at({ at: [0.36, 1.42, 0], tip: 90 }, () => {
                  someone(m, folk(0, 'none'), {
                    armL: [-172, -8],
                    armR: [-172, 8],
                    legL: [8, 8],
                    legR: [-16, -6],
                    head: [0, 0],
                  });
                  // Inside out, as it was the day before yesterday.
                  m.part('chrome', (t) => pipe(t, [v(0, 1.42, -0.1), v(0, 2.02, -0.08)], 0.02, 6), shiny);
                  const at = (i: number, r: number, y: number) =>
                    v(cos((i / 8) * TAU) * r, y, -0.08 + sin((i / 8) * TAU) * r);
                  for (const odd of [0, 1])
                    m.part(
                      odd ? 'sunflower' : 'pool',
                      (t) => {
                        for (let i = odd; i < 8; i += 2)
                          for (const s of [-1, 1]) {
                            const n: [number, number, number] = [
                              s * cos(((i + 0.5) / 8) * TAU),
                              -s * 0.7,
                              s * sin(((i + 0.5) / 8) * TAU),
                            ];
                            facing(
                              t,
                              [
                                at(i, 0.62, 2.42),
                                at(i + 1, 0.62, 2.42),
                                at(i + 1, 0.3, 2.08),
                                at(i, 0.3, 2.08),
                              ],
                              n,
                            );
                            facing(t, [at(i, 0.3, 2.08), at(i + 1, 0.3, 2.08), v(0, 1.98, -0.08)], n);
                          }
                      },
                      { gloss: 0.4, crease: 20 },
                    );
                });
              },
              false,
            ),
          false,
        ),
    );
    m.solid(1.3, 2.2, -0.65, 0.65, 2.3);
    m.solid(-1.0, 0.8, -0.3, 0.3, 1.8);
    m.place([0.2, 0, -1.15], 'work', 'work', 180);
  },
});

/** Umbrellas hung up to dry, handle first. Third from the left is a bat. */
export const rail = piece({
  id: 'in_i112_2_rail',
  name: 'Umbrellas on a rail, and a bat',
  shelf: 'walls',
  zero: 'wall',
  params: {
    n: count('How many', 7, 3, 10),
    bat: count('Which is a bat', 4, 0, 9),
    s: size('How big', 1.35, 0.8, 1.8, 0.05),
  },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      const gap = 0.4;
      const w = o.n * gap + 0.2;
      m.part(
        'gold',
        (t) => {
          pipe(t, [v(-w / 2, 0, -0.2), v(w / 2, 0, -0.2)], 0.03, 7);
          for (const s of [-1, 1]) {
            ball(t, s * (w / 2), 0, -0.2, 0.055, 1, 8, 5);
            pipe(t, [v(s * (w / 2 - 0.15), 0, -0.2), v(s * (w / 2 - 0.15), 0, 0)], 0.025, 5);
          }
        },
        shiny,
      );
      for (let i = 0; i < o.n; i++) {
        const x = w / 2 - 0.1 - gap / 2 - i * gap;
        if (i !== o.bat) {
          const c = CS[(i * 3) % 8]!;
          m.part(
            'oak',
            (t) =>
              pipe(
                t,
                [
                  v(x + 0.09, -0.06, -0.2),
                  ...Array.from({ length: 7 }, (_, k) =>
                    v(x + cos((k / 6) * Math.PI) * 0.06 + 0.03, sin((k / 6) * Math.PI) * 0.06, -0.2),
                  ),
                  v(x - 0.03, -0.26, -0.2),
                ],
                0.018,
                5,
              ),
            { gloss: 0.5 },
          );
          m.part(
            c,
            (t) =>
              lathe(
                t,
                [p(0, -1.02), p(0.012, -0.98), p(0.06, -0.62), p(0.095, -0.36), p(0.075, -0.33), p(0, -0.27)],
                8,
                x - 0.03,
                -0.2,
              ),
            { gloss: 0.35, crease: 20 },
          );
          m.part(
            'chrome',
            (t) => pipe(t, [v(x - 0.03, -1.0, -0.2), v(x - 0.03, -1.1, -0.2)], 0.012, 4),
            shiny,
          );
          continue;
        }
        m.toy(
          {
            name: 'bat',
            kind: 'once',
            secs: 2.6,
            sound: 'squeak',
            note: 8,
            says: [
              '“Eep.” (Do you mind? It’s daytime.)',
              'Folds up. Fully automatic. Eats flies.',
              'We’ve sold him twice. He comes back.',
            ],
          },
          () => {
            m.part('soot', (t) => {
              for (const s of [-1, 1])
                pipe(t, [v(x + s * 0.03, 0.03, -0.2), v(x + s * 0.03, -0.3, -0.2)], 0.016, 5);
            });
            m.part(
              'gunmetal',
              (t) => {
                lathe(
                  t,
                  [p(0, -0.88), p(0.05, -0.8), p(0.1, -0.55), p(0.1, -0.35), p(0.04, -0.26), p(0, -0.25)],
                  9,
                  x,
                  -0.2,
                );
              },
              { gloss: 0.3, crease: 20 },
            );
            m.part(
              'dusk',
              (t) => {
                ball(t, x, -0.93, -0.22, 0.1, 0.92, 11, 7);
                for (const s of [-1, 1])
                  pipe(t, [v(x + s * 0.06, -0.98, -0.2), v(x + s * 0.1, -1.12, -0.2)], [0.045, 0.008], 6);
              },
              { gloss: 0.1 },
            );
            for (const s of [-1, 1])
              m.move({ k: 'open', axis: [0, 0, 1], at: [x + s * 0.05, -0.36, -0.2], by: s * 1.35 }, () =>
                m.part(
                  'gunmetal',
                  (t) => {
                    const q = [
                      v(x + s * 0.04, -0.32, -0.23),
                      v(x + s * 0.12, -0.42, -0.24),
                      v(x + s * 0.1, -0.86, -0.26),
                      v(x + s * 0.02, -0.7, -0.3),
                    ];
                    facing(t, q, [0, 0, -1]);
                    facing(t, q, [0, 0, 1]);
                  },
                  { gloss: 0.3 },
                ),
              );
            eyes(m, x, -0.95, -0.31, 0.034, 0.085, [0, 0.4]);
            m.part(
              'snow',
              (t) => {
                for (const s of [-1, 1]) lathe(t, [p(0.012, -0.885), p(0, -0.85)], 5, x + s * 0.02, -0.315);
              },
              flat,
            );
          },
        );
      }
    });
  },
});

/** Small ones go by with the wind up. So does a jellyfish. */
export const line = piece({
  id: 'in_i112_2_belt',
  name: 'Umbrellas, going by',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Length', 4.6, 2, 8, 0.1), skin: skin('two') },
  build(o, m) {
    beltOf(
      m,
      {
        w: o.w,
        n: 5,
        slow: 16,
        skin: o.skin,
        says: [
          'Umbrella. Umbrella. Umbrella. Jellyfish.',
          'Bad luck to open one indoors. We’ve opened nine million.',
          'That last one’s a mushroom. Say nothing.',
        ],
      },
      (i) => {
        if (i === 3) {
          m.move(
            { k: 'bob', way: [0, 0.1, 0], every: 0.9 },
            () => {
              m.part(
                'flamingo',
                (t) => {
                  dome(t, 0, 0.5, 0, 0.3, 0.26, 16, 5);
                  lathe(t, [p(0.3, 0.5), p(0.24, 0.44), p(0, 0.47)], 16);
                },
                { gloss: 1, glow: 0.2 },
              );
              m.part(
                'icing',
                (t) => {
                  for (let k = 0; k < 6; k++) {
                    const g = (k / 6) * TAU;
                    pipe(
                      t,
                      bend(
                        [cos(g) * 0.19, 0.46, sin(g) * 0.19],
                        [cos(g) * 0.3, 0.28, sin(g) * 0.12],
                        [cos(g) * 0.16, 0.04, sin(g) * 0.2],
                        5,
                      ),
                      [0.03, 0.03, 0.028, 0.024, 0.016, 0.01],
                      5,
                    );
                  }
                },
                { gloss: 0.8 },
              );
              eyes(m, 0, 0.58, -0.27, 0.05, 0.14);
            },
            false,
          );
          return;
        }
        if (i === 1) {
          m.part(
            'cream2',
            (t) => lathe(t, [p(0, 0), p(0.1, 0), p(0.075, 0.2), p(0.08, 0.42), p(0, 0.42)], 11),
            { gloss: 0.2 },
          );
          m.part(
            'tomato',
            (t) => {
              dome(t, 0, 0.38, 0, 0.3, 0.28, 16, 5);
            },
            { gloss: 0.6 },
          );
          m.part(
            'snow',
            (t) => {
              for (let k = 0; k < 7; k++) {
                const g = k * 0.95;
                ball(t, cos(g) * 0.23, 0.53 - (k % 2) * 0.05, sin(g) * 0.23, 0.045, 0.7, 7, 4);
              }
            },
            flat,
          );
          return;
        }
        brolly(m, 0.34, 0.68, CS[(i * 3) % 8]!, i % 2 ? 'snow' : 'sunflower', 8);
      },
    );
    m.place([0.8, 0, 0.8], 'work', 'work', 0);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I112-2',
  name: 'Umbrella works',
  w: 13,
  d: 8,
  h: 4.2,
  floor: 'tiles',
  paper: 'stripes',
  paint: { floor: 'periwinkle', floor2: 'dusk' },
  says: [
    'Lovely weather. Is it? What’s it like?',
    'Drip.',
    'I left mine on the bus.',
    'She’s been out there since June. It hasn’t rained out there since June.',
    'He’s not a bat, he’s a prototype. All right, he’s a bat.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -0.4, w: 1.9, h: 2.7, c: 'tomato' },
    { kind: 'window', wall: 'left', along: -0.2, w: 1.7, h: 1.7, up: 1.3, bars: 'cross' },
    { kind: 'window', wall: 'back', along: -5.4, w: 1.1, h: 1.9, up: 1.2, bars: 'middle' },
    { kind: 'window', wall: 'front', along: 4, w: 1.8, h: 1.6, up: 1 },
    { kind: 'window', wall: 'front', along: -4.2, w: 1.8, h: 1.6, up: 1 },
  ],
  pieces: [
    { p: 'in_i112_2_rain', at: [3.1, 0, 1.75], o: { w: 5.4, d: 3.6, h: 4 } },
    { p: 'in_i112_2_rail', wall: ['back', 2.6, 3.3], o: { n: 7, bat: 4 } },
    { p: 'in_i112_2_lady', at: [-0.95, 0, 0.3], deg: 4, o: { h: 3.9 } },
    { p: 'in_i112_2_wind', at: [-3.35, 0, -1.6], deg: -20 },
    { p: 'in_i112_2_belt', at: [-3.7, 0, 2.55], o: { w: 4.6 } },
    { p: 'in_w1_lunch', at: [4.9, 0, -2.3], deg: -26, o: { skin: 'sunflower', s: 1.6 } },
    { p: 'in_w1_lamp', at: [2.6, 0, -1.5], o: { drop: 0.8, skin: 'one' } },
    { p: 'in_w1_lamp', at: [-0.9, 0, -1.6], o: { drop: 0.8, skin: 'one' } },
    { p: 'in_w1_lamp', at: [-4.4, 0, 0.6], o: { drop: 0.8, skin: 'one' } },
    { p: 'in_doormat', at: [-0.4, 0, -3.6], o: { w: 1.5 } },
  ],
};
export default room;
