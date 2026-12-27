import { UNIT } from '../data/war';
import { roadIslands, type RoadIsland } from './world/islands';
import {
  boatState,
  boatsWillDo,
  ferryJoins,
  ferryRoom,
  roomFor,
  type BoatState,
  type FerryJoin,
} from './systems/crossings';
import { WEATHER_KINDS } from '../data/climate';
import {
  queueResearch,
  researchCheat,
  researchPointsCheat,
  startTrial,
  stopTrial,
  unqueueResearch,
  spinoff,
} from './systems/research';
import { ROAD_TYPES, isRail } from '../data/roads';
import { fnv1a } from './hash';
import { Rng } from './rng';
import { fail, ok, type Command, type CommandLogEntry, type CommandResult } from './commands';
import { simRefusal, type SharedRules } from './rules';
import { RNG_STREAMS, DEFAULT_OPTIONS, type GameOptions, type RngStream, type SimState } from './state';
import { Terrain } from './terrain/terrain';
import { SAVE_VERSION, makeSaveFile, readSaveFile, stateToCanonicalJson, type SaveFile } from './save';
import type {
  BlockData,
  BudgetReport,
  CivicData,
  CivicDetails,
  DisasterData,
  DistrictData,
  VehicleData,
  BuildingData,
  TripHome,
  CityStats,
  FrameDiff,
  ForceData,
  ParkData,
  NetDiff,
  NodeData,
  SegmentData,
  Snapshot,
  TrafficData,
  TransitData,
  BuildingDetails,
  Query,
  ElectionSummary,
} from './protocol';
import { checkInvariants } from './invariants';
import { Network, type RoadSegment, type ZoneBlock } from './world/network';
import {
  BEACH_SCOPE,
  PARK_SCOPE,
  PATH_SCOPE,
  DISTRICT_SCOPE,
  FULL_SCOPE,
  HISTORY_LIMIT,
  ZONING_SCOPE,
  TERRAIN_SCOPE,
  EDITOR_SCOPE,
  MAP_SET_SCOPE,
  applyEdit,
  bare,
  capture,
  diff,
  merge,
  type Change,
  type PlayerHistory,
  type Scope,
  type Edit,
  type Touched,
} from './history';
import {
  buildRoad,
  bulldoze,
  upgradeRoad,
  setOneWay,
  setTram,
  placeRoundabout,
  removeRoundabout,
} from './actions/roads';
import { zone } from './actions/zoning';
import { terraform } from './actions/terraform';
import { buildRailLink, railLinkOffered } from './actions/railLink';
import { editMap, exportMap, setMapEntry, setMapInfo } from './actions/mapEdit';
import { MAP_BRUSHES } from '../data/mapEditor';
import { ENTRY_SPACING, type MapData } from './terrain/customMap';

/** What the map editor's city (M24) takes. */
const EDITOR_COMMANDS = new Set<Command['type']>(['editMap', 'setMapEntry', 'setMapInfo', 'undo', 'redo']);

/** Undo labels for the terrain tools (M24). */
const TERRAFORM_LABEL = {
  raise: 'raising ground',
  lower: 'lowering ground',
  level: 'levelling',
  smooth: 'smoothing',
} as const;
import { v2 } from './geom';
import { GRID_RES, HEIGHT_RES, HIGHWAY_CONNECT_X, MAP_SIZE, SHORE_HEIGHT } from '../data/world';
import {
  BState,
  accessOf,
  buildingCapacity,
  defOf,
  footprint,
  placeOnLot,
  setLotCells,
  type Building,
} from './world/buildings';
import { RoadGraph, routeBetween } from './systems/graph';
import {
  createDistrict,
  districtAt,
  emptyDistrictCells,
  movesDistrictRules,
  ruledDistricts,
  paintDistrict,
  removeDistrict,
  renameDistrict,
  setDistrictPolicy,
  setPaint,
  setDress,
} from './systems/districts';
import {
  initialWeather,
  setSpell,
  weatherHour,
  weatherSummary,
  type WeatherSummary,
} from './systems/weather';
import type { RegionFlows } from './systems/regionFlows';
import { plural } from './words';
import { computeNoise } from './systems/noise';
import {
  applyRegionUpdate,
  contributeProject,
  giftsBack,
  settleGift,
  garbageDealsHour,
  initialRegion,
  regionMonth,
  regionReport,
  regionSummary,
  setDeal,
} from './systems/region';
import { railTerminals } from './systems/rail';
import { SpatialHash } from './world/spatial';
import { groundTaken } from './world/groundTaken';
import { gateSpot } from './park/parkUndo';
import { samplesBox, seatHeight } from './world/earthworks';
import { computeTotals, emptyTotals } from './systems/totals';
import { emptyDemand, updateDemand } from './systems/demand';
import { updateLandValue, waterDistance } from './systems/landValue';
import { emptyOutlook, growthPass, hoursToEmpty, lifecycle } from './systems/growth';
import { computeHappiness, happinessFactors, updateHappiness } from './systems/happiness';
import { MatchRound, type RoundFigures } from './systems/commute';
import { advise } from './systems/advisors';
import { thoughts } from './systems/thoughts';
import { deckAt, deckProfile, viaductDeck, type DeckProfile } from './world/bridge';
import {
  computeLines,
  emptyTransit,
  noLineWhy,
  placeStop,
  relocateStops,
  type BusLine,
} from './systems/transit';
import { congestedEdgeCosts, congestedSeconds, hourShare, segVC, type TripSample } from './systems/traffic';
import { GROWTH, HAPPINESS, TRANSIT } from '../data/balance';
import { ZONE_I, ZONE_R } from '../data/zones';
import { HOURLY_AT, MATCH_SLICES, TICKS_PER_HOUR, dateOf, isMonthStart } from './time';
import {
  addModule,
  civicCapacity,
  civicDef,
  civicRect,
  civicRefund,
  civicUpkeep,
  findAccess,
  moveCivic,
  placeCivic,
  railSiding,
  type Civic,
  BERTH_DEPTH,
  civicSeat,
} from './world/civic';
import {
  civicOutput,
  emptyUtilityStats,
  supplyBalance,
  updateUtilities,
  utilityConsequences,
} from './systems/utilities';
import {
  dispatchGarbage,
  garbageHour,
  garbageMadePerDay,
  rollCollectionDay,
  trucksFor,
} from './systems/garbage';
import { dispatchPloughs, ploughsFor } from './systems/ploughs';
import { emptyChronicle, monthFigures, recordMonth } from './systems/chronicle';
import { monthsLeft, projectEvents, projectsMonth } from './systems/projects';
import {
  campaignOpen,
  councilUntil,
  electionsMonth,
  electionsOn,
  monthsToVote,
  newElectionState,
  projectedShare,
  promiseKept,
  setElections,
  setPromise,
  termNow,
} from './systems/elections';
import {
  scenarioBankrupt,
  lifeForbids,
  scenarioForbids,
  scenarioMonth,
  scenarioSummary,
  challengeDef,
  challengeRunning,
  startChallenge,
  startScenario,
  type ScenarioSummary,
} from './systems/scenario';
import { driveOnAsBuilt, segSpeed, stepVehicles, underway } from './systems/vehicles';
import { computeOverlay } from './systems/overlays';
import {
  applyCoverageFields,
  applyServiceLoads,
  computeCoverage,
  coverageNear,
  coveragePreview,
  sampleAt,
  stationCoverage,
  type Coverage,
} from './systems/services';
import { crewed, engineAt, ignite, incidentsHour, incidentsTick, unpaid } from './systems/incidents';
import { calledOff, layBread, lightsOut } from './systems/silly';
import { disastersHour, disastersTick, floodedSegments, startDisaster } from './systems/disasters';
import { progressHour } from './systems/progress';
import { extractionPerDay, specialisationsHour } from './systems/specialisations';
import { POLICY, type PolicyId } from '../data/policies';
import { decayCrime, splatField } from './systems/pollution';
import type { CivicDef, ServiceKind } from '../data/civic';
import { defOn, type LandKind } from '../data/lands';
import { CIVIC, GARBAGE, takesLook, UTILITIES, VEHICLE_SPEED_SCALE } from '../data/civic';
import { MODULE } from '../data/modules';
import { fieldAt, updateAirPollution, updateGroundPollution } from './systems/pollution';
import { healthHour } from './systems/health';
import { setDome, superBuildingsReady, useBlackout } from './systems/supers';
import { intelMonth, rivalTechCheat, spyInCheat, spyMission } from './systems/intel';
import { rivalBombCheat, rivalBombMonth } from './systems/atomRival';
import { missionResult, opResolve, spySettling, warClock } from './systems/regionOps';
import { friendPacts, friendTermsQuery, friendTreaty, friendWar } from './systems/friendsWar';
import {
  baseRemoved,
  bondsHour,
  cancelTraining,
  disbandUnit,
  forceData,
  issueBond,
  militaryDetails,
  repayBond,
  rivalsMonth,
  startWar,
  superReadyCheat,
  trainUnit,
  warHour,
  warSummary,
  type WarSummary,
} from './systems/war';
import {
  battleLive,
  battleTick,
  liveBattleInput,
  mendUnits,
  planRaid,
  raidsHour,
  raidsTick,
  resolveBattle,
  startHomeBattle,
} from './systems/raids';
import {
  battleReport,
  battleSettling,
  expeditionsTick,
  helpEnd,
  recallForce,
  sendForce,
  sendHelp,
} from './systems/expeditions';
import {
  answerProposal,
  buyBack,
  declareWar,
  diplomacyHour,
  diplomacyMonth,
  endPact,
  fallCheat,
  proposalCheat,
  propose,
  setNeutral,
  withdrawProposal,
} from './systems/diplomacy';
import {
  buyStake,
  fundAlly,
  lendAlly,
  sellStake,
  sellUnit,
  setArmsDeal,
  setSanction,
  warEconomyHour,
  warEconomyMonth,
} from './systems/warEconomy';
import { answerOffer, offerCheat } from './systems/offers';
import {
  atomCheat,
  atomCivicRemoved,
  atomTick,
  atomUndoRefusal,
  bombInCheat,
  buildBomb,
  cancelBomb,
  cancelLaunch,
  launchBomb,
} from './systems/atom';
import {
  cleanFallout,
  falloutDue,
  falloutReading,
  falloutSummary,
  friendFallout,
  updateFallout,
} from './systems/fallout';
import { atomFirst, friendWinter } from './systems/atomFriends';
import {
  festivalCheat,
  festivalsHour,
  festivalsMonth,
  festivalsReport,
  festivalsSummary,
  setFestival,
} from './systems/festivals';
import { ferryPiers } from './systems/ferries';
import {
  buildPark,
  gateCost,
  moveRide,
  paintPark,
  paintPath,
  parkHour,
  parkReport,
  parkSettles,
  placeRide,
  presentWaits,
  removeRide,
  setCoaster,
  setPark,
} from './systems/themePark';
import { gateOf, parkBox, parkUnder, type ParkThing } from './park/plan';
import { PARK_THING } from '../data/park';
import { beachView, leisureDetails, paintBeach, waterHour, waterReport } from './systems/waterLeisure';
import { setZooPen, starOf, zooDetails, zooHour, zooPieces } from './systems/zoo';
import { highChoices, highForbids, highStreetNow, setHighStreet } from './systems/highStreet';
import { digBrush, digCheat, digHour, digIn, digOn, digSpot } from './systems/dig';
import {
  copyHome,
  homeDo,
  homeLook,
  homePut,
  homeSell,
  homeShelf,
  ringBell,
  slideDown,
} from './systems/home';
import { setClub } from './systems/season';
import { homeFacts } from './systems/homeFacts';
import { stickerFacts } from './systems/stickerFacts';
import { awayCity } from './battle/away';
import type { Battle } from './battle/battle';
import type { BattleFrame } from './battle/types';
import { rectsOverlap, type ORect } from './geom';
import { nameSegments as nameSegmentsIn, namesSeed } from './world/streetNames';
import {
  book,
  closeMonth,
  defaultEconomy,
  districtReports,
  economyHour,
  fundingPct,
  monthlyRates,
  shownRates,
  taxPayers,
  repayLoan,
  setFunding,
  setTax,
  takeLoan,
} from './systems/economy';
import {
  DIFFICULTY,
  SANDBOX_FUNDS,
  bigCityFactor,
  fundingEffect,
  runningCostScale,
  type Dept,
} from '../data/economy';
import { DMath, formatInt } from './dmath';
import { checkCommand } from './commandCheck';

export { HIGHWAY_CONNECT_X };

export type SimEvent = {
  kind:
    | 'fire'
    | 'crime'
    | 'death'
    | 'destroyed'
    | 'fireOut'
    | 'crimeStopped'
    | 'patientSaved'
    | 'built'
    | 'abandoned'
    | 'upgrading'
    | 'demolished'
    | 'loanRepaid'
    | 'moneyNegative'
    | 'bankrupt'
    | 'closed'
    | 'civicBuilt'
    | 'civicRemoved'
    | 'civicMoved'
    | 'disaster'
    | 'disasterOver'
    // A silly one is seen on its way (`silly.ts`); a house it trod on, and one that went up and stayed up.
    | 'sillyComing'
    | 'squashed'
    | 'beamed'
    | 'civicDamaged'
    | 'civicRepaired'
    | 'civicDestroyed'
    | 'roadRepaired'
    | 'decayed'
    | 'collapsed'
    | 'milestone'
    | 'achievement'
    // Big projects and elections (M17).
    | 'projectStage'
    | 'projectWaiting'
    | 'projectDone'
    | 'matchDay'
    | 'launch'
    | 'campaign'
    | 'electionWon'
    | 'electionLost'
    // Scenarios (M18): id is the stars won.
    | 'scenarioWon'
    | 'scenarioLost'
    | 'season'
    | 'seasonsNew'
    | 'weather'
    | 'flashFlood'
    // War (M34).
    | 'unitTrained'
    | 'bondRepaid'
    // Battles (M35).
    | 'raidsOpen'
    | 'raidWarning'
    | 'battleStarted'
    | 'battleEnded'
    | 'unitLost'
    | 'superTowed'
    | 'superReady'
    | 'domeCharged'
    | 'domeFell'
    | 'domeRaised'
    | 'domePopped'
    | 'blackoutCharging'
    | 'blackout'
    | 'intel'
    | 'spyLeft'
    | 'spyHome'
    | 'enemySpyCaught'
    | 'sabotaged'
    | 'rivalTech'
    | 'forceArrived'
    | 'forceHome'
    // Operations between friends and the fair clock (M37).
    | 'spyArrived'
    | 'blackoutWarning'
    | 'blackoutRefused'
    | 'clockHeld'
    | 'researchDone'
    | 'researchWaiting'
    | 'spinoff'
    | 'trialRun'
    | 'trialPassed'
    | 'expeditionReport'
    // M39 step 6: a force that went to help a friend's live battle is over with it.
    | 'helpReport'
    // The atom bomb (M40): fuel made, an instalment waiting, the bomb done, fired or lost with its plant or silo.
    | 'fuelFull'
    | 'bombWaiting'
    | 'bombReady'
    | 'bombFired'
    | 'launchHeld'
    // A prepared bomb put to the region's room for a friend's city (M40 step 10).
    | 'strikeSent'
    | 'atomLost'
    // A bomb on its way to the city, stopped by its dome, landed, and the blast over (M40 step 3).
    | 'bombWarning'
    | 'bombStopped'
    | 'bombLanded'
    | 'atomImpact'
    // A clean-up crew has cleared its ground (M40 step 4); a nuclear winter begins (step 5).
    | 'falloutCleaned'
    | 'nuclearWinter'
    // A computer neighbour reaches a stage of its race for the bomb (M40 step 7, Hard only).
    | 'rivalBomb'
    // Diplomacy (M36): `info.what` says what happened, `info.text` in words.
    | 'diplomacy'
    // Festivals and match days (City Life; their facts and words are in `src/client/lifeNotices.ts`):
    // one opens, one is over, one couldn't be paid for; a match's result, and a league or cup won.
    | 'festival'
    | 'festivalOver'
    | 'festivalOff'
    | 'matchResult'
    | 'titleWon'
    // Life on the water (City Life): a first ferry line, and a beach emptied by dirty water or open again.
    | 'ferryStarted'
    | 'beachDirty'
    | 'beachClean'
    // The theme park's first guests.
    | 'parkOpened'
    | 'fairLeft'
    // Something under the hill: a state is dug out, and the hall is open.
    | 'digDone'
    | 'digOpen'
    // The mayor's house: something has been done to it, somebody is at the door, somebody is on the slide.
    | 'homeDone'
    | 'homeBell'
    | 'homeSlide'
    // The zoo: its first day open, and the day it has every kind of animal there is.
    | 'zooOpened'
    | 'zooFull';
  id: number;
  /** Extra details for the notification (disaster reports, destroyed buildings). */
  info?: Record<string, number | string>;
};

/** The save version the first weekly challenges' runs were hashed at: it stays, however far saves move on. */
const RUN_HASH_VERSION = 34;

/**
 * The simulation. Pure TypeScript, deterministic, runs in the worker and headlessly in tests.
 * All mutation goes through `dispatch` (commands) and `step` (one fixed tick).
 */
export class Sim {
  state: SimState;
  readonly terrain: Terrain;
  readonly rng: Record<RngStream, Rng>;
  readonly net: Network;
  /** What street names are drawn from (P10). */
  private readonly namesSeed: number;
  /** Every applied command with the tick it was applied at (for replays). Not part of the hash. */
  readonly log: CommandLogEntry[] = [];
  /** When true, invariants are checked after every tick and violations throw. */
  testMode = false;
  /** Things that happened since the last frame (for notifications and sounds). Not saved. */
  events: SimEvent[] = [];

  private dirtyTrees = new Set<number>();
  private dirtyTerrain = new Set<number>();
  private dirtyBuildings = new Set<number>();
  private removedBuildings = new Set<number>();
  private graphCache: RoadGraph | null = null;
  private blockOrderCache: number[] | null = null;
  private highwayComponent = -1;
  private waterDistCache: Float32Array | null = null;
  readonly bldHash = new SpatialHash(32);
  readonly civHash = new SpatialHash(64);
  private vehiclesDirty = true;
  /** Sampled trips for visible traffic (derived each assignment round; not saved). */
  tripSamples: TripSample[] = [];
  /** The homes they are made from, as that round found them. */
  tripHomes: TripHome[] = [];
  private trafficDirty = true;
  private congestedCache: { key: string; costs: Float64Array } | null = null;
  private flagCache = new Map<number, number>();
  private dirtyCivics = new Set<number>();
  private removedCivics = new Set<number>();

