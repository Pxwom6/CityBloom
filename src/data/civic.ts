/**
 * Player-placed civic buildings: utilities now (M4), services, parks and landmarks later.
 * Footprints are in metres (w along the road, d away from it). DESIGN.md §3.6–3.7.
 */
import { PROJECT_DEFS, type ProjectInfo } from './projects';
import { MILITARY_DEFS, type MilitaryInfo } from './war';
import { WATER_DEFS } from './waterLife';
import { ZOO_DEFS, type ZooPiece } from './zoo';
import { DIG_DEFS } from './dig';
import { HOME_DEFS } from './home';
import { lifeReady } from './cityLife';
import type { Dept } from './economy';

export type Utility = 'power' | 'water' | 'sewage';
export type ServiceKind = 'fire' | 'police' | 'health' | 'education' | 'park';
export const SERVICE_KINDS: ServiceKind[] = ['fire', 'police', 'health', 'education', 'park'];
export type CivicCategory =
  | 'power'
  | 'water'
  | 'garbage'
  | 'fire'
  | 'police'
  | 'health'
  | 'education'
  | 'parks'
  | 'transit'
  | 'landmark'
  | 'special'
  | 'project'
  /** A player's own landmark (M46): placed from My Buildings, never from the build menu. */
  | 'custom'
  /** Military buildings (M34): only in cities with war on. */
  | 'military'
  /** The zoo's pieces (docs/plans/zoo.md): built from the Parks menu's Zoo. */
  | 'zoo';

export interface CivicDef {
  id: string;
  name: string;
  category: CivicCategory;
  dept: Dept;
  w: number;
  d: number;
  cost: number;
  /** Monthly upkeep at 100 % funding. */
  upkeep: number;
  blurb: string;
  unlockPopulation: number;
  /** Utility output (units) at 100 % funding. */
  output?: Partial<Record<Utility, number>>;
  /** Pumps: output scales with groundwater under the site. */
  groundwater?: boolean;
  /** Must be placed within this many metres of open water. */
  nearWater?: number;
  /** Air / ground pollution emitted (0..1 scale per hour at the site). */
  airPollution?: number;
  groundPollution?: number;
  /** Radius (m) over which the pollution spreads from the site. */
  pollutionRadius?: number;
  /** Garbage handling. */
  garbage?: {
    trucks: number;
    truckCapacity: number;
    storage?: number;
    process?: number;
    revenuePerUnit?: number;
    powerPerUnit?: number;
  };
  /**
   * Public works depot (M22): snow ploughs it sends out (scaled by road maintenance funding), how
   * far along the roads they work (m), and how many roads a plough clears before it heads home.
   */
  plough?: { ploughs: number; reach: number; stops: number };
  /** Bus depot (M6): buses it runs and passengers per bus. */
  transit?: { buses: number; capacity: number };
  /**
   * Airport (M23): visitors a day it brings by air (at full funding and appeal), extra visitors as a
   * share of the city's others, the lift to commercial demand, and how far its noise carries (m).
   */
  airport?: { visitors: number; boost: number; commerce: number; noise: number };
  /**
   * Seaport (M23): visitors a day by sea, truckloads a day it ships off the highway, the lift to
   * industrial demand, and trade income per industrial job a day.
   */
  seaport?: { visitors: number; freight: number; demand: number; tradePerJob: number };
  /**
   * Rail (M20): a passenger station on a railway, with the trains it adds to its line and their
   * seats. Faces a railway, not a road.
   */
  rail?: { trains: number; capacity: number };
  /** Tram depot (M20): trams it runs round its tram stops and passengers per tram. */
  tram?: { trams: number; capacity: number };
  /** Ferry pier (City Life): the boats it adds to its line, and how many each carries. */
  ferry?: { boats: number; capacity: number };
  /** Leisure on the shore (City Life): visitors a day it draws in fine weather. */
  leisure?: { kind: 'marina' | 'fishingpier'; visitors: number };
  /** A piece of a zoo: it joins on to the zoo's gate and needs no road of its own (the gate does). */
  zoo?: ZooPiece;
  /** The track a building faces (M20): a railway instead of a road. */
  track?: 'rail';
  /**
   * The regional rail link's junction building (Phase 2 review): placed with the link on the west
   * edge by `buildRailLink`, never on its own, moved or bulldozed.
   */
  railLink?: true;
  /** Service coverage and capacity (M5). */
  service?: {
    kind: ServiceKind;
    range: number;
    vehicles?: number;
    capacity?: number;
    level?: number;
    vehicle?: 'fire' | 'police' | 'ambulance';
  };
  /** Land-value effect radius (m) and strength (negative for nuisances). */
  landValue?: { radius: number; value: number };
  /** Specialisations (M10). Tourism: visitors a landmark draws a day, or hotel rooms. */
  tourism?: { draw?: number; rooms?: number };
  /** Mines and wells: extracted units a day on a rich deposit, export price, and units in a deposit. */
  resource?: { kind: 'ore' | 'oil'; perDay: number; price: number; reserve: number };
  /** Freight hub: trade income per industrial job a day, and extra industrial demand. */
  freight?: { perJob: number; demand: number };
  /**
   * Rail freight terminal (M20): trucks a day it can load onto trains. It faces a road for the trucks
   * and needs a railway beside it linked to the regional railway.
   */
  railFreight?: { trucks: number };
  /** Research park: income per high-tech job a day; high-tech industry needs less education. */
  research?: { perJob: number };
  /** Only one can be built (landmarks). */
  unique?: boolean;
  /** At most this many can be built (M37: the weapons lab). */
  max?: number;
  /** Another civic building the city must have first. */
  requires?: string;
  /**
   * The share of what it cost that bulldozing it pays back (M40): the road rules' share when absent.
   * The atom bomb's buildings pay none: a quarter of millions would make a bank of the race.
   */
  refundShare?: number;
  /** Model family for the renderer. */
  model: string;
  /** Big projects (M17): built in stages with requirements and a perk; see src/data/projects.ts. */
  project?: ProjectInfo;
  /** The shared region's great work (M32): built by its host once the region has paid for it. */
  regionProject?: true;
  /** Military buildings (M34): staff, power, noise, safety, and the units they train; see src/data/war.ts. */
  military?: MilitaryInfo;
  /**
   * A waterfront site (M34): its back edge stands in the water, deep enough for warships (`deep`, the
   * naval yard) or at the shore (`shore`, the coastal gun); or deep enough for a small boat (`pier`, City
   * Life's ferry pier and marina).
   */
  waterfront?: 'deep' | 'shore' | 'pier';
  /**
   * Works on a bank (the river pump's wheel, the sewage outflow's pipe): the back goes into the water, which must be
   * there. Its front, and the road it faces, stay on the shore.
   */
  bank?: true;
  /** Something under the hill (docs/plans/the-dig.md): its pit, and the hall over it. On no menu: a flag offers it. */
  dig?: 'pit' | 'hall';
  /** The mayor's house (docs/plans/mayors-house.md): what is done to it and put into it is `Civic.home`. */
  home?: true;
}

