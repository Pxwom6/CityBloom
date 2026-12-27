import { Color, type BufferGeometry } from 'three';
import { ModelBuilder } from '../assets/builder';
import { Merger, type Made } from '../festivalModels';
import type { StallKind } from '../festivalPlan';

/**
 * What lies on the counters of the High Street: the four things each kind of stall sells (`src/data/highStall.ts`), in
 * the order of their buttons, so that whoever stands behind it has every button right under the thing it hands over.
 * Local space: x along the counter, y from its cloth up, z with the customer at −z.
 */
const C = (hex: string) => new Color(hex);
const [WHITE, CREAM, CRUST, CRUMB, BROWN] = ['#ffffff', '#fff6e2', '#d98f45', '#f3d59a', '#7d4d31'].map(
  C,
) as Five;
const [RED, DEEP, GOLD, YELLOW, ORANGE] = ['#d9483b', '#c33f3a', '#f0b429', '#f7dc62', '#ec8a30'].map(
  C,
) as Five;
const [GREEN, LEAF, PINK, ROSE, PURPLE] = ['#5c9a58', '#7cbf5e', '#f3a8cc', '#e0509a', '#8f5bb0'].map(
  C,
) as Five;
const [BLUE, TEAL, BLACK, POT, STICK] = ['#4f97d6', '#3f9fb8', '#3a3a42', '#cf7a4c', '#e8c88f'].map(
  C,
) as Five;
type Five = [Color, Color, Color, Color, Color];

type P = [number, number, number];

/** Where on the counter the first of the four is, how far to the next, and how high and how far in they stand (m). */
export const SHELF = { from: -0.96, step: 0.64, y: 0.965, z: -0.7 };

