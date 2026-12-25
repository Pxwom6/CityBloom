import { piece, size, skin } from '../../../../inside/furniture';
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
  asleep,
  bod,
  disc,
  flat,
  flatCap,
  folk,
  HAIRS,
  lit,
  mat,
  matt,
  onWalls,
  rod,
  satin,
  shiny,
  SIDES,
  SKINTONES,
  slab,
  TAU,
} from './_works-two';

/** The barrel works: you are in one, and it rocks a little; so does everybody. */

/** A barrel on its end, `h` tall and `r` round its middle, staves and two pairs of hoops; open unless `lid`. */
function cask(
  m: RoomMaker,
  c: string,
  h: number,
  r: number,
  o: { lid?: boolean; hoops?: string; n?: number; x?: number; z?: number; y?: number } = {},
): void {
  const n = o.n ?? 14;
  const [x, y, z] = [o.x ?? 0, o.y ?? 0, o.z ?? 0];
  const e = r * 0.8;
  const line: P2[] = [
    p(e, y),
    p(r * 0.93, y + h * 0.24),
    p(r, y + h * 0.5),
    p(r * 0.93, y + h * 0.76),
    p(e, y + h),
  ];
  m.part(
    c,
    (t) => {
      lathe(
        t,
        [
          ...line,
          p(e * 0.9, y + h),
          p(e * 0.9, y + h * (o.lid ? 0.95 : 0.6)),
          p(0, y + h * (o.lid ? 0.95 : 0.6)),
        ],
        n,
        x,
        z,
      );
    },
    { gloss: 0.35, crease: 12 },
  );
  m.part(
    o.hoops ?? 'steel',
    (t) => {
      for (const [f, k] of [
        [0.07, 0.845],
        [0.28, 0.945],
        [0.72, 0.945],
        [0.93, 0.845],
      ] as const)
        lathe(
          t,
          [
            p(r * k, y + h * (f - 0.03)),
            p(r * k + r * 0.035, y + h * (f - 0.026)),
            p(r * k + r * 0.035, y + h * (f + 0.026)),
            p(r * k, y + h * (f + 0.03)),
          ],
          n,
          x,
          z,
        );
    },
    shiny,
  );
}

/** The hoops that hold the room together, right round it. */
export const hoops = piece({
  id: 'in_i201_2_hoops',
  name: 'Hoops round the room',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { w: size('Room’s width', 11.4, 6, 16, 0.1), d: size('Room’s depth', 9, 6, 13, 0.1) },
  build(o, m) {
    onWalls(m, 'round', o.w, o.d, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], (_, l) => {
      m.part(
        'steel',
        (t) => {
          for (const y of [0.42, 1.22, 3.5]) slab(t, 0, y, -0.035, l + 0.02, 0.2, 0.07);
        },
        { gloss: 1 },
      );
      m.part(
        'iron',
        (t) => {
          for (const y of [0.52, 1.32, 3.6])
            for (const s of SIDES)
              pipe(t, [v(s * (l / 2 - 0.16), y, -0.06), v(s * (l / 2 - 0.16), y, -0.09)], 0.035, 6);
        },
        satin,
      );
    });
  },
});

/** She has worked here nine years and it has never once touched the floor. */
export const hula = piece({
  id: 'in_i201_2_hula',
  name: 'Hoop tester',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('tomato', 'Shirt') },
  build(o, m) {
    m.part('honey', (t) => drum(t, 0, 0, 0, 0.14, 0.95, 26, 0.03), satin);
    m.part('white', (t) => hoop(t, 0, 0.142, 0, 0.8, 0.03, 26, 4), satin);
    m.step(-0.65, 0.65, -0.65, 0.65, 0.14);
    m.solidRound(0, 0, 0.32, 1.7);
    m.toy(
      {
        name: 'hoop tester',
        kind: 'once',
        secs: 5,
        sound: 'jukebox',
        says: [
          'This one’s for a big barrel. This one’s for me.',
          'Nine years. It has never touched the floor. I’m STARVING.',
          'It’s all in the hips. The invoices are in the drawer.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.14, 0], by: 0.1, every: 0.7 }, () =>
          m.move({ k: 'swing', axis: [1, 0, 0], at: [0, 0.14, 0], by: 0.07, every: 0.7, phase: 0.25 }, () =>
            m.at({ at: [0, 0.14, 0] }, () =>
              bod(m, {
                shirt: o.skin,
                skin: SKINTONES[3],
                hair: HAIRS[1],
                cut: 'curls',
                wear: 'overalls',
                left: [40, 78],
                right: [40, 78],
              }),
            ),
          ),
        );
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0.8, 0], rate: 1.4 }, () =>
          m.at({ at: [0.16, 0.82, 0], tip: 8 }, () => {
            m.part(
              'steel',
              (t) => {
                lathe(t, [p(0.52, -0.05), p(0.56, -0.045), p(0.56, 0.045), p(0.52, 0.05)], 24);
                lathe(t, [p(0.52, 0.05), p(0.515, 0), p(0.52, -0.05)], 24);
              },
              shiny,
            );
          }),
        );
        // Two more, on her arms, small.
        for (const s of SIDES)
          m.move({ k: 'spin', axis: [1, 0, 0], at: [s * 0.52, 1.2, -0.1], rate: 1.8 }, () =>
            m.part(
              s > 0 ? 'sunflower' : 'lagoon',
              (t) =>
                pipe(
                  t,
                  Array.from({ length: 13 }, (_, i) =>
                    v(s * 0.52, 1.12 + cos((i / 12) * TAU) * 0.16, -0.1 + sin((i / 12) * TAU) * 0.16),
                  ),
                  0.022,
                  5,
                ),
              shiny,
            ),
          );
      },
    );
    m.lamp([0, 2.2, -0.6], 'bulb', 1.6, 4);
  },
});

