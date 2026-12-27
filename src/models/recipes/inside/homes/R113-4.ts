import type { RoomRecipe } from '../../../../inside/recipe';
import type { RoomMaker } from '../../../../inside/maker';
import { piece, size, skin } from '../../../../inside/furniture';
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
  pipe,
  sin,
  soft,
  v,
  type P2,
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import { shiny, satin, matt, flat, TAU, rod, around, disc, lamp, eyes, mouse, sheet } from './_terraces';

/** How high each step of the gable is, from the middle one out. */
const STEPS = [2.95, 2.4, 1.85, 1.3] as const;
const tulip = (m: RoomMaker, c: string): void => {
  m.part(
    'lagoon',
    (t) => {
      drum(t, 0, 0, 0, 0.17, 0.1, 11, 0.015);
    },
    shiny,
  );
  m.part('snow', (t) => lathe(t, [p(0.103, 0.05), p(0.106, 0.085), p(0.103, 0.12)], 11), satin);
  m.part(
    'leaf',
    (t) => {
      rod(t, v(0, 0.15, 0), v(0.01, 0.44, 0), 0.014, 5);
      for (const s of [-1, 1])
        pipe(
          t,
          [v(s * 0.02, 0.17, 0), v(s * 0.09, 0.3, -0.03), v(s * 0.13, 0.4, -0.05)],
          [0.012, 0.032, 0.004],
          4,
        );
    },
    matt,
  );
  m.part(
    c,
    (t) => {
      lathe(t, [p(0, 0.41), p(0.06, 0.44), p(0.075, 0.51), p(0.055, 0.57), p(0, 0.55)], 9);
      for (let i = 0; i < 5; i++) {
        const a = i * 1.257;
        pipe(
          t,
          [v(cos(a) * 0.06, 0.48, sin(a) * 0.06), v(cos(a) * 0.05, 0.61, sin(a) * 0.05)],
          [0.034, 0.005],
          4,
        );
      }
    },
    satin,
  );
};
/** The gable, as it is from this side: steps, with something on every one, and two cats, of which one is china. */
export const gable = piece({
  id: 'in_r113_4_gable',
  name: 'Stepped gable with things on it',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { w: size('Width of a step', 1.0, 0.7, 1.4, 0.05), skin: skin('brick') },
  build(o, m) {
    const e = o.w;
    m.solid(-3.5 * e, 3.5 * e, -0.34, 0, 1);
    m.part(
      o.skin,
      (t) => {
        for (let i = -3; i <= 3; i++) box(t, (i - 0.5) * e, (i + 0.5) * e, 0, STEPS[Math.abs(i)]!, -0.3, 0);
      },
      { gloss: 0.1 },
    );
    // A few of its bricks, darker, and the white stones at every corner.
    m.part(
      `${o.skin}-`,
      (t) => {
        for (let i = 0; i < 46; i++) {
          const k = (i * 5) % 7;
          const x = (k - 3 + ((i * 0.37) % 0.72) - 0.36) * e;
          const y = 0.18 + ((i * 0.61) % (STEPS[Math.abs(k - 3)]! - 0.4));
          box(t, x - 0.1, x + 0.1, y, y + 0.075, -0.306, -0.29, ['z+']);
        }
      },
      flat,
    );
    m.part(
      'cream2',
      (t) => {
        for (let i = -3; i <= 3; i++) {
          const h = STEPS[Math.abs(i)]!;
          soft(t, (i - 0.5) * e - 0.03, (i + 0.5) * e + 0.03, h, h + 0.07, -0.36, 0, 0.012);
        }
      },
      satin,
    );
    const on = (i: number, make: () => void) =>
      m.at({ at: [-i * e, STEPS[Math.abs(i)]! + 0.07, -0.18] }, make);
    // Left to right as one looks: tulip, clog, cheese, tulip, cat, tulip, cat.
    on(-3, () => tulip(m, 'tomato'));
    on(-2, () => m.at({ deg: 62, scale: 1.15 }, () => clog(m, 'sunflower')));
    on(-1, () => {
      m.toy(
        {
          name: 'cheese',
          kind: 'once',
          secs: 2.2,
          sound: 'squeak',
          says: ['Occupied!', 'It was a whole one on Monday.', '“It’s mature. I’m not.”'],
        },
        () => {
          m.part(
            'cheese',
            (t) => {
              const q = Array.from({ length: 13 }, (_, i) =>
                p(cos(0.5 + (i * 5.1) / 12) * 0.24, sin(0.5 + (i * 5.1) / 12) * 0.24),
              );
              facing(t, [v(0, 0.24, 0), ...q.map(([x, z]) => v(x, 0.24, z))], [0, 1, 0]);
              for (let i = 0; i < 12; i++)
                facing(
                  t,
                  [
                    v(q[i]![0], 0, q[i]![1]),
                    v(q[i + 1]![0], 0, q[i + 1]![1]),
                    v(q[i + 1]![0], 0.24, q[i + 1]![1]),
                    v(q[i]![0], 0.24, q[i]![1]),
                  ],
                  [q[i]![0], 0, q[i]![1]],
                );
            },
            { crease: 30, gloss: 0.4 },
          );
          m.part(
            'butter',
            (t) => {
              for (const k of [0, 12]) {
                const a = 0.5 + (k * 5.1) / 12;
                sheet(t, [
                  v(0, 0, 0),
                  v(cos(a) * 0.24, 0, sin(a) * 0.24),
                  v(cos(a) * 0.24, 0.24, sin(a) * 0.24),
                  v(0, 0.24, 0),
                ]);
              }
            },
            flat,
          );
          m.move({ k: 'open', way: [0, 0.2, 0], time: 0.2 }, () =>
            m.at({ at: [0.02, 0.0, 0.0], scale: 0.85 }, () => mouse(m, 'mist', 'tomato')),
          );
        },
      );
    });
    on(0, () => m.at({ scale: 1.12 }, () => tulip(m, 'sunflower')));
    on(1, () =>
      m.toy(
        {
          name: 'cat',
          kind: 'once',
          secs: 1.4,
          sound: 'clunk',
          says: ['Clink. That one’s china.', 'China. Look at him. Thinks he’s it.', 'Wrong cat.'],
        },
        () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.09, every: 0.35 }, () =>
            m.at({ deg: 12 }, () => sitter(m, 'snow', 'lagoon', true)),
          ),
      ),
    );
    on(2, () => tulip(m, 'coral'));
    on(3, () =>
      m.toy(
        {
          name: 'other cat',
          kind: 'once',
          secs: 2.6,
          sound: 'meow',
          says: [
            'Mrrow! That one’s real. So’s the claw.',
            'He’s been sitting beside the china one since June. It’s a competition.',
            '(He blinked. China one wins.)',
          ],
        },
        () => {
          m.move({ k: 'open', way: [0, 0.24, -0.1], time: 0.18 }, () =>
            m.at({ deg: 12 }, () => sitter(m, 'snow', 'lagoon', false)),
          );
        },
      ),
    );
  },
});
/** Two cats sitting exactly alike, but for the shine. */
function sitter(m: RoomMaker, c: string, spots: string, china: boolean): void {
  const g = { gloss: china ? 1 : 0 };
  m.part(
    c,
    (t) => {
      lathe(t, [p(0, 0), p(0.14, 0), p(0.15, 0.09), p(0.1, 0.27), p(0.06, 0.34), p(0, 0.36)], 11);
      ball(t, 0, 0.42, -0.03, 0.105, 0.92, 11, 6);
      for (const s of [-1, 1]) {
        lathe(t, [p(0.036, 0.48), p(0, 0.57)], 4, s * 0.06, -0.02);
        ball(t, s * 0.05, 0.03, -0.14, 0.04, 0.7, 7, 4);
      }
    },
    g,
  );
  m.part(
    spots,
    (t) => {
      ball(t, 0.09, 0.16, -0.07, 0.055, 1.1, 7, 4);
      ball(t, -0.07, 0.2, 0.09, 0.06, 1, 7, 4);
      ball(t, 0.05, 0.48, 0.0, 0.055, 0.7, 7, 4);
    },
    g,
  );
  const tail = () =>
    m.part(
      c,
      (t) =>
        pipe(
          t,
          bend([0.08, 0.04, 0.1], [0.26, 0.02, 0.06], [0.24, 0.12, -0.1], 5),
          [0.035, 0.034, 0.03, 0.028, 0.022],
          6,
        ),
      g,
    );
  if (china) tail();
  else m.move({ k: 'swing', axis: [0, 1, 0], at: [0.06, 0, 0.1], by: 0.35, every: 1.8 }, tail, false);
  eyes(m, 0, 0.44, -0.12, 0.042, 0.024);
  m.part('coral', (t) => ball(t, 0, 0.405, -0.135, 0.014, 0.8, 5, 3), shiny);
}
function clog(m: RoomMaker, c: string): void {
  m.part(
    c,
    (t) => {
      pipe(
        t,
        [v(0, 0.09, 0.16), v(0, 0.08, 0.0), v(0, 0.085, -0.12), v(0, 0.13, -0.23), v(0, 0.19, -0.26)],
        [0.075, 0.085, 0.09, 0.06, 0.012],
        9,
      );
      soft(t, -0.06, 0.06, 0, 0.04, 0.08, 0.2, 0.01);
    },
    shiny,
  );
  m.part('umber', (t) => disc(t, 0, 0.158, 0.07, 0.055, 10, 1.5), flat);
  m.part(
    'tomato',
    (t) => {
      for (const s of [-1, 1]) ball(t, s * 0.05, 0.14, -0.13, 0.022, 0.5, 5, 3);
    },
    flat,
  );
}

