import { piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  drum,
  hoop,
  lathe,
  p,
  pipe,
  sin,
  soft,
  v,
  type V3,
} from '../../../../inside/shapes';
import { around, bedding, cloth, disc, eyes, flat, leaf, matt, satin, shiny } from './_tower';

/** The light on top of the town: glass in a cage, hung in the middle, big enough to be seen from the harbour. */
export const light = piece({
  id: 'in_r213_5_light',
  name: 'Light on top of the town',
  shelf: 'lights',
  zero: 'middle',
  solid: 'none',
  params: {
    y: size('How high', 2.75, 1.5, 4, 0.05),
    r: size('How big', 0.42, 0.2, 0.8, 0.02),
    skin: skin('brass'),
  },
  build(o, m) {
    const { y, r } = o;
    m.part(
      'ink',
      (t) => {
        for (let i = 0; i < 9; i++) {
          const q = y + r * 1.9 + i * 0.13;
          if (q > m.high + 0.6) break;
          pipe(t, [v(0, q, 0), v(0, q + 0.08, 0)], 0.022, 5);
        }
      },
      satin,
    );
    m.part(
      o.skin,
      (t) => {
        lathe(
          t,
          [
            p(0, y + r * 1.95),
            p(r * 0.25, y + r * 1.8),
            p(r * 1.15, y + r * 1.18),
            p(r * 1.2, y + r * 1.08),
            p(r * 1.1, y + r * 1.08),
          ],
          8,
        );
        lathe(
          t,
          [
            p(r * 0.3, y - r * 1.35),
            p(r * 0.95, y - r * 1.15),
            p(r * 0.98, y - r * 1.05),
            p(0, y - r * 1.05),
          ],
          8,
        );
        ball(t, 0, y - r * 1.45, 0, r * 0.16, 1, 8, 5);
        around(
          8,
          (c, s) =>
            pipe(
              t,
              [v(c * r * 0.93, y - r * 1.08, s * r * 0.93), v(c * r * 1.1, y + r * 1.1, s * r * 1.1)],
              0.018,
              5,
            ),
          0.393,
        );
        hoop(t, 0, y, 0, r * 1.02, 0.014, 16, 4);
      },
      shiny,
    );
    m.toy(
      {
        name: 'the light',
        sound: 'chime',
        dusk: true,
        says: [
          'Good evening, town.',
          'Boats steer by it. So does the pizza.',
          'Four people have to agree before it goes off.',
        ],
      },
      () => {
        m.part(
          'bulb',
          (t) => {
            ball(t, 0, y, 0, r * 0.62, 1.25, 16, 10);
          },
          { glow: 1, casts: false },
        );
        // Its beam, going slowly round the room.
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.05 }, () =>
          m.part(
            'neonyellow',
            (t) => {
              for (const s of [-1, 1])
                cloth(t, [
                  [v(0, y - r * 0.3, 0), v(0, y + r * 0.3, 0)],
                  [v(s * r * 2.6, y - r * 0.75, 0), v(s * r * 2.6, y + r * 0.75, 0)],
                ]);
            },
            { clear: true, glow: 0.3, casts: false },
          ),
        );
        m.lamp([0, y - 0.1, -0.3], 'bulb', 2.1, 7.5);
      },
    );
  },
});

/** The bed, on a turntable: breakfast in the east window, a nap in the west. */
export const turntable = piece({
  id: 'in_r213_5_bed',
  name: 'Bed that follows the sun',
  shelf: 'beds',
  zero: 'middle',
  solid: 'own',
  params: { r: size('How big', 1.25, 1, 1.6, 0.05), quilt: skin('sunflower', 'Quilt') },
  build(o, m) {
    const r = o.r;
    m.solidRound(0, 0, r, 0.6);
    m.part(
      'brass',
      (t) => {
        drum(t, 0, 0, 0, 0.07, r + 0.12, 28, 0.02);
      },
      shiny,
    );
    m.part(
      'ink',
      (t) => around(16, (c, s) => ball(t, c * (r + 0.05), 0.08, s * (r + 0.05), 0.03, 1, 6, 3)),
      satin,
    );
    // Round it, the hours of the day: a sun, a high sun, a low one, a moon.
    m.toy(
      {
        name: 'round bed',
        kind: 'once',
        secs: 8,
        sound: 'whirr',
        says: [
          'Next stop: the south window.',
          'Follows the sun. Gets to breakfast first.',
          'Hold on to your pillow. It’s a slow one.',
        ],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.125 }, () => {
          m.part('navy', (t) => drum(t, 0, 0, 0.09, 0.4, r, 28, 0.06), satin);
          m.part('gold', (t) => around(12, (c, s) => ball(t, c * r, 0.25, s * r, 0.045, 1, 7, 4)), shiny);
          m.at({ at: [0, 0, r * 0.9] }, () =>
            bedding(m, 1.55, 1.95, 0.38, o.quilt, { kind: 'dots', c2: 'snow', two: true }),
          );
          // The headboard is the sun coming up.
          m.at({ at: [0, 0.38, r * 0.96] }, () => {
            m.part(
              'tomato',
              (t) => {
                for (let i = 0; i < 9; i++) {
                  const a = 0.2 + (i / 8) * 2.74;
                  board(
                    t,
                    [
                      p(cos(a - 0.09) * 0.62, sin(a - 0.09) * 0.62),
                      p(cos(a) * 0.98, sin(a) * 0.98),
                      p(cos(a + 0.09) * 0.62, sin(a + 0.09) * 0.62),
                    ],
                    -0.03,
                    0.05,
                  );
                }
              },
              satin,
            );
            m.part(
              'marigold',
              (t) => {
                const q = Array.from({ length: 15 }, (_, i) =>
                  p(cos((i / 14) * 3.14159) * 0.66, sin((i / 14) * 3.14159) * 0.66),
                );
                board(t, q, -0.05, 0.07);
              },
              satin,
            );
          });
        }),
    );
  },
});

