import { count, pick, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import { ball, bend, board, cos, drum, hoop, lathe, p, pipe, sin, soft, v } from '../../../../inside/shapes';
import { appears, flat, shiny, squiggle, TAU } from './_highstreet';

/** Inside the scent bottle: it all comes out of one enormous puffer, and the nose has retired. */

/** The bottle in the bottle, its hose, and the pouffe that's really a pump. Sit down. */
export const puffer = piece({
  id: 'in_c123_2_puffer',
  name: 'Puffer you sit on',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 2.6, 1.6, 4, 0.1), skin: skin('plum'), bulb: skin('coral', 'Pump') },
  build(o, m) {
    const k = o.h / 2.6;
    m.part(
      'ivory',
      (t) => {
        drum(t, 0, 0, 0, 0.14, 1.05, 30, 0.03);
        drum(t, 0, 0, 0.14, 0.26, 0.86, 28, 0.03);
      },
      { gloss: 0.6 },
    );
    m.part(
      'gold',
      (t) => {
        hoop(t, 0, 0.13, 0, 1.04, 0.025, 30, 5);
        hoop(t, 0, 0.25, 0, 0.85, 0.025, 28, 5);
      },
      shiny,
    );
    m.at({ at: [0, 0.26, 0], scale: k }, () => {
      // Its scent, two thirds full, and the glass round it.
      m.part(
        o.skin,
        (t) => lathe(t, [p(0, 0.05), p(0.5, 0.05), p(0.68, 0.3), p(0.66, 0.72), p(0, 0.72)], 8),
        { gloss: 0.9, crease: 20 },
      );
      m.part(`${o.skin}+`, (t) => drum(t, 0, 0, 0.72, 0.735, 0.655, 8, 0), { gloss: 1 });
      m.part(
        'ice',
        (t) => lathe(t, [p(0.56, 0), p(0.76, 0.28), p(0.74, 0.95), p(0.42, 1.24), p(0.2, 1.32)], 8),
        { clear: true, gloss: 1, crease: 20 },
      );
      m.part(
        'gold',
        (t) => {
          drum(t, 0, 0, 1.3, 1.44, 0.25, 16, 0.03);
          drum(t, 0, 0, 1.44, 1.56, 0.16, 14, 0.02);
          pipe(t, [v(0, 1.55, 0), v(0, 1.78, 0)], 0.07, 8);
          pipe(t, [v(0.1, 1.78, 0), v(-0.1, 1.78, 0), v(-0.36, 1.78, 0)], [0.1, 0.1, 0.055], 10);
          hoop(t, 0, 0.03, 0, 0.55, 0.035, 8, 5);
        },
        shiny,
      );
      m.part(
        'snow',
        (t) => {
          soft(t, -0.27, 0.27, 0.36, 0.74, -0.75, -0.7, 0.02);
        },
        { gloss: 0.2 },
      );
      m.part(
        'tomato',
        (t) => {
          for (let i = 0; i < 5; i++)
            ball(t, cos((i / 5) * TAU) * 0.055, 0.58 + sin((i / 5) * TAU) * 0.055, -0.765, 0.05, 1, 7, 4);
          pipe(t, [v(0, 0.52, -0.76), v(0.02, 0.41, -0.76)], 0.012, 4);
        },
        { gloss: 0.4 },
      );
    });
    const [bx, bz] = [1.75, -0.35];
    const top = 0.26 + 1.78 * k;
    m.part(
      'gold',
      (t) => {
        pipe(t, bend([0.1 * k, top, 0], [1.2, top + 0.35, 0.1], [1.45, 0.9, 0.1], 8), 0.045, 6);
        pipe(t, bend([1.45, 0.9, 0.1], [1.5, 0.3, 0.2], [bx, 0.32, bz + 0.3], 6), 0.045, 6);
      },
      { gloss: 0.6 },
    );
    m.toy(
      {
        name: 'pump',
        kind: 'once',
        secs: 3.6,
        tread: true,
        sound: 'swish',
        says: [
          'Pfffffff! That’s forty pounds you’ve just sat on.',
          'Again! No — don’t — oh, lovely.',
          'Roses, with a hint of whoever sat down.',
          'It’s called “Tuesday”. It lasts till Wednesday.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, -0.12, 0], every: 0.9 }, () => {
          m.part(o.bulb, (t) => ball(t, bx, 0.24, bz, 0.52, 0.46, 18, 10), { gloss: 0.2 });
          m.part(
            'gold',
            (t) => {
              for (let i = 0; i < 9; i++) {
                const a = (i / 9) * TAU;
                pipe(
                  t,
                  bend(
                    [bx + cos(a) * 0.12, 0.485, bz + sin(a) * 0.12],
                    [bx + cos(a) * 0.42, 0.46, bz + sin(a) * 0.42],
                    [bx + cos(a) * 0.53, 0.24, bz + sin(a) * 0.53],
                    4,
                  ),
                  0.012,
                  4,
                );
              }
              drum(t, bx, bz, 0.475, 0.51, 0.13, 12, 0.012);
            },
            shiny,
          );
        });
        // The cloud, and the roses in it.
        const nz = [-0.42 * k, top, 0] as const;
        for (let i = 0; i < 9; i++)
          m.move(
            {
              k: 'ride',
              way: [-1.0 - (i % 3) * 0.35, 0.35 + ((i * 5) % 4) * 0.16, ((i % 5) - 2) * 0.3],
              every: 2 + (i % 3) * 0.3,
              phase: i * 0.11,
            },
            () =>
              appears(m, [nz[0], nz[1], nz[2]], () => {
                const [x, y, z] = [nz[0] - 0.1, nz[1], nz[2] + ((i % 3) - 1) * 0.08];
                if (i % 2)
                  m.part(
                    i % 4 === 1 ? 'tomato' : 'flamingo',
                    (t) => {
                      ball(t, x, y, z, 0.075, 0.9, 8, 5);
                      for (let q = 0; q < 5; q++)
                        ball(
                          t,
                          x + cos(q * 1.26) * 0.08,
                          y - 0.02,
                          z + sin(q * 1.26) * 0.08,
                          0.055,
                          0.8,
                          6,
                          4,
                        );
                    },
                    { gloss: 0.3, casts: false },
                  );
                else
                  m.part(
                    'icing',
                    (t) => {
                      ball(t, x, y, z, 0.15, 0.85, 8, 5);
                      ball(t, x - 0.13, y + 0.05, z + 0.04, 0.11, 0.85, 7, 4);
                    },
                    { gloss: 0, casts: false },
                  );
              }),
          );
      },
    );
    m.solidRound(0, 0, 1.0, 2);
    m.step(bx - 0.36, bx + 0.36, bz - 0.36, bz + 0.36, 0.29);
    m.place([bx, 0.44, bz], 'rest', 'sit', -10);
    m.place([-1.45, 0, -0.75], 'watch', 'stand', 240);
  },
});

