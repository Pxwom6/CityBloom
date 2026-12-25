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
  hoop,
  lathe,
  p,
  pipe,
  round,
  sin,
  soft,
  star,
  v,
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import { during, eyes, flat, lit, matt, mouse, offside, satin, shiny, smile, strip, TAU } from './_towers';

/** Inside the wireless: warm glass towers, a loudspeaker as big as a door, and whoever is on, coming out of it. */

// ---- what is on. Each is made round the middle of the loudspeaker, 0.3 to 1 m out of it.

function sea(m: RoomMaker): void {
  for (const [c, y, z, ph] of [
    ['lagoon', -0.2, -0.28, 0],
    ['pool', -0.42, -0.42, 0.4],
    ['blue', -0.66, -0.56, 0.8],
  ] as const)
    m.move({ k: 'bob', way: [0.24, 0.05, 0], every: 1.5, phase: ph }, () =>
      m.part(
        c,
        (t) => {
          const q = Array.from({ length: 25 }, (_, i) =>
            p(-1.05 + i * 0.0875, y + sin(i * 1.05 + ph * 6) * 0.1),
          );
          for (let i = 0; i < 24; i++)
            board(t, [q[i]!, q[i + 1]!, p(q[i + 1]![0], y - 0.36), p(q[i]![0], y - 0.36)], z, 0.09);
        },
        { gloss: 1, crease: 40 },
      ),
    );
  m.move({ k: 'swing', axis: [0, 0, 1], at: [0.1, -0.2, 0], by: 0.16, every: 1.5 }, () => {
    m.part(
      'tomato',
      (t) => board(t, [p(-0.24, 0.12), p(0.42, 0.12), p(0.32, -0.12), p(-0.14, -0.12)], -0.42, 0.18, 0.02),
      shiny,
    );
    m.part('oak', (t) => pipe(t, [v(0.08, 0.1, -0.33), v(0.08, 0.84, -0.33)], 0.02, 5));
    m.part(
      'snow',
      (t) => {
        board(t, [p(0.12, 0.8), p(0.12, 0.2), p(0.5, 0.2)], -0.34, 0.02);
        board(t, [p(0.04, 0.7), p(0.04, 0.2), p(-0.24, 0.2)], -0.34, 0.02);
      },
      matt,
    );
  });
  for (const [x, y, ph] of [
    [-0.62, 0.62, 0],
    [-0.32, 0.82, 0.5],
  ] as const)
    m.move({ k: 'bob', way: [0.12, 0.1, 0], every: 0.8, phase: ph }, () =>
      m.part('snow', (t) =>
        pipe(
          t,
          bend([x - 0.2, y + 0.06, -0.5], [x, y - 0.06, -0.5], [x, y, -0.5], 3).concat(
            bend([x, y, -0.5], [x, y - 0.0, -0.5], [x + 0.2, y + 0.08, -0.5], 3),
          ),
          [0.006, 0.03, 0.03, 0.035, 0.035, 0.03, 0.02, 0.006],
          5,
        ),
      ),
    );
}
const note = (m: RoomMaker, c: string, x: number, y: number, z: number, s: number): void =>
  m.part(
    c,
    (t) => {
      ball(t, x, y, z, 0.1 * s, 0.8, 9, 5);
      pipe(
        t,
        [v(x - 0.085 * s, y, z), v(x - 0.085 * s, y + 0.5 * s, z), v(x - 0.28 * s, y + 0.4 * s, z)],
        0.026 * s,
        5,
      );
    },
    lit,
  );
