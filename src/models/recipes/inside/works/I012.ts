import { count, pick, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  drum,
  facing,
  heart,
  lathe,
  p,
  type P2,
  pipe,
  round,
  sin,
  soft,
  star,
  v,
} from '../../../../inside/shapes';
import {
  appears,
  around,
  bx,
  egg,
  eyes,
  glass,
  lit,
  loop,
  matt,
  plate,
  rod,
  satin,
  shiny,
  SIDES,
  TAU,
  warp,
} from './_shed';

/** The guitar maker's: inside the guitar. The hole is the sky, and the strings go by overhead. */

const NOTES = [-8, -3, 2, 7, 11, 16];
const TINTS = ['tomato', 'marigold', 'sunflower', 'leaf', 'blue', 'plum'];

/** The outline of a guitar's body, standing up, `s` tall. */
const figure = (s: number): P2[] => {
  const q: P2[] = [];
  const half: P2[] = [
    p(0, 0),
    p(0.24, 0.02),
    p(0.37, 0.14),
    p(0.38, 0.3),
    p(0.29, 0.43),
    p(0.245, 0.52),
    p(0.28, 0.64),
    p(0.29, 0.78),
    p(0.21, 0.92),
    p(0.07, 0.96),
  ];
  for (const [x, y] of half) q.push(p(x * s, y * s));
  for (const [x, y] of [...half].reverse()) if (x > 0) q.push(p(-x * s, y * s));
  return q;
};

/** A guitar hanging up: its foot at 0. */
function guitar(m: RoomMaker, c: string, s: number, body: readonly P2[] = figure(s)): void {
  m.part(c, (t) => board(t, body, -0.13 * s, 0.13 * s, 0.025 * s), { gloss: 0.9 });
  m.part(
    'cocoa',
    (t) => {
      board(t, round(16, 0.115 * s, 0, 0.55 * s), -0.135 * s, 0.01);
      bx(t, 0, 0.22 * s, -0.14 * s, 0.24 * s, 0.045 * s, 0.03, 0.006);
      bx(t, 0, 0.62 * s, -0.15 * s, 0.095 * s, 1.0 * s, 0.05 * s, 0.01);
      bx(t, 0, 1.6 * s, -0.15 * s, 0.15 * s, 0.26 * s, 0.045 * s, 0.015);
    },
    satin,
  );
  m.part(
    'gold',
    (t) => {
      loop(t, 0, 0.55 * s, -0.135 * s, 0.13 * s, 0.013 * s, 18, 4);
      for (const x of SIDES)
        for (const y of [1.65, 1.73, 1.81]) ball(t, x * 0.095 * s, y * s, -0.15 * s, 0.022 * s, 1, 6, 3);
      for (const x of [-0.028, 0, 0.028])
        rod(t, v(x * s, 0.24 * s, -0.185 * s), v(x * s, 1.68 * s, -0.185 * s), 0.0045 * s, 3);
    },
    shiny,
  );
}

