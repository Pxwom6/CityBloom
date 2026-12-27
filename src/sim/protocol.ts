import type { Applied, Stamped } from './lockstep';
import type { PlayerHistory } from './history';
import type { SharedRules } from './rules';
import type { WeatherSummary } from './systems/weather';
import type { RegionSummary } from './systems/region';
import type { WarSummary } from './systems/war';
import type { UnitKind } from '../data/war';
import type { BattleFrame } from './battle/types';
import type { ScenarioSummary } from './systems/scenario';
import type { Crater, Disaster } from './systems/disasters';
import type { Silly } from './systems/silly';
/** Typed messages between the main thread and the sim worker. DESIGN.md §1.4. */
import type { TerrainParams } from './terrain/generate';
import type { MapData } from './terrain/customMap';
import type { ClimateId } from '../data/climate';
import type { Command, CommandResult } from './commands';
import type { RunEntry } from './runReplay';
import type { GameOptions } from './state';
import type { SaveFile, SaveMeta } from './save';
import type { Speed } from './time';
import type { DressChoice } from '../data/dress';
import type { PaintId } from '../data/paints';
import type { RoadTypeId } from '../data/roads';
import type { Factor } from './systems/demand';
import type { UtilityStats } from './systems/utilities';
import type { OverlayMap } from './systems/overlays';
import type { TripSample } from './systems/traffic';
import type { BusStop, TransitMode } from './systems/transit';
import type { FestivalsSummary } from './systems/festivals';
import type { ParkNow } from './systems/themePark';
import type { Dig } from './systems/dig';
import type { Home } from './systems/home';
import type { ParkThing } from './park/plan';
import type { Vec2 } from './geom';
import type { Leg } from './systems/graph';
import type { ServiceKind } from '../data/civic';
import type { LiveCall } from './systems/raids';
import type { leisureDetails } from './systems/waterLeisure';
import type { ZooDetails, ZooState } from './systems/zoo';

export interface CityStats {
  tick: number;
  treasury: number;
  cityName: string;
  population: number;
  /** Whether disasters may come by themselves: anyone in a shared city may switch it. */
  randomDisasters: boolean;
  /** "Step inside" is off: this city is seen from above only (`setWalk`). */
  fromAbove?: true;
  undoAvailable: boolean;
  /** Undo and redo (M14): whether there's a step, and what it was ("road", "bulldozing"). */
  redoAvailable: boolean;
  undoLabel: string | null;
  redoLabel: string | null;
  jobs: number;
  jobsFilled: number;
  unemployed: number;
  workers: number;
  approval: number;
  demand: { R: number; C: number; I: number };
  demandFactors: { R: Factor[]; C: Factor[]; I: Factor[] };
  buildings: number;
  abandoned: number;
  highwayConnected: boolean;
  netMonthly: number;
  loans: number;
  bankrupt: boolean;
  negativeHours: number;
  utilities: UtilityStats;
  unlockAll: boolean;
  /** Highest population reached (what unlocks go by) and the milestone index. */
  peak: number;
  milestone: number;
  /** Achievements earned (id → tick), visitors a day, policies in force. */
  achievements: Record<string, number>;
  visitors: number;
  policies: string[];
  civics: number;
  vehicles: number;
  /** Average commute of employed residents, seconds. */
  avgCommute: number;
  /** Bus trips per day across all lines. */
  busRiders: number;
  /** Share of the workforce educated to level 1 and 2 (big project requirements, M17). */
  eduWorkforce: [number, number];
  /** Elections (M17): the next vote, the campaign, promises made, a term in force, the last result. */
  election: ElectionSummary | null;
  /** The scenario being played (M18), or null. */
  scenario: ScenarioSummary | null;
  /** Season and weather (M22). */
  weather: WeatherSummary;
  /** The region (M23): neighbours, what they offer now, and the deals. */
  region: RegionSummary;
  /** The regional railway's link at the west edge (M20), or null if the city has none. */
  railwayLink: { outside: number; connect: number; segment: number } | null;
  /** The city has no link and may lay one (Phase 2 review; it may still be locked). */
  railLinkOffered: boolean;
  /**
   * The custom map the city stands on (M24), or null: its name and climate, where the highway and
   * railway come in, and whether this is the map editor.
   */
  map: {
    name: string;
    climate: ClimateId;
    highwayZ: number;
    railZ: number | null;
    editor: boolean;
  } | null;
  /** War (M34): the forces' figures for the war room, budget and toolbar; null with war off. */
  war: WarSummary | null;
  /** Festivals (City Life): the one on now and the next; null in a city that has chosen none. */
  festivals: FestivalsSummary | null;
  /** The theme park as it was at the last hour; null in a city without one. */
  park: ParkNow | null;
  /** What a theme park's gate and first field cost this city: its first are cheaper (`FUNFAIR`). */
  gateCost: number;
  /** The zoo as it was at the last hour; null in a city without a zoo gate. */
  zoo: ZooState | null;
  /** How many of the High Street's steps are paid for (0: none has been picked); null where there can be none. */
  highStreet: number | null;
}

