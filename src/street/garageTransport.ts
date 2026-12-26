import { Color } from 'three';
import { busPaint } from '../render/looks';
import { type Chunk, LAMP, TURN, type P3 } from './chunky';
import type { Recipe } from './garage';
import {
  BACK,
  CREAM,
  driver,
  FRONT,
  GLASS,
  helm,
  lamps,
  PAINT,
  rider,
  SEAT,
  TRIM,
  wheel,
} from './garageBits';

/** What carries everybody: a bus and a tram as the city has them, and two boats. */

const DARK = '#2f3b48';
const SHIRTS = ['#e07b39', '#4f9a6a', '#8e5bb5', '#3f6fb5', '#c94c4c', '#e8c547'] as const;

/** The bus of the city's own lines, in whatever it is wearing (the sticker book's looks). */
export const bus: Recipe = {
  size: { half: 5.5, wide: 1.2, tall: 3.3 },
  wheels: { axles: [3.4, -3.7], track: 1.02, radius: 0.55, wide: 0.34 },
  seat: [4.35, 0.66, -0.62],
  get paint() {
    return `#${(busPaint()?.body ?? new Color('#f2b31b')).getHexString()}`;
  },
  body(b, g) {
    const look = busPaint();
    const paint = look?.body ?? '#f2b31b';
    const roof = look?.roof ?? '#f6cf6a';
    b.block([-5.46, 0.36, -1.06], [5.46, 0.64, 1.06], DARK, 0.05);
    b.slice(
      [
        [-5.5, 0.52],
        [5.46, 0.52],
        [5.5, 1.36, 0.06],
        [-5.5, 1.36, 0.06],
      ],
      1.16,
      paint,
      0.1,
    );
    b.slice(
      [
        [-5.5, 2.5, 0.05],
        [5.42, 2.5, 0.05],
        [5.36, 2.98, 0.2],
        [-5.42, 3.02, 0.2],
      ],
      1.15,
      paint,
      0.14,
    );
    b.block([-5.3, 2.96, -0.96], [5.16, 3.08, 0.96], roof, 0.05);
    g.lights(LAMP.window, () =>
      g.block([-5.42, 1.32, -1.1], [5.44, 2.54, 1.1], GLASS, 0.05, [0.02, 0.12, 0.02]),
    );
    if (look?.hoops)
      for (const x of [-4.4, -1.9, 0.6, 3.1])
        for (const s of [1, -1]) {
          b.plate(s, 1.15, 0.03, 0.025, [x, 0.56], [x + 1.1, 1.34], look.hoops);
          b.plate(s, 1.14, 0.03, 0.025, [x, 2.54], [x + 1.1, 2.9], look.hoops);
        }
    b.block([-3.6, 3.04, -0.8], [-1.2, 3.28, 0.8], '#d9dcde', 0.08);
    for (const s of [1, -1]) {
      for (const x of b.fine ? [-5.4, -3.7, -2.1, 1.1, 2.7, 4.36] : [-5.4])
        b.slab([x - 0.06, 1.34, s * 1.09 - 0.04], [x + 0.06, 2.54, s * 1.09 + 0.04], paint);
      b.slab([5.3, 1.34, s * 1.04 - 0.05], [5.44, 2.54, s * 1.04 + 0.05], paint);
    }
    // Its doors, by the kerb.
    for (const x of [3.6, -0.4]) {
      b.slab([x - 0.6, 0.54, 1.1], [x + 0.6, 2.54, 1.19], DARK);
      b.near(() => {
        for (const s of [1, -1])
          b.slab([x + s * 0.29 - 0.23, 0.72, 1.12], [x + s * 0.29 + 0.23, 2.42, 1.205], '#5d7284');
      });
    }
    // Where it goes: somewhere sunny.
    b.block([5.3, 2.56, -0.86], [5.45, 2.9, 0.86], '#23252a', 0.03);
    b.near(() =>
      b.lights(LAMP.sign, () => {
        b.at(
          [5.44, 2.73, -0.58],
          () =>
            b.lathe(
              [
                [0, 0],
                [0.09, 0],
                [0.09, 0.03],
                [0, 0.03],
              ],
              8,
              '#ffb52e',
            ),
          [0, Math.PI / 2, 0],
        );
        for (const [z, w] of [
          [-0.24, 0.13],
          [0.1, 0.13],
          [0.5, 0.18],
        ] as const)
          b.slab([5.44, 2.69, z - w], [5.47, 2.77, z + w], '#ffb52e');
      }),
    );
    lamps(b, 5.51, -5.5, 0.92, 0.82, 0.17, 0.92);
    b.block([5.38, 0.4, -1.1], [5.56, 0.66, 1.1], TRIM, 0.05);
    helm(b, [4.94, 1.62, -0.62], 0.25, 1);
    b.inside(() => {
      b.block([5.0, 1.32, -1], [5.3, 1.46, 0.9], TRIM, 0.04);
      b.block([3.86, 1.3, -0.9], [4.04, 2.02, -0.34], SEAT, 0.06);
    });
    b.near(() => {
      // The dog who goes to the end of the line and back.
      b.at([-3.02, 1.58, 1.2], () => {
        const D = '#a8713f';
        b.block([-0.2, 0, -0.2], [0.18, 0.34, 0.06], D, 0.06);
        b.ball([0.04, 0.48, 0.14], [0.2, 0.18, 0.19], D, 8, 5);
        b.block([0.12, 0.32, 0.04], [0.44, 0.5, 0.26], '#e3c08f', 0.06);
        b.ball([0.44, 0.48, 0.15], [0.05, 0.045, 0.06], '#26282d', 6, 3);
        b.slab([0.2, 0.18, 0.1], [0.34, 0.33, 0.2], '#f28fa0');
        for (const s of [1, -1]) {
          b.at(
            [0, 0.56, 0.14 + s * 0.17],
            () => b.slab([-0.34, -0.1, -0.03], [0.04, 0.06, 0.03], '#7a4d28'),
            [0, 0, -0.15],
          );
          b.ball([0.2, 0.55, 0.14 + s * 0.08], [0.03, 0.035, 0.03], '#26282d', 5, 3);
        }
      });
    });
  },
  wheel: (b) => wheel(b, 0.55, 0.34),
  driver: (b, at) => driver(b, at, '#4a6fa5', '#2f3b48'),
  riders: (b) =>
    (
      [
        [2.1, -0.66],
        [0.3, -0.66],
        [-1.1, 0.66],
        [-4.2, -0.62],
        [-4.7, 0.5],
      ] as const
    ).forEach(([x, z], k) =>
      rider(b, [x, 1.38, z], SHIRTS[k]!, ['#2c2320', '#8a5a2b', '#c99a4b', '#a9a39c'][k % 4]!),
    ),
};

