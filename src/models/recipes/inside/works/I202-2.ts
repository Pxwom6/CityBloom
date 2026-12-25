import { piece, size, skin } from '../../../../inside/furniture';
import type { RoomMaker } from '../../../../inside/maker';
import type { RoomRecipe } from '../../../../inside/recipe';
import {
  ball,
  bend,
  board,
  cos,
  drum,
  facing,
  pipe,
  round,
  sin,
  soft,
  v,
  type P2,
} from '../../../../inside/shapes';
import {
  appears,
  bod,
  bx,
  chefHat,
  eyes,
  HAIRS,
  lit,
  mat,
  matt,
  rod,
  satin,
  shiny,
  SIDES,
  SKINTONES,
  TAU,
} from './_works-two';

/** The tile works: the floor is a puzzle, somebody has left it one move from done, and the kiln is full of biscuits. */

/** What is left of a flat shape inside a square. */
function clip(q: readonly P2[], x0: number, x1: number, z0: number, z1: number): P2[] {
  let out = [...q];
  for (const [axis, at, s] of [
    [0, x0, 1],
    [0, x1, -1],
    [1, z0, 1],
    [1, z1, -1],
  ] as const) {
    const was = out;
    out = [];
    was.forEach((a, i) => {
      const b = was[(i + 1) % was.length]!;
      const [da, db] = [(a[axis]! - at) * s, (b[axis]! - at) * s];
      if (da >= 0) out.push(a);
      if (da >= 0 !== db >= 0) {
        const k = da / (da - db);
        out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
      }
    });
    if (out.length < 3) return [];
  }
  return out;
}

const oval = (x: number, z: number, rx: number, rz: number, n = 20): P2[] =>
  Array.from({ length: n }, (_, i) => [x + cos((i / n) * TAU) * rx, z + sin((i / n) * TAU) * rz] as P2);

/** The cat, as flat shapes one on another, in a square from −1.5 to 1.5; its chin is towards −z. */
const CAT: readonly (readonly [string, readonly P2[]])[] = [
  [
    'coral',
    [
      [1.2, 1.38],
      [0.4, 0.95],
      [1.12, 0.35],
    ],
  ],
  [
    'coral',
    [
      [-1.2, 1.38],
      [-1.12, 0.35],
      [-0.4, 0.95],
    ],
  ],
  [
    'icing',
    [
      [1.04, 1.14],
      [0.6, 0.88],
      [0.98, 0.56],
    ],
  ],
  [
    'icing',
    [
      [-1.04, 1.14],
      [-0.98, 0.56],
      [-0.6, 0.88],
    ],
  ],
  ['coral', oval(0, -0.06, 1.28, 1.08, 26)],
  [
    'terracotta',
    [
      [0.14, 1.0],
      [-0.14, 1.0],
      [-0.05, 0.56],
      [0.05, 0.56],
    ],
  ],
  [
    'terracotta',
    [
      [0.5, 0.94],
      [0.28, 0.99],
      [0.26, 0.66],
    ],
  ],
  [
    'terracotta',
    [
      [-0.5, 0.94],
      [-0.26, 0.66],
      [-0.28, 0.99],
    ],
  ],
  ['snow', oval(0.27, -0.55, 0.34, 0.29, 16)],
  ['snow', oval(-0.27, -0.55, 0.34, 0.29, 16)],
  ['ink', oval(0.55, 0.06, 0.17, 0.24, 14)],
  ['ink', oval(-0.55, 0.06, 0.17, 0.24, 14)],
  ['snow', oval(0.61, 0.14, 0.06, 0.08, 8)],
  ['snow', oval(-0.49, 0.14, 0.06, 0.08, 8)],
  [
    'tomato',
    [
      [0.13, -0.26],
      [-0.13, -0.26],
      [0, -0.42],
    ],
  ],
  ...([1, -1] as const).flatMap((s) => [
    [
      'ink',
      [
        [s * 0.62, -0.42],
        [s * 1.36, -0.3],
        [s * 1.36, -0.34],
        [s * 0.62, -0.47],
      ] as P2[],
    ] as const,
    [
      'ink',
      [
        [s * 0.62, -0.58],
        [s * 1.36, -0.66],
        [s * 1.36, -0.7],
        [s * 0.62, -0.63],
      ] as P2[],
    ] as const,
  ]),
  // The smile, in two scoops.
  ...([1, -1] as const).map(
    (s) =>
      [
        'ink',
        [
          [0, -0.5],
          [s * 0.02, -0.62],
          [s * 0.16, -0.73],
          [s * 0.32, -0.7],
          [s * 0.4, -0.58],
          [s * 0.36, -0.57],
          [s * 0.29, -0.65],
          [s * 0.16, -0.68],
          [s * 0.05, -0.6],
          [s * 0.03, -0.5],
        ] as P2[],
      ] as const,
  ),
  ['flamingo', oval(0, -0.78, 0.1, 0.12, 10)],
];

