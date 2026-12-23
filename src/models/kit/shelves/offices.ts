import { cos, hypot, sin, tan } from '../../maths';
import type { Role } from '../../spec';
import {
  box,
  cap,
  cosSin,
  lathe,
  ngon,
  normalOf,
  offset,
  plan,
  prismX,
  prismY,
  prismZ,
  quad,
  rect,
  softRect,
  tri,
  type Corners,
  type P2,
  type Tris,
  type V3,
} from '../geometry';
import { count, pick, piece, size, yes, type Maker } from '../piece';
import { WHICH } from '../walls';

/**
 * The shelf of the shopping and office towers (batch 6). A downtown is mostly windows seen from far off, so
 * windows here are few, large and laid a whole face at a time: one pale sheet behind them all makes every frame
 * for two triangles, and stays on the skyline, where a frame round each window would be dropped. The faces they
 * lie on may lean and narrow, so the same windows go round a pyramid, an egg or an hourglass.
 *
 * The skyline keeps a part whole or leaves it out whole (`SKY_KEEP` in models/baked.ts): the face of a ledge or
 * a pier is one part, its edges and undersides are others. Whatever shines all night at the top of a tower is
 * glass called `shop_lantern`, which the game lights as it lights a shop window.
 */

/** How far a pane, and the sheet behind the panes, stand off what is behind them (m). */
const PANE = 0.07;
const SHEET = 0.08;
/** What shines all night. */
const LAMP = 'shop_lantern';

const SKINS = ['wall', 'wall_alt', 'trim', 'accent', 'metal', 'wood', 'awning', 'sign', 'roof'] as const;
const NONE_OR_SKIN = ['none', ...SKINS] as const;
const PANES = ['glass', 'shop_glass'] as const;

/** The part name the game gives walls their meaning by. */
const wallName = (skin: string) => (skin === 'wall_alt' ? 'wall_alt' : 'wall');

// ---------------------------------------------------------------- faces to hang windows on

/** A flat face of a building seen from outside: its foot from left to right, its top from right to left. */
interface Face {
  a: V3;
  b: V3;
  c: V3;
  d: V3;
}

const along = (a: V3, b: V3, k: number): V3 => [
  a[0] + (b[0] - a[0]) * k,
  a[1] + (b[1] - a[1]) * k,
  a[2] + (b[2] - a[2]) * k,
];
const far = (a: V3, b: V3) => hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);

/** Which way a face looks. */
function looks(f: Face): V3 {
  const t = far(f.a, f.b) > 1e-6 ? [...f.a, ...f.b, ...along(f.c, f.d, 0.5)] : [...f.a, ...f.c, ...f.d];
  return normalOf(t, 0);
}
/** How tall it is, up its own slope. */
const tall = (f: Face) => far(along(f.a, f.b, 0.5), along(f.d, f.c, 0.5));
const wideAt = (f: Face, y: number, H: number) => far(along(f.a, f.d, y / H), along(f.b, f.c, y / H));

/** A point of a face, `s` metres from its left edge, `y` metres up it and `out` in front of it. */
function spot(f: Face, H: number, n: V3, s: number, y: number, out: number): V3 {
  const l = along(f.a, f.d, y / H);
  const r = along(f.b, f.c, y / H);
  const w = far(l, r) || 1;
  const k = s / w;
  return [
    l[0] + (r[0] - l[0]) * k + n[0] * out,
    l[1] + (r[1] - l[1]) * k + n[1] * out,
    l[2] + (r[2] - l[2]) * k + n[2] * out,
  ];
}

/** The faces between two rings of a plan, one a side. */
const facesOf = (low: readonly V3[], high: readonly V3[]): Face[] =>
  low.map((a, i) => {
    const k = (i + 1) % low.length;
    return { a, b: low[k]!, c: high[k]!, d: high[i]! };
  });

// ---------------------------------------------------------------- windows, a face at a time

const BACKS = ['none', 'sheet', 'rows', 'columns', 'cards'] as const;
const PATTERNS = ['plain', 'checker', 'rows', 'columns', 'some', 'half'] as const;

interface Look {
  rows: number;
  /** Panes in a row, or 0 for as many as fit at about `pane` metres each. */
  cols: number;
  pane: number;
  /** Wall left at each side, at the foot and at the head. */
  side: number;
  foot: number;
  head: number;
  /** Between two panes, and between two rows. */
  post: number;
  band: number;
  /** Left clear up the middle. */
  gap: number;
  back: string;
  backSkin: Role;
  out: number;
  /** How far the sheet shows round its panes. */
  rim: number;
  glass: Role;
  second: Role;
  pattern: string;
  piers: string;
  pierOut: number;
  /** Lit all night, as a shop's window is. */
  lit?: boolean;
}

/** The settings every run of windows has. */
const look = {
  rows: count('Rows of windows', 9, 0, 40),
  pane: size('Width of a pane', 3, 0.5, 5),
  side: size('Wall at each side', 0.75, 0, 8, 0.05),
  foot: size('Wall at the foot', 0.5, 0, 12, 0.05),
  head: size('Wall at the head', 0.75, 0, 12, 0.05),
  post: size('Between two panes', 0.35, 0.1, 6, 0.05),
  band: size('Between two rows', 1.1, 0.1, 6, 0.05),
  gap: size('Left clear up the middle', 0, 0, 14),
  back: pick('Behind the panes', BACKS, 'sheet'),
  backSkin: pick('Its colour', SKINS, 'trim'),
  out: size('It stands out', 0.1, 0.1, 0.8, 0.05),
  rim: size('It shows round them', 0.15, 0.05, 1.5, 0.05),
  glass: pick('Glass', PANES, 'glass'),
  second: pick('Other glass', PANES, 'shop_glass'),
  pattern: pick('Pattern', PATTERNS, 'plain'),
  piers: pick('Piers between', NONE_OR_SKIN, 'none'),
  pierOut: size('Piers stand out', 0.4, 0.15, 2, 0.05),
} as const;

/** Every window of a face. `clear` says where one may go: a pane's left and right, foot and head, in metres. */
function glaze(
  m: Maker,
  f: Face,
  o: Look,
  clear: (s0: number, s1: number, y0: number, y1: number, W: number) => boolean = () => true,
): void {
  const H = tall(f);
  const n = looks(f);
  if (H < 0.6 || !o.rows) return;
  const [foot, head] = [Math.min(o.foot, H * 0.3), Math.min(o.head, H * 0.3)];
  const rows = Math.min(o.rows, Math.max(1, Math.floor((H - foot - head) / 1)));
  const pitch = (H - foot - head) / rows;
  const band = Math.min(o.band, pitch * 0.55);
  const at = (s: number, y: number, out: number) => spot(f, H, n, s, y, out);

  /** Where the panes of a row stand at one height. */
  const cut = (y: number, k: number): P2[] => {
    const W = wideAt(f, y, H);
    const gap = k > 1 ? Math.min(o.gap, W * 0.7) : 0;
    const side = Math.min(o.side, W * 0.3);
    if (gap) {
      const half = k / 2;
      const w = (W / 2 - gap / 2 - side - o.post * (half - 1)) / half;
      return Array.from({ length: k }, (_, i): P2 => {
        const s = i < half ? side + i * (w + o.post) : W / 2 + gap / 2 + (i - half) * (w + o.post);
        return [s, s + w];
      });
    }
    const w = (W - 2 * side - o.post * (k - 1)) / k;
    return Array.from({ length: k }, (_, i): P2 => [side + i * (w + o.post), side + i * (w + o.post) + w]);
  };
  const across = (y0: number, y1: number): number => {
    const W = Math.min(wideAt(f, y0, H), wideAt(f, y1, H));
    const gap = Math.min(o.gap, W * 0.7);
    const room = W - 2 * Math.min(o.side, W * 0.3) - gap;
    let k = o.cols || Math.max(1, Math.round((room + o.post) / (o.pane + o.post)));
    k = Math.min(k, Math.max(1, Math.floor((room + o.post) / (0.5 + o.post))));
    if (gap && k % 2) k = k > 1 ? k - 1 : 2;
    return (room - o.post * (k - 1)) / Math.max(1, k) < 0.3 ? 0 : k;
  };

  const sheet = o.back === 'none' ? 0 : Math.max(SHEET, o.out);
  const pane = sheet + PANE;
  const rim = Math.min(o.rim, o.post * 0.5, band * 0.5);
  /** A sheet behind panes: from (l0, r0) at y0 to (l1, r1) at y1. */
  const lay = (l0: number, r0: number, y0: number, l1: number, r1: number, y1: number) => {
    const p = (out: number): V3[] => [
      at(l0 - rim, y0 - rim, out),
      at(r0 + rim, y0 - rim, out),
      at(r1 + rim, y1 + rim, out),
      at(l1 - rim, y1 + rim, out),
    ];
    const [front, wall] = [p(sheet), p(0)];
    m.part('window_sheet', o.backSkin, (t) => quad(t, front[0]!, front[1]!, front[2]!, front[3]!));
    if (sheet > 0.15)
      m.part('sheet_edge', o.backSkin, (t) => {
        for (let i = 0; i < 4; i++) {
          const k = (i + 1) % 4;
          quad(t, wall[i]!, wall[k]!, front[k]!, front[i]!);
        }
      });
  };

  const all: { y0: number; y1: number; low: P2[]; high: P2[]; on: boolean[] }[] = [];
  for (let j = 0; j < rows; j++) {
    const y0 = foot + j * pitch + band / 2;
    const y1 = y0 + pitch - band;
    const k = across(y0, y1);
    if (!k) continue;
    const [low, high] = [cut(y0, k), cut(y1, k)];
    const on = low.map((s, i) =>
      clear(Math.min(s[0], high[i]![0]), Math.max(s[1], high[i]![1]), y0, y1, wideAt(f, y0, H)),
    );
    all.push({ y0, y1, low, high, on });
  }
  if (!all.length) return;

  // What lies behind the panes, in as few pieces as the shape of the windows allows.
  const whole = all.every((r) => r.low.length === all[0]!.low.length && r.on.every(Boolean));
  if (o.back === 'sheet' && whole) {
    const [a, b] = [all[0]!, all[all.length - 1]!];
    const k = a.low.length;
    const spans = o.gap && k > 1 ? [[0, k / 2 - 1], [k / 2, k - 1]] : [[0, k - 1]]; // prettier-ignore
    for (const [i, e] of spans as P2[])
      lay(a.low[i]![0], a.low[e]![1], a.y0, b.high[i]![0], b.high[e]![1], b.y1);
  } else if (o.back === 'columns' && whole)
    for (let i = 0; i < all[0]!.low.length; i++) {
      const [a, b] = [all[0]!, all[all.length - 1]!];
      lay(a.low[i]![0], a.low[i]![1], a.y0, b.high[i]![0], b.high[i]![1], b.y1);
    }
  else if (o.back !== 'none')
    for (const r of all) {
      const single = o.back === 'cards';
      let from = -1;
      for (let i = 0; i <= r.on.length; i++) {
        const middle = o.gap > 0 && i === r.on.length / 2;
        if (from >= 0 && (single || middle || !r.on[i])) {
          lay(r.low[from]![0], r.low[i - 1]![1], r.y0, r.high[from]![0], r.high[i - 1]![1], r.y1);
          from = -1;
        }
        if (from < 0 && r.on[i]) from = i;
      }
    }

  all.forEach((r, j) =>
    r.low.forEach((s, i) => {
      if (!r.on[i]) return;
      const odd = {
        plain: false,
        checker: (i + j) % 2 === 1,
        rows: j % 2 === 1,
        columns: i % 2 === 1,
        some: (i * 5 + j * 7) % 11 < 3,
        half: false,
      }[o.pattern];
      if (o.pattern === 'half' && (i + j) % 2) return;
      const e = r.high[i]!;
      const put = (t: Tris) =>
        quad(t, at(s[0], r.y0, pane), at(s[1], r.y0, pane), at(e[1], r.y1, pane), at(e[0], r.y1, pane));
      if (o.lit) m.part(LAMP, odd ? o.second : o.glass, put);
      else m.in('window', () => m.part('window_glass', odd ? o.second : o.glass, put));
    }),
  );

  if (o.piers === 'none' || !whole) return;
  const [a, b] = [all[0]!, all[all.length - 1]!];
  const W = [wideAt(f, 0, H), wideAt(f, H, H)] as const;
  const k = a.low.length;
  const w = Math.max(0.25, Math.min(0.9, o.post * 0.72));
  const e = Math.max(w / 2, Math.min(o.side / 2, 0.6));
  // One between each two columns, and one at each end; where the middle is left clear, one at its edges.
  const mids: [number, number][] = [[e, e]];
  for (let i = 1; i < k; i++) {
    if (o.gap && i === k / 2) {
      mids.push([a.low[i - 1]![1] + e, b.high[i - 1]![1] + e], [a.low[i]![0] - e, b.high[i]![0] - e]);
      continue;
    }
    mids.push([(a.low[i - 1]![1] + a.low[i]![0]) / 2, (b.high[i - 1]![1] + b.high[i]![0]) / 2]);
  }
  mids.push([W[0] - e, W[1] - e]);
  for (const [lo, hi] of mids) pierOn(m, f, H, n, lo, hi, w, o.pierOut, o.piers as Role);
}

/** Windows as a piece that brings its own walls hangs them. */
const PLAIN: Look = {
  rows: 1,
  cols: 0,
  pane: 2.75,
  side: 0.5,
  foot: 0.4,
  head: 0.4,
  post: 0.3,
  band: 1.1,
  gap: 0,
  back: 'none',
  backSkin: 'trim',
  out: 0.1,
  rim: 0.15,
  glass: 'glass',
  second: 'shop_glass',
  pattern: 'plain',
  piers: 'none',
  pierOut: 0.2,
};

/** An upright strip up the whole of a face, `lo` metres along its foot and `hi` along its head. */
function pierOn(
  m: Maker,
  f: Face,
  H: number,
  n: V3,
  lo: number,
  hi: number,
  w: number,
  out: number,
  skin: Role,
): void {
  const at = (s: number, y: number, o: number) => spot(f, H, n, s, y, o);
  m.part('pier', skin, (t) =>
    quad(t, at(lo - w / 2, 0, out), at(lo + w / 2, 0, out), at(hi + w / 2, H, out), at(hi - w / 2, H, out)),
  );
  const p = (o: number): V3[] => [
    at(lo - w / 2, 0, o),
    at(lo + w / 2, 0, o),
    at(hi + w / 2, H, o),
    at(hi - w / 2, H, o),
  ];
  const [front, wall] = [p(out), p(0)];
  // Its two sides, each too thin for the skyline, and its two ends, small but seen where a tower has a ledge.
  const edge = (i: number) => (t: Tris) =>
    quad(t, wall[i]!, wall[(i + 1) % 4]!, front[(i + 1) % 4]!, front[i]!);
  for (const i of [1, 3]) m.part('pier_edge', skin, edge(i));
  m.stay(() => {
    for (const i of [0, 2]) m.part('pier_end', skin, edge(i));
  });
}

/** A ledge round a plan at one height: its face in one part a side, its underside and top in short lengths. */
function ledge(m: Maker, ring: readonly P2[], y: number, h: number, out: number, skin: Role): void {
  const line = plan(ring);
  const over = offset(line, out);
  const foot = y + h * 0.3;
  line.forEach((a, i) => {
    const k = (i + 1) % line.length;
    const [b, c, d] = [line[k]!, over[k]!, over[i]!];
    m.part('cornice', skin, (t) =>
      quad(t, [d[0], foot, d[1]], [c[0], foot, c[1]], [c[0], y + h, c[1]], [d[0], y + h, d[1]]),
    );
    const n = Math.ceil(hypot(b[0] - a[0], b[1] - a[1]) / 7);
    const at = (p: P2, q: P2, f: number, up: number): V3 => [
      p[0] + (q[0] - p[0]) * f,
      up,
      p[1] + (q[1] - p[1]) * f,
    ];
    for (let j = 0; j < n; j++)
      m.part('cornice_lip', skin, (t) => {
        const [f, g] = [j / n, (j + 1) / n];
        quad(t, at(a, b, f, y), at(a, b, g, y), at(d, c, g, foot), at(d, c, f, foot));
        quad(t, at(d, c, f, y + h), at(d, c, g, y + h), at(a, b, g, y + h), at(a, b, f, y + h));
      });
  });
}

const up3 = (p: readonly P2[], y: number): V3[] => p.map(([x, z]) => [x, y, z] as V3);

/** The walls between rings, without their ends. */
function shell(t: Tris, rings: readonly V3[][]): void {
  for (let j = 0; j + 1 < rings.length; j++)
    for (const f of facesOf(rings[j]!, rings[j + 1]!)) quad(t, f.a, f.b, f.c, f.d);
}

/** The wall a thin thing is stuck to, and the hand's breadth in front of it that the thing lies in. */
function wallBehind(deep = 0.15): Tris {
  const t: Tris = [];
  box(t, -99, 99, -99, 199, -deep, 2);
  return t;
}

/** A block of ground below, and (over `h`) of whatever stands on top: what a run of storeys sits between. */
function between(h: number): Tris {
  const t: Tris = [];
  box(t, -99, 99, -2, 0, -99, 99);
  box(t, -99, 99, h, h + 99, -99, 99);
  return t;
}

const ON = ['all', 'front', 'back', 'sides', 'ends', 'not_front', 'none'] as const;
const looksOn = (n: V3, on: string): boolean => {
  if (on === 'all') return true;
  if (on === 'none') return false;
  const [front, back] = [n[2] < -0.6, n[2] > 0.6];
  if (on === 'front') return front;
  if (on === 'back') return back;
  if (on === 'ends') return front || back;
  if (on === 'sides') return !front && !back;
  return !front;
};

/** How many flats a rounded corner has. */
const flats = (r: number) => (r <= 2.25 ? 2 : r <= 4 ? 3 : 4);

