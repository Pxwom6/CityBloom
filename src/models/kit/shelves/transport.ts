import { TRI_FAR, TRI_NEAR, TRI_SKY } from '../../baked';
import { cos, hypot, sin } from '../../maths';
import type { Role } from '../../roles';
import {
  box,
  cap,
  cosSin,
  lathe,
  loft,
  ngon,
  prismX,
  prismY,
  prismZ,
  quad,
  tri,
  volume6,
  type P2,
  type Tris,
  type V3,
} from '../geometry';
import { count, pick, piece, size, yes, type Maker } from '../piece';

/**
 * What the ways in and out of the city, the diggings and the big projects needed that the kit had not: a depot that
 * is a bus, a ring of engine sheds round a turntable, a hard hat to work under, a pump that is a donkey, a flying
 * saucer on its beam, and so on: one great toy for each to be known by from the height people play.
 *
 * Each is a closed solid, or lies open only against the ground or itself. What the skyline may leave out is a part
 * of its own, and what is dear to draw far off says itself what stands in for it (`near` and `afar`).
 */

const COLOUR = ['awning', 'sign', 'accent', 'trim', 'door', 'metal', 'wood'] as const;
const WALLS = ['wall', 'wall_alt', 'trim', 'accent', 'metal', 'wood', 'awning', 'sign'] as const;
const ROOFS = ['roof', 'awning', 'accent', 'metal', 'sign', 'trim', 'wood'] as const;

const TURN = Math.PI * 2;

/** What is made close up, and what stands in for it on the skyline (there however small it is). */
const near = (m: Maker, make: () => void): void => (m.levels ? m.only(TRI_NEAR | TRI_FAR, make) : make());
const afar = (m: Maker, make: () => void): void => m.only(TRI_SKY, make, true);

/** A part drawn from as far as the building is, however small, so it fades with it and not in a speckle of dots. */
const stays = (m: Maker, name: string, role: Role, make: (t: Tris) => void): void =>
  m.stay(() => m.part(name, role, make));

const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a: V3, b: V3): V3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const unit = (a: V3): V3 => {
  const l = hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const mix = (a: V3, b: V3, k: number): V3 => [
  a[0] + (b[0] - a[0]) * k,
  a[1] + (b[1] - a[1]) * k,
  a[2] + (b[2] - a[2]) * k,
];

/** Points round a line, anticlockwise seen from the end it runs toward. */
function about(at: V3, along: V3, r: number, n: number, tall = 1): V3[] {
  const u = unit(cross(along, Math.abs(along[1]) < 0.9 ? [0, 1, 0] : [0, 0, 1]));
  const v = cross(along, u);
  return Array.from({ length: n }, (_, i) => {
    const a = ((i + 0.5) * TURN) / n;
    return add(add(at, u, cos(a) * r), v, sin(a) * r * tall);
  });
}

/** A bar from one point to another, `n` sides, closed at both ends. */
function rod(t: Tris, a: V3, b: V3, r: number, n = 4, to = r): void {
  const d = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
  const k = 1 / cos(Math.PI / n);
  const [p, q] = [about(a, d, r * k, n), about(b, d, to * k, n)];
  loft(t, [p, q]);
  cap(t, p, [-d[0], -d[1], -d[2]]);
  cap(t, q, d);
}

/** A round thing along a way through space: a ring of `n` at each point, its radius there, closed at the ends. */
function limb(t: Tris, way: readonly V3[], r: readonly number[], n: number, tall = 1): void {
  const last = way.length - 1;
  const rings = way.map((p, i) => {
    const [a, b] = [way[Math.max(0, i - 1)]!, way[Math.min(last, i + 1)]!];
    return about(p, unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), r[i]!, n, tall);
  });
  loft(t, rings);
  const d = (a: V3, b: V3): V3 => [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  cap(t, rings[0]!, d(way[1]!, way[0]!));
  cap(t, rings[last]!, d(way[last - 1]!, way[last]!));
}

/** A round solid on its foot: [radius, y] going up, closed at both ends. */
const drum = (t: Tris, line: readonly P2[], n: number, x = 0, z = 0): void =>
  lathe(t, [[0, line[0]![1]], ...line, [0, line[line.length - 1]![1]]], n, x, z);

/** A ball, or an egg, in flat facets: `n` round and `k` from foot to top. */
function ball(t: Tris, at: V3, r: V3, n: number, k: number): void {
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

/** Points round a circle in the upright plane, a flat at its foot. */
const round = (n: number, r: number, cx = 0, cy = 0): P2[] =>
  ngon(n, r).map(([x, y]): P2 => [x + cx, y + cy]);

/** A flat shape on a wall (facing −z), `out` in front of it. */
const onWall = (t: Tris, line: readonly P2[], out: number): void =>
  cap(
    t,
    line.map(([x, y]): V3 => [x, y, -out]),
    [0, 0, -1],
  );
const pane = (x0: number, x1: number, y0: number, y1: number): P2[] => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];

/** Feet that lean are cut off flat where they meet the ground. */
const onTheGround = (t: Tris): void => {
  for (let i = 1; i < t.length; i += 3) t[i] = Math.max(0, t[i]!);
};

// ---------------------------------------------------------------- buses, trams and lorries

/**
 * A bus big enough to park buses in: its nose to the right seen from the road (−x), a windscreen on its slope, panes
 * along its top deck, wheels and lamps. Its doors are cut in its side by whoever builds it.
 */
export const bigBus = piece({
  id: 'move_big_bus',
  name: 'Giant bus',
  shelf: 'walls',
  sits: 'ground',
  params: {
    l: size('Length', 20, 5, 32),
    d: size('Depth', 12, 3, 20),
    h: size('Height', 9, 4, 16),
    panes: count('Panes along it', 6, 1, 12),
    skin: pick('Colour', WALLS, 'awning'),
    top: pick('Roof', ROOFS, 'trim'),
    band: pick('Stripe', COLOUR, 'accent'),
    lamp: pick('Lamps', COLOUR, 'sign'),
  },
  build(o, m) {
    const [L, z, h] = [o.l / 2, o.d / 2, o.h];
    const brow = h * 0.9;
    const waist = h * 0.56;
    const slope = Math.min(h * 0.16, o.l * 0.12);
    const r = Math.min(h * 0.2, o.l * 0.1);
    m.part('bus_side', o.skin, (t) =>
      prismZ(
        t,
        [
          [-L, 0],
          [L, 0],
          [L, brow],
          [-L + slope, brow],
          [-L, waist],
        ],
        -z,
        z,
        { skip: (a, b) => a[1] === 0 && b[1] === 0 },
      ),
    );
    // The roof: a pale lid with its edges sloped off.
    const e = Math.min(z * 0.2, h * 0.12);
    const ring = (by: number, y: number): V3[] => [
      [-L + slope + by, y, z - by],
      [L - by, y, z - by],
      [L - by, y, -z + by],
      [-L + slope + by, y, -z + by],
    ];
    m.part('roof', o.top, (t) => {
      loft(t, [ring(0, brow), ring(e, h)]);
      cap(t, ring(e, h), [0, 1, 0]);
    });
    /** One long side at a time, x running to the left as you stand before it. */
    const side = (turn: number, make: (s: number) => void) =>
      m.at({ at: [0, 0, turn ? z : -z], turn }, () => make(turn ? -1 : 1));
    for (const turn of [0, 4])
      side(turn, (s) => {
        const x = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a]);
        const [x0, x1] = [-L + slope + o.l * 0.03, L - o.l * 0.03];
        const step = (x1 - x0) / o.panes;
        const gap = Math.min(0.45, step * 0.14);
        stays(m, 'stripe', o.band, (t) =>
          onWall(t, pane(...x(-L + 0.05, L), waist - h * 0.09, waist - h * 0.03), 0.06),
        );
        for (let k = 0; k < o.panes; k++)
          stays(m, 'window_band', 'glass', (t) =>
            onWall(
              t,
              pane(
                ...x(x0 + k * step + gap / 2, x0 + (k + 1) * step - gap / 2),
                waist + h * 0.04,
                brow - h * 0.05,
              ),
              0.08,
            ),
          );
        for (const at of [-L + r * 1.8, L - r * 1.8]) {
          m.part('wheel_arch', 'metal', (t) =>
            onWall(
              t,
              round(10, r * 1.18, s * at, r).map(([a, b]): P2 => [a, Math.max(0, b)]),
              0.05,
            ),
          );
          m.part('wheel', 'metal', (t) => prismZ(t, round(10, r, s * at, r), -0.45, 0, { open: 'end' }));
          m.part('wheel_hub', 'trim', (t) =>
            prismZ(t, round(8, r * 0.5, s * at, r), -0.6, -0.4, { open: 'end' }),
          );
        }
      });
    // Its face: the windscreen in two panes on the slope, a grille, two lamps and a bumper.
    const lie = (k: number, by: number): [number, number] => [
      -L + slope * k - by * 0.9,
      waist + (brow - waist) * k + by * 0.3,
    ];
    for (const s of [-1, 1])
      stays(m, 'window_band', 'glass', (t) => {
        const [a, b] = [lie(0.1, 0.08), lie(0.9, 0.08)];
        const [u, v] = [s * z * 0.03, s * z * 0.92];
        cap(
          t,
          [
            [a[0], a[1], u],
            [a[0], a[1], v],
            [b[0], b[1], v],
            [b[0], b[1], u],
          ],
          [-(brow - waist), slope, 0],
        );
      });
    m.at({ at: [-L, 0, 0], turn: 2 }, () => {
      stays(m, 'stripe', o.band, (t) => onWall(t, pane(-z, z, waist - h * 0.09, waist - h * 0.03), 0.06));
      for (const s of [-1, 1])
        m.part('head_lamp', o.lamp, (t) =>
          prismZ(t, round(8, Math.min(h * 0.085, z * 0.25), s * z * 0.7, h * 0.3), -0.35, 0, { open: 'end' }),
        );
      m.part('bumper', 'metal', (t) => box(t, -z, z, h * 0.05, h * 0.13, -0.4, 0, ['z+']));
    });
    // And its tail.
    m.at({ at: [L, 0, 0], turn: 6 }, () => {
      stays(m, 'stripe', o.band, (t) => onWall(t, pane(-z, z, waist - h * 0.09, waist - h * 0.03), 0.06));
      stays(m, 'window_band', 'glass', (t) =>
        onWall(t, pane(-z * 0.8, z * 0.8, waist + h * 0.04, brow - h * 0.05), 0.08),
      );
      m.part('bumper', 'metal', (t) => box(t, -z, z, h * 0.05, h * 0.13, -0.4, 0, ['z+']));
    });
  },
});

/** A tram: cream over its colour, panes all round, its ends narrowed, and a bow on its roof. */
export const tram = piece({
  id: 'move_tram',
  name: 'Tram',
  shelf: 'garden',
  sits: 'ground',
  params: {
    l: size('Length', 10, 4, 20),
    w: size('Width', 2.75, 1.5, 5),
    h: size('Height', 3.5, 2, 6),
    skin: pick('Colour', COLOUR, 'accent'),
    top: pick('Upper half', COLOUR, 'trim'),
    roof: pick('Roof', ROOFS, 'roof'),
  },
  build(o, m) {
    const { l, w, h } = o;
    const nose = Math.min(l * 0.12, w * 0.5);
    const shape = (by: number): P2[] => {
      const [x, z, k] = [l / 2 - by, w / 2 - by, w * 0.28];
      return [
        [-x + nose, -z],
        [x - nose, -z],
        [x, -k],
        [x, k],
        [x - nose, z],
        [-x + nose, z],
        [-x, k],
        [-x, -k],
      ];
    };
    const lift = h * 0.08;
    m.part('tram_skirt', o.skin, (t) => prismY(t, shape(0), lift, h * 0.44, { open: 'end' }));
    m.part('tram_body', o.top, (t) => prismY(t, shape(0), h * 0.44, h * 0.88, { open: 'start' }));
    m.part('tram_roof', o.roof, (t) => prismY(t, shape(-0.12), h * 0.86, h));
    near(m, () => {
      const [y0, y1] = [h * 0.5, h * 0.8];
      const n = Math.max(2, Math.round((l - 2 * nose) / 1.6));
      const step = (l - 2 * nose) / n;
      for (const turn of [0, 4])
        m.at({ at: [0, 0, turn ? w / 2 : -w / 2], turn }, () =>
          stays(m, 'window_band', 'glass', (t) => {
            for (let k = 0; k < n; k++) {
              const x = -l / 2 + nose + k * step;
              onWall(t, pane(x + step * 0.08, x + step * 0.92, y0, y1), 0.04);
            }
          }),
        );
      for (const turn of [2, 6])
        m.at({ at: [turn === 2 ? -l / 2 : l / 2, 0, 0], turn }, () => {
          stays(m, 'window_band', 'glass', (t) => onWall(t, pane(-w * 0.25, w * 0.25, y0, y1), 0.04));
          m.part('head_lamp', 'sign', (t) =>
            prismZ(t, round(6, h * 0.06, 0, h * 0.3), -0.12, 0, { open: 'end' }),
          );
        });
      m.part('tram_bow', 'metal', (t) => {
        box(t, -l * 0.05, l * 0.05, h, h * 1.07, -w * 0.2, w * 0.2, ['y-']);
        rod(t, [0, h * 1.05, 0], [l * 0.12, h * 1.28, 0], 0.05, 3);
        box(t, l * 0.1, l * 0.14, h * 1.26, h * 1.3, -w * 0.36, w * 0.36);
      });
      m.part('tram_wheel', 'metal', (t) => {
        for (const x of [-l * 0.25, l * 0.25])
          box(t, x - l * 0.08, x + l * 0.08, 0, lift + 0.05, -w * 0.4, w * 0.4, ['y-', 'y+']);
      });
    });
  },
});

// ---------------------------------------------------------------- the tram depot

/** Where a spoke `eighths` of a turn from straight back (+z) reaches at a distance: [x, z]. */
const spoke = (eighths: number, r: number): P2 => {
  const [c, s] = cosSin(eighths / 2);
  return [s * r, c * r];
};

/**
 * Sheds in part of a ring, each a flat eighth of it with a gabled roof running to the middle, open to the road:
 * its zero is the middle of the ring, so a turntable stands there and a door goes `inner` metres from it.
 */
export const roundhouse = piece({
  id: 'move_roundhouse',
  name: 'Ring of sheds',
  shelf: 'walls',
  sits: 'ground',
  params: {
    r: size('Out to its back wall', 19, 8, 40),
    inner: size('In to its doors', 9, 3, 24),
    n: count('Sheds', 5, 1, 7),
    h: size('Height of the walls', 6, 3, 14),
    rise: size('Rise', 2.5, 0.5, 8),
    skin: pick('Colour', WALLS, 'wall'),
    roof: pick('Roof', ROOFS, 'roof'),
    edge: pick('Edge', ['trim', 'sign', 'accent', 'metal'], 'trim'),
    door: pick('Doors at the ends', COLOUR, 'door'),
  },
  build(o, m) {
    const { h, rise } = o;
    // Corners stand further out than the flats between them.
    const k = 1 / cosSin(0.25)[0];
    const [r, i] = [o.r * k, Math.min(o.inner, o.r - 2) * k];
    const first = -o.n / 2;
    const at = (q: P2, y: number): V3 => [q[0], y, q[1]];
    m.part('wall', o.skin, (t) => {
      for (let b = 0; b < o.n; b++) {
        const [p, q, c] = [first + b, first + b + 1, first + b + 0.5];
        // Its back, looking out, and its front, looking in.
        const [a0, a1, am] = [spoke(p, r), spoke(q, r), spoke(c, o.r)];
        quad(t, at(a0, 0), at(a1, 0), at(a1, h), at(a0, h));
        tri(t, at(a0, h), at(a1, h), at(am, h + rise));
        const [b0, b1, bm] = [spoke(p, i), spoke(q, i), spoke(c, i / k)];
        quad(t, at(b1, 0), at(b0, 0), at(b0, h), at(b1, h));
        tri(t, at(b1, h), at(b0, h), at(bm, h + rise));
      }
      const last = first + o.n;
      const [e, f] = [spoke(first, i), spoke(first, r)];
      quad(t, at(e, 0), at(f, 0), at(f, h), at(e, h));
      const [u, v] = [spoke(last, i), spoke(last, r)];
      quad(t, at(v, 0), at(u, 0), at(u, h), at(v, h));
    });
    // Two tall windows in each end of the ring, which looks at the road askew.
    const ends = [
      [spoke(first, i), spoke(first, r)],
      [spoke(first + o.n, r), spoke(first + o.n, i)],
    ] as const;
    for (const [a, b] of ends) {
      const l = hypot(b[0] - a[0], b[1] - a[1]);
      const [ux, uz] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
      const w = Math.min(1.1, l * 0.12);
      for (const at of [0.3, 0.7])
        m.in('window', () => {
          const card = (by: number, out: number) => (t: Tris) => {
            const p = (s: number, y: number): V3 => [
              a[0] + ux * (l * at + s * (w - by)) - uz * out,
              y,
              a[1] + uz * (l * at + s * (w - by)) + ux * out,
            ];
            const [y0, y1] = [h * 0.28 + by, h * 0.76 - by];
            cap(t, [p(-1, y0), p(1, y0), p(1, y1 - w * 0.6), p(0, y1), p(-1, y1 - w * 0.6)], [-uz, 0, ux]);
          };
          stays(m, 'window_frame', 'frame', card(0, 0.05));
          stays(m, 'window_glass', 'glass', card(0.2, 0.09));
        });
      // And a door between them, for people.
      stays(m, 'door', o.door, (t) => {
        const p = (s: number, y: number): V3 => {
          const q = l * 0.5 + s * Math.min(0.9, l * 0.09);
          return [a[0] + ux * q - uz * 0.06, y, a[1] + uz * q + ux * 0.06];
        };
        const y1 = Math.min(3, h * 0.6);
        cap(t, [p(-1, 0.05), p(1, 0.05), p(1, y1), p(-1, y1)], [-uz, 0, ux]);
      });
    }
    const out = 0.6;
    const [R, I] = [r + out, i - out * 0.7];
    const up = 0.35;
    // The line of the eaves and ridges, from one end to the other.
    const line = (q: number, lift: number) => {
      const ring: V3[] = [];
      for (let b = 0; b <= o.n; b++) {
        ring.push(at(spoke(first + b, q), h + lift));
        if (b < o.n) ring.push(at(spoke(first + b + 0.5, q / k), h + rise + lift));
      }
      return ring;
    };
    const [lo, li, ho, hi] = [line(R, 0), line(I, 0), line(R, up), line(I, up)];
    m.part('roof', o.roof, (t) => {
      for (let j = 0; j + 1 < lo.length; j++) {
        quad(t, hi[j]!, ho[j]!, ho[j + 1]!, hi[j + 1]!);
        quad(t, lo[j]!, li[j]!, li[j + 1]!, lo[j + 1]!);
      }
    });
    stays(m, 'barge_board', o.edge, (t) => {
      for (let j = 0; j + 1 < lo.length; j++) {
        quad(t, lo[j]!, lo[j + 1]!, ho[j + 1]!, ho[j]!);
        quad(t, li[j + 1]!, li[j]!, hi[j]!, hi[j + 1]!);
      }
      const n = lo.length - 1;
      quad(t, li[0]!, lo[0]!, ho[0]!, hi[0]!);
      quad(t, lo[n]!, li[n]!, hi[n]!, ho[n]!);
    });
  },
});

