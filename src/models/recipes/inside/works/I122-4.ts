import { piece, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import { ball, bend, cos, drum, facing, hoop, lathe, p, pipe, sin, soft, v } from '../../../../inside/shapes';
import {
  appears,
  around,
  bod,
  bow,
  bx,
  disc,
  eyes,
  flat,
  HAIRS,
  lit,
  matt,
  rod,
  satin,
  shiny,
  SIDES,
  SKINTONES,
  slab,
  strip,
} from './_works-two';

/** The satellite works: one is being gift-wrapped, one is saying hello to somebody, and somebody has come to sign in. */

/** Gold paper over a box, crumpled a little so that it catches the light. */
function foil(m: RoomMaker, c: string, w: number, h: number, d: number): void {
  const n = 5;
  const bump = (i: number, k: number, s: number) => (((i * 37 + k * 61 + s * 17) % 11) / 11 - 0.5) * 0.055;
  m.part(
    c,
    (t) => {
      const face = (
        s: number,
        at: (a: number, b: number, out: number) => [number, number, number],
        out: [number, number, number],
      ) => {
        for (let i = 0; i < n; i++)
          for (let k = 0; k < n; k++) {
            const q = (a: number, b: number) =>
              at(a / n - 0.5, b / n - 0.5, a % n && b % n ? bump(a, b, s) : 0);
            const [a, b, c2, e] = [q(i, k), q(i + 1, k), q(i + 1, k + 1), q(i, k + 1)];
            facing(t, [a, b, c2], out);
            facing(t, [a, c2, e], out);
          }
      };
      for (const s of SIDES) {
        face(s, (a, b, o) => v(a * w, h / 2 + b * h, s * (d / 2 + o)), [0, 0, s]);
        face(s * 3, (a, b, o) => v(s * (w / 2 + o), h / 2 + b * h, a * d), [s, 0, 0]);
      }
      face(5, (a, b, o) => v(a * w, h + o, b * d), [0, 1, 0]);
    },
    { gloss: 1, crease: 0 },
  );
}

/** A wing of blue glass, reaching out along x from 0. */
function wing(m: RoomMaker, s: number, l: number, d: number): void {
  m.part(
    'blue',
    (t) => soft(t, s > 0 ? 0.25 : -0.25 - l, s > 0 ? 0.25 + l : -0.25, -0.02, 0.02, -d / 2, d / 2, 0.01),
    shiny,
  );
  m.part(
    'snow',
    (t) => {
      const k = Math.round(l / 0.42);
      for (let i = 0; i <= k; i++) slab(t, s * (0.25 + (i * l) / k), -0.03, 0, 0.022, 0.06, d);
      for (const z of [-0.5, 0, 0.5]) slab(t, s * (0.25 + l / 2), -0.03, z * d, l, 0.06, 0.022);
    },
    satin,
  );
  m.part('chrome', (t) => rod(t, v(0, 0, 0), v(s * 0.28, 0, 0), 0.04, 6), shiny);
}

/** It is somebody's birthday, two hundred thousand miles up. */
export const present = piece({
  id: 'in_i122_4_present',
  name: 'Satellite, gift-wrapped',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { bow: skin('tomato', 'Bow') },
  build(o, m) {
    m.part(
      'white',
      (t) => {
        drum(t, 0, 0, 0, 0.22, 1.35, 30, 0.03);
        drum(t, 0, 0, 0.2, 0.95, 0.2, 14, 0.02);
      },
      satin,
    );
    m.part('navy', (t) => hoop(t, 0, 0.21, 0, 1.3, 0.03, 32, 4), shiny);
    m.toy(
      {
        name: 'satellite, gift-wrapped',
        kind: 'once',
        secs: 5,
        sound: 'swish',
        says: [
          'It’s for Neptune. It should get there by his birthday. Not this one.',
          'Finger on the knot, please. Now you live here.',
          'We’ve left the price on. It’s nine hundred million.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.5, every: 5 }, () => {
          m.at({ at: [0, 0.95, 0], deg: 14, scale: 1.22 }, () => {
            foil(m, 'gold', 1.15, 1.25, 1.05);
            m.part(
              o.bow,
              (t) => {
                bx(t, 0, 0.02, 0, 0.16, 1.3, 1.17, 0.02);
                bx(t, 0, 0.02, 0, 1.27, 1.3, 0.16, 0.02);
              },
              { gloss: 0.7 },
            );
            m.at({ at: [0, 1.34, 0.08], lean: 18 }, () => bow(m, o.bow, 1.15, 0.5));
            for (const s of SIDES)
              m.at({ at: [s * 0.5, 0.72, 0] }, () => m.at({ lean: -16 }, () => wing(m, s, 1.5, 0.8)));
          });
        }),
    );
    // The end of the roll, and whoever has it.
    m.at({ at: [1.55, 0, -1.0], deg: 40 }, () =>
      bod(m, {
        shirt: 'coral',
        skin: SKINTONES[1],
        hair: HAIRS[1],
        cut: 'bun',
        wear: 'coat',
        left: [72, -6],
        right: [72, -6],
        holds: {
          left: () =>
            m.at({ at: [-0.2, 0, -0.1] }, () => {
              m.part('gold', (t) => pipe(t, [v(-0.42, 0, 0), v(0.42, 0, 0)], 0.11, 12), shiny);
              m.part('snow', (t) => pipe(t, [v(-0.48, 0, 0), v(0.48, 0, 0)], 0.045, 8));
            }),
        },
      }),
    );
    m.part(
      'gold',
      (t) => {
        const way = bend([1.28, 0.72, -1.25], [0.9, 0.0, -1.8], [0.05, 0.03, -1.75], 7);
        for (let i = 0; i + 1 < way.length; i++) {
          const [a, b] = [way[i]!, way[i + 1]!];
          for (const n of [1, -1])
            facing(
              t,
              [
                v(a[0] - 0.25, a[1], a[2] - 0.3),
                v(b[0] - 0.05, b[1], b[2] - 0.38),
                v(b[0] + 0.05, b[1], b[2] + 0.38),
                v(a[0] + 0.25, a[1], a[2] + 0.3),
              ],
              [0.2, n, 0],
            );
        }
      },
      { gloss: 1, crease: 20 },
    );
    m.solidRound(0, 0, 1.4, 2);
    m.solidRound(1.55, -1.0, 0.3, 1.5);
    m.lamp([-0.4, 3.1, -1.4], 'bulb', 1.8, 5);
    m.place([-1.5, 0, -0.95], 'work', 'work', 235);
  },
});

/** It says ping. Then you wait. */
export const ping = piece({
  id: 'in_i122_4_ping',
  name: 'Saying hello',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('white'), line: skin('tomato', 'Edge') },
  build(o, m) {
    const tilt = { at: [0, 1.75, 0.2] as [number, number, number], lean: -30, tip: 16 };
    m.part(
      'navy',
      (t) => {
        drum(t, 0, 0.2, 0, 0.3, 0.75, 20, 0.04);
        drum(t, 0, 0.2, 0.28, 1.6, 0.2, 12, 0.03, 0.14);
        ball(t, 0, 1.62, 0.2, 0.24, 1, 12, 7);
      },
      shiny,
    );
    m.at(tilt, () => {
      m.part(
        o.skin,
        (t) =>
          lathe(
            t,
            [
              p(0, 0.02),
              p(0.55, 0.1),
              p(1.0, 0.33),
              p(1.32, 0.66),
              p(1.36, 0.64),
              p(1.04, 0.26),
              p(0.55, 0.0),
              p(0, -0.08),
            ],
            28,
          ),
        satin,
      );
      m.part(o.line, (t) => hoop(t, 0, 0.66, 0, 1.34, 0.045, 30, 6), shiny);
      m.part(
        'steel',
        (t) => around(3, (c, s) => rod(t, v(c * 0.95, 0.32, s * 0.95), v(0, 1.05, 0), 0.028, 5)),
        satin,
      );
      m.part(o.line, (t) => ball(t, 0, 1.08, 0, 0.13, 1, 11, 6), shiny);
    });
    // The desk with the button and the round green glass.
    m.at({ at: [-0.1, 0, -1.25] }, () => {
      m.part(o.skin, (t) => soft(t, -0.78, 0.78, 0, 0.72, -0.28, 0.3, 0.05, true), satin);
      m.part('navy', (t) => slab(t, 0, 0.16, -0.285, 1.3, 0.34, 0.02), satin);
      m.solid(-0.8, 0.8, -0.3, 0.32, 1);
    });
    m.toy(
      {
        name: 'ping button',
        kind: 'once',
        secs: 8,
        sound: 'chime',
        says: [
          'Ping! … … … … … Ping!',
          'It says “hello”. It’s said “hello” back. It’s asked who’s paying.',
          'Now we wait. Biscuit?',
        ],
      },
      () => {
        m.at({ at: [-0.1, 0.72, -1.3], lean: 34 }, () => {
          m.part(o.line, (t) => drum(t, 0.48, 0.02, 0, 0.12, 0.17, 14, 0.03), shiny);
          m.part('coal', (t) => drum(t, -0.2, 0, 0, 0.05, 0.4, 22, 0.02), shiny);
          m.part('pine', (t) => disc(t, -0.2, 0.054, 0, 0.35, 20), { glow: 0.35, casts: false });
          m.part(
            'neongreen',
            (t) => {
              for (const r of [0.12, 0.24, 0.345]) hoop(t, -0.2, 0.056, 0, r, 0.007, 18, 3);
            },
            { glow: 1, casts: false },
          );
          m.move(
            { k: 'spin', axis: [0, 1, 0], at: [-0.2, 0, 0], rate: -0.35 },
            () =>
              m.part(
                'neongreen',
                (t) =>
                  facing(
                    t,
                    [v(-0.2, 0.062, 0), v(-0.2 + 0.34, 0.062, -0.05), v(-0.2 + 0.34, 0.062, 0.09)],
                    [0, 1, 0],
                  ),
                lit,
              ),
            false,
          );
          appears(m, [-0.32, 0.07, -0.13], () =>
            m.part('neonyellow', (t) => ball(t, -0.32, 0.07, -0.13, 0.045, 0.6, 7, 4), lit),
          );
        });
        // Out it goes, in rings; and a good while later, somebody else's come in.
        m.at(tilt, () => {
          for (let i = 0; i < 3; i++)
            m.move({ k: 'ride', way: [0, 9, 0], every: 8, phase: (3 - i) * 0.035 }, () =>
              appears(m, [0, 0.6, 0], () =>
                m.part('neonblue', (t) => hoop(t, 0, 0.6, 0, 0.5 + i * 0.2, 0.035, 22, 5), lit),
              ),
            );
          for (let i = 0; i < 2; i++)
            m.move({ k: 'ride', way: [0, -5.2, 0], every: 8, phase: i * 0.04 }, () =>
              appears(m, [0, 6, 0], () =>
                m.part('neongreen', (t) => hoop(t, 0, 6, 0, 0.42 + i * 0.22, 0.045, 22, 5), lit),
              ),
            );
        });
        m.lamp([-0.3, 1.3, -1.7], 'neongreen', 1.4, 3.4);
      },
    );
    m.solidRound(0, 0.2, 0.75, 2);
    m.place([-0.1, 0, -2.0], 'work', 'work', 180);
  },
});

