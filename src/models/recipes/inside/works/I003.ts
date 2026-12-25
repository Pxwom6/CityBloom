import { steam } from '../../../kit/shelves/insideHome';
import { count, pick, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import { ball, bend, cos, drum, lathe, p, pipe, round, sin, soft, star, v } from '../../../../inside/shapes';
import {
  appears,
  around,
  asleep,
  bx,
  chip,
  disc,
  egg,
  facing2,
  fish,
  flat,
  glass,
  lit,
  matt,
  mouse,
  patch,
  rod,
  satin,
  shiny,
  SIDES,
  slab,
  someone,
} from './_shed';

/** The match works: a choir with coloured hats, a bucket for every one of them, and a fireman who likes the biscuits. */

/** A match standing up, about 1.5 m, with a face under its hat. `burnt`: retired. */
function match(m: RoomMaker, hat: string, h = 1.5, sings = false, burnt = false): void {
  m.part(
    burnt ? 'soot' : 'birch',
    (t) =>
      burnt
        ? pipe(
            t,
            [v(0, 0, 0), v(0.02, h * 0.45, 0.02), v(-0.02, h * 0.7, -0.03), v(-0.06, h * 0.86, -0.14)],
            [0.07, 0.065, 0.06, 0.06],
            6,
          )
        : bx(t, 0, 0, 0, 0.15, h * 0.88, 0.15, 0.015),
    { gloss: burnt ? 0.05 : 0.2, crease: 30 },
  );
  const [y, x, z] = burnt ? [h * 0.9, -0.07, -0.17] : [h * 0.9, 0, 0];
  m.part(hat, (t) => egg(t, x, y, z, 0.145, 0.19, 0.145, 11, 7), { gloss: burnt ? 0.05 : 0.7 });
  m.at({ at: [x, y - (burnt ? 0.02 : 0), z] }, () => {
    if (sings) {
      m.part(
        'ink',
        (t) => {
          for (const s of SIDES) ball(t, s * 0.055, 0.045, -0.125, 0.02, 1.3, 6, 4);
        },
        shiny,
      );
      m.part('wine', (t) => egg(t, 0, -0.055, -0.135, 0.032, 0.042, 0.02, 8, 4), shiny);
    } else {
      m.at({ at: [0, 0.03, -0.135] }, () => asleep(m, 0, 0, 0.055, 0.03));
      if (burnt)
        m.part('snow', (t) => {
          for (const s of SIDES)
            pipe(
              t,
              bend([0, -0.03, -0.14], [s * 0.05, -0.02, -0.15], [s * 0.1, -0.08, -0.12], 3),
              [0.022, 0.02, 0.008],
              5,
            );
        });
    }
  });
}

/** The choir on its steps: each has a note of its own. */
export const choir = piece({
  id: 'in_i003_choir',
  name: 'Choir of matches',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { n: count('In a row', 5, 3, 7) },
  build(o, m) {
    const w = o.n * 0.62 + 0.3;
    m.part(
      'tomato',
      (t) => {
        soft(t, -w / 2, w / 2, 0, 0.55, -0.6, 0, 0.03);
        soft(t, -w / 2, w / 2, 0, 0.28, -1.15, -0.5, 0.03);
      },
      { gloss: 0.4 },
    );
    m.part(
      'gold',
      (t) => {
        soft(t, -w / 2 - 0.02, w / 2 + 0.02, 0.5, 0.57, -0.63, -0.56, 0.015);
        soft(t, -w / 2 - 0.02, w / 2 + 0.02, 0.23, 0.3, -1.18, -1.11, 0.015);
      },
      shiny,
    );
    const hats = ['tomato2', 'sunflower', 'teal', 'plum', 'coral', 'leaf', 'blue'];
    const says = [
      'Laaa.',
      'La!',
      'Do-re-mi, don’t strike me.',
      'LAAA. He’s a tenor.',
      'She’s sharp.',
      'Laaaa. Good lungs. No lungs.',
    ];
    const notes = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19, 21, 23];
    for (let i = 0; i < o.n * 2; i++) {
      const row = i < o.n ? 0 : 1;
      const k = i % o.n;
      const x = w / 2 - 0.15 - (k + 0.5) * 0.62 + (row ? 0 : 0.0);
      if (row && k === o.n - 1 && o.n > 4) {
        // (One of them is asleep. It's a long concert.)
        m.at({ at: [x, 0.55, -0.3], tip: -9 }, () => match(m, hats[(i * 3) % 7]!, 1.3));
        continue;
      }
      m.toy(
        {
          name: 'match',
          kind: 'once',
          secs: 1.3,
          sound: 'chime',
          note: notes[i]!,
          says: [says[i % says.length]!],
        },
        () =>
          m.move({ k: 'bob', way: [0, 0.13, 0], every: 0.65 }, () => {
            m.at({ at: [x, row ? 0.55 : 0.28, row ? -0.3 : -0.84] }, () => {
              match(m, hats[(i * 3) % 7]!, 1.2 + ((i * 5) % 4) * 0.09, true);
              m.part('snow', (t) => {
                // A ruff, and a song book.
                lathe(t, [p(0.09, 0.8), p(0.2, 0.83), p(0.2, 0.87), p(0.09, 0.89)], 10);
                for (const s of SIDES)
                  facing2(t, [
                    v(0, 0.52, -0.2),
                    v(s * 0.17, 0.56, -0.24),
                    v(s * 0.17, 0.76, -0.17),
                    v(0, 0.72, -0.13),
                  ]);
              });
            });
          }),
      );
    }
    m.solid(-w / 2, w / 2, -1.15, 0, 1.4);
  },
});