export interface ElectionSummary {
  /** Month (since the city began) of the next vote, and months to go. */
  nextMonth: number;
  monthsToVote: number;
  campaign: boolean;
  promises: { id: string; kept: boolean }[];
  /** Vote share if the vote were held now. */
  projected: number;
  term: { won: boolean; until: number } | null;
  last: { tick: number; share: number; won: boolean; promises: { id: string; kept: boolean }[] } | null;
}

export interface CivicDetails {
  id: number;
  def: string;
  name: string;
  category: string;
  blurb: string;
  upkeep: number;
  funding: number;
  access: boolean;
  produces: { utility: string; output: number }[];
  polluted: boolean;
  garbage: {
    /** Trucks it runs at current funding, out now, and extra ones bought (of the most it can take). */
    trucks: number;
    out: number;
    extraTrucks: number;
    maxExtraTrucks: number;
    stored: number;
    storage: number;
    processedToday: number;
    process: number;
    /** Units its trucks brought back today so far and yesterday, and all sites' yesterday. */
    collectedToday: number;
    collectedLastDay: number;
    collectedAllLastDay: number;
    /** Garbage the whole city makes a day, and what's lying on the streets (and at how many buildings with piles). */
    producedPerDay: number;
    backlog: number;
    piles: number;
    /** Its trucks' rounds yesterday (or today so far): hours out, stops and load per round. */
    roundHours: number;
    stopsPerRound: number;
    loadPerRound: number;
    truckCapacity: number;
  } | null;
  /** Public works depot (M22): ploughs at current funding, out now, reach (m) and road cleared. */
  plough: { ploughs: number; out: number; reach: number; today: number; yesterday: number } | null;
  service: {
    kind: string;
    /** Vehicles the station can run at current funding, and how many are out now. */
    vehicles: number;
    out: number;
    /** Occupied buildings this building covers well (≥ 50%). */
    reach: number;
    /** Schools: seats at current funding and seats filled. */
    seats: number;
    /** Seats or beds in use at the last hourly count; null before the first (a city just loaded). */
    used: number | null;
  } | null;
  /**
   * Bus and tram depots: their line; stations (M20) and ferry piers (City Life): the line they're on.
   * `here` is riders a day getting on or off at a station or pier; `why` says why there's no line yet.
   */
  transit: {
    mode: TransitMode;
    stops: number;
    buses: number;
    loopMinutes: number;
    headwayMinutes: number;
    capacity: number;
    riders: number;
    full: boolean;
    here: number;
    /** A ferry that is the only way over for some (City Life): as `TransitData.lines`' own. */
    crossing: TransitData['lines'][number]['crossing'];
    why: string | null;
  } | null;
  /** The marina and the fishing pier (City Life): visitors a day now and at most, and what its moorings pay a month. */
  leisure: ReturnType<typeof leisureDetails>;
  /** A piece of the zoo, and how the whole of it is doing. */
  zoo: ZooDetails | null;
  /** Rail freight terminals (M20): linked to the regional railway, and truckloads a day onto trains. */
  railFreight: { linked: boolean; trucks: number } | null;
  /**
   * The regional rail link's junction (Phase 2 review): track joined to it, truckloads a day going
   * out by freight train, and the neighbours' commuters and shoppers arriving by train.
   */
  railLink?: { joined: boolean; freight: number; riders: number } | null;
  /** Airport or seaport (M23): visitors a day it brings, and (seaport) truckloads a day onto ships. */
  port: { kind: 'airport' | 'seaport'; visitors: number; loads: number } | null;
  refund: number;
  /** Mines and wells: units a day and the share of the deposit left; landmarks and hotels. */
  special:
    | { kind: 'resource'; perDay: number; left: number }
    | { kind: 'tourism'; draw: number; rooms: number }
    | null;
  /** Big projects (M17): the stages, how far along it is, and its perk. */
  project: {
    stages: { name: string; months: number; cost: number }[];
    /** Stage in hand (stages.length once open), months into it, and waiting for money. */
    stage: number;
    months: number;
    waiting: boolean;
    monthsLeft: number;
    perk: string;
    /** Match days or launches, when open. */
    nextEvent: string | null;
  } | null;
  /** Military buildings (M34): staff, power, what it trains and keeps, and what it does. */
  military?: MilitaryDetails | null;
}

