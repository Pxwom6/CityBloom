import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  board,
  box,
  cos,
  drum,
  heart,
  hoop,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  star,
  v,
  type P2,
} from '../../../../inside/shapes';
import { appears, blot, flat, patch, shiny, squiggle, TAU } from './_highstreet';

/** Inside the typewriter: a writers' office, where you walk over the keys and the letter on the wall gets longer. */

/** What's on each key, which is what it prints: no letters, since nobody could agree on the first one. */
const signs: readonly ((s: number, x: number, y: number) => P2[])[] = [
  (s, x, y) => star(5, s, s * 0.45, x, y),
  (s, x, y) => heart(s * 1.1, x, y),
  (s, x, y) => [p(x - s, y - s * 0.7), p(x + s, y - s * 0.7), p(x, y + s)],
  (s, x, y) => round(14, s * 0.9, x, y),
  (s, x, y) => [
    p(x - s * 0.75, y - s * 0.75),
    p(x + s * 0.75, y - s * 0.75),
    p(x + s * 0.75, y + s * 0.75),
    p(x - s * 0.75, y + s * 0.75),
  ],
  (s, x, y) => [p(x, y - s), p(x + s * 0.75, y), p(x, y + s), p(x - s * 0.75, y)],
  (s, x, y) => star(4, s * 1.1, s * 0.35, x, y),
  (s, x, y) => star(8, s, s * 0.6, x, y),
  (s, x, y) => [
    p(x - s * 0.3, y - s),
    p(x + s * 0.3, y - s),
    p(x + s * 0.3, y - s * 0.3),
    p(x + s, y - s * 0.3),
    p(x + s, y + s * 0.3),
    p(x + s * 0.3, y + s * 0.3),
    p(x + s * 0.3, y + s),
    p(x - s * 0.3, y + s),
    p(x - s * 0.3, y + s * 0.3),
    p(x - s, y + s * 0.3),
    p(x - s, y - s * 0.3),
    p(x - s * 0.3, y - s * 0.3),
  ],
  (s, x, y) => [
    p(x - s, y - s * 0.5),
    p(x + s, y - s * 0.5),
    p(x + s * 0.6, y + s * 0.6),
    p(x - s * 0.6, y + s * 0.6),
  ],
];

