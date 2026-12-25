import { piece, size, skin } from '../../../../inside/furniture';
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
  v,
} from '../../../../inside/shapes';
import {
  around,
  blot,
  bx,
  chip,
  egg,
  flat,
  fowl,
  gores,
  half,
  matt,
  rod,
  shiny,
  strip,
  TAU,
  warp,
} from './_toys';

/** The pop gun on the quay: a cork as big as a barrel, on a string, and the rest of the day at the seaside. */

/** The great pop gun, its cork, and the string that brings the cork back. */
export const popGun = piece({
  id: 'in_coastalgun_gun',
  name: 'Pop gun',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('navy') },
  build(o, m) {
    m.part(
      'olive',
      (t) => {
        drum(t, 0, 0, 0, 0.16, 1.25, 30, 0.04);
        for (const s of [-1, 1]) board3(t, s * 0.62);
      },
      half,
    );
    m.part(
      'gold',
      (t) => {
        hoop(t, 0, 0.16, 0, 1.2, 0.04, 30, 5);
        for (const s of [-1, 1]) ball(t, s * 0.82, 1.15, 0.1, 0.11, 1, 9, 5);
      },
      shiny,
    );
    m.at({ at: [0, 1.15, 0.1], lean: 14 }, () => {
      // It points at the window, for the view. Its back is a big brass ring to pull.
      m.toy(
        {
          name: 'pop gun',
          kind: 'once',
          secs: 2.4,
          sound: 'pop',
          says: [
            'Pop! (It comes back.)',
            'The string is the best part. It was my idea.',
            'We’ve hit the sea nine hundred times. It hasn’t noticed.',
          ],
        },
        () => {
          m.part(
            o.skin,
            (t) => {
              pipe(
                t,
                [v(0, 0, 0.95), v(0, 0, 0.7), v(0, 0, -1.0), v(0, 0, -1.55), v(0, 0, -1.62)],
                [0.3, 0.46, 0.42, 0.44, 0.5],
                20,
              );
            },
            shiny,
          );
          m.part(
            'sunflower',
            (t) => {
              for (const z of [0.5, -0.35, -1.3])
                warp(
                  t,
                  (q) => drum(q, 0, 0, -0.07, 0.07, 0.475, 20, 0.02),
                  (a, b, c) => [a, c, z - b],
                );
            },
            shiny,
          );
          m.part(
            'soot',
            (t) => {
              facing(
                t,
                round(20, 0.4).map(([a, b]) => v(a, b, -1.625)),
                [0, 0, -1],
              );
            },
            matt,
          );
          m.move({ k: 'bob', way: [0, 0, 0.28], every: 1.2 }, () => {
            m.part(
              'brass',
              (t) => {
                rod(t, v(0, 0, 0.8), v(0, 0, 1.25), 0.06, 8);
                warp(
                  t,
                  (q) => hoop(q, 0, 0, 0, 0.2, 0.05, 16, 6),
                  (a, b, c) => [a, c, 1.42 - b],
                );
              },
              shiny,
            );
          });
          // The cork: out, a look at the sea, and home.
          m.move({ k: 'bob', way: [0, 0.55, -1.7], every: 2.4 }, () => {
            m.part(
              'waffle',
              (t) => pipe(t, [v(0, 0, -1.45), v(0, 0, -1.95), v(0, 0, -2.0)], [0.36, 0.43, 0.39], 18),
              matt,
            );
            m.part(
              'crust',
              (t) => {
                for (const [a, b] of [
                  [0.15, 0.1],
                  [-0.17, 0.05],
                  [0.02, -0.2],
                  [-0.08, 0.22],
                  [0.22, -0.12],
                ] as const)
                  facing(
                    t,
                    round(6, 0.04, a, b).map(([q, r]) => v(q, r, -2.005)),
                    [0, 0, -1],
                  );
              },
              flat,
            );
            m.part(
              'poppy',
              (t) => {
                hoop(t, 0, 0.46, -1.72, 0.06, 0.02, 8, 4);
              },
              shiny,
            );
          });
        },
      );
      m.part(
        'snow',
        (t) =>
          pipe(
            t,
            [
              v(0, 0.46, -1.72),
              v(0.2, 0.62, -1.3),
              v(0.42, 0.5, -0.8),
              v(0.5, 0.2, -0.3),
              v(0.52, -0.35, 0.0),
            ],
            0.022,
            5,
          ),
        matt,
      );
    });
    m.solidRound(0, 0, 1.22, 1.9);
    m.solid(-0.4, 0.4, -1.9, -1, 2.2, 1.1);
    m.place([1.25, 0, 1.0], 'work', 'work', 40);
  },
});
function board3(t: number[], x: number): void {
  const q = [p(-0.75, 0.12), p(0.75, 0.12), p(0.55, 0.6), p(0.3, 1.25), p(-0.1, 1.25), p(-0.45, 0.6)];
  warp(
    t,
    (u) => board(u, q, -0.09, 0.18, 0.03),
    (a, b, c) => [x + c, b, a],
  );
}