/** An engine shed's great arched door, its two leaves with a pane in each and a fan of glass over them. */
export const archDoor = piece({
  id: 'move_arch_door',
  name: 'Engine-shed door',
  shelf: 'doors',
  sits: 'wall',
  params: {
    w: size('Width', 4.5, 2, 12),
    h: size('Height', 5.5, 2.5, 14),
    skin: pick('Colour', COLOUR, 'door'),
    frame: pick('Surround', ['trim', 'sign', 'metal', 'accent'], 'trim'),
  },
  build(o, m) {
    const x = o.w / 2;
    const spring = Math.max(o.h - x, o.h * 0.4);
    const top = o.h - spring;
    const line = (by: number): P2[] => [
      [x + by, 0],
      ...Array.from({ length: 7 }, (_, i): P2 => {
        const [c, s] = cosSin(i / 3);
        return [c * (x + by), spring + s * (top + by)];
      }),
      [-x - by, 0],
    ];
    m.part('garage_door_frame', o.frame, (t) => {
      const [a, b] = [line(0.4), line(0)];
      for (let i = 0; i + 1 < a.length; i++) {
        const v = (p: P2, z: number): V3 => [p[0], p[1], z];
        const [p, q, u, w] = [a[i]!, a[i + 1]!, b[i]!, b[i + 1]!];
        quad(t, v(q, -0.35), v(q, 0), v(p, 0), v(p, -0.35));
        quad(t, v(u, -0.35), v(w, -0.35), v(q, -0.35), v(p, -0.35));
        quad(t, v(u, 0), v(w, 0), v(w, -0.35), v(u, -0.35));
      }
      for (const [p, q] of [
        [a[0]!, b[0]!],
        [b[8]!, a[8]!],
      ] as const)
        quad(t, [q[0], 0, 0], [q[0], 0, -0.35], [p[0], 0, -0.35], [p[0], 0, 0]);
    });
    const at = spring * 0.94;
    for (const s of [-1, 1])
      m.part('garage_door', o.skin, (t) =>
        box(t, Math.min(s * 0.06, s * (x - 0.05)), Math.max(s * 0.06, s * (x - 0.05)), 0.05, at, -0.18, 0, [
          'z+',
        ]),
      );
    m.part('garage_door', 'metal', (t) => onWall(t, line(0), 0.05));
    m.part('window_glass', 'glass', (t) => {
      onWall(
        t,
        Array.from({ length: 7 }, (_, i): P2 => {
          const [c, s] = cosSin(i / 3);
          return [c * (x - 0.15), spring + 0.12 + s * (top - 0.3)];
        }),
        0.12,
      );
      for (const s of [-1, 1])
        onWall(t, pane(s * x * 0.5 - x * 0.28, s * x * 0.5 + x * 0.28, at * 0.55, at * 0.88), 0.22);
    });
  },
});

/** A turntable for whatever runs on rails: a round pit, a deck across it with its rails, and a rail round. */
export const turntable = piece({
  id: 'move_turntable',
  name: 'Turntable',
  shelf: 'industry',
  sits: 'ground',
  params: {
    r: size('Radius', 7, 2, 20),
    w: size('Width of the deck', 3.5, 1.5, 8),
    turn: count('Turned, in eighths', 1, 0, 7),
    rim: pick('Rim', COLOUR, 'sign'),
    deck: pick('Deck', ['wood', 'paving', 'metal', 'trim'], 'wood'),
  },
  build(o, m) {
    const { r } = o;
    const wide = Math.min(0.7, r * 0.12);
    m.part('turntable_rim', o.rim, (t) =>
      lathe(
        t,
        [
          [r, 0],
          [r, 0.3],
          [r - wide, 0.3],
          [r - wide, 0],
        ],
        16,
      ),
    );
    m.part('turntable_pit', 'asphalt', (t) =>
      cap(
        t,
        ngon(16, r - wide + 0.05).map(([x, z]): V3 => [x, 0.12, z]),
        [0, 1, 0],
      ),
    );
    const c = Math.min(o.w, r) / 2;
    const l = hypot(1, 0) * (r - wide * 0.4) * 0.98;
    m.at({ turn: o.turn }, () => {
      const z = Math.max(l * 0.94, 0.5);
      m.part('turntable_deck', o.deck, (t) => box(t, -c, c, 0.1, 0.38, -z, z));
      near(m, () => {
        m.part('rail', 'metal', (t) => {
          for (const s of [-1, 1]) box(t, s * 0.8 - 0.09, s * 0.8 + 0.09, 0.38, 0.52, -z, z, ['y-']);
        });
        m.part('turntable_rail', o.rim, (t) => {
          for (const s of [-1, 1]) {
            for (const e of [-0.8, 0, 0.8])
              rod(t, [s * (c - 0.12), 0.38, e * z], [s * (c - 0.12), 1.4, e * z], 0.06, 3);
            box(t, s * (c - 0.12) - 0.07, s * (c - 0.12) + 0.07, 1.36, 1.5, -z * 0.86, z * 0.86);
          }
        });
      });
    });
  },
});

const LORRIES = ['box', 'plough', 'mixer', 'tipper'] as const;

/** A toy lorry, its nose to the road: a box on it, a snow plough before it, a mixing drum or a load of stone. */
export const lorry = piece({
  id: 'move_lorry',
  name: 'Lorry',
  shelf: 'garden',
  sits: 'ground',
  params: {
    kind: pick('Kind', LORRIES, 'box'),
    l: size('Length', 8, 3, 20),
    skin: pick('Cab', COLOUR, 'awning'),
    load: pick('What it carries', [...COLOUR, 'wall', 'wall_alt', 'paving'], 'trim'),
    second: pick('Its stripes', COLOUR, 'sign'),
  },
  build(o, m) {
    near(m, () => {
      const s = o.l;
      const [x, z] = [s * 0.17, s / 2];
      const low = s * 0.09;
      const cab = -z + s * 0.27;
      const top = s * 0.36;
      m.part('lorry_cab', o.skin, (t) =>
        prismX(
          t,
          [
            [-z, low],
            [cab, low],
            [cab, top],
            [-z + s * 0.08, top],
            [-z, s * 0.22],
          ],
          -x,
          x,
        ),
      );
      m.part('lorry_bed', 'metal', (t) => box(t, -x * 0.8, x * 0.8, low, low + s * 0.05, cab - 0.05, z));
      const y = low + s * 0.05;
      const [z0, z1] = [cab + s * 0.03, z];
      if (o.kind === 'box')
        m.part('lorry_load', o.load, (t) =>
          // (Its top a touch shorter than its floor.)
          prismX(
            t,
            [
              [z0, y],
              [z1, y],
              [z1 - s * 0.01, s * 0.46],
              [z0 + s * 0.01, s * 0.46],
            ],
            -x * 1.08,
            x * 1.08,
          ),
        );
      else if (o.kind === 'mixer')
        [o.load, o.second].forEach((skin, odd) =>
          m.part('lorry_drum', skin, (t) => {
            // A drum on its side, a little higher at the back, in stripes round it.
            const way = [0, 0.18, 0.5, 0.82, 1].map((q): V3 => [
              0,
              y + s * (0.17 + q * 0.07),
              z0 + (z1 - z0) * q,
            ]);
            const r = [0.09, 0.165, 0.18, 0.13, 0.07].map((q) => q * s);
            for (let i = odd; i < 4; i += 2) limb(t, way.slice(i, i + 2), r.slice(i, i + 2), 8);
          }),
        );
      else {
        m.part('lorry_tub', o.kind === 'plough' ? o.skin : o.second, (t) =>
          prismX(
            t,
            [
              [z0, y],
              [z1 - s * 0.05, y],
              [z1, s * 0.3],
              [z0, s * 0.3],
            ],
            -x,
            x,
          ),
        );
        m.part('lorry_load', o.load, (t) => {
          const ring = (k: number, up: number): V3[] => [
            [-x * k, up, z1 - (1 - k) * z * 0.6],
            [x * k, up, z1 - (1 - k) * z * 0.6],
            [x * k, up, z0 + (1 - k) * z * 0.6],
            [-x * k, up, z0 + (1 - k) * z * 0.6],
          ];
          loft(t, [ring(0.94, s * 0.29), ring(0.35, s * 0.4)]);
          cap(t, ring(0.94, s * 0.29), [0, -1, 0]);
          cap(t, ring(0.35, s * 0.4), [0, 1, 0]);
        });
      }
      near(m, () => {
        m.part('lorry_glass', 'glass', (t) => {
          const a = (k: number, e: number): V3 => [
            e * x * 0.88,
            s * (0.22 + 0.14 * k) + 0.02,
            -z + s * 0.08 * k - 0.03,
          ];
          quad(t, a(0.92, -1), a(0.92, 1), a(0.08, 1), a(0.08, -1));
          for (const e of [-1, 1])
            cap(
              t,
              [
                [e * (x + 0.02), s * 0.23, -z + s * 0.06],
                [e * (x + 0.02), s * 0.23, cab - s * 0.04],
                [e * (x + 0.02), s * 0.34, cab - s * 0.04],
                [e * (x + 0.02), s * 0.34, -z + s * 0.1],
              ],
              [e, 0, 0],
            );
        });
        m.part('car_wheel', 'metal', (t) => {
          const [r, w] = [s * 0.075, s * 0.05];
          for (const e of [-1, 1])
            for (const at of [-z + s * 0.15, z - s * 0.32, z - s * 0.13])
              prismX(t, round(8, r, at, r), e * (x - w * 0.4) - w / 2, e * (x - w * 0.4) + w / 2);
        });
        if (o.kind === 'plough')
          m.part('plough_blade', o.second, (t) =>
            // A blade curled like a wave before it, wider than it is.
            prismX(
              t,
              [
                [-z - s * 0.02, s * 0.03],
                [-z - s * 0.09, s * 0.02],
                [-z - s * 0.06, s * 0.1],
                [-z - s * 0.09, s * 0.19],
                [-z - s * 0.02, s * 0.17],
              ],
              -x * 1.4,
              x * 1.4,
            ),
          );
      });
    });
    // Across the city: a cab and what is behind it.
    afar(m, () => {
      const [x, z, low] = [o.l * 0.17, o.l / 2, o.l * 0.06];
      m.part('lorry_cab', o.skin, (t) => box(t, -x, x, low, o.l * 0.34, -z, -z + o.l * 0.27, ['y-']));
      const tall = o.kind === 'box' ? 0.46 : 0.36;
      m.part('lorry_load', o.kind === 'tipper' ? o.second : o.load, (t) =>
        box(t, -x, x, low, o.l * tall, -z + o.l * 0.3, z, ['y-']),
      );
    });
  },
});

// ---------------------------------------------------------------- the works yard

/** A hard hat as big as a roof: a dome in flats with three ribs over it, a brim, and a peak to the road. */
export const hardHat = piece({
  id: 'move_hard_hat',
  name: 'Giant hard hat',
  shelf: 'roofs',
  sits: 'top',
  params: {
    r: size('Radius', 9, 2, 20),
    h: size('Height', 7.5, 1.5, 18),
    brim: size('Brim', 1.25, 0.25, 4),
    sides: count('Sides', 16, 8, 24),
    skin: pick('Colour', ROOFS, 'sign'),
    band: pick('Band', COLOUR, 'trim'),
  },
  build(o, m) {
    const { r, h, brim } = o;
    const n = o.sides;
    const thick = Math.min(0.5, h * 0.12);
    m.part('hat_brim', o.skin, (t) => {
      // Round, and drawn out to a peak over the way in.
      const ring = (by: number, y: number): V3[] =>
        ngon(n, r + by).map(([x, z]): V3 => {
          const peak = z < 0 && by > 0 ? ((z * z) / (r + by) / (r + by)) * brim * 1.1 : 0;
          return [x, y - peak * 0.22, z - peak];
        });
      const [a, b, c] = [ring(-r * 0.3, 0), ring(brim, 0), ring(brim, thick)];
      loft(t, [a, b, c, ring(0, thick * 1.5)]);
      cap(t, a, [0, -1, 0]);
    });
    // Round-shouldered, as a hat is: how far out, and how high, by share.
    const dome: P2[] = [
      [1, 0],
      [0.98, 0.3],
      [0.87, 0.58],
      [0.64, 0.81],
      [0.33, 0.95],
      [0, 1],
    ];
    const at = ([c, y]: P2): P2 => [r * c, thick + (h - thick) * y];
    m.part('roof', o.skin, (t) => lathe(t, dome.map(at), n));
    m.part('hat_band', o.band, (t) => {
      const [y0, y1] = [thick * 1.2, thick * 1.5 + h * 0.13];
      lathe(
        t,
        [
          [r * 0.88, y0],
          [r * 1.03, y0],
          [r * 1.02, y1],
          [r * 0.88, y1],
          [r * 0.88, y0],
        ],
        n,
      );
    });
    m.part('hat_rib', o.skin, (t) => {
      const lift = r * 0.06;
      const w = r * 0.085;
      /** How high the dome is a way out from its middle. */
      const high = (out: number) => {
        const c = Math.min(1, out / r);
        const i = dome.findIndex((p) => p[0] <= c);
        const [a, b] = [dome[Math.max(0, i - 1)]!, dome[i]!];
        const k = a[0] === b[0] ? 1 : (a[0] - c) / (a[0] - b[0]);
        return at([0, a[1] + (b[1] - a[1]) * k])[1];
      };
      for (const side of [-0.36, 0, 0.36]) {
        const x = side * r;
        const far = Math.sqrt(1 - side * side) * r;
        // From the band at the back of it, over the top, to the band at the front.
        const line: P2[] = Array.from({ length: 9 }, (_, i): P2 => {
          const c = cosSin(0.14 + (i * 1.72) / 8)[0];
          return [c * (far + lift), high(hypot(x, c * far)) + lift * (1 - c * c * 0.5)];
        });
        prismX(t, line, x - w, x + w);
      }
    });
  },
});

/** A cement mixer as a yard keeps one: a drum in stripes, tipped back between two posts, its mouth to the sky. */
export const mixer = piece({
  id: 'move_mixer',
  name: 'Cement mixer',
  shelf: 'industry',
  sits: 'ground',
  params: {
    s: size('Height', 5, 1.5, 16),
    skin: pick('Colour', COLOUR, 'accent'),
    second: pick('Stripes', COLOUR, 'trim'),
    frame: pick('Frame', COLOUR, 'sign'),
  },
  build(o, m) {
    near(m, () => {
      const s = o.s;
      const [r, y] = [s * 0.34, s * 0.52];
      // The drum's own line, from its foot to its mouth, leaning back.
      const d = unit([0, 0.8, -0.6]);
      const c: V3 = [0, y, 0];
      const at = (q: number) => add(c, d, q * s);
      const line: [number, number][] = [
        [-0.32, 0.16],
        [-0.18, 0.32],
        [0.06, 0.34],
        [0.28, 0.22],
        [0.42, 0.16],
      ];
      [o.skin, o.second].forEach((skin, odd) =>
        m.part('mixer_drum', skin, (t) => {
          for (let i = odd; i + 1 < line.length; i += 2) {
            const [a, b] = [line[i]!, line[i + 1]!];
            limb(t, [at(a[0]), at(b[0])], [a[1] * s, b[1] * s], 10);
          }
        }),
      );
      m.part('mixer_mouth', 'metal', (t) => limb(t, [at(0.41), at(0.45)], [s * 0.19, s * 0.19], 10));
      m.part('mixer_frame', o.frame, (t) => {
        const w = s * 0.045;
        for (const e of [-1, 1]) {
          const x = e * (r + w * 1.8);
          rod(t, [x, 0, -s * 0.24], [x, y, 0], w);
          rod(t, [x, 0, s * 0.24], [x, y, 0], w);
        }
        rod(t, [-r - w * 3, y, 0], [r + w * 3, y, 0], w * 1.2, 6);
        onTheGround(t);
      });
    });
    afar(m, () => {
      const s = o.s;
      const at = (q: number): V3 => [0, s * (0.52 + 0.8 * q), -0.6 * s * q];
      m.part('mixer_drum', o.skin, (t) =>
        limb(t, [at(-0.32), at(0), at(0.44)], [0.2 * s, 0.38 * s, 0.2 * s], 6),
      );
      m.part('mixer_drum', o.second, (t) => limb(t, [at(0.08), at(0.24)], [0.38 * s, 0.33 * s], 6));
      m.part('mixer_frame', o.frame, (t) => {
        for (const e of [-1, 1])
          box(t, e * 0.42 * s - s * 0.05, e * 0.42 * s + s * 0.05, 0, s * 0.56, -s * 0.12, s * 0.12, ['y-']);
      });
    });
  },
});