function band(m: RoomMaker): void {
  // Three horns out of the one speaker, up and down in turn.
  for (const [i, x] of [-0.56, 0.02, 0.6].entries())
    m.move({ k: 'swing', axis: [1, 0, 0], at: [x, -0.2, -0.05], by: 0.24, every: 0.7, phase: i / 3 }, () => {
      m.part(
        'gold',
        (t) => {
          pipe(
            t,
            [v(x, -0.15, -0.05), v(x, 0.0, -0.4), v(x, 0.1, -0.62), v(x, 0.17, -0.8), v(x, 0.2, -0.86)],
            [0.04, 0.045, 0.065, 0.13, 0.27],
            13,
          );
          pipe(t, [v(x + 0.05, 0.0, -0.3), v(x + 0.16, -0.12, -0.32), v(x + 0.12, -0.2, -0.1)], 0.026, 6);
        },
        shiny,
      );
      m.part('ink', (t) => pipe(t, [v(x, 0.2, -0.866), v(x, 0.2, -0.862)], 0.2, 12), matt);
    });
  for (let i = 0; i < 4; i++)
    m.move({ k: 'ride', way: [i % 2 ? -0.5 : 0.5, 0.9, -0.3], every: 1.3, phase: i / 4 }, () =>
      note(m, ['neonyellow', 'neonpink', 'neongreen', 'neonblue'][i]!, -0.5 + i * 0.36, 0.15, -0.9, 0.7),
    );
}
function cricket(m: RoomMaker): void {
  // The cricket is a cricket.
  m.at({ at: [0.1, -0.78, -0.45], deg: 24, scale: 1.15 }, () => {
    m.part(
      'slime',
      (t) => {
        pipe(
          t,
          [v(0, 0.42, 0.3), v(0, 0.52, 0.1), v(0, 0.72, -0.02), v(0, 0.88, -0.06)],
          [0.06, 0.15, 0.17, 0.12],
          10,
        );
        ball(t, 0, 1.06, -0.1, 0.19, 0.95, 13, 8);
        for (const s of [-1, 1]) {
          pipe(
            t,
            [v(s * 0.13, 0.55, 0.08), v(s * 0.34, 0.86, 0.22), v(s * 0.26, 0.06, 0.1)],
            [0.05, 0.045, 0.03],
            6,
          );
          pipe(
            t,
            bend([s * 0.07, 1.2, -0.1], [s * 0.16, 1.5, -0.1], [s * 0.36, 1.46, -0.22], 5),
            [0.016, 0.014, 0.008],
            4,
          );
        }
      },
      { gloss: 0.7 },
    );
    m.part(
      'snow',
      (t) => {
        for (const s of [-1, 1]) soft(t, s * 0.27 - 0.07, s * 0.27 + 0.07, 0.03, 0.46, -0.06, 0.06, 0.03);
      },
      satin,
    );
    eyes(m, 0, 1.1, -0.24, 0.08, 0.062);
    m.part(
      'navy',
      (t) => {
        drum(t, 0, -0.1, 1.17, 1.25, 0.17, 13, 0.03);
        soft(t, -0.13, 0.13, 1.16, 1.19, -0.36, -0.14, 0.012);
      },
      satin,
    );
    m.part('ink', (t) => smile(t, 0, 0.99, -0.275, 0.12, 0.01), shiny);
    m.move({ k: 'swing', axis: [0, 0, 1], at: [-0.1, 0.8, 0], by: 0.75, every: 0.9 }, () => {
      m.part('slime', (t) => pipe(t, [v(-0.12, 0.8, -0.04), v(-0.36, 0.72, -0.2)], 0.035, 6), { gloss: 0.7 });
      m.part(
        'birch',
        (t) => {
          soft(t, -0.47, -0.29, 0.02, 0.6, -0.26, -0.19, 0.03);
          pipe(t, [v(-0.38, 0.58, -0.22), v(-0.37, 0.84, -0.22)], 0.028, 6);
        },
        { gloss: 0.5 },
      );
    });
  });
  m.move({ k: 'ride', way: [0.9, 1.0, -0.6], every: 0.9, phase: 0.75 }, () =>
    m.part('red', (t) => ball(t, -0.5, -0.3, -0.75, 0.075, 1, 9, 5), shiny),
  );
}
function whale(m: RoomMaker): void {
  m.move({ k: 'bob', way: [0, 0.1, -0.22], every: 2 }, () => {
    m.part(
      'navy',
      (t) => {
        pipe(
          t,
          [v(0, -0.1, -0.05), v(0, -0.04, -0.4), v(0, 0, -0.75), v(0, -0.02, -0.98), v(0, -0.04, -1.08)],
          [0.86, 0.84, 0.7, 0.45, 0.12],
          20,
        );
      },
      { gloss: 0.8 },
    );
    m.part(
      'powder',
      (t) => {
        pipe(
          t,
          [v(0, -0.42, -0.1), v(0, -0.42, -0.5), v(0, -0.36, -0.86), v(0, -0.28, -1.0)],
          [0.62, 0.6, 0.4, 0.1],
          16,
        );
      },
      { gloss: 0.6 },
    );
    m.part(
      'dusk',
      (t) => {
        for (const x of [-0.34, -0.17, 0, 0.17, 0.34])
          pipe(
            t,
            [
              v(x, -1.0 + Math.abs(x) * 0.18, -0.3),
              v(x * 0.9, -0.94 + Math.abs(x) * 0.3, -0.6),
              v(x * 0.6, -0.68 + Math.abs(x) * 0.2, -0.9),
            ],
            0.018,
            4,
          );
      },
      flat,
    );
    eyes(m, 0, 0.3, -0.76, 0.42, 0.13);
    m.part('ink', (t) => smile(t, 0, -0.1, -1.05, 0.6, 0.024, 0.14), shiny);
    m.part('coral', (t) => {
      for (const s of [-1, 1]) ball(t, s * 0.4, -0.16, -0.92, 0.07, 0.6, 7, 4);
    });
  });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    m.move(
      { k: 'ride', way: [cos(a) * 0.5, i % 2 ? 0.75 : 0.95, sin(a) * 0.3], every: 0.8, phase: i / 8 },
      () => m.part('pool', (t) => ball(t, 0, 0.78, -0.55, 0.075, 1.3, 7, 4), { gloss: 1, casts: false }),
    );
  }
}
const ON: readonly (readonly [
  string,
  (m: RoomMaker) => void,
  'splash' | 'brass' | 'tweet' | 'honk',
  readonly string[],
  string,
])[] = [
  [
    'the sea',
    sea,
    'splash',
    ['And now, the sea. Live.', 'It’s been on all day. Same as yesterday.', 'Mind the carpet.'],
    'pool',
  ],
  [
    'the dance band',
    band,
    'brass',
    [
      'Take your partners! Take somebody’s partner!',
      'That’s all one man. He runs.',
      'This one’s called “Mind the Trombone”.',
    ],
    'sunflower',
  ],
  [
    'the cricket',
    cricket,
    'tweet',
    [
      'It’s the cricket. He’s very good.',
      'Howzat? No, really, how is that?',
      'Rain stopped play. Then a bird stopped play.',
    ],
    'meadow',
  ],
  [
    'the whale',
    whale,
    'honk',
    [
      'He’s got a lovely voice, but he will lean in.',
      'MWOOOOOOOOOP.',
      'He’s asked for a request. We think. It was very long.',
    ],
    'periwinkle',
  ],
];