/** The keys, the arms, and the paper they hit. Tread on one. */
export const works = piece({
  id: 'in_c122_works',
  name: 'Keys to walk on',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: {
    w: size('Width', 6.4, 4, 9, 0.1),
    h: size('Paper goes up to', 4, 2.4, 5.4, 0.1),
    body: skin('green'),
    cap: skin('ivory', 'Keys'),
  },
  build(o, m) {
    const X = o.w / 2;
    const cs = ['tomato', 'flamingo', 'sunflower', 'pool', 'leaf', 'plum', 'marigold', 'teal', 'red', 'navy'];
    // The body's own shoulders, and the pit the arms lie in.
    m.part(
      o.body,
      (t) => {
        for (const s of [-1, 1]) {
          soft(t, s * X - 0.22, s * X + 0.22, 0, 1.15, -0.95, 0, 0.08);
          soft(t, s * X - 0.2, s * X + 0.2, 0, 0.72, -1.7, -0.9, 0.08);
          soft(t, s * X - 0.18, s * X + 0.18, 0, 0.38, -2.4, -1.65, 0.08);
        }
        soft(t, -X, X, 0, 0.42, -0.95, -0.6, 0.05);
      },
      { gloss: 0.7 },
    );
    m.part(
      'coal',
      (t) => {
        patch(t, [p(-X + 0.2, -1.95), p(X - 0.2, -1.95), p(X - 0.2, -0.95), p(-X + 0.2, -0.95)], 0.01);
      },
      flat,
    );
    m.part(
      'gold',
      (t) => {
        const q = Array.from({ length: 19 }, (_, i) =>
          v(-cos((i / 18) * 3.14159) * (X - 0.7), 0.32 + sin((i / 18) * 3.14159) * 0.2, -0.98),
        );
        pipe(t, q, 0.05, 5);
      },
      shiny,
    );
    // Paper, roller, bell: the carriage, all of which goes along when it's asked.
    const W = o.w * 0.72;
    m.toy(
      {
        name: 'carriage',
        sound: 'bell',
        says: [
          'Ding! New paragraph.',
          'Ding! That’s the end of the line. Mind the gap.',
          'It only wants pushing. Then it wants pushing again.',
        ],
      },
      () =>
        m.move({ k: 'open', way: [0.6, 0, 0], time: 0.35 }, () => {
          m.part(
            'snow',
            (t) => {
              box(t, -W / 2, W / 2, 0.95, o.h - 0.3, -0.12, -0.08);
              pipe(t, [v(-W / 2, o.h - 0.24, -0.2), v(W / 2, o.h - 0.24, -0.2)], 0.12, 8);
            },
            { gloss: 0.05 },
          );
          m.part(
            'ink',
            (t) => {
              const y = (i: number) => o.h - 0.62 - i * 0.24;
              squiggle(t, W * 0.12, W * 0.42, y(0), -0.13, 0.05, 1);
              for (let i = 2; i < 7; i++)
                squiggle(
                  t,
                  -W * (i === 6 ? 0.05 : 0.43 - (i % 3) * 0.04),
                  W * (i === 2 ? 0.34 : 0.43),
                  y(i),
                  -0.13,
                  0.05,
                  i + 2,
                );
            },
            flat,
          );
          m.part('coal', (t) => pipe(t, [v(-X - 0.1, 1.12, -0.42), v(X + 0.1, 1.12, -0.42)], 0.27, 14), {
            gloss: 0.5,
          });
          m.part(
            'chrome',
            (t) => {
              for (const s of [-1, 1])
                pipe(t, [v(s * (X + 0.08), 1.12, -0.42), v(s * (X + 0.34), 1.12, -0.42)], 0.05, 7);
              pipe(
                t,
                [v(X + 0.02, 1.4, -0.5), v(X + 0.16, 1.62, -0.75), v(X + 0.14, 1.72, -1.05)],
                [0.05, 0.045, 0.06],
                7,
              );
              pipe(t, [v(-W / 2 - 0.3, 1.45, -0.42), v(W / 2 + 0.3, 1.45, -0.42)], 0.028, 6);
              for (const s of [-1, 1])
                pipe(t, [v(s * W * 0.36, 1.45, -0.35), v(s * W * 0.36, 1.45, -0.62)], 0.09, 9);
            },
            shiny,
          );
          m.part(
            o.body,
            (t) => {
              for (const s of [-1, 1])
                for (const k of [0.34, 0.46])
                  pipe(t, [v(s * (X + k - 0.06), 1.12, -0.42), v(s * (X + k + 0.06), 1.12, -0.42)], 0.24, 12);
            },
            { gloss: 0.6 },
          );
          m.at({ at: [-X + 0.35, 1.5, -0.4] }, () =>
            m.part(
              'gold',
              (t) =>
                lathe(
                  t,
                  [p(0, 0), p(0.2, 0), p(0.17, 0.12), p(0.1, 0.2), p(0.03, 0.23), p(0.04, 0.28), p(0, 0.3)],
                  13,
                ),
              shiny,
            ),
          );
        }),
    );
    // Two reels of ribbon, the red and the other one.
    m.toy(
      {
        name: 'ribbon',
        kind: 'once',
        secs: 2.4,
        sound: 'whirr',
        says: [
          'Red for what you mean. Black for what you say.',
          'It’s been round eleven times. So has the plot.',
        ],
      },
      () => {
        for (const s of [-1, 1])
          m.move({ k: 'spin', axis: [0, 1, 0], at: [s * (X - 0.62), 0, -1.32], rate: 0.5 }, () => {
            m.part(
              'chrome',
              (t) => {
                drum(t, s * (X - 0.62), -1.32, 0.42, 0.45, 0.34, 16, 0);
                drum(t, s * (X - 0.62), -1.32, 0.6, 0.63, 0.34, 16, 0.01);
                for (let i = 0; i < 3; i++)
                  ball(
                    t,
                    s * (X - 0.62) + cos(i * 2.09) * 0.2,
                    0.64,
                    -1.32 + sin(i * 2.09) * 0.2,
                    0.035,
                    1,
                    6,
                    3,
                  );
              },
              shiny,
            );
            m.part(s > 0 ? 'tomato' : 'soot', (t) => drum(t, s * (X - 0.62), -1.32, 0.45, 0.6, 0.29, 16, 0), {
              gloss: 0.3,
            });
          });
        m.part(
          'tomato',
          (t) => pipe(t, [v(X - 0.62, 0.52, -1.02), v(X * 0.4, 1.28, -0.74), v(0, 1.36, -0.72)], 0.035, 4),
          { gloss: 0.3 },
        );
        m.part(
          'soot',
          (t) => pipe(t, [v(-X + 0.62, 0.52, -1.02), v(-X * 0.4, 1.28, -0.74), v(0, 1.36, -0.72)], 0.035, 4),
          { gloss: 0.3 },
        );
      },
    );
    const says = [
      ['Clack.'],
      ['Clack. Aww.'],
      ['Clack! Bigger!'],
      ['Clack. Nought. Or a biscuit.'],
      ['Clack. The boring one.'],
      ['Clack. Diamonds, at last.'],
      ['Clack. That’s a footnote.'],
      ['Clack. Where the detective sits down.'],
      ['Clack. And.'],
      ['Clack. A hat. Chapter one.'],
    ];
    for (let i = 0; i < 10; i++) {
      const row = i < 5 ? 0 : 1;
      const k = i % 5;
      const x = X * 0.68 - k * X * 0.34 - (row ? X * 0.085 : -X * 0.085);
      const z = -2.55 - row * 0.92;
      const c = cs[i]!;
      const px = x * 0.8;
      m.toy(
        {
          name: `key ${i + 1}`,
          kind: 'once',
          secs: 0.9,
          tread: true,
          sound: 'type',
          note: [0, 2, 4, 7, 9, 12, 14, 16, 19, 21][i]!,
          says: says[i]!,
        },
        () => {
          m.move({ k: 'open', way: [0, -0.09, 0], time: 0.06 }, () => {
            m.part('chrome', (t) => hoop(t, x, 0.2, z, 0.39, 0.035, 22, 5), shiny);
            m.part(o.cap, (t) => drum(t, x, z, 0.12, 0.215, 0.38, 22, 0.02), { gloss: 0.6 });
            m.part(c, (t) => patch(t, signs[i]!(0.21, x, z), 0.222), flat);
          });
          m.move({ k: 'open', axis: [1, 0, 0], at: [px * 0.7, 0.3, -1.02], by: 1.52, time: 0.09 }, () => {
            m.part(
              'chrome',
              (t) => {
                pipe(t, [v(px * 0.7, 0.3, -1.02), v(px * 0.86, 0.3, -2.0)], 0.04, 5);
                soft(t, px * 0.86 - 0.12, px * 0.86 + 0.12, 0.2, 0.42, -2.12, -1.94, 0.02);
              },
              shiny,
            );
          });
          appears(m, [px * 0.86, 1.95, -0.16], () =>
            m.part(c, (t) => board(t, signs[i]!(0.26, px * 0.86, 1.95), -0.17, 0.03), {
              glow: 0.3,
              casts: false,
            }),
          );
        },
      );
      m.part('gunmetal', (t) => drum(t, x, z, 0, 0.12, 0.1, 9, 0), { gloss: 0.6 });
      m.step(x - 0.3, x + 0.3, z - 0.3, z + 0.3, 0.2);
    }
    // The space bar: a bench nobody's allowed to sit on, so everybody does.
    m.toy(
      {
        name: 'space bar',
        kind: 'once',
        secs: 1,
        tread: true,
        sound: 'thump',
        says: ['                    … was that you?', 'Space. Lovely.', 'A pause. For effect.'],
      },
      () =>
        m.move({ k: 'open', way: [0, -0.07, 0], time: 0.08 }, () => {
          m.part(o.cap, (t) => soft(t, -1.4, 1.4, 0.1, 0.22, -4.5, -4.08, 0.05), { gloss: 0.6 });
          m.part('chrome', (t) => pipe(t, [v(-1.4, 0.2, -4.5), v(1.4, 0.2, -4.5)], 0.02, 5), shiny);
        }),
    );
    m.step(-1.35, 1.35, -4.45, -4.12, 0.2);
    for (const s of [-1, 1]) {
      m.solid(s * X - 0.22, s * X + 0.22, -2.4, 0, 1.2);
      m.solid(s * (X - 0.62) - 0.34, s * (X - 0.62) + 0.34, -1.66, -0.98, 0.65);
    }
    m.solid(-X, X, -1.0, 0, 1.4);
    m.place([0.5, 0.2, -4.3], 'play', 'stand', 180);
    m.place([-X * 0.34, 0.2, -2.6], 'play', 'stand', 180);
  },
});

