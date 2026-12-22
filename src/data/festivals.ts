/**
 * Festivals and match days (City Life, feature 3): what the city celebrates and when, what each size of
 * it costs and brings, and the stadium's league. The sim side is `src/sim/systems/festivals.ts`.
 *
 * A game month is one day and night, so a festival is that month's evening: it runs from `hour` for
 * `hours` hours. Nothing is held until the mayor asks for it (`setFestival`): a city that never chose
 * plays on exactly as it did before festivals.
 */

export type FestivalId = 'newyear' | 'blossom' | 'midsummer' | 'harvest' | 'lights' | 'townday';
export type FestivalSize = 'none' | 'small' | 'big';
export const FESTIVAL_SIZES: readonly FestivalSize[] = ['none', 'small', 'big'];

/** What one size of a festival costs the city and brings it. */
export interface FestivalShow {
  /** Paid from the treasury as it opens; without the money it isn't held. */
  cost: number;
  /** Visitors it draws that day, on top of the city's others (at full tourism funding). */
  visitors: number;
  /** Cars driving in to it from the highway, as a match day's crowd does. */
  trips: number;
  /** The lift to the mood of homes near the place, fading to nothing at `reach` metres. */
  mood: number;
  reach: number;
  /** Highest population reached before a city this small can hold it. */
  unlockPopulation: number;
}

/** What the place looks like while it is on: the effects in `src/render/festivals.ts` by name. */
export type FestivalLook = 'fireworks' | 'blossom' | 'stalls' | 'lanterns' | 'lights' | 'parade';

export interface FestivalDef {
  id: FestivalId;
  name: string;
  /** One line for the calendar. */
  blurb: string;
  /** Calendar month (0 = January), or the month the city was founded in. */
  month: number | 'founding';
  /** The hour it opens (0–23) and how long it lasts; never past midnight, where the month ends. */
  hour: number;
  hours: number;
  looks: readonly FestivalLook[];
  shows: Record<Exclude<FestivalSize, 'none'>, FestivalShow>;
}

export const FESTIVALS: readonly FestivalDef[] = [
  {
    id: 'newyear',
    name: 'New Year fireworks',
    blurb: 'The year’s first night, seen in with rockets over the rooftops.',
    month: 0,
    hour: 18,
    hours: 6,
    looks: ['fireworks'],
    shows: {
      small: { cost: 1_500, visitors: 150, trips: 80, mood: 0.03, reach: 400, unlockPopulation: 800 },
      big: { cost: 12_000, visitors: 900, trips: 500, mood: 0.06, reach: 800, unlockPopulation: 5_000 },
    },
  },
  {
    id: 'blossom',
    name: 'Blossom Day',
    blurb: 'Rugs under the trees, and petals in everybody’s tea.',
    month: 3,
    hour: 10,
    hours: 8,
    looks: ['blossom', 'stalls'],
    shows: {
      small: { cost: 1_000, visitors: 120, trips: 60, mood: 0.03, reach: 350, unlockPopulation: 800 },
      big: { cost: 8_000, visitors: 700, trips: 380, mood: 0.05, reach: 700, unlockPopulation: 5_000 },
    },
  },
  {
    id: 'midsummer',
    name: 'Midsummer street fair',
    blurb: 'Stalls, bunting and a band that knows four songs.',
    month: 6,
    hour: 14,
    hours: 9,
    looks: ['stalls', 'parade'],
    shows: {
      small: { cost: 1_200, visitors: 160, trips: 90, mood: 0.03, reach: 400, unlockPopulation: 800 },
      big: { cost: 10_000, visitors: 950, trips: 520, mood: 0.06, reach: 750, unlockPopulation: 5_000 },
    },
  },
  {
    id: 'harvest',
    name: 'Harvest market',
    blurb: 'Pumpkins by the barrow, and a prize for the largest marrow.',
    month: 9,
    hour: 9,
    hours: 9,
    looks: ['stalls', 'lanterns'],
    shows: {
      small: { cost: 1_000, visitors: 140, trips: 80, mood: 0.03, reach: 350, unlockPopulation: 800 },
      big: { cost: 8_000, visitors: 800, trips: 440, mood: 0.05, reach: 700, unlockPopulation: 5_000 },
    },
  },
  {
    id: 'lights',
    name: 'Winter lights',
    blurb: 'Every tree in the park wired up, and hot chocolate at the gate.',
    month: 11,
    hour: 16,
    hours: 8,
    looks: ['lights', 'lanterns'],
    shows: {
      small: { cost: 1_500, visitors: 160, trips: 90, mood: 0.03, reach: 400, unlockPopulation: 800 },
      big: { cost: 11_000, visitors: 900, trips: 500, mood: 0.06, reach: 800, unlockPopulation: 5_000 },
    },
  },
  {
    id: 'townday',
    name: 'Town Day',
    blurb: 'The city’s own birthday, with a cake no oven was built for.',
    month: 'founding',
    hour: 12,
    hours: 11,
    looks: ['parade', 'fireworks'],
    shows: {
      small: { cost: 1_200, visitors: 150, trips: 80, mood: 0.04, reach: 400, unlockPopulation: 800 },
      big: { cost: 10_000, visitors: 850, trips: 460, mood: 0.07, reach: 800, unlockPopulation: 5_000 },
    },
  },
];

export const FESTIVAL: ReadonlyMap<FestivalId, FestivalDef> = new Map(FESTIVALS.map((f) => [f.id, f]));
export const FESTIVAL_IDS: readonly FestivalId[] = FESTIVALS.map((f) => f.id);

/** The stadium's league (match days are the stadium's own, M17: `ProjectInfo.matchDays`). */
export const LEAGUE = {
  /** Points for a win, a draw and a defeat. */
  points: { win: 3, draw: 1, loss: 0 },
  /** A season is a calendar year; the cup is played in its last matches. */
  cupRounds: ['quarter', 'semi', 'final'] as const,
  /** Results kept to show (the table keeps the sums). */
  results: 12,
  /**
   * Teams that make up the league where the city has fewer neighbours than places (a scenario's city
   * may have none). Towns of the game's own invention.
   */
  others: ['Thistlewick', 'Marrowdene', 'Upper Pockett', 'Saltergate', 'Fennimoor'],
};
export type CupRound = (typeof LEAGUE.cupRounds)[number];
