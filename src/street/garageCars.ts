import { type Chunk, LAMP, TURN } from './chunky';
import type { Recipe } from './garage';
import {
  arc,
  BLUE,
  CREAM,
  driver,
  GLASS,
  helm,
  house,
  lamps,
  PAINT,
  PALE,
  SEAT,
  TRIM,
  TYRE,
  wheel,
} from './garageBits';

/** Cars, and what is built like one: a joke each. */

/** A small van's or a car's bumpers, front and back. */
function bumpers(b: Chunk, half: number, w: number, y0 = 0.28, y1 = 0.5, color: string = TRIM): void {
  b.block([-half, y0, -w], [-half + 0.22, y1, w], color, 0.06);
  b.block([half - 0.22, y0, -w], [half, y1, w], color, 0.06);
}

/** The usual car's lower half: a bonnet, a belt and a boot. */
function hull(
  b: Chunk,
  half: number,
  w: number,
  belt: number,
  nose: number,
  tail: number,
  paint = PAINT,
): void {
  b.slice(
    [
      [-half + 0.06, 0.34, 0],
      [half - 0.06, 0.34, 0],
      [half - 0.02, nose, 0.18],
      [half * 0.42, belt, 0.16],
      [-half * 0.62, belt, 0.12],
      [-half + 0.02, tail, 0.14],
    ],
    w,
    paint,
    0.14,
    { from: 0.6, by: 0.08 },
  );
}

/** Door lines and handles, both sides. */
function doors(b: Chunk, xs: readonly number[], y0: number, y1: number, w: number): void {
  b.near(() => {
    for (const s of [1, -1]) {
      for (const x of xs) b.slab([x - 0.012, y0, s * w - 0.02], [x + 0.012, y1, s * w + 0.012], '#8d9197');
      for (const x of xs.slice(0, -1))
        b.slab([x + 0.08, y1 - 0.14, s * w - 0.02], [x + 0.26, y1 - 0.09, s * w + 0.035], TRIM);
    }
  });
}

/** A round little car with a key in its back, wound up and ready to go. */
export const bubble: Recipe = {
  size: { half: 1.4, wide: 0.8, tall: 1.72 },
  wheels: { axles: [0.84, -0.84], track: 0.7, radius: 0.35, wide: 0.24 },
  seat: [-0.18, -0.3, 0],
  body(b) {
    b.slice(
      [
        [-1.24, 0.3],
        [1.24, 0.3],
        [1.38, 0.52, 0.12],
        [1.2, 0.86, 0.16],
        [0.72, 0.98, 0.12],
        [-0.9, 1, 0.14],
        [-1.28, 0.84, 0.16],
        [-1.38, 0.5, 0.12],
      ],
      0.78,
      PAINT,
      0.16,
    );
    b.slice(
      [
        [-0.66, 1.52],
        [0.36, 1.52],
        [0.24, 1.66],
        [-0.1, 1.72],
        [-0.46, 1.68],
      ],
      0.56,
      CREAM,
      0.1,
    );
    b.near(() => {
      for (const s of [1, -1]) {
        b.rod([0.84, 0.96, s * 0.68], [0.36, 1.54, s * 0.52], 0.04, PAINT, 4);
        b.rod([-0.94, 0.96, s * 0.68], [-0.64, 1.54, s * 0.52], 0.05, PAINT, 4);
        // Mudguards.
        b.slice(arc(0.84, 0.33, 0.45, 0, 180, 5), 0.11, CREAM, 0.03, undefined, s * 0.74);
        b.slice(arc(-0.84, 0.33, 0.45, 0, 180, 5), 0.11, CREAM, 0.03, undefined, s * 0.74);
      }
      // It is pleased to see you.
      for (const [y, z] of [
        [0.5, 0.26],
        [0.45, 0.1],
        [0.45, -0.1],
        [0.5, -0.26],
      ] as const)
        b.slab([1.34, y - 0.03, z - 0.09], [1.395, y + 0.03, z + 0.09], TRIM);
    });
    for (const s of [1, -1]) {
      b.lights(LAMP.front, () => b.ball([1.22, 0.86, s * 0.46], [0.14, 0.19, 0.19], '#fff3cf', 9, 6));
      b.near(() => b.ball([1.345, 0.84, s * 0.43], [0.03, 0.08, 0.08], '#26282d', 6, 4));
      b.lights(LAMP.back, () => b.ball([-1.3, 0.74, s * 0.52], [0.07, 0.1, 0.1], '#c8322b', 7, 4));
    }
    helm(b, [0.36, 1.06, 0], 0.17);
  },
  glass(g) {
    g.slice(
      [
        [-0.94, 0.92],
        [0.86, 0.92],
        [0.36, 1.56],
        [-0.62, 1.56],
      ],
      0.7,
      GLASS,
      0.08,
      { from: 0.92, by: 0.24 },
    );
  },
  wheel: (b) => wheel(b, 0.35, 0.24, '#f3ead6'),
  moving: [
    {
      turn: TURN.key,
      at: [-1.38, 0.72, 0],
      make(b) {
        b.rod([0.1, 0, 0], [-0.36, 0, 0], 0.045, '#c9a13b', 6);
        for (const s of [1, -1])
          b.at(
            [-0.46, s * 0.2, 0],
            () =>
              b.lathe(
                [
                  [0.09, -0.04],
                  [0.2, -0.04],
                  [0.2, 0.04],
                  [0.09, 0.04],
                ],
                9,
                '#e0b545',
                true,
              ),
            [0, 0, 0],
          );
      },
    },
  ],
};

