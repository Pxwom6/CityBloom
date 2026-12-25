import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import type { RoomMaker } from '../../../../inside/maker';
import {
  ball,
  bend,
  board,
  cos,
  drum,
  facing,
  lathe,
  p,
  pipe,
  sin,
  soft,
  v,
  type P2,
  type V3,
} from '../../../../inside/shapes';
import { around, bedding, bird, cloth, disc, eyes, flat, hammock, leaf, matt, satin, shiny } from './_tower';

/** A pineapple, `s` tall without its leaves, standing at y 0. */
function pineapple(m: RoomMaker, s: number, o: { glow?: boolean; face?: boolean } = {}): void {
  const r = s * 0.36;
  const prof: P2[] = [
    p(0, 0),
    p(r * 0.62, 0),
    p(r * 0.92, s * 0.2),
    p(r, s * 0.48),
    p(r * 0.86, s * 0.78),
    p(r * 0.5, s * 0.97),
    p(0, s),
  ];
  m.part('sunflower', (t) => lathe(t, prof, 12), o.glow ? { glow: 0.65, casts: false } : satin);
  m.part(
    'marigold',
    (t) => {
      for (const w of [1, -1])
        for (let i = 0; i < 6; i++)
          pipe(
            t,
            Array.from({ length: 6 }, (_, k) => {
              const q = k / 5;
              const a = (i / 6) * 6.28319 + w * q * 1.5;
              const y = s * (0.06 + q * 0.86);
              const rr = r * (0.72 + 0.29 * sin(q * 3.0)) * 1.01;
              return v(cos(a) * rr, y, sin(a) * rr);
            }),
            s * 0.013,
            3,
          );
    },
    { ...flat, casts: false },
  );
  for (const q of [0, 1])
    m.part(
      q ? 'leaf' : 'leaf-',
      (t) =>
        around(
          6 - q,
          (c, z) =>
            leaf(
              t,
              bend(
                [c * r * 0.2, s * 0.96, z * r * 0.2],
                [c * r * 0.4, s * (1.25 + q * 0.12), z * r * 0.4],
                [c * r * (1.05 - q * 0.5), s * (1.3 + q * 0.18), z * r * (1.05 - q * 0.5)],
                4,
              ),
              s * 0.2,
              [-z, 0, c],
            ),
          q * 0.5,
        ),
      matt,
    );
  if (o.face) {
    eyes(m, r * 0.32, s * 0.56, -r * 0.93, s * 0.045);
    m.part(
      'ink',
      (t) =>
        pipe(
          t,
          bend(
            [r * 0.22, s * 0.44, -r * 1.02],
            [0, s * 0.37, -r * 1.06],
            [-r * 0.22, s * 0.44, -r * 1.02],
            4,
          ),
          s * 0.012,
          4,
        ),
      shiny,
    );
  }
}

/** The walls of it: diamonds, each with its little point, as on the outside of any pineapple. */
export const rind = piece({
  id: 'in_r222_rind',
  name: 'Pineapple wall',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 1.66, 0.5, 4, 0.01),
    h: size('Height', 3.4, 1, 5, 0.1),
    n: count('Rows', 4, 1, 8),
    hole: size('Window', 0, 0, 3, 0.1),
    up: size('Its foot', 1, 0, 3, 0.1),
    tall: size('Its height', 1.4, 0, 3, 0.1),
  },
  build(o, m) {
    const [w, dy] = [o.w / 2, o.h / o.n];
    const clear = (x: number, y: number, r: number) =>
      o.hole > 0 && Math.abs(x) < o.hole / 2 + r && y > o.up - r && y < o.up + o.tall + r;
    m.part(
      'marigold',
      (t) => {
        for (let i = 0; i < o.n; i++)
          for (const s of [-1, 1])
            for (let k = 0; k < 4; k++) {
              // (Each of the two crossing lines, in four pieces, leaving out what is at the window.)
              const q = (j: number): V3 => v(s * (w - (j / 4) * o.w), i * dy + (j / 4) * dy, -0.012);
              const [a, b] = [q(k), q(k + 1)];
              if (clear((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.1)) continue;
              pipe(t, [a, b], 0.03, 4);
            }
      },
      { ...matt, casts: false },
    );
    m.part(
      'cream',
      (t) => {
        for (let i = 0; i < o.n; i++)
          for (const [x, y] of [
            [0, i * dy + dy],
            [0, i * dy + 0.001],
            [w, i * dy + dy / 2],
            [-w, i * dy + dy / 2],
          ] as const)
            if (y > 0.2 && y < o.h - 0.1 && !clear(x, y, 0.12)) {
              board(t, [p(x - 0.05, y - 0.05), p(x + 0.05, y - 0.05), p(x, y + 0.09)], -0.03, 0.025);
            }
      },
      { ...matt, casts: false },
    );
  },
});