/** A run of a tower's storeys in one piece: walls that may lean in, and every window on them. */
export const officeFloors = piece({
  id: 'off_floors',
  name: 'Office floors',
  shelf: 'walls',
  sits: 'ground',
  params: {
    w: size('Width', 14, 1, 32),
    d: size('Depth', 14, 1, 32),
    h: size('Height', 33, 1, 100),
    corner: pick('Shape', ['square', 'cut', 'round', 'tube'], 'square'),
    which: pick('Which corners', WHICH, 'all'),
    r: size('Corner size', 2, 0.25, 12),
    sides: count('Sides, if a tube', 12, 3, 16),
    inx: size('Narrows across', 0, -6, 16),
    inz: size('Narrows front to back', 0, -6, 16),
    tox: size('Top leans across', 0, -8, 8),
    toz: size('Top leans back', 0, -8, 8),
    ...look,
    cols: count('Panes across the front (0: as fit)', 0, 0, 12),
    colsSide: count('Panes along the sides (0: as fit)', 0, 0, 12),
    corners: yes('Windows on the corners', true),
    lit: yes('Lit all night', false),
    on: pick('Windows on', ON, 'all'),
    skin: pick('Colour', SKINS, 'wall'),
    top: pick('On top', ['none', 'paving', 'grass', 'metal', 'wood', 'roof', 'wall', 'trim', 'accent'], 'paving'), // prettier-ignore
    under: yes('Closed underneath', false),
    lip: size('Ledge at the top', 0, 0, 3, 0.05),
    lipOut: size('Ledge stands out', 0.4, 0.1, 2, 0.05),
    lipSkin: pick('Ledge’s colour', SKINS, 'trim'),
  },
  build(o, m) {
    const foot =
      o.corner === 'tube'
        ? ngon(o.sides, 1).map(([a, b]): P2 => [(a * o.w) / 2, (b * o.d) / 2])
        : o.corner === 'square'
          ? rect(o.w, o.d)
          : softRect(
              o.w,
              o.d,
              Math.min(o.r, o.w * 0.48, o.d * 0.48),
              o.corner === 'cut' ? 1 : flats(o.r),
              o.which as Corners,
            );
    // The top is the foot again, smaller and moved: its sides stay flat.
    const kx = Math.max(0.3, o.w - 2 * o.inx) / o.w;
    const kz = Math.max(0.3, o.d - 2 * o.inz) / o.d;
    const head = foot.map(([x, z]): P2 => [x * kx + o.tox, z * kz + o.toz]);
    const [low, high] = [up3(foot, 0), up3(head, o.h)];
    m.part(wallName(o.skin), o.skin, (t) => {
      const straight = !o.inx && !o.inz && !o.tox && !o.toz;
      if (o.corner === 'square' && straight) {
        const no = [o.top === 'wall' ? null : 'y+', o.under ? null : 'y-'] as const;
        box(
          t,
          -o.w / 2,
          o.w / 2,
          0,
          o.h,
          -o.d / 2,
          o.d / 2,
          no.filter((s) => s !== null),
        );
        return;
      }
      shell(t, [low, high]);
      if (o.under) cap(t, low, [0, -1, 0]);
      if (o.top === 'wall') cap(t, high, [0, 1, 0]);
    });
    if (o.top !== 'none' && o.top !== 'wall')
      m.part(o.top === 'grass' ? 'roof_garden' : 'roof_deck', o.top as Role, (t) => cap(t, high, [0, 1, 0]));
    for (const f of facesOf(low, high)) {
      const n = looks(f);
      if (!looksOn(n, o.on)) continue;
      const flat = Math.max(Math.abs(n[0]), Math.abs(n[2]));
      const slope = hypot(n[0], n[2]) || 1;
      const corner = o.corner !== 'tube' && flat / slope < 0.99;
      if (corner) {
        if (!o.corners) continue;
        const W = Math.min(far(f.a, f.b), far(f.c, f.d));
        if (W < 1) continue;
        glaze(m, f, {
          ...(o as Look),
          cols: Math.max(1, Math.round(W / (o.pane * 1.4))),
          side: Math.min(o.side, o.post / 2 + 0.1, W * 0.14),
          gap: 0,
          piers: 'none',
        });
        continue;
      }
      const side = o.corner !== 'tube' && Math.abs(n[0]) > Math.abs(n[2]);
      glaze(m, f, { ...(o as Look), cols: side ? o.colsSide : o.cols, gap: side ? 0 : o.gap });
    }
    if (o.lip > 0.2) ledge(m, head, o.h - Math.min(o.lip, o.h), Math.min(o.lip, o.h), o.lipOut, o.lipSkin);
  },
  host: (o) => between(o.top === 'none' ? (o.h as number) : 999),
});

/** Windows on a wall that is there already: all of a front, or the part of one that is as wide as it is told. */
export const officeFront = piece({
  id: 'off_front',
  name: 'Wall of windows',
  shelf: 'windows',
  sits: 'wall',
  params: {
    w: size('Width', 12, 1, 32),
    h: size('Height', 30, 1, 100),
    inl: size('Left edge leans in', 0, -8, 16),
    inr: size('Right edge leans in', 0, -8, 16),
    ...look,
    cols: count('Panes across (0: as fit)', 0, 0, 12),
  },
  build(o, m) {
    const x = o.w / 2;
    // Left and right as seen from the road: +x is on the left.
    const l = Math.max(x - o.inl, 0);
    const r = Math.min(-x + o.inr, 0);
    glaze(
      m,
      { a: [x, 0, 0], b: [-x, 0, 0], c: [r, o.h, 0], d: [Math.max(l, r + 0.2), o.h, 0] },
      {
        ...(o as Look),
        rows: Math.max(1, o.rows),
      },
    );
  },
  host: () => wallBehind(),
});

/** A band round a tower of any of the shelf's shapes. */
export const officeLedge = piece({
  id: 'off_ledge',
  name: 'Tower ledge',
  shelf: 'walls',
  sits: 'top',
  params: {
    w: size('Width of the walls', 14, 1, 32),
    d: size('Depth of the walls', 14, 1, 32),
    corner: pick('Shape', ['square', 'cut', 'round', 'tube'], 'square'),
    which: pick('Which corners', WHICH, 'all'),
    r: size('Corner size', 2, 0.25, 12),
    sides: count('Sides, if a tube', 12, 3, 16),
    h: size('Height', 0.75, 0.2, 6, 0.05),
    out: size('Stands out', 0.4, 0.05, 2, 0.05),
    rim: size('Wall over the roof', 0, 0, 3, 0.05),
    skin: pick('Colour', SKINS, 'trim'),
  },
  build(o, m) {
    const ring =
      o.corner === 'tube'
        ? ngon(o.sides, 1).map(([a, b]): P2 => [(a * o.w) / 2, (b * o.d) / 2])
        : o.corner === 'square'
          ? rect(o.w, o.d)
          : softRect(
              o.w,
              o.d,
              Math.min(o.r, o.w * 0.48, o.d * 0.48),
              o.corner === 'cut' ? 1 : flats(o.r),
              o.which as Corners,
            );
    ledge(m, ring, 0, o.h, o.out, o.skin);
    if (o.rim < 0.2) return;
    // A low wall on its outer edge, seen from inside too.
    const line = plan(ring);
    const [outer, inner] = [offset(line, o.out), offset(line, o.out - Math.min(0.5, o.w * 0.2, o.d * 0.2))];
    const [y0, y1] = [o.h, o.h + o.rim];
    outer.forEach((a, i) => {
      const k = (i + 1) % outer.length;
      const [b, c, d] = [outer[k]!, inner[k]!, inner[i]!];
      m.part('parapet', o.skin, (t) => {
        quad(t, [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]);
        quad(t, [a[0], y1, a[1]], [b[0], y1, b[1]], [c[0], y1, c[1]], [d[0], y1, d[1]]);
        quad(t, [c[0], y0, c[1]], [d[0], y0, d[1]], [d[0], y1, d[1]], [c[0], y1, c[1]]);
      });
    });
  },
  host(o) {
    // The walls it goes round, up to the roof at its top.
    const t: Tris = [];
    box(t, -99, 99, -99, o.h as number, -99, 99);
    return t;
  },
});

// ---------------------------------------------------------------- crowns: what a tower is known by

/** A top that leans back, with one long bright screen on the slope. */
export const rakedTop = piece({
  id: 'off_raked_top',
  name: 'Leaning screen',
  shelf: 'roofs',
  sits: 'top',
  params: {
    w: size('Width', 14, 3, 24),
    d: size('Depth', 12, 3, 24),
    h: size('Height', 8, 2, 20),
    lean: size('Leans back', 3, 0.5, 12),
    foot: size('Upright foot', 0.75, 0, 4),
    panes: count('Panes', 3, 1, 8),
    skin: pick('Colour', SKINS, 'wall'),
    edge: pick('Screen’s edge', SKINS, 'trim'),
    top: pick('On top', ['paving', 'grass', 'metal', 'trim'], 'paving'),
  },
  build(o, m) {
    const [x, z] = [o.w / 2, o.d / 2];
    const lean = Math.min(o.lean, o.d - 1);
    const foot = Math.min(o.foot, o.h * 0.5);
    const line: P2[] = [
      [-z, 0],
      [-z, foot],
      [-z + lean, o.h],
      [z, o.h],
      [z, 0],
    ];
    m.part(wallName(o.skin), o.skin, (t) =>
      prismX(t, foot ? line : [line[0]!, ...line.slice(2)], -x, x, {
        skip: ([, a], [, b]) => (a === 0 && b === 0) || (a === o.h && b === o.h),
      }),
    );
    m.part('roof_deck', o.top, (t) =>
      quad(t, [-x, o.h, z], [x, o.h, z], [x, o.h, -z + lean], [-x, o.h, -z + lean]),
    );
    const f: Face = {
      a: [x, foot, -z],
      b: [-x, foot, -z],
      c: [-x, o.h, -z + lean],
      d: [x, o.h, -z + lean],
    };
    const [H, n] = [tall(f), looks(f)];
    const at = (s: number, y: number, out: number) => spot(f, H, n, s, y, out);
    const e = Math.min(0.9, o.w * 0.1, H * 0.12);
    m.part('screen_edge', o.edge, (t) =>
      quad(
        t,
        at(e * 0.5, e * 0.5, SHEET),
        at(o.w - e * 0.5, e * 0.5, SHEET),
        at(o.w - e * 0.5, H - e * 0.5, SHEET),
        at(e * 0.5, H - e * 0.5, SHEET),
      ),
    );
    const w = (o.w - 2 * e - 0.12 * (o.panes - 1)) / o.panes;
    for (let i = 0; i < o.panes; i++) {
      const s = e + i * (w + 0.12);
      m.part(LAMP, 'shop_glass', (t) =>
        quad(
          t,
          at(s, e, SHEET + PANE),
          at(s + w, e, SHEET + PANE),
          at(s + w, H - e, SHEET + PANE),
          at(s, H - e, SHEET + PANE),
        ),
      );
    }
  },
});

/** A five-pointed star, or another plain shape, its middle at (0, `y`). */
function badge(shape: string, r: number, y: number): P2[] {
  if (shape === 'star')
    return Array.from({ length: 10 }, (_, i): P2 => {
      const [c, s] = cosSin(1 + (i * 4) / 10);
      const k = i % 2 ? 0.46 : 1;
      return [c * k * r, s * k * r + y];
    });
  if (shape === 'heart')
    return [
      [0, -0.95],
      [0.78, -0.12],
      [0.95, 0.38],
      [0.62, 0.78],
      [0.22, 0.72],
      [0, 0.42],
      [-0.22, 0.72],
      [-0.62, 0.78],
      [-0.95, 0.38],
      [-0.78, -0.12],
    ].map(([a, b]): P2 => [a! * r, b! * r + y]);
  if (shape === 'diamond')
    return [
      [0, y - r],
      [r * 0.8, y],
      [0, y + r],
      [-r * 0.8, y],
    ];
  return ngon(12, r).map(([a, b]): P2 => [a, b + y]);
}
const BADGES = ['star', 'heart', 'diamond', 'round'] as const;

/** A plain shape on a scaffold over the roof, lit from inside at night. */
export const roofSign = piece({
  id: 'off_roof_sign',
  name: 'Lit sign on the roof',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    r: size('Size', 4, 1, 9),
    legs: size('Legs', 2.5, 0.5, 10),
    shape: pick('Shape', BADGES, 'star'),
    skin: pick('Colour', SKINS, 'sign'),
    leg: pick('Legs’ colour', SKINS, 'metal'),
  },
  build(o, m) {
    const y = o.legs + o.r * 0.95;
    const line = badge(o.shape, o.r, y);
    const thick = Math.min(0.45, o.r * 0.18);
    m.part('sign', o.skin, (t) => prismZ(t, line, -thick, thick));
    // Lit on both sides, the edge left as a rim.
    const glow = badge(o.shape, o.r * 0.74, y);
    for (const s of [-1, 1])
      m.part(LAMP, 'shop_glass', (t) =>
        cap(
          t,
          glow.map(([a, b]) => [a, b, s * (thick + PANE)] as V3),
          [0, 0, s],
        ),
      );
    // Two uprights behind it with rails across, and a strut back to the roof from each.
    const x = o.r * 0.5;
    const top = o.legs + o.r * 0.9;
    for (const s of [-1, 1]) {
      m.part('sign_leg', o.leg, (t) => box(t, s * x - 0.2, s * x + 0.2, 0, top, thick, thick + 0.4, ['y-']));
      m.part('sign_strut', o.leg, (t) =>
        prismX(
          t,
          [
            [thick + 0.4, top * 0.62],
            [thick + 0.4, top * 0.8],
            [thick + 0.4 + top * 0.55, 0],
            [thick + 0.1 + top * 0.45, 0],
          ],
          s * x - 0.15,
          s * x + 0.15,
          { skip: ([, a], [, b]) => a === 0 && b === 0 },
        ),
      );
    }
    for (const k of [0.32, 0.72])
      m.part('sign_rail', o.leg, (t) =>
        box(t, -x * 1.5, x * 1.5, o.legs * k, o.legs * k + 0.3, thick + 0.05, thick + 0.35),
      );
  },
});

/** Loose blocks on a roof, some stacked, some missing, as if the top of a chequered board had come apart. */
export const brokenTop = piece({
  id: 'off_broken_top',
  name: 'Loose blocks',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    w: size('Width of the roof', 16, 4, 24),
    d: size('Depth of the roof', 16, 4, 24),
    n: count('Blocks across', 4, 2, 6),
    h: size('Height of one', 3.75, 1, 8),
    a: pick('One colour', SKINS, 'wall_alt'),
    b: pick('The other', SKINS, 'wall'),
  },
  build(o, m) {
    const [w, d] = [o.w / o.n, o.d / o.n];
    // How many stand on each square, always the same way.
    const up = [
      [2, 0, 1, 0, 2, 1],
      [0, 1, 0, 0, 0, 0],
      [1, 0, 0, 1, 0, 2],
      [0, 0, 1, 3, 0, 1],
      [1, 0, 0, 0, 1, 0],
      [2, 0, 1, 0, 0, 1],
    ];
    for (let j = 0; j < o.n; j++)
      for (let i = 0; i < o.n; i++)
        for (let k = 0; k < up[j]![i]!; k++) {
          const [x, z] = [-o.w / 2 + i * w, -o.d / 2 + j * d];
          const last = k + 1 === up[j]![i];
          m.part('roof_block', (i + j + k) % 2 ? o.a : o.b, (t) =>
            box(t, x, x + w, k * o.h, (k + 1) * o.h, z, z + d, last ? ['y-'] : ['y-', 'y+']),
          );
        }
  },
});