/** A military building in the inspector (M34). */
export interface MilitaryDetails {
  /** Posts and those filled; power it draws now and the share served. */
  jobs: number;
  staffed: number;
  power: number;
  powered: number;
  /** Units it keeps at most, and those based here now (`away`: out with a force). */
  holds: number;
  units: { id: number; kind: UnitKind; hp: number; away?: true }[];
  /** Training here, oldest (in progress) first: hours done of `hours`, gained an hour now. */
  training: { id: number; kind: UnitKind; done: number; hours: number; rate: number }[];
  /** What it can train, each with its price now (money, and materials bought in) or why not. */
  trains: { kind: UnitKind; cost: number; imports: number; hours: number; why: string | null }[];
  /** Why training is held up here, or null. */
  stalled: string | null;
  /**
   * Why it does nothing just now: too few of its posts filled, or too little power; null when it works,
   * while it is closed for repairs, before its first shift has come, and for a shelter (always open).
   */
  idle: string | null;
  /** On an island only a ferry reaches (City Life): its staff all live on its own side of the water. */
  ownSide: boolean;
  hq: boolean;
  /** Residents it shelters; what it defends against; how far its radar sees (M35). */
  shelters: number;
  defends: { against: string[]; strength: number; range: number } | null;
  radar: number;
  /** Homes nearby that feel safer for it, and the noise it makes (reach, m). */
  safety: { radius: number; value: number } | null;
  noise: number;
}

export interface BudgetReport {
  treasury: number;
  /** Big-city running costs (Phase 2 review): how many times a town's the city pays (1 below 30k). */
  bigCity: number;
  /** Ledger for the month so far (signed integer dollars per category). */
  month: Record<string, number>;
  /** Monthly rates at current conditions. */
  projection: Record<string, number>;
  history: { month: number; lines: Record<string, number>; treasury: number }[];
  taxes: Record<'R' | 'C' | 'I', [number, number, number]>;
  /** Buildings paying each band (P17): a band nobody pays raises nothing, whatever its rate. */
  payers: Record<'R' | 'C' | 'I', [number, number, number]>;
  funding: Record<string, number>;
  loans: {
    id: number;
    principal: number;
    annualRate: number;
    months: number;
    payment: number;
    balance: number;
  }[];
  negativeHours: number;
  bankrupt: boolean;
  monthStartTreasury: number;
}

