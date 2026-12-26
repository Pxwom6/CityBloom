import { cos, sin } from '../../maths';
import type { Colour } from '../../kit/colours';
import { box, lathe, prismX, prismY, prismZ, softRect, type P2, type V3 } from '../../kit/geometry';
import { rod, solid, star, TURN } from '../../kit/parkToys';
import { heart } from '../bed';
import { Crayon, orb, set } from '../crayon';
import type { Coloured } from '../train';
import { carpet, ceiling, floor, line, wall, type Paper } from './walls';

/** The last room: somebody large is asleep in it, in striped pyjamas, and frightened of people. */

const PAPER: Paper = { low: 'navy', stripes: ['periwinkle', 'blue'], trim: 'snow', wide: 0.62 };
export const BEDROOM = { x0: -2.95, x1: 10, z0: -10, z1: -2.35, high: 4.6 } as const;
const Q = TURN / 4;
/** Its bed (as long as the room's wall allows), and where it sits up in it. */
export const NEST = { at: [0.35, 0, -8.55] as V3, long: 1.95, wide: 1.0, top: 0.78 } as const;
export const SITSUP: V3 = [0.0, 0.95, -8.7];
/** Its bedside lamp: the middle of its shade. */
export const LAMP: V3 = [2.95, 1.35, -8.9];
/** The cat flap: the hole in the wall at the end, and what it is hung from. */
export const FLAP = { x: -2.95, z: -6, wide: 2.3, high: 2.75 } as const;

/** Small round ones, all over the room: where they are, how large, which way they look (radians from +z), their colour. */
export const FLUFFS: readonly { at: V3; r: number; turn: number; c: Colour }[] = [
  { at: [5.2, 0.24, -9.0], r: 0.24, turn: -0.5, c: 'lavender' },
  { at: [4.65, 0.17, -8.6], r: 0.17, turn: -0.4, c: 'flamingo' },
  { at: [5.05, 2.52, -9.62], r: 0.22, turn: -0.45, c: 'lime' },
  { at: [4.55, 2.47, -9.6], r: 0.17, turn: -0.3, c: 'aqua' },
  { at: [-1.05, 0.2, -7.35], r: 0.16, turn: 0.4, c: 'marigold' },
  { at: [0.9, 0.2, -7.36], r: 0.16, turn: -0.2, c: 'lime' },
  { at: [-1.6, 3.25, -9.7], r: 0.19, turn: 0.35, c: 'lavender' },
  { at: [-2.1, 3.27, -9.7], r: 0.21, turn: 0.45, c: 'flamingo' },
  { at: [1.7, 0.27, -3.5], r: 0.27, turn: Math.PI + 0.3, c: 'aqua' },
  { at: [1.05, 0.19, -3.45], r: 0.19, turn: Math.PI + 0.15, c: 'lemon' },
  { at: [-1.5, 0.3, -3.55], r: 0.3, turn: Math.PI - 0.3, c: 'poppy' },
  { at: [-0.5, 1.72, -3.2], r: 0.18, turn: Math.PI, c: 'lime' },
];