/** One of the nine, with what of the cat is on it, laid at its own place. */
function tileOf(m: RoomMaker, c: number, r: number, k: number, skin: string): void {
  const [x0, z0] = [c - 1.5, r - 1.5];
  m.part(
    skin,
    (t) => soft(t, (x0 + 0.025) * k, (x0 + 0.975) * k, 0, 0.05, (z0 + 0.025) * k, (z0 + 0.975) * k, 0.012),
    { gloss: 0.9, casts: false },
  );
  const by = new Map<string, [readonly P2[], number][]>();
  CAT.forEach(([colour, q], i) => {
    const left = clip(q, x0 + 0.04, x0 + 0.96, z0 + 0.04, z0 + 0.96);
    if (left.length > 2) by.set(colour, [...(by.get(colour) ?? []), [left, i]]);
  });
  for (const [colour, all] of by)
    m.part(colour, (t) => all.forEach(([q, i]) => fan(t, q, 0.0545 + i * 0.0011, k)), {
      gloss: 0.9,
      casts: false,
      crease: 0,
    });
}
/** A flat shape, convex or nearly, from its own middle. */
function fan(
  t: Parameters<Parameters<RoomMaker['part']>[1]>[0],
  q: readonly P2[],
  y: number,
  k: number,
): void {
  if (q.length < 7)
    return facing(
      t,
      q.map(([x, z]) => v(x * k, y, z * k)),
      [0, 1, 0],
    );
  const mx = q.reduce((a, b) => a + b[0], 0) / q.length;
  const mz = q.reduce((a, b) => a + b[1], 0) / q.length;
  q.forEach(([x, z], i) => {
    const [x2, z2] = q[(i + 1) % q.length]!;
    facing(t, [v(mx * k, y, mz * k), v(x * k, y, z * k), v(x2 * k, y, z2 * k)], [0, 1, 0]);
  });
}

/** One move from done, and it has been for years. */
export const puzzle = piece({
  id: 'in_i202_2_puzzle',
  name: 'Floor with a tile out of place',
  shelf: 'fun',
  zero: 'middle',
  solid: 'none',
  params: {
    s: size('How big', 3.9, 2, 6, 0.1),
    skin: skin('verdigris', 'Tiles'),
    frame: skin('teal', 'Frame'),
  },
  build(o, m) {
    const k = o.s / 3;
    const h = o.s / 2;
    m.part(
      o.frame,
      (t) => {
        mat(t, -h - 0.16, h + 0.16, -h - 0.16, h + 0.16, 0.012);
        for (const s of SIDES) {
          soft(t, -h - 0.2, h + 0.2, 0, 0.07, s * (h + 0.12) - 0.09, s * (h + 0.12) + 0.09, 0.02, true);
          soft(t, s * (h + 0.12) - 0.09, s * (h + 0.12) + 0.09, 0, 0.07, -h - 0.2, h + 0.2, 0.02, true);
        }
      },
      satin,
    );
    for (let c = 0; c < 3; c++)
      for (let r = 0; r < 3; r++) if (!(r === 0 && c < 2)) tileOf(m, c, r, k, o.skin);
    // The chin lives in the middle of the front row; it is one to the side of that.
    m.toy(
      {
        name: 'tile out of place',
        sound: 'slide',
        tread: true,
        says: [
          'It’s a CAT! Eleven years I’ve been walking on that!',
          'And back again. We don’t like to finish things.',
          'I had it down as a potato.',
          'Miaow, says the floor.',
        ],
      },
      () => {
        m.move({ k: 'open', way: [k, 0, 0] }, () =>
          m.at({ at: [-k, 0, 0] }, () => tileOf(m, 1, 0, k, o.skin)),
        );
        appears(m, [0, 0.4, 0], () => {
          m.part(
            'neonpink',
            (t) => {
              for (const [x, z] of [
                [1.1, 0.7],
                [-1.15, 0.5],
                [0.9, -0.95],
              ] as const) {
                for (const s of SIDES) ball(t, (x + s * 0.07) * k, 0.55, z * k, 0.1, 1, 8, 5);
                pipe(t, [v(x * k, 0.5, z * k), v(x * k, 0.33, z * k)], [0.14, 0.01], 8);
              }
            },
            lit,
          );
        });
      },
    );
  },
});

