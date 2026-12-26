import type { Game } from '../game';
import { PARK_PART } from '../render/parkShow';

/** `PARK.unlockPopulation`, said again: the park's own figures come later than this (a test holds the two together). */
export const PARK_OPENS = 1_000;

/**
 * A theme park opens at a thousand residents, between two milestones, so no milestone's card names it: a player past
 * the tutorial (whose last card does) was never told. The page tells it once, of a city it has watched come to that
 * size. One that opens with more has had its thousand long ago.
 */
export class ParkOpens {
  private was: number | null = null;
  /** It has just opened here, and nobody has said so. */
  now = false;

  /** Looked at every now and then; `taught`: the tutorial is running, and says it itself. */
  look(city: { peak: number; unlockAll: boolean }, taught: boolean, may: boolean): void {
    if (this.was !== null && this.was < PARK_OPENS && city.peak >= PARK_OPENS)
      this.now = !taught && may && !city.unlockAll;
    this.was = city.peak;
  }
}

/** Is there one to be had here? Scenarios, challenges and matches were made without (`parkForbids`). */
export const parkMay = (g: Game): boolean => {
  const { stats, options } = g.world;
  return stats.scenario?.status !== 'playing' && !stats.map?.editor && !options.match && !options.challenge;
};

/** To the tool that lays out its field. */
export function takeToPark(g: Game): void {
  void PARK_PART.load();
  g.tools.use('park');
}