/** A traffic cone: a square foot and a striped cone. */
export const cone = piece({
  id: 'move_cone',
  name: 'Traffic cone',
  shelf: 'garden',
  sits: 'ground',
  params: {
    h: size('Height', 1.5, 0.5, 14),
    skin: pick('Colour', COLOUR, 'awning'),
    band: pick('Stripes', COLOUR, 'trim'),
  },
  build(o, m) {
    near(m, () => {
      const h = o.h;
      const n = h > 3 ? 10 : 6;
      const r = (y: number) => h * (0.3 - 0.25 * y);
      m.part('cone_foot', o.skin, (t) =>
        box(t, -h * 0.36, h * 0.36, 0, h * 0.07, -h * 0.36, h * 0.36, ['y-']),
      );
      const rings = [0.07, 0.34, 0.5, 0.64, 0.78, 1].map((q): P2 => [r(q), q * h]);
      [o.skin, o.band].forEach((skin, odd) =>
        m.part('cone', skin, (t) => {
          for (let i = odd; i < 5; i += 2)
            lathe(t, [rings[i]!, rings[i + 1]!, ...(i === 4 ? [[0, h] as P2] : [])], n);
        }),
      );
    });
    if (o.h < 3) return;
    const w = o.h * 0.24;
    afar(m, () => {
      m.part('cone', o.skin, (t) =>
        lathe(
          t,
          [
            [w, 0],
            [0, o.h],
          ],
          5,
        ),
      );
      m.part('cone', o.band, (t) =>
        lathe(
          t,
          [
            [w * 0.66 + 0.05, o.h * 0.4],
            [w * 0.4 + 0.05, o.h * 0.66],
          ],
          5,
        ),
      );
    });
  },
});

/** A little round-backed car, its nose to the road: a body, a dome of glass and four wheels, whole from as far as its car park is. */
export const smallCar = piece({
  id: 'move_small_car',
  name: 'Small car',
  shelf: 'garden',
  sits: 'ground',
  params: {
    l: size('Length', 4, 2, 8),
    skin: pick('Colour', COLOUR, 'awning'),
    top: pick('Roof', COLOUR, 'trim'),
  },
  build(o, m) {
    const s = o.l;
    const [x, z] = [s * 0.22, s / 2];
    near(m, () => {
      stays(m, 'car_body', o.skin, (t) =>
        prismX(
          t,
          [
            [-z, s * 0.08],
            [z, s * 0.08],
            [z, s * 0.22],
            [z * 0.7, s * 0.29],
            [-z * 0.6, s * 0.28],
            [-z, s * 0.18],
          ],
          -x,
          x,
        ),
      );
      const ring = (k: number, z0: number, z1: number, y: number): V3[] => [
        [-x * k, y, z1],
        [x * k, y, z1],
        [x * k, y, z0],
        [-x * k, y, z0],
      ];
      stays(m, 'car_glass', 'glass', (t) =>
        loft(t, [ring(0.94, -z * 0.45, z * 0.75, s * 0.26), ring(0.72, -z * 0.12, z * 0.5, s * 0.41)]),
      );
      stays(m, 'car_roof', o.top, (t) =>
        box(t, -x * 0.74, x * 0.74, s * 0.4, s * 0.43, -z * 0.14, z * 0.52, ['y-']),
      );
      m.part('car_wheel', 'metal', (t) => {
        const w = s * 0.03;
        for (const e of [-1, 1])
          for (const f of [-0.6, 0.6])
            box(t, e * x - w, e * x + w, 0, s * 0.17, z * f - s * 0.085, z * f + s * 0.085, ['y-']);
      });
    });
    afar(m, () => m.part('car_body', o.skin, (t) => box(t, -x, x, 0, s * 0.33, -z, z, ['y-'])));
  },
});

// ---------------------------------------------------------------- the diggings

/** The winding tower over a pit: two legs up, two legs back, and two great wheels turning at its head. */
export const headframe = piece({
  id: 'move_headframe',
  name: 'Winding tower',
  shelf: 'industry',
  sits: 'ground',
  params: {
    h: size('Height', 20, 6, 48),
    w: size('Width', 5, 2, 14),
    back: size('Legs stand back', 11, 2, 30),
    wheel: size('Wheels’ radius', 2.5, 0.75, 8),
    rope: size('Ropes reach back', 0, 0, 40),
    skin: pick('Colour', COLOUR, 'awning'),
    rim: pick('Wheels', COLOUR, 'sign'),
  },
  build(o, m) {
    const { h, w, back } = o;
    const e = 0.18 + h * 0.012;
    const x = w / 2;
    // The upright legs lean together a little; the others prop them from +z.
    const leg = (s: number, y: number): V3 => [s * x * (1 - 0.35 * (y / h)), y, 0];
    const prop = (s: number, k: number): V3 => mix([s * x * 1.15, 0, back], [s * x * 0.65, h, 0.2], k);
    const twin = (s: number, y: number): V3 => [
      s * x * (1 - 0.35 * (y / h)),
      y,
      -Math.min(back * 0.3, w * 0.7),
    ];
    const legs = (t: Tris, sides: number, q: number) => {
      for (const s of [-1, 1]) {
        rod(t, leg(s, 0), leg(s, h), e * q, sides);
        rod(t, twin(s, 0), twin(s, h), e * q, sides);
        rod(t, prop(s, 0), prop(s, 1), e * 1.15 * q, sides);
      }
      onTheGround(t);
    };
    near(m, () => m.part('headframe', o.skin, (t) => legs(t, 4, 1)));
    afar(m, () => m.part('headframe', o.skin, (t) => legs(t, 3, 1.1)));
    m.part('headframe_deck', o.skin, (t) => {
      const [z0, z1] = [twin(1, 0)[2] - e * 2, e * 3];
      box(t, -x * 0.65 - e * 2, x * 0.65 + e * 2, h - e, h + e, z0, z1);
    });
    near(m, () =>
      m.part('headframe_brace', o.skin, (t) => {
        const n = Math.max(2, Math.round(h / 7));
        const f = e * 0.55;
        for (let k = 0; k < n; k++) {
          const [y0, y1] = [(h * k) / n, (h * (k + 1)) / n];
          rod(t, leg(k % 2 ? 1 : -1, y0), leg(k % 2 ? -1 : 1, y1), f, 3);
          rod(t, twin(k % 2 ? -1 : 1, y0), twin(k % 2 ? 1 : -1, y1), f, 3);
          for (const s of [-1, 1]) rod(t, twin(s, y0), leg(s, y1), f, 3);
        }
        for (const q of [0.33, 0.66]) {
          rod(t, prop(-1, q), prop(1, q), f, 3);
          for (const s of [-1, 1]) rod(t, leg(s, h * q), prop(s, q), f, 3);
        }
        onTheGround(t);
      }),
    );
    // The wheels, side by side: a rim, spokes, and a rope from each down to the winding house.
    const R = o.wheel;
    const y = h + e + R * 0.92;
    const z = twin(1, 0)[2] / 2;
    for (const s of [-1, 1]) {
      const c = s * Math.min(x * 0.4, R * 0.5);
      const f = Math.max(0.1, R * 0.075);
      const rim = (t: Tris, n: number) => {
        const [a, b] = [round(n, R), round(n, R * 0.8)];
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n;
          const v = (p: P2, q: number): V3 => [c + q * f, y + p[1], z + p[0]];
          quad(t, v(a[i]!, 1), v(a[i]!, -1), v(a[j]!, -1), v(a[j]!, 1));
          quad(t, v(b[i]!, -1), v(b[i]!, 1), v(b[j]!, 1), v(b[j]!, -1));
          quad(t, v(b[i]!, 1), v(a[i]!, 1), v(a[j]!, 1), v(b[j]!, 1));
          quad(t, v(a[i]!, -1), v(b[i]!, -1), v(b[j]!, -1), v(a[j]!, -1));
        }
      };
      near(m, () => m.part('winding_wheel', o.rim, (t) => rim(t, 12)));
      if (s > 0) afar(m, () => m.part('winding_wheel', o.rim, (t) => rim(t, 8)));
      near(m, () =>
        m.part('wheel_spoke', o.rim, (t) => {
          for (const q of [0, 1 / 1.5, 2 / 1.5]) {
            const [k, u] = cosSin(q);
            rod(
              t,
              [c, y - u * R * 0.86, z - k * R * 0.86],
              [c, y + u * R * 0.86, z + k * R * 0.86],
              f * 0.6,
              3,
            );
          }
        }),
      );
    }
    if (o.rope > 0)
      m.part('winding_rope', 'metal', (t) => {
        for (const s of [-1, 1]) {
          const c = s * Math.min(x * 0.4, R * 0.5);
          rod(t, [c, y + R * 0.7, z + R * 0.7], [c, h * 0.3, z + o.rope], 0.05 + R * 0.02, 3);
        }
      });
    m.part('wheel_axle', 'metal', (t) => {
      box(t, -x * 0.65 - e, x * 0.65 + e, y - e * 0.8, y + e * 0.8, z - e * 0.8, z + e * 0.8);
      for (const s of [-1, 1])
        box(
          t,
          s * (x * 0.65 + e * 0.4) - e * 0.7,
          s * (x * 0.65 + e * 0.4) + e * 0.7,
          h,
          y,
          z - e * 1.4,
          z + e * 1.4,
        );
    });
  },
});

/** A rocky hill in broad flats, steeper at the front, with a level top. */
export const crag = piece({
  id: 'move_crag',
  name: 'Rocky hill',
  shelf: 'garden',
  sits: 'ground',
  params: {
    w: size('Width', 18, 3, 60),
    d: size('Depth', 16, 3, 60),
    h: size('Height', 8, 1, 30),
    top: size('Level top', 0.45, 0.1, 0.8, 0.05),
    skin: pick('Rock', ['wood', 'wall_alt', 'metal', 'paving', 'accent'], 'wood'),
    cap: pick('On top', ['grass', 'same'], 'grass'),
  },
  build(o, m) {
    const n = 11;
    // Every hill the same hill: how far out each corner of it stands, by ring.
    const out = [
      [1, 0.93, 1, 0.96, 0.9, 1, 0.94, 1, 0.92, 0.98, 0.95],
      [0.86, 0.78, 0.9, 0.8, 0.84, 0.76, 0.88, 0.8, 0.86, 0.75, 0.88],
      [0.7, 0.6, 0.66, 0.7, 0.58, 0.68, 0.62, 0.7, 0.6, 0.66, 0.62],
    ];
    const lift = [0, 0.42, 0.78];
    const wob = [0, 0.09, -0.07, 0.06, -0.09, 0.04, 0.1, -0.05, 0.08, -0.08, 0.03];
    const ring = (j: number): V3[] =>
      Array.from({ length: n }, (_, i): V3 => {
        const [c, s] = cosSin((-(i + 0.2) * 4) / n);
        const f =
          j < 3
            ? out[j]![i]! * (j ? 1 - (1 - o.top) * (j === 1 ? 0.12 : 0.3) : 1)
            : o.top * out[2]![i]! * 1.35;
        const up = j < 3 ? lift[j]! + (j ? wob[(i + j * 3) % n]! : 0) : 1;
        return [(c * f * o.w) / 2, up * o.h, (s * f * o.d) / 2];
      });
    m.part('crag', o.skin, (t) => {
      loft(t, [ring(0), ring(1), ring(2), ring(3)]);
      if (o.cap === 'same') cap(t, ring(3), [0, 1, 0]);
    });
    if (o.cap === 'grass')
      m.part('crag_top', 'grass', (t) => {
        const over = ring(3).map(([x, y, z]): V3 => [x * 0.82, y + o.h * 0.09, z * 0.82]);
        loft(t, [ring(3), over]);
        cap(t, over, [0, 1, 0]);
      });
  },
});

/** The way into a mine: a frame of great timbers round the dark, standing out of its hill, a lamp over it. */
export const mineMouth = piece({
  id: 'move_mine_mouth',
  name: 'Mine mouth',
  shelf: 'doors',
  sits: 'ground',
  params: {
    w: size('Width', 5, 2, 12),
    h: size('Height', 5, 2, 12),
    d: size('Stands out', 3, 0.5, 12),
    skin: pick('Timber', ['trim', 'wood', 'sign', 'accent', 'awning', 'metal'], 'trim'),
    lamp: yes('Lamp', true),
  },
  build(o, m) {
    const { w, h, d } = o;
    const [x, z, e] = [w / 2, d / 2, Math.min(0.6, w * 0.13)];
    m.part('mine_mouth', 'metal', (t) =>
      prismZ(
        t,
        [
          [-x + e * 0.5, 0],
          [x - e * 0.5, 0],
          [(x - e) * 0.8, h - e],
          [-(x - e) * 0.8, h - e],
        ],
        -z + 0.35,
        z,
        { skip: (a, b) => !a[1] && !b[1] },
      ),
    );
    m.part('mine_timber', o.skin, (t) => {
      for (const s of [-1, 1]) {
        // A post leaning in at each side.
        const foot = (a: number, y: number): P2 => [s * (a - (y / h) * w * 0.1), y];
        prismZ(t, [foot(x - e, 0), foot(x, 0), foot(x, h - e * 0.9), foot(x - e, h - e * 0.9)], -z, -z + e, {
          skip: (a, b) => !a[1] && !b[1],
        });
      }
      box(t, -x, x, h - e, h + e * 0.2, -z - 0.1, -z + e + 0.1);
      box(t, -x * 0.92, x * 0.92, h - e * 0.9, h, -z + e, z);
    });
    if (o.lamp)
      m.part('shop_lamp', 'sign', (t) =>
        ball(t, [0, h + e * 0.2 + w * 0.07, -z], [w * 0.09, w * 0.09, w * 0.09], 6, 4),
      );
  },
});

/** A tub of ore on its little wheels, heaped with bright stones. */
export const oreCart = piece({
  id: 'move_ore_cart',
  name: 'Ore cart',
  shelf: 'industry',
  sits: 'ground',
  params: {
    l: size('Length', 3, 1, 8),
    skin: pick('Colour', COLOUR, 'accent'),
    ore: pick('Ore', COLOUR, 'sign'),
  },
  build(o, m) {
    const s = o.l;
    const [x, z] = [s * 0.36, s / 2];
    const ring = (k: number, y: number): V3[] => [
      [-x * k, y, z * k],
      [x * k, y, z * k],
      [x * k, y, -z * k],
      [-x * k, y, -z * k],
    ];
    m.part('cart_tub', o.skin, (t) => {
      loft(t, [ring(0.72, s * 0.16), ring(1, s * 0.52), ring(1, s * 0.58)]);
      cap(t, ring(0.72, s * 0.16), [0, -1, 0]);
      cap(t, ring(1, s * 0.58), [0, 1, 0]);
    });
    m.part('ore', o.ore, (t) => {
      for (const [a, b, r, y] of [
        [-0.12, -0.2, 0.24, 0.6],
        [0.12, 0.18, 0.26, 0.6],
        [0.02, -0.02, 0.22, 0.76],
      ] as const)
        ball(t, [a * s, y * s, b * s], [r * s, r * s * 0.8, r * s], 5, 3);
    });
    near(m, () =>
      m.part('cart_wheel', 'metal', (t) => {
        for (const e of [-1, 1])
          for (const f of [-0.28, 0.28])
            prismX(t, round(6, s * 0.11, f * s, s * 0.11), e * x * 0.7 - s * 0.03, e * x * 0.7 + s * 0.03);
      }),
    );
  },
});

/** The donkey as it is close up, coat and all. */
function donkeyParts(o: { s: number; skin: Role; pale: Role; cloth: Role; trim: Role }, m: Maker): void {
  const k = o.s / 10;
  const v = (x: number, y: number, z = 0): V3 => [x * k, y * k, z * k];
  const dark: Role = 'metal';
  m.part('pump_leg', o.skin, (t) => {
    for (const z of [-1, 1]) {
      rod(t, v(-1.7, 0.9, z * 1.35), v(-1.1, 5.4, z * 0.75), 0.34 * k, 5, 0.5 * k);
      rod(t, v(3.3, 0.9, z * 1.35), v(2.5, 5.4, z * 0.75), 0.34 * k, 5, 0.55 * k);
    }
  });
  m.part('pump_hoof', dark, (t) => {
    for (const z of [-1, 1])
      for (const x of [-1.75, 3.4]) limb(t, [v(x, 0, z * 1.4), v(x, 1, z * 1.36)], [0.55 * k, 0.42 * k], 5);
  });
  m.in('pumpjack_beam', () => {
    m.part('pumpjack_beam', o.skin, (t) => {
      // Its body, its neck and its head.
      limb(
        t,
        [v(3.9, 6.1), v(3.3, 6.05), v(1, 5.85), v(-1.3, 6.05), v(-2.2, 6.4)],
        [0.7 * k, 1.35 * k, 1.6 * k, 1.4 * k, 0.8 * k],
        7,
      );
      limb(t, [v(-1.2, 6.3), v(-2.6, 7.6), v(-3.5, 8.7)], [1.05 * k, 0.8 * k, 0.72 * k], 7);
      limb(t, [v(-3.1, 9), v(-4.1, 8.7), v(-5.6, 7.75)], [0.75 * k, 0.95 * k, 0.66 * k], 8);
    });
    m.part('pump_nose', o.pale, (t) => {
      limb(t, [v(-5.35, 7.9), v(-6.1, 7.45), v(-6.75, 7.05)], [0.7 * k, 0.86 * k, 0.55 * k], 8);
      for (const z of [-1, 1]) ball(t, v(-4.35, 9.2, z * 0.72), [0.42 * k, 0.48 * k, 0.3 * k], 6, 3);
    });
    m.part('pump_ear', o.skin, (t) => {
      for (const z of [-1, 1]) {
        const ring = [
          v(-3.65, 10.6, z * 0.95),
          v(-3.1, 10.6, z * 0.35),
          v(-2.6, 10.6, z * 0.95),
          v(-3.1, 10.6, z * 1.45),
        ];
        loft(t, [[v(-3.2, 9.3, z * 0.4)], z > 0 ? ring.reverse() : ring, [v(-2.75, 12, z * 1.25)]]);
      }
    });
    m.part('pump_mane', dark, (t) => {
      prismZ(
        t,
        [
          [-1.2 * k, 7 * k],
          [-0.5 * k, 7.6 * k],
          [-2.4 * k, 9.6 * k],
          [-3.6 * k, 10.3 * k],
          [-3.5 * k, 9.2 * k],
        ],
        -0.22 * k,
        0.22 * k,
      );
      for (const z of [-1, 1]) {
        ball(t, v(-4.55, 9.24, z * 0.9), [0.2 * k, 0.26 * k, 0.2 * k], 5, 3);
        ball(t, v(-6.6, 7.5, z * 0.42), [0.16 * k, 0.16 * k, 0.16 * k], 4, 2);
      }
      // Its tail, the arm that moves it all.
      rod(t, v(4.2, 6.3), v(5, 5.2), 0.14 * k, 4);
      ball(t, v(5.1, 4.8), [0.36 * k, 0.7 * k, 0.36 * k], 6, 3);
    });
    m.part('pump_blanket', o.cloth, (t) =>
      limb(t, [v(2.3, 5.95), v(1, 5.88), v(-0.3, 5.97)], [1.6 * k, 1.72 * k, 1.63 * k], 7),
    );
    m.part('pump_bridle', o.trim, (t) => {
      limb(t, [v(2.55, 5.97), v(2.25, 5.95)], [1.58 * k, 1.66 * k], 7);
      limb(t, [v(-0.25, 5.97), v(-0.55, 6)], [1.7 * k, 1.62 * k], 7);
      limb(t, [v(-5.1, 8.08), v(-5.45, 7.85)], [0.88 * k, 0.84 * k], 7);
    });
  });
  // The rod it draws up and down, into a well with a gold collar.
  m.part('pump_rod', dark, (t) => rod(t, v(-6.2, 0.4), v(-6.2, 6.9), 0.12 * k, 4));
  m.part('well_head', o.trim, (t) =>
    drum(
      t,
      [
        [1.1 * k, 0],
        [1.1 * k, 0.5 * k],
        [0.5 * k, 0.7 * k],
        [0.4 * k, 1.7 * k],
      ],
      8,
      -6.2 * k,
    ),
  );
}

