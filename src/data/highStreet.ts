import type { RoadTypeId } from './roads';

/**
 * The High Street (docs/plans/high-street.md): the one street a town picks for its middle, in five steps paid one at a
 * time. From the second on it is closed to cars. Small: every page has it.
 */
export const HIGH = {
  /** Residents a town has one from. */
  from: 3_000,
  /** What each step costs. */
  costs: [8_000, 14_000, 20_000, 28_000, 40_000],
  /** From this step on no car drives along it. */
  closed: 2,
  /** How long it may be (m). Longer than this nobody carries their shopping. */
  long: [60, 260],
  /**
   * How full the way round may be at the rush hour with everybody on it who drives through here now (1: full). Over it a
   * town's way to work grew by up to three times, below it by a tenth at the most and mostly by nothing to speak of
   * (`scripts/dev/highstreet.ts`).
   */
  full: 1,
  /** A road that would hardly notice them (this much fuller) may be as full as it likes. */
  hardly: 0.1,
  /** Nor may it be so many seconds longer than along the street. (Two minutes were: people left the town for it.) */
  longer: 90,
  /** So few cars a day may have it as long and as full as they like. */
  few: 100,
  /** It has at least so many shops when it is picked. (Of 17 saved towns with 2,500 residents or more, 15 have one.) */
  shops: 3,
  /** To those who are on no call it seems so many times as long: a dustcart comes for the bins, not to save a corner. */
  round: 4,
  /** And to a bus so many times: it goes round, unless its own stop or depot was left standing there. */
  bus: 60,
  /** Whoever lives, works or shops there leaves the car round the corner, so far from it (m). */
  park: 14,
  /** The share of it that comes back when it is given back to the cars, as with whatever is bulldozed. */
  back: 0.25,
} as const;
export const HIGH_STEPS = HIGH.costs.length;

/** A piece of a road, as far as this goes: 1, it is the High Street, and cars drive there; 2, it is closed to them. */
export type HighMark = 1 | 2;

/** The streets that can be one: two pavements and houses along them. */
export const STROLLS: ReadonlySet<RoadTypeId> = new Set(['street', 'avenue', 'boulevard']);
