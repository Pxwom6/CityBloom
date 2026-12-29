import type { DressChoice, DressId } from '../data/dress';
import type { PaintId } from '../data/paints';
import { TIPS, TUTORIAL, TUTORIAL_EVENTS } from './tutorial';
import type { PeopleReport } from './people';
import type { PaperReport } from './paper';
import type { StickersReport } from './stickers';
import {
  festivalsView,
  waterView,
  zooView,
  type FestivalsView,
  type WaterView,
  type ZooView,
} from './lifeView';
import { digView, type DigView } from './digView';
import { homeView, type HomeView } from './homeView';
import { highView, type HighView } from './highView';
import { sillyView, type SillyView } from './sillyView';
import { parkOnScreen, parkView, type ParkView } from './parkView';
import { cleanTarget, fromBase64 } from './myBuildings';
import type { DiplomacySummary } from '../sim/systems/diplomacy';
import type { FriendsWarClient } from './friendsWar';
import {
  ATOM_BLOCK_ID,
  atomLineId,
  atomRecord,
  cityNamer,
  historyRows,
  historyState,
  localOffset,
  replayKey,
  withoutAtomRecord,
} from './regionHistory';
import type { ResearchSummary } from '../sim/systems/research';
import type { IntelSummary } from '../sim/systems/intel';
import type { SupersSummary } from '../sim/systems/supers';
import type { AtomSummary } from '../sim/systems/atom';
import type { FalloutQuery } from '../sim/systems/fallout';
import type { AftermathCard } from './atomUi';
import type { RegionAtomMark, RegionWinter } from '../../relay/region';
import { bombTabShown, countdown, raceRows, type Countdown, type RaceRow } from '../ui/atomView';
import type { BudgetReport } from '../sim/protocol';
import type { WeatherLook } from '../render/weather';
import type { CivicData } from '../sim/protocol';
import {
  BufferAttribute,
  BufferGeometry,
  Group,
  Mesh as ThreeMesh,
  MeshLambertMaterial,
  Vector3,
  type Mesh,
} from 'three';
import { CIVIC, type CivicDef } from '../data/civic';
import { roadsidePose } from '../sim/world/civic';
import { keyBlock, keyIdx } from '../sim/world/network';
import { ROAD_TYPES, isRail } from '../data/roads';
import type { BuilderState, Game } from '../game';
import type { RoomState } from '../ui/inside/stage';
import type { When } from '../inside/sky';
import type { Recipe } from '../models/kit/recipe';
import { BUILDER } from '../ui/parts';
import type { ClientWorld } from './world';
import type { Command, CommandResult } from '../sim/commands';
import type { CameraPose, CameraPresetName } from '../render/camera';
import type { RenderStats } from '../render/renderer';
import type { BuildingData, BuildingDetails, CityStats, DisasterData } from '../sim/protocol';
import { ZONED_DEFS } from '../data/buildings';
import { CELL } from '../data/zones';
import { renderSounds, type SoundCheck } from '../audio/check';
import { renderTimelapseMusic } from '../audio/timelapseMusic';
import type { AtomStage, AtomStats } from '../render/atom';
import { BUILD_ID } from '../config';
import type { CheckResult } from './graphicsCheck';
import type { InstallWay } from './install';
import type { SavesKept } from './keepSaves';
import type { Chronicle } from '../sim/systems/chronicle';
import type { SupplyBalance } from '../sim/systems/utilities';
import type { PhotoState } from '../game';
import { GRID_CELL, GRID_RES, HEIGHT_RES, HEIGHT_STEP } from '../data/world';
import type { ModelData } from '../render/assets/builder';
import type { Turn } from '../models/baked';
import { probeTurns } from './turnProbe';
import { handmade } from '../render/assets/handmade';
import { touching } from '../render/buildingLooks';
import { angleOf } from '../render/turning';
import type { AmbientMix } from '../audio/mix';
import type { Stamped } from '../sim/lockstep';
import { listSlots, readSlot, type SlotInfo } from './saves';
import type { DesignsState } from './designs';
import { streetTests } from '../street/testStreet';
import { designs, loadWarModels, warModelsAsked } from './models';
import { SCENERY_RES } from './drawnGround';
import type { UnitShown } from '../render/units';
import { MILITARY_SITES } from '../render/assets/militaryModels';
import { buildCivicModel } from '../render/assets/civicModels';
import { UNIT, type UnitKind } from '../data/war';
import type { HelpView, LiveRunning, LiveState, OrderLogEntry } from './liveBattles';
import type { OrderRequest } from '../sim/battle/live';
import { WAR_PICTURE } from '../render/warScene';
import { stageLive, stageNow, type StageRole } from './liveStage';
import {
  fitView,
  mapBounds,
  pictureOf,
  sideOfView,
  structStates,
  structsOf,
  toScreen,
  mapUnits,
} from '../ui/battleMapView';

/** A box in the world: a footprint centred on x, z, `w` along x, `d` along z and `h` tall (m). */
export interface Box {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
}

/** What the battle map shows and has been told (test API `battleMap`). */
export interface BattleMapReport {
  open: boolean;
  role: 'attacker' | 'defender' | 'watcher' | null;
  side: 0 | 1 | null;
  watching: string | null;
  battle: string | null;
  selected: number[];
  armed: string | null;
  note: string | null;
  zoom: number;
  centre: { x: number; z: number } | null;
  canvas: { w: number; h: number };
  step: number;
  allow: number;
  handed: boolean;
  over: boolean;
  outcome: string | null;
  units: { own: number; enemy: number };
  structs: { total: number; damaged: number; fallen: number };
  log: OrderLogEntry[];
  /** The stand-in's stamped orders so far (empty with a real room). */
  stamped: number;
}

export interface BattleMapPoints {
  own: { id: number; kind: string; x: number; y: number; visible: boolean }[];
  enemy: { id: number; kind: string; x: number; y: number; visible: boolean }[];
  structs: {
    k: number;
    kind: string;
    state: number;
    objective: boolean;
    x: number;
    y: number;
    visible: boolean;
  }[];
  canvas: { x: number; y: number; w: number; h: number };
}

