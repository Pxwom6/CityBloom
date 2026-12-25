import type { RoomMaker } from './maker';
import { clipTo, onWall, type Wall } from './plan';
import { box, cap, facing, prismY, quad, soft, type P2, type Tris, type V3 } from './shapes';
import { cos, sin, tan } from '../models/maths';

/**
 * The room itself: floor, walls with their paper, windows and doors. A wall is an open box a hand thick with a white
 * top, as in an architect's model, and folds down (`Motion` `wall`) when it stands between you and the picture.
 */

export const FLOORS = ['boards', 'check', 'tiles', 'carpet', 'stone', 'concrete', 'parquet'] as const;
export type Floor = (typeof FLOORS)[number];
export const PAPERS = ['plain', 'stripes', 'dado', 'tiles', 'brick', 'planks', 'dots', 'half'] as const;
export type Paper = (typeof PAPERS)[number];
export const TOPS = ['flat', 'arch', 'round'] as const;
export const BARS = ['cross', 'none', 'middle', 'grid'] as const;

export interface Opening {
  kind: 'window' | 'door' | 'gap';
  /** The wall, how far right of its middle (seen from inside), and its foot above the floor. */
  wall: number;
  along: number;
  up: number;
  w: number;
  h: number;
  top: (typeof TOPS)[number];
  bars: (typeof BARS)[number];
  /** The colour of a door's leaf, or of a window's frame. */
  c: string;
  /** A shop's door: mostly glass. */
  glass?: boolean;
}

/** A window as the light sees it: its middle, half its width and height, and which way is out. */
export interface Pane {
  at: V3;
  /** To the right, seen from inside. */
  right: P2;
  half: number;
  tall: number;
  out: P2;
  wall: number;
  shape: 0 | 1;
  bars: number;
}

export interface Shell {
  walls: Wall[];
  h: number;
  floor: Floor;
  paper: Paper;
  openings: Opening[];
}

/** How thick walls are, and the floor. */
export const THICK = 0.2;
const SLAB = 0.28;

export function buildShell(s: Shell, m: RoomMaker, skins: { outside: string }): Pane[] {
  floorOf(s, m, skins.outside);
  const panes: Pane[] = [];
  s.walls.forEach((w, i) => {
    m.move({ k: 'wall', wall: i }, () => {
      m.at({ at: [w.mid[0], 0, w.mid[1]], deg: w.deg }, () => {
        wallOf(s, i, m, skins.outside);
        for (const o of s.openings) if (o.wall === i) fill(o, m);
      });
    });
    for (const o of s.openings) {
      if (o.wall !== i || o.kind === 'gap') continue;
      if (o.kind === 'door' && !o.glass) continue;
      const [x, z] = onWall(w, o.along);
      const low = o.kind === 'door' ? 0.35 : 0;
      panes.push({
        at: [x, o.up + (o.h + low) / 2, z],
        right: [(w.a[0] - w.b[0]) / w.l, (w.a[1] - w.b[1]) / w.l],
        half: o.w / 2,
        tall: (o.h - low) / 2,
        out: [-w.n[0], -w.n[1]],
        wall: i,
        shape: o.top === 'round' ? 1 : 0,
        bars: o.kind === 'door' ? 0 : BARS.indexOf(o.bars),
      });
    }
  });
  return panes;
}

// ---- the floor

/** A number from two, the same everywhere: which board is lighter. */
export const speck = (a: number, b: number): number => {
  let h = Math.imul(a * 73 + 11, 0x85ebca6b) ^ Math.imul(b * 179 + 7, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 13), 0x9e3779b9);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

