import type { RoomRecipe } from '../../../../inside/recipe';
import { piece, size, skin } from '../../../../inside/furniture';
import {
  ball,
  bend,
  board,
  cos,
  drum,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  star,
  v,
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import { shiny, satin, matt, flat, TAU, rod, around, mat, lamp, bird, roundWalls, sheet } from './_terraces';

/** Gold bars, with room between them for a person to put an arm out and wave. */
export const bars = piece({
  id: 'in_r122_2_bars',
  name: 'Bars of the cage',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 1.8, 0.4, 5, 0.01),
    h: size('Height', 3.7, 2, 6, 0.05),
    skin: skin('gold'),
    low: skin('sunflower', 'Tray'),
  },
  build(o, m) {
    const w = o.w / 2 + 0.02;
    m.part(
      o.low,
      (t) => {
        soft(t, -w, w, 0, 0.46, -0.07, 0, 0.02);
        soft(t, -w, w, 0.42, 0.52, -0.13, 0, 0.03);
      },
      satin,
    );
    m.part(
      o.skin,
      (t) => {
        const n = Math.max(1, Math.round(o.w / 0.36));
        for (let i = 0; i <= n; i++) {
          const x = -o.w / 2 + (i * o.w) / n;
          pipe(
            t,
            [v(x, 0.5, -0.07), v(x, o.h - 0.75, -0.08), v(x, o.h - 0.35, -0.16), v(x, o.h - 0.08, -0.34)],
            0.021,
            5,
          );
        }
        for (const y of [1.55, o.h - 0.75]) rod(t, v(-w, y, -0.09), v(w, y, -0.09), 0.026, 5);
        rod(t, v(-w, o.h - 0.08, -0.34), v(w, o.h - 0.08, -0.34), 0.03, 5);
      },
      shiny,
    );
  },
});

/** It goes higher than it looks, and it comes back with the tea still in the cup. */
export const swing = piece({
  id: 'in_r122_2_swing',
  name: 'Armchair on a swing',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: { h: size('To the ceiling', 3.6, 2, 6, 0.05), skin: skin('verdigris') },
  build(o, m) {
    m.solid(-0.55, 0.55, -0.45, 0.45, 1.2);
    m.toy(
      {
        name: 'swing',
        kind: 'once',
        secs: 6,
        sound: 'creak',
        says: [
          'Wheee. Mind the bell.',
          'Creak. That’s how one gets down to breakfast.',
          'He’s been over the top. Once. He doesn’t discuss it.',
          'Higher! (Not higher. There’s soup.)',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, o.h, 0], by: 0.17, every: 2.6 }, () => {
          m.part(
            'gold',
            (t) => {
              for (const s of [-1, 1]) {
                rod(t, v(s * 0.56, 0.42, 0), v(s * 0.5, o.h, 0), 0.016, 5);
                ball(t, s * 0.56, 0.42, 0, 0.055, 1, 8, 5);
              }
            },
            shiny,
          );
          m.part('oak', (t) => drumX(t, 0.42, 0, 0.05, 0.66), satin);
          m.part(
            o.skin,
            (t) => {
              soft(t, -0.44, 0.44, 0.44, 0.66, -0.38, 0.36, 0.08);
              soft(t, -0.44, 0.44, 0.5, 1.36, 0.18, 0.42, 0.11);
              for (const s of [-1, 1]) soft(t, s * 0.4 - 0.1, s * 0.4 + 0.1, 0.5, 0.88, -0.38, 0.36, 0.08);
            },
            matt,
          );
          m.part('sunflower', (t) => soft(t, -0.2, 0.2, 0.68, 1.02, 0.02, 0.18, 0.07), matt);
          m.part(
            'snow',
            (t) => {
              lathe(t, [p(0, 0.88), p(0.04, 0.88), p(0.06, 0.97), p(0, 0.95)], 9, 0.4, -0.16);
            },
            shiny,
          );
        }),
    );
  },
});
const drumX = (t: Tris, y: number, z: number, r: number, l: number): void =>
  rod(t, v(-l, y, z), v(l, y, z), r, 8);

