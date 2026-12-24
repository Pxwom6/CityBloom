import { steam } from '../../../kit/shelves/insideHome';
import { count, pick, piece, size, skin } from '../../../../inside/furniture';
import type { PartOptions, RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import { ball, bend, board, drum, lathe, p, pipe, soft, star, v } from '../../../../inside/shapes';
import { speck } from '../../../../inside/shell';
import {
  appears,
  around,
  bx,
  disc,
  egg,
  eyes,
  facing2,
  flat,
  loop,
  matt,
  plate,
  rod,
  satin,
  shiny,
  SIDES,
  slab,
} from './_shed';

/** The game studio: we are in the game. Level one, and the boss is in. */

/** A picture in square blocks, from rows of letters; `at` its foot and middle, blocks `s` big. */
function blocks(
  m: RoomMaker,
  rows: readonly string[],
  cs: Record<string, string>,
  x: number,
  y: number,
  z: number,
  s: number,
  deep = s,
  opt?: PartOptions,
): void {
  const w = rows[0]!.length;
  for (const [k, c] of Object.entries(cs))
    m.part(
      c,
      (t) => {
        rows.forEach((row, j) => {
          for (let i = 0; i < w;) {
            if (row[i] !== k) {
              i++;
              continue;
            }
            let e = i;
            while (row[e] === k) e++;
            // (Seen from the street, so the row reads from your left, which is +x.)
            slab(t, x + (w / 2 - (i + e) / 2) * s, y + (rows.length - 1 - j) * s, z, (e - i) * s, s, deep);
            i = e;
          }
        });
      },
      opt ?? satin,
    );
}

const CLOUD = ['....WWWW....', '..WWWWWWWW..', 'WWWWWWWWWWWW', '.SSSSSSSSSS.'];
/** The hero: a duck, in a scarf. He was the only one who applied. */
const HERO = [
  '...YYYY....',
  '..YYYYYY...',
  '..YYWKYYOO.',
  '..YYYYYOOOO',
  '..PPPPPP...',
  'PPPYYYYY...',
  'P.YYYYYYY..',
  'YYYGGYYYY..',
  '.YYYYYYYY..',
  '..YYYYYY...',
  '...OO.OO...',
];

/** Sky, clouds and hills, in good big squares. */
export const sky = piece({
  id: 'in_i022_sky',
  name: 'Sky of the level',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 9.6, 3, 13, 0.1),
    h: size('Height', 3.6, 2, 5, 0.1),
    seed: count('Which level', 1, 1, 9),
  },
  build(o, m) {
    const s = 0.16;
    const n = Math.floor(o.w / 2.6);
    for (let i = 0; i < n; i++) {
      const x = -o.w / 2 + ((i + 0.5) * o.w) / n;
      m.move({ k: 'bob', way: [0.12, 0, 0], every: 4 + i }, () =>
        blocks(
          m,
          CLOUD,
          { W: 'snow', S: 'powder' },
          x,
          o.h - 0.95 - speck(i, o.seed) * 0.55,
          -0.05,
          s * 0.85,
          0.06,
          matt,
        ),
      );
    }
    // Hills: steps, of course.
    const hill = (c: string, x: number, w: number, hh: number, z: number): void =>
      m.part(
        c,
        (t) => {
          for (let k = 0; k < hh; k++) {
            const half = (w / 2) * (1 - (k * k) / (hh * hh)) + 0.3;
            const [a, b] = [Math.max(-o.w / 2, x - half), Math.min(o.w / 2, x + half)];
            soft(t, a, b, k * 0.24, (k + 1) * 0.24, z, 0, 0.001);
          }
        },
        matt,
      );
    hill('meadow', -o.w * 0.28, o.w * 0.42, 6, -0.04);
    hill('leaf', o.w * 0.2, o.w * 0.5, 5, -0.07);
    hill('meadow', o.w * 0.42, o.w * 0.3, 3, -0.1);
  },
});