/** There's another one in it. */
export const nest = piece({
  id: 'in_i201_2_nest',
  name: 'Barrel with a barrel in it',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('oak') },
  build(o, m) {
    const cs = [o.skin, 'tomato', 'sunflower', 'lagoon', 'plum'];
    const hs = [1.25, 1.02, 0.82, 0.64, 0.48];
    m.toy(
      {
        name: 'barrel in a barrel',
        kind: 'once',
        secs: 5,
        sound: 'pop',
        says: [
          'There’s another one in it. And another. And… a mouse.',
          'It’s the same order. We just couldn’t find the bottom.',
          'Careful. We lost a Norman in there.',
        ],
      },
      () => {
        cask(m, cs[0]!, hs[0]!, 0.74, { n: 16 });
        for (let i = 1; i < 5; i++) {
          const up = [0, 0.62, 1.16, 1.6, 1.96][i]!;
          m.move({ k: 'bob', way: [0, up, 0], every: 5 }, () =>
            cask(m, cs[i]!, hs[i]!, 0.74 - i * 0.135, { y: 0.22 + i * 0.03, n: 13 - i }),
          );
        }
        m.move({ k: 'bob', way: [0, 2.12, 0], every: 5 }, () =>
          m.at({ at: [0, 0.44, 0], scale: 0.42 }, () =>
            folk(m, { c: 'mist', belly: 'snow', ear: 'round', inner: 'icing', tail: 'none', arms: 'wave' }),
          ),
        );
      },
    );
    m.solidRound(0, 0, 0.7, 1.3);
  },
});

