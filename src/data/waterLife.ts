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
  /** Boats leave a pier no closer together than this (s), on a line of two piers; closer with more of them. */
  minHeadway: 180,
  /** People walk this much further to a pier than to a bus stop. */
  walkFactor: 1.4,
  /** Seconds a rider would add to sit on the deck rather than drive (as `RAIL.trainBonus`). */
  bonus: 120,
  /**
   * Where a boat is the only way over: the share of its room that is a deck for vans, and how many people a
   * van takes the place of. Goods for the shops go over in vans, and what light industry makes; lorries don't.
   */
  vanShare: 0.1,
  vanSeats: 8,
  /** Full from this share of its room on: the last few seats are never the right ones. */
  full: 0.97,
  /** The ground must be at least this deep under a boat's route (m below the water line). */
  depth: -1.2,
  /** Two piers further apart than this by water never share a line (m). */
  maxLeg: 2_600,
  /** Metres a boat takes to gather way, and to come to rest. */
  ramp: 40,
  /** Where a boat's middle lies at a pier: this far out from its landing (m), or as near to it as the water lets it. */
  stand: 18,
  /** It leaves a pier straight out for this far (m), or as far as the water runs, and turns after that. */
  approach: 40,
  /** What it gives a wide berth: a building standing in the water, and a bridge's piers (m). */
  berth: 12,
  /** Past the middle of a seaport's berth: a container ship lying there, and room to pass it (m). */
  ship: 32,
  /** The marina's berths lie this far out from its back edge, and boats going by keep outside them (m). */
  marina: 34,
  /** Under a bridge it goes through the middle of a span, and only where the deck is this high above the water (m). */
  headroom: 5.8,
  /** The widest a turn is rounded: this much of the way before and after it goes into the curve (m). */
  turn: 110,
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
  brush: { min: 8, max: 80 },
  /** Highest population reached before beaches can be painted. */
  unlockPopulation: 800,
  /**
   * How full it is: nobody at `cool` °C or below, everybody at `warm` and in any heatwave. Rain leaves
   * this share of them on it (light, then heavy), and a storm nobody. They come from `from` and go by `to`.
   */
  cool: 12,
  warm: 20,
  rain: [0.25, 0],
  fog: 0.4,
  from: 7,
  to: 21,
  /** On a full beach, people on the sand and in the water at once, a cell, and visitors a day, a cell. */
  bathers: 4,
  visitors: 5,
  /**
   * What it lifts the mood of a home right beside it, and the share of that left in the depth of winter (a
   * walk along the sand). It fades to nothing `walk` metres off; `full` cells close by are as good as more.
   */
  mood: 0.05,
  winter: 0.3,
  walk: 420,
  full: 10,
  /** Land value beside it, fading to nothing `valueReach` metres off; `valueFull` cells close by give it all. */
  value: 0.09,
  valueReach: 220,
  valueFull: 6,
  /**
   * Dirty water: a cell where the ground's pollution, with this share of the air's, or a sewage outflow
   * within `outflow` metres comes to `foul` is closed. Half of them closed empties the beach, and it opens
   * again once no more than a fifth are.
   */
  foul: 0.3,
  air: 0.5,
  outflow: 240,
  closes: 0.5,
  opens: 0.2,
};

/** The marina's berths, what each pays a month, and the share of them taken in each season. */
export const MOORINGS = {
  berths: 24,
  fee: 26,
  taken: { spring: 0.8, summer: 1, autumn: 0.75, winter: 0.5 },
};

/**
 * Who comes to the shore's buildings whatever the weather, as a share of a fine day's visitors: the marina's
 * cafés keep some, and it takes more than rain to move an angler.
 */
export const SHORE_VISITORS = { marina: 0.3, fishingpier: 0.6 };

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
    ferry: { boats: 2, capacity: 40 },
    waterfront: 'pier',
    blurb:
      'Boats carry people and vans between piers, so homes and shops can grow on an island with no bridge. Lorries, power, water and fire engines don’t go by boat. Needs two or more piers on the same water. Run a road down to the shore: the pier goes on at its end.',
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
    blurb:
      'Berths for little boats: their owners pay for the moorings, and visitors come to look at them. Goes on where a road ends at the shore, or beside a road along it.',
    unlockPopulation: 5_000,
    model: 'marina',
  },
  {
    id: 'fishingpier',
    name: 'Fishing pier',
    category: 'parks',
    dept: 'parks',
    w: 16,
    d: 32,
    cost: 6_000,
    upkeep: 60,
    leisure: { kind: 'fishingpier', visitors: 45 },
    waterfront: 'pier',
    landValue: { radius: 120, value: 0.05 },
    blurb:
      'A long wooden pier, a bait hut and a row of hopeful anglers. Nobody has ever seen one of them catch anything. Goes on where a road ends at the shore, or beside a road along it.',
    unlockPopulation: 800,
    model: 'fishingpier',
  },
];
