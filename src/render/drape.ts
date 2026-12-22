import type { Color } from 'three';
import type { Ground } from '../client/drawnGround';
import { MAP_SIZE } from '../data/world';
import type { GeoBuffer } from './geoBuffer';

export type { Ground };

/** A point laid on the ground: where it is, how far along its road, and the ground's height there. */
export interface Pt {
  x: number;
  z: number;
  s: number;
  y: number;
}

/** How far a face may stray from the ground it is laid on before it is cut (m). */
export interface Slack {
  up: number;
  down: number;
  /** The same, either way, along its edges, where it meets its neighbours: this is what keeps seams shut. */
  edge: number;
}

/**
 * Asphalt, pavements and ballast. Anything painted on them is laid on the same ground, 4 cm higher
 * and to a closer slack (`PAINT`), so it is always above them; and they are never near the grass.
 */
export const SURFACE: Slack = { up: 0.02, down: 0.03, edge: 0.008 };
export const PAINT: Slack = { up: 0.02, down: 0.01, edge: 0.008 };
/** How far above its surface paint lies (m). */
export const PAINT_LIFT = 0.04;

const EPS = 1e-6;
/** Twice the area below which a triangle is nothing (m²). */
const SLIVER = 2e-5;
/** A bridge deck's height changes slope this often along the road (BRIDGE.step). */
const DECK_STEP = 4;

/**
 * Lays flat shapes on the ground as it is drawn. The ground folds only along its cells' edges, so a
 * shape is cut along one of those, the one it strays from the ground at most, until no part of it is
 * out by more than its slack: a road over level ground stays two triangles, and over a ridge it bends
 * where the ridge does. Everything laid on the ground this way (road, paint, rails, zones) agrees with
 * everything else, however differently each is cut.
 */
export class Drape {
  /** The worst place in the face being looked at: its score (over 1 is out of slack) and the fold. */
  private score = 0;
  private fam = 0;
  private at = 0;
  private slack: Slack = SURFACE;

  constructor(
    readonly out: GeoBuffer,
    readonly ground: Ground,
    /** A bridge deck's height at arc length s: what lies on it is held up where it is above the ground. */
    readonly deck?: (s: number) => number,
  ) {}

  height(x: number, z: number, s = 0): number {
    const g = Math.max(0, this.ground.h(x, z));
    return this.deck ? Math.max(g, this.deck(s)) : g;
  }

  pt(x: number, z: number, s = 0): Pt {
    return { x, z, s, y: this.height(x, z, s) };
  }

  /** Lay a convex shape (its corners in order) `lift` above the ground, facing up. */
  face(poly: Pt[], lift: number, col: Color, slack: Slack = SURFACE): void {
    this.slack = slack;
    const start = this.out.n;
    let any = false;
    let all = true;
    for (const p of poly) {
      const o = p.x < 0 || p.z < 0 || p.x > MAP_SIZE || p.z > MAP_SIZE;
      any ||= o;
      all &&= o;
    }
    if (any && !all) {
      // Across the city limit the ground's cells change size: never one face for both.
      let parts = [poly];
      for (const [fam, v] of [
        [0, 0],
        [0, MAP_SIZE],
        [1, 0],
        [1, MAP_SIZE],
      ] as const)
        parts = parts.flatMap((p) => this.split(p, fam, v));
      for (const p of parts) this.lay(p, lift, col, 0);
    } else this.lay(poly, lift, col, 0);
    this.out.faceUp(start);
  }

  /** An upright face along p–q from `low` to `high` above the ground, seen from its right (or left). */
  wall(p: Pt, q: Pt, low: number, high: number, col: Color, left = false, slack: Slack = SURFACE): void {
    this.slack = slack;
    const line = [p];
    this.follow(p, q, this.ground.cell((p.x + q.x) / 2, (p.z + q.z) / 2), line);
    line.push(q);
    if (left) line.reverse();
    const o = this.out;
    for (let k = 1; k < line.length; k++) {
      const a = line[k - 1]!;
      const b = line[k]!;
      o.tri(a.x, a.y + low, a.z, b.x, b.y + low, b.z, b.x, b.y + high, b.z, col);
      o.tri(a.x, a.y + low, a.z, b.x, b.y + high, b.z, a.x, a.y + high, a.z, col);
    }
  }