/** Render-relevant building fields (details come from the `building` query). */
export interface BuildingData {
  id: number;
  def: string;
  zone: number;
  density: number;
  wealth: number;
  level: number;
  x: number;
  z: number;
  y: number;
  angle: number;
  side: 1 | -1;
  w: number;
  d: number;
  state: number;
  progress: number;
  variant: number;
  /**
   * Bit flags: 1 no highway link, 2 no power, 4 no water, 8 no sewage, 16 garbage, 32 closed,
   * 64 polluted water, 128 on fire, 256 sick without care, 512 smog, 1024 flooded.
   */
  flags: number;
  /** Fire intensity 0..1 (tenths). */
  fire: number;
}

export interface BuildingDetails {
  id: number;
  name: string;
  zone: number;
  density: number;
  wealth: number;
  level: number;
  state: number;
  progress: number;
  pop: number;
  cap: number;
  employed: number;
  /** Regional (M23): residents working in a neighbour (homes), workers from the neighbours (jobs). */
  toRegion: number;
  fromRegion: number;
  commute: number;
  shop: number;
  happiness: number;
  base: number;
  factors: Factor[];
  distress: number;
  /** Hours until its people are gone, or null for a building that is well (or getting over it). */
  leaving: number | null;
  /** An abandoned building: the hours until people move back (null: nobody will), or that it's too late for it. */
  empty: { back: number | null; tooLate: boolean } | null;
  isResidential: boolean;
  connected: boolean;
  /** On roads only a ferry joins to the highway (City Life). */
  byBoat: boolean;
  born: number;
  power: number;
  water: number;
  sewage: number;
  polluted: number;
  garbage: number;
  closed: boolean;
  coverage: { fire: number; police: number; health: number; education: number; park: number };
  crime: number;
  fire: number;
  /** On fire: is an engine there, or on its way? Is the fire budget too low to crew one at all? */
  engine: boolean;
  noCrews: boolean;
  /** Residents: sick now, share of them in care, average education (0..3); air pollution here. */
  sick: number;
  treated: number;
  edu: number;
  air: number;
}

export interface NodeData {
  id: number;
  x: number;
  z: number;
  /** Roundabout ring radius (M19). */
  roundabout?: number;
}
export interface SegmentData {
  id: number;
  a: number;
  b: number;
  cx: number;
  cz: number;
  type: RoadTypeId;
  /** The street's name (P10), see RoadSegment.name. */
  name?: string;
  left: number;
  right: number;
  /** Viaduct deck heights (M13), see RoadSegment.deck. */
  deck?: number[];
  /** One-way direction (M19), see RoadSegment.oneway. */
  oneway?: 1 | -1;
  /** Tram track (M20). */
  tram?: true;
  /** The High Street, see RoadSegment.high. */
  high?: 1 | 2;
}
export interface BlockData {
  id: number;
  seg: number;
  side: 1 | -1;
  s0: number;
  cols: number;
  zone: Uint8Array;
  valid: Uint8Array;
  bld: Int32Array;
}
export interface NetDiff {
  nodes: NodeData[];
  segments: SegmentData[];
  blocks: BlockData[];
  removedNodes: number[];
  removedSegments: number[];
  removedBlocks: number[];
}

/** Everything the main thread needs to build its mirror and the scene. */
export interface Snapshot {
  options: GameOptions;
  terrainParams: TerrainParams;
  heights: Float32Array;
  /** Earthworks (M13): height change at each sample, on top of the seed's terrain. */
  terrainDelta: Float32Array;
  trees: Uint8Array;
  groundwater: Uint8Array;
  ore: Uint8Array;
  oil: Uint8Array;
  stats: CityStats;
  net: { nodes: NodeData[]; segments: SegmentData[]; blocks: BlockData[] };
  highway: { outside: number; connect: number; segment: number };
  railway: { outside: number; connect: number; segment: number } | null;
  buildings: BuildingData[];
  civics: CivicData[];
  vehicles: VehicleData[];
  traffic: TrafficData;
  transit: TransitData;
  disasters: DisasterData;
  /** Districts (M21). */
  districts: DistrictData;
  /** The city's forces (M34); absent with war off. */
  forces?: ForceData;
  /** The beach's raster cells (City Life, `beachView`: 1 open, 2 closed by dirty water, 3 built over, 4 closed with the rest, 5 under a flood); absent without one. */
  beach?: Uint8Array;
  /** The theme park; absent without one. */
  park?: ParkData;
}

