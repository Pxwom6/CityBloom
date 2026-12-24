import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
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
  star,
  v,
} from '../../../../inside/shapes';
import {
  TAU,
  appears,
  badge,
  bx,
  chip,
  critter,
  disc,
  eyes,
  flat,
  half,
  lit,
  matt,
  mouse,
  ring,
  rod,
  shiny,
  vanishes,
  warp,
} from './_toys';

/** The conjuror's hoops: in at this one, out at that one. Mind the assistant; she is in two boxes. */

/** Curtains a storey high, with a scalloped top and a gold fringe: the whole back of the room. */
export const curtain = piece({
  id: 'in_expressgate_curtain',
  name: 'Stage curtain',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Width', 3, 1, 8, 0.1), h: size('Height', 3, 1.5, 4, 0.1), skin: skin('plum') },
  build(o, m) {
    const x = o.w / 2;
    m.part(
      o.skin,
      (t) => {
        const n = Math.round(o.w / 0.3);
        for (let i = 0; i < n; i++) {
          const a = -x + ((i + 0.5) * o.w) / n;
          pipe(t, [v(a, 0.03, -0.08), v(a, o.h, -0.08)], [0.17, 0.12], 7);
        }
      },
      { gloss: 0.15, crease: 80 },
    );
    m.part(
      `${o.skin}+`,
      (t) => {
        const n = Math.max(2, Math.round(o.w / 1.1));
        for (let i = 0; i < n; i++) {
          const a = -x + ((i + 0.5) * o.w) / n;
          const r = o.w / n / 2;
          board(
            t,
            [
              ...round(18, r, a, o.h - 0.1).filter(([, y]) => y <= o.h - 0.09),
              p(a + r, o.h),
              p(a - r, o.h),
            ].sort((q, w) => {
              const [aq, aw] = [ang(q[0] - a, q[1] - o.h + 0.05), ang(w[0] - a, w[1] - o.h + 0.05)];
              return aq - aw;
            }),
            -0.27,
            0.05,
            0,
          );
        }
      },
      half,
    );
    m.part(
      'gold',
      (t) => {
        rod(t, v(-x, o.h - 0.02, -0.2), v(x, o.h - 0.02, -0.2), 0.05, 7);
        for (const s of [-1, 1]) ball(t, s * x, o.h - 0.02, -0.2, 0.09, 1, 8, 5);
      },
      shiny,
    );
  },
});
/** Which way round a point is, for putting them in order: no arctangent needed. */
function ang(x: number, y: number): number {
  const l = Math.sqrt(x * x + y * y) || 1;
  return y >= 0 ? 1 - x / l : 3 + x / l;
}