/** If it lives through this, it can live through anything. */
export const shaker = piece({
  id: 'in_i122_4_shaker',
  name: 'Shaking table',
  shelf: 'work',
  zero: 'middle',
  params: { skin: skin('sunflower') },
  build(o, m) {
    m.part(o.skin, (t) => soft(t, -0.7, 0.7, 0, 0.42, -0.5, 0.5, 0.04, true), satin);
    m.part(
      'ink',
      (t) => {
        for (let i = 0; i < 5; i++)
          facing(
            t,
            [
              v(-0.6 + i * 0.26, 0.06, -0.505),
              v(-0.47 + i * 0.26, 0.06, -0.505),
              v(-0.34 + i * 0.26, 0.36, -0.505),
              v(-0.47 + i * 0.26, 0.36, -0.505),
            ],
            [0, 0, -1],
          );
      },
      flat,
    );
    m.part(
      'chrome',
      (t) => {
        for (const x of SIDES)
          for (const z of SIDES)
            for (let i = 0; i < 4; i++) hoop(t, x * 0.45, 0.45 + i * 0.05, z * 0.3, 0.08, 0.018, 8, 3);
      },
      shiny,
    );
    m.toy(
      {
        name: 'shaking table',
        kind: 'once',
        secs: 3,
        sound: 'buzz',
        says: [
          'Y-y-y-you w-w-w-want m-m-milk in th-th-that?',
          'If it can live through this it can live through Monday.',
          'The satellite failed. The jelly passed.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.4, 0], by: 0.1, every: 0.12 }, () => {
          m.part('white', (t) => soft(t, -0.68, 0.68, 0.64, 0.72, -0.48, 0.48, 0.03), satin);
          m.at({ at: [0.2, 0.72, 0.05], scale: 0.55 }, () => {
            foil(m, 'chrome', 0.7, 0.7, 0.6);
            for (const s of SIDES) m.at({ at: [s * 0.3, 0.4, 0], tip: s * 24 }, () => wing(m, s, 0.75, 0.5));
            m.part(
              'tomato',
              (t) => {
                rod(t, v(0, 0.7, 0), v(0, 1.05, 0), 0.025, 5);
                ball(t, 0, 1.1, 0, 0.08, 1, 8, 5);
              },
              shiny,
            );
          });
          m.move({ k: 'swing', axis: [1, 0, 0], at: [-0.42, 0.72, -0.1], by: 0.22, every: 0.23 }, () => {
            m.part(
              'jam',
              (t) =>
                lathe(
                  t,
                  [
                    p(0.17, 0.75),
                    p(0.165, 0.86),
                    p(0.12, 0.88),
                    p(0.11, 0.97),
                    p(0.07, 0.99),
                    p(0.05, 1.05),
                    p(0, 1.06),
                  ],
                  10,
                  -0.42,
                  -0.1,
                ),
              { gloss: 1 },
            );
          });
          m.part(
            'snow',
            (t) => lathe(t, [p(0.12, 0.72), p(0.24, 0.755), p(0, 0.755)], 14, -0.42, -0.1),
            shiny,
          );
        });
      },
    );
  },
});