/** It is for tiles. It has never once had a tile in it. */
export const kiln = piece({
  id: 'in_i202_2_kiln',
  name: 'Kiln, with biscuits',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('terracotta') },
  build(o, m) {
    const R = 1.4;
    for (const s of [0, 1])
      m.part(
        s ? `${o.skin}+` : o.skin,
        (t) => {
          for (let j = 0; j < 11; j++) {
            const [a0, a1] = [(j / 11) * 1.36, ((j + 1) / 11) * 1.36];
            const n = 20;
            for (let i = 0; i < n; i++) {
              if ((i + j) % 2 !== s) continue;
              const [b0, b1] = [((i + (j % 2) * 0.5) / n) * TAU, ((i + 1 + (j % 2) * 0.5) / n) * TAU];
              const q = (a: number, b: number) =>
                v(cos(b) * cos(a) * R, 0.35 + sin(a) * 1.65, sin(b) * cos(a) * R);
              const mid = (b0 + b1) / 2;
              facing(
                t,
                [q(a0, b0), q(a0, b1), q(a1, b1), q(a1, b0)],
                [cos(mid) * cos(a0), sin(a0) + 0.05, sin(mid) * cos(a0)],
              );
            }
          }
          if (s) drum(t, 0, 0, 0, 0.36, R + 0.06, 24, 0.03);
        },
        { gloss: 0.2, crease: 0 },
      );
    m.part(
      'teal',
      (t) => {
        drum(t, 0, 0, 1.9, 2.55, 0.26, 14, 0.02, 0.32);
        drum(t, 0, 0, 2.5, 2.62, 0.33, 14, 0.03);
      },
      shiny,
    );
    for (let i = 0; i < 3; i++)
      m.move(
        { k: 'ride', way: [0.15, 0.75, 0], every: 3.4, phase: i / 3 },
        () =>
          m.move(
            { k: 'flicker', at: [0, 2.7, 0], by: 0.08, rate: 0.4, rise: 0.05 },
            () =>
              m.part('snow', (t) => ball(t, 0, 2.72, 0, 0.14 + i * 0.03, 0.9, 8, 5), {
                gloss: 0,
                casts: false,
              }),
            false,
          ),
        false,
      );
    m.solidRound(0, 0, R + 0.05, 2.2);
    // The mouth of it.
    const arch = (r: number, y: number, z: number) => [
      v(r, y, z),
      ...Array.from({ length: 9 }, (_, i) =>
        v(cos((i / 8) * 3.14159) * r, y + 0.42 + sin((i / 8) * 3.14159) * r * 0.85, z),
      ),
      v(-r, y, z),
    ];
    m.part(
      'ivory',
      (t) => {
        pipe(t, arch(0.6, 0.4, -R + 0.02), 0.13, 8);
        soft(t, -0.85, 0.85, 0.3, 0.42, -R - 0.42, -R + 0.3, 0.03);
      },
      satin,
    );
    m.part('coal', (t) => facing(t, arch(0.56, 0.4, -R - 0.02), [0, 0, -1]), matt);
    m.part(
      'flame',
      (t) =>
        facing(
          t,
          arch(0.44, 0.4, -R - 0.04).map(([x, y, z]) => v(x, 0.4 + (y - 0.4) * 0.8, z)),
          [0, 0, -1],
        ),
      { glow: 0.95, casts: false },
    );
    m.toy(
      {
        name: 'kiln',
        kind: 'once',
        secs: 5,
        sound: 'sizzle',
        says: [
          'Tiles, two hours. Biscuits, twelve minutes. So: biscuits.',
          'That one’s a roof tile. Don’t — oh. Well. Strong teeth.',
          'Best before: 3000.',
          'You can grout them with icing.',
        ],
      },
      () => {
        for (let i = 0; i < 3; i++)
          m.move(
            { k: 'flicker', at: [0, 0.42, -R - 0.06], by: 0.3, rate: 1.3 + i * 0.4 },
            () =>
              m.part(
                i === 1 ? 'neonyellow' : 'marigold',
                (t) => {
                  const x = (i - 1) * 0.24;
                  facing(
                    t,
                    [
                      v(x - 0.11, 0.42, -R - 0.05 - i * 0.004),
                      v(x + 0.11, 0.42, -R - 0.05 - i * 0.004),
                      v(x + 0.05, 0.66, -R - 0.05 - i * 0.004),
                      v(x, 0.84, -R - 0.05 - i * 0.004),
                      v(x - 0.07, 0.62, -R - 0.05 - i * 0.004),
                    ],
                    [0, 0, -1],
                  );
                },
                lit,
              ),
            false,
          );
        m.lamp([0, 0.75, -R - 0.7], 'flame', 2, 4.2);
        // The tray comes out to be looked at.
        m.move({ k: 'bob', way: [0, 0.05, -0.62], every: 5 }, () =>
          m.at({ at: [0, 0.46, -R - 0.12] }, () => {
            m.part('iron', (t) => soft(t, -0.42, 0.42, 0, 0.04, -0.3, 0.3, 0.015), satin);
            m.part(
              'toast',
              (t) => {
                // A ginger man, a tile, a heart, a tile with a bite out.
                drum(t, 0.27, -0.05, 0.04, 0.09, 0.075, 10, 0.02);
                soft(t, 0.21, 0.33, 0.04, 0.09, -0.0, 0.17, 0.02);
                soft(t, 0.14, 0.4, 0.04, 0.09, 0.03, 0.09, 0.02);
                soft(t, -0.07, 0.11, 0.04, 0.09, -0.2, -0.02, 0.015);
                soft(t, -0.07, 0.11, 0.04, 0.09, 0.03, 0.21, 0.015);
                soft(t, -0.35, -0.17, 0.04, 0.09, 0.03, 0.21, 0.015);
                for (const s of SIDES) drum(t, -0.26 + s * 0.05, -0.06, 0.04, 0.09, 0.065, 9, 0.015);
                facing(
                  t,
                  [v(-0.37, 0.088, -0.09), v(-0.15, 0.088, -0.09), v(-0.26, 0.088, -0.22)],
                  [0, 1, 0],
                );
              },
              matt,
            );
            m.part(
              'icing',
              (t) => {
                mat(t, -0.03, 0.07, -0.16, -0.06, 0.094);
                mat(t, -0.03, 0.07, 0.07, 0.17, 0.094);
                for (const s of SIDES) ball(t, 0.27 + s * 0.026, 0.092, -0.06, 0.013, 1, 5, 3);
              },
              { casts: false },
            );
          }),
        );
        for (let i = 0; i < 3; i++)
          m.move({ k: 'ride', way: [0, 0.7, 0], every: 1.7, phase: i / 3 }, () =>
            appears(m, [-0.2 + i * 0.2, 0.75, -R - 0.5], () =>
              m.part(
                'snow',
                (t) =>
                  pipe(
                    t,
                    [
                      v(-0.2 + i * 0.2, 0.7, -R - 0.5),
                      v(-0.14 + i * 0.2, 0.82, -R - 0.5),
                      v(-0.22 + i * 0.2, 0.96, -R - 0.5),
                    ],
                    [0.02, 0.035, 0.01],
                    5,
                  ),
                { gloss: 0, casts: false },
              ),
            ),
          );
      },
    );
    m.at({ at: [1.25, 0, -1.55], deg: 48 }, () => {
      bod(m, {
        shirt: 'snow',
        skin: SKINTONES[4],
        hair: HAIRS[1],
        cut: 'long',
        wear: 'apron',
        left: [70, 6],
        right: [70, 6],
        head: () => chefHat(m, 0.17, 1.1),
        holds: {
          left: () => m.part('tomato', (t) => ball(t, 0, -0.02, -0.04, 0.1, 1.1, 8, 5), matt),
          right: () => m.part('tomato', (t) => ball(t, 0, -0.02, -0.04, 0.1, 1.1, 8, 5), matt),
        },
      });
      m.solidRound(0, 0, 0.28, 1.6);
    });
    m.place([-0.9, 0, -2.3], 'eat', 'stand', 160);
  },
});

