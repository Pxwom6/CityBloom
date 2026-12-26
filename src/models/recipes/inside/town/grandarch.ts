import { piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  drum,
  facing,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  star,
  v,
  type P2,
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import {
  TAU,
  arc,
  around,
  bx,
  chip,
  egg,
  facing2,
  flat,
  folk,
  lit,
  matt,
  ring,
  rod,
  sag,
  satin,
  shiny,
} from './_out';

/** The room at the top of the arch: the Museum of Rings. It has got every ring there is but one. */

/** A hoop, lying flat or standing up. */
const hoop = (
  t: Tris,
  x: number,
  y: number,
  z: number,
  r: number,
  thick: number,
  n = 24,
  way: 'flat' | 'up' = 'up',
): void =>
  pipe(
    t,
    Array.from({ length: n + 1 }, (_, i) => {
      const [c, s] = [cos((i / n) * TAU) * r, sin((i / n) * TAU) * r];
      return way === 'up' ? v(x + c, y + s, z) : v(x + c, y, z + s);
    }),
    thick,
    7,
  );

type Thing = 'doughnut' | 'planet' | 'phone' | 'tree' | 'ring' | 'bell' | 'bath' | 'none';

const THINGS: Record<
  Exclude<Thing, 'none'>,
  {
    name: string;
    sound: 'pop' | 'whirr' | 'ring' | 'creak' | 'chime' | 'bell' | 'bubbles';
    says: string[];
    make: (m: RoomMaker) => void;
  }
> = {
  doughnut: {
    name: 'doughnut',
    sound: 'pop',
    says: [
      'Ring, sugar. About Thursday.',
      'Do not eat. (Somebody has.)',
      'The bite was there when we got it. That’s what we’re saying.',
    ],
    make: (m) => {
      m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.6, every: 2 }, () => {
        const n = 20;
        const q = (r: number, thick: number, y: number, t: Tris) =>
          pipe(
            t,
            Array.from({ length: n - 2 }, (_, i) =>
              v(cos(((i + 2.4) / n) * TAU) * r, y + sin(((i + 2.4) / n) * TAU) * r, 0),
            ),
            thick,
            10,
          );
        m.part('crust', (t) => q(0.19, 0.095, 0.3, t), satin);
        m.part(
          'icing',
          (t) => {
            pipe(
              t,
              Array.from({ length: n - 2 }, (_, i) =>
                v(cos(((i + 2.4) / n) * TAU) * 0.19, 0.3 + sin(((i + 2.4) / n) * TAU) * 0.19, -0.025),
              ),
              0.09,
              9,
            );
          },
          shiny,
        );
        for (const [j, c] of (['lagoon', 'sunflower', 'tomato'] as const).entries())
          m.part(
            c,
            (t) => {
              for (let i = j; i < 18; i += 3) {
                const a = ((i + 3) / 21) * TAU;
                const r = 0.19 + ((i * 7) % 5) * 0.018 - 0.036;
                rod(
                  t,
                  v(cos(a) * r, 0.3 + sin(a) * r, -0.112),
                  v(cos(a) * r + 0.02 * cos(i), 0.3 + sin(a) * r + 0.02 * sin(i), -0.114),
                  0.009,
                  4,
                );
              }
            },
            matt,
          );
      });
    },
  },
  planet: {
    name: 'planet',
    sound: 'whirr',
    says: [
      'Ring, planet. On loan. They want it back by Friday.',
      'Please don’t touch. It’s cold, and it’s nine hours round.',
      'Somebody’s been washing up on it.',
    ],
    make: (m) => {
      m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.36, 0], by: 0.12, every: 2.6 }, () =>
        m.at({ at: [0, 0.36, 0], tip: 18, lean: 12 }, () => {
          m.part('honey', (t) => ball(t, 0, 0, 0, 0.19, 1, 18, 11), satin);
          m.part(
            'marigold',
            (t) => {
              for (const [y, h] of [
                [0.06, 0.03],
                [-0.07, 0.04],
              ] as const)
                lathe(
                  t,
                  [
                    p(Math.sqrt(0.0366 - y * y) + 0.001, y - h / 2),
                    p(Math.sqrt(0.0366 - y * y) + 0.004, y),
                    p(Math.sqrt(0.0366 - y * y) + 0.001, y + h / 2),
                  ],
                  18,
                );
            },
            satin,
          );
          m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.12 }, () => {
            for (const [r0, r1, c] of [
              [0.24, 0.29, 'blush'],
              [0.3, 0.35, 'lilac'],
              [0.36, 0.38, 'coral'],
            ] as const)
              m.part(
                c,
                (t) => {
                  ring(t, 0, 0.004, 0, r0, r1, 26);
                  ring(t, 0, -0.004, 0, r1, r0, 26);
                },
                satin,
              );
            // One moon, sat on the ring, having a rest.
            m.part('snow', (t) => ball(t, 0.33, 0.04, 0.05, 0.035, 1, 7, 5), satin);
          });
        }),
      );
    },
  },
  phone: {
    name: 'telephone',
    sound: 'ring',
    says: [
      'Ring ring! …That’s it. That’s the exhibit.',
      'It’s been ringing since 1954. We can’t reach.',
      '“Hello? Museum of Rings.” It’s them again. They want their planet.',
    ],
    make: (m) => {
      m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.05, 0], by: 0.07, every: 0.14 }, () => {
        m.part(
          'tomato',
          (t) => {
            lathe(t, [p(0.24, 0.02), p(0.23, 0.08), p(0.12, 0.26), p(0, 0.27)], 4);
            soft(t, -0.23, 0.23, 0, 0.06, -0.17, 0.17, 0.025);
          },
          shiny,
        );
        m.part(
          'snow',
          (t) => {
            m0(t);
          },
          satin,
        );
        m.part(
          'gold',
          (t) => {
            for (const s of [-1, 1]) rod(t, v(s * 0.1, 0.24, 0.02), v(s * 0.1, 0.33, 0.02), 0.018, 5);
          },
          shiny,
        );
        m.move({ k: 'bob', way: [0, 0.05, 0], every: 0.16 }, () =>
          m.part(
            'tomato',
            (t) => {
              pipe(t, bend([-0.22, 0.32, 0.02], [0, 0.46, 0.02], [0.22, 0.32, 0.02], 6), 0.036, 7);
              for (const s of [-1, 1])
                lathe(t, [p(0.055, 0.27), p(0.06, 0.32), p(0, 0.37)], 10, s * 0.23, 0.02);
            },
            shiny,
          ),
        );
      });
    },
  },
  tree: {
    name: 'tree',
    sound: 'creak',
    says: [
      'Rings, tree, 203 of. We counted. Twice. Brian’s still counting.',
      'The thick one was a wet summer. The thin one was a sulk.',
      'It’s older than the arch, and it’s better at it.',
    ],
    make: (m) => {
      m.at({ at: [0, 0.28, 0], lean: 14 }, () => {
        const wob = (r: number, i: number) => r * (1 + sin(i * 2.1) * 0.035);
        const loop = (r: number, z: number) =>
          Array.from({ length: 22 }, (_, i) =>
            v(cos((i / 22) * TAU) * wob(r, i), sin((i / 22) * TAU) * wob(r, i), z),
          );
        m.part(
          'bark',
          (t) => {
            const [a, b] = [loop(0.29, -0.08), loop(0.29, 0.08)];
            for (let i = 0; i < 22; i++) facing2(t, [a[i]!, a[(i + 1) % 22]!, b[(i + 1) % 22]!, b[i]!]);
          },
          matt,
        );
        m.part('birch', (t) => facing(t, loop(0.285, -0.081), [0, 0, -1]), flat);
        m.part(
          'oak',
          (t) => {
            for (const r of [0.245, 0.2, 0.17, 0.12, 0.08])
              pipe(t, [...loop(r, -0.084), loop(r, -0.084)[0]!], 0.008, 3);
            board(t, round(8, 0.03), -0.088, 0.006);
          },
          flat,
        );
      });
      // It still thinks it is a tree.
      m.move({ k: 'swing', axis: [0, 0, 1], at: [0.08, 0.55, 0], by: 0.3, every: 1.1 }, () => {
        m.part(
          'leaf',
          (t) => {
            rod(t, v(0.08, 0.53, 0), v(0.1, 0.68, 0), 0.01, 4);
            for (const s of [-1, 1])
              facing2(t, [
                v(0.1, 0.66, 0),
                v(0.1 + s * 0.05, 0.73, -0.02),
                v(0.1 + s * 0.14, 0.73, 0),
                v(0.1 + s * 0.06, 0.67, 0.02),
              ]);
          },
          satin,
        );
      });
    },
  },
  ring: {
    name: 'diamond ring',
    sound: 'chime',
    says: [
      'Ring, engagement. She said yes. Then she said, “Is that a museum label?”',
      'Please breathe the other way.',
      'It’s real. The finger wasn’t.',
    ],
    make: (m) => {
      m.part('plum', (t) => soft(t, -0.24, 0.24, 0, 0.13, -0.2, 0.2, 0.06), matt);
      m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.1 }, () => {
        m.part('gold', (t) => hoop(t, 0, 0.27, 0, 0.15, 0.024, 22), shiny);
        m.part('ice', (t) => lathe(t, [p(0, 0.41), p(0.12, 0.52), p(0.085, 0.58), p(0, 0.585)], 8), {
          gloss: 1,
          glow: 0.35,
          crease: 0,
        });
      });
      for (let i = 0; i < 4; i++)
        m.move(
          {
            k: 'flicker',
            at: [cos(i * 1.7) * 0.2, 0.55 + (i % 2) * 0.1, -0.1],
            by: 0.95,
            rate: 0.7 + i * 0.13,
          },
          () =>
            m.part(
              'snow',
              (t) => board(t, star(4, 0.06, 0.012, cos(i * 1.7) * 0.2, 0.55 + (i % 2) * 0.12), -0.12, 0.004),
              lit,
            ),
        );
    },
  },
  bell: {
    name: 'bell',
    sound: 'bell',
    says: [
      'Bong. Does it, though? It rings. It’s in.',
      'There was a vote. The bell got the bell’s vote.',
      'The committee is very sorry about the noise.',
    ],
    make: (m) => {
      m.part(
        'walnut',
        (t) => {
          for (const s of [-1, 1]) rod(t, v(s * 0.24, 0, 0), v(s * 0.2, 0.58, 0), 0.022, 5);
          rod(t, v(-0.22, 0.57, 0), v(0.22, 0.57, 0), 0.026, 6);
        },
        satin,
      );
      m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.57, 0], by: 0.5, every: 0.8 }, () => {
        m.part(
          'gold',
          (t) => lathe(t, [p(0.17, 0.12), p(0.13, 0.22), p(0.1, 0.38), p(0.06, 0.46), p(0, 0.47)], 16),
          shiny,
        );
        m.part('ink', (t) => ball(t, 0, 0.12, 0, 0.04, 1, 7, 5), satin);
        m.part('gold', (t) => rod(t, v(0, 0.46, 0), v(0, 0.57, 0), 0.02, 5), shiny);
      });
    },
  },
  bath: {
    name: 'ring round the bath',
    sound: 'bubbles',
    says: [
      'Ring, bath. Given by a Mr Badger.',
      'We’ve asked him not to give us any more.',
      'It took nine years. He’s very proud.',
    ],
    make: (m) => {
      m.part(
        'snow',
        (t) => {
          for (let i = 0; i < 20; i++) {
            const q = (k: number, y: number, r: number): V3 => [
              cos((k / 20) * TAU) * 0.3 * r,
              y,
              sin((k / 20) * TAU) * 0.2 * r,
            ];
            for (const [y0, r0, y1, r1] of [
              [0.06, 0.7, 0.14, 0.95],
              [0.14, 0.95, 0.32, 1.06],
              [0.32, 1.06, 0.34, 1.16],
              [0.34, 1.16, 0.33, 1.0],
              [0.33, 1.0, 0.1, 0.75],
            ] as const)
              facing2(t, [q(i, y0, r0), q(i + 1, y0, r0), q(i + 1, y1, r1), q(i, y1, r1)]);
          }
        },
        shiny,
      );
      m.part(
        'gold',
        (t) => {
          for (const x of [-0.19, 0.19]) for (const z of [-0.1, 0.1]) ball(t, x, 0.04, z, 0.045, 1, 6, 4);
          pipe(t, [v(0.27, 0.34, 0), v(0.27, 0.45, 0), v(0.19, 0.45, 0), v(0.18, 0.4, 0)], 0.016, 5);
        },
        shiny,
      );
      // There it is.
      m.part(
        'olive',
        (t) =>
          pipe(
            t,
            Array.from({ length: 21 }, (_, i) =>
              v(cos((i / 20) * TAU) * 0.285, 0.25 + sin(i * 1.9) * 0.005, sin((i / 20) * TAU) * 0.19),
            ),
            0.016,
            4,
          ),
        matt,
      );
      m.move({ k: 'bob', way: [0.12, 0.02, 0], every: 1.8 }, () => {
        m.part(
          'sunflower',
          (t) => {
            egg(t, -0.08, 0.17, 0, 0.055, 0.04, 0.045, 8, 5);
            ball(t, -0.115, 0.23, 0, 0.035, 1, 7, 4);
          },
          satin,
        );
      });
    },
  },
};
/** The dial, on the slope of the telephone. */
function m0(t: Tris): void {
  const at = (r: number, a: number): V3 => {
    const y = 0.155 + sin(a) * r * 0.86;
    return [cos(a) * r, y, -0.148 + sin(a) * r * 0.55];
  };
  facing(
    t,
    Array.from({ length: 16 }, (_, i) => at(0.095, (i / 16) * TAU)),
    [0, 0.4, -1],
  );
}