/** The strings, wall to wall, and a chair for each, which hums along. */
export const strings = piece({
  id: 'in_i012_strings',
  name: 'Six strings and their chairs',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: {
    w: size('Wall to wall', 9.6, 4, 12, 0.1),
    h: size('How high', 2.9, 1.5, 4, 0.1),
    up: size('Chairs are nearer by', 2.4, 1, 4, 0.1),
  },
  build(o, m) {
    const says = [
      'Bommmmm. That’s your chair, that is.',
      'Dummmm. Lovely in the knees.',
      'Dinggg. My bottom’s in tune.',
      'Dong!',
      'Ting! That one tickles.',
      'Eeee! That one’s for dogs.',
    ];
    // The bridge at one end, the pegs at the other.
    m.part(
      'cocoa',
      (t) => {
        bx(t, -o.w / 2 + 0.2, o.h - 0.22, 0, 0.4, 0.3, 2.5, 0.04);
        bx(t, o.w / 2 - 0.16, o.h - 0.22, 0, 0.32, 0.3, 2.5, 0.04);
      },
      satin,
    );
    for (let i = 0; i < 6; i++) {
      const z = 0.95 - i * 0.38;
      const a = -0.95 + i * 0.38;
      const [cx, cz, deg] = [sin(a) * 2.9 * -1, -o.up + (1 - cos(a)) * 1.6, 180 + (a * 360) / TAU];
      m.part('snow', (t) => ball(t, -o.w / 2 + 0.2, o.h + 0.1, z, 0.06, 1, 7, 4), shiny);
      m.toy(
        { name: 'string', kind: 'once', secs: 2.2, sound: 'chime', note: NOTES[i]!, says: [says[i]!] },
        () => {
          m.move({ k: 'bob', way: [0, 0.07, 0], every: 0.1 + i * 0.012 }, () =>
            m.part(
              i < 3 ? 'brass' : 'chrome',
              (t) =>
                rod(
                  t,
                  v(-o.w / 2 + 0.3, o.h + 0.05, z),
                  v(o.w / 2 - 0.2, o.h + 0.05, z),
                  0.042 - i * 0.005,
                  6,
                ),
              shiny,
            ),
          );
          m.move({ k: 'swing', axis: [0, 1, 0], at: [cx, 0, cz], by: 0.09, every: 0.16 }, () =>
            m.at({ at: [cx, 0, cz], deg }, () => {
              m.part(
                TINTS[i]!,
                (t) => {
                  m.at({}, () =>
                    warp(
                      t,
                      (q) => board(q, figure(0.86), 0, 0.09, 0.03),
                      (x, y, zz) => v(x, y + 0.42, zz + 0.16),
                    ),
                  );
                  drum(t, 0, -0.03, 0.38, 0.46, 0.27, 14, 0.03);
                },
                { gloss: 0.9 },
              );
              m.part(
                'cocoa',
                (t) => {
                  for (const s of SIDES)
                    for (const q of [-0.2, 0.14])
                      rod(t, v(s * 0.17, 0.39, q), v(s * 0.2, 0, q * 1.15), 0.028, 5);
                  for (const s of [0, 0.25]) board(t, round(12, 0.1, 0, 0.9), 0.155 + s * 0.4, 0.005);
                },
                satin,
              );
            }),
          );
        },
      );
      m.solidRound(cx, cz, 0.27, 0.5);
      if (i % 2 === 1 || i === 2) m.place([cx, 0.46, cz], 'watch', 'sit', deg);
    }
  },
});

/** The hole. It's where the weather comes from. */
export const hole = piece({
  id: 'in_i012_hole',
  name: 'The hole',
  shelf: 'walls',
  zero: 'wall',
  params: { r: size('How big', 1.3, 0.6, 2, 0.05) },
  build(o, m) {
    const r = o.r;
    m.part(
      'walnut',
      (t) =>
        around(36, (c, s, _i, a) => {
          const [e, f] = [cos(a + TAU / 36), sin(a + TAU / 36)];
          facing(
            t,
            [
              v(c * r, s * r, -0.03),
              v(e * r, f * r, -0.03),
              v(e * r * 1.32, f * r * 1.32, -0.03),
              v(c * r * 1.32, s * r * 1.32, -0.03),
            ],
            [0, 0, -1],
          );
        }),
      satin,
    );
    // The rosette round it.
    for (const [c, k] of [
      ['snow', 0],
      ['tomato', 1],
      ['lagoon', 2],
    ] as const)
      m.part(
        c,
        (t) =>
          around(30, (x, y, i) => {
            if (i % 3 === k)
              board(
                t,
                [
                  p(x * r * 1.08 - y * 0.08, y * r * 1.08 + x * 0.08),
                  p(x * r * 1.24, y * r * 1.24),
                  p(x * r * 1.08 + y * 0.08, y * r * 1.08 - x * 0.08),
                  p(x * r * 1.03, y * r * 1.03),
                ],
                -0.045,
                0.02,
              );
          }),
        satin,
      );
    m.part(
      'gold',
      (t) => {
        loop(t, 0, 0, -0.05, r * 1.01, 0.035, 36, 5);
        loop(t, 0, 0, -0.04, r * 1.3, 0.03, 36, 5);
      },
      shiny,
    );
    m.toy(
      {
        name: 'sky',
        kind: 'once',
        secs: 3.5,
        sound: 'whee',
        says: [
          'Plectrum! Mind your heads!',
          'That’s the third plectrum this week.',
          'Somebody’s playing us. Hold on to your tea.',
        ],
      },
      () => {
        m.move({ k: 'ride', way: [r * 0.5, 0, 0], every: 6, phase: 0.2 }, () =>
          m.part(
            'snow',
            (t) => {
              egg(t, -r * 0.35, r * 0.42, -0.07, 0.3, 0.12, 0.02, 10, 4);
              egg(t, -r * 0.18, r * 0.5, -0.07, 0.2, 0.12, 0.02, 9, 4);
            },
            { gloss: 0, casts: false },
          ),
        );
        appears(m, [0, r * 0.4, -0.3], () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, r, -0.3], by: 0.5, every: 0.7 }, () =>
            m.part(
              'tomato',
              (t) =>
                board(
                  t,
                  [p(-0.42, 0.52), p(0, 0.62), p(0.42, 0.52), p(0.3, 0.05), p(0, -0.35), p(-0.3, 0.05)].map(
                    ([x, y]) => p(x, y + r * 0.2),
                  ),
                  -0.35,
                  0.05,
                  0.02,
                ),
              shiny,
            ),
          ),
        );
      },
    );
  },
});

