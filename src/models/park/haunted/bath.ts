import { cos, sin } from '../../maths';
import { box, lathe, prismY, softRect, type V3 } from '../../kit/geometry';
import { rod, solid, TURN } from '../../kit/parkToys';
import { Crayon, orb, set } from '../crayon';
import type { Coloured } from '../train';
import { carpet, ceiling, doorway, face, floor, line, wall, type Paper } from './walls';

/** The second room: a bath with somebody in it, washing day, and a mummy on the loo that has run out of paper. */

const PAPER: Paper = {
  low: 'aqua',
  stripes: ['milk', 'mint'],
  trim: 'teal',
  wide: 0.42,
  rail: 0.5,
  tiles: 2.6,
};
export const BATH = { x0: -10, x1: 2.05, z0: 2.35, z1: 10, high: 4.6 } as const;
const Q = TURN / 4;
/** The tub: its middle, and how it stands (radians round); how high its foam is. */
export const TUB = { at: [-7.55, 0, 7.45] as V3, turn: Q / 2, foam: 0.92 } as const;
/** Where whoever is in it sits, in the tub's own metres (it looks along its +z). */
export const BATHER: V3 = [0, 1.18, -0.42];
/** The loo and who is on it: facing −z. */
export const LOO = { at: [0.1, 0, 8.4] as V3, turn: Math.PI } as const;
export const MUMMY = { head: [0, 1.42, 0.06] as V3, paper: [0, 1.02, 0.46] as V3 } as const;

export function bathShape(): Coloured {
  const c = new Crayon();
  const { x0, x1, z0, z1, high } = BATH;
  wall(c, [x0, z0], [x0, z1], high, PAPER);
  wall(c, [x0, z1], [x1, z1], high, PAPER);
  wall(c, [x1, z1], [x1, 3], high, PAPER, { hole: [2.65, 5.35, 3.45] });
  wall(c, [x1, 3], [-3, 3], high, PAPER);
  wall(c, [-3, 3], [-3, z0], high, PAPER);
  wall(c, [-3, z0], [x0, z0], high, PAPER, { hole: [1.65, 4.35, 3.45] });
  floor(c, [x0, x1, z0, z1], ['milk', 'navy'], 0.75);
  ceiling(c, [x0, x1, z0, z1], high, 'teal');
  // A mat along the way, round the bend.
  const bend = Array.from({ length: 9 }, (_, i): [number, number] => {
    const a = (i / 8) * Q;
    return [-3 - cos(a) * 3, 3 + sin(a) * 3];
  });
  carpet(c, [[-6, z0], ...bend, [x1 + 0.2, 6]], 2.6, 'flamingo', 'milk');
  c.put(TUB.at, { y: TUB.turn }, tub);
  c.put(LOO.at, { y: LOO.turn }, loo);
  c.put([-3.6, 0, 9.6], { y: Math.PI }, basin);
  washing(c);
  paper(c);
  return c.done();
}