/** The conductor, up on a matchbox: a mouse with a very small match. */
export const conductor = piece({
  id: 'in_i003_conductor',
  name: 'Conductor',
  shelf: 'pets',
  zero: 'middle',
  params: {},
  build(_o, m) {
    m.part('sunflower', (t) => bx(t, 0, 0, 0, 0.62, 0.3, 0.44, 0.015));
    m.part('tomato', (t) => chip(t, 0, 0.05, -0.224, 0.4, 0.2), flat);
    m.part(
      'cocoa',
      (t) => {
        for (const s of SIDES) slab(t, s * 0.312, 0.06, 0, 0.006, 0.18, 0.4);
      },
      flat,
    );
    m.toy(
      {
        name: 'conductor',
        kind: 'once',
        secs: 3,
        sound: 'musicbox',
        says: [
          'And a-one, and a-two, and nobody rub against anything…',
          'Softly, softly. You’re wood.',
          'From the top. Mind your tops.',
        ],
      },
      () => {
        m.at({ at: [0, 0.3, 0], deg: 180 }, () => {
          mouse(m, 'mist', 1.7);
          m.part('ink', (t) =>
            lathe(t, [p(0, 0.02), p(0.13, 0.02), p(0.14, 0.14), p(0.09, 0.26), p(0, 0.27)], 10, 0, 0.025),
          );
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0.12, 0.2, -0.1], by: 0.7, every: 0.9 }, () => {
            m.part('birch', (t) => rod(t, v(0.12, 0.2, -0.1), v(0.3, 0.55, -0.14), 0.012, 4));
            m.part('tomato2', (t) => ball(t, 0.31, 0.56, -0.14, 0.03, 1.1, 6, 4), shiny);
          });
        });
      },
    );
  },
});

/** One from the old days, burnt right down, with a blanket. Someone has to tell the young ones. */
export const veteran = piece({
  id: 'in_i003_veteran',
  name: 'Burnt match, retired',
  shelf: 'seats',
  zero: 'middle',
  params: {},
  build(_o, m) {
    m.part('teal', (t) => {
      bx(t, 0, 0.12, 0, 0.9, 0.34, 0.8, 0.08);
      bx(t, 0, 0.3, 0.34, 0.9, 0.9, 0.2, 0.09);
      for (const s of SIDES) bx(t, s * 0.42, 0.3, -0.03, 0.18, 0.36, 0.72, 0.07);
    });
    m.toy(
      {
        name: 'old match',
        kind: 'once',
        secs: 2.6,
        sound: 'creak',
        says: [
          '“I lit a birthday once. Six candles! One go!”',
          '“In my day we struck on anything.”',
          'He only smokes a bit now.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.45, 0.1], by: 0.06, every: 1.6 }, () => {
          m.at({ at: [0, 0.4, 0.08] }, () => match(m, 'soot', 1.15, false, true));
          m.part('sunflower', (t) => bx(t, 0, 0.42, -0.14, 0.6, 0.26, 0.5, 0.1), matt);
          m.part(
            'tomato',
            (t) => {
              for (const x of [-0.2, 0, 0.2]) slab(t, x, 0.43, -0.14, 0.05, 0.256, 0.508);
              slab(t, 0, 0.66, -0.14, 0.52, 0.024, 0.07);
            },
            matt,
          );
        });
        steam(m, -0.08, 1.62, -0.1, 2, 'steel', 1.6);
      },
    );
  },
});

