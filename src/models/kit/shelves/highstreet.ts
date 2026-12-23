import {
  box,
  cap,
  cosSin,
  lathe,
  loft,
  ngon,
  offset,
  plan,
  prismX,
  prismZ,
  quad,
  rect,
  softRect,
  sweep,
  type P2,
  type Tris,
  type V3,
} from '../geometry';
import { BARS, frame, FRAMES, opening, pane, strip, TOPS, windowInto } from '../openings';
import { count, Maker, pick, piece, size, wallAndGround, yes, type KitPart } from '../piece';
import { WALL_SKINS } from '../walls';

/**
 * What the high streets needed that the kit had not: ledges for the front alone (a building in a row has
 * nothing on its party walls), a cornice with its own rim, a posted verandah over the pavement, shaped
 * parapets, windows several storeys tall, bowed fronts, a glass vault, a great dome, a round market; and the
 * showpieces' own parts: organ pipes, a stage's curtain, a rising sun, a filing cabinet's drawers, giant
 * pencils, a strongbox's lid and keyhole, a scent bottle's shoulders and stopper, a swept roof and its blades.
 *
 * The skyline keeps a part whole or leaves it out whole (`SKY_KEEP` in models/baked.ts), so what may go is
 * made in parts of its own. And whatever reaches up to within 0.4 m of a part that stays is taken for what
 * holds it up, and stays too: an awning just under a bay window costs the skyline all its stripes.
 */

/** How far in front of a wall a pane lies, as in the kit's own windows (m). */
const GLASS = 0.06;

const SHINY = ['metal', 'sign', 'trim', 'awning', 'accent', 'wood', 'roof'] as const;

/** An outline without a point given twice running. */
const once = (p: P2[]): P2[] =>
  p.filter((a, i) => {
    const b = p[(i + p.length - 1) % p.length]!;
    return p.length < 2 || Math.hypot(a[0] - b[0], a[1] - b[1]) > 1e-6;
  });

/** The part of a convex outline between two lines square to an axis (0 across, 1 up). */
function between(p: readonly P2[], axis: 0 | 1, from: number, to: number): P2[] {
  let out = [...p];
  for (const [limit, s] of [
    [from, 1],
    [to, -1],
  ] as const) {
    const all = out;
    out = [];
    all.forEach((a, i) => {
      const b = all[(i + 1) % all.length]!;
      const [da, db] = [(a[axis] - limit) * s, (b[axis] - limit) * s];
      if (da >= -1e-9) out.push(a);
      if (Math.min(da, db) < -1e-9 && Math.max(da, db) > 1e-9) {
        const k = da / (da - db);
        out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
      }
    });
  }
  return once(out);
}

const wide = (p: readonly P2[], axis: 0 | 1) =>
  p.length ? Math.max(...p.map((q) => q[axis])) - Math.min(...p.map((q) => q[axis])) : 0;

/** Parts made in a front's own space, set down looking along (nx, nz) with their zero at (x, z). */
function facing(m: Maker, [x, z]: P2, [nx, nz]: P2, make: (flat: Maker) => void): void {
  const flat = new Maker();
  make(flat);
  const put = (p: KitPart) =>
    m.part(p.name, p.role, (t) => {
      for (let i = 0; i < p.tris.length; i += 3) {
        const [a, y, b] = [p.tris[i]!, p.tris[i + 1]!, p.tris[i + 2]!];
        t.push(x - a * nz - b * nx, y, z + a * nx - b * nz);
      }
    });
  const units = new Set(flat.parts.map((p) => p.unit));
  for (const u of units) {
    const mine = flat.parts.filter((p) => p.unit === u);
    if (u === undefined) mine.forEach(put);
    else m.in(mine[0]!.group!, () => mine.forEach(put));
  }
}

/** The faces between two outlines that run from +x round the front to −x, seen from the front. */
function drape(t: Tris, low: readonly V3[], high: readonly V3[]): void {
  for (let i = 0; i + 1 < low.length; i++) quad(t, low[i]!, low[i + 1]!, high[i + 1]!, high[i]!);
}

// ---------------------------------------------------------------- along a front

/** A ledge along one front: a cornice, a line, or the board over a row of shops. Its neighbours' run on from it. */
export const frontLedge = piece({
  id: 'hs_front_ledge',
  name: 'Ledge along a front',
  shelf: 'walls',
  sits: 'wall',
  params: {
    w: size('Width', 8, 1, 24),
    h: size('Height', 0.45, 0.1, 2, 0.05),
    out: size('Stands out', 0.3, 0.05, 1.5, 0.05),
    style: pick('Style', ['cornice', 'line', 'crown', 'board'], 'cornice'),
    blocks: count('Blocks under it', 0, 0, 24),
    skin: pick('Colour', ['trim', 'wall', 'wall_alt', 'accent', 'metal', 'wood', 'awning', 'sign'], 'trim'),
  },
  build(o, m) {
    const { h, out } = o;
    const line: P2[] = {
      cornice: [
        [0, 0],
        [-out, h * 0.55],
        [-out, h],
        [0, h],
      ],
      line: [
        [0, 0],
        [-out, 0],
        [-out, h - out * 0.4],
        [0, h],
      ],
      crown: [
        [0, 0],
        [-out * 0.45, h * 0.18],
        [-out * 0.45, h * 0.42],
        [-out, h * 0.62],
        [-out, h],
        [0, h],
      ],
      board: [
        [0, 0],
        [-out, 0],
        [-out, h],
        [0, h],
      ],
    }[o.style] as P2[];
    m.part('cornice', o.skin, (t) =>
      prismX(t, line, -o.w / 2, o.w / 2, { skip: ([a], [b]) => a === 0 && b === 0 }),
    );
    if (!o.blocks) return;
    const step = o.w / o.blocks;
    const b = Math.min(0.32, step * 0.4);
    m.part('bracket', o.skin, (t) => {
      for (let k = 0; k < o.blocks; k++) {
        const x = -o.w / 2 + (k + 0.5) * step;
        box(t, x - b / 2, x + b / 2, -0.38, h * 0.3, -out * 0.62, 0, ['z+', 'y+']);
      }
    });
  },
  host(o) {
    // The wall, and the ledge itself over its blocks.
    const t: Tris = [];
    box(t, -99, 99, -99, 199, 0, 2);
    box(t, -99, 99, (o.h as number) * 0.28, 199, -99, 2);
    return t;
  },
});

/** A cornice and the low wall over it in one, all the way round: the roof lies `sunk` below its top. */
export const rim = piece({
  id: 'hs_rim',
  name: 'Cornice with a rim',
  shelf: 'walls',
  sits: 'top',
  params: {
    w: size('Width of the walls', 15, 1, 24),
    d: size('Depth of the walls', 12.5, 1, 24),
    h: size('Height', 1.25, 0.4, 4, 0.05),
    out: size('Stands out', 0.4, 0.05, 1.5, 0.05),
    sunk: size('Roof below its top', 0.5, 0.05, 3, 0.05),
    thick: size('Thickness', 0.35, 0.15, 1, 0.05),
    style: pick('Style', ['cornice', 'plain', 'stepped'], 'cornice'),
    skin: pick('Colour', WALL_SKINS, 'trim'),
  },
  build(o, m) {
    const { h, out } = o;
    const [y, thick] = [h - Math.min(o.sunk, h), Math.min(o.thick, o.w * 0.4, o.d * 0.4)];
    const inner: P2[] = [
      [-thick, h],
      [-thick, y],
    ];
    const outer: P2[] = {
      cornice: [
        [0, 0],
        [out, Math.min(out, h * 0.5)],
        [out, h],
      ],
      plain: [
        [0, 0],
        [out, 0],
        [out, h],
      ],
      stepped: [
        [0, 0],
        [out * 0.5, 0],
        [out * 0.5, h * 0.4],
        [out, h * 0.4],
        [out, h],
      ],
    }[o.style] as P2[];
    m.part('cornice', o.skin, (t) => sweep(t, rect(o.w, o.d), [...outer, ...inner]));
  },
  host(o) {
    // The walls it goes round, up to the roof.
    const t: Tris = [];
    const y = (o.h as number) - Math.min(o.sunk as number, o.h as number);
    const [x, z] = [(o.w as number) / 2, (o.d as number) / 2];
    box(t, -x, x, -2, y, -z, z);
    return t;
  },
});