/** The first telephone with a very long string. */
export const tin = piece({
  id: 'in_i122_4_tin',
  name: 'Tin with a long string',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_, m) {
    // Up on a stool, so as to be nearer.
    m.part(
      'larch',
      (t) => {
        drum(t, 0, 0, 0.44, 0.52, 0.3, 16, 0.02);
        around(3, (c, s) => rod(t, v(c * 0.2, 0.46, s * 0.2), v(c * 0.28, 0, s * 0.28), 0.032, 5));
      },
      satin,
    );
    m.solidRound(0, 0, 0.36, 1.9);
    m.toy(
      {
        name: 'tin with a long string',
        kind: 'once',
        secs: 3.5,
        sound: 'ring',
        says: [
          'Hello? HELLO? … It’s for you. They won’t say who. Or what.',
          'It’s a bad line. It’s four hundred miles of string.',
          'She says it’s raining there. In SPACE. I said, that’s your end.',
        ],
      },
      () => {
        m.at({ at: [0, 0.52, 0] }, () =>
          bod(m, {
            shirt: 'lagoon',
            skin: SKINTONES[0],
            hair: HAIRS[4],
            cut: 'curls',
            left: [6, 40],
            right: [138, 10],
            look: 0,
            nod: -10,
          }),
        );
        m.move({ k: 'swing', axis: [0, 1, 0], at: [-0.4, 1.8, 0], by: 0.1, every: 0.15 }, () => {
          m.part(
            'chrome',
            (t) => pipe(t, [v(-0.28, 1.78, -0.04), v(-0.5, 1.86, -0.04)], [0.12, 0.12], 12),
            shiny,
          );
          m.part('tomato', (t) => pipe(t, [v(-0.32, 1.795, -0.04), v(-0.45, 1.845, -0.04)], 0.127, 12), {
            gloss: 0.5,
          });
        });
        m.part('snow', (t) => rod(t, v(-0.5, 1.86, -0.04), v(-5.0, 2.75, 5.3), 0.012, 4), { casts: false });
      },
    );
  },
});

