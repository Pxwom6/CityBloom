import { hypot } from '../../maths';
import type { Role } from '../../roles';
import {
  box,
  cap,
  cosSin,
  lathe,
  loft,
  ngon,
  normalOf,
  offset,
  plan,
  prismX,
  prismY,
  prismZ,
  quad,
  rect,
  sweep,
  tri,
  type P2,
  type Tris,
  type V3,
} from '../geometry';
import { frame, opening, pane, strip, TOPS, windowInto } from '../openings';
import { turnsFor } from '../drawing';
import { count, Maker, pick, piece, size, wallAndGround, yes } from '../piece';
import { CORNERS, WALL_SKINS, WHICH, outline, pitch } from '../walls';

/**
 * What the houses needed that the kit had not: roofs of other shapes (whose tiles are parts of their own, so
 * a whole city's skyline draws the plain roof beneath), a boat, a windmill's sails, a lighthouse's lantern, a
 * castle's teeth, arches, curly gables, timbering, verandas, glasshouses, an observatory, and what a garden
 * has in it.
 */

/** How far a tile course's lower edge stands over the one below (m). */
const LAP = 0.13;
/** A part no longer and no larger than this is left out of the skyline (`SKY_KEEP` in models/baked.ts). */
const SHORT = 7.8;
const SMALL = 9.4;

const mix = (a: V3, b: V3, k: number): V3 => [
  a[0] + (b[0] - a[0]) * k,
  a[1] + (b[1] - a[1]) * k,
  a[2] + (b[2] - a[2]) * k,
];
const far = (a: V3, b: V3) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** A triangle turned, if need be, to look along `n`. */
function toward(t: Tris, a: V3, b: V3, c: V3, n: V3): void {
  const one: Tris = [];
  tri(one, a, b, c);
  if (!one.length) return;
  const m = normalOf(one, 0);
  if (m[0] * n[0] + m[1] * n[1] + m[2] * n[2] < 0) tri(t, a, c, b);
  else t.push(...one);
}

/** Four corners of a slope, seen from outside: low left, low right, high right, high left. */
type Slope = [V3, V3, V3, V3];

/** How much of its course each of `n` courses covers on a slope, for the skyline to leave it out. */
function cover([a, b, c, d]: Slope, n: number): number {
  const rise = far(mix(a, b, 0.5), mix(c, d, 0.5));
  const run = Math.min(far(a, b), SHORT);
  return Math.min(1 / n, Math.max(0.3 / n, (SMALL / run - LAP) / rise));
}

/**
 * Tile courses lying on a slope: each a thin wedge whose lower edge stands over the course below, a part of
 * its own. `lift` is the way they stand up; `ends` closes them where the slope ends in the air.
 */
function lapped(
  m: Maker,
  slope: Slope,
  n: number,
  o: { role: Role; lift: V3; ends: boolean; cover: number },
): void {
  const [a, b, c, d] = slope;
  const up = (p: V3): V3 => [p[0] + o.lift[0], p[1] + o.lift[1], p[2] + o.lift[2]];
  const along: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  for (let i = 0; i < n; i++) {
    const [t0, t1] = [i / n, i / n + o.cover];
    const [p, q] = [mix(a, d, t0), mix(b, c, t0)];
    const [s, r] = [mix(a, d, t1), mix(b, c, t1)];
    const k = Math.max(1, Math.ceil(far(p, q) / SHORT - 1e-6));
    for (let j = 0; j < k; j++)
      m.part('roof_tiles', o.role, (t) => {
        const [p0, q0] = [mix(p, q, j / k), mix(p, q, (j + 1) / k)];
        const [s0, r0] = [mix(s, r, j / k), mix(s, r, (j + 1) / k)];
        quad(t, up(p0), up(q0), r0, s0);
        quad(t, p0, q0, up(q0), up(p0));
        if (o.ends && j === 0) toward(t, p0, up(p0), s0, [-along[0], -along[1], -along[2]]);
        if (o.ends && j === k - 1) toward(t, q0, up(q0), r0, along);
      });
  }
}

// ---------------------------------------------------------------- roofs with a ridge

const RIDGED = ['pitched', 'bell', 'barn', 'arch', 'long'] as const;

/** The underside of a ridged roof from its right eave (+x) over the ridge to its left, as [x, y]. */
function ridgeLine(shape: string, w: number, rise: number, eave: number, front: number): P2[] {
  const h = w / 2;
  if (shape === 'arch')
    return Array.from({ length: 9 }, (_, i) => {
      const [c, s] = cosSin(i / 4);
      return [Math.round(c * h * 1e4) / 1e4, s * rise] as P2;
    });
  if (shape === 'long') {
    // The same pitch both sides, the ridge set nearer the taller wall.
    const tall = Math.min(front, rise * 0.8);
    const x = (tall * h) / (2 * rise - tall);
    const k = rise / (h + x);
    return [
      [h + eave, tall - eave * k],
      [x, rise],
      [-h - eave, -eave * k],
    ];
  }
  const side: P2[] =
    shape === 'barn'
      ? [
          [h, 0],
          [h * 0.62, rise * 0.62],
          [0, rise],
        ]
      : pitch(h, rise, shape === 'bell');
  const [a, b] = [side[0]!, side[1]!];
  const k = (b[1] - a[1]) / (a[0] - b[0]);
  const right: P2[] = [[h + eave, -eave * k], ...side.slice(1)];
  return [
    ...right,
    ...right
      .slice(0, -1)
      .reverse()
      .map(([x, y]) => [-x, y] as P2),
  ];
}

/**
 * A roof with a ridge from front to back, in five shapes, and the walls under its ends: pitched, flared like
 * a bell, a barn's, an arch, or long at the back over a tall front wall (+x).
 */
