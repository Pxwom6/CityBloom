import type { Mover } from '../../render/roadFlow';
import type { ToyCar } from '../car';

/** How far it is to the tail of whatever drives ahead of a car (m), `left` metres to the left of straight on. */
export function room(car: ToyCar, movers: readonly Mover[], left = 0): number {
  const c = Math.cos(car.heading);
  const s = Math.sin(car.heading);
  let near = Infinity;
  for (const m of movers) {
    const dx = m.x - car.x;
    const dz = m.z - car.z;
    if (m.gone || m.size < 0.6 || Math.abs(dx) > 45 || Math.abs(dz) > 45) continue;
    const ahead = dx * c + dz * s;
    if (ahead > 0 && Math.abs(dz * c - dx * s + left) < 1.9)
      near = Math.min(near, ahead - m.half - car.size.half);
  }
  return near;
}

/** Standing in a queue: nobody's fault, so the jobs' clocks wait with them. */
export const queued = (car: ToyCar, movers: readonly Mover[]): boolean =>
  Math.abs(car.v) < 1.5 && room(car, movers) < 9;