/** Who's a pretty boy, then? Every morning. It has never once said "you". */
export const mirror = piece({
  id: 'in_r122_2_mirror',
  name: 'Mirror with a bell on it',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('tomato') },
  build(o, m) {
    m.solid(-0.42, 0.42, -0.28, 0.28, 1.8);
    m.part(
      'oak',
      (t) => {
        for (const s of [-1, 1]) {
          rod(t, v(s * 0.5, 0, 0.04), v(s * 0.5, 1.5, 0.04), 0.035, 7);
          rod(t, v(s * 0.5, 0.03, -0.26), v(s * 0.5, 0.03, 0.26), 0.035, 7);
          ball(t, s * 0.5, 1.53, 0.04, 0.055, 1, 8, 5);
        }
      },
      satin,
    );
    m.toy(
      {
        name: 'mirror',
        kind: 'once',
        secs: 2.6,
        sound: 'bell',
        says: [
          'Ting! Who’s a pretty boy, then?',
          'Ting! …It’s you. It’s definitely you.',
          'He’s been looking at himself since ten.',
          'Ting! “Hello.” Ting! “Hello.”',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 1.15, 0.04], by: 0.16, every: 0.8 }, () => {
          m.part(o.skin, (t) => board(t, round(26, 0.5, 0, 1.15), 0, 0.09, 0.02), shiny);
          m.part('silver', (t) => board(t, round(24, 0.42, 0, 1.15), -0.012, 0.03, 0.006), { gloss: 1 });
          m.part(
            'ice',
            (t) => {
              board(t, [p(-0.28, 1.2), p(-0.2, 1.12), p(0.06, 1.44), p(-0.02, 1.5)], -0.02, 0.012);
              board(t, [p(-0.08, 1.02), p(-0.04, 0.98), p(0.2, 1.28), p(0.16, 1.32)], -0.02, 0.012);
            },
            flat,
          );
          m.part(
            'gold',
            (t) => {
              rod(t, v(0, 0.66, 0.02), v(0, 0.56, 0.0), 0.012, 4);
              lathe(t, [p(0.13, 0.3), p(0.1, 0.36), p(0.08, 0.5), p(0.03, 0.56), p(0, 0.57)], 13, 0, 0);
              ball(t, 0, 0.3, 0, 0.04, 1, 7, 4);
            },
            shiny,
          );
        }),
    );
  },
});

/** The cage in the middle of the cage. The canary has the same flat, and keeps it tidier. */
export const canary = piece({
  id: 'in_r122_2_canary',
  name: 'Canary, at home',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    m.solidRound(0, 0, 0.5, 0.75);
    m.part(
      'oak',
      (t) => {
        drum(t, 0, 0, 0.6, 0.67, 0.52, 22, 0.015);
        rod(t, v(0, 0.05, 0), v(0, 0.62, 0), 0.06, 8);
        drum(t, 0, 0, 0, 0.06, 0.32, 14, 0.02);
      },
      satin,
    );
    m.part('snow', (t) => around(18, (_, c, s) => ball(t, c * 0.5, 0.665, s * 0.5, 0.045, 0.45, 6, 3)), matt);
    m.at({ at: [0, 0.68, 0] }, () => {
      m.part('sunflower', (t) => drum(t, 0, 0, 0, 0.09, 0.4, 20, 0.02), satin);
      m.part(
        'gold',
        (t) => {
          around(16, (_, c, s) =>
            pipe(
              t,
              [
                v(c * 0.385, 0.08, s * 0.385),
                v(c * 0.385, 0.6, s * 0.385),
                v(c * 0.3, 0.82, s * 0.3),
                v(0, 0.95, 0),
              ],
              0.008,
              3,
            ),
          );
          for (const y of [0.32, 0.6])
            pipe(
              t,
              Array.from({ length: 21 }, (_, i) =>
                v(cos((i * TAU) / 20) * 0.388, y, sin((i * TAU) / 20) * 0.388),
              ),
              0.01,
              3,
            );
          ball(t, 0, 0.97, 0, 0.035, 1, 7, 4);
        },
        shiny,
      );
      // The very same flat: swing, mirror, bed, stove, table. And a smaller cage.
      m.part(
        'verdigris',
        (t) => {
          soft(t, -0.05, 0.05, 0.25, 0.29, -0.04, 0.05, 0.012);
          soft(t, -0.05, 0.05, 0.27, 0.38, 0.02, 0.05, 0.012);
          soft(t, 0.2, 0.3, 0.09, 0.2, -0.06, 0.08, 0.01);
        },
        matt,
      );
      m.part(
        'gold',
        (t) => {
          for (const s of [-1, 1]) rod(t, v(s * 0.06, 0.26, 0), v(s * 0.05, 0.86, 0), 0.005, 3);
        },
        shiny,
      );
      m.part(
        'tomato',
        (t) => {
          board(t, round(11, 0.055, 0.14, 0.17), 0.2, 0.02);
          soft(t, -0.3, -0.16, 0.09, 0.15, -0.02, 0.18, 0.015);
        },
        satin,
      );
      m.part(
        'snow',
        (t) => {
          board(t, round(11, 0.043, 0.14, 0.17), 0.193, 0.012);
          soft(t, -0.29, -0.17, 0.12, 0.165, 0.1, 0.18, 0.015);
        },
        satin,
      );
      m.part(
        'oak',
        (t) => {
          drum(t, 0.02, -0.2, 0.16, 0.175, 0.07, 11);
          rod(t, v(0.02, 0.09, -0.2), v(0.02, 0.17, -0.2), 0.012, 4);
        },
        satin,
      );
      m.part(
        'gold',
        (t) => {
          lathe(t, [p(0.028, 0.175), p(0.028, 0.215), p(0, 0.24)], 9, 0.02, -0.2);
        },
        shiny,
      );
      m.toy(
        {
          name: 'canary',
          kind: 'once',
          secs: 2.6,
          sound: 'tweet',
          says: [
            'Tweet. “Who are you talking to?”',
            '“Nice place. Bit big.”',
            '“Mine’s got a view of yours.”',
            '“Do you two ever go OUT?”',
          ],
        },
        () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0.0, 0.3, -0.02], by: 0.14, every: 0.5 }, () =>
            m.at({ at: [-0.09, 0.09, -0.24], deg: 14, scale: 0.62 }, () =>
              bird(m, 'sunflower', { belly: 'butter', wing: 'amber', beak: 'tomato' }),
            ),
          ),
      );
    });
  },
});