export const CIVIC_DEFS: CivicDef[] = [
  // Power
  {
    id: 'wind',
    name: 'Wind turbines',
    category: 'power',
    dept: 'power',
    w: 16,
    d: 16,
    cost: 3_500,
    upkeep: 90,
    output: { power: 70 },
    blurb: 'Clean, cheap and small. A good start for a village.',
    unlockPopulation: 0,
    model: 'wind',
  },
  {
    id: 'coal',
    name: 'Coal power plant',
    category: 'power',
    dept: 'power',
    w: 40,
    d: 48,
    cost: 16_000,
    upkeep: 520,
    output: { power: 900 },
    airPollution: 1,
    groundPollution: 0.2,
    landValue: { radius: 240, value: -0.2 },
    blurb: 'Lots of power for the money, and lots of smoke.',
    unlockPopulation: 0,
    model: 'coal',
  },
  {
    id: 'gas',
    name: 'Gas power plant',
    category: 'power',
    dept: 'power',
    w: 32,
    d: 40,
    cost: 24_000,
    upkeep: 560,
    output: { power: 750 },
    airPollution: 0.35,
    landValue: { radius: 160, value: -0.08 },
    blurb: 'Cleaner than coal, pricier to run.',
    unlockPopulation: 2_000,
    model: 'gas',
  },
  {
    id: 'solar',
    name: 'Solar farm',
    category: 'power',
    dept: 'power',
    w: 48,
    d: 40,
    cost: 14_000,
    upkeep: 180,
    output: { power: 220 },
    blurb: 'Silent and clean; needs plenty of land.',
    unlockPopulation: 5_000,
    model: 'solar',
  },
  {
    id: 'sunfield',
    name: 'Sunfield Commons',
    category: 'power',
    dept: 'power',
    w: 72,
    d: 56,
    cost: 0,
    upkeep: 0,
    blurb:
      'The region’s great work: a commons of mirrors and meadow that every city paying into it shares the power of.',
    unlockPopulation: 0,
    model: 'solar',
    regionProject: true,
  },
  {
    id: 'nuclear',
    name: 'Nuclear power plant',
    category: 'power',
    dept: 'power',
    w: 56,
    d: 64,
    cost: 140_000,
    upkeep: 3_200,
    output: { power: 6_000 },
    landValue: { radius: 200, value: -0.1 },
    blurb: 'Enormous, clean output for a big city.',
    unlockPopulation: 40_000,
    model: 'nuclear',
  },
  // Water and sewage
  {
    id: 'pump',
    name: 'Groundwater pump',
    category: 'water',
    dept: 'water',
    w: 16,
    d: 16,
    cost: 5_000,
    upkeep: 160,
    output: { water: 260 },
    groundwater: true,
    blurb: 'Draws clean groundwater. Output depends on the water table (see the groundwater map).',
    unlockPopulation: 0,
    model: 'pump',
  },
  {
    id: 'riverpump',
    name: 'River pump',
    category: 'water',
    dept: 'water',
    w: 20,
    d: 20,
    cost: 8_000,
    upkeep: 260,
    output: { water: 650 },
    nearWater: 36,
    bank: true,
    blurb: 'Pumps from a river or the sea. Keep sewage outflows away from it.',
    unlockPopulation: 0,
    model: 'riverpump',
  },
  {
    id: 'outflow',
    name: 'Sewage outflow',
    category: 'water',
    dept: 'sewage',
    w: 12,
    d: 16,
    cost: 2_500,
    upkeep: 60,
    output: { sewage: 900 },
    nearWater: 36,
    bank: true,
    groundPollution: 1,
    pollutionRadius: 160,
    landValue: { radius: 180, value: -0.15 },
    blurb: 'Cheap: pipes sewage straight into the water, polluting the ground and water nearby.',
    unlockPopulation: 0,
    model: 'outflow',
  },
  {
    id: 'septic',
    name: 'Septic tanks',
    category: 'water',
    dept: 'sewage',
    w: 14,
    d: 14,
    cost: 1_500,
    upkeep: 35,
    output: { sewage: 120 },
    groundPollution: 0.6,
    pollutionRadius: 90,
    landValue: { radius: 90, value: -0.08 },
    blurb:
      'Buried tanks for a hamlet: cheap and placeable anywhere, but small, and they taint the ground nearby.',
    unlockPopulation: 0,
    model: 'septic',
  },
  {
    id: 'treatment',
    name: 'Sewage treatment plant',
    category: 'water',
    dept: 'sewage',
    w: 32,
    d: 32,
    cost: 22_000,
    upkeep: 520,
    output: { sewage: 1_100 },
    landValue: { radius: 100, value: -0.05 },
    blurb: 'Cleans sewage before it goes anywhere.',
    unlockPopulation: 2_000,
    model: 'treatment',
  },
  // Garbage
  {
    id: 'landfill',
    name: 'Landfill',
    category: 'garbage',
    dept: 'garbage',
    w: 48,
    d: 48,
    cost: 9_000,
    upkeep: 240,
    garbage: { trucks: 4, truckCapacity: 400, storage: 150_000 },
    groundPollution: 0.5,
    landValue: { radius: 200, value: -0.18 },
    blurb: 'Trucks collect garbage and bury it here until it fills up.',
    unlockPopulation: 0,
    model: 'landfill',
  },
  {
    id: 'works',
    name: 'Public works depot',
    category: 'garbage',
    dept: 'roads',
    w: 36,
    d: 32,
    cost: 7_500,
    upkeep: 200,
    plough: { ploughs: 3, reach: 3_000, stops: 12 },
    landValue: { radius: 80, value: -0.03 },
    blurb:
      'Snow ploughs clear the roads within about 3 km, busiest first, whenever snow settles. Road maintenance funding sets how many go out.',
    unlockPopulation: 800,
    model: 'works',
  },
  {
    id: 'recycling',
    name: 'Recycling centre',
    category: 'garbage',
    dept: 'garbage',
    w: 32,
    d: 32,
    cost: 18_000,
    upkeep: 380,
    garbage: { trucks: 3, truckCapacity: 400, process: 1_600, revenuePerUnit: 0.8 },
    landValue: { radius: 90, value: -0.05 },
    blurb: 'Collects and recycles garbage, earning a little from the materials.',
    unlockPopulation: 2_000,
    model: 'recycling',
  },
  {
    id: 'incinerator',
    name: 'Incinerator',
    category: 'garbage',
    dept: 'garbage',
    w: 32,
    d: 40,
    cost: 28_000,
    upkeep: 600,
    garbage: { trucks: 3, truckCapacity: 400, process: 2_400, powerPerUnit: 0.25 },
    airPollution: 0.6,
    landValue: { radius: 160, value: -0.12 },
    blurb: 'Burns garbage for a little power, and some smoke.',
    unlockPopulation: 5_000,
    model: 'incinerator',
  },
  // Safety
  {
    id: 'firestation',
    name: 'Fire station',
    category: 'fire',
    dept: 'fire',
    w: 24,
    d: 24,
    cost: 11_000,
    upkeep: 360,
    service: { kind: 'fire', range: 55, vehicles: 3, vehicle: 'fire' },
    blurb: 'Fire engines race to fires along the roads. Covers what it can reach quickly.',
    unlockPopulation: 0,
    model: 'firestation',
  },
  {
    id: 'police',
    name: 'Police station',
    category: 'police',
    dept: 'police',
    w: 24,
    d: 24,
    cost: 11_000,
    upkeep: 360,
    service: { kind: 'police', range: 60, vehicles: 3, vehicle: 'police' },
    blurb: 'Patrol cars answer crimes. Coverage deters crime nearby.',
    unlockPopulation: 0,
    model: 'police',
  },
  // Health
  {
    id: 'clinic',
    name: 'Clinic',
    category: 'health',
    dept: 'health',
    w: 20,
    d: 20,
    cost: 8_000,
    upkeep: 300,
    service: { kind: 'health', range: 45, vehicles: 1, capacity: 40, vehicle: 'ambulance' },
    blurb: 'Treats the sick nearby and runs an ambulance.',
    unlockPopulation: 0,
    model: 'clinic',
  },
  {
    id: 'hospital',
    name: 'Hospital',
    category: 'health',
    dept: 'health',
    w: 40,
    d: 40,
    cost: 38_000,
    upkeep: 1_100,
    service: { kind: 'health', range: 100, vehicles: 4, capacity: 300, vehicle: 'ambulance' },
    blurb: 'Many beds and ambulances; covers a large area.',
    unlockPopulation: 5_000,
    model: 'hospital',
  },
  // Education
  {
    id: 'primary',
    name: 'Primary school',
    category: 'education',
    dept: 'education',
    w: 32,
    d: 24,
    cost: 10_000,
    upkeep: 340,
    service: { kind: 'education', range: 45, capacity: 300, level: 1 },
    blurb: 'Seats for the children of nearby homes.',
    unlockPopulation: 0,
    model: 'primary',
  },
  {
    id: 'highschool',
    name: 'High school',
    category: 'education',
    dept: 'education',
    w: 40,
    d: 32,
    cost: 26_000,
    upkeep: 760,
    service: { kind: 'education', range: 80, capacity: 700, level: 2 },
    blurb: 'Teenagers from a wide area study here.',
    unlockPopulation: 2_000,
    model: 'highschool',
  },
  {
    id: 'university',
    name: 'University',
    category: 'education',
    dept: 'education',
    w: 64,
    d: 48,
    cost: 90_000,
    upkeep: 2_300,
    service: { kind: 'education', range: 240, capacity: 2_000, level: 3 },
    blurb: 'Higher education for the whole city; educated workers attract high-tech industry.',
    unlockPopulation: 20_000,
    model: 'university',
  },
  {
    id: 'library',
    name: 'Library',
    category: 'education',
    dept: 'education',
    w: 20,
    d: 20,
    cost: 7_000,
    upkeep: 180,
    service: { kind: 'education', range: 50, capacity: 200, level: 1 },
    landValue: { radius: 120, value: 0.06 },
    blurb: 'Lifelong learning; a small boost to education and land value.',
    unlockPopulation: 800,
    model: 'library',
  },
  // Parks
  {
    id: 'park_small',
    name: 'Pocket park',
    category: 'parks',
    dept: 'parks',
    w: 16,
    d: 16,
    cost: 1_500,
    upkeep: 40,
    service: { kind: 'park', range: 16 },
    landValue: { radius: 110, value: 0.12 },
    blurb: 'A pond, trees and benches. Lifts moods and land value nearby.',
    unlockPopulation: 0,
    model: 'park_small',
  },
  {
    id: 'plaza',
    name: 'Plaza',
    category: 'parks',
    dept: 'parks',
    w: 24,
    d: 24,
    cost: 4_000,
    upkeep: 90,
    service: { kind: 'park', range: 20 },
    landValue: { radius: 140, value: 0.14 },
    blurb: 'A paved square with a fountain; especially loved by shops nearby.',
    unlockPopulation: 800,
    model: 'plaza',
  },
  {
    id: 'park_large',
    name: 'City park',
    category: 'parks',
    dept: 'parks',
    w: 48,
    d: 48,
    cost: 12_000,
    upkeep: 220,
    service: { kind: 'park', range: 32 },
    landValue: { radius: 240, value: 0.2 },
    blurb: 'A big green space with a pond and paths. Absorbs pollution too.',
    unlockPopulation: 2_000,
    model: 'park_large',
  },
];

