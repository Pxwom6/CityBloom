import { TRI_FAR, TRI_NEAR, TRI_SKY } from '../../baked';
import { cos, hypot, sin } from '../../maths';
import {
  box,
  cap,
  lathe,
  loft,
  ngon,
  offset,
  plan,
  prismY,
  prismZ,
  quad,
  rect,
  softRect,
  type P2,
  type Tris,
  type V3,
} from '../geometry';
import { hoop } from '../drawing';
import { count, pick, piece, size, yes, type Maker } from '../piece';

/**
 * What the zoo needed (docs/plans/zoo.md): enclosures to look into rather than bars to look through, and in them rocks,
 * pools' beaches, dens, trees to sit in and very large toys. Each is a closed solid that may stand anywhere, so they
 * will do for any other garden too.
 */

const COLOUR = ['accent', 'awning', 'sign', 'trim', 'wood', 'metal', 'door'] as const;
const STONE = ['wall_alt', 'trim', 'accent', 'wood', 'metal', 'wall', 'sign'] as const;
const TURN = Math.PI * 2;

const near = (m: Maker, make: () => void): void => (m.levels ? m.only(TRI_NEAR | TRI_FAR, make) : make());
const afar = (m: Maker, make: () => void): void => m.only(TRI_SKY, make, true);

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
/** A number from 0 to 1 for a place in a list: the same every time. */
const throwOf = (k: number, look: number): number => {
  const v = sin(k * 12.9898 + look * 78.233) * 437.585;
  return v - Math.floor(v);
};

/** Points round a line, anticlockwise seen from where it goes. */
function about(at: V3, along: V3, r: number, n: number): V3[] {
  const u = unit(cross(along, Math.abs(along[1]) < 0.9 ? [0, 1, 0] : [0, 0, 1]));
  const v = cross(along, u);
  return Array.from({ length: n }, (_, i) => {
    const a = ((i + 0.5) * TURN) / n;
    return add(add(at, u, cos(a) * r), v, sin(a) * r);
  });
}
/** A bar from one point to another, closed at both ends. */
function rod(t: Tris, a: V3, b: V3, r: number, n = 4, to = r): void {
  const d = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
  const [p, q] = [about(a, d, r, n), about(b, d, to, n)];
  loft(t, [p, q]);
  cap(t, p, [-d[0], -d[1], -d[2]]);
  cap(t, q, d);
}
/** A leaf: pointed at both ends, ridged on its upper side. */
function leaf(t: Tris, a: V3, b: V3, wide: number, thick: number, lift = 0): void {
  const d = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
  const side = unit(cross(d, Math.abs(d[1]) < 0.95 ? [0, 1, 0] : [0, 0, -1]));
  const up = unit(cross(side, d));
  const m = add([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], up, lift);
  loft(t, [[a], [add(m, side, -wide), add(m, up, thick), add(m, side, wide), add(m, up, -thick * 0.4)], [b]]);
}
/** A ball, squashed or not. */
function ball(t: Tris, [x, y, z]: V3, r: number, h: number, n = 8, rings = 4): void {
  const s: Tris = [];
  lathe(
    s,
    Array.from({ length: rings + 1 }, (_, k): P2 => {
      const a = (k * Math.PI) / rings;
      return [k % rings ? sin(a) * r : 0, -cos(a) * h];
    }),
    n,
  );
  for (let i = 0; i < s.length; i += 3) t.push(s[i]! + x, s[i + 1]! + y, s[i + 2]! + z);
}

/** An enclosure's edge: a low wall to lean on, with posts and two rails above it. */
export const zooFence = piece({
  id: 'zoo_fence',
  name: 'Enclosure fence',
  shelf: 'garden',
  sits: 'ground',
  params: {
    w: size('Width', 28, 6, 48),
    d: size('Depth', 28, 6, 48),
    h: size('Height', 1.25, 0.75, 3),
    apart: size('Posts apart', 4, 1.5, 8),
    wall: pick('Wall', ['wall_alt', 'trim', 'paving', 'wood', 'accent'], 'wall_alt'),
    skin: pick('Posts and rails', ['wood', 'trim', 'metal', 'accent', 'sign'], 'wood'),
  },
  build(o, m) {
    const thick = 0.4;
    const low = Math.min(0.5, o.h * 0.42);
    const ring = (by: number, y: number): V3[] =>
      plan(offset(rect(o.w, o.d), -by)).map(([x, z]): V3 => [x, y, z]);
    m.part('low_wall', o.wall, (t) => loft(t, [ring(0, 0), ring(0, low), ring(thick, low), ring(thick, 0)]));
    const e = 0.11;
    m.part('fence_post', o.skin, (t) => {
      const posts = (n: number, at: (u: number) => P2) => {
        for (let i = 0; i < n; i++) {
          const [x, z] = at(i / n);
          box(t, x - e, x + e, low, o.h, z - e, z + e, ['y-']);
        }
      };
      const [x, z] = [o.w / 2 - thick / 2, o.d / 2 - thick / 2];
      const [nx, nz] = [o.w, o.d].map((l) => Math.max(1, Math.round((l - thick) / o.apart))) as [
        number,
        number,
      ];
      posts(nx, (u) => [-x + 2 * x * u, -z]);
      posts(nx, (u) => [x - 2 * x * u, z]);
      posts(nz, (u) => [x, -z + 2 * z * u]);
      posts(nz, (u) => [-x, z - 2 * z * u]);
    });
    m.part('fence_rail', o.skin, (t) => {
      for (const y of [o.h - 0.16, (low + o.h) / 2 - 0.06]) {
        const [a, b] = [thick / 2 - 0.06, thick / 2 + 0.06];
        loft(t, [ring(b, y), ring(a, y), ring(a, y + 0.12), ring(b, y + 0.12), ring(b, y)]);
      }
    });
  },
});

/** A board with a paw print on it. */
export const zooSign = piece({
  id: 'zoo_sign',
  name: 'Paw sign',
  shelf: 'garden',
  sits: 'ground',
  params: {
    s: size('Size', 2, 1, 8),
    skin: pick('Board', COLOUR, 'sign'),
    paw: pick('Paw', COLOUR, 'door'),
    post: pick('Posts', ['wood', 'trim', 'metal'], 'wood'),
  },
  build(o, m) {
    const s = o.s / 2;
    const y0 = o.s * 0.45;
    m.part('sign_post', o.post, (t) => {
      for (const x of [-s * 0.7, s * 0.7])
        box(t, x - s * 0.09, x + s * 0.09, 0, y0 + s, 0.02, s * 0.2, ['y-']);
    });
    m.part('paw_board', o.skin, (t) =>
      prismZ(
        t,
        softRect(o.s, o.s * 0.86, s * 0.45, 2).map(([x, z]): P2 => [x, z + y0 + s * 0.86]),
        -s * 0.12,
        0.02,
      ),
    );
    m.part('paw', o.paw, (t) => {
      const blob = (x: number, y: number, rx: number, ry: number) =>
        cap(
          t,
          ngon(7, 1).map(
            ([u, v]): V3 =>
              [x * s, y0 + s * (0.86 + y) + v * ry * s, -s * 0.12 - 0.03].map((c, k) =>
                k ? c : c + u * rx * s,
              ) as V3,
          ),
          [0, 0, -1],
        );
      blob(0, -0.2, 0.36, 0.28);
      for (const [x, y] of [
        [-0.5, 0.12],
        [-0.18, 0.36],
        [0.18, 0.36],
        [0.5, 0.12],
      ] as const)
        blob(x, y, 0.14, 0.18);
    });
  },
});

