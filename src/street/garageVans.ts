import { type Chunk, LAMP } from './chunky';
import type { Recipe } from './garage';
import { BLUE, CREAM, driver, GLASS, helm, house, lamps, PAINT, PALE, SEAT, TRIM, wheel } from './garageBits';

/** Vans and lorries: the city's own services as they look from the pavement, and two that come to the door. */

const RED = '#d0342c';

/** A van's or a lorry's cab with its nose at `half`: from `back`, up to `top`, its windows above `belt`. */
function cab(
  b: Chunk,
  g: Chunk,
  o: { half: number; back: number; low: number; belt: number; top: number; w: number; rake?: number },
  paint: string,
  roof = paint,
): void {
  const { half, back, low, belt, top, w, rake = 0.3 } = o;
  b.slice(
    [
      [back, low, 0],
      [half - 0.02, low, 0],
      [half, belt - 0.14, 0.18],
      [half - 0.16, belt, 0.1],
      [back, belt, 0],
    ],
    w,
    paint,
    0.13,
  );
  house(
    b,
    g,
    { x0: back, x1: half - 0.14, y0: belt, y1: top, w: w - 0.04, back: 0.02, front: rake, side: 0.06 },
    paint,
    roof,
  );
  b.near(() => {
    b.inside(() =>
      b.block([half - 0.62, belt - 0.06, -w + 0.14], [half - 0.26, belt + 0.07, w - 0.14], TRIM, 0.04),
    );
    for (const s of [1, -1]) {
      b.slab([back + 0.16, low + 0.12, s * w - 0.02], [back + 0.185, belt - 0.02, s * w + 0.012], '#8d9197');
      b.slab([back + 0.24, belt - 0.2, s * w - 0.02], [back + 0.42, belt - 0.14, s * w + 0.035], TRIM);
      // Mirrors.
      b.block(
        [half - 0.42, belt + 0.12, s * (w + 0.13) - 0.07],
        [half - 0.32, belt + 0.48, s * (w + 0.13) + 0.07],
        TRIM,
        0.03,
      );
      b.rod(
        [half - 0.38, belt + 0.1, s * (w - 0.02)],
        [half - 0.38, belt + 0.18, s * (w + 0.12)],
        0.02,
        TRIM,
        4,
      );
    }
  });
}

