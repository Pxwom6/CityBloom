/**
 * The zoo (docs/plans/zoo.md): its pieces, its animals and what they bring. The sim side is
 * `src/sim/systems/zoo.ts`, where a piece may stand `src/sim/world/zooPlan.ts`.
 *
 * Each kind of animal is a civic building of its own (`zoo_lion`), all on one size of site, so that another kind
 * can move in. A piece needs no road: it joins on to the gate, or to a piece that does.
 */
import type { CivicDef } from './civic';

export const ANIMALS = [
  'penguin',
  'kangaroo',
  'turtle',
  'flamingo',
  'lion',
  'monkey',
  'giraffe',
  'echidna',
  'capybara',
  'elephant',
  'koala',
  'panda',
] as const;
export type AnimalId = (typeof ANIMALS)[number];

export interface AnimalInfo {
  id: AnimalId;
  /** The building's name, and what one is called. */
  name: string;
  one: string;
  cost: number;
  upkeep: number;
  unlockPopulation: number;
  /** Visitors a day the first enclosure of the kind would draw to a big city's zoo. */
  draw: number;
  /** How many live in one, the young ones among them. */
  many: number;
  young: number;
  blurb: string;
  /** A line for whoever stops to read the sign. */
  sign: string;
}

export const ANIMAL_INFO: readonly AnimalInfo[] = [
  {
    id: 'penguin',
    name: 'Penguins',
    one: 'penguin',
    cost: 9_000,
    upkeep: 220,
    unlockPopulation: 2_000,
    draw: 100,
    many: 9,
    young: 2,
    blurb: 'An icy pool with a slide. They queue for it, politely.',
    sign: 'Penguins propose with a pebble. The good pebbles are nearly all gone.',
  },
  {
    id: 'kangaroo',
    name: 'Red kangaroos',
    one: 'kangaroo',
    cost: 7_000,
    upkeep: 170,
    unlockPopulation: 2_000,
    draw: 75,
    many: 5,
    young: 1,
    blurb: 'Red sand, a gum tree and room to hop. Look out for the joey.',
    sign: 'A big red can clear a car in one hop. Please don’t park here.',
  },
  {
    id: 'turtle',
    name: 'Turtles',
    one: 'turtle',
    cost: 6_000,
    upkeep: 130,
    unlockPopulation: 2_000,
    draw: 50,
    many: 5,
    young: 2,
    blurb: 'A warm lagoon with a sandy beach to doze on. No hurry.',
    sign: 'The race against the hare is still being checked by the judges.',
  },
  {
    id: 'flamingo',
    name: 'Flamingos',
    one: 'flamingo',
    cost: 6_000,
    upkeep: 130,
    unlockPopulation: 2_000,
    draw: 55,
    many: 9,
    young: 0,
    blurb: 'A pink lagoon with an island. They practise standing on one leg all day.',
    sign: 'They are pink because of what they eat. So choose lunch with care.',
  },
  {
    id: 'lion',
    name: 'Lions',
    one: 'lion',
    cost: 12_000,
    upkeep: 290,
    unlockPopulation: 5_000,
    draw: 105,
    many: 5,
    young: 2,
    blurb: 'A great warm rock to nap on, a ball of wool as big as a car, and one cardboard box.',
    sign: 'A lion sleeps twenty hours a day. On Mondays it is twenty-one.',
  },
  {
    id: 'monkey',
    name: 'Monkeys',
    one: 'monkey',
    cost: 9_000,
    upkeep: 210,
    unlockPopulation: 5_000,
    draw: 85,
    many: 7,
    young: 2,
    blurb: 'Climbing frames, tyres and ropes. Hold on to your hat.',
    sign: 'Lost: one hat, one phone, two ice creams. Ask a monkey.',
  },
  {
    id: 'giraffe',
    name: 'Giraffes',
    one: 'giraffe',
    cost: 12_000,
    upkeep: 260,
    unlockPopulation: 5_000,
    draw: 95,
    many: 4,
    young: 1,
    blurb: 'Tall trees, a hay basket up a pole and a barn with a very tall door.',
    sign: 'A giraffe’s tongue is half a metre long, and it does like hats too.',
  },
  {
    id: 'echidna',
    name: 'Echidnas',
    one: 'echidna',
    cost: 5_000,
    upkeep: 100,
    unlockPopulation: 5_000,
    draw: 50,
    many: 3,
    young: 1,
    blurb: 'Hollow logs, ferns and a big ant hill to dig in.',
    sign: 'A baby echidna is called a puggle. You may say it again.',
  },
  {
    id: 'capybara',
    name: 'Capybaras',
    one: 'capybara',
    cost: 8_000,
    upkeep: 180,
    unlockPopulation: 5_000,
    draw: 85,
    many: 6,
    young: 2,
    blurb: 'A hot bath, steam and oranges. Nobody here has ever been in a rush.',
    sign: 'Everybody likes a capybara, and the capybara doesn’t mind.',
  },
  {
    id: 'elephant',
    name: 'Elephants',
    one: 'elephant',
    cost: 18_000,
    upkeep: 420,
    unlockPopulation: 10_000,
    draw: 125,
    many: 3,
    young: 1,
    blurb: 'A deep pool, a shower as tall as they are and a very big ball.',
    sign: 'They never forget a face. They have already seen yours.',
  },
  {
    id: 'koala',
    name: 'Koalas',
    one: 'koala',
    cost: 11_000,
    upkeep: 250,
    unlockPopulation: 10_000,
    draw: 105,
    many: 5,
    young: 1,
    blurb: 'Tall gum trees with a seat in every fork. Shh.',
    sign: 'If one is awake, you are very lucky. If two are, tell a keeper.',
  },
  {
    id: 'panda',
    name: 'Giant pandas',
    one: 'panda',
    cost: 26_000,
    upkeep: 550,
    unlockPopulation: 20_000,
    draw: 170,
    many: 3,
    young: 1,
    blurb: 'A bamboo garden, a red pavilion and a tyre to fall out of. The star of any zoo.',
    sign: 'Eats for fourteen hours a day, and falls over for the other ten.',
  },
];
export const ANIMAL = new Map(ANIMAL_INFO.map((a) => [a.id, a]));

