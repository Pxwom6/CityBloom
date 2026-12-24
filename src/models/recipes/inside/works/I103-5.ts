import { piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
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
import { beltOf, flat, mouse, patch, shiny, TAU } from './_works-one';

/** The sawmill: a whole tree goes in, and what comes out is one toothpick. The foreman is a beaver. He could do better. */

const RINGS = ['toast', 'biscuit', 'toast', 'biscuit'] as const;
/** A log along x, its ends ringed, from x0 to x1. */
function logOn(
  m: RoomMaker,
  x0: number,
  x1: number,
  y: number,
  z: number,
  r: number,
  c = 'chestnut',
  ends = true,
): void {
  m.part(c, (t) => pipe(t, [v(x0, y, z), v((x0 + x1) / 2, y + 0.01, z), v(x1, y, z)], [r, r * 1.03, r], 14), {
    gloss: 0.05,
  });
  if (ends)
    for (const s of [0, 1])
      m.at({ at: [s ? x1 : x0, y, z], deg: s ? -90 : 90 }, () =>
        RINGS.forEach((q, i) =>
          m.part(q, (t) => board(t, round(16, r * (1 - i * 0.25)), -0.012 - i * 0.006, 0.02), flat),
        ),
      );
}

/** The saw, taller than anybody, half in the floor, and the log that is on its way to it. */
export const saw = piece({
  id: 'in_i103_5_saw',
  name: 'The big saw',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How big', 1.75, 1, 2.2, 0.05), w: size('The bed', 6.4, 4, 9, 0.1), skin: skin('leaf') },
  build(o, m) {
    const { r, w } = o;
    const a = w / 2;
    m.part(
      o.skin,
      (t) => {
        for (const s of [-1, 1]) {
          soft(t, -a, a, 0.4, 0.56, s * 0.62 - 0.09, s * 0.62 + 0.09, 0.02);
          for (let i = 0; i < 4; i++) {
            const x = -a + 0.3 + (i * (w - 0.6)) / 3;
            soft(t, x - 0.1, x + 0.1, 0, 0.42, s * 0.62 - 0.08, s * 0.62 + 0.08, 0.02);
          }
        }
      },
      { gloss: 0.6 },
    );
    m.part(
      'gunmetal',
      (t) => {
        for (let i = 0; i < 9; i++) {
          const x = -a + 0.35 + (i * (w - 0.7)) / 8;
          pipe(t, [v(x, 0.5, -0.56), v(x, 0.5, 0.56)], 0.07, 8);
        }
      },
      { gloss: 0.8 },
    );
    m.toy(
      {
        name: 'saw',
        on: true,
        sound: 'whirr',
        says: [
          'Bzzzzzzzzzzzz. (That’s the short version.)',
          'Measure twice. Cut once. Sweep forever.',
          'Please keep your sandwiches inside the ride.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 0, 1], at: [0, 0.95, 0.02], rate: 0.5 }, () =>
          m.at({ at: [0, 0.95, 0] }, () => {
            const N = 22;
            const teeth: P2[] = [];
            for (let i = 0; i < N; i++) {
              const g = (i / N) * TAU;
              const e = ((i + 0.75) / N) * TAU;
              teeth.push(p(cos(g) * r * 0.88, sin(g) * r * 0.88), p(cos(e) * r, sin(e) * r));
            }
            // (A star is not a shape `board` can fill: a disc, and a tooth at a time.)
            m.part(
              'steel',
              (t) => {
                board(t, round(44, r * 0.89), -0.03, 0.06);
                for (let i = 0; i < N; i++) {
                  const [q, k] = [teeth[i * 2]!, teeth[i * 2 + 1]!];
                  const g = ((i + 0.95) / N) * TAU;
                  board(t, [q, k, p(cos(g) * r * 0.87, sin(g) * r * 0.87)], -0.03, 0.06);
                }
              },
              shiny,
            );
            m.part(
              'tomato',
              (t) => {
                board(t, round(24, r * 0.36), -0.055, 0.11, 0.01);
              },
              shiny,
            );
            m.part(
              'snow',
              (t) => {
                for (let i = 0; i < 5; i++)
                  board(
                    t,
                    round(12, r * 0.075, cos((i / 5) * TAU) * r * 0.62, sin((i / 5) * TAU) * r * 0.62),
                    -0.04,
                    0.08,
                  );
                board(t, round(12, r * 0.12), -0.075, 0.15, 0.01);
              },
              shiny,
            );
          }),
        );
        // Sawdust, always.
        for (let i = 0; i < 8; i++)
          m.move(
            {
              k: 'ride',
              way: [-0.6 - (i % 3) * 0.45, 0.5 + (i % 4) * 0.22 - 1.1, ((i % 5) - 2) * 0.25],
              every: 1.1 + (i % 3) * 0.25,
              phase: (i * 0.37) % 1,
            },
            () =>
              m.part('honey', (t) => ball(t, -0.2, 1.25, 0, 0.045 + (i % 3) * 0.012, 1, 5, 3), {
                casts: false,
              }),
          );
        // The tree goes by, forwards, and forwards, and forwards.
        m.move({ k: 'bob', way: [-0.5, 0, 0], every: 5 }, () => {
          logOn(m, 0.62, a + 0.65, 0.96, 0, 0.4);
          m.part(
            'chestnut-',
            (t) => {
              for (let i = 0; i < 3; i++)
                pipe(
                  t,
                  [
                    v(1.3 + i * 0.75, 1.2, -0.2 - (i % 2) * 0.12),
                    v(1.36 + i * 0.75, 1.42, -0.34 - (i % 2) * 0.1),
                  ],
                  [0.08, 0.06],
                  7,
                );
            },
            { gloss: 0.05 },
          );
          m.at({ at: [a - 0.35, 1.36, 0.02], deg: 72, scale: 1.25 }, () => mouse(m, 'tabby', 'cap'));
        });
      },
    );
    // What comes out on the other side: planks.
    m.part(
      'biscuit',
      (t) => {
        for (let i = 0; i < 4; i++)
          soft(
            t,
            -a - 0.3 + i * 0.12,
            -0.75 + ((i * 3) % 4) * 0.08,
            0.58 + i * 0.085,
            0.65 + i * 0.085,
            -0.42,
            0.42,
            0.01,
          );
      },
      { gloss: 0.2 },
    );
    m.part(
      'sand',
      (t) => {
        for (const [x, z, s] of [
          [-0.5, -1.0, 0.55],
          [0.15, -1.15, 0.4],
          [-1.1, -1.1, 0.35],
          [-0.2, -0.85, 0.35],
        ] as const)
          dome(t, x, 0, z, s, s * 0.42, 12, 4);
      },
      { gloss: 0.02 },
    );
    m.solid(-a - 0.3, a + 0.65, -0.72, 0.72, 2.2);
    m.place([-1.9, 0, -1.2], 'work', 'work', 180);
    m.place([1.9, 0, -1.2], 'work', 'work', 180);
  },
});

/** Everything that has come out of a tree today, in order of size. It gets silly. */
export const toothpick = piece({
  id: 'in_i103_5_toothpick',
  name: 'The toothpick',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('plum') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        lathe(
          t,
          [
            p(0, 0),
            p(0.5, 0),
            p(0.5, 0.12),
            p(0.36, 0.2),
            p(0.34, 0.92),
            p(0.46, 1.0),
            p(0.46, 1.08),
            p(0, 1.08),
          ],
          20,
        );
      },
      { gloss: 0.6 },
    );
    m.part(
      'gold',
      (t) => {
        hoop(t, 0, 1.04, 0, 0.465, 0.03, 20, 5);
        hoop(t, 0, 0.14, 0, 0.48, 0.03, 20, 5);
      },
      shiny,
    );
    m.toy(
      {
        name: 'the toothpick',
        kind: 'once',
        secs: 3,
        sound: 'chime',
        says: [
          'One oak tree. Four hundred years. One toothpick.',
          'Hand finished. Both ends.',
          'Nobody’s allowed to use it. Somebody has.',
        ],
      },
      () => {
        m.part('tomato', (t) => ball(t, 0, 1.12, 0, 0.27, 0.35, 14, 6), { gloss: 0.1 });
        m.move(
          { k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.25 },
          () =>
            m.part(
              'butter',
              (t) =>
                pipe(
                  t,
                  [v(-0.16, 1.24, 0), v(-0.1, 1.27, 0), v(0.1, 1.38, 0), v(0.16, 1.41, 0)],
                  [0.004, 0.02, 0.02, 0.004],
                  7,
                ),
              { glow: 0.25 },
            ),
          false,
        );
        m.lamp([0, 1.75, -0.25], 'bulb', 1.1, 2.4);
      },
    );
    m.part('ice', (t) => lathe(t, [p(0.4, 1.08), p(0.4, 1.6), p(0.3, 1.84), p(0.12, 1.96), p(0, 1.98)], 20), {
      gloss: 1,
      clear: true,
      casts: false,
    });
    m.part('gold', (t) => ball(t, 0, 2.02, 0, 0.06, 1, 8, 5), shiny);
    // The rope, for the crowds.
    for (const s of [-1, 1]) {
      m.part(
        'gold',
        (t) => {
          pipe(t, [v(s * 0.72, 0, -0.75), v(s * 0.72, 0.72, -0.75)], 0.028, 6);
          drum(t, s * 0.72, -0.75, 0, 0.05, 0.14, 12, 0.01);
          ball(t, s * 0.72, 0.76, -0.75, 0.05, 1, 7, 4);
        },
        shiny,
      );
    }
    m.part(
      'red',
      (t) => pipe(t, bend([-0.72, 0.66, -0.75], [0, 0.3, -0.75], [0.72, 0.66, -0.75], 8), 0.03, 6),
      { gloss: 0.1 },
    );
    m.solid(-0.76, 0.76, -0.8, 0.5, 1.8);
    m.place([0.1, 0, -1.4], 'watch', 'stand', 180);
  },
});