/** A boulder, lumpy and no two alike, with snow or moss on it if it likes. */
export const zooRock = piece({
  id: 'zoo_rock',
  name: 'Boulder',
  shelf: 'garden',
  sits: 'ground',
  params: {
    r: size('Radius', 2, 0.5, 10),
    h: size('Height', 2, 0.25, 12),
    flat: size('Flat on top', 0.5, 0.1, 0.9, 0.1),
    look: count('Look', 1, 1, 9),
    skin: pick('Colour', STONE, 'wall_alt'),
    top: pick('On top', ['none', 'trim', 'hedge', 'accent'], 'none'),
  },
  build(o, m) {
    const n = 8;
    const ring = (k: number, y: number, r: number, by = 0): V3[] =>
      plan(
        Array.from({ length: n }, (_, i): P2 => {
          const a = ((i + 0.35 * throwOf(k * 11 + i, o.look)) * TURN) / n;
          const q = r * o.r * (0.86 + 0.28 * throwOf(i * 3 + k, o.look + 5)) + by;
          return [cos(a) * q, sin(a) * q];
        }),
      ).map(([x, z]): V3 => [x, y * o.h + by, z]);
    const lie = (1 + o.flat) / 2;
    m.part('rock', o.skin, (t) => {
      const rings = [ring(0, 0, 1), ring(1, 0.42, 0.98), ring(2, 0.82, lie), ring(3, 1, o.flat)];
      loft(t, rings);
      cap(t, rings[3]!, [0, 1, 0]);
    });
    if (o.top !== 'none')
      m.part('rock_top', o.top, (t) => {
        const by = Math.min(0.12, o.h * 0.06);
        const rings = [ring(2, 0.82, lie), ring(2, 0.82, lie, by), ring(3, 1, o.flat, by)];
        loft(t, rings);
        cap(t, rings[2]!, [0, 1, 0]);
      });
  },
});

/** A patch of sand, snow, grass or water with a wavy edge, and an island if it is thick enough. */
export const zooPatch = piece({
  id: 'zoo_patch',
  name: 'Patch of ground',
  shelf: 'garden',
  sits: 'ground',
  params: {
    w: size('Width', 8, 1, 48),
    d: size('Depth', 8, 1, 48),
    h: size('Height', 0.1, 0.05, 3, 0.05),
    wavy: size('Wavy', 0.1, 0, 0.3, 0.05),
    sides: count('Sides', 14, 6, 24),
    look: count('Look', 1, 1, 9),
    square: yes('Square', false),
    skin: pick(
      'What of',
      ['accent', 'trim', 'grass', 'hedge', 'paving', 'wall_alt', 'sign', 'wood', 'awning'],
      'accent',
    ),
  },
  build(o, m) {
    const edge = (by: number, y: number): V3[] =>
      plan(
        o.square
          ? rect(o.w - 2 * by, o.d - 2 * by)
          : Array.from({ length: o.sides }, (_, i): P2 => {
              const a = ((i + 0.5) * TURN) / o.sides;
              const k = 1 + o.wavy * (0.6 * cos(3 * a + o.look) + 0.4 * sin(2 * a + 2 * o.look));
              return [cos(a) * ((o.w / 2) * k - by), sin(a) * ((o.d / 2) * k - by)];
            }),
      ).map(([x, z]): V3 => [x, y, z]);
    m.part(o.skin === 'grass' ? 'lawn' : 'patch', o.skin, (t) => {
      const top = edge(Math.min(o.h * 0.8, Math.min(o.w, o.d) * 0.12), o.h);
      loft(t, [edge(0, 0), top]);
      cap(t, top, [0, 1, 0]);
    });
  },
});

/** A round house with a way in at the front: an igloo, or with plates on it a turtle's shell. */
export const zooDome = piece({
  id: 'zoo_dome',
  name: 'Igloo',
  shelf: 'garden',
  sits: 'ground',
  params: {
    r: size('Radius', 3, 1, 9),
    h: size('Height', 2.5, 1, 9),
    skin: pick('Colour', ['trim', 'hedge', 'accent', 'awning', 'sign', 'wood', 'wall_alt'], 'trim'),
    plates: pick('Plates on it', ['none', 'accent', 'hedge', 'sign', 'trim', 'wood', 'wall_alt'], 'none'),
    mouth: pick('Way in', ['same', 'trim', 'sign', 'wood', 'accent', 'hedge'], 'same'),
  },
  build(o, m) {
    const { r, h } = o;
    const at = (a: number, up: number, k = 1): V3 => [
      cos(a) * cos(up) * r * k,
      Math.max(0, sin(up) * h * k),
      sin(a) * cos(up) * r * k,
    ];
    m.part('dome', o.skin, (t) =>
      lathe(
        t,
        [
          [r, 0],
          [r * 0.95, h * 0.34],
          [r * 0.72, h * 0.7],
          [r * 0.36, h * 0.93],
          [0, h],
        ],
        12,
      ),
    );
    if (o.plates !== 'none')
      m.part('dome_plate', o.plates, (t) => {
        const plate = (a: number, up: number, s: number) => {
          const mid = at(a, up, 1.0);
          const n = unit([mid[0] / (r * r), mid[1] / (h * h), mid[2] / (r * r)]);
          const e = Math.min(r, h) * 0.05;
          // (Set into the dome, or its corners would stand clear of the curve.)
          const [low, top] = [about(add(mid, n, -s * 0.5), n, s * 1.1, 6), about(add(mid, n, e), n, s, 6)];
          loft(t, [low, top]);
          cap(t, low, [-n[0], -n[1], -n[2]]);
          cap(t, top, n);
        };
        const s = Math.min(r, h) * 0.32;
        plate(0, Math.PI / 2, s);
        for (let i = 0; i < 6; i++) plate((i / 6) * TURN + 0.2, 0.62, s);
      });
    // The way in: a short round tunnel, dark inside.
    const [w, z0, z1] = [r * 0.34, -r * 1.25, -r * 0.6];
    const arch = (k: number): P2[] => [
      [-w * k, 0],
      ...[1, 0.72, 0.5, 0.28, 0].map((q): P2 => [
        -cos(Math.PI * (1 - q)) * w * k * -1,
        w * 0.55 + sin(Math.PI * q) * w * k,
      ]),
      [w * k, 0],
    ];
    m.part('dome_porch', o.mouth === 'same' ? o.skin : o.mouth, (t) => prismZ(t, arch(1.32), z0, z1));
    m.part('dome_door', 'door', (t) =>
      cap(
        t,
        arch(0.98).map(([x, y]): V3 => [x, y, z0 - 0.04]),
        [0, 0, -1],
      ),
    );
  },
});

