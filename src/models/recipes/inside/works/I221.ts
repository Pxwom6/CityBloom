import { piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  heart,
  hoop,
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
  shiny,
  satin,
  matt,
  flat,
  lit,
  TAU,
  SIDES,
  egg,
  rod,
  plate,
  mat,
  chip,
  appears,
  splat,
  eyes,
} from './_works-three';

/** The computer works: the floor is the keyboard, the wall is the screen, and the cat has sat on the fish. */

/** What the keys are for. There are no letters: nobody could agree on the order. */
type Sign = (t: Tris, s: number) => void;
const bits = (t: Tris, q: readonly P2[]): void => board(t, q, -0.012, 0.012);
const SIGNS: [string, string, Sign][] = [
  ['heart', 'neonpink', (t, s) => bits(t, heart(s, 0, 0))],
  ['star', 'neonyellow', (t, s) => bits(t, star(5, s * 0.54, s * 0.24))],
  [
    'fish',
    'neonblue',
    (t, s) => {
      bits(t, round(14, s * 0.4, s * 0.08, 0, 0.62));
      bits(t, [p(-s * 0.22, 0), p(-s * 0.52, s * 0.24), p(-s * 0.52, -s * 0.24)].reverse());
    },
  ],
  ['sun', 'neonyellow', (t, s) => bits(t, star(10, s * 0.54, s * 0.36))],
  [
    'house',
    'neongreen',
    (t, s) => {
      bits(t, [
        p(-s * 0.34, -s * 0.42),
        p(s * 0.34, -s * 0.42),
        p(s * 0.34, s * 0.06),
        p(-s * 0.34, s * 0.06),
      ]);
      bits(t, [p(-s * 0.5, s * 0.1), p(s * 0.5, s * 0.1), p(0, s * 0.54)]);
    },
  ],
  [
    'tree',
    'neongreen',
    (t, s) => {
      bits(t, round(12, s * 0.36, 0, s * 0.16));
      bits(t, [
        p(-s * 0.08, -s * 0.5),
        p(s * 0.08, -s * 0.5),
        p(s * 0.08, -s * 0.14),
        p(-s * 0.08, -s * 0.14),
      ]);
    },
  ],
  [
    'note',
    'neonpink',
    (t, s) => {
      bits(t, round(10, s * 0.19, -s * 0.16, -s * 0.3, 0.8));
      bits(t, [p(-s * 0.04, -s * 0.3), p(s * 0.05, -s * 0.3), p(s * 0.05, s * 0.5), p(-s * 0.04, s * 0.5)]);
      bits(t, [p(s * 0.05, s * 0.5), p(s * 0.05, s * 0.26), p(s * 0.38, s * 0.06), p(s * 0.36, s * 0.26)]);
    },
  ],
  [
    'boat',
    'neonblue',
    (t, s) => {
      bits(t, [
        p(-s * 0.32, -s * 0.42),
        p(s * 0.32, -s * 0.42),
        p(s * 0.5, -s * 0.12),
        p(-s * 0.5, -s * 0.12),
      ]);
      bits(t, [p(-s * 0.02, -s * 0.06), p(s * 0.38, -s * 0.06), p(-s * 0.02, s * 0.5)]);
    },
  ],
  [
    'smile',
    'neonyellow',
    (t, s) => {
      ring2(t, s * 0.4, s * 0.52);
      for (const k of SIDES) bits(t, round(8, s * 0.07, k * s * 0.17, s * 0.14));
      for (let i = 0; i < 5; i++) {
        const [a, b] = [3.6 + i * 0.42, 3.6 + (i + 1) * 0.42];
        bits(t, [
          p(cos(a) * s * 0.3, sin(a) * s * 0.3),
          p(cos(b) * s * 0.3, sin(b) * s * 0.3),
          p(cos(b) * s * 0.22, sin(b) * s * 0.22),
          p(cos(a) * s * 0.22, sin(a) * s * 0.22),
        ]);
      }
    },
  ],
];
function ring2(t: Tris, r0: number, r1: number): void {
  for (let i = 0; i < 16; i++) {
    const [a, b] = [(i / 16) * TAU, ((i + 1) / 16) * TAU];
    bits(t, [
      p(cos(a) * r0, sin(a) * r0),
      p(cos(a) * r1, sin(a) * r1),
      p(cos(b) * r1, sin(b) * r1),
      p(cos(b) * r0, sin(b) * r0),
    ]);
  }
}
/** The same sign lying on its back on the top of a key at `y`. */
const lying = (t: Tris, sign: Sign, s: number, x: number, y: number, z: number): void => {
  const q: Tris = [];
  sign(q, s);
  for (let i = 0; i < q.length; i += 3) t.push(x + q[i]!, y - q[i + 2]!, z + q[i + 1]!);
};

