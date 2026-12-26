import type { RoomRecipe } from '../../../../inside/recipe';
import { piece, size } from '../../../../inside/furniture';
import {
  ball,
  board,
  box,
  cos,
  drum,
  facing,
  hoop,
  lathe,
  pipe,
  p,
  round,
  sin,
  soft,
  v,
  prismZ,
} from '../../../../inside/shapes';
import { plant } from '../../../kit/shelves/insideHome';
import { shiny, flat, show } from './_small';

/** The tubes, each a size down from the last: their foot, their half width and how high their left side still stands. */
const TUBE = [
  { z0: -1.35, z1: 1.35, r: 2.55, h: 2.5, c: 'wall2' },
  { z0: 1.35, z1: 3.9, r: 1.75, h: 1.95, c: 'wall' },
] as const;
const W = 3.4;

/** What closes in on you as you go: the second tube inside the first, the third inside that, a brass ring at each. */
export const tubes = piece({
  id: 'in_r003_4_tubes',
  name: 'Telescope tubes',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: {},
  build(_o, m) {
    TUBE.forEach((q, i) => {
      for (const s of [-1, 1]) {
        // (Its left side stands; the right is cut down, as a wall is that you look over.)
        const h = s > 0 ? q.h : 0.46;
        const [a, b] = s > 0 ? [q.r, W] : [-W, -q.r];
        m.part(q.c, (t) => box(t, a, b, 0, h, q.z0, q.z1, ['y-', s > 0 ? 'x+' : 'x-', 'z+']), {
          gloss: 0.06,
          crease: 0,
        });
        m.part(
          'snow',
          (t) => box(t, s * q.r - (s > 0 ? 0.03 : 0), s * q.r + (s > 0 ? 0 : 0.03), 0, 0.13, q.z0, q.z1),
          flat,
        );
        if (s > 0) {
          // Roofed as it is outside, for from in here you can see the house getting smaller.
          for (let k = 0; k < 4; k++) {
            const [x0, x1] = [
              a - 0.1 + ((b - a + 0.1) * k) / 4,
              a - 0.1 + ((b - a + 0.1) * (k + 1)) / 4 + 0.04,
            ];
            m.part(
              k % 2 ? 'navy' : 'navy+',
              (t) =>
                facing(
                  t,
                  [
                    v(x0, h + 0.02 + k * 0.13, q.z0 - 0.05),
                    v(x1, h + 0.17 + k * 0.13, q.z0 - 0.05),
                    v(x1, h + 0.17 + k * 0.13, q.z1),
                    v(x0, h + 0.02 + k * 0.13, q.z1),
                  ],
                  [-0.5, 1, 0],
                ),
              { gloss: 0.2 },
            );
          }
          m.part(q.c, (t) => prismZ(t, [p(a, h), p(b, h), p(b, h + 0.6)], q.z0, q.z0 + 0.02));
          m.part(
            'snow',
            (t) => {
              pipe(t, [v(a - 0.1, h + 0.02, q.z0 - 0.05), v(a - 0.1, h + 0.02, q.z1)], 0.03, 5);
              pipe(t, [v(a - 0.1, h + 0.02, q.z0 - 0.05), v(b, h + 0.66, q.z0 - 0.05)], 0.03, 5);
            },
            flat,
          );
        } else {
          m.part('wood', (t) => soft(t, a, b + 0.04, h - 0.04, h + 0.015, q.z0 - 0.03, q.z1, 0.015), {
            gloss: 0.4,
          });
        }
        m.solid(a, b, q.z0, q.z1, h);
      }
      // The ring where one slides into the other.
      m.part(
        'brass',
        (t) => {
          const n = 16;
          for (const [k, r] of [
            [0, 0.085],
            [0.13, 0.05],
          ] as const)
            pipe(
              t,
              Array.from({ length: n + 1 }, (_, j) => {
                const a = (j / n) * Math.PI;
                return v(cos(a) * (q.r + 0.03), sin(a) * (q.h + 0.42 - i * 0.05), q.z0 - 0.03 - k);
              }),
              r,
              6,
            );
        },
        shiny,
      );
      // Carpet, a shade down each time.
      m.part(i ? 'navy' : 'denim', (t) => box(t, -q.r, q.r, 0, 0.012, q.z0 - 0.02, q.z1, ['y-']), {
        ...flat,
        gloss: 0,
      });
      m.part(
        i ? 'sunflower' : 'powder',
        (t) => {
          for (const s of [-1, 1])
            box(t, s * (q.r - 0.16) - 0.035, s * (q.r - 0.16) + 0.035, 0.012, 0.016, q.z0, q.z1, ['y-']);
        },
        flat,
      );
    });
    // A rail the whole length, and the lamp that runs along it.
    m.part(
      'brass',
      (t) => pipe(t, [v(0, 3.05, -3.4), v(0, 2.92, -1.4), v(0, 2.36, 1.3), v(0, 2.1, 3.85)], 0.028, 6),
      shiny,
    );
    m.toy(
      {
        name: 'brass ring',
        dusk: true,
        sound: 'slide',
        says: [
          'Click, click, click: longer.',
          'Click, click, click: shorter.',
          'Follow the lamp. It knows the way.',
        ],
      },
      () => {
        m.move({ k: 'bob', way: [0, -0.9, 6.2], every: 11 }, () => {
          m.part(
            'brass',
            (t) => {
              pipe(t, [v(0, 2.98, -2.9), v(0, 2.74, -2.9)], 0.02, 6);
              pipe(t, [v(-0.07, 3.01, -2.9), v(0.07, 3.01, -2.9)], 0.06, 8);
              lathe(t, [p(0.2, 2.5), p(0.12, 2.7), p(0.03, 2.75), p(0, 2.75)], 14, 0, -2.9);
            },
            shiny,
          );
          m.part('bulb', (t) => ball(t, 0, 2.5, -2.9, 0.13, 0.9, 10, 6), { glow: 1, casts: false });
        });
        m.lamp([0, 2.4, -2.2], 'bulb', 1.1, 5);
        m.lamp([0, 2, 0.2], 'bulb', 1.1, 4.5);
        m.lamp([0, 1.7, 2.6], 'bulb', 1.1, 4);
      },
    );
  },
});