/** Give them long enough. They've had three weeks and they're on the second act. */
export const monkeys = piece({
  id: 'in_c122_monkeys',
  name: 'Monkeys at typewriters',
  shelf: 'work',
  zero: 'middle',
  params: { n: count('Monkeys', 3, 1, 5), skin: skin('walnut') },
  build(o, m) {
    const each = 0.92;
    const w = o.n * each + 0.1;
    m.part(
      'birch',
      (t) => {
        soft(t, -w / 2, w / 2, 0.62, 0.7, -0.34, 0.3, 0.02);
        for (const s of [-1, 1])
          for (const z of [-0.26, 0.22])
            pipe(t, [v(s * (w / 2 - 0.1), 0, z), v(s * (w / 2 - 0.1), 0.63, z)], 0.035, 6);
      },
      { gloss: 0.4 },
    );
    const cs = ['teal', 'tomato', 'sunflower', 'plum', 'pool'];
    const says = [
      ['He’s doing the love scene. There’s a lot of banana in it.', 'Second act. The prince is a pineapple.'],
      ['She’s stuck. She’s put a storm in.', 'Give her a minute. Give her nine hundred years.'],
      ['That one’s just typing.', 'He got a very good review. He ate it.'],
    ];
    for (let i = 0; i < o.n; i++) {
      const x = (i - (o.n - 1) / 2) * each;
      m.at({ at: [x, 0, 0] }, () => {
        m.part(
          cs[i % 5]!,
          (t) => {
            soft(t, -0.23, 0.23, 0.7, 0.84, -0.24, 0.08, 0.04);
            soft(t, -0.25, 0.25, 0.82, 0.93, -0.27, -0.14, 0.03);
          },
          { gloss: 0.6 },
        );
        m.part('snow', (t) => {
          box(t, -0.15, 0.15, 0.9, 1.2, -0.22, -0.21);
          for (let k = 0; k < 8; k++)
            drum(t, -0.15 + (k % 4) * 0.1, -0.06 + Math.floor(k / 4) * 0.08, 0.84, 0.865, 0.032, 6, 0);
        });
        m.toy({ name: `monkey ${i + 1}`, kind: 'once', secs: 2.6, sound: 'type', says: says[i % 3]! }, () => {
          m.move({ k: 'bob', way: [0, 0.05, 0], every: 0.32 }, () => {
            m.part(
              o.skin,
              (t) => {
                ball(t, 0, 0.72, 0.45, 0.2, 1.1, 11, 7);
                ball(t, 0, 1.12, 0.38, 0.185, 0.95, 12, 7);
                for (const s of [-1, 1]) ball(t, s * 0.2, 1.13, 0.4, 0.075, 1, 8, 5);
                pipe(
                  t,
                  [v(0.05, 0.6, 0.62), v(0.2, 0.62, 0.82), v(0.3, 0.86, 0.86), v(0.2, 1.0, 0.86)],
                  [0.035, 0.03, 0.028, 0.02],
                  6,
                );
              },
              { gloss: 0.2 },
            );
            m.part(
              'crema',
              (t) => {
                ball(t, 0, 1.07, 0.25, 0.12, 0.8, 9, 5);
                for (const s of [-1, 1]) {
                  ball(t, s * 0.065, 1.17, 0.24, 0.07, 1.1, 8, 5);
                  ball(t, s * 0.21, 1.13, 0.37, 0.045, 1, 6, 4);
                }
              },
              { gloss: 0.2 },
            );
            m.part(
              'ink',
              (t) => {
                for (const s of [-1, 1]) ball(t, s * 0.06, 1.17, 0.172, 0.023, 1.2, 6, 4);
                if (i === 1) for (const s of [-1, 1]) hoop3(t, s * 0.068, 1.17, 0.165);
              },
              shiny,
            );
          });
          for (const s of [-1, 1] as const)
            m.move({ k: 'bob', way: [0, 0.09, 0], every: 0.2, phase: s * 0.25 }, () =>
              m.part(
                o.skin,
                (t) => {
                  pipe(
                    t,
                    [v(s * 0.17, 0.86, 0.4), v(s * 0.26, 0.86, 0.2), v(s * 0.11, 0.91, 0.02)],
                    [0.05, 0.045, 0.04],
                    6,
                  );
                  ball(t, s * 0.11, 0.91, 0.02, 0.05, 0.8, 6, 4);
                },
                { gloss: 0.2 },
              ),
            );
        });
        m.part(
          'sunflower',
          (t) => {
            if (i % 2 === 0)
              for (let k = 0; k < 3; k++)
                pipe(
                  t,
                  [
                    v(0.32, 0.74, -0.02),
                    v(0.34 + k * 0.03, 0.74, -0.14 + k * 0.05),
                    v(0.28 + k * 0.05, 0.8, -0.24 + k * 0.05),
                  ],
                  [0.014, 0.032, 0.012],
                  6,
                );
          },
          { gloss: 0.5 },
        );
      });
    }
    m.solid(-w / 2, w / 2, -0.34, 0.75, 1);
  },
});
function hoop3(t: number[], x: number, y: number, z: number): void {
  pipe(
    t,
    Array.from({ length: 11 }, (_, i) =>
      v(x + cos((i / 10) * TAU) * 0.055, y + sin((i / 10) * TAU) * 0.055, z),
    ),
    0.009,
    4,
  );
}

