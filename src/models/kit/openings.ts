import { hypot } from '../maths';
import { TRI_FAR } from '../baked';
import { asin, cos, sin } from '../maths';
import type { Role } from '../roles';
import { box, cap, loft, offset, plan, prismX, prismY, quad, type P2, type Tris, type V3 } from './geometry';
import { count, pick, piece, size, wallAndGround, yes, type Maker } from './piece';

/**
 * Windows, doors and shopfronts. None is a flat sticker: each has a frame that stands out of the wall and
 * catches the light on its sloped faces, with the glass set back inside it. The back is left open (it lies
 * on the wall), so a window costs 18 triangles where a boxed one cost 36.
 */

/** How far in front of its wall the glass lies (m): clear of it, so the two never flicker from afar. */
const GLASS = 0.06;

export const TOPS = ['square', 'arch', 'round'] as const;

/** An opening's outline, its foot at 0: square, with a shallow arch, or round-headed. */
export function opening(w: number, h: number, top: string): P2[] {
  const x = w / 2;
  if (top === 'square')
    return [
      [-x, 0],
      [x, 0],
      [x, h],
      [-x, h],
    ];
  const rise = Math.min(top === 'round' ? x : w * 0.26, h * 0.6);
  const n = 4;
  const out: P2[] = [
    [-x, 0],
    [x, 0],
  ];
  // The arch is the part of a circle through both springings and its crown.
  const R = (x * x + rise * rise) / (2 * rise);
  const half = asin(Math.min(1, x / R));
  for (let i = 0; i <= n; i++) {
    const a = half - (2 * half * i) / n;
    out.push([R * sin(a), h - R + R * cos(a)]);
  }
  return out;
}

const ring = (line: P2[], by: number, z: number): V3[] => offset(line, by).map(([x, y]) => [x, y, z] as V3);

export const FRAMES = ['splayed', 'moulded', 'deep', 'thin', 'flat'] as const;
export type FrameStyle = (typeof FRAMES)[number];

/**
 * A frame on a wall round an outline: `splayed` stands out square and slopes in to the glass, like a deep
 * opening; `moulded` slopes up from the wall to the glass's edge; `deep` is a square surround; `thin` a low
 * sash; `flat` a painted line, for towers with a hundred windows. Returns the outline of the glass.
 */
export function frame(
  m: Maker,
  line: readonly P2[],
  o: { style: FrameStyle; wide: number; out: number; name: string; role: Role },
): P2[] {
  const p = plan(line);
  const glass = offset(p, -o.wide);
  const across = (k: 0 | 1) => Math.max(...glass.map((q) => q[k])) - Math.min(...glass.map((q) => q[k]));
  const seen = Math.min(across(0), across(1)) >= SEEN;
  // From afar a flat card behind the glass stands in for the frame, two triangles for a square window, and all it
  // holds stays with it. (Flat on the wall it matches the frame better than brought forward to its edge; a shop's
  // surround is big enough to be drawn from afar as it is.)
  const card = seen && /_(frame|rim)$/.test(o.name);
  const make = (t: Tris) => {
    if (o.style === 'moulded') loft(t, [ring(p, 0, 0), ring(p, -o.wide, -o.out), ring(p, -o.wide, -GLASS)]);
    else if (o.style === 'splayed') loft(t, [ring(p, 0, 0), ring(p, 0, -o.out), ring(p, -o.wide, -GLASS)]);
    else if (o.style === 'deep')
      loft(t, [ring(p, 0, 0), ring(p, 0, -o.out * 0.7), ring(p, -o.wide, -o.out), ring(p, -o.wide, -GLASS)]);
    else if (o.style === 'thin') loft(t, [ring(p, 0, 0), ring(p, -o.wide, -GLASS)]);
    else cap(t, ring(p, 0, -GLASS + 0.03), [0, 0, -1]);
  };
  m.but(card ? TRI_FAR : 0, () => m.part(o.name, o.role, make));
  if (card)
    m.only(
      TRI_FAR,
      () => {
        m.part('window_card', o.role, (t) => cap(t, ring(p, 0, -GLASS + 0.03), [0, 0, -1]));
        m.part('window_lip', o.role, (t) => {
          const all: Tris = [];
          make(all);
          t.push(...lit(all));
        });
      },
      true,
    );
  if (seen) m.holds(glass);
  return glass;
}

