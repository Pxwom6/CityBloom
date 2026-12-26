import { cos, sin } from '../maths';
import type { Colour } from '../kit/colours';
import { box, lathe, prismX, prismY, softRect, type P2, type Tris, type V3 } from '../kit/geometry';
import { ball, rod, solid, TURN } from '../kit/parkToys';
import { Crayon, orb, set } from './crayon';
import type { Coloured } from './train';

/**
 * The bed that carries people through the haunted house (docs/plans/theme-park.md, "The haunted house"), on four legs in
 * bunny slippers. In metres from its middle, y up from the ground it stands on; it goes along +x, and its first seat is
 * at the back of it.
 */

/** Where somebody's hips are (so far from its middle, and to either side), and how high. */
export const BED = { seat: 1.06, aside: 0.4, hips: 0.86, long: 1.36, wide: 0.8, top: 0.75 } as const;
/** What hangs over its middle: the box's foot, and where a cord ends before each seat (m from the middle; high). */
export const BOX = { y: 2.08, half: 0.19, high: 0.3 } as const;
export const CORD = { out: 0.5, aside: 0.36, y: 1.62 } as const;
/** Where its legs hang from, and how long they are with their slippers. */
export const LEG = { x: 1.18, z: 0.62, y: 0.46 } as const;

const side = (s: number, z: number, y: number, x = 0): V3 => [x, y, s * z];

/** All of it that doesn't move by itself. */
export function bedShape(): Coloured {
  const c = new Crayon();
  const { long, wide, top } = BED;
  c.part('milk', (t) => prismY(t, softRect(long * 2, wide * 2, 0.16, 4), 0.5, top - 0.03));
  c.part('milk', (t) => prismY(t, softRect(long * 2 - 0.08, wide * 2 - 0.08, 0.14, 4), top - 0.03, top));
  c.part('blue', (t) => {
    // Ticking round the mattress.
    for (const s of [-1, 1])
      for (let i = -5; i <= 5; i++) box(t, i * 0.21 - 0.03, i * 0.21 + 0.03, 0.53, top - 0.05, s * wide - 0.006, s * wide + 0.006); // prettier-ignore
  });
  c.part('oak', (t) => {
    for (const s of [-1, 1]) box(t, -long, long, 0.36, 0.54, s * wide - 0.05, s * wide + 0.05);
    for (const x of [-1, 1]) {
      // A board with a round top at either end: for whoever sits there to lean on.
      const line: P2[] = [
        [0.34, -wide],
        ...Array.from({ length: 11 }, (_, i): P2 => {
          const u = i / 5 - 1;
          return [1.02 + 0.2 * Math.sqrt(Math.max(0, 1 - u * u)), u * wide];
        }),
        [0.34, wide],
      ];
      prismX(t, line, x * (long + 0.05) - 0.045, x * (long + 0.05) + 0.045);
      for (const s of [-1, 1]) {
        const at: V3 = [x * (long + 0.05), 0.36, s * (wide + 0.02)];
        rod(t, at, [at[0], 1.26, at[2]], 0.062, 10, 0.055);
      }
    }
  });
  c.part('sunflower', (t) => {
    for (const x of [-1, 1])
      for (const s of [-1, 1]) orb(t, [x * (long + 0.05), 1.33, s * (wide + 0.02)], 0.085, 0.085, 12);
  });
  c.part('poppy', (t) => {
    // A heart on the outside of each board.
    for (const x of [-1, 1])
      set(t, (q) => heart(q, 0.17), [x * (long + 0.1), 0.86, 0], { y: (x * TURN) / 4 });
  });
  c.part('snow', (t) => {
    for (const x of [-1, 1])
      for (const s of [-1, 1])
        set(t, (q) => orb(q, [0, 0, 0], 0.3, 0.3, 14), [x * (long - 0.1), top + 0.2, s * BED.aside], {
          z: x * 0.32,
          k: [0.42, 0.72, 1.12],
        });
  });
  // The arm that the box hangs from.
  c.part('sunflower', (t) => {
    const way: V3[] = [
      side(-1, wide + 0.07, 0.4),
      side(-1, wide + 0.07, 1.9),
      side(-1, wide - 0.02, 2.24),
      side(-1, wide - 0.28, 2.42),
      side(-1, 0.2, 2.45),
      side(-1, 0, 2.43),
    ];
    for (let i = 0; i + 1 < way.length; i++) {
      rod(t, way[i]!, way[i + 1]!, 0.032, 8);
      ball(t, way[i + 1]!, 0.034, 8);
    }
  });
  return c.done();
}