/** The foreman, clipboard and all. It isn't that he's cross. That's just his teeth. */
export const beaver = piece({
  id: 'in_i103_5_beaver',
  name: 'Beaver, foreman',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1.25, 0.7, 2, 0.05), skin: skin('chestnut') },
  build(o, m) {
    const c = o.skin;
    logOnEnd(m, 0.52, 0.34);
    m.at({ at: [0, 0.34, 0], scale: o.s }, () =>
      m.toy(
        {
          name: 'foreman',
          kind: 'once',
          secs: 2.4,
          sound: 'clunk',
          says: [
            '“Hm.” He writes it down.',
            '“My lads would’ve done it by lunch. With their FACES.”',
            'Four out of ten. He gave the dam a nine.',
            'He’s not cross. That’s just his teeth.',
          ],
        },
        () => {
          m.move({ k: 'bob', way: [0, 0.03, 0], every: 1.2 }, () => {
            m.part(
              c,
              (t) => {
                lathe(
                  t,
                  [p(0, 0.05), p(0.24, 0.07), p(0.32, 0.26), p(0.29, 0.52), p(0.2, 0.72), p(0, 0.76)],
                  14,
                );
                ball(t, 0, 0.9, -0.03, 0.235, 0.9, 13, 8);
                for (const s of [-1, 1]) {
                  ball(t, s * 0.19, 1.07, 0.02, 0.066, 1, 8, 5);
                  ball(t, s * 0.15, 0.05, -0.12, 0.1, 0.55, 8, 4);
                }
              },
              { gloss: 0.15 },
            );
            m.part(
              'biscuit',
              (t) => {
                ball(t, 0, 0.36, -0.15, 0.2, 1.25, 11, 7);
                for (const s of [-1, 1]) ball(t, s * 0.075, 0.83, -0.215, 0.085, 0.8, 9, 6);
              },
              { gloss: 0.15 },
            );
            m.part(
              'snow',
              (t) => {
                for (const s of [-1, 1])
                  soft(t, s * 0.042 - 0.038, s * 0.042 + 0.038, 0.66, 0.79, -0.3, -0.26, 0.012);
              },
              shiny,
            );
            m.part(
              'ink',
              (t) => {
                ball(t, 0, 0.92, -0.265, 0.045, 0.75, 8, 5);
                for (const s of [-1, 1]) ball(t, s * 0.1, 0.98, -0.215, 0.028, 1, 7, 4);
              },
              shiny,
            );
            // Lids: half shut. He has seen better.
            m.part(`${c}-`, (t) => {
              for (const s of [-1, 1])
                pipe(t, [v(s * 0.05, 1.005, -0.232), v(s * 0.155, 1.0, -0.2)], 0.026, 5);
            });
            m.part(
              'sunflower',
              (t) => {
                dome(t, 0, 1.03, 0, 0.225, 0.17, 14, 4);
                drum(t, 0, -0.03, 1.02, 1.05, 0.29, 16, 0.01);
              },
              shiny,
            );
            m.part(
              'tangerine',
              (t) => {
                for (const s of [-1, 1])
                  facing(
                    t,
                    [
                      v(s * 0.1, 0.72, -0.17),
                      v(s * 0.24, 0.68, -0.12),
                      v(s * 0.325, 0.24, -0.14),
                      v(s * 0.17, 0.2, -0.305),
                    ],
                    [s, 0, -1.4],
                  );
              },
              { gloss: 0.3 },
            );
            m.part(
              c,
              (t) => {
                pipe(t, [v(-0.26, 0.56, -0.04), v(-0.32, 0.4, -0.2), v(-0.12, 0.44, -0.38)], 0.062, 7);
                pipe(t, [v(0.26, 0.56, -0.04), v(0.33, 0.42, -0.2), v(0.16, 0.5, -0.36)], 0.062, 7);
              },
              { gloss: 0.15 },
            );
            m.at({ at: [-0.02, 0.36, -0.42], lean: 14 }, () => {
              m.part('oak', (t) => soft(t, -0.15, 0.15, 0, 0.4, -0.012, 0.012, 0.006));
              m.part(
                'paper',
                (t) => {
                  soft(t, -0.12, 0.12, 0.02, 0.35, 0.012, 0.02, 0.003);
                },
                flat,
              );
            });
          });
          // He taps with his tail.
          m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.1, 0.24], by: 0.5, every: 0.3 }, () =>
            m.part(
              'walnut',
              (t) => {
                soft(t, -0.15, 0.15, 0.08, 0.13, 0.24, 0.78, 0.025);
              },
              { gloss: 0.3 },
            ),
          );
        },
      ),
    );
  },
});
/** A round of a trunk, its rings up. */
function logOnEnd(m: RoomMaker, r: number, h: number): void {
  m.part('chestnut', (t) => lathe(t, [p(r * 0.98, 0), p(r, h * 0.5), p(r * 0.97, h), p(0, h)], 14), {
    gloss: 0.05,
  });
  RINGS.forEach((q, i) =>
    m.part(q, (t) => patch(t, round(16, r * (0.93 - i * 0.23)), h + 0.012 + i * 0.012), flat),
  );
}