/** In for his hundred-year service. Two more rows and he can go. */
export const tortoise = piece({
  id: 'in_i202_2_tortoise',
  name: 'Tortoise, being retiled',
  shelf: 'pets',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('leaf') },
  build(o, m) {
    m.solid(-0.7, 0.7, -0.95, 0.95, 1.1);
    m.toy(
      {
        name: 'tortoise',
        kind: 'once',
        secs: 3.4,
        sound: 'creak',
        says: [
          'He came in for ONE. You know how it is, once you start.',
          'He wanted a conservatory.',
          'He’s waterproof to 2090.',
          '“Take your time,” he said. In March.',
        ],
      },
      () => {
        m.part(
          o.skin,
          (t) => {
            for (const s of SIDES)
              for (const z of [-0.5, 0.52])
                pipe(
                  t,
                  [v(s * 0.5, 0.34, z), v(s * 0.66, 0.1, z * 1.12), v(s * 0.68, 0.0, z * 1.14)],
                  [0.19, 0.17, 0.18],
                  9,
                );
            pipe(t, [v(0, 0.34, 0.85), v(0, 0.24, 1.08)], [0.09, 0.02], 6);
          },
          { gloss: 0.3 },
        );
        m.move({ k: 'bob', way: [0, 0.14, -0.2], every: 3.4 }, () => {
          m.part(
            o.skin,
            (t) => {
              pipe(t, [v(0, 0.42, -0.6), v(0, 0.6, -1.0), v(0, 0.78, -1.14)], [0.19, 0.15, 0.13], 9);
              ball(t, 0, 0.88, -1.22, 0.23, 0.88, 12, 7);
            },
            { gloss: 0.3 },
          );
          eyes(m, 0, 0.98, -1.38, 0.13, 0.075);
          m.part('ink', (t) =>
            pipe(t, bend([-0.12, 0.83, -1.41], [0, 0.76, -1.46], [0.12, 0.83, -1.41], 4), 0.014, 4),
          );
          m.part(
            'snow',
            (t) => {
              for (const s of SIDES)
                pipe(t, [v(s * 0.2, 1.05, -1.3), v(s * 0.05, 1.08, -1.4)], [0.02, 0.03], 5);
            },
            matt,
          );
        });
        // The shell: tiles as they come, and the bare bit still to do.
        const cs = ['coral', 'ivory', 'teal', 'sunflower', 'lagoon', 'tomato'];
        const R = [0.86, 0.72, 1.0] as const;
        const at = (a: number, b: number, k = 1) =>
          v(cos(b) * cos(a) * R[0] * k, 0.36 + sin(a) * R[1] * k, sin(b) * cos(a) * R[2] * k);
        m.part(
          'bark',
          (t) => {
            for (let j = 0; j < 5; j++)
              for (let i = 0; i < 16; i++) {
                const [a0, a1, b0, b1] = [j * 0.314, (j + 1) * 0.314, (i / 16) * TAU, ((i + 1) / 16) * TAU];
                facing(
                  t,
                  j === 4
                    ? [at(a0, b0), at(a0, b1), at(a1, b1)]
                    : [at(a0, b0), at(a0, b1), at(a1, b1), at(a1, b0)],
                  [cos(b0), 0.8, sin(b0)],
                );
              }
            const rim = Array.from({ length: 21 }, (_, i) => at(0, (i / 20) * TAU, 1.02));
            pipe(t, rim, 0.07, 6);
          },
          matt,
        );
        cs.forEach((c, k) =>
          m.part(
            c,
            (t) => {
              for (let j = 0; j < 4; j++) {
                const n = 14 - j * 3;
                for (let i = 0; i < n; i++) {
                  if ((i * 5 + j * 3) % 6 !== k) continue;
                  // (Left out: at the back, on the side they are working from.)
                  if (j < 3 && i / n > 0.5 && i / n < 0.68) continue;
                  const [a0, a1] = [0.06 + j * 0.35, 0.06 + (j + 1) * 0.35 - 0.05];
                  const [b0, b1] = [((i + 0.06) / n) * TAU, ((i + 0.94) / n) * TAU];
                  const q = [at(a0, b0, 1.045), at(a0, b1, 1.045), at(a1, b1, 1.045), at(a1, b0, 1.045)];
                  facing(t, q, [cos(b0), 0.7, sin(b0)]);
                }
              }
            },
            { gloss: 1, crease: 0 },
          ),
        );
      },
    );
    // He has the trowel, the tortoise has the patience.
    m.at({ at: [-1.2, 0, 0.0], deg: -92 }, () => {
      m.toy(
        {
          name: 'tiler',
          kind: 'once',
          secs: 2,
          sound: 'tap',
          says: ['Hold still. …Good lad.', 'I don’t usually do roofs that sneeze.'],
        },
        () =>
          bod(m, {
            shirt: 'sunflower',
            skin: SKINTONES[2],
            hair: HAIRS[0],
            cut: 'short',
            wear: 'overalls',
            left: [66, 4],
            right: [84, -8],
            waves: { arm: 'right', by: 0.3, every: 0.5 },
            holds: {
              right: () => {
                m.part('larch', (t) => rod(t, v(0, 0.02, 0), v(0, -0.1, -0.02), 0.022, 5));
                m.part('chrome', (t) => bx(t, 0, -0.32, -0.03, 0.13, 0.2, 0.012, 0.004), shiny);
              },
            },
          }),
      );
      m.solidRound(0, 0, 0.27, 1.6);
    });
  },
});

