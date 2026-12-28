/** The mayor's house on the map (`HomeShow`), in its card, and what is said of it (`HomeClient`). */
import '../ui/styles/home.css';
import { gateOf, onMap, SLIDE, WATER } from '../home/plot';
import { buildingYaw } from '../render/buildings';
import type { CivicData } from '../sim/protocol';
import type { CameraPose } from '../render/camera';
import { besideCard, clearest } from '../client/clearView';
import type { ClientWorld } from '../client/world';

export { Ride } from '../home/ride';
export { HomeEffects } from '../render/home/show';
export { HomeCards, HomeSection } from '../ui/home/HomeCard';
export { done, rings, WORDS } from '../data/homeWords';

/** On the pavement by the bell, looking at the house. */
export const atGate = (c: CivicData): { x: number; z: number; facing: number } =>
  gateOf({ x: c.x, y: c.y, z: c.z, yaw: buildingYaw(c) });

/**
 * The house, its garden and what is new there, with the card open beside it: from the garden's side, whichever way of
 * those has nothing in front and is nearest to how the player looks now.
 */
export function overHouse(
  world: ClientWorld,
  c: CivicData,
  from: CameraPose,
  screen: { card: number; aspect: number },
): CameraPose {
  const lot = { x: c.x, y: c.y, z: c.z, yaw: buildingYaw(c) };
  const off = (a: number) => Math.abs(Math.atan2(Math.sin(a - from.yaw), Math.cos(a - from.yaw)));
  // (From square across its street to the garden's side: further the other way its own corner hides the slide's window.)
  const yaws = [0, -0.4, -0.8, -1.2].map((a) => lot.yaw + Math.PI + a).sort((a, b) => off(a) - off(b));
  const view = clearest(world, onMap(lot, 1.5, 0), yaws, 58, { low: 0.12, but: c.id });
  // To look past the card the eye goes to the side: turned back by as much, it stands where nothing was in the way.
  const aside = Math.atan((Math.tan(Math.PI / 8) * screen.aspect * screen.card) / Math.cos(0.45));
  return besideCard({ ...view, yaw: view.yaw - aside }, screen.card, 45, screen.aspect);
}

/** How near one is to see who comes down the slide (m), and how far round from the garden's side one may stand. */
const NEAR = 62;
const ROUND = 0.9;
/** The garden from where the camera stands, or the nearest place to that from which the house isn't before the slide. */
export function overGarden(c: CivicData, from: CameraPose): CameraPose {
  const lot = { x: c.x, y: c.y, z: c.z, yaw: buildingYaw(c) };
  const best = lot.yaw + 0.55;
  const off = Math.atan2(Math.sin(from.yaw - best), Math.cos(from.yaw - best));
  return {
    ...onMap(lot, (SLIDE.x + SLIDE.out + WATER.x) / 2, WATER.z),
    distance: Math.min(from.distance, NEAR),
    yaw: from.yaw - off + Math.min(ROUND, Math.max(-ROUND, off)),
    tilt: Math.min(0.35, Math.max(0.2, from.tilt)),
  };
}
