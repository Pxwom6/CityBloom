import { TRI_FAR, TRI_NEAR, TRI_SKY } from '../../baked';
import { cos, hypot, sin } from '../../maths';
import type { Role } from '../../roles';
import {
  box,
  cap,
  lathe,
  loft,
  ngon,
  offset,
  plan,
  prismX,
  prismY,
  prismZ,
  quad,
  rect,
  softRect,
  sweep,
  tri,
  type P2,
  type Tris,
  type V3,
} from '../geometry';
import { sectors, turnsFor } from '../drawing';
import { count, pick, piece, size, yes, type Maker } from '../piece';

/**
 * What the war buildings needed that the kit had not. They come out of a toy box: tin soldiers and a drum, pop guns
 * with a cork on a string, a tortoise in a helmet, an ear, a wind-up key, an umbrella, a nightcap. Olive roofs, cream
 * walls, brass, and poles in red and white make one army of them; the big toy on each says which it is.
 *
 * Each is a closed solid, so it may stand anywhere, and says what stands in for it on the skyline.
 */

const COLOUR = ['awning', 'sign', 'accent', 'trim', 'door', 'metal', 'wood'] as const;
const WALLS = ['wall', 'wall_alt', 'trim', 'accent', 'metal', 'wood', 'awning'] as const;

const TURN = Math.PI * 2;
const RAD = Math.PI / 180;

/** What is made close up, and what stands in for it on the skyline (there however small it is). */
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
const mix = (a: V3, b: V3, k: number): V3 => [
  a[0] + (b[0] - a[0]) * k,
  a[1] + (b[1] - a[1]) * k,
  a[2] + (b[2] - a[2]) * k,
];

/** Points round a line, anticlockwise seen from where it goes to. */
function about(at: V3, along: V3, r: number, n: number): V3[] {
  const u = unit(cross(along, Math.abs(along[1]) < 0.9 ? [0, 1, 0] : [0, 0, 1]));
  const v = cross(along, u);
  return Array.from({ length: n }, (_, i) => {
    const a = ((i + 0.5) * TURN) / n;
    return add(add(at, u, cos(a) * r), v, sin(a) * r);
  });
}

/** A solid turned about the line from `at` along `dir`: how thick it is ([radius, how far along]), `n` sides. */
function spindle(t: Tris, at: V3, dir: V3, outline: readonly P2[], n: number): void {
  const d = unit(dir);
  const k = 1 / cos(Math.PI / n);
  loft(
    t,
    outline.map(([r, s]) => (r < 1e-6 ? [add(at, d, s)] : about(add(at, d, s), d, r * k, n))),
  );
}

/** A bar from one point to another, `n` sides, closed at both ends. */
function rod(t: Tris, a: V3, b: V3, r: number, n = 4, to = r): void {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l = hypot(d[0], d[1], d[2]);
  spindle(
    t,
    a,
    d,
    [
      [0, 0],
      [r, 0],
      [to, l],
      [0, l],
    ],
    n,
  );
}

/** A smaller copy of a flat face, `out` in front of it: a plate on a shell, a spot on a cap, a pane on a wall. */
function inset(t: Tris, face: readonly V3[], k: number, out: number): void {
  const c = face.reduce((s, p) => add(s, p, 1 / face.length), [0, 0, 0] as V3);
  const n = unit(
    cross(
      [face[1]![0] - face[0]![0], face[1]![1] - face[0]![1], face[1]![2] - face[0]![2]],
      [face[2]![0] - face[0]![0], face[2]![1] - face[0]![1], face[2]![2] - face[0]![2]],
    ),
  );
  const ring = face.map((p) => add(mix(c, p, k), n, out));
  for (let i = 1; i + 1 < ring.length; i++) tri(t, ring[0]!, ring[i]!, ring[i + 1]!);
}

/** The corners of a face `i` of the wall between two rings, as `loft` makes it. */
const facet = (a: readonly V3[], b: readonly V3[], i: number): V3[] => {
  const n = Math.max(a.length, b.length);
  const at = (r: readonly V3[], k: number) => (r.length === 1 ? r[0]! : r[k % n]!);
  const f = [at(a, i), at(a, i + 1), at(b, i + 1), at(b, i)];
  return b.length === 1 ? f.slice(0, 3) : f;
};

/** A ring lying flat: an outline on the ground at a height. */
const level = (p: readonly P2[], y: number): V3[] => p.map(([x, z]) => [x, y, z]);

/** An ellipse on the ground, wound as `plan` wants it, its first face looking at the road's end. */
const oval = (n: number, a: number, b: number): P2[] =>
  plan(
    Array.from({ length: n }, (_, i) => {
      const k = ((i + 0.5) * TURN) / n;
      return [sin(k) * a, -cos(k) * b] as P2;
    }),
  );

// ---------------------------------------------------------------- what stands about in all of them

/** A sentry box in stripes, a peaked hat on it, dark inside. */
export const sentry = piece({
  id: 'war_sentry',
  name: 'Sentry box',
  shelf: 'garden',
  sits: 'ground',
  params: {
    w: size('Width', 1.75, 1, 4),
    h: size('Height', 3.5, 2, 9),
    stripes: count('Stripes', 5, 3, 9),
    a: pick('Colour', COLOUR, 'awning'),
    b: pick('And', COLOUR, 'trim'),
    hat: pick('Hat', COLOUR, 'accent'),
  },
  build(o, m) {
    const [x, h] = [o.w / 2, o.h * 0.76];
    const step = h / o.stripes;
    near(m, () => {
      for (const k of [0, 1])
        m.part('sentry_box', k ? o.b : o.a, (t) => {
          for (let i = k; i < o.stripes; i += 2)
            box(t, -x, x, i * step, (i + 1) * step, -x, x, i + 1 < o.stripes ? ['y-', 'y+'] : ['y-']);
        });
      m.part('sentry_door', 'metal', (t) =>
        quad(
          t,
          [x * 0.6, 0.05, -x - 0.04],
          [-x * 0.6, 0.05, -x - 0.04],
          [-x * 0.6, h * 0.8, -x - 0.04],
          [x * 0.6, h * 0.8, -x - 0.04],
        ),
      );
    });
    afar(m, () => m.part('sentry_box', o.a, (t) => box(t, -x, x, 0, h, -x, x, ['y-', 'y+'])));
    m.part('sentry_hat', o.hat, (t) => {
      const e = level(rect(o.w * 1.24, o.w * 1.24), h - 0.02);
      loft(t, [e, level(rect(o.w * 1.24, o.w * 1.24), h + o.h * 0.03), [[0, o.h, 0]]]);
      cap(t, e, [0, -1, 0]);
    });
  },
});

/** A striped boom across a way in, on its post: down, or up to let a tank through. */
export const boom = piece({
  id: 'war_boom',
  name: 'Striped barrier',
  shelf: 'garden',
  sits: 'ground',
  params: {
    l: size('Length', 6, 2, 16),
    stripes: count('Stripes', 7, 3, 13),
    up: yes('Raised', false),
    a: pick('Colour', COLOUR, 'awning'),
    b: pick('And', COLOUR, 'trim'),
    post: pick('Post', COLOUR, 'accent'),
  },
  build(o, m) {
    const r = 0.11 + o.l * 0.008;
    const y = 1.15;
    m.part('boom_post', o.post, (t) => {
      box(t, -0.35, 0.35, 0, y + 0.35, 0.02, 0.62, ['y-']);
      box(t, -1.5, -0.6, y - 0.3, y + 0.3, -0.3, 0.3);
    });
    const a = o.up ? 62 * RAD : 0;
    const d: V3 = [cos(a), sin(a), 0];
    const from: V3 = [-0.6, y, -0.02 - r];
    const long = o.l + 0.6;
    for (const k of [0, 1])
      m.part('boom', k ? o.b : o.a, (t) => {
        for (let i = k; i < o.stripes; i += 2) {
          const [p, q] = [(i / o.stripes) * long, ((i + 1) / o.stripes) * long];
          const [first, last] = [i === 0, i === o.stripes - 1];
          spindle(
            t,
            from,
            d,
            [...(first ? [[0, p] as P2] : []), [r, p], [r, q], ...(last ? [[0, q] as P2] : [])],
            4,
          );
        }
      });
  },
});

/** Sandbags in rows, round as a bolster, in a line or bent round a corner. */
export const bags = piece({
  id: 'war_bags',
  name: 'Sandbags',
  shelf: 'garden',
  sits: 'ground',
  params: {
    w: size('Length', 4, 1.5, 24),
    rows: count('High', 3, 1, 5),
    skin: pick('Sacking', ['wall_alt', 'wall', 'wood', 'trim'], 'wall_alt'),
  },
  build(o, m) {
    const s = 0.5;
    near(m, () =>
      m.part('sandbags', o.skin, (t) => {
        for (let j = 0; j < o.rows; j++) {
          const [y, z] = [j * s * 0.94, 0.55 - j * 0.06];
          const w = o.w / 2 - (j % 2) * 0.35;
          prismX(
            t,
            [
              [-z, y + s * 0.5],
              [-z * 0.7, y + s],
              [z * 0.7, y + s],
              [z, y + s * 0.5],
              [z * 0.7, y],
              [-z * 0.7, y],
            ],
            -w,
            w,
          );
        }
      }),
    );
    if (o.w >= 6)
      afar(m, () =>
        m.part('sandbags', o.skin, (t) => box(t, -o.w / 2, o.w / 2, 0, o.rows * s * 0.94, -0.5, 0.5, ['y-'])),
      );
  },
});

/** A tin soldier at attention on his stand: a tall hat, rosy cheeks, gold on his shoulders. */
export const soldier = piece({
  id: 'war_soldier',
  name: 'Tin soldier',
  shelf: 'garden',
  sits: 'ground',
  params: {
    h: size('Height', 10, 3, 16),
    coat: pick('Coat', COLOUR, 'awning'),
    legs: pick('Trousers', COLOUR, 'trim'),
    hat: pick('Hat', COLOUR, 'metal'),
    stand: pick('Stand', COLOUR, 'accent'),
  },
  build(o, m) {
    const s = o.h / 10.4;
    const turned = (t: Tris, outline: readonly P2[], n = 8, cx = 0) =>
      lathe(
        t,
        outline.map(([r, y]): P2 => [r * s, y * s]),
        n,
        cx * s,
      );
    const lump = (t: Tris, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
      box(t, x0 * s, x1 * s, y0 * s, y1 * s, z0 * s, z1 * s);
    const sides = (f: (q: number) => void) => [-1, 1].forEach(f);
    near(m, () => {
      m.part('soldier_stand', o.stand, (t) =>
        turned(t, [
          [2.3, 0],
          [2.1, 0.4],
          [0, 0.4],
        ]),
      );
      m.part('soldier_boots', o.hat, (t) =>
        sides((q) => lump(t, q * 0.6 - 0.48, q * 0.6 + 0.48, 0.35, 1.2, -1.05, 0.7)),
      );
      m.part('soldier_legs', o.legs, (t) =>
        sides((q) => lump(t, q * 0.6 - 0.42, q * 0.6 + 0.42, 1.1, 3.7, -0.62, 0.55)),
      );
      m.part('soldier_coat', o.coat, (t) => {
        turned(t, [
          [0, 3.3],
          [1.6, 3.3],
          [1.3, 4.5],
          [1.6, 6.3],
          [1.05, 6.95],
          [0, 6.95],
        ]);
        sides((q) => rod(t, [q * 1.7 * s, 6.35 * s, 0], [q * 1.95 * s, 4.1 * s, -0.15 * s], 0.42 * s, 6));
      });
      m.part('soldier_hands', 'wood', (t) =>
        sides((q) => lump(t, q * 1.97 - 0.32, q * 1.97 + 0.32, 3.45, 4.15, -0.5, 0.22)),
      );
      m.part('soldier_belt', o.legs, (t) => {
        turned(t, [
          [1.3, 4.25],
          [1.42, 4.3],
          [1.42, 4.7],
          [1.32, 4.75],
        ]);
        // The front of his tunic.
        const [a, b] = [1.36, 1.58].map((z) => -(z + 0.05) * s) as [number, number];
        quad(
          t,
          [0.42 * s, 4.75 * s, a],
          [-0.42 * s, 4.75 * s, a],
          [-0.55 * s, 6.18 * s, b],
          [0.55 * s, 6.18 * s, b],
        );
      });
      m.part('soldier_brass', 'sign', (t) => {
        for (const [y, z] of [
          [5, 1.44],
          [5.5, 1.5],
          [6, 1.58],
        ] as const)
          lump(t, -0.13, 0.13, y - 0.13, y + 0.13, -z - 0.12, -z + 0.1);
        lump(t, -0.24, 0.24, 4.24, 4.76, -1.52, -1.3);
        sides((q) =>
          turned(
            t,
            [
              [0, 6.1],
              [0.62, 6.25],
              [0.62, 6.5],
              [0, 6.85],
            ],
            6,
            q * 1.68,
          ),
        );
      });
      m.part('soldier_face', 'wood', (t) =>
        turned(t, [
          [0, 6.8],
          [0.82, 6.8],
          [1.02, 7.3],
          [1.02, 8.3],
          [0, 8.3],
        ]),
      );
      const spot = (t: Tris, x: number, y: number, w: number, h: number) =>
        quad(
          t,
          [(x + w) * s, (y - h) * s, -1.07 * s],
          [(x - w) * s, (y - h) * s, -1.07 * s],
          [(x - w) * s, (y + h) * s, -1.07 * s],
          [(x + w) * s, (y + h) * s, -1.07 * s],
        );
      m.part('soldier_eyes', o.hat, (t) => sides((q) => spot(t, q * 0.23, 7.78, 0.1, 0.16)));
      m.part('soldier_cheeks', o.coat, (t) => sides((q) => spot(t, q * 0.29, 7.42, 0.12, 0.1)));
      m.part('soldier_hat', o.hat, (t) =>
        turned(t, [
          [0, 8.05],
          [1.14, 8.05],
          [1.36, 8.8],
          [1.3, 9.8],
          [0.8, 10.3],
          [0, 10.4],
        ]),
      );
      m.part('soldier_badge', 'sign', (t) => {
        const z = -1.36 * s - 0.06;
        const l: P2[] = [
          [0.4, 9.1],
          [0, 8.65],
          [-0.4, 9.1],
          [0, 9.55],
        ];
        const [a, b, c, d] = l.map(([x, y]): V3 => [x * s, y * s, z]);
        quad(t, a!, b!, c!, d!);
      });
    });
    afar(m, () => {
      m.part('soldier_legs', o.legs, (t) =>
        box(t, -1.02 * s, 1.02 * s, 0, 3.4 * s, -0.6 * s, 0.6 * s, ['y-', 'y+']),
      );
      m.part('soldier_coat', o.coat, (t) =>
        turned(
          t,
          [
            [1.75, 3.3],
            [1.9, 6.3],
            [0.9, 6.95],
          ],
          6,
        ),
      );
      m.part('soldier_face', 'wood', (t) =>
        turned(
          t,
          [
            [0.95, 6.9],
            [1, 8.2],
          ],
          6,
        ),
      );
      m.part('soldier_hat', o.hat, (t) =>
        turned(
          t,
          [
            [1.2, 8.05],
            [1.3, 9.8],
            [0, 10.4],
          ],
          6,
        ),
      );
    });
  },
});

// ---------------------------------------------------------------- the headquarters

/** The corners of a star, one point of it at the back, so that the road looks into a notch. */
const starPlan = (r: number, k: number): P2[] =>
  plan(
    Array.from({ length: 10 }, (_, i) => {
      const a = (i * TURN) / 10;
      const l = i % 2 ? r * k : r;
      return [sin(a) * l, cos(a) * l] as P2;
    }),
  );

/** A house built as a star, a point at the back, under a folded roof: windows in every wall. */
export const starHouse = piece({
  id: 'war_star',
  name: 'Star fort',
  shelf: 'walls',
  sits: 'ground',
  params: {
    r: size('Radius', 19, 6, 22),
    h: size('Height', 8, 3, 20),
    waist: size('Waist', 0.55, 0.4, 0.75, 0.05),
    rise: size('Rise of the roof', 3, 1, 8),
    floors: count('Storeys', 2, 1, 5),
    windows: count('Windows in a wall', 2, 1, 4),
    skin: pick('Walls', WALLS, 'wall'),
    edge: pick('Edge', WALLS, 'trim'),
    roof: pick('Roof', ['accent', 'sign', 'roof', 'metal', 'awning', 'trim'], 'accent'),
  },
  build(o, m) {
    const line = starPlan(o.r, o.waist);
    m.part('wall', o.skin, (t) => prismY(t, line, 0, o.h, { open: 'both' }));
    near(m, () => {
      m.part('plinth', 'wall_alt', (t) =>
        sweep(t, line, [
          [0.25, 0],
          [0.25, 0.9],
          [0, 1],
        ]),
      );
      m.part('cornice', o.edge, (t) =>
        sweep(
          t,
          line,
          [
            [-0.4, o.h - 0.1],
            [0.35, o.h - 0.1],
            [0.35, o.h + 0.6],
            [-0.4, o.h + 0.6],
          ],
          { ring: true },
        ),
      );
    });
    afar(m, () =>
      m.part('cornice', o.edge, (t) =>
        sweep(t, line, [
          [0.35, o.h],
          [-0.4, o.h + 0.6],
        ]),
      ),
    );
    const eave = level(offset(line, -0.35), o.h + 0.45);
    m.part('roof', o.roof, (t) => loft(t, [eave, [[0, o.h + 0.45 + o.rise, 0]]]));
    const storey = (o.h - 1.3) / o.floors;
    const [w, tall] = [Math.min(1.5, storey * 0.5), Math.min(2, storey * 0.6)];
    line.forEach((a, i) => {
      const b = line[(i + 1) % line.length]!;
      const long = hypot(b[0] - a[0], b[1] - a[1]);
      const u: P2 = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
      const out: V3 = [-u[1], 0, u[0]];
      for (let j = 0; j < o.floors; j++)
        for (let k = 0; k < o.windows; k++) {
          const f = long * (0.2 + (0.64 * (k + 0.5)) / o.windows);
          if (long * 0.64 < o.windows * w * 1.25) continue;
          const pane = (t: Tris, by: number, more: number) => {
            const at = (s: number, y: number): V3 =>
              add(
                [
                  a[0] + u[0] * (f + s * (w / 2 + more)),
                  1 + (j + 0.5) * storey + y * (tall / 2 + more),
                  a[1] + u[1] * (f + s * (w / 2 + more)),
                ],
                out,
                by,
              );
            quad(t, at(-1, -1), at(1, -1), at(1, 1), at(-1, 1));
          };
          m.in('window', () => {
            m.part('window_frame', 'frame', (t) => pane(t, 0.04, 0.22));
            m.part('window_glass', 'glass', (t) => pane(t, 0.08, 0));
          });
        }
    });
  },
});

/** A gold crown with a ball on every point, red velvet inside. */
export const crown = piece({
  id: 'war_crown',
  name: 'Crown',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    r: size('Radius', 5, 1.5, 12),
    h: size('Height', 4, 1, 10),
    points: count('Points', 8, 5, 12),
    skin: pick('Colour', COLOUR, 'sign'),
    velvet: pick('Velvet', COLOUR, 'awning'),
    ball: pick('Balls', COLOUR, 'awning'),
  },
  build(o, m) {
    const { r, h } = o;
    const n = o.points;
    const flare = (y: number) => 1 + 0.22 * (y / h);
    const band = 0.1 * r;
    /** The ring at a height, and the middles of its sides. */
    const at = (y: number, by: number): V3[] => level(plan(ngon(n, r * flare(y) + by)), y);
    const [yb, yv] = [h * 0.3, h * 0.5];
    m.part('crown', o.skin, (t) => {
      const [out, mid, inn, inm] = [at(0, 0), at(yv, 0), at(yb, -band), at(yv, -band)];
      loft(t, [out, mid]);
      for (let i = 0; i < n; i++) {
        const e = (i + 1) % n;
        const tip = (ring: V3[], by: number): V3 => {
          const c = mix(ring[i]!, ring[e]!, 0.5);
          const l = hypot(c[0], c[2]);
          const k = (r * flare(h) + by) / l;
          return [c[0] * k, h, c[2] * k];
        };
        const [p, q] = [tip(mid, 0), tip(inm, -band * 0.8)];
        tri(t, mid[i]!, mid[e]!, p);
        tri(t, inm[e]!, inm[i]!, q);
        quad(t, inn[e]!, inn[i]!, inm[i]!, inm[e]!);
        quad(t, mid[e]!, inm[e]!, q, p);
        quad(t, inm[i]!, mid[i]!, p, q);
      }
    });
    m.part('crown_velvet', o.velvet, (t) =>
      lathe(
        t,
        [
          [r * flare(yb) - band - 0.01, yb],
          [r * 0.8, h * 0.62],
          [0, h * 0.86],
        ],
        n,
      ),
    );
    near(m, () => {
      m.part('crown_ball', o.ball, (t) =>
        at(h, 0).forEach((_, i, ring) => {
          const c = mix(ring[i]!, ring[(i + 1) % n]!, 0.5);
          const s = Math.min(r * 0.13, h * 0.2);
          spindle(
            t,
            [c[0] * 0.985, h - s * 0.5, c[2] * 0.985],
            [0, 1, 0],
            [
              [0, 0],
              [s, s * 0.7],
              [s, s * 1.4],
              [0, s * 2.1],
            ],
            5,
          );
        }),
      );
      m.part('crown_band', o.ball, (t) => {
        const [a, b] = [at(0, 0), at(yv, 0)];
        for (let i = 0; i < n; i++) {
          const f = facet(a, b, i);
          const c = mix(mix(f[0]!, f[1]!, 0.5), mix(f[3]!, f[2]!, 0.5), 0.45);
          const jewel = [-1, 0, 1, 0].map((s, j) =>
            add(
              add(c, unit(add(f[1]!, f[0]!, -1)), s * h * 0.09),
              unit(add(mix(f[3]!, f[2]!, 0.5), mix(f[0]!, f[1]!, 0.5), -1)),
              [0, -1, 0, 1][j]! * h * 0.11,
            ),
          );
          inset(t, jewel, 1, 0.05);
        }
      });
    });
  },
});