/**
 * Can a player's own model stand in for this civic building (M46)? Any but a big project, and an enclosure at the
 * zoo: its animals know their way round what is in it.
 */
export function takesLook(def: string): boolean {
  const d = CIVIC.get(def);
  return !!d && d.category !== 'project' && !d.project && d.zoo?.part !== 'pen' && !d.dig && !d.home;
}

/** A model's hash as rooms, saves and the sim know it (M46). */
export const LOOK_HASH = /^[0-9a-f]{16}$/;

// A player's own landmark (M46): a decorative building of their making on 1×1 to 4×4 cells, which
// works like a park of its size (nothing new in the economy). Placed from My Buildings with a model;
// without one (a friend's hidden, or not arrived) it shows the plaza's generated look.
for (const n of [1, 2, 3, 4] as const)
  CIVIC_DEFS.push({
    id: `landmark${n}`,
    name: `Your landmark (${n}×${n})`,
    category: 'custom',
    dept: 'parks',
    w: 8 * n,
    d: 8 * n,
    cost: [400, 1_500, 3_500, 6_000][n - 1]!,
    upkeep: [10, 40, 90, 160][n - 1]!,
    service: { kind: 'park', range: [10, 16, 20, 26][n - 1]! },
    landValue: { radius: [70, 110, 140, 180][n - 1]!, value: [0.08, 0.12, 0.14, 0.16][n - 1]! },
    blurb: 'Your own building: a decorative landmark that works like a park of its size.',
    unlockPopulation: 0,
    model: 'plaza',
  });