/** The faces that look up at the sky: the bright edge along the top of a frame. */
function lit(t: Tris): Tris {
  const out: Tris = [];
  for (let i = 0; i < t.length; i += 9) {
    const [ux, uy, uz] = [t[i + 3]! - t[i]!, t[i + 4]! - t[i + 1]!, t[i + 5]! - t[i + 2]!];
    const [vx, vy, vz] = [t[i + 6]! - t[i]!, t[i + 7]! - t[i + 1]!, t[i + 8]! - t[i + 2]!];
    const up = uz * vx - ux * vz;
    if (up > 0.5 * hypot(uy * vz - uz * vy, up, ux * vy - uy * vx)) out.push(...t.slice(i, i + 9));
  }
  return out;
}

/** Glass (or a door's leaf) smaller than this (m) is nothing from afar, and its frame with it. */
const SEEN = 0.3;

/** A flat pane over an outline, `z` in front of the wall. */
export function pane(m: Maker, line: readonly P2[], name: string, role: Role, z = GLASS): void {
  m.part(name, role, (t) =>
    cap(
      t,
      line.map(([x, y]) => [x, y, -z] as V3),
      [0, 0, -1],
    ),
  );
}

/** A flat strip lying on a pane or a panel, just in front of it. */
export function strip(t: Tris, x0: number, x1: number, y0: number, y1: number, z = GLASS + 0.04): void {
  quad(t, [x1, y0, -z], [x0, y0, -z], [x0, y1, -z], [x1, y1, -z]);
}

/** A chunky sill: flat underneath, sloped on top to shed the rain and catch the sun. */
export function sill(m: Maker, w: number, y: number, role: Role, out = 0.32, name = 'sill'): void {
  m.part(name, role, (t) =>
    prismX(
      t,
      [
        [0, y - 0.16],
        [-out, y - 0.16],
        [-out, y - 0.02],
        [0, y + 0.06],
      ],
      -w / 2,
      w / 2,
      { skip: ([a], [b]) => a === 0 && b === 0 },
    ),
  );
}

export const BARS = ['none', 'cross', 'middle', 'rail', 'grid'] as const;

/** Glazing bars across a pane of outline `line`. */
function bars(m: Maker, line: P2[], style: string): void {
  if (style === 'none') return;
  const xs = line.map((p) => p[0]);
  const ys = line.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const b = 0.055;
  m.part('window_frame', 'frame', (t) => {
    const upright = (x: number) => strip(t, x - b, x + b, y0, y1);
    const across = (y: number) => strip(t, x0, x1, y - b, y + b, GLASS + 0.045);
    if (style === 'cross' || style === 'middle') upright((x0 + x1) / 2);
    if (style === 'cross' || style === 'rail') across(y0 + (y1 - y0) * 0.6);
    if (style === 'grid') {
      const n = Math.max(2, Math.round((x1 - x0) / 0.8));
      for (let i = 1; i < n; i++) upright(x0 + ((x1 - x0) * i) / n);
      const k = Math.max(2, Math.round((y1 - y0) / 0.9));
      for (let i = 1; i < k; i++) across(y0 + ((y1 - y0) * i) / k);
    }
  });
}

export interface WindowLook {
  w: number;
  h: number;
  top: string;
  frame: string;
  bars: string;
  sill: boolean;
  shutters: boolean;
}