export function bedroomShape(): Coloured {
  const c = new Crayon();
  const { x0, x1, z0, z1, high } = BEDROOM;
  wall(c, [x1, z1], [x1, z0], high, PAPER);
  wall(c, [x1, z0], [x0, z0], high, PAPER);
  wall(c, [x0, z0], [x0, -3], high, PAPER, { hole: [4 - FLAP.wide / 2, 4 + FLAP.wide / 2, FLAP.high] });
  wall(c, [x0, -3], [3, -3], high, PAPER);
  wall(c, [3, -3], [3, z1], high, PAPER);
  wall(c, [3, z1], [x1, z1], high, PAPER, { hole: [1.65, 4.35, 3.45] });
  floor(c, [x0, x1, z0, z1], ['larch', 'oak'], 1.9, 0.36);
  ceiling(c, [x0, x1, z0, z1], high, 'navy');
  const bend = Array.from({ length: 9 }, (_, i): [number, number] => {
    const a = (i / 8) * Q;
    return [3 + cos(a) * 3, -3 - sin(a) * 3];
  });
  carpet(c, [[6, z1], ...bend, [x0 - 0.2, -6]], 2.6, 'lavender', 'milk');
  nest(c);
  c.put([LAMP[0], 0, LAMP[2]], {}, sideTable);
  wardrobe(c);
  shelf(c);
  for (const f of FLUFFS) c.put(f.at, { y: f.turn }, (q) => fluff(q, f.r, f.c));
  // Stars that shine in the dark, stuck on by somebody who could reach the ceiling.
  c.lamp('lemon', (t) => {
    for (let i = 0; i < 26; i++) {
      const [x, z] = [x0 + 0.7 + ((i * 3.7) % 1) * 0 + (((i * 47) % 100) / 100) * (x1 - x0 - 1.4), z0 + 0.6 + (((i * 71) % 100) / 100) * (z1 - z0 - 1.2)]; // prettier-ignore
      set(t, (q) => star(q, [0, 0, 0], 0.09 + (i % 3) * 0.035, 0.015), [x, high - 0.03, z], { x: Q, y: i });
    }
    for (let i = 0; i < 9; i++) set(t, (q) => star(q, [0, 0, 0], 0.08 + (i % 3) * 0.03, 0.015), [-2.3 + i * 1.38, 3.3 + ((i * 5) % 7) * 0.13, z0 + 0.03], { y: Math.PI, z: i }); // prettier-ignore
  });
  flapFrame(c);
  return c.done();
}

/** (Its head is no higher than that: those in the second bed look over it.) */
function nest(c: Crayon): void {
  const [x, , z] = NEST.at;
  const { long, wide, top } = NEST;
  c.part('chestnut', (t) => {
    for (const [s, h] of [
      [1, 1.45],
      [-1, 1.25],
    ] as const) {
      // prettier-ignore
      const at = x + s * (long + 0.06);
      prismX(t, [[z - wide - 0.06, 0.2], [z - wide - 0.06, h - 0.35], [z - wide * 0.5, h], [z + wide * 0.5, h], [z + wide + 0.06, h - 0.35], [z + wide + 0.06, 0.2]], at - 0.07, at + 0.07); // prettier-ignore
      for (const q of [-1, 1])
        rod(t, [at, 0, z + q * (wide + 0.04)], [at, h - 0.2, z + q * (wide + 0.04)], 0.085, 9);
    }
    for (const s of [-1, 1]) box(t, x - long, x + long, 0.3, 0.55, z + s * wide - 0.06, z + s * wide + 0.06);
  });
  c.part('sunflower', (t) => {
    for (const [s, h] of [
      [1, 1.45],
      [-1, 1.25],
    ] as const)
      // prettier-ignore
      for (const q of [-1, 1]) orb(t, [x + s * (long + 0.06), h - 0.12, z + q * (wide + 0.04)], 0.12, 0.12, 11);
    set(t, (q) => heart(q, 0.26), [x - long - 0.14, 0.85, z], { y: Q });
  });
  c.part('milk', (t) => {
    prismY(
      t,
      softRect(long * 2, wide * 2, 0.16, 3).map(([a, b]): P2 => [a + x, b + z]),
      0.5,
      top,
    );
    set(t, (q) => orb(q, [0, 0, 0], 0.62, 0.24, 16), [x + long - 0.45, top + 0.14, z], { y: Q, k: [1.25, 1, 0.72] }); // prettier-ignore
  });
  // Its slippers: large, and rabbits too.
  c.put([-1.5, 0, -7.1], { y: 0.5 }, bigSlipper);
  c.put([-1.98, 0, -7.25], { y: 0.15 }, bigSlipper);
}
function bigSlipper(c: Crayon): void {
  c.part('aqua', (t) => {
    set(t, (q) => orb(q, [0, 0, 0], 0.19, 0.15, 12), [0, 0.13, 0], { k: [1, 1, 1.6] });
    for (const s of [-1, 1]) set(t, (q) => orb(q, [0, 0.13, 0], 0.045, 0.15, 8), [s * 0.08, 0.24, 0.05], { z: -s * 0.3, x: -0.5 }); // prettier-ignore
  });
  c.part('soot', (t) => {
    for (const s of [-1, 1]) orb(t, [s * 0.07, 0.19, 0.24], 0.02, 0.024, 7);
  });
  c.part('flamingo', (t) => orb(t, [0, 0.14, 0.3], 0.03, 0.025, 7));
}
function sideTable(c: Crayon): void {
  c.part('chestnut', (t) => {
    prismY(t, softRect(0.7, 0.6, 0.08, 2), 0.72, 0.82);
    for (const x of [-1, 1])
      for (const z of [-1, 1]) rod(t, [x * 0.26, 0.74, z * 0.22], [x * 0.3, 0, z * 0.25], 0.04, 7);
  });
  c.part('milk', (t) => {
    rod(t, [0, 0.82, 0], [0, 1.2, 0], 0.075, 10, 0.055);
    // A glass of water, and a bedtime book about people.
    rod(t, [0.24, 0.82, 0.16], [0.24, 0.98, 0.16], 0.045, 9);
    box(t, -0.27, -0.03, 0.83, 0.875, 0.06, 0.26);
  });
  c.part('poppy', (t) => box(t, -0.28, -0.02, 0.875, 0.892, 0.05, 0.27));
}
/** The shade of its lamp, a toadstool, about the middle: it is lit by what is in it, as bright as that is. */
export function shadeShape(): Coloured {
  return new Crayon()
    .part('poppy', (t) =>
      lathe(
        t,
        [
          [0, -0.1],
          [0.36, -0.12],
          [0.35, -0.02],
          [0.24, 0.13],
          [0, 0.2],
        ],
        18,
      ),
    ) // prettier-ignore
    .part('milk', (t) => {
      for (let i = 0; i < 7; i++)
        orb(t, [cos(i * 0.9) * 0.27, 0.05 + (i % 2) * 0.03, sin(i * 0.9) * 0.27], 0.05, 0.035, 8);
      orb(t, [0, 0.19, 0], 0.06, 0.03, 8);
    })
    .done();
}

