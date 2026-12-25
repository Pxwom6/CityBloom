import { count, pick, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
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
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import {
  shiny,
  satin,
  matt,
  flat,
  lit,
  TAU,
  SIDES,
  egg,
  rod,
  plate,
  loop,
  patch,
  chip,
  appears,
  smile,
  disc,
  eyes,
} from './_works-three';

/** The dinosaur lab: an egg in three jumpers, who it takes you for, and who has come to see how it is getting on. */

const hide = { gloss: 0.25 };

/** The egg. It is about to happen. It has been about to happen since breakfast. */
export const egging = piece({
  id: 'in_i222_2_egg',
  name: 'The egg, in its jumpers',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {
    s: size('How big', 1, 0.6, 1.4, 0.05),
    shell: skin('mintice', 'The shell'),
    spots: skin('verdigris', 'Its spots'),
    baby: skin('leaf', 'The baby'),
  },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      // The nest: straw, and a hot water bottle.
      m.part(
        'honey',
        (t) => {
          for (let j = 0; j < 3; j++) hoop(t, 0, 0.14 + j * 0.13, 0, 0.98 - j * 0.03, 0.15, 20, 6);
          for (let i = 0; i < 22; i++) {
            const a = i * 2.4;
            const r = 0.95 + (i % 3) * 0.06;
            const y = 0.12 + (i % 4) * 0.11;
            rod(
              t,
              v(cos(a) * r, y, sin(a) * r),
              v(cos(a + 0.35) * (r + 0.14), y + 0.09, sin(a + 0.35) * (r + 0.14)),
              0.022,
              4,
            );
          }
        },
        matt,
      );
      m.part('waffle', (t) => disc(t, 0, 0.2, 0, 0.95, 18), matt);
      m.part(
        'tomato',
        (t) => {
          soft(t, 0.42, 0.98, 0.42, 0.6, -0.78, -0.4, 0.07);
        },
        satin,
      );
      m.solidRound(0, 0, 1.1, 2);
      const N = 20;
      const crack = 1.44;
      const shape = (y: number): number => {
        const k = (y - 1.05) / (y > 1.05 ? 1.12 : 0.92);
        return 0.86 * Math.sqrt(Math.max(0, 1 - k * k));
      };
      const zig = (i: number): number => crack + (i % 2 ? 0.1 : -0.06);
      m.toy(
        {
          name: 'egg',
          sound: 'creak',
          says: [
            '“Mama?” …It means you.',
            'Crick. Crack. Hello!',
            'You’re its mum now. Congratulations. It eats a tree a day.',
            'Shh. Put the lid back. It’s nap time.',
          ],
        },
        () => {
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.2, 0], by: 0.03, every: 0.7 }, () => {
            m.part(
              o.shell,
              (t) => {
                const ys = [0.2, 0.4, 0.65, 0.95, 1.2];
                const at = (y: number, i: number): V3 =>
                  v(cos((i / N) * TAU) * shape(y), y, sin((i / N) * TAU) * shape(y));
                for (let i = 0; i < N; i++) {
                  const out: V3 = [cos(((i + 0.5) / N) * TAU), 0, sin(((i + 0.5) / N) * TAU)];
                  for (let j = 0; j + 1 < ys.length; j++)
                    facing(
                      t,
                      [at(ys[j]!, i), at(ys[j]!, i + 1), at(ys[j + 1]!, i + 1), at(ys[j + 1]!, i)],
                      [out[0], (ys[j]! + ys[j + 1]!) / 2 - 1.05, out[2]],
                    );
                  facing(t, [at(1.2, i), at(1.2, i + 1), at(zig(i + 1), i + 1), at(zig(i), i)], out);
                  facing(
                    t,
                    [at(1.2, i), at(1.2, i + 1), at(zig(i + 1), i + 1), at(zig(i), i)].map((q) =>
                      v(q[0] * 0.97, q[1], q[2] * 0.97),
                    ),
                    [-out[0], 0, -out[2]],
                  );
                }
              },
              shiny,
            );
            // Three jumpers; somebody's nan heard about it.
            for (const [y0, y1, c, d] of [
              [0.42, 0.7, 'tomato', 'paper'],
              [0.7, 0.98, 'sunflower', 'plum'],
              [0.98, 1.24, 'pool', 'paper'],
            ] as const) {
              m.part(
                c,
                (t) =>
                  lathe(
                    t,
                    [
                      p(shape(y0) + 0.02, y0),
                      p(shape(y0) + 0.07, y0 + 0.03),
                      p(shape((y0 + y1) / 2) + 0.075, (y0 + y1) / 2),
                      p(shape(y1) + 0.07, y1 - 0.03),
                      p(shape(y1) + 0.02, y1),
                    ],
                    24,
                  ),
                matt,
              );
              m.part(
                d,
                (t) => {
                  const y = (y0 + y1) / 2;
                  for (let i = 0; i < 16; i++) {
                    const a = (i / 16) * TAU;
                    const r = shape(y) + 0.08;
                    const at = (e: number, k: number): V3 => v(cos(a + e) * r, y + k, sin(a + e) * r);
                    facing(t, [at(-0.09, -0.045), at(0.09, -0.045), at(0, 0.075)], [cos(a), 0, sin(a)]);
                  }
                },
                flat,
              );
            }
          });
          // Who is in it.
          m.move({ k: 'open', way: [0, 0.74, 0] }, () =>
            m.at({ at: [0, 1.02, -0.04] }, () => {
              m.part(
                o.baby,
                (t) => {
                  egg(t, 0, -0.1, 0.06, 0.4, 0.42, 0.36, 14, 8);
                  egg(t, 0, 0.42, -0.04, 0.33, 0.29, 0.3, 14, 9);
                  egg(t, 0, 0.32, -0.32, 0.25, 0.17, 0.2, 13, 7);
                  for (const s of SIDES)
                    pipe(
                      t,
                      bend([s * 0.3, 0.12, -0.12], [s * 0.42, 0.14, -0.36], [s * 0.3, 0.3, -0.46], 4),
                      [0.075, 0.07, 0.06, 0.06],
                      7,
                    );
                },
                hide,
              );
              m.part('butter', (t) => egg(t, 0, -0.06, -0.13, 0.28, 0.32, 0.24, 11, 7), hide);
              m.part(
                'marigold',
                (t) => {
                  for (let i = 0; i < 4; i++)
                    lathe(t, [p(0.06, 0.62 - i * 0.12), p(0, 0.76 - i * 0.13)], 5, 0, 0.12 + i * 0.09);
                },
                matt,
              );
              eyes(m, 0, 0.53, -0.24, 0.14, 0.1);
              m.part(
                'ink',
                (t) => {
                  for (const s of SIDES) ball(t, s * 0.06, 0.4, -0.5, 0.018, 1, 5, 3);
                },
                flat,
              );
              smile(m, 0, 0.31, -0.51, 0.22, 0.015);
              m.part(
                'flamingo',
                (t) => {
                  for (const s of SIDES) ball(t, s * 0.22, 0.36, -0.37, 0.05, 0.7, 7, 4);
                },
                flat,
              );
            }),
          );
          // The lid, which it keeps on its head.
          m.move({ k: 'open', way: [0.02, 1.1, 0.24] }, () => {
            m.part(
              o.shell,
              (t) => {
                const ys = [1.56, 1.75, 1.95, 2.1];
                const at = (y: number, i: number): V3 =>
                  v(cos((i / N) * TAU) * shape(y), y, sin((i / N) * TAU) * shape(y));
                for (let i = 0; i < N; i++) {
                  const a = ((i + 0.5) / N) * TAU;
                  facing(
                    t,
                    [at(zig(i) + 0.005, i), at(zig(i + 1) + 0.005, i + 1), at(1.56, i + 1), at(1.56, i)],
                    [cos(a), 0.3, sin(a)],
                  );
                  for (let j = 0; j + 1 < ys.length; j++)
                    facing(
                      t,
                      [at(ys[j]!, i), at(ys[j]!, i + 1), at(ys[j + 1]!, i + 1), at(ys[j + 1]!, i)],
                      [cos(a), 0.6, sin(a)],
                    );
                  facing(t, [at(2.1, i), at(2.1, i + 1), v(0, 2.17, 0)], [0, 1, 0]);
                }
              },
              shiny,
            );
            m.part(
              o.spots,
              (t) => {
                for (const [a, y, r] of [
                  [4.4, 1.72, 0.13],
                  [5.3, 1.88, 0.1],
                  [3.6, 1.9, 0.11],
                  [4.75, 2.02, 0.07],
                  [0.6, 1.8, 0.12],
                ] as const) {
                  const R = shape(y) + 0.006;
                  egg(
                    t,
                    cos(a) * R,
                    y,
                    sin(a) * R,
                    r * (0.35 + 0.65 * Math.abs(sin(a))),
                    r,
                    r * (0.35 + 0.65 * Math.abs(cos(a))),
                    9,
                    5,
                  );
                }
              },
              shiny,
            );
          });
        },
      );
      // The lamp that keeps it warm, bent over it like an aunt.
      m.part(
        'chrome',
        (t) => {
          drum(t, 1.3, 0.62, 0, 0.07, 0.26, 16, 0.02);
          pipe(t, [v(1.3, 0.05, 0.62), v(1.32, 1.9, 0.62), v(1.2, 2.55, 0.5), v(0.82, 2.72, 0.25)], 0.04, 7);
        },
        shiny,
      );
      m.toy(
        {
          name: 'warm lamp',
          on: true,
          sound: 'click',
          says: ['Keep it at “toasty”.', 'It’s how I do my lunch as well.'],
        },
        () => {
          m.at({ at: [0.7, 2.62, 0.18], tip: 24 }, () => {
            m.part(
              'tomato',
              (t) => lathe(t, [p(0.32, -0.12), p(0.17, 0.12), p(0.06, 0.18), p(0, 0.18)], 16),
              shiny,
            );
            m.part('flame', (t) => disc(t, 0, -0.1, 0, 0.29, 16), lit);
            m.part(
              'flame',
              (t) => {
                const q: Tris = [];
                disc(q, 0, 0, 0, 0.29, 16);
                for (let i = 0; i < q.length; i += 9)
                  t.push(
                    q[i]!,
                    -0.115,
                    q[i + 2]!,
                    q[i + 6]!,
                    -0.115,
                    q[i + 8]!,
                    q[i + 3]!,
                    -0.115,
                    q[i + 5]!,
                  );
              },
              lit,
            );
          });
          m.lamp([0.25, 2.3, -0.4], 'flame', 1.6, 4.5);
        },
      );
      m.solidRound(1.3, 0.62, 0.26, 2);
    });
    m.place([-1.5 * o.s, 0, -0.6 * o.s], 'work', 'work', 110);
    m.place([0.5 * o.s, 0, -1.65 * o.s], 'watch', 'stand', 180);
  },
});