/** A fire engine: a ladder over the top, a hose at the side, and the cat they went out for. */
export const fire: Recipe = {
  size: { half: 4, wide: 1.18, tall: 3.35 },
  wheels: { axles: [2.7, -2.55], track: 1.02, radius: 0.56, wide: 0.36 },
  seat: [2.5, 0.52, -0.5],
  paint: RED,
  beacons: { at: [2.3, 2.95, 0], out: 0.62 },
  body(b, g) {
    b.block([-3.9, 0.5, -1.04], [3.9, 0.8, 1.04], TRIM, 0.05);
    cab(b, g, { half: 3.98, back: 1.5, low: 0.62, belt: 1.62, top: 2.62, w: 1.14, rake: 0.2 }, RED);
    b.block([-3.94, 0.72, -1.16], [1.42, 2.5, 1.16], RED, 0.12);
    for (const s of [1, -1]) {
      b.plate(s, 1.15, 0.03, 0.025, [-3.9, 1.34], [1.38, 1.56], '#f4f4f4');
      b.plate(s, 1.13, 0.03, 0.025, [1.56, 1.34], [3.7, 1.52], '#f4f4f4');
      b.near(() => {
        // Lockers with their shutters down.
        for (const x of [-3.6, -0.62]) {
          b.slab([x, 1.66, s * 1.15 - 0.03], [x + 1.4, 2.3, s * 1.15 + 0.03], '#c9ced3');
          b.inside(() => {
            for (const y of [1.84, 2.04])
              b.plate(s, 1.15, 0, 0.045, [x + 0.04, y], [x + 1.36, y + 0.025], '#8f969d');
          });
        }
      });
      b.lights(s > 0 ? LAMP.blueA : LAMP.blueB, () =>
        b.block([2.1, 2.7, s * 0.6 - 0.24], [2.5, 2.95, s * 0.6 + 0.24], BLUE, 0.08),
      );
    }
    b.block([3.78, 0.52, -1.1], [4.02, 0.84, 1.1], '#e8e8e2', 0.06);
    b.near(() => {
      b.block([3.94, 0.98, -0.5], [4.01, 1.28, 0.5], '#c4c9cd', 0.03);
      // Behind: a shutter over the pump, and stripes to be seen by.
      b.slab([-3.985, 1.4, -0.6], [-3.9, 2.26, 0.6], '#c9ced3');
      for (const y of b.own ? [1.62, 1.84, 2.04] : [1.84])
        b.slab([-4, y, -0.56], [-3.9, y + 0.03, 0.56], '#8f969d');
      for (const s of [1, -1])
        for (const y of [1.4, 1.9])
          b.at([-3.95, y, s * 0.86], () => b.slab([-0.03, -0.09, -0.2], [0.02, 0.09, 0.2], '#f0c53a'), [
            s * 0.6,
            0,
            0,
          ]);
    });
    lamps(b, 4, -3.94, 1.12, 0.84, 0.17, 0.98);
    // The hose on its reel, by the kerb.
    b.at([-1.4, 1.78, 1.14], () => {
      b.lathe(
        [
          [0.2, -0.05],
          [0.48, -0.05],
          [0.48, 0.12],
          [0.2, 0.14],
        ],
        b.own ? 13 : 10,
        '#f0c53a',
        true,
      );
      b.lathe(
        [
          [0, 0],
          [0.21, 0],
          [0, 0.1],
        ],
        8,
        '#c4c9cd',
      );
    });
    b.near(() => {
      b.rod([-1.86, 1.7, 1.24], [-1.9, 0.96, 1.26], 0.05, '#f0c53a', 5);
      b.rod([-1.9, 0.98, 1.26], [-1.7, 0.9, 1.26], 0.055, '#c9a13b', 5, 0.03);
    });
    // The ladder: up from behind the cab, out over the back.
    b.at(
      [1.1, 2.62, 0],
      () => {
        for (const s of [1, -1]) b.slab([-5.1, 0, s * 0.36 - 0.05], [0, 0.14, s * 0.36 + 0.05], '#e3e6e8');
        const rungs = b.own ? 11 : b.fine ? 7 : 4;
        for (let k = 0; k < rungs; k++) {
          const x = -4.9 + (k * 4.7) / (rungs - 1);
          b.slab([x - 0.035, 0.03, -0.34], [x + 0.035, 0.1, 0.34], '#c4c9cd');
        }
        cat(b);
      },
      [0, 0, -0.045],
    );
    b.block([0.5, 2.46, -0.46], [0.98, 2.66, 0.46], TRIM, 0.05);
    helm(b, [3.02, 1.66, -0.5], 0.24, 0.9);
    b.near(() => {
      for (const s of [1, -1])
        b.inside(() => b.block([1.98, 1.5, s * 0.5 - 0.28], [2.16, 2.12, s * 0.5 + 0.28], SEAT, 0.07));
    });
  },
  wheel: (b) => wheel(b, 0.56, 0.36),
  driver: (b, at) => {
    driver(b, at, '#e0a92e', '#f0c53a');
  },
};