/** The set: loudspeaker, dial, four keys, and the great knob, which goes through all of them. */
export const wireless = piece({
  id: 'in_c211_2_set',
  name: 'The wireless',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { w: size('Width', 6.4, 5, 8, 0.1), h: size('Height', 3.3, 2.8, 4, 0.05), skin: skin('chestnut') },
  build(o, m) {
    const [x, h] = [o.w / 2, o.h];
    const [sx, sy] = [x - 1.75, 1.95];
    m.part(
      o.skin,
      (t) => {
        soft(t, -x, x, 0.22, h, -0.3, 0, 0.16);
      },
      { gloss: 0.9 },
    );
    m.part(
      'gold',
      (t) => {
        soft(t, -x + 0.1, x - 0.1, 0, 0.24, -0.26, 0, 0.04);
        hoop3(t, sx, sy, -0.31, 1.3, 0.07, 34);
      },
      shiny,
    );
    m.part('crema', (t) => board(t, round(34, 1.28, sx, sy), -0.315, 0.02), matt);
    // The cloth, and the cone behind it, in and out.
    m.part(
      'toast',
      (t) => {
        for (let i = -6; i <= 6; i++) {
          const y = i * 0.19;
          const l = 1.26 * 1.26 - y * y;
          if (l > 0.02) {
            const e = Math.sqrt(l);
            box(t, sx - e, sx + e, sy + y - 0.018, sy + y + 0.018, -0.325, -0.31, ['z+']);
          }
        }
      },
      flat,
    );
    const speaker = (make: () => void) => m.at({ at: [sx, sy, -0.3] }, make);
    // The dial: lit from behind, with its needle.
    const [dx, dy, dw] = [-x + 1.72, 2.55, 2.5];
    m.part('butter', (t) => soft(t, dx - dw / 2, dx + dw / 2, dy - 0.3, dy + 0.3, -0.35, -0.28, 0.04), {
      glow: 0.85,
      casts: false,
    });
    m.part(
      'cocoa',
      (t) => {
        for (let i = 0; i <= 24; i++) {
          const a = dx + dw * 0.46 - (i / 24) * dw * 0.92;
          const l = i % 6 ? 0.07 : 0.16;
          box(t, a - 0.009, a + 0.009, dy - 0.24, dy - 0.24 + l, -0.356, -0.35, ['z+']);
        }
        for (const e of [-1, 1])
          box(
            t,
            dx - dw * 0.47,
            dx + dw * 0.47,
            dy + e * 0.27 - 0.006,
            dy + e * 0.27 + 0.006,
            -0.356,
            -0.35,
            ['z+'],
          );
      },
      flat,
    );
    // Pictures for those who can't read numbers: a wave, a note, a bat, a tail.
    const mark = (i: number) => dx + dw * (0.36 - i * 0.24);
    m.part(
      'blue',
      (t) =>
        pipe(
          t,
          Array.from({ length: 9 }, (_, i) =>
            v(mark(0) + 0.14 - i * 0.035, dy + 0.1 + sin(i * 1.57) * 0.04, -0.355),
          ),
          0.016,
          4,
        ),
      flat,
    );
    m.part(
      'tomato',
      (t) => {
        board(t, round(9, 0.045, mark(1) + 0.03, dy + 0.05), -0.36, 0.01);
        box(t, mark(1) - 0.02, mark(1) - 0.005, dy + 0.05, dy + 0.22, -0.36, -0.35, ['z+']);
      },
      flat,
    );
    m.part(
      'leaf',
      (t) => {
        board(
          t,
          [
            p(mark(2) - 0.03, dy + 0.0),
            p(mark(2) + 0.04, dy + 0.0),
            p(mark(2) + 0.03, dy + 0.13),
            p(mark(2) - 0.02, dy + 0.13),
          ],
          -0.36,
          0.01,
        );
        box(t, mark(2) - 0.004, mark(2) + 0.014, dy + 0.13, dy + 0.22, -0.36, -0.35, ['z+']);
      },
      flat,
    );
    m.part(
      'navy',
      (t) => {
        board(
          t,
          [
            p(mark(3) - 0.02, dy - 0.0),
            p(mark(3) + 0.02, dy),
            p(mark(3) + 0.12, dy + 0.2),
            p(mark(3) + 0.02, dy + 0.13),
            p(mark(3) - 0.02, dy + 0.13),
            p(mark(3) - 0.12, dy + 0.2),
          ],
          -0.36,
          0.01,
        );
      },
      flat,
    );
    // The great knob.
    const [kx, ky, kr] = [dx, 1.28, 0.72];
    m.toy(
      {
        name: 'the great knob',
        kind: 'once',
        secs: 13,
        sound: 'buzz',
        says: [
          'Sea. Dance band. Cricket. Whale. That’s all four.',
          'Slowly, slowly. You’ll tear the weather.',
          'Fzzzzt. Wheeeoo. Fzzzt. Ah.',
          'It’s a bit whaly up that end.',
        ],
      },
      () => {
        m.part('ink', (t) => pipe(t, [v(kx, ky, -0.28), v(kx, ky, -0.34)], kr * 1.12, 28), satin);
        m.move({ k: 'spin', axis: [0, 0, 1], at: [kx, ky, 0], rate: -0.077 }, () => {
          m.part(
            'cream2',
            (t) => {
              pipe(t, [v(kx, ky, -0.33), v(kx, ky, -0.56), v(kx, ky, -0.62)], [kr, kr * 0.94, kr * 0.84], 24);
              for (let i = 0; i < 24; i++) {
                const a = (i / 24) * TAU;
                pipe(
                  t,
                  [
                    v(kx + cos(a) * kr * 0.98, ky + sin(a) * kr * 0.98, -0.36),
                    v(kx + cos(a) * kr * 0.92, ky + sin(a) * kr * 0.92, -0.56),
                  ],
                  0.045,
                  5,
                );
              }
            },
            shiny,
          );
          m.part(
            'gold',
            (t) => {
              pipe(t, [v(kx, ky, -0.61), v(kx, ky, -0.65)], kr * 0.42, 18);
            },
            shiny,
          );
          m.part(
            'tomato',
            (t) => soft(t, kx - 0.045, kx + 0.045, ky + kr * 0.46, ky + kr * 0.82, -0.66, -0.6, 0.02),
            shiny,
          );
        });
        offside(m, () => {
          m.move({ k: 'ride', way: [-dw * 0.88, 0, 0], every: 13, phase: 0 }, () =>
            m.part(
              'red',
              (t) =>
                soft(
                  t,
                  dx + dw * 0.44 - 0.022,
                  dx + dw * 0.44 + 0.022,
                  dy - 0.28,
                  dy + 0.28,
                  -0.39,
                  -0.35,
                  0.008,
                ),
              { glow: 0.5 },
            ),
          );
          ON.forEach(([, make], i) =>
            during(m, 0.35 + i * 3.15, 3.2 + i * 3.15, () => speaker(() => make(m))),
          );
          for (let i = 0; i < 3; i++)
            during(m, 3.2 + i * 3.15, 3.5 + i * 3.15, () =>
              speaker(() =>
                m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.6, every: 0.13 }, () =>
                  m.part(
                    'snow',
                    (t) => {
                      for (let k = 0; k < 9; k++)
                        board(
                          t,
                          star(
                            4,
                            0.12,
                            0.03,
                            cos(k * 2.4) * 0.2 * (1 + (k % 5)),
                            sin(k * 2.4) * 0.2 * (1 + (k % 5)),
                          ),
                          -0.06,
                          0.02,
                        );
                    },
                    lit,
                  ),
                ),
              ),
            );
        });
      },
    );
    m.lamp([dx, dy - 0.1, -0.9], 'amber', 1.2, 5);
    // And a key for each, for those in a hurry.
    ON.forEach(([name, make, sound, says, c], i) =>
      m.toy({ name, kind: 'once', secs: 4, sound, says: [...says] }, () => {
        const a = sx + 0.72 - i * 0.48;
        m.move({ k: 'open', way: [0, -0.02, 0.07] }, () =>
          m.part(c, (t) => soft(t, a - 0.2, a + 0.2, 0.32, 0.56, -0.44, -0.26, 0.04), shiny),
        );
        offside(m, () =>
          m.move({ k: 'flicker', at: [sx, sy, -0.4], by: 0, rate: 1 }, () => speaker(() => make(m))),
        );
      }),
    );
    m.solid(-x, x, -0.36, 0, h);
    m.place([kx, 0, -1.25], 'work', 'work', 180);
  },
});
/** A ring standing up, facing −z. */
function hoop3(t: Tris, x: number, y: number, z: number, R: number, r: number, n: number): void {
  pipe(
    t,
    Array.from({ length: n + 1 }, (_, i) => v(x + cos((i / n) * TAU) * R, y + sin((i / n) * TAU) * R, z)),
    r,
    6,
  );
}