/** Flat, standing in the x-y plane, its face to ±z. */
export function heart(t: Tris, r: number): void {
  const line = Array.from({ length: 22 }, (_, i): V3 => {
    const a = (i * TURN) / 22;
    const x = 16 * sin(a) ** 3;
    const y = 13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a);
    return [(x / 16) * r, (y / 16) * r, 0];
  });
  const at = (z: number) => line.map(([x, y]): V3 => [x, y, z]);
  solid(t, [at(-0.02), at(0.02)], [0, 0, -1], [0, 0, 1]);
}

/** A leg from where it hangs down to its slipper, which is a rabbit. */
export function legShape(): Coloured {
  const c = new Crayon();
  const foot = -LEG.y;
  c.part('oak', (t) => {
    rod(t, [0, 0.04, 0], [0, foot + 0.12, 0], 0.075, 9, 0.055);
    orb(t, [0, 0, 0], 0.09, 0.09, 10);
  });
  c.part('flamingo', (t) => {
    set(t, (q) => orb(q, [0, 0, 0], 0.13, 0.13, 14), [0.07, foot + 0.1, 0], { k: [1.45, 0.78, 1.05] });
    lathe(t, [[0, foot + 0.12], [0.115, foot + 0.12], [0.125, foot + 0.2], [0.09, foot + 0.215], [0, foot + 0.2]], 12); // prettier-ignore
    for (const s of [-1, 1])
      set(t, (q) => orb(q, [0, 0.11, 0], 0.036, 0.12, 9), [0.1, foot + 0.17, s * 0.055], {
        x: s * 0.28,
        z: 0.5,
      });
  });
  c.part('snow', (t) => {
    for (const s of [-1, 1]) orb(t, [0.225, foot + 0.09, s * 0.03], 0.03, 0.026, 8);
    for (const s of [-1, 1])
      set(t, (q) => orb(q, [0, 0.105, 0], 0.02, 0.085, 8), [0.118, foot + 0.172, s * 0.056], {
        x: s * 0.28,
        z: 0.5,
      });
  });
  c.part('soot', (t) => {
    for (const s of [-1, 1]) orb(t, [0.2, foot + 0.155, s * 0.052], 0.018, 0.022, 8);
  });
  c.part('fuchsia', (t) => orb(t, [0.262, foot + 0.115, 0], 0.02, 0.016, 8));
  return c.done();
}

/** The one foot too many, sticking out from under the quilt: large, green, and in need of a sock. It points along +x. */
export function oddFoot(): Coloured {
  const c = new Crayon();
  c.part('slime', (t) => {
    rod(t, [-0.3, 0, 0], [-0.02, 0, 0], 0.085, 10, 0.1);
    set(t, (q) => orb(q, [0, 0, 0], 0.13, 0.13, 12), [0.03, 0.1, 0], { k: [0.62, 1.5, 0.95] });
    for (const [k, z] of [-0.085, 0, 0.085].entries())
      orb(t, [0.05, 0.29 + (k === 1 ? 0.03 : 0), z], 0.052, 0.06, 9);
  });
  c.part('violet', (t) => {
    for (const [k, z] of [-0.085, 0, 0.085].entries()) orb(t, [0.092, 0.31 + (k === 1 ? 0.03 : 0), z], 0.022, 0.03, 8); // prettier-ignore
  });
  c.part('leaf', (t) => {
    // Tufts of hair.
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * TURN;
      rod(t, [-0.12, cos(a) * 0.07, sin(a) * 0.07], [-0.2, cos(a) * 0.16, sin(a) * 0.16], 0.02, 5, 0.004);
    }
  });
  return c.done();
}

/** The box, about its own middle: a star on every side, and its lid hangs open below when there is nobody at home. */
export function boxShape(): Coloured {
  const c = new Crayon();
  const [h, w] = [BOX.high / 2, BOX.half];
  c.part('violet', (t) => prismY(t, softRect(w * 2, w * 2, 0.05, 2), -h, h));
  c.part('sunflower', (t) => {
    prismY(t, softRect(w * 2 + 0.05, w * 2 + 0.05, 0.06, 2), h - 0.03, h + 0.03);
    prismY(t, softRect(w * 2 + 0.05, w * 2 + 0.05, 0.06, 2), -h - 0.03, -h + 0.03);
    rod(t, [0, h, 0], [0, 2.43 - BOX.y - h, 0], 0.02, 6);
  });
  c.part('snow', (t) => {
    // Two eyes that are shut, and a smile: it has a ghost in it, after all.
    for (let k = 0; k < 4; k++)
      set(
        t,
        (q) => {
          for (const s of [-1, 1]) {
            rod(q, [s * 0.1, 0.045, 0], [s * 0.055, 0.02, 0], 0.012, 5);
            rod(q, [s * 0.055, 0.02, 0], [s * 0.02, 0.045, 0], 0.012, 5);
          }
          for (let i = -2; i < 2; i++) rod(q, [i * 0.03, -0.075 + i * i * 0.008, 0], [(i + 1) * 0.03, -0.075 + (i + 1) ** 2 * 0.008, 0], 0.011, 5); // prettier-ignore
        },
        [sin((k * TURN) / 4) * (w + 0.004), 0, cos((k * TURN) / 4) * (w + 0.004)],
        { y: (k * TURN) / 4 },
      );
  });
  // (A night light on its foot: what the four of them see each other by.)
  c.lamp('lemon', (t) => orb(t, [0, -h - 0.06, 0], 0.055, 0.045, 10));
  return c.done();
}