/** Try before you buy. */
export const roof = piece({
  id: 'in_i202_2_roof',
  name: 'Roof, being tried on',
  shelf: 'show',
  zero: 'middle',
  solid: 'own',
  params: { skin: skin('coral') },
  build(o, m) {
    m.solidRound(0, 0, 0.34, 1.9);
    m.toy(
      {
        name: 'roof, being tried on',
        kind: 'once',
        secs: 3,
        sound: 'boing',
        says: [
          'A bit big. Has it got a smaller loft?',
          'It’s very me. It’s very over me.',
          'I’ll wear it home. It IS home.',
        ],
      },
      () =>
        m.move({ k: 'swing', axis: [0, 1, 0], at: [0, 0, 0], by: 0.6, every: 1.5 }, () =>
          bod(m, {
            shirt: 'plum',
            skin: SKINTONES[5],
            hair: HAIRS[1],
            cut: 'short',
            left: [158, 34],
            right: [158, 34],
            head: () => {
              const [w, d, h] = [0.52, 0.44, 0.42];
              m.part('ivory', (t) => {
                for (const s of SIDES)
                  facing(
                    t,
                    [
                      v(s * w * 0.86, 0.13, -d * 0.8),
                      v(s * w * 0.86, 0.13, d * 0.8),
                      v(s * w * 0.86, 0.13 + h * 0.85, 0),
                    ],
                    [s, 0, 0],
                  );
                facing(t, [v(-w, 0.12, -d), v(w, 0.12, -d), v(w, 0.12, d), v(-w, 0.12, d)], [0, -1, 0]);
              });
              for (const c of [0, 1])
                m.part(
                  c ? o.skin : `${o.skin}-`,
                  (t) => {
                    for (const s of SIDES)
                      for (let j = 0; j < 4; j++)
                        for (let i = 0; i < 6; i++)
                          if ((i + j) % 2 === c) {
                            const [a, b] = [j / 4, (j + 1) / 4 + 0.06];
                            const [x0, x1] = [-w + (i / 6) * w * 2, -w + ((i + 1) / 6) * w * 2];
                            const y = (k: number, up: number) => 0.13 + h * k + up;
                            facing(
                              t,
                              [
                                v(x0, y(a, 0.045), s * d * (1.06 - a)),
                                v(x1, y(a, 0.045), s * d * (1.06 - a)),
                                v(x1, y(b, 0.0), s * d * (1.06 - b)),
                                v(x0, y(b, 0.0), s * d * (1.06 - b)),
                              ],
                              [0, 1, s],
                            );
                            facing(
                              t,
                              [
                                v(x0, y(a, 0.045), s * d * (1.06 - a)),
                                v(x1, y(a, 0.045), s * d * (1.06 - a)),
                                v(x1, y(a, 0), s * d * (1.06 - a)),
                                v(x0, y(a, 0), s * d * (1.06 - a)),
                              ],
                              [0, -0.2, s],
                            );
                          }
                    if (c) pipe(t, [v(-w - 0.02, 0.17 + h, 0), v(w + 0.02, 0.17 + h, 0)], 0.045, 7);
                  },
                  satin,
                );
              m.part('terracotta', (t) => bx(t, 0.26, 0.42, 0.1, 0.14, 0.34, 0.14, 0.01));
              m.part(
                'steel',
                (t) => {
                  // An aerial, because he may as well.
                  rod(t, v(-0.26, 0.5, 0), v(-0.26, 0.92, 0), 0.01, 4);
                  for (let i = 0; i < 3; i++)
                    rod(
                      t,
                      v(-0.26 - 0.13 + i * 0.03, 0.9 - i * 0.08, 0),
                      v(-0.26 + 0.13 - i * 0.03, 0.9 - i * 0.08, 0),
                      0.009,
                      4,
                    );
                },
                shiny,
              );
            },
          }),
        ),
    );
  },
});