/** Its real mother. She has put her glasses on for it, and she is being very good. */
export const mum = piece({
  id: 'in_i222_2_mum',
  name: 'Somebody at the window',
  shelf: 'show',
  zero: 'wall',
  params: { s: size('How big', 1, 0.6, 1.4, 0.05), skin: skin('leaf') },
  build(o, m) {
    const c = o.skin;
    m.at({ scale: o.s }, () =>
      m.toy(
        {
          name: 'somebody’s mother',
          kind: 'once',
          secs: 2.8,
          sound: 'roar',
          note: -6,
          says: [
            'She only wants to know if it’s eating.',
            'Roar, she says. Quietly. There’s a baby asleep.',
            'She’s knitted something. It’s for the building.',
            'Visiting is two till four. She’s been here since spring.',
          ],
        },
        () =>
          m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.2, 0.2], by: 0.09, every: 1.4 }, () => {
            m.part(
              c,
              (t) => {
                pipe(
                  t,
                  [v(0.03, 0.05, -0.09), v(0.03, 0.06, -0.14), v(0, 0.12, -0.4), v(0, 0.3, -0.8)],
                  [0.52, 0.48, 0.42, 0.4],
                  14,
                );
                egg(t, 0, 0.42, -1.0, 0.52, 0.46, 0.5, 16, 10);
                egg(t, 0, 0.24, -1.5, 0.42, 0.29, 0.42, 15, 8);
                for (const s of SIDES) {
                  ball(t, s * 0.27, 0.86, -1.02, 0.17, 1, 11, 7);
                  ball(t, s * 0.15, 0.46, -1.82, 0.085, 0.75, 8, 5);
                }
              },
              hide,
            );
            m.part('butter', (t) => egg(t, 0, 0.08, -1.42, 0.37, 0.2, 0.4, 13, 6), hide);
            m.part(
              'marigold',
              (t) => {
                for (let i = 0; i < 4; i++)
                  lathe(t, [p(0.11, 0.8 - i * 0.12), p(0, 1.08 - i * 0.15)], 6, 0, -0.82 + i * 0.26);
              },
              matt,
            );
            eyes(m, 0, 0.9, -1.14, 0.27, 0.125, c);
            m.part(
              'ink',
              (t) => {
                for (const s of SIDES) ball(t, s * 0.15, 0.5, -1.885, 0.035, 0.8, 6, 4);
                for (const s of SIDES) loop(t, s * 0.27, 0.86, -1.34, 0.19, 0.026, 18, 5);
                rod(t, v(-0.09, 0.88, -1.34), v(0.09, 0.88, -1.34), 0.022, 5);
              },
              shiny,
            );
            m.part(
              'jam',
              (t) => pipe(t, bend([-0.32, 0.2, -1.72], [0, 0.0, -2.02], [0.32, 0.2, -1.72], 8), 0.03, 5),
              flat,
            );
            m.part(
              'paper',
              (t) => {
                for (const x of [-0.17, 0, 0.17])
                  lathe(t, [p(0, 0.02), p(0.035, 0.1)], 5, x, -1.86 + Math.abs(x) * 0.4);
              },
              shiny,
            );
            // Pearls.
            m.part(
              'snow',
              (t) => {
                for (let i = 0; i < 11; i++) {
                  const a = Math.PI + (i / 10) * Math.PI;
                  ball(t, cos(a) * 0.45, 0.2 + sin(a) * 0.42, -0.56 + sin(a) * 0.05, 0.06, 1, 8, 5);
                }
              },
              shiny,
            );
          }),
      ),
    );
  },
});