/** A case: a plinth, a cushion of light, a glass over it, and a brass plate with a drawing of what it is. */
export const exhibit = piece({
  id: 'in_grandarch_case',
  name: 'Museum case with a ring in it',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    what: {
      kind: 'pick',
      name: 'What is in it',
      of: ['doughnut', 'planet', 'phone', 'tree', 'ring', 'bell', 'bath', 'none'],
      def: 'doughnut',
    },
    h: size('How high', 0.86, 0.4, 1.3, 0.02),
    skin: skin('ivory'),
  },
  build(o, m) {
    const h = o.h;
    const what: Thing = o.what;
    m.part(
      o.skin,
      (t) => {
        bx(t, 0, 0, 0, 0.78, 0.09, 0.78, 0.015);
        bx(t, 0, 0.09, 0, 0.66, h - 0.17, 0.66, 0.015);
        bx(t, 0, h - 0.08, 0, 0.78, 0.08, 0.78, 0.015);
      },
      satin,
    );
    m.part('verdigris', (t) => chip(t, 0, 0.17, -0.335, 0.5, h - 0.34), satin);
    m.part(
      'gold',
      (t) => {
        const y = h * 0.5;
        hoop(t, 0, y, -0.345, 0.12, 0.018, 18);
      },
      shiny,
    );
    const glass = () =>
      m.part(
        'ice',
        (t) => {
          const [k, y0, y1] = [0.34, h, h + 0.84];
          for (const [a, b] of [
            [
              [-k, -k],
              [k, -k],
            ],
            [
              [k, -k],
              [k, k],
            ],
            [
              [k, k],
              [-k, k],
            ],
            [
              [-k, k],
              [-k, -k],
            ],
          ] as const)
            facing(
              t,
              [v(a[0], y0, a[1]), v(b[0], y0, b[1]), v(b[0], y1, b[1]), v(a[0], y1, a[1])],
              [a[0] + b[0], 0, a[1] + b[1]],
            );
          facing(t, [v(-k, y1, -k), v(k, y1, -k), v(k, y1, k), v(-k, y1, k)], [0, 1, 0]);
        },
        { clear: true, gloss: 1, casts: false },
      );
    m.part(
      'gold',
      (t) => {
        const k = 0.34;
        for (const [x, z] of [
          [-k, -k],
          [k, -k],
          [k, k],
          [-k, k],
        ] as const)
          rod(t, v(x, h, z), v(x, h + 0.84, z), 0.012, 4);
        for (const s of [-1, 1]) {
          rod(t, v(-k, h + 0.84, s * k), v(k, h + 0.84, s * k), 0.012, 4);
          rod(t, v(s * k, h + 0.84, -k), v(s * k, h + 0.84, k), 0.012, 4);
        }
      },
      shiny,
    );
    if (what === 'none') {
      // Nothing yet. But you never know.
      m.part('tomato', (t) => soft(t, -0.24, 0.24, h, h + 0.12, -0.24, 0.24, 0.05), matt);
      m.toy(
        {
          name: 'hopeful light',
          sound: 'chime',
          dusk: true,
          says: [
            'This one’s for whatever comes next.',
            'It’s got a cushion, and everything.',
            'If you’ve got a ring, ring us.',
            'It’s been empty nine years. We dust it every day.',
          ],
        },
        () => {
          m.part(
            'bulb',
            (t) => {
              board(t, star(5, 0.2, 0.09, 0, h + 0.58), -0.015, 0.03);
            },
            lit,
          );
          m.lamp([0, h + 0.55, -0.3], 'bulb', 2.2, 4.8);
        },
      );
      m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.08 }, () =>
        m.part(
          'butter',
          (t) => {
            around(7, (c, s) => ball(t, c * 0.2, h + 0.26 + ((c * 100) % 3) * 0.05, s * 0.2, 0.014, 1, 5, 3));
          },
          lit,
        ),
      );
    } else {
      const a = THINGS[what];
      m.at({ at: [0, h, 0], scale: 1.18 }, () =>
        m.toy({ name: a.name, kind: 'once', secs: 2.6, sound: a.sound, says: a.says }, () => a.make(m)),
      );
    }
    glass();
    m.solid(-0.4, 0.4, -0.4, 0.4, h + 0.84);
  },
});