/** A ball to push about, in three colours. */
export const zooBeachball = piece({
  id: 'zoo_beachball',
  name: 'Giant beach ball',
  shelf: 'garden',
  sits: 'ground',
  params: {
    r: size('Radius', 1.5, 0.5, 8),
    a: pick('Colour', COLOUR, 'awning'),
    b: pick('And', COLOUR, 'trim'),
    c: pick('And', COLOUR, 'sign'),
  },
  build(o, m) {
    const n = 12;
    const rings = 6;
    const at = (i: number, k: number): V3 => {
      const [a, b] = [(i * TURN) / n, (k * Math.PI) / rings];
      const q = k % rings ? sin(b) * o.r : 0;
      // (Leaning, as a ball that has just stopped does.)
      const [x, y, z] = [cos(a) * q, -cos(b) * o.r, sin(a) * q];
      return [x * 0.86 + y * 0.5, y * 0.86 - x * 0.5 + o.r, z];
    };
    ([o.a, o.b, o.c] as const).forEach((skin, c) =>
      m.part(`ball_${'abc'[c]}`, skin, (t) => {
        for (let i = 0; i < n; i++)
          if (Math.floor(i / 2) % 3 === c)
            for (let k = 0; k < rings; k++) quad(t, at(i + 1, k), at(i, k), at(i, k + 1), at(i + 1, k + 1));
      }),
    );
  },
});

/** A cardboard box, as big as a car: no lion can walk past one. */
export const zooBox = piece({
  id: 'zoo_box',
  name: 'Giant cardboard box',
  shelf: 'garden',
  sits: 'ground',
  params: {
    w: size('Width', 4, 1, 14),
    d: size('Depth', 3, 1, 14),
    h: size('Height', 2.5, 0.75, 10),
    skin: pick('Colour', ['wood', 'accent', 'wall_alt', 'trim', 'sign'], 'wood'),
    tape: pick('Tape', ['none', 'trim', 'sign', 'awning'], 'trim'),
    hole: yes('A way in', true),
  },
  build(o, m) {
    const [x, z] = [o.w / 2, o.d / 2];
    const e = Math.min(0.12, o.w * 0.06);
    const ring = (by: number, y: number): V3[] =>
      rect(o.w - 2 * by, o.d - 2 * by).map(([a, b]): V3 => [a, y, b]);
    m.part('box', o.skin, (t) => {
      loft(t, [ring(0, 0), ring(0, o.h), ring(e, o.h), ring(e, o.h * 0.35)]);
      cap(t, ring(e, o.h * 0.35), [0, 1, 0]);
    });
    // Its flaps, thrown open.
    m.part('box_flap', o.skin, (t) => {
      const l = Math.min(o.w, o.d) * 0.42;
      const flap = (a: P2, b: P2, out: P2) => {
        const [dx, dz] = [out[0] * l, out[1] * l];
        const top = (p: P2, k: number): V3 => [p[0] + dx * k, o.h - k * l * 0.35, p[1] + dz * k];
        const f = [top(a, 0), top(b, 0), top(b, 1), top(a, 1)];
        const low = f.map((p): V3 => [p[0], p[1] - 0.09, p[2]]);
        cap(t, f, [0, 1, 0]);
        cap(t, low, [0, -1, 0]);
        loft(
          t,
          [plan(low.map((p): P2 => [p[0], p[2]])), plan(f.map((p): P2 => [p[0], p[2]]))].map((r, k) =>
            r.map(([u, v]): V3 => {
              const p = (k ? f : low).find((q) => Math.abs(q[0] - u) < 1e-9 && Math.abs(q[2] - v) < 1e-9)!;
              return [u, p[1], v];
            }),
          ),
        );
      };
      flap([-x, -z], [x, -z], [0, -1]);
      flap([-x, z], [x, z], [0, 1]);
      flap([-x, -z], [-x, z], [-1, 0]);
      flap([x, -z], [x, z], [1, 0]);
    });
    if (o.tape !== 'none')
      m.part('tape', o.tape, (t) => {
        const q = o.w * 0.09;
        for (const [zz, n] of [
          [-z - 0.03, -1],
          [z + 0.03, 1],
        ] as const)
          cap(
            t,
            (o.hole && n < 0
              ? [
                  [-x * 0.95, o.h * 0.82],
                  [x * 0.95, o.h * 0.82],
                  [x * 0.95, o.h * 0.92],
                  [-x * 0.95, o.h * 0.92],
                ]
              : [
                  [-q, 0.02],
                  [q, 0.02],
                  [q, o.h * 0.98],
                  [-q, o.h * 0.98],
                ]
            ).map(([a, b]): V3 => [a!, b!, zz]),
            [0, 0, n],
          );
      });
    if (o.hole)
      m.part('box_door', 'door', (t) =>
        cap(
          t,
          [
            [-x * 0.42, 0.02],
            [-x * 0.42, o.h * 0.5],
            [-x * 0.2, o.h * 0.72],
            [x * 0.2, o.h * 0.72],
            [x * 0.42, o.h * 0.5],
            [x * 0.42, 0.02],
          ].map(([a, b]): V3 => [a!, b!, -z - 0.04]),
          [0, 0, -1],
        ),
      );
  },
});

/** A ball of wool with its end trailing. */
export const zooWool = piece({
  id: 'zoo_wool',
  name: 'Giant ball of wool',
  shelf: 'garden',
  sits: 'ground',
  params: {
    r: size('Radius', 1.25, 0.5, 6),
    skin: pick('Colour', COLOUR, 'awning'),
    line: pick('Thread', COLOUR, 'accent'),
  },
  build(o, m) {
    const { r } = o;
    m.part('ball', o.skin, (t) => ball(t, [0, r, 0], r, r, 10, 6));
    m.part('thread', o.line, (t) => {
      // Rounds of thread about it, each its own way.
      for (const [axis, w] of [
        [[0.2, 1, 0.1], 0.12],
        [[1, 0.35, 0.3], 0.1],
        [[-0.4, 0.5, 1], 0.12],
      ] as [V3, number][]) {
        const d = unit(axis);
        const rim = (k: number, q: number) =>
          about([d[0] * k * r, r + d[1] * k * r, d[2] * k * r], d, r * q, 12);
        loft(t, [rim(-w, 0.96), rim(0, 1.07), rim(w, 0.96), rim(-w, 0.96)]);
      }
    });
    m.part('loose_end', o.skin, (t) => {
      const way: P2[] = [
        [r * 0.3, -r * 0.6],
        [r * 1.1, -r * 1.2],
        [r * 1.9, -r * 0.8],
        [r * 2.5, -r * 1.3],
        [r * 3.1, -r * 1.1],
      ];
      const e = r * 0.08;
      for (let i = 0; i + 1 < way.length; i++) {
        const [a, b] = [way[i]!, way[i + 1]!];
        rod(t, [a[0], e, a[1]], [b[0], e, b[1]], e, 4);
      }
    });
  },
});