/** There is a bone missing from the big one. This is not hard to explain. */
export const dogbone = piece({
  id: 'in_i222_2_dogbone',
  name: 'Dog, leaving with a bone',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { l: size('The bone', 2.1, 1, 3, 0.1), skin: skin('ginger') },
  build(o, m) {
    const c = o.skin;
    m.toy(
      {
        name: 'dog, with a bone',
        kind: 'once',
        secs: 2.4,
        sound: 'thump',
        says: [
          'Thunk. It doesn’t go through the door. Thunk.',
          'Drop it. DROP it. …Good boy. No. Bad boy.',
          'He dug it up himself. From the display.',
          'It’s sixty-six million years old. It still tastes fine.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0, -0.3], every: 0.8 }, () => {
          m.part(
            c,
            (t) => {
              egg(t, 0, 0.42, 0.28, 0.23, 0.22, 0.42, 13, 8);
              egg(t, 0, 0.72, -0.18, 0.22, 0.21, 0.22, 13, 8);
              egg(t, 0, 0.63, -0.41, 0.12, 0.1, 0.16, 10, 6);
              pipe(t, [v(0, 0.48, 0.0), v(0, 0.64, -0.12)], [0.16, 0.14], 9);
              for (const s of SIDES)
                for (const z of [0.02, 0.56])
                  pipe(t, [v(s * 0.13, 0.36, z), v(s * 0.14, 0.04, z)], [0.09, 0.065], 7);
            },
            hide,
          );
          m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0.5, 0.65], by: 0.6, every: 0.3 }, () =>
            m.part(
              c,
              (t) => pipe(t, [v(0, 0.5, 0.66), v(0, 0.72, 0.86), v(0, 0.86, 0.88)], [0.055, 0.045, 0.02], 6),
              hide,
            ),
          );
          m.part(
            'walnut',
            (t) => {
              for (const s of SIDES) egg(t, s * 0.22, 0.66, -0.13, 0.06, 0.19, 0.11, 9, 6);
            },
            matt,
          );
          m.part('ink', (t) => ball(t, 0, 0.7, -0.55, 0.055, 0.85, 8, 5), shiny);
          eyes(m, 0, 0.82, -0.36, 0.09, 0.05);
          m.part('teal', (t) => hoop(t, 0, 0.56, -0.05, 0.17, 0.035, 14, 5), satin);
          m.part(
            'cream2',
            (t) => {
              const l = o.l / 2;
              pipe(
                t,
                [v(-l, 0.56, -0.46), v(-l * 0.4, 0.57, -0.47), v(l * 0.4, 0.57, -0.47), v(l, 0.56, -0.46)],
                [0.12, 0.085, 0.085, 0.12],
                10,
              );
              for (const s of SIDES)
                for (const y of SIDES) ball(t, s * (l + 0.05), 0.56 + y * 0.11, -0.46, 0.15, 1, 10, 6);
            },
            { gloss: 0.4 },
          );
        }),
    );
    m.solid(-0.35, 0.35, -0.5, 0.75, 0.9);
  },
});