CIVIC_DEFS.push({
  id: 'busdepot',
  name: 'Bus depot',
  category: 'transit',
  dept: 'transit',
  w: 32,
  d: 28,
  cost: 16_000,
  upkeep: 520,
  transit: { buses: 6, capacity: 50 },
  blurb: 'Runs buses round the bus stops you place, in one loop. Riders leave their cars at home.',
  unlockPopulation: 800,
  model: 'busdepot',
});

// Trams (M20): a depot on a road with tram track runs trams round the tram stops it can reach.
CIVIC_DEFS.push({
  id: 'tramdepot',
  name: 'Tram depot',
  category: 'transit',
  dept: 'transit',
  w: 44,
  d: 30,
  cost: 26_000,
  upkeep: 760,
  tram: { trams: 5, capacity: 140 },
  blurb:
    'Runs trams round the tram stops on the tracks it can reach. Trams carry nearly three busloads, ride more smoothly and draw riders from a little further. Faces a road with tram track.',
  unlockPopulation: 5_000,
  model: 'tramdepot',
});

// Rail (M20). Stations face a railway; each set of stations on connected track runs one line.
CIVIC_DEFS.push({
  id: 'station',
  name: 'Railway station',
  category: 'transit',
  dept: 'transit',
  w: 64,
  d: 20,
  cost: 36_000,
  upkeep: 1_100,
  track: 'rail',
  rail: { trains: 1.5, capacity: 480 },
  blurb:
    'A platform and booking hall beside a railway. Two or more stations on connected track run a train line; people walk up to 9 minutes to catch it.',
  unlockPopulation: 5_000,
  model: 'station',
});