/** One window: a `window` group with its glass, frame, bars, sill and shutters. */
export function windowInto(m: Maker, o: WindowLook): void {
  m.in('window', () => {
    const wide = o.frame === 'thin' || o.frame === 'flat' ? 0.12 : Math.min(0.18, o.w * 0.16);
    const glass = frame(m, opening(o.w, o.h, o.top), {
      style: o.frame as FrameStyle,
      wide,
      out: o.frame === 'deep' ? 0.24 : 0.2,
      name: 'window_frame',
      role: 'frame',
    });
    pane(m, glass, 'window_glass', 'glass');
    bars(m, glass, o.bars);
    if (o.sill) sill(m, o.w + 0.3, 0, 'trim');
    if (o.shutters)
      for (const s of [-1, 1])
        m.part('shutter', 'accent', (t) => {
          const x = s * (o.w / 2 + 0.27);
          box(t, x - 0.25, x + 0.25, 0.02, o.h - 0.02, -0.12, 0, ['z+']);
        });
  });
}

export const window = piece({
  id: 'window',
  name: 'Window',
  shelf: 'windows',
  sits: 'wall',
  params: {
    w: size('Width', 1.25, 0.5, 4),
    h: size('Height', 1.5, 0.5, 6),
    top: pick('Head', TOPS, 'square'),
    frame: pick('Frame', FRAMES, 'splayed'),
    bars: pick('Bars', BARS, 'none'),
    sill: yes('Sill', false),
    shutters: yes('Shutters', false),
  },
  build: (o, m) => windowInto(m, o),
});

/** A round window: a porthole in a gable. */
export const roundWindow = piece({
  id: 'round_window',
  name: 'Round window',
  shelf: 'windows',
  sits: 'wall',
  params: {
    r: size('Radius', 0.75, 0.25, 3),
    bars: pick('Bars', BARS, 'cross'),
  },
  build(o, m) {
    const line: P2[] = [];
    const n = o.r > 1 ? 10 : 8;
    for (let i = 0; i < n; i++) {
      const a = ((i + 0.5) * 2 * Math.PI) / n;
      line.push([cos(a) * o.r, sin(a) * o.r]);
    }
    m.in('window', () => {
      const glass = frame(m, line, {
        style: 'moulded',
        wide: Math.min(0.25, o.r * 0.3),
        out: 0.2,
        name: 'window_frame',
        role: 'frame',
      });
      pane(m, glass, 'window_glass', 'glass');
      const r = o.r * 0.68;
      if (o.bars !== 'none')
        m.part('window_frame', 'frame', (t) => {
          strip(t, -0.055, 0.055, -r, r);
          strip(t, -r, r, -0.055, 0.055, GLASS + 0.045);
        });
    });
  },
});

/** A long window, split into runs that light one by one, between chunky bars. */
export const ribbon = piece({
  id: 'ribbon',
  name: 'Long window',
  shelf: 'windows',
  sits: 'wall',
  params: {
    w: size('Width', 7, 2, 24),
    h: size('Height', 1.5, 0.5, 6),
    runs: count('Panes', 2, 1, 8),
    bars: pick('Bars', BARS, 'none'),
    frame: pick('Frame', FRAMES, 'splayed'),
    role: pick('Glass', ['glass', 'shop_glass'], 'glass'),
  },
  build(o, m) {
    const p = opening(o.w, o.h, 'square');
    const wide = 0.16;
    const inner = frame(m, p, {
      style: o.frame as FrameStyle,
      wide,
      out: 0.2,
      name: 'window_frame',
      role: 'frame',
    });
    const xs = inner.map((q) => q[0]);
    const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
    const bar = 0.22;
    const run = (x1 - x0 - bar * (o.runs - 1)) / o.runs;
    for (let k = 0; k < o.runs; k++) {
      const a = x0 + k * (run + bar);
      const line: P2[] = [
        [a, wide],
        [a + run, wide],
        [a + run, o.h - wide],
        [a, o.h - wide],
      ];
      pane(m, line, 'window_band', o.role);
      bars(m, line, o.bars);
      if (k)
        m.part('band_bar', 'frame', (t) =>
          box(t, a - bar, a, wide, o.h - wide, -0.16, -GLASS, ['z+', 'y+', 'y-']),
        );
    }
  },
});