/** Please sign in. He has come a long way, and he has his own pen. */
export const visitor = piece({
  id: 'in_i122_4_visitor',
  name: 'Visitors’ book',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('slime') },
  build(o, m) {
    m.part(
      'navy',
      (t) => {
        soft(t, -0.55, 0.55, 0, 0.72, 0.1, 0.5, 0.03, true);
        soft(t, -0.62, 0.62, 0.7, 0.78, 0.02, 0.56, 0.02);
      },
      satin,
    );
    m.part(
      'snow',
      (t) => {
        for (const s of SIDES)
          facing(
            t,
            [v(0, 0.785, 0.1), v(s * 0.34, 0.815, 0.1), v(s * 0.34, 0.815, 0.46), v(0, 0.785, 0.46)],
            [0, 1, 0],
          );
      },
      matt,
    );
    m.part(
      'ink',
      (t) => {
        for (let i = 0; i < 5; i++)
          for (const s of SIDES) slab(t, s * 0.17, 0.806 - 0.0, 0.15 + i * 0.06, 0.2, 0.002, 0.012);
      },
      { casts: false },
    );
    m.part(
      'brass',
      (t) => {
        ball(t, 0.48, 0.8, 0.28, 0.075, 0.7, 9, 5);
        ball(t, 0.48, 0.86, 0.28, 0.02, 1, 5, 3);
      },
      shiny,
    );
    m.solid(-0.6, 0.6, 0.04, 0.55, 0.8);
    m.toy(
      {
        name: 'visitor',
        kind: 'once',
        secs: 3,
        sound: 'boing',
        says: [
          'Name: Blurp. From: up. Here to see: the kettle.',
          'Reason for visit: you pinged.',
          '“How long are you staying?” “What is long?”',
        ],
      },
      () => {
        m.at({ at: [0, 0, -0.32], deg: 158 }, () =>
          m.move({ k: 'bob', way: [0, 0.14, 0], every: 0.75 }, () => {
            const c = o.skin;
            m.part(
              c,
              (t) => {
                lathe(
                  t,
                  [p(0, 0.06), p(0.17, 0.08), p(0.23, 0.26), p(0.2, 0.5), p(0.13, 0.62), p(0, 0.66)],
                  12,
                );
                ball(t, 0, 0.84, 0, 0.29, 0.82, 14, 8);
                for (const s of SIDES) {
                  ball(t, s * 0.12, 0.05, -0.06, 0.1, 0.6, 8, 4);
                  pipe(
                    t,
                    bend([s * 0.16, 0.5, 0], [s * 0.4, 0.5, -0.05], [s * 0.3, s > 0 ? 0.7 : 0.3, -0.28], 4),
                    [0.05, 0.045, 0.04, 0.04, 0.055],
                    6,
                  );
                  pipe(
                    t,
                    bend([s * 0.12, 1.04, 0], [s * 0.14, 1.2, 0], [s * 0.26, 1.28, -0.02], 3),
                    0.018,
                    5,
                  );
                  ball(t, s * 0.26, 1.3, -0.02, 0.055, 1, 7, 4);
                }
              },
              { gloss: 0.6 },
            );
            eyes(m, 0, 0.88, -0.22, 0.14, 0.085);
            m.part('snow', (t) => ball(t, 0, 0.98, -0.2, 0.085, 1.1, 9, 5), shiny);
            m.part(
              'ink',
              (t) => {
                ball(t, 0, 0.98, -0.26, 0.042, 1.15, 7, 4);
                pipe(t, bend([-0.08, 0.74, -0.27], [0, 0.69, -0.29], [0.08, 0.74, -0.27], 4), 0.012, 4);
              },
              shiny,
            );
            // The badge says he is one.
            m.part('snow', (t) => slab(t, -0.09, 0.36, -0.215, 0.14, 0.1, 0.012));
            m.part('tomato', (t) => slab(t, -0.09, 0.43, -0.222, 0.14, 0.03, 0.008));
            m.part('sunflower', (t) => rod(t, v(0.27, 0.62, -0.36), v(0.36, 0.86, -0.24), 0.018, 5), shiny);
          }),
        );
      },
    );
    m.part('coral', (t) => soft(t, -0.72, -0.46, 0, 0.36, -0.62, -0.2, 0.05), satin);
    m.part('walnut', (t) => {
      pipe(t, bend([-0.59, 0.35, -0.5], [-0.59, 0.47, -0.41], [-0.59, 0.35, -0.32], 4), 0.018, 5);
      for (const z of [-0.52, -0.3]) slab(t, -0.59, 0, z, 0.27, 0.365, 0.04);
    });
    m.solidRound(0, -0.32, 0.28, 1);
    m.solid(-0.75, -0.45, -0.62, -0.2, 0.5);
  },
});

