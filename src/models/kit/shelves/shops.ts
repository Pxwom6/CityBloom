import { asin, atan2, cos, hypot, sin, tan } from '../../maths';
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
  prismX,
  prismY,
  prismZ,
  quad,
  softRect,
  tri,
  type P2,
  type Tris,
  type V3,
} from '../geometry';
import { frame, opening, pane, strip } from '../openings';
import { turnsFor } from '../drawing';
import { count, pick, piece, size, wallAndGround, yes, type Maker } from '../piece';

/**
 * The small shops' own shelf (batch 4): what says from the street and from above what each one sells, with
 * no word written anywhere. The big shapes are few and plain, so they stay on the skyline for next to
 * nothing; stripes, laces and grooves are parts of their own laid on them, which the game leaves out far off.
 */

/** How far a pane stands off its wall, as the kit's own windows do. */
const GLASS = 0.06;

const BRIGHT = ['accent', 'awning', 'sign', 'wood', 'metal', 'trim', 'door', 'wall', 'wall_alt'] as const;

// ---------------------------------------------------------------- shapes

/** Triangles leaned about a point: `x` tips their top back (+) or forward, `z` to −x (+), in radians. */
function leaned(tris: Tris, at: V3, x: number, z: number): Tris {
  const [cx, sx, cz, sz] = [cos(x), sin(x), cos(z), sin(z)];
  const out: Tris = [];
  for (let i = 0; i < tris.length; i += 3) {
    const [a, b, c] = [tris[i]! - at[0], tris[i + 1]! - at[1], tris[i + 2]! - at[2]];
    const [b1, c1] = [b * cx - c * sx, b * sx + c * cx];
    out.push(a * cz - b1 * sz + at[0], a * sz + b1 * cz + at[1], c1 + at[2]);
  }
  return out;
}

/** A strip between two lines of as many [x, y] points, the outer one anticlockwise, from z0 to z1 thick. */
function strap(t: Tris, outer: readonly P2[], inner: readonly P2[], z0: number, z1: number, ring = false) {
  const n = outer.length;
  const at = (p: P2, z: number): V3 => [p[0], p[1], z];
  const side = (a: P2, b: P2) => quad(t, at(a, z0), at(b, z0), at(b, z1), at(a, z1));
  for (let i = 0; i < (ring ? n : n - 1); i++) {
    const k = (i + 1) % n;
    const [a, b, c, d] = [outer[i]!, outer[k]!, inner[k]!, inner[i]!];
    side(a, b);
    side(c, d);
    quad(t, at(a, z1), at(b, z1), at(c, z1), at(d, z1));
    quad(t, at(b, z0), at(a, z0), at(d, z0), at(c, z0));
  }
  if (ring) return;
  side(inner[0]!, outer[0]!);
  side(outer[n - 1]!, inner[n - 1]!);
}

/** A round outline in [x, y], anticlockwise, `n` points, a flat at its foot. */
const round = (n: number, r: number, cx = 0, cy = 0, twist = 0.5): P2[] =>
  Array.from({ length: n }, (_, i) => {
    const [c, s] = cosSin(((i + twist) * 4) / n);
    return [cx + c * r, cy + s * r] as P2;
  });

/** A flat shape on the front (−z) of something, `z` in front of the wall. */
const face = (t: Tris, line: readonly P2[], z: number) =>
  cap(
    t,
    line.map(([x, y]) => [x, y, -z] as V3),
    [0, 0, -1],
  );

/** A five-pointed star, `r` to its points, standing on two of them. */
const star = (r: number, cx = 0, cy = 0): P2[] =>
  Array.from({ length: 10 }, (_, i) => {
    const [c, s] = cosSin(1 + (i * 4) / 10);
    const k = r * (i % 2 ? 0.46 : 1);
    return [cx + c * k, cy + s * k] as P2;
  });

const mix = (u: P2, v: P2, f: number): P2 => [u[0] + (v[0] - u[0]) * f, u[1] + (v[1] - u[1]) * f];

/**
 * A round thing cut like a cake into `n` parts, each too small for the skyline, round a plain core (its
 * triangles in `core`) that is not: near, the core is hidden inside; from afar it is all that is drawn.
 * What looks straight down goes with the core.
 */
function slices(m: Maker, name: string, skin: Role, n: number, tris: Tris, core?: Tris): void {
  const cut: Tris[] = Array.from({ length: n }, () => []);
  const plain = [...(core ?? [])];
  for (let i = 0; i < tris.length; i += 9) {
    if (core && normalOf(tris, i)[1] < -0.95) {
      for (let k = 0; k < 9; k++) plain.push(tris[i + k]!);
      continue;
    }
    const x = tris[i]! + tris[i + 3]! + tris[i + 6]!;
    const z = tris[i + 2]! + tris[i + 5]! + tris[i + 8]!;
    const at = Math.floor((atan2(z, x) / (2 * Math.PI) + 1) * n + 1e-6) % n;
    for (let k = 0; k < 9; k++) cut[at]!.push(tris[i + k]!);
  }
  for (const part of cut) m.part(name, skin, (t) => t.push(...part));
  if (plain.length) m.part(name, skin, (t) => t.push(...plain));
}

/** What is left of a flat outline in [across, up] between two heights. */
function clipBand(line: readonly P2[], y0: number, y1: number): P2[] {
  const half = (p: readonly P2[], y: number, s: 1 | -1): P2[] =>
    p.flatMap((a, i) => {
      const b = p[(i + 1) % p.length]!;
      const [da, db] = [(a[1] - y) * s, (b[1] - y) * s];
      const out: P2[] = da >= 0 ? [a] : [];
      if (da * db < 0) out.push(mix(a, b, da / (da - db)));
      return out;
    });
  return half(half(line, y0, 1), y1, -1);
}

/** A lathe's triangles on their own. */
function turned(outline: readonly P2[], n: number, twist = 0.5): Tris {
  const t: Tris = [];
  lathe(t, outline, n, 0, 0, twist);
  return t;
}

// ---------------------------------------------------------------- every shop's trimmings

/**
 * A shopfront with a row of top lights over the glass and the door. Its frame comes in four sides, so far
 * off there is only the glass.
 */
export const shopWindow = piece({
  id: 'top_light_front',
  name: 'Shopfront with top lights',
  shelf: 'shopfronts',
  sits: 'wall',
  params: {
    w: size('Width', 6, 1.5, 16),
    h: size('Height', 2.75, 2.25, 5),
    panes: count('Panes', 2, 1, 6),
    door: pick('Door', ['left', 'middle', 'right', 'none'], 'middle'),
    base: size('Board under the glass', 0.5, 0, 1.25),
    top: yes('Top lights', true),
    skin: pick('Frame', ['frame', 'trim', 'wood', 'accent', 'door', 'metal', 'awning'], 'trim'),
  },
  build(o, m) {
    const [wide, out, post] = [0.22, 0.3, 0.2];
    const X = o.w / 2;
    // The four sides, mitred: each its outer edge, its bevel, and back in to the glass.
    const ring = (by: number, z: number): V3[] => [
      [-X + by, by, -z],
      [-X + by, o.h - by, -z],
      [X - by, o.h - by, -z],
      [X - by, by, -z],
    ];
    const rings = [ring(0, 0), ring(0, out * 0.7), ring(wide, out), ring(wide, GLASS)];
    for (let i = 0; i < 4; i++)
      m.part(i % 2 ? 'storefront_surround' : 'storefront_frame', o.skin, (t) => {
        const k = (i + 1) % 4;
        for (let j = 0; j < 3; j++)
          quad(t, rings[j]![i]!, rings[j]![k]!, rings[j + 1]![k]!, rings[j + 1]![i]!);
      });
    const [x0, x1, top] = [-X + wide, X - wide, o.h - wide];
    const door = o.door === 'none' || o.w < 2.75 ? 0 : 1.2;
    const n = o.panes + (door ? 1 : 0);
    const glass = (x1 - x0 - door - post * (n - 1)) / o.panes;
    const at = o.door === 'right' ? 0 : o.door === 'left' ? n - 1 : Math.floor(n / 2);
    const bar = top - (o.top ? 0.62 : 0);
    let x = x0;
    for (let k = 0; k < n; k++) {
      const here = door > 0 && k === at;
      const w = here ? door : glass;
      const foot = here ? wide : Math.max(wide, o.base);
      const hole = (y: number): P2[] => [
        [x, y],
        [x + w, y],
        [x + w, top],
        [x, top],
      ];
      if (here) {
        m.part('door', 'door', (t) => strip(t, x, x + w, wide, bar, GLASS));
        m.part('door_light', 'shop_glass', (t) => strip(t, x + 0.2, x + w - 0.2, 0.95, bar - 0.25));
        if (o.top) pane(m, hole(bar), 'door_light', 'shop_glass');
      } else {
        pane(m, hole(foot), 'storefront_glass', 'shop_glass');
        if (o.base > wide)
          m.part('stall_board', o.skin, (t) =>
            box(t, x, x + w, wide, foot, -0.2, -GLASS, ['z+', 'y-', 'x-', 'x+']),
          );
      }
      x += w;
      if (k + 1 < n) {
        m.part('storefront_frame', o.skin, (t) =>
          box(t, x, x + post, wide, top, -0.22, -GLASS, ['z+', 'y+', 'y-']),
        );
        x += post;
      }
    }
    if (o.top) m.part('storefront_frame', o.skin, (t) => strip(t, x0, x1, bar - 0.07, bar + 0.07, 0.15));
  },
});

/** A tall shop window with a round head, over a board, its light on with the shop's own. */
export const archShop = piece({
  id: 'arched_shop',
  name: 'Arched shop window',
  shelf: 'shopfronts',
  sits: 'wall',
  params: {
    w: size('Width', 2, 1, 6),
    h: size('Height', 3, 1.5, 8),
    top: pick('Head', ['arch', 'round'], 'round'),
    board: size('Board under the glass', 0.5, 0, 1.25),
    bar: yes('Bars', true),
    skin: pick('Frame', ['frame', 'trim', 'wood', 'accent', 'door', 'metal'], 'frame'),
  },
  build(o, m) {
    const wide = 0.2;
    const inner = frame(m, opening(o.w, o.h, o.top), {
      style: 'deep',
      wide,
      out: 0.3,
      name: 'storefront_surround',
      role: o.skin,
    });
    pane(m, inner, 'storefront_glass', 'shop_glass');
    const x = o.w / 2 - wide;
    if (o.board > wide)
      m.part('stall_board', o.skin, (t) => box(t, -x, x, wide, o.board, -0.2, -0.06, ['z+', 'y-']));
    if (!o.bar) return;
    m.part('window_frame', o.skin, (t) => {
      const spring = o.top === 'round' ? Math.max(o.h * 0.4, o.h - o.w / 2) : o.h * 0.74;
      strip(t, -x, x, spring - 0.07, spring + 0.07, 0.11);
      if (o.w >= 1.75) strip(t, -0.06, 0.06, Math.max(wide, o.board), spring, 0.1);
    });
  },
});

/** A raised kerb round a flat roof, a side to a part: a pale rim from above, and gone from the skyline. */
export const roofKerb = piece({
  id: 'roof_kerb',
  name: 'Roof kerb',
  shelf: 'roofs',
  sits: 'top',
  params: {
    w: size('Width', 7, 1, 24),
    d: size('Depth', 5, 1, 24),
    h: size('Height', 0.4, 0.2, 1.5, 0.05),
    wide: size('Thickness', 0.35, 0.2, 0.8, 0.05),
    out: size('Stands out', 0.1, 0, 0.4, 0.05),
    skin: pick('Colour', ['trim', 'accent', 'wood', 'metal', 'wall', 'wall_alt', 'awning', 'sign'], 'trim'),
  },
  build(o, m) {
    const [x, z] = [o.w / 2 + o.out, o.d / 2 + o.out];
    const k = Math.min(o.wide, x * 0.8, z * 0.8);
    for (const s of [-1, 1]) {
      const [a, b] = s < 0 ? [-z, -z + k] : [z - k, z];
      // In lengths under eight metres: a long line of any width stays on the skyline.
      const run = (long: number, put: (t: Tris, p: number, q: number) => void) => {
        const n = Math.ceil((long * 2) / 7.9);
        for (let i = 0; i < n; i++)
          m.part('coping', o.skin, (t) =>
            put(t, -long + (2 * long * i) / n, -long + (2 * long * (i + 1)) / n),
          );
      };
      run(x, (t, p, q) => box(t, p, q, 0, o.h, a, b));
      const [c, d] = s < 0 ? [-x, -x + k] : [x - k, x];
      run(z - k, (t, p, q) => box(t, c, d, 0, o.h, p, q, ['z-', 'z+']));
    }
  },
});

/** The moulded board over a shopfront: a small step, then a lip that stands out and throws a shadow. */
export const fascia = piece({
  id: 'fascia',
  name: 'Shop fascia',
  shelf: 'shopfronts',
  sits: 'wall',
  params: {
    w: size('Width', 7, 1, 16),
    h: size('Height', 0.75, 0.25, 2, 0.05),
    out: size('Stands out', 0.35, 0.1, 1, 0.05),
    skin: pick('Colour', BRIGHT, 'trim'),
  },
  build(o, m) {
    const low = o.out * 0.45;
    m.part('fascia', o.skin, (t) =>
      prismX(
        t,
        [
          [0, 0],
          [-low, 0],
          [-low, o.h * 0.6],
          [-o.out, o.h * 0.75],
          [-o.out, o.h],
          [0, o.h],
        ],
        -o.w / 2,
        o.w / 2,
        { skip: ([a], [b]) => a === 0 && b === 0 },
      ),
    );
  },
});