/** Bicycles get dirty. There is one bath. It isn't complicated. */
export const bath = piece({
  id: 'in_r113_4_bath',
  name: 'Bicycle in the bath',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('lagoon') },
  build(o, m) {
    m.solid(-1.0, 1.0, -0.45, 0.45, 0.8);
    const tub = (t: Tris, l: [number, number][], k = 1) => {
      const q: Tris = [];
      lathe(
        q,
        l.map(([r, y]) => p(r, y)),
        20,
      );
      for (let i = 0; i < q.length; i += 3) t.push(q[i]! * 2.15 * k, q[i + 1]!, q[i + 2]! * k);
    };
    m.part(
      'brass',
      (t) => {
        for (const x of [-0.66, 0.66]) for (const z of [-0.27, 0.27]) ball(t, x, 0.07, z, 0.075, 0.95, 8, 4);
      },
      shiny,
    );
    m.part(
      o.skin,
      (t) =>
        tub(t, [
          [0, 0.13],
          [0.28, 0.14],
          [0.38, 0.28],
          [0.43, 0.58],
        ]),
      shiny,
    );
    m.part(
      'snow',
      (t) =>
        tub(t, [
          [0.43, 0.57],
          [0.475, 0.62],
          [0.46, 0.66],
          [0.4, 0.63],
          [0.35, 0.34],
          [0, 0.28],
        ]),
      shiny,
    );
    m.part(
      'pool',
      (t) =>
        tub(t, [
          [0.4, 0.55],
          [0, 0.556],
        ]),
      { gloss: 1, crease: 0, casts: false },
    );
    m.toy(
      {
        name: 'bicycle in the bath',
        kind: 'once',
        secs: 3.4,
        sound: 'splash',
        says: [
          'Ting ting! “I’m in the BATH.”',
          'Behind the spokes, too.',
          'It goes round and it makes the bubbles by itself.',
          'It won’t come out. It’s gone all wrinkly.',
        ],
      },
      () => {
        const wheelAt = (x: number, y: number) =>
          m.move({ k: 'spin', axis: [0, 0, 1], at: [x, y, 0], rate: 0.7 }, () => {
            m.part(
              'rubber',
              (t) =>
                pipe(
                  t,
                  Array.from({ length: 19 }, (_, i) => {
                    const a = (i * TAU) / 18;
                    return v(x + cos(a) * 0.34, y + sin(a) * 0.34, 0);
                  }),
                  0.034,
                  6,
                ),
              satin,
            );
            m.part(
              'chrome',
              (t) => around(8, (_, c, s) => rod(t, v(x, y, 0), v(x + c * 0.33, y + s * 0.33, 0), 0.008, 3)),
              shiny,
            );
          });
        m.at({ at: [0, 0.24, 0], tip: 5 }, () => {
          wheelAt(-0.52, 0.42);
          wheelAt(0.52, 0.42);
          m.part(
            'tomato',
            (t) => {
              const go = (a: P2, b: P2, r = 0.026) => rod(t, v(a[0], a[1], 0), v(b[0], b[1], 0), r, 6);
              go(p(-0.36, 1.0), p(0.14, 0.96));
              go(p(-0.38, 0.88), p(0.04, 0.4));
              go(p(0.14, 0.96), p(0.02, 0.4));
              go(p(0.52, 0.42), p(0.12, 0.88), 0.018);
              go(p(-0.52, 0.42), p(-0.34, 1.08), 0.022);
            },
            shiny,
          );
          m.part(
            'oak',
            (t) => {
              soft(t, 0.02, 0.3, 1.02, 1.09, -0.09, 0.09, 0.03);
              rod(t, v(0.14, 0.94, 0), v(0.16, 1.04, 0), 0.016, 5);
              pipe(
                t,
                [
                  v(-0.22, 1.14, -0.26),
                  v(-0.34, 1.13, -0.12),
                  v(-0.34, 1.1, 0),
                  v(-0.34, 1.13, 0.12),
                  v(-0.22, 1.14, 0.26),
                ],
                0.02,
                6,
              );
            },
            satin,
          );
          m.part('brass', (t) => ball(t, -0.32, 1.17, -0.12, 0.04, 0.8, 7, 4), shiny);
        });
        m.part(
          'butter',
          (t) => {
            drum(t, -0.35, -0.02, 1.34, 1.36, 0.02, 5);
          },
          matt,
        );
      },
    );
    m.part(
      'snow',
      (t) => {
        for (const [x, z, r] of [
          [-0.3, -0.2, 0.1],
          [-0.16, -0.26, 0.075],
          [0.3, -0.22, 0.11],
          [0.46, -0.12, 0.08],
          [0.1, 0.24, 0.1],
          [-0.62, 0.05, 0.09],
          [0.66, 0.1, 0.09],
          [-0.42, 0.18, 0.08],
        ] as const)
          ball(t, x, 0.58, z, r, 0.8, 8, 4);
      },
      { gloss: 0.6 },
    );
    m.part(
      'brass',
      (t) => {
        pipe(t, [v(0.98, 0.3, 0), v(0.98, 0.86, 0), v(0.92, 0.94, 0), v(0.82, 0.9, 0)], 0.034, 7);
        for (const s of [-1, 1]) ball(t, 0.98, 0.72, s * 0.11, 0.045, 0.8, 7, 4);
      },
      shiny,
    );
  },
});

