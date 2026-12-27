/** The mayor's house on the map (`HomeShow`), in its card, and what is said of it (`HomeClient`). */
import '../ui/styles/home.css';
import { BELL, onMap, SLIDE, WATER } from '../home/plot';
import { buildingYaw } from '../render/buildings';
import type { CivicData } from '../sim/protocol';
import type { CameraPose } from '../render/camera';

export { Ride } from '../home/ride';
export { HomeEffects } from '../render/home/show';
export { HomeCards, HomeSection } from '../ui/home/HomeCard';
export { done, rings, WORDS } from '../data/homeWords';

/** On the pavement by the bell, looking at the house. */
export function atGate(c: CivicData): { x: number; z: number; facing: number } {
  const lot = { x: c.x, y: c.y, z: c.z, yaw: buildingYaw(c) };
  const at = onMap(lot, BELL.x - 0.5, BELL.z - 2);
  const to = onMap(lot, BELL.x - 0.5, BELL.z);
  return { ...at, facing: Math.atan2(to.z - at.z, to.x - at.x) };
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