/** The big end of it: a lens for a window, and a chair to look out of it from. */
export const lens = piece({
  id: 'in_r003_4_lens',
  name: 'Lens window',
  shelf: 'walls',
  zero: 'wall',
  params: { r: size('How big', 0.95, 0.4, 1.4, 0.05) },
  build(o, m) {
    m.at({ at: [0, 0, -0.06], lean: -90 }, () => {
      m.part(
        'brass',
        (t) => {
          hoop(t, 0, 0, 0, o.r + 0.08, 0.1, 28, 8);
          hoop(t, 0, 0.12, 0, o.r + 0.02, 0.05, 28, 6);
        },
        shiny,
      );
      m.part(
        'ink',
        (t) => {
          for (let i = 0; i < 24; i++) {
            const a = (i / 24) * Math.PI * 2;
            const l = i % 6 ? 0.03 : 0.06;
            pipe(
              t,
              [
                v(cos(a) * (o.r + 0.08 - l), 0.1, sin(a) * (o.r + 0.08 - l)),
                v(cos(a) * (o.r + 0.08 + l), 0.1, sin(a) * (o.r + 0.08 + l)),
              ],
              0.009,
              3,
            );
          }
        },
        flat,
      );
    });
    // Somebody looking in at the other end of it: very large, and quite as surprised.
    m.toy(
      {
        name: 'lens',
        kind: 'once',
        secs: 3,
        sound: 'pop',
        says: [
          'Somebody is looking down the other end.',
          'It’s a pigeon. It’s always the pigeon.',
          'It blinked first.',
        ],
      },
      () => {
        m.part(
          'ice',
          (t) => {
            for (const [a, l] of [
              [2.1, 0.5],
              [2.35, 0.3],
            ] as const)
              facing(
                t,
                [
                  v(-cos(a) * o.r * 0.8, sin(a) * o.r * 0.8, -0.03),
                  v(-cos(a + l) * o.r * 0.8, sin(a + l) * o.r * 0.8, -0.03),
                  v(-cos(a + l) * o.r * 0.7, sin(a + l) * o.r * 0.7, -0.03),
                  v(-cos(a) * o.r * 0.7, sin(a) * o.r * 0.7, -0.03),
                ],
                [0, 0, -1],
              );
          },
          { ...flat, clear: true },
        );
        show(m, [0, 0, -0.03], () => {
          m.part('steel', (t) => board(t, round(22, o.r * 0.93, 0, 0), -0.05, 0.03));
          m.part('sunflower', (t) => board(t, round(20, o.r * 0.6), -0.07, 0.03), { gloss: 0.7 });
          m.part('ink', (t) => board(t, round(18, o.r * 0.32), -0.09, 0.03), shiny);
          m.part('snow', (t) => board(t, round(10, o.r * 0.1, -o.r * 0.13, o.r * 0.14), -0.1, 0.02), shiny);
        });
      },
    );
  },
});

