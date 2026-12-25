import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  cos,
  drum,
  facing,
  hoop,
  lathe,
  p,
  pipe,
  sin,
  soft,
  v,
  type P2,
} from '../../../../inside/shapes';
import {
  appears,
  bod,
  bx,
  disc,
  eyes,
  facing2,
  flat,
  HAIRS,
  lit,
  matt,
  patch,
  rod,
  satin,
  shiny,
  SIDES,
  SKINTONES,
  slab,
  squiggle,
  TAU,
} from './_works-two';

/** The digger works: seven of them, mother to baby, and the smallest is in charge of the sandpit. */

interface Digger {
  c: string;
  /** Shut eyes, for the one having a nap. */
  asleep?: boolean;
  /** Its arm, about its shoulder: how far, how often; and about its elbow. */
  dig?: number;
  every?: number;
  /** What is in its scoop, which is 0.7 wide and as deep, its bottom at 0. */
  holds?: () => void;
  hat?: () => void;
  /** Its arm stays as it is, whether it is asked or not. */
  bow?: string;
}
/** A digger facing −z, two metres long without its arm. Its cab is its head. */
function digger(m: RoomMaker, d: Digger): void {
  const every = d.every ?? 1.6;
  m.part(
    'ink',
    (t) => {
      for (const s of SIDES) {
        const q = [
          [-0.72, 0.2],
          [-0.6, 0.02],
          [0.6, 0.02],
          [0.72, 0.2],
          [0.6, 0.38],
          [-0.6, 0.38],
        ] as const;
        for (const e of SIDES)
          facing(
            t,
            q.map(([z, y]) => v(s * 0.5 + e * 0.15, y, z)),
            [e, 0, 0],
          );
        q.forEach(([z, y], i) => {
          const [z2, y2] = q[(i + 1) % 6]!;
          facing(
            t,
            [
              v(s * 0.5 - 0.15, y, z),
              v(s * 0.5 + 0.15, y, z),
              v(s * 0.5 + 0.15, y2, z2),
              v(s * 0.5 - 0.15, y2, z2),
            ],
            [0, y + y2 - 0.4, z + z2],
          );
        });
      }
    },
    { gloss: 0.3 },
  );
  m.part(
    'steel',
    (t) => {
      for (const s of SIDES)
        for (const z of [-0.5, 0, 0.5])
          pipe(t, [v(s * 0.5 + s * 0.12, 0.2, z), v(s * 0.5 + s * 0.17, 0.2, z)], 0.12, 9);
    },
    satin,
  );
  m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.16, every: every * 2 }, () => {
    m.part(
      d.c,
      (t) => {
        soft(t, -0.52, 0.52, 0.42, 0.82, -0.5, 0.85, 0.08);
        soft(t, -0.48, 0.48, 0.78, 1.0, 0.18, 0.84, 0.08);
        // The cab, on its left.
        soft(t, -0.02, 0.5, 0.8, 0.98, -0.5, 0.2, 0.04);
        soft(t, -0.05, 0.53, 1.44, 1.54, -0.54, 0.24, 0.04);
        for (const x of [0.02, 0.46]) for (const z of [-0.46, 0.16]) slab(t, x, 0.95, z, 0.055, 0.52, 0.055);
      },
      shiny,
    );
    m.part('ice', (t) => soft(t, 0.02, 0.46, 0.95, 1.46, -0.45, 0.15, 0.02), { gloss: 1 });
    m.part(
      'coal',
      (t) => {
        soft(t, -0.4, 0.4, 0.38, 0.46, -0.4, 0.4, 0.02);
        drum(t, -0.3, 0.6, 0.98, 1.24, 0.055, 7, 0.01);
        for (let i = 0; i < 4; i++) slab(t, 0, 0.52 + i * 0.07, 0.855, 0.6, 0.03, 0.012);
      },
      satin,
    );
    if (d.asleep)
      m.part('ink', (t) => {
        for (const s of SIDES)
          pipe(
            t,
            bend(
              [0.24 + s * 0.11 - 0.07, 1.26, -0.47],
              [0.24 + s * 0.11, 1.17, -0.48],
              [0.24 + s * 0.11 + 0.07, 1.26, -0.47],
              4,
            ),
            0.018,
            4,
          );
      });
    else eyes(m, 0.24, 1.22, -0.44, 0.22, 0.12);
    m.part('ink', (t) =>
      pipe(t, bend([0.12, 0.72, -0.51], [0.24, 0.63, -0.52], [0.36, 0.72, -0.51], 4), 0.02, 4),
    );
    if (d.bow)
      m.at({ at: [0.24, 1.6, -0.2] }, () =>
        m.part(
          d.bow!,
          (t) => {
            ball(t, 0, 0.03, 0, 0.055, 1, 7, 4);
            for (const s of SIDES)
              pipe(
                t,
                [v(s * 0.03, 0.03, 0), v(s * 0.13, 0.07, 0), v(s * 0.2, 0.07, 0)],
                [0.03, 0.085, 0.09],
                8,
              );
          },
          satin,
        ),
      );
    if (d.hat) m.at({ at: [0.24, 1.54, -0.15] }, d.hat);
    // Up, along, and down to the scoop.
    const [sh, el, wr] = [v(-0.26, 0.72, -0.42), v(-0.26, 1.72, -1.0), v(-0.26, 0.82, -1.62)];
    m.move({ k: 'swing', axis: [1, 0, 0], at: sh, by: d.dig ?? 0.22, every }, () => {
      m.part(d.c, (t) => pipe(t, [sh, v(-0.26, 1.36, -0.58), el], [0.11, 0.13, 0.085], 7), shiny);
      m.part(
        'chrome',
        (t) => {
          rod(t, v(-0.26, 0.86, -0.62), v(-0.26, 1.42, -0.86), 0.035, 6);
          pipe(t, [v(-0.38, el[1], el[2]), v(-0.14, el[1], el[2])], 0.075, 9);
        },
        shiny,
      );
      m.move({ k: 'swing', axis: [1, 0, 0], at: el, by: (d.dig ?? 0.22) * 0.9, every, phase: 0.2 }, () => {
        m.part(d.c, (t) => pipe(t, [el, wr], [0.085, 0.07], 7), shiny);
        m.at({ at: [-0.26, 0.42, -1.72] }, () => {
          m.part(
            'steel',
            (t) => {
              const q = [
                [0.24, 0.42],
                [0.26, 0.1],
                [0.1, 0],
                [-0.2, 0.02],
                [-0.34, 0.2],
              ] as const;
              for (const s of SIDES) {
                facing2(
                  t,
                  q.map(([z, y]) => v(s * 0.34, y, z)),
                );
              }
              for (let i = 0; i < 4; i++) {
                const [a, b] = [q[i]!, q[i + 1]!];
                facing2(t, [
                  v(-0.34, a[1], a[0]),
                  v(0.34, a[1], a[0]),
                  v(0.34, b[1], b[0]),
                  v(-0.34, b[1], b[0]),
                ]);
              }
              for (let i = 0; i < 4; i++)
                pipe(
                  t,
                  [v(-0.27 + i * 0.18, 0.17, -0.32), v(-0.27 + i * 0.18, 0.25, -0.46)],
                  [0.05, 0.012],
                  4,
                );
            },
            { gloss: 0.8, crease: 30 },
          );
          d.holds?.();
        });
      });
    });
  });
}