/** A roof on posts over the pavement, its front edge rolled over, striped like an awning. */
export const streetVerandah = piece({
  id: 'hs_street_verandah',
  name: 'Street verandah',
  shelf: 'shopfronts',
  sits: 'wall',
  params: {
    w: size('Width', 8, 2, 24),
    out: size('Stands out', 2, 1, 4),
    h: size('Height of the posts', 2.75, 2, 5),
    rise: size('Climbs', 0.75, 0.25, 2),
    shape: pick('Roof', ['rolled', 'straight'], 'rolled'),
    posts: count('Posts', 4, 2, 12),
    stripes: count('Stripes', 8, 1, 24),
    brackets: yes('Brackets', true),
    skin: pick('Colour', ['awning', 'roof', 'metal', 'accent', 'sign'], 'awning'),
    second: pick('Other stripes', ['trim', 'roof', 'metal', 'awning'], 'trim'),
    post: pick('Posts’ colour', ['trim', 'wood', 'metal', 'accent'], 'trim'),
  },
  build(o, m) {
    const x = o.w / 2;
    const y = o.h + 0.25;
    const p: P2[] =
      o.shape === 'rolled'
        ? [
            [0, y + o.rise],
            [-o.out * 0.55, y + o.rise * 0.84],
            [-o.out * 0.88, y + o.rise * 0.5],
            [-o.out, y],
          ]
        : [
            [0, y + o.rise],
            [-o.out, y + 0.18],
            [-o.out, y],
          ];
    const w = o.w / o.stripes;
    for (const odd of [false, true])
      m.part('awning', odd ? o.second : o.skin, (t) => {
        for (let k = odd ? 1 : 0; k < o.stripes; k += 2) {
          const [a, b] = [-x + k * w, -x + (k + 1) * w];
          for (let i = 0; i + 1 < p.length; i++) {
            const [u, v] = [p[i]!, p[i + 1]!];
            quad(t, [b, v[1], v[0]], [a, v[1], v[0]], [a, u[1], u[0]], [b, u[1], u[0]]);
          }
          quad(t, [a, y, -o.out], [b, y, -o.out], [b, y, 0], [a, y, 0]);
          for (const [at, s, end] of [
            [a, -1, k === 0],
            [b, 1, k === o.stripes - 1],
          ] as const)
            if (end)
              cap(
                t,
                [[0, y] as P2, ...p].map(([z, h]) => [at, h, z] as V3),
                [s, 0, 0],
              );
        }
      });
    const z = -o.out + 0.24;
    m.part('verandah_beam', o.post, (t) => box(t, -x, x, o.h, y, -o.out, z));
    const step = (o.w - 0.5) / (o.posts - 1);
    for (let k = 0; k < o.posts; k++) {
      const c = -x + 0.25 + k * step;
      m.part('verandah_post', o.post, (t) => {
        box(t, c - 0.12, c + 0.12, 0, o.h, -o.out + 0.01, z - 0.01, ['y+', 'y-']);
      });
      if (!o.brackets) continue;
      const reach = Math.min(0.65, step * 0.36);
      for (const s of [-1, 1]) {
        if ((k === 0 && s < 0) || (k === o.posts - 1 && s > 0)) continue;
        m.part('verandah_bracket', o.post, (t) => {
          const at = c + s * 0.12;
          const line: P2[] = [
            [at, o.h],
            [at, o.h - 0.6],
            [at + s * reach, o.h],
          ];
          prismZ(t, line, -o.out + 0.05, z - 0.05);
        });
      }
    }
  },
  host(o) {
    const t = wallAndGround();
    // The beam the posts and their brackets run up into.
    box(t, -99, 99, o.h as number, (o.h as number) + 0.25, -(o.out as number), 0);
    return t;
  },
});

/** A front wall that rises above the roof in a shape: an arch, a peak, a hump between flat ends, a scroll, a step. */
export const crest = piece({
  id: 'hs_crest',
  name: 'Shaped parapet',
  shelf: 'walls',
  sits: 'top',
  params: {
    w: size('Width', 5, 2, 24),
    h: size('Height', 1.5, 0.5, 6),
    base: size('Straight foot', 0.5, 0, 4),
    d: size('Thickness', 0.5, 0.25, 2),
    shape: pick('Shape', ['arch', 'peak', 'hump', 'scroll', 'step'], 'arch'),
    skin: pick('Colour', [...WALL_SKINS, 'awning', 'sign'], 'wall'),
    coping: pick('Edge', WALL_SKINS, 'trim'),
  },
  build(o, m) {
    const half: P2[] = {
      arch: Array.from({ length: 4 }, (_, i): P2 => {
        const [c, s] = cosSin(i / 3);
        return [c * 0.5, s];
      }),
      peak: [
        [0.5, 0],
        [0, 1],
      ],
      hump: [
        [0.5, 0],
        [0.3, 0],
        [0.26, 0.45],
        [0.15, 0.86],
        [0, 1],
      ],
      scroll: [
        [0.5, 0],
        [0.36, 0.14],
        [0.25, 0.42],
        [0.19, 0.82],
        [0.1, 1],
      ],
      step: [
        [0.5, 0],
        [0.26, 0],
        [0.26, 1],
      ],
    }[o.shape] as P2[];
    const right = half.map(([x, y]) => [x * o.w, o.base + y * o.h] as P2);
    const left = right
      .filter(([x]) => x > 1e-9)
      .map(([x, y]) => [-x, y] as P2)
      .reverse();
    const line = [...right, ...left];
    const x = o.w / 2;
    const z = o.d / 2;
    m.part('gable', o.skin, (t) =>
      prismZ(t, once([[-x, 0], [x, 0], ...line]), -z, z, {
        // Its foot is on the wall, its top under the edging.
        skip: (a, b) => a[0] !== b[0] || Math.abs(a[0]) !== x,
      }),
    );
    // The edging, a part for each half, so that the skyline does without it.
    const over = offset(line, -0.18, false).map(([a, y]) => [a, Math.max(y, 0)] as P2);
    const mid = Math.floor(line.length / 2);
    const top = line.length % 2 ? [mid, mid] : [mid - 1, mid];
    const put = (from: number, to: number) =>
      m.part('coping', o.coping, (t) =>
        prismZ(t, [...line.slice(from, to + 1), ...over.slice(from, to + 1).reverse()], -z - 0.1, z + 0.1),
      );
    put(0, top[0]!);
    if (top[0] !== top[1]) put(top[0]!, top[1]!);
    put(top[1]!, line.length - 1);
  },
});

/** Knobs along the top of a wall: balls, spikes or urns. */
export const finials = piece({
  id: 'hs_finials',
  name: 'Finials',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    w: size('Width of the row', 6, 0, 24),
    n: count('How many', 2, 1, 12),
    size: size('Size', 1, 0.5, 3),
    style: pick('Style', ['ball', 'spike', 'urn'], 'ball'),
    skin: pick('Colour', ['trim', 'metal', 'accent', 'sign', 'wall', 'wall_alt'], 'trim'),
  },
  build(o, m) {
    const s = o.size;
    const line: P2[] = {
      ball: [
        [0.24, 0],
        [0.16, 0.3],
        [0.4, 0.62],
        [0.26, 0.95],
        [0, 1.05],
      ],
      spike: [
        [0.32, 0],
        [0.32, 0.35],
        [0, 1.5],
      ],
      urn: [
        [0.3, 0],
        [0.14, 0.25],
        [0.42, 0.8],
        [0.3, 0.92],
        [0, 1.15],
      ],
    }[o.style] as P2[];
    const n = o.w < o.size ? 1 : o.n;
    for (let k = 0; k < n; k++) {
      const x = n === 1 ? 0 : -o.w / 2 + (o.w * k) / (n - 1);
      m.part('finial', o.skin, (t) =>
        lathe(
          t,
          line.map(([r, y]) => [r * s, y * s] as P2),
          o.style === 'spike' ? 4 : 6,
          x,
          0,
        ),
      );
    }
  },
});

/** A sign that hangs out over the pavement, a plain shape seen from along the street. */
export const hangingSign = piece({
  id: 'hs_hanging_sign',
  name: 'Hanging sign',
  shelf: 'shopfronts',
  sits: 'wall',
  params: {
    size: size('Size', 1, 0.5, 3),
    shape: pick('Shape', ['round', 'shield', 'board', 'diamond'], 'round'),
    skin: pick('Colour', ['sign', 'awning', 'accent', 'trim'], 'sign'),
    arm: pick('Arm', ['metal', 'wood', 'trim'], 'metal'),
  },
  build(o, m) {
    const s = o.size;
    const c = -0.25 - s / 2;
    m.part('sign_arm', o.arm, (t) => box(t, -0.07, 0.07, 0, 0.14, -0.4 - s, 0, ['z+']));
    const [mid, r] = [-0.12 - s / 2, s / 2];
    const line: P2[] =
      o.shape === 'round'
        ? ngon(8, r).map(([a, b]) => [c + a, mid + b] as P2)
        : o.shape === 'diamond'
          ? [
              [c, mid - r],
              [c + r, mid],
              [c, mid + r],
              [c - r, mid],
            ]
          : o.shape === 'board'
            ? [
                [c - r, mid - r * 0.7],
                [c + r, mid - r * 0.7],
                [c + r, mid + r * 0.9],
                [c - r, mid + r * 0.9],
              ]
            : [
                [c, mid - r],
                [c + r, mid - r * 0.2],
                [c + r, mid + r],
                [c - r, mid + r],
                [c - r, mid - r * 0.2],
              ];
    m.part('sign', o.skin, (t) => prismX(t, line, -0.13, 0.13));
  },
});

