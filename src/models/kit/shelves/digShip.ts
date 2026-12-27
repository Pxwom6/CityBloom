import { TRI_FAR, TRI_NEAR, TRI_SKY } from '../../baked';
import { cos, hypot, sin } from '../../maths';
import { fine, hoop, nearer, pipe } from '../drawing';
import { box, cap, lathe, loft, ngon, prismZ, type P2, type Tris, type V3 } from '../geometry';
import { count, pick, piece, size, yes, type Maker } from '../piece';

/**
 * What stands over the second thing from under the hill (docs/plans/the-dig.md): a pirate ship for a house, which leans; a
 * mast with sails for whoever wants one on theirs; the sea, cut out of plywood; a flamingo to blow up; and a post
 * that knows the way to the beach. Each is a closed solid.
 */

const COLOUR = ['awning', 'accent', 'sign', 'metal', 'door', 'roof', 'wood', 'trim', 'wall', 'wall_alt'] as const; // prettier-ignore

const near = (m: Maker, make: () => void): void => (m.levels ? m.only(TRI_NEAR | TRI_FAR, make) : make());
const afar = (m: Maker, make: () => void): void => m.only(TRI_SKY, make, true);

/**
 * What leans over, toward whoever looks at it (−z), so many degrees about where it stands, and has its front (+x) so many
 * in the air; nothing goes underground.
 */
function leaning(degrees: number, up: number): (p: V3) => V3 {
  const [a, b] = [(degrees * Math.PI) / 180, (up * Math.PI) / 180];
  const [c, s, cu, su] = [cos(a), sin(a), cos(b), sin(b)];
  return ([x, y, z]) => {
    const h = y * c + z * s;
    return [x * cu - h * su, Math.max(0, h * cu + x * su), z * c - y * s];
  };
}

/** An outline that runs clockwise, made bigger all round by so much: what lies on something of its own shape. */
const around = (line: readonly P2[], by: number): P2[] =>
  line.map(([x, y], i) => {
    const [a, b] = [line[(i + line.length - 1) % line.length]!, line[(i + 1) % line.length]!];
    const [p, q] = [hypot(x - a[0], y - a[1]), hypot(b[0] - x, b[1] - y)];
    const [dx, dy] = [(x - a[0]) / p + (b[0] - x) / q, (y - a[1]) / p + (b[1] - y) / q];
    const l = hypot(dx, dy) || 1;
    return [x - (dy / l) * by, y + (dx / l) * by];
  });

/** A ring across a ship: what it has on its left (+z) and the same on its right, its corners going up. */
const across = (x: (y: number) => number, side: readonly P2[], to: (p: V3) => V3): V3[] => [
  ...side.map(([z, y]) => to([x(y), y, -z])),
  ...[...side].reverse().map(([z, y]) => to([x(y), y, z])),
];

/** A round thing stuck on a slanted side: its middle, the way it looks, how far round and how far out. */
function knob(t: Tris, at: V3, out: V3, r: number, from: number, to: number, n: number, r1 = r): void {
  const l = hypot(out[0], out[1], out[2]);
  const w: V3 = [out[0] / l, out[1] / l, out[2] / l];
  // (Across: level, and square to both.)
  const h = hypot(w[0], w[2]) || 1;
  const u: V3 = [w[2] / h, 0, -w[0] / h];
  const v: V3 = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]];
  const ring = (q: number, far: number): V3[] =>
    ngon(n, q).map(([a, b]): V3 => {
      const p = (k: 0 | 1 | 2) => at[k] + u[k] * a - v[k] * b + w[k] * far;
      return [p(0), p(1), p(2)];
    });
  const rings = [ring(r, from), ring(r1, to)];
  loft(t, rings);
  cap(t, rings[0]!, [-w[0], -w[1], -w[2]]);
  cap(t, rings[1]!, w);
}

/** Her lines, by shares of her length (−0.5: her stern, 0.5: her bow): half how wide she is, and how much her side climbs. */
const beam = (u: number): number => {
  const v = u < 0.08 ? (0.08 - u) / 0.58 : (u - 0.08) / 0.425;
  return u < 0.08 ? 1 - 0.2 * v * v : Math.sqrt(Math.max(0.0016, 1 - v * v));
};
const climbs = (u: number): number => {
  const v = Math.max(0, (u - 0.08) / 0.42);
  return v * v;
};
/** Where her high stern ends. */
const POOP = -0.2;
const MANY = [-0.5, -0.36, POOP, -0.06, 0.08, 0.2, 0.3, 0.38, 0.44, 0.48, 0.5];
const SOME = [-0.5, POOP, 0.08, 0.3, 0.44, 0.5];

