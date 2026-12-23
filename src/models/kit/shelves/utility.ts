import { TRI_FAR, TRI_NEAR, TRI_SKY } from '../../baked';
import { cos, hypot, sin } from '../../maths';
import type { Role } from '../../roles';
import {
  box,
  cap,
  lathe,
  loft,
  ngon,
  plan,
  prismX,
  prismY,
  prismZ,
  quad,
  rect,
  type P2,
  type Tris,
  type V3,
} from '../geometry';
import { windowInto } from '../openings';
import { count, pick, piece, size, yes, type Maker } from '../piece';
import { FINE, ball, leant, spun } from './factories';

/**
 * What the city's power, water and waste needed that the kit had not. For the light: fat striped chimneys, a gas
 * ring, tanks like balls, cooling towers with a cloud on top, a pinwheel, flowers of solar panels, rings of mirrors
 * and the sun they feed. For the water: a giant tap, a wheel of buckets, a leaking pipe, wash tubs full of foam,
 * a privy, tank lids and reeds. For the rubbish: a heap that grows, a digger, a bin lorry, gulls, bins as tall
 * as houses and an arcade's grabber.
 *
 * What must be known from across the city says itself what stands in for it there (`drawn`); what the skyline may
 * leave out is a part of its own. Glass that lights is one part at every distance: each part is lit or dark on its
 * own, so a stand-in for it could be dark while it is lit.
 */

const COLOUR = ['awning', 'sign', 'accent', 'trim', 'door', 'metal', 'wood'] as const;
const SKINS = [...COLOUR, 'wall', 'wall_alt', 'roof'] as const;

const TURN = Math.PI * 2;

type Make = (t: Tris) => void;

/** One part, and what is drawn in its place from afar and on the skyline, where it says (null: nothing). */
function drawn(m: Maker, name: string, role: Role, near: Make, sky?: Make | null, far?: Make): void {
  if (!m.levels || (!far && sky === undefined)) return m.part(name, role, near);
  m.only(TRI_NEAR | (far ? 0 : TRI_FAR) | (sky === undefined ? TRI_SKY : 0), () => m.part(name, role, near));
  // (Smoke rises from each part called a smoke stack: from the one close up, and not from its stand-ins too.)
  const as = name === 'smoke_stack' ? 'stack_far' : name;
  if (far) m.only(TRI_FAR, () => m.part(as, role, far), true);
  if (sky) m.only(TRI_SKY, () => m.part(as, role, sky), true);
}

/** Close up and from afar, and not on the skyline. */
const nearer = (m: Maker, name: string, role: Role, make: Make): void => drawn(m, name, role, make, null);

/** Close up only. */
const fine = (m: Maker, role: Role, make: Make): void => m.part(FINE, role, make);

const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const mix = (a: V3, b: V3, k: number): V3 => add(a, [b[0] - a[0], b[1] - a[1], b[2] - a[2]], k);
const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const dot = (a: V3, b: V3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: V3): V3 => {
  const l = hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const less = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

/** `n` points about a line through `at`, anticlockwise seen from where the line goes; the first is along `side`. */
function about(at: V3, along: V3, side: V3, r: number, n: number, from = 0.5): V3[] {
  const v = cross(along, side);
  return Array.from({ length: n }, (_, i) => {
    const a = ((i + from) * TURN) / n;
    return add(add(at, side, cos(a) * r), v, sin(a) * r);
  });
}

/** Any way square to a line. */
const beside = (d: V3): V3 => unit(cross(d, Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [0, 0, 1]));

/** A bar from one point to another, `n` sides, closed at both ends. */
function bar(t: Tris, a: V3, b: V3, r: number, n = 4, to = r): void {
  const d = unit(less(b, a));
  const u = beside(d);
  const k = 1 / cos(Math.PI / n);
  const [p, q] = [about(a, d, u, r * k, n), about(b, d, u, to * k, n)];
  loft(t, [p, q]);
  cap(t, p, [-d[0], -d[1], -d[2]]);
  cap(t, q, d);
}

/** A leg from the ground up to a point, square, its foot flat on the ground and its head level. */
function leg(t: Tris, foot: V3, head: V3, r: number): void {
  const ring = ([x, y, z]: V3): V3[] => rect(r * 2, r * 2).map(([u, v]) => [x + u, y, z + v]);
  loft(t, [ring(foot), ring(head)]);
  cap(t, ring(head), [0, 1, 0]);
}

/** A bent pipe along points that lie in one upright plane, `side` square to it; closed at both ends. */
function pipe(t: Tris, way: readonly V3[], r: readonly number[], n: number, side: V3): void {
  const last = way.length - 1;
  const dir = (i: number): V3 => unit(less(way[Math.min(last, i + 1)]!, way[Math.max(0, i - 1)]!));
  const k = 1 / cos(Math.PI / n);
  const rings = way.map((p, i) => about(p, dir(i), side, r[i]! * k, n));
  loft(t, rings);
  const [a, b] = [dir(0), dir(last)];
  cap(t, rings[0]!, [-a[0], -a[1], -a[2]]);
  cap(t, rings[last]!, b);
}

/** A triangle turned to look away from a point inside what it is a side of. */
function away(t: Tris, a: V3, b: V3, c: V3, from: V3): void {
  const n = cross(less(b, a), less(c, a));
  if (dot(n, less(a, from)) >= 0) t.push(...a, ...b, ...c);
  else t.push(...a, ...c, ...b);
}

/** A closed solid of four corners. */
function tetra(t: Tris, a: V3, b: V3, c: V3, d: V3): void {
  const mid = mix(mix(a, b, 0.5), mix(c, d, 0.5), 0.5);
  away(t, a, b, c, mid);
  away(t, a, b, d, mid);
  away(t, b, c, d, mid);
  away(t, c, a, d, mid);
}

/** A round solid, foot and top closed: [radius, y] going up. */
const drum = (t: Tris, line: readonly P2[], n: number, x = 0, z = 0): void =>
  lathe(t, [[0, line[0]![1]], ...line, [0, line[line.length - 1]![1]]], n, x, z);

/** An upright ring facing the road: its middle, outer and inner radius, from z0 back to z1, in `n` flats. */
function hoop(t: Tris, [cx, cy]: P2, R: number, r: number, z0: number, z1: number, n: number, thin = false) {
  const at = (q: number, i: number, z: number): V3 => {
    const a = ((i + 0.5) * TURN) / n;
    return [cx + cos(a) * q, cy + sin(a) * q, z];
  };
  for (let i = 0; i < n; i++) {
    quad(t, at(R, i, z1), at(R, i + 1, z1), at(r, i + 1, z1), at(r, i, z1));
    quad(t, at(R, i + 1, z0), at(R, i, z0), at(r, i, z0), at(r, i + 1, z0));
    if (thin) continue;
    quad(t, at(R, i, z1), at(R, i, z0), at(R, i + 1, z0), at(R, i + 1, z1));
    quad(t, at(r, i, z0), at(r, i, z1), at(r, i + 1, z1), at(r, i + 1, z0));
  }
}

const around = (n: number, r: number, from = 0): P2[] =>
  Array.from({ length: n }, (_, i) => {
    const a = from + (i * TURN) / n;
    return [cos(a) * r, sin(a) * r] as P2;
  });

/** Triangles turned about the upright axis by an angle, then moved. */
function put(out: Tris, t: Tris, angle: number, at: V3 = [0, 0, 0]): void {
  const [c, s] = [cos(angle), sin(angle)];
  for (let i = 0; i < t.length; i += 3)
    out.push(t[i]! * c + t[i + 2]! * s + at[0], t[i + 1]! + at[1], -t[i]! * s + t[i + 2]! * c + at[2]);
}

/** A round shape's radius at a height, along straight lines between the points of its outline. */
const along =
  (line: readonly P2[]) =>
  (y: number): number => {
    let k = 0;
    while (k + 2 < line.length && line[k + 1]![1] < y) k++;
    const [a, b] = [line[k]!, line[k + 1]!];
    return a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1] || 1);
  };

/** A stripe painted round a round shape from one height to another, over any corner of its outline between them. */
function stripe(t: Tris, line: readonly P2[], y0: number, y1: number, n: number, by = 0.08): void {
  const r = along(line);
  const knees = line.filter(([, y]) => y > y0 + 0.01 && y < y1 - 0.01).map(([q, y]): P2 => [q + by, y]);
  lathe(t, [[r(y0) + by, y0], ...knees, [r(y1) + by, y1]], n);
}

/** Numbers that look thrown, the same every time. */
const dice = (k: number): number => {
  const s = Math.imul(k + 11, 0x9e3779b1) >>> 0;
  return ((s ^ (s >>> 13)) % 1000) / 1000;
};

// ---------------------------------------------------------------- what they all have

/** The keeper's lodge every one of them has at its gate: the city's stone, a green copper hat, a door and lit windows. */
export const lodge = piece({
  id: 'util_lodge',
  name: 'Keeper’s lodge',
  shelf: 'walls',
  sits: 'ground',
  params: {
    w: size('Width', 5, 3, 12),
    d: size('Depth', 4, 2.5, 10),
    h: size('Height of the walls', 3.25, 2.75, 6),
    rise: size('Roof climbs', 1.75, 0.5, 5),
    skin: pick('Walls', ['wall', 'wall_alt', 'trim', 'accent'], 'wall'),
    roof: pick('Roof', ['roof', 'accent', 'metal', 'awning'], 'roof'),
    knob: pick('Knob on the roof', ['none', 'sign', 'trim', 'accent'], 'sign'),
    windows: count('Windows on each side', 1, 0, 3),
  },
  build(o, m) {
    const [x, z] = [o.w / 2, o.d / 2];
    m.part('wall', o.skin, (t) => box(t, -x, x, 0, o.h, -z, z, ['y-', 'y+']));
    nearer(m, 'plinth', 'trim', (t) => {
      box(t, -x - 0.12, x + 0.12, 0, 0.35, -z - 0.12, z + 0.12, ['y-']);
    });
    const e = 0.45;
    const ring = (kx: number, kz: number, y: number): V3[] => rect(kx * 2, kz * 2).map(([u, v]) => [u, y, v]);
    // A little sweep in it: steep at the top, out over the walls at the foot.
    const [kx, kz] = [x * 0.52, z * 0.52];
    const eaves = ring(x + e, z + e, o.h);
    const peak = ring(Math.max(0, x - z) * 0.6 + 0.12, 0.12, o.h + 0.2 + o.rise);
    const bend = ring(kx, kz, o.h + 0.2 + o.rise * 0.42);
    drawn(
      m,
      'roof',
      o.roof,
      (t) => {
        cap(t, eaves, [0, -1, 0]);
        loft(t, [eaves, ring(x + e, z + e, o.h + 0.2), bend, peak]);
        cap(t, peak, [0, 1, 0]);
      },
      (t) => loft(t, x + z > 6 ? [eaves, bend, peak] : [eaves, peak]),
    );
    if (o.knob !== 'none')
      nearer(m, 'roof_knob', o.knob, (t) => {
        const y = o.h + 0.15 + o.rise;
        lathe(
          t,
          [
            [0, y - 0.1],
            [0.3, y + 0.25],
            [0, y + 0.75],
          ],
          5,
        );
      });
    const look = { w: 1.1, h: 1.4, top: 'square', frame: 'flat', bars: 'none' } as const;
    const pane = (at: V3, turn: number) =>
      m.at({ at, turn }, () => windowInto(m, { ...look, sill: false, shutters: false }));
    for (let k = 0; k < o.windows; k++) {
      const s = (k - (o.windows - 1) / 2) * (o.d / o.windows);
      pane([x, 1.15, s], 6);
      pane([-x, 1.15, s], 2);
      pane([(k - (o.windows - 1) / 2) * (o.w / o.windows), 1.15, z], 4);
    }
    // The door by one side of the front, and a window by the other.
    const way = o.w >= 4 ? o.w * 0.2 : 0;
    if (o.w >= 4 && o.windows) pane([way + 0.15, 1.15, -z], 0);
    m.part('door_frame', 'frame', (t) =>
      box(t, -way - 0.75, -way + 0.75, 0, 2.45, -z - 0.1, -z, ['y-', 'z+']),
    );
    m.part('door', 'door', (t) =>
      quad(
        t,
        [-way + 0.55, 0.1, -z - 0.14],
        [-way - 0.55, 0.1, -z - 0.14],
        [-way - 0.55, 2.25, -z - 0.14],
        [-way + 0.55, 2.25, -z - 0.14],
      ),
    );
  },
});

/** A tall chimney in fat stripes, its mouth black with soot. Smoke comes out of its top. */
export const stripedStack = piece({
  id: 'util_striped_stack',
  name: 'Striped chimney',
  shelf: 'industry',
  sits: 'ground',
  params: {
    r: size('Radius at the foot', 3, 0.75, 7),
    h: size('Height', 48, 6, 70),
    stripes: count('Stripes', 3, 0, 7),
    from: size('Stripes start', 0.35, 0, 0.8, 0.05),
    sides: count('Sides', 10, 6, 14),
    skin: pick('Colour', SKINS, 'trim'),
    stripe: pick('Stripes’ colour', SKINS, 'awning'),
    top: pick('Mouth', ['none', ...COLOUR], 'metal'),
    foot: pick('Foot', ['none', ...SKINS], 'none'),
  },
  build(o, m) {
    const { r, h, sides: n } = o;
    const line: P2[] = [
      [r, 0],
      [r * 0.74, h * 0.35],
      [r * 0.62, h * 0.97],
    ];
    const lip = r * 0.74;
    // (A great one is as round on the skyline: it is what is seen of the works from across the city.)
    const great = r >= 2.5;
    const few = great ? n : 6;
    drawn(
      m,
      'smoke_stack',
      o.skin,
      (t) =>
        lathe(
          t,
          [
            [0, 0],
            ...line,
            [lip, h * 0.985],
            [lip, h],
            [lip * 0.72, h],
            [lip * 0.72, h - r * 0.5],
            [0, h - r * 0.5],
          ],
          n,
        ),
      (t) => lathe(t, great ? [...line, [0, h * 0.97]] : [line[0]!, line[1]!, [lip * 0.9, h], [0, h]], few),
    );
    const at = (k: number) => h * (o.from + (0.93 - o.from) * k);
    for (let k = 0; k < o.stripes; k++) {
      // The highest just under the mouth, each as tall as the gap under it.
      const step = 1 / (o.stripes - 0.5);
      const y1 = at(1 - k * step);
      const y0 = at(Math.max(0, 1 - (k + 0.5) * step));
      drawn(
        m,
        'stack_stripe',
        o.stripe,
        (t) => stripe(t, line, y0, y1, n),
        great ? undefined : (t) => stripe(t, line, y0, y1, few, r * 0.05 + 0.1),
      );
    }
    if (o.top !== 'none')
      drawn(
        m,
        'stack_soot',
        o.top,
        (t) =>
          lathe(
            t,
            [
              [along(line)(h * 0.93) + 0.05, h * 0.93],
              [lip + 0.1, h * 0.985],
              [lip + 0.1, h + 0.05],
              [lip * 0.7, h + 0.05],
              [lip * 0.7, h - r * 0.3],
              [0, h - r * 0.3],
            ],
            n,
          ),
        (t) =>
          lathe(
            t,
            great
              ? [
                  [along(line)(h * 0.93) + 0.05, h * 0.93],
                  [lip + 0.1, h * 0.985],
                  [lip + 0.1, h + 0.05],
                  [0, h + 0.05],
                ]
              : [
                  [lip * 0.98, h * 0.93],
                  [lip * 0.98, h + 0.1],
                  [0, h + 0.1],
                ],
            few,
          ),
      );
    if (o.foot !== 'none')
      m.part('stack_base', o.foot, (t) =>
        lathe(
          t,
          [
            [r * 1.3, 0],
            [r * 1.3, r * 0.5],
            [r * 1.08, r * 0.75],
            [along(line)(r * 0.75) - 0.02, r * 0.75],
          ],
          n,
        ),
      );
  },
});

