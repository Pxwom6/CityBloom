/**
 * Where to stand to see something in the city (City Life): the newspaper's photographer and the Watch buttons
 * both look at a place from the side with the least in the way. A stadium stands among towers, and the
 * way along its street is as likely as not through the middle of one.
 */
import { buildingYaw } from '../render/buildings';
import type { CameraPose } from '../render/camera';
import { streetOf } from '../render/streetOf';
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

/**
 * To see what goes on at a city building and in its street: up the street, from whichever end is nearer to how
 * the player is looking now (`yaw`), or from the first side with nothing in the way (a stadium among towers was a
 * picture of a tower). `sky`: low and back, with room over the rooftops for rockets.
 */
export function placeView(
  world: ClientWorld,
  at: Spot & { civic: number },
  distance: number,
  yaw: number,
  sky = false,
): CameraPose {
  const c = world.civics.get(at.civic);
  const st = c && streetOf(world, c, buildingYaw(c), 30);
  const near = (a: number) => Math.abs(Math.atan2(Math.sin(a - yaw), Math.cos(a - yaw)));
  const nearest = (yaws: number[]) => yaws.sort((a, b) => near(a) - near(b));
  const yaws = c ? nearest(standsRound(c, 1)) : [yaw];
  if (st) {
    const t = st.curve.tangentAt(st.s);
    // (The camera stands off along (sin yaw, cos yaw); a little to the side, it sees into the park as well.)
    const along = Math.atan2(t.x, t.z);
    yaws.unshift(...nearest([along + 0.32 * st.side, along + Math.PI - 0.32 * st.side]));
  }
  return clearest(world, at, yaws, distance, { low: sky ? SKY.tilt : 0 });
}

/** Along a street, or nearly: so far off its line one sees down it, and what stands on it isn't in a row (radians). */
const LEANS = [0.3, 0.16, 0.45, 0];

/**
 * To see all of a street, from near by and low: along it, from the end and the side nearest to how the player looks now
 * that no building stands before. `t`: the way it goes in its middle.
 */
export function alongStreet(
  world: ClientWorld,
  at: Spot,
  t: Spot,
  distance: number,
  yaw: number,
): CameraPose {
  const along = Math.atan2(t.x, t.z);
  const near = (a: number) => Math.abs(Math.atan2(Math.sin(a - yaw), Math.cos(a - yaw)));
  const ends = [along, along + Math.PI].sort((a, b) => near(a) - near(b));
  const yaws = ends.flatMap((end) =>
    LEANS.flatMap((l) => [end + l, end - l].sort((a, b) => near(a) - near(b))),
  );
  return clearest(world, at, yaws, distance, { low: 0 });
}

/** What lies over the picture at each side of it, as a share of its width or height: cards, bars, a phone's rail. */
export interface Covered {
  left: number;
  right: number;
  top: number;
  foot: number;
}

/** The same view, with what is looked at in the middle of what is left of the picture. */
export function inTheFree(pose: CameraPose, c: Covered, fov: number, aspect: number): CameraPose {
  const half = Math.tan((fov * Math.PI) / 360) * pose.distance;
  const [sin, cos] = [Math.sin(pose.yaw), Math.cos(pose.yaw)];
  // (To the right, and towards whoever looks: what stands on the ground there goes to the left, and up.)
  const right = half * aspect * (c.right - c.left);
  const near = (half * (c.foot - c.top)) / Math.sin(PITCH + pose.tilt);
  return { ...pose, x: pose.x + cos * right + sin * near, z: pose.z - sin * right + cos * near };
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