const COLS = 9;
const ROWS = 3;
/** What was on it when you came in: the sun, and under it a house, a tree and a boat. */
const STARTS = new Set([3, COLS, COLS + 1, COLS + 3, COLS + 5, 8]);

/** The keyboard and the screen: what you stand on lights up on the wall. */
export const keyboard = piece({
  id: 'in_i221_keyboard',
  name: 'The keyboard, and the screen',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    key: size('A key across', 1.04, 0.7, 1.3, 0.02),
    back: size('The screen is this far back', 3.4, 2, 6, 0.05),
    keys: skin('snow', 'The keys'),
  },
  build(o, m) {
    const K = o.key;
    const w = COLS * K;
    const d = ROWS * K;
    const h = 0.16;
    m.part(
      'gunmetal',
      (t) => soft(t, -w / 2 - 0.12, w / 2 + 0.12, 0, 0.05, -d / 2 - 0.12, d / 2 + 0.12, 0.02, true),
      satin,
    );
    m.step(-w / 2 - 0.1, w / 2 + 0.1, -d / 2 - 0.1, d / 2 + 0.1, h);
    // The screen: a wall of it, with somewhere for every key to go.
    const [sx, sy] = [w / 2 + 0.25, 0.75];
    const sh = 2.75;
    const z = o.back;
    m.part(
      'gunmetal',
      (t) => soft(t, -sx - 0.14, sx + 0.14, sy - 0.14, sy + sh + 0.14, z - 0.12, z, 0.05),
      satin,
    );
    m.part('navy', (t) => chip(t, 0, sy, z - 0.124, sx * 2, sh), { glow: 0.55, casts: false });
    m.lamp([w * 0.3, sy + 1.1, z - 1.0], 'screen', 1.3, 5);
    m.lamp([-w * 0.3, sy + 1.1, z - 1.0], 'screen', 1.3, 5);
    const cell = (c: number, r: number): V3 =>
      v((COLS / 2 - c - 0.5) * ((sx * 1.94) / COLS), sy + 0.98 + (ROWS - 1 - r) * 0.68, z - 0.13);
    for (let r = 0; r < ROWS; r++)
      for (let c = 0; c < COLS; c++) {
        // One is missing, and one has a cat on it.
        if (r === 2 && c === 6) continue;
        const [name, hue, sign] = SIGNS[(c + r * 4 + (r === 2 ? 1 : 0)) % SIGNS.length]!;
        const [x, zz] = [(COLS / 2 - c - 0.5) * K, d / 2 - (r + 0.5) * K];
        const half = K * 0.46;
        m.toy(
          {
            name: `${name} key`,
            on: STARTS.has(r * COLS + c),
            sound: 'type',
            note: (c + r * 3) % 13,
            tread: true,
            says: [
              'Clack.',
              'It’s on the wall now. Everybody can see it.',
              'Write something. Write a fish.',
              'Mind the gaps.',
            ],
          },
          () => {
            m.move({ k: 'open', way: [0, -0.07, 0] }, () => {
              m.part(
                r === 0 && (c === 0 || c === COLS - 1) ? 'tomato' : o.keys,
                (t) => {
                  const [a, b] = [half, half * 0.86];
                  soft(t, x - a, x + a, 0.04, h - 0.03, zz - a, zz + a, 0.03);
                  soft(t, x - b, x + b, h - 0.05, h, zz - b, zz + b, 0.02);
                },
                satin,
              );
              m.part('ink', (t) => lying(t, sign, K * 0.42, x, h + 0.003, zz), flat);
            });
            const at = cell(c, r);
            appears(m, at, () => m.at({ at }, () => m.part(hue, (t) => sign(t, 0.52), lit)));
          },
        );
      }
    // Under the missing one: what is under all of them.
    const [x, zz] = [(COLS / 2 - 6.5) * K, d / 2 - 2.5 * K];
    m.part(
      'chrome',
      (t) => {
        for (let i = 0; i < 3; i++) hoop(t, x, 0.08 + i * 0.05, zz, 0.12, 0.018, 12, 4);
      },
      shiny,
    );
    m.part(
      'sunflower',
      (t) => {
        for (const [a, b] of [
          [-0.3, 0.26],
          [-0.18, 0.3],
          [0.3, -0.24],
        ] as const)
          for (let i = 0; i < 3; i++)
            ball(t, x + a + cos(i * 2.1) * 0.05, 0.11, zz + b + sin(i * 2.1) * 0.05, 0.055, 0.8, 6, 4);
      },
      matt,
    );
    m.part(
      'tomato',
      (t) => pipe(t, [v(x - 0.32, 0.1, zz - 0.32), v(x + 0.1, 0.1, zz - 0.28)], 0.03, 6),
      shiny,
    );
    m.place([(COLS / 2 - 1.5) * K, h, d / 2 - 1.5 * K], 'play', 'dance', 20);
    m.place([(COLS / 2 - 7.5) * K, h, d / 2 - 1.5 * K], 'desk', 'stand', 160);
    m.place([(COLS / 2 - 2.5) * K, h, d / 2 - 2.5 * K], 'watch', 'stand', 180);
  },
});