/**
 * An oil pump that is a donkey: its body and nodding head are the beam (in a group called `pumpjack_beam`, as the
 * game knows it), its four legs the frame, and its reins the rod that goes down the well. It looks to the right as
 * seen from the road (−x).
 */
export const pumpDonkey = piece({
  id: 'move_pump_donkey',
  name: 'Nodding donkey',
  shelf: 'industry',
  sits: 'ground',
  params: {
    s: size('Height', 11, 3, 24),
    skin: pick('Coat', COLOUR, 'accent'),
    pale: pick('Nose and ears', COLOUR, 'trim'),
    cloth: pick('Blanket', COLOUR, 'awning'),
    trim: pick('Bridle and tassels', COLOUR, 'sign'),
  },
  build(o, m) {
    const k = o.s / 10;
    const v = (x: number, y: number, z = 0): V3 => [x * k, y * k, z * k];
    near(m, () => donkeyParts(o, m));
    // Across the city: a round body on four legs, a neck, a long head with a pale nose, two ears, a red blanket.
    afar(m, () => {
      m.part('pump_leg', o.skin, (t) => {
        for (const x of [-1.6, 3.2])
          for (const z of [-1, 1]) {
            const [a, b] = [z * 0.8 - 0.4, z * 0.8 + 0.4];
            box(t, (x - 0.4) * k, (x + 0.4) * k, 0, 5.6 * k, a * k, b * k, ['y-', 'y+']);
          }
      });
      m.in('pumpjack_beam', () => {
        m.part('pumpjack_beam', o.skin, (t) => {
          limb(t, [v(3.8, 6), v(1, 5.85), v(-2, 6.3)], [0.9 * k, 1.75 * k, 1.1 * k], 5);
          limb(t, [v(-1.4, 6.3), v(-3.6, 9)], [1.15 * k, 0.85 * k], 4);
          limb(t, [v(-3, 9.1), v(-5.6, 7.75)], [1 * k, 0.75 * k], 4);
          for (const z of [-1, 1]) rod(t, v(-3.1, 9.3, z * 0.45), v(-2.8, 12, z * 1.2), 0.4 * k, 3, 0.1 * k);
        });
        m.part('pump_nose', o.pale, (t) => limb(t, [v(-5.3, 7.95), v(-6.75, 7.05)], [0.9 * k, 0.65 * k], 4));
        m.part('pump_blanket', o.cloth, (t) => limb(t, [v(2.3, 5.95), v(-0.3, 5.97)], [1.9 * k, 1.9 * k], 5));
      });
      m.part('pump_rod', 'metal', (t) => box(t, -6.4 * k, -6 * k, 0, 7 * k, -0.2 * k, 0.2 * k, ['y-', 'y+']));
    });
  },
});

// ---------------------------------------------------------------- the sky needle

/** A beam of light to stand on: tall strips of glass between ribs that draw together going up, with rings round it. */
export const lightBeam = piece({
  id: 'move_light_beam',
  name: 'Tower of light',
  shelf: 'walls',
  sits: 'ground',
  params: {
    r: size('Radius at the foot', 7, 1, 16),
    top: size('Radius at the head', 2.25, 0.5, 10),
    h: size('Height', 90, 4, 140),
    rings: count('Rings', 5, 0, 16),
    sides: count('Sides', 12, 6, 16),
    skin: pick('Ribs', WALLS, 'trim'),
    ring: pick('Rings’ colour', COLOUR, 'sign'),
    lit: pick('Light', ['shop_glass', 'glass'], 'shop_glass'),
  },
  build(o, m) {
    // As a beam falls: all but straight, a little fuller at its foot.
    const wide = (q: number) => o.top + (o.r - o.top) * (1 - q) * (1 - q * 0.45);
    const k = 6;
    const n = o.sides;
    m.part('beam', o.skin, (t) =>
      drum(
        t,
        Array.from({ length: k + 1 }, (_, j): P2 => [wide(j / k), (o.h * j) / k]),
        n,
      ),
    );
    m.part('lobby_light', o.lit, (t) => {
      const lines = Array.from({ length: k + 1 }, (_, j) => ngon(n, wide(j / k) + 0.07));
      /** Along a side of it (0 to 1), and up between two of its joints. */
      const at = (i: number, u: number, j: number, up: number): V3 => {
        const [low, high] = [lines[j]!, lines[j + 1]!].map((line): V3 => {
          const [a, b] = [line[i]!, line[(i + 1) % n]!];
          return [a[0] + (b[0] - a[0]) * u, 0, a[1] + (b[1] - a[1]) * u];
        }) as [V3, V3];
        const [x, , z] = mix(low, high, up);
        return [x, (o.h * (j + up)) / k, z];
      };
      for (let i = 0; i < n; i++)
        for (let j = 0; j < k; j++) {
          const [p, q] = [j ? 0 : 0.06, j === k - 1 ? 0.94 : 1];
          quad(t, at(i, 0.14, j, p), at(i, 0.86, j, p), at(i, 0.86, j, q), at(i, 0.14, j, q));
        }
    });
    if (!o.rings) return;
    // Rings of it going up, closer together toward the head.
    const rings = (t: Tris, plain: boolean) => {
      const thick = Math.min(0.6, o.h * 0.02);
      for (let j = 1; j <= o.rings; j++) {
        const f = j / (o.rings + 1);
        const q = f * (1.3 - 0.3 * f);
        const [r, y] = [wide(q), o.h * q];
        const out = r * 1.1 + 0.3;
        const edge: P2[] = plain
          ? [[out, y]]
          : [
              [out, y - thick * 0.5],
              [out, y + thick * 0.5],
            ];
        lathe(t, [[r * 0.9, y - thick], ...edge, [r * 0.9, y + thick], [r * 0.9, y - thick]], n);
      }
    };
    near(m, () => m.part('beam_ring', o.ring, (t) => rings(t, false)));
    afar(m, () => m.part('beam_ring', o.ring, (t) => rings(t, true)));
  },
});

/** A flying saucer: a shallow bowl with lamps round its rim, a ring of lit windows, a dome of glass and a mast. */
export const saucer = piece({
  id: 'move_saucer',
  name: 'Flying saucer',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    r: size('Radius', 13, 3, 30),
    h: size('Height', 9, 2, 24),
    lamps: count('Lamps', 12, 0, 24),
    sides: count('Sides', 18, 10, 24),
    skin: pick('Underside', ROOFS, 'trim'),
    top: pick('Top', ROOFS, 'roof'),
    rim: pick('Rim', COLOUR, 'sign'),
    lamp: pick('Lamps’ colour', COLOUR, 'awning'),
  },
  build(o, m) {
    const { r, h, sides: n } = o;
    m.part('saucer', o.skin, (t) =>
      drum(
        t,
        [
          [r * 0.2, 0],
          [r * 0.3, h * 0.04],
          [r * 0.72, h * 0.22],
          [r, h * 0.36],
          [r, h * 0.38],
        ],
        n,
      ),
    );
    m.part('saucer_rim', o.rim, (t) =>
      drum(
        t,
        [
          [r * 0.98, h * 0.36],
          [r * 1.04, h * 0.39],
          [r * 1.04, h * 0.43],
          [r * 0.94, h * 0.47],
        ],
        n,
      ),
    );
    m.part('lobby_glass', 'shop_glass', (t) =>
      lathe(
        t,
        [
          [r * 0.86, h * 0.47],
          [r * 0.78, h * 0.62],
        ],
        n,
      ),
    );
    near(m, () =>
      m.part('saucer_post', o.skin, (t) => {
        const [a, b] = [ngon(n, r * 0.87), ngon(n, r * 0.785)];
        for (let i = 0; i < n; i++)
          rod(t, [a[i]![0], h * 0.45, a[i]![1]], [b[i]![0], h * 0.65, b[i]![1]], r * 0.02, 3);
      }),
    );
    m.part('roof', o.top, (t) =>
      drum(
        t,
        [
          [r * 0.8, h * 0.62],
          [r * 0.88, h * 0.64],
          [r * 0.88, h * 0.67],
          [r * 0.46, h * 0.8],
        ],
        n,
      ),
    );
    m.part('dome_glass', 'shop_glass', (t) =>
      lathe(
        t,
        [0, 0.34, 0.67, 1].map((q): P2 => {
          const [c, s] = cosSin(q);
          return [q === 1 ? 0 : r * 0.4 * c, h * 0.8 + h * 0.28 * s];
        }),
        Math.round(n * 0.67),
      ),
    );
    if (!o.lamps) return;
    near(m, () =>
      m.part('shop_lamp', o.lamp, (t) => {
        for (let i = 0; i < o.lamps; i++) {
          const [c, s] = cosSin((i * 4) / o.lamps);
          ball(t, [c * r * 0.88, h * 0.29, s * r * 0.88], [r * 0.06, r * 0.06, r * 0.06], 6, 4);
        }
      }),
    );
  },
});

/** Great crystals leaning out of the ground: the biggest in the middle, the rest about it. */
export const crystals = piece({
  id: 'move_crystals',
  name: 'Crystals',
  shelf: 'garden',
  sits: 'ground',
  params: {
    h: size('Height', 4, 0.75, 16),
    n: count('How many', 4, 1, 7),
    skin: pick('Colour', COLOUR, 'accent'),
    second: pick('Some of them', COLOUR, 'accent'),
  },
  build(o, m) {
    const spots: [number, number, number][] = [
      [0, 0, 1],
      [0.34, -0.1, 0.72],
      [-0.32, -0.14, 0.62],
      [0.1, 0.34, 0.66],
      [-0.2, 0.26, 0.5],
      [0.2, -0.36, 0.44],
      [0.52, 0.2, 0.4],
    ];
    [o.skin, o.second].forEach((skin, odd) => {
      if (odd && o.n < 2) return;
      const make = (t: Tris, n: number, sides: number) => {
        for (let i = odd; i < n; i += 2) {
          const [x, z, k] = spots[i]!;
          const h = o.h * k;
          const r = h * 0.17;
          const at = (y: number): V3 => [x * (0.55 + y * 0.75) * o.h, y * h, z * (0.55 + y * 0.75) * o.h];
          const d = unit([x * 0.75, k, z * 0.75]);
          loft(t, [about(at(0), [0, 1, 0], r * 0.8, sides), about(at(0.72), d, r, sides), [at(1)]]);
        }
      };
      near(m, () => m.part('crystal', skin, (t) => make(t, o.n, 5)));
      if (!odd || o.n > 1) afar(m, () => m.part('crystal', skin, (t) => make(t, Math.min(3, o.n), 3)));
    });
  },
});

// ---------------------------------------------------------------- great roofs and big floors

/** Triangles turned inside out if they were wound inward, so a skin may be drawn either way along. */
function outward(t: Tris, make: (one: Tris) => void): void {
  const one: Tris = [];
  make(one);
  if (volume6(one) >= 0) return void t.push(...one);
  for (let i = 0; i < one.length; i += 9)
    t.push(...one.slice(i, i + 3), ...one.slice(i + 6, i + 9), ...one.slice(i + 3, i + 6));
}

/** A thin strip lying on a wall between two points, `wide` across. */
function bar(t: Tris, a: P2, b: P2, wide: number, out: number): void {
  const l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const [px, py] = [(-(b[1] - a[1]) / l) * (wide / 2), ((b[0] - a[0]) / l) * (wide / 2)];
  onWall(
    t,
    [
      [a[0] + px, a[1] + py],
      [a[0] - px, a[1] - py],
      [b[0] - px, b[1] - py],
      [b[0] + px, b[1] + py],
    ],
    out,
  );
}

/**
 * The roof of a great station: a barrel of glass between white hoops, its ends fans of glass. `under` gives it an
 * inside as well, for where it stands over nothing but air.
 */
export const greatVault = piece({
  id: 'move_great_vault',
  name: 'Great glass vault',
  shelf: 'roofs',
  sits: 'top',
  params: {
    w: size('Width', 20, 3, 60),
    d: size('Depth', 16, 2, 60),
    rise: size('Rise', 8, 1, 24),
    bays: count('Bays', 4, 1, 16),
    facets: count('Flats of its curve', 8, 4, 12),
    rib: size('Thickness of the hoops', 0.45, 0.2, 1.5, 0.05),
    ends: pick('Glass in its ends', ['both', 'front', 'back', 'none'], 'both'),
    under: yes('An inside too', false),
    skin: pick('Hoops', COLOUR, 'trim'),
  },
  build(o, m) {
    const [x, z, e] = [o.w / 2, o.d / 2, o.rib];
    const line = (by: number): P2[] =>
      Array.from({ length: o.facets + 1 }, (_, i): P2 => {
        const [c, s] = cosSin((2 * i) / o.facets);
        return [c * (x + by), s * (o.rise + by)];
      });
    const [skin, low] = [line(0), line(-0.06)];
    // The glass runs a finger further than the hoops at its ends.
    const g = z + 0.03;
    m.part('roof_glass', 'shop_glass', (t) => {
      for (let i = 0; i < o.facets; i++) {
        const [a, b] = [skin[i]!, skin[i + 1]!];
        quad(t, [a[0], a[1], g], [a[0], a[1], -g], [b[0], b[1], -g], [b[0], b[1], g]);
        if (!o.under) continue;
        const [p, q] = [low[i]!, low[i + 1]!];
        quad(t, [p[0], p[1], -g], [p[0], p[1], g], [q[0], q[1], g], [q[0], q[1], -g]);
      }
    });
    const over = line(e);
    const under = line(o.under ? -e * 0.6 : 0);
    // On the skyline a hoop at each end of the greatest of them.
    if (o.rise > 5)
      afar(m, () =>
        m.part('roof_hoop', o.skin, (t) => {
          for (const c of [-z + e, z - e])
            for (let i = 0; i < o.facets; i++) {
              const [a, b, p, q] = [over[i]!, over[i + 1]!, skin[i]!, skin[i + 1]!];
              quad(t, [a[0], a[1], c + e], [a[0], a[1], c - e], [b[0], b[1], c - e], [b[0], b[1], c + e]);
              const f = c < 0 ? c - e : c + e;
              if (c < 0) quad(t, [a[0], a[1], f], [p[0], p[1], f], [q[0], q[1], f], [b[0], b[1], f]);
              else quad(t, [p[0], p[1], f], [a[0], a[1], f], [b[0], b[1], f], [q[0], q[1], f]);
            }
        }),
      );
    const hoops = (t: Tris) => {
      for (let k = 0; k <= o.bays; k++) {
        const c = -z + e / 2 + ((o.d - e) * k) / o.bays;
        const [z0, z1] = [c - e / 2, c + e / 2];
        for (let i = 0; i < o.facets; i++) {
          const [a, b, p, q] = [over[i]!, over[i + 1]!, under[i]!, under[i + 1]!];
          quad(t, [a[0], a[1], z1], [a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1]);
          quad(t, [p[0], p[1], z1], [a[0], a[1], z1], [b[0], b[1], z1], [q[0], q[1], z1]);
          quad(t, [a[0], a[1], z0], [p[0], p[1], z0], [q[0], q[1], z0], [b[0], b[1], z0]);
          if (o.under) quad(t, [p[0], p[1], z0], [p[0], p[1], z1], [q[0], q[1], z1], [q[0], q[1], z0]);
        }
        if (o.under)
          for (const [p, a] of [
            [under[0]!, over[0]!],
            [over[o.facets]!, under[o.facets]!],
          ] as const)
            quad(t, [p[0], 0, z0], [a[0], 0, z0], [a[0], 0, z1], [p[0], 0, z1]);
      }
    };
    near(m, () => m.part('roof_hoop', o.skin, hoops));
    // A rail along its crown.
    m.part('roof_crown', o.skin, (t) =>
      box(t, -e, e, o.rise - 0.1, o.rise + e * 1.6, -z - e * 0.4, z + e * 0.4),
    );
    for (const turn of [0, 4]) {
      if (o.ends === 'none' || (o.ends === 'front' && turn) || (o.ends === 'back' && !turn)) continue;
      m.at({ at: [0, 0, turn ? z : -z], turn }, () => {
        m.part('roof_glass', 'glass', (t) => {
          onWall(t, line(-0.05), 0.03);
          if (!o.under) return;
          cap(
            t,
            line(-0.05).map(([a, y]): V3 => [a, y, 0.01]),
            [0, 0, 1],
          );
        });
        m.part('window_bar', o.skin, (t) => {
          const n = Math.max(3, Math.min(7, Math.round(o.w / 3.5)));
          const wide = Math.min(e * 0.6, o.rise * 0.1, o.w * 0.03);
          for (let i = 1; i < n; i++) {
            const [c, s] = cosSin((2 * i) / n);
            bar(t, [c * x * 0.3, s * o.rise * 0.3], [c * x * 0.94, s * o.rise * 0.94], wide, 0.08);
          }
          for (let i = 0; i < 6; i++) {
            const at = (q: number): P2 => {
              const [c, s] = cosSin(q / 3);
              return [c * x * 0.32, s * o.rise * 0.32];
            };
            bar(t, at(i), at(i + 1), wide, 0.1);
          }
        });
        m.part('window_foot', o.skin, (t) => box(t, -x, x, 0, e, -0.3, 0.3));
      });
    }
  },
});

