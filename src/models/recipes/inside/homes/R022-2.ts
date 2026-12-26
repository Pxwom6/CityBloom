import type { RoomRecipe, RoomUse } from '../../../../inside/recipe';
import { piece, size, skin } from '../../../../inside/furniture';
import {
  ball,
  bend,
  board,
  box,
  cos,
  facing,
  lathe,
  pipe,
  p,
  rad,
  round,
  sin,
  soft,
  v,
} from '../../../../inside/shapes';
import { legs } from '../../../kit/shelves/insideHome';
import { shiny, flat } from './_small';

/** The stairs: up from the left, up from the right, and they meet, which is as far as anybody has ever needed to go. */
export const stairs = piece({
  id: 'in_r022_2_stairs',
  name: 'Two matching stairs',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: {
    w: size('From end to end', 7, 5, 10, 0.1),
    h: size('How high', 1.25, 0.8, 1.8, 0.05),
    skin: skin('one', 'Carpet'),
  },
  build(o, m) {
    const [w, h, L, d] = [o.w / 2, o.h, 1.15, 1.05];
    const n = 7;
    const run = (w - L) / n;
    m.part(
      'snow',
      (t) => {
        // The landing, on an arch.
        soft(t, -L, L, h - 0.12, h - 0.012, -d - 0.05, 0, 0.02);
        for (const s of [-1, 1]) {
          soft(t, s * (L - 0.12) - 0.12, s * (L - 0.12) + 0.12, 0, h - 0.1, -d, -d + 0.24, 0.02);
          for (let i = 0; i < n; i++) {
            const x = w - (i + 0.5) * run;
            const y = ((i + 1) * h) / (n + 1);
            box(t, s * x - run / 2, s * x + run / 2, 0, y - 0.012, -d, 0, ['y-', 'z+']);
          }
        }
        for (let i = 0; i < 9; i++) {
          const [a, b] = [(i / 9) * Math.PI, ((i + 1) / 9) * Math.PI];
          const [r, y0] = [L - 0.24, h - 0.62];
          facing(
            t,
            [
              v(cos(a) * r, y0 + sin(a) * 0.5, -d + 0.02),
              v(cos(b) * r, y0 + sin(b) * 0.5, -d + 0.02),
              v(cos(b) * r, h - 0.1, -d + 0.02),
              v(cos(a) * r, h - 0.1, -d + 0.02),
            ],
            [0, 0, -1],
          );
        }
      },
      { gloss: 0.4 },
    );
    m.part(
      o.skin,
      (t) => {
        box(t, -L + 0.2, L - 0.2, h - 0.012, h, -d + 0.1, 0, ['y-', 'z+']);
        for (const s of [-1, 1])
          for (let i = 0; i < n; i++) {
            const x = w - (i + 0.5) * run;
            const y = ((i + 1) * h) / (n + 1);
            box(t, s * x - run / 2, s * x + run / 2, y - 0.012, y, -d + 0.2, -0.1, ['y-']);
            // (and down the front of each step)
            facing(
              t,
              [
                v(s * (x + run / 2 + 0.004), y - h / (n + 1), -d + 0.2),
                v(s * (x + run / 2 + 0.004), y - h / (n + 1), -0.1),
                v(s * (x + run / 2 + 0.004), y, -0.1),
                v(s * (x + run / 2 + 0.004), y, -d + 0.2),
              ],
              [s, 0, 0],
            );
          }
      },
      { gloss: 0 },
    );
    for (const s of [-1, 1]) {
      // (Their feet are at the ends, and they meet in the middle.)
      m.at({ at: [s * (w - (run * n) / 2), 0, -d / 2], deg: -s * 90 }, () =>
        m.step(-d / 2, d / 2, (-run * n) / 2, (run * n) / 2, 0.05, h),
      );
      m.at({ at: [0, 0, 0] }, () => {
        m.part(
          'walnut',
          (t) => {
            pipe(
              t,
              [
                v(s * (w - 0.1), 0.78, -d + 0.06),
                v(s * L, h + 0.72, -d + 0.06),
                v(s * 0.28, h + 0.72, -d + 0.06),
              ],
              0.032,
              7,
            );
            for (const [x, y] of [
              [w - 0.1, 0],
              [L, h],
            ] as const)
              ball(t, s * x, y + (y ? 0.8 : 0.86), -d + 0.06, 0.07, 1, 9, 5);
          },
          { gloss: 0.6 },
        );
        m.part(
          'snow',
          (t) => {
            pipe(t, [v(s * (w - 0.1), 0, -d + 0.06), v(s * (w - 0.1), 0.82, -d + 0.06)], 0.045, 7);
            pipe(t, [v(s * L, h - 0.02, -d + 0.06), v(s * L, h + 0.76, -d + 0.06)], 0.04, 7);
            for (let i = 0; i < n; i++) {
              const k = (i + 0.7) / n;
              const x = w - 0.1 + (L - w + 0.1) * k;
              pipe(
                t,
                [v(s * x, k * h * 0.96, -d + 0.06), v(s * x, 0.78 + (h - 0.06) * k, -d + 0.06)],
                0.017,
                5,
              );
            }
            for (const x of [0.3, 0.58, 0.86])
              pipe(t, [v(s * x, h - 0.01, -d + 0.06), v(s * x, h + 0.7, -d + 0.06)], 0.017, 5);
          },
          { gloss: 0.4 },
        );
      });
    }
    m.part('walnut', (t) => pipe(t, [v(-0.3, h + 0.72, -d + 0.06), v(0.3, h + 0.72, -d + 0.06)], 0.032, 7), {
      gloss: 0.6,
    });
    m.solid(-L, L, -d + 0.02, -d + 0.1, h + 0.75, h);
    m.step(-L, L, -d, 0, h);
    m.solid(-w + run * 3, -L + 0.24, -d, 0, h * 0.5);
    m.solid(L - 0.24, w - run * 3, -d, 0, h * 0.5);
  },
});