/** Bones in a row, put together by somebody who was nearly sure. */
export const skeleton = piece({
  id: 'in_i222_2_skeleton',
  name: 'The big one, nearly right',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { s: size('How big', 1, 0.6, 1.4, 0.05), base: skin('two', 'The stand') },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part(o.base, (t) => soft(t, -1.75, 1.75, 0, 0.26, -0.55, 0.55, 0.06, true), satin);
      m.part('gold', (t) => soft(t, -0.35, 0.35, 0.08, 0.19, -0.575, -0.54, 0.008), shiny);
      m.solid(-1.75, 1.75, -0.6, 0.6, 2);
      const bone = { gloss: 0.4 };
      m.toy(
        {
          name: 'big bones',
          kind: 'once',
          secs: 6.4,
          sound: 'steam',
          note: 5,
          then: [
            ['parp', 1.1, 9],
            ['crash', 1.35],
            ['type', 1.7],
            ['clunk', 3.9, -3],
            ['clunk', 4.15],
            ['clunk', 4.4, 2],
            ['clunk', 4.65, 4],
            ['clunk', 4.9, 5],
            ['chime', 5.5],
          ],
          says: [
            'Aah… aaah… AAAH— …Bless you.',
            'All there? Well…',
            'We had one bone left over and one missing. It’s not the same bone.',
            'The teapot’s temporary.',
            'We TOLD everybody not to bring flowers.',
          ],
        },
        () => {
          const spine = bend([1.5, 1.95, 0], [0.2, 2.05, 0], [-1.65, 0.75, 0], 13);
          // The sneeze: down it all comes on the stand, and up it goes again a bone at a time.
          const falls = (i: number, way: V3, make: () => void) =>
            m.cue({ after: 1.15 + 0.03 * i, lasts: 2.5 + 0.22 * (i % 6) }, () =>
              m.move({ k: 'open', way, time: 0.18 }, make),
            );
          m.far(() => {
            for (let i = 0; i < 9; i++)
              m.passes(
                [1.1 + 0.2 * (i % 3), 0.2 * sin(i * 2) - 0.1, 0.5 * cos(i * 1.7)],
                () =>
                  m.part('snow', (t) => ball(t, 2.35, 2.1, 0, 0.07 + 0.03 * (i % 3), 1, 6, 4), {
                    casts: false,
                  }),
                { after: 1.1 + i * 0.02, lasts: 0.55 },
              );
          });
          falls(0, [0, -0.42, 0], () =>
            m.part(
              'cream2',
              (t) => {
                spine.forEach((q, i) => {
                  ball(t, q[0], q[1], q[2], 0.105 - Math.abs(i - 4) * 0.006, 0.9, 8, 5);
                  if (i > 0 && i < 11) lathe(t, [p(0.04, q[1] + 0.06), p(0, q[1] + 0.2)], 5, q[0], 0);
                });
                pipe(t, spine, 0.045, 5);
              },
              bone,
            ),
          );
          // Ribs, which chatter.
          for (let i = 0; i < 5; i++) {
            const q = spine[3 + i]!;
            falls(i + 1, [0.12 * (i - 2), 0.98 - q[1], (i % 2 ? 1 : -1) * 0.16], () =>
              m.move(
                { k: 'swing', axis: [0, 0, 1], at: [q[0], q[1], 0], by: 0.09, every: 0.4, phase: i / 5 },
                () =>
                  m.part(
                    'cream2',
                    (t) => {
                      const r = 0.36 - Math.abs(i - 2) * 0.05;
                      for (const s of SIDES)
                        pipe(
                          t,
                          bend(
                            [q[0], q[1] - 0.03, s * 0.06],
                            [q[0] + 0.05, q[1] - 0.18, s * r * 1.9],
                            [q[0] + 0.08, q[1] - 0.72 + Math.abs(i - 2) * 0.06, s * 0.09],
                            6,
                          ),
                          0.032,
                          5,
                        );
                    },
                    bone,
                  ),
              ),
            );
          }
          // Three legs. The fourth is by the door.
          for (const [i, x, y, z] of [
            [3, 0.95, 1.85, -0.26],
            [4, 0.95, 1.85, 0.26],
            [5, -0.55, 1.55, 0.28],
          ] as const)
            falls(i, [0, -0.02, z * 1.6], () =>
              m.move({ k: 'swing', axis: [1, 0, 0], at: [x, 0.35, z], by: 0.05, every: 0.21 }, () =>
                m.part(
                  'cream2',
                  (t) => {
                    pipe(t, [v(x, y - 0.05, z * 0.7), v(x + 0.12, 1.08, z)], [0.09, 0.06], 7);
                    ball(t, x + 0.12, 1.05, z, 0.09, 1, 8, 5);
                    pipe(t, [v(x + 0.12, 1.05, z), v(x, 0.42, z)], [0.055, 0.065], 7);
                    egg(t, x + 0.07, 0.33, z, 0.2, 0.075, 0.12, 9, 5);
                  },
                  bone,
                ),
              ),
            );
          // The fourth, for now.
          m.part(
            'walnut',
            (t) => {
              rod(t, v(-0.55, 1.5, -0.2), v(-0.55, 0.62, -0.28), 0.03, 6);
            },
            satin,
          );
          m.at({ at: [-0.55, 0.26, -0.28] }, () => {
            m.part(
              'tomato',
              (t) => {
                egg(t, 0, 0.17, 0, 0.18, 0.16, 0.18, 12, 7);
                pipe(t, [v(0.14, 0.15, 0), v(0.25, 0.19, 0), v(0.3, 0.28, 0)], [0.05, 0.04, 0.03], 6);
                pipe(t, bend([-0.15, 0.23, 0], [-0.36, 0.18, 0], [-0.15, 0.08, 0], 5), 0.022, 5);
                ball(t, 0, 0.345, 0, 0.032, 1, 6, 4);
              },
              shiny,
            );
          });
          // The head, with a jaw that has opinions.
          falls(5, [0.05, -1.52, -0.05], () =>
            m.cue({ after: 0.15, lasts: 0.98 }, () =>
              m.move({ k: 'open', way: [-0.18, 0.2, 0], time: 0.8 }, () =>
                m.at({ at: [1.55, 1.98, 0], deg: 90 + 180, scale: 1.05 }, () => {
                  m.part(
                    'cream2',
                    (t) => {
                      egg(t, 0, 0.14, -0.05, 0.27, 0.25, 0.3, 13, 8);
                      egg(t, 0, 0.07, -0.42, 0.2, 0.14, 0.3, 12, 7);
                    },
                    bone,
                  );
                  m.part(
                    'ink',
                    (t) => {
                      for (const s of SIDES) {
                        egg(t, s * 0.2, 0.19, -0.2, 0.07, 0.085, 0.07, 9, 5);
                        egg(t, s * 0.07, 0.17, -0.66, 0.03, 0.025, 0.03, 6, 4);
                      }
                    },
                    flat,
                  );
                  m.part(
                    'paper',
                    (t) => {
                      for (let i = 0; i < 5; i++)
                        for (const s of SIDES)
                          lathe(t, [p(0, -0.14), p(0.032, -0.03)], 5, s * 0.14, -0.24 - i * 0.09);
                      for (const s of SIDES) ball(t, s * 0.225, 0.21, -0.25, 0.024, 1, 6, 4);
                    },
                    shiny,
                  );
                  m.move({ k: 'swing', axis: [1, 0, 0], at: [0, -0.08, 0.05], by: 0.16, every: 0.4 }, () =>
                    m.part('cream2', (t) => egg(t, 0, -0.2, -0.32, 0.17, 0.06, 0.35, 11, 5), bone),
                  );
                }),
              ),
            ),
          );
        },
      );
    });
    m.place([-0.9 * o.s, 0, -1.05 * o.s], 'work', 'work', 170);
  },
});