/** A windmill to read by. It grinds a very small amount of flour. */
export const mill = piece({
  id: 'in_r113_4_mill',
  name: 'Windmill lamp',
  shelf: 'lights',
  zero: 'middle',
  solid: 'own',
  params: { h: size('Height', 1.4, 0.8, 2.4, 0.1), skin: skin('verdigris') },
  build(o, m) {
    const k = o.h / 1.4;
    m.solidRound(0, 0, 0.4 * k, o.h);
    m.at({ scale: k }, () => {
      m.part('brick', (t) => lathe(t, [p(0, 0), p(0.38, 0), p(0.33, 0.42), p(0, 0.42)], 8), {
        crease: 20,
        gloss: 0.1,
      });
      m.part(
        'cream2',
        (t) => {
          lathe(t, [p(0.33, 0.4), p(0.47, 0.42), p(0.47, 0.47), p(0.3, 0.47)], 8);
        },
        satin,
      );
      m.part(o.skin, (t) => lathe(t, [p(0.3, 0.46), p(0.2, 1.08), p(0, 1.08)], 8), {
        crease: 20,
        gloss: 0.2,
      });
      m.part(
        'larch',
        (t) => {
          lathe(t, [p(0.24, 1.06), p(0.22, 1.2), p(0.1, 1.36), p(0, 1.4)], 8);
        },
        { crease: 20, gloss: 0.3 },
      );
      lamp(
        m,
        {
          name: 'windmill',
          at: [0, 0.7, -0.75],
          c: 'flame',
          power: 1.5,
          reach: 5,
          says: [
            'Round it goes. Bread by April.',
            'It’s the draught from the cat flap.',
            'Somebody’s in. They’ve got a light on.',
          ],
        },
        () => {
          m.part(
            'butter',
            (t) => {
              for (const [x, y, z] of [
                [0, 0.62, -0.268],
                [0, 0.86, -0.232],
              ] as const) {
                board(
                  t,
                  [
                    p(x - 0.055, y - 0.075),
                    p(x + 0.055, y - 0.075),
                    p(x + 0.055, y + 0.075),
                    p(x - 0.055, y + 0.075),
                  ],
                  z - 0.012,
                  0.03,
                );
              }
              board(
                t,
                [p(-0.07, 0.04), p(0.07, 0.04), p(0.07, 0.24), p(0, 0.3), p(-0.07, 0.24)],
                -0.375,
                0.03,
              );
              for (const s of [-1, 1]) box(t, s * 0.25 - 0.02, s * 0.25 + 0.02, 0.58, 0.72, -0.05, 0.05);
            },
            { glow: 0.95, casts: false },
          );
        },
      );
      m.move(
        { k: 'spin', axis: [0, 0, 1], at: [0, 1.16, -0.3], rate: 0.09 },
        () => {
          m.part(
            'oak',
            (t) => {
              for (let i = 0; i < 4; i++) {
                const a = i * 1.5708 + 0.4;
                rod(t, v(0, 1.16, -0.31), v(cos(a) * 0.66, 1.16 + sin(a) * 0.66, -0.31), 0.016, 4);
              }
              ball(t, 0, 1.16, -0.32, 0.05, 1, 8, 4);
            },
            satin,
          );
          m.part(
            'snow',
            (t) => {
              for (let i = 0; i < 4; i++) {
                const a = i * 1.5708 + 0.4;
                const [c, s] = [cos(a), sin(a)];
                const at = (r: number, q: number) => p(c * r - s * q, 1.16 + s * r + c * q);
                board(t, [at(0.16, 0.015), at(0.64, 0.015), at(0.64, 0.16), at(0.16, 0.16)], -0.318, 0.012);
              }
            },
            { gloss: 0.1 },
          );
        },
        false,
      );
      m.part('oak', (t) => rod(t, v(0, 1.16, -0.1), v(0, 1.16, -0.3), 0.03, 6), satin);
    });
  },
});