function wardrobe(c: Crayon): void {
  // Its door is ajar.
  c.put([4.85, 0, -9.62], {}, (q) => {
    q.part('rosewood', (t) => {
      box(t, -0.75, 0.75, 0.1, 2.25, -0.34, 0.3, ['z+']);
      prismZ(t, [[-0.88, 2.18], [0.88, 2.18], [0.8, 2.32], [-0.8, 2.32]], -0.38, 0.38); // prettier-ignore
      for (const s of [-1, 1]) rod(t, [s * 0.66, 0.12, 0.2], [s * 0.7, 0, 0.24], 0.06, 7);
      box(t, -0.73, -0.02, 0.14, 2.16, 0.3, 0.36);
    });
    q.part('soot', (t) => box(t, -0.02, 0.7, 0.14, 2.16, 0.28, 0.3, ['z-', 'x-', 'x+', 'y-', 'y+']));
    q.put([0.73, 0, 0.33], { y: 0.85 }, (p) => {
      p.part('rosewood', (t) => box(t, -0.72, 0, 0.14, 2.16, -0.03, 0.03));
      p.part('sunflower', (t) => orb(t, [-0.62, 1.1, 0.05], 0.045, 0.045, 8));
    });
    q.part('sunflower', (t) => orb(t, [-0.12, 1.1, 0.39], 0.045, 0.045, 8));
  });
}
function shelf(c: Crayon): void {
  c.part('milk', (t) => {
    box(t, -2.6, -1.1, 3.0, 3.07, -9.95, -9.5);
    box(t, -1.1, 0.1, 1.5, 1.56, -3.4, -3.05);
  });
  // Building bricks, and a book or two.
  for (const [i, col] of (['poppy', 'blue', 'sunflower', 'teal'] as const).entries())
    c.part(col, (t) => box(t, -0.98 + i * 0.13, -0.88 + i * 0.13, 1.56, 1.8 + (i % 2) * 0.07, -3.3, -3.1));
}

