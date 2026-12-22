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
const NONE: readonly Pt[] = [];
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
    const parts = this.across(poly) ? this.cutAtLimit(poly) : [poly];
    for (const part of parts) {
      const ring: Pt[] = [];
      part.forEach((p, k) => ring.push(p, ...this.line(p, part[(k + 1) % part.length]!, slack)));
      this.ring(ring, lift, col, slack);
    }
  }

  /** Does a shape lie across the city limit? The ground's cells change size there. */
  across(poly: Pt[]): boolean {
    let any = false;
    let all = true;
    for (const p of poly) {
      const o = p.x < 0 || p.z < 0 || p.x > MAP_SIZE || p.z > MAP_SIZE;
      any ||= o;
      all &&= o;
    }
    return any && !all;
  }

  private cutAtLimit(poly: Pt[]): Pt[][] {
    let parts = [poly];
    for (const v of [0, MAP_SIZE])
      for (const fam of [0, 1]) parts = parts.flatMap((p) => this.split(p, fam, v));
    return parts;
  }

  /**
   * Lay a shape whose sides follow the ground already (`line`): whatever lies on the other side of one
   * and follows it the same way meets it there, however either of them is cut.
   */
  ring(ring: Pt[], lift: number, col: Color, slack: Slack = SURFACE): void {
    this.slack = slack;
    const start = this.out.n;
    this.lay(ring, lift, col, 0);
    this.out.faceUp(start);
  }

  /** An upright face along p–q from `low` to `high` above the ground, seen from its right (or left). */
  wall(p: Pt, q: Pt, low: number, high: number, col: Color, left = false, line = this.line(p, q)): void {
    const o = this.out;
    let a = p;
    for (let k = 0; k <= line.length; k++) {
      const b = line[k] ?? q;
      const [f, t] = left ? [b, a] : [a, b];
      o.tri(f.x, f.y + low, f.z, t.x, t.y + low, t.z, t.x, t.y + high, t.z, col);
      o.tri(f.x, f.y + low, f.z, t.x, t.y + high, t.z, f.x, f.y + high, f.z, col);
      a = b;
    }
  }

  /** The points between a and b, in order, where a line has to bend to follow the ground. */
  line(a: Pt, b: Pt, slack: Slack = SURFACE): readonly Pt[] {
    const cell = this.ground.cell((a.x + b.x) / 2, (a.z + b.z) / 2);
    this.folds = 0;
    this.off = 0;
    if (cell > 0) {
      this.crossings(a, b, a.x, b.x, cell);
      this.crossings(a, b, a.z, b.z, cell);
      this.crossings(a, b, a.x + a.z, b.x + b.z, cell);
    }
    if (this.deck) this.crossings(a, b, a.s, b.s, DECK_STEP);
    if (this.off <= slack.edge) return NONE;
    // In order along the line: between two folds the ground is straight.
    const n = this.folds;
    const { ts, ys } = this;
    for (let i = 1; i < n; i++) {
      const t = ts[i]!;
      const y = ys[i]!;
      let k = i - 1;
      for (; k >= 0 && ts[k]! > t; k--) {
        ts[k + 1] = ts[k]!;
        ys[k + 1] = ys[k]!;
      }
      ts[k + 1] = t;
      ys[k + 1] = y;
    }
    const out: Pt[] = [];
    this.keep(a, b, -1, n, 0, a.y, 1, b.y, slack.edge, out);
    return out;
  }

  /** The folds the line being followed crosses: how far along it (0–1) and the ground's height there. */
  private ts: number[] = [];
  private ys: number[] = [];
  private folds = 0;
  /** How far the ground strays from the straight line between its ends. */
  private off = 0;

  private crossings(a: Pt, b: Pt, fa: number, fb: number, size: number): void {
    const lo = Math.min(fa, fb) + EPS;
    const hi = Math.max(fa, fb) - EPS;
    for (let v = Math.ceil(lo / size) * size; v < hi; v += size) {
      const t = (v - fa) / (fb - fa);
      const y = this.height(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, a.s + (b.s - a.s) * t);
      this.ts[this.folds] = t;
      this.ys[this.folds++] = y;
      const off = Math.abs(a.y + (b.y - a.y) * t - y);
      if (off > this.off) this.off = off;
    }
  }

  /** Bend the line between two of its points where the ground strays from it most, then see to both halves. */
  private keep(
    a: Pt,
    b: Pt,
    from: number,
    to: number,
    t0: number,
    y0: number,
    t1: number,
    y1: number,
    slack: number,
    out: Pt[],
  ): void {
    let most = slack;
    let k = -1;
    for (let i = from + 1; i < to; i++) {
      const off = Math.abs(y0 + ((y1 - y0) * (this.ts[i]! - t0)) / (t1 - t0 || 1) - this.ys[i]!);
      if (off > most) {
        most = off;
        k = i;
      }
    }
    if (k < 0) return;
    const t = this.ts[k]!;
    const y = this.ys[k]!;
    this.keep(a, b, from, k, t0, y0, t, y, slack, out);
    out.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, s: a.s + (b.s - a.s) * t, y });
    this.keep(a, b, k, to, t, y, t1, y1, slack, out);
  }

  private lay(ring: Pt[], lift: number, col: Color, depth: number): void {
    if (ring.length < 3) return;
    let x = 0;
    let z = 0;
    for (const p of ring) {
      x += p.x;
      z += p.z;
    }
    const cell = this.ground.cell(x / ring.length, z / ring.length);
    const tris = this.triangles(ring);
    this.score = 0;
    for (let k = 0; k < tris.length; k += 3) {
      const a = tris[k]!;
      const b = tris[k + 1]!;
      const c = tris[k + 2]!;
      // Each triangle's last side is the cut that made it (the last triangle of all has none).
      if (k + 3 < tris.length) this.edge(c, a, cell, this.slack.up, this.slack.down);
      this.inside(a, b, c, cell);
    }
    if (this.score > 1 && depth < 40) {
      const parts = this.split(ring, this.fam, this.at, true);
      if (parts.length === 2) {
        for (const part of parts) this.lay(part, lift, col, depth + 1);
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

  /**
   * Cut a convex ring (points may lie in a row along its sides) into triangles, three points each, with
   * the cut that made it from the third to the first; the last has none of its own.
   */
  private triangles(ring: Pt[]): Pt[] {
    const n = ring.length;
    if (n === 3) return Math.abs(twice(ring[0]!, ring[1]!, ring[2]!)) < SLIVER ? [] : ring;
    if (n > 4) {
      // From one end to the other, up its two sides by turns, whichever makes the shorter cut.
      const end = farthest(ring, 0);
      const start = farthest(ring, end);
      const up = (end - start + n) % n;
      if (up > 1 && up < n - 1) return zip(ring, start, up);
    }
    const out: Pt[] = [];
    const left = n === 4 && this.flatter(ring) ? [...ring.slice(1), ring[0]!] : [...ring];
    let area = 0;
    for (let k = 1; k < n - 1; k++) area += twice(left[0]!, left[k]!, left[k + 1]!);
    // A triangle with points along its sides, or a plain quad: the shortest cut first.
    while (left.length > 3) {
      const m = left.length;
      let best = -1;
      let len = Infinity;
      let took = 0;
      for (let k = 0; k < m; k++) {
        const a = left[(k + m - 1) % m]!;
        const c = left[(k + 1) % m]!;
        const d = (a.x - c.x) * (a.x - c.x) + (a.z - c.z) * (a.z - c.z);
        if (m === 4 ? best >= 0 : d >= len) continue;
        const t = twice(a, left[k]!, c);
        // Never a triangle of nothing, nor one that leaves only points in a row.
        if (Math.abs(t) < SLIVER || Math.abs(area - t) < SLIVER) continue;
        best = k;
        len = d;
        took = t;
      }
      if (best < 0) return out;
      out.push(left[(best + m - 1) % m]!, left[best]!, left[(best + 1) % m]!);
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
    if (sidesStay && lo.length >= 3 && hi.length >= 3) {
      // Along the cut itself both halves follow the ground, by the same points.
      this.followCut(lo, hi, fam, v);
    }
    return [lo, hi].filter((s) => s.length >= 3);
  }

  private followCut(lo: Pt[], hi: Pt[], fam: number, v: number): void {
    const on = (p: Pt) => Math.abs(along(p, fam) - v) <= EPS;
    const k = lo.findIndex((p, i) => on(p) && on(lo[(i + 1) % lo.length]!));
    if (k < 0) return;
    const a = lo[k]!;
    const b = lo[(k + 1) % lo.length]!;
    const points = this.line(a, b, this.slack);
    if (!points.length) return;
    lo.splice(k + 1, 0, ...points);
    const j = hi.indexOf(b);
    if (j >= 0 && hi[(j + 1) % hi.length] === a) hi.splice(j + 1, 0, ...[...points].reverse());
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

/** The point of a ring furthest from one of its points. */
function farthest(ring: Pt[], from: number): number {
  const p = ring[from]!;
  let best = 0;
  let most = -1;
  for (let k = 0; k < ring.length; k++) {
    const d = (ring[k]!.x - p.x) * (ring[k]!.x - p.x) + (ring[k]!.z - p.z) * (ring[k]!.z - p.z);
    if (d > most) {
      most = d;
      best = k;
    }
  }
  return best;
}

/** Triangles across a ring from `start` to the point `up` places on, each side having points of its own. */
function zip(ring: Pt[], start: number, up: number): Pt[] {
  const n = ring.length;
  const a = (i: number) => ring[(start + i) % n]!;
  const b = (j: number) => ring[(start + n - j) % n]!;
  const down = n - up;
  const out: Pt[] = [];
  const add = (p: Pt, q: Pt, r: Pt) => {
    if (Math.abs(twice(p, q, r)) >= SLIVER) out.push(p, q, r);
  };
  let i = 1;
  let j = 1;
  add(a(1), a(0), b(1));
  while (i < up - 1 || j < down - 1) {
    const p = a(i);
    const q = b(j);
    const pn = i < up - 1 ? a(i + 1) : null;
    const qn = j < down - 1 ? b(j + 1) : null;
    const dp = pn ? (pn.x - q.x) * (pn.x - q.x) + (pn.z - q.z) * (pn.z - q.z) : Infinity;
    const dq = qn ? (qn.x - p.x) * (qn.x - p.x) + (qn.z - p.z) * (qn.z - p.z) : Infinity;
    if (dp <= dq) {
      add(pn!, p, q);
      i++;
    } else {
      add(p, q, qn!);
      j++;
    }
  }
  add(a(i), a(up), b(j));
  return out;
}
