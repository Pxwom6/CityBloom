import { cos, hypot, tan } from '../../maths';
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
  softRect,
  sweep,
  tri,
  type P2,
  type Tris,
  type V3,
} from '../geometry';
import { frame, pane, ribbon, strip } from '../openings';
import { count, pick, piece, size, wallAndGround, yes, type Maker } from '../piece';
import { WALL_SKINS } from '../walls';

/**
 * What the factories needed that the kit had not: big sheet roofs with standing seams, and a giant toy of what
 * each works makes, so that a child can say from above what goes on in every one of them. A toy's body is one
 * plain part (all of it that a whole city's skyline draws); what dresses it is made of small parts, which only
 * show from nearer.
 */

const SKINS = ['accent', 'awning', 'sign', 'metal', 'trim', 'wood', 'roof', 'wall', 'wall_alt'] as const;

/**
 * What parts too fine for the distance are called: a seam, a button's rim, a drip. The far and the skyline
 * versions leave out a `tile` whatever its size, where they would keep any other part that a roof seems to
 * rest on (src/models/bake.ts).
 */
export const FINE = 'tile';

// ---------------------------------------------------------------- shapes

export type Axis = 'x' | 'y' | 'z';

/** Triangles turned so that what stood up along y lies along an axis (a turn, so nothing is turned inside out). */
export function laid(t: Tris, from: Tris, axis: Axis, at: V3 = [0, 0, 0]): void {
  for (let i = 0; i < from.length; i += 3) {
    const [x, y, z] = [from[i]!, from[i + 1]!, from[i + 2]!];
    if (axis === 'y') t.push(x + at[0], y + at[1], z + at[2]);
    else if (axis === 'z') t.push(x + at[0], -z + at[1], y + at[2]);
    else t.push(y + at[0], -x + at[1], z + at[2]);
  }
}

/** A round shape about an axis through a point: [radius, how far along] points, going up, back or left. */
export function spun(
  t: Tris,
  axis: Axis,
  line: readonly P2[],
  n: number,
  at: V3 = [0, 0, 0],
  twist = 0.5,
): void {
  const one: Tris = [];
  lathe(one, line, n, 0, 0, twist);
  laid(t, one, axis, at);
}

/** A ball, or an egg, in flat facets: `n` round and `k` from foot to top. */
export function ball(t: Tris, at: V3, r: V3, n: number, k: number): void {
  const one: Tris = [];
  lathe(
    one,
    Array.from({ length: k + 1 }, (_, i): P2 => {
      const [c, s] = cosSin((2 * i) / k - 1);
      return [i === 0 || i === k ? 0 : c, s];
    }),
    n,
  );
  for (let i = 0; i < one.length; i += 3)
    t.push(one[i]! * r[0] + at[0], one[i + 1]! * r[1] + at[1], one[i + 2]! * r[2] + at[2]);
}

/** Triangles leant over about a line along x (its top goes back, +z) or along z (its top goes right, −x). */
export function leant(t: Tris, from: Tris, about: 'x' | 'z', quarters: number, at: V3 = [0, 0, 0]): void {
  const [c, s] = cosSin(quarters);
  for (let i = 0; i < from.length; i += 3) {
    const [x, y, z] = [from[i]! - at[0], from[i + 1]! - at[1], from[i + 2]! - at[2]];
    if (about === 'x') t.push(x + at[0], y * c - z * s + at[1], y * s + z * c + at[2]);
    else t.push(x * c - y * s + at[0], x * s + y * c + at[1], z + at[2]);
  }
}

/** A round shape in two colours, side by side round it like the panels of a beach ball. */
function gored(
  m: Maker,
  name: string,
  skins: readonly [Role, Role],
  axis: Axis,
  line: P2[],
  n: number,
  at: V3,
) {
  const ring = ([r, y]: P2): V3[] => (r < 1e-6 ? [[0, y, 0]] : ngon(n, r).map(([x, z]) => [x, y, z] as V3));
  const rings = line.map(ring);
  const of = (r: V3[], i: number) => (r.length === 1 ? r[0]! : r[i % n]!);
  skins.forEach((skin, odd) =>
    m.part(name, skin, (t) => {
      const one: Tris = [];
      for (let j = 0; j + 1 < rings.length; j++)
        for (let i = odd; i < n; i += 2)
          quad(one, of(rings[j]!, i), of(rings[j]!, i + 1), of(rings[j + 1]!, i + 1), of(rings[j + 1]!, i));
      laid(t, one, axis, at);
    }),
  );
}

/** A thin three-sided rod between two points. */
export function rod(t: Tris, a: V3, b: V3, w: number): void {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l = hypot(...d) || 1;
  // Two ways square to it and to each other.
  const u: V3 = hypot(d[0], d[2]) > l * 0.05 ? [-d[2], 0, d[0]] : [1, 0, 0];
  const ul = hypot(...u);
  const v: V3 = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
  const vl = hypot(...v);
  const ring = (p: V3): V3[] =>
    [0, 1, 2].map((i) => {
      const [c, s] = cosSin((i * 4) / 3);
      return [0, 1, 2].map((k) => p[k]! + (u[k]! / ul) * c * w + (v[k]! / vl) * s * w) as V3;
    });
  const [p, q] = [ring(a), ring(b)];
  const one: Tris = [];
  loft(one, [p, q]);
  tri(one, p[2]!, p[1]!, p[0]!);
  tri(one, q[0]!, q[1]!, q[2]!);
  // Whichever way round the two ways came out, it is wound to face outward.
  const c: V3 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  const n = normalOf(one, 0);
  const out = n[0] * (one[0]! - c[0]) + n[1] * (one[1]! - c[1]) + n[2] * (one[2]! - c[2]) > 0;
  for (let i = 0; i < one.length; i += 9)
    t.push(
      ...one.slice(i, i + 3),
      ...one.slice(i + (out ? 3 : 6), i + (out ? 6 : 9)),
      ...one.slice(i + (out ? 6 : 3), i + (out ? 9 : 6)),
    );
}

/** Points of a circle in the upright plane, from one angle to another (quarter turns, 1 is straight up). */
export const arc = (r: number, from: number, to: number, n: number, cx = 0, cy = 0): P2[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const [c, s] = cosSin(from + ((to - from) * i) / n);
    return [cx + c * r, cy + s * r];
  });

const mid = (a: P2, b: P2, k: number): P2 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];

// ---------------------------------------------------------------- roofs of sheet

const SHEDS = ['pitched', 'arch', 'slope'] as const;

/** The underside of a sheet roof from its left eave (+x) to its right, as [x, y]. */
function shedLine(shape: string, w: number, rise: number, eave: number): P2[] {
  const h = w / 2;
  if (shape === 'arch') return arc(1, 0, 2, 6).map(([c, s]) => [c * h, s * rise] as P2);
  if (shape === 'slope') {
    const k = rise / w;
    return [
      [h + eave, rise + eave * k],
      [-h - eave, -eave * k],
    ];
  }
  const k = rise / h;
  return [
    [h + eave, -eave * k],
    [0, rise],
    [-h - eave, -eave * k],
  ];
}

/**
 * A big plain roof of sheet with standing seams: pitched, a barrel, or one long slope (its tall side at +x),
 * with the walls under its ends. Panes of light or solar panels may lie on it.
 */
export const shedRoof = piece({
  id: 'fac_shed_roof',
  name: 'Sheet roof',
  shelf: 'roofs',
  sits: 'top',
  params: {
    shape: pick('Shape', SHEDS, 'pitched'),
    w: size('Width of the walls', 9, 2, 32),
    d: size('Depth of the walls', 14, 2, 32),
    rise: size('Rise', 2.25, 0.5, 9),
    eave: size('Eaves', 0.3, 0, 1.5, 0.05),
    verge: size('Ends stand out', 0.3, 0, 2, 0.05),
    thick: size('Thickness', 0.25, 0.1, 0.8, 0.05),
    seams: count('Seams', 5, 0, 14),
    on: pick('On it', ['nothing', 'lights', 'solar'], 'nothing'),
    n: count('How many along', 3, 1, 8),
    ends: pick('End walls', ['none', ...WALL_SKINS], 'wall'),
    edge: pick('Edge', ['roof', 'trim', 'metal', 'accent', 'wood'], 'trim'),
    skin: pick('Colour', ['roof', 'metal', 'accent', 'awning', 'trim', 'sign'], 'roof'),
  },
  build(o, m) {
    const under = shedLine(o.shape, o.w, o.rise, o.eave);
    const over = offset(under, -o.thick, false);
    const z = o.d / 2 + o.verge;
    const n = under.length - 1;
    m.part('roof', o.skin, (t) => {
      for (let i = 0; i < n; i++) {
        const [a, b, c, e] = [over[i]!, over[i + 1]!, under[i]!, under[i + 1]!];
        quad(t, [a[0], a[1], z], [a[0], a[1], -z], [b[0], b[1], -z], [b[0], b[1], z]);
        quad(t, [c[0], c[1], -z], [c[0], c[1], z], [e[0], e[1], z], [e[0], e[1], -z]);
      }
      const [a, c, b, e] = [over[0]!, under[0]!, over[n]!, under[n]!];
      quad(t, [c[0], c[1], z], [c[0], c[1], -z], [a[0], a[1], -z], [a[0], a[1], z]);
      quad(t, [e[0], e[1], -z], [e[0], e[1], z], [b[0], b[1], z], [b[0], b[1], -z]);
    });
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
        const face: P2[] = o.shape === 'slope' ? [...foot, [h, o.rise]] : [...foot, ...under.slice(1, -1)];
        for (const s of [-1, 1])
          cap(
            t,
            face.map(([x, y]) => [x, y, (s * o.d) / 2] as V3),
            [0, 0, s],
          );
        if (o.shape === 'slope')
          quad(t, [h, 0, o.d / 2], [h, 0, -o.d / 2], [h, o.rise, -o.d / 2], [h, o.rise, o.d / 2]);
      });
    // The seams run up the slope, each a part of its own.
    const high = offset(over, -0.11, false);
    for (let k = 0; k < o.seams; k++) {
      const c = o.seams === 1 ? 0 : -z + 0.1 + ((2 * z - 0.2) * k) / (o.seams - 1);
      m.part(FINE, o.skin, (t) => {
        const [p, q] = [c - 0.09, c + 0.09];
        for (let i = 0; i < n; i++) {
          const [a, b, c1, e] = [high[i]!, high[i + 1]!, over[i]!, over[i + 1]!];
          quad(t, [a[0], a[1], q], [a[0], a[1], p], [b[0], b[1], p], [b[0], b[1], q]);
          quad(t, [c1[0], c1[1], q], [a[0], a[1], q], [b[0], b[1], q], [e[0], e[1], q]);
          quad(t, [a[0], a[1], p], [c1[0], c1[1], p], [e[0], e[1], p], [b[0], b[1], p]);
        }
      });
    }
    if (o.on === 'nothing') return;
    // Panes on each slope between its eave and its ridge; on a barrel, on its upper facets.
    const solar = o.on === 'solar';
    const lift = (by: number) => offset(over, -by, false);
    const [low, top] = [lift(0.05), lift(solar ? 0.16 : 0.1)];
    const spots: [number, number, number][] =
      o.shape === 'arch'
        ? (solar ? [1, 2, 3, 4] : [1, 4]).map((i) => [i, 0.08, 0.92])
        : Array.from({ length: n }, (_, i): [number, number, number] =>
            solar ? [i, 0.12, 0.88] : i ? [i, 0.24, 0.66] : [i, 0.34, 0.76],
          );
    const step = (2 * z - 0.6) / o.n;
    const half = Math.min(solar ? step * 0.44 : 0.75, step * 0.44);
    for (const [i, from, to] of spots)
      for (let k = 0; k < o.n; k++) {
        const c = -z + 0.3 + step * (k + 0.5);
        const flat = (t: Tris, line: P2[], by: number) => {
          const long = hypot(line[i + 1]![0] - line[i]![0], line[i + 1]![1] - line[i]![1]);
          const a = mid(line[i]!, line[i + 1]!, from + by / long);
          const b = mid(line[i]!, line[i + 1]!, to - by / long);
          const w = half - by;
          quad(t, [a[0], a[1], c + w], [a[0], a[1], c - w], [b[0], b[1], c - w], [b[0], b[1], c + w]);
        };
        m.part(solar ? 'panel_frame' : 'window_frame', solar ? 'metal' : 'frame', (t) => flat(t, low, 0));
        m.part(solar ? 'solar_panel' : 'window_band', 'glass', (t) => flat(t, top, 0.13));
      }
  },
  host(o) {
    const t: Tris = [];
    box(t, -(o.w as number) / 2, (o.w as number) / 2, -9, 0, -(o.d as number) / 2, (o.d as number) / 2);
    return t;
  },
});

/** A raised strip of windows along a ridge under a little roof of its own, its foot sunk in the big one. */
export const roofMonitor = piece({
  id: 'fac_roof_monitor',
  name: 'Raised roof windows',
  shelf: 'roofs',
  sits: 'slope',
  params: {
    w: size('Width', 2.5, 1, 8),
    d: size('Length', 9, 2.5, 24),
    h: size('Height of the walls', 1.75, 1, 4),
    rise: size('Rise', 0.75, 0.25, 3),
    sunk: size('Foot under the windows', 0.6, 0, 2, 0.05),
    skin: pick('Walls', WALL_SKINS, 'wall_alt'),
    edge: pick('Edge', ['roof', 'trim', 'metal', 'accent'], 'trim'),
  },
  build(o, m) {
    const [x, z] = [o.w / 2, o.d / 2];
    m.part('monitor', o.skin, (t) => {
      box(t, -x, x, 0, o.h, -z, z, ['y-', 'y+']);
      for (const s of [-1, 1])
        cap(
          t,
          [
            [-x, o.h, s * z],
            [x, o.h, s * z],
            [0, o.h + o.rise, s * z],
          ],
          [0, 0, s],
        );
    });
    const [e, k] = [0.3, o.rise / x];
    const roofLine: P2[] = [
      [x + e, o.h - e * k],
      [x + e, o.h - e * k + 0.2],
      [0, o.h + o.rise + 0.22],
      [-x - e, o.h - e * k + 0.2],
      [-x - e, o.h - e * k],
      [0, o.h + o.rise],
    ];
    m.part('roof', 'roof', (t) => prismZ(t, roofLine, -z - e, z + e));
    if (o.edge !== 'roof')
      for (const s of [-1, 1])
        m.part('barge_board', o.edge, (t) => {
          const a = s < 0 ? -z - e - 0.12 : z + e;
          prismZ(t, roofLine, a, a + 0.12, { open: s < 0 ? 'end' : 'start' });
        });
    const h = o.h - o.sunk - 0.15;
    if (h < 0.5) return;
    for (const turn of [2, 6])
      m.at({ at: [turn === 2 ? -x : x, o.sunk, 0], turn }, () =>
        ribbon.build(
          {
            w: o.d - 0.5,
            h,
            runs: Math.max(1, Math.round((o.d - 0.5) / 3)),
            bars: 'none',
            frame: 'thin',
            role: 'glass',
          },
          m,
        ),
      );
  },
  host(o) {
    // The ridge it straddles, high enough to hide its open foot.
    const t: Tris = [];
    box(t, -20, 20, -4, 0.001, -20, 20);
    box(
      t,
      -(o.w as number) / 2,
      (o.w as number) / 2,
      -1,
      o.h as number,
      -(o.d as number) / 2,
      (o.d as number) / 2,
    );
    return t;
  },
});

/** A half-round window under an arch, its bars spread like a fan. */
export const fanWindow = piece({
  id: 'fac_fan_window',
  name: 'Fan window',
  shelf: 'windows',
  sits: 'wall',
  params: { w: size('Width', 4, 1, 12), foot: size('Straight sides', 0, 0, 4), bars: count('Bars', 3, 0, 5) },
  build(o, m) {
    const r = o.w / 2;
    const line: P2[] = [...(o.foot ? ([[r, 0]] as P2[]) : []), ...arc(r, 0, 2, 7, 0, o.foot)];
    if (o.foot) line.push([-r, 0]);
    m.in('window', () => {
      const wide = Math.min(0.2, r * 0.18);
      const glass = frame(m, line, {
        style: 'splayed',
        wide,
        out: 0.24,
        name: 'window_frame',
        role: 'frame',
      });
      pane(m, glass, 'window_glass', 'glass');
      if (!o.bars) return;
      m.part('window_frame', 'frame', (t) => {
        const R = r * cos(Math.PI / 14) - wide - 0.03;
        for (let k = 1; k <= o.bars; k++) {
          const [c, s] = cosSin((2 * k) / (o.bars + 1));
          const z = -0.1;
          const [px, py] = [-s * 0.06, c * 0.06];
          const y = Math.max(o.foot, wide);
          cap(
            t,
            [
              [px, y + py, z],
              [-px, y - py, z],
              [c * R - px, o.foot + s * R - py, z],
              [c * R + px, o.foot + s * R + py, z],
            ],
            [0, 0, -1],
          );
        }
        if (o.foot > 0.5) strip(t, -r + wide, r - wide, o.foot - 0.06, o.foot + 0.06, 0.105);
      });
    });
  },
});

