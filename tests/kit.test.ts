import { describe, expect, it } from 'vitest';
import { box, normalOf, openEdges, volume6, type Tris, type V3 } from '../src/models/kit/geometry';
import { Maker, type Param, type Piece } from '../src/models/kit/piece';
import { PIECES, shelve } from '../src/models/kit/pieces';
import { readSettings, type Setting } from '../src/models/kit/recipe';

/**
 * The building kit: every piece, at its usual sizes and at the ends of every slider, is closed and rightly
 * wound. A side may be open only where it lies on (or runs into) what the piece sits on, or against another
 * of its own faces, so nobody can see through it.
 */

/** Every setting on its own at each of its ends, and all of them at the smallest and at the largest. */
function settings(p: Piece): Record<string, Setting>[] {
  const ends = (q: Param): Setting[] =>
    q.kind === 'yes' ? [true, false] : q.kind === 'pick' ? [...q.of] : [q.min, q.max];
  const out: Record<string, Setting>[] = [{}];
  for (const [k, q] of Object.entries(p.params)) for (const v of ends(q)) out.push({ [k]: v });
  return out.map((o) => readSettings(p, o));
}

function make(p: Piece, o: Record<string, Setting>): { all: Tris; parts: Maker['parts'] } {
  const m = new Maker();
  p.build(o, m);
  return { all: m.parts.flatMap((q) => q.tris), parts: m.parts };
}

function hostOf(p: Piece, o: Record<string, Setting>): Tris {
  if (p.host) return p.host(o);
  const t: Tris = [];
  if (p.sits === 'wall') box(t, -99, 99, -99, 199, 0, 2);
  else box(t, -99, 99, -2, 0, -99, 99);
  return t;
}

/** How far a point is from a triangle's face, if it lies over it; negative behind it. */
function over(q: V3, t: Tris, i: number, e = 0.012): number | null {
  const n = normalOf(t, i);
  const d = n[0] * (q[0] - t[i]!) + n[1] * (q[1] - t[i + 1]!) + n[2] * (q[2] - t[i + 2]!);
  for (let k = 0; k < 3; k++) {
    const a = i + k * 3;
    const b = i + ((k + 1) % 3) * 3;
    const [ux, uy, uz] = [t[b]! - t[a]!, t[b + 1]! - t[a + 1]!, t[b + 2]! - t[a + 2]!];
    const l = Math.hypot(ux, uy, uz) || 1;
    // The edge's inward side, in the face's plane.
    const s = [n[1] * uz - n[2] * uy, n[2] * ux - n[0] * uz, n[0] * uy - n[1] * ux];
    const side = (s[0]! * (q[0] - t[a]!) + s[1]! * (q[1] - t[a + 1]!) + s[2]! * (q[2] - t[a + 2]!)) / l;
    if (side < -e) return null;
  }
  return d;
}

/** Is a point inside a solid (or on its skin)? Counted by the faces a ray crosses. */
function within(q: V3, solid: Tris): boolean {
  for (let i = 0; i < solid.length; i += 9) {
    const d = over(q, solid, i);
    if (d !== null && Math.abs(d) < 0.02) return true;
  }
  const dir: V3 = [0.5773, 0.2113, 0.7887];
  let hits = 0;
  for (let i = 0; i < solid.length; i += 9) {
    const n = normalOf(solid, i);
    const k = n[0] * dir[0] + n[1] * dir[1] + n[2] * dir[2];
    if (Math.abs(k) < 1e-9) continue;
    const s = (n[0] * (solid[i]! - q[0]) + n[1] * (solid[i + 1]! - q[1]) + n[2] * (solid[i + 2]! - q[2])) / k;
    if (s < 0) continue;
    const at: V3 = [q[0] + dir[0] * s, q[1] + dir[1] * s, q[2] + dir[2] * s];
    if (over(at, solid, i, 0) !== null) hits++;
  }
  return hits % 2 === 1;
}