/** Leaves for a ceiling: the crown of it, seen from below, with the sky between. */
export const crown = piece({
  id: 'in_r222_crown',
  name: 'Crown of leaves',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: { r: size('Room’s radius', 3.7, 2, 6, 0.1), n: count('Leaves', 11, 5, 20) },
  build(o, m) {
    const [R, H] = [o.r, m.high];
    // (Only round the back: from the front one has to see in.)
    m.toy(
      {
        name: 'leaves',
        kind: 'once',
        secs: 3,
        sound: 'swish',
        says: ['That’s only the wind, saying aloha.', 'They close if it rains. Usually a bit late.'],
      },
      () => {
        for (const q of [0, 1, 2])
          m.move(
            { k: 'swing', axis: [0, 0, 1], at: [0, H, R * 0.6], by: 0.02, every: 1.5, phase: q / 3 },
            () =>
              m.part(
                ['leaf', 'leaf-', 'lettuce'][q]!,
                (t) => {
                  for (let i = q; i < o.n; i += 3) {
                    const a = 0.02 + (i / (o.n - 1)) * 3.1;
                    const [c, s] = [cos(a), sin(a)];
                    const big = i % 2 ? 1 : 0.8;
                    const at = (r: number, y: number): V3 => v(c * r, y, s * r);
                    leaf(
                      t,
                      i % 2
                        ? bend(at(R - 0.05, H - 0.15), at(R + 0.35, H + 1.0), at(R - 0.55 * big, H + 1.25), 7)
                        : bend(
                            at(R - 0.05, H - 0.15),
                            at(R - 0.1, H + 0.75),
                            at(R - 1.35 * big, H + 0.35),
                            7,
                          ),
                      0.95,
                      [-s, 0, c],
                      0.25,
                    );
                  }
                },
                satin,
              ),
          );
      },
    );
  },
});

/** The parrot does the door bell. You have to say please. */
export const parrot = piece({
  id: 'in_r222_parrot',
  name: 'Parrot who is the door bell',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('tomato') },
  build(o, m) {
    m.part(
      'oak',
      (t) => {
        drum(t, 0, 0, 0, 0.06, 0.24, 14, 0.02);
        pipe(t, [v(0, 0.05, 0), v(0, 1.2, 0)], 0.03, 7);
        pipe(t, [v(-0.34, 1.2, 0), v(0.34, 1.2, 0)], 0.028, 7);
        for (const s of [-1, 1]) ball(t, s * 0.35, 1.2, 0, 0.045, 1, 8, 5);
      },
      { gloss: 0.4 },
    );
    m.toy(
      {
        name: 'parrot',
        kind: 'once',
        secs: 2.6,
        sound: 'ring',
        says: [
          '“Ding dong! Ding dong! Somebody’s here!”',
          '“Who is it? Who is it? It’s the pizza!”',
          '“Wipe your feet. WIPE YOUR FEET.”',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.09, 0], every: 0.5 }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 1.22, 0], by: 0.16, every: 0.8 }, () =>
            m.at({ at: [0, 1.21, 0], deg: -14, scale: 1.5 }, () =>
              bird(m, o.skin, {
                belly: 'sunflower',
                wing: 'lagoon',
                tail: 'blue',
                beak: 'ink',
                long: 0.42,
                crest: 'sunflower',
              }),
            ),
          ),
        );
        // His bell push, in case he is asleep.
        m.part(
          'brass',
          (t) => {
            pipe(t, [v(0.22, 1.02, -0.02), v(0.22, 0.95, -0.02)], 0.01, 4);
            lathe(
              t,
              [p(0, 0.95), p(0.03, 0.93), p(0.045, 0.86), p(0.07, 0.83), p(0.065, 0.83), p(0, 0.86)],
              10,
              0.22,
              -0.02,
            );
          },
          shiny,
        );
      },
    );
    m.part(
      'marigold',
      (t) => {
        drum(t, -0.24, 0, 1.23, 1.28, 0.06, 9, 0.01);
      },
      shiny,
    );
  },
});