const TRAM = { body: '#efe6cf', skirt: '#2f6b52', roof: '#d9d3c2' };

/** A tram's car: both ends of one are alike, and the middle has no nose. */
function tramCar(b: Chunk, g: Chunk, half: number, nose: boolean): void {
  const front = nose ? half - 0.12 : half;
  b.slice(
    nose
      ? [
          [-half, 0.34],
          [half - 0.3, 0.34],
          [half + 0.02, 0.62, 0.1],
          [half, 1.58, 0.05],
          [-half, 1.58, 0.05],
        ]
      : [
          [-half, 0.34],
          [half, 0.34],
          [half, 1.58, 0.05],
          [-half, 1.58, 0.05],
        ],
    1.22,
    TRAM.body,
    0.1,
  );
  const end = nose ? half - 0.34 : half - 0.04;
  b.slab([-half + 0.04, 0.32, -1.25], [end, 0.92, 1.25], TRAM.skirt);
  b.slab([-half + 0.04, 1.2, -1.25], [nose ? half - 0.1 : end, 1.4, 1.25], TRAM.skirt);
  b.slice(
    nose
      ? [
          [-half, 2.72, 0.04],
          [half - 0.3, 2.72, 0.04],
          [half - 0.42, 3.16, 0.2],
          [-half, 3.26, 0.16],
        ]
      : [
          [-half, 2.72, 0.04],
          [half, 2.72, 0.04],
          [half, 3.26, 0.16],
          [-half, 3.26, 0.16],
        ],
    1.21,
    TRAM.body,
    0.16,
  );
  b.block([-half + 0.3, 3.2, -0.8], [half - 0.9, 3.34, 0.8], TRAM.roof, 0.05);
  g.lights(LAMP.window, () =>
    g.block([-half + 0.05, 1.54, -1.17], [front, 2.76, 1.17], GLASS, 0.05, [0, nose ? 0.26 : 0, 0.01]),
  );
  const posts = nose
    ? [-half + 0.1, -half + 1.7, -half + 4.5, half - 1.7]
    : [-half + 0.1, -1.3, 1.3, half - 0.1];
  for (const s of [1, -1]) {
    for (const x of b.fine ? posts : [])
      b.slab([x - 0.07, 1.56, s * 1.17 - 0.04], [x + 0.07, 2.74, s * 1.17 + 0.04], TRAM.body);
    // Doors, both sides: it goes either way.
    const x = nose ? -half + 3.1 : 0;
    b.slab([x - 0.66, 0.4, s * 1.2 - 0.05], [x + 0.66, 2.74, s * 1.2 + 0.05], TRAM.skirt);
    b.near(() => {
      for (const t of [1, -1])
        b.plate(s, 1.2, 0.04, 0.065, [x + t * 0.32 - 0.25, 0.6], [x + t * 0.32 + 0.25, 2.6], '#5d7284');
    });
  }
  // Its bogies, half hidden.
  for (const x of [-half + 2, half - 2]) {
    b.block([x - 1.1, b.fine ? 0.12 : 0.02, -0.92], [x + 1.1, 0.42, 0.92], '#2b2f33', 0.05);
    b.near(() => {
      for (const t of [1, -1])
        for (const s of [1, -1])
          b.turns(TURN.wheel, [x + t * 0.66, 0.3, s * 0.78], () =>
            b.at(
              [x + t * 0.66, 0.3, s * 0.78],
              () =>
                b.lathe(
                  [
                    [0, -0.07],
                    [0.3, -0.07],
                    [0.3, 0.07],
                    [0, 0.07],
                  ],
                  9,
                  '#4a4e55',
                ),
              [0, s > 0 ? 0 : Math.PI, 0],
            ),
          );
    });
  }
}