// ---------------------------------------------------------------- the shelter and the bunker

/** A grassy hump, its foot as square as the lot and its top round. */
export const hump = piece({
  id: 'war_hump',
  name: 'Grassy hump',
  shelf: 'garden',
  sits: 'ground',
  params: {
    w: size('Width', 15, 4, 40),
    d: size('Depth', 15, 4, 40),
    h: size('Height', 3.5, 1, 12),
    top: size('Width of the top', 5, 1, 24),
    skin: pick('Of', ['grass', 'hedge', 'wood', 'accent'], 'grass'),
  },
  build(o, m) {
    const top = Math.min(o.top, o.w * 0.8, o.d * 0.8);
    const n = 3;
    const ring = (k: number, y: number): V3[] => {
      const w = o.w + (top - o.w) * k;
      const d = o.d + (top - o.d) * k;
      return level(softRect(w, d, Math.min(w, d) * (0.28 + 0.2 * k), n), y);
    };
    m.part('hump', o.skin, (t) => {
      const rings = [ring(0, 0), ring(0.3, o.h * 0.42), ring(0.65, o.h * 0.82), ring(1, o.h)];
      loft(t, rings);
      cap(t, rings[3]!, [0, 1, 0]);
    });
  },
});

/** A round door in a stone arch, as goes into a hill: a brass knob in the middle and a light over it. */
export const burrow = piece({
  id: 'war_burrow',
  name: 'Round door in a hill',
  shelf: 'doors',
  sits: 'ground',
  params: {
    r: size('Radius of the door', 1.5, 0.75, 4),
    d: size('Depth', 3, 1, 12),
    skin: pick('Stone', WALLS, 'wall_alt'),
    ring: pick('Ring', WALLS, 'trim'),
    door: pick('Door', ['door', ...COLOUR.filter((c) => c !== 'door')], 'door'),
  },
  build(o, m) {
    const { r } = o;
    const y = r * 1.24 + 0.05;
    const R = r * 1.5;
    const arch = (k: number, foot: number): P2[] => [
      [k, foot],
      ...Array.from({ length: 7 }, (_, i): P2 => {
        const a = (i * Math.PI) / 6;
        return [cos(a) * k, y + sin(a) * k];
      }),
      [-k, foot],
    ];
    m.part('portal', o.skin, (t) => prismZ(t, arch(R, 0), 0, o.d));
    near(m, () => {
      const c = 10;
      const round = (k: number, z: number): V3[] =>
        Array.from({ length: c }, (_, i): V3 => {
          const a = ((i + 0.5) * TURN) / c;
          return [cos(a) * k, y + sin(a) * k, z];
        });
      m.part('door_ring', o.ring, (t) => {
        const [a, b, d] = [round(r * 1.24, 0), round(r * 1.24, -0.3), round(r, -0.3)];
        loft(t, [round(r, -0.06), d, b, a]);
      });
      m.part('door', o.door, (t) => cap(t, round(r, -0.08), [0, 0, -1]));
      m.part('door_light', 'shop_glass', (t) =>
        cap(
          t,
          round(r * 0.34, -0.12).map(([x, q, z]): V3 => [x, q + r * 0.38, z]),
          [0, 0, -1],
        ),
      );
      m.part('door_knob', 'sign', (t) => box(t, -0.12, 0.12, y - r * 0.3, y - r * 0.3 + 0.24, -0.34, -0.06));
    });
  },
});

/** A toadstool: a cap with white spots on a stalk. */
export const toadstool = piece({
  id: 'war_toadstool',
  name: 'Toadstool',
  shelf: 'garden',
  sits: 'top',
  params: {
    r: size('Radius of the cap', 3, 0.5, 8),
    h: size('Height', 4, 1, 12),
    sides: count('Sides', 10, 6, 12),
    skin: pick('Cap', COLOUR, 'awning'),
    stalk: pick('Stalk', ['trim', 'wall', 'wall_alt', 'wood'], 'trim'),
    spots: yes('Spots', true),
  },
  build(o, m) {
    const { r } = o;
    const n = o.sides;
    const y = Math.max(0.3, o.h - r * 0.72);
    m.part('stalk', o.stalk, (t) =>
      lathe(
        t,
        [
          [r * 0.46, 0],
          [r * 0.34, y * 0.7],
          [r * 0.4, y + 0.04],
        ],
        8,
      ),
    );
    const at = (k: number, up: number) => level(plan(ngon(n, r * k)), y + r * up);
    const [a, b, c] = [at(1, 0.1), at(0.86, 0.36), at(0.5, 0.6)];
    m.part('cap', o.skin, (t) => {
      const under = at(0.92, 0);
      cap(t, under, [0, -1, 0]);
      loft(t, [under, a, b, c, [[0, y + r * 0.72, 0]]]);
    });
    if (o.spots)
      near(m, () =>
        m.part('cap_spot', 'trim', (t) => {
          const spot = (f: V3[], k: number) => {
            const mid = f.reduce((s, p) => add(s, p, 1 / f.length), [0, 0, 0] as V3);
            const e = unit(add(f[1]!, f[0]!, -1));
            const out = unit(cross(e, add(f[2]!, f[1]!, -1)));
            const up = cross(out, e);
            const ring = Array.from({ length: 6 }, (_, i) => {
              const g = (i * TURN) / 6;
              return add(add(mid, e, cos(g) * k), up, sin(g) * k);
            });
            inset(t, ring, 1, 0.04 + r * 0.008);
          };
          for (let i = 0; i < n; i += 2) spot(facet(b, c, i), r * 0.13);
          for (let i = 1; i < n; i += 2) spot(facet(a, b, i), r * 0.1);
        }),
      );
  },
});

/** A tortoise that is a bunker: plates on its shell, lookout windows round the rim, and a helmet on. */
export const tortoise = piece({
  id: 'war_tortoise',
  name: 'Tortoise',
  shelf: 'walls',
  sits: 'ground',
  params: {
    l: size('Length of the shell', 11, 5, 24),
    h: size('Height', 5, 2, 12),
    shell: pick('Shell', WALLS, 'wall_alt'),
    plates: pick('Plates', COLOUR, 'accent'),
    skin: pick('Skin', COLOUR, 'wood'),
    rim: pick('Rim', WALLS, 'wall'),
    hat: pick('Helmet', ['none', ...COLOUR], 'accent'),
  },
  build(o, m) {
    const { l, h } = o;
    const n = 12;
    const [b, a] = [l / 2, l * 0.44];
    if (m.levels) {
      afar(m, () => {
        const ring = (k: number, y: number) => level(oval(8, a * k, b * k), y * h);
        m.part('wall', o.rim, (t) => loft(t, [ring(0.93, 0), ring(0.96, 0.36)]));
        m.part('shell', o.plates, (t) => {
          const e = ring(1.05, 0.36);
          cap(t, e, [0, -1, 0]);
          loft(t, [e, ring(0.84, 0.72), [[0, h, 0]]]);
        });
        const k = l * 0.115;
        m.part('head', o.skin, (t) => rod(t, [0, h * 0.2, -b * 0.8], [0, h * 0.66, -b * 1.3], k, 5, k * 1.4));
        if (o.hat !== 'none')
          m.part('helmet', o.hat, (t) =>
            spindle(
              t,
              [0, h * 0.62 + k, -b * 1.15],
              [0, 1, 0.22],
              [
                [k * 1.6, 0],
                [0, k * 1.3],
              ],
              6,
            ),
          );
      });
      return near(m, () => close());
    }
    return close();

    function close(): void {
      const at = (k: number, y: number) => level(oval(n, a * k, b * k), y);
      const [y0, y1] = [h * 0.08, h * 0.38];
      m.part('wall', o.rim, (t) => {
        const under = at(0.93, y0);
        cap(t, under, [0, -1, 0]);
        loft(t, [under, at(0.96, y1 * 0.94)]);
      });
      const rings = [at(1.04, y1 * 0.92), at(1.04, y1 + h * 0.05), at(0.84, h * 0.72), at(0.42, h * 0.95)];
      m.part('shell', o.shell, (t) => {
        cap(t, rings[0]!, [0, -1, 0]);
        loft(t, rings);
        cap(t, rings[3]!, [0, 1, 0]);
      });
      m.part('shell_plate', o.plates, (t) => {
        for (let i = 0; i < n; i++) inset(t, facet(rings[1]!, rings[2]!, i), 0.8, 0.06);
        // Two of the sides to a plate higher up.
        for (let i = 0; i < n; i += 2) {
          const [p, q] = [facet(rings[2]!, rings[3]!, i), facet(rings[2]!, rings[3]!, i + 1)];
          inset(t, [p[0]!, p[1]!, p[2]!, p[3]!], 0.8, 0.06);
          inset(t, [q[0]!, q[1]!, q[2]!, q[3]!], 0.8, 0.06);
        }
        inset(t, rings[3]!, 0.74, 0.06);
      });
      // Lookouts in the rim, a way out at the back.
      const [low, high] = [at(0.935, y0 + (y1 - y0) * 0.1), at(0.955, y1 * 0.95)];
      for (let i = 0; i < n; i++) {
        const f = facet(low, high, i);
        const mid = f.reduce((s, p) => s + p[2] / 4, 0);
        if (Math.abs(mid) > b * 0.8) continue;
        m.in('window', () => m.part('window_glass', 'glass', (t) => inset(t, f, 0.6, 0.08)));
      }
      const s = l * 0.09;
      m.part('foot', o.skin, (t) => {
        for (const [x, z] of [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ] as const)
          spindle(
            t,
            [x * a * 0.86, 0, z * b * 0.74],
            [0, 1, 0],
            [
              [s * 1.25, 0],
              [s, h * 0.3],
              [0, h * 0.36],
            ],
            6,
          );
        rod(t, [0, h * 0.16, b * 0.8], [0, h * 0.1, b * 1.16], s * 0.75, 4, 0.05);
      });
      // Its neck and its head, held up to look down the road.
      const k = l * 0.115;
      const [hy, hz] = [h * 0.62, -b * 1.12];
      m.part('head', o.skin, (t) => {
        rod(t, [0, h * 0.18, -b * 0.8], [0, hy, hz], k * 0.9, 6, k);
        // A round head, and a snout in front of it.
        const skull = (r: number, y: number) =>
          level(
            oval(8, r * k * 1.1, r * k).map(([p, q]): P2 => [p, q + hz - k * 0.6]),
            hy + y * k,
          );
        loft(t, [
          [[0, hy - k * 1.05, hz - k * 0.6]],
          skull(1.1, -0.8),
          skull(1.5, 0.05),
          skull(1.4, 0.8),
          skull(0.9, 1.4),
          [[0, hy + k * 1.4, hz - k * 0.6]],
        ]);
        spindle(
          t,
          [0, hy - k * 0.35, hz - k * 1.3],
          [0, -0.08, -1],
          [
            [0, 0],
            [k * 0.95, 0],
            [k * 0.9, k * 0.95],
            [k * 0.5, k * 1.3],
            [0, k * 1.3],
          ],
          8,
        );
      });
      near(m, () => {
        // Eyes on the front of it, wide awake.
        for (const q of [-1, 1]) {
          const d = unit([q * 0.42, 0.12, -1]);
          const from: V3 = [q * k * 0.62, hy + k * 0.55, hz - k * 1.65];
          m.part('eye', 'trim', (t) =>
            spindle(
              t,
              from,
              d,
              [
                [0, 0],
                [k * 0.6, 0],
                [k * 0.5, k * 0.42],
                [0, k * 0.5],
              ],
              8,
            ),
          );
          m.part('eye_dot', 'metal', (t) => cap(t, about(add(from, d, k * 0.5 + 0.03), d, k * 0.32, 6), d));
        }
      });
      if (o.hat !== 'none')
        m.part('helmet', o.hat, (t) =>
          spindle(
            t,
            [0, hy + k * 1.05, hz - k * 0.45],
            [0, 1, 0.16],
            [
              [0, 0],
              [k * 2, 0],
              [k * 2, k * 0.22],
              [k * 1.5, k * 0.32],
              [k * 1.25, k * 1.05],
              [0, k * 1.5],
            ],
            8,
          ),
        );
    }
  },
});

// ---------------------------------------------------------------- the drum and the pop guns

/** A toy drum: hoops, cords in a zigzag, and a skin on top that something can stand on. */
export const drum = piece({
  id: 'war_drum',
  name: 'Toy drum',
  shelf: 'walls',
  sits: 'ground',
  params: {
    r: size('Radius', 5, 1.5, 12),
    h: size('Height', 4, 1, 12),
    sides: count('Sides', 12, 8, 16),
    skin: pick('Shell', WALLS, 'awning'),
    hoop: pick('Hoops', COLOUR, 'sign'),
    cord: pick('Cords', COLOUR, 'trim'),
    top: pick('Skin', ['trim', 'wall', 'wall_alt', 'wood', 'paving'], 'trim'),
    windows: yes('Portholes', false),
  },
  build(o, m) {
    const { r, h } = o;
    const n = o.sides;
    const hoop = Math.min(0.9, h * 0.16);
    m.part('drum', o.skin, (t) =>
      lathe(
        t,
        [
          [r, 0],
          [r, h - 0.05],
        ],
        n,
      ),
    );
    m.part('drum_skin', o.top, (t) => cap(t, level(plan(ngon(n, r - 0.05)), h - hoop * 0.25), [0, 1, 0]));
    near(m, () => {
      m.part('drum_hoop', o.hoop, (t) => {
        for (const y of [0, h - hoop]) {
          const out = r + 0.12 + r * 0.02;
          lathe(
            t,
            [
              ...(y ? [[r - 0.02, y] as P2] : []),
              [out, y],
              [out, y + hoop],
              [r - 0.3, y + hoop],
              ...(y ? [[r - 0.3, h - hoop * 0.3] as P2] : [[r - 0.31, y + hoop - 0.02] as P2]),
            ],
            n,
          );
        }
      });
      m.part('drum_cord', o.cord, (t) => {
        const [low, high] = [
          level(plan(ngon(n, r + 0.06)), hoop * 0.9),
          level(plan(ngon(n, r + 0.06)), h - hoop * 0.9),
        ];
        const w = Math.min(0.32, r * 0.05);
        for (let i = 0; i < n; i++) {
          const e = (i + 1) % n;
          const mid = mix(high[i]!, high[e]!, 0.5);
          const up = add(mid, [0, 1, 0], -0.02);
          const u = unit(add(low[e]!, low[i]!, -1));
          quad(t, add(low[i]!, u, 0), add(low[i]!, u, w * 2), add(mid, u, w), add(mid, u, -w));
          quad(t, add(low[e]!, u, -w * 2), add(low[e]!, u, 0), add(up, u, w), add(up, u, -w));
        }
      });
    });
    afar(m, () =>
      m.part('drum_hoop', o.hoop, (t) =>
        lathe(
          t,
          [
            [r + 0.02, h - hoop * 1.6],
            [r + 0.3, h],
            [r - 0.3, h],
          ],
          8,
        ),
      ),
    );
    if (o.windows) {
      const [low, high] = [level(plan(ngon(n, r)), h * 0.34), level(plan(ngon(n, r)), h * 0.66)];
      for (let i = 0; i < n; i++) {
        const f = facet(low, high, i);
        const c = mix(f[0]!, f[2]!, 0.5);
        const e = unit(add(f[1]!, f[0]!, -1));
        const s = Math.min(h * 0.12, r * 0.12);
        m.in('window', () => {
          for (const [name, role, k, by] of [
            ['window_frame', 'frame', s * 1.35, 0.1],
            ['window_glass', 'glass', s, 0.14],
          ] as const)
            m.part(name, role as Role, (t) => {
              const ring = Array.from({ length: 6 }, (_, j) => {
                const g = ((j + 0.5) * TURN) / 6;
                return add(add(c, e, cos(g) * k), [0, 1, 0], sin(g) * k);
              });
              inset(t, ring, 1, by);
            });
        });
      }
    }
  },
});