/** Two hoops on stands, and a rabbit who is always arriving. */
export const hoops = piece({
  id: 'in_expressgate_hoops',
  name: 'Two hoops',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: {
    w: size('How far apart', 5.4, 2.6, 8, 0.1),
    r: size('How big', 1.15, 0.7, 1.4, 0.05),
    a: skin('blue'),
    b: skin('marigold', 'And'),
  },
  build(o, m) {
    const y = o.r + 0.16;
    const stars = (s: number) =>
      m.part(
        'butter',
        (t) => {
          for (let i = 0; i < 12; i++) {
            const a = (i / 12) * TAU;
            badge(t, s * (o.w / 2) + cos(a) * (o.r + 0.08), y + sin(a) * (o.r + 0.08), -0.1, 0.13, 0.02);
          }
        },
        lit,
      );
    for (const s of [-1, 1]) {
      const x = s * (o.w / 2);
      const c = s < 0 ? o.a : o.b;
      m.part(
        c,
        (t) =>
          warp(
            t,
            (q) => hoop(q, 0, 0, 0, o.r, 0.11, 34, 8),
            (a, b, d) => [x + a, y + d, b],
          ),
        shiny,
      );
      m.part(
        'gold',
        (t) => {
          for (const k of [-1, 1]) {
            rod(t, v(x + k * (o.r + 0.1), y, 0), v(x + k * (o.r + 0.18), 0.05, 0), 0.05, 7);
            rod(t, v(x + k * (o.r + 0.18), 0.05, -0.4), v(x + k * (o.r + 0.18), 0.05, 0.4), 0.05, 7);
            ball(t, x + k * (o.r + 0.1), y, 0, 0.1, 1, 9, 5);
          }
        },
        shiny,
      );
      m.solid(x - o.r - 0.3, x - o.r - 0.02, -0.4, 0.4, 1.2);
      m.solid(x + o.r + 0.02, x + o.r + 0.3, -0.4, 0.4, 1.2);
      // What you see through it: the other one's floor.
      m.part(s < 0 ? o.b : o.a, (t) => disc(t, x, 0.014, 0, o.r * 0.78, 24, 0.55), { ...flat, gloss: 0 });
      m.part(
        s < 0 ? `${o.b}+` : `${o.a}+`,
        (t) => {
          for (let i = 0; i < 3; i++) ring(t, x, 0.022, 0, o.r * (0.2 + i * 0.2), o.r * (0.26 + i * 0.2), 20);
        },
        { ...flat, gloss: 0 },
      );
    }
    m.toy(
      {
        name: 'hoops',
        kind: 'once',
        secs: 4,
        tread: true,
        sound: 'zap',
        says: [
          'In at the blue. Out at the orange. In between: a bit ticklish.',
          'You may arrive before you left. Don’t wave.',
          'Mind your ears.',
        ],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 0, 1], at: [-o.w / 2, y, 0], rate: 0.25 }, () => stars(-1));
        m.move({ k: 'spin', axis: [0, 0, 1], at: [o.w / 2, y, 0], rate: -0.25 }, () => stars(1));
        // The rabbit, in: he hops up to it and is gone. The other one is the same rabbit, coming out.
        for (const s of [-1, 1])
          m.move({ k: 'ride', way: [0, 0, s < 0 ? 2.3 : -2.3], every: 2, phase: s < 0 ? 0 : 0.5 }, () =>
            m.move({ k: 'bob', way: [0, 0.32, 0], every: 0.5 }, () =>
              m.at({ at: [s * (o.w / 2), 0.05, s < 0 ? -1.35 : 1.0], deg: s < 0 ? 180 : 0, scale: 0.9 }, () =>
                critter(m, {
                  c: 'snow',
                  belly: 'icing',
                  ear: 'rabbit',
                  tail: 'puff',
                  arms: 'front',
                  head: () =>
                    m.part(
                      'poppy',
                      (t) => {
                        for (const k of [-1, 1])
                          facing(
                            t,
                            [v(0, -0.2, -0.17), v(k * 0.13, -0.13, -0.17), v(k * 0.13, -0.27, -0.17)],
                            [0, 0, -1],
                          );
                      },
                      flat,
                    ),
                }),
              ),
            ),
          );
      },
    );
    for (const s of [-1, 1]) m.lamp([s * (o.w / 2), y + 0.5, -0.5], s < 0 ? 'neonblue' : 'flame', 1.1, 3.6);
    m.place([0.35, 0, -1.6], 'watch', 'stand', 180);
  },
});

