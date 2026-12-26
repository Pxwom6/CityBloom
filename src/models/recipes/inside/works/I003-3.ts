import { steam } from '../../../kit/shelves/insideHome';
import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  lathe,
  p,
  type P2,
  pipe,
  prismY,
  rad,
  round,
  sin,
  star,
  v,
  type V3,
} from '../../../../inside/shapes';
import { speck } from '../../../../inside/shell';
import {
  appears,
  around,
  asleep,
  bird,
  bx,
  egg,
  eyes,
  flat,
  lit,
  loop,
  matt,
  plate,
  rod,
  satin,
  shiny,
  SIDES,
  smile,
  TAU,
} from './_shed';

/** The kettle maker's: inside the kettle, with the element on. */

/** The bottom of the kettle: the element, coiled across the floor. */
export const element = piece({
  id: 'in_i003_3_element',
  name: 'The element',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How far across', 1.9, 0.8, 3, 0.1) },
  build(o, m) {
    const way: V3[] = [];
    for (let i = 0; i <= 64; i++) {
      const k = i / 64;
      way.push(
        v(cos(k * TAU * 3) * o.r * (0.16 + 0.84 * k), 0.05, sin(k * TAU * 3) * o.r * (0.16 + 0.84 * k)),
      );
    }
    m.part(
      'chrome',
      (t) => {
        around(6, (c, s) =>
          rod(t, v(c * o.r * 0.2, 0.014, s * o.r * 0.2), v(c * o.r * 1.02, 0.014, s * o.r * 1.02), 0.03, 4),
        );
      },
      shiny,
    );
    m.part(
      'rust',
      (t) =>
        pipe(
          t,
          way.map(([x, , z]) => v(x, 0.04, z)),
          0.058,
          6,
        ),
      satin,
    );
    m.toy(
      {
        name: 'element',
        sound: 'hum',
        dusk: true,
        tread: true,
        says: ['Warm feet all round.', 'Slippers off!', 'Nobody fill it. Nobody even joke about filling it.'],
      },
      () => {
        m.part('poppy', (t) => pipe(t, way, 0.066, 6), lit);
        m.lamp([0, 0.6, 0], 'flame', 1.5, 6);
      },
    );
  },
});

/** One kettle. `kind` 0 to 5. */
function kettle(m: RoomMaker, c: string, kind: number): void {
  const fat = [1, 0.85, 1.2, 0.9, 1.05, 1.15][kind % 6]!;
  const tall = [1, 1.25, 0.8, 1.1, 0.9, 1][kind % 6]!;
  m.part(
    c,
    (t) => {
      lathe(
        t,
        [
          p(0, 0.0),
          p(0.24 * fat, 0.0),
          p(0.28 * fat, 0.06),
          p(0.27 * fat, 0.2 * tall),
          p(0.17 * fat, 0.36 * tall),
          p(0, 0.37 * tall),
        ],
        16,
      );
      pipe(
        t,
        [v(0.22 * fat, 0.12, -0.05), v(0.37 * fat, 0.2 * tall, -0.09), v(0.43 * fat, 0.36 * tall, -0.11)],
        [0.07, 0.045, 0.035],
        8,
      );
    },
    { gloss: 1 },
  );
  m.part(
    'ink',
    (t) => {
      ball(t, 0, 0.42 * tall, 0, 0.035, 1, 7, 4);
      pipe(
        t,
        bend([-0.19 * fat, 0.28 * tall, 0], [0, 0.78 * tall, 0], [0.19 * fat, 0.28 * tall, 0], 7),
        0.026,
        6,
      );
    },
    satin,
  );
}

