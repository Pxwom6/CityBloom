import { piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  box,
  cos,
  dome,
  drum,
  facing,
  hoop,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  v,
  type P2,
} from '../../../../inside/shapes';
import { catSitting, fire, steam } from '../../../kit/shelves/insideHome';
import { appears, beltOf, flat, folk, lit, muffs, shiny, someone, TAU } from './_works-one';

/** The bell foundry: eleven bells, from one for a mouse to one you could live in. Everybody wears ear muffs. */

/** The outline of a bell whose mouth is 1 across half, its crown at 0 and its lip below. */
const BELL: P2[] = [
  p(0.93, -1.62),
  p(1, -1.62),
  p(1, -1.52),
  p(0.84, -1.3),
  p(0.68, -0.95),
  p(0.6, -0.5),
  p(0.54, -0.24),
  p(0.36, -0.06),
  p(0, 0),
];
function bellOn(m: RoomMaker, r: number, y: number, c: string, n = 18): void {
  m.part(
    c,
    (t) => {
      lathe(
        t,
        BELL.map(([a, b]) => p(a * r, y + b * r)),
        n,
      );
      lathe(
        t,
        [p(0, y - r * 0.2), p(r * 0.5, y - r * 0.3), p(r * 0.62, y - r * 0.95), p(r * 0.93, y - r * 1.62)],
        n,
      );
      pipe(
        t,
        Array.from({ length: 9 }, (_, i) =>
          v(cos((i / 8) * Math.PI) * r * 0.2, y - r * 0.04 + sin((i / 8) * Math.PI) * r * 0.26, 0),
        ),
        r * 0.07,
        6,
      );
    },
    shiny,
  );
  m.part(
    `${c}-`,
    (t) => {
      for (const [a, b] of [
        [0.89, -1.36],
        [0.575, -0.42],
      ] as const)
        hoop(t, 0, y + b * r, 0, a * r, r * 0.025, n, 5);
    },
    shiny,
  );
}

/** Ten in a row on a red beam: a tune, for whoever knows one. */
export const rack = piece({
  id: 'in_i102_2_rack',
  name: 'Ten bells on a beam',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Width', 7.6, 4, 10, 0.1), skin: skin('tomato') },
  build(o, m) {
    const a = o.w / 2;
    const h = 3.05;
    m.part(
      o.skin,
      (t) => {
        soft(t, -a, a, h, h + 0.26, -0.15, 0.15, 0.04);
        for (const x of [-a + 0.14, a - 0.14]) {
          soft(t, x - 0.13, x + 0.13, 0, h, -0.13, 0.13, 0.04);
          for (const s of [-1, 1]) pipe(t, [v(x, 1.3, 0), v(x, 0.05, s * 0.62)], 0.075, 6);
        }
        for (const s of [-1, 1])
          pipe(t, [v(s * (a - 0.2), h - 0.62, 0), v(s * (a - 0.75), h + 0.04, 0)], 0.07, 6);
      },
      { gloss: 0.6 },
    );
    m.part(
      'gold',
      (t) => {
        for (const x of [-a, a]) ball(t, x * 0.98, h + 0.34, 0, 0.12, 1, 9, 6);
      },
      shiny,
    );
    const rs = [0.5, 0.43, 0.37, 0.32, 0.275, 0.235, 0.2, 0.17, 0.145, 0.12];
    const notes = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16];
    const gap = (o.w - 0.9 - rs.reduce((s, r) => s + r * 2, 0)) / 9;
    let x = a - 0.45;
    const cs = ['brass', 'gold', 'copper', 'brass', 'gold', 'copper', 'brass', 'gold', 'copper', 'gold'];
    rs.forEach((r, i) => {
      x -= r;
      const at = x;
      const drop = 0.18 + i * 0.045;
      m.at({ at: [at, 0, 0] }, () => {
        m.part('birch', (t) => pipe(t, [v(0, h + 0.02, 0), v(0, h - drop + r * 0.15, 0)], 0.022, 5));
        m.toy(
          {
            name: ['doh', 'ray', 'me', 'fah', 'soh', 'lah', 'te', 'doh again', 'a small one', 'the smallest'][
              i
            ]!,
            kind: 'once',
            secs: 1.6,
            sound: 'bell',
            note: notes[i],
            says:
              i === 9
                ? ['Ting. That’s it. That’s all it’s got.', 'For mice, mostly.']
                : i
                  ? []
                  : ['DONG. Every good tune starts here.', 'Doh.'],
          },
          () =>
            m.move(
              { k: 'swing', axis: [0, 0, 1], at: [0, h - drop + r * 0.2, 0], by: 0.34, every: 0.7 },
              () => {
                bellOn(m, r, h - drop, cs[i]!, i < 5 ? 16 : 12);
                m.part('iron', (t) => {
                  pipe(t, [v(0, h - drop - r * 0.3, 0), v(0, h - drop - r * 1.62, 0)], r * 0.05, 4);
                  ball(t, 0, h - drop - r * 1.68, 0, r * 0.17, 1, 7, 4);
                });
              },
            ),
        );
      });
      x -= r + gap;
    });
    for (const s of [-1, 1]) m.solid(s * (a - 0.14) - 0.14, s * (a - 0.14) + 0.14, -0.6, 0.6, h);
    m.place([a - 1.6, 0, -0.95], 'work', 'work', 180);
  },
});

