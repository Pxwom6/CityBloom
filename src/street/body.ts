import type { Place } from './place';
import type { Post, Wall } from './solid';

/** Radians to within half a turn either way. */
export const wrap = (a: number): number => a - Math.round(a / (Math.PI * 2)) * Math.PI * 2;

export interface Spot {
  x: number;
  z: number;
}

/** What a move came to: where, and which way the walls it ran into pushed (nothing when it ran into none). */
export interface Moved extends Spot {
  nx: number;
  nz: number;
  hit: boolean;
}

/** What stands near a body, gathered once a step. */
export class Around {
  readonly walls: Wall[] = [];
  readonly posts: Post[] = [];

  /** Everything between two heights within `r` of (x, z). */
  gather(place: Place, x: number, z: number, r: number, lo: number, hi: number): this {
    this.walls.length = 0;
    this.posts.length = 0;
    place.walls(x, z, r, lo, hi, (w) => this.walls.push(w));
    place.posts(x, z, r, lo, hi, (p) => this.posts.push(p));
    return this;
  }

  /**
   * Of what `gather` found, what ends below `step` is stepped on to, and no wall, be it straight or round. But the rim
   * of a planter, with the hedge right behind it, has no room for anybody on top: there they stop before it, not with
   * their feet in it (`rims`: in a place that may have such things).
   */
  stepOver(x: number, z: number, step: number, r: number, rims = true): this {
    const { walls, posts } = this;
    this.low.length = 0;
    let n = 0;
    for (const p of posts) if (p.y1 > step) posts[n++] = p;
    posts.length = n;
    n = 0;
    for (const w of walls)
      if (w.y1 > step) walls[n++] = w;
      else this.low.push(w);
    walls.length = n;
    if (!n || !rims) return this;
    for (const w of this.low) {
      const d = Math.sqrt(toWall(w, x, z));
      if (d > r * 2 || d < 1e-4) continue;
      const [ox, oz] = [near.x + ((near.x - x) / d) * TOE, near.z + ((near.z - z) / d) * TOE];
      let room = r * SQUEEZE;
      for (let k = 0; k < n; k++) room = Math.min(room, Math.sqrt(toWall(walls[k]!, ox, oz)));
      if (room < r * SQUEEZE) walls.push(w);
    }
    return this;
  }
  private readonly low: Wall[] = [];

  /** How far (x, z) is from the nearest of it, up to `most`. */
  clearance(x: number, z: number, most = Infinity): number {
    let d = most;
    for (const w of this.walls) d = Math.min(d, Math.sqrt(toWall(w, x, z)));
    for (const p of this.posts) d = Math.min(d, Math.sqrt((p.x - x) ** 2 + (p.z - z) ** 2) - p.r);
    return d;
  }

  /** Is any wall between two places? */
  between(ax: number, az: number, bx: number, bz: number): boolean {
    for (const w of this.walls) if (crosses(w, ax, az, bx, bz)) return true;
    return false;
  }
}

const near = { x: 0, z: 0 };
/** So far on to a step whoever climbs it stands at the least (m). */
const TOE = 0.15;

/** How far (x, z) is from a wall, squared; `near` is the point of it nearest. */
function toWall(w: Wall, x: number, z: number): number {
  const ux = w.bx - w.ax;
  const uz = w.bz - w.az;
  const long = ux * ux + uz * uz;
  const t = long > 0 ? Math.max(0, Math.min(1, ((x - w.ax) * ux + (z - w.az) * uz) / long)) : 0;
  near.x = w.ax + ux * t;
  near.z = w.az + uz * t;
  return (x - near.x) ** 2 + (z - near.z) ** 2;
}

/** Does the way from a to b go through a wall? */
function crosses(w: Wall, ax: number, az: number, bx: number, bz: number): boolean {
  const side = (px: number, pz: number, qx: number, qz: number, x: number, z: number) =>
    (qx - px) * (z - pz) - (qz - pz) * (x - px);
  const a = side(w.ax, w.az, w.bx, w.bz, ax, az);
  const b = side(w.ax, w.az, w.bx, w.bz, bx, bz);
  if (a > 0 === b > 0) return false;
  const c = side(ax, az, bx, bz, w.ax, w.az);
  const d = side(ax, az, bx, bz, w.bx, w.bz);
  return c > 0 !== d > 0;
}

/** How near its middle may come to a wall, in shares of its size, where it is squeezed between two. */
const SQUEEZE = 0.45;

/**
 * Take a round body of size `r` from one place towards another among what is `around`, sliding along whatever it
 * meets. Its middle never crosses a wall: where it can't be kept clear of them it stays where it was.
 */
export function slide(around: Around, from: Spot, dx: number, dz: number, r: number, out: Moved): Moved {
  let { x, z } = from;
  out.nx = out.nz = 0;
  out.hit = false;
  const steps = Math.max(1, Math.ceil(Math.sqrt(dx * dx + dz * dz) / (r * 0.4)));
  for (let k = 0; k < steps; k++) {
    let px = x + dx / steps;
    let pz = z + dz / steps;
    let pushed = false;
    for (let round = 0; round < 5; round++) {
      let deepest = 1e-4;
      let nx = 0;
      let nz = 0;
      const press = (ox: number, oz: number, size: number) => {
        let ux = px - ox;
        let uz = pz - oz;
        let d = Math.sqrt(ux * ux + uz * uz);
        if (size - d <= deepest) return;
        if (d < 1e-6) {
          // Right on it: back the way it came.
          ux = x - ox;
          uz = z - oz;
          d = Math.sqrt(ux * ux + uz * uz) || 1;
          deepest = size;
        } else deepest = size - d;
        nx = ux / d;
        nz = uz / d;
      };
      for (const w of around.walls) if (toWall(w, px, pz) < r * r) press(near.x, near.z, r);
      for (const p of around.posts) press(p.x, p.z, r + p.r);
      if (!nx && !nz) break;
      px += nx * deepest;
      pz += nz * deepest;
      out.nx += nx * deepest;
      out.nz += nz * deepest;
      pushed = true;
    }
    if (pushed) {
      out.hit = true;
      // (Where it already stood closer than that, it may move as long as it gets no closer.)
      const clear = around.clearance(px, pz, r);
      if (clear < r * SQUEEZE && clear < around.clearance(x, z, r)) break;
    }
    if (around.between(x, z, px, pz)) break;
    x = px;
    z = pz;
  }
  const push = Math.sqrt(out.nx * out.nx + out.nz * out.nz);
  if (push > 1e-6) {
    out.nx /= push;
    out.nz /= push;
  }
  out.x = x;
  out.z = z;
  return out;
}

/** The way round a corner of land: where straight on can't be stood on, these turns are tried, in this order (radians). */
export const TURNS = [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2, 1.5, -1.5];

/**
 * The nearest place to (x, z) with a floor, clear of all walls by `r`, within `most` metres: rings of tries going
 * out. Null: there is none.
 */
export function clearSpot(
  place: Place,
  x: number,
  z: number,
  up: number,
  r: number,
  most: number,
): { x: number; y: number; z: number } | null {
  const around = new Around();
  for (let ring = 0; ring <= most; ring += r) {
    const n = Math.max(1, Math.ceil((Math.PI * 2 * ring) / (r * 1.6)));
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      const px = x + Math.cos(a) * ring;
      const pz = z + Math.sin(a) * ring;
      const y = place.floor(px, pz, up);
      if (y === null) continue;
      if (around.gather(place, px, pz, r * 1.2, y + 0.5, y + 1.6).clearance(px, pz, r * 1.2) >= r)
        return { x: px, y, z: pz };
    }
  }
  return null;
}