export const houseRoof = piece({
  id: 'house_roof',
  name: 'Shaped roof',
  shelf: 'roofs',
  sits: 'top',
  params: {
    shape: pick('Shape', RIDGED, 'pitched'),
    w: size('Width of the walls', 5, 1, 16),
    d: size('Depth of the walls', 7, 1, 20),
    rise: size('Rise', 2.5, 0.5, 8),
    eave: size('Eaves', 0.3, 0, 1.5, 0.05),
    verge: size('Ends stand out', 0.3, 0, 1.5, 0.05),
    thick: size('Thickness', 0.25, 0.1, 0.8, 0.05),
    courses: count('Tile courses', 3, 0, 8),
    front: size('Taller front wall', 2.5, 0.5, 4),
    ends: pick('End walls', ['none', ...WALL_SKINS], 'wall'),
    edge: pick('Edge', ['roof', 'trim', 'wood', 'accent', 'metal'], 'trim'),
    ridge: pick('Ridge', ['none', 'roof', 'trim', 'metal', 'accent'], 'roof'),
  },
  build(o, m) {
    const under = ridgeLine(o.shape, o.w, o.rise, o.eave, o.front);
    const over = offset(under, -o.thick, false);
    const z = o.d / 2 + o.verge;
    const n = under.length - 1;
    m.part('roof', 'roof', (t) => {
      for (let i = 0; i < n; i++) {
        const [a, b, c, e] = [over[i]!, over[i + 1]!, under[i]!, under[i + 1]!];
        quad(t, [a[0], a[1], z], [a[0], a[1], -z], [b[0], b[1], -z], [b[0], b[1], z]);
        quad(t, [c[0], c[1], -z], [c[0], c[1], z], [e[0], e[1], z], [e[0], e[1], -z]);
      }
      const [a, c, b, e] = [over[0]!, under[0]!, over[n]!, under[n]!];
      quad(t, [c[0], c[1], z], [c[0], c[1], -z], [a[0], a[1], -z], [a[0], a[1], z]);
      quad(t, [e[0], e[1], -z], [e[0], e[1], z], [b[0], b[1], z], [b[0], b[1], -z]);
    });
    // The roof's own thickness at each end, in the colour of its edge.
    m.part(o.edge === 'roof' ? 'roof_edge' : 'barge_board', o.edge, (t) => {
      for (let i = 0; i < n; i++) {
        const [a, b, c, e] = [over[i]!, over[i + 1]!, under[i]!, under[i + 1]!];
        quad(t, [c[0], c[1], z], [a[0], a[1], z], [b[0], b[1], z], [e[0], e[1], z]);
        quad(t, [a[0], a[1], -z], [c[0], c[1], -z], [e[0], e[1], -z], [b[0], b[1], -z]);
      }
    });
    if (o.ends !== 'none')
      m.part('gable', o.ends, (t) => {
        const h = o.w / 2;
        const foot: P2[] = [
          [-h, 0],
          [h, 0],
        ];
        const tall = o.shape === 'long' ? Math.min(o.front, o.rise * 0.8) : 0;
        const face = tall ? [...foot, [h, tall] as P2, under[1]!] : [...foot, ...under.slice(1, -1)];
        for (const s of [-1, 1])
          cap(
            t,
            face.map(([x, y]) => [x, y, (s * o.d) / 2] as V3),
            [0, 0, s],
          );
        if (tall) quad(t, [h, 0, o.d / 2], [h, 0, -o.d / 2], [h, tall, -o.d / 2], [h, tall, o.d / 2]);
      });
    if (o.courses) {
      const long = over.slice(1).reduce((s, p, i) => s + hypot(p[0] - over[i]![0], p[1] - over[i]![1]), 0);
      for (let i = 0; i < n; i++) {
        const [a, b] = [over[i]!, over[i + 1]!];
        // From the eave up, on either side of the ridge.
        const up = a[1] <= b[1];
        const [lo, hi] = up ? [a, b] : [b, a];
        const l = hypot(b[0] - a[0], b[1] - a[1]);
        const k = Math.max(1, Math.round((o.courses * 2 * l) / long));
        const slope: Slope = up
          ? [
              [lo[0], lo[1], z],
              [lo[0], lo[1], -z],
              [hi[0], hi[1], -z],
              [hi[0], hi[1], z],
            ]
          : [
              [lo[0], lo[1], -z],
              [lo[0], lo[1], z],
              [hi[0], hi[1], z],
              [hi[0], hi[1], -z],
            ];
        const lift: V3 = [((b[1] - a[1]) / l) * LAP, ((a[0] - b[0]) / l) * LAP, 0];
        lapped(m, slope, k, { role: 'roof', lift, ends: true, cover: cover(slope, k) });
      }
    }
    if (o.ridge !== 'none' && o.shape !== 'arch') {
      const top = over.reduce((p, q) => (q[1] > p[1] ? q : p));
      const at = over.indexOf(top);
      const wing = 0.32;
      const down = (q: P2): P2 => {
        const l = hypot(q[0] - top[0], q[1] - top[1]);
        return [top[0] + ((q[0] - top[0]) * wing) / l, top[1] + ((q[1] - top[1]) * wing) / l + 0.06];
      };
      const line = [down(over[at - 1]!), [top[0], top[1] + 0.2] as P2, down(over[at + 1]!)];
      m.part('ridge', o.ridge, (t) => prismZ(t, line, -z - 0.12, z + 0.12));
    }
  },
  host(o) {
    // The walls, and the taller one a long roof is given.
    const t: Tris = [];
    const [h, d] = [(o.w as number) / 2, (o.d as number) / 2];
    box(t, -h, h, -9, 0, -d, d);
    return t;
  },
});

// ---------------------------------------------------------------- roofs that slope in all round

const HATS = ['hip', 'bell', 'cosy'] as const;

/**
 * A roof that slopes in from every side, its tiles parts of their own: straight, swept up like a bell, or
 * rounded and thick, like a tea cosy. `tips` turns its corners up.
 */
export const hatRoof = piece({
  id: 'hat_roof',
  name: 'Hat roof',
  shelf: 'roofs',
  sits: 'top',
  params: {
    style: pick('Style', HATS, 'hip'),
    w: size('Width of the walls', 5, 1, 16),
    d: size('Depth of the walls', 6, 1, 16),
    corner: pick('Corners', CORNERS, 'square'),
    which: pick('Which corners', WHICH, 'all'),
    r: size('Corner size', 1.25, 0.25, 4),
    rise: size('Rise', 2.25, 0.5, 6),
    eave: size('Eaves', 0.5, 0.05, 2, 0.05),
    thick: size('Thickness', 0.25, 0.1, 0.8, 0.05),
    courses: count('Tile courses', 3, 0, 8),
    tips: yes('Turned-up corners', false),
    skin: pick('Colour', ['roof', 'wood', 'metal', 'accent', 'awning'], 'roof'),
    edge: pick('Edge', ['roof', 'trim', 'wood', 'accent', 'metal'], 'roof'),
  },
  build(o, m) {
    const line = plan(outline(o));
    const inward = Math.min(o.w, o.d) / 2;
    const [rx, rz] = [Math.max(0, (o.w - o.d) / 2), Math.max(0, (o.d - o.w) / 2)];
    /** The walls' outline moved out over the eaves, or in and up toward the ridge. */
    const ring = (by: number, y: number): V3[] =>
      (by >= 0 ? offset(line, by) : line).map(([x, z]) => {
        const k = by >= 0 ? 0 : -by / inward;
        const to = [Math.min(rx, Math.max(-rx, x)), Math.min(rz, Math.max(-rz, z))] as const;
        return [x + (to[0] - x) * k, y, z + (to[1] - z) * k] as V3;
      });
    const e = o.eave;
    const up: P2[] =
      o.style === 'hip'
        ? [[-inward, o.rise]]
        : o.style === 'bell'
          ? [
              [-inward * 0.42, o.rise * 0.3],
              [-inward, o.rise],
            ]
          : [
              [-inward * 0.22, o.rise * 0.56],
              [-inward * 0.62, o.rise * 0.9],
              [-inward, o.rise],
            ];
    const rings = [ring(e, o.thick), ...up.map(([by, y]) => ring(by, y + o.thick))];
    m.part('roof', o.skin, (t) => {
      loft(t, [ring(0, 0), ring(e, 0)]);
      if (o.edge === o.skin) loft(t, [ring(e, 0), rings[0]!]);
      loft(t, rings);
    });
    if (o.edge !== o.skin) m.part('eave_board', o.edge, (t) => loft(t, [ring(e, 0), rings[0]!]));
    const n = line.length;
    if (o.courses) {
      const reach = rings.slice(1).map((r, i) => far(rings[i]![0]!, r[0]!));
      const long = reach.reduce((a, b) => a + b, 0);
      for (let j = 0; j + 1 < rings.length; j++) {
        const k = Math.max(1, Math.round((o.courses * reach[j]!) / long));
        const slopes = Array.from({ length: n }, (_, i): Slope => {
          const i2 = (i + 1) % n;
          return [rings[j]![i]!, rings[j]![i2]!, rings[j + 1]![i2]!, rings[j + 1]![i]!];
        });
        // Every side alike, so the courses meet along the hips.
        const c = Math.min(...slopes.map((s) => cover(s, k)));
        for (const s of slopes) lapped(m, s, k, { role: o.skin, lift: [0, LAP, 0], ends: false, cover: c });
      }
    }
    if (o.tips)
      m.part('roof_tip', o.edge === 'roof' ? o.skin : o.edge, (t) => {
        const [low, out] = [ring(e, 0), offset(line, e + 0.45)];
        const high = rings[0]!;
        for (let i = 0; i < n; i++) {
          const [q, r] = [low[(i + n - 1) % n]!, low[(i + 1) % n]!];
          const tip: V3 = [out[i]![0], o.thick + 0.5, out[i]![1]];
          const near = (p: V3, y: number): V3 => {
            const s = mix(low[i]!, p, Math.min(0.5, 0.7 / far(low[i]!, p)));
            return [s[0], y, s[2]];
          };
          // A little horn from the eave's edge, seen from both sides and from above.
          const [a, b] = [near(q, 0), near(r, 0)];
          const [c, d] = [near(q, high[i]![1]), near(r, high[i]![1])];
          tri(t, a, low[i]!, tip);
          tri(t, low[i]!, b, tip);
          tri(t, a, tip, c);
          tri(t, b, d, tip);
          tri(t, c, tip, high[i]!);
          tri(t, high[i]!, tip, d);
        }
      });
  },
  host(o) {
    const t: Tris = [];
    const line = plan(outline(o as never));
    loft(t, [line.map(([x, z]) => [x, -2, z] as V3), line.map(([x, z]) => [x, 0, z] as V3)]);
    cap(
      t,
      line.map(([x, z]) => [x, 0, z] as V3),
      [0, 1, 0],
    );
    return t;
  },
});

// ---------------------------------------------------------------- a boat for a roof