/** The eleventh. The foreman has his office in it. */
export const house = piece({
  id: 'in_i102_2_house',
  name: 'Bell with an office in it',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How big', 1.5, 0.9, 2, 0.05), skin: skin('brass') },
  build(o, m) {
    const { r } = o;
    const top = r * 1.62 + 0.42;
    m.toy(
      {
        name: 'the big one',
        kind: 'once',
        secs: 3,
        sound: 'gong',
        note: -5,
        says: [
          'BONNNNNG. (He’s used to it.)',
          '“Come in! WHAT? I said come in!”',
          'It’s only rung on his birthday. And when you do that.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, top, 0], by: 0.022, every: 0.3 }, () => {
          bellOn(m, r, top, o.skin, 30);
          m.part(
            'gold',
            (t) => {
              for (let i = 0; i < 14; i++) {
                const a = (i / 14) * TAU;
                ball(t, cos(a) * r * 0.865, top - r * 1.3, sin(a) * r * 0.865, 0.075, 1, 7, 4);
              }
            },
            shiny,
          );
          // Its door, standing open, a window, and a pot of flowers.
          const z = -r * 0.99;
          const arch = (w: number, h: number, up: number): P2[] => [
            p(-w / 2, up),
            ...Array.from({ length: 9 }, (_, i) =>
              p(-cos((i / 8) * Math.PI) * (w / 2), h + sin((i / 8) * Math.PI) * (w / 2)),
            ),
            p(w / 2, up),
          ];
          m.at({ at: [0, 0.4, 0], lean: 9 }, () => {
            m.part('soot', (t) => board(t, arch(0.86, 1.0, 0.02), z - 0.03, 0.4), flat);
            m.part('butter', (t) => board(t, arch(0.74, 0.96, 0.02), z - 0.045, 0.02), {
              glow: 0.75,
              ...flat,
            });
            m.part(
              'plum',
              (t) => {
                pipe(
                  t,
                  arch(0.9, 1.0, 0).map(([x, y]) => v(x, y, z - 0.05)),
                  0.06,
                  6,
                );
              },
              { gloss: 0.6 },
            );
            m.at({ at: [0.42, 0, z - 0.06], deg: -64 }, () => {
              m.part(
                'plum',
                (t) =>
                  board(
                    t,
                    arch(0.8, 0.98, 0.03).map(([x, y]) => p(x - 0.42, y)),
                    -0.05,
                    0.06,
                    0.01,
                  ),
                { gloss: 0.7 },
              );
              m.part('gold', (t) => ball(t, -0.7, 0.62, -0.08, 0.05, 1, 8, 5), shiny);
            });
          });
          m.at({ deg: 52, at: [0, 0.4, 0], lean: 9 }, () => {
            m.part('plum', (t) => board(t, round(16, 0.34, 0, 1.12), z + 0.06, 0.1, 0.02), { gloss: 0.6 });
            m.part('butter', (t) => board(t, round(16, 0.26, 0, 1.12), z + 0.045, 0.02), {
              glow: 0.85,
              ...flat,
            });
            m.part('plum', (t) => {
              box(t, -0.27, 0.27, 1.1, 1.14, z + 0.03, z + 0.05);
              box(t, -0.02, 0.02, 0.86, 1.38, z + 0.03, z + 0.05);
            });
          });
          m.lamp([0, 1.2, z - 0.7], 'bulb', 1.2, 3.4);
        }),
    );
    m.part(
      'gunmetal',
      (t) => {
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * TAU + 0.9;
          soft(
            t,
            cos(a) * r * 0.8 - 0.14,
            cos(a) * r * 0.8 + 0.14,
            0,
            0.44,
            sin(a) * r * 0.8 - 0.14,
            sin(a) * r * 0.8 + 0.14,
            0.04,
          );
        }
        drum(t, 0, 0, 0.34, 0.42, r * 0.92, 24, 0.02);
      },
      { gloss: 0.4 },
    );
    m.part('oak', (t) => {
      soft(t, -0.5, 0.5, 0, 0.21, -r - 0.62, -r - 0.05, 0.02);
      soft(t, -0.42, 0.42, 0.2, 0.42, -r - 0.3, -r + 0.2, 0.02);
    });
    m.part('tomato', (t) => soft(t, -0.3, 0.3, 0.21, 0.235, -r - 0.56, -r - 0.34, 0.01));
    m.solidRound(0, 0, r, 2.8);
    m.step(-0.5, 0.5, -r - 0.62, -r - 0.02, 0.21);
    m.place([0.05, 0.21, -r - 0.4], 'desk', 'stand', 0);
  },
});

