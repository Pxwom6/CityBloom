import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import { ball, bend, cos, drum, facing, lathe, p, pipe, sin, soft, v } from '../../../../inside/shapes';
import { around, flat, matt, satin, shiny } from './_tower';

/** A stack of thin slabs, each turned a little further than the one below: how everything is made in this house. */
export const twist = piece({
  id: 'in_r223_twist',
  name: 'Twisted column',
  shelf: 'show',
  zero: 'middle',
  solid: 'round',
  params: {
    h: size('How tall', 3.2, 0.5, 5, 0.1),
    w: size('How wide', 0.62, 0.2, 1.6, 0.02),
    turn: size('How far it turns', 110, 0, 360, 5),
    n: count('Slabs', 14, 3, 24),
    skin: skin('snow'),
    b: skin('lagoon', 'Between'),
  },
  build(o, m) {
    const dy = o.h / o.n;
    for (let i = 0; i < o.n; i++)
      m.at({ at: [0, i * dy, 0], deg: (i * o.turn) / o.n }, () => {
        m.part(
          o.skin,
          (t) => soft(t, -o.w / 2, o.w / 2, dy * 0.38, dy, -o.w / 2, o.w / 2, Math.min(0.03, dy * 0.2)),
          satin,
        );
        m.part(o.b, (t) => soft(t, -o.w * 0.4, o.w * 0.4, 0, dy * 0.42, -o.w * 0.4, o.w * 0.4, 0.01), matt);
      });
  },
});

/** The top, that somebody set spinning when they moved in. */
export const top = piece({
  id: 'in_r223_top',
  name: 'Top that hasn’t stopped',
  shelf: 'fun',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1, 0.5, 2, 0.05), a: skin('tomato'), b: skin('sunflower', 'Stripe') },
  build: (o, m) =>
    m.at({ scale: o.s }, () => {
      // It has worn a small dip, with rings round it, in the floor.
      m.part(
        'snow',
        (t) => {
          for (const r of [0.3, 0.46, 0.62])
            pipe(
              t,
              Array.from({ length: 25 }, (_, i) => v(cos(i * 0.2618) * r, 0.012, sin(i * 0.2618) * r)),
              0.012,
              4,
            );
        },
        flat,
      );
      m.toy(
        {
          name: 'spinning top',
          on: true,
          sound: 'hum',
          says: [
            'It’s been going since we moved in. Don’t breathe on it.',
            'Round, round, round, round, round.',
            'If it stops, it’s bedtime. It hasn’t stopped.',
          ],
        },
        () =>
          m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.16 }, () =>
            m.at({ at: [0.05, 0, 0], tip: 7 }, () =>
              m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 1.6 }, () => {
                m.part(
                  o.a,
                  (t) => lathe(t, [p(0, 0), p(0.03, 0.02), p(0.1, 0.18), p(0.34, 0.42), p(0.38, 0.52)], 20),
                  shiny,
                );
                m.part(o.b, (t) => lathe(t, [p(0.38, 0.52), p(0.385, 0.56), p(0.36, 0.62)], 20), shiny);
                m.part(
                  'lagoon',
                  (t) =>
                    lathe(
                      t,
                      [
                        p(0.36, 0.62),
                        p(0.24, 0.72),
                        p(0.1, 0.78),
                        p(0.045, 0.84),
                        p(0.04, 1.05),
                        p(0.07, 1.08),
                        p(0.07, 1.13),
                        p(0, 1.15),
                      ],
                      20,
                    ),
                  shiny,
                );
                m.part(
                  'snow',
                  (t) => around(8, (c, s) => ball(t, c * 0.31, 0.655, s * 0.31, 0.038, 0.7, 7, 4)),
                  satin,
                );
                m.part(
                  o.b,
                  (t) =>
                    around(6, (c, s) =>
                      pipe(
                        t,
                        [v(c * 0.115, 0.195, s * 0.115), v(c * 0.335, 0.41, s * 0.335)],
                        [0.012, 0.028],
                        4,
                      ),
                    ),
                  flat,
                );
              }),
            ),
          ),
      );
    }),
});

