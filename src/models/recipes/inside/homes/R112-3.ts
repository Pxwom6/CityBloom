import type { RoomRecipe } from '../../../../inside/recipe';
import type { RoomMaker } from '../../../../inside/maker';
import { piece, size, skin } from '../../../../inside/furniture';
import {
  ball,
  bend,
  board,
  box,
  cos,
  facing,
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
import {
  shiny,
  satin,
  matt,
  flat,
  lit,
  show,
  rod,
  lamp,
  eyes,
  mouse,
  bush,
  vine,
  sheet,
  someone,
} from './_terraces';

/** A pair of shutters `w` wide and `h` high, their feet at y = 0, hinged at the sides; they open in `time`. */
function leaves(m: RoomMaker, w: number, h: number, z: number, c: string, time: number, by = 2.15): void {
  for (const s of [-1, 1])
    m.move({ k: 'open', axis: [0, 1, 0], at: [(s * w) / 2, 0, z], by: -s * by, time }, () => {
      const [a, b] = [s > 0 ? 0.006 : -w / 2, s > 0 ? w / 2 : -0.006];
      const e = w * 0.05;
      m.part(
        c,
        (t) => {
          for (const [x0, x1] of [
            [a, a + e],
            [b - e, b],
          ] as const)
            soft(t, x0, x1, 0, h, z - 0.05, z, 0.006);
          for (const y of [0, h * 0.48, h - e * 1.4]) box(t, a, b, y, y + e * 1.4, z - 0.048, z);
        },
        satin,
      );
      m.part(`${c}-`, (t) => box(t, a + e, b - e, 0, h, z - 0.022, z - 0.012), { gloss: 0.1 });
      m.part(
        `${c}+`,
        (t) => {
          const n = Math.max(3, Math.round(h / 0.11));
          for (let i = 0; i < n; i++) {
            const y = ((i + 0.5) * h) / n;
            facing(
              t,
              [
                v(a + e, y - 0.035, z - 0.046),
                v(b - e, y - 0.035, z - 0.046),
                v(b - e, y + 0.03, z - 0.02),
                v(a + e, y + 0.03, z - 0.02),
              ],
              [0, 0.3, -1],
            );
          }
        },
        { crease: 0, gloss: 0.2, casts: false },
      );
      m.part(
        'brass',
        (t) =>
          ball(t, s > 0 ? a + e * 0.5 : b - e * 0.5, h * 0.52, z - 0.06, Math.min(0.026, w * 0.03), 1, 6, 4),
        shiny,
      );
    });
}
/** A stone frame round it, and what is behind before anybody has opened anything. */
function frame(m: RoomMaker, w: number, h: number, behind: string): void {
  m.part(behind, (t) => box(t, -w / 2, w / 2, 0, h, 0.13, 0.14, ['z+']), { ...flat, glow: 0.12 });
  m.part(
    'cream2',
    (t) => {
      for (const s of [-1, 1])
        soft(t, s * (w / 2 + 0.07) - 0.07, s * (w / 2 + 0.07) + 0.07, -0.02, h + 0.02, -0.05, 0.02, 0.012);
      soft(t, -w / 2 - 0.2, w / 2 + 0.2, h, h + 0.14, -0.1, 0.02, 0.02);
      soft(t, -w / 2 - 0.2, w / 2 + 0.2, -0.12, 0, -0.16, 0.02, 0.02);
    },
    satin,
  );
}

/** Open them: the sun. It has been waiting. */
export const sun = piece({
  id: 'in_r112_3_sun',
  name: 'Shutters, and the sun',
  shelf: 'show',
  zero: 'wall',
  params: { w: size('Width', 1.3, 0.8, 2.4, 0.05), h: size('Height', 1.7, 1, 2.6, 0.05), skin: skin('pine') },
  build(o, m) {
    frame(m, o.w, o.h, 'sky');
    const r = Math.min(o.w * 0.36, o.h * 0.3);
    m.toy(
      {
        name: 'shutters',
        sound: 'creak',
        says: [
          'Creak. Good morning! (It’s ten to six. It’s been up for hours.)',
          'Creak. Not today, thank you.',
          'It comes in at breakfast and it stays till supper.',
        ],
      },
      () => {
        m.move({ k: 'open', way: [0, o.h * 0.5, 0], time: 0.9 }, () =>
          show(m, [0, o.h * 0.06, 0.02], () => {
            m.at({ at: [0, o.h * 0.06, 0.05] }, () => {
              m.move({ k: 'spin', axis: [0, 0, 1], at: [0, 0, 0], rate: 0.06 }, () =>
                m.part('sunflower', (t) => board(t, star(14, r * 1.3, r * 0.95), 0.02, 0.02), {
                  glow: 0.7,
                  casts: false,
                }),
              );
              m.part('butter', (t) => board(t, round(22, r * 0.86), -0.02, 0.03), {
                glow: 0.8,
                casts: false,
              });
              m.part(
                'coral',
                (t) => {
                  for (const s of [-1, 1])
                    board(t, round(9, r * 0.14, s * r * 0.5, -r * 0.12), -0.028, 0.008);
                },
                flat,
              );
              m.part(
                'ink',
                (t) => {
                  for (const s of [-1, 1])
                    pipe(
                      t,
                      bend(
                        [s * r * 0.44, r * 0.14, -0.03],
                        [s * r * 0.29, r * 0.32, -0.03],
                        [s * r * 0.14, r * 0.14, -0.03],
                        4,
                      ),
                      0.012,
                      4,
                    );
                  pipe(
                    t,
                    bend(
                      [-r * 0.36, -r * 0.22, -0.03],
                      [0, -r * 0.62, -0.03],
                      [r * 0.36, -r * 0.22, -0.03],
                      6,
                    ),
                    0.014,
                    4,
                  );
                },
                flat,
              );
            });
          }),
        );
        leaves(m, o.w, o.h, 0, o.skin, 0.5);
        m.lamp([0, o.h * 0.6, -0.8], 'butter', 1.8, 6);
      },
    );
  },
});

/** Open these: the neighbour, who has just made some, and is not going to take no for an answer. */
export const neighbour = piece({
  id: 'in_r112_3_neighbour',
  name: 'Shutters, and the neighbour',
  shelf: 'show',
  zero: 'wall',
  params: { w: size('Width', 1.3, 1, 2.4, 0.05), h: size('Height', 1.7, 1.3, 2.6, 0.05), skin: skin('pine') },
  build(o, m) {
    frame(m, o.w, o.h, 'apricot');
    m.toy(
      {
        name: 'neighbour’s shutters',
        on: true,
        sound: 'ring',
        says: [
          '“You’re too thin! Taste this!”',
          '“More salt? I KNEW it.” Creak.',
          '“Tell your mother it’s the good oil!”',
          'She’ll be back. The sauce isn’t.',
        ],
      },
      () => {
        show(m, [0, 0.2, 0.05], () => {
          m.at({ at: [0.08, -0.55, -0.2], scale: 1.12 }, () => {
            someone(
              m,
              { face: { skin: 2, hair: 6, cut: 2, hat: 0, shirt: 1, glasses: true }, age: 66, wear: 'apron' },
              { armR: [38, 18], head: [0, 5] },
              false,
            );
            m.at({ at: PIVOT_L }, () =>
              m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.3, every: 0.55 }, () => {
                m.part(
                  'shell',
                  (t) => {
                    pipe(
                      t,
                      [v(0, 0, 0), v(0.13, 0.17, -0.04), v(0.17, 0.36, -0.06)],
                      [0.055, 0.05, 0.045],
                      7,
                    );
                    ball(t, 0.17, 0.41, -0.06, 0.062, 1, 8, 5);
                  },
                  satin,
                );
                m.part(
                  'larch',
                  (t) => {
                    rod(t, v(0.12, 0.36, -0.08), v(0.24, 0.72, -0.1), 0.016, 5);
                    ball(t, 0.262, 0.78, -0.1, 0.06, 1.25, 8, 5);
                  },
                  satin,
                );
                m.part('jam', (t) => ball(t, 0.262, 0.8, -0.14, 0.045, 1, 7, 4), shiny);
              }),
            );
          });
        });
        leaves(m, o.w, o.h, -0.02, o.skin, 0.4);
        m.lamp([0, o.h * 0.6, -0.7], 'flame', 0.9, 3.6);
      },
    );
  },
});
const PIVOT_L: V3 = [0.235, 0.94, 0];