/** Ribs up the wall, as inside any guitar. */
export const ribs = piece({
  id: 'in_i012_ribs',
  name: 'Ribs',
  shelf: 'walls',
  zero: 'wall',
  params: {
    n: count('How many', 4, 1, 9),
    w: size('Across', 6, 1, 12, 0.1),
    h: size('Height', 3.6, 2, 6, 0.1),
  },
  build(o, m) {
    m.part(
      'walnut',
      (t) => {
        for (let i = 0; i < o.n; i++)
          soft(
            t,
            -o.w / 2 + (i * o.w) / Math.max(1, o.n - 1) - 0.09,
            -o.w / 2 + (i * o.w) / Math.max(1, o.n - 1) + 0.09,
            0,
            o.h,
            -0.13,
            0,
            0.03,
          );
      },
      satin,
    );
  },
});

/** Guitars for all sorts, on the wall. */
export const odd = piece({
  id: 'in_i012_odd',
  name: 'Guitars for all sorts',
  shelf: 'walls',
  zero: 'wall',
  params: {
    kind: pick('Whose', ['heart', 'star', 'pear', 'plain'], 'heart'),
    c: skin('tomato'),
    s: size('How big', 0.9, 0.4, 1.4, 0.05),
  },
  build(o, m) {
    const s = o.s;
    const bodies: Record<string, P2[]> = {
      heart: heart(0.46 * s, 0, 0.42 * s),
      star: star(5, 0.5 * s, 0.25 * s, 0, 0.42 * s),
      pear: Array.from({ length: 20 }, (_, i) => {
        const a = (i / 20) * TAU;
        return p(cos(a) * s * (0.36 - 0.13 * sin(a)), (0.42 + sin(a) * 0.5) * s);
      }),
      plain: figure(s),
    };
    const says: Record<string, string[]> = {
      heart: ['Only plays slow ones.', 'It’s in love with the drum.'],
      star: ['Twangggg! That’s showbiz.', 'You need sunglasses to hold it.'],
      pear: ['Plunk. Juicy.', 'Best before Thursday.'],
      plain: ['Strummmm.', 'The normal one. Very popular.'],
    };
    m.toy(
      {
        name: 'guitar',
        kind: 'once',
        secs: 1.8,
        sound: 'chime',
        note: { heart: 4, star: 12, pear: -5, plain: 0 }[o.kind] ?? 0,
        says: says[o.kind]!,
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 1.8 * s, 0], by: 0.09, every: 0.4 }, () =>
          guitar(m, o.c, s, bodies[o.kind]),
        ),
    );
  },
});

