/**
 * Life on the water (City Life, feature 4): ferries, the beach, and the leisure buildings on the shore.
 * The sim side is `src/sim/systems/ferries.ts` (piers and lines) and `waterLeisure.ts` (the beach, the
 * marina and the fishing pier).
 */
import type { CivicDef } from './civic';

/** Ferries: a transit mode of their own, worked out from their piers as train lines are from stations. */
export const FERRY = {
  /** Metres a second between piers, and seconds spent at each. */
  speed: 7,
  dwell: 25,
  /** Boats leave a pier no closer together than this (s). */
  minHeadway: 180,
  /** People walk this much further to a pier than to a bus stop. */
  walkFactor: 1.4,
  /** Seconds a rider would add to sit on the deck rather than drive (as `RAIL.trainBonus`). */
  bonus: 120,
  /** The ground must be at least this deep under a boat's route (m below the water line). */
  depth: -1.2,
  /** Two piers further apart than this by water never share a line (m). */
  maxLeg: 2_600,
};

/** The beach: raster cells (16 m) of sand the player paints along a shore. */
export const BEACH = {
  /** Paid for each cell, once, and each cell's care a month. */
  cost: 60,
  upkeep: 2,
  /**
   * A cell can be beach when its middle is dry, this high at most (m above the water line), no steeper than
   * this, and the next cell over (or the next corner) is water. The ground is drawn as sand up to about
   * 2.6 m, and a coast climbs 1 m in 3 or 4: a cell whose middle is at 5 m has sand along its foot. That
   * leaves some 45 to 120 cells on a coast map, 270 to 340 on Lakelands and 40 to 55 along a river.
   */
  maxHeight: 5,
  maxSlope: 0.3,
  reach: 24,
  brush: { min: 8, max: 80 },
  /** Highest population reached before beaches can be painted. */
  unlockPopulation: 800,
};

/**
 * The buildings on the shore. `civic.ts` adds them to the game's buildings only once the feature is
 * ready (`CITY_LIFE.water`): until then no build menu, milestone or save knows of them.
 */
export const WATER_DEFS: readonly CivicDef[] = [
  {
    id: 'ferrypier',
    name: 'Ferry pier',
    category: 'transit',
    dept: 'transit',
    w: 24,
    d: 24,
    cost: 14_000,
    upkeep: 420,
    ferry: { boats: 2, capacity: 90 },
    waterfront: 'pier',
    blurb:
      'Boats cross the water between piers, and people leave their cars at home. Needs two or more piers on the same water. Stands on the shore with its landing over the water.',
    unlockPopulation: 2_000,
    model: 'ferrypier',
  },
  {
    id: 'marina',
    name: 'Marina',
    category: 'parks',
    dept: 'tourism',
    w: 48,
    d: 32,
    cost: 26_000,
    upkeep: 320,
    leisure: { kind: 'marina', visitors: 180 },
    waterfront: 'pier',
    landValue: { radius: 180, value: 0.1 },
    blurb: 'Berths for little boats, and visitors to look at them. Stands on the shore.',
    unlockPopulation: 5_000,
    model: 'marina',
  },
];
