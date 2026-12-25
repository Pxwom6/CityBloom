import type { Game } from '../game';

/**
 * A part of the City panel asked for from elsewhere (a tip's button, What's new): the panel opens on it. Asked once,
 * taken once: opened by hand it stands on the tab it was left on.
 */
export type CityPart = 'dress';
let asked: CityPart | null = null;

export function openCityPart(g: Game, part: CityPart): void {
  asked = part;
  if (g.panel === 'city') g.notify();
  else g.openPanel('city');
}

/** What was asked for and not shown yet. */
export const cityPart = (): CityPart | null => asked;

/** It is on show now. */
export function tookCityPart(): CityPart | null {
  const was = asked;
  asked = null;
  return was;
}