/** Every first page so far, and somewhere to throw the next. */
export const drafts = piece({
  id: 'in_c122_drafts',
  name: 'First drafts',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { n: count('Balls of paper', 14, 3, 40) },
  build(o, m) {
    const crumple = (t: number[], x: number, y: number, z: number, r: number) =>
      ball(t, x, y, z, r, 0.92, 5, 4);
    m.part(
      'teal',
      (t) =>
        lathe(t, [p(0, 0), p(0.22, 0), p(0.3, 0.6), p(0.27, 0.6), p(0.2, 0.05), p(0, 0.05)], 16, 0, 0.35),
      { gloss: 0.4 },
    );
    m.part(
      'snow',
      (t) => {
        soft(t, -0.32, 0.32, 1.35, 1.85, 0.72, 0.76, 0.015);
        pipe(t, [v(0, 0, 0.78), v(0, 1.5, 0.78)], 0.035, 6);
        for (let i = 0; i < 5; i++) crumple(t, cos(i * 1.26) * 0.13, 0.58, 0.35 + sin(i * 1.26) * 0.13, 0.12);
      },
      { gloss: 0.1 },
    );
    m.part(
      'tomato',
      (t) => {
        hoop(t, 0, 1.42, 0.48, 0.22, 0.022, 16, 5);
        pipe(
          t,
          [
            v(-0.12, 1.53, 0.71),
            v(0.12, 1.53, 0.71),
            v(0.12, 1.7, 0.71),
            v(-0.12, 1.7, 0.71),
            v(-0.12, 1.53, 0.71),
          ],
          0.014,
          4,
        );
      },
      shiny,
    );
    m.part(
      'ivory',
      (t) => {
        for (let i = 0; i < o.n; i++) {
          const [a, r] = [i * 2.4, 0.45 + (i / o.n) * 0.75];
          crumple(t, cos(a) * r, 0.1, 0.15 + sin(a) * r * 0.62, 0.11 + (i % 3) * 0.02);
        }
      },
      { gloss: 0.05, crease: 15 },
    );
    m.toy(
      {
        name: 'first draft',
        kind: 'once',
        secs: 2.2,
        sound: 'cheer',
        says: [
          'In! That was chapter one to nine.',
          'She’s a wonderful thrower. The books are fine too.',
          'It was a dark and stormy — no. Next.',
        ],
      },
      () =>
        m.move({ k: 'ride', way: [0, 0, 1.45], every: 1.1, phase: 0 }, () =>
          m.move({ k: 'bob', way: [0, 1.0, 0], every: 1.55 }, () =>
            m.part('snow', (t) => crumple(t, 0, 0.72, -0.95, 0.14), { gloss: 0.1, crease: 15 }),
          ),
        ),
    );
    m.solidRound(0, 0.45, 0.42, 1.4);
    m.place([0.2, 0, -1.25], 'work', 'stand', 180);
  },
});