/** Amber, with somebody in it. They light well. */
export const amber = piece({
  id: 'in_i222_2_amber',
  name: 'Amber lamp',
  shelf: 'lights',
  zero: 'middle',
  solid: 'round',
  params: {
    s: size('How big', 1, 0.6, 1.6, 0.05),
    of: pick('In it', ['fly', 'biscuit', 'key'], 'fly'),
    power: size('How bright', 1.8, 0.3, 3, 0.1),
  },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part('walnut', (t) => drum(t, 0, 0, 0, 0.42, 0.32, 14, 0.04, 0.26), satin);
      m.toy(
        {
          name: 'amber',
          dusk: true,
          sound: 'chime',
          note: o.of === 'fly' ? 0 : o.of === 'key' ? 5 : 9,
          says: (
            {
              fly: ['A fly. It was having a normal Tuesday.', 'Ninety million years, and it’s still waving.'],
              biscuit: ['That’s not old. That’s Brian’s.', 'Perfectly kept. We’re saving it.'],
              key: ['So THAT’S where the key was.', 'We’ll have it out by the year three thousand.'],
            } as Record<string, string[]>
          )[o.of]!,
        },
        () => {
          m.part('marigold', (t) => egg(t, 0, 0.8, 0, 0.36, 0.42, 0.34, 9, 6), {
            clear: true,
            gloss: 1,
            glow: 0.7,
            casts: false,
            crease: 0,
          });
          appears(m, [0, 0.8, 0], () =>
            m.part('flame', (t) => egg(t, 0, 0.8, 0.05, 0.3, 0.35, 0.25, 9, 6), {
              ...lit,
              glow: 0.8,
              crease: 0,
            }),
          );
          m.lamp([0, 1.45, -0.35], 'flame', o.power, 4.5);
        },
      );
      if (o.of === 'fly') {
        m.part(
          'ink',
          (t) => {
            egg(t, 0, 0.78, -0.3, 0.05, 0.09, 0.05, 8, 5);
            ball(t, 0, 0.9, -0.31, 0.045, 1, 7, 4);
            for (const s of SIDES)
              for (let i = 0; i < 3; i++)
                rod(t, v(s * 0.03, 0.74 + i * 0.045, -0.32), v(s * 0.13, 0.7 + i * 0.07, -0.33), 0.008, 3);
          },
          flat,
        );
        m.part(
          'ice',
          (t) => {
            for (const s of SIDES) board(t, round(9, 0.075, s * 0.09, 0.83, 0.6), -0.345, 0.01);
          },
          flat,
        );
      } else if (o.of === 'key') {
        m.part(
          'chrome',
          (t) => {
            loop(t, 0, 0.93, -0.34, 0.06, 0.02, 12, 4);
            rod(t, v(0, 0.87, -0.34), v(0, 0.65, -0.34), 0.018, 5);
            for (const y of [0.67, 0.73]) rod(t, v(0, y, -0.34), v(0.07, y, -0.34), 0.016, 4);
          },
          shiny,
        );
      } else {
        m.part('toast', (t) => plate(t, 0, 0.8, -0.31, 0.13, 0.04, 14), matt);
        m.part(
          'choc',
          (t) => {
            for (const [x, y] of [
              [-0.05, 0.84],
              [0.05, 0.86],
              [0, 0.75],
              [0.06, 0.76],
            ] as const)
              plate(t, x, y, -0.345, 0.022, 0.012, 7);
          },
          flat,
        );
      }
    });
  },
});