/** Ginger, sat at the far end of the ladder as if it had been put there for the purpose. */
function cat(b: Chunk): void {
  const G = '#e58a35';
  b.at(
    [-4.72, 0.12, 0],
    () => {
      b.block([-0.2, 0, -0.16], [0.16, 0.44, 0.16], G, 0.09, [0.02, 0.08, 0.04]);
      b.ball([0.06, 0.58, 0], [0.18, 0.17, 0.19], G, 7, 4);
      b.near(() => {
        for (const s of [1, -1]) {
          b.rod([0.04, 0.68, s * 0.1], [0.03, 0.83, s * 0.13], 0.06, G, 4, 0.01);
          b.ball([0.215, 0.61, s * 0.075], [0.02, 0.035, 0.028], '#26282d', 5, 4);
        }
        b.ball([0.22, 0.54, 0], [0.05, 0.05, 0.08], '#fbf0dd', 6, 4);
        b.rod([-0.18, 0.06, 0.05], [-0.42, 0.1, 0.16], 0.05, G, 5);
        b.rod([-0.42, 0.1, 0.16], [-0.46, 0.4, 0.18], 0.05, '#fbf0dd', 5, 0.03);
        b.slab([-0.19, 0.2, -0.15], [0.14, 0.26, 0.15], '#c96f22');
      });
    },
    [0, Math.PI, 0],
  );
}

/** An ambulance that has had a bump of its own, and been very brave about it. */
export const ambulance: Recipe = {
  size: { half: 3, wide: 1.12, tall: 2.95 },
  wheels: { axles: [1.86, -1.76], track: 0.96, radius: 0.5, wide: 0.32 },
  seat: [1.5, 0.34, -0.48],
  paint: '#f4f4f2',
  beacons: { at: [0.62, 2.9, 0], out: 0.72 },
  body(b, g) {
    const W = '#f4f4f2';
    b.block([-2.92, 0.42, -0.98], [2.9, 0.7, 0.98], TRIM, 0.05);
    cab(b, g, { half: 2.98, back: 0.96, low: 0.52, belt: 1.42, top: 2.2, w: 1.04, rake: 0.42 }, W);
    b.block([-2.95, 0.62, -1.1], [1, 2.72, 1.1], W, 0.14);
    for (const s of [1, -1]) {
      b.plate(s, 1.09, 0.03, 0.025, [-2.8, 1.06], [0.9, 1.3], RED);
      b.plate(s, 1.03, 0.03, 0.025, [1.06, 1.06], [2.76, 1.24], RED);
      // Its plaster, and a second across it.
      b.at(
        [-1.06, 1.98, s * 1.1],
        () => {
          for (const a of [0.7, -0.7])
            b.at(
              [0, 0, a > 0 ? 0 : 0.02],
              () => {
                b.block([-0.62, -0.17, -0.03], [0.62, 0.17, 0.035], '#eeb98d', 0.03);
                b.near(() => b.slab([-0.17, -0.13, 0.02], [0.17, 0.13, 0.048], '#f7dcc0'));
              },
              [0, 0, a],
            );
        },
        [0, s > 0 ? 0 : Math.PI, 0],
      );
      b.lights(s > 0 ? LAMP.blueA : LAMP.blueB, () =>
        b.block([0.44, 2.68, s * 0.72 - 0.24], [0.8, 2.92, s * 0.72 + 0.24], BLUE, 0.07),
      );
    }
    b.block([2.8, 0.42, -1], [3.02, 0.72, 1], '#c9ced3', 0.06);
    lamps(b, 3, -2.96, 0.98, 0.78, 0.16, 0.86);
    b.near(() => {
      // The doors at the back, with a window in each, and a step.
      for (const s of [1, -1]) {
        b.slab([-2.99, 1.62, s * 0.5 - 0.34], [-2.93, 2.36, s * 0.5 + 0.34], GLASS);
        b.slab([-3, 1.38, s * 0.12 - 0.03], [-2.92, 1.52, s * 0.12 + 0.03], TRIM);
      }
      b.slab([-2.97, 0.7, -0.012], [-2.93, 2.6, 0.012], '#9aa0a6');
      for (const s of [1, -1])
        b.inside(() => b.block([1.06, 1.3, s * 0.48 - 0.26], [1.24, 1.92, s * 0.48 + 0.26], SEAT, 0.07));
    });
    helm(b, [2.02, 1.48, -0.48], 0.22, 0.7);
  },
  wheel: (b) => wheel(b, 0.5, 0.32),
  driver: (b, at) => driver(b, at, '#3f9a7a'),
};