/** Posts, platforms, rungs in every colour and a rope between: a climbing frame. */
export const zooClimb = piece({
  id: 'zoo_climb',
  name: 'Climbing frame',
  shelf: 'garden',
  sits: 'ground',
  params: {
    w: size('Width', 6, 3, 16),
    d: size('Depth', 3, 1.5, 10),
    h: size('Height', 6, 2.5, 14),
    decks: count('Platforms', 2, 1, 4),
    posts: pick('Posts', ['wood', 'trim', 'metal', 'accent'], 'wood'),
    a: pick('Rungs', COLOUR, 'awning'),
    b: pick('And', COLOUR, 'sign'),
    deck: pick('Platforms’ colour', COLOUR, 'accent'),
  },
  build(o, m) {
    const [x, z, e] = [o.w / 2, o.d / 2, 0.16];
    // (What it is from far off: thin posts and rails would be left out.)
    const frame = () => {
      m.part('climb_post', o.posts, (t) => {
        for (const s of [-1, 1])
          for (const q of [-1, 1]) box(t, s * x - e, s * x + e, 0, o.h, q * z - e, q * z + e, ['y-']);
      });
      m.part('climb_bar', o.a, (t) => {
        for (const q of [-1, 1]) box(t, -x - 0.3, x + 0.3, o.h, o.h + 0.22, q * z - e, q * z + e);
      });
    };
    near(m, frame);
    afar(m, frame);
    // The decks go up like stairs, from one side to the other.
    m.part('climb_deck', o.deck, (t) => {
      const wide = o.w * (o.decks > 1 ? 0.46 : 0.8);
      for (let k = 0; k < o.decks; k++) {
        const s = o.decks === 1 ? 0 : k % 2 ? 1 : -1;
        const y = (o.h * (k + 0.8)) / (o.decks + 0.6);
        const cx = s * (x - wide / 2);
        box(t, cx - wide / 2 - 0.2, cx + wide / 2 + 0.2, y - 0.2, y, -z - 0.25, z + 0.25);
      }
    });
    // Rungs across both ends.
    ([o.a, o.b] as const).forEach((skin, k) =>
      m.part('climb_rung', skin, (t) => {
        const n = Math.max(3, Math.round(o.h / 0.8));
        for (let i = 1; i < n; i++)
          if (i % 2 === k)
            for (const s of [-1, 1]) {
              const y = (i * o.h) / n;
              box(t, s * x - 0.08, s * x + 0.08, y - 0.08, y + 0.08, -z + e, z - e, ['z-', 'z+']);
            }
      }),
    );
  },
});

/** A tyre on ropes from a frame. It swings, a little, by itself. */
export const zooSwing = piece({
  id: 'zoo_swing',
  name: 'Tyre swing',
  shelf: 'garden',
  sits: 'ground',
  params: {
    w: size('Width', 4, 2, 12),
    h: size('Height', 4, 2, 12),
    skin: pick('Frame', ['wood', 'trim', 'metal', 'accent', 'sign', 'awning'], 'wood'),
    tyre: pick('Tyre', ['door', 'metal', 'accent', 'awning'], 'door'),
    rope: pick('Rope', ['trim', 'wood', 'sign'], 'trim'),
  },
  build(o, m) {
    const [x, r] = [o.w / 2, Math.max(0.12, o.h * 0.035)];
    const frame = () => {
      m.part('swing_frame', o.skin, (t) => {
        for (const s of [-1, 1])
          for (const q of [-1, 1]) rod(t, [s * x * 1.12, 0, q * o.h * 0.22], [s * x, o.h, 0], r, 5);
        rod(t, [-x - 0.3, o.h, 0], [x + 0.3, o.h, 0], r * 1.1, 6);
      });
    };
    near(m, frame);
    afar(m, frame);
    const R = Math.min(o.w * 0.28, o.h * 0.26);
    const y = Math.max(R + 0.2, o.h * 0.4);
    m.turn({ at: [0, o.h, 0], axis: [1, 0, 0], by: 'wind', rate: 14, swing: 0.16 }, () => {
      m.part('swing_rope', o.rope, (t) => {
        for (const s of [-1, 1])
          rod(t, [s * R * 0.5, o.h - 0.05, 0], [s * R * 0.62, y + R * 0.66, 0], Math.max(0.05, r * 0.4), 4);
      });
      m.part('swing_tyre', o.tyre, (t) => hoop(t, [0, y], R, R * 0.55, -R * 0.3, R * 0.3, 10));
    });
  },
});

/** A gum tree: a pale smooth trunk that forks, seats in the forks, and grey-green heads. */
export const zooGum = piece({
  id: 'zoo_gum',
  name: 'Gum tree',
  shelf: 'garden',
  sits: 'ground',
  params: {
    h: size('Height', 9, 3, 20),
    arms: count('Branches', 3, 2, 5),
    seats: count('Seats', 0, 0, 5),
    look: count('Look', 1, 1, 9),
    trunk: pick('Trunk', ['trim', 'wood', 'wall_alt', 'accent'], 'trim'),
    seat: pick('Seats’ colour', ['wood', 'accent', 'awning', 'sign'], 'wood'),
  },
  build(o, m) {
    const { h } = o;
    const r = h * 0.045;
    const fork: V3 = [0, h * 0.34, 0];
    const arm = (k: number) => {
      const a = ((k + 0.15 * throwOf(k, o.look)) * TURN) / o.arms + o.look;
      const out = h * 0.27;
      const seat: V3 = [cos(a) * out * 0.62, h * (0.5 + 0.06 * (k % 3)), sin(a) * out * 0.62];
      const tip: V3 = [cos(a) * out, h * (0.74 + 0.05 * throwOf(k, o.look + 2)), sin(a) * out];
      return { seat, tip };
    };
    const tree = (plain: boolean) => {
      const [n, sides, rings] = plain ? [3, 5, 3] : [5, 7, 4];
      m.part('gum_trunk', o.trunk, (t) => {
        rod(t, [0, 0, 0], add(fork, [0, r * 0.5, 0]), r * 1.5, n + 1, r * 1.1);
        for (let k = 0; k < o.arms; k++) {
          const { seat, tip } = arm(k);
          rod(t, fork, seat, r * 0.95, n, r * 0.75);
          rod(t, add(seat, [0, -r * 0.4, 0]), tip, r * 0.72, n, r * 0.5);
        }
      });
      m.part('gum_leaves', 'hedge', (t) => {
        for (let k = 0; k < o.arms; k++) {
          const { tip } = arm(k);
          const q = h * (0.17 + 0.04 * throwOf(k, o.look + 4));
          ball(t, add(tip, [0, h * 0.06, 0]), q, q * 0.66, sides, rings);
        }
        ball(t, [0, h * 0.9, 0], h * 0.17, h * 0.1, sides, rings);
      });
    };
    near(m, () => tree(false));
    afar(m, () => tree(true));
    if (o.seats)
      m.part('gum_seat', o.seat, (t) => {
        for (let k = 0; k < Math.min(o.seats, o.arms); k++) {
          const { seat } = arm(k);
          prismY(
            t,
            ngon(8, h * 0.11).map(([x, z]): P2 => [x + seat[0], z + seat[2]]),
            seat[1],
            seat[1] + 0.2,
          );
        }
      });
  },
});