/** A valve: a glass tower with a fire in it, a small one. */
export const valve = piece({
  id: 'in_c211_2_valve',
  name: 'Valve',
  shelf: 'lights',
  zero: 'middle',
  solid: 'own',
  params: {
    h: size('Height', 2.2, 1, 3.2, 0.05),
    r: size('How big', 0.42, 0.25, 0.7, 0.02),
    light: skin('flame', 'Its light'),
    look: count('Look', 0, 0, 1),
  },
  build(o, m) {
    const { h, r } = o;
    const y = h * 0.2;
    m.part(
      'ink',
      (t) => {
        drum(t, 0, 0, 0.06, y, r * 0.92, 20, 0.04);
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * TAU;
          pipe(
            t,
            [v(cos(a) * r * 0.62, 0.08, sin(a) * r * 0.62), v(cos(a) * r * 0.62, 0, sin(a) * r * 0.62)],
            0.045,
            6,
          );
        }
      },
      shiny,
    );
    m.part('gold', (t) => hoop(t, 0, y, 0, r * 0.93, 0.035, 22, 5), shiny);
    m.toy(
      {
        name: 'a valve',
        dusk: true,
        sound: 'hum',
        says: [
          'Warm, isn’t it? We make the toast on that one.',
          'Don’t blow on it. It isn’t a candle.',
          'It’s been warming up since 1936.',
          'Hmmmmmm. It’s thinking.',
        ],
      },
      () => {
        m.part(
          'steel',
          (t) => {
            for (const s of [-1, 1]) {
              pipe(t, [v(s * r * 0.5, y, 0), v(s * r * 0.5, h * 0.74, 0)], 0.018, 5);
            }
            for (const k of [0.34, 0.72]) drum(t, 0, 0, h * k, h * k + 0.03, r * 0.62, 16, 0.006);
          },
          shiny,
        );
        m.part(
          'gunmetal',
          (t) => {
            for (let i = 0; i < 9; i++) {
              const a = (i / 9) * TAU;
              pipe(
                t,
                [
                  v(cos(a) * r * 0.55, h * 0.36, sin(a) * r * 0.55),
                  v(cos(a) * r * 0.55, h * 0.72, sin(a) * r * 0.55),
                ],
                0.012,
                4,
              );
            }
          },
          satin,
        );
        m.part(
          o.light,
          (t) => {
            if (o.look)
              for (const s of [-1, 1])
                pipe(t, [v(s * r * 0.2, h * 0.38, 0), v(s * r * 0.2, h * 0.7, 0)], 0.055, 7);
            else
              pipe(
                t,
                Array.from({ length: 26 }, (_, i) =>
                  v(cos(i * 1.05) * r * 0.24, h * 0.37 + (i / 25) * h * 0.34, sin(i * 1.05) * r * 0.24),
                ),
                0.032,
                5,
              );
          },
          { glow: 1, casts: false },
        );
        m.lamp([0, h * 0.5, -r - 0.15], 'amber', 1.25, 4.4);
      },
    );
    m.part(
      'ice',
      (t) =>
        lathe(
          t,
          [
            p(r * 0.86, y),
            p(r, y + h * 0.1),
            p(r, h * 0.76),
            p(r * 0.8, h * 0.88),
            p(r * 0.3, h * 0.95),
            p(r * 0.14, h),
            p(0, h + 0.03),
          ],
          22,
        ),
      { clear: true, gloss: 1 },
    );
    m.part(
      'chrome',
      (t) =>
        lathe(
          t,
          [p(r * 0.82, h * 0.875), p(r * 0.31, h * 0.952), p(r * 0.15, h + 0.002), p(0, h + 0.035)],
          16,
        ),
      shiny,
    );
    m.solidRound(0, 0, r, h);
  },
});

