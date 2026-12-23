import type { Role } from '../../spec';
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
  prismY,
  prismZ,
  quad,
  tri,
  type P2,
  type Tris,
  type V3,
} from '../geometry';
import { count, pick, piece, size, yes, type Maker } from '../piece';
import { WALL_SKINS, WHICH, outline } from '../walls';

/**
 * The towers' own shelf (batch 3). A tower is hundreds of windows, so its floors come as one piece: walls of
 * nearly any plan, a window every so far along each side, and what gives them depth. A big city is full of
 * towers seen from afar, so every part is made to be kept or left out whole on the skyline: the face of a
 * pier, a cornice or a stack of balconies is one part, and its edges, undersides and floors are others.
 */

/** How far a pane stands off what is behind it, as the kit's own windows do. */
const GLASS = 0.06;
/** How far a window's flat surround stands off the wall. */
const CARD = 0.03;
/** How wide a surround is. */
const RIM = 0.14;
/** Glass at the top of a tower that is lit nearly every night, all of a part at once: a crown is a lamp. */
const LAMP = 'sky_lobby';

// ---------------------------------------------------------------- walls to hang things on

/** One upright side of a plan: `at` gives the point `s` metres along it, `y` up and `o` out. */
interface Side {
  l: number;
  /** Which way it looks: outward, along x and z. */
  n: P2;
  at(s: number, y: number, o: number): V3;
}

/** The sides of a plan, in order, each the way it is seen from outside. */
function sidesOf(p: readonly P2[]): Side[] {
  const line = plan(p);
  return line.map((a, i) => {
    const b = line[(i + 1) % line.length]!;
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const u: P2 = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    const n: P2 = [-u[1], u[0]];
    return { l, n, at: (s, y, o) => [a[0] + u[0] * s + n[0] * o, y, a[1] + u[1] * s + n[1] * o] };
  });
}

/** A flat face lying on a side, `o` out from it. */
function face(t: Tris, f: Side, s0: number, s1: number, y0: number, y1: number, o: number): void {
  quad(t, f.at(s0, y0, o), f.at(s1, y0, o), f.at(s1, y1, o), f.at(s0, y1, o));
}

/** The edges of something standing out of a side: its two cheeks, and its top and underside if they show. */
function edges(
  t: Tris,
  f: Side,
  [s0, s1, y0, y1]: readonly [number, number, number, number],
  o: number,
  from = 0,
  ends: 'both' | 'top' | 'none' = 'both',
): void {
  quad(t, f.at(s0, y0, from), f.at(s0, y0, o), f.at(s0, y1, o), f.at(s0, y1, from));
  quad(t, f.at(s1, y0, o), f.at(s1, y0, from), f.at(s1, y1, from), f.at(s1, y1, o));
  if (ends !== 'none') quad(t, f.at(s0, y1, o), f.at(s1, y1, o), f.at(s1, y1, from), f.at(s0, y1, from));
  if (ends === 'both') quad(t, f.at(s0, y0, from), f.at(s1, y0, from), f.at(s1, y0, o), f.at(s0, y0, o));
}

/** A ledge round a plan: its face in one part, its sloped underside and its top in others, side by side. */
function ledge(
  m: Maker,
  p: readonly P2[],
  y: number,
  o: { h: number; out: number; skin: Role; name?: string },
): void {
  const line = plan(p);
  const over = offset(line, o.out);
  const foot = y + o.h * 0.35;
  const top = y + o.h;
  line.forEach((a, i) => {
    const k = (i + 1) % line.length;
    const [b, c, d] = [line[k]!, over[k]!, over[i]!];
    m.part(o.name ?? 'cornice', o.skin, (t) =>
      quad(t, [d[0], foot, d[1]], [c[0], foot, c[1]], [c[0], top, c[1]], [d[0], top, d[1]]),
    );
    // In lengths too short for the skyline, where its face alone is enough.
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 7);
    const along = (p: P2, q: P2, f: number, up: number): V3 => [
      p[0] + (q[0] - p[0]) * f,
      up,
      p[1] + (q[1] - p[1]) * f,
    ];
    for (let j = 0; j < n; j++)
      m.part('cornice_lip', o.skin, (t) => {
        const [f, g] = [j / n, (j + 1) / n];
        quad(t, along(a, b, f, y), along(a, b, g, y), along(d, c, g, foot), along(d, c, f, foot));
        quad(t, along(d, c, f, top), along(d, c, g, top), along(a, b, g, top), along(a, b, f, top));
      });
  });
}

/** What runs round the edge of a flat roof: a coping, or a clipped hedge. */
function roofEdge(m: Maker, p: readonly P2[], y: number, what: string, skin: Role): void {
  if (what === 'none') return;
  const line = plan(p);
  const hedge = what === 'hedge';
  const rise = hedge ? 0.8 : 0.45;
  // From the outer foot over the top to the inner foot.
  const rings = (
    hedge
      ? [
          [-0.15, 0],
          [-0.25, rise],
          [-0.75, rise],
          [-0.85, 0],
        ]
      : [
          [0, 0],
          [0, rise],
          [-0.35, rise],
          [-0.35, 0],
        ]
  ).map(([by, up]) => offset(line, by!).map(([x, z]) => [x, y + up!, z] as V3));
  line.forEach((_, i) => {
    const k = (i + 1) % line.length;
    const lay = (t: Tris, j: number) =>
      quad(t, rings[j]![i]!, rings[j]![k]!, rings[j + 1]![k]!, rings[j + 1]![i]!);
    const [name, role]: [string, Role] = hedge ? ['roof_hedge', 'hedge'] : ['coping', skin];
    m.part(name, role, (t) => {
      for (const j of [0, 1, 2]) lay(t, j);
    });
  });
}

// ---------------------------------------------------------------- windows by the hundred

export const TOWER_FRAMES = ['none', 'card', 'strip', 'floor'] as const;
export const TOWER_PLANS = ['box', 'cut', 'round', 'tube', 'wedge', 'folded'] as const;
export const TOWER_SIDES = ['all', 'front', 'back', 'sides', 'ends', 'not_front'] as const;
const NO_SKIN = ['none', ...WALL_SKINS] as const;

interface Dress {
  floors: number;
  storey: number;
  /** How wide and how tall a window is, and how high its sill. */
  win: number;
  high: number;
  sill: number;
  /** From the middle of one window to the next. */
  apart: number;
  pairs: boolean;
  /** Panes edge to edge instead, each about `win` wide. */
  fill: boolean;
  /** Storeys one pane spans, a panel across it at each floor. */
  join: number;
  frame: string;
  frameSkin: Role;
  bars: string;
  /** A crown's windows, lit together nearly every night. */
  lamp: boolean;
  piers: string;
  life: string;
  on: string;
  /** Left clear in the middle of a side (for balconies, a stair tower …), and of which sides. */
  gap: number;
  gapOn: string;
}

/** Where a row of windows stands along a side `l` long, `gap` metres of its middle left clear. */
function columns(l: number, o: Pick<Dress, 'win' | 'apart' | 'pairs' | 'fill'>, gap = 0): P2[] {
  if (gap > 0) {
    const half = columns((l - gap) / 2, o);
    return [...half, ...half.map(([a, b]) => [l - b, l - a] as P2).reverse()];
  }
  if (o.fill) {
    const room = l - 0.3;
    if (room < 0.6) return [];
    const n = Math.max(1, Math.round(room / (o.win + 0.2)));
    const w = (room - 0.2 * (n - 1)) / n;
    return Array.from({ length: n }, (_, i) => [0.15 + i * (w + 0.2), 0.15 + i * (w + 0.2) + w] as P2);
  }
  const one = o.pairs ? o.win * 2 + 0.35 : o.win;
  const n = Math.floor((l - 0.5 - one) / Math.max(o.apart, one + 0.2) + 1e-6) + 1;
  if (l < one + 0.4) return [];
  const out: P2[] = [];
  for (let i = 0; i < n; i++) {
    const c = l / 2 + (i - (n - 1) / 2) * Math.max(o.apart, one + 0.2);
    if (o.pairs) out.push([c - one / 2, c - one / 2 + o.win], [c + one / 2 - o.win, c + one / 2]);
    else out.push([c - one / 2, c + one / 2]);
  }
  return out;
}

const looksAlong = (f: Side, on: string): boolean => {
  if (on === 'all') return true;
  if (on === 'front') return f.n[1] < -0.9;
  if (on === 'back') return f.n[1] > 0.9;
  if (on === 'sides') return Math.abs(f.n[0]) > 0.9;
  if (on === 'ends') return Math.abs(f.n[1]) > 0.9;
  return f.n[1] > -0.9;
};

