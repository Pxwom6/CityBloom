import type { Place, Solid, Step } from './maker';
import { insidePlan, type Wall } from './plan';
import type { Built } from './recipe';
import { cos, rad, sin } from './shapes';

/**
 * What of a room can be walked on, in plain data: its floor, whatever stands above it, what is in the way, the walls
 * and the door. This is what the room hands to whoever does the walking; `walk.ts` is the plain walker the rooms
 * have of their own until then.
 */
export interface RoomGround {
  /** The walls' inner faces, round the floor: a walker stays inside them. Metres; the street is at −z. */
  walls: Wall[];
  /** Floors above the floor, and the slopes and stairs up to them (`to`). */
  steps: Step[];
  solids: Solid[];
  door: { x: number; z: number; w: number; wall: number };
  /** Where to stand to come in, and the way to look (radians about y: 0 to the street, π into the room). */
  start: { x: number; z: number; heading: number };
  /** Everything that answers a tap: its number, its middle, and somewhere to stand to reach it. */
  toys: { i: number; x: number; y: number; z: number; from: [number, number] | null }[];
  places: Place[];
}

/** How wide a walker is, what they step up without thinking, and how tall they are. */
export const WALKER = { r: 0.24, step: 0.3, tall: 1.35, reach: 1.7, speed: 2.6 };

/** The floor under a spot, no higher than a walker at `y` could step: the room's own is 0. */
export function floorUnder(g: Pick<RoomGround, 'steps'>, x: number, z: number, y: number): number {
  let best = 0;
  for (const s of g.steps) {
    const h = heightOn(s, x, z);
    if (h !== null && h <= y + WALKER.step && h > best) best = h;
  }
  return best;
}
/** How high a step is over a spot, or null: it isn't over it. */
export function heightOn(s: RoomGround['steps'][number], x: number, z: number): number | null {
  const [dx, dz] = [x - s.x, z - s.z];
  const [c, n] = [cos(rad(s.deg)), sin(rad(s.deg))];
  // (Back into the step's own square: `at` turned x into x·c, −x·s.)
  const [u, v] = [dx * c - dz * n, dx * n + dz * c];
  if (Math.abs(u) > s.w / 2 || Math.abs(v) > s.d / 2) return null;
  return s.to === undefined ? s.y : s.y + (s.to - s.y) * (v / s.d + 0.5);
}

/** Whether a walker standing at `y` would be inside something here. */
export function blocked(
  g: Pick<RoomGround, 'solids' | 'steps' | 'walls'>,
  x: number,
  z: number,
  y: number,
  r = WALKER.r,
): boolean {
  if (!insidePlan(g.walls, x, z)) return true;
  for (const w of g.walls) if ((x - w.mid[0]) * w.n[0] + (z - w.mid[1]) * w.n[1] < r) return true;
  // The body of a flight of stairs, or a slide, where it is too high to step on and too low to walk under.
  for (const s of g.steps) {
    if (s.to === undefined) continue;
    const h = heightOn(s, x, z);
    if (h !== null && h > y + WALKER.step && h < y + WALKER.tall) return true;
  }
  for (const s of g.solids) {
    if (s.y1 <= y + WALKER.step || s.y0 >= y + WALKER.tall) continue;
    const [dx, dz] = [x - s.x, z - s.z];
    if ('r' in s) {
      if (dx * dx + dz * dz < (s.r + r) * (s.r + r)) return true;
      continue;
    }
    const [c, n] = [cos(rad(s.deg)), sin(rad(s.deg))];
    const [u, v] = [Math.abs(dx * c - dz * n) - s.w / 2, Math.abs(dx * n + dz * c) - s.d / 2];
    if (u < 0 && v < 0) return true;
    const [a, b] = [Math.max(0, u), Math.max(0, v)];
    if (a * a + b * b < r * r) return true;
  }
  return false;
}

const CELL = 0.12;

/** A square of the floor at a height, as one number: under an upstairs and on it, or a stair and beside it, are two. */
export const spotKey = (i: number, j: number, y: number): number =>
  ((i + 200) * 1000 + j + 200) * 64 + Math.min(63, Math.round(y / 0.25) + 8);

/** Where can be walked to from the door, by the square; and how to look a spot up. */
export function reach(g: Pick<RoomGround, 'walls' | 'solids' | 'steps' | 'start'>): {
  has(x: number, z: number): boolean;
  spots: [x: number, z: number, y: number][];
} {
  const key = spotKey;
  const flat = (i: number, j: number) => (i + 200) * 1000 + j + 200;
  const seen = new Set<number>();
  const any = new Set<number>();
  const spots: [number, number, number][] = [];
  const q: [number, number, number][] = [[Math.round(g.start.x / CELL), Math.round(g.start.z / CELL), 0]];
  seen.add(key(q[0]![0], q[0]![1], 0));
  while (q.length) {
    const [i, j, y] = q.shift()!;
    spots.push([i * CELL, j * CELL, y]);
    any.add(flat(i, j));
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const [x, z] = [(i + a) * CELL, (j + b) * CELL];
      const h = floorUnder(g, x, z, y);
      if (seen.has(key(i + a, j + b, h))) continue;
      if (blocked(g, x, z, h, WALKER.r - 0.03)) continue;
      seen.add(key(i + a, j + b, h));
      q.push([i + a, j + b, h]);
    }
  }
  return { has: (x, z) => any.has(flat(Math.round(x / CELL), Math.round(z / CELL))), spots };
}

export function groundOf(room: Built): RoomGround {
  const wall = room.walls[room.door.wall]!;
  const [x, z] = [room.door.x + wall.n[0] * 0.62, room.door.z + wall.n[1] * 0.62];
  const g: RoomGround = {
    walls: room.walls,
    steps: room.steps,
    solids: room.solids,
    door: room.door,
    start: { x, z, heading: Math.atan2(-wall.n[0], -wall.n[1]) },
    toys: [],
    places: room.places,
  };
  // (Something right inside the door: a step aside from it.)
  if (blocked(g, x, z, 0)) {
    let best = Infinity;
    for (let i = -12; i <= 12; i++)
      for (let j = -12; j <= 12; j++) {
        const [a, b] = [x + i * 0.1, z + j * 0.1];
        const d = i * i + j * j;
        if (d < best && !blocked(g, a, b, 0)) [best, g.start.x, g.start.z] = [d, a, b];
      }
  }
  const { spots } = reach(g);
  g.toys = room.toys.map((t, i) => {
    const [a, b] = [t.box.min, t.box.max];
    const mid = [0, 1, 2].map((k) => (a[k]! + b[k]!) / 2) as [number, number, number];
    let from: [number, number] | null = null;
    let least = Infinity;
    for (const [sx, sz] of spots) {
      const dx = Math.max(a[0]! - sx, 0, sx - b[0]!);
      const dz = Math.max(a[2]! - sz, 0, sz - b[2]!);
      const d = Math.sqrt(dx * dx + dz * dz);
      if (d < least) [least, from] = [d, [sx, sz]];
    }
    return { i, x: mid[0], y: mid[1], z: mid[2], from: least <= WALKER.reach ? from : null };
  });
  return g;
}