// ---------------------------------------------------------------- fire and smoke

/** A potter's oven: a brick bottle hooped with iron, its fire showing in an arch at its foot. It smokes. */
export const bottleKiln = piece({
  id: 'fac_bottle_kiln',
  name: 'Bottle oven',
  shelf: 'industry',
  sits: 'ground',
  params: {
    r: size('Radius', 2.5, 1.25, 6),
    h: size('Height', 10, 5, 24),
    hoops: count('Hoops', 3, 0, 5),
    fire: yes('Fire door', true),
    skin: pick('Colour', ['wall', 'wall_alt', 'accent', 'trim'], 'wall_alt'),
    hoop: pick('Hoops’ colour', ['metal', 'trim', 'accent'], 'metal'),
  },
  build(o, m) {
    const { r, h } = o;
    const line: P2[] = [
      [r * 0.96, 0],
      [r, h * 0.2],
      [r * 0.88, h * 0.42],
      [r * 0.42, h * 0.7],
      [r * 0.3, h],
      [0, h - 0.2],
    ];
    m.part('smoke_stack', o.skin, (t) => lathe(t, line, 8));
    m.part('kiln_lip', o.skin, (t) =>
      lathe(
        t,
        [
          [r * 0.32, h * 0.92],
          [r * 0.4, h * 0.94],
          [r * 0.4, h - 0.02],
          [r * 0.28, h + 0.02],
        ],
        8,
      ),
    );
    const at = (y: number): number => {
      const i = Math.max(
        1,
        line.findIndex((p) => p[1] >= y),
      );
      const [a, b] = [line[i - 1]!, line[i]!];
      return a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]);
    };
    for (let k = 0; k < o.hoops; k++) {
      const y = h * (0.36 + (0.46 * k) / Math.max(1, o.hoops - 1));
      m.part('kiln_hoop', o.hoop, (t) =>
        lathe(
          t,
          [
            [at(y - 0.2), y - 0.2],
            [at(y) + 0.12, y],
            [at(y + 0.2), y + 0.2],
          ],
          8,
        ),
      );
    }
    if (!o.fire) return;
    const w = Math.min(1.5, r * 0.62);
    m.at({ at: [0, 0, -r] }, () => fireInto(m, w, Math.min(2.25, h * 0.24), 0.35, o.skin, 0.6));
  },
  host(o) {
    // The ground, and the oven its fire door and its lip are built into.
    const t: Tris = [];
    const [r, h] = [o.r as number, o.h as number];
    box(t, -99, 99, -2, 0, -99, 99);
    lathe(
      t,
      [
        [0, 0],
        [r * 0.96, 0],
        [r, h * 0.2],
        [r * 0.88, h * 0.42],
        [r * 0.42, h * 0.7],
        [r * 0.3, h],
        [0, h],
      ],
      8,
    );
    return t;
  },
});

/** A brick hood round an arched mouth that glows. Its back runs `into` what it stands against. */
export function fireInto(m: Maker, w: number, h: number, out: number, skin: Role, into = 0): void {
  const line = (by: number): P2[] => {
    const x = w / 2 + by;
    const y = h - w / 2;
    return [[x, 0], ...arc(x, 0, 2, 4, 0, y), [-x, 0]];
  };
  m.part('fire_hood', skin, (t) =>
    prismZ(t, line(Math.max(0.25, w * 0.16)), -out, into, {
      open: 'end',
      skip: (a, b) => a[1] === 0 && b[1] === 0,
    }),
  );
  // Named as a door is, so the game lights it every night, as it does a shop's.
  m.part('fire_door', 'shop_glass', (t) =>
    cap(
      t,
      line(0).map(([x, y]) => [x, Math.max(0.12, y), -out - 0.05] as V3),
      [0, 0, -1],
    ),
  );
}

/** A plain round flue of sheet, a band or two about it and a little hat. It smokes. */
export const flue = piece({
  id: 'fac_flue',
  name: 'Sheet flue',
  shelf: 'industry',
  sits: 'ground',
  params: {
    r: size('Radius', 0.75, 0.25, 3, 0.05),
    h: size('Height', 14, 3, 40),
    bands: count('Bands', 2, 0, 5),
    skin: pick('Colour', ['trim', 'metal', 'accent', 'awning', 'sign', 'wall_alt'], 'trim'),
    band: pick('Bands’ colour', ['accent', 'awning', 'metal', 'trim', 'sign'], 'accent'),
  },
  build(o, m) {
    const { r, h } = o;
    m.part('smoke_stack', o.skin, (t) =>
      lathe(
        t,
        [
          [r, 0],
          [r * 0.8, h],
          [0, h - 0.2],
        ],
        8,
      ),
    );
    for (let k = 0; k < o.bands; k++) {
      const y = h * (0.96 - k * 0.13);
      m.part('flue_band', o.band, (t) =>
        ringInto(t, r * (1 - (0.2 * y) / h), y - h * 0.03, h * 0.045, 0.1, 8),
      );
    }
  },
});

/** A furnace's mouth in a wall: a brick hood, a glow by day and by night, and what runs out of it. */
export const fireMouth = piece({
  id: 'fac_fire_mouth',
  name: 'Furnace mouth',
  shelf: 'industry',
  sits: 'wall',
  params: {
    w: size('Width', 3, 1, 8),
    h: size('Height', 3.25, 1.25, 8),
    out: size('Stands out', 0.75, 0.25, 3),
    pour: size('Runs out', 0, 0, 8),
    skin: pick('Hood', ['wall_alt', 'wall', 'accent', 'trim', 'metal'], 'accent'),
  },
  build(o, m) {
    fireInto(m, o.w, Math.max(o.h, o.w * 0.62), o.out, o.skin);
    if (!o.pour) return;
    const x = o.w * 0.16;
    m.part('pour_gutter', o.skin, (t) => {
      for (const s of [-1, 1])
        box(t, s * (x + 0.14) - 0.14, s * (x + 0.14) + 0.14, 0, 0.42, -o.out - o.pour, -o.out, ['y-', 'z+']);
    });
    m.part('pour_door', 'shop_glass', (t) =>
      box(t, -x, x, 0, 0.3, -o.out - o.pour - 0.02, -o.out, ['y-', 'z+', 'x-', 'x+']),
    );
  },
  host: wallAndGround,
});

/** A brewer's copper: a drum under an onion dome with a tall neck. */
export const brewCopper = piece({
  id: 'fac_brew_copper',
  name: 'Brewing copper',
  shelf: 'industry',
  sits: 'ground',
  params: {
    r: size('Radius', 1.75, 0.75, 6),
    h: size('Height', 5, 2, 16),
    sides: count('Sides', 10, 6, 14),
    skin: pick('Colour', ['metal', 'accent', 'roof', 'sign'], 'metal'),
    band: pick('Bands', ['trim', 'accent', 'metal', 'sign'], 'trim'),
  },
  build(o, m) {
    const { r, h } = o;
    m.part('copper', o.skin, (t) =>
      lathe(
        t,
        [
          [r, 0],
          [r, h * 0.34],
          [r * 0.86, h * 0.54],
          [r * 0.48, h * 0.7],
          [0, h * 0.78],
        ],
        o.sides,
      ),
    );
    m.part('copper_neck', o.skin, (t) =>
      lathe(
        t,
        [
          [r * 0.2, h * 0.7],
          [r * 0.13, h - 0.02],
        ],
        6,
      ),
    );
    m.part('copper_band', o.band, (t) => ringInto(t, r, h * 0.34 - 0.14, 0.28, 0.12, o.sides));
    m.part('copper_cap', o.band, (t) => {
      const y = h - 0.05;
      lathe(
        t,
        [
          [0, y],
          [r * 0.3, y],
          [r * 0.3, y + 0.12],
          [0, y + 0.12 + r * 0.22],
        ],
        6,
      );
    });
  },
  host(o) {
    // The ground, and the copper its neck stands in.
    const t: Tris = [];
    const [r, h] = [o.r as number, o.h as number];
    box(t, -99, 99, -2, 0, -99, 99);
    lathe(
      t,
      [
        [0, 0],
        [r, 0],
        [r, h * 0.34],
        [r * 0.86, h * 0.54],
        [r * 0.48, h * 0.7],
        [0, h * 0.78],
      ],
      o.sides as number,
    );
    return t;
  },
});

/** A band lying round a drum. */
function ringInto(t: Tris, r: number, y: number, h: number, out: number, n: number): void {
  lathe(
    t,
    [
      [r, y],
      [r + out, y + out * 0.4],
      [r + out, y + h - out * 0.4],
      [r, y + h],
    ],
    n,
  );
}

// ---------------------------------------------------------------- giant toys of what is made

/** A reel of thread as big as a room. */
export const cottonReel = piece({
  id: 'fac_cotton_reel',
  name: 'Giant reel',
  shelf: 'industry',
  sits: 'top',
  params: {
    r: size('Radius', 1.75, 0.5, 5),
    h: size('Height', 3, 1, 9),
    lying: yes('Lying down', false),
    thread: pick('Thread', ['awning', 'sign', 'accent', 'trim', 'metal'], 'awning'),
    skin: pick('Reel', ['wood', 'trim', 'accent', 'metal', 'sign'], 'wood'),
  },
  build(o, m) {
    const { r, h } = o;
    // A small one is seen from far enough off to be plain.
    const plain = r < 1.4;
    const n = 8;
    const [axis, at]: [Axis, V3] = o.lying ? ['z', [0, r, -h / 2]] : ['y', [0, 0, 0]];
    const lip = h * 0.13;
    m.part('reel', o.skin, (t) =>
      spun(
        t,
        axis,
        [...(o.lying ? ([[0, 0]] as P2[]) : []), [r, 0], [r, lip], [r * 0.55, lip + h * 0.09]],
        n,
        at,
      ),
    );
    m.part('reel', o.skin, (t) =>
      spun(
        t,
        axis,
        [
          [r * 0.55, h - lip - h * 0.09],
          [r, h - lip],
          [r, h],
          [0, h],
        ],
        n,
        at,
      ),
    );
    if (!plain)
      m.part('reel_hole', 'metal', (t) =>
        spun(
          t,
          axis,
          [
            [r * 0.3, h + 0.04],
            [0, h + 0.05],
          ],
          n,
          at,
        ),
      );
    // The thread bellies out a little, wound in broad turns.
    m.part('thread', o.thread, (t) => {
      const [a, b] = [lip + h * 0.02, h - lip - h * 0.02];
      const turns = plain ? 2 : 4;
      const line = Array.from({ length: turns + 1 }, (_, i): P2 => [
        r * (i % 2 ? 0.88 : 0.79),
        a + ((b - a) * i) / turns,
      ]);
      spun(t, axis, line, n, at);
    });
  },
  host(o) {
    // What it stands on, and its own middle, which the thread hides.
    const t: Tris = [];
    const [r, h] = [o.r as number, o.h as number];
    box(t, -99, 99, -2, 0, -99, 99);
    const core: P2[] = [
      [0, h * 0.14],
      [r * 0.6, h * 0.14],
      [r * 0.6, h * 0.86],
      [0, h * 0.86],
    ];
    if (o.lying) spun(t, 'z', core, 10, [0, r, -h / 2]);
    else lathe(t, core, 10);
    return t;
  },
});

/** A bell as tall as a man or a house, hung from a beam of wood. */
export const giantBell = piece({
  id: 'fac_giant_bell',
  name: 'Giant bell',
  shelf: 'industry',
  sits: 'top',
  params: {
    r: size('Radius', 2, 0.5, 5),
    h: size('Height', 3.5, 1, 9),
    skin: pick('Colour', ['sign', 'metal', 'accent', 'awning'], 'sign'),
    band: pick('Bands', ['trim', 'accent', 'metal', 'wood'], 'accent'),
  },
  build(o, m) {
    const { r, h } = o;
    m.part('bell', o.skin, (t) =>
      lathe(
        t,
        [
          [0, h * 0.16],
          [r * 0.8, h * 0.16],
          [r, 0],
          [r * 0.95, h * 0.12],
          [r * 0.7, h * 0.36],
          [r * 0.56, h * 0.72],
          [r * 0.36, h * 0.88],
          [0, h * 0.92],
        ],
        10,
      ),
    );
    m.part('bell_band', o.band, (t) =>
      lathe(
        t,
        [
          [r * 0.68, h * 0.4],
          [r * 0.7 + 0.08, h * 0.42],
          [r * 0.67 + 0.08, h * 0.48],
          [r * 0.64, h * 0.5],
        ],
        10,
      ),
    );
    m.part('bell_clapper', o.band, (t) => ball(t, [0, h * 0.04, 0], [r * 0.24, r * 0.24, r * 0.24], 6, 4));
    m.part('bell_crown', o.band, (t) => box(t, -r * 0.16, r * 0.16, h * 0.86, h, -r * 0.16, r * 0.16));
  },
});

/** The section of a tyre, as [radius, across] points round it. */
const tyreSection = (R: number, r: number, w: number): P2[] => [
  [r, -w * 0.34],
  [R * 0.88, -w / 2],
  [R, -w * 0.3],
  [R, w * 0.3],
  [R * 0.88, w / 2],
  [r, w * 0.34],
];

/** A tyre standing on its tread, fit for a giant's lorry. */
export const giantTyre = piece({
  id: 'fac_giant_tyre',
  name: 'Giant tyre',
  shelf: 'industry',
  sits: 'top',
  params: {
    r: size('Radius', 3, 0.75, 7),
    w: size('Width', 1.75, 0.5, 4),
    hub: pick('Middle', ['open', 'trim', 'metal', 'sign', 'awning'], 'trim'),
    tread: yes('Tread', true),
    skin: pick('Colour', ['accent', 'metal', 'roof'], 'accent'),
  },
  build(o, m) {
    const n = 12;
    const s = tyreSection(o.r, o.r * 0.56, o.w);
    m.part('tyre', o.skin, (t) => spun(t, 'z', [...s, s[0]!], n, [0, o.r, 0]));
    // A pale line round the wall of the tyre, front and back.
    m.part('tyre_line', 'trim', (t) => {
      const [a, b] = [o.r * 0.68, o.r * 0.74];
      const at = (r: number) => {
        const k = (r - s[0]![0]) / (s[1]![0] - s[0]![0]);
        return o.w * (0.34 + 0.16 * k) + 0.04;
      };
      spun(
        t,
        'z',
        [
          [a, -at(a)],
          [b, -at(b)],
        ],
        n,
        [0, o.r, 0],
      );
    });
    if (o.tread)
      for (let k = 0; k < n; k++)
        m.part('tread', o.skin, (t) => {
          const [c, q] = cosSin((k * 4) / n);
          const one: Tris = [];
          box(one, -o.r * 0.1, o.r * 0.1, o.r - 0.05, o.r + 0.13, -o.w * 0.36, o.w * 0.36, ['y-']);
          // Turned about the hub: never the one it stands on, which would lift it off the ground.
          if (k === n / 2) return;
          for (let i = 0; i < one.length; i += 3)
            t.push(one[i]! * c - one[i + 1]! * q, one[i]! * q + one[i + 1]! * c + o.r, one[i + 2]!);
        });
    if (o.hub === 'open') return;
    m.part('tyre_hub', o.hub, (t) => {
      const r = o.r * 0.58;
      spun(
        t,
        'z',
        [
          [0, -o.w * 0.3],
          [r * 0.34, -o.w * 0.3],
          [r * 0.5, -o.w * 0.12],
          [r, -o.w * 0.2],
          [r, o.w * 0.2],
          [0, o.w * 0.2],
        ],
        8,
        [0, o.r, 0],
      );
    });
  },
});

/** Tyres piled flat, one on another. */
export const tyreStack = piece({
  id: 'fac_tyre_stack',
  name: 'Pile of tyres',
  shelf: 'industry',
  sits: 'ground',
  params: {
    r: size('Radius', 0.75, 0.5, 4),
    thick: size('Each as thick as', 0.5, 0.25, 2),
    n: count('How many', 3, 1, 8),
    skin: pick('Colour', ['accent', 'metal', 'roof'], 'accent'),
  },
  build(o, m) {
    m.part('tyre_stack', o.skin, (t) => {
      const line: P2[] = [[o.r * 0.84, 0]];
      for (let k = 0; k < o.n; k++) line.push([o.r, (k + 0.5) * o.thick], [o.r * 0.84, (k + 1) * o.thick]);
      const y = o.n * o.thick;
      lathe(t, [...line, [o.r * 0.5, y], [o.r * 0.5, y - o.thick * 0.6], [0, y - o.thick * 0.6]], 8);
    });
  },
});

