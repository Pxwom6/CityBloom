import { candle, steam } from '../../../kit/shelves/insideHome';
import { count, piece, size, skin } from '../../../../inside/furniture';
import type { RoomRecipe } from '../../../../inside/recipe';
import { ball, bend, board, cos, drum, facing, lathe, p, pipe, sin, v } from '../../../../inside/shapes';
import { speck } from '../../../../inside/shell';
import { TAU, bx, canary, clipboard, egg, flat, half, plate, rod, shiny, warp } from './_town';

/** The coal station: inside the sooty old giant, who is only grumpy before breakfast. */

/** Lumps of coal, each with a cut or two that catches the light. */
function lump(t: number[], x: number, y: number, z: number, r: number, i: number): void {
  const n = 5 + (i % 3);
  const a = speck(i, 3) * 6;
  const top = Array.from({ length: n }, (_, k) =>
    v(
      x + cos(a + (k / n) * TAU) * r * (0.55 + speck(i, k) * 0.2),
      y + r * 1.25,
      z + sin(a + (k / n) * TAU) * r * 0.6,
    ),
  );
  const mid = Array.from({ length: n }, (_, k) =>
    v(x + cos(a + (k / n) * TAU) * r, y + r * (0.5 + speck(k, i) * 0.3), z + sin(a + (k / n) * TAU) * r),
  );
  const low = Array.from({ length: n }, (_, k) =>
    v(x + cos(a + (k / n) * TAU) * r * 0.75, y, z + sin(a + (k / n) * TAU) * r * 0.75),
  );
  facing(t, top, [0, 1, 0]);
  for (let k = 0; k < n; k++) {
    const j = (k + 1) % n;
    const out: [number, number, number] = [
      cos(a + ((k + 0.5) / n) * TAU),
      0.2,
      sin(a + ((k + 0.5) / n) * TAU),
    ];
    facing(t, [mid[k]!, mid[j]!, top[j]!, top[k]!], out);
    facing(t, [low[k]!, low[j]!, mid[j]!, mid[k]!], out);
  }
}

/** The giant's tummy: a round furnace with a riveted door, two dials for a brow and a good fire down. */
/** Flames: their own colour, not white hot. */
const burning = { glow: 0.5, casts: false };