/** Every window of a run of storeys, and what stands between them. `clear` says where one may go. */
function dress(
  m: Maker,
  p: readonly P2[],
  y0: number,
  o: Dress,
  clear: (f: Side, s0: number, s1: number, y0: number, y1: number) => boolean = () => true,
): void {
  const top = y0 + o.floors * o.storey;
  // A window stays within its storey, whatever is asked.
  const high = Math.min(o.high, o.storey - o.sill - 0.2);
  let nth = 0;
  for (const f of sidesOf(p)) {
    if (!looksAlong(f, o.on)) continue;
    const cols = columns(f.l, o, looksAlong(f, o.gapOn) ? o.gap : 0);
    if (!cols.length) continue;
    const deep = o.frame === 'strip' || o.frame === 'floor' ? 0.12 : 0;
    const pane = deep + GLASS + (o.frame === 'card' ? 0.02 : 0);
    if (o.frame === 'strip')
      for (const [a, b] of cols) {
        const [s0, s1] = [a - RIM, b + RIM];
        m.part('window_strip', o.frameSkin, (t) => face(t, f, s0, s1, y0, top, deep));
        m.part('strip_edge', o.frameSkin, (t) => edges(t, f, [s0, s1, y0, top], deep, 0, 'none'));
      }
    const step = Math.max(1, o.join) * o.storey;
    const rows = Math.ceil(o.floors / Math.max(1, o.join));
    for (let j = 0; j < rows; j++) {
      const at = y0 + j * step + o.sill;
      const spans = Math.min(o.join, o.floors - j * o.join);
      const up = at + (spans - 1) * o.storey + high;
      if (o.frame === 'floor') {
        // One course behind each unbroken run of windows.
        const runs: P2[][] = [[]];
        for (const c of cols)
          if (clear(f, c[0], c[1], at, up)) runs[runs.length - 1]!.push(c);
          else runs.push([]);
        for (const run of runs) {
          if (!run.length) continue;
          const [s0, s1] = [run[0]![0] - RIM, run[run.length - 1]![1] + RIM];
          m.part('window_course', o.frameSkin, (t) => face(t, f, s0, s1, at - RIM, up + RIM, deep));
          m.part('strip_edge', o.frameSkin, (t) => edges(t, f, [s0, s1, at - RIM, up + RIM], deep));
        }
      }
      for (const [a, b] of cols) {
        if (!clear(f, a, b, at, up)) continue;
        // A pattern of its own that never lines up with the floors: 1 in 5, 1 in 7.
        nth++;
        const inside = (fn: () => void) => (o.lamp ? fn() : m.in('window', fn));
        inside(() => {
          m.part(o.lamp ? LAMP : 'window_glass', 'glass', (t) => face(t, f, a, b, at, up, pane));
          if (o.bars !== 'none')
            m.part('window_frame', 'frame', (t) => {
              const n = o.bars === 'thirds' ? 3 : o.bars === 'rail' ? 1 : 2;
              for (let i = 1; i < n; i++) {
                const c = a + ((b - a) * i) / n;
                face(t, f, c - 0.07, c + 0.07, at, up, pane + 0.04);
              }
              if (o.bars === 'cross' || o.bars === 'rail') {
                const y = at + (up - at) * 0.62;
                face(t, f, a, b, y - 0.06, y + 0.06, pane + 0.045);
              }
            });
          if (o.frame === 'card')
            m.part('window_card', 'frame', (t) => face(t, f, a - RIM, b + RIM, at - RIM, up + RIM, CARD));
          if ((o.life === 'blinds' || o.life === 'both') && (nth * 7) % 11 < 3)
            m.part('window_frame', 'trim', (t) => face(t, f, a, b, up - high * 0.42, up, pane + 0.03));
        });
        for (let k = 1; k < spans; k++) {
          const y = at + (k - 1) * o.storey + high;
          m.part('spandrel', o.frameSkin, (t) => face(t, f, a, b, y, y + o.storey - high, pane + 0.04));
        }
        if ((o.life === 'boxes' || o.life === 'both') && (nth * 5) % 13 < 3) {
          const s = [a - 0.05, b + 0.05, at - 0.3, at + 0.05] as const;
          m.part('flower_box', nth % 2 ? 'sign' : 'awning', (t) => {
            face(t, f, s[0], s[1], s[2], s[3], 0.42);
            edges(t, f, s, 0.42);
          });
        }
      }
    }
    if (o.piers !== 'none') {
      // One between each two windows, and one at each end.
      const mids = cols.slice(1).map((c, i) => (c[0] + cols[i]![1]) / 2);
      const gaps = cols.slice(1).map((c, i) => c[0] - cols[i]![1]);
      const wide = Math.min(0.5, ...gaps.map((g) => g - 0.2));
      const reach = (cols.length > 1 ? Math.max(...gaps) : o.apart - (cols[0]![1] - cols[0]![0])) / 2;
      const ends = [
        Math.max(0.27, cols[0]![0] - reach),
        Math.min(f.l - 0.27, cols[cols.length - 1]![1] + reach),
      ];
      if (wide >= 0.2)
        for (const c of [ends[0]!, ...mids, ends[1]!]) {
          const [s0, s1] = [c - wide / 2, c + wide / 2];
          m.part('pier', o.piers as Role, (t) => face(t, f, s0, s1, y0, top, 0.32));
          m.part('pier_edge', o.piers as Role, (t) => edges(t, f, [s0, s1, y0, top], 0.32, 0, 'both'));
        }
    }
  }
}

/** The settings every run of tower windows has. */
const windows = {
  floors: count('Storeys', 6, 1, 30),
  storey: size('Height of a storey', 3, 2.5, 6),
  win: size('Windows’ width', 1.5, 0.5, 6),
  high: size('Windows’ height', 1.75, 0.5, 5),
  sill: size('Height of the sill', 0.75, 0, 2, 0.05),
  apart: size('Windows apart', 2.75, 1, 10, 0.05),
  pairs: yes('In pairs', false),
  fill: yes('Edge to edge', false),
  join: count('Storeys to a pane', 1, 1, 4),
  frame: pick('Behind the windows', TOWER_FRAMES, 'card'),
  frameSkin: pick('Its colour', WALL_SKINS, 'trim'),
  bars: pick('Bars', ['none', 'middle', 'thirds', 'cross', 'rail'], 'none'),
  lamp: yes('Lit every night', false),
  piers: pick('Piers between', NO_SKIN, 'none'),
  life: pick('Signs of life', ['none', 'blinds', 'boxes', 'both'], 'none'),
  on: pick('Windows on', TOWER_SIDES, 'all'),
  gap: size('Left clear in the middle', 0, 0, 20),
  gapOn: pick('… of', TOWER_SIDES, 'front'),
} as const;

/** A tower's plan. `r` is the size of the corners, the roundness of a wedge's nose or the depth of a fold. */
export function towerPlan(o: {
  plan: string;
  w: number;
  d: number;
  r: number;
  sides: number;
  which: string;
}): P2[] {
  const [x, z] = [o.w / 2, o.d / 2];
  if (o.plan === 'tube')
    return ngon(o.sides, 1).map(
      ([a, b]) => [a * x * Math.cos(Math.PI / o.sides), b * z * Math.cos(Math.PI / o.sides)] as P2,
    );
  if (o.plan === 'wedge') {
    const r = Math.min(o.r, x * 0.8, z);
    return plan([
      [x, z],
      [-x, z],
      [-x, z - Math.min(2, z / 2)],
      [-r, -z + r],
      [-r * 0.42, -z],
      [r * 0.42, -z],
      [r, -z + r],
      [x, z - Math.min(2, z / 2)],
    ]);
  }
  if (o.plan === 'folded') {
    // The front and the back go in and out like a folded paper, starting and ending out.
    const n = Math.max(2, Math.round(o.w / 5));
    const r = Math.min(o.r, z / 2);
    const front: P2[] = [];
    for (let i = 0; i <= n * 2; i++) front.push([-x + (o.w * i) / (n * 2), -z + (i % 2 ? 0 : r)]);
    return plan([...front, ...front.map(([a, b]) => [-a, -b] as P2)]);
  }
  const corner = o.plan === 'cut' ? 'cut' : o.plan === 'round' ? 'round' : 'square';
  return outline({ w: o.w, d: o.d, corner, which: o.which, r: o.r });
}

const shape = {
  plan: pick('Shape', TOWER_PLANS, 'box'),
  w: size('Width', 12, 2, 32),
  d: size('Depth', 12, 2, 32),
  r: size('Corners', 2, 0.25, 8),
  sides: count('Sides, if a tube', 12, 6, 16),
  which: pick('Which corners', WHICH, 'all'),
} as const;

/** A run of a tower's storeys: walls, every window, the piers between them, a cornice and what edges its roof. */
export const towerFloors = piece({
  id: 'tow_floors',
  name: 'Tower floors',
  shelf: 'walls',
  sits: 'ground',
  params: {
    ...shape,
    ...windows,
    skin: pick('Colour', WALL_SKINS, 'wall'),
    top: pick('On top', ['paving', 'grass', 'metal', 'wood', 'roof', 'wall'], 'paving'),
    over: size('Wall above the windows', 0, 0, 6),
    cornice: size('Cornice', 0, 0, 3, 0.05),
    out: size('Cornice stands out', 0.4, 0.1, 1.5, 0.05),
    lines: count('A line every … storeys', 0, 0, 15),
    lineSkin: pick('Lines’ colour', WALL_SKINS, 'trim'),
    edge: pick('Edge of the roof', ['none', 'coping', 'hedge'], 'none'),
  },
  build(o, m) {
    const p = towerPlan(o);
    const h = o.floors * o.storey + o.over;
    m.part(o.skin === 'wall_alt' ? 'wall_alt' : 'wall', o.skin, (t) => {
      if (o.plan === 'box')
        box(t, -o.w / 2, o.w / 2, 0, h, -o.d / 2, o.d / 2, o.top === 'wall' ? [] : ['y+']);
      else prismY(t, p, 0, h, o.top === 'wall' ? {} : { open: 'end' });
    });
    if (o.top !== 'wall')
      m.part(o.top === 'grass' ? 'roof_garden' : 'roof_deck', o.top as Role, (t) =>
        cap(
          t,
          p.map(([x, z]) => [x, h, z] as V3),
          [0, 1, 0],
        ),
      );
    dress(m, p, 0, o as Dress);
    if (o.lines)
      for (let k = o.lines; k < o.floors; k += o.lines)
        ledge(m, p, k * o.storey - 0.3, { h: 0.5, out: 0.35, skin: o.lineSkin, name: 'string_course' });
    if (o.cornice > 0.2) ledge(m, p, h - o.cornice, { h: o.cornice, out: o.out, skin: 'trim' });
    roofEdge(m, p, h, o.edge, 'trim');
  },
});

// ---------------------------------------------------------------- balconies

/**
 * A stack of balconies, one a storey. Each has a floor, a front with thickness and a door behind it. Between
 * two walls that run the whole way up they are part of the building, and cost half as much.
 */