  private constructor(state: SimState, terrain: Terrain) {
    this.state = state;
    this.terrain = terrain;
    this.namesSeed = namesSeed(state.options.seed);
    terrain.applyDelta(state.terrainDelta);
    this.rng = {} as Record<RngStream, Rng>;
    for (const s of RNG_STREAMS) this.rng[s] = new Rng(state.rng[s]);
    this.net = new Network(state.net, terrain, {
      nextId: () => this.state.nextId++,
      footprintBlocked: (rect) => this.civicBlocks(rect),
      buildingMoved: (id, block, col) => this.buildingMoved(id, block, col),
      buildingLost: (id) => this.removeBuilding(id),
      // Both halves of a road are whoever's the whole was (M31), as damaged, as snowed in and as busy: a road
      // crossed isn't a road mended (a dirt track over a cracked avenue opened it at once, its repairs never paid
      // for), nor a jam cured (it was gone from the map at once, to creep back over a day).
      segmentSplit: (was, ...halves) => {
        this.onSplit?.(was, ...halves);
        const by = state.builtBy.get(was.id);
        const hours = state.roadDamage.get(was.id);
        const cars = state.traffic.get(was.id);
        for (const half of halves) {
          if (by !== undefined) state.builtBy.set(half.id, by);
          if (lifeForbids(this)) continue;
          if (hours !== undefined) state.roadDamage.set(half.id, hours);
          if (was.snow !== undefined) half.snow = was.snow;
          if (cars === undefined) continue;
          state.traffic.set(half.id, cars);
          // (Taken off the whole one here, so that an undo gives it back as it was.)
          state.traffic.delete(was.id);
          this.trafficDirty = true;
        }
      },
    });
    for (const b of state.buildings.values()) this.indexBuilding(b);
    for (const c of state.civics.values()) this.indexCivic(c);
  }

  /**
   * A sim of a piece of a city (net-smooth, `foresee.ts`): `state` and `terrain` are copies, never the city's
   * own. What a player has just done is tried on it, to be shown before the room has ordered it.
   */
  static ofPiece(state: SimState, terrain: Terrain): Sim {
    return new Sim(state, terrain);
  }

  /** Told of every road cut in two. Not part of the city. */
  onSplit: ((was: RoadSegment, first: RoadSegment, second: RoadSegment) => void) | null = null;

  /** What has come of a piece of a city, without what only a whole one has: its lines, traffic and forces. */
  pieceFrame(stats: CityStats): FrameDiff {
    this.vehiclesDirty = this.trafficDirty = this.transitDirty = false;
    this.disastersDirty = this.warDirty = false;
    return this.collectFrame(stats);
  }

  /**
   * A new city on a generated map, or on a custom map (M24), whose seed and preset then stand in
   * for the scenery and the region.
   */
  static create(opts: Partial<GameOptions> = {}, map: MapData | null = null): Sim {
    const options: GameOptions = { ...DEFAULT_OPTIONS, ...opts };
    // Rival neighbours (M34) only when on: a peaceful city's options have no such key.
    if (!options.rivals || options.editor) delete options.rivals;
    // (Kept only where it says no.)
    if (options.walk !== false) delete options.walk;
    if (map) {
      options.seed = map.seed;
      options.preset = map.preset;
    }
    const terrain = new Terrain(options.seed, options.preset, options.terrain, map);
    const rng = {} as SimState['rng'];
    for (const s of RNG_STREAMS) rng[s] = Rng.fromSeed(`${options.seed}:${s}`).getState();
    const state: SimState = {
      version: SAVE_VERSION,
      options,
      tick: 0,
      nextId: 1,
      rng,
      treasury: startingFunds(options),
      cityName: options.cityName,
      trees: terrain.initialTrees.slice(),
      net: { nodes: new Map(), segments: new Map(), blocks: new Map() },
      highway: { outside: 0, connect: 0, segment: 0 },
      railway: null,
      buildings: new Map(),
      totals: emptyTotals(),
      demand: emptyDemand(),
      landValue: new Float32Array(GRID_RES * GRID_RES),
      cursors: { growth: 0, matchRound: 0 },
      economy: defaultEconomy(startingFunds(options)),
      civics: new Map(),
      vehicles: new Map(),
      groundPollution: new Float32Array(GRID_RES * GRID_RES),
      utilityStats: emptyUtilityStats(),
      unlockAll: false,
      burning: [],
      incidents: new Map(),
      crime: new Float32Array(GRID_RES * GRID_RES),
      terrainDelta: new Float32Array(HEIGHT_RES * HEIGHT_RES),
      traffic: new Map(),
      transit: emptyTransit(),
      airPollution: new Float32Array(GRID_RES * GRID_RES),
      disasters: [],
      roadDamage: new Map(),
      craters: [],
      progress: { peak: 0, milestone: 0, achievements: {}, recoverTo: 0 },
      policies: [],
      tourism: { visitors: 0, overnight: 0, by: { road: 0, rail: 0, air: 0, sea: 0 } },
      chronicle: emptyChronicle(0),
      matchDay: null,
      election: newElectionState(0, options.elections && !options.sandbox),
      scenario: null,
      districts: new Map(),
      districtCells: emptyDistrictCells(),
      weather: initialWeather(options.preset, 0, map?.climate),
      region:
        options.region === false || options.editor
          ? { neighbours: [], deals: [], nextDeal: 1, project: null }
          : initialRegion(options.seed),
      map,
      builtBy: new Map(),
    };
    const sim = new Sim(state, terrain);
    // Rival neighbours (M34): the war state, and characters and forces for the computer neighbours.
    if (options.rivals) startWar(sim);
    // The map editor's city has no roads: the highway and railway entries are the map's own.
    if (options.editor) return sim;
    sim.buildHighway();
    sim.buildRailway();
    updateLandValue(sim, true);
    updateDemand(sim);
    // A weekly challenge (M44) begins as its city is founded.
    if (options.challenge) startChallenge(sim);
    return sim;
  }

  static fromSave(save: SaveFile): Sim {
    const state = readSaveFile(save);
    const terrain = new Terrain(state.options.seed, state.options.preset, state.options.terrain, state.map);
    const sim = new Sim(state, terrain);
    // Cities from before M20 get their rail link where it fits among what they've built.
    if (state.railway === undefined) {
      state.railway = null;
      sim.buildRailway();
    }
    // Piers that sank to the river bed when something was built beside them stand on their piles again.
    for (const c of state.civics.values())
      if (c.y < SHORE_HEIGHT && CIVIC.get(c.def)?.waterfront === 'pier') c.y = civicSeat(sim, c);
    // A house an undo brought back alight before undo saw to it is burning still, and on no list.
    sim.listFires(state.buildings.keys());
    // A city meeting seasons for the first time (Phase 2 review): say what winter will ask of it.
    const g = state.weather.grace;
    if (g && g.from === state.tick) sim.events.push({ kind: 'seasonsNew', id: g.until });
    return sim;
  }

  /**
   * The regional railway's link into the map (M20): the flattest dry, empty stretch of the west
   * edge between 260 and 700 m from the highway, entering at the same x as the highway does.
   */
  private buildRailway(): void {
    const hw = this.terrain.gen.params.highway;
    let best: { z: number; score: number } | null = null;
    // A custom map (M24) says where its railway comes in, if anywhere.
    const map = this.state.map;
    const spots: [number, number][] = [];
    if (map) {
      if (map.railZ !== null && Math.abs(map.railZ - hw.connectZ) >= ENTRY_SPACING)
        spots.push([0, map.railZ]);
    } else for (let d = 260; d <= 700; d += 20) spots.push([d, hw.connectZ + d], [d, hw.connectZ - d]);
    for (const [d, z] of spots) {
      if (z < 120 || z > MAP_SIZE - 120) continue;
      let lo = Infinity;
      let hi = -Infinity;
      let ok = true;
      for (let x = 4; x <= 160 && ok; x += 8) {
        const h = this.terrain.heightAt(x, z);
        if (h < SHORE_HEIGHT + 0.5) ok = false;
        lo = Math.min(lo, h);
        hi = Math.max(hi, h);
        // Room for track to run in: no roads, buildings or civic buildings near.
        if (this.net.segHash.queryPoint(x, z, 30).length) ok = false;
        if (this.bldHash.queryPoint(x, z, 16).length || this.civHash.queryPoint(x, z, 60).length) ok = false;
      }
      if (!ok || hi - lo > 8) continue;
      const score = hi - lo + d / 400;
      if (!best || score < best.score) best = { z, score };
    }
    if (!best) {
      this.state.railway = null;
      return;
    }
    this.layRailway(best.z);
  }

  /**
   * Lay the regional railway's link at `z` on the west edge: track from the regional line outside
   * the map to a node just inside it, where the city's own railways join. Returns the segment.
   */
  layRailway(z: number): number {
    const hw = this.terrain.gen.params.highway;
    const outside = this.net.createNode(hw.lineX, z);
    const connect = this.net.createNode(HIGHWAY_CONNECT_X, z);
    const seg = this.net.createSegment(
      outside.id,
      connect.id,
      v2((hw.lineX + HIGHWAY_CONNECT_X) / 2, z),
      'mainline',
      { zoned: false },
    );
    this.nameSegments([seg.id]);
    this.state.railway = { outside: outside.id, connect: connect.id, segment: seg.id };
    this.markNetworkChanged();
    return seg.id;
  }

  /** Give roads just built their street names (P10): a continuation takes its street's name. */
  nameSegments(ids: readonly number[]): void {
    nameSegmentsIn(this.net, this.namesSeed, ids);
  }

  private buildHighway(): void {
    const hw = this.terrain.gen.params.highway;
    const outside = this.net.createNode(hw.lineX, hw.connectZ);
    const connect = this.net.createNode(HIGHWAY_CONNECT_X, hw.connectZ);
    const seg = this.net.createSegment(
      outside.id,
      connect.id,
      v2((hw.lineX + HIGHWAY_CONNECT_X) / 2, hw.connectZ),
      'highway',
      { zoned: false },
    );
    this.nameSegments([seg.id]);
    this.state.highway = { outside: outside.id, connect: connect.id, segment: seg.id };
  }

  get tick(): number {
    return this.state.tick;
  }

  // ---------------------------------------------------------------- money (DESIGN §3.5)

  /** One-off expense booked to the ledger. */
  spend(amount: number, category: string): void {
    book(this, category, -Math.round(amount));
  }

  /** One-off income booked to the ledger. */
  earn(amount: number, category: string): void {
    book(this, category, Math.round(amount));
  }

  /** Tax rate (percent) for a zone and wealth level. */
  taxRate(zone: 'R' | 'C' | 'I', wealth: number): number {
    return this.state.economy.taxes[zone][wealth] ?? 9;
  }

  /** Monthly upkeep at 100 % funding of every department's civic buildings. */
  /** Running costs scale with difficulty. */
  /** Running costs: the difficulty's scale, and more for a big city (Phase 2 review). */
  upkeepScale(): number {
    return runningCostScale(this.state.options.difficulty, this.state.totals.population);
  }

  /** How much a big city's running costs are raised (1 for a town; `BIG_CITY`). */
  bigCityScale(): number {
    return bigCityFactor(this.state.totals.population);
  }

  departmentUpkeep(): Partial<Record<Dept, number>> {
    const out: Partial<Record<Dept, number>> = {};
    for (const c of this.state.civics.values()) {
      const d = civicDef(c);
      out[d.dept] = (out[d.dept] ?? 0) + civicUpkeep(c);
    }
    if (this.state.transit.stops.size)
      out.transit = (out.transit ?? 0) + this.state.transit.stops.size * TRANSIT.stopUpkeep;
    return out;
  }

  /** Speed factor (≤ 1) on a segment from its traffic at the current hour. */
  congestionFactor(segId: number): number {
    const t0 = this.graph().segSeconds.get(segId) ?? 1;
    return t0 / congestedSeconds(t0, segVC(this, segId, hourShare(this.state.tick)));
  }

  /**
   * Is this the town of a weekly challenge from before City Life, whose runs replay by the rules of then
   * (`lifeForbids`)? For the systems that `scenario.ts` itself is built on.
   */
  get asRecorded(): boolean {
    return !!lifeForbids(this);
  }

  /** Times the roads, their traffic or the snow on them changed, so routes know when their costs are old. */
  private costEdits = 0;

  /**
   * Congested seconds per graph edge at the current hour, kept until the hour turns or something they are made
   * of changes. (They were kept the hour out through a new road, a new round of traffic or a snow plough: a city
   * opened in the middle of one worked them out again, and sent its fire engines another way.)
   */
  congestedCosts(): Float64Array {
    const g = this.graph();
    const hour = Math.floor(this.state.tick / TICKS_PER_HOUR);
    const key = lifeForbids(this)
      ? `${hour}:${this.state.cursors.matchRound}:${g.size}:${g.cost.length}`
      : `${hour}:${this.costEdits}`;
    if (this.congestedCache?.key !== key)
      this.congestedCache = { key, costs: congestedEdgeCosts(this, g, hourShare(this.state.tick)) };
    return this.congestedCache.costs;
  }

  private deckCache = new Map<number, DeckProfile | null>();

  /** Bridge deck profile of a segment (null on dry land). Segment geometry never changes per id. */
  deck(segId: number): DeckProfile | null {
    let d = this.deckCache.get(segId);
    if (d === undefined) {
      const seg = this.state.net.segments.get(segId);
      d = !seg
        ? null
        : seg.deck
          ? viaductDeck(seg.deck, this.net.curve(segId), (x, z) => this.terrain.heightAt(x, z))
          : deckProfile(
              this.net.curve(segId),
              (x, z) => this.terrain.heightAt(x, z),
              ROAD_TYPES[seg.type].maxGrade,
            );
      this.deckCache.set(segId, d);
    }
    return d;
  }

  /** New volumes and trip samples are ready for the client. */
  trafficChanged(): void {
    this.trafficDirty = true;
    this.costEdits++;
    this.loudEdits++;
    this.linesCache = null;
    this.peakCache = null;
    // Riders per line and stop come with each round (M20: the ridership map, line inspectors).
    this.transitDirty = true;
  }

  private peakCache: Float64Array | null = null;

  /** Rush-hour seconds per graph edge (cached until roads or traffic change). */
  peakCosts(): Float64Array {
    if (!this.peakCache || this.peakCache.length !== this.graph().cost.length)
      this.peakCache = congestedEdgeCosts(this, this.graph(), 1);
    return this.peakCache;
  }

  private linesCache: BusLine[] | null = null;
  private transitDirty = true;

  /** Bus lines (cached; a pure function of roads, depots, stops, funding and traffic). */
  lines(): BusLine[] {
    if (!this.linesCache) this.linesCache = computeLines(this);
    return this.linesCache;
  }

  /**
   * The lines a round of traffic rides (`costs`: its rush-hour seconds per road), always worked out afresh.
   * Snow falls and melts between two rounds, and the ones kept were worked out when a page last drew them:
   * a player whose page had drawn and one whose hadn't would run different buses, and fall out of step.
   */
  linesForRound(costs: Float64Array): BusLine[] {
    this.peakCache = costs;
    this.linesCache = null;
    return this.lines();
  }

  /** A disaster flattened ten buildings, in a challenge from before City Life (`comebackFrom`). Not saved. */
  flattened = false;

  /** Stops or depots changed: rebuild the lines and tell the client. */
  transitChanged(): void {
    this.linesCache = null;
    // (A pier built or gone, or its water: what boats join, and so what is cut off.)
    this.joinCache = null;
    this.islandCache = null;
    this.transitDirty = true;
  }

  transitData(): TransitData {
    const t = this.state.transit;
    return {
      stops: [...t.stops.values()].sort((a, b) => a.id - b.id).map((x) => ({ ...x })),
      lines: this.lines().map((l) => ({
        mode: l.mode,
        shuttle: l.shuttle,
        depot: l.depot,
        stops: [...l.stops],
        stopDist: [...l.stopDist],
        legs: l.legs.map((x) => ({ ...x })),
        ...(l.path ? { path: l.path.map((p) => ({ ...p })) } : {}),
        loopTime: l.loopTime,
        headway: l.headway,
        capacity: Math.round(l.capacityPerHour),
        buses: l.buses,
        riders: t.riders.get(l.depot) ?? 0,
        load: t.load.get(l.depot) ?? 1,
        crossing: this.crossingOf(l),
      })),
      joined: this.ferryJoinedRoads(),
      use: [...this.stopUse].sort((a, b) => a[0] - b[0]),
      freight: this.freightRoutes(),
    };
  }

  /** What the regional rail link carries (its junction building's inspector, Phase 2 review). */
  private railLinkDetails(): { joined: boolean; freight: number; riders: number } {
    const r = this.state.railway;
    const joined = !!r && this.net.segmentsAt(r.connect).length > 1;
    let freight = 0;
    for (const c of railTerminals(this)) freight += this.railFreight.get(c.id) ?? 0;
    return { joined, freight, riders: this.regionFlows?.byRail ?? 0 };
  }

  /** Track from the regional railway's link to each shipping terminal's siding (M20, for the client). */
  private freightRoutes(): TransitData['freight'] {
    const r = this.state.railway;
    if (!r) return [];
    const out: TransitData['freight'] = [];
    const from = { seg: r.segment, s: this.net.curve(r.segment).length };
    const speed = (id: number) => ROAD_TYPES[this.net.segment(id).type].speed / 3.6;
    for (const c of railTerminals(this)) {
      const trucks = this.railFreight.get(c.id) ?? 0;
      const siding = railSiding(this, c);
      if (!siding || trucks <= 0) continue;
      const legs = routeBetween(this.railGraph(), this.net, from, siding, speed);
      if (legs) out.push({ id: c.id, trucks, legs });
    }
    return out;
  }

  trafficData(): TrafficData {
    return {
      vol: [...this.state.traffic].sort((a, b) => a[0] - b[0]),
      trips: this.tripSamples.map((t) => ({ ...t, legs: t.legs.map((l) => ({ ...l })) })),
      homes: this.tripHomes.map((h) => ({ ...h })),
      capScale: 0.8 + 0.2 * Math.min(1, this.fundingEff('roads')),
    };
  }

  groundPollutionAt(x: number, z: number): number {
    return fieldAt(this.state.groundPollution, x, z);
  }

  crimeAt(x: number, z: number): number {
    return fieldAt(this.state.crime, x, z);
  }

  /** Crime committed near (x, z): raise the crime raster in a small radius. */
  addCrime(x: number, z: number, amount: number): void {
    splatField(this.state.crime, x, z, amount * 12, 3);
    for (let k = 0; k < this.state.crime.length; k++) if (this.state.crime[k]! > 1) this.state.crime[k] = 1;
  }

  private coverageCache: Coverage | null = null;

  /** Roads, services or funding changed: what is worked out from them is worked out again. */
  private servicesChanged(): void {
    this.coverageCache = null;
    this.loudEdits++;
    this.civicEdits++;
  }

  /** Per-node service coverage; cached, and dropped whenever roads, services or funding change. */
  get coverage(): Coverage {
    if (!this.coverageCache) this.coverageCache = computeCoverage(this);
    return this.coverageCache;
  }

  serviceCoverageNear(x: number, z: number, kind: ServiceKind): number {
    return coverageNear(this, this.coverage, x, z, kind);
  }