/** A row of little lamps along a wall or an edge: they shine with the shop's own windows. */
export const bulbs = piece({
  id: 'bulbs',
  name: 'Row of lamps',
  shelf: 'shopfronts',
  sits: 'wall',
  params: {
    w: size('Length', 5, 0.5, 16),
    n: count('Lamps', 6, 1, 20),
    r: size('Size', 0.2, 0.1, 0.5, 0.05),
    up: yes('One above another', false),
  },
  build(o, m) {
    m.part('shop_lamps', 'shop_glass', (t) => {
      for (let k = 0; k < o.n; k++) {
        const s = o.n === 1 ? 0 : -o.w / 2 + (o.w * k) / (o.n - 1);
        const [x, y] = o.up ? [0, s + o.w / 2] : [s, 0];
        const r = o.r;
        const rim: V3[] = [
          [x + r, y, 0],
          [x, y - r, 0],
          [x - r, y, 0],
          [x, y + r, 0],
        ];
        for (let i = 0; i < 4; i++) tri(t, rim[i]!, rim[(i + 1) % 4]!, [x, y, -r * 1.2]);
      }
    });
  },
});

/** A round paper lantern under a cap, hung from an eave or a beam. */
export const lantern = piece({
  id: 'shop_lantern',
  name: 'Lantern',
  shelf: 'shopfronts',
  sits: 'ground',
  params: {
    r: size('Radius', 0.4, 0.25, 1, 0.05),
    skin: pick('Caps', ['accent', 'metal', 'wood', 'door'], 'accent'),
  },
  build(o, m) {
    const { r } = o;
    m.part('shop_lamp', 'shop_glass', (t) =>
      lathe(
        t,
        [
          [0, 0],
          [r, r * 0.55],
          [r, r * 1.15],
          [0, r * 1.7],
        ],
        6,
      ),
    );
    m.part('lamp_cap', o.skin, (t) => {
      const k = r * 0.5;
      box(t, -k, k, r * 1.4, r * 1.4 + 0.24, -k, k);
    });
  },
});

export const WARES = ['flowers', 'fish', 'loaves', 'books', 'sweets'] as const;

/** A stand of what the shop sells, out on the pavement: chunky, few, and in the shop's own colours. */
export const wares = piece({
  id: 'wares',
  name: 'Stand of wares',
  shelf: 'shopfronts',
  sits: 'ground',
  params: {
    of: pick('What of', WARES, 'flowers'),
    w: size('Width', 2, 0.75, 6),
    d: size('Depth', 1, 0.5, 2),
  },
  build(o, m) {
    const [x, z] = [o.w / 2, o.d / 2];
    const MIX: Role[] = ['sign', 'awning', 'accent'];
    if (o.of === 'flowers') {
      // Buckets of blooms, the back row standing higher.
      const n = Math.max(1, Math.round(o.w / 0.85));
      const s = o.w / n;
      const rows = o.d > 0.9 ? 2 : 1;
      const half = Math.min(s, o.d / rows) * 0.42;
      for (let row = 0; row < rows; row++)
        for (let k = 0; k < n; k++) {
          const cx = -x + s * (k + 0.5);
          const cz = rows > 1 ? (row ? z / 2 : -z / 2) : 0;
          const h = row ? 0.7 : 0.4;
          const b = half * 0.75;
          m.part('bucket', 'metal', (t) => box(t, cx - b, cx + b, 0, h, cz - b, cz + b, ['y-']));
          // A bunch of green, and the heads of it in one colour.
          const heads = ngon(5, half * 1.2).map(([a, c]) => [a + cx, h + 0.26, c + cz] as V3);
          m.part('leaf', 'hedge', (t) => {
            loft(t, [[[cx, h - 0.2, cz]], heads]);
            cap(t, heads, [0, 1, 0]);
          });
          m.part('flowers', (['accent', 'trim', 'sign'] as const)[(k + 2 * row) % 3]!, (t) =>
            loft(t, [heads, [[cx, h + 0.6, cz]]]),
          );
        }
      return;
    }
    const [front, back] = o.of === 'books' ? [0.55, 0.55] : [0.6, 0.95];
    const y = (q: number) => front + ((q + z) / o.d) * (back - front);
    m.part('stand', o.of === 'fish' ? 'trim' : 'wood', (t) =>
      prismX(
        t,
        [
          [-z, 0],
          [z, 0],
          [z, back],
          [-z, front],
        ],
        -x,
        x,
        { skip: ([, a], [, b]) => a === 0 && b === 0 },
      ),
    );
    if (o.of === 'books') {
      // Spines up, no two neighbours alike.
      const n = Math.max(2, Math.round(o.w / 0.42));
      const s = (o.w - 0.2) / n;
      for (let c = 0; c < Math.min(n, 3); c++)
        m.part('books', MIX[c]!, (t) => {
          for (let k = c; k < n; k += 3) {
            const a = -x + 0.1 + k * s;
            const h = 0.42 + ((k * 7) % 4) * 0.06;
            box(t, a + 0.02, a + s - 0.02, front, front + h, -z * 0.7, z * 0.7, ['y-']);
          }
        });
      return;
    }
    if (o.of === 'fish') {
      const n = Math.max(1, Math.round(o.w / 0.62));
      const s = o.w / n;
      for (let k = 0; k < n; k++)
        m.part('fish', k % 2 ? 'accent' : 'metal', (t) => {
          // A plump diamond with a tail, lying up the slope on its ice.
          const cx = -x + s * (k + 0.5);
          const w = Math.min(s * 0.36, 0.26);
          const p = (dx: number, q: number, up: number): V3 => [cx + dx, y(q * z) + up, q * z];
          const [nose, l, r] = [p(0, -0.85, 0.02), p(-w, -0.15, 0.02), p(w, -0.15, 0.02)];
          const [end, top] = [p(0, 0.45, 0.02), p(0, -0.2, 0.2)];
          for (const [a, b] of [
            [nose, l],
            [l, end],
            [end, r],
            [r, nose],
          ] as [V3, V3][])
            tri(t, a, b, top);
          tri(t, p(0, 0.35, 0.09), p(-w * 0.9, 0.85, 0.05), p(w * 0.9, 0.85, 0.05));
        });
      return;
    }
    const n = Math.max(1, Math.round(o.w / (o.of === 'loaves' ? 0.75 : 0.5)));
    const s = o.w / n;
    for (let k = 0; k < n; k++)
      m.part(o.of, o.of === 'loaves' ? 'accent' : MIX[k % 3]!, (t) => {
        const cx = -x + s * (k + 0.5);
        const w = s * 0.4;
        const low = [
          [-w, 0.75],
          [w, 0.75],
          [w, -0.75],
          [-w, -0.75],
        ].map(([a, q]) => [cx + a!, y(q! * z), q! * z] as V3);
        const high = low.map(([a, b, c]) => [cx + (a - cx) * 0.5, b + 0.3, c * 0.72] as V3);
        loft(t, [low, high]);
        cap(t, high, [0, 1, 0]);
      });
  },
});

/** A bench against a wall, or out on the pavement. */
export const seat = piece({
  id: 'seat',
  name: 'Bench',
  shelf: 'garden',
  sits: 'ground',
  params: {
    w: size('Width', 1.75, 0.75, 6),
    back: yes('Back', true),
    skin: pick('Colour', ['wood', 'accent', 'trim', 'awning', 'metal'], 'wood'),
  },
  build(o, m) {
    const x = o.w / 2;
    m.part('bench', o.skin, (t) => {
      box(t, -x, x, 0.38, 0.52, -0.28, 0.24);
      for (const s of [-1, 1]) {
        const c = s * (x - 0.2);
        box(t, c - 0.1, c + 0.1, 0, 0.38, -0.2, 0.18, ['y-', 'y+']);
      }
      if (o.back) box(t, -x, x, 0.52, 0.98, 0.12, 0.24, ['y-']);
    });
  },
});

// ---------------------------------------------------------------- giant signs

/** A crusty bloomer with three slashes, lying along the front of a roof. */
export const giantLoaf = piece({
  id: 'giant_loaf',
  name: 'Giant loaf',
  shelf: 'shopfronts',
  sits: 'top',
  params: {
    size: size('Length', 4.5, 1, 8),
    skin: pick('Crust', ['wood', 'accent', 'sign'], 'wood'),
    cut: pick('Cuts', ['trim', 'wall', 'wall_alt'], 'trim'),
  },
  build(o, m) {
    const L = o.size / 2;
    const [hw, h] = [L * 0.5, L * 0.86];
    // The outline across it, from the front's foot over the top to the back's: the front leans back, so its
    // cuts show from the street.
    const across: P2[] = [
      [-0.86, 0],
      [-1.06, 0.3],
      [-0.4, 0.94],
      [0.5, 0.96],
      [1.02, 0.48],
      [0.84, 0],
    ];
    const ring = (x: number, k: number) => across.map(([z, y]) => [x * L, y * h * k, z * hw * k] as V3);
    const rings = [ring(1, 0.36), ring(0.88, 0.74), ring(0.5, 0.97), ring(0, 1)];
    rings.push(ring(-0.5, 0.97), ring(-0.88, 0.74), ring(-1, 0.36));
    // A length at a time, and the plain shape inside them that the skyline has.
    for (let j = 0; j < 6; j++)
      m.part('sign', o.skin, (t) => {
        for (let i = 0; i < 5; i++)
          quad(t, rings[j]![i]!, rings[j + 1]![i]!, rings[j + 1]![i + 1]!, rings[j]![i + 1]!);
        if (j % 5 === 0) cap(t, rings[j ? 6 : 0]!, [j ? -1 : 1, 0, 0]);
      });
    m.part('sign', o.skin, (t) =>
      prismX(
        t,
        [
          [-hw * 0.84, 0],
          [hw * 0.84, 0],
          [hw * 0.45, h * 0.78],
          [-hw * 0.35, h * 0.78],
        ],
        -L * 0.6,
        L * 0.6,
      ),
    );
    // The cuts: slanting pale lenses up its front, raised where the crust has sprung.
    const [low, high] = [across[1]!, across[2]!];
    const on = (x: number, f: number, up: number): V3 => {
      const [z, y] = mix(low, high, f);
      const a = Math.abs(x);
      const k = a < 0.5 ? 1 - a * 0.06 : 0.97 - ((a - 0.5) / 0.38) * 0.23;
      return [x * L, y * h * k + up * 0.72, z * hw * k - up * 0.69];
    };
    for (const c of [-0.5, 0, 0.5])
      m.part('sign_mark', o.cut, (t) => {
        const rim = [
          on(c + 0.24, 1.02, 0),
          on(c + 0.03, 0.72, 0),
          on(c - 0.24, 0.12, 0),
          on(c - 0.03, 0.42, 0),
        ];
        for (let i = 0; i < 4; i++) tri(t, rim[(i + 1) % 4]!, rim[i]!, on(c, 0.57, L * 0.08));
      });
  },
});

/** Somebody dropped their ice cream: a splat of it for a roof, dripping at the edge, the cone on top. */
export const droppedCone = piece({
  id: 'dropped_cone',
  name: 'Dropped ice cream',
  shelf: 'roofs',
  sits: 'top',
  params: {
    r: size('Radius', 3, 1.5, 4.5),
    h: size('Cone', 3.5, 2, 8),
    drip: size('Drips', 0.6, 0.25, 1.25, 0.05),
    skin: pick('Flavour', ['sign', 'awning', 'accent', 'trim', 'wall_alt'], 'sign'),
    cone: pick('Cone', ['wood', 'accent'], 'wood'),
  },
  build(o, m) {
    const n = 10;
    const { r } = o;
    // No flatter than it is wide.
    const h = Math.max(o.h, r);
    const ring = (k: number, y: number, wob = 0, low = 0): V3[] =>
      Array.from({ length: n }, (_, i) => {
        const [c, s] = cosSin((-i * 4) / n);
        const f = i % 2 ? 1 : 1 - wob;
        return [c * r * k * f, y - (i % 2 ? low : 0), s * r * k * f];
      });
    const base = r * 0.5 + 0.2;
    // From its drips up: the edge, the shoulder, the swirl on top.
    const edge = ring(1, 0.22, 0.1);
    const neck = ring(0.62, r * 0.13 + 0.2);
    const belly = ring(0.72, r * 0.32 + 0.2);
    const top = ring(0.5, r * 0.6 + 0.2);
    const skirt: Tris = [];
    loft(skirt, [ring(0.7, 0), ring(0.99, -0.12, 0.12, o.drip), edge]);
    const shoulder: Tris = [];
    loft(shoulder, [edge, neck]);
    const under: Tris = [];
    loft(under, [neck, belly]);
    const scoop: Tris = [];
    loft(scoop, [belly, ring(0.68, r * 0.47 + 0.2), top]);
    cap(scoop, top, [0, 1, 0]);
    const core: P2[] = [
      [r * 0.58, 0],
      [r * 0.8, 0.14],
      [0, r * 0.32],
    ];
    slices(m, 'roof', o.skin, n, skirt, turned(core, 6));
    slices(m, 'roof', o.skin, n, shoulder);
    slices(m, 'roof', o.skin, n, under);
    slices(m, 'roof', o.skin, 5, scoop);
    // Sprinkles, lying about on the slope of it.
    const SPRINKLE: Role[] = ['trim', 'accent', 'awning', 'sign'];
    for (let i = 0; i < n; i++) {
      const [a, b, c, d] = [edge[i]!, edge[(i + 1) % n]!, neck[(i + 1) % n]!, neck[i]!];
      const on = (u: number, v: number): V3 =>
        [0, 1, 2].map((q) => {
          const [low, high] = [a[q]! + (b[q]! - a[q]!) * u, d[q]! + (c[q]! - d[q]!) * u];
          return low + (high - low) * v + (q === 1 ? 0.07 : 0);
        }) as unknown as V3;
      const [u, v, lean] = [
        0.35 + 0.3 * ((i * 7) % 3 === 0 ? 1 : 0),
        0.3 + ((i * 3) % 4) * 0.13,
        i % 2 ? 1 : -1,
      ];
      const [p, q] = [0.13, 0.17];
      const skin = SPRINKLE.filter((k) => k !== o.skin)[i % 3]!;
      m.part('sprinkle', skin, (t) =>
        cap(
          t,
          [
            on(u - p - 0.05, v - q * lean),
            on(u - p + 0.05, v - q * lean - 0.1),
            on(u + p + 0.05, v + q * lean),
            on(u + p - 0.05, v + q * lean + 0.1),
          ],
          [0, 1, 0],
        ),
      );
    }
    // The cone, wrong way up and tipping over, its rim a round of its own.
    const R = r * 0.46;
    const tip = (t: Tris) => leaned(t, [0, 0, 0], -0.08, 0.16).map((v, i) => (i % 3 === 1 ? v + base : v));
    const rim: P2[] = [
      [0, 0],
      [R * 1.16, 0],
      [R * 1.22, h * 0.15],
      [R * 0.9, h * 0.19],
    ];
    slices(m, 'sign', o.cone, 4, tip(turned(rim, 8)));
    m.part('sign', o.cone, (t) =>
      t.push(
        ...tip(
          turned(
            [
              [0, h * 0.1],
              [R * 0.94, h * 0.1],
              [0, h],
            ],
            8,
          ),
        ),
      ),
    );
  },
  host(o) {
    const t: Tris = [];
    prismY(t, ngon(10, (o.r as number) * 0.72), -2, 0);
    return t;
  },
});