/** Somebody lives in the one by the wall. We have stopped knocking. */
export const home = piece({
  id: 'in_i201_2_home',
  name: 'Barrel with a letterbox',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('larch'), door: skin('meadow', 'Door') },
  build(o, m) {
    cask(m, o.skin, 1.75, 0.92, { n: 18, lid: true, hoops: 'brass' });
    m.solidRound(0, 0, 0.92, 2);
    // Door, step, bell, number.
    m.part(
      o.door,
      (t) => {
        facing(
          t,
          [
            v(-0.32, 0.12, -0.9),
            v(0.32, 0.12, -0.9),
            v(0.34, 0.8, -0.965),
            v(0.24, 1.08, -0.955),
            v(0, 1.2, -0.95),
            v(-0.24, 1.08, -0.955),
            v(-0.34, 0.8, -0.965),
          ],
          [0, 0, -1],
        );
        pipe(
          t,
          [
            v(-0.34, 0.08, -0.9),
            v(-0.36, 0.8, -0.95),
            v(-0.25, 1.1, -0.94),
            v(0, 1.23, -0.935),
            v(0.25, 1.1, -0.94),
            v(0.36, 0.8, -0.95),
            v(0.34, 0.08, -0.9),
          ],
          0.045,
          5,
        );
      },
      shiny,
    );
    m.part('terracotta', (t) => soft(t, -0.42, 0.42, 0, 0.1, -1.24, -0.7, 0.02), satin);
    m.part(
      'gold',
      (t) => {
        ball(t, -0.24, 0.62, -0.99, 0.045, 1, 8, 5);
        drum(t, 0.52, -0.84, 1.14, 1.2, 0.06, 8, 0.01);
      },
      shiny,
    );
    m.part(
      'terracotta',
      (t) => {
        drum(t, 0.4, 0.2, 1.62, 2.1, 0.13, 10, 0.01);
        drum(t, 0.4, 0.2, 2.08, 2.18, 0.17, 10, 0.02);
      },
      satin,
    );
    for (let i = 0; i < 3; i++)
      m.move(
        { k: 'ride', way: [0.12, 0.85, 0], every: 3, phase: i / 3 },
        () =>
          m.move(
            { k: 'flicker', at: [0.4, 2.3, 0.2], by: 0.1, rate: 0.4, rise: 0.05 },
            () =>
              m.part('snow', (t) => ball(t, 0.4, 2.3, 0.2, 0.09 + i * 0.03, 0.9, 7, 4), {
                gloss: 0,
                casts: false,
              }),
            false,
          ),
        false,
      );
    // A window with a lamp behind the curtain, and a pot.
    m.at({ deg: 44 }, () => {
      m.part(
        'bulb',
        (t) =>
          facing(
            t,
            [v(-0.2, 0.75, -0.965), v(0.2, 0.75, -0.965), v(0.2, 1.12, -0.94), v(-0.2, 1.12, -0.94)],
            [0, 0, -1],
          ),
        { glow: 0.85, casts: false },
      );
      m.part(
        'snow',
        (t) => {
          pipe(
            t,
            [
              v(-0.22, 0.73, -0.96),
              v(-0.22, 1.14, -0.93),
              v(0.22, 1.14, -0.93),
              v(0.22, 0.73, -0.96),
              v(-0.22, 0.73, -0.96),
            ],
            0.03,
            5,
          );
          rod(t, v(0, 0.74, -0.975), v(0, 1.12, -0.95), 0.014, 4);
        },
        satin,
      );
      m.part(
        'tomato',
        (t) => {
          for (const s of SIDES)
            facing(
              t,
              [
                v(s * 0.2, 1.12, -0.95),
                v(s * 0.06, 1.12, -0.95),
                v(s * 0.17, 0.85, -0.975),
                v(s * 0.2, 0.76, -0.975),
              ],
              [0, 0, -1],
            );
        },
        matt,
      );
    });
    m.at({ at: [0.68, 0, -0.86] }, () => {
      m.part('blue', (t) => drum(t, 0, 0, 0, 0.2, 0.11, 10, 0.01, 0.14), satin);
      m.part('leaf', (t) => ball(t, 0, 0.28, 0, 0.14, 0.9, 8, 5), matt);
      m.part('sunflower', (t) => {
        for (const [x, y, z] of [
          [0, 0.42, -0.04],
          [0.09, 0.35, -0.08],
          [-0.09, 0.34, -0.06],
        ] as const)
          ball(t, x, y, z, 0.045, 1, 6, 4);
      });
    });
    m.toy(
      {
        name: 'letterbox',
        kind: 'once',
        secs: 3,
        sound: 'squeak',
        says: [
          '“Not today, thank you.”',
          '“We’ve GOT a barrel.”',
          '“No, there’s no Norman here. …Who’s asking for Norman?”',
        ],
      },
      () => {
        m.part(
          'ink',
          (t) =>
            facing(
              t,
              [v(-0.17, 0.62, -0.972), v(0.17, 0.62, -0.972), v(0.17, 0.8, -0.975), v(-0.17, 0.8, -0.975)],
              [0, 0, -1],
            ),
          matt,
        );
        m.move({ k: 'bob', way: [0, 0.17, -0.06], every: 3 }, () =>
          m.part('gold', (t) => soft(t, -0.2, 0.2, 0.6, 0.82, -1.01, -0.985, 0.01), shiny),
        );
        appears(m, [0, 0.71, -0.98], () => {
          m.part(
            'snow',
            (t) => {
              for (const s of SIDES) ball(t, s * 0.08, 0.71, -0.965, 0.06, 1, 8, 5);
            },
            { glow: 0.4 },
          );
          m.part(
            'ink',
            (t) => {
              for (const s of SIDES) ball(t, s * 0.08 + 0.01, 0.71, -1.015, 0.03, 1, 6, 4);
            },
            shiny,
          );
        });
      },
    );
    m.lamp([-0.7, 1.0, -1.2], 'bulb', 1.1, 2.6);
  },
});