/** The dustcart, with the bear who rides in front of every one of them. */
export const garbage: Recipe = {
  size: { half: 3.6, wide: 1.18, tall: 3.15 },
  wheels: { axles: [2.36, -1.7, -2.7], track: 1.02, radius: 0.53, wide: 0.34 },
  seat: [2.2, 0.5, -0.5],
  paint: '#3f8f4f',
  body(b, g) {
    const GREEN = '#3f8f4f';
    b.block([-3.4, 0.5, -1], [3.5, 0.78, 1], TRIM, 0.05);
    cab(b, g, { half: 3.56, back: 1.44, low: 0.6, belt: 1.56, top: 2.52, w: 1.1, rake: 0.14 }, '#e8e8e2');
    // The body, round on top, and the mouth it swallows with.
    b.slice(
      [
        [-2.66, 0.76],
        [1.34, 0.76],
        [1.36, 2.7, 0.3],
        [0.9, 3.06, 0.2],
        [-2.1, 3.06, 0.2],
        [-2.62, 2.7, 0.3],
      ],
      1.15,
      GREEN,
      0.14,
    );
    b.slice(
      [
        [-3.5, 0.86, 0.12],
        [-2.6, 0.72],
        [-2.6, 2.7, 0.1],
        [-2.9, 2.72, 0.14],
        [-3.28, 2.1, 0.14],
        [-3.2, 1.6, 0.05],
        [-3.56, 1.32, 0.1],
      ],
      1.12,
      GREEN,
      0.1,
    );
    b.block([-3.4, 1.4, -0.94], [-3.05, 2, 0.94], '#26302a', 0.04);
    for (const s of [1, -1]) b.plate(s, 1.15, 0.03, 0.025, [-2.5, 1.56], [1.3, 1.84], '#f0c040');
    b.block([3.4, 0.46, -1.06], [3.62, 0.78, 1.06], '#c9ced3', 0.06);
    lamps(b, 3.58, -3.55, 1, 0.82, 0.16, 1.02);
    b.near(() => {
      b.lights(LAMP.sign, () => b.ball([-2.4, 3.1, 0.7], [0.12, 0.13, 0.12], '#f0a030', 7, 4));
      // Something was had for tea.
      b.rod([-3.3, 1.86, -0.42], [-3.66, 2.22, -0.5], 0.028, '#f4efe0', 4);
      for (const [k, l] of [
        [0.35, 0.13],
        [0.62, 0.1],
      ] as const)
        b.rod(
          [-3.3 - 0.36 * k, 1.86 + 0.36 * k, -0.45 - l],
          [-3.3 - 0.36 * k, 1.86 + 0.36 * k, -0.47 + l],
          0.02,
          '#f4efe0',
          4,
        );
      b.at([-3.7, 2.26, -0.51], () =>
        b.hexa(
          [
            [-0.12, -0.02, -0.02],
            [0.05, -0.02, -0.02],
            [-0.03, 0.16, -0.02],
            [0.14, 0.04, -0.02],
            [-0.12, -0.02, 0.02],
            [0.05, -0.02, 0.02],
            [-0.03, 0.16, 0.02],
            [0.14, 0.04, 0.02],
          ],
          '#f4efe0',
          0,
        ),
      );
      for (const s of [1, -1])
        b.inside(() => b.block([1.6, 1.44, s * 0.5 - 0.28], [1.78, 2.04, s * 0.5 + 0.28], SEAT, 0.07));
    });
    // The bear, belted in.
    b.at([3.6, 1.12, 0], () => {
      const B = '#b07a45';
      b.ball([0.06, 0, 0], [0.18, 0.24, 0.21], B, 7, 4);
      b.ball([0.1, 0.35, 0], [0.18, 0.18, 0.2], B, 7, 5);
      b.near(() => {
        b.ball([0.25, 0.31, 0], [0.08, 0.075, 0.09], '#e3c08f', 6, 3);
        b.ball([0.32, 0.34, 0], [0.025, 0.025, 0.035], '#26282d', 5, 3);
        for (const s of [1, -1]) {
          b.ball([0.08, 0.5, s * 0.15], [0.05, 0.075, 0.075], B, 6, 3);
          b.ball([0.265, 0.4, s * 0.075], [0.018, 0.025, 0.025], '#26282d', 5, 3);
          b.rod([0.1, 0.12, s * 0.16], [0.24, 0.2, s * 0.36], 0.07, B, 4);
          b.rod([0.1, -0.16, s * 0.1], [0.32, -0.2, s * 0.2], 0.08, B, 4);
        }
        b.slab([0, -0.03, -0.3], [0.255, 0.05, 0.3], '#d8433b');
      });
    });
    helm(b, [2.72, 1.62, -0.5], 0.24, 0.9);
  },
  wheel: (b) => wheel(b, 0.53, 0.34),
  driver: (b, at) => {
    driver(b, at, '#ef8a2c');
  },
};