/** The doll's house, in the doll's house: this room, and in it, very small, a doll's house. */
export const small = piece({
  id: 'in_r022_2_house',
  name: 'Doll’s house',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('one', 'Walls') },
  build(o, m) {
    m.solid(-0.55, 0.55, -0.3, 0.32, 1.3);
    m.part(
      'walnut',
      (t) => {
        legs(t, 1.0, 0.56, 0.24);
        soft(t, -0.55, 0.55, 0.22, 0.28, -0.32, 0.32, 0.015);
      },
      { gloss: 0.5 },
    );
    const [w, y0, y1, z0, z1] = [0.44, 0.28, 0.86, -0.1, 0.24];
    m.part(
      o.skin,
      (t) => {
        box(t, -w, w, y0, y1, z1 - 0.02, z1);
        for (const s of [-1, 1]) box(t, s * w - 0.012, s * w + 0.012, y0, y1, z0, z1);
      },
      { gloss: 0.3 },
    );
    m.part(
      'snow',
      (t) => {
        for (const y of [y0, 0.56, y1 - 0.012]) box(t, -w, w, y, y + 0.014, z0, z1);
        box(t, -0.012, 0.012, y0, y1, z0, z1);
      },
      { gloss: 0.3 },
    );
    m.part(
      'navy',
      (t) => {
        for (const s of [-1, 1])
          facing(
            t,
            [
              v(-w - 0.05, y1, s < 0 ? z0 - 0.14 : z1 + 0.04),
              v(w + 0.05, y1, s < 0 ? z0 - 0.14 : z1 + 0.04),
              v(w - 0.08, y1 + 0.24, (z0 + z1) / 2 - 0.03),
              v(-w + 0.08, y1 + 0.24, (z0 + z1) / 2 - 0.03),
            ],
            [0, 1, s],
          );
        for (const s of [-1, 1])
          facing(
            t,
            [
              v(s * (w + 0.05), y1, z0 - 0.14),
              v(s * (w + 0.05), y1, z1 + 0.04),
              v(s * (w - 0.08), y1 + 0.24, (z0 + z1) / 2 - 0.03),
            ],
            [s, 1, 0],
          );
      },
      { gloss: 0.4 },
    );
    m.part('snow', (t) => {
      for (const s of [-1, 1])
        soft(t, s * 0.26 - 0.05, s * 0.26 + 0.05, y1 + 0.12, y1 + 0.36, 0.02, 0.12, 0.012);
    });
    m.toy(
      {
        name: 'doll’s house',
        kind: 'once',
        secs: 4.5,
        sound: 'creak',
        says: [
          'Two of everybody. And in the hall, a very small doll’s house.',
          'Don’t look too close. Somebody’s looking back.',
          'It’s us! It’s this! Wave!',
        ],
      },
      () => {
        // What's inside: two of everything.
        for (const s of [-1, 1]) {
          m.part('three', (t) => {
            soft(t, s * 0.22 - 0.1, s * 0.22 + 0.1, 0.295, 0.35, 0.06, 0.2, 0.015);
            soft(t, s * 0.22 - 0.1, s * 0.22 + 0.1, 0.34, 0.42, 0.15, 0.2, 0.015);
            soft(t, s * 0.24 - 0.12, s * 0.24 + 0.12, 0.575, 0.63, 0.02, 0.2, 0.015);
          });
          m.part('snow', (t) => soft(t, s * 0.33 - 0.035, s * 0.33 + 0.035, 0.625, 0.65, 0.05, 0.17, 0.01));
          m.part('butter', (t) => lathe(t, [p(0.045, 0.45), p(0.025, 0.5), p(0, 0.5)], 9, s * 0.37, 0.02), {
            glow: 1,
            casts: false,
          });
          m.part('walnut', (t) => {
            pipe(t, [v(s * 0.37, 0.295, 0.02), v(s * 0.37, 0.46, 0.02)], 0.006, 4);
            ball(t, s * 0.06, 0.335, 0.05, 0.03, 0.9, 7, 4);
            ball(t, s * 0.06, 0.375, 0.035, 0.022, 1, 7, 4);
          });
        }
        m.lamp([0, 0.6, -0.5], 'bulb', 0.7, 2.4);
        // Its front, in two halves.
        for (const s of [-1, 1])
          m.move({ k: 'open', axis: [0, 1, 0], at: [s * w, 0, z0], by: s * 2, time: 0.7 }, () => {
            m.part(
              o.skin,
              (t) =>
                soft(
                  t,
                  s > 0 ? 0.004 : -w - 0.01,
                  s > 0 ? w + 0.01 : -0.004,
                  y0,
                  y1,
                  z0 - 0.04,
                  z0 - 0.006,
                  0.006,
                ),
              { gloss: 0.3 },
            );
            m.part('snow', (t) => {
              for (const [x, y] of [
                [0.14, 0.62],
                [0.32, 0.62],
                [0.3, 0.36],
              ] as const)
                soft(t, s * x - 0.055, s * x + 0.055, y, y + 0.16, z0 - 0.052, z0 - 0.036, 0.005);
              soft(
                t,
                s > 0 ? 0.0 : -0.1,
                s > 0 ? 0.1 : 0,
                y0 + 0.24,
                y0 + 0.27,
                z0 - 0.09,
                z0 - 0.036,
                0.005,
              );
            });
            m.part(
              'navy',
              (t) => {
                for (const [x, y] of [
                  [0.14, 0.62],
                  [0.32, 0.62],
                  [0.3, 0.36],
                ] as const)
                  box(t, s * x - 0.04, s * x + 0.04, y + 0.015, y + 0.145, z0 - 0.056, z0 - 0.05);
                box(
                  t,
                  s > 0 ? 0.002 : -0.065,
                  s > 0 ? 0.065 : -0.002,
                  y0 + 0.01,
                  y0 + 0.23,
                  z0 - 0.052,
                  z0 - 0.036,
                );
              },
              { gloss: 0.7 },
            );
          });
      },
    );
  },
});

