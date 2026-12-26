import { cos, sin } from '../../maths';
import type { Colour } from '../../kit/colours';
import { box, lathe, prismY, softRect, type V3 } from '../../kit/geometry';
import { rod, TURN } from '../../kit/parkToys';
import { Crayon, orb, set } from '../crayon';
import type { Coloured } from '../train';
import { carpet, ceiling, doorway, floor, line, wall, type Paper } from './walls';

/** The third room: ghosts at tea, which runs straight through them; and a spider who has eight feet and no two boots alike. */

const PAPER: Paper = { low: 'pine', stripes: ['meadow', 'pistachio'], trim: 'chestnut', wide: 0.48 };
export const TEAROOM = { x0: 2.35, x1: 10, z0: -2.05, z1: 10, high: 4.6 } as const;
const Q = TURN / 4;
export const TABLE = { at: [7.4, 0, 7.35] as V3, r: 1.0, y: 0.92 } as const;
/** Those at the table: which way round from it (radians from +x towards +z), and what they wear. */
export const GUESTS = [
  { a: 0.05, wears: 'pearls' },
  { a: 0.85, wears: 'bowler' },
  { a: 1.62, wears: 'specs' },
] as const;
export const SITS = { out: 1.42, y: 1.32 } as const;
/** Where the spider's thread comes from, and how far down it lets itself. */
export const THREAD = { at: [7.75, 4.5, -0.35] as V3, down: 2.6, size: 1.4 } as const;

export function teaRoomShape(): Coloured {
  const c = new Crayon();
  const { x0, x1, z0, z1, high } = TEAROOM;
  wall(c, [x0, z1], [x1, z1], high, PAPER);
  wall(c, [x1, z1], [x1, z0], high, PAPER);
  wall(c, [x1, z0], [3, z0], high, PAPER, { hole: [2.65, 5.35, 3.45] });
  wall(c, [3, z0], [3, 3], high, PAPER);
  wall(c, [3, 3], [x0, 3], high, PAPER);
  wall(c, [x0, 3], [x0, z1], high, PAPER, { hole: [1.65, 4.35, 3.45] });
  floor(c, [x0, x1, z0, z1], ['chestnut', 'umber'], 0.32, 2.4);
  ceiling(c, [x0, x1, z0, z1], high, 'pine');
  const bend = Array.from({ length: 9 }, (_, i): [number, number] => {
    const a = (i / 8) * Q;
    return [3 + sin(a) * 3, 3 + cos(a) * 3];
  });
  carpet(c, [[x0, 6], ...bend, [6, z0 - 0.2]], 2.6, 'teal', 'sunflower');
  c.put(TABLE.at, {}, table);
  for (const { a } of GUESTS) c.put([TABLE.at[0] + cos(a) * 1.55, 0, TABLE.at[2] + sin(a) * 1.55], { y: -a - Q }, chair); // prettier-ignore
  // Puddles, under everybody who has had some.
  c.part('larch', (t) => {
    for (const { a } of GUESTS) set(t, (q) => orb(q, [0, 0, 0], 0.42, 0.012, 14), [TABLE.at[0] + cos(a + 0.05) * 1.6, 0.01, TABLE.at[2] + sin(a + 0.05) * 1.6], { y: a, k: [1, 1, 0.7] }); // prettier-ignore
  });
  c.put([9.96, 0, 3.0], { y: -Q }, window);
  c.put([3.55, 0, 0.9], { y: Q - 0.35 }, gramophone);
  chandelier(c);
  return c.done();
}