export const furnace = piece({
  id: 'in_coal_furnace',
  name: 'The giant’s tummy',
  shelf: 'civic',
  zero: 'back',
  solid: 'own',
  params: { r: size('Size', 1.15, 0.8, 1.5, 0.05), skin: skin('metal') },
  build(o, m) {
    const r = o.r;
    const y = r + 0.32;
    m.part(
      o.skin,
      (t) => {
        warp(
          t,
          (q) =>
            lathe(
              q,
              [
                p(r * 1.28, 0),
                p(r * 1.28, 0.26),
                p(r * 1.16, 0.32),
                p(r * 1.12, r * 2 + 0.3),
                p(r * 1.0, r * 2 + 0.62),
                p(r * 0.5, r * 2 + 0.98),
                p(0, r * 2 + 1.04),
              ],
              26,
              0,
              0.12,
            ),
          (x, y1, z) => v(x, y1, Math.min(z, 0.02)),
        );
      },
      { gloss: 0.6, crease: 32 },
    );
    const front = -r * 1.14 + 0.1;
    m.part('soot', (t) => plate(t, 0, y, front + 0.12, r * 0.86, 0.2, 28), flat);
    // Its lips: a brass ring, and studs.
    m.part(
      'brass',
      (t) => {
        pipe(
          t,
          Array.from({ length: 27 }, (_, i) =>
            v(cos((i / 26) * TAU) * r * 0.86, y + sin((i / 26) * TAU) * r * 0.86, front - 0.1),
          ),
          0.085,
          8,
        );
        for (let i = 0; i < 12; i++)
          plate(
            t,
            cos((i / 12) * TAU + 0.26) * r * 0.86,
            y + sin((i / 12) * TAU + 0.26) * r * 0.86,
            front - 0.17,
            0.045,
            0.03,
            8,
          );
        for (const h of [0.5, r * 2 + 0.24])
          pipe(
            t,
            Array.from({ length: 27 }, (_, i) =>
              v(cos((i / 26) * TAU) * r * 1.15, h, Math.min(0.02, 0.12 + sin((i / 26) * TAU) * r * 1.15)),
            ),
            0.035,
            5,
          );
      },
      shiny,
    );
    // The fire that never goes out: he sleeps on it.
    const tongue = (x: number, h: number, w: number, c: string, z: number, rate: number): void =>
      m.move({ k: 'flicker', at: [x, y - r * 0.62, front], by: 0.35, rate }, () =>
        m.part(
          c,
          (t) =>
            board(
              t,
              [
                p(x - w, y - r * 0.6),
                p(x + w, y - r * 0.6),
                p(x + w * 0.9, y - r * 0.6 + h * 0.35),
                p(x + w * 0.3, y - r * 0.6 + h * 0.7),
                p(x + w * 0.1, y - r * 0.6 + h),
                p(x - w * 0.45, y - r * 0.6 + h * 0.6),
                p(x - w * 0.95, y - r * 0.6 + h * 0.3),
              ],
              z,
              0.02,
            ),
          burning,
        ),
      );
    for (const [x, h, w, c, dz, rate] of [
      [-0.45, 0.55, 0.22, 'flame', 0, 0.8],
      [0.42, 0.6, 0.24, 'flame', 0, 0.65],
      [0, 0.85, 0.3, 'flame', 0, 0.5],
      [-0.2, 0.5, 0.17, 'marigold', -0.03, 0.9],
      [0.22, 0.52, 0.17, 'marigold', -0.03, 0.75],
      [0.02, 0.36, 0.14, 'neonyellow', -0.06, 1.1],
    ] as const)
      tongue(x * r, h * r, w * r, c, front - 0.1 + dz, rate);
    m.part(
      'soot',
      (t) => {
        for (let i = 0; i < 9; i++)
          lump(t, (i - 4) * r * 0.155, y - r * 0.78, front - 0.12 + (i % 2) * 0.04, 0.1, i);
      },
      half,
    );
    // (The light stands behind the flames: in front, it would bleach them.)
    m.lamp([0, y - 0.1, front + 0.06], 'flame', 2.4, 6.5);
    m.toy(
      {
        name: 'tummy',
        kind: 'once',
        secs: 3,
        sound: 'roar',
        says: [
          'That was his tummy. He says pardon.',
          'He’ll be quiet till four, then he’ll want pudding.',
          'Best part of the job, warm feet.',
        ],
      },
      () => {
        for (const [x, h, w, c, rate] of [
          [-0.3, 1.25, 0.2, 'flame', 1.2],
          [0.28, 1.35, 0.22, 'marigold', 1],
          [0, 1.45, 0.24, 'neonyellow', 0.8],
        ] as const)
          m.move({ k: 'flicker', at: [x * r, y - r * 0.6, front], by: 0.3, rate }, () =>
            m.part(
              c,
              (t) =>
                board(
                  t,
                  [
                    p(x * r - w, y - r * 0.6),
                    p(x * r + w, y - r * 0.6),
                    p(x * r + w * 0.8, y - r * 0.6 + h * 0.4),
                    p(x * r + w * 0.1, y - r * 0.6 + h * r),
                    p(x * r - w * 0.7, y - r * 0.6 + h * 0.45),
                  ],
                  front - 0.2,
                  0.02,
                ),
              burning,
            ),
          );
        // Two dials for eyes, that open wide.
        for (const s of [-1, 1])
          m.move(
            { k: 'swing', axis: [0, 0, 1], at: [s * 0.44, r * 2 + 0.74, front + 0.35], by: 0.4, every: 0.5 },
            () =>
              m.part('tomato', (t) => m0(t, s * 0.44, r * 2 + 0.74, front + 0.3), {
                gloss: 0.6,
                casts: false,
              }),
          );
        m.lamp([0, y, front + 0.06], 'marigold', 2, 6);
      },
    );
    for (const s of [-1, 1]) {
      m.part('brass', (t) => plate(t, s * 0.44, r * 2 + 0.74, front + 0.4, 0.27, 0.06, 20), shiny);
      m.part('cream2', (t) => plate(t, s * 0.44, r * 2 + 0.74, front + 0.34, 0.22, 0.025, 20), half);
      m.part(
        'ink',
        (t) => {
          for (let i = 0; i < 7; i++) {
            const a = -0.5 + i * 0.69;
            plate(t, s * 0.44 + cos(a) * 0.17, r * 2 + 0.74 + sin(a) * 0.17, front + 0.316, 0.014, 0.004, 6);
          }
          plate(t, s * 0.44, r * 2 + 0.74, front + 0.29, 0.045, 0.02, 10);
        },
        flat,
      );
    }
    // His brow, which is a pipe, and rather cross.
    m.part(
      'copper',
      (t) => {
        pipe(t, [v(-0.82, r * 2 + 1.12, front + 0.45), v(-0.16, r * 2 + 0.98, front + 0.24)], 0.07, 8);
        pipe(t, [v(0.82, r * 2 + 1.12, front + 0.45), v(0.16, r * 2 + 0.98, front + 0.24)], 0.07, 8);
      },
      shiny,
    );
    m.solidRound(0, 0.12, r * 1.28, r * 2 + 0.6);
    m.place([0.85, 0, front - 0.95], 'work', 'work', 200);
  },
});
/** A needle on a dial. */
function m0(t: number[], x: number, y: number, z: number): void {
  board(t, [p(x - 0.022, y), p(x + 0.022, y), p(x, y + 0.17)], z, 0.012);
}