/** The Nose. Forty years with the firm. */
export const nose = piece({
  id: 'in_c123_2_nose',
  name: 'Retired nose',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1, 0.6, 1.8, 0.05), skin: skin('shell') },
  build(o, m) {
    m.part(
      'ivory',
      (t) =>
        lathe(
          t,
          [
            p(0, 0),
            p(0.46, 0),
            p(0.46, 0.1),
            p(0.32, 0.2),
            p(0.3, 0.72),
            p(0.44, 0.84),
            p(0.44, 0.92),
            p(0, 0.92),
          ],
          18,
        ),
      { gloss: 0.6 },
    );
    m.part('gold', (t) => soft(t, -0.2, 0.2, 0.4, 0.58, -0.34, -0.28, 0.01), shiny);
    m.part('ink', (t) => squiggle(t, -0.14, 0.14, 0.49, -0.35, 0.03, 2), flat);
    m.toy(
      {
        name: 'retired nose',
        kind: 'once',
        secs: 2.2,
        sound: 'horn',
        says: [
          'A… a… a — no. It’s gone.',
          'Forty years. He could smell a Thursday.',
          'ATCHOO! — Bless you, sir.',
          'He’s insured for more than the building.',
        ],
      },
      () => {
        m.at({ at: [0, 0.92, 0], scale: o.s }, () => {
          m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0, 0.1], by: 0.12, every: 0.55 }, () => {
            m.part(
              o.skin,
              (t) => {
                pipe(
                  t,
                  [v(0, 0.92, 0.16), v(0, 0.76, 0.08), v(0, 0.52, -0.08), v(0, 0.34, -0.2)],
                  [0.1, 0.15, 0.2, 0.25],
                  14,
                );
                ball(t, 0, 0.31, -0.22, 0.28, 0.86, 14, 8);
                for (const s of [-1, 1]) ball(t, s * 0.26, 0.23, -0.04, 0.18, 0.85, 12, 7);
                soft(t, -0.3, 0.3, 0, 0.1, -0.2, 0.26, 0.05);
                pipe(t, [v(0, 0.28, 0), v(0, 0.05, 0.02)], [0.2, 0.17], 10);
              },
              { gloss: 0.5 },
            );
            m.part(
              'jam',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.14, 0.15, -0.16, 0.06, 0.7, 8, 4);
              },
              flat,
            );
            m.part(
              'walnut',
              (t) => {
                // His moustache stayed on too.
                for (const s of [-1, 1])
                  pipe(
                    t,
                    [
                      v(s * 0.02, 0.07, -0.28),
                      v(s * 0.2, 0.05, -0.3),
                      v(s * 0.38, 0.12, -0.24),
                      v(s * 0.44, 0.22, -0.2),
                    ],
                    [0.05, 0.055, 0.035, 0.01],
                    7,
                  );
              },
              { gloss: 0.3 },
            );
          });
        });
        m.lamp([0, 2.6, -0.6], 'bulb', 0.9, 2.6);
      },
    );
    m.place([0.5, 0, -1.0], 'watch', 'stand', 200);
  },
});