/** A cat that thought it was a washing line. */
export const hanging = piece({
  id: 'in_i012_hanging',
  name: 'Cat on a string',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: { h: size('The string is at', 2.95, 1.5, 4, 0.05) },
  build(o, m) {
    m.toy(
      {
        name: 'cat',
        kind: 'once',
        secs: 2.6,
        sound: 'meow',
        says: [
          'He jumped. He’s thinking about it now.',
          'B flat. He’s a bit heavy for a B.',
          '“I meant to do this.”',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0, o.h, 0], by: 0.16, every: 1.0 }, () => {
          m.at({ at: [0, o.h - 1.28, 0], scale: 1.15 }, () => {
            m.part('tabby', (t) => {
              pipe(t, [v(0, 0.12, 0), v(0, 0.35, 0), v(0, 0.62, 0)], [0.15, 0.17, 0.13], 10);
              ball(t, 0, 0.8, -0.05, 0.18, 0.92, 12, 7);
              for (const s of SIDES) {
                lathe(t, [p(0, 1.1), p(0.07, 0.92), p(0, 0.9)], 5, s * 0.11, -0.03);
                pipe(
                  t,
                  [v(s * 0.11, 0.62, 0), v(s * 0.2, 0.9, 0.02), v(s * 0.19, 1.13, 0)],
                  [0.055, 0.05, 0.055],
                  6,
                );
                pipe(t, [v(s * 0.08, 0.1, 0), v(s * 0.1, -0.12, -0.04)], [0.06, 0.05], 6);
              }
              pipe(
                t,
                bend([0, 0.08, 0.1], [0.05, -0.3, 0.2], [0.2, -0.32, 0.12], 5),
                [0.045, 0.04, 0.035, 0.03, 0.02],
                5,
              );
            });
            m.part('snow', (t) => {
              egg(t, 0, 0.36, -0.1, 0.11, 0.2, 0.08, 9, 5);
              egg(t, 0, 0.74, -0.2, 0.08, 0.055, 0.05, 8, 4);
              for (const s of SIDES) ball(t, s * 0.1, -0.14, -0.06, 0.055, 0.8, 7, 4);
            });
            m.part('icing', (t) => ball(t, 0, 0.77, -0.245, 0.018, 0.8, 5, 3));
            eyes(m, 0, 0.84, -0.2, 0.07, 0.05);
          });
        }),
    );
  },
});

