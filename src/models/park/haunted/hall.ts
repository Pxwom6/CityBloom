import { cos, sin } from '../../maths';
import type { Colour } from '../../kit/colours';
import { box, lathe, prismY, prismZ, softRect, type P2, type V3 } from '../../kit/geometry';
import { rod, solid, TURN } from '../../kit/parkToys';
import { Crayon, orb, set } from '../crayon';
import type { Coloured } from '../train';
import { carpet, ceiling, doorway, floor, line, wall, type Paper } from './walls';

/** The first room of the haunted house: a hall full of relations, who look at whoever comes by. */

const PAPER: Paper = { low: 'plum', stripes: ['violet', 'plum'], trim: 'sunflower' };
export const HALL = { x0: -10, x1: -3, z0: -10, z1: 2.05, high: 4.6 } as const;

/** A picture on the wall: where its middle is and which way it looks (radians round from +z); its eyes, in its own metres. */
export interface Portrait {
  at: V3;
  turn: number;
  who: 'aunt' | 'judge' | 'pirate' | 'baby';
  eyes: readonly P2[];
  /** How large an eye is (m). */
  r: number;
}
const Q = TURN / 4;
export const PORTRAITS: readonly Portrait[] = [
  { at: [-9.94, 2.15, -6.3], turn: Q, who: 'judge', eyes: [[-0.13, 0.1], [0.13, 0.1]], r: 0.085 }, // prettier-ignore
  { at: [-3.06, 2.1, -5.2], turn: -Q, who: 'pirate', eyes: [[-0.15, 0.02], [0.15, 0.02]], r: 0.09 }, // prettier-ignore
  { at: [-9.94, 2.1, -3.1], turn: Q, who: 'aunt', eyes: [[-0.11, 0.0], [0.11, 0.0]], r: 0.075 }, // prettier-ignore
  { at: [-3.06, 2.0, -1.9], turn: -Q, who: 'baby', eyes: [[-0.14, 0.08], [0.14, 0.08]], r: 0.1 }, // prettier-ignore
];
/** Whose tongue comes out behind one's back, and where from. */
export const TONGUE = { who: 2, at: [0, -0.2] } as const;
/** The clock's two doors, where its bat comes out (and which way), and where its pendulum hangs from. */
export const CLOCK = { at: [-3.42, 0, 0.55] as V3, turn: -Q, bat: [0, 2.62, 0.2] as V3, swings: [0, 1.62, 0.16] as V3 } as const; // prettier-ignore

export function hallShape(): Coloured {
  const c = new Crayon();
  const { x0, x1, z0, z1, high } = HALL;
  wall(c, [x0, z0], [x0, z1], high, PAPER);
  wall(c, [x1, z1], [x1, z0], high, PAPER);
  wall(c, [x0, z1], [x1, z1], high, PAPER, { hole: [2.65, 5.35, 3.45] });
  wall(c, [x1, z0], [x0, z0], high, PAPER, { hole: [2.4, 5.6, 3.05] });
  floor(c, [x0, x1, z0, z1], ['navy', 'gunmetal'], 1);
  ceiling(c, [x0, x1, z0, z1], high, 'soot');
  carpet(c, [[-6, z0], [-6, z1 + 0.2]], 2.6, 'poppy', 'sunflower'); // prettier-ignore
  c.part('walnut', (t) => {
    for (const z of [-7.6, -4.6, -1.4])
      box(t, x0, x1, high - 0.32, high, z - 0.14, z + 0.14, ['y+', 'x-', 'x+']);
  });
  mouth(c);
  for (const p of PORTRAITS) c.put(p.at, { y: p.turn }, (q) => picture(q, p));
  c.put(CLOCK.at, { y: CLOCK.turn }, clock);
  for (const [x, z, turn] of [
    [-9.9, -8.1, Q],
    [-9.9, -4.7, Q],
    [-9.9, -1.2, Q],
    [-3.1, -7.2, -Q],
    [-3.1, -3.6, -Q],
  ] as const)
    c.put([x, 2.05, z], { y: turn }, candle);
  // Bats, asleep head down in their nightcaps.
  for (const [i, x] of [-7.3, -6.55, -4.7].entries()) c.put([x, high - 0.33, -4.6 + (i - 1) * 0.03], { y: 0.2 * i }, sleeper); // prettier-ignore
  c.put([-9.35, 0, 1.1], { y: Q + 0.5 }, knight);
  return c.done();
}

