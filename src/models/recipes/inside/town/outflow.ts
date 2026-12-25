import { boots, cup } from '../../../kit/shelves/insideHome';
import { good } from '../../../kit/shelves/insideGoods';
import { count, piece, size, skin } from '../../../../inside/furniture';
import { speck } from '../../../../inside/shell';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  cos,
  drum,
  facing,
  lathe,
  p,
  pipe,
  sin,
  v,
  type Tris,
  type V3,
} from '../../../../inside/shapes';
import { TAU, around, bx, disc, egg, eyes, flat, frog, half, plate, ring, rod, shiny, warp } from './_town';

/** The outflow: the caretaker's room under the bath. The plug has a chain on it. Nobody is to pull it. */

/** A drop, with its point up, as drops are drawn. */
const drop = (t: Tris, x: number, y: number, z: number, r: number): void =>
  warp(
    t,
    (q) => lathe(q, [p(0, -r), p(r * 0.7, -r * 0.7), p(r, 0), p(r * 0.62, r * 0.85), p(0, r * 2.3)], 8),
    (a, b, c) => v(a + x, b + y, c + z),
  );

/** The bath, from underneath: two golden feet, the white belly of it, and a plug on a chain. */
export const bath = piece({
  id: 'in_outflow_bath',
  name: 'Under the giant bath',
  shelf: 'show',
  zero: 'back',
  solid: 'own',
  params: { w: size('Width', 7.6, 4, 11, 0.1), h: size('Height', 3.5, 2.8, 4.5, 0.1) },
  build(o, m) {
    const [w, h] = [o.w, o.h];
    // The belly: half an egg lying across the back of the room, cut off by wall and ceiling.
    m.part(
      'snow',
      (t) =>
        warp(
          t,
          (q) => egg(q, 0, h + 0.35, 0, w / 2, 1.75, 2.35, 30, 18),
          (x, y, z) => v(x, Math.min(y, h - 0.02), Math.min(z, 0)),
        ),
      { gloss: 0.9 },
    );
    // Slime over the brim, that has got this far and stopped to think.
    m.part(
      'leaf',
      (t) => {
        for (const [x, l, r] of [
          [-w * 0.32, 0.9, 0.12],
          [-w * 0.27, 0.55, 0.09],
          [-w * 0.12, 0.35, 0.08],
          [w * 0.22, 0.45, 0.09],
          [w * 0.29, 1.05, 0.13],
          [w * 0.34, 0.6, 0.09],
        ] as const) {
          const e = Math.sqrt(Math.max(0.05, 1 - ((x * 2) / w) * ((x * 2) / w)));
          const [y0, z0] = [h + 0.05, -2.2 * e];
          pipe(
            t,
            [v(x, y0, z0), v(x, y0 - l * 0.6, z0 + 0.04), v(x, y0 - l, z0 + 0.13)],
            [r, r * 0.8, r * 0.95],
            8,
          );
          ball(t, x, y0 - l, z0 + 0.13, r * 1.12, 1.15, 9, 6);
        }
        warpRim(t, w, h);
      },
      { gloss: 1 },
    );
    // The feet. Solid gold, near enough, and one of them is ticklish.
    const foot = (s: number): void => {
      const [x, z] = [s * w * 0.36, -0.85];
      m.part(
        'gold',
        (t) => {
          pipe(
            t,
            [
              v(x - s * 0.62, h - 0.42, z + 0.12),
              v(x + s * 0.12, h - 1.5, z - 0.02),
              v(x + s * 0.06, 0.95, z + 0.1),
              v(x, 0.4, z),
            ],
            [0.55, 0.44, 0.27, 0.33],
            14,
          );
          egg(t, x, 0.27, z - 0.12, 0.42, 0.28, 0.45, 14, 8);
          for (const i of [-1, 0, 1])
            egg(t, x + i * 0.25, 0.17, z - 0.48 + Math.abs(i) * 0.07, 0.155, 0.17, 0.24, 11, 7);
          // Curls, like a lion's.
          for (const i of [-1, 1])
            pipe(
              t,
              Array.from({ length: 11 }, (_, k) =>
                v(
                  x + i * (0.12 + cos(k * 0.55) * (0.2 - k * 0.013)),
                  1.15 + sin(k * 0.55) * (0.2 - k * 0.013),
                  z - 0.2 - 0.02 * k * 0.2,
                ),
              ),
              0.045,
              6,
            );
        },
        shiny,
      );
      m.part(
        'cream2',
        (t) => {
          for (const i of [-1, 0, 1])
            lathe(t, [p(0.055, 0), p(0, 0.13)], 6, x + i * 0.25, z - 0.72 + Math.abs(i) * 0.07);
        },
        shiny,
      );
    };
    foot(-1);
    m.toy(
      {
        name: 'golden foot',
        kind: 'once',
        secs: 1.6,
        sound: 'squeak',
        says: ['Don’t. It’s ticklish, and there’s a full bath on top.'],
      },
      () => foot(1),
    );
    // The plughole, the plug, the chain, and what happens.
    const y = h - 1.36;
    m.part(
      'chrome',
      (t) => {
        drum(t, 0, -0.95, y - 0.12, y + 0.14, 0.3, 20, 0.03);
        pipe(
          t,
          Array.from({ length: 21 }, (_, i) =>
            v(cos((i / 20) * TAU) * 0.3, y - 0.1, -0.95 + sin((i / 20) * TAU) * 0.3),
          ),
          0.04,
          6,
        );
      },
      shiny,
    );
    m.toy(
      {
        name: 'chain nobody is to pull',
        kind: 'once',
        secs: 4,
        sound: 'glug',
        says: [
          'You pulled it. There’s a sign. There’s a SIGN.',
          'That’s somebody’s bath, that was.',
          'Glug. Now the ducks have to walk back up.',
        ],
      },
      () => {
        m.move({ k: 'open', way: [0, -0.32, 0] }, () => {
          m.part('ink', (t) => drum(t, 0, -0.95, y - 0.24, y - 0.12, 0.23, 18, 0.03), half);
          m.part(
            'chrome',
            (t) => {
              for (let i = 0; i < 9; i++)
                egg(
                  t,
                  i % 2 ? 0.012 : 0,
                  y - 0.32 - i * 0.085,
                  -0.95,
                  i % 2 ? 0.03 : 0.014,
                  0.05,
                  i % 2 ? 0.014 : 0.03,
                  6,
                  4,
                );
            },
            shiny,
          );
          m.part(
            'poppy',
            (t) => {
              pipe(
                t,
                Array.from({ length: 15 }, (_, i) =>
                  v(cos((i / 14) * TAU) * 0.11, y - 1.2 + sin((i / 14) * TAU) * 0.11, -0.95),
                ),
                0.028,
                6,
              );
            },
            shiny,
          );
        });
        m.move({ k: 'flicker', at: [0, 0.1, -0.95], by: 0.04, rate: 2.4 }, () => {
          m.part(
            'pool',
            (t) =>
              pipe(t, [v(0, y - 0.1, -0.95), v(0, 0.9, -0.95), v(0, 0.05, -0.95)], [0.2, 0.17, 0.26], 14),
            { gloss: 1, glow: 0.15 },
          );
          m.part(
            'snow',
            (t) =>
              around(10, 0.4, (x, z, _a, i) =>
                ball(t, x, 0.12 + (i % 2) * 0.06, z - 0.95, 0.12 + (i % 3) * 0.03, 0.85, 7, 4),
              ),
            { casts: false },
          );
        });
        m.move({ k: 'ride', way: [0, -(y - 0.5), 0], every: 2, phase: 0 }, () =>
          m.at({ at: [0.04, y - 0.3, -1.1], tip: 30, scale: 2 }, () => good(m, 'ducks', 0)),
        );
      },
    );
    // The drain below, and the notice.
    m.part(
      'gunmetal',
      (t) => {
        ring(t, 0, 0.012, -0.95, 0.4, 0.5, 22);
        for (let i = -2; i <= 2; i++)
          facing(
            t,
            [
              v(i * 0.15 - 0.03, 0.013, -1.33),
              v(i * 0.15 + 0.03, 0.013, -1.33),
              v(i * 0.15 + 0.03, 0.013, -0.57),
              v(i * 0.15 - 0.03, 0.013, -0.57),
            ],
            [0, 1, 0],
          );
      },
      { crease: 0, casts: false, gloss: 0.6 },
    );
    m.solid(-w * 0.36 - 0.42, -w * 0.36 + 0.42, -1.55, -0.3, 2);
    m.solid(w * 0.36 - 0.42, w * 0.36 + 0.42, -1.55, -0.3, 2);
  },
});
/** The skin of slime along the brim, where the ceiling cuts it off. */
function warpRim(t: number[], w: number, h: number): void {
  const at = (i: number): V3 => {
    const x = (i / 24 - 0.5) * w * 0.8;
    const e = Math.sqrt(1 - ((x * 2) / w) * ((x * 2) / w));
    return v(x, h - 0.05 - (speck(i, 4) > 0.6 ? 0.05 : 0), -2.27 * e);
  };
  pipe(
    t,
    Array.from({ length: 25 }, (_, i) => at(i)),
    0.09,
    6,
  );
}