export const towerBalconies = piece({
  id: 'tow_balconies',
  name: 'Stack of balconies',
  shelf: 'balconies',
  sits: 'wall',
  params: {
    w: size('Width of one', 3, 1.5, 12),
    out: size('Stands out', 1.25, 0.5, 4),
    floors: count('Storeys', 6, 1, 30),
    storey: size('Height of a storey', 3, 2.5, 6),
    bays: count('Side by side', 1, 1, 8),
    front: size('Height of the front', 1, 0.5, 2),
    skin: pick('Fronts', ['accent', 'trim', 'wall', 'wall_alt', 'glass', 'awning', 'sign', 'wood'], 'accent'),
    floor: pick('Floors', ['trim', 'wall', 'wall_alt', 'accent', 'wood', 'metal'], 'trim'),
    walls: pick('Between walls', NO_SKIN, 'trim'),
    wall: size('Walls’ thickness', 0.5, 0.25, 1),
    plants: count('Plants on every … one', 0, 0, 6),
    lid: yes('Roof over the last', true),
    door: size('Doors’ width', 2, 1, 10),
  },
  build(o, m) {
    const between = o.walls !== 'none';
    const thick = 0.16;
    const slab = 0.25;
    const pitch = o.w + (between ? o.wall : 0.6);
    const left = (-pitch * (o.bays - 1)) / 2;
    const top = o.floors * o.storey;
    const h = o.front + slab;
    const f: Side = { l: 1, n: [0, -1], at: (s, y, z) => [-s, y, -z] };
    for (let b = 0; b < o.bays; b++) {
      const c = -(left + b * pitch);
      const [x0, x1] = [c - o.w / 2, c + o.w / 2];
      // All the fronts of a stack are one part, long enough to stay on the skyline.
      m.part('balcony_fronts', o.skin, (t) => {
        const e = between ? 0 : 0.03;
        for (let k = 0; k < o.floors; k++)
          face(t, f, x0 - e, x1 + e, k * o.storey + slab, k * o.storey + h - 0.16, o.out + 0.03);
      });
      for (let k = 0; k < o.floors; k++) {
        const y = k * o.storey;
        const inner = o.out - thick;
        m.part('balcony_floor', o.floor, (t) => {
          const e = between ? 0 : 0.06;
          face(t, f, x0 - e, x1 + e, y - 0.02, y + slab, o.out + 0.06);
          // Its floor, its underside, and its ends where they show.
          const [a, z, hi, lo] = [x0 - e, x1 + e, y + slab, y - 0.02];
          quad(t, f.at(a, hi, o.out + 0.06), f.at(z, hi, o.out + 0.06), f.at(z, hi, 0), f.at(a, hi, 0));
          quad(t, f.at(a, lo, 0), f.at(z, lo, 0), f.at(z, lo, o.out + 0.06), f.at(a, lo, o.out + 0.06));
          if (!between) edges(t, f, [a, z, lo, hi], o.out + 0.06, 0, 'none');
        });
        const hi = y + h;
        if (!between)
          m.part('balcony_side', o.skin, (t) =>
            edges(t, f, [x0 - 0.03, x1 + 0.03, y + slab, hi - 0.16], o.out + 0.03, 0, 'none'),
          );
        m.part('balcony_rail', o.floor, (t) => {
          // The front itself, pale, with the colour laid on it: its outside, its top and its inside.
          face(t, f, x0, x1, y + slab, hi, o.out);
          quad(t, f.at(x0, hi, o.out), f.at(x1, hi, o.out), f.at(x1, hi, inner), f.at(x0, hi, inner));
          quad(
            t,
            f.at(x1, y + slab, inner),
            f.at(x0, y + slab, inner),
            f.at(x0, hi, inner),
            f.at(x1, hi, inner),
          );
          if (between) return;
          for (const [s, q] of [
            [x0, x0 + thick],
            [x1, x1 - thick],
          ] as const) {
            const first = s === x0;
            const lay = (a: V3, b: V3, d: V3, e: V3) => (first ? quad(t, a, b, d, e) : quad(t, b, a, e, d));
            lay(f.at(s, y + slab, 0), f.at(s, y + slab, o.out), f.at(s, hi, o.out), f.at(s, hi, 0));
            lay(f.at(q, y + slab, inner), f.at(q, y + slab, 0), f.at(q, hi, 0), f.at(q, hi, inner));
            lay(f.at(s, hi, 0), f.at(s, hi, inner), f.at(q, hi, inner), f.at(q, hi, 0));
          }
        });
        m.in('window', () => {
          const w = Math.min(o.door, o.w - 0.5) / 2;
          const [a, z] = [y + slab + 0.05, Math.min(y + slab + 2.05, y + o.storey - 0.3)];
          m.part('window_glass', 'glass', (t) => face(t, f, c - w, c + w, a, z, GLASS + 0.02));
          m.part('window_card', 'frame', (t) => face(t, f, c - w - 0.12, c + w + 0.12, a, z + 0.12, CARD));
        });
        if (o.plants && (k + b) % o.plants === 0)
          m.part('balcony_plants', 'hedge', (t) => {
            const [a, z, lo, hi] = [x0 + 0.15, x1 - 0.15, y + h - 0.02, y + h + 0.45];
            face(t, f, a, z, lo, hi, o.out + 0.12);
            edges(t, f, [a, z, lo, hi], o.out + 0.12, o.out - 0.35, 'both');
            quad(
              t,
              f.at(z, lo, o.out - 0.35),
              f.at(a, lo, o.out - 0.35),
              f.at(a, hi, o.out - 0.35),
              f.at(z, hi, o.out - 0.35),
            );
          });
      }
      if (o.lid)
        m.part('balcony_roof', o.floor, (t) => {
          const e = between ? 0 : 0.06;
          face(t, f, x0 - e, x1 + e, top - 0.02, top + 0.3, o.out + 0.1);
          edges(t, f, [x0 - e, x1 + e, top - 0.02, top + 0.3], o.out + 0.1);
        });
    }
    if (between)
      for (let b = 0; b <= o.bays; b++) {
        const c = -(left + (b - 0.5) * pitch);
        const [a, z] = [c - o.wall / 2, c + o.wall / 2];
        m.part('balcony_wall', o.walls as Role, (t) => {
          face(t, f, a, z, 0, top + 0.3, o.out + 0.2);
          edges(t, f, [a, z, 0, top + 0.3], o.out + 0.2);
        });
      }
  },
});

/** Balconies that wrap a corner, one a storey: the corner of the walls is at 0, the building to +x and +z. */
export const towerCornerBalconies = piece({
  id: 'tow_corner_balconies',
  name: 'Corner balconies',
  shelf: 'balconies',
  sits: 'wall',
  params: {
    w: size('Along the front', 4, 1.5, 14),
    d: size('Along the side', 4, 1.5, 14),
    out: size('Stands out', 1.5, 0.5, 3),
    floors: count('Storeys', 6, 1, 30),
    storey: size('Height of a storey', 3, 2.5, 6),
    front: size('Height of the front', 1, 0.5, 2),
    round: yes('Rounded', false),
    skin: pick('Fronts', ['accent', 'trim', 'wall', 'wall_alt', 'glass', 'awning', 'sign', 'wood'], 'accent'),
    floor: pick('Floors', ['trim', 'wall', 'wall_alt', 'accent', 'wood', 'metal'], 'trim'),
    plants: count('Plants on every … one', 0, 0, 6),
    lid: yes('Roof over the last', true),
  },
  build(o, m) {
    // The way round, from the far end of the front to the far end of the side, the building on its left.
    const round = (by: number): P2[] => {
      const k = o.round ? Math.min(o.out + 1, o.w * 0.6, o.d * 0.6) : 0;
      const e = -by;
      return [
        [o.w, 0],
        [o.w, e],
        ...((k
          ? [
              [k + e, e],
              [k * 0.29 + e, k * 0.29 + e],
              [e, k + e],
            ]
          : [[e, e]]) as P2[]),
        [e, o.d],
        [0, o.d],
      ];
    };
    const thick = 0.16;
    const slab = 0.25;
    const [out, lip] = [round(o.out), round(o.out + 0.06)];
    const inside = round(o.out - thick);
    const panel = round(o.out + 0.03);
    // The stretches of the front, one after another round the corner; a part each, so they drop off the skyline.
    const runs = out.length - 3;
    const wall = (t: Tris, a: P2[], b: P2[], y0: number, y1: number, flip = false, only = -1) => {
      for (let i = 1; i + 2 < a.length; i++) {
        if (only >= 0 && i !== only) continue;
        const [p, q, r, s] = [a[i]!, a[i + 1]!, b[i + 1]!, b[i]!];
        const [A, B, C, D]: V3[] = [
          [p[0], y0, p[1]],
          [q[0], y0, q[1]],
          [r[0], y1, r[1]],
          [s[0], y1, s[1]],
        ];
        if (flip) quad(t, B!, A!, D!, C!);
        else quad(t, A!, B!, C!, D!);
      }
    };
    const flat = (t: Tris, line: P2[], y: number, up: number, i: number) => {
      // From the walls' corner out to one stretch of the front, and to the wall at either end.
      const ring: P2[] = [[0, 0], line[i]!, line[i + 1]!];
      if (i === 1) ring.splice(1, 0, line[0]!);
      if (i === runs) ring.push(line[i + 2]!);
      cap(
        t,
        ring.map(([x, z]) => [x, y, z] as V3),
        [0, up, 0],
      );
    };
    const ends = (t: Tris, by0: number, by1: number, y0: number, y1: number, i: number) => {
      if (i === 1) quad(t, [o.w, y0, -by1], [o.w, y0, -by0], [o.w, y1, -by0], [o.w, y1, -by1]);
      if (i === runs) quad(t, [-by0, y0, o.d], [-by1, y0, o.d], [-by1, y1, o.d], [-by0, y1, o.d]);
    };
    m.part('balcony_fronts', o.skin, (t) => {
      for (let k = 0; k < o.floors; k++)
        wall(t, panel, panel, k * o.storey + slab, k * o.storey + slab + o.front - 0.16);
    });
    for (let k = 0; k <= o.floors; k++) {
      const y = k * o.storey;
      const last = k === o.floors;
      if (last && !o.lid) break;
      for (let i = 1; i <= runs; i++)
        m.part(last ? 'balcony_roof' : 'balcony_floor', o.floor, (t) => {
          wall(t, lip, lip, y - 0.02, y + slab, false, i);
          flat(t, lip, y + slab, 1, i);
          flat(t, lip, y - 0.02, -1, i);
          ends(t, o.out + 0.06, 0, y - 0.02, y + slab, i);
        });
      if (last) break;
      const hi = y + slab + o.front;
      for (let i = 1; i <= runs; i++)
        m.part('balcony_rail', o.floor, (t) => {
          wall(t, out, out, y + slab, hi, false, i);
          wall(t, inside, inside, y + slab, hi, true, i);
          const [p, q, r, s] = [out[i]!, out[i + 1]!, inside[i + 1]!, inside[i]!];
          quad(t, [p[0], hi, p[1]], [q[0], hi, q[1]], [r[0], hi, r[1]], [s[0], hi, s[1]]);
          ends(t, o.out, o.out - thick, y + slab, hi, i);
        });
      const f: Side = { l: 1, n: [0, -1], at: (s, v, z) => [-s, v, -z] };
      const g: Side = { l: 1, n: [-1, 0], at: (s, v, z) => [-z, v, s] };
      for (const [side, long] of [
        [f, -o.w],
        [g, o.d],
      ] as const)
        m.in('window', () => {
          const w = Math.min(1.1, Math.abs(long) / 2 - 0.4);
          const c = long / 2;
          const [a, z] = [y + slab + 0.05, Math.min(y + slab + 2.05, y + o.storey - 0.3)];
          m.part('window_glass', 'glass', (t) => face(t, side, c - w, c + w, a, z, GLASS + 0.02));
          m.part('window_card', 'frame', (t) => face(t, side, c - w - 0.12, c + w + 0.12, a, z + 0.12, CARD));
        });
      if (o.plants && k % o.plants === 0)
        m.part('balcony_plants', 'hedge', (t) => {
          const at = -(o.w * 0.5 + 0.2);
          const s = [-o.w + 0.2, at + o.w * 0.35, hi - 0.02, hi + 0.45] as const;
          face(t, f, s[0], s[1], s[2], s[3], o.out + 0.12);
          edges(t, f, s, o.out + 0.12, o.out - 0.35);
          quad(
            t,
            f.at(s[1], s[2], o.out - 0.35),
            f.at(s[0], s[2], o.out - 0.35),
            f.at(s[0], s[3], o.out - 0.35),
            f.at(s[1], s[3], o.out - 0.35),
          );
        });
    }
  },
  host() {
    // Both walls, and the three centimetres a door's flat surround stands off the side one.
    const t: Tris = [];
    box(t, -0.035, 99, -2, 199, 0, 99);
    return t;
  },
});