const FAMILY: {
  name: string;
  says: string[];
  d: Digger;
  sound?: 'horn' | 'toot' | 'hum' | 'beep' | 'whirr';
}[] = [
  {
    name: 'mum',
    sound: 'horn',
    d: { c: 'sunflower', dig: 0.16, every: 2.4, bow: 'tomato' },
    says: [
      'She can dig a lake before lunch. She HAS dug lunch.',
      '“Have you ALL washed your scoops?”',
      'Seven. In a two-garage house.',
    ],
  },
  {
    name: 'the eldest',
    sound: 'whirr',
    says: ['An egg. All day. Not a crack.', 'He does eggs. He wants to do pianos.'],
    d: { c: 'marigold', dig: 0.1, every: 3, holds: undefined },
  },
  {
    name: 'the second',
    sound: 'horn',
    d: { c: 'tomato', dig: 0.34, every: 0.9 },
    says: ['He’s dug through to the shop next door. Twice.', 'Dig first. Ask the pipe later.'],
  },
  {
    name: 'the middle one',
    sound: 'beep',
    d: { c: 'lagoon', dig: 0.2, every: 1.4 },
    says: [
      'Found a bone! It’s a chicken’s. He’s told the museum.',
      'He’s the clever one. He goes backwards without beeping.',
    ],
  },
  {
    name: 'the one having a nap',
    sound: 'hum',
    d: { c: 'plum', asleep: true, dig: 0.04, every: 3 },
    says: ['Shh. Big day. Big hole.', '(Zzz… brrrm… zzz.)'],
  },
  {
    name: 'the little one',
    sound: 'toot',
    d: { c: 'meadow', dig: 0.4, every: 0.7 },
    says: [
      'She wants to be a bulldozer when she grows up.',
      '“Are we nearly there?” It’s a HOLE, love. This is it.',
    ],
  },
];