/** A round lid lying on a slope, its middle at `at`, looking along `n`. */
function lid(t: Tris, at: V3, n: V3, r: number, thick: number, sides: number): void {
  const l = hypot(n[0], n[1], n[2]) || 1;
  const w: V3 = [n[0] / l, n[1] / l, n[2] / l];
  const h: V3 = Math.abs(w[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const cross = (p: V3, q: V3): V3 => [
    p[1] * q[2] - p[2] * q[1],
    p[2] * q[0] - p[0] * q[2],
    p[0] * q[1] - p[1] * q[0],
  ];
  const a = cross(h, w);
  const la = hypot(...a);
  const u: V3 = [a[0] / la, a[1] / la, a[2] / la];
  const v = cross(w, u);
  const ring = (R: number, o: number): V3[] =>
    Array.from({ length: sides }, (_, i): V3 => {
      const [c, s] = cosSin(((i + 0.5) * 4) / sides);
      return [0, 1, 2].map((k) => at[k]! + u[k]! * c * R + v[k]! * s * R + w[k]! * o) as V3;
    });
  const [foot, top] = [ring(r, 0), ring(r * 0.92, thick)];
  for (const f of facesOf(foot, top)) quad(t, f.a, f.b, f.c, f.d);
  cap(t, top, w);
}

/** The folded top of a carton: two slopes, tucked-in ends, the flat seam along the ridge, and a round lid. */
export const cartonTop = piece({
  id: 'off_carton_top',
  name: 'Carton top',
  shelf: 'roofs',
  sits: 'top',
  params: {
    w: size('Width', 13, 3, 24),
    d: size('Depth', 13, 3, 24),
    rise: size('Rise', 8, 2, 16),
    seam: size('Seam', 2, 0.5, 5),
    lid: size('Lid', 1.5, 0.5, 4),
    skin: pick('Slopes', SKINS, 'awning'),
    ends: pick('Ends', SKINS, 'wall'),
    top: pick('Lid’s colour', SKINS, 'trim'),
  },
  build(o, m) {
    const [x, z] = [o.w / 2, o.d / 2];
    const k = 0.35;
    const tuck = Math.min(x * 0.5, o.rise * 0.35);
    // The slopes run the whole width; the ends fold in under them, to a crease.
    m.part('roof_slope', o.skin, (t) => {
      quad(t, [x, 0, -z], [-x, 0, -z], [-x, o.rise, -k], [x, o.rise, -k]);
      quad(t, [-x, 0, z], [x, 0, z], [x, o.rise, k], [-x, o.rise, k]);
    });
    m.part('gable', o.ends, (t) => {
      for (const s of [-1, 1]) {
        const [a, b, c]: V3[] = [
          [s * x, 0, -z],
          [s * x, 0, z],
          [s * (x - tuck), o.rise * 0.72, 0],
        ];
        const [d, e]: V3[] = [
          [s * x, o.rise, -k],
          [s * x, o.rise, k],
        ];
        const face = (p: V3, q: V3, r: V3) => (s > 0 ? tri(t, p, r, q) : tri(t, p, q, r));
        face(a!, b!, c!);
        face(a!, c!, d!);
        face(c!, b!, e!);
        face(d!, c!, e!);
      }
    });
    m.part('seam', o.ends, (t) => box(t, -x, x, o.rise, o.rise + o.seam, -k, k, ['y-']));
    m.part('lid', o.top, (t) => {
      const n: V3 = [0, z - k, -o.rise];
      const r = Math.min(o.lid, z * 0.5, x * 0.7);
      lid(t, [0, o.rise * 0.45, -z + (z - k) * 0.45], n, r, r * 0.6, 10);
    });
  },
});

/** An olive on a cocktail stick. */
export const olive = piece({
  id: 'off_olive',
  name: 'Olive on a stick',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    h: size('Stick', 11, 2, 20),
    r: size('Olive', 2, 0.5, 5),
    y: size('Olive’s height', 4, 0, 14),
    skin: pick('Olive’s colour', [...SKINS, 'hedge'], 'hedge'),
    stick: pick('Stick’s colour', SKINS, 'wood'),
  },
  build(o, m) {
    const c = Math.min(Math.max(o.y, o.r * 0.6), Math.max(o.r * 0.6, o.h - o.r));
    m.part('stick', o.stick, (t) =>
      lathe(
        t,
        [
          [0.32, 0],
          [0.32, Math.max(o.h, c + o.r * 1.2) - 0.8],
          [0, Math.max(o.h, c + o.r * 1.2)],
        ],
        6,
      ),
    );
    m.part('olive', o.skin, (t) =>
      lathe(
        t,
        [-1, -0.62, 0, 0.62, 1].map((k): P2 => {
          const w = Math.sqrt(Math.max(0, 1 - k * k));
          return [w * o.r * 0.92, c + k * o.r * 1.15];
        }),
        8,
      ),
    );
    m.part('pimento', 'accent', (t) =>
      lathe(
        t,
        [
          [o.r * 0.42, c + o.r * 0.95],
          [o.r * 0.3, c + o.r * 1.3],
          [0, c + o.r * 1.3],
        ],
        8,
      ),
    );
  },
  host(o) {
    const t: Tris = [];
    box(t, -99, 99, -2, 0, -99, 99);
    // The olive the little red cap is pushed into.
    const [r, h] = [o.r as number, o.h as number];
    const c = Math.min(Math.max(o.y as number, r * 0.6), Math.max(r * 0.6, h - r));
    box(t, -r * 0.5, r * 0.5, c, c + r * 0.98, -r * 0.5, r * 0.5);
    return t;
  },
});

/** What is in a sandwich, as a storey of its own: crinkled lettuce, a floor of windows, tomato, a slice of cheese. */
export const filling = piece({
  id: 'off_filling',
  name: 'Sandwich filling',
  shelf: 'walls',
  sits: 'ground',
  params: {
    w: size('Width of the bread', 13, 4, 24),
    d: size('Depth of the bread', 15, 4, 24),
    h: size('Height', 4, 2.5, 8),
    leaf: pick('Leaves', [...SKINS, 'hedge'], 'hedge'),
    red: pick('Slices', SKINS, 'accent'),
    cheese: pick('Cheese', SKINS, 'sign'),
  },
  build(o, m) {
    const [x, z] = [o.w / 2, o.d / 2];
    const leafY = o.h * 0.2;
    // The leaf: its edge in and out, up and down.
    const line = plan([
      [-x, -z],
      [x, -z],
      [x, z],
      [-x, z],
    ]);
    const edge: { p: P2; y: number }[] = [];
    line.forEach((a, i) => {
      const b = line[(i + 1) % 4]!;
      const l = hypot(b[0] - a[0], b[1] - a[1]);
      const n = Math.max(2, Math.round(l / 2.6));
      const out: P2 = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
      for (let k = 0; k < n; k++) {
        const f = k / n;
        const g = k ? (k % 2 ? 0.95 : 0.35) : 0.5;
        const c: P2 = k ? out : [Math.sign(a[0]) * 0.75, Math.sign(a[1]) * 0.75];
        edge.push({
          p: [a[0] + (b[0] - a[0]) * f + c[0] * g, a[1] + (b[1] - a[1]) * f + c[1] * g],
          y: k % 2 ? -leafY * 0.45 : 0.1,
        });
      }
    });
    m.part('lettuce', o.leaf as Role, (t) => {
      const at = (k: number, top: boolean): V3 => {
        const e = edge[k % edge.length]!;
        return [e.p[0], (top ? leafY : 0) + Math.max(e.y, -leafY * 0.4), e.p[1]];
      };
      for (let k = 0; k < edge.length; k++) {
        quad(t, at(k, false), at(k + 1, false), at(k + 1, true), at(k, true));
        // Its top and its underside, in to the bread.
        const inn = (q: number, y: number): V3 => {
          const [a, b] = edge[q % edge.length]!.p;
          return [Math.sign(a) * Math.min(Math.abs(a), x - 0.9), y, Math.sign(b) * Math.min(Math.abs(b), z - 0.9)]; // prettier-ignore
        };
        quad(t, at(k, true), at(k + 1, true), inn(k + 1, leafY), inn(k, leafY));
        quad(t, inn(k, 0), inn(k + 1, 0), at(k + 1, false), at(k, false));
      }
    });
    const [a, b] = [x - 0.75, z - 0.75];
    const [y0, y1] = [leafY * 0.8, o.h * 0.66];
    m.part('wall', 'trim', (t) => box(t, -a, a, 0, o.h, -b, b, ['y-', 'y+']));
    for (const [w, turn, back] of [
      [o.w, 0, b],
      [o.w, 4, b],
      [o.d, 2, a],
      [o.d, 6, a],
    ] as const)
      m.at({ at: turn === 0 ? [0, y0, -back] : turn === 4 ? [0, y0, back] : turn === 2 ? [-back, y0, 0] : [back, y0, 0], turn }, () => {
        const room = w - 1.5;
        glaze(
          m,
          {
            a: [room / 2, 0, 0],
            b: [-room / 2, 0, 0],
            c: [-room / 2, y1 - y0, 0],
            d: [room / 2, y1 - y0, 0],
          },
          {
            rows: 1,
            cols: 0,
            pane: 2.75,
            side: 0.2,
            foot: 0,
            head: 0,
            post: 0.3,
            band: 0.1,
            gap: 0,
            back: 'none',
            backSkin: 'trim',
            out: 0.1,
            rim: 0.15,
            glass: 'glass',
            second: 'glass',
            pattern: 'plain',
            piers: 'none',
            pierOut: 0.2,
          },
        );
      }); // prettier-ignore
    m.part('tomato', o.red, (t) => box(t, -x - 0.35, x + 0.35, o.h * 0.68, o.h * 0.84, -z - 0.35, z + 0.35));
    m.part('cheese', o.cheese, (t) => box(t, -x - 0.15, x + 0.15, o.h * 0.84, o.h, -z - 0.15, z + 0.15));
    // A corner of the slice hanging down each side.
    for (const [w, turn, back] of [
      [o.w, 0, z],
      [o.w, 4, z],
      [o.d, 2, x],
      [o.d, 6, x],
    ] as const)
      m.at({ at: turn === 0 ? [0, 0, -back] : turn === 4 ? [0, 0, back] : turn === 2 ? [-back, 0, 0] : [back, 0, 0], turn }, () =>
        m.part('cheese_corner', o.cheese, (t) =>
          prismZ(
            t,
            [
              [w * 0.34, o.h * 0.97],
              [-w * 0.34, o.h * 0.97],
              [w * 0.04, o.h * 0.36],
            ],
            -0.55,
            -0.38,
          ),
        ),
      ); // prettier-ignore
  },
  host: (o) => between(o.h as number),
});

/** A great wheel on two legs, its cars hanging level, bulbs round its rim. */
export const greatWheel = piece({
  id: 'off_great_wheel',
  name: 'Great wheel',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    r: size('Radius', 10, 3, 16),
    gap: size('Clear of the roof', 1.5, 1, 6),
    wide: size('Width of the rim', 1.25, 0.5, 4),
    cars: count('Cars', 12, 6, 16),
    skin: pick('Rim', SKINS, 'trim'),
    leg: pick('Legs', SKINS, 'metal'),
    a: pick('Cars', SKINS, 'awning'),
    b: pick('Every other car', SKINS, 'sign'),
  },
  build(o, m) {
    const hub = o.r + o.gap + 1.2;
    const w = o.wide / 2;
    const n = 16;
    const ring = (R: number, z: number): V3[] =>
      Array.from({ length: n }, (_, i): V3 => {
        const [c, s] = cosSin(((i + 0.5) * 4) / n);
        return [c * R, hub + s * R, z];
      });
    const thick = Math.max(0.5, o.r * 0.085);
    const [of, ob, nf, nb] = [ring(o.r, -w), ring(o.r, w), ring(o.r - thick, -w), ring(o.r - thick, w)];
    m.part('wheel_rim', o.skin, (t) => {
      for (let i = 0; i < n; i++) {
        const k = (i + 1) % n;
        quad(t, ob[i]!, of[i]!, of[k]!, ob[k]!);
        quad(t, nf[i]!, nb[i]!, nb[k]!, nf[k]!);
        quad(t, of[i]!, nf[i]!, nf[k]!, of[k]!);
        quad(t, nb[i]!, ob[i]!, ob[k]!, nb[k]!);
      }
    });
    // Spokes: flat bars from the hub, each seen from both sides.
    for (let i = 0; i < 8; i++) {
      const [c, s] = cosSin(((i + 0.5) * 4) / 8);
      const [px, py] = [-s * 0.16, c * 0.16];
      const R = o.r - thick * 0.5;
      const line: P2[] = [
        [c * 0.5 + px, hub + s * 0.5 + py],
        [c * 0.5 - px, hub + s * 0.5 - py],
        [c * R - px, hub + s * R - py],
        [c * R + px, hub + s * R + py],
      ];
      m.part('spoke', o.skin, (t) => prismZ(t, line, -0.12, 0.12));
    }
    m.part('hub', o.a, (t) => {
      lid(t, [0, hub, 0], [0, 0, -1], o.r * 0.13, w + 0.9, 8);
      lid(t, [0, hub, 0], [0, 0, 1], o.r * 0.13, w + 0.9, 8);
    });
    for (const s of [-1, 1]) {
      const z = s * (w + 0.55);
      for (const e of [-1, 1])
        m.part('wheel_leg', o.leg, (t) =>
          prismZ(
            t,
            [
              [e * o.r * 0.5 - 0.35, 0],
              [e * o.r * 0.5 + 0.35, 0],
              [0.35, hub],
              [-0.35, hub],
            ],
            z - 0.3,
            z + 0.3,
            { skip: (a, b) => a[1] === 0 && b[1] === 0 },
          ),
        );
      // A strip of light to each flat of the rim.
      for (let i = 0; i < n; i++) {
        const [c, q] = cosSin((i * 4) / n);
        const R = o.r * cos(Math.PI / n) - thick * 0.5;
        const [e, l] = [thick * 0.28, R * tan(Math.PI / n) * 0.62];
        const at = (a: number, b: number): V3 => [
          c * (R + a * e) - q * b * l,
          hub + q * (R + a * e) + c * b * l,
          s * (w + PANE),
        ];
        m.stay(() =>
          m.part(LAMP, 'shop_glass', (t) => cap(t, [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)], [0, 0, s])),
        );
      }
    }
    // The cars hang from the rim, always level.
    const c2 = Math.min(1.1, o.r * 0.13);
    for (let i = 0; i < o.cars; i++) {
      const [c, s] = cosSin((i * 4) / o.cars);
      const [x, y] = [c * o.r, hub + s * o.r];
      const ring4 = (k: number, h: number): V3[] => up3(rect(c2 * 2 * k, c2 * 2 * k), y + h).map(([a, b, z]) => [a + x, b, z]); // prettier-ignore
      m.part('car', i % 2 ? o.b : o.a, (t) => {
        const [p, q] = [ring4(0.8, -c2 * 1.7), ring4(1, -c2 * 0.55)];
        shell(t, [p, q]);
        cap(t, p, [0, -1, 0]);
        cap(t, q, [0, 1, 0]);
      });
      m.part('car_roof', 'trim', (t) => {
        const [p, q] = [ring4(1.1, 0), ring4(0.3, c2 * 0.5)];
        shell(t, [p, q]);
        cap(t, p, [0, -1, 0]);
        cap(t, q, [0, 1, 0]);
      });
      m.part('car_post', 'trim', (t) => {
        for (const e of [-1, 1])
          box(t, x + e * c2 * 0.75 - 0.08, x + e * c2 * 0.75 + 0.08, y - c2 * 0.55, y, -0.08, 0.08, ['y-', 'y+']); // prettier-ignore
      });
    }
  },
  host(o) {
    const t: Tris = [];
    box(t, -99, 99, -2, 0, -99, 99);
    // The hub, where the legs meet and the spokes start.
    const hub = (o.r as number) + (o.gap as number) + 1.2;
    const r = (o.r as number) * 0.1;
    box(t, -r, r, hub - r, hub + r, -(o.wide as number) / 2 - 0.8, (o.wide as number) / 2 + 0.8);
    return t;
  },
});

/** A mast in sections, red and white in turn, narrowing to a lamp at its tip. */
export const radioMast = piece({
  id: 'off_radio_mast',
  name: 'Radio mast',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    h: size('Height', 50, 6, 70),
    w: size('Width at the foot', 6, 1.5, 12),
    tip: size('Width at the tip', 1.25, 0.5, 6),
    n: count('Sections', 5, 1, 9),
    a: pick('One colour', SKINS, 'accent'),
    b: pick('The other', SKINS, 'trim'),
  },
  build(o, m) {
    const at = (y: number) => (o.w + (Math.min(o.tip, o.w) - o.w) * (y / o.h)) / 2;
    const step = o.h / o.n;
    const bar = (y: number) => Math.max(0.18, Math.min(0.42, at(y) * 0.17));
    for (let k = 0; k < o.n; k++) {
      const [y0, y1] = [k * step, (k + 1) * step];
      const [r0, r1, b0, b1] = [at(y0), at(y1), bar(y0), bar(y1)];
      const skin = k % 2 ? o.b : o.a;
      // The four legs and a flat frame at the top, one part, so the skyline keeps the mast.
      m.part('mast', skin, (t) => {
        for (const sx of [-1, 1])
          for (const sz of [-1, 1]) {
            const leg = (r: number, b: number, y: number): V3[] =>
              up3(rect(b * 2, b * 2), y).map(([x, h, z]) => [x + sx * (r - b), h, z + sz * (r - b)]);
            shell(t, [leg(r0, b0, y0), leg(r1, b1, y1)]);
          }
        const e = b1 * 1.4;
        shell(t, [up3(rect(r1 * 2, r1 * 2), y1 - e), up3(rect(r1 * 2, r1 * 2), y1)]);
        cap(t, up3(rect(r1 * 2, r1 * 2), y1), [0, 1, 0]);
        cap(t, up3(rect(r1 * 2, r1 * 2), y1 - e), [0, -1, 0]);
      });
      // A brace across each side, the other way each time.
      for (let s = 0; s < 4; s++)
        m.part('mast_brace', skin, (t) => {
          const flip = (k + s) % 2 ? -1 : 1;
          const [c, q] = cosSin(s);
          const w = b0 * 0.7;
          // Flat, seen from both sides: the same outline twice.
          const p: [number, number, number][] = [
            [-flip * (r0 - b0), y0, r0],
            [-flip * (r0 - b0) + flip * w * 2, y0, r0],
            [flip * (r1 - b1), y1 - b1, r1],
            [flip * (r1 - b1) - flip * w * 2, y1 - b1, r1],
          ];
          const line = (z: number) =>
            p.map(([a, y, r]): V3 => [a * c + (r - z) * q, y, -a * q + (r - z) * c]);
          cap(t, line(0.1), [q, 0, c]);
          cap(t, line(0.12), [-q, 0, -c]);
        });
    }
    const y = o.h;
    m.part('mast_tip', o.a, (t) =>
      lathe(
        t,
        [
          [0.35, y],
          [0.3, y + 3],
          [0.75, y + 3.4],
          [0.75, y + 4.2],
          [0, y + 4.8],
        ],
        6,
      ),
    );
  },
});