/** A tub on lion's feet, full of foam. */
function tub(c: Crayon): void {
  const ring = (y: number, a: number, b: number): V3[] =>
    Array.from({ length: 24 }, (_, i) => [cos((i * TURN) / 24) * a, y, sin((i * TURN) / 24) * b]);
  c.part('milk', (t) => {
    solid(t, [ring(0.22, 0.42, 0.75), ring(0.4, 0.6, 1.0), ring(0.95, 0.72, 1.18)], [0, -1, 0], null);
    line(t, [...ring(0.97, 0.72, 1.18), ring(0.97, 0.72, 1.18)[0]!], 0.055, 7);
  });
  c.part('sunflower', (t) => {
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        rod(t, [x * 0.38, 0.32, z * 0.7], [x * 0.5, 0.1, z * 0.85], 0.06, 8, 0.045);
        orb(t, [x * 0.52, 0.07, z * 0.88], 0.085, 0.07, 9);
      }
    // Taps, and a pipe up to a shower.
    line(t, [[0, 0.9, 1.26], [0, 2.35, 1.26], [0, 2.5, 1.12], [0, 2.5, 0.75]], 0.03, 7); // prettier-ignore
    lathe(t, [[0, 2.36], [0.17, 2.36], [0.15, 2.42], [0.03, 2.5], [0, 2.5]], 14, 0, 0.72); // prettier-ignore
    for (const s of [-1, 1]) {
      rod(t, [0, 1.2, 1.24], [s * 0.2, 1.2, 1.2], 0.03, 7);
      orb(t, [s * 0.22, 1.2, 1.19], 0.06, 0.06, 8);
    }
  });
  c.part('snow', (t) => {
    for (let i = 0; i < 34; i++) {
      const [a, r] = [i * 2.4, Math.sqrt((i + 0.5) / 34)];
      const k = 0.13 + 0.07 * ((i * 7) % 5) * 0.4;
      orb(t, [cos(a) * r * 0.58, TUB.foam - 0.02 + ((i * 3) % 4) * 0.03, sin(a) * r * 1.0], k, k, 9);
    }
    // (And some of it on the floor.)
    for (const [x, z, k] of [[0.9, 0.5, 0.14], [1.05, 0.25, 0.09], [0.85, -0.6, 0.12], [-0.9, 0.3, 0.1]] as const) orb(t, [x, 0.03, z], k, k * 0.6, 9); // prettier-ignore
  });
}
/** Whoever is in the bath, from the foam up, about the middle of its face: a ghost in a shower cap, eyes shut, singing. */
export function batherShape(): Coloured {
  const c = new Crayon();
  c.part('milk', (t) => {
    lathe(t, [[0, -0.6], [0.3, -0.6], [0.285, -0.2], [0.27, 0.05], [0.21, 0.22], [0, 0.32]], 18); // prettier-ignore
    rod(t, [-0.22, -0.2, 0.06], [-0.42, -0.02, 0.2], 0.085, 9, 0.07);
    orb(t, [-0.43, 0.0, 0.21], 0.085, 0.085, 9);
  });
  c.part('aqua', (t) => {
    lathe(t, [[0, 0.13], [0.3, 0.13], [0.33, 0.22], [0.26, 0.36], [0.12, 0.44], [0, 0.45]], 16); // prettier-ignore
    for (let i = 0; i < 16; i++) orb(t, [cos((i * TURN) / 16) * 0.31, 0.13, sin((i * TURN) / 16) * 0.31], 0.055, 0.045, 7); // prettier-ignore
  });
  c.part('soot', (t) => {
    for (const s of [-1, 1]) line(t, [[s * 0.14, 0.03, 0.245], [s * 0.095, 0.0, 0.262], [s * 0.05, 0.03, 0.272]], 0.012, 5); // prettier-ignore
    set(t, (q) => orb(q, [0, 0, 0], 0.055, 0.07, 12), [0, -0.12, 0.268], { k: [1, 1, 0.35] });
  });
  c.part('flamingo', (t) => {
    for (const s of [-1, 1]) set(t, (q) => orb(q, [0, 0, 0], 0.045, 0.032, 9), [s * 0.17, -0.06, 0.225], { k: [1, 1, 0.5] }); // prettier-ignore
  });
  return c.done();
}
/** Its other arm, with a brush: from the shoulder up. */
export function scrubShape(): Coloured {
  return new Crayon()
    .part('milk', (t) => {
      rod(t, [0, 0, 0], [0.12, 0.3, 0.02], 0.085, 9, 0.07);
      orb(t, [0.12, 0.32, 0.02], 0.085, 0.085, 9);
    })
    .part('oak', (t) => rod(t, [0.3, 0.42, 0.02], [-0.42, 0.2, -0.06], 0.028, 7))
    .part('poppy', (t) => prismOval(t))
    .part('snow', (t) => {
      for (let i = 0; i < 8; i++) rod(t, [-0.36 - (i % 4) * 0.07, 0.17 - (i % 4) * 0.02, -0.09 + (i >> 2) * 0.06], [-0.35 - (i % 4) * 0.07, 0.08 - (i % 4) * 0.02, -0.09 + (i >> 2) * 0.06], 0.022, 5); // prettier-ignore
    })
    .done();
}
const prismOval = (t: number[]): void =>
  set(t, (q) => prismY(q, softRect(0.36, 0.15, 0.07, 3), -0.03, 0.03), [-0.47, 0.18, -0.06], { z: 0.29 });