/** A pirate ship to live in: no masts (those are to be had by the piece). */
export const digshipHull = piece({
  id: 'digship_hull',
  name: 'Pirate ship',
  shelf: 'walls',
  sits: 'ground',
  params: {
    l: size('Length', 34, 10, 48),
    w: size('Width', 10.5, 3, 16),
    h: size('Height of the deck', 6.25, 2, 14),
    leans: count('Leans over (degrees)', 0, 0, 15),
    climbs: count('Front in the air (degrees)', 0, 0, 10),
    holes: count('Portholes', 6, 0, 10),
    skin: pick('Colour', COLOUR, 'wood'),
    low: pick('Colour below', COLOUR, 'door'),
    band: pick('Stripe', COLOUR, 'sign'),
    rail: pick('Rail', COLOUR, 'trim'),
    deck: pick('Deck', COLOUR, 'wall_alt'),
  },
  build(o, m) {
    const to = leaning(o.leans, o.climbs);
    const half = o.w / 2;
    const k = o.h / 6.25;
    const poop = 2.75 * k;
    // (Her stem rakes: her foot is a good deal shorter than her deck.)
    const x = (u: number) => (y: number) =>
      u * o.l - Math.max(0, u) * 2 * 0.09 * o.l * Math.max(0, 1 - y / o.h) + Math.max(0, y - o.h) * 0.1 * u;
    /**
     * From one place along her to another, `side` being half of her across there: [out, up]. `past`: so much longer at
     * either end than her planks, or shorter: two colours in one plane would flicker.
     */
    const along = (
      t: Tris,
      us: readonly number[],
      side: (u: number, b: number) => readonly P2[],
      past = 0,
    ): void => {
      const rings = us.map((u, i) => {
        const more = i ? (i === us.length - 1 ? past : 0) : -past;
        return across((y) => x(u)(y) + more, side(u, beam(u) * half), to);
      });
      loft(t, rings);
      cap(t, rings[0]!, [-1, 0, 0]);
      cap(t, rings[rings.length - 1]!, [1, 0, 0]);
    };
    const hull = (us: readonly number[]) => {
      m.part('ship_low', o.low, (t) =>
        along(t, us, (_, b) => [
          [b * 0.6, -0.25 * o.h],
          [b * 0.9, o.h * 0.24],
          [b, o.h * 0.6],
        ]),
      );
      m.part('ship_side', o.skin, (t) => {
        along(t, us, (u, b) => [
          [b * 0.99, o.h * 0.6],
          [b, o.h],
          [b, o.h + climbs(u) * 1.6 * k],
        ]);
        const back = us.filter((u) => u <= POOP);
        along(t, back, (u, b) => [
          [b, o.h - 0.1],
          [b * 0.96, o.h + poop + (POOP - u) * 3 * k],
        ]);
      });
    };
    near(m, () => {
      hull(MANY);
      m.part('ship_stripe', o.band, (t) =>
        along(
          t,
          MANY,
          (_, b) => [
            [b + 0.2 * k, o.h * 0.6],
            [b + 0.24 * k, o.h * 0.71],
          ],
          0.04,
        ),
      );
      // Her decks, in a paler wood.
      m.part('ship_deck', o.deck, (t) => {
        along(
          t,
          MANY.filter((u) => u >= POOP),
          (u, b) => {
            const y = o.h + climbs(u) * 1.6 * k;
            return [[Math.max(0.01, b - 0.12 * k), y - 0.05], [Math.max(0.01, b - 0.12 * k), y + 0.05]]; // prettier-ignore
          },
          -0.04,
        );
        along(
          t,
          MANY.filter((u) => u <= POOP),
          (u, b) => {
            const y = o.h + poop + (POOP - u) * 3 * k;
            return [[b * 0.95, y - 0.05], [b * 0.95, y + 0.05]]; // prettier-ignore
          },
          -0.04,
        );
      });
      // Her rail; and that of her high stern.
      m.part('ship_rail', o.rail, (t) => {
        const fore = [POOP, ...MANY.filter((u) => u > POOP)];
        for (const s of [1, -1]) {
          const rail = (us: readonly number[], y: (u: number) => number, high: number) => {
            const rings = us.map((u) => {
              const b = beam(u) * half;
              const [i, e] = [Math.max(0.02, b - 0.3 * k), b + 0.14 * k];
              const [a, c] = s > 0 ? [i, e] : [-e, -i];
              const [y0, y1] = [y(u), y(u) + high];
              return ([[a, y0], [a, y1], [c, y1], [c, y0]] as const).map(([z, h]) => to([x(u)(h), h, z])); // prettier-ignore
            });
            loft(t, rings);
            cap(t, rings[0]!, [-1, 0, 0]);
            cap(t, rings[rings.length - 1]!, [1, 0, 0]);
          };
          rail(fore, (u) => o.h + 0.75 * k + climbs(u) * 1.6 * k, 0.22 * k);
          rail(MANY.filter((u) => u <= POOP), (u) => o.h + poop + (POOP - u) * 3 * k - 0.05, 0.3 * k); // prettier-ignore
        }
      });
    });
    // Posts under the rail: nobody misses them from afar.
    fine(m, o.rail, (t) => {
      for (const s of [1, -1])
        for (let i = 0; i < 9; i++) {
          const u = POOP + 0.05 + i * 0.07;
          const b = beam(u) * half - 0.08 * k;
          const y = o.h + climbs(u) * 1.6 * k;
          if (b < 0.6) continue;
          const q = 0.09 * k;
          const [lo, hi] = [y - 0.05, y + 0.78 * k].map(
            (h) =>
            ([[-q, -q], [-q, q], [q, q], [q, -q]] as const).map(([a, c]) => to([x(u)(h) + a, h, s * b + c])), // prettier-ignore
          ) as [V3[], V3[]];
          loft(t, [lo, hi]);
          // (Both ends: on a short, wide ship they stand a little out from under the rail.)
          cap(t, lo, [0, -1, 0]);
          cap(t, hi, [0, 1, 0]);
        }
    });
    /** A round window in her side, or in her stern. */
    const hole = (at: V3, out: V3, r: number) =>
      m.in('window', () => {
        const [p, q] = [to(at), to([at[0] + out[0], at[1] + out[1], at[2] + out[2]])];
        const way: V3 = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
        m.part('window_frame', o.band, (t) => knob(t, p, way, r * 1.32, -0.35, 0.16, 8, r * 1.2));
        m.part('window_glass', 'glass', (t) => knob(t, p, way, r, 0.1, 0.24, 8));
      });
    near(m, () => {
      for (let i = 0; i < o.holes; i++) {
        const u = -0.42 + ((i + 0.5) * 0.78) / o.holes;
        const b = beam(u) * half;
        // (Square to her side there, which draws in toward her bow.)
        const slope = (beam(u + 0.02) - beam(u - 0.02)) * (half / (0.04 * o.l));
        for (const s of [1, -1]) {
          hole([x(u)(o.h * 0.38), o.h * 0.38, s * b * 0.93], [-slope, -0.18, s], 0.62 * k);
          if (u < POOP - 0.03) hole([u * o.l, o.h + poop * 0.45, s * b * 0.985], [0, 0.04, s], 0.55 * k);
        }
      }
      // Three in her stern, which is where the captain lives.
      const b = beam(-0.5) * half;
      for (const z of [-0.6, 0, 0.6]) hole([-0.5 * o.l, o.h + poop * 0.5, z * b], [-1, 0, 0], 0.7 * k);
      m.part('ship_stern', o.band, (t) => {
        for (const y of [o.h - 0.1 * k, o.h + poop * 0.98]) {
          const rings = [-0.03 * o.l * 0.3, 0.05].map(
            (dx) =>
            across(() => -0.5 * o.l + dx, [[b * 1.02, y], [b * 1.02, y + 0.4 * k]], to), // prettier-ignore
          );
          loft(t, rings);
          cap(t, rings[0]!, [-1, 0, 0]);
          cap(t, rings[1]!, [1, 0, 0]);
        }
      });
      // The door to his cabin, up on the deck, and a lantern over her stern.
      nearer(m, 'ship_door', o.low, (t) => {
        const at = POOP * o.l;
        const rings = [at - 0.1, at + 0.14].map((d) => across(() => d, [[0.8 * k, o.h], [0.8 * k, o.h + 2.1 * k]], to)); // prettier-ignore
        loft(t, rings);
        cap(t, rings[0]!, [-1, 0, 0]);
        cap(t, rings[1]!, [1, 0, 0]);
      });
      nearer(m, 'ship_lamp', 'sign', (t) => {
        const y = o.h + poop + 1.4 * k;
        const p = to([-0.485 * o.l, y, 0]);
        lathe(t, [[0, p[1] - 0.5 * k], [0.42 * k, p[1]], [0, p[1] + 0.75 * k]], 6, p[0], p[2]); // prettier-ignore
      });
      nearer(m, 'ship_lamp_foot', 'metal', (t) => {
        const y = o.h + poop + 0.6 * k;
        const [p, q] = [to([-0.485 * o.l, y, 0]), to([-0.485 * o.l, y + 0.9 * k, 0])];
        for (const [a, r] of [[p, 0.12 * k]] as const) lathe(t, [[0, a[1]], [r, a[1]], [r, q[1]], [0, q[1]]], 5, a[0], a[2]); // prettier-ignore
      });
    });
    afar(m, () => hull(SOME));
  },
});