/** A bay of windows leaning out of a wall under a little roof of its own. */
export const bay = piece({
  id: 'bay',
  name: 'Bay window',
  shelf: 'windows',
  sits: 'wall',
  params: {
    w: size('Width', 2.5, 1.5, 6),
    h: size('Height', 2.75, 1.5, 12),
    out: size('Stands out', 0.75, 0.5, 2),
    floors: count('Storeys', 1, 1, 4),
    skin: pick('Colour', ['wall', 'wall_alt', 'trim'], 'wall_alt'),
    roofed: yes('Little roof', true),
  },
  build(o, m) {
    const x = o.w / 2;
    const f = x - o.out;
    const foot: P2[] = [
      [x, 0],
      [f, -o.out],
      [-f, -o.out],
      [-x, 0],
    ];
    const atWall = (a: P2, b: P2) => a[1] === 0 && b[1] === 0;
    m.part(o.skin === 'wall_alt' ? 'wall_alt' : 'wall', o.skin, (t) =>
      prismY(t, foot, 0, o.h, { skip: atWall }),
    );
    const storey = o.h / o.floors;
    const sash = (w: number) => ({
      w: Math.max(0.5, w),
      h: storey - 1,
      top: 'square',
      frame: 'splayed',
      bars: 'none',
      sill: false,
      shutters: false,
    });
    for (let k = 0; k < o.floors; k++) {
      const y = k * storey + 0.6;
      m.at({ at: [0, y, -o.out] }, () => windowInto(m, sash(f * 2 - 0.25)));
      for (const s of [-1, 1])
        m.at({ at: [s * (x - o.out / 2), y, -o.out / 2], turn: s < 0 ? 1 : 7 }, () =>
          windowInto(m, sash(o.out * Math.SQRT2 - 0.2)),
        );
    }
    if (!o.roofed) return;
    const e = 0.18;
    m.part('bay_roof', 'roof', (t) => {
      const low = foot.map(([a, z]) => [a + Math.sign(a) * e * (z ? 0.6 : 1), o.h, z ? z - e : 0] as V3);
      const lip = low.map(([a, y, z]) => [a, y + 0.14, z] as V3);
      const high = foot.map(([a, z]) => [a * 0.62, o.h + 0.6, z ? -0.08 : 0] as V3);
      loftOpen(t, [low, lip, high]);
      cap(t, low, [0, -1, 0]);
      cap(t, high, [0, 1, 0]);
    });
  },
});

/** As `loft`, for rings whose last side lies against the wall. */
function loftOpen(t: Tris, rings: V3[][]): void {
  for (let j = 0; j + 1 < rings.length; j++)
    for (let i = 0; i + 1 < rings[j]!.length; i++) {
      const [a, b, c, d] = [rings[j]![i]!, rings[j]![i + 1]!, rings[j + 1]![i + 1]!, rings[j + 1]![i]!];
      quad(t, a, b, c, d);
    }
}

// ---------------------------------------------------------------- doors

/** A door in its frame, with a lit pane over it or in it. */
export const door = piece({
  id: 'door',
  name: 'Door',
  shelf: 'doors',
  sits: 'wall',
  params: {
    w: size('Width', 1.25, 0.75, 4),
    h: size('Height', 2.5, 2, 5),
    top: pick('Head', TOPS, 'square'),
    glass: pick('Glass', ['none', 'light', 'over', 'full'], 'light'),
    leaves: count('Leaves', 1, 1, 2),
  },
  build(o, m) {
    const wide = 0.2;
    const inner = frame(m, opening(o.w, o.h, o.top), {
      style: 'splayed',
      wide,
      out: 0.24,
      name: 'door_frame',
      role: 'frame',
    });
    const x = o.w / 2 - wide;
    const top = o.h - wide;
    pane(m, inner, 'door', 'door');
    const lit = (x0: number, x1: number, y0: number, y1: number) =>
      m.part('door_light', 'shop_glass', (t) => strip(t, x0, x1, y0, y1));
    if (o.glass === 'light' && o.leaves === 1) lit(-x * 0.5, x * 0.5, top * 0.58, top * 0.85);
    if (o.glass === 'light' && o.leaves === 2)
      for (const s of [-1, 1]) lit(s * x * 0.5 - x * 0.28, s * x * 0.5 + x * 0.28, top * 0.5, top * 0.85);
    if (o.glass === 'over') lit(-x, x, top - 0.45, top - (o.top === 'square' ? 0 : 0.1));
    if (o.glass === 'full') lit(-x + 0.12, x - 0.12, 0.5, top - 0.15);
    if (o.leaves === 2)
      m.part('door_frame', 'frame', (t) => strip(t, -0.05, 0.05, wide, top - 0.02, GLASS + 0.05));
  },
});