/** The range, and the choir on it: it starts with one. */
export const range = piece({
  id: 'in_i003_3_range',
  name: 'Kettles on the boil',
  shelf: 'kitchen',
  zero: 'middle',
  params: { n: count('How many', 6, 3, 9), r: size('Bend', 3.2, 2, 6, 0.1), skin: skin('navy', 'Range') },
  build(o, m) {
    const span = (o.n * 0.72) / o.r;
    const at = (i: number): number => TAU / 4 - span / 2 + ((i + 0.5) * span) / o.n;
    // (A bent bench: its middle is at z 0, and it curves round you.)
    m.part(
      o.skin,
      (t) => {
        const q: P2[] = [];
        for (let i = 0; i <= 10; i++)
          q.push(
            p(
              cos(TAU / 4 - span / 2 + (span * i) / 10) * (o.r + 0.32),
              sin(TAU / 4 - span / 2 + (span * i) / 10) * (o.r + 0.32) - o.r,
            ),
          );
        for (let i = 10; i >= 0; i--)
          q.push(
            p(
              cos(TAU / 4 - span / 2 + (span * i) / 10) * (o.r - 0.32),
              sin(TAU / 4 - span / 2 + (span * i) / 10) * (o.r - 0.32) - o.r,
            ),
          );
        prismY(t, q, 0.08, 0.78);
      },
      satin,
    );
    m.part(
      'ivory',
      (t) => {
        const q: P2[] = [];
        for (let i = 0; i <= 10; i++)
          q.push(
            p(
              cos(TAU / 4 - span / 2 + (span * i) / 10) * (o.r + 0.36),
              sin(TAU / 4 - span / 2 + (span * i) / 10) * (o.r + 0.36) - o.r,
            ),
          );
        for (let i = 10; i >= 0; i--)
          q.push(
            p(
              cos(TAU / 4 - span / 2 + (span * i) / 10) * (o.r - 0.38),
              sin(TAU / 4 - span / 2 + (span * i) / 10) * (o.r - 0.38) - o.r,
            ),
          );
        prismY(t, q, 0.78, 0.86);
      },
      satin,
    );
    const cs = ['copper', 'tomato', 'lagoon', 'sunflower', 'plum', 'chrome', 'coral', 'blue', 'leaf'];
    const spot = (i: number): [V3, number] => {
      const a = at(i);
      return [v(cos(a) * o.r, 0.86, sin(a) * o.r - o.r), ((a - TAU / 4) * -360) / TAU];
    };
    for (let i = 0; i < o.n; i++) {
      const [q, deg] = spot(i);
      m.at({ at: [q[0], 0, q[2]], deg }, () => {
        m.part(
          'marigold',
          (t) => board(t, [p(-0.2, 0.3), p(0.2, 0.3), p(0.2, 0.55), p(-0.2, 0.55)], -0.345, 0.04, 0.03),
          { glow: 0.55, casts: false },
        );
        m.part('brass', (t) => plate(t, 0, 0.67, -0.33, 0.04, 0.05, 8), shiny);
      });
    }
    m.toy(
      {
        name: 'kettles',
        kind: 'once',
        secs: 4,
        sound: 'toot',
        says: [
          'All together now: FWEEEEEE.',
          'It’s a chord! It’s nearly a chord.',
          'Tea for sixty?',
          'And the big one takes the bass.',
        ],
      },
      () => {
        for (let i = 0; i < o.n; i++) {
          const [q, deg] = spot(i);
          m.move({ k: 'bob', way: [0, 0.05, 0], every: 0.22 + (i % 3) * 0.05 }, () => {
            m.at({ at: q, deg, scale: 1.28 }, () => {
              if (i === o.n - 2) spy(m);
              else kettle(m, cs[i % 9]!, i);
            });
          });
          appears(m, [q[0], q[1] + 0.5, q[2]], () => {
            for (let k = 0; k < 2; k++)
              m.move({ k: 'ride', way: [0.35, 1.0, -0.1], every: 0.9, phase: (i * 0.37 + k / 2) % 1 }, () =>
                m.part('snow', (t) => ball(t, q[0] + 0.45, q[1] + 0.5, q[2] - 0.15, 0.13, 0.9, 8, 5), {
                  gloss: 0,
                  casts: false,
                }),
              );
          });
        }
      },
    );
    for (let i = 0; i + 1 < o.n; i += 2) {
      const a = (at(i) + at(i + 1)) / 2;
      m.place(
        [cos(a) * (o.r - 0.85), 0, sin(a) * (o.r - 0.85) - o.r],
        'work',
        'work',
        180 - ((a - TAU / 4) * 360) / TAU,
      );
      m.solidRound(cos(at(i)) * o.r, sin(at(i)) * o.r - o.r, 0.42, 0.9);
      m.solidRound(cos(at(i + 1)) * o.r, sin(at(i + 1)) * o.r - o.r, 0.42, 0.9);
    }
  },
});