/** A mast with a sail or two, a nest for the lookout and a flag that smiles. */
export const digshipMast = piece({
  id: 'digship_mast',
  name: 'Mast with sails',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    h: size('Height', 18, 4, 36),
    w: size('Width of the sails', 11, 2, 20),
    sails: count('Sails', 2, 0, 3),
    leans: count('Leans over (degrees)', 0, 0, 15),
    climbs: count('Front in the air (degrees)', 0, 0, 10),
    a: pick('Colour', COLOUR, 'awning'),
    b: pick('And', COLOUR, 'trim'),
    stripes: count('Stripes', 7, 1, 11),
    nest: yes('Nest for the lookout', true),
    flag: yes('Flag', true),
    cloth: pick('Colour of the flag', COLOUR, 'accent'),
  },
  build(o, m) {
    const to = leaning(o.leans, o.climbs);
    const thick = Math.max(0.12, o.h * 0.02);
    const pole = (
      t: Tris,
      x0: number,
      y0: number,
      x1: number,
      y1: number,
      z: number,
      r0: number,
      r1: number,
      n: number,
    ) => {
      // prettier-ignore
      const l = hypot(x1 - x0, y1 - y0);
      const [dx, dy] = [(x1 - x0) / l, (y1 - y0) / l];
      const rings = [
        [x0, y0, r0],
        [x1, y1, r1],
      ].map(([x, y, r]) =>
        // prettier-ignore
        ngon(n, r!).map(([a, b]) => to([x! + dy * a, y! - dx * a, z + b])),
      );
      loft(t, rings);
      cap(t, rings[0]!, [-dx, -dy, 0]);
      cap(t, rings[1]!, [dx, dy, 0]);
    };
    // The lowest sail is the biggest; each has a spar over it and hangs a hand's breadth before the mast.
    const foot = o.h * 0.2;
    const room = o.h * (o.nest ? 0.62 : 0.72);
    const n = o.sails;
    const tall = Array.from({ length: n }, (_, i) => (room / (n || 1)) * (1 + (n > 1 ? 0.24 - (0.48 * i) / (n - 1) : 0))); // prettier-ignore
    const sail = (i: number, rows: number, stripes: number) => {
      const y0 = foot + tall.slice(0, i).reduce((a, b) => a + b, 0);
      const high = tall[i]! * 0.88;
      const w = (o.w / 2) * (1 - 0.2 * i);
      const z = -thick * 1.5;
      const belly = o.w * 0.13 * (1 - 0.15 * i);
      /** Across from −1 to 1, up from 0 to 1. */
      const at = (u: number, v: number, back: number): V3 => {
        const wide = w * (1 - 0.13 * v);
        const out = belly * (1 - u * u * 0.75) * sin((0.14 + 0.8 * v) * Math.PI);
        // (Its foot is cut in a bow, or it would hang on the deck.)
        const y = y0 + high * v + (1 - v) * (1 - u * u) * high * 0.1;
        return to([u * wide, y, z - out + back]);
      };
      for (const second of [false, true])
        m.part('sail', second ? o.b : o.a, (t) => {
          for (let s = second ? 1 : 0; s < stripes; s += 2) {
            const [u0, u1] = [-1 + (2 * s) / stripes, -1 + (2 * (s + 1)) / stripes];
            const d = 0.14;
            const rings = Array.from({ length: rows + 1 }, (_, r): V3[] => {
              const v = r / rows;
              return [at(u0, v, 0), at(u0, v, d), at(u1, v, d), at(u1, v, 0)];
            });
            loft(t, rings);
            cap(t, rings[0]!, [0, -1, 0]);
            cap(t, rings[rows]!, [0, 1, 0]);
          }
        });
      return { top: y0 + high, w: w * 0.87, z };
    };
    near(m, () => {
      m.part('mast', 'wood', (t) => pole(t, 0, 0, 0, o.h, 0, thick, thick * 0.6, 8));
      for (let i = 0; i < n; i++) {
        const s = sail(i, 4, o.stripes);
        nearer(m, 'mast_spar', 'wood', (t) => pole(t, -s.w - 0.5, s.top + 0.1, s.w + 0.5, s.top + 0.1, s.z, thick * 0.6, thick * 0.6, 6)); // prettier-ignore
      }
      if (o.nest) {
        const y = foot + room + o.h * 0.02;
        const r = Math.max(0.5, o.h * 0.058);
        const cup = (t: Tris, line: readonly P2[]) => {
          const rings = line.map(([q, h]) => ngon(8, q).map(([a, b]) => to([a, h, b])));
          loft(t, rings);
          cap(t, rings[0]!, [0, -1, 0]);
          cap(t, rings[rings.length - 1]!, [0, 1, 0]);
        };
        m.part('mast_nest', 'door', (t) => cup(t, [[r * 0.72, y], [r, y + r * 1.1]])); // prettier-ignore
        nearer(m, 'mast_nest_rim', 'sign', (t) => cup(t, [[r * 1.1, y + r * 1.02], [r * 1.1, y + r * 1.3]])); // prettier-ignore
      }
    });
    afar(m, () => {
      m.part('mast', 'wood', (t) => pole(t, 0, 0, 0, o.h, 0, thick, thick, 4));
      for (let i = 0; i < n; i++) sail(i, 1, Math.min(3, o.stripes));
    });
    if (!o.flag) return;
    const [w, h] = [o.h * 0.2, o.h * 0.14];
    const top = o.h - 0.1;
    const p = to([0, top, 0]);
    near(m, () =>
      m.turn({ at: p, axis: [0, 1, 0], by: 'wind', rate: 14, swing: 0.28 }, () => {
        // Him, seen from both sides: an eye, a patch and a grin.
        const cloth = (x: number) => sin((x / w) * 5) * 0.045 * h;
        m.part('flag', o.cloth, (t) => {
          const xs = [0, 0.25, 0.5, 0.75, 1].map((q) => q * w);
          const rings = xs.map(
            (x): V3[] =>
            [[-0.05, -h], [-0.05, 0], [0.05, 0], [0.05, -h]].map(([z, y]) => [p[0] + thick * 0.5 + x, p[1] + y!, p[2] + z! + cloth(x)]), // prettier-ignore
          );
          loft(t, rings);
          cap(t, rings[0]!, [-1, 0, 0]);
          cap(t, rings[4]!, [1, 0, 0]);
        });
        const [cx, cy] = [p[0] + thick * 0.5 + w * 0.5, p[1] - h * 0.5];
        const z = p[2] + cloth(w * 0.5);
        nearer(m, 'flag_face', 'trim', (t) => prismZ(t, ngon(10, h * 0.38).map(([a, b]): P2 => [cx + a, cy + b]), z - 0.16, z + 0.16)); // prettier-ignore
        fine(m, o.cloth, (t) => {
          const at = (line: readonly P2[]) => prismZ(t, line.map(([a, b]): P2 => [cx + a * h, cy + b * h]), z - 0.2, z + 0.2); // prettier-ignore
          at([[-0.2, 0.04], [-0.1, 0.04], [-0.1, 0.2], [-0.2, 0.2]]); // prettier-ignore
          at([[0.04, 0.02], [0.26, 0.05], [0.24, 0.2], [0.02, 0.17]]); // prettier-ignore
          at([[-0.22, -0.08], [-0.1, -0.2], [0.06, -0.21], [0.2, -0.1], [0.17, -0.07], [0.05, -0.14], [-0.09, -0.13], [-0.18, -0.05]]); // prettier-ignore
        });
      }),
    );
  },
});