/** Bronze, as soup: it has its ladle, its bubbles, and somebody has put a carrot in. */
export const soup = piece({
  id: 'in_i102_2_soup',
  name: 'Bronze, simmering',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How big', 0.78, 0.5, 1.2, 0.02) },
  build(o, m) {
    const { r } = o;
    const h = 1.12;
    m.at({ at: [0, 0, 0] }, () => fire(m, 0, 0, 0, true, 1.15));
    m.part(
      'soot',
      (t) => {
        lathe(
          t,
          [
            p(0, 0.3),
            p(r * 0.6, 0.34),
            p(r, 0.62),
            p(r * 1.03, h - 0.12),
            p(r * 1.12, h),
            p(r * 1.02, h + 0.02),
            p(r * 0.94, h - 0.1),
          ],
          24,
        );
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * TAU + 0.5;
          pipe(
            t,
            [v(cos(a) * r * 0.8, 0.5, sin(a) * r * 0.8), v(cos(a) * r * 1.05, 0, sin(a) * r * 1.05)],
            0.07,
            6,
          );
        }
      },
      { gloss: 0.7 },
    );
    m.toy(
      {
        name: 'bronze soup',
        kind: 'once',
        secs: 5,
        sound: 'glug',
        says: [
          'More salt? More tin.',
          'A ladle for the bell, and none for the cook.',
          'Who put the carrot in?',
        ],
      },
      () => {
        m.part(
          'flame',
          (t) =>
            facing(
              t,
              round(24, r * 0.98).map(([x, z]) => v(x, h - 0.08, z)),
              [0, 1, 0],
            ),
          { glow: 0.8, ...flat },
        );
        m.part(
          'neonyellow',
          (t) => {
            for (let i = 0; i < 5; i++) {
              const a = i * 1.35;
              hoop(t, cos(a) * r * 0.5, h - 0.075, sin(a) * r * 0.5, 0.09 + (i % 3) * 0.05, 0.014, 10, 4);
            }
          },
          { glow: 0.9, casts: false },
        );
        m.lamp([0, h + 0.55, -0.1], 'flame', 1.7, 5);
        m.at({ at: [-0.3, h - 0.02, -0.34], deg: 40 }, () => {
          m.part('marigold', (t) => pipe(t, [v(-0.2, 0.03, 0), v(0.2, 0.06, 0)], [0.02, 0.075], 8), {
            gloss: 0.6,
          });
          m.part('leaf', (t) => {
            for (const k of [-1, 0, 1]) pipe(t, [v(0.2, 0.06, 0), v(0.36, 0.12, k * 0.07)], 0.02, 4);
          });
        });
        // The ladle, big enough to sit in: down, round, and out over the mould.
        const lx = r + 0.62;
        m.move({ k: 'swing', axis: [0, 0, 1], at: [lx * 0.62, h + 0.62, 0.1], by: -0.34, every: 5 }, () => {
          m.part(
            'chrome',
            (t) => {
              lathe(
                t,
                [
                  p(0, h + 0.1),
                  p(0.2, h + 0.13),
                  p(0.32, h + 0.3),
                  p(0.34, h + 0.42),
                  p(0.31, h + 0.42),
                  p(0.27, h + 0.3),
                  p(0, h + 0.2),
                ],
                16,
                lx * 0.62,
                0.1,
              );
              pipe(
                t,
                [
                  v(lx * 0.62 - 0.3, h + 0.4, 0.1),
                  v(lx * 0.62 - 0.55, h + 1.5, 0.12),
                  v(lx * 0.62 - 0.72, h + 1.62, 0.12),
                  v(lx * 0.62 - 0.82, h + 1.5, 0.12),
                ],
                0.042,
                7,
              );
            },
            shiny,
          );
          m.part(
            'flame',
            (t) =>
              facing(
                t,
                round(14, 0.3).map(([x, z]) => v(x + lx * 0.62, h + 0.37, z + 0.1)),
                [0, 1, 0],
              ),
            { glow: 0.9, ...flat },
          );
        });
        appears(m, [lx * 0.62 + 0.32, h + 0.36, 0.1], () =>
          m.part(
            'flame',
            (t) =>
              pipe(
                t,
                bend([lx * 0.62 + 0.28, h + 0.36, 0.1], [lx + 0.12, h + 0.3, 0.1], [lx + 0.12, 0.5, 0.1], 7),
                [0.05, 0.075, 0.08, 0.08, 0.08],
                8,
              ),
            lit,
          ),
        );
        m.at({ at: [lx + 0.12, 0, 0.1] }, () =>
          appears(m, [0, 0.5, 0], () =>
            m.part(
              'flame',
              (t) => {
                hoop(t, 0, 0.5, 0, 0.3, 0.05, 18, 6);
                dome(t, 0, 0.5, 0, 0.12, 0.08, 9, 3);
              },
              lit,
            ),
          ),
        );
      },
    );
    // The mould: a box of sand with the shape of a bell pressed into it.
    m.at({ at: [r + 0.74, 0, 0.1] }, () => {
      m.part('wood', (t) => {
        for (const s of [-1, 1]) {
          soft(t, -0.6, 0.6, 0, 0.5, s * 0.5 - 0.05, s * 0.5 + 0.05, 0.02);
          soft(t, s * 0.56 - 0.05, s * 0.56 + 0.05, 0, 0.5, -0.5, 0.5, 0.02);
        }
      });
      m.part('sand', (t) => box(t, -0.52, 0.52, 0.1, 0.46, -0.46, 0.46, ['y-']));
      m.part(
        'soot',
        (t) => {
          hoop(t, 0, 0.465, 0, 0.3, 0.05, 18, 4);
        },
        flat,
      );
      m.part('tangerine', (t) => hoop(t, 0, 0.475, 0, 0.3, 0.028, 18, 4), { glow: 0.5, casts: false });
      m.solid(-0.62, 0.62, -0.56, 0.56, 0.5);
    });
    steam(m, 0, h + 0.1, 0.2, 3, 'snow', 2.2);
    m.solidRound(0, 0, r * 1.1, h);
    m.place([-0.1, 0, -r - 0.7], 'cook', 'work', 180);
  },
});