function floorOf(s: Shell, m: RoomMaker, outside: string): void {
  const { walls } = s;
  const xs = walls.map((w) => w.a[0]);
  const zs = walls.map((w) => w.a[1]);
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const shades = new Map<string, Tris>();
  const lay = (c: string, poly: P2[]) => {
    const cut = clipTo(walls, poly);
    if (cut.length < 3) return;
    let t = shades.get(c);
    if (!t) shades.set(c, (t = []));
    cap(
      t,
      cut.map(([x, z]) => [x, 0, z] as V3),
      [0, 1, 0],
    );
  };
  const cell = (c: string, a: number, b: number, c0: number, d: number) =>
    lay(c, [
      [a, c0],
      [b, c0],
      [b, d],
      [a, d],
    ]);
  let gloss = 0.35;
  if (s.floor === 'boards') {
    const W = 0.26;
    for (let k = 0, x = x0; x < x1 - 1e-6; k++, x += W) {
      let z = z0 - speck(k, 3) * 1.6;
      for (let j = 0; z < z1; j++) {
        const l = 1.5 + speck(k, j + 40) * 1.4;
        const r = speck(k, j);
        cell(r < 0.12 ? 'floor2' : r < 0.9 ? 'floor' : 'floor+', x, Math.min(x1, x + W), z, z + l);
        z += l;
      }
    }
  } else if (s.floor === 'parquet') {
    const W = 0.6;
    for (let i = 0; x0 + i * W < x1; i++)
      for (let j = 0; z0 + j * W < z1; j++)
        for (let k = 0; k < 3; k++) {
          const [x, z] = [x0 + i * W, z0 + j * W];
          const c = ['floor', 'floor2', 'floor-'][(k + i + j * 2) % 3]!;
          const [a, b] = [(k * W) / 3, ((k + 1) * W) / 3];
          if ((i + j) % 2) cell(c, x + a, x + b, z, z + W);
          else cell(c, x, x + W, z + a, z + b);
        }
  } else if (s.floor === 'carpet') {
    gloss = 0;
    lay(
      'floor',
      walls.map((w) => w.a),
    );
  } else {
    gloss = s.floor === 'concrete' || s.floor === 'stone' ? 0.15 : 0.7;
    const W = s.floor === 'tiles' ? 0.55 : s.floor === 'check' ? 0.7 : s.floor === 'stone' ? 0.9 : 1.8;
    // (Laid out from the middle, so a check is even on both sides.)
    const nx = Math.ceil(x1 / W) + 1;
    const nz = Math.ceil(z1 / W) + 1;
    for (let i = -nx; i < nx; i++)
      for (let j = -nz; j < nz; j++) {
        const r = speck(i + 50, j + 50);
        const c =
          s.floor === 'check'
            ? (i + j) & 1
              ? 'floor'
              : 'floor2'
            : r < 0.25
              ? 'floor-'
              : r < 0.8
                ? 'floor'
                : 'floor+';
        cell(c, i * W, (i + 1) * W, j * W, (j + 1) * W);
      }
  }
  for (const [c, t] of shades) m.part(c, (out) => out.push(...t), { gloss, crease: 0, casts: false });

  // The slab it lies on, out to the walls' outer face.
  const outer = walls.map((w, i) => {
    const before = walls[(i + walls.length - 1) % walls.length]!;
    const k = 1 + w.n[0] * before.n[0] + w.n[1] * before.n[1];
    return [
      w.a[0] - ((w.n[0] + before.n[0]) / k) * THICK,
      w.a[1] - ((w.n[1] + before.n[1]) / k) * THICK,
    ] as P2;
  });
  m.part(`${outside}-`, (t) => prismY(t, outer, -SLAB, -0.02, { open: 'both' }), { casts: false, gloss: 0 });
}

// ---- a wall

/** A rectangle of wall: from, to, from the floor, up to. */
type Put = (a: number, b: number, y0: number, y1: number) => void;
/** An opening in a wall's own space: x0, x1, y0, y1. */
type Hole = readonly [number, number, number, number];