// ---------------------------------------------------------------- shapes that turn, open and step

/** A tower whose every storey is turned a little further than the one below. */
export const towerTwist = piece({
  id: 'tow_twist',
  name: 'Twisting floors',
  shelf: 'walls',
  sits: 'ground',
  params: {
    w: size('Width', 13, 4, 24),
    d: size('Depth', 13, 4, 24),
    r: size('Corners', 1.5, 0, 6),
    floors: count('Storeys', 20, 2, 30),
    storey: size('Height of a storey', 3, 2.5, 6),
    turn: count('Turned in all, in degrees', 90, 0, 180),
    panes: count('Panes a side', 3, 1, 6),
    skin: pick('Colour', WALL_SKINS, 'wall'),
    edge: pick('Floors’ edges', NO_SKIN, 'trim'),
  },
  build(o, m) {
    const corner = o.r < 0.25 ? 'square' : 'cut';
    const base = outline({ w: o.w, d: o.d, corner, which: 'all', r: o.r });
    for (let k = 0; k < o.floors; k++) {
      const a = ((o.turn * (k / Math.max(1, o.floors - 1)) - o.turn / 2) * Math.PI) / 180;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      const p = plan(base.map(([x, z]) => [x * c - z * s, x * s + z * c] as P2));
      const [y0, y1] = [k * o.storey, (k + 1) * o.storey];
      m.part(o.skin === 'wall_alt' ? 'wall_alt' : 'wall', o.skin, (t) => prismY(t, p, y0, y1));
      for (const f of sidesOf(p)) {
        if (f.l < o.r * 1.5) continue;
        const gap = 0.3;
        const w = (f.l - 0.9 - gap * (o.panes - 1)) / o.panes;
        for (let i = 0; i < o.panes; i++) {
          const x = 0.45 + i * (w + gap);
          m.in('window', () =>
            m.part('window_glass', 'glass', (t) => face(t, f, x, x + w, y0 + 0.75, y1 - 0.4, GLASS)),
          );
        }
        if (o.edge !== 'none')
          for (const [s0, s1] of [
            [0.1, f.l / 2],
            [f.l / 2, f.l - 0.1],
          ] as const)
            m.part('floor_edge', o.edge as Role, (t) => {
              face(t, f, s0, s1, y0 + 0.02, y0 + 0.4, 0.3);
              const e: Tris = [];
              edges(e, f, [s0, s1, y0 + 0.02, y0 + 0.4], 0.3);
              // Its two cheeks come first: the one in the middle, where the halves meet, isn't needed.
              const cheek = e.length / 4;
              for (const v of s0 > 0.1 ? e.slice(cheek) : [...e.slice(0, cheek), ...e.slice(cheek * 2)])
                t.push(v);
            });
      }
    }
  },
});

/** A slab with a great round hole right through it. */
export const towerMoonGate = piece({
  id: 'tow_moon_gate',
  name: 'Slab with a round hole',
  shelf: 'walls',
  sits: 'ground',
  params: {
    w: size('Width', 22, 8, 32),
    d: size('Depth', 11, 3, 24),
    hole: size('Hole’s radius', 7, 2, 14),
    up: size('Hole’s middle, up', 30, 4, 80),
    rim: size('Rim', 0.75, 0.25, 2),
    ...windows,
    // Nothing runs the whole way up: it would cross the hole.
    frame: pick('Behind the windows', ['none', 'card', 'floor'], 'card'),
    piers: pick('Piers between', ['none'], 'none'),
    skin: pick('Colour', WALL_SKINS, 'wall'),
    lining: pick('Hole’s colour', WALL_SKINS, 'trim'),
    top: pick('On top', ['paving', 'grass', 'metal', 'wood'], 'paving'),
    cornice: size('Cornice', 0, 0, 3, 0.05),
    edge: pick('Edge of the roof', ['none', 'coping', 'hedge'], 'none'),
  },
  build(o, m) {
    const h = o.floors * o.storey;
    const [x, z] = [o.w / 2, o.d / 2];
    // The hole keeps clear of the ground, the sides and the cornice.
    const under = Math.max(1.5, h - o.cornice);
    const r = Math.max(0.2, Math.min(o.hole, x - o.rim - 0.5, under / 2 - o.rim - 0.3));
    const c = Math.min(under - r - o.rim - 0.3, Math.max(r + o.rim + 0.5, o.up));
    const n = 16;
    const circle = (R: number): P2[] =>
      Array.from({ length: n }, (_, i) => {
        const [a, b] = cosSin((i * 4) / n);
        return [a * R, b * R + c] as P2;
      });
    const hole = circle(r);
    m.part(o.skin === 'wall_alt' ? 'wall_alt' : 'wall', o.skin, (t) => {
      box(t, -x, x, 0, h, -z, z, ['z-', 'z+', 'y+']);
      // Each face in two halves, over and under the middle of the hole.
      const low: P2[] = [[-x, 0], [x, 0], [x, c], ...[...hole.slice(n / 2), hole[0]!].reverse(), [-x, c]];
      const high: P2[] = [[x, c], [x, h], [-x, h], [-x, c], ...hole.slice(0, n / 2 + 1).reverse()];
      for (const f of [-1, 1])
        for (const part of [low, high])
          cap(
            t,
            part.map(([a, b]) => [a, b, f * z] as V3),
            [0, 0, f],
          );
      // Its lining looks inward, at whoever flies through.
      loft(t, [hole.map(([a, b]) => [a, b, z] as V3), hole.map(([a, b]) => [a, b, -z] as V3)]);
    });
    // A rim round the hole on both faces.
    const over = circle(r + o.rim);
    const e = 0.4;
    for (const f of [-1, 1])
      m.part('moon_rim', o.lining, (t) => {
        const ring = (p: P2[], by: number) => p.map(([a, b]) => [a, b, f * (z + by)] as V3);
        const rings = [ring(over, 0), ring(over, e), ring(hole, e), ring(hole, 0)];
        loft(t, f > 0 ? rings : rings.reverse());
      });
    m.part(o.top === 'grass' ? 'roof_garden' : 'roof_deck', o.top as Role, (t) =>
      quad(t, [-x, h, z], [x, h, z], [x, h, -z], [-x, h, -z]),
    );
    const p = outline({ w: o.w, d: o.d, corner: 'square', which: 'all', r: 1 });
    const R = r + o.rim + 0.15;
    dress(m, p, 0, o as Dress, (f, s0, s1, y0, y1) => {
      if (Math.abs(f.n[1]) < 0.9) return true;
      const [a, b] = [f.at(s0, 0, 0)[0], f.at(s1, 0, 0)[0]];
      const dx = Math.max(0, Math.max(Math.min(a, b), -Math.max(a, b)));
      const dy = Math.max(0, y0 - c, c - y1);
      return Math.hypot(dx, dy) > R;
    });
    if (o.cornice > 0.2) ledge(m, p, h - o.cornice, { h: o.cornice, out: 0.45, skin: 'trim' });
    roofEdge(m, p, h, o.edge, 'trim');
  },
});