/** Deckchairs, facing the sea, or where the sea will be when the door is open. */
export const deckchair = piece({
  id: 'in_coastalgun_chair',
  name: 'Deckchair',
  shelf: 'seats',
  zero: 'middle',
  params: { a: skin('poppy'), b: skin('snow', 'And') },
  build(o, m) {
    m.part(
      'larch',
      (t) => {
        for (const s of [-1, 1]) {
          rod(t, v(s * 0.36, 0, -0.42), v(s * 0.36, 1.12, 0.52), 0.032, 6);
          rod(t, v(s * 0.32, 0, 0.42), v(s * 0.32, 0.46, -0.44), 0.032, 6);
        }
        rod(t, v(-0.38, 1.1, 0.5), v(0.38, 1.1, 0.5), 0.03, 6);
        rod(t, v(-0.36, 0.44, -0.42), v(0.36, 0.44, -0.42), 0.03, 6);
      },
      half,
    );
    const line = [v(0, 0.44, -0.42), v(0, 0.33, -0.16), v(0, 0.38, 0.1), v(0, 0.68, 0.32), v(0, 1.1, 0.49)];
    for (const odd of [0, 1])
      m.part(
        odd ? o.b : o.a,
        (t) => {
          for (let k = odd; k < 6; k += 2)
            for (let i = 0; i < 4; i++) {
              const [q, r] = [line[i]!, line[i + 1]!];
              const [x0, x1] = [-0.3 + k * 0.1, -0.2 + k * 0.1];
              for (const s of [1, -1])
                facing(
                  t,
                  [v(x0, q[1], q[2]), v(x1, q[1], q[2]), v(x1, r[1], r[2]), v(x0, r[1], r[2])],
                  [0, s, -s],
                );
            }
        },
        { gloss: 0 },
      );
    m.place([0, 0, -0.1], 'work', 'sit', 0);
  },
});