/** Somebody who used to be a moose, and minds the noise. */
export const moose = piece({
  id: 'in_i102_2_moose',
  name: 'Moose head',
  shelf: 'walls',
  zero: 'wall',
  params: { s: size('How big', 1.35, 0.6, 2, 0.05) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part(
        'mahogany',
        (t) =>
          board(
            t,
            [p(-0.3, 0.34), p(0.3, 0.34), p(0.32, -0.1), p(0, -0.46), p(-0.32, -0.1)],
            -0.08,
            0.08,
            0.015,
          ),
        { gloss: 0.6 },
      );
      m.toy(
        {
          name: 'moose',
          kind: 'once',
          secs: 2.6,
          sound: 'moo',
          note: -5,
          says: ['“WHAT?”', 'He’s not stuffed. He’s knitted.', 'He had them on before anybody else did.'],
        },
        () =>
          m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.24, every: 1.3 }, () => {
            m.part(
              'chestnut',
              (t) => {
                pipe(t, [v(0, -0.12, -0.05), v(0, 0.08, -0.3)], [0.2, 0.17], 11);
                pipe(t, [v(0, 0.12, -0.24), v(0, 0.02, -0.5), v(0, -0.06, -0.72)], [0.2, 0.17, 0.19], 11);
              },
              { gloss: 0.12 },
            );
            m.part('biscuit', (t) => ball(t, 0, -0.09, -0.8, 0.16, 0.85, 10, 6), { gloss: 0.2 });
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) {
                  ball(t, s * 0.12, 0.17, -0.42, 0.036, 1.2, 7, 4);
                  ball(t, s * 0.06, -0.05, -0.945, 0.024, 0.8, 6, 4);
                }
              },
              shiny,
            );
            m.part(
              'butter',
              (t) => {
                for (const s of [-1, 1]) {
                  pipe(
                    t,
                    bend([s * 0.1, 0.3, -0.24], [s * 0.4, 0.3, -0.24], [s * 0.6, 0.66, -0.24], 5),
                    [0.045, 0.06, 0.08, 0.06, 0.03],
                    6,
                  );
                  for (const [x, y] of [
                    [0.3, 0.6],
                    [0.44, 0.72],
                    [0.76, 0.62],
                  ] as const)
                    pipe(
                      t,
                      [v(s * (x > 0.6 ? 0.52 : x + 0.05), x > 0.6 ? 0.45 : 0.38, -0.24), v(s * x, y, -0.26)],
                      [0.055, 0.02],
                      5,
                    );
                }
              },
              { gloss: 0.3 },
            );
            m.at({ at: [0, 0, -0.26] }, () => muffs(m, 0.12, 0.24, 'tomato'));
          }),
      );
    });
  },
});