/** A beam out over a loading door, with a bale on its rope. */
export const hoist = piece({
  id: 'hs_hoist',
  name: 'Hoist',
  shelf: 'industry',
  sits: 'wall',
  params: {
    out: size('Reaches out', 1.5, 0.75, 4),
    drop: size('Rope', 1.5, 0.5, 8),
    size: size('Bale', 0.75, 0.5, 2),
    skin: pick('Beam', ['wood', 'metal', 'trim', 'accent'], 'wood'),
    bale: pick('Bale’s colour', ['wood', 'sign', 'accent', 'awning', 'trim'], 'trim'),
  },
  build(o, m) {
    m.part('hoist', o.skin, (t) => {
      box(t, -0.16, 0.16, 0, 0.35, -o.out, 0, ['z+']);
      // A strut under it.
      quad(t, [0.09, -0.6, 0], [-0.09, -0.6, 0], [-0.09, 0, -0.7], [0.09, 0, -0.7]);
      quad(t, [-0.09, -0.4, 0], [0.09, -0.4, 0], [0.09, 0, -0.5], [-0.09, 0, -0.5]);
    });
    const z = -o.out + 0.4;
    const s = o.size / 2;
    m.part('rope', o.skin, (t) => box(t, -0.05, 0.05, -o.drop, 0, z - 0.05, z + 0.05, ['y-', 'y+']));
    m.part('bale', o.bale, (t) => box(t, -s, s, -o.drop - o.size, -o.drop, z - s, z + s));
  },
  host(o) {
    const t: Tris = [];
    box(t, -99, 99, -99, 199, 0, 2);
    // The strut's sides are as thin as its boards; the beam is over it.
    box(t, -0.1, 0.1, -0.62, 0.2, -0.72, 0);
    box(t, -0.2, 0.2, 0, 0.35, -(o.out as number), 0);
    return t;
  },
});

/** Iron stairs down a front from landing to landing, zigzag. */
export const fireEscape = piece({
  id: 'hs_fire_escape',
  name: 'Fire escape',
  shelf: 'balconies',
  sits: 'wall',
  params: {
    w: size('Width', 4.5, 3, 8),
    out: size('Stands out', 1.25, 0.75, 2),
    storey: size('Storey', 3.25, 2.5, 5),
    n: count('Landings', 3, 1, 6),
    skin: pick('Colour', ['metal', 'accent', 'trim', 'wood'], 'metal'),
  },
  build(o, m) {
    const x = o.w / 2;
    const z = -o.out;
    for (let k = 0; k < o.n; k++) {
      const y = k * o.storey;
      m.part('landing', o.skin, (t) => box(t, -x, x, y, y + 0.18, z, 0, ['z+']));
      m.part('landing_rail', o.skin, (t) => {
        box(t, -x, x, y + 0.8, y + 1, z, z + 0.12);
        for (const c of [-x + 0.08, 0, x - 0.08])
          box(t, c - 0.08, c + 0.08, y + 0.18, y + 0.8, z, z + 0.12, ['y-', 'y+']);
      });
      if (k + 1 === o.n) continue;
      // The flight up to the next: a slanting board, the other way each time.
      const s = k % 2 ? -1 : 1;
      const [a, b] = [-s * (x - 0.5), s * (x - 0.9)];
      m.part('flight', o.skin, (t) =>
        prismZ(
          t,
          [
            [a, y + 0.18],
            [a + s * 0.45, y + 0.18],
            [b, y + o.storey],
            [b - s * 0.45, y + o.storey],
          ],
          z + 0.18,
          z + 0.75,
        ),
      );
    }
  },
  host(o) {
    const t: Tris = [];
    box(t, -99, 99, -99, 199, 0, 2);
    for (let k = 0; k < (o.n as number); k++) {
      const y = k * (o.storey as number);
      box(t, -99, 99, y, y + 0.18, -(o.out as number), 0);
      box(t, -99, 99, y + 0.8, y + 1, -(o.out as number), -(o.out as number) + 0.12);
    }
    return t;
  },
});

// ---------------------------------------------------------------- windows several storeys tall

/** One window for several storeys, in a deep surround: panes that light one by one, bands where the floors are. */
export const grandWindow = piece({
  id: 'hs_grand_window',
  name: 'Great window',
  shelf: 'windows',
  sits: 'wall',
  params: {
    w: size('Width', 3.5, 1.5, 16),
    h: size('Height', 9, 2, 24),
    storeys: count('Storeys', 3, 1, 7),
    across: count('Panes across', 2, 1, 8),
    top: pick('Head', TOPS, 'round'),
    wide: size('Surround', 0.4, 0.15, 1, 0.05),
    out: size('Stands out', 0.35, 0.15, 1.5, 0.05),
    band: size('Bands', 0.5, 0.1, 1.5, 0.05),
    skin: pick('Surround’s colour', ['trim', 'frame', 'wall', 'wall_alt', 'accent', 'metal', 'wood'], 'trim'),
    floors: pick('Bands’ colour', ['trim', 'frame', 'wall', 'wall_alt', 'accent', 'metal', 'wood'], 'accent'),
    glass: pick('Glass', ['glass', 'shop_glass'], 'glass'),
  },
  build(o, m) {
    const p = plan(opening(o.w, o.h, o.top));
    const edge = Math.min(o.wide, o.w * 0.2);
    const ring = (by: number, z: number) => offset(p, by).map(([x, y]) => [x, y, z] as V3);
    m.part('surround', o.skin, (t) =>
      loft(t, [ring(0, 0), ring(0, -o.out), ring(-edge, -o.out), ring(-edge, -GLASS)]),
    );
    const inner = offset(p, -edge);
    const W = o.w - 2 * edge;
    const [y0, y1] = [edge, o.h - edge];
    const post = 0.18;
    const cols = Math.min(o.across, Math.max(1, Math.floor(W / 0.5)));
    const col = (W - post * (cols - 1)) / cols;
    const band = Math.min(o.band, ((y1 - y0) / o.storeys) * 0.5);
    const tall = (y1 - y0 - band * (o.storeys - 1)) / o.storeys;
    for (let i = 0; i < o.storeys; i++) {
      const y = y0 + i * (tall + band);
      const row = between(inner, 1, y, y + tall);
      for (let j = 0; j < cols; j++) {
        const x = -W / 2 + j * (col + post);
        const one = between(row, 0, x, x + col);
        if (wide(one, 0) > 0.1 && wide(one, 1) > 0.1)
          m.in('window', () => pane(m, one, 'window_glass', o.glass));
      }
      if (!i) continue;
      const line = between(inner, 1, y - band, y);
      if (wide(line, 0) > 0.1)
        m.part('spandrel', o.floors, (t) =>
          prismZ(t, line, -GLASS - 0.12, -GLASS, { open: 'end', skip: (a, b) => a[0] === b[0] }),
        );
    }
    for (let j = 1; j < cols; j++) {
      const x = -W / 2 + j * (col + post);
      const line = between(inner, 0, x - post, x);
      if (wide(line, 1) > 0.1)
        m.part('mullion', 'frame', (t) =>
          prismZ(t, line, -GLASS - 0.16, -GLASS, {
            open: 'end',
            skip: (a, b) => a[1] === edge && b[1] === edge,
          }),
        );
    }
  },
});

// ---------------------------------------------------------------- bowed fronts

/** The way round a bow from +x to −x: `n` flats through both ends of the wall, `out` at the middle. */
function bow(w: number, out: number, n: number): P2[] {
  const x = w / 2;
  const o = Math.min(out, x);
  const R = (x * x + o * o) / (2 * o);
  const half = Math.asin(Math.min(1, x / R));
  return Array.from({ length: n + 1 }, (_, i): P2 => {
    const a = half - (2 * half * i) / n;
    return [R * Math.sin(a), i === 0 || i === n ? 0 : R - o - R * Math.cos(a)];
  });
}

/** A front that swells out over the pavement in a slow curve, with a window on every flat of it. */
export const bowFront = piece({
  id: 'hs_bow_front',
  name: 'Bowed front',
  shelf: 'walls',
  sits: 'wall',
  params: {
    w: size('Width', 12, 3, 24),
    out: size('Swells out', 2, 0.5, 8),
    h: size('Height', 6.5, 2.5, 60),
    storeys: count('Storeys', 2, 1, 16),
    flats: count('Flats', 5, 3, 9),
    ww: size('Windows’ width', 1.5, 0, 4),
    wh: size('Windows’ height', 2, 0.5, 5),
    sill: size('Up from the floor', 0.75, 0, 2, 0.05),
    top: pick('Head', TOPS, 'square'),
    frame: pick('Frame', FRAMES, 'splayed'),
    bars: pick('Bars', BARS, 'none'),
    glass: pick('Glass', ['glass', 'shop_glass'], 'glass'),
    skin: pick('Colour', WALL_SKINS, 'wall'),
    roof: pick('On top', ['paving', 'roof', 'metal', 'grass', 'trim'], 'paving'),
  },
  build(o, m) {
    const way = bow(o.w, o.out, o.flats);
    const at = (y: number) => way.map(([x, z]) => [x, y, z] as V3);
    m.part(o.skin === 'wall_alt' ? 'wall_alt' : 'wall', o.skin, (t) => drape(t, at(0), at(o.h)));
    m.part(o.roof === 'grass' ? 'roof_garden' : 'roof_deck', o.roof, (t) => cap(t, at(o.h), [0, 1, 0]));
    if (o.ww < 0.5) return;
    // No storey lower than a man.
    const storeys = Math.min(o.storeys, Math.max(1, Math.floor(o.h / 2)));
    const storey = o.h / storeys;
    for (let i = 0; i < o.flats; i++) {
      const [a, b] = [way[i]!, way[i + 1]!];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const out: P2 = [(a[1] - b[1]) / l, (b[0] - a[0]) / l];
      const w = Math.min(o.ww, l - 0.3);
      if (w < 0.4) continue;
      for (let k = 0; k < storeys; k++) {
        const foot = Math.min(o.sill, storey * 0.4);
        const h = Math.min(o.wh, storey - foot - 0.15);
        const y = k * storey + foot;
        facing(m, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], out, (flat) =>
          flat.at({ at: [0, y, 0] }, () => {
            if (o.glass === 'glass')
              return windowInto(flat, {
                w,
                h,
                top: o.top,
                frame: o.frame,
                bars: o.bars,
                sill: false,
                shutters: false,
              });
            const line = opening(w, h, o.top);
            const inner = frame(flat, line, {
              style: 'deep',
              wide: 0.2,
              out: 0.28,
              name: 'storefront_surround',
              role: 'trim',
            });
            pane(flat, inner, 'storefront_glass', 'shop_glass');
          }),
        );
      }
    }
  },
  host: wallAndGround,
});