/** What the publishers said, framed. One of them said yes; it was to a different question. */
export const letters = piece({
  id: 'in_c122_letters',
  name: 'Framed rejections',
  shelf: 'walls',
  zero: 'wall',
  params: {
    w: size('Width', 2.4, 1, 5, 0.1),
    h: size('Height', 1.6, 0.6, 3, 0.1),
    yes: count('Which said yes', 4, 0, 20),
  },
  build(o, m) {
    const [cols, rows] = [Math.round(o.w / 0.6), Math.round(o.h / 0.78)];
    const cs = ['coal', 'walnut', 'teal', 'plum', 'navy'];
    m.toy(
      {
        name: 'framed letters',
        kind: 'once',
        secs: 1.8,
        sound: 'swish',
        says: [
          'Dear Sir or Monkey. No.',
          'This one said yes! It was to the lunch order.',
          '“We laughed, we cried, we’re sending it back.”',
          'He keeps them all. He says they’re reviews.',
        ],
      },
      () => {
        for (let i = 0; i < cols * rows; i++) {
          const [c, r] = [i % cols, Math.floor(i / cols)];
          const [x, y] = [
            (c - (cols - 1) / 2) * 0.6 + (r % 2 ? 0.08 : -0.05),
            0.36 + r * 0.78 + ((c * 3) % 2) * 0.06,
          ];
          const yes = i === o.yes;
          m.move(
            {
              k: 'swing',
              axis: [0, 0, 1],
              at: [x, y + 0.34, 0],
              by: i % 2 ? 0.16 : -0.16,
              every: 0.4 + (i % 3) * 0.07,
            },
            () =>
              m.at({ at: [x, y, 0], tip: ((i * 7) % 5) - 2 }, () => {
                m.part(
                  yes ? 'gold' : cs[(i * 3) % 5]!,
                  (t) => soft(t, -0.24, 0.24, -0.32, 0.32, -0.06, 0, 0.015),
                  { gloss: 0.7 },
                );
                m.part('snow', (t) => box(t, -0.19, 0.19, -0.27, 0.27, -0.066, -0.06), flat);
                m.part(
                  'ink',
                  (t) => {
                    for (let q = 0; q < 3; q++)
                      squiggle(t, 0.14, -0.14 + (q === 2 ? 0.12 : 0), 0.19 - q * 0.08, -0.07, 0.03, i + q);
                  },
                  flat,
                );
                m.part(
                  yes ? 'leaf' : 'tomato',
                  (t) => {
                    if (yes) board(t, heart(0.1, 0, -0.13), -0.08, 0.01);
                    else
                      for (const s of [-1, 1])
                        pipe(
                          t,
                          [v(-0.08, -0.13 - s * 0.08, -0.072), v(0.08, -0.13 + s * 0.08, -0.072)],
                          0.02,
                          4,
                        );
                  },
                  flat,
                );
              }),
          );
        }
      },
    );
  },
});