/** The fridge: pineapples, pineapples, pineapples, and one pear who is sorry. */
export const fridge = piece({
  id: 'in_r222_fridge',
  name: 'Fridge full of pineapples',
  shelf: 'kitchen',
  zero: 'back',
  params: { skin: skin('lagoon') },
  build(o, m) {
    const [W, D, H] = [0.52, 0.62, 1.85];
    m.part(
      o.skin,
      (t) => {
        soft(t, -W, W, 0.04, 0.14, -D, 0, 0.03);
        soft(t, -W, W, H - 0.12, H, -D, 0, 0.05);
        for (const s of [-1, 1])
          soft(t, s * (W - 0.05) - 0.05, s * (W - 0.05) + 0.05, 0.08, H - 0.05, -D, 0, 0.03);
      },
      shiny,
    );
    m.part(
      'snow',
      (t) => {
        soft(t, -W + 0.08, W - 0.08, 0.1, H - 0.08, -0.08, -0.03, 0.01);
        for (const y of [0.68, 1.22]) soft(t, -W + 0.09, W - 0.09, y - 0.03, y, -D + 0.06, -0.06, 0.008);
      },
      satin,
    );
    m.part(
      'ice',
      (t) => {
        for (const y of [0.68, 1.22])
          soft(t, -W + 0.09, W - 0.09, y - 0.035, y + 0.02, -D + 0.03, -D + 0.06, 0.005);
      },
      { clear: true, gloss: 1 },
    );
    [
      [0.14, 0],
      [0.68, 1],
      [1.22, 2],
    ].forEach(([y, k]) => {
      for (let i = 0; i < 3; i++) {
        const x = 0.28 - i * 0.28;
        // (The pear's place; and one has been eaten.)
        if ((k === 1 && i === 1) || (k === 2 && i === 2)) continue;
        m.at({ at: [x, y!, -D + 0.26], deg: i * 40 }, () => pineapple(m, 0.31));
      }
    });
    m.toy(
      {
        name: 'fridge',
        sound: 'fridge',
        says: [
          'Pineapple, pineapple, pineapple, oh. Hello.',
          '“I was only looking for the pears,” says the pear.',
          'Pineapple for breakfast. Pineapple for lunch. You’ll never guess.',
        ],
      },
      () => {
        m.move({ k: 'open', way: [0, 0.03, -0.14] }, () =>
          m.at({ at: [0, 0.68, -D + 0.24] }, () => {
            m.part(
              'lettuce',
              (t) =>
                lathe(
                  t,
                  [p(0, 0), p(0.07, 0.005), p(0.105, 0.08), p(0.075, 0.18), p(0.045, 0.25), p(0, 0.27)],
                  12,
                ),
              satin,
            );
            m.part('umber', (t) => pipe(t, [v(0, 0.26, 0), v(0.015, 0.32, 0)], 0.01, 4), matt);
            m.part(
              'coral',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.055, 0.105, -0.083, 0.02, 0.8, 6, 4);
              },
              matt,
            );
            eyes(m, 0.032, 0.15, -0.085, 0.018);
            m.part('ink', (t) => pipe(t, [v(0.016, 0.098, -0.1), v(-0.016, 0.098, -0.1)], 0.005, 4), shiny);
          }),
        );
        m.move({ k: 'open', axis: [0, 1, 0], at: [-W, 0, -D], by: -1.9 }, () => {
          m.part('ice', (t) => soft(t, -W + 0.07, W - 0.07, 0.12, H - 0.1, -D - 0.035, -D - 0.015, 0.008), {
            clear: true,
            gloss: 1,
            casts: false,
          });
          m.part(
            o.skin,
            (t) => {
              for (const s of [-1, 1])
                soft(
                  t,
                  s * (W - 0.045) - 0.045,
                  s * (W - 0.045) + 0.045,
                  0.06,
                  H - 0.02,
                  -D - 0.05,
                  -D - 0.005,
                  0.02,
                );
              for (const y of [0.1, H - 0.07])
                soft(t, -W + 0.04, W - 0.04, y - 0.045, y + 0.045, -D - 0.05, -D - 0.005, 0.02);
            },
            shiny,
          );
          m.part(
            'chrome',
            (t) =>
              pipe(
                t,
                [
                  v(W - 0.06, 0.8, -D - 0.05),
                  v(W - 0.06, 0.8, -D - 0.11),
                  v(W - 0.06, 1.2, -D - 0.11),
                  v(W - 0.06, 1.2, -D - 0.05),
                ],
                0.018,
                6,
              ),
            shiny,
          );
        });
        m.lamp([0, 1.2, -D - 0.2], 'bulb', 0.6, 2.2);
      },
    );
  },
});