/** A garage or roller door: ribs that throw a line of shade each. */
export const rollDoor = piece({
  id: 'roll_door',
  name: 'Roller door',
  shelf: 'doors',
  sits: 'wall',
  params: {
    w: size('Width', 2.5, 2, 8),
    h: size('Height', 2.25, 2, 7),
    ribs: count('Ribs', 4, 2, 8),
    role: pick('Colour', ['door', 'accent', 'metal', 'trim'], 'door'),
  },
  build(o, m) {
    const wide = 0.2;
    frame(m, opening(o.w, o.h, 'square'), {
      style: 'moulded',
      wide,
      out: 0.24,
      name: 'garage_door_frame',
      role: 'frame',
    });
    const x = o.w / 2 - wide;
    const rib = (o.h - wide * 2) / o.ribs;
    m.part('garage_door', o.role, (t) => {
      for (let k = 0; k < o.ribs; k++) {
        const y = wide + k * rib;
        quad(t, [x, y, -0.16], [-x, y, -0.16], [-x, y + rib, -0.05], [x, y + rib, -0.05]);
        if (k) quad(t, [x, y, -0.05], [-x, y, -0.05], [-x, y, -0.16], [x, y, -0.16]);
      }
    });
  },
});

/** A shop's whole front: big lit panes over a stall board, posts between, a door set among them. */
export const shopfront = piece({
  id: 'shopfront',
  name: 'Shopfront',
  shelf: 'shopfronts',
  sits: 'wall',
  params: {
    w: size('Width', 6.5, 3, 16),
    h: size('Height', 3, 2.5, 5),
    panes: count('Panes', 2, 1, 6),
    door: pick('Door', ['left', 'middle', 'right', 'none'], 'left'),
    base: size('Board under the glass', 0.5, 0, 1.25),
    skin: pick('Frame', ['frame', 'trim', 'wood', 'accent', 'door'], 'frame'),
  },
  build(o, m) {
    const wide = 0.22;
    frame(m, opening(o.w, o.h, 'square'), {
      style: 'deep',
      wide,
      out: 0.3,
      name: 'storefront_surround',
      role: o.skin,
    });
    const x0 = -o.w / 2 + wide;
    const x1 = o.w / 2 - wide;
    const post = 0.2;
    const doorW = o.door === 'none' ? 0 : 1.2;
    // The bays from −x (the right, seen from the road), the door's among them.
    const n = o.panes + (doorW ? 1 : 0);
    const glassW = (x1 - x0 - doorW - post * (n - 1)) / o.panes;
    const at = o.door === 'right' ? 0 : o.door === 'left' ? n - 1 : Math.floor(n / 2);
    const top = o.h - wide;
    let x = x0;
    for (let k = 0; k < n; k++) {
      const isDoor = doorW > 0 && k === at;
      const w = isDoor ? doorW : glassW;
      if (isDoor) {
        m.part('door', 'door', (t) => strip(t, x, x + w, wide, top, GLASS));
        m.part('door_light', 'shop_glass', (t) => strip(t, x + 0.2, x + w - 0.2, 1, top - 0.3));
      } else {
        const foot = Math.max(wide, o.base);
        pane(
          m,
          [
            [x, foot],
            [x + w, foot],
            [x + w, top],
            [x, top],
          ],
          'storefront_glass',
          'shop_glass',
        );
        if (o.base > wide)
          m.part('stall_board', o.skin, (t) => box(t, x, x + w, wide, foot, -0.2, -GLASS, ['z+', 'y-']));
      }
      x += w;
      if (k + 1 < n) {
        m.part('shop_post', o.skin, (t) => box(t, x, x + post, wide, top, -0.22, -GLASS, ['z+', 'y+', 'y-']));
        x += post;
      }
    }
  },
});