/** DO NOT PULL. There is a picture as well, of what happened last time. */
export const notice = piece({
  id: 'in_outflow_notice',
  name: 'Do not pull',
  shelf: 'walls',
  zero: 'middle',
  solid: 'round',
  params: { skin: skin('sunflower') },
  build(o, m) {
    m.part(
      'larch',
      (t) => {
        rod(t, v(0, 0, 0.03), v(0, 1.4, 0.03), 0.035, 6);
        drum(t, 0, 0.03, 0, 0.05, 0.2, 14, 0.015);
      },
      half,
    );
    m.toy(
      {
        name: 'notice',
        kind: 'once',
        secs: 1,
        sound: 'squeak',
        says: ['DO NOT PULL. It’s quite clear. It’s got a duck on it.'],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 0, 1], at: [0, 1.4, 0], by: 0.1, every: 0.5 }, () => {
          m.part(o.skin, (t) => bx(t, 0, 0.92, -0.01, 0.62, 0.62, 0.04, 0.03), half);
          m.part(
            'ink',
            (t) => {
              // A chain, a hand, a wave with a duck on it.
              for (let i = 0; i < 4; i++) plate(t, -0.16, 1.44 - i * 0.065, -0.032, 0.022, 0.006, 8);
              bx(t, -0.16, 1.14, -0.036, 0.1, 0.09, 0.008, 0.02);
              pipe(
                t,
                [
                  v(-0.26, 1.0, -0.038),
                  v(-0.13, 1.05, -0.038),
                  v(0, 1.0, -0.038),
                  v(0.13, 1.05, -0.038),
                  v(0.26, 1.0, -0.038),
                ],
                0.013,
                4,
              );
              egg(t, 0.13, 1.14, -0.036, 0.075, 0.045, 0.008, 9, 4);
              plate(t, 0.18, 1.2, -0.032, 0.036, 0.008, 9);
            },
            flat,
          );
          m.part('poppy', (t) => rod(t, v(0.24, 1.48, -0.045), v(-0.24, 0.98, -0.045), 0.02, 5), flat);
        }),
    );
  },
});

