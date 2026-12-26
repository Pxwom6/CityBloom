import { catSitting } from '../../../kit/shelves/insideHome';
import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import type { RoomMaker } from '../../../../inside/maker';
import {
  ball,
  bend,
  cos,
  drum,
  facing,
  hoop,
  lathe,
  p,
  pipe,
  sin,
  soft,
  v,
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import { around, bedding, disc, flat, lit, matt, satin, shiny } from './_tower';
import { mat } from './_pair';
import { duckling } from './_terraces';

/** A stilt: round, white, with a sleeve of its own colour, as the building's are. */
function stilt(m: RoomMaker, x: number, z: number, h: number, c: string, r = 0.06): void {
  m.part(
    'trim',
    (t) => {
      pipe(t, [v(x, 0, z), v(x, h, z)], r, 10);
      drum(t, x, z, 0, 0.05, r * 1.9, 12, 0.015);
    },
    satin,
  );
  m.part(c, (t) => pipe(t, [v(x, h * 0.28, z), v(x, h * 0.62, z)], r * 1.18, 10), satin);
}

/** The bed, where the damp and the dog can't get at it. */
export const bed = piece({
  id: 'in_r202_3_bed',
  name: 'Bed on stilts',
  shelf: 'beds',
  zero: 'middle',
  solid: 'own',
  params: {
    h: size('How high', 1.72, 1.45, 2.2, 0.05),
    quilt: skin('two', 'Quilt'),
    skin: skin('one', 'Stilts'),
  },
  build(o, m) {
    const [X, Z] = [0.76, 1.0];
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        stilt(m, sx * X, sz * Z, o.h, o.skin);
        m.solidRound(sx * X, sz * Z, 0.09, o.h);
      }
    m.part('trim', (t) => soft(t, -X - 0.1, X + 0.1, o.h - 0.02, o.h + 0.14, -Z - 0.1, Z + 0.1, 0.05), satin);
    m.at({ at: [0, 0, Z + 0.02] }, () =>
      bedding(m, 1.46, 1.95, o.h + 0.12, o.quilt, { kind: 'stripes', c2: 'trim' }),
    );
    m.part(
      'trim',
      (t) => {
        const y = o.h + 0.62;
        pipe(
          t,
          [
            v(-X - 0.06, o.h, Z + 0.06),
            v(-X - 0.06, y, Z + 0.06),
            v(X + 0.06, y, Z + 0.06),
            v(X + 0.06, o.h, Z + 0.06),
          ],
          0.04,
          7,
        );
        for (const x of [-0.4, 0, 0.4]) pipe(t, [v(x, o.h, Z + 0.06), v(x, y, Z + 0.06)], 0.022, 5);
      },
      satin,
    );
    // The ladder, at its foot.
    m.part(
      'larch',
      (t) => {
        for (const s of [-1, 1])
          pipe(t, [v(s * 0.24 - 0.35, 0, -Z - 1), v(s * 0.24 - 0.35, o.h + 0.5, -Z - 0.05)], 0.034, 6);
        for (let i = 1; i < 8; i++) {
          const k = i / 8;
          pipe(
            t,
            [v(-0.59, k * (o.h + 0.5), -Z - 1 + 0.95 * k), v(-0.11, k * (o.h + 0.5), -Z - 1 + 0.95 * k)],
            0.026,
            6,
          );
        }
      },
      { gloss: 0.4 },
    );
    // (No steeper than two up to one along: more than that nobody finds a way up.)
    m.step(-0.66, -0.04, -Z - 1.08, -Z, 0, o.h + 0.3);
    m.step(-X, X, -Z, Z, o.h + 0.3);
  },
});

/** A patch on something round: `at` gives a point of its skin for how far along and how far round it is. */
function patch(
  t: Tris,
  at: (u: number, a: number) => V3,
  u: number,
  a: number,
  ru: number,
  ra: number,
  seed: number,
) {
  const n = 7;
  const q = Array.from({ length: n }, (_, i) => {
    const [b, k] = [(i / n) * 6.28319 + seed, 0.82 + ((i * 3 + seed * 5) % 4) * 0.09];
    return at(u + cos(b) * ru * k, a + sin(b) * ra * k);
  });
  const [mid, x, y] = [at(u, a), at(u + 0.01, a), at(u, a + 0.01)];
  const [e, f] = [
    [x[0] - mid[0], x[1] - mid[1], x[2] - mid[2]],
    [y[0] - mid[0], y[1] - mid[1], y[2] - mid[2]],
  ] as [V3, V3];
  const out: V3 = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
  for (let i = 0; i < n; i++) facing(t, [mid, q[i]!, q[(i + 1) % n]!], out);
}