/** His slippers, warming. You could sleep in one, and somebody does. */
export const slippers = piece({
  id: 'in_coal_slippers',
  name: 'The giant’s slippers',
  shelf: 'show',
  zero: 'middle',
  params: { l: size('Length', 1.5, 0.8, 2.4, 0.1), skin: skin('three') },
  build(o, m) {
    const l = o.l;
    for (const s of [-1, 1])
      m.at({ at: [s * l * 0.27, 0, s * 0.05], deg: s * -7 }, () => {
        m.part('walnut', (t) => bx(t, 0, 0, 0, l * 0.42, 0.06, l, 0.03), half);
        const upper = (): void => {
          m.part(
            o.skin,
            (t) => {
              // The toe, and a low wall round the heel.
              egg(t, 0, l * 0.12, -l * 0.2, l * 0.215, l * 0.19, l * 0.3, 14, 7);
              pipe(
                t,
                bend(
                  [-l * 0.17, l * 0.12, -l * 0.08],
                  [0, l * 0.12, l * 0.86],
                  [l * 0.17, l * 0.12, -l * 0.08],
                  10,
                ),
                l * 0.055,
                7,
              );
            },
            { gloss: 0 },
          );
          m.part(
            'milk',
            (t) => {
              pipe(
                t,
                bend(
                  [-l * 0.18, l * 0.2, -l * 0.08],
                  [0, l * 0.36, -l * 0.02],
                  [l * 0.18, l * 0.2, -l * 0.08],
                  8,
                ),
                l * 0.05,
                7,
              );
              pipe(
                t,
                bend(
                  [-l * 0.18, l * 0.19, -l * 0.08],
                  [0, l * 0.19, l * 0.88],
                  [l * 0.18, l * 0.19, -l * 0.08],
                  10,
                ),
                l * 0.04,
                7,
              );
            },
            { gloss: 0 },
          );
          m.part('sunflower', (t) => ball(t, 0, l * 0.32, -l * 0.27, l * 0.075, 1, 11, 7), { gloss: 0 });
        };
        if (s < 0) {
          upper();
          return;
        }
        m.toy(
          {
            name: 'slipper',
            kind: 'once',
            secs: 1.8,
            sound: 'squeak',
            says: ['Size ninety-one. They come on a lorry each.', 'Mind the left one. Somebody lives there.'],
          },
          () => {
            upper();
            // The mouse who has the left one as a bedroom.
            m.move({ k: 'open', way: [0, l * 0.12, 0] }, () => {
              m.part(
                'mauve',
                (t) => {
                  ball(t, 0, l * 0.14, l * 0.14, l * 0.07, 1, 10, 6);
                  for (const e of [-1, 1]) ball(t, e * l * 0.06, l * 0.21, l * 0.15, l * 0.035, 1, 8, 5);
                },
                { gloss: 0.1 },
              );
              m.part(
                'ink',
                (t) => {
                  for (const e of [-1, 1]) ball(t, e * l * 0.027, l * 0.155, l * 0.075, l * 0.01, 1, 6, 4);
                  ball(t, 0, l * 0.135, l * 0.07, l * 0.012, 1, 6, 4);
                },
                shiny,
              );
            });
          },
        );
        // Bed: a blanket turned down.
        m.part('sky', (t) => egg(t, 0, l * 0.1, l * 0.24, l * 0.14, l * 0.035, l * 0.16, 10, 4), {
          gloss: 0,
        });
      });
  },
});