/** It is only wind and pegs, and it only knows the one. */
export const organ = piece({
  id: 'in_i201_2_organ',
  name: 'Barrel organ',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('plum') },
  build(o, m) {
    m.part(o.skin, (t) => soft(t, -0.85, 0.85, 0.42, 0.62, -0.42, 0.42, 0.04), shiny);
    m.part(
      'gold',
      (t) => {
        soft(t, -0.88, 0.88, 0.58, 0.65, -0.45, 0.45, 0.02);
        for (let i = 0; i < 9; i++)
          drum(t, 0.62 - i * 0.155, 0.22, 1.05, 1.5 + (i < 5 ? i : 8 - i) * 0.13, 0.058, 8, 0.01);
      },
      shiny,
    );
    m.part('ink', (t) => {
      for (let i = 0; i < 9; i++)
        facing(
          t,
          [
            v(0.62 - i * 0.155 - 0.03, 1.2, 0.16),
            v(0.62 - i * 0.155 + 0.03, 1.2, 0.16),
            v(0.62 - i * 0.155 + 0.03, 1.27, 0.16),
            v(0.62 - i * 0.155 - 0.03, 1.27, 0.16),
          ],
          [0, 0, -1],
        );
    });
    m.part(
      'tomato',
      (t) => {
        for (const s of SIDES) {
          pipe(
            t,
            Array.from({ length: 13 }, (_, i) =>
              v(cos((i / 12) * TAU) * 0.3 - 0.4, 0.32 + sin((i / 12) * TAU) * 0.3, s * 0.48),
            ),
            0.035,
            5,
          );
          for (let k = 0; k < 4; k++)
            rod(
              t,
              v(-0.4 + cos((k / 4) * 3.14) * 0.29, 0.32 + sin((k / 4) * 3.14) * 0.29, s * 0.48),
              v(-0.4 - cos((k / 4) * 3.14) * 0.29, 0.32 - sin((k / 4) * 3.14) * 0.29, s * 0.48),
              0.016,
              4,
            );
        }
        soft(t, 0.62, 0.72, 0, 0.44, -0.3, 0.3, 0.02);
      },
      satin,
    );
    m.toy(
      {
        name: 'barrel organ',
        kind: 'once',
        secs: 6,
        sound: 'musicbox',
        says: [
          'It only knows one tune. So does he.',
          'Requests? He’ll turn it faster.',
          'He’s never let go. The tune never tells him when.',
        ],
      },
      () => {
        // The barrel, round and round, with its pegs.
        m.move({ k: 'spin', axis: [1, 0, 0], at: [0, 0.92, -0.08], rate: 0.45 }, () => {
          m.part(
            'honey',
            (t) =>
              pipe(
                t,
                [
                  v(-0.72, 0.92, -0.08),
                  v(-0.36, 0.92, -0.08),
                  v(0, 0.92, -0.08),
                  v(0.36, 0.92, -0.08),
                  v(0.72, 0.92, -0.08),
                ],
                [0.24, 0.285, 0.3, 0.285, 0.24],
                14,
              ),
            { gloss: 0.4, crease: 12 },
          );
          m.part(
            'steel',
            (t) => {
              for (const x of [-0.62, -0.3, 0.3, 0.62])
                pipe(
                  t,
                  [v(x - 0.03, 0.92, -0.08), v(x + 0.03, 0.92, -0.08)],
                  Math.abs(x) > 0.5 ? 0.268 : 0.302,
                  14,
                );
            },
            shiny,
          );
          m.part('coal', (t) => {
            for (let i = 0; i < 22; i++) {
              const a = i * 2.4;
              const x = -0.5 + ((i * 7) % 11) * 0.1;
              rod(
                t,
                v(x, 0.92 + cos(a) * 0.28, -0.08 + sin(a) * 0.28),
                v(x, 0.92 + cos(a) * 0.335, -0.08 + sin(a) * 0.335),
                0.014,
                4,
              );
            }
          });
          m.part(
            'chrome',
            (t) => {
              rod(t, v(-0.72, 0.92, -0.08), v(-0.95, 0.92, -0.08), 0.03, 6);
              rod(t, v(-0.95, 0.92, -0.08), v(-0.95, 1.12, -0.08), 0.028, 6);
              rod(t, v(-0.95, 1.12, -0.08), v(-1.1, 1.12, -0.08), 0.034, 6);
            },
            shiny,
          );
        });
        for (let i = 0; i < 4; i++)
          m.move({ k: 'ride', way: [(i % 2) * 0.4 - 0.2, 0.9, 0], every: 1.6, phase: i / 4 }, () =>
            appears(m, [0.45 - i * 0.3, 2.1, 0.2], () =>
              m.part(
                i % 2 ? 'neonyellow' : 'neonpink',
                (t) => {
                  ball(t, 0.45 - i * 0.3, 2.1, 0.2, 0.075, 0.8, 8, 5);
                  rod(t, v(0.51 - i * 0.3, 2.1, 0.2), v(0.51 - i * 0.3, 2.38, 0.2), 0.014, 4);
                },
                lit,
              ),
            ),
          );
        m.at({ at: [-1.22, 0, 0.12], deg: -62 }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.06, every: 1.1 }, () =>
            bod(m, {
              shirt: 'snow',
              skin: SKINTONES[2],
              hair: HAIRS[3],
              cut: 'short',
              trousers: 'navy',
              left: [58, 10],
              right: [70, -10],
              head: () => {
                flatCap(m, 'tomato');
                m.part(
                  'snow',
                  (t) =>
                    pipe(
                      t,
                      [
                        v(-0.2, -0.05, -0.23),
                        v(-0.08, -0.07, -0.28),
                        v(0, -0.06, -0.29),
                        v(0.08, -0.07, -0.28),
                        v(0.2, -0.05, -0.23),
                      ],
                      [0.015, 0.05, 0.03, 0.05, 0.015],
                      6,
                    ),
                  matt,
                );
              },
              body: () => m.part('tomato', (t) => soft(t, -0.18, 0.18, 0.55, 0.95, -0.19, -0.15, 0.03), matt),
            }),
          ),
        );
      },
    );
    m.solid(-0.9, 0.9, -0.5, 0.5, 1.6);
    m.solidRound(-1.22, 0.12, 0.25, 1.5);
  },
});

