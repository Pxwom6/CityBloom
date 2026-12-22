/**
 * Festivals on screen (City Life, feature 3; docs/plans/city-life-parts.md): fireworks over the place,
 * strings of lights, stalls, lanterns on the water, bunting on the lamps, crowds. Drawn from the frame's
 * stats (`CityStats.festivals.now`) and the display clock alone; the sim knows nothing of it.
 *
 * Nothing is drawn yet: the group is empty, and an empty group costs no draw call.
 */
import { Group } from 'three';
import type { ClientWorld } from '../client/world';
import type { Quality } from '../client/settings';
import type { Calm } from './calm';
import type { LifeFrame } from './life';

/** What each effect may cost at a quality; 0 is off. (`Calm.soft` tones the flashes down besides.) */
export interface FestivalQuality {
  /** Sparks in the air at once. */
  sparks: number;
  /** Lamps on the strings, and people in the crowd. */
  lights: number;
  crowd: number;
}
export const FESTIVAL_QUALITY: Record<Quality, FestivalQuality> = {
  phone: { sparks: 150, lights: 60, crowd: 20 },
  low: { sparks: 250, lights: 80, crowd: 30 },
  medium: { sparks: 800, lights: 200, crowd: 90 },
  high: { sparks: 1_600, lights: 400, crowd: 160 },
};

/** What it drew last frame (the test API's `getFestivals().drawn`). */
export interface FestivalStats {
  sparks: number;
  lights: number;
  crowd: number;
}

export class FestivalEffects {
  readonly group = new Group();
  readonly stats: FestivalStats = { sparks: 0, lights: 0, crowd: 0 };
  quality: FestivalQuality = FESTIVAL_QUALITY.high;

  constructor(
    protected readonly world: ClientWorld,
    protected readonly calm: Calm,
  ) {
    this.group.name = 'festivals';
  }

  update(_f: LifeFrame): void {}
}