// The regional rail link (Phase 2 review): for cities that have none (older saves whose west edge
// was built up when rail arrived). Placed on the west edge with its track; its junction building
// is what the player clicks to inspect it.
CIVIC_DEFS.push({
  id: 'raillink',
  name: 'Regional rail link',
  category: 'transit',
  dept: 'transit',
  w: 18,
  d: 10,
  cost: 40_000,
  upkeep: 250,
  track: 'rail',
  railLink: true,
  unique: true,
  blurb:
    'Joins the city to the regional railway: freight trains and the western town’s commuters come in along it. Goes anywhere on the west edge at least 160 m from the highway, on dry, gentle ground; it clears homes and businesses in its way.',
  unlockPopulation: 5_000,
  model: 'raillink',
});

// The rail freight terminal (M20): trucks bring goods to it rather than to the highway.
CIVIC_DEFS.push({
  id: 'railfreight',
  name: 'Rail freight terminal',
  category: 'special',
  dept: 'trade',
  w: 72,
  d: 36,
  cost: 58_000,
  upkeep: 950,
  freight: { perJob: 0.5, demand: 0.1 },
  railFreight: { trucks: 700 },
  landValue: { radius: 160, value: -0.1 },
  blurb:
    'Moves goods between trucks and trains: industry nearby ships by rail instead of driving to the highway, and it counts towards trade. Faces a road, with a railway linked to the regional railway along its back.',
  unlockPopulation: 5_000,
  model: 'railfreight',
});

