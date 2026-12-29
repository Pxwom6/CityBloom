import type { Mood, Ring } from '../sim/park/ring';

/**
 * The theme park's own numbers (docs/plans/theme-park.md): what there is to put in one, what it costs and brings. The
 * sums over them are in `src/sim/systems/themePark.ts`, where things may stand in `src/sim/park/plan.ts`.
 */

/** Rides and stalls, in the order the row shows them; and what stands about. (A coaster is a thing of its own.) */
export const PARK_KINDS = [
  'carousel',
  'slide',
  'teacups',
  'dodgems',
  'haunted',
  'ship',
  'wheel',
  'tower',
  'popcorn',
  'icecream',
  'balloons',
  'bench',
  'queue',
] as const;
export type ParkKind = (typeof PARK_KINDS)[number];

export interface ParkInfo {
  id: ParkKind;
  name: string;
  /** Its site (m), front to the south: whole squares of the park's 4 m grid. */
  w: number;
  d: number;
  /** As high as it gets (m): what a coaster has to clear. */
  top: number;
  cost: number;
  upkeep: number;
  /** What it adds to the park's fun, and how many it takes a day without a queue. */
  fun: number;
  takes: number;
  what: 'ride' | 'stall' | 'bit';
  blurb: string;
}

const ride = (
  id: ParkKind,
  name: string,
  [w, d, top]: [number, number, number],
  [cost, upkeep, fun, takes]: [number, number, number, number],
  blurb: string,
): ParkInfo => ({ id, name, w, d, top, cost, upkeep, fun, takes, what: 'ride', blurb });
const small = (
  what: 'stall' | 'bit',
  id: ParkKind,
  name: string,
  [w, d, top]: [number, number, number],
  [cost, upkeep, fun]: [number, number, number],
  blurb: string,
): ParkInfo => ({ id, name, w, d, top, cost, upkeep, fun, takes: 0, what, blurb });

export const PARK_INFO: readonly ParkInfo[] = [
  ride(
    'carousel',
    'Carousel',
    [16, 16, 11],
    [18_000, 130, 16, 190],
    'Round and round, on a duck if you’re quick.',
  ),
  ride(
    'slide',
    'Helter-skelter',
    [12, 12, 17],
    [12_000, 90, 12, 140],
    'Up the stairs, down on a mat, back in the queue.',
  ),
  ride(
    'teacups',
    'Teacups',
    [16, 16, 6],
    [16_000, 110, 14, 170],
    'Spin the wheel. Then try to walk in a straight line.',
  ),
  ride(
    'dodgems',
    'Dodgems',
    [24, 16, 9],
    [22_000, 160, 20, 180],
    'The idea is to miss each other. Nobody has heard of the idea.',
  ),
  ride(
    'haunted',
    'Wonky ghost house',
    [20, 16, 13],
    [24_000, 170, 21, 190],
    'The ghost says “boo”, and then “sorry”.',
  ),
  ride(
    'ship',
    'Swing ship',
    [20, 12, 13],
    [25_000, 180, 22, 170],
    'A bit higher every time. Sit at the back.',
  ),
  ride(
    'wheel',
    'Sunflower wheel',
    [20, 12, 17],
    [28_000, 210, 24, 170],
    'Flower pots for seats, and a view of everybody’s house.',
  ),
  ride(
    'tower',
    'Drop tower',
    [12, 12, 30],
    [34_000, 260, 28, 150],
    'Slowly up. A nice look round. And then…',
  ),
  small('stall', 'popcorn', 'Popcorn stall', [4, 4, 7], [3_000, 25, 3], 'You can smell it from the gate.'),
  small(
    'stall',
    'icecream',
    'Ice cream stall',
    [4, 4, 9],
    [3_000, 25, 3],
    'Two scoops. Three if you ask nicely.',
  ),
  small('stall', 'balloons', 'Balloon stall', [4, 4, 8], [3_000, 25, 3], 'Hold on tight, or wave goodbye.'),
  small(
    'bit',
    'bench',
    'Bench and lamp',
    [4, 4, 6],
    [200, 1, 0.5],
    'For whoever has just been on the teacups.',
  ),
  small(
    'bit',
    'queue',
    'Queue rails',
    [12, 4, 4],
    [300, 1, 0.5],
    'People wait longer when it looks like a proper queue.',
  ),
];
export const PARK_THING: ReadonlyMap<string, ParkInfo> = new Map(PARK_INFO.map((t) => [t.id, t]));