/** A ledge round a bowed front: the same width, swell and flats as the front it goes round. */
export const bowLedge = piece({
  id: 'hs_bow_ledge',
  name: 'Bowed front’s ledge',
  shelf: 'walls',
  sits: 'wall',
  params: {
    w: size('Width', 12, 3, 24),
    bow: size('Front swells out', 2, 0.5, 8),
    flats: count('Flats', 5, 3, 9),
    h: size('Height', 0.5, 0.1, 2, 0.05),
    out: size('Stands out', 0.35, 0.05, 1.5, 0.05),
    wall: yes('A low wall', false),
    skin: pick('Colour', WALL_SKINS, 'trim'),
  },
  build(o, m) {
    const way = bow(o.w, o.bow, o.flats);
    const line: P2[] = o.wall
      ? [
          [0, 0],
          [0, o.h],
          [-o.out, o.h],
          [-o.out, 0],
        ]
      : [
          [0, 0],
          [o.out, o.h * 0.55],
          [o.out, o.h],
          [0, o.h],
        ];
    // Its ends are cut off flush with the ends of the wall, so that a neighbour's can run on from them.
    const x = o.w / 2;
    const rings = line.map(([by, y]) => {
      const at = by ? offset(way, by, false) : [...way];
      const n = at.length - 1;
      const cut = (a: P2, b: P2, to: number): P2 => [
        to,
        a[1] + ((b[1] - a[1]) * (to - a[0])) / (b[0] - a[0]),
      ];
      at[0] = cut(at[0]!, at[1]!, x);
      at[n] = cut(at[n]!, at[n - 1]!, -x);
      return at.map(([px, z]) => [px, y, z] as V3);
    });
    m.part(o.wall ? 'parapet' : 'cornice', o.skin, (t) => {
      rings.forEach((r, k) => drape(t, r, rings[(k + 1) % rings.length]!));
      for (const [k, s] of [
        [0, 1],
        [way.length - 1, -1],
      ] as const)
        cap(
          t,
          rings.map((r) => r[k]!),
          [s, 0, 0],
        );
    });
  },
  host() {
    const t: Tris = [];
    box(t, -99, 99, -99, 199, 0, 2);
    return t;
  },
});

// ---------------------------------------------------------------- glass overhead

/** A round glass roof over a passage, in white ribs, a fan of glass at each end. It glows at night. */
export const passageRoof = piece({
  id: 'hs_passage_roof',
  name: 'Glass vault',
  shelf: 'roofs',
  sits: 'top',
  params: {
    w: size('Width', 5, 2, 16),
    d: size('Length', 12, 2, 32),
    rise: size('Rise', 2.5, 0.5, 8),
    bays: count('Bays', 4, 1, 10),
    facets: count('Flats', 5, 3, 9),
    ends: pick('Ends', ['both', 'front', 'none'], 'both'),
    ribs: pick('Ribs', ['trim', 'metal', 'accent', 'wood'], 'trim'),
  },
  build(o, m) {
    const n = o.facets;
    const line = Array.from({ length: n + 1 }, (_, i): P2 => {
      const [c, s] = cosSin((i * 2) / n);
      return [(c * o.w) / 2, s * o.rise];
    });
    /** The arch, or one `by` outside it. */
    const arc = (by: number): P2[] =>
      by ? offset(line, -by, false).map(([x, y]) => [x, Math.max(0, y)] as P2) : line;
    const z = o.d / 2;
    const bay = o.d / o.bays;
    const skin = (t: Tris, line: P2[], z0: number, z1: number) => {
      for (let i = 0; i < n; i++) {
        const [a, b] = [line[i]!, line[i + 1]!];
        quad(t, [a[0], a[1], z1], [a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1]);
      }
    };
    for (let k = 0; k < o.bays; k++)
      m.part('window_band', 'glass', (t) => skin(t, arc(0), -z + k * bay, -z + (k + 1) * bay));
    const rib = Math.min(0.16, bay * 0.2);
    for (let k = 0; k <= o.bays; k++) {
      // The end ones run on a little, to meet the rims of the fans.
      const c = -z + k * bay;
      const [f, b] = [o.ends === 'none' ? 0 : 0.08, o.ends === 'both' ? 0.08 : 0];
      const [from, to] = [k ? c - rib : -z - f, k < o.bays ? c + rib : z + b];
      m.part('vault_rib', o.ribs, (t) => skin(t, arc(0.09), from, to));
    }
    for (const s of [-1, 1]) {
      if (o.ends === 'none' || (o.ends === 'front' && s > 0)) continue;
      const fan = arc(0);
      m.part('window_band', 'glass', (t) =>
        cap(
          t,
          fan.map(([x, y]) => [x, y, s * z] as V3),
          [0, 0, s],
        ),
      );
      m.part('vault_fan', o.ribs, (t) => {
        const f = s * (z + 0.08);
        const [outer, inner] = [arc(0.09), arc(-Math.min(0.3, o.w * 0.1, o.rise * 0.25))];
        for (let i = 0; i < n; i++) {
          const ring = [outer[i]!, outer[i + 1]!, inner[i + 1]!, inner[i]!];
          cap(
            t,
            ring.map(([x, y]) => [x, y, f] as V3),
            [0, 0, s],
          );
        }
        // Three bars from the middle of its foot.
        for (const q of [0.5, 1, 1.5]) {
          const [c, u] = cosSin(q);
          const tip: P2 = [c * o.w * 0.44, u * o.rise * 0.9];
          const l = Math.hypot(...tip);
          const [ax, ay] = [(-tip[1] / l) * 0.09, (tip[0] / l) * 0.09];
          const bar: P2[] = [
            [ax, Math.max(0, ay)],
            [-ax, Math.max(0, -ay)],
            [tip[0] - ax, tip[1] - ay],
            [tip[0] + ax, tip[1] + ay],
          ];
          cap(
            t,
            bar.map(([x, y]) => [x, y, f] as V3),
            [0, 0, s],
          );
        }
      });
    }
  },
});