/** Any of the family but the baby, at its right size. */
export const one = piece({
  id: 'in_i203_4_digger',
  name: 'Digger, one of seven',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { i: count('Which', 0, 0, 5) },
  build(o, m) {
    const s = [1.42, 1.06, 0.88, 0.74, 0.62, 0.5][o.i]!;
    const me = FAMILY[o.i]!;
    m.solid(-0.62 * s, 0.62 * s, -0.7 * s, 0.85 * s, 1.5 * s);
    m.solid(-0.6 * s, 0.1 * s, -2.05 * s, -0.7 * s, 0.6 * s);
    m.toy({ name: me.name, kind: 'once', secs: 3.6, sound: me.sound, says: me.says }, () =>
      m.at({ scale: s }, () =>
        digger(m, {
          ...me.d,
          holds: [
            undefined,
            // The egg, in its cup of straw.
            () => {
              m.part('straw', (t) => hoop(t, 0, 0.1, 0.0, 0.14, 0.06, 10, 4), matt);
              m.part('powder', (t) => ball(t, 0, 0.27, 0, 0.15, 1.3, 11, 7), satin);
            },
            () =>
              m.part(
                'bark',
                (t) => {
                  for (const [x, y, z, r] of [
                    [-0.15, 0.2, 0, 0.17],
                    [0.14, 0.18, -0.05, 0.18],
                    [0, 0.3, 0.04, 0.17],
                  ] as const)
                    ball(t, x, y, z, r, 0.8, 7, 4);
                },
                matt,
              ),
            () =>
              m.part(
                'ivory',
                (t) => {
                  rod(t, v(-0.24, 0.26, 0), v(0.24, 0.32, 0), 0.05, 7);
                  for (const s2 of SIDES)
                    for (const e of SIDES)
                      ball(t, s2 * 0.27, 0.29 + s2 * 0.03 + e * 0.055, 0, 0.075, 1, 7, 4);
                },
                satin,
              ),
            undefined,
            () => {
              m.part('leaf', (t) => rod(t, v(0, 0.1, 0), v(0, 0.5, 0), 0.022, 4));
              m.part(
                'flamingo',
                (t) => {
                  for (let k = 0; k < 6; k++)
                    ball(t, cos((k / 6) * TAU) * 0.11, 0.54 + sin((k / 6) * TAU) * 0.11, 0, 0.07, 1, 7, 4);
                },
                satin,
              );
              m.part('sunflower', (t) => ball(t, 0, 0.54, -0.04, 0.07, 1, 7, 4));
            },
          ][o.i],
          hat:
            o.i === 4
              ? () => {
                  m.part(
                    'icing',
                    (t) => {
                      pipe(
                        t,
                        [
                          v(0, 0, 0),
                          v(0, 0.14, 0.02),
                          v(0.1, 0.32, 0.06),
                          v(0.28, 0.36, 0.1),
                          v(0.42, 0.22, 0.12),
                        ],
                        [0.24, 0.2, 0.14, 0.09, 0.04],
                        10,
                      );
                    },
                    matt,
                  );
                  m.part(
                    'snow',
                    (t) => {
                      hoop(t, 0, 0.02, 0, 0.24, 0.05, 14, 5);
                      ball(t, 0.45, 0.16, 0.12, 0.08, 1, 8, 5);
                    },
                    matt,
                  );
                }
              : undefined,
        }),
      ),
    );
    if (o.i === 0) {
      // Her driver, who has his feet up, and headlamps for reading to them by.
      m.lamp([0.2, 2.6, -1.4], 'bulb', 1.8, 5);
      m.place([-1.7, 0, -1.4], 'work', 'work', 210);
    }
    if (o.i === 4)
      for (let k = 0; k < 2; k++)
        m.move(
          { k: 'ride', way: [0.25, 0.6, 0], every: 2.6, phase: k / 2 },
          () =>
            m.move(
              { k: 'flicker', at: [0.4, 1.3, 0], by: 0.1, rate: 0.35, rise: 0.05 },
              () =>
                m.part(
                  'snow',
                  (t) => {
                    for (const e of SIDES) slab(t, 0.4, 1.3 + e * 0.07, 0, 0.15, 0.03, 0.025);
                    rod(t, v(0.46, 1.38, 0), v(0.34, 1.24, 0), 0.016, 4);
                  },
                  lit,
                ),
              false,
            ),
          false,
        );
  },
});