/** The barber's pole: three colours winding up a drum between a foot and a round cap. */
export const barberPole = piece({
  id: 'barber_pole',
  name: 'Barber’s pole',
  shelf: 'shopfronts',
  sits: 'ground',
  params: {
    r: size('Radius', 0.6, 0.25, 2, 0.05),
    h: size('Height', 6, 3.5, 14),
    turns: count('Bands', 6, 2, 10),
    cap: pick('Ends', ['metal', 'sign', 'trim', 'accent'], 'metal'),
    a: pick('First stripe', ['accent', 'awning', 'sign'], 'accent'),
    b: pick('Second stripe', ['door', 'awning', 'sign', 'metal'], 'door'),
  },
  build(o, m) {
    const n = 7;
    const { r } = o;
    const [y0, y1] = [Math.min(0.9, o.h * 0.14), o.h - r * 1.5];
    const line = ngon(n, r);
    // The colours climb one round of four as they go once about it, flat on each side of the drum.
    const SKIN: Role[] = [o.a, 'trim', o.b, 'trim'];
    const band = (y1 - y0) / o.turns;
    const parts: Tris[] = [[], [], [], []];
    for (let i = 0; i < n; i++) {
      const [a, b] = [line[i]!, line[(i + 1) % n]!];
      const [p, q] = [(i * 4 * band) / n, ((i + 1) * 4 * band) / n];
      const keep = (y: number) => Math.max(y0, Math.min(y1, y));
      for (let j = -5; j < o.turns; j++) {
        // The band's foot and head at each side, cut off at the drum's ends.
        const foot = [y0 + j * band + p, y0 + j * band + q] as const;
        const edge: P2[] = [
          [0, foot[0]],
          [1, foot[1]],
          [1, foot[1] + band],
          [0, foot[0] + band],
        ];
        if (keep(foot[1] + band) <= y0 || keep(foot[0]) >= y1) continue;
        const shape = clipBand(edge, y0, y1).map(([f, y]) => {
          const [x, z] = mix(a, b, f);
          return [x, y, z] as V3;
        });
        const [ox, oz] = [a[0] + b[0], a[1] + b[1]];
        if (shape.length > 2) cap(parts[((j % 4) + 4) % 4]!, shape, [ox, 0, oz]);
      }
    }
    // Its stripes climb as it goes round.
    m.turn({ at: [0, 0, 0], axis: [0, 1, 0], by: 'power', rate: turnsFor(r, 0.6, 8) }, () =>
      parts.forEach((p, c) => p.length && m.part('pole_stripe', SKIN[c]!, (t) => t.push(...p))),
    );
    m.part('pole_end', o.cap, (t) =>
      lathe(
        t,
        [
          [r * 1.5, 0],
          [r * 1.15, y0],
          [0, y0],
        ],
        n,
      ),
    );
    m.part('pole_end', o.cap, (t) =>
      lathe(
        t,
        [
          [0, y1],
          [r * 1.25, y1],
          [r * 1.25, y1 + r * 0.4],
          [r * 0.9, y1 + r],
          [0, y1 + r * 1.5],
        ],
        n,
      ),
    );
  },
});

/** A cup and saucer as big as a room, with the steam still rising. */
export const giantCup = piece({
  id: 'giant_cup',
  name: 'Giant cup',
  shelf: 'shopfronts',
  sits: 'top',
  params: {
    size: size('Size', 3, 1, 6),
    skin: pick('Cup', ['trim', 'sign', 'accent', 'awning'], 'trim'),
    stripe: pick('Stripe', ['accent', 'awning', 'sign', 'door'], 'accent'),
    steam: yes('Steam', true),
  },
  build(o, m) {
    const n = 10;
    const r = o.size * 0.42;
    const y1 = r * 1.6;
    const saucer: P2[] = [
      [r * 0.8, 0],
      [r * 1.5, r * 0.2],
      [r * 1.42, r * 0.3],
      [0, r * 0.2],
    ];
    slices(m, 'saucer', o.skin, n / 2, turned(saucer, n));
    // The cup in three rounds, the middle one its stripe, about a plain drum that is all the skyline has.
    const [low, a, b]: P2[] = [
      [r * 0.5, r * 0.18],
      [r * 0.88, r * 0.72],
      [r * 0.96, r * 1.14],
    ] as P2[] as [P2, P2, P2];
    const drum: P2[] = [
      [r * 0.5, r * 0.2],
      [r * 0.8, y1 - r * 0.25],
      [0, y1 - r * 0.25],
    ];
    slices(m, 'sign', o.skin, n / 2, turned([low!, a!], n), turned(drum, 5));
    slices(m, 'sign_mark', o.stripe, n / 2, turned([a!, b!], n));
    slices(m, 'sign', o.skin, n / 2, turned([b!, [r, y1], [r * 0.82, y1 - r * 0.04]], n));
    m.part('sign_top', 'wood', (t) =>
      cap(
        t,
        ngon(n, r * 0.82).map(([x, z]) => [x, y1 - r * 0.04, z] as V3),
        [0, 1, 0],
      ),
    );
    // The handle, a chunky ear on the left.
    m.part('handle', o.skin, (t) => {
      const [c, y] = [r * 0.92, r * 0.98];
      const arc = (R: number): P2[] =>
        [-1.02, -0.4, 0.4, 1.02].map((q) => {
          const [a, b] = cosSin(q);
          return [c + a * R, y + b * R] as P2;
        });
      strap(t, arc(r * 0.56), arc(r * 0.3), -r * 0.13, r * 0.13);
    });
    if (!o.steam) return;
    // A curl of steam, flat to the street and thick enough to hold from the side.
    for (const s of [1])
      m.part('steam', 'trim', (t) => {
        const [x, w, y] = [0, r * 0.2, y1 + r * 0.12];
        const line: P2[] = [
          [0, 0],
          [s * r * 0.2, r * 0.35],
          [-s * r * 0.12, r * 0.75],
          [s * r * 0.12, r * 1.2],
        ];
        const thick = [0.5, 1, 1, 0.25];
        const right = line.map(([a, b], i) => [x + a + w * thick[i]!, y + b] as P2);
        const left = line.map(([a, b], i) => [x + a - w * thick[i]!, y + b] as P2);
        strap(t, right, left, -r * 0.13, r * 0.13);
      });
  },
});

/** A record standing on its edge on the roof, taller than a door, its label in the shop's own colour. */
export const giantRecord = piece({
  id: 'giant_record',
  name: 'Giant record',
  shelf: 'shopfronts',
  sits: 'top',
  params: {
    r: size('Radius', 2, 0.75, 4),
    sunk: size('Sunk in', 0.5, 0, 1),
    thick: size('Thickness', 0.35, 0.2, 0.8, 0.05),
    label: pick('Label', ['sign', 'awning', 'accent', 'trim'], 'sign'),
    skin: pick('Colour', ['metal', 'accent', 'door'], 'metal'),
  },
  build(o, m) {
    const n = 14;
    const { r } = o;
    // It goes down into the roof no further than its label's edge.
    const cy = Math.max(r * 0.45, r - o.sunk);
    const z = o.thick / 2;
    // Cut off flat where it meets the roof.
    const disc = (sides: number, R: number): P2[] =>
      round(sides, R, 0, cy)
        .map(([x, y]) => [x, Math.max(0, y)] as P2)
        .filter(([, y], i, all) => {
          const [a, b] = [all[(i + sides - 1) % sides]!, all[(i + 1) % sides]!];
          return y > 0 || a[1] > 0 || b[1] > 0;
        });
    // In wedges, about a plainer disc that is all the skyline has.
    const line = disc(n, r);
    const wedges = 5;
    for (let q = 0; q < wedges; q++)
      m.part('sign', o.skin, (t) => {
        const on = line.length;
        for (let i = Math.round((on * q) / wedges); i < Math.round((on * (q + 1)) / wedges); i++) {
          const [a, b] = [line[i]!, line[(i + 1) % on]!];
          if (a[1] > 0 || b[1] > 0)
            quad(t, [a[0], a[1], -z], [b[0], b[1], -z], [b[0], b[1], z], [a[0], a[1], z]);
          tri(t, [a[0], a[1], z], [b[0], b[1], z], [0, cy, z]);
          tri(t, [b[0], b[1], -z], [a[0], a[1], -z], [0, cy, -z]);
        }
      });
    m.part('sign', o.skin, (t) => prismZ(t, disc(8, r * 0.93), -z * 0.8, z * 0.8));
    for (const f of [-1, 1]) {
      const flat = (t: Tris, line: P2[], out: number) =>
        cap(
          t,
          line.map(([x, y]) => [x, y, f * (z + out)] as V3),
          [0, 0, f],
        );
      // The shine across the grooves: two wedges of a lighter ring.
      m.part('sign_shine', 'glass', (t) => {
        for (const from of [0.35, 2.35]) {
          const arc = (R: number) =>
            [0, 0.33, 0.66].map((q) => {
              const [c, s] = cosSin(from + q);
              return [c * R, Math.max(0.02, cy + s * R)] as P2;
            });
          flat(t, [...arc(r * 0.86), ...arc(r * 0.5).reverse()], 0.04);
        }
      });
      m.part('sign_label', o.label, (t) => flat(t, round(8, r * 0.38, 0, cy), 0.05));
      m.part('sign_hub', 'trim', (t) => flat(t, round(4, r * 0.09, 0, cy, 0), 0.09));
    }
  },
});

/** A cut stone the size of a car, held up in four gold claws. */
export const giantGem = piece({
  id: 'giant_gem',
  name: 'Giant jewel',
  shelf: 'shopfronts',
  sits: 'top',
  params: {
    r: size('Radius', 1.5, 0.75, 4),
    claw: pick('Claws', ['accent', 'metal', 'sign', 'trim'], 'accent'),
    skin: pick('Stone', ['shop_glass', 'glass', 'awning', 'sign', 'trim'], 'shop_glass'),
  },
  build(o, m) {
    const { r } = o;
    const n = 8;
    const foot = r * 0.3;
    m.part('sign', o.skin, (t) => {
      // Point down, a wide middle, and a cut top: two rings turned against each other catch the light.
      const ring = (R: number, y: number, twist: number): V3[] =>
        Array.from({ length: n }, (_, i) => {
          const [c, s] = cosSin((-(i + twist) * 4) / n);
          return [c * R, foot + y, s * R];
        });
      const [low, mid, top] = [ring(r, r * 0.8, 0), ring(r, r * 0.95, 0), ring(r * 0.6, r * 1.38, 0.5)];
      loft(t, [[[0, foot - r * 0.1, 0]], low, mid]);
      for (let i = 0; i < n; i++) {
        const k = (i + 1) % n;
        tri(t, mid[i]!, mid[k]!, top[i]!);
        tri(t, mid[k]!, top[k]!, top[i]!);
      }
      cap(t, top, [0, 1, 0]);
    });
    m.part('claw_ring', o.claw, (t) =>
      lathe(
        t,
        [
          [0, 0],
          [r * 0.62, 0],
          [r * 0.42, foot],
          [0, foot],
        ],
        n,
      ),
    );
    m.part('claw', o.claw, (t) => {
      const w = r * 0.11;
      for (let q = 0; q < 4; q++) {
        const arm: Tris = [];
        prismX(
          arm,
          [
            [-r * 0.3, foot * 0.6],
            [-r * 0.42, foot * 0.4],
            [-r * 1.12, foot + r * 0.78],
            [-r * 1.12, foot + r * 1.02],
            [-r * 0.98, foot + r * 1.02],
          ],
          -w,
          w,
        );
        const [c, s] = cosSin(q + 0.5);
        for (let i = 0; i < arm.length; i += 3)
          t.push(arm[i]! * c + arm[i + 2]! * s, arm[i + 1]!, -arm[i]! * s + arm[i + 2]! * c);
      }
    });
  },
});

// ---------------------------------------------------------------- roofs that say it