/** Every pair in the family, by the door, and one that grew. */
export const clogs = piece({
  id: 'in_r113_4_clogs',
  name: 'Row of clogs',
  shelf: 'storage',
  zero: 'middle',
  solid: 'none',
  params: {},
  build(_o, m) {
    (
      [
        ['sunflower', 1.25],
        ['tomato', 1.05],
        ['lagoon', 0.85],
        ['leaf', 0.62],
        ['coral', 0.42],
      ] as const
    ).forEach(([c, s], i) => {
      for (const q of [-1, 1])
        m.at({ at: [0.72 - i * 0.36 + q * 0.085 * s, 0, 0], deg: q * 4, scale: s }, () => clog(m, c));
    });
    m.at({ at: [-1.02, 0, 0], deg: -20, scale: 1.4 }, () => {
      clog(m, 'sunflower');
      m.part(
        'leaf',
        (t) => {
          for (const s of [-1, 1])
            pipe(
              t,
              [v(s * 0.02, 0.14, 0.07), v(s * 0.06, 0.28, 0.05), v(s * 0.1, 0.34, 0.03)],
              [0.01, 0.026, 0.004],
              4,
            );
          rod(t, v(0, 0.14, 0.07), v(0, 0.36, 0.07), 0.01, 4);
        },
        matt,
      );
      m.part('flamingo', (t) => ball(t, 0, 0.4, 0.07, 0.055, 1.25, 8, 5), satin);
    });
  },
});