const PITCH = { flat: 6, low: 20, high: 50, steep: 66 } as const;

/** A pop gun on a turning stand: a cork on a string in the end of each barrel, and a wooden stock if it is a big one. */
export const popgun = piece({
  id: 'war_popgun',
  name: 'Pop gun',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    l: size('Length of the barrel', 5, 2, 12),
    r: size('Radius', 0.6, 0.25, 1.5, 0.05),
    n: count('Barrels', 1, 1, 2),
    pitch: pick('Pointing', ['flat', 'low', 'high', 'steep'], 'low'),
    stand: size('Height of the stand', 1.25, 0.5, 4),
    skin: pick('Barrel', COLOUR, 'metal'),
    band: pick('Bands', COLOUR, 'sign'),
    cork: pick('Cork', COLOUR, 'awning'),
    base: pick('Stand', COLOUR, 'accent'),
    stock: yes('Stock and trigger', false),
  },
  build(o, m) {
    const { l, r } = o;
    const a = PITCH[o.pitch] * RAD;
    const d: V3 = [0, sin(a), -cos(a)];
    const wide = o.n === 2 ? r * 2.3 : 0;
    const w = r * 1.5 + wide / 2 + 0.25;
    const y = o.stand + r * 1.5;
    m.part('turret_ring', o.band, (t) =>
      lathe(
        t,
        [
          [w * 1.3, 0],
          [w * 1.3, 0.3],
          [0, 0.3],
        ],
        10,
      ),
    );
    m.part('turret', o.base, (t) => {
      lathe(
        t,
        [
          [w * 1.1, 0.28],
          [w * 0.95, o.stand * 0.7 + 0.28],
          [0, o.stand * 0.7 + 0.28],
        ],
        10,
      );
      // Its two cheeks, the barrel slung between them.
      const c = r * 0.55 + 0.1;
      for (const q of [-1, 1])
        prismX(
          t,
          [
            [-w * 0.8, o.stand * 0.6],
            [w * 0.8, o.stand * 0.6],
            [r * 0.7, y + r * 0.7],
            [-r * 0.7, y + r * 0.7],
          ],
          q > 0 ? w - c : -w,
          q > 0 ? w : -w + c,
        );
    });
    const s = 10;
    for (let k = 0; k < o.n; k++) {
      const at: V3 = [o.n === 2 ? (k - 0.5) * wide : 0, y, 0];
      near(m, () => {
        m.part('barrel', o.skin, (t) =>
          spindle(
            t,
            at,
            d,
            [
              [0, -r * 2.2],
              [r * 0.8, -r * 2],
              [r * 1.2, -r * 1],
              [r * 1.2, l * 0.28],
              [r, l * 0.32],
              [r, l],
              [0, l],
            ],
            s,
          ),
        );
        m.part('barrel_band', o.band, (t) =>
          spindle(
            t,
            at,
            d,
            [
              [r * 1.16, l * 0.22],
              [r * 1.36, l * 0.22],
              [r * 1.36, l * 0.22 + r * 0.5],
              [r * 1.0, l * 0.22 + r * 0.5 + 0.1],
            ],
            s,
          ),
        );
        m.part('muzzle', o.band, (t) =>
          spindle(
            t,
            at,
            d,
            [
              [r * 0.98, l - r * 0.9],
              [r * 1.3, l - r * 0.7],
              [r * 1.3, l],
              [r * 0.7, l],
            ],
            s,
          ),
        );
        m.part('cork', o.cork, (t) =>
          spindle(
            t,
            at,
            d,
            [
              [r * 0.8, l - 0.02],
              [r * 1.05, l + r * 1.5],
              [r * 0.85, l + r * 1.75],
              [0, l + r * 1.75],
            ],
            8,
          ),
        );
        m.part('cork_string', 'trim', (t) => {
          const side: V3 = [1, 0, 0];
          const p = add(add(at, d, l + r * 1.6), side, r * 0.8);
          const e = add(add(at, d, l * 0.24), side, r * 1.1);
          const low = add(mix(p, e, 0.45), [0, -1, 0], r * 1.9);
          const th = Math.max(0.04, r * 0.07);
          rod(t, p, low, th, 3);
          m.part('cork_string', 'trim', (t) => rod(t, low, e, th, 3));
        });
      });
      afar(m, () => {
        m.part('barrel', o.skin, (t) =>
          spindle(
            t,
            at,
            d,
            [
              [r * 0.8, -r],
              [r * 0.8, l],
            ],
            4,
          ),
        );
        m.part('cork', o.cork, (t) =>
          spindle(
            t,
            at,
            d,
            [
              [r * 0.85, l],
              [r * 0.85, l + r * 1.7],
              [0, l + r * 1.75],
            ],
            4,
          ),
        );
      });
    }
    if (o.stock)
      m.part('stock', 'wood', (t) => {
        const up: V3 = [0, d[2] * -1, d[1]];
        const p = (along: number, high: number): P2 => {
          const q = add(add([0, y, 0], d, along), up, high);
          return [q[2], q[1]];
        };
        prismX(
          t,
          [
            p(-r * 1.2, -r * 0.9),
            p(-r * 1.2, r * 0.9),
            p(-l * 0.42, r * 0.55),
            p(-l * 0.72, r * 0.9),
            p(-l * 0.72, -r * 2.1),
            p(-l * 0.5, -r * 1.7),
          ],
          -r * 0.55,
          r * 0.55,
        );
      });
  },
});

/** A quay wall down into the water behind it, flat on top, with a kerb and posts to tie up to. */
export const quay = piece({
  id: 'war_quay',
  name: 'Quay',
  shelf: 'garden',
  sits: 'ground',
  params: {
    w: size('Length', 16, 2, 48),
    d: size('Depth', 1.5, 1, 20),
    down: size('How far down', 3, 1, 8),
    posts: count('Posts', 2, 0, 9),
    skin: pick('Stone', WALLS, 'wall_alt'),
    kerb: pick('Kerb', COLOUR, 'trim'),
  },
  build(o, m) {
    const [x, z] = [o.w / 2, o.d / 2];
    m.part('quay', o.skin, (t) => box(t, -x, x, -o.down, 0.08, -z, z, ['y+']));
    m.part('quay_deck', 'paving', (t) => box(t, -x, x, 0, 0.08, -z, z, ['y-', 'x-', 'x+', 'z-', 'z+']));
    m.part('quay_edge', o.kerb, (t) => box(t, -x, x, 0.08, 0.4, z - 0.45, z, ['y-']));
    if (o.posts)
      m.part('bollard', 'metal', (t) => {
        for (let i = 0; i < o.posts; i++)
          lathe(
            t,
            [
              [0.2, 0.08],
              [0.18, 0.75],
              [0.34, 0.85],
              [0.3, 1.05],
              [0, 1.1],
            ],
            6,
            ((i + 0.5) / o.posts - 0.5) * o.w,
            z - 0.95,
          );
      });
  },
});

/** A great lamp on a stand, that throws a beam of its own colour at night. */
export const searchlight = piece({
  id: 'war_searchlight',
  name: 'Searchlight',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    r: size('Radius', 0.75, 0.25, 3),
    h: size('Height of the stand', 1, 0.25, 6),
    skin: pick('Case', COLOUR, 'accent'),
    stand: pick('Stand', COLOUR, 'metal'),
  },
  build(o, m) {
    const { r } = o;
    const at: V3 = [0, o.h + r * 0.9, r * 0.35];
    const d: V3 = unit([0, 0.5, -1]);
    m.part('searchlight_base', o.stand, (t) =>
      lathe(
        t,
        [
          [r * 0.8, 0],
          [r * 0.35, o.h * 0.6],
          [r * 0.35, o.h + r * 0.4],
          [0, o.h + r * 0.4],
        ],
        6,
      ),
    );
    m.part('searchlight_case', o.skin, (t) =>
      spindle(
        t,
        at,
        d,
        [
          [0, -r * 0.7],
          [r * 0.75, -r * 0.35],
          [r * 1.05, r * 0.5],
          [r * 1.05, r * 0.8],
          [0, r * 0.8],
        ],
        8,
      ),
    );
    m.part('searchlight', 'light', (t) => cap(t, about(add(at, d, r * 0.8 + 0.04), d, r * 0.95, 8), d));
  },
});

/** Two drumsticks crossed, leaning on something as high as they say. */
export const drumsticks = piece({
  id: 'war_sticks',
  name: 'Drumsticks',
  shelf: 'garden',
  sits: 'ground',
  params: {
    l: size('Length', 6, 2, 14),
    h: size('Leaning at', 3, 1, 10),
    skin: pick('Colour', COLOUR, 'wood'),
  },
  build(o, m) {
    const r = 0.1 + o.l * 0.012;
    const rise = Math.min(o.h, o.l * 0.8);
    const out = Math.sqrt(o.l * o.l - rise * rise) * 0.55;
    m.part('drumstick', o.skin, (t) => {
      for (const q of [-1, 1]) {
        const a: V3 = [q * o.l * 0.3, r, -out - (q > 0 ? r * 2.2 : 0)];
        const b: V3 = [-q * o.l * 0.3, rise + r, 0 - (q > 0 ? r * 2.2 : 0)];
        rod(t, a, b, r, 5);
        const d = unit(add(b, a, -1));
        spindle(
          t,
          add(b, d, -r),
          d,
          [
            [0, 0],
            [r * 1.9, r * 1.4],
            [r * 1.9, r * 2.6],
            [0, r * 4],
          ],
          6,
        );
      }
    });
  },
});

// ---------------------------------------------------------------- masts, the radar's ear, the rockets

/** A round mast in stripes, thinner at the top, to carry something. */
export const mast = piece({
  id: 'war_mast',
  name: 'Striped mast',
  shelf: 'walls',
  sits: 'ground',
  params: {
    r: size('Radius at the foot', 2.5, 0.25, 8),
    top: size('Radius at the top', 1.75, 0.25, 8),
    h: size('Height', 12, 2, 48),
    stripes: count('Stripes', 5, 1, 13),
    sides: count('Sides', 10, 4, 14),
    a: pick('Colour', WALLS, 'awning'),
    b: pick('And', WALLS, 'trim'),
    deck: pick('Top', WALLS, 'trim'),
  },
  build(o, m) {
    const at = (y: number) => o.r + ((o.top - o.r) * y) / o.h;
    const stripe = (t: Tris, k: number, n: number, sides: number) => {
      for (let i = k; i < n; i += 2) {
        const [p, q] = [(i / n) * o.h, ((i + 1) / n) * o.h];
        lathe(
          t,
          [
            [at(p), p],
            [at(q), q],
          ],
          sides,
        );
      }
    };
    near(m, () => {
      for (const k of [0, 1])
        if (k < o.stripes) m.part('mast', k ? o.b : o.a, (t) => stripe(t, k, o.stripes, o.sides));
    });
    const few = Math.min(5, o.stripes);
    afar(m, () => {
      for (const k of [0, 1])
        if (k < few) m.part('mast', k ? o.b : o.a, (t) => stripe(t, k, few, Math.min(6, o.sides)));
    });
    m.part('mast_deck', o.deck, (t) => {
      const e = 0.3 + o.top * 0.12;
      lathe(
        t,
        [
          [0, o.h - 0.05],
          [o.top + e, o.h - 0.05],
          [o.top + e, o.h + 0.3],
          [0, o.h + 0.3],
        ],
        o.sides,
      );
    });
  },
});

/** Triangles leaned back about a level line from left to right, by degrees. */
function leaned(out: Tris, t: Tris, degrees: number, y = 0, z = 0): void {
  const [c, s] = [cos(degrees * RAD), sin(degrees * RAD)];
  for (let i = 0; i < t.length; i += 3) {
    const [b, d] = [t[i + 1]! - y, t[i + 2]! - z];
    out.push(t[i]!, y + b * c - d * s, z + b * s + d * c);
  }
}

/** The outline of a ribbon as wide as it says along a way of points. */
function ribbonOf(way: readonly P2[], wide: readonly number[]): P2[] {
  const side = (s: number): P2[] =>
    way.map((p, i) => {
      const [a, b] = [way[Math.max(0, i - 1)]!, way[Math.min(way.length - 1, i + 1)]!];
      const l = hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [p[0] - ((b[1] - a[1]) / l) * s * wide[i]!, p[1] + ((b[0] - a[0]) / l) * s * wide[i]!];
    });
  return [...side(1), ...side(-1).reverse()];
}

const EAR: P2[] = [
  [-0.12, -1],
  [0.16, -0.97],
  [0.32, -0.74],
  [0.34, -0.42],
  [0.6, -0.02],
  [0.72, 0.4],
  [0.58, 0.78],
  [0.24, 0.98],
  [-0.16, 0.95],
  [-0.44, 0.68],
  [-0.52, 0.24],
  [-0.42, -0.2],
  [-0.4, -0.6],
  [-0.32, -0.88],
];

/** A great ear on a turning stand, listening for what is coming. */
export const ear = piece({
  id: 'war_ear',
  name: 'Giant ear',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    h: size('Height', 8, 3, 16),
    stand: size('Height of the stand', 1.25, 0.5, 6),
    lean: count('Leaning back', 18, 0, 40),
    skin: pick('Ear', COLOUR, 'wood'),
    inner: pick('Inside it', COLOUR, 'awning'),
    base: pick('Stand', COLOUR, 'metal'),
  },
  build(o, m) {
    const s = o.h / 2;
    const y = o.stand + s * 0.96;
    const thick = o.h * 0.1;
    m.part('radar_base', o.base, (t) => {
      const r = o.h * 0.17;
      lathe(
        t,
        [
          [r, 0],
          [r, o.stand * 0.45],
          [r * 0.55, o.stand * 0.6],
          [r * 0.55, o.stand + s * 0.02],
          [0, o.stand + s * 0.02],
        ],
        8,
      );
    });
    const lay = (t: Tris, line: readonly P2[], from: number, to: number, open: boolean) => {
      const flat: Tris = [];
      prismZ(
        flat,
        line.map(([a, b]): P2 => [a * s, y + b * s]),
        -to,
        -from,
        open ? { open: 'end' } : {},
      );
      leaned(t, flat, o.lean, o.stand);
    };
    // It turns from one side to the other, listening.
    m.turn({ at: [0, 0, 0], axis: [0, 1, 0], by: 'power', rate: 1.5, swing: 0.8 }, () => {
      m.part('radar_dish', o.skin, (t) => lay(t, EAR, -thick, thick, false));
      const bowl = EAR.slice(3, 12).map(([a, b]): P2 => [0.09 + (a - 0.09) * 0.76, 0.14 + (b - 0.14) * 0.78]);
      afar(m, () => m.part('radar_bowl', o.inner, (t) => lay(t, bowl, thick - 0.02, thick + 0.08, true)));
      near(m, () => {
        m.part('radar_bowl', o.inner, (t) => lay(t, bowl, thick - 0.02, thick + 0.08, true));
        m.part('radar_curl', o.skin, (t) => {
          const way: P2[] = [
            [-0.2, 0.52],
            [0.1, 0.62],
            [0.34, 0.42],
            [0.36, 0.12],
            [0.16, -0.12],
            [-0.02, -0.34],
          ];
          lay(t, ribbonOf(way, [0.05, 0.09, 0.1, 0.1, 0.09, 0.05]), thick, thick * 1.9, true);
        });
      });
    });
  },
});

/** Firework rockets in a crate that points them at the sky: noses in three colours, their sticks behind them. */
export const rockets = piece({
  id: 'war_rockets',
  name: 'Crate of rockets',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    n: count('Across', 3, 1, 5),
    rows: count('Rows', 2, 1, 3),
    l: size('Length of a rocket', 6, 2, 12),
    r: size('Radius', 0.65, 0.25, 1.5, 0.05),
    pitch: pick('Pointing', ['flat', 'low', 'high', 'steep'], 'steep'),
    crate: pick('Crate', COLOUR, 'accent'),
    a: pick('Noses', COLOUR, 'awning'),
    b: pick('And', COLOUR, 'sign'),
    c: pick('And also', COLOUR, 'door'),
    body: pick('Rockets', COLOUR, 'trim'),
  },
  build(o, m) {
    const { l, r } = o;
    const a = PITCH[o.pitch] * RAD;
    const d: V3 = [0, sin(a), -cos(a)];
    const up: V3 = [0, -d[2], d[1]];
    const step = r * 2.7;
    const [wide, high] = [(o.n * step) / 2 + 0.3, (o.rows * step) / 2 + 0.3];
    // The crate's back corner stands on what it stands on.
    const deep = l * 0.52;
    const y = high * up[1] + 0.4;
    const mid: V3 = [0, y, 0];
    m.part('launcher', o.crate, (t) => {
      const ring = (s: number, by = 0): V3[] =>
        [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].map(([p, q]) => add(add(add(mid, d, s), [1, 0, 0], -p! * (wide - by)), up, q! * (high - by)));
      const [p, q, e, floor] = [ring(0), ring(deep), ring(deep, 0.2), ring(deep - 0.5, 0.2)];
      loft(t, [p, q, e, floor]);
      cap(t, p, [-d[0], -d[1], -d[2]]);
      cap(t, floor, d);
    });
    m.part('launcher_stand', 'metal', (t) => {
      const z = Math.min(1.2, high * 0.8);
      for (const s of [-1, 1])
        prismX(
          t,
          [
            [-z - 0.5, 0],
            [z + 0.5, 0],
            [z * 0.5 - d[2] * -deep * 0.5, y + d[1] * deep * 0.5],
            [-z * 0.5 - d[2] * -deep * 0.5, y + d[1] * deep * 0.5],
          ],
          s > 0 ? wide - 0.05 : -wide - 0.3,
          s > 0 ? wide + 0.3 : -wide + 0.05,
        );
    });
    const each = (f: (at: V3, k: number) => void) => {
      for (let j = 0; j < o.rows; j++)
        for (let i = 0; i < o.n; i++)
          f(add(add(mid, [1, 0, 0], (i - (o.n - 1) / 2) * step), up, (j - (o.rows - 1) / 2) * step), i + j);
    };
    const from = deep - 0.6;
    const nose = r * 2.4;
    const skins = [o.a, o.b, o.c];
    near(m, () => {
      m.part('rocket', o.body, (t) =>
        each((at) =>
          spindle(
            t,
            at,
            d,
            [
              [r, from],
              [r, l],
            ],
            8,
          ),
        ),
      );
      for (const k of [0, 1, 2])
        m.part('rocket_nose', skins[k]!, (t) =>
          each((at, i) => {
            if (i % 3 !== k) return;
            spindle(
              t,
              at,
              d,
              [
                [r * 0.98, l],
                [r * 1.45, l + 0.02],
                [0, l + nose],
              ],
              8,
            );
            const s = Math.min(l * 0.16, l - from - 0.3);
            if (s > 0.2)
              spindle(
                t,
                at,
                d,
                [
                  [r, l - s * 2],
                  [r + 0.07, l - s * 2],
                  [r + 0.07, l - s],
                  [r, l - s],
                ],
                8,
              );
          }),
        );
    });
    afar(m, () => {
      for (const k of [0, 1, 2])
        m.part('rocket_nose', skins[k]!, (t) =>
          each((at, i) => {
            if (i % 3 === k)
              spindle(
                t,
                at,
                d,
                [
                  [r * 1.1, l - 0.5],
                  [0, l + nose],
                ],
                4,
              );
          }),
        );
    });
  },
});