/** The family car, off on holiday with everything, the kitchen sink too. */
export const estate: Recipe = {
  size: { half: 2.35, wide: 0.92, tall: 2.35 },
  wheels: { axles: [1.42, -1.42], track: 0.83, radius: 0.4, wide: 0.26 },
  seat: [-0.05, -0.27, -0.38],
  body(b, g) {
    hull(b, 2.35, 0.92, 0.98, 0.9, 0.98);
    house(
      b,
      g,
      { x0: -2.2, x1: 1.02, y0: 0.98, y1: 1.56, w: 0.84, back: 0.22, front: 0.62, side: 0.12 },
      PAINT,
      PAINT,
      -0.75,
    );
    // Wood down its sides.
    for (const s of [1, -1])
      b.block([-2.1, 0.56, s * 0.9 - 0.04], [0.95, 0.84, s * 0.9 + 0.04], '#a8713f', 0.03);
    bumpers(b, 2.35, 0.84);
    lamps(b, 2.34, -2.34, 0.7, 0.66, 0.15, 0.78);
    doors(b, [0.86, -0.1, -1], 0.42, 0.96, 0.9);
    // On the roof: two cases, a rubber ring and the sink.
    b.block([-1.72, 1.7, -0.62], [0.12, 1.76, 0.62], TRIM, 0.02);
    b.block([-1.62, 1.76, -0.56], [-0.72, 2.08, 0.1], '#8c4b2f', 0.07);
    b.block([-0.66, 1.76, -0.58], [0.04, 2, -0.02], '#2f7f86', 0.06);
    b.near(() => {
      b.at(
        [-1.16, 1.86, 0.36],
        () =>
          b.lathe(
            [
              [0.17, -0.07],
              [0.29, -0.09],
              [0.33, 0],
              [0.29, 0.09],
              [0.17, 0.07],
            ],
            12,
            '#f28fb1',
            true,
          ),
        [Math.PI / 2, 0, 0],
      );
      b.slab([-1.3, 2.08, -0.28], [-1.04, 2.13, -0.18], '#5c2f1c');
      // (A sink: four sides and a tap.)
      b.block([-0.64, 1.76, 0.06], [0.04, 2.04, 0.58], PALE, 0.05);
      b.slab([-0.56, 2.02, 0.14], [-0.04, 2.05, 0.5], '#9fb4bd');
      b.rod([-0.6, 2, 0.32], [-0.6, 2.24, 0.32], 0.035, '#c4c9cd', 5);
      b.rod([-0.62, 2.23, 0.32], [-0.38, 2.19, 0.32], 0.035, '#c4c9cd', 5);
    });
    helm(b, [0.5, 1.02, -0.38]);
    b.inside(() => {
      b.block([0.42, 0.94, -0.76], [0.78, 1.06, 0.76], TRIM, 0.04);
      for (const s of [1, -1])
        b.block([-0.42, 0.9, s * 0.38 - 0.21], [-0.27, 1.16, s * 0.38 + 0.21], SEAT, 0.06);
    });
  },
  wheel: (b) => wheel(b, 0.4, 0.26),
};