/** A great dome: a drum with windows round it, ribs, and a little lamp room on its crown. */
export const grandDome = piece({
  id: 'hs_grand_dome',
  name: 'Great dome',
  shelf: 'roofs',
  sits: 'top',
  params: {
    r: size('Radius', 4, 1.5, 10),
    drum: size('Drum', 2, 0.75, 8),
    h: size('Height of the dome', 3.75, 1, 12),
    sides: count('Sides', 12, 8, 16),
    windows: yes('Windows round the drum', true),
    ribs: yes('Ribs', true),
    lamp: yes('Lamp room', true),
    skin: pick('Dome', ['roof', 'metal', 'awning', 'accent', 'sign', 'trim'], 'metal'),
    wall: pick('Drum’s colour', ['trim', 'wall', 'wall_alt', 'accent'], 'trim'),
    rib: pick('Ribs’ colour', ['trim', 'metal', 'sign', 'accent'], 'trim'),
  },
  build(o, m) {
    const n = o.sides;
    const [R, y0] = [o.r, o.drum + 0.3];
    m.part('dome_drum', o.wall, (t) =>
      lathe(
        t,
        [
          [R, 0],
          [R, o.drum],
          [R + 0.3, o.drum + 0.05],
          [R + 0.3, y0],
          [R * 0.96, y0],
        ],
        n,
      ),
    );
    const K = 4;
    const ring = Array.from({ length: K + 1 }, (_, i): P2 => {
      const [c, s] = cosSin(i / K);
      return [i === K ? 0 : c * R * 0.96, y0 + s * o.h];
    });
    m.part('dome', o.skin, (t) => lathe(t, ring, n));
    const flat2 = R * Math.tan(Math.PI / n);
    const over = offset(ring, -0.08, false).map(([r, y]) => [Math.max(0, r), y] as P2);
    for (let k = 0; k < n; k++) {
      // The drum's flats look at the axes, the ribs run up the corners between them.
      const [fx, fz] = cosSin((k * 4) / n);
      if (o.windows)
        facing(m, [fx * R, fz * R], [fx, fz], (flat) =>
          flat.at({ at: [0, o.drum * 0.18, 0] }, () =>
            windowInto(flat, {
              w: Math.max(0.5, flat2 * 1.1),
              h: Math.max(0.5, o.drum * 0.68),
              top: 'arch',
              frame: 'flat',
              bars: 'none',
              sill: false,
              shutters: false,
            }),
          ),
        );
      if (!o.ribs) continue;
      const [cx, cz] = cosSin(((k + 0.5) * 4) / n);
      const corner = 1 / Math.cos(Math.PI / n);
      m.part('dome_rib', o.rib, (t) => {
        const w = Math.min(0.17, R * 0.06);
        const at = ([r, y]: P2, s: number): V3 => [cx * r * corner - cz * s, y, cz * r * corner + cx * s];
        for (let i = 0; i < K; i++) {
          const [a, b] = [over[i]!, over[i + 1]!];
          const f = i + 1 === K ? 0.4 : 1;
          quad(t, at(a, w), at(a, -w), at(b, -w * f), at(b, w * f));
        }
      });
    }
    if (!o.lamp) return;
    const [r, y] = [R * 0.24, y0 + o.h - R * 0.03];
    const tall = R * 0.42;
    m.part('dome_lamp', o.rib, (t) =>
      lathe(
        t,
        [
          [r * 1.5, y - R * 0.12],
          [r * 1.5, y + 0.12],
          [r, y + 0.12],
        ],
        8,
      ),
    );
    m.part('lamp_glass', 'glass', (t) =>
      lathe(
        t,
        [
          [r, y + 0.12],
          [r, y + tall],
        ],
        8,
      ),
    );
    m.part('dome_cap', o.skin, (t) =>
      lathe(
        t,
        [
          [r, y + tall],
          [r * 1.45, y + tall],
          [r * 1.45, y + tall + 0.15],
          [r * 0.7, y + tall + r * 1.1],
          [0, y + tall + r * 2.6],
        ],
        8,
      ),
    );
  },
  host(o) {
    const t: Tris = [];
    const [r, h] = [o.r as number, (o.drum as number) + 0.3 + (o.h as number)];
    box(t, -99, 99, -2, 0, -99, 99);
    // The lamp room's foot is sunk in the dome's crown.
    lathe(
      t,
      [
        [0, 0],
        [r * 0.5, 0],
        [r * 0.5, h - r * 0.08],
        [0, h - r * 0.08],
      ],
      8,
    );
    return t;
  },
});

// ---------------------------------------------------------------- the music hall and the theatre

/** Organ pipes standing against a front: the tallest in the middle, at the ends, up one side, or in three towers. */
export const organPipes = piece({
  id: 'hs_organ_pipes',
  name: 'Organ pipes',
  shelf: 'walls',
  sits: 'wall',
  params: {
    w: size('Width', 12, 3, 24),
    n: count('Pipes', 11, 3, 21),
    low: size('Shortest', 5, 1, 20),
    high: size('Tallest', 11, 2, 30),
    shape: pick('Heights', ['peak', 'dip', 'climb', 'towers'], 'peak'),
    skin: pick('Colour', SHINY, 'metal'),
    mouth: pick('Mouths', ['accent', 'door', 'awning', 'trim', 'wall_alt'], 'accent'),
  },
  build(o, m) {
    const step = o.w / o.n;
    const r = step * 0.48;
    const angles = [0, 0.4, 0.8, 1.2, 1.6, 2];
    for (let k = 0; k < o.n; k++) {
      const u = o.n === 1 ? 0.5 : k / (o.n - 1);
      const f = {
        peak: 1 - Math.abs(2 * u - 1),
        dip: Math.abs(2 * u - 1),
        climb: u,
        towers: 0.5 + 0.5 * cosSin(u * 8)[0],
      }[o.shape];
      const h = Math.min(o.low, o.high) + Math.abs(o.high - o.low) * f;
      const x = -o.w / 2 + (k + 0.5) * step;
      const ring = (y: number, s: number): V3[] =>
        angles.map((q) => {
          const [a, b] = cosSin(q);
          return [x + a * r * s, y, -b * r * s];
        });
      const foot = Math.min(r * 1.9, h * 0.3);
      m.part('organ_pipe', o.skin, (t) => {
        drape(t, ring(0, 0.4), ring(foot, 1));
        drape(t, ring(foot, 1), ring(h, 1));
        cap(t, ring(h, 1), [0, 1, 0]);
      });
      m.part('pipe_mouth', o.mouth, (t) => {
        const [c, s] = cosSin(0.8);
        const z = s * r + 0.03;
        strip(t, x - c * r, x + c * r, foot + r * 0.25, foot + r * 1.15, z);
      });
    }
  },
  host: wallAndGround,
});

/** A stage's curtain, drawn back to either side and tied, under a scalloped top. What is behind it shows between. */
export const stageCurtain = piece({
  id: 'hs_stage_curtain',
  name: 'Stage curtain',
  shelf: 'shopfronts',
  sits: 'wall',
  params: {
    w: size('Width', 8, 3, 16),
    h: size('Height', 7, 3, 16),
    folds: count('Folds', 3, 2, 6),
    scallops: count('Scallops', 5, 3, 11),
    skin: pick('Colour', ['awning', 'accent', 'sign', 'metal', 'door'], 'awning'),
    tie: pick('Ties and fringe', ['sign', 'metal', 'trim', 'accent'], 'metal'),
  },
  build(o, m) {
    const x = o.w / 2;
    // How far the inner edge is from the middle, up the curtain: shares of half the width.
    const edge: P2[] = [
      [0.7, 0],
      [0.8, 0.34],
      [0.42, 0.72],
      [0.1, 1],
    ];
    const n = o.folds * 2;
    for (const s of [1, -1]) {
      const rings = edge.map(([inner, y]) => {
        const pts = Array.from({ length: n + 1 }, (_, i): V3 => {
          const at = x - x * (1 - inner) * (i / n);
          const z = i === n || i === 0 ? -0.05 : i % 2 ? -0.62 : -0.3;
          return [s * at, y * o.h, z];
        });
        return s > 0 ? pts : pts.reverse();
      });
      m.part('curtain', o.skin, (t) => {
        for (let j = 0; j + 1 < rings.length; j++) drape(t, rings[j]!, rings[j + 1]!);
      });
      m.part('curtain_tie', o.tie, (t) => {
        const [a, b] = [s * x * 0.79, s * (x - 0.02)];
        const y = o.h * 0.34;
        box(t, Math.min(a, b), Math.max(a, b), y - 0.16, y + 0.16, -0.72, -0.05, ['z+']);
      });
    }
    const drop = Math.min(1.4, o.h * 0.2);
    const step = o.w / o.scallops;
    /** The scallops from one to another, `by` lower. */
    const hem = (by: number, from = 0, to = o.scallops): P2[] => [
      [-x + from * step, o.h],
      ...Array.from({ length: to - from }, (_, k): P2[] => {
        const a = -x + (from + k) * step;
        return [
          [a, o.h - drop * 0.45 - by],
          [a + step * 0.28, o.h - drop - by],
          [a + step * 0.72, o.h - drop - by],
        ];
      }).flat(),
      [-x + to * step, o.h - drop * 0.45 - by],
      [-x + to * step, o.h],
    ];
    m.part('curtain_top', o.skin, (t) => prismZ(t, hem(0), -0.95, -0.7));
    // The fringe runs along its hem, in lengths of a few scallops, which the skyline does without.
    for (let k = 0; k < o.scallops; k += 3) {
      const to = Math.min(o.scallops, k + 3);
      const under = hem(0.2, k, to).slice(1, -1);
      const over = hem(-0.05, k, to).slice(1, -1);
      m.part('curtain_fringe', o.tie, (t) => prismZ(t, [...under, ...over.reverse()], -1, -0.65));
    }
  },
  host(o) {
    // The opening it hangs in.
    const t: Tris = [];
    const [x, h] = [(o.w as number) / 2, o.h as number];
    box(t, -99, 99, -9, 99, 0, 2);
    box(t, -99, 99, h, 99, -99, 2);
    box(t, -99, 99, -9, 0, -99, 2);
    box(t, x, 99, -9, 99, -99, 2);
    box(t, -99, -x, -9, 99, -99, 2);
    return t;
  },
});

// ---------------------------------------------------------------- a rising sun