  /** Effectiveness (0..1.25) of a department at its current funding. */
  fundingEff(dept: Dept): number {
    return fundingEffect(fundingPct(this.state.economy, dept) / 100);
  }

  avgTax(zone: 'R' | 'C' | 'I'): number {
    return (this.taxRate(zone, 0) + this.taxRate(zone, 1) + this.taxRate(zone, 2)) / 3;
  }

  // ---------------------------------------------------------------- derived caches

  /** Is a policy in force across the city? */
  policy(id: PolicyId): boolean {
    return this.state.policies.includes(id);
  }

  /** District policies (M21): which districts have each policy, rebuilt when districts change. */
  private districtPolicyCache: Map<string, Set<number>> | null = null;

  /** Is a policy in force at (x, z): across the city, or in the district there (M21)? */
  policyAt(id: PolicyId, x: number, z: number): boolean {
    if (this.state.policies.includes(id)) return true;
    const by = this.districtPolicies().get(id);
    return !!by && by.has(districtAt(this.state.districtCells, x, z));
  }

  /** Is a policy in force anywhere (the city or any district)? */
  policyAnywhere(id: PolicyId): boolean {
    return this.state.policies.includes(id) || this.districtPolicies().has(id);
  }

  /** Policy → districts where it's in force. */
  districtPolicies(): Map<string, Set<number>> {
    if (!this.districtPolicyCache) {
      const m = new Map<string, Set<number>>();
      for (const d of this.state.districts.values())
        for (const p of d.policies) {
          const set = m.get(p) ?? new Set<number>();
          set.add(d.id);
          m.set(p, set);
        }
      this.districtPolicyCache = m;
    }
    return this.districtPolicyCache;
  }

  private districtsDirty = true;

  /** Districts were painted, named or given policies (M21): tell the client, re-read policies. */
  districtsChanged(): void {
    this.districtsDirty = true;
    this.districtPolicyCache = null;
  }

  private beachDirty = false;
  /** The beach as it was last told to the page (`waterHour` asks whether it looks any different). */
  beachTold: Uint8Array | null = null;
  /** Times the sand has changed in this sim, so what is worked out from it can be kept until it does. */
  beachEdits = 0;
  /** The same for the roads. */
  roadEdits = 0;
  /** And for the civic buildings (with the roads and the funding they work by). */
  civicEdits = 0;

  private parkDirty = false;
  /** The theme park changed: tell the client; and where its field did, look at the lots round it again. */
  parkChanged(field = false): void {
    this.parkDirty = true;
    const box = field && this.state.park ? parkBox(this.state.park, 40) : null;
    if (box) this.net.revalidate(box);
  }

  /** The beach was painted or taken up (City Life): tell the client. */
  beachChanged(painted = true): void {
    this.beachDirty = true;
    if (painted) this.beachEdits++;
  }

  /** Which of City Life's lands the city stands on, if either. */
  get land(): LandKind | undefined {
    return this.terrain.gen.params.land?.kind;
  }

  /** A building on the terms of the land the city stands on (`LAND_TERMS`): what it costs, opens at and gives. */
  defHere(def: CivicDef): CivicDef {
    return defOn(this.land, def);
  }

  /** Is something that unlocks at `population` available? (Unlocks keep once reached.) */
  isUnlocked(population: number): boolean {
    return this.state.unlockAll || this.reached(population);
  }

  /** A quick match's growth (M43): spawning, moving in, building speed and how much at once; 1 otherwise. */
  growthPace(): number {
    return this.state.options.match?.growth ?? 1;
  }

  /**
   * Has the city itself grown this big (sandbox counts)? Zone densities go by this: the unlock-all
   * cheat opens up things to build, not how tall the city grows.
   */
  reached(population: number): boolean {
    const s = this.state;
    // A quick match's short path (M43): unlocks and taller buildings at a share of their population.
    const m = s.options.match;
    const need = m ? Math.ceil(population * m.unlock) : population;
    return s.options.sandbox || Math.max(s.progress.peak, s.totals.population) >= need;
  }

  /** Roads nothing can drive along right now: damaged by a disaster, or under flood water. */
  blockedSegments(): Set<number> {
    if (!this.blockedCache) {
      const out = floodedSegments(this);
      for (const id of this.state.roadDamage.keys()) out.add(id);
      this.blockedCache = out;
    }
    return this.blockedCache;
  }

  private blockedCache: Set<number> | null = null;
  private disastersDirty = true;
  /** The forces changed (M34): units, training or bonds; the next frame carries the roster. */
  private warDirty = true;
  /**
   * The battle in the city (M35), as it runs: derived from `state.war.battle` (its input and the
   * steps played), rebuilt after a load; and the frame it showed last.
   */
  battleRun: Battle | null = null;
  battleFrame: BattleFrame | null = null;

  warChanged(): void {
    this.warDirty = true;
    this.warStatsAt = -1;
  }

  /** The forces' figures for the page, worked out at most once a tick (frames ask 20 times a second). */
  private warStatsAt = -1;
  private warStatsCache: WarSummary | null = null;

  private warStats(): WarSummary | null {
    if (!this.state.war) return null;
    const key = this.state.tick * 1_000_003 + this.log.length;
    if (this.warStatsAt !== key) {
      this.warStatsCache = warSummary(this, (c) => extractionPerDay(this, c));
      this.warStatsAt = key;
    }
    return this.warStatsCache;
  }

  /** Roads were damaged, repaired, flooded or drained: routing and everything built on it changes. */
  roadsBlockedChanged(): void {
    this.costEdits++;
    this.blockedCache = null;
    this.graphCache = null;
    this.railGraphCache = null;
    this.tramGraphCache = null;
    this.servicesChanged();
    this.peakCache = null;
    this.transitChanged();
    this.disastersDirty = true;
  }

  /** Disasters started, ended or left a crater: resend them to the client. */
  disastersChanged(): void {
    this.disastersDirty = true;
  }

  /** Flood levels moved: recompute which roads are under water, and reroute if that changed. */
  floodChanged(): void {
    const prev = this.blockedCache;
    this.blockedCache = null;
    const now = this.blockedSegments();
    if (!prev || prev.size !== now.size || [...now].some((id) => !prev.has(id))) this.roadsBlockedChanged();
    this.disastersDirty = true;
  }

  /** A civic building only looks another way: nothing it does for the city has changed (a dig's next piece). */
  civicLooks(id: number): void {
    this.dirtyCivics.add(id);
  }

  /** A civic building went offline or came back (disaster damage, floods, repairs). */
  civicStatusChanged(id: number): void {
    this.servicesChanged();
    this.transitChanged();
    this.dirtyCivics.add(id);
  }

  /** Road surface height (bridge deck or ground) at arc length `s` of a segment. */
  roadHeightAt(segId: number, s: number, x: number, z: number): number {
    const g = Math.max(0, this.terrain.heightAt(x, z));
    const d = this.deck(segId);
    return d ? Math.max(g, deckAt(d, s)) : g;
  }

  graph(): RoadGraph {
    if (!this.graphCache) {
      this.graphCache = new RoadGraph(this.net, this.blockedSegments(), 'road', this.state.highway.connect);
      this.highwayComponent = this.graphCache.componentOfNode(this.state.highway.connect);
    }
    return this.graphCache;
  }

  private fullGraphCache: RoadGraph | null = null;
  private fullHighwayComponent = -1;
  private railGraphCache: RoadGraph | null = null;

  /** The railways (M20): their own graph, which trains route on. */
  railGraph(): RoadGraph {
    if (!this.railGraphCache) this.railGraphCache = new RoadGraph(this.net, this.blockedSegments(), 'rail');
    return this.railGraphCache;
  }

  private tramGraphCache: RoadGraph | null = null;

  /** The roads with tram track (M20), which trams route on. */
  tramGraph(): RoadGraph {
    if (!this.tramGraphCache) this.tramGraphCache = new RoadGraph(this.net, this.blockedSegments(), 'tram');
    return this.tramGraphCache;
  }

  /**
   * The network as built, ignoring temporary closures (damaged or flooded roads): whether a place is
   * linked to the highway at all. Routing uses `graph()`, which leaves closed roads out.
   */
  fullGraph(): RoadGraph {
    if (!this.blockedSegments().size) {
      const g = this.graph();
      this.fullHighwayComponent = this.highwayComponent;
      return g;
    }
    if (!this.fullGraphCache) {
      this.fullGraphCache = new RoadGraph(this.net, undefined, 'road', this.state.highway.connect);
      this.fullHighwayComponent = this.fullGraphCache.componentOfNode(this.state.highway.connect);
    }
    return this.fullGraphCache;
  }

  private islandCache: RoadIsland[] | null = null;

  /** Roads that can't reach the highway (P1), largest first; derived, so neither saved nor hashed. */
  roadIslands(): RoadIsland[] {
    return (this.islandCache ??= roadIslands(
      this.net,
      this.fullGraph(),
      this.state.highway.connect,
      this.ferryJoins(),
    ));
  }

  private joinCache: ReadonlyMap<number, FerryJoin> | null = null;

  /** The stretches of road only a ferry joins to the highway (City Life), by their part of the whole network. */
  private ferryJoins(): ReadonlyMap<number, FerryJoin> {
    return (this.joinCache ??= ferryJoins(this, this.fullGraph(), this.fullHighwayComponent));
  }

  /** The part of the road network a road is in, as built: the highway's, or one that boats join to it, or -1. */
  private partOf(segId: number): number {
    const seg = this.state.net.segments.get(segId);
    // Railways aren't roads: nothing drives onto them from the highway (M20).
    if (!seg || isRail(seg.type)) return -1;
    const part = this.fullGraph().componentOfNode(seg.a);
    return part === this.fullHighwayComponent || this.ferryJoins().has(part) ? part : -1;
  }

  /** Does a road reach the highway, by road or over the water by ferry (City Life)? */
  isSegmentConnected(segId: number): boolean {
    return this.partOf(segId) >= 0;
  }

  /** The boats a road's stretch is joined to the highway by, when nothing else joins it, or null. */
  ferryOnly(segId: number): FerryJoin | null {
    return this.ferryJoins().get(this.partOf(segId)) ?? null;
  }

  /** How it stands with those boats now (null for a road that needs none). */
  boatsTo(segId: number): BoatState | null {
    const part = this.partOf(segId);
    return this.ferryJoins().has(part) ? boatState(this, this.ferryJoins(), part) : null;
  }

  /**
   * May more of a zone's buildings, or people, come to a road? Always, where cars can drive; over the water, as
   * the boats have room. Worked out once a stretch: good for the pass that asks, not to be kept.
   */
  boatGate(): (segId: number, zone: number) => boolean {
    const joins = this.ferryJoins();
    if (!joins.size) return () => true;
    const known = new Map<number, BoatState>();
    return (segId, zone) => {
      const part = this.partOf(segId);
      if (!joins.has(part)) return true;
      let state = known.get(part);
      if (!state) known.set(part, (state = boatState(this, joins, part)));
      return roomFor(zone, state);
    };
  }

  isBuildingConnected(b: Building): boolean {
    const block = this.state.net.blocks.get(b.block);
    if (!block || !this.isSegmentConnected(block.seg)) return false;
    // Heavy industry's lorries can't go by boat (City Life).
    const join = b.zone === ZONE_I ? this.ferryOnly(block.seg) : null;
    return !join || boatsWillDo(b, join);
  }

  /** The stretches of road that only boats join to the highway: each one's roads, in id order. */
  ferryStretches(): { part: number; segs: number[]; join: FerryJoin }[] {
    const joins = this.ferryJoins();
    if (!joins.size) return [];
    const g = this.fullGraph();
    const segs = new Map<number, number[]>();
    for (const [id, seg] of this.state.net.segments) {
      const part = ROAD_TYPES[seg.type].access ? g.componentOfNode(seg.a) : -1;
      if (!joins.has(part)) continue;
      const list = segs.get(part);
      if (list) list.push(id);
      else segs.set(part, [id]);
    }
    return [...segs]
      .map(([part, list]) => ({ part, segs: list.sort((a, b) => a - b), join: joins.get(part)! }))
      .sort((a, b) => a.segs[0]! - b.segs[0]!);
  }

  /** One road of each, and how it stands with the boats, for the page. */
  private ferryJoinedRoads(): TransitData['joined'] {
    return this.ferryStretches().map(({ part, segs }) => ({
      seg: segs[0]!,
      ...boatState(this, this.ferryJoins(), part),
    }));
  }

  /** Who and what goes by a ferry line because there is no road over (City Life), and the room for them; or null. */
  private crossingOf(l: BusLine): TransitData['lines'][number]['crossing'] {
    if (l.mode !== 'ferry') return null;
    const joins = this.ferryJoins();
    let only = false;
    for (const j of joins.values()) only ||= l.stops.some((id) => j.piers.includes(id));
    if (!only) return null;
    const [people, vans] = this.state.transit.crossing?.get(l.depot) ?? [0, 0];
    return { people, vans, room: ferryRoom(l) };
  }

  highwayConnectedBlocks(): number {
    let n = 0;
    for (const b of this.state.net.blocks.values()) if (this.isSegmentConnected(b.seg)) n++;
    return n;
  }

  blockOrder(): number[] {
    if (!this.blockOrderCache) this.blockOrderCache = [...this.state.net.blocks.keys()].sort((a, b) => a - b);
    return this.blockOrderCache;
  }

  private deepCache: { edits: number; deep: boolean } | null = null;
  /** Is any water on this map deep enough for ships? */
  hasDeepWater(): boolean {
    if (this.deepCache?.edits !== this.terrainEdits)
      this.deepCache = {
        edits: this.terrainEdits,
        deep: this.terrain.heights.some((h) => h <= BERTH_DEPTH),
      };
    return this.deepCache.deep;
  }

  waterDist(): Float32Array {
    if (!this.waterDistCache) this.waterDistCache = waterDistance(this);
    return this.waterDistCache;
  }

  /** `putBack`: by an undo or a redo, which leaves the stops where it put them. */
  markNetworkChanged(putBack = false): void {
    this.roadEdits++;
    this.costEdits++;
    this.graphCache = null;
    this.fullGraphCache = null;
    this.islandCache = null;
    this.railGraphCache = null;
    this.tramGraphCache = null;
    this.blockedCache = null;
    this.disastersDirty = true;
    highStreetNow(this);
    // A damaged road that was bulldozed or rebuilt is no longer damaged.
    for (const id of [...this.state.roadDamage.keys()])
      if (!this.state.net.segments.has(id)) this.state.roadDamage.delete(id);
    this.servicesChanged();
    this.peakCache = null;
    this.transitChanged();
    relocateStops(this, putBack);
    this.blockOrderCache = null;
    // Civic buildings re-attach to whatever road now runs past their front.
    for (const c of this.state.civics.values()) {
      const acc = findAccess(this, c, !lifeForbids(this));
      const changed = (acc?.seg ?? -1) !== (c.access?.seg ?? -1);
      c.access = acc;
      if (changed) this.dirtyCivics.add(c.id);
    }
  }

  // ---------------------------------------------------------------- civic buildings

  private indexCivic(c: Civic): void {
    const r = civicRect(c);
    const rad = DMath.hypot(r.hw, r.hd);
    this.civHash.insert(c.id, { minX: c.x - rad, minZ: c.z - rad, maxX: c.x + rad, maxZ: c.z + rad });
  }

  private civicBlocks(rect: ORect): boolean {
    for (const id of this.civHash.queryPoint(rect.x, rect.z, 8)) {
      const c = this.state.civics.get(id);
      if (c && rectsOverlap(rect, civicRect(c, 0.3))) return true;
    }
    return !!this.state.park && parkUnder(this.state.park, rect);
  }

  addCivic(c: Civic): void {
    this.state.civics.set(c.id, c);
    this.servicesChanged();
    this.transitChanged();
    this.indexCivic(c);
    this.dirtyCivics.add(c.id);
    const r = civicRect(c);
    const pad = DMath.hypot(r.hw, r.hd) + 40;
    this.net.revalidate({ minX: c.x - pad, minZ: c.z - pad, maxX: c.x + pad, maxZ: c.z + pad });
    this.events.push({ kind: 'civicBuilt', id: c.id });
  }

  /** A civic building moved (M14): re-index it and recheck the lots at both ends of the move. */
  relocateCivic(
    c: Civic,
    to: { x: number; z: number; angle: number; side: 1 | -1; y: number; access: Civic['access'] },
  ): void {
    const box = (k: Civic) => {
      const r = civicRect(k);
      const pad = DMath.hypot(r.hw, r.hd) + 40;
      return { minX: k.x - pad, minZ: k.z - pad, maxX: k.x + pad, maxZ: k.z + pad };
    };
    const from = box(c);
    Object.assign(c, to);
    this.indexCivic(c);
    this.servicesChanged();
    this.transitChanged();
    this.dirtyCivics.add(c.id);
    this.net.revalidate(from);
    this.net.revalidate(box(c));
    this.events.push({ kind: 'civicMoved', id: c.id });
  }

  removeCivic(id: number): void {
    const c = this.state.civics.get(id);
    if (!c) return;
    this.leavesWith(id);
    // The atom bomb's plant halves its fuel, its silo loses the bomb (M40).
    atomCivicRemoved(this, c);
    this.state.civics.delete(id);
    this.servicesChanged();
    this.transitChanged();
    this.civHash.remove(id);
    this.dirtyCivics.delete(id);
    this.removedCivics.add(id);
    this.vehiclesDirty = true;
    const r = civicRect(c);
    const pad = DMath.hypot(r.hw, r.hd) + 40;
    this.net.revalidate({ minX: c.x - pad, minZ: c.z - pad, maxX: c.x + pad, maxZ: c.z + pad });
    this.events.push({ kind: 'civicRemoved', id });
  }

  /** What goes with a civic building: its vehicles, and a military base's units and training (M34). */
  private leavesWith(id: number): void {
    for (const v of [...this.state.vehicles.values()]) if (v.home === id) this.state.vehicles.delete(v.id);
    baseRemoved(this, id);
  }

  /** Roads whose snow changed since the last frame (M22). */
  private snowDirty = new Set<number>();

  roadSnowChanged(id: number): void {
    this.snowDirty.add(id);
    this.costEdits++;
  }

  markVehiclesDirty(): void {
    this.vehiclesDirty = true;
  }

  /** Where a zoned building meets the road. */
  buildingAccess(b: Building): { seg: number; s: number } | null {
    return accessOf(this, b);
  }

  // ---------------------------------------------------------------- buildings

  private indexBuilding(b: Building): void {
    const r = footprint(b);
    const rad = DMath.hypot(r.hw, r.hd);
    this.bldHash.insert(b.id, { minX: b.x - rad, minZ: b.z - rad, maxX: b.x + rad, maxZ: b.z + rad });
  }

  markBuildingDirty(id: number): void {
    this.dirtyBuildings.add(id);
    const b = this.state.buildings.get(id);
    if (b) this.indexBuilding(b);
  }