/** Open to the sun, and dressed for it. */
export const cabrio: Recipe = {
  size: { half: 2.05, wide: 0.9, tall: 1.46 },
  wheels: { axles: [1.28, -1.24], track: 0.81, radius: 0.39, wide: 0.26 },
  seat: [-0.42, -0.34, -0.36],
  body(b, g) {
    b.slice(
      [
        [-2, 0.32],
        [2, 0.32],
        [2.04, 0.78, 0.18],
        [0.72, 0.96, 0.12],
        [0.62, 0.52, 0.04],
        [-0.86, 0.52, 0.04],
        [-0.9, 0.98, 0.1],
        [-1.94, 0.88, 0.18],
      ],
      0.9,
      PAINT,
      0.1,
    );
    for (const s of [1, -1]) b.block([-1, 0.44, s * 0.82 - 0.08], [0.82, 0.94, s * 0.82 + 0.08], PAINT, 0.06);
    b.block([-1.24, 0.92, -0.72], [-0.84, 1.08, 0.72], '#7a4a3a', 0.08);
    bumpers(b, 2.05, 0.82, 0.28, 0.46, '#c4c9cd');
    lamps(b, 2.02, -2, 0.64, 0.64, 0.14, 0.7);
    for (const s of [1, -1]) {
      b.block([-0.78, 0.5, s * 0.38 - 0.28], [-0.12, 0.64, s * 0.38 + 0.28], '#c9583f', 0.05);
      b.block([-0.92, 0.5, s * 0.38 - 0.28], [-0.7, 1.24, s * 0.38 + 0.28], '#c9583f', 0.08);
    }
    b.near(() => {
      b.block([0.42, 0.74, -0.74], [0.72, 0.99, 0.74], TRIM, 0.05);
      b.rod([0.68, 0.96, 0.7], [0.4, 1.42, 0.62], 0.035, PAINT, 4);
      b.rod([0.68, 0.96, -0.7], [0.4, 1.42, -0.62], 0.035, PAINT, 4);
      b.rod([0.4, 1.42, -0.64], [0.4, 1.42, 0.64], 0.035, PAINT, 4);
    });
    // The sunglasses, pushed up on its nose.
    b.at(
      [1.5, 1, 0],
      () => {
        for (const s of [1, -1]) {
          b.block([-0.06, -0.12, s * 0.4 - 0.3], [0.06, 0.22, s * 0.4 + 0.3], '#d8433b', 0.05, [0, 0, 0.03]);
          b.block([0.03, -0.07, s * 0.4 - 0.24], [0.09, 0.17, s * 0.4 + 0.24], '#20242c', 0.03);
          b.near(() => b.rod([-0.03, 0.12, s * 0.68], [-0.72, 0.02, s * 0.7], 0.03, '#d8433b', 4));
        }
        b.slab([-0.04, 0.08, -0.13], [0.05, 0.15, 0.13], '#d8433b');
      },
      [0, 0, 0.32],
    );
    helm(b, [0.12, 0.98, -0.36]);
    g.hexa(
      [
        [0.66, 0.94, -0.7],
        [0.7, 0.94, -0.7],
        [0.38, 1.42, -0.62],
        [0.42, 1.42, -0.62],
        [0.66, 0.94, 0.7],
        [0.7, 0.94, 0.7],
        [0.38, 1.42, 0.62],
        [0.42, 1.42, 0.62],
      ],
      '#7f97a6',
      0,
    );
  },
  wheel: (b) => wheel(b, 0.39, 0.26, '#f2ede0'),
};