/**
 * The travelling fair (docs/plans/first-ride.md) moves on when a city opens its first park. The gate then goes up on
 * its old pitch and costs this ($), field and all; and it leaves one of its rides behind, for nothing, with the ground
 * and the path to it. Once in a city's life (`SimState.fair`).
 */
export const FUNFAIR = { gate: 5_000, ride: 'slide' } as const satisfies { gate: number; ride: ParkKind };

/** The gate's site and height, square across the park's front in the middle. */
export const PARK_GATE = { w: 16, d: 4, top: 12 } as const;

export const PARK = {
  /** The tutorial’s last step: whoever gets that far has a treat to build. */
  unlockPopulation: 1_000,
  /** The gate, its first field and the path in (a city's first: `FUNFAIR.gate`); and what they cost a month. */
  cost: 12_000,
  upkeep: 90,
  /** The first field: this many of its squares (16 m) along the road, and this many back from it. */
  first: [6, 5],
  /** As small as a park can start, where roads and houses leave it no more. */
  least: 12,
  /** Each square painted on to it, and a month. */
  square: 250,
  squareUpkeep: 2,
  /** A square of path (4 m). */
  path: 20,
  /** The most of it there can be: squares of field, things, and coasters among them. */
  squares: 288,
  things: 60,
  coasters: 3,
  /** Between the first and the last corner of one square's ground (m): steeper is no place for a carousel. */
  steep: 6,
  /** The field brush (m). */
  brush: 20,
  /** A ride is found from a path this near (squares of 4 m), and gets one of its own to it if there is a way. */
  joins: 3,

  /** A coaster: its station and train, a metre of track, a metre of that for every metre it is high, a trip upside down. */
  coaster: { base: 9_000, metre: 90, high: 6, over: 2_500, upkeep: 0.008, fun: 10, point: 9, takes: 200 },

  /** Guests a day for a point of fun, if everybody could come. */
  perFun: 3,
  /** How many could: from a village's share to all of them, at so many residents. */
  reach: [0.35, 25_000],
  /** The second of a kind is worth this much of the first, the third this much of that. */
  again: 0.5,
  /** What the park is worth to its guests: this, and this much for a point of fun. */
  worth: [4, 0.05],
  price: { least: 0, most: 40, first: 5 },
  /** What a guest spends at the stalls, by how many of the three kinds there are; one stall serves so many a day. */
  spend: 3,
  serves: 220,
  /** Weather: an ice cream day, fog, rain from light to heavy, a storm, snow (with the lights on). */
  weather: { heat: 1.15, fog: 0.8, rain: [0.75, 0.4], storm: 0.1, snow: 0.3 },
  /** From out of town, and so visitors to the city like any others. */
  tourists: 0.4,
  /** Homes this near are happier for it, by so much with so much fun. */
  mood: { reach: 420, most: 0.06, fun: 120 },
  /** Closed for the winter it costs this much of its upkeep. */
  shut: 0.5,
  /** What comes back for a thing taken away; all of it until its month is out. */
  refund: 0.5,
} as const;

/** What a park or a coaster is called: picked, never typed, so nobody can write anything a friend reads. */
export const PARK_NAMES = [
  'Wobbly Park',
  'Funfair Fields',
  'The Big Wheeze',
  'Candyfloss Corner',
  'Lost Hat Park',
  'Whoops-a-Daisy',
  'Giggle Meadows',
  'Sticky Fingers',
  'Loopy Gardens',
  'Whizz-Bang Park',
  'Custard Common',
  'Up and Down Land',
] as const;
export const COASTER_FIRST = [
  'The Mighty',
  'Grandad’s',
  'The Peckish',
  'The Wobbly',
  'Aunty Bev’s',
  'The Last',
  'Captain',
  'The Flying',
  'The Sneaky',
  'Super',
  'The Terrible',
  'The Runaway',
] as const;
export const COASTER_LAST = [
  'Noodle',
  'Dipper',
  'Grub',
  'Pancake',
  'Trousers',
  'Pigeon',
  'Sausage',
  'Comet',
  'Badger',
  'Zipper',
  'Cheeseburger',
  'Shopping Trolley',
] as const;
/** What the sign at its station says, from the two numbers of its name. */
export const coasterName = ([a, b]: readonly [number, number]): string =>
  `${COASTER_FIRST[a]} ${COASTER_LAST[b]}`;

