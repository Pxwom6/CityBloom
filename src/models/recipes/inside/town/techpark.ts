import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  cos,
  drum,
  facing,
  hoop,
  lathe,
  p,
  pipe,
  round,
  sin,
  v,
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import { appears, bx, egg, eyes, flat, glass, half, matt, ring, rod, shiny, vanishes, warp } from './_rest';

/** Everybody works in a bubble. If it pops, they get another one. */

/** A soap bubble: seen through, with a window and a bit of rainbow in it. */
function bubble(m: RoomMaker, x: number, y: number, z: number, r: number, n = 20): void {
  m.part('glass', (t) => ball(t, x, y, z, r, 1, n, Math.round(n * 0.55)), { clear: true, gloss: 1 });
  m.part(
    'snow',
    (t) =>
      pipe(
        t,
        [
          v(x + r * 0.42, y + r * 0.72, z - r * 0.5),
          v(x + r * 0.62, y + r * 0.5, z - r * 0.55),
          v(x + r * 0.7, y + r * 0.26, z - r * 0.62),
        ],
        [r * 0.015, r * 0.035, r * 0.015],
        5,
      ),
    { glow: 0.5, casts: false },
  );
  m.part(
    'neonblue',
    (t) =>
      pipe(
        t,
        Array.from({ length: 6 }, (_, i) => {
          const a = 3.6 + i * 0.2;
          return v(x + cos(a) * r * 0.88, y + sin(a) * r * 0.88, z - r * 0.42);
        }),
        [r * 0.006, r * 0.018, r * 0.022, r * 0.022, r * 0.018, r * 0.006],
        4,
      ),
    { glow: 0.3, casts: false },
  );
}

/** A desk of a sort, a seat of a sort, and a bubble round the two of them. Pop: here is another. */
export const pod = piece({
  id: 'in_techpark_pod',
  name: 'Office bubble',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: {
    r: size('How big', 1.25, 1, 1.6, 0.05),
    a: skin('flamingo'),
    b: skin('sunflower', 'Cushion'),
    i: count('Which', 0, 0, 7),
  },
  build(o, m) {
    m.part(
      o.a,
      (t) => {
        drum(t, 0, 0, 0, 0.05, o.r * 0.86, 30, 0.02);
      },
      { gloss: 0.6 },
    );
    m.part(`${o.a}+`, (t) => ring(t, 0, 0.056, 0, o.r * 0.6, o.r * 0.7, 28), flat);
    // The desk is a mushroom, and the computer is thinking of a bubble.
    m.part(
      'snow',
      (t) => {
        lathe(
          t,
          [
            p(0.2, 0.05),
            p(0.08, 0.16),
            p(0.07, 0.62),
            p(0.36, 0.72),
            p(0.4, 0.76),
            p(0.36, 0.79),
            p(0, 0.79),
          ],
          20,
          0,
          -0.42,
        );
      },
      { gloss: 0.8, crease: 40 },
    );
    m.part(o.b, (t) => ball(t, 0, 0.26, 0.42, 0.33, 0.66, 14, 8), matt);
    m.at({ at: [0, 0.79, -0.5] }, () => {
      m.part(
        'steel',
        (t) => {
          bx(t, 0, 0, 0.09, 0.42, 0.02, 0.26, 0.008);
        },
        shiny,
      );
      m.at({ at: [0, 0.015, -0.03], lean: -14 }, () => {
        m.part('steel', (t) => bx(t, 0, 0, 0, 0.42, 0.28, 0.02, 0.008), shiny);
        m.part(
          ['neonblue', 'neongreen', 'neonpink'][o.i % 3]!,
          (t) =>
            facing(
              t,
              [v(-0.19, 0.03, 0.012), v(0.19, 0.03, 0.012), v(0.19, 0.25, 0.012), v(-0.19, 0.25, 0.012)],
              [0, 0, 1],
            ),
          { glow: 0.9, casts: false },
        );
        m.part(
          'poppy',
          (t) => {
            heartFlat(t, 0, 0.15, -0.012, 0.045);
          },
          flat,
        );
      });
    });
    m.toy(
      {
        name: 'office bubble',
        kind: 'once',
        secs: 2.5,
        sound: 'pop',
        note: (o.i % 4) * 2,
        says: [
          ['Pop. “I was in a meeting!” There. Another.', 'The walls are very thin.'],
          ['Pop! Everybody gets three a day.', 'She likes her own space. She’s got two metres of it.'],
          ['Pop. …Sorry. I always want to.', 'He’s in his own little world. It has wifi.'],
        ][o.i % 3]!,
      },
      () => {
        vanishes(m, () =>
          m.move(
            { k: 'bob', way: [0, 0.03, 0], every: 2.6 + o.i * 0.3 },
            () => bubble(m, 0, o.r * 0.86, 0, o.r),
            false,
          ),
        );
        appears(m, [0, o.r * 0.86, 0], () =>
          m.part(
            'snow',
            (t) => {
              for (let i = 0; i < 18; i++) {
                const [a, b] = [i * 2.4, ((i * 7) % 9) / 9 - 0.35];
                ball(
                  t,
                  cos(a) * o.r * 1.05,
                  o.r * 0.86 + b * o.r * 1.2,
                  sin(a) * o.r * 1.05,
                  0.035 + (i % 3) * 0.014,
                  1,
                  6,
                  4,
                );
              }
            },
            { gloss: 1, casts: false },
          ),
        );
      },
    );
    m.solidRound(0, -0.45, 0.4, 0.95);
    m.place([0, 0, 0.36], 'desk', 'sit', 0);
  },
});
const heartFlat = (t: Tris, x: number, y: number, z: number, s: number): void =>
  facing(
    t,
    [
      v(x, y - s, z),
      v(x + s, y + s * 0.2, z),
      v(x + s * 0.5, y + s * 0.8, z),
      v(x, y + s * 0.4, z),
      v(x - s * 0.5, y + s * 0.8, z),
      v(x - s, y + s * 0.2, z),
    ],
    [0, 0, -1],
  );