/** Off to the show, with the favourite in the back. */
export const pickup: Recipe = {
  size: { half: 2.55, wide: 0.98, tall: 1.98 },
  wheels: { axles: [1.62, -1.5], track: 0.88, radius: 0.49, wide: 0.34 },
  seat: [0.36, -0.12, -0.4],
  body(b, g) {
    b.slice(
      [
        [-0.36, 0.46, 0],
        [2.48, 0.46, 0],
        [2.53, 1.1, 0.22],
        [1.36, 1.24, 0.14],
        [-0.36, 1.24],
      ],
      0.96,
      PAINT,
      0.14,
      { from: 0.8, by: 0.06 },
    );
    b.block([-2.5, 0.46, -0.96], [-0.3, 0.72, 0.96], PAINT, 0.08);
    for (const s of [1, -1])
      b.block([-2.5, 0.6, s * 0.88 - 0.08], [-0.3, 1.16, s * 0.88 + 0.08], PAINT, 0.06);
    b.block([-2.52, 0.6, -0.9], [-2.36, 1.1, 0.9], PAINT, 0.05);
    b.block([-2.4, 0.7, -0.84], [-0.34, 0.76, 0.84], '#d9b45e', 0);
    house(
      b,
      g,
      { x0: -0.32, x1: 1.34, y0: 1.24, y1: 1.84, w: 0.88, back: 0.1, front: 0.5, side: 0.12 },
      PAINT,
    );
    bumpers(b, 2.55, 0.9, 0.36, 0.6, '#c4c9cd');
    lamps(b, 2.53, -2.53, 0.86, 0.72, 0.16, 0.86);
    doors(b, [1.06, 0], 0.6, 1.2, 0.95);
    b.near(() => {
      b.block([2.44, 0.7, -0.5], [2.56, 1, 0.5], TRIM, 0.03);
      b.inside(() => b.block([0.84, 1.2, -0.8], [1.12, 1.32, 0.8], TRIM, 0.04));
    });
    helm(b, [0.84, 1.24, -0.4]);
    // The cow: she likes the wind in her ears.
    b.at([-1.36, 0.76, 0], () => {
      b.block([-0.72, 0.36, -0.36], [0.5, 1, 0.36], '#f7f3ea', 0.16);
      for (const x of [-0.52, 0.28])
        for (const s of [1, -1])
          b.slab([x - 0.1, 0, s * 0.22 - 0.1], [x + 0.1, 0.42, s * 0.22 + 0.1], '#f7f3ea');
      b.at(
        [0.62, 1.16, -0.1],
        () => {
          b.block([-0.24, -0.24, -0.22], [0.22, 0.24, 0.22], '#f7f3ea', 0.09);
          b.block([0.12, -0.26, -0.2], [0.42, 0.02, 0.2], '#f2a9a4', 0.09);
          b.near(() => {
            for (const s of [1, -1]) {
              b.slab([-0.14, 0.08, s * 0.32 - 0.12], [-0.04, 0.2, s * 0.32 + 0.12], '#3a2c26');
              b.rod([-0.1, 0.2, s * 0.13], [-0.06, 0.4, s * 0.2], 0.045, '#d8c9a0', 5, 0.015);
              b.ball([0.2, 0.08, s * 0.17], [0.05, 0.06, 0.05], '#26282d', 5, 4);
            }
          });
        },
        [0, 0.5, 0.05],
      );
      b.near(() => {
        b.block([-0.5, 0.66, -0.38], [-0.06, 1.02, -0.1], '#3a2c26', 0.08);
        b.block([-0.3, 0.5, 0.1], [0.24, 0.94, 0.38], '#3a2c26', 0.08);
        b.rod([-0.7, 0.9, 0], [-0.86, 0.44, 0.06], 0.04, '#f7f3ea', 5);
      });
    });
  },
  wheel: (b) => wheel(b, 0.49, 0.34, '#f3ead6'),
};