/** Feet: a trail of them, from the nest to wherever it was going. */
export const prints = piece({
  id: 'in_i222_2_prints',
  name: 'Footprints',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: {
    n: count('How many', 6, 2, 12),
    s: size('How big', 0.5, 0.2, 1.2, 0.05),
    apart: size('How far apart', 0.75, 0.3, 1.6, 0.05),
    skin: skin('verdigris'),
  },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        for (let i = 0; i < o.n; i++) {
          const [x, z] = [(i % 2 ? 1 : -1) * o.s * 0.5, -i * o.apart];
          const s = o.s;
          patch(t, round(10, s * 0.26, x, z + s * 0.16), 0.02);
          for (const k of [-1, 0, 1])
            patch(
              t,
              [
                p(x + k * s * 0.13, z),
                p(x + k * s * 0.32, z - s * 0.32 + Math.abs(k) * s * 0.08),
                p(x + k * s * 0.4, z - s * 0.44 + Math.abs(k) * s * 0.14),
                p(x + k * s * 0.2 - s * 0.07 * (k || 1), z - s * 0.32 + Math.abs(k) * s * 0.06),
              ],
              0.022,
            );
        }
      },
      flat,
    );
  },
});

/** How tall it is on Monday, and Tuesday, and so on. They ran out of wall on Thursday. */
export const growing = piece({
  id: 'in_i222_2_growing',
  name: 'How tall it is now',
  shelf: 'walls',
  zero: 'wall',
  params: { h: size('Height', 3.1, 2, 3.8, 0.1) },
  build(o, m) {
    const h = o.h;
    m.part('slateboard', (t) => soft(t, -1.4, 1.4, 0.3, h, -0.05, 0, 0.02), matt);
    m.part(
      'oak',
      (t) => {
        for (const s of SIDES) soft(t, s * 1.44 - 0.05, s * 1.44 + 0.05, 0.25, h + 0.05, -0.07, 0, 0.015);
        soft(t, -1.49, 1.49, 0.22, 0.32, -0.16, 0, 0.015);
      },
      satin,
    );
    const shape = (s: number, x: number): P2[] =>
      (
        [
          [-0.1, 0],
          [0.05, 0],
          [0.08, 0.2],
          [0.24, 0.12],
          [0.5, 0.06],
          [0.3, 0.3],
          [0.16, 0.52],
          [0.06, 0.72],
          [0.06, 0.88],
          [-0.04, 0.98],
          [-0.2, 0.95],
          [-0.32, 0.86],
          [-0.3, 0.78],
          [-0.1, 0.76],
          [-0.12, 0.58],
          [-0.26, 0.52],
          [-0.12, 0.46],
          [-0.16, 0.22],
        ] as const
      ).map(([a, b]) => p(x + a * s, 0.36 + b * s));
    for (const [k, x, c] of [
      [0.42, 1.08, 'flamingo'],
      [0.95, 0.66, 'sunflower'],
      [1.75, 0.0, 'pool'],
    ] as const)
      m.part(c, (t) => board(t, shape(k, x), -0.062, 0.012), { ...flat, glow: 0.25 });
    m.part(
      'chalk',
      (t) => {
        // Thursday: they only had room for its legs.
        for (const x of [-0.72, -1.12]) {
          board(
            t,
            [
              p(x - 0.17, 0.36),
              p(x + 0.2, 0.36),
              p(x + 0.17, 0.52),
              p(x + 0.12, 0.6),
              p(x + 0.15, h - 0.04),
              p(x - 0.15, h - 0.04),
              p(x - 0.12, 0.6),
            ],
            -0.062,
            0.012,
          );
        }
        for (let i = 0; i < 9; i++)
          chip(t, 1.33 - (i % 2) * 0.03, 0.4 + i * 0.3, -0.053, 0.1 + (i % 2) * 0.06, 0.018);
      },
      { ...flat, glow: 0.2 },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I222-2',
  name: 'Dinosaur lab',
  w: 12.4,
  d: 7.8,
  h: 3.9,
  floor: 'tiles',
  paper: 'half',
  paint: {
    wall: 'butter',
    wall2: 'pistachio',
    trim: 'snow',
    floor: 'crema',
    floor2: 'larch',
    two: 'teal',
    wood: 'walnut',
  },
  says: [
    'We’re not breeding them. We’re babysitting.',
    'Don’t smile at it. It’ll follow you home.',
    'It’s called Keith.',
    'She’s ever so polite. She only ate the bike shed.',
    'What does it eat? Well. We’re down to one gardener. No, he’s on holiday.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -0.4, w: 1.6, h: 2.4, c: 'leaf' },
    { kind: 'gap', wall: 'back', along: -3.55, w: 2.4, h: 2.3, up: 0.9, top: 'arch' },
    { kind: 'window', wall: 'back', along: 3.9, w: 1.5, h: 1.6, up: 1.6, bars: 'cross' },
    { kind: 'window', wall: 'left', along: 1.9, w: 1.4, h: 1.7, up: 1.4, bars: 'cross' },
    { kind: 'window', wall: 'front', along: 3.4, w: 2.2, h: 1.6, up: 1 },
    { kind: 'window', wall: 'front', along: -4, w: 2.2, h: 1.6, up: 1 },
  ],
  pieces: [
    { p: 'in_i222_2_mum', wall: ['back', -3.55, 1.6], o: { s: 1 } },
    { p: 'in_i222_2_egg', at: [2.7, 0, 0.1], o: { s: 1 } },
    { p: 'in_i222_2_skeleton', at: [-2.4, 0, 2.2], deg: 4, o: { s: 1.08 } },
    { p: 'in_i222_2_dogbone', at: [-1.5, 0, -1.7], deg: -24, o: { l: 2.1 } },
    { p: 'in_i222_2_growing', wall: ['left', -1.4], o: { h: 3.1 } },
    { p: 'in_i222_2_prints', at: [4.7, 0, 0.3], deg: 6, o: { n: 5, s: 0.55, apart: 0.72 } },
    { p: 'in_i222_2_amber', at: [0.5, 0, 2.9], o: { of: 'fly', s: 1.15 } },
    { p: 'in_i222_2_amber', at: [-5.4, 0, -0.2], deg: -50, o: { of: 'biscuit', s: 1.05 } },
    { p: 'in_i222_2_amber', at: [-5.4, 0, -1.7], deg: -50, o: { of: 'key', s: 1.05 } },
    { p: 'in_plant', at: [5.5, 0, 3.2] },
    { p: 'in_w3_lamp', at: [0.4, 0, 0.3], o: { drop: 0.3, skin: 'leaf', power: 1.8, reach: 5.5 } },
    { p: 'in_w3_lamp', at: [-4.2, 0, 0.6], o: { drop: 0.3, skin: 'leaf', power: 1.6, reach: 5 } },
    { p: 'in_doormat', at: [-0.4, 0, -3.55], o: { w: 1.4 } },
  ],
};
export default room;