/** The parcel van. Nobody can say what is in the tall one. */
export const delivery: Recipe = {
  size: { half: 2.6, wide: 1.02, tall: 3.72 },
  wheels: { axles: [1.62, -1.6], track: 0.9, radius: 0.46, wide: 0.3 },
  seat: [1.06, 0.12, -0.44],
  paint: '#2f8f9d',
  body(b, g) {
    b.block([-2.5, 0.36, -0.88], [2.5, 0.6, 0.88], TRIM, 0.05);
    cab(b, g, { half: 2.58, back: 0.6, low: 0.42, belt: 1.24, top: 2, w: 0.98, rake: 0.5 }, PAINT);
    b.block([-2.56, 0.5, -1], [0.66, 2.3, 1], PAINT, 0.14);
    for (const s of [1, -1]) {
      b.plate(s, 0.99, 0.03, 0.025, [-2.4, 0.86], [0.6, 1.02], CREAM);
      b.near(() => {
        // A parcel with a bow, for whoever can't read yet.
        b.slab([-1.42, 1.24, s * 0.99 - 0.02], [-0.62, 1.88, s * 0.99 + 0.02], CREAM);
        b.plate(s, 0.99, 0.01, 0.03, [-1.08, 1.24], [-0.96, 1.88], '#d8433b');
        b.plate(s, 0.99, 0.01, 0.03, [-1.42, 1.52], [-0.62, 1.62], '#d8433b');
        for (const t of [1, -1])
          b.at(
            [-1.02 + t * 0.13, 1.96, s * 1],
            () => b.slab([-0.12, -0.06, -0.02], [0.12, 0.06, 0.03], '#d8433b'),
            [0, 0, t * 0.5],
          );
      });
    }
    b.block([2.42, 0.36, -0.9], [2.62, 0.62, 0.9], TRIM, 0.05);
    b.block([-2.62, 0.36, -0.9], [-2.44, 0.6, 0.9], TRIM, 0.05);
    lamps(b, 2.59, -2.57, 0.84, 0.74, 0.15, 0.8);
    b.near(() => {
      for (const s of [1, -1]) b.slab([-2.6, 1.36, s * 0.46 - 0.32], [-2.54, 2.02, s * 0.46 + 0.32], GLASS);
      b.slab([-2.59, 0.62, -0.012], [-2.54, 2.2, 0.012], '#8d9197');
      for (const s of [1, -1])
        b.inside(() => b.block([0.7, 1.1, s * 0.44 - 0.25], [0.86, 1.68, s * 0.44 + 0.25], SEAT, 0.07));
    });
    helm(b, [1.6, 1.3, -0.44], 0.21, 0.6);
    // It has a long neck and two little horns, and a label.
    b.at([-1, 2.26, 0], () => {
      const P = '#c79a62';
      b.block([-0.42, -0.02, -0.4], [0.42, 0.1, 0.4], '#5a4632', 0.03);
      b.hexa(
        [
          [-0.3, 0, -0.24],
          [0.26, 0, -0.24],
          [0.02, 1.04, -0.15],
          [0.34, 1.04, -0.15],
          [-0.3, 0, 0.24],
          [0.26, 0, 0.24],
          [0.02, 1.04, 0.15],
          [0.34, 1.04, 0.15],
        ],
        P,
        0.05,
      );
      b.at(
        [0.26, 1.14, 0],
        () => b.block([-0.24, -0.16, -0.18], [0.44, 0.16, 0.18], P, 0.07, [0, 0.12, 0.03]),
        [0, 0, -0.16],
      );
      b.near(() => {
        for (const s of [1, -1]) {
          b.rod([0.12, 1.26, s * 0.09], [0.08, 1.44, s * 0.11], 0.035, P, 5, 0.055);
          b.rod([0.06, 1.2, s * 0.14], [-0.08, 1.28, s * 0.32], 0.06, P, 4, 0.02);
        }
        for (const [y, x, w] of [
          [0.3, 0.03, 0.31],
          [0.66, 0.12, 0.26],
        ] as const)
          b.at([x, y, 0], () => b.slab([-w, -0.02, -w * 0.78], [w, 0.02, w * 0.78], '#f4e4c0'), [0, 0, 0.2]);
        b.at([0.22, 0.46, 0.2], () => b.slab([-0.09, -0.13, 0], [0.09, 0.13, 0.02], PALE), [0, 0, 0.3]);
      });
    });
  },
  wheel: (b) => wheel(b, 0.46, 0.3),
  driver: (b, at) => driver(b, at, '#8a5a34', '#8a5a34'),
};