/** A goldfish, visiting. Her bubble has the water on the inside. She has a badge. */
export const goldfish = piece({
  id: 'in_techpark_goldfish',
  name: 'Goldfish, visiting',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { r: size('How big', 0.72, 0.4, 1.1, 0.02), skin: skin('marigold') },
  build(o, m) {
    const y = 0.85 + o.r;
    m.toy(
      {
        name: 'goldfish',
        kind: 'once',
        secs: 4,
        sound: 'bubbles',
        says: [
          'She’s here about the job. She can’t stay long, she says, then forgets.',
          'Hers has the water on the inside. It’s the other way round for fish.',
          '“Lovely office. Lovely office. Oh! Lovely office.”',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.14, 0], every: 2 }, () => {
          m.part('pool', (t) => ball(t, 0, y, 0, o.r, 1, 20, 11), { clear: true, gloss: 1 });
          m.part(
            'snow',
            (t) =>
              pipe(
                t,
                [
                  v(o.r * 0.42, y + o.r * 0.72, -o.r * 0.5),
                  v(o.r * 0.62, y + o.r * 0.5, -o.r * 0.55),
                  v(o.r * 0.7, y + o.r * 0.26, -o.r * 0.62),
                ],
                [0.012, 0.03, 0.012],
                5,
              ),
            { glow: 0.5, casts: false },
          );
          m.move({ k: 'spin', axis: [0, 1, 0], at: [0, y, 0], rate: 0.25 }, () =>
            m.at({ at: [0, y, 0.06], deg: -62, scale: o.r / 0.42 }, () => {
              m.part(
                o.skin,
                (t) => {
                  egg(t, [0, 0, 0], 0.115, 0.14, 0.19, 14, 8);
                  for (const f of [-1, 1]) {
                    facing(t, [v(0, 0, 0.16), v(0, 0.17, 0.36), v(0, 0.02, 0.29)], [f, 0, 0]);
                    facing(t, [v(0, 0, 0.16), v(0, -0.17, 0.36), v(0, -0.0, 0.29)], [f, 0, 0]);
                    facing(t, [v(0, 0.12, -0.05), v(0, 0.12, 0.12), v(0, 0.23, 0.12)], [f, 0, 0]);
                  }
                  for (const s of [-1, 1]) egg(t, [s * 0.14, -0.03, 0.0], 0.06, 0.02, 0.045, 7, 4);
                },
                shiny,
              );
              eyes(m, 0.04, -0.13, 0.07, 0.034);
              m.part('coral', (t) => ball(t, 0, -0.04, -0.185, 0.03, 0.8, 7, 4), half);
              m.part('snow', (t) => bx(t, 0.115, -0.06, -0.06, 0.01, 0.07, 0.09, 0.002), half);
            }),
          );
        }),
    );
    // The visitors' mat, and where her hat is.
    m.part(
      'teal',
      (t) => {
        drum(t, 0, 0, 0, 0.1, 0.46, 24, 0.04);
      },
      matt,
    );
    m.part('snow', (t) => ring(t, 0, 0.104, 0, 0.3, 0.36, 22), flat);
  },
});