/** A round dish on an arm, looking out and a little up. */
export const dish = piece({
  id: 'off_dish',
  name: 'Dish',
  shelf: 'rooftop',
  sits: 'wall',
  params: {
    r: size('Radius', 3, 0.75, 8),
    arm: size('Arm', 1.5, 0.5, 6),
    up: size('Looks up', 0.5, 0, 2),
    skin: pick('Colour', SKINS, 'trim'),
    back: pick('Back’s colour', SKINS, 'metal'),
  },
  build(o, m) {
    const n: V3 = [0, o.up, -1];
    const l = hypot(...n);
    const w: V3 = [0, n[1] / l, n[2] / l];
    const u: V3 = [-1, 0, 0];
    const v: V3 = [0, -w[2], w[1]];
    const at = (r: number, a: number, out: number): V3 => {
      const [c, s] = cosSin(a);
      return [0, 1, 2].map((k) => (k === 2 ? -o.arm : 0) + u[k]! * c * r + v[k]! * s * r + w[k]! * out) as V3;
    };
    const N = 10;
    const ring = (r: number, out: number) => Array.from({ length: N }, (_, i) => at(r, (i * 4) / N, out));
    const deep = o.r * 0.42;
    // The bowl from in front and its back, meeting in a thin edge.
    const [rim, mid] = [ring(o.r, deep), ring(o.r * 0.55, deep * 0.3)];
    m.part('dish', o.skin, (t) => {
      for (const f of facesOf(rim, mid)) quad(t, f.a, f.b, f.c, f.d);
      cap(t, mid, w);
      const tip = at(0, 0, -deep * 0.7 - 0.1);
      rim.forEach((a, i) => tri(t, rim[(i + 1) % N]!, a, tip));
    });
    m.part('dish_horn', o.back, (t) => {
      const four = (out: number) => [0, 1, 2, 3].map((k) => at(o.r * 0.09 + 0.05, k, out));
      const [p, q] = [four(deep * 0.3), four(deep * 1.5)];
      for (const f of facesOf(p, q)) quad(t, f.a, f.b, f.c, f.d);
      cap(t, q, w);
    });
    m.part('dish_arm', o.back, (t) => {
      const s = Math.min(0.4, o.r * 0.2);
      box(t, -s, s, -s, s, -o.arm - 0.05, 0, ['z+']);
    });
  },
  host(o) {
    const t: Tris = [];
    box(t, -99, 99, -99, 199, 0, 2);
    // The bowl the horn stands in.
    const r = (o.r as number) * 0.35;
    box(t, -r, r, -r, r, -(o.arm as number) - r, 0);
    return t;
  },
});

/** Marks up the edge of a front, as on a ruler: short ones, and a long one every few. */
export const ticks = piece({
  id: 'off_ticks',
  name: 'Ruler’s marks',
  shelf: 'walls',
  sits: 'wall',
  params: {
    h: size('Height', 80, 4, 100),
    n: count('Marks', 24, 3, 60),
    short: size('Short ones', 1.5, 0.5, 6),
    long: size('Long ones', 3, 0.5, 10),
    every: count('A long one every …', 5, 2, 10),
    wide: size('Width of a mark', 0.4, 0.15, 1, 0.05),
    skin: pick('Colour', SKINS, 'accent'),
  },
  build(o, m) {
    const step = o.h / o.n;
    const w = Math.min(o.wide, step * 0.5) / 2;
    // From the piece's left (seen from the road) inward.
    m.part('mark', o.skin, (t) => {
      for (let k = 0; k <= o.n; k++) {
        const l = k % o.every ? o.short : o.long;
        const y = Math.min(o.h - w, Math.max(w, k * step));
        quad(t, [0, y - w, -SHEET], [-l, y - w, -SHEET], [-l, y + w, -SHEET], [0, y + w, -SHEET]);
      }
    });
  },
  host: () => wallBehind(),
});

/** Paper tape round a parcel both ways, over its lid and down its sides. */
export const tape = piece({
  id: 'off_tape',
  name: 'Parcel tape',
  shelf: 'walls',
  sits: 'top',
  params: {
    w: size('Width of the box', 12, 2, 24),
    d: size('Depth of the box', 12, 2, 24),
    h: size('Height of the box', 18, 1, 40),
    wide: size('Tape', 1, 0.25, 3),
    down: size('Down the sides', 18, 0.5, 40),
    skin: pick('Colour', SKINS, 'accent'),
  },
  build(o, m) {
    const [x, z, k, e] = [o.w / 2, o.d / 2, Math.min(o.wide, o.w * 0.8, o.d * 0.8) / 2, 0.14];
    const y = -Math.min(o.down, o.h);
    const whole = o.down >= o.h ? (['y-'] as const) : [];
    // It is stuck on at the top (its zero): the runs hang down from there.
    m.part('tape', o.skin, (t) => {
      box(t, -k, k, 0, e, -z - e, z + e, ['y-']);
      box(t, -k, k, y, 0, -z - e, -z, ['z+', 'y+', ...whole]);
      box(t, -k, k, y, 0, z, z + e, ['z-', 'y+', ...whole]);
    });
    m.part('tape', o.skin, (t) => {
      box(t, -x - e, x + e, 0, e + 0.03, -k, k, ['y-']);
      box(t, -x - e, -x, y, 0, -k, k, ['x+', 'y+', ...whole]);
      box(t, x, x + e, y, 0, -k, k, ['x-', 'y+', ...whole]);
    });
  },
  host(o) {
    const t: Tris = [];
    const [x, z, h] = [(o.w as number) / 2, (o.d as number) / 2, o.h as number];
    box(t, -x, x, -h, 0.01, -z, z);
    box(t, -99, 99, -h - 2, -h, -99, 99);
    // The two runs cross, and each lies on the box it hangs from.
    box(t, -x - 0.2, x + 0.2, -0.02, 0.02, -z - 0.2, z + 0.2);
    return t;
  },
});

/** The outline of a jigsaw's knob: a neck, then a round head. Its foot is at 0, its middle `r` × 1.3 up. */
function knobLine(r: number): P2[] {
  const c = r * 1.25;
  const out: P2[] = [[r * 0.55, 0]];
  const N = 9;
  for (let i = 0; i <= N; i++) {
    // From low on the right, over the top, to low on the left.
    const [a, b] = cosSin(-0.62 + (3.24 * i) / N);
    out.push([a * r, c + b * r]);
  }
  out.push([-r * 0.55, 0]);
  return out;
}

/** A jigsaw piece's knob: standing on a roof, out of a side, or laid flat on a front. */
export const jigsawKnob = piece({
  id: 'off_jigsaw_knob',
  name: 'Jigsaw knob',
  shelf: 'walls',
  sits: 'wall',
  params: {
    r: size('Radius', 2.5, 0.5, 6),
    d: size('Thickness', 12, 0.25, 24),
    way: pick('Which way', ['up', 'out', 'flat'], 'flat'),
    skin: pick('Colour', SKINS, 'wall_alt'),
  },
  build(o, m) {
    const line = knobLine(o.r);
    const name = o.way === 'flat' ? 'jigsaw_panel' : wallName(o.skin);
    m.part(name, o.skin, (t) => {
      if (o.way === 'flat')
        return prismZ(t, line, -0.2, 0, { open: 'end', skip: (a, b) => a[1] === 0 && b[1] === 0 });
      if (o.way === 'up')
        return prismZ(t, line, -o.d / 2, o.d / 2, { skip: (a, b) => a[1] === 0 && b[1] === 0 });
      // Out of a wall: the knob lies on its side.
      const ring = (x: number): V3[] => line.map(([a, b]) => [x, a, -b] as V3);
      const [p, q] = [ring(-o.d / 2), ring(o.d / 2)];
      for (let i = 0; i + 1 < line.length; i++) quad(t, q[i]!, q[i + 1]!, p[i + 1]!, p[i]!);
      cap(t, p, [-1, 0, 0]);
      cap(t, q, [1, 0, 0]);
    });
  },
  host(o) {
    const t: Tris = [];
    box(t, -99, 99, -99, o.way === 'up' ? 0 : 199, o.way === 'up' ? -99 : 0, 99);
    if (o.way === 'flat') box(t, -99, 99, -99, 0, -99, 99);
    return t;
  },
});

/** The points of a round-headed outline, from the right springing over the top to the left. */
function archOver(w: number, y: number, rise: number, n: number): P2[] {
  return Array.from({ length: n + 1 }, (_, i): P2 => {
    const [c, s] = cosSin((i * 2) / n);
    return [(c * w) / 2, y + s * rise];
  });
}

/** A block with a round top, like an old wireless set: its curve is roof, its face is edged all round. */
export const roundHead = piece({
  id: 'off_round_head',
  name: 'Round-topped block',
  shelf: 'walls',
  sits: 'ground',
  params: {
    w: size('Width', 14, 4, 24),
    d: size('Depth', 14, 3, 24),
    h: size('Height to the curve', 28, 1, 80),
    rise: size('Curve', 7, 1, 12),
    n: count('Flats', 8, 4, 12),
    edge: size('Edge', 0.75, 0.25, 2),
    out: size('Edge stands out', 0.5, 0.1, 1.5, 0.05),
    skin: pick('Colour', SKINS, 'wall'),
    trim: pick('Edge’s colour', SKINS, 'trim'),
    roof: pick('Roof’s colour', SKINS, 'roof'),
  },
  build(o, m) {
    const arc = archOver(o.w, o.h, o.rise, o.n);
    const [x, z] = [o.w / 2, o.d / 2];
    const line: P2[] = [[-x, 0], [x, 0], ...arc];
    m.part(wallName(o.skin), o.skin, (t) =>
      prismZ(t, line, -z, z, { skip: (a, b) => (a[1] === 0 && b[1] === 0) || (a[1] >= o.h && b[1] >= o.h) }),
    );
    m.part('roof', o.roof, (t) => {
      for (let i = 0; i < o.n; i++) {
        const [a, b] = [arc[i]!, arc[i + 1]!];
        quad(t, [a[0], a[1], z], [a[0], a[1], -z], [b[0], b[1], -z], [b[0], b[1], z]);
      }
    });
    // The edging, front and back: an upright each side and the arch between.
    const e = Math.min(o.edge, o.w * 0.2, o.rise * 0.5);
    const inner = archOver(o.w - 2 * e, o.h, o.rise - e, o.n);
    for (const s of [-1, 1]) {
      const ring = (p: readonly P2[], out: number): V3[] => p.map(([a, b]) => [a, b, s * (z + out)] as V3);
      const strip = (t: Tris, outer: readonly P2[], inn: readonly P2[]) => {
        const [of, nf, ow, nw] = [ring(outer, o.out), ring(inn, o.out), ring(outer, 0), ring(inn, 0)];
        const put = (a: V3, b: V3, c: V3, d: V3) => (s > 0 ? quad(t, a, b, c, d) : quad(t, d, c, b, a));
        for (let i = 0; i + 1 < outer.length; i++) {
          put(nf[i]!, of[i]!, of[i + 1]!, nf[i + 1]!);
          put(of[i]!, ow[i]!, ow[i + 1]!, of[i + 1]!);
          put(nw[i]!, nf[i]!, nf[i + 1]!, nw[i + 1]!);
        }
      };
      m.part('front_edge', o.trim, (t) => strip(t, [[x, 0], ...arc, [-x, 0]], [[x - e, 0], ...inner, [-x + e, 0]])); // prettier-ignore
    }
  },
});

/** A wireless set's tuning dial: a round window with marks round it and a pointer. */
export const dial = piece({
  id: 'off_dial',
  name: 'Tuning dial',
  shelf: 'windows',
  sits: 'wall',
  params: {
    r: size('Radius', 3, 1, 8),
    marks: count('Marks', 7, 0, 11),
    skin: pick('Rim', SKINS, 'trim'),
    hand: pick('Pointer', SKINS, 'accent'),
    lit: yes('Lit all night', true),
  },
  build(o, m) {
    const N = 12;
    const ring = (r: number, z: number): V3[] => ngon(N, r).map(([a, b]) => [a, b, -z] as V3);
    m.part('dial_rim', o.skin, (t) => {
      const rings = [ring(o.r, 0), ring(o.r, 0.45), ring(o.r * 0.84, 0.45), ring(o.r * 0.84, PANE)];
      const p = plan(ngon(N, 1));
      // Rings of the outline from the wall out and back in to the glass.
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < p.length; i++) {
          const k = (i + 1) % p.length;
          quad(t, rings[j]![i]!, rings[j]![k]!, rings[j + 1]![k]!, rings[j + 1]![i]!);
        }
    });
    const glass = (t: Tris) => cap(t, ring(o.r * 0.84, PANE), [0, 0, -1]);
    if (o.lit) m.part(LAMP, 'shop_glass', glass);
    else m.in('window', () => m.part('window_glass', 'glass', glass));
    for (let i = 0; i < o.marks; i++) {
      const [c, s] = cosSin(o.marks === 1 ? 1 : (i * 2) / (o.marks - 1));
      const b = Math.max(0.07, o.r * 0.035);
      m.part('dial_mark', o.hand, (t) => {
        const at = (r: number, e: number): V3 => [c * r - s * e, s * r + c * e, -PANE - 0.05];
        cap(t, [at(o.r * 0.6, b), at(o.r * 0.6, -b), at(o.r * 0.76, -b), at(o.r * 0.76, b)], [0, 0, -1]);
      });
    }
    m.part('dial_hand', o.hand, (t) => {
      const [c, s] = cosSin(1.32);
      const at = (r: number, e: number): V3 => [c * r - s * e, s * r + c * e, -PANE - 0.08];
      const b = o.r * 0.07;
      cap(t, [at(-o.r * 0.15, b), at(-o.r * 0.15, -b), at(o.r * 0.66, -b * 0.4), at(o.r * 0.66, b * 0.4)], [0, 0, -1]); // prettier-ignore
    });
  },
});

/** The little teeth round a postage stamp, up both sides of a front and along its top. */
export const stampTeeth = piece({
  id: 'off_stamp_teeth',
  name: 'Stamp’s teeth',
  shelf: 'walls',
  sits: 'wall',
  params: {
    w: size('Width', 14, 3, 24),
    h: size('Height', 50, 3, 100),
    d: size('Thickness', 1.5, 0.25, 6),
    tooth: size('Size of a tooth', 1.5, 0.5, 4),
    skin: pick('Colour', SKINS, 'trim'),
  },
  build(o, m) {
    const x = o.w / 2;
    const out = o.tooth * 0.45;
    const pitch = (l: number) => l / Math.max(1, Math.round(l / (o.tooth * 1.8)));
    const [py, px] = [pitch(o.h), pitch(o.w)];
    for (let y = py / 2; y < o.h; y += py)
      for (const s of [-1, 1])
        m.part('stamp_tooth', o.skin, (t) => {
          const line: P2[] = [
            [s * x, y - o.tooth / 2],
            [s * (x + out), y - o.tooth * 0.34],
            [s * (x + out), y + o.tooth * 0.34],
            [s * x, y + o.tooth / 2],
          ];
          prismZ(t, line, 0, o.d, { skip: (a, b) => a[0] === s * x && b[0] === s * x });
        });
    for (let c = -x + px / 2; c < x; c += px)
      m.part('stamp_tooth', o.skin, (t) =>
        prismZ(
          t,
          [
            [c - o.tooth / 2, o.h],
            [c + o.tooth / 2, o.h],
            [c + o.tooth * 0.34, o.h + out],
            [c - o.tooth * 0.34, o.h + out],
          ],
          0,
          o.d,
          { skip: (a, b) => a[1] === o.h && b[1] === o.h },
        ),
      );
  },
  host(o) {
    // The stamp they are the edge of.
    const t: Tris = [];
    box(t, -(o.w as number) / 2, (o.w as number) / 2, 0, o.h as number, 0, o.d as number);
    return t;
  },
});

/** A rolled-up newspaper on its end: its loose edge down one side, its spiral on top, its windows in columns. */
export const paperRoll = piece({
  id: 'off_paper_roll',
  name: 'Rolled newspaper',
  shelf: 'walls',
  sits: 'ground',
  params: {
    r: size('Radius', 6.5, 2, 12),
    h: size('Height', 50, 3, 90),
    sides: count('Sides', 16, 10, 16),
    layer: size('Thickness of the paper', 0.75, 0.25, 2),
    rows: count('Rows of windows', 14, 1, 26),
    foot: size('Wall at the foot', 0.5, 0, 10),
    skin: pick('Colour', SKINS, 'wall'),
    ink: pick('Ink', SKINS, 'metal'),
    glass: pick('Glass', PANES, 'glass'),
  },
  build(o, m) {
    const n = o.sides;
    // The way round, clockwise seen from above from the loose edge at the front right, drawing in as it goes.
    const ring: P2[] = [];
    const from = -1 - 0.62;
    for (let i = 0; i <= n; i++) {
      const [c, s] = cosSin(from + (i * 4) / n);
      const R = (o.r + o.layer * (1 - i / n)) / cos(Math.PI / n);
      ring.push([c * R, s * R]);
    }
    const line = plan(ring);
    const [low, high] = [up3(line, 0), up3(line, o.h)];
    m.part(wallName(o.skin), o.skin, (t) => {
      shell(t, [low, high]);
      cap(t, high, [0, 1, 0]);
    });
    const step = Math.floor(n / 4);
    let k = 0;
    for (const f of facesOf(low, high)) {
      // The step where the paper ends has no windows on it.
      if (far(f.a, f.b) < o.layer * 1.6 && far(f.a, f.b) < o.r * 0.3) continue;
      const col = k++ % step;
      glaze(
        m,
        f,
        {
          rows: o.rows,
          cols: 1,
          pane: 3,
          // Two flats to a column of print, a margin after each.
          side: 0.18,
          foot: o.foot,
          head: 5.5,
          post: 0.3,
          band: 1.5,
          gap: 0,
          back: 'none',
          backSkin: 'trim',
          out: 0.1,
          rim: 0.15,
          glass: o.glass,
          second: o.glass,
          pattern: 'plain',
          piers: 'none',
          pierOut: 0.2,
        },
        // Lines of print: the last of each paragraph runs short.
        (_a, _b, y0) => col < step - 1 || Math.round(y0) % 3 !== 0,
      );
      // The headline, right round.
      const H = tall(f);
      const w = looks(f);
      if (H > 12)
        m.part('headline', o.ink, (t) =>
          quad(
            t,
            spot(f, H, w, 0.05, H - 4.4, SHEET),
            spot(f, H, w, far(f.a, f.b) - 0.05, H - 4.4, SHEET),
            spot(f, H, w, far(f.a, f.b) - 0.05, H - 1.6, SHEET),
            spot(f, H, w, 0.05, H - 1.6, SHEET),
          ),
        );
    }
    // The spiral, a dark line on the roof.
    m.part('spiral', o.ink, (t) => {
      const turns = 2.4;
      const N = 26;
      const at = (i: number, e: number): V3 => {
        const [c, s] = cosSin(from + (i / N) * turns * 4);
        const R = o.r * (0.96 - 0.8 * (i / N)) + e;
        return [c * R, o.h + SHEET, s * R];
      };
      const w = Math.min(0.16, o.r * 0.04);
      for (let i = 0; i < N; i++) cap(t, [at(i, w), at(i + 1, w), at(i + 1, -w), at(i, -w)], [0, 1, 0]);
    });
  },
});