/** A cord a metre long that hangs from its top; and the bobble on the end of one. */
export function cordShape(): Coloured {
  return new Crayon().part('snow', (t) => rod(t, [0, 0, 0], [0, -1, 0], 0.0085, 6)).done();
}
export function bobbleShape(c: Colour): Coloured {
  return new Crayon()
    .part(c, (t) => {
      orb(t, [0, 0, 0], 0.052, 0.052, 10);
      for (let i = 0; i < 16; i++) {
        const [a, y] = [i * 2.4, (i / 15) * 1.8 - 0.9];
        const r = Math.sqrt(1 - y * y);
        rod(t, [0, 0, 0], [cos(a) * r * 0.072, y * 0.072, sin(a) * r * 0.072], 0.016, 5, 0.007);
      }
    })
    .done();
}

/**
 * The ghost in the box, half a metre tall from the hem of its sheet to the top, about the middle of its face; it looks along
 * +x. It is as pleased to see somebody as can be.
 */
export const GHOST = { top: 0.21, foot: -0.36 } as const;
export function ghostShape(): Coloured {
  const c = new Crayon();
  c.part('milk', (t) => {
    const n = 20;
    const ring = (y: number, r: number, waves = 0): V3[] =>
      Array.from({ length: n }, (_, i) => {
        const a = (i * TURN) / n;
        const w = waves * cos(a * 5);
        return [cos(a) * (r + w * 0.4), y + w, sin(a) * (r + w * 0.4)];
      });
    solid(
      t,
      [
        ring(GHOST.foot, 0.2, 0.035),
        ring(-0.24, 0.195, 0.01),
        ring(-0.1, 0.18),
        ring(0.04, 0.178),
        ring(0.12, 0.155),
        ring(0.18, 0.1),
        ring(GHOST.top, 0.03),
      ],
      [0, -1, 0],
      [0, 1, 0],
    );
    for (const s of [-1, 1]) {
      rod(t, [0.04, -0.12, s * 0.15], [0.11, -0.02, s * 0.27], 0.06, 9, 0.045);
      orb(t, [0.12, 0.0, s * 0.285], 0.055, 0.055, 10);
    }
  });
  c.part('soot', (t) => {
    for (const s of [-1, 1])
      set(t, (q) => orb(q, [0, 0, 0], 0.036, 0.05, 11), [0.163, 0.055, s * 0.062], { y: -s * 0.35, k: [0.45, 1, 1] }); // prettier-ignore
  });
  c.part('snow', (t) => {
    for (const s of [-1, 1]) orb(t, [0.18, 0.075, s * 0.062 - 0.008], 0.011, 0.013, 7);
  });
  c.part('flamingo', (t) => {
    for (const s of [-1, 1])
      set(t, (q) => orb(q, [0, 0, 0], 0.03, 0.022, 9), [0.157, -0.015, s * 0.105], { y: -s * 0.6, k: [0.35, 1, 1] }); // prettier-ignore
  });
  return c.done();
}
/** Its spring: a metre long, from its foot up. */
export function springShape(): Coloured {
  return new Crayon()
    .part('silver', (t) => {
      const n = 60;
      const at = (i: number): V3 => {
        const a = (i / n) * TURN * 7;
        return [cos(a) * 0.05, i / n, sin(a) * 0.05];
      };
      for (let i = 0; i < n; i++) rod(t, at(i), at(i + 1), 0.009, 5);
    })
    .done();
}