/** A plain square post, for whatever wants holding up. */
export const post = piece({
  id: 'move_post',
  name: 'Plain post',
  shelf: 'walls',
  sits: 'ground',
  params: {
    w: size('Thickness', 0.5, 0.25, 4),
    h: size('Height', 4, 0.5, 40),
    skin: pick('Colour', WALLS, 'trim'),
  },
  build: (o, m) =>
    m.part('post', o.skin, (t) => box(t, -o.w / 2, o.w / 2, 0, o.h, -o.w / 2, o.w / 2, ['y-'])),
});

/** A lamp on a post, a glass box under a little hat: lit every night, whoever is in. */
export const yardLamp = piece({
  id: 'move_yard_lamp',
  name: 'Yard lamp',
  shelf: 'garden',
  sits: 'ground',
  params: {
    h: size('Height', 4, 0.5, 30),
    s: size('Size of the lamp', 0.75, 0.25, 8),
    skin: pick('Post', COLOUR, 'metal'),
    hat: pick('Hat', ROOFS, 'sign'),
  },
  build(o, m) {
    const parts = () => {
      const { h, s } = o;
      const w = s * 0.14;
      const n = s > 2 ? 10 : 4;
      const at = (q: P2[]): P2[] => q.map(([a, b]) => [a * s, h - s * 1.3 + b * s]);
      if (h > s * 1.4) m.part('lamp_post', o.skin, (t) => box(t, -w, w, 0, h - s * 1.25, -w, w, ['y-']));
      m.part('lobby_lamp', 'shop_glass', (t) =>
        drum(
          t,
          at([
            [0.32, 0],
            [0.42, 0.85],
          ]),
          n,
        ),
      );
      m.part('lamp_hat', o.hat, (t) =>
        lathe(
          t,
          at([
            [0, 0.84],
            [0.58, 0.84],
            [0, 1.3],
          ]),
          n,
        ),
      );
    };
    // (A lamp in a yard is nothing across the city; a lighthouse's is what it is for.)
    if (o.s > 2.5) parts();
    else near(m, parts);
  },
});

const FLOORS = ['grass', 'paving', 'asphalt', 'water', 'wood'] as const;
const FLOOR_NAME = {
  grass: 'lawn',
  paving: 'paving',
  asphalt: 'yard',
  water: 'pool',
  wood: 'boards',
} as const;

/** Ground for the biggest sites, or a floor `up` from it: an apron, a pad, a platform. */
export const field = piece({
  id: 'move_field',
  name: 'Great floor',
  shelf: 'garden',
  sits: 'ground',
  params: {
    w: size('Width', 60, 1, 300),
    d: size('Depth', 40, 1, 150),
    of: pick('What of', FLOORS, 'paving'),
    up: size('Height', 0.1, 0.05, 3, 0.05),
  },
  build(o, m) {
    m.part(FLOOR_NAME[o.of], o.of, (t) => box(t, -o.w / 2, o.w / 2, 0, o.up, -o.d / 2, o.d / 2, ['y-']));
  },
});

/** Lines painted on the ground: one long one, or dashes along it. */
export const paintLine = piece({
  id: 'move_line',
  name: 'Painted line',
  shelf: 'garden',
  sits: 'ground',
  params: {
    l: size('Length', 12, 0.5, 300),
    w: size('Width', 0.5, 0.25, 16),
    n: count('Dashes', 1, 1, 40),
    up: size('Height', 0.05, 0.05, 1, 0.05),
    skin: pick('Colour', COLOUR, 'trim'),
  },
  build(o, m) {
    m.part('ground_marking', o.skin, (t) => {
      const step = o.l / o.n;
      const long = o.n > 1 ? step * 0.55 : o.l;
      for (let i = 0; i < o.n; i++) {
        const x = -o.l / 2 + step * (i + 0.5);
        box(t, x - long / 2, x + long / 2, 0, o.up, -o.w / 2, o.w / 2, ['y-']);
      }
    });
  },
});

// ---------------------------------------------------------------- freight

/** A crane that stands over a whole yard: two pairs of legs, a pair of beams across, a cabin and a hook on ropes. */
export const goliath = piece({
  id: 'move_goliath',
  name: 'Great yard crane',
  shelf: 'industry',
  sits: 'ground',
  params: {
    w: size('Width between its legs', 28, 4, 60),
    d: size('Its legs stand apart', 9, 2, 24),
    h: size('Height', 16, 4, 40),
    beyond: size('Beams go on beyond', 4, 0, 14),
    trolley: size('Hook, from the right', 14, 0, 60),
    rope: size('Rope', 4, 0.5, 30),
    skin: pick('Colour', COLOUR, 'sign'),
    second: pick('Cabin', COLOUR, 'awning'),
  },
  build(o, m) {
    const [x, z, h] = [o.w / 2, o.d / 2, o.h];
    const e = 0.3 + h * 0.02;
    m.part('crane_leg', o.skin, (t) => {
      for (const s of [-1, 1]) {
        for (const f of [-1, 1]) rod(t, [s * x, e, f * z], [s * x, h, f * e * 1.6], e);
        box(t, s * x - e, s * x + e, h * 0.42 - e * 0.6, h * 0.42 + e * 0.6, -z * 0.62, z * 0.62);
      }
    });
    m.part('crane_foot', 'metal', (t) => {
      for (const s of [-1, 1])
        box(t, s * x - e * 1.4, s * x + e * 1.4, 0, e * 1.8, -z - e * 2, z + e * 2, ['y-']);
    });
    m.part('crane_beam', o.skin, (t) => {
      for (const f of [-1, 1])
        box(t, -x - o.beyond, x + o.beyond, h - e, h + e * 1.8, f * e * 2.1 - e * 0.8, f * e * 2.1 + e * 0.8);
      for (const s of [-1, 1])
        box(t, s * (x + o.beyond) - e * 0.6, s * (x + o.beyond) + e * 0.6, h - e, h + e * 1.8, -e * 3, e * 3);
    });
    const at = -x + Math.min(o.trolley, o.w);
    m.part('crane_trolley', o.second, (t) =>
      box(t, at - e * 3, at + e * 3, h + e * 1.8, h + e * 4.4, -e * 3.2, e * 3.2),
    );
    m.part('crane_cabin', o.second, (t) =>
      box(t, at + e * 3.6, at + e * 8, h - e * 5.4, h - e, -e * 2, e * 2),
    );
    m.part('cabin_glass', 'glass', (t) => {
      const [y0, y1] = [h - e * 4.2, h - e * 2];
      onWall(t, pane(at + e * 4, at + e * 7.6, y0, y1), e * 2 + 0.04);
      cap(
        t,
        pane(at + e * 4, at + e * 7.6, y0, y1).map(([a, b]): V3 => [a, b, e * 2 + 0.04]),
        [0, 0, 1],
      );
    });
    m.part('crane_rope', 'metal', (t) => {
      for (const s of [-1, 1]) rod(t, [at + s * e, h, 0], [at + s * e, h - o.rope, 0], e * 0.16, 3);
      box(t, at - e * 1.8, at + e * 1.8, h - o.rope - e * 1.2, h - o.rope, -e, e);
    });
  },
});

/** A horseshoe magnet, red with bright ends, its ends down. */
export const magnet = piece({
  id: 'move_magnet',
  name: 'Horseshoe magnet',
  shelf: 'industry',
  sits: 'ground',
  params: {
    s: size('Height', 4, 1, 16),
    skin: pick('Colour', COLOUR, 'awning'),
    ends: pick('Ends', COLOUR, 'trim'),
  },
  build(o, m) {
    const s = o.s;
    const [r, q, z] = [s * 0.46, s * 0.2, s * 0.15];
    const foot = s * 0.2;
    const legs = s - r;
    const line = (a: number): P2[] =>
      Array.from({ length: 9 }, (_, i): P2 => {
        const [c, n] = cosSin(i / 4);
        return [c * a, legs + n * a];
      });
    const [out, ins] = [line(r), line(q)];
    m.part('magnet', o.skin, (t) =>
      prismZ(t, [[r, foot], ...out, [-r, foot], [-q, foot], ...ins.reverse(), [q, foot]], -z, z),
    );
    m.part('magnet_end', o.ends, (t) => {
      for (const e of [-1, 1]) box(t, Math.min(e * q, e * r), Math.max(e * q, e * r), 0, foot, -z, z);
    });
  },
});

const PILES = ['block', 'steps', 'pyramid', 'ragged'] as const;

/** Shipping boxes in four colours, set down like building bricks: a block, a stair, a pyramid or as they came. */
export const boxPile = piece({
  id: 'move_box_pile',
  name: 'Pile of shipping boxes',
  shelf: 'industry',
  sits: 'ground',
  params: {
    n: count('Boxes along (x)', 3, 1, 12),
    k: count('Boxes deep (z)', 2, 1, 8),
    high: count('Boxes high', 3, 1, 7),
    l: size('Length of one (z)', 8, 1, 16),
    w: size('Width of one (x)', 3, 0.5, 6),
    h: size('Height of one', 3, 0.5, 6),
    how: pick('Piled', PILES, 'steps'),
    from: count('First colour', 0, 0, 3),
    a: pick('First', COLOUR, 'awning'),
    b: pick('Second', COLOUR, 'sign'),
    c: pick('Third', COLOUR, 'accent'),
    d: pick('Fourth', COLOUR, 'door'),
  },
  build(o, m) {
    const gap = Math.min(0.2, o.w * 0.08);
    const tall = (i: number, j: number): number => {
      const top = o.high - 1;
      if (o.how === 'steps') return o.high - Math.round((top * i) / Math.max(1, o.n - 1));
      if (o.how === 'pyramid') return Math.max(1, o.high - Math.abs(Math.round(i - (o.n - 1) / 2)));
      if (o.how === 'ragged') return Math.max(1, o.high - ((i * 2 + j * 3 + o.from) % 3));
      return o.high;
    };
    const place = (i: number, j: number): [number, number, number, number] => {
      const x = (i - (o.n - 1) / 2) * o.w;
      const z = (j - (o.k - 1) / 2) * o.l;
      return [x - o.w / 2 + gap / 2, x + o.w / 2 - gap / 2, z - o.l / 2 + gap, z + o.l / 2 - gap];
    };
    const skins = [o.a, o.b, o.c, o.d];
    const colour = (i: number, j: number, y: number) => (i + j * 2 + y * 3 + o.from) % 4;
    near(m, () =>
      skins.forEach((skin, c) => {
        const boxes: [number, number, number][] = [];
        for (let i = 0; i < o.n; i++)
          for (let j = 0; j < o.k; j++)
            for (let y = 0; y < tall(i, j); y++) if (colour(i, j, y) === c) boxes.push([i, j, y]);
        if (!boxes.length) return;
        m.part('shipping_box', skin, (t) => {
          for (const [i, j, y] of boxes)
            box(
              t,
              ...(place(i, j).slice(0, 2) as P2),
              y * o.h,
              (y + 1) * o.h - 0.06,
              ...(place(i, j).slice(2) as P2),
              y ? [] : ['y-'],
            );
        });
        // The ribs of the boxes on top, and the bars of their doors to the road.
        m.part('tile', 'metal', (t) => {
          for (const [i, j, y] of boxes) {
            const [x0, x1, z0] = place(i, j);
            if (j) continue;
            for (const q of [0.3, 0.7]) {
              const x = x0 + (x1 - x0) * q;
              onWall(t, pane(x - 0.06, x + 0.06, y * o.h + 0.2, (y + 1) * o.h - 0.3), -z0 + 0.04);
            }
          }
        });
      }),
    );
    // Far off, each stack is a box of the colour on top of it.
    afar(m, () =>
      skins.forEach((skin, c) =>
        m.part('shipping_stack', skin, (t) => {
          for (let i = 0; i < o.n; i++) {
            const top = tall(i, 0);
            if (colour(i, 0, top - 1) !== c) continue;
            const [x0, x1, z0] = place(i, 0);
            box(t, x0, x1, 0, top * o.h, z0, place(i, o.k - 1)[3], ['y-']);
          }
        }),
      ),
    );
  },
});

/** A parcel of brown card, taped both ways, its flaps shut or thrown open on what is inside. */
export const parcel = piece({
  id: 'move_parcel',
  name: 'Giant parcel',
  shelf: 'walls',
  sits: 'ground',
  params: {
    w: size('Width', 14, 1, 48),
    d: size('Depth', 12, 1, 40),
    h: size('Height', 8, 0.5, 32),
    tape: size('Width of the tape', 1.5, 0.25, 5),
    open: yes('Open', false),
    marks: pick('Marks on it', ['none', 'arrows', 'heart'], 'arrows'),
    skin: pick('Card', WALLS, 'wood'),
    second: pick('Tape', COLOUR, 'awning'),
    mark: pick('Marks’ colour', COLOUR, 'metal'),
  },
  build(o, m) {
    const [x, z, h] = [o.w / 2, o.d / 2, o.h];
    const e = 0.08;
    const c = Math.min(o.tape / 2, x * 0.4, z * 0.4);
    m.part('parcel', o.skin, (t) => box(t, -x, x, 0, h, -z, z, ['y-']));
    m.part('parcel_tape', o.second, (t) => {
      if (!o.open) {
        box(t, -x - e, x + e, h, h + e, -c, c);
        box(t, -c, c, h, h + e * 1.5, -z - e, z + e);
      }
      const y = o.open ? 0 : h * 0.6;
      for (const s of [-1, 1]) {
        box(t, Math.min(s * x, s * (x + e)), Math.max(s * x, s * (x + e)), y, h, -c, c);
        box(t, -c, c, y, h, Math.min(s * z, s * (z + e)), Math.max(s * z, s * (z + e)));
      }
    });
    if (o.open) {
      m.part('parcel_inside', 'metal', (t) =>
        cap(
          t,
          [
            [-x + 0.3, h + 0.03, z - 0.3],
            [x - 0.3, h + 0.03, z - 0.3],
            [x - 0.3, h + 0.03, -z + 0.3],
            [-x + 0.3, h + 0.03, -z + 0.3],
          ],
          [0, 1, 0],
        ),
      );
      // Four flaps thrown out and down a little.
      m.part('parcel_flap', o.skin, (t) => {
        const [a, b] = [Math.min(z, o.w * 0.4) * 0.62, Math.min(x, o.d * 0.4) * 0.62];
        for (const s of [-1, 1]) {
          outward(t, (one) =>
            prismZ(
              one,
              [
                [s * x, h - 0.15],
                [s * x, h + 0.1],
                [s * (x + b * 0.9), h + b * 0.5],
                [s * (x + b * 0.96), h + b * 0.5 - 0.22],
              ],
              -z,
              z,
            ),
          );
          outward(t, (one) =>
            prismX(
              one,
              [
                [s * z, h - 0.15],
                [s * z, h + 0.1],
                [s * (z + a * 0.9), h + a * 0.5],
                [s * (z + a * 0.96), h + a * 0.5 - 0.22],
              ],
              -x,
              x,
            ),
          );
        }
      });
    }
    if (o.marks === 'none') return;
    // This way up, on every side.
    const s = Math.min(h * 0.34, x * 0.5, z * 0.5);
    const sides: [number, V3, number][] = [
      [0, [0, 0, -z], x],
      [2, [-x, 0, 0], z],
      [4, [0, 0, z], x],
      [6, [x, 0, 0], z],
    ];
    for (const [turn, at, half] of sides)
      m.at({ at, turn }, () =>
        m.part('parcel_mark', o.mark, (t) => {
          const y = h * 0.48;
          if (o.marks === 'heart')
            return onWall(
              t,
              [
                [0, -0.5],
                [0.5, 0.05],
                [0.46, 0.34],
                [0.25, 0.46],
                [0, 0.28],
                [-0.25, 0.46],
                [-0.46, 0.34],
                [-0.5, 0.05],
              ].map(([a, b]): P2 => [a! * s * 1.4 + half * 0.55, y + b! * s * 1.4]),
              0.06,
            );
          for (const q of [0, 1])
            onWall(
              t,
              [
                [-0.14, -0.5],
                [0.14, -0.5],
                [0.14, 0],
                [0.36, 0],
                [0, 0.5],
                [-0.36, 0],
                [-0.14, 0],
              ].map(([a, b]): P2 => [a! * s - half * 0.68 + q * s * 0.85, y + b! * s]),
              0.06,
            );
        }),
      );
  },
});

// ---------------------------------------------------------------- the airport

/** A line through points [x, y], read anywhere along it. */
const along = (line: readonly P2[], x: number): number => {
  const i = line.findIndex((p) => p[0] >= x);
  if (i <= 0) return line[i < 0 ? line.length - 1 : 0]![1];
  const [a, b] = [line[i - 1]!, line[i]!];
  return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
};