/** A moth in evening dress, at the glass. She would never come in without being asked. */
export const moth = piece({
  id: 'in_r213_5_moth',
  name: 'Moth in evening dress',
  shelf: 'pets',
  zero: 'wall',
  params: { skin: skin('oat', 'Wings'), hat: skin('ink', 'Hat'), s: size('How big', 1, 0.5, 2, 0.1) },
  build(o, m) {
    m.toy(
      {
        name: 'moth',
        kind: 'once',
        secs: 2.6,
        sound: 'tap',
        says: [
          'Tap, tap. “Is this the ball?”',
          'She’s only looking, thank you.',
          'They do admire a good lamp.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.07, 0], every: 1.3 }, () =>
          m.at({ at: [0, 0, -0.08], scale: o.s }, () => {
            for (const s of [-1, 1])
              m.move(
                { k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.45, every: 0.28, phase: s > 0 ? 0 : 0.5 },
                () => {
                  m.part(
                    o.skin,
                    (t) => {
                      leaf(
                        t,
                        [v(s * 0.02, 0.04, 0), v(s * 0.17, 0.17, 0.01), v(s * 0.33, 0.24, 0.0)],
                        0.24,
                        [0, 1, 0],
                      );
                      leaf(
                        t,
                        [v(s * 0.02, 0, 0), v(s * 0.13, -0.07, 0.01), v(s * 0.23, -0.16, 0)],
                        0.17,
                        [0, 1, 0],
                      );
                    },
                    matt,
                  );
                  m.part(
                    'plum',
                    (t) => {
                      ball(t, s * 0.2, 0.165, -0.015, 0.034, 1, 7, 4);
                      ball(t, s * 0.13, -0.08, -0.015, 0.024, 1, 6, 3);
                    },
                    matt,
                  );
                },
              );
            m.part(
              'ink',
              (t) => {
                ball(t, 0, -0.02, -0.02, 0.055, 1.9, 10, 7);
              },
              satin,
            );
            m.part(
              'snow',
              (t) => {
                board(t, [p(0.032, 0.055), p(-0.032, 0.055), p(0, -0.05)], -0.085, 0.02);
              },
              matt,
            );
            m.part(
              'tomato',
              (t) => {
                for (const s of [-1, 1])
                  board(t, [p(0, 0.05), p(s * 0.035, 0.07), p(s * 0.035, 0.03)], -0.095, 0.012);
              },
              satin,
            );
            m.part('butter', (t) => ball(t, 0, 0.125, -0.02, 0.055, 1, 9, 6), matt);
            eyes(m, 0.022, 0.13, -0.075, 0.017);
            m.part(
              o.hat,
              (t) => {
                drum(t, 0, -0.015, 0.165, 0.173, 0.062, 10, 0.003);
                drum(t, 0, -0.015, 0.17, 0.245, 0.04, 10, 0.006);
              },
              satin,
            );
            m.part(
              'butter',
              (t) => {
                for (const s of [-1, 1])
                  pipe(
                    t,
                    bend([s * 0.03, 0.17, -0.03], [s * 0.08, 0.24, -0.05], [s * 0.11, 0.21, -0.07], 4),
                    0.006,
                    4,
                  );
              },
              matt,
            );
          }),
        ),
    );
  },
});

/** Under the windows, all the way round, a cushioned bench; on it, whatever one needs for looking at a town. */
export const bench = piece({
  id: 'in_r213_5_bench',
  name: 'Window bench',
  shelf: 'seats',
  zero: 'back',
  params: { w: size('Width', 2.3, 1, 4, 0.1), skin: skin('tomato', 'Cushion') },
  build(o, m) {
    const w = o.w / 2;
    m.part(
      'wood',
      (t) => {
        soft(t, -w, w, 0, 0.36, -0.5, -0.02, 0.03);
      },
      { gloss: 0.4 },
    );
    m.part(
      'wood-',
      (t) => {
        const n = Math.round(o.w / 0.6);
        for (let i = 0; i < n; i++)
          soft(
            t,
            -w + 0.06 + (i * (o.w - 0.06)) / n,
            -w + ((i + 1) * (o.w - 0.06)) / n,
            0.07,
            0.3,
            -0.512,
            -0.48,
            0.01,
          );
      },
      { gloss: 0.3 },
    );
    m.part(o.skin, (t) => soft(t, -w + 0.02, w - 0.02, 0.35, 0.46, -0.52, -0.02, 0.05), matt);
    m.part(
      'snow',
      (t) => {
        soft(t, w - 0.45, w - 0.1, 0.45, 0.72, -0.24, -0.06, 0.06);
      },
      matt,
    );
    for (const x of [-0.35, 0.35]) m.place([x * o.w * 0.6, 0.45, -0.3], 'watch', 'sit');
  },
});

/** Where the sun is, painted on the floor, for whoever sets the bed. */
export const compass = piece({
  id: 'in_r213_5_floor',
  name: 'Compass on the floor',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: { r: size('How big', 2.5, 1, 4, 0.1) },
  build(o, m) {
    const r = o.r;
    m.part('navy', (t) => disc(t, 0, 0.008, 0, r, 32), flat);
    m.part('floor', (t) => disc(t, 0, 0.012, 0, r - 0.09, 32), flat);
    for (const [q, c] of [
      [0, 'sunflower'],
      [1, 'tomato'],
    ] as const)
      m.part(
        c,
        (t) =>
          around(
            4,
            (cx, sx) => {
              const [bx, bz] = [cx * r * 0.5, sx * r * 0.5];
              const tip: V3 = [cx * (r - 0.16), 0.016, sx * (r - 0.16)];
              cloth(t, [
                [tip, tip],
                [v(bx - sx * 0.24, 0.016, bz + cx * 0.24), v(bx + sx * 0.24, 0.016, bz - cx * 0.24)],
              ]);
            },
            q * 0.7854,
          ),
        flat,
      );
  },
});

/** Eight-sided lantern: they live in the light, and draw the curtains only for the moths' sake. */
const room: RoomRecipe = {
  v: 1,
  id: 'R213-5',
  name: 'Eight-sided lantern',
  w: 8.2,
  d: 8.2,
  h: 3.5,
  shape: 'eight',
  floor: 'boards',
  paper: 'half',
  paint: {
    wall: 'verdigris',
    wall2: 'navy',
    floor: 'larch',
    floor2: 'birch',
    trim: 'brass',
    wood: 'oak',
    one: 'tomato',
    two: 'tomato',
    three: 'sunflower',
  },
  openings: [
    { kind: 'door', wall: 0, along: 0, w: 1.1, h: 2.3, top: 'arch', c: 'navy' },
    ...[2, 3, 4, 5, 6].map((wall) => ({
      kind: 'window' as const,
      wall,
      along: 0,
      w: 2.3,
      h: 2.1,
      up: 1.05,
      top: 'arch' as const,
      bars: 'middle' as const,
      c: 'brass',
    })),
    { kind: 'window', wall: 1, along: 0, w: 2, h: 1.6, up: 1.05 },
    { kind: 'window', wall: 7, along: 0, w: 2, h: 1.6, up: 1.05 },
  ],
  pieces: [
    { p: 'in_r213_5_floor', at: [0, 0, 0.55], o: { r: 2.35 } },
    { p: 'in_r213_5_bed', at: [0, 0, 0.75], o: { r: 1.25 } },
    { p: 'in_r213_5_light', at: [0, 0, 0.75], o: { y: 3.05, r: 0.42 } },
    { p: 'in_r213_5_bench', wall: [4, 0], o: { w: 2.6 } },
    { p: 'in_r213_5_bench', wall: [3, 0], o: { w: 2.6 } },
    { p: 'in_telescope', at: [1.5, 0, 2.95], deg: 205, o: { s: 0.95 } },
    { p: 'in_counter', wall: [6, 0], o: { w: 1.8, skin: 'one', has: 'both' } },
    { p: 'in_shelf', wall: [5, 0.95, 0.6], o: { w: 0.7, of: 'jars', n: 1 } },
    { p: 'in_r213_5_moth', wall: [4, 0.42, 2.25], o: { s: 1.35, skin: 'oat' } },
    { p: 'in_r213_5_moth', wall: [5, -0.35, 1.95], o: { s: 1.2, skin: 'lavender', hat: 'plum' } },
    { p: 'in_r213_5_moth', wall: [3, -0.3, 2.0], o: { s: 1.2, skin: 'butter' } },
    { p: 'in_r213_5_moth', wall: [6, 0.4, 2.3], o: { s: 1.0, skin: 'blush', hat: 'navy' } },
    { nook: 'table', at: [2.1, 0, -1.65] },
    { nook: 'bed', wall: [2, 0.35] },
    { nook: 'fond', at: [-0.95, 0, -1.9], deg: 15 },
    { nook: 'pet', at: [0.6, 0, -1.55], deg: 10 },
    { nook: 'small', wall: [2, -0.95] },
    { p: 'in_doormat', at: [0, 0, -3.7] },
  ],
};
export default room;