// ---------------------------------------------------------------- the shield generator, the works, the lab, the depot

/** A bottle of bubble mixture with its wand in it, a bubble in the ring of the wand just about to go. */
export const bubbles = piece({
  id: 'war_bubbles',
  name: 'Bubble bottle',
  shelf: 'walls',
  sits: 'ground',
  params: {
    r: size('Radius of the bottle', 5, 2, 10),
    h: size('Height of the bottle', 7, 3, 16),
    ring: size('Radius of the ring', 3.25, 1.5, 7),
    skin: pick('Bottle', WALLS, 'wall'),
    lid: pick('Neck', COLOUR, 'sign'),
    wand: pick('Wand', COLOUR, 'awning'),
    label: pick('Label', COLOUR, 'trim'),
  },
  build(o, m) {
    const { r, h } = o;
    const n = 12;
    const neck = r * 0.5;
    m.part('bottle', o.skin, (t) =>
      lathe(
        t,
        [
          [r, 0],
          [r, h * 0.72],
          [r * 0.86, h * 0.88],
          [neck, h],
          [0, h],
        ],
        n,
      ),
    );
    m.part('bottle_neck', o.lid, (t) =>
      lathe(
        t,
        [
          [neck - 0.1, h - 0.05],
          [neck + 0.35, h - 0.05],
          [neck + 0.35, h + r * 0.24],
          [neck - 0.15, h + r * 0.24],
          [neck - 0.15, h + r * 0.12],
          [0, h + r * 0.12],
        ],
        n,
      ),
    );
    near(m, () => {
      m.part('bottle_label', o.label, (t) =>
        lathe(
          t,
          [
            [r - 0.02, h * 0.16],
            [r + 0.14, h * 0.16],
            [r + 0.14, h * 0.24],
            [r - 0.02, h * 0.24],
          ],
          n,
        ),
      );
      m.part('bottle_label', o.label, (t) =>
        lathe(
          t,
          [
            [r - 0.02, h * 0.62],
            [r + 0.14, h * 0.62],
            [r + 0.14, h * 0.7],
            [r - 0.02, h * 0.7],
          ],
          n,
        ),
      );
    });
    const [low, high] = [level(plan(ngon(n, r)), h * 0.3), level(plan(ngon(n, r)), h * 0.56)];
    for (let i = 0; i < n; i++) {
      const f = facet(low, high, i);
      // (The one that looks at the road has the door.)
      if (f.every((p) => p[2] < -r * 0.9)) continue;
      m.in('window', () => {
        m.part('window_frame', 'frame', (t) => inset(t, f, 0.72, 0.05));
        m.part('window_glass', 'glass', (t) => inset(t, f, 0.52, 0.1));
      });
    }
    // The wand: a stick out of the neck, and the ring.
    const R = o.ring;
    const at = h + r * 0.12;
    const c = at + 1 + R * 1.1;
    const w = R * 0.13;
    const thick = Math.max(0.2, R * 0.14);
    const ringOf = (k: number, z: number, s: number): V3[] =>
      Array.from({ length: s }, (_, i) => {
        const g = ((i + 0.5) * TURN) / s;
        return [cos(g) * k, c + sin(g) * k, z];
      });
    const hoop = (t: Tris, s: number) =>
      loft(t, [
        ringOf(R - w, -thick, s),
        ringOf(R + w, -thick, s),
        ringOf(R + w, thick, s),
        ringOf(R - w, thick, s),
        ringOf(R - w, -thick, s),
      ]);
    m.part('wand', o.wand, (t) => box(t, -thick, thick, at - 0.1, c - R, -thick, thick, ['y-']));
    near(m, () => m.part('wand', o.wand, (t) => hoop(t, 14)));
    afar(m, () => m.part('wand', o.wand, (t) => hoop(t, 7)));
    const ball = (t: Tris, s: number, rows: readonly P2[]) =>
      spindle(
        t,
        [0, c, 0],
        [0, 1, 0],
        rows.map(([a, b]): P2 => [a * R * 0.92, b * R * 0.92]),
        s,
      );
    near(m, () =>
      m.part('shield_emitter', 'glass', (t) =>
        ball(t, 10, [
          [0, -1],
          [0.66, -0.74],
          [0.97, -0.24],
          [0.97, 0.24],
          [0.66, 0.74],
          [0, 1],
        ]),
      ),
    );
    afar(m, () =>
      m.part('shield_emitter', 'glass', (t) =>
        ball(t, 8, [
          [0, -1],
          [0.72, -0.7],
          [0.98, 0],
          [0.72, 0.7],
          [0, 1],
        ]),
      ),
    );
    // Where the light catches it.
    near(m, () =>
      m.part('bubble_shine', 'trim', (t) => {
        const of = (a: number, b: number) =>
          about([0, c + b * R * 0.92, 0], [0, 1, 0], (a * R * 0.92) / cos(Math.PI / 10), 10);
        inset(t, facet(of(0.97, 0.24), of(0.66, 0.74), 6), 0.5, 0.05);
      }),
    );
  },
});

/** The key of a wind-up toy, standing out of whatever it winds. */
export const windKey = piece({
  id: 'war_key',
  name: 'Wind-up key',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    r: size('Radius of a wing', 2.5, 0.75, 8),
    h: size('Height of the shaft', 3, 0.5, 14),
    skin: pick('Colour', COLOUR, 'sign'),
    foot: pick('Foot', COLOUR, 'awning'),
  },
  build(o, m) {
    const { r, h } = o;
    const [w, s] = [r * 0.2, r * 0.3];
    m.part('key_foot', o.foot, (t) =>
      lathe(
        t,
        [
          [s * 2.6, 0],
          [s * 2.2, s],
          [0, s],
        ],
        8,
      ),
    );
    // Running down, against the way it was wound.
    m.turn({ at: [0, 0, 0], axis: [0, 1, 0], by: 'power', rate: turnsFor(r * 2, 1, 4) }, () => {
      m.part('key_shaft', o.skin, (t) =>
        lathe(
          t,
          [
            [s, s - 0.1],
            [s, h + r * 1.4],
            [0, h + r * 1.4],
          ],
          6,
        ),
      );
      const c = h + r * 0.95;
      const wing = (t: Tris, q: number, n: number) => {
        const at = (k: number, z: number): V3[] =>
          Array.from({ length: n }, (_, i) => {
            const g = ((i + 0.5) * TURN) / n;
            return [q * (r * 0.95 + s * 0.6) + cos(g) * k, c + sin(g) * k * 0.92, z];
          });
        loft(t, [at(r * 0.52, -w), at(r, -w), at(r, w), at(r * 0.52, w), at(r * 0.52, -w)]);
      };
      for (const [make, n] of [
        [near, 12],
        [afar, 7],
      ] as const)
        make(m, () =>
          m.part('key_wing', o.skin, (t) => {
            wing(t, -1, n);
            wing(t, 1, n);
          }),
        );
    });
  },
});

/** A coiled spring, standing. */
export const spring = piece({
  id: 'war_spring',
  name: 'Spring',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    r: size('Radius', 1.75, 0.5, 6),
    h: size('Height', 9, 1.5, 24),
    turns: count('Turns', 5, 2, 9),
    thick: size('Wire', 0.3, 0.1, 1, 0.05),
    skin: pick('Colour', COLOUR, 'metal'),
  },
  build(o, m) {
    const w = Math.min(o.thick, o.r * 0.4, (o.h / o.turns) * 0.3);
    const coil = (t: Tris, a: number) => {
      const n = o.turns * a;
      const rings = Array.from({ length: n + 1 }, (_, i): V3[] => {
        const g = (i * TURN) / a;
        const y = w + ((o.h - 2 * w) * i) / n;
        const at = (dr: number, dy: number): V3 => [cos(g) * (o.r + dr), y + dy, sin(g) * (o.r + dr)];
        // Going round from +x to +z, seen from behind where it is going.
        return [at(w, -w), at(w, w), at(-w, w), at(-w, -w)];
      });
      loft(t, rings);
      const [p, q] = [rings[0]!, rings[n]!];
      quad(t, p[3]!, p[2]!, p[1]!, p[0]!);
      quad(t, q[0]!, q[1]!, q[2]!, q[3]!);
    };
    near(m, () => m.part('spring', o.skin, (t) => coil(t, 8)));
    afar(m, () =>
      m.part('spring', o.skin, (t) =>
        lathe(
          t,
          [
            [o.r, 0],
            [o.r, o.h],
          ],
          5,
        ),
      ),
    );
  },
});

/** A boxing glove, its cuff down. */
export const glove = piece({
  id: 'war_glove',
  name: 'Boxing glove',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    h: size('Height', 7, 2, 16),
    skin: pick('Glove', COLOUR, 'awning'),
    cuff: pick('Cuff', COLOUR, 'trim'),
  },
  build(o, m) {
    const s = o.h / 10;
    const ring = (y: number, a: number, b: number, x = 0, z = 0): V3[] =>
      level(oval(10, a * s, b * s), y * s).map(([p, q, e]) => [p + x * s, q, e + z * s]);
    m.part('glove_cuff', o.cuff, (t) => {
      const [a, b] = [ring(0, 2.3, 1.9), ring(2.6, 2.1, 1.75)];
      cap(t, a, [0, -1, 0]);
      loft(t, [a, b]);
      cap(t, b, [0, 1, 0]);
    });
    m.part('glove', o.skin, (t) => {
      const rings = [
        ring(2.3, 1.95, 1.6),
        ring(3.4, 2.7, 2.1, -0.2, -0.1),
        ring(5.8, 3.5, 2.8, -0.35, -0.35),
        ring(8.2, 3.3, 2.7, -0.35, -0.6),
        ring(9.6, 2, 1.6, -0.35, -0.7),
      ];
      cap(t, rings[0]!, [0, -1, 0]);
      loft(t, [...rings, [[-0.35 * s, o.h, -0.7 * s]]]);
      // The thumb, up the front of the fist.
      spindle(
        t,
        [2.9 * s, 3.3 * s, -1.3 * s],
        [-0.3, 1, -0.5],
        [
          [0, -0.3 * s],
          [1.05 * s, 0.2 * s],
          [1.35 * s, 1.6 * s],
          [1.25 * s, 3.2 * s],
          [0.7 * s, 4.1 * s],
          [0, 4.3 * s],
        ],
        7,
      );
    });
    // Its laces, on the back of the cuff's front.
    near(m, () =>
      m.part('glove_lace', o.skin, (t) => {
        for (const y of [0.55, 1.25, 1.95])
          box(t, -0.9 * s, 0.9 * s, (y - 0.13) * s, (y + 0.13) * s, -1.98 * s, -1.6 * s);
      }),
    );
  },
});

const SPANNER: P2[] = (() => {
  // One end of it, jaws and all; the other is this turned about.
  const end: P2[] = [
    [0.075, 0.6],
    [0.15, 0.68],
    [0.2, 0.78],
    [0.19, 0.9],
    [0.13, 1],
    [0.075, 0.96],
    [0.08, 0.82],
    [0, 0.76],
    [-0.08, 0.82],
    [-0.075, 0.96],
    [-0.13, 1],
    [-0.19, 0.9],
    [-0.2, 0.78],
    [-0.15, 0.68],
    [-0.075, 0.6],
  ];
  return [...end, ...end.map(([x, y]): P2 => [-x, -y])];
})();

/** A spanner as long as a house, lying on a roof or standing on end. */
export const spanner = piece({
  id: 'war_spanner',
  name: 'Giant spanner',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    l: size('Length', 20, 4, 40),
    thick: size('Thickness', 0.75, 0.25, 3),
    lies: yes('Lies down', true),
    skin: pick('Colour', COLOUR, 'awning'),
  },
  build(o, m) {
    const s = o.l / 2;
    m.part('spanner', o.skin, (t) =>
      o.lies
        ? prismY(
            t,
            SPANNER.map(([x, y]): P2 => [y * s, x * s * 1.25]),
            0,
            o.thick,
          )
        : prismZ(
            t,
            SPANNER.map(([x, y]): P2 => [x * s * 1.25, (y + 1) * s]),
            -o.thick / 2,
            o.thick / 2,
          ),
    );
  },
});

/** Tyres in a heap, one on the other. */
export const tyres = piece({
  id: 'war_tyres',
  name: 'Tyres',
  shelf: 'garden',
  sits: 'ground',
  params: {
    r: size('Radius', 0.75, 0.5, 3),
    n: count('High', 3, 1, 6),
    skin: pick('Colour', COLOUR, 'metal'),
    band: pick('And', COLOUR, 'metal'),
  },
  build(o, m) {
    const h = o.r * 0.62;
    near(m, () => {
      for (let k = 0; k < o.n; k++)
        m.part('tyre', k % 2 ? o.band : o.skin, (t) =>
          lathe(
            t,
            [
              ...(k ? [[o.r * 0.55, k * h] as P2] : []),
              [o.r * 0.9, k * h],
              [o.r, (k + 0.5) * h],
              [o.r * 0.9, (k + 1) * h],
              [o.r * 0.55, (k + 1) * h],
              [o.r * 0.5, (k + 0.6) * h],
              [0, (k + 0.6) * h],
            ],
            8,
          ),
        );
    });
    if (o.r >= 1.25)
      afar(m, () =>
        m.part('tyre', o.skin, (t) =>
          lathe(
            t,
            [
              [o.r, 0],
              [o.r, o.n * h],
              [0, o.n * h],
            ],
            6,
          ),
        ),
      );
  },
});

/** A toy tank with a cork in its gun and a key in its back. */
export const toyTank = piece({
  id: 'war_tank',
  name: 'Toy tank',
  shelf: 'garden',
  sits: 'top',
  params: {
    l: size('Length', 5, 2, 14),
    skin: pick('Colour', COLOUR, 'accent'),
    top: pick('Turret', COLOUR, 'accent'),
    tracks: pick('Tracks', COLOUR, 'metal'),
    cork: pick('Cork', COLOUR, 'awning'),
  },
  build(o, m) {
    const s = o.l / 10;
    m.part('tank_track', o.tracks, (t) => {
      for (const q of [-1, 1])
        prismX(
          t,
          [
            [-3.6 * s, 0],
            [3.6 * s, 0],
            [4.6 * s, 1.1 * s],
            [3.9 * s, 2.2 * s],
            [-3.9 * s, 2.2 * s],
            [-4.6 * s, 1.1 * s],
          ],
          (q * 2.4 - 0.75) * s,
          (q * 2.4 + 0.75) * s,
        );
    });
    m.part('tank_body', o.skin, (t) =>
      prismX(
        t,
        [
          [-3.4 * s, 0.7 * s],
          [3.4 * s, 0.7 * s],
          [4 * s, 2.4 * s],
          [2.8 * s, 3.4 * s],
          [-3 * s, 3.4 * s],
          [-4.4 * s, 2.2 * s],
        ],
        -2.2 * s,
        2.2 * s,
      ),
    );
    m.part('tank_turret', o.top, (t) => {
      lathe(
        t,
        [
          [2.1 * s, 3.3 * s],
          [1.8 * s, 4.7 * s],
          [0.7 * s, 5.2 * s],
          [0, 5.2 * s],
        ],
        8,
      );
      rod(t, [0, 4.1 * s, -1.4 * s], [0, 4.5 * s, -5 * s], 0.42 * s, 6);
    });
    m.part('tank_cork', o.cork, (t) => rod(t, [0, 4.48 * s, -4.9 * s], [0, 4.56 * s, -5.7 * s], 0.5 * s, 6));
  },
});

/** A soap bubble resting where it landed. */
export const bubble = piece({
  id: 'war_bubble',
  name: 'Bubble',
  shelf: 'garden',
  sits: 'top',
  params: { r: size('Radius', 1, 0.5, 5) },
  build(o, m) {
    const { r } = o;
    m.part('bubble', 'glass', (t) =>
      lathe(
        t,
        [
          [r * 0.45, 0],
          [r, r * 0.6],
          [r, r * 1.25],
          [r * 0.55, r * 1.85],
          [0, r * 1.95],
        ],
        8,
      ),
    );
    near(m, () =>
      m.part('bubble_shine', 'trim', (t) => {
        const of = (a: number, b: number) => level(plan(ngon(8, r * a)), r * b);
        inset(t, facet(of(1, 1.25), of(0.55, 1.85), 5), 0.5, 0.05);
      }),
    );
  },
});

// ---------------------------------------------------------------- the four great works

/** A bent bar, `n` sides: round each of its points as it says, square to the way it goes in the plane of x and y. */
function hose(t: Tris, way: readonly V3[], radii: readonly number[], n: number, skip = 0, step = 1): void {
  const k = 1 / cos(Math.PI / n);
  const rings = way.map((p, i) => {
    const d = unit(add(way[Math.min(way.length - 1, i + 1)]!, way[Math.max(0, i - 1)]!, -1));
    const u: V3 = [0, 0, 1];
    const v = cross(d, u);
    if (radii[i]! < 1e-6) return [p];
    return Array.from({ length: n }, (_, j) => {
      const a = ((j + 0.5) * TURN) / n;
      return add(add(p, u, cos(a) * radii[i]! * k), v, sin(a) * radii[i]! * k);
    });
  });
  for (let i = skip; i + 1 < rings.length; i += step) loft(t, [rings[i]!, rings[i + 1]!]);
}