/** Round, with short legs, two teeth, and hair that stands on end; it looks along +z. (Its eyes are drawn with everybody's.) */
function fluff(c: Crayon, r: number, col: Colour): void {
  c.part(col, (t) => {
    orb(t, [0, 0, 0], r * 0.86, r * 0.86, 12);
    for (let i = 0; i < 26; i++) {
      const [a, y] = [i * 2.4, 1 - (i / 25) * 1.7];
      const q = Math.sqrt(Math.max(0, 1 - y * y));
      const d: V3 = [cos(a) * q, y, sin(a) * q];
      if (d[2] > 0.72) continue;
      rod(t, [d[0] * r * 0.7, d[1] * r * 0.7, d[2] * r * 0.7], [d[0] * r * 1.18, d[1] * r * 1.18, d[2] * r * 1.18], r * 0.17, 5, r * 0.02); // prettier-ignore
    }
  });
  c.part('soot', (t) => set(t, (q) => orb(q, [0, 0, 0], r * 0.26, r * 0.13, 10), [0, -r * 0.3, r * 0.8], { k: [1, 1, 0.4] })); // prettier-ignore
  c.part('snow', (t) => {
    for (const s of [-1, 1]) box(t, s * r * 0.1 - r * 0.05, s * r * 0.1 + r * 0.05, -r * 0.3, -r * 0.2, r * 0.82, r * 0.92); // prettier-ignore
  });
}