/** The giraffe, looking to −x: all of him but the neck and what is on it. About 1.6 m to the shoulder. */
function giraffe(m: RoomMaker, c: string, spots: string): void {
  const body = (u: number, a: number, k = 1): V3 => {
    // (Along him from his chest, u 0 to 1, and round him.)
    const x = -0.62 + u * 1.24;
    const r = 0.33 * k * Math.sqrt(Math.max(0, 1 - (2 * u - 1) * (2 * u - 1) * 0.96));
    return [x, 1.4 - x * 0.16 + sin(a) * r, cos(a) * r * 0.86];
  };
  m.part(
    c,
    (t) => {
      const q: Tris = [];
      ball(q, 0, 0, 0, 0.33, 1, 14, 9);
      for (let i = 0; i < q.length; i += 3)
        t.push(q[i]! * 1.88, q[i + 1]! + 1.4 - q[i]! * 1.88 * 0.16, q[i + 2]! * 0.86);
      for (const [x, z, y] of [
        [-0.4, 0.15, 1.35],
        [-0.36, -0.15, 1.35],
        [0.4, 0.14, 1.25],
        [0.44, -0.14, 1.25],
      ] as const)
        pipe(
          t,
          [v(x, y, z), v(x - 0.02, 0.68, z), v(x + 0.02, 0.6, z), v(x, 0.1, z)],
          [0.12, 0.062, 0.068, 0.05],
          8,
        );
      pipe(t, bend([0.6, 1.38, 0], [0.8, 1.3, 0], [0.76, 0.92, 0], 4), [0.04, 0.025, 0.02, 0.018, 0.018], 6);
    },
    matt,
  );
  m.part(
    spots,
    (t) => {
      for (let i = 0; i < 5; i++)
        for (let j = 0; j < 5; j++) {
          const a = -0.5 + j * 0.93 + (i % 2) * 0.45;
          patch(t, (u, b) => body(u, b, 1.012), 0.16 + i * 0.17, a, 0.066, 0.36, i * 2 + j);
        }
      ball(t, 0.76, 0.86, 0, 0.06, 1.7, 7, 5);
    },
    { crease: 0, gloss: 0 },
  );
  m.part(
    'walnut',
    (t) => {
      for (const [x, z] of [
        [-0.4, 0.15],
        [-0.36, -0.15],
        [0.4, 0.14],
        [0.44, -0.14],
      ] as const)
        lathe(t, [p(0, 0), p(0.08, 0), p(0.056, 0.13), p(0, 0.13)], 9, x, z);
    },
    satin,
  );
}

/** His neck from the shoulder up, his head, and a face that has seen the top of the wardrobe. */
const NECK = [v(-0.46, 1.42, 0), v(-0.88, 2.74, 0)] as const;
const alongNeck = (u: number, a: number, k = 1): V3 => {
  const [q, r] = NECK;
  const R = (0.17 - 0.075 * u) * k;
  // (Round it: one way is his own left and right, the other is across the neck.)
  return [
    q[0] + (r[0] - q[0]) * u + sin(a) * R * 0.953,
    q[1] + (r[1] - q[1]) * u + sin(a) * R * 0.303,
    cos(a) * R,
  ];
};
function neck(m: RoomMaker, c: string, spots: string): void {
  const [a, b] = NECK;
  m.part(
    c,
    (t) => {
      pipe(t, [a, b], [0.17, 0.095], 10);
      ball(t, b[0] - 0.03, b[1] + 0.05, 0, 0.145, 0.95, 12, 7);
      pipe(t, [v(b[0] - 0.08, b[1] + 0.05, 0), v(b[0] - 0.3, b[1] - 0.02, 0)], [0.12, 0.085], 9);
      for (const s of [-1, 1]) {
        pipe(t, [v(b[0], b[1] + 0.12, s * 0.07), v(b[0] + 0.03, b[1] + 0.32, s * 0.085)], 0.024, 6);
        pipe(
          t,
          [
            v(b[0] + 0.03, b[1] + 0.1, s * 0.12),
            v(b[0] + 0.06, b[1] + 0.15, s * 0.22),
            v(b[0] + 0.07, b[1] + 0.13, s * 0.31),
          ],
          [0.03, 0.055, 0.01],
          6,
        );
      }
    },
    matt,
  );
  m.part('blush', (t) => ball(t, b[0] - 0.31, b[1] - 0.025, 0, 0.1, 0.92, 11, 7), matt);
  m.part(
    spots,
    (t) => {
      for (let i = 0; i < 6; i++)
        for (let j = 0; j < 3; j++)
          patch(
            t,
            (u, q) => alongNeck(u, q, 1.02),
            0.2 + i * 0.13,
            j * 2.09 + (i % 2) * 1.05,
            0.048,
            0.62,
            i + j * 2,
          );
      for (const s of [-1, 1]) ball(t, b[0] + 0.03, b[1] + 0.34, s * 0.085, 0.042, 1, 7, 5);
      // His mane.
      for (let i = 0; i < 8; i++) {
        const q = alongNeck(0.12 + i * 0.12, 1.5708, 1.08);
        ball(t, q[0], q[1], 0, 0.06, 1.25, 6, 4);
      }
    },
    { crease: 40, gloss: 0 },
  );
  m.part(
    'ink',
    (t) => {
      for (const s of [-1, 1]) {
        ball(t, b[0] - 0.09, b[1] + 0.1, s * 0.122, 0.03, 1.3, 7, 5);
        for (const k of [-1, 0, 1])
          pipe(
            t,
            [
              v(b[0] - 0.09 + k * 0.012, b[1] + 0.13, s * 0.135),
              v(b[0] - 0.09 + k * 0.045, b[1] + 0.17, s * 0.16),
            ],
            0.006,
            3,
          );
        ball(t, b[0] - 0.395, b[1], s * 0.035, 0.012, 1, 5, 3);
      }
      pipe(
        t,
        bend(
          [b[0] - 0.36, b[1] - 0.07, -0.07],
          [b[0] - 0.24, b[1] - 0.13, -0.1],
          [b[0] - 0.18, b[1] - 0.05, -0.1],
          4,
        ),
        0.008,
        4,
      );
    },
    flat,
  );
}