  /** Re-seat the buildings on a segment's blocks after its cell geometry changed. */
  relocateBuildingsOn(segId: number): void {
    const seg = this.state.net.segments.get(segId);
    if (!seg) return;
    const ids = new Set<number>();
    for (const bid of [seg.left, seg.right]) {
      const bl = bid ? this.state.net.blocks.get(bid) : undefined;
      if (bl) for (const x of bl.bld) if (x) ids.add(x);
    }
    for (const id of [...ids].sort((a, b) => a - b)) {
      const b = this.state.buildings.get(id);
      if (b) this.buildingMoved(id, b.block, b.col);
    }
  }

  private buildingMoved(id: number, block: number, col: number): void {
    const b = this.state.buildings.get(id);
    if (!b) return;
    b.block = block;
    b.col = col;
    placeOnLot(this, b);
    this.markBuildingDirty(id);
  }

  removeBuilding(id: number): void {
    const b = this.state.buildings.get(id);
    if (!b) return;
    setLotCells(this, b, 0);
    this.net.clearBuildingCells(id);
    this.state.buildings.delete(id);
    this.bldHash.remove(id);
    this.dirtyBuildings.delete(id);
    this.removedBuildings.add(id);
    this.events.push({ kind: 'demolished', id });
  }

  // ---------------------------------------------------------------- commands

  dispatch(cmd: Command, by = 0): CommandResult {
    this.actor = by;
    // Another player's command in a shared city (F7): checked here as the room checks it, so an old
    // or altered room can't hand every game something that throws, hangs or damages the city.
    if (this.shared && by) {
      const checked = checkCommand(cmd);
      if ('problem' in checked) return fail(checked.problem);
      cmd = checked.cmd;
    }
    // A shared city's rules (M31): what this player may do, whose work it is, what it costs.
    if (this.shared && by && this.rules) {
      const dry = this.apply(cmd, true);
      if (!dry.ok) return dry;
      this.syncRng();
      const why = this.hostSays(cmd, by, dry.cost);
      if (why) return fail(why);
    }
    const scope = this.state.economy.bankrupt ? null : this.undoScope(cmd);
    if (scope) {
      // A command that will be refused changes nothing: skip the undo snapshot, which costs
      // milliseconds in a big city (scripted players try many spots before one fits).
      const dry = this.apply(cmd, true);
      if (!dry.ok) return dry;
      this.syncRng();
    }
    if (this.shared && cmd.type !== 'undo' && cmd.type !== 'redo') this.keepIds();
    const pre = scope ? capture(this.state, scope) : null;
    const out = scope?.containers.includes('segments') && !lifeForbids(this) ? underway(this) : null;
    const result = this.apply(cmd, false);
    // (A district is numbered apart from all that's built: on this list it would be some road's or building's.)
    if (result.ok && by && this.shared && cmd.type !== 'createDistrict')
      for (const id of result.created ?? []) this.state.builtBy.set(id, by);
    // (Whose the things were that this took away goes with the edit: put back another day, they're theirs again.)
    if (result.ok && pre && this.shared) this.forgetBuilders();
    if (result.ok) {
      this.log.push({
        tick: this.state.tick,
        cmd: JSON.parse(JSON.stringify(cmd)) as Command,
        ...(by ? { by } : {}),
      });
      if (pre) this.record(cmd, pre);
      // (Once the edit is kept: where they drive now is no part of what an undo puts back.)
      if (out) driveOnAsBuilt(this, out);
    }
    return result;
  }

  /**
   * Why the host's rules turn a command away, or null. Doing something again is doing it: a redo is held to them
   * as the command itself is (taking back what one did while one might is always allowed).
   */
  private hostSays(cmd: Command, by: number, cost: number): string | null {
    const again = cmd.type === 'redo' ? this.historyOf(by).redo.at(-1) : undefined;
    for (const c of [cmd, ...(again?.did ?? [])]) {
      const why = simRefusal(this.rules, by, c, {
        builder: (id) => this.state.builtBy.get(id),
        within: (id) => {
          const { park } = this.state;
          return c.type === 'removeRide' && gateOf(park)?.id === id ? [...park!.things.keys()] : [id];
        },
        road: (seg) => this.state.net.segments.get(seg)?.type,
        movesRules: () => {
          if (c.type !== 'paintDistrict') return false;
          if (!again) return movesDistrictRules(this, c.district, c.area);
          const ruled = ruledDistricts(this);
          return again.changes.some(
            (ch) => ch.c === 'districtCells' && (ruled.has(ch.a as number) || ruled.has(ch.b as number)),
          );
        },
        cost,
      });
      if (why) return why;
    }
    return null;
  }

  /**
   * What a friend has undone and may yet do again keeps its ids: given to somebody else's kiosk meanwhile, a ride's
   * were two things' once it was back, whoever built one was on record as the builder of both, and might clear the other.
   */
  private keepIds(): void {
    for (const [player, h] of this.histories)
      if (player !== this.actor)
        for (const { ids = 0 } of h.redo) if (ids > this.state.nextId) this.state.nextId = ids;
  }

  /** Who made what is gone again needn't be known: in a shared city the list only ever grew. */
  private forgetBuilders(): void {
    const s = this.state;
    for (const id of s.builtBy.keys())
      if (
        !s.net.segments.has(id) &&
        !s.net.nodes.has(id) &&
        !s.civics.has(id) &&
        !s.transit.stops.has(id) &&
        !s.park?.things.has(id)
      )
        s.builtBy.delete(id);
  }

  /** Dry run: validity and cost without changing any state. */
  preview(cmd: Command, by = 0): CommandResult {
    this.actor = by;
    const r = this.apply(cmd, true);
    // (Said here too: a page shows what it takes to be done, and a guest saw the host's school go and come back.)
    const why = r.ok && this.shared && by ? this.hostSays(cmd, by, r.cost) : null;
    return why ? fail(why) : r;
  }

  private apply(cmd: Command, dryRun: boolean): CommandResult {
    if (this.state.economy.bankrupt && cmd.type !== 'cheat') return fail('The city is bankrupt');
    // The map editor's city (M24) takes only the editor's own commands.
    if (this.state.options.editor && !EDITOR_COMMANDS.has(cmd.type)) return fail('Not in the map editor');
    switch (cmd.type) {
      case 'cheat': {
        if (this.shared) return fail('Cheats are off in a shared city');
        if (cmd.cheat === 'unlockAll') {
          if (!dryRun) this.state.unlockAll = true;
          return ok(0);
        }
        if (cmd.cheat === 'ignite') {
          const b = this.state.buildings.get(cmd.id);
          if (!b || (b.state !== BState.Active && b.state !== BState.Abandoned))
            return fail('Nothing to burn');
          if (b.fire > 0) return fail('Already on fire');
          if (!dryRun) ignite(this, b);
          return ok(0);
        }
        if (cmd.cheat === 'weather') {
          if (!this.testMode) return fail('Test mode only');
          if (!WEATHER_KINDS.includes(cmd.kind)) return fail('Unknown weather');
          if (!dryRun) setSpell(this, cmd.kind, cmd.strength, cmd.hours);
          return ok(0);
        }
        if (cmd.cheat === 'removeRailLink') {
          if (!this.testMode) return fail('Test mode only');
          const r = this.state.railway;
          if (!r) return fail('No rail link');
          if (this.net.segmentsAt(r.connect).length > 1) return fail('Track is joined to it');
          if (!dryRun) {
            this.net.removeSegment(r.segment);
            this.net.removeNodeIfOrphan(r.outside);
            this.net.removeNodeIfOrphan(r.connect);
            this.state.railway = null;
            this.markNetworkChanged();
          }
          return ok(0);
        }
        if (cmd.cheat === 'dig') {
          if (!this.testMode) return fail('Test mode only');
          return digCheat(this, cmd, dryRun);
        }
        if (cmd.cheat === 'researchPoints') {
          if (!this.testMode) return fail('Test mode only');
          return researchPointsCheat(this, cmd.points, dryRun);
        }
        if (cmd.cheat === 'research') {
          if (!this.testMode) return fail('Test mode only');
          return researchCheat(this, cmd.tiers, dryRun);
        }
        if (cmd.cheat === 'spyIn') {
          if (!this.testMode) return fail('Test mode only');
          return spyInCheat(this, cmd.neighbour, cmd.op, cmd.target, dryRun);
        }
        if (cmd.cheat === 'rivalTech') {
          if (!this.testMode) return fail('Test mode only');
          return rivalTechCheat(this, cmd.neighbour, cmd.tech, dryRun);
        }
        if (cmd.cheat === 'offer') {
          if (!this.testMode) return fail('Test mode only');
          return offerCheat(this, cmd.neighbour, cmd.offer, dryRun);
        }
        if (cmd.cheat === 'finishStages') {
          if (!this.testMode) return fail('Test mode only');
          const c = this.state.civics.get(cmd.civic);
          if (!c?.build) return fail('That isn’t being built');
          if (dryRun) return ok(0);
          delete c.build;
          this.civicStatusChanged(c.id);
          this.events.push({ kind: 'projectDone', id: c.id });
          return ok(0);
        }
        if (cmd.cheat === 'superReady') {
          if (!this.testMode) return fail('Test mode only');
          const r = superReadyCheat(this, dryRun);
          if (r.ok && !dryRun) superBuildingsReady(this);
          return r;
        }
        if (cmd.cheat === 'unshield') {
          if (!this.testMode) return fail('Test mode only');
          if (!this.state.war) return fail('War is off in this city');
          if (!dryRun) this.state.war.unshielded = true;
          return ok(0);
        }
        if (cmd.cheat === 'fall') {
          if (!this.testMode) return fail('Test mode only');
          return fallCheat(this, cmd.neighbour, dryRun);
        }
        if (cmd.cheat === 'proposal') {
          if (!this.testMode) return fail('Test mode only');
          return proposalCheat(this, cmd.neighbour, cmd.terms, dryRun);
        }
        if (cmd.cheat === 'rival') {
          if (!this.testMode) return fail('Test mode only');
          const n = this.state.region.neighbours.find((x) => x.id === cmd.neighbour);
          if (!n?.rival) return fail('No such rival');
          if (![cmd.forces, cmd.defences].every((v) => Number.isFinite(v) && v >= 0))
            return fail('Invalid numbers');
          if (!dryRun) {
            n.rival.forces = cmd.forces;
            n.rival.defences = cmd.defences;
          }
          return ok(0);
        }
        if (cmd.cheat === 'raidIn') {
          if (!this.testMode) return fail('Test mode only');
          const w = this.state.war;
          if (!w) return fail('War is off in this city');
          if (w.battle || w.incoming?.length) return fail('A raid is already on its way');
          if (w.atom?.inbound) return fail('An atom bomb is on its way');
          const n = this.state.region.neighbours.find(
            (x) => !!x.rival && !x.player && (cmd.neighbour === undefined || x.id === cmd.neighbour),
          );
          if (!n) return fail('No rival neighbour');
          if (!Number.isFinite(cmd.hours) || cmd.hours < 0) return fail('Invalid hours');
          if (!dryRun) {
            const rng = new Rng(w.rng);
            const raid = planRaid(this, n, n.rival!, rng, Math.max(1, Math.round(cmd.hours)), !!cmd.seat);
            w.rng = rng.getState();
            // M37: a force of the test's own choosing (the heaviest battle, measured).
            if (cmd.units?.length) {
              raid.units = cmd.units
                .filter((k) => UNIT.has(k))
                .slice(0, 24)
                .map((kind) => ({ kind, hp: 1 }));
              // Its warning (already given) counts the force it brings now.
              for (const e of this.events)
                if (e.kind === 'raidWarning' && e.id === raid.id && e.info) e.info.units = raid.units.length;
            }
            if (cmd.hours === 0) {
              w.incoming = w.incoming!.filter((r) => r !== raid);
              if (!w.incoming.length) delete w.incoming;
              startHomeBattle(this, raid);
            }
          }
          return ok(0);
        }
        if (cmd.cheat === 'atom') {
          if (!this.testMode) return fail('Test mode only');
          return atomCheat(this, cmd.stage, cmd.to, dryRun);
        }
        if (cmd.cheat === 'bombIn') {
          if (!this.testMode) return fail('Test mode only');
          return bombInCheat(this, cmd.hours, cmd.from, dryRun);
        }
        if (cmd.cheat === 'rivalBomb') {
          if (!this.testMode) return fail('Test mode only');
          return rivalBombCheat(this, cmd.neighbour, cmd.stage, cmd.hours, dryRun);
        }
        if (cmd.cheat === 'festival') {
          if (!this.testMode) return fail('Test mode only');
          return festivalCheat(this, cmd.festival, cmd.size, dryRun);
        }
        if (cmd.cheat === 'electionIn') {
          if (!this.testMode) return fail('Test mode only');
          if (!electionsOn(this)) return fail('This city has no elections');
          if (!dryRun) this.state.election.nextMonth = dateOf(this.state.tick).totalMonths + cmd.months;
          return ok(0);
        }
        if (!Number.isFinite(cmd.amount)) return fail('Invalid amount');
        if (!dryRun) this.earn(cmd.amount, 'cheats');
        return ok(0);
      }
      case 'placeBuilding': {
        // A player's own model for it (M46): the building is the same; only its look is theirs.
        if (cmd.look !== undefined && !takesLook(cmd.def)) return fail(NO_LOOK);
        const r = placeCivic(this, cmd.def, cmd.x, cmd.z, cmd.angle, cmd.side, dryRun);
        if (r.ok && !dryRun && cmd.look) {
          const c = this.state.civics.get(r.created?.[0] ?? -1);
          if (c) c.look = cmd.look;
        }
        return r;
      }
      case 'setLook': {
        const c = this.state.civics.get(cmd.civic);
        if (!c) return fail('No such building');
        if (!takesLook(c.def)) return fail(NO_LOOK);
        if (!dryRun) {
          if (cmd.look) c.look = cmd.look;
          else delete c.look;
          this.dirtyCivics.add(c.id);
        }
        return ok(0);
      }
      case 'zooPen':
        return setZooPen(this, cmd, dryRun);
      case 'digOn':
        return digOn(this, cmd.civic, dryRun);
      case 'digBrush':
        return digBrush(this, cmd, dryRun);
      case 'homeDo':
        return homeDo(this, cmd, dryRun);
      case 'homePut':
        return homePut(this, cmd, dryRun);
      case 'homeSell':
        return homeSell(this, cmd, dryRun);
      case 'ringBell':
        return ringBell(this, cmd.civic, this.actor, dryRun);
      case 'slideDown':
        return slideDown(this, cmd.civic, this.actor, !!cmd.foot, dryRun);
      case 'highStreet':
        return setHighStreet(this, cmd, dryRun);
      case 'renameCity': {
        // A weekly challenge's run is replayed for everyone to watch (M44): nothing typed goes in it.
        if (challengeDef(this)) return fail(NO_NAMES);
        const name = cmd.name.trim().slice(0, 40);
        if (!name) return fail('Name cannot be empty');
        if (!dryRun) this.state.cityName = name;
        return ok(0);
      }
      case 'buildRoad': {
        // A weekly challenge's twists (M44): road types it forbids, and a small map.
        const no = scenarioForbids(this, { road: cmd.road, at: cmd.points });
        return no ? fail(no) : buildRoad(this, cmd.road, cmd.points, dryRun, cmd.oneway);
      }
      case 'setOneWay':
        return setOneWay(this, cmd.seg, cmd.dir, dryRun);
      case 'setTram':
        return setTram(this, cmd.seg, cmd.on, dryRun);
      case 'roundabout':
        return placeRoundabout(this, { node: cmd.node, x: cmd.at?.x, z: cmd.at?.z }, cmd.radius, dryRun);
      case 'removeRoundabout':
        return removeRoundabout(this, cmd.node, dryRun);
      case 'bulldoze':
        return bulldoze(this, cmd.target, dryRun);
      case 'upgradeRoad': {
        const no = scenarioForbids(this, { road: cmd.road });
        return no ? fail(no) : upgradeRoad(this, cmd.seg, cmd.road, dryRun);
      }
      case 'placeStop': {
        const no = scenarioForbids(this, { busStop: !cmd.tram, at: [{ x: cmd.x, z: cmd.z }] });
        return no ? fail(no) : placeStop(this, cmd.x, cmd.z, dryRun, !!cmd.tram);
      }
      case 'zone': {
        const no =
          cmd.zone === 'none'
            ? null
            : scenarioForbids(this, {
                zone: cmd.zone,
                ...(cmd.area.kind === 'brush' ? { at: cmd.area.points } : {}),
              });
        return no ? fail(no) : zone(this, cmd.zone, cmd.area, dryRun);
      }
      case 'undo':
        return this.undoRedo('undo', dryRun);
      case 'redo':
        return this.undoRedo('redo', dryRun);
      case 'setTax': {
        const capped = scenarioForbids(this, { tax: cmd.rate });
        if (capped) return fail(capped);
        // After a lost election the council blocks tax rises for a year (M17).
        const until = councilUntil(this);
        if (until) {
          const t = this.state.economy.taxes[cmd.zone];
          const rising = cmd.wealth === 'all' ? t.some((r) => cmd.rate > r) : cmd.rate > t[cmd.wealth]!;
          if (rising)
            return {
              ok: false,
              reason: `The council blocks tax rises until ${until}, after the lost election`,
            };
        }
        return setTax(this, cmd.zone, cmd.wealth, cmd.rate, dryRun);
      }
      case 'setFunding':
        if (cmd.dept === 'defence' && !this.state.war)
          return fail('Defence funding is for a city with war on');
        return setFunding(this, cmd.dept, cmd.pct, dryRun);
      case 'takeLoan': {
        const no = scenarioForbids(this, { loan: true });
        if (no) return fail(no);
        const until = councilUntil(this);
        if (until)
          return {
            ok: false,
            reason: `The council blocks new loans until ${until}, after the lost election`,
          };
        return takeLoan(this, cmd.amount, dryRun);
      }
      case 'promise':
        return setPromise(this, cmd.promise, cmd.on, dryRun);
      case 'repayLoan':
        return repayLoan(this, cmd.id, dryRun);
      case 'disaster': {
        const r = startDisaster(this, cmd.kind, cmd.at, { size: cmd.size, heading: cmd.heading }, dryRun);
        if (r.ok && !dryRun) this.disastersDirty = true;
        return r;
      }
      case 'layBread':
        return layBread(this, cmd.at, dryRun);
      case 'lightsOut':
        return lightsOut(this, cmd.on, dryRun);
      case 'setPolicy': {
        const def = POLICY.get(cmd.id);
        if (!def) return fail('No such policy');
        if (def.scope === 'district')
          return fail(`${def.name} is for districts: set it in a district's panel`);
        if (cmd.on && !this.isUnlocked(def.unlockPopulation))
          return fail(`Unlocks at ${formatInt(def.unlockPopulation)} residents`);
        if (!dryRun) {
          const set = new Set(this.state.policies);
          if (cmd.on) set.add(cmd.id);
          else set.delete(cmd.id);
          this.state.policies = [...set].sort();
          if (cmd.id === 'freeTransit') this.transitChanged();
        }
        return ok(0);
      }
      case 'addModule':
        return addModule(this, cmd.civic, cmd.module, dryRun);
      // War (M34).
      case 'trainUnit':
        return trainUnit(this, cmd.base, cmd.kind, dryRun);
      case 'sendForce':
        return sendForce(
          this,
          cmd.units,
          cmd.to,
          cmd.route,
          cmd.target,
          cmd.stance,
          !!cmd.breakPact,
          dryRun,
          !!cmd.gate,
        );
      case 'recallForce':
        return recallForce(this, cmd.expedition, dryRun);
      case 'battleReport':
        return battleReport(this, cmd.expedition, cmd.result, dryRun);
      case 'battleSettling':
        return battleSettling(this, cmd.expedition, cmd.on, dryRun, cmd.force);
      case 'helpSend':
        return sendHelp(this, cmd.units, cmd.to, cmd.battle, cmd.route, dryRun);
      case 'helpEnd':
        return helpEnd(this, cmd.expedition, cmd.result, dryRun);
      case 'battleResolve':
        return resolveBattle(
          this,
          cmd.input,
          cmd.mode,
          dryRun,
          cmd.replay,
          cmd.from,
          !!cmd.away,
          !!cmd.super,
          !!cmd.asFought,
        );
      case 'battleLive':
        return battleLive(this, cmd.id, cmd.allow, cmd.orders, !!cmd.abort, dryRun);
      case 'cancelTraining':
        return cancelTraining(this, cmd.order, dryRun);
      case 'disbandUnit':
        return disbandUnit(this, cmd.unit, dryRun);
      case 'issueBond':
        return issueBond(this, cmd.amount, dryRun);
      case 'declareWar':
        return declareWar(this, cmd.neighbour, cmd.scale, cmd.reason, !!cmd.breakPact, dryRun);
      case 'propose':
        return propose(this, cmd.neighbour, cmd.terms, cmd.counters, dryRun);
      case 'answerProposal':
        return answerProposal(this, cmd.proposal, cmd.accept, dryRun);
      case 'withdrawProposal':
        return withdrawProposal(this, cmd.proposal, dryRun);
      case 'endPact':
        return endPact(this, cmd.pact, !!cmd.breakPact, dryRun);
      case 'buyBack':
        return buyBack(this, cmd.pact, dryRun);
      case 'setNeutral':
        return setNeutral(this, cmd.on, dryRun);
      case 'queueResearch':
        return queueResearch(this, cmd.key, dryRun);
      case 'unqueueResearch':
        return unqueueResearch(this, cmd.key, dryRun);
      case 'startTrial':
        return startTrial(this, cmd.ground, cmd.kind, dryRun);
      case 'stopTrial':
        return stopTrial(this, cmd.ground, dryRun);
      case 'setDome':
        return setDome(this, cmd.mode, dryRun);
      case 'useBlackout':
        return useBlackout(this, cmd.neighbour, !!cmd.breakPact, dryRun);
      case 'spyMission':
        return spyMission(this, cmd.neighbour, cmd.op, cmd.target, cmd.branch, !!cmd.breakPact, dryRun);
      case 'spySettling':
        return spySettling(this, cmd.mission, cmd.on, dryRun);
      case 'missionResult':
        return missionResult(this, cmd.mission, cmd.outcome, dryRun, {
          ...(cmd.stole !== undefined ? { stole: cmd.stole } : {}),
          ...(cmd.dossier !== undefined ? { dossier: cmd.dossier } : {}),
          ...(typeof cmd.reason === 'string' ? { reason: cmd.reason } : {}),
        });
      case 'opResolve':
        return opResolve(
          this,
          {
            from: cmd.from,
            id: cmd.id,
            op: cmd.op,
            outcome: cmd.outcome,
            ...(cmd.target !== undefined ? { target: cmd.target } : {}),
            late: cmd.late,
          },
          dryRun,
        );
      case 'warClock':
        return warClock(this, cmd.cap, dryRun, !!cmd.left);
      case 'endMatch': {
        if (!this.state.options.match) return fail('This city isn’t in a quick match');
        if (!dryRun) delete this.state.options.match;
        return ok(0);
      }
      case 'friendWar':
        return friendWar(this, cmd, dryRun);
      case 'friendTreaty':
        return friendTreaty(this, cmd, dryRun);
      case 'friendPacts':
        return friendPacts(this, cmd, dryRun);
      case 'friendFallout':
        return friendFallout(this, cmd.from, cmd.total, cmd.base, dryRun);
      case 'friendWinter':
        return friendWinter(this, cmd.id, dryRun);
      case 'atomFirst':
        return atomFirst(this, dryRun);
      case 'buyStake':
        return buyStake(this, cmd.neighbour, cmd.share, dryRun);
      case 'sellStake':
        return sellStake(this, cmd.neighbour, dryRun);
      case 'lendAlly':
        return lendAlly(this, cmd.neighbour, cmd.amount, dryRun);
      case 'fundAlly':
        return fundAlly(this, cmd.neighbour, cmd.perMonth, dryRun);
      case 'setArmsDeal':
        return setArmsDeal(this, cmd.neighbour, cmd.crates, dryRun);
      case 'sellUnit':
        return sellUnit(this, cmd.unit, cmd.neighbour, dryRun);
      case 'setSanction':
        return setSanction(this, cmd.neighbour, cmd.on, dryRun);
      case 'answerOffer':
        return answerOffer(this, cmd.offer, cmd.accept, dryRun);
      case 'buildBomb':
        return buildBomb(this, dryRun);
      case 'cancelBomb':
        return cancelBomb(this, dryRun);
      case 'launchBomb':
        return launchBomb(this, cmd.to, dryRun);
      case 'cancelLaunch':
        return cancelLaunch(this, dryRun);
      case 'cleanFallout':
        return cleanFallout(this, cmd.x, cmd.z, dryRun);
      case 'repayBond':
        return repayBond(this, cmd.id, dryRun);
      // City Life.
      case 'setFestival':
        return setFestival(this, cmd.festival, cmd.size, cmd.at, dryRun);
      case 'setClub':
        return setClub(this, cmd.size, dryRun);
      case 'paintBeach': {
        const no = cmd.on ? (lifeForbids(this) ?? scenarioForbids(this, { at: cmd.area.points })) : null;
        return no ? fail(no) : paintBeach(this, cmd.on, cmd.area, dryRun);
      }
      // The theme park.
      case 'buildPark':
        return buildPark(this, { x: cmd.x, z: cmd.z }, dryRun);
      case 'placeRide':
        return placeRide(this, cmd, dryRun);
      case 'moveRide':
        return moveRide(this, cmd, dryRun);
      case 'removeRide':
        return removeRide(this, cmd.id, dryRun);
      case 'paintPark':
        return paintPark(this, cmd.on, cmd.squares, dryRun);
      case 'paintPath':
        return paintPath(this, cmd.on, cmd.squares, dryRun);
      case 'setPark':
        return setPark(this, cmd, dryRun);
      case 'setCoaster':
        return setCoaster(this, cmd, dryRun);
      case 'createDistrict':
        // (In a weekly challenge, districts are named by number: M44.)
        return createDistrict(
          this,
          challengeDef(this) ? `District ${this.state.districts.size + 1}` : cmd.name,
          dryRun,
        );
      case 'paintDistrict':
        return paintDistrict(this, cmd.district, cmd.area, dryRun);
      case 'terraform':
        return terraform(this, cmd.mode, cmd.points, cmd.radius, cmd.level, dryRun);
      case 'buildRailLink':
        return buildRailLink(this, cmd.z, dryRun);
      case 'editMap':
        return editMap(this, cmd.brush, cmd.points, cmd.radius, cmd.strength ?? 1, cmd.level, dryRun);
      case 'setMapEntry':
        return setMapEntry(this, cmd.entry, cmd.z, dryRun);
      case 'setMapInfo':
        return setMapInfo(this, cmd.name, cmd.climate, dryRun);
      case 'renameDistrict':
        return challengeDef(this) ? fail(NO_NAMES) : renameDistrict(this, cmd.district, cmd.name, dryRun);
      case 'removeDistrict':
        return removeDistrict(this, cmd.district, dryRun);
      case 'setDistrictPolicy':
        return setDistrictPolicy(this, cmd.district, cmd.policy, cmd.on, dryRun);
      case 'setPaint':
        return setPaint(this, cmd.paint, cmd.district, dryRun);
      case 'setDress':
        return setDress(this, cmd.dress, cmd.district, dryRun);
      case 'moveBuilding':
        return moveCivic(this, cmd.id, cmd.x, cmd.z, cmd.angle, cmd.side, dryRun);
      case 'setDisasters':
        if (!dryRun) {
          this.state.options = { ...this.state.options, disasters: cmd.on };
          // (A flood already on its way is called off too: nobody loses a home with disasters off.)
          if (!cmd.on) {
            delete this.state.weather.flash;
            calledOff(this);
          }
        }
        return ok(0);
      case 'setWalk': {
        // (A run on the board is replayed by pages that never heard of this.)
        if (challengeRunning(this)) return fail('This week’s challenge keeps “Step inside” as it began');
        if (dryRun) return ok(0);
        const { walk: _was, ...options } = this.state.options;
        // (Kept only where it says no, as when a city is founded.)
        this.state.options = cmd.on ? options : { ...options, walk: false };
        return ok(0);
      }
      case 'regionUpdate': {
        const parted = dryRun ? [] : applyRegionUpdate(this, cmd.update);
        // (The page says whose deals ended with them.)
        return ok(0, parted.length ? { info: { parted } } : {});
      }
      case 'contributeProject':
        return contributeProject(this, cmd, dryRun);
      case 'settleGift':
        return settleGift(this, cmd.gift, cmd.counted, dryRun);
      case 'giftsBack':
        return giftsBack(this, dryRun);
      case 'setDeal': {
        const r = setDeal(this, cmd.neighbour, cmd.resource, cmd.direction, cmd.amount, !dryRun);
        return r.ok ? ok(0) : fail(r.reason);
      }
      case 'setWeather': {
        const w = this.state.weather;
        if (cmd.intensity !== undefined && ![0, 1, 2, 3].includes(cmd.intensity))
          return fail('Unknown weather intensity');
        if (this.state.scenario?.status === 'playing') return fail('A scenario sets its own weather');
        if (!dryRun) {
          if (cmd.seasons !== undefined) w.seasons = cmd.seasons;
          if (cmd.intensity !== undefined) {
            w.intensity = cmd.intensity;
            // A change of heart takes effect with the next spell, or now if the weather is off.
            if (cmd.intensity === 0) {
              w.until = this.state.tick;
              delete w.flash;
            }
          }
        }
        return ok(0);
      }
      case 'setElections':
        if (this.state.scenario?.status === 'playing') return fail('A scenario sets its own elections');
        return setElections(this, cmd.on, dryRun);
      case 'startScenario':
        return startScenario(this, cmd.id, dryRun);
      default: {
        const never: never = cmd;
        return fail(`Unknown command ${(never as { type: string }).type}`);
      }
    }
  }