/** And these: shutters. And behind those, shutters. One has to be told when to stop, or meet the person responsible. */
export const more = piece({
  id: 'in_r112_3_more',
  name: 'Shutters, and shutters',
  shelf: 'show',
  zero: 'wall',
  params: { w: size('Width', 1.3, 0.8, 2.4, 0.05), h: size('Height', 1.7, 1, 2.6, 0.05), skin: skin('pine') },
  build(o, m) {
    frame(m, o.w, o.h, 'cream2');
    const cs = [o.skin, 'tomato', 'sunflower', 'lagoon'];
    m.toy(
      {
        name: 'more shutters',
        sound: 'creak',
        then: [
          ['creak', 0.8, 3],
          ['creak', 1.5, 6],
          ['creak', 2.1, 9],
          ['squeak', 2.8, 4],
          ['brass', 3.6, 7],
        ],
        says: [
          'Shutters. Shutters. Shutters. …Good evening.',
          '“Do you MIND?” (Click, click, click, click.)',
          'He only wanted one room without a draught.',
        ],
      },
      () => {
        let [w, h, y] = [o.w, o.h, 0];
        cs.forEach((c, i) => {
          const z = 0.075 - i * 0.02;
          m.at({ at: [0, y, 0] }, () => {
            // (The small ones are nearer, so that they show; each is on a panel of its own.)
            if (i)
              m.part(
                ['cream', 'cream2', 'peach'][i - 1]!,
                (t) => soft(t, -w / 2 - 0.05, w / 2 + 0.05, -0.05, h + 0.05, z + 0.004, z + 0.03, 0.01),
                { ...flat },
              );
            // One after the other: the smaller they are, the crosser.
            m.cue({ after: [0, 0.8, 1.5, 2.1][i]! }, () =>
              leaves(m, w, h, i ? z : -0.03, c, 0.35, i ? 2.5 : 2.15),
            );
          });
          const [w1, h1] = [w * 0.6, h * 0.6];
          y += (h - h1) * 0.42;
          [w, h] = [w1, h1];
        });
        m.appear(
          [0, y, 0],
          () => {
            // The person responsible. Seeing that there is a balcony, he sings.
            m.move({ k: 'swing', axis: [0, 0, 1], at: [0, y, 0], by: 0.16, every: 1.4 }, () =>
              m.at({ at: [0, y - 0.12, -0.24], scale: Math.min(1.7, h * 7) }, () => mouse(m, 'mist', 'plum')),
            );
            m.lamp([0, y + 0.2, -0.4], 'flame', 0.9, 2.4);
            for (const i of [0, 1, 2])
              m.move({ k: 'ride', way: [0.35 - i * 0.3, 0.9, -0.3], every: 2.1, phase: i / 3 }, () =>
                m.part(
                  ['tomato', 'navy', 'pine'][i]!,
                  (t) => {
                    const [x, q] = [-0.2 + i * 0.2, y + 0.42];
                    ball(t, x, q, -0.3, 0.05, 0.8, 7, 4);
                    pipe(
                      t,
                      [v(x + 0.045, q, -0.3), v(x + 0.045, q + 0.2, -0.3), v(x + 0.13, q + 0.15, -0.3)],
                      0.014,
                      4,
                    );
                  },
                  { casts: false },
                ),
              );
          },
          { after: 2.7 },
        );
      },
    );
  },
});