/** A top hat you could have a bath in. Rabbits come up when it is tapped; they are counted, and there is one more. */
export const topHat = piece({
  id: 'in_expressgate_hat',
  name: 'Very big top hat',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: { r: size('How big', 0.78, 0.4, 1.2, 0.05), skin: skin('ink') },
  build(o, m) {
    const h = o.r * 1.45;
    m.part(
      o.skin,
      (t) =>
        lathe(
          t,
          [
            p(0, 0.02),
            p(o.r * 0.94, 0.02),
            p(o.r * 0.9, 0.12),
            p(o.r * 1.02, h),
            p(o.r * 1.4, h + 0.03),
            p(o.r * 1.5, h + 0.14),
            p(o.r * 1.42, h + 0.17),
            p(o.r * 1.0, h + 0.1),
            p(o.r * 0.94, h - 0.04),
            p(0, h - 0.5),
          ],
          30,
        ),
      { gloss: 0.7, crease: 40 },
    );
    m.part('poppy', (t) => drum(t, 0, 0, h * 0.72, h * 0.97, o.r * 1.035, 30, 0.02), half);
    m.part('plum-', (t) => disc(t, 0, h - 0.3, 0, o.r * 0.95, 24), flat);
    m.toy(
      {
        name: 'rabbits in a hat',
        kind: 'once',
        secs: 4,
        sound: 'pop',
        says: [
          'Seven. …Eight. There were seven.',
          'That one’s a cat. She’s only here for the hat.',
          'We started with a pair of gloves.',
        ],
      },
      () => {
        for (const [i, [x, z, k]] of (
          [
            [-0.36, -0.1, 0],
            [0.34, -0.2, 1],
            [0.0, 0.36, 2],
          ] as const
        ).entries())
          m.move({ k: 'bob', way: [0, 0.34, 0], every: 2, phase: i * 0.3 }, () =>
            m.at({ at: [x * (o.r / 0.78), h - 0.52, z * (o.r / 0.78)], deg: (i - 1) * 18, scale: 0.86 }, () =>
              critter(m, {
                c: ['snow', 'umber', 'oat'][k]!,
                ear: k === 1 ? 'cat' : 'rabbit',
                muzzle: k === 1 ? 'ivory' : undefined,
                arms: 'none',
                belly: 'icing',
              }),
            ),
          );
      },
    );
  },
});

/** Scarves, knotted in a line, out of a sleeve that has no arm in it. Pull. Keep pulling. */
export const scarves = piece({
  id: 'in_expressgate_scarves',
  name: 'Scarves for ever',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { l: size('How long', 3.2, 1.5, 6, 0.1) },
  build(o, m) {
    const cs = ['poppy', 'sunflower', 'teal', 'flamingo', 'blue', 'leaf', 'marigold', 'violet'];
    // The box they come out of.
    m.part('gold', (t) => bx(t, 0, 0, 0, 0.72, 0.6, 0.62, 0.04), half);
    m.part(
      'plum',
      (t) => {
        for (const s of [-1, 1]) badge(t, s * 0.0, 0.3, -0.32 + 0.0, 0.34, 0.02);
        chip(t, 0, 0.52, -0.315, 0.66, 0.03);
        chip(t, 0, 0.05, -0.315, 0.66, 0.03);
      },
      flat,
    );
    m.part('ink', (t) => disc(t, 0, 0.605, 0, 0.2, 16), flat);
    m.toy(
      {
        name: 'scarves',
        kind: 'once',
        secs: 4,
        sound: 'swish',
        says: [
          'Nearly at the end. …Nearly at the end.',
          'My uncle started pulling this in the spring.',
          'Is there a coat on the end? There is not.',
        ],
      },
      () => {
        const n = Math.round(o.l / 0.4);
        const at = (i: number) => {
          const u = i / n;
          return v(
            -u * o.l,
            i === 0
              ? 0.55
              : Math.max(0.035, 1.35 * (1 - u) * (1 - u * 0.4) + 0.12 * sin(i * 1.9)) * (u > 0.72 ? 0.35 : 1),
            -0.15 * i * 0.12 + 0.26 * sin(i * 1.3),
          );
        };
        m.move({ k: 'bob', way: [0, 0.12, 0], every: 1 }, () => {
          for (let i = 0; i < n; i++)
            m.part(
              cs[i % cs.length]!,
              (t) => {
                const [a, b] = [at(i), at(i + 1)];
                const mid = v((a[0] + b[0]) / 2, Math.max(0.05, (a[1] + b[1]) / 2 - 0.07), (a[2] + b[2]) / 2);
                pipe(t, [a, mid, b], [0.035, 0.12, 0.035], 7);
              },
              { gloss: 0.3, crease: 70 },
            );
        });
      },
    );
    m.solid(-0.38, 0.38, -0.33, 0.33, 0.6);
    m.place([0, 0, 0.75], 'work', 'work', 0);
  },
});