/** A pineapple with a bulb in. */
export const lamp = piece({
  id: 'in_r222_lamp',
  name: 'Pineapple lamp',
  shelf: 'lights',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 0.85, 0.4, 1.6, 0.05), stand: size('On a stand', 0.55, 0, 1.2, 0.05) },
  build(o, m) {
    if (o.stand > 0.05)
      m.part(
        'oak',
        (t) => {
          drum(t, 0, 0, o.stand - 0.06, o.stand, 0.32, 16, 0.02);
          for (const a of [0.4, 2.5, 4.6])
            pipe(
              t,
              [v(cos(a) * 0.16, o.stand - 0.05, sin(a) * 0.16), v(cos(a) * 0.27, 0, sin(a) * 0.27)],
              0.026,
              6,
            );
        },
        { gloss: 0.4 },
      );
    m.toy(
      {
        name: 'pineapple lamp',
        sound: 'click',
        dusk: true,
        says: ['Ripe at about half past six.', 'Forty watts of holiday.'],
      },
      () => {
        m.at({ at: [0, o.stand, 0] }, () => pineapple(m, o.s, { glow: true, face: true }));
        m.lamp([0, o.stand + o.s * 0.7, -0.5], 'sunflower', 1.2, 4.8);
      },
    );
  },
});

/** A bed in a ring: pineapple, sliced. */
export const ring = piece({
  id: 'in_r222_bed',
  name: 'Pineapple ring bed',
  shelf: 'beds',
  zero: 'middle',
  solid: 'own',
  params: { quilt: skin('leaf', 'Quilt'), r: size('How big', 1.2, 1, 1.5, 0.05) },
  build(o, m) {
    const r = o.r;
    m.solidRound(0, 0, r, 0.6);
    m.part(
      'sunflower',
      (t) => {
        const N = 24;
        const at = (i: number, k: number): V3 => {
          const a = (i / N) * 6.28319;
          const wob = 1 + 0.035 * cos(i * 2.0944);
          const [q, y] = [
            [1.0, 0.02],
            [1.03, 0.22],
            [0.95, 0.42],
            [0.8, 0.44],
            [0.72, 0.3],
          ][k]!;
          return v(cos(a) * r * q! * wob, y!, sin(a) * r * q! * wob);
        };
        cloth(
          t,
          [0, 1, 2, 3, 4].map((k) => Array.from({ length: N + 1 }, (_, i) => at(i, k))),
        );
      },
      satin,
    );
    m.part(
      'marigold',
      (t) =>
        around(
          16,
          (c, s) =>
            pipe(
              t,
              [
                v(c * r * 1.025, 0.1, s * r * 1.025),
                v(c * r * 0.99, 0.41, s * r * 0.99),
                v(c * r * 0.82, 0.45, s * r * 0.82),
              ],
              0.022,
              4,
            ),
          0.2,
        ),
      flat,
    );
    m.at({ at: [0, 0, r * 0.82] }, () => bedding(m, 1.5, 1.86, 0.3, o.quilt, { kind: 'dots', c2: 'cream' }));
    for (const q of [0, 1])
      m.part(
        q ? 'leaf' : 'leaf-',
        (t) => {
          for (let i = q; i < 7; i += 2) {
            const x = (i - 3) * 0.2;
            leaf(
              t,
              bend(
                [x * 0.5, 0.35, r * 0.95],
                [x, 1.1 - Math.abs(x) * 0.3, r * 1.0],
                [x * 2.1, 1.35 - Math.abs(x) * 0.6, r * 0.98],
                5,
              ),
              0.34,
              [1, 0, 0],
            );
          }
        },
        matt,
      );
  },
});