/** The lemon tree. It lets go of one when it's ready, or when it's asked. */
export const lemon = piece({
  id: 'in_r112_3_lemon',
  name: 'Lemon tree',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 2.3, 1.2, 3.4, 0.1), pot: skin('terracotta', 'Pot') },
  build(o, m) {
    const h = o.h;
    m.solidRound(0, 0, 0.42, h);
    m.part(
      o.pot,
      (t) =>
        lathe(
          t,
          [
            p(0, 0),
            p(0.27, 0),
            p(0.36, 0.42),
            p(0.41, 0.42),
            p(0.41, 0.54),
            p(0.35, 0.54),
            p(0.33, 0.48),
            p(0, 0.48),
          ],
          18,
        ),
      { gloss: 0.2 },
    );
    m.part(
      'oak',
      (t) => {
        pipe(t, [v(0, 0.45, 0), v(0.03, h * 0.45, 0.02), v(-0.02, h * 0.66, 0)], [0.06, 0.05, 0.04], 7);
        pipe(t, [v(0, h * 0.5, 0), v(0.26, h * 0.68, -0.06)], [0.036, 0.02], 5);
        pipe(t, [v(0, h * 0.52, 0), v(-0.27, h * 0.7, 0.04)], [0.036, 0.02], 5);
      },
      matt,
    );
    m.toy(
      {
        name: 'lemon tree',
        kind: 'once',
        secs: 2,
        sound: 'boing',
        says: [
          'Boing. That’s lunch sorted. Well, the lemon’s sorted.',
          'It was here first. They built the flat round it.',
          'When it hands you one, you know what to do.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, h * 0.4, 0], by: 0.035, every: 0.4 }, () =>
          bush(m, 'leaf', [
            [0, h - 0.42, 0, 0.44],
            [0.32, h - 0.68, -0.08, 0.31],
            [-0.33, h - 0.64, 0.06, 0.32],
            [0.04, h - 0.72, -0.28, 0.28],
            [0.02, h - 0.14, 0.02, 0.28],
          ]),
        );
        const at: V3[] = [
          v(0.18, h - 0.4, -0.38),
          v(-0.2, h - 0.28, -0.32),
          v(0.46, h - 0.7, -0.28),
          v(-0.42, h - 0.72, -0.2),
          v(0.02, h - 0.86, -0.44),
          v(-0.08, h - 0.55, -0.42),
          v(0.3, h - 0.16, -0.22),
          v(0.55, h - 0.52, -0.05),
        ];
        m.part(
          'lemon',
          (t) =>
            at.forEach(([x, y, z], i) => {
              if (i !== 4)
                lathe(
                  t,
                  [p(0, y - 0.1), p(0.03, y - 0.08), p(0.066, y), p(0.03, y + 0.075), p(0, y + 0.09)],
                  8,
                  x,
                  z,
                );
            }),
          shiny,
        );
        const [x, y, z] = at[4]!;
        m.move({ k: 'open', way: [0, -(y - 0.08), -0.35], time: 0.28 }, () =>
          m.part(
            'lemon',
            (t) =>
              lathe(
                t,
                [p(0, y - 0.1), p(0.03, y - 0.08), p(0.07, y), p(0.03, y + 0.075), p(0, y + 0.09)],
                8,
                x,
                z,
              ),
            shiny,
          ),
        );
      },
    );
  },
});