/** The foreman. He used to come down here to check the air. Now he checks the men. */
export const foreman = piece({
  id: 'in_coal_foreman',
  name: 'The foreman',
  shelf: 'pets',
  zero: 'middle',
  params: { s: size('How big', 2.6, 1.5, 5, 0.1) },
  build(o, m) {
    m.part(
      'walnut',
      (t) => {
        drum(t, 0, 0, 0, 0.05, 0.3, 16, 0.015);
        rod(t, v(0, 0, 0), v(0, 1.05, 0), 0.032, 7);
        rod(t, v(-0.28, 1.05, 0), v(0.42, 1.05, 0), 0.028, 7);
      },
      half,
    );
    m.toy(
      {
        name: 'the foreman',
        kind: 'once',
        secs: 1.6,
        sound: 'tweet',
        says: [
          'He says you’ve missed a bit.',
          'He’s been in charge since 1902. It’s a different canary. Same clipboard.',
          'Tweet. That means tea break.',
        ],
      },
      () =>
        m.move({ k: 'bob', way: [0, 0.09, 0], every: 0.4 }, () => {
          m.at({ at: [0, 1.07, 0], scale: o.s }, () => canary(m, { hat: 'marigold', scarf: 'tomato' }));
        }),
    );
    m.at({ at: [0.33, 1.1, -0.06], tip: -8 }, () => clipboard(m, 0.9));
  },
});

/** The breakfast belt: coal comes in at the top of the wall and rolls down to be eaten. */
export const chute = piece({
  id: 'in_coal_chute',
  name: 'Breakfast belt',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: {
    l: size('Length', 4, 2.4, 6, 0.1),
    h: size('High end', 2.1, 1.2, 3, 0.1),
    n: count('Lumps', 9, 3, 14),
    skin: skin('two'),
  },
  build(o, m) {
    const [l, h] = [o.l, o.h];
    const low = 0.78;
    const a = v(l / 2, h, 0);
    const b = v(-l / 2, low, 0);
    m.part(
      o.skin,
      (t) => {
        for (const z of [-0.33, 0.33]) pipe(t, [v(a[0], a[1], z), v(b[0], b[1], z)], 0.06, 7);
        for (const k of [0.12, 0.5, 0.9]) {
          const [x, y] = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
          for (const z of [-0.33, 0.33]) rod(t, v(x, 0, z * 1.25), v(x, y, z), 0.045, 6);
        }
      },
      half,
    );
    m.toy(
      {
        name: 'breakfast belt',
        on: true,
        sound: 'belt',
        says: ['One of those is a potato. He likes a surprise.', 'Twelve lumps, two sugars.'],
      },
      () => {
        m.part(
          'rubber',
          (t) => {
            facing(
              t,
              [v(a[0], a[1], -0.3), v(b[0], b[1], -0.3), v(b[0], b[1], 0.3), v(a[0], a[1], 0.3)],
              [0, 1, 0],
            );
            facing(
              t,
              [
                v(a[0], a[1] - 0.05, -0.3),
                v(b[0], b[1] - 0.05, -0.3),
                v(b[0], b[1] - 0.05, 0.3),
                v(a[0], a[1] - 0.05, 0.3),
              ],
              [0, -1, 0],
            );
            for (const q of [a, b]) rod(t, v(q[0], q[1] - 0.03, -0.3), v(q[0], q[1] - 0.03, 0.3), 0.05, 8);
          },
          half,
        );
        for (let i = 0; i < o.n; i++)
          m.move({ k: 'ride', way: [b[0] - a[0], b[1] - a[1], 0], every: 11, phase: i / o.n }, () => {
            if (i === 4) {
              m.part('crust', (t) => egg(t, a[0], a[1] + 0.1, 0, 0.19, 0.12, 0.13, 11, 6), half);
              m.part('cream2', (t) => bx(t, a[0], a[1] + 0.2, 0, 0.1, 0.05, 0.08, 0.02), half);
            } else
              m.part(
                i % 3 ? 'coal' : 'soot',
                (t) => lump(t, a[0] - 0.05, a[1], (speck(i, 1) - 0.5) * 0.2, 0.13 + speck(i, 2) * 0.05, i),
                { gloss: 0.7 },
              );
          });
      },
    );
    m.solid(-l / 2, l / 2, -0.42, 0.42, h);
  },
});