/** Pick one. They all turn round, and are something else on the back. */
export const samples = piece({
  id: 'in_i202_2_samples',
  name: 'Wall of samples',
  shelf: 'walls',
  zero: 'wall',
  params: { skin: skin('teal', 'Board') },
  build(o, m) {
    const s = 0.56;
    m.part(
      o.skin,
      (t) => soft(t, -s * 3 - 0.12, s * 3 + 0.12, -s * 1.5 - 0.12, s * 1.5 + 0.12, -0.05, 0, 0.03),
      satin,
    );
    const cs = ['coral', 'ivory', 'sunflower', 'lagoon', 'ivory', 'tomato'];
    m.toy(
      {
        name: 'samples',
        kind: 'once',
        secs: 2,
        sound: 'tap',
        says: ['Every one of them’s a duck on the back.', 'I’ll take the one that isn’t looking at me.'],
      },
      () => {
        for (let r = 0; r < 3; r++)
          for (let c = 0; c < 6; c++) {
            const [x, y] = [(2.5 - c) * s, (1 - r) * s];
            const k = (c * 5 + r * 7) % 6;
            m.move(
              { k: 'swing', axis: [0, 1, 0], at: [x, y, -0.09], by: 0.5, every: 1, phase: (c + r) * 0.09 },
              () => {
                m.part(cs[k]!, (t) => bx(t, x, y - 0.245, -0.09, 0.49, 0.49, 0.045, 0.015), shiny);
                const ink = ['snow', 'coral', 'tomato', 'snow', 'teal', 'sunflower'][k]!;
                m.part(
                  ink,
                  (t) => {
                    if (k % 3 === 0)
                      for (let i = 0; i < 4; i++)
                        board(
                          t,
                          round(
                            8,
                            0.075,
                            x + cos(i * 1.571 + 0.785) * 0.12,
                            y + sin(i * 1.571 + 0.785) * 0.12,
                          ),
                          -0.122,
                          0.01,
                        );
                    else if (k % 3 === 1) {
                      board(t, round(14, 0.17, x, y), -0.122, 0.01);
                    } else {
                      board(
                        t,
                        [
                          [x - 0.17, y],
                          [x, y - 0.17],
                          [x + 0.17, y],
                          [x, y + 0.17],
                        ],
                        -0.122,
                        0.01,
                      );
                    }
                  },
                  { gloss: 0.8, casts: false },
                );
              },
            );
          }
      },
    );
  },
});