/** Where they come from: a tank of suds, a wand the size of a door, and a lever that says "more". */
export const maker = piece({
  id: 'in_techpark_maker',
  name: 'Bubble machine',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('teal') },
  build(o, m) {
    m.part(
      o.skin,
      (t) => {
        bx(t, 0, 0, 0, 1.9, 0.62, 0.95, 0.08);
      },
      shiny,
    );
    m.part(
      'gold',
      (t) => {
        for (const s of [-1, 1]) for (const z of [-0.38, 0.38]) ball(t, s * 0.8, 0.05, z, 0.1, 1, 8, 5);
        warp(
          t,
          (q) => hoop(q, 0, 0, 0, 0.74, 0.08, 32, 8),
          (x, y, z) => [x, 1.42 + z, y],
        );
        rod(t, v(0, 0.55, 0), v(0, 0.7, 0), 0.09, 9);
      },
      shiny,
    );
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 13; i++)
          ball(
            t,
            -0.78 + i * 0.13,
            0.63 + (i % 2) * 0.03,
            -0.2 + ((i * 5) % 4) * 0.13,
            0.13 + (i % 3) * 0.02,
            0.7,
            8,
            5,
          );
      },
      { gloss: 0.6 },
    );
    m.toy(
      {
        name: 'bubble machine',
        kind: 'once',
        secs: 4,
        sound: 'bubbles',
        says: [
          'One office, coming up.',
          'That’s the big one. It’s for the board. All nine of them.',
          'Wash up here afterwards and it’s two jobs in one.',
        ],
      },
      () => {
        m.part(
          'glass',
          (t) => {
            for (const f of [-1, 1])
              facing(
                t,
                round(26, 0.7, 0, 1.42).map(([a, b]) => v(a, b, f * 0.004)),
                [0, 0, f],
              );
          },
          glass,
        );
        appears(m, [0, 1.42, -0.3], () =>
          m.move({ k: 'bob', way: [0, 0.2, -0.3], every: 2 }, () => bubble(m, 0, 1.55, -0.9, 0.95)),
        );
        m.move({ k: 'swing', axis: [1, 0, 0], at: [0.75, 0.6, 0], by: 0.4, every: 2 }, () => {
          m.part('chrome', (t) => rod(t, v(0.75, 0.55, 0), v(0.75, 1.1, -0.12), 0.03, 6), shiny);
          m.part('poppy', (t) => ball(t, 0.75, 1.14, -0.13, 0.08, 1, 9, 6), shiny);
        });
      },
    );
    m.solid(-0.98, 0.98, -0.5, 0.5, 1.2);
    m.place([0.75, 0, -0.95], 'work', 'work', 180);
  },
});

/** Bubbles with a light in, up by the ceiling, that nobody can reach to pop. */
export const lamps = piece({
  id: 'in_techpark_lamps',
  name: 'Bubble lamps',
  shelf: 'lights',
  zero: 'ceiling',
  params: {
    n: count('How many', 5, 1, 8),
    w: size('Width', 3, 1, 7, 0.1),
    power: size('How bright', 2, 0.5, 2.5, 0.1),
    c: skin('bulb', 'Light'),
  },
  build(o, m) {
    m.toy(
      {
        name: 'bubble lamps',
        on: true,
        dusk: true,
        sound: 'pop',
        says: ['Nobody’s tall enough to pop those. We’ve measured.'],
      },
      () => {
        for (let i = 0; i < o.n; i++) {
          const [x, y, z, r] = [
            (i - (o.n - 1) / 2) * (o.w / Math.max(1, o.n - 1)),
            -0.3 - ((i * 3) % 4) * 0.17,
            ((i % 3) - 1) * 0.35,
            0.16 + ((i * 2) % 3) * 0.05,
          ];
          m.move({ k: 'bob', way: [0, 0.07, 0], every: 3 + i * 0.4 }, () => {
            m.part('glass', (t) => ball(t, x, y, z, r, 1, 12, 7), { clear: true, gloss: 1 });
            m.part(o.c, (t) => ball(t, x, y, z, r * 0.5, 1, 9, 5), { glow: 1.1, casts: false });
          });
        }
        m.lamp([0, -0.8, 0], o.c, o.power, 5.5);
      },
    );
  },
});