function table(c: Crayon): void {
  const { r, y } = TABLE;
  c.part('snow', (t) => {
    // A cloth that hangs in folds.
    const n = 28;
    lathe(t, [[0, y], [r, y]].map(([a, b]) => [a!, b!]), n); // prettier-ignore
    for (let i = 0; i < n; i++) {
      const p = (k: number, h: number, out: number): V3 => {
        const a = (k / n) * TURN;
        const q = r + out * (1 + 0.6 * cos(a * 7));
        return [cos(a) * q, h, sin(a) * q];
      };
      const [a, b, d, e] = [p(i, y, 0), p(i + 1, y, 0), p(i + 1, y - 0.42, 0.07), p(i, y - 0.42, 0.07)];
      t.push(...a, ...b, ...d, ...a, ...d, ...e);
    }
  });
  c.part('chestnut', (t) => {
    rod(t, [0, 0.1, 0], [0, y, 0], 0.1, 10);
    lathe(t, [[0, 0], [0.45, 0], [0.4, 0.07], [0.12, 0.14], [0, 0.14]], 14); // prettier-ignore
  });
  // A cake with a slice gone, and one candle.
  c.part('flamingo', (t) => {
    lathe(t, [[0, y + 0.17], [0.27, y + 0.17], [0.28, y + 0.24], [0.24, y + 0.28], [0, y + 0.28]], 18); // prettier-ignore
    for (let i = 0; i < 12; i++) orb(t, [cos((i * TURN) / 12) * 0.27, y + 0.16 - (i % 3) * 0.02, sin((i * TURN) / 12) * 0.27], 0.035, 0.05, 7); // prettier-ignore
  });
  c.part('waffle', (t) => lathe(t, [[0, y + 0.03], [0.26, y + 0.03], [0.26, y + 0.18], [0, y + 0.18]], 18)); // prettier-ignore
  c.part('blue', (t) => {
    lathe(t, [[0, y], [0.34, y], [0.37, y + 0.03], [0, y + 0.03]], 18); // prettier-ignore
    rod(t, [0, y + 0.28, 0], [0, y + 0.42, 0], 0.018, 7);
  });
  c.lamp('lemon', (t) => lathe(t, [[0, y + 0.42], [0.022, y + 0.45], [0, y + 0.52]], 8)); // prettier-ignore
  c.part('poppy', (t) => {
    for (let i = 0; i < 6; i++)
      orb(t, [cos((i * TURN) / 6) * 0.18, y + 0.3, sin((i * TURN) / 6) * 0.18], 0.035, 0.035, 8);
  });
}
function chair(c: Crayon): void {
  c.part('poppy', (t) => {
    set(t, (q) => prismY(q, softRect(0.72, 0.62, 0.14, 3), 0.42, 0.56), [0, 0, 0], {});
    set(t, (q) => orb(q, [0, 0, 0], 0.4, 0.62, 16), [0, 1.0, -0.33], { k: [1, 1, 0.28] });
  });
  c.part('sunflower', (t) => {
    for (const x of [-1, 1])
      for (const z of [-1, 1]) rod(t, [x * 0.28, 0.44, z * 0.23], [x * 0.33, 0, z * 0.28], 0.04, 7, 0.026);
    orb(t, [0, 1.64, -0.33], 0.07, 0.07, 9);
  });
}