/** The tree they grew the works round. It has a red ribbon on, and somebody lives in it. */
export const tree = piece({
  id: 'in_i103_5_tree',
  name: 'Not this one',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { h: size('How tall', 3.9, 2, 5, 0.1), r: size('Its crown', 1.25, 0.6, 2, 0.05) },
  build(o, m) {
    const { h, r } = o;
    m.part(
      'walnut',
      (t) => {
        pipe(t, [v(0, 0, 0), v(0.03, 0.7, 0), v(-0.02, h - r * 1.3, 0.02)], [0.42, 0.3, 0.22], 12);
        for (let i = 0; i < 5; i++) {
          const g = i * 1.26;
          pipe(
            t,
            [v(cos(g) * 0.22, 0.24, sin(g) * 0.22), v(cos(g) * 0.68, 0.0, sin(g) * 0.68)],
            [0.15, 0.05],
            6,
          );
        }
        pipe(t, [v(0, h - r * 1.7, 0), v(-0.5, h - r * 1.05, -0.2)], [0.12, 0.07], 7);
      },
      { gloss: 0.05 },
    );
    m.toy(
      {
        name: 'not this one',
        kind: 'once',
        secs: 2.6,
        sound: 'chime',
        says: [
          'Not this one.',
          'It was here first. We built the roof around it.',
          'Knock knock. “We’re OUT.”',
          'It’s got a ribbon on. That means no.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, h - r * 1.5, 0], by: 0.05, every: 1.4 }, () => {
          for (const [i, [x, y, z, k]] of (
            [
              [0, 0, 0, 1],
              [0.62, -0.25, -0.1, 0.62],
              [-0.66, -0.2, 0.05, 0.66],
              [0.1, -0.3, -0.6, 0.6],
              [0.05, 0.4, 0.05, 0.7],
            ] as const
          ).entries())
            m.part(
              i % 2 ? 'leaf' : 'meadow',
              (t) => ball(t, x * r, h - r + y * r * 0.8, z * r, k * r * 0.86, 0.9, 13, 8),
              { gloss: 0.1 },
            );
          m.part(
            'tomato',
            (t) => {
              for (let i = 0; i < 8; i++) {
                const g = i * 2.4;
                ball(
                  t,
                  cos(g) * r * 0.9,
                  h - r * 1.1 + ((i * 3) % 7) * 0.09 * r,
                  -Math.abs(sin(g)) * r * 0.75 - 0.1,
                  0.08,
                  1,
                  8,
                  5,
                );
              }
            },
            shiny,
          );
        });
        // A squirrel's front door, and its window, and its washing.
        m.at({ at: [0, 1.0, 0] }, () => {
          m.part('butter', (t) => board(t, round(12, 0.13), -0.345, 0.14), { glow: 0.7, ...flat });
          m.part('pool', (t) => hoopUp(t, 0.145, -0.33));
          m.move({ k: 'open', axis: [0, 1, 0], at: [0.13, 0, -0.35], by: 1.9 }, () => {
            m.part('tomato', (t) => board(t, round(14, 0.125), -0.375, 0.035, 0.008), shiny);
            m.part('gold', (t) => ball(t, -0.08, 0, -0.385, 0.018, 1, 6, 4), shiny);
          });
          appearsNose(m);
        });
      },
    );
    m.part(
      'tomato',
      (t) => {
        hoop(t, 0, 0.62, 0, 0.32, 0.055, 14, 6);
        for (const s of [-1, 1]) ball(t, s * 0.12, 0.64, -0.36, 0.1, 0.65, 8, 5);
        for (const s of [-1, 1])
          pipe(t, [v(s * 0.03, 0.62, -0.38), v(s * 0.12, 0.38, -0.4)], [0.04, 0.05], 5);
      },
      { gloss: 0.5 },
    );
    m.place([-0.4, 0, -1.25], 'watch', 'stand', 180);
  },
});
const hoopUp = (t: number[], r: number, z: number): void =>
  pipe(
    t,
    Array.from({ length: 15 }, (_, i) => v(cos((i / 14) * TAU) * r, sin((i / 14) * TAU) * r, z)),
    0.03,
    6,
  );