/** A hoop for a neck, level across it, `u` of the way up. */
const hoopOn = (t: Tris, u: number, R: number, r = 0.035): void => {
  const mid = alongNeck(u, 0, 0);
  pipe(
    t,
    Array.from({ length: 17 }, (_, i) => {
      const a = (i / 16) * 6.28319;
      return v(mid[0] + cos(a) * R, mid[1] + cos(a) * R * 0.3, sin(a) * R);
    }),
    r,
    6,
  );
};

/** The bath. The view is wonderful, and it would be fuller if it weren't for the lodger, who thinks it is his. */
export const bath = piece({
  id: 'in_r202_3_bath',
  name: 'Bath on stilts, and a giraffe',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: {
    h: size('How high', 1.25, 1.1, 1.45, 0.05),
    skin: skin('three'),
    c: skin('honey', 'Giraffe'),
    c2: skin('rust', 'His spots'),
  },
  build(o, m) {
    const h = o.h;
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        stilt(m, sx * 0.58, sz * 0.26, h + 0.08, o.skin, 0.05);
        m.solidRound(sx * 0.58, sz * 0.26, 0.08, h);
      }
    const at = (i: number, k: number): V3 => {
      const a = (i / 18) * 6.28319;
      const [c, s] = [cos(a), sin(a)];
      const q = [0.58, 0.86, 0.95, 1.03][k]!;
      return [c * 0.82 * q, h + [0.02, 0.16, 0.5, 0.56][k]! + (k > 1 ? c * c * c * 0.09 : 0), s * 0.42 * q];
    };
    m.toy(
      {
        name: 'bath',
        kind: 'once',
        secs: 3.5,
        sound: 'bubbles',
        says: [
          'The duck gets the taps end.',
          'Mind the drip. It has a long way to go.',
          'It was full a minute ago. Nobody can explain it.',
        ],
      },
      () => {
        m.part(
          o.skin,
          (t) => {
            for (let k = 0; k < 3; k++)
              for (let i = 0; i < 18; i++) quadOut(t, at(i, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k));
          },
          shiny,
        );
        m.part(
          'snow',
          (t) =>
            pipe(
              t,
              Array.from({ length: 19 }, (_, i) => at(i, 3)),
              0.045,
              6,
            ),
          shiny,
        );
        for (let i = 0; i < 5; i++)
          m.move({ k: 'ride', way: [0.1 * ((i % 3) - 1), 0.9, 0], every: 2, phase: i / 5 }, () =>
            m.part('ice', (t) => ball(t, -0.5 + i * 0.25, h + 0.55, -0.1, 0.05 + 0.02 * (i % 3), 1, 8, 5), {
              clear: true,
              gloss: 1,
            }),
          );
      },
    );
    m.part(
      'brass',
      (t) => {
        pipe(t, bend([-0.86, h + 0.5, 0], [-0.86, h + 0.95, 0], [-0.56, h + 0.8, 0], 5), 0.032, 7);
        for (const s of [-1, 1]) drum(t, -0.86, s * 0.13, h + 0.6, h + 0.66, 0.045, 8, 0.01);
      },
      shiny,
    );
    // One drop, on its way down, for ever.
    m.move(
      { k: 'ride', way: [0, -h - 0.02, 0], every: 1.6, phase: 0 },
      () => m.part('pool', (t) => ball(t, -0.2, h + 0.02, -0.18, 0.035, 1.4, 7, 5), shiny),
      false,
    );
    m.part('pool', (t) => disc(t, -0.2, 0.012, -0.18, 0.22, 12, 0.7), flat);

    const [K, G] = [1.17, { at: [1.98, 0, 0] as V3, scale: 1.17 }];
    const hoops = ([1, -1] as const).map((s) => {
      const c = s > 0 ? 'tomato' : 'blue';
      return m.toy(
        {
          name: s > 0 ? 'one hoop' : 'the other hoop',
          kind: 'once',
          secs: 6.5,
          sound: 'whee',
          tread: true,
          note: s > 0 ? 0 : 3,
          then: [['clunk', 0.75, s > 0 ? 0 : 4]],
          says: [
            'Hoopla! He never even looks up.',
            'A hoop each. He’s got the neck for it.',
            'Round the neck is one point. Round the lamp is none.',
          ],
        },
        () => {
          const [x, z] = [1.35 + s * 0.72, -1.72];
          mat(m, x, z, c);
          // (On its way: from whoever stands there, up and over.)
          const to = alongNeck(s > 0 ? 0.3 : 0.52, 0, 0);
          m.far(() =>
            m.passes(
              [to[0] * K + G.at[0] - x, to[1] * K - 0.9, -z],
              () => m.part(c, (t) => hoop(t, x, 0.9, z, 0.28, 0.035, 14, 6), shiny),
              {
                lasts: 0.75,
                up: 1,
              },
            ),
          );
        },
      );
    }) as [number, number];
    let mine = -1;
    m.at(G, () => {
      for (const [x, z] of [
        [-0.38, 0],
        [0.42, 0],
      ] as const)
        m.solidRound(x, z, 0.24, 1.6);
      mine = m.toy(
        {
          name: 'giraffe',
          kind: 'once',
          secs: 7,
          sound: 'swish',
          then: [
            ['glug', 1],
            ['glug', 1.8, 2],
            ['glug', 2.6, 4],
            ['quack', 3.4],
            ['parp', 5],
          ],
          says: [
            'So THAT’S where the bath water goes.',
            '“At last,” says the giraffe, “a sink at the right height.”',
            'He came with the flat. He does the high shelves.',
            'Slurp. The duck has run aground.',
          ],
        },
        () => {
          giraffe(m, o.c, o.c2);
          m.cue({ after: 0.05, lasts: 5.6 }, () =>
            m.move(
              { k: 'open', axis: [0, 0, 1], at: [NECK[0][0], NECK[0][1], 0], by: 1.13, time: 0.5 },
              () => {
                neck(m, o.c, o.c2);
                // What gets thrown over it.
                hoops.forEach((toy, i) => {
                  const u = i ? 0.52 : 0.3;
                  m.of(toy, () =>
                    m.appear(
                      alongNeck(u, 0, 0),
                      () =>
                        m.move(
                          { k: 'spin', axis: [-0.303, 0.953, 0], at: alongNeck(u, 0, 0), rate: 0.9 },
                          () => {
                            m.at({ at: [0.09, 0, 0] }, () => {
                              m.part(i ? 'blue' : 'tomato', (t) => hoopOn(t, u, 0.26 - i * 0.02), shiny);
                              m.part(
                                'snow',
                                (t) => {
                                  const mid = alongNeck(u, 0, 0);
                                  for (const k of [0, 1, 2, 3]) {
                                    const [a, b] = [cos(k * 1.571), sin(k * 1.571)];
                                    const R = 0.26 - i * 0.02;
                                    ball(t, mid[0] + a * R, mid[1] + a * R * 0.3, b * R, 0.046, 1, 7, 4);
                                  }
                                },
                                shiny,
                              );
                            });
                          },
                        ),
                      { after: 0.72, lasts: 5.6, flat: true },
                    ),
                  );
                });
                m.pair(
                  hoops[0],
                  hoops[1],
                  {
                    at: [NECK[1][0], NECK[1][1] + 0.4, 0],
                    after: 0.9,
                    then: [
                      ['chime', 0.9],
                      ['cheer', 1.1],
                    ],
                    says: [
                      'Two! And a gold one for the pair of you.',
                      'He’s wearing it. That’s the prize AND the giraffe.',
                      'Bullseye. Well: giraffe’s ear.',
                    ],
                  },
                  () => {
                    const [x, y] = [NECK[1][0] + 0.02, NECK[1][1] + 0.27];
                    m.move({ k: 'spin', axis: [0, 1, 0], at: [x, y, 0], rate: 1.1 }, () => {
                      m.part(
                        'gold',
                        (t) => {
                          hoop(t, x + 0.05, y, 0, 0.21, 0.04, 16, 6);
                          for (let i = 0; i < 5; i++)
                            ball(
                              t,
                              x + 0.05 + cos(i * 1.257) * 0.21,
                              y + 0.06,
                              sin(i * 1.257) * 0.21,
                              0.035,
                              1.5,
                              6,
                              4,
                            );
                        },
                        { gloss: 1, glow: 0.25 },
                      );
                    });
                    for (let i = 0; i < 8; i++)
                      m.move(
                        {
                          k: 'ride',
                          way: [cos(i * 2.4) * 0.5, -1.5, sin(i * 2.4) * 0.4],
                          every: 1.5 + (i % 3) * 0.3,
                          phase: i / 8,
                        },
                        () =>
                          m.part(
                            ['tomato', 'blue', 'gold', 'snow'][i % 4]!,
                            (t) =>
                              ball(
                                t,
                                x + cos(i * 2.4) * 0.35,
                                y + 0.25,
                                sin(i * 2.4) * 0.3,
                                0.045,
                                0.5,
                                6,
                                4,
                              ),
                            {
                              casts: false,
                            },
                          ),
                      );
                  },
                );
              },
            ),
          );
        },
      );
    });
    // What is left of the bath, by the time he has had enough.
    m.of(mine, () =>
      m.cue({ after: 0.9, lasts: 5.2 }, () =>
        m.move({ k: 'open', way: [0, -0.3, 0], time: 1.6 }, () =>
          m.at({ at: [0, h, 0] }, () => {
            m.part('pool', (t) => disc(t, 0, 0.45, 0, 0.7, 18, 0.48), shiny);
            m.part(
              'snow',
              (t) =>
                around(7, (c, s, i) =>
                  ball(
                    t,
                    -0.2 + c * (0.26 + 0.14 * (i % 2)),
                    0.47,
                    s * 0.2,
                    0.08 + 0.02 * (i % 3),
                    0.8,
                    7,
                    4,
                  ),
                ),
              matt,
            );
            m.at({ at: [-0.2, 0.46, -0.04], deg: 60 }, () => duckling(m, 'sunflower', 1));
          }),
        ),
      ),
    );
  },
});