/** Tea for two, under an umbrella, indoors. Plink. */
export const tea = piece({
  id: 'in_outflow_tea',
  name: 'Tea under an umbrella',
  shelf: 'tables',
  zero: 'middle',
  solid: 'own',
  params: { a: skin('one'), b: skin('snow'), h: size('Height', 2.05, 1.8, 2.8, 0.05) },
  build(o, m) {
    const h = o.h;
    m.part(
      'snow',
      (t) => {
        drum(t, 0, 0, 0.62, 0.68, 0.5, 22, 0.02);
        lathe(t, [p(0, 0), p(0.26, 0), p(0.24, 0.05), p(0.06, 0.12), p(0.05, 0.62), p(0, 0.62)], 14);
      },
      half,
    );
    m.part('gunmetal', (t) => rod(t, v(0, 0.6, 0), v(0, h + 0.12, 0), 0.024, 6), half);
    for (const [k, c] of [o.a, o.b].entries())
      m.part(
        c,
        (t) => {
          for (let i = k; i < 10; i += 2) {
            const [a, b] = [(i / 10) * TAU, ((i + 1) / 10) * TAU];
            const at = (q: number, r: number, y: number): V3 => v(cos(q) * r, y, sin(q) * r);
            for (const [r0, y0, r1, y1] of [
              [0, h + 0.1, 0.55, h],
              [0.55, h, 1.02, h - 0.24],
            ] as const) {
              facing(
                t,
                [at(a, r0, y0), at(b, r0, y0), at(b, r1, y1), at(a, r1, y1)],
                [cos((a + b) / 2) * 0.4, 1, sin((a + b) / 2) * 0.4],
              );
              facing(
                t,
                [at(a, r0, y0 - 0.015), at(b, r0, y0 - 0.015), at(b, r1, y1 - 0.015), at(a, r1, y1 - 0.015)],
                [0, -1, 0],
              );
            }
          }
        },
        { gloss: 0.5 },
      );
    m.at({ at: [0, 0, 0] }, () => {
      cup(m, 0.26, 0.69, -0.18, 'tomato', 'coffee');
      cup(m, -0.25, 0.69, 0.12, 'pool', 'coffee');
    });
    m.at({ at: [-0.18, 0.68, -0.24], scale: 1.6 }, () => good(m, 'biscuits', 0));
    m.toy(
      {
        name: 'umbrella',
        kind: 'once',
        secs: 2,
        sound: 'splash',
        says: ['Plink. That’s number nine’s cold tap.', 'It’s not raining. It’s bath night.'],
      },
      () => {
        m.part('poppy', (t) => ball(t, 0, h + 0.14, 0, 0.05, 1, 8, 5), shiny);
        for (let i = 0; i < 8; i++)
          m.move({ k: 'ride', way: [0, -1.5, 0], every: 1, phase: (i * 0.37) % 1 }, () =>
            m.part(
              'pool',
              (t) => drop(t, cos(i * 0.785) * 1.04, h - 0.32, sin(i * 0.785) * 1.04, 0.05),
              shiny,
            ),
          );
      },
    );
    // Always one drip.
    m.move(
      { k: 'ride', way: [0, -(h - 0.35), 0], every: 1.6, phase: 0 },
      () => m.part('pool', (t) => drop(t, 0.98, h - 0.34, -0.2, 0.048), shiny),
      false,
    );
    for (const [x, z, d] of [
      [0.78, 0.35, -115],
      [-0.8, 0.1, 100],
    ] as const) {
      m.part(
        'larch',
        (t) => {
          drum(t, x, z, 0.42, 0.48, 0.21, 14, 0.02);
          around(3, 0.15, (a, b) =>
            rod(t, v(x + a * 0.7, 0.43, z + b * 0.7), v(x + a * 1.3, 0, z + b * 1.3), 0.024, 5),
          );
        },
        half,
      );
      m.place([x, 0.48, z], 'rest', 'sit', d > 0 ? -90 : 90);
    }
    m.solidRound(0, 0, 0.5, 0.7);
  },
});