/** A whole cheese, for a table. It's getting shorter. */
export const cheeseTable = piece({
  id: 'in_r113_4_cheese',
  name: 'Cheese for a table',
  shelf: 'tables',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How big', 0.55, 0.3, 1, 0.05) },
  build(o, m) {
    const r = o.r;
    m.solidRound(0, 0, r, 0.45);
    m.part(
      'tomato',
      (t) => lathe(t, [p(0, 0), p(r * 0.92, 0), p(r, 0.08), p(r, 0.32), p(r * 0.92, 0.4), p(0, 0.4)], 22),
      { gloss: 0.7 },
    );
    m.part(
      'cheese',
      (t) => {
        const q: V3[] = [v(0, 0.405, 0), v(-r * 0.12, 0.405, -r * 0.93), v(r * 0.24, 0.405, -r * 0.9)];
        facing(t, q, [0, 1, 0]);
        facing(
          t,
          [
            v(-r * 0.12, 0.05, -r * 1.004),
            v(r * 0.26, 0.05, -r * 0.972),
            v(r * 0.26, 0.36, -r * 0.972),
            v(-r * 0.12, 0.36, -r * 1.004),
          ],
          [0, 0, -1],
        );
      },
      flat,
    );
    m.part(
      'snow',
      (t) => {
        drum(t, 0.18, 0.12, 0.4, 0.42, 0.13, 13, 0.004);
        drum(t, 0.18, 0.12, 0.42, 0.52, 0.05, 9, 0.006);
      },
      shiny,
    );
    m.part('chrome', (t) => rod(t, v(-0.3, 0.415, 0.2), v(-0.06, 0.415, 0.02), 0.012, 4), shiny);
  },
});