/** What it wears this time, in the ghost's own metres: with a mouth to go with it. */
export function ghostWears(kind: 'hat' | 'moustache' | 'kiss' | 'party'): Coloured {
  const c = new Crayon();
  const mouth = (r: number, y: number, tall: number) =>
    c.part('soot', (t) => set(t, (q) => orb(q, [0, 0, 0], r, tall, 12), [0.17, y, 0], { k: [0.35, 1, 1] }));
  if (kind === 'hat') {
    mouth(0.045, -0.06, 0.05);
    c.part('poppy', (t) => {
      // (With its tongue out.)
      set(t, (q) => orb(q, [0, 0, 0], 0.028, 0.045, 10), [0.188, -0.105, 0], { z: 0.25, k: [0.5, 1, 1] });
      lathe(t, [[0, 0.12], [0.172, 0.12], [0.165, 0.19], [0.11, 0.26], [0, 0.29]], 14); // prettier-ignore
    });
    c.part('snow', (t) => {
      lathe(t, [[0, 0.095], [0.185, 0.095], [0.19, 0.14], [0.17, 0.145], [0, 0.14]], 14); // prettier-ignore
      orb(t, [0, 0.31, 0], 0.05, 0.05, 10);
    });
  } else if (kind === 'moustache') {
    c.part('cocoa', (t) => {
      for (const s of [-1, 1]) {
        const line: [V3, number][] = [
          [[0.185, -0.045, s * 0.008], 0.022],
          [[0.18, -0.06, s * 0.05], 0.03],
          [[0.162, -0.055, s * 0.095], 0.022],
          [[0.145, -0.02, s * 0.13], 0.012],
          [[0.14, 0.01, s * 0.128], 0.005],
        ];
        for (let i = 0; i + 1 < line.length; i++) {
          rod(t, line[i]![0], line[i + 1]![0], line[i]![1], 8, line[i + 1]![1]);
          orb(t, line[i]![0], line[i]![1], line[i]![1], 8);
        }
      }
      lathe(t, [[0, 0.16], [0.17, 0.155], [0.2, 0.17], [0.12, 0.185], [0.118, 0.31], [0, 0.315]], 16); // prettier-ignore
    });
    c.part('sunflower', (t) => {
      // A gold ring round one eye.
      const n = 14;
      const at = (i: number): V3 => {
        const a = (i / n) * TURN;
        return [0.182 - Math.abs(cos(a)) * 0.004, 0.055 + sin(a) * 0.056, 0.064 + cos(a) * 0.05];
      };
      for (let i = 0; i < n; i++) rod(t, at(i), at(i + 1), 0.0075, 5);
      rod(t, at(2), [0.12, -0.1, 0.15], 0.004, 4);
    });
  } else if (kind === 'kiss') {
    c.part('fuchsia', (t) => {
      // Lips that come before the rest of it.
      rod(t, [0.16, -0.055, 0], [0.225, -0.055, 0], 0.034, 10, 0.026);
      for (const [y, z] of [[0.017, 0.016], [0.017, -0.016], [-0.02, 0.012], [-0.02, -0.012]] as const) orb(t, [0.235, -0.055 + y, z], 0.026, 0.02, 9); // prettier-ignore
      // And a bow.
      for (const s of [-1, 1]) set(t, (q) => orb(q, [0, 0, 0], 0.06, 0.045, 9), [0.03, 0.225, s * 0.055], { x: s * 0.4 }); // prettier-ignore
      orb(t, [0.04, 0.215, 0], 0.028, 0.028, 8);
    });
    c.part('soot', (t) => {
      // Long lashes.
      for (const s of [-1, 1])
        for (const k of [0, 1, 2]) rod(t, [0.165, 0.095, s * (0.07 + k * 0.014)], [0.178, 0.125, s * (0.078 + k * 0.026)], 0.005, 4, 0.003); // prettier-ignore
    });
  } else {
    mouth(0.028, -0.055, 0.028);
    for (const [k, role] of (['aqua', 'fuchsia', 'lemon'] as const).entries())
      c.part(role, (t) => lathe(t, [[0.12 - k * 0.04, 0.15 + k * 0.075], [0.08 - k * 0.04, 0.225 + k * 0.075], [0, 0.225 + k * 0.075]], 12)); // prettier-ignore
    c.part('snow', (t) => orb(t, [0, 0.385, 0], 0.03, 0.03, 8));
  }
  return c.done();
}
/** The thing one blows at parties, a metre long when it is all rolled out along +x: made as long as it is just then. */
export function blowerShape(): Coloured {
  const c = new Crayon();
  for (let i = 0; i < 10; i++)
    c.part(i % 2 ? 'lemon' : 'fuchsia', (t) => box(t, i / 10, (i + 1) / 10, -0.022, 0.022, -0.006, 0.006));
  return c.done();
}

/** The colours of the quilt's patches. */
export const PATCHES: readonly Colour[] = ['poppy', 'sunflower', 'teal', 'flamingo', 'blue', 'milk', 'lavender', 'marigold']; // prettier-ignore