/** Quality control. If it can't make a castle, it goes back. */
export const pit = piece({
  id: 'in_i203_4_pit',
  name: 'Sandpit, and the baby',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('tomato', 'Edge') },
  build(o, m) {
    const [x, z] = [1.7, 1.15];
    m.part(
      o.skin,
      (t) => {
        for (const s of SIDES) {
          soft(t, -x - 0.12, x + 0.12, 0, 0.26, s * z - 0.1, s * z + 0.1, 0.04);
          soft(t, s * x - 0.1, s * x + 0.1, 0, 0.26, -z, z, 0.04);
        }
      },
      satin,
    );
    m.part('honey', (t) => slab(t, 0, 0.02, 0, x * 2 - 0.1, 0.12, z * 2 - 0.1), matt);
    m.part(
      'straw',
      (t) => {
        for (const [a, b, r] of [
          [1.2, 0.6, 0.38],
          [-1.3, 0.75, 0.3],
          [0.4, -0.75, 0.32],
          [1.3, -0.6, 0.22],
        ] as const)
          ball(t, a, 0.13, b, r, 0.42, 10, 5);
      },
      matt,
    );
    m.solid(-x - 0.12, x + 0.12, -z - 0.1, z + 0.1, 0.5);
    m.toy(
      {
        name: 'the baby',
        kind: 'once',
        secs: 3.4,
        sound: 'toot',
        says: [
          'Again! AGAIN!',
          'She’s got a bucket. She’s got a spade. She’s got the wrong idea about both.',
          'Passed: one hole. Failed: bedtime.',
          '“I digged it.”',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.07, 0], every: 0.5 }, () =>
          m.at({ at: [0.55, 0.14, 0.2], deg: 34, scale: 0.42 }, () =>
            digger(m, {
              c: 'flamingo',
              dig: 0.42,
              every: 0.85,
              hat: () => {
                // A sun hat, tied on.
                m.part(
                  'snow',
                  (t) => {
                    drum(t, 0, 0, 0, 0.05, 0.42, 16, 0.02);
                    ball(t, 0, 0.05, 0, 0.27, 0.85, 12, 6);
                  },
                  matt,
                );
                m.part('tomato', (t) => hoop(t, 0, 0.07, 0, 0.265, 0.035, 14, 5));
              },
              holds: () => {
                m.part('honey', (t) => ball(t, 0, 0.16, 0, 0.24, 0.6, 8, 4), matt);
              },
            }),
          ),
        );
        // Sand, everywhere.
        for (let i = 0; i < 6; i++)
          m.move({ k: 'ride', way: [((i % 3) - 1) * 0.5, 0.55, -0.35], every: 0.7, phase: i / 6 }, () =>
            appears(m, [0.0, 0.4, -0.5], () =>
              m.part('honey', (t) => ball(t, 0.0 + (i % 2) * 0.1, 0.36, -0.45, 0.05, 1, 5, 3), {
                casts: false,
              }),
            ),
          );
      },
    );
    // The spade, the bucket; and her castle, which is a good deal too good.
    m.part(
      'lagoon',
      (t) =>
        lathe(
          t,
          [p(0.13, 0.14), p(0.19, 0.42), p(0.2, 0.44), p(0.16, 0.44), p(0.12, 0.2), p(0, 0.2)],
          13,
          1.25,
          -0.35,
        ),
      shiny,
    );
    m.part(
      'sunflower',
      (t) => {
        rod(t, v(0.95, 0.12, -0.8), v(1.0, 0.72, -0.86), 0.022, 5);
        rod(t, v(0.9, 0.72, -0.86), v(1.1, 0.72, -0.86), 0.022, 5);
        bx(t, 0.94, 0.1, -0.79, 0.16, 0.22, 0.03, 0.01);
      },
      shiny,
    );
    m.toy(
      {
        name: 'sandcastle',
        kind: 'once',
        secs: 2.6,
        sound: 'cheer',
        says: [
          'Four towers, a moat and a gift shop.',
          'Her mum helped. Her mum did it. It’s got plumbing.',
          'To let.',
        ],
      },
      () => {
        m.part(
          'honey+',
          (t) => {
            soft(t, -1.3, -0.4, 0.12, 0.5, -0.35, 0.45, 0.02);
            for (const [a, b] of [
              [-1.3, -0.35],
              [-0.4, -0.35],
              [-1.3, 0.45],
              [-0.4, 0.45],
            ] as const) {
              drum(t, a, b, 0.12, 0.72, 0.18, 11, 0.01, 0.15);
              lathe(t, [p(0.2, 0.72), p(0, 1.02)], 11, a, b);
            }
            drum(t, -0.85, 0.08, 0.48, 1.0, 0.22, 12, 0.01, 0.19);
            lathe(t, [p(0.25, 1.0), p(0, 1.36)], 12, -0.85, 0.08);
            for (let i = 0; i < 4; i++) bx(t, -1.08 + i * 0.16, 0.5, -0.33, 0.09, 0.09, 0.07, 0.005);
          },
          { gloss: 0, crease: 40 },
        );
        m.part('bark', (t) => {
          facing(
            t,
            [
              v(-0.96, 0.14, -0.356),
              v(-0.74, 0.14, -0.356),
              v(-0.74, 0.32, -0.356),
              v(-0.8, 0.4, -0.356),
              v(-0.9, 0.4, -0.356),
              v(-0.96, 0.32, -0.356),
            ],
            [0, 0, -1],
          );
        });
        m.part(
          'bulb',
          (t) => {
            for (const [a, y, c] of [
              [-0.85, 0.76, -0.14],
              [-1.3, 0.52, -0.525],
              [-0.4, 0.52, -0.525],
            ] as const)
              bx(t, a, y, c, 0.07, 0.11, 0.03, 0.01);
          },
          { glow: 0.95, casts: false },
        );
        m.part('larch', (t) => rod(t, v(-0.85, 1.3, 0.08), v(-0.85, 1.62, 0.08), 0.012, 4));
        m.move({ k: 'swing', axis: [0, 1, 0], at: [-0.85, 1.5, 0.08], by: 0.6, every: 0.5 }, () =>
          m.part('tomato', (t) =>
            facing2(t, [v(-0.85, 1.62, 0.08), v(-0.85, 1.44, 0.08), v(-0.58, 1.53, 0.08)]),
          ),
        );
        m.part(
          'pool',
          (t) =>
            patch(
              t,
              Array.from(
                { length: 18 },
                (_, i) => [-0.85 + cos((i / 18) * TAU) * 0.78, 0.05 + sin((i / 18) * TAU) * 0.72] as P2,
              ),
              0.148,
            ),
          { gloss: 1, casts: false },
        );
      },
    );
    m.lamp([-0.6, 1.4, -1.1], 'bulb', 1.3, 3.4);
  },
});