/** An anchor for a great ship, standing on its crown. */
export const giantAnchor = piece({
  id: 'fac_giant_anchor',
  name: 'Giant anchor',
  shelf: 'industry',
  sits: 'top',
  params: {
    s: size('Height', 6, 2, 14),
    skin: pick('Colour', ['accent', 'metal', 'awning', 'sign', 'trim'], 'accent'),
    stock: pick('Crossbar', ['wood', 'accent', 'metal', 'trim', 'sign'], 'wood'),
  },
  build(o, m) {
    const s = o.s;
    const z = s * 0.055;
    // The shank and both arms in one piece: it is the anchor's whole outline.
    const outer = arc(s * 0.4, 2.12, 3.88, 6, 0, s * 0.4);
    const inner = arc(s * 0.33, 2.3, 3.7, 6, 0, s * 0.44);
    m.part('anchor', o.skin, (t) => {
      prismZ(t, [...outer, ...inner.reverse()], -z, z);
      box(t, -s * 0.055, s * 0.055, s * 0.06, s * 0.86, -z * 1.02, z * 1.02);
    });
    for (const e of [-1, 1])
      m.part('fluke', o.skin, (t) => {
        const p: P2[] = [
          [e * s * 0.47, s * 0.27],
          [e * s * 0.42, s * 0.52],
          [e * s * 0.24, s * 0.3],
        ];
        prismZ(t, p, -s * 0.09, s * 0.09);
      });
    m.part('anchor_stock', o.stock, (t) =>
      box(t, -s * 0.27, s * 0.27, s * 0.68, s * 0.76, -s * 0.075, s * 0.075),
    );
    m.part('anchor_ring', 'metal', (t) => {
      const [R, r, w] = [s * 0.085, s * 0.05, s * 0.025];
      const sec: P2[] = [
        [r, -w],
        [R, -w],
        [R, w],
        [r, w],
        [r, -w],
      ];
      spun(t, 'z', sec, 8, [0, s * 0.915, 0]);
    });
  },
});

/** A yard crane: two A-shaped legs, a beam between them, and a rope for whatever hangs from it. */
export const gantry = piece({
  id: 'fac_gantry',
  name: 'Yard crane',
  shelf: 'industry',
  sits: 'ground',
  params: {
    w: size('Between the legs', 9, 2, 24),
    h: size('Height', 9, 2.5, 20),
    d: size('Legs apart', 3, 1, 8),
    beyond: size('Beam runs on', 0.75, 0, 4),
    trolley: size('Trolley from the left', 4.5, 0, 24),
    rope: size('Rope', 1.5, 0, 14),
    skin: pick('Colour', ['sign', 'accent', 'awning', 'metal', 'wood'], 'sign'),
  },
  build(o, m) {
    const b = Math.min(0.9, o.h * 0.14);
    const top = o.h - b;
    const foot = Math.min(0.5, o.d * 0.2);
    for (const s of [-1, 1]) {
      const x = (s * o.w) / 2;
      for (const f of [-1, 1])
        m.part('crane_leg', o.skin, (t) => {
          const p: P2[] = [
            [(f * o.d) / 2, 0],
            [f * (o.d / 2 - foot), 0],
            [0, top],
            [f * foot * 0.9, top],
          ];
          prismX(t, p, x - 0.2, x + 0.2, { skip: ([, a], [, c]) => a === c });
        });
      m.part('crane_tie', o.skin, (t) => {
        const y = o.h * 0.3;
        const half = (o.d / 2) * (1 - y / top);
        box(t, x - 0.13, x + 0.13, y, y + 0.28, -half, half, ['z-', 'z+']);
      });
    }
    const e = o.w / 2 + 0.2 + o.beyond;
    m.part('crane_beam', o.skin, (t) => box(t, -e, e, top, o.h, -0.4, 0.4));
    const x = Math.max(-e + 0.6, Math.min(e - 0.6, o.w / 2 - o.trolley));
    m.part('crane_trolley', 'metal', (t) => box(t, x - 0.6, x + 0.6, o.h - 0.1, o.h + 0.42, -0.55, 0.55));
    m.part('crane_trolley', 'metal', (t) => box(t, x - 0.45, x + 0.45, top - 0.35, top, -0.32, 0.32));
    if (!o.rope) return;
    const y = Math.max(0.1, top - 0.35 - o.rope);
    m.part('crane_rope', 'metal', (t) => box(t, x - 0.07, x + 0.07, y, top - 0.35, -0.07, 0.07));
  },
  host(o) {
    // The ground, the feet of the beam's legs in it, and the beam itself.
    const t: Tris = [];
    const [w, h, d] = [o.w as number, o.h as number, o.d as number];
    box(t, -99, 99, -2, 0, -99, 99);
    box(
      t,
      -w / 2 - 0.2 - (o.beyond as number),
      w / 2 + 0.2 + (o.beyond as number),
      h - Math.min(0.9, h * 0.14),
      h,
      -d / 2,
      d / 2,
    );
    return t;
  },
});

/** A bottle, corked, with a paper label. */
export const giantBottle = piece({
  id: 'fac_giant_bottle',
  name: 'Giant bottle',
  shelf: 'industry',
  sits: 'top',
  params: {
    r: size('Radius', 1.25, 0.5, 4),
    h: size('Height', 5.5, 1.5, 16),
    skin: pick('Colour', SKINS, 'accent'),
    label: pick('Label', ['trim', 'sign', 'awning', 'wall', 'accent'], 'trim'),
    cork: pick('Cork', ['wood', 'trim', 'metal', 'accent', 'sign', 'awning'], 'wood'),
  },
  build(o, m) {
    const { r, h } = o;
    m.part('bottle', o.skin, (t) =>
      lathe(
        t,
        [
          [r, 0],
          [r, h * 0.52],
          [r * 0.36, h * 0.7],
          [r * 0.3, h * 0.94],
          [0, h * 0.94],
        ],
        8,
      ),
    );
    m.part('bottle_lip', o.skin, (t) => ringInto(t, r * 0.31, h * 0.87, h * 0.06, r * 0.1, 8));
    m.part('bottle_label', o.label, (t) =>
      lathe(
        t,
        [
          [r + 0.05, h * 0.16],
          [r + 0.05, h * 0.4],
        ],
        8,
      ),
    );
    m.part('cork', o.cork, (t) =>
      lathe(
        t,
        [
          [r * 0.24, h * 0.93],
          [r * 0.3, h],
          [0, h],
        ],
        6,
      ),
    );
  },
});

/** A bolt standing on its thread, a nut run part of the way up it. */
export const giantBolt = piece({
  id: 'fac_giant_bolt',
  name: 'Giant bolt',
  shelf: 'industry',
  sits: 'ground',
  params: {
    r: size('Radius', 1.25, 0.5, 4),
    h: size('Height', 10, 2, 30),
    nut: size('Nut at', 2.5, 0, 28),
    threads: count('Threads', 6, 0, 14),
    skin: pick('Colour', ['metal', 'trim', 'accent', 'sign', 'awning'], 'metal'),
    second: pick('Nut', ['accent', 'metal', 'sign', 'awning', 'trim'], 'accent'),
  },
  build(o, m) {
    const { r, h } = o;
    const head = Math.min(r * 1.25, h * 0.3);
    const neck = h - head;
    m.part('bolt_shank', o.skin, (t) =>
      lathe(
        t,
        [
          [r, 0],
          [r, neck],
        ],
        8,
      ),
    );
    m.part('bolt_head', o.skin, (t) =>
      lathe(
        t,
        [
          [r * 0.75, neck],
          [r * 1.55, neck],
          [r * 1.65, neck + head * 0.16],
          [r * 1.65, neck + head * 0.78],
          [r * 1.3, h],
          [0, h],
        ],
        6,
      ),
    );
    const deep = Math.min(r * 1.05, neck * 0.4);
    const at = Math.min(o.nut, neck - deep - 0.05);
    m.part('bolt_nut', o.second, (t) =>
      lathe(
        t,
        [
          [r * 0.86, at],
          [r * 1.5, at],
          [r * 1.62, at + deep * 0.16],
          [r * 1.62, at + deep * 0.84],
          [r * 1.5, at + deep],
          [r * 0.86, at + deep],
        ],
        6,
        0,
        0,
        0,
      ),
    );
    // Threads above the nut, a ridge each.
    const from = at + deep + 0.15;
    const run = Math.min(neck - from, h * 0.55) / Math.max(1, o.threads);
    if (run > 0.12)
      for (let k = 0; k < o.threads; k++)
        m.part('bolt_thread', o.skin, (t) => {
          const y = from + k * run;
          lathe(
            t,
            [
              [r, y],
              [r + Math.min(0.16, r * 0.14), y + run * 0.32],
              [r, y + run * 0.64],
            ],
            8,
          );
        });
  },
  host(o) {
    // The ground, and the shank its head sits on.
    const t: Tris = [];
    const [r, h] = [o.r as number, o.h as number];
    const neck = h - Math.min(r * 1.25, h * 0.3) + 0.05;
    box(t, -99, 99, -2, 0, -99, 99);
    lathe(
      t,
      [
        [0, 0],
        [r, 0],
        [r, neck],
        [0, neck],
      ],
      8,
    );
    return t;
  },
});

/** A round saw as big as a mill wheel, its teeth all leaning one way. */
export const sawBlade = piece({
  id: 'fac_saw_blade',
  name: 'Giant saw blade',
  shelf: 'industry',
  sits: 'top',
  params: {
    r: size('Radius', 3, 1, 8),
    teeth: count('Teeth', 14, 8, 24),
    up: size('Middle above its foot', 1.5, 0, 9),
    skin: pick('Colour', ['metal', 'trim', 'accent'], 'metal'),
    hub: pick('Middle', ['accent', 'sign', 'awning', 'trim'], 'accent'),
  },
  build(o, m) {
    const line: P2[] = [];
    for (let k = 0; k < o.teeth; k++)
      for (const [f, d] of [
        [0, 0.84],
        [0.14, 1],
      ] as const) {
        const [c, s] = cosSin(((k + f) * 4) / o.teeth);
        line.push([c * o.r * d, s * o.r * d + o.up]);
      }
    m.part('saw_blade', o.skin, (t) => prismZ(t, line, -0.14, 0.14));
    for (const e of [-1, 1])
      m.part('saw_hub', o.hub, (t) => {
        const one: P2[] = [
          [o.r * 0.34, 0],
          [o.r * 0.28, 0.24],
          [0, 0.3],
        ];
        const up: Tris = [];
        lathe(up, one, 8);
        const flat: Tris = [];
        laid(flat, up, 'z', [0, 0, 0]);
        // The one at the front is the one at the back, turned half round.
        for (let i = 0; i < flat.length; i += 3)
          t.push(flat[i]! * e, flat[i + 1]! + o.up, flat[i + 2]! * e + e * 0.14);
      });
  },
});

/** Logs in a pile, their pale ends to the road. */
export const logPile = piece({
  id: 'fac_log_pile',
  name: 'Pile of logs',
  shelf: 'industry',
  sits: 'ground',
  params: {
    n: count('Along the ground', 4, 1, 8),
    tiers: count('Layers', 3, 1, 5),
    r: size('Radius', 0.5, 0.25, 1.5, 0.05),
    l: size('Length', 5, 1.5, 12),
    skin: pick('Bark', ['wood', 'accent', 'roof'], 'wood'),
    ends: pick('Ends', ['trim', 'wall_alt', 'sign', 'wall'], 'wall_alt'),
  },
  build(o, m) {
    const R = o.r / cos(Math.PI / 6);
    for (let j = 0; j < Math.min(o.tiers, o.n); j++)
      for (let i = 0; i < o.n - j; i++) {
        const at: V3 = [(i - (o.n - j - 1) / 2) * o.r * 2.04, R + j * R * 1.52, 0];
        // Each log lies a little out of line with its neighbour.
        const by = ((i * 2 + j) % 3) * 0.13 - 0.13;
        const [z0, z1] = [-o.l / 2 + by + 0.13, o.l / 2 + by - 0.13];
        m.part('log', o.skin, (t) =>
          spun(
            t,
            'z',
            [
              [o.r, z0],
              [o.r, z1],
            ],
            6,
            at,
          ),
        );
        m.part('log_end', o.ends, (t) => {
          for (const [z, s] of [
            [z0, -1],
            [z1, 1],
          ] as const)
            cap(
              t,
              ngon(6, o.r).map(([x, y]) => [x + at[0], y + at[1], z] as V3),
              [0, 0, s],
            );
        });
      }
  },
});

/** Sawn planks, stacked with air between the layers. */
export const plankStack = piece({
  id: 'fac_plank_stack',
  name: 'Stack of planks',
  shelf: 'industry',
  sits: 'ground',
  params: {
    w: size('Length', 4, 1, 12),
    d: size('Depth', 1.75, 0.5, 6),
    n: count('Layers', 4, 1, 8),
    thick: size('Each as thick as', 0.35, 0.2, 1, 0.05),
    skin: pick('Colour', ['wood', 'wall_alt', 'sign', 'trim', 'accent'], 'wood'),
  },
  build(o, m) {
    const step = o.thick + 0.14;
    for (let k = 0; k < o.n; k++)
      m.part('planks', o.skin, (t) => {
        const by = k % 2 ? 0.08 : 0;
        const y = k * step + 0.1;
        box(t, -o.w / 2 + by, o.w / 2 - by, y, y + o.thick, -o.d / 2, o.d / 2);
      });
    for (const s of [-1, 1])
      m.part('bearer', 'metal', (t) =>
        box(t, s * o.w * 0.32 - 0.1, s * o.w * 0.32 + 0.1, 0, o.n * step - 0.1, -o.d * 0.42, o.d * 0.42, [
          'y-',
          'y+',
        ]),
      );
  },
  host(o) {
    const t: Tris = [];
    const step = (o.thick as number) + 0.14;
    box(t, -99, 99, -2, 0, -99, 99);
    box(
      t,
      -(o.w as number) / 2,
      (o.w as number) / 2,
      (o.n as number) * step - 0.2,
      (o.n as number) * step,
      -9,
      9,
    );
    return t;
  },
});

/** A coat button as big as a rose window; its four holes are windows and light up. */
export const giantButton = piece({
  id: 'fac_giant_button',
  name: 'Giant button',
  shelf: 'windows',
  sits: 'wall',
  params: {
    r: size('Radius', 1.5, 0.5, 5),
    skin: pick('Colour', ['sign', 'awning', 'accent', 'trim', 'metal', 'wood'], 'sign'),
    stitch: pick('Thread', ['none', 'trim', 'accent', 'metal'], 'none'),
  },
  build(o, m) {
    const { r } = o;
    const n = 12;
    const ring = (by: number, z: number): V3[] => ngon(n, by).map(([x, y]) => [x, y, z] as V3);
    const out = Math.max(0.24, r * 0.2);
    const round = (t: Tris, rings: [number, number][]) => {
      for (let j = 0; j + 1 < rings.length; j++) {
        const [a, b] = [ring(...rings[j]!), ring(...rings[j + 1]!)];
        for (let i = 0; i < n; i++) {
          const k = (i + 1) % n;
          quad(t, a[i]!, a[k]!, b[k]!, b[i]!);
        }
      }
    };
    // Its bevel and its face are all the skyline draws; the side and the raised rim show from nearer.
    m.part('button', o.skin, (t) => {
      round(t, [
        [r, -out * 0.6],
        [r * 0.9, -out],
      ]);
      cap(t, ring(r * 0.92, -out * 0.55), [0, 0, -1]);
    });
    m.part(FINE, o.skin, (t) => {
      round(t, [
        [r, 0],
        [r, -out * 0.6],
      ]);
      round(t, [
        [r * 0.9, -out],
        [r * 0.76, -out],
        [r * 0.68, -out * 0.55],
      ]);
    });
    const z = out * 0.55 + 0.05;
    const h = r * 0.24;
    for (const sx of [-1, 1])
      for (const sy of [-1, 1])
        m.in('window', () =>
          m.part('window_glass', 'glass', (t) =>
            cap(
              t,
              ngon(6, r * 0.15).map(([x, y]) => [x + sx * h, y + sy * h, -z] as V3),
              [0, 0, -1],
            ),
          ),
        );
    if (o.stitch === 'none') return;
    m.part('stitch', o.stitch, (t) => {
      for (const s of [-1, 1]) {
        const b = r * 0.05;
        const p = (u: number, v: number): V3 => [u, v, -z - 0.05];
        quad(t, p(h + b, s * h - b), p(-h + b, -s * h - b), p(-h - b, -s * h + b), p(h - b, s * h + b));
      }
    });
  },
  host(o) {
    // The wall, and the button itself: its face runs on under its raised rim.
    const t: Tris = [];
    box(t, -99, 99, -99, 199, 0, 2);
    const r = o.r as number;
    const out = Math.max(0.24, r * 0.2);
    spun(
      t,
      'z',
      [
        [0, -out],
        [r * 0.9, -out],
        [r, -out * 0.6],
        [r, 0],
        [0, 0],
      ],
      12,
    );
    return t;
  },
});

