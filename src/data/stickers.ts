/**
 * The sticker book (City Life, feature 5): its pages, its stickers and how each is won, and the looks
 * stickers unlock for the player's own screen. The book is the player's, not a city's: what is won is
 * kept in the browser (`src/client/stickers.ts`), and each sticker is drawn in `src/ui/stickerArt.tsx`.
 *
 * How a sticker is won is one of three kinds, named by `check.by`:
 * - `achievement`: one of the 14 the sim has always awarded (`achievements.ts`, `progress.ts`). Their ids
 *   and their meaning are kept, and so is their place in each city's save.
 * - `city`: a figure the sim can count from the state it has, asked for by the `stickers` query
 *   (`src/sim/systems/stickerFacts.ts`). It is only read, never saved: a new sticker of this kind must not
 *   become an achievement, or every city that has earned it would play on from a different state.
 * - `page`: something the page counts for itself (photos taken, fires put out), kept with the book.
 */
import { ACHIEVEMENTS } from './achievements';
import { lifeReady, type LifeFeature } from './cityLife';
import { SEASONS, WEATHER_KINDS } from './climate';

export type StickerPageId =
  | 'building'
  | 'people'
  | 'money'
  | 'green'
  | 'travel'
  | 'street'
  | 'weather'
  | 'disasters'
  | 'trade'
  | 'zoo'
  | 'war'
  | 'friends'
  | 'making'
  | 'silly';

export interface StickerPage {
  id: StickerPageId;
  name: string;
  /** Under the page's name. */
  line: string;
  /** The page's colour: its band and its tab (white words are read on it). */
  colour: string;
}

export const STICKER_PAGES: readonly StickerPage[] = [
  { id: 'building', name: 'Building', line: 'Roads, roofs and very tall things.', colour: '#2f6aa8' },
  { id: 'people', name: 'People', line: 'Everyone who calls it home.', colour: '#b83c66' },
  { id: 'money', name: 'Money', line: 'Where it comes from, and where it goes.', colour: '#94650a' },
  { id: 'green', name: 'Green', line: 'Leaves, clean taps and quiet chimneys.', colour: '#3a7a38' },
  { id: 'travel', name: 'Getting about', line: 'Wheels, rails and the long way round.', colour: '#bf4a22' },
  { id: 'street', name: 'On foot', line: 'Your own city, from the pavement.', colour: '#5b5fb5' },
  { id: 'weather', name: 'Weather', line: 'Whatever falls out of the sky.', colour: '#2b7596' },
  { id: 'disasters', name: 'Disasters', line: 'It was like that when we got here.', colour: '#a1402c' },
  { id: 'trade', name: 'Trade', line: 'Things in, things out, people through.', colour: '#1f7670' },
  { id: 'zoo', name: 'Zoo', line: 'Everybody here has a name and a favourite snack.', colour: '#8a5a1e' },
  { id: 'war', name: 'War', line: 'For cities founded with rival neighbours.', colour: '#5f6a36' },
  { id: 'friends', name: 'Friends', line: 'Better with someone to blame.', colour: '#7650ac' },
  { id: 'making', name: 'Making', line: 'Made by you, not by the game.', colour: '#a85512' },
  { id: 'silly', name: 'Silly', line: 'All of them secret. None of them sensible.', colour: '#ad3a88' },
];

/**
 * Figures the sim counts for stickers (the `stickers` query answers with every one of them). What each
 * is stands beside it in `stickerFacts.ts`.
 */