/** The fireman, his stool and his jar. */
export const fireman = piece({
  id: 'in_i003_fireman',
  name: 'Fireman, on duty',
  shelf: 'civic',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    m.part(
      'tomato',
      (t) => {
        drum(t, 0.3, 0.1, 0.38, 0.46, 0.25, 14, 0.03);
        around(3, (c, s) =>
          rod(t, v(0.3 + c * 0.15, 0.4, 0.1 + s * 0.15), v(0.3 + c * 0.22, 0, 0.1 + s * 0.22), 0.03, 5),
        );
      },
      satin,
    );
    m.toy(
      {
        name: 'fireman',
        kind: 'once',
        secs: 2.8,
        sound: 'bell',
        says: [
          '“Any fires? No? I’ll wait.” Crunch.',
          '“I’m here for safety.” Crumbs.',
          '“Is that a custard cream? That’s a hazard, that is.”',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0.3, 0.46, 0.1], by: 0.05, every: 0.7 }, () => {
          m.at({ at: [0.3, 0.02, 0.1], deg: -14 }, () => {
            someone(
              m,
              { face: { skin: 1, hair: 3, cut: 0, hat: 0, shirt: 0, glasses: false }, age: 45, wear: 'fire' },
              { armL: [70, -8], armR: [105, 12] },
            );
            m.part('#8a3a2c', (t) => {
              for (const s of SIDES)
                pipe(
                  t,
                  [v(s * 0.1, 0.46, -0.05), v(s * 0.12, 0.45, -0.38), v(s * 0.12, 0.1, -0.42)],
                  [0.09, 0.085, 0.075],
                  7,
                );
            });
            m.part(
              'ink',
              (t) => {
                for (const s of SIDES) bx(t, s * 0.12, -0.02, -0.47, 0.15, 0.12, 0.25, 0.04);
              },
              satin,
            );
            // The biscuit in hand.
            m.at({ at: [-0.27, 0.98, -0.34], lean: -70 }, () => {
              m.part('crust', (t) => drum(t, 0, 0, 0, 0.045, 0.13, 12, 0.012));
              m.part(
                'choc',
                (t) => around(5, (c, s) => ball(t, c * 0.07, 0.045, s * 0.07, 0.02, 0.8, 5, 3)),
                satin,
              );
            });
          });
        });
      },
    );
    // The jar: the biggest thing in his life.
    m.part('crust', (t) => {
      for (let i = 0; i < 9; i++) {
        const [x, z] = [-0.55 + cos(i * 2.4) * 0.17, -0.02 + sin(i * 2.4) * 0.17];
        m.at({ at: [x, 0.12 + i * 0.085, z], tip: (i % 3) * 14 - 14, lean: (i % 4) * 10 - 15 }, () =>
          m.part(i % 3 ? 'crust' : 'choc', (q) => drum(q, 0, 0, 0, 0.055, 0.2, 12, 0.015)),
        );
      }
      drum(t, -0.55, -0.02, 0, 0.05, 0.4, 16, 0.015);
    });
    m.part(
      'ice',
      (t) =>
        lathe(t, [p(0.36, 0.04), p(0.42, 0.14), p(0.42, 0.8), p(0.3, 0.98), p(0.3, 1.04)], 18, -0.55, -0.02),
      glass,
    );
    m.part(
      'tomato',
      (t) => {
        drum(t, -0.55, -0.02, 1.03, 1.12, 0.34, 18, 0.025);
        ball(t, -0.55, 1.18, -0.02, 0.09, 0.9, 9, 5);
      },
      shiny,
    );
    m.solidRound(-0.55, -0.02, 0.42, 1.1);
    m.solidRound(0.3, 0.1, 0.3, 1.1);
  },
});