/** The end of a tram: a big window, one big lamp, and a bell. */
export const tram: Recipe = {
  size: { half: 4.5, wide: 1.25, tall: 3.4 },
  wheels: { axles: [], track: 0, radius: 0.3, wide: 0.14 },
  seat: [3.14, 0.92, 0],
  paint: TRAM.body,
  body(b, g) {
    tramCar(b, g, 4.5, true);
    b.lights(LAMP.front, () => {
      b.at(
        [4.5, 1.12, 0],
        () =>
          b.lathe(
            [
              [0, 0],
              [0.22, 0],
              [0.19, 0.08],
              [0, 0.1],
            ],
            10,
            FRONT,
          ),
        [0, Math.PI / 2, 0],
      );
      for (const s of [1, -1])
        b.block([4.42, 0.66, s * 0.8 - 0.14], [4.53, 0.84, s * 0.8 + 0.14], FRONT, 0.03);
    });
    b.lights(LAMP.sign, () => b.block([4.06, 2.78, -0.62], [4.24, 3.04, 0.62], '#ffd98a', 0.04));
    b.near(() => {
      for (const s of [1, -1]) b.rod([4.32, 1.54, s * 1.12], [4.07, 2.76, s * 1.11], 0.07, TRAM.body, 4);
      b.inside(() => {
        b.block([3.86, 1.52, -0.9], [4.24, 1.68, 0.9], TRIM, 0.05);
        b.rod([3.92, 1.66, -0.3], [3.86, 1.92, -0.3], 0.035, '#c9a13b', 5, 0.05);
        b.block([2.72, 1.5, -0.24], [2.88, 2.02, 0.24], SEAT, 0.06);
        // Overhead, since whoever drives it is seen from inside: a pale ceiling, two rows of lamps, and loops to hold on to.
        b.lights(LAMP.ceiling, () => b.slab([-4.4, 3.12, -1.08], [3.5, 3.16, 1.08], '#f3e9d0'));
        for (const s of [1, -1]) {
          b.lights(LAMP.sign, () =>
            b.slab([-4, 3.08, s * 0.4 - 0.07], [3.2, 3.13, s * 0.4 + 0.07], '#fff0c9'),
          );
          b.rod([-3.9, 2.94, s * 0.86], [3.1, 2.94, s * 0.86], 0.022, '#e0b545', 5);
          for (let x = 0.7; x < 3; x += 0.62) {
            b.slab([x - 0.02, 2.72, s * 0.86 - 0.012], [x + 0.02, 2.95, s * 0.86 + 0.012], TRIM);
            b.at([x, 2.63, s * 0.86], () =>
              b.lathe(
                [
                  [0.075, -0.014],
                  [0.1, -0.014],
                  [0.1, 0.014],
                  [0.075, 0.014],
                ],
                9,
                '#d8433b',
                true,
              ),
            );
          }
        }
      });
      // The bell on its brow.
      b.at(
        [3.98, 3.12, 0.74],
        () =>
          b.lathe(
            [
              [0, 0],
              [0.12, 0],
              [0.1, 0.09],
              [0.03, 0.15],
              [0, 0.16],
            ],
            8,
            '#e0b545',
          ),
        [-Math.PI / 2, 0, 0],
      );
    });
  },
  wheel: (b) => wheel(b, 0.3, 0.14, '#8f969d'),
  driver: (b, at) => driver(b, at, '#2f6b52', '#23252a'),
  riders: (b) =>
    (
      [
        [0.9, -0.7],
        [-0.5, 0.7],
        [-2.9, -0.7],
        [-3.6, 0.7],
      ] as const
    ).forEach(([x, z], k) => rider(b, [x, 1.56, z], SHIRTS[(k * 2 + 1) % 6]!)),
};