/** Half an assistant at this end, the other half at that end; both of them are winning. */
export const halves = piece({
  id: 'in_expressgate_halves',
  name: 'Assistant in two halves',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('teal'), gap: size('How far apart', 1.1, 0.4, 2, 0.1) },
  build(o, m) {
    const box = (x0: number, x1: number) => {
      m.part(o.skin, (t) => bx(t, (x0 + x1) / 2, 0.62, 0, x1 - x0, 0.6, 0.66, 0.04), half);
      m.part(
        'gold',
        (t) => {
          for (const x of [x0 + 0.04, x1 - 0.04])
            for (const y of [0.63, 1.17]) bx(t, x, y, 0, 0.07, 0.06, 0.7, 0.02);
          for (let i = 0; i < 2; i++) badge(t, x0 + ((i + 0.5) * (x1 - x0)) / 2, 0.92, -0.335, 0.24, 0.015);
        },
        shiny,
      );
      m.part(
        'ink',
        (t) => {
          for (const x of [x0 + 0.12, x1 - 0.12])
            for (const z of [-0.24, 0.24]) {
              rod(t, v(x, 0.62, z), v(x, 0.12, z), 0.025, 5);
              warp(
                t,
                (q) => drum(q, 0, 0, -0.03, 0.03, 0.09, 10, 0.01),
                (a, b, c) => [x + b, 0.09 + a, z + c],
              );
            }
        },
        half,
      );
      m.solid(x0, x1, -0.36, 0.36, 1.25);
    };
    const g = o.gap / 2;
    m.toy(
      {
        name: 'assistant',
        kind: 'once',
        secs: 3,
        sound: 'whee',
        says: [
          '“Snap!” said the top half. The feet are furious.',
          '“I’m beside myself.” She’s been waiting to say that.',
          '“Would you tell my feet it’s teatime?”',
        ],
      },
      () => {
        // The top half: a bear in feathers, looking out at the end of her box, cards in her paws.
        m.move({ k: 'bob', way: [0, 0.05, 0], every: 1 }, () => {
          box(-g - 0.95, -g);
          m.at({ at: [-g - 1.08, 0.98, 0], deg: 18, scale: 1.35 }, () =>
            m.at({ at: [0, -0.71, 0.02] }, () => m.at({ at: [0, 0.71, -0.02] }, () => bearHead(m))),
          );
          m.at({ at: [-g - 0.62, 1.22, -0.12], deg: 6 }, () => {
            m.part('umber', (t) => {
              for (const s of [-1, 1]) {
                pipe(t, [v(s * 0.2, -0.02, 0.05), v(s * 0.22, 0.14, -0.02), v(s * 0.1, 0.2, -0.12)], 0.06, 7);
              }
            });
            cards(m, 3);
          });
        });
        // The feet, in striped socks, at the far end of the other box. They play cards as well.
        m.move({ k: 'bob', way: [0, 0.05, 0], every: 1, phase: 0.5 }, () => {
          box(g, g + 0.95);
          for (const s of [-1, 1])
            m.move(
              { k: 'swing', axis: [1, 0, 0], at: [g + 0.95, 0.9, s * 0.15], by: 0.3 * s, every: 0.75 },
              () => {
                m.part(
                  'snow',
                  (t) => rod(t, v(g + 0.9, 0.9, s * 0.15), v(g + 1.28, 0.92, s * 0.15), 0.085, 9),
                  matt,
                );
                m.part(
                  'poppy',
                  (t) => {
                    for (let i = 0; i < 2; i++)
                      rod(
                        t,
                        v(g + 1.0 + i * 0.13, 0.905, s * 0.15),
                        v(g + 1.06 + i * 0.13, 0.908, s * 0.15),
                        0.092,
                        9,
                      );
                    ball(t, g + 1.32, 1.0, s * 0.15, 0.11, 1.4, 9, 6);
                  },
                  matt,
                );
              },
            );
          m.at({ at: [g + 1.36, 1.16, -0.12], deg: -40 }, () => cards(m, 4));
        });
      },
    );
  },
});
/** Her head, in feathers. */
function bearHead(m: Parameters<typeof critter>[0]): void {
  m.part(
    'umber',
    (t) => {
      ball(t, 0, 0, 0, 0.21, 0.94, 14, 8);
      for (const s of [-1, 1]) ball(t, s * 0.155, 0.16, 0, 0.078, 1, 8, 5);
    },
    { gloss: 0.1 },
  );
  m.part(
    'waffle',
    (t) => {
      ball(t, 0, -0.055, -0.155, 0.095, 0.78, 10, 6);
      for (const s of [-1, 1]) ball(t, s * 0.155, 0.16, -0.036, 0.05, 1, 7, 4);
    },
    matt,
  );
  m.part('ink', (t) => ball(t, 0, -0.01, -0.245, 0.03, 0.8, 7, 4), shiny);
  eyes(m, 0.045, -0.184, 0.082, 0.031);
  m.part(
    'flamingo',
    (t) => {
      for (const [a, h] of [
        [-0.09, 0.42],
        [0, 0.52],
        [0.09, 0.42],
      ] as const)
        pipe(
          t,
          [v(a * 0.4, 0.17, 0.02), v(a, 0.17 + h * 0.6, 0.05), v(a * 1.5, 0.17 + h, 0.0)],
          [0.03, 0.065, 0.02],
          6,
        );
    },
    matt,
  );
  m.part(
    'gold',
    (t) => {
      hoop(t, 0, 0.17, 0.01, 0.11, 0.024, 12, 5);
      ball(t, 0, 0.2, -0.11, 0.035, 1, 7, 4);
    },
    shiny,
  );
}
/** A hand of cards, fanned. */
function cards(m: Parameters<typeof critter>[0], n: number): void {
  for (let i = 0; i < n; i++)
    m.at({ at: [0, 0.2, -0.16 - i * 0.008], tip: ((n - 1) / 2 - i) * 15 }, () => {
      m.part('snow', (t) => bx(t, 0, 0.0, 0, 0.17, 0.26, 0.008, 0.003), half);
      m.part(i % 2 ? 'ink' : 'poppy', (t) => badge(t, 0, 0.14, -0.005, 0.1, 0.004), flat);
    });
}