  private lay(poly: Pt[], lift: number, col: Color, depth: number): void {
    if (poly.length < 3) return;
    let x = 0;
    let z = 0;
    for (const p of poly) {
      x += p.x;
      z += p.z;
    }
    const cell = this.ground.cell(x / poly.length, z / poly.length);
    // Its edges first, on their own: they follow the ground closely, so whatever lies on the other side
    // of one, cut or not, meets it there.
    const ring: Pt[] = [];
    for (let k = 0; k < poly.length; k++) {
      ring.push(poly[k]!);
      this.follow(poly[k]!, poly[(k + 1) % poly.length]!, cell, ring);
    }
    const tris = this.triangles(ring);
    this.score = 0;
    for (let k = 0; k < tris.length; k += 3) {
      const a = tris[k]!;
      const b = tris[k + 1]!;
      const c = tris[k + 2]!;
      // Each triangle's last side is the cut that made it.
      this.edge(c, a, cell, this.slack.up, this.slack.down);
      this.inside(a, b, c, cell);
    }
    if (this.score > 1 && depth < 40) {
      const parts = this.split(ring, this.fam, this.at, true);
      if (parts.length === 2) {
        this.lay(parts[0]!, lift, col, depth + 1);
        this.lay(parts[1]!, lift, col, depth + 1);
        return;
      }
    }
    for (let k = 0; k < tris.length; k += 3) {
      const a = tris[k]!;
      const b = tris[k + 1]!;
      const c = tris[k + 2]!;
      this.out.tri(a.x, a.y + lift, a.z, b.x, b.y + lift, b.z, c.x, c.y + lift, c.z, col);
    }
  }

  /** The points between a and b where a line has to bend to follow the ground, added to `into` in order. */
  private follow(a: Pt, b: Pt, cell: number, into: Pt[]): void {
    this.score = 0;
    this.edge(a, b, cell, this.slack.edge, this.slack.edge);
    if (this.score <= 1) return;
    const m = this.cross(a, b, this.fam, this.at);
    this.follow(a, m, cell, into);
    into.push(m);
    this.follow(m, b, cell, into);
  }

  /**
   * Cut a convex ring (points may lie in a row along its sides) into triangles, the shortest cut first,
   * three points each with the cut that made it from the third to the first.
   */
  private triangles(ring: Pt[]): Pt[] {
    const out: Pt[] = [];
    const left = [...ring];
    let area = 0;
    for (let k = 1; k < left.length - 1; k++) area += twice(left[0]!, left[k]!, left[k + 1]!);
    if (left.length === 4 && this.flatter(left)) left.push(left.shift()!);
    while (left.length > 3) {
      const n = left.length;
      let best = -1;
      let len = Infinity;
      let took = 0;
      for (let k = 0; k < n; k++) {
        const a = left[(k + n - 1) % n]!;
        const c = left[(k + 1) % n]!;
        const d = (a.x - c.x) ** 2 + (a.z - c.z) ** 2;
        if (n === 4 ? best >= 0 : d >= len) continue;
        const t = twice(a, left[k]!, c);
        // Never a triangle of nothing, nor one that leaves only points in a row.
        if (Math.abs(t) < SLIVER || Math.abs(area - t) < SLIVER) continue;
        best = k;
        len = d;
        took = t;
      }
      if (best < 0) return out;
      out.push(left[(best + n - 1) % n]!, left[best]!, left[(best + 1) % n]!);
      left.splice(best, 1);
      area -= took;
    }
    if (left.length === 3 && Math.abs(area) >= SLIVER) out.push(left[0]!, left[1]!, left[2]!);
    return out;
  }

  /** Would a four-sided ring lie closer to the ground cut from its second corner than from its first? */
  private flatter(q: Pt[]): boolean {
    // The first cut tried is the one across corner 0, from its last corner to its second.
    const [a, b, c, d] = q as [Pt, Pt, Pt, Pt];
    const off = (p: Pt, r: Pt) =>
      Math.abs((p.y + r.y) / 2 - this.height((p.x + r.x) / 2, (p.z + r.z) / 2, (p.s + r.s) / 2));
    return off(a, c) < off(b, d) - 1e-9;
  }

  private edge(a: Pt, b: Pt, cell: number, up: number, down: number): void {
    if (cell > 0) {
      this.family(a, b, a.x, b.x, cell, 0, up, down);
      this.family(a, b, a.z, b.z, cell, 1, up, down);
      this.family(a, b, a.x + a.z, b.x + b.z, cell, 2, up, down);
    }
    if (this.deck) this.family(a, b, a.s, b.s, DECK_STEP, 3, up, down);
  }