/** What it smells of, under a glass, for those who'd rather see it. */
export const jar = piece({
  id: 'in_c123_2_jar',
  name: 'Smell under glass',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { of: pick('Smell of', ['rain', 'toast', 'grass', 'sock'], 'rain'), skin: skin('coral') },
  build(o, m) {
    m.part(
      'ivory',
      (t) =>
        lathe(
          t,
          [
            p(0, 0),
            p(0.24, 0),
            p(0.24, 0.06),
            p(0.08, 0.14),
            p(0.07, 0.8),
            p(0.3, 0.88),
            p(0.3, 0.92),
            p(0, 0.92),
          ],
          16,
        ),
      { gloss: 0.6 },
    );
    m.part(o.skin, (t) => drum(t, 0, 0, 0.92, 0.96, 0.27, 18, 0.01), { gloss: 0.1 });
    const says = {
      rain: ['Rain. On a Sunday. On somebody else.', 'That’s real weather in there. We feed it.'],
      toast: ['Toast. The one you forgot.', 'Our best seller. Everyone comes over hungry.'],
      grass: ['Cut grass. The snail’s extra.', 'It’s Saturday in there. It’s always Saturday.'],
      sock: ['“Homecoming.” For him. From him.', 'That one we keep the lid on. Lid on! LID ON!'],
    }[o.of as 'rain' | 'toast' | 'grass' | 'sock'];
    m.toy({ name: `smell of ${o.of}`, kind: 'once', secs: 2.4, sound: 'pop', says }, () => {
      if (o.of === 'rain') {
        m.part(
          'mist',
          (t) => {
            for (const [x, y, r] of [
              [-0.09, 1.36, 0.09],
              [0.03, 1.4, 0.11],
              [0.12, 1.35, 0.075],
            ] as const)
              ball(t, x, y, 0, r, 0.8, 9, 5);
          },
          { gloss: 0.1 },
        );
        for (let i = 0; i < 5; i++)
          m.move(
            { k: 'ride', way: [0, -0.32, 0], every: 0.6 + (i % 3) * 0.1, phase: i * 0.2 },
            () =>
              m.part('pool', (t) => ball(t, -0.1 + i * 0.05, 1.3, ((i % 3) - 1) * 0.04, 0.014, 2, 5, 3), {
                ...shiny,
                casts: false,
              }),
            false,
          );
        m.part('pool', (t) => drum(t, 0, 0, 0.96, 0.975, 0.18, 14, 0), shiny);
      } else if (o.of === 'toast') {
        m.at({ at: [0, 0.98, 0], lean: 12 }, () => {
          m.part(
            'toast',
            (t) =>
              board(
                t,
                [p(-0.13, 0), p(0.13, 0), p(0.14, 0.2), p(0.1, 0.26), p(-0.1, 0.26), p(-0.14, 0.2)],
                -0.03,
                0.05,
                0.008,
              ),
            { gloss: 0.05 },
          );
          m.part('butter', (t) => soft(t, -0.05, 0.05, 0.1, 0.18, -0.055, -0.03, 0.01), { gloss: 0.6 });
        });
      } else if (o.of === 'grass') {
        m.part(
          'leaf',
          (t) => {
            for (let i = 0; i < 14; i++) {
              const [a, r] = [i * 2.4, 0.03 + (i / 14) * 0.15];
              pipe(
                t,
                [
                  v(cos(a) * r, 0.96, sin(a) * r),
                  v(cos(a) * r * 1.25, 1.12 + (i % 4) * 0.045, sin(a) * r * 1.25),
                ],
                [0.018, 0.003],
                4,
              );
            }
          },
          { gloss: 0.2 },
        );
        m.move({ k: 'bob', way: [0.12, 0, 0], every: 2.4 }, () => {
          m.part('waffle', (t) => ball(t, -0.05, 1.06, -0.17, 0.05, 1, 8, 5), { gloss: 0.6 });
          m.part('blush', (t) =>
            pipe(
              t,
              [v(0.02, 0.99, -0.17), v(-0.08, 0.99, -0.17), v(-0.12, 1.05, -0.17)],
              [0.012, 0.025, 0.018],
              5,
            ),
          );
        });
      } else {
        m.part(
          'tomato',
          (t) =>
            pipe(
              t,
              [v(0.03, 1.32, 0), v(0.03, 1.1, 0), v(-0.02, 1.03, -0.03), v(-0.12, 1.02, -0.08)],
              [0.062, 0.06, 0.065, 0.05],
              9,
            ),
          { gloss: 0 },
        );
        m.part('snow', (t) => {
          for (const y of [1.14, 1.23]) drum(t, 0.03, 0, y, y + 0.035, 0.065, 9, 0);
        });
        for (let i = 0; i < 3; i++)
          m.move(
            { k: 'flicker', at: [0, 1.3, 0], by: 0.2, rate: 0.7 + i * 0.15, rise: 0.14 },
            () =>
              m.part(
                'lettuce',
                (t) =>
                  pipe(
                    t,
                    [
                      v(-0.08 + i * 0.08, 1.32, 0),
                      v(-0.05 + i * 0.08, 1.38, 0),
                      v(-0.09 + i * 0.08, 1.44, 0),
                    ],
                    0.01,
                    4,
                  ),
                { casts: false },
              ),
            false,
          );
      }
      m.move({ k: 'bob', way: [0, 0.34, 0], every: 2.4 }, () => {
        m.part('ice', (t) => lathe(t, [p(0.24, 0.96), p(0.24, 1.38), p(0.16, 1.52), p(0, 1.57)], 14), {
          clear: true,
          gloss: 1,
        });
        m.part('gold', (t) => ball(t, 0, 1.6, 0, 0.04, 1, 8, 5), shiny);
      });
    });
    m.place([0, 0, -0.75], 'shop', 'stand', 180);
  },
});