// Specialisations (M10): tourism, trade and technology. All designs are original.
CIVIC_DEFS.push(
  {
    id: 'hotel',
    name: 'Hotel',
    category: 'landmark',
    dept: 'tourism',
    w: 32,
    d: 28,
    cost: 24_000,
    upkeep: 260,
    tourism: { rooms: 400 },
    landValue: { radius: 120, value: 0.05 },
    blurb: 'Rooms for 400 visitors a night. Overnight guests spend far more than day trippers.',
    unlockPopulation: 10_000,
    model: 'hotel',
  },
  {
    id: 'clocktower',
    name: 'Clock tower',
    category: 'landmark',
    dept: 'tourism',
    w: 24,
    d: 24,
    cost: 30_000,
    upkeep: 180,
    tourism: { draw: 500 },
    landValue: { radius: 220, value: 0.12 },
    service: { kind: 'park', range: 12 },
    unique: true,
    blurb: 'A grandfather clock as tall as a tower, on a paved square. Draws 500 visitors a day.',
    unlockPopulation: 10_000,
    model: 'clocktower',
  },
  {
    id: 'wheel',
    name: 'Observation wheel',
    category: 'landmark',
    dept: 'tourism',
    w: 40,
    d: 32,
    cost: 60_000,
    upkeep: 380,
    tourism: { draw: 900 },
    landValue: { radius: 240, value: 0.12 },
    service: { kind: 'park', range: 14 },
    unique: true,
    blurb: 'A giant wheel with views over the whole city. Draws 900 visitors a day.',
    unlockPopulation: 20_000,
    model: 'wheel',
  },
  {
    id: 'conservatory',
    name: 'Glass conservatory',
    category: 'landmark',
    dept: 'tourism',
    w: 48,
    d: 40,
    cost: 350_000,
    upkeep: 1_600,
    tourism: { draw: 1_200 },
    landValue: { radius: 280, value: 0.15 },
    service: { kind: 'park', range: 18 },
    unique: true,
    blurb: 'Tropical gardens under glass domes. Draws 1,200 visitors a day.',
    unlockPopulation: 40_000,
    model: 'conservatory',
  },
  {
    id: 'skyneedle',
    name: 'Sky needle',
    category: 'landmark',
    dept: 'tourism',
    w: 32,
    d: 32,
    cost: 700_000,
    upkeep: 2_600,
    tourism: { draw: 2_000 },
    landValue: { radius: 320, value: 0.15 },
    unique: true,
    blurb: 'A slender tower with a flying saucer of a café at the top. Draws 2,000 visitors a day.',
    unlockPopulation: 70_000,
    model: 'skyneedle',
  },
  {
    id: 'grandarch',
    name: 'Grand arch',
    category: 'landmark',
    dept: 'tourism',
    w: 48,
    d: 32,
    cost: 1_200_000,
    upkeep: 3_600,
    tourism: { draw: 3_000 },
    landValue: { radius: 360, value: 0.18 },
    service: { kind: 'park', range: 20 },
    unique: true,
    blurb: 'A monumental arch for a metropolis. Draws 3,000 visitors a day.',
    unlockPopulation: 100_000,
    model: 'grandarch',
  },
  {
    id: 'freighthub',
    name: 'Freight hub',
    category: 'special',
    dept: 'trade',
    w: 56,
    d: 48,
    cost: 45_000,
    upkeep: 480,
    freight: { perJob: 0.6, demand: 0.12 },
    landValue: { radius: 160, value: -0.08 },
    blurb: "Ships the city's goods out: trade income from every industrial job, and more industrial demand.",
    unlockPopulation: 10_000,
    model: 'freighthub',
  },
  {
    id: 'airport',
    name: 'Airport',
    category: 'special',
    dept: 'trade',
    w: 300,
    d: 130,
    cost: 180_000,
    upkeep: 1_900,
    airport: { visitors: 700, boost: 0.5, commerce: 0.12, noise: 700 },
    landValue: { radius: 420, value: -0.1 },
    blurb:
      'Flights bring visitors and business travellers: more tourists, and busier shops. Loud: homes near its runway hear every take-off (see the noise map).',
    unlockPopulation: 20_000,
    unique: true,
    model: 'airport',
  },
  {
    id: 'seaport',
    name: 'Seaport',
    category: 'special',
    dept: 'trade',
    w: 200,
    d: 90,
    cost: 120_000,
    upkeep: 1_200,
    seaport: { visitors: 250, freight: 360, demand: 0.15, tradePerJob: 0.5 },
    landValue: { radius: 220, value: -0.08 },
    blurb:
      "Ships take the city's goods off the highway and bring ferry passengers: trade income from every industrial job, and more industrial demand. Needs deep water along its back.",
    unlockPopulation: 10_000,
    unique: true,
    model: 'seaport',
  },
  {
    id: 'oremine',
    name: 'Ore mine',
    category: 'special',
    dept: 'trade',
    w: 40,
    d: 40,
    cost: 30_000,
    upkeep: 300,
    resource: { kind: 'ore', perDay: 60, price: 14, reserve: 40_000 },
    airPollution: 0.25,
    groundPollution: 0.3,
    landValue: { radius: 200, value: -0.15 },
    blurb: 'Digs ore out of a deposit (see the resources map) and sells it to the region.',
    unlockPopulation: 10_000,
    model: 'oremine',
  },
  {
    id: 'oilwell',
    name: 'Oil well',
    category: 'special',
    dept: 'trade',
    w: 24,
    d: 24,
    cost: 36_000,
    upkeep: 280,
    resource: { kind: 'oil', perDay: 40, price: 24, reserve: 30_000 },
    groundPollution: 0.4,
    landValue: { radius: 160, value: -0.15 },
    blurb: 'A nodding donkey pumps oil from a field (see the resources map), and it is sold to the region.',
    unlockPopulation: 10_000,
    model: 'oilwell',
  },
  {
    id: 'techpark',
    name: 'Research park',
    category: 'special',
    dept: 'trade',
    w: 56,
    d: 40,
    cost: 80_000,
    upkeep: 700,
    research: { perJob: 1.2 },
    landValue: { radius: 240, value: 0.1 },
    unique: true,
    requires: 'university',
    blurb:
      'Labs beside the university: high-tech industry needs fewer graduates, and research earns licence fees.',
    unlockPopulation: 20_000,
    model: 'techpark',
  },
);

