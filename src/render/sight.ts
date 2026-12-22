import type { ClientWorld } from '../client/world';

interface Point {
  x: number;
  y: number;
  z: number;
}

/** Nothing lower hides a street from a camera over the town (m): a cottage's garden is in its lot too. */
const TALL = 12;

/**
 * Whether a spot on the ground can be seen from the camera, past the walls of anything tall: people and cars are
 * picked by the ground they are on, and a click on a tower picked whoever was in the street behind it.
 */
export function inSight(
  world: Pick<ClientWorld, 'buildingAt' | 'civicAt'>,
  heights: { buildings: ReadonlyMap<number, number>; civics: ReadonlyMap<number, number> },
  camera: Point,
  ground: Point,
): boolean {
  const [dx, dy, dz] = [ground.x - camera.x, ground.y - camera.y, ground.z - camera.z];
  const len = Math.hypot(dx, dy, dz);
  for (let t = 0; t < len - 6; t += 2) {
    const k = t / len;
    const [x, y, z] = [camera.x + dx * k, camera.y + dy * k, camera.z + dz * k];
    const over = (b: { id: number; y: number } | null, tall: ReadonlyMap<number, number>) => {
      const high = (b && tall.get(b.id)) ?? 0;
      return !!b && high > TALL && y <= b.y + high;
    };
    // (Its walls, not its lot's edge.)
    if (over(world.buildingAt(x, z, -3), heights.buildings)) return false;
    if (over(world.civicAt(x, z, 0.75), heights.civics)) return false;
  }
  return true;
}