/** A teapot, trying to pass. */
function spy(m: RoomMaker): void {
  m.part(
    'snow',
    (t) => {
      lathe(t, [p(0, 0), p(0.15, 0), p(0.29, 0.16), p(0.22, 0.32), p(0.12, 0.37), p(0, 0.37)], 16);
      pipe(t, [v(0.24, 0.14, -0.05), v(0.38, 0.2, -0.08), v(0.44, 0.34, -0.1)], [0.06, 0.04, 0.03], 7);
      loop(t, -0.32, 0.19, 0, 0.11, 0.025, 12, 5);
      ball(t, 0, 0.4, 0, 0.04, 1, 7, 4);
    },
    shiny,
  );
  m.part('rose', (t) => {
    for (const [x, y] of [
      [-0.14, 0.2],
      [0.15, 0.22],
      [-0.02, 0.08],
    ] as const)
      ball(t, x, y, -0.235, 0.036, 1, 6, 4);
  });
  // The disguise: a handle on a string, and glasses with a moustache.
  m.part('cocoa', (t) => {
    pipe(t, bend([-0.2, 0.3, 0], [0.05, 0.82, 0], [0.22, 0.26, 0], 6), 0.024, 5);
    for (const s of SIDES)
      pipe(
        t,
        bend([0, 0.13, -0.3], [s * 0.09, 0.18, -0.31], [s * 0.15, 0.09, -0.27], 4),
        [0.03, 0.034, 0.024, 0.008],
        6,
      );
  });
  m.part(
    'ink',
    (t) => {
      for (const s of SIDES) loop(t, s * 0.075, 0.235, -0.275, 0.055, 0.013, 12, 4);
    },
    shiny,
  );
  m.part('blush', (t) => egg(t, 0, 0.18, -0.31, 0.035, 0.04, 0.05, 7, 4), shiny);
  m.at({ at: [0, 0.235, -0.255] }, () =>
    m.part(
      'ink',
      (t) => {
        for (const s of SIDES) ball(t, s * 0.075, 0, 0, 0.02, 1, 5, 3);
      },
      shiny,
    ),
  );
}

/** The spout, from the inside: a round hole with a lot of sky at the end of it. */
export const spout = piece({
  id: 'in_i003_3_spout',
  name: 'Spout, from inside',
  shelf: 'walls',
  zero: 'wall',
  params: { r: size('How big', 0.75, 0.4, 1.2, 0.05), y: size('How high', 1.9, 1, 3, 0.1) },
  build(o, m) {
    m.part('copper-', (t) => board(t, round(20, o.r * 1.22, 0, o.y), -0.1, 0.1, 0.03), { gloss: 1 });
    m.part('screen', (t) => board(t, round(20, o.r * 0.78, 0.0, o.y + 0.03), -0.125, 0.02), {
      gloss: 1,
      glow: 0.35,
      casts: false,
    });
    m.part(
      'snow',
      (t) => {
        for (const [x, y, r] of [
          [-0.2, 0.1, 0.13],
          [-0.05, 0.16, 0.16],
          [0.12, 0.09, 0.12],
        ] as const)
          board(t, round(10, r * o.r * 1.4, x * o.r * 1.4, o.y + y), -0.13, 0.02);
      },
      flat,
    );
    m.part('gold', (t) => loop(t, 0, o.y, -0.12, o.r, 0.09, 22, 7), shiny);
    // A swallow that uses it as a door.
    m.toy(
      {
        name: 'spout',
        kind: 'once',
        secs: 3,
        sound: 'tweet',
        says: [
          'Tweet! Everyone uses the front door but her.',
          'That’s the spout. That’s how the outside gets in.',
        ],
      },
      () =>
        m.move({ k: 'open', way: [0, -0.35, -0.9], time: 0.7 }, () =>
          m.at({ at: [0.1, o.y - o.r * 0.75, -0.42], scale: 1.5 }, () =>
            bird(m, { c: 'navy', belly: 'snow', wing: 'ink', tail: 0.2, legs: 0.05 }),
          ),
        ),
    );
  },
});