/** Correcting fluid, all over the carpet. It isn't a stain; it's a correction. */
export const fluid = piece({
  id: 'in_c122_fluid',
  name: 'Spilt correcting fluid',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { s: size('How big', 1, 0.6, 1.8, 0.05), steps: count('Footprints', 7, 0, 14) },
  build(o, m) {
    const { s } = o;
    m.part(
      'snow',
      (t) => {
        patch(t, blot(0.62 * s, -0.75 * s, 0, 3, 22, 0.7), 0.012);
        patch(t, blot(0.17 * s, -1.5 * s, 0.35 * s, 1, 12), 0.011);
      },
      { gloss: 1, casts: false },
    );
    // Whoever it was went off to sit down.
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < o.steps; i++) {
          const [x, z] = [0.05 + i * 0.27, 0.62 + (i % 2) * 0.24 + i * 0.02];
          const k = 1 - i * 0.055;
          patch(t, blot(0.1 * k, x, z, 0, 9, 0.55), 0.01);
          patch(t, blot(0.055 * k, x - 0.16, z, 0, 7, 0.8), 0.01);
        }
      },
      { gloss: 0.6, casts: false },
    );
    m.toy(
      {
        name: 'correcting fluid',
        kind: 'once',
        secs: 2.2,
        sound: 'glug',
        says: [
          'It’s not a stain. It’s a correction.',
          'Mind the white bit. There used to be a rug there.',
          'We only spilt it once. We’ve corrected it since. That’s the problem.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.02, 0], by: 0.22, every: 0.7 }, () =>
          m.at({ at: [-0.32 * s, 0.31 * s, 0], tip: 90, scale: s }, () => {
            m.part(
              'navy',
              (t) =>
                lathe(
                  t,
                  [
                    p(0, -0.95),
                    p(0.27, -0.95),
                    p(0.3, -0.9),
                    p(0.3, -0.3),
                    p(0.25, -0.18),
                    p(0.14, -0.1),
                    p(0.13, 0),
                  ],
                  14,
                ),
              { gloss: 0.9 },
            );
            m.part(
              'snow',
              (t) => {
                lathe(t, [p(0.304, -0.82), p(0.304, -0.42)], 14);
                lathe(t, [p(0.1, 0.004), p(0, 0.004)], 12);
              },
              { gloss: 0.4 },
            );
            m.part(
              'tomato',
              (t) => {
                for (const z of [-1, 1]) board(t, heart(0.13, 0, -0.64), z * 0.31 - 0.005, 0.01);
              },
              flat,
            );
          }),
        );
        for (let i = 0; i < 2; i++)
          m.move({ k: 'bob', way: [0, 0.06, 0], every: 0.8 + i * 0.3 }, () =>
            m.part(
              'snow',
              (t) => ball(t, (-0.6 - i * 0.35) * s, 0.0, (i ? 0.14 : -0.12) * s, 0.07 * s, 0.7, 9, 5),
              { gloss: 1 },
            ),
          );
      },
    );
    // Its lid, and the brush in it, where they rolled.
    m.at({ at: [-0.35 * s, 0.14 * s, -0.62 * s], deg: 28, tip: 90, scale: s }, () => {
      m.part('ink', (t) => lathe(t, [p(0, -0.3), p(0.13, -0.3), p(0.14, -0.27), p(0.14, 0), p(0, 0)], 13), {
        gloss: 0.7,
      });
      m.part('chrome', (t) => pipe(t, [v(0, 0, 0), v(0, 0.36, 0)], 0.022, 5), shiny);
      m.part(
        'snow',
        (t) => pipe(t, [v(0, 0.34, 0), v(0, 0.44, 0), v(0, 0.52, 0)], [0.035, 0.045, 0.008], 7),
        { gloss: 0.8 },
      );
    });
    m.solid(-0.35 * s, 0.68 * s, -0.3 * s, 0.3 * s, 0.7);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C122',
  name: 'The typewriter',
  w: 10.8,
  d: 6.9,
  h: 4.3,
  floor: 'carpet',
  paper: 'half',
  paint: {
    floor: 'green',
    floor2: 'green',
    wall: 'butter',
    wall2: 'coal',
    trim: 'snow',
    wood: 'birch',
    one: 'teal',
    two: 'tomato',
    three: 'sunflower',
  },
  says: [
    'Mind the keys. You’ve just written a hat.',
    'It was the best of… who’s standing on the comma?',
    'Page one is nearly finished. It’s been a good year.',
    'We don’t do spelling. We do atmosphere.',
    'The monkeys want a word. Any word.',
    'Ding! Sorry. Reflex.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 3.2, w: 1.6, h: 2.5, glass: true, c: 'coal' },
    { kind: 'window', wall: 'front', along: -1.2, w: 4, h: 1.5, up: 0.9, bars: 'grid' },
    { kind: 'window', wall: 'left', along: 1.8, w: 1.5, h: 1.7, up: 1.2, bars: 'cross' },
    { kind: 'window', wall: 'back', along: 4.5, w: 1.1, h: 1.7, up: 1.3, bars: 'cross' },
  ],
  pieces: [
    { p: 'in_c122_works', wall: ['back', 0], o: { w: 7, h: 4.15 } },
    { p: 'in_c122_letters', wall: ['left', -1.5, 1.5], o: { w: 3, h: 2.3, yes: 6 } },
    { p: 'in_c122_monkeys', at: [4.1, 0, -0.55], deg: 70, o: { n: 3 } },
    { p: 'in_c122_drafts', at: [-4.05, 0, 0.75], deg: -24, o: { n: 14 } },
    {
      p: 'in_desk',
      at: [-3.5, 0, -2.0],
      deg: -34,
      o: { w: 1.5, on: 'typewriter', skin: 'birch', seat: 'tomato' },
    },
    { p: 'in_book_pile', at: [4.7, 0, 2.7] },
    { p: 'in_armchair', at: [2.1, 0, -2.35], deg: 200, o: { skin: 'tomato', pillow: 'sunflower' } },
    { p: 'in_c122_fluid', at: [0.35, 0, -2.75], deg: 0, o: { s: 0.95 } },
    { p: 'in_pendant', at: [3.6, 0, 0.4], o: { kind: 'cone', drop: 1, skin: 'sunflower' } },
    { p: 'in_pendant', at: [0, 0, -0.4], o: { kind: 'cone', drop: 0.6, skin: 'sunflower', power: 1.2 } },
    { p: 'in_pendant', at: [-3.6, 0, 0], o: { kind: 'cone', drop: 1, skin: 'sunflower' } },
  ],
};
export default room;