/** A gull's wing, by how far out along it (0 to 1): how high it is, its front edge and its back edge. */
const WING_LIFT: P2[] = [
  [0, 0.5],
  [0.18, 0.74],
  [0.38, 0.88],
  [0.58, 0.8],
  [0.8, 0.54],
  [1, 0.42],
];
const WING_LEAD: P2[] = [
  [0, -0.36],
  [0.24, -0.48],
  [0.48, -0.38],
  [0.74, -0.06],
  [1, 0.44],
];
const WING_TRAIL: P2[] = [
  [0, 0.3],
  [0.24, 0.12],
  [0.48, 0.14],
  [0.74, 0.3],
  [1, 0.5],
];
/** Where a wing is drawn from its root to its tip; the last two are the dark of its tip. */
const WING_OUTS = [0, 0.09, 0.18, 0.28, 0.37, 0.46, 0.56, 0.65, 0.74, 0.87, 1];
const WING_WHITE = 9;

/** The outline of a wing a way out along it. */
function wingRing(o: { w: number; d: number; h: number }, s: number, a: number): V3[] {
  const { w, d, h } = o;
  const [y, z0, z1] = [along(WING_LIFT, a) * h, along(WING_LEAD, a) * d, along(WING_TRAIL, a) * d];
  const x = (s * a * w) / 2;
  const thick = h * 0.13 * (1 - a * 0.7);
  const ring: V3[] = [
    [x, y, z0],
    [x, y + thick, z0 + (z1 - z0) * 0.32],
    [x, y + thick * 0.55, z0 + (z1 - z0) * 0.7],
    [x, y - thick * 0.2, z1],
    [x, y - thick * 0.35, (z0 + z1) / 2],
  ];
  return s > 0 ? ring : ring.reverse();
}

/**
 * A terminal under a gull on the wing: its two wings, humped as a child draws them and dark at their tips, are the
 * roof of a hall of glass, its tail fans out behind, and its head looks out over the way in.
 */
export const gull = piece({
  id: 'move_gull',
  name: 'Gull-winged hall',
  shelf: 'roofs',
  sits: 'ground',
  params: {
    w: size('Wing to wing', 180, 60, 240),
    d: size('Depth', 26, 3, 60),
    h: size('Height', 17, 3, 40),
    skin: pick('Feathers', [...ROOFS, 'wall'], 'trim'),
    tip: pick('Wing tips', COLOUR, 'metal'),
    beak: pick('Beak', COLOUR, 'sign'),
    post: pick('Posts', COLOUR, 'trim'),
  },
  build(o, m) {
    const { w, d, h } = o;
    for (const s of [-1, 1]) {
      const half = WING_OUTS.map((a) => wingRing(o, s, a));
      m.part('roof', o.skin, (t) => loft(t, half.slice(0, WING_WHITE)));
      m.part('wing_tip', o.tip, (t) => {
        loft(t, half.slice(WING_WHITE - 1));
        cap(t, half[half.length - 1]!, [s, 0, 0]);
      });
    }
    // The hall: glass from the ground to the wings, posts between, solid at its ends.
    const stand = WING_OUTS.slice(0, WING_WHITE);
    const way = [
      ...stand
        .slice(1)
        .reverse()
        .map((a) => -a),
      ...stand,
    ];
    const front = way.map((a) => [
      (a * w) / 2,
      along(WING_LEAD, Math.abs(a)) * d + d * 0.07,
      along(WING_LIFT, Math.abs(a)) * h,
    ]);
    const back = way.map((a) => [
      (a * w) / 2,
      along(WING_TRAIL, Math.abs(a)) * d - d * 0.06,
      along(WING_LIFT, Math.abs(a)) * h,
    ]);
    const v = (p: number[], y: number, by = 0): V3 => [p[0]!, y, p[1]! + by];
    const dip = 0.1;
    m.part('lobby_glass', 'shop_glass', (t) => {
      for (let i = 0; i + 1 < way.length; i++) {
        const [a, b, c, e] = [front[i]!, front[i + 1]!, back[i]!, back[i + 1]!];
        quad(t, v(b, 0), v(a, 0), v(a, a[2]! + dip), v(b, b[2]! + dip));
        quad(t, v(c, 0), v(e, 0), v(e, e[2]! - dip), v(c, c[2]! - dip));
      }
      const [a, b, c, e] = [front[0]!, back[0]!, front[way.length - 1]!, back[way.length - 1]!];
      quad(t, v(a, 0), v(b, 0), v(b, b[2]! - dip), v(a, a[2]! + dip));
      quad(t, v(e, 0), v(c, 0), v(c, c[2]! + dip), v(e, e[2]! - dip));
    });
    const bandRound = (t: Tris) => {
      const [y0, y1] = [h * 0.26, h * 0.31];
      for (let i = 0; i + 1 < way.length; i++) {
        // (Its two ends stop a hand short of the corners.)
        const cut = (p: number[], q: number[], end: boolean) =>
          end ? p.map((u, k) => u + (q[k]! - u) * 0.04) : p;
        const last = i + 2 === way.length;
        const a = cut(front[i]!, front[i + 1]!, i === 0);
        const b = cut(front[i + 1]!, front[i]!, last);
        const c = cut(back[i]!, back[i + 1]!, i === 0);
        const g = cut(back[i + 1]!, back[i]!, last);
        quad(t, v(b, y0, -0.12), v(a, y0, -0.12), v(a, y1, -0.12), v(b, y1, -0.12));
        quad(t, v(c, y0, 0.12), v(g, y0, 0.12), v(g, y1, 0.12), v(c, y1, 0.12));
      }
    };
    near(m, () => {
      const e = h * 0.022;
      stays(m, 'hall_post', o.post, (t) => {
        for (const [line, s] of [
          [front, -1],
          [back, 1],
        ] as const)
          for (const p of line)
            box(
              t,
              p[0]! - e,
              p[0]! + e,
              0,
              p[2]! - (s < 0 ? 0 : dip * 2),
              ...((s < 0 ? [p[1]! - e * 1.4, p[1]! + e] : [p[1]! - e, p[1]! + e * 1.4]) as P2),
              ['y-'],
            );
      });
      stays(m, 'hall_band', o.post, bandRound);
    });
    // Across the city the same lines, painted on the glass.
    afar(m, () => {
      m.part('hall_post', o.post, (t) => {
        const e = h * 0.03;
        for (const [line, s] of [
          [front, -1],
          [back, 1],
        ] as const)
          for (const p of line.slice(1, -1)) {
            const [a, b] = [
              [p[0]! + s * e, p[1]!],
              [p[0]! - s * e, p[1]!],
            ];
            const top = p[2]! - dip * 2;
            quad(t, v(b, 0, s * 0.12), v(a, 0, s * 0.12), v(a, top, s * 0.12), v(b, top, s * 0.12));
          }
      });
      m.part('hall_band', o.post, bandRound);
    });
    // The bird itself: its back, its neck and head over the road, and its tail.
    const y = h * 0.56;
    const k = h * 0.72;
    m.part('gull_body', o.skin, (t) => {
      limb(
        t,
        [
          [0, y, d * 0.4],
          [0, y + k * 0.16, d * 0.12],
          [0, y + k * 0.3, -d * 0.2],
          [0, y + k * 0.62, -d * 0.36],
        ],
        [k * 0.22, k * 0.42, k * 0.44, k * 0.36],
        8,
      );
      ball(t, [0, y + k * 0.78, -d * 0.4], [k * 0.42, k * 0.4, k * 0.46], 8, 5);
    });
    m.part('gull_beak', o.beak, (t) => {
      const z = -d * 0.4 - k * 0.38;
      limb(
        t,
        [
          [0, y + k * 0.76, z],
          [0, y + k * 0.72, z - k * 0.4],
          [0, y + k * 0.52, z - k * 0.62],
        ],
        [k * 0.17, k * 0.14, k * 0.04],
        5,
      );
    });
    m.part('gull_eye', 'metal', (t) => {
      for (const s of [-1, 1])
        ball(t, [s * k * 0.36, y + k * 0.88, -d * 0.4 - k * 0.2], [k * 0.07, k * 0.1, k * 0.1], 5, 4);
    });
    m.part('gull_tail', o.skin, (t) =>
      prismY(
        t,
        [
          [-k * 0.3, d * 0.3],
          [k * 0.3, d * 0.3],
          [k * 0.95, d * 0.5],
          [0, d * 0.46],
          [-k * 0.95, d * 0.5],
        ],
        y - k * 0.12,
        y + k * 0.06,
      ),
    );
  },
  // Its glass runs up into the wings, and its foot is on the ground.
  host(o) {
    const t: Tris = [];
    const size = { w: o.w as number, d: o.d as number, h: o.h as number };
    box(t, -999, 999, -2, 0, -999, 999);
    for (const s of [-1, 1]) {
      const half = WING_OUTS.map((a) => wingRing(size, s, a));
      loft(t, half);
      cap(t, half[0]!, [-s, 0, 0]);
      cap(t, half[half.length - 1]!, [s, 0, 0]);
    }
    return t;
  },
});

/** A control tower like a stick of seaside rock: two colours winding up it, and a glass lookout under a hat. */
export const candyTower = piece({
  id: 'move_candy_tower',
  name: 'Candy-striped tower',
  shelf: 'walls',
  sits: 'ground',
  params: {
    r: size('Radius', 4, 0.75, 12),
    h: size('Height', 36, 5, 70),
    turns: count('Stripes round it', 3, 1, 6),
    skin: pick('Colour', WALLS, 'trim'),
    second: pick('Stripe', COLOUR, 'awning'),
    hat: pick('Hat', ROOFS, 'roof'),
    knob: pick('Knob', COLOUR, 'sign'),
  },
  build(o, m) {
    const { r, h } = o;
    const n = 12;
    const top = h * 0.76;
    m.in('control_tower', () => {
      /** Stripes that wind up it: its sides turn as they climb, and each keeps its colour all the way. */
      const wind = (sides: number, k: number) =>
        [o.skin, o.second].forEach((skin, odd) =>
          m.part('tower_stripe', skin, (t) => {
            const at = (i: number, j: number): V3 => {
              const [c, s] = cosSin(((i + j * 0.62) * 4) / sides);
              const q = r * (1.2 - 0.36 * (j / k));
              return [c * q, (top * j) / k, s * q];
            };
            const wide = sides / o.turns / 2;
            for (let i = 0; i < sides; i++) {
              if (Math.floor(i / wide) % 2 !== odd) continue;
              for (let j = 0; j < k; j++) quad(t, at(i + 1, j), at(i, j), at(i, j + 1), at(i + 1, j + 1));
            }
          }),
        );
      const levels = Math.max(4, Math.round(top / (r * 1.1)));
      near(m, () => wind(o.turns * 4, levels));
      afar(m, () => wind(o.turns * 2, Math.round(levels * 0.7)));
      // The lookout: a dish, a ring of leaning glass, a hat with a knob on it.
      const c = r * 1.75;
      const [y0, y1] = [top + h * 0.05, h * 0.92];
      m.part('tower_dish', o.skin, (t) =>
        drum(
          t,
          [
            [r * 0.86, top],
            [c, y0],
            [c, y0 + h * 0.015],
          ],
          n,
        ),
      );
      m.part('lobby_glass', 'shop_glass', (t) =>
        lathe(
          t,
          [
            [c * 0.92, y0 + h * 0.015],
            [c * 1.1, y1],
            [0, y1],
          ],
          n,
        ),
      );
      near(m, () =>
        m.part('tower_post', o.skin, (t) => {
          const [a, b] = [ngon(n, c * 0.93), ngon(n, c * 1.11)];
          for (let i = 0; i < n; i += 2)
            rod(t, [a[i]![0], y0, a[i]![1]], [b[i]![0], y1, b[i]![1]], r * 0.05, 3);
        }),
      );
      m.part('tower_hat', o.hat, (t) =>
        drum(
          t,
          [
            [c * 1.05, y1 - 0.05],
            [c * 1.28, y1],
            [c * 1.28, y1 + h * 0.015],
            [c * 0.3, h * 0.99],
          ],
          n,
        ),
      );
      m.part('tower_knob', o.knob, (t) => {
        rod(t, [0, h * 0.98, 0], [0, h * 1.06, 0], r * 0.09, 4);
        ball(t, [0, h * 1.08, 0], [r * 0.28, r * 0.28, r * 0.28], 6, 4);
      });
    });
  },
});

/** A toy aeroplane, round and short, its nose to the road: wings, two engines, a tail, a row of panes. */
export const plane = piece({
  id: 'move_plane',
  name: 'Toy aeroplane',
  shelf: 'garden',
  sits: 'ground',
  params: {
    l: size('Length', 20, 3, 40),
    skin: pick('Colour', COLOUR, 'trim'),
    second: pick('Wings and tail', COLOUR, 'awning'),
    nose: pick('Nose and engines', COLOUR, 'sign'),
  },
  build(o, m) {
    const s = o.l;
    const y = s * 0.17;
    m.part('plane_body', o.skin, (t) =>
      limb(
        t,
        [
          [0, y, -s * 0.42],
          [0, y + s * 0.01, -s * 0.26],
          [0, y + s * 0.01, s * 0.12],
          [0, y + s * 0.05, s * 0.46],
        ],
        [s * 0.06, s * 0.11, s * 0.11, s * 0.035],
        8,
      ),
    );
    m.part('plane_nose', o.nose, (t) => {
      limb(
        t,
        [
          [0, y - s * 0.005, -s * 0.5],
          [0, y, -s * 0.41],
        ],
        [s * 0.025, s * 0.063],
        8,
      );
      for (const e of [-1, 1])
        limb(
          t,
          [
            [e * s * 0.2, y - s * 0.07, -s * 0.16],
            [e * s * 0.2, y - s * 0.07, s * 0.02],
          ],
          [s * 0.05, s * 0.035],
          7,
        );
    });
    m.part('plane_wing', o.second, (t) => {
      for (const e of [-1, 1]) {
        /** A flat blade from `from` out to `to`: [out, up, front edge, back edge, how thick]. */
        const wing = (from: readonly number[], to: readonly number[]) => {
          const [a, b] = [from, to].map(([x, up, z0, z1, thick]): V3[] => {
            const line: V3[] = [
              [e * x!, up!, z0!],
              [e * x!, up! + thick!, (z0! + z1!) / 2],
              [e * x!, up!, z1!],
              [e * x!, up! - thick! * 0.6, (z0! + z1!) / 2],
            ];
            return e > 0 ? line : line.reverse();
          }) as [V3[], V3[]];
          loft(t, [a, b]);
          cap(t, a, [-e, 0, 0]);
          cap(t, b, [e, 0, 0]);
        };
        wing(
          [0.04 * s, y - s * 0.04, -s * 0.16, s * 0.1, s * 0.025],
          [0.48 * s, y + s * 0.01, s * 0.04, s * 0.13, s * 0.012],
        );
        wing(
          [0.01 * s, y + s * 0.06, s * 0.32, s * 0.45, s * 0.016],
          [0.18 * s, y + s * 0.075, s * 0.41, s * 0.48, s * 0.008],
        );
      }
      prismX(
        t,
        [
          [s * 0.26, y + s * 0.08],
          [s * 0.45, y + s * 0.07],
          [s * 0.5, y + s * 0.27],
          [s * 0.42, y + s * 0.27],
        ],
        -s * 0.014,
        s * 0.014,
      );
    });
    near(m, () => {
      m.part('window_glass', 'glass', (t) => {
        for (const e of [-1, 1])
          for (let i = 0; i < 6; i++) {
            const z = -s * 0.2 + i * s * 0.055;
            const x = s * 0.103;
            const p: V3[] = [
              [e * x, y + s * 0.01, z],
              [e * x, y + s * 0.01, z + s * 0.03],
              [e * x, y + s * 0.045, z + s * 0.03],
              [e * x, y + s * 0.045, z],
            ];
            cap(t, p, [e, 0, 0]);
          }
        cap(
          t,
          [
            [-s * 0.028, y + s * 0.0745, -s * 0.375],
            [s * 0.028, y + s * 0.0745, -s * 0.375],
            [s * 0.037, y + s * 0.101, -s * 0.3],
            [-s * 0.037, y + s * 0.101, -s * 0.3],
          ],
          [0, 0.5, -0.9],
        );
      });
      m.part('plane_wheel', 'metal', (t) => {
        for (const [x, z] of [
          [0, -s * 0.33],
          [-s * 0.07, s * 0.04],
          [s * 0.07, s * 0.04],
        ] as const) {
          prismX(t, round(6, s * 0.028, z, s * 0.028), x - s * 0.014, x + s * 0.014);
          box(t, x - s * 0.006, x + s * 0.006, s * 0.028, y - s * 0.06, z - s * 0.006, z + s * 0.006);
        }
      });
    });
  },
});

/** A windsock on its pole, in stripes, blown out to the left as seen from the road. */
export const windsock = piece({
  id: 'move_windsock',
  name: 'Windsock',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    h: size('Height of the pole', 7, 2, 24),
    l: size('Length of the sock', 4.5, 1, 12),
    skin: pick('Colour', COLOUR, 'awning'),
    second: pick('Stripes', COLOUR, 'trim'),
  },
  build(o, m) {
    const { h, l } = o;
    const r = 0.06 + h * 0.01;
    m.part('windsock_pole', 'metal', (t) => box(t, -r, r, 0, h, -r, r, ['y-']));
    [o.skin, o.second].forEach((skin, odd) =>
      m.part('windsock', skin, (t) => {
        for (let i = odd; i < 5; i += 2) {
          const at = (q: number): V3 => [r + (l * q) / 5, h - 0.1 - l * 0.012 * q * q * 0.4, 0];
          const wide = (q: number) => l * (0.15 - 0.018 * q);
          limb(t, [at(i), at(i + 1)], [wide(i), wide(i + 1)], 7);
        }
      }),
    );
  },
});

// ---------------------------------------------------------------- the seaport

