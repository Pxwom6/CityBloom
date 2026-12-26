import type { Post, Solid, Wall } from './solid';

/**
 * Somewhere to walk about: a city's streets (`cityPlace.ts`), a room indoors, a test's few walls. The person, the
 * camera behind them and the car ask nothing else of where they are, so all three work wherever one of these is.
 */
export interface Place {
  /**
   * What is low here is there to be stepped on, always (a room's stairs, its plinths): nothing in it is the rim of a
   * planter with the hedge right behind it, where feet stop (`Around.stepOver`).
   */
  readonly treads?: true;
  /**
   * The floor under (x, z) for feet that can reach up to `up`: the highest there is at or below it. Null where
   * nobody can stand (deep water, off the edge of the world).
   */
  floor(x: number, z: number, up: number): number | null;
  /** Open water here, too deep to wade, with no pier over it: where a boat can be. */
  deep?(x: number, z: number): boolean;
  /** Walls that stand between heights `lo` and `hi` and come within `r` of (x, z). */
  walls(x: number, z: number, r: number, lo: number, hi: number, each: (w: Wall) => void): void;
  /** Round things in the way, the same. */
  posts(x: number, z: number, r: number, lo: number, hi: number, each: (p: Post) => void): void;
}

/** Where a solid stands: its zero, and how far it is turned (as three.js turns about y). */
export interface Stand {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

/** A solid put somewhere: asked in the world's metres, answering in them. */
export class Standing {
  private readonly c: number;
  private readonly s: number;
  readonly x0: number;
  readonly z0: number;
  readonly x1: number;
  readonly z1: number;

  constructor(
    readonly solid: Solid,
    readonly at: Stand,
  ) {
    this.c = Math.cos(at.yaw);
    this.s = Math.sin(at.yaw);
    let [x0, z0, x1, z1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const u of [solid.x0, solid.x1])
      for (const v of [solid.z0, solid.z1]) {
        const p = this.out(u, v);
        x0 = Math.min(x0, p.x);
        x1 = Math.max(x1, p.x);
        z0 = Math.min(z0, p.z);
        z1 = Math.max(z1, p.z);
      }
    this.x0 = x0;
    this.z0 = z0;
    this.x1 = x1;
    this.z1 = z1;
  }

  /** A place of its own, in the world's metres. */
  out(u: number, v: number): { x: number; z: number } {
    return { x: this.at.x + u * this.c + v * this.s, z: this.at.z - u * this.s + v * this.c };
  }

  /** A place in the world, in its own metres. */
  into(x: number, z: number): { x: number; z: number } {
    const dx = x - this.at.x;
    const dz = z - this.at.z;
    return { x: dx * this.c - dz * this.s, z: dx * this.s + dz * this.c };
  }

  reaches(x: number, z: number, r: number): boolean {
    return x + r >= this.x0 && x - r <= this.x1 && z + r >= this.z0 && z - r <= this.z1;
  }

  floor(x: number, z: number, up: number): number {
    if (x < this.x0 || x > this.x1 || z < this.z0 || z > this.z1) return -Infinity;
    const dx = x - this.at.x;
    const dz = z - this.at.z;
    return this.at.y + this.solid.floor(dx * this.c - dz * this.s, dx * this.s + dz * this.c, up - this.at.y);
  }

  walls(x: number, z: number, r: number, lo: number, hi: number, each: (w: Wall) => void): void {
    if (!this.reaches(x, z, r)) return;
    const p = this.into(x, z);
    // (Turned, the circle asked about is still that circle: its box is asked for in the solid's own metres.)
    const { walls } = this.solid;
    const { y } = this.at;
    this.solid.within(p.x - r, p.z - r, p.x + r, p.z + r, lo - y, hi - y, (i) => {
      const a = this.out(walls[i]!, walls[i + 1]!);
      const b = this.out(walls[i + 2]!, walls[i + 3]!);
      each({ ax: a.x, az: a.z, bx: b.x, bz: b.z, y0: walls[i + 4]! + y, y1: walls[i + 5]! + y });
    });
  }
}

/** A place made of solids alone: a room, or a test's. */
export class SolidPlace implements Place {
  constructor(
    readonly parts: readonly Standing[],
    readonly round: readonly Post[] = [],
  ) {}

  floor(x: number, z: number, up: number): number | null {
    let best = -Infinity;
    for (const p of this.parts) best = Math.max(best, p.floor(x, z, up));
    return best === -Infinity ? null : best;
  }

  walls(x: number, z: number, r: number, lo: number, hi: number, each: (w: Wall) => void): void {
    for (const p of this.parts) p.walls(x, z, r, lo, hi, each);
  }

  posts(x: number, z: number, r: number, lo: number, hi: number, each: (p: Post) => void): void {
    for (const p of this.round)
      if (p.y1 > lo && p.y0 < hi && (p.x - x) ** 2 + (p.z - z) ** 2 < (p.r + r) ** 2) each(p);
  }
}