/** Big buttons lying one on another, the top one's four holes showing. */
export const buttonPile = piece({
  id: 'fac_button_pile',
  name: 'Pile of buttons',
  shelf: 'industry',
  sits: 'top',
  params: {
    r: size('Radius', 1.25, 0.5, 5),
    n: count('How many', 3, 1, 5),
    skin: pick('Top one', ['sign', 'awning', 'accent', 'trim', 'metal', 'wood'], 'sign'),
    second: pick('Every other one', ['awning', 'sign', 'accent', 'trim', 'metal', 'wood'], 'awning'),
  },
  build(o, m) {
    const { r, n } = o;
    const h = Math.max(0.3, r * 0.26);
    for (let k = 0; k < n; k++) {
      // Not quite one above another, as a child leaves them.
      const [c, s] = cosSin(k * 1.3 + 0.4);
      const [x, z] = k ? [c * r * 0.14, s * r * 0.14] : [0, 0];
      const y = k * h;
      const last = k === n - 1;
      m.part('button', (n - 1 - k) % 2 ? o.second : o.skin, (t) =>
        lathe(
          t,
          [
            ...(k ? ([[0, y]] as P2[]) : []),
            [r * 0.92, y],
            [r, y + h * 0.4],
            [r * 0.9, y + h],
            ...(last
              ? ([
                  [r * 0.74, y + h],
                  [r * 0.66, y + h * 0.6],
                  [0, y + h * 0.6],
                ] as P2[])
              : ([[0, y + h]] as P2[])),
          ],
          10,
          x,
          z,
        ),
      );
      if (last)
        m.part('button_hole', 'metal', (t) => {
          for (const sx of [-1, 1])
            for (const sz of [-1, 1])
              cap(
                t,
                ngon(6, r * 0.14).map(
                  ([u, v]) => [x + u + sx * r * 0.24, y + h * 0.6 + 0.05, z + v + sz * r * 0.24] as V3,
                ),
                [0, 1, 0],
              );
        });
    }
  },
});

/** A pencil standing on its end, newly sharpened. */
export const giantPencil = piece({
  id: 'fac_giant_pencil',
  name: 'Giant pencil',
  shelf: 'industry',
  sits: 'ground',
  params: {
    r: size('Radius', 0.5, 0.25, 3),
    h: size('Height', 7, 1.5, 24),
    rubber: yes('Rubber at the foot', true),
    skin: pick('Colour', ['sign', 'awning', 'accent', 'roof', 'wall', 'wall_alt', 'metal'], 'sign'),
    lead: pick('Lead', ['same', 'metal', 'accent', 'awning'], 'same'),
  },
  build(o, m) {
    const { r, h } = o;
    const point = Math.min(r * 3.4, h * 0.42);
    const y1 = h - point;
    const y0 = o.rubber ? Math.min(r * 2, y1 * 0.3) : 0;
    // The paint and the point: one part each, both long enough to be seen from far off.
    m.part('pencil', o.skin, (t) =>
      lathe(
        t,
        [
          [r, y0],
          [r, y1],
        ],
        6,
      ),
    );
    m.part('pencil_wood', 'wood', (t) =>
      lathe(
        t,
        [
          [r, y1],
          [r * 0.3, h - point * 0.3],
          [0, h - point * 0.3],
        ],
        6,
      ),
    );
    m.part('pencil_lead', o.lead === 'same' ? o.skin : o.lead, (t) =>
      lathe(
        t,
        [
          [r * 0.33, h - point * 0.33],
          [0, h],
        ],
        6,
      ),
    );
    if (!y0) return;
    m.part('pencil_rubber', 'awning', (t) =>
      lathe(
        t,
        [
          [r, 0],
          [r, y0 * 0.5],
        ],
        6,
      ),
    );
    m.part('pencil_band', 'metal', (t) =>
      lathe(
        t,
        [
          [r, y0 * 0.5],
          [r + 0.07, y0 * 0.55],
          [r + 0.07, y0 * 0.95],
          [r, y0],
        ],
        6,
      ),
    );
  },
});

/** A jar of jam: a cloth over its lid, a label with the fruit on it. */
export const jamJar = piece({
  id: 'fac_jam_jar',
  name: 'Giant jam jar',
  shelf: 'industry',
  sits: 'ground',
  params: {
    r: size('Radius', 1.5, 0.5, 5),
    h: size('Height', 4.25, 1, 14),
    jam: pick('Jam', SKINS, 'awning'),
    cloth: pick('Cloth', ['trim', 'awning', 'sign', 'accent', 'roof'], 'trim'),
    label: yes('Label', true),
  },
  build(o, m) {
    const { r, h } = o;
    // The jar's straight side and its lid are parts of their own: the skyline draws those two alone.
    m.part('jar', o.jam, (t) =>
      lathe(
        t,
        [
          [r, h * 0.07],
          [r, h * 0.66],
        ],
        8,
      ),
    );
    m.part('jar_foot', o.jam, (t) =>
      lathe(
        t,
        [
          [r * 0.9, 0],
          [r, h * 0.07],
        ],
        8,
      ),
    );
    m.part('jar_neck', o.jam, (t) =>
      lathe(
        t,
        [
          [r, h * 0.66],
          [r * 0.74, h * 0.79],
        ],
        8,
      ),
    );
    m.part('jar_cloth', o.cloth, (t) =>
      lathe(
        t,
        [
          [r * 0.94, h * 0.72],
          [r * 0.8, h * 0.92],
          [0, h],
        ],
        8,
      ),
    );
    m.part('jar_string', 'accent', (t) => ringInto(t, r * 0.85, h * 0.85, h * 0.05, 0.07, 8));
    if (!o.label) return;
    // The jar's front is a flat, a little wider than this.
    const [x, y0, y1] = [r * 0.36, h * 0.2, h * 0.56];
    m.part('jar_label', 'trim', (t) => box(t, -x, x, y0, y1, -r - 0.07, -r, ['z+']));
    m.part('jar_fruit', o.jam, (t) =>
      cap(
        t,
        ngon(8, Math.min(x * 0.62, (y1 - y0) * 0.32)).map(
          ([a, b]) => [a, b + (y0 + y1) / 2 - h * 0.02, -r - 0.12] as V3,
        ),
        [0, 0, -1],
      ),
    );
    m.part('jar_leaf', 'hedge', (t) => {
      const y = (y0 + y1) / 2 + Math.min(x * 0.62, (y1 - y0) * 0.32) - h * 0.02;
      const a = x * 0.4;
      tri(t, [a, y + a * 0.8, -r - 0.13], [0, y - a * 0.3, -r - 0.13], [-a * 0.2, y + a * 0.5, -r - 0.13]);
    });
  },
  host(o) {
    // The ground, and the neck of the jar under its cloth.
    const t: Tris = [];
    const [r, h] = [o.r as number, o.h as number];
    box(t, -99, 99, -2, 0, -99, 99);
    lathe(
      t,
      [
        [0, h * 0.5],
        [r * 0.74, h * 0.5],
        [r * 0.74, h * 0.9],
        [0, h * 0.9],
      ],
      8,
    );
    return t;
  },
});

/** An open vat of paint, some of it down the side. */
export const paintVat = piece({
  id: 'fac_paint_vat',
  name: 'Vat of paint',
  shelf: 'industry',
  sits: 'ground',
  params: {
    r: size('Radius', 1.5, 0.5, 6),
    h: size('Height', 3, 0.75, 14),
    sides: count('Sides', 12, 8, 16),
    paint: pick('Paint', SKINS, 'awning'),
    skin: pick('Vat', ['metal', 'trim', 'wood', 'wall_alt', 'accent'], 'trim'),
    drips: count('Drips', 3, 0, 6),
  },
  build(o, m) {
    const { r, h } = o;
    const lip = Math.min(0.22, r * 0.2);
    // By fours, so that a flat looks each way.
    const n = Math.round(o.sides / 4) * 4;
    m.part('vat', o.skin, (t) =>
      lathe(
        t,
        [
          [r, 0],
          [r, h],
        ],
        n,
      ),
    );
    m.part('vat_rim', o.skin, (t) =>
      lathe(
        t,
        [
          [r, h],
          [r - lip, h],
        ],
        n,
      ),
    );
    // Fuller than full: the paint stands a hand above its rim's inside.
    m.part('paint', o.paint, (t) =>
      cap(
        t,
        ngon(n, r - lip * 0.6).map(([x, z]) => [x, h + 0.05, z] as V3),
        [0, 1, 0],
      ),
    );
    const flat = 2 * r * tan(Math.PI / n);
    if (!o.drips) return;
    m.part('paint_drip', o.paint, (t) => {
      const step = (flat * 0.92) / o.drips;
      for (let k = 0; k < o.drips; k++) {
        const x = -flat * 0.46 + step * k;
        const y = h + 0.06 - Math.min(h * 0.8, r * [0.62, 1.05, 0.45, 0.85, 0.55, 0.95][k]!);
        const z = -r - 0.06;
        const yb = y + step * 0.4;
        const top = h + 0.06;
        quad(t, [x + step, yb, z], [x, yb, z], [x, top, z], [x + step, top, z]);
        tri(t, [x + step, yb, z], [x + step / 2, y, z], [x, yb, z]);
        quad(t, [x, top, -r + lip], [x + step, top, -r + lip], [x + step, top, z], [x, top, z]);
      }
    });
  },
});

/** A teddy bear sitting up, as tall as a house: arms out, a bow at its neck. */
export const giantTeddy = piece({
  id: 'fac_giant_teddy',
  name: 'Giant teddy bear',
  shelf: 'industry',
  sits: 'top',
  params: {
    s: size('Height', 8, 2, 20),
    skin: pick('Fur', ['wood', 'accent', 'sign', 'awning', 'trim', 'wall_alt'], 'wood'),
    pale: pick('Paws and nose', ['trim', 'wall_alt', 'sign', 'wood'], 'trim'),
    bow: pick('Bow', ['awning', 'sign', 'accent'], 'awning'),
  },
  build(o, m) {
    const s = o.s;
    const egg = (name: string, skin: Role, at: V3, r: V3, n = 6, k = 4) =>
      m.part(name, skin, (t) => ball(t, at.map((v) => v * s) as V3, r.map((v) => v * s) as V3, n, k));
    // Its eyes and its nose are sewn on: flat buttons, dark whichever way the sun stands.
    const button = (x: number, y: number, r: number, z: number) =>
      m.part('teddy_eye', 'metal', (t) =>
        spun(
          t,
          'z',
          [
            [0, z * s],
            [r * s, z * s],
            [r * s, (z + 0.07) * s],
            [0, (z + 0.07) * s],
          ],
          6,
          [x * s, y * s, 0],
        ),
      );
    egg('teddy', o.skin, [0, 0.29, 0.02], [0.24, 0.29, 0.21], 8, 4);
    egg('teddy', o.skin, [0, 0.72, 0], [0.245, 0.22, 0.2], 8, 4);
    for (const e of [-1, 1]) {
      egg('teddy_ear', o.skin, [e * 0.19, 0.9, 0.02], [0.09, 0.095, 0.05], 6, 3);
      egg('teddy_paw', o.pale, [e * 0.19, 0.9, -0.012], [0.05, 0.055, 0.036], 6, 2);
      egg('teddy_arm', o.skin, [e * 0.27, 0.4, -0.1], [0.085, 0.16, 0.1]);
      egg('teddy_leg', o.skin, [e * 0.17, 0.105, -0.24], [0.105, 0.105, 0.2]);
      egg('teddy_paw', o.pale, [e * 0.17, 0.105, -0.41], [0.07, 0.07, 0.045], 6, 2);
      button(e * 0.09, 0.79, 0.031, -0.196);
    }
    egg('teddy_paw', o.pale, [0, 0.665, -0.185], [0.11, 0.08, 0.075]);
    button(0, 0.7, 0.036, -0.268);
    m.part('teddy_bow', o.bow, (t) => {
      for (const e of [-1, 1]) {
        const p: P2[] = [
          [e * 0.01 * s, 0.505 * s],
          [e * 0.13 * s, 0.445 * s],
          [e * 0.13 * s, 0.565 * s],
        ];
        prismZ(t, p, -0.235 * s, -0.17 * s);
      }
      box(t, -0.03 * s, 0.03 * s, 0.475 * s, 0.535 * s, -0.255 * s, -0.17 * s);
    });
  },
});

/** An open umbrella on its stick, striped, its edge scalloped between the ribs. */
export const giantUmbrella = piece({
  id: 'fac_giant_umbrella',
  name: 'Giant umbrella',
  shelf: 'industry',
  sits: 'top',
  params: {
    r: size('Radius', 4, 1, 10),
    h: size('Stick up to the edge', 3, 0, 16),
    skin: pick('Colour', ['awning', 'sign', 'accent'], 'awning'),
    second: pick('Every other panel', ['trim', 'awning', 'sign', 'accent'], 'trim'),
    stick: pick('Stick', ['wood', 'metal', 'trim', 'accent'], 'wood'),
  },
  build(o, m) {
    const { r, h } = o;
    const n = 8;
    const rib = (k: number, by: number, y: number): V3 => {
      const [c, s] = cosSin(((k + 0.5) * 4) / n);
      return [c * by, y, -s * by];
    };
    // Each colour with its own share of the lining, seen from the street.
    for (const odd of [0, 1])
      m.part('umbrella', odd ? o.second : o.skin, (t) => {
        const [tip, low]: V3[] = [
          [0, h + r * 0.44, 0],
          [0, h + r * 0.36 - 0.12, 0],
        ];
        for (let k = odd; k < n; k += 2) {
          const [a, b] = [rib(k, r, h), rib(k + 1, r, h)];
          const c = rib(k + 0.5, r * 0.84, h + r * 0.07);
          const [a1, b1] = [rib(k, r * 0.7, h + r * 0.27), rib(k + 1, r * 0.7, h + r * 0.27)];
          tri(t, a, c, a1);
          tri(t, c, b1, a1);
          tri(t, c, b, b1);
          tri(t, a1, b1, tip!);
          tri(t, c, a, low!);
          tri(t, b, c, low!);
        }
      });
    m.part('umbrella_stick', o.stick, (t) => {
      const w = Math.max(0.1, r * 0.035);
      if (h > 0) box(t, -w, w, 0, h + r * 0.34, -w, w, ['y-', 'y+']);
      lathe(
        t,
        [
          [0, h + r * 0.42],
          [w * 1.3, h + r * 0.42],
          [w * 0.8, h + r * 0.6],
          [0, h + r * 0.62],
        ],
        6,
      );
    });
  },
  host(o) {
    // The stick's top is up inside the cloth.
    const t: Tris = [];
    const [r, h] = [o.r as number, o.h as number];
    box(t, -99, 99, -2, 0, -99, 99);
    lathe(
      t,
      [
        [0, h],
        [r * 0.4, h + r * 0.2],
        [r * 0.2, h + r * 0.42],
        [0, h + r * 0.44],
      ],
      8,
    );
    return t;
  },
});