/** A heap, with a shovel in it and something that isn't coal. */
export const heap = piece({
  id: 'in_coal_heap',
  name: 'Heap of coal',
  shelf: 'work',
  zero: 'middle',
  solid: 'own',
  params: { r: size('Size', 0.95, 0.5, 1.6, 0.05) },
  build(o, m) {
    const r = o.r;
    for (const c of [0, 1, 2])
      m.part(
        ['soot', 'coal', 'soot+'][c]!,
        (t) => {
          for (let i = c; i < 40; i += 3) {
            const k = Math.sqrt((i + 0.5) / 40);
            const [x, z] = [cos(i * 2.4) * k * r, sin(i * 2.4) * k * r];
            lump(t, x, (1 - k) * r * 0.62, z, 0.2 * r + speck(i, 4) * 0.08 * r, i);
          }
        },
        { gloss: 0.7 },
      );
    m.part(
      'soot',
      (t) => lathe(t, [p(r, 0), p(r * 0.6, r * 0.32), p(r * 0.15, r * 0.62), p(0, r * 0.66)], 12),
      half,
    );
    m.at({ at: [-r * 0.3, r * 0.45, -r * 0.35], lean: -20, tip: 24 }, () => {
      m.part(
        'larch',
        (t) => {
          rod(t, v(0, 0.2, 0), v(0, 1.15, 0), 0.028, 7);
          rod(t, v(-0.11, 1.17, 0), v(0.11, 1.17, 0), 0.03, 7);
        },
        half,
      );
      m.part(
        'steel',
        (t) =>
          board(
            t,
            [p(-0.17, 0.28), p(-0.17, -0.12), p(0, -0.24), p(0.17, -0.12), p(0.17, 0.28)],
            -0.02,
            0.035,
            0.012,
          ),
        shiny,
      );
    });
    m.toy(
      {
        name: 'something shiny',
        kind: 'once',
        secs: 2.4,
        sound: 'chime',
        says: ['Leave coal long enough and it shows off.', 'It’s a diamond. We use it as a doorstop.'],
      },
      () =>
        m.move({ k: 'open', way: [0, 0.35, 0] }, () => {
          m.at({ at: [r * 0.42, r * 0.44, -r * 0.42] }, () =>
            m.part(
              'ice',
              (t) => {
                drum(t, 0, 0, 0.12, 0.16, 0.1, 8, 0, 0.07);
                lathe(t, [p(0, 0), p(0.1, 0.12)], 8);
              },
              { gloss: 1, glow: 0.45 },
            ),
          );
        }),
    );
    m.solidRound(0, 0, r, 0.7);
  },
});

/** Marshmallows, on a fork as long as a broom. */
export const toast = piece({
  id: 'in_coal_toast',
  name: 'Marshmallows on a long fork',
  shelf: 'kitchen',
  zero: 'middle',
  params: { l: size('Length', 1.5, 1, 2.4, 0.1) },
  build(o, m) {
    m.part(
      'gunmetal',
      (t) => {
        for (const s of [-1, 1]) rod(t, v(s * 0.16, 0, 0), v(0, 0.52, 0), 0.02, 6);
        rod(t, v(0, 0.5, -0.02), v(0, 0.62, 0), 0.02, 6);
      },
      half,
    );
    m.toy(
      {
        name: 'marshmallows',
        kind: 'once',
        secs: 2,
        sound: 'sizzle',
        says: ['Golden. Golden. Golden. …Charcoal.', 'Occupational perk.'],
      },
      () => {
        m.move({ k: 'spin', axis: [0, 0.34, 1], at: [0, 0.6, 0], rate: 0.5 }, () => {
          m.part(
            'chrome',
            (t) => {
              rod(t, v(0, 0.6 - o.l * 0.17, -o.l * 0.5), v(0, 0.6 + o.l * 0.17, o.l * 0.5), 0.014, 5);
            },
            shiny,
          );
          for (const [k, c] of [
            [0.49, 'snow'],
            [0.42, 'cream2'],
            [0.35, 'honey'],
          ] as const)
            m.part(c, (t) => ball(t, 0, 0.6 + o.l * 0.34 * k, o.l * k, 0.07, 0.95, 9, 6), { gloss: 0.1 });
        });
      },
    );
    m.part(
      'oak',
      (t) => rod(t, v(0, 0.6 - o.l * 0.17, -o.l * 0.5), v(0, 0.6 - o.l * 0.07, -o.l * 0.2), 0.03, 7),
      half,
    );
  },
});