// Big projects (M17).
CIVIC_DEFS.push(...PROJECT_DEFS);
// Military buildings (M34): placed only in cities with war on.
CIVIC_DEFS.push(...MILITARY_DEFS);
// The shore's buildings (City Life), once they are ready for players.
if (lifeReady('water')) CIVIC_DEFS.push(...WATER_DEFS);
// The zoo's gate, enclosures, keepers and stalls.
CIVIC_DEFS.push(...ZOO_DEFS);
// Something under the hill.
CIVIC_DEFS.push(...DIG_DEFS);
// The mayor's house.
CIVIC_DEFS.push(...HOME_DEFS);

export const CIVIC = new Map(CIVIC_DEFS.map((d) => [d.id, d]));

/** Specialisation economy (per day, which is one ledger month). */
export const SPECIALISATION = {
  /** Visitors who stay overnight (if there are rooms) and what each kind spends. */
  overnightShare: 0.45,
  daySpend: 3,
  nightSpend: 10,
  /** Visitor appeal: base plus a share of city approval. */
  appealBase: 0.6,
  /** Commercial demand from visitors: up to this, half reached at `visitorsHalf`. */
  visitorDemand: 0.25,
  visitorsHalf: 1_500,
  /** Resource deposits: minimum mean richness under a mine or well, and the floor its output falls to. */
  minRichness: 0.2,
  depletedFloor: 0.2,
  /** Research park: high-tech industry's education requirement drops to this, and its land value one. */
  techEducation: 0.2,
  techLandValue: 0.3,
};