const quadOut = (t: number[], a: V3, b: V3, c: V3, d: V3) => {
  // (Both sides: it is looked down into.)
  t.push(...a, ...b, ...c, ...a, ...c, ...d, ...a, ...c, ...b, ...a, ...d, ...c);
};

/** The dog's bowl is on a stilt as well. Everybody but the dog thought it was fair. */
export const bowl = piece({
  id: 'in_r202_3_bowl',
  name: 'Dog bowl on a stilt',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: { h: size('How high', 1.15, 0.4, 1.6, 0.05), skin: skin('oak', 'Dog') },
  build(o, m) {
    m.solidRound(0, 0, 0.16, o.h);
    stilt(m, 0, 0, o.h, 'two', 0.045);
    m.part(
      'tomato',
      (t) =>
        lathe(
          t,
          [
            p(0, o.h),
            p(0.13, o.h),
            p(0.2, o.h + 0.13),
            p(0.17, o.h + 0.14),
            p(0.13, o.h + 0.07),
            p(0, o.h + 0.06),
          ],
          16,
        ),
      shiny,
    );
    m.part(
      'snow',
      (t) => {
        pipe(t, [v(-0.09, o.h + 0.16, 0), v(0.09, o.h + 0.16, 0)], 0.028, 6);
        for (const s of [-1, 1])
          for (const q of [-1, 1]) ball(t, s * 0.11, o.h + 0.16 + q * 0.025, 0, 0.035, 1, 7, 4);
      },
      satin,
    );
    // The dog, on its hind legs, very nearly tall enough.
    m.solidRound(0.36, 0, 0.2, 0.9);
    m.toy(
      {
        name: 'dog',
        kind: 'once',
        secs: 2.2,
        sound: 'woof',
        says: ['Nearly.', 'He’s asked for stilts for his birthday.', 'He gets it down for him. In a minute.'],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.14, 0], every: 0.55 }, () =>
          m.at({ at: [0.36, 0, 0], deg: 90 }, () => {
            m.part(
              o.skin,
              (t) => {
                pipe(t, [v(0, 0.2, 0.06), v(0, 0.42, 0.03), v(0, 0.66, -0.03)], [0.13, 0.14, 0.11], 10);
                ball(t, 0, 0.84, -0.06, 0.13, 0.95, 11, 6);
                pipe(t, [v(0, 0.85, -0.13), v(0, 0.87, -0.26)], [0.07, 0.05], 8);
                for (const s of [-1, 1]) {
                  pipe(t, [v(s * 0.08, 0.22, 0.06), v(s * 0.09, 0.03, 0.02)], [0.065, 0.05], 7);
                  pipe(t, [v(s * 0.1, 0.6, -0.06), v(s * 0.1, 0.72, -0.27)], [0.045, 0.04], 6);
                }
                pipe(
                  t,
                  bend([0, 0.18, 0.16], [0, 0.18, 0.34], [0, 0.36, 0.34], 3),
                  [0.035, 0.03, 0.025, 0.015],
                  5,
                );
              },
              matt,
            );
            m.part(
              `${o.skin}-`,
              (t) => {
                for (const s of [-1, 1])
                  pipe(
                    t,
                    [v(s * 0.1, 0.93, -0.03), v(s * 0.17, 0.8, 0.0), v(s * 0.16, 0.7, 0)],
                    [0.03, 0.055, 0.03],
                    6,
                  );
              },
              matt,
            );
            m.part(
              'ink',
              (t) => {
                ball(t, 0, 0.89, -0.27, 0.03, 0.8, 7, 4);
                for (const s of [-1, 1]) ball(t, s * 0.055, 0.9, -0.165, 0.018, 1.1, 6, 4);
              },
              shiny,
            );
            m.part('tomato', (t) => hoop(t, 0, 0.72, -0.045, 0.105, 0.02, 12, 5), satin);
          }),
        ),
    );
  },
});