/** A clump of bamboo. */
export const zooBamboo = piece({
  id: 'zoo_bamboo',
  name: 'Bamboo',
  shelf: 'garden',
  sits: 'ground',
  params: {
    n: count('Stalks', 8, 2, 16),
    h: size('Height', 5, 1.5, 14),
    r: size('Radius of the clump', 1.25, 0.25, 5),
    look: count('Look', 1, 1, 9),
    skin: pick('Stalks', ['accent', 'hedge', 'grass', 'sign'], 'accent'),
  },
  build(o, m) {
    const stalk = (k: number) => {
      const a = k * 2.4 + o.look;
      const q = o.r * Math.sqrt((k + 0.4) / o.n);
      const h = o.h * (0.72 + 0.28 * throwOf(k, o.look));
      const [x, z] = [cos(a) * q, sin(a) * q];
      const lean = 0.12 * o.h;
      return { foot: [x, 0, z] as V3, top: [x + cos(a) * lean, h, z + sin(a) * lean] as V3, a, h };
    };
    const e = Math.max(0.07, o.h * 0.017);
    const skin = o.skin === 'grass' ? 'hedge' : o.skin;
    near(m, () => {
      m.part('bamboo_stalk', skin, (t) => {
        for (let k = 0; k < o.n; k++) {
          const s = stalk(k);
          rod(t, s.foot, s.top, e, 4, e * 0.7);
        }
      });
      m.part('bamboo_leaf', 'hedge', (t) => {
        for (let k = 0; k < o.n; k++) {
          const s = stalk(k);
          for (let j = 0; j < 3; j++) {
            const a = s.a + j * 2.1;
            const f = 1 - j * 0.17;
            const at: V3 = [
              s.foot[0] + (s.top[0] - s.foot[0]) * f,
              s.h * f,
              s.foot[2] + (s.top[2] - s.foot[2]) * f,
            ];
            const l = o.h * 0.19;
            leaf(
              t,
              at,
              [at[0] + cos(a) * l, at[1] - l * 0.25, at[2] + sin(a) * l],
              l * 0.17,
              l * 0.08,
              l * 0.18,
            );
          }
        }
      });
    });
    afar(m, () =>
      m.part('bamboo_far', 'hedge', (t) =>
        lathe(
          t,
          [
            [o.r * 0.7, 0],
            [o.r + o.h * 0.1, o.h * 0.62],
            [0, o.h * 0.95],
          ],
          6,
        ),
      ),
    );
  },
});

/** A termites' tower and its little ones: lumps of red earth as tall as a person, or a house. */
export const zooMound = piece({
  id: 'zoo_mound',
  name: 'Termite mound',
  shelf: 'garden',
  sits: 'ground',
  params: {
    h: size('Height', 3, 0.75, 12),
    r: size('Radius', 1.25, 0.5, 6),
    n: count('Towers', 3, 1, 6),
    look: count('Look', 1, 1, 9),
    skin: pick('Colour', ['accent', 'wood', 'wall_alt', 'awning', 'sign'], 'accent'),
  },
  build(o, m) {
    m.part('mound', o.skin, (t) => {
      for (let k = 0; k < o.n; k++) {
        const s = k ? 0.42 + 0.3 * throwOf(k, o.look) : 1;
        const a = k * 2.3 + o.look;
        const q = k ? o.r * 1.05 : 0;
        const [x, z] = [cos(a) * q, sin(a) * q];
        const [r, h] = [o.r * (k ? 0.6 : 1), o.h * s];
        lathe(
          t,
          [
            [0, 0],
            [r, 0],
            [r * 0.8, h * 0.3],
            [r * 0.62, h * 0.42],
            [r * 0.55, h * 0.7],
            [r * 0.3, h * 0.82],
            [0, h],
          ],
          7,
          x,
          z,
          0.2 * k,
        );
      }
    });
  },
});

/** A hollow log to go through. */
export const zooLog = piece({
  id: 'zoo_log',
  name: 'Hollow log',
  shelf: 'garden',
  sits: 'ground',
  params: {
    l: size('Length', 4, 1, 14),
    r: size('Radius', 0.75, 0.25, 3),
    skin: pick('Bark', ['wood', 'accent', 'trim', 'wall_alt'], 'wood'),
    ends: pick('Cut ends', ['sign', 'trim', 'wall_alt', 'accent'], 'trim'),
  },
  build(o, m) {
    const n = 8;
    const x = o.l / 2;
    const y = o.r * 0.92;
    const ring = (at: number, r: number) => about([at, y, 0], [1, 0, 0], r, n);
    m.part('log', o.skin, (t) => {
      loft(t, [ring(-x, o.r), ring(x, o.r)]);
      // A stump of a branch.
      rod(t, [x * 0.35, y + o.r * 0.6, 0], [x * 0.5, y + o.r * 1.75, 0], o.r * 0.24, 5);
    });
    m.part('log_end', o.ends, (t) => {
      loft(t, [ring(x, o.r), ring(x, o.r * 0.7)]);
      loft(t, [ring(-x, o.r * 0.7), ring(-x, o.r)]);
    });
    m.part('log_door', 'door', (t) => {
      cap(t, ring(x - 0.06, o.r * 0.72), [1, 0, 0]);
      cap(t, ring(-x + 0.06, o.r * 0.72), [-1, 0, 0]);
    });
  },
});