/** A boat turned over on top of the walls: its bow points at the road, its keel is the ridge. */
export const boatRoof = piece({
  id: 'boat_roof',
  name: 'Upturned boat',
  shelf: 'roofs',
  sits: 'top',
  params: {
    w: size('Width', 5.5, 3, 9),
    d: size('Length of the walls', 7, 3, 14),
    h: size('Height', 2.75, 1, 5),
    bow: size('Bow stands out', 1.75, 0.5, 4),
    stern: size('Stern stands out', 0.4, 0, 2, 0.05),
    side: pick('Sides', ['trim', 'roof', 'awning', 'sign', 'accent', 'wood'], 'trim'),
    rail: pick('Rail', ['trim', 'wood', 'accent', 'awning', 'sign'], 'wood'),
    keel: pick('Keel', ['trim', 'wood', 'accent', 'roof'], 'wood'),
  },
  build(o, m) {
    // Right side of the hull, from the rail over the bilge to the keel: shares of the width and height.
    const half: P2[] = [
      [1, 0],
      [0.93, 0.48],
      [0.55, 0.88],
      [0, 1],
    ];
    const shape: P2[] = [
      ...half,
      ...half
        .slice(0, -1)
        .reverse()
        .map(([x, y]) => [-x, y] as P2),
    ];
    const back = o.d / 2 + o.stern;
    const front = -o.d / 2 - o.bow;
    const rib = (z: number, wide: number, high: number): V3[] =>
      shape.map(([x, y]) => [(x * o.w * wide) / 2, y * o.h * high, z]);
    // The stem leans back as it climbs.
    const stem = shape.map(([, y]): V3 => [0, y * o.h * 0.94, front + y * y * o.bow * 0.8]);
    const ribs = [rib(back, 0.78, 0.94), rib(o.d * 0.12, 1, 1), rib(-o.d * 0.34, 0.86, 0.99), stem];
    // Two coats of paint, as a boat has: one for its bottom, uppermost here, and one for its sides.
    const coat = (t: Tris, sides: readonly number[]) => {
      for (let j = 0; j + 1 < ribs.length; j++)
        for (const i of sides) {
          const k = (i + 1) % shape.length;
          quad(t, ribs[j]![k]!, ribs[j]![i]!, ribs[j + 1]![i]!, ribs[j + 1]![k]!);
        }
    };
    const n = shape.length;
    m.part('roof', 'roof', (t) => {
      coat(t, [1, 2, 3, 4]);
      cap(t, ribs[0]!.slice(1, -1), [0, 0, 1]);
    });
    m.part('hull_side', o.side, (t) => {
      // Its underside too, from rail to rail.
      coat(t, [0, n - 2, n - 1]);
      cap(t, [ribs[0]![0]!, ribs[0]![1]!, ribs[0]![n - 2]!, ribs[0]![n - 1]!], [0, 0, 1]);
    });
    // The rail goes round from the stern to the bow and back, a part for each stretch.
    const all: Tris = [];
    const way = [
      ...ribs.slice(0, -1).map((r) => r[0]!),
      stem[0]!,
      ...ribs
        .slice(0, -1)
        .map((r) => r[n - 1]!)
        .reverse(),
    ];
    sweep(
      all,
      way.map(([x, , z]) => [x, z] as P2).reverse(),
      [
        [-0.05, 0],
        [0.14, 0],
        [0.14, 0.36],
        [-0.05, 0.42],
      ],
      { closed: false, ring: true },
    );
    // The sweep goes round once for each side of the rail, then closes its two ends.
    const runs = way.length - 1;
    for (let r = 0; r < runs; r++)
      m.part('boat_rail', o.rail, (t) => {
        for (let i = 0; i < all.length; i += 9) {
          const face = i / 9;
          const run = face < runs * 8 ? Math.floor(face / 2) % runs : face < runs * 8 + 2 ? 0 : runs - 1;
          if (run === r) for (let k = 0; k < 9; k++) t.push(all[i + k]!);
        }
      });
    m.part('keel', o.keel, (t) => {
      const [x, y] = [0.12, o.h];
      const line: P2[] = [
        [back - 0.1, y * 0.9],
        [back - 0.1, y * 0.94 + 0.34],
        [o.d * 0.12, y + 0.3],
        [-o.d * 0.34, y * 0.99 + 0.32],
        [front + o.bow * 0.62, y * 0.94 + 0.3],
        [front + o.bow * 0.85, y * 0.86],
      ];
      prismX(t, line, -x, x);
    });
  },
});

// ---------------------------------------------------------------- towers that lean in

/** A round tower that narrows as it climbs, plain or striped: a windmill, a lighthouse. */
export const taperTower = piece({
  id: 'taper_tower',
  name: 'Narrowing tower',
  shelf: 'walls',
  sits: 'ground',
  params: {
    r: size('Radius to its flats at the foot', 2.25, 1, 6),
    h: size('Height', 7, 1, 30),
    lean: size('Narrows, a metre up', 0.1, 0, 0.2, 0.05),
    sides: count('Sides', 8, 6, 12),
    stripes: count('Stripes', 1, 1, 9),
    skin: pick('Colour', ['wall', 'wall_alt', 'trim', 'accent', 'wood', 'metal'], 'wall'),
    second: pick('Stripes’ colour', ['trim', 'accent', 'awning', 'wall', 'wall_alt'], 'accent'),
  },
  build(o, m) {
    const at = (y: number) => Math.max(0.3, o.r - o.lean * y);
    for (let k = 0; k < o.stripes; k++) {
      const [y0, y1] = [(o.h * k) / o.stripes, (o.h * (k + 1)) / o.stripes];
      const skin = k % 2 ? o.second : o.skin;
      m.part(skin === 'wall_alt' ? 'wall_alt' : 'wall', skin, (t) =>
        lathe(
          t,
          k === o.stripes - 1
            ? [
                [at(y0), y0],
                [at(y1), y1],
                [0, y1],
              ]
            : [
                [at(y0), y0],
                [at(y1), y1],
              ],
          o.sides,
        ),
      );
    }
  },
});

/** A window on a wall that leans in: the lean is the tower's own. */
export const taperWindow = piece({
  id: 'taper_window',
  name: 'Window on a leaning wall',
  shelf: 'windows',
  sits: 'wall',
  params: {
    w: size('Width', 1, 0.5, 3),
    h: size('Height', 1.25, 0.5, 4),
    lean: size('Leans, a metre up', 0.1, 0, 0.2, 0.05),
    top: pick('Head', TOPS, 'square'),
    bars: pick('Bars', ['none', 'cross', 'middle'], 'none'),
    sill: yes('Sill', false),
  },
  build(o, m) {
    // Made upright on its own, then leant: each point goes in as far as the wall does at its height.
    const flat = new Maker(m.levels);
    windowInto(flat, { ...o, frame: 'splayed', shutters: false });
    m.in('window', () => {
      for (const p of flat.parts) {
        const leant = () =>
          m.part(p.name, p.role, (t) => {
            for (let i = 0; i < p.tris.length; i += 3)
              t.push(p.tris[i]!, p.tris[i + 1]!, p.tris[i + 2]! + p.tris[i + 1]! * o.lean);
          });
        // (What stands in for it from afar leans too.)
        if (p.on !== undefined) m.only(p.on, leant, true);
        else if (p.sure) m.stay(leant);
        else leant();
      }
    });
  },
  host(o) {
    const t: Tris = [];
    const k = o.lean as number;
    prismX(
      t,
      [
        [-9 * k, -9],
        [9 * k, 9],
        [9, 9],
        [9, -9],
      ],
      -20,
      20,
    );
    return t;
  },
});