/** The quay itself, its wall going down into the water at the back, with a painted edge, fenders and bollards. */
export const quay = piece({
  id: 'move_quay',
  name: 'Quay',
  shelf: 'garden',
  sits: 'ground',
  params: {
    w: size('Length', 60, 4, 240),
    d: size('Width', 20, 2, 60),
    deep: size('Down into the water', 8, 0.5, 20),
    n: count('Bollards', 6, 0, 24),
    edge: pick('Edge', COLOUR, 'sign'),
  },
  build(o, m) {
    const [x, z] = [o.w / 2, o.d / 2];
    m.in('quay', () => {
      m.part('quay', 'paving', (t) => box(t, -x, x, -o.deep, 0.2, -z, z));
      m.part('quay_edge', o.edge, (t) => box(t, -x, x, 0.2, 0.3, z - 0.9, z - 0.1, ['y-']));
    });
    near(m, () => {
      for (let i = 0; i < o.n; i++) {
        const at = -x + (o.w * (i + 0.5)) / o.n;
        m.part('bollard', o.edge, (t) =>
          drum(
            t,
            [
              [0.35, 0.2],
              [0.3, 0.9],
              [0.55, 1.05],
              [0.5, 1.3],
            ],
            7,
            at,
            z - 1.8,
          ),
        );
      }
    });
  },
});

/** A quay crane: four legs astride the quay, a long arm out over the water (+z), stays, a cabin and a box on ropes. */
export const quayCrane = piece({
  id: 'move_quay_crane',
  name: 'Quay crane',
  shelf: 'industry',
  sits: 'ground',
  params: {
    h: size('Height', 38, 8, 60),
    w: size('Width', 14, 3, 30),
    d: size('Its legs stand apart', 12, 2, 24),
    out: size('Arm reaches out', 18, 2, 60),
    back: size('Arm goes back', 14, 2, 40),
    skin: pick('Colour', COLOUR, 'awning'),
    second: pick('Cabin', COLOUR, 'trim'),
    load: pick('Box', COLOUR, 'sign'),
  },
  build(o, m) {
    const [x, z, h] = [o.w / 2, o.d / 2, o.h];
    const e = 0.35 + h * 0.018;
    const arm = h * 0.66;
    const [z0, z1] = [-Math.max(o.back, z), Math.max(o.out, z)];
    m.in('crane', () => {
      m.part('crane_leg', o.skin, (t) => {
        for (const s of [-1, 1])
          for (const f of [-1, 1]) rod(t, [s * x, e, f * z], [s * x * 0.82, arm, f * z * 0.9], e);
        for (const f of [-1, 1])
          box(t, -x, x, h * 0.3 - e * 0.8, h * 0.3 + e * 0.8, f * z * 0.96 - e * 0.7, f * z * 0.96 + e * 0.7);
        for (const s of [-1, 1])
          box(t, s * x * 0.92 - e * 0.7, s * x * 0.92 + e * 0.7, h * 0.3 - e * 0.8, h * 0.3 + e * 0.8, -z, z);
      });
      m.part('crane_foot', 'metal', (t) => {
        for (const s of [-1, 1])
          box(t, s * x - e * 1.3, s * x + e * 1.3, 0, e * 1.8, -z - e * 1.6, z + e * 1.6, ['y-']);
      });
      m.part('crane_arm', o.skin, (t) => {
        box(t, -x * 0.86, x * 0.86, arm, arm + e * 1.6, -z * 0.9 - e, -z * 0.9 + e);
        box(t, -x * 0.86, x * 0.86, arm, arm + e * 1.6, z * 0.9 - e, z * 0.9 + e);
        box(t, -e * 2.2, e * 2.2, arm + e * 0.4, arm + e * 3, z0, z1);
      });
      // The mast over the front legs, and the stays from its head to both ends of the arm.
      m.part('crane_mast', o.skin, (t) => {
        for (const s of [-1, 1]) {
          rod(t, [s * x * 0.7, arm, z * 0.5], [s * e, h, 0], e * 0.8);
          rod(t, [s * x * 0.7, arm, -z * 0.8], [s * e, h, 0], e * 0.6);
        }
        box(t, -e * 1.6, e * 1.6, h - e, h + e * 0.6, -e, e);
      });
      m.part('crane_stay', 'metal', (t) => {
        rod(t, [0, h, 0], [0, arm + e * 2.8, z1 - e * 2], e * 0.35, 3);
        rod(t, [0, h, 0], [0, arm + e * 2.8, z0 + e * 2], e * 0.35, 3);
      });
      m.part('crane_house', o.second, (t) =>
        box(t, -x * 0.5, x * 0.5, arm + e * 3, arm + e * 3 + h * 0.1, z0 * 0.92, z0 * 0.4),
      );
      const c = z + (z1 - z) * 0.35;
      m.part('crane_cabin', o.second, (t) =>
        box(t, e * 1.6, e * 6, arm - e * 4.4, arm + e * 0.4, c - e * 2, c + e * 3),
      );
      near(m, () => {
        m.part('cabin_glass', 'glass', (t) => {
          const [y0, y1] = [arm - e * 3.4, arm - e];
          cap(
            t,
            pane(e * 2.2, e * 5.4, y0, y1).map(([a, b]): V3 => [a, b, c + e * 3 + 0.05]),
            [0, 0, 1],
          );
          cap(
            t,
            pane(c - e * 1.4, c + e * 2.4, y0, y1).map(([a, b]): V3 => [e * 6 + 0.05, b, a]),
            [1, 0, 0],
          );
        });
        m.part('crane_rope', 'metal', (t) => {
          for (const s of [-1, 1])
            rod(t, [s * e * 1.8, arm + e, c - 1], [s * e * 1.8, h * 0.42, c - 1], e * 0.16, 3);
        });
      });
      m.part('shipping_box', o.load, (t) =>
        box(
          t,
          -Math.min(6, x * 0.86),
          Math.min(6, x * 0.86),
          h * 0.42 - h * 0.075,
          h * 0.42,
          c - 1 - h * 0.04,
          c - 1 + h * 0.04,
        ),
      );
    });
  },
});

/** A fish as big as a boat, its nose to the right as seen from the road (−x): scales in two colours, a round eye. */
export const giantFish = piece({
  id: 'move_giant_fish',
  name: 'Giant fish',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    l: size('Length', 12, 2, 32),
    up: size('Held up', 1, 0, 8),
    skin: pick('Colour', COLOUR, 'awning'),
    fin: pick('Fins', COLOUR, 'sign'),
    belly: pick('Belly', COLOUR, 'trim'),
  },
  build(o, m) {
    const s = o.l;
    const y = o.up + s * 0.2;
    // Taller than it is thick, and thickest behind the head.
    const spine: [number, number][] = [
      [-0.5, 0.035],
      [-0.42, 0.11],
      [-0.24, 0.185],
      [0.02, 0.17],
      [0.24, 0.09],
      [0.34, 0.045],
    ];
    m.part('fish_body', o.skin, (t) => {
      const rings = spine.map(([x, r]) =>
        Array.from({ length: 8 }, (_, i): V3 => {
          const [c, q] = cosSin((i + 0.5) / 2);
          return [x * s, y + q * r * s, -c * r * s * 0.55];
        }),
      );
      loft(t, rings);
      cap(t, rings[0]!, [-1, 0, 0]);
      cap(t, rings[5]!, [1, 0, 0]);
    });
    m.part('fish_fin', o.fin, (t) => {
      const flat = (line: P2[], z = 0.022) =>
        prismZ(
          t,
          line.map(([a, b]): P2 => [a * s, y + b * s]),
          -z * s,
          z * s,
        );
      flat([
        [0.3, 0],
        [0.5, 0.17],
        [0.44, 0],
        [0.5, -0.17],
      ]);
      flat([
        [-0.24, 0.15],
        [0.12, 0.12],
        [0.16, 0.25],
        [-0.06, 0.27],
      ]);
      flat([
        [-0.02, -0.14],
        [0.14, -0.1],
        [0.16, -0.21],
      ]);
      for (const e of [-1, 1])
        rod(
          t,
          [-0.16 * s, y - 0.04 * s, e * 0.09 * s],
          [0.02 * s, y - 0.1 * s, e * 0.17 * s],
          0.035 * s,
          4,
          0.012 * s,
        );
    });
    m.part('fish_eye', o.belly, (t) => {
      for (const e of [-1, 1])
        ball(t, [-0.35 * s, y + 0.045 * s, e * 0.075 * s], [0.035 * s, 0.035 * s, 0.02 * s], 7, 4);
    });
    m.part('fish_eye', 'metal', (t) => {
      for (const e of [-1, 1])
        ball(t, [-0.355 * s, y + 0.045 * s, e * 0.092 * s], [0.018 * s, 0.018 * s, 0.012 * s], 6, 4);
    });
    m.part('fish_stripe', o.belly, (t) => {
      for (const [x, r] of [
        [-0.13, 0.186],
        [0.05, 0.166],
      ] as const) {
        const rings = [-0.018, 0.018].map((d) =>
          Array.from({ length: 8 }, (_, i): V3 => {
            const [c, q] = cosSin((i + 0.5) / 2);
            return [(x + d) * s, y + q * r * s * 1.02, -c * r * s * 0.57];
          }),
        );
        loft(t, rings);
        cap(t, rings[0]!, [-1, 0, 0]);
        cap(t, rings[1]!, [1, 0, 0]);
      }
    });
    if (o.up > 0)
      m.part('fish_stand', 'metal', (t) => {
        for (const x of [-0.2, 0.12]) rod(t, [x * s, 0, 0], [x * s, y, 0], 0.02 * s + 0.05, 4);
      });
  },
});

/** An anchor stood on its point, a ring at its head. */
export const anchor = piece({
  id: 'move_anchor',
  name: 'Giant anchor',
  shelf: 'garden',
  sits: 'ground',
  params: {
    h: size('Height', 6, 1.5, 20),
    skin: pick('Colour', COLOUR, 'accent'),
  },
  build(o, m) {
    const h = o.h;
    const e = h * 0.05;
    m.part('anchor', o.skin, (t) => {
      box(t, -e, e, 0, h * 0.86, -e, e, ['y-']);
      box(t, -h * 0.24, h * 0.24, h * 0.7, h * 0.7 + e * 1.5, -e * 0.8, e * 0.8);
      const way = [-0.42, -0.36, -0.2, 0, 0.2, 0.36, 0.42].map((a): V3 => [
        a * h,
        h * (0.05 + a * a * 1.7),
        0,
      ]);
      limb(
        t,
        way,
        [0.01, 0.05, 0.055, 0.06, 0.055, 0.05, 0.01].map((r) => r * h),
        5,
      );
      for (const s of [-1, 1])
        prismZ(
          t,
          [
            [s * h * 0.42, h * 0.46],
            [s * h * 0.26, h * 0.26],
            [s * h * 0.46, h * 0.22],
          ],
          -e * 0.8,
          e * 0.8,
        );
      for (let i = 0; i < 8; i++) {
        const at = (q: number): V3 => {
          const [c, k] = cosSin(q / 2);
          return [c * h * 0.07, h * 0.92 + k * h * 0.07, 0];
        };
        rod(t, at(i), at(i + 1), e * 0.45, 3);
      }
    });
  },
});

// ---------------------------------------------------------------- the tech park

/** A bubble as big as a house: a ball of glass panes between white ribs, a few of them tinted. */
export const bubble = piece({
  id: 'move_bubble',
  name: 'Glass bubble',
  shelf: 'roofs',
  sits: 'ground',
  params: {
    r: size('Radius', 7, 0.5, 20),
    cut: size('Cut off at its foot', 0.6, 0, 0.9, 0.05),
    sides: count('Panes round it', 12, 6, 18),
    rows: count('Rows of panes', 5, 3, 8),
    skin: pick('Ribs', COLOUR, 'trim'),
    tint: pick('A few panes', ['none', ...COLOUR], 'none'),
  },
  build(o, m) {
    const { r, sides: n, rows: k } = o;
    // Its foot is a slice off the ball: 0 is a whole ball, 0.9 all but half of it gone.
    const from = -1 + o.cut;
    const y0 = -r * cosSin(from)[1];
    const at = (i: number, j: number, q: number): V3 => {
      const [c, s] = cosSin(from + ((1 - from) * j) / k);
      const [a, b] = cosSin(((i + 0.5) * 4) / n);
      return [a * c * q, y0 + s * q, b * c * q];
    };
    const whole = (t: Tris) => {
      const line = Array.from({ length: k + 1 }, (_, j): P2 => {
        const [c, s] = cosSin(from + ((1 - from) * j) / k);
        return [j === k ? 0 : c * r * cos(Math.PI / n), y0 + s * r];
      });
      lathe(t, o.cut ? line : [[0, y0 - r], ...line.slice(1)], n);
    };
    near(m, () => m.part('bubble', o.skin, whole));
    // On the skyline it is a ball of glass.
    afar(m, () => m.part('bubble_glass', 'shop_glass', whole));
    /** A pane inside its cell, drawn in from its ribs and a finger off the ball. */
    const cell = (t: Tris, i: number, j: number) => {
      const e = Math.min(0.12, 0.35 / r + 0.02);
      const [a, b, c, d] = [at(i, j, r), at(i + 1, j, r), at(i + 1, j + 1, r), at(i, j + 1, r)];
      const p = (u: number, v: number): V3 => {
        const q = mix(mix(a, b, u), mix(d, c, u), v);
        return add(q, unit([q[0], q[1] - y0, q[2]]), 0.03 + r * 0.004);
      };
      if (j === k - 1) tri(t, p(1 - e * 1.6, e), p(e * 1.6, e), p(0.5, 1 - e * 1.4));
      else quad(t, p(1 - e, e), p(e, e), p(e, 1 - e), p(1 - e, 1 - e));
    };
    const tinted = (i: number, j: number) => o.tint !== 'none' && (i * 5 + j * 7) % 11 === 0;
    near(m, () => {
      m.part('bubble_glass', 'shop_glass', (t) => {
        for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) if (!tinted(i, j)) cell(t, i, j);
      });
      if (o.tint === 'none') return;
      m.part('bubble_pane', o.tint, (t) => {
        for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) if (tinted(i, j)) cell(t, i, j);
      });
    });
  },
});

/** A bubble wand stood in the ground, a film of soap in its ring and a string of bubbles blown out of it. */
export const bubbleWand = piece({
  id: 'move_bubble_wand',
  name: 'Giant bubble wand',
  shelf: 'garden',
  sits: 'ground',
  params: {
    h: size('Height', 10, 2, 30),
    skin: pick('Colour', COLOUR, 'accent'),
    blown: count('Bubbles blown', 4, 0, 6),
  },
  build(o, m) {
    const h = o.h;
    const r = h * 0.24;
    const y = h - r;
    m.part('wand', o.skin, (t) => {
      rod(t, [0, 0, 0], [0, y - r, 0], h * 0.028, 6);
      const ring = (q: number, z: number): V3[] => round(12, q, 0, y).map(([a, b]): V3 => [a, b, z]);
      const e = h * 0.03;
      const [o0, o1, i0, i1] = [ring(r + e, -e), ring(r + e, e), ring(r - e, -e), ring(r - e, e)];
      // Round its ring: the outside, both faces and the inside.
      outward(t, (one) => {
        for (let i = 0; i < 12; i++) {
          const j = (i + 1) % 12;
          for (const [a, b] of [
            [o0, o1],
            [o1, i1],
            [i1, i0],
            [i0, o0],
          ] as const)
            quad(one, a[i]!, a[j]!, b[j]!, b[i]!);
        }
      });
    });
    m.part('wand_film', 'glass', (t) => prismZ(t, round(12, r, 0, y), -0.04, 0.04));
    if (!o.blown) return;
    // Blown out of it one after another, each touching the last, so they hang there with nothing to hold them.
    const spots: V3[] = [];
    const sizes = [0.12, 0.1, 0.085, 0.07, 0.06, 0.05];
    let at: V3 = [0, y, 0];
    let last = 0;
    [
      [0.1, 0.1, -1],
      [0.8, 0.55, -0.3],
      [0.35, 0.85, 0.4],
      [0.85, 0.5, 0.15],
      [0.2, 0.95, -0.25],
      [0.7, 0.7, 0.2],
    ].forEach(([a, b, c], i) => {
      at = add(at, unit([a!, b!, c!]), (last + sizes[i]!) * h * 0.97);
      last = sizes[i]!;
      spots.push(at);
    });
    m.part('small_bubble', 'shop_glass', (t) => {
      for (let i = 0; i < o.blown; i++) {
        const q = sizes[i]! * h;
        ball(t, spots[i]!, [q, q, q], 8, 6);
      }
    });
  },
});

// ---------------------------------------------------------------- the launch site

/**
 * A rocket as a child draws one: round in the middle, a red nose and fins, a window with a gold rim. Its parts are in
 * a group called `rocket`, which the game keeps back until its site is finished.
 */
export const toyRocket = piece({
  id: 'move_toy_rocket',
  name: 'Toy rocket',
  shelf: 'industry',
  sits: 'ground',
  params: {
    h: size('Height', 50, 4, 80),
    r: size('Radius', 6.5, 0.75, 16),
    fins: count('Fins', 4, 3, 4),
    skin: pick('Body', COLOUR, 'trim'),
    second: pick('Nose and fins', COLOUR, 'awning'),
    band: pick('Belt', COLOUR, 'accent'),
    rim: pick('Window rims', COLOUR, 'sign'),
  },
  build(o, m) {
    const { h, r } = o;
    const n = 12;
    const line = (list: readonly P2[]): P2[] => list.map(([a, b]) => [a * r, b * h]);
    m.in('rocket', () => {
      m.part('rocket_body', o.skin, (t) =>
        drum(
          t,
          line([
            [0.6, 0.09],
            [0.86, 0.22],
            [1, 0.38],
            [0.98, 0.52],
            [0.8, 0.68],
          ]),
          n,
        ),
      );
      m.part('rocket_nose', o.second, (t) =>
        lathe(
          t,
          [
            [0, 0.68 * h],
            ...line([
              [0.82, 0.68],
              [0.6, 0.8],
              [0.32, 0.91],
              [0, 1],
            ]),
          ],
          n,
        ),
      );
      m.part('rocket_band', o.band, (t) => {
        drum(
          t,
          line([
            [0.84, 0.19],
            [0.9, 0.2],
            [0.95, 0.26],
            [0.92, 0.27],
          ]),
          n,
        );
        drum(
          t,
          line([
            [0.8, 0.65],
            [0.87, 0.655],
            [0.85, 0.69],
            [0.8, 0.695],
          ]),
          n,
        );
      });
      m.part('rocket_engine', 'metal', (t) =>
        drum(
          t,
          line([
            [0.62, 0.02],
            [0.4, 0.09],
            [0.5, 0.11],
          ]),
          n,
        ),
      );
      m.part('rocket_fin', o.second, (t) => {
        // Swept back like a dart's, each standing on its own foot.
        const fin: P2[] = [
          [r * 0.7, h * 0.32],
          [r * 1.5, h * 0.2],
          [r * 1.75, 0],
          [r * 1.45, 0],
          [r * 0.9, h * 0.1],
          [r * 0.5, h * 0.12],
        ];
        for (let i = 0; i < o.fins; i++) {
          const one: Tris = [];
          prismZ(one, fin, -r * 0.09, r * 0.09);
          const [c, s] = cosSin((i * 4) / o.fins + 0.5);
          for (let k = 0; k < one.length; k += 3)
            t.push(one[k]! * c + one[k + 2]! * s, one[k + 1]!, -one[k]! * s + one[k + 2]! * c);
        }
      });
      for (const turn of [0, 2, 4, 6]) {
        const [x, z] = [
          [0, -1],
          [-1, 0],
          [0, 1],
          [1, 0],
        ][turn / 2]!;
        const out = r * 0.99;
        m.at({ at: [x! * out, 0, z! * out], turn }, () => {
          m.part('rocket_window', o.rim, (t) =>
            prismZ(t, round(10, r * 0.4, 0, h * 0.47), -r * 0.1, r * 0.12),
          );
          m.part('lobby_porthole', 'shop_glass', (t) =>
            onWall(t, round(10, r * 0.29, 0, h * 0.47), r * 0.1 + 0.05),
          );
        });
      }
    });
  },
});

