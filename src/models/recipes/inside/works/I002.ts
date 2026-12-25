import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  box,
  cos,
  drum,
  facing,
  lathe,
  p,
  type P2,
  pipe,
  round,
  sin,
  star,
  v,
  type V3,
} from '../../../../inside/shapes';
import { speck } from '../../../../inside/shell';
import {
  bird,
  bx,
  chip,
  egg,
  facing2,
  flat,
  lit,
  loop,
  mat,
  matt,
  plate,
  rod,
  satin,
  shiny,
  SIDES,
  smile,
  splat,
} from './_shed';

/** The boat builder's: she is nearly done, she fills the shed, and she is a good deal wider than its door. */

/** Along her length: [x, beam, depth], the bow to +x. */
const LINES = [
  [-3.0, 0.72, 0.9],
  [-2.9, 0.78, 0.94],
  [-2.0, 0.95, 0.97],
  [-0.8, 1, 1],
  [0.6, 0.98, 1.01],
  [1.7, 0.78, 1.06],
  [2.5, 0.44, 1.14],
  [3.05, 0.1, 1.24],
  [3.12, 0.03, 1.25],
] as const;
/** Her section: half the beam and the height, from the rail to the keel. */
const RIB: readonly P2[] = [
  p(1.12, 1.62),
  p(1.14, 1.3),
  p(1.08, 0.92),
  p(0.9, 0.5),
  p(0.55, 0.18),
  p(0.1, 0),
];
/** A point of her side: `s` which side, `i` which plank, at station `k`. */
const skinAt = (k: number, i: number, s: number): V3 => {
  const [x, b, d] = LINES[k]!;
  const [z, y] = RIB[i]!;
  return v(x, y * d + (1 - d) * 0.4 * (1 - i / 5), s * z * b);
};

export const ship = piece({
  id: 'in_i002_ship',
  name: 'Boat, nearly done',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    hull: skin('tomato', 'Below the line'),
    side: skin('snow', 'Above it'),
    s: size('How big', 1, 0.6, 1.6, 0.05),
    px: size('The sluice, along', -3.25, -6, 6, 0.05),
    pz: size('The sluice, out', -4.05, -6, 6, 0.05),
    w: size('The room’s width', 10.6, 4, 14, 0.1),
    d: size('Its depth', 6.6, 3, 10, 0.1),
    x: size('Where she stands in it, along', 0.15, -5, 5, 0.05),
    z: size('And back', 1.45, -5, 5, 0.05),
  },
  build(o, m) {
    const k = o.s;
    m.at({ at: [o.px, 0, o.pz] }, () => {
      m.part(
        'teal',
        (t) => {
          drum(t, 0, 0, 0, 0.08, 0.26, 14, 0.02);
          pipe(t, [v(0, 0.05, 0), v(0, 0.72, 0), v(0, 0.86, -0.08), v(0, 0.88, -0.3)], 0.12, 10);
          pipe(t, [v(0, 0.88, -0.28), v(0, 0.88, -0.36)], 0.17, 12);
        },
        shiny,
      );
      m.solidRound(0, 0, 0.28, 1);
    });
    m.toy(
      {
        name: 'launch',
        kind: 'once',
        secs: 11,
        sound: 'bell',
        then: [
          ['water', 0.7],
          ['bubbles', 1.6],
          ['quack', 3.4],
          ['toot', 4.6],
          ['quack', 6.2, 4],
          ['glug', 9.2],
        ],
        says: [
          'She floats! …Has anybody got a towel?',
          'If she can’t get out to the sea, the sea can come in.',
          'Mind your sandwiches. Too late.',
          'Rub her side and she rings. Ding.',
          'She’s called after whoever asks.',
          'Four coats. One of them was somebody’s.',
        ],
      },
      () => {
        m.at({ scale: k }, () => hullOf(m, o.hull, o.side));
        m.at({ at: [o.px, 0, o.pz] }, () =>
          sluice(m, { w: o.w, d: o.d, x: -o.x - o.px, z: -o.z - o.pz, y: 0.52 }),
        );
      },
    );
    m.solid(-3.05 * k, 2.0 * k, -1.12 * k, 1.12 * k, 2.2);
    m.solid(2.0 * k, 3.0 * k, -0.6 * k, 0.6 * k, 2.2);
    m.place([-1.9 * k, 0, -1.2 * k - 0.45], 'work', 'work', 180);
    m.place([0.3 * k, 0, -1.2 * k - 0.45], 'work', 'work', 180);
  },
});