/** The best thing in the whole museum: where somebody put their mug down. */
export const mugring = piece({
  id: 'in_grandarch_mugring',
  name: 'Coffee ring, roped off',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    m.part(
      'walnut',
      (t) => {
        drum(t, 0, 0, 0.62, 0.7, 0.62, 28, 0.02);
        lathe(t, [p(0.36, 0), p(0.34, 0.06), p(0.09, 0.14), p(0.07, 0.4), p(0.16, 0.62)], 16);
      },
      shiny,
    );
    const stain = () =>
      m.part(
        'cocoa',
        (t) => {
          // A ring, and a bit where it dribbled.
          for (let i = 0; i < 22; i++) {
            const q = (k: number, r: number) =>
              v(-0.08 + cos((k / 24) * TAU) * r, 0.704, -0.05 + sin((k / 24) * TAU) * r);
            const w = 0.02 + ((i * 7) % 5) * 0.004;
            facing(t, [q(i, 0.17 - w), q(i + 1, 0.17 - w), q(i + 1, 0.17 + w), q(i, 0.17 + w)], [0, 1, 0]);
          }
          facing(
            t,
            Array.from({ length: 8 }, (_, i) =>
              v(0.14 + cos((i / 8) * TAU) * 0.022, 0.704, -0.16 + sin((i / 8) * TAU) * 0.022),
            ),
            [0, 1, 0],
          );
        },
        flat,
      );
    // Somebody has left a cloth out. In here. Of all places.
    m.toy(
      {
        name: 'cloth',
        kind: 'once',
        secs: 9.6,
        sound: 'squeak',
        hush: 0.5,
        then: [
          ['squeak', 0.55, 3],
          ['squeak', 0.95, 5],
          ['alarm', 1.7],
          ['siren', 2.6],
          ['slide', 5.0],
          ['thump', 5.75],
          ['splash', 5.9, 5],
          ['chime', 7.4],
          ['cheer', 7.8],
        ],
        says: [
          'NOOOO! Nineteen eighty-seven! …Quick. Make another one.',
          'Good as old.',
          'Nobody saw that. The new one’s better. It’s fresher.',
          'It’s the ninth one, if you’re asking. Don’t ask.',
        ],
      },
      () => {
        m.vanish([-0.08, 0.7, -0.05], stain, { after: 0.85, lasts: 6.4, flat: true });
        const cloth = () =>
          m.part(
            'pool',
            (t) => {
              soft(t, -0.15, 0.13, 0, 0.035, -0.12, 0.12, 0.014);
              soft(t, -0.08, 0.15, 0.03, 0.06, -0.09, 0.1, 0.014);
            },
            matt,
          );
        const home: V3 = [-0.38, 0.705, 0.2];
        m.vanish(home, () => m.at({ at: home, deg: 24 }, cloth), { after: 0.2, lasts: 1.3, flat: true });
        m.cue({ after: 0.2, lasts: 1.3 }, () =>
          m.move({ k: 'show', at: home, flat: true }, () =>
            m.move({ k: 'bob', way: [0.52, 0, -0.42], every: 0.43 }, () =>
              m.at({ at: home, deg: 24 }, cloth),
            ),
          ),
        );
        m.cue({ after: 1.7, lasts: 3.6 }, () => m.lamp([0, 2.2, -0.4], 'tomato', 3.4, 7));
        m.far(() => {
          // The mug, from the top shelf, with great ceremony.
          m.cue({ after: 4.9, lasts: 2.2 }, () =>
            m.move({ k: 'show', at: [-0.08, 3.1, -0.05], flat: true }, () =>
              m.move({ k: 'open', way: [0, -2.0, 0], time: 0.8 }, () =>
                m.at({ at: [-0.08, 2.71, -0.05] }, () => {
                  m.part(
                    'verdigris',
                    (t) => {
                      lathe(
                        t,
                        [
                          p(0, 0),
                          p(0.17, 0),
                          p(0.2, 0.03),
                          p(0.22, 0.42),
                          p(0.19, 0.42),
                          p(0.17, 0.06),
                          p(0, 0.06),
                        ],
                        18,
                      );
                      pipe(t, bend([0.2, 0.34, 0], [0.42, 0.22, 0], [0.19, 0.08, 0], 7), 0.032, 7);
                    },
                    shiny,
                  );
                  m.part('cocoa', (t) => drum(t, 0, 0, 0.3, 0.36, 0.185, 16, 0.01), shiny);
                  m.part('ink', (t) => rod(t, v(0, 0.4, 0), v(0, 3.0, 0), 0.01, 4), { casts: false });
                }),
              ),
            ),
          );
          for (let i = 0; i < 6; i++)
            m.passes(
              [cos(i * 1.047) * 0.45, -0.1, sin(i * 1.047) * 0.45],
              () => m.part('cocoa', (t) => ball(t, -0.08, 0.8, -0.05, 0.04, 1, 6, 4), shiny),
              { after: 5.75, lasts: 0.45, up: 0.3 },
            );
        });
      },
    );
    m.part(
      'gold',
      (t) => {
        around(
          4,
          (c, s) => {
            const [x, z] = [c * 1.16, s * 1.16];
            drum(t, x, z, 0, 0.04, 0.15, 14, 0.015);
            rod(t, v(x, 0.03, z), v(x, 0.82, z), 0.025, 7);
            ball(t, x, 0.87, z, 0.055, 1, 8, 5);
          },
          0.785,
          0.785 + TAU,
        );
      },
      shiny,
    );
    m.part(
      'tomato',
      (t) => {
        const q = (i: number): V3 => [
          cos(0.785 + (i * Math.PI) / 2) * 1.16,
          0.78,
          sin(0.785 + (i * Math.PI) / 2) * 1.16,
        ];
        for (let i = 0; i < 4; i++) pipe(t, sag(q(i), q(i + 1), 0.26, 8), 0.032, 6);
      },
      matt,
    );
    m.toy(
      {
        name: 'coffee ring',
        dusk: true,
        sound: 'click',
        says: [
          'Ring, coffee, 1987. PLEASE DO NOT WIPE.',
          'The cleaner cried when she found out.',
          'Experts think: two sugars.',
          'The mug got away.',
        ],
      },
      () => {
        m.part(
          'ink',
          (t) => {
            rod(t, v(0.34, 0.7, 0.3), v(0.34, 1.35, 0.3), 0.014, 5);
            pipe(t, bend([0.34, 1.35, 0.3], [0.3, 1.62, 0.26], [0.1, 1.5, 0.08], 5), 0.014, 5);
            drum(t, 0.34, 0.3, 0.7, 0.72, 0.09, 12, 0.006);
          },
          satin,
        );
        m.part(
          'sunflower',
          (t) => lathe(t, [p(0.13, 1.36), p(0.1, 1.46), p(0.03, 1.52), p(0, 1.52)], 14, 0.06, 0.04),
          { glow: 0.5, casts: false },
        );
        m.lamp([-0.02, 1.2, -0.1], 'bulb', 1.8, 4.4);
      },
    );
    m.solidRound(0, 0, 1.18, 0.9);
  },
});