/** Fire buckets, on hooks and off them. */
export const buckets = piece({
  id: 'in_i003_buckets',
  name: 'Fire buckets',
  shelf: 'civic',
  zero: 'middle',
  solid: 'none',
  params: {
    n: count('How many', 3, 1, 8),
    apart: size('Apart', 0.62, 0.4, 1.4, 0.02),
    who: pick('In one of them', ['nobody', 'duck', 'fish'], 'nobody'),
  },
  build(o, m) {
    for (let i = 0; i < o.n; i++) {
      const x = (i - (o.n - 1) / 2) * o.apart;
      const z = (i % 2) * 0.12;
      m.part(
        'red',
        (t) =>
          lathe(t, [p(0, 0), p(0.17, 0), p(0.25, 0.38), p(0.225, 0.38), p(0.21, 0.3), p(0, 0.3)], 13, x, z),
        shiny,
      );
      m.part(
        'snow',
        (t) => {
          lathe(t, [p(0.256, 0.355), p(0.268, 0.38), p(0.24, 0.395)], 13, x, z);
          pipe(
            t,
            bend(
              [x - 0.24, 0.36, z],
              [x, 0.36 + (i % 2 ? -0.06 : 0.36), z - (i % 2 ? 0.42 : 0)],
              [x + 0.24, 0.36, z],
              6,
            ),
            0.012,
            4,
          );
        },
        shiny,
      );
      m.part('pool', (t) => disc(t, x, 0.335, z, 0.215, 13), shiny);
      m.solidRound(x, z, 0.22, 0.4);
      if (i === (o.n - 1) >> 1 && o.who !== 'nobody')
        m.toy(
          {
            name: 'bucket',
            kind: 'once',
            secs: 2.2,
            sound: o.who === 'duck' ? 'quack' : 'splash',
            says:
              o.who === 'duck'
                ? ['Fire duck. She’s had the training.', 'Quack! (All clear.)']
                : ['Plip.', 'It’s a goldfish. It’s for morale.'],
          },
          () =>
            m.move({ k: 'bob', way: [0, o.who === 'duck' ? 0.08 : 0.35, 0], every: 1.1 }, () => {
              if (o.who === 'duck') {
                m.part(
                  'yellow',
                  (t) => {
                    egg(t, x, 0.4, z + 0.02, 0.12, 0.09, 0.14, 9, 5);
                    ball(t, x, 0.53, z - 0.06, 0.078, 1, 9, 5);
                  },
                  shiny,
                );
                m.part('marigold', (t) => egg(t, x, 0.52, z - 0.15, 0.035, 0.014, 0.04, 6, 3), shiny);
                m.part(
                  'ink',
                  (t) => {
                    for (const s of SIDES) ball(t, x + s * 0.035, 0.555, z - 0.12, 0.012, 1, 5, 3);
                  },
                  shiny,
                );
                m.part(
                  'tomato',
                  (t) => {
                    lathe(t, [p(0.11, 0.57), p(0.075, 0.585), p(0.07, 0.63), p(0, 0.66)], 10, x, z - 0.05);
                  },
                  shiny,
                );
              } else
                m.at({ at: [x, 0.33, z], tip: -62, scale: 0.45 }, () =>
                  fish(m, 'marigold', 'butter', 0.8, 0.34),
                );
            }),
        );
    }
  },
});

/** A strip to strike on as long as a wall, and one match with a run-up. */
export const strike = piece({
  id: 'in_i003_strike',
  name: 'Striking strip',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 3.6, 1.5, 6, 0.1), h: size('Height', 0.8, 0.4, 1.4, 0.05) },
  build(o, m) {
    m.part('cocoa', (t) => soft(t, -o.w / 2, o.w / 2, 0, o.h, -0.05, 0, 0.01));
    m.part(
      'cocoa+',
      (t) => {
        for (let j = 0; j < 4; j++)
          for (let i = 0; i < Math.round(o.w / 0.2); i++)
            chip(
              t,
              -o.w / 2 + 0.12 + i * 0.2 + (j % 2) * 0.1 - 0.02,
              0.09 + (j * (o.h - 0.14)) / 4,
              -0.054,
              0.055,
              0.055,
            );
      },
      flat,
    );
    m.toy(
      {
        name: 'striker',
        kind: 'once',
        secs: 3.4,
        sound: 'match',
        says: [
          'Fffft! Everyone reach for a bucket.',
          'Only on Fridays, and only this one. He’s insured.',
          'Ooh. Pretty. …Bucket!',
        ],
      },
      () => {
        m.move({ k: 'open', way: [-o.w * 0.72, 0, 0], time: 0.6 }, () => {
          m.at({ at: [o.w * 0.38, o.h * 0.5, -0.14], tip: -58 }, () =>
            m.at({ at: [0, -1.1, 0] }, () => {
              m.part('birch', (t) => bx(t, 0, 0, 0, 0.13, 1.1, 0.13, 0.012), { crease: 30 });
              m.part('tomato2', (t) => egg(t, 0, 1.12, 0, 0.13, 0.17, 0.13, 10, 6), satin);
            }),
          );
          appears(m, [o.w * 0.38, o.h * 0.5, -0.2], () => {
            for (const [c, k, z] of [
              ['flame', 1, -0.22],
              ['marigold', 0.75, -0.28],
              ['neonyellow', 0.5, -0.33],
            ] as const)
              m.move({ k: 'flicker', at: [o.w * 0.38, o.h * 0.4, z], by: 0.2, rate: 1 }, () =>
                m.part(
                  c,
                  (t) =>
                    lathe(
                      t,
                      [
                        p(0, o.h * 0.35),
                        p(0.17 * k, o.h * 0.35 + 0.16 * k),
                        p(0.1 * k, o.h * 0.35 + 0.45 * k),
                        p(0, o.h * 0.35 + 0.85 * k),
                      ],
                      9,
                      o.w * 0.38,
                      z,
                    ),
                  lit,
                ),
              );
            m.lamp([o.w * 0.38, o.h * 0.5 + 0.5, -0.7], 'flame', 1.6, 5.5);
          });
        });
      },
    );
  },
});