/** The scooter lives indoors. It has a rug. It has been out twice this week and both times it brought back bread. */
export const scooter = piece({
  id: 'in_r112_3_scooter',
  name: 'Scooter in the living room',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('lagoon') },
  build(o, m) {
    m.solid(-0.3, 0.3, -0.8, 0.75, 1);
    const z0 = -0.6;
    m.toy(
      {
        name: 'scooter',
        dusk: true,
        sound: 'toot',
        says: [
          'Meep meep! It’s blocking the sofa. It IS the sofa.',
          'It’s only a hundred metres to the baker. It’s the principle.',
          'It sleeps in, on Sundays.',
        ],
      },
      () => {
        m.part(
          'rubber',
          (t) => {
            for (const z of [z0, 0.5]) {
              const q: Tris = [];
              lathe(q, [p(0.09, -0.055), p(0.2, -0.06), p(0.21, 0), p(0.2, 0.06), p(0.09, 0.055)], 16);
              for (let i = 0; i < q.length; i += 3) t.push(q[i + 1]!, q[i]! + 0.21, q[i + 2]! + z);
            }
          },
          satin,
        );
        m.part(
          'chrome',
          (t) => {
            for (const z of [z0, 0.5]) rod(t, v(-0.07, 0.21, z), v(0.07, 0.21, z), 0.09, 10);
            rod(t, v(0, 0.3, z0), v(0, 0.95, z0 + 0.16), 0.03, 6);
            pipe(
              t,
              [
                v(-0.3, 1.0, z0 + 0.24),
                v(-0.12, 1.0, z0 + 0.17),
                v(0.12, 1.0, z0 + 0.17),
                v(0.3, 1.0, z0 + 0.24),
              ],
              0.022,
              6,
            );
            for (const s of [-1, 1]) {
              rod(t, v(s * 0.22, 1.0, z0 + 0.2), v(s * 0.27, 1.22, z0 + 0.18), 0.009, 4);
              board(t, round(10, 0.065, s * 0.28, 1.27), z0 + 0.17, 0.02, 0.006);
            }
          },
          shiny,
        );
        m.part(
          o.skin,
          (t) => {
            soft(t, -0.17, 0.17, 0.16, 0.22, -0.32, 0.25, 0.02);
            m1(t, z0);
            soft(t, -0.09, 0.09, 0.3, 0.44, z0 - 0.2, z0 + 0.14, 0.06);
            ball(t, 0, 0.42, 0.42, 0.27, 0.86, 14, 7);
            soft(t, -0.15, 0.15, 0.3, 0.6, 0.12, 0.5, 0.05);
            lathe(t, [p(0, 0.94), p(0.1, 0.94), p(0.115, 1.03), p(0.07, 1.12), p(0, 1.13)], 11, 0, z0 + 0.13);
          },
          shiny,
        );
        m.part(
          'choc',
          (t) => {
            soft(t, -0.14, 0.14, 0.62, 0.72, 0.04, 0.7, 0.05);
            for (const s of [-1, 1])
              rod(t, v(s * 0.3, 1.0, z0 + 0.24), v(s * 0.36, 0.99, z0 + 0.3), 0.032, 6);
          },
          satin,
        );
        m.part('butter', (t) => board(t, round(14, 0.075, 0, 1.03), z0 + 0.0, 0.03, 0.006), {
          glow: 1,
          casts: false,
        });
        m.part(
          'tomato',
          (t) => {
            ball(t, 0, 0.42, 0.7, 0.05, 0.8, 7, 4);
          },
          { ...shiny, glow: 0.4 },
        );
        m.lamp([0, 0.95, z0 - 0.5], 'butter', 1.1, 4.2);
      },
    );
    m.part(
      'waffle',
      (t) => {
        soft(t, -0.2, 0.2, 0.72, 0.98, 0.42, 0.74, 0.03);
      },
      matt,
    );
    m.part(
      'bread',
      (t) => {
        for (const [x, tip] of [
          [-0.07, 0.1],
          [0.06, -0.08],
        ] as const)
          pipe(t, [v(x, 0.8, 0.58), v(x + tip, 1.34, 0.62)], [0.05, 0.036], 7);
      },
      satin,
    );
    m.part(
      'leaf',
      (t) => {
        for (const x of [0.12, 0.15, 0.18])
          pipe(
            t,
            [v(x, 0.9, 0.5), v(x + 0.05, 1.16, 0.46), v(x + 0.12, 1.2, 0.42)],
            [0.012, 0.022, 0.004],
            4,
          );
      },
      matt,
    );
  },
});
/** The shield in front of the knees. */
const m1 = (t: Tris, z0: number): void => {
  const way: [number, number, number][] = [
    [0.2, z0 + 0.3, 0.13],
    [0.36, z0 + 0.2, 0.19],
    [0.62, z0 + 0.17, 0.21],
    [0.84, z0 + 0.18, 0.17],
    [0.93, z0 + 0.2, 0.09],
  ];
  for (let i = 0; i + 1 < way.length; i++) {
    const [[y, z, w], [y1, z1, w1]] = [way[i]!, way[i + 1]!];
    sheet(t, [v(-w, y, z + 0.05), v(0, y, z), v(0, y1, z1), v(-w1, y1, z1 + 0.05)]);
    sheet(t, [v(w, y, z + 0.05), v(0, y, z), v(0, y1, z1), v(w1, y1, z1 + 0.05)]);
  }
};