/** Never stop on it. */
export const bench = piece({
  id: 'in_i202_2_bench',
  name: 'Bench in bits',
  shelf: 'seats',
  zero: 'middle',
  solid: 'own',
  params: { w: size('How wide', 2.2, 1.2, 4, 0.1) },
  build(o, m) {
    const cs = ['coral', 'sunflower', 'ivory', 'teal', 'lagoon', 'tomato'];
    m.part('ivory', (t) => soft(t, -o.w / 2, o.w / 2, 0, 0.42, -0.28, 0.28, 0.08), satin);
    cs.forEach((c, k) =>
      m.part(
        c,
        (t) => {
          const n = Math.round(o.w / 0.2);
          for (let i = 0; i < n; i++) {
            for (let r = 0; r < 2; r++)
              if ((i * 5 + r * 2) % 6 === k)
                bx(t, -o.w / 2 + 0.12 + i * 0.2, 0.41, -0.12 + r * 0.24, 0.17, 0.025, 0.2, 0.008);
            for (let r = 0; r < 2; r++)
              if ((i * 5 + r * 3 + 1) % 6 === k)
                bx(t, -o.w / 2 + 0.12 + i * 0.2, 0.05 + r * 0.17, -0.285, 0.17, 0.145, 0.02, 0.006);
          }
        },
        shiny,
      ),
    );
    m.solid(-o.w / 2, o.w / 2, -0.28, 0.28, 0.45);
    m.place([-o.w / 4, 0.44, 0], 'rest', 'sit', 0);
    m.place([o.w / 4, 0.44, 0], 'rest', 'sit', 0);
  },
});