/** A cab: squares down its side, a sign that glows, and somebody's packing not quite in the case. */
export const taxi: Recipe = {
  size: { half: 2.25, wide: 0.92, tall: 2.12 },
  wheels: { axles: [1.4, -1.38], track: 0.83, radius: 0.4, wide: 0.26 },
  seat: [-0.1, -0.24, -0.38],
  paint: '#f2b81c',
  body(b, g) {
    const Y = '#f2b81c';
    hull(b, 2.25, 0.92, 1, 0.92, 0.94, Y);
    house(
      b,
      g,
      { x0: -1.62, x1: 1.06, y0: 1, y1: 1.6, w: 0.84, back: 0.36, front: 0.56, side: 0.12 },
      Y,
      Y,
      -0.3,
    );
    for (const s of [1, -1]) {
      b.plate(s, 0.9, 0.03, 0.025, [-1.9, 0.69], [1.25, 0.87], '#23252a');
      b.near(() => {
        for (let k = 0; k < 9; k++) {
          const x = -1.88 + k * 0.345;
          const y = k % 2 ? 0.78 : 0.7;
          b.plate(s, 0.9, 0.02, 0.035, [x, y], [x + 0.345, y + 0.08], '#fbf6e6');
        }
      });
    }
    bumpers(b, 2.25, 0.84);
    lamps(b, 2.24, -2.23, 0.7, 0.66, 0.15, 0.74);
    doors(b, [0.84, -0.3, -1.2], 0.42, 0.98, 0.9);
    // Its sign.
    b.block([0.06, 1.68, -0.34], [0.26, 1.74, 0.34], '#23252a', 0.02);
    b.lights(LAMP.sign, () =>
      b.block([0.02, 1.73, -0.38], [0.3, 1.95, 0.38], '#fff0b0', 0.05, [0.05, 0.05, 0.04]),
    );
    b.near(() => {
      // TAXI, as well as four letters go into a few blocks.
      for (const s of [1, -1])
        for (const [z, wide] of [
          [-0.24, 0.05],
          [-0.08, 0.035],
          [0.08, 0.035],
          [0.24, 0.025],
        ] as const)
          b.slab(
            [0.16 + s * 0.11 - 0.02, 1.79, z - wide],
            [0.16 + s * 0.11 + 0.02, 1.89, z + wide],
            '#23252a',
          );
    });
    // The case on the roof, shut on a striped sock.
    b.block([-1.18, 1.69, -0.46], [-0.3, 2.06, 0.46], '#9c5a35', 0.08);
    b.near(() => {
      b.slab([-1.0, 1.7, -0.48], [-0.9, 2.085, 0.48], '#e6cf9a');
      b.slab([-0.58, 1.7, -0.48], [-0.48, 2.085, 0.48], '#e6cf9a');
      const sock = ['#d8433b', '#f7f3ea', '#d8433b', '#f7f3ea', '#d8433b'];
      sock.forEach((c, k) =>
        b.slab([-1.27 - k * 0.012, 1.88 - k * 0.09, 0.08], [-1.15 - k * 0.012, 1.97 - k * 0.09, 0.26], c),
      );
      b.slab([-1.44, 1.43, 0.08], [-1.2, 1.53, 0.26], '#d8433b');
    });
    b.inside(() => {
      b.block([0.5, 0.96, -0.76], [0.84, 1.08, 0.76], TRIM, 0.04);
      for (const s of [1, -1])
        b.block([-0.48, 0.92, s * 0.38 - 0.21], [-0.33, 1.18, s * 0.38 + 0.21], SEAT, 0.06);
    });
    helm(b, [0.4, 1.04, -0.38]);
  },
  wheel: (b) => wheel(b, 0.4, 0.26, '#f3d987'),
  driver: (b, at) => driver(b, at, '#4f7d5a', '#5a6470'),
};