/** The way in, from inside: the house's own teeth, and what is left of the day behind them. */
function mouth(c: Crayon): void {
  const z = HALL.z0;
  c.part('poppy', (t) => {
    const lips = Array.from({ length: 15 }, (_, i): V3 => {
      const a = (i / 14) * Math.PI;
      return [-6 + cos(a) * 1.68, Math.max(0.1, sin(a) * 2.75), z + 0.12];
    });
    line(t, lips, 0.19, 8);
    for (const p of lips) orb(t, p, 0.19, 0.19, 8);
  });
  c.part('milk', (t) => {
    for (const [x, k] of [[-6.95, 0.42], [-6.45, 0.62], [-5.5, 0.55], [-5.02, 0.4]] as const) // prettier-ignore
      prismZ(t, [[x - 0.2, 2.55], [x - 0.15, 2.45 - k], [x + 0.15, 2.45 - k], [x + 0.2, 2.55]], z + 0.05, z + 0.2); // prettier-ignore
  });
  // (The corners between the lips and the hole in the wall.)
  c.part('plum', (t) => {
    for (const s of [-1, 1])
      for (let i = 0; i < 7; i++) {
        const [a, b] = [i, i + 1].map((k) => (k / 14) * Math.PI) as [number, number];
        const p = (q: number): V3 => [-6 + s * cos(q) * 1.68, sin(q) * 2.75, z + 0.02];
        const out: V3 = [-6 + s * 1.75, 3.1, z + 0.02];
        const tri = s > 0 ? [p(b), p(a), out] : [p(a), p(b), out];
        for (const v of tri) t.push(...v);
        for (const v of [...tri].reverse()) t.push(...v);
      }
  });
}