/** Steam, up under the lid. */
export const clouds = piece({
  id: 'in_i003_3_clouds',
  name: 'Steam under the lid',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: {
    r: size('Round the edge at', 4, 1, 7, 0.1),
    from: size('From (degrees)', 40, 0, 360, 5),
    to: size('To (degrees)', 140, 0, 360, 5),
    n: count('How many', 7, 1, 14),
  },
  build(o, m) {
    for (let i = 0; i < o.n; i++) {
      const a = rad(o.from + ((o.to - o.from) * i) / Math.max(1, o.n - 1));
      const [x, z, k] = [cos(a) * o.r, sin(a) * o.r, 0.8 + speck(i, 3) * 0.5];
      m.move({ k: 'bob', way: [0, 0.06, 0], every: 3.2 + (i % 3) * 0.7, phase: speck(i, 9) }, () =>
        m.part(
          'snow',
          (t) => {
            egg(t, x, 0, z, 0.5 * k, 0.26 * k, 0.32 * k, 10, 6);
            egg(t, x + 0.35 * k, -0.06, z, 0.32 * k, 0.18 * k, 0.26 * k, 9, 5);
            egg(t, x - 0.36 * k, -0.04, z, 0.34 * k, 0.2 * k, 0.26 * k, 9, 5);
          },
          { gloss: 0, casts: false },
        ),
      );
    }
  },
});

/** The shine on the wall: it gives you a nose. */
export const shine = piece({
  id: 'in_i003_3_shine',
  name: 'Shiny bit of wall',
  shelf: 'walls',
  zero: 'wall',
  params: {},
  build(_o, m) {
    m.part('gold', (t) => board(t, round(24, 0.72, 0, 1.55, 1.25), -0.04, 0.04, 0.02), shiny);
    m.part('butter', (t) => board(t, round(24, 0.62, 0, 1.55, 1.27), -0.05, 0.015), shiny);
    m.toy(
      {
        name: 'polished bit',
        kind: 'once',
        secs: 2.6,
        sound: 'squeak',
        says: [
          'Is my nose really like that?',
          'You look well. Wide, but well.',
          'He’s polished that bit since he was twelve.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 1.5, 0], by: 0.09, every: 0.7 }, () => {
          // Whoever is polishing, as the wall sees him.
          m.part(
            'peach',
            (t) => {
              board(t, round(20, 0.42, 0, 1.6, 0.86), -0.062, 0.012);
              egg(t, 0, 1.5, -0.075, 0.27, 0.2, 0.09, 14, 7);
            },
            satin,
          );
          m.part('cocoa', (t) =>
            board(
              t,
              [
                p(-0.42, 1.68),
                p(-0.3, 1.95),
                p(0, 2.02),
                p(0.3, 1.95),
                p(0.42, 1.68),
                p(0.2, 1.84),
                p(-0.2, 1.84),
              ],
              -0.075,
              0.02,
              0.01,
            ),
          );
          m.part(
            'ink',
            (t) => {
              for (const s of SIDES) egg(t, s * 0.2, 1.74, -0.075, 0.03, 0.045, 0.015, 7, 4);
            },
            shiny,
          );
          smile(m, 0, 1.33, -0.075, 0.4, 0.02);
        }),
    );
    m.part('sunflower', (t) => bx(t, 0.62, 0.86, -0.16, 0.26, 0.1, 0.18, 0.03), matt);
  },
});