/** A book lying open for a roof: its cover a shallow V over the shop, white pages with lines, a ribbon. */
export const bookRoof = piece({
  id: 'book_roof',
  name: 'Open-book roof',
  shelf: 'roofs',
  sits: 'top',
  params: {
    w: size('Width of the walls', 6.5, 2, 14),
    d: size('Depth of the walls', 6, 2, 16),
    rise: size('Rise', 2, 0.75, 5),
    pages: size('Pages', 0.6, 0.3, 1.25, 0.05),
    lines: count('Lines a page', 5, 0, 9),
    skin: pick('Cover', ['awning', 'accent', 'roof', 'sign'], 'awning'),
    mark: pick('Ribbon', ['none', 'accent', 'sign', 'awning', 'trim'], 'accent'),
  },
  build(o, m) {
    const x = o.w / 2;
    const z = o.d / 2;
    const [W, lid] = [x + 0.5, 0.24];
    const k = o.rise / W;
    // The page's end on one side: up from the fold, over its swell, out to the edge.
    const P = W - 0.25;
    const [fold, swell] = [lid + 0.14, W * 0.2];
    const top: P2[] = [
      [P, k * P + lid + o.pages],
      [swell, k * swell + lid + o.pages * 1.2],
    ];
    const left = (p: P2): P2 => [-p[0], p[1]];
    // The walls run up under the cover, a wedge each side.
    for (const s of [1, -1])
      m.part('gable', 'wall', (t) => {
        const wedge: P2[] = [
          [0, 0],
          [x, 0],
          [x, k * x],
        ];
        prismZ(t, s > 0 ? wedge : wedge.map(left).reverse(), -z, z);
      });
    m.part('roof', o.skin, (t) =>
      prismZ(
        t,
        [
          [0, 0],
          [W, k * W],
          [W, k * W + lid],
          [0, lid],
          [-W, k * W + lid],
          [-W, k * W],
        ],
        -z - 0.5,
        z + 0.5,
      ),
    );
    m.part('pages', 'trim', (t) =>
      prismZ(
        t,
        [[0, lid], [P, k * P + lid], ...top, [0, fold], left(top[1]!), left(top[0]!), [-P, k * P + lid]],
        -z - 0.28,
        z + 0.28,
      ),
    );
    // Lines on each page, a short one last, and a picture at the head of one. Nothing anybody could read.
    const at = (f: number, s: number, q: number): V3 => {
      const [a, b] = mix(top[1]!, top[0]!, f);
      return [a * s, b + 0.05, q];
    };
    const patch = (name: string, skin: Role, s: number, f0: number, f1: number, z0: number, z1: number) =>
      m.part(name, skin, (t) =>
        cap(t, [at(f0, s, z0), at(f1, s, z0), at(f1, s, z1), at(f0, s, z1)], [-s * k, 1, 0]),
      );
    const step = (o.d - 0.3) / (o.lines + 1);
    for (const s of [1, -1])
      for (let i = 0; i < o.lines; i++) {
        const c = z - 0.15 - step * (i + 1);
        if (s > 0 && c > z * 0.28) continue;
        patch('sill', 'metal', s, 0.1, i === o.lines - 1 ? 0.55 : 0.88, c - 0.1, c + 0.1);
      }
    if (o.lines) patch('page_picture', 'sign', 1, 0.16, 0.82, z * 0.36, z * 0.88);
    // Fine lines along the pages' ends.
    for (const f of [-1, 1])
      for (const s of [-1, 1])
        m.part('sill', 'wood', (t) => {
          for (const q of [0.35, 0.68])
            cap(
              t,
              [
                [swell, k * swell + lid + o.pages * q * 1.1 - 0.03],
                [P - 0.08, k * P + lid + o.pages * q - 0.03],
                [P - 0.08, k * P + lid + o.pages * q + 0.03],
                [swell, k * swell + lid + o.pages * q * 1.1 + 0.03],
              ].map(([a, b]) => [a! * s, b!, f * (z + 0.32)] as V3),
              [0, 0, f],
            );
        });
    if (o.mark === 'none') return;
    // Down the fold and over the front edge, its end cut in a swallow's tail.
    const [wide, y, front] = [0.24, fold + 0.12, -z - 0.62];
    m.part('bookmark', o.mark, (t) => box(t, -wide, wide, fold - 0.1, y, front, z * 0.9));
    m.part('bookmark', o.mark, (t) =>
      prismZ(
        t,
        [
          [-wide, -0.45],
          [0, -0.22],
          [wide, -0.45],
          [wide, y],
          [-wide, y],
        ],
        front - 0.12,
        front,
      ),
    );
  },
  host: () => {
    const t: Tris = [];
    box(t, -99, 99, -2, 0, -99, 99);
    return t;
  },
});

/** A market tent: one plain ridge in a bright colour, white stripes laid over it, a pointed edge all along. */
export const marketTent = piece({
  id: 'market_tent',
  name: 'Market tent',
  shelf: 'roofs',
  sits: 'ground',
  params: {
    w: size('Width', 5, 2, 10),
    d: size('Length', 9, 2, 16),
    h: size('Height of the poles', 2.75, 2, 6),
    rise: size('Rise', 1.75, 0.5, 5),
    stripes: count('White stripes', 4, 0, 8),
    poles: count('Poles a side', 3, 2, 6),
    skin: pick('Colour', ['awning', 'sign', 'accent', 'roof', 'wall_alt'], 'awning'),
  },
  build(o, m) {
    const [x, z] = [o.w / 2, o.d / 2];
    const [thick, edge, y] = [0.14, 0.45, o.h];
    m.part('tent', o.skin, (t) =>
      prismZ(
        t,
        [
          [x, y],
          [x, y + thick],
          [0, y + o.rise + thick],
          [-x, y + thick],
          [-x, y],
          [0, y + o.rise],
        ],
        -z,
        z,
      ),
    );
    const n = o.stripes * 2 + 1;
    const s = o.d / n;
    const k = o.rise / x;
    for (let i = 1; i < n; i += 2)
      m.part('tent_stripe', 'trim', (t) => {
        const [a, b] = [-z + i * s, -z + (i + 1) * s];
        const up = thick + 0.04;
        for (const f of [-1, 1])
          cap(
            t,
            [
              [0, y + o.rise + up, a],
              [0, y + o.rise + up, b],
              [f * x, y + up, b],
              [f * x, y + up, a],
            ],
            [f * k, 1, 0],
          );
      });
    // The pointed edge hanging from both eaves: each stripe's own tail, seen from both sides.
    for (const f of [-1, 1])
      for (let i = 0; i < n; i++)
        m.part('tent_edge', i % 2 ? 'trim' : o.skin, (t) => {
          const [a, b] = [-z + i * s, -z + (i + 1) * s];
          for (const g of [-1, 1])
            cap(
              t,
              [
                [y + thick, a],
                [y + thick, b],
                [y - edge * 0.45, b],
                [y - edge, (a + b) / 2],
                [y - edge * 0.45, a],
              ].map(([v, w]) => [f * x + g * 0.03, v!, w!] as V3),
              [g, 0, 0],
            );
        });
    for (let i = 0; i < o.poles; i++)
      for (const f of [-1, 1])
        m.part('storefront_frame', 'trim', (t) => {
          const c = -z + 0.25 + ((o.d - 0.5) * i) / (o.poles - 1);
          const a = f * (x - 0.22);
          box(t, a - 0.1, a + 0.1, 0, y + 0.12 * k + 0.02, c - 0.1, c + 0.1, ['y-', 'y+']);
        });
  },
  host(o) {
    const t: Tris = [];
    const [x, z, h] = [(o.w as number) / 2, (o.d as number) / 2, o.h as number];
    box(t, -99, 99, -2, 0, -99, 99);
    // The poles' heads run up into the tent itself.
    box(t, -x, x, h, h + (o.rise as number), -z, z);
    return t;
  },
});

/** A wave about to break: the roof climbs in lapped rounds of tiles and curls over in white. */
export const waveRoof = piece({
  id: 'wave_roof',
  name: 'Wave roof',
  shelf: 'roofs',
  sits: 'top',
  params: {
    w: size('Width of the walls', 7, 3, 14),
    d: size('Depth of the walls', 5.5, 2, 16),
    rise: size('Rise', 2.75, 1.5, 6),
    out: size('Ends stand out', 0.2, 0, 1, 0.05),
    skin: pick('Colour', ['accent', 'metal', 'roof', 'awning'], 'accent'),
    light: pick('Lighter tiles', ['none', 'metal', 'trim', 'glass', 'water'], 'metal'),
  },
  build(o, m) {
    const z = o.d / 2 + o.out;
    const p = (x: number, y: number): P2 => [x * o.w, y * o.rise];
    // From the back of the wave (−x) up to its crest and down into the hollow it is about to fill.
    const back = [p(-0.52, 0), p(-0.5, 0.2), p(-0.38, 0.52), p(-0.2, 0.8), p(0, 0.95)];
    const curl = [p(0.18, 0.93), p(0.34, 0.6)];
    const hollow = [p(0.15, 0.68), p(0.06, 0.46), p(0.2, 0.24)];
    const flat = [p(0.38, 0.17), p(0.52, 0.15), p(0.52, 0)];
    m.part('roof', o.skin, (t) => prismZ(t, [...back, ...curl, ...hollow, ...flat], -z, z));
    // White water along the crest, thicker than the wave and standing past its ends.
    m.part('foam', 'trim', (t) =>
      prismZ(
        t,
        [
          p(-0.05, 0.86),
          p(-0.02, 1.06),
          p(0.18, 1.05),
          p(0.34, 0.86),
          p(0.42, 0.48),
          p(0.24, 0.66),
          p(0.13, 0.84),
        ],
        -z - 0.16,
        z + 0.16,
      ),
    );
    // Fingers of it reaching down from the lip, no two alike.
    const fingers = Math.max(3, Math.round(o.d / 1.3));
    for (let i = 0; i < fingers; i++)
      m.part('foam_finger', 'trim', (t) => {
        const step = (z * 2) / fingers;
        const [c, w] = [-z + step * (i + 0.5), step * (i % 2 ? 0.36 : 0.44)];
        const [a, b, tip] = [p(0.29, 0.62), p(0.385, 0.56), p(0.395, i % 2 ? 0.36 : 0.29)];
        const at = (q: P2, k: number): V3 => [q[0], q[1], c + k * w];
        const low = [at(tip, -0.5), at(tip, 0.5)] as const;
        quad(t, at(b, 1), low[1], low[0], at(b, -1));
        quad(t, at(a, -1), low[0], low[1], at(a, 1));
        tri(t, at(b, -1), low[0], at(a, -1));
        tri(t, at(a, 1), low[1], at(b, 1));
        quad(t, at(a, -1), at(a, 1), at(b, 1), at(b, -1));
      });
    if (o.light === 'none') return;
    // Lapped rounds of lighter tiles up its back.
    for (let i = 0; i + 1 < back.length; i++) {
      const [a, b] = [back[i]!, back[i + 1]!];
      const l = hypot(b[0] - a[0], b[1] - a[1]);
      const n: P2 = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
      const on = (f: number, up: number): P2 => {
        const q = mix(a, b, f);
        return [q[0] + n[0] * up, q[1] + n[1] * up];
      };
      m.part('wave_tiles', o.light as Role, (t) =>
        prismZ(t, [on(0.08, 0.14), on(0.62, 0.04), on(0.62, -0.05), on(0.08, -0.05)], -z - 0.05, z + 0.05),
      );
    }
  },
});

/** A front with two ears: a flat board standing up past the roof, pink inside the ears, with whiskers. */
export const earedFront = piece({
  id: 'eared_front',
  name: 'Front with ears',
  shelf: 'walls',
  sits: 'wall',
  params: {
    w: size('Width', 7, 3, 12),
    h: size('Height', 5, 3, 10),
    ear: size('Ears', 2, 1, 4),
    d: size('Thickness', 0.5, 0.25, 1),
    skin: pick('Colour', ['wall', 'wall_alt', 'accent'], 'wall'),
    inside: pick('Inside the ears', ['accent', 'wall_alt', 'trim', 'awning'], 'accent'),
    face: yes('Nose and whiskers', true),
    nose: size('Nose above the foot', 1.25, 0.5, 6),
  },
  build(o, m) {
    const x = o.w / 2;
    // `h` is to the top of the head; the ears stand on it.
    const [top, wide] = [o.h, Math.min(o.ear * 1.1, x * 0.8)];
    m.part('false_front', o.skin, (t) =>
      prismZ(
        t,
        [
          [x, 0],
          [x, top],
          [x - wide * 0.2, top + o.ear],
          [x - wide, top + o.ear * 0.14],
          [-x + wide, top + o.ear * 0.14],
          [-x + wide * 0.2, top + o.ear],
          [-x, top],
          [-x, 0],
        ],
        -o.d,
        0,
      ),
    );
    m.part('ear', o.inside, (t) => {
      for (const s of [-1, 1])
        face(
          t,
          [
            [s * (x - wide * 0.14), top + o.ear * 0.12],
            [s * (x - wide * 0.26), top + o.ear * 0.76],
            [s * (x - wide * 0.72), top + o.ear * 0.24],
          ],
          o.d + 0.05,
        );
    });
    if (!o.face) return;
    const y = Math.min(o.nose, o.h - 1);
    const k = o.w * 0.055;
    m.part('nose', o.inside, (t) =>
      prismZ(
        t,
        [
          [-k, y + k * 0.7],
          [0, y - k * 0.7],
          [k, y + k * 0.7],
          [k * 0.55, y + k * 1.1],
          [-k * 0.55, y + k * 1.1],
        ],
        -o.d - 0.24,
        -o.d,
        { open: 'end' },
      ),
    );
    m.part('whisker', 'trim', (t) => {
      const [a, b] = [o.w * 0.12, o.w * 0.44];
      for (const s of [-1, 1])
        for (const q of [-1, 1])
          prismZ(
            t,
            [
              [s * a, y + q * 0.12 - 0.05],
              [s * b, y + q * 0.34 - 0.08],
              [s * b, y + q * 0.34 + 0.08],
              [s * a, y + q * 0.12 + 0.05],
            ],
            -o.d - 0.12,
            -o.d,
            { open: 'end' },
          );
    });
  },
  host(o) {
    const t: Tris = [];
    const x = (o.w as number) / 2;
    box(t, -99, 99, -99, 199, 0, 2);
    box(t, -x, x, 0, o.h as number, -(o.d as number), 0);
    return t;
  },
});