function picture(c: Crayon, p: Portrait): void {
  const back: Record<Portrait['who'], Colour> = { aunt: 'verdigris', judge: 'rosewood', pirate: 'navy', baby: 'periwinkle' }; // prettier-ignore
  c.part(back[p.who], (t) => box(t, -0.52, 0.52, -0.68, 0.68, 0, 0.03, ['z-']));
  c.part('sunflower', (t) => {
    // A frame with a good deal on it.
    for (const s of [-1, 1]) {
      box(t, s * 0.58 - 0.08, s * 0.58 + 0.08, -0.76, 0.76, 0, 0.1, ['z-']);
      box(t, -0.66, 0.66, s * 0.74 - 0.08, s * 0.74 + 0.08, 0, 0.1, ['z-']);
      for (const v of [-1, 1]) orb(t, [s * 0.6, v * 0.76, 0.08], 0.115, 0.115, 10);
    }
    orb(t, [0, 0.82, 0.08], 0.14, 0.1, 10);
  });
  const flat = (col: Colour, x: number, y: number, r: number, tall = r, z = 0.05) =>
    c.part(col, (t) => set(t, (q) => orb(q, [0, 0, 0], r, tall, 14), [x, y, z], { k: [1, 1, 0.16] }));
  const [body, skin] = ({ aunt: ['fuchsia', 'mint'], judge: ['soot', 'ash'], pirate: ['poppy', 'marigold'], baby: ['lemon', 'lavender'] } as const)[p.who]; // prettier-ignore
  flat(body, 0, -0.62, 0.44, 0.34, 0.04);
  if (p.who === 'aunt') {
    flat('violet', 0, 0.3, 0.24, 0.32, 0.045);
    flat('lavender', 0, 0.12, 0.27, 0.2, 0.046);
    flat(skin, 0, -0.03, 0.22, 0.26);
    c.part('milk', (t) => {
      for (let i = 0; i <= 8; i++) orb(t, [(i - 4) * 0.055, -0.36 - 0.05 * (1 - ((i - 4) / 4) ** 2), 0.12], 0.036, 0.036, 8); // prettier-ignore
    });
    c.part('poppy', (t) =>
      set(t, (q) => orb(q, [0, 0, 0], 0.07, 0.03, 10), [0, -0.17, 0.09], { k: [1, 1, 0.5] }),
    );
  } else if (p.who === 'judge') {
    flat(skin, 0, 0.02, 0.24, 0.32);
    c.part('milk', (t) => {
      // Sausage curls down either side.
      for (const s of [-1, 1])
        for (let i = 0; i < 6; i++) set(t, (q) => orb(q, [0, 0, 0], 0.1, 0.07, 9), [s * (0.24 + (i % 2) * 0.03), 0.3 - i * 0.13, 0.07], { k: [1, 1, 0.7] }); // prettier-ignore
      for (let i = 0; i < 5; i++) set(t, (q) => orb(q, [0, 0, 0], 0.1, 0.08, 9), [(i - 2) * 0.1, 0.38 - Math.abs(i - 2) * 0.03, 0.08], { k: [1, 1, 0.7] }); // prettier-ignore
      orb(t, [0, -0.34, 0.08], 0.09, 0.1, 8);
    });
    c.part('soot', (t) => line(t, [[-0.09, -0.13, 0.11], [0, -0.1, 0.12], [0.09, -0.13, 0.11]], 0.012)); // prettier-ignore
  } else if (p.who === 'pirate') {
    for (const [x, r] of [[-0.2, 0.17], [0.2, 0.17], [-0.08, 0.2], [0.08, 0.2]] as const) flat(skin, x, -0.05, r, 0.28, 0.05); // prettier-ignore
    c.part('soot', (t) => {
      prismZ(t, [[-0.42, 0.18], [0.42, 0.18], [0.3, 0.36], [0, 0.5], [-0.3, 0.36]], 0.06, 0.12); // prettier-ignore
      // A grin with a gap in it.
      prismZ(t, [[-0.2, -0.13], [-0.1, -0.19], [0.1, -0.19], [0.2, -0.13], [0.09, -0.27], [-0.09, -0.27]], 0.1, 0.115); // prettier-ignore
    });
    c.part('milk', (t) => {
      set(t, (q) => orb(q, [0, 0, 0], 0.055, 0.05, 9), [0, 0.32, 0.125], { k: [1, 1, 0.4] });
      line(t, [[-0.09, 0.25, 0.125], [0.09, 0.29, 0.125]], 0.014); // prettier-ignore
      line(t, [[-0.09, 0.29, 0.125], [0.09, 0.25, 0.125]], 0.014); // prettier-ignore
      box(t, 0.02, 0.07, -0.21, -0.165, 0.112, 0.125);
    });
  } else {
    flat(skin, 0, 0.0, 0.3, 0.3);
    for (const s of [-1, 1]) flat(skin, s * 0.27, 0.25, 0.09, 0.11, 0.045);
    c.part('aqua', (t) => {
      // (Its dummy.)
      set(t, (q) => orb(q, [0, 0, 0], 0.09, 0.06, 12), [0, -0.14, 0.1], { k: [1, 1, 0.4] });
      line(t, Array.from({ length: 9 }, (_, i): V3 => [cos((i / 8) * TURN) * 0.045, -0.16 + sin((i / 8) * TURN) * 0.045, 0.15]), 0.01); // prettier-ignore
    });
    c.part('fuchsia', (t) => rod(t, [0, 0.27, 0.06], [0.03, 0.42, 0.06], 0.025, 6, 0.006));
  }
  c.part('snow', (t) => {
    for (const [x, y] of p.eyes)
      set(t, (q) => orb(q, [0, 0, 0], p.r, p.r * 1.15, 14), [x, y, 0.085], { k: [1, 1, 0.3] });
  });
}