/** To and fro, to and fro. He thinks it is him doing it. */
export const roller = piece({
  id: 'in_i201_2_roller',
  name: 'Dog on a barrel',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: { skin: skin('snow', 'Dog') },
  build(o, m) {
    const [r, go] = [0.42, 1.5];
    m.part('sunflower', (t) => mat(t, -go / 2 - 0.55, go / 2 + 0.55, -0.5, 0.5, 0.02), flat);
    m.toy(
      {
        name: 'dog on a barrel',
        on: true,
        sound: 'woof',
        says: [
          'Heel. No — wheel. No — oh, well done.',
          'We put the wedges in once. He took them out.',
          'He’s gone eleven miles and he’s still here.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [go, 0, 0], every: 5 }, () => {
          m.move(
            { k: 'swing', axis: [0, 0, 1], at: [-go / 2, r, 0], by: go / 2 / r, every: 5, phase: 0.25 },
            () => {
              m.part(
                'oak',
                (t) =>
                  pipe(
                    t,
                    [
                      v(-go / 2, r, -0.5),
                      v(-go / 2, r, -0.25),
                      v(-go / 2, r, 0),
                      v(-go / 2, r, 0.25),
                      v(-go / 2, r, 0.5),
                    ],
                    [r * 0.8, r * 0.95, r, r * 0.95, r * 0.8],
                    14,
                  ),
                { gloss: 0.4, crease: 12 },
              );
              m.part(
                'steel',
                (t) => {
                  for (const z of [-0.42, -0.2, 0.2, 0.42])
                    pipe(
                      t,
                      [v(-go / 2, r, z - 0.03), v(-go / 2, r, z + 0.03)],
                      Math.abs(z) > 0.3 ? r * 0.9 : r * 1.0,
                      14,
                    );
                },
                shiny,
              );
              m.part(
                'tomato',
                (t) =>
                  facing(
                    t,
                    Array.from({ length: 10 }, (_, i) =>
                      v(-go / 2 + cos((i / 10) * TAU) * r * 0.45, r + sin((i / 10) * TAU) * r * 0.45, -0.505),
                    ),
                    [0, 0, -1],
                  ),
                matt,
              );
            },
          );
          m.move({ k: 'bob', way: [0, 0.05, 0], every: 0.4 }, () =>
            m.at({ at: [-go / 2, r * 2, 0], deg: 62 }, () => {
              m.part(
                o.skin,
                (t) => {
                  pipe(t, [v(0, 0.4, 0.24), v(0, 0.42, -0.14)], [0.15, 0.17], 9);
                  ball(t, 0, 0.66, -0.26, 0.17, 0.95, 10, 6);
                  ball(t, 0, 0.61, -0.41, 0.085, 0.85, 8, 4);
                  for (const s of SIDES)
                    for (const z of [-0.12, 0.2])
                      pipe(t, [v(s * 0.09, 0.36, z), v(s * 0.09, 0.03, z * 0.8)], [0.055, 0.05], 6);
                },
                { gloss: 0.1 },
              );
              m.part(
                'walnut',
                (t) => {
                  for (const s of SIDES)
                    pipe(
                      t,
                      bend([s * 0.1, 0.8, -0.24], [s * 0.26, 0.82, -0.24], [s * 0.2, 0.56, -0.26], 3),
                      [0.04, 0.06, 0.06, 0.035],
                      6,
                    );
                  ball(t, 0.05, 0.5, 0.12, 0.13, 0.8, 8, 4);
                  pipe(t, [v(0, 0.46, 0.36), v(0, 0.62, 0.46), v(0, 0.74, 0.44)], [0.045, 0.035, 0.018], 5);
                },
                { gloss: 0.1 },
              );
              m.part(
                'ink',
                (t) => {
                  ball(t, 0, 0.65, -0.49, 0.032, 0.9, 6, 3);
                  for (const s of SIDES) ball(t, s * 0.06, 0.72, -0.41, 0.022, 1.2, 6, 3);
                },
                shiny,
              );
              m.part(
                'tomato',
                (t) => {
                  pipe(t, [v(0, 0.54, -0.14), v(0, 0.5, -0.22)], 0.13, 10);
                  soft(t, -0.025, 0.025, 0.5, 0.58, -0.49, -0.44, 0.01);
                },
                satin,
              );
            }),
          );
        });
      },
    );
  },
});