/** A covered belt on legs, climbing from the front to the back, its windows lit at night. */
export const conveyor = piece({
  id: 'util_conveyor',
  name: 'Conveyor',
  shelf: 'industry',
  sits: 'ground',
  params: {
    run: size('Length along the ground', 14, 3, 40),
    from: size('Foot’s height', 1, 0, 30),
    to: size('Head’s height', 12, 0, 50),
    w: size('Width', 2.25, 1, 6),
    legs: count('Pairs of legs', 2, 0, 5),
    covered: yes('Covered', true),
    skin: pick('Colour', SKINS, 'metal'),
    roof: pick('Roof', SKINS, 'roof'),
    leg: pick('Legs', COLOUR, 'metal'),
    load: pick('What it carries', COLOUR, 'accent'),
  },
  build(o, m) {
    const { run, w } = o;
    const x = w / 2;
    const y = (z: number) => o.from + ((o.to - o.from) * z) / run;
    const deep = o.covered ? w * 0.85 : 0.5;
    const side = (a: number, b: number, z0 = 0, z1 = run): P2[] => [
      [z0, y(z0) + a],
      [z1, y(z1) + a],
      [z1, y(z1) + b],
      [z0, y(z0) + b],
    ];
    m.part('conveyor', o.skin, (t) => prismX(t, side(0, deep), -x, x));
    if (o.covered) {
      const e = 0.2;
      drawn(m, 'conveyor_roof', o.roof, (t) => {
        const ring = (z: number): V3[] => [
          [x + e, y(z) + deep, z],
          [0, y(z) + deep + w * 0.42, z],
          [-x - e, y(z) + deep, z],
        ];
        const [a, b] = [ring(-e), ring(run + e)];
        loft(t, [a, b]);
        cap(t, a, [0, 0, -1]);
        cap(t, b, [0, 0, 1]);
      });
      const long = hypot(run, o.to - o.from);
      const n = Math.min(8, Math.max(1, Math.round(long / 4.5)));
      for (const s of [-1, 1])
        for (let k = 0; k < n; k++)
          m.in('window', () =>
            m.part('window_glass', 'glass', (t) => {
              const [z0, z1] = [((k + 0.28) * run) / n, ((k + 0.72) * run) / n];
              const p: V3[] = [
                [s * (x + 0.05), y(z0) + deep * 0.42, z0],
                [s * (x + 0.05), y(z1) + deep * 0.42, z1],
                [s * (x + 0.05), y(z1) + deep * 0.8, z1],
                [s * (x + 0.05), y(z0) + deep * 0.8, z0],
              ];
              if (s < 0) quad(t, p[0]!, p[1]!, p[2]!, p[3]!);
              else quad(t, p[3]!, p[2]!, p[1]!, p[0]!);
            }),
          );
    } else
      for (const [name, a, b, c] of [
        ['belt', -x * 0.8, x * 0.8, 0.12],
        ['belt_load', -x * 0.45, x * 0.45, 0.6],
      ] as const)
        nearer(m, name, name === 'belt' ? 'metal' : o.load, (t) =>
          prismX(t, side(deep - 0.05, deep + c, run * 0.06, run * 0.94), a, b),
        );
    for (let k = 0; k < o.legs; k++) {
      const z = (run * (k + 0.8)) / (o.legs + 0.5);
      const top = y(z) + 0.1;
      if (z > run || top < 0.75) continue;
      m.part('conveyor_leg', o.leg, (t) => {
        const q = Math.min(0.35, w * 0.14);
        for (const s of [-1, 1]) leg(t, [s * x * 1.35, 0, z], [s * x * 0.8, top, z], q);
      });
      if (top > 4)
        nearer(m, 'leg_tie', o.leg, (t) => {
          const q = Math.min(0.2, w * 0.08);
          bar(t, [-x * 1.1, top * 0.45, z], [x * 1.1, top * 0.45, z], q);
        });
    }
  },
});

// ---------------------------------------------------------------- power

/** A gas ring as on a cooker, big enough for a giant's kettle, all alight. */
export const gasRing = piece({
  id: 'util_gas_ring',
  name: 'Giant gas ring',
  shelf: 'industry',
  sits: 'top',
  params: {
    r: size('Radius', 5, 1.5, 12),
    h: size('Flames’ height', 4, 0.75, 14),
    flames: count('Flames', 12, 6, 20),
    skin: pick('Burner', COLOUR, 'metal'),
    cap: pick('Its cap', COLOUR, 'accent'),
    prongs: yes('Pan stand', true),
  },
  build(o, m) {
    const { r, h, flames: n } = o;
    const y = r * 0.3;
    m.part('burner', o.skin, (t) =>
      drum(
        t,
        [
          [r * 0.94, 0],
          [r, y * 0.35],
          [r * 0.82, y],
        ],
        12,
      ),
    );
    m.part('burner_cap', o.cap, (t) =>
      drum(
        t,
        [
          [r * 0.5, y - 0.05],
          [r * 0.5, y + r * 0.1],
          [r * 0.36, y + r * 0.18],
        ],
        12,
      ),
    );
    /** A flame: fat below its middle, its tip blown a little round the ring. */
    const flame = (t: Tris, i: number, rr: number, tall: number, wide: number, k: number) => {
      const a = ((i + 0.5) * TURN) / n;
      const [c, q] = [cos(a), sin(a)];
      const at = (w: number, f: number, out: number, round: number): V3[] => {
        const mid: V3 = [c * (rr + out) - q * round, y + tall * f, q * (rr + out) + c * round];
        return w ? about(mid, [0, 1, 0], [c, 0, q], w, k, 0) : [mid];
      };
      const foot = at(wide * 0.45, -0.02, 0, 0);
      loft(t, [
        foot,
        at(wide, 0.24, wide * 0.5, 0),
        at(wide * 0.62, 0.58, wide * 0.35, -wide * 0.25),
        at(0, 1, -wide * 0.1, wide * 0.3),
      ]);
      cap(t, foot, [0, -1, 0]);
    };
    const wide = Math.min((r * 0.68 * TURN) / n, h * 1.2) * 0.44;
    // Every other flame a pane of its own, the same from any distance: if one half is out the other is not.
    m.part('flame_lobby', 'shop_glass', (t) => {
      for (let i = 0; i < n; i += 2) flame(t, i, r * 0.68, h, wide, 4);
    });
    nearer(m, 'flame_lobby', 'shop_glass', (t) => {
      for (let i = 1; i < n; i += 2) flame(t, i, r * 0.68, h * 0.78, wide, 4);
    });
    if (!o.prongs) return;
    nearer(m, 'pan_stand', o.skin, (t) => {
      const w = Math.max(0.12, r * 0.05);
      for (let k = 0; k < 4; k++) {
        const one: Tris = [];
        prismZ(
          one,
          [
            [r * 0.86, 0.02],
            [r * 1.12, 0.02],
            [r * 1.12, y + h * 0.42],
            [r * 0.72, y + h * 0.42],
            [r * 0.72, y + h * 0.42 - w * 2.4],
            [r * 0.9, y + h * 0.3 - w * 2.4],
          ],
          -w,
          w,
        );
        put(t, one, ((k + 0.5) * TURN) / 4);
      }
    });
  },
});

/** A tank like a great ball on legs, with a belt round its middle. */
export const ballTank = piece({
  id: 'util_ball_tank',
  name: 'Ball tank',
  shelf: 'industry',
  sits: 'ground',
  params: {
    r: size('Radius', 4, 1, 10),
    legs: size('Clear of the ground', 1.5, 0.25, 6),
    skin: pick('Colour', SKINS, 'trim'),
    belt: pick('Belt', ['none', ...COLOUR], 'awning'),
    leg: pick('Legs', COLOUR, 'metal'),
  },
  build(o, m) {
    const { r } = o;
    const y = o.legs + r;
    drawn(
      m,
      'ball_tank',
      o.skin,
      (t) => ball(t, [0, y, 0], [r, r, r], 12, 6),
      (t) => ball(t, [0, y, 0], [r, r, r], 7, 4),
    );
    if (o.belt !== 'none') {
      // Round it where the ball's facets meet, a flat of its own to each.
      const [a, b] = [r * 1.035, r * 0.2];
      drawn(
        m,
        'tank_belt',
        o.belt,
        (t) =>
          lathe(
            t,
            [
              [r * 0.935, y - b],
              [a, y - b],
              [a, y + b],
              [r * 0.935, y + b],
            ],
            12,
          ),
        (t) =>
          lathe(
            t,
            [
              [a, y - b],
              [a, y + b],
            ],
            7,
          ),
      );
    }
    drawn(
      m,
      'tank_leg',
      o.leg,
      (t) => {
        for (let k = 0; k < 6; k++) {
          const a = ((k + 0.5) * TURN) / 6;
          const [c, s] = [cos(a), sin(a)];
          leg(
            t,
            [c * r * 0.92, 0, s * r * 0.92],
            [c * r * 0.86, y - r * 0.12, s * r * 0.86],
            r * 0.055 + 0.05,
          );
        }
      },
      (t) =>
        lathe(
          t,
          [
            [r * 0.6, 0],
            [r * 0.6, y - r * 0.6],
          ],
          4,
        ),
    );
    nearer(m, 'tank_top', o.leg, (t) =>
      drum(
        t,
        [
          [r * 0.2, y + r * 0.96],
          [r * 0.2, y + r * 1.08],
        ],
        8,
      ),
    );
  },
});

/** A cooling tower: wide at the foot, in at the waist, painted round with stripes or bunting. */
export const coolingTower = piece({
  id: 'util_cooling_tower',
  name: 'Cooling tower',
  shelf: 'industry',
  sits: 'ground',
  params: {
    r: size('Radius at the foot', 11, 3, 16),
    h: size('Height', 40, 8, 60),
    sides: count('Sides', 16, 10, 20),
    paint: pick('Painted with', ['nothing', 'stripes', 'bunting'], 'bunting'),
    skin: pick('Colour', SKINS, 'trim'),
    a: pick('First paint', COLOUR, 'awning'),
    b: pick('Second paint', COLOUR, 'sign'),
    mouth: pick('Inside', COLOUR, 'metal'),
  },
  build(o, m) {
    const { r, h, sides: n } = o;
    const line = (
      [
        [1, 0],
        [0.82, 0.24],
        [0.68, 0.5],
        [0.62, 0.72],
        [0.65, 0.88],
        [0.7, 1],
      ] as P2[]
    ).map(([q, y]): P2 => [q * r, y * h]);
    const thick = Math.max(0.3, r * 0.06);
    const deep = h * 0.93;
    drawn(
      m,
      'cooling_tower',
      o.skin,
      (t) => lathe(t, [[0, 0], ...line, [r * 0.7 - thick, h], [r * 0.66 - thick, deep], [0, deep]], n),
      (t) => lathe(t, [line[0]!, line[1]!, line[3]!, line[5]!, [0, h - 0.5]], 9),
    );
    nearer(m, 'tower_mouth', o.mouth, (t) =>
      cap(
        t,
        ngon(n, r * 0.65 - thick).map(([x, z]): V3 => [x, deep + 0.06, z]),
        [0, 1, 0],
      ),
    );
    // Arches it draws its breath through, all round its foot.
    const flat = along(line);
    nearer(m, 'tower_arch', o.mouth, (t) => {
      const ring = (y: number, by: number) => plan(ngon(n, flat(y) + by));
      const [low, high] = [ring(0, 0.07), ring(h * 0.075, 0.07)];
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const p = (q: P2[], k: number, y: number): V3 => [
          q[i]![0] + (q[j]![0] - q[i]![0]) * k,
          y,
          q[i]![1] + (q[j]![1] - q[i]![1]) * k,
        ];
        quad(t, p(low, 0.22, 0), p(low, 0.78, 0), p(high, 0.78, h * 0.055), p(high, 0.22, h * 0.055));
        t.push(...p(high, 0.22, h * 0.055), ...p(high, 0.78, h * 0.055), ...p(high, 0.5, h * 0.075));
      }
    });
    if (o.paint === 'stripes')
      for (const [k, [y0, y1]] of (
        [
          [0.52, 0.6],
          [0.63, 0.71],
          [0.74, 0.82],
        ] as P2[]
      ).entries())
        drawn(
          m,
          'tower_paint',
          k % 2 ? o.b : o.a,
          (t) => stripe(t, line, y0 * h, y1 * h, n),
          (t) => stripe(t, line, y0 * h, y1 * h, 9, r * 0.03),
        );
    if (o.paint === 'bunting') {
      // A line round its shoulders and flags hung from it, in two colours turn about.
      const [y1, y0] = [h * 0.86, h * 0.735];
      const flags = (t: Tris, odd: number, sides: number, by: number) => {
        const [up, low] = [plan(ngon(sides, flat(y1) + by)), plan(ngon(sides, flat(y0) + by))];
        for (let i = odd; i < sides; i += 2) {
          const j = (i + 1) % sides;
          const mid: V3 = [(low[i]![0] + low[j]![0]) / 2, y0, (low[i]![1] + low[j]![1]) / 2];
          t.push(...mid, up[j]![0], y1, up[j]![1], up[i]![0], y1, up[i]![1]);
        }
      };
      const half = n % 2 ? n - 1 : n;
      for (const [k, skin] of [o.a, o.b].entries())
        drawn(
          m,
          'tower_paint',
          skin,
          (t) => flags(t, k, half, 0.09 + (n - half) * r * 0.02),
          (t) => flags(t, k, 10, r * 0.035),
        );
      drawn(
        m,
        'tower_line',
        o.a,
        (t) => stripe(t, line, h * 0.86, h * 0.89, n, 0.12),
        (t) => stripe(t, line, h * 0.85, h * 0.9, 9, r * 0.04),
      );
      drawn(
        m,
        'tower_line',
        o.b,
        (t) => stripe(t, line, h * 0.3, h * 0.34, n, 0.1),
        (t) => stripe(t, line, h * 0.29, h * 0.35, 9, r * 0.05),
      );
    }
  },
});

/** A cloud of clean steam, fat and white, to sit in the mouth of a cooling tower. */
export const steamCloud = piece({
  id: 'util_steam_cloud',
  name: 'Cloud of steam',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    r: size('Radius', 7, 1, 16),
    puffs: count('Puffs round it', 5, 3, 8),
    drift: size('Drifts', 0.25, -1, 1, 0.05),
    skin: pick('Colour', COLOUR, 'trim'),
  },
  build(o, m) {
    const { r } = o;
    const k = o.drift * r;
    // Its foot sunk in what it rises from, so it never hangs in the air, and its puffs out over the rim.
    drawn(
      m,
      'cloud',
      o.skin,
      (t) => ball(t, [k * 0.2, r * 0.55, 0], [r * 0.85, r * 0.72, r * 0.82], 9, 5),
      (t) => ball(t, [k * 0.3, r * 0.6, 0], [r * 1.15, r * 0.7, r * 1.1], 7, 4),
    );
    m.part('cloud_top', o.skin, (t) => ball(t, [k, r * 1.2, r * 0.08], [r * 0.56, r * 0.52, r * 0.54], 7, 5));
    for (let i = 0; i < o.puffs; i++) {
      const a = (i * TURN) / o.puffs + 0.4;
      const q = r * (0.46 + 0.16 * dice(i * 2 + 1));
      nearer(m, 'cloud_puff', o.skin, (t) =>
        ball(
          t,
          [cos(a) * r * 0.74 + k * 0.3, r * (0.62 + 0.3 * dice(i + 5)), sin(a) * r * 0.72],
          [q, q * 0.88, q],
          7,
          4,
        ),
      );
    }
  },
});

/** A paper windmill on a stick, taller than a house: sails folded from two-sided paper round a button. */
export const pinwheel = piece({
  id: 'util_pinwheel',
  name: 'Giant pinwheel',
  shelf: 'industry',
  sits: 'ground',
  params: {
    h: size('Height of its middle', 25, 4, 60),
    r: size('Radius of the sails', 7.75, 1.5, 20),
    sails: count('Sails', 8, 4, 12),
    stripes: count('Stripes on the stick', 5, 0, 12),
    a: pick('First sail', COLOUR, 'awning'),
    b: pick('Second sail', COLOUR, 'sign'),
    c: pick('Third sail', COLOUR, 'accent'),
    d: pick('Fourth sail', COLOUR, 'door'),
    fold: pick('Back of the paper', COLOUR, 'trim'),
    heart: pick('Button', COLOUR, 'sign'),
    pole: pick('Stick', COLOUR, 'trim'),
    stripe: pick('Stripes', COLOUR, 'accent'),
  },
  build(o, m) {
    const { h, r, sails: n } = o;
    const p = 0.35 + r * 0.075;
    const line: P2[] = [
      [p, 0],
      [p * 0.62, h + p],
    ];
    drawn(
      m,
      'mast',
      o.pole,
      (t) => lathe(t, [...line, [0, h + p * 1.6]], 8),
      (t) => lathe(t, [...line, [0, h + p * 1.6]], 5),
    );
    for (let k = 0; k < o.stripes; k++) {
      const [y0, y1] = [(h * (k + 0.25)) / (o.stripes + 0.4), (h * (k + 0.75)) / (o.stripes + 0.4)];
      if (y1 > h - r * 0.16) break;
      drawn(
        m,
        'mast_stripe',
        o.stripe,
        (t) => stripe(t, line, y0, y1, 8, 0.05),
        k % 2 ? null : (t) => stripe(t, line, y0, y1, 5, 0.1),
      );
    }
    // Clear of the stick, so it could turn.
    const back = -p * 0.62 - 0.35;
    const out = r * 0.2 + 0.1;
    m.in('rotor', () => {
      const at = (q: number, a: number, z: number): V3 => [cos(a) * q, h + sin(a) * q, z];
      const step = TURN / n;
      const sail = (i: number): [V3, V3, V3, V3] => {
        const a = i * step + Math.PI / 2;
        return [
          at(r * 0.05, a, back - 0.1),
          at(r, a, back),
          at(r * 0.5, a + step * 0.98, back),
          at(r * 0.66, a + step * 0.5, back - out),
        ];
      };
      [o.a, o.b, o.c, o.d].forEach((skin, k) =>
        m.part('sail', skin, (t) => {
          for (let i = k; i < n; i += 4) tetra(t, ...sail(i));
        }),
      );
      // The other side of the paper, where each sail is folded over to the middle.
      m.part('sail_fold', o.fold, (t) => {
        for (let i = 0; i < n; i++) {
          const [c, tip, low, high] = sail(i);
          const mid = mix(mix(c, tip, 0.5), mix(low, high, 0.5), 0.5);
          // Drawn in a little from the sail's own edges, and just clear of it.
          const heart = mix(mix(low, high, 0.5), c, 1 / 3);
          const lift = (v: V3): V3 => add(mix(v, heart, 0.08), [0, 0, -1], Math.min(0.05, r * 0.01));
          away(t, lift(c), lift(low), lift(high), [mid[0], mid[1], 5]);
        }
      });
      m.part('hub', o.heart, (t) =>
        spun(
          t,
          'z',
          [
            [0, back - out * 0.62 - r * 0.1],
            [r * 0.1, back - out * 0.62 - r * 0.07],
            [r * 0.15, back - out * 0.62],
            [r * 0.15, back - 0.05],
            [r * 0.08, back + 0.02],
            [0, back + 0.02],
          ],
          8,
          [0, h, 0],
        ),
      );
    });
    nearer(m, 'axle', o.heart, (t) =>
      spun(
        t,
        'z',
        [
          [0, back - 0.02],
          [p * 0.45, back - 0.02],
          [p * 0.45, p * 0.62 + 0.3],
          [0, p * 0.62 + 0.3],
        ],
        6,
        [0, h, 0],
      ),
    );
  },
});

