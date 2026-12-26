import type { Place } from '../street/place';
import type { Post, Wall } from '../street/solid';
import { Walker } from '../street/walker';
import { BOARDS, floorUnder, WALKER, type RoomGround } from './ground';
import type { Solid, Step } from './maker';
import { cos, rad, sin } from './shapes';

/**
 * A room as the street's own walker knows a place (`src/street/place.ts`): the same feet, the same run, the same turn
 * and the same jump indoors and out, on what the room says of its floor and its furniture (`RoomGround`).
 */

/** A slope is so many flat pieces to whoever bumps into its side. */
const PIECES = 14;
/** What is no higher than this can be stood on, once they have jumped up on it (m): a stool, a bed, a table. */
const PERCH = 1.1;

/** A box on the floor, turned: its corners. */
function corners(o: { x: number; z: number; deg: number }, u0: number, u1: number, v0: number, v1: number) {
  const [c, s] = [cos(rad(o.deg)), sin(rad(o.deg))];
  const at = (u: number, v: number) => [o.x + u * c + v * s, o.z - u * s + v * c] as const;
  return [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)] as const;
}

const within = (s: Solid, x: number, z: number): boolean => {
  const [dx, dz] = [x - s.x, z - s.z];
  if ('r' in s) return dx * dx + dz * dz < s.r * s.r;
  const [c, n] = [cos(rad(s.deg)), sin(rad(s.deg))];
  return Math.abs(dx * c - dz * n) < s.w / 2 && Math.abs(dx * n + dz * c) < s.d / 2;
};

export class RoomPlace implements Place {
  readonly treads = true;
  private readonly sides: Wall[] = [];
  private readonly round: Post[] = [];

  constructor(private readonly g: Pick<RoomGround, 'walls' | 'steps' | 'solids'>) {
    for (const w of g.walls)
      this.sides.push({ ax: w.a[0], az: w.a[1], bx: w.b[0], bz: w.b[1], y0: -9, y1: 99 });
    for (const s of g.solids) {
      if ('r' in s) this.round.push({ x: s.x, z: s.z, r: s.r, y0: s.y0, y1: s.y1 });
      else this.box(corners(s, -s.w / 2, s.w / 2, -s.d / 2, s.d / 2), s.y0, s.y1);
    }
    for (const s of g.steps) if (s.to !== undefined) this.slope(s, s.to);
  }

  private box(c: ReturnType<typeof corners>, y0: number, y1: number): void {
    c.forEach(([ax, az], k) => {
      const [bx, bz] = c[(k + 1) % 4]!;
      this.sides.push({ ax, az, bx, bz, y0, y1 });
    });
  }

  /**
   * The body of a flight of stairs or a slide: walked under where it is high enough, and up where it is low. Of a ladder
   * the treads a body's breadth ahead are higher than any step: whoever comes up it from its foot isn't stopped by those.
   */
  private slope(s: Step, to: number): void {
    const ahead = (BODY.r * Math.abs(to - s.y)) / s.d;
    for (let k = 0; k < PIECES; k++) {
      const [v0, v1] = [k / PIECES - 0.5, (k + 1) / PIECES - 0.5];
      const h = [v0, v1].map((v) => s.y + (to - s.y) * (v + 0.5));
      const [lo, hi] = [Math.min(...h) - BOARDS, Math.max(...h)];
      corners(s, -s.w / 2, s.w / 2, v0 * s.d, v1 * s.d).forEach(([ax, az], n, c) => {
        const [bx, bz] = c[(n + 1) % 4]!;
        // (The first and the third side of it go across the flight.)
        const y1 = n % 2 ? hi : Math.max(lo, hi - ahead);
        this.sides.push({ ax, az, bx, bz, y0: lo, y1 });
      });
    }
  }

  floor(x: number, z: number, up: number): number {
    let best = floorUnder(this.g, x, z, up - WALKER.step);
    for (const s of this.g.solids)
      if (s.y1 > best && s.y1 <= up && s.y1 <= PERCH && within(s, x, z)) best = s.y1;
    return best;
  }

  walls(x: number, z: number, r: number, lo: number, hi: number, each: (w: Wall) => void): void {
    for (const w of this.sides) {
      if (w.y1 <= lo || w.y0 >= hi) continue;
      if (Math.min(w.ax, w.bx) > x + r || Math.max(w.ax, w.bx) < x - r) continue;
      if (Math.min(w.az, w.bz) > z + r || Math.max(w.az, w.bz) < z - r) continue;
      each(w);
    }
  }

  posts(x: number, z: number, r: number, lo: number, hi: number, each: (p: Post) => void): void {
    for (const p of this.round)
      if (p.y1 > lo && p.y0 < hi && (p.x - x) ** 2 + (p.z - z) ** 2 < (p.r + r) ** 2) each(p);
  }
}

/** The way somebody faces as a room's pieces have it: degrees, 0 to the street. */
export const faceOf = (heading: number): number =>
  (Math.atan2(-Math.cos(heading), -Math.sin(heading)) * 180) / Math.PI;

/** Slim enough for every way through the furniture that `reach` finds. */
export const BODY = { r: WALKER.r - 0.04, step: WALKER.step, tall: WALKER.tall };

/** The player at the door they came in by, looking into the room. */
export function walkerIn(g: RoomGround): Walker {
  const w = new Walker(BODY);
  const wall = g.walls[g.door.wall]!;
  Object.assign(w, { x: g.start.x, z: g.start.z, y: 0, heading: Math.atan2(wall.n[1], wall.n[0]) });
  return w;
}

/** How fast they go to a spot that was tapped: at an easy walk (a share of a run). */
const EASY = 0.5;

/** On their way to a spot that was tapped, with a hop where a step is too high for their feet. */
export class Stroll {
  /** Seconds they have got nowhere, and where they were. */
  private stuck = 0;
  private was = { x: NaN, z: NaN };

  constructor(private readonly way: [number, number, number][]) {}

  /** What their feet are asked for in the next `dt` seconds; null: they are there, or as near as they get. */
  ask(w: Walker, dt: number): { x: number; z: number; jump: boolean } | null {
    while (this.way.length && Math.hypot(this.way[0]![0] - w.x, this.way[0]![2] - w.z) < 0.14)
      this.way.shift();
    const next = this.way[0];
    if (!next) return null;
    const moved = Math.hypot(w.x - this.was.x, w.z - this.was.z);
    this.was = { x: w.x, z: w.z };
    this.stuck = moved < dt * 0.4 ? this.stuck + dt : 0;
    if (this.stuck > 1.2) return null;
    const [dx, dz] = [next[0] - w.x, next[2] - w.z];
    const d = Math.hypot(dx, dz);
    const jump = this.stuck > 0.12 && w.grounded && next[1] > w.y + 0.1;
    return { x: (dx / d) * EASY, z: (dz / d) * EASY, jump };
  }
}