/** The guard. He takes it very seriously, apart from the hoop. */
export const guard = piece({
  id: 'in_grandarch_guard',
  name: 'Guard with a hoop',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('tomato') },
  build(o, m) {
    m.toy(
      {
        name: 'guard',
        kind: 'once',
        secs: 3.2,
        sound: 'whee',
        says: [
          '“No touching, no running, no— ooh, I’ve got it going.”',
          '“It’s an EXHIBIT, madam. I’m testing it.”',
          'He’s been told. It’s on the poster.',
          '“Four hundred and six… four hundred and seven…”',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.12, every: 0.7 }, () =>
          m.at({ scale: 1.75 }, () =>
            folk(m, {
              c: 'periwinkle',
              ear: 'round',
              inner: 'blush',
              muzzle: 'periwinkle',
              nose: 'periwinkle',
              arms: 'up',
              fat: 1.25,
              tail: 'none',
              feet: 'ink',
              body: () => {
                m.part(
                  'navy',
                  (t) => lathe(t, [p(0.268, 0.07), p(0.27, 0.18), p(0.25, 0.34), p(0.17, 0.5)], 16),
                  satin,
                );
                m.part(
                  'gold',
                  (t) => {
                    for (const s of [-1, 1])
                      for (const y of [0.18, 0.27, 0.36])
                        ball(t, s * 0.05, y, -0.262 + (y - 0.18) * 0.12, 0.018, 1, 6, 4);
                    board(t, star(5, 0.045, 0.02, 0.13, 0.36), -0.235, 0.02);
                  },
                  shiny,
                );
              },
              head: () => {
                // The whole front of a hippo.
                m.part(
                  'periwinkle',
                  (t) => {
                    egg(t, 0, -0.07, -0.16, 0.2, 0.13, 0.15, 14, 8);
                    for (const s of [-1, 1]) ball(t, s * 0.08, 0.02, -0.25, 0.045, 0.9, 7, 5);
                  },
                  { gloss: 0.25 },
                );
                m.part(
                  'ink',
                  (t) => {
                    for (const s of [-1, 1]) ball(t, s * 0.08, 0.035, -0.283, 0.016, 1, 6, 4);
                    pipe(t, [v(-0.13, -0.1, -0.275), v(0, -0.135, -0.315), v(0.13, -0.1, -0.275)], 0.008, 4);
                  },
                  shiny,
                );
                m.part(
                  'snow',
                  (t) => {
                    for (const s of [-1, 1]) bx(t, s * 0.05, -0.17, -0.3, 0.04, 0.05, 0.02, 0.005);
                  },
                  shiny,
                );
                m.part(
                  'navy',
                  (t) => {
                    lathe(t, [p(0.17, 0.15), p(0.18, 0.2), p(0.23, 0.27), p(0, 0.29)], 16);
                  },
                  satin,
                );
                m.part(
                  'ink',
                  (t) => {
                    drum(t, 0, -0.07, 0.15, 0.17, 0.2, 16, 0.006);
                  },
                  shiny,
                );
                m.part('gold', (t) => hoop(t, 0, 0.235, -0.225, 0.028, 0.008, 10), shiny);
              },
            }),
          ),
        );
        // Round and round.
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 1.1 }, () =>
          m.at({ at: [0.05, 0.62, 0], tip: 7 }, () => {
            m.part(o.skin, (t) => hoop(t, 0, 0, 0, 0.62, 0.032, 30, 'flat'), shiny);
            m.part(
              'snow',
              (t) => {
                for (let i = 0; i < 6; i++) {
                  const q = (k: number): V3 => [
                    cos((i / 6) * TAU + k) * 0.62,
                    0,
                    sin((i / 6) * TAU + k) * 0.62,
                  ];
                  pipe(t, [q(0), q(0.12), q(0.24)], 0.034, 7);
                }
              },
              shiny,
            );
          }),
        );
      },
    );
  },
});