/** The theme park for the page (`ParkState`): everything in it, its field and its paths. */
export interface ParkData {
  things: ParkThing[];
  land: Uint8Array;
  paths: Uint8Array;
  /** The travelling fair's present waits to be put up. */
  present?: boolean;
}

/** The city's units and the training under way (M34), sent whenever they change. */
export interface ForceData {
  /** `away`: on an expedition (M35), so not at its base; `ready`: a superweapon's hours of winding up left (M37). */
  units: { id: number; kind: UnitKind; base: number; hp: number; away?: number; ready?: number }[];
  /** Training at each base, oldest first: hours done of `hours`, and hours gained an hour now. */
  orders: { id: number; kind: UnitKind; base: number; done: number; hours: number; rate: number }[];
  /** Prototypes on trial at proving grounds (M37): hours done of `hours`. */
  trials: { ground: number; kind: UnitKind; done: number; hours: number }[];
}

export interface CivicData {
  id: number;
  def: string;
  x: number;
  z: number;
  y: number;
  angle: number;
  side: 1 | -1;
  access: boolean;
  /** Landfill fill level 0..1. */
  fill: number;
  out: number;
  variant: number;
  /** Hours until disaster damage is repaired (offline until then), and under flood water now. */
  damage: number;
  flooded: boolean;
  /** Add-on modules installed. */
  modules: string[];
  /** Big projects (M17): the stage under construction, absent once finished. */
  stage?: number;
  /** A player's own model for it (M46), by hash. */
  look?: string;
  /** What the star of an enclosure at the zoo is called. */
  star?: string;
  /** Something under the hill: how far it is dug, and which pieces are free. */
  dig?: Dig;
  /** The mayor's house: what has been done to it, what stands in it, and whose ducks are on its pond. */
  home?: Home;
}

export interface VehicleData {
  id: number;
  kind: string;
  phase: 'out' | 'work' | 'back';
  leg: number;
  t: number;
  /** Legs with their speed in metres per tick. */
  legs: { seg: number; s0: number; s1: number; v: number }[];
}

export interface FrameDiff {
  tick: number;
  stats: CityStats;
  /** Tree density changes: raster index → new density. */
  trees?: { idx: number[]; val: number[] };
  /** Earthworks (M13): terrain samples whose height changed, their new height and delta. */
  terrain?: { idx: number[]; h: number[]; d: number[] };
  net?: NetDiff;
  buildings?: { upserts: BuildingData[]; removed: number[] };
  civics?: { upserts: CivicData[]; removed: number[] };
  /** Full list of active service vehicles whenever any changed. */
  vehicles?: VehicleData[];
  events?: { kind: string; id: number; info?: Record<string, number | string> }[];
  traffic?: TrafficData;
  transit?: TransitData;
  disasters?: DisasterData;
  /** The forces (M34), when they changed. */
  forces?: ForceData;
  /** A battle in the city (M35): every tick while it's on, then null once as it ends. */
  battle?: BattleFrame | null;
  districts?: DistrictData;
  /** The beach's cells (City Life) when it was painted or taken up; null once it's all gone. */
  beach?: Uint8Array | null;
  /** The theme park when anything in it changed; null once it is gone. */
  park?: ParkData | null;
  /** Snow on roads (M22): segments whose snow changed, with their new depth (0 = clear). */
  roadSnow?: [number, number][];
  /** A shared city: what this player has done that the room hasn't answered, already in this frame. */
  ahead?: AheadNews;
}

/** What a frame shows ahead of the room's word (net-smooth): which commands, with what each comes to. */
export interface AheadNews {
  /** By the reference each was sent under, with what the city would say of it. */
  seen: [ref: number, result: CommandResult][];
  /** What they cost together, still to leave the treasury (less than nothing: money on its way back). */
  cost: number;
}