/** The scent organ: two hundred little bottles in a bend, all of them labelled “nearly”. */
export const organ = piece({
  id: 'in_c123_2_organ',
  name: 'Scent organ',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: {
    r: size('Bend', 1.3, 0.9, 2.4, 0.05),
    turn: size('How far round', 130, 60, 180, 2),
    rows: count('Rows', 4, 2, 6),
  },
  build(o, m) {
    const n = Math.round(o.turn / 13);
    const at = (d: number, r: number) => {
      const a = (d / 360) * TAU;
      return [sin(a) * r, cos(a) * r] as const;
    };
    const cs = ['tomato', 'flamingo', 'sunflower', 'leaf', 'pool', 'plum', 'marigold', 'teal', 'lilac'];
    for (let i = 0; i < n; i++) {
      const d = -o.turn / 2 + ((i + 0.5) / n) * o.turn;
      const [x, z] = at(d, o.r);
      const w = (o.turn / n / 360) * TAU * o.r * 0.54;
      m.at({ at: [x, 0, z], deg: d }, () => {
        m.part(
          'birch',
          (t) => {
            soft(t, -w, w, 0, 0.8, -0.05, 0.42, 0.01, true);
            for (let k = 1; k < o.rows; k++) soft(t, -w, w, 0.78, 0.8 + k * 0.17, k * 0.11, 0.42, 0.01, true);
          },
          { gloss: 0.4 },
        );
        for (let k = 0; k < o.rows; k++) {
          const c = cs[(i * 2 + k * 5) % 9]!;
          const [y, bz] = [0.8 + k * 0.17, k * 0.11 + 0.03];
          m.part(
            c,
            (t) => {
              for (const s of [-0.5, 0.5]) {
                if ((i + k) % 3 === 0) ball(t, s * w, y + 0.055, bz, 0.055, 1, 6, 4);
                else drum(t, s * w, bz, y, y + 0.1, 0.045, 6, 0.01);
              }
            },
            { gloss: 1 },
          );
          m.part(
            'gold',
            (t) => {
              for (const s of [-0.5, 0.5]) drum(t, s * w, bz, y + 0.1, y + 0.14, 0.02, 5, 0);
            },
            { gloss: 0.8 },
          );
        }
        m.solid(-w, w, -0.05, 0.42, 1.3);
      });
    }
    m.toy(
      {
        name: 'little bottles',
        kind: 'once',
        secs: 1.8,
        sound: 'chime',
        says: [
          'A drop of that. Two of that. And — whose finger is this?',
          'Nearly. Nearly. Nearly. Lunch.',
          'This one’s “Library”. This one’s “Library, After Closing”.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.16, 0], every: 0.6 }, () => {
          const [x, z] = at(8, o.r - 0.08);
          m.part('jam', (t) => ball(t, x, 0.9, z, 0.08, 1.1, 9, 6), shiny);
          m.part('gold', (t) => pipe(t, [v(x, 0.98, z), v(x, 1.08, z)], 0.025, 5), shiny);
        }),
    );
    m.place([0, 0, o.r - 0.62], 'work', 'work', 180);
  },
});