/** The window at the top of the arch. It is a ring, of course: gold, with the sky in it. */
export const oculus = piece({
  id: 'in_grandarch_window',
  name: 'Ring window',
  shelf: 'walls',
  zero: 'wall',
  params: { r: size('How big', 1.35, 0.6, 2.2, 0.05) },
  build(o, m) {
    const r = o.r;
    m.part('sky', (t) => board(t, round(36, r), -0.006, 0.006), { gloss: 1, glow: 0.25, casts: false });
    m.part(
      'snow',
      (t) => {
        for (const [x, y, s] of [
          [-0.4, 0.2, 0.2],
          [-0.15, 0.27, 0.26],
          [0.12, 0.2, 0.2],
          [0.55, -0.3, 0.14],
          [0.72, -0.27, 0.17],
          [-0.7, -0.4, 0.12],
        ] as const)
          board(t, round(12, s * r * 0.8, x * r, y * r, 0.7), -0.014, 0.006);
      },
      flat,
    );
    m.part(
      'gold',
      (t) => {
        arc(t, 0, 0, -0.1, r, r + 0.17, 0, TAU, 0.12, 40);
        arc(t, 0, 0, -0.04, r * 0.5, r * 0.55, 0, TAU, 0.05, 30);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU + 0.39;
          rod(t, v(cos(a) * r * 0.53, sin(a) * r * 0.53, -0.03), v(cos(a) * r, sin(a) * r, -0.03), 0.022, 5);
        }
      },
      shiny,
    );
    m.part('tomato', (t) => board(t, star(5, 0.3, 0.13, 0, r + 0.12), -0.16, 0.08, 0.015), shiny);
    // From up here you can see the whole city, and somebody waving.
    m.part(
      'teal',
      (t) => {
        const line: P2[] = [];
        for (let i = 0; i <= 16; i++)
          line.push(
            p(
              cos(Math.PI * (1.12 + (i / 16) * 0.76)) * r * 0.99,
              sin(Math.PI * (1.12 + (i / 16) * 0.76)) * r * 0.99,
            ),
          );
        board(
          t,
          [
            ...line,
            p(r * 0.7, -r * 0.42),
            p(r * 0.52, -r * 0.42),
            p(r * 0.52, -r * 0.55),
            p(r * 0.34, -r * 0.55),
            p(r * 0.34, -r * 0.3),
            p(r * 0.16, -r * 0.3),
            p(r * 0.16, -r * 0.5),
            p(-r * 0.1, -r * 0.5),
            p(-r * 0.2, -r * 0.36),
            p(-r * 0.3, -r * 0.5),
            p(-r * 0.5, -r * 0.5),
            p(-r * 0.5, -r * 0.6),
            p(-r * 0.72, -r * 0.6),
          ],
          -0.02,
          0.008,
        );
      },
      flat,
    );
  },
});