/** The bench, a matchbox on it, and the smallest one they do. */
export const bench = piece({
  id: 'in_i012_bench',
  name: 'Very small guitar, in a matchbox',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    m.part(
      'walnut',
      (t) => {
        bx(t, 0, 0.7, 0, 1.9, 0.12, 0.85, 0.03);
        for (const s of SIDES) for (const z of SIDES) bx(t, s * 0.8, 0, z * 0.28, 0.13, 0.71, 0.13, 0.02);
      },
      satin,
    );
    m.part('blue', (t) => bx(t, 0.32, 0.82, 0.02, 0.62, 0.2, 0.52, 0.015));
    m.part('snow', (t) => {
      bx(t, -0.12, 0.83, 0.02, 0.5, 0.05, 0.46, 0.01);
      for (const z of SIDES) bx(t, -0.12, 0.83, 0.02 + z * 0.22, 0.5, 0.16, 0.025, 0.005);
      bx(t, -0.37, 0.83, 0.02, 0.025, 0.16, 0.46, 0.005);
    });
    m.part('icing', (t) => egg(t, -0.12, 0.9, 0.02, 0.22, 0.05, 0.19, 9, 4), matt);
    m.toy(
      {
        name: 'tiny guitar',
        kind: 'once',
        secs: 2.8,
        sound: 'musicbox',
        says: [
          'Plinkplinkplink! In tune, too.',
          'It’s for a flea. He’s on tour.',
          'Don’t breathe in near it.',
        ],
      },
      () => {
        m.move({ k: 'open', way: [0, 0.32, -0.12], time: 0.35 }, () =>
          m.move({ k: 'swing', axis: [0, 0, 1], at: [-0.12, 1.0, 0], by: 0.12, every: 0.3 }, () =>
            m.at({ at: [-0.12, 0.94, 0.12], lean: -58, scale: 0.27 }, () => guitar(m, 'marigold', 1)),
          ),
        );
        appears(m, [-0.12, 1.5, 0], () => {
          for (let i = 0; i < 4; i++)
            m.move({ k: 'ride', way: [(i - 1.5) * 0.25, 0.7, -0.1], every: 1.3, phase: i / 4 }, () =>
              m.part(
                ['neonpink', 'neonyellow', 'neonblue', 'neongreen'][i]!,
                (t) => {
                  ball(t, -0.12 + (i - 1.5) * 0.12, 1.35, -0.1, 0.045, 0.8, 7, 4);
                  rod(
                    t,
                    v(-0.08 + (i - 1.5) * 0.12, 1.36, -0.1),
                    v(-0.08 + (i - 1.5) * 0.12, 1.55, -0.1),
                    0.01,
                    4,
                  );
                },
                lit,
              ),
            );
        });
      },
    );
    // The glass it was made through.
    m.part(
      'gold',
      (t) => {
        rod(t, v(-0.75, 0.82, 0.2), v(-0.7, 1.45, 0.15), 0.022, 5);
        loop(t, -0.52, 1.5, 0.02, 0.21, 0.025, 18, 5);
      },
      shiny,
    );
    m.part('ice', (t) => plate(t, -0.52, 1.5, 0.02, 0.2, 0.02, 18), glass);
    m.solid(-0.95, 0.95, -0.43, 0.43, 0.9);
    m.place([-0.2, 0, -0.78], 'work', 'work', 180);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I012',
  name: 'Guitar maker',
  w: 10,
  d: 6.6,
  h: 3.8,
  shape: 'cut',
  floor: 'parquet',
  paper: 'plain',
  dim: 0.35,
  paint: {
    floor: 'honey',
    floor2: 'larch',
    wall: 'larch',
    wall2: 'honey',
    trim: 'walnut',
    wood: 'walnut',
    one: 'rose',
    two: 'tomato',
    three: 'sunflower',
  },
  says: [
    'It’s all about the inside, with guitars.',
    'When it rains, we get a drum solo.',
    'Sit down. That’s a G.',
    'Try not to hum. It sets off the chairs.',
  ],
  openings: [
    { kind: 'window', wall: 3, along: 0, w: 2.44, h: 2.44, up: 0.9, top: 'round', bars: 'none' },
    { kind: 'door', wall: 'front', along: 0, w: 2, h: 2.6, c: 'navy' },
    { kind: 'window', wall: 'front', along: -3.1, w: 1.4, h: 1.3, up: 1.1 },
    { kind: 'window', wall: 'front', along: 3.1, w: 1.4, h: 1.3, up: 1.1 },
  ],
  pieces: [
    { p: 'in_i012_hole', wall: [3, 0, 2.12], o: { r: 1.24 } },
    { p: 'in_i012_strings', at: [0, 0, 0.5], o: { w: 9.2, h: 2.8, up: 0.8 } },
    { p: 'in_i012_hanging', at: [2.3, 0, -0.07], deg: 14, o: { h: 2.98 } },
    { p: 'in_i012_ribs', wall: [5, 0.6], o: { n: 3, w: 2.6, h: 3.7 } },
    { p: 'in_i012_odd', wall: [4, 0, 0.75], o: { kind: 'heart', c: 'rose', s: 1.0 } },
    { p: 'in_i012_odd', wall: [2, 0, 0.75], o: { kind: 'star', c: 'sunflower', s: 1.0 } },
    { p: 'in_i012_odd', wall: [5, 1.25, 0.8], o: { kind: 'pear', c: 'meadow', s: 0.95 } },
    { p: 'in_i012_odd', wall: [5, 0, 0.8], o: { kind: 'plain', c: 'blue', s: 0.95 } },
    { p: 'in_i012_bench', at: [-3.35, 0, -1.35], deg: -28 },
    { p: 'in_floor_lamp', at: [4.3, 0, -1.0], o: { skin: 'tomato', shade: 'butter' } },
    { p: 'in_floor_lamp', at: [-4.4, 0, 0.35], o: { skin: 'tomato', shade: 'butter' } },
    {
      p: 'in_rug',
      at: [0, 0, -0.3],
      o: { w: 3.6, d: 2.4, round: true, kind: 'rings', a: 'tomato', b: 'cream' },
    },
    { p: 'in_pendant', at: [0.2, 0, -0.3], o: { skin: 'butter', drop: 1.1, kind: 'ball', power: 1.2 } },
    { p: 'in_doormat', at: [0, 0, -2.9], o: { w: 1.6 } },
  ],
};
export default room;