/** An umbrella put up over whatever it stands on: panels in two colours, gold at the ends of its ribs. */
export const umbrella = piece({
  id: 'war_umbrella',
  name: 'Giant umbrella',
  shelf: 'roofs',
  sits: 'top',
  params: {
    r: size('Radius', 14, 8, 20),
    h: size('Height of its edge', 10, 2, 30),
    rise: size('Rise', 6, 2, 8),
    panels: count('Panels', 8, 6, 12),
    pole: size('Radius of the pole', 1, 0.25, 4),
    a: pick('Colour', COLOUR, 'accent'),
    b: pick('And', COLOUR, 'trim'),
    tips: pick('Tips', COLOUR, 'sign'),
    stick: pick('Pole', COLOUR, 'trim'),
  },
  build(o, m) {
    const { r, h, rise } = o;
    const n = o.panels;
    const at = (k: number, i: number, down: number): V3 => {
      const a = (i * TURN) / n;
      return [
        sin(a) * r * k,
        h + rise * (1 - k * k * 0.92) * (1 - down * 0.04) - down * 0.3 - (k > 0.98 ? 0.3 : 0),
        -cos(a) * r * k,
      ];
    };
    const steps = [0.36, 0.7, 1];
    /** A panel, from the middle out; its hem hangs up between the ribs. */
    const panel = (t: Tris, i: number, down: number, rows: readonly number[]) => {
      const top: V3 = [0, h + rise * (1 - down * 0.04) - down * 0.3, 0];
      const flip = (a: V3, b: V3, c: V3) => (down ? tri(t, a, b, c) : tri(t, a, c, b));
      let last: [V3, V3] | null = null;
      for (const k of rows) {
        const [p, q] = [at(k, i, down), at(k, i + 1, down)];
        if (!last) flip(top, p, q);
        else if (k < 1) {
          flip(last[0], p, last[1]);
          flip(last[1], p, q);
        } else {
          const hem = mix(p, q, 0.5);
          hem[1] += rise * 0.14;
          flip(last[0], p, hem);
          flip(last[0], hem, last[1]);
          flip(last[1], hem, q);
        }
        last = [p, q];
      }
    };
    const rim = (t: Tris) => {
      for (let i = 0; i < n; i++) {
        const [p, q, u, v] = [at(1, i, 0), at(1, i + 1, 0), at(1, i, 1), at(1, i + 1, 1)];
        const [a, b] = [mix(p, q, 0.5), mix(u, v, 0.5)];
        a[1] += rise * 0.14;
        b[1] += rise * 0.14;
        quad(t, p, a, b, u);
        quad(t, a, q, v, b);
      }
    };
    near(m, () => {
      // All of it in the one colour, and every other panel laid over it in the other.
      m.part('umbrella', o.a, (t) => {
        for (let i = 0; i < n; i++) {
          panel(t, i, 0, steps);
          panel(t, i, 1, steps);
        }
        rim(t);
      });
      m.part('umbrella_panel', o.b, (t) => {
        // (Each panel is lifted whole, not face by face: the other colour must not show through at its creases.)
        const slope = (rise * 1.56) / r;
        const [out, up] = [0.07 * (slope / hypot(slope, 1)), 0.07 / hypot(slope, 1)];
        for (let i = 1; i < n; i += 2) {
          const a = ((i + 0.5) * TURN) / n;
          const by = [sin(a) * out, up, -cos(a) * out];
          const over: Tris = [];
          panel(over, i, 0, steps);
          over.forEach((v, k) => t.push(v + by[k % 3]!));
        }
      });
      m.part('umbrella_tip', o.tips, (t) => {
        for (let i = 0; i < n; i++) {
          const p = at(1, i, 0);
          const d = unit([p[0], -rise * 0.9, p[2]]);
          spindle(
            t,
            add(p, d, -0.4),
            d,
            [
              [0, 0],
              [r * 0.03, 0.1],
              [r * 0.03, 0.7],
              [0, 0.7 + r * 0.06],
            ],
            5,
          );
        }
      });
    });
    afar(m, () => {
      for (const k of [0, 1])
        m.part('umbrella', k ? o.b : o.a, (t) => {
          for (let i = k; i < n; i += 2) panel(t, i, 0, [0.5, 1]);
        });
    });
    m.part('umbrella_pole', o.stick, (t) =>
      lathe(
        t,
        [
          [o.pole, 0],
          [o.pole, h + rise * 0.96 - 0.4],
          [0, h + rise * 0.96 - 0.4],
        ],
        8,
      ),
    );
    m.part('umbrella_top', o.tips, (t) =>
      lathe(
        t,
        [
          [r * 0.13, h + rise * 0.96],
          [r * 0.1, h + rise + r * 0.05],
          [r * 0.045, h + rise + r * 0.09],
          [r * 0.045, h + rise + r * 0.16],
          [0, h + rise + r * 0.16],
        ],
        8,
      ),
    );
  },
});

/** A glass ball in a gold cup: where a shield comes from. */
export const emitter = piece({
  id: 'war_emitter',
  name: 'Glass ball in a cup',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    r: size('Radius', 2.5, 0.75, 6),
    cup: pick('Cup', COLOUR, 'sign'),
  },
  build(o, m) {
    const { r } = o;
    m.part('emitter_cup', o.cup, (t) => {
      lathe(
        t,
        [
          [r * 0.5, 0],
          [r * 0.35, r * 0.3],
          [r * 0.72, r * 0.72],
          [0, r * 0.75],
        ],
        8,
      );
      for (let i = 0; i < 4; i++) {
        const a = ((i + 0.5) * TURN) / 4;
        const p = (k: number, y: number): V3 => [cos(a) * r * k, y * r, sin(a) * r * k];
        rod(t, p(0.62, 0.62), p(1.1, 1.35), r * 0.09, 4);
        rod(t, p(1.08, 1.3), p(1.02, 1.95), r * 0.09, 4, r * 0.05);
      }
    });
    m.part('shield_emitter', 'glass', (t) =>
      lathe(
        t,
        [
          [0, r * 0.5],
          [r * 0.62, r * 0.66],
          [r * 0.98, r * 1.2],
          [r * 0.98, r * 1.75],
          [r * 0.62, r * 2.3],
          [0, r * 2.5],
        ],
        8,
      ),
    );
  },
});

/** A pair of wellington boots as tall as a door, left on the step. */
export const wellies = piece({
  id: 'war_wellies',
  name: 'Wellington boots',
  shelf: 'garden',
  sits: 'ground',
  params: {
    h: size('Height', 3, 1, 10),
    skin: pick('Colour', COLOUR, 'sign'),
    sole: pick('Sole', COLOUR, 'metal'),
  },
  build(o, m) {
    const s = o.h / 10;
    for (const q of [-1, 1]) {
      const x = q * 2.3 * s;
      const ring = (y: number, a: number, z0: number, z1: number): V3[] =>
        level(oval(8, a * s, ((z1 - z0) / 2) * s), y * s).map(([p, h, e]) => [
          p + x,
          h,
          e + ((z0 + z1) / 2) * s + (q > 0 ? 0.5 * s : 0),
        ]);
      m.part('welly', o.skin, (t) => {
        const rings = [
          ring(0.7, 1.75, -4.6, 1.9),
          ring(2.2, 1.7, -4.2, 1.8),
          ring(3.6, 1.55, -1.9, 1.7),
          ring(9.3, 1.85, -1.95, 1.95),
          ring(10, 1.95, -2.05, 2.05),
        ];
        cap(t, rings[0]!, [0, -1, 0]);
        loft(t, rings);
      });
      m.part('welly_sole', o.sole, (t) => {
        const [a, b] = [ring(0, 1.8, -4.8, 2.1), ring(0.8, 1.85, -4.8, 2.1)];
        loft(t, [a, b]);
        cap(t, b, [0, 1, 0]);
        cap(t, ring(10, 1.95, -2.05, 2.05), [0, 1, 0]);
      });
    }
  },
});

/** A dish on an arm out of a wall, its face to whoever it is listening to. */
export const dish = piece({
  id: 'war_dish',
  name: 'Dish on an arm',
  shelf: 'rooftop',
  sits: 'wall',
  params: {
    r: size('Radius', 2.5, 0.75, 8),
    arm: size('Arm', 1.5, 0.5, 8),
    skin: pick('Dish', COLOUR, 'trim'),
    horn: pick('Horn', COLOUR, 'sign'),
    base: pick('Arm’s colour', COLOUR, 'metal'),
  },
  build(o, m) {
    const { r } = o;
    const z = -o.arm;
    m.part('dish_arm', o.base, (t) => {
      const w = Math.max(0.15, r * 0.14);
      box(t, -w, w, -w, w, z - 0.1, 0.05, ['z+']);
    });
    m.part('radar_dish', o.skin, (t) =>
      spindle(
        t,
        [0, 0, z],
        [0, 0.12, -1],
        [
          [0, -r * 0.08],
          [r * 0.55, r * 0.06],
          [r, r * 0.42],
          [r * 0.94, r * 0.46],
          [r * 0.5, r * 0.18],
          [0, r * 0.06],
        ],
        10,
      ),
    );
    m.part('dish_horn', o.horn, (t) =>
      spindle(
        t,
        [0, 0, z],
        [0, 0.12, -1],
        [
          [r * 0.05, r * 0.065],
          [r * 0.05, r * 0.6],
          [r * 0.17, r * 0.62],
          [r * 0.17, r * 0.82],
          [0, r * 0.86],
        ],
        6,
      ),
    );
  },
});

/** A nightcap: a white brim, stripes, and its end flopped over with a pompom on it. */
export const nightcap = piece({
  id: 'war_nightcap',
  name: 'Nightcap',
  shelf: 'roofs',
  sits: 'top',
  params: {
    r: size('Radius', 5, 1.5, 12),
    h: size('Height', 9, 2, 20),
    a: pick('Colour', COLOUR, 'door'),
    b: pick('And', COLOUR, 'door'),
    brim: pick('Brim', COLOUR, 'trim'),
    ball: pick('Pompom', COLOUR, 'trim'),
  },
  build(o, m) {
    const { r, h } = o;
    const n = 10;
    m.part('cap_brim', o.brim, (t) =>
      lathe(
        t,
        [
          [r * 0.8, 0],
          [r * 1.12, 0],
          [r * 1.22, r * 0.18],
          [r * 1.12, r * 0.4],
          [r * 0.8, r * 0.42],
          [r * 0.8, 0],
        ],
        n,
      ),
    );
    const way: V3[] = [
      [0, r * 0.3, 0],
      [0, r * 0.3, 0],
      [0, h * 0.42, 0],
      [r * 0.14, h * 0.76, 0],
      [r * 0.6, h * 0.98, 0],
      [r * 1.16, h * 0.86, 0],
      [r * 1.42, h * 0.56, 0],
      [r * 1.46, h * 0.36, 0],
      [r * 1.46, h * 0.36, 0],
    ];
    const radii = [0, r * 1.02, r * 0.82, r * 0.6, r * 0.42, r * 0.28, r * 0.17, r * 0.12, 0];
    for (const k of [0, 1]) m.part('nightcap', k ? o.b : o.a, (t) => hose(t, way, radii, n, k, 2));
    m.part('cap_pompom', o.ball, (t) =>
      lathe(
        t,
        [
          [0, h * 0.36 - r * 0.5],
          [r * 0.26, h * 0.36 - r * 0.42],
          [r * 0.34, h * 0.36 - r * 0.14],
          [r * 0.22, h * 0.36 + r * 0.1],
          [0, h * 0.36 + r * 0.14],
        ],
        8,
        r * 1.46,
      ),
    );
  },
});

/** A sleeping face to put on a wall: shut eyes with lashes, a smile, rosy cheeks. */
export const sleeper = piece({
  id: 'war_sleeper',
  name: 'Sleeping face',
  shelf: 'walls',
  sits: 'wall',
  params: {
    w: size('Width', 5, 1.5, 14),
    out: size('Stands out', 0.2, 0.05, 1, 0.05),
    skin: pick('Lines', COLOUR, 'metal'),
    cheek: pick('Cheeks', COLOUR, 'awning'),
  },
  build(o, m) {
    const s = o.w / 2;
    const arc = (cx: number, cy: number, r: number, from: number, to: number, wide: number): P2[] => {
      const n = 5;
      const way = Array.from({ length: n }, (_, i): P2 => {
        const a = (from + ((to - from) * i) / (n - 1)) * RAD;
        return [cx + cos(a) * r, cy + sin(a) * r];
      });
      return ribbonOf(
        way,
        way.map((_, i) => wide * (i && i < n - 1 ? 1 : 0.6)),
      );
    };
    const draw = (t: Tris, line: readonly P2[]) =>
      prismZ(
        t,
        line.map(([x, y]): P2 => [x * s, y * s]),
        -o.out,
        0,
        { open: 'end' },
      );
    near(m, () =>
      m.stay(() =>
        m.part('face', o.skin, (t) => {
          for (const q of [-1, 1]) {
            draw(t, arc(q * 0.52, 0.5, 0.34, 200, 340, 0.06));
            for (const a of [225, 270, 315]) {
              const [c, e] = [cos(a * RAD), sin(a * RAD)];
              draw(
                t,
                ribbonOf(
                  [
                    [q * 0.52 + c * 0.36, 0.5 + e * 0.36],
                    [q * 0.52 + c * 0.56, 0.5 + e * 0.56],
                  ],
                  [0.045, 0.03],
                ),
              );
            }
          }
          draw(t, arc(0, -0.2, 0.36, 210, 330, 0.06));
        }),
      ),
    );
    // From far off: the same face in a few strokes.
    afar(m, () => {
      const stroke = (t: Tris, cx: number, cy: number, w: number, dip: number) =>
        cap(
          t,
          ribbonOf(
            [
              [cx - w, cy],
              [cx, cy - dip],
              [cx + w, cy],
            ],
            [0.09, 0.13, 0.09],
          ).map(([x, y]): V3 => [x * s, y * s, -o.out]),
          [0, 0, -1],
        );
      m.part('face', o.skin, (t) => {
        for (const q of [-1, 1]) stroke(t, q * 0.52, 0.42, 0.36, 0.26);
        stroke(t, 0, -0.34, 0.32, 0.2);
      });
    });
    near(m, () =>
      m.part('face_cheek', o.cheek, (t) => {
        for (const q of [-1, 1])
          draw(
            t,
            Array.from({ length: 8 }, (_, i): P2 => {
              const a = ((i + 0.5) * TURN) / 8;
              return [q * 0.78 + cos(a) * 0.17, -0.22 + sin(a) * 0.15];
            }),
          );
      }),
    );
  },
});

/** A crescent moon to hang on a wall or stand on a roof. */
export const moon = piece({
  id: 'war_moon',
  name: 'Moon',
  shelf: 'walls',
  sits: 'wall',
  params: {
    s: size('Size', 3, 0.75, 12),
    out: size('Stands out', 0.3, 0.1, 2, 0.05),
    skin: pick('Colour', COLOUR, 'sign'),
  },
  build(o, m) {
    const s = o.s / 2;
    m.part('moon', o.skin, (t) => {
      const line: P2[] = [];
      for (let i = 0; i <= 8; i++) {
        const a = (60 + (240 * i) / 8) * RAD;
        line.push([cos(a) * s, sin(a) * s]);
      }
      for (let i = 1; i < 6; i++) {
        const a = (292 - (224 * i) / 6) * RAD;
        line.push([s * 0.42 + cos(a) * s * 0.88, sin(a) * s * 0.88]);
      }
      prismZ(t, line, -o.out, 0, { open: 'end' });
    });
  },
});

/** A hoop to jump through, on end: its sides in two colours, a lamp in each, a strip of light round its face. */
export const hoop = piece({
  id: 'war_hoop',
  name: 'Conjuror’s hoop',
  shelf: 'walls',
  sits: 'ground',
  params: {
    r: size('Radius inside', 11.5, 3, 16),
    wide: size('Width', 2, 0.75, 4),
    d: size('Depth', 3, 1, 8),
    sides: count('Sides', 20, 8, 24),
    up: size('Up in the air', 0, 0, 8),
    a: pick('Colour', COLOUR, 'awning'),
    b: pick('And', COLOUR, 'sign'),
  },
  build(o, m) {
    const c = o.up + o.r + o.wide;
    const ringOf = (k: number, z: number, n: number): V3[] =>
      Array.from({ length: n }, (_, i) => {
        const a = ((i + 0.5) * TURN) / n;
        const R = k / cos(Math.PI / n);
        return [cos(a) * R, c + sin(a) * R, z];
      });
    const [z, R] = [o.d / 2, o.r + o.wide];
    const turn = (n: number) => [
      ringOf(o.r, -z, n),
      ringOf(R, -z, n),
      ringOf(R, z, n),
      ringOf(o.r, z, n),
      ringOf(o.r, -z, n),
    ];
    const piecesOf = (t: Tris, n: number, from: number, step: number) => {
      const rings = turn(n);
      for (let j = 0; j + 1 < rings.length; j++)
        for (let i = from; i < n; i += step)
          quad(t, ...(facet(rings[j]!, rings[j + 1]!, i) as [V3, V3, V3, V3]));
    };
    near(m, () => {
      for (const k of [0, 1]) m.part('ring', k ? o.b : o.a, (t) => piecesOf(t, o.sides, k, 2));
    });
    afar(m, () => {
      for (const k of [0, 1]) m.part('ring', k ? o.b : o.a, (t) => piecesOf(t, 12, k, 2));
    });
    const rings = turn(o.sides);
    for (let i = 0; i < o.sides; i++)
      for (const j of [0, 2] as const)
        m.in('window_band', () =>
          m.part('window_glass', 'glass', (t) => {
            const f = facet(rings[j]!, rings[j + 1]!, i);
            const on = (along: number, over: number): V3 =>
              mix(mix(f[0]!, f[1]!, along), mix(f[3]!, f[2]!, along), over);
            inset(t, [on(0.16, 0.3), on(0.84, 0.3), on(0.84, 0.7), on(0.16, 0.7)], 1, 0.07);
          }),
        );
  },
});

/** A conjuror's wand as tall as a tower: black, white at both ends. */
export const wand = piece({
  id: 'war_wand',
  name: 'Magic wand',
  shelf: 'garden',
  sits: 'ground',
  params: {
    r: size('Radius', 0.9, 0.25, 3, 0.05),
    h: size('Height', 28, 4, 48),
    lean: count('Leaning', 0, 0, 30),
    skin: pick('Colour', COLOUR, 'metal'),
    tip: pick('Tips', COLOUR, 'trim'),
  },
  build(o, m) {
    const d: V3 = [sin(o.lean * RAD), cos(o.lean * RAD), 0];
    const from: V3 = [0, o.r * d[0] * 1.1, 0];
    const at = (t: Tris, line: readonly P2[], n = 8) => spindle(t, from, d, line, n);
    const e = Math.min(o.h * 0.16, o.r * 5);
    m.part('wand', o.skin, (t) =>
      at(t, [
        [o.r, e],
        [o.r, o.h - e],
      ]),
    );
    m.part('wand_tip', o.tip, (t) => {
      at(t, [
        [0, 0],
        [o.r, 0],
        [o.r, e],
      ]);
      at(t, [
        [o.r, o.h - e],
        [o.r, o.h],
        [0, o.h],
      ]);
    });
  },
});

/** Two long white ears, looking out of something. */
export const rabbit = piece({
  id: 'war_rabbit',
  name: 'Rabbit in a hat',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    h: size('Height', 5, 1.5, 12),
    skin: pick('Fur', COLOUR, 'trim'),
    inner: pick('Inside its ears', COLOUR, 'awning'),
    eyes: pick('Eyes', COLOUR, 'metal'),
  },
  build(o, m) {
    const s = o.h / 10;
    m.part('rabbit', o.skin, (t) => {
      lathe(
        t,
        [
          [2.6 * s, 0],
          [2.9 * s, 1.8 * s],
          [2.2 * s, 4 * s],
          [0, 4.7 * s],
        ],
        8,
      );
      for (const q of [-1, 1])
        spindle(
          t,
          [q * 1.1 * s, 4 * s, 0],
          [q * 0.16, 1, 0.05],
          [
            [0, -0.4 * s],
            [0.6 * s, 0],
            [0.95 * s, 2.6 * s],
            [0.7 * s, 4.8 * s],
            [0, 5.9 * s],
          ],
          6,
        );
    });
    near(m, () => {
      m.part('rabbit_ear', o.inner, (t) => {
        for (const q of [-1, 1])
          spindle(
            t,
            [q * 1.1 * s, 4 * s, -0.45 * s],
            [q * 0.16, 1, 0.05],
            [
              [0, 0.3 * s],
              [0.62 * s, 2.6 * s],
              [0, 5 * s],
            ],
            6,
          );
        const n = (y: number): number => -(2.9 - (0.7 * (y - 1.8)) / 2.2 + 0.05) * s;
        cap(
          t,
          [
            [0.3 * s, 2.5 * s, n(2.5)],
            [0, 2.1 * s, n(2.1)],
            [-0.3 * s, 2.5 * s, n(2.5)],
          ],
          [0, 0, -1],
        );
      });
      m.part('rabbit_eye', o.eyes, (t) => {
        for (const q of [-1, 1])
          box(t, (q * 0.85 - 0.22) * s, (q * 0.85 + 0.22) * s, 2.9 * s, 3.5 * s, -2.85 * s, -2 * s);
      });
    });
  },
});