/** He does it by hand. By paw. He's four floors down and he's ahead. */
export const mole = piece({
  id: 'in_i203_4_mole',
  name: 'Mole',
  shelf: 'pets',
  zero: 'middle',
  params: { skin: skin('slate') },
  build(o, m) {
    m.part(
      'bark',
      (t) => {
        hoop(t, 0, 0.03, 0, 0.5, 0.17, 18, 5);
        for (let i = 0; i < 9; i++)
          ball(
            t,
            cos(i * 0.75) * (0.62 + (i % 3) * 0.08),
            0.05,
            sin(i * 0.75) * (0.62 + (i % 3) * 0.08),
            0.09 + (i % 2) * 0.03,
            0.8,
            6,
            3,
          );
      },
      matt,
    );
    m.part('ink', (t) => disc(t, 0, 0.03, 0, 0.42, 18), flat);
    m.toy(
      {
        name: 'mole',
        kind: 'once',
        secs: 3,
        sound: 'pop',
        says: [
          '“Call that a hole?”',
          '“I don’t need a digger. I need a towel.”',
          '“You’ve got a very nice cellar. Well. You have NOW.”',
          'He’s been doing it by hand since 1962. He’s ahead.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.42, 0], every: 1.5 }, () => {
          m.part(
            o.skin,
            (t) => {
              pipe(
                t,
                [v(0, -0.36, 0), v(0, 0.2, 0), v(0, 0.5, 0), v(0, 0.68, 0.02)],
                [0.32, 0.33, 0.28, 0.12],
                13,
              );
            },
            matt,
          );
          m.part(
            'icing',
            (t) => {
              pipe(t, [v(0, 0.42, -0.24), v(0, 0.42, -0.42), v(0, 0.43, -0.47)], [0.12, 0.065, 0.055], 9);
              for (const s of SIDES) {
                ball(t, s * 0.4, 0.14, -0.2, 0.11, 0.7, 9, 5);
                for (let i = 0; i < 4; i++)
                  pipe(
                    t,
                    [v(s * 0.4 + (i - 1.5) * 0.05, 0.14, -0.27), v(s * 0.4 + (i - 1.5) * 0.065, 0.1, -0.37)],
                    [0.025, 0.008],
                    4,
                  );
              }
            },
            satin,
          );
          m.part(
            'ink',
            (t) => {
              for (const s of SIDES) {
                pipe(
                  t,
                  Array.from({ length: 11 }, (_, i) =>
                    v(s * 0.11 + cos((i / 10) * TAU) * 0.075, 0.55 + sin((i / 10) * TAU) * 0.075, -0.26),
                  ),
                  0.014,
                  4,
                );
                ball(t, s * 0.11, 0.55, -0.25, 0.022, 1, 6, 3);
              }
              rod(t, v(-0.035, 0.55, -0.27), v(0.035, 0.55, -0.27), 0.012, 4);
            },
            shiny,
          );
          m.part(
            'sunflower',
            (t) => {
              ball(t, 0, 0.62, 0.02, 0.24, 0.75, 13, 6);
              drum(t, 0, -0.01, 0.6, 0.63, 0.29, 15, 0.01);
            },
            shiny,
          );
          m.part('bulb', (t) => pipe(t, [v(0, 0.72, -0.18), v(0, 0.72, -0.25)], 0.065, 10), {
            glow: 1,
            casts: false,
          });
          m.lamp([0, 0.75, -0.5], 'bulb', 1, 2.4);
        }),
    );
  },
});