  /** The folds of one family that a–b crosses. */
  private family(
    a: Pt,
    b: Pt,
    fa: number,
    fb: number,
    cell: number,
    fam: number,
    up: number,
    down: number,
  ): void {
    const lo = Math.min(fa, fb) + EPS;
    const hi = Math.max(fa, fb) - EPS;
    for (let v = Math.ceil(lo / cell) * cell; v < hi; v += cell) {
      const t = (v - fa) / (fb - fa);
      const out =
        a.y +
        (b.y - a.y) * t -
        this.height(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, a.s + (b.s - a.s) * t);
      const e = out > 0 ? out / up : -out / down;
      if (e > this.score) {
        this.score = e;
        this.fam = fam;
        this.at = v;
      }
    }
  }

  /** The ground's own corners inside the triangle a–b–c. */
  private inside(a: Pt, b: Pt, c: Pt, cell: number): void {
    if (!(cell > 0)) return;
    const den = (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x);
    if (Math.abs(den) < 1) return;
    const x1 = Math.max(a.x, b.x, c.x);
    const z1 = Math.max(a.z, b.z, c.z);
    for (let z = Math.ceil(Math.min(a.z, b.z, c.z) / cell) * cell; z <= z1; z += cell)
      for (let x = Math.ceil(Math.min(a.x, b.x, c.x) / cell) * cell; x <= x1; x += cell) {
        const u = ((x - a.x) * (c.z - a.z) - (z - a.z) * (c.x - a.x)) / den;
        const v = ((b.x - a.x) * (z - a.z) - (b.z - a.z) * (x - a.x)) / den;
        if (u <= EPS || v <= EPS || u + v >= 1 - EPS) continue;
        const h = this.height(x, z, a.s + (b.s - a.s) * u + (c.s - a.s) * v);
        const out = a.y + (b.y - a.y) * u + (c.y - a.y) * v - h;
        const e = out > 0 ? out / this.slack.up : -out / this.slack.down;
        if (e <= this.score) continue;
        this.score = e;
        // Of the three folds that meet here, the sharpest.
        const g = this.ground;
        const bend = (dx: number, dz: number) =>
          Math.abs(g.h(x + dx, z + dz) + g.h(x - dx, z - dz) - 2 * g.h(x, z));
        const bx = bend(cell, 0);
        const bz = bend(0, cell);
        const bd = bend(cell, cell);
        this.fam = bd >= bx && bd >= bz ? 2 : bx >= bz ? 0 : 1;
        this.at = this.fam === 2 ? x + z : this.fam === 0 ? x : z;
      }
  }

  /** The point where a–b crosses a fold. */
  private cross(a: Pt, b: Pt, fam: number, v: number): Pt {
    const fa = along(a, fam);
    const t = (v - fa) / (along(b, fam) - fa);
    const x = fam === 0 ? v : a.x + (b.x - a.x) * t;
    const z = fam === 1 ? v : fam === 2 ? v - x : a.z + (b.z - a.z) * t;
    return this.pt(x, z, a.s + (b.s - a.s) * t);
  }

  /**
   * Cut a shape in two along a fold. `sidesStay`: where the cut meets the shape's own sides it
   * leaves them exactly where they lie (they follow the ground already), so the neighbour that shares
   * a side, and isn't cut there, still meets it with no gap at all.
   */
  private split(poly: Pt[], fam: number, v: number, sidesStay = false): Pt[][] {
    const lo: Pt[] = [];
    const hi: Pt[] = [];
    for (let k = 0; k < poly.length; k++) {
      const p = poly[k]!;
      const q = poly[(k + 1) % poly.length]!;
      const dp = along(p, fam) - v;
      const dq = along(q, fam) - v;
      if (dp <= EPS) lo.push(p);
      if (dp >= -EPS) hi.push(p);
      if ((dp > EPS && dq < -EPS) || (dp < -EPS && dq > EPS)) {
        const m = this.cross(p, q, fam, v);
        if (sidesStay) m.y = p.y + ((q.y - p.y) * dp) / (dp - dq);
        lo.push(m);
        hi.push(m);
      }
    }
    return [lo, hi].filter((s) => s.length >= 3);
  }
}

/** What a family of folds counts along: x, z, x + z, or the distance along the road. */
function along(p: Pt, fam: number): number {
  return fam === 0 ? p.x : fam === 1 ? p.z : fam === 2 ? p.x + p.z : p.s;
}

/** Twice a triangle's signed area on the ground. */
function twice(a: Pt, b: Pt, c: Pt): number {
  return (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x);
}