/** Next year's suit. It comes in oak. */
export const suit = piece({
  id: 'in_i201_2_suit',
  name: 'Barrel, worn',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('oak') },
  build(o, m) {
    m.toy(
      {
        name: 'barrel, worn',
        kind: 'once',
        secs: 3,
        sound: 'boing',
        says: [
          'It’s oak. It’s breathable. It’s very hard to sit.',
          'No, I’ve got clothes. I just like the pockets.',
          'Does my bung look big in this?',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.55, every: 1.6 }, () => {
          bod(m, {
            shirt: SKINTONES[1],
            skin: SKINTONES[1],
            hair: HAIRS[1],
            cut: 'short',
            trousers: SKINTONES[1],
            shoes: 'tomato',
            left: [20, 52],
            right: [150, 24],
            waves: { arm: 'right', by: 0.3, every: 0.5 },
            holds: {
              right: () =>
                m.part(
                  'ink',
                  (t) => {
                    drum(t, 0, -0.02, -0.12, -0.1, 0.2, 14, 0.005);
                    drum(t, 0, -0.02, -0.34, -0.11, 0.125, 14, 0.01);
                  },
                  satin,
                ),
            },
          });
          m.at({ at: [0, 0.22, 0] }, () => cask(m, o.skin, 0.7, 0.42, { n: 14, lid: true }));
          m.part(
            'tomato',
            (t) => {
              for (const s of SIDES)
                pipe(t, [v(s * 0.17, 0.9, -0.28), v(s * 0.2, 1.06, -0.05), v(s * 0.17, 0.9, 0.28)], 0.03, 5);
            },
            satin,
          );
        }),
    );
    m.solidRound(0, 0, 0.44, 1.7);
  },
});