/** Rubber boots, smallest first. Each squelches its own note. */
export const wellies = piece({
  id: 'in_outflow_wellies',
  name: 'Rubber boots, in order',
  shelf: 'fun',
  zero: 'back',
  params: { n: count('Pairs', 6, 3, 8) },
  build(o, m) {
    const cs = ['poppy', 'marigold', 'sunflower', 'leaf', 'pool', 'plum', 'flamingo', 'verdigris'];
    const notes = [12, 9, 7, 5, 4, 2, 0, 0];
    let x = (o.n * 0.42) / 2 + 0.05;
    m.part('larch', (t) => bx(t, -0.05, 0, -0.26, o.n * 0.42 + 0.35, 0.05, 0.5, 0.015), half);
    for (let i = 0; i < o.n; i++) {
      const k = 1 + i * 0.16;
      const q = x - 0.13 * k;
      m.toy(
        {
          name: 'rubber boots',
          kind: 'once',
          secs: 0.7,
          sound: 'thump',
          note: notes[i]!,
          says: i ? [] : ['Squelch, squelch, squelch-squelch-squelch.'],
        },
        () =>
          m.move({ k: 'bob', way: [0, 0.12, 0], every: 0.35 }, () =>
            m.at({ at: [q, 0.05, -0.2], scale: k }, () => boots(m, 0, 0, cs[i % 8]!, 'cream2')),
          ),
      );
      x -= 0.29 * k;
    }
  },
});