/** The boss's office: a kettle with a door. He's in. He's having a coffee. */
export const office = piece({
  id: 'in_i003_3_office',
  name: 'Boss’s kettle',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { s: size('How big', 1, 0.6, 1.4, 0.05) },
  build(o, m) {
    m.at({ scale: o.s }, () => {
      m.part(
        'lagoon',
        (t) => {
          lathe(
            t,
            [p(0, 0), p(1.0, 0), p(1.12, 0.14), p(1.08, 0.8), p(0.86, 1.5), p(0.55, 1.78), p(0, 1.84)],
            24,
          );
          pipe(t, [v(0.85, 0.7, 0.1), v(1.35, 1.05, 0.15), v(1.55, 1.75, 0.18)], [0.26, 0.16, 0.13], 10);
        },
        shiny,
      );
      m.part(
        'gold',
        (t) => {
          lathe(t, [p(1.1, 0.1), p(1.16, 0.13), p(1.14, 0.22), p(1.09, 0.2)], 24);
          lathe(t, [p(0.6, 1.72), p(0.64, 1.76), p(0.6, 1.83), p(0.54, 1.81)], 20);
          ball(t, 0, 1.92, 0, 0.12, 0.9, 10, 6);
        },
        shiny,
      );
      m.part(
        'cocoa',
        (t) => pipe(t, bend([-0.82, 1.3, 0.05], [0, 3.1, 0.05], [0.82, 1.3, 0.05], 9), 0.075, 7),
        satin,
      );
      // What there is to see when the door's open.
      m.part(
        'butter',
        (t) =>
          board(
            t,
            [p(-0.4, 0.06), p(0.4, 0.06), p(0.4, 1.0), p(0.24, 1.26), p(-0.24, 1.26), p(-0.4, 1.0)],
            -1.13,
            0.1,
            0.02,
          ),
        { glow: 0.55, casts: false },
      );
      m.at({ at: [0, 0.07, -1.0], scale: 0.86 }, () => {
        m.part('#8a8f9c', (t) => bx(t, 0, 0.3, 0.02, 0.44, 0.5, 0.2, 0.08));
        m.part('peach', (t) => {
          ball(t, 0, 0.98, -0.06, 0.2, 1, 12, 7);
          ball(t, 0, 0.95, -0.26, 0.045, 1, 7, 4);
        });
        eyes(m, 0, 1.02, -0.24, 0.075, 0.035);
        m.part('mist', (t) => {
          for (const s of SIDES)
            pipe(
              t,
              bend([0, 0.9, -0.27], [s * 0.08, 0.93, -0.28], [s * 0.15, 0.84, -0.23], 4),
              [0.03, 0.035, 0.026, 0.01],
              6,
            );
        });
        m.part('tomato', (t) =>
          board(t, [p(-0.03, 0.78), p(0.03, 0.78), p(0.055, 0.45), p(0, 0.37), p(-0.055, 0.45)], -0.13, 0.03),
        );
        // Guilty as anything: a paper cup with a bean on it.
        m.part(
          'snow',
          (t) => lathe(t, [p(0, 0.5), p(0.07, 0.5), p(0.095, 0.72), p(0, 0.72)], 12, -0.16, -0.24),
          satin,
        );
        m.part(
          'coffee',
          (t) => {
            lathe(t, [p(0.081, 0.57), p(0.087, 0.57), p(0.094, 0.65), p(0.08, 0.65)], 12, -0.16, -0.24);
            lathe(t, [p(0, 0.72), p(0.105, 0.72), p(0.09, 0.76), p(0, 0.77)], 12, -0.16, -0.24);
          },
          satin,
        );
      });
      m.toy(
        {
          name: 'boss’s door',
          kind: 'once',
          secs: 3,
          sound: 'creak',
          says: ['He’s having a COFFEE!', '“You saw nothing. It’s tea. It’s very dark tea.”', 'Slam.'],
        },
        () =>
          m.move({ k: 'open', axis: [0, 1, 0], at: [0.42, 0, -1.2], by: -2.0, time: 0.35 }, () => {
            m.part(
              'tomato',
              (t) =>
                board(
                  t,
                  [
                    p(-0.42, 0.05),
                    p(0.42, 0.05),
                    p(0.42, 1.02),
                    p(0.25, 1.29),
                    p(-0.25, 1.29),
                    p(-0.42, 1.02),
                  ],
                  -1.24,
                  0.07,
                  0.02,
                ),
              satin,
            );
            m.part(
              'gold',
              (t) => {
                ball(t, -0.3, 0.62, -1.28, 0.05, 1, 8, 5);
                board(t, star(5, 0.13, 0.06, 0, 0.98, 0), -1.26, 0.03);
              },
              shiny,
            );
          }),
      );
      steam(m, 1.58, 1.9, 0.18, 3, 'snow', 2.6);
      m.solidRound(0, 0, 1.12 * o.s, 1.9);
      m.solidRound(1.2 * o.s, 0.12, 0.3, 1.9);
    });
  },
});