/** Disasters under way and what they've left: damaged or flooded roads, craters. */
export interface DisasterData {
  active: Disaster[];
  /** Damaged road segments (impassable until repaired) and segments under flood water. */
  damaged: number[];
  flooded: number[];
  craters: Crater[];
  /** One on its way, bread put out, the lights out, and what the silly ones left (absent until the first). */
  silly?: Silly;
}

/** A home as a round of traffic found it: its id, the tick it was built, and its people, workers and those with work. */
export interface TripHome {
  id: number;
  born: number;
  pop: number;
  workers: number;
  employed: number;
  toRegion: number;
}

/** Traffic for the client: daily volumes per segment and sampled trips for visible vehicles. */
export interface TrafficData {
  vol: [number, number][];
  trips: TripSample[];
  /** The homes those trips are made from, as they stood then: who of each is on which comes of it (City Life). */
  homes: TripHome[];
  /** Capacity factor from road maintenance funding. */
  capScale: number;
}

/** Bus stops and lines for the client. */
export interface TransitData {
  stops: BusStop[];
  lines: {
    /** Buses, trams or trains (M20), or ferries (City Life). */
    mode: TransitMode;
    shuttle: boolean;
    depot: number;
    stops: number[];
    /** Metres along `legs` to each stop (M20). */
    stopDist: number[];
    legs: Leg[];
    /** A ferry's way over the water (City Life), first pier to last; its `legs` are empty. */
    path?: Vec2[];
    /** Seconds round the loop (there and back for a shuttle), and between vehicles. */
    loopTime: number;
    headway: number;
    /** Passengers an hour it can carry past any point. */
    capacity: number;
    buses: number;
    riders: number;
    /** Share of would-be riders who fit (1 unless it's full). */
    load: number;
    /**
     * A ferry that is the only way over for some (City Life): trips a day by them, and by vans, with the room
     * there is for each. Null for every other line.
     */
    crossing: { people: number; vans: number; room: { people: number; vans: number } } | null;
  }[];
  /**
   * Roads only a ferry joins to the highway (City Life): one of each stretch, and how it stands with its boats
   * (`sails`: they run now; `people`, `vans`: they have room for more). The page finds the rest of the stretch.
   */
  joined: { seg: number; sails: boolean; people: boolean; vans: boolean }[];
  /** Riders a day getting on or off at each stop or station (M20), by stop or station id. */
  use: [number, number][];
  /**
   * Rail freight (M20): each terminal loading trains, the truckloads it moves a day and the track
   * from the regional railway's link (at the map edge) to its siding, for the visible freight trains.
   */
  freight: { id: number; trucks: number; legs: Leg[] }[];
}

export interface WorkerPerf {
  tickMsAvg: number;
  tickMsMax: number;
  ticksPerSecond: number;
  droppedTicks: number;
  /** In a shared city (M29): ticks the room has allowed that this sim hasn't run yet. */
  behind?: number;
}

/** A room snapshot (M29): the city settled at a tick, every player's undo history, and where the room's events stand. */
export interface SharedSnapshot {
  save: SaveFile;
  history: [number, PlayerHistory][];
  /** The last event applied before it was taken, and the running fingerprint of events. */
  seq: number;
  eventHash: number;
  /** Who may do what (M31), if the host has set it. */
  rules?: SharedRules | null;
}