/** Its middle: what takes the current from the wire, and somebody's scarf in the door. */
export const tramMiddle: Recipe = {
  size: { half: 4, wide: 1.25, tall: 4.5 },
  wheels: { axles: [], track: 0, radius: 0.3, wide: 0.14 },
  seat: [0, 0.92, 0],
  paint: TRAM.body,
  body(b, g) {
    tramCar(b, g, 4, false);
    b.block([-0.8, 3.3, -0.7], [0.8, 3.52, 0.7], '#5d636a', 0.05);
    b.rod([-0.6, 3.5, 0], [0.5, 3.98, 0], 0.05, TRIM, 5);
    b.rod([0.5, 3.98, 0], [0, 4.4, 0], 0.04, TRIM, 5);
    b.slab([-0.08, 4.38, -0.7], [0.08, 4.46, 0.7], TRIM);
    b.near(() => {
      const [R, W] = ['#d8433b', '#f7f3ea'];
      for (let k = 0; k < 6; k++)
        b.at(
          [-0.06 - k * 0.015, 1.3 - k * 0.125, 1.29],
          () => b.slab([-0.14, -0.07, -0.03], [0.14, 0.07, 0.03], k % 2 ? W : R),
          [-0.06 - k * 0.02, 0, 0.04 * (k % 3)],
        );
      // Two pigeons who never pay.
      for (const [x, z, turn] of [
        [-2.4, 0.3, 0.6],
        [-2.1, -0.24, 2.6],
      ] as const)
        b.at(
          [x, 3.34, z],
          () => {
            b.ball([0, 0.13, 0], [0.19, 0.12, 0.12], '#8f9aa8', 7, 4);
            b.ball([0.14, 0.29, 0], 0.085, '#5f7f86', 6, 4);
            b.rod([0.2, 0.28, 0], [0.29, 0.26, 0], 0.022, '#e0b545', 4, 0.008);
          },
          [0, turn, 0],
        );
    });
  },
  wheel: (b) => wheel(b, 0.3, 0.14, '#8f969d'),
  riders: (b) =>
    (
      [
        [-2.9, -0.7],
        [-1.9, 0.7],
        [1.9, -0.7],
        [2.8, 0.7],
      ] as const
    ).forEach(([x, z], k) => rider(b, [x, 1.56, z], SHIRTS[k + 1]!, k % 2 ? '#a9a39c' : '#2c2320')),
};

/** A boat's ribs from stern to bow: how wide at the rail and at the keel, and how high the rail is. */
function ribs(
  at: readonly (readonly [x: number, deck: number, foot: number, top: number, keel?: number])[],
  keel: number,
  floor: number,
  thick: number,
): P3[][] {
  return at.map(([x, deck, foot, top, low0 = keel]) => {
    const inner = Math.max(0.015, deck - thick);
    const low = Math.max(low0 + 0.03, Math.min(top - 0.04, floor));
    const base = Math.max(0.01, Math.min(inner, foot + (deck - foot) * 0.45 - thick * 0.6));
    return [
      [x, low0, -foot],
      [x, top, -deck],
      [x, top, -inner],
      [x, low, -base],
      [x, low, base],
      [x, top, inner],
      [x, top, deck],
      [x, low0, foot],
    ];
  });
}