function clock(c: Crayon): void {
  c.part('chestnut', (t) => {
    prismY(t, softRect(0.72, 0.42, 0.05, 1), 0, 0.5);
    for (const s of [-1, 1]) box(t, s * 0.27 - 0.05, s * 0.27 + 0.05, 0.5, 1.75, -0.17, 0.17);
    box(t, -0.3, 0.3, 0.5, 1.75, -0.19, -0.12);
    prismY(t, softRect(0.82, 0.48, 0.05, 1), 1.75, 2.35);
    // A roof like a cuckoo clock's.
    prismZ(t, [[-0.56, 2.35], [0.56, 2.35], [0, 3.05]], -0.22, 0.24); // prettier-ignore
  });
  c.part('soot', (t) => box(t, -0.19, 0.19, 2.42, 2.78, 0.235, 0.245));
  c.part('poppy', (t) => {
    // Its two little doors, open.
    for (const s of [-1, 1]) box(t, s * 0.2 - 0.012, s * 0.2 + 0.012, 2.42, 2.78, 0.24, 0.42);
  });
  c.part('milk', (t) => set(t, (q) => lathe(q, [[0, 0], [0.24, 0], [0.24, 0.03], [0, 0.03]], 20), [0, 2.05, 0.23], { x: Q })); // prettier-ignore
  c.part('soot', (t) => {
    for (let i = 0; i < 12; i++) orb(t, [cos((i / 12) * TURN) * 0.195, 2.05 + sin((i / 12) * TURN) * 0.195, 0.262], i % 3 ? 0.012 : 0.02, undefined, 6); // prettier-ignore
    rod(t, [0, 2.05, 0.27], [0.02, 2.2, 0.27], 0.012, 5);
    rod(t, [0, 2.05, 0.27], [-0.09, 2.11, 0.27], 0.015, 5);
  });
}
/** Its bat, on the end of a spring along +z; and its pendulum, from where it hangs. */
export function cuckooShape(): Coloured {
  const c = new Crayon();
  bat(c);
  c.part('silver', (t) => line(t, Array.from({ length: 26 }, (_, i): V3 => [cos(i * 1.3) * 0.045, sin(i * 1.3) * 0.045, -0.1 - i * 0.03]), 0.01, 5)); // prettier-ignore
  return c.done();
}
export function pendulumShape(): Coloured {
  return new Crayon()
    .part('sunflower', (t) => {
      rod(t, [0, 0, 0], [0, -0.75, 0], 0.014, 6);
      set(t, (q) => orb(q, [0, 0, 0], 0.13, 0.13, 14), [0, -0.8, 0], { k: [1, 1, 0.3] });
    })
    .done();
}
export function tongueShape(): Coloured {
  return new Crayon()
    .part('salmon', (t) =>
      set(t, (q) => orb(q, [0, -0.1, 0], 0.055, 0.12, 12), [0, 0, 0], { k: [1, 1, 0.35] }),
    )
    .done();
}