export interface TestApi {
  /**
   * Lockstep without a network (M29): this page's worker becomes one player of a shared city fed
   * stamped events by the test; `lockstepState` reports its tick, how far behind it is, its hourly
   * checksums and how many events it applied or found late.
   */
  /** The shared city's room (M30), as this page sees it; null when not shared. */
  getNet(): {
    code: string;
    /** What friends type or follow: the code, and a peer-to-peer room's key (F2). */
    invite: string;
    kind: 'online' | 'p2p';
    state: string;
    you: number;
    host: boolean;
    pacer: number;
    speed: number;
    locked: boolean;
    tick: number;
    allowed: number;
    waitingFor: string | null;
    players: {
      id: number;
      name: string;
      color: number;
      online: boolean;
      joining: boolean;
      host: boolean;
    }[];
    sent: { messages: number; bytes: number };
    received: { messages: number; bytes: number };
    /** This page's sim: average and worst tick (ms) over the last second. */
    tickMsAvg: number;
    tickMsMax: number;
  } | null;
  /**
   * The timelapse (M45): the city's key, when its recording started and whether the city is older,
   * frames and bytes kept per view, the last and slowest capture's main-thread time, and each view's
   * stored frames (tick, population, bytes).
   */
  getTimelapse(): Promise<{
    key: string | null;
    startTick: number;
    late: boolean;
    frames: { wide: number; orbit: number };
    bytes: number;
    lastMs: number;
    worstMs: number;
    captures: number;
    error: string | null;
    busy: boolean;
    lastDraw: { calls: number; triangles: number; view: 'wide' | 'orbit' } | null;
    stored: {
      wide: { tick: number; population: number; bytes: number }[];
      orbit: { tick: number; population: number; bytes: number }[];
    };
  }>;
  /**
   * My buildings (M46): every model on this device (the player's own and friends'), the models the
   * city's buildings wear, and how many buildings are drawn wearing one now.
   */
  getMyBuildings(): Promise<{
    models: {
      hash: string;
      name: string;
      target: unknown;
      size: { w: number; d: number };
      mine: boolean;
      bytes: number;
    }[];
    inCity: string[];
    drawn: number;
  }>;
  /** Pictures of these buildings as the builder draws them. */
  drawRecipes(recipes: Recipe[], width: number, height: number): Promise<string[]>;
  /** The builder's building, the piece in hand and where each is on the screen (null: it isn't open on one). */
  getBuilder(): BuilderState | null;
  /** Go into a building, by a door (`{building}`, `{civic}`), or into a design's room with made-up people. */
  goInside(
    on:
      | { building: number }
      | { civic: number }
      | {
          design: string;
          seed?: number;
          when?: Partial<When>;
          /** Behind this building's door, so that friends who go in there meet in it. */
          at?: number;
        },
    n?: number,
  ): void;
  /** Out of it. */
  comeOut(): void;
  /** The room the player is in (null: they are outside). */
  getInside(finger?: readonly [number, number][]): RoomState | null;
  /** The tool that's out, and the place tool's building (M46: a player's own model by its hash). */
  /** Show a contextual tip, as its moment would (false: there is none by that name). */
  showTip(id: string): boolean;
  /** Show a milestone's card (`MILESTONES`), as the city reaching it would. */
  celebrate(index: number): void;
  /** Times the game was fitted to a new size of the page, and the camera's shape (width over height). */
  getFit(): { fits: number; aspect: number };
  getTools(): {
    active: string;
    /** Whose options are out: the active tool's, or a row left open with nothing in hand (touch). */
    row: string;
    place: { armed: boolean; def: string; look: string | null; category: string };
  };
  /** Add a model as an import would (a base64 GLB, checked in the worker): its hash, or the problems. */
  addMyBuilding(
    glb: string,
    name: string,
    target: unknown,
    mine?: boolean,
  ): Promise<{ ok: boolean; hash: string | null; problems: string[] }>;
  /** The timelapse's music rendered for `seconds`: its peak and average level (dB below full scale). */
  timelapseMusicLevels(seconds: number): Promise<{ peakDb: number; rmsDb: number }>;
  /** Test builds: game ticks between timelapse frames (a longer step grows years of city in fewer frames). */
  setTimelapseStep(ticks: number): void;
  /** Test builds: a view's frames and a city's bytes at most (the thinning on a "long" city, quickly). */
  setTimelapseLimits(perView: number, cityBytes: number): void;
  /** Draw and keep the next timelapse frame now. */
  captureTimelapse(): Promise<void>;
  /**
   * A quick match (M43) as this page sees it: the room's match (phase, round, settings, players, the
   * result), the scoreboard, this city's place, the page's clock (ms left), the hash it sent last,
   * whether the results card is open, the city kept, or why the match ended without a result.
   */
  getMatch(): {
    active: boolean;
    phase: string | null;
    round: number;
    settings: unknown;
    slot: number;
    host: boolean;
    invite: string | null;
    players: { slot: number; ready: boolean; out?: true }[];
    standings: {
      slot: number;
      name: string;
      score: number;
      me: boolean;
      out: boolean;
      population: number | null;
    }[];
    result: unknown;
    timeLeft: number;
    started: boolean;
    hash: string | null;
    reached: number | null;
    resultsOpen: boolean;
    kept: string | null;
    cut: string | null;
    said: { from: number; e?: number; text?: string }[];
    tick: number;
    speed: number;
    sent: { messages: number; bytes: number } | null;
    received: { messages: number; bytes: number } | null;
  };
  /** The shared region this city stands in (M32), as this page sees it; null when none. */
  getRegion(): {
    code: string;
    invite: string;
    slot: number;
    state: string;
    cities: { slot: number; name: string; online: boolean; population: number; visitable: boolean }[];
    project: { total: number; goal: number; funded: boolean; host: number; built: boolean } | null;
    /** War in the region (M34): its rules (superweapons M37, the atom bomb M40), and whether this city hosts it. */
    rules: { war: boolean; scale: string; supers?: true; bomb?: true };
    host: boolean;
  } | null;
  /** The city's forces (M34): every unit and the training at each base; null with war off. */
  getForces(): {
    units: { id: number; kind: string; base: number; hp: number }[];
    orders: { id: number; kind: string; base: number; done: number; hours: number; rate: number }[];
    /** Prototypes on trial at proving grounds (M37). */
    trials: { ground: number; kind: string; done: number; hours: number }[];
  } | null;
  /**
   * A battle in the city (M35): who's fighting, units on screen and wrecks, shots and puffs drawn
   * last frame, and the reports kept; null frame when none is on.
   */
  getBattle(): {
    frame: {
      id: string;
      step: number;
      units: number;
      wrecks: number;
      sides: { name: string; alive: number; total: number }[];
      outcome: string | null;
    } | null;
    effects: { tracers: number; puffs: number };
    drawn: number;
    incoming: { from: string; arrive: number } | null;
    /** Newest first: the other side, whether we went to them, and (away) the targets aimed at. */
    reports: {
      id: number;
      other: string;
      ours: boolean;
      outcome: string | null;
      collapsed: number;
      civics: number;
      lost: number;
      theirLost: number;
      aimed: number | null;
    }[];
  };
  /**
   * What's broken in the city now (M35): city buildings closed for repairs, rubble, fires, and
   * damaged roads.
   */
  getDamage(): { civics: number; rubble: number; burning: number; roads: number };
  /** The page's battles away (M35): a town being grown for one, and whether it's busy. */
  getAway(): {
    scouting: { name: string; population: number; target: number } | null;
    viewing: string | null;
  };
  /** The war room (M34): open, its top-bar button shown, the HQ's id. */
  getWarRoom(): { open: boolean; button: boolean; hq: number | null; war: boolean };
  /**
   * The atom bomb on the page (M40 step 11): the sim's summary, the Bomb tab (whether it is shown, which
   * tab the war room is on), the held launch button, the race list and the region's record, the countdown
   * card's content for a bomb on its way, the card a bomb left behind, the clean-up tool, and whether the
   * effects (step 11b) have a missile in the sky to look at.
   */
  getAtom(): {
    summary: AtomSummary | null;
    tab: { shown: boolean; selected: string; open: boolean };
    hold: { id: string; ms: number } | null;
    race: RaceRow[];
    atoms: RegionAtomMark[];
    winters: RegionWinter[];
    first: boolean;
    countdown: Countdown | null;
    after: AftermathCard | null;
    cleanTool: boolean;
    radiationMap: boolean;
    missile: boolean;
  };
  /** Open the war room on the Bomb tab (what the countdown card's Open the war room does). */
  openAtomTab(): void;
  /**
   * Dev (M40 step 11b): stage the atom bomb's effects for a picture, in place of what the city's
   * summary says (null puts the city's own back): ground zero, the missile part way, the flash some
   * seconds in, the cloud at an age, the silo's hatch open, the city's own bomb some ticks after it
   * left. Draws a frame and returns what the effects drew.
   */
  showAtom(stage: AtomStage | null): Promise<AtomStats>;
  /** What the atom bomb's effects drew last frame (the cloud's draw calls, triangles and puffs, and the rest). */
  getAtomFx(): AtomStats;
  /** The fallout in the city and what the map's tooltip would say at a spot (the `fallout` query). */
  getFallout(x?: number, z?: number): Promise<FalloutQuery>;
  /**
   * City Life (docs/plans/city-life-parts.md): the residents followed and their diaries, the newspaper's
   * issues, the sticker book, the festivals and the stadium's season, and the ferries and the beach. Each
   * says whether its feature is `ready` for players; what each tells is its own file's to change.
   */
  getPeople(): PeopleReport;
  /** The notices this page has had, the newest first, each with how many times it came. */
  getNotices(): { text: string; count: number }[];
  getPaper(): PaperReport;
  getStickers(): StickersReport;
  getFestivals(): Promise<FestivalsView>;
  getWaterLife(): Promise<WaterView>;
  /** The theme park: what is in it, its report, what the tool holds, and what is drawn. */
  getPark(): Promise<ParkView>;
  /** Opens the card of a thing in the park. */
  pickPark(id: number): void;
  /** The front seat stopped `t` seconds into its round, for a picture; null: on it goes. `gear`: in this gear and no other (`RIDE`). */
  seatAt(t: number | null, gear?: number): void;
  /** Where a spot of the park (its own metres) is on the screen. */
  parkToScreen(u: number, v: number): { x: number; y: number } | null;
  getZoo(): ZooView;
  /** Diplomacy (M36): wars, pacts, proposals, the neighbours' standing; null with war off. */
  getDiplomacy(): DiplomacySummary | null;
  /**
   * Wars and treaties with friends (M39), as this page knows them from the region: the wars, pacts,
   * vassals, proposals each way, the war history and the room's last refusals; none outside a region.
   */
  getFriendsWar(): ReturnType<FriendsWarClient['snapshot']>;
  /**
   * The region's war history as the City history panel lists it (M39 step 7): the rows newest first
   * (with a battle's replay when the region keeps it), the battles kept, the state of each replay
   * being fetched, and how a replay in the viewer ended against the battle as fought.
   */
  getRegionHistory(): {
    state: string;
    rows: { id: number; at: number; kind: string; text: string; replay: string | null }[];
    /**
     * The block "The atom bomb" (M40) the panel draws above the rows, newest first: its test id and each
     * line's (`id`), with the room's time, the mark's kind and the words; empty when there is none to show.
     * The rows leave out the ring's lines that the block already says.
     */
    atom: { id: string; lines: { id: string; at: number; kind: string; first: boolean; text: string }[] };
    kept: { from: number; to: number; id: string; step: number; hash: string }[];
    status: Record<string, string>;
    check: { verdict: string; step: number; want: number } | null;
  };
  /** Watch a battle the region keeps (M39 step 7): as the history list's Watch button does. */
  watchReplay(from: number, id: string): Promise<void>;
  /** Weapons research (M37): the labs, the queue, tiers done, prototypes and trials; null without. */
  getResearch(): ResearchSummary | null;
  /** Spies (M37): agents, counter-intelligence, missions and results; null with war off. */
  getIntel(): IntelSummary | null;
  /**
   * The heaviest battle the city can stage (M37, for the frame budget): 24 raiders of every kind at
   * once (`max`), or with the giant robot among them (`robot`). Null when it started, else why not.
   */
  stageBattle(kind: 'max' | 'robot'): Promise<string | null>;
  /** The superweapon buildings (M37), what the effects draw, and the superweapon units. */
  getSupers(): {
    buildings: SupersSummary | null;
    shown: { dome: boolean; bubbles: number; swirl: boolean; tower: boolean };
    units: { id: number; kind: string; away: boolean; ready: number | null; hp: number }[];
  };
  /** The budget as the Budget panel reads it: this month's ledger, the closed months, rates. */
  getLedger(): Promise<BudgetReport>;
  /** Report to the region now (it does every 30 s by itself). */
  regionReportNow(): Promise<void>;
  /** Drop this page's connection to the room as a network would (it reconnects by itself). */
  netDrop(): void;
  /** Knock this page's city out of step (the room should catch it and resync). */
  netPerturb(kind?: 'id'): void;
  /** Something goes wrong in the city's worker, for good: every tick fails, no question is answered, or it goes silent. */
  breakDown(kind: 'ticks' | 'questions' | 'silence'): void;
  /** The next frames, this many of them, can't be drawn. */
  breakDrawing(frames: number): void;
  /** The browser takes the graphics away (it is asked to), and gives them back. */
  loseGraphics(): void;
  returnGraphics(): void;
  /** The tutorial (M42): the card showing, and a card shown on demand for pictures. */
  getTutorial(): {
    step: string | null;
    index: number;
    event: boolean;
    lesson: string | null;
    away: boolean;
    saw: string[];
    held: number | null;
    speed: number;
  };
  showTutorialStep(id: string): boolean;
  /** Problem reports (M41): throw an uncaught error, reject a promise, the reporter's counts, send now. */
  throwError(message?: string): void;
  rejectPromise(message?: string): void;
  getReports(): Record<string, unknown> | null;
  flushReports(): Promise<void> | undefined;
  lockstepShare(player: number): void;
  lockstepFeed(events: Stamped[], allow: number): void;
  lockstepState(): {
    tick: number;
    behind: number;
    checksums: [number, string][];
    applied: number;
    late: number;
  };
  ready: boolean;
  dispatch(cmd: Command): Promise<CommandResult>;
  /** Roundabout mode (P5): the size chosen, the last preview's ring and whether it fits, and the short road. */
  getRing(): {
    size: number | null;
    radius: number | null;
    ok: boolean | null;
    short: number[];
    at: { x: number; z: number } | null;
  };
  /** Roads cut off from the highway (P1), and those the traffic map paints red for it. */
  getRoadIslands(): {
    islands: { segs: number[]; length: number }[];
    painted: number[];
    /** Roads only a ferry joins to the highway (City Life), and how each stretch stands with its boats. */
    over: number[];
    boats: { seg: number; sails: boolean; people: boolean; vans: boolean }[];
  };
  /** The sim's dry run of a command: what it would cost and do, changing nothing. */
  preview(cmd: Command): Promise<CommandResult>;
  getState(): Promise<
    CityStats & {
      renderStats: RenderStats;
      tick: number;
      highwayZ: number;
      /** Where the highway comes in, across (M44: a challenge's map). */
      highwayX: number;
      /** Where the regional railway comes in (M20). */
      railway: { x: number; z: number } | null;
      segments: number;
      nodes: number;
      zoned: { R: number; C: number; I: number };
      /** Roads shaded by the service placement preview / the coverage data map. */
      coveragePreview: number;
      coverageMap: number;
      /** The options the city was founded with. */
      options: ClientWorld['options'];
    }
  >;
  /** Place a civic building beside any road that has room (test helper). Returns its id or null. */
  placeCivic(def: string, near?: { x: number; z: number }): Promise<number | null>;
  /** Id of the first civic building with this def, or null. */
  findCivic(def: string): number | null;
  /** Civic buildings on the client mirror. */
  getCivics(): {
    id: number;
    def: string;
    x: number;
    z: number;
    angle: number;
    stage?: number;
    look?: string;
  }[];
  /** Vehicles as last drawn. */
  getVehicles(): { id: number; kind: string; phase: string; x: number; z: number }[];
  /** Road segment nearest (x, z) within 20 m. */
  segmentAt(
    x: number,
    z: number,
  ): {
    id: number;
    type: string;
    name: string;
    oneway: number;
    deck: boolean;
    a: number;
    b: number;
    tram: boolean;
    /** The High Street: 1 with cars on it still, 2 from its second step; `shut`: none may drive there now. */
    high: number;
    shut: boolean;
  } | null;
  /** The junction nearest a point within 20 m (M19): its roads, and its roundabout's radius. */
  junctionAt(x: number, z: number): { id: number; arms: number; roundabout: number; kind: string } | null;
  /** Volume/capacity on a segment at the rush-hour peak. */
  segVC(id: number): number;
  /** Visible cars: where they are, which way they face, ticks spent held up, and the ring they're on. */
  getCars(): {
    id: number;
    x: number;
    z: number;
    heading: number;
    waited: number;
    ring: number | null;
    /** The road it's on, its lane (0 inner, 1 outer), which leg of how many, and metres along it. */
    seg: number;
    lane: number;
    leg: number;
    legs: number;
    t: number;
  }[];
  /**
   * Level crossings (Phase 2 review): each crossing's node and place, whether a train holds it
   * closed, and how far its barrier arms are down (0 up, 1 down).
   */
  getCrossings(): { node: number; x: number; z: number; closed: boolean; down: number }[];
  /** Trams on the streets as cars see them: front, rear, heading and points along the track (Phase 2 review). */
  getTrams(): { fx: number; fz: number; rx: number; rz: number; hx: number; hz: number; pts: number[] }[];
  /** Buses on the streets, and whether each is standing at a stop. */
  getBuses(): { id: number; x: number; z: number; heading: number; pitch: number; calling: boolean }[];
  /** Pedestrians on screen (close zoom only), with their trip purpose and route length. */
  getWalkers(): { id: number; x: number; z: number; purpose: string; route: number }[];
  /** Bus stops and lines on the client mirror: stops per line, and each line's mode and riders (M20). */
  getTransit(): {
    stops: number;
    lines: number[];
    modes: { mode: string; stops: number; vehicles: number; riders: number }[];
    freight: { id: number; trucks: number }[];
    /** Where each stop's shelter stands (click there to select it). */
    shelters: { id: number; x: number; z: number; tram: boolean }[];
  };
  /** Districts on the client mirror (M21): each with its cells painted, and the one selected. */
  /**
   * The city's colours (src/data/paints.ts): the whole city's paint, the one being tried on this page, whether
   * blocks are still waiting for theirs, and how many buildings are drawn in each ('built': as built).
   */
  getPaint(): {
    city: PaintId | null;
    trial: { paint: PaintId | null; district?: number } | null;
    busy: boolean;
    worn: Record<string, number>;
  };
  /** Try a paint on this page, as its card does (null: as built; nothing: stop trying). */
  tryPaint(paint?: PaintId | null, district?: number): void;
  /** The same for what the city is dressed up with (src/data/dress.ts), and the set of the season now. */
  getDress(): {
    city: DressChoice | null;
    trial: { dress: DressChoice | null; district?: number } | null;
    season: DressId;
    busy: boolean;
    worn: Record<string, number>;
  };
  tryDress(dress?: DressChoice | null, district?: number): void;
  getDistricts(): {
    list: {
      id: number;
      name: string;
      color: number;
      policies: string[];
      paint?: string;
      dress?: string;
      cells: number;
    }[];
    selected: number;
  };
  /** Trams and trains as last drawn (M20): the front of each. */
  getRailVehicles(): { kind: 'tram' | 'train' | 'freight'; x: number; y: number; z: number }[];
  /**
   * The city's units drawn last frame (M34): which version (near, far or a dot), where, and what
   * each is doing (parked, drill, patrol, flying, sailing). Units indoors aren't listed.
   */
  getUnits(): UnitShown[];
  /**
   * Dev (M34): every war building's generated look by model id (the 21 in PROMPTS-WAR.md, those
   * not in the game yet too), laid out in rows from `at` on the ground, `width` m wide. Returns how
   * many were shown; an empty list takes them away.
   */
  showWarModels(
    ids: string[],
    at: { x: number; z: number },
    width: number,
  ): { id: string; x: number; z: number }[];
  /**
   * Dev (M34): add units to the client's roster only (the sim never hears of them), as if trained at
   * these bases: for looking at kinds that need research the sim can't train yet. Returns their ids.
   */
  showUnits(extra: { kind: string; base: number }[]): number[];
  /** Planes and ships drawn last frame (M23), with their positions. */
  /** The lamps of everything that moves, as drawn last frame: points of light, and their light on water and ground. */
  getLights(): { points: number; pools: number };
  getPorts(): {
    counts: { planes: number; ships: number };
    shown: { kind: 'plane' | 'ship'; x: number; y: number; z: number }[];
  };
  /** Terrain height (water below 0.6). */
  heightAt(x: number, z: number): number;
  /** Show a data map (or null to hide). */
  setOverlay(map: string | null): Promise<void>;
  /** Residents of the homes nearer (x, z) than (to.x, to.z): who lives on one side of a water. */
  residentsNearer(x: number, z: number, to: { x: number; z: number }): Promise<number>;
  /** Render-side building list (id, position, state). */
  getBuildings(): {
    id: number;
    def: string;
    x: number;
    z: number;
    state: number;
    zone: number;
    fire: number;
    flags: number;
  }[];
  /** Client (CSS pixel) coordinates of a world point on the ground. */
  worldToScreen(x: number, z: number): { x: number; y: number };
  /** Client coordinates of the road surface at a point on a road (its deck on a bridge, P12). */
  roadToScreen(x: number, z: number): { x: number; y: number };
  /**
   * Earthworks as the client sees them (M13): samples changed from the generated terrain, the box
   * around them, the biggest cut and fill, and the terrain version.
   */
  /** The road ghost's last graded drawing (M13): quads per grade colour and cut/fill posts. */
  ghostGrade(): { ok: number; warn: number; bad: number; viaduct: number; posts: number };
  getTerrainEdits(): {
    edited: number;
    box: { minX: number; minZ: number; maxX: number; maxZ: number } | null;
    maxCut: number;
    maxFill: number;
    version: number;
  };
  advance(ticks: number): Promise<number>;
  setCamera(preset: CameraPresetName | Partial<CameraPose>): void;
  getCamera(): CameraPose;
  hash(): Promise<string>;
  /** The land this page has (maps shared with a code): its ground, woods, ore, oil and water, and the scenery past its edges. */
  landHash(): string;
  setSpeed(speed: 0 | 1 | 2 | 3): void;
  /** Every frame's interval (from one animation frame to the next) and work (the game's own frame), in ms, over `ms`. */
  recordFrames(ms: number): Promise<{ interval: number[]; work: number[] }>;
  /** The worker's tick times and the page's frame rate (M49's phone probe). */
  getPerf(): {
    tickMsAvg: number;
    tickMsMax: number;
    ticksPerSecond: number;
    droppedTicks: number;
    fps: number;
    frameMs: number;
  };
  /** Resolves after n rendered frames (lets screenshots settle). */
  waitFrames(n: number): Promise<void>;
  /** Down in the street (Step Inside): its tours, its state and its tests' ways in. */
  street: ReturnType<typeof streetTests>;
  /** The kit's buildings: how many are made, kept on the device, drawn with, and waited for. */
  getDesigns(): DesignsState;
  /** The share of the country round the map that was worked out while the page waited for its city (0 to 1). */
  landAhead(): number;
  errors: string[];
  /**
   * Dev gallery: show client-side copies of zoned buildings (no sim state) in rows from `at`, one
   * row per def and `variants` columns. Screenshots only; the sim knows nothing about them.
   */
  showGallery(
    defs: string[],
    at: { x: number; z: number },
    variants: number,
    /** Column by column (repeating): under construction, abandoned, on fire, rubble… */
    states?: { state?: number; progress?: number; fire?: number; variant?: number }[],
  ): void;
  /**
   * Dev (new buildings): stand copies of zoned buildings where you like, `at` the middle of each lot
   * (cells `w`×`d`), fronts turned by `angle` (0 faces +z). `from` keeps several calls' copies apart.
   */
  standBuildings(
    items: {
      def: string;
      w: number;
      d: number;
      at: { x: number; z: number };
      angle?: number;
      variant?: number;
    }[],
    from?: number,
  ): void;
  /** Say that a new version is waiting, as the service worker does; it reloads the page as it is. */
  updateWaiting(): void;
  /** Every big project at every construction stage and finished, in rows from `at` (dev, M17). */
  showProjects(at: { x: number; z: number }): void;
  /** A building burns (0 to 1), or no longer (0), on this page only: for a shared city, where no cheat can light it. */
  showFire(building: number, fire: number): void;
  /**
   * Levels of detail (phase 3): draw one level everywhere (null: by distance, as in play), what is
   * on show now, and the model each zoned building wears.
   */
  /**
   * The view as drawn: the share of pixels that are lit-window warm, near white, and the mean
   * brightness (0–1). With a box (a building's lot up to its roof), only the part of the view it
   * covers on screen.
   */
  pixelStats(box?: Box): { warm: number; white: number; lum: number };
  /** As `pixelStats`, of a whole frame as the player sees it (the post pipeline's effects and all; M26). */
  frameStats(): { warm: number; white: number; lum: number };
  /** The pixels of a whole frame as the player sees it (RGBA, bottom row first; M26). */
  framePixels(): Uint8Array;
  setLod(level: 'near' | 'far' | 'sky' | null): void;
  /**
   * How different the view is drawn at one level of detail and at another (null: by distance, as
   * in play): the share of pixels that differ visibly, and the mean difference per channel (0–255).
   * With a box, only the part of the view it covers on screen.
   */
  compareLod(
    a: 'near' | 'far' | 'sky' | null,
    b: 'near' | 'far' | 'sky' | null,
    box?: Box,
  ): { changed: number; mean: number };
  /**
   * Streets (M27): junction approaches painted with a zebra crossing or a give-way line, and the
   * benches, bins and planters along the pavements (and whether they're on show).
   */
  getStreets(): { zebra: number; giveWay: number; props: number; propsShown: boolean };
  /**
   * Neighbours (M28): pairs of finished buildings whose lots touch, and how many of them look the
   * same: drawn with the very same model (the same type, lot size and look), or with the same
   * hand-made design painted and mirrored the same way (on lots of different depths).
   */
  getNeighbours(): { pairs: number; identical: number; looks: number };
  /** Dev: the visible cars' instance colours per model (count, how many are black, a sample). */
  carColours(): Record<string, { count: number; black: number; hasColour: boolean; sample: number[] }>;
  /** The zone paint (M27): triangles and whether each part is shown (full look only while zoning). */
  getZoneLook(): Record<'zoned' | 'grid' | 'fill' | 'edge', { tris: number; shown: boolean }>;
  getLod(): {
    range: { nearStart: number; nearEnd: number; skyStart: number; skyEnd: number };
    buildings: Record<'plain' | 'near' | 'far' | 'sky', number>;
    civics: Record<'plain' | 'near' | 'far' | 'sky', number>;
    rebuilt: number;
  };
  /**
   * What turns on the city's buildings (render/turning.ts): the clocks (minutes run, minutes of wind, the hour, the way
   * it blows), how many buildings and parts turn, the table's size, and the meshes on show that hold any, of all.
   */
  getTurning(): {
    power: number;
    wind: number;
    hour: number;
    way: number;
    blocks: number;
    rows: number;
    bytes: number;
    /** Buildings whose machines are winding down or up. */
    winding: number;
    meshes: [turning: number, all: number];
  };
  /** How far round the first wheel of the first city building of a kind is (radians), or null without one. */
  turnOf(def: string): number | null;
  /** The most frames a second to draw now, 0: every one the screen offers (`Game.frameLimit`). */
  frameLimit(): number;
  /** Is the shader's turning the same sum as the game's own (`probeTurns`)? */
  probeTurns(): { rows: number; off: number; way: number; fair: number };
  /**
   * What turning costs in the view on show: so many frames drawn as fast as they come, half of them with all that
   * turns standing still. The usual time of each (ms): the page's own work, and until the picture is done.
   */
  turnsCost(frames: number): Record<'turning' | 'still', { work: number; done: number }>;
  /** A hand-made design's turns, and a number that stands for which of its triangles go round with which. */
  designTurns(id: string): { turns: readonly Turn[]; tris: number } | null;
  getModels(): {
    id: number;
    def: string;
    w: number;
    d: number;
    look: number;
    /** The hand-made design it is drawn with (a file name without .glb), or null if generated. */
    hand: string | null;
    triangles: number;
    far: number;
    sky: number;
    trees: number;
  }[];
  /** Dev (phase 3): every hand-made design loaded, with the footprint it was accepted at (m) and its triangles. */
  getHandDesigns(): {
    id: string;
    kind: 'zoned' | 'civic' | 'annex';
    def: string;
    w: number;
    d: number;
    triangles: number;
    /** How much of a show it makes (src/data/showpieces.ts): 0 none, 1 a character, 2 a showpiece. */
    show: 0 | 1 | 2;
  }[];
  /** A civic building's site, in metres. */
  civicSize(def: string): { w: number; d: number };
  /**
   * The war models (phase 5): fetch them now, as a city with war on does (once a page), and draw
   * the military buildings again with them; and what this page has asked for and loaded.
   */
  loadWarModels(): Promise<{ models: number; units: number }>;
  getWarModels(): { asked: boolean; designs: string[]; units: string[] };
  /**
   * Dev (phase 3): civic buildings side by side, wrapping after `width` metres; each with its add-ons, fill and stage.
   * One with a place of its own (`on`: its middle, and which way it faces) stands there instead.
   */
  showCivics(
    items: {
      def: string;
      variant?: number;
      modules?: string[];
      fill?: number;
      stage?: number;
      on?: { x: number; z: number; angle: number };
    }[],
    at: { x: number; z: number },
    width: number,
  ): { id: number; def: string; x: number; z: number }[];
  /** Disasters under way, damaged and flooded roads and craters, as the client sees them. */
  getDisasters(): DisasterData;
  /** The flying saucer or the giant duck in town: what it is doing, where, what it left, and what is drawn. */
  getSilly(): SillyView;
  /** Something under the hill: its flag, its pit, who stands in it, and the piece under the brush. */
  getDig(): DigView;
  /** The mayor's house: where it stands, what has been done to it, what is in it, and what moves about it. */
  getHome(): HomeView;
  /** The High Street: which street, how far, what of it is drawn, and what is lit up for whoever looks for one. */
  getHighStreet(): HighView;
  /**
   * What is on show at a spot, for how direct a shared city feels (`scripts/dev/netfeel.mjs`): a road and its
   * kind, a zone, a building, a stop, the trees and the lie of the land; the time on show; and where the mates'
   * cursors are drawn.
   */
  onShow(
    x: number,
    z: number,
  ): {
    road: boolean;
    kind: string;
    zone: number;
    building: boolean;
    stop: boolean;
    trees: number;
    height: number;
    speed: number;
    time: number;
    purse: number;
    mates: number[];
  };
  /** What a click at this screen position would select. */
  pickAt(x: number, y: number): { kind: string; id: number } | null;
  /** Change player settings (as the menu does); returns the tilt-shift frame count. */
  setSettings(patch: Record<string, unknown>): number;
  /** Render every sound effect and the ambient bed offline, and measure them. */
  renderSounds(): Promise<SoundCheck[]>;
  /** Visible meshes per top-level scene object, and how many of them cast shadows (dev). */
  renderBreakdown(): { name: string; meshes: number; shadow: number }[];
  /**
   * Bytes the page keeps for each top-level scene object (M49): geometry arrays still held on the CPU
   * (each geometry once), and what they and the textures take on the GPU; total in MB.
   */
  /** (`objects`: things three.js goes through each frame, and those of them whose place it works out anew each time.) */
  memoryBreakdown(): {
    name: string;
    cpu: number;
    gpu: number;
    geometries: number;
    objects: [all: number, moving: number];
  }[];
  /**
   * Triangles and draw calls each top-level scene object costs in the colour pass and in the
   * shadow pass of one frame drawn now (phase 3; dev and benchmarks); `within` one of them, each of its parts.
   */
  passBreakdown(within?: string): {
    name: string;
    colour: number;
    shadow: number;
    colourCalls: number;
    shadowCalls: number;
  }[];
  /** Dev (M26): try the post pipeline's settings (and `samples`, `off`) on the running game; null goes back to the graphics settings'. */
  setPost(
    p: { aoSamples?: number; aoBlur?: boolean; glow?: boolean; samples?: number; off?: boolean } | null,
  ): void;
  /** Dev (M27): the country's fields and paths on (1) or off (0) on the running game, whatever the quality. */
  setGround(level: 0 | 1): void;
  /** Dev (M26): try how far shadows reach (camera distances) and when they split in two. */
  setShadowTweak(t: { reach?: number; split?: number; off?: boolean; floor?: number }): void;
  /** Is a top-level scene object (by name) shown? Null if there is none. */
  groupShown(name: string): boolean | null;
  /** Dev: show or hide a top-level scene object by name (what draws that?). */
  showGroup(name: string, visible: boolean): void;
  /** Dev (M26): try a tone mapping and exposure on the running game. */
  setTone(mapping: 'aces' | 'neutral' | 'agx' | 'none', exposure?: number): void;
  /** Dev (new buildings): light the scene at an hour whatever the clock says; null for the clock again. */
  setHour(hour: number | null): void;
  /**
   * How many sampled pixels of the current view a top-level scene object changes when it's shown.
   * Shadows are frozen for both renders, so this counts only the object's own drawing.
   */
  drawnPixels(name: string): number;
  /** The meshes in one top-level scene object (by name): visibility, size and bounds (dev). */
  inspectGroup(name: string): {
    name: string;
    visible: boolean;
    triangles: number;
    sphere: [number, number, number, number] | null;
    material: string;
  }[];
  /** Game shell state: menu or city, open screens, settings and what the renderer applied. */
  getShell(): {
    mode: 'menu' | 'play' | 'editor';
    screens: string[];
    /** The main menu's open sub-menu (Menu tidy), or null for its main buttons. */
    menu: 'play' | 'multiplayer' | 'create' | null;
    slot: string | null;
    settings: Record<string, unknown>;
    applied: {
      pixelRatio: number;
      shadows: boolean;
      fogScale: number;
      uiScale: string;
      edgeScroll: boolean;
      pointer: 'auto' | 'mouse' | 'trackpad';
      detected: 'mouse' | 'trackpad';
      /** The frame's effects (M26): AO taps, its blur, glow, multisampling, shadow cascades. */
      ao: number;
      aoBlur: boolean;
      glow: boolean;
      samples: number;
      cascades: number;
      /** Fields and paths in the country (M27): 0 off, 1 on. */
      ground: number;
    };
    randomDisasters: boolean;
    tip: string | null;
    /**
     * The build shown in the menu, and the service worker's state (M15); how the menu offers to
     * install the game, and what the browser said about keeping the saves (and how often it was asked).
     */
    build: string;
    app: {
      waiting: boolean;
      offlineReady: boolean;
      controlled: boolean;
      install: InstallWay;
      installed: boolean;
      saves: SavesKept;
      savesAsked: number;
      /** The guard on the browser's Back in a city: its step is in the history, Backs caught so far. */
      back: { armed: boolean; caught: number };
      /** Saves made because the page was hidden. */
      hideSaves: number;
    };
    /** First-launch graphics check: running, and its last answer. */
    graphics: { checking: boolean; result: CheckResult | null };
    /** What the friends screen chose for the next new city (F4): share it, or bring it to a region. */
    newCity: { host: 'online' | 'p2p' | null; region: string | null };
  };
  /** Ask the server for a new version of the app now (M15). */
  checkForUpdate(): Promise<void>;
  /** Autosave now, as the timer would (F5): resolves with whether it saved. */
  autosaveNow(): Promise<boolean>;
  /** This browser's saves as the Load city list has them, the last made first. */
  saveList(): Promise<SlotInfo[]>;
  /** The city name in a save slot of this browser, or null. */
  slotCity(slot: string): Promise<string | null>;
  /** When the save in a slot of this browser was made, or null. */
  slotSavedAt(slot: string): Promise<string | null>;
  /** City history as the sim holds it (M16). */
  getChronicle(): Promise<Chronicle>;
  /** What the city makes, uses, buys and sells of power, water and garbage, and the winter forecast (P20). */
  getSupply(): Promise<SupplyBalance>;
  /** The scenario being played (M18): its goals summary, and whether the brief or end screen is up. */
  getScenario(): {
    summary: CityStats['scenario'];
    brief: boolean;
    end: Game['scenarioEnd'];
  };
  /** Photo mode (M16): its state, what the renderer hides and draws, and where the camera is. */
  getPhoto(): {
    on: boolean;
    state: PhotoState | null;
    hidden: string[];
    lens: boolean;
    fov: number;
    follow: { x: number; z: number } | null;
    cameraY: number;
    groundY: number;
  };
  followNearest(kinds?: ('car' | 'walker' | 'bus' | 'vehicle')[]): boolean;
  /** Look at the battle in the city, as its button does (M35). */
  followBattle(): void;
  /**
   * The live battle this page is in with a friend (M39): its id and role, the room's frontier, the
   * step this page has run to, whether its side is handed over, orders and the hashes that end it
   * (its own, and the room's). The last battle's, once it is over; null before the first.
   */
  getLive(): LiveState | null;
  /** Give an order to this page's side of the live battle (it goes to the room with the next report). */
  liveOrder(order: OrderRequest): boolean;
  /**
   * Stage a live battle in this page with no second player (M39 step 4): as the defender (the city's
   * sim hosts it, a stand-in plays the room), the attacker, or a spectator of two other cities. Null when
   * it started, else why not. The city needs war on.
   */
  stageLive(
    role: 'attacker' | 'defender' | 'watcher',
    opts?: { units?: UnitKind[]; hold?: number; helpSide?: 0 | 1; helpTravel?: number },
  ): Promise<string | null>;
  /**
   * An ally's force joins the staged battle (M39 step 6; the stand-in plays the room): stamped at the
   * frontier, `travel` steps from it (the room's own 480 without). False when it could not.
   */
  stageHelp(opts: { owner: number; name: string; side: 0 | 1; units: UnitKind[]; travel?: number }): boolean;
  /** The force this page sent to help a friend in a live battle, as the panels show it. */
  getHelp(): HelpView | null;
  /** Send units to help a friend in a live battle on now, as the picker does: null when it went, else why not. */
  sendHelp(battle: string, ally: number, units: { id: number; kind: UnitKind }[]): Promise<string | null>;
  /** The stand-in lets a held battle (`stageLive` with `hold`) go on, or holds it at a step from now. */
  liveRelease(hold?: number): void;
  /** The stand-in room hands this page's side over (it stays handed over until the player takes command). */
  liveHandOver(ignoreJoins?: number): boolean;
  /** The stand-in's other combatant (side 0 attackers, 1 defenders) gives an order. */
  liveSay(side: 0 | 1, order: OrderRequest): boolean;
  /** Battles on in the region that this page could watch. */
  getLiveRunning(): LiveRunning[];
  /** Watch one of them, as the Watch buttons do (the map opens). */
  watchLive(id?: string): boolean;
  /** Open the battle map, as its key does: false when there is no live battle to show. */
  openBattleMap(): boolean;
  /** The battle map as it stands: what is chosen and armed, what it last said, the battle's strength. */
  battleMap(): BattleMapReport;
  /**
   * Where things are on the battle map, as page coordinates to click: this side's units, the other
   * side's, and the buildings (with their state, and whether they are what the attackers aim at).
   */
  battleMapPoints(): BattleMapPoints | null;
  /** Open (or close) a panel by name, as its button does. */
  openPanel(name: string): void;
  /** Change photo mode's settings directly (dev scenes). */
  setPhoto(patch: Partial<PhotoState>): void;
  /** Seasons and weather (M22): force a look on screen (null for the city's own), and read it. */
  setWeatherLook(look: Partial<WeatherLook> | null): void;
  getWeather(): {
    sim: CityStats['weather'];
    look: WeatherLook;
    particles: number;
    strikes: number;
    overcast: number;
    fog: number;
  };
  /** Live audio state: context running, effects played, ambient mix and scheduled events. */
  getAudio(): {
    running: boolean;
    played: Record<string, number>;
    ambient: { mix: AmbientMix; events: Record<string, number> } | null;
  };
}