/** The dog: three times round, and then down. Every time. */
export const dog = piece({
  id: 'in_r223_dog',
  name: 'Dog who goes round three times',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: { skin: skin('oak'), bed: skin('three', 'His cushion') },
  build(o, m) {
    m.part(
      o.bed,
      (t) => {
        pipe(
          t,
          Array.from({ length: 25 }, (_, i) => v(cos(i * 0.2618) * 0.52, 0.11, sin(i * 0.2618) * 0.52)),
          0.11,
          7,
        );
      },
      matt,
    );
    m.part('cream', (t) => drum(t, 0, 0, 0, 0.12, 0.48, 18, 0.03), matt);
    m.toy(
      {
        name: 'dog',
        kind: 'once',
        secs: 6,
        sound: 'woof',
        says: [
          'One… two… three… flump.',
          'He learnt it from the building.',
          'If he does four, it’s going to rain.',
        ],
      },
      () =>
        m.move({ k: 'spin', axis: [0, 1, 0], at: [0, 0, 0], rate: 0.5 }, () =>
          m.move({ k: 'bob', way: [0, 0.07, 0], every: 0.5 }, () =>
            m.at({ at: [0, 0.12, 0], scale: 1.05 }, () => {
              // Curled up: a round of dog, nose to tail.
              m.part(
                o.skin,
                (t) => {
                  const n = 9;
                  pipe(
                    t,
                    Array.from({ length: n }, (_, i) => {
                      const a = -0.5 + (i / (n - 1)) * 4.4;
                      return v(cos(a) * 0.22, 0.14, sin(a) * 0.22);
                    }),
                    [0.09, 0.14, 0.16, 0.165, 0.165, 0.16, 0.15, 0.12, 0.08],
                    10,
                  );
                  pipe(
                    t,
                    [v(cos(-0.5) * 0.24, 0.12, sin(-0.5) * 0.24), v(0.05, 0.1, -0.3), v(-0.09, 0.12, -0.3)],
                    [0.06, 0.045, 0.02],
                    6,
                  );
                },
                matt,
              );
              m.at({ at: [-0.14, 0.17, -0.21], deg: -20 }, () => {
                m.part(
                  o.skin,
                  (t) => {
                    ball(t, 0, 0.06, 0, 0.115, 0.95, 11, 7);
                    pipe(t, [v(0, 0.04, -0.07), v(0, 0.02, -0.17)], [0.065, 0.05], 8);
                  },
                  matt,
                );
                m.part(
                  'choc',
                  (t) => {
                    for (const s of [-1, 1])
                      pipe(
                        t,
                        [v(s * 0.09, 0.12, 0), v(s * 0.15, 0.04, -0.01), v(s * 0.14, -0.05, -0.02)],
                        [0.035, 0.05, 0.03],
                        6,
                      );
                  },
                  matt,
                );
                m.part(
                  'ink',
                  (t) => {
                    ball(t, 0, 0.04, -0.215, 0.026, 0.8, 7, 4);
                    for (const s of [-1, 1])
                      pipe(
                        t,
                        bend(
                          [s * 0.07, 0.085, -0.09],
                          [s * 0.045, 0.07, -0.11],
                          [s * 0.025, 0.085, -0.108],
                          4,
                        ),
                        0.007,
                        4,
                      );
                  },
                  shiny,
                );
              });
              m.part(
                'tomato',
                (t) =>
                  pipe(t, [v(-0.09, 0.09, -0.17), v(-0.05, 0.22, -0.13), v(-0.02, 0.27, -0.12)], 0.022, 5),
                satin,
              );
            }),
          ),
        ),
    );
  },
});