/** Where a piece shows a hole: the open edges that lie neither on what it sits on nor against itself. */
export function holes(all: Tris, host: Tris): string[] {
  const out: string[] = [];
  for (const e of openEdges(all)) {
    // Two faces that run their edge the same way: one of them is inside out, whatever is near.
    const bad =
      e.why === 'faces disagree' ||
      [0.08, 0.5, 0.92].some((f) => {
        const q: V3 = [
          e.a[0] + (e.b[0] - e.a[0]) * f,
          e.a[1] + (e.b[1] - e.a[1]) * f,
          e.a[2] + (e.b[2] - e.a[2]) * f,
        ];
        if (within(q, host)) return false;
        // Paint: a flat frame lies three centimetres off its wall, too close to see behind.
        if (within([q[0], q[1], q[2] + 0.035], host)) return false;
        // Against another face of its own: a pane on its frame, bars on their glass.
        for (let i = 0; i < all.length; i += 9) {
          if (i / 9 === e.face) continue;
          const d = over(q, all, i);
          if (d !== null && Math.abs(d) < 0.17) return false;
        }
        return true;
      });
    if (bad)
      out.push(
        `${e.why} at ${e.a.map((v) => v.toFixed(2)).join(',')} to ${e.b.map((v) => v.toFixed(2)).join(',')}`,
      );
  }
  return out;
}

/**
 * A pane under an overhang (an hourglass, a bishop's head) or in the gap of a tuning fork looks back past the
 * middle of its piece, so it can't be measured from there. It is the right way round if it lies just in front
 * of a wall of its own that looks the same way.
 */
function onItsWall(part: Tris, all: Tris): boolean {
  for (let i = 0; i < part.length; i += 9) {
    const n = normalOf(part, i);
    const c = [0, 1, 2].map((k) => (part[i + k]! + part[i + 3 + k]! + part[i + 6 + k]!) / 3) as V3;
    let held = false;
    for (let j = 0; j < all.length && !held; j += 9) {
      const w = normalOf(all, j);
      if (n[0] * w[0] + n[1] * w[1] + n[2] * w[2] < 0.98) continue;
      const d = over(c, all, j);
      held = d !== null && d > 0.02 && d < 0.17;
    }
    if (!held) return false;
  }
  return true;
}

/** Pieces with panes that look across their own middle, and the stadium, whose seats all look at the pitch. */
const INWARD = new Set(['saw_roof', 'flat_folds', 'flat_shape_row', 'move_crown_bowl']);

describe('the kit’s pieces', () => {
  it('has every shelf filled, each piece with a plain name', () => {
    const shelves = new Set([...PIECES.values()].map((p) => p.shelf));
    expect(shelves.size).toBe(9);
    for (const p of PIECES.values()) {
      expect(p.name, p.id).toMatch(/^[A-Z]/);
      expect(p.id).toMatch(/^[a-z_]+$/);
    }
  });

  for (const p of PIECES.values())
    it(`${p.id} is closed and rightly wound at every size`, () => {
      for (const o of settings(p)) {
        const { all, parts } = make(p, o);
        expect(all.length, JSON.stringify(o)).toBeGreaterThan(0);
        expect(all.every(Number.isFinite), JSON.stringify(o)).toBe(true);
        // Measured from the plane it sits on, every part holds more than nothing: none is inside out. (A
        // saw-tooth's glass faces the middle of the roof from the far teeth, and so do the windows of a folded
        // front and of a crescent's ends; the ribbon and the window are tried on their own.)
        for (const q of parts) {
          expect(q.tris.length % 9).toBe(0);
          if (INWARD.has(p.id) && openEdges(q.tris).length) continue;
          if (onItsWall(q.tris, all)) continue;
          // One side of a pier left of the middle looks back past it, and its foot lies in the plane measured
          // from: the two sides of the piers are weighed together, and so are their two ends.
          if (q.name === 'pier_edge' || q.name === 'pier_end') {
            const sides = parts.filter((x) => x.name === q.name).flatMap((x) => x.tris);
            expect(volume6(sides), `${q.name}s ${JSON.stringify(o)}`).toBeGreaterThan(0);
            continue;
          }
          expect(volume6(q.tris), `${q.name} ${JSON.stringify(o)}`).toBeGreaterThan(0);
        }
        expect(holes(all, hostOf(p, o)).slice(0, 3).join('; '), JSON.stringify(o)).toBe('');
      }
    });
});

it('has one piece to a name: two shelves made a lantern each, and the houses wore the shops’', () => {
  expect(PIECES.size).toBeGreaterThan(100);
  const [first] = PIECES.values();
  expect(() => shelve([{ a: first }, { b: { ...first } }])).toThrow(first!.id);
});