/** Whoever sleeps there, from the hips up, about the middle of it; it looks along +z, as startled as can be. */
export function monsterShape(): Coloured {
  const c = new Crayon();
  c.part('lagoon', (t) => {
    orb(t, [0, 1.15, 0], 0.68, 0.62, 20);
    // Fur: tufts all over but for its face.
    for (let i = 0; i < 90; i++) {
      const [a, y] = [i * 2.4, 1 - (i / 89) * 1.5];
      const q = Math.sqrt(Math.max(0, 1 - y * y));
      const d: V3 = [cos(a) * q, y, sin(a) * q];
      if (d[2] > 0.55 && d[1] < 0.75) continue;
      const at = (k: number, dy = 0): V3 => [d[0] * 0.68 * k, 1.15 + d[1] * 0.62 * k + dy, d[2] * 0.68 * k];
      rod(t, at(0.86), at(1.14, 0.03), 0.085, 5, 0.008);
    }
    for (const s of [-1, 1])
      set(t, (q) => orb(q, [0, 0, 0], 0.15, 0.2, 10), [s * 0.62, 1.42, -0.02], { z: -s * 0.7 });
  });
  // Pyjamas.
  for (const k of [0, 1])
    c.part(k ? 'poppy' : 'milk', (t) => {
      const [y0, y1, n] = [-0.35, 0.78, 10];
      for (let i = k; i < n; i += 2) {
        const p = (j: number): P2 => {
          const u = j / n;
          return [0.72 + 0.09 * sin(u * Math.PI) - 0.16 * u * u, y0 + (y1 - y0) * u];
        };
        lathe(t, [[0, p(i)[1]], p(i), p(i + 1), [0, p(i + 1)[1]]], 20);
      }
    });
  c.part('sunflower', (t) => {
    for (const y of [0.05, 0.3, 0.55]) orb(t, [0, y, 0.79 - Math.abs(y - 0.25) * 0.12], 0.055, 0.055, 9);
  });
  c.part('snow', (t) => {
    // A collar; and a pocket's edge.
    for (const s of [-1, 1]) prismZ(t, [[0, 0.74], [s * 0.34, 0.84], [s * 0.3, 0.6]], 0.6, 0.68); // prettier-ignore
    for (const s of [-1, 1]) orb(t, [s * 0.225, 1.32, 0.56], 0.2, 0.225, 16);
    // Two teeth, with a gap.
    for (const s of [-1, 1]) prismZ(t, [[s * 0.1 - 0.055, 0.98], [s * 0.1 + 0.055, 0.98], [s * 0.1 + 0.045, 0.88], [s * 0.1 - 0.045, 0.88]], 0.665, 0.71); // prettier-ignore
  });
  c.part('soot', (t) => {
    for (const s of [-1, 1]) orb(t, [s * 0.2, 1.31, 0.735], 0.058, 0.066, 12);
    set(t, (q) => orb(q, [0, 0, 0], 0.235, 0.17, 18), [0, 0.86, 0.6], { k: [1, 1, 0.45] });
    for (const s of [-1, 1]) line(t, [[s * 0.1, 1.62, 0.5], [s * 0.24, 1.68, 0.44], [s * 0.38, 1.62, 0.38]], 0.028, 6); // prettier-ignore
  });
  c.part('salmon', (t) =>
    set(t, (q) => orb(q, [0, 0, 0], 0.13, 0.07, 12), [0, 0.76, 0.665], { k: [1, 1, 0.4] }),
  );
  c.part('flamingo', (t) => {
    orb(t, [0, 1.13, 0.66], 0.085, 0.065, 11);
    for (const s of [-1, 1]) set(t, (q) => orb(q, [0, 0, 0], 0.1, 0.07, 10), [s * 0.43, 1.07, 0.47], { y: s * 0.7, k: [1, 1, 0.4] }); // prettier-ignore
  });
  c.part('lemon', (t) => {
    for (const s of [-1, 1]) rod(t, [s * 0.32, 1.62, 0.12], [s * 0.42, 1.88, 0.14], 0.075, 9, 0.012);
  });
  // A nightcap, that hangs down one side.
  c.part('violet', (t) => {
    const way: [V3, number][] = [
      [[0, 1.66, -0.08], 0.36],
      [[0.03, 1.85, -0.1], 0.29],
      [[0.16, 2.02, -0.1], 0.2],
      [[0.38, 2.06, -0.08], 0.13],
      [[0.6, 1.92, -0.05], 0.07],
      [[0.7, 1.7, -0.02], 0.03],
    ];
    for (let i = 0; i + 1 < way.length; i++) {
      rod(t, way[i]![0], way[i + 1]![0], way[i]![1], 14, way[i + 1]![1]);
      if (i) orb(t, way[i]![0], way[i]![1], way[i]![1], 12);
    }
  });
  c.part('milk', (t) => {
    orb(t, [0.71, 1.62, -0.01], 0.1, 0.1, 11);
    lathe(t, [[0.3, 1.58], [0.43, 1.58], [0.43, 1.7], [0.3, 1.72]], 18, 0, -0.08); // prettier-ignore
  });
  return c.done();
}
/** An arm from its shoulder up, `side` 1 the one at +x: one paw has a telephone in it, the other a teddy that is a boy. */
export function monsterArm(side: 1 | -1): Coloured {
  const c = new Crayon();
  for (const k of [0, 1])
    c.part(k ? 'poppy' : 'milk', (t) => {
      for (let i = k; i < 6; i += 2) rod(t, [side * i * 0.03, i * 0.085, 0], [side * (i + 1) * 0.03, (i + 1) * 0.085, 0], 0.16 - i * 0.004, 11); // prettier-ignore
    });
  c.part('lagoon', (t) => {
    orb(t, [side * 0.22, 0.66, 0], 0.17, 0.17, 12);
    for (const a of [-0.7, 0, 0.7]) rod(t, [side * 0.22, 0.7, 0], [side * 0.22 + sin(a) * 0.24, 0.7 + cos(a) * 0.22, 0], 0.065, 8, 0.055); // prettier-ignore
  });
  if (side < 0) {
    c.part('flamingo', (t) => set(t, (q) => prismZ(q, softRect(0.2, 0.36, 0.04, 3), -0.02, 0.02), [-0.24, 0.86, 0.12], {})); // prettier-ignore
    c.part('soot', (t) => {
      set(t, (q) => prismZ(q, softRect(0.17, 0.3, 0.03, 3), 0, 0.004), [-0.24, 0.86, 0.095], { y: Math.PI });
      orb(t, [-0.29, 0.98, 0.145], 0.02, 0.02, 7);
    });
  } else
    c.put([0.26, 0.62, 0.17], { z: -0.35, k: 0.85 }, (q) => {
      q.part('peach', (t) => {
        orb(t, [0, 0.12, 0], 0.115, 0.115, 12);
        for (const s of [-1, 1]) orb(t, [s * 0.16, -0.1, 0.03], 0.035, 0.035, 7);
      });
      q.part('blue', (t) => {
        lathe(t, [[0, -0.22], [0.1, -0.22], [0.09, 0], [0, 0.03]], 12); // prettier-ignore
        for (const s of [-1, 1]) rod(t, [s * 0.07, -0.04, 0], [s * 0.15, -0.09, 0.02], 0.034, 7);
      });
      q.part('soot', (t) => {
        for (const s of [-1, 1]) rod(t, [s * 0.05, -0.2, 0], [s * 0.06, -0.36, 0.02], 0.038, 7);
        for (const s of [-1, 1]) orb(t, [s * 0.04, 0.13, 0.108], 0.012, 0.014, 6);
        line(t, [[-0.035, 0.085, 0.108], [0, 0.07, 0.113], [0.035, 0.085, 0.108]], 0.006, 4); // prettier-ignore
      });
      q.part('poppy', (t) => {
        lathe(t, [[0, 0.15], [0.122, 0.15], [0.105, 0.21], [0, 0.245]], 12); // prettier-ignore
        set(t, (p) => orb(p, [0, 0, 0], 0.08, 0.012, 10), [0, 0.155, 0.12], {});
      });
    });
  return c.done();
}
/** What there is to see of it when it hides: the other end, with a patch and a button that has come undone; about its foot. */
export function bottomShape(): Coloured {
  const c = new Crayon();
  for (const k of [0, 1])
    c.part(k ? 'poppy' : 'milk', (t) => {
      const n = 9;
      for (const s of [-1, 1])
        for (let i = k; i < n; i += 2) {
          const p = (j: number): P2 => {
            const q = (j / n) * (Math.PI / 2 + 0.35) - 0.35;
            return [cos(q) * 0.44, 0.28 + sin(q) * 0.5];
          };
          lathe(t, [[0, p(i)[1]], p(i), p(i + 1), [0, p(i + 1)[1]]], 16, s * 0.27, 0);
        }
    });
  c.part('aqua', (t) => set(t, (q) => prismZ(q, softRect(0.24, 0.22, 0.02, 1), 0, 0.02), [0.28, 0.42, 0.42], { x: -0.28 })); // prettier-ignore
  c.part('soot', (t) => {
    // (Its stitches.)
    for (let i = 0; i < 4; i++) for (const s of [-1, 1]) rod(t, [0.19 + i * 0.06, 0.42 + s * 0.11, 0.445 - s * 0.03], [0.2 + i * 0.06, 0.42 + s * 0.15, 0.432 - s * 0.045], 0.008, 4); // prettier-ignore
  });
  c.part('lagoon', (t) => {
    // And a tail that nobody had seen before.
    rod(t, [0, 0.46, 0.3], [0, 0.6, 0.52], 0.06, 8, 0.045);
    for (let i = 0; i < 10; i++) rod(t, [0, 0.62, 0.54], [cos(i * 2.4) * 0.13, 0.62 + sin(i * 2.4) * 0.13, 0.56 + (i % 3) * 0.05], 0.04, 5, 0.006); // prettier-ignore
  });
  return c.done();
}
/** Its blanket as a hill a metre high and round, that is made as high as whoever is under it: about its foot. */
export function hillShape(): Coloured {
  const c = new Crayon();
  const cols: readonly Colour[] = ['violet', 'lavender', 'plum', 'periwinkle'];
  const [n, rows] = [20, 7];
  const at = (i: number, j: number): V3 => {
    const q = (j / rows) * (Math.PI / 2);
    const a = (i / n) * TURN;
    const r = j === 0 ? 1.06 : cos(q) ** 0.8;
    return [cos(a) * r, j === 0 ? -0.12 : sin(q), sin(a) * r];
  };
  for (const [k, col] of cols.entries())
    c.part(col, (t) => {
      for (let i = 0; i < n; i++)
        for (let j = 0; j < rows; j++) {
          if (((i >> 1) + j * 3) % 4 !== k) continue;
          const [a, b, d, e] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
          t.push(...a, ...d, ...b);
          if (j < rows - 1) t.push(...a, ...e, ...d);
        }
    });
  return c.done();
}
/** The blanket itself, flat over the foot of its bed. */
export function coverShape(): Coloured {
  const c = new Crayon();
  const [x, , z] = NEST.at;
  c.part('violet', (t) => prismY(t, softRect(2.9, 2.16, 0.2, 3).map(([a, b]): P2 => [a + x - 0.52, b + z]), 0.52, NEST.top + 0.06)); // prettier-ignore
  c.part('milk', (t) => box(t, x + 0.74, x + 1.0, 0.56, NEST.top + 0.08, z - 1.07, z + 1.07));
  return c.done();
}