/** The complaints desk, and who is at it: a gull, about a chip. */
export const complaint = piece({
  id: 'in_coastalgun_gull',
  name: 'Gull with a complaint',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('pool') },
  build(o, m) {
    m.part(o.skin, (t) => bx(t, 0, 0, 0, 1.5, 0.82, 0.6, 0.04), half);
    m.part('larch', (t) => bx(t, 0, 0.8, 0, 1.62, 0.08, 0.72, 0.03), half);
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 4; i++) chip(t, -0.54 + i * 0.36, 0.1, -0.304, 0.05, 0.6);
      },
      flat,
    );
    // The form, in triplicate.
    m.part(
      'snow',
      (t) => {
        bx(t, 0.24, 0.88, -0.02, 0.42, 0.03, 0.34, 0.005);
        bx(t, 0.25, 0.91, 0.0, 0.42, 0.012, 0.34, 0.004);
      },
      flat,
    );
    m.part(
      'navy',
      (t) => {
        for (let i = 0; i < 4; i++)
          strip(t, [v(0.1, 0.925, 0.1 - i * 0.07), v(0.4 - (i % 2) * 0.08, 0.925, 0.1 - i * 0.07)], 0.02);
      },
      flat,
    );
    m.part(
      'gold',
      (t) => {
        drum(t, 0.62, -0.16, 0.88, 0.91, 0.12, 14, 0.008);
        dome(t, 0.62, 0.91, -0.16, 0.1, 0.08, 12, 4);
        ball(t, 0.62, 1.0, -0.16, 0.022, 1, 6, 4);
      },
      shiny,
    );
    m.toy(
      {
        name: 'gull',
        kind: 'once',
        secs: 2.4,
        sound: 'honk',
        says: [
          '“I had a chip. Now I have no chip. Explain.”',
          '“And another thing.”',
          'Form nine, “loss of chip”. He’s on his fourth pen.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.1, 0.03], every: 0.6 }, () =>
          m.at({ at: [-0.32, 0.88, 0.02], scale: 1.75, deg: 14 }, () =>
            fowl(m, {
              c: 'snow',
              wing: 'mist',
              beak: 'sunflower',
              legs: 0.12,
              neck: 0.08,
              head: () => {
                m.part(
                  'ink',
                  (t) => {
                    bx(t, 0, 0.055, -0.085, 0.15, 0.018, 0.02, 0.005);
                  },
                  shiny,
                );
                m.part(
                  'navy',
                  (t) => {
                    drum(t, 0, 0.01, 0.075, 0.095, 0.13, 14, 0.006);
                    drum(t, 0, 0.01, 0.09, 0.19, 0.082, 12, 0.02);
                  },
                  half,
                );
              },
            }),
          ),
        ),
    );
    m.part(
      'sunflower',
      (t) => {
        for (const [a, b] of [
          [-0.12, 0.2],
          [-0.18, 0.08],
        ] as const)
          m.at({}, () => bx(t, a, 0.88, b, 0.035, 0.03, 0.16, 0.008));
      },
      half,
    );
    m.solid(-0.8, 0.8, -0.35, 0.35, 1.3);
    m.place([0.42, 0, 0.85], 'serve', 'serve', 0);
  },
});

/** A sandcastle: the strongest fort on this coast, until about four o'clock. */
export const castle = piece({
  id: 'in_coastalgun_castle',
  name: 'Sandcastle',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { s: size('How big', 1, 0.6, 1.6, 0.05) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part('sand', (t) => blot(t, 0, 0.014, 0, 1.45, 1, 22, 0.85), { ...flat, gloss: 0 });
      m.part(
        'waffle',
        (t) => {
          const tower = (x: number, z: number, r: number, h: number) => {
            lathe(
              t,
              [p(r * 1.15, 0), p(r, h), p(r * 1.12, h), p(r * 1.12, h + 0.09), p(0, h + 0.09)],
              12,
              x,
              z,
            );
            around(5, r * 0.92, (a, b) => bx(t, x + a, h + 0.08, z + b, 0.09, 0.09, 0.09, 0.015));
          };
          for (const [x, z] of [
            [-0.62, -0.4],
            [0.62, -0.4],
            [-0.62, 0.42],
            [0.62, 0.42],
          ] as const)
            tower(x, z, 0.21, 0.5);
          tower(0, 0.06, 0.32, 0.85);
          bx(t, 0, 0, -0.42, 1.2, 0.36, 0.17, 0.03);
          bx(t, 0, 0, 0.44, 1.2, 0.36, 0.17, 0.03);
          bx(t, -0.63, 0, 0, 0.17, 0.36, 0.85, 0.03);
          bx(t, 0.63, 0, 0, 0.17, 0.36, 0.85, 0.03);
        },
        { gloss: 0, crease: 25 },
      );
      m.part('umber', (t) => chip(t, 0, 0.02, -0.508, 0.24, 0.24), flat);
      m.part(
        'icing',
        (t) => {
          for (const x of [-0.4, 0.4]) board(t, round(8, 0.07, x, 0.22), -0.53, 0.02);
        },
        half,
      );
      m.toy(
        {
          name: 'flag on the castle',
          kind: 'once',
          secs: 2.4,
          sound: 'swish',
          says: ['Never taken. Except by the tide. Daily.', 'There’s a crab in the tower. He’s the king.'],
        },
        () => {
          m.part('larch', (t) => rod(t, v(0, 0.9, 0.06), v(0, 1.55, 0.06), 0.018, 5), half);
          m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0.06], by: 0.4, every: 0.8 }, () =>
            m.part(
              'poppy',
              (t) => {
                for (const s of [1, -1])
                  facing(t, [v(0, 1.52, 0.06), v(0, 1.26, 0.06), v(0.4, 1.39, 0.06)], [0, 0, s]);
              },
              matt,
            ),
          );
        },
      );
      m.at({ at: [1.2, 0, -0.35], tip: -18 }, () => {
        m.part(
          'blue',
          (t) => lathe(t, [p(0, 0), p(0.13, 0), p(0.19, 0.3), p(0.165, 0.3), p(0.11, 0.04)], 14),
          shiny,
        );
        m.part(
          'sunflower',
          (t) => pipe(t, bend([-0.18, 0.29, 0], [0, 0.62, 0], [0.18, 0.29, 0], 6), 0.014, 4),
          shiny,
        );
      });
    });
    m.solid(-0.85 * o.s, 0.85 * o.s, -0.62 * o.s, 0.65 * o.s, 0.9);
  },
});