  // ---------------------------------------------------------------- undo and redo (M14)

  /**
   * Each player's last actions, for undo, and those taken back, for redo (M14; per player since
   * M29). Not saved with the city: a shared city carries them in its room snapshots
   * (`historyState`). Undo takes back only the player's own newest action, and only while nothing
   * since has changed what it touched (`applyEdit` checks), so every machine agrees. DECISIONS.
   */
  private readonly histories = new Map<number, PlayerHistory>();
  /** The player this machine shows (undo labels in the frame stats). Not part of the city. */
  viewer = 0;
  /** Who issued the command being applied (0 in single player). */
  private actor = 0;
  /** What each player may do in a shared city (M31; not saved: room snapshots carry it). */
  rules: SharedRules | null = null;
  /**
   * A city shared in a room (M29): cheats are refused, since a test-mode machine could otherwise
   * give one player's city money the others don't have. Set by whoever runs the sim, on every machine.
   */
  shared = false;

  historyOf(player: number): PlayerHistory {
    let h = this.histories.get(player);
    if (!h) this.histories.set(player, (h = { undo: [], redo: [] }));
    return h;
  }

  /** The viewer's history (single player: the only one). */
  get history(): PlayerHistory {
    return this.historyOf(this.viewer);
  }

  /** Every player's undo history, for a room snapshot (plain JSON). */
  historyState(): [number, PlayerHistory][] {
    return [...this.histories]
      .sort((a, b) => a[0] - b[0])
      .map(([p, h]) => [p, JSON.parse(JSON.stringify(h))]);
  }

  setHistoryState(list: [number, PlayerHistory][]): void {
    this.histories.clear();
    for (const [p, h] of list) this.histories.set(p, JSON.parse(JSON.stringify(h)) as PlayerHistory);
  }

  /**
   * The city stops being shared (F9): this copy is single player again. The player's own recent
   * edits stay undoable as single player's; the other players' histories and the room's rules go.
   */
  leaveShared(): void {
    const mine = this.historyOf(this.viewer);
    this.setHistoryState(mine.undo.length || mine.redo.length ? [[0, mine]] : []);
    this.viewer = 0;
    this.rules = null;
    this.shared = false;
  }

  /** What an undoable command may change; null for commands that aren't undone. */
  private undoScope(cmd: Command): Scope | null {
    switch (cmd.type) {
      case 'zone':
        return ZONING_SCOPE;
      case 'terraform':
        return TERRAIN_SCOPE;
      case 'editMap':
        return EDITOR_SCOPE;
      case 'setMapEntry':
        return MAP_SET_SCOPE;
      case 'setMapInfo':
        return cmd.climate ? MAP_SET_SCOPE : null;
      case 'createDistrict':
      case 'paintDistrict':
      case 'renameDistrict':
      case 'removeDistrict':
      case 'setDistrictPolicy':
      case 'setPaint':
      case 'setDress':
        return DISTRICT_SCOPE;
      case 'paintBeach':
        return BEACH_SCOPE;
      case 'buildPark':
      case 'placeRide':
      case 'moveRide':
      case 'removeRide':
      case 'paintPark':
      case 'setCoaster':
        return PARK_SCOPE;
      case 'paintPath':
        return PATH_SCOPE;
      case 'buildRoad':
      case 'setOneWay':
      case 'setTram':
      case 'roundabout':
      case 'removeRoundabout':
      case 'bulldoze':
      case 'placeStop':
      case 'upgradeRoad':
      case 'placeBuilding':
      case 'addModule':
      case 'moveBuilding':
      case 'buildRailLink':
      case 'setLook':
      case 'zooPen':
      case 'digOn':
      case 'highStreet':
        return FULL_SCOPE;
      default:
        return null;
    }
  }

  private undoLabel(cmd: Command): string {
    switch (cmd.type) {
      case 'buildRoad':
        return 'road';
      case 'zone':
        return cmd.zone === 'none' ? 'dezoning' : 'zoning';
      case 'terraform':
        return TERRAFORM_LABEL[cmd.mode];
      case 'buildRailLink':
        return 'regional rail link';
      case 'editMap':
        return (MAP_BRUSHES.find((b) => b.id === cmd.brush)?.name ?? 'brush').toLowerCase();
      case 'setMapEntry':
        return cmd.entry === 'rail' ? 'railway entry' : 'highway entry';
      case 'setMapInfo':
        return 'climate';
      case 'bulldoze':
        return 'bulldozing';
      case 'placeStop':
        return cmd.tram ? 'tram stop' : 'bus stop';
      case 'setTram':
        return 'tram track';
      case 'createDistrict':
        return 'new district';
      case 'paintDistrict':
        return cmd.district ? 'district painting' : 'district erasing';
      case 'paintBeach':
        return cmd.on ? 'beach' : 'taking up the beach';
      case 'buildPark':
        return 'theme park';
      case 'placeRide':
        return cmd.kind === 'coaster' ? 'coaster' : PARK_THING.get(cmd.kind)!.name.toLowerCase();
      case 'moveRide':
        return 'move';
      case 'removeRide':
        return 'taking a ride away';
      case 'paintPark':
        return cmd.on ? 'bigger park' : 'smaller park';
      case 'paintPath':
        return cmd.on ? 'path' : 'taking up a path';
      case 'setCoaster':
        return 'coaster change';
      case 'renameDistrict':
        return 'district name';
      case 'removeDistrict':
        return 'district removal';
      case 'setDistrictPolicy':
        return 'district policy';
      case 'setPaint':
        return 'paint';
      case 'setDress':
        return 'dressing up';
      case 'upgradeRoad':
        return 'road change';
      case 'setOneWay':
        return 'one-way change';
      case 'roundabout':
      case 'removeRoundabout':
        return 'roundabout';
      case 'placeBuilding':
        return (CIVIC.get(cmd.def)?.name ?? 'building').toLowerCase();
      case 'addModule':
        return (MODULE.get(cmd.module)?.name ?? 'add-on').toLowerCase();
      case 'moveBuilding':
        return 'move';
      case 'setLook':
        return 'look';
      case 'zooPen':
        return cmd.animal ? 'new animal' : 'new name';
      case 'digOn':
        return 'digging';
      case 'highStreet':
        return 'High Street';
      default:
        return cmd.type;
    }
  }

  /** Keep the difference a command made, as the newest undo step (a zoning stroke is one step). */
  private record(cmd: Command, pre: ReturnType<typeof capture>): void {
    this.syncRng();
    const d = diff(pre, capture(this.state, pre.scope));
    if (!d.changes.length && !d.treasury) return;
    const h = this.historyOf(this.actor);
    const top = h.undo[h.undo.length - 1];
    const stroke =
      cmd.type === 'zone' ||
      cmd.type === 'setTram' ||
      cmd.type === 'paintDistrict' ||
      cmd.type === 'paintBeach' ||
      cmd.type === 'paintPark' ||
      cmd.type === 'paintPath' ||
      cmd.type === 'terraform' ||
      cmd.type === 'editMap'
        ? cmd.stroke
        : undefined;
    const did = this.shared ? bare(cmd) : null;
    if (stroke !== undefined && top?.stroke === stroke) {
      merge(top, d, !!lifeForbids(this));
      const said = JSON.stringify(did);
      if (did && !top.did?.some((c) => JSON.stringify(c) === said)) (top.did ??= []).push(did);
    } else {
      h.undo.push({
        label: this.undoLabel(cmd),
        tick: this.state.tick,
        ...d,
        ...(stroke !== undefined ? { stroke } : {}),
        ...(this.state.park && pre.scope.arrays.includes('parkPaths')
          ? { park: gateSpot(this.state.park) }
          : {}),
        ...(did ? { did: [did] } : {}),
      });
      if (h.undo.length > HISTORY_LIMIT) h.undo.shift();
    }
    this.builtFrom(h.undo[h.undo.length - 1]!, 'a');
    h.redo = [];
  }