/** The cat, on the warm part. She has written the same thing for an hour. */
export const cat = piece({
  id: 'in_i221_cat',
  name: 'Cat on the keyboard',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    s: size('How big', 1.5, 0.8, 2.2, 0.05),
    skin: skin('ginger'),
    back: size('The screen is this far back', 3.6, 2, 6, 0.05),
    up: size('What she writes is this high', 1.05, 0.5, 3, 0.05),
    left: size('And this far left', 0, -5, 5, 0.1),
  },
  build(o, m) {
    const c = o.skin;
    m.toy(
      {
        name: 'cat, typing',
        on: true,
        sound: 'meow',
        says: [
          'Fish fish fish fish fish fish fish.',
          'She’s sent it to everybody.',
          'Don’t move her. She’s on the warm bit.',
          'It’s her third novel. They’re all about fish.',
        ],
      },
      () => {
        m.move(
          { k: 'flicker', at: [0, 0, 0], by: 0.02, rate: 0.35 },
          () =>
            m.at({ scale: o.s }, () => {
              m.part(
                c,
                (t) => {
                  egg(t, 0, 0.19, 0.02, 0.46, 0.21, 0.25, 14, 8);
                  egg(t, 0.42, 0.29, -0.12, 0.17, 0.155, 0.15, 12, 8);
                  for (const s of SIDES) lathe(t, [p(0.055, 0.4), p(0, 0.53)], 5, 0.42 + s * 0.09, -0.1);
                  pipe(
                    t,
                    [v(-0.42, 0.14, 0.06), v(-0.6, 0.1, -0.1), v(-0.48, 0.09, -0.32), v(-0.22, 0.09, -0.36)],
                    [0.07, 0.06, 0.055, 0.045],
                    7,
                  );
                  for (const x of [0.18, 0.32]) egg(t, x, 0.06, -0.27, 0.06, 0.055, 0.12, 8, 4);
                },
                matt,
              );
              m.part(
                'cream2',
                (t) => {
                  egg(t, 0.44, 0.25, -0.225, 0.075, 0.055, 0.06, 9, 5);
                  ball(t, -0.2, 0.09, -0.365, 0.055, 0.9, 7, 4);
                },
                matt,
              );
              m.part(
                `${c}-`,
                (t) => {
                  for (const x of [-0.24, -0.08, 0.08])
                    pipe(t, bend([x, 0.2, -0.215], [x + 0.01, 0.52, 0.02], [x, 0.24, 0.24], 6), 0.028, 4);
                },
                flat,
              );
              m.part(
                'ink',
                (t) => {
                  for (const s of SIDES)
                    pipe(
                      t,
                      bend(
                        [0.42 + s * 0.095, 0.31, -0.25],
                        [0.42 + s * 0.065, 0.28, -0.275],
                        [0.42 + s * 0.035, 0.31, -0.262],
                        4,
                      ),
                      0.011,
                      4,
                    );
                  ball(t, 0.44, 0.275, -0.285, 0.018, 0.8, 6, 3);
                },
                flat,
              );
            }),
          false,
        );
        // What she has written.
        for (let i = 0; i < 9; i++)
          m.move({ k: 'ride', way: [-0.001, 0, 0], every: 9, phase: 0 }, () =>
            m.move(
              {
                k: 'flicker',
                at: [o.left + (4 - i) * 0.62, o.up, o.back],
                by: 0.08,
                rate: 0.5 + (i % 3) * 0.1,
              },
              () =>
                m.at({ at: [o.left + (4 - i) * 0.62, o.up, o.back] }, () =>
                  m.part('screen', (t) => SIGNS[2]![2](t, 0.3), lit),
                ),
            ),
          );
      },
    );
    m.solid(-0.5 * o.s, 0.5 * o.s, -0.3 * o.s, 0.3 * o.s, 0.9);
  },
});