/** The foot of a great block, with archways through it from front to back. */
export const towerGate = piece({
  id: 'tow_gate',
  name: 'Great archways',
  shelf: 'walls',
  sits: 'ground',
  params: {
    w: size('Width', 22, 4, 32),
    d: size('Depth', 12, 1, 32),
    h: size('Height', 12, 4, 30),
    n: count('Arches', 3, 1, 6),
    arch: size('Arches’ width', 4.5, 1.5, 14),
    tall: size('Arches’ height', 9, 3, 24),
    rim: size('Rims', 0.4, 0.2, 1.5, 0.05),
    skin: pick('Colour', WALL_SKINS, 'wall'),
    lining: pick('Rims’ colour', WALL_SKINS, 'trim'),
  },
  build(o, m) {
    const [x, z] = [o.w / 2, o.d / 2];
    const bay = o.w / o.n;
    const a = Math.min(o.arch, bay - 2 * o.rim - 0.5) / 2;
    const tall = Math.max(a + 0.5, Math.min(o.tall, o.h - o.rim - 0.5));
    const n = 6;
    /** An arch's outline from its right foot over to its left, `by` outside it. */
    const arch = (c: number, by: number): P2[] => {
      const R = a + by;
      const out: P2[] = [[c + R, 0]];
      for (let i = 0; i <= n; i++) {
        const [u, v] = cosSin((i * 2) / n);
        out.push([c + u * R, tall - a + v * R]);
      }
      out.push([c - R, 0]);
      return out;
    };
    const mids = Array.from({ length: o.n }, (_, i) => -x + bay * (i + 0.5));
    m.part(o.skin === 'wall_alt' ? 'wall_alt' : 'wall', o.skin, (t) => {
      box(t, -x, x, 0, o.h, -z, z, ['z-', 'z+', 'y-']);
      const line: P2[] = [[-x, 0], ...mids.flatMap((c) => arch(c, 0).reverse()), [x, 0], [x, o.h], [-x, o.h]];
      for (const f of [-1, 1])
        cap(
          t,
          line.map(([p, q]) => [p, q, f * z] as V3),
          [0, 0, f],
        );
      // The passages' walls and vaults.
      for (const c of mids) {
        const a = arch(c, 0);
        for (let i = 0; i + 1 < a.length; i++) {
          const [p, q] = [a[i]!, a[i + 1]!];
          quad(t, [p[0], p[1], z], [q[0], q[1], z], [q[0], q[1], -z], [p[0], p[1], -z]);
        }
      }
    });
    const e = 0.3;
    // Each rim in three: two legs and the arch, short enough to stay off the skyline.
    for (const c of mids)
      for (const f of [-1, 1]) {
        const [over, under] = [arch(c, o.rim), arch(c, 0)];
        const at = (p: P2[], by: number) => p.map(([u, v]) => [u, v, f * (z + by)] as V3);
        const rings = [at(over, 0), at(over, e), at(under, e), at(under, 0)];
        if (f < 0) rings.reverse();
        for (const [from, to] of [
          [0, 1],
          [1, over.length - 2],
          [over.length - 2, over.length - 1],
        ] as const)
          m.part('gate_rim', o.lining, (t) => {
            for (let j = 0; j + 1 < rings.length; j++)
              for (let i = from; i < to; i++)
                quad(t, rings[j]![i]!, rings[j]![i + 1]!, rings[j + 1]![i + 1]!, rings[j + 1]![i]!);
          });
      }
  },
});

/** A shelf of books, each a stack of rooms with windows up its spine, on the front of a block. */
export const towerBooks = piece({
  id: 'tow_books',
  name: 'Shelf of books',
  shelf: 'walls',
  sits: 'wall',
  params: {
    w: size('Width', 18, 6, 28),
    h: size('Height', 9, 5, 14),
    out: size('Stands out', 1.5, 0.5, 4),
    storey: size('Height of a storey', 3, 2.5, 6),
    first: count('First book', 0, 0, 11),
    lean: yes('One leans', true),
  },
  build(o, m) {
    // How wide each book is, how tall (of the shelf), how far out, and its cover.
    const BOOKS: [number, number, number, Role][] = [
      [2.5, 0.94, 0.9, 'accent'],
      [2, 0.84, 0.7, 'sign'],
      [3, 0.9, 1, 'wall_alt'],
      [1.75, 0.96, 0.8, 'door'],
      [2.25, 0.8, 0.95, 'awning'],
      [2.75, 0.92, 0.75, 'wood'],
      [2, 0.88, 1, 'metal'],
      [2.5, 0.78, 0.85, 'sign'],
      [1.75, 0.94, 0.95, 'accent'],
      [3, 0.86, 0.8, 'awning'],
      [2.25, 0.96, 1, 'door'],
    ];
    const books: [number, (typeof BOOKS)[number]][] = [];
    let x = -o.w / 2 + 0.1;
    const lean = o.lean ? 2.2 : 0;
    for (let i = o.first; ; i++) {
      const b = BOOKS[i % BOOKS.length]!;
      if (x + b[0] > o.w / 2 - 0.1 - lean) break;
      books.push([x, b]);
      x += b[0] + 0.08;
    }
    const slant = (tris: Tris): Tris => {
      // The last one leans on the rest: over about its foot's inner corner.
      const [c, s] = [Math.cos(0.17), Math.sin(0.17)];
      const at = x + 1.9;
      const out: Tris = [];
      for (let i = 0; i < tris.length; i += 3) {
        const [u, v] = [tris[i]! - at, tris[i + 1]!];
        out.push(u * c - v * s + at, u * s + v * c, tris[i + 2]!);
      }
      return out;
    };
    const f: Side = { l: 1, n: [0, -1], at: (s, y, z) => [-s, y, -z] };
    const put = (x0: number, [w, tall, deep, skin]: (typeof BOOKS)[number], over: (t: Tris) => Tris) => {
      const [a, b] = [-(x0 + w), -x0];
      const top = o.h * tall;
      const z = o.out * deep;
      const lay = (make: (t: Tris) => void) => (t: Tris) => {
        const mine: Tris = [];
        make(mine);
        t.push(...over(mine));
      };
      m.part(
        'book',
        skin,
        lay((t) => {
          face(t, f, a, b, 0, top, z);
          edges(t, f, [a, b, 0, top], z);
        }),
      );
      for (const y of [0.35, top - 0.75])
        m.part(
          'book_band',
          'trim',
          lay((t) => face(t, f, a, b, y, y + 0.3, z + 0.04)),
        );
      const floors = Math.floor((top - 1.4) / o.storey + 0.35);
      for (let k = 0; k < floors; k++)
        m.in('window', () => {
          const y = 1 + k * o.storey;
          const [s0, s1] = [
            (a + b) / 2 - Math.min(1.5, w - 0.7) / 2,
            (a + b) / 2 + Math.min(1.5, w - 0.7) / 2,
          ];
          m.part(
            'window_glass',
            'glass',
            lay((t) => face(t, f, s0, s1, y, Math.min(y + 1.75, top - 0.95), z + GLASS + 0.02)),
          );
          m.part(
            'window_card',
            'frame',
            lay((t) => face(t, f, s0 - 0.1, s1 + 0.1, y - 0.1, Math.min(y + 1.85, top - 0.85), z + CARD)),
          );
        });
    };
    for (const [at, b] of books) put(at, b, (t) => t);
    if (o.lean && x + 1.75 < o.w / 2) put(x + 0.15, [1.75, 0.82, 0.8, 'awning'], slant);
  },
});

/** A painted ribbon that climbs the front, loops over the roof and comes down the back, in stripes. */
export const towerRibbon = piece({
  id: 'tow_ribbon',
  name: 'Ribbon over the roof',
  shelf: 'walls',
  sits: 'ground',
  params: {
    w: size('Width', 3, 1, 12),
    d: size('Depth of the building', 14, 3, 32),
    h: size('Height of the building', 48, 6, 90),
    rise: size('Loop above the roof', 5, 0.5, 16),
    from: size('Starts, up', 4, 0, 40),
    stripes: count('Stripes', 3, 1, 5),
    thick: size('Thickness', 0.4, 0.2, 1.5, 0.05),
  },
  build(o, m) {
    const e = 0.45;
    const [zo, zi] = [o.d / 2 + e, o.d / 2 + e - o.thick];
    /** From the foot of the front up, over and down the back, as [z, y]. */
    const way = (z: number, rise: number): P2[] => {
      const out: P2[] = [[-z, o.from]];
      const n = 8;
      for (let i = 0; i <= n; i++) {
        const [c, s] = cosSin(2 - (i * 2) / n);
        out.push([c * z, o.h + s * rise]);
      }
      out.push([z, o.from]);
      return out;
    };
    const rise = Math.max(o.rise, o.thick + 0.1);
    const [over, under] = [way(zo, rise), way(zi, rise - o.thick)];
    const skins: Role[] = ['accent', 'sign', 'door', 'awning', 'wall_alt'];
    const w = o.w / o.stripes;
    for (let k = 0; k < o.stripes; k++)
      m.part('ribbon', skins[k]!, (t) => {
        const [x0, x1] = [-o.w / 2 + k * w, -o.w / 2 + (k + 1) * w];
        for (let i = 0; i + 1 < over.length; i++) {
          const [a, b, c, d] = [over[i]!, over[i + 1]!, under[i + 1]!, under[i]!];
          quad(t, [x1, a[1], a[0]], [x0, a[1], a[0]], [x0, b[1], b[0]], [x1, b[1], b[0]]);
          quad(t, [x0, d[1], d[0]], [x1, d[1], d[0]], [x1, c[1], c[0]], [x0, c[1], c[0]]);
          if (k === 0) quad(t, [x0, a[1], a[0]], [x0, d[1], d[0]], [x0, c[1], c[0]], [x0, b[1], b[0]]);
          if (k === o.stripes - 1)
            quad(t, [x1, d[1], d[0]], [x1, a[1], a[0]], [x1, b[1], b[0]], [x1, c[1], c[0]]);
        }
        for (const s of [-1, 1]) {
          const [z0, z1] = s < 0 ? [-zo, -zi] : [zi, zo];
          quad(t, [x0, o.from, z0], [x1, o.from, z0], [x1, o.from, z1], [x0, o.from, z1]);
        }
      });
  },
});