  /**
   * This edit has just been done (`side` a) or undone (b): what is built from here on is new to it, as it is to every
   * edit whose ids are given back. What it has put on the ground is new to the other players' edits, by name where the
   * id is an old one: a road or a building brought back, a road made wider, a building moved.
   */
  private builtFrom(edit: Edit, side: 'a' | 'b'): void {
    const { nextId } = this.state;
    edit.since = nextId;
    delete edit.back;
    const comes = (ch: Change) =>
      ch.f === undefined
        ? (ch.c === 'segments' || ch.c === 'civics') && ch[side] !== null
        : (ch.c === 'segments' && ch.f === 'type') ||
          (ch.c === 'civics' && (ch.f === 'x' || ch.f === 'z' || ch.f === 'angle'));
    const ids = edit.changes.filter(comes).map((ch) => ch.id!);
    for (const [player, h] of this.histories)
      for (const e of [...h.undo, ...h.redo]) {
        if (e.since === undefined) continue;
        if (e.since > nextId) e.since = nextId;
        const old = player === this.actor ? [] : ids.filter((id) => id < e.since!);
        if (old.length) e.back = [...new Set([...(e.back ?? []), ...old])];
      }
  }

  private undoRedo(dir: 'undo' | 'redo', dryRun: boolean): CommandResult {
    const h = this.historyOf(this.actor);
    const from = dir === 'undo' ? h.undo : h.redo;
    const edit = from[from.length - 1];
    if (!edit) return fail(dir === 'undo' ? 'Nothing to undo' : 'Nothing to redo');
    const back = this.paidSince(edit, dir);
    const cost = (dir === 'undo' ? edit.treasury : -edit.treasury) - back;
    // Doing it again costs what it costs, and needs the money as the first time did. (An undo only takes back what
    // the action gave, however little is left: a mistake can be put right in a city in debt.)
    const { treasury, options } = this.state;
    if (dir === 'redo' && cost > 0 && cost > treasury && !options.sandbox && !lifeForbids(this))
      return fail(`Can't redo the ${edit.label}: not enough money`, { info: { label: edit.label } });
    if (dryRun) return ok(cost, { info: { label: edit.label } });
    // The race's buildings, and a base keeping a superweapon, can't be undone away (the bulldozer's rule), and
    // nothing comes back on top of what a friend has built since.
    const held =
      atomUndoRefusal(this, edit, dir) ?? (lifeForbids(this) ? null : groundTaken(this, edit, dir));
    if (held) return fail(`Can't ${dir} the ${edit.label}: ${held}`, { info: { label: edit.label } });
    this.syncRng();
    const out = lifeForbids(this) ? null : underway(this);
    const ids = this.state.nextId;
    const r = applyEdit(this.state, edit, dir, !!lifeForbids(this));
    if (!r.ok) return fail(`Can't ${dir} the ${edit.label}: ${r.reason}`, { info: { label: edit.label } });
    from.pop();
    (dir === 'undo' ? h.redo : h.undo).push(edit);
    if (this.shared && dir === 'undo') edit.ids = ids;
    if (back) this.earn(back, dir === 'undo' ? 'projects' : 'refunds');
    // The undo of a bulldozing done again takes back what it paid this time.
    if (back && dir === 'redo') {
      edit.treasury += back;
      edit.ledger.refunds = (edit.ledger.refunds ?? 0) + back;
    }
    // A building taken away by an undone placement (or a redone bulldozing) leaves as a bulldozed one does: the
    // edit knows nothing of the trucks it has sent out since, or of the units a base has trained.
    if (!lifeForbids(this))
      for (const id of r.touched.ids.civics ?? [])
        if (!this.state.civics.has(id)) {
          this.leavesWith(id);
          this.vehiclesDirty = true;
        }
    this.afterEdit(r.touched);
    this.builtFrom(edit, dir === 'undo' ? 'b' : 'a');
    if (out) driveOnAsBuilt(this, out);
    return ok(cost, { info: { label: edit.label } });
  }

  /**
   * What the city has put into the buildings this undo or redo takes away since the edit was made (a big project's
   * later stages, M17: the edit knows only of the first), and what of it comes back: all of it when a placement is
   * undone, as its price does, and the bulldozer's share when a bulldozing is done again. (Less than nothing for one
   * bulldozed finished, taken back to before it was placed and redone as a site: it was paid for as finished, and
   * going round again and again made money.)
   */
  private paidSince(edit: Edit, dir: 'undo' | 'redo'): number {
    let back = 0;
    if (lifeForbids(this)) return back;
    for (const ch of edit.changes) {
      const [was, next] = dir === 'undo' ? [ch.a, ch.b] : [ch.b, ch.a];
      if (ch.c !== 'civics' || ch.f !== undefined || next !== null || typeof was !== 'string') continue;
      const c = this.state.civics.get(ch.id!);
      // (The atom bomb's two buildings pay nothing back, M40.)
      if (!c || civicDef(c).refundShare === 0) continue;
      const then = (JSON.parse(was) as Civic).cost;
      if (dir === 'redo') back += civicRefund(c) - civicRefund({ ...c, cost: then });
      else if (c.cost > then) back += c.cost - then;
    }
    return back;
  }

  /**
   * Every one of these buildings that burns is on the list of fires: on no list it would burn for ever, with no
   * engine sent to it. (Not in a challenge from before City Life while it is played: its run is recorded without.)
   */
  private listFires(ids: Iterable<number>): void {
    if (lifeForbids(this)) return;
    const { burning, buildings } = this.state;
    const more = [...ids].filter((id) => (buildings.get(id)?.fire ?? 0) > 0 && !burning.includes(id));
    if (more.length) this.state.burning = [...burning, ...more].sort((a, b) => a - b);
  }

  /** Re-index and tell the client about everything an undo or redo changed. */
  private afterEdit(t: Touched): void {
    if (t.values.has('rng')) for (const s of RNG_STREAMS) this.rng[s] = new Rng(this.state.rng[s]);
    const net = this.net;
    if (t.ids.nodes || t.ids.segments || t.ids.blocks) {
      net.rebuildDerived();
      const kinds = [
        ['nodes', this.state.net.nodes],
        ['segments', this.state.net.segments],
        ['blocks', this.state.net.blocks],
      ] as const;
      for (const [k, map] of kinds)
        for (const id of t.ids[k] ?? []) {
          if (map.has(id)) {
            net.dirty[k].add(id);
            net.removed[k].delete(id);
          } else {
            net.dirty[k].delete(id);
            net.removed[k].add(id);
          }
        }
      this.markNetworkChanged(true);
      this.deckCache.clear();
    }
    // Units and training (M34) came back or went with their base.
    if (t.ids.units || t.ids.orders) this.warChanged();
    // One brought back alight is among the burning again: it left the list a tick after it was bulldozed.
    this.listFires(t.ids.buildings ?? []);
    for (const id of t.ids.buildings ?? []) {
      if (this.state.buildings.has(id)) {
        this.removedBuildings.delete(id);
        this.markBuildingDirty(id);
      } else {
        this.bldHash.remove(id);
        this.dirtyBuildings.delete(id);
        this.removedBuildings.add(id);
      }
    }
    for (const id of t.ids.civics ?? []) {
      const c = this.state.civics.get(id);
      if (c) {
        this.indexCivic(c);
        this.removedCivics.delete(id);
        this.dirtyCivics.add(id);
      } else {
        this.civHash.remove(id);
        this.dirtyCivics.delete(id);
        this.removedCivics.add(id);
      }
    }
    if (t.ids.civics || t.ids.stops || t.ids.segments) {
      this.servicesChanged();
      this.transitChanged();
    }
    if (t.ids.vehicles || t.ids.incidents) this.vehiclesDirty = true;
    // How many each building has out is how many there are: an engine that came home between a move's undo and its
    // redo was counted out for good, and the station had one fewer to send.
    if ((t.ids.vehicles || t.ids.civics) && !lifeForbids(this)) {
      const out = new Map<number, number>();
      for (const v of this.state.vehicles.values()) out.set(v.home, (out.get(v.home) ?? 0) + 1);
      for (const c of this.state.civics.values()) c.out = out.get(c.id) ?? 0;
    }
    if (t.ids.traffic) this.trafficDirty = true;
    const ground = t.arrays.terrainDelta;
    if (ground?.length) {
      // What has been built there since stands on the ground as it is now, not in it or above it. (What the edit
      // knew of has come back as it was, its height with it.)
      const since = lifeForbids(this) ? [] : this.standingOn(samplesBox(ground), t);
      for (const i of ground) {
        this.terrain.heights[i] = this.terrain.base[i]! + this.state.terrainDelta[i]!;
        this.markTerrainDirty(i);
      }
      for (const settle of since) settle();
      this.waterDistCache = null;
      this.deckCache.clear();
      if (ferryPiers(this).length) this.transitChanged();
      if (this.state.beach) this.beachChanged(false);
      if (this.state.park) parkSettles(this);
    }
    for (const i of t.arrays.trees ?? []) this.markTreesDirty(i);
    if (t.ids.districts || t.arrays.districtCells?.length || t.values.has('paint') || t.values.has('dress'))
      this.districtsChanged();
    if (t.arrays.beach?.length) this.beachChanged();
    if (t.ids.rides || t.arrays.parkLand?.length || t.arrays.parkPaths?.length)
      this.parkChanged(!!t.arrays.parkLand?.length);
    this.flagCache.clear();
  }

  // ---------------------------------------------------------------- time

  /** The commute matching round under way, if one is (it runs over four ticks). */
  private matchRound: MatchRound | null = null;

  /**
   * Who works, shops and travels at a building, for what the page shows and a promise is measured by: while a
   * round is under way everybody is being placed again from none, and in the middle of it every home stood jobless
   * and every shop empty. (Not for the town's own systems, which run between rounds.)
   */
  readonly figures = (b: Building): RoundFigures =>
    (b.state === BState.Active ? this.matchRound?.before.get(b.id) : undefined) ?? b;

  /** A building as the page is told of it, with those figures. */
  shown(b: Building): Building {
    const at = this.figures(b);
    return at === b ? b : { ...b, ...at };
  }

  /** Commute matching, a quarter of the origins per tick over `MATCH_SLICES` ticks. */
  private matchSlice(i: number): void {
    if (i === 0) {
      this.finishMatching();
      this.matchRound = new MatchRound(this);
    }
    const r = this.matchRound;
    if (!r) return;
    if (i >= MATCH_SLICES - 1) this.finishMatching();
    else r.step(Math.ceil(r.size / MATCH_SLICES));
  }

  /** Complete any matching round under way (before a save, so a loaded city carries on the same). */
  finishMatching(): void {
    // (Over even if it fails: a round kept would fail again at every one after it, and at every save.)
    try {
      this.matchRound?.finish();
    } finally {
      this.matchRound = null;
    }
  }

  /** Optional hook around each system (benchmarks time them); the sim itself never reads a clock. */
  timer: ((name: string, fn: () => void) => void) | null = null;

  step(): void {
    // The map editor's city (M24) is a map, not a town: time doesn't pass in it.
    if (this.state.options.editor) return;
    const s = this.state;
    s.tick++;
    const t = s.tick;
    if (s.economy.bankrupt) {
      scenarioBankrupt(this);
      if (this.testMode) checkInvariants(this);
      return;
    }
    const run = this.timer ?? ((_name: string, fn: () => void) => fn());
    if (isMonthStart(t))
      run('month', () => {
        closeMonth(this, dateOf(t).totalMonths - 1);
        recordMonth(s.chronicle, monthFigures(this));
        projectsMonth(this);
        projectEvents(this);
        // The stadium's season (City Life), after its match day is called.
        festivalsMonth(this);
        electionsMonth(this);
        regionMonth(this);
        // Computer neighbours arm (M34), only where war is on.
        if (s.war) {
          // The war economy (M38): last month's aid becomes this month's lift, before neighbours arm.
          warEconomyMonth(this);
          rivalsMonth(this);
          // Diplomacy (M36): tribute counted, computer neighbours' proposals and declarations.
          diplomacyMonth(this);
          // Intelligence (M37): computer neighbours' tech, and their spies.
          intelMonth(this);
          // The race for the atom bomb (M40): on Hard, a computer neighbour may begin (dice of its own).
          rivalBombMonth(this);
        }
        scenarioMonth(this);
        this.forgetBuilders();
        for (const c of s.civics.values()) {
          c.lastDay = c.processedToday;
          c.processedToday = 0;
          rollCollectionDay(c);
        }
      });
    run('vehicles', () => stepVehicles(this));
    run('incidents', () => incidentsTick(this));
    run('disasters', () => disastersTick(this));
    // Raids on their way and a battle in the city (M35): warnings, arrivals, the battle's steps.
    if (s.war?.incoming) run('raids', () => raidsTick(this));
    if (s.war?.battle) run('battle', () => battleTick(this));
    // The atom bomb (M40): a warning, the landing and the blast's slices, or a flight that ends.
    if (s.war?.atom) run('atom', () => atomTick(this));
    // Forces away (M35): arrivals and homecomings on the minute, as the war room counts them down.
    if (s.war?.expeditions) run('expeditions', () => expeditionsTick(this));
    if (t % GROWTH.passInterval === 0) run('growth', () => growthPass(this));
    // Hourly systems, spread over the hour in their usual order (HOURLY_AT).
    const minute = t % TICKS_PER_HOUR;
    const hour = Math.floor(t / TICKS_PER_HOUR);
    switch (minute) {
      case HOURLY_AT.utilities:
        run('weather', () => {
          weatherHour(this);
          dispatchPloughs(this);
        });
        run('disastersHour', () => disastersHour(this));
        run('utilities', () => {
          updateUtilities(this);
          utilityConsequences(this);
        });
        break;
      case HOURLY_AT.coverageCache:
        // After a change to roads or services, rebuild the coverage cache on a quiet tick rather
        // than inside the coverage pass (it's a pure function of the city, so when doesn't matter).
        if (!this.coverageCache) run('coverageCache', () => this.coverage);
        break;
      case HOURLY_AT.coverage:
        run('coverage', () => applyServiceLoads(this, this.coverage));
        break;
      case HOURLY_AT.coverage + 1:
        run('coverage2', () => applyCoverageFields(this, this.coverage));
        break;
      case HOURLY_AT.health:
        run('health', () => healthHour(this));
        run('flags', () => this.refreshFlags());
        break;
      case HOURLY_AT.garbage:
        run('garbage', () => {
          garbageHour(this);
          dispatchGarbage(this);
          garbageDealsHour(this);
        });
        break;
      case HOURLY_AT.pollution:
        if (hour % 3 === 0) run('pollution', () => updateGroundPollution(this, 3));
        break;
      case HOURLY_AT.pollution + 1:
        if (hour % 3 === 0) {
          run('air', () => {
            updateAirPollution(this, 3);
            decayCrime(this, 3);
          });
          // Fallout (M40), only once there is some (or a stream of it coming in from a neighbour).
          if (s.fallout || (s.war && falloutDue(this))) run('fallout', () => updateFallout(this));
        }
        break;
      case HOURLY_AT.matcher:
      case HOURLY_AT.matcher + 1:
      case HOURLY_AT.matcher + 2:
      case HOURLY_AT.matcher + 3:
        if (hour % 2 === 0) run('matcher', () => this.matchSlice(minute - HOURLY_AT.matcher));
        break;
      case HOURLY_AT.happiness:
        run('happiness', () => updateHappiness(this));
        break;
      case HOURLY_AT.lifecycle:
        run('incidentsHour', () => incidentsHour(this));
        run('lifecycle', () => lifecycle(this));
        break;
      case HOURLY_AT.economy:
        run('totals', () => {
          s.totals = computeTotals(this);
          updateDemand(this);
        });
        run('economy', () => economyHour(this));
        // War (M34): training, readiness, the stores and war bonds, after the money of the hour.
        if (s.war)
          run('war', () => {
            warHour(this, (c) => extractionPerDay(this, c));
            bondsHour(this);
            // The war economy (M38): allies' loan instalments, aid counted.
            warEconomyHour(this);
            // Raids (M35): the neighbours' decisions; units mend at their bases.
            raidsHour(this);
            mendUnits(this);
            // Diplomacy (M36): wars open, seats of power held, proposals answered.
            diplomacyHour(this);
          });
        // City Life, before the day's visitors are counted: a festival opens or closes, the beach fills.
        if (s.festivals) run('festivals', () => festivalsHour(this));
        if (s.beach || s.shore || ferryPiers(this).length > 1) run('water', () => waterHour(this));
        if (s.park) run('park', () => parkHour(this));
        if (s.zoo || zooPieces(s).length) run('zoo', () => zooHour(this));
        if (digIn(s)) run('dig', () => digHour(this, digIn(s)!));
        run('progress', () => {
          specialisationsHour(this);
          progressHour(this);
        });
        break;
      case HOURLY_AT.landValue:
        if (hour % 3 === 0) run('landValue', () => updateLandValue(this));
        break;
    }
    if (this.testMode) checkInvariants(this);
  }

  advance(ticks: number): void {
    for (let i = 0; i < ticks; i++) this.step();
  }

  /** Re-run a command log from a fresh sim: apply each entry at its tick. */
  static replay(opts: Partial<GameOptions>, log: CommandLogEntry[], untilTick: number): Sim {
    const sim = Sim.create(opts);
    let i = 0;
    for (;;) {
      while (i < log.length && log[i]!.tick === sim.tick) {
        const e = log[i++]!;
        sim.dispatch(e.cmd, e.by ?? 0);
      }
      if (sim.tick >= untilTick) break;
      sim.step();
    }
    return sim;
  }

  // ---------------------------------------------------------------- persistence

  private syncRng(): void {
    for (const s of RNG_STREAMS) this.state.rng[s] = this.rng[s].getState();
  }

  /** Copy the live random streams into the state (before hashing or serialising it). */
  syncRngState(): void {
    this.syncRng();
  }

  /**
   * The city as a save file. Finishes the commute round under way first, so a loaded city carries
   * on the same; in a shared city that would change this machine's future alone, so a copy saved
   * there (`settle: false`) leaves the round be (room snapshots settle every machine at once, M29).
   */
  save(savedAt = '', settle = true): SaveFile {
    if (settle) this.settle();
    else this.syncRng();
    return makeSaveFile(this.state, this.state.totals.population, savedAt);
  }

  /** All that a save does to the city, without the file: what a replay does where the player saved. */
  settle(): void {
    this.finishMatching();
    this.syncRng();
  }

  hash(): string {
    this.syncRng();
    return fnv1a(stateToCanonicalJson(this.state));
  }

  /**
   * The hash a weekly challenge's run is known by: the town, whatever save version keeps it. The number is
   * part of the state, so a new save version alone made every run on the board come to "another city".
   */
  runHash(): string {
    this.syncRng();
    return fnv1a(stateToCanonicalJson({ ...this.state, version: RUN_HASH_VERSION }));
  }