/** A small round table with a wand, a glass and a mouse who does card tricks. */
export const wand = piece({
  id: 'in_expressgate_table',
  name: 'Conjuror’s table',
  shelf: 'tables',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('poppy') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        drum(t, 0, 0, 0.7, 0.76, 0.46, 24, 0.015);
        for (let i = 0; i < 10; i++) {
          const [a, b] = [(i / 10) * TAU, ((i + 1) / 10) * TAU];
          const c = (a + b) / 2;
          facing(
            t,
            [
              v(cos(a) * 0.462, 0.75, sin(a) * 0.462),
              v(cos(b) * 0.462, 0.75, sin(b) * 0.462),
              v(cos(c) * 0.47, 0.5, sin(c) * 0.47),
            ],
            [cos(c), 0, sin(c)],
          );
        }
      },
      matt,
    );
    m.part(
      'gold',
      (t) => {
        rod(t, v(0, 0.02, 0), v(0, 0.7, 0), 0.045, 8);
        drum(t, 0, 0, 0, 0.05, 0.26, 18, 0.02);
        for (let i = 0; i < 10; i++) {
          const a = ((i + 0.5) / 10) * TAU;
          ball(t, cos(a) * 0.47, 0.48, sin(a) * 0.47, 0.03, 1, 6, 4);
        }
      },
      shiny,
    );
    m.part('ink', (t) => rod(t, v(-0.26, 0.79, -0.2), v(0.14, 0.79, -0.3), 0.018, 6), shiny);
    m.part(
      'snow',
      (t) => {
        rod(t, v(-0.26, 0.79, -0.2), v(-0.32, 0.79, -0.185), 0.02, 6);
        rod(t, v(0.14, 0.79, -0.3), v(0.2, 0.79, -0.315), 0.02, 6);
      },
      shiny,
    );
    m.toy(
      {
        name: 'mouse with a trick',
        kind: 'once',
        secs: 2,
        sound: 'pop',
        says: ['Is this your cheese?', 'Watch closely. …You weren’t watching closely.'],
      },
      () => {
        vanishes(m, () => m.at({ at: [0.02, 0.76, 0.06], scale: 1.4 }, () => mouse(m, 'mist')));
        appears(m, [0.02, 0.78, 0.06], () => {
          m.part(
            'snow',
            (t) => {
              drum(t, 0.02, 0.06, 0.76, 1.0, 0.13, 14, 0.01, 0.17);
            },
            shiny,
          );
          m.part(
            'neonyellow',
            (t) => {
              for (const [a, b] of [
                [-0.18, 1.14],
                [0.2, 1.2],
                [0.02, 1.32],
              ] as const)
                badge(t, a, b, 0, 0.13, 0.02);
            },
            lit,
          );
        });
      },
    );
  },
});