/** The new assistant. He's on trial. Everybody stands very well back. */
export const skunk = piece({
  id: 'in_c123_2_skunk',
  name: 'Skunk in a bow tie',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1.15, 0.7, 2, 0.05) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.toy(
        {
          name: 'new assistant',
          kind: 'once',
          secs: 2.6,
          sound: 'pop',
          says: [
            'He’s new. He’s very keen. Please don’t startle him.',
            'He’s got a natural gift. We’ve asked him to keep it.',
            'May I offer madam a — where’s everyone going?',
          ],
        },
        () => {
          m.part(
            'soot',
            (t) => {
              ball(t, 0, 0.3, 0.02, 0.22, 1.15, 12, 7);
              for (const s of [-1, 1]) {
                ball(t, s * 0.12, 0.05, -0.06, 0.09, 0.55, 8, 4);
                pipe(t, [v(s * 0.19, 0.42, -0.02), v(s * 0.3, 0.3, -0.18)], [0.06, 0.045], 7);
                ball(t, s * 0.11, 0.86, 0, 0.05, 1, 7, 4);
              }
              ball(t, 0, 0.71, -0.02, 0.17, 0.92, 12, 7);
              ball(t, 0, 0.66, -0.17, 0.08, 0.8, 9, 5);
            },
            { gloss: 0.1 },
          );
          m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0.2, 0.2], by: 0.5, every: 0.7 }, () => {
            m.part(
              'soot',
              (t) =>
                pipe(
                  t,
                  [v(0, 0.15, 0.18), v(0, 0.3, 0.42), v(0, 0.75, 0.46), v(0, 1.05, 0.34), v(0, 1.12, 0.16)],
                  [0.06, 0.13, 0.17, 0.16, 0.08],
                  9,
                ),
              { gloss: 0.05 },
            );
            m.part(
              'snow',
              (t) =>
                pipe(
                  t,
                  [v(0, 0.36, 0.52), v(0, 0.75, 0.6), v(0, 1.08, 0.46), v(0, 1.2, 0.22)],
                  [0.06, 0.08, 0.08, 0.04],
                  7,
                ),
              { gloss: 0.05 },
            );
          });
          m.part(
            'snow',
            (t) => {
              pipe(t, [v(0, 0.73, -0.19), v(0, 0.87, -0.08), v(0, 0.87, 0.06)], [0.02, 0.045, 0.05], 6);
              ball(t, 0, 0.3, -0.12, 0.13, 1.25, 9, 5);
            },
            { gloss: 0.1 },
          );
          m.part(
            'coral',
            (t) => {
              for (const s of [-1, 1])
                board(t, [p(0, 0.52), p(s * 0.12, 0.58), p(s * 0.12, 0.46)], -0.245, 0.04);
              ball(t, 0, 0.52, -0.23, 0.03, 1, 6, 4);
            },
            { gloss: 0.5 },
          );
          m.part('ink', (t) => ball(t, 0, 0.68, -0.25, 0.03, 0.8, 7, 4), shiny);
          m.part(
            'snow',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.075, 0.74, -0.155, 0.035, 1.2, 7, 4);
            },
            shiny,
          );
          m.part(
            'ink',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.072, 0.74, -0.182, 0.018, 1.2, 6, 4);
            },
            shiny,
          );
          // A tray, with three of them on it.
          m.part(
            'gold',
            (t) => {
              drum(t, 0, -0.3, 0.3, 0.325, 0.24, 18, 0.01);
            },
            shiny,
          );
          ['plum', 'coral', 'pool'].forEach((c, i) => {
            m.part(c, (t) => drum(t, -0.12 + i * 0.12, -0.32, 0.325, 0.44, 0.045, 8, 0.015), shiny);
            m.part('gold', (t) => ball(t, -0.12 + i * 0.12, 0.47, -0.32, 0.026, 1, 6, 4), shiny);
          });
          appears(m, [0, 0.3, 0.5], () =>
            m.part(
              'lettuce',
              (t) => {
                for (const [x, y, z, r] of [
                  [0.3, 0.32, 0.55, 0.17],
                  [-0.28, 0.4, 0.6, 0.15],
                  [0.05, 0.26, 0.72, 0.19],
                ] as const)
                  ball(t, x, y, z, r, 0.85, 8, 5);
              },
              { gloss: 0, casts: false },
            ),
          );
        },
      );
    });
  },
});