/** A telescope with somebody's eye at the other end, and it is a fish's. */
export const lookout = piece({
  id: 'in_coastalgun_telescope',
  name: 'Telescope',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('brass') },
  build(o, m) {
    m.part(
      'larch',
      (t) => around(3, 0.42, (x, z) => rod(t, v(x, 0, z), v(x * 0.12, 1.1, z * 0.12), 0.034, 6), 0.4),
      half,
    );
    m.toy(
      {
        name: 'telescope',
        kind: 'once',
        secs: 3,
        sound: 'creak',
        says: ['Sea. Sea. Sea. Oh! …Sea.', 'Ship ahoy! No. Bath toy ahoy.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.35, every: 1.5 }, () =>
          m.at({ at: [0, 1.18, 0], lean: 10 }, () => {
            m.part(o.skin, (t) => pipe(t, [v(0, 0, -0.75), v(0, 0, -0.2)], 0.15, 14), shiny);
            m.part('chestnut', (t) => pipe(t, [v(0, 0, -0.2), v(0, 0, 0.22)], 0.115, 12), half);
            m.part(
              o.skin,
              (t) => {
                pipe(t, [v(0, 0, 0.2), v(0, 0, 0.62)], 0.08, 10);
                pipe(t, [v(0, 0, -0.8), v(0, 0, -0.74)], 0.175, 14);
                pipe(t, [v(0, 0, 0.6), v(0, 0, 0.68)], 0.1, 10);
              },
              shiny,
            );
            m.part(
              'screen',
              (t) =>
                facing(
                  t,
                  round(14, 0.14).map(([a, b]) => v(a, b, -0.805)),
                  [0, 0, -1],
                ),
              shiny,
            );
          }),
        ),
    );
    m.place([0, 0, 0.95], 'watch', 'work', 0);
  },
});