/** Bells on the move wear woolly hats, so as not to. */
export const quiet = piece({
  id: 'in_i102_2_belt',
  name: 'Bells in woolly hats',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Length', 3.6, 2, 8, 0.1), skin: skin('two') },
  build(o, m) {
    const cs = ['tomato', 'pool', 'leaf', 'sunflower', 'plum'];
    beltOf(
      m,
      {
        w: o.w,
        n: 5,
        slow: 13,
        h: 0.6,
        skin: o.skin,
        says: ['Shh. They’re asleep.', 'Knitted by the night shift. So nobody hears them go.'],
      },
      (i) => {
        m.part(
          'brass',
          (t) =>
            lathe(t, [p(0, 0.02), p(0.2, 0), p(0.21, 0.03), p(0.15, 0.14), p(0.125, 0.3), p(0, 0.32)], 14),
          shiny,
        );
        m.part(
          cs[i]!,
          (t) => {
            dome(t, 0, 0.2, 0, 0.158, 0.2, 13, 4);
            hoop(t, 0, 0.2, 0, 0.155, 0.04, 14, 5);
          },
          { gloss: 0.05 },
        );
        m.part('snow', (t) => ball(t, 0, 0.44, 0, 0.066, 1, 7, 4));
      },
    );
    m.place([0, 0, 0.8], 'work', 'work', 0);
  },
});