/** A flower whose petals are solar panels, its gold heart turned to the sun. */
export const solarFlower = piece({
  id: 'util_solar_flower',
  name: 'Solar flower',
  shelf: 'industry',
  sits: 'ground',
  params: {
    h: size('Height of the heart', 4, 1, 16),
    r: size('Radius', 4.75, 1.25, 12),
    petals: count('Petals', 8, 5, 12),
    tilt: size('Turned to the sun', 0.4, 0, 0.9, 0.05),
    skin: pick('Petals’ edges', COLOUR, 'trim'),
    heart: pick('Heart', COLOUR, 'sign'),
    stalk: pick('Stalk', [...COLOUR, 'hedge'], 'accent'),
    leaves: yes('Leaves', true),
  },
  build(o, m) {
    const { h, r, petals: n } = o;
    const half = Math.PI / n;
    const [r0, r1] = [r * 0.24, r];
    /** Half as wide as it is at its widest, where the next one almost touches it. */
    const wide = r * 0.84 * sin(half) * 0.93;
    /** A petal's own frame: along it and across it, for the `i`th. */
    const on = (i: number, u: number, v: number): P2 => {
      const [c, s] = [cos((i + 0.5) * 2 * half), sin((i + 0.5) * 2 * half)];
      return [u * c - v * s, u * s + v * c];
    };
    // All of them cut from one sheet, a notch between each and the next.
    const sheet = Array.from({ length: n }, (_, i): P2[] => {
      const a = i * 2 * half;
      return [
        [cos(a) * r * 0.44, sin(a) * r * 0.44],
        on(i, r * 0.84, -wide),
        on(i, r1, 0),
        on(i, r * 0.84, wide),
      ];
    }).flat();
    const plain = Array.from({ length: n }, (_, i): P2[] => {
      const a = i * 2 * half;
      return [[cos(a) * r * 0.44, sin(a) * r * 0.44], on(i, r * 0.92, -wide), on(i, r * 0.92, wide)];
    }).flat();
    const thick = r * 0.035 + 0.05;
    /** Laid out flat, then leant to the sun, and set on its stalk. */
    const face =
      (make: (t: Tris) => void): Make =>
      (t) => {
        const flat: Tris = [];
        make(flat);
        leant(
          t,
          flat.map((v, i) => (i % 3 === 1 ? v + h : v)),
          'x',
          -o.tilt,
          [0, h, 0],
        );
      };
    const flat = (t: Tris, line: readonly P2[], y: number, up: number) =>
      cap(
        t,
        line.map(([x, z]): V3 => [x, y, z]),
        [0, up, 0],
      );
    drawn(
      m,
      'petal',
      o.skin,
      face((t) => prismY(t, sheet, -thick, thick)),
      // (Blunt from afar, but as thick, or from beside a field of them there would be nothing there.)
      face((t) => prismY(t, plain, -thick, thick)),
    );
    const edge = Math.min(0.32, r * 0.06);
    const panel = (y: number) =>
      face((t) => {
        for (let i = 0; i < n; i++)
          flat(
            t,
            [
              on(i, r0, 0),
              on(i, r * 0.84 - edge * 0.3, -wide + edge),
              on(i, r1 - edge * 1.2, 0),
              on(i, r * 0.84 - edge * 0.3, wide - edge),
            ],
            y,
            1,
          );
      });
    drawn(m, 'solar_panel', 'glass', panel(thick + 0.05), panel(thick + 0.15));
    drawn(
      m,
      'flower_heart',
      o.heart,
      face((t) =>
        lathe(
          t,
          [
            [0, -thick * 1.6],
            [r0 * 0.9, -thick * 1.6],
            [r0 * 1.12, thick * 2],
            [0, thick * 2 + r * 0.11],
          ],
          7,
        ),
      ),
      face((t) =>
        lathe(
          t,
          [
            [r0 * 1.2, thick],
            [0, thick * 2 + r * 0.16],
          ],
          6,
        ),
      ),
    );
    const w = r * 0.045 + 0.08;
    m.part('stalk', o.stalk, (t) =>
      lathe(
        t,
        [
          [w * 1.5, 0],
          [w, h - thick],
          [0, h - thick],
        ],
        4,
      ),
    );
    if (!o.leaves) return;
    nearer(m, 'leaf', o.stalk, (t) => {
      for (const s of [-1, 1]) {
        const root: V3 = [s * w * 0.5, h * 0.12, 0];
        const tip: V3 = [s * r * 0.42, h * 0.46, -r * 0.06];
        const mid = mix(root, tip, 0.55);
        tetra(t, root, tip, add(mid, [0, r * 0.03, r * 0.13]), add(mid, [0, -r * 0.05, -r * 0.13]));
      }
    });
  },
});

/** A ring of mirrors on posts, every one turned in and up to what stands in the middle. */
export const mirrorRing = piece({
  id: 'util_mirror_ring',
  name: 'Ring of mirrors',
  shelf: 'industry',
  sits: 'ground',
  params: {
    r: size('Radius', 20, 6, 62),
    n: count('Mirrors', 12, 4, 48),
    s: size('Size of a mirror', 4.5, 1, 8),
    aim: size('Height they aim at', 70, 2, 140, 1),
    gap: size('Roads through it', 0, 0, 16),
    shift: size('Turned (part of a step)', 0, 0, 1, 0.05),
    skin: pick('Frames', COLOUR, 'trim'),
    post: pick('Posts', COLOUR, 'metal'),
  },
  build(o, m) {
    const { r, n } = o;
    const s = Math.min(o.s, (TURN * r * 0.94) / n);
    const [w, k] = [s / 2, s * 0.37];
    const high = k * 0.75 + 0.6;
    const places: number[] = [];
    for (let i = 0; i < n; i++) {
      const a = ((i + o.shift) * TURN) / n;
      const [x, z] = [cos(a) * r, sin(a) * r];
      if (o.gap && Math.min(Math.abs(x), Math.abs(z)) < o.gap / 2 + w * 0.6) continue;
      places.push(a);
    }
    if (!places.length) places.push(TURN / 8);
    /** For each: across it, up it, and the way it looks: half way between the sun, high at the front, and the middle. */
    const each = (make: (at: V3, u: V3, v: V3, look: V3) => void) => {
      for (const a of places) {
        const at: V3 = [cos(a) * r, high, sin(a) * r];
        const look = unit(add(unit([-at[0], o.aim, -at[2]]), [-cos(a) * 0.45, 0.35, -sin(a) * 0.45]));
        const u: V3 = [-sin(a), 0, cos(a)];
        make(at, u, cross(look, u), look);
      }
    };
    const plate = (t: Tris, at: V3, u: V3, v: V3, look: V3, by: number, from: number, to?: number) => {
      const ring = (q: number): V3[] =>
        (
          [
            [-1, -1],
            [1, -1],
            [1, 1],
            [-1, 1],
          ] as P2[]
        ).map(([a, b]) => add(add(add(at, u, a * (w - by)), v, b * (k - by)), look, q));
      if (to === undefined) return cap(t, ring(from), look);
      loft(t, [ring(from), ring(to)]);
      cap(t, ring(from), [-look[0], -look[1], -look[2]]);
      cap(t, ring(to), look);
    };
    drawn(
      m,
      'heliostat_frame',
      o.skin,
      (t) => each((at, u, v, look) => plate(t, at, u, v, look, 0, -0.12, 0.05)),
      (t) =>
        each((at, u, v, look) =>
          cap(
            t,
            [-1, 1].flatMap((b) => (b < 0 ? [-1, 1] : [1, -1]).map((a) => add(add(at, u, a * w), v, b * k))),
            [-look[0], -look[1], -look[2]],
          ),
        ),
    );
    m.part('mirror', 'glass', (t) =>
      each((at, u, v, look) => plate(t, at, u, v, look, Math.min(0.3, s * 0.07), 0.1)),
    );
    nearer(m, 'heliostat_post', o.post, (t) =>
      each((at, _u, _v, look) => {
        const top = add(at, look, -0.1);
        leg(t, [top[0], 0, top[2]], top, s * 0.04 + 0.05);
      }),
    );
  },
});

/** Rays laid flat on the ground about a middle, broad at the root and pointed, as a child draws the sun's. */
export const rays = piece({
  id: 'util_rays',
  name: 'Rays on the ground',
  shelf: 'garden',
  sits: 'ground',
  params: {
    r: size('Reach', 20, 2, 64),
    from: size('Start', 6, 0.5, 40),
    n: count('Rays', 12, 5, 32),
    wide: size('Width of the root', 0.7, 0.2, 1, 0.05),
    skin: pick('Colour', ['paving', 'grass', 'asphalt', ...COLOUR], 'paving'),
    disc: yes('Disc in the middle', true),
  },
  build(o, m) {
    const from = Math.min(o.from, o.r * 0.8);
    const y = 0.16;
    m.part('ray', o.skin, (t) => {
      const w = (Math.PI / o.n) * o.wide;
      for (let i = 0; i < o.n; i++) {
        const a = ((i + 0.5) * TURN) / o.n;
        const p = (q: number, b: number): V3 => [cos(a + b) * q, y, sin(a + b) * q];
        cap(t, [p(from, -w), p(o.r, 0), p(from, w)], [0, 1, 0]);
      }
    });
    if (o.disc)
      m.part('ray_disc', o.skin, (t) =>
        cap(
          t,
          ngon(Math.min(24, Math.max(12, o.n)), from + 0.05).map(([x, z]): V3 => [x, y, z]),
          [0, 1, 0],
        ),
      );
  },
  host(o) {
    const t: Tris = [];
    void o;
    box(t, -99, 99, -2, 0.16, -99, 99);
    return t;
  },
});

/** A tower with the sun on top of it: a shining ball in a crown of gold rays. */
export const sunTower = piece({
  id: 'util_sun_tower',
  name: 'Sun tower',
  shelf: 'industry',
  sits: 'ground',
  params: {
    h: size('Height of the tower', 66, 8, 110),
    r: size('Radius at the foot', 6, 1.5, 14),
    sun: size('Radius of the sun', 6, 1, 14),
    rays: count('Rays', 12, 6, 18),
    rings: count('Rings on the tower', 3, 0, 8),
    skin: pick('Tower', SKINS, 'trim'),
    ring: pick('Rings', COLOUR, 'accent'),
    ray: pick('Rays’ colour', COLOUR, 'sign'),
    face: pick('Its face', ['none', ...COLOUR], 'accent'),
  },
  build(o, m) {
    const { h, r, sun } = o;
    const line: P2[] = [
      [r, 0],
      [r * 0.62, h * 0.12],
      [r * 0.42, h * 0.5],
      [r * 0.38, h * 0.88],
      [Math.max(r * 0.5, sun * 0.62), h * 0.97],
    ];
    const top = Math.max(r * 0.5, sun * 0.62);
    drawn(
      m,
      'sun_tower',
      o.skin,
      (t) => lathe(t, [[0, 0], ...line, [top, h], [0, h]], 12),
      (t) => lathe(t, [line[0]!, line[1]!, line[3]!, line[4]!, [0, h]], 8),
    );
    for (let k = 0; k < o.rings; k++) {
      const y = h * (0.2 + (0.64 * (k + 0.5)) / o.rings);
      drawn(
        m,
        'tower_ring',
        o.ring,
        (t) => stripe(t, line, y, y + h * 0.035, 12, 0.14),
        (t) => stripe(t, line, y, y + h * 0.05, 8, 0.35),
      );
    }
    drawn(
      m,
      'tower_ring',
      o.ring,
      (t) =>
        lathe(
          t,
          [
            [top - 0.05, h - 0.5],
            [top + 0.5, h - 0.35],
            [top + 0.5, h + 0.25],
            [top - 0.3, h + 0.4],
            [top - 0.05, h - 0.5],
          ],
          12,
        ),
      null,
    );
    // The rest arrives when the building of it is done.
    m.in('receiver', () => {
      const c: V3 = [0, h + sun * 0.92, 0];
      // (One pane at every distance: a stand-in of its own might be dark when this is lit.)
      m.part('sun_lobby', 'shop_glass', (t) => ball(t, c, [sun, sun, sun], 14, 7));
      const smiles = o.face !== 'none';
      const spikes = (t: Tris, n: number, lift: number, long: number, wide: number, turn: number) => {
        for (let i = 0; i < n; i++) {
          const a = ((i + turn) * TURN) / n;
          const [q, y] = [cos(lift), sin(lift)];
          // (None across its face, before or behind.)
          if (smiles && lift < 0.6 && Math.abs(sin(a)) > 0.75) continue;
          const d: V3 = [cos(a) * q, y, sin(a) * q];
          const side: V3 = [-sin(a), 0, cos(a)];
          const up = cross(d, side);
          const root = add(c, d, sun * 0.8);
          const [p0, p1, p2] = [
            add(add(root, side, wide), up, wide * 0.6),
            add(add(root, side, -wide), up, wide * 0.6),
            add(root, up, -wide * 0.9),
          ];
          tetra(t, p0, p1, p2, add(c, d, sun * long));
        }
      };
      const n = o.rays;
      const wide = Math.min(sun * 0.3, (TURN * sun * 0.9) / n / 2.2);
      drawn(
        m,
        'sun_ray',
        o.ray,
        (t) => {
          spikes(t, n, 0.05, 1.8, wide, 0.5);
          spikes(t, Math.ceil(n * 0.7), 0.8, 1.72, wide, 0);
          spikes(t, Math.ceil(n * 0.7), -0.65, 1.6, wide, 0.5);
          const base = about(add(c, [0, 1, 0], sun * 0.85), [0, 1, 0], [1, 0, 0], wide * 1.1, 4);
          loft(t, [base, [add(c, [0, 1, 0], sun * 1.8)]]);
          cap(t, base, [0, -1, 0]);
        },
        (t) => {
          spikes(t, n, 0.05, 1.8, wide * 1.2, 0.5);
          spikes(t, 7, 0.85, 1.75, wide * 1.2, 0);
        },
      );
      if (!smiles) return;
      // Two eyes and a smile, to the road and to whoever comes from behind.
      m.part('sun_face', o.face as Role, (t) => {
        const on = (a: number, b: number, k: number, f: number): V3 =>
          add(c, [sin(a) * cos(b) * f, sin(b), cos(a) * cos(b) * f], sun * k);
        const thick = sun * 0.055;
        for (const f of [-1, 1]) {
          for (const e of [-0.36, 0.36])
            ball(t, on(e, 0.24, 0.96, f), [sun * 0.11, sun * 0.17, sun * 0.11], 6, 3);
          const way = [-0.62, -0.32, 0, 0.32, 0.62].map((a) => on(a, -0.42 + 0.75 * a * a, 1.0, f));
          for (let i = 0; i + 1 < way.length; i++) bar(t, way[i]!, way[i + 1]!, thick);
        }
      });
    });
  },
});