/** A front like a zipped-up jacket: two leaves that part into a collar over a wall of glass, and the zip between. */
export const zipFront = piece({
  id: 'off_zip_front',
  name: 'Zipped front',
  shelf: 'walls',
  sits: 'wall',
  params: {
    w: size('Width', 18, 6, 28),
    h: size('Height', 52, 8, 90),
    open: size('Opens at', 26, 2, 80),
    vee: size('Opening at the top', 9, 2, 20),
    out: size('Leaves stand out', 1.5, 0.5, 4),
    collar: size('Collar over the roof', 3.5, 0, 8),
    rows: count('Rows of windows', 14, 1, 26),
    pane: size('Width of a pane', 2.75, 1, 5),
    skin: pick('Colour', SKINS, 'wall'),
    lining: pick('Lining', SKINS, 'wall_alt'),
    zip: pick('Zip', SKINS, 'metal'),
    back: pick('Behind the panes', SKINS, 'trim'),
  },
  build(o, m) {
    const x = o.w / 2;
    const y0 = Math.min(o.open, o.h * 0.75);
    const v = Math.min(o.vee, o.w * 0.7) / 2;
    const top = o.h + o.collar;
    const k = 0.7;
    /** The leaf's inner edge at a height. */
    const edge = (y: number) => (y <= y0 ? k : k + ((v - k) * (y - y0)) / (top - y0));
    for (const s of [-1, 1]) {
      const line: P2[] = [
        [s * x, 0],
        [s * k, 0],
        [s * k, y0],
        [s * v, top],
        [s * (x - o.collar * 0.12), top],
        [s * x, o.h],
      ];
      m.part(wallName(o.skin), o.skin, (t) =>
        prismZ(t, line, -o.out, 0.4, { skip: (a, b) => a[1] === 0 && b[1] === 0 }),
      );
      // The lining turned back along the opening.
      const w = Math.min(1.25, (x - v) * 0.4);
      m.part('lining', o.lining, (t) =>
        prismZ(
          t,
          [
            [s * k, y0],
            [s * v, top],
            [s * (v + w), top],
            [s * (k + w * 0.5), y0],
          ],
          -o.out - 0.2,
          -o.out,
          { open: 'end' },
        ),
      );
      // Windows down the leaf, clear of the opening.
      m.at({ at: [s * ((x + k) / 2), 0, -o.out] }, () => {
        const W = x - k;
        glaze(
          m,
          { a: [W / 2, 0, 0], b: [-W / 2, 0, 0], c: [-W / 2, o.h, 0], d: [W / 2, o.h, 0] },
          {
            rows: o.rows,
            cols: 0,
            pane: o.pane,
            side: 0.7,
            foot: 0.4,
            head: 0.4,
            post: 0.4,
            band: 1.2,
            gap: 0,
            back: 'rows',
            backSkin: o.back,
            out: 0.1,
            rim: 0.15,
            glass: 'glass',
            second: 'glass',
            pattern: 'plain',
            piers: 'none',
            pierOut: 0.2,
          },
          (s0, s1, _y, y1) => {
            const inner = s > 0 ? W - s1 : s0;
            return inner + k > edge(y1) + w + 0.2;
          },
        );
      });
    }
    // The zip: a strip of teeth between the leaves, and its slider where they part.
    m.part('zip', o.zip, (t) => box(t, -k, k, 0, y0, -o.out + 0.35, 0, ['z+', 'y-']));
    const n = Math.max(2, Math.round(y0 / 1.3));
    m.part('zip_teeth', o.back, (t) => {
      for (let i = 0; i < n; i++) {
        const y = ((i + 0.5) * y0) / n;
        const c = i % 2 ? -k * 0.42 : k * 0.42;
        quad(t, [c + k * 0.5, y - 0.2, -o.out + 0.28], [c - k * 0.5, y - 0.2, -o.out + 0.28], [c - k * 0.5, y + 0.2, -o.out + 0.28], [c + k * 0.5, y + 0.2, -o.out + 0.28]); // prettier-ignore
      }
    });
    m.part('zip_slider', o.zip, (t) => {
      prismZ(
        t,
        [
          [-k * 1.5, y0 + 1.2],
          [-k * 1.1, y0 - 1.2],
          [k * 1.1, y0 - 1.2],
          [k * 1.5, y0 + 1.2],
        ],
        -o.out - 0.5,
        -o.out + 0.4,
      );
      box(t, -k * 0.55, k * 0.55, y0 - 5, y0 - 0.9, -o.out - 0.8, -o.out - 0.45);
    });
  },
  host(o) {
    const t: Tris = [];
    box(t, -99, 99, -99, 199, 0, 2);
    box(t, -99, 99, -2, 0, -99, 99);
    // The leaves the lining lies on.
    box(t, -99, 99, 0, 199, -(o.out as number), 0);
    return t;
  },
});

/** A tuning fork: two prongs on a round shoulder, over a stem. */
export const tuningFork = piece({
  id: 'off_tuning_fork',
  name: 'Two prongs',
  shelf: 'walls',
  sits: 'ground',
  params: {
    w: size('Width', 21, 6, 28),
    d: size('Depth', 13, 2, 24),
    h: size('Height', 66, 10, 90),
    gap: size('Between the prongs', 6.5, 1, 16),
    stem: size('Width of the stem', 10, 2, 24),
    turn: size('Height of the shoulder', 8, 2, 20),
    floor: size('Foot of the gap', 16, 3, 60),
    skin: pick('Colour', SKINS, 'wall'),
    rows: count('Rows of windows in the gap', 12, 0, 26),
    glass: pick('Their glass', PANES, 'glass'),
    top: pick('On top', ['paving', 'metal', 'trim', 'accent'], 'trim'),
  },
  build(o, m) {
    const x = o.w / 2;
    const s = Math.min(o.stem, o.w - 0.5) / 2;
    const g = Math.min(o.gap / 2, x - 1);
    const turn = Math.min(o.turn, o.h * 0.4);
    const N = 4;
    // Up the outside: a quarter of an oval from the stem to the prong's wall.
    const outer = Array.from({ length: N + 1 }, (_, i): P2 => {
      const [c, q] = cosSin(-1 + i / N);
      return [s + c * (x - s), turn + q * turn];
    });
    const y = Math.min(Math.max(o.floor, turn * 0.5 + 1), o.h * 0.8);
    const inner = Array.from({ length: N + 1 }, (_, i): P2 => {
      const [c, q] = cosSin(-1 + i / N);
      return [c * g, y + g + q * g];
    });
    const z = o.d / 2;
    const half = [...outer, [x, o.h] as P2, [g, o.h] as P2, ...[...inner].reverse()];
    m.part(wallName(o.skin), o.skin, (t) => {
      for (const e of [-1, 1]) {
        const line = plan(half).length ? half.map(([a, b]): P2 => [a * e, b]) : [];
        // The half's inner line, x = 0, is where the two meet.
        const face: P2[] = [[0, 0], ...line];
        for (const f of [-1, 1])
          cap(
            t,
            face.map(([a, b]) => [a, b, f * z] as V3),
            [0, 0, f],
          );
        for (let i = 0; i < outer.length; i++) {
          const [a, b] = [line[i]!, line[i + 1]!];
          const p: V3[] = [
            [a[0], a[1], z],
            [a[0], a[1], -z],
            [b[0], b[1], -z],
            [b[0], b[1], z],
          ];
          if (e > 0) quad(t, p[0]!, p[1]!, p[2]!, p[3]!);
          else quad(t, p[3]!, p[2]!, p[1]!, p[0]!);
        }
      }
      // Under it, out to the stem; and the gap's own walls and floor.
      quad(t, [-s, 0, -z], [s, 0, -z], [s, 0, z], [-s, 0, z]);
      const way: P2[] = [
        [g, o.h],
        ...[...inner].reverse(),
        ...inner.slice(1).map(([a, b]): P2 => [-a, b]),
        [-g, o.h],
      ];
      for (let i = 0; i + 1 < way.length; i++) {
        const [a, b] = [way[i]!, way[i + 1]!];
        quad(t, [a[0], a[1], z], [a[0], a[1], -z], [b[0], b[1], -z], [b[0], b[1], z]);
      }
    });
    m.part('roof_deck', o.top as Role, (t) => {
      for (const e of [-1, 1]) {
        const [a, b] = [Math.min(e * g, e * x), Math.max(e * g, e * x)];
        quad(t, [a, o.h, z], [b, o.h, z], [b, o.h, -z], [a, o.h, -z]);
      }
    });
    if (!o.rows || g < 1.5) return;
    const y1 = y + g;
    for (const e of [-1, 1])
      glaze(
        m,
        { a: [e * g, y1, -e * z], b: [e * g, y1, e * z], c: [e * g, o.h, e * z], d: [e * g, o.h, -e * z] },
        { ...PLAIN, rows: o.rows, side: 0.8, glass: o.glass },
      );
  },
});

/** A roof of two wings lifted from the middle, over a lantern of glass that shines at night. */
export const wingRoof = piece({
  id: 'off_wing_roof',
  name: 'Winged roof',
  shelf: 'roofs',
  sits: 'top',
  params: {
    w: size('Width of the walls', 13, 3, 24),
    d: size('Depth of the walls', 15, 3, 24),
    low: size('Height in the middle', 2, 0.5, 8),
    lift: size('Wings rise', 7, 0.5, 16),
    over: size('Wings reach out', 1.25, 0, 4),
    thick: size('Thickness', 0.9, 0.3, 2, 0.05),
    panes: count('Panes to a wing', 2, 1, 5),
    skin: pick('Wings', SKINS, 'trim'),
    under: pick('Posts', SKINS, 'wall'),
  },
  build(o, m) {
    const [x, z] = [o.w / 2, o.d / 2];
    const X = x + o.over;
    const at = (a: number) => o.low + (Math.abs(a) / X) * o.lift;
    for (const s of [-1, 1])
      m.part('roof', o.skin, (t) => {
        // Each wing thins toward its tip, and lifts a little more there.
        const line: P2[] = [
          [0, o.low],
          [s * X * 0.62, at(X * 0.62) - o.lift * 0.06],
          [s * X, at(X)],
          [s * X, at(X) + o.thick * 0.55],
          [s * X * 0.62, at(X * 0.62) + o.thick - o.lift * 0.04],
          [0, o.low + o.thick],
        ];
        prismZ(t, line, -z - o.over * 0.7, z + o.over * 0.7, { skip: (a, b) => a[0] === 0 && b[0] === 0 });
      });
    // The lantern under them: a frame that climbs with the wings, and its panes.
    const g = 0.6;
    const wing = (a: number) =>
      at(a) -
      o.lift * 0.06 * (a > X * 0.62 ? (X - a) / (X * 0.38) : a / (X * 0.62)) +
      Math.min(0.1, o.thick * 0.2);
    const e = x - g;
    const bend = X * 0.62 < e - 0.1 ? [X * 0.62] : [];
    const line: P2[] = [
      [-e, 0],
      [e, 0],
      [e, wing(e)],
      ...bend.map((a): P2 => [a, wing(a)]),
      [0, wing(0)],
      ...bend.map((a): P2 => [-a, wing(a)]),
      [-e, wing(e)],
    ];
    m.part(wallName(o.under), o.under, (t) =>
      prismZ(t, line, -z + g, z - g, {
        skip: (a, b) => (a[1] === 0 && b[1] === 0) || (a[1] > 0 && b[1] > 0),
      }),
    );
    const low = 0.3;
    for (const s of [-1, 1]) {
      const w = (e - 0.2) / o.panes;
      for (const f of [-1, 1])
        for (let i = 0; i < o.panes; i++) {
          const [a, b] = [i * w + 0.15, (i + 1) * w - 0.05];
          m.part(LAMP, 'shop_glass', (t) =>
            cap(
              t,
              [
                [s * a, low, f * (z - g + PANE)],
                [s * b, low, f * (z - g + PANE)],
                [s * b, wing(b) - 0.2, f * (z - g + PANE)],
                [s * a, wing(a) - 0.2, f * (z - g + PANE)],
              ],
              [0, 0, f],
            ),
          );
        }
      const n = Math.max(1, Math.round((o.d - 2 * g) / 3.5));
      const l = (o.d - 2 * g) / n;
      for (let i = 0; i < n; i++) {
        const [a, b] = [-z + g + i * l + 0.15, -z + g + (i + 1) * l - 0.15];
        const [c, top] = [s * (e + PANE), wing(e) - 0.2];
        m.part(
          LAMP,
          'shop_glass',
          (t) =>
          cap(t, [[c, low, a], [c, low, b], [c, top, b], [c, top, a]], [s, 0, 0]), // prettier-ignore
        );
      }
    }
  },
});

/** Tall blades up a front that run on past the roof, like the teeth of a comb. */
export const fins = piece({
  id: 'off_fins',
  name: 'Blades past the roof',
  shelf: 'walls',
  sits: 'wall',
  params: {
    w: size('Width of the row', 16, 1, 32),
    n: count('Blades', 6, 1, 16),
    h: size('Height', 92, 3, 110),
    wide: size('Thickness', 0.6, 0.25, 2, 0.05),
    out: size('Stands out', 1, 0.2, 4, 0.05),
    deep: size('Reaches in', 0.75, 0.1, 6, 0.05),
    ends: size('End ones taller by', 0, 0, 10),
    arch: size('Middle ones taller by', 0, 0, 20),
    slant: size('Tips slant', 1, 0, 6),
    skin: pick('Colour', SKINS, 'trim'),
  },
  build(o, m) {
    for (let k = 0; k < o.n; k++) {
      const f = o.n === 1 ? 0 : (k / (o.n - 1)) * 2 - 1;
      const x = (f * (o.w - o.wide)) / 2;
      const top = o.h + (Math.abs(f) === 1 ? o.ends : 0) + o.arch * Math.sqrt(Math.max(0, 1 - f * f));
      m.part('blade', o.skin, (t) =>
        prismX(
          t,
          [
            [-o.out, 0],
            [-o.out, top - o.slant],
            [o.deep, top],
            [o.deep, 0],
          ],
          x - o.wide / 2,
          x + o.wide / 2,
          { skip: ([, a], [, b]) => a === 0 && b === 0 },
        ),
      );
    }
  },
  host(o) {
    const t: Tris = [];
    box(t, -99, 99, -99, 0, -(o.out as number) - 1, 99);
    return t;
  },
});

/** A slab with a corner of its page turned down. The turned corner is on the left, seen from the road. */
export const pageSlab = piece({
  id: 'off_page_slab',
  name: 'Page with a turned corner',
  shelf: 'walls',
  sits: 'ground',
  params: {
    w: size('Width', 14, 4, 28),
    d: size('Depth', 14, 2, 28),
    h: size('Height', 88, 8, 100),
    turn: size('Turned corner', 8, 2, 16),
    rows: count('Lines', 22, 1, 40),
    para: count('A short line every …', 5, 2, 12),
    pane: size('Width of a pane', 3, 1, 5),
    foot: size('Wall at the foot', 0.5, 0, 12),
    skin: pick('Colour', SKINS, 'wall'),
    fold: pick('Back of the page', SKINS, 'wall_alt'),
    back: pick('Behind the panes', NONE_OR_SKIN, 'none'),
    top: pick('On top', ['paving', 'metal', 'trim', 'grass'], 'paving'),
  },
  build(o, m) {
    const [x, z] = [o.w / 2, o.d / 2];
    const c = Math.min(o.turn, o.w - 1, o.h * 0.6);
    const rise = Math.min(c * 1.25, o.h * 0.7);
    const line: P2[] = [
      [-x, 0],
      [x, 0],
      [x, o.h - rise],
      [x - c, o.h],
      [-x, o.h],
    ];
    m.part(wallName(o.skin), o.skin, (t) =>
      prismZ(t, line, -z, z, { skip: (a, b) => a[1] === b[1] && (a[1] === 0 || a[1] === o.h) }),
    );
    m.part('roof_deck', o.top as Role, (t) =>
      quad(t, [-x, o.h, z], [x - c, o.h, z], [x - c, o.h, -z], [-x, o.h, -z]),
    );
    const gone = (s: number, y: number) => y > o.h - rise + ((s - (x - c)) / c) * -rise + rise;
    for (const e of [-1, 1]) {
      // The corner itself, folded flat on the front (and seen again on the back).
      const p: P2[] = [
        [x, o.h - rise],
        [x - c, o.h],
        [x - c * 1.02, o.h - rise * 1.02],
      ];
      m.part('page_fold', o.fold, (t) =>
        prismZ(t, p, e < 0 ? -z - 0.6 : z, e < 0 ? -z : z + 0.6, { open: e < 0 ? 'end' : 'start' }),
      );
      const f: Face =
        e < 0
          ? { a: [x, 0, -z], b: [-x, 0, -z], c: [-x, o.h, -z], d: [x, o.h, -z] }
          : { a: [-x, 0, z], b: [x, 0, z], c: [x, o.h, z], d: [-x, o.h, z] };
      glaze(m, f, pageLook(o), (s0, s1, y0, y1) => {
        const [l, r] = e < 0 ? [x - s1, x - s0] : [s0 - x, s1 - x];
        // Nothing under the fold or in the corner that is gone.
        if (r > x - c - 0.6 && y1 > o.h - rise * 1.02 - 0.6) return false;
        void gone;
        const row = Math.floor((y0 - Math.min(o.foot, o.h * 0.3)) / ((o.h - Math.min(o.foot, o.h * 0.3) - 1) / o.rows)); // prettier-ignore
        return row % o.para !== 0 || l > -x + o.w * 0.33;
      });
    }
    for (const e of [-1, 1]) {
      // The sides: the one under the fold stops lower.
      const H = e > 0 ? o.h - rise : o.h;
      const f: Face =
        e > 0
          ? { a: [x, 0, z], b: [x, 0, -z], c: [x, H, -z], d: [x, H, z] }
          : { a: [-x, 0, -z], b: [-x, 0, z], c: [-x, H, z], d: [-x, H, -z] };
      const pitch = (o.h - Math.min(o.foot, o.h * 0.3) - 1) / o.rows;
      const n = Math.max(1, Math.floor((H - o.foot - 0.5) / pitch));
      glaze(m, f, {
        ...pageLook(o),
        rows: n,
        head: Math.max(0, H - Math.min(o.foot, o.h * 0.3) - n * pitch),
      });
    }
  },
});

