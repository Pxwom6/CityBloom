/**
 * Life on the water on screen (City Life, feature 4; docs/plans/city-life-parts.md): ferries along their
 * lines' `path`, the beach's sand, parasols and swimmers, the marina's boats, anglers, ducks. The city's
 * own come from its lines, its civic buildings and `ClientWorld.beach`; the ducks and the odd rowing boat
 * are scenery, on any lake or river. Nothing here is the sim's.
 *
 * Nothing is drawn yet: the group is empty, and an empty group costs no draw call.
 */
import { Group } from 'three';
import type { ClientWorld } from '../client/world';
import type { Quality } from '../client/settings';
import type { LifeFrame } from './life';

/** What each kind may cost at a quality; 0 is off. (Ferries are always drawn: they are the city's.) */
export interface WaterQuality {
  /** People and parasols on the sand, swimmers and little boats, and ducks. */
  bathers: number;
  boats: number;
  ducks: number;
}
export const WATER_QUALITY: Record<Quality, WaterQuality> = {
  phone: { bathers: 40, boats: 6, ducks: 0 },
  low: { bathers: 60, boats: 8, ducks: 0 },
  medium: { bathers: 180, boats: 16, ducks: 12 },
  high: { bathers: 320, boats: 28, ducks: 24 },
};

/** What it drew last frame (the test API's `getWaterLife().drawn`). */
export interface WaterLifeStats {
  ferries: number;
  bathers: number;
  boats: number;
  ducks: number;
}

export class WaterLifeRenderer {
  readonly group = new Group();
  readonly stats: WaterLifeStats = { ferries: 0, bathers: 0, boats: 0, ducks: 0 };
  quality: WaterQuality = WATER_QUALITY.high;

  constructor(protected readonly world: ClientWorld) {
    this.group.name = 'waterLife';
  }

  update(_f: LifeFrame): void {}
}