/** One small electric kettle, plugged in, asleep: it does the nights. */
export const electric = piece({
  id: 'in_i003_3_electric',
  name: 'Electric one, asleep',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    m.part('teal', (t) => bx(t, 0, 0.02, 0.05, 0.95, 0.2, 0.75, 0.08), matt);
    m.part('snow', (t) => bx(t, 0, 0.18, 0.1, 0.85, 0.1, 0.6, 0.05), matt);
    m.toy(
      {
        name: 'electric kettle',
        kind: 'once',
        secs: 2.6,
        sound: 'click',
        says: [
          'Shh. She does the night shift.',
          'Click. “Already?”',
          'She’s modern. She goes off by herself.',
        ],
      },
      () => {
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.27, 0.1], by: 0.05, every: 1.8 }, () => {
          m.at({ at: [0, 0.27, 0.1] }, () => {
            m.part(
              'icing',
              (t) => {
                lathe(t, [p(0, 0), p(0.26, 0), p(0.27, 0.05), p(0.2, 0.62), p(0.15, 0.68), p(0, 0.69)], 16);
                pipe(t, [v(0.17, 0.48, 0), v(0.32, 0.58, 0)], [0.08, 0.05], 7);
              },
              shiny,
            );
            m.part(
              'snow',
              (t) => pipe(t, bend([-0.18, 0.6, 0], [-0.52, 0.5, 0], [-0.25, 0.1, 0], 6), 0.035, 6),
              shiny,
            );
            asleep(m, 0.4, -0.245, 0.09, 0.04);
            m.part(
              'navy',
              (t) => {
                pipe(t, [v(0, 0.66, 0), v(0.06, 0.82, 0.02), v(0.24, 0.84, 0.02)], [0.17, 0.1, 0.03], 9);
                ball(t, 0.27, 0.82, 0.02, 0.05, 1, 7, 4);
              },
              matt,
            );
          });
        });
        appears(m, [0.15, 1.2, 0], () =>
          m.part('neonyellow', (t) => plate(t, 0, 0.42, -0.14, 0.05, 0.03, 10), lit),
        );
      },
    );
    m.part('ink', (t) => pipe(t, bend([-0.3, 0.3, 0.1], [-0.9, 0, 0.0], [-0.5, 0.02, 0.6], 6), 0.018, 4));
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I003-3',
  name: 'Kettle maker',
  w: 9.4,
  d: 7.6,
  h: 3.6,
  shape: 'round',
  floor: 'check',
  paper: 'plain',
  dim: 0.2,
  paint: {
    floor: 'apricot',
    floor2: 'crust',
    wall: 'copper',
    wall2: 'copper',
    trim: 'gold',
    wood: 'walnut',
    one: 'navy',
    two: 'tomato',
    three: 'lagoon',
  },
  says: [
    'Mind your head on the lid.',
    'We make the tea. It’s sort of the point.',
    'It’s cosy. Then it’s very cosy.',
    'That one? That’s a perfectly normal kettle.',
  ],
  openings: [{ kind: 'door', wall: 0, along: 0, w: 1.9, h: 2.5, c: 'navy' }],
  pieces: [
    { p: 'in_i003_3_range', at: [-0.7, 0, 2.95], deg: 8, o: { n: 7, r: 3.4 } },
    { p: 'in_i003_3_office', at: [3.05, 0, 0.75], deg: 30, o: { s: 1.02 } },
    { p: 'in_i003_3_element', at: [-0.25, 0, -0.55], o: { r: 1.75 } },
    { p: 'in_i003_3_shine', wall: [5, 0], o: {} },
    { p: 'in_i003_3_spout', wall: [8, 0], o: { r: 0.54, y: 2.35 } },
    { p: 'in_i003_3_clouds', at: [0, 3.5, 0], o: { r: 3.55, from: 62, to: 150, n: 5 } },
    { p: 'in_i003_3_clouds', at: [0, 3.4, 0], o: { r: 3.4, from: 25, to: 40, n: 2 } },
    { p: 'in_i003_3_electric', at: [-3.35, 0, -1.3], deg: -34 },
    {
      p: 'in_table',
      at: [2.55, 0, -2.0],
      o: { round: true, w: 0.9, d: 0.9, skin: 'walnut', places: 3, laid: 'tea' },
    },
    { p: 'in_doormat', at: [0, 0, -3.1], o: { w: 1.5 } },
  ],
};
export default room;