/** The sea as it is in a theatre: a few rows of it, cut out, that go to and fro. */
export const digshipWaves = piece({
  id: 'digship_waves',
  name: 'Waves, cut out',
  shelf: 'garden',
  sits: 'ground',
  params: {
    w: size('Length', 8, 2, 40),
    h: size('Height', 1.5, 0.5, 4),
    rows: count('Rows', 2, 1, 5),
    gap: size('Between two rows', 1, 0.5, 4),
    skin: pick('Colour', COLOUR, 'accent'),
    foam: pick('Foam', COLOUR, 'trim'),
  },
  build(o, m) {
    const waves = Math.max(1, Math.round(o.w / (o.h * 1.9)));
    const long = o.w / waves;
    /** The top of one of them, from its foot to the next: it curls over. */
    const crest: readonly P2[] = [[0, 0.5], [0.22, 0.56], [0.42, 0.74], [0.6, 0.97], [0.76, 1], [0.86, 0.9], [0.86, 0.78], [0.76, 0.82], [0.74, 0.66], [0.86, 0.52]]; // prettier-ignore
    const simple: readonly P2[] = [[0, 0.5], [0.42, 0.74], [0.72, 1], [0.86, 0.52]]; // prettier-ignore
    const line = (of: readonly P2[], from: number): P2[] => [
      ...Array.from({ length: waves }, (_, k) =>
        of.map(([x, y]): P2 => [from + (k + x) * long, y * o.h]),
      ).flat(),
      [from + o.w, 0.5 * o.h],
    ];
    for (let r = 0; r < o.rows; r++) {
      const z = (r - (o.rows - 1) / 2) * o.gap;
      const from = -o.w / 2;
      const s = r % 2 ? -1 : 1;
      const row = (of: readonly P2[], foam: boolean) => {
        m.part('wave', o.skin, (t) => prismZ(t, [[from, 0], ...line(of, from), [from + o.w, 0]], z - 0.09, z + 0.09)); // prettier-ignore
        if (foam)
          nearer(m, 'wave_foam', o.foam, (t) => {
            for (let k = 0; k < waves; k++) {
              const at = (p: P2): P2 => [from + (k + p[0]) * long, p[1] * o.h];
              const lip = [[0.42, 0.74], [0.6, 0.97], [0.76, 1], [0.86, 0.9], [0.86, 0.78], [0.76, 0.82], [0.66, 0.82], [0.52, 0.68]] as const; // prettier-ignore
              prismZ(t, around(lip.map((p) => at([...p])), 0.03), z - 0.16, z + 0.16); // prettier-ignore
            }
          });
      };
      // (To and fro, by a share of its height: an arc about a point a quarter of a mile down.)
      m.turn({ at: [0, -400, z], axis: [0, 0, 1], by: 'wind', rate: 9, swing: (s * o.h * 0.3) / 400 }, () => {
        if (!m.levels) return row(crest, true);
        m.only(TRI_NEAR, () => row(crest, true));
        m.only(r ? TRI_FAR : TRI_FAR | TRI_SKY, () => row(simple, false), true);
      });
    }
  },
});