/** A tank bulging with stored heat: round shoulders, broad hoops. */
export const heatStore = piece({
  id: 'util_heat_store',
  name: 'Heat store',
  shelf: 'industry',
  sits: 'ground',
  params: {
    r: size('Radius', 6, 1.5, 12),
    h: size('Height', 10, 2, 24),
    skin: pick('Colour', SKINS, 'trim'),
    hoop: pick('Hoops', COLOUR, 'awning'),
    hoops: count('How many', 2, 0, 4),
  },
  build(o, m) {
    const { r, h } = o;
    const line: P2[] = [
      [r * 0.94, 0],
      [r, h * 0.12],
      [r, h * 0.72],
      [r * 0.78, h * 0.92],
      [r * 0.3, h],
    ];
    drawn(
      m,
      'heat_store',
      o.skin,
      (t) => drum(t, line, 12),
      (t) => lathe(t, [line[1]!, line[2]!, [0, h]], 7),
    );
    for (let k = 0; k < o.hoops; k++) {
      const y = h * (0.18 + (0.42 * k) / Math.max(1, o.hoops - 1));
      drawn(
        m,
        'tank_hoop',
        o.hoop,
        (t) => stripe(t, line, y, y + h * 0.09, 12, 0.1),
        k ? null : (t) => stripe(t, line, h * 0.3, h * 0.5, 7, 0.25),
      );
    }
  },
});

// ---------------------------------------------------------------- water

/** A garden tap as tall as a house, its handle a cross, running into a stone basin. */
export const giantTap = piece({
  id: 'util_giant_tap',
  name: 'Giant tap',
  shelf: 'industry',
  sits: 'ground',
  params: {
    h: size('Height', 9, 2, 24),
    basin: size('Radius of the basin', 2.75, 0, 8),
    runs: yes('Running', true),
    skin: pick('Tap', COLOUR, 'sign'),
    handle: pick('Handle', COLOUR, 'accent'),
    stone: pick('Basin’s colour', SKINS, 'trim'),
  },
  build(o, m) {
    const s = o.h;
    // Up out of the ground at the back, forward, and down over the basin.
    const way: [number, number, number][] = [
      [0.26, 0, 0.085],
      [0.26, 0.5, 0.085],
      [0.2, 0.62, 0.095],
      [0.06, 0.66, 0.11],
      [-0.12, 0.65, 0.095],
      [-0.25, 0.59, 0.085],
      [-0.3, 0.47, 0.085],
    ];
    drawn(
      m,
      'tap',
      o.skin,
      (t) =>
        pipe(
          t,
          way.map(([z, y]): V3 => [0, y * s, z * s]),
          way.map(([, , r]) => r * s),
          8,
          [1, 0, 0],
        ),
      (t) =>
        pipe(
          t,
          [way[0]!, way[2]!, way[4]!, way[6]!].map(([z, y]): V3 => [0, y * s, z * s]),
          [0.1, 0.1, 0.1, 0.09].map((r) => r * s),
          5,
          [1, 0, 0],
        ),
    );
    // Its lip, and a collar where it leaves the ground.
    nearer(m, 'tap_lip', o.skin, (t) => {
      drum(
        t,
        [
          [0.105 * s, 0.425 * s],
          [0.115 * s, 0.445 * s],
          [0.115 * s, 0.485 * s],
          [0.08 * s, 0.505 * s],
        ],
        8,
        0,
        -0.3 * s,
      );
    });
    m.part('tap_foot', o.stone, (t) =>
      lathe(
        t,
        [
          [0.17 * s, 0],
          [0.17 * s, 0.05 * s],
          [0.12 * s, 0.09 * s],
          [0, 0.09 * s],
        ],
        8,
        0,
        0.26 * s,
      ),
    );
    const z = 0.03 * s;
    drawn(
      m,
      'tap_bonnet',
      o.skin,
      (t) =>
        lathe(
          t,
          [
            [0, 0.68 * s],
            [0.1 * s, 0.68 * s],
            [0.13 * s, 0.75 * s],
            [0.13 * s, 0.78 * s],
            [0.05 * s, 0.82 * s],
            [0.045 * s, 0.92 * s],
            [0, 0.92 * s],
          ],
          8,
          0,
          z,
        ),
      (t) =>
        lathe(
          t,
          [
            [0.13 * s, 0.68 * s],
            [0.05 * s, 0.92 * s],
          ],
          5,
          0,
          z,
        ),
    );
    // The cross, a knob at each of its ends.
    const y = 0.94 * s;
    const arm = 0.24 * s;
    drawn(
      m,
      'tap_handle',
      o.handle,
      (t) => {
        const [q, e] = [0.035 * s, 0.035 * s];
        box(t, -arm, arm, y - e, y + e, z - q, z + q);
        box(t, -q, q, y - e, y + e, z - arm, z - q, ['z+']);
        box(t, -q, q, y - e, y + e, z + q, z + arm, ['z-']);
        const k = 0.065 * s;
        for (const [a, b] of [
          [arm, 0],
          [-arm, 0],
          [0, arm],
          [0, -arm],
        ] as P2[])
          ball(t, [a, y, z + b], [k, k, k], 6, 3);
        drum(
          t,
          [
            [0.075 * s, y - e * 1.2],
            [0.075 * s, y + e * 1.5],
          ],
          8,
          0,
          z,
        );
      },
      (t) => {
        const [w, e] = [0.055 * s, 0.045 * s];
        box(t, -arm * 1.15, arm * 1.15, y - e, y + e, z - w, z + w);
        box(t, -w, w, y - e, y + e, z - arm * 1.15, z + arm * 1.15);
      },
    );
    const R = o.basin;
    const deep = R ? Math.min(0.12 * s, 1.1) : 0;
    if (R)
      m.part('basin', o.stone, (t) =>
        lathe(
          t,
          [
            [R * 0.94, 0],
            [R, deep],
            [R * 0.84, deep],
            [R * 0.82, deep * 0.6],
            [0, deep * 0.6],
          ],
          10,
          0,
          -0.3 * s,
        ),
      );
    if (R)
      m.part('basin_water', 'water', (t) =>
        cap(
          t,
          ngon(10, R * 0.84).map(([x, q]): V3 => [x, deep * 0.78, q - 0.3 * s]),
          [0, 1, 0],
        ),
      );
    if (!o.runs) return;
    const falls: P2[] = [
      [0.075 * s, deep * 0.7],
      [0.055 * s, deep * 0.7 + 0.12 * s],
      [0.065 * s, 0.44 * s],
    ];
    drawn(
      m,
      'stream',
      'water',
      (t) => drum(t, falls, 6, 0, -0.3 * s),
      (t) => lathe(t, [falls[0]!, falls[2]!], 4, 0, -0.3 * s),
    );
    if (R)
      nearer(m, 'splash', 'trim', (t) => {
        for (let k = 0; k < 6; k++) {
          const a = (k * TURN) / 6;
          const [c, q] = [cos(a), sin(a)];
          const at = (f: number, g: number): V3 => [c * f - q * g, 0, q * f + c * g];
          const [i, j] = [0.075 * s, 0.05 * s];
          const [w, up]: [V3, V3] = [
            [0, deep * 0.72, -0.3 * s],
            [0, deep * 0.78 + 0.05 * s, -0.3 * s],
          ];
          tetra(
            t,
            add(w, at(i, j)),
            add(w, at(i, -j)),
            add(w, at(i + j * 1.4, 0)),
            add(up, at(i + j * 0.9, 0)),
          );
        }
      });
  },
});

/** A wheel that lifts a river, bucket by bucket, and tips it into a trough. */
export const bucketWheel = piece({
  id: 'util_bucket_wheel',
  name: 'Wheel of buckets',
  shelf: 'industry',
  sits: 'ground',
  params: {
    r: size('Radius', 5, 1.5, 12),
    n: count('Buckets', 10, 6, 16),
    wide: size('Width', 1.25, 0.5, 4),
    foot: size('Clear of the ground', 0.5, 0.25, 6),
    trough: size('Trough', 4, 0, 12),
    rim: pick('Rim', COLOUR, 'trim'),
    spoke: pick('Spokes', COLOUR, 'wood'),
    bucket: pick('Buckets’ colour', COLOUR, 'accent'),
    leg: pick('Legs', COLOUR, 'wood'),
  },
  build(o, m) {
    const { r, n, wide } = o;
    const b = Math.min((TURN * r) / n / 3.2, r * 0.2);
    const y = r + b * 1.5 + o.foot;
    const z = wide / 2;
    const e = Math.max(0.1, r * 0.03);
    for (const s of [-1, 1])
      drawn(
        m,
        'wheel_rim',
        o.rim,
        (t) => hoop(t, [0, y], r, r - e * 2.6, s * z - e, s * z + e, Math.max(10, n)),
        s > 0 ? null : (t) => hoop(t, [0, y], r * 1.07, r * 0.8, -0.12, 0.12, 9, true),
      );
    drawn(
      m,
      'wheel_spoke',
      o.spoke,
      (t) => {
        for (const s of [-1, 1])
          for (let k = 0; k < 6; k++) {
            const a = ((k + 0.5) * TURN) / 6;
            const at = (q: number): V3 => [cos(a) * q, y + sin(a) * q, s * z * 0.9];
            bar(t, at(r * 0.08), at(r - e * 2), e * 0.9, 3);
          }
      },
      (t) => {
        for (const [i, k] of [0.5, 1.5].entries()) {
          const a = (k * TURN) / 4;
          const [c, s] = [cos(a), sin(a)];
          const q = r * 0.06;
          const p = (f: number, g: number): V3 => [c * f - s * g, y + s * f + c * g, 0.05 * i];
          for (const f of [-1, 1])
            cap(t, [p(-r * 0.9, -q), p(r * 0.9, -q), p(r * 0.9, q), p(-r * 0.9, q)], [0, 0, f]);
        }
      },
    );
    m.part('wheel_axle', o.rim, (t) =>
      spun(
        t,
        'z',
        [
          [0, -z - 0.75],
          [r * 0.1, -z - 0.75],
          [r * 0.1, z + 0.75],
          [0, z + 0.75],
        ],
        6,
        [0, y, 0],
      ),
    );
    // Buckets hang upright whatever the wheel does; those going up are full.
    const hang = (i: number): V3 => {
      const a = ((i + 0.25) * TURN) / n;
      return [cos(a) * r, y + sin(a) * r, 0];
    };
    nearer(m, 'bucket', o.bucket, (t) => {
      for (let i = 0; i < n; i++) {
        const [cx, cy] = hang(i);
        const ring = (q: number, h: number): V3[] =>
          rect(q * 2, z * 1.7).map(([u, v]) => [cx + u, cy + h, v]);
        const [low, high] = [ring(b * 0.66, -b * 1.5), ring(b, b * 0.35)];
        cap(t, low, [0, -1, 0]);
        loft(t, [low, high]);
        cap(t, high, [0, 1, 0]);
      }
    });
    nearer(m, 'bucket_water', 'water', (t) => {
      for (let i = 0; i < n; i++) {
        const [cx, cy] = hang(i);
        // (Up on the left, down empty on the right.)
        if (cx < r * 0.05) continue;
        cap(
          t,
          rect(b * 1.6, z * 1.4).map(([u, v]): V3 => [cx + u, cy + b * 0.42, v]),
          [0, 1, 0],
        );
      }
    });
    drawn(
      m,
      'wheel_leg',
      o.leg,
      (t) => {
        for (const s of [-1, 1])
          for (const f of [-1, 1])
            leg(t, [f * r * 0.62, 0, s * (z + 0.55)], [f * 0.1, y + r * 0.05, s * (z + 0.55)], e * 1.5);
      },
      (t) => {
        for (const f of [-1, 1]) leg(t, [f * r * 0.62, 0, -z - 0.5], [0, y, -z - 0.5], e * 2);
      },
    );
    if (!o.trough) return;
    // The trough, high on the left where the full ones tip, running out to the left and a little down.
    const [x0, x1] = [r * 0.35, r * 0.35 + o.trough];
    const [y0, y1] = [y + r * 0.62, y + r * 0.62 - o.trough * 0.09];
    const w = Math.max(0.35, wide * 0.3);
    const zc = -z - 0.62 - w;
    const run = (t: Tris, a: number, c: number, z0: number, z1: number) =>
      prismZ(
        t,
        [
          [x0, y0 + a],
          [x1, y1 + a],
          [x1, y1 + c],
          [x0, y0 + c],
        ],
        z0,
        z1,
      );
    m.part('trough', o.leg, (t) => run(t, 0, 0.2, zc - w, zc + w));
    nearer(m, 'trough_side', o.leg, (t) => {
      for (const s of [-1, 1]) run(t, 0.02, 0.6, zc + s * w - 0.08, zc + s * w + 0.08);
    });
    nearer(m, 'trough_water', 'water', (t) => run(t, 0.18, 0.42, zc - w + 0.06, zc + w - 0.06));
    m.part('trough_leg', o.leg, (t) => {
      const x = x0 + o.trough * 0.55;
      const top = y0 - (y0 - y1) * 0.55 + 0.05;
      for (const s of [-1, 1]) leg(t, [x, 0, zc + s * (w + 0.35)], [x, top, zc + s * w * 0.6], e * 1.1);
    });
  },
});

/** A wooden landing stage on posts, from the bank out over the water. */
export const pier = piece({
  id: 'util_pier',
  name: 'Landing stage',
  shelf: 'garden',
  sits: 'ground',
  params: {
    l: size('Length', 8, 2, 30),
    w: size('Width', 3, 1, 12),
    h: size('Height', 0.75, 0.5, 4),
    posts: count('Pairs of posts', 3, 2, 8),
    skin: pick('Wood', COLOUR, 'wood'),
    cap: pick('Tops of the posts', ['none', ...COLOUR], 'trim'),
  },
  build(o, m) {
    const { l, h } = o;
    const x = o.w / 2;
    m.part('pier', o.skin, (t) => box(t, -x, x, h - 0.25, h, 0, l));
    const zs = Array.from({ length: o.posts }, (_, k) => 0.3 + ((l - 0.6) * k) / (o.posts - 1));
    nearer(m, 'pier_post', o.skin, (t) => {
      for (const z of zs)
        for (const s of [-1, 1])
          lathe(
            t,
            [
              [0.2, 0],
              [0.2, h + 0.6],
              [0, h + 0.6],
            ],
            5,
            s * x,
            z,
          );
    });
    if (o.cap !== 'none')
      fine(m, o.cap, (t) => {
        for (const z of zs)
          for (const s of [-1, 1])
            lathe(
              t,
              [
                [0, h + 0.5],
                [0.27, h + 0.5],
                [0, h + 0.95],
              ],
              5,
              s * x,
              z,
            );
      });
  },
});

/** A wheel to turn a great valve with, lying on its stem. */
export const valveWheel = piece({
  id: 'util_valve_wheel',
  name: 'Valve wheel',
  shelf: 'industry',
  sits: 'top',
  params: {
    r: size('Radius', 1.25, 0.5, 5),
    h: size('Stem', 0.75, 0.25, 5),
    skin: pick('Wheel', COLOUR, 'awning'),
    stem: pick('Stem’s colour', COLOUR, 'metal'),
  },
  build(o, m) {
    const { r, h } = o;
    const e = r * 0.09 + 0.03;
    m.part('valve_stem', o.stem, (t) =>
      lathe(
        t,
        [
          [e * 1.5, 0],
          [e * 1.5, h + e],
          [0, h + e],
        ],
        6,
      ),
    );
    drawn(
      m,
      'valve_wheel',
      o.skin,
      (t) => {
        lathe(
          t,
          [
            [r, h - e],
            [r, h + e],
            [r - e * 2, h + e],
            [r - e * 2, h - e],
            [r, h - e],
          ],
          8,
        );
        for (let k = 0; k < 2; k++) {
          const a = ((k + 0.25) * Math.PI) / 2;
          const at = (q: number): V3 => [cos(a) * q, h, sin(a) * q];
          bar(t, at(-r + e), at(r - e), e * 0.7);
        }
      },
      r < 1.5
        ? null
        : (t) =>
            lathe(
              t,
              [
                [r, h],
                [0, h + e],
              ],
              6,
            ),
    );
  },
});

/**
 * A great rusty pipe that comes up out of the ground, bends over, leaks at its joint, and lets slime go into the
 * water through the grate over its mouth.
 */
