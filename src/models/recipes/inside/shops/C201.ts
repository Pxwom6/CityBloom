import { swivel } from '../../../kit/shelves/insideWork';
import { cup } from '../../../kit/shelves/insideHome';
import { piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  board,
  box,
  drum,
  facing,
  p,
  pipe,
  round,
  soft,
  v,
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import { appears, duck, during, figure, flat, offside, satin, scribble, shiny, strip } from './_towers';

/** The calculator office: the floor is its keys, and it adds up whoever walks across. */

/** What is on a key, seen by somebody standing in the street: a figure, or a sum's sign. */
function sign(t: Tris, k: string, s: number, y: number): void {
  const bar = (w: number, d: number, z = 0) =>
    box(t, -w / 2, w / 2, y, y + 0.012, z - d / 2, z + d / 2, ['y-']);
  if (k >= '0' && k <= '9') figure(t, Number(k), s, (a, b) => v(-a, y + 0.012, b), [0, 1, 0]);
  else if (k === '=') {
    bar(s, s * 0.2, s * 0.24);
    bar(s, s * 0.2, -s * 0.24);
  } else {
    if (k !== '×') bar(s * 0.8, s * 0.18);
    if (k === '+') bar(s * 0.18, s * 0.8);
    if (k === '÷') for (const z of [-1, 1]) drum(t, 0, z * s * 0.32, y, y + 0.012, s * 0.1, 9, 0);
    if (k === '×')
      for (const q of [-1, 1])
        facing(
          t,
          [p(-0.3, -0.42), p(-0.42, -0.3), p(0.3, 0.42), p(0.42, 0.3)].map(([a, b]) =>
            v(a * s * q, y + 0.012, b * s),
          ),
          [0, 1, 0],
        );
  }
}

/** One key: its cap goes down under a foot. */
function key(m: RoomMaker, k: string, w: number, d: number, c: string, ink: string): void {
  m.move({ k: 'open', way: [0, -0.085, 0] }, () => {
    m.part(c, (t) => soft(t, -w / 2, w / 2, -0.1, 0.13, -d / 2, d / 2, 0.055), { gloss: 0.8 });
    m.part(ink, (t) => sign(t, k, Math.min(w, d) * 0.6, 0.131), { ...flat, glow: 0.5 });
  });
  // (A line of light round it while it is down.)
  m.part(
    'neonyellow',
    (t) => box(t, -w / 2 - 0.05, w / 2 + 0.05, 0.004, 0.012, -d / 2 - 0.05, d / 2 + 0.05, ['y-']),
    {
      glow: 1,
    },
  );
}

const KEYS: readonly (readonly [string, number, number, number])[] = [
  ['7', 0, 2, 11],
  ['8', 1, 2, 12],
  ['9', 2, 2, 14],
  ['4', 0, 1, 5],
  ['5', 1, 1, 7],
  ['6', 2, 1, 9],
  ['1', 0, 0, 0],
  ['2', 1, 0, 2],
  ['3', 2, 0, 4],
];

/** The calculator itself: keys to walk on, the display they show on, and the key nobody is to press. */
export const calculator = piece({
  id: 'in_c201_calculator',
  name: 'Calculator to walk on',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {
    step: size('A key to the next', 1.2, 0.9, 1.6, 0.05),
    back: size('The display is', 4.5, 2, 8, 0.05),
  },
  build(o, m) {
    const g = o.step;
    const [W, H] = [6.9, 1.66];
    // The display leans back over it all, on the wall behind.
    const upThere = (make: () => void) => m.at({ at: [0, 1.62, o.back], lean: 9 }, make);
    upThere(() => {
      m.part('gunmetal', (t) => soft(t, -W / 2 - 0.2, W / 2 + 0.2, -0.2, H + 0.2, -0.02, 0.3, 0.08), satin);
      m.part(
        'marigold',
        (t) => soft(t, -W / 2 - 0.09, W / 2 + 0.09, -0.09, H + 0.09, -0.05, 0.1, 0.05),
        shiny,
      );
      m.part('slateboard', (t) => box(t, -W / 2, W / 2, 0, H, -0.06, -0.04, ['z+']), {
        crease: 0,
        gloss: 0.9,
      });
      m.part(
        'slateboard+',
        (t) => {
          for (let i = 0; i < 9; i++)
            figure(t, 8, 0.86, (a, b) => v(W / 2 - 0.42 - i * 0.755 - a, 1.1 + b, -0.064), [0, 0, -1]);
        },
        flat,
      );
      // What it says when nobody has asked: nought, and at some length.
      m.part('neongreen', (t) => figure(t, 0, 0.4, (a, b) => v(-a, 0.31 + b, -0.064), [0, 0, -1], W - 0.5), {
        glow: 0.85,
      });
      m.lamp([0, 0.6, -0.8], 'neongreen', 0.75, 5);
    });
    // (Its case: a thin black line round each key.)
    m.part('iron', (t) => soft(t, -2.62 * g, 1.62 * g, -0.2, 0.006, -1.62 * g, 1.62 * g, 0.02), {
      gloss: 0.3,
    });
    m.solid(-3.6, 3.6, o.back - 0.05, o.back + 0.4, 3.2, 1.5);
    KEYS.forEach(([k, i, j, note], n) =>
      m.toy(
        {
          name: `the ${k} key`,
          kind: 'once',
          secs: 3.2,
          sound: 'chime',
          tread: true,
          note,
          says: ['Add me up.', 'And one makes more.', 'Carry somebody.'].slice(n % 3).concat('Mind the gap.'),
        },
        () => {
          m.at({ at: [(1 - i) * g, 0, (j - 1) * g] }, () => {
            key(m, k, g * 0.86, g * 0.86, 'cream', 'gunmetal');
            m.step(-g * 0.44, g * 0.44, -g * 0.44, g * 0.44, 0.13);
          });
          offside(m, () =>
            upThere(() =>
              appears(m, [W / 2 - 0.42 - (Number(k) - 1) * 0.755, 1.1, -0.07], () =>
                m.part(
                  'neongreen',
                  (t) =>
                    figure(
                      t,
                      Number(k),
                      0.86,
                      (a, b) => v(W / 2 - 0.42 - (Number(k) - 1) * 0.755 - a, 1.1 + b, -0.07),
                      [0, 0, -1],
                    ),
                  { glow: 1 },
                ),
              ),
            ),
          );
        },
      ),
    );
    (
      [
        ['÷', 2, 'Half of you, please.', 16],
        ['×', 1, 'Now there are four of us. In spirit.', 17],
        ['+', 0, 'One more of you. Lovely.', 19],
      ] as const
    ).forEach(([k, j, says, note]) =>
      m.toy({ name: 'a sum', kind: 'once', secs: 2, sound: 'chime', tread: true, note, says: [says] }, () =>
        m.at({ at: [-2 * g, 0, (j - 1) * g] }, () => {
          key(m, k, g * 0.86, g * 0.86, 'mint', 'teal');
          m.step(-g * 0.44, g * 0.44, -g * 0.44, g * 0.44, 0.13);
        }),
      ),
    );
    m.place([g, 0.13, -g], 'watch', 'stand', 150);
    m.place([-g, 0.13, 0], 'shop', 'stand', 200);
  },
});

/** The equals key, roped off since last time. */
export const equals = piece({
  id: 'in_c201_equals',
  name: 'The equals key',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Width', 1.25, 0.8, 2, 0.05), d: size('Depth', 1.9, 1, 3, 0.05) },
  build(o, m) {
    const { w, d } = o;
    m.part('iron', (t) => soft(t, -w / 2 - 0.1, w / 2 + 0.1, -0.2, 0.006, -d / 2 - 0.1, d / 2 + 0.1, 0.02));
    m.toy(
      {
        name: 'equals key',
        kind: 'once',
        secs: 6,
        sound: 'honk',
        says: [
          'Oh, well done. It’s a duck again.',
          'We’ve checked it twice. The answer is a duck.',
          'Twelve apples take away five apples: duck.',
          'It was a duck last time as well. That’s why there’s a rope.',
        ],
      },
      () => {
        key(m, '=', w, d, 'marigold', 'snow');
        appears(m, [0, 0.05, 0], () => {
          m.at({ at: [0, 0.05, 0], deg: -18 }, () =>
            m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.05, every: 1.1 }, () => duck(m, 1.65)),
          );
          m.lamp([0, 1.2, -1.3], 'neonyellow', 0.9, 4);
        });
      },
    );
    // Four gold posts and a rope, and a dent in the ceiling nobody mentions.
    const [x, z] = [w / 2 + 0.22, d / 2 + 0.2];
    const posts: V3[] = [v(x, 0, -z), v(-x, 0, -z), v(-x, 0, z), v(x, 0, z)];
    m.part(
      'gold',
      (t) => {
        for (const q of posts) {
          drum(t, q[0], q[2], 0, 0.05, 0.13, 10, 0.015);
          pipe(t, [v(q[0], 0.04, q[2]), v(q[0], 0.74, q[2])], 0.026, 6);
          drum(t, q[0], q[2], 0.74, 0.84, 0.05, 8, 0.03);
        }
      },
      shiny,
    );
    m.part(
      'tomato',
      (t) =>
        posts.forEach((a, i) => {
          const b = posts[(i + 1) % 4]!;
          const at = (k: number): V3 =>
            v(a[0] + (b[0] - a[0]) * k, 0.7 - 0.9 * k * (1 - k), a[2] + (b[2] - a[2]) * k);
          pipe(t, [0, 0.2, 0.4, 0.6, 0.8, 1].map(at), 0.032, 6);
        }),
      { gloss: 0.2 },
    );
    m.solid(-x, x, -z, z, 0.9);
  },
});