/** It was her grandmother's. */
export const scoop = piece({
  id: 'in_i203_4_scoop',
  name: 'Sofa made of a scoop',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: { w: size('How wide', 2.3, 1.4, 3, 0.1), skin: skin('steel') },
  build(o, m) {
    const h = o.w / 2;
    const q = [
      [0.62, 1.15],
      [0.66, 0.4],
      [0.42, 0.12],
      [-0.4, 0.1],
      [-0.72, 0.26],
    ] as const;
    m.part(
      o.skin,
      (t) => {
        for (const s of SIDES) {
          for (const e of [0, 0.09])
            facing2(
              t,
              q.map(([z, y]) => v(s * (h - e), y, z)),
            );
          for (let i = 0; i < 5; i++) {
            const [a, b] = [q[i]!, q[(i + 1) % 5]!];
            facing2(t, [
              v(s * h, a[1], a[0]),
              v(s * (h - 0.09), a[1], a[0]),
              v(s * (h - 0.09), b[1], b[0]),
              v(s * h, b[1], b[0]),
            ]);
          }
        }
        for (let i = 0; i < 4; i++) {
          const [a, b] = [q[i]!, q[i + 1]!];
          facing2(t, [v(-h, a[1], a[0]), v(h, a[1], a[0]), v(h, b[1], b[0]), v(-h, b[1], b[0])]);
          facing2(t, [
            v(-h, a[1] - 0.04, a[0] + 0.05),
            v(h, a[1] - 0.04, a[0] + 0.05),
            v(h, b[1] - 0.05, b[0] + 0.03),
            v(-h, b[1] - 0.05, b[0] + 0.03),
          ]);
        }
        const n = Math.round(o.w / 0.38);
        for (let i = 0; i < n; i++)
          pipe(
            t,
            [v(-h + (i + 0.5) * (o.w / n), 0.22, -0.66), v(-h + (i + 0.5) * (o.w / n), 0.24, -0.94)],
            [0.085, 0.03],
            5,
          );
        pipe(t, [v(-h, 1.15, 0.62), v(h, 1.15, 0.62)], 0.06, 8);
      },
      { gloss: 0.8, crease: 30 },
    );
    (['sunflower', 'tomato', 'lagoon'] as const).forEach((c, i) =>
      m.part(
        c,
        (t) => {
          const x = (i - 1) * (o.w * 0.29);
          soft(t, x - o.w * 0.135, x + o.w * 0.135, 0.3, 0.5, -0.42, 0.42, 0.08);
          soft(t, x - o.w * 0.13, x + o.w * 0.13, 0.46, 0.98, 0.34, 0.56, 0.08);
        },
        matt,
      ),
    );
    m.solid(-h, h, -0.72, 0.68, 1.1);
    m.place([-o.w * 0.29, 0.5, 0], 'rest', 'sit', 0);
    m.place([o.w * 0.29, 0.5, 0], 'rest', 'sit', 0);
  },
});

