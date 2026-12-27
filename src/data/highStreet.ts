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
  /** Where it leads nowhere, so much of its end stays free (m), and so far from its end an engine turns round. */
  turn: { room: 15, at: 5 },
  /** What the town has of it, once all of it is there (`src/sim/systems/highGains.ts`); of fewer steps less (`share`). */
  gain: {
    /** By steps paid for. */
    share: [0, 0.25, 0.55, 0.75, 0.9, 1],
    /** Its shops have so much more custom. */
    shops: 0.2,
    /** Homes up to `full` from it (m) are so much more cheerful, and beyond `reach` no more at all. */
    mood: 0.04,
    full: 60,
    reach: 260,
    /** The same of what land is worth. */
    value: 0.07,
    valueFull: 30,
    valueReach: 130,
    /** People a day who come only to look. */
    visitors: 120,
  },
  /** The share of it that comes back when it is given back to the cars, as with whatever is bulldozed. */
  back: 0.25,
} as const;
export const HIGH_STEPS = HIGH.costs.length;

/** How much of what it is good for a town has: with the cars back on it, as much as with flags alone. */
export const highShare = (step: number, shut: boolean): number =>
  HIGH.gain.share[shut ? step : Math.min(step, HIGH.closed - 1)] ?? 0;

/** A piece of a road, as far as this goes: 1, it is the High Street, and cars drive there; 2, it is closed to them. */
export type HighMark = 1 | 2;

/** The streets that can be one: two pavements and houses along them. */
export const STROLLS: ReadonlySet<RoadTypeId> = new Set(['street', 'avenue', 'boulevard']);