/** A desk that was a key once: cream, square, and worn where the thumbs go. */
export const desk = piece({
  id: 'in_c201_desk',
  name: 'Desk like a key',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Width', 1.5, 1, 2.2, 0.05), skin: skin('two') },
  build(o, m) {
    const { w } = o;
    m.part('iron', (t) => soft(t, -w / 2 - 0.06, w / 2 + 0.06, 0, 0.1, -0.46, 0.46, 0.03), satin);
    m.part(
      o.skin,
      (t) => {
        soft(t, -w / 2, w / 2, 0.08, 0.68, -0.42, 0.42, 0.1);
        soft(t, -w / 2 - 0.04, w / 2 + 0.04, 0.64, 0.75, -0.46, 0.46, 0.05);
      },
      { gloss: 0.8 },
    );
    // Its sign: per cent, which is all anybody here talks about.
    m.part(
      'snow',
      (t) => {
        for (const s of [-1, 1]) board(t, round(10, 0.075, s * 0.2, 0.38 - s * 0.1), -0.435, 0.02);
        board(t, [p(-0.17, 0.56), p(-0.09, 0.56), p(0.17, 0.2), p(0.09, 0.2)], -0.435, 0.02);
      },
      flat,
    );
    // A little one, for working out the big one.
    m.at({ at: [-0.1, 0.75, 0.02], deg: 180, lean: 14 }, () => {
      m.part('gunmetal', (t) => soft(t, -0.17, 0.17, 0.0, 0.06, -0.24, 0.24, 0.02), shiny);
      m.part('neongreen', (t) => box(t, -0.13, 0.13, 0.06, 0.068, 0.1, 0.2, ['y-']), { glow: 0.7 });
      m.part(
        'cream',
        (t) => {
          for (let i = 0; i < 3; i++)
            for (let j = 0; j < 3; j++)
              box(t, i * 0.09 - 0.12, i * 0.09 - 0.06, 0.06, 0.075, j * 0.09 - 0.2, j * 0.09 - 0.14, ['y-']);
        },
        flat,
      );
    });
    cup(m, w / 2 - 0.2, 0.75, 0.1, 'marigold');
    m.part('snow', (t) => {
      for (let i = 0; i < 4; i++)
        soft(
          t,
          -w / 2 + 0.1,
          -w / 2 + 0.38,
          0.75 + i * 0.02,
          0.77 + i * 0.02,
          -0.16 + (i % 2) * 0.03,
          0.2,
          0.004,
        );
    });
    m.at({ at: [0, 0, 0.78] }, () => swivel(m, 'marigold'));
    m.solid(-w / 2 - 0.04, w / 2 + 0.04, -0.46, 0.46, 0.75);
    m.place([0, 0.47, 0.74], 'desk', 'sit', 0);
  },
});