/** A motor boat, and the duck who thinks it is in charge. */
export const motorboat: Recipe = {
  size: { half: 3.1, wide: 1.15, tall: 1.5 },
  wheels: { axles: [], track: 0, radius: 0.3, wide: 0.1 },
  seat: [-0.62, 0.02, 0],
  body(b, g) {
    b.loft(
      ribs(
        [
          [-2.9, 1.04, 0.8, 0.75],
          [-1.6, 1.12, 0.86, 0.76],
          [-0.2, 1.13, 0.82, 0.79],
          [1.2, 0.95, 0.52, 0.85, -0.42],
          [2.3, 0.5, 0.18, 0.95, -0.2],
          [3.1, 0.05, 0.02, 1.06, 0.3],
        ],
        -0.45,
        0.28,
        0.12,
      ),
      [PAINT, CREAM, CREAM, '#d9b98a', CREAM, CREAM, PAINT, PAINT],
    );
    b.block([-2.94, -0.3, -1], [-2.74, 0.7, 1], PAINT, 0.05);
    // A deck over the bow, and a stripe round her.
    b.hexa(
      [
        [0.95, 0.68, -0.86],
        [2.62, 0.84, -0.26],
        [0.95, 0.86, -0.86],
        [2.62, 0.98, -0.26],
        [0.95, 0.68, 0.86],
        [2.62, 0.84, 0.26],
        [0.95, 0.86, 0.86],
        [2.62, 0.98, 0.26],
      ],
      CREAM,
      0.03,
    );
    b.block([-1.02, 0.26, -0.72], [-0.34, 0.66, 0.72], '#c9583f', 0.07);
    b.block([-1.14, 0.3, -0.72], [-0.94, 1.12, 0.72], '#c9583f', 0.08);
    b.block([-2.5, 0.26, -0.86], [-1.84, 0.6, 0.86], '#c9583f', 0.07);
    b.block([0.5, 0.3, -0.8], [0.98, 0.98, 0.8], CREAM, 0.07, [0.14, 0, 0.04]);
    helm(b, [0.36, 0.98, 0], 0.21, 0.5);
    g.hexa(
      [
        [0.84, 0.92, -0.82],
        [0.9, 0.92, -0.82],
        [0.54, 1.38, -0.7],
        [0.6, 1.38, -0.7],
        [0.84, 0.92, 0.82],
        [0.9, 0.92, 0.82],
        [0.54, 1.38, 0.7],
        [0.6, 1.38, 0.7],
      ],
      '#7f97a6',
      0,
    );
    b.near(() => b.rod([0.57, 1.38, -0.72], [0.57, 1.38, 0.72], 0.03, '#c4c9cd', 4));
    // Red to the left, green to the right, white behind.
    b.lights(LAMP.front, () => {
      b.block([2.02, 0.94, -0.34], [2.16, 1.04, -0.22], '#ef5a4a', 0.02);
      b.block([2.02, 0.94, 0.22], [2.16, 1.04, 0.34], '#46c077', 0.02);
      b.near(() => b.rod([-2.76, 0.7, 0.7], [-2.76, 1.34, 0.7], 0.022, '#c4c9cd', 4));
      b.near(() => b.ball([-2.76, 1.4, 0.7], 0.065, FRONT, 6, 4));
    });
    // The motor.
    b.block([-3.3, 0.5, -0.24], [-2.82, 1.12, 0.24], '#33383f', 0.1);
    b.slab([-3.2, -0.5, -0.07], [-2.98, 0.52, 0.07], '#33383f');
    b.near(() => {
      b.slab([-3.31, 0.86, -0.2], [-2.84, 0.94, 0.245], BACK);
      for (const s of [1, -1]) b.ball([-1.6, 0.42, s * 1.18], [0.13, 0.22, 0.13], '#f2ede0', 7, 5);
    });
    b.at([2.72, 1.0, 0], () => {
      b.ball([0, 0.14, 0], [0.27, 0.17, 0.2], '#f7c948', 9, 5);
      b.ball([0.13, 0.41, 0], [0.16, 0.16, 0.15], '#f7c948', 8, 5);
      b.near(() => {
        b.block([0.24, 0.35, -0.08], [0.4, 0.42, 0.08], '#ef8a2c', 0.025);
        b.rod([-0.2, 0.18, 0], [-0.36, 0.32, 0], 0.09, '#f7c948', 5, 0.02);
        for (const s of [1, -1]) b.ball([0.24, 0.46, s * 0.075], 0.025, '#26282d', 5, 3);
        b.block([0, 0.54, -0.13], [0.24, 0.6, 0.13], '#f6f6f2', 0.02);
        b.block([-0.02, 0.58, -0.1], [0.16, 0.68, 0.1], '#28406f', 0.03);
      });
    });
  },
  wheel: (b) => wheel(b, 0.3, 0.1),
  driver: (b, at) => driver(b, at, '#f4f4f0', '#28406f'),
};