/** The stair-gable flats: tulip, clog, cheese, tulip, cat, tulip, cat. */
const room: RoomRecipe = {
  v: 1,
  id: 'R113-4',
  name: 'Stair-gable flats',
  w: 8.8,
  d: 5.8,
  h: 3.8,
  floor: 'check',
  dim: 0.42,
  paint: { floor: 'snow', floor2: 'ink', wood: 'oak', trim: 'snow', wall: 'lagoon' },
  openings: [
    { kind: 'door', wall: 'front', along: 0.4, w: 1.25, h: 2.3, c: 'teal' },
    { kind: 'window', wall: 'front', along: -1.8, w: 1.5, h: 1.5, up: 0.85, bars: 'grid' },
    { kind: 'window', wall: 'left', along: 0.75, w: 1.4, h: 1.9, up: 0.95, bars: 'grid' },
  ],
  pieces: [
    { p: 'in_r113_4_gable', wall: ['back', -0.35], o: { w: 1.05 } },
    { p: 'in_r113_4_bath', at: [-0.95, 0, 1.2], deg: -6 },
    { p: 'in_r113_4_mill', at: [3.75, 0, 2.1], deg: 18, o: { h: 1.6 } },
    { p: 'in_r113_4_cheese', at: [2.15, 0, 1.0], deg: 10, o: { r: 0.45 } },
    { p: 'in_armchair', at: [2.55, 0, 1.95], deg: 8, o: { skin: 'tomato', pillow: 'cream2' } },
    { p: 'in_r113_4_mill', at: [-3.85, 0, 2.25], deg: -20, o: { h: 1.1, skin: 'sunflower' } },
    { p: 'in_r113_4_clogs', at: [-1.35, 0, -2.45], deg: 180 },
    { p: 'in_counter', wall: ['left', -1.15], o: { w: 1.9, skin: 'tomato', has: 'both' } },
    { p: 'in_terrace_sconce', wall: ['left', -2.35, 1.8], o: { kind: 'candles' } },
    { nook: 'table', at: [2.0, 0, -1.2] },
    {
      p: 'in_bed',
      wall: ['right', -1.1],
      o: { w: 1.5, l: 1.9, quilt: 'lagoon', pattern: 'patch', head: 'round', skin: 'oak' },
    },
    { nook: 'bed', wall: ['right', 0.75] },
    { nook: 'fond', at: [-2.75, 0, -1.6], deg: -80 },
    { p: 'in_doormat', at: [0.4, 0, -2.5], o: { skin: 'tomato' } },
    { nook: 'two', at: [-1.2, 0, -0.35] },
  ],
};
export default room;