/** What of a stretch of wall the openings in it leave, as rectangles, none of them upside down. */
export function cutRound(
  holes: readonly Hole[],
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  to: Put,
): void {
  const xs = [x0, x1];
  for (const q of holes) for (const v of [q[0], q[1]]) if (v > x0 && v < x1) xs.push(v);
  xs.sort((a, b) => a - b);
  for (let k = 0; k + 1 < xs.length; k++) {
    const [a, b] = [xs[k]!, xs[k + 1]!];
    if (b - a < 1e-4) continue;
    const here = holes.filter((q) => q[0] < b - 1e-6 && q[1] > a + 1e-6).sort((p, q) => p[2] - q[2]);
    let y = y0;
    for (const q of here) {
      // (One window over another: what is between them may be higher than all of this stretch.)
      const top = Math.min(y1, q[2]);
      if (top > y) to(a, b, y, top);
      y = Math.max(y, q[3]);
    }
    if (y < y1) to(a, b, y, y1);
  }
}

function wallOf(s: Shell, i: number, m: RoomMaker, outside: string): void {
  const w = s.walls[i]!;
  const [L, h] = [w.l / 2, s.h];
  const n = s.walls.length;
  /** How much longer its outer face is, at each end: `a` (to the right) and `b`. */
  const beyond = (o: Wall) => {
    const c = w.n[0] * o.n[0] + w.n[1] * o.n[1];
    const half = Math.acos(Math.max(-1, Math.min(1, c))) / 2;
    return THICK * tan(half);
  };
  // (The piece's own x runs to the left, seen from inside.)
  const xb = L + beyond(s.walls[(i + 1) % n]!);
  const xa = -L - beyond(s.walls[(i + n - 1) % n]!);
  const holes = s.openings.filter((o) => o.wall === i).map((o) => holeOf(o));

  const rest = (x0: number, x1: number, y0: number, y1: number, to: Put) =>
    cutRound(holes, x0, x1, y0, y1, to);
  const faces = new Map<string, Tris>();
  const paint =
    (c: string, z = 0) =>
    (a: number, b: number, y0: number, y1: number) => {
      let t = faces.get(c);
      if (!t) faces.set(c, (t = []));
      if (y1 - y0 > 1e-4) quad(t, [b, y0, z], [a, y0, z], [a, y1, z], [b, y1, z]);
    };
  const dado = 1.05;
  const skirt = 0.13;
  const low = s.paper === 'dado' || s.paper === 'half' ? dado : 0;
  if (s.paper === 'stripes') {
    const W = 0.32;
    const k = Math.ceil((L * 2) / W);
    const each = (L * 2) / k;
    for (let j = 0; j < k; j++)
      rest(-L + j * each, -L + (j + 1) * each, 0, h, paint(j % 2 ? 'wall' : 'wall+'));
  } else if (s.paper === 'planks') {
    const k = Math.ceil(h / 0.3);
    for (let j = 0; j < k; j++) {
      const c = ['wall', 'wall-', 'wall+', 'wall'][(j * 7 + i) % 4]!;
      rest(-L, L, (j * h) / k, ((j + 1) * h) / k, paint(c));
    }
  } else if (s.paper === 'brick') {
    const [W, H] = [0.52, 0.24];
    for (let j = 0; j * H < h; j++)
      for (let x = -L - (j % 2) * (W / 2), k = 0; x < L; x += W, k++) {
        const r = speck(k + i * 31, j);
        const c = r < 0.16 ? 'wall-' : r > 0.86 ? 'wall+' : 'wall';
        rest(Math.max(-L, x), Math.min(L, x + W), j * H, Math.min(h, (j + 1) * H), paint(c));
      }
  } else if (s.paper === 'tiles') {
    const top = 1.6;
    const W = 0.4;
    const k = Math.ceil((L * 2) / W);
    const each = (L * 2) / k;
    for (let j = 0; j < 4; j++)
      for (let q = 0; q < k; q++)
        rest(
          -L + q * each,
          -L + (q + 1) * each,
          (j * top) / 4,
          ((j + 1) * top) / 4,
          paint((q + j) % 2 ? 'wall2' : 'wall2+'),
        );
    rest(-L, L, top, h, paint('wall'));
  } else {
    if (low) rest(-L, L, 0, low, paint(s.paper === 'dado' ? 'trim' : 'wall2'));
    rest(-L, L, low, h, paint('wall'));
  }
  // (Walls' own faces are flat; what stands out of them casts the light and shade.)
  for (const [c, t] of faces) m.part(c, (out) => out.push(...t), { crease: 0, casts: false, gloss: 0.06 });
  if (s.paper === 'dots')
    m.part(
      'wall+',
      (t) => {
        for (let j = 0; j * 0.55 < h - 0.5; j++)
          for (let x = -L + 0.35 + (j % 2) * 0.35; x < L - 0.2; x += 0.7) {
            const y = 0.45 + j * 0.55;
            if (holes.some((q) => x > q[0] - 0.25 && x < q[1] + 0.25 && y > q[2] - 0.25 && y < q[3] + 0.25))
              continue;
            facing(
              t,
              Array.from(
                { length: 8 },
                (_, k) => [x + cos((k * Math.PI) / 4) * 0.1, y + sin((k * Math.PI) / 4) * 0.1, -0.006] as V3,
              ),
              [0, 0, -1],
            );
          }
      },
      { casts: false, crease: 0 },
    );
  if (s.paper === 'dado') {
    m.part(
      'trim',
      (t) =>
        rest(-L, L, dado - 0.05, dado + 0.03, (a, b, y0, y1) =>
          box(t, a, b, y0, y1, -0.05, 0, ['z+', 'x-', 'x+']),
        ),
      { casts: false },
    );
    m.part(
      'trim-',
      (t) => {
        const k = Math.max(1, Math.round((L * 2) / 0.62));
        for (let j = 1; j < k; j++) {
          const x = -L + (j * L * 2) / k;
          rest(x - 0.012, x + 0.012, skirt, dado - 0.06, (a, b, y0, y1) =>
            quad(t, [b, y0, -0.004], [a, y0, -0.004], [a, y1, -0.004], [b, y1, -0.004]),
          );
        }
      },
      { casts: false, crease: 0 },
    );
  } else if (s.paper === 'half')
    m.part(
      'trim',
      (t) =>
        rest(-L, L, dado - 0.03, dado + 0.03, (a, b, y0, y1) =>
          box(t, a, b, y0, y1, -0.03, 0, ['z+', 'x-', 'x+']),
        ),
      { casts: false },
    );
  // A skirting board.
  m.part(
    'trim',
    (t) => rest(-L, L, 0, skirt, (a, b, y0, y1) => box(t, a, b, y0, y1, -0.035, 0, ['z+', 'y-', 'x-', 'x+'])),
    { casts: false },
  );

  // Its white top, its outer face, and its ends, seen when the wall next to it is folded.
  m.part(
    'trim',
    (t) => {
      quad(t, [L, h, 0], [-L, h, 0], [xa, h, THICK], [xb, h, THICK]);
      quad(t, [xb, 0, THICK], [L, 0, 0], [L, h, 0], [xb, h, THICK]);
      quad(t, [-L, 0, 0], [xa, 0, THICK], [xa, h, THICK], [-L, h, 0]);
    },
    { casts: false, crease: 0, gloss: 0 },
  );
  m.part(
    outside,
    (t) =>
      rest(xa, xb, -SLAB + 0.02, h, (a, b, y0, y1) =>
        quad(t, [a, y0, THICK], [b, y0, THICK], [b, y1, THICK], [a, y1, THICK]),
      ),
    { casts: false, crease: 0, gloss: 0 },
  );
}