/** The sluice, and what comes in when it is opened: `o` the room as it lies from here, `y` deep. */
function sluice(m: RoomMaker, o: { w: number; d: number; x: number; z: number; y: number }): void {
  m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0.98, 0], rate: 0.8 }, () =>
    m.part(
      'tomato',
      (t) => {
        loop(t, 0, 1.0, 0, 0.19, 0.03, 18, 6);
      },
      shiny,
    ),
  );
  m.part('gold', (t) => rod(t, v(0, 0.84, 0), v(0, 1.0, 0), 0.03, 6), shiny);
  m.far(() => {
    const [W, D] = [o.w / 2, o.d / 2];
    m.cue({ after: 0.5, lasts: TIDE }, () => {
      m.move({ k: 'show', at: [0, 0, 0], flat: true }, () => {
        m.move({ k: 'bob', way: [0, o.y, 0], every: TIDE }, () => {
          m.part(
            'pool',
            (t) =>
              facing(
                t,
                [
                  v(o.x - W, 0.02, o.z - D),
                  v(o.x + W, 0.02, o.z - D),
                  v(o.x + W, 0.02, o.z + D),
                  v(o.x - W, 0.02, o.z + D),
                ],
                [0, 1, 0],
              ),
            { clear: true, gloss: 1, glow: 0.5, casts: false },
          );
          // Ripples, and who comes in on them.
          for (let i = 0; i < 7; i++)
            m.move({ k: 'bob', way: [0.5, 0, 0.2], every: 2.4 + 0.3 * i, phase: i / 7 }, () =>
              m.part(
                'ice',
                (t) => {
                  const [x, z] = [
                    o.x - W + 0.9 + (i * (2 * W - 2.4)) / 6,
                    o.z - D * 0.72 + ((i * 3) % 5) * D * 0.24,
                  ];
                  const q = Array.from({ length: 12 }, (_, k) =>
                    v(x + cos(k * 0.5236) * 0.42, 0.035, z + sin(k * 0.5236) * 0.09),
                  );
                  facing(t, q, [0, 1, 0]);
                },
                { ...flat, glow: 0.3 },
              ),
            );
          for (const [x, z, s, deg] of [
            [-1.9, -2.3, 1.7, 40],
            [-1.1, -2.0, 1.1, 48],
            [-0.55, -1.8, 0.9, 35],
            [2.2, -2.4, 1.3, -60],
          ] as const)
            m.move({ k: 'bob', way: [-0.9, 0.05, 0.25], every: 6.4 }, () =>
              m.move({ k: 'swing', axis: [0, 0, 1], at: [o.x + x, 0.1, o.z + z], by: 0.12, every: 1.1 }, () =>
                m.at({ at: [o.x + x, 0.0, o.z + z], deg, scale: s }, () => {
                  m.part(
                    'sunflower',
                    (t) => {
                      ball(t, 0, 0.09, 0.02, 0.125, 0.75, 11, 6);
                      ball(t, 0, 0.235, -0.05, 0.082, 0.95, 10, 6);
                      lathe(t, [p(0, 0.08), p(0.04, 0.11), p(0, 0.22)], 6, 0, 0.13);
                    },
                    shiny,
                  );
                  m.part('marigold', (t) => ball(t, 0, 0.222, -0.135, 0.036, 0.45, 8, 4), shiny);
                  m.part(
                    'ink',
                    (t) => {
                      for (const q of [-1, 1]) ball(t, q * 0.04, 0.262, -0.115, 0.013, 1.2, 5, 3);
                    },
                    shiny,
                  );
                }),
              ),
            );
          // Somebody's lunch box, gone to sea with a mouse and a sock for a sail.
          m.move({ k: 'bob', way: [1.5, 0.04, -0.3], every: 7.5 }, () =>
            m.at({ at: [o.x + 0.4, 0, o.z - 1.3], deg: 70, scale: 1.3 }, () => {
              m.part(
                'lagoon',
                (t) => {
                  bx(t, 0, -0.03, 0, 0.34, 0.16, 0.5, 0.03);
                },
                shiny,
              );
              m.part('oak', (t) => rod(t, v(0, 0.1, 0.02), v(0, 0.72, 0.02), 0.015, 5));
              m.part('snow', (t) => facing2(t, [v(0, 0.7, 0.02), v(0, 0.3, 0.02), v(0.02, 0.32, 0.34)]));
              m.part('tomato', (t) =>
                facing2(
                  t,
                  [v(0, 0.46, 0.02), v(0, 0.38, 0.02), v(0.02, 0.36, 0.26), v(0.015, 0.42, 0.2)].slice(0, 3),
                ),
              );
              m.part('mist', (t) => {
                egg(t, 0, 0.2, -0.12, 0.08, 0.1, 0.08, 9, 5);
                ball(t, 0, 0.33, -0.14, 0.065, 0.95, 9, 5);
                for (const q of [-1, 1]) ball(t, q * 0.055, 0.39, -0.13, 0.042, 1, 7, 4);
              });
              m.part(
                'ink',
                (t) => {
                  for (const q of [-1, 1]) ball(t, q * 0.026, 0.345, -0.2, 0.01, 1.2, 5, 3);
                },
                shiny,
              );
            }),
          );
        });
      });
    });
  });
}