/** Half a sun coming up over a roof: rays by turns long and short, in two colours. */
export const sunCrest = piece({
  id: 'hs_sun_crest',
  name: 'Rising sun',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    r: size('Radius', 4, 1.5, 10),
    rays: count('Rays', 9, 5, 15),
    d: size('Thickness', 0.5, 0.25, 1.5),
    first: pick('Long rays', ['sign', 'awning', 'accent', 'trim', 'metal'], 'sign'),
    second: pick('Short rays', ['trim', 'awning', 'accent', 'sign', 'metal', 'wall_alt'], 'trim'),
    core: pick('The sun', ['sign', 'awning', 'accent', 'trim', 'metal'], 'awning'),
  },
  build(o, m) {
    // An odd number, so that a long one stands upright in the middle and both ends match.
    const n = o.rays | 1;
    const at = (i: number, r: number): P2 => {
      const [c, s] = cosSin((i * 2) / n);
      return [c * r, s * r];
    };
    const mid = o.r * 0.36;
    const z = o.d / 2;
    const long = (i: number) => i % 2 === ((n - 1) / 2) % 2;
    for (const which of [true, false])
      m.part('sun_ray', which ? o.first : o.second, (t) => {
        for (let i = 0; i < n; i++) {
          if (long(i) !== which) continue;
          const r = which ? o.r : o.r * 0.8;
          const line = [at(i, mid), at(i, r), at(i + 1, r), at(i + 1, mid)];
          const on = (p: P2, q: P2) => line.indexOf(p) + line.indexOf(q) === 3 && line.indexOf(p) % 3 === 0;
          // A short ray's sides lie against the long ones either side of it.
          const side = (p: P2, q: P2) => !which && Math.abs(line.indexOf(p) - line.indexOf(q)) === 1;
          const outer = (p: P2, q: P2) => line.indexOf(p) % 3 !== 0 && line.indexOf(q) % 3 !== 0;
          prismZ(t, line, -z, z, { skip: (p, q) => on(p, q) || (side(p, q) && !outer(p, q)) });
        }
      });
    m.part('sun', o.core, (t) => {
      const line = Array.from({ length: n + 1 }, (_, i) => at(i, mid * 1.02));
      prismZ(t, line, -z - 0.14, z + 0.14, { skip: (a, b) => a[1] === 0 && b[1] === 0 });
    });
  },
});

// ---------------------------------------------------------------- giant things

/** A filing cabinet's drawer, a storey high: shut, a panel with a pull and a card; pulled out, full of files. */
export const fileDrawer = piece({
  id: 'hs_file_drawer',
  name: 'Giant drawer',
  shelf: 'walls',
  sits: 'wall',
  params: {
    w: size('Width', 12, 3, 24),
    h: size('Height', 3.25, 1.5, 8),
    out: size('Pulled out', 0.35, 0.15, 5, 0.05),
    skin: pick('Colour', ['wall', 'wall_alt', 'accent', 'awning', 'metal', 'trim'], 'wall'),
    pull: pick('Pull', ['metal', 'trim', 'sign', 'accent'], 'metal'),
    files: pick('Files', ['trim', 'wall_alt', 'hedge', 'wood'], 'trim'),
    tabs: pick('Tabs', ['sign', 'awning', 'accent', 'trim'], 'sign'),
  },
  build(o, m) {
    const [x, h, z] = [o.w / 2, o.h, -o.out];
    const open = o.out > 1;
    m.part(o.skin === 'wall_alt' ? 'wall_alt' : 'wall', o.skin, (t) => {
      if (!open) return box(t, -x, x, 0, h, z, 0, ['z+']);
      box(t, -x, x, 0, h, z, z + 0.4);
      const rim = h * 0.62;
      for (const s of [-1, 1]) {
        const [a, b] = [s * (x - 0.35), s * (x - 0.05)];
        box(t, Math.min(a, b), Math.max(a, b), 0, rim, z + 0.4, 0, ['z-', 'z+']);
      }
      box(t, -x + 0.35, x - 0.35, 0, 0.3, z + 0.4, 0, ['z-', 'z+', 'x-', 'x+']);
    });
    const f = z - 0.02;
    const w = Math.min(2.5, o.w * 0.28);
    // The pull, a bar on two feet, under a card in its holder.
    m.part('drawer_pull', o.pull, (t) => {
      box(t, -w / 2, w / 2, h * 0.22, h * 0.22 + 0.28, f - 0.45, f - 0.2);
      for (const s of [-1, 1]) {
        const c = s * (w / 2 - 0.2);
        box(t, c - 0.14, c + 0.14, h * 0.22 + 0.02, h * 0.22 + 0.26, f - 0.2, z, ['z+', 'z-']);
      }
    });
    m.part('card_holder', o.pull, (t) => box(t, -w * 0.42, w * 0.42, h * 0.5, h * 0.82, z - 0.12, z, ['z+']));
    m.part('card', o.files === 'trim' ? 'frame' : 'trim', (t) =>
      strip(t, -w * 0.42 + 0.12, w * 0.42 - 0.12, h * 0.5 + 0.12, h * 0.82 - 0.12, -z + 0.16),
    );
    if (!open) return;
    // A row of folders behind it, each with a tab, no two in a line.
    const n = Math.max(2, Math.round((o.out - 0.6) / 0.62));
    const step = (o.out - 0.55) / n;
    const X = x - 0.45;
    for (let k = 0; k < n; k++) {
      const c = z + 0.5 + (k + 0.5) * step;
      m.part('folder', o.files, (t) => box(t, -X, X, 0.3, h * 0.84, c - 0.13, c + 0.13, ['y-']));
      m.part('folder_tab', o.tabs, (t) => {
        const u = -X + X * 0.35 + ((k * 0.37) % 1) * X * 1.3;
        box(t, u - X * 0.17, u + X * 0.17, h * 0.84, h * 0.98, c - 0.1, c + 0.1, ['y-']);
      });
    }
  },
  host(o) {
    const t: Tris = [];
    box(t, -99, 99, -99, 199, 0, 2);
    // Its own floor and folders, inside which the ends of the tabs lie.
    const [x, h] = [(o.w as number) / 2, o.h as number];
    if ((o.out as number) > 1) box(t, -x + 0.35, x - 0.35, 0, h * 0.84, -(o.out as number) + 0.4, 0);
    return t;
  },
});

/** A pencil as tall as a building, point up, with its rubber on the ground. */
export const giantPencil = piece({
  id: 'hs_giant_pencil',
  name: 'Giant pencil',
  shelf: 'walls',
  sits: 'ground',
  params: {
    r: size('Radius', 1, 0.25, 3),
    h: size('Height', 14, 3, 40),
    tip: size('Point', 2.5, 0.5, 8),
    skin: pick('Colour', ['awning', 'sign', 'accent', 'wall', 'wall_alt', 'roof', 'door'], 'awning'),
    lead: pick('Lead', ['awning', 'sign', 'accent', 'roof', 'metal', 'door'], 'awning'),
    foot: pick('Rubber', ['accent', 'sign', 'awning', 'trim', 'wall'], 'accent'),
  },
  build(o, m) {
    const r = o.r;
    const tip = Math.min(o.tip, o.h * 0.4);
    const top = o.h - tip;
    const foot = Math.min(r * 1.2, top * 0.2);
    const band = Math.min(r * 0.7, top * 0.15);
    m.part('pencil_foot', o.foot, (t) =>
      lathe(
        t,
        [
          [r * 1.02, 0],
          [r * 1.02, foot],
        ],
        6,
      ),
    );
    m.part('pencil_band', 'metal', (t) =>
      lathe(
        t,
        [
          [r * 1.02, foot],
          [r * 1.12, foot + 0.05],
          [r * 1.12, foot + band],
          [r, foot + band],
        ],
        6,
      ),
    );
    m.part('pencil', o.skin, (t) =>
      lathe(
        t,
        [
          [r, foot + band],
          [r, top],
        ],
        6,
      ),
    );
    m.part('pencil_wood', 'wood', (t) =>
      lathe(
        t,
        [
          [r, top],
          [r * 0.3, top + tip * 0.7],
        ],
        6,
      ),
    );
    m.part('pencil_lead', o.lead, (t) =>
      lathe(
        t,
        [
          [r * 0.3, top + tip * 0.7],
          [0, o.h],
        ],
        6,
      ),
    );
  },
});

// ---------------------------------------------------------------- the round market

/** A round hall, an arch of glass in every side of it, awnings over the stalls. */
export const roundHall = piece({
  id: 'hs_round_hall',
  name: 'Round hall',
  shelf: 'walls',
  sits: 'ground',
  params: {
    r: size('Radius to its flats', 10, 3, 14),
    h: size('Height', 6, 3, 16),
    sides: count('Sides', 12, 8, 16),
    awnings: yes('Awnings', true),
    skin: pick('Colour', ['wall', 'wall_alt', 'trim', 'accent'], 'wall'),
    edge: pick('Arches’ edge', ['trim', 'frame', 'accent', 'wall_alt'], 'trim'),
  },
  build(o, m) {
    const n = o.sides;
    m.part(o.skin === 'wall_alt' ? 'wall_alt' : 'wall', o.skin, (t) =>
      lathe(
        t,
        [
          [o.r, 0],
          [o.r, o.h],
          [0, o.h],
        ],
        n,
      ),
    );
    const side = 2 * o.r * Math.tan(Math.PI / n);
    const [w, h] = [side * 0.74, o.h * 0.86];
    for (let k = 0; k < n; k++) {
      const [fx, fz] = cosSin((k * 4) / n);
      facing(m, [fx * o.r, fz * o.r], [fx, fz], (flat) => {
        const inner = frame(flat, opening(w, h, 'round'), {
          style: 'moulded',
          wide: Math.min(0.32, w * 0.14),
          out: 0.3,
          name: 'storefront_surround',
          role: o.edge,
        });
        // The light over the awning, and the stalls under it.
        const y = h * 0.5;
        for (const [a, b] of [
          [0, y],
          [y, h],
        ] as const) {
          const part = between(inner, 1, a, b);
          if (wide(part, 1) > 0.1) pane(flat, part, 'storefront_glass', 'shop_glass');
        }
        if (!o.awnings) return;
        const [x, out, drop] = [w * 0.53, Math.min(1.3, w * 0.4), 0.55];
        flat.part('awning', k % 2 ? 'trim' : 'awning', (t) => {
          const top = y + 0.35;
          const line: P2[] = [
            [0, top],
            [-out, top - drop],
            [-out, top - drop - 0.35],
            [0, top - 0.14],
          ];
          prismX(t, line, -x, x, { skip: ([a], [b]) => a === 0 && b === 0 });
        });
      });
    }
  },
});