/** Its bell can be heard three streets off. So can the gull. */
export const icecream: Recipe = {
  size: { half: 2.5, wide: 1.04, tall: 3.9 },
  wheels: { axles: [1.56, -1.5], track: 0.9, radius: 0.45, wide: 0.29 },
  seat: [1.02, 0.12, -0.44],
  paint: '#f7a8c4',
  body(b, g) {
    const PINK = '#f7a8c4';
    b.block([-2.4, 0.36, -0.88], [2.4, 0.6, 0.88], TRIM, 0.05);
    cab(b, g, { half: 2.48, back: 0.56, low: 0.42, belt: 1.24, top: 2, w: 0.98, rake: 0.46 }, PINK, CREAM);
    b.block([-2.46, 0.5, -1], [0.62, 1.2, 1], PINK, 0.12);
    b.block([-2.46, 1.1, -1], [0.62, 2.36, 1], CREAM, 0.12);
    b.block([2.32, 0.36, -0.9], [2.52, 0.62, 0.9], CREAM, 0.05);
    lamps(b, 2.49, -2.47, 0.84, 0.74, 0.15, 0.84);
    // The hatch, by the kerb, under its awning.
    b.lights(LAMP.inside, () => b.slab([-1.72, 1.34, 0.96], [-0.18, 1.98, 1.02], '#ffe9b8'));
    b.block([-1.84, 1.24, 0.96], [-0.06, 1.34, 1.24], '#e8d3ac', 0.03);
    const stripes = b.fine ? 7 : 1;
    for (let k = 0; k < stripes; k++) {
      const w = 1.82 / stripes;
      const x = -1.86 + k * w;
      b.hexa(
        [
          [x, 1.9, 1.5],
          [x + w, 1.9, 1.5],
          [x, 2.12, 0.98],
          [x + w, 2.12, 0.98],
          [x, 1.94, 1.52],
          [x + w, 1.94, 1.52],
          [x, 2.18, 0.98],
          [x + w, 2.18, 0.98],
        ],
        k % 2 ? PALE : '#ef6f8e',
        0,
      );
    }
    b.near(() => {
      // Mind that child: a big cone on the back door.
      b.at(
        [-2.47, 1.72, 0],
        () => {
          b.lathe(
            [
              [0, -0.02],
              [0.3, -0.02],
              [0.3, 0.03],
              [0, 0.03],
            ],
            10,
            '#f28fb1',
          );
          b.hexa(
            [
              [-0.03, -0.72, -0.02],
              [0.03, -0.72, -0.02],
              [-0.26, -0.12, -0.02],
              [0.26, -0.12, -0.02],
              [-0.03, -0.72, 0.04],
              [0.03, -0.72, 0.04],
              [-0.26, -0.12, 0.04],
              [0.26, -0.12, 0.04],
            ],
            '#d9a55c',
            0,
          );
        },
        [0, -Math.PI / 2, 0],
      );
      // What there is, painted on the other side: three cones.
      for (const [x, c] of [
        [-1.9, '#f28fb1'],
        [-1.2, '#7ec8a0'],
        [-0.5, '#8a5a3c'],
      ] as const) {
        b.at(
          [x, 1.62, -1],
          () => {
            b.lathe(
              [
                [0, -0.02],
                [0.15, -0.02],
                [0.15, 0.03],
                [0, 0.03],
              ],
              7,
              c,
            );
            b.hexa(
              [
                [-0.02, -0.42, -0.02],
                [0.02, -0.42, -0.02],
                [-0.13, -0.06, -0.02],
                [0.13, -0.06, -0.02],
                [-0.02, -0.42, 0.03],
                [0.02, -0.42, 0.03],
                [-0.13, -0.06, 0.03],
                [0.13, -0.06, 0.03],
              ],
              '#d9a55c',
              0,
            );
          },
          [0, Math.PI, 0],
        );
      }
      for (const s of [1, -1])
        b.inside(() => b.block([0.66, 1.1, s * 0.44 - 0.25], [0.82, 1.68, s * 0.44 + 0.25], '#7ec8a0', 0.07));
    });
    // The cone on the roof.
    b.at([-0.66, 2.3, 0], () => {
      b.at(
        [0, 0, 0],
        () =>
          b.lathe(
            [
              [0, 0],
              [0.12, 0],
              [0.42, 0.66],
              [0.46, 0.66],
              [0.46, 0.76],
              [0, 0.78],
            ],
            10,
            '#d9a55c',
          ),
        [-Math.PI / 2, 0, 0],
      );
      b.ball([0, 0.9, 0], [0.44, 0.26, 0.44], '#fbf0dd', 10, 4);
      b.ball([0.02, 1.14, 0.01], [0.32, 0.2, 0.32], '#fbf0dd', 9, 4);
      b.near(() => b.rod([0.16, 1, -0.2], [0.34, 1.5, -0.4], 0.07, '#7a4a2c', 5));
      gull(b);
    });
    helm(b, [1.54, 1.3, -0.44], 0.21, 0.6);
  },
  wheel: (b) => wheel(b, 0.45, 0.29, '#fbf0dd'),
  driver: (b, at) => driver(b, at, '#7ec8a0', '#f6f6f2'),
};