declare global {
  interface Window {
    __game?: TestApi;
  }
}

/** `?room=<design>&hour=&season=&weather=&snow=&high=&roomSeed=`: a design's room, with made-up people in it. */
export function roomFromAddress(game: Game, params: URLSearchParams): void {
  const design = params.get('room');
  if (!design) return;
  const n = (key: string) => (params.has(key) ? Number(params.get(key)) : undefined);
  const high = n('high');
  game.goInside({
    pretend: {
      design,
      seed: n('roomSeed'),
      high,
      when: {
        hour: n('hour') ?? 11,
        season: (params.get('season') ?? 'summer') as When['season'],
        weather: (params.get('weather') ?? 'clear') as When['weather'],
        snow: n('snow'),
        high,
      },
    },
  });
}

export function installTestApi(game: Game): TestApi {
  /** Where a dev-gallery building sits: on the highest ground under its footprint, as the sim seats lots. */
  const seat = (x: number, z: number, W: number, D: number): number => {
    let y = 0;
    for (let i = 0; i <= 8; i++)
      for (let j = 0; j <= 8; j++) y = Math.max(y, game.world.heightAt(x + (W * i) / 8, z + (D * j) / 8));
    return y;
  };
  /** Colours in the frame: lit windows, white, mean brightness (sampled every fourth pixel). */
  /** The part of the drawing buffer (x, y from the bottom left, w, h) a box in the world covers, or all of it. */
  const screenRect = (box?: Box): [number, number, number, number] => {
    const r = game.renderer;
    const gl = r.renderer.getContext();
    const [W, H] = [gl.drawingBufferWidth, gl.drawingBufferHeight];
    if (!box) return [0, 0, W, H];
    const ground = Math.max(0, game.world.heightAt(box.x, box.z));
    let [a, b, c, e] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const sx of [-0.5, 0.5])
      for (const sz of [-0.5, 0.5])
        for (const y of [0, box.h]) {
          const v = new Vector3(box.x + sx * box.w, ground + y, box.z + sz * box.d).project(r.camera);
          [a, b] = [Math.min(a, ((v.x + 1) / 2) * W), Math.min(b, ((v.y + 1) / 2) * H)];
          [c, e] = [Math.max(c, ((v.x + 1) / 2) * W), Math.max(e, ((v.y + 1) / 2) * H)];
        }
    const [x0, y0] = [Math.max(0, Math.floor(a)), Math.max(0, Math.floor(b))];
    return [x0, y0, Math.max(1, Math.min(W, Math.ceil(c)) - x0), Math.max(1, Math.min(H, Math.ceil(e)) - y0)];
  };
  const stats = (full: boolean, box?: Box) => {
    const r = game.renderer;
    const gl = r.renderer.getContext();
    const [x0, y0, w, h] = screenRect(box);
    if (full) r.frame(0);
    else {
      r.renderer.setRenderTarget(null);
      r.renderer.render(r.scene, r.camera);
    }
    const px = new Uint8Array(w * h * 4);
    gl.readPixels(x0, y0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    let warm = 0;
    let white = 0;
    let lum = 0;
    let n = 0;
    for (let i = 0; i < px.length; i += 16) {
      const [red, green, blue] = [px[i]!, px[i + 1]!, px[i + 2]!];
      // A lit window: bright, and warmer than white.
      if (red > 215 && green > 185 && blue < green - 12 && blue > 110) warm++;
      if (red > 215 && green > 215 && blue > 215) white++;
      lum += 0.299 * red + 0.587 * green + 0.114 * blue;
      n++;
    }
    return { warm: warm / n, white: white / n, lum: lum / n / 255 };
  };
  const shared = { checksums: [] as [number, string][], applied: 0, late: 0, listening: false };
  const api: TestApi = {
    ready: true,
    street: streetTests(game),
    getNet: () => {
      const mp = game.net;
      if (!mp) return null;
      const s = mp.session;
      return {
        code: mp.code,
        invite: mp.invite,
        kind: mp.kind,
        state: s.state,
        you: s.you,
        host: s.isHost,
        pacer: s.room?.pacer ?? 0,
        speed: s.room?.speed ?? 0,
        locked: s.room?.locked ?? false,
        tick: game.client.tick,
        allowed: s.allowed,
        waitingFor: s.waitingFor,
        players: s.players.map((p) => ({
          id: p.id,
          name: p.name,
          color: p.color,
          online: p.online,
          joining: p.joining,
          host: p.host,
        })),
        sent: { ...s.sent },
        received: { ...s.received },
        tickMsAvg: game.perf.tickMsAvg,
        tickMsMax: game.perf.tickMsMax,
      };
    },
    getTimelapse: async () => {
      const t = game.timelapse;
      const info = t.info();
      const list = async (view: 'wide' | 'orbit') =>
        t.key
          ? (await t.store.frames(t.key, view)).map((f) => ({
              tick: f.tick,
              population: f.population,
              bytes: f.bytes,
            }))
          : [];
      return {
        key: t.key,
        startTick: info?.startTick ?? 0,
        late: info?.late ?? false,
        frames: info?.frames ?? { wide: 0, orbit: 0 },
        bytes: info?.bytes ?? 0,
        lastMs: t.lastMs,
        worstMs: t.worstMs,
        captures: t.captures,
        error: t.error,
        busy: t.busy,
        lastDraw: t.lastDraw,
        stored: { wide: await list('wide'), orbit: await list('orbit') },
      };
    },
    drawRecipes: async (recipes, width, height) => {
      const out: string[] = [];
      await (await BUILDER.load()).picturesOf(recipes, width, height, (i, p) => (out[i] = p));
      return out;
    },
    getBuilder: () => game.builderProbe?.() ?? null,
    goInside: (on, n) =>
      game.goInside(
        'design' in on
          ? {
              pretend: { ...on, when: { hour: 11, season: 'summer', weather: 'clear', ...on.when } },
              ...(on.at === undefined ? {} : { door: { building: on.at }, n: 0 }),
            }
          : { door: on, n },
      ),
    comeOut: () => game.comeOut(),
    getInside: (finger) => game.insideProbe?.(finger) ?? null,
    getMyBuildings: async () => {
      await game.buildings.ready;
      const inCity = game.looksInCity();
      let drawn = 0;
      for (const c of game.world.civics.values()) if (c.look && game.customModel(c.look)) drawn++;
      return {
        models: game.buildings.all().map((m) => ({
          hash: m.hash,
          name: m.name,
          target: m.target,
          size: m.size,
          mine: m.mine,
          bytes: m.bytes.length,
        })),
        inCity,
        drawn,
      };
    },
    showTip: (id) => {
      const tip = TIPS.find((t) => t.id === id);
      if (tip) game.tip = tip;
      game.notify();
      return !!tip;
    },
    celebrate: (index) => game.celebrate(index),
    getFit: () => ({ fits: game.screenFit.fits, aspect: game.renderer.camera.aspect }),
    getTools: () => {
      const p = game.tools.place;
      return {
        active: game.tools.activeId,
        row: game.tools.row,
        place: { armed: p.armed, def: p.def, look: p.look, category: p.category },
      };
    },
    addMyBuilding: async (glb, name, target, mine = true) => {
      const t = cleanTarget(target);
      if (!t) return { ok: false, hash: null, problems: ['no such target'] };
      const r = await game.buildings.add(fromBase64(glb), name, t, mine);
      return r.ok
        ? { ok: true, hash: r.model.hash, problems: [] }
        : { ok: false, hash: null, problems: r.problems.map((p) => p.words) };
    },
    timelapseMusicLevels: async (seconds) => {
      const buf = await renderTimelapseMusic(seconds);
      let peak = 0;
      let sum = 0;
      for (let c = 0; c < buf.numberOfChannels; c++)
        for (const v of buf.getChannelData(c)) {
          peak = Math.max(peak, Math.abs(v));
          sum += v * v;
        }
      const db = (x: number) => Math.round(20 * Math.log10(Math.max(x, 1e-9)) * 10) / 10;
      return { peakDb: db(peak), rmsDb: db(Math.sqrt(sum / (buf.length * buf.numberOfChannels))) };
    },
    setTimelapseStep: (ticks) => {
      game.timelapse.step = ticks;
    },
    captureTimelapse: async () => {
      // (One at a time, as the game's own are: two at once counted as one.)
      while (game.timelapse.busy) await new Promise((r) => setTimeout(r, 5));
      game.timelapse.capture();
    },
    setTimelapseLimits: (perView, cityBytes) => {
      game.timelapse.limits = { perView, cityBytes };
    },
    getMatch: () => {
      const m = game.match;
      const now = performance.now();
      return {
        active: m.active,
        phase: m.phase,
        round: m.round,
        settings: m.settings,
        slot: m.slot,
        host: m.isHost,
        invite: m.invite,
        players: m.info?.players ?? [],
        standings: m.standings().map((r) => ({
          slot: r.slot,
          name: r.name,
          score: r.score,
          me: r.me,
          out: r.out,
          population: r.fig?.population ?? null,
        })),
        result: m.info?.result ?? null,
        timeLeft: m.timeLeft(now),
        started: m.startAt > 0 && now >= m.startAt,
        hash: m.hash,
        reached: m.reached ?? null,
        resultsOpen: m.resultsOpen,
        kept: m.kept,
        cut: m.cut,
        said: m.said.map((x) => ({
          from: x.from,
          ...(x.e !== undefined ? { e: x.e } : {}),
          ...(x.text ? { text: x.text } : {}),
        })),
        tick: game.world.stats.tick,
        speed: game.speed,
        sent: game.region ? { ...game.region.sent } : null,
        received: game.region ? { ...game.region.received } : null,
      };
    },
    getRegion: () => {
      const r = game.region;
      if (!r || !game.regionCode) return null;
      const v = r.view;
      return {
        code: game.regionCode,
        invite: game.regionInvite ?? game.regionCode,
        slot: r.slot,
        state: r.state,
        cities: (v?.cities ?? []).map((c) => ({
          slot: c.slot,
          name: c.name,
          online: c.online,
          population: c.report?.population ?? 0,
          visitable: c.visitable,
        })),
        project: v
          ? {
              total: v.project.total,
              goal: v.project.goal,
              funded: v.project.funded,
              host: v.project.host,
              built: v.project.built,
            }
          : null,
        rules: { ...(v?.rules ?? { war: false, scale: 'skirmish' }) },
        host: r.isHost,
      };
    },
    getForces: () => {
      const f = game.world.forces;
      return f
        ? {
            units: f.units.map((u) => ({ ...u })),
            orders: f.orders.map((o) => ({ ...o })),
            trials: (f.trials ?? []).map((t) => ({ ...t })),
          }
        : null;
    },
    getBattle: () => {
      const f = game.world.battle;
      const w = game.world.stats.war;
      return {
        frame: f
          ? {
              id: f.id,
              step: f.step,
              units: f.units.length,
              wrecks: f.units.filter((u) => u.state === 2).length,
              sides: f.sides.map((s) => ({ name: s.name, alive: s.alive, total: s.total })),
              outcome: f.outcome,
            }
          : null,
        effects: { ...(game.renderer.war?.battle.counts ?? { tracers: 0, puffs: 0 }) },
        drawn: (game.renderer.war?.units.shown ?? []).filter((u) => u.doing === 'battle').length,
        incoming: w?.incoming ? { from: w.incoming.from, arrive: w.incoming.arrive } : null,
        reports: (w?.reports ?? []).map((r) => ({
          id: r.id,
          other: r.other,
          ours: r.ours,
          outcome: r.outcome,
          collapsed: r.collapsed.length,
          civics: r.civics.length,
          lost: Object.values(r.lost).reduce((a, v) => a + (v ?? 0), 0),
          theirLost: r.theirLost,
          aimed: r.away?.objectives.aimed ?? null,
        })),
      };
    },
    getDamage: () => {
      const w = game.world;
      return {
        civics: [...w.civics.values()].filter((c) => c.damage > 0).length,
        rubble: [...w.buildings.values()].filter((b) => b.state === 3).length,
        burning: [...w.buildings.values()].filter((b) => b.fire > 0).length,
        roads: w.disasters.damaged.length,
      };
    },
    getAway: () => ({
      scouting: game.away.scouting ? { ...game.away.scouting } : null,
      viewing: game.viewing?.record.id ?? null,
    }),
    getDiplomacy: () => game.world.stats.war?.diplomacy ?? null,
    getFriendsWar: () => game.friends.snapshot(),
    getRegionHistory: () => {
      const view = game.region?.view;
      const fv = game.friends.view();
      const kept = game.replays.list();
      const marks = game.atomRegion.atoms;
      return {
        state: historyState({
          inRegion: !!view,
          warOn: !!view?.rules?.war,
          events: fv.history.length + marks.length,
        }),
        rows: historyRows(withoutAtomRecord(fv.history, marks), kept).map((r) => ({
          id: r.id,
          at: r.at,
          kind: r.kind,
          text: r.text,
          replay: r.replay ? replayKey(r.replay.from, r.replay.id) : null,
        })),
        atom: {
          id: ATOM_BLOCK_ID,
          lines: atomRecord(marks, {
            names: cityNamer(view?.cities ?? []),
            now: fv.now || Date.now(),
            offset: localOffset,
          }).map((l) => ({ id: atomLineId(l.index), at: l.at, kind: l.kind, first: l.first, text: l.text })),
        },
        kept: kept.map((r) => ({ from: r.from, to: r.to, id: r.id, step: r.step, hash: r.hash })),
        status: Object.fromEntries(
          kept.flatMap((r) => {
            const st = game.replays.statusOf(r.from, r.id);
            return st ? [[replayKey(r.from, r.id), st.state === 'error' ? st.why : st.state]] : [];
          }),
        ),
        check: game.replayCheck ? { ...game.replayCheck } : null,
      };
    },
    watchReplay: (from, id) => game.watchReplay(from, id),
    getResearch: () => game.world.stats.war?.research ?? null,
    stageBattle: async (kind) => {
      const mix: UnitKind[] = [
        'tank',
        'tank',
        'tank',
        'heavytank',
        'heavytank',
        'artillery',
        'artillery',
        'artillery',
        'infantry',
        'infantry',
        'transport',
        'bomber',
        'bomber',
        'fighter',
        'fighter',
        'helicopter',
        'helicopter',
        'helicopter',
        'drone',
        'drone',
        'drone',
        'drone',
        'tank',
        'artillery',
      ];
      const units = kind === 'robot' ? (['windupbot', ...mix.slice(1)] as UnitKind[]) : mix;
      const r = await game.dispatch({ type: 'cheat', cheat: 'raidIn', hours: 0, units });
      return r.ok ? null : r.reason;
    },
    getIntel: () => game.world.stats.war?.intel ?? null,
    getSupers: () => ({
      buildings: game.world.stats.war?.supers ?? null,
      shown: {
        ...(game.renderer.war?.supers.shown ?? { dome: false, bubbles: 0, swirl: false, tower: false }),
      },
      units: (game.world.forces?.units ?? [])
        .filter((u) => UNIT.get(u.kind)?.super)
        .map((u) => ({ id: u.id, kind: u.kind, away: !!u.away, ready: u.ready ?? null, hp: u.hp })),
    }),
    getLedger: () => game.client.query<BudgetReport>({ type: 'budget' }),
    getPeople: () => game.life.people?.report(),
    getNotices: () => game.notifications.map((n) => ({ text: n.text, count: n.count })),
    getPaper: () => game.life.paper?.report(),
    getStickers: () => game.life.stickers?.report(),
    getFestivals: () => festivalsView(game),
    getWaterLife: () => waterView(game),
    getPark: () => parkView(game),
    pickPark: (id) => game.select({ kind: 'park', id }),
    seatAt: (t, gear) => {
      if (game.seat) game.seat.still = t;
      if (gear !== undefined) game.seat?.gears?.pin(gear);
    },
    parkToScreen: (u, v) => parkOnScreen(game, u, v),
    getZoo: () => zooView(game),
    getAtom: () => {
      const st = game.world.stats;
      const a = st.war?.atom ?? null;
      const ns = st.region?.neighbours ?? [];
      return {
        summary: a,
        tab: {
          shown: bombTabShown(a, ns, game.atomRegion.atoms.length),
          selected: game.warTab,
          open: game.panel === 'war' && game.warTab === 'atom',
        },
        hold: game.atomUi.hold
          ? { id: game.atomUi.hold.id, ms: Math.max(0, performance.now() - game.atomUi.hold.since) }
          : null,
        race: a
          ? raceRows(
              st.cityName,
              a,
              ns.map((n) => ({
                id: n.id,
                name: n.name,
                ...(n.player
                  ? { player: { slot: n.player.slot, ...(n.player.atom ? { atom: n.player.atom } : {}) } }
                  : {}),
              })),
              game.atomRegion.atoms,
            )
          : [],
        atoms: [...game.atomRegion.atoms],
        winters: [...game.atomRegion.winters],
        first: game.atomRegion.first || a?.first === true,
        countdown: a?.inbound
          ? countdown(
              a.inbound,
              game.world.displayTick,
              st.war?.supers?.dome ?? null,
              !!st.war?.supers?.blackout,
            )
          : null,
        after: game.atomUi.after ? { ...game.atomUi.after } : null,
        cleanTool: game.tools.activeId === 'cleanup',
        radiationMap: game.overlay.active === 'radiation',
        missile: game.atomUi.canLook,
      };
    },
    openAtomTab: () => game.openWarRoom('atom'),
    getFallout: (x, z) =>
      game.client.query<FalloutQuery>({
        type: 'fallout',
        ...(x !== undefined && z !== undefined ? { x, z } : {}),
      }),
    getWarRoom: () => ({
      open: game.panel === 'war',
      button: !!document.querySelector('[data-testid="open-war"]'),
      hq: game.world.stats.war?.hq ?? null,
      war: !!game.world.stats.war,
    }),
    regionReportNow: async () => {
      await game.region?.reportNow(true);
    },
    netDrop: () => game.net?.session.dropForTest(),
    netPerturb: (kind) => game.client.perturb(kind),
    breakDown: (kind) => game.client.breakDown(kind),
    breakDrawing: (frames) => {
      const r = game.renderer;
      const draw = r.frame.bind(r);
      let left = frames;
      r.frame = (dt) => {
        if (left-- > 0) throw new Error('Broken for a test');
        draw(dt);
      };
    },
    loseGraphics: () => game.renderer.renderer.forceContextLoss(),
    returnGraphics: () => game.renderer.renderer.forceContextRestore(),
    getTutorial: () => {
      const c = game.tutorialCard();
      return {
        step: c?.step.id ?? null,
        index: c?.index ?? -1,
        event: !!c?.event,
        lesson: c?.lesson?.id ?? null,
        away: game.settings.tutorialAway,
        saw: [...game.tutorialSaw],
        held: game.tutorial.heldSpeed,
        speed: game.speed,
      };
    },
    showTutorialStep: (id) => {
      // A picture of the card as it is: nothing ticks it off or interrupts it meanwhile.
      game.tutorial.frozen = true;
      // (In whichever city is open, though the tutorial was begun in another.)
      game.updateSettings({ tutorialCity: game.city.id });
      const k = TUTORIAL.findIndex((t) => t.id === id);
      if (k >= 0) {
        game.tutorial.event = null;
        game.updateSettings({ tutorialStep: k, tutorialAway: false });
        return true;
      }
      const ev = TUTORIAL_EVENTS.find((t) => t.id === id);
      if (!ev) return false;
      game.tutorial.event = ev;
      game.notify();
      return true;
    },
    // Problem reports (M41): a deliberate error, a rejected promise, and what the reporter has done.
    throwError: (message = 'A deliberate test error') => {
      setTimeout(() => {
        throw new Error(message);
      }, 0);
    },
    rejectPromise: (message = 'A deliberate rejected promise') => {
      void Promise.reject(new Error(message));
    },
    getReports: () => {
      const r = game.reporter;
      return r
        ? {
            ...r.stats,
            waiting: r.waiting,
            canSend: r.canSend,
            last: r.last
              ? { ...r.last, shot: r.last.shot ? `${r.last.shot.length} chars` : undefined }
              : null,
          }
        : null;
    },
    flushReports: () => game.reporter?.flush(true),
    lockstepShare: (player) => {
      if (!shared.listening) {
        shared.listening = true;
        game.client.onShared((m) => {
          if (m.type === 'checksum') shared.checksums.push([m.tick, m.sum]);
          else if (m.type === 'applied') shared.applied += m.list.length;
          else if (m.type === 'late') shared.late++;
        });
      }
      game.client.share(player, -1);
    },
    lockstepFeed: (events, allow) => game.client.stamped(events, allow),
    lockstepState: () => ({
      tick: game.world.stats?.tick ?? 0,
      behind: game.perf.behind ?? -1,
      checksums: shared.checksums.slice(),
      applied: shared.applied,
      late: shared.late,
    }),
    dispatch: (cmd) => game.dispatch(cmd),
    preview: (cmd) => game.client.preview(cmd),
    getRing: () => game.tools.road.ringPreview(),
    getRoadIslands: () => ({
      islands: game.world
        .roadIslands()
        .list.map((i) => ({ segs: [...i.segs], length: Math.round(i.length) })),
      painted: game.overlay.active === 'traffic' ? [...game.overlay.islandPainted] : [],
      over: [...game.world.roadIslands().over.keys()],
      boats: game.world.joined.map((j) => ({ ...j })),
    }),
    getState: async () => {
      const stats = await game.client.query<CityStats>({ type: 'summary' });
      const w = game.world;
      return {
        ...stats,
        renderStats: game.renderer.lastStats,
        highwayZ: w.netState.nodes.get(w.highway.connect)?.z ?? w.gen.params.highway.connectZ,
        highwayX: w.netState.nodes.get(w.highway.connect)?.x ?? 0,
        railway: w.railway ? { ...w.netState.nodes.get(w.railway.connect)! } : null,
        segments: w.netState.segments.size,
        nodes: w.netState.nodes.size,
        zoned: countZones(game),
        coveragePreview: game.renderer.ghost.coveragePieces,
        coverageMap: game.renderer.coverageMap.pieces,
        options: { ...w.options },
      };
    },
    advance: async (ticks) => {
      const t = await game.client.advance(ticks);
      game.world.displayTick = t;
      return t;
    },
    setCamera: (preset) => game.setCamera(preset, true),
    getCamera: () => ({ ...game.renderer.controller.goal }),
    placeCivic: async (def, near) => {
      const d = CIVIC.get(def);
      if (!d) return null;
      const net = game.world.net;
      // Stations face a railway, tram depots a road with tram track (M20).
      const segs = [...game.world.netState.segments.values()]
        .filter((s) =>
          d.track === 'rail' ? isRail(s.type) : ROAD_TYPES[s.type].access && (!d.tram || s.tram),
        )
        .map((s) => ({ s, mid: net.curve(s.id).pointAt(net.curve(s.id).length / 2) }))
        .sort((a, b) =>
          near
            ? Math.hypot(a.mid.x - near.x, a.mid.z - near.z) - Math.hypot(b.mid.x - near.x, b.mid.z - near.z)
            : a.s.id - b.s.id,
        );
      // Why each try was refused, told once all fail (a spec's console shows it).
      const why = new Map<string, number>();
      for (const { s } of segs) {
        const len = net.curve(s.id).length;
        for (let at = d.w / 2 + 10; at < len - d.w / 2 - 10; at += 8) {
          for (const side of [1, -1] as const) {
            const pose = roadsidePose(net, s.id, at, side, d.d);
            const r = await game.dispatch({ type: 'placeBuilding', def, ...pose });
            if (r.ok) return r.created![0]!;
            why.set(r.reason, (why.get(r.reason) ?? 0) + 1);
          }
        }
      }
      console.warn(
        `placeCivic ${def}: no room. ${[...why].map(([r, n]) => `${r} (×${n})`).join('; ') || 'No road to stand by'}`,
      );
      return null;
    },
    heightAt: (x, z) => game.world.heightAt(x, z),
    ghostGrade: () => ({ ...game.renderer.ghost.gradeStats }),
    getTerrainEdits: () => {
      const d = game.world.terrainDelta;
      let edited = 0;
      let maxCut = 0;
      let maxFill = 0;
      let box: { minX: number; minZ: number; maxX: number; maxZ: number } | null = null;
      for (let i = 0; i < d.length; i++) {
        if (!d[i]) continue;
        edited++;
        maxCut = Math.max(maxCut, -d[i]!);
        maxFill = Math.max(maxFill, d[i]!);
        const x = (i % HEIGHT_RES) * HEIGHT_STEP;
        const z = Math.floor(i / HEIGHT_RES) * HEIGHT_STEP;
        box = box
          ? {
              minX: Math.min(box.minX, x),
              minZ: Math.min(box.minZ, z),
              maxX: Math.max(box.maxX, x),
              maxZ: Math.max(box.maxZ, z),
            }
          : { minX: x, minZ: z, maxX: x, maxZ: z };
      }
      return { edited, box, maxCut, maxFill, version: game.world.terrainVersion };
    },
    segmentAt: (x, z) => {
      const hit = game.world.net.nearestSegment({ x, z }, 20);
      if (!hit) return null;
      const s = game.world.net.segment(hit.seg);
      return {
        id: hit.seg,
        type: s.type,
        name: s.name ?? '',
        oneway: s.oneway ?? 0,
        deck: !!s.deck,
        a: s.a,
        b: s.b,
        tram: !!s.tram,
        high: s.high ?? 0,
        shut: game.world.closedToCars().has(hit.seg),
      };
    },
    junctionAt: (x, z) => {
      const n = game.world.net.nearestNode({ x, z }, 20);
      if (!n) return null;
      return {
        id: n.id,
        arms: game.world.net.segmentsAt(n.id).length,
        roundabout: n.roundabout ?? 0,
        kind: game.world.junctionKind(n.id),
      };
    },
    segVC: (id) => game.world.segVC(id, 1),
    getCars: () =>
      game.renderer.traffic.cars.map((c) => ({
        id: c.id,
        x: c.x,
        z: c.z,
        heading: c.heading,
        waited: c.waited,
        ring: c.ring ? c.ring.node : null,
        seg: c.legs[c.leg]?.seg ?? -1,
        lane: c.lane,
        leg: c.leg,
        legs: c.legs.length,
        t: c.t,
      })),
    getCrossings: () =>
      [...game.renderer.roads.crossings.keys()].map((node) => {
        const n = game.world.netState.nodes.get(node);
        return {
          node,
          x: n?.x ?? 0,
          z: n?.z ?? 0,
          closed: game.renderer.railVehicles.closed.has(node),
          down: game.renderer.crossings.downShare(node),
        };
      }),
    getTrams: () => game.renderer.railVehicles.tramBodies.map((t) => ({ ...t, pts: [...t.pts] })),
    getBuses: () =>
      game.renderer.transit.busPoses.map((b) => ({
        id: b.id,
        x: b.x,
        z: b.z,
        heading: b.heading,
        pitch: b.pitch,
        calling: b.dwell > 0,
      })),
    getWalkers: () =>
      game.renderer.pedestrians.walkers.map((w) => ({
        id: w.id,
        x: w.x,
        z: w.z,
        purpose: w.trip.purpose,
        route: w.legs.reduce((s, l) => s + Math.abs(l.s1 - l.s0), 0),
      })),
    getTransit: () => ({
      stops: game.world.stops.size,
      lines: game.world.lines.map((l) => l.stops.length),
      modes: game.world.lines.map((l) => ({
        mode: l.mode,
        stops: l.stops.length,
        vehicles: l.buses,
        riders: l.riders,
      })),
      freight: game.world.freight.map((f) => ({ id: f.id, trucks: f.trucks })),
      shelters: game.renderer.transit.shelters.map((s) => ({
        ...s,
        tram: !!game.world.stops.get(s.id)?.tram,
      })),
    }),
    getRailVehicles: () => game.renderer.railVehicles.fronts.map((f) => ({ ...f })),
    getUnits: () => (game.renderer.war?.units.shown ?? []).map((u) => ({ ...u })),
    showWarModels: (ids, at, width) => {
      const scene = game.renderer.scene;
      const old = scene.getObjectByName('war-gallery');
      if (old) {
        scene.remove(old);
        old.traverse((o) => (o as ThreeMesh).geometry?.dispose());
      }
      const out: { id: string; x: number; z: number }[] = [];
      if (!ids.length) return out;
      const group = new Group();
      group.name = 'war-gallery';
      const mat = new MeshLambertMaterial({ vertexColors: true });
      let x = at.x;
      let z = at.z;
      let deep = 0;
      for (const id of ids) {
        const site = MILITARY_SITES[id];
        if (!site) continue;
        const [w, d] = site;
        if (x > at.x && x + w > at.x + width) {
          x = at.x;
          z += deep + 10;
          deep = 0;
        }
        const def = { id, model: id, w, d } as unknown as CivicDef;
        const m = buildCivicModel(def, 0);
        const g = new BufferGeometry();
        g.setAttribute('position', new BufferAttribute(m.pos, 3));
        g.setAttribute('normal', new BufferAttribute(m.nrm, 3));
        g.setAttribute('color', new BufferAttribute(m.col, 3));
        const mesh = new ThreeMesh(g, mat);
        const cx = x + w / 2;
        const cz = z + d / 2;
        mesh.position.set(cx, game.world.heightAt(cx, cz), cz);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        group.add(mesh);
        out.push({ id, x: cx, z: cz });
        x += w + 10;
        deep = Math.max(deep, d);
      }
      scene.add(group);
      return out;
    },
    showAtom: async (stage) => {
      game.renderer.bringWar((await WAR_PICTURE.load()).WarPicture);
      game.renderer.war!.atom.stage = stage ? { ...stage } : null;
      await new Promise<void>((resolve) => {
        let k = 0;
        const step = () => (++k >= 3 ? resolve() : requestAnimationFrame(step));
        requestAnimationFrame(step);
      });
      return { ...game.renderer.lastStats.atom };
    },
    getAtomFx: () => ({ ...game.renderer.lastStats.atom }),
    showUnits: (extra) => {
      const w = game.world;
      if (!w.forces) return [];
      let id = 9_900_000 + w.forces.units.length;
      const ids: number[] = [];
      const units = [...w.forces.units];
      for (const e of extra) {
        units.push({ id, kind: e.kind as UnitKind, base: e.base, hp: 1 });
        ids.push(id++);
      }
      w.forces = { ...w.forces, units };
      w.forcesVersion++;
      return ids;
    },
    getLights: () => {
      const { count, pools } = game.renderer.vehicleLights;
      return { points: count, pools: pools.count };
    },
    getPorts: () => ({
      counts: { ...game.renderer.ports.counts },
      shown: game.renderer.ports.shown.map((f) => ({ ...f })),
    }),
    getPaint: () => {
      const w = game.world;
      const work = game.renderer.buildings.paintwork;
      const worn: Record<string, number> = {};
      for (const b of w.buildings.values()) {
        const k = work.of(b) ?? 'built';
        worn[k] = (worn[k] ?? 0) + 1;
      }
      return { city: w.paint, trial: work.trial, busy: work.busy, worn };
    },
    getDress: () => {
      const w = game.world;
      const work = game.renderer.buildings.paintwork;
      const worn: Record<string, number> = {};
      for (const b of w.buildings.values()) {
        const k = work.dressOf(b) ?? 'none';
        worn[k] = (worn[k] ?? 0) + 1;
      }
      return { city: w.dress, trial: work.dressTrial, season: work.season, busy: work.busy, worn };
    },
    tryDress: (dress, district) => {
      const work = game.renderer.buildings.paintwork;
      work.dressTrial =
        dress === undefined ? null : { dress, ...(district === undefined ? {} : { district }) };
    },
    tryPaint: (paint, district) => {
      const work = game.renderer.buildings.paintwork;
      work.trial = paint === undefined ? null : { paint, ...(district === undefined ? {} : { district }) };
    },
    getDistricts: () => {
      const w = game.world;
      const count = new Map<number, number>();
      for (const d of w.districtCells) if (d) count.set(d, (count.get(d) ?? 0) + 1);
      return {
        list: [...w.districts.values()].map((d) => ({
          ...d,
          policies: [...d.policies],
          cells: count.get(d.id) ?? 0,
        })),
        selected: game.districts.selected,
      };
    },
    findCivic: (def) => [...game.world.civics.values()].find((c) => c.def === def)?.id ?? null,
    onShow: (x, z) => {
      const w = game.world;
      const ahead = game.renderer.aheadRoads?.group.children ?? [];
      const road =
        !!w.net.nearestSegment({ x, z }, 2) ||
        ahead.some((m) => {
          const g = (m as Mesh).geometry;
          g.computeBoundingBox();
          const b = g.boundingBox!;
          return x >= b.min.x - 1 && x <= b.max.x + 1 && z >= b.min.z - 1 && z <= b.max.z + 1;
        });
      let zone = -1;
      let near = 36;
      for (const key of w.net.cellsNearPath([{ x, z }], 6)) {
        const b = w.netState.blocks.get(keyBlock(key));
        const c = w.net.cellCenter(keyBlock(key), keyIdx(key));
        const d = (c.x - x) ** 2 + (c.z - z) ** 2;
        if (b && d < near) [zone, near] = [b.zone[keyIdx(key)]!, d];
      }
      const seg = w.net.nearestSegment({ x, z }, 2);
      const of = seg ? w.net.segment(seg.seg) : null;
      return {
        road,
        kind: of ? `${of.type}${of.oneway ? ' one way' : ''}` : '',
        zone,
        stop: [...w.stops.values()].some((st) => Math.hypot(st.x - x, st.z - z) < 8),
        trees: w.trees[Math.floor(z / GRID_CELL) * GRID_RES + Math.floor(x / GRID_CELL)] ?? 0,
        height: w.heightAt(x, z),
        building: [...w.civics.values()].some((c) => Math.hypot(c.x - x, c.z - z) < 3),
        speed: game.speed,
        time: w.displayTick,
        purse: w.stats.treasury - (game.ahead?.spent ?? 0),
        mates: game.renderer.presence.group.children
          .filter((m) => m.visible && (m as Mesh).isMesh)
          .flatMap((m) => [m.position.x, m.position.z]),
      };
    },
    getCivics: () =>
      [...game.world.civics.values()].map((c) => ({
        id: c.id,
        def: c.def,
        x: c.x,
        z: c.z,
        angle: c.angle,
        stage: c.stage,
        look: c.look,
      })),
    getVehicles: () =>
      [...game.renderer.vehicles.positions].map(([id, v]) => ({
        id,
        kind: v.kind,
        phase: v.phase,
        x: v.x,
        z: v.z,
      })),
    setOverlay: async (map) => {
      game.overlay.set(map as never);
      if (map) await game.overlay.refresh();
    },
    residentsNearer: async (x, z, to) => {
      let n = 0;
      for (const b of game.world.buildings.values()) {
        if (b.zone !== 1 || Math.hypot(b.x - x, b.z - z) > Math.hypot(b.x - to.x, b.z - to.z)) continue;
        n += (await game.client.query<BuildingDetails | null>({ type: 'building', id: b.id }))?.pop ?? 0;
      }
      return n;
    },
    getBuildings: () =>
      [...game.world.buildings.values()].map((b) => ({
        id: b.id,
        def: b.def,
        x: b.x,
        z: b.z,
        state: b.state,
        zone: b.zone,
        fire: b.fire,
        flags: b.flags,
      })),
    worldToScreen: (x, z) => {
      const v = new Vector3(x, Math.max(0, game.world.heightAt(x, z)), z).project(game.renderer.camera);
      const rect = game.renderer.canvas.getBoundingClientRect();
      return { x: rect.left + ((v.x + 1) / 2) * rect.width, y: rect.top + ((1 - v.y) / 2) * rect.height };
    },
    roadToScreen: (x, z) => {
      const w = game.world;
      const hit = w.net.nearestSegment({ x, z }, 12);
      const y = hit ? w.roadHeight(hit.seg, hit.s, x, z) : Math.max(0, w.heightAt(x, z));
      const v = new Vector3(x, y, z).project(game.renderer.camera);
      const rect = game.renderer.canvas.getBoundingClientRect();
      return { x: rect.left + ((v.x + 1) / 2) * rect.width, y: rect.top + ((1 - v.y) / 2) * rect.height };
    },
    hash: () => game.client.query<string>({ type: 'hash' }),
    landHash: () => {
      const w = game.world;
      const past = [-300, 700, 2400].flatMap((x) => [-200, 900, 2300].map((z) => w.gen.height(x, z)));
      let h = 0x811c9dc5;
      for (const a of [w.heights, w.trees, w.ore, w.oil, w.groundwater, Float32Array.from(past)])
        for (const b of new Uint8Array(a.buffer, a.byteOffset, a.byteLength))
          h = Math.imul(h ^ b, 0x01000193);
      return (h >>> 0).toString(16).padStart(8, '0');
    },
    setSpeed: (s) => {
      game.openedStill = false;
      game.setSpeed(s);
    },
    getPerf: () => ({
      tickMsAvg: game.perf.tickMsAvg,
      tickMsMax: game.perf.tickMsMax,
      ticksPerSecond: game.perf.ticksPerSecond,
      droppedTicks: game.perf.droppedTicks,
      fps: game.fps,
      frameMs: game.frameMs,
    }),
    recordFrames: (ms) =>
      new Promise((resolve) => {
        game.frameSamples = [];
        setTimeout(() => {
          const s = game.frameSamples ?? [];
          game.frameSamples = null;
          resolve({ interval: s.filter((_, i) => i % 2 === 0), work: s.filter((_, i) => i % 2 === 1) });
        }, ms);
      }),
    waitFrames: async (n) => {
      // (A picture waits for the kit's buildings in it to be made: src/client/designs.ts.)
      await designs.settled();
      await new Promise<void>((resolve) => {
        game.renderer.flushBuildings();
        let k = 0;
        const step = () => (++k >= n ? resolve() : requestAnimationFrame(step));
        requestAnimationFrame(step);
      });
    },
    getDesigns: () => designs.state(),
    landAhead: () => game.world.beyond.at / SCENERY_RES ** 2,
    errors: [],
    renderSounds,
    pickAt: (x, y) => game.renderer.pick(x, y),
    getDisasters: () => game.world.disasters,
    getSilly: () => sillyView(game.world, game.renderer.silly.stats),
    getDig: () => digView(game),
    getHome: () => homeView(game),
    getHighStreet: () => highView(game),
    setSettings: (patch) => {
      game.updateSettings(patch);
      return game.renderer.tiltShift.frames;
    },
    renderBreakdown: () =>
      game.renderer.scene.children.map((o, i) => {
        let meshes = 0;
        let shadow = 0;
        o.traverseVisible((m) => {
          const mesh = m as Mesh & { count?: number; isMesh?: boolean; isPoints?: boolean };
          if (!(mesh.isMesh || mesh.isPoints)) return;
          if (mesh.count === 0) return;
          meshes++;
          if (mesh.castShadow) shadow++;
        });
        return { name: o.name || `${o.type}#${i}`, meshes, shadow };
      }),
    memoryBreakdown: () => {
      const seen = new Set<unknown>();
      const MB = 1048576;
      return game.renderer.scene.children.map((o, i) => {
        let cpu = 0;
        let gpu = 0;
        let geometries = 0;
        const objects: [number, number] = [0, 0];
        o.traverse((m) => {
          objects[0]++;
          if (m.matrixAutoUpdate) objects[1]++;
          const mesh = m as Mesh & { instanceMatrix?: { array: ArrayLike<number> & { byteLength: number } } };
          const g = mesh.geometry;
          if (!g || seen.has(g)) return;
          seen.add(g);
          geometries++;
          const arrays = [...Object.values(g.attributes), ...(g.index ? [g.index] : [])];
          for (const a of arrays) {
            // (What is interleaved is one buffer. And a block's arrays are let go once they are on the graphics
            // chip (`releaseAfterUpload`): what is there is reckoned from how many there were.)
            const { data } = a as { data?: { array: Float32Array; count: number; stride: number } };
            if (data && seen.has(data)) continue;
            if (data) seen.add(data);
            const { array, count } = data ?? (a as BufferAttribute);
            cpu += array.byteLength;
            gpu += count * (data?.stride ?? (a as BufferAttribute).itemSize) * array.BYTES_PER_ELEMENT;
          }
          const im = mesh.instanceMatrix?.array;
          if (im && !seen.has(im)) {
            seen.add(im);
            cpu += im.byteLength;
            gpu += im.byteLength;
          }
        });
        return {
          name: o.name || `${o.type}#${i}`,
          cpu: Math.round((cpu / MB) * 10) / 10,
          gpu: Math.round((gpu / MB) * 10) / 10,
          geometries,
          objects,
        };
      });
    },
    setGround: (level) => {
      game.renderer.groundDetail = level;
    },
    setPost: (p) => {
      const post = game.renderer.post;
      if (!p) {
        game.renderer.postOverride = null;
        game.applySettings();
        return;
      }
      post.settings = {
        aoSamples: p.off ? 0 : (p.aoSamples ?? post.settings.aoSamples),
        aoBlur: p.aoBlur ?? post.settings.aoBlur,
        glow: p.off ? false : (p.glow ?? post.settings.glow),
        samples: p.samples ?? post.settings.samples,
        aoFar: post.settings.aoFar,
      };
      game.renderer.postOverride = { ...post.settings };
    },
    setShadowTweak: (t) => {
      if (t.reach !== undefined) game.renderer.shadowReach = t.reach;
      if (t.split !== undefined) game.renderer.lighting.shadow.splitRatio = t.split;
      if (t.floor !== undefined) game.renderer.shadowFloor = t.floor;
      if (t.off) game.renderer.setShadows(false);
    },
    groupShown: (name) => game.renderer.scene.children.find((c) => c.name === name)?.visible ?? null,
    showGroup: (name, visible) => {
      const { scene } = game.renderer;
      const o = scene.children.find((c) => c.name === name) ?? scene.getObjectByName(name);
      if (o) o.visible = visible;
    },
    setTone: (mapping, exposure) => {
      game.renderer.toneOverride = { mapping, exposure: exposure ?? 1 };
    },
    setHour: (hour) => {
      game.renderer.studioHour = hour;
    },
    passBreakdown: (within) => {
      const r = game.renderer;
      const three = r.renderer;
      const scene = r.scene;
      const { shadow: sun } = r.lighting;
      // (One group's own parts: alone in the scene, with the lights and the sky.)
      const one = within ? scene.children.find((o) => o.name === within) : null;
      if (within && !one) return [];
      const rest = one ? scene.children.filter((o) => o !== one && o.visible) : [];
      const light = (o: { name: string }) => !!(o as { isLight?: boolean }).isLight || o.name === 'sky';
      for (const o of rest) o.visible = light(o);
      const kids = (one ?? scene).children;
      const was = kids.map((k) => k.visible);
      const auto = three.shadowMap.autoUpdate;
      const draw = (shadow: boolean) => {
        three.shadowMap.autoUpdate = false;
        three.shadowMap.needsUpdate = sun.needsUpdate = shadow;
        three.info.reset();
        three.render(scene, r.camera);
        return { tris: three.info.render.triangles, calls: three.info.render.calls };
      };
      const out: {
        name: string;
        colour: number;
        shadow: number;
        colourCalls: number;
        shadowCalls: number;
      }[] = [];
      try {
        kids.forEach((k, i) => {
          if (!was[i] || (k as { isLight?: boolean }).isLight || k.name === 'sky') return;
          // Only this object (and the lights and sky, which every shader needs).
          kids.forEach((o, j) => {
            o.visible = j === i || (was[j]! && ((o as { isLight?: boolean }).isLight || o.name === 'sky'));
          });
          const colour = draw(false);
          const both = draw(true);
          out.push({
            name: k.name || `${k.type}#${i}`,
            colour: colour.tris,
            shadow: both.tris - colour.tris,
            colourCalls: colour.calls,
            shadowCalls: both.calls - colour.calls,
          });
        });
      } finally {
        kids.forEach((k, i) => (k.visible = was[i]!));
        for (const o of rest) o.visible = true;
        three.shadowMap.autoUpdate = auto;
        three.shadowMap.needsUpdate = sun.needsUpdate = true;
      }
      return out.filter((o) => o.colour || o.shadow);
    },
    drawnPixels: (name) => {
      const r = game.renderer;
      const group = r.scene.children.find((o) => o.name === name);
      if (!group) return 0;
      // Render to the canvas itself (an offscreen target would compile different shader programs)
      // and read it back straight away, sampling every 4th pixel each way.
      const gl = r.renderer.getContext();
      const [w, h] = [gl.drawingBufferWidth, gl.drawingBufferHeight];
      const read = () => {
        r.renderer.setRenderTarget(null);
        r.renderer.render(r.scene, r.camera);
        const px = new Uint8Array(w * h * 4);
        gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
        return px;
      };
      const [visible, autoUpdate] = [group.visible, r.renderer.shadowMap.autoUpdate];
      r.renderer.shadowMap.autoUpdate = false;
      group.visible = false;
      const without = read();
      group.visible = true;
      const shown = read();
      group.visible = visible;
      r.renderer.shadowMap.autoUpdate = autoUpdate;
      let n = 0;
      for (let y = 0; y < h; y += 4)
        for (let x = 0; x < w; x += 4) {
          const i = (y * w + x) * 4;
          const d =
            Math.abs(shown[i]! - without[i]!) +
            Math.abs(shown[i + 1]! - without[i + 1]!) +
            Math.abs(shown[i + 2]! - without[i + 2]!);
          if (d > 24) n++;
        }
      return n;
    },
    inspectGroup: (name) => {
      const group = game.renderer.scene.children.find((o) => o.name === name);
      const out: ReturnType<TestApi['inspectGroup']> = [];
      group?.traverse((o) => {
        const m = o as Mesh;
        if (!m.isMesh) return;
        const g = m.geometry;
        const s = g.boundingSphere;
        const tris = (g.index ? g.index.count : (g.getAttribute('position')?.count ?? 0)) / 3;
        out.push({
          name: m.name,
          visible: m.visible,
          triangles: Math.round(tris),
          sphere: s ? [s.center.x, s.center.y, s.center.z, s.radius] : null,
          material: (m.material as { type?: string }).type ?? '?',
        });
      });
      return out;
    },
    getShell: () => ({
      mode: game.mode,
      screens: [...game.screens],
      menu: game.menuSub,
      slot: game.slot,
      settings: { ...game.settings },
      applied: {
        pixelRatio: game.renderer.renderer.getPixelRatio(),
        shadows: game.renderer.renderer.shadowMap.enabled,
        fogScale: game.renderer.fogScale,
        uiScale: getComputedStyle(document.documentElement).getPropertyValue('--ui-scale').trim(),
        edgeScroll: game.renderer.controller.edgeScroll,
        pointer: game.renderer.controller.pointerDevice,
        detected: game.renderer.controller.detected,
        ao: game.renderer.post.settings.aoSamples,
        aoBlur: game.renderer.post.settings.aoBlur,
        glow: game.renderer.post.settings.glow,
        samples: game.renderer.post.settings.samples,
        cascades: game.renderer.lighting.shadow.splitRatio === Infinity ? 1 : 2,
        ground: game.renderer.groundDetail,
      },
      randomDisasters: game.randomDisasters,
      tip: game.tip?.id ?? null,
      build: BUILD_ID,
      app: {
        waiting: game.updates.waiting,
        offlineReady: game.updates.offlineReady,
        controlled: !!navigator.serviceWorker?.controller,
        install: game.install.way,
        installed: game.install.installed,
        saves: game.keeper.state,
        savesAsked: game.keeper.asks,
        back: { armed: !!game.backGuard?.armed, caught: game.backGuard?.caught ?? 0 },
        hideSaves: game.hideSaves,
      },
      graphics: { checking: !!game.graphicsCheck, result: game.graphicsResult },
      newCity: { host: game.hostKind, region: game.regionParam },
    }),
    checkForUpdate: () => game.updates.check(),
    autosaveNow: () => game.autosave(performance.now(), true),
    saveList: () => listSlots(),
    slotCity: async (slot) => (await readSlot(slot).catch(() => null))?.meta.cityName ?? null,
    slotSavedAt: async (slot) => (await readSlot(slot).catch(() => null))?.meta.savedAt ?? null,
    getChronicle: () => game.client.query<Chronicle>({ type: 'chronicle' }),
    getSupply: () => game.client.query<SupplyBalance>({ type: 'supply' }),
    getScenario: () => ({
      summary: game.world.stats.scenario,
      brief: game.scenarioBrief,
      end: game.scenarioEnd,
    }),
    getPhoto: () => {
      const r = game.renderer;
      const p = game.photo;
      const cam = r.camera.position;
      return {
        on: !!p,
        state: p ? { ...p } : null,
        hidden: r.photoHidden,
        lens: !!p && (p.dof > 0 || p.tiltShift > 0 || p.grade !== 'natural'),
        fov: r.camera.fov,
        follow: r.controller.follow ? { x: r.controller.follow.x, z: r.controller.follow.z } : null,
        cameraY: cam.y,
        groundY: game.world.heightAt(cam.x, cam.z),
      };
    },
    followNearest: (kinds) => game.followNearest(kinds),
    followBattle: () => game.followBattle(),
    getLive: () => game.live.state(),
    liveOrder: (order) => game.live.order(order),
    stageLive: (role: StageRole, opts) => stageLive(game, role, opts),
    stageHelp: (opts) => stageNow()?.addHelper({ ...opts, color: 0x33aa33 }) ?? false,
    getHelp: () => game.live.helping(),
    sendHelp: (battle, ally, units) => game.live.sendHelp(battle, ally, units),
    liveRelease: (hold) => {
      const st = stageNow();
      if (!st) return;
      if (hold === undefined) st.release();
      else st.hold = hold;
    },
    liveHandOver: (ignore) => stageNow()?.handOver(ignore) ?? false,
    liveSay: (side, order) => stageNow()?.say(side, order) ?? false,
    getLiveRunning: () => game.live.runningBattles(),
    watchLive: (id) => {
      const target = id ?? game.live.runningBattles()[0]?.id;
      return target ? game.watchLive(target) : false;
    },
    openBattleMap: () => game.openBattleMap(),
    battleMap: () => {
      const m = game.battleMap;
      const v = game.live.view();
      const side = sideOfView(v);
      const frame = v ? pictureOf(game, v) : null;
      const states = v ? structStates(frame, structsOf(v.input.layout).length) : [];
      const log = game.live.orderLog();
      return {
        open: game.panel === 'battleMap',
        role: v?.role ?? null,
        side,
        watching: game.live.watchingId(),
        battle: v?.id ?? null,
        selected: [...m.selected],
        armed: m.armed,
        note: m.note,
        zoom: m.zoom,
        centre: m.centre ? { ...m.centre } : null,
        canvas: { ...m.canvas },
        step: frame?.step ?? v?.step ?? 0,
        allow: v?.allow ?? 0,
        handed: v?.handed ?? false,
        over: v?.over ?? false,
        outcome: frame?.outcome ?? null,
        units: {
          own: side === null ? 0 : mapUnits(frame).filter((u) => u.side === side && u.state !== 2).length,
          enemy: side === null ? 0 : mapUnits(frame).filter((u) => u.side !== side && u.state !== 2).length,
        },
        structs: {
          total: states.length,
          damaged: states.filter((x) => x === 1).length,
          fallen: states.filter((x) => x === 2).length,
        },
        log: log.map((e) => ({ ...e })),
        stamped: stageNow()?.stamped.length ?? 0,
      };
    },
    battleMapPoints: () => {
      const v = game.live.view();
      const canvas = document.querySelector<HTMLCanvasElement>('[data-testid="map-canvas"]');
      if (!v || !canvas) return null;
      const m = game.battleMap;
      const mv = fitView(mapBounds(v.input.layout), m.canvas.w, m.canvas.h, m.zoom, m.centre);
      const r = canvas.getBoundingClientRect();
      const frame = pictureOf(game, v);
      const side = sideOfView(v);
      const at = (x: number, z: number) => {
        const p = toScreen(mv, x, z);
        return {
          x: Math.round((r.left + p.x) * 10) / 10,
          y: Math.round((r.top + p.y) * 10) / 10,
          visible: p.x >= 0 && p.y >= 0 && p.x <= mv.w && p.y <= mv.h,
        };
      };
      const list = (mine: boolean) =>
        mapUnits(frame)
          .filter(
            (u) => u.state !== 2 && (side === null ? (u.side === 0) === mine : (u.side === side) === mine),
          )
          .map((u) => ({ id: u.id, kind: u.kind, ...at(u.x, u.z) }));
      const states = structStates(frame, structsOf(v.input.layout).length);
      const aimed = new Set((frame?.targets ?? []).map((t) => t.id));
      return {
        own: list(true),
        enemy: list(false),
        structs: structsOf(v.input.layout).map((s) => ({
          k: s.k,
          kind: s.kind,
          state: states[s.k] ?? 0,
          objective: aimed.has(s.id),
          ...at(s.x, s.z),
        })),
        canvas: { x: r.left, y: r.top, w: r.width, h: r.height },
      };
    },
    openPanel: (name) => game.openPanel(name as Parameters<Game['openPanel']>[0]),
    setPhoto: (patch) => game.setPhoto(patch),
    setWeatherLook: (look) => {
      game.renderer.weatherOverride = look;
      game.renderer.weather.snapNext = true;
    },
    getWeather: () => {
      const w = game.renderer.weather;
      return {
        sim: game.world.stats.weather,
        look: { ...w.look, season: [...w.look.season] as WeatherLook['season'] },
        particles: w.stats.particles,
        strikes: w.stats.strikes,
        overcast: w.overcast,
        fog: w.fog,
      };
    },
    showGallery: (defs, at, variants, states) => {
      const w = game.world;
      const upserts: BuildingData[] = [];
      let id = 9_000_000;
      let z = at.z;
      for (const row of defs) {
        // "R103" on the type's own lot, or "R103@2x3" on a lot of that many cells.
        const [key, size] = row.split('@');
        const def = ZONED_DEFS.get(key!);
        if (!def) continue;
        const [lw, ld] = size ? size.split('x').map(Number) : [def.w, def.d];
        const D = ld! * CELL;
        let x = at.x;
        for (let v = 0; v < variants; v++) {
          const W = lw! * CELL;
          upserts.push({
            id: id++,
            def: key!,
            zone: def.zone,
            density: def.density,
            wealth: def.wealth,
            level: def.level,
            x: x + W / 2,
            z: z + D / 2,
            y: seat(x, z, W, D),
            angle: 0,
            side: 1,
            w: lw!,
            d: ld!,
            state: 1,
            progress: 1,
            variant: v,
            flags: 0,
            fire: 0,
            ...(states?.[v % states.length] ?? {}),
          });
          x += W + 4;
        }
        z += D + 6;
      }
      w.applyFrame({ tick: w.stats.tick, stats: w.stats, buildings: { upserts, removed: [] } });
    },
    standBuildings: (items, from = 0) => {
      const w = game.world;
      const upserts = items.flatMap((it, k): BuildingData[] => {
        const def = ZONED_DEFS.get(it.def);
        if (!def) return [];
        const [W, D] = [it.w * CELL, it.d * CELL];
        return [
          {
            id: 9_100_000 + from + k,
            def: it.def,
            zone: def.zone,
            density: def.density,
            wealth: def.wealth,
            level: def.level,
            x: it.at.x,
            z: it.at.z,
            y: seat(it.at.x - W / 2, it.at.z - D / 2, W, D),
            angle: it.angle ?? 0,
            side: 1,
            w: it.w,
            d: it.d,
            state: 1,
            progress: 1,
            variant: it.variant ?? 0,
            flags: 0,
            fire: 0,
          },
        ];
      });
      w.applyFrame({ tick: w.stats.tick, stats: w.stats, buildings: { upserts, removed: [] } });
    },
    showCivics: (items, at, width) => {
      const w = game.world;
      const upserts: CivicData[] = [];
      let id = 9_700_000;
      let x = at.x;
      let z = at.z;
      let deep = 0;
      for (const it of items) {
        const def = CIVIC.get(it.def) ?? warStandIn(it.def);
        if (!def) continue;
        if (!it.on && x > at.x && x + def.w > at.x + width) {
          x = at.x;
          z += deep + 12;
          deep = 0;
        }
        upserts.push({
          id: id++,
          def: def.id,
          x: it.on?.x ?? x + def.w / 2,
          z: it.on?.z ?? z + def.d / 2,
          y: it.on ? seat(it.on.x - def.w / 2, it.on.z - def.d / 2, def.w, def.d) : seat(x, z, def.w, def.d),
          angle: it.on?.angle ?? 0,
          side: 1,
          access: true,
          fill: it.fill ?? 0,
          out: 0,
          variant: it.variant ?? 0,
          damage: 0,
          flooded: false,
          modules: it.modules ?? [],
          stage: it.stage,
        });
        if (it.on) continue;
        x += def.w + 12;
        deep = Math.max(deep, def.d);
      }
      w.applyFrame({ tick: w.stats.tick, stats: w.stats, civics: { upserts, removed: [] } });
      return upserts.map((c) => ({ id: c.id, def: c.def, x: c.x, z: c.z }));
    },
    setLod: (level) => {
      const f = level === null ? null : ['plain', 'near', 'far', 'sky'].indexOf(level);
      game.renderer.buildings.chunks.force = f;
      game.renderer.civics.chunks.force = f;
      game.renderer.flushBuildings();
    },
    frameStats: () => stats(true),
    framePixels: () => {
      const r = game.renderer;
      const gl = r.renderer.getContext();
      r.frame(0);
      const px = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4);
      gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, px);
      return px;
    },
    pixelStats: (box) => stats(false, box),

    compareLod: (a, b, box) => {
      const r = game.renderer;
      const gl = r.renderer.getContext();
      const [x0, y0, w, h] = screenRect(box);
      const levels = ['plain', 'near', 'far', 'sky'];
      const read = (level: 'near' | 'far' | 'sky' | null) => {
        const f = level === null ? null : levels.indexOf(level);
        r.buildings.chunks.force = f;
        r.civics.chunks.force = f;
        r.buildings.update(r.buildings.uniforms.uNight.value);
        r.flushBuildings();
        r.renderer.setRenderTarget(null);
        r.renderer.render(r.scene, r.camera);
        const px = new Uint8Array(w * h * 4);
        gl.readPixels(x0, y0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
        return px;
      };
      const was = r.buildings.chunks.force;
      const A = read(a);
      const B = read(b);
      r.buildings.chunks.force = was;
      r.civics.chunks.force = was;
      r.buildings.update(r.buildings.uniforms.uNight.value);
      r.flushBuildings();
      let changed = 0;
      let sum = 0;
      let n = 0;
      for (let y = 0; y < h; y += 2)
        for (let x = 0; x < w; x += 2) {
          const i = (y * w + x) * 4;
          const d =
            Math.abs(A[i]! - B[i]!) + Math.abs(A[i + 1]! - B[i + 1]!) + Math.abs(A[i + 2]! - B[i + 2]!);
          if (d > 24) changed++;
          sum += d / 3;
          n++;
        }
      return { changed: changed / n, mean: sum / n };
    },
    getNeighbours: () => {
      const r = game.renderer.buildings;
      const w = game.world;
      // Finished buildings (not being built, not rubble) and the model each is drawn with.
      const done = [...w.buildings.values()].filter((b) => b.state === 1 || b.state === 2);
      const model = new Map(done.map((b) => [b.id, r.model(b)]));
      let pairs = 0;
      let identical = 0;
      for (const b of done) {
        const reach = 4 * CELL + 2;
        for (const id of w.bldHash.query({
          minX: b.x - reach,
          minZ: b.z - reach,
          maxX: b.x + reach,
          maxZ: b.z + reach,
        })) {
          if (id <= b.id || !model.has(id)) continue;
          const o = w.buildings.get(id)!;
          if (!touching(b, o)) continue;
          pairs++;
          if (model.get(id) === model.get(b.id) || r.appearance(o) === r.appearance(b)) identical++;
        }
      }
      return { pairs, identical, looks: new Set(model.values()).size };
    },
    carColours: () => game.renderer.traffic.colourStats(),
    getZoneLook: () => game.renderer.zones.stats(),
    getStreets: () => {
      let zebra = 0;
      let giveWay = 0;
      for (const p of game.renderer.roads.paint.values()) {
        zebra += p.zebra;
        giveWay += p.giveWay;
      }
      const sp = game.renderer.streetProps;
      return { zebra, giveWay, props: sp.count, propsShown: sp.group.visible };
    },
    getLod: () => ({
      range: game.renderer.buildings.range,
      buildings: game.renderer.buildings.chunks.stats(),
      civics: game.renderer.civics.chunks.stats(),
      rebuilt: game.renderer.buildings.chunks.rebuilt + game.renderer.civics.chunks.rebuilt,
    }),
    getTurning: () => {
      const { buildings, civics } = game.renderer;
      const [a, b] = [buildings.chunks.turning(), civics.chunks.turning()];
      return { ...buildings.turns.time.now, ...buildings.turns.stats(), meshes: [a[0] + b[0], a[1] + b[1]] };
    },
    turnsCost: (frames) => {
      const r = game.renderer;
      const gl = r.renderer.getContext();
      const px = new Uint8Array(4);
      const took = { turning: [[], []] as number[][], still: [[], []] as number[][] };
      for (let i = 0; i < frames; i++) {
        // (One, the other, the other, the one: whatever comes every second frame falls on both.)
        const what = (i + 1) & 2 ? 'turning' : 'still';
        r.buildings.chunks.asStill = what === 'still';
        r.civics.chunks.asStill = what === 'still';
        const t0 = performance.now();
        // (A thirtieth on: far enough for the shadows to be drawn again every time.)
        r.frame(1 / 30);
        took[what][0]!.push(performance.now() - t0);
        // (Reading a point waits for the picture.)
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
        took[what][1]!.push(performance.now() - t0);
      }
      r.buildings.chunks.asStill = false;
      r.civics.chunks.asStill = false;
      // (The mean of the middle half: the clock's ticks are too coarse for one middle frame.)
      const middle = (a: number[]) => {
        const half = a.sort((x, y) => x - y).slice(a.length >> 2, a.length - (a.length >> 2));
        return half.reduce((s, v) => s + v, 0) / half.length;
      };
      const of = ([work, done]: number[][]) => ({ work: middle(work!), done: middle(done!) });
      return { turning: of(took.turning), still: of(took.still) };
    },
    turnOf: (def) => {
      const { buildings, civics } = game.renderer;
      const c = [...game.world.civics.values()].find((c) => c.def === def && civics.row(c.id));
      const i = c ? (civics.model(c).turns ?? []).findIndex((t) => t.by !== 'vane') : -1;
      return i < 0 ? null : angleOf(buildings.turns.row(civics.row(c!.id) + i), buildings.turns.time.now);
    },
    frameLimit: () => game.frameLimit(performance.now()),
    probeTurns: () => probeTurns(game.renderer.buildings.turns),
    designTurns: (id) => {
      const m = handmade.list().find((d) => d.id === id);
      if (!m) return null;
      return {
        turns: m.turns ?? [],
        tris: Array.from(m.triTurn ?? []).reduce((h, t) => (h * 31 + t) % 1000003, 7),
      };
    },
    getModels: () => {
      const r = game.renderer.buildings;
      const tris = (m: ModelData | undefined) => (m ? m.pos.length / 9 : 0);
      return [...game.world.buildings.values()].map((b) => {
        const m = r.model(b);
        return {
          id: b.id,
          def: b.def,
          w: b.w,
          d: b.d,
          look: r.look(b),
          hand: m.hand ?? null,
          triangles: tris(m),
          far: tris(m.far),
          sky: tris(m.sky),
          trees: (m.trees?.length ?? 0) / 3,
        };
      });
    },
    getHandDesigns: () =>
      handmade.list().map((m) => ({
        id: m.id,
        kind: m.kind,
        def: m.def,
        w: m.w,
        d: m.d,
        triangles: m.counts.file,
        show: m.show ?? 0,
      })),
    civicSize: (def) => ({ w: CIVIC.get(def)?.w ?? 0, d: CIVIC.get(def)?.d ?? 0 }),
    loadWarModels: async () => {
      const got = await loadWarModels();
      game.renderer.civics.redraw((def) => CIVIC.get(def)?.category === 'military');
      return got;
    },
    getWarModels: () => {
      const { designs, units } = handmade.warList();
      return { asked: warModelsAsked(), designs: designs.map((m) => m.id), units: units.map((u) => u.id) };
    },
    updateWaiting: () => {
      game.updates.waiting = true;
      game.updates.apply = () => location.reload();
      game.notify();
    },
    showFire: (building, fire) => {
      const b = game.world.buildings.get(building);
      if (b) b.fire = fire;
    },
    showProjects: (at) => {
      const w = game.world;
      const upserts: CivicData[] = [];
      let id = 9_500_000;
      let z = at.z;
      for (const def of [...CIVIC.values()].filter((d) => d.project)) {
        const n = def.project!.stages.length;
        let x = at.x;
        for (let stage = 0; stage <= n; stage++) {
          upserts.push({
            id: id++,
            def: def.id,
            x: x + def.w / 2,
            z: z + def.d / 2,
            y: seat(x, z, def.w, def.d),
            angle: 0,
            side: 1,
            access: true,
            fill: 0,
            out: 0,
            variant: 0,
            damage: 0,
            flooded: false,
            modules: [],
            stage: stage < n ? stage : undefined,
          });
          x += def.w + 12;
        }
        z += def.d + 14;
      }
      w.applyFrame({ tick: w.stats.tick, stats: w.stats, civics: { upserts, removed: [] } });
    },
    getAudio: () => ({
      running: game.audio?.running ?? false,
      played: { ...game.audio?.played } as Record<string, number>,
      ambient: game.audio?.ambient ?? null,
    }),
  };
  window.__game = api;
  return api;
}

/**
 * Dev: a war building the game doesn't have yet (M37, M40) but has a hand-made design loaded, as a
 * stand-in civic on this page only (never the sim's), so `showCivics` can lay it out to look at.
 */
function warStandIn(id: string): CivicDef | undefined {
  const m = handmade.all('civic', id)[0];
  if (!m) return undefined;
  const def: CivicDef = {
    id,
    name: id,
    category: 'military',
    dept: 'defence',
    w: m.w,
    d: m.d,
    cost: 0,
    upkeep: 0,
    blurb: 'A war building not in the game yet (dev).',
    unlockPopulation: 0,
    model: id,
  };
  CIVIC.set(id, def);
  return def;
}

function countZones(game: Game): { R: number; C: number; I: number } {
  const out = { R: 0, C: 0, I: 0 };
  for (const b of game.world.netState.blocks.values()) {
    for (let i = 0; i < b.zone.length; i++) {
      if (!b.valid[i]) continue;
      if (b.zone[i] === 1) out.R++;
      else if (b.zone[i] === 2) out.C++;
      else if (b.zone[i] === 3) out.I++;
    }
  }
  return out;
}