/** A puddle with three lily pads and a frog, who was here before the bath. */
export const puddle = piece({
  id: 'in_outflow_puddle',
  name: 'The frog’s puddle',
  shelf: 'pets',
  zero: 'middle',
  solid: 'none',
  params: { r: size('Size', 1.05, 0.6, 1.8, 0.05) },
  build(o, m) {
    const r = o.r;
    const edge = (q: number): V3[] =>
      Array.from({ length: 22 }, (_, i) =>
        v(
          cos((i / 22) * TAU) * r * q * (0.86 + speck(i, 2) * 0.2) * 1.15,
          0,
          sin((i / 22) * TAU) * r * q * (0.86 + speck(i, 2) * 0.2) * 0.85,
        ),
      );
    m.part(
      'sky',
      (t) =>
        facing(
          t,
          edge(1.05).map(([x, , z]) => v(x, 0.012, z)),
          [0, 1, 0],
        ),
      { gloss: 1, crease: 0, casts: false },
    );
    m.part(
      'pool',
      (t) =>
        facing(
          t,
          edge(0.93).map(([x, , z]) => v(x, 0.017, z)),
          [0, 1, 0],
        ),
      { gloss: 1, crease: 0, casts: false },
    );
    m.part(
      'leaf',
      (t) => {
        for (const [x, z, k] of [
          [0.3, 0.1, 0.36],
          [-0.5, -0.2, 0.24],
          [-0.25, 0.42, 0.2],
        ] as const)
          facing(
            t,
            Array.from({ length: 13 }, (_, i) =>
              v(x * r + cos(0.5 + (i / 12) * 5.6) * k * r, 0.03, z * r + sin(0.5 + (i / 12) * 5.6) * k * r),
            ).concat([v(x * r, 0.03, z * r)]),
            [0, 1, 0],
          );
      },
      { crease: 0, gloss: 0.6, casts: false },
    );
    m.part(
      'flamingo',
      (t) => around(7, 0.07, (x, z) => egg(t, -0.5 * r + x, 0.075, -0.2 * r + z, 0.045, 0.06, 0.045, 7, 4)),
      { gloss: 0.2 },
    );
    m.part('sunflower', (t) => ball(t, -0.5 * r, 0.09, -0.2 * r, 0.04, 1, 7, 4), half);
    m.toy(
      {
        name: 'frog',
        kind: 'once',
        secs: 1.2,
        sound: 'boing',
        says: [
          'Ribbit. Rent’s due.',
          'He was a prince for a week. He didn’t care for the shoes.',
          'He’s the plumber.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.6, 0], every: 1.2 }, () =>
          m.at({ at: [0.3 * r, 0.03, 0.1 * r], deg: 12, scale: 2.6 }, () => frog(m, 'green')),
        ),
    );
  },
});

/** A bath sponge you can sit in, and a bar of soap you can't. */
export const sponge = piece({
  id: 'in_outflow_sponge',
  name: 'Sponge sofa',
  shelf: 'seats',
  zero: 'back',
  params: { w: size('Width', 2, 1.4, 2.8, 0.1), skin: skin('sunflower') },
  build(o, m) {
    const w = o.w;
    m.part(
      o.skin,
      (t) => {
        bx(t, 0, 0, -0.46, w, 0.46, 0.88, 0.13);
        bx(t, 0, 0.3, -0.16, w - 0.06, 0.66, 0.34, 0.13);
        for (const s of [-1, 1]) bx(t, s * (w / 2 - 0.14), 0.3, -0.5, 0.3, 0.38, 0.8, 0.12);
      },
      { gloss: 0 },
    );
    m.part(
      'marigold',
      (t) => {
        for (let i = 0; i < 22; i++) {
          const [a, b] = [(speck(i, 1) - 0.5) * (w - 0.3), speck(i, 2)];
          const r = 0.025 + speck(i, 3) * 0.035;
          if (i < 9) egg(t, a, 0.06 + b * 0.32, -0.895, r, r, 0.012, 7, 3);
          else if (i < 15) egg(t, a * 0.75, 0.455, -0.36 - b * 0.45, r, 0.012, r, 7, 3);
          else egg(t, a * 0.75, 0.55 + b * 0.32, -0.325, r, r, 0.012, 7, 3);
        }
      },
      flat,
    );
    m.toy(
      {
        name: 'sponge',
        kind: 'once',
        secs: 1.4,
        sound: 'boing',
        says: ['Comfy. Damp, but comfy.', 'Don’t squeeze it. DON’T— oh, my socks.'],
      },
      () => {
        m.move({ k: 'flicker', at: [0, 0.5, -0.9], by: 0, rate: 0.9, rise: 0.4 }, () =>
          m.part(
            'ice',
            (t) => {
              for (let i = 0; i < 7; i++)
                ball(
                  t,
                  (speck(i, 5) - 0.5) * w * 0.9,
                  0.4 + speck(i, 6) * 0.5,
                  -0.7 - speck(i, 7) * 0.3,
                  0.06 + speck(i, 8) * 0.05,
                  1,
                  8,
                  5,
                );
            },
            { clear: true, gloss: 1 },
          ),
        );
        m.part('coral', (t) => bx(t, -w * 0.26, 0.5, -0.4, 0.44, 0.38, 0.14, 0.06), { gloss: 0 });
      },
    );
    m.place([w * 0.18, 0.5, -0.56], 'work', 'sit');
    m.solid(-w / 2, w / 2, -0.88, 0, 0.8);
  },
});

/** A green blob who came down the wall by himself and has settled in. */
export const blob = piece({
  id: 'in_outflow_blob',
  name: 'A bit of slime',
  shelf: 'pets',
  zero: 'middle',
  solid: 'round',
  params: { s: size('How big', 1, 0.5, 2, 0.1), c: skin('leaf') },
  build(o, m) {
    const k = o.s;
    m.part(o.c, (t) => disc(t, 0, 0.012, 0, 0.5 * k, 16, 0.85), { gloss: 1, crease: 0, casts: false });
    m.toy(
      {
        name: 'slime',
        kind: 'once',
        secs: 1.6,
        sound: 'boing',
        says: [
          'Its name’s Gordon. It’s house-trained. Nearly.',
          'It’s eaten the mop. It says it was a fair fight.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.12 * k, 0], every: 0.4 }, () => {
          m.part(
            o.c,
            (t) => {
              lathe(
                t,
                [
                  p(0.44 * k, 0.0),
                  p(0.43 * k, 0.1 * k),
                  p(0.34 * k, 0.32 * k),
                  p(0.2 * k, 0.5 * k),
                  p(0, 0.58 * k),
                ],
                18,
              );
              ball(t, 0.3 * k, 0.1 * k, -0.25 * k, 0.14 * k, 0.9, 9, 6);
            },
            { gloss: 1 },
          );
          m.part(
            'milk',
            (t) => {
              for (const s of [-1, 1]) ball(t, s * 0.12 * k, 0.4 * k, -0.24 * k, 0.085 * k, 1, 10, 6);
            },
            shiny,
          );
          eyes(m, 0.4 * k, -0.315 * k, 0.12 * k, 0.045 * k);
          m.part(
            'pine',
            (t) =>
              pipe(
                t,
                bend(
                  [-0.12 * k, 0.24 * k, -0.375 * k],
                  [0, 0.14 * k, -0.42 * k],
                  [0.12 * k, 0.24 * k, -0.375 * k],
                  6,
                ),
                0.016 * k,
                5,
              ),
            half,
          );
          // The top of a mop.
          m.part(
            'milk',
            (t) =>
              around(8, 0.07 * k, (x, z) =>
                pipe(
                  t,
                  [v(x * 0.3, 0.58 * k, z * 0.3), v(x * 1.4, 0.66 * k, z * 1.4), v(x * 2, 0.53 * k, z * 2)],
                  0.028 * k,
                  5,
                ),
              ),
            { gloss: 0 },
          );
        }),
    );
  },
});

/** A bar of soap as long as a dog, on a wet patch of its own. It has never once been picked up. */
export const soap = piece({
  id: 'in_outflow_soap',
  name: 'Soap nobody can pick up',
  shelf: 'fun',
  zero: 'middle',
  solid: 'own',
  params: { w: size('Length', 0.95, 0.5, 1.6, 0.05), skin: skin('flamingo') },
  build(o, m) {
    const w = o.w;
    m.part(
      'ice',
      (t) => {
        egg(t, 0, 0.012, 0, w * 1.15, 0.016, w * 0.55, 22, 3);
        egg(t, w * 0.95, 0.012, w * 0.3, w * 0.4, 0.014, w * 0.26, 14, 3);
      },
      { gloss: 1, casts: false },
    );
    // What it has left behind it, all along the wet.
    m.part(
      'snow',
      (t) => {
        for (let i = 0; i < 15; i++) {
          const a = i * 2.4;
          const r = 0.055 + 0.04 * ((i * 7) % 5) * 0.4;
          ball(t, cos(a) * w * 1.08, r * 0.7, sin(a) * w * 0.52, r, 0.9, 7, 5);
        }
      },
      { gloss: 0.9 },
    );
    m.toy(
      {
        name: 'soap',
        kind: 'once',
        secs: 2.6,
        sound: 'slide',
        says: [
          'Got it! …Haven’t got it.',
          'Nobody has ever picked it up. There’s a cup for it, in the office.',
          'It isn’t fast. It just doesn’t like being held.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [w * 0.6, 0, 0], every: 1.3 }, () =>
          m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.45, every: 0.65 }, () => {
            m.part(
              o.skin,
              (t) => {
                egg(t, 0, w * 0.2, 0, w * 0.5, w * 0.17, w * 0.32, 24, 12);
              },
              { gloss: 1 },
            );
            // A duck pressed into the top, worn nearly flat, and a wet shine beside it.
            m.part(
              'salmon',
              (t) => {
                egg(t, 0.02 * w, w * 0.362, 0.01 * w, w * 0.15, w * 0.016, w * 0.09, 14, 4);
                egg(t, -0.12 * w, w * 0.36, -0.075 * w, w * 0.07, w * 0.014, w * 0.062, 12, 4);
                egg(t, 0.17 * w, w * 0.345, -0.04 * w, w * 0.05, w * 0.012, w * 0.028, 10, 3);
              },
              half,
            );
            m.part(
              'snow',
              (t) => {
                ball(t, w * 0.36, w * 0.3, -w * 0.12, w * 0.09, 0.9, 9, 6);
                ball(t, w * 0.27, w * 0.34, -w * 0.18, w * 0.055, 0.9, 8, 5);
                ball(t, w * 0.44, w * 0.23, -w * 0.02, w * 0.06, 0.9, 8, 5);
              },
              { gloss: 0.9 },
            );
          }),
        ),
    );
    m.solid(0, 0, w * 1.05, w * 0.64, w * 0.4);
  },
});