/** The blocks you bump, the coins you get, and who is getting them. */
export const level = piece({
  id: 'in_i022_level',
  name: 'Blocks, coins and the hero',
  shelf: 'fun',
  zero: 'back',
  solid: 'own',
  params: { h: size('Blocks at', 1.95, 1.3, 3, 0.05) },
  build(o, m) {
    const s = 0.52;
    const y = o.h;
    const brick = (x: number, yy: number): void => {
      m.part('plum', (t) => bx(t, x, yy, -0.5, s, s, s, 0.02), { gloss: 0.3 });
      m.part(
        'mauve',
        (t) => {
          for (const q of [0.33, 0.66]) slab(t, x, yy + s * q, -0.5 - s / 2 - 0.004, s, 0.022, 0.01);
          for (const [a, b] of [
            [0, 0.166],
            [-0.25, 0.5],
            [0.25, 0.5],
            [0, 0.83],
          ] as const)
            slab(t, x + a * s, yy + b * s - s * 0.15, -0.5 - s / 2 - 0.004, 0.022, s * 0.3, 0.01);
        },
        flat,
      );
    };
    for (const x of [2.6, 2.08, 1.04]) brick(x, y);
    for (const x of [-0.6, -1.12, -2.16, -2.68]) brick(x, y + 0.55);
    // The one with the star on: bump it.
    for (const [i, [x, yy]] of (
      [
        [1.56, y],
        [-1.64, y + 0.55],
      ] as const
    ).entries())
      m.toy(
        {
          name: 'star block',
          kind: 'once',
          secs: 1.4,
          sound: 'chime',
          note: i ? 12 : 7,
          says: i
            ? ['Bump. It’s a sandwich! Extra life.', 'Bump. Empty. That’s level two for you.']
            : [
                'PING! That’s a hundred.',
                'Ping! That’s lunch money.',
                'Ping! Don’t spend it all in one castle.',
              ],
        },
        () => {
          m.move({ k: 'bob', way: [0, 0.14, 0], every: 0.7 }, () => {
            m.part('sunflower', (t) => bx(t, x, yy, -0.5, s, s, s, 0.04), { gloss: 0.7, glow: 0.2 });
            m.part(
              'snow',
              (t) => board(t, star(5, s * 0.34, s * 0.16, x, yy + s * 0.48), -0.5 - s / 2 - 0.02, 0.03),
              flat,
            );
            m.part(
              'crust',
              (t) => {
                for (const a of SIDES)
                  for (const b of [0.12, 0.88])
                    slab(t, x + a * s * 0.38, yy + s * b - 0.02, -0.5 - s / 2 - 0.005, 0.045, 0.045, 0.012);
              },
              flat,
            );
          });
          appears(m, [x, yy + s + 0.4, -0.5], () => {
            m.move({ k: 'spin', axis: [0, 1, 0], at: [x, 0, -0.5], rate: 2 }, () => {
              if (i) {
                m.part('bread', (t) => {
                  bx(t, x, yy + s + 0.22, -0.5, 0.42, 0.08, 0.36, 0.03);
                  bx(t, x, yy + s + 0.4, -0.5, 0.42, 0.1, 0.36, 0.04);
                });
                m.part('lettuce', (t) => bx(t, x, yy + s + 0.3, -0.5, 0.47, 0.05, 0.4, 0.02));
                m.part('tomato', (t) => bx(t, x, yy + s + 0.35, -0.5, 0.44, 0.05, 0.38, 0.01));
              } else
                m.part('gold', (t) => plate(t, x, yy + s + 0.42, -0.5, 0.27, 0.09, 16), {
                  gloss: 1,
                  glow: 0.5,
                });
            });
          });
        },
      );
    // Coins, in a nice curve.
    for (let i = 0; i < 4; i++) {
      const [x, yy] = [0.75 - i * 0.42, y + 0.35 + (i === 1 || i === 2 ? 0.45 : 0.18)];
      m.toy(
        {
          name: 'coin',
          kind: 'once',
          secs: 1,
          sound: 'chime',
          note: [4, 7, 11, 16][i]!,
          says: [['Ping!'], ['Ping! Ping!'], ['Kerching.'], ['Ping! Is that all of them? Never.']][i]!,
        },
        () =>
          m.move({ k: 'bob', way: [0, 0.25, 0], every: 0.5 }, () =>
            m.move({ k: 'spin', axis: [0, 1, 0], at: [x, 0, -0.5], rate: 0.45 }, () => {
              m.part('gold', (t) => plate(t, x, yy, -0.5, 0.19, 0.06, 14), { gloss: 1, glow: 0.45 });
              m.part(
                'butter',
                (t) => {
                  slab(t, x, yy - 0.09, -0.545, 0.05, 0.18, 0.01);
                  slab(t, x, yy - 0.09, -0.455, 0.05, 0.18, 0.01);
                },
                { glow: 0.5, casts: false },
              );
            }),
          ),
      );
    }
    m.lamp([0.2, y + 0.4, -1.3], 'gold', 1.1, 4.5);
    // The hero. He's on his break, but his legs aren't.
    m.toy(
      {
        name: 'hero',
        kind: 'once',
        secs: 2.4,
        sound: 'boing',
        says: [
          'Quack. Boing. Quack. Boing.',
          '“Is it me, or is it the same tree again?”',
          'Three lives. He’s on his second sandwich.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.3, 0], every: 0.55 }, () =>
          blocks(
            m,
            HERO,
            { Y: 'yellow', W: 'snow', K: 'ink', O: 'marigold', P: 'plum', G: 'sunflower' },
            2.35,
            y + s,
            -0.5,
            0.085,
            0.26,
          ),
        ),
    );
  },
});

/** The green pipe. It goes to the kitchen. */
export const tube = piece({
  id: 'in_i022_pipe',
  name: 'Pipe to the kitchen',
  shelf: 'kitchen',
  zero: 'middle',
  solid: 'round',
  params: { h: size('Height', 1.05, 0.5, 2, 0.05) },
  build(o, m) {
    m.part(
      'green',
      (t) => {
        lathe(
          t,
          [
            p(0, 0),
            p(0.5, 0),
            p(0.5, o.h - 0.3),
            p(0.62, o.h - 0.3),
            p(0.62, o.h),
            p(0.46, o.h),
            p(0.46, 0.2),
            p(0, 0.2),
          ],
          22,
        );
      },
      shiny,
    );
    m.part(
      'sunflower',
      (t) =>
        lathe(t, [p(0.63, o.h - 0.2), p(0.645, o.h - 0.19), p(0.645, o.h - 0.11), p(0.63, o.h - 0.1)], 22),
      satin,
    );
    m.part(
      'lime',
      (t) => {
        pipe(t, [v(-0.36, 0.02, -0.36), v(-0.36, o.h - 0.32, -0.36)], 0.035, 4);
        pipe(t, [v(-0.45, o.h - 0.27, -0.45), v(-0.45, o.h - 0.03, -0.45)], 0.035, 4);
      },
      shiny,
    );
    m.part('ink', (t) => disc(t, 0, o.h - 0.16, 0, 0.47, 18), flat);
    m.toy(
      {
        name: 'pipe',
        kind: 'once',
        secs: 3.2,
        sound: 'pop',
        says: [
          'Order up! Two toast, one tea.',
          'It goes to the kitchen. Mind the marmalade.',
          'It smells of eggs and adventure.',
        ],
      },
      () => {
        m.move({ k: 'open', way: [0, 0.95, 0], time: 0.35 }, () => {
          const y = o.h - 1.05;
          // A cook's hand, up out of the pipe, with a tray.
          m.part('peach', (t) => {
            pipe(t, [v(0, y, 0), v(0, y + 0.62, 0)], [0.1, 0.08], 8);
            ball(t, 0, y + 0.7, 0, 0.11, 0.8, 9, 5);
          });
          m.part('snow', (t) => pipe(t, [v(0, y - 0.05, 0), v(0, y + 0.3, 0)], 0.14, 9), matt);
          m.part('chrome', (t) => drum(t, 0, 0, y + 0.78, y + 0.82, 0.42, 18, 0.01), shiny);
          m.part('toast', (t) => {
            for (const s of SIDES)
              m.at({}, () => bx(t, -0.14 + s * 0.05, y + 0.82, 0.05, 0.06, 0.28, 0.28, 0.02));
          });
          m.part(
            'tomato',
            (t) =>
              lathe(
                t,
                [p(0, y + 0.82), p(0.08, y + 0.82), p(0.11, y + 1.0), p(0.09, y + 1.0), p(0, y + 0.96)],
                12,
                0.18,
                -0.08,
              ),
            shiny,
          );
          steam(m, 0.18, y + 1.05, -0.08, 2, 'snow', 1.3);
        });
      },
    );
    m.solidRound(0, 0, 0.62, o.h);
  },
});

/** The boss's door. Three hearts. */
export const boss = piece({
  id: 'in_i022_boss',
  name: 'Boss’s door',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: {},
  build(_o, m) {
    m.part(
      'slate',
      (t) => {
        bx(t, -1.05, 0, -0.3, 0.5, 2.35, 0.6, 0.03);
        bx(t, 1.05, 0, -0.3, 0.5, 2.35, 0.6, 0.03);
        bx(t, 0, 2.1, -0.3, 1.7, 0.45, 0.6, 0.03);
        for (let i = 0; i < 5; i++) bx(t, -1.08 + i * 0.54, 2.5, -0.3, 0.3, 0.3, 0.6, 0.02);
      },
      { gloss: 0.3 },
    );
    m.part(
      'gunmetal',
      (t) => {
        for (const s of SIDES)
          for (let i = 0; i < 4; i++)
            slab(t, s * (0.95 + (i % 2) * 0.18), 0.25 + i * 0.5, -0.605, 0.26, 0.14, 0.01);
      },
      flat,
    );
    m.part('wine', (t) => soft(t, -0.8, 0.8, 0, 2.1, -0.06, 0, 0.01), matt);
    // Three hearts, in squares.
    const HEART = ['.RR.RR.', 'RWRRRRR', 'RRRRRRR', '.RRRRR.', '..RRR..', '...R...'];
    for (let i = 0; i < 3; i++)
      m.move({ k: 'bob', way: [0, 0.03, 0], every: 0.9, phase: i / 3 }, () =>
        blocks(m, HEART, { R: 'poppy', W: 'snow' }, 0.62 - i * 0.62, 2.95, -0.42, 0.075, 0.12, {
          glow: 0.75,
          casts: false,
        }),
      );
    m.lamp([0, 2.8, -1.1], 'poppy', 1.0, 3.8);
    m.toy(
      {
        name: 'boss',
        kind: 'once',
        secs: 4,
        sound: 'meow',
        says: [
          '“MRRROW.” Nobody has ever beaten him.',
          'You have to tickle him three times. Nobody’s that brave.',
          'He’s asleep on the keyboard. He’s the boss, he can.',
          'GAME OVER. (Purr.)',
        ],
      },
      () => {
        for (const s of SIDES)
          m.move({ k: 'open', axis: [0, 1, 0], at: [s * 0.8, 0, -0.3], by: s * 1.75, time: 0.4 }, () => {
            m.part('plum', (t) => bx(t, s * 0.4, 0, -0.34, 0.79, 2.08, 0.12, 0.02), satin);
            m.part(
              'gold',
              (t) => {
                for (const y of [0.35, 1.0, 1.65])
                  for (const x of [0.2, 0.6])
                    pipe(t, [v(s * x, y, -0.4), v(s * x, y, -0.52)], [0.08, 0.004], 5);
                loop(t, s * 0.12, 1.05, -0.43, 0.09, 0.02, 12, 5);
              },
              shiny,
            );
          });
        m.at({ at: [0, 0.32, -0.42], scale: 1.75 }, () => {
          m.part('ginger', (t) => {
            egg(t, 0, 0.26, 0.05, 0.26, 0.28, 0.13, 13, 8);
            ball(t, 0, 0.64, 0.0, 0.2, 0.92, 13, 8);
            for (const s of SIDES) {
              lathe(t, [p(0, 0.95), p(0.08, 0.77), p(0, 0.75)], 5, s * 0.12, 0.01);
              egg(t, s * 0.1, 0.04, -0.08, 0.07, 0.055, 0.1, 8, 4);
            }
          });
          m.part('snow', (t) => {
            egg(t, 0, 0.26, -0.05, 0.15, 0.19, 0.06, 10, 5);
            egg(t, 0, 0.57, -0.155, 0.09, 0.06, 0.06, 9, 5);
          });
          m.part('icing', (t) => ball(t, 0, 0.6, -0.21, 0.02, 0.8, 6, 3));
          eyes(m, 0, 0.67, -0.17, 0.08, 0.05, 'ginger');
          m.part(
            'gold',
            (t) => {
              lathe(t, [p(0.13, 0.8), p(0.145, 0.82), p(0.15, 0.9), p(0.13, 0.9)], 12);
              around(6, (c, s) => lathe(t, [p(0, 1.02), p(0.04, 0.88), p(0, 0.87)], 4, c * 0.14, s * 0.14));
            },
            shiny,
          );
          m.part(
            'tomato',
            (t) => {
              // His cape.
              for (const s of SIDES)
                facing2(t, [
                  v(s * 0.12, 0.46, 0.0),
                  v(s * 0.34, 0.02, 0.1),
                  v(s * 0.2, 0.02, 0.16),
                  v(0, 0.46, 0.12),
                ]);
              pipe(t, bend([-0.17, 0.47, -0.05], [0, 0.4, -0.2], [0.17, 0.47, -0.05], 5), 0.025, 5);
            },
            matt,
          );
        });
      },
    );
    m.solid(-1.3, -0.8, -0.6, 0, 2.4);
    m.solid(0.8, 1.3, -0.6, 0, 2.4);
    m.solid(-0.8, 0.8, -0.42, 0, 2.4);
  },
});

/** Where the level is drawn: a desk made of the level. */
export const desk = piece({
  id: 'in_i022_desk',
  name: 'Desk, level two',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { c: skin('blue', 'Screen'), of: pick('On it', ['worm', 'car', 'hero'], 'worm') },
  build(o, m) {
    m.part('meadow', (t) => bx(t, 0, 0.62, 0, 1.7, 0.16, 0.8, 0.01), matt);
    m.part(
      'crust',
      (t) => {
        for (const s of SIDES)
          for (let i = 0; i < 2; i++) bx(t, s * 0.6, i * 0.31, 0, 0.42, 0.305, 0.6, 0.02);
      },
      matt,
    );
    m.part(
      'ink',
      (t) => {
        bx(t, 0, 0.86, 0.16, 1.05, 0.68, 0.1, 0.03);
        bx(t, 0, 0.78, 0.16, 0.3, 0.1, 0.2, 0.02);
        bx(t, 0, 0.78, -0.22, 0.75, 0.035, 0.24, 0.01);
      },
      satin,
    );
    // (The screen's on the far side for you, so it has a second one this way for visitors.)
    m.toy(
      {
        name: 'screen',
        kind: 'once',
        secs: 2.2,
        sound: 'arcade',
        says: [
          'Beep boop. It’s nearly done. It’s always nearly done.',
          'That’s not a bug. That’s Kevin.',
          'New level! It’s the same, but blue.',
        ],
      },
      () => {
        m.part(`${o.c}`, (t) => slab(t, 0, 0.9, 0.105, 0.95, 0.58, 0.01), {
          glow: 0.65,
          casts: false,
          crease: 0,
        });
        const pic: Record<string, [string[], Record<string, string>]> = {
          worm: [
            ['...........', '.LLLLL...R.', '.....L.....', '.LLLLL.....', '.L.........', '.LLLLLLK...'],
            { L: 'lime', R: 'poppy', K: 'snow' },
          ],
          car: [
            ['...........', '...TTTT....', '..TWTWTT...', '.TTTTTTTTT.', '..K....K...', 'GGGGGGGGGGG'],
            { T: 'tomato', W: 'snow', K: 'ink', G: 'steel' },
          ],
          hero: [HERO, { Y: 'yellow', W: 'snow', K: 'ink', O: 'marigold', P: 'tomato', G: 'sunflower' }],
        };
        const [rows, cs] = pic[o.of]!;
        m.move({ k: 'bob', way: [0, 0.03, 0], every: 0.4 }, () =>
          blocks(m, rows, cs, 0, 0.94, 0.095, 0.5 / rows.length, 0.012, { glow: 0.6, casts: false }),
        );
      },
    );
    m.solid(-0.85, 0.85, -0.4, 0.4, 0.8);
    m.place([0.05, 0, -0.75], 'desk', 'work', 180);
  },
});

/** Ground, in squares: grass on top. */
export const steps = piece({
  id: 'in_i022_steps',
  name: 'Steps of ground',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { n: count('Steps', 3, 1, 5), s: size('Block', 0.5, 0.3, 0.8, 0.02) },
  build(o, m) {
    const s = o.s;
    const x0 = (-(o.n - 1) / 2) * s;
    m.part(
      'sienna',
      (t) => {
        for (let i = 0; i < o.n; i++)
          for (let j = 0; j <= i; j++)
            bx(t, x0 + i * s, j * s * 0.62, 0, s - 0.01, s * 0.62 - 0.01, s * 1.6, 0.015);
      },
      matt,
    );
    m.part(
      'meadow',
      (t) => {
        for (let i = 0; i < o.n; i++) {
          bx(t, x0 + i * s, (i + 1) * s * 0.62 - 0.1, 0, s + 0.01, 0.12, s * 1.6 + 0.03, 0.01);
          for (const q of [-0.3, 0.05, 0.32])
            bx(t, x0 + i * s + q * s, (i + 1) * s * 0.62 - 0.2, -s * 0.8, s * 0.14, 0.12, 0.03, 0.004);
        }
      },
      matt,
    );
    for (let i = 0; i < o.n; i++)
      m.solid(x0 + (i - 0.5) * s, x0 + (i + 0.5) * s, -s * 0.8, s * 0.8, (i + 1) * s * 0.62);
    // The flag at the end.
    const top = o.n * s * 0.62;
    const fx = x0 + (o.n - 1) * s;
    m.part('snow', (t) => rod(t, v(fx, top, 0.1), v(fx, top + 1.5, 0.1), 0.03, 6), shiny);
    m.part('gold', (t) => ball(t, fx, top + 1.54, 0.1, 0.07, 1, 8, 5), shiny);
    m.toy(
      {
        name: 'flag',
        kind: 'once',
        secs: 2.6,
        sound: 'cheer',
        says: ['LEVEL CLEAR! Back to level one.', 'Two thousand points and a sit down.'],
      },
      () =>
        m.move({ k: 'open', way: [0, 0.75, 0], time: 0.7 }, () =>
          blocks(
            m,
            ['GGGGG.', 'GGWGGG', 'GWWWGG', 'GGWGGG', 'GGGGG.'],
            { G: 'green', W: 'snow' },
            fx - 0.3,
            top + 0.25,
            0.1,
            0.09,
            0.03,
          ),
        ),
    );
    m.place([x0, s * 0.62, -0.05], 'rest', 'sit', 0);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I022',
  name: 'Game studio',
  w: 10.6,
  d: 6.6,
  h: 3.9,
  floor: 'check',
  paper: 'plain',
  dim: 0.35,
  paint: {
    floor: 'mintice',
    floor2: 'meadow',
    wall: 'screen',
    wall2: 'pool',
    trim: 'navy',
    wood: 'crust',
    one: 'blue',
    two: 'tomato',
    three: 'sunflower',
  },
  says: [
    'I’ve been on level two since Easter.',
    'Don’t wake the boss. We’ve only three hearts.',
    'Just one more go. It’s research.',
    'Jump. No, press jump. No, YOU jump.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.9, h: 2.5, glass: true, c: 'navy' },
    { kind: 'window', wall: 'front', along: 3.4, w: 1.8, h: 1.6, up: 0.9 },
    { kind: 'window', wall: 'front', along: -3.4, w: 1.8, h: 1.6, up: 0.9 },
    { kind: 'window', wall: 'right', along: 0.2, w: 1.7, h: 1.4, up: 1.1 },
  ],
  pieces: [
    { p: 'in_i022_sky', wall: ['back', 0], o: { w: 10.3, h: 3.9, seed: 2 } },
    { p: 'in_i022_sky', wall: ['left', 0], o: { w: 6.3, h: 3.9, seed: 4 } },
    { p: 'in_i022_level', wall: ['back', -1.7], o: { h: 1.55 } },
    { p: 'in_i022_boss', wall: ['back', 3.35], o: {} },
    { p: 'in_i022_pipe', at: [3.9, 0, 0.15], o: { h: 1.0 } },
    { p: 'in_i022_steps', at: [-3.6, 0, -0.9], deg: 0, o: { n: 3, s: 0.55 } },
    { p: 'in_i022_desk', at: [1.45, 0, -0.35], deg: 8, o: { c: 'navy', of: 'worm' } },
    { p: 'in_i022_desk', at: [-0.85, 0, -0.2], deg: -6, o: { c: 'pool', of: 'car' } },
    { p: 'in_beanbag', at: [2.9, 0, -2.0], deg: 30, o: { skin: 'tomato' } },
    { p: 'in_pendant', at: [0.4, 0, -1.6], o: { skin: 'sunflower', drop: 0.9, kind: 'ball' } },
    { p: 'in_doormat', at: [0, 0, -2.95], o: { w: 1.6 } },
  ],
};
export default room;