/** The loo, the mummy on it, and the bare roll beside it. It looks along +z. */
function loo(c: Crayon): void {
  c.part('snow', (t) => {
    lathe(t, [[0, 0], [0.24, 0], [0.18, 0.18], [0.3, 0.42], [0.31, 0.48], [0, 0.48]], 16); // prettier-ignore
    prismY(t, softRect(0.62, 0.24, 0.05, 2), 0.42, 1.02);
    prismY(t, softRect(0.68, 0.3, 0.05, 2), 1.02, 1.08);
    set(t, (q) => prismY(q, softRect(0.62, 0.24, 0.05, 2), 0, 0), [0, 0, 0], {});
  });
  c.part('oak', (t) => {
    lathe(t, [[0.17, 0.48], [0.33, 0.48], [0.33, 0.53], [0.17, 0.53]], 16); // prettier-ignore
    // The holder, and what is left on it: the cardboard.
    box(t, 0.62, 0.7, 0.75, 0.95, 0.1, 0.4);
  });
  c.part('larch', (t) => rod(t, [0.5, 0.84, 0.25], [0.64, 0.84, 0.25], 0.05, 9));
  c.part('sunflower', (t) => {
    line(t, [[0.36, 1.05, -0.05], [0.42, 1.05, -0.05], [0.42, 0.92, -0.05]], 0.018); // prettier-ignore
    // Its slippers are off.
    for (const [x, turn] of [[-0.62, 0.4], [-0.45, -0.2]] as const) set(t, (q) => orb(q, [0, 0, 0], 0.09, 0.06, 9), [x, 0.05, 0.6], { y: turn, k: [0.8, 1, 1.6] }); // prettier-ignore
  });
  // The mummy: wound up in what there was.
  const wraps = (t: number[], dark: number) => {
    const turnings = (a: V3, b: V3, r0: number, r1: number, n: number) => {
      for (let i = dark; i < n; i += 2) {
        const at = (u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; // prettier-ignore
        const r = r0 + ((r1 - r0) * i) / n;
        rod(t, at(i / n), at((i + 1) / n), r + (i % 4 ? 0.006 : 0), 12, r + (r1 - r0) / n);
      }
    };
    turnings([0, 0.5, -0.02], [0, 1.18, 0.02], 0.23, 0.21, 9);
    for (const s of [-1, 1]) {
      turnings([s * 0.12, 0.58, 0.1], [s * 0.15, 0.55, 0.42], 0.095, 0.085, 5);
      turnings([s * 0.15, 0.55, 0.42], [s * 0.15, 0.06, 0.46], 0.085, 0.07, 7);
      turnings([s * 0.24, 1.08, 0.02], [s * 0.3, 0.86, 0.2], 0.07, 0.062, 4);
      turnings([s * 0.3, 0.86, 0.2], [s * 0.2, 0.95, 0.44], 0.062, 0.055, 4);
    }
  };
  c.part('milk', (t) => {
    wraps(t, 0);
    for (const s of [-1, 1]) {
      set(t, (q) => orb(q, [0, 0, 0], 0.09, 0.07, 10), [s * 0.15, 0.06, 0.53], { k: [0.9, 1, 1.4] });
      orb(t, [s * 0.2, 0.96, 0.45], 0.065, 0.065, 9);
    }
  });
  c.part('almond', (t) => wraps(t, 1));
}
/** Its head, about its own middle; it looks along +z. */
export function mummyHead(): Coloured {
  const c = new Crayon();
  for (const k of [0, 1])
    c.part(k ? 'almond' : 'milk', (t) => {
      for (let i = k; i < 9; i += 2) {
        const at = (n: number) => {
          const q = (n / 9 - 0.5) * Math.PI;
          return [cos(q) * 0.21 + 0.004 * (i % 4), sin(q) * 0.23] as [number, number];
        };
        // (Every other strip of it a little askew.)
        set(t, (q) => lathe(q, [[0, at(i)[1]], at(i), at(i + 1), [0, at(i + 1)[1]]], 18), [0, 0, 0], { z: (i % 3) * 0.07 - 0.07 }); // prettier-ignore
      }
    });
  c.part('soot', (t) => set(t, (q) => orb(q, [0, 0, 0], 0.165, 0.062, 14), [0, 0.035, 0.09], { k: [1, 1, 0.8] })); // prettier-ignore
  c.part('snow', (t) => {
    for (const s of [-1, 1]) orb(t, [s * 0.07, 0.04, 0.19], 0.05, 0.054, 10);
    // A loose end.
    line(t, [[0.17, -0.08, 0.06], [0.24, -0.2, 0.08], [0.21, -0.34, 0.1]], 0.02, 5); // prettier-ignore
  });
  c.part('soot', (t) => {
    for (const s of [-1, 1]) orb(t, [s * 0.066, 0.036, 0.232], 0.021, 0.024, 8);
  });
  return c.done();
}
/** The newspaper it hides behind: open, about its middle, its front page along +z. */
export function newsShape(): Coloured {
  const c = new Crayon();
  const fold = (t: number[], u0: number, u1: number, y0: number, y1: number, s: number, out = 0) => {
    const at = (u: number, y: number): V3 => [s * u, y, 0.1 - u * 0.22 + out];
    face(t, at(u0, y0), at(u1, y0), at(u1, y1), at(u0, y1), [0, 0, 1]);
    face(t, at(u0, y0), at(u1, y0), at(u1, y1), at(u0, y1), [0, 0, -1]);
  };
  c.part('milk', (t) => {
    for (const s of [-1, 1]) fold(t, 0, 0.42, -0.3, 0.3, s);
  });
  c.part('soot', (t) => {
    for (const s of [-1, 1]) {
      fold(t, 0.05, 0.37, 0.2, 0.26, s, 0.004);
      for (let i = 0; i < 6; i++) if (s < 0 || i > 2) fold(t, 0.05, 0.37 - (i % 3) * 0.04, 0.12 - i * 0.065, 0.145 - i * 0.065, s, 0.004); // prettier-ignore
    }
  });
  // A photo in it: a ghost, of course.
  c.part('aqua', (t) => fold(t, 0.06, 0.36, -0.06, 0.155, 1, 0.005));
  c.part('snow', (t) => set(t, (q) => lathe(q, [[0, -0.09], [0.06, -0.09], [0.055, 0.02], [0, 0.07]], 12), [0.21, 0.035, 0.06], { k: [1, 1, 0.2] })); // prettier-ignore
  return c.done();
}

/** Washing day: sheets with two holes in them, and a great many odd socks. */
export const LINE = { from: [-9.4, 3.75, 3.9] as V3, to: [1.7, 3.55, 3.75] as V3 } as const;
function washing(c: Crayon): void {
  const [a, b] = [LINE.from, LINE.to];
  const at = (u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - 0.35 * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u]; // prettier-ignore
  c.part('soot', (t) =>
    line(
      t,
      Array.from({ length: 13 }, (_, i) => at(i / 12)),
      0.012,
      5,
    ),
  );
  const cloth = (u: number, w: number, h: number) => {
    const [x, y, z] = at(u);
    const n = 9;
    const p = (i: number, k: number): V3 => {
      const v = i / n;
      return [x + (v - 0.5) * w, y - 0.02 - k * h, z + 0.07 * sin(v * TURN * 1.5) * (0.3 + k)];
    };
    c.part('snow', (t) => {
      for (let i = 0; i < n; i++)
        for (const [k0, k1] of [
          [0, 0.4],
          [0.4, 1],
        ] as const)
          for (const s of [-1, 1]) face(t, p(i, k0), p(i + 1, k0), p(i + 1, k1), p(i, k1), [0, 0, s]);
    });
    // (Two holes to look out of.)
    c.part('soot', (t) => {
      for (const s of [-1, 1])
        for (const d of [-1, 1]) {
          const v = 0.5 + s * 0.11;
          set(t, (q) => orb(q, [0, 0, 0], 0.065, 0.09, 10), [x + (v - 0.5) * w, y - 0.3 * h, z + 0.07 * sin(v * TURN * 1.5) * 0.6 + d * 0.01], { k: [1, 1, 0.12] }); // prettier-ignore
        }
    });
    c.part('sunflower', (t) => {
      for (const s of [-1, 1]) box(t, x + s * w * 0.42 - 0.018, x + s * w * 0.42 + 0.018, y - 0.09, y + 0.05, z - 0.03, z + 0.03); // prettier-ignore
    });
  };
  cloth(0.16, 1.05, 1.25);
  cloth(0.52, 0.8, 0.85);
  cloth(0.79, 1.1, 1.2);
  const sock = (u: number, col: 'poppy' | 'lime' | 'violet' | 'sunflower' | 'aqua') =>
    c.part(col, (t) => {
      const [x, y, z] = at(u);
      rod(t, [x, y, z], [x, y - 0.3, z], 0.06, 8);
      rod(t, [x, y - 0.3, z], [x + 0.13, y - 0.36, z], 0.062, 8, 0.055);
      orb(t, [x + 0.14, y - 0.365, z], 0.06, 0.06, 8);
      orb(t, [x, y - 0.3, z], 0.064, 0.064, 8);
    });
  (['poppy', 'lime', 'violet', 'sunflower', 'aqua', 'poppy'] as const).forEach((col, i) => sock([0.28, 0.33, 0.38, 0.65, 0.92, 0.965][i]!, col)); // prettier-ignore
}

/** Where all the paper went: across the floor, round the tap and up over the line. */
function paper(c: Crayon): void {
  c.part('snow', (t) => {
    const way: V3[] = [
      [0.75, 0.02, 8.5],
      [0.2, 0.015, 7.75],
      [-0.9, 0.015, 7.9],
      [-1.6, 0.015, 8.6],
      [-2.6, 0.015, 8.35],
      [-3.0, 0.4, 9.25],
      [-3.35, 0.93, 9.45],
    ];
    for (let i = 0; i + 1 < way.length; i++) {
      const [p, q] = [way[i]!, way[i + 1]!];
      const l = Math.hypot(q[0] - p[0], q[2] - p[2]);
      const [ox, oz] = [(-(q[2] - p[2]) / l) * 0.06, ((q[0] - p[0]) / l) * 0.06];
      const at = (v: V3, s: number): V3 => [v[0] + ox * s, v[1] + 0.012, v[2] + oz * s];
      face(t, at(p, -1), at(q, -1), at(q, 1), at(p, 1), [0, 1, 0]);
      face(t, at(p, -1), at(q, -1), at(q, 1), at(p, 1), [0, -1, 0]);
    }
  });
}

/** A basin and a glass with a set of teeth in it. It looks along +z. */
export const TEETH: V3 = [-3.2, 1.0, 9.62];
function basin(c: Crayon): void {
  c.part('snow', (t) => {
    rod(t, [0, 0, 0], [0, 0.75, 0], 0.13, 12, 0.1);
    lathe(t, [[0, 0.62], [0.18, 0.66], [0.42, 0.86], [0.44, 0.94], [0.36, 0.94], [0.2, 0.8], [0, 0.76]], 18); // prettier-ignore
  });
  c.part('sunflower', (t) => {
    line(t, [[0, 0.9, -0.36], [0, 1.12, -0.36], [0, 1.16, -0.2], [0, 1.08, -0.16]], 0.03, 7); // prettier-ignore
    // The mirror's frame.
    const at = (i: number): V3 => [cos((i / 20) * TURN) * 0.42, 2.0 + sin((i / 20) * TURN) * 0.55, -0.34];
    line(
      t,
      Array.from({ length: 21 }, (_, i) => at(i)),
      0.055,
      7,
    );
  });
  c.part('sky', (t) => set(t, (q) => orb(q, [0, 0, 0], 0.41, 0.54, 20), [0, 2.0, -0.38], { k: [1, 1, 0.06] })); // prettier-ignore
  c.part('milk', (t) => {
    // (Somebody has breathed on it and drawn a face.)
    for (const s of [-1, 1]) orb(t, [s * 0.1, 2.1, -0.345], 0.03, 0.03, 7);
    line(t, Array.from({ length: 7 }, (_, i): V3 => [(i / 3 - 1) * 0.16, 1.9 + (i / 3 - 1) ** 2 * 0.07, -0.345]), 0.018, 5); // prettier-ignore
  });
}
/** One half of the teeth, about their hinge at the back; they look along +z. */
export function teethShape(up: boolean): Coloured {
  const s = up ? 1 : -1;
  return new Crayon()
    .part('coral', (t) =>
      set(t, (q) => prismY(q, softRect(0.17, 0.16, 0.07, 4), 0, 0.05), [0, up ? 0.045 : -0.095, 0.08], {}),
    ) // prettier-ignore
    .part('snow', (t) => {
      for (let i = 0; i < 7; i++) {
        const a = ((i - 3) / 3) * 1.15;
        const [x, z] = [sin(a) * 0.07, 0.075 + cos(a) * 0.07];
        rod(t, [x, s * 0.05, z], [x, s * 0.012, z], 0.016, 6);
      }
    })
    .done();
}

export function secondDoor(c: Crayon): void {
  doorway(c, [2.2, 6], 'z', 2.7, 3.1, 0.3, 'walnut', 'teal');
}