/** A drum: a painted shell laced in zigzag between two rims, a pale skin, and its sticks lying across it. */
export const giantDrum = piece({
  id: 'fac_giant_drum',
  name: 'Giant drum',
  shelf: 'walls',
  sits: 'ground',
  params: {
    r: size('Radius to its flats', 6, 1, 12),
    h: size('Height', 6, 1, 16),
    sides: count('Sides', 16, 8, 24),
    laces: count('Laces a side', 2, 0, 4),
    sticks: yes('Sticks', true),
    skin: pick('Shell', ['wall', 'wall_alt', 'awning', 'accent', 'sign'], 'wall'),
    rim: pick('Rims', ['sign', 'trim', 'accent', 'awning', 'metal', 'wood'], 'sign'),
  },
  build(o, m) {
    const { r, h, sides: n } = o;
    const lip = Math.min(0.7, h * 0.14);
    m.part(o.skin === 'wall_alt' ? 'wall_alt' : 'wall', o.skin, (t) =>
      lathe(
        t,
        [
          [r, 0],
          [r, h - lip + 0.1],
        ],
        n,
      ),
    );
    m.part('drum_head', 'trim', (t) =>
      cap(
        t,
        ngon(n, r - 0.2).map(([x, z]) => [x, h - 0.12, z] as V3),
        [0, 1, 0],
      ),
    );
    const w = r * tan(Math.PI / n);
    m.part('drum_rim', o.rim, (t) =>
      lathe(
        t,
        [
          [r + 0.2, 0],
          [r + 0.2, lip - 0.08],
          [r, lip],
        ],
        n,
      ),
    );
    m.part('drum_rim', o.rim, (t) =>
      lathe(
        t,
        [
          [r, h - lip],
          [r + 0.2, h - lip + 0.08],
          [r + 0.2, h],
          [r - 0.25, h],
        ],
        n,
      ),
    );
    if (o.laces)
      m.part('drum_lace', 'trim', (t) => {
        const [y0, y1] = [lip, h - lip];
        const b = Math.min(0.13, w * 0.1);
        const each = (2 * w) / o.laces;
        for (let k = 0; k < n; k++) {
          const [c, s] = cosSin((k * 4) / n);
          const at = (u: number, y: number, by = 0.05): V3 => [c * (r + by) - s * u, y, s * (r + by) + c * u];
          for (let i = 0; i < o.laces; i++) {
            const [a, z] = [-w + i * each, -w + (i + 1) * each];
            const top = (a + z) / 2;
            quad(t, at(a + b, y0), at(a - b, y0), at(top - b, y1), at(top + b, y1));
            quad(t, at(z + b, y0, 0.08), at(z - b, y0, 0.08), at(top - b, y1, 0.08), at(top + b, y1, 0.08));
          }
        }
      });
    if (!o.sticks) return;
    for (const [turn, up] of [
      [1, 0],
      [7, 1],
    ] as const)
      m.at({ at: [0, h - 0.18, 0], turn }, () => {
        const k = r * 0.055;
        const y = k * (1 + up * 2);
        m.part('drum_stick', 'wood', (t) =>
          spun(
            t,
            'z',
            [
              [0, -r * 0.62],
              [k * 0.6, -r * 0.62],
              [k, r * 0.95],
              [0, r * 0.95],
            ],
            6,
            [0, y, 0],
          ),
        );
        m.part('drum_stick', 'wood', (t) => ball(t, [0, y, -r * 0.66], [k * 1.9, k * 1.9, k * 2.5], 6, 4));
      });
  },
});

/** A kitchen chair for a giant, standing in the yard. */
export const giantChair = piece({
  id: 'fac_giant_chair',
  name: 'Giant chair',
  shelf: 'industry',
  sits: 'ground',
  params: {
    w: size('Width', 4, 1, 9),
    h: size('Height', 9, 2, 20),
    slats: count('Slats', 3, 1, 5),
    skin: pick('Colour', ['accent', 'awning', 'sign', 'wood', 'trim'], 'accent'),
    seat: pick('Cushion', ['none', 'awning', 'sign', 'trim', 'accent'], 'awning'),
  },
  build(o, m) {
    const x = o.w / 2;
    const b = Math.min(0.3, o.w * 0.08);
    const seat = o.h * 0.47;
    for (const s of [-1, 1]) {
      const c = s * (x - b);
      m.part('chair_leg', o.skin, (t) => box(t, c - b, c + b, 0, seat, -x, -x + 2 * b, ['y-', 'y+']));
      // The back legs run on up to make the back, leaning a little.
      m.part('chair_leg', o.skin, (t) => {
        const p: P2[] = [
          [x - 2 * b, 0],
          [x, 0],
          [x, seat],
          [x + o.h * 0.05, o.h],
          [x + o.h * 0.05 - 1.6 * b, o.h],
          [x - 2 * b, seat],
        ];
        prismX(t, p, c - b, c + b, { skip: ([, a], [, z]) => a === 0 && z === 0 });
      });
      m.part('chair_rail', o.skin, (t) =>
        box(t, c - b * 0.6, c + b * 0.6, seat * 0.38, seat * 0.38 + b * 1.4, -x + 2 * b, x - 2 * b, [
          'z-',
          'z+',
        ]),
      );
    }
    m.part('chair_seat', o.skin, (t) => box(t, -x - 0.1, x + 0.1, seat, seat + b * 1.5, -x - 0.15, x + 0.05));
    if (o.seat !== 'none')
      m.part('chair_cushion', o.seat, (t) => {
        const y = seat + b * 1.5;
        const line = softRect(o.w * 0.9, o.w * 0.84, o.w * 0.14, 1);
        prismY(
          t,
          line.map(([a, z]) => [a, z - b * 0.7] as P2),
          y,
          y + b * 1.3,
          { open: 'start' },
        );
      });
    const y0 = seat + b * 4;
    const step = (o.h - y0) / o.slats;
    for (let k = 0; k < o.slats; k++)
      m.part('chair_slat', o.skin, (t) => {
        const [a, z] = [y0 + k * step, y0 + k * step + step * 0.62];
        const lean = (y: number) => x - b + (o.h * 0.05 * (y - seat)) / (o.h - seat);
        const p: P2[] = [
          [lean(a) - b * 0.55, a],
          [lean(a) + b * 0.45, a],
          [lean(z) + b * 0.45, z],
          [lean(z) - b * 0.55, z],
        ];
        prismX(t, p, -x + 2 * b, x - 2 * b, { open: 'both' });
      });
  },
});

/** A fountain of chocolate, falling from bowl to bowl. */
export const chocolateFountain = piece({
  id: 'fac_chocolate_fountain',
  name: 'Chocolate fountain',
  shelf: 'industry',
  sits: 'top',
  params: {
    r: size('Radius', 3.5, 1, 8),
    h: size('Height', 7, 2, 16),
    tiers: count('Tiers', 3, 1, 4),
    bowl: pick('Bowl', ['trim', 'metal', 'sign', 'awning', 'accent'], 'trim'),
    flow: pick('Chocolate', ['wood', 'accent', 'trim', 'awning', 'sign'], 'wood'),
  },
  build(o, m) {
    const { r, h } = o;
    const n = 12;
    const deep = Math.min(1.25, h * 0.18);
    m.part('fountain_bowl', o.bowl, (t) =>
      lathe(
        t,
        [
          [r * 0.8, 0],
          [r, deep * 0.55],
          [r, deep],
        ],
        n,
      ),
    );
    m.part('fountain_rim', o.bowl, (t) =>
      lathe(
        t,
        [
          [r, deep],
          [r - 0.3, deep],
        ],
        n,
      ),
    );
    m.part('fountain_pool', o.flow, (t) =>
      cap(
        t,
        ngon(n, r - 0.1).map(([x, z]) => [x, deep - 0.12, z] as V3),
        [0, 1, 0],
      ),
    );
    const step = (h - deep) / o.tiers;
    for (let k = 0; k < o.tiers; k++) {
      const R = r * (0.74 - k * (0.52 / o.tiers));
      const [y, top] = [deep - 0.2 + k * step - (k ? step * 0.12 : 0), deep + (k + 1) * step];
      // Each tier a skirt of chocolate over a pale foot, its top a low dome.
      m.part('fountain_foot', o.bowl, (t) =>
        lathe(
          t,
          [
            [R * 0.42, y],
            [R * 0.34, top - step * 0.45],
          ],
          8,
        ),
      );
      m.part('fountain_flow', o.flow, (t) =>
        lathe(
          t,
          [
            [0, top - step * 0.5],
            [R, top - step * 0.95],
            [R * 0.88, top - step * 0.2],
            [0, top],
          ],
          n,
        ),
      );
      m.part(FINE, o.bowl, (t) => ringInto(t, R * 0.88, top - step * 0.32, step * 0.14, 0.14, n));
    }
  },
  host(o) {
    // The pool, and the skirts the feet run up into.
    const t: Tris = [];
    const [r, h, n] = [o.r as number, o.h as number, o.tiers as number];
    box(t, -99, 99, -2, 0, -99, 99);
    const deep = Math.min(1.25, h * 0.18);
    lathe(
      t,
      [
        [0, 0],
        [r * 0.8, 0],
        [r * 0.8, deep - 0.2],
        [0, deep - 0.2],
      ],
      12,
    );
    const step = (h - deep) / n;
    for (let k = 0; k < n; k++) {
      const R = r * (0.74 - k * (0.52 / n));
      const top = deep + (k + 1) * step;
      lathe(
        t,
        [
          [0, top - step * 0.5],
          [R, top - step * 0.95],
          [R * 0.88, top - step * 0.2],
          [0, top],
        ],
        12,
      );
    }
    return t;
  },
});

/** A great wedge of cheese, point to the road, its cut faces at half a right angle to it. */
export const cheeseWedge = piece({
  id: 'fac_cheese_wedge',
  name: 'Wedge of cheese',
  shelf: 'walls',
  sits: 'ground',
  params: {
    l: size('Cut faces', 13, 3, 24),
    h: size('Height', 6.5, 1, 14),
    tip: size('Blunt tip', 3, 0.5, 8),
    holes: yes('Holes on top', true),
    skin: pick('Cheese', ['wall', 'sign', 'accent', 'awning', 'wall_alt'], 'wall'),
    hole: pick('Holes', ['accent', 'wall_alt', 'metal', 'wood'], 'accent'),
    rind: pick('Rind', ['awning', 'accent', 'trim', 'roof', 'wood'], 'awning'),
  },
  build(o, m) {
    const x0 = o.tip / 2;
    const run = o.l * Math.SQRT1_2;
    const R = o.l + o.tip * Math.SQRT1_2;
    const deep = R - x0;
    const z0 = -deep / 2;
    const back = arc(R, 0.5, 1.5, 5, 0, z0 - x0);
    const line: P2[] = [[-x0, z0], [x0, z0], ...back];
    const rim = 0.45;
    const inside = back.map(([x, z]) => [x * (1 - rim / R), z0 - x0 + (z - z0 + x0) * (1 - rim / R)] as P2);
    // The far end of each cut face is an end of the rind.
    const far = (p: P2) => p[1] > z0 + run - 0.01;
    m.part(o.skin === 'wall_alt' ? 'wall_alt' : 'wall', o.skin, (t) =>
      prismY(t, line, 0, o.h, { skip: (a, b) => far(a) && far(b) }),
    );
    m.part('rind', o.rind, (t) =>
      prismY(t, [...back, ...inside.reverse()], 0, o.h + 0.16, { open: 'start' }),
    );
    if (!o.holes) return;
    const spots: [number, number, number][] = [
      [0.02, 0.24, 0.05],
      [-0.2, 0.52, 0.085],
      [0.17, 0.5, 0.06],
      [0.42, 0.7, 0.075],
      [-0.03, 0.78, 0.07],
      [-0.45, 0.76, 0.055],
    ];
    m.part('cheese_hole', o.hole, (t) => {
      for (const [x, z, r] of spots)
        cap(
          t,
          ngon(8, r * o.l).map(([a, b]) => [x * deep + a, o.h + 0.06, z0 + z * deep + b] as V3),
          [0, 1, 0],
        );
    });
  },
});

/** A rolling pin, lying in two chocks. */
export const rollingPin = piece({
  id: 'fac_rolling_pin',
  name: 'Giant rolling pin',
  shelf: 'industry',
  sits: 'top',
  params: {
    l: size('Length', 14, 3, 30),
    r: size('Radius', 1.5, 0.5, 5),
    skin: pick('Colour', ['wood', 'trim', 'accent', 'sign'], 'wood'),
    grip: pick('Handles', ['accent', 'awning', 'sign', 'trim', 'wood'], 'awning'),
  },
  build(o, m) {
    const { l, r } = o;
    const [y, x] = [r + 0.35, l * 0.33];
    const lie = (name: string, skin: Role, line: P2[], n: number) =>
      m.part(name, skin, (t) => spun(t, 'x', line, n, [0, y, 0]));
    lie(
      'rolling_pin',
      o.skin,
      [
        [0, -x],
        [r * 0.9, -x],
        [r, -x + r * 0.16],
        [r, x - r * 0.16],
        [r * 0.9, x],
        [0, x],
      ],
      10,
    );
    // Each handle narrows to a neck, then swells to a knob.
    for (const s of [-1, 1]) {
      const line: P2[] = [
        [r * 0.3, x],
        [r * 0.26, x + (l / 2 - x) * 0.2],
        [r * 0.46, x + (l / 2 - x) * 0.5],
        [r * 0.44, l / 2 - r * 0.12],
        [0, l / 2],
      ];
      const way = s > 0 ? line : line.map(([a, b]) => [a, -b] as P2).reverse();
      lie('pin_handle', o.grip, way, 8);
    }
    for (const s of [-1, 1])
      m.part(FINE, 'trim', (t) =>
        prismX(
          t,
          [
            [-r * 0.9, 0],
            [r * 0.9, 0],
            [r * 0.62, r * 0.62],
            [-r * 0.62, r * 0.62],
          ],
          s * x * 0.6 - 0.25,
          s * x * 0.6 + 0.25,
          { skip: ([, a], [, b]) => a === 0 && b === 0 },
        ),
      );
  },
});

/** A clock lying on its back on a flat roof, for whoever looks down. */
export const roofClock = piece({
  id: 'fac_roof_clock',
  name: 'Clock on the roof',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    r: size('Radius', 4, 1, 12),
    face: pick('Face', ['trim', 'sign', 'awning', 'accent', 'metal'], 'trim'),
    rim: pick('Rim and hands', ['accent', 'awning', 'sign', 'metal', 'wood', 'trim'], 'accent'),
  },
  build(o, m) {
    const { r } = o;
    const n = 12;
    const h = Math.min(0.5, r * 0.12);
    m.part('roof_dial', o.face, (t) =>
      cap(
        t,
        ngon(n, r * 0.9).map(([x, z]) => [x, h * 0.5, z] as V3),
        [0, 1, 0],
      ),
    );
    m.part('roof_dial_rim', o.rim, (t) =>
      lathe(
        t,
        [
          [r, 0],
          [r * 0.97, h],
          [r * 0.87, h],
          [r * 0.85, h * 0.5],
        ],
        n,
      ),
    );
    const y = h * 0.5 + 0.06;
    const bar = (t: Tris, a: P2, b: P2, w: number) => {
      const l = hypot(b[0] - a[0], b[1] - a[1]);
      const [nx, nz] = [(-(b[1] - a[1]) / l) * w, ((b[0] - a[0]) / l) * w];
      cap(
        t,
        [
          [a[0] + nx, y, a[1] + nz],
          [b[0] + nx, y, b[1] + nz],
          [b[0] - nx, y, b[1] - nz],
          [a[0] - nx, y, a[1] - nz],
        ],
        [0, 1, 0],
      );
    };
    m.part('roof_dial_mark', 'metal', (t) => {
      for (let k = 0; k < 12; k++) {
        const [c, s] = cosSin(k / 3);
        const from = k % 3 ? 0.72 : 0.64;
        bar(t, [c * r * from, s * r * from], [c * r * 0.8, s * r * 0.8], r * (k % 3 ? 0.022 : 0.04));
      }
    });
    // Ten to two, as clocks are always painted: from the road, twelve is at the back.
    m.part('roof_dial_hand', o.rim, (t) => {
      const hand = (hour: number, l: number, w: number) => {
        const [c, s] = cosSin(1 + hour / 3);
        bar(t, [-c * r * 0.08, -s * r * 0.08], [c * r * l, s * r * l], r * w);
      };
      hand(10, 0.4, 0.05);
      hand(2, 0.58, 0.035);
    });
  },
  host() {
    const t: Tris = [];
    box(t, -99, 99, -2, 0.31, -99, 99);
    return t;
  },
});

/** Something thick and sweet that has run over an edge and down a wall, in drips long and short. */
export const drips = piece({
  id: 'fac_drips',
  name: 'Thick drips',
  shelf: 'walls',
  sits: 'wall',
  params: {
    w: size('Width', 8, 1, 32),
    drop: size('Longest drip', 1.75, 0.5, 6),
    n: count('Drips', 5, 1, 16),
    out: size('Thickness', 0.35, 0.1, 1, 0.05),
    skin: pick('Colour', SKINS, 'wood'),
  },
  build(o, m) {
    const step = o.w / o.n;
    // Each drip hangs from the edge at 0: a rounded end, and a gentle rise to the next one.
    for (let k = 0; k < o.n; k++)
      m.part(FINE, o.skin, (t) => {
        const x = -o.w / 2 + k * step;
        const y = -o.drop * [0.72, 1, 0.58, 0.88, 0.66][k % 5]!;
        const seam = -o.drop * 0.3;
        const line: P2[] = [
          [x, 0],
          [x, seam],
          [x + step * 0.17, y + step * 0.12],
          [x + step * 0.33, y],
          [x + step * 0.67, y],
          [x + step * 0.83, y + step * 0.12],
          [x + step, seam],
          [x + step, 0],
        ];
        // A short fat drip still ends above its own rounding.
        for (const p of line) p[1] = Math.max(p[1], y);
        prismZ(t, line, -o.out, 0, { open: 'end' });
      });
  },
  host() {
    const t: Tris = [];
    box(t, -99, 99, -99, 199, 0, 2);
    return t;
  },
});