/** The police: a blue bar, a badge, and elevenses on the boot. */
export const police: Recipe = {
  size: { half: 2.2, wide: 0.92, tall: 1.95 },
  wheels: { axles: [1.4, -1.38], track: 0.83, radius: 0.4, wide: 0.26 },
  seat: [-0.14, -0.27, -0.38],
  paint: '#f2f4f7',
  beacons: { at: [-0.12, 1.86, 0], out: 0.42 },
  body(b, g) {
    const W = '#f2f4f7';
    hull(b, 2.2, 0.92, 0.98, 0.9, 0.94, W);
    house(
      b,
      g,
      { x0: -1.48, x1: 1.02, y0: 0.98, y1: 1.56, w: 0.84, back: 0.36, front: 0.6, side: 0.12 },
      W,
      W,
      -0.34,
    );
    for (const s of [1, -1]) {
      b.block([-2.05, 0.6, s * 0.9 - 0.03], [2, 0.82, s * 0.9 + 0.03], BLUE, 0.025);
      b.near(() =>
        b.at(
          [0.26, 0.72, s * 0.94],
          () =>
            b.lathe(
              [
                [0, -0.03],
                [0.17, -0.03],
                [0.14, 0.03],
                [0, 0.03],
              ],
              5,
              '#f2c53a',
            ),
          [0, s > 0 ? 0 : Math.PI, Math.PI / 2],
        ),
      );
    }
    bumpers(b, 2.2, 0.84);
    lamps(b, 2.19, -2.18, 0.7, 0.66, 0.15, 0.7);
    doors(b, [0.8, -0.34, -1.16], 0.42, 0.96, 0.9);
    b.block([-0.26, 1.63, -0.6], [0.04, 1.71, 0.6], TRIM, 0.03);
    b.lights(LAMP.blueA, () => b.block([-0.28, 1.69, 0.1], [0.06, 1.9, 0.62], BLUE, 0.06));
    b.lights(LAMP.blueB, () => b.block([-0.28, 1.69, -0.62], [0.06, 1.9, -0.1], BLUE, 0.06));
    b.near(() => b.rod([-1.3, 1.55, 0.6], [-1.42, 2.1, 0.62], 0.015, TRIM, 4));
    b.inside(() => {
      b.block([0.44, 0.94, -0.76], [0.8, 1.06, 0.76], TRIM, 0.04);
      for (const s of [1, -1])
        b.block([-0.5, 0.9, s * 0.38 - 0.21], [-0.35, 1.16, s * 0.38 + 0.21], '#3d4a63', 0.06);
    });
    // Somebody put a doughnut down for a moment.
    b.at(
      [-1.78, 1.1, 0.08],
      () => {
        b.lathe(
          [
            [0.1, -0.1],
            [0.32, -0.1],
            [0.38, 0],
            [0.33, 0.06],
            [0.1, 0.06],
          ],
          12,
          '#d99a55',
          true,
        );
        b.near(() => {
          b.lathe(
            [
              [0.09, 0.03],
              [0.36, 0.03],
              [0.3, 0.12],
              [0.15, 0.12],
            ],
            12,
            '#f28fb1',
            true,
          );
          for (let k = 0; k < 7; k++) {
            const a = k * 0.9 + 0.2;
            b.at(
              [Math.cos(a) * 0.22, Math.sin(a) * 0.22, 0.12],
              () =>
                b.slab(
                  [-0.045, -0.012, -0.01],
                  [0.045, 0.012, 0.02],
                  ['#fdf6e3', '#5aa9d6', '#f7c948'][k % 3]!,
                ),
              [0, 0, a * 2.3],
            );
          }
        });
      },
      [-Math.PI / 2 + 0.1, 0, 0.08],
    );
    helm(b, [0.38, 1.02, -0.38]);
  },
  wheel: (b) => wheel(b, 0.4, 0.26),
  driver: (b, at) => driver(b, at, '#3a5ea8', '#28406f'),
};