/** Roses, in the ground, inside, so that nobody has to go out for them. */
export const roses = piece({
  id: 'in_c123_2_roses',
  name: 'Bed of roses',
  shelf: 'show',
  zero: 'middle',
  params: {
    w: size('Width', 2, 0.8, 5, 0.1),
    d: size('Depth', 0.6, 0.4, 2, 0.1),
    a: skin('tomato'),
    b: skin('flamingo', 'And'),
  },
  build(o, m) {
    m.part('ivory', (t) => soft(t, -o.w / 2, o.w / 2, 0, 0.3, -o.d / 2, o.d / 2, 0.04, true), { gloss: 0.5 });
    m.part(
      'leaf',
      (t) => {
        const n = Math.round(o.w / 0.34);
        for (let i = 0; i < n; i++)
          ball(
            t,
            ((i + 0.5) / n - 0.5) * (o.w - 0.1),
            0.42,
            (i % 2 ? 0.08 : -0.08) * o.d,
            o.d * 0.42,
            0.72,
            8,
            5,
          );
      },
      { gloss: 0.15 },
    );
    const n = Math.round(o.w / 0.2);
    for (const k of [0, 1])
      m.part(
        k ? o.b : o.a,
        (t) => {
          for (let i = k; i < n; i += 2) {
            const [x, y, z] = [
              ((i + 0.5) / n - 0.5) * (o.w - 0.16),
              0.58 + ((i * 3) % 4) * 0.05,
              (((i * 5) % 3) - 1) * o.d * 0.2 - 0.06,
            ];
            ball(t, x, y, z, 0.075, 0.9, 7, 4);
            for (let q = 0; q < 3; q++)
              ball(t, x + cos(q * 2.1 + i) * 0.06, y - 0.03, z + sin(q * 2.1 + i) * 0.06, 0.05, 0.8, 5, 3);
          }
        },
        { gloss: 0.3 },
      );
  },
});