/** A round biscuit with a crimped edge and drops of chocolate, lying flat or stood on its rim. */
export const giantBiscuit = piece({
  id: 'fac_giant_biscuit',
  name: 'Giant biscuit',
  shelf: 'industry',
  sits: 'top',
  params: {
    r: size('Radius', 1.5, 0.5, 5),
    thick: size('Thickness', 0.5, 0.25, 2),
    lying: yes('Lying flat', false),
    drops: count('Drops', 6, 0, 8),
    skin: pick('Colour', ['wall_alt', 'wood', 'sign', 'accent', 'trim', 'wall'], 'wall_alt'),
    drop: pick('Drops of', ['wood', 'accent', 'awning', 'sign', 'metal', 'trim'], 'accent'),
  },
  build(o, m) {
    const { r, thick } = o;
    // Made lying down, then stood up on its rim to face the road.
    const put = (t: Tris, one: Tris) => {
      if (o.lying) t.push(...one);
      else
        laid(
          t,
          one.map((v, i) => (i % 3 === 1 ? v - thick / 2 : v)),
          'z',
          [0, r, 0],
        );
    };
    const n = 9;
    const wide = r / cos((0.5 * Math.PI) / n);
    const line: P2[] = [];
    for (let k = 0; k < n; k++)
      for (const [f, d] of [
        [-0.25, 1],
        [0.25, 1],
      ] as const) {
        const [c, s] = cosSin(((k + f) * 4) / n + 1);
        line.push([c * wide * d, s * wide * d]);
      }
    m.part('biscuit', o.skin, (t) => {
      const one: Tris = [];
      prismY(one, line, 0, thick);
      put(t, one);
    });
    for (let k = 0; k < o.drops; k++) {
      const [c, s] = cosSin((k * 4) / Math.max(1, o.drops - 1) + 0.3);
      const by = k ? r * 0.58 : 0;
      const one: Tris = [];
      const d = r * 0.15;
      const h = r * 0.09;
      lathe(
        one,
        [
          [d, thick],
          [d * 0.66, thick + h],
          [0, thick + h],
        ],
        6,
        c * by,
        s * by,
      );
      // On the side that shows: the top, or the front once it stands.
      m.part('biscuit_drop', o.drop, (t) =>
        put(
          t,
          // The front is the underside turned half over about a line across it.
          o.lying ? one : one.map((v, i) => (i % 3 === 0 ? v : i % 3 === 1 ? thick - v : -v)),
        ),
      );
    }
  },
});

/** A light bulb in its screw cap, alight all night. */
export const giantBulb = piece({
  id: 'fac_giant_bulb',
  name: 'Giant light bulb',
  shelf: 'industry',
  sits: 'top',
  params: {
    r: size('Radius', 2, 0.5, 6),
    sides: count('Sides', 10, 6, 14),
    cap: pick('Cap', ['metal', 'accent', 'trim', 'sign'], 'metal'),
    foot: pick('Foot', ['accent', 'metal', 'trim', 'awning'], 'accent'),
  },
  build(o, m) {
    const r = o.r;
    m.part('bulb_foot', o.foot, (t) =>
      lathe(
        t,
        [
          [r * 0.7, 0],
          [r * 0.7, r * 0.1],
          [r * 0.42, r * 0.23],
        ],
        o.sides,
      ),
    );
    m.part('bulb_cap', o.cap, (t) => {
      lathe(
        t,
        [
          [r * 0.42, r * 0.2],
          [r * 0.42, r * 0.84],
        ],
        o.sides,
      );
    });
    // The screw's three turns, too fine for the distance.
    m.part(FINE, o.cap, (t) => {
      for (let k = 0; k < 3; k++)
        lathe(
          t,
          [
            [r * 0.42, r * (0.21 + k * 0.2)],
            [r * 0.51, r * (0.31 + k * 0.2)],
            [r * 0.42, r * (0.41 + k * 0.2)],
          ],
          o.sides,
        );
    });
    m.part('shop_bulb', 'shop_glass', (t) =>
      lathe(
        t,
        [
          [r * 0.42, r * 0.8],
          [r * 0.6, r * 1.15],
          [r * 0.98, r * 1.75],
          [r, r * 2.2],
          [r * 0.72, r * 2.72],
          [0, r * 2.96],
        ],
        o.sides,
      ),
    );
  },
});

/** The roof of a computer chip: a square of metal at its middle and bright lines running out to its edges. */
export const chipTop = piece({
  id: 'fac_chip_top',
  name: 'Chip top',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    w: size('Width', 11, 6, 30),
    d: size('Depth', 18, 6, 30),
    h: size('Raised', 0.5, 0.25, 3),
    lines: count('Lines a side', 5, 1, 9),
    line: pick('Lines', ['sign', 'trim', 'metal', 'awning', 'accent'], 'sign'),
    die: pick('Middle', ['metal', 'sign', 'trim', 'awning'], 'metal'),
  },
  build(o, m) {
    const [x, z] = [o.w / 2, o.d / 2];
    const s = Math.min(o.w, o.d) * 0.24;
    m.part('chip_die', o.die, (t) =>
      lathe(
        t,
        [
          [s, 0],
          [s * 0.86, o.h],
          [0, o.h],
        ],
        4,
      ),
    );
    // Each line leaves the middle square, bends once and runs out to the edge.
    const y = 0.07;
    const b = Math.min(0.14, s * 0.09);
    for (const e of [-1, 1])
      m.part('chip_line', o.line, (t) => {
        for (let k = 0; k < o.lines; k++) {
          const f = o.lines === 1 ? 0 : (k / (o.lines - 1)) * 2 - 1;
          const [z0, z1] = [f * s * 0.78, f * (z - 1)];
          const room = x - s - 1;
          const bend = Math.min(room, Math.abs(z1 - z0));
          const from = s + 0.3 + (room - bend) * (1 - Math.abs(f)) * 0.6;
          const way: P2[] = [
            [s * 0.95, z0],
            [from, z0],
            [Math.min(from + bend, x - 0.6), z1],
            [x - 0.3, z1],
          ];
          for (let i = 0; i < 3; i++) {
            const [p, q] = [way[i]!, way[i + 1]!];
            const l = hypot(q[0] - p[0], q[1] - p[1]);
            if (l < 0.02) continue;
            const [nx, nz] = [(-(q[1] - p[1]) / l) * b, ((q[0] - p[0]) / l) * b];
            cap(
              t,
              [
                [e * (p[0] + nx), y, p[1] + nz],
                [e * (q[0] + nx), y, q[1] + nz],
                [e * (q[0] - nx), y, q[1] - nz],
                [e * (p[0] - nx), y, p[1] - nz],
              ],
              [0, 1, 0],
            );
          }
          cap(
            t,
            ngon(6, b * 2.4).map(([u, v]) => [e * (x - 0.4) + u, y, z1 + v] as V3),
            [0, 1, 0],
          );
        }
      });
  },
  host() {
    // The lines are painted on the roof, as thick as paint.
    const t: Tris = [];
    box(t, -99, 99, -2, 0.07, -99, 99);
    return t;
  },
});

/** A chip's silver legs: out from the wall, down to the ground and out again, a row of them. */
export const chipLegs = piece({
  id: 'fac_chip_legs',
  name: 'Chip legs',
  shelf: 'walls',
  sits: 'wall',
  params: {
    w: size('Width of the row', 18, 1, 30),
    n: count('How many', 7, 1, 16),
    h: size('Height', 4, 1, 12),
    out: size('Stand out', 1.25, 0.5, 4),
    wide: size('Each as wide as', 0.9, 0.2, 3, 0.05),
    skin: pick('Colour', ['metal', 'trim', 'sign', 'accent'], 'metal'),
  },
  build(o, m) {
    const step = o.n > 1 ? (o.w - o.wide) / (o.n - 1) : 0;
    const k = Math.min(0.3, o.out * 0.3);
    const knee = o.out * 0.5;
    const line: P2[] = [
      [0, o.h],
      [-knee, o.h],
      [-knee - k, o.h - k * 1.4],
      [-knee - k, 0.3],
      [-o.out, 0.18],
      [-o.out, 0],
      [-knee + 0.02, 0],
      [-knee + 0.02, o.h - k * 1.3],
      [0, o.h - k * 1.3],
    ];
    for (let i = 0; i < o.n; i++) {
      const x = o.n > 1 ? -o.w / 2 + o.wide / 2 + i * step : 0;
      m.part('chip_leg', o.skin, (t) =>
        prismX(t, line, x - o.wide / 2, x + o.wide / 2, {
          skip: ([a, c], [b, d]) => (a === 0 && b === 0) || (c === 0 && d === 0),
        }),
      );
    }
  },
  host: wallAndGround,
});

/** A robot's head: round eyes that light up, a grille for a mouth, ears and an aerial. */
export const robotHead = piece({
  id: 'fac_robot_head',
  name: 'Robot head',
  shelf: 'industry',
  sits: 'top',
  params: {
    w: size('Width', 5, 1.5, 14),
    h: size('Height', 4, 1.25, 12),
    d: size('Depth', 4, 1.25, 12),
    neck: size('Neck', 0.5, 0, 3),
    skin: pick('Colour', ['trim', 'metal', 'awning', 'sign', 'accent', 'wall', 'wall_alt'], 'trim'),
    ears: pick('Ears', ['accent', 'awning', 'sign', 'metal'], 'accent'),
  },
  build(o, m) {
    const [x, z] = [o.w / 2, o.d / 2];
    const y = o.neck;
    if (y)
      m.part('robot_neck', 'metal', (t) =>
        lathe(
          t,
          [
            [Math.min(x, z) * 0.6, 0],
            [Math.min(x, z) * 0.6, y],
          ],
          8,
        ),
      );
    const line = softRect(o.w, o.d, Math.min(x, z) * 0.28, 1);
    m.part('robot_head', o.skin, (t) => prismY(t, line, y, y + o.h));
    const lid = o.h * 0.1;
    m.part('robot_brow', o.ears, (t) =>
      sweep(t, line, [
        [0, y + o.h - lid],
        [0.14, y + o.h - lid * 0.8],
        [0.14, y + o.h],
        [0, y + o.h],
      ]),
    );
    const r = Math.min(o.h * 0.18, o.w * 0.14);
    for (const e of [-1, 1]) {
      m.at({ at: [e * o.w * 0.19, y + o.h * 0.62, -z] }, () => {
        const inner = frame(m, ngon(8, r * 1.2), {
          style: 'deep',
          wide: r * 0.32,
          out: 0.26,
          name: 'eye_ring',
          role: 'metal',
        });
        pane(m, inner, 'shop_eye', 'shop_glass', 0.12);
      });
      const way = (l: P2[]): P2[] => (e > 0 ? l : l.map(([a, c]) => [a, -c] as P2).reverse());
      const ear = Math.min(o.h, o.d);
      m.part('robot_ear', o.ears, (t) =>
        spun(
          t,
          'x',
          way([
            [ear * 0.22, 0],
            [ear * 0.22, o.w * 0.06],
            [ear * 0.13, o.w * 0.13],
            [0, o.w * 0.13],
          ]),
          8,
          [e * x, y + o.h * 0.55, 0],
        ),
      );
    }
    m.at({ at: [0, y + o.h * 0.14, -z] }, () => {
      const [w, h] = [o.w * 0.5, o.h * 0.2];
      m.part('robot_mouth', 'metal', (t) => box(t, -w / 2, w / 2, 0, h, -0.14, 0, ['z+']));
      m.part('robot_teeth', 'frame', (t) => {
        for (let k = 0; k < 5; k++) {
          const c = (k / 4 - 0.5) * w * 0.82;
          strip(t, c - w * 0.06, c + w * 0.06, h * 0.18, h * 0.82, 0.19);
        }
      });
    });
    m.part('robot_aerial', 'metal', (t) => {
      const a = Math.max(0.08, o.w * 0.02);
      box(t, -a, a, y + o.h, y + o.h * 1.32, -a, a, ['y-']);
    });
    m.part('robot_aerial', o.ears, (t) => {
      const b = o.w * 0.075;
      ball(t, [0, y + o.h * 1.32 + b * 0.7, 0], [b, b, b], 6, 4);
    });
  },
  host(o) {
    const t: Tris = [];
    const [w, h, d, n] = [o.w as number, o.h as number, o.d as number, o.neck as number];
    box(t, -99, 99, -2, 0, -99, 99);
    box(t, -w / 2, w / 2, n, n + h, -d / 2, d / 2);
    return t;
  },
});

/** A robot's arm hanging from its shoulder, with a claw for a hand. */
export const robotArm = piece({
  id: 'fac_robot_arm',
  name: 'Robot arm',
  shelf: 'industry',
  sits: 'wall',
  params: {
    l: size('Length', 6, 2, 14),
    r: size('Thickness', 0.75, 0.25, 2),
    bend: size('Hand comes forward', 1.5, 0, 4),
    skin: pick('Colour', ['metal', 'trim', 'awning', 'sign', 'accent'], 'metal'),
    joint: pick('Joints', ['accent', 'awning', 'sign', 'metal', 'trim'], 'accent'),
  },
  build(o, m) {
    // It hangs beside the wall it is on: its elbow half way down, its hand toward −x.
    const { l, r } = o;
    const c = -r * 1.5;
    const elbow: P2 = [0, -l * 0.42];
    const hand: P2 = [-o.bend, -l * 0.82];
    m.part('arm_joint', o.joint, (t) =>
      spun(
        t,
        'z',
        [
          [0, c - r * 1.25],
          [r * 1.15, c - r * 1.05],
          [r * 1.15, 0],
        ],
        8,
      ),
    );
    const limb = (a: P2, b: P2, k: number) =>
      m.part('robot_arm', o.skin, (t) => {
        const long = hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const [nx, ny] = [(-(b[1] - a[1]) / long) * r * k, ((b[0] - a[0]) / long) * r * k];
        const p: P2[] = [
          [a[0] + nx, a[1] + ny],
          [a[0] - nx, a[1] - ny],
          [b[0] - nx * 0.8, b[1] - ny * 0.8],
          [b[0] + nx * 0.8, b[1] + ny * 0.8],
        ];
        prismZ(t, p, c - r * k, c + r * k);
      });
    limb([0, 0], elbow, 0.72);
    m.part('arm_joint', o.joint, (t) =>
      spun(
        t,
        'z',
        [
          [0, c - r],
          [r * 0.9, c - r],
          [r * 0.9, c + r],
          [0, c + r],
        ],
        8,
        [elbow[0], elbow[1], 0],
      ),
    );
    limb(elbow, hand, 0.66);
    // The claw: a wrist and two fingers curling in.
    m.part('arm_claw', o.joint, (t) => {
      const [x, y] = hand;
      const f = l * 0.16;
      box(t, x - r * 1.05, x + r * 1.05, y - r * 0.4, y + r * 0.3, c - r * 0.6, c + r * 0.6);
      for (const s of [-1, 1]) {
        const p: P2[] = [
          [x + s * r * 1.05, y - r * 0.3],
          [x + s * r * 1.3, y - r * 0.3 - f * 0.6],
          [x + s * r * 0.45, y - r * 0.3 - f],
          [x + s * r * 0.75, y - r * 0.3 - f * 0.55],
          [x + s * r * 0.5, y - r * 0.3],
        ];
        prismZ(t, p, c - r * 0.4, c + r * 0.4);
      }
    });
  },
});

/** Headphones big enough for a building to wear: a band over the top and a cup on either side. */
export const headphones = piece({
  id: 'fac_headphones',
  name: 'Giant headphones',
  shelf: 'industry',
  sits: 'ground',
  params: {
    w: size('Between the cups', 10, 2, 24),
    h: size('Height', 10, 3, 24),
    cup: size('Cups’ middle', 3.5, 1, 14),
    r: size('Cups’ radius', 2.25, 0.5, 6),
    thick: size('Cups as thick as', 1.25, 0.5, 4),
    skin: pick('Colour', ['awning', 'accent', 'sign', 'metal', 'trim'], 'awning'),
    pad: pick('Pads', ['metal', 'accent', 'trim', 'sign', 'wood'], 'accent'),
  },
  build(o, m) {
    const x = o.w / 2;
    const n = 8;
    const y = Math.max(o.cup, o.r);
    // The band springs from the middle of the cups. Squarer than an oval: it goes round a building.
    const b = Math.min(0.55, o.thick * 0.42);
    const [ax, ay] = [x + o.thick * 0.42, Math.max(1, o.h - y)];
    const square = (v: number) => Math.sign(v) * Math.sqrt(Math.abs(v));
    const line = (by: number): P2[] =>
      arc(1, 0, 2, n).map(([c, s]) => [square(c) * (ax + by), y + square(s) * (ay - b + by)]);
    const half = Math.max(0.35, o.r * 0.34);
    m.part('headband', o.skin, (t) => prismZ(t, [...line(b), ...line(-b).reverse()], -half, half));
    m.part('headband_pad', o.pad, (t) => {
      const part = (l: P2[]) => l.slice(2, n - 1);
      prismZ(t, [...part(line(-b)), ...part(line(-b - 0.2)).reverse()], -half * 0.8, half * 0.8);
    });
    for (const e of [-1, 1]) {
      const cupPart = (name: string, skin: Role, l: P2[], sides: number) =>
        m.part(name, skin, (t) =>
          spun(t, 'x', e > 0 ? l : l.map(([a, c]) => [a, -c] as P2).reverse(), sides, [0, y, 0]),
        );
      cupPart(
        'ear_pad',
        o.pad,
        [
          [0, x],
          [o.r * 0.86, x],
          [o.r * 0.96, x + o.thick * 0.14],
          [o.r * 0.96, x + o.thick * 0.3],
          [0, x + o.thick * 0.3],
        ],
        10,
      );
      cupPart(
        'ear_cup',
        o.skin,
        [
          [o.r * 0.9, x + o.thick * 0.26],
          [o.r, x + o.thick * 0.34],
          [o.r * 0.94, x + o.thick * 0.7],
          [o.r * 0.6, x + o.thick],
          [0, x + o.thick],
        ],
        10,
      );
      cupPart(
        'ear_disc',
        o.pad,
        [
          [o.r * 0.4, x + o.thick],
          [o.r * 0.34, x + o.thick + 0.12],
          [0, x + o.thick + 0.12],
        ],
        8,
      );
    }
  },
});