/** How long the tide takes, in and out; everything that floats goes with it. */
const TIDE = 9.5;
const afloat = (m: RoomMaker, y: number, make: () => void): void =>
  m.cue({ after: 0.5, lasts: TIDE }, () => m.move({ k: 'bob', way: [0, y, 0], every: TIDE }, make));

function hullOf(m: RoomMaker, hull: string, side: string): void {
  const up = 0.34;
  {
    const hers = () =>
      m.at({ at: [0, up, 0] }, () => {
        // Plank by plank; a few by the stern aren't on yet.
        const colours = ['navy', side, side, hull, hull] as const;
        for (let i = 0; i < 5; i++)
          m.part(
            colours[i]!,
            (t) => {
              for (let k = 0; k + 1 < LINES.length; k++)
                for (const s of SIDES) {
                  if (s < 0 && k < 3 && (i === 1 || i === 2) && k >= (i === 1 ? 1 : 0)) continue;
                  const q = [
                    skinAt(k, i, s),
                    skinAt(k + 1, i, s),
                    skinAt(k + 1, i + 1, s),
                    skinAt(k, i + 1, s),
                  ];
                  facing(t, q, [0, -0.35, s]);
                  facing(t, q, [0, 0.35, -s]);
                }
            },
            { gloss: 0.8, crease: 34 },
          );
        m.part(
          'larch',
          (t) => {
            // Ribs, seen where the planks are missing; the stern board; the deck, and a wheelhouse.
            for (const k of [0, 1, 2, 3]) {
              for (const x of k === 3 ? [0] : [0, 0.45]) {
                const at = (i: number): V3 => {
                  const [a, b] = [skinAt(k, i, -1), skinAt(Math.min(k + 1, 8), i, -1)];
                  return v(a[0] + (b[0] - a[0]) * x + 0.03, a[1], (a[2] + (b[2] - a[2]) * x) * 0.965);
                };
                pipe(t, [at(0), at(1), at(2), at(3), at(4)], 0.05, 5);
              }
            }
          },
          satin,
        );
        m.at({ at: [-3.0, 0, 0], deg: 90 }, () =>
          m.part(
            'larch',
            (t) =>
              board(
                t,
                RIB.map(([z, y]) => p(z * 0.72, y * 0.92)).concat(
                  [...RIB].reverse().map(([z, y]) => p(-z * 0.72, y * 0.92)),
                ),
                -0.03,
                0.06,
                0.01,
              ),
            satin,
          ),
        );
        m.part(
          'honey',
          (t) => {
            for (let k = 0; k + 1 < LINES.length; k++) {
              const [a, b] = [LINES[k]!, LINES[k + 1]!];
              facing(
                t,
                [
                  v(a[0], 1.4 * a[2], -1.1 * a[1]),
                  v(b[0], 1.4 * b[2], -1.1 * b[1]),
                  v(b[0], 1.4 * b[2], 1.1 * b[1]),
                  v(a[0], 1.4 * a[2], 1.1 * a[1]),
                ],
                [0, 1, 0],
              );
            }
          },
          satin,
        );
        m.part(
          'sunflower',
          (t) => {
            for (const s of SIDES)
              pipe(
                t,
                LINES.map((_, k) => skinAt(k, 0, s)),
                0.065,
                6,
              );
          },
          satin,
        );
        // The wheelhouse, its lamps on.
        m.part('snow', (t) => bx(t, -0.75, 1.38, 0, 1.5, 0.98, 1.3, 0.05), satin);
        m.part(hull, (t) => bx(t, -0.75, 2.34, 0, 1.8, 0.12, 1.6, 0.05), satin);
        m.part(
          'screen',
          (t) => {
            for (const x of [-1.2, -0.75, -0.3]) box(t, x - 0.16, x + 0.16, 1.78, 2.14, -0.665, -0.645);
          },
          { glow: 0.35, gloss: 1 },
        );
        m.part('navy', (t) => rod(t, v(0.75, 1.4, 0), v(0.75, 3.1, 0), 0.06, 7));
        m.part('snow', (t) => {
          facing2(t, [v(0.68, 1.72, 0), v(0.68, 3.0, 0), v(-0.0, 2.6, 0.02), v(0.1, 1.95, 0.02)]);
        });
        m.part('tomato', (t) => board(t, star(5, 0.17, 0.075, 0.42, 2.32), -0.03, 0.05, 0.01), satin);
        m.move({ k: 'swing', axis: [0, 0, 1], at: [1.75, 2.35, 0], by: 0.7, every: 0.65 }, () => {
          m.part(
            'gold',
            (t) =>
              lathe(
                t,
                [p(0, 2.32), p(0.08, 2.3), p(0.1, 2.14), p(0.17, 2.04), p(0.15, 2.04), p(0, 2.12)],
                12,
                1.75,
                0,
              ),
            shiny,
          );
          m.part('iron', (t) => ball(t, 1.75, 2.03, 0, 0.04, 1, 6, 4), shiny);
        });
        m.part(
          'gold',
          (t) => {
            pipe(t, bend([1.55, 1.42, 0], [1.55, 2.5, 0], [1.75, 2.4, 0], 5), 0.035, 6);
          },
          shiny,
        );
        fittings();
        // (He goes where she goes.)
        m.at({ at: [1.82, 1.49, -0.08], deg: 16, scale: 0.7576 }, () => captain.build({}, m));
      });
    afloat(m, 0.36, () =>
      m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.6, 0], by: 0.035, every: TIDE / 4 }, hers),
    );
  }
  // Two portholes; the anchor; and a face, because she had a place for one.
  function fittings(): void {
    for (const x of [0.55, 1.35]) {
      const z = x < 1 ? -1.13 : -1.02;
      m.part('gold', (t) => loop(t, x, 1.18, z, 0.17, 0.035, 16, 5), shiny);
      m.part('ice', (t) => plate(t, x, 1.18, z + 0.01, 0.16, 0.02, 14), { glow: 0.3, gloss: 1 });
    }
    m.at({ at: [2.18, 1.12, -0.77], deg: -34 }, () => {
      m.part('snow', (t) => egg(t, 0, 0, 0, 0.13, 0.15, 0.03, 10, 5), shiny);
      m.part('ink', (t) => ball(t, 0.04, -0.01, -0.035, 0.05, 1.2, 8, 4), shiny);
      smile(m, 0.2, -0.24, 0.02, 0.26, 0.018);
    });
  }
  m.lamp([-0.75, 2.0 + up, -0.95], 'bulb', 0.7, 3.2);
  // The blocks she sits on.
  m.part(
    'oak',
    (t) => {
      for (const x of [-2.1, -0.2, 1.6]) {
        bx(t, x, 0, 0, 0.3, 0.36, 1.5, 0.03);
        for (const s of SIDES) rod(t, v(x, 0, s * 1.35), v(x, 1.05, s * 0.95), 0.06, 6);
      }
    },
    matt,
  );
}