/** What a zoo's star may be called: chosen, never typed, so nobody can write anything a friend reads. */
export const ZOO_NAMES = [
  'Peanut',
  'Biscuit',
  'Waffles',
  'Matilda',
  'Banjo',
  'Pickle',
  'Noodle',
  'Mango',
  'Ziggy',
  'Marble',
  'Tuppence',
  'Kevin',
  'Doris',
  'Nugget',
  'Pavlova',
  'Lamington',
  'Wattle',
  'Crumpet',
  'Sprout',
  'Olive',
  'Boomer',
  'Captain',
  'Professor',
  'Duchess',
  'Sir Nibbles',
  'Potato',
  'Dumpling',
  'Meatball',
  'Button',
  'Socks',
  'Thunder',
  'Gary',
  'Snowy',
  'Cocoa',
  'Pepper',
  'Bubbles',
] as const;
export const isZooName = (v: unknown): v is string => (ZOO_NAMES as readonly unknown[]).includes(v);

export type ZooPart = 'gate' | 'pen' | 'keeper' | 'snacks';
/** What a zoo piece is (`CivicDef.zoo`). */
export interface ZooPiece {
  part: ZooPart;
  /** Who lives in an enclosure. */
  animal?: AnimalId;
}

export const ZOO = {
  /** A side of an enclosure, and half of one (m): every piece stands on steps of `step` beside another. */
  pen: 32,
  half: 16,
  step: 16,
  /** The paved rim inside every piece (m): two side by side make a path. */
  rim: 2,
  /** Pieces closer than this (m) are joined. */
  joins: 1.5,
  /** Enclosures at most: past this another adds nothing but work. */
  most: 24,
  /** Enclosures the gate's own keeper looks after, and each keeper's house. */
  gateKeeps: 2,
  houseKeeps: 4,
  /** Enclosures whose visitors one snack stall can serve. */
  stallServes: 4,
  /** What a second enclosure of a kind draws, of the first. */
  again: 0.25,
  /** Each kind beyond the first makes the whole zoo draw this much better, at most `varietyMost`. */
  variety: 0.05,
  varietyMost: 0.55,
  /**
   * How many could come at all: a few from outside whoever lives here, and this share of the residents a day. The
   * fewer there are, the less a grand zoo helps (`reach × draw / (reach + draw)`).
   */
  outside: 160,
  residents: 0.07,
  /** The share of visitors from out of town: they count among the city's (`tourism`). */
  tourists: 0.6,
  /** A ticket, and what a visitor spends where there are snack stalls enough. */
  ticket: 4,
  snack: 2,
  /** Snack stalls keep people longer: the share more that come with stalls enough. */
  snackDraw: 0.1,
  /** What it lifts a home's mood right beside it, fading to nothing this far from the gate (m); all of it at `moodKinds`. */
  mood: 0.07,
  walk: 620,
  moodKinds: 6,
  /** Wet weather leaves this share of the visitors (light, then heavy), and a storm or a blizzard fewest. */
  rain: [0.75, 0.45],
  storm: 0.2,
  /** Open from and to (the crowd on screen; the figures are a day's). */
  opens: 8.5,
  shuts: 18,
} as const;