/** A humming top as big as a house, on its point in a stand, its handle up. */
export const top = piece({
  id: 'war_top',
  name: 'Humming top',
  shelf: 'industry',
  sits: 'ground',
  params: {
    r: size('Radius', 5.5, 2, 12),
    sides: count('Sides', 12, 8, 16),
    a: pick('Colour', COLOUR, 'awning'),
    b: pick('And', COLOUR, 'sign'),
    c: pick('And also', COLOUR, 'trim'),
    stand: pick('Stand', COLOUR, 'accent'),
    windows: yes('Portholes', true),
    /** (Added later: off, it is as it always was.) */
    seen: yes('Marked, to be seen to turn', false),
  },
  build(o, m) {
    const { r } = o;
    const n = o.sides;
    // Where it narrows and where it is widest: [radius, height], in radii.
    const line: P2[] = [
      [0, 0.12],
      [0.3, 0.12],
      [0.68, 0.42],
      [1, 0.86],
      [1, 1.12],
      [0.74, 1.4],
      [0.4, 1.58],
      [0.14, 1.66],
      [0, 1.67],
    ];
    const skins = [o.a, o.a, o.c, o.b, o.c, o.a, o.b, o.b];
    const at = (f: P2): P2 => [f[0] * r, f[1] * r];
    const spins = (make: () => void) =>
      m.turn({ at: [0, 0, 0], axis: [0, 1, 0], by: 'power', rate: turnsFor(r, 3, 12) }, make);
    spins(() => {
      near(m, () => {
        // Its shoulders in stripes that wind round it: in plain rings it would seem to stand still.
        const winds = o.seen ? [2, 5, 6] : [];
        const striped = (i: number, k: number) => winds.includes(i) && (k + i) % 4 === 0;
        for (const skin of new Set(skins))
          m.part('top', skin, (t) =>
            skins.forEach((s, i) => {
              const ring: Tris = [];
              lathe(ring, [at(line[i]!), at(line[i + 1]!)], n);
              if (s === skin && !winds.includes(i)) return t.push(...ring);
              const stripe = s === o.c ? o.a : o.c;
              sectors(t, ring, 12, (k) => (striped(i, k) ? stripe : s) === skin);
            }),
          );
        m.part('top_knob', o.b, (t) =>
          lathe(
            t,
            [
              [r * 0.09, r * 1.65],
              [r * 0.09, r * 2],
              [r * 0.2, r * 2.06],
              [r * 0.2, r * 2.24],
              [0, r * 2.32],
            ],
            8,
          ),
        );
      });
      afar(m, () => {
        m.part('top', o.a, (t) => lathe(t, [at(line[1]!), at(line[3]!)], 8));
        m.part('top', o.b, (t) => lathe(t, [at(line[3]!), at(line[4]!)], 8));
        if (!o.seen) m.part('top', o.a, (t) => lathe(t, [at(line[4]!), at(line[6]!), [0, r * 1.7]], 8));
        const shoulder: Tris = [];
        if (o.seen) lathe(shoulder, [at(line[4]!), at(line[6]!)], 8);
        for (const [skin, marked] of [
          [o.a, false],
          [o.c, true],
        ] as const)
          if (o.seen) m.part('top', skin, (t) => sectors(t, shoulder, 8, (k) => (k % 4 === 0) === marked));
        if (o.seen) m.part('top', o.a, (t) => lathe(t, [at(line[6]!), [0, r * 1.7]], 8));
        m.part('top_knob', o.b, (t) =>
          lathe(
            t,
            [
              [r * 0.15, r * 1.6],
              [r * 0.15, r * 2.2],
              [0, r * 2.25],
            ],
            4,
          ),
        );
      });
    });
    // The ring it turns in, on its feet.
    m.part('top_stand', o.stand, (t) => {
      const k = 0.62;
      lathe(
        t,
        [
          [r * 0.84, 0],
          [r * k + 0.05, r * 0.34],
          [r * 0.585, r * 0.34],
        ],
        n,
      );
    });
    if (o.windows) {
      const [low, high] = [level(plan(ngon(n, r)), r * 0.88), level(plan(ngon(n, r)), r * 1.1)];
      spins(() => {
        for (let i = 0; i < n; i++)
          m.in('window', () =>
            m.part('window_glass', 'glass', (t) => inset(t, facet(low, high, i), 0.6, 0.07)),
          );
      });
    }
  },
});

/** A sunflower lying on a hill: its middle is a steel lid in two halves, its petals run down the slope. */
export const sunflower = piece({
  id: 'war_sunflower',
  name: 'Sunflower on a hill',
  shelf: 'garden',
  sits: 'ground',
  params: {
    r: size('Radius of the hill', 14, 8, 20),
    h: size('Height', 3.75, 2, 4),
    lid: size('Radius of the lid', 5, 2, 7),
    petals: count('Petals', 16, 12, 16),
    skin: pick('Petals’ colour', COLOUR, 'sign'),
    under: pick('Petals under them', COLOUR, 'awning'),
    steel: pick('Lid', COLOUR, 'door'),
    seam: pick('Its seam', COLOUR, 'sign'),
  },
  build(o, m) {
    const { r, h } = o;
    const lid = Math.min(o.lid, r * 0.36);
    const flat = Math.min(lid + r * 0.2, r * 0.56);
    const rows: P2[] = [
      [r, 0],
      [r * 0.86, h * 0.3],
      [flat, h],
    ];
    m.part('hill', 'grass', (t) => lathe(t, [...rows, [0, h]], 16));
    /** How high the hill is at a distance from the middle. */
    const up = (d: number): number => {
      if (d <= flat) return h;
      for (let i = rows.length - 1; i > 0; i--) {
        const [a, b] = [rows[i]!, rows[i - 1]!];
        if (d <= b[0]) return a[1] + ((b[1] - a[1]) * (d - a[0])) / (b[0] - a[0]);
      }
      return 0;
    };
    const petal = (t: Tris, k: number, from: number, to: number, wide: number, lift: number) => {
      const a = (k * TURN) / o.petals;
      const [c, s] = [cos(a), sin(a)];
      const at = (d: number, x: number, by: number): V3 => {
        const [px, pz] = [c * d - s * x, s * d + c * x];
        // (How far out it is as the hill's flat sides count it.)
        let out = 0;
        for (let e = 0; e < 16; e++) {
          const g = (e * TURN) / 16;
          out = Math.max(out, px * cos(g) + pz * sin(g));
        }
        return [px, up(out) + by, pz];
      };
      const mid = from + (to - from) * 0.45;
      const line = [at(from, 0, lift), at(mid, wide, lift), at(to, 0, lift), at(mid, -wide, lift)];
      const ridge = at(mid, 0, lift + 0.45);
      for (let i = 0; i < 4; i++) {
        tri(t, line[i]!, line[(i + 1) % 4]!, ridge);
        // Its edge, down into the hill.
        const [p, q] = [line[i]!, line[(i + 1) % 4]!];
        const down = (v: V3): V3 => [v[0], v[1] - lift, v[2]];
        quad(t, down(p), down(q), q, p);
      }
    };
    const far = Math.min(r * 0.94, lid + r * 0.42);
    const w = (TURN * (lid + far)) / 2 / o.petals / 2;
    near(m, () => {
      m.part('petal_under', o.under, (t) => {
        for (let i = 0; i < o.petals; i++) petal(t, i + 0.5, lid - 0.2, far * 1.02, w * 1.05, 0.15);
      });
      m.part('petal', o.skin, (t) => {
        for (let i = 0; i < o.petals; i++) petal(t, i, lid - 0.2, far * 0.94, w * 0.95, 0.4);
      });
    });
    afar(m, () =>
      m.part('petal', o.skin, (t) => {
        // One star of them, over the brow of the hill.
        const n = o.petals * 2;
        const at = (i: number): V3 => {
          const a = (i * TURN) / n;
          const d = i % 2 ? flat * 1.12 : far * 0.96;
          return [cos(a) * d, up(d) + 0.35, sin(a) * d];
        };
        const brow = (i: number): V3 => {
          const a = (i * TURN) / n;
          return [cos(a) * lid, h + 0.35, sin(a) * lid];
        };
        for (let i = 0; i < n; i += 2) {
          tri(t, at(i), at(i - 1), at(i + 1));
          quad(t, at(i + 1), at(i - 1), brow(i - 1), brow(i + 1));
        }
      }),
    );
    m.part('hatch', o.steel, (t) =>
      lathe(
        t,
        [
          [lid, h - 0.05],
          [lid, h + 0.3],
          [lid - 0.35, h + 0.5],
          [0, h + 0.5],
        ],
        16,
      ),
    );
    m.part('hatch_seam', o.seam, (t) =>
      quad(
        t,
        [-0.3, h + 0.54, lid - 0.5],
        [0.3, h + 0.54, lid - 0.5],
        [0.3, h + 0.54, -lid + 0.5],
        [-0.3, h + 0.54, -lid + 0.5],
      ),
    );
  },
});

// ---------------------------------------------------------------- the spy agency

/** Joke glasses with a nose and a moustache on them, big enough to hide a house behind. */
export const disguise = piece({
  id: 'war_disguise',
  name: 'Glasses, nose and moustache',
  shelf: 'walls',
  sits: 'wall',
  params: {
    w: size('Width', 9, 2, 20),
    rims: pick('Rims', COLOUR, 'metal'),
    nose: pick('Nose', COLOUR, 'awning'),
    whiskers: pick('Moustache', COLOUR, 'metal'),
  },
  build(o, m) {
    const s = o.w / 10;
    const n = 10;
    const ring = (cx: number, r: number, z: number): V3[] =>
      Array.from({ length: n }, (_, i): V3 => {
        const a = ((i + 0.5) * TURN) / n;
        return [(cx + cos(a) * r) * s, (4.6 + sin(a) * r) * s, z * s];
      });
    m.stay(() =>
      m.part('glasses', o.rims, (t) => {
        for (const q of [-1, 1]) {
          const c = q * 2.35;
          loft(t, [ring(c, 1.45, -0.2), ring(c, 1.45, -0.7), ring(c, 1.95, -0.7), ring(c, 1.95, 0)]);
          // Its arm, round the side, and an eyebrow over it.
          const x = q * 4.2;
          box(t, Math.min(x, x + q * 0.8) * s, Math.max(x, x + q * 0.8) * s, 4.7 * s, 5.2 * s, -0.6 * s, 0, [
            'z+',
          ]);
          const brow: P2[] = [
            [c - q * 1.5, 6.85],
            [c - q * 0.2, 7.55],
            [c + q * 1.7, 7.1],
            [c + q * 0.1, 8.15],
            [c - q * 1.6, 7.5],
          ];
          prismZ(
            t,
            brow.map(([a, b]): P2 => [a * s, b * s]),
            -0.8 * s,
            0,
            { open: 'end' },
          );
        }
        box(t, -0.5 * s, 0.5 * s, 4.8 * s, 5.3 * s, -0.75 * s, 0, ['z+']);
      }),
    );
    for (const q of [-1, 1])
      m.in('window', () =>
        m.part('window_glass', 'glass', (t) => cap(t, ring(q * 2.35, 1.47, -0.24), [0, 0, -1])),
      );
    m.part('nose', o.nose, (t) =>
      spindle(
        t,
        [0, 4.95 * s, -0.4 * s],
        [0, -1, -0.32],
        [
          [0, 0],
          [0.55 * s, 0.4 * s],
          [1.05 * s, 1.9 * s],
          [0.85 * s, 2.7 * s],
          [0, 3.1 * s],
        ],
        8,
      ),
    );
    for (const q of [-1, 1])
      m.part('moustache', o.whiskers, (t) => {
        const line: P2[] = [
          [0, 1.95],
          [1.4, 2.1],
          [2.9, 1.35],
          [3.7, 1.5],
          [4.3, 2.4],
          [4.2, 0.95],
          [3.2, 0.05],
          [1.6, 0.1],
          [0, 0.9],
        ];
        prismZ(
          t,
          line.map(([a, b]): P2 => [q * a * s, b * s]),
          -1.25 * s,
          0,
          { open: 'end' },
        );
      });
  },
});

/** A soft hat with a brim and a band, the kind worn pulled down over the eyes. */
export const softHat = piece({
  id: 'war_hat',
  name: 'Soft hat',
  shelf: 'roofs',
  sits: 'top',
  params: {
    w: size('Width of the brim', 16, 3, 32),
    d: size('Depth of the brim', 14, 3, 32),
    h: size('Height', 5, 1, 12),
    skin: pick('Felt', COLOUR, 'accent'),
    band: pick('Band', COLOUR, 'awning'),
  },
  build(o, m) {
    const n = 12;
    const at = (k: number, y: number) => level(oval(n, (o.w / 2) * k, (o.d / 2) * k), y * o.h);
    m.part('hat', o.skin, (t) => {
      const under = at(0.94, 0);
      cap(t, under, [0, -1, 0]);
      loft(t, [under, at(1, 0.09), at(0.96, 0.15), at(0.66, 0.1), at(0.62, 0.72), at(0.5, 0.94)]);
      // The top of it, pinched in from the front to the back.
      const rim = at(0.5, 0.94);
      const dent: V3[] = [
        [0, o.h * 0.76, -o.d * 0.17],
        [0, o.h * 0.76, o.d * 0.17],
      ];
      for (let i = 0; i < n; i++) {
        const [p, q] = [rim[i]!, rim[(i + 1) % n]!];
        const of = (v: V3) => dent[v[2] < 0 ? 0 : 1]!;
        quad(t, p, q, of(q), of(p));
      }
    });
    m.part('hat_band', o.band, (t) =>
      loft(t, [at(0.655, 0.12), at(0.69, 0.13), at(0.68, 0.32), at(0.645, 0.33)]),
    );
  },
});

/** The front of a raincoat: its collar turned up, two rows of buttons and a belt. */
export const raincoat = piece({
  id: 'war_coat',
  name: 'Raincoat front',
  shelf: 'walls',
  sits: 'wall',
  params: {
    w: size('Width', 14, 3, 30),
    h: size('Height', 5, 2, 14),
    skin: pick('Cloth', WALLS, 'wall_alt'),
    belt: pick('Belt', COLOUR, 'accent'),
    button: pick('Buttons', COLOUR, 'sign'),
  },
  build(o, m) {
    const [x, h] = [o.w / 2, o.h];
    m.part('coat_collar', o.skin, (t) => {
      for (const q of [-1, 1]) {
        const line: P2[] = [
          [0.02 * x, h * 0.36],
          [0.34 * x, h * 0.66],
          [0.46 * x, h * 0.6],
          [0.62 * x, h * 1.08],
          [0.34 * x, h * 1.16],
          [0.1 * x, h * 0.86],
        ];
        prismZ(
          t,
          line.map(([a, b]): P2 => [a * q, b]),
          -0.55,
          0,
          { open: 'end' },
        );
      }
    });
    m.part('coat_belt', o.belt, (t) => box(t, -x - 0.05, x + 0.05, 0, h * 0.17, -0.3, 0, ['z+']));
    m.part('coat_button', o.button, (t) => {
      const s = Math.min(0.45, h * 0.08);
      box(t, -s * 1.5, s * 1.5, -0.12, h * 0.17 + 0.12, -0.5, 0, ['z+']);
      for (const q of [-1, 1])
        for (const y of [0.32, 0.52])
          prismZ(
            t,
            ngon(6, s).map(([a, b]): P2 => [a + q * x * 0.2 * (1 + y), b + h * y]),
            -0.3,
            0,
            { open: 'end' },
          );
    });
  },
});

/** A ramp down between walls to a garage under the house. */
export const downRamp = piece({
  id: 'war_ramp',
  name: 'Ramp to a basement',
  shelf: 'garden',
  sits: 'ground',
  params: {
    w: size('Width', 4, 3, 10),
    l: size('Length', 12, 6, 30),
    down: size('How far down', 2.75, 1.5, 6),
    skin: pick('Walls', WALLS, 'wall_alt'),
    door: pick('Door', COLOUR, 'door'),
  },
  build(o, m) {
    const [x, z, y] = [o.w / 2, o.l / 2, -o.down];
    const wide = 0.5;
    const end = z - 0.5;
    m.part('ramp', 'asphalt', (t) =>
      prismX(
        t,
        [
          [-z, 0.05],
          [end - 1.5, y + 0.15],
          [end, y + 0.15],
          [end, y],
          [-z, y],
        ],
        -x + wide,
        x - wide,
      ),
    );
    for (const q of [-1, 1])
      m.part('ramp_wall', o.skin, (t) =>
        box(t, q > 0 ? x - wide : -x, q > 0 ? x : -x + wide, y, 0.75, -z, z),
      );
    m.part('ramp_wall', o.skin, (t) => box(t, -x + wide, x - wide, y, 0.75, end, z));
    m.part('garage_door', o.door, (t) =>
      box(t, -x + wide + 0.2, x - wide - 0.2, y + 0.15, Math.min(-0.3, y + 2.6), end - 0.12, end),
    );
  },
});

// ---------------------------------------------------------------- the proving ground

/** A round track: a road with its ends joined, red and white at the corners, a line to start from. */
export const track = piece({
  id: 'war_track',
  name: 'Test track',
  shelf: 'garden',
  sits: 'ground',
  params: {
    w: size('Width', 60, 16, 120),
    d: size('Depth', 44, 16, 120),
    wide: size('Width of the road', 6, 3, 12),
    r: size('Corners', 9, 3, 30),
    of: pick('Of', ['asphalt', 'paving'], 'asphalt'),
    a: pick('Kerb', COLOUR, 'awning'),
    b: pick('And', COLOUR, 'trim'),
  },
  build(o, m) {
    const steps = 6;
    const r = Math.max(o.wide + 1, Math.min(o.r, o.w / 2, o.d / 2));
    const y = 0.1;
    const out = level(softRect(o.w, o.d, r, steps), y);
    const inn = level(softRect(o.w - 2 * o.wide, o.d - 2 * o.wide, r - o.wide, steps), y);
    const down = (v: V3): V3 => [v[0], 0, v[2]];
    m.part('track', o.of, (t) => loft(t, [out.map(down), out, inn, inn.map(down)]));
    near(m, () => {
      for (const k of [0, 1])
        m.part('track_kerb', k ? o.b : o.a, (t) => {
          for (let i = 0; i < out.length; i++) {
            const e = (i + 1) % out.length;
            if (i % (steps + 1) === steps) continue;
            if (i % 2 !== k) continue;
            const w = 0.7 / o.wide;
            const up = (v: V3): V3 => [v[0], y + 0.03, v[2]];
            quad(t, up(out[i]!), up(out[e]!), up(mix(out[e]!, inn[e]!, w)), up(mix(out[i]!, inn[i]!, w)));
            quad(t, up(mix(inn[i]!, out[i]!, w)), up(mix(inn[e]!, out[e]!, w)), up(inn[e]!), up(inn[i]!));
          }
        });
      // (With no straight, there is nowhere to start from.)
      if (o.w / 2 - r < 1.5) return;
      m.part('track_line', o.b, (t) => {
        // Chequers across it, at the front.
        const s = o.wide / 6;
        for (let i = 0; i < 6; i++)
          for (let j = 0; j < 2; j++) {
            if ((i + j) % 2) continue;
            const [x, z] = [(j - 1) * s, -o.d / 2 + i * s];
            quad(t, [x, y + 0.04, z + s], [x + s, y + 0.04, z + s], [x + s, y + 0.04, z], [x, y + 0.04, z]);
          }
      });
    });
  },
});