/** The table: each of its boards a few degrees round from the last, and the plates have to guess. */
export const table = piece({
  id: 'in_r223_table',
  name: 'Table, a bit further round',
  shelf: 'tables',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 0.95, 0.6, 1.6, 0.05), top: skin('snow'), foot: skin('two') },
  build(o, m) {
    const n = 6;
    for (let i = 0; i < n; i++)
      m.at({ at: [0, i * 0.115, 0], deg: i * 11 }, () =>
        m.part(
          i % 2 ? 'snow' : o.foot,
          (t) => {
            const w = 0.2 - 0.025 * Math.min(i, n - 1 - i);
            soft(t, -w, w, 0, 0.115, -w, w, 0.015);
          },
          satin,
        ),
      );
    m.at({ at: [0, 0.69, 0], deg: 72 }, () =>
      m.part(o.top, (t) => soft(t, -o.s / 2, o.s / 2, 0, 0.06, -o.s / 2, o.s / 2, 0.025), shiny),
    );
    m.at({ at: [0, 0.75, 0], deg: 90 }, () =>
      m.part(o.foot, (t) => soft(t, -o.s * 0.36, o.s * 0.36, 0, 0.012, -o.s * 0.36, o.s * 0.36, 0.004), matt),
    );
    m.at({ at: [0.05, 0.76, 0] }, () => {
      m.toy(
        {
          name: 'teapot',
          on: true,
          sound: 'steam',
          says: ['Pass the — oh, it’s coming round.', 'Wait for it. Wait for it. Milk.'],
        },
        () =>
          m.move({ k: 'spin', axis: [0, 1, 0], at: [-0.05, 0, 0], rate: 0.05 }, () => {
            m.part(
              'one',
              (t) => {
                lathe(t, [p(0, 0), p(0.07, 0), p(0.1, 0.06), p(0.07, 0.13), p(0, 0.15)], 12);
                pipe(t, [v(0.08, 0.05, 0), v(0.17, 0.12, 0)], [0.024, 0.014], 6);
                pipe(t, bend([-0.08, 0.11, 0], [-0.18, 0.12, 0], [-0.08, 0.03, 0], 5), 0.012, 5);
              },
              shiny,
            );
            around(
              3,
              (c, s, i) =>
                m.part(
                  ['tomato', 'sunflower', 'leaf'][i]!,
                  (t) =>
                    lathe(
                      t,
                      [p(0, 0), p(0.03, 0), p(0.045, 0.06), p(0.038, 0.06), p(0, 0.02)],
                      10,
                      -0.05 + c * 0.27,
                      s * 0.27,
                    ),
                  shiny,
                ),
              0.9,
            );
          }),
      );
    });
  },
});

/** The rugs under it all: five of them, one on the other, each turned on. */
export const rugs = piece({
  id: 'in_r223_rug',
  name: 'Rugs, each turned a little',
  shelf: 'walls',
  zero: 'middle',
  solid: 'none',
  params: {
    s: size('How big', 3.4, 1, 6, 0.1),
    n: count('How many', 5, 2, 8),
    a: skin('lagoon'),
    b: skin('snow', 'Other'),
  },
  build(o, m) {
    for (let i = 0; i < o.n; i++) {
      const h = (o.s / 2) * (1 - i * (0.72 / o.n));
      m.at({ at: [0, 0.006 + i * 0.005, 0], deg: i * 9 }, () =>
        m.part(
          i % 2 ? o.b : [o.a, o.a, 'mint', o.a, 'sunflower'][i % 5]!,
          (t) => facing(t, [v(-h, 0, -h), v(h, 0, -h), v(h, 0, h), v(-h, 0, h)], [0, 1, 0]),
          flat,
        ),
      );
    }
  },
});