/** A family of mice round a set of their own, in the dark, enjoying it. */
export const family = piece({
  id: 'in_c211_2_mice',
  name: 'Mice, listening',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('tomato') },
  build(o, m) {
    m.part('wine', (t) => drum(t, 0, 0, 0, 0.05, 0.98, 30, 0.012), matt);
    m.part('sunflower', (t) => hoop(t, 0, 0.045, 0, 0.93, 0.02, 30, 4), matt);
    m.toy(
      {
        name: 'the family',
        kind: 'once',
        secs: 4,
        sound: 'musicbox',
        says: [
          'Shh. It’s the good bit.',
          'It’s the one about the cheese. He finds it in the end.',
          'Move your ears, dear, I can’t hear.',
          'We only listen to small shows.',
        ],
      },
      () => {
        m.at({ at: [0.42, 0.05, 0.22], deg: -52 }, () => {
          m.part(
            'walnut',
            (t) => {
              board(
                t,
                [p(-0.19, 0), p(0.19, 0), p(0.19, 0.22), p(0.1, 0.35), p(-0.1, 0.35), p(-0.19, 0.22)],
                -0.09,
                0.18,
                0.025,
              );
            },
            shiny,
          );
          m.part('butter', (t) => board(t, round(12, 0.095, 0, 0.2), -0.1, 0.02), { glow: 1, casts: false });
          m.part(
            'gold',
            (t) => {
              for (const s of [-1, 1]) board(t, round(8, 0.028, s * 0.09, 0.06), -0.115, 0.03);
            },
            shiny,
          );
        });
        const who: [number, number, number, number, string, string][] = [
          [-0.52, 0.36, -118, 2.1, 'mist', 'navy'],
          [-0.02, 0.56, -160, 2.0, 'biscuit', 'coral'],
          [-0.42, -0.24, -78, 1.35, 'biscuit', ''],
          [-0.06, -0.44, -42, 1.1, 'mist', ''],
        ];
        who.forEach(([a, b, deg, s, c, coat], i) =>
          m.at({ at: [a, 0.05, b], deg: deg + 180 }, () =>
            m.move(
              { k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.16, every: 0.8, phase: i * 0.25 },
              () => {
                m.at({ at: [0, s > 1.5 ? 0.09 : 0.0, 0], scale: s }, () => {
                  mouse(m, c);
                  if (coat)
                    m.part(
                      coat,
                      (t) =>
                        lathe(t, [p(0.096, 0.02), p(0.096, 0.08), p(0.07, 0.15), p(0.05, 0.16)], 11, 0, 0.01),
                      matt,
                    );
                  if (i === 0)
                    m.part(
                      'cocoa',
                      (t) => {
                        pipe(t, [v(-0.03, 0.175, -0.09), v(-0.05, 0.165, -0.15)], 0.007, 4);
                        drum(t, -0.05, -0.155, 0.16, 0.185, 0.014, 7, 0);
                      },
                      satin,
                    );
                  if (i === 1)
                    m.part(
                      'snow',
                      (t) => {
                        ball(t, 0, 0.275, 0.0, 0.05, 0.7, 8, 4);
                      },
                      matt,
                    );
                });
                // Cotton reels to sit on, for those whose backs aren't what they were.
                if (s > 1.5)
                  m.part(
                    o.skin,
                    (t) => {
                      drum(t, 0, 0.02, 0, 0.025, 0.15, 12, 0.006);
                      drum(t, 0, 0.02, 0.02, 0.08, 0.1, 12, 0);
                      drum(t, 0, 0.02, 0.075, 0.1, 0.15, 12, 0.006);
                    },
                    satin,
                  );
              },
            ),
          ),
        );
      },
    );
    m.lamp([0.2, 0.5, 0], 'amber', 0.7, 2.6);
    m.solidRound(-0.1, 0.1, 0.72, 0.6);
  },
});