/** The sails on their shaft, going round; `behind`: the shaft closed at the back, where it goes into no wall. */
function turning(
  o: { r: number; wide: number; n: number; turn: number; pole: Role; cloth: Role },
  m: Maker,
  behind = false,
): void {
  /** A flat box along sail `k`: from `a` to `b` out, `x0` to `x1` across, between two depths. */
  const slab = (t: Tris, k: number, [a, b]: P2, [x0, x1]: P2, [z0, z1]: P2, thin: boolean) => {
    const [c, s] = cosSin(((k + o.turn) * 4) / o.n);
    const at = (u: number, v: number, z: number): V3 => [u * c - v * s, u * s + v * c, z];
    const ring = (z: number): V3[] => [at(a, x0, z), at(b, x0, z), at(b, x1, z), at(a, x1, z)];
    const [f, g] = [ring(z0), ring(z1)];
    quad(t, f[3]!, f[2]!, f[1]!, f[0]!);
    quad(t, g[0]!, g[1]!, g[2]!, g[3]!);
    if (thin) return;
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      quad(t, f[i]!, f[j]!, g[j]!, g[i]!);
    }
  };
  // They go round with the wind: on a mill's cap pole first and cloth behind, against the clock for whoever stands in
  // front. (On a wall by themselves the other way, as they always did: players have built with them.)
  m.turn({ at: [0, 0, 0], axis: [0, 0, 1], by: 'wind', rate: turnsFor(o.r, 2.5) * (behind ? -1 : 1) }, () => {
    // All the cloth in one part: together it is large enough to stay on the skyline.
    m.part('sail_cloth', o.cloth, (t) => {
      for (let k = 0; k < o.n; k++)
        slab(t, k, [o.r * 0.24, o.r * 0.97], [0.08, o.wide], [-0.62, -0.54], true);
    });
    const bars = Math.max(2, Math.round(o.r / 1.25));
    for (let k = 0; k < o.n; k++) {
      m.part('sail_pole', o.pole, (t) => slab(t, k, [0.1, o.r], [-0.13, 0.13], [-0.7, -0.5], false));
      m.part('sail_bar', o.pole, (t) => {
        for (let i = 0; i <= bars; i++) {
          const u = o.r * (0.27 + (0.67 * i) / bars);
          slab(t, k, [u - 0.07, u + 0.07], [0.05, o.wide], [-0.66, -0.5], true);
        }
      });
    }
    m.part('sail_hub', o.pole, (t) => {
      const ring = (r: number, z: number) => ngon(6, r).map(([x, y]) => [x, y, z] as V3);
      loft(t, [ring(0.36, 0), ring(0.36, -0.78), [[0, 0, -1.02]]]);
      if (behind) cap(t, ring(0.36, 0), [0, 0, 1]);
    });
  });
}

/** Four sails on a boss, at rest: poles with cloth down one side of each, barred. */
export const sails = piece({
  id: 'sails',
  name: 'Windmill sails',
  shelf: 'rooftop',
  sits: 'wall',
  params: {
    r: size('Length', 3.75, 1.5, 8),
    wide: size('Width', 1, 0.5, 2),
    n: count('Sails', 4, 3, 6),
    turn: size('Turned', 0.5, 0, 1),
    pole: pick('Poles', ['wood', 'trim', 'metal'], 'wood'),
    cloth: pick('Cloth', ['trim', 'awning', 'sign', 'wall_alt'], 'trim'),
  },
  build: (o, m) => turning(o, m),
  host() {
    const t: Tris = [];
    box(t, -20, 20, -20, 20, 0, 2);
    return t;
  },
});

/** A mill's cap, that comes round on its tower to look into the wind: a tiled hood, the sails before it, a tail behind. */
export const millCap = piece({
  id: 'mill_cap',
  name: 'Mill cap with sails',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    r: size('Radius to its flats', 2, 1, 6),
    h: size('Height', 2.25, 1, 5),
    sails: size('Length of the sails', 4.25, 1.5, 8),
    wide: size('Width of the sails', 1.25, 0.5, 2),
    n: count('Sails', 4, 3, 6),
    skin: pick('Hood', ['roof', 'wood', 'accent', 'awning', 'metal'], 'roof'),
    pole: pick('Poles', ['wood', 'trim', 'metal'], 'wood'),
    cloth: pick('Cloth', ['trim', 'awning', 'sign', 'wall_alt'], 'trim'),
    tail: pick('Tail', ['sign', 'awning', 'accent', 'trim', 'door', 'wood'], 'awning'),
  },
  build(o, m) {
    const { r, h } = o;
    m.turn({ at: [0, 0, 0], axis: [0, 1, 0], by: 'vane', rate: 0, rest: Math.PI / 2 }, () => {
      // Round where it sits, and drawn in to a ridge that runs with the wind.
      const ring = (x: number, z: number, y: number): V3[] => ngon(8, r).map(([a, b]) => [a * x, y, b * z]);
      const rings = [ring(1, 1, 0), ring(0.98, 1, h * 0.22), ring(0.7, 0.86, h * 0.72), ring(0.12, 0.6, h)];
      m.part('roof', o.skin, (t) => {
        cap(t, rings[0]!, [0, -1, 0]);
        loft(t, rings);
        cap(t, rings[3]!, [0, 1, 0]);
      });
      m.at({ at: [0, h * 0.38, -r * 0.9] }, () =>
        turning({ r: o.sails, wide: o.wide, n: o.n, turn: 0.5, pole: o.pole, cloth: o.cloth }, m, true),
      );
      m.part('mill_tail', o.pole, (t) =>
        box(t, -0.09, 0.09, h * 0.42, h * 0.42 + 0.18, r * 0.8, r * 1.5, ['z-']),
      );
      m.part('mill_tail', o.tail, (t) =>
        prismX(
          t,
          [
            [r * 1.4, h * 0.3],
            [r * 1.4, h * 0.6],
            [r * 1.4 + 1.25, h * 0.95],
            [r * 1.4 + 1.25, h * 0.05],
          ],
          -0.07,
          0.07,
        ),
      );
    });
  },
});

/** A lighthouse's lamp room: a gallery, glass all round that glows at night, and a hat. */
export const lantern = piece({
  id: 'lantern',
  name: 'Lamp room',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    r: size('Radius', 1, 0.5, 4),
    h: size('Height of the glass', 1.5, 0.5, 4),
    out: size('Gallery', 0.5, 0.25, 1.5),
    rise: size('Hat', 1.25, 0.5, 4),
    sides: count('Sides', 8, 6, 12),
    skin: pick('Gallery colour', ['trim', 'accent', 'metal', 'wood'], 'trim'),
    hat: pick('Hat colour', ['roof', 'accent', 'metal', 'awning', 'sign'], 'accent'),
  },
  build(o, m) {
    const g = 0.4;
    m.part('gallery', o.skin, (t) =>
      lathe(
        t,
        [
          [o.r, 0],
          [o.r + o.out, 0.15],
          [o.r + o.out, g + 0.3],
          [o.r + o.out - 0.15, g + 0.3],
          [o.r - 0.05, g],
        ],
        o.sides,
      ),
    );
    m.part('lamp_glass', 'glass', (t) =>
      lathe(
        t,
        [
          [o.r - 0.05, g],
          [o.r - 0.05, g + o.h],
        ],
        o.sides,
      ),
    );
    m.part('lamp_hat', o.hat, (t) =>
      lathe(
        t,
        [
          [o.r - 0.05, g + o.h],
          [o.r + 0.3, g + o.h],
          [o.r + 0.3, g + o.h + 0.2],
          [o.r * 0.55, g + o.h + o.rise * 0.62],
          [0, g + o.h + o.rise],
        ],
        o.sides,
      ),
    );
  },
  host(o) {
    const t: Tris = [];
    const r = o.r as number;
    lathe(
      t,
      [
        [0, -2],
        [r, -2],
        [r, 0],
        [0, 0],
      ],
      o.sides as number,
    );
    return t;
  },
});

/** A castle's teeth: a parapet on a ledge, with gaps between its blocks. */
export const battlements = piece({
  id: 'battlements',
  name: 'Battlements',
  shelf: 'roofs',
  sits: 'top',
  params: {
    w: size('Width of the walls', 4, 1, 16),
    d: size('Depth of the walls', 4, 1, 16),
    round: count('Sides, if a round tower', 0, 0, 12),
    h: size('Wall', 0.5, 0.25, 1.5),
    tooth: size('Teeth', 0.6, 0.25, 1.5, 0.05),
    out: size('Ledge', 0.25, 0.1, 0.75, 0.05),
    apart: size('Teeth apart', 1.5, 0.75, 4),
    skin: pick('Colour', ['wall', 'wall_alt', 'trim', 'accent'], 'wall'),
    floor: pick('Floor', ['paving', 'metal', 'wood', 'grass'], 'paving'),
  },
  build(o, m) {
    const line = o.round > 2 ? ngon(Math.max(5, o.round), o.w / 2) : plan(rect(o.w, o.d));
    const thick = Math.min(0.35, o.w * 0.2, o.d * 0.2);
    const top = o.out + o.h;
    m.part('parapet', o.skin, (t) =>
      sweep(t, line, [
        [0, 0],
        [o.out, o.out],
        [o.out, top],
        [o.out - thick, top],
        [o.out - thick, 0.1],
      ]),
    );
    m.part('roof_deck', o.floor, (t) =>
      cap(
        t,
        offset(line, o.out - thick).map(([x, z]) => [x, 0.1, z] as V3),
        [0, 1, 0],
      ),
    );
    const [outer, inner] = [offset(line, o.out), offset(line, o.out - thick)];
    const n = line.length;
    const at = (u: P2, v: P2, k: number): P2 => [u[0] + (v[0] - u[0]) * k, u[1] + (v[1] - u[1]) * k];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const l = hypot(outer[j]![0] - outer[i]![0], outer[j]![1] - outer[i]![1]);
      // One tooth in the middle of each stretch, so none has to turn a corner.
      const k = Math.max(1, Math.round(l / o.apart));
      const half = 0.27 / k;
      for (let c = 0.5 / k; c < 1; c += 1 / k) {
        const foot = plan([
          at(outer[i]!, outer[j]!, c - half),
          at(outer[i]!, outer[j]!, c + half),
          at(inner[i]!, inner[j]!, c + half),
          at(inner[i]!, inner[j]!, c - half),
        ]);
        m.part('battlement', o.skin, (t) => prismY(t, foot, top, top + o.tooth, { open: 'start' }));
      }
    }
  },
  host(o) {
    const t: Tris = [];
    const [w, d] = [(o.w as number) / 2, (o.d as number) / 2];
    if ((o.round as number) > 2)
      lathe(
        t,
        [
          [0, -2],
          [w, -2],
          [w, 0],
          [0, 0],
        ],
        Math.max(5, o.round as number),
      );
    else box(t, -w, w, -2, 0, -d, d);
    return t;
  },
});