/** A sofa a size smaller than it was, because it had to go through the ring. */
export const settee = piece({
  id: 'in_r003_4_steps',
  name: 'Three sizes of globe',
  shelf: 'fun',
  zero: 'middle',
  solid: 'round',
  params: {},
  build(_o, m) {
    m.part(
      'wood',
      (t) => {
        drum(t, 0, 0, 0, 0.08, 0.24, 14, 0.02);
        pipe(t, [v(0, 0.06, 0), v(0, 0.42, 0)], 0.04, 7);
      },
      { gloss: 0.4 },
    );
    m.toy(
      {
        name: 'planets',
        kind: 'once',
        secs: 4,
        sound: 'whirr',
        says: ['Three planets, one stick.', 'The top one is a grape. It’s to scale.'],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.3 }, () => {
          m.part('pool', (t) => ball(t, 0, 0.66, 0, 0.26, 1, 14, 8), { gloss: 0.8 });
          m.part(
            'leaf',
            (t) => {
              for (const [a, y] of [
                [0.4, 0.72],
                [2.4, 0.6],
                [4.3, 0.75],
              ] as const)
                ball(t, cos(a) * 0.12, y, sin(a) * 0.12, 0.16, 0.7, 8, 5);
            },
            { gloss: 0.4 },
          );
          m.part('marigold', (t) => ball(t, 0, 1.06, 0, 0.16, 1, 12, 7), { gloss: 0.8 });
          m.part('cream2', (t) => hoop(t, 0, 1.06, 0, 0.25, 0.018, 20, 4), { gloss: 0.6 });
          m.part('plum', (t) => ball(t, 0, 1.3, 0, 0.085, 1, 10, 6), shiny);
        }),
    );
  },
});

/** What is kept on the ledge: each thing a size down from the one before, because that is how one gets here. */
export const ledge = piece({
  id: 'in_r003_4_ledge',
  name: 'Things in order of size',
  shelf: 'storage',
  zero: 'middle',
  solid: 'none',
  params: {},
  build(_o, m) {
    // Seven dolls from inside each other, the last of them no bigger than a thumb.
    const cs = ['tomato', 'sunflower', 'teal', 'plum', 'coral', 'lagoon', 'marigold'];
    let s = 1.5;
    let z = -0.95;
    m.toy(
      {
        name: 'seven dolls',
        kind: 'once',
        secs: 2,
        sound: 'pop',
        says: ['Pop. Another one. Pop. Another one.', 'The smallest one runs the house.'],
      },
      () => {
        cs.forEach((c, i) => {
          const [k, Z] = [s, z];
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, Z], by: 0.1, every: 0.4, phase: i / 7 }, () =>
            m.at({ at: [0, 0, Z], scale: k, deg: 90 }, () => {
              m.part(
                c,
                (t) =>
                  lathe(
                    t,
                    [
                      p(0, 0),
                      p(0.1, 0),
                      p(0.135, 0.09),
                      p(0.12, 0.2),
                      p(0.075, 0.27),
                      p(0.095, 0.35),
                      p(0.07, 0.43),
                      p(0, 0.45),
                    ],
                    13,
                  ),
                shiny,
              );
              m.part('shell', (t) => ball(t, 0, 0.35, -0.04, 0.062, 1, 9, 5));
              m.part('snow', (t) => board(t, round(10, 0.055, 0, 0.13), -0.137, 0.02, 0.006));
              m.part(
                'ink',
                (t) => {
                  for (const e of [-1, 1]) ball(t, e * 0.022, 0.36, -0.1, 0.008, 1, 5, 3);
                },
                flat,
              );
              m.part('tomato', (t) => ball(t, 0, 0.13, -0.142, 0.018, 0.9, 6, 3));
            }),
          );
          z += s * 0.15 + s * 0.8 * 0.15 + 0.05;
          s *= 0.8;
        });
      },
    );
    for (const [Z, k, kind] of [
      [2.05, 0.6, 2],
      [2.65, 0.45, 4],
      [3.1, 0.32, 2],
    ] as const)
      m.at({ at: [0, 0, Z] }, () => plant.build({ h: k, kind }, m));
  },
});