/** Six at the bottom, and at the top the only one doing any work. */
export const stack = piece({
  id: 'in_i201_2_stack',
  name: 'Stack, with a cat',
  shelf: 'work',
  zero: 'middle',
  params: { skin: skin('oak'), cat: skin('ginger', 'Cat') },
  build(o, m) {
    const r = 0.46;
    const at: [number, number][] = [
      [-1, r],
      [0, r],
      [1, r],
      [-0.5, r * 2.72],
      [0.5, r * 2.72],
      [0, r * 4.44],
    ];
    at.forEach(([k, y], i) => {
      const x = k * r * 2.02;
      m.part(
        i % 2 ? o.skin : 'larch',
        (t) =>
          pipe(
            t,
            [v(x, y, -0.62), v(x, y, -0.3), v(x, y, 0), v(x, y, 0.3), v(x, y, 0.62)],
            [r * 0.82, r * 0.96, r, r * 0.96, r * 0.82],
            13,
          ),
        { gloss: 0.35, crease: 12 },
      );
      m.part(
        'steel',
        (t) => {
          for (const z of [-0.54, -0.26, 0.3])
            pipe(t, [v(x, y, z - 0.035), v(x, y, z + 0.035)], z === -0.54 ? r * 0.9 : r * 0.995, 13);
        },
        shiny,
      );
      m.part(
        (['tomato', 'sunflower', 'lagoon', 'meadow', 'plum', 'tomato'] as const)[i]!,
        (t) => {
          facing(
            t,
            Array.from({ length: 11 }, (_, q) =>
              v(x + cos((q / 11) * TAU) * r * 0.46, y + sin((q / 11) * TAU) * r * 0.46, -0.627),
            ),
            [0, 0, -1],
          );
        },
        matt,
      );
    });
    m.toy(
      {
        name: 'cat on a barrel',
        kind: 'once',
        secs: 3,
        sound: 'meow',
        says: ['She’s stock control. None of it has moved.', '(Prrrr. The whole stack hums.)'],
      },
      () =>
        m.move(
          { k: 'flicker', at: [0, r * 5.4, 0], by: 0.05, rate: 0.35 },
          () =>
            m.at({ at: [0, r * 5.36, 0] }, () => {
              m.part(
                o.cat,
                (t) => {
                  ball(t, -0.04, 0.13, 0, 0.3, 0.6, 12, 6);
                  ball(t, 0.24, 0.17, -0.16, 0.15, 0.9, 10, 6);
                  for (const s of SIDES)
                    facing(
                      t,
                      [
                        v(0.24 + s * 0.04, 0.27, -0.2),
                        v(0.24 + s * 0.13, 0.25, -0.2),
                        v(0.24 + s * 0.1, 0.38, -0.18),
                      ],
                      [0, 0, -1],
                    );
                  for (const s of SIDES)
                    facing(
                      t,
                      [
                        v(0.24 + s * 0.04, 0.27, -0.2),
                        v(0.24 + s * 0.13, 0.25, -0.2),
                        v(0.24 + s * 0.1, 0.38, -0.18),
                      ],
                      [0, 0, 1],
                    );
                  pipe(
                    t,
                    bend([-0.3, 0.1, 0.05], [-0.5, 0.0, -0.3], [-0.42, -0.42, -0.42], 5),
                    [0.055, 0.055, 0.05, 0.05, 0.045, 0.03],
                    6,
                  );
                },
                matt,
              );
              m.at({ at: [0.24, 0, -0.16] }, () => asleep(m, 0.18, -0.145, 0.055, 0.03));
            }),
          false,
        ),
    );
    m.solid(-r * 3, r * 3, -0.64, 0.64, 2);
  },
});

/** It hangs straight down. It is everything else that doesn't. */
export const lantern = piece({
  id: 'in_i201_2_lantern',
  name: 'Swinging lantern',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: { drop: size('How far down', 1.3, 0.4, 2.6, 0.1), skin: skin('brass') },
  build(o, m) {
    const y = -o.drop;
    m.toy(
      {
        name: 'lantern',
        dusk: true,
        sound: 'creak',
        says: ['Port a bit. Starboard a bit. Tea.', 'It’s not swinging. We are.'],
      },
      () =>
        m.move(
          { k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.15, every: 4 },
          () => {
            m.part('ink', (t) => rod(t, v(0, 0, 0), v(0, y + 0.2, 0), 0.012, 4), { casts: false });
            m.part(
              o.skin,
              (t) => {
                drum(t, 0, 0, y + 0.06, y + 0.1, 0.17, 12, 0.01);
                drum(t, 0, 0, y + 0.1, y + 0.2, 0.05, 10, 0.01, 0.13);
                drum(t, 0, 0, y - 0.24, y - 0.18, 0.17, 12, 0.01);
                for (let i = 0; i < 4; i++)
                  rod(
                    t,
                    v(cos(i * 1.571) * 0.14, y - 0.2, sin(i * 1.571) * 0.14),
                    v(cos(i * 1.571) * 0.14, y + 0.08, sin(i * 1.571) * 0.14),
                    0.014,
                    4,
                  );
              },
              shiny,
            );
            m.part('bulb', (t) => ball(t, 0, y - 0.05, 0, 0.115, 1.05, 10, 6), lit);
            m.lamp([0, y - 0.1, 0], 'flame', 1.7, 4.6);
          },
          false,
        ),
    );
  },
});