const PEN_LAND = { radius: 150, value: 0.018 };

export const zooId = (a: AnimalId): string => `zoo_${a}`;

/** The zoo's buildings, for the game's list (`civic.ts`). */
export const ZOO_DEFS: readonly CivicDef[] = [
  {
    id: 'zoogate',
    name: 'Zoo gate',
    category: 'zoo',
    dept: 'parks',
    w: ZOO.pen,
    d: ZOO.half,
    cost: 10_000,
    upkeep: 160,
    zoo: { part: 'gate' },
    landValue: { radius: 200, value: 0.05 },
    unique: true,
    blurb: 'Where a zoo begins. It goes beside a road; enclosures join on behind it and to its sides.',
    unlockPopulation: 2_000,
    model: 'zoogate',
  },
  ...ANIMAL_INFO.map((a): CivicDef => ({
    id: zooId(a.id),
    name: a.name,
    category: 'zoo',
    dept: 'parks',
    w: ZOO.pen,
    d: ZOO.pen,
    cost: a.cost,
    upkeep: a.upkeep,
    zoo: { part: 'pen', animal: a.id },
    landValue: PEN_LAND,
    blurb: a.blurb,
    unlockPopulation: a.unlockPopulation,
    model: zooId(a.id),
  })),
  {
    id: 'zookeeper',
    name: 'Keeper’s house',
    category: 'zoo',
    dept: 'parks',
    w: ZOO.half,
    d: ZOO.half,
    cost: 6_000,
    upkeep: 260,
    zoo: { part: 'keeper' },
    blurb: 'Keepers for four more enclosures, and a kitchen that chops a great many carrots.',
    unlockPopulation: 2_000,
    model: 'zookeeper',
  },
  {
    id: 'zoosnacks',
    name: 'Snack stall',
    category: 'zoo',
    dept: 'parks',
    w: ZOO.half,
    d: ZOO.half,
    cost: 3_000,
    upkeep: 60,
    zoo: { part: 'snacks' },
    blurb: 'Ice cream and hot chips. Visitors stay longer and spend more: one for every four enclosures.',
    unlockPopulation: 2_000,
    model: 'zoosnacks',
  },
];

/** What of each enclosure's visitors the sim counts: the first of its kind, and each more of it. */
export const animalOf = (def: { zoo?: ZooPiece } | undefined): AnimalId | null => def?.zoo?.animal ?? null;