// ---------------------------------------------------------------- fronts

/** A row of arches standing in front of a wall, with a terrace on top. */
export const arcade = piece({
  id: 'arcade',
  name: 'Arches',
  shelf: 'doors',
  sits: 'wall',
  params: {
    w: size('Width', 6, 2, 16),
    h: size('Height', 3, 2.25, 6),
    out: size('Stands out', 1.5, 0.75, 4),
    n: count('Arches', 3, 1, 8),
    pier: size('Piers', 0.5, 0.25, 1.5),
    skin: pick('Colour', ['wall', 'wall_alt', 'trim', 'accent'], 'wall'),
    top: pick('On top', ['paving', 'roof', 'grass', 'wood', 'trim'], 'paving'),
  },
  build(o, m) {
    const x = o.w / 2;
    const z = -o.out;
    const thick = Math.min(0.4, o.out * 0.4);
    const pier = Math.min(o.pier, (o.w / (o.n + 1)) * 0.6);
    const open = (o.w - pier * (o.n + 1)) / o.n;
    const rise = Math.min(open / 2, o.h * 0.45);
    const spring = o.h - rise - 0.35;
    const curve: P2[] = Array.from({ length: 5 }, (_, i) => {
      const [c, s] = cosSin(i / 2);
      return [(-c * open) / 2, spring + s * rise];
    });
    m.part('arcade', o.skin, (t) => {
      /** A piece of the front, from x `a` to `b`, its foot sloping from `y0` to `y1`. */
      const front = (a: number, b: number, y0: number, y1: number) =>
        quad(t, [b, y1, z], [a, y0, z], [a, o.h, z], [b, o.h, z]);
      for (let k = 0; k <= o.n; k++) {
        const a = -x + k * (pier + open);
        front(a, a + pier, 0, 0);
        if (k === o.n) break;
        const mid = a + pier + open / 2;
        for (let i = 0; i < 4; i++) {
          const [p, q] = [curve[i]!, curve[i + 1]!];
          front(mid + p[0], mid + q[0], p[1], q[1]);
          // The underside of the arch.
          const [l, r] = [mid + p[0], mid + q[0]];
          quad(t, [l, p[1], z], [r, q[1], z], [r, q[1], z + thick], [l, p[1], z + thick]);
        }
        const [l, r] = [mid - open / 2, mid + open / 2];
        quad(t, [l, 0, z + thick], [l, 0, z], [l, spring, z], [l, spring, z + thick]);
        quad(t, [r, 0, z], [r, 0, z + thick], [r, spring, z + thick], [r, spring, z]);
      }
      // The ends, walled outside and in, and the ceiling.
      for (const s of [-1, 1]) {
        const end = (by: number, from: number, n: number) =>
          cap(
            t,
            [
              [by, 0, from],
              [by, 0, 0],
              [by, o.h, 0],
              [by, o.h, from],
            ],
            [n, 0, 0],
          );
        end(s * x, z, s);
        end(s * (x - Math.min(0.15, pier)), z + 0.02, -s);
      }
    });
    // The terrace, and the ceiling under it.
    m.part(o.top === 'grass' ? 'roof_garden' : 'terrace', o.top, (t) =>
      box(t, -x, x, o.h - 0.1, o.h, z, 0, ['x-', 'x+', 'z-', 'z+']),
    );
  },
  host(o) {
    // The covered way behind the arches is walled in all round: nobody can see the front's back.
    const t = wallAndGround();
    const [x, z] = [(o.w as number) / 2, o.out as number];
    box(t, -x, x, 0, o.h as number, -z + Math.min(0.4, z * 0.4), 0);
    return t;
  },
});

/** A gable whose sides curl up to a rounded top, edged in stone: a canal house's. */
export const curlyGable = piece({
  id: 'curly_gable',
  name: 'Curly gable',
  shelf: 'walls',
  sits: 'top',
  params: {
    w: size('Width', 5.5, 2, 14),
    h: size('Height', 3.25, 1, 8),
    d: size('Thickness', 0.5, 0.25, 1),
    skin: pick('Colour', WALL_SKINS, 'wall'),
    coping: pick('Edge', WALL_SKINS, 'trim'),
  },
  build(o, m) {
    const half: P2[] = [
      [0.5, 0],
      [0.5, 0.12],
      [0.41, 0.2],
      [0.33, 0.38],
      [0.29, 0.64],
      [0.18, 0.88],
      [0, 0.97],
    ];
    const line = [
      ...half,
      ...half
        .slice(0, -1)
        .reverse()
        .map(([x, y]) => [-x, y] as P2),
    ].map(([x, y]) => [x * o.w, y * o.h] as P2);
    const z = o.d / 2;
    m.part('gable', o.skin, (t) =>
      cap(
        t,
        line.map(([x, y]) => [x, y, -z - 0.05] as V3),
        [0, 0, -1],
      ),
    );
    // The same shape a hand larger, standing behind: its rim shows all round. The rim is two parts of its
    // own, left and right, which the skyline does without.
    const big = offset(line, -0.2, false).map(([x, y]) => [x, Math.max(0, y)] as P2);
    m.part('coping', o.coping, (t) => prismZ(t, big, -z, z, { skip: () => true }));
    for (const e of [-1, 1])
      m.part('coping_edge', o.coping, (t) => {
        for (let i = 0; i + 1 < big.length; i++) {
          const [a, b] = [big[i]!, big[i + 1]!];
          if (Math.sign(a[0] + b[0]) === e)
            quad(t, [a[0], a[1], z], [a[0], a[1], -z], [b[0], b[1], -z], [b[0], b[1], z]);
        }
      });
  },
});