/** Lamps, which are rings. */
export const halo = piece({
  id: 'in_grandarch_halo',
  name: 'Ring lamp',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: { drop: size('How far down', 0.9, 0.3, 2.4, 0.1), r: size('How big', 0.42, 0.2, 1, 0.02) },
  build(o, m) {
    m.part(
      'gold',
      (t) => {
        around(3, (c, s) => rod(t, v(0, 0, 0), v(c * o.r, -o.drop, s * o.r), 0.008, 3));
      },
      shiny,
    );
    m.toy(
      {
        name: 'ring lamp',
        sound: 'click',
        dusk: true,
        says: ['It’s not in the museum. It’s just showing off.'],
      },
      () => {
        m.part('bulb', (t) => hoop(t, 0, -o.drop, 0, o.r, 0.045, 26, 'flat'), lit);
        m.lamp([0, -o.drop - 0.2, 0], 'bulb', 1.8, 5);
      },
    );
  },
});

/** Where you may walk: a red one, all the way round, and yes, it is a ring. */
export const loop = piece({
  id: 'in_grandarch_loop',
  name: 'Carpet in a ring',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { w: size('Width', 9, 3, 14, 0.1), d: size('Depth', 4.4, 2, 10, 0.1) },
  build(o, m) {
    const n = 40;
    const lay4 = (t: Tris, a: number, b: number, y: number) => {
      const q = (i: number, r: number) =>
        v(cos((i / n) * TAU) * (o.w / 2 - r), y, sin((i / n) * TAU) * (o.d / 2 - r));
      for (let i = 0; i < n; i++) facing(t, [q(i, a), q(i + 1, a), q(i + 1, b), q(i, b)], [0, 1, 0]);
    };
    m.part('gold', (t) => lay4(t, 0, 0.98, 0.008), { ...flat, casts: false });
    m.part('tomato', (t) => lay4(t, 0.07, 0.91, 0.013), { ...flat, gloss: 0, casts: false });
  },
});