/** A round roof in two tiers with a ring of light between them, and a ball on its point. */
export const roundRoof = piece({
  id: 'hs_round_roof',
  name: 'Round tiered roof',
  shelf: 'roofs',
  sits: 'top',
  params: {
    r: size('Radius of the walls', 10, 3, 14),
    sides: count('Sides', 12, 8, 16),
    eave: size('Eaves', 1, 0, 2, 0.05),
    rise: size('Lower roof', 3.5, 1, 8),
    light: size('Ring of light', 1.75, 0.5, 5),
    share: count('Ring’s share of the width, tenths', 5, 3, 7),
    peak: size('Upper roof', 3.5, 1, 10),
    skin: pick('Colour', ['roof', 'metal', 'awning', 'accent'], 'roof'),
    ribs: pick('Ribs', ['none', 'trim', 'metal', 'accent', 'sign'], 'trim'),
    ball: pick('On the point', ['none', 'sign', 'metal', 'accent', 'trim'], 'sign'),
  },
  build(o, m) {
    const n = o.sides;
    const [R, k] = [o.r + o.eave, (o.r * o.share) / 10];
    const e = Math.min(0.75, o.eave + 0.1);
    const lower: P2[] = [
      [R, 0.32],
      [k + (R - k) * 0.5, 0.32 + o.rise * 0.42],
      [k, 0.32 + o.rise],
    ];
    const y = 0.32 + o.rise;
    const top = y + o.light;
    const upper: P2[] = [
      [k + e, top + 0.28],
      [k * 0.42, top + 0.28 + o.peak * 0.46],
      [0, top + 0.28 + o.peak],
    ];
    m.part('roof', o.skin, (t) => lathe(t, [[o.r, 0], [R, 0], ...lower], n));
    m.part('light_ring', 'trim', (t) =>
      lathe(
        t,
        [
          [k, y],
          [k, top],
        ],
        n,
      ),
    );
    const half = k * Math.tan(Math.PI / n);
    for (let i = 0; i < n; i++) {
      const [fx, fz] = cosSin((i * 4) / n);
      facing(m, [fx * k, fz * k], [fx, fz], (flat) =>
        flat.in('window', () =>
          flat.part('window_glass', 'glass', (t) =>
            strip(t, -half * 0.8, half * 0.8, y + 0.2, top - 0.15, 0.07),
          ),
        ),
      );
    }
    m.part('roof', o.skin, (t) => lathe(t, [[k, top], [k + e, top], ...upper], n));
    if (o.ribs !== 'none')
      for (let i = 0; i < n; i++) {
        const [cx, cz] = cosSin(((i + 0.5) * 4) / n);
        const corner = 1 / Math.cos(Math.PI / n);
        for (const line of [lower, upper]) {
          const over = offset(line, -0.1, false).map(([r, h]) => [Math.max(0, r), h] as P2);
          // Its ends lie on the roof itself.
          const [u, v] = [line[0]!, line[1]!];
          over[0] = [u[0] + (v[0] - u[0]) * 0.04, u[1] + (v[1] - u[1]) * 0.04];
          over[over.length - 1] = line[line.length - 1]!;
          m.part('roof_rib', o.ribs as 'trim', (t) => {
            const at = ([r, h]: P2, s: number): V3 => [cx * r * corner - cz * s, h, cz * r * corner + cx * s];
            for (let j = 0; j + 1 < over.length; j++) {
              const [a, b] = [over[j]!, over[j + 1]!];
              const p = Math.min(0.2, o.r * 0.028);
              const q = b[0] < 0.5 ? p * 0.3 : p;
              quad(t, at(a, p), at(a, -p), at(b, -q), at(b, q));
            }
          });
        }
      }
    if (o.ball === 'none') return;
    const h = top + 0.28 + o.peak;
    const b = Math.max(0.35, o.r * 0.07);
    m.part('finial', o.ball, (t) =>
      lathe(
        t,
        [
          [b * 0.4, h - b],
          [b * 0.4, h + b * 0.3],
          [b, h + b * 1.2],
          [b * 0.6, h + b * 2.1],
          [0, h + b * 2.4],
        ],
        6,
      ),
    );
  },
  host(o) {
    const t: Tris = [];
    const [r, k] = [o.r as number, ((o.r as number) * (o.share as number)) / 10];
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
    // The upper roof, where the ball's foot is sunk.
    const top = 0.6 + (o.rise as number) + (o.light as number);
    lathe(
      t,
      [
        [0, 0],
        [k * 0.4, 0],
        [k * 0.4, top + (o.peak as number) * 0.4],
        [0, top + (o.peak as number)],
      ],
      8,
    );
    return t;
  },
});

/** A strongbox's lid: a round roof from side to side, strapped in metal. */
export const chestLid = piece({
  id: 'hs_chest_lid',
  name: 'Strongbox lid',
  shelf: 'roofs',
  sits: 'top',
  params: {
    w: size('Width', 13, 3, 24),
    d: size('Depth', 11, 3, 24),
    h: size('Rise', 3.5, 1, 10),
    straps: count('Straps', 3, 0, 6),
    strap: size('Straps’ width', 0.75, 0.25, 2),
    skin: pick('Colour', ['roof', 'wood', 'metal', 'accent', 'awning', 'wall', 'wall_alt'], 'roof'),
    band: pick('Straps’ colour', ['metal', 'sign', 'trim', 'accent'], 'metal'),
  },
  build(o, m) {
    const x = o.w / 2;
    const k = 7;
    // A flat start up each side, then round.
    const arc = (by: number): P2[] => {
      const foot = o.h * 0.22;
      return [
        [-o.d / 2 - by, 0],
        ...Array.from({ length: k + 1 }, (_, i): P2 => {
          const [c, s] = cosSin((i * 2) / k);
          return [-c * (o.d / 2 + by), foot + s * (o.h - foot + by)];
        }),
        [o.d / 2 + by, 0],
      ];
    };
    const flat = (a: P2, b: P2) => a[1] === 0 && b[1] === 0;
    m.part('roof', o.skin, (t) => prismX(t, arc(0), -x, x, { skip: flat }));
    for (let i = 0; i < o.straps; i++) {
      const u = o.straps === 1 ? 0 : -x + 0.9 + ((o.w - 1.8) * i) / (o.straps - 1);
      const [out, low] = [arc(0.16), arc(0)];
      const [a, b] = [u - o.strap / 2, u + o.strap / 2];
      m.part('strap', o.band, (t) => {
        for (let j = 0; j + 1 < out.length; j++) {
          const [p, q] = [out[j]!, out[j + 1]!];
          quad(t, [b, p[1], p[0]], [a, p[1], p[0]], [a, q[1], q[0]], [b, q[1], q[0]]);
        }
      });
      // Its two edges, front and back apart, which the skyline does without.
      for (const front of [true, false])
        m.part('strap_edge', o.band, (t) => {
          for (let j = 0; j + 1 < out.length; j++) {
            if (j < out.length / 2 !== front) continue;
            const [p, q, r, s] = [out[j]!, out[j + 1]!, low[j]!, low[j + 1]!];
            quad(t, [b, r[1], r[0]], [b, p[1], p[0]], [b, q[1], q[0]], [b, s[1], s[0]]);
            quad(t, [a, p[1], p[0]], [a, r[1], r[0]], [a, s[1], s[0]], [a, q[1], q[0]]);
          }
        });
    }
  },
});

/** A lock plate as big as a door, and a keyhole to go in by, lit from inside. */
export const keyholeDoor = piece({
  id: 'hs_keyhole_door',
  name: 'Keyhole door',
  shelf: 'doors',
  sits: 'wall',
  params: {
    w: size('Width', 4, 2, 10),
    h: size('Height', 5, 3, 12),
    out: size('Stands out', 0.35, 0.15, 1, 0.05),
    skin: pick('Plate', ['metal', 'sign', 'trim', 'accent'], 'metal'),
    rim: pick('Rim', ['trim', 'frame', 'accent', 'wood', 'door'], 'trim'),
  },
  build(o, m) {
    const [x, h] = [o.w / 2, o.h];
    const c = Math.min(x * 0.5, h * 0.18);
    const plate: P2[] = [
      [-x, 0],
      [x, 0],
      [x, h - c],
      [x - c, h],
      [-x + c, h],
      [-x, h - c],
    ];
    const foot = (a: P2, b: P2) => a[1] === 0 && b[1] === 0;
    m.part('lock_plate', o.skin, (t) => prismZ(t, plate, -o.out, 0, { open: 'end', skip: foot }));
    // A round head on a foot that widens to the ground.
    const r = Math.min(x * 0.52, h * 0.2);
    const cy = h * 0.62;
    const hole = (by: number): P2[] => {
      const R = r + by;
      const pts: P2[] = [];
      for (let i = 0; i <= 7; i++) {
        const [a, s] = cosSin(-0.62 + (i * 3.24) / 7);
        pts.push([a * R, cy + s * R]);
      }
      return [[-r * 0.95 - by, 0], [r * 0.95 + by, 0], ...pts];
    };
    m.part('keyhole_rim', o.rim, (t) =>
      prismZ(t, hole(0.22), -o.out - 0.14, -o.out, { open: 'end', skip: foot }),
    );
    m.part('storefront_glass', 'shop_glass', (t) =>
      cap(
        t,
        hole(0).map(([a, y]) => [a, y, -o.out - 0.18] as V3),
        [0, 0, -1],
      ),
    );
    m.part('door', 'door', (t) => {
      const w = r * 0.55;
      const y = Math.min(2.3, h * 0.42);
      strip(t, -w, -0.05, 0.02, y, o.out + 0.22);
      strip(t, 0.05, w, 0.02, y, o.out + 0.22);
    });
  },
  host: wallAndGround,
});