/** One of those at the table, from the seat up, about the middle of its face; it looks along +z. */
export function sipperShape(wears: (typeof GUESTS)[number]['wears']): Coloured {
  const c = new Crayon();
  c.part('milk', (t) => {
    lathe(t, [[0, -0.75], [0.3, -0.75], [0.25, -0.35], [0.225, 0], [0.17, 0.2], [0.08, 0.28], [0, 0.29]], 18); // prettier-ignore
    rod(t, [-0.2, -0.26, 0.05], [-0.3, -0.38, 0.26], 0.075, 9, 0.06);
    orb(t, [-0.3, -0.38, 0.28], 0.07, 0.07, 9);
  });
  c.part('soot', (t) => {
    for (const s of [-1, 1]) set(t, (q) => orb(q, [0, 0, 0], 0.036, 0.052, 10), [s * 0.08, 0.06, 0.205], { y: s * 0.35, k: [1, 1, 0.45] }); // prettier-ignore
    set(t, (q) => orb(q, [0, 0, 0], 0.03, 0.036, 10), [0, -0.055, 0.225], { k: [1, 1, 0.4] });
  });
  c.part('flamingo', (t) => {
    for (const s of [-1, 1]) set(t, (q) => orb(q, [0, 0, 0], 0.038, 0.026, 9), [s * 0.14, -0.02, 0.175], { y: s * 0.65, k: [1, 1, 0.4] }); // prettier-ignore
  });
  if (wears === 'pearls') {
    c.part('sky', (t) => {
      for (let i = 0; i < 16; i++) orb(t, [cos((i * TURN) / 16) * 0.25, -0.25 - 0.03 * sin((i * TURN) / 16), sin((i * TURN) / 16) * 0.25], 0.036, 0.036, 7); // prettier-ignore
    });
    c.part('fuchsia', (t) => {
      lathe(t, [[0, 0.2], [0.3, 0.17], [0.33, 0.2], [0.17, 0.23], [0.15, 0.31], [0, 0.33]], 16); // prettier-ignore
      for (let i = 0; i < 5; i++)
        orb(t, [0.12 + cos(i * 1.26) * 0.055, 0.3 + sin(i * 1.26) * 0.055, 0.13], 0.034, 0.034, 7);
    });
    c.part('lemon', (t) => orb(t, [0.12, 0.3, 0.15], 0.034, 0.034, 7));
  } else if (wears === 'bowler') {
    c.part('soot', (t) => lathe(t, [[0, 0.19], [0.27, 0.19], [0.29, 0.22], [0.185, 0.23], [0.17, 0.35], [0.1, 0.42], [0, 0.44]], 18)); // prettier-ignore
    c.part('poppy', (t) => {
      for (const s of [-1, 1])
        set(t, (q) => orb(q, [0, 0, 0], 0.085, 0.06, 9), [s * 0.075, -0.27, 0.235], { k: [1, 1, 0.5] });
      orb(t, [0, -0.27, 0.25], 0.036, 0.036, 8);
    });
  } else {
    c.part('soot', (t) => {
      for (const s of [-1, 1]) line(t, Array.from({ length: 13 }, (_, i): V3 => [s * 0.085 + cos((i * TURN) / 12) * 0.07, 0.06 + sin((i * TURN) / 12) * 0.07, 0.235]), 0.011, 5); // prettier-ignore
      rod(t, [-0.02, 0.07, 0.24], [0.02, 0.07, 0.24], 0.011, 5);
    });
    c.part('silver', (t) => {
      // A bun, and a knitted shawl.
      orb(t, [0, 0.36, -0.03], 0.11, 0.1, 11);
      lathe(t, [[0, 0.2], [0.16, 0.21], [0.13, 0.28], [0, 0.31]], 14); // prettier-ignore
    });
    c.part('lavender', (t) => lathe(t, [[0.31, -0.55], [0.34, -0.5], [0.24, -0.17], [0.2, -0.16]], 18)); // prettier-ignore
  }
  return c.done();
}
/** Its cup, about the middle of its foot, with the hand that has it; its handle at +x. */
export function sipShape(): Coloured {
  return new Crayon()
    .part('blue', (t) => {
      lathe(t, [[0, 0], [0.045, 0], [0.095, 0.06], [0.105, 0.13], [0.09, 0.13], [0, 0.11]], 14); // prettier-ignore
      line(t, [[0.09, 0.11, 0], [0.15, 0.1, 0], [0.15, 0.05, 0], [0.08, 0.04, 0]], 0.014, 5); // prettier-ignore
    })
    .part('milk', (t) => {
      orb(t, [0.16, 0.06, 0], 0.07, 0.07, 9);
      rod(t, [0.16, 0.05, 0], [0.24, -0.1, -0.16], 0.06, 9, 0.07);
    })
    .part('crust', (t) =>
      lathe(
        t,
        [
          [0.088, 0.115],
          [0, 0.116],
        ],
        14,
      ),
    ) // prettier-ignore
    .done();
}
/** What of it comes out below: a metre long, from its top down. */
export function drizzleShape(): Coloured {
  return new Crayon()
    .part('larch', (t) => {
      for (const [x, z, r, from] of [
        [0, 0, 0.032, 0],
        [0.09, 0.03, 0.02, 0.06],
        [-0.08, 0.05, 0.024, 0.02],
      ] as const)
        rod(t, [x, -from, z], [x * 1.1, -1, z], r, 7, r * 1.2);
    })
    .done();
}
/** The pot, that pours by itself: about its own middle, its spout at +x. */
export function selfPourer(): Coloured {
  return new Crayon()
    .part('blue', (t) => {
      orb(t, [0, 0, 0], 0.17, 0.145, 14);
      rod(t, [0.13, -0.02, 0], [0.27, 0.12, 0], 0.045, 8, 0.028);
      line(t, [[-0.14, 0.07, 0], [-0.25, 0.07, 0], [-0.26, -0.05, 0], [-0.15, -0.07, 0]], 0.022, 6); // prettier-ignore
      lathe(t, [[0, 0.12], [0.09, 0.13], [0.06, 0.17], [0, 0.18]], 12); // prettier-ignore
    })
    .part('sunflower', (t) => orb(t, [0, 0.2, 0], 0.028, 0.028, 8))
    .part('snow', (t) => {
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) orb(t, [cos(i * 1.26) * 0.05, sin(i * 1.26) * 0.05, s * 0.165], 0.022, 0.022, 6); // prettier-ignore
    })
    .done();
}

