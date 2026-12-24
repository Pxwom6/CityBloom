import { blocked, floorUnder, WALKER, type RoomGround } from './ground';

/** The plain walker: goes where it is pushed, slides along what is in the way, climbs stairs. */
export interface Walker {
  x: number;
  z: number;
  y: number;
  /** Which way they look: degrees, 0 to the street, as a piece's. */
  face: number;
  /** 0 to 1: how fast they are going, for their legs. */
  pace: number;
  /** Metres walked. */
  far: number;
  /** Sliding down a pole or dropping from a step: how fast. */
  fall: number;
}

export const walkerAt = (g: RoomGround): Walker => ({
  x: g.start.x,
  z: g.start.z,
  y: 0,
  face: (g.start.heading * 180) / Math.PI,
  pace: 0,
  far: 0,
  fall: 0,
});

/** One step of `dt` seconds towards (`dx`, `dz`) in the room, 1 long at full tilt. */
export function step(w: Walker, g: RoomGround, dx: number, dz: number, dt: number): void {
  const push = Math.min(1, Math.sqrt(dx * dx + dz * dz));
  const speed = push * WALKER.speed;
  if (push > 0.05) {
    const to = (Math.atan2(-dx, -dz) * 180) / Math.PI;
    const turn = ((to - w.face + 540) % 360) - 180;
    w.face += turn * Math.min(1, dt * 12);
    // Small steps, so nobody walks through a table leg; past a corner by going round it.
    const n = Math.max(1, Math.ceil((speed * dt) / 0.06));
    const [ux, uz] = [(dx / push) * ((speed * dt) / n), (dz / push) * ((speed * dt) / n)];
    for (let i = 0; i < n; i++) {
      const at =
        go(w, g, ux, uz) ||
        go(w, g, ux, 0) ||
        go(w, g, 0, uz) ||
        go(w, g, ux * 0.6 + uz * 0.6, uz * 0.6 - ux * 0.6) ||
        go(w, g, ux * 0.6 - uz * 0.6, uz * 0.6 + ux * 0.6);
      if (!at) break;
      w.far += Math.sqrt(ux * ux + uz * uz);
    }
  }
  w.pace += (push - w.pace) * Math.min(1, dt * 10);
  const h = floorUnder(g, w.x, w.z, w.y);
  if (h >= w.y) {
    w.y += (h - w.y) * Math.min(1, dt * 14);
    w.fall = 0;
  } else {
    w.fall = Math.min(4, w.fall + dt * 9);
    w.y = Math.max(h, w.y - w.fall * dt);
  }
}

function go(w: Walker, g: RoomGround, dx: number, dz: number): boolean {
  if (dx * dx + dz * dz < 1e-10) return false;
  const [x, z] = [w.x + dx, w.z + dz];
  const y = floorUnder(g, x, z, w.y);
  // (Already in something, a moved chair say: any way out will do.)
  if (blocked(g, x, z, Math.max(y, w.y - 0.05)) && !blocked(g, w.x, w.z, w.y)) return false;
  [w.x, w.z] = [x, z];
  return true;
}