export type Query =
  | { type: 'hash' }
  | { type: 'summary' }
  | { type: 'building'; id: number }
  | { type: 'budget' }
  /** Power, water and garbage as the city makes, uses, buys and sells them, and the winter forecast (P20). */
  | { type: 'supply' }
  /** Where something is down there (`DigSpot`), or null: asked now and then, and worked out as asked. */
  | { type: 'digSpot' }
  /** What is on the mayor's shelf (docs/plans/mayors-house.md): worked out from what the city remembers. */
  | { type: 'homeShelf' }
  /** Which streets could be the High Street, and what of the one with this piece (`HighChoices`). */
  | { type: 'highStreets'; seg?: number }
  /** City history (M16): the recorded figures, their spacing and the timeline events. */
  | { type: 'chronicle' }
  | { type: 'civic'; id: number }
  | { type: 'overlay'; map: OverlayMap }
  /** Fallout (M40): the radiation map's reading at a spot, and the city's fallout at a glance. */
  | { type: 'fallout'; x?: number; z?: number }
  | { type: 'coveragePreview'; def: string; x: number; z: number; angle: number; side: 1 | -1 }
  | { type: 'advisors' }
  | { type: 'thoughts'; count?: number }
  /** City Life: what a home knows of the people in it (`HomeFacts`, or null: no such home). */
  | { type: 'home'; id: number }
  /** The year's festivals, the parks to hold them in, and the stadium's season (`FestivalsReport`). */
  | { type: 'festivals' }
  /** The theme park: who comes, why nobody does, and each ride's queue (`ParkReport`, or null). */
  | { type: 'park' }
  /** The ferries, the beach and the shore's buildings (`WaterReport`). */
  | { type: 'water' }
  /** Every figure the sticker book counts (`StickerFacts`). */
  | { type: 'stickers' }
  /** Coverage samples along every road for one service (for the coverage data maps). */
  | { type: 'coverageRoads'; kind: ServiceKind }
  /** Districts' figures and budgets (M21). */
  | { type: 'districts' }
  /** The map editor's map as edited, and its playability check (M24). */
  | { type: 'exportMap' }
  /** An expedition fighting (M35): what its battle needs of the city, or null. */
  | { type: 'awayCity'; expedition: number }
  /** The battle a friend's force fights in this city, live (M39): its input, or why not (read only). */
  | { type: 'liveBattle'; call: LiveCall }
  /** Who built a road, civic building, stop or district in a shared city (M31): a player id or null. */
  | { type: 'builtBy'; id: number }
  /** What this city tells a shared region about itself (M32). */
  | { type: 'regionReport' }
  /** Its gifts to the region's project the region hasn't answered for yet (`RegionGift[]`). */
  | { type: 'regionGifts' }
  /**
   * Why terms can't be put to (or accepted from) a friend's city now (M39): the region's rules as far
   * as this city can tell, and its own money limits. `null` when they can. Terms are as the proposer reads them.
   */
  | { type: 'friendTerms'; slot: number; terms: unknown[]; imposed?: boolean; side?: 'a' | 'b' };

/** Districts (M21) for the client: each district, and the district of every raster cell. */
export interface DistrictData {
  list: {
    id: number;
    name: string;
    color: number;
    policies: string[];
    /** Its own paint, 'built' for as built, or none of its own (it wears the city's). */
    paint?: PaintId | 'built';
    /** What it is dressed up with, 'none' for nothing at all, or whatever the city is. */
    dress?: DressChoice | 'none';
  }[];
  cells: Uint8Array;
  /** The whole city's paint, where it has one, and what it is dressed up with. */
  paint?: PaintId;
  dress?: DressChoice;
}

/** One district's figures for its panel (M21); id 0 is everywhere outside a district. */
export interface DistrictReport {
  id: number;
  population: number;
  jobs: number;
  workers: number;
  happiness: number;
  landValue: number;
  buildings: number;
  cells: number;
  /** Monthly: taxes its homes and businesses pay, upkeep of the civic buildings in it, its policies. */
  taxes: number;
  upkeep: number;
  policies: number;
}