/** A tail with a curl at its end, standing up behind a roof. */
export const catTail = piece({
  id: 'curled_tail',
  name: 'Curled tail',
  shelf: 'rooftop',
  sits: 'top',
  params: { h: size('Height', 3, 1, 6), skin: pick('Colour', ['wall', 'wall_alt', 'accent'], 'wall') },
  build(o, m) {
    const w = o.h * 0.09;
    const line: P2[] = [
      [0, 0],
      [0.03, 0.4],
      [-0.12, 0.7],
      [-0.05, 0.95],
      [0.18, 0.98],
      [0.28, 0.8],
    ];
    const thick = [1.2, 1.2, 1.1, 1, 0.9, 0.7];
    const edge = (s: number): P2[] =>
      line.map(([x, y], i) => {
        const [a, b] = [line[Math.max(0, i - 1)]!, line[Math.min(line.length - 1, i + 1)]!];
        const l = hypot(b[0] - a[0], b[1] - a[1]);
        const k = (s * w * thick[i]!) / o.h;
        return [
          (x + ((b[1] - a[1]) / l) * k) * o.h,
          i ? Math.max(0, (y - ((b[0] - a[0]) / l) * k) * o.h) : 0,
        ];
      });
    m.part('tail', o.skin, (t) => strap(t, edge(1), edge(-1), -w, w));
  },
});

/** Clothes on a line between two posts, blowing this way and that. */
export const washingLine = piece({
  id: 'washing_line',
  name: 'Washing line',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    w: size('Length', 6, 2, 12),
    h: size('Height', 2, 1.25, 4),
    n: count('Clothes', 5, 1, 10),
    first: count('Starts with', 0, 0, 5),
  },
  build(o, m) {
    const x = o.w / 2;
    for (const s of [-1, 1])
      m.part('line_post', 'trim', (t) => {
        const a = s * x;
        box(t, a - 0.1, a + 0.1, 0, o.h + 0.16, -0.1, 0.1, ['y-']);
      });
    m.part('line', 'trim', (t) => box(t, -x, x, o.h - 0.06, o.h, -0.03, 0.03));
    const step = (o.w - 0.5) / o.n;
    const k = Math.min(step * 0.62, o.h * 0.62);
    const TEE: P2[] = [
      [-0.32, -1.15],
      [0.32, -1.15],
      [0.32, -0.45],
      [0.62, -0.55],
      [0.72, -0.2],
      [0.3, 0],
      [-0.3, 0],
      [-0.72, -0.2],
      [-0.62, -0.55],
      [-0.32, -0.45],
    ];
    const TROUSERS: P2[] = [
      [-0.42, -1.35],
      [-0.1, -1.35],
      [0, -0.45],
      [0.1, -1.35],
      [0.42, -1.35],
      [0.34, 0],
      [-0.34, 0],
    ];
    const SHEET: P2[] = [
      [-0.72, -1.2],
      [0.72, -1.2],
      [0.72, 0],
      [-0.72, 0],
    ];
    const WHAT = [TEE, SHEET, TROUSERS, TEE, SHEET, TEE];
    const SKIN: Role[] = ['awning', 'trim', 'accent', 'sign', 'awning', 'accent', 'sign'];
    for (let i = 0; i < o.n; i++)
      m.part('clothes', SKIN[(i + o.first) % 7]!, (t) => {
        const c = -x + 0.25 + step * (i + 0.5);
        const blow = i % 2 ? 0.34 : 0.2;
        const lift = 0.045 / hypot(1, blow);
        for (const f of [-1, 1])
          cap(
            t,
            WHAT[(i + o.first) % 6]!.map(
              ([a, b]) => [c + a * k, o.h - 0.08 + b * k + f * lift * blow, f * lift - b * k * blow] as V3,
            ),
            [0, 0, f],
          );
      });
  },
});

/** A tin of paint as tall as the shop: a rim, a lid's worth of colour running down it, and its handle. */
export const paintTin = piece({
  id: 'paint_tin',
  name: 'Giant paint tin',
  shelf: 'shopfronts',
  sits: 'ground',
  params: {
    r: size('Radius', 2, 1, 4),
    h: size('Height', 5, 2, 10),
    skin: pick('Tin', ['metal', 'trim', 'wall', 'wall_alt'], 'metal'),
    paint: pick('Paint', ['awning', 'sign', 'accent', 'door'], 'awning'),
    handle: yes('Handle', true),
  },
  build(o, m) {
    const n = 10;
    const { r, h } = o;
    const rim = 0.16;
    const drum = (R: number, H: number, sides: number) =>
      turned(
        [
          [R, 0],
          [R, H],
          [0, H],
        ],
        sides,
      );
    slices(
      m,
      'tin',
      o.skin,
      n,
      turned(
        [
          [r, 0],
          [r, h - 0.28],
        ] as P2[],
        n,
      ),
      drum(r * 0.9, h - 0.3, 6),
    );
    slices(
      m,
      'tin_rim',
      o.skin === 'trim' ? 'metal' : 'trim',
      n / 2,
      turned(
        [
          [r - 0.02, h - 0.28],
          [r + rim, h - 0.28],
          [r + rim, h],
          [r - 0.3, h],
        ],
        n,
      ),
    );
    m.part('paint', o.paint, (t) =>
      cap(
        t,
        ngon(n, r - 0.3).map(([x, z]) => [x, h, z] as V3),
        [0, 1, 0],
      ),
    );
    // Runs of paint over the rim and down the side, no two as long.
    const FALL = [0.5, 0, 0.62, 0.3, 0, 0.5, 0, 0.66, 0.24, 0];
    const line = ngon(n, r);
    const [far, near, inner] = [offset(line, rim + 0.07), offset(line, 0.12), offset(line, -0.3)];
    const up = (u: P2, y: number): V3 => [u[0], y, u[1]];
    for (let i = 0; i < n; i++) {
      if (!FALL[i]) continue;
      m.part('paint_run', o.paint, (t) => {
        const k = (i + 1) % n;
        const y = h * (1 - FALL[i]! * 0.72);
        const [l, s] = [0.12, 0.88];
        const [tl, tr] = [mix(far[i]!, far[k]!, l), mix(far[i]!, far[k]!, s)];
        const [nl, nr] = [mix(near[i]!, near[k]!, l), mix(near[i]!, near[k]!, s)];
        const [wl, wr] = [mix(line[i]!, line[k]!, l), mix(line[i]!, line[k]!, s)];
        const [il, ir] = [mix(inner[i]!, inner[k]!, l), mix(inner[i]!, inner[k]!, s)];
        const tip = up(mix(line[i]!, line[k]!, 0.5), y - 0.45);
        const lip = h - 0.34;
        quad(t, up(tl, h + 0.05), up(tr, h + 0.05), up(ir, h + 0.02), up(il, h + 0.02));
        quad(t, up(tl, lip), up(tr, lip), up(tr, h + 0.05), up(tl, h + 0.05));
        quad(t, up(nl, y), up(nr, y), up(tr, lip), up(tl, lip));
        tri(t, tip, up(nr, y), up(nl, y));
        // Its two edges, back to the tin.
        quad(t, up(wl, y), up(nl, y), up(tl, lip), up(wl, lip));
        quad(t, up(nr, y), up(wr, y), up(wr, lip), up(tr, lip));
        quad(t, up(wl, lip), up(tl, lip), up(tl, h + 0.05), up(il, h + 0.02));
        quad(t, up(tr, lip), up(wr, lip), up(ir, h + 0.02), up(tr, h + 0.05));
        tri(t, tip, up(nl, y), up(wl, y));
        tri(t, tip, up(wr, y), up(nr, y));
      });
    }
    if (!o.handle) return;
    m.part('tin_handle', 'trim', (t) => {
      const arc = (R: number, H: number): P2[] =>
        [0, 0.5, 1, 1.5, 2].map((q) => {
          const [c, s] = cosSin(q);
          return [c * R, h - 0.9 + s * H] as P2;
        });
      strap(t, arc(r + 0.38, r * 0.95 + 0.9), arc(r + 0.2, r * 0.95 + 0.7), -0.12, 0.12);
    });
  },
});

/** A bar of chocolate leaning on the shop: rows of squares, silver paper, and its wrapper half pulled off. */
export const chocolateRoof = piece({
  id: 'chocolate_roof',
  name: 'Chocolate-bar roof',
  shelf: 'roofs',
  sits: 'top',
  params: {
    w: size('Width of the walls', 7, 3, 12),
    d: size('Depth of the walls', 5, 2, 12),
    rise: size('Rise', 2.75, 1, 6),
    across: count('Squares across', 4, 2, 6),
    up: count('Squares up', 3, 1, 5),
    walls: pick('Side walls', ['wall', 'wall_alt', 'trim'], 'wall'),
    paper: pick('Wrapper', ['awning', 'sign', 'accent', 'none'], 'awning'),
  },
  build(o, m) {
    const x = o.w / 2 + 0.2;
    const l = hypot(o.d, o.rise);
    const [e, thick] = [0.45, 0.42];
    // A place on the bar: `s` metres up the slope from the walls' front, `up` metres above it.
    const at = (s: number, up: number): P2 => [
      -o.d / 2 + (s * o.d) / l - (up * o.rise) / l,
      (s * o.rise) / l + (up * o.d) / l,
    ];
    const out: V3 = [0, o.d, -o.rise];
    const on = (u: number, s: number, up: number): V3 => {
      const [z, y] = at(s, up);
      return [u, y, z];
    };
    const top = l + 0.35;
    m.part('gable', o.walls, (t) =>
      prismX(
        t,
        [
          [-o.d / 2, 0],
          [o.d / 2, 0],
          [o.d / 2, o.rise],
        ],
        -o.w / 2,
        o.w / 2,
      ),
    );
    m.part('roof', 'wood', (t) => prismX(t, [at(-e, 0), at(top, 0), at(top, thick), at(-e, thick)], -x, x));
    const bare = o.paper === 'none' ? top : top * 0.62;
    const [cell, row] = [(x * 2 - 0.1) / o.across, (bare + e - 0.1) / o.up];
    for (let j = 0; j < o.up; j++)
      for (let i = 0; i < o.across; i++)
        m.part('chocolate', 'wood', (t) => {
          const [a, b] = [-x + 0.14 + i * cell, -x - 0.04 + (i + 1) * cell];
          const [p, q] = [-e + 0.14 + j * row, -e - 0.04 + (j + 1) * row];
          const ring = (k: number, up: number): V3[] => [
            on(a + k, q - k, thick + up),
            on(b - k, q - k, thick + up),
            on(b - k, p + k, thick + up),
            on(a + k, p + k, thick + up),
          ];
          const hi = ring(0.2, 0.26);
          loft(t, [ring(0, 0), hi]);
          cap(t, hi, out);
        });
    if (o.paper === 'none') return;
    // Silver paper, torn along its edge, and the wrapper round the rest.
    const lift = 0.3;
    m.part('silver_paper', 'metal', (t) => {
      const side = x + 0.05;
      const n = 6;
      const edge = Array.from({ length: n + 1 }, (_, i) =>
        on(-side + (side * 2 * i) / n, bare + 0.12 - (i % 2 ? 0.45 : 0), thick + lift),
      );
      cap(t, [...edge, on(side, top, thick + lift), on(-side, top, thick + lift)], out);
      // The tear stands a little off the squares: its lip, and its folded sides.
      for (let i = 0; i < n; i++) {
        const [a, b] = [edge[i]!, edge[i + 1]!];
        const down = (p: V3): V3 => [p[0], p[1] - (lift * o.d) / l, p[2] + (lift * o.rise) / l];
        quad(t, down(b), down(a), a, b);
      }
      for (const s of [-1, 1])
        cap(
          t,
          [
            on(s * side, bare + 0.12, thick + lift),
            on(s * side, top, thick + lift),
            on(s * side, top, 0),
            on(s * side, bare + 0.12, 0),
          ],
          [s, 0, 0],
        );
    });
    const from = bare + (top - bare) * 0.3;
    m.part('wrapper', o.paper as Role, (t) =>
      prismX(
        t,
        [at(from, -0.08), at(top + 0.1, -0.08), at(top + 0.1, thick + 0.4), at(from, thick + 0.4)],
        -x - 0.12,
        x + 0.12,
      ),
    );
    m.part('wrapper_band', 'trim', (t) => {
      const [p, q] = [from + (top - from) * 0.3, from + (top - from) * 0.62];
      const [u, up] = [x + 0.12, thick + 0.45];
      cap(t, [on(-u, p, up), on(u, p, up), on(u, q, up), on(-u, q, up)], out);
    });
  },
});