export const STICKER_FACTS = [
  // How far along the old 14 are, where that is a number.
  'residents',
  'savings',
  'visitors',
  'landmarks',
  'covered',
  'schooling',
  // Building, people and money.
  'towers',
  'projects',
  'wins',
  'income',
  'lightTouch',
  'boutiques',
  // Green.
  'parks',
  'recycled',
  'freshAir',
  'cleanSewage',
  // Getting about.
  'roundabouts',
  'busTrips',
  'tramTrips',
  'trainTrips',
  'flyovers',
  'deadEnds',
  // Weather and disasters.
  'ploughed',
  'keptCool',
  'craterParks',
  // Trade.
  'partners',
  'byAir',
  'bySea',
  'diggings',
  'smellyHotels',
  // War and friends.
  'units',
  'raidsBeaten',
  'pacts',
  'friendsNext',
  // City Life's other features.
  'festivals',
  'titles',
  'ferryTrips',
  'beach',
  'islanders',
  'desertFolk',
  // The zoo: kinds of animal in open enclosures, visitors a day, and stars with a name somebody chose.
  'zooKinds',
  'zooGuests',
  'zooNamed',
] as const;
export type StickerFact = (typeof STICKER_FACTS)[number];

/** Things the page counts for itself. */
export const PAGE_COUNTS = [
  'photos',
  'nightPhotos',
  'stormPhotos',
  'fires',
  'scratches',
  'rides',
  'chases',
  'lessons',
  'videos',
  'ownBuildings',
  'ownMaps',
  'pairs',
  'fullTables',
  'matches',
  'challenges',
  'followed',
  'papers',
  'ducks',
  'saucers',
  // Down in the street (`src/client/streetStickers.ts`): times down, metres on foot and at the wheel, rooms.
  'streets',
  'walked',
  'driven',
  'rooms',
  'dressed',
] as const;
export type PageCount = (typeof PAGE_COUNTS)[number];

/** Things of which the page collects one of each kind: what there is to collect. */
export const PAGE_SETS = {
  photoSeasons: SEASONS as readonly string[],
  weatherSeen: WEATHER_KINDS as readonly string[],
  disastersSeen: ['earthquake', 'tornado', 'flood', 'meteor'] as readonly string[],
  /** Every job there is down there (`src/street/jobs/types.ts`), done to its end. */
  jobsDone: ['taxi', 'delivery', 'fire', 'chase'] as readonly string[],
} as const;
export type PageSet = keyof typeof PAGE_SETS;

export type StickerCheck =
  | { by: 'achievement'; id: string }
  | { by: 'city'; fact: StickerFact; goal: number }
  | { by: 'page'; count: PageCount | PageSet; goal: number };

/** What a sticker's figure is a figure of, for its progress in words. */
export type StickerUnit = 'money' | 'percent' | 'metres';

export interface StickerDef {
  id: string;
  page: StickerPageId;
  name: string;
  /** How it is won, in a few words (shown under its silver outline). */
  blurb: string;
  check: StickerCheck;
  /** One of the old 14, whose check is yes or no: the figure that says how far along it is. */
  towards?: { fact: StickerFact; goal: number };
  unit?: StickerUnit;
  /** A secret: until it is won, this riddle stands in place of its name, its drawing and how it is won. */
  riddle?: string;
  /** The hard one of its page: gold-edged, and it glitters. */
  shiny?: true;
  /** Needs another feature of City Life: not in the book until that is ready. */
  needs?: LifeFeature;
}

/** The old 14: the page each goes on, and how far along each is where that can be counted. */
const OLD: Record<string, Pick<StickerDef, 'page' | 'towards' | 'unit' | 'shiny'>> = {
  firstStreet: { page: 'building' },
  village: { page: 'people', towards: { fact: 'residents', goal: 800 } },
  lightsOn: { page: 'building' },
  debtFree: { page: 'money' },
  safeStreets: { page: 'people', towards: { fact: 'covered', goal: 90 }, unit: 'percent' },
  greenGrid: { page: 'green', shiny: true },
  scholars: { page: 'people', towards: { fact: 'schooling', goal: 100 }, unit: 'percent' },
  comeback: { page: 'disasters', shiny: true },
  touristTrap: { page: 'trade', towards: { fact: 'visitors', goal: 1_000 }, shiny: true },
  skyline: { page: 'building', towards: { fact: 'landmarks', goal: 3 } },
  nestEgg: { page: 'money', towards: { fact: 'savings', goal: 500_000 }, unit: 'money', shiny: true },
  metropolis: { page: 'people', towards: { fact: 'residents', goal: 100_000 }, shiny: true },
  underTheDome: { page: 'war', shiny: true },
  firstBomb: { page: 'war' },
};