/** Hay in a basket up a pole, as high as whoever eats it. */
export const zooFeeder = piece({
  id: 'zoo_feeder',
  name: 'Hay basket on a pole',
  shelf: 'garden',
  sits: 'ground',
  params: {
    h: size('Height', 5, 1, 12),
    r: size('Basket', 1, 0.5, 3),
    skin: pick('Pole', ['wood', 'trim', 'accent', 'awning', 'metal'], 'wood'),
    basket: pick('Basket’s colour', COLOUR, 'accent'),
    hay: pick('What’s in it', ['sign', 'hedge', 'accent', 'awning'], 'sign'),
  },
  build(o, m) {
    const { h, r } = o;
    const e = Math.max(0.1, h * 0.03);
    m.part('feeder_pole', o.skin, (t) => box(t, -e, e, 0, h - r * 0.7, -e, e, ['y-']));
    m.part('feeder_basket', o.basket, (t) =>
      lathe(
        t,
        [
          [0, h - r * 0.75],
          [r * 0.5, h - r * 0.75],
          [r, h],
          [0, h],
        ],
        8,
      ),
    );
    m.part('feeder_hay', o.hay, (t) => ball(t, [0, h, 0], r * 0.9, r * 0.5, 7, 4));
  },
});

/** A round wooden bath with a brass hoop, and oranges bobbing in it. */
export const zooTub = piece({
  id: 'zoo_tub',
  name: 'Hot tub',
  shelf: 'garden',
  sits: 'ground',
  params: {
    r: size('Radius', 3, 1, 9),
    h: size('Height', 1, 0.5, 3),
    n: count('Oranges', 5, 0, 12),
    skin: pick('Tub', ['wood', 'trim', 'wall_alt', 'accent'], 'wood'),
    hoop: pick('Hoop', ['sign', 'metal', 'trim', 'accent'], 'sign'),
    fruit: pick('Fruit', ['accent', 'awning', 'sign'], 'accent'),
  },
  build(o, m) {
    const { r, h } = o;
    const e = Math.max(0.25, r * 0.09);
    const n = 14;
    const ring = (q: number, y: number): V3[] => ngon(n, q).map(([x, z]): V3 => [x, y, z]);
    m.part('tub', o.skin, (t) => loft(t, [ring(r, 0), ring(r, h), ring(r - e, h), ring(r - e, 0)]));
    m.part('tub_hoop', o.hoop, (t) =>
      loft(t, [ring(r, h * 0.55), ring(r + 0.08, h * 0.58), ring(r + 0.08, h * 0.76), ring(r, h * 0.79)]),
    );
    m.part('tub_pond', 'water', (t) => cap(t, ring(r - e + 0.02, h * 0.82), [0, 1, 0]));
    if (o.n)
      m.part('fruit', o.fruit, (t) => {
        const s = Math.max(0.16, r * 0.075);
        for (let k = 0; k < o.n; k++) {
          const a = k * 2.4 + 0.6;
          const q = (r - e) * (0.35 + 0.45 * throwOf(k, 3));
          ball(t, [cos(a) * q, h * 0.82 + s * 0.35, sin(a) * q], s, s, 6, 4);
        }
      });
  },
});

/** The flat-topped tree of the savannah. */
export const zooAcacia = piece({
  id: 'zoo_acacia',
  name: 'Acacia',
  shelf: 'garden',
  sits: 'ground',
  params: {
    h: size('Height', 7, 2, 16),
    r: size('Radius of its top', 3.5, 1, 10),
    look: count('Look', 1, 1, 9),
    trunk: pick('Trunk', ['wood', 'trim', 'accent', 'wall_alt'], 'wood'),
  },
  build(o, m) {
    const { h, r } = o;
    const e = h * 0.035;
    const a = o.look * 1.7;
    const [x, z] = [cos(a), sin(a)];
    const knee: V3 = [x * h * 0.08, h * 0.45, z * h * 0.08];
    m.part('acacia_trunk', o.trunk, (t) => {
      rod(t, [0, 0, 0], knee, e * 1.4, 5, e * 1.1);
      rod(t, add(knee, [0, -e, 0]), [x * r * 0.35, h * 0.85, z * r * 0.35], e, 5, e * 0.7);
      rod(t, add(knee, [0, -e, 0]), [-x * r * 0.5, h * 0.72, -z * r * 0.5], e * 0.9, 5, e * 0.6);
    });
    m.part('acacia_top', 'hedge', (t) => {
      ball(t, [x * r * 0.3, h * 0.88, z * r * 0.3], r * 0.82, h * 0.1, 9, 4);
      ball(t, [-x * r * 0.5, h * 0.76, -z * r * 0.5], r * 0.55, h * 0.08, 8, 4);
    });
  },
});

/** A round-topped way in, dark inside: for a den, a barn, a very tall stable. */
export const zooDoorway = piece({
  id: 'zoo_doorway',
  name: 'Den doorway',
  shelf: 'doors',
  sits: 'wall',
  params: {
    w: size('Width', 2.5, 0.75, 8),
    h: size('Height', 3, 1, 12),
    rim: pick('Rim', ['trim', 'sign', 'accent', 'awning', 'wood', 'wall_alt'], 'trim'),
    out: size('Rim stands out', 0.25, 0.1, 1, 0.05),
  },
  build(o, m) {
    const arch = (by: number): P2[] => {
      const [x, y] = [o.w / 2 + by, o.h - o.w / 2];
      const spring = Math.max(0.2, y);
      const rise = o.h - spring + by;
      return [
        [-x, 0],
        ...[4, 3, 2, 1, 0].map((k): P2 => [
          cos((k * Math.PI) / 4) * x,
          spring + sin((k * Math.PI) / 4) * rise,
        ]),
        [x, 0],
      ];
    };
    const rim = Math.min(0.35, o.w * 0.14);
    m.part('den_rim', o.rim, (t) => {
      const [a, b] = [arch(rim), arch(0)];
      const at = (p: P2, z: number): V3 => [p[0], p[1], z];
      for (let i = 0; i + 1 < a.length; i++) {
        const [p, q, u, v] = [a[i]!, a[i + 1]!, b[i]!, b[i + 1]!];
        quad(t, at(p, -o.out), at(q, -o.out), at(v, -o.out), at(u, -o.out));
        quad(t, at(p, 0), at(q, 0), at(q, -o.out), at(p, -o.out));
        quad(t, at(u, -o.out), at(v, -o.out), at(v, 0), at(u, 0));
      }
      const l = a.length - 1;
      quad(t, at(a[0]!, -o.out), at(b[0]!, -o.out), at(b[0]!, 0), at(a[0]!, 0));
      quad(t, at(b[l]!, -o.out), at(a[l]!, -o.out), at(a[l]!, 0), at(b[l]!, 0));
    });
    m.part('den_door', 'door', (t) =>
      cap(
        t,
        arch(0.02).map(([x, y]): V3 => [x, y, -0.04]),
        [0, 0, -1],
      ),
    );
  },
});