/** A hedgehog, new here, doing his best. He has corks on. */
export const hedgehog = piece({
  id: 'in_techpark_hedgehog',
  name: 'New starter',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('umber') },
  build(o, m) {
    m.toy(
      {
        name: 'new starter',
        kind: 'once',
        secs: 2,
        sound: 'squeak',
        says: [
          'A hedgehog. In a bubble office. He’s being ever so careful.',
          'He’s got a cork on each one. It took all of Monday.',
          '“Sorry.” Pop. “Sorry.” Pop.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.18, every: 1 }, () =>
          m.at({ scale: 1.25 }, () => {
            m.part(
              o.skin,
              (t) => {
                egg(t, [0, 0.34, 0.06], 0.31, 0.33, 0.3, 14, 8);
              },
              matt,
            );
            m.part(
              'waffle',
              (t) => {
                egg(t, [0, 0.27, -0.1], 0.22, 0.24, 0.2, 12, 7);
                egg(t, [0, 0.52, -0.17], 0.17, 0.15, 0.16, 12, 7);
                pipe(t, [v(0, 0.51, -0.28), v(0, 0.52, -0.42)], [0.07, 0.03], 8);
                for (const s of [-1, 1]) {
                  ball(t, s * 0.13, 0.65, -0.1, 0.05, 1, 7, 4);
                  egg(t, [s * 0.11, 0.03, -0.16], 0.08, 0.04, 0.11, 8, 4);
                  ball(t, s * 0.2, 0.3, -0.2, 0.05, 1, 7, 4);
                }
              },
              matt,
            );
            const at: V3[] = [];
            for (let k = 0; k < 4; k++)
              for (let i = 0; i < 6; i++) {
                const a = 0.35 + ((i + (k % 2) * 0.5) / 6) * 2.5;
                const b = -0.35 + k * 0.42;
                at.push(v(cos(a) * cos(b), sin(b), sin(a) * cos(b)));
              }
            m.part(
              `${o.skin}-`,
              (t) => {
                for (const [x, y, z] of at)
                  rod(
                    t,
                    v(x * 0.27, 0.34 + y * 0.28, 0.06 + z * 0.26),
                    v(x * 0.44, 0.34 + y * 0.45, 0.06 + z * 0.43),
                    0.014,
                    4,
                  );
              },
              half,
            );
            m.part(
              'crust',
              (t) => {
                for (const [x, y, z] of at)
                  rod(
                    t,
                    v(x * 0.42, 0.34 + y * 0.43, 0.06 + z * 0.41),
                    v(x * 0.5, 0.34 + y * 0.51, 0.06 + z * 0.49),
                    0.034,
                    6,
                  );
              },
              matt,
            );
            eyes(m, 0.57, -0.3, 0.075, 0.026);
            m.part('ink', (t) => ball(t, 0, 0.525, -0.43, 0.035, 1, 7, 4), shiny);
            m.part(
              'poppy',
              (t) => {
                bx(t, 0, 0.32, -0.31, 0.1, 0.07, 0.02, 0.005);
              },
              half,
            );
          }),
        ),
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'techpark',
  name: 'Bubble offices',
  w: 11.4,
  d: 9.8,
  h: 3.4,
  shape: 'round',
  floor: 'carpet',
  paint: { wall: 'plum', wall2: 'violet', floor: 'mauve', trim: 'verdigris', wood: 'snow' },
  says: [
    'Knock first! …Too late.',
    'I do my best thinking in the round.',
    'Open plan. Very open. Slightly damp.',
    'We don’t have walls, we have wobble.',
    'Can’t talk. I’m in a bubble.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.6, h: 2.4, top: 'round', c: 'verdigris' },
    {
      kind: 'window',
      wall: 5,
      along: 0,
      w: 1.3,
      h: 1.3,
      up: 1.3,
      top: 'round',
      bars: 'none',
      c: 'verdigris',
    },
    {
      kind: 'window',
      wall: 7,
      along: 0,
      w: 1.3,
      h: 1.3,
      up: 1.5,
      top: 'round',
      bars: 'none',
      c: 'verdigris',
    },
    {
      kind: 'window',
      wall: 9,
      along: 0,
      w: 1.3,
      h: 1.3,
      up: 1.3,
      top: 'round',
      bars: 'none',
      c: 'verdigris',
    },
  ],
  pieces: [
    { p: 'in_techpark_pod', at: [3.2, 0, 1.4], deg: -28, o: { i: 0, a: 'flamingo', b: 'sunflower' } },
    { p: 'in_techpark_pod', at: [0.35, 0, 2.6], deg: -4, o: { i: 1, a: 'lagoon', b: 'poppy', r: 1.3 } },
    { p: 'in_techpark_pod', at: [-2.75, 0, 1.8], deg: 22, o: { i: 2, a: 'sunflower', b: 'teal' } },
    { p: 'in_techpark_maker', at: [2.4, 0, -1.7], deg: -14 },
    { p: 'in_techpark_goldfish', at: [-0.4, 0, -0.35], deg: 0 },
    { p: 'in_techpark_hedgehog', at: [-3.2, 0, -1.4], deg: 24 },
    { p: 'in_techpark_lamps', at: [1.9, 0, 0.2], o: { n: 4, w: 2.6, power: 2.1 } },
    { p: 'in_techpark_lamps', at: [-1.9, 0, 0.2], o: { n: 4, w: 2.6, power: 2.1 } },
    { p: 'in_doormat', at: [0, 0, -4.3], o: { w: 1.4, skin: 'verdigris' } },
  ],
};
export default room;