/** Lesson one, and two, and the exam. */
export const lesson = piece({
  id: 'in_i203_4_board',
  name: 'Digging, the theory',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('How wide', 2.8, 1.6, 4, 0.1) },
  build(o, m) {
    const w = o.w;
    m.part('larch', (t) => soft(t, -w / 2, w / 2, -0.75, 0.75, -0.06, 0, 0.02), satin);
    m.part('slateboard', (t) => slab(t, 0, -0.67, -0.065, w - 0.16, 1.34, 0.01), matt);
    m.part(
      'chalk',
      (t) => {
        // A hole. An arrow. A bigger hole.
        const line = (q: readonly (readonly [number, number])[], r = 0.014) =>
          pipe(
            t,
            q.map(([x, y]) => v(x, y, -0.074)),
            r,
            4,
          );
        line([
          [1.1, 0.1],
          [0.92, 0.1],
          [0.86, -0.12],
          [0.66, -0.12],
          [0.6, 0.1],
          [0.42, 0.1],
        ]);
        line([
          [0.28, 0],
          [0.02, 0],
        ]);
        line([
          [0.1, 0.07],
          [0.02, 0],
          [0.1, -0.07],
        ]);
        line([
          [-0.12, 0.1],
          [-0.28, 0.1],
          [-0.36, -0.36],
          [-0.98, -0.36],
          [-1.06, 0.1],
          [-1.22, 0.1],
        ]);
        squiggle(t, -0.6, 0.6, 0.48, -0.074, 0.03, 5);
        // Somebody small has drawn on it.
        line(
          Array.from(
            { length: 11 },
            (_, i) => [0.95 + cos((i / 10) * TAU) * 0.11, -0.45 + sin((i / 10) * TAU) * 0.11] as const,
          ),
          0.01,
        );
      },
      { casts: false, gloss: 0 },
    );
    m.part(
      'chalk',
      (t) => {
        for (const s of SIDES) ball(t, 0.95 + s * 0.04, -0.42, -0.074, 0.013, 1, 5, 3);
      },
      { casts: false },
    );
    m.toy(
      {
        name: 'digging, the theory',
        kind: 'once',
        secs: 2,
        sound: 'scratch',
        says: [
          'Page one: DOWN.',
          'Lesson two: what to say to the gas board.',
          'The exam’s a hole. You have to get out of it.',
        ],
      },
      () => m.part('tomato', (t) => bx(t, -w / 2 + 0.3, -0.68, -0.1, 0.18, 0.07, 0.07, 0.01)),
    );
  },
});