// ---------------------------------------------------------------- crowns

/** A planet with a tilted ring, on a short neck: a slim tower's crown. */
export const towerPlanet = piece({
  id: 'tow_planet',
  name: 'Planet and ring',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    r: size('Planet’s radius', 3, 1, 6),
    ring: size('Ring’s radius', 5.5, 2, 10),
    wide: size('Ring’s width', 1.25, 0.5, 4),
    neck: size('Neck', 1.5, 0.5, 8),
    tilt: count('Ring’s tilt, in degrees', 18, 0, 40),
    lit: yes('Lit from inside', true),
    skin: pick('Planet', ['trim', 'accent', 'sign', 'awning', 'metal', 'wall'], 'trim'),
    ringSkin: pick('Ring', ['accent', 'sign', 'awning', 'metal', 'trim'], 'sign'),
  },
  build(o, m) {
    m.part('planet_neck', 'trim', (t) =>
      lathe(
        t,
        [
          [o.r * 0.7, 0],
          [o.r * 0.45, o.neck * 0.6],
          [o.r * 0.45, o.neck + o.r * 0.3],
          [0, o.neck + o.r * 0.3],
        ],
        8,
      ),
    );
    const c = o.neck + o.r * 0.92;
    const belt = o.r * 0.34;
    const n = 10;
    const [y0, y1] = [c - belt, c + belt];
    const R = Math.sqrt(o.r * o.r - belt * belt);
    m.part('planet', o.skin, (t) => {
      lathe(
        t,
        [
          [0, c - o.r],
          [o.r * 0.7, c - o.r * 0.72],
          [R, y0],
          [R, y1],
          [o.r * 0.7, c + o.r * 0.72],
          [0, c + o.r],
        ],
        n,
      );
    });
    if (o.lit)
      m.part(LAMP, 'glass', (t) => {
        for (const f of sidesOf(ngon(n, R))) face(t, f, 0.12, f.l - 0.12, y0 + 0.1, y1 - 0.1, GLASS);
      });
    const far = Math.max(o.ring, o.r + 0.75);
    const near = Math.max(o.r + 0.35, far - o.wide);
    const lean = Math.sin((o.tilt * Math.PI) / 180);
    const level = Math.cos((o.tilt * Math.PI) / 180);
    m.part('planet_ring', o.ringSkin, (t) => {
      const k = 16;
      const loop = (r: number, y: number): V3[] =>
        ngon(k, r).map(([x, z]) => [x * level - y * lean, c + x * lean + y * level, z]);
      const v = 0.16;
      loft(t, [loop(near, -v), loop(far, -v), loop(far, v), loop(near, v), loop(near, -v)]);
    });
    // Two arms hold it, along the axis it tilts on.
    m.part('ring_arm', 'trim', (t) => {
      for (const s of [-1, 1]) {
        const [z0, z1] = [s * (R - 0.3), s * (near + 0.2)];
        box(t, -0.15, 0.15, c - 0.12, c + 0.12, Math.min(z0, z1), Math.max(z0, z1));
      }
    });
  },
});

/** Petals opening round the top of a tower, a lit heart between them. */
export const towerPetals = piece({
  id: 'tow_petals',
  name: 'Petals',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    r: size('Radius at the foot', 5, 1.5, 10),
    open: size('Opens to', 8, 2, 14),
    h: size('Height', 10, 3, 24),
    n: count('Petals', 6, 4, 10),
    skin: pick('Colour', ['accent', 'awning', 'sign', 'wall', 'wall_alt', 'roof'], 'accent'),
    second: pick('Every other one', ['accent', 'awning', 'sign', 'wall', 'wall_alt', 'trim'], 'accent'),
  },
  build(o, m) {
    const step = 4 / o.n;
    const thick = 0.35;
    // Up a petal: how far out, how high, how wide (of its share of the round).
    const rows: [number, number, number][] = [
      [o.r, 0, 0.98],
      [o.r + (o.open - o.r) * 0.62, o.h * 0.34, 1.02],
      [o.r + (o.open - o.r) * 0.86, o.h * 0.68, 0.74],
      [o.open, o.h, 0],
    ];
    for (let k = 0; k < o.n; k++) {
      const [c, s] = cosSin(3 + k * step);
      const point = (out: number, y: number, side: number): V3 => [c * out - s * side, y, s * out + c * side];
      const half = Math.tan(Math.PI / o.n);
      const ring = (by: number, bulge: number) =>
        rows.map(([out, y, w]) => {
          const x = Math.max(0.1, out - by);
          return [
            point(x, y, -x * half * w),
            // The middle of a petal stands out further than its edges.
            point(x + bulge * w, y, 0),
            point(x, y, x * half * w),
          ] as [V3, V3, V3];
        });
      const [outside, inside] = [ring(0, 0.55), ring(thick, 0.45)];
      m.part('petal', k % 2 ? o.second : o.skin, (t) => {
        for (let j = 0; j + 1 < rows.length; j++) {
          const [a, b, p, q] = [outside[j]!, outside[j + 1]!, inside[j]!, inside[j + 1]!];
          for (const i of [0, 1] as const) {
            quad(t, a[i + 1]!, a[i]!, b[i]!, b[i + 1]!);
            quad(t, p[i]!, p[i + 1]!, q[i + 1]!, q[i]!);
          }
          quad(t, a[0], p[0], q[0], b[0]);
          quad(t, p[2], a[2], b[2], q[2]);
        }
        const [a, p] = [outside[0]!, inside[0]!];
        for (const i of [0, 1] as const) quad(t, a[i]!, a[i + 1]!, p[i + 1]!, p[i]!);
      });
    }
    // The heart: a lit room under a glass cap, so that the bloom glows from above at night.
    const heart = o.r * 0.62;
    const tall = o.h * 0.42;
    const [rim, top] = [heart + 0.25, tall + 0.2];
    m.part('petal_heart', 'trim', (t) =>
      lathe(
        t,
        [
          [heart, 0],
          [heart, tall],
          [rim, tall],
          [rim, top],
          [0, top],
        ],
        8,
      ),
    );
    m.part(LAMP, 'glass', (t) => {
      for (const f of sidesOf(ngon(8, heart))) face(t, f, 0.15, f.l - 0.15, 0.5, tall - 0.3, GLASS);
      lathe(
        t,
        [
          [0, top + 0.02],
          [rim, top + 0.02],
          [rim * 0.7, top + heart * 0.6],
          [0, top + heart * 0.9],
        ],
        8,
      );
    });
  },
});

/** Tier `k` of a sunburst: half its arches' width, how high its foot is, and how far out its faces are. */
function burst(o: { w: number; h: number; tiers: number }, k: number) {
  const f = k / o.tiers;
  const half = (o.w / 2) * (1 - f * 0.8);
  return { half, foot: o.h * f * 0.62, deep: half + (k === 0 ? 0 : 0.45 * (1 - f)) };
}

/** Arches within arches climbing to a needle, with a fan of lit windows in each: an old skyscraper's crown. */
export const towerSunburst = piece({
  id: 'tow_sunburst',
  name: 'Sunburst crown',
  shelf: 'roofs',
  sits: 'top',
  params: {
    w: size('Width of the walls', 11, 4, 20),
    h: size('Height', 13, 4, 24),
    tiers: count('Arches', 4, 2, 5),
    needle: size('Needle', 7, 0, 16),
    skin: pick('Colour', ['metal', 'trim', 'roof', 'accent', 'sign'], 'metal'),
  },
  build(o, m) {
    const n = 6;
    for (let k = 0; k < o.tiers; k++) {
      const { half, foot, deep } = burst(o, k);
      const top = o.h * (0.42 + 0.58 * ((k + 1) / o.tiers));
      const spring = foot + (top - foot) * 0.3;
      const arch: P2[] = [
        [-half, foot],
        [half, foot],
      ];
      for (let i = 0; i <= n; i++) {
        const [c, s] = cosSin((i * 2) / n);
        arch.push([c * half, spring + s * (top - spring)]);
      }
      // Its foot is never seen, nor are the lowest arches' sides: each lies on the other's face.
      const open = {
        skip: (a: P2, b: P2) =>
          (a[1] === foot && b[1] === foot) || (k === 0 && a[0] === b[0] && Math.abs(a[0]) === half),
      };
      m.part('crown', o.skin, (t) => prismZ(t, arch, -deep, deep, open));
      m.part('crown', o.skin, (t) =>
        prismX(
          t,
          arch.map(([x, y]) => [x, y] as P2),
          -deep,
          deep,
          open,
        ),
      );
      // The fan: a lit point between each two ribs, on all four faces.
      const fan = (turn: number) =>
        m.at({ turn }, () => {
          const at = (q: number, r: number): V3 => {
            const [c, s] = cosSin((q * 2) / n);
            return [c * half * r, spring + s * (top - spring) * r, -deep - GLASS];
          };
          m.part(LAMP, 'glass', (t) => {
            for (let i = 0; i < n; i++) tri(t, at(i + 0.18, 0.68), at(i + 0.82, 0.68), at(i + 0.5, 0.94));
          });
        });
      for (const turn of [0, 2, 4, 6]) fan(turn);
    }
    if (o.needle > 0)
      m.part('needle', o.skin, (t) =>
        lathe(
          t,
          [
            [0.75, o.h * 0.94],
            [0.4, o.h + 0.6],
            [0, o.h + o.needle],
          ],
          4,
        ),
      );
  },
  host(o) {
    // The walls below, and for each arch the ones it rises out of.
    const t: Tris = [];
    const x = (o.w as number) / 2;
    box(t, -x, x, -2, 0.001, -x, x);
    for (let k = 1; k < (o.tiers as number); k++) {
      const { foot, deep } = burst(o as { w: number; h: number; tiers: number }, k);
      box(t, -deep, deep, 0, foot, -deep, deep);
    }
    // The needle's foot, sunk in the highest.
    box(t, -0.75, 0.75, 0, (o.h as number) * 0.94, -0.75, 0.75);
    return t;
  },
});