/** A watering can the size of a shed, tipped up over whoever wants a shower. */
export const zooShower = piece({
  id: 'zoo_shower',
  name: 'Giant watering can',
  shelf: 'garden',
  sits: 'ground',
  params: {
    h: size('Height', 6, 2.5, 14),
    s: size('Size of the can', 2.5, 1, 7),
    skin: pick('Can', COLOUR, 'accent'),
    rose: pick('Rose', COLOUR, 'sign'),
    post: pick('Post', ['wood', 'trim', 'metal'], 'wood'),
  },
  build(o, m) {
    const { h, s } = o;
    m.part('can_post', o.post, (t) =>
      box(t, -s * 0.09, s * 0.09, 0, h - s * 0.4, -s * 0.09, s * 0.09, ['y-']),
    );
    m.part('can', o.skin, (t) => {
      const y = h - s * 0.5;
      lathe(
        t,
        [
          [0, y],
          [s * 0.42, y],
          [s * 0.36, y + s * 0.72],
          [0, y + s * 0.8],
        ],
        10,
      );
      rod(t, [-s * 0.25, y + s * 0.2, 0], [-s * 1.15, y + s * 0.72, 0], s * 0.12, 6, s * 0.07);
    });
    m.part('can_handle', o.rose, (t) => {
      const c: P2 = [s * 0.42, h - s * 0.12];
      hoop(t, c, s * 0.34, s * 0.24, -s * 0.06, s * 0.06, 8);
    });
    m.part('can_rose', o.rose, (t) =>
      rod(t, [-s * 1.06, h + s * 0.18, 0], [-s * 1.3, h + s * 0.08, 0], s * 0.12, 8, s * 0.26),
    );
  },
});

/** ZOO, in letters a person could sit in. */
export const zooLetters = piece({
  id: 'zoo_letters',
  name: 'ZOO letters',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    h: size('Height', 3, 0.75, 9),
    d: size('Thickness', 0.6, 0.25, 2),
    a: pick('Z', COLOUR, 'awning'),
    b: pick('O', COLOUR, 'sign'),
    c: pick('O', COLOUR, 'accent'),
  },
  build(o, m) {
    const { h } = o;
    const [w, z, e] = [h * 0.82, o.d / 2, h * 0.24];
    // (Read from the road, which is −z: the first letter is on the +x side.)
    m.part('letter', o.a, (t) =>
      prismZ(
        t,
        [
          [0, 0],
          [0, e / h],
          [0.58, e / h],
          [0, 1 - e / h],
          [0, 1],
          [1, 1],
          [1, 1 - e / h],
          [0.42, 1 - e / h],
          [1, e / h],
          [1, 0],
        ].map(([x, y]): P2 => [w * 1.62 - w + x! * w * 0.96, y! * h]),
        -z,
        z,
      ),
    );
    ([o.b, o.c] as const).forEach((skin, k) =>
      m.part('letter', skin, (t) => {
        const cx = k ? -w * 1.1 : 0.02 * w;
        const n = 12;
        const ring = (q: number, y: number, at: number): V3[] =>
          ngon(n, 1).map(([u, v]): V3 => [cx + u * q, h / 2 + v * y, at]);
        const [out, inn] = [
          [w / 2, h / 2 / cos(Math.PI / n)],
          [w / 2 - e * 0.95, h / 2 - e * 0.95],
        ] as const;
        const [a, b, c, d] = [
          ring(out[0], out[1] * cos(Math.PI / n), -z),
          ring(out[0], out[1] * cos(Math.PI / n), z),
          ring(inn[0], inn[1], z),
          ring(inn[0], inn[1], -z),
        ];
        // Round the outside, the back, the hole and the front.
        for (const [p, q] of [
          [b, a],
          [c, b],
          [d, c],
          [a, d],
        ] as const)
          for (let i = 0; i < n; i++) quad(t, p[i]!, p[(i + 1) % n]!, q[(i + 1) % n]!, q[i]!);
      }),
    );
  },
});

/** A giraffe as tall as a house, for a gatepost. */
export const zooGiraffe = piece({
  id: 'zoo_giraffe',
  name: 'Giant toy giraffe',
  shelf: 'garden',
  sits: 'ground',
  params: {
    h: size('Height', 9, 3, 22),
    skin: pick('Colour', COLOUR, 'sign'),
    spots: pick('Spots', COLOUR, 'wood'),
    scarf: pick('Scarf', ['none', ...COLOUR], 'awning'),
  },
  build(o, m) {
    const k = o.h / 9;
    const q = (n: number) => n * k;
    /** A box leaning from one level rectangle to another: [x, z half-widths, x middle, y]. */
    const taper = (t: Tris, a: [number, number, number, number], b: [number, number, number, number]) => {
      const ring = ([hx, hz, x, y]: [number, number, number, number]): V3[] =>
        softRect(q(hx * 2), q(hz * 2), q(Math.min(hx, hz) * 0.5), 1).map(([u, v]): V3 => [u + q(x), q(y), v]);
      const [p, r] = [ring(a), ring(b)];
      loft(t, [p, r]);
      cap(t, p, [0, -1, 0]);
      cap(t, r, [0, 1, 0]);
    };
    // It looks along +x.
    m.part('giraffe', o.skin, (t) => {
      for (const [x, z] of [
        [0.85, 0.42],
        [0.85, -0.42],
        [-0.85, 0.42],
        [-0.85, -0.42],
      ] as const)
        box(t, q(x - 0.24), q(x + 0.24), 0, q(2.4), q(z - 0.22), q(z + 0.22), ['y-']);
      taper(t, [1.25, 0.72, 0, 2.2], [1.1, 0.62, -0.02, 3.7]);
      taper(t, [0.55, 0.45, 0.72, 3.4], [0.34, 0.32, 1.25, 7.6]);
      // The head, and its nose.
      taper(t, [0.62, 0.42, 1.5, 7.4], [0.5, 0.38, 1.42, 8.3]);
      taper(t, [0.42, 0.32, 2.2, 7.42], [0.36, 0.3, 2.1, 7.95]);
      for (const z of [-1, 1])
        rod(t, [q(1.25), q(8.1), q(z * 0.4)], [q(1.1), q(8.35), q(z * 0.95)], q(0.1), 4, q(0.16));
    });
    m.part('giraffe_horn', o.spots, (t) => {
      for (const z of [-0.2, 0.2]) {
        rod(t, [q(1.35), q(8.2), q(z)], [q(1.3), q(8.75), q(z)], q(0.08), 4);
        ball(t, [q(1.3), q(8.86), q(z)], q(0.15), q(0.15), 5, 4);
      }
    });
    m.part('giraffe_spot', o.spots, (t) => {
      // (Flat against its side, which leans in as it goes up.)
      const wide = (y: number, neck: boolean) =>
        neck ? 0.45 - (0.13 * (y - 3.4)) / 4.2 : 0.72 - (0.1 * (y - 2.2)) / 1.5;
      for (const s of [-1, 1])
        for (const [x, y, r] of [
          [-0.5, 2.8, 0.32],
          [0.2, 3.1, 0.32],
          [0.55, 2.55, 0.24],
          [-0.05, 2.45, 0.2],
          [0.82, 4.3, 0.25],
          [0.98, 5.3, 0.2],
          [1.08, 6.2, 0.18],
        ] as const)
          cap(
            t,
            ngon(6, r, 0.2).map(([u, v]): V3 => [q(x + u), q(y + v), q(s * (wide(y + v, y > 4) + 0.02))]),
            [0, 0, s],
          );
    });
    m.part('eye', 'door', (t) => {
      for (const s of [-1, 1]) ball(t, [q(1.72), q(7.98), q(s * 0.4)], q(0.14), q(0.17), 6, 4);
    });
    if (o.scarf !== 'none')
      m.part('giraffe_scarf', o.scarf, (t) => {
        taper(t, [0.52, 0.5, 1.16, 6.7], [0.5, 0.48, 1.2, 7.15]);
        box(t, q(1.5), q(1.68), q(5.7), q(6.95), q(-0.3), q(0.05));
      });
  },
});