/** One oar, from its own rowlock (its zero) out over the water. */
function oar(s: 1 | -1) {
  return (b: Chunk): void => {
    b.rod([0, 0.12, -s * 0.5], [0, -0.46, s * 1.55], 0.035, '#c79a62', 5);
    b.hexa(
      [
        [-0.09, -0.5, s * 1.5],
        [0.09, -0.5, s * 1.5],
        [-0.09, -0.42, s * 1.5],
        [0.09, -0.42, s * 1.5],
        [-0.12, -0.72, s * 2.1],
        [0.12, -0.72, s * 2.1],
        [-0.12, -0.66, s * 2.1],
        [0.12, -0.66, s * 2.1],
      ],
      '#d8433b',
      0.02,
    );
  };
}

/** A rowing boat. The fishing has gone about as well as usual. */
export const rowboat: Recipe = {
  size: { half: 2, wide: 0.8, tall: 1 },
  wheels: { axles: [], track: 0, radius: 0.3, wide: 0.1 },
  // Whoever rows looks back at where they have been.
  seat: [-0.1, -0.2, 0],
  facing: Math.PI,
  body(b) {
    b.loft(
      ribs(
        [
          [-1.95, 0.52, 0.3, 0.64],
          [-1.1, 0.72, 0.44, 0.58],
          [-0.2, 0.78, 0.5, 0.55],
          [0.8, 0.66, 0.38, 0.58],
          [1.6, 0.32, 0.12, 0.66, -0.2],
          [2.02, 0.04, 0.015, 0.76, 0.1],
        ],
        -0.3,
        0.16,
        0.08,
      ),
      [PAINT, '#f2e7cf', '#a87f52', '#a87f52', '#a87f52', '#f2e7cf', PAINT, PAINT],
    );
    b.block([-1.99, -0.2, -0.5], [-1.86, 0.62, 0.5], PAINT, 0.04);
    for (const [x, w] of [
      [-1.35, 0.52],
      [-0.1, 0.62],
      [1, 0.42],
    ] as const)
      b.block([x - 0.16, 0.36, -w], [x + 0.16, 0.44, w], '#c79a62', 0.02);
    b.near(() => {
      for (const s of [1, -1]) b.rod([-0.52, 0.5, s * 0.75], [-0.52, 0.67, s * 0.75], 0.035, '#8f969d', 5);
      b.rod([1.9, 0.72, 0], [2.06, 0.78, 0], 0.04, '#8f969d', 5);
    });
    b.lights(LAMP.front, () =>
      b.at(
        [1.36, 0.62, 0],
        () =>
          b.lathe(
            [
              [0, 0],
              [0.1, 0],
              [0.12, 0.2],
              [0.05, 0.26],
              [0, 0.27],
            ],
            7,
            '#ffd98a',
          ),
        [-Math.PI / 2, 0, 0],
      ),
    );
    // A rod over the stern, a line, and a boot.
    b.rod([-1.3, 0.46, 0.3], [-2.56, 1.42, 0.42], 0.028, '#8a5a34', 5, 0.014);
    b.near(() => {
      b.rod([-2.56, 1.42, 0.42], [-2.56, 0.82, 0.42], 0.009, '#f4f4f0', 3);
      b.at([-2.56, 0.5, 0.42], () => {
        b.block([-0.1, 0.06, -0.09], [0.1, 0.36, 0.09], '#5c3d2a', 0.04);
        b.block([-0.32, -0.06, -0.095], [0.1, 0.12, 0.095], '#5c3d2a', 0.05);
        b.slab([-0.33, -0.09, -0.1], [0.11, -0.04, 0.1], '#23252a');
      });
    });
    // What to bail with.
    b.at(
      [0.56, 0.17, 0.12],
      () =>
        b.lathe(
          [
            [0, 0],
            [0.11, 0],
            [0.15, 0.24],
            [0.12, 0.24],
            [0, 0.2],
          ],
          8,
          '#5aa9d6',
        ),
      [-Math.PI / 2, 0, 0],
    );
  },
  wheel: (b) => wheel(b, 0.3, 0.1),
  moving: [
    { turn: TURN.left, at: [-0.52, 0.64, -0.75], make: oar(-1) },
    { turn: TURN.right, at: [-0.52, 0.64, 0.75], make: oar(1) },
  ],
  driver: (b, at) => b.at(at, () => driver(b, [0, 0, 0], '#c94c4c', '#e8d3ac'), [0, Math.PI, 0]),
};