function appearsNose(m: RoomMaker): void {
  m.move({ k: 'bob', way: [0, 0, -0.16], every: 1.3 }, () => {
    m.part(
      'tangerine',
      (t) => {
        ball(t, 0, 0.0, -0.24, 0.085, 0.95, 9, 6);
        for (const s of [-1, 1]) lathe(t, [p(0.025, 0.06), p(0, 0.13)], 5, s * 0.045, -0.24);
      },
      { gloss: 0.1 },
    );
    m.part(
      'ink',
      (t) => {
        for (const s of [-1, 1]) ball(t, s * 0.035, 0.025, -0.315, 0.013, 1.2, 5, 3);
        ball(t, 0, -0.01, -0.33, 0.014, 0.8, 5, 3);
      },
      shiny,
    );
  });
}

/** A chair by way of a tree. Chairs go by, small, for looking at. */
export const line = piece({
  id: 'in_i103_5_belt',
  name: 'What it makes',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Length', 4.6, 2, 8, 0.1), skin: skin('two') },
  build(o, m) {
    beltOf(
      m,
      {
        w: o.w,
        n: 6,
        slow: 16,
        skin: o.skin,
        sound: 'clunk',
        says: ['Chair. Chair. Spoon. Chair. Rolling pin. Duck?', 'It’s all tree, if you think about it.'],
      },
      (i) => {
        const c = ['biscuit', 'toast', 'larch'][i % 3]!;
        if (i === 2)
          m.part(
            c,
            (t) => {
              pipe(t, [v(-0.26, 0.08, 0), v(0.1, 0.08, 0)], 0.035, 6);
              ball(t, 0.2, 0.08, 0, 0.12, 0.6, 9, 5);
            },
            { gloss: 0.3 },
          );
        else if (i === 4)
          m.part(
            c,
            (t) => {
              ball(t, 0, 0.14, 0, 0.16, 0.8, 10, 6);
              ball(t, 0.13, 0.35, 0, 0.1, 1, 9, 6);
              pipe(t, [v(0.2, 0.34, 0), v(0.31, 0.33, 0)], [0.045, 0.02], 6);
              pipe(t, [v(-0.12, 0.17, 0), v(-0.25, 0.27, 0)], [0.07, 0.015], 6);
            },
            { gloss: 0.3 },
          );
        else
          m.part(
            c,
            (t) => {
              soft(t, -0.17, 0.17, 0.24, 0.3, -0.16, 0.16, 0.015);
              for (const x of [-0.14, 0.14])
                for (const z of [-0.13, 0.13]) pipe(t, [v(x, 0, z), v(x, z > 0 ? 0.66 : 0.25, z)], 0.024, 5);
              for (const y of [0.45, 0.58]) soft(t, -0.15, 0.15, y, y + 0.07, 0.12, 0.145, 0.008);
            },
            { gloss: 0.3 },
          );
      },
    );
    m.place([0.4, 0, 0.8], 'work', 'work', 0);
  },
});