/** The builder, and what a counter needs besides: everything is given round a place of its own. */
class Shelf {
  constructor(
    private readonly m: ModelBuilder,
    private readonly x: number,
    private readonly z: number,
  ) {}
  /** The same, a little to the side. */
  at(dx: number, dz: number): Shelf {
    return new Shelf(this.m, this.x + dx, this.z + dz);
  }
  private p([x, y, z]: P): P {
    return [this.x + x, SHELF.y + y, this.z + z];
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number, col: Color, top = col): this {
    const [cx, cy, cz] = this.p([x, y, z]);
    this.m.box(cx - w / 2, cx + w / 2, cy, cy + h, cz - d / 2, cz + d / 2, col, top);
    return this;
  }
  /** A pot, a cup, a bowl: `r0` wide at the foot, `r1` at the rim, and what is in it. */
  cup(r0: number, r1: number, y: number, h: number, col: Color, inside: Color | null, sides = 7): this {
    this.ring(r0, r1, y, y + h, col, sides);
    if (inside) this.disc(r1 * 0.94, y + h - 0.004, inside, sides);
    return this;
  }
  private ring(r0: number, r1: number, y0: number, y1: number, col: Color, sides: number): void {
    this.m.frustum(this.x, this.z, r0, r1, SHELF.y + y0, SHELF.y + y1, col, sides, false);
  }
  disc(r: number, y: number, col: Color, sides = 7): this {
    const at = (i: number): P => {
      const a = (i / sides) * Math.PI * 2;
      return this.p([Math.cos(a) * r, y, Math.sin(a) * r]);
    };
    for (let i = 0; i < sides; i++) this.m.tri(this.p([0, y, 0]), at(i + 1), at(i), 0, 1, 0, col);
    return this;
  }
  /** Something round, of two halves; `flat`: how high it is for its width. */
  ball(r: number, y: number, col: Color, flat = 1, sides = 6): this {
    const [low, mid] = [r * 0.62, r * 0.38 * flat];
    this.ring(low, r, y, y + r * flat - mid / 2, col, sides);
    this.ring(r, low, y + r * flat - mid / 2, y + r * 1.55 * flat, col, sides);
    this.ring(low, 0.012, y + r * 1.55 * flat, y + r * 1.78 * flat, col, sides);
    return this;
  }
  /** Something long that lies along the counter; `tip`: how thin it is at its ends (1: cut straight off). */
  log(long: number, r: number, over: number, col: Color, tip = 0.55, sides = 5): this {
    // (With five sides it lies on one of them, not on an edge.)
    const y = over - (sides % 2 ? r * (1 - Math.cos(Math.PI / sides)) : 0);
    const at = (x: number, k: number, i: number): P => {
      const a = (i / sides) * Math.PI * 2 + Math.PI / 2;
      return this.p([x, y + r + Math.sin(a) * r * k, Math.cos(a) * r * k]);
    };
    const inner = [
      [-long / 2 + r * 0.7, 1],
      [long / 2 - r * 0.7, 1],
    ] as const;
    const xs = [[-long / 2, tip] as const, ...(tip < 1 ? inner : []), [long / 2, tip] as const];
    for (let i = 0; i < sides; i++) {
      for (let k = 0; k + 1 < xs.length; k++) {
        const [[a, p], [b, q]] = [xs[k]!, xs[k + 1]!];
        this.m.quad(at(a, p, i + 1), at(a, p, i), at(b, q, i), at(b, q, i + 1), col);
      }
      this.m.tri(this.p([long / 2, y + r, 0]), at(long / 2, tip, i + 1), at(long / 2, tip, i), 1, 0, 0, col);
      this.m.tri(
        this.p([-long / 2, y + r, 0]),
        at(-long / 2, tip, i),
        at(-long / 2, tip, i + 1),
        -1,
        0,
        0,
        col,
      );
    }
    return this;
  }
  /** Something flat that faces the customer, and the other way whoever serves them. */
  flat(points: readonly P[], col: Color): this {
    for (let i = 2; i < points.length; i++) {
      const [a, b, c] = [points[0]!, points[i - 1]!, points[i]!].map((o) => this.p(o)) as [P, P, P];
      const turn = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0;
      this.m.tri(a, ...(turn ? ([b, c] as const) : ([c, b] as const)), 0, 0.5, 0.86, col);
      this.m.tri(a, ...(turn ? ([c, b] as const) : ([b, c] as const)), 0, 0.5, -0.86, col);
    }
    return this;
  }
  /** The same, round: a lolly, a sunflower. */
  wheel(r: number, y: number, col: Color, z = 0, sides = 8): this {
    const at = (i: number): P => {
      const a = ((i + 0.5) / sides) * Math.PI * 2;
      return [Math.cos(a) * r, y + Math.sin(a) * r, z];
    };
    return this.flat(
      Array.from({ length: sides }, (_, i) => at(i)),
      col,
    );
  }
}

type Thing = (s: Shelf) => void;

const jug: Thing = (s) => {
  s.cup(0.095, 0.125, 0, 0.27, YELLOW, C('#fff3a8'));
  s.box(0.155, 0.07, 0, 0.03, 0.14, 0.035, WHITE).box(0.13, 0.19, 0, 0.08, 0.03, 0.035, WHITE);
  // A slice on the rim.
  s.at(-0.1, 0)
    .wheel(0.07, 0.29, GOLD, 0, 6)
    .wheel(0.05, 0.29, CREAM, -0.012, 6)
    .wheel(0.05, 0.29, CREAM, 0.012, 6);
};
const mug: Thing = (s) => {
  s.cup(0.095, 0.105, 0, 0.17, BLUE, BROWN);
  s.box(0.13, 0.04, 0, 0.055, 0.1, 0.035, BLUE);
  // Something white swimming in it.
  for (const [x, z] of [[-0.035, -0.02], [0.03, 0.035], [0.035, -0.045]] as const) s.box(x, 0.155, z, 0.045, 0.045, 0.045, WHITE); // prettier-ignore
};
const pot = (s: Shelf, col = POT): Shelf => s.cup(0.075, 0.105, 0, 0.13, col, BROWN, 6);