/** A bed with its mattress, sheet and quilt each a few degrees out of true. One gets used to it, at an angle. */
export const bed = piece({
  id: 'in_r223_bed',
  name: 'Bed, nearly straight',
  shelf: 'beds',
  zero: 'middle',
  solid: 'own',
  params: { quilt: skin('two', 'Quilt') },
  build(o, m) {
    m.solid(-0.85, 0.85, -1.05, 1.05, 0.7);
    const slab = (deg: number, c: string, y0: number, y1: number, w: number, l: number, r = 0.04) =>
      m.at({ deg }, () => m.part(c, (t) => soft(t, -w / 2, w / 2, y0, y1, -l / 2, l / 2, r), matt));
    slab(-9, 'birch', 0, 0.16, 1.72, 2.08, 0.03);
    slab(-5, 'two', 0.16, 0.24, 1.66, 2.02);
    slab(-1, 'snow', 0.24, 0.42, 1.62, 1.98, 0.06);
    m.at({ deg: 4 }, () => {
      for (const q of [0, 1])
        m.part(
          q ? 'snow' : o.quilt,
          (t) => {
            for (let i = q; i < 7; i += 2)
              soft(t, -0.84, 0.84, 0.32, 0.5, -1.02 + i * 0.19, -0.82 + i * 0.19, 0.05);
          },
          matt,
        );
    });
    m.at({ deg: 9 }, () => {
      m.part(
        'snow',
        (t) => {
          for (const x of [-0.38, 0.38]) soft(t, x - 0.29, x + 0.29, 0.4, 0.56, 0.52, 0.92, 0.07);
        },
        matt,
      );
    });
    // The headboard, a fan of planks.
    for (let i = 0; i < 5; i++)
      m.at({ at: [0, 0.2, 1.06 + i * 0.012], tip: (i - 2) * 4 }, () =>
        m.part(
          i % 2 ? 'snow' : 'two',
          (t) => soft(t, -0.86, 0.86, 0.36 + i * 0.13, 0.48 + i * 0.13, -0.03, 0.03, 0.02),
          satin,
        ),
      );
    for (const x of [-0.4, 0.4]) m.place([x, 0.42, 0], 'sleep', 'lie');
  },
});

/** Pictures that have gone on turning after the nail stopped. */
export const frames = piece({
  id: 'in_r223_frames',
  name: 'Picture that turned',
  shelf: 'walls',
  zero: 'wall',
  params: { s: size('How big', 0.85, 0.3, 1.6, 0.05), n: count('Frames', 4, 2, 6), a: skin('tomato') },
  build(o, m) {
    m.toy(
      {
        name: 'picture',
        kind: 'once',
        secs: 2.4,
        sound: 'creak',
        says: ['It’s straight. The house isn’t.', 'A bit to the left. No. A bit more. No.'],
      },
      () => {
        for (let i = 0; i < o.n; i++) {
          const h = (o.s / 2) * (1 - i * 0.2);
          m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 0, 0], by: 0.2 * (i + 1) * 0.5, every: 1.2 }, () =>
            m.at({ at: [0, 0, -0.02 - i * 0.018], tip: i * 13 }, () =>
              m.part(
                [o.a, 'snow', 'lagoon', 'sunflower', 'snow', 'plum'][i]!,
                (t) => soft(t, -h, h, -h, h, -0.015, 0.015, 0.012),
                satin,
              ),
            ),
          );
        }
      },
    );
  },
});

/** A lamp of paper squares, turning as they go up. */
export const lamp = piece({
  id: 'in_r223_lamp',
  name: 'Twisted lamp',
  shelf: 'lights',
  zero: 'middle',
  solid: 'round',
  params: {
    h: size('How tall', 1.5, 0.5, 2.6, 0.1),
    w: size('How wide', 0.42, 0.2, 0.9, 0.02),
    skin: skin('bulb', 'Light'),
  },
  build(o, m) {
    const n = Math.round(o.h / 0.14);
    m.toy(
      {
        name: 'twisted lamp',
        sound: 'click',
        dusk: true,
        says: ['It isn’t broken. It’s dancing.', 'You turn it on by turning.'],
      },
      () => {
        for (let i = 0; i < n; i++)
          m.at({ at: [0, 0.08 + i * 0.14, 0], deg: i * 10 }, () => {
            const w = o.w * (0.5 - 0.02 * i * (10 / n) * 0.5);
            m.part(o.skin, (t) => soft(t, -w, w, 0.02, 0.128, -w, w, 0.012), { glow: 0.75, casts: false });
          });
        m.lamp([0, o.h * 0.7, -0.5], o.skin, 1.25, 5);
      },
    );
    for (let i = 0; i <= n; i++)
      m.at({ at: [0, 0.07 + i * 0.14, 0], deg: i * 10 - 5 }, () =>
        m.part(
          'birch',
          (t) => {
            const w = o.w * (0.53 - 0.02 * i * (10 / n) * 0.5);
            soft(t, -w, w, 0, 0.022, -w, w, 0.006);
          },
          { gloss: 0.4 },
        ),
      );
    m.part('birch', (t) => soft(t, -o.w * 0.56, o.w * 0.56, 0, 0.075, -o.w * 0.56, o.w * 0.56, 0.02), {
      gloss: 0.4,
    });
  },
});