export const outfall = piece({
  id: 'util_outfall',
  name: 'Slimy pipe',
  shelf: 'industry',
  sits: 'ground',
  params: {
    r: size('Radius', 2, 0.75, 6),
    l: size('Length', 10, 4, 30),
    up: size('Height of its middle', 3.5, 1, 14),
    slime: size('Slime runs out', 2.25, 0.75, 8),
    skin: pick('Pipe', SKINS, 'accent'),
    ring: pick('Joints’ colour', COLOUR, 'metal'),
    ooze: pick('Slime’s colour', [...COLOUR, 'hedge'], 'awning'),
    dark: pick('Inside', COLOUR, 'metal'),
    stand: pick('Stands on', ['wall_alt', 'wall', 'trim', 'metal'], 'wall_alt'),
    leak: yes('Leaks', true),
  },
  build(o, m) {
    const { r } = o;
    const l = Math.max(o.l, r * 4);
    const y = Math.max(o.up, r * 1.2);
    const at: V3 = [0, y, 0];
    const lip = r * 1.18;
    // Up, round a bend, and level to its flared mouth.
    const way: V3[] = [
      [0, 0, r],
      [0, y - r * 0.95, r],
      [0, y - r * 0.2, r * 1.3],
      [0, y, r * 2],
    ];
    drawn(
      m,
      'pipe',
      o.skin,
      (t) => pipe(t, [...way, [0, y, l - r * 0.3]], [r, r, r * 1.02, r, r], 9, [1, 0, 0]),
      (t) => {
        pipe(t, [way[0]!, way[2]!, [0, y, l]], [r, r * 1.05, r * 1.05], 6, [1, 0, 0]);
      },
    );
    nearer(m, 'pipe_lip', o.skin, (t) =>
      spun(
        t,
        'z',
        [
          [0, l - r * 0.5],
          [lip, l - r * 0.45],
          [lip, l],
          [r * 0.86, l],
          [r * 0.86, l - r * 0.4],
          [0, l - r * 0.4],
        ],
        9,
        at,
      ),
    );
    nearer(m, 'pipe_mouth', o.dark, (t) =>
      cap(
        t,
        about([0, y, l - r * 0.4 + 0.05], [0, 0, 1], [1, 0, 0], (r * 0.86) / cos(Math.PI / 9), 9),
        [0, 0, 1],
      ),
    );
    const joint = l * 0.46;
    nearer(m, 'pipe_joint', o.ring, (t) =>
      spun(
        t,
        'z',
        [
          [r - 0.05, joint - r * 0.12],
          [r * 1.14, joint - r * 0.12],
          [r * 1.14, joint + r * 0.12],
          [r - 0.05, joint + r * 0.12],
          [r - 0.05, joint - r * 0.12],
        ],
        9,
        at,
      ),
    );
    // Its foot, and what it lies on.
    m.part('pipe_stand', o.stand, (t) => {
      lathe(
        t,
        [
          [r * 1.35, 0],
          [r * 1.35, r * 0.25],
          [0, r * 0.25],
        ],
        8,
        0,
        r,
      );
      const z = l * 0.74;
      if (y > r * 0.9) box(t, -r * 0.7, r * 0.7, 0, y - r * 0.6, z - r * 0.3, z + r * 0.3, ['y-']);
    });
    nearer(m, 'grate', o.ring, (t) => {
      const w = r * 0.07 + 0.02;
      for (const k of [-0.48, 0, 0.48]) {
        const x = k * r;
        const half = Math.sqrt(1 - k * k) * r * 0.86;
        box(t, x - w, x + w, y - half, y + half, l - r * 0.18, l - r * 0.18 + w * 2);
      }
    });
    // The slime: a fat tongue over the lip, all the way down, and the pool it makes.
    const [w, out] = [r * 0.6, o.slime];
    drawn(
      m,
      'slime',
      o.ooze,
      (t) =>
        prismX(
          t,
          [
            [l - r * 0.38, y - r * 0.6],
            [l - r * 0.38, y - r * 0.2],
            [l + r * 0.14, y - r * 0.3],
            [l + r * 0.4, y - r * 0.75],
            [l + r * 0.5, 0.1],
            [l + r * 0.5, 0],
            [l + 0.05, 0],
            [l + 0.05, y - r * 0.85],
          ],
          -w,
          w,
        ),
      (t) => {
        const line: P2[] = [
          [l, y - r * 0.1],
          [l + r * 0.4, y - r * 0.7],
          [l + r * 0.5, 0],
        ];
        for (const [p, q] of [
          [line[0]!, line[1]!],
          [line[1]!, line[2]!],
        ] as [P2, P2][])
          quad(t, [-w, q[1], q[0]], [w, q[1], q[0]], [w, p[1], p[0]], [-w, p[1], p[0]]);
      },
    );
    const blob = (t: Tris, cx: number, cz: number, rx: number, rz: number, h: number, seed: number) =>
      prismY(
        t,
        Array.from({ length: 9 }, (_, i): P2 => {
          const a = (i * TURN) / 9;
          const q = 0.8 + 0.2 * dice(i * 3 + seed);
          return [cx + cos(a) * rx * q, cz + sin(a) * rz * q];
        }),
        0,
        h,
        { open: 'start' },
      );
    drawn(m, 'slime_pool', o.ooze, (t) => blob(t, 0, l + out / 2, r * 1.5, out / 2 + r * 0.1, 0.2, 2), null);
    if (!o.leak) return;
    // Its joint has had enough: it drips down the side.
    nearer(m, 'slime_leak', o.ooze, (t) => {
      const z = joint;
      const from = y + r * 0.3;
      for (const [k, [dz, to]] of (
        [
          [-0.3, 0.3],
          [0.02, 0],
          [0.32, 0.5],
        ] as P2[]
      ).entries()) {
        const q = r * (0.15 - 0.015 * k);
        box(t, r * 0.88, r * 1.2, from * to, from, z + dz * r - q, z + dz * r + q);
      }
      blob(t, r * 1.15, z, r * 0.7, r * 0.75, 0.16, 7);
    });
  },
});

/** A round pool with a wall about it and an arm that sweeps it: brown and thick, up to its rim in suds, or clear. */
export const washPool = piece({
  id: 'util_wash_pool',
  name: 'Round pool',
  shelf: 'industry',
  sits: 'ground',
  params: {
    r: size('Radius', 5, 1.5, 14),
    h: size('Height of the wall', 1.25, 0.5, 9),
    holds: pick('Holds', ['water', 'muck', 'suds'], 'water'),
    arm: yes('Arm', true),
    suds: count('Bubbles', 9, 3, 16),
    skin: pick('Wall', SKINS, 'trim'),
    muck: pick('Muck’s colour', COLOUR, 'wood'),
    foam: pick('Bubbles’ colour', COLOUR, 'trim'),
    second: pick('Some bubbles', COLOUR, 'metal'),
    bridge: pick('Arm’s colour', COLOUR, 'awning'),
    hoops: count('Hoops', 0, 0, 4),
  },
  build(o, m) {
    const { r, h } = o;
    const n = r > 8 ? 18 : 14;
    // (On the skyline.)
    const few = r > 4 ? 12 : 8;
    const inner = r - Math.min(0.5, r * 0.12);
    const top = h * 0.72;
    drawn(
      m,
      'pool_wall',
      o.skin,
      (t) =>
        lathe(
          t,
          [
            [r, 0],
            [r, h],
            [inner, h],
            [inner, top - 0.1],
          ],
          n,
        ),
      (t) =>
        lathe(
          t,
          [
            [r, 0],
            [r, h],
            [inner, h],
          ],
          few,
        ),
    );
    drawn(
      m,
      'pool',
      o.holds === 'muck' ? o.muck : 'water',
      (t) =>
        cap(
          t,
          ngon(n, inner + 0.02).map(([x, z]): V3 => [x, top, z]),
          [0, 1, 0],
        ),
      (t) =>
        cap(
          t,
          ngon(few, inner + 0.02).map(([x, z]): V3 => [x, h, z]),
          [0, 1, 0],
        ),
    );
    if (o.holds === 'muck')
      // Lumps in it.
      nearer(m, 'muck', o.muck, (t) => {
        for (let k = 0; k < 5; k++) {
          const a = k * 2.4 + 0.6;
          const q = inner * (0.3 + 0.13 * k);
          const s = r * (0.09 + 0.05 * dice(k));
          lathe(
            t,
            [
              [s, top - 0.02],
              [s * 0.7, top + s * 0.45],
              [0, top + s * 0.55],
            ],
            6,
            cos(a) * q,
            sin(a) * q,
          );
        }
      });
    if (o.holds === 'suds') {
      const many = o.suds;
      const bubble = (k: number): [V3, number] => {
        // From the middle out, the biggest first.
        const f = Math.sqrt((k + 0.2) / many);
        const a = k * 2.4;
        const s = r * (0.37 - 0.18 * f) * (0.85 + 0.3 * dice(k + 3));
        const q = (inner - s * 0.85) * f;
        return [[cos(a) * q, top + s * 0.35, sin(a) * q], s];
      };
      const foam =
        (second: boolean, sides: number, rings: number): Make =>
        (t) => {
          for (let k = 0; k < many; k++) {
            if ((k % 3 === 1) !== second) continue;
            const [at, s] = bubble(k);
            ball(t, at, [s, s, s], sides, rings);
          }
        };
      for (const second of [false, true])
        drawn(
          m,
          'suds',
          second ? o.second : o.foam,
          foam(second, 7, 4),
          r > 4
            ? foam(second, 5, 3)
            : second
              ? null
              : (t) => {
                  // Four great ones, the biggest in the middle.
                  for (const [x, z, s] of [
                    [0, 0, 0.46],
                    [0.5, 0.12, 0.3],
                    [-0.36, 0.42, 0.28],
                    [-0.2, -0.5, 0.31],
                  ] as V3[])
                    ball(t, [x * r, top + s * r * 0.3, z * r], [s * r, s * r, s * r], 6, 3);
                },
        );
    }
    for (let k = 0; k < o.hoops; k++) {
      const [y, e] = [(h * (k + 0.55)) / o.hoops, Math.min(0.3, h * 0.1)];
      nearer(m, 'pool_hoop', o.bridge, (t) =>
        stripe(
          t,
          [
            [r, 0],
            [r, h],
          ],
          Math.max(0.05, y - e),
          Math.min(h - 0.05, y + e),
          n,
          0.1,
        ),
      );
    }
    if (!o.arm) return;
    const y = h + (o.holds === 'suds' ? r * 0.5 : 0.35);
    const w = Math.max(0.25, r * 0.075);
    const arm: Make = (t) => {
      const one: Tris = [];
      box(one, -r, r, y, y + 0.22, -w, w);
      for (const s of [-1, 1]) {
        box(one, s * r - 0.2, s * r + 0.2, h - 0.02, y, -w * 1.5, w * 1.5);
        box(one, -r, r, y + 0.2, y + 0.8, s * w - 0.06, s * w + 0.06, ['y-']);
      }
      put(t, one, 0.5);
    };
    const plainArm: Make = (t) => {
      const one: Tris = [];
      box(one, -r, r, y, y + 0.8, -w, w, ['x-', 'x+']);
      put(t, one, 0.5);
    };
    drawn(m, 'pool_arm', o.bridge, arm, r > 4 ? plainArm : null);
    nearer(m, 'arm_motor', o.bridge, (t) => {
      const q = r * 0.13;
      drum(
        t,
        [
          [q, top - 0.02],
          [q, y + 0.9],
          [q * 0.6, y + 1.3],
        ],
        6,
      );
    });
  },
});

/** The little house at the bottom of the garden: planks, a steep roof, and a moon cut in the door. */
export const privy = piece({
  id: 'util_privy',
  name: 'Garden privy',
  shelf: 'walls',
  sits: 'ground',
  params: {
    w: size('Width', 3, 1.5, 8),
    h: size('Height of the walls', 4, 2, 10),
    rise: size('Roof climbs', 1.75, 0.5, 6),
    skin: pick('Planks', ['wood', 'wall', 'wall_alt', 'accent', 'trim'], 'wood'),
    roof: pick('Roof', ['roof', 'accent', 'awning', 'metal'], 'roof'),
    moon: pick('Moon', COLOUR, 'sign'),
    step: pick('Step', ['paving', 'trim', 'wood'], 'trim'),
  },
  build(o, m) {
    const { h, rise } = o;
    const x = o.w / 2;
    const z = x * 0.95;
    m.part('wall', o.skin, (t) =>
      prismZ(
        t,
        [
          [-x, 0],
          [x, 0],
          [x, h],
          [0, h + rise],
          [-x, h],
        ],
        -z,
        z,
        { skip: (a, b) => (a[1] === 0 && b[1] === 0) || a[1] + b[1] > h * 2 + 0.01 },
      ),
    );
    const e = x * 0.3;
    const k = rise / x;
    const thick = 0.22 + o.w * 0.02;
    drawn(
      m,
      'roof',
      o.roof,
      (t) =>
        prismZ(
          t,
          [
            [x + e, h - e * k],
            [x + e, h - e * k + thick],
            [0, h + rise + thick],
            [-x - e, h - e * k + thick],
            [-x - e, h - e * k],
            [0, h + rise],
          ],
          -z - e,
          z + e,
        ),
      (t) => {
        for (const s of [-1, 1]) {
          const p: V3[] = [
            [s * (x + e), h - e * k, z + e],
            [s * (x + e), h - e * k, -z - e],
            [0, h + rise + thick, -z - e],
            [0, h + rise + thick, z + e],
          ];
          cap(t, p, [s * k, 1, 0]);
        }
      },
    );
    // Gaps between the planks, down the sides and the back.
    fine(m, 'metal', (t) => {
      for (const q of [-0.5, 0, 0.5]) {
        const w = 0.05;
        for (const s of [-1, 1]) {
          const p: V3[] = [
            [s * (x + 0.03), 0, z * q - w],
            [s * (x + 0.03), 0, z * q + w],
            [s * (x + 0.03), h, z * q + w],
            [s * (x + 0.03), h, z * q - w],
          ];
          cap(t, p, [s, 0, 0]);
        }
        cap(
          t,
          [
            [x * q - w, 0, z + 0.03],
            [x * q + w, 0, z + 0.03],
            [x * q + w, h, z + 0.03],
            [x * q - w, h, z + 0.03],
          ],
          [0, 0, 1],
        );
      }
    });
    const [dw, dh] = [x * 0.62, h * 0.86];
    m.part('door_frame', 'frame', (t) =>
      box(t, -dw - 0.14, dw + 0.14, 0, dh + 0.14, -z - 0.1, -z, ['y-', 'z+']),
    );
    m.part('door', 'door', (t) => box(t, -dw, dw, 0.1, dh, -z - 0.18, -z - 0.1, ['z+']));
    const crescent = (s: number): P2[] => {
      const outer = Array.from({ length: 7 }, (_, i): P2 => {
        const a = Math.PI * (0.32 + (1.36 * i) / 6);
        return [cos(a) * s, sin(a) * s];
      });
      const [first, last] = [outer[0]!, outer[6]!];
      const inner = [0.25, 0.5, 0.75].map((q): P2 => {
        const v = last[1] + (first[1] - last[1]) * q;
        return [first[0] - s * 0.72 * sin(q * Math.PI), v];
      });
      return [...outer, ...inner];
    };
    drawn(
      m,
      'moon',
      o.moon,
      (t) =>
        cap(
          t,
          crescent(Math.min(dw * 0.55, dh * 0.22)).map(([u, v]): V3 => [
            u + dw * 0.12,
            dh * 0.7 + v,
            -z - 0.23,
          ]),
          [0, 0, -1],
        ),
      null,
    );
    nearer(m, 'step', o.step, (t) => box(t, -dw - 0.3, dw + 0.3, 0, 0.22, -z - 1.1, -z, ['y-', 'z+']));
  },
});

/** The lid of a buried tank, on a hump of turf: a round slab with a ring to lift it by, and perhaps a vent. */
export const tankLid = piece({
  id: 'util_tank_lid',
  name: 'Buried tank’s lid',
  shelf: 'garden',
  sits: 'ground',
  params: {
    r: size('Radius', 1.75, 0.75, 6),
    hump: size('Hump of turf', 0.6, 0.2, 3, 0.1),
    vent: size('Vent', 2, 0, 6),
    lid: pick('Lid', [...COLOUR, 'wall_alt', 'paving'], 'metal'),
    grip: pick('Ring', COLOUR, 'accent'),
    turf: pick('Turf', ['hedge', 'accent', 'wood'], 'hedge'),
  },
  build(o, m) {
    const { r } = o;
    const y = o.hump;
    drawn(
      m,
      'turf',
      o.turf,
      (t) =>
        lathe(
          t,
          [
            [r * 1.6, 0],
            [r * 1.42, y * 0.7],
            [r * 1.1, y],
            [r - 0.05, y],
          ],
          9,
        ),
      (t) =>
        lathe(
          t,
          [
            [r * 1.56, 0],
            [r * 1.1, y],
            [0, y],
          ],
          7,
        ),
    );
    drawn(
      m,
      'tank_lid',
      o.lid,
      (t) =>
        lathe(
          t,
          [
            [r, y - 0.15],
            [r, y + 0.2],
            [r * 0.84, y + 0.34],
            [0, y + 0.34],
          ],
          9,
        ),
      (t) =>
        lathe(
          t,
          [
            [r, y],
            [0, y + 0.4],
          ],
          7,
        ),
    );
    nearer(m, 'lid_ring', o.grip, (t) => {
      const [w, k] = [r * 0.34, r * 0.07 + 0.03];
      box(t, -w, w, y + 0.34 + k * 3, y + 0.34 + k * 5, -k, k);
      for (const s of [-1, 1])
        box(t, s * w - k, s * w + k, y + 0.3, y + 0.34 + k * 5.02, -k * 1.1, k * 1.1, ['y-']);
    });
    if (!o.vent) return;
    const [vx, vz, e] = [r * 1.12, r * 0.5, 0.12 + r * 0.03];
    nearer(m, 'vent_pipe', o.lid, (t) =>
      lathe(
        t,
        [
          [e, 0],
          [e, o.vent],
          [0, o.vent],
        ],
        6,
        vx,
        vz,
      ),
    );
    nearer(m, 'vent_hat', o.grip, (t) =>
      lathe(
        t,
        [
          [0, o.vent - 0.05],
          [e * 2.4, o.vent - 0.05],
          [e * 2, o.vent + 0.15],
          [0, o.vent + 0.45],
        ],
        6,
        vx,
        vz,
      ),
    );
  },
});