/** The flex, brown and yellow, going where it likes. */
export const flex = piece({
  id: 'in_c211_2_flex',
  name: 'Flex and plug',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { l: size('Length', 6, 2, 12, 0.5) },
  build(o, m) {
    const n = Math.round(o.l * 5);
    const at = (i: number): V3 =>
      v(o.l / 2 - (o.l * i) / n, 0.012, sin((i / n) * 9) * 0.42 * (1 - (i / n) * 0.4));
    for (const k of [0, 1])
      m.part(
        k ? 'sunflower' : 'cocoa',
        (t) => {
          for (let i = k; i < n; i += 2) strip(t, [at(i), at(i + 1)], 0.09);
        },
        matt,
      );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C211-2',
  name: 'Wireless-set office',
  w: 10.8,
  d: 8,
  h: 3.7,
  dim: 0.75,
  floor: 'carpet',
  paper: 'planks',
  paint: {
    wall: 'chestnut',
    wall2: 'walnut',
    floor: 'wine',
    floor2: 'wine',
    trim: 'walnut',
    wood: 'chestnut',
    metal: 'gold',
    one: 'tomato',
    two: 'teal',
    three: 'sunflower',
  },
  says: [
    'Shh.',
    'Turn it up. The whale’s coming on.',
    'Is that rain, or is it the programme?',
    'Lovely and warm in here. It’s the valves.',
    'And that was the news. It was mostly the same.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.7, h: 2.5, glass: true, c: 'gold' },
    { kind: 'window', wall: 'front', along: 3, w: 2.2, h: 1.5, up: 0.9, bars: 'cross' },
    { kind: 'window', wall: 'front', along: -3, w: 2.2, h: 1.5, up: 0.9, bars: 'cross' },
  ],
  pieces: [
    { p: 'in_c211_2_set', wall: ['back', 0.55], o: { w: 6.6, h: 3.3, skin: 'chestnut' } },
    { p: 'in_c211_2_valve', at: [4.7, 0, 3.2], o: { h: 2.9, r: 0.5 } },
    { p: 'in_c211_2_valve', at: [3.55, 0, 3.3], o: { h: 1.9, r: 0.4, look: 1 } },
    { p: 'in_c211_2_valve', at: [4.75, 0, 1.85], o: { h: 1.6, r: 0.4, look: 1 } },
    { p: 'in_c211_2_valve', at: [-4.65, 0, 3.0], o: { h: 2.3, r: 0.48 } },
    { p: 'in_c211_2_valve', at: [4.7, 0, -1.7], o: { h: 1.3, r: 0.38 } },
    {
      p: 'in_rug',
      at: [0.5, 0, -0.1],
      o: { w: 5.2, d: 3.4, round: true, kind: 'rings', a: 'teal', b: 'crust' },
    },
    { p: 'in_sofa', at: [3.2, 0, -0.4], deg: 122, o: { w: 2.2, skin: 'tomato', pillow: 'sunflower' } },
    { p: 'in_armchair', at: [-2.9, 0, -0.1], deg: -118, o: { skin: 'teal', pillow: 'sunflower' } },
    { p: 'in_c211_2_mice', at: [0.4, 0, -1.0], deg: 0 },
    { p: 'in_c211_2_flex', at: [-3.4, 0, -2.3], deg: -30, o: { l: 3.5 } },
    { p: 'in_doormat', at: [0, 0, -3.6], o: { w: 1.4, skin: 'crust' } },
  ],
};
export default room;
