import { WATER } from '../../home/plot';

/**
 * How the ducks of the mayor's pond go about (docs/plans/mayors-house.md): each on a way of its own, slowly, all on the
 * same water; towards whoever stands at the edge (there may be bread), and away from whoever has just landed in it.
 * On the lot's own metres; nothing here is drawn.
 */

export interface Duck {
  /** Whose it is: a friend's number in the city, or less than nothing for the town's own. */
  of: number;
  x: number;
  z: number;
  y: number;
  /** Which way it faces: (cos, sin) of it is (x, z). */
  way: number;
  /** How far over it leans to look under the water, 0 to 1. */
  dips: number;
}

/** How fast they swim, and when they have been startled (m/s); how fast they turn (radians a second). */
const SPEED = { easy: 0.32, quick: 1.9, turn: 2.6 };
/** How far apart two of them keep (m). */
const APART = 0.95;
/** Seconds they are put out by a splash. */
const CROSS = 2.4;

/** A number from 0 to 1 of a duck's own. */
const own = (id: number, k: number): number => {
  const v = Math.sin(id * 12.9898 + k * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

export class Pond {
  readonly ducks: Duck[] = [];
  private time = 0;
  /** Where somebody landed, and how long ago (s). */
  private fright = { x: 0, z: 0, ago: Infinity };

  /** These live here now. Those who did already stay where they are. */
  house(ids: readonly number[]): void {
    const was = new Map(this.ducks.map((d) => [d.of, d]));
    this.ducks.length = 0;
    for (const of of ids) {
      const [a, r] = [own(of, 1) * Math.PI * 2, 0.35 + own(of, 2) * 0.5];
      const [x, z] = [WATER.x + Math.cos(a) * r * WATER.rx, WATER.z + Math.sin(a) * r * WATER.rz];
      this.ducks.push(was.get(of) ?? { of, x, z, y: WATER.y, way: a + 1.6, dips: 0 });
    }
  }

  splash(x: number, z: number): void {
    this.fright = { x, z, ago: 0 };
  }

  /** `dt` seconds on. `guest`: where somebody stands by the pond, or null. */
  step(dt: number, guest: { x: number; z: number } | null): void {
    this.time += dt;
    this.fright.ago += dt;
    const { ago } = this.fright;
    const cross = ago < CROSS;
    this.ducks.forEach((d, n) => {
      // Where it is off to: round and round on a way that never quite closes, or to whoever may have bread.
      const t = this.time * (0.055 + own(d.of, 3) * 0.03) + own(d.of, 4) * 40;
      let gx = WATER.x + Math.cos(t * 2.1 + own(d.of, 5) * 6) * WATER.rx * (0.45 + 0.4 * Math.sin(t * 0.9));
      let gz = WATER.z + Math.sin(t * 1.7 + own(d.of, 6) * 6) * WATER.rz * (0.45 + 0.4 * Math.cos(t * 1.3));
      let speed = SPEED.easy * (0.7 + own(d.of, 7) * 0.6);
      if (guest) {
        const a = Math.atan2(guest.z - WATER.z, guest.x - WATER.x) + (n - (this.ducks.length - 1) / 2) * 0.32;
        [gx, gz] = [WATER.x + Math.cos(a) * WATER.rx * 0.92, WATER.z + Math.sin(a) * WATER.rz * 0.92];
        speed = SPEED.easy * 2;
      }
      if (cross) {
        const a = Math.atan2(d.z - this.fright.z, d.x - this.fright.x || 1e-3);
        [gx, gz] = [d.x + Math.cos(a) * 2, d.z + Math.sin(a) * 2];
        speed = SPEED.quick * (1 - ago / CROSS) + SPEED.easy;
      }
      let [vx, vz] = [gx - d.x, gz - d.z];
      for (const o of this.ducks) {
        const [dx, dz] = [d.x - o.x, d.z - o.z];
        const far = Math.hypot(dx, dz);
        if (o === d || far > APART) continue;
        const push = ((APART - far) / APART) * 3;
        vx += (far ? dx / far : Math.cos(n)) * push;
        vz += (far ? dz / far : Math.sin(n)) * push;
      }
      const want = Math.hypot(vx, vz);
      const off = Math.atan2(vz, vx) - d.way;
      const turn = Math.atan2(Math.sin(off), Math.cos(off));
      const rests = want < 0.12;
      if (!rests) d.way += Math.max(-SPEED.turn * dt, Math.min(SPEED.turn * dt, turn));
      const v = rests ? 0 : speed * Math.max(0.15, Math.cos(turn)) * Math.min(1, want * 1.5);
      d.x += Math.cos(d.way) * v * dt;
      d.z += Math.sin(d.way) * v * dt;
      // (Never up on the edge.)
      const [ex, ez] = [(d.x - WATER.x) / WATER.rx, (d.z - WATER.z) / WATER.rz];
      const e = Math.hypot(ex, ez);
      if (e > 1) [d.x, d.z] = [WATER.x + (ex / e) * WATER.rx, WATER.z + (ez / e) * WATER.rz];
      const hop = cross ? Math.max(0, Math.sin(Math.min(1, ago / 0.5) * Math.PI)) * 0.55 : 0;
      d.y = WATER.y + Math.sin(this.time * 1.9 + own(d.of, 8) * 6) * 0.018 + hop;
      // Now and then one looks what is under the water.
      const dive = (this.time * 0.11 + own(d.of, 9)) % 1;
      d.dips = cross || guest || dive > 0.2 ? 0 : Math.sin((dive / 0.2) * Math.PI) ** 0.5;
    });
  }
}