/** A seat made of three large matches and a good deal of trust. */
export const pew = piece({
  id: 'in_i003_pew',
  name: 'Matchwood pew',
  shelf: 'seats',
  zero: 'middle',
  params: { w: size('Width', 1.7, 0.8, 3, 0.1) },
  build(o, m) {
    m.part(
      'birch',
      (t) => {
        for (const z of [-0.14, 0, 0.14]) bx(t, 0.05, 0.36, z, o.w, 0.11, 0.12, 0.012);
        for (const s of SIDES)
          for (const z of SIDES) bx(t, s * o.w * 0.38, 0, z * 0.12, 0.1, 0.37, 0.1, 0.012);
      },
      { crease: 30 },
    );
    for (const [i, c] of (['teal', 'tomato2', 'sunflower'] as const).entries())
      m.part(c, (t) => egg(t, -o.w / 2 - 0.02, 0.415, -0.14 + i * 0.14, 0.12, 0.085, 0.08, 9, 5), satin);
    for (const x of [-0.4, 0.4]) m.place([x, 0.48, 0], 'watch', 'sit', 180);
  },
});

/** The works' own matchbox, pushed half open: a bed for the night shift. */
export const tray = piece({
  id: 'in_i003_tray',
  name: 'Matchbox bunk',
  shelf: 'beds',
  zero: 'middle',
  solid: 'own',
  params: { sleeve: skin('blue', 'Sleeve') },
  build(o, m) {
    m.part(
      o.sleeve,
      (t) => {
        soft(t, -0.95, 0.95, 0.62, 0.7, -0.1, 1.25, 0.02);
        soft(t, -0.95, 0.95, 0, 0.06, -0.1, 1.25, 0.02);
      },
      satin,
    );
    m.part('cocoa', (t) => {
      for (const s of SIDES) soft(t, s * 0.92 - 0.035, s * 0.92 + 0.035, 0.03, 0.67, -0.1, 1.25, 0.015);
    });
    m.part(
      'sunflower',
      (t) =>
        patch(
          t,
          star(10, 0.44, 0.3).map(([x, z]) => p(x, z + 0.58)),
          0.704,
        ),
      flat,
    );
    m.part('tomato', (t) => patch(t, round(14, 0.2, 0, 0.58), 0.709), flat);
    m.part('cream', (t) => {
      soft(t, -0.85, 0.85, 0.07, 0.14, -1.25, 0.4, 0.015);
      for (const s of SIDES) soft(t, s * 0.84 - 0.03, s * 0.84 + 0.03, 0.08, 0.5, -1.25, 0.4, 0.015);
      soft(t, -0.87, 0.87, 0.08, 0.5, -1.28, -1.22, 0.015);
    });
    // Three of the late shift, in caps, under a quilt.
    m.toy(
      {
        name: 'night shift',
        kind: 'once',
        secs: 3,
        sound: 'swish',
        says: [
          'Shh. Safety matches. They sleep very safely.',
          'Zzz. …strike anywhere… zzz.',
          'Lights out means something in here.',
        ],
      },
      () => {
        for (const [i, c] of (['tomato2', 'teal', 'plum'] as const).entries()) {
          const x = -0.5 + i * 0.5;
          m.move({ k: 'bob', way: [0, 0.035, 0], every: 1.4, phase: i * 0.3 }, () => {
            m.part(c, (t) => egg(t, x, 0.36, -0.88, 0.17, 0.15, 0.2, 11, 6), satin);
            m.at({ at: [x, 0.44, -0.98], lean: 62 }, () => asleep(m, 0, -0.045, 0.06, 0.032));
            m.part(['sunflower', 'snow', 'icing'][i]!, (t) => {
              pipe(
                t,
                [v(x, 0.37, -1.02), v(x + 0.04, 0.42, -1.12), v(x + 0.16, 0.4, -1.12)],
                [0.13, 0.08, 0.02],
                8,
              );
              ball(t, x + 0.19, 0.38, -1.12, 0.035, 1, 6, 4);
            });
          });
        }
      },
    );
    m.part('snow', (t) => bx(t, 0, 0.14, -0.95, 1.5, 0.12, 0.4, 0.05));
    m.part('lagoon', (t) => soft(t, -0.82, 0.82, 0.2, 0.42, -0.72, 0.3, 0.08), matt);
    m.part(
      'sunflower',
      (t) => {
        for (let i = 0; i < 4; i++)
          for (let j = 0; j < 2; j++) patch(t, round(8, 0.075, -0.6 + i * 0.4, -0.5 + j * 0.3), 0.424);
      },
      flat,
    );
    m.solid(-0.95, 0.95, -1.25, 1.25, 0.7);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I003',
  name: 'Match works',
  w: 10.6,
  d: 6.4,
  h: 3.4,
  floor: 'boards',
  paper: 'half',
  paint: {
    floor: 'larch',
    floor2: 'honey',
    wall: 'butter',
    wall2: 'blue',
    trim: 'snow',
    wood: 'birch',
    one: 'blue',
    two: 'tomato',
    three: 'sunflower',
  },
  says: [
    'No running. No rubbing. No corduroy.',
    'We’ve never had a fire. We’ve had a lot of biscuits.',
    'The red ones sing higher.',
    'Careful with him. He goes off.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 2.2, w: 1.5, h: 2.4, c: 'navy' },
    { kind: 'window', wall: 'front', along: -1.8, w: 1.6, h: 1.4, up: 1 },
    { kind: 'window', wall: 'back', along: 4.35, w: 1.1, h: 1.3, up: 1.6 },
    { kind: 'window', wall: 'left', along: -1.9, w: 1.4, h: 1.4, up: 1.35 },
    { kind: 'window', wall: 'right', along: 0.6, w: 1.5, h: 1.4, up: 1.1 },
  ],
  pieces: [
    { p: 'in_i003_choir', wall: ['back', -0.45], o: { n: 6 } },
    { p: 'in_i003_conductor', at: [0.45, 0, 0.55], deg: 0 },
    { p: 'in_i003_fireman', at: [3.6, 0, -0.55], deg: 22 },
    { p: 'in_i003_tray', at: [-3.75, 0, 0.5], deg: 24, o: { sleeve: 'tomato' } },
    { p: 'in_i003_veteran', at: [4.45, 0, 2.2], deg: 34 },
    { p: 'in_i003_strike', wall: ['left', 0.65, 1.5], o: { w: 2.8, h: 0.75 } },
    { p: 'in_i003_buckets', at: [-1.35, 0, -1.6], deg: -8, o: { n: 3, who: 'duck' } },
    { p: 'in_i003_buckets', at: [4.8, 0, 0.85], deg: 90, o: { n: 2 } },
    { p: 'in_i003_buckets', at: [-4.6, 0, 2.8], o: { n: 2, who: 'nobody' } },
    { p: 'in_i003_buckets', at: [-3.6, 0, -2.5], deg: 12, o: { n: 3, who: 'fish' } },
    { p: 'in_hose', wall: ['left', -0.95, 1.0] },
    { p: 'in_i003_buckets', at: [0.45, 0, -2.4], o: { n: 1 } },
    { p: 'in_i003_pew', at: [1.6, 0, -0.75], deg: 14 },
    { p: 'in_picture', wall: ['back', 2.75, 1.7], o: { of: 'rocket', w: 1, h: 0.8, frame: 'tomato' } },
    { p: 'in_pendant', at: [0.4, 0, 0.7], o: { skin: 'sunflower', drop: 0.75, kind: 'ball', power: 1.4 } },
    { p: 'in_pendant', at: [3.7, 0, -0.3], o: { skin: 'sunflower', drop: 0.85, kind: 'ball' } },
    { p: 'in_pendant', at: [-3.6, 0, 0.6], o: { skin: 'sunflower', drop: 0.95, kind: 'ball', power: 0.8 } },
    { p: 'in_doormat', at: [2.2, 0, -2.8], o: { w: 1.3 } },
  ],
};
export default room;