/** Round, with ears too large for it; it looks along +z. */
export function bat(c: Crayon, open = true): void {
  c.part('violet', (t) => {
    orb(t, [0, 0, 0], 0.13, 0.125, 14);
    for (const s of [-1, 1]) {
      set(t, (q) => orb(q, [0, 0, 0], 0.055, 0.1, 9), [s * 0.085, 0.14, 0], { z: -s * 0.35, k: [1, 1, 0.5] });
      if (!open) continue;
      // Wings held wide.
      const w: P2[] = [[0.1, 0.05], [0.24, 0.17], [0.4, 0.13], [0.36, 0.02], [0.28, 0.04], [0.23, -0.06], [0.16, -0.02], [0.1, -0.07]]; // prettier-ignore
      const at = (z: number) => w.map(([x, y]): V3 => [s * x, y, z]);
      solid(t, [at(-0.02), at(0.015)], [0, 0, -1], [0, 0, 1]);
    }
  });
  c.part('flamingo', (t) => {
    for (const s of [-1, 1]) set(t, (q) => orb(q, [0, 0, 0], 0.03, 0.06, 8), [s * 0.085, 0.14, 0.022], { z: -s * 0.35, k: [1, 1, 0.5] }); // prettier-ignore
    set(t, (q) => orb(q, [0, 0, 0], 0.02, 0.015, 7), [0, 0.0, 0.13], {});
  });
  if (open) {
    c.part('snow', (t) => {
      for (const s of [-1, 1]) orb(t, [s * 0.05, 0.045, 0.1], 0.042, 0.048, 10);
      for (const s of [-1, 1])
        rod(t, [s * 0.022, -0.045, 0.118], [s * 0.022, -0.085, 0.115], 0.012, 5, 0.002);
    });
    c.part('soot', (t) => {
      for (const s of [-1, 1]) orb(t, [s * 0.047, 0.045, 0.135], 0.019, 0.022, 8);
      line(t, [[-0.05, -0.035, 0.12], [0, -0.05, 0.13], [0.05, -0.035, 0.12]], 0.007, 5); // prettier-ignore
    });
  } else
    c.part('soot', (t) => {
      for (const s of [-1, 1]) line(t, [[s * 0.075, 0.05, 0.108], [s * 0.05, 0.035, 0.122], [s * 0.025, 0.05, 0.122]], 0.007, 5); // prettier-ignore
    });
}
/** Hanging from its feet, wrapped in its wings, with a nightcap that points at the floor. */
function sleeper(c: Crayon): void {
  c.put([0, -0.36, 0], { z: Math.PI }, (q) => {
    bat(q, false);
    q.part('plum', (t) => orb(t, [0, -0.13, 0], 0.115, 0.16, 12));
    q.part('aqua', (t) => {
      lathe(t, [[0.12, 0.09], [0.1, 0.17], [0.05, 0.28], [0, 0.4]], 12); // prettier-ignore
      orb(t, [0, 0.42, 0], 0.035, 0.035, 8);
    });
    q.part('snow', (t) => lathe(t, [[0, 0.07], [0.135, 0.07], [0.135, 0.11], [0, 0.11]], 12)); // prettier-ignore
    q.part('soot', (t) => {
      for (const s of [-1, 1]) rod(t, [s * 0.04, -0.26, 0], [s * 0.04, -0.37, 0], 0.012, 5);
    });
  });
}

/** A candle on an arm, that is glad of company. Its back is on the wall. */
function candle(c: Crayon): void {
  c.part('sunflower', (t) => {
    set(t, (q) => orb(q, [0, 0, 0], 0.12, 0.16, 10), [0, 0, 0], { k: [1, 1, 0.3] });
    line(t, [[0, -0.03, 0], [0, -0.1, 0.12], [0, -0.06, 0.22], [0, 0.04, 0.24]], 0.024); // prettier-ignore
    lathe(t, [[0, 0.03], [0.05, 0.03], [0.1, 0.07], [0.095, 0.09], [0, 0.07]], 12, 0, 0.24); // prettier-ignore
  });
  c.part('milk', (t) => {
    rod(t, [0, 0.07, 0.24], [0, 0.32, 0.24], 0.052, 10);
    rod(t, [0.045, 0.3, 0.25], [0.05, 0.2, 0.25], 0.016, 6);
  });
  c.part('soot', (t) => {
    for (const s of [-1, 1]) orb(t, [s * 0.018, 0.22, 0.29], 0.009, 0.013, 6);
    line(t, [[-0.014, 0.175, 0.291], [0, 0.168, 0.294], [0.014, 0.175, 0.291]], 0.005, 4); // prettier-ignore
  });
  c.lamp('lemon', (t) => lathe(t, [[0, 0.33], [0.038, 0.375], [0.03, 0.42], [0, 0.5]], 9, 0, 0.24)); // prettier-ignore
}