/** Two pictures of the same thing. One of them is not straight. It is always one of them. */
export const pair = piece({
  id: 'in_r022_2_pictures',
  name: 'Two pictures, one crooked',
  shelf: 'fun',
  zero: 'wall',
  solid: 'none',
  params: { apart: size('How far apart', 4.4, 1, 8, 0.1), s: size('How big', 0.8, 0.4, 1.4, 0.05) },
  build(o, m) {
    const w = o.s * 0.8;
    m.toy(
      {
        name: 'crooked picture',
        sound: 'squeak',
        says: [
          'There. Perfect. …Oh.',
          'That’s better. That’s worse.',
          'It’s the left one. It was the right one.',
          'Leave it. LEAVE it.',
        ],
      },
      () => {
        for (const s of [-1, 1])
          m.move(
            { k: 'open', axis: [0, 0, 1], at: [(s * o.apart) / 2, o.s * 0.5, 0], by: s * 0.24, time: 0.35 },
            () =>
              m.at({ at: [(s * o.apart) / 2, o.s * 0.5, 0], tip: s < 0 ? 14 : 0 }, () => {
                m.part(
                  'brass',
                  (t) => {
                    for (const e of [-1, 1]) {
                      soft(
                        t,
                        e * (w / 2 + 0.03) - 0.035,
                        e * (w / 2 + 0.03) + 0.035,
                        -o.s - 0.065,
                        0.065,
                        -0.06,
                        0,
                        0.012,
                      );
                      soft(
                        t,
                        -w / 2 - 0.065,
                        w / 2 + 0.065,
                        e > 0 ? 0 : -o.s - 0.065,
                        e > 0 ? 0.065 : -o.s,
                        -0.06,
                        0,
                        0.012,
                      );
                    }
                    pipe(
                      t,
                      [v(-w * 0.35, 0.05, -0.02), v(0, 0.24, -0.02), v(w * 0.35, 0.05, -0.02)],
                      0.006,
                      3,
                    );
                  },
                  shiny,
                );
                m.part('lagoon', (t) => box(t, -w / 2, w / 2, -o.s, 0, -0.02, 0, ['z+']), flat);
                // Great-Aunt, or her twin.
                m.part(
                  'plum',
                  (t) =>
                    board(
                      t,
                      round(16, w * 0.4, 0, -o.s * 0.98, 0.95).filter(([, y]) => y > -o.s),
                      -0.03,
                      0.008,
                    ),
                  flat,
                );
                m.part(
                  'shell',
                  (t) => board(t, round(16, w * 0.21, 0, -o.s * 0.46, 1.12), -0.036, 0.008),
                  flat,
                );
                m.part(
                  'snow',
                  (t) => {
                    for (let i = 0; i < 7; i++)
                      board(
                        t,
                        round(
                          9,
                          w * 0.105,
                          cos(rad(-10 + i * 33.3)) * w * 0.22,
                          -o.s * 0.42 + sin(rad(-10 + i * 33.3)) * w * 0.25,
                        ),
                        -0.04,
                        0.006,
                      );
                    for (const e of [-1, 1]) ball(t, e * w * 0.1, -o.s * 0.71, -0.04, 0.012, 1, 5, 3);
                  },
                  flat,
                );
                m.part(
                  'ink',
                  (t) => {
                    for (const e of [-1, 1])
                      board(t, round(6, w * 0.024, e * w * 0.075, -o.s * 0.44), -0.044, 0.004);
                    pipe(
                      t,
                      bend(
                        [-w * 0.06, -o.s * 0.54, -0.044],
                        [0, -o.s * 0.58, -0.044],
                        [w * 0.06, -o.s * 0.54, -0.044],
                        4,
                      ),
                      0.005,
                      3,
                    );
                  },
                  flat,
                );
              }),
          );
      },
    );
  },
});