/** A beach ball, a windbreak, and a sea that has come in for a paddle. */
export const paddle = piece({
  id: 'in_coastalgun_paddle',
  name: 'Beach ball',
  shelf: 'fun',
  zero: 'middle',
  solid: 'round',
  params: { r: size('How big', 0.48, 0.2, 0.9, 0.02) },
  build(o, m) {
    const cs = ['poppy', 'snow', 'sunflower', 'snow', 'blue', 'snow'];
    m.toy(
      {
        name: 'beach ball',
        kind: 'once',
        secs: 2.4,
        sound: 'boing',
        says: ['Boing. That’s the reserves called up.', 'Not indoors! Oh, go on then.'],
      },
      () =>
        m.move({ k: 'bob', way: [0, 1.3, 0], every: 0.8 }, () =>
          m.move({ k: 'spin', axis: [0.4, 0.7, 0.3], at: [0, o.r, 0], rate: 0.416 }, () => {
            const line = Array.from({ length: 7 }, (_, i) =>
              p(cos(((i / 6) * 2 - 1) * 1.5708) * o.r, sin(((i / 6) * 2 - 1) * 1.5708) * o.r),
            );
            m.at({ at: [0, o.r, 0], tip: 24 }, () => {
              for (let k = 0; k < 6; k++)
                m.part(cs[k]!, (t) => gores2(t, line, k), { gloss: 0.9, crease: 60 });
            });
          }),
        ),
    );
  },
});
function gores2(t: number[], line: [number, number][], k: number): void {
  for (let j = 0; j < 2; j++) gores(t, line, 12, k * 2 + j, 99);
}

const at = (deg: number, r: number, k = 0.86): [number, number, number] => [
  Math.round(sin((deg / 360) * TAU) * r * 100) / 100,
  0,
  Math.round(cos((deg / 360) * TAU) * r * k * 100) / 100,
];