/** A table by the fire: a kettle on the go, and the chapter they have got to. */
export const story = piece({
  id: 'in_coal_story',
  name: 'Story time',
  shelf: 'fun',
  zero: 'middle',
  params: { skin: skin('one') },
  build(o, m) {
    m.part(
      'walnut',
      (t) => {
        drum(t, 0, 0, 0.5, 0.56, 0.36, 18, 0.02);
        for (let i = 0; i < 3; i++)
          rod(
            t,
            v(cos(i * 2.094) * 0.1, 0.5, sin(i * 2.094) * 0.1),
            v(cos(i * 2.094) * 0.32, 0, sin(i * 2.094) * 0.32),
            0.03,
            6,
          );
      },
      half,
    );
    m.toy(
      {
        name: 'story book',
        kind: 'once',
        secs: 2,
        sound: 'swish',
        says: [
          '“…and the third little spark lived happily ever after.”',
          'He won’t settle without a story. Then he snores like a train.',
          'We do all the voices.',
        ],
      },
      () => {
        m.at({ at: [0.02, 0.57, -0.04], deg: -12 }, () => {
          m.part(o.skin, (t) => bx(t, 0, 0, 0, 0.52, 0.022, 0.34, 0.008), half);
          m.part(
            'paper',
            (t) => {
              for (const s of [-1, 1]) egg(t, s * 0.125, 0.03, 0, 0.125, 0.026, 0.155, 9, 4);
            },
            flat,
          );
          m.move({ k: 'open', axis: [0, 0, 1], at: [0, 0.05, 0], by: 2.4 }, () =>
            m.part(
              'snow',
              (t) => {
                facing(
                  t,
                  [v(0, 0.06, -0.15), v(0.23, 0.062, -0.15), v(0.23, 0.062, 0.15), v(0, 0.06, 0.15)],
                  [0, 1, 0],
                );
                facing(
                  t,
                  [v(0, 0.058, -0.15), v(0.23, 0.06, -0.15), v(0.23, 0.06, 0.15), v(0, 0.058, 0.15)],
                  [0, -1, 0],
                );
              },
              flat,
            ),
          );
        });
      },
    );
    m.at({ at: [-0.24, 0.56, 0.1] }, () => candle(m, 0, 0, 0, 0.18));
  },
});

