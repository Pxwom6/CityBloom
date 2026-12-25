import { count, pick, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  dome,
  drum,
  facing,
  heart,
  hoop,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  v,
  type P2,
  type V3,
} from '../../../../inside/shapes';
import { cup } from '../../../kit/shelves/insideHome';
import {
  shiny,
  satin,
  matt,
  flat,
  lit,
  TAU,
  SIDES,
  bx,
  egg,
  rod,
  plate,
  loop,
  someone,
  smile,
  eyes,
  facing2,
  townie,
} from './_works-three';

/** The wind tunnel: always on, always from the left; and at two o'clock, a pig. */

/** Everything here blows this way: to −x, which is the right of the picture. */
const BLOWN = -1;

/** The fan: as tall as the wall, in its cage, with ribbons to show which way it is going. */
export const fan = piece({
  id: 'in_i221_2_fan',
  name: 'The big fan',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    r: size('How big', 1.6, 0.8, 2, 0.05),
    skin: skin('tomato'),
    blades: skin('sunflower', 'The blades'),
  },
  build(o, m) {
    const r = o.r;
    const y = r + 0.22;
    // Made facing the street and turned by the recipe; its wind is −z here.
    m.part(
      o.skin,
      (t) => {
        loop(t, 0, y, 0, r + 0.1, 0.17, 30, 8);
        for (const s of SIDES)
          soft(t, s * r * 0.72 - 0.18, s * r * 0.72 + 0.18, 0, 0.6, -0.3, 0.45, 0.06, true);
      },
      shiny,
    );
    m.part('gunmetal', (t) => pipe(t, [v(0, y, 0.05), v(0, y, 0.6)], [r * 0.24, r * 0.3], 14), satin);
    m.solid(-r - 0.1, r + 0.1, -0.35, 0.5, y + r);
    m.toy(
      {
        name: 'big fan',
        on: true,
        sound: 'whirr',
        says: [
          'It only has one setting. The setting is “Tuesday”.',
          'Hold on to your— never mind.',
          'You could turn it off. Then where would we be? Quiet.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 0, 1], at: [0, y, 0], rate: 0.7 }, () => {
          m.part(
            o.blades,
            (t) => {
              for (let i = 0; i < 5; i++) {
                const a = (i / 5) * TAU;
                const at = (k: number, w: number, z: number): V3 =>
                  v(cos(a + w) * r * k, y + sin(a + w) * r * k, z);
                const q = [
                  at(0.14, -0.3, 0.06),
                  at(0.6, -0.26, 0.1),
                  at(0.9, -0.12, 0.08),
                  at(0.93, 0.18, -0.04),
                  at(0.62, 0.3, -0.1),
                  at(0.14, 0.4, -0.06),
                ];
                facing2(t, q);
                facing2(
                  t,
                  q.map((e) => v(e[0], e[1], e[2] + 0.02)),
                );
              }
            },
            { gloss: 0.8, crease: 30 },
          );
          m.part('snow', (t) => plate(t, 0, y, 0, r * 0.17, 0.16, 16), shiny);
        });
        for (let i = 0; i < 5; i++) {
          const a = 0.5 + (i / 5) * TAU;
          const [x, yy] = [cos(a) * r * 0.82, y + sin(a) * r * 0.82];
          m.move(
            {
              k: 'swing',
              axis: [cos(a), sin(a), 0],
              at: [x, yy, -0.2],
              by: 0.16,
              every: 0.5 + i * 0.07,
              phase: i * 0.2,
            },
            () =>
              m.part(
                ['pool', 'flamingo', 'sunflower', 'leaf', 'plum'][i]!,
                (t) => {
                  for (let k = 0; k < 7; k++) {
                    const [a0, a1] = [k / 7, (k + 1) / 7];
                    const w = (u: number) => sin(u * 9 + i) * 0.09 * u;
                    facing2(t, [
                      v(x + w(a0), yy + 0.045, -0.2 - a0 * 1.2),
                      v(x + w(a1), yy + 0.045, -0.2 - a1 * 1.2),
                      v(x + w(a1), yy - 0.045, -0.2 - a1 * 1.2),
                      v(x + w(a0), yy - 0.045, -0.2 - a0 * 1.2),
                    ]);
                  }
                },
                { gloss: 0.4, casts: false, crease: 80 },
              ),
          );
        }
      },
    );
    m.part(
      'chrome',
      (t) => {
        for (const k of [0.4, 0.72]) loop(t, 0, y, -0.18, r * k, 0.02, 26, 4);
        for (let i = 0; i < 8; i++)
          rod(
            t,
            v(cos((i / 8) * TAU) * r * 0.1, y + sin((i / 8) * TAU) * r * 0.1, -0.2),
            v(cos((i / 8) * TAU) * (r + 0.06), y + sin((i / 8) * TAU) * (r + 0.06), -0.14),
            0.02,
            4,
          );
      },
      shiny,
    );
  },
});