/** X marks the spot. It has been dug up nine times, and he has buried it again nine times. */
export const treasure = piece({
  id: 'in_coastalgun_treasure',
  name: 'X, marking the spot',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How big a patch', 0.85, 0.6, 1.3, 0.05) },
  build(o, m) {
    m.part(
      'sand',
      (t) => {
        drum(t, 0, 0, 0, 0.05, o.r, 22, 0.03);
        drum(t, -0.75 * o.r, 0.5 * o.r, 0, 0.16, 0.24, 12, 0.08);
      },
      matt,
    );
    const spade = () => {
      m.part(
        'oak',
        (t) => {
          rod(t, v(0, 0.3, 0), v(0, 0.95, 0), 0.028, 6);
          rod(t, v(-0.1, 0.95, 0), v(0.1, 0.95, 0), 0.03, 6);
        },
        half,
      );
      m.part('tomato', (t) => bx(t, 0, 0.0, 0, 0.24, 0.32, 0.035, 0.012), shiny);
    };
    const DIG = 0.42;
    const up = 0.4 + 5 * DIG + 0.2;
    m.toy(
      {
        name: 'the spot marked X',
        kind: 'once',
        secs: 11.4,
        sound: 'scratch',
        then: [
          ...[1, 2, 3, 4].map((i): ['scratch', number, number] => ['scratch', 0.4 + i * DIG, i]),
          ['clunk', up - 0.15],
          ['creak', up + 0.7],
          ['chime', up + 1.5],
          ['cheer', up + 1.8],
          ['snore', up + 3.2, 7],
          ['honk', up + 4.6, 9],
          ['thump', up + 6.6],
        ],
        says: [
          '“Do you MIND?”',
          'It’s treasure to him. He’s got it just how he likes it.',
          'Arr. X marks the bedroom.',
          'Dig here. …No. Put it back. Put it BACK.',
        ],
      },
      () => {
        m.vanish(
          [0, 0.05, 0],
          () =>
            m.part(
              'tomato',
              (t) => {
                for (const q of [-1, 1]) {
                  const [c, s] = [0.4, 0.4 * q];
                  const [nx, nz] = [-s * 0.16, c * 0.16];
                  facing(
                    t,
                    [
                      v(-c + nx, 0.056, -s + nz),
                      v(c + nx, 0.056, s + nz),
                      v(c - nx, 0.056, s - nz),
                      v(-c - nx, 0.056, -s - nz),
                    ],
                    [0, 1, 0],
                  );
                }
              },
              flat,
            ),
          { after: 0.5, flat: true },
        );
        // The spade does it by itself. Nobody asked it to.
        m.vanish([0.62, 0, 0.3], () => m.at({ at: [0.62, 0.0, 0.3], lean: -12 }, spade), {
          after: 0.3,
          lasts: 5 * DIG + 0.1,
          flat: true,
        });
        m.cue({ after: 0.3, lasts: 5 * DIG + 0.1 }, () =>
          m.move({ k: 'show', at: [0, 0, 0], flat: true }, () =>
            m.move({ k: 'bob', way: [0, 0.32, 0.12], every: DIG }, () =>
              m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.4, 0], by: 0.35, every: DIG }, () =>
                m.at({ at: [0.15, 0.02, -0.15], tip: 24 }, spade),
              ),
            ),
          ),
        );
        for (let i = 0; i < 15; i++)
          m.passes(
            [-0.62 * o.r + 0.12 * sin(i * 5), 0.05, 0.45 * o.r + 0.12 * cos(i * 3)],
            () => m.part('sand', (t) => ball(t, 0, 0.05, 0, 0.06 + 0.02 * (i % 3), 0.8, 6, 4), matt),
            {
              after: 0.5 + Math.floor(i / 3) * DIG + (i % 3) * 0.05,
              lasts: 0.45,
              up: 0.6,
            },
          );
        // Up it comes; it opens; and somebody was asleep.
        m.cue({ after: up, lasts: 11.4 - up - 1.5 }, () =>
          m.move({ k: 'show', at: [0, 0.05, 0], flat: true }, () =>
            m.move({ k: 'open', way: [0, 0.55, 0], time: 0.5 }, () =>
              m.at({ at: [0, -0.48, 0.05] }, () => {
                m.part('oak', (t) => bx(t, 0, 0, 0, 0.82, 0.42, 0.52, 0.03), half);
                m.part(
                  'gold',
                  (t) => {
                    for (const x of [-0.3, 0.3]) bx(t, x, -0.005, 0, 0.09, 0.44, 0.545, 0.012);
                    bx(t, 0, 0.27, -0.265, 0.14, 0.16, 0.04, 0.012);
                  },
                  shiny,
                );
                m.part(
                  'sunflower',
                  (t) => {
                    for (let i = 0; i < 9; i++)
                      ball(
                        t,
                        0.33 * cos(i * 2.4) * (0.4 + (i % 3) * 0.3),
                        0.42,
                        0.17 * sin(i * 2.4),
                        0.09,
                        0.55,
                        8,
                        4,
                      );
                  },
                  { gloss: 1, glow: 0.5 },
                );
                m.cue({ after: up + 0.6, lasts: 5.4 }, () =>
                  m.move({ k: 'open', axis: [1, 0, 0], at: [0, 0.42, 0.26], by: 1.75, time: 0.5 }, () =>
                    m.part(
                      'oak',
                      (t) =>
                        warp(
                          t,
                          (q) => drum(q, 0, 0, -0.41, 0.41, 0.26, 14, 0.02),
                          (x, h, z) => v(h, 0.42 + Math.max(0, x) * 0.8, z),
                        ),
                      half,
                    ),
                  ),
                );
                // Whose bed it is.
                m.cue({ after: up + 4.4, lasts: 1.7 }, () =>
                  m.move({ k: 'open', way: [0, 0.3, 0], time: 0.12 }, () => {
                    m.part(
                      'coral',
                      (t) => {
                        egg(t, [0, 0.44, 0], 0.2, 0.13, 0.15, 12, 7);
                        for (const q of [-1, 1]) {
                          rod(t, v(q * 0.07, 0.52, -0.06), v(q * 0.08, 0.64, -0.08), 0.018, 5);
                          egg(t, [q * 0.29, 0.53, -0.08], 0.1, 0.085, 0.06, 9, 5);
                          rod(t, v(q * 0.16, 0.45, -0.04), v(q * 0.27, 0.49, -0.07), 0.03, 5);
                        }
                      },
                      shiny,
                    );
                    m.part(
                      'snow',
                      (t) => {
                        for (const q of [-1, 1]) ball(t, q * 0.08, 0.66, -0.09, 0.05, 1, 8, 5);
                      },
                      shiny,
                    );
                    m.part('ink', (t) => {
                      for (const q of [-1, 1]) ball(t, q * 0.075, 0.655, -0.13, 0.024, 1, 6, 4);
                      rod(t, v(-0.06, 0.41, -0.146), v(0.06, 0.41, -0.146), 0.012, 4);
                    });
                    m.part(
                      'blue',
                      (t) => {
                        pipe(
                          t,
                          [v(0, 0.54, 0.02), v(0.02, 0.66, 0.04), v(0.13, 0.76, 0.04), v(0.24, 0.68, 0.03)],
                          [0.1, 0.075, 0.045, 0.012],
                          9,
                        );
                      },
                      half,
                    );
                    m.part('snow', (t) => ball(t, 0.245, 0.665, 0.03, 0.035, 1, 7, 4), half);
                  }),
                );
              }),
            ),
          ),
        );
      },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'coastalgun',
  name: 'Pop gun on the quay',
  w: 10.6,
  d: 8.8,
  h: 3.3,
  shape: 'round',
  floor: 'boards',
  paper: 'half',
  paint: { wall: 'powder', wall2: 'blue', floor: 'biscuit', floor2: 'straw', trim: 'snow', wood: 'larch' },
  says: [
    'Ready! Aim! Cup of tea!',
    'We defend the coast from ten till four, tide permitting.',
    'He’s been to the window three times. About a chip.',
    'Whoever fires it winds the string back in. That’s the law.',
    'Nothing on the horizon. Lovely, isn’t it?',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.5, h: 2.3, top: 'arch', c: 'poppy' },
    { kind: 'window', wall: 7, along: 0, w: 1.7, h: 1.5, up: 1.35, top: 'round', bars: 'cross' },
    { kind: 'window', wall: 5, along: 0, w: 1.4, h: 1.4, up: 1.35, top: 'round', bars: 'cross' },
    { kind: 'window', wall: 9, along: 0, w: 1.4, h: 1.4, up: 1.35, top: 'round', bars: 'cross' },
    { kind: 'window', wall: 11, along: 0, w: 1.4, h: 1.4, up: 1.35, top: 'round', bars: 'cross' },
  ],
  pieces: [
    { p: 'in_coastalgun_gun', at: [0.6, 0, 1.5], deg: 62 },
    { p: 'in_coastalgun_gull', at: [-2.9, 0, 1.6], deg: -24 },
    { p: 'in_coastalgun_castle', at: [2.7, 0, -1.7], deg: 10, o: { s: 1.05 } },
    { p: 'in_coastalgun_chair', at: [-2.95, 0, -1.75], deg: 28 },
    { p: 'in_coastalgun_chair', at: [-1.7, 0, -1.7], deg: 5, o: { a: 'blue' } },
    { p: 'in_parasol', at: [-2.35, 0, -0.75], o: { skin: 'sunflower', h: 2.1, r: 0.95 } },
    { p: 'in_coastalgun_telescope', at: at(-86, 4.3), deg: -60 },
    { p: 'in_coastalgun_treasure', at: [0.55, 0, -0.35] },
    { p: 'in_coastalgun_paddle', at: [0.4, 0, -1.6] },
    { p: 'in_flag', wall: [6, 0, 2.95], o: { w: 2.2 } },
    { p: 'in_flag', wall: [8, 0, 2.95], o: { w: 2.2 } },
    { p: 'in_picture', wall: [6, 0, 1.7], o: { w: 1.0, h: 0.8, of: 'fish', frame: 'larch' } },
    { p: 'in_picture', wall: [8, 0, 1.7], o: { w: 1.0, h: 0.8, of: 'boat', frame: 'larch', wonky: true } },
    { p: 'in_toys_lantern', at: [-2.6, 0, 1.0], o: { drop: 0.3, skin: 'poppy', power: 1.8, s: 1.6 } },
    { p: 'in_toys_lantern', at: [2.9, 0, 0.2], o: { drop: 0.3, skin: 'poppy', power: 1.8, s: 1.6 } },
    { p: 'in_doormat', at: [0, 0, -3.85], o: { w: 1.2, skin: 'blue' } },
  ],
};
export default room;