/** A flamingo with a valve. It fits round a waist, or the front of a ship. */
export const digshipFlamingo = piece({
  id: 'digship_flamingo',
  name: 'Blow-up flamingo',
  shelf: 'garden',
  sits: 'ground',
  params: {
    h: size('Height', 3, 1, 10),
    skin: pick('Colour', COLOUR, 'awning'),
    beak: pick('Beak', COLOUR, 'trim'),
    tip: pick('Tip of its beak', COLOUR, 'door'),
  },
  build(o, m) {
    const k = o.h / 3;
    const q = (v: number) => v * k;
    const sides = o.h > 4 ? 10 : 8;
    m.part('flamingo_ring', o.skin, (t) => {
      // A ring that lies down: round its middle, round its tube.
      const [R, r, n, c] = [q(0.95), q(0.38), 12, 6];
      const rings = Array.from({ length: c }, (_, j) => {
        const a = (j / c) * Math.PI * 2;
        return ngon(n, R + cos(a) * r).map(([x, z]): V3 => [x, r + sin(a) * r, z]);
      });
      loft(t, [...rings, rings[0]!]);
    });
    m.part('flamingo_neck', o.skin, (t) =>
      pipe(
        t,
        ([[0.95, 0.4], [1.32, 0.95], [1.12, 1.55], [0.82, 2.05], [1, 2.55], [1.42, 2.62]] as const).map(([x, y]): P2 => [q(x), q(y)]), // prettier-ignore
        [0.3, 0.25, 0.22, 0.21, 0.27, 0.2].map(q),
        sides,
      ),
    );
    m.part('flamingo_beak', o.beak, (t) => pipe(t, [[q(1.38), q(2.62)], [q(1.72), q(2.5)]], [q(0.17), q(0.12)], 6)); // prettier-ignore
    m.part('flamingo_tip', o.tip, (t) => pipe(t, [[q(1.7), q(2.52)], [q(1.86), q(2.18)]], [q(0.125), 0], 6)); // prettier-ignore
    fine(m, o.tip, (t) => {
      for (const s of [1, -1]) knob(t, [q(1.16), q(2.66), q(s * 0.2)], [0, 0.1, s], q(0.06), 0, q(0.06), 6);
    });
    nearer(m, 'flamingo_tail', o.skin, (t) => {
      const line: P2[] = [[-1.25, 0.5], [-1.75, 1.15], [-1.15, 1.02], [-0.85, 0.66]].map(([x, y]) => [q(x!), q(y!)]); // prettier-ignore
      prismZ(t, line, q(-0.16), q(0.16));
    });
  },
});