/** Dark beams on a pale wall: posts, rails and braces, as thin as paint. */
export const timbers = piece({
  id: 'timbers',
  name: 'Timber beams',
  shelf: 'walls',
  sits: 'wall',
  params: {
    w: size('Width', 5, 1, 16),
    h: size('Height', 2.75, 1, 8),
    bays: count('Bays', 4, 1, 12),
    braces: pick('Braces', ['none', 'ends', 'all', 'cross'], 'ends'),
    beam: size('Beams', 0.25, 0.1, 0.6, 0.05),
    peak: size('Climbs into a gable', 0, 0, 8),
    skin: pick('Colour', ['wood', 'accent', 'trim', 'metal'], 'wood'),
  },
  build(o, m) {
    const z = -0.05;
    const x = o.w / 2;
    const step = o.w / (o.bays + 0.0001);
    const b = Math.min(o.beam, step * 0.4, o.h * 0.25);
    const bay = (o.w - b) / o.bays;
    m.part('timber', o.skin, (t) => {
      const strip = (x0: number, x1: number, y0: number, y1: number) =>
        quad(t, [x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z]);
      strip(-x, x, 0, b);
      strip(-x, x, o.h - b, o.h);
      for (let k = 0; k <= o.bays; k++) strip(-x + k * bay, -x + k * bay + b, b, o.h - b);
      const brace = (k: number, up: boolean) => {
        const [a, c] = [-x + k * bay + b, -x + (k + 1) * bay];
        const [y0, y1] = [b, o.h - b];
        const s = Math.min(b * 1.3, (c - a) * 0.45);
        if (up) quad(t, [a + s, y0, z], [a, y0, z], [c - s, y1, z], [c, y1, z]);
        else quad(t, [c, y0, z], [c - s, y0, z], [a, y1, z], [a + s, y1, z]);
      };
      for (let k = 0; k < o.bays; k++) {
        const end = k === 0 || k === o.bays - 1;
        if (o.braces === 'none' || (o.braces === 'ends' && !end)) continue;
        const left = k < o.bays / 2;
        brace(k, left);
        if (o.braces === 'cross') brace(k, !left);
      }
      if (!o.peak) return;
      // Above, under the slopes: a collar beam and a strut leaning in on either side of it.
      const [y, r] = [o.h, o.peak];
      const half = (u: number) => x * (1 - u / r) - 0.02;
      const [c0, c1] = [r * 0.5, Math.min(r * 0.5 + b, r * 0.7)];
      quad(t, [half(c0), y + c0, z], [-half(c0), y + c0, z], [-half(c1), y + c1, z], [half(c1), y + c1, z]);
      for (const s of [-1, 1]) {
        const [a, c] = [s * x * 0.62, s * x * 0.16];
        const w = Math.min(b * 0.62, x * 0.12);
        const foot: V3[] = [
          [a - w, y, z],
          [a + w, y, z],
          [c + w, y + c0, z],
          [c - w, y + c0, z],
        ];
        cap(t, foot, [0, 0, -1]);
      }
    });
  },
});

/** A deck along a wall under a roof on posts, railed, in as many storeys as asked, its posts running the whole height. */
export const veranda = piece({
  id: 'veranda',
  name: 'Veranda',
  shelf: 'doors',
  sits: 'wall',
  params: {
    w: size('Width', 6, 1.5, 16),
    out: size('Stands out', 1.75, 0.75, 4),
    h: size('Height', 2.75, 2, 5),
    storeys: count('Storeys', 1, 1, 4),
    floor: size('Floor', 0.25, 0.1, 1, 0.05),
    posts: count('Posts', 4, 2, 9),
    rail: pick('Rail', ['none', 'open', 'solid'], 'open'),
    gap: pick('Way in', ['none', 'left', 'middle', 'right'], 'middle'),
    roof: pick('Roof', ['none', 'lean', 'flat'], 'lean'),
    rise: size('Roof climbs', 0.75, 0.25, 2),
    deck: pick('Floor colour', ['wood', 'paving', 'trim', 'accent'], 'wood'),
    skin: pick('Posts and rail', ['trim', 'wood', 'accent', 'metal'], 'trim'),
  },
  build(o, m) {
    const x = o.w / 2;
    const p = 0.13;
    const z = -o.out + 0.2;
    const step = o.h + 0.25;
    const top = step * o.storeys;
    const bay = (o.w - 0.5) / (o.posts - 1);
    const at = (k: number) => -x + 0.25 + k * bay;
    m.stay(() => {
      for (let k = 0; k < o.posts; k++)
        m.part('veranda_post', o.skin, (t) =>
          box(t, at(k) - p, at(k) + p, o.floor, top - 0.25, z - p, z + p, ['y+', 'y-']),
        );
    });
    const bays = o.posts - 1;
    for (let s = 0; s < o.storeys; s++) {
      const y = s * step;
      m.part('deck_floor', o.deck, (t) => box(t, -x, x, y, y + o.floor, -o.out, 0, ['z+']));
      m.part('veranda_beam', o.skin, (t) => box(t, -x, x, y + o.h, y + step, -o.out, 0, ['z+']));
      if (o.rail === 'none') continue;
      // The way in is on the ground floor only.
      const open = s ? -1 : { none: -1, right: 0, left: bays - 1, middle: Math.floor(bays / 2) }[o.gap];
      const low = y + o.floor + (o.rail === 'solid' ? 0.12 : 0.6);
      const high = y + o.floor + 0.9;
      m.stay(() => {
        for (let k = 0; k < bays; k++)
          if (k !== open)
            m.part('veranda_rail', o.skin, (t) =>
              box(t, at(k) + p, at(k + 1) - p, low, high, z - 0.07, z + 0.07, ['x-', 'x+']),
            );
        // Back to the wall at either end.
        for (const e of [-1, 1])
          m.part('veranda_rail', o.skin, (t) => {
            const c = e * (x - 0.25);
            box(t, c - 0.07, c + 0.07, low, high, z + p, 0, ['z-', 'z+']);
          });
      });
    }
    if (o.roof === 'none') return;
    const y = top;
    const up = o.roof === 'flat' ? 0.12 : o.rise;
    m.part('veranda_roof', 'roof', (t) =>
      prismX(
        t,
        [
          [0, y],
          [-o.out - 0.25, y],
          [-o.out - 0.25, y + 0.2],
          [0, y + 0.2 + up],
        ],
        -x - 0.15,
        x + 0.15,
        { skip: ([a], [b]) => a === 0 && b === 0 },
      ),
    );
  },
  host: wallAndGround,
});

/** A house of glass on a low wall, ribbed in white; it glows at night. Its door is at the front. */
export const glasshouse = piece({
  id: 'glasshouse',
  name: 'Glasshouse',
  shelf: 'garden',
  sits: 'ground',
  params: {
    w: size('Width', 3, 1.5, 12),
    d: size('Length', 4, 1.5, 16),
    base: size('Low wall', 0.5, 0.25, 1.5),
    h: size('Glass walls', 1.75, 0.75, 4),
    rise: size('Rise', 1.25, 0.5, 4),
    panes: count('Panes along', 3, 1, 10),
    door: yes('Door', true),
    skin: pick('Low wall’s colour', ['accent', 'wall', 'wall_alt', 'trim', 'wood'], 'accent'),
    ribs: pick('Ribs', ['trim', 'metal', 'wood'], 'trim'),
  },
  build(o, m) {
    const [x, z] = [o.w / 2, o.d / 2];
    const [y0, y1, y2] = [o.base, o.base + o.h, o.base + o.h + o.rise];
    m.part('glasshouse_base', o.skin, (t) => box(t, -x, x, 0, y0, -z, z, ['y-']));
    const g = 0.1;
    const [a, b] = [x - g, z - g];
    m.part('conservatory', 'glass', (t) => {
      quad(t, [a, y0, b], [a, y0, -b], [a, y1, -b], [a, y1, b]);
      quad(t, [-a, y0, -b], [-a, y0, b], [-a, y1, b], [-a, y1, -b]);
      quad(t, [a, y1, b], [a, y1, -b], [0, y2, -b], [0, y2, b]);
      quad(t, [-a, y1, -b], [-a, y1, b], [0, y2, b], [0, y2, -b]);
      for (const s of [-1, 1])
        cap(
          t,
          [
            [-a, y0, s * b],
            [a, y0, s * b],
            [a, y1, s * b],
            [0, y2, s * b],
            [-a, y1, s * b],
          ],
          [0, 0, s],
        );
    });
    const r = 0.08;
    const f = 0.05;
    m.part('glasshouse_rib', o.ribs, (t) => {
      const l = hypot(a, o.rise);
      const n: P2 = [o.rise / l, a / l];
      const face = (ring: V3[], to: V3) => cap(t, ring, to);
      for (let k = 0; k <= o.panes; k++) {
        const c = -b + (2 * b * k) / o.panes;
        const [z0, z1] = [Math.max(-b, c - r), Math.min(b, c + r)];
        for (const s of [-1, 1]) {
          const u = s * (a + f);
          face(
            [
              [u, y0, z0],
              [u, y0, z1],
              [u, y1, z1],
              [u, y1, z0],
            ],
            [s, 0, 0],
          );
          const [dx, dy] = [s * n[0] * f, n[1] * f];
          face(
            [
              [s * a + dx, y1 + dy, z0],
              [s * a + dx, y1 + dy, z1],
              [dx, y2 + dy, z1],
              [dx, y2 + dy, z0],
            ],
            [s * n[0], n[1], 0],
          );
        }
      }
      // Front and back: corner posts, the line under the gable and one upright.
      for (const s of [-1, 1]) {
        const w = s * (b + f);
        const flat = (x0: number, x1: number, h0: number, h1: number) =>
          face(
            [
              [x0, h0, w],
              [x1, h0, w],
              [x1, h1, w],
              [x0, h1, w],
            ],
            [0, 0, s],
          );
        flat(-a, -a + 2 * r, y0, y1);
        flat(a - 2 * r, a, y0, y1);
        flat(-a, a, y1 - r, y1 + r);
        if (!(o.door && s < 0)) flat(-r, r, y0, y1 - r);
      }
    });
    // A gutter each side and the ridge: what its outline is drawn with.
    m.part('glasshouse_edge', o.ribs, (t) => {
      for (const s of [-1, 1]) box(t, s * a - 0.12, s * a + 0.12, y1 - 0.1, y1 + 0.12, -z, z);
      prismZ(
        t,
        [
          [0.16, y2 - 0.14],
          [0, y2 + 0.16],
          [-0.16, y2 - 0.14],
        ],
        -z,
        z,
      );
    });
    if (!o.door) return;
    const [w, h] = [Math.min(0.55, x * 0.45), Math.min(2.1, y1 - 0.15)];
    m.part('door', 'door', (t) => box(t, -w, w, 0, h, -z - 0.06, -z + g + 0.02, ['z+', 'y-']));
    m.part('door_light', 'shop_glass', (t) =>
      quad(
        t,
        [w - 0.16, h * 0.35, -z - 0.1],
        [-w + 0.16, h * 0.35, -z - 0.1],
        [-w + 0.16, h - 0.16, -z - 0.1],
        [w - 0.16, h - 0.16, -z - 0.1],
      ),
    );
  },
});