/** A clump of reeds, some with brown heads. */
export const reeds = piece({
  id: 'util_reeds',
  name: 'Reeds',
  shelf: 'garden',
  sits: 'ground',
  params: {
    w: size('Width', 3, 0.75, 16),
    d: size('Depth', 1, 0.5, 8),
    h: size('Height', 2, 0.75, 6),
    n: count('How many', 9, 3, 24),
    skin: pick('Leaves', ['hedge', 'accent', 'door', 'grass'], 'hedge'),
    head: pick('Heads', COLOUR, 'wood'),
  },
  build(o, m) {
    const place = (k: number): [number, number, number] => [
      ((k + 0.5) / o.n - 0.5) * o.w + (dice(k) - 0.5) * 0.3,
      (dice(k + 20) - 0.5) * o.d,
      o.h * (0.72 + 0.28 * dice(k + 40)),
    ];
    drawn(
      m,
      'reed',
      o.skin,
      (t) => {
        for (let k = 0; k < o.n; k++) {
          const [x, z, h] = place(k);
          const e = 0.09 + o.h * 0.03;
          const lean = (dice(k + 60) - 0.5) * h * 0.4;
          const foot = (a: number): V3 => [x + cos(a) * e, 0, z + sin(a) * e];
          tetra(t, foot(0.4), foot(2.5), foot(4.6), [x + lean, h, z + lean * 0.4]);
        }
      },
      o.w * o.h > 5
        ? (t) => {
            const [x, z] = [o.w / 2, o.d / 2];
            tetra(t, [-x, 0, 0], [x, 0, z], [x * 0.4, 0, -z], [0, o.h * 0.9, 0]);
          }
        : null,
    );
    nearer(m, 'reed_head', o.head, (t) => {
      for (let k = 1; k < o.n; k += 3) {
        const [x, z, h] = place(k);
        const e = 0.1 + o.h * 0.02;
        bar(t, [x + 0.12, 0, z], [x + 0.12, h * 0.8, z], e * 0.35, 3);
        drum(
          t,
          [
            [e, h * 0.78],
            [e, h * 1.1],
          ],
          5,
          x + 0.12,
          z,
        );
      }
    });
  },
});

// ---------------------------------------------------------------- rubbish

/** A comic fish bone, lying along x in the upright plane: a head, a spine, ribs and a tail. */
function fishBone(t: Tris, s: number, plain = false): void {
  const e = s * 0.028;
  const flat = (line: P2[], by: number) =>
    prismZ(
      t,
      line.map(([x, y]): P2 => [x * s, y * s]),
      -by * s,
      by * s,
    );
  // The head, its mouth open; the tail.
  flat(
    [
      [0.2, 0],
      [0.3, 0.16],
      [0.42, 0.13],
      [0.56, 0.03],
      [0.44, 0],
      [0.55, -0.05],
      [0.42, -0.13],
      [0.3, -0.14],
    ],
    0.045,
  );
  flat(
    [
      [-0.32, 0],
      [-0.54, 0.17],
      [-0.47, 0],
      [-0.54, -0.17],
    ],
    0.03,
  );
  box(t, -0.36 * s, 0.24 * s, -e, e, -e, e);
  for (const [k, h] of (plain
    ? [[-0.08, 0.16]]
    : [
        [0.1, 0.15],
        [-0.03, 0.16],
        [-0.16, 0.12],
      ]) as P2[]) {
    const w = plain ? e * 3 : e * 0.95;
    box(t, k * s - w, k * s + w, -h * s, h * s, -e * 0.9, e * 0.9);
  }
}

/** An old boot on its side of the story: a tall leg, a round toe, a heel. */
const boot = (t: Tris, s: number): void =>
  prismZ(
    t,
    (
      [
        [-0.32, 0],
        [-0.1, 0],
        [-0.06, 0.05],
        [0.4, 0.05],
        [0.5, 0.16],
        [0.42, 0.3],
        [0.12, 0.4],
        [0.08, 0.95],
        [-0.3, 1],
      ] as P2[]
    ).map(([x, y]): P2 => [x * s, y * s]),
    -0.16 * s,
    0.16 * s,
  );

/** Triangles tipped (about a line along z, then turned about the upright) and set down. */
function tipped(out: Tris, t: Tris, lean: number, turn: number, at: V3): void {
  const one: Tris = [];
  leant(one, t, 'z', lean);
  put(out, one, turn * (Math.PI / 2), at);
}

/** A gull's body, its wings folded and its beak and legs, standing at the middle of what it is on. */
const GULL: Record<'body' | 'wing' | 'beak', (t: Tris, s: number) => void> = {
  body(t, s) {
    const ring = (z: number, y: number, r: number): V3[] =>
      about([0, y * s, z * s], [0, 0, -1], [1, 0, 0], r * s, 6, 0);
    const line = [
      ring(0.3, 0.36, 0.1),
      ring(0.05, 0.36, 0.21),
      ring(-0.22, 0.42, 0.17),
      ring(-0.34, 0.52, 0.07),
    ];
    loft(t, [[[0, 0.42 * s, 0.56 * s]], ...line]);
    cap(t, line[3]!, [0, 0, -1]);
    ball(t, [0, 0.68 * s, -0.27 * s], [0.145 * s, 0.15 * s, 0.16 * s], 6, 4);
    bar(t, [0, 0.42 * s, -0.22 * s], [0, 0.66 * s, -0.26 * s], 0.11 * s, 5);
  },
  wing(t, s) {
    for (const e of [-1, 1])
      tetra(
        t,
        [e * 0.16 * s, 0.46 * s, -0.2 * s],
        [e * 0.21 * s, 0.5 * s, 0.1 * s],
        [e * 0.2 * s, 0.3 * s, 0.08 * s],
        [e * 0.06 * s, 0.44 * s, 0.68 * s],
      );
  },
  beak(t, s) {
    tetra(
      t,
      [-0.05 * s, 0.67 * s, -0.4 * s],
      [0.05 * s, 0.67 * s, -0.4 * s],
      [0, 0.74 * s, -0.4 * s],
      [0, 0.64 * s, -0.62 * s],
    );
    for (const e of [-1, 1])
      box(t, e * 0.08 * s - 0.02 * s, e * 0.08 * s + 0.02 * s, 0, 0.22 * s, -0.02 * s, 0.02 * s, ['y-']);
  },
};

/** A gull on the lookout for chips. */
export const gull = piece({
  id: 'util_gull',
  name: 'Gull',
  shelf: 'garden',
  sits: 'top',
  params: {
    s: size('Size', 1.25, 0.5, 6),
    skin: pick('Colour', COLOUR, 'trim'),
    wing: pick('Wings', COLOUR, 'metal'),
    beak: pick('Beak and legs', COLOUR, 'sign'),
  },
  build(o, m) {
    nearer(m, 'gull', o.skin, (t) => GULL.body(t, o.s));
    nearer(m, 'gull_wing', o.wing, (t) => GULL.wing(t, o.s));
    fine(m, o.beak, (t) => GULL.beak(t, o.s));
  },
});

/**
 * A mountain of rubbish, everything anyone ever threw away: the game raises it from the ground as a landfill
 * fills (all of it is the `mound` it scales).
 */
export const rubbishHeap = piece({
  id: 'util_rubbish_heap',
  name: 'Mountain of rubbish',
  shelf: 'industry',
  sits: 'ground',
  params: {
    w: size('Width', 38, 4, 48),
    d: size('Depth', 26, 4, 48),
    h: size('Height', 13, 1, 24),
    bags: count('Bags and boxes', 26, 0, 40),
    big: yes('Boot, bones and all', true),
    gulls: count('Gulls', 3, 0, 5),
    skin: pick('Heap', COLOUR, 'wood'),
    second: pick('Older heap', COLOUR, 'accent'),
    a: pick('Bags', COLOUR, 'door'),
    b: pick('Boxes', COLOUR, 'sign'),
    c: pick('Toys', COLOUR, 'awning'),
    bone: pick('Bones and fridges', COLOUR, 'trim'),
    dark: pick('Tyres and pots', COLOUR, 'metal'),
  },
  build(o, m) {
    const { w, d, h } = o;
    const n = 14;
    const wob = (i: number, j: number) => 0.86 + 0.14 * dice(((i % n) + n) * 7 + j * 31);
    /** How far out the heap reaches at a share of its height. */
    const reach = (f: number): number => {
      const line: P2[] = [
        [1, 0],
        [0.86, 0.3],
        [0.66, 0.42],
        [0.5, 0.74],
        [0.34, 0.86],
        [0.12, 1],
      ];
      return along(line)(f);
    };
    const ring = (f: number, j: number): V3[] =>
      Array.from({ length: n }, (_, i): V3 => {
        const a = (-i * TURN) / n;
        const q = reach(f) * wob(i, j);
        // Its top a little to one side.
        return [cos(a) * q * (w / 2) + f * w * 0.06, f * h, sin(a) * q * (d / 2)];
      });
    const size0 = Math.min(w, d, h * 2.4);
    m.in('mound', () => {
      const [r0, r1, r2, r3, r4, r5] = [
        ring(0, 0),
        ring(0.3, 1),
        ring(0.42, 2),
        ring(0.74, 3),
        ring(0.86, 4),
        ring(1, 5),
      ] as [V3[], V3[], V3[], V3[], V3[], V3[]];
      m.part('rubbish', o.second, (t) => {
        loft(t, [r0, r1, r2]);
        cap(t, r0, [0, -1, 0]);
        cap(t, r2, [0, 1, 0]);
      });
      const inner = r2.map((p): V3 => [p[0] * 0.985, p[1] - h * 0.02, p[2] * 0.985]);
      m.part('rubbish', o.skin, (t) => {
        loft(t, [inner, r3, r4, r5]);
        cap(t, inner, [0, -1, 0]);
        cap(t, r5, [0, 1, 0]);
      });
      /** On the heap's skin: round it, and how high. */
      const spot = (a: number, f: number, out = 0.97): V3 => {
        const q = reach(f) * 0.93 * out;
        return [cos(a) * q * (w / 2) + f * w * 0.06, f * h, sin(a) * q * (d / 2)];
      };
      const kinds: [string, Role][] = [
        ['bag', o.a],
        ['box', o.b],
        ['bag', o.dark],
        ['box', o.c],
        ['bag', o.bone],
      ];
      kinds.forEach(([name, skin], k) => {
        const make = (t: Tris) => {
          for (let i = k; i < o.bags; i += kinds.length) {
            const f = [0.06, 0.34, 0.2, 0.62, 0.48, 0.84][i % 6]!;
            const s = size0 * (0.05 + 0.028 * dice(i + 4));
            const at = spot(i * 2.399 + 0.5, f);
            at[1] = Math.max(at[1], s * 0.95);
            const one: Tris = [];
            if (name === 'bag') {
              lathe(
                one,
                [
                  [0, -s * 0.6],
                  [s, -s * 0.3],
                  [s * 0.85, s * 0.55],
                  [s * 0.2, s * 0.95],
                  [0, s * 1.2],
                ],
                6,
              );
            } else box(one, -s * 0.95, s * 0.95, -s * 0.7, s * 0.8, -s * 0.8, s * 0.8);
            tipped(t, one, (dice(i + 9) - 0.5) * 0.5, dice(i + 13) * 4, at);
          }
        };
        if (o.bags > k) nearer(m, name, skin, make);
      });
      // Gulls, wherever there is a flat place to stand.
      const perch: [V3, number][] = [
        [[w * 0.06 + w * 0.045, h * 0.995, -d * 0.02], 0.4],
        [spot(-0.55, 0.42, 0.9), 0.1],
        [spot(-2.75, 0.42, 0.9), 3.4],
        [spot(1.4, 0.86, 0.6), 2.2],
        [spot(2.6, 0.42, 0.9), 1.3],
      ];
      for (const [name, skin, make] of [
        ['gull', o.bone, GULL.body],
        ['gull_wing', o.dark, GULL.wing],
        [FINE, o.b, GULL.beak],
      ] as const)
        if (o.gulls)
          nearer(m, name, skin, (t) => {
            for (const [at, turn] of perch.slice(0, o.gulls)) {
              const one: Tris = [];
              make(one, size0 * 0.075 + 0.35);
              put(t, one, turn * (Math.PI / 2), at);
            }
          });
      if (!o.big) return;
      const S = size0;
      const item = (
        name: string,
        skin: Role,
        lean: number,
        turn: number,
        at: V3,
        near: Make,
        sky?: Make | null,
      ) => {
        const set =
          (make: Make): Make =>
          (t) => {
            const one: Tris = [];
            make(one);
            tipped(t, one, lean, turn, at);
          };
        drawn(m, name, skin, set(near), sky === undefined ? undefined : sky && set(sky));
      };
      const down = ([x, y, z]: V3, by: number): V3 => [x, y - by * S, z];
      // From the road (−z) and from its left: a fish bone, a boot, tyres, a fridge, a tin, a rubber ring, a clock.
      item(
        'fish_bone',
        o.bone,
        0.3,
        0.05,
        down(spot(-1.2, 0.72, 0.95), -0.19),
        (t) => fishBone(t, S * 0.52),
        (t) => fishBone(t, S * 0.52, true),
      );
      item('boot', o.c, -0.14, 0.3, down(spot(-2.35, 0.36), 0.06), (t) => boot(t, S * 0.26));
      item('fridge', o.bone, 0.16, -0.3, down(spot(-0.62, 0.34), 0.05), (t) =>
        box(t, -0.075 * S, 0.075 * S, 0, 0.27 * S, -0.07 * S, 0.07 * S),
      );
      item(
        'fridge_door',
        o.dark,
        0.16,
        -0.3,
        down(spot(-0.62, 0.34), 0.05),
        (t) => {
          box(t, -0.066 * S, 0.066 * S, 0.165 * S, 0.172 * S, -0.074 * S, 0.074 * S);
          for (const y of [0.1, 0.2])
            box(t, 0.035 * S, 0.05 * S, y * S, (y + 0.045) * S, -0.085 * S, -0.07 * S);
        },
        null,
      );
      const tyre = (t: Tris) =>
        lathe(
          t,
          [
            [0.11 * S, 0],
            [0.125 * S, 0.03 * S],
            [0.11 * S, 0.065 * S],
            [0.055 * S, 0.065 * S],
            [0.055 * S, 0],
            [0.11 * S, 0],
          ],
          9,
        );
      // (On the skyline a ring: its tread, its wall and the hole.)
      const plainTyre: Make = (t) =>
        lathe(
          t,
          [
            [0.12 * S, 0],
            [0.115 * S, 0.065 * S],
            [0.055 * S, 0.065 * S],
          ],
          8,
        );
      item('tyre', o.dark, 0.3, 0.8, down(spot(-1.75, 0.12), -0.01), tyre, plainTyre);
      item('tyre', o.dark, 0.62, 3.1, down(spot(0.35, 0.5), -0.05), tyre, plainTyre);
      item('tyre', o.dark, 0.2, 1.7, down(spot(2, 0.3), -0.01), tyre, plainTyre);
      // A tin with its lid bent up.
      const tin = (t: Tris) => {
        drum(
          t,
          [
            [0.075 * S, 0],
            [0.075 * S, 0.2 * S],
          ],
          9,
        );
        const lid: Tris = [];
        drum(
          lid,
          [
            [0.075 * S, 0],
            [0.075 * S, 0.012 * S],
          ],
          9,
        );
        const up: Tris = [];
        leant(
          up,
          lid.map((v, i) => (i % 3 === 0 ? v - 0.075 * S : v)),
          'z',
          -0.75,
        );
        for (let i = 0; i < up.length; i += 3) t.push(up[i]! + 0.075 * S, up[i + 1]! + 0.203 * S, up[i + 2]!);
      };
      const plainTin: Make = (t) =>
        drum(
          t,
          [
            [0.075 * S, 0],
            [0.075 * S, 0.22 * S],
          ],
          5,
        );
      item('tin', o.b, -0.22, 0.2, down(spot(-1.85, 0.62), 0.05), tin, plainTin);
      item('tin', o.a, 0.35, 2.2, down(spot(1.1, 0.4), 0.05), tin, plainTin);
      item('boot', o.a, 0.2, 2.4, down(spot(1.9, 0.72), 0.05), (t) => boot(t, S * 0.2), null);
      // An umbrella nobody could mend, stuck in the very top.
      const [ux, uz] = [w * 0.06, 0];
      item(
        'umbrella',
        o.c,
        0.12,
        0.4,
        [ux, h, uz],
        (t) =>
          lathe(
            t,
            [
              [0, 0.27 * S],
              [0.17 * S, 0.2 * S],
              [0.13 * S, 0.28 * S],
              [0, 0.34 * S],
            ],
            7,
          ),
        (t) =>
          lathe(
            t,
            [
              [0.17 * S, 0.2 * S],
              [0, 0.34 * S],
            ],
            5,
          ),
      );
      item(
        'umbrella_stick',
        o.dark,
        0.12,
        0.4,
        [ux, h, uz],
        (t) => bar(t, [0, -0.04 * S, 0], [0, 0.3 * S, 0], 0.01 * S + 0.03, 3),
        null,
      );
    });
  },
});