const pageLook = (o: { rows: number; pane: number; foot: number; back: string }): Look => ({
  rows: o.rows,
  cols: 0,
  pane: o.pane,
  side: 1,
  foot: o.foot,
  head: 1,
  post: 0.3,
  band: 1.4,
  gap: 0,
  back: o.back === 'none' ? 'none' : 'rows',
  backSkin: (o.back === 'none' ? 'trim' : o.back) as Role,
  out: 0.1,
  rim: 0.15,
  glass: 'glass',
  second: 'glass',
  pattern: 'plain',
  piers: 'none',
  pierOut: 0.2,
});

/** A crown: a band, points that lean out, a ball on each tip, and a round cushion inside. */
export const crownPoints = piece({
  id: 'off_crown',
  name: 'Crown',
  shelf: 'roofs',
  sits: 'top',
  params: {
    w: size('Width', 17, 3, 24),
    d: size('Depth', 17, 3, 24),
    cut: size('Corners', 3, 0.5, 8),
    band: size('Band', 2.5, 0.5, 6),
    h: size('Points', 7, 1, 16),
    lean: size('Points lean out', 1, 0, 3),
    n: count('Points to a side', 2, 1, 4),
    ball: size('Balls', 0.75, 0, 2),
    cushion: size('Cushion', 5, 0, 12),
    skin: pick('Crown’s colour', SKINS, 'accent'),
    tips: pick('Balls’ colour', SKINS, 'accent'),
    inside: pick('Cushion’s colour', SKINS, 'awning'),
    jewel: yes('Lamps in the band', true),
  },
  build(o, m) {
    const ring = plan(softRect(o.w, o.d, Math.min(o.cut, o.w * 0.4, o.d * 0.4), 1));
    const out = offset(ring, 0.35);
    const top = offset(ring, 0.35 + o.lean);
    m.part('crown_band', o.skin, (t) => {
      shell(t, [up3(out, 0), up3(out, o.band)]);
      cap(t, up3(out, 0), [0, -1, 0]);
    });
    // Along each long side `n` points, one more over each cut corner.
    ring.forEach((_, i) => {
      const k = (i + 1) % ring.length;
      const [a, b, c, d] = [out[i]!, out[k]!, top[k]!, top[i]!];
      const l = hypot(b[0] - a[0], b[1] - a[1]);
      const side = l > Math.min(o.cut, o.w * 0.4, o.d * 0.4) * 1.45;
      const n = side ? o.n : 1;
      const at = (p: P2, q: P2, f: number, y: number): V3 => [p[0] + (q[0] - p[0]) * f, y, p[1] + (q[1] - p[1]) * f]; // prettier-ignore
      for (let j = 0; j < n; j++) {
        const [f, g, h] = [j / n, (j + 0.5) / n, (j + 1) / n];
        const tip = at(d, c, g, o.band + o.h * (side ? 0.82 : 1));
        const [p, q] = [at(a, b, f, o.band), at(a, b, h, o.band)];
        const deep = 0.6;
        // Its foot has thickness, its tip none.
        const inn = (v: V3): V3 => {
          const r = hypot(v[0], v[2]) || 1;
          return [v[0] * (1 - deep / r), v[1], v[2] * (1 - deep / r)];
        };
        m.part('crown_point', o.skin, (t) => {
          tri(t, p, q, tip);
          tri(t, inn(q), inn(p), tip);
          tri(t, q, inn(q), tip);
          tri(t, inn(p), p, tip);
          quad(t, inn(p), inn(q), q, p);
        });
        if (o.ball > 0.2)
          m.part('crown_ball', o.tips, (t) =>
            lathe(
              t,
              [
                [0, tip[1] - o.ball * 0.4],
                [o.ball, tip[1] + o.ball * 0.6],
                [0, tip[1] + o.ball * 1.6],
              ],
              6,
              tip[0],
              tip[2],
            ),
          );
      }
      if (!o.jewel || o.band < 1.2) return;
      const f: Face = {
        a: [a[0], 0, a[1]],
        b: [b[0], 0, b[1]],
        c: [b[0], o.band, b[1]],
        d: [a[0], o.band, a[1]],
      };
      const w = looks(f);
      const jewels = side ? Math.max(1, Math.round(l / 3)) : 1;
      for (let j = 0; j < jewels; j++) {
        const s = ((j + 0.5) / jewels) * l;
        const r = Math.min(0.7, o.band * 0.32, l * 0.3);
        m.part(LAMP, 'shop_glass', (t) =>
          quad(
            t,
            spot(f, o.band, w, s, o.band / 2 - r, PANE),
            spot(f, o.band, w, s + r, o.band / 2, PANE),
            spot(f, o.band, w, s, o.band / 2 + r, PANE),
            spot(f, o.band, w, s - r, o.band / 2, PANE),
          ),
        );
      }
    });
    if (o.cushion < 0.5) return;
    m.part('cushion', o.inside, (t) => {
      const rings = [1, 0.8, 0.42].map((k, i) => up3(ring.map(([a, b]): P2 => [a * k * 0.94, b * k * 0.94]), [0, 0.68, 0.96][i]! * o.cushion)); // prettier-ignore
      shell(t, rings);
      cap(t, rings[2]!, [0, 1, 0]);
    });
  },
});

/** A tower of glass with a slanting top, for the corner of a building. */
export const glassPrism = piece({
  id: 'off_glass_prism',
  name: 'Glass corner',
  shelf: 'walls',
  sits: 'ground',
  params: {
    w: size('Width', 6, 1.5, 20),
    d: size('Depth', 6, 1.5, 20),
    h: size('Height', 36, 3, 100),
    risex: size('Top rises to the left', 3, 0, 12),
    risez: size('Top rises to the front', 3, 0, 12),
    rows: count('Rows', 9, 1, 30),
    frame: pick('Frame', SKINS, 'trim'),
    glass: pick('Glass', PANES, 'shop_glass'),
    pattern: pick('Pattern', PATTERNS, 'some'),
    on: pick('Glass on', ['corner', 'all'], 'corner'),
  },
  build(o, m) {
    const [x, z] = [o.w / 2, o.d / 2];
    const at = (a: number, b: number): V3 => [
      a * x,
      o.h + o.risex * (a > 0 ? 1 : 0) + o.risez * (b < 0 ? 1 : 0),
      b * z,
    ];
    const foot = up3(rect(o.w, o.d), 0);
    const head = foot.map(([a, , b]) => at(Math.sign(a), Math.sign(b)));
    m.part('glass_frame', o.frame, (t) => {
      shell(t, [foot, head]);
      cap(t, head, [0, 1, 0]);
    });
    const all: Look = {
      rows: o.rows,
      cols: 0,
      pane: 2.75,
      side: 0.35,
      foot: 0.2,
      head: 0.3,
      post: 0.3,
      band: 0.5,
      gap: 0,
      back: 'none',
      backSkin: 'trim',
      out: 0.1,
      rim: 0.15,
      glass: o.glass,
      second: o.glass === 'glass' ? 'shop_glass' : 'glass',
      pattern: o.pattern,
      piers: 'none',
      pierOut: 0.2,
    };
    for (const f of facesOf(foot, head)) {
      // On a corner the other two sides stand inside the building, but for the part above its roof.
      const w = looks(f);
      const inside = o.on === 'corner' && (w[2] > 0.5 || w[0] < -0.5);
      glaze(m, f, all, (_a, _b, y0) => !inside || y0 > o.h * (1 - 1 / o.rows) - 0.2);
    }
    // The slanting roof shines at night.
    const c = [0, 1, 2].map((k) => head.reduce((s, p) => s + p[k]!, 0) / 4) as V3;
    m.part(LAMP, 'shop_glass', (t) =>
      cap(
        t,
        head.map((p) => {
          const q = along(p, c, 0.12);
          return [q[0], q[1] + SHEET, q[2]] as V3;
        }),
        [0, 1, 0],
      ),
    );
  },
});

/** One great coin lying flat, windows round its edge between two rims. */
export const coin = piece({
  id: 'off_coin',
  name: 'Giant coin',
  shelf: 'walls',
  sits: 'ground',
  params: {
    r: size('Radius', 6.5, 1, 14),
    h: size('Thickness', 3.25, 0.5, 8),
    sides: count('Sides', 12, 8, 16),
    windows: yes('Windows round it', true),
    rim: size('Rims', 0.5, 0.2, 1.5, 0.05),
    skin: pick('Colour', SKINS, 'accent'),
  },
  build(o, m) {
    const [low, high] = [up3(ngon(o.sides, o.r), 0), up3(ngon(o.sides, o.r), o.h)];
    m.part('coin', o.skin, (t) => {
      shell(t, [low, high]);
      cap(t, low, [0, -1, 0]);
      cap(t, high, [0, 1, 0]);
    });
    const rim = Math.min(o.rim, o.h * 0.25);
    if (o.windows && o.h > 1.8)
      for (const f of facesOf(low, high))
        glaze(m, f, {
          rows: 1,
          cols: 1,
          pane: 3,
          side: 0.3,
          foot: rim + 0.05,
          head: rim + 0.05,
          post: 0.3,
          band: 0.1,
          gap: 0,
          back: 'none',
          backSkin: 'trim',
          out: 0.1,
          rim: 0.15,
          glass: 'glass',
          second: 'glass',
          pattern: 'plain',
          piers: 'none',
          pierOut: 0.2,
        });
    // The raised rims, a flat at a time: too short for the skyline.
    const [inn, out] = [ngon(o.sides, o.r), offset(ngon(o.sides, o.r), 0.3)];
    for (const y of [0, o.h - rim])
      inn.forEach((a, i) => {
        const k = (i + 1) % inn.length;
        const [b, c, d] = [inn[k]!, out[k]!, out[i]!];
        const at = (p: P2, h: number): V3 => [p[0], y + h, p[1]];
        m.part('coin_rim', o.skin, (t) => {
          quad(t, at(d, 0), at(c, 0), at(c, rim), at(d, rim));
          quad(t, at(d, rim), at(c, rim), at(b, rim), at(a, rim));
          quad(t, at(a, 0), at(b, 0), at(c, 0), at(d, 0));
        });
      });
  },
});

/** A coin standing on its edge, a plain shape struck on each side. */
export const standingCoin = piece({
  id: 'off_standing_coin',
  name: 'Coin on its edge',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    r: size('Radius', 4, 1, 9),
    thick: size('Thickness', 1.25, 0.5, 4),
    shape: pick('Struck with', BADGES, 'star'),
    skin: pick('Colour', SKINS, 'accent'),
    mark: pick('Shape’s colour', SKINS, 'trim'),
  },
  build(o, m) {
    const line = ngon(14, o.r).map(([a, b]): P2 => [a, b + o.r]);
    const w = o.thick / 2;
    m.part('coin', o.skin, (t) => prismZ(t, line, -w, w));
    for (const s of [-1, 1]) {
      // A raised rim and a shape in the middle.
      m.part('coin_rim', o.skin, (t) => {
        const inn = ngon(14, o.r * 0.84).map(([a, b]): P2 => [a, b + o.r]);
        const ring = (p: P2[], z: number): V3[] => p.map(([a, b]) => [a, b, s * (w + z)] as V3);
        const [a, b, c] = [ring(line, 0.18), ring(inn, 0.18), ring(inn, 0)];
        const put = (p: V3, q: V3, r: V3, u: V3) => (s < 0 ? quad(t, p, q, r, u) : quad(t, u, r, q, p));
        for (let i = 0; i < line.length; i++) {
          const k = (i + 1) % line.length;
          put(a[i]!, a[k]!, b[k]!, b[i]!);
          put(b[i]!, b[k]!, c[k]!, c[i]!);
          const d = ring(line, 0);
          put(d[i]!, d[k]!, a[k]!, a[i]!);
        }
      });
      m.part('coin_mark', o.mark, (t) =>
        prismZ(t, badge(o.shape, o.r * 0.52, o.r), s < 0 ? -w - 0.2 : w, s < 0 ? -w : w + 0.2, {
          open: s < 0 ? 'end' : 'start',
        }),
      );
    }
  },
  host(o) {
    const t: Tris = [];
    box(t, -99, 99, -2, 0, -99, 99);
    const [r, w] = [o.r as number, (o.thick as number) / 2];
    prismZ(t, ngon(14, r).map(([a, b]): P2 => [a, b + r]), -w, w); // prettier-ignore
    return t;
  },
});

// ---------------------------------------------------------------- turned towers: round, whatever their outline

interface Turn {
  r: number;
  y: number;
  /** Rows of windows from here up to the next. */
  rows?: number;
  skin?: Role;
}

/** A tower turned like a chess piece: rings of flats, one pane to a flat, each stretch in a colour of its own. */
function turned(
  m: Maker,
  n: number,
  way: readonly Turn[],
  skin: Role,
  o: Partial<Look> & { every?: (f: Face, j: number) => Partial<Look> | null } = {},
): void {
  const at = (p: Turn) => up3(ngon(n, Math.max(p.r, 0.01)), p.y);
  // Neighbouring stretches of one colour are one part.
  let from = 0;
  for (let j = 1; j < way.length; j++) {
    const here = way[from]!.skin ?? skin;
    const next = way[j]!.skin ?? skin;
    if (j + 1 < way.length && next === here) continue;
    const run = way.slice(from, j + 1).map(at);
    m.part(wallName(here), here, (t) => {
      shell(t, run);
      if (j + 1 === way.length && way[j]!.r > 0.05) cap(t, run[run.length - 1]!, [0, 1, 0]);
    });
    from = j;
  }
  way.forEach((p, j) => {
    if (!p.rows || j + 1 >= way.length) return;
    facesOf(at(p), at(way[j + 1]!)).forEach((f) => {
      const own = o.every ? o.every(f, j) : {};
      if (own === null) return;
      const W = Math.min(far(f.a, f.b), far(f.c, f.d));
      if (W < 0.7) return;
      glaze(m, f, {
        rows: p.rows!,
        cols: 1,
        pane: 3,
        side: Math.min(0.3, W * 0.12),
        foot: 0.15,
        head: 0.15,
        post: 0.3,
        band: 0.9,
        gap: 0,
        back: 'none',
        backSkin: 'trim',
        out: 0.1,
        rim: 0.15,
        glass: 'glass',
        second: 'shop_glass',
        pattern: 'plain',
        piers: 'none',
        pierOut: 0.2,
        ...o,
        ...own,
      });
    });
  });
}

/** An egg, windows all over it, in a cup or on its own. */
export const egg = piece({
  id: 'off_egg',
  name: 'Giant egg',
  shelf: 'walls',
  sits: 'ground',
  params: {
    r: size('Radius', 9, 2, 14),
    h: size('Height', 40, 6, 80),
    sides: count('Sides', 14, 8, 16),
    rings: count('Rings', 9, 5, 12),
    sunk: size('Sunk in its cup', 0.18, 0, 0.4, 0.05),
    skin: pick('Shell', SKINS, 'wall'),
    band: pick('Band', NONE_OR_SKIN, 'accent'),
    space: size('Shell between the windows', 1.25, 0.2, 3, 0.05),
    glow: yes('Its tip is lit', true),
  },
  build(o, m) {
    // An egg's outline: fuller below the middle, cut off where it sits.
    const at = (k: number): P2 => {
      const a = (o.sunk + (1 - o.sunk) * k) * Math.PI;
      const w = sin(a) * (1 + 0.16 * cos(a));
      return [w, (1 - cos(a)) / 2];
    };
    const y0 = at(0)[1];
    const pts = Array.from({ length: o.rings + 1 }, (_, i) => at(i / o.rings));
    const most = Math.max(...pts.map((p) => p[0]));
    const mid = Math.floor(o.rings * 0.42);
    const way: Turn[] = pts.map(([w, y], i) => ({
      r: i === o.rings ? 0 : (w / most) * o.r,
      y: ((y - y0) / (1 - y0)) * o.h,
      rows: i === mid && o.band !== 'none' ? 0 : i >= o.rings - 1 ? 0 : 1,
      ...(i === mid && o.band !== 'none' ? { skin: o.band as Role } : {}),
    }));
    turned(m, o.sides, way, o.skin, { band: o.space, side: o.space * 0.45, pattern: 'some' });
    if (!o.glow) return;
    // The last ring shines.
    const [p, q] = [way[o.rings - 1]!, way[o.rings]!];
    const low = up3(ngon(o.sides, p.r * 0.9), p.y + (q.y - p.y) * 0.1 + PANE);
    m.part(LAMP, 'shop_glass', (t) => {
      for (const f of facesOf(
        low,
        low.map((): V3 => [0, q.y + PANE, 0]),
      ))
        quad(t, f.a, f.b, f.c, f.d);
    });
  },
});

