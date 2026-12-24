import { TRI_FAR, TRI_NEAR, TRI_SKY } from '../baked';
import { hypot } from '../maths';
import { quad, type Tris, type V3 } from './geometry';
import type { KitPart } from './piece';

/**
 * A window seen from afar: its glass and its frame as one flat face, two triangles for both. Where on that face
 * the glass ends is written down (`KitPart.rim`) and the game paints the frame round it, a pixel wide or less,
 * so a town's thousands of white frames cost nothing. For upright windows with square corners; the others keep a
 * card behind their glass (`frame` in openings.ts).
 */

/** An upright rectangle on a wall that looks along (nx, nz): how far along that it lies, and its edges. */
interface Face {
  nx: number;
  nz: number;
  off: number;
  /** Its edges along the wall (`z·nx − x·nz`) and up. */
  a: number;
  b: number;
  lo: number;
  hi: number;
}

/** What a part is, if it is one such rectangle of two triangles. */
function faceOf(t: Tris): Face | null {
  if (t.length !== 18) return null;
  const u = [0, 1, 2].map((k) => t[3 + k]! - t[k]!) as V3;
  const v = [0, 1, 2].map((k) => t[6 + k]! - t[k]!) as V3;
  const n: V3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const l = hypot(n[0], n[1], n[2]);
  if (l < 1e-6 || Math.abs(n[1]) > l * 1e-4) return null;
  const [nx, nz] = [n[0] / l, n[2] / l];
  const at = [0, 3, 6, 9, 12, 15];
  const s = at.map((i) => t[i + 2]! * nx - t[i]! * nz);
  const y = at.map((i) => t[i + 1]!);
  const off = t[0]! * nx + t[2]! * nz;
  const f = { nx, nz, off, a: Math.min(...s), b: Math.max(...s), lo: Math.min(...y), hi: Math.max(...y) };
  const square = at.every(
    (i, k) =>
      Math.min(s[k]! - f.a, f.b - s[k]!) < 1e-3 &&
      Math.min(y[k]! - f.lo, f.hi - y[k]!) < 1e-3 &&
      Math.abs(t[i]! * nx + t[i + 2]! * nz - off) < 1e-3,
  );
  return square ? f : null;
}

const ALL = TRI_NEAR | TRI_FAR | TRI_SKY;
const AFAR = TRI_FAR | TRI_SKY;
/** How far out of the wall a card stands (openings.ts, and the shelves that make their own). */
const CARD = 0.03;
/** The least a frame shows of itself on any side of its glass (m). */
const SHOWS = 0.02;
/** … and the most, in half its glass: what the game can write down (`PANE` in render/modelMerge.ts). */
const WIDEST = 3.5;

/**
 * How far a frame stands out of the wall at its outer edge, and at the edge of its glass: what makes its top
 * bright and its foot dark. A flat card stands out no further than the glass.
 */
function relief(window: readonly KitPart[], card: Face, glass: Face): [outer: number, inner: number] {
  const wall = card.off - CARD;
  const pane = glass.off - wall;
  for (const p of window) {
    if (p.name !== 'window_frame' || !((p.on ?? ALL) & TRI_NEAR)) continue;
    let [outer, inner] = [-1, -1];
    for (let i = 0; i < p.tris.length; i += 3) {
      const [x, y, z] = [p.tris[i]!, p.tris[i + 1]!, p.tris[i + 2]!];
      const s = z * card.nx - x * card.nz;
      const out = x * card.nx + z * card.nz - wall;
      if (corner(card, s, y)) outer = Math.max(outer, out);
      if (corner(glass, s, y)) inner = Math.max(inner, out);
    }
    // (Its bars are frame too, and reach neither.)
    if (outer >= 0 && inner >= 0) return [outer, inner];
  }
  return [pane, pane];
}
const corner = (f: Face, s: number, y: number) =>
  Math.min(Math.abs(s - f.a), Math.abs(s - f.b)) < 2e-3 &&
  Math.min(Math.abs(y - f.lo), Math.abs(y - f.hi)) < 2e-3;

/** Puts each window's glass and the card behind it together for the distant versions. */
export function framedPanes(parts: readonly KitPart[]): KitPart[] {
  const windows = new Map<number, KitPart[]>();
  for (const p of parts) {
    if (p.unit === undefined || p.turn) continue;
    const had = windows.get(p.unit);
    if (had) had.push(p);
    else windows.set(p.unit, [p]);
  }
  const gone = new Set<KitPart>();
  const made = new Map<KitPart, KitPart>();
  for (const w of windows.values()) {
    const cards = w.filter((p) => p.name === 'window_card' && (p.on ?? ALL) & TRI_FAR);
    const panes = w.filter((p) => (p.role === 'glass' || p.role === 'shop_glass') && (p.on ?? ALL) & AFAR);
    if (cards.length !== 1 || panes.length !== 1) continue;
    const [card, glass] = [cards[0]!, panes[0]!];
    const [c, g] = [faceOf(card.tris), faceOf(glass.tris)];
    if (!c || !g || Math.abs(c.nx - g.nx) + Math.abs(c.nz - g.nz) > 1e-3) continue;
    const [hx, hy] = [(g.b - g.a) / 2, (g.hi - g.lo) / 2];
    const rims = [g.a - c.a, c.b - g.b, g.lo - c.lo, c.hi - g.hi];
    if (rims.some((r, k) => r < SHOWS || r > (WIDEST - 1) * (k < 2 ? hx : hy))) continue;
    const at = (s: number, y: number): V3 => [c.nx * c.off - c.nz * s, y, c.nz * c.off + c.nx * s];
    const tris: Tris = [];
    quad(tris, at(c.a, c.lo), at(c.a, c.hi), at(c.b, c.hi), at(c.b, c.lo));
    if ((faceOf(tris)?.nx ?? 0) * c.nx + (faceOf(tris)?.nz ?? 0) * c.nz < 0) {
      tris.length = 0;
      quad(tris, at(c.b, c.lo), at(c.b, c.hi), at(c.a, c.hi), at(c.a, c.lo));
    }
    made.set(glass, {
      ...glass,
      tris,
      on: (glass.on ?? ALL) & AFAR,
      sure: (glass.sure ?? 0) | TRI_FAR,
      rim: {
        role: card.role,
        ...(card.own ? { own: card.own } : {}),
        at: [-c.nz, c.nx, (g.a + g.b) / 2, (g.lo + g.hi) / 2, hx, hy, ...relief(w, c, g)],
      },
    });
    for (const p of [card, glass, ...w.filter((p) => p.name === 'window_lip')])
      if ((p.on ?? ALL) & TRI_NEAR) p.on = TRI_NEAR;
      else gone.add(p);
  }
  return parts.flatMap((p) => {
    const m = made.get(p);
    return [...(gone.has(p) ? [] : [p]), ...(m ? [m] : [])];
  });
}