  // ---------------------------------------------------------------- views for the main thread

  /** `shown`: for the page, which wants no figure from the middle of a matching round (`figures`). */
  stats(shown = false): CityStats {
    const t = this.state.totals;
    const d = this.state.demand;
    return {
      tick: this.state.tick,
      treasury: this.state.treasury,
      cityName: this.state.cityName,
      population: t.population,
      randomDisasters: this.state.options.disasters,
      ...(this.state.options.walk === false ? { fromAbove: true as const } : {}),
      undoAvailable: this.history.undo.length > 0,
      redoAvailable: this.history.redo.length > 0,
      undoLabel: this.history.undo[this.history.undo.length - 1]?.label ?? null,
      redoLabel: this.history.redo[this.history.redo.length - 1]?.label ?? null,
      jobs: t.jobs,
      jobsFilled: t.jobsFilled,
      unemployed: t.unemployed,
      workers: t.workers,
      approval: t.approval,
      demand: { R: d.R, C: d.C, I: d.I },
      demandFactors: d.factors,
      buildings: t.buildings,
      abandoned: t.abandoned,
      highwayConnected: t.highwayConnected,
      netMonthly: this.projectedNet(shown),
      loans: this.state.economy.loans.length,
      bankrupt: this.state.economy.bankrupt,
      negativeHours: this.state.economy.negativeHours,
      utilities: this.state.utilityStats,
      unlockAll: this.state.unlockAll || this.state.options.sandbox,
      peak: Math.max(this.state.progress.peak, this.state.totals.population),
      milestone: this.state.progress.milestone,
      achievements: { ...this.state.progress.achievements },
      visitors: this.state.tourism.visitors,
      policies: [...this.state.policies],
      civics: this.state.civics.size,
      vehicles: this.state.vehicles.size,
      avgCommute: this.avgCommute(),
      busRiders: [...this.state.transit.riders.values()].reduce((a, b) => a + b, 0),
      eduWorkforce: [t.eduWorkforce[0], t.eduWorkforce[1]],
      election: this.electionSummary(),
      scenario: this.scenarioStats(),
      weather: this.weatherStats(),
      region: regionSummary(this),
      railwayLink: this.state.railway ? { ...this.state.railway } : null,
      railLinkOffered: railLinkOffered(this),
      map: this.state.map
        ? {
            name: this.state.map.name,
            climate: this.state.map.climate,
            highwayZ: this.state.map.highwayZ,
            railZ: this.state.map.railZ,
            editor: !!this.state.options.editor,
          }
        : null,
      war: this.warStats(),
      festivals: festivalsSummary(this),
      park: this.state.park ? { ...this.state.park.now } : null,
      gateCost: gateCost(this.state),
      zoo: this.state.zoo ? { ...this.state.zoo } : null,
      highStreet: this.state.highStreet?.step ?? (highForbids(this) ? null : 0),
    };
  }

  private weatherCache: { key: string; value: WeatherSummary } | null = null;

  /** Season and weather for the client, worked out once a game hour (it walks every road). */
  private weatherStats(): WeatherSummary {
    const w = this.state.weather;
    const key = `${Math.floor(this.state.tick / TICKS_PER_HOUR)}:${w.kind}:${w.until}:${w.intensity}:${w.seasons}:${w.winters?.length ?? 0}:${w.climate}:${w.flash?.at ?? 0}`;
    if (this.weatherCache?.key !== key) this.weatherCache = { key, value: weatherSummary(this) };
    return this.weatherCache.value;
  }

  private scenarioCache: { key: string; value: ScenarioSummary | null } | null = null;

  /** The scenario's goals panel (M18), worked out once a game hour (it walks every home). */
  private scenarioStats(): ScenarioSummary | null {
    const sc = this.state.scenario;
    if (!sc) return null;
    const key = `${Math.floor(this.state.tick / TICKS_PER_HOUR)}:${sc.status}`;
    if (this.scenarioCache?.key !== key) this.scenarioCache = { key, value: scenarioSummary(this) };
    return this.scenarioCache.value;
  }

  /** Where the election stands, for the city panel (M17). */
  private electionSummary(): ElectionSummary | null {
    const e = this.state.election;
    if (e.nextMonth < 0) return null;
    const last = e.results[e.results.length - 1];
    return {
      nextMonth: e.nextMonth,
      monthsToVote: monthsToVote(this),
      campaign: campaignOpen(this),
      promises: e.promises.map((p) => ({ id: p.id, kept: promiseKept(this, p) })),
      projected: projectedShare(this),
      term: termNow(this),
      last: last ? { tick: last.tick, share: last.share, won: last.won, promises: last.promises } : null,
    };
  }

  /** Average door-to-door commute of employed residents, seconds. */
  avgCommute(): number {
    let n = 0;
    let t = 0;
    for (const b of this.state.buildings.values()) {
      if (b.state !== BState.Active) continue;
      const { employed, commute } = this.figures(b);
      if (employed <= 0) continue;
      n += employed;
      t += commute * employed;
    }
    return n ? Math.round(t / n) : 0;
  }

  /** Projected net income per month at current rates (whole dollars). */
  projectedNet(shown = false): number {
    const r = shown ? shownRates(this) : monthlyRates(this);
    return Math.round(Object.values(r).reduce((a, b) => a + b, 0));
  }

  budget(): BudgetReport {
    const e = this.state.economy;
    const rates = shownRates(this);
    return {
      treasury: this.state.treasury,
      bigCity: Math.round(this.bigCityScale() * 100) / 100,
      month: { ...e.month },
      projection: Object.fromEntries(Object.entries(rates).map(([k, v]) => [k, Math.round(v)])),
      history: e.history.map((h) => ({ month: h.month, lines: { ...h.lines }, treasury: h.treasury })),
      taxes: {
        R: [...e.taxes.R] as [number, number, number],
        C: [...e.taxes.C] as [number, number, number],
        I: [...e.taxes.I] as [number, number, number],
      },
      payers: taxPayers(this),
      funding: { ...e.funding },
      loans: e.loans.map((l) => ({
        id: l.id,
        principal: l.principal,
        annualRate: l.annualRate,
        months: l.months,
        payment: Math.round(l.payment),
        balance: Math.ceil(l.balance),
      })),
      negativeHours: e.negativeHours,
      bankrupt: e.bankrupt,
      monthStartTreasury: e.monthStartTreasury,
    };
  }

  private netData(): { nodes: NodeData[]; segments: SegmentData[]; blocks: BlockData[] } {
    const n = this.state.net;
    return {
      nodes: [...n.nodes.values()].map((x) => ({ ...x })),
      segments: [...n.segments.values()].map((x) => ({ ...x })),
      blocks: [...n.blocks.values()].map(blockData),
    };
  }

  snapshot(): Snapshot {
    const d = this.net.dirty;
    const r = this.net.removed;
    for (const set of [
      d.nodes,
      d.segments,
      d.blocks,
      r.nodes,
      r.segments,
      r.blocks,
      this.dirtyBuildings,
      this.removedBuildings,
      this.dirtyCivics,
      this.removedCivics,
    ])
      set.clear();
    this.snowDirty.clear();
    this.vehiclesDirty = false;
    this.trafficDirty = false;
    this.transitDirty = false;
    this.districtsDirty = false;
    this.beachDirty = this.parkDirty = false;
    this.beachTold = beachView(this);
    this.events = [];
    return {
      options: { ...this.state.options },
      terrainParams: this.terrain.gen.params,
      heights: this.terrain.heights.slice(),
      terrainDelta: this.state.terrainDelta.slice(),
      trees: this.state.trees.slice(),
      groundwater: this.terrain.groundwater.slice(),
      ore: this.terrain.ore.slice(),
      oil: this.terrain.oil.slice(),
      stats: this.stats(true),
      net: this.netData(),
      highway: { ...this.state.highway },
      railway: this.state.railway ? { ...this.state.railway } : null,
      buildings: [...this.state.buildings.values()].map((b) => this.buildingData(b)),
      civics: [...this.state.civics.values()].map((c) => this.civicData(c)),
      vehicles: this.vehicleData(),
      traffic: this.trafficData(),
      transit: this.transitData(),
      disasters: this.disasterData(),
      districts: this.districtData(),
      ...(this.state.war ? { forces: this.forceData()! } : {}),
      ...(this.state.beach ? { beach: beachView(this)! } : {}),
      ...(this.state.park ? { park: this.parkData()! } : {}),
    };
  }

  /** The forces for the page (M34), or null with war off. */
  forceData(): ForceData | null {
    return forceData(this);
  }

  /** The theme park for the page, or null without one: a copy of its own, for the page keeps it. */
  parkData(): ParkData | null {
    const { park } = this.state;
    if (!park) return null;
    return {
      things: [...park.things.values()].map((t) => JSON.parse(JSON.stringify(t)) as ParkThing),
      land: park.land.slice(),
      paths: park.paths.slice(),
      ...(presentWaits(this.state) ? { present: true } : {}),
    };
  }

  /** Districts for the client (M21). */
  districtData(): DistrictData {
    return {
      list: [...this.state.districts.values()].map((d) => ({ ...d, policies: [...d.policies] })),
      cells: this.state.districtCells.slice(),
      ...(this.state.paint ? { paint: this.state.paint } : {}),
      ...(this.state.dress ? { dress: this.state.dress } : {}),
    };
  }

  disasterData(): DisasterData {
    const s = this.state;
    const flooded = floodedSegments(this);
    return {
      active: s.disasters.map((d) => (d.visit ? structuredClone(d) : { ...d })),
      damaged: [...s.roadDamage.keys()].sort((a, b) => a - b),
      flooded: [...flooded].sort((a, b) => a - b),
      craters: s.craters.map((c) => ({ ...c })),
      ...(s.silly ? { silly: structuredClone(s.silly) } : {}),
    };
  }

  /** Problem flags shown as icons: see BuildingData.flags. */
  buildingFlags(b: Building): number {
    if (b.state === BState.Rubble) return b.fire > 0 ? 128 : 0;
    let f = this.isBuildingConnected(b) ? 0 : 1;
    if (b.state === BState.Active) {
      if (b.power < 0.99) f |= 2;
      if (b.water < 0.99) f |= 4;
      if (b.sewage < 0.99) f |= 8;
      if (b.garbage >= GARBAGE.visible) f |= 16;
      if (b.closed) f |= 32;
      if (b.polluted > 0.2) f |= 64;
      if (b.zone === ZONE_R && b.pop > 0 && (b.sick * (1 - b.treated)) / b.pop > 0.04) f |= 256;
      if (b.zone !== ZONE_I && fieldAt(this.state.airPollution, b.x, b.z) > 0.35) f |= 512;
    }
    if (b.fire > 0) f |= 128;
    if (b.flooded > 0) f |= 1024;
    return f;
  }

  /** Mark buildings whose problem flags changed so the renderer updates their icons. */
  private refreshFlags(): void {
    for (const b of this.state.buildings.values()) {
      const f = this.buildingFlags(b);
      if (this.flagCache.get(b.id) !== f) {
        this.flagCache.set(b.id, f);
        this.dirtyBuildings.add(b.id);
      }
    }
  }

  civicData(c: Civic): CivicData {
    const d = civicDef(c);
    return {
      id: c.id,
      def: c.def,
      x: c.x,
      z: c.z,
      y: c.y,
      angle: c.angle,
      side: c.side,
      // (A piece of the zoo is reached through its gate.)
      access: !!c.access || (!!d.zoo && d.zoo.part !== 'gate'),
      fill: d.garbage?.storage ? c.stored / d.garbage.storage : 0,
      out: c.out,
      // (What has been done to the mayor's house is what it looks like.)
      variant: c.home ? homeLook(c.home) : c.variant,
      damage: c.damage,
      flooded: c.flooded,
      modules: [...c.modules],
      stage: c.build?.stage,
      ...(c.look ? { look: c.look } : {}),
      ...(d.zoo?.part === 'pen' ? { star: starOf(c) } : {}),
      ...(c.dig ? { dig: { ...c.dig } } : {}),
      ...(c.home ? { home: copyHome(c.home) } : {}),
    };
  }

  private vehicleData(): VehicleData[] {
    return [...this.state.vehicles.values()].map((v) => ({
      id: v.id,
      kind: v.kind,
      phase: v.phase,
      leg: v.leg,
      t: v.t,
      legs: v.legs.map((l) => ({ ...l, v: VEHICLE_SPEED_SCALE * segSpeed(this, l.seg) })),
    }));
  }

  buildingData(b: Building): BuildingData {
    return {
      id: b.id,
      def: b.def,
      zone: b.zone,
      density: b.density,
      wealth: b.wealth,
      level: b.level,
      x: b.x,
      z: b.z,
      y: b.y,
      angle: b.angle,
      side: b.side,
      w: b.w,
      d: b.d,
      state: b.state,
      progress: b.progress,
      variant: b.variant,
      flags: this.buildingFlags(b),
      fire: Math.round(b.fire * 10) / 10,
    };
  }

  /** Changes since the last call, for the main-thread mirror. */
  /**
   * This sim replaces `old` on the same map (a shared city resynced from a snapshot, M30, or settled): mark
   * everything that may differ so the next frame brings the page's mirror up to date without a reload. That
   * is more than how the two differ: the page may not have been shown yet what `old` last changed. A road cut
   * in two in the same twentieth of a second as a friend came in stayed on the map whole, over its halves, for as
   * long as the page was open.
   */
  takeOverFrom(old: Sim): void {
    const s = this.state;
    for (let i = 0; i < s.trees.length; i++) if (s.trees[i] !== old.state.trees[i]) this.dirtyTrees.add(i);
    for (let i = 0; i < s.terrainDelta.length; i++)
      if (s.terrainDelta[i] !== old.state.terrainDelta[i]) this.dirtyTerrain.add(i);
    const d = this.net.dirty;
    const r = this.net.removed;
    const n = s.net;
    for (const id of n.nodes.keys()) d.nodes.add(id);
    for (const id of n.segments.keys()) d.segments.add(id);
    for (const id of n.blocks.keys()) d.blocks.add(id);
    for (const id of old.state.net.nodes.keys()) if (!n.nodes.has(id)) r.nodes.add(id);
    for (const id of old.state.net.segments.keys()) if (!n.segments.has(id)) r.segments.add(id);
    for (const id of old.state.net.blocks.keys()) if (!n.blocks.has(id)) r.blocks.add(id);
    for (const id of s.buildings.keys()) this.dirtyBuildings.add(id);
    for (const id of old.state.buildings.keys()) if (!s.buildings.has(id)) this.removedBuildings.add(id);
    for (const id of s.civics.keys()) this.dirtyCivics.add(id);
    for (const id of old.state.civics.keys()) if (!s.civics.has(id)) this.removedCivics.add(id);
    for (const id of old.net.removed.nodes) if (!n.nodes.has(id)) r.nodes.add(id);
    for (const id of old.net.removed.segments) if (!n.segments.has(id)) r.segments.add(id);
    for (const id of old.net.removed.blocks) if (!n.blocks.has(id)) r.blocks.add(id);
    for (const id of old.removedBuildings) if (!s.buildings.has(id)) this.removedBuildings.add(id);
    for (const id of old.removedCivics) if (!s.civics.has(id)) this.removedCivics.add(id);
    for (const i of old.dirtyTrees) this.dirtyTrees.add(i);
    for (const i of old.dirtyTerrain) this.dirtyTerrain.add(i);
    // (A battle over in `old` is still on, on the page: it is told once that it has ended.)
    if (!s.war?.battle) this.battleFrame ??= old.battleFrame;
    for (const id of n.segments.keys()) this.snowDirty.add(id);
    this.vehiclesDirty = this.trafficDirty = this.transitDirty = true;
    this.districtsDirty = this.disastersDirty = true;
    this.warDirty = this.beachDirty = this.parkDirty = true;
  }

  collectFrame(stats = this.stats(true)): FrameDiff {
    const frame: FrameDiff = { tick: this.state.tick, stats };
    if (this.dirtyTrees.size) {
      const idx = [...this.dirtyTrees].sort((a, b) => a - b);
      frame.trees = { idx, val: idx.map((i) => this.state.trees[i]!) };
      this.dirtyTrees.clear();
    }
    if (this.dirtyTerrain.size) {
      const idx = [...this.dirtyTerrain].sort((a, b) => a - b);
      frame.terrain = {
        idx,
        h: idx.map((i) => this.terrain.heights[i]!),
        d: idx.map((i) => this.state.terrainDelta[i]!),
      };
      this.dirtyTerrain.clear();
    }
    const d = this.net.dirty;
    const r = this.net.removed;
    if (
      d.nodes.size ||
      d.segments.size ||
      d.blocks.size ||
      r.nodes.size ||
      r.segments.size ||
      r.blocks.size
    ) {
      const n = this.state.net;
      const diff: NetDiff = {
        nodes: [...d.nodes]
          .filter((id) => n.nodes.has(id))
          .sort((a, b) => a - b)
          .map((id) => ({ ...n.nodes.get(id)! })),
        segments: [...d.segments]
          .filter((id) => n.segments.has(id))
          .sort((a, b) => a - b)
          .map((id) => ({ ...n.segments.get(id)! })),
        blocks: [...d.blocks]
          .filter((id) => n.blocks.has(id))
          .sort((a, b) => a - b)
          .map((id) => blockData(n.blocks.get(id)!)),
        removedNodes: [...r.nodes].sort((a, b) => a - b),
        removedSegments: [...r.segments].sort((a, b) => a - b),
        removedBlocks: [...r.blocks].sort((a, b) => a - b),
      };
      frame.net = diff;
      for (const s of [d.nodes, d.segments, d.blocks, r.nodes, r.segments, r.blocks]) s.clear();
    }
    if (this.dirtyBuildings.size || this.removedBuildings.size) {
      frame.buildings = {
        upserts: [...this.dirtyBuildings]
          .filter((id) => this.state.buildings.has(id))
          .sort((a, b) => a - b)
          .map((id) => this.buildingData(this.state.buildings.get(id)!)),
        removed: [...this.removedBuildings].sort((a, b) => a - b),
      };
      this.dirtyBuildings.clear();
      this.removedBuildings.clear();
    }
    if (this.dirtyCivics.size || this.removedCivics.size) {
      frame.civics = {
        upserts: [...this.dirtyCivics]
          .filter((id) => this.state.civics.has(id))
          .sort((a, b) => a - b)
          .map((id) => this.civicData(this.state.civics.get(id)!)),
        removed: [...this.removedCivics].sort((a, b) => a - b),
      };
      this.dirtyCivics.clear();
      this.removedCivics.clear();
    }
    if (this.vehiclesDirty) {
      frame.vehicles = this.vehicleData();
      this.vehiclesDirty = false;
    }
    if (this.trafficDirty) {
      frame.traffic = this.trafficData();
      this.trafficDirty = false;
    }
    if (this.transitDirty) {
      frame.transit = this.transitData();
      this.transitDirty = false;
    }
    if (this.districtsDirty) {
      frame.districts = this.districtData();
      this.districtsDirty = false;
    }
    if (this.beachDirty) {
      frame.beach = this.beachTold = beachView(this);
      this.beachDirty = false;
    }
    if (this.parkDirty) {
      frame.park = this.parkData();
      this.parkDirty = false;
    }
    if (this.disastersDirty) {
      frame.disasters = this.disasterData();
      this.disastersDirty = false;
    }
    if (this.warDirty) {
      const f = this.forceData();
      if (f) frame.forces = f;
      this.warDirty = false;
    }
    // A battle on (M35): where everyone is this tick; once more as it ends, then nothing.
    if (this.state.war?.battle || this.battleFrame) {
      frame.battle = this.state.war?.battle ? this.battleFrame : null;
      if (!this.state.war?.battle) this.battleFrame = null;
    }
    if (this.snowDirty.size) {
      frame.roadSnow = [...this.snowDirty]
        .sort((a, b) => a - b)
        .map((id) => [id, this.state.net.segments.get(id)?.snow ?? 0] as [number, number]);
      this.snowDirty.clear();
    }
    if (this.events.length) {
      frame.events = this.events;
      this.events = [];
    }
    return frame;
  }