/** A striped awning: each stripe folds over the front edge, so it reads from above and from the street. */
export const awning = piece({
  id: 'awning',
  name: 'Awning',
  shelf: 'shopfronts',
  sits: 'wall',
  params: {
    w: size('Width', 6.5, 1, 16),
    out: size('Stands out', 1.5, 0.5, 3),
    drop: size('Falls', 0.75, 0.25, 2),
    stripes: count('Stripes', 7, 1, 21),
    edge: size('Hanging edge', 0.4, 0.1, 1, 0.05),
    points: yes('Pointed edge', true),
  },
  build(o, m) {
    const w = o.w / o.stripes;
    const [y0, y1] = [-o.drop, -o.drop - o.edge];
    const back = -0.18;
    for (const odd of [false, true])
      m.part('awning', odd ? 'trim' : 'awning', (t) => {
        for (let k = odd ? 1 : 0; k < o.stripes; k += 2) {
          const a = -o.w / 2 + k * w;
          const b = a + w;
          quad(t, [b, y0, -o.out], [a, y0, -o.out], [a, 0, 0], [b, 0, 0]);
          const c = (a + b) / 2;
          if (o.points && o.stripes > 1) {
            // A pointed tail to each stripe, front and back.
            const tip = y1 - o.edge * 0.45;
            quad(t, [b, y1, -o.out], [a, y1, -o.out], [a, y0, -o.out], [b, y0, -o.out]);
            t.push(b, y1, -o.out, c, tip, -o.out, a, y1, -o.out);
            t.push(b, y1, -o.out, a, y1, -o.out, c, tip, -o.out);
          } else quad(t, [b, y1, -o.out], [a, y1, -o.out], [a, y0, -o.out], [b, y0, -o.out]);
          quad(t, [a, y1, -o.out], [b, y1, -o.out], [b, back, 0], [a, back, 0]);
          for (const [x, first] of [
            [a, true],
            [b, false],
          ] as const) {
            if (first ? k > 0 : k < o.stripes - 1) continue;
            cap(
              t,
              [
                [x, 0, 0],
                [x, y0, -o.out],
                [x, y1, -o.out],
                [x, back, 0],
              ],
              [first ? -1 : 1, 0, 0],
            );
          }
        }
      });
  },
});

/** A flat roof over a door, with a bold edge. */
export const canopy = piece({
  id: 'canopy',
  name: 'Canopy',
  shelf: 'doors',
  sits: 'wall',
  params: {
    w: size('Width', 3, 1, 16),
    out: size('Stands out', 1.5, 0.5, 5),
    h: size('Edge', 0.35, 0.2, 1, 0.05),
    posts: count('Posts', 0, 0, 6),
    tall: size('Height above the ground', 3, 2, 8),
    skin: pick('Colour', ['trim', 'accent', 'metal', 'awning', 'wood', 'roof'], 'trim'),
  },
  build(o, m) {
    m.part('canopy', o.skin, (t) =>
      prismX(
        t,
        [
          [0, 0],
          [-o.out + 0.1, 0],
          [-o.out, o.h * 0.35],
          [-o.out, o.h],
          [0, o.h + 0.12],
        ],
        -o.w / 2,
        o.w / 2,
        { skip: ([a], [b]) => a === 0 && b === 0 },
      ),
    );
    for (let k = 0; k < o.posts; k++) {
      const x = o.posts === 1 ? 0 : -o.w / 2 + 0.35 + ((o.w - 0.7) * k) / (o.posts - 1);
      m.part('canopy_post', 'trim', (t) =>
        box(t, x - 0.15, x + 0.15, -o.tall, 0, -o.out + 0.2, -o.out + 0.5, ['y+']),
      );
    }
  },
});