/** He looks after all seven. He is tired in a happy way. */
export const minder = piece({
  id: 'in_i203_4_minder',
  name: 'Minder, with oil bottles',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('periwinkle', 'Shirt') },
  build(o, m) {
    m.solidRound(0, 0, 0.3, 1.6);
    m.toy(
      {
        name: 'minder',
        kind: 'once',
        secs: 2.6,
        sound: 'glug',
        says: [
          'Oil at six, oil at ten, oil at two. They don’t half guzzle.',
          'Who’s a good digger? WHO’S a good digger?',
          'I tell them the story about the hole. It’s deep.',
        ],
      },
      () =>
        bod(m, {
          shirt: o.skin,
          skin: SKINTONES[4],
          hair: HAIRS[2],
          cut: 'short',
          wear: 'overalls',
          left: [72, 12],
          right: [58, 14],
          waves: { arm: 'left', by: 0.3, every: 0.8 },
          head: () => m.part('bark', (t) => ball(t, 0, -0.13, -0.09, 0.19, 0.75, 10, 5), matt),
          holds: {
            left: () => {
              m.part('ivory', (t) => pipe(t, [v(0, 0.14, -0.05), v(0, -0.12, -0.05)], 0.075, 10), shiny);
              m.part('ink', (t) => pipe(t, [v(0, 0.12, -0.05), v(0, -0.02, -0.05)], 0.077, 10), satin);
              m.part(
                'coral',
                (t) =>
                  pipe(
                    t,
                    [v(0, -0.12, -0.05), v(0, -0.18, -0.05), v(0, -0.23, -0.05)],
                    [0.07, 0.03, 0.025],
                    8,
                  ),
                satin,
              );
            },
          },
        }),
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I203-4',
  name: 'Digger works',
  w: 13.6,
  d: 8.6,
  h: 3.8,
  floor: 'concrete',
  paper: 'half',
  paint: {
    wall: 'periwinkle',
    wall2: 'navy',
    trim: 'sunflower',
    floor: 'apricot',
    floor2: 'larch',
    one: 'sunflower',
    two: 'tomato',
    three: 'lagoon',
    wood: 'larch',
  },
  says: [
    'Shh. Number five’s just gone off.',
    'They grow up so fast. That one was a wheelbarrow at Easter.',
    'I turned round and there was a pond.',
    'Mind the hole. And the hole. And — yes. That one.',
    'She’s got her mother’s scoop.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -0.2, w: 1.7, h: 2.3, c: 'tomato' },
    { kind: 'window', wall: 'back', along: -4.6, w: 2.2, h: 1.5, up: 1.7, bars: 'grid' },
    { kind: 'window', wall: 'back', along: 4.6, w: 2.2, h: 1.5, up: 1.7, bars: 'grid' },
    { kind: 'window', wall: 'left', along: -0.4, w: 2.4, h: 1.5, up: 1.7, bars: 'grid' },
    { kind: 'window', wall: 'front', along: 4.3, w: 1.9, h: 1.5, up: 1.1 },
    { kind: 'window', wall: 'front', along: -4.3, w: 1.9, h: 1.5, up: 1.1 },
  ],
  pieces: [
    { p: 'in_i203_4_digger', at: [4.6, 0, 2.7], deg: 10, o: { i: 0 } },
    { p: 'in_i203_4_digger', at: [2.5, 0, 3.0], deg: 6, o: { i: 1 } },
    { p: 'in_i203_4_digger', at: [0.8, 0, 3.05], deg: 2, o: { i: 2 } },
    { p: 'in_i203_4_digger', at: [-0.75, 0, 3.0], deg: -2, o: { i: 3 } },
    { p: 'in_i203_4_digger', at: [-2.1, 0, 2.85], deg: -8, o: { i: 4 } },
    { p: 'in_i203_4_digger', at: [-3.3, 0, 2.6], deg: -14, o: { i: 5 } },
    { p: 'in_i203_4_pit', at: [-3.9, 0, -0.5], deg: -10 },
    { p: 'in_i203_4_mole', at: [0.9, 0, -1.6], deg: 10 },
    { p: 'in_i203_4_scoop', at: [4.6, 0, -2.0], deg: 34 },
    { p: 'in_i203_4_minder', at: [-1.3, 0, 0.6], deg: 20 },
    { p: 'in_i203_4_board', wall: ['back', 0.6, 2.4], o: { w: 2.9 } },
    { p: 'in_w2_lunch', at: [-1.8, 0, -3.1], deg: -12, o: { skin: 'two' } },
    { p: 'in_w2_lamp', at: [1.0, 0, -0.2], o: { drop: 0.8, skin: 'sunflower' } },
    { p: 'in_w2_lamp', at: [4.2, 0, -1.7], o: { drop: 0.8, skin: 'sunflower' } },
    { p: 'in_doormat', at: [-0.2, 0, -3.95], o: { w: 1.4 } },
  ],
};
export default room;