/** A target on its prop: rings to aim at. */
export const target = piece({
  id: 'war_target',
  name: 'Target',
  shelf: 'garden',
  sits: 'ground',
  params: {
    r: size('Radius', 2, 0.75, 7),
    up: size('Up in the air', 0.75, 0, 6),
    a: pick('Rings', COLOUR, 'awning'),
    b: pick('And', COLOUR, 'trim'),
    prop: pick('Prop', COLOUR, 'wood'),
  },
  build(o, m) {
    const { r } = o;
    const c = o.up + r;
    const disc = (t: Tris, k: number, from: number, to: number) =>
      prismZ(
        t,
        ngon(12, r * k).map(([x, y]): P2 => [x, y + c]),
        -to,
        -from,
        from ? { open: 'end' } : {},
      );
    m.part('target', o.a, (t) => {
      disc(t, 1, 0, 0.25);
      disc(t, 0.36, 0.3, 0.42);
    });
    m.part('target_ring', o.b, (t) => disc(t, 0.68, 0.2, 0.34));
    m.part('target_prop', o.prop, (t) => {
      const w = r * 0.07 + 0.08;
      for (const q of [-1, 1]) rod(t, [q * r * 0.5, 0, 0.12], [q * r * 0.42, c, 0.12], w, 4);
      rod(t, [0, w, r * 1.05], [0, c + r * 0.3, 0.1], w, 4);
    });
  },
});

const CUTOUT = {
  castle: [
    [-5, 0],
    [-5, 6.5],
    [-4.2, 6.5],
    [-4.2, 5.8],
    [-3.4, 5.8],
    [-3.4, 6.5],
    [-2.6, 6.5],
    [-2.6, 4.2],
    [-1.6, 4.2],
    [-1.6, 4.9],
    [-0.6, 4.9],
    [-0.6, 4.2],
    [0.6, 4.2],
    [0.6, 4.9],
    [1.6, 4.9],
    [1.6, 4.2],
    [2.6, 4.2],
    [2.6, 6.5],
    [3.4, 6.5],
    [3.4, 5.8],
    [4.2, 5.8],
    [4.2, 6.5],
    [5, 6.5],
    [5, 0],
  ],
  tank: [
    [-4.2, 0],
    [-5, 1.2],
    [-4.4, 2.6],
    [-2.6, 2.8],
    [-2.2, 4.4],
    [1.4, 4.6],
    [1.8, 3.9],
    [5.6, 4.7],
    [5.7, 4],
    [2, 3],
    [3.8, 2.7],
    [5, 1.4],
    [4.2, 0],
  ],
  monster: [
    [-4.6, 0],
    [-5.2, 0.4],
    [-3.4, 1.4],
    [-2.8, 3.2],
    [-2, 3],
    [-1.6, 4.2],
    [-0.8, 3.9],
    [-0.4, 5.2],
    [0.3, 4.9],
    [0.6, 6.6],
    [1.8, 7.4],
    [3.8, 7],
    [4, 6.2],
    [2.6, 5.8],
    [3.7, 5.3],
    [2.4, 4.9],
    [2.2, 3.6],
    [3.3, 3.2],
    [3.2, 2.6],
    [2.1, 2.6],
    [1.9, 1.2],
    [2.6, 0],
    [0.8, 0],
    [0.5, 1],
    [-0.6, 0.9],
    [-0.7, 0],
  ],
} as const satisfies Record<string, readonly (readonly [number, number])[]>;

/** Something cut out of cardboard and propped up from behind, to practise on. */
export const cutout = piece({
  id: 'war_cutout',
  name: 'Cardboard cut-out',
  shelf: 'garden',
  sits: 'ground',
  params: {
    shape: pick('Shape', ['castle', 'tank', 'monster'], 'castle'),
    w: size('Width', 9, 2, 24),
    skin: pick('Cardboard', COLOUR, 'wood'),
    ink: pick('Drawn on it', COLOUR, 'metal'),
  },
  build(o, m) {
    const s = o.w / 10;
    const thick = 0.12 + s * 0.12;
    m.part('cutout', o.skin, (t) =>
      prismZ(
        t,
        CUTOUT[o.shape].map(([x, y]): P2 => [x * s, y * s]),
        -thick,
        0,
      ),
    );
    near(m, () =>
      m.part('cutout_ink', o.ink, (t) => {
        const dab = (x0: number, x1: number, y0: number, y1: number) =>
          quad(
            t,
            [x1 * s, y0 * s, -thick - 0.04],
            [x0 * s, y0 * s, -thick - 0.04],
            [x0 * s, y1 * s, -thick - 0.04],
            [x1 * s, y1 * s, -thick - 0.04],
          );
        if (o.shape === 'castle') {
          dab(-0.9, 0.9, 0.1, 2.6);
          for (const q of [-1, 1]) dab(q * 3.8 - 0.35, q * 3.8 + 0.35, 3.4, 4.8);
        } else if (o.shape === 'tank') {
          for (const x of [-3, -1, 1, 3]) dab(x - 0.6, x + 0.6, 0.5, 1.6);
          dab(-1.2, 0.4, 3.3, 3.8);
        } else {
          dab(1.5, 2, 6.1, 6.7);
          dab(3.2, 3.5, 6.5, 6.75);
          dab(-0.8, 1.4, 2.2, 2.5);
          dab(-0.6, 1.5, 3, 3.3);
        }
      }),
    );
    m.part('cutout_prop', o.skin, (t) => {
      const w = 0.08 + s * 0.1;
      for (const x of o.w > 5 ? [-0.28, 0.24] : [0])
        rod(t, [x * o.w, w, o.w * 0.24], [x * o.w, o.w * 0.3, -0.03], w, 4);
    });
  },
});

/** A shoebox to keep a tank in, its lid not quite on. */
export const shoebox = piece({
  id: 'war_shoebox',
  name: 'Shoebox',
  shelf: 'walls',
  sits: 'ground',
  params: {
    w: size('Width', 12, 4, 32),
    d: size('Depth', 9, 4, 32),
    h: size('Height', 6, 2, 16),
    skin: pick('Box', WALLS, 'wood'),
    lid: pick('Lid', COLOUR, 'accent'),
    label: pick('Label', COLOUR, 'trim'),
    door: pick('Door', COLOUR, 'metal'),
  },
  build(o, m) {
    const [x, z, h] = [o.w / 2, o.d / 2, o.h];
    m.part('wall', o.skin, (t) => box(t, -x, x, 0, h, -z, z, ['y-']));
    m.part('box_lid', o.lid, (t) => {
      const flat: Tris = [];
      const e = 0.3;
      const drop = h * 0.2;
      box(flat, -x - e, x + e, h - drop + 0.05, h + 0.3, -z - e, z + e);
      // Its back edge sits on the box; the front has been left up.
      leaned(t, flat, 7, h - drop * 0.4, z);
    });
    m.part('garage_door', o.door, (t) =>
      quad(
        t,
        [x * 0.52, 0.05, -z - 0.06],
        [-x * 0.52, 0.05, -z - 0.06],
        [-x * 0.52, h * 0.66, -z - 0.06],
        [x * 0.52, h * 0.66, -z - 0.06],
      ),
    );
    m.part('box_label', o.label, (t) => {
      for (const q of [-1, 1]) {
        const n = q * (x + 0.06);
        const a: V3 = [n, h * 0.2, -z * 0.55 * q];
        const b: V3 = [n, h * 0.2, z * 0.55 * q];
        quad(t, b, a, [a[0], h * 0.62, a[2]], [b[0], h * 0.62, b[2]]);
      }
    });
  },
});

// ---------------------------------------------------------------- the airfield

/** The head of a pilot who is a control tower: a leather cap, goggles to look out of, and a scarf in the wind. */
export const pilot = piece({
  id: 'war_pilot',
  name: 'Pilot’s head',
  shelf: 'roofs',
  sits: 'top',
  params: {
    r: size('Radius', 5, 1.5, 10),
    face: pick('Face', COLOUR, 'wood'),
    cap: pick('Cap', COLOUR, 'accent'),
    rims: pick('Goggles', COLOUR, 'sign'),
    scarf: pick('Scarf', COLOUR, 'awning'),
    stripe: pick('And', COLOUR, 'trim'),
  },
  build(o, m) {
    const { r } = o;
    const n = 12;
    const at = (k: number, y: number): V3[] => level(plan(ngon(n, r * k)), r * y);
    m.part('scarf', o.scarf, (t) =>
      lathe(
        t,
        [
          [r * 0.6, 0],
          [r * 0.95, 0],
          [r * 1.02, r * 0.22],
          [r * 0.92, r * 0.44],
          [r * 0.6, r * 0.46],
          [r * 0.6, 0],
        ],
        n,
      ),
    );
    // Its two ends, blown out to the side.
    for (const [k, z, y] of [
      [0, 0.3, 0.3],
      [1, 0.75, 0.05],
    ] as const)
      for (let i = 0; i < 4; i++)
        m.part('scarf_end', (i + k) % 2 ? o.stripe : o.scarf, (t) => {
          const p = (j: number): V3 => [
            r * (0.8 + j * 0.42),
            r * (y + 0.12 + [0, 0.1, 0.04, 0.16, 0.12][j]!),
            r * (z + j * 0.1),
          ];
          const [a, b] = [p(i), p(i + 1)];
          const [w, e] = [r * 0.2, r * 0.05];
          const ring = (c: V3): V3[] => [
            [c[0], c[1] - w, c[2] - e],
            [c[0], c[1] - w, c[2] + e],
            [c[0], c[1] + w, c[2] + e],
            [c[0], c[1] + w, c[2] - e],
          ];
          const [u, v] = [ring(a), ring(b)];
          loft(t, [v, u]);
          quad(t, u[0]!, u[1]!, u[2]!, u[3]!);
          quad(t, v[3]!, v[2]!, v[1]!, v[0]!);
        });
    m.part('control_tower', o.face, (t) =>
      loft(t, [[[0, r * 0.36, 0]], at(0.72, 0.36), at(0.98, 0.7), at(1, 1.185)]),
    );
    m.part('pilot_cap', o.cap, (t) => {
      loft(t, [
        at(1, 1.18),
        at(1.08, 1.2),
        at(1.08, 1.5),
        at(0.94, 1.95),
        at(0.55, 2.28),
        [[0, r * 2.38, 0]],
      ]);
      // The flaps over its ears.
      for (const q of [-1, 1])
        spindle(
          t,
          [q * r * 0.9, r * 1.0, r * 0.1],
          [q, 0, 0],
          [
            [0, 0],
            [r * 0.42, 0],
            [r * 0.42, r * 0.2],
            [r * 0.26, r * 0.3],
            [0, r * 0.3],
          ],
          8,
        );
    });
    m.stay(() =>
      m.part('goggles', o.rims, (t) => {
        lathe(
          t,
          [
            [r * 1.07, r * 1.22],
            [r * 1.12, r * 1.24],
            [r * 1.12, r * 1.42],
            [r * 1.07, r * 1.44],
          ],
          n,
        );
        for (const q of [-1, 1])
          spindle(
            t,
            [q * r * 0.42, r * 1.22, -r * 0.82],
            [q * 0.22, 0.05, -1],
            [
              [0, 0],
              [r * 0.44, 0],
              [r * 0.44, r * 0.42],
              [r * 0.33, r * 0.42],
              [r * 0.33, r * 0.352],
            ],
            10,
          );
      }),
    );
    for (const q of [-1, 1])
      m.in('window', () =>
        m.part('window_glass', 'glass', (t) => {
          const d = unit([q * 0.22, 0.05, -1]);
          cap(t, about(add([q * r * 0.42, r * 1.22, -r * 0.82], d, r * 0.36), d, r * 0.35, 10), d);
        }),
      );
    near(m, () => {
      m.part('pilot_mouth', o.scarf, (t) =>
        prismZ(
          t,
          ribbonOf(
            [
              [-0.3, 0.66],
              [-0.12, 0.56],
              [0.12, 0.56],
              [0.3, 0.66],
            ],
            [0.02, 0.05, 0.05, 0.02],
          ).map(([x, y]): P2 => [x * r, y * r]),
          -r * 1.0,
          -r * 0.8,
        ),
      );
      m.part('nose', o.face, (t) =>
        spindle(
          t,
          [0, r * 0.98, -r * 0.9],
          [0, -0.1, -1],
          [
            [0, 0],
            [r * 0.16, 0],
            [r * 0.14, r * 0.22],
            [0, r * 0.32],
          ],
          6,
        ),
      );
    });
  },
});

/** A shed for aeroplanes, a great arch open at the front, its doors slid back. */
export const hangar = piece({
  id: 'war_hangar',
  name: 'Hangar',
  shelf: 'walls',
  sits: 'ground',
  params: {
    w: size('Width', 28, 8, 48),
    d: size('Depth', 24, 6, 48),
    h: size('Height', 11, 3, 20),
    skin: pick('Roof', ['accent', 'roof', 'metal', 'awning', 'trim'], 'accent'),
    end: pick('End wall', WALLS, 'wall'),
    edge: pick('Edge', COLOUR, 'trim'),
    door: pick('Doors', COLOUR, 'door'),
  },
  build(o, m) {
    const z = o.d / 2;
    const arch = (inset: number, n: number): P2[] =>
      Array.from({ length: n + 1 }, (_, i): P2 => {
        const a = (i * Math.PI) / n;
        const c = cos(a);
        // Upright at the foot, flatter over the top than half a circle.
        const x = (o.w / 2 - inset) * c * (1.06 - 0.06 * c * c);
        return [x, Math.max(0, sin(a)) * (o.h - inset)];
      });
    const surface = (t: Tris, p: readonly P2[], z0: number, z1: number, outward: boolean) => {
      for (let i = 0; i + 1 < p.length; i++) {
        const [a, b] = [p[i]!, p[i + 1]!];
        const f: [V3, V3, V3, V3] = [
          [a[0], a[1], z0],
          [b[0], b[1], z0],
          [b[0], b[1], z1],
          [a[0], a[1], z1],
        ];
        if (outward) quad(t, f[0], f[1], f[2], f[3]);
        else quad(t, f[3], f[2], f[1], f[0]);
      }
    };
    const make = (n: number) => {
      const [out, inn] = [arch(0, n), arch(0.7, n)];
      const v = (p: P2, z0: number): V3 => [p[0], p[1], z0];
      m.part('hangar', o.skin, (t) => {
        surface(t, out, -z, z, true);
        surface(t, inn, -z, z - 0.5, false);
        cap(
          t,
          inn.map((p) => v(p, z - 0.5)),
          [0, 0, -1],
        );
        cap(
          t,
          out.map((p) => v(p, z)),
          [0, 0, 1],
        );
        for (let i = 0; i < n; i++)
          quad(t, v(out[i + 1]!, -z), v(out[i]!, -z), v(inn[i]!, -z), v(inn[i + 1]!, -z));
      });
      // Its end wall, and the edge of its mouth.
      m.part('hangar_end', o.end, (t) =>
        cap(
          t,
          arch(0.35, n).map((p) => v(p, z + 0.04)),
          [0, 0, 1],
        ),
      );
      m.part('hangar_edge', o.edge, (t) => {
        for (let i = 0; i < n; i++)
          quad(
            t,
            v(out[i + 1]!, -z - 0.04),
            v(out[i]!, -z - 0.04),
            v(inn[i]!, -z - 0.04),
            v(inn[i + 1]!, -z - 0.04),
          );
      });
    };
    near(m, () => make(10));
    afar(m, () => make(6));
    m.part('garage_door', o.door, (t) => {
      for (const q of [-1, 1]) {
        const [a, b] = [o.w * 0.29, o.w * 0.43];
        box(t, q > 0 ? a : -b, q > 0 ? b : -a, 0, o.h * 0.42, -z + 0.3, -z + 0.7, ['y-']);
      }
    });
  },
});

/** A runway or the way to it, marked out. */
export const runway = piece({
  id: 'war_runway',
  name: 'Runway',
  shelf: 'garden',
  sits: 'ground',
  params: {
    l: size('Length', 60, 12, 200),
    d: size('Width', 14, 4, 24),
    kind: pick('Marked as', ['runway', 'taxiway', 'plain'], 'runway'),
    dashes: count('Dashes', 6, 1, 14),
    line: pick('Lines', COLOUR, 'trim'),
  },
  build(o, m) {
    const [x, z] = [o.l / 2, o.d / 2];
    m.part('runway', 'asphalt', (t) => box(t, -x, x, 0, 0.08, -z, z, ['y-']));
    if (o.kind === 'plain') return;
    m.stay(() =>
      m.part('runway_line', o.line, (t) => {
        const flat = (x0: number, x1: number, z0: number, z1: number) =>
          quad(t, [x0, 0.12, z1], [x1, 0.12, z1], [x1, 0.12, z0], [x0, 0.12, z0]);
        if (o.kind === 'taxiway') return flat(-x + 1, x - 1, -0.25, 0.25);
        const from = x - 1.5 - o.d * 0.6;
        for (const q of [-1, 1])
          for (let k = -2; k <= 2; k++) {
            const e = q > 0 ? from + 1 : -x + 1;
            flat(e, e + o.d * 0.45, k * o.d * 0.17 - o.d * 0.045, k * o.d * 0.17 + o.d * 0.045);
          }
        const step = (2 * from) / o.dashes;
        for (let i = 0; i < o.dashes; i++)
          flat(-from + (i + 0.22) * step, -from + (i + 0.78) * step, -o.d * 0.035, o.d * 0.035);
      }),
    );
  },
});