/** What you came for. */
export const shop = piece({
  id: 'in_grandarch_desk',
  name: 'Ticket desk with key rings',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { w: size('How long', 1.8, 1.2, 3, 0.1) },
  build(o, m) {
    const k = o.w / 2;
    m.part('verdigris', (t) => soft(t, -k, k, 0, 0.88, -0.28, 0.28, 0.08, true), satin);
    m.part('ivory', (t) => soft(t, -k - 0.06, k + 0.06, 0.87, 0.95, -0.35, 0.35, 0.03), satin);
    m.part(
      'gold',
      (t) => {
        for (let i = 0; i < 3; i++) hoop(t, (i - 1) * 0.52, 0.46, -0.29, 0.19, 0.026, 20);
        rod(t, v(k - 0.35, 0.94, 0.05), v(k - 0.35, 1.5, 0.05), 0.02, 6);
        for (const y of [1.45, 1.25]) hoop(t, k - 0.35, y, 0.05, 0.2, 0.012, 14, 'flat');
      },
      shiny,
    );
    m.toy(
      {
        name: 'key rings',
        kind: 'once',
        secs: 1.8,
        sound: 'chime',
        says: [
          'Key rings! They’re rings. We’re not made of ideas.',
          'Exit through the key rings.',
          'Child, 2. Adult, 3. Ring, free.',
        ],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [k - 0.35, 0, 0.05], rate: 0.5 }, () => {
          for (const [j, c] of (['tomato', 'lagoon', 'sunflower', 'flamingo'] as const).entries())
            m.part(
              c,
              (t) => {
                for (let i = j; i < 12; i += 4) {
                  const a = (i / 6) * TAU;
                  const y = i < 6 ? 1.45 : 1.25;
                  board(t, round(9, 0.042, k - 0.35 + cos(a) * 0.2, y - 0.1), 0.05 + sin(a) * 0.2, 0.02);
                }
              },
              shiny,
            );
        }),
    );
    // Tickets, on a roll.
    m.part('sunflower', (t) => drum(t, -k + 0.35, 0, 0.95, 1.05, 0.13, 16, 0.01), matt);
    m.part(
      'paper',
      (t) =>
        facing2(t, [
          v(-k + 0.3, 0.96, -0.12),
          v(-k + 0.4, 0.96, -0.12),
          v(-k + 0.42, 0.955, -0.42),
          v(-k + 0.3, 0.955, -0.42),
        ]),
      matt,
    );
    m.solid(-k, k, -0.33, 0.33, 1);
    m.place([0.05, 0, 0.68], 'serve', 'serve', 0);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'grandarch',
  name: 'Museum of Rings',
  w: 12.4,
  d: 7.4,
  h: 4,
  floor: 'stone',
  paper: 'half',
  paint: {
    floor: 'ivory',
    floor2: 'cream',
    wall: 'ivory',
    wall2: 'verdigris',
    trim: 'gold',
    one: 'verdigris',
    two: 'tomato',
    three: 'sunflower',
    metal: 'gold',
    wood: 'walnut',
  },
  dim: 0.24,
  says: [
    'I’ve been round twice. It’s a ring. There’s no end.',
    'My favourite’s the coffee.',
    'Is the hoop part of it? Is HE part of it?',
    'I thought it’d be more… No. No, it’s rings.',
    'What goes in the last one? Go on. Guess.',
    'Somebody get that phone!',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 2, h: 2.8, top: 'arch', c: 'verdigris' },
    { kind: 'window', wall: 'front', along: 3.7, w: 1.8, h: 1.8, up: 0.9, top: 'arch' },
    { kind: 'window', wall: 'front', along: -3.7, w: 1.8, h: 1.8, up: 0.9, top: 'arch' },
    { kind: 'window', wall: 'left', along: 0.2, w: 1.8, h: 1.8, up: 1.6, top: 'arch' },
  ],
  pieces: [
    { p: 'in_grandarch_loop', at: [0, 0, -0.3], o: { w: 9.4, d: 5 } },
    { p: 'in_grandarch_window', wall: ['back', 0, 2.25], o: { r: 1.2 } },
    { p: 'in_grandarch_case', at: [5.35, 0, 2.6], deg: -22, o: { what: 'tree' } },
    { p: 'in_grandarch_case', at: [3.95, 0, 3.0], o: { what: 'doughnut' } },
    { p: 'in_grandarch_case', at: [2.55, 0, 3.0], o: { what: 'planet', h: 0.98 } },
    { p: 'in_grandarch_case', at: [-2.45, 0, 3.0], o: { what: 'phone' } },
    { p: 'in_grandarch_case', at: [-3.85, 0, 3.0], o: { what: 'ring', h: 0.98 } },
    { p: 'in_grandarch_case', at: [-5.2, 0, 2.7], deg: 20, o: { what: 'bell' } },
    { p: 'in_grandarch_case', at: [5.5, 0, 0.2], deg: -70, o: { what: 'bath', h: 0.78 } },
    { p: 'in_grandarch_case', at: [-5.3, 0, 0.1], deg: 62, o: { what: 'none' } },
    { p: 'in_grandarch_mugring', at: [0.6, 0, -0.1] },
    { p: 'in_grandarch_guard', at: [0.1, 0, 2.75], deg: 10 },
    { p: 'in_grandarch_desk', at: [-4.1, 0, -2.0], deg: 24 },
    { p: 'in_grandarch_halo', at: [4.4, 0, 1.2], o: { drop: 0.9 } },
    { p: 'in_grandarch_halo', at: [-3.2, 0, 1.0], o: { drop: 0.9 } },
    { p: 'in_bench', at: [3.9, 0, -2.2], deg: 180, o: { w: 1.8 } },
    { p: 'in_doormat', at: [0, 0, -3.3], o: { w: 1.7, skin: 'verdigris' } },
  ],
};
export default room;