/** It knows three ways to the beach. */
export const digshipSignpost = piece({
  id: 'digship_signpost',
  name: 'Signpost to the sea',
  shelf: 'garden',
  sits: 'ground',
  params: {
    h: size('Height', 4, 2, 10),
    boards: count('Boards', 3, 1, 5),
    a: pick('Colour', COLOUR, 'accent'),
    b: pick('And', COLOUR, 'sign'),
    c: pick('And', COLOUR, 'awning'),
  },
  build(o, m) {
    const w = o.h * 0.52;
    const high = Math.min(0.75, (o.h * 0.62) / o.boards);
    m.part('signpost', 'wood', (t) => box(t, -0.12, 0.12, 0, o.h, -0.12, 0.12, ['y-']));
    for (let i = 0; i < o.boards; i++) {
      const y = o.h - 0.25 - (i + 1) * high;
      const s = i % 2 ? -1 : 1;
      const board: P2[] = [[-0.35, 0], [0.75, 0], [1, 0.42], [0.75, 0.84], [-0.35, 0.84]]; // prettier-ignore
      m.part(
        'signpost_board',
        [o.a, o.b, o.c][i % 3]!,
        (t) =>
        prismZ(t, board.map(([x, v]): P2 => [s * x * w, y + v * high]), -0.3, -0.12), // prettier-ignore
      );
      // Not a word on it: a wavy line, which is the sea in any language.
      fine(m, 'trim', (t) => {
        const wave = (x: number, up: number): P2 => [s * x * w, y + high * (0.42 + up + (Math.round(x / 0.15) % 2 ? 0.1 : -0.1))]; // prettier-ignore
        const xs = [-0.15, 0, 0.15, 0.3, 0.45, 0.6];
        prismZ(t, [...xs.map((x) => wave(x, -0.07)), ...[...xs].reverse().map((x) => wave(x, 0.07))], -0.35, -0.29); // prettier-ignore
      });
    }
  },
});