/** The sun, and whoever is going round it: it hangs over the middle and lights the lot. */
export const orrery = piece({
  id: 'in_i122_4_orrery',
  name: 'Sun and planets',
  shelf: 'lights',
  zero: 'ceiling',
  solid: 'none',
  params: {},
  build(_, m) {
    const y = -0.95;
    m.part('brass', (t) => rod(t, v(0, 0, 0), v(0, y, 0), 0.02, 5), { casts: false, gloss: 1 });
    m.toy(
      {
        name: 'sun',
        dusk: true,
        sound: 'hum',
        says: ['Off. Nine planets say “oi”.', 'That’s us, the blue one. We’re behind the lampshade.'],
      },
      () => {
        m.part('neonyellow', (t) => ball(t, 0, y, 0, 0.24, 1, 14, 8), lit);
        m.lamp([0, y - 0.1, 0], 'bulb', 2.2, 6.5);
      },
    );
    m.part('flame', (t) => ball(t, 0, y, 0, 0.225, 1, 12, 7), { glow: 0.25 });
    (
      [
        ['coral', 0.55, 0.075, 0.21],
        ['pool', 0.85, 0.11, 0.13],
        ['terracotta', 1.12, 0.085, 0.09],
        ['waffle', 1.5, 0.2, 0.05],
      ] as const
    ).forEach(([c, r, s, rate], i) =>
      m.move({ k: 'spin', axis: [0, 1, 0], at: [0, y, 0], rate }, () => {
        m.at({ deg: i * 97 }, () => {
          m.part('brass', (t) => rod(t, v(0, y + 0.24 - i * 0.02, 0), v(r, y - 0.02 * i, 0), 0.01, 4), {
            casts: false,
            gloss: 1,
          });
          m.part(c, (t) => ball(t, r, y - 0.02 * i, 0, s, 1, 11, 7), satin);
          if (i === 3) m.part('honey', (t) => hoop(t, r, y - 0.06, 0, 0.31, 0.03, 18, 4), shiny);
        });
      }),
    );
  },
});