/** Everything on the left again on the right, the other way about. */
const twice = (u: RoomUse): RoomUse[] => {
  const q: RoomUse = { ...u, flip: !u.flip };
  if (u.at) {
    q.at = [-u.at[0], u.at[1], u.at[2]];
    q.deg = -(u.deg ?? 0);
  }
  if (u.wall)
    q.wall = [
      u.wall[0] === 'left' ? 'right' : u.wall[0],
      -u.wall[1],
      ...(u.wall[2] === undefined ? [] : [u.wall[2]]),
    ] as NonNullable<RoomUse['wall']>;
  return [u, q];
};

/** The perfect doll's house: two of everything, and please don't touch. */
const room: RoomRecipe = {
  v: 1,
  id: 'R022-2',
  name: 'Perfect doll’s house',
  w: 9,
  d: 6.2,
  h: 3.2,
  yaw: 0.06,
  floor: 'check',
  paper: 'stripes',
  paint: { floor: 'cream2', floor2: 'icing', wood: 'walnut', wall: 'blush', trim: 'snow' },
  openings: [
    { kind: 'door', wall: 'front', along: 0, w: 1.4, h: 2.3, c: 'navy' },
    { kind: 'window', wall: 'front', along: 2.6, w: 1.25, h: 1.7 },
    { kind: 'window', wall: 'front', along: -2.6, w: 1.25, h: 1.7 },
    { kind: 'window', wall: 'back', along: 0, w: 1.2, h: 1.35, up: 1.65, top: 'arch', c: 'snow' },
    { kind: 'window', wall: 'left', along: 0, w: 1.1, h: 1.6, up: 1 },
    { kind: 'window', wall: 'right', along: 0, w: 1.1, h: 1.6, up: 1 },
  ],
  pieces: [
    { p: 'in_r022_2_stairs', wall: ['back', 0], o: { w: 7, h: 1.25 } },
    { p: 'in_r022_2_house', at: [0, 0, 1.75] },
    { p: 'in_r022_2_pictures', wall: ['back', 0, 2.2], o: { apart: 3.6, s: 0.8 } },
    ...twice({ p: 'in_clock', wall: ['back', -3.6, 2.2], o: { r: 0.24, skin: 'navy' } }),
    ...twice({ p: 'in_sofa', at: [1.95, 0, 1.75], o: { w: 1.6, skin: 'two', pillow: 'one' } }),
    ...twice({ p: 'in_floor_lamp', at: [3.15, 0, 1.45], o: { skin: 'one' } }),
    ...twice({
      p: 'in_dog',
      at: [0.82, 0, 0.95],
      deg: -14,
      o: { pose: 'sitting', skin: 'snow', spots: true },
    }),
    ...twice({ p: 'in_plant', at: [4.05, 0, 2.6], o: { h: 1.1, kind: 9 } }),
    ...twice({ p: 'in_counter', wall: ['left', 0], o: { w: 1.8, skin: 'one', has: 'both' } }),
    { nook: 'fond', at: [0, 0, -0.5] },
    { p: 'in_rug', at: [0, 0, 0.5], o: { w: 2.6, d: 1.5, kind: 'border', a: 'navy', b: 'cream2' } },
    { p: 'in_table', at: [1.75, 0, -1], o: { w: 1.2, d: 0.8, laid: 'tea', places: 4, cloth: true } },
    { p: 'in_table', at: [-1.75, 0, -1], o: { w: 1.2, d: 0.8, laid: 'tea', places: 4, cloth: true } },
    ...twice({ p: 'in_chair', at: [1.45, 0, -0.42], o: { skin: 'snow', seat: 'two', back: 'heart' } }),
    ...twice({ p: 'in_chair', at: [2.05, 0, -0.42], o: { skin: 'snow', seat: 'two', back: 'heart' } }),
    ...twice({
      p: 'in_chair',
      at: [1.45, 0, -1.6],
      deg: 180,
      o: { skin: 'snow', seat: 'two', back: 'heart' },
    }),
    ...twice({
      p: 'in_chair',
      at: [2.05, 0, -1.6],
      deg: 180,
      o: { skin: 'snow', seat: 'two', back: 'heart' },
    }),
    { nook: 'bed', wall: ['left', -2.05] },
    {
      p: 'in_bed',
      wall: ['right', 2.05],
      o: { w: 1, l: 1.6, quilt: 'three', pattern: 'dots', head: 'round' },
    },
  ],
};
export default room;