/** Slow white twist: everything has turned a little, except the people, who have a slight lean. */
const room: RoomRecipe = {
  v: 1,
  id: 'R223',
  name: 'Slow white twist',
  w: 9.2,
  d: 6.6,
  h: 3.3,
  shape: 'cut',
  floor: 'boards',
  paper: 'plain',
  paint: {
    wall: 'periwinkle',
    floor: 'birch',
    floor2: 'cream',
    trim: 'snow',
    wood: 'birch',
    one: 'lagoon',
    two: 'coral',
    three: 'sunflower',
  },
  openings: [
    { kind: 'door', wall: 0, along: 0.3, w: 1.1, h: 2.3, c: 'coral' },
    { kind: 'window', wall: 0, along: 2.2, w: 1.3, h: 1.2 },
    { kind: 'window', wall: 3, along: -1.3, w: 1.5, h: 1.6, up: 1.05, bars: 'none' },
    { kind: 'window', wall: 3, along: 1.3, w: 1.5, h: 1.6, up: 1.05, bars: 'none' },
    { kind: 'window', wall: 5, along: 0.25, w: 1.5, h: 1.4, up: 1.15, bars: 'none' },
  ],
  pieces: [
    { p: 'in_r223_rug', at: [0.15, 0, 0.75], deg: 4, o: { s: 3.1, n: 5 } },
    { p: 'in_r223_top', at: [0.15, 0, 0.75], o: { s: 1.05 } },
    { p: 'in_r223_twist', at: [3.2, 0, 2.1], deg: 45, o: { h: 3.3, w: 0.62, turn: 130 } },
    { p: 'in_r223_twist', at: [-3.2, 0, 2.1], deg: 45, o: { h: 3.3, w: 0.62, turn: -130, b: 'coral' } },
    { p: 'in_r223_bed', at: [-1.45, 0, 2.05], deg: 14 },
    { p: 'in_sofa', at: [1.35, 0, 2.95], deg: -7, o: { w: 1.9, skin: 'lagoon', pillow: 'three' } },
    { p: 'in_r223_frames', wall: [3, 0, 2.0], o: { s: 0.75, n: 4 } },
    { p: 'in_r223_lamp', at: [-0.05, 0, 2.75], deg: 12, o: { h: 1.45 } },
    { p: 'in_r223_lamp', at: [-3.05, 0, -0.2], deg: 30, o: { h: 1.0, w: 0.5 } },
    { p: 'in_r223_table', at: [1.75, 0, 1.45], deg: 10, o: { s: 0.8 } },
    { p: 'in_r223_dog', at: [-1.65, 0, -0.55], deg: 25 },
    { p: 'in_counter', wall: [5, -1.0], o: { w: 1.7, skin: 'two', has: 'both' } },
    { nook: 'table', at: [2.35, 0, -1.55], deg: 9 },
    { p: 'in_pendant', at: [2.35, 0, -1.55], o: { kind: 'paper', drop: 1.5, skin: 'bulb', power: 1.2 } },
    { nook: 'bed', wall: [1, 0.55] },
    { nook: 'fond', at: [-1.1, 0, -2.1], deg: 18 },
    { p: 'in_doormat', at: [0.3, 0, -2.85], deg: 6 },
  ],
};
export default room;