/** Stilts by the door, in pairs, as other people have shoes. */
export const pairs = piece({
  id: 'in_r202_3_pairs',
  name: 'Stilts in pairs',
  shelf: 'storage',
  zero: 'wall',
  params: { n: count('Pairs', 3, 1, 4) },
  build(o, m) {
    const w = o.n * 0.5;
    m.part(
      'larch',
      (t) => {
        soft(t, -w / 2, w / 2, 1.28, 1.36, -0.1, 0, 0.02);
        soft(t, -w / 2, w / 2, 0, 0.05, -0.34, -0.02, 0.02);
      },
      { gloss: 0.4 },
    );
    const skins = ['tomato', 'sunflower', 'lagoon', 'plum'];
    const one = (x: number, h: number, c: string) => {
      m.part('birch', (t) => pipe(t, [v(x, 0.04, -0.2), v(x, h, -0.1)], 0.028, 7), { gloss: 0.4 });
      m.part(
        c,
        (t) => {
          soft(t, x - 0.05, x + 0.05, 0.42, 0.52, -0.42, -0.16, 0.025);
          pipe(t, [v(x, h - 0.16, -0.107), v(x, h + 0.01, -0.1)], 0.036, 7);
        },
        satin,
      );
    };
    for (let i = 0; i < o.n; i++) {
      const x = -w / 2 + 0.25 + i * 0.5;
      const h = 1.95 - i * 0.28;
      const make = () =>
        m.move({ k: 'bob', way: [0, 0.12, 0], every: 0.5 }, () => one(x - 0.1, h, skins[i]!), i === 0);
      const other = () =>
        m.move(
          { k: 'bob', way: [0, 0.12, 0], every: 0.5, phase: 0.5 },
          () => one(x + 0.1, h, skins[i]!),
          i === 0,
        );
      if (i === 0)
        m.toy(
          {
            name: 'stilts',
            kind: 'once',
            secs: 3,
            sound: 'clunk',
            says: ['Outdoor stilts off, please.', 'Hers, his, and the small ones are for the cat.'],
          },
          () => {
            make();
            other();
          },
        );
      else {
        one(x - 0.1, h, skins[i]!);
        one(x + 0.1, h, skins[i]!);
      }
    }
  },
});