/** The tuner, his fork, and a cat who has heard it all before. */
export const tuner = piece({
  id: 'in_i102_2_tuner',
  name: 'Tuner',
  shelf: 'work',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.part('three', (t) => drum(t, 0, 0, 0, 0.3, 0.42, 18, 0.03), { gloss: 0.6 });
    m.toy(
      {
        name: 'tuner',
        kind: 'once',
        secs: 2.4,
        sound: 'chime',
        says: ['“Pardon?”', '“No, I’ve HAD lunch, thank you.”', '“A bit flat. No, that’s the cat.”'],
      },
      () => {
        m.at({ at: [0, 0.3, 0] }, () => {
          someone(m, folk(4, 'overalls', 60), { armL: [-118, 0], armR: [-20, 0], head: [0, 8] });
          muffs(m, 1.27, 0.26, 'sunflower');
        });
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0.25, 1.6, -0.35], by: 0.06, every: 0.09 }, () =>
          m.part(
            'chrome',
            (t) => {
              pipe(t, [v(0.25, 1.45, -0.36), v(0.25, 1.75, -0.4)], 0.03, 6);
              for (const s of [-1, 1])
                pipe(
                  t,
                  [v(0.25, 1.75, -0.4), v(0.25 + s * 0.09, 1.82, -0.4), v(0.25 + s * 0.09, 2.3, -0.4)],
                  0.028,
                  6,
                );
            },
            shiny,
          ),
        );
      },
    );
    m.at({ at: [-0.72, 0, -0.1], deg: 18, scale: 1.5 }, () => {
      catSitting(m, 'slate');
      muffs(m, 0.31, 0.088, 'flamingo');
    });
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I102-2',
  name: 'Bell foundry',
  w: 13,
  d: 7.8,
  h: 4,
  floor: 'stone',
  paper: 'half',
  paint: { floor: 'mauve', floor2: 'lilac', wall2: 'plum' },
  says: [
    'WHAT?',
    'No thanks, I’ve just had one!',
    'Half past WHAT?',
    'He said “ding”. It was more of a “dong”.',
    'Lovely and quiet in here, isn’t it?',
    'PARDON?',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.9, h: 2.8, c: 'plum' },
    { kind: 'window', wall: 'back', along: -0.75, w: 1.2, h: 1.6, up: 0.95, top: 'arch', bars: 'cross' },
    { kind: 'window', wall: 'left', along: 2.4, w: 1.1, h: 1.8, up: 1.2, top: 'arch', bars: 'cross' },
    { kind: 'window', wall: 'front', along: 3.8, w: 1.6, h: 1.6, up: 1 },
    { kind: 'window', wall: 'front', along: -3.8, w: 1.6, h: 1.6, up: 1 },
  ],
  pieces: [
    { p: 'in_i102_2_house', at: [4.1, 0, 1.55], deg: -4, o: { r: 1.5 } },
    { p: 'in_i102_2_rack', at: [-2.35, 0, 2.9], o: { w: 7.8 } },
    { p: 'in_i102_2_soup', at: [-3.4, 0, -0.5], deg: -4 },
    { p: 'in_i102_2_moose', wall: ['left', -1.5, 2.55] },
    { p: 'in_i102_2_belt', at: [3.2, 0, -2.3], deg: 6 },
    { p: 'in_i102_2_tuner', at: [0.75, 0, 0.9], deg: 24 },
    { p: 'in_w1_lunch', at: [-5.6, 0, -2.6], deg: 28, o: { in: 'cake', skin: 'pool', s: 1.6 } },
    { p: 'in_w1_lamp', at: [2.9, 0, -1.6], o: { drop: 0.8, skin: 'two' } },
    { p: 'in_w1_lamp', at: [-0.6, 0, -1.2], o: { drop: 0.8, skin: 'two', power: 1.8 } },
    { p: 'in_w1_lamp', at: [-5.3, 0, 0.1], o: { drop: 0.8, skin: 'two' } },
    { p: 'in_doormat', at: [0, 0, -3.5], o: { w: 1.6 } },
  ],
};
export default room;