/** Stars on strings from the ceiling, that light the show. */
export const stars = piece({
  id: 'in_expressgate_stars',
  name: 'Stars on strings',
  shelf: 'lights',
  zero: 'ceiling',
  params: {
    n: count('How many', 4, 1, 7),
    w: size('Width', 3, 1, 6, 0.1),
    drop: size('How far down', 0.4, 0, 2, 0.1),
    power: size('How bright', 1.6, 0.3, 2.5, 0.1),
  },
  build(o, m) {
    m.toy(
      {
        name: 'stars',
        on: true,
        dusk: true,
        sound: 'chime',
        says: ['Real ones. We put them back in the morning.'],
      },
      () => {
        for (let i = 0; i < o.n; i++) {
          const [x, y] = [(i - (o.n - 1) / 2) * (o.w / Math.max(1, o.n - 1)), -o.drop - (i % 2) * 0.42 - 0.2];
          m.part('gold', (t) => rod(t, v(x, 0, 0), v(x, y + 0.18, 0), 0.008, 3), { casts: false });
          m.part('butter', (t) => board(t, star(5, 0.21, 0.1, x, y), -0.035, 0.07, 0.02), {
            glow: 1.1,
            casts: false,
          });
        }
        m.lamp([0, -o.drop - 0.7, 0], 'bulb', o.power, 5.5);
      },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'expressgate',
  name: 'Hoop theatre',
  w: 12.6,
  d: 8,
  h: 3.4,
  shape: 'cut',
  floor: 'boards',
  paint: {
    wall: 'violet',
    wall2: 'lavender',
    floor: 'mahogany',
    floor2: 'rosewood',
    trim: 'gold',
    wood: 'walnut',
  },
  says: [
    'Step in here, step out there. No, your left foot first.',
    'For my next trick I’ll need my other half.',
    'I had eleven rabbits at breakfast.',
    'It’s quicker than the bus and you keep your seat.',
    'Nothing up my sleeve. Except the sleeve.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -0.6, w: 1.6, h: 2.4, top: 'arch', c: 'poppy' },
    {
      kind: 'window',
      wall: 'left',
      along: 0.5,
      w: 1.3,
      h: 1.3,
      up: 1.4,
      top: 'round',
      bars: 'none',
      c: 'gold',
    },
  ],
  pieces: [
    { p: 'in_expressgate_curtain', wall: ['back', 0], o: { w: 7.6, h: 3.05 } },
    { p: 'in_expressgate_hoops', at: [0.9, 0, 1.5], o: { w: 5.0 } },
    { p: 'in_expressgate_hat', at: [4.6, 0, -1.2], deg: -12 },
    { p: 'in_expressgate_halves', at: [-3.35, 0, -1.55], deg: 6 },
    { p: 'in_expressgate_scarves', at: [2.7, 0, -1.5], o: { l: 3.0 }, deg: -4 },
    { p: 'in_expressgate_table', at: [-4.4, 0, 1.1] },
    { p: 'in_expressgate_stars', at: [0.9, 0, 0.2], o: { n: 5, w: 5, power: 2 } },
    { p: 'in_expressgate_stars', at: [-3.3, 0, -0.6], o: { n: 3, w: 2.4, power: 1.8, drop: 0.2 } },
    { p: 'in_expressgate_stars', at: [3.8, 0, -1.4], o: { n: 2, w: 1.4, power: 1.5, drop: 0.2 } },
    { p: 'in_doormat', at: [-0.6, 0, -3.55], o: { w: 1.3, skin: 'poppy' } },
  ],
};
export default room;