/** The subject. He was promised. */
export const pig = piece({
  id: 'in_i221_2_pig',
  name: 'Pig, at two o’clock',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1.25, 0.7, 1.8, 0.05), up: size('How high he gets', 0.85, 0.3, 1.6, 0.05) },
  build(o, m) {
    m.part(
      'blue',
      (t) => {
        drum(t, 0, 0, 0, 0.12, 0.75, 24, 0.04);
        pipe(t, [v(0, 0.1, 0), v(0, 0.62, 0)], [0.2, 0.13], 12);
        drum(t, 0, 0, 0.58, 0.68, 0.62, 24, 0.03);
      },
      satin,
    );
    m.part('sunflower', (t) => lathe(t, [p(0.625, 0.6), p(0.63, 0.63), p(0.625, 0.66)], 24), flat);
    m.solidRound(0, 0, 0.72, 1.6);
    // The smoke: lines of it, over and under him, to see how he goes.
    for (let i = 0; i < 9; i++) {
      const row = i % 3;
      const y = 0.95 + row * 0.42;
      m.move({ k: 'ride', way: [BLOWN * 3.6, 0, 0], every: 2.4, phase: i / 9 }, () =>
        m.part(
          'paper',
          (t) => {
            const z = -0.62 - (i % 2) * 0.2;
            pipe(
              t,
              bend([1.8, y, z], [1.45, y + 0.06, z], [1.05, y, z], 4),
              [0.012, 0.03, 0.032, 0.02, 0.006],
              5,
            );
          },
          { ...lit, glow: 0.35 },
        ),
      );
    }
    m.toy(
      {
        name: 'pig',
        sound: 'whee',
        says: [
          'They said when pigs fly. We said two o’clock.',
          'Up he goes!',
          'He’s got a list of things people promised.',
          'Your mum will have to tidy your room now.',
        ],
      },
      () =>
        m.move({ k: 'open', way: [0, o.up, 0] }, () =>
          m.move({ k: 'bob', way: [0, 0.07, 0], every: 1.7 }, () =>
            m.at({ at: [0, 0.68, 0], deg: -52, scale: o.s }, () => {
              const c = 'flamingo';
              m.part(
                c,
                (t) => {
                  egg(t, 0, 0.42, 0.08, 0.33, 0.31, 0.44, 15, 9);
                  egg(t, 0, 0.6, -0.36, 0.26, 0.245, 0.23, 13, 8);
                  pipe(t, [v(0, 0.55, -0.52), v(0, 0.54, -0.66)], [0.13, 0.115], 11);
                  for (const s of SIDES)
                    for (const z of [-0.18, 0.32])
                      pipe(t, [v(s * 0.17, 0.24, z), v(s * 0.18, 0.02, z)], [0.09, 0.075], 8);
                  const tail: V3[] = [];
                  for (let i = 0; i <= 10; i++)
                    tail.push(v(cos(i * 0.9) * 0.06, 0.5 + sin(i * 0.9) * 0.06, 0.5 + i * 0.022));
                  pipe(t, tail, 0.022, 5);
                },
                { gloss: 0.4 },
              );
              m.part('icing', (t) => plate(t, 0, 0.54, -0.655, 0.115, 0.02, 12), satin);
              m.part(
                'ink',
                (t) => {
                  for (const s of SIDES) plate(t, s * 0.045, 0.54, -0.677, 0.022, 0.006, 7);
                },
                flat,
              );
              // Ears back, scarf out, goggles on.
              m.part(
                `${c}-`,
                (t) => {
                  for (const s of SIDES)
                    facing2(t, [v(s * 0.1, 0.8, -0.34), v(s * 0.23, 0.72, -0.32), v(s * 0.3, 0.86, -0.08)]);
                },
                { gloss: 0.3 },
              );
              m.part(
                'walnut',
                (t) => {
                  hoop(t, 0, 0.66, -0.36, 0.252, 0.028, 18, 5);
                },
                satin,
              );
              m.part(
                'brass',
                (t) => {
                  for (const s of SIDES) loop(t, s * 0.1, 0.68, -0.57, 0.082, 0.024, 14, 5);
                },
                shiny,
              );
              eyes(m, 0, 0.68, -0.565, 0.1, 0.066);
              smile(m, 0, 0.43, -0.55, 0.16, 0.012);
              m.part('tomato', (t) => hoop(t, 0, 0.5, -0.2, 0.25, 0.05, 16, 6), matt);
              m.move({ k: 'swing', axis: [0, 1, 0], at: [0.1, 0.6, -0.1], by: 0.2, every: 0.45 }, () =>
                m.part(
                  'tomato',
                  (t) => {
                    for (let k = 0; k < 6; k++) {
                      const w = (u: number) => 0.62 + sin(u * 1.2) * 0.05;
                      facing2(t, [
                        v(0.1 + k * 0.05, w(k) + 0.07, -0.05 + k * 0.14),
                        v(0.1 + (k + 1) * 0.05, w(k + 1) + 0.07, -0.05 + (k + 1) * 0.14),
                        v(0.1 + (k + 1) * 0.05, w(k + 1) - 0.07, -0.05 + (k + 1) * 0.14),
                        v(0.1 + k * 0.05, w(k) - 0.07, -0.05 + k * 0.14),
                      ]);
                    }
                  },
                  { gloss: 0.1, crease: 80 },
                ),
              );
              // Wings: cardboard, string, and belief.
              for (const s of SIDES)
                m.move(
                  { k: 'swing', axis: [0, 0, 1], at: [s * 0.2, 0.6, 0.05], by: s * 0.42, every: 0.55 },
                  () => {
                    m.part(
                      'waffle',
                      (t) => {
                        const q = [
                          v(s * 0.2, 0.62, -0.16),
                          v(s * 0.72, 0.78, -0.12),
                          v(s * 0.98, 0.82, 0.04),
                          v(s * 0.86, 0.78, 0.16),
                          v(s * 0.7, 0.75, 0.13),
                          v(s * 0.6, 0.73, 0.28),
                          v(s * 0.42, 0.69, 0.22),
                          v(s * 0.2, 0.62, 0.26),
                        ];
                        facing2(t, q);
                        facing2(
                          t,
                          q.map((e) => v(e[0], e[1] + 0.025, e[2])),
                        );
                      },
                      { gloss: 0, crease: 0 },
                    );
                    m.part(
                      'larch',
                      (t) => {
                        for (const z of [-0.06, 0.08])
                          rod(t, v(s * 0.24, 0.65, z), v(s * 0.72, 0.8, z), 0.012, 4);
                      },
                      flat,
                    );
                  },
                );
            }),
          ),
        ),
    );
    m.place([0.95, 0, -1.15], 'work', 'work', -140);
  },
});