/** A plain sign panel in a sloped frame. */
export const sign = piece({
  id: 'sign',
  name: 'Sign board',
  shelf: 'shopfronts',
  sits: 'wall',
  params: {
    w: size('Width', 4, 0.75, 12),
    h: size('Height', 0.75, 0.5, 5),
    edge: pick('Edge', ['trim', 'metal', 'wood', 'accent'], 'trim'),
  },
  build(o, m) {
    const p = plan(opening(o.w, o.h, 'square'));
    m.part('sign_frame', o.edge, (t) =>
      loft(t, [ring(p, 0, 0), ring(p, -0.06, -0.22), ring(p, -0.12, -0.22), ring(p, -0.12, -0.14)]),
    );
    pane(m, offset(p, -0.12), 'sign', 'sign', 0.14);
  },
});

/** A front door under a little pitched roof on two posts, up a step. */
export const porch = piece({
  id: 'porch',
  name: 'Porch',
  shelf: 'doors',
  sits: 'wall',
  params: {
    w: size('Width', 2.5, 1.5, 8),
    out: size('Stands out', 1.5, 0.75, 4),
    h: size('Height', 2.75, 2.25, 5),
    roof: pick('Roof', ['gable', 'lean'], 'gable'),
    step: size('Floor', 0.25, 0, 1),
    stairs: count('Steps', 1, 0, 4),
    floor: pick('Floor colour', ['paving', 'wood', 'accent', 'trim'], 'paving'),
  },
  build(o, m) {
    const x = o.w / 2;
    if (o.step > 0) {
      m.part('porch_floor', o.floor, (t) => box(t, -x, x, 0, o.step, -o.out, 0, ['z+', 'y-']));
      for (let k = 0; k < o.stairs; k++) {
        const h = (o.step * (o.stairs - k)) / (o.stairs + 1);
        const z = -o.out - 0.35 * k;
        m.part('step', o.floor, (t) => box(t, -x * 0.55, x * 0.55, 0, h, z - 0.35, z, ['z+', 'y-']));
      }
    }
    m.stay(() => {
      for (const s of [-1, 1])
        m.part('porch_post', 'trim', (t) =>
          box(t, s * (x - 0.16) - 0.13, s * (x - 0.16) + 0.13, o.step, o.h, -o.out + 0.05, -o.out + 0.31, [
            'y+',
            'y-',
          ]),
        );
    });
    m.part('porch_beam', 'trim', (t) =>
      box(t, -x - 0.05, x + 0.05, o.h, o.h + 0.25, -o.out - 0.05, 0, ['z+']),
    );
    const y = o.h + 0.25;
    if (o.roof === 'lean') {
      m.part('porch_roof', 'roof', (t) =>
        prismX(
          t,
          [
            [0, y],
            [-o.out - 0.25, y],
            [-o.out - 0.25, y + 0.15],
            [0, y + 0.75],
          ],
          -x - 0.2,
          x + 0.2,
          { skip: ([a], [b]) => a === 0 && b === 0 },
        ),
      );
      return;
    }
    const rise = o.w * 0.36;
    m.part('porch_gable', 'trim', (t) => {
      const [a, b, c]: V3[] = [
        [x, y, -o.out],
        [-x, y, -o.out],
        [0, y + rise, -o.out],
      ] as [V3, V3, V3];
      t.push(...a!, ...b!, ...c!);
    });
    m.part('porch_roof', 'roof', (t) => {
      const e = 0.22;
      const k = rise / x;
      const p: P2[] = [
        [x + e, y - e * k + 0.02],
        [x + e, y - e * k + 0.2],
        [0, y + rise + 0.22],
        [-x - e, y - e * k + 0.2],
        [-x - e, y - e * k + 0.02],
        [0, y + rise + 0.02],
      ];
      const [z0, z1] = [-o.out - 0.18, 0];
      const line = plan(p).reverse();
      for (let i = 0; i < line.length; i++) {
        const a = line[i]!;
        const b = line[(i + 1) % line.length]!;
        quad(t, [a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1]);
      }
      cap(
        t,
        line.map(([a, b]) => [a, b, z0] as V3),
        [0, 0, -1],
      );
    });
  },
  host: wallAndGround,
});