/** The adding machine, whose strip of paper has gone round the room looking for the end of the sum. */
export const adder = piece({
  id: 'in_c201_adder',
  name: 'Adding machine',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('one') },
  build(o, m) {
    m.toy(
      {
        name: 'adding machine',
        kind: 'once',
        secs: 5,
        sound: 'till',
        says: [
          'Total so far: quite a lot.',
          'It’s still working out Tuesday.',
          'Tear along the dotted line. Not there. There.',
        ],
      },
      () => {
        m.part(
          o.skin,
          (t) => {
            soft(t, -0.55, 0.55, 0, 0.62, -0.42, 0.42, 0.07);
            facing(
              t,
              [v(-0.5, 0.6, -0.36), v(0.5, 0.6, -0.36), v(0.5, 1.02, 0.1), v(-0.5, 1.02, 0.1)],
              [0, 1, -1],
            );
            facing(
              t,
              [v(-0.5, 0.6, 0.38), v(0.5, 0.6, 0.38), v(0.5, 1.02, 0.1), v(-0.5, 1.02, 0.1)],
              [0, 1, 1],
            );
            for (const s of [-1, 1])
              facing(t, [v(s * 0.5, 0.6, -0.36), v(s * 0.5, 0.6, 0.38), v(s * 0.5, 1.02, 0.1)], [s, 0, 0]);
          },
          { gloss: 0.8, crease: 30 },
        );
        for (const [c, k] of [
          ['cream', 0],
          ['marigold', 1],
        ] as const)
          m.part(
            c,
            (t) => {
              for (let i = 0; i < 6; i++)
                for (let j = 0; j < 4; j++)
                  if ((i === 5 ? 1 : 0) === k)
                    m.at({}, () =>
                      drum(
                        t,
                        0.38 - i * 0.15,
                        -0.28 + j * 0.105,
                        0.63 + j * 0.095,
                        0.71 + j * 0.095,
                        0.05,
                        8,
                        0.01,
                      ),
                    );
            },
            shiny,
          );
        // Its handle comes down, and more paper comes out.
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0.62, 0.45, 0.05], by: 0.55, every: 1.25 }, () => {
          m.part(
            'chrome',
            (t) => pipe(t, [v(0.54, 0.45, 0.05), v(0.66, 0.45, 0.05), v(0.66, 1.1, 0.1)], 0.035, 7),
            shiny,
          );
          m.part('tomato', (t) => drum(t, 0.66, 0.1, 1.05, 1.22, 0.075, 9, 0.03), shiny);
        });
        m.part('gunmetal', (t) => pipe(t, [v(-0.48, 1.08, 0.12), v(0.48, 1.08, 0.12)], 0.09, 9), satin);
        // The strip: over the roller, down the front, and off across the floor.
        const way: V3[] = [
          v(-0.02, 0.012, -0.6),
          v(-0.02, 0.012, -1.6),
          v(-0.5, 0.013, -2.6),
          v(-1.6, 0.014, -3.3),
          v(-3.0, 0.015, -3.62),
          v(-4.6, 0.016, -3.6),
        ];
        m.part(
          'snow',
          (t) => {
            const down: V3[] = [
              v(0, 1.17, 0.14),
              v(0, 1.12, 0.0),
              v(0, 0.7, -0.44),
              v(0, 0.2, -0.5),
              v(0, 0.014, -0.62),
            ];
            for (let i = 0; i + 1 < down.length; i++) {
              const [a, b] = [down[i]!, down[i + 1]!];
              facing(
                t,
                [v(-0.21, a[1], a[2]), v(0.21, a[1], a[2]), v(0.21, b[1], b[2]), v(-0.21, b[1], b[2])],
                [0, 1, -1],
              );
            }
          },
          { gloss: 0.1, casts: false },
        );
        offside(m, () => {
          m.part('snow', (t) => strip(t, way, 0.42), flat);
          m.part(
            'navy',
            (t) => {
              for (let i = 0; i < 6; i++) scribble(t, -0.14, 0.1, -0.85 - i * 0.15, 0.02, 0.05, i);
              for (let i = 0; i < 8; i++)
                scribble(t, -1.7 - i * 0.38, -1.5 - i * 0.38, -3.36 - i * 0.03, 0.022, 0.05, i);
            },
            flat,
          );
          // And with every pull of the handle, another line of it.
          for (let i = 0; i < 4; i++)
            during(m, i * 1.1 + 0.4, 5.4, () =>
              m.part('tomato', (t) => scribble(t, -0.15, 0.13, -0.72 - i * 0.15, 0.024, 0.07, i + 3), {
                ...flat,
                glow: 0.4,
              }),
            );
        });
      },
    );
    m.solid(-0.55, 0.7, -0.45, 0.42, 1.2);
    m.place([-0.95, 0, -0.4], 'work', 'work', -70);
  },
});