/** The telescope house: three rooms, each a size smaller, and the town at the far end, very small and quite clear. */
const room: RoomRecipe = {
  v: 1,
  id: 'R003-4',
  name: 'Telescope house',
  w: 6.8,
  d: 7.8,
  h: 3,
  floor: 'boards',
  paper: 'plain',
  paint: { floor: 'larch', floor2: 'crust', wood: 'oak' },
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.25, h: 2.25, c: 'tomato' },
    { kind: 'window', wall: 'front', along: 2, w: 1.25, h: 1.4 },
    { kind: 'window', wall: 'front', along: -2, w: 1.25, h: 1.4 },
    { kind: 'window', wall: 'left', along: -2.55, w: 1.3, h: 1.4 },
    {
      kind: 'window',
      wall: 'back',
      along: 0,
      w: 1.9,
      h: 1.9,
      up: 0.45,
      top: 'round',
      bars: 'none',
      c: 'brass',
    },
  ],
  pieces: [
    { p: 'in_r003_4_tubes', at: [0, 0, 0] },
    { p: 'in_r003_4_lens', wall: ['back', 0, 1.4] },
    // The first: the kitchen, as wide as the house.
    { p: 'in_counter', wall: ['left', -2.55], o: { w: 2, skin: 'one', has: 'both' } },
    { nook: 'table', at: [1.25, 0, -2.3] },
    { nook: 'bed', wall: ['right', 2.45] },
    { p: 'in_doormat', at: [0, 0, -3.55] },
    // (Along the low side: whatever was too big for the next room.)
    { p: 'in_r003_4_ledge', at: [-2.98, 0.475, 0] },
    // The second: the sofa, and a bed.
    { p: 'in_sofa', at: [2.5, 0, 0.1], deg: 90, o: { w: 1.9, skin: 'two', pillow: 'three' } },
    { p: 'in_picture', at: [2.55, 1.7, 0.1], deg: 90, o: { of: 'moon', w: 0.7, h: 0.5 } },
    {
      p: 'in_bed',
      at: [-2.5, 0, 0.15],
      deg: -90,
      o: { w: 1.4, l: 1.7, pattern: 'stripes', quilt: 'one', head: 'cushion' },
    },
    // The third: a chair, a rug, and everything there is to see.
    { p: 'in_r003_4_steps', at: [1.35, 0, 3.4] },
    {
      p: 'in_rug',
      at: [0, 0.012, 2.7],
      o: { w: 1.7, d: 1.3, round: true, kind: 'star', a: 'three', b: 'cream2' },
    },
    { p: 'in_telescope', at: [-0.95, 0, 3.05], deg: 180, o: { s: 0.8 } },
    { p: 'in_beanbag', at: [0.35, 0.012, 2.35], deg: 185, o: { skin: 'two' } },
    { nook: 'fond', at: [-0.2, 0, 0.6] },
    { nook: 'two', at: [-0.9, 0, -1.3] },
  ],
};
export default room;