/** A chest nobody can reach, and the only one who likes it that way. */
export const chest = piece({
  id: 'in_r202_3_chest',
  name: 'Chest on long legs, with a cat',
  shelf: 'storage',
  zero: 'back',
  solid: 'own',
  params: { h: size('Legs', 1.15, 0.4, 1.6, 0.05), skin: skin('one'), cat: skin('ginger', 'Cat') },
  build(o, m) {
    const h = o.h;
    for (const sx of [-1, 1])
      for (const z of [-0.09, -0.41]) {
        stilt(m, sx * 0.4, z, h, 'three', 0.042);
        m.solidRound(sx * 0.4, z, 0.07, h);
      }
    m.part(o.skin, (t) => soft(t, -0.5, 0.5, h, h + 0.72, -0.5, 0, 0.04), satin);
    m.part(
      `${o.skin}+`,
      (t) => {
        for (let i = 0; i < 3; i++)
          soft(t, -0.44, 0.44, h + 0.06 + i * 0.22, h + 0.25 + i * 0.22, -0.53, -0.48, 0.015);
      },
      satin,
    );
    m.part(
      'brass',
      (t) => {
        for (let i = 0; i < 3; i++)
          for (const s of [-1, 1]) ball(t, s * 0.2, h + 0.155 + i * 0.22, -0.545, 0.026, 1, 6, 4);
      },
      shiny,
    );
    // (A sock on its way out.)
    m.part(
      'sunflower',
      (t) =>
        pipe(
          t,
          [v(0.05, h + 0.24, -0.53), v(0.06, h + 0.05, -0.57), v(-0.02, h - 0.03, -0.57)],
          [0.05, 0.045, 0.04],
          6,
        ),
      matt,
    );
    m.toy(
      {
        name: 'cat',
        kind: 'once',
        secs: 2,
        sound: 'meow',
        says: ['He is the only one who likes it like this.', '“Finally,” says the cat, “a normal house.”'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 1, 0], at: [0.08, 0, -0.25], by: 0.25, every: 0.9 }, () =>
          m.at({ at: [0.08, h + 0.72, -0.24], deg: 10, scale: 1.15 }, () => catSitting(m, o.cat)),
        ),
    );
  },
});