/** Seed, honey, and string. It's nicer than it looks. */
export const seedBell = piece({
  id: 'in_r122_2_seed',
  name: 'Seed bell',
  shelf: 'kitchen',
  zero: 'ceiling',
  solid: 'none',
  params: { drop: size('How far down', 1.8, 0.4, 3, 0.05) },
  build(o, m) {
    const y = -o.drop;
    m.toy(
      {
        name: 'seed bell',
        kind: 'once',
        secs: 2.4,
        sound: 'thump',
        says: ['Crunch. Lunch.', 'Dinner’s on the string.', 'It’s the big one. It’s for Christmas.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.12, every: 1.2 }, () => {
          m.part(
            'tomato',
            (t) => {
              rod(t, v(0, 0, 0), v(0, y + 0.52, 0), 0.014, 4);
              for (const s of [-1, 1]) ball(t, s * 0.09, y + 0.56, 0, 0.07, 0.55, 8, 4);
            },
            matt,
          );
          m.part(
            'waffle',
            (t) =>
              lathe(
                t,
                [
                  p(0, y),
                  p(0.27, y),
                  p(0.28, y + 0.07),
                  p(0.19, y + 0.2),
                  p(0.15, y + 0.4),
                  p(0.07, y + 0.5),
                  p(0, y + 0.52),
                ],
                16,
              ),
            matt,
          );
          const at = (i: number): V3 => {
            const k = (i * 0.618) % 1;
            const h = 0.04 + k * 0.42;
            const r = h < 0.2 ? 0.275 - (h - 0.05) * 0.5 : 0.2 - (h - 0.2) * 0.22;
            const a = i * 2.4;
            return v(cos(a) * r, y + h, sin(a) * r);
          };
          for (const [c, k] of [
            ['cream2', 0],
            ['umber', 1],
            ['sunflower', 2],
          ] as const)
            m.part(
              c,
              (t) => {
                for (let i = k; i < 54; i += 3) {
                  const [x, h, z] = at(i);
                  ball(t, x, h, z, 0.023, 1.3, 5, 3);
                }
              },
              satin,
            );
        }),
    );
  },
});

