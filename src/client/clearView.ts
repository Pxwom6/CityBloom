/**
 * Where to stand to see something in the city (City Life): the newspaper's photographer and the Watch buttons
 * both look at a place from the side with the least in the way. A stadium stands among towers, and the
 * way along its street is as likely as not through the middle of one.
 */
import type { CameraPose } from '../render/camera';
import type { ClientWorld } from './world';

interface Spot {
  x: number;
  z: number;
}

/**
 * How far back and how low to stand for fireworks: a big festival's shells open up to 72 m over the park and
 * 30 m across, a small one's up to 44 m, and the top of the picture is that high only from here.
 */
export const SKY = { small: 200, big: 280, tilt: -0.24 };

/** Ways to stand round a building, from square across its street to looking along it (radians). */
const STANDS = [0.6, 0.35, 0.95, 1.25];

/** Those ways round `front`, `hand`'s side of each first. */
export const standsRound = (front: { angle: number; side: 1 | -1 }, hand: 1 | -1): number[] =>
  STANDS.flatMap((lean) => [frontYaw(front) + lean * hand, frontYaw(front) - lean * hand]);

/**
 * The first of `yaws` with the least in the way of seeing `at` from `distance` off; among tall buildings from
 * higher up, but only where that is much the better.
 */
export function clearest(
  world: ClientWorld,
  at: Spot,
  yaws: readonly number[],
  distance: number,
  o: {
    /** The tilt to stand at when nothing is in the way. */
    low: number;
    /** The building looked at. */
    but?: number;
    /** A view of the whole town, which the houses round its middle don't spoil, only one in the lens. */
    town?: boolean;
  },
): CameraPose {
  let best = { yaw: yaws[0]!, tilt: o.low };
  let least = Infinity;
  for (const up of [0, 0.22, 0.47])
    yaws.forEach((yaw, k) => {
      const cost = inTheWay(world, at, yaw, distance, PITCH + o.low + up, o) + k * 2 + up * 260;
      if (cost < least) [best, least] = [{ yaw, tilt: o.low + up }, cost];
    });
  return { x: at.x, z: at.z, distance, ...best };
}

/** How steeply the camera looks down from this near (`CameraController.pitchFor`), before any tilt. */
const PITCH = 0.33;

/** The yaw a camera looks along, from across the road, to see a building's street front. */
const frontYaw = (b: { angle: number; side: 1 | -1 }): number =>
  b.side === 1 ? -b.angle : Math.PI - b.angle;

/** About how tall zoned buildings stand (m), by density; the city's own count as the middle one. */
const TALL = [11, 32, 95];

/**
 * How much of the line from a place up to a camera `distance` off runs through other buildings (m): those near
 * the camera count for more, being all the picture would be of.
 */
function inTheWay(
  world: ClientWorld,
  at: Spot,
  yaw: number,
  distance: number,
  pitch: number,
  o: { but?: number; town?: boolean },
): number {
  const [dx, dz, rise] = [Math.sin(yaw), Math.cos(yaw), Math.tan(pitch)];
  const far = distance * Math.cos(pitch);
  let blocked = 0;
  const step = 7;
  for (let s = o.town ? far * 0.5 : 14; s < far + 8; s += step) {
    const x = at.x + dx * s;
    const z = at.z + dz * s;
    const wide = s > far * 0.6 ? 11 : 6;
    const box = { minX: x - wide, minZ: z - wide, maxX: x + wide, maxZ: z + wide };
    const weight = s > far * 0.6 ? 4 : 1;
    for (const id of world.bldHash.query(box)) {
      const b = id === o.but ? undefined : world.buildings.get(id);
      if (b && (TALL[b.density] ?? 11) + 2 > s * rise) blocked += step * weight;
    }
    for (const id of world.civHash.query(box)) {
      const c = world.civics.get(id);
      if (c && Math.hypot(c.x - at.x, c.z - at.z) > 1 && TALL[1]! > s * rise) blocked += step * weight;
    }
  }
  return blocked;
}