/** The spider, about its middle, its face along +z, hanging from its thread. */
export function spiderShape(): Coloured {
  const c = new Crayon();
  c.part('violet', (t) => {
    orb(t, [0, 0.05, -0.18], 0.3, 0.28, 16);
    orb(t, [0, 0, 0.17], 0.2, 0.19, 14);
  });
  c.part('lavender', (t) => {
    for (let i = 0; i < 6; i++)
      orb(t, [cos(i * 1.05) * 0.17, 0.05 + sin(i * 1.05) * 0.16, -0.41], 0.05, 0.05, 7);
  });
  c.part('snow', (t) => {
    for (const s of [-1, 1]) {
      orb(t, [s * 0.085, 0.05, 0.32], 0.075, 0.085, 12);
      orb(t, [s * 0.18, 0.13, 0.25], 0.04, 0.04, 9);
    }
  });
  c.part('soot', (t) => {
    for (const s of [-1, 1]) {
      orb(t, [s * 0.078, 0.045, 0.383], 0.032, 0.038, 9);
      orb(t, [s * 0.178, 0.132, 0.283], 0.016, 0.018, 7);
    }
    line(t, [[-0.08, -0.07, 0.35], [-0.03, -0.1, 0.365], [0.03, -0.1, 0.365], [0.08, -0.07, 0.35]], 0.011, 5); // prettier-ignore
  });
  c.part('flamingo', (t) => {
    for (const s of [-1, 1])
      set(t, (q) => orb(q, [0, 0, 0], 0.035, 0.025, 8), [s * 0.15, -0.05, 0.31], { k: [1, 1, 0.5] });
  });
  return c.done();
}
/** What it has on its feet. */
export const BOOTS: readonly Colour[] = [
  'poppy',
  'lemon',
  'aqua',
  'lime',
  'fuchsia',
  'marigold',
  'snow',
  'blue',
];
/** A leg from its hip along +x, up over the knee and down to its boot. */
export function spiderLeg(boot: Colour): Coloured {
  return new Crayon()
    .part('plum', (t) => {
      rod(t, [0, 0, 0], [0.36, 0.26, 0], 0.032, 7, 0.026);
      orb(t, [0.36, 0.26, 0], 0.036, 0.036, 7);
      rod(t, [0.36, 0.26, 0], [0.62, -0.26, 0], 0.026, 7, 0.022);
    })
    .part(boot, (t) => {
      rod(t, [0.585, -0.19, 0], [0.63, -0.34, 0], 0.058, 9, 0.052);
      set(t, (q) => orb(q, [0, 0, 0], 0.062, 0.05, 9), [0.68, -0.355, 0], { k: [1.5, 1, 1] });
    })
    .part('soot', (t) =>
      set(t, (q) => prismY(q, softRect(0.22, 0.12, 0.05, 3), 0, 0.022), [0.675, -0.412, 0], {}),
    ) // prettier-ignore
    .done();
}
/** Its hat, from the brim up. */
export function spiderHat(): Coloured {
  return new Crayon()
    .part('soot', (t) =>
      lathe(
        t,
        [
          [0, 0],
          [0.19, 0],
          [0.2, 0.02],
          [0.115, 0.03],
          [0.125, 0.22],
          [0, 0.225],
        ],
        16,
      ),
    ) // prettier-ignore
    .part('poppy', (t) =>
      lathe(
        t,
        [
          [0.118, 0.032],
          [0.126, 0.034],
          [0.128, 0.075],
          [0.118, 0.077],
        ],
        16,
      ),
    ) // prettier-ignore
    .done();
}