/** The captain. He came with the wood. */
export const captain = piece({
  id: 'in_i002_captain',
  name: 'Captain',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: {},
  build(_o, m) {
    m.toy(
      {
        name: 'captain',
        kind: 'once',
        secs: 2.4,
        sound: 'honk',
        says: [
          '“Hard to port!” We’re indoors, Captain.',
          '“Is that the way out?” Don’t ask, Captain.',
          'He’s been ready since March.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.07, 0], every: 0.5 }, () =>
          m.at({ scale: 1.35 }, () =>
            bird(m, {
              c: 'snow',
              wing: 'steel',
              beak: 'marigold',
              tailC: 'coal',
              legs: 0.13,
              neck: 0.05,
              head: () => {
                m.part(
                  'navy',
                  (t) => {
                    drum(t, 0, 0, 0.06, 0.12, 0.09, 12, 0.01);
                    drum(t, 0, 0, 0.11, 0.17, 0.125, 12, 0.02);
                    egg(t, 0, 0.07, -0.09, 0.075, 0.012, 0.05, 8, 3);
                  },
                  satin,
                );
                m.part('gold', (t) => plate(t, 0, 0.13, -0.115, 0.03, 0.02, 8), shiny);
              },
            }),
          ),
        ),
    );
  },
});

/** For when she goes in. It has been on its string a while. */
export const bottle = piece({
  id: 'in_i002_bottle',
  name: 'Champagne on a string',
  shelf: 'fun',
  zero: 'ceiling',
  params: { drop: size('Drop', 1.9, 0.6, 3, 0.1) },
  build(o, m) {
    const y = -o.drop;
    m.toy(
      {
        name: 'champagne',
        kind: 'once',
        secs: 3.2,
        sound: 'clunk',
        says: ['Bonk. It’s tougher than it looks.', 'I name this wall… wall.', 'Not yet! She isn’t painted!'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.42, every: 1.6 }, () => {
          m.part('linen', (t) => rod(t, v(0, 0, 0), v(0, y + 0.3, 0), 0.014, 4));
          m.at({ at: [0, y, 0], tip: 38 }, () => {
            m.part(
              'leaf-',
              (t) =>
                lathe(
                  t,
                  [
                    p(0, -0.42),
                    p(0.13, -0.42),
                    p(0.14, -0.38),
                    p(0.14, -0.02),
                    p(0.05, 0.16),
                    p(0.045, 0.22),
                  ],
                  12,
                ),
              shiny,
            );
            m.part(
              'gold',
              (t) => lathe(t, [p(0.052, 0.12), p(0.06, 0.3), p(0.07, 0.36), p(0, 0.39)], 10),
              shiny,
            );
            m.part(
              'cream',
              (t) => lathe(t, [p(0.143, -0.32), p(0.146, -0.3), p(0.146, -0.12), p(0.143, -0.1)], 12),
              matt,
            );
          });
        }),
    );
  },
});

/** A plan of hers on an easel: here is the boat, here is the door. Oh. */
export const plan = piece({
  id: 'in_i002_plan',
  name: 'The plan',
  shelf: 'work',
  zero: 'middle',
  params: {},
  build(_o, m) {
    m.part('larch', (t) => {
      for (const s of SIDES) rod(t, v(s * 0.55, 0, -0.1), v(s * 0.3, 1.75, 0.06), 0.032, 6);
      rod(t, v(0, 0, 0.5), v(0, 1.7, 0.08), 0.032, 6);
      bx(t, 0, 0.66, -0.1, 1.3, 0.05, 0.12, 0.012);
    });
    m.at({ at: [0, 0.71, -0.06], lean: 6 }, () => {
      m.part('blue', (t) => bx(t, 0, 0, 0, 1.35, 0.92, 0.03, 0.01), matt);
      m.part(
        'snow',
        (t) => {
          const f = -0.018;
          // The boat from the front, wide; the door beside it, not.
          board(
            t,
            [p(0.55, 0.62), p(-0.15, 0.62), p(-0.05, 0.32), p(0.1, 0.2), p(0.3, 0.2), p(0.45, 0.32)],
            f,
            0.004,
          );
          for (const [x0, x1, y0, y1] of [
            [-0.55, -0.52, 0.18, 0.6],
            [-0.33, -0.3, 0.18, 0.6],
            [-0.55, -0.3, 0.58, 0.61],
          ] as const)
            box(t, x0, x1, y0, y1, f - 0.004, f);
          for (const [x0, x1] of [
            [-0.55, -0.3],
            [-0.15, 0.55],
          ] as const) {
            chip(t, (x0 + x1) / 2, 0.1, f, x1 - x0, 0.014);
            for (const x of [x0, x1]) chip(t, x, 0.07, f, 0.014, 0.075);
          }
        },
        flat,
      );
      m.toy(
        {
          name: 'plan',
          kind: 'once',
          secs: 3,
          sound: 'scratch',
          says: [
            'Boat: two metres thirty. Door: two metres. …Kettle’s on!',
            'We’ll think of something. We’ll think of a hammer.',
            'Nobody’s told him. He’s so happy.',
          ],
        },
        () => {
          m.part(
            'tomato',
            (t) => {
              loop(t, -0.42, 0.4, -0.03, 0.27, 0.014, 18, 4);
            },
            flat,
          );
          m.move({ k: 'swing', axis: [0, 0, 1], at: [-0.42, 0.82, 0], by: 0.3, every: 0.5 }, () =>
            m.part(
              'sunflower',
              (t) => {
                rod(t, v(-0.42, 0.88, -0.05), v(-0.42, 1.08, -0.05), 0.032, 6);
                ball(t, -0.42, 0.81, -0.05, 0.036, 1, 7, 4);
              },
              lit,
            ),
          );
        },
      );
    });
    m.place([0.2, 0, -1.0], 'watch', 'stand', 180);
  },
});

/** Glue. The brush is stuck in it, the stool is stuck to it, and it has been for a walk up the wall. */
export const glue = piece({
  id: 'in_i002_glue',
  name: 'Glue',
  shelf: 'work',
  zero: 'middle',
  params: {},
  build(_o, m) {
    m.part('larch', (t) => {
      drum(t, 0, 0, 0.42, 0.5, 0.42, 14, 0.02);
      for (const [x, z] of [
        [-0.26, -0.2],
        [0.26, -0.2],
        [0, 0.3],
      ] as const)
        rod(t, v(x, 0.44, z), v(x * 1.35, 0, z * 1.35), 0.04, 6);
    });
    m.part(
      'metal',
      (t) => lathe(t, [p(0, 0.5), p(0.27, 0.5), p(0.3, 0.92), p(0.27, 0.92), p(0, 0.8)], 14),
      shiny,
    );
    m.part(
      'butter',
      (t) => {
        egg(t, 0, 0.9, 0, 0.28, 0.07, 0.28, 12, 5);
        for (const [x, z, l] of [
          [0.2, -0.22, 0.5],
          [-0.05, -0.3, 0.72],
          [-0.25, -0.17, 0.4],
          [0.3, 0.02, 0.62],
        ] as const)
          pipe(
            t,
            [v(x, 0.92, z), v(x * 1.07, 0.9 - l * 0.7, z * 1.07), v(x * 1.08, 0.9 - l, z * 1.08)],
            [0.055, 0.035, 0.055],
            6,
          );
        splat(t, 0.1, 0.01, -0.2, 0.62, 3);
      },
      shiny,
    );
    m.toy(
      {
        name: 'glue brush',
        kind: 'once',
        secs: 2.6,
        sound: 'boing',
        says: ['Nnngh. Nnnnngh. No.', 'It lets go on Thursdays.', 'Boinnnng.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.85, 0], by: 0.24, every: 0.4 }, () => {
          m.part(
            'tomato',
            (t) => pipe(t, [v(0, 0.9, 0), v(0.1, 1.2, 0), v(0.24, 1.62, 0)], [0.045, 0.04, 0.05], 7),
            satin,
          );
          m.part(
            'butter',
            (t) => {
              for (const s of [-0.12, 0.1])
                pipe(t, bend([0.08, 1.12, 0], [s, 1.05, 0], [s * 1.6, 0.94, 0], 4), 0.02, 5);
            },
            shiny,
          );
        }),
    );
  },
});

/** Boot marks in glue, straight up the wall, and the boots. */
export const climber = piece({
  id: 'in_i002_climber',
  name: 'Steps up the wall',
  shelf: 'walls',
  zero: 'wall',
  params: { n: count('Steps', 6, 2, 10) },
  build(o, m) {
    m.part(
      'butter',
      (t) => {
        for (let i = 0; i < o.n; i++) {
          const [x, y] = [(i % 2 ? 0.13 : -0.13) + i * 0.05, i * 0.33];
          board(t, round(10, 0.085, x, y + 0.13, 1.35), -0.012, 0.012);
          board(t, round(8, 0.06, x, y - 0.05), -0.012, 0.012);
        }
      },
      { gloss: 0.9, casts: false },
    );
    const y = o.n * 0.33;
    m.toy(
      {
        name: 'boots',
        kind: 'once',
        secs: 2,
        sound: 'squeak',
        says: [
          'He got as far as there. Then it was home time.',
          'Mind the glue, we said.',
          'Socks. He walked home in socks.',
        ],
      },
      () => {
        for (const s of SIDES)
          m.move(
            { k: 'swing', axis: [0, 0, 1], at: [o.n * 0.05 + s * 0.15, y, 0], by: 0.12 * s, every: 0.5 },
            () =>
              m.at({ at: [o.n * 0.05 + s * 0.15, y + 0.04, 0], lean: -90 }, () => {
                m.part(
                  'navy',
                  (t) => {
                    pipe(t, [v(0, -0.0, 0), v(0, 0.36, 0.01)], [0.09, 0.105], 8);
                    egg(t, 0, 0.065, -0.1, 0.09, 0.075, 0.15, 8, 5);
                  },
                  satin,
                );
                m.part('sunflower', (t) => lathe(t, [p(0.105, 0.31), p(0.118, 0.37), p(0, 0.35)], 8), satin);
              }),
          );
      },
    );
  },
});

/** Curls of shaving on the floor. */
export const curls = piece({
  id: 'in_i002_curls',
  name: 'Shavings',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: {
    w: size('Width', 1.6, 0.5, 4, 0.1),
    n: count('How many', 9, 2, 20),
    seed: count('Whose', 1, 1, 9),
  },
  build(o, m) {
    m.part(
      'honey',
      (t) => {
        for (let i = 0; i < o.n; i++) {
          const [x, z] = [(speck(i, o.seed) - 0.5) * o.w, (speck(i, o.seed + 9) - 0.5) * o.w * 0.6];
          const a = speck(i, o.seed + 3) * 6.28;
          const r = 0.05 + speck(i, o.seed + 6) * 0.05;
          const turn: V3[] = Array.from({ length: 9 }, (_, k) => {
            const q = r * (1 - k * 0.06);
            return v(cos(k * 0.95) * q, r + sin(k * 0.95) * q, 0);
          });
          for (let k = 0; k + 1 < turn.length; k++) {
            const at = (j: number, s: number): V3 => {
              const [u, y] = [turn[j]![0], turn[j]![1]];
              return v(x + u * cos(a) - s * 0.05 * sin(a), y, z + u * sin(a) + s * 0.05 * cos(a));
            };
            facing2(t, [at(k, -1), at(k + 1, -1), at(k + 1, 1), at(k, 1)]);
          }
        }
      },
      { gloss: 0.2, crease: 80 },
    );
  },
});

/** A tape measure, let out right across the door. */
export const tape = piece({
  id: 'in_i002_tape',
  name: 'Tape measure',
  shelf: 'work',
  zero: 'middle',
  solid: 'none',
  params: { l: size('Length', 2, 0.6, 4, 0.1) },
  build(o, m) {
    m.part('sunflower', (t) => mat(t, -o.l / 2, o.l / 2, -0.055, 0.055, 0.012), flat);
    m.part(
      'ink',
      (t) => {
        const n = Math.round(o.l / 0.1);
        for (let i = 1; i < n; i++)
          mat(t, -o.l / 2 + i * 0.1 - 0.008, -o.l / 2 + i * 0.1 + 0.008, i % 5 ? 0 : -0.045, 0.055, 0.015);
      },
      flat,
    );
    m.part('tomato', (t) => bx(t, o.l / 2 + 0.08, 0, 0, 0.2, 0.2, 0.16, 0.05), shiny);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I002',
  name: 'Boat builder',
  w: 10.8,
  d: 6.8,
  h: 3.9,
  floor: 'boards',
  dim: 0.3,
  paper: 'planks',
  paint: {
    floor: 'butter',
    floor2: 'birch',
    wall: 'lagoon',
    wall2: 'lagoon',
    trim: 'snow',
    wood: 'larch',
    one: 'navy',
    two: 'tomato',
    three: 'sunflower',
  },
  says: [
    'Isn’t she lovely? Can’t wait to get her outside.',
    'The door? What about the door?',
    'Pass the other hammer. No, the other other one.',
    'She’s not stuck. She’s staying.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -1.4, w: 2, h: 2.5, c: 'navy' },
    { kind: 'window', wall: 'front', along: 2.6, w: 2.6, h: 1.5, up: 1.1 },
    { kind: 'window', wall: 'back', along: -4.1, w: 1.7, h: 1.5, up: 1.6, top: 'round' },
    { kind: 'window', wall: 'back', along: 4.2, w: 1.7, h: 1.5, up: 1.6, top: 'round' },
    { kind: 'window', wall: 'left', along: -2.1, w: 1.5, h: 1.5, up: 1.3, top: 'round' },
    { kind: 'window', wall: 'right', along: 0, w: 1.6, h: 1.4, up: 1.1 },
  ],
  pieces: [
    { p: 'in_i002_ship', at: [0.15, 0, 1.45], o: { s: 1.32 } },
    { p: 'in_i002_bottle', at: [4.75, 0, 0.3], o: { drop: 1.7 } },
    { p: 'in_i002_plan', at: [-4.1, 0, -1.25], deg: -28 },
    { p: 'in_i002_glue', at: [3.35, 0, -1.75] },
    { p: 'in_i002_climber', wall: ['left', -0.35, 0.35], o: { n: 6 } },
    { p: 'in_i002_curls', at: [0.6, 0, -0.95], o: { w: 2.6, n: 14, seed: 2 } },
    { p: 'in_i002_curls', at: [-3.9, 0, 0.6], o: { w: 1.4, n: 6, seed: 5 } },
    { p: 'in_i002_tape', at: [-1.4, 0, -2.45], o: { l: 2 } },
    { p: 'in_vat', at: [4.75, 0, -2.4], o: { r: 0.4, h: 0.62, skin: 'navy', of: 'tomato' } },
    { p: 'in_flag', wall: ['back', -3.2, 3.25], o: { w: 4 } },
    { p: 'in_flag', wall: ['left', 0, 3.2], o: { w: 5.6 } },
    { p: 'in_pendant', at: [-3.6, 0, -0.5], o: { skin: 'sunflower', drop: 1.2, kind: 'ball' } },
    { p: 'in_pendant', at: [3.9, 0, -0.9], o: { skin: 'sunflower', drop: 1.1, kind: 'ball' } },
    { p: 'in_doormat', at: [-1.4, 0, -3.0], o: { w: 1.6 } },
  ],
};
export default room;