/** Lunch, on a stump. The sandwich is club; so is the plate. */
export const lumps = piece({
  id: 'in_i103_5_logs',
  name: 'Log pile',
  shelf: 'storage',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Width', 2.2, 1, 4, 0.1) },
  build(o, m) {
    const r = 0.3;
    const rows = [3, 2, 1];
    rows.forEach((n, k) => {
      for (let i = 0; i < n; i++)
        m.at({ deg: 90, at: [(i - (n - 1) / 2) * r * 2.02, r + k * r * 1.74, 0] }, () =>
          logOn(
            m,
            -o.w / 2 + ((i + k) % 2) * 0.12,
            o.w / 2 - ((i * 2 + k) % 3) * 0.08,
            0,
            0,
            r,
            k % 2 ? 'walnut' : 'chestnut',
          ),
        );
    });
    m.part(
      'tomato',
      (t) => {
        for (const s of [-1, 1])
          pipe(t, [v(s * r * 3.25, 0.02, -o.w * 0.32), v(s * r * 3.2, 0.5, -o.w * 0.32)], 0.05, 6);
      },
      { gloss: 0.5 },
    );
    m.solid(-r * 3.2, r * 3.2, -o.w / 2, o.w / 2, 1.6);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I103-5',
  name: 'Sawmill',
  w: 13,
  d: 7.8,
  h: 4.2,
  floor: 'boards',
  paper: 'planks',
  paint: { floor: 'larch', floor2: 'biscuit', wall: 'lagoon' },
  says: [
    'Mind the — never mind.',
    'He’s given us a four.',
    'What? WHAT? Oh. It’s off. Sorry. WHAT?',
    'It’s in my hair. It’s in my lunch. It’s in my OTHER hair.',
    'Not that one! …Not that one.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -2.6, w: 2.4, h: 2.9, c: 'tomato' },
    { kind: 'window', wall: 'back', along: -1.1, w: 2, h: 1.7, up: 1.6, bars: 'cross' },
    { kind: 'window', wall: 'back', along: 1.7, w: 2, h: 1.7, up: 1.6, bars: 'cross' },
    { kind: 'window', wall: 'left', along: -1.6, w: 1.7, h: 1.6, up: 1.4, bars: 'cross' },
    { kind: 'window', wall: 'front', along: 3.2, w: 1.8, h: 1.6, up: 1 },
  ],
  pieces: [
    { p: 'in_i103_5_saw', at: [0.4, 0, 1.45], deg: -3, o: { r: 1.75, w: 6.2 } },
    { p: 'in_i103_5_tree', at: [5.1, 0, 2.2], o: { h: 4.0 } },
    { p: 'in_i103_5_logs', at: [5.25, 0, -1.3], deg: 90 },
    { p: 'in_i103_5_toothpick', at: [-4.85, 0, 2.3], deg: 10 },
    { p: 'in_i103_5_beaver', at: [2.5, 0, -1.7], deg: 12, o: { s: 1.35 } },
    { p: 'in_i103_5_belt', at: [-3.9, 0, -1.0], deg: 4, o: { w: 4.4 } },
    { p: 'in_w1_lunch', at: [0.6, 0, -2.5], deg: -14, o: { skin: 'pool', s: 1.6 } },
    { p: 'in_w1_lamp', at: [3.6, 0, -1.1], o: { drop: 0.8, skin: 'two' } },
    { p: 'in_w1_lamp', at: [-1.6, 0, -0.6], o: { drop: 0.6, skin: 'two' } },
    { p: 'in_w1_lamp', at: [-4.6, 0, -1.4], o: { drop: 0.8, skin: 'two' } },
    { p: 'in_doormat', at: [-2.6, 0, -3.5], o: { w: 1.9 } },
  ],
};
export default room;