/** A top hat for a roof: a wide brim with its edge turned up, a ribbon, a crown that swells to its top. */
export const hatRoof = piece({
  id: 'top_hat',
  name: 'Top-hat roof',
  shelf: 'roofs',
  sits: 'top',
  params: {
    r: size('Radius of the walls', 2.75, 1, 6),
    brim: size('Brim', 0.9, 0.5, 2, 0.05),
    h: size('Crown', 3, 1, 8),
    skin: pick('Hat', ['accent', 'metal', 'awning', 'wall', 'wall_alt', 'roof'], 'accent'),
    ribbon: pick('Ribbon', ['sign', 'awning', 'accent', 'trim', 'door'], 'sign'),
    feather: yes('Feather', true),
  },
  build(o, m) {
    const n = 10;
    const { r, h } = o;
    const [R, c] = [r + o.brim, r * 0.78];
    m.part('roof', o.skin, (t) =>
      lathe(
        t,
        [
          [0, 0],
          [R - 0.25, 0],
          [R + 0.05, 0.42],
          [R - 0.15, 0.5],
          [c + 0.1, 0.26],
          [c * 0.97, h * 0.5],
          [c * 1.12, h],
          [c * 0.92, h + 0.18],
          [0, h + 0.1],
        ],
        n,
      ),
    );
    m.part('ribbon', o.ribbon, (t) =>
      lathe(
        t,
        [
          [c + 0.2, 0.2],
          [c + 0.14, 0.27 + h * 0.26],
          [c - 0.04, 0.27 + h * 0.26],
        ],
        n,
      ),
    );
    if (!o.feather) return;
    m.part('feather', 'trim', (t) => {
      const flat: Tris = [];
      prismX(
        flat,
        [
          [-0.05, 0.3],
          [-0.38, h * 0.35 + 0.2],
          [-0.42, h * 0.7 + 0.1],
          [0.05, h * 1.12],
          [0.36, h * 0.72 + 0.1],
          [0.3, h * 0.38 + 0.2],
        ],
        -0.07,
        0.07,
      );
      const side = leaned(flat, [0, 0, 0], 0.28, 0.1);
      for (let i = 0; i < side.length; i += 3)
        t.push(side[i]! - c - 0.26, side[i + 1]!, side[i + 2]! - r * 0.3);
    });
  },
  host(o) {
    const t: Tris = [];
    prismY(t, ngon(12, o.r as number), -2, 0);
    return t;
  },
});

// ---------------------------------------------------------------- shops that are the thing they sell

/** Ribbon tied round a box as big as a shop: over its top, down its sides, and a bow. */
export const giftRibbon = piece({
  id: 'gift_ribbon',
  name: 'Ribbon and bow',
  shelf: 'shopfronts',
  sits: 'top',
  params: {
    w: size('Width of the box', 7, 2, 12),
    d: size('Depth of the box', 5.5, 2, 12),
    h: size('Height of the box', 4, 1, 10),
    wide: size('Ribbon', 0.75, 0.25, 1.5),
    off: size('To the side', 0, -4, 4),
    bow: size('Bow', 3.5, 1, 7),
    foot: size('Down the box under a lid', 0, 0, 8),
    lip: size('The lid stands out', 0.25, 0, 1, 0.05),
    skin: pick('Colour', ['accent', 'awning', 'sign', 'trim'], 'accent'),
  },
  build(o, m) {
    const [x, z, k, out] = [o.w / 2, o.d / 2, o.wide / 2, 0.1];
    const c = Math.max(-x + k + 0.1, Math.min(x - k - 0.1, o.off));
    // Its ends stand on the ground, or hang from a lid.
    const foot = o.foot ? [] : (['y-'] as const);
    // It is tied at the top (its zero): the runs hang down from there.
    m.part('ribbon', o.skin, (t) => {
      box(t, c - k, c + k, 0, out, -z - out, z + out);
      box(t, c - k, c + k, -o.h, 0, -z - out, -z, ['z+', 'y+', ...foot]);
      box(t, c - k, c + k, -o.h, 0, z, z + out, ['z-', 'y+', ...foot]);
    });
    m.part('ribbon', o.skin, (t) => {
      box(t, -x - out, x + out, 0, out + 0.03, -k, k);
      box(t, -x - out, -x, -o.h, 0, -k, k, ['x+', 'y+', ...foot]);
      box(t, x, x + out, -o.h, 0, -k, k, ['x-', 'y+', ...foot]);
    });
    if (o.foot)
      for (const s of [-1, 1]) {
        // On down the box itself, set back under the lid.
        const [y0, y1] = [-o.h - o.foot, -o.h];
        const [a, b] = [s * (z - o.lip), s * (z - o.lip + out)];
        m.part('ribbon', o.skin, (t) =>
          box(t, c - k, c + k, y0, y1, Math.min(a, b), Math.max(a, b), [s < 0 ? 'z+' : 'z-', 'y+', 'y-']),
        );
        const [e, f] = [s * (x - o.lip), s * (x - o.lip + out)];
        m.part('ribbon', o.skin, (t) =>
          box(t, Math.min(e, f), Math.max(e, f), y0, y1, -k, k, [s < 0 ? 'x+' : 'x-', 'y+', 'y-']),
        );
      }
    const L = o.bow / 2;
    for (const s of [-1, 1])
      m.part('bow', o.skin, (t) => {
        // A loop you can see through, from the knot out and back.
        const loop = (g: number): P2[] => {
          const p: P2[] = [
            [0.12, 0.3],
            [0.55, 0.06],
            [0.98, 0.2],
            [1, 0.62],
            [0.68, 0.86],
            [0.12, 0.46],
          ];
          return p.map(([a, b]) => [(a + (0.66 - a) * g) * L * s + c, (b + (0.44 - b) * g) * L + out]);
        };
        const [outer, inner] = [loop(0), loop(0.34)];
        if (s < 0) for (const q of [outer, inner]) q.reverse();
        strap(t, outer, inner, -L * 0.24, L * 0.24, true);
      });
    m.part('bow_tail', o.skin, (t) => {
      for (const s of [-1, 1])
        prismY(
          t,
          [
            [c + s * 0.05, -0.1],
            [c + s * L * 0.3, -0.1],
            [c + s * L * 0.95, -z * 0.86],
            [c + s * L * 0.68, -z * 0.74],
            [c + s * L * 0.5, -z * 0.9],
          ],
          out,
          out + 0.16,
          { open: 'start' },
        );
    });
    m.part('knot', o.skin, (t) =>
      box(t, c - L * 0.16, c + L * 0.16, out, L * 0.56 + out, -L * 0.28, L * 0.28, ['y-']),
    );
  },
  host(o) {
    const t: Tris = [];
    const [x, z, h] = [(o.w as number) / 2, (o.d as number) / 2, o.h as number];
    const [foot, lip] = [o.foot as number, o.lip as number];
    box(t, -x, x, -h, 0.12, -z, z);
    if (foot) box(t, lip - x, x - lip, -h - foot, -h, lip - z, z - lip);
    // The ground its ends stand on.
    box(t, -99, 99, -h - foot - 2, -h - foot, -99, 99);
    return t;
  },
});

/** A round window in a deep barrel, like a camera's lens: a ring of dark, a ring of colour, the glass. */
export const lensWindow = piece({
  id: 'lens_window',
  name: 'Lens window',
  shelf: 'windows',
  sits: 'wall',
  params: {
    r: size('Radius', 1.5, 0.75, 3),
    out: size('Stands out', 0.75, 0.25, 2, 0.05),
    skin: pick('Barrel', ['metal', 'accent', 'trim', 'door', 'wall_alt', 'wood'], 'metal'),
    ring: pick('Ring', ['trim', 'accent', 'sign', 'awning', 'metal'], 'trim'),
    lit: pick('Glass', ['shop_glass', 'glass'], 'shop_glass'),
    sides: count('Sides', 12, 8, 16),
  },
  build(o, m) {
    // Clockwise seen from behind, which is anticlockwise as `offset` wants a plan: out is out.
    const n = o.sides;
    const line = round(n, o.r).reverse();
    const at = (by: number, z: number): V3[] => offset(line, by).map(([x, y]) => [x, y, -z] as V3);
    const k = o.r * 0.14;
    // A pinch of the barrel at a time, each too small for the skyline: the glass is all that shows there.
    const [grip, step] = [o.out * 0.55, -0.05 - o.r * 0.02];
    const rounds = [
      o.out < 0.5
        ? [at(0.04, 0), at(-0.02, o.out), at(-k, o.out)]
        : [at(0.06, 0), at(0.02, grip), at(step, grip + 0.02), at(step, o.out), at(-k, o.out)],
      [at(-k * 1.9, o.out * 0.94), at(-k * 2.1, 0)],
    ];
    const parts = Math.ceil(n / 2);
    for (let q = 0; q < parts; q++)
      m.part('storefront_surround', o.skin, (t) => {
        for (const rings of rounds)
          for (let i = q * 2; i < Math.min(n, q * 2 + 2); i++) {
            const e = (i + 1) % n;
            for (let j = 0; j + 1 < rings.length; j++)
              quad(t, rings[j]![i]!, rings[j]![e]!, rings[j + 1]![e]!, rings[j + 1]![i]!);
          }
      });
    m.part('lens_ring', o.ring, (t) => loft(t, [at(-k, o.out), at(-k * 1.9, o.out * 0.94)]));
    pane(m, offset(line, -k * 2.05), 'storefront_glass', o.lit, Math.max(0.12, o.out * 0.2));
  },
});

/** A block from a toy box: a colour, a pale border on every side, and a shape in the middle of each. */
export const toyBlock = piece({
  id: 'toy_block',
  name: 'Toy block',
  shelf: 'walls',
  sits: 'top',
  params: {
    s: size('Size', 3, 1, 8),
    skin: pick('Colour', ['accent', 'awning', 'sign', 'wall', 'wall_alt', 'door'], 'accent'),
    shape: pick('Shape', ['star', 'round', 'square', 'triangle', 'window', 'none'], 'star'),
    mark: pick('Shape’s colour', ['trim', 'sign', 'accent', 'awning'], 'trim'),
  },
  build(o, m) {
    const x = o.s / 2;
    m.part('toy_block', o.skin, (t) => box(t, -x, x, 0, o.s, -x, x, ['y-']));
    const r = o.s * 0.29;
    for (let q = 0; q < 4; q++)
      m.at({ turn: q * 2 }, () =>
        m.at({ at: [0, 0, -x] }, () => {
          // The border: four mitred strips, a hair proud of the block.
          for (let i = 0; i < 4; i += 2)
            m.part('toy_edge', 'trim', (t) => {
              const p = (u: number, v: number): V3 => [u, v + x, -0.05];
              const c: P2[] = [
                [1, -1],
                [-1, -1],
                [-1, 1],
                [1, 1],
              ];
              const [a, b] = [x * 0.99, x * 0.8];
              for (const j of [i, i + 1]) {
                const [u, v] = [c[j]!, c[(j + 1) % 4]!];
                quad(
                  t,
                  p(u[0] * a, u[1] * a),
                  p(v[0] * a, v[1] * a),
                  p(v[0] * b, v[1] * b),
                  p(u[0] * b, u[1] * b),
                );
              }
            });
          if (o.shape === 'none') return;
          if (o.shape === 'window') {
            m.in('window', () => {
              const glass = frame(m, round(8, r, 0, x), {
                style: 'moulded',
                wide: r * 0.22,
                out: 0.18,
                name: 'window_frame',
                role: 'frame',
              });
              // Its two halves: small enough to leave the skyline.
              for (const half of [0, 4])
                pane(
                  m,
                  [0, 1, 2, 3, 4].map((i) => glass[(i + half) % 8]!),
                  'window_glass',
                  'glass',
                  0.08,
                );
            });
            return;
          }
          const line: P2[] =
            o.shape === 'star'
              ? star(r * 1.12, 0, x - r * 0.08)
              : o.shape === 'round'
                ? round(8, r, 0, x)
                : o.shape === 'square'
                  ? round(4, r * 1.2, 0, x)
                  : [
                      [r * 1.08, x - r * 0.75],
                      [-r * 1.08, x - r * 0.75],
                      [0, x + r * 1.05],
                    ];
          m.part('toy_shape', o.mark, (t) => face(t, line, 0.06));
        }),
      );
  },
});