/** An observatory's dome: a drum, half a ball, and a slit with the telescope looking out of it. */
export const stargazer = piece({
  id: 'stargazer',
  name: 'Observatory dome',
  shelf: 'roofs',
  sits: 'top',
  params: {
    r: size('Radius', 2.25, 1, 4),
    drum: size('Drum', 0.75, 0.25, 4),
    sides: count('Sides', 10, 8, 16),
    skin: pick('Dome', ['metal', 'trim', 'roof', 'accent', 'awning'], 'metal'),
    edge: pick('Rim', ['trim', 'metal', 'accent', 'wood'], 'trim'),
    tube: pick('Telescope', ['accent', 'metal', 'sign', 'trim', 'wood'], 'accent'),
  },
  build(o, m) {
    const R = o.r;
    const K = 3;
    m.part('dome_drum', o.edge, (t) =>
      lathe(
        t,
        [
          [R, 0],
          [R + 0.15, 0.1],
          [R + 0.15, o.drum],
          [R * 0.96, o.drum],
        ],
        o.sides,
      ),
    );
    m.part('dome', o.skin, (t) =>
      lathe(
        t,
        Array.from({ length: K + 1 }, (_, i): P2 => {
          const [c, s] = cosSin(i / K);
          return [i === K ? 0 : c * R, o.drum + s * R];
        }),
        o.sides,
      ),
    );
    // The slit runs up the front and a little over the top, on a raised arch: from the side, an arc.
    const arc = (by: number, from = 0.1, to = 1.2): P2[] =>
      Array.from({ length: 5 }, (_, i) => {
        const [c, s] = cosSin(from + (i * (to - from)) / 4);
        return [-c * (R + by), o.drum + s * (R + by)];
      });
    const half = Math.min(0.62, R * 0.3);
    const [low, high] = [arc(-0.4), arc(0.2)];
    m.part('dome_arch', o.edge, (t) =>
      prismX(t, [...high, ...[...low].reverse()], -half, half, {
        skip: (a, b) => low.includes(a) && low.includes(b),
      }),
    );
    m.part('dome_slit', 'glass', (t) => {
      const top = arc(0.27, 0.13, 1.17);
      const w = half - 0.18;
      for (let i = 0; i < 4; i++) {
        const [a, b] = [top[i]!, top[i + 1]!];
        quad(t, [w, a[1], a[0]], [-w, a[1], a[0]], [-w, b[1], b[0]], [w, b[1], b[0]]);
      }
    });
    m.part('telescope', o.tube, (t) => {
      // A tube leaning out at half a right angle, from inside the dome to beyond it.
      const [c, s] = cosSin(0.5);
      const rad = Math.min(0.32, half * 0.55);
      /** `u` along the tube, `b` square to it in the upright plane. */
      const ring = (u: number, k: number): V3[] =>
        ngon(6, rad * k).map(([a, b]) => [a, o.drum + s * u + c * b, -c * u + s * b] as V3);
      const rings = [ring(R * 0.7, 0.8), ring(R + 0.75, 0.8), ring(R + 0.75, 1.15), ring(R + 1.15, 1.15)];
      loft(t, rings);
      cap(t, rings[3]!, [0, s, -c]);
    });
  },
  host(o) {
    // The tower beneath; the arch and the telescope come out of the dome itself.
    const t: Tris = [];
    const [r, y] = [o.r as number, o.drum as number];
    lathe(
      t,
      [
        [0, -2],
        [r, -2],
        [r, y],
        [r * 0.866, y + r * 0.5],
        [r * 0.5, y + r * 0.866],
        [0, y + r],
      ],
      o.sides as number,
    );
    return t;
  },
});

/** One great window in a deep box of a frame, like a picture on a wall. */
export const pictureFrame = piece({
  id: 'picture_frame',
  name: 'Picture window',
  shelf: 'windows',
  sits: 'wall',
  params: {
    w: size('Width', 5, 2, 12),
    h: size('Height', 3, 1.5, 10),
    out: size('Stands out', 1, 0.25, 3),
    wide: size('Frame', 0.4, 0.2, 0.6, 0.05),
    runs: count('Panes', 2, 1, 6),
    skin: pick('Colour', ['trim', 'wall', 'wall_alt', 'accent', 'wood', 'metal', 'awning'], 'trim'),
  },
  build(o, m) {
    const line = plan(opening(o.w, o.h, 'square'));
    const ring = (by: number, z: number) => offset(line, by).map(([x, y]) => [x, y, z] as V3);
    m.part('picture_frame', o.skin, (t) =>
      loft(t, [ring(0, 0), ring(0, -o.out), ring(-o.wide, -o.out), ring(-o.wide, -0.06)]),
    );
    const [x0, x1] = [-o.w / 2 + o.wide, o.w / 2 - o.wide];
    const [y0, y1] = [o.wide, o.h - o.wide];
    const bar = 0.16;
    const run = (x1 - x0 - bar * (o.runs - 1)) / o.runs;
    for (let k = 0; k < o.runs; k++) {
      const a = x0 + k * (run + bar);
      const corners: P2[] = [
        [a, y0],
        [a + run, y0],
        [a + run, y1],
        [a, y1],
      ];
      m.in('window', () => pane(m, corners, 'window_glass', 'glass'));
      if (k)
        m.part('picture_bar', 'frame', (t) => box(t, a - bar, a, y0, y1, -0.2, -0.06, ['z+', 'y+', 'y-']));
    }
  },
});

/** A three-cornered window for the top of a gable: a whole wall of light under a steep roof. */
export const gableWindow = piece({
  id: 'gable_window',
  name: 'Gable window',
  shelf: 'windows',
  sits: 'wall',
  params: {
    w: size('Width', 2.5, 1, 8),
    h: size('Height', 2.25, 1, 8),
    foot: size('Straight sides', 0, 0, 4),
    bars: count('Bars', 1, 0, 3),
  },
  build(o, m) {
    const x = o.w / 2;
    const line: P2[] = [
      [-x, 0],
      [x, 0],
      ...(o.foot ? [[x, o.foot] as P2] : []),
      [0, o.foot + o.h],
      ...(o.foot ? [[-x, o.foot] as P2] : []),
    ];
    m.in('window', () => {
      const wide = Math.min(0.16, o.w * 0.07);
      const glass = frame(m, line, {
        style: 'splayed',
        wide,
        out: 0.22,
        name: 'window_frame',
        role: 'frame',
      });
      pane(m, glass, 'window_glass', 'glass');
      if (!o.bars) return;
      const w = x - 0.2;
      /** How high the glass is, `u` across. */
      const top = (u: number) => o.foot + o.h * (1 - Math.abs(u) / x) - 0.3;
      m.part('window_frame', 'frame', (t) => {
        for (let k = 0; k < o.bars; k++) {
          const u = w * (((k + 1) * 2) / (o.bars + 1) - 1);
          if (top(Math.abs(u) + 0.07) > 0.4) strip(t, u - 0.06, u + 0.06, 0.14, top(Math.abs(u) + 0.07));
        }
      });
    });
  },
});

