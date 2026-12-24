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
      small: { cost: 1_500, visitors: 150, trips: 80, mood: 0.06, reach: 400, unlockPopulation: 800 },
      big: { cost: 12_000, visitors: 900, trips: 500, mood: 0.12, reach: 800, unlockPopulation: 5_000 },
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
      small: { cost: 1_000, visitors: 120, trips: 60, mood: 0.06, reach: 350, unlockPopulation: 800 },
      big: { cost: 8_000, visitors: 700, trips: 380, mood: 0.1, reach: 700, unlockPopulation: 5_000 },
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
      small: { cost: 1_200, visitors: 160, trips: 90, mood: 0.06, reach: 400, unlockPopulation: 800 },
      big: { cost: 10_000, visitors: 950, trips: 520, mood: 0.12, reach: 750, unlockPopulation: 5_000 },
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
      small: { cost: 1_000, visitors: 140, trips: 80, mood: 0.06, reach: 350, unlockPopulation: 800 },
      big: { cost: 8_000, visitors: 800, trips: 440, mood: 0.1, reach: 700, unlockPopulation: 5_000 },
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
      small: { cost: 1_500, visitors: 160, trips: 90, mood: 0.06, reach: 400, unlockPopulation: 800 },
      big: { cost: 11_000, visitors: 900, trips: 500, mood: 0.12, reach: 800, unlockPopulation: 5_000 },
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
      small: { cost: 1_200, visitors: 150, trips: 80, mood: 0.07, reach: 400, unlockPopulation: 800 },
      big: { cost: 10_000, visitors: 850, trips: 460, mood: 0.14, reach: 800, unlockPopulation: 5_000 },
    },
  },
];

export const FESTIVAL: ReadonlyMap<FestivalId, FestivalDef> = new Map(FESTIVALS.map((f) => [f.id, f]));
export const FESTIVAL_IDS: readonly FestivalId[] = FESTIVALS.map((f) => f.id);

/** A festival in the middle of a sentence: "the Harvest market", "Blossom Day". */
export function festivalWords(id: FestivalId): string {
  const { name } = FESTIVAL.get(id)!;
  return name.endsWith(' Day') ? name : `the ${name}`;
}
/** Whether its name is of several things: "the Winter lights are over". */
/** How long the rockets go up for at the end of a festival that has them (ticks). */
export const rocketsLast = (id: FestivalId, big: boolean): number =>
  id === 'newyear' ? (big ? 270 : 150) : big ? 130 : 80;
export const festivalPlural = (id: FestivalId): boolean => FESTIVAL.get(id)!.name.endsWith('s');

/**
 * How a festival's cost, its visitors and its good cheer come out on the day (`openFestival`).
 */
export const FESTIVAL_DAY = {
  /** Past this many residents a festival grows with the city, by the square root, up to `most` times. */
  scaleFrom: 20_000,
  scaleMost: 2.5,
  /** How many more a big place holds: the share of the crowd by the place's area (a 48 m square: 1.25). */
  room: { base: 0.5, perMetre: 1 / 64, min: 0.7, max: 1.25 },
  /** Of the crowd, how many come in rain or snow, at its hardest. Snow suits the winter lights. */
  wet: 0.55,
  snowyLights: 1.1,
  /** The rest is luck: between this and this. */
  luck: [0.9, 1.1] as [number, number],
  /** It is still talked about for this many hours after, half as warmly at first and then less and less. */
  glow: { hours: 30, share: 0.6 },
  /** Opened late (chosen on the day itself), as long as this share of its hours is still to come. */
  late: 0.5,
};

/** What the city pays and gets for backing the stadium's team (`setClub`). */
export interface ClubBacking {
  /** Paid before each match; without the money the team plays on its own that day. */
  cost: number;
  /** Points on the team's rating (`matchOdds`). */
  strength: number;
  /** The city's share of the gate, dollars a head. */
  gate: number;
  /** What a win, a draw and a defeat do for approval, for `LEAGUE.cheerHours` hours. */
  cheer: { win: number; draw: number; loss: number };
}
export type ClubSize = Exclude<FestivalSize, 'none'>;

/** Winning the league, and what the season's last match is played for (by place: 1st v 2nd, 3rd v 4th, 5th v 6th). */
export type FinalKind = 'cup' | 'plate' | 'spoon';
export type TitleKind = 'league' | FinalKind;

/**
 * The stadium's league. Match days are the stadium's own (M17: `ProjectInfo.matchDays`), every other
 * month, so a calendar year has six: January to September are the league's five rounds, every team
 * playing each of the others once, and November is finals day: the top two play for the cup, the next two
 * for the plate and the last two to stay off the bottom.
 */