/** Where it has been fired from: one sock. */
export const digshipCannon = piece({
  id: 'digship_cannon',
  name: 'Sock cannon',
  shelf: 'garden',
  sits: 'top',
  params: {
    l: size('Length', 2.5, 1, 8),
    sock: yes('Sock on it', true),
    skin: pick('Colour', COLOUR, 'metal'),
    a: pick('Sock', COLOUR, 'awning'),
    b: pick('And', COLOUR, 'trim'),
  },
  build(o, m) {
    const k = o.l / 2.5;
    const q = (v: number) => v * k;
    const tube = (t: Tris, line: readonly P2[], y: number, n: number): void => {
      // [how thick, how far toward −z].
      const rings = line.map(([r, z]) => ngon(n, q(r)).map(([a, b]): V3 => [a, q(y) + b, q(-z)]));
      loft(t, rings);
      cap(t, rings[0]!, [0, 0, 1]);
      cap(t, rings[rings.length - 1]!, [0, 0, -1]);
    };
    m.part('cannon', o.skin, (t) => tube(t, [[0.12, -1.05], [0.42, -0.85], [0.28, 1.1], [0.38, 1.15], [0.38, 1.4]], 0.72, 8)); // prettier-ignore
    m.part('cannon_cart', 'wood', (t) => box(t, q(-0.4), q(0.4), q(0.2), q(0.5), q(-0.55), q(0.75)));
    nearer(m, 'cannon_wheel', 'door', (t) => {
      for (const s of [1, -1])
        for (const z of [-0.35, 0.5]) knob(t, [q(s * 0.4), q(0.27), q(z)], [s, 0, 0], q(0.27), 0, q(0.16), 6);
    });
    if (!o.sock) return;
    // It didn't get far.
    for (const second of [false, true])
      m.part('sock', second ? o.b : o.a, (t) => {
        const at: V3[] = [[0, 0.98, -1.3], [0, 0.98, -1.52], [0, 0.72, -1.62], [0, 0.42, -1.6], [0, 0.14, -1.62], [0, 0.05, -1.95]].map(([x, y, z]) => [q(x!), q(y!), q(z!)]); // prettier-ignore
        for (let i = second ? 1 : 0; i + 1 < at.length; i += 2) {
          const [a, b] = [at[i]!, at[i + 1]!];
          const w: V3 = [0, b[1] - a[1], b[2] - a[2]];
          knob(t, a, w, q(0.2), q(-0.04), hypot(w[1], w[2]) + q(0.04), 6);
        }
      });
  },
});