/** A cup for an egg: a foot, a waist, a bowl in stripes. */
export const eggCup = piece({
  id: 'off_egg_cup',
  name: 'Egg cup',
  shelf: 'walls',
  sits: 'ground',
  params: {
    r: size('Radius', 9, 2, 14),
    h: size('Height', 12, 3, 30),
    foot: size('Foot', 7, 1, 14),
    waist: size('Waist', 5, 1, 12),
    sides: count('Sides', 14, 8, 16),
    skin: pick('Colour', SKINS, 'accent'),
    second: pick('Stripes', SKINS, 'trim'),
  },
  build(o, m) {
    const waist = Math.min(o.waist, o.r, o.foot);
    const line = [
      { r: o.foot, y: 0 },
      { r: waist, y: o.h * 0.3 },
      { r: o.r * 0.82, y: o.h * 0.62 },
      { r: o.r, y: o.h },
    ];
    const ring = (p: Turn) => up3(ngon(o.sides, p.r), p.y);
    for (const odd of [0, 1])
      m.part('egg_cup', odd ? o.second : o.skin, (t) => {
        line.slice(0, -1).forEach((p, j) =>
          facesOf(ring(p), ring(line[j + 1]!)).forEach((f, i) => {
            if (j === 2 ? i % 2 !== odd : odd) return;
            quad(t, f.a, f.b, f.c, f.d);
          }),
        );
        if (!odd) {
          const [lip, inn] = [ring(line[3]!), up3(ngon(o.sides, o.r * 0.8), o.h - 0.4)];
          shell(t, [lip, inn]);
          cap(t, inn, [0, 1, 0]);
        }
      });
  },
});

/** A lipstick wound up out of its case, its tip cut on a slant. */
export const lipstick = piece({
  id: 'off_lipstick',
  name: 'Lipstick',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    r: size('Radius', 4.5, 1, 10),
    h: size('Height', 17, 4, 40),
    slant: size('Slant', 7, 0.5, 16),
    sides: count('Sides', 12, 8, 16),
    collar: size('Collar', 4, 0, 16),
    skin: pick('Colour', SKINS, 'accent'),
    ring: pick('Collar’s colour', SKINS, 'metal'),
  },
  build(o, m) {
    const slant = Math.min(o.slant, o.h * 0.7);
    if (o.collar > 0.2)
      m.part('collar', o.ring, (t) => {
        const c = Math.min(o.collar, o.h - slant);
        const [a, b, d] = [ngon(o.sides, o.r + 0.6), ngon(o.sides, o.r + 0.6), ngon(o.sides, o.r * 0.9)];
        shell(t, [up3(a, 0), up3(b, c), up3(d, c)]);
      });
    const foot = ngon(o.sides, o.r);
    // The top is a slanting plane, lowest at the front, rounded off at its high edge.
    const cut = foot.map(([a, b]): V3 => [a, o.h - slant * (0.5 - b / (2 * o.r)), b]);
    m.part('lipstick', o.skin, (t) => {
      shell(t, [up3(foot, 0), cut]);
      const lip = cut.map(([a, y, b]): V3 => [a * 0.82, y + 0.55, b * 0.82]);
      shell(t, [cut, lip]);
      cap(t, lip, [0, 1, 0]);
    });
  },
  host(o) {
    const t: Tris = [];
    box(t, -99, 99, -2, 0, -99, 99);
    prismY(t, ngon(o.sides as number, o.r as number), -1, (o.h as number) - Math.min(o.slant as number, (o.h as number) * 0.7) + 0.1); // prettier-ignore
    return t;
  },
});

/** A tall sail: straight up its mast, full on its other edge, windows across it. The mast is on the right. */
export const sail = piece({
  id: 'off_sail',
  name: 'Sail',
  shelf: 'walls',
  sits: 'ground',
  params: {
    w: size('Width', 13, 4, 24),
    d: size('Depth', 11, 1.5, 24),
    h: size('Height', 52, 8, 100),
    tip: size('Width at the top', 1.5, 0.5, 10),
    full: size('Fullness', 0.75, 0, 1, 0.05),
    n: count('Flats up its edge', 6, 2, 10),
    rows: count('Rows of windows', 13, 1, 30),
    pane: size('Width of a pane', 2.75, 1, 5),
    mast: size('Mast over the top', 6, 0, 16),
    skin: pick('Sail', SKINS, 'wall'),
    edge: pick('Its full edge', SKINS, 'trim'),
    pole: pick('Mast', SKINS, 'accent'),
    flag: pick('Pennant', SKINS, 'awning'),
  },
  build(o, m) {
    const [x, z] = [o.w / 2, o.d / 2];
    const tip = Math.min(o.tip, o.w * 0.6);
    // From the foot at the left, round the full edge, to the top by the mast.
    const at = (k: number): P2 => {
      const [, s] = cosSin(k);
      const straight = o.w + (tip - o.w) * k;
      const round = tip + (o.w - tip) * Math.sqrt(Math.max(0, 1 - s * s));
      return [-x + straight + (round - straight) * o.full, k * o.h];
    };
    const way = Array.from({ length: o.n + 1 }, (_, i) => at(i / o.n));
    const line: P2[] = [[-x, 0], ...way, [-x, o.h]];
    m.part(wallName(o.skin), o.skin, (t) =>
      prismZ(t, line, -z, z, { skip: (a, b) => (a[1] === 0 && b[1] === 0) || (a[0] > -x && b[0] > -x) }),
    );
    const edge = (y: number) => {
      const i = Math.min(o.n - 1, Math.floor((y / o.h) * o.n));
      const f = (y / o.h) * o.n - i;
      return way[i]![0] + (way[i + 1]![0] - way[i]![0]) * f;
    };
    m.part('sail_edge', o.edge, (t) => {
      for (let i = 0; i < o.n; i++) {
        const [a, b] = [way[i]!, way[i + 1]!];
        quad(t, [a[0], a[1], z], [a[0], a[1], -z], [b[0], b[1], -z], [b[0], b[1], z]);
      }
    });
    const base: Look = {
      rows: o.rows,
      cols: 0,
      pane: o.pane,
      side: 0.9,
      foot: 0.4,
      head: 0.5,
      post: 0.3,
      band: 1.1,
      gap: 0,
      back: 'none',
      backSkin: 'trim',
      out: 0.1,
      rim: 0.15,
      glass: 'glass',
      second: 'shop_glass',
      pattern: 'plain',
      piers: 'none',
      pierOut: 0.2,
    };
    // Front and back row by row, each as wide as the sail is there.
    const pitch = (o.h - 0.9) / o.rows;
    for (const e of [-1, 1])
      for (let j = 0; j < o.rows; j++) {
        const [y0, y1] = [0.4 + j * pitch, 0.4 + (j + 1) * pitch];
        const r = Math.min(edge(y0), edge(y1));
        if (r + x < 2.2) continue;
        const f: Face =
          e < 0
            ? { a: [edge(y0), y0, -z], b: [-x, y0, -z], c: [-x, y1, -z], d: [edge(y1), y1, -z] }
            : { a: [-x, y0, z], b: [edge(y0), y0, z], c: [edge(y1), y1, z], d: [-x, y1, z] };
        glaze(m, f, { ...base, rows: 1, foot: 0, head: 0, second: 'shop_glass', pattern: 'plain' });
      }
    // Up the straight side, and up the full edge flat by flat.
    glaze(m, { a: [-x, 0, -z], b: [-x, 0, z], c: [-x, o.h, z], d: [-x, o.h, -z] }, base);
    const each = Math.max(1, Math.round(o.rows / o.n));
    for (let i = 0; i < o.n; i++) {
      const [a, b] = [way[i]!, way[i + 1]!];
      if (Math.abs(b[0] - a[0]) > (b[1] - a[1]) * 2.4) continue;
      glaze(
        m,
        { a: [a[0], a[1], z], b: [a[0], a[1], -z], c: [b[0], b[1], -z], d: [b[0], b[1], z] },
        { ...base, rows: each, foot: 0.1, head: 0.1 },
      );
    }
    if (o.mast < 0.5) return;
    m.part('mast', o.pole, (t) =>
      lathe(
        t,
        [
          [0.5, 0],
          [0.5, o.h + o.mast * 0.9],
          [0, o.h + o.mast],
        ],
        6,
        -x + 0.1,
        0,
      ),
    );
    m.part('pennant', o.flag, (t) => {
      const y = o.h + o.mast * 0.86;
      const s = Math.min(1.6, o.mast * 0.3);
      prismZ(
        t,
        [
          [-x + 0.5, y],
          [-x + 0.5, y - s * 1.6],
          [-x + 0.5 + s * 3.2, y - s * 0.8],
        ],
        -0.12,
        0.12,
      );
    });
  },
});

/** A carrier bag: creased sides, paper peeping out of the top, two handles. */
export const carrierBag = piece({
  id: 'off_carrier_bag',
  name: 'Carrier bag',
  shelf: 'walls',
  sits: 'ground',
  params: {
    w: size('Width', 19, 4, 28),
    d: size('Depth', 13, 3, 24),
    h: size('Height', 40, 4, 80),
    crease: size('Creased sides', 1.5, 0, 5),
    flare: size('Wider at the top', 0.5, 0, 3),
    handle: size('Handles', 10, 2, 24),
    paper: size('Paper out of the top', 4, 0, 10),
    fold: size('Folded edge', 2.5, 0.5, 6),
    rows: count('Rows of windows', 9, 0, 20),
    cols: count('Panes across', 6, 2, 10),
    gap: size('Left clear in the middle', 0, 0, 14),
    skin: pick('Bag', SKINS, 'wall'),
    top: pick('Folded edge’s colour', SKINS, 'trim'),
    tissue: pick('Paper', SKINS, 'wall_alt'),
    string: pick('Handles’ colour', SKINS, 'accent'),
  },
  build(o, m) {
    const plan6 = (k: number): P2[] => {
      const [x, z, c] = [o.w / 2 + k, o.d / 2, Math.min(o.crease, o.w * 0.3)];
      return plan([
        [-x, -z],
        [x, -z],
        [x - c, 0],
        [x, z],
        [-x, z],
        [-x + c, 0],
      ]);
    };
    const [a, b] = [plan6(0), plan6(o.flare)];
    const fold = Math.min(o.fold, o.h * 0.3);
    const [low, high] = [up3(a, 0), up3(b, o.h)];
    m.part(wallName(o.skin), o.skin, (t) => shell(t, [low, high]));
    for (const f of facesOf(low, high)) {
      const n = looks(f);
      const front = Math.abs(n[2]) > 0.95;
      glaze(m, f, {
        rows: o.rows,
        cols: front ? o.cols : 2,
        pane: 2.5,
        side: front ? 1.2 : 0.8,
        foot: 0.5,
        head: fold + 1,
        post: 0.45,
        band: 1.3,
        gap: front ? o.gap : 0,
        back: 'cards',
        backSkin: o.top,
        out: 0.1,
        rim: 0.15,
        glass: 'glass',
        second: 'shop_glass',
        pattern: 'plain',
        piers: 'none',
        pierOut: 0.2,
      });
    }
    // The edge folded over, all the way round, and the way in.
    const out = offset(b, 0.25);
    const under = plan6(o.flare * (1 - fold / o.h));
    const low2 = offset(under, 0.25);
    m.part('fold', o.top, (t) => {
      shell(t, [up3(low2, o.h - fold), up3(out, o.h)]);
      const inn = offset(b, -0.5);
      shell(t, [up3(out, o.h), up3(inn, o.h)]);
      cap(t, up3(offset(b, -0.5), o.h - 0.05), [0, 1, 0]);
      shell(t, [up3(under, o.h - fold), up3(low2, o.h - fold)]);
    });
    // Tissue paper in peaks.
    if (o.paper > 0.4) {
      const [x, z] = [o.w / 2 - 1.2, o.d / 2 - 1.2];
      const n = Math.max(3, Math.round(o.w / 3.4));
      for (const row of [0, 1])
        m.part('tissue', row ? 'trim' : o.tissue, (t) => {
          const zz = row ? z * 0.35 : -z * 0.35;
          for (let i = 0; i < n; i++) {
            const c = -x + ((i + 0.5) * 2 * x) / n;
            const s = (x / n) * 1.25;
            const h = o.paper * (0.7 + 0.3 * ((i * 2 + row) % 3) * 0.5);
            const ring: V3[] = [
              [c - s, o.h - 0.05, zz + s * 0.9],
              [c + s, o.h - 0.05, zz + s * 0.9],
              [c + s, o.h - 0.05, zz - s * 0.9],
              [c - s, o.h - 0.05, zz - s * 0.9],
            ];
            const tip: V3 = [c + s * (i % 2 ? 0.4 : -0.4), o.h + h, zz];
            for (let k = 0; k < 4; k++) tri(t, ring[k]!, ring[(k + 1) % 4]!, tip);
          }
        });
    }
    // The handles, front and back: a loop of square cord.
    const [r, c] = [o.w * 0.24, 0.42];
    const loop = (R: number, H: number): P2[] => [
      [R, 0],
      [R, H * 0.55],
      [R * 0.72, H * 0.88],
      [R * 0.25, H],
      [-R * 0.25, H],
      [-R * 0.72, H * 0.88],
      [-R, H * 0.55],
      [-R, 0],
    ];
    const [outer, inner] = [loop(r + c, o.handle), loop(r - c, o.handle - 2 * c)];
    for (const s of [-1, 1])
      m.part('handle', o.string, (t) => {
        const z = s * (o.d / 2 - 0.15);
        const at = (p: P2, e: number): V3 => [p[0], p[1] + o.h - fold * 0.5, z + e * c];
        for (let i = 0; i + 1 < outer.length; i++) {
          const [p, q, u, v] = [outer[i]!, outer[i + 1]!, inner[i + 1]!, inner[i]!];
          quad(t, at(p, 1), at(p, -1), at(q, -1), at(q, 1));
          quad(t, at(v, -1), at(v, 1), at(u, 1), at(u, -1));
          quad(t, at(p, -1), at(v, -1), at(u, -1), at(q, -1));
          quad(t, at(v, 1), at(p, 1), at(q, 1), at(u, 1));
        }
      });
  },
  host(o) {
    const t: Tris = [];
    box(t, -99, 99, -2, 0, -99, 99);
    // The bag the handles and the paper stand in.
    const x = (o.w as number) / 2 - Math.min(o.crease as number, (o.w as number) * 0.3) * 0;
    box(t, -x, x, 0, (o.h as number) - 0.04, -(o.d as number) / 2 - 0.5, (o.d as number) / 2 + 0.5);
    return t;
  },
});

/** A thin spire in steps, for the very top. */
export const needle = piece({
  id: 'off_needle',
  name: 'Needle',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    r: size('Radius at the foot', 2.5, 0.5, 8),
    h: size('Height', 20, 2, 50),
    steps: count('Steps', 3, 1, 5),
    sides: count('Sides', 8, 4, 12),
    skin: pick('Colour', SKINS, 'metal'),
    ring: pick('Rings', SKINS, 'accent'),
    lit: yes('Lit at its foot', true),
  },
  build(o, m) {
    const left = (k: number) => 1 - k / o.steps;
    const y = (k: number) => o.h * (1 - left(k) * Math.sqrt(left(k)));
    const r = (k: number) => Math.max(0.3, o.r * (1 - k / (o.steps + 0.4)));
    const way: P2[] = [];
    const base = o.lit ? Math.min(o.h * 0.22, o.r * 1.4) : 0;
    if (base) {
      m.part('lantern_floor', o.ring, (t) => lathe(t, [[o.r, 0], [o.r, 0.4], [o.r * 0.8, 0.4]], o.sides)); // prettier-ignore
      const [low, high] = [up3(ngon(o.sides, o.r * 0.8), 0.4), up3(ngon(o.sides, o.r * 0.8), base)];
      facesOf(low, high).forEach((f) => m.part(LAMP, 'shop_glass', (t) => quad(t, f.a, f.b, f.c, f.d)));
    }
    for (let k = 0; k < o.steps; k++) {
      const [a, b] = [Math.max(base, y(k)), Math.max(base + 0.5, y(k + 1))];
      way.push([r(k), a], [r(k) * 0.72, b]);
    }
    way.push([0, o.h + Math.max(1, o.h * 0.12)]);
    m.part('needle', o.skin, (t) => lathe(t, [[0, way[0]![1]], ...way], o.sides));
    for (let k = 1; k < o.steps; k++) {
      const Y = y(k);
      m.part('needle_ring', o.ring, (t) =>
        lathe(
          t,
          [
            [r(k), Y - 0.3],
            [r(k) + 0.5, Y + 0.1],
            [r(k), Y + 0.5],
          ],
          o.sides,
        ),
      );
    }
  },
  host(o) {
    const t: Tris = [];
    box(t, -99, 99, -2, 0.41, -99, 99);
    // The spire over the lantern, and through its rings.
    const r = o.r as number;
    lathe(t, [[0, Math.min((o.h as number) * 0.22, r * 1.4) - 0.01], [r, Math.min((o.h as number) * 0.22, r * 1.4) - 0.01], [r, (o.h as number) + 9], [0, (o.h as number) + 9]], 12); // prettier-ignore
    return t;
  },
});

/** Blades that fan out up a wall over a ledge, the middle one tallest: a jazz-age crest for a stepped tower. */
export const fanCrest = piece({
  id: 'off_fan_crest',
  name: 'Fan crest',
  shelf: 'walls',
  sits: 'wall',
  params: {
    w: size('Width', 6, 1, 20),
    h: size('Height', 5, 1, 16),
    n: count('Blades', 5, 3, 9),
    out: size('Stands out', 0.75, 0.25, 3),
    skin: pick('Colour', SKINS, 'accent'),
    second: pick('Other blades', SKINS, 'trim'),
  },
  build(o, m) {
    const w = o.w / o.n;
    for (let k = 0; k < o.n; k++) {
      const [a, b] = [-o.w / 2 + k * w, -o.w / 2 + (k + 1) * w];
      const mid = (k - (o.n - 1) / 2) / (o.n / 2);
      const top = o.h * (1 - 0.72 * mid * mid);
      const line: P2[] = [
        [a, 0],
        [b, 0],
        [b, top - w * 0.4],
        [(a + b) / 2, top],
        [a, top - w * 0.4],
      ];
      m.part('fan', k % 2 ? o.second : o.skin, (t) =>
        prismZ(t, line, k % 2 ? -o.out * 0.75 : -o.out, 0, {
          open: 'end',
          skip: (p, q) => p[1] === 0 && q[1] === 0,
        }),
      );
    }
  },
  host(o) {
    const t: Tris = [];
    box(t, -99, 99, 0, 199, 0, 2);
    box(t, -99, 99, -2, 0, -(o.out as number) - 1, 99);
    return t;
  },
});