/** The mouse. It is a mouse. Its lead goes to the wall and it is very proud of its mat. */
export const mouser = piece({
  id: 'in_i221_mouse',
  name: 'The mouse',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    s: size('How big', 1, 0.6, 1.6, 0.05),
    mat: skin('teal', 'Its mat'),
    lead: size('Lead', 3, 1, 6, 0.1),
  },
  build(o, m) {
    m.part(o.mat, (t) => soft(t, -0.95, 0.95, 0, 0.035, -0.75, 0.75, 0.015), matt);
    m.part(
      `${o.mat}+`,
      (t) => {
        for (const s of SIDES) mat(t, s * 0.86 - 0.03, s * 0.86 + 0.03, -0.66, 0.66, 0.04);
        for (const s of SIDES) mat(t, -0.86, 0.86, s * 0.66 - 0.03, s * 0.66 + 0.03, 0.04);
      },
      flat,
    );
    m.part(
      'flamingo',
      (t) =>
        pipe(
          t,
          [
            v(0, 0.12, 0.42),
            v(0.15, 0.05, 0.85),
            v(-0.15, 0.03, 1.3),
            v(0.05, 0.03, o.lead * 0.7),
            v(0, 0.03, o.lead),
          ],
          [0.055, 0.04, 0.035, 0.035, 0.04],
          6,
        ),
      satin,
    );
    m.toy(
      {
        name: 'mouse',
        kind: 'once',
        secs: 1.2,
        sound: 'squeak',
        says: [
          'Click.',
          'Click click. She’s opened something. Oh. It’s cheese.',
          'Left button. No, her other left.',
          'She doesn’t like the cat being on the same desk.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0.28, 0, -0.12], every: 1.2 }, () =>
          m.at({ scale: o.s, at: [0, 0.035, 0] }, () => {
            m.part(
              'snow',
              (t) => {
                egg(t, 0, 0.2, 0.05, 0.36, 0.27, 0.46, 15, 9);
                egg(t, 0, 0.17, -0.38, 0.2, 0.15, 0.2, 11, 7);
                for (const s of SIDES) egg(t, s * 0.27, 0.42, -0.14, 0.17, 0.17, 0.05, 12, 6);
              },
              { gloss: 0.5 },
            );
            m.part(
              'icing',
              (t) => {
                for (const s of SIDES) egg(t, s * 0.27, 0.42, -0.18, 0.11, 0.11, 0.03, 10, 5);
                ball(t, 0, 0.2, -0.58, 0.05, 0.9, 8, 5);
              },
              satin,
            );
            eyes(m, 0, 0.29, -0.47, 0.095, 0.055);
            // The buttons, and the wheel. She is used to it.
            m.part(
              'mist',
              (t) => {
                for (const s of SIDES) egg(t, s * 0.13, 0.41, -0.02, 0.1, 0.055, 0.19, 9, 4);
              },
              shiny,
            );
            m.part(
              'tomato',
              (t) => pipe(t, [v(-0.025, 0.47, -0.05), v(0.025, 0.47, -0.05)], 0.055, 10),
              shiny,
            );
          }),
        ),
    );
    m.solid(-0.4 * o.s, 0.4 * o.s, -0.5 * o.s, 0.5 * o.s, 0.6);
    m.place([1.05, 0, -0.55], 'watch', 'stand', 60);
  },
});