/** The middle of a very long lunch: a mountain of spaghetti, and Grandpa's hat, which is asleep. */
export const lunch = piece({
  id: 'in_r112_3_lunch',
  name: 'Mountain of spaghetti',
  shelf: 'fun',
  zero: 'middle',
  solid: 'none',
  params: { y: size('Table’s height', 0.72, 0, 1.2, 0.02) },
  build(o, m) {
    m.at({ at: [0, o.y, 0] }, () => {
      m.toy(
        {
          name: 'spaghetti',
          kind: 'once',
          secs: 2.4,
          sound: 'squeak',
          says: [
            'It’s one piece. It’s all one piece.',
            'Somebody’s under there. He’s been eating his way out since the soup.',
            'Lunch is from one until it’s dark.',
          ],
        },
        () => {
          m.move({ k: 'open', way: [0, 0.2, 0], time: 0.25 }, () =>
            m.at({ at: [0, 0.12, 0] }, () => {
              m.part(
                'ginger',
                (t) => {
                  ball(t, 0, 0.12, 0, 0.1, 0.9, 10, 6);
                  for (const s of [-1, 1]) lathe(t, [p(0.034, 0.19), p(0, 0.26)], 4, s * 0.055, 0);
                },
                matt,
              );
              eyes(m, 0, 0.14, -0.09, 0.04, 0.024);
              m.part('tomato', (t) => ball(t, 0, 0.09, -0.1, 0.03, 0.7, 7, 4), shiny);
            }),
          );
          m.part(
            'lagoon',
            (t) => lathe(t, [p(0, 0), p(0.16, 0), p(0.32, 0.09), p(0.34, 0.1), p(0.3, 0.1), p(0, 0.05)], 18),
            shiny,
          );
          m.part(
            'butter',
            (t) => {
              ball(t, 0, 0.1, 0, 0.23, 0.72, 12, 6);
              for (let i = 0; i < 9; i++) {
                const a = i * 0.7;
                pipe(
                  t,
                  bend(
                    [cos(a) * 0.27, 0.1, sin(a) * 0.27],
                    [cos(a + 0.7) * 0.16, 0.42, sin(a + 0.7) * 0.16],
                    [cos(a + 2.2) * 0.25, 0.12, sin(a + 2.2) * 0.25],
                    5,
                  ),
                  0.02,
                  4,
                );
              }
            },
            satin,
          );
          m.part(
            'jam',
            (t) => {
              ball(t, 0, 0.23, 0, 0.13, 0.5, 10, 4);
            },
            shiny,
          );
          m.part(
            'umber',
            (t) => {
              for (const [x, z] of [
                [0.06, 0.02],
                [-0.06, 0.05],
                [0, -0.08],
                [0.16, -0.12],
              ] as const)
                ball(t, x, 0.29 - (x * x + z * z) * 3, z, 0.042, 1, 7, 4);
            },
            satin,
          );
          m.part('leaf', (t) => board(t, [p(0.02, 0.31), p(0.09, 0.37), p(0.05, 0.4)], -0.03, 0.012), matt);
        },
      );
      m.part(
        'pine',
        (t) =>
          lathe(
            t,
            [p(0, 0), p(0.05, 0), p(0.055, 0.17), p(0.02, 0.24), p(0.02, 0.32), p(0, 0.32)],
            9,
            0.55,
            0.05,
          ),
        shiny,
      );
      m.part(
        'jam',
        (t) => {
          for (const x of [-0.5, 0.9, -1.05])
            lathe(t, [p(0, 0.06), p(0.03, 0.09), p(0.032, 0.13), p(0, 0.13)], 8, x, 0.02);
        },
        shiny,
      );
      m.part(
        'bread',
        (t) => {
          ball(t, -0.72, 0.04, 0.02, 0.1, 0.6, 9, 4);
          ball(t, 1.15, 0.04, 0, 0.09, 0.6, 9, 4);
        },
        satin,
      );
    });
  },
});