/** (A wheel for a wall, as a ship has one.) */
export const digshipWheel = piece({
  id: 'digship_wheel',
  name: 'Ship’s wheel',
  shelf: 'windows',
  sits: 'wall',
  params: {
    r: size('Radius', 1, 0.25, 6),
    turns: yes('Turns left', false),
    skin: pick('Colour', COLOUR, 'wood'),
    hub: pick('Middle', COLOUR, 'sign'),
    mark: pick('Painted spoke', COLOUR, 'awning'),
  },
  build(o, m) {
    /** A spoke, from side to side. */
    const spoke = (t: Tris, a: number, thick: number, k: number) => {
      const [c, s] = [cos(a), sin(a)];
      const [l, h] = [o.r, o.r * thick];
      const line: P2[] = [[-l, -h], [l, -h], [l, h], [-l, h]]; // prettier-ignore
      prismZ(t, line.map(([x, y]): P2 => [x * c - y * s, x * s + y * c]), -0.25 - k, -0.13 + k); // prettier-ignore
    };
    const make = () => {
      m.part('wheel', o.skin, (t) => {
        hoop(t, [0, 0], o.r * 0.78, o.r * 0.6, -0.28, -0.1, 12);
        for (let i = 0; i < 4; i++) if (i !== 2) spoke(t, (i * Math.PI) / 4, 0.055, i * 0.004);
      });
      // (One spoke is painted, so that whoever steers knows which way up it is.)
      m.part('wheel_mark', o.mark, (t) => spoke(t, Math.PI / 2, 0.13, 0.05));
      m.part('wheel_hub', o.hub, (t) => prismZ(t, ngon(8, o.r * 0.2), -0.36, 0));
    };
    // (It has only ever gone one way.)
    if (o.turns) m.turn({ at: [0, 0, 0], axis: [0, 0, -1], by: 'wind', rate: -4 }, make);
    else make();
  },
});

/** Lamps on a string from one place to another, as a ship has them that is out to be looked at. */
export const digshipLights = piece({
  id: 'digship_lights',
  name: 'Lights on a string',
  shelf: 'windows',
  sits: 'top',
  params: {
    w: size('Width', 8, 1, 60),
    a: size('Left end, up', 0, 0, 40),
    b: size('Right end, up', 4, 0, 40),
    back: size('Right end, back', 0, -20, 20),
    n: count('Lamps', 6, 1, 24),
    r: size('Lamp', 0.35, 0.1, 2, 0.05),
    sag: size('Slack', 0.5, 0, 6),
  },
  build(o, m) {
    const at = (k: number): V3 => [(k - 0.5) * o.w, Math.max(0.02, o.a + (o.b - o.a) * k - 4 * o.sag * k * (1 - k)), o.back * k]; // prettier-ignore
    const r = 0.05;
    fine(m, 'metal', (t) => {
      const line = Array.from({ length: 6 }, (_, i) => at(i / 5));
      loft(t, line.map(([x, y, z]): V3[] => [[x, y - r, z - r], [x, y + r, z], [x, y - r, z + r]])); // prettier-ignore
      const [p, q] = [line[0]!, line[5]!].map(([x, y, z]): V3[] => [[x, y - r, z - r], [x, y - r, z + r], [x, y + r, z]]); // prettier-ignore
      cap(t, p!, [-1, 0, 0]);
      cap(t, q!, [1, 0, 0]);
    });
    nearer(m, 'shop_bulbs', 'shop_glass', (t) => {
      for (let i = 0; i < o.n; i++) {
        const [x, y, z] = at((i + 0.5) / o.n);
        const [p, q, s]: V3[] = [[x - o.r, y - o.r, z + o.r * 0.6], [x + o.r, y - o.r, z + o.r * 0.6], [x, y - o.r, z - o.r]] as [V3, V3, V3]; // prettier-ignore
        loft(t, [[[x, y - o.r * 2.2, z]], [p!, q!, s!], [[x, y, z]]]);
      }
    });
  },
});