const glass = { kind: 'window' as const, h: 2.9, up: 0.5, bars: 'middle' as const };
const room: RoomRecipe = {
  v: 1,
  id: 'C123-2',
  name: 'Scent-bottle arcade',
  w: 10.6,
  d: 8.6,
  h: 4,
  shape: 'eight',
  floor: 'check',
  paper: 'plain',
  paint: {
    floor: 'blush',
    floor2: 'ivory',
    wall: 'mauve',
    trim: 'sunflower',
    wood: 'birch',
    one: 'coral',
    two: 'plum',
    three: 'sunflower',
  },
  says: [
    'Top notes of lemon. Bottom notes of bottom.',
    'One squirt. ONE.',
    'Would sir like to smell like sir, or like someone else?',
    'Breathe in. … You may also breathe out.',
    'It’s called “Shh”. You can’t smell it. That’s the secret.',
    'He’s on trial. Stand by the window.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.6, h: 2.6, top: 'arch', glass: true, c: 'plum' },
    { ...glass, wall: 'back', along: -0.95, w: 1.7 },
    { ...glass, wall: 'back', along: 0.95, w: 1.7 },
    { ...glass, wall: 'left', along: -0.85, w: 1.5 },
    { ...glass, wall: 'left', along: 0.85, w: 1.5 },
  ],
  pieces: [
    {
      p: 'in_rug',
      at: [0, 0, 0.1],
      o: { w: 4.6, d: 4.6, round: true, kind: 'dots', a: 'coral', b: 'sunflower' },
    },
    { p: 'in_c123_2_puffer', at: [-0.1, 0, 0.35], o: { h: 2.9 } },
    { p: 'in_c123_2_organ', at: [-2.35, 0, 1.55], deg: -42, o: { r: 1.25, turn: 128, rows: 4 } },
    { p: 'in_c123_2_nose', at: [3.35, 0, 1.75], deg: 32, o: { s: 1.3 } },
    { p: 'in_c123_2_jar', at: [-1.35, 0, -2.45], deg: 160, o: { of: 'sock', skin: 'plum' } },
    { p: 'in_c123_2_jar', at: [-2.35, 0, -2.15], deg: 160, o: { of: 'grass', skin: 'coral' } },
    { p: 'in_c123_2_jar', at: [-3.25, 0, -1.6], deg: 160, o: { of: 'toast', skin: 'plum' } },
    { p: 'in_c123_2_jar', at: [-4.0, 0, -0.85], deg: 160, o: { of: 'rain', skin: 'coral' } },
    { p: 'in_c123_2_skunk', at: [2.15, 0, -2.5], deg: 16 },
    { p: 'in_c123_2_roses', at: [0, 0, 3.75], o: { w: 3, d: 0.7 } },
    { p: 'in_c123_2_roses', at: [4.75, 0, 0], deg: 90, o: { w: 2.4, d: 0.7 } },
    { p: 'in_till', at: [3.35, 0, -1.35], deg: 52, o: { w: 1.4, skin: 'coral', front: 'dots' } },
    { p: 'in_pendant', at: [2.2, 0, -0.4], o: { kind: 'ball', drop: 0.5, skin: 'icing' } },
    { p: 'in_pendant', at: [-2.4, 0, -0.4], o: { kind: 'ball', drop: 0.5, skin: 'icing' } },
  ],
};
export default room;