/** Somebody had a coffee by the keyboard. They always say they will be careful. */
export const spill = piece({
  id: 'in_i221_spill',
  name: 'Coffee, spilt',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { r: size('The mug', 0.42, 0.25, 0.7, 0.02), skin: skin('sunflower') },
  build(o, m) {
    const r = o.r;
    m.part(
      'coffee',
      (t) => {
        splat(t, 0.4, 0.014, -r * 2.2, r * 1.7, 4, 34);
        splat(t, -0.6, 0.02, -r * 2.9, r * 0.5, 2, 18);
      },
      { ...flat, gloss: 1 },
    );
    m.part('crema', (t) => splat(t, 0.45, 0.03, -r * 2.25, r * 0.7, 6, 22), { ...flat, gloss: 1 });
    m.toy(
      {
        name: 'spilt coffee',
        kind: 'once',
        secs: 1.6,
        sound: 'zap',
        says: [
          'Bzzt.',
          'It’s only on the one key. It’s the important one.',
          'Have you tried turning the mug off and on again?',
        ],
      },
      () => {
        m.at({ at: [0, r, 0], lean: 90, deg: 12 }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.12, every: 0.8 }, () => {
            m.part(
              o.skin,
              (t) => {
                lathe(
                  t,
                  [
                    p(0, -r * 1.1),
                    p(r * 0.92, -r * 1.1),
                    p(r, -r),
                    p(r, r * 1.2),
                    p(r * 0.88, r * 1.2),
                    p(r * 0.86, -r * 0.9),
                    p(0, -r * 0.9),
                  ],
                  20,
                );
                pipe(
                  t,
                  bend([r * 0.96, r * 0.7, 0], [r * 2.1, 0, 0], [r * 0.96, -r * 0.7, 0], 7),
                  r * 0.14,
                  7,
                );
              },
              shiny,
            );
            m.part(
              'paper',
              (t) => {
                const q: Tris = [];
                board(q, heart(r * 0.8, 0, 0), -r * 1.01, 0.02);
                for (let i = 0; i < q.length; i += 3) t.push(q[i]!, q[i + 1]!, q[i + 2]!);
              },
              flat,
            );
          }),
        );
        for (let i = 0; i < 4; i++)
          appears(m, [0.3 + i * 0.12, 0.2, -r * 2], () =>
            m.part(
              'neonyellow',
              (t) => board(t, star(4, 0.17, 0.04, (i - 1.5) * 0.36, 0.3 + (i % 2) * 0.25), -r * 2, 0.02),
              lit,
            ),
          );
      },
    );
    m.solidRound(0, 0, r * 1.1, r * 2);
  },
});