/** The flap, from what it hangs on down: it swings about z. Its cat is asleep on it. */
export function flapShape(): Coloured {
  const { wide, high } = FLAP;
  const c = new Crayon();
  c.part('marigold', (t) => prismX(t, softRect(wide - 0.12, high - 0.1, 0.3, 4).map(([z, y]): P2 => [z, y - high / 2]), -0.05, 0.05)); // prettier-ignore
  c.part('chestnut', (t) => {
    for (const s of [-1, 1]) {
      const at = (y: number, z: number): V3 => [s * 0.06, y - high / 2, z];
      // A cat's face, eyes shut.
      for (const q of [-1, 1]) {
        line(t, [at(0.32, q * 0.42), at(0.24, q * 0.3), at(0.32, q * 0.18)], 0.03, 6);
        for (const k of [-1, 0, 1])
          line(t, [at(-0.02 + k * 0.05, q * 0.26), at(k * 0.14, q * 0.72)], 0.016, 5);
        line(t, [at(-0.02, 0), at(-0.14, q * 0.09), at(-0.1, q * 0.19)], 0.024, 6);
      }
    }
  });
  c.part('flamingo', (t) => {
    for (const s of [-1, 1]) orb(t, [s * 0.06, 0.02 - high / 2, 0], 0.07, 0.05, 9);
  });
  return c.done();
}
/** Its frame alone, for the side of the house where they come out. */
export function flapFrameShape(): Coloured {
  const c = new Crayon();
  flapFrame(c);
  return c.done();
}
function flapFrame(c: Crayon): void {
  const { x, z, wide, high } = FLAP;
  c.part('snow', (t) => {
    for (const s of [-1, 1]) box(t, x - 0.1, x + 0.12, 0, high + 0.12, z + s * (wide / 2 + 0.06) - 0.09, z + s * (wide / 2 + 0.06) + 0.09); // prettier-ignore
    box(t, x - 0.1, x + 0.12, high, high + 0.2, z - wide / 2 - 0.15, z + wide / 2 + 0.15);
  });
  c.part('marigold', (t) => {
    // Two ears on top of it.
    for (const s of [-1, 1]) {
      const at = (d: number): V3[] => [[x + d, high + 0.2, z + s * 1.0], [x + d, high + 0.2, z + s * 0.4], [x + d, high + 0.75, z + s * 0.86]]; // prettier-ignore
      solid(t, [at(0), at(0.1)], [-1, 0, 0], [1, 0, 0]);
    }
  });
}