/** A kettle as big as a barrel, always just about to. */
export const kettle = piece({
  id: 'in_coal_kettle',
  name: 'The big kettle',
  shelf: 'kitchen',
  zero: 'middle',
  solid: 'round',
  params: { r: size('Size', 0.42, 0.25, 0.7, 0.02), skin: skin('two') },
  build(o, m) {
    const r = o.r;
    m.part(
      'gunmetal',
      (t) => {
        drum(t, 0, 0, 0, 0.3, r * 1.05, 18, 0.03);
      },
      half,
    );
    m.part(
      o.skin,
      (t) => {
        lathe(
          t,
          [
            p(0, 0.32),
            p(r * 0.95, 0.32),
            p(r * 1.02, 0.42),
            p(r * 0.86, 0.32 + r * 1.05),
            p(r * 0.4, 0.32 + r * 1.35),
            p(0, 0.32 + r * 1.38),
          ],
          20,
        );
        pipe(
          t,
          [v(r * 0.75, 0.32 + r * 0.45, 0), v(r * 1.25, 0.32 + r * 0.75, 0), v(r * 1.45, 0.32 + r * 1.25, 0)],
          [0.09, 0.065, 0.05],
          9,
        );
      },
      shiny,
    );
    m.toy(
      {
        name: 'kettle',
        kind: 'once',
        secs: 2.4,
        sound: 'steam',
        says: ['Forty cups. That’s Monday morning.'],
      },
      () => {
        m.move({ k: 'bob', way: [0, 0.07, 0], every: 0.3 }, () => {
          m.part(o.skin, (t) => drum(t, 0, 0, 0.32 + r * 1.35, 0.38 + r * 1.36, r * 0.42, 16, 0.02), shiny);
          m.part('ink', (t) => ball(t, 0, 0.45 + r * 1.36, 0, 0.055, 1, 9, 6), half);
        });
        steam(m, r * 1.48, 0.4 + r * 1.3, 0, 3, 'snow', 1.6);
      },
    );
    m.part(
      'oak',
      (t) =>
        pipe(
          t,
          bend([-r * 0.72, 0.32 + r * 1.05, 0], [0, 0.32 + r * 2.6, 0], [r * 0.72, 0.32 + r * 1.05, 0], 9),
          0.035,
          7,
        ),
      half,
    );
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'coal',
  name: 'Sooty old giant',
  w: 10.6,
  d: 7.4,
  h: 4.1,
  shape: 'cut',
  floor: 'stone',
  paper: 'brick',
  dim: 0.12,
  paint: {
    floor: 'stone',
    floor2: 'oat',
    wall: 'redbrick',
    wall2: 'brick',
    trim: 'oat',
    metal: 'gunmetal',
    one: 'lagoon',
    two: 'tomato',
    three: 'periwinkle',
    wood: 'walnut',
  },
  says: [
    'Shh. He’s only just gone off.',
    'He’s not bad. He’s just never been hugged by anyone with long enough arms.',
    'Four sugars and a ton of coal. In that order.',
    'Warmest job in town. Ask the cat.',
    'When he hiccups, all the lights go blink.',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -0.4, w: 1.6, h: 2.5, top: 'arch', c: 'cocoa' },
    { kind: 'window', wall: 'front', along: 2.9, w: 1, h: 2, up: 1, top: 'arch' },
    { kind: 'window', wall: 'left', along: 0.4, w: 0.9, h: 2, up: 1.2, top: 'arch' },
    { kind: 'window', wall: 'left', along: -1.1, w: 0.9, h: 2, up: 1.2, top: 'arch' },
    { kind: 'window', wall: 'right', along: 0, w: 0.9, h: 2, up: 1.2, top: 'arch' },
  ],
  pieces: [
    { p: 'in_coal_furnace', wall: ['back', 0], o: { r: 1.15 } },
    { p: 'in_coal_chute', at: [3.35, 0, 2.35], deg: 0, o: { l: 2.6, h: 1.9, n: 7, skin: 'two' } },
    { p: 'in_coal_heap', at: [3.6, 0, 0.3], o: { r: 0.85 } },
    // By the fire.
    {
      p: 'in_rug',
      at: [-0.4, 0, -0.7],
      o: { w: 4.4, d: 2.9, kind: 'rings', round: true, a: 'tomato', b: 'cream2' },
    },
    { p: 'in_coal_slippers', at: [0.75, 0, -0.35], deg: 188, o: { l: 1.35, skin: 'three' } },
    { p: 'in_armchair', at: [-2.35, 0, -0.45], deg: -145, o: { skin: 'one', pillow: 'marigold' } },
    { p: 'in_coal_story', at: [-1.6, 0, -1.35], o: { skin: 'two' } },
    { p: 'in_coal_toast', at: [-0.95, 0, 0.55], deg: 14, o: { l: 1.5 } },
    { p: 'in_cat', at: [-0.6, 0, -1.05], deg: 200, o: { pose: 'stretched' } },
    { p: 'in_coal_foreman', at: [2.3, 0, 0.75], deg: 25, o: { s: 2.8 } },
    { p: 'in_coal_kettle', at: [-2.75, 0, 2.1], o: { r: 0.45 } },
    { p: 'in_bookcase', wall: ['right', 1.35], o: { w: 1.1, h: 1.9 } },
    { p: 'in_pegs', wall: ['right', -1.35, 1.5], o: { n: 3, of: 'hats', boots: true } },
    { p: 'in_floor_lamp', at: [-3.55, 0, 1.15], o: { skin: 'marigold', kind: 'shade' } },
    { p: 'in_pendant', at: [3.4, 0, -1.2], o: { skin: 'two', drop: 1 } },
  ],
};
export default room;