/** A town this big wants its services: smaller, a missing one is only mentioned. */
export const SERVICES_WANTED = 150;

/** Incident and service tuning (in ticks; see DESIGN §3.7 on vehicle time). */
export const SERVICES = {
  /** Coverage is full within this share of the range, fading to zero at the range. */
  fullShare: 0.5,
  /** Fires per building per hour with no coverage (×4 for abandoned, ×1.5 for industry). */
  fireBase: 0.00012,
  fireCoverageCut: 0.75,
  /** Intensity growth per tick and ticks at full intensity before collapse. */
  fireGrowth: 0.004,
  fireDestroyTicks: 450,
  /** Every `fireSpreadEvery` ticks a strong fire may jump to buildings within `fireSpreadRange` m. */
  fireSpreadEvery: 30,
  fireSpreadRange: 14,
  fireSpreadChance: 0.02,
  /** Intensity removed per tick by one engine on site (× funding). */
  extinguishRate: 0.012,
  /** Crimes per building per hour at the base rate. */
  crimeBase: 0.0015,
  crimePoliceCut: 0.8,
  /** Ticks before an unanswered crime happens. */
  crimeWindow: 420,
  /** Emergencies per resident per hour. */
  emergencyRate: 0.00004,
  emergencyWindow: 600,
  /**
   * Share of new pollution-driven sickness cases that need an ambulance, and the most calls pollution
   * makes per resident per hour.
   */
  emergencyPerCase: 0.15,
  emergencyPollutedMax: 0.00008,
  /**
   * The first weekly challenge (`relay/week.ts`: 53 begins on Monday 11 January 2027) played by that
   * limit, the hourly retry and the arrival check. The towns of earlier ones keep the calls as they
   * were, so a run posted before the game was updated still replays to the same town. It must be a week
   * that begins after the update is out: later does no harm, sooner drops runs from the board.
   */
  emergencyChallengeWeek: 53,
  /** Rubble is cleared automatically after this many hours. */
  rubbleClearHours: 36,
};

/** Per-building consumption of utilities, per unit of capacity (residents or jobs). */
export const UTILITY_USE: Record<Utility, [number, number, number, number]> = {
  // index = zone code (0 unused, R, C, I)
  power: [0, 0.1, 0.16, 0.3],
  water: [0, 0.1, 0.08, 0.2],
  sewage: [0, 0.1, 0.08, 0.2],
};

export const UTILITIES = {
  /** Hours without power or water before a business closes. */
  closeAfterHours: 12,
  /** Ground pollution at a pump above which its water counts as polluted. */
  pollutedPumpThreshold: 0.25,
  /** Mood penalties at zero supply. */
  noPower: -0.28,
  noWater: -0.28,
  noSewage: -0.15,
  pollutedWater: -0.1,
};

/** Moving a civic building (M14): a share of its price, with a floor. */
export const MOVE = { share: 0.1, minFee: 250 };

export const GARBAGE = {
  /** Garbage made per day (one month cycle) per resident / job. */
  perResident: 0.35,
  perJob: [0, 0, 0.45, 0.9] as [number, number, number, number],
  /** Piles appear above this; mood suffers from here to `bad`. */
  visible: 20,
  bad: 60,
  moodPenalty: -0.15,
  /**
   * A pile stops growing here (twice `bad`, where it already does all its harm): without it a town
   * with no landfill ran up a debt of hundreds per building that its first trucks spent days on.
   */
  maxPile: 120,
  /** Trucks only set out for buildings with at least this much. */
  pickupMin: 12,
  /** A truck collects from its target and neighbours within this radius. */
  pickupRadius: 48,
  /**
   * Collection rounds: after each stop a truck drives on to the nearest building with garbage
   * within `radius` metres that no other truck is heading for, until it's `full` (share of its
   * capacity) or has made `stops` stops, then drives back to unload.
   */
  round: { full: 0.85, stops: 10, radius: 200 },
  /** Coverage: road travel seconds from the facility. */
  range: 200,
};

/** Vehicles move this many metres per tick per (m/s of road speed); see DESIGN §3.7. */
export const VEHICLE_SPEED_SCALE = 0.2;