/** A scent bottle's shoulders, collar and cut stopper, on a body with cut corners. */
export const bottleTop = piece({
  id: 'hs_bottle_top',
  name: 'Bottle’s stopper',
  shelf: 'roofs',
  sits: 'top',
  params: {
    w: size('Width of the body', 11, 3, 20),
    d: size('Depth of the body', 11, 3, 20),
    r: size('Its cut corners', 1.5, 0.25, 6),
    h: size('Shoulders', 2, 0.5, 8),
    neck: size('Neck', 1.5, 0.5, 5),
    tall: size('Neck’s height', 1, 0.25, 4),
    stopper: size('Stopper', 2, 0.5, 6),
    skin: pick(
      'Shoulders’ colour',
      ['roof', 'wall', 'wall_alt', 'trim', 'metal', 'accent', 'awning'],
      'wall',
    ),
    collar: pick('Collar', ['metal', 'sign', 'trim', 'accent'], 'metal'),
    top: pick('Stopper’s colour', ['glass', 'sign', 'awning', 'accent', 'metal', 'trim'], 'sign'),
  },
  build(o, m) {
    const room = Math.min(o.w, o.d) / 2;
    const n = Math.min(o.neck, room * 0.6);
    const at = (w: number, d: number, r: number, y: number): V3[] =>
      softRect(w, d, Math.min(r, w * 0.42, d * 0.42), 1).map(([x, z]) => [x, y, z]);
    const mid = (a: number, k: number) => a + (2 * n - a) * k;
    m.part('roof', o.skin, (t) => {
      const rings = [
        at(o.w, o.d, o.r, 0),
        at(mid(o.w, 0.16), mid(o.d, 0.16), o.r, o.h * 0.42),
        at(mid(o.w, 0.5), mid(o.d, 0.5), o.r * 0.9, o.h * 0.82),
        at(2 * n, 2 * n, n * 0.59, o.h),
      ];
      loft(t, rings);
      cap(t, rings[3]!, [0, 1, 0]);
    });
    m.part('bottle_neck', o.collar, (t) =>
      lathe(
        t,
        [
          [n * 0.8, o.h],
          [n * 0.8, o.h + o.tall * 0.55],
          [n * 1.05, o.h + o.tall * 0.55],
          [n * 1.05, o.h + o.tall],
          [0, o.h + o.tall],
        ],
        8,
      ),
    );
    const [s, y] = [o.stopper, o.h + o.tall];
    const gem: P2[] = [
      [0, y],
      [s * 0.42, y],
      [s, y + s * 0.62],
      [s * 0.86, y + s * 1.25],
      [s * 0.4, y + s * 1.62],
      [0, y + s * 1.62],
    ];
    m.part(o.top === 'glass' ? 'lamp_glass' : 'stopper', o.top, (t) => lathe(t, gem, 8));
  },
  host(o) {
    const t: Tris = [];
    box(t, -99, 99, -2, 0, -99, 99);
    const n = Math.min(o.neck as number, Math.min(o.w as number, o.d as number) * 0.3);
    lathe(
      t,
      [
        [0, 0],
        [n, 0],
        [n, o.h as number],
        [n * 1.05, (o.h as number) + (o.tall as number)],
        [0, (o.h as number) + (o.tall as number)],
      ],
      8,
    );
    return t;
  },
});

// ---------------------------------------------------------------- a roof that sweeps up

const sweepUp = (w: number, low: number, high: number): P2[] =>
  Array.from({ length: 7 }, (_, i): P2 => {
    const u = i / 6;
    return [-w / 2 + w * u, low + (high - low) * u * u];
  });

/** A building whose roof sweeps up from one side to the other (+x), under a thin edge. */
export const sweepBlock = piece({
  id: 'hs_sweep_block',
  name: 'Block with a swept roof',
  shelf: 'walls',
  sits: 'ground',
  params: {
    w: size('Width', 13, 3, 24),
    d: size('Depth', 11, 2, 24),
    low: size('Height of the low side', 9, 1, 40),
    high: size('Height of the high side', 15, 2, 50),
    eave: size('Eaves', 0.5, 0, 2, 0.05),
    skin: pick('Colour', WALL_SKINS, 'wall'),
    roof: pick('Roof', ['roof', 'metal', 'trim', 'accent', 'grass', 'wood'], 'roof'),
    edge: pick('Edge', ['trim', 'roof', 'metal', 'accent', 'wood'], 'trim'),
  },
  build(o, m) {
    const line = sweepUp(o.w, o.low, Math.max(o.low, o.high));
    const [x, z] = [o.w / 2, o.d / 2];
    const over = line.map(([a]) => a);
    m.part(o.skin === 'wall_alt' ? 'wall_alt' : 'wall', o.skin, (t) =>
      prismZ(t, [[x, 0], ...[...line].reverse(), [-x, 0]], -z, z, {
        skip: (a, b) => (over.includes(a[0]) && over.includes(b[0]) && a[0] !== b[0]) || (!a[1] && !b[1]),
      }),
    );
    // Run on past the walls at the slope it has there.
    const run = (a: P2, b: P2): P2 => {
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [b[0] + ((b[0] - a[0]) * o.eave) / l, b[1] + ((b[1] - a[1]) * o.eave) / l];
    };
    const under = o.eave ? [run(line[1]!, line[0]!), ...line, run(line[5]!, line[6]!)] : line;
    const thick = 0.3;
    const top = under.map(([a, y]) => [a, y + thick] as P2);
    const e = z + o.eave;
    m.part('roof', o.roof, (t) => {
      for (let i = 0; i + 1 < top.length; i++) {
        const [a, b] = [top[i + 1]!, top[i]!];
        quad(t, [a[0], a[1], e], [a[0], a[1], -e], [b[0], b[1], -e], [b[0], b[1], e]);
        const [c, f] = [under[i + 1]!, under[i]!];
        quad(t, [c[0], c[1], -e], [c[0], c[1], e], [f[0], f[1], e], [f[0], f[1], -e]);
      }
    });
    m.part('roof_edge', o.edge, (t) =>
      prismZ(t, [...under, ...[...top].reverse()], -e, e, {
        // Its ends and its two long sides: the top and the underside are the roof's.
        skip: (a, b) => (top.includes(a) && top.includes(b)) || (under.includes(a) && under.includes(b)),
      }),
    );
  },
  host(o) {
    const t: Tris = [];
    box(t, -99, 99, -2, 0, -99, 99);
    const [x, z] = [(o.w as number) / 2, (o.d as number) / 2];
    box(t, -x, x, 0, (o.low as number) * 0.5, -z, z);
    return t;
  },
});

/** Upright blades along a front, each a little taller than the last, following a swept roof. */
export const sweepFins = piece({
  id: 'hs_sweep_fins',
  name: 'Swept blades',
  shelf: 'walls',
  sits: 'wall',
  params: {
    w: size('Width', 13, 2, 24),
    n: count('Blades', 9, 2, 20),
    low: size('Height of the low side', 9, 1, 40),
    high: size('Height of the high side', 15, 2, 50),
    past: size('Above the roof', 1, 0, 4),
    foot: size('Foot off the ground', 0, 0, 12),
    out: size('Stands out', 0.75, 0.25, 2, 0.05),
    thick: size('Thickness', 0.35, 0.2, 1, 0.05),
    skin: pick('Colour', WALL_SKINS, 'trim'),
  },
  build(o, m) {
    const high = Math.max(o.low, o.high);
    for (let k = 0; k < o.n; k++) {
      const u = k / (o.n - 1);
      const x = -o.w / 2 + o.thick / 2 + (o.w - o.thick) * u;
      const y = Math.max(o.foot + 0.5, o.low + (high - o.low) * u * u + o.past);
      const [a, b] = [x - o.thick / 2, x + o.thick / 2];
      m.part('blade', o.skin, (t) =>
        prismX(
          t,
          [
            [0.02, o.foot],
            [-o.out, o.foot],
            [-o.out, y],
            [0.02, y - o.out * 0.5],
          ],
          a,
          b,
        ),
      );
    }
  },
});