/** A ukulele on the wall, that knows one tune, and so, by now, do you. */
export const uke = piece({
  id: 'in_r222_uke',
  name: 'Ukulele',
  shelf: 'fun',
  zero: 'wall',
  params: { s: size('How big', 1.5, 0.8, 2.5, 0.1), skin: skin('terracotta') },
  build: (o, m) =>
    m.at({ scale: o.s }, () => {
      m.toy(
        {
          name: 'ukulele',
          kind: 'once',
          secs: 3,
          sound: 'musicbox',
          says: ['Plinka plinka plink. That’s the whole song.', 'It’s in tune with the fridge.'],
        },
        () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.52, 0], by: 0.14, every: 0.6 }, () =>
            m.at({ tip: 16 }, () => {
              const half: [number, number][] = [
                [0, -0.28],
                [0.13, -0.26],
                [0.19, -0.16],
                [0.15, -0.04],
                [0.11, 0.03],
                [0.14, 0.12],
                [0.09, 0.2],
                [0.03, 0.22],
              ];
              const q = [
                ...half.map(([x, y]) => p(x, y)),
                ...half
                  .slice(1)
                  .reverse()
                  .map(([x, y]) => p(-x, y)),
              ];
              m.part(o.skin, (t) => board(t, q, -0.1, 0.08), shiny);
              m.part(
                'ink',
                (t) => {
                  pipe(t, [v(0, 0.02, -0.1), v(0, 0.02, -0.104)], 0.05, 12);
                },
                flat,
              );
              m.part(
                'choc',
                (t) => {
                  soft(t, -0.024, 0.024, 0.08, 0.5, -0.115, -0.09, 0.006);
                  soft(t, -0.04, 0.04, 0.49, 0.6, -0.11, -0.08, 0.01);
                  soft(t, -0.06, 0.06, -0.17, -0.15, -0.115, -0.095, 0.004);
                },
                satin,
              );
              m.part(
                'snow',
                (t) => {
                  for (let i = 0; i < 4; i++)
                    pipe(
                      t,
                      [v(-0.015 + i * 0.01, -0.15, -0.117), v(-0.015 + i * 0.01, 0.52, -0.117)],
                      0.0018,
                      3,
                    );
                  for (const s of [-1, 1])
                    for (const y of [0.53, 0.57]) ball(t, s * 0.055, y, -0.095, 0.014, 1, 6, 3);
                },
                { ...shiny, casts: false },
              );
              m.part(
                'leaf',
                (t) => {
                  for (const a of [0.6, 2.2, 3.6])
                    leaf(
                      t,
                      [
                        v(0.09, -0.17, -0.104),
                        v(0.09 + cos(a) * 0.03, -0.17 + sin(a) * 0.03, -0.106),
                        v(0.09 + cos(a) * 0.065, -0.17 + sin(a) * 0.065, -0.104),
                      ],
                      0.03,
                      [-sin(a), cos(a), 0],
                    );
                },
                flat,
              );
            }),
          ),
      );
    }),
});

/** The hammock hangs between two poles that would sooner be palms. */
export const sling = piece({
  id: 'in_r222_hammock',
  name: 'Hammock on two posts',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: {
    l: size('How long', 2.7, 2, 4, 0.1),
    a: skin('tomato', 'Stripe'),
    b: skin('cream', 'Other stripe'),
  },
  build(o, m) {
    const L = o.l / 2;
    for (const s of [-1, 1]) {
      m.solidRound(s * (L + 0.05), 0, 0.12, 1.6);
      m.part(
        'crust',
        (t) => {
          pipe(t, [v(s * (L + 0.25), 0, 0), v(s * (L + 0.02), 1.6, 0)], [0.08, 0.055], 8);
        },
        matt,
      );
      m.part(
        'leaf',
        (t) =>
          around(
            5,
            (c, z) =>
              leaf(
                t,
                bend(
                  [s * (L + 0.02), 1.58, 0],
                  [s * (L + 0.02) + c * 0.16, 1.82, z * 0.16],
                  [s * (L + 0.02) + c * 0.4, 1.6, z * 0.4],
                  5,
                ),
                0.16,
                [-z, 0, c],
              ),
            0.4,
          ),
        matt,
      );
    }
    m.toy(
      {
        name: 'hammock',
        sound: 'creak',
        says: ['Aloha means “I’m not getting up”.', 'Pull the string. That’s the engine.'],
      },
      () =>
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 1.4, 0], by: 0.22, every: 2.2 }, () =>
          hammock(m, o.l + 0.1, 1.4, o.a, o.b),
        ),
    );
    m.place([0, 0.72, 0], 'rest', 'lie', 90);
  },
});