/** A dome of glass between pale ribs: a winter garden, lit at night. */
export const towerGlassDome = piece({
  id: 'tow_glass_dome',
  name: 'Glass dome',
  shelf: 'roofs',
  sits: 'top',
  params: {
    r: size('Radius', 5, 1.5, 12),
    h: size('Height', 5, 1.5, 14),
    drum: size('Drum', 1, 0.25, 4),
    sides: count('Sides', 10, 6, 16),
    skin: pick('Ribs', ['trim', 'metal', 'accent', 'sign', 'wood'], 'trim'),
    finial: pick('On the top', ['none', 'accent', 'sign', 'metal', 'trim'], 'sign'),
  },
  build(o, m) {
    const rise: P2[] = [0, 0.36, 0.7, 1].map((q) => {
      const [c, s] = cosSin(q);
      return [Math.max(0.35, o.r * c), o.drum + o.h * s] as P2;
    });
    m.part('dome_drum', o.skin, (t) =>
      lathe(
        t,
        [
          [o.r + 0.35, 0],
          [o.r + 0.35, o.drum],
          [o.r - 0.1, o.drum],
        ],
        o.sides,
      ),
    );
    const rings = rise.map(([r]) => plan(ngon(o.sides, r)));
    const at = (j: number, i: number, by = 0): V3 => {
      const [x, z] = rings[j]![i % o.sides]!;
      const l = Math.hypot(x, z) || 1;
      return [x + (x / l) * by, rise[j]![1] + by * 0.6, z + (z / l) * by];
    };
    m.part(LAMP, 'glass', (t) => {
      for (let i = 0; i < o.sides; i++)
        for (let j = 0; j + 1 < rise.length; j++)
          quad(t, at(j, i), at(j, i + 1), at(j + 1, i + 1), at(j + 1, i));
    });
    for (let i = 0; i < o.sides; i++) {
      // A rib up each corner, a low ridge.
      m.part('dome_rib', o.skin, (t) => {
        for (let j = 0; j + 1 < rise.length; j++) {
          const side = (k: number, s: number): V3 => {
            const [p, q] = [at(k, i), at(k, i + (s < 0 ? o.sides - 1 : 1))];
            const l = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1;
            const w = Math.min(0.28, l * 0.4) / l;
            return [p[0] + (q[0] - p[0]) * w, p[1] + 0.02, p[2] + (q[2] - p[2]) * w];
          };
          const [a, b, c, d, e, f] = [
            side(j, -1),
            at(j, i, 0.2),
            side(j, 1),
            side(j + 1, -1),
            at(j + 1, i, 0.2),
            side(j + 1, 1),
          ];
          quad(t, a!, b!, e!, d!);
          quad(t, b!, c!, f!, e!);
        }
      });
    }
    const y = o.drum + o.h;
    m.part('dome_cap', o.skin, (t) =>
      lathe(
        t,
        [
          [0, y - 0.1],
          [0.75, y - 0.1],
          [0.75, y + 0.25],
          [0, y + 0.6],
        ],
        o.sides,
      ),
    );
    if (o.finial !== 'none')
      m.part('finial', o.finial, (t) =>
        lathe(
          t,
          [
            [0.12, y + 0.4],
            [0.12, y + 1],
            [0.4, y + 1.4],
            [0, y + 2.4],
          ],
          4,
        ),
      );
  },
});

/** A top cut on a slant, its slope a garden, a sheet of glass or a roof that drinks the sun. */
export const towerSlant = piece({
  id: 'tow_slant',
  name: 'Slanting top',
  shelf: 'roofs',
  sits: 'top',
  params: {
    w: size('Width of the walls', 12, 2, 32),
    d: size('Depth of the walls', 14, 2, 32),
    rise: size('Rise', 9, 1, 24),
    high: size('Flat at the top', 2, 0, 10),
    slope: pick('Slope', ['solar', 'glass', 'grass', 'plain'], 'solar'),
    across: count('Panels across', 3, 1, 8),
    up: count('Panels up', 4, 1, 10),
    skin: pick('Colour', WALL_SKINS, 'wall'),
    rim: pick('Rim', WALL_SKINS, 'trim'),
  },
  build(o, m) {
    // Low at the front, high at the back.
    const [x, z] = [o.w / 2, o.d / 2];
    const back = Math.min(o.high, o.d - 1);
    const run = o.d - back;
    const line: P2[] = [
      [-z, 0],
      [z, 0],
      [z, o.rise],
      [z - back, o.rise],
    ];
    if (back <= 0) line.pop();
    m.part('slant', o.skin, (t) => prismX(t, line, -x, x, { skip: ([, a], [, b]) => a === 0 && b === 0 }));
    const l = Math.hypot(run, o.rise);
    // On the slope: `s` across from +x (as seen climbing it), `v` metres up it, `o` off it.
    const [u, n]: [P2, P2] = [
      [run / l, o.rise / l],
      [-o.rise / l, run / l],
    ];
    const at = (s: number, v: number, by: number): V3 => [
      x - s,
      u[1] * v + n[1] * by,
      -z + u[0] * v + n[0] * by,
    ];
    const lay = (t: Tris, s0: number, s1: number, v0: number, v1: number, by: number) =>
      quad(t, at(s0, v0, by), at(s1, v0, by), at(s1, v1, by), at(s0, v1, by));
    // A raised rim up each side, across the foot and along the top.
    const e = 0.5;
    m.part('slant_rim', o.rim, (t) => {
      const bar = (s0: number, s1: number, v0: number, v1: number) => {
        const h = 0.4;
        lay(t, s0, s1, v0, v1, h);
        quad(t, at(s0, v0, 0), at(s1, v0, 0), at(s1, v0, h), at(s0, v0, h));
        quad(t, at(s1, v1, 0), at(s0, v1, 0), at(s0, v1, h), at(s1, v1, h));
        quad(t, at(s0, v1, 0), at(s0, v0, 0), at(s0, v0, h), at(s0, v1, h));
        quad(t, at(s1, v0, 0), at(s1, v1, 0), at(s1, v1, h), at(s1, v0, h));
      };
      bar(0, e, 0, l);
      bar(o.w - e, o.w, 0, l);
      bar(e, o.w - e, 0, e);
      bar(e, o.w - e, l - e, l);
    });
    if (o.slope === 'plain') return;
    if (o.slope === 'grass') {
      m.part('roof_garden', 'grass', (t) => lay(t, e, o.w - e, e, l - e, 0.12));
      return;
    }
    const [name, role]: [string, Role] = o.slope === 'solar' ? ['solar_panel', 'glass'] : [LAMP, 'glass'];
    const gap = 0.3;
    const [w, h] = [(o.w - 2 * e - gap * (o.across + 1)) / o.across, (l - 2 * e - gap * (o.up + 1)) / o.up];
    if (w < 0.2 || h < 0.2) return;
    for (let i = 0; i < o.across; i++)
      m.part(name, role, (t) => {
        for (let j = 0; j < o.up; j++) {
          const [s, v] = [e + gap + i * (w + gap), e + gap + j * (h + gap)];
          lay(t, s, s + w, v, v + h, 0.12);
        }
      });
  },
});

/** A long deck in the shape of a boat: a bridge between two towers, or a roof that sails past its walls. */
export const towerDeck = piece({
  id: 'tow_deck',
  name: 'Sky deck',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    w: size('Length', 22, 6, 32),
    d: size('Width', 9, 3, 24),
    h: size('Thickness', 1.5, 0.5, 5),
    point: size('Pointed ends', 3, 0.5, 8),
    pool: yes('Pool', true),
    green: yes('Hedges', true),
    skin: pick('Colour', WALL_SKINS, 'trim'),
    floor: pick('Floor', ['wood', 'paving', 'grass'], 'wood'),
  },
  build(o, m) {
    const [x, z] = [o.w / 2, o.d / 2];
    const p = Math.min(o.point, x - 1);
    const hull = (k: number): P2[] =>
      plan([
        [x * k, -z * 0.35 * k],
        [x * k, z * 0.35 * k],
        [x * k - p, z * k],
        [-x * k + p, z * k],
        [-x * k, z * 0.35 * k],
        [-x * k, -z * 0.35 * k],
        [-x * k + p, -z * k],
        [x * k - p, -z * k],
      ]);
    const at = (q: P2[], y: number) => q.map(([a, b]) => [a, y, b] as V3);
    const [rim, keel] = [hull(1), hull(0.82)];
    const lip = offset(rim, -0.3);
    m.part('sky_deck', o.skin, (t) => {
      cap(t, at(keel, 0), [0, -1, 0]);
      loft(t, [at(keel, 0), at(rim, o.h * 0.6), at(rim, o.h + 0.6), at(lip, o.h + 0.6), at(lip, o.h)]);
    });
    m.part('roof_deck', o.floor, (t) => cap(t, at(lip, o.h), [0, 1, 0]));
    const long = Math.max(1, x - p - 0.75);
    if (o.pool) {
      const [a, b] = [long, z * 0.45];
      m.part('pool_edge', 'trim', (t) =>
        box(t, -a, a, o.h, o.h + 0.2, -b - z * 0.2, b - z * 0.2, ['y-', 'y+']),
      );
      m.part('pool', 'water', (t) =>
        quad(
          t,
          [-a, o.h + 0.2, b - z * 0.2],
          [a, o.h + 0.2, b - z * 0.2],
          [a, o.h + 0.2, -b - z * 0.2],
          [-a, o.h + 0.2, -b - z * 0.2],
        ),
      );
    }
    if (o.green)
      m.part('roof_hedge', 'hedge', (t) => {
        const [z0, z1] = [z * 0.55, z - 0.7];
        if (z1 - z0 > 0.3) box(t, -long, long, o.h, o.h + 0.9, z0, z1, ['y-']);
      });
  },
});