/** (In the order of `GOODS`.) */
const THINGS: Record<StallKind, readonly [Thing, Thing, Thing, Thing]> = {
  food: [
    // Pancakes, and butter on them.
    (s) => {
      s.cup(0.12, 0.2, 0, 0.025, WHITE, WHITE, 8);
      for (const [i, c] of [CRUST, CRUMB, CRUST].entries())
        s.cup(0.155, 0.155, 0.025 + i * 0.045, 0.04, c, CRUMB, 7);
      s.box(0.01, 0.155, 0, 0.06, 0.03, 0.06, YELLOW);
    },
    // Soup, with a spoon in it, and a loaf to go with it.
    (s) => {
      const bowl = s.at(-0.06, 0.07).cup(0.08, 0.16, 0, 0.13, WHITE, C('#e8703f'), 8);
      bowl
        .box(0.08, 0.1, 0.02, 0.025, 0.2, 0.012, C('#b9c0c8'))
        .box(-0.05, 0.123, 0.03, 0.05, 0.012, 0.05, LEAF);
      s.at(0.08, -0.17).log(0.32, 0.075, 0, CRUST, 0.6).box(-0.05, 0.142, 0, 0.02, 0.012, 0.08, CRUMB).box(0.05, 0.142, 0, 0.02, 0.012, 0.08, CRUMB); // prettier-ignore
    },
    // A pie, its lid pinched, and what is inside looks out.
    (s) => {
      s.cup(0.14, 0.19, 0, 0.09, C('#b9c0c8'), null, 8).cup(0.2, 0.1, 0.09, 0.07, CRUST, CRUST, 8);
      s.box(0, 0.15, 0, 0.1, 0.02, 0.03, DEEP).box(0, 0.15, 0, 0.03, 0.021, 0.1, DEEP);
    },
    // Two sausages in their buns.
    (s) => {
      for (const z of [-0.09, 0.09])
        s.at(0, z).log(0.32, 0.062, 0, CRUMB, 1).log(0.42, 0.04, 0.06, C('#b5443c'), 0.55, 4).box(0, 0.135, 0, 0.24, 0.012, 0.015, YELLOW); // prettier-ignore
    },
  ],
  sweets: [
    // Lollies in a glass.
    (s) => {
      s.cup(0.07, 0.085, 0, 0.13, TEAL, WHITE, 6);
      for (const [x, y, c, d] of [
        [-0.09, 0.36, ROSE, WHITE],
        [0.09, 0.33, RED, YELLOW],
      ] as const) {
        s.flat([[x * 0.3 - 0.008, 0.1, 0], [x - 0.008, y, 0], [x + 0.008, y, 0], [x * 0.3 + 0.008, 0.1, 0]], STICK); // prettier-ignore
        s.at(x, 0).wheel(0.085, y, c).wheel(0.045, y, d, -0.01, 6).wheel(0.045, y, d, 0.01, 6);
      }
    },
    // A cloud on a stick.
    (s) => {
      s.cup(0.012, 0.035, 0, 0.2, STICK, null, 5).ball(0.19, 0.13, PINK, 0.95, 7);
      s.at(0.1, -0.03).ball(0.09, 0.28, C('#fbd0e4'), 1, 5);
    },
    // Two black wheels, a red one in the middle.
    (s) => {
      for (const [x, z] of [[-0.09, -0.05], [0.09, 0.05]] as const) // prettier-ignore
        s.at(x, z).cup(0.1, 0.1, 0, 0.05, BLACK, BLACK, 8).disc(0.065, 0.055, C('#6b6b78')).cup(0.035, 0.03, 0.05, 0.03, RED, RED, 5); // prettier-ignore
    },
    // Bricks. The soft kind.
    (s) => {
      for (const [x, z, y] of [
        [-0.1, -0.06, 0],
        [0.05, -0.07, 0],
        [-0.02, 0.08, 0],
        [0.13, 0.07, 0],
        [0.01, 0, 0.09],
      ] as const)
        // prettier-ignore
        s.box(x, y, z, 0.12, 0.09, 0.11, C('#c18a4e'), CRUMB);
    },
  ],
  harvest: [
    (s) => {
      s.ball(0.19, 0, ORANGE, 0.78, 8).box(0.01, 0.28, 0, 0.04, 0.08, 0.04, GREEN);
    },
    // Two jars of honey, with a cloth over their lids.
    (s) => {
      for (const [x, z] of [
        [-0.09, 0.03],
        [0.1, -0.03],
      ] as const) {
        // prettier-ignore
        s.at(x, z).cup(0.075, 0.075, 0, 0.14, GOLD, null, 6).cup(0.095, 0.07, 0.13, 0.05, CREAM, RED, 6);
        for (const e of [-0.078, 0.078]) s.flat([[x - 0.035, 0.03, z + e], [x - 0.035, 0.09, z + e], [x + 0.035, 0.09, z + e], [x + 0.035, 0.03, z + e]], CREAM); // prettier-ignore
      }
    },
    // Corn, half out of its leaves.
    (s) => {
      for (const [x, z] of [
        [-0.03, -0.08],
        [0.02, 0.07],
      ] as const)
        // prettier-ignore
        s.at(x, z).log(0.34, 0.056, 0.006, YELLOW, 0.4).at(0.1, 0).log(0.18, 0.066, 0, LEAF, 1, 4);
    },
    // Apples in a crate.
    (s) => {
      s.box(0, 0, 0, 0.36, 0.09, 0.26, STICK, BROWN);
      for (const [x, z, c] of [
        [-0.1, -0.02, DEEP],
        [0.03, 0.05, LEAF],
        [0.1, -0.06, DEEP],
      ] as const)
        s.at(x, z).ball(0.082, 0.06, c, 0.95, 5);
    },
  ],
  flowers: [
    (s) => {
      pot(s, TEAL).cup(0.05, 0.14, 0.11, 0.1, GREEN, GREEN, 6);
      for (const [x, z, y] of [[-0.08, 0.03, 0.2], [0.07, 0.05, 0.19], [0, -0.06, 0.24]] as const) s.at(x, z).ball(0.062, y, RED, 1, 5); // prettier-ignore
    },
    // Taller than anybody, for a counter.
    (s) => {
      pot(s).box(0, 0.12, 0, 0.025, 0.28, 0.025, GREEN).flat([[0, 0.2, 0], [0.1, 0.27, 0], [0.12, 0.2, 0]], LEAF); // prettier-ignore
      s.wheel(0.13, 0.43, GOLD, 0, 9).wheel(0.06, 0.43, BROWN, -0.014, 6).wheel(0.06, 0.43, BROWN, 0.014, 6);
    },
    // Egg cups on stalks.
    (s) => {
      pot(s, CREAM);
      for (const [x, z, y, c] of [
        [-0.08, 0.02, 0.24, PINK],
        [0.08, 0.03, 0.22, ROSE],
        [0, -0.05, 0.3, PINK],
      ] as const) {
        // prettier-ignore
        s.at(x, z).cup(0.03, 0.05, y, 0.085, c, C('#fbd0e4'), 5);
        s.flat([[x * 0.4 - 0.01, 0.12, z], [x - 0.01, y, z], [x + 0.01, y, z], [x * 0.4 + 0.01, 0.12, z]], GREEN); // prettier-ignore
      }
    },
    // It wants no water, and has a hat of its own.
    (s) => {
      pot(s).cup(0.06, 0.075, 0.12, 0.13, GREEN, null, 6).cup(0.075, 0.03, 0.25, 0.08, GREEN, GREEN, 6);
      s.box(0.1, 0.18, 0, 0.09, 0.045, 0.045, GREEN).box(0.13, 0.2, 0, 0.045, 0.1, 0.045, GREEN).at(0, 0).ball(0.035, 0.32, PINK, 1, 5); // prettier-ignore
    },
  ],
  gifts: [
    (s) => {
      s.cup(0.16, 0.16, 0, 0.17, RED, CREAM, 8).cup(0.168, 0.168, 0.145, 0.03, GOLD, null, 8).cup(0.168, 0.168, 0, 0.03, GOLD, null, 8); // prettier-ignore
      s.at(-0.01, -0.03).log(0.25, 0.012, 0.176, STICK, 0.9, 4).at(0.02, 0.07).log(0.25, 0.012, 0.176, STICK, 0.9, 4); // prettier-ignore
    },
    // A kite, propped up, and its tail over the cloth.
    (s) => {
      const [top, foot, left, right, mid]: P[] = [[0, 0.46, 0], [0, 0.02, 0], [-0.15, 0.29, 0], [0.15, 0.29, 0], [0, 0.29, 0]]; // prettier-ignore
      s.flat([top!, left!, mid!], TEAL).flat([top!, mid!, right!], YELLOW).flat([left!, foot!, mid!], YELLOW).flat([mid!, foot!, right!], TEAL); // prettier-ignore
      for (let i = 0; i < 3; i++) s.box(0.06 + i * 0.07, 0, -0.06 + (i % 2) * 0.05, 0.045, 0.03, 0.045, i % 2 ? YELLOW : RED); // prettier-ignore
    },
    // Short and stout.
    (s) => {
      s.ball(0.14, 0, CREAM, 0.85, 7).ball(0.03, 0.23, RED, 1, 5);
      s.flat(
        [
          [-0.11, 0.08, 0],
          [-0.23, 0.2, 0],
          [-0.19, 0.21, 0],
          [-0.1, 0.15, 0],
        ],
        CREAM,
      );
      s.box(0.18, 0.06, 0, 0.03, 0.13, 0.03, CREAM).box(0.155, 0.17, 0, 0.07, 0.03, 0.03, CREAM);
      s.cup(0.143, 0.143, 0.09, 0.035, RED, null, 7);
    },
    // It floats.
    (s) => {
      s.ball(0.13, 0, YELLOW, 0.75, 7).at(-0.07, 0).ball(0.08, 0.15, YELLOW, 1, 6);
      s.box(-0.165, 0.21, 0, 0.06, 0.025, 0.07, ORANGE);
      for (const z of [-0.072, 0.072]) s.box(-0.1, 0.25, z, 0.022, 0.022, 0.012, BLACK);
      s.flat(
        [
          [0.08, 0.13, 0],
          [0.18, 0.22, 0],
          [0.13, 0.09, 0],
        ],
        YELLOW,
      );
    },
  ],
  drinks: [
    jug,
    mug,
    // A cup on its saucer, and the string of what is in it.
    (s) => {
      s.cup(0.1, 0.17, 0, 0.025, WHITE, WHITE, 8).cup(0.06, 0.115, 0.025, 0.11, WHITE, C('#c98a48'), 7);
      s.box(0, 0.06, -0.115, 0.045, 0.05, 0.012, RED).box(0, 0.11, -0.11, 0.008, 0.03, 0.008, CREAM);
      s.box(0.13, 0.06, 0, 0.05, 0.05, 0.025, WHITE);
    },
    // Something purple, and a pineapple that isn’t in it.
    (s) => {
      s.at(-0.1, -0.02)
        .cup(0.055, 0.08, 0, 0.22, PURPLE, PINK, 6)
        .box(0.03, 0.2, 0, 0.018, 0.14, 0.018, YELLOW);
      const p = s.at(0.09, 0.02);
      p.cup(0.075, 0.1, 0, 0.09, GOLD, null, 7).cup(0.1, 0.06, 0.09, 0.12, C('#e0a02c'), GREEN, 7);
      p.cup(0.03, 0.09, 0.2, 0.09, GREEN, null, 5).cup(0.05, 0.005, 0.2, 0.17, LEAF, null, 5);
    },
  ],
};

/** The cloth and the four things on it: what is lit by the stall's own lamps, by day too (`Laid.put`). */
export function goods(kind: StallKind): Made {
  const m = new ModelBuilder();
  const y = SHELF.y - 0.008;
  m.quad([-1.33, y, -0.97], [-1.33, y, -0.43], [1.33, y, -0.43], [1.33, y, -0.97], CREAM);
  for (const [i, make] of THINGS[kind].entries()) make(new Shelf(m, SHELF.from + i * SHELF.step, SHELF.z));
  return { model: m.build(), lamps: [] };
}

/** One of the four by itself, standing on nothing: what is handed over the counter. */
export function good(kind: StallKind, i: number): BufferGeometry {
  const m = new ModelBuilder();
  THINGS[kind][i]!(new Shelf(m, 0, 0));
  const all = new Merger();
  all.add({ model: m.build(), lamps: [] }, { x: 0, y: -SHELF.y, z: 0 }, 0);
  return all.build();
}