  /** Terrain samples changed by earthworks, for the client (M13). */
  markTerrainDirty(idx: number): void {
    this.dirtyTerrain.add(idx);
    this.terrainEdits++;
  }

  /** Earthworks this sim has seen, so what's worked out from the ground can be kept until it moves (M37). */
  terrainEdits = 0;

  /**
   * Buildings on the ground of `box` that an undo or redo (`t`) knows nothing of, each with what sets it on the
   * ground again once that has moved: one whose own ground stays as it was isn't touched.
   */
  private standingOn(box: Parameters<Sim['groundMoved']>[0], t: Touched): (() => void)[] {
    const h = (x: number, z: number) => this.terrain.heightAt(x, z);
    const out: (() => void)[] = [];
    const add = (at: { y: number }, seat: () => number, changed: () => void) => {
      const was = seat();
      out.push(() => {
        const y = seat();
        if (y === was) return;
        at.y = y;
        changed();
      });
    };
    for (const id of this.bldHash.query(box)) {
      const b = this.state.buildings.get(id);
      if (!b || t.ids.buildings?.has(id)) continue;
      add(
        b,
        () => seatHeight(h, footprint(b), false),
        () => this.markBuildingDirty(id),
      );
    }
    for (const id of this.civHash.query(box)) {
      const c = this.state.civics.get(id);
      if (!c || t.ids.civics?.has(id)) continue;
      add(
        c,
        () => civicSeat(this, c),
        () => this.dirtyCivics.add(id),
      );
    }
    return out;
  }

  /**
   * The ground moved inside `box` (earthworks, M13): buildings and civic buildings settle onto it
   * and bridge decks near it are recomputed. Zone cells are rechecked by the caller.
   */
  groundMoved(box: { minX: number; minZ: number; maxX: number; maxZ: number }): void {
    const h = (x: number, z: number) => this.terrain.heightAt(x, z);
    for (const id of this.bldHash.query(box)) {
      const b = this.state.buildings.get(id)!;
      const y = seatHeight(h, footprint(b), false);
      if (y !== b.y) {
        b.y = y;
        this.markBuildingDirty(id);
      }
    }
    for (const id of this.civHash.query(box)) {
      const c = this.state.civics.get(id)!;
      const y = civicSeat(this, c);
      if (y !== c.y) {
        c.y = y;
        this.dirtyCivics.add(id);
      }
    }
    for (const id of this.net.segHash.query(box)) this.deckCache.delete(id);
    // Water distance and the land's setting (views) are derived from the ground.
    this.waterDistCache = null;
    // Ferries (City Life) go where the water is deep, and a beach is a beach while it lies along it.
    if (ferryPiers(this).length) this.transitChanged();
    if (this.state.beach) this.beachChanged(false);
  }

  markTreesDirty(idx: number): void {
    this.dirtyTrees.add(idx);
  }

  // ---------------------------------------------------------------- queries

  query(q: Query): unknown {
    switch (q.type) {
      case 'park':
        return parkReport(this);
      case 'builtBy':
        return this.state.builtBy.get(q.id) ?? null;
      case 'regionReport':
        return regionReport(this);
      case 'regionGifts':
        return structuredClone(this.state.region.gifts ?? []);
      case 'friendTerms':
        return friendTermsQuery(this, q.slot, q.terms, !!q.imposed, q.side ?? 'a');
      case 'hash':
        return this.hash();
      case 'summary':
        return this.stats(true);
      case 'building':
        return this.buildingDetails(q.id);
      case 'chronicle':
        return structuredClone(this.state.chronicle);
      case 'budget':
        return this.budget();
      case 'digSpot':
        return digSpot(this);
      case 'homeShelf':
        return homeShelf(this.state);
      case 'highStreets':
        return highChoices(this, q.seg);
      case 'supply':
        return supplyBalance(this);
      case 'civic':
        return this.civicDetails(q.id);
      case 'districts':
        return districtReports(this);
      case 'exportMap':
        return exportMap(this);
      case 'liveBattle':
        return liveBattleInput(this, q.call);
      case 'awayCity': {
        const e = this.state.war?.expeditions?.find((x) => x.id === q.expedition);
        return e && e.state === 'fighting' ? awayCity(this, e) : null;
      }
      case 'overlay':
        return computeOverlay(this, q.map);
      case 'fallout':
        return {
          reading: q.x !== undefined && q.z !== undefined ? falloutReading(this, q.x, q.z) : null,
          summary: falloutSummary(this),
        };
      case 'home':
        return homeFacts(this, q.id);
      case 'festivals':
        return festivalsReport(this);
      case 'water':
        return waterReport(this);
      case 'stickers':
        return stickerFacts(this);
      case 'coveragePreview':
        return coveragePreview(this, q.def, q.x, q.z, q.angle, q.side);
      case 'advisors':
        return advise(this);
      case 'thoughts':
        return thoughts(this, q.count ?? 6);
      case 'coverageRoads': {
        const cov = this.coverage.kinds[q.kind];
        const out: { seg: number; v: number[] }[] = [];
        for (const seg of this.state.net.segments.values()) {
          if (!ROAD_TYPES[seg.type].access) continue;
          const arr = cov.get(seg.id);
          out.push({ seg: seg.id, v: arr ? [...arr].map((x) => Math.round(x * 100) / 100) : [0, 0] });
        }
        return out;
      }
    }
  }

  civicDetails(id: number): CivicDetails | null {
    const c = this.state.civics.get(id);
    if (!c) return null;
    const d = civicDef(c);
    const produces: { utility: string; output: number }[] = [];
    for (const u of ['power', 'water', 'sewage'] as const) {
      const out = civicOutput(this, c, u);
      if (out > 0) produces.push({ utility: u, output: Math.round(out) });
    }
    return {
      id: c.id,
      def: c.def,
      name: d.name,
      category: d.category,
      blurb: d.blurb,
      upkeep: Math.round(
        civicUpkeep(c) * (fundingPct(this.state.economy, d.dept) / 100) * this.upkeepScale(),
      ),
      funding: fundingPct(this.state.economy, d.dept),
      access: !!c.access,
      produces,
      polluted:
        produces.some((p) => p.utility === 'water') &&
        this.groundPollutionAt(c.x, c.z) > UTILITIES.pollutedPumpThreshold,
      garbage: d.garbage ? this.garbageDetails(c) : null,
      service: d.service ? this.serviceDetails(c) : null,
      transit: d.transit || d.tram || d.rail || d.ferry ? this.transitDetails(c) : null,
      leisure: leisureDetails(this, c),
      zoo: zooDetails(this, c),
      railFreight: d.railFreight
        ? { linked: railTerminals(this).some((t) => t.id === c.id), trucks: this.railFreight.get(c.id) ?? 0 }
        : null,
      railLink: d.railLink ? this.railLinkDetails() : null,
      port:
        d.airport || d.seaport
          ? {
              kind: d.airport ? 'airport' : 'seaport',
              visitors: d.airport ? (this.state.tourism.by?.air ?? 0) : (this.state.tourism.by?.sea ?? 0),
              loads: this.railFreight.get(c.id) ?? 0,
            }
          : null,
      refund: civicRefund(c),
      special: d.resource
        ? {
            kind: 'resource',
            perDay: Math.round(extractionPerDay(this, c)),
            left: Math.max(0, Math.round((1 - c.stored / this.defHere(d).resource!.reserve) * 100)),
          }
        : d.tourism
          ? { kind: 'tourism', draw: d.tourism.draw ?? 0, rooms: d.tourism.rooms ?? 0 }
          : null,
      plough: d.plough
        ? {
            ploughs: ploughsFor(this, c),
            out: c.out,
            reach: d.plough.reach,
            today: c.processedToday,
            yesterday: c.lastDay,
          }
        : null,
      military: d.military ? militaryDetails(this, c) : null,
      project: d.project
        ? {
            stages: d.project.stages.map((st) => ({ ...st })),
            stage: c.build?.stage ?? d.project.stages.length,
            months: c.build?.months ?? 0,
            waiting: c.build?.waiting ?? false,
            monthsLeft: monthsLeft(c),
            perk: d.project.perk,
            nextEvent:
              c.build || !d.project.matchDays
                ? null
                : this.state.matchDay && this.state.tick < this.state.matchDay.until
                  ? 'Match day today'
                  : `Next match day in ${plural(d.project.matchDays.every - (dateOf(this.state.tick).totalMonths % d.project.matchDays.every), 'month')}`,
          }
        : null,
    };
  }

  private transitDetails(c: Civic): NonNullable<CivicDetails['transit']> {
    const d = civicDef(c);
    const mode = d.rail ? 'train' : d.ferry ? 'ferry' : d.tram ? 'tram' : 'bus';
    // A station or a pier is a stop on its line; a depot is where its line starts.
    const calls = mode === 'train' || mode === 'ferry';
    const line = this.lines().find((l) =>
      calls ? l.mode === mode && l.stops.includes(c.id) : l.depot === c.id,
    );
    const key = line?.depot ?? c.id;
    const min = (sec: number) => Math.round(sec / 6) / 10;
    return {
      mode,
      stops: line?.stops.length ?? 0,
      buses: line?.buses ?? 0,
      loopMinutes: line ? min(line.loopTime) : 0,
      headwayMinutes: line ? min(line.headway) : 0,
      capacity: line ? Math.round(line.capacityPerHour) : 0,
      // (Yesterday's riders are nobody's once the line has stopped.)
      riders: (line && this.state.transit.riders.get(key)) ?? 0,
      full: !!line && (this.state.transit.load.get(key) ?? 1) < 0.95,
      here: line && calls ? (this.stopUse.get(c.id) ?? 0) : 0,
      crossing: line ? this.crossingOf(line) : null,
      why: line ? null : noLineWhy(this, c, mode),
    };
  }

  /** Seats and beds filled at the last hourly coverage pass (UI only; not saved: empty until the first). */
  schoolUse = new Map<number, number>();

  /** Trucks a day each rail freight terminal loaded at the last assignment round (M20; not saved). */
  railFreight = new Map<number, number>();

  /** Regional commuters, shoppers and visitors at the last assignment round (M23; not saved: null until one). */
  regionFlows: RegionFlows | null = null;

  /** Times the roads, their traffic or the civic buildings changed (what homes hear). */
  private loudEdits = 0;
  private loudCache: { key: string; field: Float32Array } | null = null;
  private noiseCache: { key: string; field: Float32Array } | null = null;

  /** Three game hours of the clock and which civic buildings stand. */
  private noiseHours(): string {
    let ids = 0;
    for (const id of this.state.civics.keys()) ids += id;
    return `${Math.floor(this.state.tick / 180)}:${ids}`;
  }

  /**
   * The noise homes mind: the same whenever it is asked for, whoever asks. (Moods read the page's map, kept for
   * three game hours: with that map open, an airport moved, or a city just opened, homes heard another hour's
   * traffic or the airport where it had been, and two copies of a city came apart. A challenge from before City
   * Life still counts by those hours.)
   */
  loudness(): Float32Array {
    const key = lifeForbids(this) ? this.noiseHours() : `${this.loudEdits}:${spinoff(this, 'quietjets')}`;
    if (this.loudCache?.key !== key) this.loudCache = { key, field: computeNoise(this, false) };
    return this.loudCache.field;
  }

  /** The noise raster (M23) for the page (its map, the advisors): every three game hours, and as things change. */
  noise(): Float32Array {
    const key = `${this.noiseHours()}:${this.loudEdits}`;
    if (this.noiseCache?.key !== key) this.noiseCache = { key, field: computeNoise(this) };
    return this.noiseCache.field;
  }

  /** Riders a day getting on or off at each stop or station at the last assignment round (M20; not saved). */
  stopUse = new Map<number, number>();

  /** What a garbage facility's inspector shows: its trucks, rounds and collection against production. */
  private garbageDetails(c: Civic): NonNullable<CivicDetails['garbage']> {
    const g = civicDef(c).garbage!;
    const produced = garbageMadePerDay(this);
    let backlog = 0;
    let piles = 0;
    for (const b of this.state.buildings.values()) {
      backlog += b.garbage;
      if (b.garbage >= GARBAGE.visible) piles++;
    }
    let collectedAll = 0;
    for (const o of this.state.civics.values()) collectedAll += o.collection?.last.units ?? 0;
    // Yesterday's rounds, or today's so far for a site that opened today.
    const day = c.collection && c.collection.last.rounds > 0 ? c.collection.last : c.collection?.today;
    const extra = c.modules.filter((m) => m === 'garbageTruck').length;
    return {
      trucks: trucksFor(this, c),
      out: c.out,
      extraTrucks: extra,
      maxExtraTrucks: MODULE.get('garbageTruck')!.max ?? 0,
      stored: Math.round(c.stored),
      storage: g.storage ?? 0,
      processedToday: Math.round(c.processedToday),
      process: g.process ?? 0,
      collectedToday: Math.round(c.collection?.today.units ?? 0),
      collectedLastDay: Math.round(c.collection?.last.units ?? 0),
      collectedAllLastDay: Math.round(collectedAll),
      producedPerDay: Math.round(produced),
      backlog: Math.round(backlog),
      piles,
      roundHours: day && day.rounds ? Math.round((day.ticks / day.rounds / 60) * 10) / 10 : 0,
      stopsPerRound: day && day.rounds ? Math.round((day.stops / day.rounds) * 10) / 10 : 0,
      loadPerRound: day && day.rounds ? Math.round(day.units / day.rounds) : 0,
      truckCapacity: g.truckCapacity,
    };
  }

  private serviceDetails(c: Civic): NonNullable<CivicDetails['service']> {
    const d = civicDef(c);
    const svc = d.service!;
    const eff = Math.min(1.25, this.fundingEff(d.dept));
    const mine = new Map<number, Float32Array>();
    stationCoverage(this, this.graph(), c, mine);
    // (Half of the best it can do as it is funded: below half funding no building had half cover, and a
    // station that answered everybody "covered" nobody.)
    const half = Math.min(1, eff) / 2;
    let reach = 0;
    for (const b of this.state.buildings.values()) {
      if (b.state !== BState.Active) continue;
      const acc = this.buildingAccess(b);
      if (!acc) continue;
      const arr = mine.get(acc.seg);
      if (half > 0 && arr && sampleAt(arr, acc.s, this.net.curve(acc.seg).length) >= half) reach++;
    }
    return {
      kind: svc.kind,
      vehicles: crewed(this, c),
      out: [...this.state.vehicles.values()].filter((v) => v.home === c.id).length,
      reach,
      seats: Math.round(civicCapacity(c) * eff),
      used: this.schoolUse.get(c.id) ?? (this.schoolUse.size ? 0 : null),
    };
  }

  buildingDetails(id: number): BuildingDetails | null {
    const at = this.state.buildings.get(id);
    if (!at) return null;
    const b = this.shown(at);
    const def = defOf(b);
    // An abandoned building has no mood of its own: what it would be like to move back in says why nobody
    // does (it said nothing at all, and three texts send the player here to see why).
    const empty = b.state === BState.Abandoned ? emptyOutlook(this, b) : null;
    const as = empty?.as ?? b;
    const factors = b.state === BState.Active || b.pop > 0 || empty ? happinessFactors(this, as) : [];
    return {
      id: b.id,
      name: def.name,
      zone: b.zone,
      density: b.density,
      wealth: b.wealth,
      level: b.level,
      state: b.state,
      progress: b.progress,
      pop: b.pop,
      cap: b.cap || buildingCapacity(b),
      employed: b.employed,
      toRegion: b.toRegion ?? 0,
      fromRegion: b.fromRegion ?? 0,
      commute: b.commute,
      shop: b.shop,
      happiness: empty ? computeHappiness(this, as) : b.happiness,
      base: HAPPINESS.base,
      factors,
      distress: b.distress,
      leaving: b.state === BState.Active && b.distress > 0 ? hoursToEmpty(this, b) : null,
      empty: empty && { back: empty.back, tooLate: empty.tooLate },
      isResidential: b.zone === ZONE_R,
      connected: this.isBuildingConnected(b),
      byBoat: !!this.ferryOnly(this.state.net.blocks.get(b.block)?.seg ?? 0),
      born: b.born,
      power: b.power,
      water: b.water,
      sewage: b.sewage,
      polluted: b.polluted,
      garbage: Math.round(b.garbage),
      closed: b.closed,
      coverage: {
        fire: b.covFire,
        police: b.covPolice,
        health: b.covHealth,
        education: b.covEdu,
        park: b.covPark,
      },
      crime: Math.round(this.crimeAt(b.x, b.z) * 100) / 100,
      sick: Math.round(b.sick),
      treated: b.treated,
      edu: Math.round(b.edu * 100) / 100,
      air: Math.round(fieldAt(this.state.airPollution, b.x, b.z) * 100) / 100,
      fire: b.fire,
      engine: b.fire > 0 && engineAt(this).has(b.id),
      noCrews: b.fire > 0 && unpaid(this, 'fire'),
    };
  }
}

export function blockData(b: ZoneBlock): BlockData {
  return {
    id: b.id,
    seg: b.seg,
    side: b.side,
    s0: b.s0,
    cols: b.cols,
    zone: b.zone.slice(),
    valid: b.valid.slice(),
    bld: b.bld.slice(),
  };
}

/** What a new city starts with: the sandbox's, a quick match's fast start (M43), or the difficulty's. */
/** Why names can't be typed in a weekly challenge (M44). */
const NO_NAMES = 'Names can’t be changed in the weekly challenge: its replays are shown to everyone';
const NO_LOOK = 'That building can’t take a model of your own';

function startingFunds(options: GameOptions): number {
  if (options.sandbox) return SANDBOX_FUNDS;
  return options.challenge?.funds ?? options.match?.funds ?? DIFFICULTY[options.difficulty].funds;
}