/** A lace-up boot to walk about in, its side to the street: sole, foot, laces, and a cuff round the top. */
export const giantBoot = piece({
  id: 'giant_boot',
  name: 'Giant boot',
  shelf: 'walls',
  sits: 'ground',
  params: {
    w: size('Length', 7, 4, 14),
    d: size('Width', 4.75, 2, 10),
    h: size('Height', 6.5, 3, 14),
    skin: pick('Leather', ['wall', 'wall_alt', 'awning', 'accent'], 'wall'),
    sole: pick('Sole', ['accent', 'wood', 'metal', 'trim'], 'accent'),
    lace: pick('Laces', ['trim', 'sign', 'accent'], 'trim'),
  },
  build(o, m) {
    const [x, z] = [o.w / 2, o.d / 2];
    const sole = Math.min(0.5, o.h * 0.1);
    const H = o.h - sole;
    // Up the front of it: the toe (−x), the instep, the ankle, the leg.
    const FRONT: P2[] = [
      [-0.96, 0],
      [-0.98, 0.18],
      [-0.62, 0.36],
      [-0.12, 0.52],
      [-0.06, 1],
    ];
    const cut = Math.min(z * 0.55, x * 0.36);
    const heel = x * 0.94;
    const rings = FRONT.map(([f, y]) => {
      const a = f * x;
      const c = cut * (y < 0.3 ? 1 : y < 0.4 ? 0.8 : 0.45);
      // Anticlockwise seen from above.
      const p: P2[] = [
        [a, z - c],
        [a + c, z],
        [heel, z],
        [heel, -z],
        [a + c, -z],
        [a, -z + c],
      ];
      return p.map(([u, v]) => [u, sole + y * H, v] as V3);
    });
    m.part(o.skin === 'wall_alt' ? 'wall_alt' : 'wall', o.skin, (t) => {
      // Its three faces up the front, then each side and the heel in one.
      for (let j = 0; j + 1 < rings.length; j++)
        for (const i of [0, 4, 5]) {
          const k = (i + 1) % 6;
          quad(t, rings[j]![i]!, rings[j]![k]!, rings[j + 1]![k]!, rings[j + 1]![i]!);
        }
      const [foot, head] = [rings[0]!, rings[rings.length - 1]!];
      cap(t, [...rings.map((g) => g[1]!), head[2]!, foot[2]!], [0, 0, 1]);
      cap(t, [...rings.map((g) => g[4]!), head[3]!, foot[3]!], [0, 0, -1]);
      quad(t, foot[2]!, foot[3]!, head[3]!, head[2]!);
    });
    m.part('sole', o.sole, (t) =>
      prismY(t, softRect(o.w, o.d + 0.24, cut * 0.9, 1, 'right'), 0, sole + 0.06, { open: 'start' }),
    );
    // Laces across the instep, on the slope between two of those rings.
    m.part('laces', o.lace, (t) => {
      const [p, q] = [FRONT[2]!, FRONT[3]!];
      const [dx, dy] = [(q[0] - p[0]) * x, (q[1] - p[1]) * H];
      const l = hypot(dx, dy);
      const [ux, uy] = [dx / l, dy / l];
      const half = z - cut * 0.5;
      for (const f of [0.12, 0.5, 0.88]) {
        const [cx, cy] = [p[0] * x + dx * f, sole + p[1] * H + dy * f];
        const on = (a: number, up: number): P2 => [cx + ux * a - uy * up, cy + uy * a + ux * up];
        prismZ(t, [on(-0.16, -0.05), on(0.16, -0.05), on(0.16, 0.16), on(-0.16, 0.16)], -half, half);
      }
    });
    const [a, b] = [FRONT[4]![0] * x, heel];
    m.part('cuff', o.lace, (t) => box(t, a - 0.18, b + 0.18, o.h - 0.7, o.h + 0.12, -z - 0.18, z + 0.18));
    m.part('boot_top', 'paving', (t) =>
      cap(
        t,
        [
          [a + 0.15, o.h + 0.17, -z + 0.15],
          [b - 0.15, o.h + 0.17, -z + 0.15],
          [b - 0.15, o.h + 0.17, z - 0.15],
          [a + 0.15, o.h + 0.17, z - 0.15],
        ],
        [0, 1, 0],
      ),
    );
  },
});

/** The plan of a grand piano, its keys to the street: a long straight side at +x, the curve at −x. */
function pianoPlan(w: number, d: number): P2[] {
  const p: P2[] = [
    [1, -1],
    [-1, -1],
    [-1, -0.3],
    [-0.8, 0.02],
    [-0.34, 0.3],
    [-0.18, 0.8],
    [0.16, 1],
    [1, 1],
  ];
  return p.map(([a, b]) => [(a * w) / 2, (b * d) / 2]);
}

/** A grand piano: its case is the shop, its lid stands open on a prop, gold inside. */
export const pianoCase = piece({
  id: 'piano_case',
  name: 'Grand piano',
  shelf: 'walls',
  sits: 'ground',
  params: {
    w: size('Width', 7, 4, 14),
    d: size('Length', 11, 6, 20),
    h: size('Height', 4, 2, 8),
    open: size('Lid opens', 2.75, 1, 6),
    skin: pick('Case', ['wall', 'wall_alt', 'metal', 'accent'], 'wall'),
    inside: pick('Inside', ['accent', 'sign', 'wood', 'awning'], 'accent'),
  },
  build(o, m) {
    const line = pianoPlan(o.w, o.d);
    const x = o.w / 2;
    m.part('wall', o.skin, (t) => prismY(t, line, 0, o.h));
    // The harp and its strings, on top where the lid has been lifted.
    m.part('harp', o.inside, (t) =>
      cap(
        t,
        offset(line, 0.45 * inward(line)).map(([a, b]) => [a, o.h + 0.08, b] as V3),
        [0, 1, 0],
      ),
    );
    m.part('strings', 'trim', (t) => {
      for (let k = 0; k < 4; k++) {
        const a = x * (0.62 - k * 0.32);
        const far = [0.86, 0.8, 0.52, 0.1][k]! * (o.d / 2);
        cap(
          t,
          [
            [a - 0.07, o.h + 0.17, -o.d * 0.24],
            [a + 0.07, o.h + 0.17, -o.d * 0.24],
            [a + 0.07, o.h + 0.17, far],
            [a - 0.07, o.h + 0.17, far],
          ],
          [0, 1, 0],
        );
      }
    });
    // The lid: the same curve from the music stand back, hinged on the long side.
    const from = -o.d * 0.28;
    const lid: P2[] = [[x, from], [-x, from], ...line.filter(([, z]) => z > from)];
    const angle = asin(Math.min(0.9, o.open / o.w));
    m.part('lid', o.skin, (t) => {
      const flat: Tris = [];
      prismY(flat, lid, o.h + 0.12, o.h + 0.34);
      t.push(...leaned(flat, [x, o.h + 0.12, 0], 0, -angle));
    });
    m.part('lid_prop', 'trim', (t) => {
      const a = -x * 0.62;
      const y = o.h + 0.12 + (x - a) * tan(angle);
      box(t, a - 0.09, a + 0.09, o.h, y, from + 0.5, from + 0.68);
    });
    const z = -o.d * 0.34;
    m.part('music_stand', o.skin, (t) => box(t, -x * 0.62, x * 0.62, o.h, o.h + 0.95, z, z + 0.16));
    m.part('music', 'trim', (t) => box(t, -x * 0.34, x * 0.34, o.h + 0.12, o.h + 1.15, z - 0.09, z));
  },
});

/** Which way `offset` goes in from a plan's edge. */
const inward = (p: P2[]): number => {
  const [a, b] = [offset(p, 0.1), p];
  const wide = (q: P2[]) => Math.max(...q.map((v) => v[0])) - Math.min(...q.map((v) => v[0]));
  return wide(a) > wide(b) ? -1 : 1;
};

/** A keyboard for a canopy: white keys with their gaps, black ones in twos and threes. */
export const keyboard = piece({
  id: 'keyboard',
  name: 'Keyboard canopy',
  shelf: 'shopfronts',
  sits: 'wall',
  params: {
    w: size('Width', 7, 3, 14),
    out: size('Stands out', 1.25, 0.5, 2.5),
    keys: count('White keys', 10, 5, 21),
    black: pick('Black keys', ['door', 'metal', 'accent'], 'metal'),
    skin: pick('Case', ['wall', 'wall_alt', 'accent', 'metal', 'wood'], 'wall'),
  },
  build(o, m) {
    const x = o.w / 2;
    m.part('canopy', o.skin, (t) => box(t, -x, x, 0, 0.3, -o.out, 0, ['z+']));
    m.part('key_cheek', o.skin, (t) => {
      for (const s of [-1, 1]) {
        const [a, b] = s < 0 ? [-x, -x + 0.3] : [x - 0.3, x];
        box(t, a, b, 0.3, 0.95, -o.out, 0, ['z+', 'y-']);
      }
    });
    const [a0, a1, z] = [-x + 0.3, x - 0.3, -o.out - 0.12];
    const k = (a1 - a0) / o.keys;
    // Tilted a little to the street, so they show from it.
    m.part('white_keys', 'trim', (t) =>
      prismX(
        t,
        [
          [0, 0.3],
          [z, 0.3],
          [z, 0.44],
          [0, 0.8],
        ],
        a0,
        a1,
        { skip: ([a], [b]) => a === 0 && b === 0 },
      ),
    );
    const y = (q: number) => 0.8 - (q / z) * 0.36;
    m.part('key_gap', o.black, (t) => {
      for (let i = 1; i < o.keys; i++) {
        const [c, d] = [a0 + i * k - 0.03, a0 + i * k + 0.03];
        const [far, top] = [z - 0.03, y(z) + 0.03];
        quad(t, [c, y(0) + 0.03, 0], [d, y(0) + 0.03, 0], [d, top, far], [c, top, far]);
        quad(t, [d, 0.3, far], [c, 0.3, far], [c, top, far], [d, top, far]);
      }
    });
    m.part('black_keys', o.black, (t) => {
      for (let i = 1; i < o.keys; i++) {
        // From the bass side: two, a gap, three, a gap.
        if (![1, 2, 4, 5, 6].includes((o.keys - i) % 7)) continue;
        const c = a0 + i * k;
        const [w, far] = [k * 0.3, z * 0.62];
        box(t, c - w, c + w, y(far) - 0.05, y(0) + 0.2, far, 0, ['z+']);
      }
    });
  },
});

/** A gilded picture frame big enough to walk into, with a boss at each corner. */
export const giltFrame = piece({
  id: 'gilt_frame',
  name: 'Picture frame',
  shelf: 'shopfronts',
  sits: 'wall',
  params: {
    w: size('Width', 6, 2, 12),
    h: size('Height', 5, 2, 10),
    wide: size('Moulding', 0.75, 0.25, 1.5),
    out: size('Stands out', 0.5, 0.25, 1.5),
    skin: pick('Colour', ['accent', 'sign', 'wood', 'trim', 'metal'], 'accent'),
    bosses: yes('Corners', true),
  },
  build(o, m) {
    const [x, wide] = [o.w / 2, Math.min(o.wide, o.w * 0.24, o.h * 0.24)];
    const ring = (by: number, z: number): V3[] => [
      [-x + by, by, -z],
      [-x + by, o.h - by, -z],
      [x - by, o.h - by, -z],
      [x - by, by, -z],
    ];
    m.part('gilt_frame', o.skin, (t) => {
      const rings = [
        ring(0, 0),
        ring(0, o.out * 0.6),
        ring(wide * 0.3, o.out),
        ring(wide * 0.55, o.out),
        ring(wide, o.out * 0.35),
        ring(wide, 0),
      ];
      // Its back closes it, for where it stands up past the roof.
      loft(t, [...rings, rings[0]!]);
    });
    if (!o.bosses) return;
    m.part('frame_boss', o.skin, (t) => {
      const k = wide * 0.62;
      for (const s of [-1, 1])
        for (const y of [wide * 0.5, o.h - wide * 0.5]) {
          const [c, low] = [s * (x - wide * 0.5), o.out * 0.5];
          const rim: V3[] = [
            [c + k, y, -low],
            [c, y - k, -low],
            [c - k, y, -low],
            [c, y + k, -low],
          ];
          for (let i = 0; i < 4; i++) tri(t, rim[i]!, rim[(i + 1) % 4]!, [c, y, -o.out - 0.22]);
        }
    });
  },
  host(o) {
    const t: Tris = [];
    const [x, h] = [(o.w as number) / 2, o.h as number];
    box(t, -99, 99, -99, 199, 0, 2);
    // The bosses' feet are sunk in the moulding.
    box(t, -x - 1, x + 1, -1, h + 1, -(o.out as number) * 0.62, 0);
    return t;
  },
});

/** A picture to go in a frame or a window: hills, a sun. Lit like the shop at night. */
export const picture = piece({
  id: 'picture',
  name: 'Painted view',
  shelf: 'shopfronts',
  sits: 'wall',
  params: { w: size('Width', 4.5, 1, 10), h: size('Height', 3, 1, 8) },
  build(o, m) {
    const [x, h] = [o.w / 2, o.h];
    pane(
      m,
      [
        [-x, 0],
        [x, 0],
        [x, h],
        [-x, h],
      ],
      'storefront_glass',
      'shop_glass',
      0.06,
    );
    m.part('picture_sun', 'sign', (t) => face(t, round(8, h * 0.15, -x * 0.42, h * 0.7), 0.09));
    m.part('picture_hill', 'hedge', (t) =>
      face(
        t,
        [
          [-x, 0],
          [x, 0],
          [x, h * 0.52],
          [x * 0.55, h * 0.6],
          [x * 0.05, h * 0.3],
          [-x, h * 0.18],
        ],
        0.1,
      ),
    );
    m.part('picture_hill', 'grass', (t) =>
      face(
        t,
        [
          [-x, 0],
          [x, 0],
          [x, h * 0.12],
          [x * 0.1, h * 0.2],
          [-x * 0.5, h * 0.4],
          [-x, h * 0.34],
        ],
        0.13,
      ),
    );
  },
  host() {
    // The wall, and the moulding or the window frame it hangs in.
    const t: Tris = [];
    box(t, -99, 99, -99, 199, -0.08, 2);
    return t;
  },
});

/** The canopy over a cinema's doors: a deep slab whose edges are all light, lamps along its foot. */
export const filmCanopy = piece({
  id: 'film_canopy',
  name: 'Cinema canopy',
  shelf: 'shopfronts',
  sits: 'wall',
  params: {
    w: size('Width', 9, 3, 16),
    out: size('Stands out', 2.25, 1, 5),
    h: size('Edge', 1.25, 0.75, 3),
    skin: pick('Colour', ['awning', 'accent', 'sign', 'trim'], 'accent'),
    lamps: count('Lamps along the front', 9, 0, 20),
  },
  build(o, m) {
    const x = o.w / 2;
    const [y0, y1] = [0.24, o.h - 0.24];
    m.part('canopy', o.skin, (t) => {
      box(t, -x, x, 0, y0, -o.out, 0, ['z+']);
      box(t, -x, x, y1, o.h, -o.out, 0, ['z+']);
      box(t, -x + 0.12, x - 0.12, y0, y1, -o.out + 0.12, 0, ['z+', 'y+', 'y-']);
    });
    // The lit faces, in runs that never read as one bar.
    const n = Math.max(1, Math.round(o.w / 3.2));
    const run = (o.w - 0.24) / n;
    for (let k = 0; k < n; k++)
      m.part('storefront_light', 'shop_glass', (t) => {
        const [a, b, z] = [-x + 0.2 + run * k, -x + 0.04 + run * (k + 1), -o.out + 0.06];
        quad(t, [b, y0, z], [a, y0, z], [a, y1, z], [b, y1, z]);
      });
    for (const s of [-1, 1])
      m.part('storefront_light', 'shop_glass', (t) => {
        const u = s * (x - 0.06);
        cap(
          t,
          [
            [u, y0, -o.out + 0.2],
            [u, y0, -0.05],
            [u, y1, -0.05],
            [u, y1, -o.out + 0.2],
          ],
          [s, 0, 0],
        );
      });
    if (o.lamps)
      m.at({ at: [0, 0.12, -o.out] }, () => bulbs.build({ w: o.w - 0.4, n: o.lamps, r: 0.13, up: false }, m));
  },
});