/** A pair of barn doors, braced corner to corner. */
export const barnDoor = piece({
  id: 'barn_door',
  name: 'Barn door',
  shelf: 'doors',
  sits: 'wall',
  params: {
    w: size('Width', 2.5, 1, 6),
    h: size('Height', 2.75, 1, 6),
    leaves: count('Leaves', 2, 1, 3),
    brace: pick('Braces', ['cross', 'slant', 'none'], 'cross'),
    skin: pick('Colour', ['door', 'accent', 'wood', 'awning'], 'door'),
    beam: pick('Braces’ colour', ['trim', 'wood', 'metal', 'frame'], 'trim'),
  },
  build(o, m) {
    const x = o.w / 2;
    m.part('door', o.skin, (t) => box(t, -x, x, 0, o.h, -0.12, 0, ['z+']));
    m.part('door_brace', o.beam, (t) => {
      const b = 0.13;
      const leaf = o.w / o.leaves;
      const z = 0.17;
      for (let k = 0; k < o.leaves; k++) {
        const [a, c] = [-x + k * leaf + 0.03, -x + (k + 1) * leaf - 0.03];
        strip(t, a, a + b, 0.03, o.h - 0.03, z);
        strip(t, c - b, c, 0.03, o.h - 0.03, z);
        strip(t, a + b, c - b, 0.03, 0.03 + b, z);
        strip(t, a + b, c - b, o.h - 0.03 - b, o.h - 0.03, z);
        const [l, r, y0, y1] = [a + b, c - b, b + 0.03, o.h - 0.03 - b];
        const s = Math.min(0.2, (r - l) * 0.4);
        const slant = (up: boolean) => {
          if (up) quad(t, [l + s, y0, -z], [l, y0, -z], [r - s, y1, -z], [r, y1, -z]);
          else quad(t, [r, y0, -z], [r - s, y0, -z], [l, y1, -z], [l + s, y1, -z]);
        };
        if (o.brace !== 'none') slant(k % 2 === 0);
        if (o.brace === 'cross') slant(k % 2 === 1);
      }
    });
  },
  host: wallAndGround,
});

/** Round pillars in a row, each on a square foot under a square head. */
export const pillars = piece({
  id: 'pillars',
  name: 'Pillars',
  shelf: 'walls',
  sits: 'ground',
  params: {
    w: size('Width of the row', 5, 1, 20),
    n: count('How many', 4, 1, 12),
    r: size('Radius', 0.25, 0.25, 1),
    h: size('Height', 2.75, 1, 12),
    sides: count('Sides', 6, 4, 10),
    style: pick('Style', ['column', 'post'], 'column'),
    skin: pick('Colour', ['trim', 'wall', 'wall_alt', 'accent', 'wood', 'metal'], 'trim'),
  },
  build(o, m) {
    const b = o.r * 1.45;
    const at = (k: number) => (o.n === 1 ? 0 : -o.w / 2 + b + ((o.w - 2 * b) * k) / (o.n - 1));
    for (let k = 0; k < o.n; k++) {
      const x = at(k);
      if (o.style === 'post') {
        const r = o.r * 0.7;
        m.part('pillar', o.skin, (t) => box(t, x - r, x + r, 0, o.h, -r, r, ['y-', 'y+']));
        continue;
      }
      // The shaft is a part of its own: from far away it is all there is to see.
      m.part('pillar_foot', o.skin, (t) => box(t, x - b, x + b, 0, 0.22, -b, b, ['y-']));
      m.part('pillar', o.skin, (t) =>
        lathe(
          t,
          [
            [o.r, 0.22],
            [o.r * 0.84, o.h - 0.24],
          ],
          o.sides,
          x,
          0,
        ),
      );
      m.part('pillar_head', o.skin, (t) => box(t, x - b, x + b, o.h - 0.24, o.h, -b, b));
    }
  },
  host(o) {
    const t: Tris = [];
    const b = (o.r as number) * 1.45;
    box(t, -99, 99, -2, 0, -99, 99);
    box(t, -(o.w as number), o.w as number, 0, 0.22, -b, b);
    box(t, -(o.w as number), o.w as number, (o.h as number) - 0.24, o.h as number, -b, b);
    return t;
  },
});

/** A pennant on a pole. */
export const pennant = piece({
  id: 'pennant',
  name: 'Pennant',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    h: size('Pole', 2, 1, 6),
    w: size('Flag', 1.25, 0.5, 3),
    skin: pick('Colour', ['awning', 'sign', 'accent', 'trim'], 'awning'),
  },
  build(o, m) {
    m.part('flag_pole', 'trim', (t) => box(t, -0.07, 0.07, 0, o.h, -0.07, 0.07, ['y-']));
    // It flies whichever way the wind blows.
    m.turn({ at: [0, 0, 0], axis: [0, 1, 0], by: 'vane', rate: 11, swing: 0.13, rest: 0 }, () =>
      m.part('flag', o.skin, (t) => {
        const [y0, y1] = [o.h - 0.75, o.h - 0.08];
        const line: P2[] = [
          [0.05, y0],
          [0.05 + o.w, (y0 + y1) / 2],
          [0.05, y1],
        ];
        prismZ(t, line, -0.05, 0.05, { skip: (a, b) => a[0] === 0.05 && b[0] === 0.05 });
      }),
    );
  },
});

// ---------------------------------------------------------------- the garden

/** Washing out to dry: sheets and shirts on a line between two posts. */
export const washing = piece({
  id: 'washing',
  name: 'Washing line',
  shelf: 'garden',
  sits: 'ground',
  params: {
    w: size('Length', 3.5, 1.5, 10),
    h: size('Height', 1.75, 1, 3),
    n: count('Things on it', 4, 1, 12),
  },
  build(o, m) {
    const x = o.w / 2;
    m.part('washing_post', 'wood', (t) => {
      for (const s of [-1, 1]) box(t, s * x - 0.08, s * x + 0.08, 0, o.h, -0.08, 0.08, ['y-']);
      box(t, -x + 0.08, x - 0.08, o.h - 0.12, o.h - 0.04, -0.04, 0.04, ['x-', 'x+']);
    });
    const step = (o.w - 0.4) / o.n;
    const SKINS = ['awning', 'trim', 'sign', 'trim', 'accent'] as const;
    for (let k = 0; k < o.n; k++)
      m.part('washing', SKINS[k % SKINS.length]!, (t) => {
        const a = -x + 0.2 + step * (k + 0.1);
        const b = a + step * 0.8;
        const y = o.h * [0.42, 0.58, 0.46, 0.64][k % 4]!;
        // A cloth hung over the line: two leaves, a finger apart at the foot.
        const top = o.h - 0.02;
        quad(t, [b, y, -0.08], [a, y, -0.08], [a, top, -0.05], [b, top, -0.05]);
        quad(t, [a, y, 0.08], [b, y, 0.08], [b, top, 0.05], [a, top, 0.05]);
      });
  },
});

/** A bush clipped to a shape, in a box or in the ground. */
export const topiary = piece({
  id: 'topiary',
  name: 'Clipped bush',
  shelf: 'garden',
  sits: 'ground',
  params: {
    shape: pick('Shape', ['cone', 'ball', 'tiers'], 'cone'),
    r: size('Radius', 0.5, 0.25, 2),
    h: size('Height', 1.75, 0.75, 6),
    box: yes('Box', true),
  },
  build(o, m) {
    const y0 = o.box ? 0.4 : 0;
    const h = o.h - y0;
    const r = o.r;
    if (o.box)
      m.part('planter', 'trim', (t) => {
        const b = Math.max(0.25, r * 0.8);
        box(t, -b, b, 0, y0, -b, b, ['y-']);
      });
    const line: P2[] = {
      cone: [
        [0.6, 0],
        [1, 0.18],
        [0, 1],
      ],
      ball: [
        [0.45, 0],
        [1, 0.35],
        [0.8, 0.78],
        [0, 1],
      ],
      tiers: [
        [0.8, 0],
        [1, 0.16],
        [0.35, 0.44],
        [0.72, 0.54],
        [0, 1],
      ],
    }[o.shape] as P2[];
    m.part('topiary', 'hedge', (t) =>
      lathe(
        t,
        line.map(([a, b]) => [a * r, y0 + b * h] as P2),
        6,
      ),
    );
  },
  host(o) {
    const t: Tris = [];
    const b = Math.max(0.25, (o.r as number) * 0.8);
    box(t, -99, 99, -2, 0, -99, 99);
    if (o.box) box(t, -b, b, 0, 0.4, -b, b);
    return t;
  },
});