/** A carrot for someone very hungry: standing on its tip's end, or lying down. */
export const zooCarrot = piece({
  id: 'zoo_carrot',
  name: 'Giant carrot',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    l: size('Length', 5, 1, 16),
    r: size('Radius', 0.9, 0.25, 4),
    skin: pick('Colour', COLOUR, 'accent'),
  },
  build(o, m) {
    // Lying along x, its thick end at −x, resting on its side.
    const { l, r } = o;
    const x = l / 2;
    const at = (u: number, q: number) => about([u, r * 0.96, 0], [1, 0, 0], q, 8);
    m.part('carrot', o.skin, (t) => {
      const rings = [
        at(-x, r * 0.55),
        at(-x + l * 0.08, r),
        at(-x + l * 0.4, r * 0.86),
        at(x * 0.7, r * 0.4),
      ];
      loft(t, [...rings, [[x, r * 0.96, 0]]]);
      cap(t, rings[0]!, [-1, 0, 0]);
    });
    m.part('carrot_top', 'hedge', (t) => {
      for (const [dy, dz] of [
        [0.9, 0],
        [0.35, 0.75],
        [0.35, -0.75],
        [0.1, 0.2],
      ] as const)
        leaf(t, [-x + 0.05, r, 0], [-x - r * 2, r * (1 + dy), r * dz * 1.4], r * 0.32, r * 0.16, r * 0.12);
    });
  },
});

/** An ice cream to be seen from the other end of the zoo. */
export const zooIceCream = piece({
  id: 'zoo_icecream',
  name: 'Giant ice cream',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    h: size('Height', 5, 1.5, 16),
    scoops: count('Scoops', 2, 1, 4),
    a: pick('Scoop', COLOUR, 'awning'),
    b: pick('And', COLOUR, 'trim'),
    cone: pick('Cone', ['wood', 'sign', 'wall_alt', 'accent'], 'wood'),
  },
  build(o, m) {
    const c = o.h * 0.5;
    const r = o.h * 0.2;
    m.part('cone', o.cone, (t) =>
      lathe(
        t,
        [
          [0, 0],
          [r * 0.2, 0],
          [r * 0.95, c],
          [0, c],
        ],
        8,
      ),
    );
    m.part('cone_rim', o.cone, (t) =>
      lathe(
        t,
        [
          [0, c * 0.86],
          [r * 1.08, c * 0.86],
          [r * 1.12, c * 1.02],
          [0, c * 1.02],
        ],
        8,
      ),
    );
    const step = (o.h * 0.42) / Math.max(1, o.scoops);
    ([o.a, o.b] as const).forEach((skin, k) =>
      m.part('scoop', skin, (t) => {
        for (let i = k; i < o.scoops; i += 2) {
          const q = r * (1.08 - i * 0.16);
          ball(t, [0, c * 1.02 + step * (i + 0.42), 0], q, Math.min(q, step * 0.95), 9, 4);
        }
      }),
    );
    m.part('cherry', o.a === 'accent' ? 'sign' : 'accent', (t) =>
      ball(t, [0, c * 1.02 + step * (o.scoops - 0.1) + r * 0.35, 0], r * 0.3, r * 0.3, 6, 4),
    );
  },
});

/** A slide of ice from the top of the rocks down to the water, with steps up the back. */
export const zooSlide = piece({
  id: 'zoo_slide',
  name: 'Ice slide',
  shelf: 'garden',
  sits: 'ground',
  params: {
    l: size('Length', 7, 2, 20),
    h: size('Height', 3, 1, 9),
    w: size('Width', 2, 1, 6),
    skin: pick('Colour', ['trim', 'accent', 'sign', 'awning', 'metal'], 'trim'),
    chute: pick('Chute', ['shop_glass', 'accent', 'trim', 'awning', 'sign'], 'accent'),
  },
  build(o, m) {
    // It runs down along +x: a flat top, a swoop, and out level.
    const line: P2[] = [
      [0, 1],
      [0.22, 1],
      [0.42, 0.72],
      [0.62, 0.36],
      [0.8, 0.14],
      [1, 0.09],
    ];
    const at = ([u, v]: P2): P2 => [(u - 0.5) * o.l, v * o.h];
    const [z, e] = [o.w / 2, Math.max(0.15, o.w * 0.12)];
    const under: P2[] = [[-0.5 * o.l, 0], ...line.map(at), [0.5 * o.l, 0]];
    m.part('slide', o.skin, (t) => prismZ(t, under, -z + e * 0.5, z - e * 0.5));
    // Its sides stand a hand above the chute.
    m.part('slide_side', o.skin, (t) => {
      const lift = Math.max(0.2, o.h * 0.1);
      const side = [
        [-0.5 * o.l, 0] as P2,
        ...line.map((p): P2 => [at(p)[0], at(p)[1] + lift]),
        [0.5 * o.l, 0] as P2,
      ];
      prismZ(t, side, -z, -z + e);
      prismZ(t, side, z - e, z);
    });
    m.part('slide_chute', o.chute === 'shop_glass' ? 'trim' : o.chute, (t) => {
      const p = line.map(at);
      for (let i = 0; i + 1 < p.length; i++) {
        const [a, b] = [p[i]!, p[i + 1]!];
        quad(
          t,
          [a[0], a[1] + 0.05, z - e],
          [b[0], b[1] + 0.05, z - e],
          [b[0], b[1] + 0.05, -z + e],
          [a[0], a[1] + 0.05, -z + e],
        );
      }
    });
    m.part('slide_step', o.skin, (t) => {
      const n = Math.max(2, Math.round(o.h / 0.6));
      const run = Math.min(0.5, o.l * 0.06);
      for (let i = 0; i < n; i++) {
        const x1 = -0.5 * o.l - i * run;
        box(t, x1 - run, x1, 0, (o.h * (n - i - 0.5)) / n, -z * 0.8, z * 0.8, ['y-']);
      }
    });
  },
});