/** A pigeon who is flying as hard as he can. He set off at nine. */
export const pigeon = piece({
  id: 'in_i221_2_pigeon',
  name: 'Pigeon, nearly there',
  shelf: 'show',
  zero: 'middle',
  solid: 'none',
  params: { up: size('How high', 2.4, 1, 3.4, 0.05), s: size('How big', 1.3, 0.7, 2, 0.05) },
  build(o, m) {
    m.toy(
      {
        name: 'pigeon',
        on: true,
        sound: 'tweet',
        says: [
          'He’s been nearly there since nine o’clock.',
          'Flap flap flap flap flap.',
          'He can see the door. He can see it very well.',
          'Coo, he says. Out of breath.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0.42, 0.1, 0], every: 3.8 }, () =>
          m.at({ at: [0, o.up, 0], deg: -90, scale: o.s, lean: 8 }, () => {
            m.part(
              'periwinkle',
              (t) => {
                egg(t, 0, 0, 0.05, 0.13, 0.125, 0.26, 12, 7);
                ball(t, 0, 0.1, -0.24, 0.095, 1, 10, 6);
                pipe(t, [v(0, 0.02, 0.24), v(0, 0.02, 0.5)], [0.07, 0.1], 6);
              },
              { gloss: 0.3 },
            );
            m.part('teal', (t) => hoop(t, 0, 0.055, -0.17, 0.075, 0.035, 10, 5), shiny);
            m.part(
              'marigold',
              (t) => {
                pipe(t, [v(0, 0.09, -0.32), v(0, 0.08, -0.41)], [0.03, 0.006], 6);
                for (const s of SIDES) pipe(t, [v(s * 0.05, -0.1, 0.16), v(s * 0.05, -0.12, 0.38)], 0.014, 4);
              },
              satin,
            );
            eyes(m, 0, 0.14, -0.3, 0.05, 0.036);
            for (const s of SIDES)
              m.move(
                { k: 'swing', axis: [0, 0, 1], at: [s * 0.09, 0.05, 0], by: s * 0.95, every: 0.22 },
                () =>
                  m.part(
                    'dusk',
                    (t) => {
                      const q = [
                        v(s * 0.08, 0.06, -0.13),
                        v(s * 0.46, 0.08, -0.1),
                        v(s * 0.6, 0.08, 0.06),
                        v(s * 0.42, 0.07, 0.14),
                        v(s * 0.08, 0.05, 0.17),
                      ];
                      facing2(t, q);
                      facing2(
                        t,
                        q.map((e) => v(e[0], e[1] - 0.02, e[2])),
                      );
                    },
                    { gloss: 0.2, crease: 0 },
                  ),
              );
            for (let i = 0; i < 3; i++)
              m.move({ k: 'ride', way: [0, 0, 0.7], every: 1.1, phase: i / 3 }, () =>
                m.part('pool', (t) => ball(t, (i - 1) * 0.09, 0.22, -0.2, 0.025, 1.2, 6, 4), shiny),
              );
          }),
        ),
    );
  },
});

/** Things on a line, all pointing the same way: a dog on his lead, ties, a kite nobody flies. */
export const flying = piece({
  id: 'in_i221_2_flying',
  name: 'Something on a string',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { of: pick('What', ['dog', 'person', 'pants'], 'dog'), h: size('How high', 1.5, 0.8, 2.6, 0.05) },
  build(o, m) {
    const h = o.h;
    m.part('gunmetal', (t) => drum(t, 0, 0, 0, 0.09, 0.32, 18, 0.03), satin);
    m.part('chrome', (t) => pipe(t, [v(0, 0.05, 0), v(0, h + 0.2, 0)], 0.045, 9), shiny);
    m.part('tomato', (t) => ball(t, 0, h + 0.24, 0, 0.09, 1, 9, 6), shiny);
    m.solidRound(0, 0, 0.3, h);
    if (o.of === 'dog') {
      m.toy(
        {
          name: 'dog, on a lead',
          kind: 'once',
          secs: 2.2,
          sound: 'woof',
          says: ['He LOVES walkies.', 'Wheeeee-oof.', 'Sit! …He can’t. Stay! He can’t do that either.'],
        },
        () => {
          m.move({ k: 'swing', axis: [0, 1, 0], at: [0, h, 0], by: 0.16, every: 1.1 }, () => {
            m.part(
              'red',
              (t) => pipe(t, [v(0, h, 0), v(-0.35, h + 0.03, 0), v(-0.72, h - 0.02, 0)], 0.018, 5),
              satin,
            );
            m.move({ k: 'swing', axis: [1, 0, 0], at: [0, h, 0], by: 0.35, every: 1.1 }, () =>
              m.at({ at: [-1.28, h - 0.05, 0], deg: -90 }, () => {
                const c = 'oak';
                m.part(
                  c,
                  (t) => {
                    pipe(t, [v(0, 0, -0.3), v(0, 0.01, 0.1), v(0, 0, 0.5)], [0.15, 0.17, 0.14], 11);
                    ball(t, 0, 0, -0.3, 0.15, 1, 10, 6);
                    ball(t, 0, 0, 0.5, 0.14, 1, 10, 6);
                    egg(t, 0, 0.12, -0.48, 0.15, 0.145, 0.16, 12, 7);
                    egg(t, 0, 0.07, -0.65, 0.075, 0.065, 0.13, 9, 5);
                    for (const s of SIDES)
                      for (const z of [-0.2, 0.42])
                        pipe(t, [v(s * 0.1, -0.08, z), v(s * 0.13, -0.12, z + 0.26)], [0.06, 0.05], 7);
                    pipe(t, [v(0, 0.05, 0.6), v(0, 0.1, 0.95)], [0.045, 0.012], 6);
                  },
                  { gloss: 0.3 },
                );
                m.part(
                  'walnut',
                  (t) => {
                    for (const s of SIDES) egg(t, s * 0.17, 0.17, -0.28, 0.07, 0.04, 0.2, 9, 5);
                  },
                  matt,
                );
                m.part('flamingo', (t) => egg(t, 0.1, 0.0, -0.55, 0.035, 0.015, 0.12, 7, 4), satin);
                m.part('ink', (t) => ball(t, 0, 0.09, -0.78, 0.045, 0.9, 7, 4), shiny);
                m.part('red', (t) => hoop(t, 0, 0.05, -0.36, 0.145, 0.028, 12, 5), satin);
                eyes(m, 0, 0.21, -0.585, 0.065, 0.042);
              }),
            );
          });
        },
      );
    } else if (o.of === 'person') {
      m.toy(
        {
          name: 'somebody, holding on',
          kind: 'once',
          secs: 2.4,
          sound: 'whee',
          says: [
            'I’M FINE.',
            'I ONLY CAME TO FIX THE FAN.',
            'IT’S LOVELY ONCE YOU’RE IN.',
            'CAN YOU PASS MY TEA.',
          ],
        },
        () =>
          m.move({ k: 'swing', axis: [0, 1, 0], at: [0, h, 0], by: 0.12, every: 1.2 }, () =>
            // Held by the hands, feet first downwind, like a flag.
            m.at({ at: [-0.06, h + 0.02, 0], tip: -90 }, () =>
              m.at({ at: [0, -1.32, 0] }, () =>
                someone(
                  m,
                  townie(2, 'coat'),
                  { armL: [172, 6], armR: [172, -6], legL: [8, 5], legR: [-10, -5], head: [-24, 0] },
                  true,
                ),
              ),
            ),
          ),
      );
    } else {
      m.toy(
        {
          name: 'washing',
          kind: 'once',
          secs: 1.8,
          sound: 'swish',
          says: [
            'Dry in four seconds.',
            'The big ones are the professor’s. We don’t ask.',
            'Somebody’s are missing. Somebody has seen them go by.',
          ],
        },
        () => {
          m.part('walnut', (t) => pipe(t, [v(0, h, 0), v(-2.5, h + 0.02, 0)], 0.012, 4), matt);
          const pants: [number, number, string, string][] = [
            [-0.25, 0.7, 'pool', 'paper'],
            [-0.85, 0.62, 'sunflower', 'tomato'],
            [-1.4, 1.3, 'flamingo', 'paper'],
          ];
          pants.forEach(([x, k, c, dot], i) =>
            m.move({ k: 'swing', axis: [1, 0, 0], at: [x, h, 0], by: 0.28, every: 0.6 + i * 0.07 }, () => {
              // (Blown out level: the waist by the pegs, and the legs after it.)
              const at = (a: number, b: number): P2 => p(x - a * k * 0.62, h - 0.02 - b * k * 0.52);
              m.part(
                c,
                (t) =>
                  board(
                    t,
                    [
                      at(0, 0),
                      at(0.62, 0),
                      at(1, 0.3),
                      at(0.78, 0.55),
                      at(0.56, 0.42),
                      at(0.5, 0.52),
                      at(0.66, 0.88),
                      at(0.32, 1),
                      at(0, 0.7),
                    ].reverse(),
                    -0.02,
                    0.035,
                    0.008,
                  ),
                matt,
              );
              m.part(
                dot,
                (t) => {
                  for (const [a, b] of [
                    [0.16, 0.2],
                    [0.42, 0.26],
                    [0.7, 0.24],
                    [0.22, 0.56],
                    [0.42, 0.8],
                  ] as const) {
                    const [u, w] = at(a, b);
                    board(t, round(8, 0.045 * k, u, w), -0.028, 0.01);
                  }
                },
                flat,
              );
              m.part(
                'birch',
                (t) => {
                  for (const a of [0.08, 0.5]) bx(t, x - a * k * 0.62, h - 0.05, 0, 0.03, 0.1, 0.05, 0.005);
                },
                satin,
              );
            }),
          );
        },
      );
    }
  },
});

/** The net at the far end. It is where everything is. */
export const net = piece({
  id: 'in_i221_2_net',
  name: 'What the net caught',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { w: size('Width', 3.6, 1.5, 6, 0.1), h: size('Height', 1.15, 0.8, 2.6, 0.05) },
  build(o, m) {
    const [w, h] = [o.w / 2, o.h];
    m.part(
      'sunflower',
      (t) => {
        for (const s of SIDES) pipe(t, [v(s * w, 0, -0.3), v(s * w, h, -0.3)], 0.06, 8);
        pipe(t, [v(-w, h, -0.3), v(w, h, -0.3)], 0.05, 8);
      },
      shiny,
    );
    m.part(
      'paper',
      (t) => {
        const sag = (x: number, y: number) =>
          -0.3 + 0.22 * (1 - (x / w) * (x / w)) * (1 - ((2 * y) / h) * ((y * 0.5) / h));
        const n = Math.round(o.w / 0.26);
        for (let i = 1; i < n; i++) {
          const x = -w + (i * o.w) / n;
          pipe(t, [v(x, 0.04, sag(x, 0)), v(x, h * 0.5, sag(x, h * 0.5)), v(x, h, -0.3)], 0.01, 3);
        }
        for (let j = 1; j < 5; j++) {
          const way: V3[] = [];
          for (let i = 0; i <= 8; i++)
            way.push(v(-w + (i * o.w) / 8, (j * h) / 5, sag(-w + (i * o.w) / 8, (j * h) / 5)));
          pipe(t, way, 0.01, 3);
        }
      },
      { ...matt, casts: false },
    );
    m.solid(-w, w, -0.4, 0, h);
    m.toy(
      {
        name: 'the net',
        kind: 'once',
        secs: 1.6,
        sound: 'boing',
        says: [
          'Three hats, a wig, a sandwich, and Tuesday’s post.',
          'Is this your umbrella? It used to be an umbrella.',
          'The post comes in at the other end. It’s very quick.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.03, -0.1], every: 0.4 }, () => {
          const z = -0.36;
          m.at({ at: [w * 0.66, h * 0.62, z], tip: 24, lean: -70 }, () => {
            m.part(
              'ink',
              (t) => {
                drum(t, 0, 0, 0, 0.03, 0.26, 18, 0.01);
                drum(t, 0, 0, 0.02, 0.24, 0.16, 16, 0.03);
              },
              satin,
            );
            m.part('tomato', (t) => lathe(t, [p(0.165, 0.03), p(0.167, 0.09)], 16), flat);
          });
          m.at({ at: [w * 0.05, h * 0.75, z], tip: -30, lean: -75 }, () => {
            m.part(
              'honey',
              (t) => {
                drum(t, 0, 0, 0, 0.03, 0.27, 18, 0.01);
                dome(t, 0, 0.02, 0, 0.16, 0.14, 14, 4);
              },
              matt,
            );
            m.part('leaf', (t) => lathe(t, [p(0.162, 0.03), p(0.16, 0.08)], 14), flat);
          });
          m.part(
            'paper',
            (t) => {
              for (const [x, y, a] of [
                [-0.35, 0.3, 0.4],
                [0.3, 0.25, -0.3],
                [-0.72, 0.72, 0.2],
                [0.42, 0.82, 0.7],
              ] as const) {
                const [c, s] = [cos(a), sin(a)];
                const q = [p(-0.14, -0.1), p(0.14, -0.1), p(0.14, 0.1), p(-0.14, 0.1)].map(([i, j]) =>
                  v(x * w + i * c - j * s, y * h + i * s + j * c, z + 0.02),
                );
                facing(t, q, [0, 0, -1]);
              }
            },
            flat,
          );
          m.part(
            'tomato',
            (t) => {
              for (const [x, y, a] of [
                [-0.35, 0.3, 0.4],
                [0.3, 0.25, -0.3],
              ] as const)
                board(t, heart(0.07, x * w + a * 0.03, y * h), z - 0.0, 0.01);
            },
            flat,
          );
          // An umbrella, as was.
          m.at({ at: [-w * 0.62, h * 0.35, z], tip: 60 }, () => {
            m.part(
              'plum',
              (t) => {
                for (let i = 0; i < 7; i++) {
                  const [a, b] = [(i / 7) * TAU, ((i + 1) / 7) * TAU];
                  facing2(t, [
                    v(0, 0, -0.04),
                    v(cos(a) * 0.32, sin(a) * 0.32, -0.2),
                    v(cos(b) * 0.32, sin(b) * 0.32, -0.2),
                  ]);
                }
              },
              { gloss: 0.3, crease: 0 },
            );
            m.part(
              'walnut',
              (t) => pipe(t, [v(0, 0, -0.04), v(0, 0, -0.42), v(0.07, 0, -0.45)], 0.018, 5),
              satin,
            );
          });
        }),
    );
  },
});

/** Tulips: every umbrella anybody ever brought here. */
export const tulips = piece({
  id: 'in_i221_2_tulips',
  name: 'Umbrella tulips',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { n: count('How many', 4, 2, 8) },
  build(o, m) {
    m.part('waffle', (t) => soft(t, -o.n * 0.24, o.n * 0.24, 0, 0.34, -0.26, 0.26, 0.05, true), matt);
    m.part('moss', (t) => soft(t, -o.n * 0.24 + 0.05, o.n * 0.24 - 0.05, 0.3, 0.36, -0.21, 0.21, 0.02), matt);
    m.solid(-o.n * 0.24, o.n * 0.24, -0.26, 0.26, 1.2);
    m.place([-0.3, 0, -0.75], 'work', 'work', 180);
    m.toy(
      {
        name: 'umbrellas, in flower',
        kind: 'once',
        secs: 2,
        sound: 'swish',
        says: [
          'They came up by themselves.',
          'You bring one on your first day. It goes in the bed.',
          'Lovely this time of year. Any time of year. It’s the fan.',
        ],
      },
      () => {
        for (let i = 0; i < o.n; i++) {
          const x = (i - (o.n - 1) / 2) * 0.46;
          const h = 1.0 + (i % 2) * 0.24;
          m.move({ k: 'swing', axis: [0, 0, 1], at: [x, 0.34, 0], by: 0.1, every: 1 + i * 0.13 }, () =>
            m.at({ at: [x, 0.34, (i % 2) * 0.12 - 0.06], tip: 14 }, () => {
              m.part('leaf', (t) => rod(t, v(0, 0, 0), v(0, h * 0.75, 0), 0.02, 5), satin);
              m.part(
                ['tomato', 'sunflower', 'flamingo', 'pool'][i % 4]!,
                (t) => {
                  const n = 7;
                  for (let k = 0; k < n; k++) {
                    const [a, b] = [(k / n) * TAU, ((k + 1) / n) * TAU];
                    const at = (e: number, r: number, y: number): V3 => v(cos(e) * r, y, sin(e) * r);
                    facing2(t, [
                      at(a, 0.03, h * 0.7),
                      at(b, 0.03, h * 0.7),
                      at(b, 0.24, h * 0.86),
                      at(a, 0.24, h * 0.86),
                    ]);
                    facing2(t, [
                      at(a, 0.24, h * 0.86),
                      at(b, 0.24, h * 0.86),
                      at((a + b) / 2, 0.25, h * 1.12),
                    ]);
                  }
                },
                { gloss: 0.3, crease: 0 },
              );
              m.part('chrome', (t) => rod(t, v(0, h * 0.7, 0), v(0, h * 0.95, 0), 0.012, 4), shiny);
            }),
          );
        }
      },
    );
  },
});

/** Tea for two, in this wind. It has never once landed in the right cup. */
export const tea = piece({
  id: 'in_i221_2_tea',
  name: 'Tea, sideways',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('snow') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        drum(t, 0, 0, 0.7, 0.76, 0.62, 24, 0.02);
        pipe(t, [v(0, 0.05, 0), v(0, 0.72, 0)], 0.06, 9);
        drum(t, 0, 0, 0, 0.06, 0.36, 18, 0.02);
      },
      satin,
    );
    m.solidRound(0, 0, 0.6, 0.8);
    m.place([0.75, 0, -0.7], 'eat', 'stand', 130);
    m.part(
      'tomato',
      (t) => {
        // The cloth, going.
        for (let i = 0; i < 6; i++) {
          const y = (u: number) => 0.775 + sin(u * 1.7) * 0.06 * u * 0.4 - u * 0.004;
          facing2(t, [
            v(0.3 - i * 0.22, y(i), -0.38),
            v(0.3 - (i + 1) * 0.22, y(i + 1), -0.38),
            v(0.3 - (i + 1) * 0.22, y(i + 1), 0.38),
            v(0.3 - i * 0.22, y(i), 0.38),
          ]);
        }
      },
      { gloss: 0.1, crease: 60 },
    );
    m.toy(
      {
        name: 'tea, sideways',
        kind: 'once',
        secs: 2,
        sound: 'glug',
        says: [
          'Say when. No, sooner.',
          'You have to sit over there to drink it here.',
          'Biscuits are Thursday’s. They’re still going round.',
        ],
      },
      () => {
        m.at({ at: [0.22, 0.79, 0] }, () => {
          m.part(
            'pool',
            (t) => {
              egg(t, 0, 0.17, 0, 0.2, 0.17, 0.2, 14, 8);
              pipe(t, [v(-0.16, 0.15, 0), v(-0.27, 0.2, 0), v(-0.33, 0.29, 0)], [0.055, 0.042, 0.034], 7);
              pipe(t, bend([0.17, 0.25, 0], [0.4, 0.2, 0], [0.17, 0.09, 0], 6), 0.025, 6);
              ball(t, 0, 0.36, 0, 0.035, 1, 7, 4);
            },
            shiny,
          );
          m.part(
            'coffee',
            (t) =>
              pipe(
                t,
                [v(-0.33, 0.29, 0), v(-0.7, 0.33, 0.02), v(-1.05, 0.3, -0.03), v(-1.35, 0.33, 0.02)],
                [0.03, 0.032, 0.028, 0.02],
                7,
              ),
            { ...shiny, casts: false },
          );
          for (let i = 0; i < 4; i++)
            m.move({ k: 'ride', way: [-0.9, -0.05, 0], every: 1, phase: i / 4 }, () =>
              m.part('coffee', (t) => ball(t, -1.35, 0.33, (i % 2) * 0.08 - 0.04, 0.035, 0.8, 6, 4), shiny),
            );
        });
      },
    );
    m.at({ at: [-0.3, 0.79, -0.15], scale: 1.5 }, () => cup(m, 0, 0, 0, 'pool'));
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I221-2',
  name: 'Wind tunnel',
  w: 12.6,
  d: 7.4,
  h: 4,
  floor: 'tiles',
  paper: 'half',
  paint: { wall: 'sky', wall2: 'teal', trim: 'snow', floor: 'mintice', floor2: 'ice' },
  says: [
    'WHAT?',
    'I came in with a hat. I came in with hair.',
    'You get used to leaning. It’s going home that’s hard.',
    'Paper round? Two seconds. It does itself.',
    'Close the door! No, the other— oh, it’s gone.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 3.4, w: 1.6, h: 2.4, c: 'sunflower' },
    { kind: 'window', wall: 'back', along: 3.2, w: 1.5, h: 1.2, up: 2.2, top: 'round', bars: 'none' },
    { kind: 'window', wall: 'back', along: 0, w: 1.5, h: 1.2, up: 2.2, top: 'round', bars: 'none' },
    { kind: 'window', wall: 'back', along: -3.2, w: 1.5, h: 1.2, up: 2.2, top: 'round', bars: 'none' },
    { kind: 'window', wall: 'front', along: 0, w: 2.2, h: 1.6, up: 1 },
    { kind: 'window', wall: 'front', along: -3.6, w: 2.2, h: 1.6, up: 1 },
  ],
  pieces: [
    { p: 'in_i221_2_fan', at: [5.65, 0, 0.7], deg: 90, o: { r: 1.6 } },
    { p: 'in_i221_2_pig', at: [0.5, 0, 0.35], o: { s: 1.3, up: 0.8 } },
    { p: 'in_i221_2_flying', at: [2.9, 0, 2.5], o: { of: 'dog', h: 1.7 } },
    { p: 'in_i221_2_flying', at: [-1.2, 0, 2.3], o: { of: 'person', h: 1.75 } },
    { p: 'in_i221_2_flying', at: [0.9, 0, -2.0], o: { of: 'pants', h: 1.35 } },
    { p: 'in_i221_2_pigeon', at: [-4.1, 0, 0.4], o: { up: 2.1, s: 1.5 } },
    { p: 'in_i221_2_tea', at: [-3.1, 0, -1.4], o: {} },
    { p: 'in_i221_2_net', wall: ['right', 0.2], o: { w: 5.2, h: 1.2 } },
    { p: 'in_i221_2_tulips', at: [3.7, 0, -1.9], o: { n: 4 } },
    { p: 'in_w3_lamp', at: [2.9, 0, 0.8], o: { drop: 0.25, skin: 'sunflower', power: 1.9, reach: 5.5 } },
    { p: 'in_w3_lamp', at: [-0.6, 0, 1.4], o: { drop: 0.25, skin: 'sunflower', power: 1.9, reach: 5.5 } },
    { p: 'in_w3_lamp', at: [-4.2, 0, 0.9], o: { drop: 0.25, skin: 'sunflower', power: 1.8, reach: 5.5 } },
    { p: 'in_doormat', at: [3.4, 0, -3.35], o: { w: 1.4 } },
  ],
};
export default room;