/** A drone with four rotors in rings, resting on its feet. */
export const giantDrone = piece({
  id: 'fac_giant_drone',
  name: 'Giant drone',
  shelf: 'industry',
  sits: 'top',
  params: {
    w: size('Width', 8, 2, 18),
    skin: pick('Colour', ['trim', 'metal', 'awning', 'accent', 'sign'], 'trim'),
    ring: pick('Rings', ['awning', 'accent', 'sign', 'metal', 'trim'], 'awning'),
  },
  build(o, m) {
    const s = o.w;
    const y = s * 0.13;
    m.part('drone', o.skin, (t) => {
      const [a, b, c] = [s * 0.13, s * 0.19, s * 0.055];
      const ring = (k: number, h: number): V3[] =>
        softRect(a * 2 * k, b * 2 * k, a * 0.7 * k, 1).map(([x, z]) => [x, h, z]);
      const rings = [ring(0.7, y), ring(1, y + c), ring(0.9, y + c * 2), ring(0.45, y + c * 3)];
      cap(t, rings[0]!, [0, -1, 0]);
      loft(t, rings);
      cap(t, rings[3]!, [0, 1, 0]);
    });
    // Its eye.
    m.part('shop_eye', 'shop_glass', (t) =>
      ball(t, [0, y + s * 0.06, -s * 0.18], [s * 0.05, s * 0.05, s * 0.04], 8, 4),
    );
    const by = s * 0.29;
    for (const [i, [ex, ez]] of (
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ] as const
    ).entries()) {
      const c: V3 = [ex * by, y + s * 0.09, ez * by];
      m.part('drone_arm', o.skin, (t) => {
        // A flat bar from the body to the rotor's hub.
        const w = s * 0.024;
        const [px, pz] = [-ez * Math.SQRT1_2 * w, ex * Math.SQRT1_2 * w];
        const [ax, az] = [ex * s * 0.06, ez * s * 0.06];
        const foot: P2[] = [
          [ax + px, az + pz],
          [c[0] + px, c[2] + pz],
          [c[0] - px, c[2] - pz],
          [ax - px, az - pz],
        ];
        prismY(t, foot, c[1] - w, c[1] + w);
      });
      m.part('drone_ring', o.ring, (t) => {
        const [R, r, h] = [s * 0.205, s * 0.175, s * 0.03];
        lathe(
          t,
          [
            [r, c[1] - h],
            [R, c[1] - h],
            [R, c[1] + h],
            [r, c[1] + h],
            [r, c[1] - h],
          ],
          8,
          c[0],
          c[2],
        );
      });
      m.part('drone_blade', 'metal', (t) => {
        const [u, v] = cosSin(i % 2 ? 0.7 : 0.2);
        const [l, w] = [s * 0.165, s * 0.03];
        const foot: P2[] = [
          [c[0] + u * l - v * w, c[2] + v * l + u * w],
          [c[0] + u * l + v * w, c[2] + v * l - u * w],
          [c[0] - u * l + v * w, c[2] - v * l - u * w],
          [c[0] - u * l - v * w, c[2] - v * l + u * w],
        ];
        prismY(t, foot, c[1] + s * 0.012, c[1] + s * 0.024);
        const b = s * 0.02;
        box(t, c[0] - b, c[0] + b, c[1], c[1] + s * 0.04, c[2] - b, c[2] + b);
      });
      m.part(FINE, 'metal', (t) => {
        const w = s * 0.016;
        const [fx, fz] = [ex * s * 0.1, ez * s * 0.13];
        box(t, fx - w, fx + w, 0, y + s * 0.06, fz - w, fz + w, ['y-']);
      });
    }
  },
});

/** A great dish on a turning mount, looking up at half a right angle. */
export const skyDish = piece({
  id: 'fac_sky_dish',
  name: 'Sky dish',
  shelf: 'industry',
  sits: 'top',
  params: {
    r: size('Radius', 4, 1, 12),
    mount: size('Mount', 2.5, 0.5, 10),
    skin: pick('Dish', ['trim', 'metal', 'wall', 'awning', 'sign'], 'trim'),
    base: pick('Mount’s colour', ['metal', 'accent', 'awning', 'trim', 'sign'], 'metal'),
    horn: pick('Horn', ['accent', 'awning', 'sign', 'metal'], 'awning'),
  },
  build(o, m) {
    const { r } = o;
    const y = o.mount + r * 0.52;
    const hub: V3 = [0, y, r * 0.16];
    m.part('dish_mount', o.base, (t) =>
      lathe(
        t,
        [
          [r * 0.36, 0],
          [r * 0.27, o.mount],
          [0, o.mount],
        ],
        8,
      ),
    );
    for (const e of [-1, 1])
      m.part('dish_yoke', o.base, (t) => {
        const p: P2[] = [
          [-r * 0.2, o.mount - 0.02],
          [r * 0.3, o.mount - 0.02],
          [r * 0.34, y + r * 0.1],
          [r * 0.02, y + r * 0.1],
        ];
        prismX(t, p, e * r * 0.2 - r * 0.045, e * r * 0.2 + r * 0.045);
      });
    // Made looking straight up, then leant toward the road.
    const tilted = (name: string, skin: Role, make: (t: Tris) => void) =>
      m.part(name, skin, (t) => {
        const one: Tris = [];
        make(one);
        leant(t, one, 'x', -0.5, hub);
      });
    tilted('dish', o.skin, (t) =>
      lathe(
        t,
        [
          [0, y - r * 0.14],
          [r * 0.55, y - r * 0.02],
          [r, y + r * 0.34],
          [r * 0.95, y + r * 0.35],
          [r * 0.52, y + r * 0.07],
          [0, y - r * 0.04],
        ],
        12,
        hub[0],
        hub[2],
      ),
    );
    tilted('dish_horn', o.horn, (t) =>
      lathe(
        t,
        [
          [0, y + r * 0.52],
          [r * 0.1, y + r * 0.52],
          [r * 0.1, y + r * 0.72],
          [0, y + r * 0.76],
        ],
        6,
        hub[0],
        hub[2],
      ),
    );
    tilted('dish_stay', 'metal', (t) => {
      for (let k = 0; k < 3; k++) {
        const [c, s] = cosSin((k * 4) / 3 + 1);
        const at = (by: number, h: number): V3 => [c * by + hub[0], h, s * by + hub[2]];
        rod(t, at(r * 0.72, y + r * 0.18), at(r * 0.05, y + r * 0.62), r * 0.025);
      }
    });
  },
});

/** A track for little cars round the edge of a roof, a lawn inside its kerb. */
export const raceTrack = piece({
  id: 'fac_race_track',
  name: 'Roof race track',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    w: size('Width', 18, 8, 32),
    d: size('Depth', 26, 8, 32),
    r: size('Corners', 6, 1, 16),
    lane: size('Track', 3.25, 1.5, 6),
    wall: pick('Wall', ['awning', 'accent', 'trim', 'sign', 'metal', 'wall'], 'awning'),
    kerb: pick('Kerb', ['trim', 'sign', 'awning', 'accent'], 'trim'),
    inside: pick('Inside', ['hedge', 'accent', 'awning', 'sign', 'trim', 'metal'], 'hedge'),
  },
  build(o, m) {
    // The kerb's own corners need some room left inside.
    const lane = Math.min(o.lane, Math.min(o.w, o.d) / 2 - 1.2);
    const [a, b] = [0.3, 0.3 + lane];
    const r = Math.min(Math.max(o.r, b + 0.8), o.w / 2, o.d / 2);
    const way = softRect(o.w, o.d, r, 3);
    const y = 0.25;
    m.part('track_wall', o.wall, (t) =>
      sweep(t, way, [
        [0, 0],
        [0, 1],
        [-a, 1],
        [-a, y],
      ]),
    );
    m.part('track_lane', 'asphalt', (t) =>
      sweep(t, way, [
        [-a, y],
        [-b, y],
      ]),
    );
    m.part('track_kerb', o.kerb, (t) =>
      sweep(t, way, [
        [-b, y],
        [-b, y + 0.16],
        [-b - 0.35, y + 0.16],
      ]),
    );
    m.part('track_lawn', o.inside, (t) =>
      cap(
        t,
        offset(plan(way), -b - 0.35).map(([x, z]) => [x, y + 0.16, z] as V3),
        [0, 1, 0],
      ),
    );
    // Dashes down the middle of the straights, and a chequered line across one.
    const c = (a + b) / 2;
    /** A patch on the track: from `p` to `q` in from its edge, on the straight at side `s`. */
    const patch = (t: Tris, along: 'x' | 'z', s: number, [l0, l1]: P2, [p, q]: P2) => {
      const half = (along === 'z' ? o.w : o.d) / 2;
      const at = (by: number, l: number): V3 =>
        along === 'z' ? [s * (half - by), y + 0.05, l] : [l, y + 0.05, s * (half - by)];
      cap(t, [at(p, l0), at(q, l0), at(q, l1), at(p, l1)], [0, 1, 0]);
    };
    m.part('track_line', 'trim', (t) => {
      for (const [along, long] of [
        ['z', o.d - 2 * r],
        ['x', o.w - 2 * r],
      ] as const) {
        const n = Math.max(1, Math.floor(long / 3));
        for (const s of [-1, 1])
          for (let k = 0; k < n; k++) {
            const l = (k - (n - 1) / 2) * 3;
            patch(t, along, s, [l - 0.6, l + 0.6], [c - 0.08, c + 0.08]);
          }
      }
    });
    if (o.d - 2 * r < 4) return;
    m.part('track_line', 'trim', (t) => {
      const n = 6;
      const step = (lane - 0.2) / n;
      for (let i = 0; i < n; i++)
        for (const j of [0, 1])
          if ((i + j) % 2)
            patch(t, 'z', -1, [(j - 1) * step, j * step], [a + 0.1 + i * step, a + 0.1 + (i + 1) * step]);
    });
  },
});

/** A little car, its nose to the road. */
export const toyCar = piece({
  id: 'fac_toy_car',
  name: 'Little car',
  shelf: 'industry',
  sits: 'ground',
  params: {
    l: size('Length', 3, 1, 9),
    skin: pick('Colour', ['awning', 'sign', 'accent', 'trim', 'metal'], 'awning'),
  },
  build(o, m) {
    const s = o.l;
    const [x, z] = [s * 0.21, s / 2];
    m.part('car_body', o.skin, (t) => {
      const p: P2[] = [
        [-z, s * 0.07],
        [z, s * 0.07],
        [z, s * 0.25],
        [-z * 0.35, s * 0.27],
        [-z, s * 0.2],
      ];
      prismX(t, p, -x, x);
    });
    m.part('car_glass', 'glass', (t) => {
      const ring = (k: number, z0: number, z1: number, y: number): V3[] => [
        [-x * k, y, z1],
        [x * k, y, z1],
        [x * k, y, z0],
        [-x * k, y, z0],
      ];
      loft(t, [ring(0.94, -z * 0.4, z * 0.8, s * 0.25), ring(0.74, -z * 0.08, z * 0.6, s * 0.4)]);
    });
    m.part('car_roof', o.skin, (t) =>
      box(t, -x * 0.74, x * 0.74, s * 0.4, s * 0.425, -z * 0.08, z * 0.6, ['y-']),
    );
    m.part('car_wheel', 'metal', (t) => {
      const w = s * 0.03;
      for (const e of [-1, 1])
        for (const f of [-0.6, 0.6])
          box(t, e * x - w, e * x + w, 0, s * 0.16, z * f - s * 0.08, z * f + s * 0.08, ['y-']);
    });
  },
});

/** A space rocket on its fins. */
export const spaceRocket = piece({
  id: 'fac_space_rocket',
  name: 'Space rocket',
  shelf: 'industry',
  sits: 'top',
  params: {
    r: size('Radius', 1.5, 0.5, 5),
    h: size('Height', 13, 4, 36),
    skin: pick('Body', ['trim', 'metal', 'awning', 'sign', 'accent'], 'trim'),
    nose: pick('Nose and fins', ['awning', 'accent', 'sign', 'metal'], 'awning'),
  },
  build(o, m) {
    const { r, h } = o;
    const foot = h * 0.07;
    m.part('ship_body', o.skin, (t) =>
      lathe(
        t,
        [
          [0, foot],
          [r * 0.72, foot],
          [r, h * 0.3],
          [r * 0.96, h * 0.6],
          [r * 0.66, h * 0.8],
        ],
        8,
      ),
    );
    m.part('ship_nose', o.nose, (t) =>
      lathe(
        t,
        [
          [r * 0.66, h * 0.8],
          [r * 0.36, h * 0.92],
          [0, h],
        ],
        8,
      ),
    );
    m.part('ship_band', o.nose, (t) => ringInto(t, r * 0.98, h * 0.42, h * 0.035, 0.07, 8));
    m.part('ship_jet', 'metal', (t) =>
      lathe(
        t,
        [
          [0, foot * 0.3],
          [r * 0.5, foot * 0.3],
          [r * 0.36, foot],
        ],
        8,
      ),
    );
    for (const turn of [1, 3, 5, 7])
      m.at({ turn }, () =>
        m.part('ship_fin', o.nose, (t) => {
          const p: P2[] = [
            [-r * 0.6, h * 0.1],
            [-r * 0.85, h * 0.3],
            [-r * 1.75, h * 0.1],
            [-r * 1.75, 0],
            [-r * 1.45, 0],
          ];
          prismX(t, p, -r * 0.08, r * 0.08);
        }),
      );
    m.at({ at: [0, h * 0.62, -r * 0.95] }, () =>
      m.in('window', () => {
        const glass = frame(m, ngon(8, r * 0.4), {
          style: 'deep',
          wide: r * 0.12,
          out: 0.2,
          name: 'window_frame',
          role: o.nose,
        });
        pane(m, glass, 'window_glass', 'glass', 0.1);
      }),
    );
  },
  host(o) {
    // The body the porthole is let into leans in a little as it climbs.
    const t: Tris = [];
    const [r, h] = [o.r as number, o.h as number];
    box(t, -99, 99, -2, 0, -99, 99);
    box(t, -r, r, h * 0.07, h * 0.8, -r * 0.95, r);
    return t;
  },
});

/** A battery the size of a tower: a bright top, a dark body and cells of light up its front. */
export const giantBattery = piece({
  id: 'fac_giant_battery',
  name: 'Giant battery',
  shelf: 'industry',
  sits: 'ground',
  params: {
    r: size('Radius', 1.75, 0.5, 6),
    h: size('Height', 8, 2, 24),
    charge: count('Lit cells', 4, 0, 6),
    skin: pick('Body', ['accent', 'metal', 'awning', 'sign', 'trim', 'wall_alt'], 'accent'),
    top: pick('Top', ['sign', 'awning', 'accent', 'metal', 'trim'], 'sign'),
  },
  build(o, m) {
    const { r, h } = o;
    const neck = h * 0.9;
    const cut = h * 0.64;
    m.part('battery', o.skin, (t) =>
      lathe(
        t,
        [
          [r, 0],
          [r, cut],
        ],
        8,
      ),
    );
    m.part('battery_top', o.top, (t) =>
      lathe(
        t,
        [
          [r, cut],
          [r, neck - r * 0.12],
          [r * 0.88, neck],
          [0, neck],
        ],
        8,
      ),
    );
    m.part('battery_pole', 'metal', (t) =>
      lathe(
        t,
        [
          [r * 0.36, neck],
          [r * 0.36, h],
          [0, h],
        ],
        8,
      ),
    );
    m.part('battery_band', 'trim', (t) => ringInto(t, r, cut - 0.14, 0.28, 0.07, 8));
    if (!o.charge) return;
    const [w, y0, y1] = [r * 0.28, h * 0.1, cut * 0.9];
    const step = (y1 - y0) / o.charge;
    for (let k = 0; k < o.charge; k++)
      m.part('shop_cell', 'shop_glass', (t) =>
        strip(t, -w, w, y0 + k * step, y0 + (k + 1) * step - Math.min(0.25, step * 0.3), r + 0.06),
      );
  },
});