export const LEAGUE = {
  /** Points for a win, a draw and a defeat. */
  points: { win: 3, draw: 1, loss: 0 },
  teams: 6,
  rounds: 5,
  /** Months between match days, and so a round's place in the year. */
  every: 2,
  finals: ['cup', 'plate', 'spoon'] as readonly FinalKind[],
  /** The hour of the kick-off, and on finals day, under the lights. */
  kickOff: 15,
  finalKickOff: 19,
  /** Game minutes (a tick each): a half, the break, and penalties after a final that ends level. */
  half: 45,
  break: 15,
  penalties: 3,
  /** Hours the ground takes to empty after the final whistle. */
  after: 3,
  /** Results kept to show (the table keeps the sums). */
  results: 12,
  /** The ground's seats, and what fills them: the travelling fans, and of the city's residents this share. */
  seats: 30_000,
  crowd: { base: 7_000, share: 0.14, finals: 1.25 },
  /**
   * A team's rating is about 35 to 75. The city's: `base`, plus `mood` times its approval, plus `fans` for
   * every 10,000 residents (at most `fansMost`), plus its backing.
   */
  rating: { base: 36, mood: 26, fans: 1, fansMost: 10 },
  neighbour: { base: 44, perResidents: 1 / 4_000, sizeMost: 8, luck: 16 },
  other: { base: 42, luck: 22 },
  /** Goals a match: at home and away between equals, and the rating that makes it e times as many. */
  goals: { home: 1.55, away: 1.15, edge: 42 },
  backing: {
    small: { cost: 5_000, strength: 6, gate: 0.25, cheer: { win: 0.01, draw: 0, loss: -0.005 } },
    big: { cost: 14_000, strength: 13, gate: 0.6, cheer: { win: 0.02, draw: 0.005, loss: -0.01 } },
  } as Record<ClubSize, ClubBacking>,
  /** How long a result is talked about (hours); a trophy, a good deal longer and by more. */
  cheerHours: 24,
  trophyHours: 72,
  trophyCheer: 0.03,
  /** Paid to a city that backs its team. */
  prizes: { league: 30_000, cup: 20_000, plate: 5_000, spoon: 0 } as Record<TitleKind, number>,
  /**
   * Teams that make up the league where the city has fewer neighbours than places (a scenario's city
   * may have none). Towns of the game's own invention.
   */
  others: ['Thistlewick', 'Marrowdene', 'Upper Pockett', 'Saltergate', 'Fennimoor'],
};

/** What a town's team is called after the town: picked by the town's name (`clubOf`). */
export const CLUB_NAMES = [
  'Rovers',
  'Town',
  'Wanderers',
  'Athletic',
  'Harriers',
  'Albion',
  'Strollers',
  'Thistle',
] as const;

/** Shirt and trim, far enough apart to tell two teams' supporters from the air. */
export const KITS: readonly (readonly [string, string])[] = [
  ['#c8342b', '#ffffff'],
  ['#2f6fd0', '#ffffff'],
  ['#f2b71f', '#2b2d31'],
  ['#2f9a57', '#ffffff'],
  ['#7a49b8', '#f7d774'],
  ['#e8722a', '#2b2d31'],
  ['#1fa3a8', '#ffffff'],
  ['#e05a93', '#ffffff'],
];

/** A whole number from a name, the same everywhere. */
function nameHash(name: string): number {
  let h = 2166136261;
  for (let i = 0; i < name.length; i++) h = Math.imul(h ^ name.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Would two shirts be taken for each other across a pitch? */
function alike(a: string, b: string): boolean {
  let d = 0;
  for (const i of [1, 3, 5]) {
    const by = parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16);
    d += by * by;
  }
  return d < 26_000;
}

export interface Club {
  /** "Thistlewick Rovers". */
  name: string;
  shirt: string;
  trim: string;
}

/** A town's club, worked out from its name; `beside`: another it plays, to be told from by its shirt. */
export function clubOf(town: string, beside?: Club): Club {
  const h = nameHash(town);
  const own = (h >>> 8) % KITS.length;
  // Too like the other side's shirts, and they play in another off the peg.
  const step = 1 + 2 * ((h >>> 16) % 4);
  let k = own;
  for (let i = 0; beside && i < KITS.length && alike(KITS[k]![0], beside.shirt); i++)
    k = (k + step) % KITS.length;
  const [shirt, trim] = KITS[k]!;
  return { name: `${town} ${CLUB_NAMES[h % CLUB_NAMES.length]}`, shirt, trim };
}

/** What each of finals day's matches is called, and what is won. */
export const FINAL_NAMES: Record<FinalKind, string> = {
  cup: 'Cup final',
  plate: 'Plate final',
  spoon: 'Wooden spoon match',
};
export const TITLE_NAMES: Record<TitleKind, string> = {
  league: 'league',
  cup: 'cup',
  plate: 'plate',
  spoon: 'wooden spoon',
};