/** A lamp that has gone the whole way. */
export const lamp = piece({
  id: 'in_r202_3_lamp',
  name: 'Lamp on a tripod of stilts',
  shelf: 'lights',
  zero: 'middle',
  solid: 'round',
  params: { h: size('How high', 1.9, 1, 2.6, 0.1), skin: skin('two') },
  build(o, m) {
    m.part(
      'trim',
      (t) =>
        around(
          3,
          (c, s) => pipe(t, [v(c * 0.3, 0, s * 0.3), v(c * 0.04, o.h, s * 0.04)], [0.03, 0.022], 7),
          0.3,
        ),
      satin,
    );
    m.toy(
      {
        name: 'tall lamp',
        sound: 'click',
        dusk: true,
        says: ['There’s a very long string.', 'Changing the bulb is a whole Sunday.'],
      },
      () => {
        m.part(
          o.skin,
          (t) =>
            lathe(t, [p(0.34, o.h - 0.12), p(0.2, o.h + 0.26), p(0.18, o.h + 0.26), p(0.32, o.h - 0.12)], 18),
          { glow: 0.65, casts: false },
        );
        m.part('bulb', (t) => ball(t, 0, o.h + 0.02, 0, 0.09, 1.1, 9, 6), lit);
        m.part('trim', (t) => pipe(t, [v(0.16, o.h, -0.05), v(0.16, o.h - 0.75, -0.05)], 0.008, 4));
        m.part('brass', (t) => ball(t, 0.16, o.h - 0.78, -0.05, 0.03, 1, 7, 4), shiny);
        m.lamp([0, o.h - 0.05, 0], 'bulb', 1.2, 5.4);
      },
    );
  },
});

/** The lodger. He came with the flat, and he does the high shelves. */
export const heron = piece({
  id: 'in_r202_3_heron',
  name: 'Heron with the paper',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('powder') },
  build(o, m) {
    m.part(
      'marigold',
      (t) => {
        pipe(t, [v(0.05, 0.02, 0), v(0.05, 0.52, 0.03), v(0.05, 0.95, 0)], 0.018, 6);
        pipe(t, [v(-0.04, 0.95, 0), v(-0.06, 0.62, -0.16), v(-0.03, 0.55, 0.1)], 0.018, 6);
        for (const a of [-0.5, 0, 0.5])
          pipe(t, [v(0.05, 0.015, 0), v(0.05 + a * 0.16, 0.012, -0.14)], 0.013, 4);
      },
      satin,
    );
    m.toy(
      {
        name: 'heron',
        kind: 'once',
        secs: 2.6,
        sound: 'swish',
        says: [
          'He came with the flat.',
          'He does the high shelves, and the fish.',
          '“Hm,” says the heron. He’s on the weather.',
        ],
      },
      () => {
        m.part(
          o.skin,
          (t) => {
            ball(t, 0, 1.08, 0.06, 0.17, 1.05, 12, 7);
            pipe(t, [v(0, 1.06, 0.16), v(0, 0.95, 0.36)], [0.1, 0.03], 7);
          },
          matt,
        );
        m.part(
          'dusk',
          (t) => {
            for (const s of [-1, 1])
              pipe(
                t,
                [v(s * 0.13, 1.18, 0), v(s * 0.18, 1.06, 0.08), v(s * 0.1, 0.94, 0.26)],
                [0.05, 0.085, 0.02],
                7,
              );
          },
          matt,
        );
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 1.2, -0.05], by: 0.12, every: 1.3 }, () => {
          m.part(
            'snow',
            (t) => {
              pipe(
                t,
                bend([0, 1.18, -0.06], [0, 1.36, -0.34], [0, 1.58, -0.12], 6),
                [0.075, 0.055, 0.045, 0.045, 0.045, 0.05],
                8,
              );
              ball(t, 0, 1.62, -0.13, 0.085, 0.9, 10, 6);
            },
            matt,
          );
          m.part(
            'marigold',
            (t) => pipe(t, [v(0, 1.62, -0.19), v(0, 1.58, -0.47)], [0.035, 0.008], 6),
            shiny,
          );
          m.part(
            'dusk-',
            (t) => pipe(t, [v(0, 1.69, -0.12), v(0, 1.68, 0.02), v(0, 1.6, 0.2)], [0.035, 0.03, 0.008], 5),
            matt,
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.062, 1.65, -0.18, 0.015, 1, 6, 4);
            },
            shiny,
          );
        });
        // The paper, held in a wing.
        m.at({ at: [0, 1.12, -0.5], lean: -14 }, () => {
          m.part(
            'milk',
            (t) => {
              for (const s of [-1, 1])
                soft(t, Math.min(0, s * 0.34), Math.max(0, s * 0.34), -0.24, 0.24, -0.01, 0.01, 0.005);
            },
            matt,
          );
          m.part(
            'steel',
            (t) => {
              for (const s of [-1, 1])
                for (let i = 0; i < 5; i++)
                  soft(
                    t,
                    s * 0.17 - 0.12,
                    s * 0.17 + 0.12 - (i % 2) * 0.06,
                    0.16 - i * 0.085,
                    0.185 - i * 0.085,
                    -0.016,
                    -0.01,
                    0.002,
                  );
            },
            flat,
          );
        });
      },
    );
  },
});