/** An opening's rectangle in its wall's own space: x0, x1, y0, y1. */
const holeOf = (o: Opening): Hole => [-o.along - o.w / 2, -o.along + o.w / 2, o.up, o.up + o.h];

/** What is in an opening: its reveal, frame, bars, sill, or a door. */
function fill(o: Opening, m: RoomMaker): void {
  const [x0, x1, y0, y1] = holeOf(o);
  const x = (x0 + x1) / 2;
  const r = o.w / 2;
  // The arch: its corners filled in, so that the hole is as round as its frame.
  const arch = o.top !== 'flat';
  const spring = o.top === 'round' ? (y0 + y1) / 2 : Math.max(y0, y1 - r);
  const ry = o.top === 'round' ? o.h / 2 : y1 - spring;
  const arc = (q0: number, q1: number, by = 0): P2[] =>
    Array.from({ length: 7 }, (_, i) => {
      const a = q0 + ((q1 - q0) * i) / 6;
      return [x + cos(a) * (r + by), spring + sin(a) * (ry + by)];
    });
  if (arch) {
    const corners: [P2, number, number][] = [
      [[x1, y1], 0, Math.PI / 2],
      [[x0, y1], Math.PI / 2, Math.PI],
    ];
    if (o.top === 'round')
      corners.push([[x0, y0], Math.PI, Math.PI * 1.5], [[x1, y0], Math.PI * 1.5, Math.PI * 2]);
    m.part(
      'wall',
      (t) => {
        for (const [q, a, b] of corners) {
          const l = arc(a, b);
          for (let i = 0; i < 6; i++)
            facing(
              t,
              [
                [q[0], q[1], 0],
                [l[i]![0], l[i]![1], 0],
                [l[i + 1]![0], l[i + 1]![1], 0],
              ],
              [0, 0, -1],
            );
        }
      },
      { crease: 0, casts: false },
    );
  }
  /** The opening's edge, going round it anticlockwise from its lower left, `by` further out. */
  const edge = (by: number): P2[] => {
    if (o.top === 'round') return [...arc(0, Math.PI, by), ...arc(Math.PI, Math.PI * 2, by).slice(1, -1)];
    if (o.top === 'arch') return [[x0 - by, y0], [x1 + by, y0], ...arc(0, Math.PI, by)] as P2[];
    return [
      [x0 - by, y0],
      [x1 + by, y0],
      [x1 + by, y1 + by],
      [x0 - by, y1 + by],
    ];
  };
  const line = edge(0);
  const isDoor = o.kind !== 'window';
  m.part(
    'trim',
    (t) => {
      // Its reveal, all the way through the wall.
      for (let i = 0; i < line.length; i++) {
        const [a, b] = [line[i]!, line[(i + 1) % line.length]!];
        if (isDoor && i === 0 && o.up < 0.02) continue;
        const [nx, ny] = [-(b[1] - a[1]), b[0] - a[0]];
        facing(
          t,
          [
            [a[0], a[1], 0],
            [b[0], b[1], 0],
            [b[0], b[1], THICK],
            [a[0], a[1], THICK],
          ],
          [nx, ny, 0],
        );
      }
    },
    { crease: 0, casts: false },
  );
  const out = edge(0.08);
  const frame = isDoor ? 'trim' : o.c;
  m.part(
    frame,
    (t) => {
      // The architrave: a flat band round it, proud of the wall.
      const f = -0.045;
      for (let i = 0; i < line.length; i++) {
        const j = (i + 1) % line.length;
        if (i === 0 && o.top !== 'round') continue;
        const [a, b, c, d] = [line[i]!, line[j]!, out[j]!, out[i]!];
        facing(
          t,
          [
            [a[0], a[1], f],
            [b[0], b[1], f],
            [c[0], c[1], f],
            [d[0], d[1], f],
          ],
          [0, 0, -1],
        );
        facing(
          t,
          [
            [d[0], d[1], f],
            [c[0], c[1], f],
            [c[0], c[1], 0],
            [d[0], d[1], 0],
          ],
          [d[0] - a[0] + c[0] - b[0], d[1] - a[1] + c[1] - b[1], 0],
        );
        facing(
          t,
          [
            [a[0], a[1], f],
            [b[0], b[1], f],
            [b[0], b[1], 0],
            [a[0], a[1], 0],
          ],
          [a[0] - d[0] + b[0] - c[0], a[1] - d[1] + b[1] - c[1], 0],
        );
      }
    },
    { crease: 30, casts: false, gloss: 0.3 },
  );
  if (o.kind === 'gap') return;
  if (o.kind === 'window') {
    // The sill, deep enough for a cat; the bars.
    if (o.top !== 'round')
      m.part(frame, (t) => soft(t, x0 - 0.12, x1 + 0.12, y0 - 0.06, y0, -0.16, 0.02, 0.015), { gloss: 0.3 });
    const z = THICK * 0.55;
    m.part(
      frame,
      (t) => {
        const b = 0.022;
        const upright = (q: number) => box(t, q - b, q + b, y0, y1, z - b, z + b, ['z+']);
        const across = (q: number) => box(t, x0, x1, q - b, q + b, z - b, z + b, ['z+']);
        if (o.bars === 'cross' || o.bars === 'middle') upright(x);
        if (o.bars === 'cross') across(y0 + o.h * 0.55);
        if (o.bars === 'grid') {
          const n = Math.max(2, Math.round(o.w / 0.6));
          for (let k = 1; k < n; k++) upright(x0 + (o.w * k) / n);
          const q = Math.max(2, Math.round(o.h / 0.6));
          for (let k = 1; k < q; k++) across(y0 + (o.h * k) / q);
        }
      },
      { crease: 0, casts: false },
    );
    return;
  }
  door(o, m, x0, x1, y0, y1, line);
}