const room: RoomRecipe = {
  v: 1,
  id: 'I202-2',
  name: 'Tile works',
  w: 12.6,
  d: 8.2,
  h: 3.7,
  floor: 'stone',
  paper: 'tiles',
  paint: {
    wall: 'ivory',
    wall2: 'teal',
    trim: 'coral',
    floor: 'sand',
    floor2: 'straw',
    one: 'coral',
    two: 'teal',
    three: 'sunflower',
    wood: 'larch',
  },
  says: [
    'Don’t step on his nose.',
    'I’ve been a tiler all my life. It’s got its ups and grouts.',
    'Custard cream? Fired at nine hundred degrees.',
    'It’s a mosaic. It’s what you call it when you drop them.',
    'Who moved the chin?',
  ],
  openings: [
    { kind: 'door', wall: 'front', along: -3.8, w: 1.6, h: 2.3, c: 'coral' },
    { kind: 'window', wall: 'back', along: -4.6, w: 1.9, h: 1.7, up: 1.4, top: 'arch', bars: 'grid' },
    { kind: 'window', wall: 'left', along: -0.4, w: 2.2, h: 1.7, up: 1.4, top: 'arch', bars: 'grid' },
    { kind: 'window', wall: 'front', along: 3.8, w: 1.8, h: 1.5, up: 1.1 },
    { kind: 'window', wall: 'front', along: 0, w: 1.8, h: 1.5, up: 1.1 },
  ],
  pieces: [
    { p: 'in_i202_2_puzzle', at: [0.6, 0, -1.2], o: { s: 4.2 } },
    { p: 'in_i202_2_kiln', at: [3.9, 0, 2.3], deg: 26 },
    { p: 'in_i202_2_samples', wall: ['back', 0.8, 2.2] },
    { p: 'in_i202_2_tortoise', at: [-3.9, 0, 1.5], deg: -24 },
    { p: 'in_i202_2_roof', at: [-0.9, 0, 2.4], deg: 6 },
    { p: 'in_i202_2_bench', at: [5.1, 0, -2.2], deg: 64 },
    { p: 'in_pallet', at: [-5.2, 0, -1.2], deg: 82, o: { n: 5, of: 'none' } },
    { p: 'in_w2_lunch', at: [-2.8, 0, -1.0], deg: -20, o: { skin: 'two' } },
    { p: 'in_w2_lamp', at: [-3.6, 0, 0.1], o: { drop: 0.8, skin: 'coral' } },
    { p: 'in_w2_lamp', at: [0.6, 0, -0.9], o: { drop: 0.8, skin: 'coral' } },
    { p: 'in_doormat', at: [-3.8, 0, -3.75], o: { w: 1.4 } },
  ],
};
export default room;