/** The tower a rocket stands beside: a lattice of four legs, arms out to the right (−x) to hold it, a jib on top. */
export const launchTower = piece({
  id: 'move_launch_tower',
  name: 'Launch tower',
  shelf: 'industry',
  sits: 'ground',
  params: {
    h: size('Height', 52, 6, 80),
    w: size('Width', 6, 1.5, 14),
    floors: count('Floors', 6, 2, 12),
    arms: count('Arms', 3, 0, 5),
    reach: size('Arms reach', 5, 0.5, 24),
    skin: pick('Colour', COLOUR, 'awning'),
    arm: pick('Arms’ colour', COLOUR, 'sign'),
  },
  build(o, m) {
    const { h, w } = o;
    const [x, e] = [w / 2, 0.12 + w * 0.045];
    m.in('service_tower', () => {
      m.part('tower_leg', o.skin, (t) => {
        for (const s of [-1, 1])
          for (const f of [-1, 1]) box(t, s * x - e, s * x + e, 0, h, f * x - e, f * x + e, ['y-']);
      });
      m.part('tower_floor', o.skin, (t) => {
        for (let i = 1; i <= o.floors; i++) {
          const y = (h * i) / o.floors;
          box(t, -x - e, x + e, y - e * 1.4, y, -x - e, x + e);
        }
      });
      near(m, () =>
        m.part('tower_brace', o.skin, (t) => {
          for (let i = 0; i < o.floors; i++) {
            const [a, b] = [(h * i) / o.floors, (h * (i + 1)) / o.floors];
            const s = i % 2 ? 1 : -1;
            for (const f of [-1, 1]) {
              rod(t, [s * x, a, f * x], [-s * x, b, f * x], e * 0.6, 3);
              rod(t, [f * x, a, -s * x], [f * x, b, s * x], e * 0.6, 3);
            }
          }
        }),
      );
      m.part('tower_lift', o.arm, (t) => box(t, -x * 0.4, x * 0.4, 0, h * 0.96, -x * 0.4, x * 0.4, ['y-']));
      m.part('tower_arm', o.arm, (t) => {
        for (let i = 0; i < o.arms; i++) {
          const y = h * (0.9 - i * 0.24);
          if (y > 0) box(t, -x - o.reach, -x, y - e * 2, y + e, -e * 2.4, e * 2.4);
        }
      });
      // A jib on top, and a mast with a lamp on it.
      m.part('tower_jib', o.skin, (t) => {
        box(t, -e * 1.6, e * 1.6, h, h * 1.08, -e * 1.6, e * 1.6, ['y-']);
        box(t, -x - o.reach * 0.9, x * 1.4, h * 1.08, h * 1.08 + e * 2, -e * 1.2, e * 1.2);
      });
      m.part('tower_mast', 'metal', (t) => rod(t, [0, h * 1.08, 0], [0, h * 1.2, 0], e * 0.6, 4));
      m.part('shop_lamp', o.arm, (t) => ball(t, [0, h * 1.21, 0], [e * 2, e * 2, e * 2], 6, 4));
    });
  },
});

/** A tank painted as a planet: a ball in belts of two colours on a stand, with a ring round it or without. */
export const planet = piece({
  id: 'move_planet',
  name: 'Planet tank',
  shelf: 'industry',
  sits: 'ground',
  params: {
    r: size('Radius', 4.5, 1, 14),
    up: size('Held up', 1.5, 0.25, 8),
    ring: yes('Ring', true),
    skin: pick('Colour', COLOUR, 'sign'),
    second: pick('Belts', COLOUR, 'awning'),
    band: pick('Ring’s colour', COLOUR, 'trim'),
  },
  build(o, m) {
    const { r } = o;
    const y = o.up + r;
    const n = 12;
    const line = Array.from({ length: 7 }, (_, i): P2 => {
      const [c, s] = cosSin(i / 3 - 1);
      return [i === 0 || i === 6 ? 0 : c * r, y + s * r];
    });
    [o.skin, o.second].forEach((skin, odd) =>
      m.part('planet', skin, (t) => {
        for (let i = 0; i < 6; i++) if (((i + 1) >> 1) % 2 === odd) lathe(t, [line[i]!, line[i + 1]!], n);
      }),
    );
    if (o.ring)
      m.part('planet_ring', o.band, (t) => {
        // Askew, as a planet's is: higher at the back.
        const at = ([x, z]: P2, dy: number): V3 => [x, y + dy + z * 0.32 + x * 0.12, z];
        const [a, b] = [ngon(16, r * 1.7), ngon(16, r * 1.24)];
        const k = r * 0.035;
        for (let i = 0; i < 16; i++) {
          const j = (i + 1) % 16;
          quad(t, at(a[i]!, k), at(a[j]!, k), at(b[j]!, k), at(b[i]!, k));
          quad(t, at(b[i]!, -k), at(b[j]!, -k), at(a[j]!, -k), at(a[i]!, -k));
          quad(t, at(a[i]!, -k), at(a[j]!, -k), at(a[j]!, k), at(a[i]!, k));
          quad(t, at(b[j]!, -k), at(b[i]!, -k), at(b[i]!, k), at(b[j]!, k));
        }
      });
    m.part('planet_leg', 'metal', (t) => {
      for (const [x, z] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ] as const)
        rod(t, [x * r * 0.6, 0, z * r * 0.6], [x * r * 0.5, y - r * 0.35, z * r * 0.5], r * 0.055, 4);
    });
  },
});

// ---------------------------------------------------------------- the stadium

/** How far out each step of the stands reaches, and how high it is, with the bowl 118 m long: [x, z, y]. */
const TIERS: readonly (readonly [number, number, number])[] = [
  [46, 31, 0],
  [46, 31, 4.06],
  [49.9, 34.9, 4.06],
  [50.3, 35.2, 9.06],
  [54.0, 38.5, 9.06],
  [54.4, 38.8, 14.06],
  [58.0, 42.0, 14.06],
];

/**
 * A stadium that is a crown: stands in three steps, their seats in blocks of four colours like spilt confetti, and a
 * white wall round them that leans out, with arches at its foot, jewels in its gold band and points with balls on.
 * The steps are where the crowd sits on a match day (`ROWS` in src/render/matchDay.ts).
 */
export const crownBowl = piece({
  id: 'move_crown_bowl',
  name: 'Crown stadium',
  shelf: 'walls',
  sits: 'ground',
  params: {
    l: size('Length', 118, 20, 120),
    points: count('Points', 24, 8, 32),
    h: size('Height of the points', 6, 1, 14),
    skin: pick('Wall', WALLS, 'wall'),
    band: pick('Crown', COLOUR, 'sign'),
    a: pick('Seats', COLOUR, 'awning'),
    b: pick('More seats', COLOUR, 'accent'),
    c: pick('Others', COLOUR, 'sign'),
    d: pick('The rest', COLOUR, 'door'),
  },
  build(o, m) {
    const k = o.l / 118;
    const n = 48;
    const on = (x: number, z: number, y: number, i: number): V3 => {
      const [c, s] = cosSin((i * 4) / n);
      return [x * k * c, y * k, z * k * s];
    };
    // From a point round one ring to the next: facing in and up, or (`out`) facing out.
    const face = (
      t: Tris,
      a: readonly [number, number, number],
      b: readonly [number, number, number],
      i: number,
      out = false,
    ) => {
      const [p, q, u, v] = [on(...a, i), on(...a, i + 1), on(...b, i + 1), on(...b, i)];
      if (out) quad(t, q, p, v, u);
      else quad(t, p, q, u, v);
    };
    // The seats: each step in blocks of colour, three flats to a block, turned on by one from step to step.
    const seats = [o.a, o.b, o.c, o.d];
    seats.forEach((skin, c) =>
      m.part('stand', skin, (t) => {
        for (const [step, row] of [
          [1, 0],
          [2, 1],
          [3, 1],
          [4, 2],
          [5, 2],
        ] as const)
          for (let i = 0; i < n; i++) {
            if ((Math.floor(i / 3) + row * 3) % 4 !== c) continue;
            face(t, TIERS[step]!, TIERS[step + 1]!, i);
          }
      }),
    );
    m.part('stand_wall', 'trim', (t) => {
      for (let i = 0; i < n; i++) face(t, TIERS[0]!, TIERS[1]!, i);
    });
    // The wall outside, leaning out, and the gold band round its top.
    const foot = [56.4, 40.4, 0] as const;
    const brow = [58.6, 42.6, 13.4] as const;
    m.part('outer_wall', o.skin, (t) => {
      for (let i = 0; i < n; i++) face(t, foot, brow, i, true);
    });
    m.part('crown_band', o.band, (t) => {
      const lip = [59.2, 43.2, 13.6] as const;
      const top = [59.4, 43.4, 16.4] as const;
      const back = [58.1, 42.1, 16.4] as const;
      for (let i = 0; i < n; i++) {
        face(t, brow, lip, i, true);
        face(t, lip, top, i, true);
        face(t, top, back, i, true);
        face(t, TIERS[6]!, back, i);
      }
    });
    // The points: tall and short by turns, a ball on each.
    const point = (i: number, tall: number) => {
      const step = n / o.points;
      const c = (i + 0.5) * step;
      const [a, b] = [on(59.3, 43.3, 16.4, c - step * 0.46), on(59.3, 43.3, 16.4, c + step * 0.46)];
      const [d, e] = [on(58.2, 42.2, 16.4, c - step * 0.46), on(58.2, 42.2, 16.4, c + step * 0.46)];
      const tip = on(60, 44, 16.4, c);
      return { a, b, d, e, tip: [tip[0], tip[1] + tall, tip[2]] as V3 };
    };
    const height = (i: number) => (i % 2 ? o.h * 0.6 : o.h);
    m.part('crown_point', o.band, (t) => {
      for (let i = 0; i < o.points; i++) {
        const { a, b, d, e, tip } = point(i, height(i));
        tri(t, b, a, tip);
        tri(t, d, e, tip);
        tri(t, a, d, tip);
        tri(t, e, b, tip);
        quad(t, a, b, e, d);
      }
    });
    [o.a, o.b].forEach((skin, odd) =>
      stays(m, 'crown_ball', skin, (t) => {
        for (let i = 0; i < o.points; i++) {
          if (((i >> 1) % 2 === 0) !== (odd === 0)) continue;
          const { tip } = point(i, height(i));
          const r = (i % 2 ? 0.8 : 1.15) * k + 0.05;
          ball(t, [tip[0], tip[1] + r * 0.6, tip[2]], [r, r, r], 6, 4);
        }
      }),
    );
    // Round the foot of the wall an arch to every other flat, lit at night; above the others a jewel.
    /** A flat shape on the wall: middle at flat `i`, [along, up] in metres of the great size. */
    const onSide = (t: Tris, i: number, line: readonly P2[], by: number) => {
      const [p, q] = [on(foot[0], foot[1], 0, i), on(foot[0], foot[1], 0, i + 1)];
      const [u, v] = [on(brow[0], brow[1], brow[2], i), on(brow[0], brow[1], brow[2], i + 1)];
      const wide = hypot(q[0] - p[0], q[2] - p[2]) / k;
      const [low, high] = [mix(p, q, 0.5), mix(u, v, 0.5)];
      const side = unit([q[0] - p[0], 0, q[2] - p[2]]);
      const out = unit(cross([high[0] - low[0], high[1] - low[1], high[2] - low[2]], side));
      const s = out[0] * low[0] + out[2] * low[2] > 0 ? 1 : -1;
      cap(
        t,
        line.map(([a, y]): V3 => add(add(mix(low, high, y / brow[2]), side, a * wide * k), out, s * by * k)),
        [out[0] * s, out[1] * s, out[2] * s],
      );
    };
    const arch = (x: number, h: number): P2[] => [
      [-x, 0],
      [x, 0],
      ...Array.from({ length: 5 }, (_, i): P2 => {
        const [c, s] = cosSin(i / 2);
        return [c * x, h + s * h * 0.42];
      }),
    ];
    near(m, () => {
      m.part('window_surround', 'trim', (t) => {
        for (let i = 0; i < n; i += 2) onSide(t, i, arch(0.42, 6.4), 0.06);
      });
      stays(m, 'jewel_mount', o.band, (t) => {
        for (let i = 1; i < n; i += 2)
          onSide(
            t,
            i,
            [
              [0, 5.2],
              [0.3, 8],
              [0, 10.8],
              [-0.3, 8],
            ],
            0.06,
          );
      });
    });
    m.part('lobby_glass', 'shop_glass', (t) => {
      for (let i = 0; i < n; i += 2) onSide(t, i, arch(0.32, 5.7), 0.12);
    });
    ([o.a, o.b, 'door'] as const).forEach((skin, c) =>
      stays(m, 'jewel', skin, (t) => {
        for (let i = 1; i < n; i += 2)
          if ((i >> 1) % 3 === c)
            onSide(
              t,
              i,
              [
                [0, 6],
                [0.21, 8],
                [0, 10],
                [-0.21, 8],
              ],
              0.14,
            );
      }),
    );
  },
});

/** A football pitch in mown stripes with its lines painted on. */
export const pitch = piece({
  id: 'move_pitch',
  name: 'Football pitch',
  shelf: 'garden',
  sits: 'ground',
  params: {
    w: size('Length', 64, 12, 120),
    d: size('Width', 42, 8, 80),
    n: count('Stripes', 8, 1, 16),
    up: size('Height', 0.2, 0.05, 1, 0.05),
  },
  build(o, m) {
    const [x, z] = [o.w / 2, o.d / 2];
    const step = o.w / o.n;
    (['grass', 'hedge'] as const).forEach((of, odd) =>
      m.part('pitch', of, (t) => {
        for (let i = odd; i < o.n; i += 2) box(t, -x + i * step, -x + (i + 1) * step, 0, o.up, -z, z, ['y-']);
      }),
    );
    const y = o.up + 0.02;
    const e = Math.min(Math.max(0.1, o.w * 0.004), z * 0.04);
    m.part('pitch_marking', 'trim', (t) => {
      const line = (x0: number, x1: number, z0: number, z1: number) =>
        quad(t, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]);
      const [a, b] = [x * 0.94, z * 0.94];
      for (const s of [-1, 1]) {
        line(-a, a, s * b - e, s * b + e);
        line(s * a - e, s * a + e, -b, b);
        const [q, w] = [a * 0.68, b * 0.55];
        line(s * q - e, s * q + e, -w, w);
        for (const f of [-1, 1]) line(Math.min(s * q, s * a), Math.max(s * q, s * a), f * w - e, f * w + e);
      }
      line(-e, e, -b, b);
      const round = Math.min(z * 0.36, x * 0.5);
      const c = ngon(16, round + e);
      const i = ngon(16, round - e);
      for (let k = 0; k < 16; k++) {
        const j = (k + 1) % 16;
        const [a, b, d, e] = [c[k]!, c[j]!, i[j]!, i[k]!].map(([u, v]): V3 => [u, y, v]) as [V3, V3, V3, V3];
        cap(t, [a, b, d, e], [0, 1, 0]);
      }
    });
  },
});

/** A floodlight on its mast, a star-bright panel of lamps leaning over whatever is before it (−z). */
export const floodlight = piece({
  id: 'move_floodlight',
  name: 'Floodlight',
  shelf: 'industry',
  sits: 'ground',
  params: {
    h: size('Height', 33, 4, 50),
    skin: pick('Mast', COLOUR, 'accent'),
    head: pick('Head', COLOUR, 'trim'),
    lamp: pick('Lamps', COLOUR, 'sign'),
  },
  build(o, m) {
    const s = o.h / 33;
    const at = (x: number, y: number, z: number): V3 => [x * s, y * s, z * s];
    m.in('floodlight', () => {
      m.part('floodlight_mast', o.skin, (t) => rod(t, [0, 0, 0], at(0, 31, 0), 1.05 * s, 6, 0.6 * s));
      m.part('floodlight_head', o.head, (t) =>
        rod(t, at(0, 31.7, 0.3), at(0, 31.3, -1.5), 2.9 * s, 10, 2.9 * s),
      );
      m.part('floodlight_lamps', o.lamp, (t) => {
        for (const [x, y] of [
          [0, 1.35],
          [-1.3, 0.35],
          [1.3, 0.35],
          [-0.85, -1.2],
          [0.85, -1.2],
        ] as const)
          rod(t, at(x, 31.35 + y, -1.2), at(x, 31.25 + y, -1.85), 0.62 * s, 6);
      });
    });
  },
});