/** A gull that was passing. */
function gull(b: Chunk): void {
  b.at(
    [-0.04, 1.3, 0.04],
    () => {
      b.ball([0, 0.14, 0], [0.26, 0.14, 0.14], '#f4f4f0', 7, 4);
      b.ball([0.2, 0.32, 0], [0.11, 0.11, 0.1], '#f4f4f0', 6, 4);
      b.near(() => {
        for (const s of [1, -1]) {
          b.slab([-0.34, 0.12, s * 0.13 - 0.03], [0.1, 0.24, s * 0.13 + 0.03], '#9aa7b2');
          b.ball([0.28, 0.35, s * 0.065], 0.018, '#26282d', 5, 3);
          b.rod([0.02, 0.04, s * 0.05], [0.02, -0.08, s * 0.05], 0.016, '#f0a030', 4);
        }
        b.rod([0.29, 0.31, 0], [0.44, 0.27, 0], 0.035, '#f0a030', 4, 0.012);
        // (A chip? Here?)
        b.slab([0.36, 0.225, -0.14], [0.4, 0.265, 0.14], '#f2cf6a');
      });
    },
    [0, -0.7, 0],
  );
}

/** The snow plough, and what is left of last night's snowman. */
export const plough: Recipe = {
  size: { half: 3.6, wide: 1.2, tall: 3 },
  wheels: { axles: [2, -2.3], track: 1.02, radius: 0.53, wide: 0.34 },
  seat: [1.5, 0.52, -0.5],
  paint: '#e8792a',
  body(b, g) {
    const O = '#e8792a';
    b.block([-3.4, 0.5, -1], [2.9, 0.78, 1], TRIM, 0.05);
    cab(b, g, { half: 2.9, back: 0.94, low: 0.6, belt: 1.58, top: 2.56, w: 1.1, rake: 0.16 }, O);
    b.slice(
      [
        [-3.2, 0.78],
        [0.86, 0.78],
        [0.86, 2.5, 0.1],
        [-3.44, 2.5, 0.1],
      ],
      1.14,
      O,
      0.1,
    );
    b.block([-3.34, 2.42, -1.02], [0.76, 2.6, 1.02], PALE, 0.08);
    for (const s of [1, -1]) {
      b.plate(s, 1.13, 0.03, 0.025, [-3.2, 1.5], [0.8, 1.74], '#f4f4f4');
      b.near(() => {
        for (const [y, x] of [
          [1.12, -3.28],
          [1.6, -3.36],
          [2.08, -3.43],
        ] as const)
          b.at([x, y, s * 0.6], () => b.slab([-0.04, -0.1, -0.42], [0.02, 0.1, 0.42], '#f4f4f4'), [
            s * 0.45,
            0,
            0.14,
          ]);
      });
    }
    // The blade, taller at one end, and wider than the lorry.
    b.at(
      [3.3, 0.14, 0],
      () => {
        b.slice(
          [
            [-0.02, 0, 0.02],
            [0.26, 0, 0.02],
            [0.06, 0.42, 0.1],
            [0.14, 0.96, 0.02],
            [0.02, 0.96, 0.02],
            [-0.08, 0.42, 0.1],
          ],
          1.5,
          '#f0c040',
          0.02,
        );
        b.near(() => {
          for (const z of [-1.05, -0.35, 0.35, 1.05])
            b.at(
              [0.13, 0.72, z],
              () => b.slab([-0.03, -0.2, -0.12], [0.02, 0.2, 0.12], '#23252a'),
              [0.5, 0, -0.14],
            );
        });
      },
      [0, 0.16, 0],
    );
    b.block([2.86, 0.42, -0.5], [3.3, 0.66, 0.5], TRIM, 0.04);
    lamps(b, 2.93, -3.3, 1.1, 0.82, 0.16, 0.98);
    b.lights(LAMP.sign, () => b.ball([1.5, 2.76, 0.6], [0.13, 0.14, 0.13], '#f0a030', 7, 4));
    b.near(() => {
      for (const s of [1, -1])
        b.inside(() => b.block([1.02, 1.46, s * 0.5 - 0.28], [1.2, 2.06, s * 0.5 + 0.28], SEAT, 0.07));
    });
    // His head and hat, riding on top.
    b.at([-2.7, 2.6, 0], () => {
      b.ball([0, 0.2, 0], 0.27, PALE, 8, 5);
      b.near(() => {
        b.at(
          [-0.02, 0.44, 0],
          () =>
            b.lathe(
              [
                [0, 0],
                [0.3, 0],
                [0.3, 0.05],
                [0.18, 0.05],
                [0.17, 0.3],
                [0, 0.3],
              ],
              9,
              '#23252a',
            ),
          [-Math.PI / 2 - 0.1, 0, 0],
        );
        b.rod([-0.24, 0.2, 0], [-0.56, 0.17, 0], 0.05, '#ef8a2c', 5, 0.01);
        for (const s of [1, -1]) b.ball([-0.22, 0.29, s * 0.09], 0.03, '#26282d', 5, 3);
      });
    });
    helm(b, [2.04, 1.64, -0.5], 0.24, 0.9);
  },
  wheel: (b) => wheel(b, 0.53, 0.34),
  driver: (b, at) => driver(b, at, '#f0c040', '#e8792a'),
};