/** Somebody in armour who has been told to dust. */
export const DUSTS: V3 = [0.29, 1.32, 0.04];
export const KNIGHT = { at: [-9.35, 0, 1.1] as V3, turn: Q + 0.5 } as const;
function knight(c: Crayon): void {
  c.part('steel', (t) => {
    for (const s of [-1, 1]) {
      rod(t, [s * 0.12, 0.08, 0], [s * 0.11, 0.78, 0], 0.085, 9, 0.1);
      set(t, (q) => orb(q, [0, 0, 0], 0.12, 0.1, 10), [s * 0.13, 0.07, 0.07], { k: [0.8, 0.8, 1.4] });
      orb(t, [s * 0.29, 1.32, 0], 0.115, 0.1, 10);
    }
    lathe(t, [[0, 0.74], [0.2, 0.74], [0.18, 0.95], [0.26, 1.2], [0.2, 1.4], [0, 1.42]], 14); // prettier-ignore
    rod(t, [-0.3, 1.3, 0], [-0.36, 0.95, 0.06], 0.06, 8);
    orb(t, [-0.36, 0.92, 0.07], 0.075, 0.075, 9);
    // The helmet, and its visor, half up.
    lathe(t, [[0, 1.42], [0.16, 1.44], [0.185, 1.62], [0.14, 1.78], [0, 1.83]], 14); // prettier-ignore
  });
  c.part('gunmetal', (t) => {
    prismZ(t, [[-0.12, 1.58], [0.12, 1.58], [0.12, 1.66], [-0.12, 1.66]], 0.15, 0.188); // prettier-ignore
    for (let i = -1; i <= 1; i++) box(t, i * 0.05 - 0.01, i * 0.05 + 0.01, 1.46, 1.54, 0.16, 0.183);
  });
  c.part('snow', (t) => {
    for (const s of [-1, 1]) orb(t, [s * 0.05, 1.62, 0.182], 0.024, 0.026, 8);
  });
  c.part('soot', (t) => {
    for (const s of [-1, 1]) orb(t, [s * 0.05, 1.618, 0.202], 0.011, 0.012, 6);
  });
  c.part('poppy', (t) => {
    for (let i = 0; i < 6; i++) orb(t, [0, 1.86 + 0.05 * sin(i * 0.6), 0.06 - i * 0.055], 0.055, 0.075, 8);
  });
  // An apron with a frill.
  c.part('flamingo', (t) => {
    prismZ(t, [[-0.15, 0.62], [0.15, 0.62], [0.12, 1.02], [-0.12, 1.02]], 0.2, 0.225); // prettier-ignore
    for (let i = 0; i <= 4; i++) orb(t, [(i - 2) * 0.072, 0.61, 0.212], 0.045, 0.045, 7);
  });
}
/** The arm with the duster, from its shoulder up. */
export function dusterShape(): Coloured {
  return new Crayon()
    .part('steel', (t) => {
      rod(t, [0, 0, 0], [0.03, 0.3, 0.12], 0.06, 8);
      orb(t, [0.03, 0.32, 0.13], 0.075, 0.075, 9);
    })
    .part('oak', (t) => rod(t, [0.03, 0.3, 0.13], [0.04, 0.62, 0.17], 0.016, 6))
    .part('aqua', (t) => {
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * TURN;
        rod(t, [0.04, 0.6, 0.17], [0.04 + cos(a) * 0.11, 0.86, 0.17 + sin(a) * 0.11], 0.045, 6, 0.03);
      }
      rod(t, [0.04, 0.6, 0.17], [0.04, 0.93, 0.17], 0.06, 7, 0.03);
    })
    .done();
}

/** What is between the hall and the bath, seen from both. */
export function firstDoor(c: Crayon): void {
  doorway(c, [-6, 2.2], 'x', 2.7, 3.1, 0.3, 'walnut', 'plum');
}