/** A window with the moon in it, whatever the time of day outside. Its back is on the wall. */
function window(c: Crayon): void {
  c.part('navy', (t) => box(t, -0.85, 0.85, 1.3, 3.5, 0, 0.03, ['z-']));
  c.part('snow', (t) => {
    for (const x of [-0.85, 0, 0.85]) box(t, x - 0.05, x + 0.05, 1.25, 3.55, 0, 0.09, ['z-']);
    for (const y of [1.3, 2.4, 3.5]) box(t, -0.9, 0.9, y - 0.05, y + 0.05, 0, 0.09, ['z-']);
  });
  c.lamp('lemon', (t) => {
    set(t, (q) => orb(q, [0, 0, 0], 0.27, 0.27, 18), [0.42, 2.92, 0.04], { k: [1, 1, 0.08] });
    for (const [x, y] of [[-0.6, 3.2], [-0.35, 2.7], [-0.62, 1.95], [0.6, 2.1], [0.2, 1.65]] as const) orb(t, [x, y, 0.035], 0.022, 0.022, 5); // prettier-ignore
  });
  c.part('soot', (t) => {
    // Somebody flies past it for ever.
    set(t, (q) => {
      orb(q, [0, 0, 0], 0.05, 0.045, 8);
      for (const s of [-1, 1]) line(q, [[s * 0.03, 0, 0], [s * 0.11, 0.05, 0], [s * 0.19, 0.0, 0]], 0.02, 5); // prettier-ignore
    }, [0.42, 2.9, 0.065], { k: [1, 1, 0.4] }); // prettier-ignore
  });
  c.part('poppy', (t) => {
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const x = s * (1.12 - i * 0.1);
        rod(t, [x, 3.62, 0.12], [x + s * (i * 0.045), 1.95, 0.14], 0.075, 8);
        rod(t, [x + s * (i * 0.045), 1.95, 0.14], [x + s * i * 0.02, 1.05, 0.12], 0.075, 8, 0.095);
      }
  });
  c.part('sunflower', (t) => {
    rod(t, [-1.35, 3.66, 0.12], [1.35, 3.66, 0.12], 0.045, 8);
    for (const s of [-1, 1]) orb(t, [s * 1.38, 3.66, 0.12], 0.085, 0.085, 9);
  });
}

function gramophone(c: Crayon): void {
  c.part('chestnut', (t) => {
    prismY(t, softRect(0.62, 0.62, 0.06, 1), 0.62, 0.86);
    for (const x of [-1, 1]) for (const z of [-1, 1]) rod(t, [x * 0.24, 0.62, z * 0.24], [x * 0.28, 0, z * 0.28], 0.035, 6); // prettier-ignore
  });
  c.part('soot', (t) => lathe(t, [[0, 0.87], [0.25, 0.87], [0.25, 0.89], [0, 0.89]], 20)); // prettier-ignore
  c.part('poppy', (t) => lathe(t, [[0, 0.89], [0.07, 0.89], [0, 0.9]], 12)); // prettier-ignore
  c.part('sunflower', (t) => {
    line(t, [[0.24, 0.9, -0.2], [0.24, 1.2, -0.25], [0.12, 1.34, -0.16]], 0.03, 7); // prettier-ignore
    // The horn, open towards the room.
    set(t, (q) => {
      const ring = [[0.03, 0], [0.06, 0.2], [0.14, 0.42], [0.3, 0.6], [0.4, 0.66]] as [number, number][]; // prettier-ignore
      lathe(q, ring, 12);
      lathe(q, [...ring].reverse().map(([r, y]): [number, number] => [Math.max(0, r - 0.015), y]), 12);
    }, [0.12, 1.34, -0.16], { x: 1.0, z: 0.35 }); // prettier-ignore
  });
}

function chandelier(c: Crayon): void {
  const [x, y, z] = [6.4, 3.75, 5.6];
  c.part('sunflower', (t) => {
    rod(t, [x, 4.6, z], [x, y, z], 0.02, 6);
    orb(t, [x, y, z], 0.1, 0.12, 10);
    for (let i = 0; i < 6; i++) {
      const [p, q] = [cos((i * TURN) / 6), sin((i * TURN) / 6)];
      line(t, [[x, y, z], [x + p * 0.3, y - 0.12, z + q * 0.3], [x + p * 0.6, y + 0.02, z + q * 0.6]], 0.024, 6); // prettier-ignore
      lathe(t, [[0, y + 0.02], [0.07, y + 0.04], [0, y + 0.05]], 10, x + p * 0.6, z + q * 0.6); // prettier-ignore
    }
  });
  c.part('milk', (t) => {
    for (let i = 0; i < 6; i++) rod(t, [x + cos((i * TURN) / 6) * 0.6, y + 0.04, z + sin((i * TURN) / 6) * 0.6], [x + cos((i * TURN) / 6) * 0.6, y + 0.2, z + sin((i * TURN) / 6) * 0.6], 0.03, 7); // prettier-ignore
  });
  c.lamp('lemon', (t) => {
    for (let i = 0; i < 6; i++) lathe(t, [[0, y + 0.2], [0.026, y + 0.24], [0, y + 0.32]], 8, x + cos((i * TURN) / 6) * 0.6, z + sin((i * TURN) / 6) * 0.6); // prettier-ignore
  });
}

export function thirdDoor(c: Crayon): void {
  doorway(c, [6, -2.2], 'x', 2.7, 3.1, 0.3, 'walnut', 'pine');
}