/** The bar on the screen that says how long. It is pulled by a snail. */
export const loading = piece({
  id: 'in_i221_loading',
  name: 'Nearly there',
  shelf: 'walls',
  zero: 'wall',
  params: { w: size('Length', 3.6, 1.5, 6, 0.1), skin: skin('neongreen') },
  build(o, m) {
    const w = o.w;
    m.part('ink', (t) => soft(t, -w / 2, w / 2, 0, 0.26, -0.03, 0, 0.012), { gloss: 0.4 });
    m.toy(
      {
        name: 'loading',
        sound: 'beep',
        says: [
          'Nearly there.',
          'It said two minutes. That was on Tuesday.',
          'Ninety-nine. Ninety-nine. Ninety-nine. Four.',
          'Don’t shout at him. He’s carrying the internet.',
        ],
      },
      () => {
        m.part(o.skin, (t) => chip(t, w * 0.2, 0.05, -0.034, w * 0.54, 0.16), lit);
        for (let i = 0; i < 6; i++)
          m.move({ k: 'open', way: [-i * w * 0.045, 0, 0] }, () =>
            m.part(o.skin, (t) => chip(t, w * -0.08 + 0.05, 0.05, -0.036, w * 0.07, 0.16), lit),
          );
        m.move({ k: 'open', way: [-w * 0.25, 0, 0] }, () =>
          m.move({ k: 'bob', way: [-0.07, 0, 0], every: 2.2 }, () => {
            const x = -w * 0.1;
            m.part(
              'neonpink',
              (t) => {
                board(t, round(16, 0.24, x - 0.12, 0.3), -0.05, 0.02);
              },
              lit,
            );
            m.part(
              'neonyellow',
              (t) => {
                soft(t, x - 0.62, x + 0.1, 0.04, 0.15, -0.055, -0.035, 0.008);
                board(t, round(10, 0.1, x - 0.56, 0.2), -0.055, 0.02);
                for (const k of [0, 0.09])
                  rod(t, v(x - 0.56 - k, 0.26, -0.045), v(x - 0.58 - k * 1.5, 0.42, -0.045), 0.014, 4);
              },
              lit,
            );
            m.part(
              'ink',
              (t) => {
                for (let i = 0; i < 13; i++) {
                  const a = i * 0.75;
                  plate(
                    t,
                    x - 0.12 + cos(a) * (0.02 + i * 0.014),
                    0.3 + sin(a) * (0.02 + i * 0.014),
                    -0.05,
                    0.02,
                    0.006,
                    5,
                  );
                }
                plate(t, x - 0.6, 0.22, -0.055, 0.018, 0.006, 6);
              },
              flat,
            );
          }),
        );
      },
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I221',
  name: 'Computer works',
  w: 12.4,
  d: 8,
  h: 3.9,
  floor: 'concrete',
  paper: 'plain',
  paint: { wall: 'lilac', wall2: 'mauve', trim: 'gunmetal', floor: 'periwinkle', floor2: 'dusk' },
  says: [
    'Who wrote all these fish?',
    'Have you tried getting off it and on again?',
    'I press the heart when nobody’s looking.',
    'There’s a crumb under there from the old building.',
    'That key? That’s the any key. It’s any of them.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 4.6, w: 1.5, h: 2.3, c: 'blue' },
    { kind: 'window', wall: 'left', along: 1.4, w: 1.7, h: 1.5, up: 1.3, bars: 'none' },
    { kind: 'window', wall: 'left', along: -1.2, w: 1.7, h: 1.5, up: 1.3, bars: 'none' },
    { kind: 'window', wall: 'front', along: 1.2, w: 2.2, h: 1.5, up: 1 },
    { kind: 'window', wall: 'front', along: -3, w: 2.2, h: 1.5, up: 1 },
  ],
  pieces: [
    { p: 'in_i221_keyboard', at: [0.4, 0, 0.75], o: { key: 1.06, back: 3.23 } },
    { p: 'in_i221_cat', at: [-0.6, 0.16, 0.8], deg: 0, o: { s: 1.55, back: 3.03, up: 0.88, left: 2.0 } },
    { p: 'in_i221_mouse', at: [-4.2, 0, -2.0], deg: -16, o: { s: 1, mat: 'plum', lead: 2.2 } },
    { p: 'in_i221_spill', at: [2.3, 0, -1.85], deg: 30, o: { r: 0.4 } },
    { p: 'in_i221_loading', at: [-3.0, 0.92, 3.84], o: { w: 2.9 } },
    { p: 'in_w3_lamp', at: [4.9, 0, 0.6], o: { drop: 0.3, skin: 'sunflower', power: 1.7, reach: 5.5 } },
    { p: 'in_w3_lamp', at: [-5.2, 0, 0.9], o: { drop: 0.3, skin: 'sunflower', power: 1.7, reach: 5.5 } },
    { p: 'in_w3_lamp', at: [0.2, 0, -2.6], o: { drop: 0.3, skin: 'sunflower', power: 1.7, reach: 5.5 } },
    { p: 'in_doormat', at: [4.6, 0, -3.6], o: { w: 1.4 } },
  ],
};
export default room;