/** A horseshoe magnet, its two poles in the air. */
export const giantMagnet = piece({
  id: 'fac_giant_magnet',
  name: 'Giant magnet',
  shelf: 'industry',
  sits: 'top',
  params: {
    w: size('Width', 6, 1.5, 16),
    h: size('Height', 7, 2, 18),
    thick: size('Thickness', 1.5, 0.25, 5),
    over: yes('Poles down', false),
    skin: pick('Colour', ['accent', 'awning', 'sign', 'metal'], 'accent'),
    pole: pick('Poles', ['trim', 'metal', 'sign'], 'trim'),
  },
  build(o, m) {
    const R = o.w / 2;
    const r = R * 0.48;
    const up = Math.max(R + 0.5, o.h);
    const tip = Math.min((up - R) * 0.5, o.w * 0.3);
    const z = o.thick / 2;
    // Made with its poles up; the other way up it is turned over, not mirrored.
    const put = (t: Tris, one: Tris) => {
      for (let i = 0; i < one.length; i += 3)
        if (o.over) t.push(-one[i]!, up - one[i + 1]!, one[i + 2]!);
        else t.push(one[i]!, one[i + 1]!, one[i + 2]!);
    };
    m.part('magnet', o.skin, (t) => {
      const one: Tris = [];
      const y = R * cos(Math.PI / 14);
      const bow = (q: number) => arc(q, 2, 4, 7, 0, y);
      const line: P2[] = [
        [-R, up - tip],
        ...bow(R),
        [R, up - tip],
        [r, up - tip],
        ...bow(r).reverse(),
        [-r, up - tip],
      ];
      prismZ(one, line, -z, z);
      put(t, one);
    });
    for (const s of [-1, 1])
      m.part('magnet_pole', o.pole, (t) => {
        const one: Tris = [];
        const [a, b] = s < 0 ? [-R, -r] : [r, R];
        box(one, a, b, up - tip, up, -z, z);
        put(t, one);
      });
  },
});

/** An airship's side, from its nose to its tail. */
const shipLine = (l: number, r: number): P2[] => [
  [0, -l * 0.5],
  [r * 0.6, -l * 0.43],
  [r * 0.94, -l * 0.28],
  [r, -l * 0.06],
  [r * 0.82, l * 0.2],
  [r * 0.42, l * 0.4],
  [0, l * 0.5],
];

/** An airship resting in its cradle, nose to the road, striped like a beach ball. */
export const airship = piece({
  id: 'fac_airship',
  name: 'Airship',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    l: size('Length', 18, 5, 40),
    r: size('Radius', 3.25, 1, 9),
    legs: size('Cradle', 1.75, 0.5, 8),
    skin: pick('Colour', ['awning', 'sign', 'accent', 'metal'], 'awning'),
    second: pick('Every other panel', ['trim', 'sign', 'awning', 'accent', 'metal'], 'trim'),
    fins: pick('Fins', ['awning', 'accent', 'sign', 'trim', 'metal'], 'awning'),
  },
  build(o, m) {
    const { l, r } = o;
    const y = o.legs + r;
    gored(m, 'airship', [o.skin, o.second], 'z', shipLine(l, r), 10, [0, y, 0]);
    m.part('airship_nose', o.fins, (t) =>
      spun(
        t,
        'z',
        [
          [0, -l * 0.5 - 0.12],
          [r * 0.34, -l * 0.462 - 0.1],
          [r * 0.34, -l * 0.44],
        ],
        10,
        [0, y, 0],
      ),
    );
    for (const [ux, uy] of [
      [0, 1],
      [1, 0],
      [-1, 0],
    ] as const)
      m.part('airship_fin', o.fins, (t) => {
        const one: Tris = [];
        const p: P2[] = [
          [l * 0.24, r * 0.5],
          [l * 0.36, r * 1.12],
          [l * 0.48, r * 1.12],
          [l * 0.46, r * 0.12],
        ];
        // Drawn standing up, then turned about the ship's middle.
        prismX(one, p, -r * 0.045, r * 0.045);
        for (let k = 0; k < one.length; k += 3) {
          const [a, h] = [one[k]!, one[k + 1]!];
          t.push(a * uy + h * ux, -a * ux + h * uy + y, one[k + 2]!);
        }
      });
    const [gw, gh, gl] = [r * 0.3, r * 0.34, l * 0.13];
    m.part('airship_cabin', 'trim', (t) =>
      box(t, -gw, gw, y - r - gh, y - r * 0.8, -l * 0.06 - gl, -l * 0.06 + gl),
    );
    for (const turn of [2, 6])
      m.at({ at: [turn === 2 ? -gw : gw, y - r - gh * 0.72, -l * 0.06], turn }, () =>
        m.in('window', () => pane(m, upright(gl * 1.7, gh * 0.62), 'window_glass', 'glass')),
      );
    for (const f of [-0.28, 0.2]) {
      const R = f < 0 ? r * 0.94 : r * 0.82;
      m.part('cradle', 'metal', (t) => {
        // A saddle on two legs, let a little into the ship's skin.
        const p: P2[] = [
          [-R * 0.95, 0],
          [-R * 0.6, 0],
          [0, o.legs * 0.45],
          [R * 0.6, 0],
          [R * 0.95, 0],
          [R * 0.72, y - R * 0.6],
          [0, y - R * 0.97],
          [-R * 0.72, y - R * 0.6],
        ];
        prismZ(t, p, f * l - 0.22, f * l + 0.22, { skip: (a, b) => a[1] === 0 && b[1] === 0 });
      });
    }
  },
  host(o) {
    const t: Tris = [];
    const [l, r, legs] = [o.l as number, o.r as number, o.legs as number];
    box(t, -99, 99, -2, 0, -99, 99);
    spun(t, 'z', shipLine(l, r), 10, [0, legs + r, 0]);
    return t;
  },
});

/** An upright rectangle, its foot at 0, for a pane. */
const upright = (w: number, h: number): P2[] => [
  [-w / 2, 0],
  [w / 2, 0],
  [w / 2, h],
  [-w / 2, h],
];

/** A steam engine, its lamp and buffers to the road. Its funnel can smoke. */
export const steamEngine = piece({
  id: 'fac_steam_engine',
  name: 'Steam engine',
  shelf: 'industry',
  sits: 'ground',
  params: {
    l: size('Length', 7, 3, 16),
    r: size('Boiler', 1, 0.5, 2.5),
    wheels: count('Wheels a side', 3, 2, 5),
    cab: yes('Cab', true),
    smokes: yes('Smoke', true),
    skin: pick('Colour', ['awning', 'accent', 'sign', 'metal', 'roof'], 'awning'),
    trim: pick('Bands and rods', ['sign', 'trim', 'metal', 'accent'], 'sign'),
  },
  build(o, m) {
    const { l, r } = o;
    const z = l / 2;
    const w = r * 0.62;
    const y = w * 1.5 + r;
    const back = o.cab ? z - l * 0.3 : z;
    // The boiler, its dark smokebox at the front.
    const nose = -z + r * 0.5;
    m.part('boiler', o.skin, (t) =>
      spun(
        t,
        'z',
        [
          [r, nose + r * 0.9],
          [r, back],
          [0, back],
        ],
        10,
        [0, y, 0],
      ),
    );
    m.part('smokebox', 'metal', (t) =>
      spun(
        t,
        'z',
        [
          [0, nose - r * 0.12],
          [r * 0.7, nose - r * 0.1],
          [r * 0.76, nose],
          [r * 1.04, nose],
          [r * 1.04, nose + r * 0.95],
          [r, nose + r * 0.95],
        ],
        10,
        [0, y, 0],
      ),
    );
    m.part('shop_lamp', 'shop_glass', (t) =>
      spun(
        t,
        'z',
        [
          [0, nose - r * 0.34],
          [r * 0.22, nose - r * 0.3],
          [r * 0.22, nose - r * 0.1],
        ],
        6,
        [0, y + r * 0.2, 0],
      ),
    );
    // The funnel stands on the smokebox; smoke comes from it if it is one that smokes.
    const top = y + r;
    m.part(o.smokes ? 'smoke_stack' : 'funnel', 'metal', (t) =>
      lathe(
        t,
        [
          [r * 0.3, top - r * 0.12],
          [r * 0.26, top + r * 0.7],
          [r * 0.44, top + r * 1.05],
          [r * 0.44, top + r * 1.2],
          [r * 0.24, top + r * 1.2],
          [0, top + r * 1.05],
        ],
        8,
        0,
        nose + r * 0.45,
      ),
    );
    m.part('steam_dome', o.trim, (t) =>
      ball(t, [0, top, (nose + back) / 2 + r * 0.3], [r * 0.38, r * 0.62, r * 0.38], 6, 4),
    );
    for (const f of [0.34, 0.86])
      m.part('boiler_band', o.trim, (t) => {
        const c = nose + r * 0.95 + (back - nose - r * 0.95) * f;
        spun(
          t,
          'z',
          [
            [r, c - 0.09],
            [r + 0.07, c - 0.07],
            [r + 0.07, c + 0.07],
            [r, c + 0.09],
          ],
          10,
          [0, y, 0],
        );
      });
    // The frame it all rides on, and its buffers.
    m.part('engine_frame', 'metal', (t) => box(t, -r * 0.95, r * 0.95, w * 1.05, w * 1.5, -z + r * 0.3, z));
    m.part('buffer_beam', 'accent', (t) =>
      box(t, -r * 1.2, r * 1.2, w * 0.8, w * 1.75, -z + r * 0.12, -z + r * 0.34),
    );
    m.part('buffer', 'metal', (t) => {
      for (const e of [-1, 1])
        spun(
          t,
          'z',
          [
            [0, -z - r * 0.12],
            [r * 0.24, -z - r * 0.12],
            [r * 0.24, -z],
            [r * 0.1, -z + r * 0.02],
            [r * 0.1, -z + r * 0.14],
          ],
          6,
          [e * r * 0.75, w * 1.25, 0],
        );
    });
    const from = -z + r * 1.15;
    const gap = o.wheels > 1 ? (z - w * 1.1 - from) / (o.wheels - 1) : 0;
    for (const e of [-1, 1]) {
      for (let k = 0; k < o.wheels; k++)
        m.part(FINE, o.skin, (t) => {
          const line: P2[] = [
            [0, 0],
            [w, 0],
            [w, 0.2],
            [w * 0.76, 0.2],
            [w * 0.7, 0.12],
            [0, 0.12],
          ];
          const way = e > 0 ? line : line.map(([a, b]) => [a, -b] as P2).reverse();
          spun(t, 'x', way, 8, [e * r * 0.96, w, from + k * gap]);
        });
      m.part('engine_rod', o.trim, (t) => {
        const c = e * (r * 0.96 + 0.24);
        box(t, c - 0.06, c + 0.06, w * 0.78, w * 1.06, from, from + gap * (o.wheels - 1));
      });
    }
    if (!o.cab) return;
    const [cx, cy] = [r * 1.12, y + r * 1.15];
    m.part('engine_cab', o.skin, (t) => box(t, -cx, cx, w * 1.4, cy, back, z));
    m.part('cab_roof', 'metal', (t) =>
      prismZ(
        t,
        [
          [cx + 0.18, cy],
          [cx * 0.6, cy + r * 0.26],
          [-cx * 0.6, cy + r * 0.26],
          [-cx - 0.18, cy],
        ],
        back - 0.2,
        z + 0.2,
      ),
    );
    for (const turn of [2, 6])
      m.at({ at: [turn === 2 ? -cx : cx, y + r * 0.1, (back + z) / 2], turn }, () =>
        m.in('window', () => pane(m, upright((z - back) * 0.55, r * 0.7), 'window_glass', 'glass')),
      );
  },
  host(o) {
    const t: Tris = [];
    const [l, r] = [o.l as number, o.r as number];
    const w = r * 0.62;
    box(t, -99, 99, -2, 0, -99, 99);
    // Its own beam and smokebox, which the buffers, the lamp and the funnel run into.
    box(t, -r * 1.2, r * 1.2, w * 0.8, w * 1.75, -l / 2 + r * 0.12, -l / 2 + r * 0.34);
    box(t, -r * 0.6, r * 0.6, w * 1.5, w * 1.5 + 1.95 * r, -l / 2 + r * 0.36, l / 2);
    return t;
  },
});

/** A pair of rails on sleepers. */
export const railTrack = piece({
  id: 'fac_rail_track',
  name: 'Rails',
  shelf: 'industry',
  sits: 'ground',
  params: { l: size('Length', 8, 1, 32), w: size('Gauge', 1.75, 0.75, 4), n: count('Sleepers', 7, 1, 24) },
  build(o, m) {
    const x = o.w / 2;
    for (let k = 0; k < o.n; k++)
      m.part('sleeper', 'wood', (t) => {
        const z = -o.l / 2 + ((k + 0.5) * o.l) / o.n;
        box(t, -x * 1.45, x * 1.45, 0, 0.2, z - 0.18, z + 0.18, ['y-']);
      });
    for (const e of [-1, 1])
      m.part('rail', 'metal', (t) => box(t, e * x - 0.09, e * x + 0.09, 0, 0.34, -o.l / 2, o.l / 2, ['y-']));
  },
});

/** New pots set out to dry in rows, tall and squat by turns. */
export const potRow = piece({
  id: 'fac_pot_row',
  name: 'Rows of pots',
  shelf: 'industry',
  sits: 'ground',
  params: {
    n: count('Along', 4, 1, 10),
    rows: count('Rows', 2, 1, 5),
    s: size('Size', 1, 0.5, 4),
    skin: pick('Colour', ['roof', 'wall', 'wall_alt', 'accent', 'awning', 'sign', 'trim'], 'accent'),
    second: pick('Every other one', ['trim', 'awning', 'sign', 'accent', 'roof', 'wall_alt'], 'awning'),
  },
  build(o, m) {
    const s = o.s;
    const tall: P2[] =
      s < 2
        ? [
            [0.27, 0],
            [0.44, 0.42],
            [0.31, 0.92],
            [0, 0.84],
          ]
        : [
            [0.26, 0],
            [0.44, 0.42],
            [0.3, 0.78],
            [0.38, 0.95],
            [0, 0.85],
          ];
    const squat: P2[] = [
      [0.28, 0],
      [0.46, 0.5],
      [0.5, 0.62],
      [0, 0.52],
    ];
    for (let j = 0; j < o.rows; j++)
      for (let i = 0; i < o.n; i++) {
        const odd = (i + j) % 2 === 1;
        m.part('pot', odd ? o.second : o.skin, (t) =>
          lathe(
            t,
            (odd ? squat : tall).map(([r, y]) => [r * s, y * s] as P2),
            6,
            (i - (o.n - 1) / 2) * s * 1.12,
            (j - (o.rows - 1) / 2) * s * 1.12,
          ),
        );
      }
  },
});

/** Round tins stacked in a pile, each with a band of colour. */
export const tinStack = piece({
  id: 'fac_tin_stack',
  name: 'Pile of tins',
  shelf: 'industry',
  sits: 'ground',
  params: {
    n: count('Along the ground', 3, 1, 6),
    tiers: count('Layers', 3, 1, 5),
    r: size('Radius', 0.5, 0.25, 3, 0.05),
    h: size('Each as high as', 1, 0.25, 6),
    skin: pick('Tins', ['metal', 'trim', 'sign', 'accent'], 'metal'),
    band: pick('Bands', ['awning', 'sign', 'accent', 'trim'], 'awning'),
  },
  build(o, m) {
    for (let j = 0; j < Math.min(o.tiers, o.n); j++)
      for (let i = 0; i < o.n - j; i++) {
        const x = (i - (o.n - j - 1) / 2) * o.r * 2.08;
        const y = j * o.h;
        m.part('tin', o.skin, (t) =>
          lathe(
            t,
            [
              [o.r, y],
              [o.r, y + o.h],
              [0, y + o.h],
            ],
            8,
            x,
            0,
          ),
        );
        m.part('tin_band', o.band, (t) =>
          lathe(
            t,
            [
              [o.r + 0.04, y + o.h * 0.22],
              [o.r + 0.04, y + o.h * 0.78],
            ],
            8,
            x,
            0,
          ),
        );
      }
  },
  host(o) {
    const t: Tris = [];
    box(t, -99, 99, -2, 0, -99, 99);
    // The layer below holds the one above.
    for (let j = 1; j < (o.tiers as number); j++) {
      const y = j * (o.h as number);
      box(t, -99, 99, y - 0.05, y, -99, 99);
    }
    return t;
  },
});