export type MainToWorker =
  /** A new city (or the map editor's), on a custom map if one is given (M24). */
  | { type: 'init'; options: Partial<GameOptions>; testMode?: boolean; map?: MapData | null }
  | { type: 'load'; save: SaveFile; testMode?: boolean }
  | { type: 'command'; id: number; cmd: Command }
  /** A shared city: a command sent to the room under `ref`, to be shown at once; or its answer, and it won't be. */
  | { type: 'ahead'; ref: number; cmd: Command | null }
  | { type: 'preview'; id: number; cmd: Command }
  | { type: 'query'; id: number; q: Query }
  | { type: 'setSpeed'; speed: Speed }
  /**
   * A quick match's clock (M43): run the city towards the tick the time since the match's start allows
   * at the match speed (`startIn` ms from now, negative once begun), never past `endTick`, catching up
   * as fast as the time budget lets it; `stop`: hold where it is now (a Race won); `off`: back to the
   * chosen speed (the city is kept as an ordinary one).
   */
  | { type: 'matchClock'; startIn: number; endTick: number }
  | { type: 'matchClock'; stop: true }
  | { type: 'matchClock'; off: true }
  | { type: 'advance'; id: number; ticks: number }
  /**
   * The city as a save. With `pack`, a finished one (`PackedSave`: the JSON and gzip are done here, not
   * on the page, which would stop for it), those lines of the page's own added to its head.
   */
  | { type: 'save'; id: number; pack?: Partial<SaveMeta> }
  /** A weekly challenge city's run so far (M44): its entries, the tick, the hash and score; null in any other city. */
  | { type: 'challengeRun'; id: number }
  /**
   * Watch a challenge run (M44): the city, just founded from the run's challenge, takes the run's
   * entries at their ticks as it goes and stops at its end, then says whether it came to the same hash.
   */
  | { type: 'watchRun'; run: WatchedRun }
  /** Watching a run: straight to its end, as fast as the worker can (or back to the chosen speed). */
  | { type: 'watchRush'; on: boolean }
  /** Shared city (M29): from now on the room keeps time; `player` is who this machine is. */
  | { type: 'share'; player: number; lastSeq: number }
  /** Back to single player's own clock. */
  | { type: 'unshare' }
  /** Test mode only: knock this machine's city out of step (a desync for the tests to catch). */
  | { type: 'perturb'; kind?: 'id' }
  /** Test mode only: something goes wrong here (every tick fails, no question is answered, or nothing at all). */
  | { type: 'breakDown'; kind: BreakDown }
  /** What a desync's replay needs (M41): the run's start, events and hourly sums; null when not shared. */
  | { type: 'desyncLog'; id: number }
  /** The room's events, in order, and how far the sim may now run. */
  | { type: 'stamped'; events: Stamped[]; allow: number }
  /** Join or resync a shared city from a room snapshot (answers with `ready`). */
  | { type: 'loadShared'; snapshot: SharedSnapshot; player: number; testMode?: boolean; resync?: boolean };

export type BreakDown = 'ticks' | 'questions' | 'silence';

export type WorkerToMain =
  | { type: 'ready'; snapshot: Snapshot }
  | { type: 'frame'; diff: FrameDiff; perf: WorkerPerf; speed: Speed }
  /** `failed`: it couldn't be done, and why (a save, a question). */
  | { type: 'reply'; id: number; result: unknown; failed?: string }
  | { type: 'loadFailed'; message: string }
  /** Shared city (M29): what the room's events did, in order (commands with their results). */
  | { type: 'applied'; list: Applied[] }
  /** The checksum at the end of a game hour, to compare with the other players. */
  | { type: 'checksum'; tick: number; sum: string }
  /** At each month's end: a hash per part of the state (names the part when players disagree). */
  | { type: 'monthHashes'; tick: number; parts: Record<string, string> }
  /** A snapshot this machine was asked to take (at a settle event). */
  | { type: 'snapshot'; tick: number; reason: 'snapshot' | 'autosave' | 'upload'; snapshot: SharedSnapshot }
  /** An event arrived for a tick already passed: this machine can't agree any more. */
  | { type: 'late'; tick: number; seq: number }
  /** A watched run reached its end (M44): whether the city came to the hash and score it claimed. */
  | { type: 'runDone'; ok: boolean; hash: string; score: number; tick: number }
  /** The city can't go on: every tick fails, for this reason (said again each second); null: it goes on again. */
  | { type: 'stuck'; message: string | null }
  | { type: 'error'; message: string };

/** A run to watch (M44): the entries at their ticks, where it ends, and the hash and score it claims. */
export interface WatchedRun {
  entries: RunEntry[];
  end: number;
  hash: string;
  score: number;
}

export type { CommandResult };