/** A windsock full of wind on a pole. */
export const windsock = piece({
  id: 'war_windsock',
  name: 'Windsock',
  shelf: 'garden',
  sits: 'ground',
  params: {
    h: size('Height', 8, 2, 20),
    l: size('Length', 4, 1, 10),
    a: pick('Colour', COLOUR, 'awning'),
    b: pick('And', COLOUR, 'trim'),
  },
  build(o, m) {
    const r = o.l * 0.17;
    m.part('windsock_pole', o.b, (t) => rod(t, [0, 0, 0], [0, o.h, 0], 0.1 + o.h * 0.006, 4));
    const n = 5;
    const at = (i: number) => r * (1 - (i / n) * 0.55);
    // It streams away from the wind.
    m.turn({ at: [0, o.h, 0], axis: [0, 1, 0], by: 'vane', rate: 5, swing: 0.14, rest: 0 }, () => {
      for (const k of [0, 1])
        m.part('windsock', k ? o.b : o.a, (t) => {
          for (let i = k; i < n; i += 2)
            spindle(
              t,
              [0, o.h - r, 0],
              [1, -0.16, 0],
              [
                ...(i ? [] : [[0, 0.02] as P2]),
                [at(i), (i / n) * o.l],
                [at(i + 1), ((i + 1) / n) * o.l],
                ...(i === n - 1 ? [[0, o.l] as P2] : []),
              ],
              6,
            );
        });
    });
  },
});

// ---------------------------------------------------------------- the naval yard

/** A dry dock: a basin in the ground with water in it, open to the sea at the back. */
export const dryDock = piece({
  id: 'war_dock',
  name: 'Dry dock',
  shelf: 'garden',
  sits: 'ground',
  params: {
    w: size('Width', 16, 4, 40),
    l: size('Length', 32, 6, 48),
    down: size('How far down', 8, 2, 8),
    water: size('Water below the edge', 1, 0.25, 4),
    skin: pick('Stone', WALLS, 'wall_alt'),
  },
  build(o, m) {
    const [x, z, y] = [o.w / 2, o.l / 2, -o.down];
    for (const [x0, x1, z1] of [
      [-x, -x + 0.5, z],
      [x - 0.5, x, z],
      [-x + 0.5, x - 0.5, -z + 0.5],
    ] as const)
      m.part('drydock', o.skin, (t) => box(t, x0, x1, y, 0.1, -z, z1));
    m.part('drydock_floor', o.skin, (t) => box(t, -x, x, y, y + 0.2, -z, z));
    m.part('dock_water', 'water', (t) => box(t, -x + 0.5, x - 0.5, -o.water - 0.1, -o.water, -z + 0.5, z));
  },
});

/** A great boat turned over to make a roof, its keel along the top and its bows at the front. */
export const boatRoof = piece({
  id: 'war_boat',
  name: 'Upturned boat',
  shelf: 'roofs',
  sits: 'top',
  params: {
    w: size('Width', 24, 4, 40),
    l: size('Length', 34, 6, 48),
    h: size('Height', 8, 2, 16),
    skin: pick('Hull', COLOUR, 'awning'),
    strake: pick('Top strake', COLOUR, 'trim'),
    keel: pick('Keel', COLOUR, 'sign'),
  },
  build(o, m) {
    // Across it: from one gunwale over the keel to the other. Along it: how wide and how high, from the stern.
    const rib: P2[] = [
      [1, 0],
      [0.98, 0.26],
      [0.82, 0.62],
      [0.46, 0.88],
      [0, 1],
      [-0.46, 0.88],
      [-0.82, 0.62],
      [-0.98, 0.26],
      [-1, 0],
    ];
    const stations: readonly [z: number, wide: number, high: number][] = [
      [0.5, 0.9, 0.94],
      [0.2, 1, 1],
      [-0.12, 0.94, 0.98],
      [-0.34, 0.62, 0.88],
      [-0.5, 0.06, 0.66],
    ];
    const at = (s: (typeof stations)[number], by: number): V3[] =>
      rib.map(([a, b]) => [
        a * Math.max(0.04, (o.w / 2) * s[1] - by),
        b * Math.max(0.1, o.h * s[2] - by),
        s[0] * o.l + (s[1] < 0.1 ? by : 0),
      ]);
    const skin = (t: Tris, by: number, from: number, to: number, outward: boolean) => {
      for (let j = 0; j + 1 < stations.length; j++) {
        const [a, b] = [at(stations[j]!, by), at(stations[j + 1]!, by)];
        for (let i = from; i < to; i++) {
          if (outward) quad(t, a[i]!, b[i]!, b[i + 1]!, a[i + 1]!);
          else quad(t, a[i + 1]!, b[i + 1]!, b[i]!, a[i]!);
        }
      }
    };
    const thick = Math.min(0.5, o.w * 0.03);
    const last = rib.length - 1;
    m.part('boat', o.skin, (t) => {
      skin(t, 0, 0, last, true);
      skin(t, thick, 0, last, false);
      const end = stations[stations.length - 1]!;
      cap(t, at(end, 0), [0, 0, -1]);
      cap(t, at(end, thick), [0, 0, 1]);
      // The edge of it at the stern, and along the gunwales.
      const [a, b] = [at(stations[0]!, 0), at(stations[0]!, thick)];
      for (let i = 0; i < last; i++) quad(t, a[i]!, a[i + 1]!, b[i + 1]!, b[i]!);
      for (let j = 0; j + 1 < stations.length; j++) {
        const [p, q] = [stations[j]!, stations[j + 1]!];
        const [po, pi, qo, qi] = [at(p, 0), at(p, thick), at(q, 0), at(q, thick)];
        quad(t, po[0]!, pi[0]!, qi[0]!, qo[0]!);
        quad(t, pi[last]!, po[last]!, qo[last]!, qi[last]!);
      }
    });
    // The strake along each side, laid on the hull a little inside its edges.
    m.part('boat_strake', o.strake, (t) => {
      const rings = stations.map((st) => at(st, -0.07));
      const n = rings.length - 1;
      for (let j = 0; j < n; j++) {
        const on = (k: number, i: number, e: number, up: number): V3 => {
          const along = (v: number) => mix(rings[j]![v]!, rings[j + 1]![v]!, k);
          return mix(along(i), along(e), up);
        };
        const [from, to] = [j ? 0 : 0.02, j === n - 1 ? 0.98 : 1];
        quad(t, on(from, 0, 1, 0.05), on(to, 0, 1, 0.05), on(to, 0, 1, 0.93), on(from, 0, 1, 0.93));
        const e = last;
        quad(
          t,
          on(from, e, e - 1, 0.93),
          on(to, e, e - 1, 0.93),
          on(to, e, e - 1, 0.05),
          on(from, e, e - 1, 0.05),
        );
      }
    });
    m.part('boat_keel', o.keel, (t) => {
      const w = o.w * 0.02 + 0.1;
      const up = (s: (typeof stations)[number]) => o.h * s[2];
      const line: P2[] = [
        ...stations.map((s): P2 => [s[0] * o.l * 0.998, up(s) - 0.3]),
        ...[...stations].reverse().map((s): P2 => [s[0] * o.l * 0.998, up(s) + 0.5]),
      ];
      prismX(t, line, -w, w);
    });
  },
});

/** A crane that is a fishing rod, its reel, its float and what it has caught. */
export const fishingRod = piece({
  id: 'war_rod',
  name: 'Fishing-rod crane',
  shelf: 'industry',
  sits: 'ground',
  params: {
    h: size('Height', 26, 6, 40),
    reach: size('Reach', 16, 3, 30),
    drop: size('Line', 14, 1, 30),
    skin: pick('Rod', COLOUR, 'awning'),
    base: pick('Stand', COLOUR, 'accent'),
    brass: pick('Reel', COLOUR, 'sign'),
    fish: pick('Fish', COLOUR, 'door'),
  },
  build(o, m) {
    const s = o.h / 26;
    m.part('crane', o.base, (t) => {
      lathe(
        t,
        [
          [3.4 * s, 0],
          [3.4 * s, 1 * s],
          [1.7 * s, 1.8 * s],
          [1.3 * s, 4.6 * s],
          [0, 4.6 * s],
        ],
        8,
      );
    });
    const way = (f: number): V3 => [
      (-0.8 + 0.8 * f) * s + o.reach * f * f,
      3.2 * s + (o.h - 3.2 * s) * (f * (1.62 - 0.62 * f)),
      0,
    ];
    const pts = [0.1, 0.2, 0.34, 0.52, 0.7, 0.86, 1].map(way);
    const radii = [0.8, 0.72, 0.6, 0.48, 0.36, 0.26, 0.16].map((r) => r * s);
    m.part('crane_handle', 'wood', (t) => {
      const [a, b] = [way(-0.04), way(0.14)];
      hose(t, [a, a, b, b], [0, 0.95 * s, 0.9 * s, 0], 6);
    });
    m.part('crane_rod', o.skin, (t) => {
      hose(t, [pts[0]!, ...pts, pts[6]!], [0, ...radii, 0], 6);
    });
    m.part('crane_reel', o.brass, (t) => {
      const c = way(0.2);
      for (const q of [-1, 1])
        spindle(
          t,
          [c[0] - 1.7 * s, c[1] + 0.4 * s, q * 1.1 * s - 0.2 * s],
          [0, 0, 1],
          [
            [0, 0],
            [1.7 * s, 0],
            [1.7 * s, 0.4 * s],
            [0, 0.4 * s],
          ],
          10,
        );
      for (const i of [2, 3, 4]) {
        const [k, d] = [radii[i]!, unit(add(pts[i + 1]!, pts[i]!, -1))];
        const [wide, long] = [k + 0.3 * s, 0.45 * s];
        const ring: P2[] = [
          [0, 0],
          [wide, 0],
          [wide, long],
          [0, long],
        ];
        spindle(t, pts[i]!, d, ring, 6);
      }
    });
    const tip = pts[6]!;
    const line = Math.min(o.drop, tip[1] - 4.5 * s);
    const low = tip[1] - line;
    m.part('crane_drum', 'metal', (t) => {
      const c = way(0.2);
      spindle(
        t,
        [c[0] - 1.7 * s, c[1] + 0.4 * s, -1 * s],
        [0, 0, 1],
        [
          [1.1 * s, 0],
          [1.1 * s, 2 * s],
        ],
        8,
      );
      rod(
        t,
        [c[0] - 1.7 * s, c[1] + 0.4 * s, 1.3 * s],
        [c[0] - 1.7 * s, c[1] + 0.4 * s, 2.3 * s],
        0.25 * s,
        4,
      );
      rod(
        t,
        [c[0] - 1.9 * s, c[1] + 0.4 * s, 2.2 * s],
        [c[0] + 0.3 * s, c[1] + 0.4 * s, 2.2 * s],
        0.25 * s,
        4,
      );
      m.stay(() => rod(t, tip, [tip[0], low, 0], 0.07 + 0.03 * s, 3));
    });
    // The float, half red and half white, and a fish under it.
    const f = 1.05 * s;
    m.part('float', o.skin, (t) =>
      lathe(
        t,
        [
          [0, low - f * 0.9],
          [f, low - f * 0.9],
          [f * 0.85, low - f * 0.2],
          [0, low + f * 0.15],
        ],
        8,
        tip[0],
      ),
    );
    m.part('float', 'trim', (t) =>
      lathe(
        t,
        [
          [0, low - f * 1.95],
          [f * 0.85, low - f * 1.6],
          [f, low - f * 0.9],
          [0, low - f * 0.9],
        ],
        8,
        tip[0],
      ),
    );
    m.part('fish', o.fish, (t) => {
      const y = low - f * 1.9;
      const c: V3 = [tip[0], y, 0];
      spindle(
        t,
        c,
        [0.1, -1, 0],
        [
          [0, 0],
          [0.55 * s, 0.5 * s],
          [0.75 * s, 1.3 * s],
          [0.3 * s, 2.4 * s],
          [0, 2.5 * s],
        ],
        6,
      );
      const e: V3 = [c[0] + 0.24 * s, y - 2.2 * s, 0];
      prismZ(
        t,
        [
          [e[0], e[1]],
          [e[0] + 0.95 * s, e[1] - 1.15 * s],
          [e[0], e[1] - 0.75 * s],
          [e[0] - 0.95 * s, e[1] - 1.15 * s],
        ],
        -0.12 * s,
        0.12 * s,
      );
    });
  },
});

/** A great anchor, stood up on its crown. */
export const anchor = piece({
  id: 'war_anchor',
  name: 'Anchor',
  shelf: 'garden',
  sits: 'ground',
  params: {
    h: size('Height', 6, 1.5, 16),
    skin: pick('Colour', COLOUR, 'metal'),
    foot: pick('Stone', WALLS, 'wall_alt'),
  },
  build(o, m) {
    const s = o.h / 10;
    const w = 0.42 * s;
    m.part('anchor_foot', o.foot, (t) =>
      lathe(
        t,
        [
          [2.6 * s, 0],
          [2.3 * s, 0.9 * s],
          [0, 0.9 * s],
        ],
        8,
      ),
    );
    m.part('anchor', o.skin, (t) => {
      box(t, -w, w, 0.8 * s, 8.2 * s, -w, w, ['y-']);
      box(t, -2.4 * s, 2.4 * s, 6.6 * s, 7.4 * s, -w * 1.1, w * 1.1);
      const arms: P2[] = [
        [0, 0.8],
        [2.1, 1.5],
        [3.4, 3.1],
        [4.2, 2.9],
        [3.7, 5],
        [2.2, 3.6],
        [2.8, 3.35],
        [1.7, 2.3],
        [0, 1.8],
        [-1.7, 2.3],
        [-2.8, 3.35],
        [-2.2, 3.6],
        [-3.7, 5],
        [-4.2, 2.9],
        [-3.4, 3.1],
        [-2.1, 1.5],
      ];
      prismZ(
        t,
        arms.map(([x, y]): P2 => [x * s, y * s]),
        -w * 1.15,
        w * 1.15,
      );
      const eye = (r: number, z: number): V3[] =>
        Array.from({ length: 8 }, (_, i): V3 => {
          const a = ((i + 0.5) * TURN) / 8;
          return [cos(a) * r * s, (9 + sin(a) * r) * s, z];
        });
      loft(t, [eye(0.5, -w), eye(1, -w), eye(1, w), eye(0.5, w), eye(0.5, -w)]);
    });
  },
});

/** A round place to land on, painted on the ground: a ring and a star. */
export const pad = piece({
  id: 'war_pad',
  name: 'Landing pad',
  shelf: 'garden',
  sits: 'ground',
  params: {
    r: size('Radius', 7, 2, 16),
    of: pick('Ground', ['asphalt', 'paving', 'grass'], 'asphalt'),
    ring: pick('Ring', COLOUR, 'sign'),
    star: pick('Star', COLOUR, 'trim'),
  },
  build(o, m) {
    const { r } = o;
    m.part('landing_pad', o.of, (t) =>
      lathe(
        t,
        [
          [r, 0],
          [r, 0.08],
          [0, 0.08],
        ],
        12,
      ),
    );
    m.part('pad_ring', o.ring, (t) =>
      loft(t, [level(plan(ngon(12, r * 0.9)), 0.12), level(plan(ngon(12, r * 0.78)), 0.12)]),
    );
    m.part('pad_star', o.star, (t) => cap(t, level(starPlan(r * 0.62, 0.42), 0.12), [0, 1, 0]));
  },
});

/** A belt that carries what the works has made out to the yard, on its legs. */
export const belt = piece({
  id: 'war_belt',
  name: 'Conveyor belt',
  shelf: 'industry',
  sits: 'ground',
  params: {
    w: size('Width', 3, 1, 8),
    l: size('Length', 12, 3, 40),
    h: size('Height', 1.25, 0.5, 6),
    skin: pick('Sides', COLOUR, 'sign'),
    top: pick('Belt', COLOUR, 'metal'),
    legs: pick('Legs', COLOUR, 'metal'),
  },
  build(o, m) {
    const [x, z, h] = [o.w / 2, o.l / 2, o.h];
    m.part('belt', o.top, (t) => box(t, -x + 0.15, x - 0.15, h - 0.25, h, -z - 0.1, z + 0.1));
    m.part('belt_side', o.skin, (t) => {
      for (const q of [-1, 1]) box(t, q > 0 ? x - 0.2 : -x, q > 0 ? x : -x + 0.2, h - 0.4, h + 0.2, -z, z);
    });
    m.part('belt_leg', o.legs, (t) => {
      const n = Math.max(2, Math.round(o.l / 5));
      for (let i = 0; i < n; i++) {
        const c = ((i + 0.5) / n - 0.5) * o.l;
        for (const q of [-1, 1])
          box(t, q * (x - 0.35) - 0.12, q * (x - 0.35) + 0.12, 0, h - 0.2, c - 0.12, c + 0.12, ['y-']);
      }
    });
  },
});

/** A paddling pool, blown up: two fat rings and the water in them. */
export const pool = piece({
  id: 'war_pool',
  name: 'Paddling pool',
  shelf: 'garden',
  sits: 'ground',
  params: {
    r: size('Radius', 3.5, 1.5, 10),
    a: pick('Lower ring', COLOUR, 'awning'),
    b: pick('Upper ring', COLOUR, 'sign'),
  },
  build(o, m) {
    const { r } = o;
    const f = Math.min(0.55, r * 0.16);
    const water = f * 1.4;
    m.part('pool_ring', o.a, (t) =>
      lathe(
        t,
        [
          [r - f * 0.5, 0],
          [r, f * 0.35],
          [r - f * 0.35, f],
        ],
        12,
      ),
    );
    m.part('pool_ring_top', o.b, (t) =>
      lathe(
        t,
        [
          [r - f * 0.35, f],
          [r, f * 1.5],
          [r - f * 0.6, f * 2.1],
          [r - f * 1.3, water],
        ],
        12,
      ),
    );
    m.part('pool_water', 'water', (t) => cap(t, level(plan(ngon(12, r - f * 1.3)), water), [0, 1, 0]));
  },
});

/** The handle on the side of a jack-in-the-box: an arm, and a knob to turn it by. */
export const crank = piece({
  id: 'war_crank',
  name: 'Crank handle',
  shelf: 'walls',
  sits: 'wall',
  params: {
    s: size('Length of the arm', 4, 1, 12),
    skin: pick('Arm', COLOUR, 'sign'),
    knob: pick('Knob', COLOUR, 'awning'),
  },
  build(o, m) {
    const { s } = o;
    const r = s * 0.11;
    // Up and a little to one side, as somebody left it.
    const end: V3 = [s * 0.5, s * 0.86, -s * 0.4];
    m.part('crank_plate', o.skin, (t) =>
      spindle(
        t,
        [0, 0, 0],
        [0, 0, -1],
        [
          [s * 0.26, 0],
          [s * 0.22, s * 0.12],
          [0, s * 0.12],
        ],
        8,
      ),
    );
    m.stay(() => {
      m.part('crank_arm', o.skin, (t) => {
        rod(t, [0, 0, 0], [0, 0, -s * 0.4 - r], r, 6);
        m.part('crank_arm', o.skin, (t) => rod(t, [0, 0, -s * 0.4], end, r * 0.9, 6));
      });
      m.part('crank_knob', o.knob, (t) =>
        spindle(
          t,
          add(end, [0, 0, 1], r * 1.1),
          [0, 0, -1],
          [
            [0, 0],
            [s * 0.13, 0],
            [s * 0.17, s * 0.3],
            [s * 0.13, s * 0.6],
            [0, s * 0.6],
          ],
          8,
        ),
      );
    });
  },
});