const old = (id: string): StickerDef => {
  const a = ACHIEVEMENTS.find((x) => x.id === id)!;
  return { id, name: a.name, blurb: a.blurb, check: { by: 'achievement', id }, ...OLD[id]! };
};
const city = (fact: StickerFact, goal = 1): StickerCheck => ({ by: 'city', fact, goal });
const page = (count: PageCount | PageSet, goal = 1): StickerCheck => ({ by: 'page', count, goal });

/** Every sticker there is, in the book's order. (`STICKERS` leaves out those whose feature isn't ready.) */
export const ALL_STICKERS: readonly StickerDef[] = [
  // Building.
  old('firstStreet'),
  old('lightsOn'),
  old('skyline'),
  {
    id: 'topFloor',
    page: 'building',
    name: 'Room at the top',
    blurb: 'Five high-density buildings at their top level.',
    check: city('towers', 5),
  },
  {
    id: 'cutTheRibbon',
    page: 'building',
    name: 'Cut the ribbon',
    blurb: 'Finish a big project. A stadium, say.',
    check: city('projects'),
    shiny: true,
  },
  {
    id: 'castaway',
    page: 'building',
    name: 'Castaway',
    blurb: '2,000 residents on the Islands.',
    check: city('islanders', 2_000),
    needs: 'lands',
  },
  // People.
  old('village'),
  old('safeStreets'),
  old('scholars'),
  old('metropolis'),
  {
    id: 'secondTerm',
    page: 'people',
    name: 'Four more years',
    blurb: 'Win an election.',
    check: city('wins'),
  },
  {
    id: 'oohAah',
    page: 'people',
    name: 'Ooh! Aah!',
    blurb: 'Hold three different festivals.',
    check: city('festivals', 3),
    needs: 'festivals',
  },
  // Money.
  old('debtFree'),
  old('nestEgg'),
  {
    id: 'payday',
    page: 'money',
    name: 'Payday',
    blurb: 'Make $20,000 a month after the bills.',
    check: city('income', 20_000),
    unit: 'money',
  },
  {
    id: 'lightTouch',
    page: 'money',
    name: 'Light touch',
    blurb: 'Turn a profit with every tax at 6% or less, and 2,000 residents.',
    check: city('lightTouch'),
  },
  {
    id: 'windowShopping',
    page: 'money',
    name: 'Window shopping',
    blurb: 'Three high-wealth shops. They like parks and landmarks.',
    check: city('boutiques', 3),
  },
  {
    id: 'backOfTheNet',
    page: 'money',
    name: 'Back of the net',
    blurb: 'Win the league or the cup.',
    check: city('titles'),
    needs: 'festivals',
  },
  // Green.
  old('greenGrid'),
  {
    id: 'greenThumb',
    page: 'green',
    name: 'Green thumb',
    blurb: 'Ten parks and plazas in one city.',
    check: city('parks', 10),
  },
  {
    id: 'secondLife',
    page: 'green',
    name: 'Second life',
    blurb: 'Recycle 500 units of garbage in a day.',
    check: city('recycled', 500),
  },
  {
    id: 'freshAir',
    page: 'green',
    name: 'Breath of fresh air',
    blurb: 'Ten factories, 5,000 residents, and nine homes in ten out of the smoke.',
    check: city('freshAir', 90),
    unit: 'percent',
  },
  {
    id: 'clearStream',
    page: 'green',
    name: 'Clear as a stream',
    blurb: 'Treat all the sewage of 2,000 residents, with no outflow.',
    check: city('cleanSewage'),
  },
  {
    id: 'sandcastle',
    page: 'green',
    name: 'Sandcastle',
    blurb: 'Paint a beach of 20 squares.',
    check: city('beach', 20),
    needs: 'water',
  },
  // Getting about.
  {
    id: 'roundWeGo',
    page: 'travel',
    name: 'Round we go',
    blurb: 'Build a roundabout.',
    check: city('roundabouts'),
  },
  {
    id: 'roomForOneMore',
    page: 'travel',
    name: 'Room for one more',
    blurb: '500 trips by bus in a day.',
    check: city('busTrips', 500),
  },
  {
    id: 'dingDing',
    page: 'travel',
    name: 'Ding ding',
    blurb: '300 trips by tram in a day.',
    check: city('tramTrips', 300),
  },
  {
    id: 'allAboard',
    page: 'travel',
    name: 'All aboard',
    blurb: '300 trips by train in a day.',
    check: city('trainTrips', 300),
    shiny: true,
  },
  {
    id: 'upAndOver',
    page: 'travel',
    name: 'Up and over',
    blurb: 'Build a flyover: one road over another.',
    check: city('flyovers'),
  },
  {
    id: 'shipmates',
    page: 'travel',
    name: 'Mind the gap',
    blurb: '200 trips by ferry in a day.',
    check: city('ferryTrips', 200),
    needs: 'water',
  },
  // On foot.
  {
    id: 'onFoot',
    page: 'street',
    name: 'Mind the kerb',
    blurb: 'Go down into the street of your own city.',
    check: page('streets'),
  },
  {
    id: 'goodShoes',
    page: 'street',
    name: 'Good shoes',
    blurb: 'Walk 3 km. They were new this morning.',
    check: page('walked', 3_000),
    unit: 'metres',
  },
  {
    id: 'longWayHome',
    page: 'street',
    name: 'The long way home',
    blurb: 'Drive 10 km through your own traffic.',
    check: page('driven', 10_000),
    unit: 'metres',
  },
  {
    id: 'onlyLooking',
    page: 'street',
    name: 'Only looking',
    blurb: 'Go in at ten doors. Wipe your feet.',
    check: page('rooms', 10),
  },
  {
    id: 'bestShirt',
    page: 'street',
    name: 'Best shirt on',
    blurb: 'Go out in clothes you chose yourself.',
    check: page('dressed'),
  },
  {
    id: 'manyHats',
    page: 'street',
    name: 'Many hats',
    blurb: 'Do all four jobs: taxi, deliveries, fires and robbers.',
    check: page('jobsDone', 4),
    shiny: true,
  },
  // Weather.
  {
    id: 'snowPatrol',
    page: 'weather',
    name: 'Snow patrol',
    blurb: 'Plough 2 km of road in a day.',
    check: city('ploughed', 2_000),
    unit: 'metres',
  },
  {
    id: 'keepCool',
    page: 'weather',
    name: 'Keeping cool',
    blurb: 'Power for all 2,000 residents through a heatwave.',
    check: city('keptCool'),
  },
  {
    id: 'fourSeasons',
    page: 'weather',
    name: 'Four seasons',
    blurb: 'Save a photo in each season.',
    check: page('photoSeasons', SEASONS.length),
    shiny: true,
  },
  {
    id: 'flashPhoto',
    page: 'weather',
    name: 'Flash photography',
    blurb: 'Save a photo of a thunderstorm.',
    check: page('stormPhotos'),
  },
  {
    id: 'bitOfEverything',
    page: 'weather',
    name: 'A bit of everything',
    blurb: 'See every kind of weather, seven in all.',
    check: page('weatherSeen', WEATHER_KINDS.length),
  },
  {
    id: 'highNoon',
    page: 'weather',
    name: 'High noon',
    blurb: '2,000 residents in the Desert.',
    check: city('desertFolk', 2_000),
    needs: 'lands',
  },
  // Disasters.
  old('comeback'),
  {
    id: 'blueLights',
    page: 'disasters',
    name: 'Blue lights',
    blurb: 'Put out ten fires.',
    check: page('fires', 10),
  },
  {
    id: 'onlyAScratch',
    page: 'disasters',
    name: 'Only a scratch',
    blurb: 'A disaster that damages buildings and flattens none.',
    check: page('scratches'),
  },
  {
    id: 'fullSet',
    page: 'disasters',
    name: 'The full set',
    blurb: 'See out an earthquake, a tornado, a flood and a meteor.',
    check: page('disastersSeen', PAGE_SETS.disastersSeen.length),
  },
  {
    id: 'souvenir',
    page: 'disasters',
    name: 'Souvenir',
    blurb: 'Build a park beside a meteor’s crater.',
    check: city('craterParks'),
  },
  {
    id: 'bigBreakfast',
    page: 'disasters',
    name: 'Mind the duck',
    blurb: 'See a giant duck through its breakfast, and off again.',
    check: page('ducks'),
  },
  // Trade.
  old('touristTrap'),
  {
    id: 'goodNeighbours',
    page: 'trade',
    name: 'Good neighbours',
    blurb: 'Deals with two neighbours at once.',
    check: city('partners', 2),
  },
  {
    id: 'nowBoarding',
    page: 'trade',
    name: 'Now boarding',
    blurb: '500 visitors a day by air.',
    check: city('byAir', 500),
  },
  {
    id: 'landAhoy',
    page: 'trade',
    name: 'Land ahoy',
    blurb: '150 visitors a day by sea.',
    check: city('bySea', 150),
  },
  {
    id: 'buriedTreasure',
    page: 'trade',
    name: 'Buried treasure',
    blurb: 'Dig up ore, or pump oil, from a deposit.',
    check: city('diggings'),
  },
  {
    id: 'foreignExchange',
    page: 'trade',
    name: 'Foreign exchange',
    blurb: 'See off a flying saucer: some things go, some things come back.',
    check: page('saucers'),
  },
  // The zoo.
  {
    id: 'openDay',
    page: 'zoo',
    name: 'Open day',
    blurb: 'Your zoo has its first visitors. One has dropped an ice cream.',
    check: city('zooGuests'),
  },
  {
    id: 'headKeeper',
    page: 'zoo',
    name: 'Head keeper',
    blurb: 'Three kinds of animal, all fed, brushed and told they are lovely.',
    check: city('zooKinds', 3),
  },
  {
    id: 'answersToBiscuit',
    page: 'zoo',
    name: 'Answers to Biscuit',
    blurb: 'You gave the star of an enclosure a new name.',
    check: city('zooNamed'),
  },
  {
    id: 'formAQueue',
    page: 'zoo',
    name: 'Form a queue',
    blurb: '500 people a day come to see your animals. The penguins are used to it.',
    check: city('zooGuests', 500),
  },
  {
    id: 'wholeArk',
    page: 'zoo',
    name: 'The whole ark',
    blurb: 'A zoo with all twelve kinds of animal.',
    shiny: true,
    check: city('zooKinds', 12),
  },
  // War.
  old('underTheDome'),
  old('firstBomb'),
  {
    id: 'fallIn',
    page: 'war',
    name: 'Fall in',
    blurb: 'Train five units.',
    check: city('units', 5),
  },
  {
    id: 'notToday',
    page: 'war',
    name: 'Not today',
    blurb: 'Beat off a raid.',
    check: city('raidsBeaten'),
  },
  {
    id: 'shakeOnIt',
    page: 'war',
    name: 'Shake on it',
    blurb: 'Sign a pact of friendship with a neighbour.',
    check: city('pacts'),
  },
  // Friends.
  {
    id: 'twoHeads',
    page: 'friends',
    name: 'Two heads',
    blurb: 'Run one city together with a friend.',
    check: page('pairs'),
  },
  {
    id: 'fullTable',
    page: 'friends',
    name: 'Full table',
    blurb: 'Four mayors in one city at once.',
    check: page('fullTables'),
    shiny: true,
  },
  {
    id: 'onYourMarks',
    page: 'friends',
    name: 'On your marks',
    blurb: 'Play a quick match to the end.',
    check: page('matches'),
  },
  {
    id: 'overTheFence',
    page: 'friends',
    name: 'Over the fence',
    blurb: 'Share a region with a friend’s city.',
    check: city('friendsNext'),
  },
  {
    id: 'mayorOfTheWeek',
    page: 'friends',
    name: 'Mayor of the week',
    blurb: 'Post a score in the weekly challenge.',
    check: page('challenges'),
  },
  {
    id: 'noseyNeighbour',
    page: 'friends',
    name: 'Nosy neighbour',
    blurb: 'Follow six residents at once.',
    check: page('followed', 6),
    needs: 'people',
  },
  // Making.
  {
    id: 'sayCheese',
    page: 'making',
    name: 'Say cheese',
    blurb: 'Save a photo from photo mode.',
    check: page('photos'),
  },
  {
    id: 'rollFilm',
    page: 'making',
    name: 'Roll film',
    blurb: 'Make a timelapse video of a city.',
    check: page('videos'),
  },
  {
    id: 'mapMaker',
    page: 'making',
    name: 'Map maker',
    blurb: 'Play a city on a map you made.',
    check: page('ownMaps'),
  },
  {
    id: 'brightSpark',
    page: 'making',
    name: 'Bright spark',
    blurb: 'Finish three lessons in Learn.',
    check: page('lessons', 3),
  },
  {
    id: 'hotOffThePress',
    page: 'making',
    name: 'Hot off the press',
    blurb: 'Read three issues of the paper.',
    check: page('papers', 3),
    needs: 'paper',
  },
  {
    id: 'myOwnWork',
    page: 'making',
    name: 'All my own work',
    blurb: 'Put a building you made in a city.',
    check: page('ownBuildings'),
    shiny: true,
  },
  // Silly: secrets, every one.
  {
    id: 'nightOwl',
    page: 'silly',
    name: 'Night owl',
    blurb: 'You saved a photo between two and four in the morning.',
    riddle: 'The city looks different when it’s asleep. Got a picture?',
    check: page('nightPhotos'),
  },
  {
    id: 'areWeThereYet',
    page: 'silly',
    name: 'Are we there yet?',
    blurb: 'You rode along with one car for a whole minute.',
    riddle: 'Pick a car. Go where it goes. Complain.',
    check: page('rides'),
  },
  {
    id: 'dizzy',
    page: 'silly',
    name: 'Dizzy',
    blurb: 'You built five roundabouts in one city.',
    riddle: 'Round and round and round and round and round.',
    check: city('roundabouts', 5),
  },
  {
    id: 'roomWithAView',
    page: 'silly',
    name: 'Room with a view',
    blurb: 'You put a hotel beside a landfill.',
    riddle: 'The hotel’s brochure didn’t mention the smell.',
    check: city('smellyHotels'),
  },
  {
    id: 'noWayBack',
    page: 'silly',
    name: 'No way back',
    blurb: 'You built a one-way street into a dead end.',
    riddle: 'A street anyone can drive into, and nobody can drive out of.',
    check: city('deadEnds'),
  },
  {
    id: 'stormChaser',
    page: 'silly',
    name: 'Storm chaser',
    blurb: 'You rode along with a car while a tornado was about.',
    riddle: 'A drive in the country, on the one day everybody else stays in.',
    check: page('chases'),
    shiny: true,
  },
];

/** The stickers in this build's book. */
export const STICKERS: readonly StickerDef[] = ALL_STICKERS.filter((s) => !s.needs || lifeReady(s.needs));
export const STICKER: ReadonlyMap<string, StickerDef> = new Map(STICKERS.map((s) => [s.id, s]));

/** The looks the stickers unlock (a list of its own, `looks.ts`: the relay checks what is sent against it). */
export * from './looks';