/** A round tank on legs under a pointed hat, as old apartment houses keep on their roofs. */
export const towerTank = piece({
  id: 'tow_tank',
  name: 'Rooftop water tank',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    r: size('Radius', 2, 1, 5),
    h: size('Height', 3, 1, 8),
    legs: size('Legs', 1.75, 0.5, 6),
    sides: count('Sides', 8, 6, 12),
    hoops: count('Hoops', 2, 0, 4),
    skin: pick('Tank', ['wood', 'metal', 'trim', 'accent', 'awning', 'sign'], 'wood'),
    hat: pick('Hat', ['accent', 'metal', 'roof', 'trim', 'awning', 'sign'], 'accent'),
  },
  build(o, m) {
    // Legs no taller than twice the tank: it is a tank on legs, not a lamp.
    const legs = Math.min(o.legs, o.h * 2 - 0.5);
    const y1 = legs + o.h;
    // The pipe up its middle holds it from afar; the legs, in short lengths, are for looking at.
    m.part('tank_pipe', 'metal', (t) => box(t, -0.3, 0.3, 0, legs, -0.3, 0.3, ['y-', 'y+']));
    const n = Math.ceil(legs / 0.9);
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        for (let k = 0; k < n; k++)
          m.part('tank_leg', 'metal', (t) => {
            const [x, z] = [a * o.r * 0.66, b * o.r * 0.66];
            box(t, x - 0.15, x + 0.15, (legs * k) / n, (legs * (k + 1)) / n, z - 0.15, z + 0.15, [
              'y-',
              'y+',
            ]);
          });
    m.part('water_tank', o.skin, (t) =>
      lathe(
        t,
        [
          [0, legs],
          [o.r, legs],
          [o.r, y1],
        ],
        o.sides,
      ),
    );
    for (let k = 0; k < o.hoops; k++) {
      const y = legs + (o.h * (k + 0.5)) / o.hoops;
      m.part('tank_hoop', 'metal', (t) =>
        lathe(
          t,
          [
            [o.r, y - 0.1],
            [o.r + 0.07, y - 0.1],
            [o.r + 0.07, y + 0.1],
            [o.r, y + 0.1],
          ],
          o.sides,
        ),
      );
    }
    m.part('tank_hat', o.hat, (t) =>
      lathe(
        t,
        [
          [o.r, y1],
          [o.r + 0.3, y1],
          [o.r + 0.3, y1 + 0.2],
          [0, y1 + o.r * 0.95],
        ],
        o.sides,
      ),
    );
  },
});

/** Beams on posts over a roof terrace, open to the sky. */
export const towerPergola = piece({
  id: 'tow_pergola',
  name: 'Pergola',
  shelf: 'rooftop',
  sits: 'top',
  params: {
    w: size('Width', 6, 2, 24),
    d: size('Depth', 4, 1.5, 24),
    h: size('Height', 2.75, 2, 8),
    beams: count('Beams', 5, 2, 12),
    skin: pick('Colour', ['trim', 'wood', 'accent', 'metal'], 'trim'),
    leaves: yes('Overgrown', false),
  },
  build(o, m) {
    const [x, z] = [o.w / 2, o.d / 2];
    const b = 0.15;
    for (const s of [-1, 1])
      for (const q of [-1, 1])
        m.part('pergola_post', o.skin, (t) =>
          box(t, s * (x - 0.4) - b, s * (x - 0.4) + b, 0, o.h, q * (z - 0.3) - b, q * (z - 0.3) + b, [
            'y-',
            'y+',
          ]),
        );
    for (const q of [-1, 1])
      m.part('pergola_rail', o.skin, (t) =>
        box(t, -x, x, o.h, o.h + 0.3, q * (z - 0.3) - b, q * (z - 0.3) + b),
      );
    m.part('pergola_beams', o.skin, (t) => {
      for (let k = 0; k < o.beams; k++) {
        const c = -x + 0.4 + ((o.w - 0.8) * k) / (o.beams - 1);
        box(t, c - b, c + b, o.h + 0.3, o.h + 0.55, -z, z, []);
      }
    });
    if (o.leaves)
      m.part('pergola_leaves', 'hedge', (t) =>
        box(t, -x * 0.7, x * 0.35, o.h + 0.42, o.h + 0.85, -z * 0.75, z * 0.8),
      );
  },
});

/** A pale floor slid out of a tower, a hedge along its edge and small trees where it sticks out. */
export const towerTray = piece({
  id: 'tow_tray',
  name: 'Garden tray',
  shelf: 'balconies',
  sits: 'top',
  params: {
    w: size('Width', 13, 3, 24),
    d: size('Depth', 16, 3, 32),
    h: size('Thickness', 0.5, 0.25, 1.5),
    rim: size('Front', 0.75, 0.25, 2),
    trees: count('Trees', 1, 0, 3),
    skin: pick('Colour', WALL_SKINS, 'trim'),
    floor: pick('Floor', ['wood', 'paving', 'grass'], 'wood'),
  },
  build(o, m) {
    const [x, z] = [o.w / 2, o.d / 2];
    const line = plan([
      [-x, -z],
      [x, -z],
      [x, z],
      [-x, z],
    ]);
    const lip = offset(line, -0.3);
    const at = (p: P2[], y: number) => p.map(([a, b]) => [a, y, b] as V3);
    const top = o.h + o.rim;
    m.part('garden_tray', o.skin, (t) => {
      cap(t, at(line, 0), [0, -1, 0]);
      loft(t, [at(line, 0), at(line, top), at(lip, top), at(lip, o.h)]);
      cap(t, at(lip, o.h), [0, 1, 0]);
    });
    m.part('roof_deck', o.floor, (t) => cap(t, at(lip, o.h + 0.05), [0, 1, 0]));
    // The hedge runs along the +x side and round to the front.
    const e = 0.95;
    m.part('roof_hedge', 'hedge', (t) =>
      box(t, x - 0.3 - e, x - 0.3, o.h, top + 0.45, -z + 0.3, z - 0.3, ['y-']),
    );
    for (let k = 0; k < o.trees; k++) {
      const c = o.trees === 1 ? -z * 0.55 : -z * 0.62 + (z * 1.24 * k) / (o.trees - 1);
      m.at({ at: [x - 1.1, o.h, c] }, () => {
        m.part('tray_trunk', 'wood', (t) => box(t, -0.1, 0.1, 0, 0.9, -0.1, 0.1, ['y-', 'y+']));
        m.part('tray_tree', 'hedge', (t) =>
          lathe(
            t,
            [
              [0, 0.7],
              [0.85, 1.1],
              [0.75, 1.9],
              [0, 2.35],
            ],
            6,
          ),
        );
      });
    }
  },
});

/** Slanting struts from a slim tower to a wider one above it. */
export const towerStruts = piece({
  id: 'tow_struts',
  name: 'Slanting struts',
  shelf: 'walls',
  sits: 'ground',
  params: {
    w: size('Width of the walls', 10, 3, 24),
    d: size('Depth of the walls', 13, 3, 28),
    h: size('Height', 3, 1, 10),
    out: size('Reaches out', 2, 0.5, 6),
    apart: size('Struts apart', 3.25, 1, 10),
    skin: pick('Colour', WALL_SKINS, 'trim'),
    walls: pick('Walls', WALL_SKINS, 'wall'),
  },
  build(o, m) {
    const p = outline({ w: o.w, d: o.d, corner: 'square', which: 'all', r: 1 });
    // Under the wide part, a slope of its own; then the struts on it.
    const [low, high] = [plan(p), offset(plan(p), o.out)];
    const at = (q: P2[], y: number) => q.map(([a, b]) => [a, y, b] as V3);
    m.part(o.walls === 'wall_alt' ? 'wall_alt' : 'wall', o.walls, (t) => {
      loft(t, [at(low, 0), at(high, o.h)]);
      cap(t, at(high, o.h), [0, 1, 0]);
      cap(t, at(low, 0), [0, -1, 0]);
    });
    for (const f of sidesOf(p)) {
      const n = Math.max(2, Math.round(f.l / o.apart) + 1);
      for (let i = 0; i < n; i++) {
        const c = 0.3 + ((f.l - 0.6) * i) / (n - 1);
        const b = 0.25;
        m.part('strut', o.skin, (t) => {
          // A rib down the slope, standing 0.35 m out of it.
          const e = 0.35;
          const q = (s: number, up: 0 | 1, off: number) => f.at(s, up * o.h - off * 0.4, up * o.out + off);
          quad(t, q(c - b, 0, e), q(c + b, 0, e), q(c + b, 1, e), q(c - b, 1, e));
          quad(t, q(c - b, 0, 0), q(c - b, 0, e), q(c - b, 1, e), q(c - b, 1, 0));
          quad(t, q(c + b, 0, e), q(c + b, 0, 0), q(c + b, 1, 0), q(c + b, 1, e));
          quad(t, q(c + b, 0, 0), q(c + b, 0, e), q(c - b, 0, e), q(c - b, 0, 0));
          quad(t, q(c - b, 1, 0), q(c - b, 1, e), q(c + b, 1, e), q(c + b, 1, 0));
        });
      }
    }
  },
});