/** Carry the one: somebody has to. */
export const carried = piece({
  id: 'in_c201_carried',
  name: 'The one that is carried',
  shelf: 'show',
  zero: 'middle',
  params: { h: size('How big', 1.35, 0.8, 1.8, 0.05), skin: skin('marigold') },
  build(o, m) {
    m.toy(
      {
        name: 'the one',
        kind: 'once',
        secs: 3,
        sound: 'squeak',
        says: [
          'Carry the one. Mind your back.',
          'It’s only a one, but it’s heavier than it looks.',
          'Last week we had to carry a nine.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [-0.55, 0, 0], every: 1.5 }, () => {
          m.part('teal', (t) => soft(t, -0.42, 0.42, 0.16, 0.24, -0.3, 0.3, 0.03), satin);
          m.part(
            'gunmetal',
            (t) => {
              for (const x of [-0.3, 0.3])
                for (const z of [-0.2, 0.2]) pipe(t, [v(x, 0.09, z - 0.03), v(x, 0.09, z + 0.03)], 0.09, 9);
              pipe(
                t,
                [v(0.4, 0.2, -0.22), v(0.56, 0.98, -0.22), v(0.56, 0.98, 0.22), v(0.4, 0.2, 0.22)],
                0.028,
                6,
              );
            },
            shiny,
          );
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0.24, 0], by: 0.07, every: 0.75 }, () => {
            m.part(
              o.skin,
              (t) =>
                board(
                  t,
                  [
                    p(-0.24, 0.24),
                    p(0.24, 0.24),
                    p(0.24, 0.42),
                    p(0.1, 0.42),
                    p(0.1, 0.24 + o.h),
                    p(-0.06, 0.24 + o.h),
                    p(-0.3, 0.06 + o.h),
                    p(-0.24, o.h - 0.09),
                    p(-0.1, 0.02 + o.h),
                    p(-0.1, 0.42),
                    p(-0.24, 0.42),
                  ].map(([a, b]) => p(-a, b)),
                  -0.13,
                  0.26,
                  0.04,
                ),
              shiny,
            );
            m.part(
              'tomato',
              (t) => {
                box(t, -0.14, 0.14, 0.7, 0.77, -0.15, 0.15);
              },
              { gloss: 0.3 },
            );
          });
        }),
    );
    m.solid(-0.45, 0.6, -0.32, 0.32, 1.4);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'C201',
  name: 'Calculator office',
  w: 10.8,
  d: 7.8,
  h: 3.7,
  dim: 0.2,
  floor: 'carpet',
  paper: 'half',
  paint: {
    wall: 'mint',
    wall2: 'teal',
    floor: 'verdigris',
    floor2: 'verdigris',
    trim: 'snow',
    wood: 'birch',
    one: 'tomato',
    two: 'teal',
    three: 'marigold',
  },
  says: [
    'I make that four. Make it five, I’ll get my coat.',
    'Not the equals. Anything but the equals.',
    'Round it up. It likes being round.',
    'Somebody’s left a decimal point on the stairs.',
    'We’re all adding up nicely, thank you.',
    'You’re a seven. It’s a good number.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.7, h: 2.5, glass: true, c: 'teal' },
    { kind: 'window', wall: 'front', along: 3, w: 2.6, h: 1.9, up: 0.6, bars: 'middle' },
    { kind: 'window', wall: 'front', along: -3, w: 2.6, h: 1.9, up: 0.6, bars: 'middle' },
    { kind: 'window', wall: 'left', along: -1.6, w: 1.7, h: 1.7, up: 1.05, bars: 'grid' },
  ],
  pieces: [
    { p: 'in_c201_calculator', at: [0.75, 0, -0.35], o: { step: 1.2, back: 3.75 } },
    { p: 'in_c201_equals', at: [-3.75, 0, -0.2] },
    { p: 'in_c201_desk', at: [1.7, 0, 2.55], o: { skin: 'teal' } },
    { p: 'in_c201_desk', at: [-1.1, 0, 2.55], o: { skin: 'teal' } },
    { p: 'in_c201_adder', at: [4.35, 0, 1.75], o: { skin: 'tomato' } },
    {
      p: 'in_tower_lamp',
      at: [4.0, 0, -2.5],
      o: { drop: 0.35, skin: 'marigold', kind: 'plate', r: 0.5, power: 2.2 },
    },
    { p: 'in_tower_lamp', at: [-2.6, 0, -2.0], o: { drop: 0.35, skin: 'tomato', power: 1.7 } },
    { p: 'in_c201_carried', at: [-3.5, 0, 2.4], deg: 12 },
    { p: 'in_shelf', wall: ['left', 1.7, 1.5], o: { w: 1.6, of: 'jars', n: 2, skin: 'marigold' } },
    { p: 'in_plant', at: [4.9, 0, -3.3], o: { h: 0.8, kind: 3 } },
    { p: 'in_doormat', at: [0, 0, -3.45], o: { w: 1.4, skin: 'marigold' } },
  ],
};
export default room;