/** Painted on the floor: where to stand, and where not to. */
export const orbit = piece({
  id: 'in_i122_4_orbit',
  name: 'Orbits on the floor',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: {},
  build(_, m) {
    m.part(
      'snow',
      (t) => {
        for (const [r, a0, a1] of [
          [2.9, 0.2, 6.0],
          [3.6, 1.0, 5.6],
        ] as const)
          for (let k = 0; k < 15; k++) {
            const a = a0 + ((a1 - a0) * k) / 15;
            const q = [0, 0.08, 0.16].map((e) => v(cos(a + e) * r * 1.28, 0.012, sin(a + e) * r * 0.86));
            strip(t, q, 0.07);
          }
      },
      flat,
    );
    m.part(
      'sunflower',
      (t) => {
        for (const [x, z, r] of [
          [3.35, -1.55, 0.2],
          [-3.9, -1.3, 0.15],
          [-1.1, -2.95, 0.12],
        ] as const)
          disc(t, x, 0.016, z, r, 14);
      },
      flat,
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I122-4',
  name: 'Satellite works',
  w: 12.6,
  d: 8.4,
  h: 4,
  shape: 'eight',
  floor: 'carpet',
  paper: 'half',
  paint: {
    wall: 'mist',
    wall2: 'navy',
    trim: 'white',
    floor: 'tomato',
    floor2: 'tomato',
    one: 'white',
    two: 'navy',
    three: 'sunflower',
  },
  dim: 0.12,
  says: [
    'It’s not lost. It’s in orbit.',
    'I put my sandwiches in that one. They’re over Peru.',
    'Somebody upstairs keeps answering.',
    'Is it recyclable? The gold?',
    'I only wanted a job with a window.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.6, h: 2.3, c: 'tomato' },
    { kind: 'window', wall: 'back', along: 0, w: 2.8, h: 1.7, up: 1.7, top: 'round', bars: 'none' },
    { kind: 'window', wall: 3, along: 0, w: 1.7, h: 1.7, up: 1.7, top: 'round', bars: 'none' },
    { kind: 'window', wall: 5, along: 0, w: 1.7, h: 1.7, up: 1.7, top: 'round', bars: 'none' },
    { kind: 'window', wall: 1, along: 0, w: 1.7, h: 1.5, up: 1.1 },
    { kind: 'window', wall: 7, along: 0, w: 1.7, h: 1.5, up: 1.1 },
  ],
  pieces: [
    { p: 'in_i122_4_orbit', at: [0, 0, 0] },
    { p: 'in_i122_4_present', at: [-0.3, 0, 1.3], deg: 6 },
    { p: 'in_i122_4_ping', at: [3.6, 0, 1.5], deg: 30 },
    { p: 'in_i122_4_shaker', at: [-3.9, 0, 1.2], deg: -38 },
    { p: 'in_i122_4_tin', at: [1.25, 0, -2.75] },
    { p: 'in_i122_4_visitor', at: [-2.4, 0, -2.0], deg: -16 },
    { p: 'in_i122_4_orrery', at: [0.9, 0, -0.4] },
    { p: 'in_pendant', at: [-2.6, 0, 0.2], o: { kind: 'star', drop: 0.7, skin: 'neonyellow' } },
    { p: 'in_pendant', at: [-3.9, 0, -1.4], o: { kind: 'star', drop: 1.3, skin: 'neonyellow', power: 0.8 } },
    { p: 'in_pendant', at: [3.2, 0, -1.6], o: { kind: 'star', drop: 1, skin: 'neonyellow' } },
    { p: 'in_lab_bench', at: [-4.9, 0, -0.9], deg: 90, o: { w: 1.8, skin: 'snow', top: 'two' } },
    { p: 'in_w2_lunch', at: [4.3, 0, -1.7], deg: 26, o: { skin: 'two' } },
    { p: 'in_doormat', at: [0, 0, -3.75], o: { w: 1.4 } },
  ],
};
export default room;