function door(o: Opening, m: RoomMaker, x0: number, x1: number, y0: number, y1: number, line: P2[]): void {
  const z = THICK * 0.35;
  m.part(
    o.c,
    (t) => {
      if (!o.glass) {
        cap(
          t,
          line.map(([a, b]) => [a, b, z] as V3),
          [0, 0, -1],
        );
        return;
      }
      // A shop's: a frame, a foot and a bar, the street between them.
      const f = 0.11;
      box(t, x0, x0 + f, y0, y1, z - 0.03, z + 0.03);
      box(t, x1 - f, x1, y0, y1, z - 0.03, z + 0.03);
      box(t, x0, x1, y0, y0 + 0.35, z - 0.03, z + 0.03);
      if (o.top === 'flat') box(t, x0, x1, y1 - f, y1, z - 0.03, z + 0.03);
    },
    { crease: 0, casts: false, gloss: 0.45 },
  );
  const mid = (x0 + x1) / 2;
  const two = o.w > 1.7;
  const leaves: [number, number][] = two
    ? [
        [x0, mid],
        [mid, x1],
      ]
    : [[x0, x1]];
  if (two)
    m.part(`${o.c}-`, (t) => box(t, mid - 0.012, mid + 0.012, y0, y1 - 0.02, z - 0.012, z, ['z+']), {
      crease: 0,
      casts: false,
    });
  if (!o.glass)
    m.part(
      `${o.c}+`,
      (t) => {
        const tall = o.top === 'arch' ? y1 - o.w * 0.5 : y1;
        for (const [a, b] of leaves)
          for (const [p, q] of [
            [y0 + 0.16, y0 + 0.85],
            [y0 + 1.02, tall - 0.14],
          ] as const)
            if (q - p > 0.2) soft(t, a + 0.14, b - 0.14, p, q, z - 0.035, z + 0.01, 0.02);
      },
      { casts: false, gloss: 0.45 },
    );
  m.part(
    'brass',
    (t) => {
      for (const [a, b] of leaves) {
        const kx = two && a === x0 ? b - 0.1 : two ? a + 0.1 : a + 0.12;
        soft(t, kx - 0.035, kx + 0.035, y0 + 0.93, y0 + 1.0, z - 0.1, z, 0.03);
      }
    },
    { casts: false, gloss: 1 },
  );
}