/** A plain shape on a wall: a star, a heart, a buckle; lit all night if it is told to be. */
export const wallShape = piece({
  id: 'off_wall_shape',
  name: 'Shape on a wall',
  shelf: 'walls',
  sits: 'wall',
  params: {
    r: size('Size', 2, 0.5, 9),
    shape: pick('Shape', BADGES, 'star'),
    out: size('Stands out', 0.4, 0.15, 2, 0.05),
    skin: pick('Colour', SKINS, 'sign'),
    lit: yes('Lit all night', true),
  },
  build(o, m) {
    m.part('sign', o.skin, (t) => prismZ(t, badge(o.shape, o.r, 0), -o.out, 0, { open: 'end' }));
    if (!o.lit) return;
    m.part(LAMP, 'shop_glass', (t) =>
      cap(
        t,
        badge(o.shape, o.r * 0.76, 0).map(([a, b]) => [a, b, -o.out - PANE] as V3),
        [0, 0, -1],
      ),
    );
  },
});

/** A bishop's outline from its foot to its crown, with so many rows of windows to its foot and to its shaft. */
const bishopLine = (R: number, h: number, near: number, shaft: number): Turn[] => [
  { r: R, y: 0, rows: 1 },
  { r: R * 0.95, y: h * 0.05 },
  { r: R * 0.86, y: h * 0.055, rows: near },
  { r: R * 0.66, y: h * 0.145, rows: Math.ceil(shaft / 2) },
  { r: R * 0.5, y: h * 0.34, rows: Math.ceil(shaft / 2) },
  { r: R * 0.45, y: h * 0.57 },
  { r: R * 0.55, y: h * 0.62, rows: 2 },
  { r: R * 0.92, y: h * 0.72, rows: 2 },
  { r: R * 0.82, y: h * 0.81, rows: 2 },
  { r: R * 0.5, y: h * 0.895, rows: 1 },
  { r: R * 0.22, y: h * 0.95 },
  { r: 0, y: h * 0.965 },
];

/** A chess bishop: a broad foot, a waist, a collar, a head like a drop with a slot cut across it. */
export const bishop = piece({
  id: 'off_bishop',
  name: 'Chess bishop',
  shelf: 'walls',
  sits: 'ground',
  params: {
    r: size('Radius', 7, 2, 12),
    h: size('Height', 90, 30, 100),
    sides: count('Sides', 12, 8, 16),
    rows: count('Rows of windows', 13, 1, 24),
    skin: pick('Colour', SKINS, 'wall'),
    ring: pick('Rings', SKINS, 'accent'),
  },
  build(o, m) {
    const [R, h] = [o.r, o.h];
    const n = o.sides;
    const way = bishopLine(R, h, Math.max(1, Math.round(o.rows / 3)), o.rows);
    const SLOT = 7;
    turned(m, n, way, o.skin, {
      band: 1.2,
      every: (f, j) => (j === SLOT && looks(f)[2] < -0.35 ? null : {}),
    });
    // The cut across the front of its head: a line of light that climbs as it goes round.
    const [p, q] = [way[SLOT]!, way[SLOT + 1]!];
    for (const f of facesOf(up3(ngon(n, p.r), p.y), up3(ngon(n, q.r), q.y))) {
      const w = looks(f);
      if (w[2] > -0.35) continue;
      const H = tall(f);
      const y = (x: number) => H * (0.5 - (x / p.r) * 0.24);
      const strip = (e: number, out: number): V3[] => {
        const at = (s: number, x: number, k: number) => {
          const up = y(x) + k * e;
          return spot(f, H, w, s * wideAt(f, up, H), up, out);
        };
        return [at(0, f.a[0], -1), at(1, f.b[0], -1), at(1, f.b[0], 1), at(0, f.a[0], 1)];
      };
      const k = Math.min(1.1, H * 0.14);
      const [a, b] = [strip(k, 0.08), strip(k * 0.6, 0.15)];
      m.part('slot_edge', o.ring, (t) => quad(t, a[0]!, a[1]!, a[2]!, a[3]!));
      m.part(LAMP, 'shop_glass', (t) => quad(t, b[0]!, b[1]!, b[2]!, b[3]!));
    }
    const collar = (y: number, r: number, k: number) =>
      m.part('collar', o.ring, (t) =>
        lathe(
          t,
          [
            [r * 0.9, y],
            [r + k, y + k * 0.45],
            [r + k, y + k * 0.9],
            [r * 0.9, y + k * 1.35],
          ],
          n,
        ),
      );
    collar(h * 0.05 - R * 0.05, R * 0.95, R * 0.08);
    collar(h * 0.145 - R * 0.05, R * 0.66, R * 0.12);
    collar(h * 0.565, R * 0.48, R * 0.42);
    collar(h * 0.6, R * 0.5, R * 0.22);
    m.part('ball', o.ring, (t) =>
      lathe(
        t,
        [-1, -0.5, 0.5, 1].map((k): P2 => [
          Math.sqrt(1 - k * k) * R * 0.24,
          h * 0.96 + R * 0.19 + k * R * 0.24,
        ]),
        8,
      ),
    );
  },
  host(o) {
    const t: Tris = [];
    const [R, h] = [o.r as number, o.h as number];
    box(t, -99, 99, -2, 0, -99, 99);
    // The shaft its collars go round.
    const line = bishopLine(R, h, 1, 1).map((p): P2 => [p.r * 0.985, p.y]);
    lathe(t, [[0, 0], ...line], o.sides as number);
    return t;
  },
});

/** An hourglass between two plates: glass all round, the sand part run through. */
export const hourglass = piece({
  id: 'off_hourglass',
  name: 'Hourglass',
  shelf: 'walls',
  sits: 'ground',
  params: {
    r: size('Radius', 9, 2, 14),
    h: size('Height', 80, 10, 96),
    neck: size('Neck', 2.5, 0.5, 8),
    sides: count('Sides', 12, 8, 16),
    rows: count('Rows of windows to a bulb', 9, 2, 14),
    sand: count('Rows of sand below', 3, 0, 14),
    left: count('Rows of sand above', 2, 0, 14),
    skin: pick('Frame', SKINS, 'trim'),
  },
  build(o, m) {
    const neck = Math.min(o.neck, o.r * 0.8);
    const half = o.h / 2;
    // One bulb, from its plate to the neck.
    const K = [0, 0.12, 0.34, 0.56, 0.76, 0.92, 1];
    const wide = [0.86, 0.98, 1, 0.8, 0.45, 0.12, 0];
    const lower: Turn[] = K.map((k, i) => ({ r: neck + (o.r - neck) * wide[i]!, y: k * half }));
    const way: Turn[] = [...lower, ...lower.slice(0, -1).reverse().map((p) => ({ r: p.r, y: o.h - p.y }))]; // prettier-ignore
    // Rows as even as the outline allows: about as many to a stretch as its share of the height.
    const n = way.length - 1;
    let below = 0;
    const kinds: Role[][] = [];
    way.forEach((p, i) => {
      if (i === n) return;
      const share = (way[i + 1]!.y - p.y) / half;
      p.rows = Math.max(1, Math.round(share * o.rows));
      kinds[i] = Array.from({ length: p.rows }, () => {
        const low = p.y < half - 0.01;
        if (!low && below < 1000) below = 1000;
        const j = below++;
        // Sand at the foot of the lower bulb, and just over the neck in the upper one.
        return (low ? j < o.sand : j - 1000 < o.left) ? 'shop_glass' : 'glass';
      });
    });
    m.part('wall', o.skin, (t) => {
      const rings = way.map((p) => up3(ngon(o.sides, p.r), p.y));
      shell(t, rings);
    });
    way.forEach((p, i) => {
      if (i === n) return;
      const q = way[i + 1]!;
      for (let j = 0; j < p.rows!; j++) {
        const at = (k: number): V3[] => up3(ngon(o.sides, p.r + (q.r - p.r) * k), p.y + (q.y - p.y) * k);
        for (const f of facesOf(at(j / p.rows!), at((j + 1) / p.rows!))) {
          const W = Math.min(far(f.a, f.b), far(f.c, f.d));
          if (W < 0.6) continue;
          glaze(m, f, {
            rows: 1,
            cols: 1,
            pane: 3,
            side: Math.min(0.22, W * 0.12),
            foot: 0.12,
            head: 0.12,
            post: 0.3,
            band: 0.3,
            gap: 0,
            back: 'none',
            backSkin: 'trim',
            out: 0.1,
            rim: 0.15,
            glass: kinds[i]![j]!,
            second: 'glass',
            pattern: 'plain',
            piers: 'none',
            pierOut: 0.2,
          });
        }
      }
    });
  },
  host: (o) => between(o.h as number),
});

/** A crystal: flat sides, a point set off its middle, glass all over. It shines at its tip. */
export const crystal = piece({
  id: 'off_crystal',
  name: 'Crystal',
  shelf: 'walls',
  sits: 'ground',
  params: {
    r: size('Radius', 5, 1, 12),
    h: size('Height to its shoulder', 70, 2, 100),
    tip: size('Point', 16, 1, 40),
    sides: count('Sides', 6, 4, 8),
    toz: size('Point set back', 1, -4, 4),
    tox: size('Point set across', -1, -4, 4),
    leanx: size('Leans across', 0, -8, 8),
    leanz: size('Leans back', 0, -8, 8),
    swell: size('Swells', 0.5, -2, 3),
    rows: count('Rows of windows', 18, 1, 32),
    cols: count('Panes to a side', 2, 1, 4),
    skin: pick('Colour', SKINS, 'wall'),
    pattern: pick('Pattern', PATTERNS, 'some'),
  },
  build(o, m) {
    const foot = ngon(o.sides, o.r);
    const R = Math.max(0.5, o.r + o.swell);
    const head = ngon(o.sides, R).map(([a, b]): P2 => [a + o.leanx, b + o.leanz]);
    // The shoulder isn't level: each corner a little higher or lower than the next.
    const bump = (i: number) => ((i * 5) % 7) / 7 - 0.4;
    const low = up3(foot, 0);
    const high = head.map(([a, b], i): V3 => [a, o.h + bump(i) * Math.min(o.tip * 0.2, o.h * 0.3), b]);
    const k = R / Math.max(5, o.r);
    const top: V3 = [
      o.leanx + Math.max(-R * 0.6, Math.min(R * 0.6, o.tox * k)),
      o.h + o.tip,
      o.leanz + Math.max(-R * 0.6, Math.min(R * 0.6, o.toz * k)),
    ];
    // Level all the way round up to just under the lowest corner, so the windows lie flat.
    const y = o.h - 0.4 * Math.min(o.tip * 0.2, o.h * 0.3) - 0.2;
    const level = foot.map(([a, b], i): V3 => [
      a + (head[i]![0] - a) * (y / o.h),
      y,
      b + (head[i]![1] - b) * (y / o.h),
    ]);
    m.part(wallName(o.skin), o.skin, (t) => {
      shell(t, [low, level, high]);
      shell(t, [high, high.map(() => top)]);
    });
    for (const f of facesOf(low, level)) {
      glaze(m, f, {
        rows: o.rows,
        cols: o.cols,
        pane: 3,
        side: 0.35,
        foot: 0.2,
        head: 0.1,
        post: 0.3,
        band: 0.7,
        gap: 0,
        back: 'none',
        backSkin: 'trim',
        out: 0.1,
        rim: 0.15,
        glass: 'glass',
        second: 'shop_glass',
        pattern: o.pattern,
        piers: 'none',
        pierOut: 0.2,
      });
    }
    // The point's faces are lit from inside.
    facesOf(
      high,
      high.map(() => top),
    ).forEach((f) => {
      const c = along(along(f.a, f.b, 0.5), top, 1 / 3);
      const n = looks({ a: f.a, b: f.b, c: top, d: top });
      const p = [f.a, f.b, top].map((v) => {
        const q = along(v, c, 0.14);
        return [q[0] + n[0] * PANE, q[1] + n[1] * PANE, q[2] + n[2] * PANE] as V3;
      });
      m.part(LAMP, 'shop_glass', (t) => tri(t, p[0]!, p[1]!, p[2]!));
    });
  },
});

/** A pointed cap of glass, lit from inside: the capstone of a pyramid. */
export const glassTip = piece({
  id: 'off_glass_tip',
  name: 'Glass point',
  shelf: 'roofs',
  sits: 'top',
  params: {
    w: size('Width', 5, 1, 20),
    d: size('Depth', 5, 1, 20),
    h: size('Height', 14, 1, 40),
    rows: count('Rows of panes', 3, 1, 8),
    skin: pick('Frame', SKINS, 'accent'),
  },
  build(o, m) {
    const low = up3(rect(o.w, o.d), 0);
    const top: V3 = [0, o.h, 0];
    m.part('glass_frame', o.skin, (t) => shell(t, [low, low.map(() => top)]));
    for (const f of facesOf(
      low,
      low.map(() => top),
    )) {
      const [H, n] = [tall(f), looks(f)];
      for (let j = 0; j < o.rows; j++) {
        const [y0, y1] = [(j / o.rows) * H + 0.15, ((j + 1) / o.rows) * H - 0.1];
        const e = 0.3;
        const [w0, w1] = [wideAt(f, y0, H), wideAt(f, Math.min(y1, H * 0.985), H)];
        if (w0 < 0.8) continue;
        const [a, b] = [Math.min(e, w0 * 0.2), Math.min(e, w1 * 0.4)];
        m.part(LAMP, 'shop_glass', (t) =>
          quad(
            t,
            spot(f, H, n, a, y0, PANE),
            spot(f, H, n, w0 - a, y0, PANE),
            spot(f, H, n, w1 - b, Math.min(y1, H * 0.985), PANE),
            spot(f, H, n, b, Math.min(y1, H * 0.985), PANE),
          ),
        );
      }
    }
  },
});

/** A tall way in: a frame standing out of a wall round deep glass, its head square, pointed or round. */
export const portal = piece({
  id: 'off_portal',
  name: 'Grand way in',
  shelf: 'doors',
  sits: 'wall',
  params: {
    w: size('Width', 6, 2, 16),
    h: size('Height', 9, 3, 24),
    out: size('Stands out', 1.5, 0.25, 5),
    edge: size('Frame', 0.75, 0.25, 2),
    top: pick('Head', ['square', 'peak', 'round'], 'round'),
    leaves: count('Doors', 2, 1, 4),
    skin: pick('Colour', SKINS, 'trim'),
  },
  build(o, m) {
    const x = o.w / 2;
    const e = Math.min(o.edge, o.w * 0.2, o.h * 0.15);
    const shape = (w: number, h: number): P2[] => {
      if (o.top === 'square') return [[w, h], [-w, h]]; // prettier-ignore
      if (o.top === 'peak') return [[w, h - w * 0.7], [0, h], [-w, h - w * 0.7]]; // prettier-ignore
      const r = Math.min(w, h * 0.6);
      return archOver(2 * w, h - r, r, 6);
    };
    const outer: P2[] = [[x, 0], ...shape(x, o.h), [-x, 0]];
    const inner: P2[] = [[x - e, 0], ...shape(x - e, o.h - e), [-x + e, 0]];
    m.part('portal', o.skin, (t) => {
      const ring = (p: readonly P2[], z: number): V3[] => p.map(([a, b]) => [a, b, z] as V3);
      const [of, ow, nf, nw] = [ring(outer, -o.out), ring(outer, 0), ring(inner, -o.out), ring(inner, 0)];
      for (let i = 0; i + 1 < outer.length; i++) {
        quad(t, of[i + 1]!, ow[i + 1]!, ow[i]!, of[i]!);
        quad(t, nf[i + 1]!, of[i + 1]!, of[i]!, nf[i]!);
        quad(t, nw[i + 1]!, nf[i + 1]!, nf[i]!, nw[i]!);
      }
    });
    const doorH = Math.min(3, o.h * 0.6);
    // Glass over the doors, and the doors.
    const over = shape(x - e, o.h - e).filter(([, b]) => b > doorH + 0.2);
    m.part('storefront_glass', 'shop_glass', (t) =>
      cap(
        t,
        [[x - e, doorH] as P2, ...over, [-x + e, doorH] as P2].map(([a, b]) => [a, b, -PANE] as V3),
        [0, 0, -1],
      ),
    );
    const w = (2 * (x - e)) / o.leaves;
    for (let i = 0; i < o.leaves; i++) {
      const a = -x + e + i * w;
      m.part('door', 'door', (t) => quad(t, [a + w - 0.06, 0, -PANE], [a + 0.06, 0, -PANE], [a + 0.06, doorH - 0.15, -PANE], [a + w - 0.06, doorH - 0.15, -PANE])); // prettier-ignore
      if (w > 1)
        m.part('door_light', 'shop_glass', (t) => quad(t, [a + w - 0.35, 0.8, -PANE - 0.05], [a + 0.35, 0.8, -PANE - 0.05], [a + 0.35, doorH - 0.5, -PANE - 0.05], [a + w - 0.35, doorH - 0.5, -PANE - 0.05])); // prettier-ignore
    }
  },
  host(o) {
    const t: Tris = [];
    box(t, -99, 99, -99, 199, -0.1, 2);
    box(t, -99, 99, -2, 0, -(o.out as number) - 1, 99);
    return t;
  },
});