/** Bubbles, coming up out of the drain in the floor, one with a passenger. */
export const bubbles = piece({
  id: 'in_outflow_bubbles',
  name: 'Bubbles from below',
  shelf: 'fun',
  zero: 'middle',
  solid: 'none',
  params: { n: count('Bubbles', 7, 3, 12) },
  build(o, m) {
    for (let i = 0; i < o.n; i++) {
      const a = i * 2.4;
      const r = 0.05 + ((i * 5) % 4) * 0.026;
      const [x, z] = [cos(a) * 0.32, sin(a) * 0.24];
      m.move(
        {
          k: 'ride',
          way: [cos(a) * 0.3, 1.3 + (i % 3) * 0.2, -0.5],
          every: 4.4 + (i % 3) * 0.7,
          phase: (i * 0.29) % 1,
        },
        () => {
          m.part(i % 3 ? 'ice' : 'blush', (t) => ball(t, x, 0.1, z, r, 1, 10, 7), { gloss: 1, casts: false });
          m.part('snow', (t) => ball(t, x - r * 0.45, 0.1 + r * 0.5, z - r * 0.72, r * 0.24, 1, 5, 4), {
            gloss: 1,
            casts: false,
          });
        },
        false,
      );
    }
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'outflow',
  name: 'Bath run over',
  w: 9.2,
  d: 6.8,
  h: 3.6,
  floor: 'tiles',
  paper: 'half',
  paint: {
    floor: 'mint',
    floor2: 'snow',
    wall: 'peach',
    wall2: 'verdigris',
    trim: 'snow',
    one: 'tomato',
    two: 'sunflower',
    three: 'pool',
    wood: 'larch',
    metal: 'gunmetal',
  },
  says: [
    'We live under a bath. You get used to the singing.',
    'If you hear a glug, put your boots on.',
    'Don’t touch the chain. Everyone touches the chain.',
    'It’s only damp when it’s wet.',
    'She’s in there two hours of a Sunday. We’ve started a book club.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: 0.7, w: 1.3, h: 2.3, top: 'arch', c: 'crust' },
    { kind: 'window', wall: 'left', along: -0.7, w: 1.3, h: 1.3, up: 1.3, top: 'round' },
    { kind: 'window', wall: 'left', along: 1.2, w: 1.3, h: 1.3, up: 1.3, top: 'round' },
    { kind: 'window', wall: 'right', along: 1.35, w: 1.3, h: 1.3, up: 1.5, top: 'round' },
    { kind: 'window', wall: 'front', along: -2.8, w: 1.4, h: 1.3, up: 1.1 },
  ],
  pieces: [
    { p: 'in_outflow_bath', wall: ['back', 0], o: { w: 8, h: 3.6 } },
    { p: 'in_outflow_notice', at: [0.95, 0, 1.35], deg: 10 },
    { p: 'in_outflow_puddle', at: [2.75, 0, -1.7], o: { r: 1 } },
    { p: 'in_outflow_tea', at: [-2.0, 0, -0.4], o: { h: 2.05, a: 'one' } },
    { p: 'in_outflow_wellies', wall: ['left', -0.2], o: { n: 6 } },
    { p: 'in_outflow_sponge', wall: ['right', 1.35], o: { w: 1.9 } },
    { p: 'in_outflow_blob', at: [2.2, 0, 0.45], deg: 16, o: { s: 1.15 } },
    { p: 'in_outflow_soap', at: [-2.05, 0, -2.45], deg: 8, o: { w: 0.85, skin: 'flamingo' } },
    { p: 'in_outflow_bubbles', at: [0, 0, 2.45], o: { n: 7 } },
    { p: 'in_pegs', wall: ['right', -0.75, 1.6], o: { n: 3, of: 'coats', boots: false } },
    { p: 'in_giant', at: [0.1, 0, -2.0], deg: 14, o: { of: 'ducks', s: 4 } },
    { p: 'in_pendant', at: [1.5, 0, -0.6], o: { skin: 'white', drop: 0.4, kind: 'ball', power: 1.4 } },
  ],
};
export default room;