/** The tea goes with the room. */
export const table = piece({
  id: 'in_i201_2_table',
  name: 'Barrel with the tea on',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_, m) {
    cask(m, 'larch', 0.78, 0.44, { n: 14, lid: true });
    m.part('oak', (t) => drum(t, 0, 0, 0.78, 0.84, 0.72, 22, 0.02), satin);
    m.solidRound(0, 0, 0.72, 0.85);
    m.toy(
      {
        name: 'tea',
        kind: 'once',
        secs: 4,
        sound: 'slide',
        says: ['Wait for it… wait for it… and it’s back.', 'You don’t drink it. You meet it.'],
      },
      () => {
        m.move(
          { k: 'bob', way: [0.9, 0, 0], every: 4 },
          () => {
            m.part(
              'lagoon',
              (t) => {
                drum(t, -0.45, -0.18, 0.84, 1.02, 0.09, 11, 0.01);
                pipe(t, bend([-0.36, 0.98, -0.18], [-0.24, 0.95, -0.18], [-0.36, 0.88, -0.18], 4), 0.016, 5);
              },
              shiny,
            );
            m.part('coffee', (t) => disc(t, -0.45, 1.005, -0.18, 0.08, 9), flat);
          },
          false,
        );
        m.move(
          { k: 'bob', way: [-0.8, 0, 0], every: 4.6 },
          () =>
            m.part(
              'icing',
              (t) => {
                drum(t, 0.4, 0.2, 0.84, 0.91, 0.13, 12, 0.02);
                ball(t, 0.4, 0.95, 0.2, 0.05, 1, 7, 4);
              },
              shiny,
            ),
          false,
        );
      },
    );
    for (const s of SIDES)
      m.at({ at: [s * 1.05, 0, 0.1] }, () => {
        m.part('oak', (t) => pipe(t, [v(0, 0, 0), v(0, 0.22, 0), v(0, 0.44, 0)], [0.24, 0.29, 0.24], 12), {
          gloss: 0.35,
          crease: 12,
        });
        m.part('tomato', (t) => drum(t, 0, 0, 0.44, 0.5, 0.25, 14, 0.02), matt);
        m.solidRound(0, 0, 0.27, 0.5);
        m.place([0, 0.5, 0], 'eat', 'sit', s * 90);
      });
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I201-2',
  name: 'Barrel works',
  w: 11.4,
  d: 9,
  h: 3.9,
  shape: 'round',
  floor: 'boards',
  paper: 'planks',
  paint: {
    wall: 'honey',
    wall2: 'honey',
    trim: 'pine',
    floor: 'larch',
    floor2: 'honey',
    one: 'tomato',
    two: 'lagoon',
    three: 'meadow',
    wood: 'oak',
  },
  says: [
    'Is it me or is it rolling?',
    'It’s fine. It’s only downhill till Thursday.',
    'I’ve got my sea legs. I got them on a Tuesday, in a barrel.',
    'Mind the bung. If that goes we’re all going.',
    'Nice and round. No corners to sweep.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.6, h: 2.3, c: 'pine' },
    { kind: 'window', wall: 5, along: 0, w: 1.4, h: 1.4, up: 1.75, top: 'round', bars: 'cross' },
    { kind: 'window', wall: 9, along: 0, w: 1.4, h: 1.4, up: 1.75, top: 'round', bars: 'cross' },
    { kind: 'window', wall: 3, along: 0, w: 1.4, h: 1.4, up: 1.75, top: 'round', bars: 'cross' },
    { kind: 'window', wall: 1, along: 0, w: 1.3, h: 1.4, up: 1 },
    { kind: 'window', wall: 13, along: 0, w: 1.3, h: 1.4, up: 1 },
  ],
  pieces: [
    { p: 'in_i201_2_hoops', at: [0, 0, 0], o: { w: 11.4, d: 9 } },
    { p: 'in_i201_2_stack', at: [0.2, 0, 3.5] },
    { p: 'in_i201_2_home', at: [3.55, 0, 1.75], deg: 36 },
    { p: 'in_i201_2_organ', at: [-3.0, 0, 1.9], deg: -28 },
    { p: 'in_i201_2_hula', at: [0.3, 0, 0.6] },
    { p: 'in_i201_2_nest', at: [-4.2, 0, -0.9], deg: 0 },
    { p: 'in_i201_2_suit', at: [1.0, 0, -2.35], deg: 6 },
    { p: 'in_i201_2_roller', at: [-2.1, 0, -2.0], deg: -8 },
    { p: 'in_i201_2_table', at: [2.9, 0, -2.2], deg: 10 },
    { p: 'in_i201_2_lantern', at: [-2.4, 0, -0.6], o: { drop: 1.3 } },
    { p: 'in_i201_2_lantern', at: [2.6, 0, -1.2], o: { drop: 1.5 } },
    { p: 'in_doormat', at: [0, 0, -4.05], o: { w: 1.4 } },
  ],
};
export default room;