/** A slice of it for a rug. */
export const slice = piece({
  id: 'in_r222_rug',
  name: 'Pineapple ring rug',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How big', 1.2, 0.5, 2.5, 0.05) },
  build(o, m) {
    const r = o.r;
    m.part(
      'marigold',
      (t) =>
        facing(
          t,
          Array.from({ length: 36 }, (_, i) => {
            const q = r * (1 + 0.03 * cos(i * 2.0944));
            return v(cos(i * 0.17453) * q, 0.01, sin(i * 0.17453) * q);
          }),
          [0, 1, 0],
        ),
      flat,
    );
    m.part('lemon', (t) => disc(t, 0, 0.015, 0, r * 0.92, 30), flat);
    m.part(
      'sunflower',
      (t) =>
        around(14, (c, s) =>
          facing(
            t,
            [
              v(c * r * 0.4 - s * 0.012, 0.02, s * r * 0.4 + c * 0.012),
              v(c * r * 0.4 + s * 0.012, 0.02, s * r * 0.4 - c * 0.012),
              v(c * r * 0.86 + s * 0.035, 0.02, s * r * 0.86 - c * 0.035),
              v(c * r * 0.86 - s * 0.035, 0.02, s * r * 0.86 + c * 0.035),
            ],
            [0, 1, 0],
          ),
        ),
      flat,
    );
    m.part('floor', (t) => disc(t, 0, 0.026, 0, r * 0.3, 18), flat);
  },
});

/** Pineapple tower: everything smells of holiday, and the pear would like to go home. */
const room: RoomRecipe = {
  v: 1,
  id: 'R222',
  name: 'Pineapple tower',
  w: 8.4,
  d: 7.6,
  h: 3.3,
  shape: 'round',
  floor: 'boards',
  paper: 'plain',
  paint: {
    wall: 'sunflower',
    floor: 'birch',
    floor2: 'cream',
    trim: 'leaf',
    wood: 'oak',
    one: 'lagoon',
    two: 'coral',
    three: 'leaf',
  },
  openings: [
    { kind: 'door', wall: 0, along: 0, w: 1.1, h: 2.3, top: 'arch', c: 'leaf' },
    { kind: 'window', wall: 5, along: 0, w: 1.15, h: 1.4, up: 1.1, top: 'arch', bars: 'middle', c: 'leaf' },
    { kind: 'window', wall: 7, along: 0, w: 1.15, h: 1.4, up: 1.1, top: 'arch', bars: 'middle', c: 'leaf' },
    { kind: 'window', wall: 9, along: 0, w: 1.15, h: 1.4, up: 1.1, top: 'arch', bars: 'middle', c: 'leaf' },
  ],
  pieces: [
    ...[4, 6, 8, 10].map((k) => ({
      p: 'in_r222_rind',
      wall: [k, 0] as [number, number],
      o: { w: 1.7, h: 3.3 },
    })),
    ...[5, 7, 9].map((k) => ({
      p: 'in_r222_rind',
      wall: [k, 0] as [number, number],
      o: { w: 1.7, h: 3.3, hole: 1.15, up: 1.1, tall: 1.4 },
    })),
    { p: 'in_r222_crown', at: [0, 0, 0], o: { r: 3.62, n: 11 } },
    { p: 'in_r222_bed', at: [-0.35, 0, 2.15], o: { quilt: 'leaf' } },
    { p: 'in_r222_fridge', at: [2.05, 0, 2.95], deg: -32 },
    { p: 'in_counter', wall: [10, 0.05], o: { w: 1.6, skin: 'two', has: 'both' } },
    { p: 'in_r222_hammock', at: [-2.35, 0, 0.35], deg: 62, o: { l: 2.2 } },
    { p: 'in_r222_lamp', at: [-2.05, 0, 2.55], o: { s: 0.8, stand: 0.5 } },
    { p: 'in_r222_lamp', at: [2.6, 0, -2.0], o: { s: 0.6, stand: 0.3 } },
    { p: 'in_r222_parrot', at: [0.85, 0, -2.45], deg: 10 },
    { p: 'in_r222_uke', wall: [6, 0, 1.75], o: { s: 1.4 } },
    { p: 'in_r222_rug', at: [-0.1, 0, -0.75], o: { r: 1.15 } },
    { nook: 'table', at: [1.75, 0, -0.35] },
    { nook: 'bed', at: [-2.75, 0, -1.55], deg: -62 },
    { nook: 'fond', at: [-0.35, 0, -0.9], deg: 15 },
    { p: 'in_doormat', at: [0, 0, -3.35] },
  ],
};
export default room;