/** Leaves over a doorway that isn't there any more, with lights in. */
export const pergola = piece({
  id: 'in_r112_3_vine',
  name: 'Vine with lights in it',
  shelf: 'lights',
  zero: 'wall',
  params: { w: size('Width', 3, 1, 9, 0.1), drop: size('How far it hangs', 0.5, 0.1, 1.5, 0.05) },
  build(o, m) {
    const n = Math.round(o.w / 0.5);
    const w = o.w / 2;
    m.part(
      'oak',
      (t) =>
        pipe(
          t,
          Array.from({ length: n + 1 }, (_, i) => v(-w + (i * o.w) / n, i % 2 ? -0.06 : 0.02, -0.07)),
          0.028,
          5,
        ),
      matt,
    );
    for (let i = 0; i < n; i++)
      vine(
        m,
        v(-w + ((i + 0.5) * o.w) / n, 0, -0.08),
        o.drop * (0.55 + ((i * 3) % 5) * 0.11),
        i % 3 ? 'leaf' : 'meadow',
        -0.05,
        i,
      );
    m.part(
      'plum',
      (t) => {
        for (let i = 1; i < n; i += 2)
          for (let k = 0; k < 7; k++)
            ball(
              t,
              -w + (i * o.w) / n + [0, 0.05, -0.05, 0.025, -0.025, 0, 0][k]!,
              -0.12 - [0, 0, 0, 0.05, 0.05, 0.1, 0.03][k]!,
              -0.12 - (k === 6 ? 0.04 : 0),
              0.036,
              1,
              6,
              4,
            );
      },
      shiny,
    );
    lamp(
      m,
      {
        name: 'lights in the vine',
        at: [0, -0.35, -0.7],
        c: 'flame',
        power: 1.4,
        reach: 5.4,
        says: [
          'On, like lots of small lunches.',
          'Every one’s a different bulb. Nobody knows which goes first.',
        ],
      },
      () =>
        m.part(
          'bulb',
          (t) => {
            for (let i = 0; i <= n; i++)
              ball(t, -w + (i * o.w) / n, -0.13 - (i % 2) * 0.05, -0.13, 0.042, 1.1, 7, 4);
          },
          lit,
        ),
    );
  },
});