/** A yellow digger on its tracks, its bucket down in front. */
export const digger = piece({
  id: 'util_digger',
  name: 'Digger',
  shelf: 'garden',
  sits: 'ground',
  params: {
    l: size('Length', 8, 3, 16),
    skin: pick('Colour', COLOUR, 'sign'),
    dark: pick('Tracks', COLOUR, 'metal'),
  },
  build(o, m) {
    const s = o.l;
    // Body at the back, the arm reaching to the front (−z).
    const z0 = 0.27 * s;
    m.part('digger_track', o.dark, (t) => {
      for (const e of [-1, 1]) {
        const [a, b] = [e * 0.2 * s, e * 0.1 * s];
        prismX(
          t,
          [
            [z0 - 0.23 * s, 0],
            [z0 + 0.16 * s, 0],
            [z0 + 0.21 * s, 0.06 * s],
            [z0 + 0.16 * s, 0.125 * s],
            [z0 - 0.23 * s, 0.125 * s],
            [z0 - 0.28 * s, 0.06 * s],
          ],
          Math.min(a, b),
          Math.max(a, b),
        );
      }
    });
    m.part('digger_body', o.skin, (t) =>
      prismX(
        t,
        [
          [z0 - 0.2 * s, 0.14 * s],
          [z0 + 0.19 * s, 0.14 * s],
          [z0 + 0.23 * s, 0.2 * s],
          [z0 + 0.2 * s, 0.3 * s],
          [z0 - 0.02 * s, 0.32 * s],
          [z0 - 0.2 * s, 0.2 * s],
        ],
        -0.19 * s,
        0.19 * s,
      ),
    );
    nearer(m, 'digger_cab', 'glass', (t) =>
      prismX(
        t,
        [
          [z0 - 0.19 * s, 0.19 * s],
          [z0 + 0.02 * s, 0.19 * s],
          [z0 + 0.02 * s, 0.43 * s],
          [z0 - 0.13 * s, 0.43 * s],
        ],
        0.02 * s,
        0.185 * s,
      ),
    );
    nearer(m, 'digger_roof', o.skin, (t) =>
      prismX(
        t,
        [
          [z0 - 0.16 * s, 0.43 * s],
          [z0 + 0.04 * s, 0.43 * s],
          [z0 + 0.03 * s, 0.465 * s],
          [z0 - 0.14 * s, 0.465 * s],
        ],
        0.005 * s,
        0.2 * s,
      ),
    );
    m.part('digger_arm', o.skin, (t) => {
      const [a, b] = [-0.09 * s, -0.02 * s];
      prismX(
        t,
        [
          [z0 - 0.08 * s, 0.24 * s],
          [z0 - 0.16 * s, 0.24 * s],
          [z0 - 0.42 * s, 0.52 * s],
          [z0 - 0.37 * s, 0.58 * s],
          [z0 - 0.08 * s, 0.34 * s],
        ],
        a,
        b,
      );
      prismX(
        t,
        [
          [z0 - 0.36 * s, 0.57 * s],
          [z0 - 0.44 * s, 0.53 * s],
          [z0 - 0.6 * s, 0.17 * s],
          [z0 - 0.54 * s, 0.15 * s],
        ],
        a - 0.012 * s,
        b + 0.012 * s,
      );
    });
    nearer(m, 'digger_bucket', o.dark, (t) => {
      prismX(
        t,
        [
          [z0 - 0.53 * s, 0.22 * s],
          [z0 - 0.62 * s, 0.22 * s],
          [z0 - 0.73 * s, 0.1 * s],
          [z0 - 0.7 * s, 0.01 * s],
          [z0 - 0.56 * s, 0.02 * s],
        ],
        -0.145 * s,
        0.035 * s,
      );
    });
  },
});

/** A bin lorry, its tail open for the next bag. */
export const binLorry = piece({
  id: 'util_bin_lorry',
  name: 'Bin lorry',
  shelf: 'garden',
  sits: 'ground',
  params: {
    l: size('Length', 7, 3, 14),
    skin: pick('Colour', COLOUR, 'accent'),
    cab: pick('Cab', COLOUR, 'trim'),
    dark: pick('Wheels', COLOUR, 'metal'),
    light: pick('Light on top', COLOUR, 'sign'),
  },
  build(o, m) {
    const s = o.l;
    const [x, z] = [0.17 * s, s / 2];
    const near = () => {
      m.part('lorry_body', o.skin, (t) =>
        prismX(
          t,
          [
            [-z * 0.42, 0.1 * s],
            [z * 0.72, 0.1 * s],
            [z, 0.17 * s],
            [z, 0.27 * s],
            [z * 0.78, 0.46 * s],
            [-z * 0.42, 0.46 * s],
          ],
          -x,
          x,
        ),
      );
      // Its ribs, and the maw at the back.
      m.part('lorry_rib', o.cab, (t) => {
        for (const k of [-0.28, 0.1, 0.48])
          box(t, -x - 0.02 * s, x + 0.02 * s, 0.13 * s, 0.475 * s, z * k - 0.018 * s, z * k + 0.018 * s);
      });
      m.part('lorry_maw', o.dark, (t) =>
        quad(
          t,
          [-x * 0.82, 0.29 * s, z * 0.985],
          [x * 0.82, 0.29 * s, z * 0.985],
          [x * 0.82, 0.44 * s, z * 0.822],
          [-x * 0.82, 0.44 * s, z * 0.822],
        ),
      );
      m.part('lorry_cab', o.cab, (t) =>
        prismX(
          t,
          [
            [-z, 0.08 * s],
            [-z * 0.46, 0.08 * s],
            [-z * 0.46, 0.37 * s],
            [-z * 0.88, 0.37 * s],
            [-z, 0.21 * s],
          ],
          -x * 0.96,
          x * 0.96,
        ),
      );
      m.part('lorry_glass', 'glass', (t) => {
        const at = (k: number, e: number): V3 => [
          e * x * 0.84,
          (0.21 + 0.16 * k) * s + 0.02,
          -z + z * 0.12 * k - 0.03,
        ];
        quad(t, at(0.92, -1), at(0.92, 1), at(0.08, 1), at(0.08, -1));
        for (const e of [-1, 1]) {
          const p: V3[] = [
            [e * (x * 0.96 + 0.03), 0.22 * s, -z * 0.9],
            [e * (x * 0.96 + 0.03), 0.22 * s, -z * 0.6],
            [e * (x * 0.96 + 0.03), 0.345 * s, -z * 0.6],
            [e * (x * 0.96 + 0.03), 0.345 * s, -z * 0.82],
          ];
          cap(t, p, [e, 0, 0]);
        }
      });
      fine(m, o.light, (t) => box(t, -x * 0.5, x * 0.5, 0.37 * s, 0.41 * s, -z * 0.72, -z * 0.62, ['y-']));
      m.part('lorry_wheel', o.dark, (t) => {
        const r = 0.075 * s;
        for (const e of [-1, 1])
          for (const f of [-0.68, 0.3, 0.58])
            spun(
              t,
              'x',
              [
                [0, e * x - 0.03 * s],
                [r, e * x - 0.03 * s],
                [r, e * x + 0.03 * s],
                [0, e * x + 0.03 * s],
              ],
              7,
              [0, r, z * f],
            );
      });
    };
    if (!m.levels) return near();
    m.only(TRI_NEAR | TRI_FAR, near);
    if (s < 5) return;
    // Across the city it is a box of its colour.
    m.only(
      TRI_SKY,
      () => m.part('lorry_body', o.skin, (t) => box(t, -x, x, 0, 0.44 * s, -z, z, ['y-'])),
      true,
    );
  },
});

/** A bin on two wheels, as tall as a house, its lid open on what goes in it. */
export const giantBin = piece({
  id: 'util_giant_bin',
  name: 'Giant bin',
  shelf: 'walls',
  sits: 'ground',
  params: {
    w: size('Width', 8, 2, 18),
    d: size('Depth', 8, 2, 18),
    h: size('Height', 10, 2, 24),
    open: size('Lid open', 0.45, 0, 1, 0.05),
    of: pick('What is in it', ['nothing', 'bottles', 'paper', 'tins'], 'bottles'),
    skin: pick('Colour', [...SKINS, 'hedge'], 'accent'),
    dark: pick('Wheels and handle', COLOUR, 'metal'),
    a: pick('First thing in it', COLOUR, 'trim'),
    b: pick('Second thing in it', COLOUR, 'sign'),
  },
  build(o, m) {
    const { w, d, h } = o;
    const [x, z] = [w / 2, d / 2];
    const k = 0.84;
    // Its front stands straight, so there can be doors in it; its other sides lean out.
    const ring = (f: number, y: number): V3[] => {
      const q = k + (1 - k) * f;
      return plan([
        [-x * q, -z],
        [x * q, -z],
        [x * q, -z + d * q],
        [-x * q, -z + d * q],
      ]).map(([a, b]) => [a, y, b]);
    };
    const rim = h * 0.88;
    m.part('tub_body', o.skin, (t) => {
      loft(t, [ring(0, 0), ring(0.9, rim)]);
      cap(t, ring(0.9, rim), [0, 1, 0]);
    });
    const e = w * 0.035;
    const out = (by: number, y: number): V3[] =>
      plan([
        [-x - by, -z - by],
        [x + by, -z - by],
        [x + by, z + by],
        [-x - by, z + by],
      ]).map(([a, b]) => [a, y, b]);
    m.part('tub_rim', o.skin, (t) => {
      loft(t, [out(-e, rim - h * 0.06), out(e, rim - h * 0.05), out(e, rim)]);
      cap(t, out(-e, rim - h * 0.06), [0, -1, 0]);
      cap(t, out(e, rim), [0, 1, 0]);
    });
    // The dark inside, under what fills it.
    nearer(m, 'tub_inside', o.dark, (t) => cap(t, out(-e * 1.6, rim + 0.05), [0, 1, 0]));
    // The lid, hinged along the back.
    const lid = (t: Tris, plain: boolean) => {
      const one: Tris = [];
      const [t0, t1] = [h * 0.035, h * 0.09];
      const at = (q: number, a: number, b: number): V3[] =>
        plan([
          [-x * q - e, -a],
          [x * q + e, -a],
          [x * q + e, 0],
          [-x * q - e, 0],
        ]).map(([u, v]) => [u, b, v]);
      const long = d + e * 2;
      if (plain) loft(one, [at(1, long, 0), at(0.9, long * 0.95, t1)]);
      else loft(one, [at(1, long, 0), at(1, long, t0), at(0.86, long * 0.93, t1)]);
      cap(one, at(1, long, 0), [0, -1, 0]);
      cap(one, plain ? at(0.9, long * 0.95, t1) : at(0.86, long * 0.93, t1), [0, 1, 0]);
      const up: Tris = [];
      leant(up, one, 'x', o.open);
      for (let i = 0; i < up.length; i += 3) t.push(up[i]!, up[i + 1]! + rim + 0.02, up[i + 2]! + z + e);
    };
    drawn(
      m,
      'tub_lid',
      o.skin,
      (t) => lid(t, false),
      (t) => lid(t, true),
    );
    nearer(m, 'tub_handle', o.dark, (t) => {
      spun(
        t,
        'x',
        [
          [0, -x * 0.72],
          [h * 0.028, -x * 0.72],
          [h * 0.028, x * 0.72],
          [0, x * 0.72],
        ],
        6,
        [0, rim - h * 0.02, z + e + h * 0.05],
      );
      for (const s of [-1, 1])
        box(t, s * x * 0.6 - e * 0.6, s * x * 0.6 + e * 0.6, rim - h * 0.05, rim, z, z + e + h * 0.06);
    });
    drawn(
      m,
      'tub_wheel',
      o.dark,
      (t) => {
        const r = h * 0.1;
        for (const s of [-1, 1]) {
          const c = s * x * (k + 0.05);
          spun(
            t,
            'x',
            [
              [0, c - w * 0.05],
              [r, c - w * 0.05],
              [r, c + w * 0.05],
              [0, c + w * 0.05],
            ],
            10,
            [0, r, -z + d * k - r * 0.25],
          );
        }
      },
      null,
    );
    if (o.of === 'nothing') return;
    const y = rim - h * 0.1;
    const s = Math.min(w, d);
    /** What pokes out, further forward the more of it shows. */
    const put0 = (t: Tris, one: Tris, px: number, pz: number, lean: number, turn: number) =>
      tipped(t, one, lean, turn, [px * w, y, pz * d]);
    const bottle = (one: Tris, r: number, tall: number, n: number) =>
      drum(
        one,
        [
          [r, 0],
          [r, tall * 0.55],
          [r * 0.36, tall * 0.78],
          [r * 0.36, tall * 0.94],
          [r * 0.5, tall * 0.94],
          [r * 0.5, tall],
        ],
        n,
      );
    const tin = (one: Tris, r: number, tall: number) =>
      drum(
        one,
        [
          [r * 0.9, 0],
          [r, tall * 0.06],
          [r, tall * 0.94],
          [r * 0.9, tall],
        ],
        8,
      );
    const paper = (one: Tris, a: number, tall: number) => {
      box(one, -a, a, 0, tall, -a * 0.12, a * 0.12);
      box(one, -a * 0.86, a * 0.86, 0, tall * 0.93, a * 0.12, a * 0.3);
    };
    type Thing = [x: number, z: number, lean: number, turn: number, big: number];
    // (All in the front half: further back the lid comes down on them.)
    const first: Thing[] = [
      [0.21, -0.2, -0.16, 0.2, 1],
      [-0.27, -0.12, 0.2, 2.1, 0.7],
    ];
    const second: Thing[] = [
      [-0.1, -0.28, 0.12, 0.5, 0.9],
      [0.02, -0.02, -0.08, 1.2, 0.6],
    ];
    for (const [skin, list] of [
      [o.a, first],
      [o.b, second],
    ] as const)
      drawn(
        m,
        `tub_${o.of}`,
        skin,
        (t) => {
          for (const [px, pz, lean, turn, big] of list) {
            const one: Tris = [];
            if (o.of === 'bottles') bottle(one, s * 0.13 * big, h * 0.46 * big, 8);
            else if (o.of === 'tins') tin(one, s * 0.16 * big, h * 0.36 * big);
            else paper(one, s * 0.2 * big, h * 0.42 * big);
            put0(t, one, px, pz, lean, turn);
          }
        },
        (t) => {
          const [px, pz, lean, turn, big] = list[0]!;
          const one: Tris = [];
          const r = s * 0.15 * big;
          if (o.of === 'bottles')
            lathe(
              one,
              [
                [r, 0],
                [r, h * 0.26],
                [0, h * 0.5],
              ],
              4,
            );
          else box(one, -r, r, 0, h * 0.36 * big, -r * 0.6, r * 0.6, ['y-']);
          put0(t, one, px, pz, lean, turn);
        },
      );
  },
});

/** Three arrows chasing one another round: use it again. On a wall, or painted on the ground. */
export const chasingArrows = piece({
  id: 'util_arrows',
  name: 'Chasing arrows',
  shelf: 'shopfronts',
  sits: 'wall',
  params: {
    s: size('Size', 3, 0.75, 20),
    out: size('Stands out', 0.25, 0.05, 1, 0.05),
    lies: yes('Lies on the ground', false),
    back: pick('On a disc', ['none', ...COLOUR], 'none'),
    skin: pick('Colour', COLOUR, 'trim'),
  },
  build(o, m) {
    const r = o.s / 2;
    const face = (t: Tris, line: P2[], from: number, to: number) => {
      if (o.lies)
        prismY(
          t,
          line.map(([x, y]): P2 => [x, -y]),
          from,
          to,
          { open: 'start' },
        );
      else prismZ(t, line, -to, -from, { open: 'end' });
    };
    const from = o.back === 'none' ? 0 : o.out * 0.5;
    if (o.back !== 'none')
      drawn(
        m,
        'arrows_disc',
        o.back,
        (t) => face(t, around(14, r * 1.2), 0, from),
        o.s < 2 ? null : (t) => face(t, around(8, r * 1.22), 0, from),
      );
    /** One arrow: a third of the ring but for a gap, its head wider than it. */
    const arrow = (k: number, steps: number): P2[] => {
      const a0 = (k * TURN) / 3 + 0.35;
      const a1 = a0 + TURN / 3 - 0.95;
      const [q0, q1] = [r * 0.56, r * 0.88];
      const on = (q: number, a: number): P2 => [cos(a) * q, sin(a) * q];
      const ways = Array.from({ length: steps + 1 }, (_, i) => a0 + ((a1 - a0) * i) / steps);
      return [
        ...ways.map((a) => on(q1, a)),
        on(r * 1.08, a1),
        on(r * 0.74, a1 + 0.72),
        on(r * 0.36, a1),
        ...[...ways].reverse().map((a) => on(q0, a)),
      ];
    };
    drawn(
      m,
      'arrows',
      o.skin,
      (t) => {
        for (let k = 0; k < 3; k++) face(t, arrow(k, 3), Math.max(0, from - 0.02), o.out);
      },
      o.s < 2
        ? null
        : (t) => {
            for (let k = 0; k < 3; k++)
              cap(
                t,
                arrow(k, 1).map(([x, y]): V3 => (o.lies ? [x, o.out + 0.1, -y] : [x, y, -o.out - 0.1])),
                o.lies ? [0, 1, 0] : [0, 0, -1],
              );
          },
    );
  },
  host(o) {
    const t: Tris = [];
    if (o.lies) box(t, -99, 99, -99, 0, -99, 99);
    else box(t, -99, 99, -99, 199, 0, 2);
    return t;
  },
});

