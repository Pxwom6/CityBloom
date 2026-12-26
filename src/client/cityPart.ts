import type { Game } from '../game';
import type { AdvisorId } from '../sim/systems/advisors';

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

let loans = false;
/** The Budget panel, open on what the bank lends (a tip's button). */
export function openLoans(g: Game): void {
  loans = true;
  g.openPanel('budget');
}

/** Was it asked for? Once. */
export function tookLoans(): boolean {
  const was = loans;
  loans = false;
  return was;
}

let advisor: AdvisorId | null = null;
/** The advisors, with the one a tip spoke of first: on a phone the third of them is already out of sight. */
export function openAdvisor(g: Game, id: AdvisorId): void {
  advisor = id;
  g.openPanel('advisors');
}

/** Whose turn is it to stand first? Once. */
export function tookAdvisor(): AdvisorId | null {
  const was = advisor;
  advisor = null;
  return was;
}