export interface ReadyCoaster {
  id: CoasterLookId;
  /** Its name by number (`COASTER_FIRST`, `COASTER_LAST`). */
  called: [number, number];
  /** What the sign at its station says; the player may call it something else. */
  name: string;
  mood: Mood;
  /** The room it takes (m), its middle at 0 and its station on the side of the road (−z). */
  w: number;
  d: number;
  ring: Ring;
}

/** Three to put down in one tap, and then to bend however one likes: a coaster like any that is drawn. */
export const READY_COASTERS: readonly ReadyCoaster[] = [
  {
    id: 'caterpillar',
    called: [2, 2],
    name: 'The Peckish Grub',
    mood: 'gentle',
    w: 72,
    d: 44,
    ring: {
      corners: [
        { x: -30, z: -16, r: 10 },
        { x: 30, z: -16, r: 11 },
        { x: 32, z: 14, r: 11 },
        { x: -3.5, z: 15, r: 9 },
        { x: -12, z: 2, r: 9 },
        { x: -32, z: 5, r: 8 },
      ],
      runs: [
        [{ t: 'brakes' }, { t: 'station' }, { t: 'lift', to: 9.7 }],
        [{ t: 'drop', to: 2 }],
        [{ t: 'hill', h: 2.7 }],
        [],
        [],
        [],
      ],
    },
  },
  {
    id: 'dipper',
    called: [1, 1],
    name: 'Grandad’s Dipper',
    mood: 'classic',
    w: 128,
    d: 72,
    ring: {
      corners: [
        { x: -56, z: -14, r: 11.5 },
        { x: 60, z: -14, r: 15.5 },
        { x: 60, z: 24, r: 13 },
        { x: -60, z: 29, r: 14.5 },
        { x: -60, z: 6, r: 10 },
        { x: 32, z: 12.5, r: 9.5 },
        { x: 4, z: -31, r: 14 },
        { x: -60, z: -32, r: 8 },
      ],
      runs: [
        [{ t: 'brakes' }, { t: 'station' }, { t: 'lift', to: 23.2 }],
        [],
        [
          { t: 'drop', to: 1.6 },
          { t: 'hill', h: 12.1 },
          { t: 'hill', h: 4 },
        ],
        [],
        [
          { t: 'hill', h: 6.8 },
          { t: 'hill', h: 2.6 },
        ],
        [],
        [],
        [],
      ],
    },
  },
  {
    id: 'noodle',
    called: [0, 0],
    name: 'The Mighty Noodle',
    mood: 'wild',
    w: 136,
    d: 100,
    ring: {
      corners: [
        { x: -60, z: -25, r: 10 },
        { x: 61.5, z: -25, r: 13 },
        { x: 61, z: 2, r: 12 },
        { x: 27, z: 41, r: 20 },
        { x: -57, z: 39.5, r: 18 },
        { x: -58.5, z: 7.5, r: 15.5 },
        { x: 39.5, z: 8.5, r: 9 },
        { x: 28, z: -11, r: 10 },
        { x: -6, z: -6, r: 11.5 },
        { x: -32, z: -45.5, r: 10.5 },
        { x: -62, z: -46.5, r: 10.5 },
      ],
      runs: [
        [{ t: 'brakes' }, { t: 'station' }, { t: 'lift', to: 28.6 }],
        [],
        [{ t: 'drop', to: 1.6 }],
        [{ t: 'loop', r: 9 }],
        [],
        [
          { t: 'loop', r: 8.5, side: -1 },
          { t: 'hill', h: 9.1 },
        ],
        [],
        [],
        [{ t: 'hill', h: 3.7 }],
        [],
        [],
      ],
    },
  },
];

/** How a coaster is painted, and which train it has. */
export const COASTER_LOOK_IDS = ['caterpillar', 'dipper', 'noodle'] as const;
export type CoasterLookId = (typeof COASTER_LOOK_IDS)[number];

/**
 * What the park's things may cost to draw: triangles close up, from afar and on the skyline. A whole park (one of
 * each, the wild coaster and eight stalls) then stays under what two blocks of towers cost.
 */
export const PARK_BUDGETS = {
  /** A ride, and its toy people. */
  ride: { near: 6000, far: 3000, sky: 450 },
  /** A stall, a gate, a bench, rails. */
  small: { near: 2600, far: 900, sky: 260 },
  /** A coaster: its station and people, and so much a metre; its train by the car, people and all. */
  base: { near: 1800, far: 900, sky: 260 },
  track: { near: 36, far: 8, sky: 1 },
  car: { near: 1000, far: 220 },
} as const;