/** The slab on stilts: the building got the idea first, and then it was the furniture. */
const room: RoomRecipe = {
  v: 1,
  id: 'R202-3',
  name: 'Slab on stilts',
  w: 9,
  d: 6.2,
  h: 3.7,
  floor: 'boards',
  paper: 'plain',
  dim: 0.2,
  paint: {
    wall: 'lagoon',
    floor: 'lavender',
    floor2: 'violet',
    trim: 'snow',
    wood: 'larch',
    one: 'lagoon',
    two: 'marigold',
    three: 'coral',
  },
  openings: [
    { kind: 'door', wall: 'front', along: 0.4, w: 1.1, h: 2.4, c: 'coral' },
    { kind: 'window', wall: 'front', along: 2.8, w: 1.6, h: 1.4 },
    { kind: 'window', wall: 'back', along: -0.3, w: 2, h: 1.75, up: 1.3, bars: 'middle' },
    { kind: 'window', wall: 'back', along: 2.9, w: 1.8, h: 1.2, up: 2, bars: 'middle' },
    { kind: 'window', wall: 'left', along: -0.2, w: 1.3, h: 1.2, up: 1.5, bars: 'middle' },
  ],
  pieces: [
    { p: 'in_r202_3_bed', at: [3.1, 0, 1.85] },
    { p: 'in_fridge', at: [3.1, 0, 2.95], o: { who: 'penguin', skin: 'three' } },
    { p: 'in_r202_3_chest', wall: ['back', -1.15] },
    { p: 'in_r202_3_bath', at: [-2.85, 0, 2.3], deg: 0 },
    { p: 'in_r202_3_bowl', at: [-0.75, 0, -1.5], deg: 0 },
    { p: 'in_r202_3_heron', at: [-1.85, 0, -1.2], deg: 25 },
    { p: 'in_r202_3_lamp', at: [-4, 0, 0.75], o: { h: 2.1 } },
    { p: 'in_r202_3_pairs', wall: ['left', -2.3], o: { n: 3 } },
    { p: 'in_counter', wall: ['left', -0.45], o: { w: 1.7, skin: 'one', has: 'both' } },
    {
      p: 'in_table',
      at: [1.55, 0, -0.95],
      o: { w: 1.4, d: 0.8, h: 1.05, places: 4, laid: 'cake', skin: 'larch' },
    },
    ...(
      [
        [1.2, -1.75, 180],
        [1.9, -1.75, 180],
        [1.2, -0.15, 0],
        [1.9, -0.15, 0],
      ] as const
    ).map(([x, z, deg], i) => ({
      p: 'in_stool',
      at: [x, 0, z] as [number, number, number],
      deg,
      o: { h: 0.85, skin: i % 2 ? 'two' : 'three', leg: 'snow' },
    })),
    { p: 'in_pendant', at: [1.55, 0, -0.95], o: { kind: 'cone', drop: 1.1, skin: 'one' } },
    { nook: 'bed', wall: ['right', 1.75] },
    { nook: 'bed', wall: ['right', 0.35] },
    { nook: 'fond', at: [0.35, 0, 1.2], deg: 15 },
    { p: 'in_doormat', at: [0.4, 0, -2.7] },
  ],
};
export default room;