const PLACES = [-1.2, -0.4, 0.4, 1.2] as const;
/** The shutter palazzo: open one pair at a time, or the whole street comes in. */
const room: RoomRecipe = {
  v: 1,
  id: 'R112-3',
  name: 'Shutter palazzo',
  w: 9.2,
  d: 6,
  h: 3.4,
  yaw: -0.22,
  floor: 'tiles',
  dim: 0.42,
  paint: { floor: 'sienna', floor2: 'apricot', wood: 'oak', trim: 'cream2', wall: 'peach' },
  openings: [
    ...[-2.25, 0.05, 2.35].map((along) => ({
      kind: 'gap' as const,
      wall: 'back' as const,
      along,
      w: 1.3,
      h: 1.7,
      up: 1,
    })),
    { kind: 'door', wall: 'front', along: 0, w: 1.4, h: 2.4, top: 'arch', c: 'pine' },
    { kind: 'window', wall: 'front', along: -2.6, w: 1.3, h: 1.6, up: 0.8 },
    { kind: 'window', wall: 'front', along: 2.6, w: 1.3, h: 1.6, up: 0.8 },
    { kind: 'window', wall: 'right', along: -0.65, w: 1.3, h: 1.6, up: 1.0, top: 'arch' },
  ],
  pieces: [
    { p: 'in_r112_3_sun', wall: ['back', 2.25, 1.0] },
    { p: 'in_r112_3_neighbour', wall: ['back', -0.05, 1.0] },
    { p: 'in_r112_3_more', wall: ['back', -2.35, 1.0] },
    { p: 'in_r112_3_vine', wall: ['back', 0, 3.2], o: { w: 8.6, drop: 0.42 } },
    { p: 'in_r112_3_vine', wall: ['right', -0.4, 3.2], o: { w: 4.6, drop: 0.4 } },
    {
      p: 'in_table',
      at: [-0.85, 0, 0.35],
      deg: 3,
      o: { w: 3.2, d: 0.9, cloth: true, laid: 'none', skin: 'oak' },
    },
    { p: 'in_r112_3_lunch', at: [-0.85, 0, 0.35], deg: 3 },
    ...PLACES.flatMap((x, i) => [
      {
        p: 'in_chair',
        at: [0.85 + x, 0, 1.15 + x * 0.05] as [number, number, number],
        deg: 3,
        o: {
          back: ['round', 'slats', 'heart', 'plain'][i]!,
          seat: ['tomato', 'pine', 'sunflower', 'lagoon'][i]!,
        },
      },
      ...(i % 2
        ? [
            {
              p: 'in_chair',
              at: [0.85 + x, 0, -0.45 + x * 0.05] as [number, number, number],
              deg: -177,
              o: {
                back: ['slats', 'round', 'plain', 'heart'][i]!,
                seat: ['sunflower', 'tomato', 'lagoon', 'pine'][i]!,
              },
            },
          ]
        : []),
    ]),
    { p: 'in_r112_3_lemon', at: [-3.75, 0, 2.05], o: { h: 2.3 } },
    { p: 'in_r112_3_scooter', at: [1.65, 0, -0.55], deg: -58 },
    {
      p: 'in_rug',
      at: [1.65, 0, -0.55],
      deg: -58,
      o: { w: 1.1, d: 2, kind: 'border', a: 'pine', b: 'cream2' },
    },
    { p: 'in_counter', wall: ['right', 1.35], o: { w: 2, skin: 'pine', has: 'both' } },
    {
      p: 'in_bed',
      wall: ['left', 1.45],
      o: { w: 1.5, l: 1.9, quilt: 'pine', pattern: 'stripes', head: 'round', skin: 'oak' },
    },
    { nook: 'bed', wall: ['left', -0.55] },
    { nook: 'fond', at: [-1.7, 0, -1.8], deg: 20 },
    { p: 'in_doormat', at: [0, 0, -2.6], o: { skin: 'pine' } },
  ],
};
export default room;