/** An arcade's grabber, as big as a hall: a pit of rubbish under a claw, a lit crown on four posts, a stick to steer by. */
export const clawMachine = piece({
  id: 'util_claw_machine',
  name: 'Giant claw machine',
  shelf: 'industry',
  sits: 'ground',
  params: {
    w: size('Width', 14, 5, 26),
    d: size('Depth', 12, 5, 26),
    h: size('Height', 18, 6, 36),
    base: size('Height of the box', 4.5, 1.5, 12),
    crown: size('Height of the crown', 3.5, 1, 9),
    drop: size('Rope', 3, 0.5, 14),
    over: size('Claw to one side', 1, -6, 6),
    frame: pick('Posts', SKINS, 'awning'),
    box: pick('Box', SKINS, 'wall'),
    top: pick('Crown', SKINS, 'awning'),
    band: pick('Its bands', COLOUR, 'sign'),
    claw: pick('Claw', COLOUR, 'metal'),
    a: pick('Rubbish', COLOUR, 'wood'),
    b: pick('Bags', COLOUR, 'door'),
    c: pick('Boxes', COLOUR, 'accent'),
  },
  build(o, m) {
    const { w, d } = o;
    const [x, z] = [w / 2, d / 2];
    const h = Math.max(o.h, o.base + o.crown + 3);
    const [y0, y1] = [o.base, h - o.crown];
    const p = Math.max(0.35, w * 0.05);
    m.part('claw_box', o.box, (t) => box(t, -x, x, 0, y0, -z, z, ['y-']));
    nearer(m, 'claw_band', o.band, (t) => {
      for (const y of [y0 - 0.5])
        loft(
          t,
          [
            [0, y - 0.05],
            [0.2, y],
            [0.2, y + 0.5],
            [-p * 1.2, y + 0.5],
          ].map(([by, v]) => rect(w + by! * 2, d + by! * 2).map(([u, q]): V3 => [u, v!, q])),
        );
    });
    m.part('claw_post', o.frame, (t) => {
      for (const s of [-1, 1])
        for (const f of [-1, 1]) {
          const [cx, cz] = [s * (x - p / 2), f * (z - p / 2)];
          box(t, cx - p / 2, cx + p / 2, y0, y1, cz - p / 2, cz + p / 2, ['y-', 'y+']);
        }
    });
    m.part('claw_crown', o.top, (t) => {
      const ring = (by: number, y: number): V3[] => rect(w + by * 2, d + by * 2).map(([u, q]) => [u, y, q]);
      loft(t, [ring(0.1, y1), ring(0.35, y1 + 0.3), ring(0.35, h - 0.6), ring(-w * 0.06, h)]);
      cap(t, ring(0.1, y1), [0, -1, 0]);
      cap(t, ring(-w * 0.06, h), [0, 1, 0]);
    });
    // Bulbs round the crown, lit every night.
    m.part('crown_lobby', 'shop_glass', (t) => {
      const q = Math.min(0.42, o.crown * 0.14);
      const y = (y1 + h) / 2 - 0.1;
      const lamp = (at: V3, u: V3, n: V3) => {
        const base = [
          [-1, 0],
          [0, -1],
          [1, 0],
          [0, 1],
        ].map(([a, b]) => add(add(at, u, a! * q), [0, 1, 0], b! * q));
        const tip = add(at, n, q * 0.9);
        const inside = add(at, n, -1);
        for (let i = 0; i < 4; i++) away(t, base[i]!, base[(i + 1) % 4]!, tip, inside);
      };
      for (const s of [-1, 1]) {
        const n = Math.max(3, Math.round(w / 2));
        for (let i = 0; i < n; i++)
          lamp([((i + 0.5) / n - 0.5) * w, y, s * (z + 0.37)], [1, 0, 0], [0, 0, s]);
        const k = Math.max(3, Math.round(d / 2));
        for (let i = 0; i < k; i++)
          lamp([s * (x + 0.37), y, ((i + 0.5) / k - 0.5) * d], [0, 0, 1], [s, 0, 0]);
      }
    });
    m.part('crown_band', o.band, (t) => {
      const ring = (by: number, y: number): V3[] => rect(w + by * 2, d + by * 2).map(([u, q]) => [u, y, q]);
      loft(t, [
        ring(0.3, y1 + 0.02),
        ring(0.55, y1 + 0.1),
        ring(0.55, y1 + 0.55),
        ring(0.3, y1 + 0.63),
        ring(0.3, y1 + 0.02),
      ]);
    });
    // The pit, heaped.
    const r = Math.min(x, z) - p * 0.6;
    const bed = Math.min(2.2, (y1 - y0) * 0.3);
    drawn(
      m,
      'pit_rubbish',
      o.a,
      (t) => {
        const ring = (k: number, y: number, j: number): V3[] =>
          Array.from({ length: 10 }, (_, i): V3 => {
            const a = (-i * TURN) / 10;
            const q = k * (0.85 + 0.15 * dice(i * 5 + j));
            return [cos(a) * q * (x - p), y0 + y, sin(a) * q * (z - p)];
          });
        loft(t, [
          ring(1.1, 0, 1).map(([a, b, c]) => [Math.max(-x, Math.min(x, a)), b, Math.max(-z, Math.min(z, c))]),
          ring(0.72, bed * 0.6, 2),
          [[-x * 0.12, y0 + bed, 0]],
        ]);
      },
      (t) =>
        lathe(
          t,
          [
            [r, y0],
            [0, y0 + bed],
          ],
          5,
        ),
    );
    for (const [k, skin] of [o.b, o.c].entries())
      nearer(m, 'pit_bag', skin, (t) => {
        for (let i = k; i < 9; i += 2) {
          const a = i * 2.4 + 0.3;
          const f = 0.35 + 0.5 * dice(i + 2);
          const s = w * (0.045 + 0.025 * dice(i));
          const at: V3 = [cos(a) * f * (x - p), y0 + bed * (1 - f) + s * 0.35, sin(a) * f * (z - p)];
          const one: Tris = [];
          if (k) box(one, -s, s, -s * 0.8, s * 0.8, -s * 0.9, s * 0.9);
          else ball(one, [0, 0, 0], [s, s * 0.95, s], 6, 3);
          tipped(t, one, 0.2 * (dice(i + 8) - 0.5), dice(i) * 4, at);
        }
      });
    // The claw: a rail across, a trolley, a rope, a boss and three hooked fingers, a bag in them.
    const cx = Math.max(-x * 0.55, Math.min(x * 0.55, o.over));
    const g = Math.min(w, d) * 0.19;
    const room = y1 - (y0 + bed) - g * 2.2;
    const drop = Math.max(0.3, Math.min(o.drop, room));
    const cy = y1 - 0.6 - drop;
    nearer(m, 'claw_rail', o.claw, (t) => {
      box(t, -x + p * 0.5, x - p * 0.5, y1 - 0.55, y1 - 0.15, -0.25, 0.25);
      box(t, cx - g * 0.5, cx + g * 0.5, y1 - 0.9, y1 - 0.1, -g * 0.45, g * 0.45);
    });
    m.part('claw_rope', o.claw, (t) => box(t, cx - 0.12, cx + 0.12, cy - 0.2, y1 - 0.8, -0.12, 0.12));
    const finger = (t: Tris, k: number, q: number) => {
      const a = (k * TURN) / 3 + 0.5;
      const at = (r0: number, y: number): V3 => [cx + cos(a) * r0, cy + y, sin(a) * r0];
      bar(t, at(g * 0.25, -g * 0.15), at(g * 1.02, -g * 0.75), q);
      bar(t, at(g * 1, -g * 0.68), at(g * 0.86, -g * 1.45), q);
      bar(t, at(g * 0.88, -g * 1.38), at(g * 0.4, -g * 1.85), q * 0.8, 4, q * 0.35);
    };
    drawn(
      m,
      'claw',
      o.claw,
      (t) => {
        drum(
          t,
          [
            [g * 0.3, cy - g * 0.35],
            [g * 0.48, cy - g * 0.2],
            [g * 0.48, cy + g * 0.12],
            [g * 0.2, cy + g * 0.3],
          ],
          8,
          cx,
          0,
        );
        for (let k = 0; k < 3; k++) finger(t, k, g * 0.14);
      },
      (t) =>
        lathe(
          t,
          [
            [g * 0.95, cy - g * 1.1],
            [g * 0.95, cy - g * 0.6],
            [0, cy + g * 0.2],
          ],
          4,
          cx,
          0,
        ),
    );
    nearer(m, 'claw_catch', o.b, (t) => ball(t, [cx, cy - g * 1.02, 0], [g * 0.66, g * 0.6, g * 0.66], 7, 4));
    // The desk on its front: a stick, and two buttons that light.
    const [q, top] = [w * 0.24, y0 * 0.72];
    m.part('claw_desk', o.band, (t) =>
      prismX(
        t,
        [
          [-z - w * 0.13, top * 0.82],
          [-z - w * 0.13, top * 0.66],
          [-z, top * 0.4],
          [-z, top],
        ],
        -q,
        q,
      ),
    );
    nearer(m, 'claw_stick', o.claw, (t) =>
      bar(
        t,
        [q * 0.45, top * 0.85, -z - w * 0.06],
        [q * 0.6, top * 0.9 + w * 0.1, -z - w * 0.075],
        w * 0.011 + 0.03,
      ),
    );
    nearer(m, 'claw_knob', o.top, (t) =>
      ball(t, [q * 0.6, top * 0.9 + w * 0.12, -z - w * 0.077], [w * 0.035, w * 0.035, w * 0.035], 7, 4),
    );
    nearer(m, 'button_lobby', 'shop_glass', (t) => {
      for (const k of [-0.15, -0.65]) {
        const [bz, by] = [-z - w * 0.065, top * 0.905];
        lathe(
          t,
          [
            [0, by - 0.3],
            [w * 0.028, by - 0.3],
            [w * 0.028, by + 0.2],
            [0, by + 0.28],
          ],
          6,
          q * k,
          bz,
        );
      }
    });
  },
});

/** A truck of coal on its rails: a trough on four wheels, heaped. */
export const coalTruck = piece({
  id: 'util_coal_truck',
  name: 'Truck of coal',
  shelf: 'garden',
  sits: 'ground',
  params: {
    l: size('Length', 5, 2, 12),
    skin: pick('Colour', COLOUR, 'awning'),
    dark: pick('Wheels', COLOUR, 'metal'),
    load: pick('Load', COLOUR, 'metal'),
  },
  build(o, m) {
    const s = o.l;
    const [x, z] = [s * 0.21, s / 2];
    const ring = (kx: number, kz: number, y: number): V3[] =>
      rect(x * 2 * kx, z * 2 * kz).map(([u, v]) => [u, y * s, v]);
    m.part('truck_trough', o.skin, (t) => {
      loft(t, [ring(0.72, 0.82, 0.13), ring(1, 0.96, 0.42)]);
      cap(t, ring(0.72, 0.82, 0.13), [0, -1, 0]);
      cap(t, ring(1, 0.96, 0.42), [0, 1, 0]);
    });
    m.part('truck_load', o.load, (t) =>
      loft(t, [ring(0.88, 0.86, 0.41), ring(0.42, 0.5, 0.56), [[0, 0.58 * s, 0.05 * s]]]),
    );
    nearer(m, 'truck_wheel', o.dark, (t) => {
      const r = 0.09 * s;
      for (const f of [-0.55, 0.55])
        spun(
          t,
          'x',
          [
            [0, -x * 0.82],
            [r, -x * 0.82],
            [r, x * 0.82],
            [0, x * 0.82],
          ],
          7,
          [0, r, z * f],
        );
    });
  },
});

/** A roof like the lid of a bin: round shoulders, a lip all round, a ridge or two and a grip on the front. */
export const lidRoof = piece({
  id: 'util_lid_roof',
  name: 'Bin-lid roof',
  shelf: 'roofs',
  sits: 'top',
  params: {
    w: size('Width', 7, 2, 24),
    d: size('Depth', 6, 2, 24),
    rise: size('Rises', 1.5, 0.5, 6),
    lip: size('Lip', 0.4, 0.1, 1.5, 0.05),
    skin: pick('Colour', ['roof', ...COLOUR], 'roof'),
    grip: pick('Grip', COLOUR, 'metal'),
  },
  build(o, m) {
    const { w, d, rise, lip } = o;
    const ring = (kx: number, kz: number, y: number): V3[] => rect(kx, kz).map(([u, v]) => [u, y, v]);
    const foot = ring(w + lip * 2, d + lip * 2, 0);
    const edge = Math.min(0.45, rise * 0.4);
    const top = ring(w * 0.62, d * 0.6, rise);
    drawn(
      m,
      'lid_roof',
      o.skin,
      (t) => {
        cap(t, foot, [0, -1, 0]);
        loft(t, [
          foot,
          ring(w + lip * 2, d + lip * 2, edge),
          ring(w * 0.97, d * 0.97, edge),
          ring(w * 0.88, d * 0.87, edge + (rise - edge) * 0.65),
          top,
        ]);
        cap(t, top, [0, 1, 0]);
      },
      (t) => {
        loft(t, [foot, ring(w * 0.75, d * 0.75, rise)]);
        cap(t, ring(w * 0.75, d * 0.75, rise), [0, 1, 0]);
      },
    );
    nearer(m, 'lid_grip', o.grip, (t) => {
      const [x, k] = [w * 0.22, 0.09 + d * 0.012];
      const z = -d / 2 - lip - k * 3.4;
      box(t, -x, x, edge * 0.3, edge * 0.3 + k * 2, z - k, z + k);
      for (const s of [-1, 1])
        box(t, s * x - k, s * x + k, edge * 0.3 + 0.01, edge * 0.3 + k * 2 - 0.01, z, -d / 2 - lip + 0.02);
    });
  },
});

/** A dial off a giant's cooker: a round knob on the wall with a grip across it and a mark at the top. */
export const dial = piece({
  id: 'util_dial',
  name: 'Cooker’s dial',
  shelf: 'industry',
  sits: 'wall',
  params: {
    r: size('Radius', 1, 0.5, 5),
    turned: count('Turned', 0, 0, 7),
    skin: pick('Colour', COLOUR, 'metal'),
    mark: pick('Mark', COLOUR, 'sign'),
  },
  build(o, m) {
    const { r } = o;
    drawn(
      m,
      'dial',
      o.skin,
      (t) =>
        spun(
          t,
          'z',
          [
            [0, -r * 0.3],
            [r * 0.86, -r * 0.3],
            [r, -r * 0.2],
            [r, 0],
          ],
          10,
        ),
      r < 0.9
        ? null
        : (t) =>
            spun(
              t,
              'z',
              [
                [0, -r * 0.3],
                [r * 0.94, -r * 0.3],
                [r * 0.94, 0],
              ],
              6,
            ),
    );
    const a = (o.turned * TURN) / 8;
    const [c, s] = [cos(a), sin(a)];
    const on = (x: number, y: number): P2 => [x * c - y * s, x * s + y * c];
    nearer(m, 'dial_grip', o.skin, (t) =>
      prismZ(
        t,
        // (Broader at the top, where its mark is.)
        [on(-r * 0.16, -r * 0.8), on(r * 0.16, -r * 0.8), on(r * 0.24, r * 0.8), on(-r * 0.24, r * 0.8)],
        -r * 0.6,
        -r * 0.28,
      ),
    );
    nearer(m, 'dial_mark', o.mark, (t) =>
      cap(
        t,
        [on(-r * 0.12, r * 0.1), on(r * 0.12, r * 0.1), on(r * 0.12, r * 0.74), on(-r * 0.12, r * 0.74)].map(
          ([x, y]): V3 => [x, y, -r * 0.6 - 0.04],
        ),
        [0, 0, -1],
      ),
    );
  },
});