/** A tall fin standing out over the pavement, stepped at its head, stars down its sides, lamps up its edge. */
export const finSign = piece({
  id: 'fin_sign',
  name: 'Fin sign',
  shelf: 'shopfronts',
  sits: 'wall',
  params: {
    h: size('Height', 7, 3.5, 16),
    out: size('Stands out', 1.75, 0.75, 4),
    wide: size('Thickness', 0.75, 0.25, 2),
    skin: pick('Colour', ['awning', 'accent', 'sign', 'wall_alt'], 'accent'),
    stars: count('Stars', 3, 0, 6),
  },
  build(o, m) {
    const x = o.wide / 2;
    const { h, out } = o;
    m.part('sign_fin', o.skin, (t) =>
      prismX(
        t,
        [
          [0, 0.4],
          [-out * 0.45, 0],
          [-out, 0.9],
          [-out, h - 1],
          [-out * 0.72, h - 1],
          [-out * 0.72, h - 0.5],
          [-out * 0.4, h - 0.5],
          [-out * 0.4, h],
          [0, h],
        ],
        -x,
        x,
      ),
    );
    const w = h - 2.6;
    m.at({ at: [0, 1.25, -out] }, () =>
      bulbs.build({ w, n: Math.max(2, Math.round(w / 0.7)), r: Math.min(0.22, x * 0.8), up: true }, m),
    );
    const step = (h - 2.2) / Math.max(1, o.stars);
    for (let k = 0; k < o.stars; k++)
      m.part('sign_star', 'trim', (t) => {
        const line = star(Math.min(out * 0.36, step * 0.46), -out * 0.5, 1.3 + step * (k + 0.5));
        for (const s of [-1, 1])
          cap(
            t,
            line.map(([z, y]) => [s * (x + 0.05), y, z] as V3),
            [s, 0, 0],
          );
      });
  },
});

// ---------------------------------------------------------------- glass roofs

/** Points of a half-round (or flatter) arch `w` wide and `h` high, from +x over to −x. */
const archLine = (w: number, h: number, n: number): P2[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const [c, s] = cosSin((i * 2) / n);
    return [(c * w) / 2, s * h] as P2;
  });

/** A long vault of glass between white ribs, a fan of panes at each end. Each bay lights by itself. */
export const glassVault = piece({
  id: 'glass_vault',
  name: 'Glass vault',
  shelf: 'roofs',
  sits: 'top',
  params: {
    w: size('Width of the walls', 8, 3, 16),
    d: size('Depth of the walls', 12, 3, 24),
    h: size('Height', 3.5, 1.5, 9),
    bays: count('Bays', 4, 1, 8),
    rib: size('Ribs', 0.3, 0.2, 0.8, 0.05),
    skin: pick('Ribs’ colour', ['trim', 'metal', 'accent', 'frame'], 'trim'),
  },
  build(o, m) {
    const n = 6;
    const z = o.d / 2;
    const line = archLine(o.w, o.h, n);
    const over = archLine(o.w + 0.36, o.h + 0.18, n);
    const bay = o.d / o.bays;
    // Along z between two of the arch's points, looking out.
    const strip = (t: Tris, p: P2, q: P2, z0: number, z1: number) =>
      quad(t, [p[0], p[1], z1], [p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1]);
    for (let b = 0; b < o.bays; b++)
      for (const half of [0, 1])
        m.part('window_band', 'glass', (t) => {
          for (let i = half * 3; i < half * 3 + 3; i++)
            strip(
              t,
              line[i]!,
              line[i + 1]!,
              Math.max(-z + 0.1, -z + b * bay),
              Math.min(z - 0.1, -z + (b + 1) * bay),
            );
        });
    for (let b = 0; b <= o.bays; b++)
      for (const half of [0, 1])
        m.part('vault_rib', o.skin, (t) => {
          const c = Math.max(-z + o.rib / 2, Math.min(z - o.rib / 2, -z + b * bay));
          const [z0, z1] = [c - o.rib / 2, c + o.rib / 2];
          for (let i = half * 3; i < half * 3 + 3; i++) {
            const [p, q, a, d] = [over[i]!, over[i + 1]!, line[i]!, line[i + 1]!];
            strip(t, p, q, z0, z1);
            quad(t, [a[0], a[1], z1], [p[0], p[1], z1], [q[0], q[1], z1], [d[0], d[1], z1]);
            quad(t, [p[0], p[1], z0], [a[0], a[1], z0], [d[0], d[1], z0], [q[0], q[1], z0]);
          }
        });
    m.part('vault_ridge', o.skin, (t) => box(t, -0.22, 0.22, o.h - 0.05, o.h + 0.34, -z, z));
    for (const f of [-1, 1]) {
      const flat = (t: Tris, p: P2[], at: number) =>
        cap(
          t,
          p.map(([x, y]) => [x, y, f * at] as V3),
          [0, 0, f],
        );
      for (const half of [0, 1])
        m.part('window_band', 'glass', (t) =>
          flat(t, [...line.slice(half * 3, half * 3 + 4), [0, 0]], z - 0.06),
        );
      // Spokes from the middle of its foot, and the bar they stand on.
      m.part('fan_bar', o.skin, (t) => {
        for (let i = 1; i < n; i++) {
          const [x, y] = line[i]!;
          const l = hypot(x, y);
          const [u, v] = [(-y / l) * 0.08, (x / l) * 0.08];
          flat(
            t,
            [
              [-u, 0.1 - v],
              [x - u, y - v],
              [x + u, y + v],
              [u, 0.1 + v],
            ],
            z + 0.02,
          );
        }
        flat(
          t,
          [
            [-o.w / 2, 0],
            [o.w / 2, 0],
            [o.w / 2, 0.24],
            [-o.w / 2, 0.24],
          ],
          z + 0.05,
        );
      });
    }
  },
});

/** A glasshouse roof: two slopes of panes between white bars, glass gables, a raised ridge to let the heat out. */
export const glassRoof = piece({
  id: 'glass_roof',
  name: 'Glasshouse roof',
  shelf: 'roofs',
  sits: 'top',
  params: {
    w: size('Width of the walls', 7, 2, 14),
    d: size('Depth of the walls', 6, 2, 16),
    rise: size('Rise', 2.5, 1, 6),
    bays: count('Bays', 2, 1, 6),
    bars: count('Bars a bay', 2, 1, 5),
    skin: pick('Bars’ colour', ['trim', 'metal', 'accent', 'frame'], 'trim'),
    finial: yes('Points on the ends', true),
  },
  build(o, m) {
    const [x, z] = [o.w / 2, o.d / 2];
    const y = (a: number) => o.rise * (1 - a / x);
    // A patch of the slope on side `s`, from z0 to z1, `up` metres above it.
    const slope = (t: Tris, s: number, z0: number, z1: number, up: number) =>
      cap(
        t,
        [
          [s * x, up, z0],
          [s * x, up, z1],
          [0, o.rise + up, z1],
          [0, o.rise + up, z0],
        ],
        [s * o.rise, x, 0],
      );
    const bay = o.d / o.bays;
    for (let b = 0; b < o.bays; b++)
      for (const s of [-1, 1])
        m.part('window_band', 'glass', (t) => slope(t, s, -z + b * bay, -z + (b + 1) * bay, 0));
    for (const f of [-1, 1])
      m.part('window_band', 'glass', (t) =>
        cap(
          t,
          [
            [x, 0, f * z],
            [0, o.rise, f * z],
            [-x, 0, f * z],
          ],
          [0, 0, f],
        ),
      );
    m.part('glazing_bar', o.skin, (t) => {
      const k = o.bays * o.bars;
      for (let i = 1; i < k; i++) {
        const c = -z + (o.d * i) / k;
        const wide = i % o.bars ? 0.06 : 0.12;
        for (const s of [-1, 1]) slope(t, s, c - wide, c + wide, 0.05);
      }
      // The gables: three uprights each.
      for (const f of [-1, 1])
        for (const c of [-x * 0.42, 0, x * 0.42])
          cap(
            t,
            [
              [c - 0.08, 0],
              [c + 0.08, 0],
              [c + 0.08, y(Math.abs(c) + 0.08)],
              [c - 0.08, y(Math.abs(c) + 0.08)],
            ].map(([a, b]) => [a!, b!, f * (z + 0.05)] as V3),
            [0, 0, f],
          );
    });
    // The frame round the edge of it all: eaves, and a pair of rafters at each end.
    m.part('glass_frame', o.skin, (t) => {
      for (const s of [-1, 1])
        box(t, s < 0 ? -x - 0.2 : x - 0.1, s < 0 ? -x + 0.1 : x + 0.2, -0.12, 0.2, -z - 0.2, z + 0.2);
    });
    for (const f of [-1, 1])
      m.part('glass_frame', o.skin, (t) =>
        strap(
          t,
          [
            [x + 0.1, 0.12],
            [0, o.rise + 0.22],
            [-x - 0.1, 0.12],
          ],
          [
            [x - 0.2, 0.1],
            [0, o.rise - 0.12],
            [-x + 0.2, 0.1],
          ],
          f < 0 ? -z - 0.14 : z - 0.1,
          f < 0 ? -z + 0.1 : z + 0.14,
        ),
      );
    const k = Math.min(0.55, x * 0.4);
    m.part('ridge_vent', o.skin, (t) =>
      prismZ(
        t,
        [
          [k, y(k) - 0.05],
          [k, o.rise + 0.26],
          [0, o.rise + 0.55],
          [-k, o.rise + 0.26],
          [-k, y(k) - 0.05],
        ],
        -z * 0.72,
        z * 0.72,
      ),
    );
    if (!o.finial) return;
    m.part('finial', o.skin, (t) => {
      for (const f of [-1, 1])
        lathe(
          t,
          [
            [0, o.rise + 0.05],
            [0.12, o.rise + 0.05],
            [0.12, o.rise + 0.5],
            [0.24, o.rise + 0.75],
            [0, o.rise + 1.15],
          ],
          4,
          0,
          f * z,
        );
    });
  },
});

/** A deep arch round a tall front: a pale ring of stones standing out of the wall, and a keystone. */
export const grandArch = piece({
  id: 'grand_arch',
  name: 'Grand arch',
  shelf: 'walls',
  sits: 'wall',
  params: {
    w: size('Width inside', 4.5, 1.5, 10),
    h: size('Height inside', 5.5, 2, 12),
    wide: size('Ring', 0.75, 0.25, 2),
    out: size('Stands out', 0.5, 0.25, 2),
    skin: pick('Colour', ['trim', 'accent', 'wall', 'wall_alt', 'wood'], 'trim'),
    key: pick('Keystone', ['none', 'accent', 'sign', 'awning', 'trim'], 'accent'),
  },
  build(o, m) {
    const n = 6;
    const [x, rise] = [o.w / 2, Math.min(o.w / 2, o.h - 0.5)];
    const arc = (by: number): P2[] => {
      const p: P2[] = [[x + by, 0]];
      for (let i = 0; i <= n; i++) {
        const [c, s] = cosSin((i * 2) / n);
        p.push([c * (x + by), o.h - rise + s * (rise + by)]);
      }
      p.push([-x - by, 0]);
      return p;
    };
    m.part('arch', o.skin, (t) => strap(t, arc(o.wide), arc(0), -o.out, 0));
    if (o.key === 'none') return;
    m.part('keystone', o.key, (t) =>
      prismZ(
        t,
        [
          [o.wide * 0.36, o.h - 0.15],
          [o.wide * 0.62, o.h + o.wide + 0.3],
          [-o.wide * 0.62, o.h + o.wide + 0.3],
          [-o.wide * 0.36, o.h - 0.15],
        ],
        -o.out - 0.18,
        0,
      ),
    );
  },
  host: wallAndGround,
});

/** Little flags on a line that sags between two points. */
export const bunting = piece({
  id: 'bunting',
  name: 'Bunting',
  shelf: 'shopfronts',
  sits: 'wall',
  params: {
    w: size('Length', 6, 2, 16),
    sag: size('Hangs', 0.5, 0, 2),
    n: count('Flags', 8, 3, 20),
    drop: size('Flags’ size', 0.5, 0.25, 1, 0.05),
  },
  build(o, m) {
    const SKIN: Role[] = ['awning', 'trim', 'sign'];
    const y = (f: number) => -o.sag * (1 - (2 * f - 1) * (2 * f - 1));
    const x = (f: number) => (f - 0.5) * o.w;
    for (let c = 0; c < 3; c++)
      m.part('bunting', SKIN[c]!, (t) => {
        for (let k = c; k < o.n; k += 3) {
          const [a, b] = [(k + 0.08) / o.n, (k + 0.92) / o.n];
          const mid = (a + b) / 2;
          for (const g of [-1, 1])
            cap(
              t,
              [
                [x(a), y(a), -0.08 + g * 0.03],
                [x(b), y(b), -0.08 + g * 0.03],
                [x(mid), y(mid) - o.drop, -0.08 + g * 0.03],
              ],
              [0, 0, g],
            );
        }
      });
  },
});