/** Yesterday's. It's changed on Saturdays. */
export const papers = piece({
  id: 'in_r122_2_papers',
  name: 'Newspaper on the floor',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How far', 2.6, 0.5, 5, 0.1) },
  build(o, m) {
    const n = 17;
    const sheets = Array.from({ length: n }, (_, i) => {
      const a = i * 2.4;
      const r = o.r * Math.sqrt((i + 0.4) / n);
      return { x: cos(a) * r, z: sin(a) * r * 0.72, deg: ((i * 47) % 70) - 35, y: 0.008 + (i % 6) * 0.0016 };
    });
    sheets.forEach(({ x, z, deg, y }, i) =>
      m.at({ at: [x, y, z], deg }, () => {
        m.part(i % 3 ? 'snow' : 'ivory', (t) => mat(t, -0.4, 0.4, -0.28, 0.28, 0), flat);
        m.part(
          'ash',
          (t) => {
            for (const s of [-1, 1]) {
              mat(t, s * 0.2 - 0.15, s * 0.2 + 0.15, -0.23, -0.17, 0.001);
              for (let k = 0; k < 3; k++)
                if ((i + k + s) % 4)
                  mat(
                    t,
                    s * 0.2 - 0.15,
                    s * 0.2 + 0.15 - ((k * 5 + i) % 3) * 0.05,
                    0.05 + k * 0.07,
                    0.075 + k * 0.07,
                    0.001,
                  );
            }
          },
          flat,
        );
        if (i % 2)
          m.part(
            ['mist', 'butter', 'powder'][i % 3]!,
            (t) => mat(t, -0.34, -0.08, -0.13, 0.02, 0.0012),
            flat,
          );
      }),
    );
  },
});

/** It comes down at nine. Goodnight, everybody. */
export const cover = piece({
  id: 'in_r122_2_cover',
  name: 'Night cover, tied back',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 1.8, 0.8, 3, 0.05), h: size('Height', 3.2, 2, 6, 0.05), skin: skin('navy') },
  build(o, m) {
    const n = 9;
    const w = o.w;
    const xs = (k: number) =>
      Array.from({ length: n + 1 }, (_, i) => -w / 2 + (w * i) / n).map((x) => (x + w / 2) * k - w / 2);
    m.part(
      o.skin,
      (t) => {
        const rows: readonly (readonly [number, number, number])[] = [
          [o.h, 1, -0.3],
          [o.h * 0.72, 0.74, -0.2],
          [o.h * 0.42, 0.3, -0.18],
          [o.h * 0.2, 0.4, -0.18],
          [0.06, 0.46, -0.2],
        ];
        for (let r = 0; r + 1 < rows.length; r++) {
          const [a, b] = [rows[r]!, rows[r + 1]!];
          const [p0, p1] = [xs(a[1]), xs(b[1])];
          const zig = (i: number, z: number) => z - (i % 2) * 0.07;
          for (let i = 0; i < n; i++)
            sheet(t, [
              v(p1[i]!, b[0], zig(i, b[2])),
              v(p1[i + 1]!, b[0], zig(i + 1, b[2])),
              v(p0[i + 1]!, a[0], zig(i + 1, a[2])),
              v(p0[i]!, a[0], zig(i, a[2])),
            ]);
        }
      },
      { crease: 30, gloss: 0 },
    );
    m.part(
      'gold',
      (t) => {
        pipe(
          t,
          bend(
            [-w / 2 - 0.04, o.h * 0.44, -0.12],
            [-w / 2 + w * 0.15, o.h * 0.38, -0.4],
            [-w / 2 + w * 0.34, o.h * 0.44, -0.14],
            6,
          ),
          0.03,
          5,
        );
      },
      satin,
    );
    m.part(
      'butter',
      (t) => {
        for (let i = 0; i < 7; i++) {
          const y = o.h * (0.95 - (i % 4) * 0.075);
          board(t, star(5, 0.05, 0.022, -w / 2 + 0.2 + ((i * 0.31) % (w * 0.62)), y), -0.36, 0.012);
        }
      },
      { glow: 0.5, casts: false },
    );
  },
});