/** Two wheels, a loud little horn, and five pizzas to be there while they are hot. */
export const scooter: Recipe = {
  size: { half: 0.98, wide: 0.36, tall: 1.3 },
  wheels: { axles: [0.68, -0.62], track: 0, radius: 0.3, wide: 0.19 },
  seat: [-0.16, 0.06, 0],
  body(b) {
    b.block([-0.32, 0.22, -0.19], [0.5, 0.33, 0.19], PAINT, 0.05);
    b.slice(
      [
        [-0.94, 0.5, 0.12],
        [-0.3, 0.26, 0.06],
        [-0.12, 0.3, 0.04],
        [-0.14, 0.72, 0.08],
        [-0.9, 0.72, 0.14],
      ],
      0.21,
      PAINT,
      0.07,
    );
    b.block([-0.78, 0.7, -0.16], [0.02, 0.81, 0.16], SEAT, 0.05);
    b.hexa(
      [
        [0.4, 0.28, -0.24],
        [0.5, 0.28, -0.24],
        [0.26, 0.96, -0.2],
        [0.36, 0.96, -0.2],
        [0.4, 0.28, 0.24],
        [0.5, 0.28, 0.24],
        [0.26, 0.96, 0.2],
        [0.36, 0.96, 0.2],
      ],
      PAINT,
      0.04,
    );
    b.rod([0.66, 0.3, 0], [0.24, 1.1, 0], 0.05, '#c4c9cd', 6);
    b.slice(arc(0.68, 0.3, 0.38, 20, 165, 5), 0.12, PAINT, 0.03);
    b.rod([0.24, 1.06, -0.32], [0.24, 1.06, 0.32], 0.035, TRIM, 6);
    b.block([0.18, 0.96, -0.12], [0.42, 1.16, 0.12], PAINT, 0.05);
    b.lights(LAMP.front, () => b.ball([0.42, 1.06, 0], [0.05, 0.09, 0.09], '#fff3cf', 8, 4));
    b.lights(LAMP.back, () => b.block([-0.98, 0.56, -0.08], [-0.9, 0.68, 0.08], '#c8322b', 0.02));
    b.near(() => {
      for (const s of [1, -1]) {
        b.rod([0.24, 1.08, s * 0.26], [0.2, 1.32, s * 0.34], 0.012, '#c4c9cd', 4);
        b.ball([0.2, 1.34, s * 0.35], [0.02, 0.06, 0.07], '#9fb4bd', 6, 4);
        b.rod([-0.6, 0.27, s * 0.12], [-0.66, 0.5, s * 0.14], 0.03, '#c4c9cd', 4);
      }
    });
    // The pizzas: the higher, the less straight.
    for (let k = 0; k < 5; k++) {
      const off = [0, 0.02, -0.02, 0.05, -0.06][k]!;
      b.at(
        [-0.66 + off * 0.5, 0.84 + k * 0.095, off],
        () => b.slab([-0.24, 0, -0.24], [0.24, 0.085, 0.24], k % 2 ? '#e8d3ac' : '#d9b98a'),
        [0, off * 4, 0],
      );
    }
    b.near(() =>
      b.at(
        [-0.69, 1.32, -0.06],
        () =>
          b.lathe(
            [
              [0, -0.005],
              [0.13, -0.005],
              [0.13, 0.012],
              [0, 0.012],
            ],
            8,
            '#d8433b',
          ),
        [Math.PI / 2, 0, 0],
      ),
    );
  },
  wheel: (b) => wheel(b, 0.3, 0.19, '#f2ede0'),
  driver: (b, at) => {
    driver(b, at, '#d8433b', '#f7f3ea');
    b.at(at, () => {
      for (const s of [1, -1]) {
        b.rod([0, 0.76, s * 0.13], [0.42, 0.7, s * 0.17], 0.085, '#3a4150', 5);
        b.rod([0.42, 0.72, s * 0.17], [0.44, 0.3, s * 0.17], 0.075, '#3a4150', 5);
        b.block([0.36, 0.26, s * 0.17 - 0.07], [0.62, 0.36, s * 0.17 + 0.07], TYRE, 0.03);
      }
    });
  },
};