/** Little gold lamps shaped like eggs, which nobody has mentioned to the canary. */
export const egg = piece({
  id: 'in_r122_2_egg',
  name: 'Egg lamp',
  shelf: 'lights',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 1.4, 0.4, 2, 0.05), skin: skin('gold') },
  build(o, m) {
    const h = o.h;
    m.solidRound(0, 0, 0.2, h);
    m.part(
      o.skin,
      (t) => {
        drum(t, 0, 0, 0, 0.05, 0.2, 14, 0.015);
        rod(t, v(0, 0.04, 0), v(0, h - 0.4, 0), 0.02, 6);
        lathe(
          t,
          [
            p(0, h - 0.42),
            p(0.05, h - 0.4),
            p(0.15, h - 0.28),
            p(0.17, h - 0.28),
            p(0.06, h - 0.44),
            p(0, h - 0.46),
          ],
          13,
        );
      },
      shiny,
    );
    lamp(
      m,
      {
        name: 'egg lamp',
        at: [0, h - 0.05, -0.4],
        c: 'butter',
        power: 1.45,
        reach: 5,
        says: ['Click. Keep it warm.', 'It’s been in there three weeks. Any day now.'],
      },
      () =>
        m.part(
          'ivory',
          (t) =>
            lathe(
              t,
              [
                p(0, h - 0.4),
                p(0.12, h - 0.34),
                p(0.17, h - 0.2),
                p(0.13, h - 0.02),
                p(0.06, h + 0.08),
                p(0, h + 0.1),
              ],
              14,
            ),
          { glow: 0.8, casts: false },
        ),
    );
  },
});

const [W, D] = [8.6, 6.6];
const H = 3.7;
/** The birdcage flats. The door's always open. Nobody's ever asked why. */
const room: RoomRecipe = {
  v: 1,
  id: 'R122-2',
  name: 'Birdcage flats',
  w: W,
  d: D,
  h: H,
  shape: 'round',
  floor: 'parquet',
  dim: 0.42,
  paint: { floor: 'crust', floor2: 'larch', wood: 'pine', trim: 'gold', wall: 'powder' },
  openings: [
    { kind: 'door', wall: 0, along: 0, w: 1.6, h: 2.4, top: 'round', c: 'pine' },
    ...[5, 7, 9].map((wall) => ({
      kind: 'window' as const,
      wall,
      along: 0,
      w: 1.15,
      h: 1.7,
      up: 1.0,
      top: 'round' as const,
      bars: 'none' as const,
    })),
  ],
  pieces: [
    ...roundWalls(W, D).map(({ i, l }) => ({
      p: 'in_r122_2_bars',
      wall: [i, 0, 0] as [number, number, number],
      o: { w: Math.round(l * 100) / 100, h: H },
    })),
    { p: 'in_r122_2_papers', at: [0, 0, 0], o: { r: 2.7 } },
    { p: 'in_r122_2_swing', at: [0.95, 0, 1.45], deg: 8, o: { h: H } },
    { p: 'in_r122_2_canary', at: [-0.7, 0, 0.55], deg: 0 },
    { p: 'in_r122_2_mirror', at: [-1.35, 0, 2.15], deg: -14 },
    { p: 'in_r122_2_seed', at: [-0.15, 0, 2.3], o: { drop: 1.55 } },
    { p: 'in_r122_2_cover', wall: [4, 0, 0.05], o: { w: 1.7, h: 3.3 } },
    { p: 'in_r122_2_egg', at: [2.55, 0, 1.8], o: { h: 1.6 } },
    { p: 'in_r122_2_egg', at: [-2.35, 0, 1.75], o: { h: 1.35 } },
    { p: 'in_counter', wall: [11, 0], o: { w: 1.7, skin: 'verdigris', has: 'both' } },
    { p: 'in_terrace_sconce', wall: [12, 0, 1.8], o: { kind: 'globe', skin: 'butter', arm: 'gold' } },
    { nook: 'pet', at: [0.4, 0, -1.5], deg: 20 },
    { nook: 'table', at: [1.9, 0, -1.35], deg: 16 },
    {
      p: 'in_bed',
      wall: [4, 0.2],
      o: { w: 1.5, l: 1.9, quilt: 'verdigris', pattern: 'stripes', head: 'bars', skin: 'gold' },
    },
    { nook: 'bed', wall: [2, 0.25] },
    { p: 'in_doormat', at: [0, 0, -2.85], o: { skin: 'verdigris' } },
  ],
};
export default room;
