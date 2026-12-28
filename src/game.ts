import { UNIT, type RegionWarRules, type UnitKind } from './data/war';
import { touchScreen, touchWords } from './client/touchWords';
import { unanswered } from './client/unanswered';
import { AfterCard } from './client/afterCard';
import { BattleFollow } from './client/battleFollow';
import { DOME_NOTICES, buildingNotices } from './client/buildingNotices';
import { ourSide, sideColours } from './render/sideColours';
import { MapEditor } from './client/editor';
import type { SimClient } from './client/simClient';
import { Ahead, type AheadSound } from './client/ahead';
import { ParkOpens, parkMay } from './client/roomForPark';
import { canForesee, speaksOfAhead } from './sim/ahead';
import { showTime } from './client/showTime';
import type { ClientWorld } from './client/world';
import type { GameRenderer } from './render/renderer';
import type { CameraPresetName, CameraPose } from './render/camera';
import type { Command, CommandResult } from './sim/commands';
import type { BudgetReport, WorkerPerf } from './sim/protocol';
import { MONTH_NAMES, SPEED_TICKS_PER_SECOND, dateOf, type Speed } from './sim/time';
import { ToolManager } from './tools/manager';
import { CIVIC, LOOK_HASH } from './data/civic';
import { MILESTONES } from './data/progression';
import { ACHIEVEMENTS } from './data/achievements';
import type { Advice } from './sim/systems/advisors';
import { RegionView } from './client/regionView';
import { DistrictView } from './client/districtView';
import { OverlayController } from './client/overlay';
import { overMap } from './client/overMap';
import { StreetNames } from './client/names';
import { StreetLabels } from './client/labels';
import { FollowHeading, behind } from './client/followHeading';
import { SILLY, isSilly } from './data/silly';
import { SillyFollow, freePart, type Lens, type Watched } from './client/sillyFollow';
import { DigClient } from './client/dig';
import { HomeClient } from './client/home';
import { HighClient } from './client/high';
import { dishOf, sillyNotice, sillyNow, sillyReport, type SillyNow } from './client/sillyWords';
import { watchFunding } from './client/funding';
import type { ToolHint, ToolQuestion } from './tools/tool';
import type { AudioEngine } from './audio/engine';
import { ambientScene } from './audio/scene';
import { outOfRoom } from './client/idb';
import {
  exportSave,
  newSlotId,
  openSave,
  forgetMatchSave,
  keepMatchSave,
  slotInfo,
  writeAutosave,
  writeChallenge,
  writeSlot,
  type SlotInfo,
} from './client/saves';
import { shareOrDownload } from './client/shareFile';
import { loadWarModels } from './client/models';
import { SEAT } from './client/seatPart';
import { STREET } from './client/streetPart';
import { StreetMates } from './client/streetMates';
import { RoomLine } from './net/streetLine';
import type { ParkSeat } from './seat/seat';
import type { Street } from './street/street';
import { formatNumber } from './ui/hooks';
import {
  AwayBattles,
  battlePosted,
  keepBattle,
  keepTown,
  loadBattle,
  loadTown,
  unpostedBattles,
  type BattleRecord,
} from './client/battles';
import { LiveBattles } from './client/liveBattles';
import { Told, adviceKey, seenTo } from './client/adviceNotices';
import { atomEventNotice, ownRaceLine, quietIntel, raceNotice } from './client/atomNotices';
import { BattleMapState } from './client/battleMapState';
import type { BackGuard } from './client/backGuard';
import type { RoomOpening, RoomState } from './ui/inside/stage';
import { awayCaps, BATTLE_BUSY, BATTLE_TAKEN } from './sim/systems/raids';
import type { BattleInput, ForceIn } from './sim/battle/types';
import type { BattleFrame } from './sim/battle/types';
import { recordWin } from './client/scenarioProgress';
import { AppUpdates } from './client/pwa';
import type { AppInstall } from './client/install';
import { SaveKeeper, type PersistentStorage } from './client/keepSaves';
import {
  GRAPHICS_PRESETS,
  GraphicsCheck,
  currentDevice,
  gpuName,
  type CheckResult,
} from './client/graphicsCheck';
import { DEFAULT_FOV, type PhotoView } from './render/renderer';
import type { Tip } from './client/tutorial';
import type { TutorialRunner } from './client/tutorialRunner';
import {
  barsClassWith,
  besideClass,
  clearSpot,
  phoneLayout,
  SHORT_BELOW_REM,
  widthClass,
  type Box,
} from './ui/layout';
import { Multiplayer, relayUrl, signalling } from './net/multiplayer';
import {
  RegionLink,
  raidVerdict,
  type BattleAnswer,
  type BattleMeta,
  type OpOn,
  type CityPort,
  type RegionLinkOptions,
} from './net/regionLink';
import { WAR_PICTURE } from './render/warScene';
import { hostingKit } from './net/hub';
import { p2pConnect, wallClock } from './net/p2p';
import type { P2PHost } from './net/p2pHost';
import { webSocketLink, type Link } from './net/link';
import type { RegionMeta, RegionRoom } from '../relay/region';
import { codeKind, formatInvite, inviteProblem, makeCode, makeKey, parseInvite } from '../relay/protocol';
import type { RegionGift, RegionReport } from './sim/systems/region';
import { RegionOps, resolveOp } from './client/ops';
import { AtomRegion } from './client/atomRegion';
import { AtomUi, type WarTab } from './client/atomUi';
import { FriendsWarClient } from './client/friendsWar';
import { RegionReplays } from './client/regionReplays';
import { MatchClient, matchCityId, saveMatchSession, type MatchSession } from './client/matchClient';
import { MATCH, type MatchSettings } from './data/match';
import { cleanLooks, lookIds } from './data/looks';
import { replayVerdict, type ReplayVerdict } from './client/regionHistory';
import { BUILD_ID, IS_TEST_BUILD } from './config';
import { isIOS } from './client/platform';
import { markAlive } from './client/alive';
import { BEHIND_FPS, frameCap, frameDue, frameTurn } from './client/frameCap';
import { ScreenFit, screenSize } from './client/screenSize';
import { PageAway } from './client/pageAway';
import { CityHealth, LOOK_MS } from './client/cityHealth';
import { forgetRegionSecret, keepRegionSecret } from './client/profile';
import type { RegionBinding, SaveMeta } from './sim/save';
import { brush, commandShape, doing, shapesMeet } from './net/shapes';
import { Glide, nearTurn } from './render/glide';
import { may, roomRefusal } from './sim/rules';
import { PLAYER_COLORS, type Shape } from '../relay/protocol';
import type { ShelfId } from './builder/catalogue';
import type { PresenceMark } from './render/presence';
import type { Stands } from './render/assets/handmade';
import { ferryDashes } from './render/ferryRun';
import { loadProfile, storedProfile } from './client/profile';
import { places } from './client/places';
import { forgetLastRoom, keepLastRoom } from './client/lastRoom';
import {
  asideSlot,
  AUTO,
  CHALLENGE,
  gamesOwn,
  inFriendsRoom,
  isAutosave,
  isTheTry,
  newCity,
  ownCopy,
  sharedCity,
  type PageCity,
} from './client/autosave';
import { cutWords } from './client/matchWords';
import {
  DRAW_DISTANCE_PARAMS,
  QUALITY_PARAMS,
  loadSettings,
  saveSettings,
  type Settings,
  prefersReducedMotion,
} from './client/settings';
import { typingIn } from './client/keys';
import { Presses } from './client/presses';
import type { RoadTypeId } from './data/roads';
import { atomBeats, blastSounds } from './render/atomFx';
import { forceReportNotice, raidOverNotice } from './ui/raidWords';
import { asSentence, nameInSentence, shelterSentence } from './ui/warWords';
import { seasonNotice, weatherNotice } from './ui/weather';
import type { OverlayResult } from './sim/systems/overlays';
import { relayHttpBase, reportProblem, type Reporter } from './client/reports';
import {
  boardOpen,
  ChallengeClient,
  keepBest,
  keepPosted,
  loadGroups,
  type ChallengeNow,
  type PostReply,
} from './client/challenge';
import type { ChallengeDef } from './data/challenges';
import { TimelapseRecorder } from './client/timelapse';
import { keepOwnName, keptOwnName, ownName, sideName } from './client/sideNames';
import { lifeReady } from './data/cityLife';
import { CityLife } from './client/cityLife';
import { lifeNotice } from './client/lifeNotices';
import { MyBuildings, REGION_MODEL_CHARS } from './client/myBuildings';
import { RoomModels } from './client/roomModels';
import { WorkshopState } from './client/workshopState';
import { SubmitClient } from './client/submissions';
import type { Recipe } from './models/kit/recipe';
import { fitsTarget, targetOfDef, type CustomTarget } from './models/customCheck';
import { Works } from './client/works';
import type { BakedModel } from './models/baked';
import type { PlayerInfo, RoomMsg } from '../relay/protocol';
import { REPORT_CAPS, type ReportDesync } from '../relay/reports';
import { goTo } from './client/goTo';

type Listener = () => void;

/** How long a tool's hint stays after a finger's last touch (ms). */
const TOUCH_HINT_MS = 6000;
/** Tips that are no trouble come this far apart (ms): long enough to try what the last one said. */
const TIP_REST = 45_000;

/** Nobody has read a question that has been up for less than this (ms). */
const UNREAD_MS = 700;

/** What photo mode's camera can ride with (M16). */
export interface FollowTarget {
  kind: 'car' | 'walker' | 'bus' | 'vehicle';
  id: number;
}

/** Photo mode (M16): the view (lens, hour, field of view) plus the panel's own state. */
export interface PhotoState extends PhotoView {
  /** The panel is showing (H hides it for a clear view). */
  panel: boolean;
  /** The city keeps running behind the camera. */
  running: boolean;
  /** Saved photos are 1× or 2× the screen's resolution. */
  scale: 1 | 2;
  follow: FollowTarget | null;
  /** Waiting for a click on something to follow. */
  picking: boolean;
  /** The last photo saved (its size; `shared`: through a phone's share sheet), or why following stopped. */
  saved: { width: number; height: number; bytes: number; shared: boolean } | null;
  note: string | null;
}

let uiScale = 1;

/** The window's width in scaled rem (pixels over 16 times the interface scale). */
export function uiRem(): number {
  return typeof window === 'undefined' ? 120 : screenSize().w / (16 * uiScale);
}

/**
 * Size class of the interface, in scaled rem, for layouts that tighten on narrow screens or at large
 * interface sizes (see `#ui[data-width]` in main.css).
 */
function layoutUi(): void {
  const ui = document.getElementById('ui');
  if (!ui) return;
  const { w, h } = screenSize();
  const rem = w / (16 * uiScale);
  ui.dataset.width = widthClass(rem);
  ui.dataset.bars = barsClassWith(rem, extraTools);
  // Phones (M49): the bars and panels change shape, upright and sideways.
  const coarse = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  phone = phoneLayout(w, h, coarse);
  if (phone) ui.dataset.phone = '';
  else delete ui.dataset.phone;
  ui.dataset.orient = w > h ? 'landscape' : 'portrait';
  // A finger's sizes for sliders, on tablets too.
  ui.toggleAttribute('data-touch', coarse);
  // Held sideways an iPhone keeps both sides clear for its camera, which is only on one: the top of the
  // phone is at the left when it has been turned left (90). The other side is the game's to use.
  const turned = /iPhone/.test(navigator.userAgent) ? window.orientation : undefined;
  if (turned === 90) ui.dataset.island = 'left';
  else if (turned === -90) ui.dataset.island = 'right';
  else delete ui.dataset.island;
  // The menus: what stands beside them, and whether they close up.
  ui.dataset.beside = besideClass(rem, phone);
  ui.toggleAttribute('data-short', !phone && h / (16 * uiScale) < SHORT_BELOW_REM);
}

/** Whether the phone layout is on (M49), as last laid out. */
let phone = false;
export function isPhone(): boolean {
  return phone;
}

/**
 * The part of the map a phone shows beside an open sheet (px): under the top bar (a match's scoreboard, a
 * data map's key), above the sheet upright, between the tools and the sheet sideways. The sheet counts as
 * tall as it may grow: its figures arrive a moment after it opens.
 */
export function freeMap(sheet: HTMLElement): Box {
  const box = (s: string) => document.querySelector(`#ui ${s}`)?.getBoundingClientRect();
  const r = sheet.getBoundingClientRect();
  const { w, h } = screenSize();
  const upright = w < h;
  const over = ['.topbar', '.match-bar', ...(upright ? ['.legend'] : [])];
  const top = Math.max(0, ...over.map((s) => box(s)?.bottom ?? 0));
  const tallest = parseFloat(getComputedStyle(sheet).maxHeight) || r.height;
  return upright
    ? { left: 0, right: w, top, bottom: Math.min(r.top, r.bottom - tallest) }
    : { left: box('.phone-bar')?.right ?? 0, right: r.left, top, bottom: h };
}

/** Toolbar buttons beyond a peaceful city's (M34: the Military category with war on). */
let extraTools = 0;

/** Lay the bars out again for a toolbar with `n` extra buttons. */
export function setExtraTools(n: number): void {
  if (n === extraTools) return;
  extraTools = n;
  layoutUi();
}
if (typeof window !== 'undefined') {
  window.addEventListener('resize', layoutUi);
  // (Turned from one side straight over to the other, the window keeps its size.)
  window.addEventListener('orientationchange', layoutUi);
}

/** Interface size: the UI root scales with a CSS variable (see main.css). */
export function applyUiScale(scale: number): void {
  uiScale = scale;
  document.documentElement.style.setProperty('--ui-scale', String(scale));
  layoutUi();
}

/** Full-screen menus: the main menu and new-game screen, the pause menu and the screens inside it. */
/** The main menu's sub-menus (Menu tidy). */
export type MenuSub = 'play' | 'multiplayer' | 'create';

/** A city's page beyond the menu's (`src/late/town.ts`). */
type Town = typeof import('./late/town');

export type Screen =
  | 'main'
  | 'newGame'
  | 'scenarios'
  | 'pause'
  | 'save'
  | 'load'
  | 'settings'
  | 'maps'
  /** Maps shared with a code: one's own to share, a friend's to play. */
  | 'shareMap'
  | 'friendMap'
  /** Play with friends (M30). */
  | 'friends'
  /** Report a problem (M41). */
  | 'report'
  /** Learn: short lessons on prepared towns (M42). */
  | 'learn'
  | 'match'
  /** This week's challenge (M44). */
  | 'challenge'
  /** Building one of one's own from pieces. */
  | 'builder'
  /** Inside a building (docs/plans/inside.md). */
  | 'inside'
  /** What's new, once after an update (`src/client/news.ts`). */
  | 'news'
  /** Send an idea or a building in, my submissions, accepted ideas (M48). */
  | 'submit';

/** What the builder holds, for the tests: its recipe, the piece in hand, and where each piece is on the screen. */
export interface BuilderState {
  recipe: Recipe;
  hand: number;
  pieces: { p: string; name: string; x: number; y: number; w: number; h: number }[];
  meter: { tris: number; most: number; full: number };
  /** The view's own part of the screen (CSS px). */
  free: { x: number; y: number; w: number; h: number };
  view: { frames: number; writeMs: number; drawMs: number; calls: number; tris: number } | null;
  work: { id: string; name: string; hash: string | null; made?: string } | null;
}

/** A building the builder opens on: one of the player's, a friend's to look at, or a recipe to begin another with. */
export type BuilderOpening =
  | { work: string; civic?: number }
  /** Out of a link: a friend's building's code, not read yet. */
  | { code: string }
  | ({
      name: string;
      target: CustomTarget | null;
      /** The building in the city it came from, which may wear what it becomes. */
      civic?: number;
    } & ({ text: string } | { design: { file: Uint8Array; i: number; copies: Stands[] } }));

/** Something the player has clicked on and is inspecting. */
export interface Selection {
  /**
   * `stop`: a bus or tram stop (M20). `beach`: the sand (City Life), all of it whichever cell (`id`) was clicked.
   * `dig`: the flag where something is down there (there is one).
   */
  kind: 'building' | 'civic' | 'car' | 'walker' | 'road' | 'stop' | 'beach' | 'park' | 'dig';
  id: number;
  /**
   * A road: the spot on it that was clicked, and what road it was, to find it again when a new road's
   * join (or an undo) cuts it into pieces with other ids.
   */
  on?: { x: number; z: number; type: RoadTypeId; name: string | undefined };
}

/**
 * A menu that opens over the city from a button and goes when it is done with: the data maps, the
 * disasters, the weather card, the top bar's More, and a phone's Build and More sheets.
 */
export type Popup = 'maps' | 'disasters' | 'weather' | 'demand' | 'more' | 'build' | 'tools';
/** The ones that open as a sheet above a phone's bottom bar. */
const BAR_SHEETS: ReadonlySet<Popup> = new Set<Popup>(['maps', 'disasters', 'build', 'tools']);

/** An entry in the notification log. */
export interface Notice {
  id: number;
  kind: string;
  text: string;
  tone: 'info' | 'ok' | 'bad';
  at?: { x: number; z: number };
  count: number;
  /** performance.now() of the latest occurrence, and the sim tick. */
  time: number;
  tick: number;
}

/** How the page says that what stood here at the press didn't stand after all, by what it was. */
const AFTER_ALL: Partial<Record<Command['type'], string>> = {
  bulldoze: 'Still there',
  placeBuilding: 'Not built after all',
  moveBuilding: 'Not moved after all',
  undo: 'Not undone after all',
  redo: 'Not redone after all',
  buildPark: 'Not built after all',
  placeRide: 'Not built after all',
  moveRide: 'Not moved after all',
  setCoaster: 'Not changed after all',
  removeRide: 'Still there',
};

/** Main-thread game glue: owns the client, mirror and renderer; the UI and tools talk to this. */
export class Game {
  speed: Speed = 1;
  /** A saved city stands still as it opens, and nobody has set it going or stopped it by hand since: it wakes for whoever goes down into it. */
  openedStill = false;
  perf: WorkerPerf = { tickMsAvg: 0, tickMsMax: 0, ticksPerSecond: 0, droppedTicks: 0 };
  fps = 0;
  frameMs = 0;
  /** Frame interval and work in ms, in pairs, while a benchmark records them (test API `recordFrames`). */
  frameSamples: number[] | null = null;
  debugOpen = false;
  hint: ToolHint | null = null;
  private hintTimer: ReturnType<typeof setTimeout> | null = null;
  /** A tool's question before it acts (P2), shown at the pointer with its two buttons. */
  question: ToolQuestion | null = null;
  /** When it came (`performance.now()`). */
  private askedAt = 0;
  /** It has only just come: a press on the map now was on its way already, and is no answer to it. */
  get unread(): boolean {
    return !!this.question && performance.now() - this.askedAt < UNREAD_MS;
  }
  /**
   * A finger is drawing on the map, or a question stands beside what it drew: whatever comes by itself can wait.
   */
  get handsFull(): boolean {
    return !!this.question || this.renderer.controller.drawnOn;
  }
  /** The kind of pointer last pressed on the map: 'mouse', 'touch' or 'pen' (M49: touch confirms costs). */
  pointerType = 'mouse';
  /** The war room's tab (kept here so a card, a chip or a key can open the room on the Bomb tab). */
  warTab: WarTab = 'forces';
  /** Open side panel (budget, and later data maps, advisors...). */
  panel:
    | 'budget'
    | 'advisors'
    | 'notifications'
    | 'city'
    | 'history'
    | 'goals'
    | 'districts'
    | 'region'
    /** The shared city's room (M30). */
    | 'room'
    /** The map editor's playability check (M24). */
    | 'editorCheck'
    /** The war room (M34), with a military HQ. */
    | 'war'
    /** The battle map (M39): commanding a live battle with a friend, or watching one. */
    | 'battleMap'
    /** My Buildings (M46): the player's own models. */
    | 'buildings'
    /** City Life: the residents followed, the newsstand, the sticker book (`src/ui/Life.tsx`). */
    | 'people'
    | 'paper'
    | 'stickers'
    | null = null;
  /** The panel that was open before the last change, so a double click doesn't bring it back. */
  private panelBefore: Game['panel'] = null;
  /**
   * The pop-up open over the city, one at a time. Kept here, not in the component that draws it, so
   * that Escape, a phone's Back and a press on the map close it first (`ToolManager`).
   */
  popup: Popup | null = null;
  /** The presses so far, for telling the second click of a double click (`ToolManager` notes them). */
  readonly presses = new Presses();
  /** Counts the changes to what is on screen that are drawn at once (`drawNow`). */
  viewChanges = 0;
  /** A scenario's brief, shown when it begins (M18). */
  scenarioBrief = false;
  /** How the scenario ended, shown until the player carries on. */
  scenarioEnd: { won: boolean; stars: number; reason: string; months: number; rules?: string } | null = null;
  /**
   * Keeps what is drawn and laid out to the size on show, whatever the browser said and when: seen to before
   * every frame (`main.ts`). Anything else that goes by the window's size hears of it as a `resize`.
   */
  readonly screenFit: ScreenFit = new ScreenFit(() => {
    layoutUi();
    this.renderer.resize();
    window.dispatchEvent(new Event('resize'));
    this.notify();
  });
  /** Milestone being celebrated (index into MILESTONES), if any. */
  celebration: number | null = null;
  /** Street and neighbourhood names, and their labels on the map. */
  readonly names: StreetNames;
  readonly labels: StreetLabels;
  /** Latest advice from every advisor (refreshed every couple of seconds). */
  advice: Advice[] = [];
  /** Currently inspected building. */
  selected: Selection | null = null;
  toasts: { id: number; text: string; tone: 'info' | 'ok' | 'bad'; at?: { x: number; z: number } }[] = [];
  /** Notification log, newest first (prioritised when shown). */
  notifications: Notice[] = [];
  private noticeId = 1;
  private toastId = 1;
  audio: AudioEngine | null = null;
  /** Random disasters as just chosen here, until the city has heard. */
  private chosenDisasters: boolean | null = null;
  /** Player settings (volumes now; graphics and controls with the game shell). */
  settings: Settings = loadSettings();
  private ambientAt = 0;
  /** When the forces' colour was last looked up (M34). */
  private ownerAt = -Infinity;
  /** 'menu': the main menu over a backdrop map; 'play': a city. */
  /** The main menu, a city, or the map editor (M24). */
  mode: 'menu' | 'play' | 'editor' = 'play';
  /** The map editor, while it's open (M24). */
  editor: MapEditor | null = null;
  /** Open menu screens, innermost last (the pause menu, then save/load/settings inside it). */
  screens: Screen[] = [];
  /**
   * The main menu's open sub-menu (Menu tidy): Play, Multiplayer or Create in place of the main
   * buttons, or null for the main buttons. It stays while a screen opened from it is up, so closing
   * that screen comes back to it.
   */
  menuSub: MenuSub | null = null;
  private speedBeforeMenu: Speed | null = null;
  /** Save slot this city was loaded from or last saved to, and when (performance.now()). */
  slot: string | null = null;
  lastSavedAt = 0;
  saving = false;
  /** When the save being written is done, one way or the other. */
  private saveDone: Promise<void> = Promise.resolve();
  /** Contextual tip on screen, if any. */
  tip: Tip | null = null;
  /** When the last one went (ms). */
  tipGone = -Infinity;
  readonly tools: ToolManager;
  readonly overlay: OverlayController;
  /** Districts on the map while the district tool or panel is open (M21). */
  readonly districts: DistrictView;
  readonly regionView: RegionView;
  /** New versions of the app (the service worker, M15). */
  readonly updates = new AppUpdates(() => this.notify());
  /** Asking the browser to keep the saves (persistent storage). */
  readonly keeper = new SaveKeeper((navigator as { storage?: PersistentStorage }).storage, () =>
    this.notify(),
  );
  /** Saving the city before switching to a new version. */
  updating = false;
  /** Photo mode, while it's on (M16). */
  photo: PhotoState | null = null;
  private photoSpeed: Speed = 1;
  private followLast: FollowHeading | null = null;
  /** The graphics check in progress (first launch, or Settings → Check again), and its last answer. */
  graphicsCheck: GraphicsCheck | null = null;
  graphicsResult: CheckResult | null = null;
  private listeners = new Set<Listener>();
  private lastFrameAt = 0;

  constructor(
    readonly client: SimClient,
    readonly world: ClientWorld,
    readonly renderer: GameRenderer,
    /** Installing the game as an app from the main menu (made before the game, see main.ts). */
    readonly install: AppInstall,
  ) {
    install.onChange = () => this.notify();
    this.ahead = new Ahead(world, renderer.aheadRoads);
    this.wireLive();
    // Each walker and car is one resident (City Life), and nobody is out twice at once. (The town behind the main
    // menu has no residents to ask: they come with a city's page.)
    if (lifeReady('people'))
      renderer.traffic.who = renderer.pedestrians.who = (trip, driving) =>
        this.life.people?.setsOut(trip, driving);
    client.onFrame((diff, perf, speed) => {
      this.world.applyFrame(diff);
      this.ahead.frame(diff);
      for (const [key, r] of diff.ahead?.seen ?? []) {
        this.stood.add(key);
        this.sighted(key, r);
      }
      for (const go of this.onNextFrame.splice(0)) go();
      // A city with war on (M34) has the Military category in its toolbar, and the war models.
      const war = !!diff.stats.war && !this.inMenu();
      setExtraTools(war ? 1 : 0);
      // The main menu's demo town runs quietly.
      if (diff.events && !this.inMenu()) this.onEvents(diff.events);
      // A live battle with a friend (M39): this page tells the region how far the battle has got.
      if (!this.inMenu() && !this.readOnly)
        this.live.frame(diff.stats.war ?? null, diff.events, this.world.battle);
      // A friend's raid on the city that ended (M39): the page tells the region how it went.
      if (diff.events && !this.inMenu() && !this.readOnly) this.friends.events(diff.events);
      if (diff.battle && !this.inMenu()) this.battleSounds(diff.battle);
      // Forces arrived at a neighbour's town (M35): this page fights their battles. In a shared city
      // only the host's page does (a second report would be turned away anyway).
      const exps = diff.stats.war?.expeditions;
      if (exps?.length && !this.inMenu() && !this.readOnly && (!this.net || this.net.session.isHost))
        this.away.check(exps);
      // Operations against friends' cities waiting for the region's verdict (M37): this page asks.
      const ops = diff.stats.war?.intel?.regionOps;
      if (ops?.length && !this.inMenu() && !this.readOnly && !this.net) this.ops.check(ops);
      // A quick match (M43): the clock on screen, Race's target, the timer's end.
      if (!this.inMenu() && !this.readOnly) this.match.frame(diff.stats.tick, diff.stats.population);
      // The city's own race for the atom bomb (M40): the region hears when its stage changes.
      if (!this.inMenu() && !this.readOnly && !this.net) this.atomRegion.frame(diff.stats.war?.atom?.stage);
      if (!this.inMenu() && !this.readOnly) this.life.frame(diff);
      const sel = this.selected;
      if (sel?.kind === 'building' && diff.buildings) {
        if (diff.buildings.removed.includes(sel.id)) this.select(null);
        else if (diff.buildings.upserts.some((b) => b.id === sel.id)) this.select(sel);
      }
      if (sel?.kind === 'road' && diff.net?.removedSegments.includes(sel.id)) this.select(this.sameRoad(sel));
      if (sel?.kind === 'civic' && diff.civics?.removed.includes(sel.id)) this.select(null);
      if (diff.civics?.removed.length) this.tools.place.gone();
      if (diff.net?.removedSegments.length) this.tools.road.gone();
      this.panelGone();
      this.perf = perf;
      // Not `this.speed = speed`: frames queued before a speed change still carry the old one, and
      // would flip the speed buttons back for a moment. Only setSpeed() changes the speed.
      // Keep the smooth display clock close to the authoritative tick.
      // (In a shared city it comes after by itself, a little quicker, from up to four seconds off: `showTime`.)
      const far = this.net ? Math.max(30, SPEED_TICKS_PER_SECOND[this.speed] * 4) : 30;
      if (Math.abs(this.world.displayTick - diff.tick) > far || speed === 0)
        this.world.displayTick = diff.tick;
      this.notify();
    });
    renderer.disasters.onImpact = () => this.audio?.play('boom');
    // The atom bomb's end, as the page shows it (M40 step 11b): a landing's boom and the wind after it,
    // or the dome taking it, each once, with the flash.
    renderer.onBlast = (stopped) => {
      for (const s of blastSounds(stopped))
        if (s.delay) setTimeout(() => this.audio?.play(s.name), s.delay);
        else this.audio?.play(s.name);
    };
    // City Life: the rockets, the band and the crowd, as the page shows them.
    renderer.life.festivals.onSound = (name) => {
      if (!this.inMenu()) this.audio?.play(name);
    };
    // The flying saucer and the giant duck, heard from near by.
    renderer.silly.onSound = (name) => {
      if (!this.inMenu()) this.audio?.play(name);
    };
    // The atom bomb in the sky (M40 step 11b): the countdown card's "Look at the missile".
    this.atomUi.missile = {
      available: () => !!renderer.war?.atom.canLook,
      look: () => {
        // (Following a friend's camera in a shared city would take the view straight back.)
        this.following = 0;
        renderer.war?.atom.look(renderer.controller);
        this.notify();
      },
    };
    // Thunder follows the flash by the time sound takes to cover the distance (M22).
    renderer.weather.onStrike = (distance) =>
      setTimeout(() => this.audio?.play('thunder'), Math.min(4000, (distance / 343) * 1000));
    this.names = new StreetNames(world);
    this.labels = new StreetLabels(this);
    this.tools = new ToolManager(this);
    this.dig = new DigClient(this);
    this.home = new HomeClient(this);
    this.high = new HighClient(this);
    this.high.waits = () => this.home.first || this.dig.first;
    this.overlay = new OverlayController(this);
    this.districts = new DistrictView(this);
    this.regionView = new RegionView(this);
    // Players' own models (M46): drawn when here, and a friend's only with friends' buildings shown.
    renderer.civics.customLook = (hash, def) => this.customModel(hash, def);
    watchFunding(
      world,
      () => client.query<BudgetReport>({ type: 'budget' }),
      (funding) => renderer.civics.paid(funding),
    );
    this.buildings.inUse = () => this.looksInCity();
    this.buildings.onGone = (hash) => this.tools.place.deleted(hash);
    this.watchLooks();
    this.workshop.onChange = () => this.notify();
    this.buildings.onChange = () => {
      this.renderer.civics.redrawLooks();
      this.notify();
    };
    this.works.onUnkept = (w, why) => {
      const full = outOfRoom(why) ? ', which has no room left' : '';
      this.toast(
        `“${w.name}” couldn’t be kept on this device${full}. To keep it, press Done, then Send to a friend, and save its code.`,
        'bad',
        9000,
      );
    };
    this.buildings.onUnkept = (m, why) => {
      // (One from the builder is made again from its pieces: those are what must be kept.)
      if (!m.mine || m.kit !== undefined) return;
      const full = outOfRoom(why) ? ', which has no room left' : '';
      this.toast(
        `“${m.name}” couldn’t be kept on this device${full}. It’s here until you close the game: share its file to keep it.`,
        'bad',
        9000,
      );
    };
    renderer.controller.focus = () => {
      const hw = this.world.gen.params.highway;
      return { x: 260, z: hw.connectZ };
    };
    this.applySettings();
    void this.refreshAdvice();
    setInterval(() => {
      void this.refreshAdvice();
      this.checkGuidance();
    }, 2000);
    client.onStuck = (why) => this.health.stuck(why);
    setInterval(() => this.health.look(performance.now()), LOOK_MS);
    // (Frames carry the live battle's reports while the page is in front; this keeps them coming in
    // a page whose frames the browser slows.)
    setInterval(() => this.live.pump(), 250);
    setInterval(() => this.friends.pump(), 1000);
  }

  subscribe(l: Listener): () => void {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  }

  notify(): void {
    // What the tutorial waits for is noted as it opens, not at the next two-second check (phase 6 end).
    // (Absent while the constructor runs, and on the main menu.)
    this.tutorial?.noteSeen();
    this.listeners.forEach((l) => l());
  }

  /**
   * As `notify`, for a change the player made to what is on screen (a panel, a pop-up, a card, a menu, a
   * tool): every part of the interface draws it now rather than at its next turn, up to half a second
   * later. A panel that stayed drawn after its × was pressed was pressed again.
   */
  drawNow(): void {
    this.viewChanges++;
    this.notify();
  }

  dispatch(cmd: Command): Promise<CommandResult> {
    if (this.readOnly)
      return Promise.resolve({
        ok: false,
        reason: 'You’re visiting a neighbour’s city: nothing can be changed here',
      });
    // A quick match's city is built only while the match plays (M43).
    const matchWhy = this.match.refusal();
    if (matchWhy) return Promise.resolve({ ok: false, reason: matchWhy });
    // In a shared city the room orders every command, so all the players' games apply it alike;
    // until it comes back its outline shows as pending (M31).
    if (!this.net) return this.client.command(cmd);
    return this.toRoom(cmd).answer;
  }

  /**
   * As `dispatch`, for whoever only wants to know that it is done: in a shared city that is as soon as it is
   * on show here, which is at the press. Should the room turn it down after all, the page says so itself.
   */
  act(cmd: Command): Promise<CommandResult> {
    if (!this.net || this.readOnly || this.match.refusal()) return this.dispatch(cmd);
    const { ref, answer } = this.toRoom(cmd);
    if (!ref) return answer;
    const sight = new Promise<CommandResult>((done) => this.sights.set(ref, done));
    return Promise.race([sight, answer]);
  }

  /** Who waits to hear that their command is on show, by its number; and which have heard. */
  private sights = new Map<number, (r: CommandResult) => void>();
  private sightedEarly = new Set<number>();
  /** Which commands on their way have been on show. */
  private stood = new Set<number>();
  /** Who waits for the city's next frame to be on the page. */
  private onNextFrame: (() => void)[] = [];

  /** Send a command to the room, showing here what it does while the answer is on its way. */
  private toRoom(cmd: Command): { ref: number; answer: Promise<CommandResult> } {
    const shape = commandShape(cmd);
    const { ref: key, answer } = this.net!.session.order(cmd);
    if (!key) return { ref: 0, answer };
    if (shape) this.pending.set(key, { shape, at: performance.now() });
    const shown = this.showAhead(key, cmd);
    const told = answer
      .then((r) => {
        // Two players on the same spot: the room's order decided, so say who got there first. (Not of
        // money that has run out or a thing nobody may build yet: that has nothing to do with the spot.)
        if (r.ok || !shape || /^(Not enough money|Unlocks at|Spending over)|let you/.test(r.reason)) return r;
        const t = performance.now();
        const rival = this.recentOthers.find((o) => t - o.at < 6000 && shapesMeet(o.shape, shape));
        const who = rival && this.net?.session.players.find((p) => p.id === rival.by)?.name;
        return who ? { ...r, reason: `${r.reason} (${who} got there first)` } : r;
      })
      .then((r) => {
        shown(r);
        // What it made is named by its numbers: said once the page has it, in the frame right behind the answer.
        // (The road tool looked for its street, found none, and took it for one undone again.)
        if (!r.ok || !r.created?.length) return r;
        return new Promise<CommandResult>((done) => this.onNextFrame.push(() => done(r)));
      })
      .finally(() => this.pending.delete(key));
    return { ref: key, answer: told };
  }

  /**
   * A command from a panel's button or switch. What the city or the room turns down is said, with the reason: a
   * switch that sprang back, or a building that stood after "Bulldoze", said nothing.
   */
  async order(cmd: Command): Promise<CommandResult> {
    const r = await this.dispatch(cmd);
    // (`showAhead` has said it already of a building that was gone from the picture and is back.)
    if (!r.ok && !this.toasts.some((t) => t.text.endsWith(r.reason))) this.toast(r.reason, 'bad');
    return r;
  }

  /** What this player has done and the room hasn't answered yet, already on show (a shared city). */
  readonly ahead: Ahead;

  /**
   * Show what a command does before the room has ordered it, with its sound, if this page's own sim says the
   * city would take it. Returns what to call with the room's answer.
   */
  private showAhead(key: number, cmd: Command): (r: CommandResult) => void {
    let answered = false;
    let sound: AheadSound | null = null;
    const s = this.net!.session;
    // (What the host hasn't let this player do, the room turns down: the sim knows nothing of that.)
    const may = !!s.room && !roomRefusal(s.room.rules, s.you, cmd);
    if (may && Ahead.can(cmd)) {
      const show = (p: CommandResult) => {
        if (answered || !this.net) return;
        sound = this.ahead.show(key, cmd, p);
        if (sound) this.audio?.play(sound);
        if (!this.ahead.shows(key)) return;
        this.stood.add(key);
        // The outline in hand goes: the building itself stands there now.
        if (cmd.type === 'placeBuilding') this.renderer.ghost.showFootprint(null, 'ok');
        this.sighted(key, p, sound);
        this.notify();
      };
      const known = this.client.takeLooked(cmd);
      if (known) show(known);
      else void this.client.preview(cmd, true).then(show);
    }
    // The worker works it out in full, for its next frame. (Asked after the preview, which is of the city without.)
    const full = may && canForesee(cmd) && !speaksOfAhead(cmd);
    if (full) this.client.ahead(key, cmd);
    return (r) => {
      answered = true;
      // (It may be off the map already: a mate's own came first, and there was no room for both.)
      const wasShown = this.stood.delete(key);
      this.ahead.answer(key, r.ok);
      if (full) this.client.ahead(key, null);
      if (r.ok && sound) this.audio?.heard(sound);
      this.sights.delete(key);
      // Whoever was told it was done isn't waiting for this any more. (The road and zone tools say so themselves.)
      const told = this.sightedEarly.delete(key);
      // (Its answer is in the fresh copy of the city this game was sent: what stands there now is what came of it.)
      if (!r.ok && r.info?.inCopy) return;
      if (!r.ok && (told || (wasShown && (cmd.type === 'placeBuilding' || cmd.type === 'bulldoze')))) {
        if (told) this.audio?.play('error');
        this.toast(`${AFTER_ALL[cmd.type] ?? 'Taken back'}: ${r.reason}`, 'bad', 4000);
      }
    };
  }

  /** This player's command is on show: whoever waited for that goes on (its sound has been heard, if it has one). */
  private sighted(key: number, r: CommandResult, sound: AheadSound | null = null): void {
    const go = this.sights.get(key);
    if (!go) return;
    this.sights.delete(key);
    this.sightedEarly.add(key);
    if (sound) this.audio?.heard(sound);
    go(r);
  }

  /** The others' latest commands and where they acted, to explain a clash (M31). */
  private recentOthers: { by: number; shape: Shape; at: number }[] = [];

  /** This player's commands waiting for the room, as outlines (M31). */
  private pending = new Map<number, { shape: Shape; at: number }>();
  /** What this player last told the others about where they are (M31). */
  private here = {
    at: null as [number, number] | null,
    ghost: null as Shape | null,
    ghostAt: 0,
    sentAt: 0,
    camAt: 0,
    last: '',
  };

  /** The pointer moved over the map: where it is on the ground, for the others (M31). */
  pointerAt(clientX: number, clientY: number): void {
    if (!this.net) return;
    const g = this.renderer.controller.screenToGround(clientX, clientY);
    this.here.at = g ? [Math.round(g.x), Math.round(g.z)] : null;
  }

  /**
   * Ready a ping by touch (F11): the next tap on the map points the others there. The room panel
   * closes so the map can be tapped (on a phone it covers most of it).
   */
  armPing(): void {
    if (!this.net) return;
    this.closePanel('room');
    if (this.tools.activeId !== 'ping') this.tools.ping.back = this.tools.activeId;
    this.tools.use('ping');
    this.pingPrompt = this.toast('Tap the map where you want the others to look.', 'info', 4000);
  }
  /** That line, which on a phone lay over the very spot once it had been tapped. */
  private pingPrompt = -1;

  /** Point the others at a spot ("look here"). */
  pingAt(at: { x: number; z: number }): void {
    const mp = this.net;
    if (!mp) return;
    const p: [number, number] = [Math.round(at.x), Math.round(at.z)];
    this.dropToast(this.pingPrompt);
    mp.session.ping(p);
    const me = mp.session.me;
    this.renderer.presence.ping(p, PLAYER_COLORS[me?.color ?? 0], 'You', performance.now());
  }

  /**
   * What the tool in hand is about to do, for the others: what was last asked of the sim, while it is news or
   * a card asks about it, or else the brush (which asks the sim nothing, so the others never saw it).
   */
  private toolGhost(now: number): Shape | null {
    const { ghost, ghostAt } = this.here;
    if (ghost && this.question) return ghost;
    const at = this.renderer.ghost.brushAt();
    if (at) return brush([{ x: at[0], z: at[1] }], at[2]);
    return ghost && now - ghostAt < 1500 ? ghost : null;
  }

  /** A quick reaction for everybody in the room (a goal, mostly): one of a quick match's. */
  cheer(e: number): void {
    const s = this.net?.session;
    if (s?.me && s.cheer(e)) this.showCheer(s.me, e);
  }

  /** Over the ground while a match is on there, or else over the one who sent it. */
  private showCheer(p: PlayerInfo, e: number): void {
    const s = this.net!.session;
    if (this.mates.cheered(p.id, e)) return;
    const match = this.world.stats.festivals?.match;
    const ground = match && this.world.civics.get(match.civic);
    const at: [number, number] | null = ground
      ? [ground.x, ground.z]
      : p.id === s.you
        ? this.here.at
        : (s.presence.get(p.id)?.at ?? null);
    if (at)
      this.renderer.presence.cheer(
        at,
        PLAYER_COLORS[p.color]!,
        `${p.name} ${MATCH.emotes[e]}`,
        performance.now(),
      );
  }

  /** When the way back to the room was last put down for the main menu (`lastRoom.ts`). */
  private roomKept = -Infinity;

  /** Each frame in a shared city: tell the others where this player is, and show where they are. */
  private presenceFrame(now: number): void {
    const mp = this.net;
    const r = this.renderer;
    const { w, h } = this.screenFit.size;
    if (!mp) {
      r.presence.update([], r.camera, w, h, now);
      return;
    }
    const s = mp.session;
    if (now - this.roomKept > 20_000 && s.state === 'playing') {
      this.roomKept = now;
      const host = s.players.find((p) => p.host);
      // (A room in this browser goes with this page: there is no way back to it.)
      if (!mp.host)
        keepLastRoom({
          invite: mp.invite,
          city: this.world.stats.cityName,
          host: s.isHost ? null : (host?.name ?? 'a friend'),
        });
    }
    const here = this.here;
    // (Down in the street, or on a coaster, the others hear of this player another way: `StreetMates`. Their pointer goes.)
    const down = this.street ?? this.seat;
    if (down && here.last !== 'down') {
      s.sendPresence({ at: null, tool: 'select' });
      here.last = 'down';
    }
    const active = this.tools.activeId;
    const tool = active === 'place' ? `place:${this.tools.place.def}` : active;
    if (now - here.sentAt > 250 && !down) {
      const ghost = active === 'select' ? null : this.toolGhost(now);
      const g = r.controller.goal;
      const camDue = now - here.camAt > 600;
      const msg = { at: here.at, tool, ...(ghost ? { ghost } : {}) };
      const key = JSON.stringify(msg);
      if (key !== here.last || camDue) {
        const cam: [number, number, number, number, number] = [
          Math.round(g.x),
          Math.round(g.z),
          Math.round(g.distance),
          Math.round(g.yaw * 1000) / 1000,
          Math.round(g.tilt * 1000) / 1000,
        ];
        s.sendPresence(camDue ? { ...msg, cam } : msg);
        here.last = key;
        here.sentAt = now;
        if (camDue) here.camAt = now;
      }
    }
    const marks: PresenceMark[] = [];
    const t = performance.now();
    for (const p of s.players) {
      if (p.id === s.you || !p.online) continue;
      const pr = s.presence.get(p.id);
      if (!pr || t - pr.heard > 30_000) continue;
      marks.push({
        key: p.id,
        color: PLAYER_COLORS[p.color],
        name: p.name,
        at: pr.at,
        ...(pr.ghost ? { ghost: pr.ghost, doing: doing(pr.tool) } : {}),
      });
    }
    const mine = PLAYER_COLORS[s.me?.color ?? 0];
    // (What already stands there on show gets its outline only when the room is slow to answer.)
    for (const [k, { shape, at }] of this.pending)
      if (!this.ahead.shows(k) || now - at > 700)
        marks.push({ key: -k, color: mine, name: null, at: null, ghost: shape, pending: true });
    r.presence.update(marks, r.camera, w, h, now);
    // Following someone: ride along with their camera, until this player moves theirs in any way (a
    // drag, the wheel, a pinch, the keys).
    if (this.following && r.controller.userMoves !== this.followMoves) this.following = 0;
    if (this.following) {
      const who = s.players.find((p) => p.id === this.following);
      const theirs = s.presence.get(this.following);
      // Whoever was followed has gone (not just a phone that blinked): the view was held where theirs had last been.
      if (!who || (!who.online && t - (theirs?.heard ?? -Infinity) > 30_000)) {
        this.following = 0;
        this.notify();
      }
      // (Their page says where they look now and then: the view glides from one to the next.)
      const cam = this.following ? theirs?.cam : null;
      if (cam) {
        const near = this.theirView.now(now)?.[3] ?? cam[3];
        this.theirView.aim([cam[0], cam[1], cam[2], nearTurn(cam[3], near), cam[4]], now);
      }
      const f = this.following ? this.theirView.now(now) : null;
      if (f) r.controller.setPose({ x: f[0]!, z: f[1]!, distance: f[2]!, yaw: f[3]!, tilt: f[4]! }, false);
    }
  }

  private pingKey: ((e: KeyboardEvent) => void) | null = null;

  /** The room's chat, latest last (M31). */
  chatLog: { name: string; color: number; text: string }[] = [];

  /** The player whose camera this one rides along with (M31), or 0. */
  following = 0;

  /** The camera's count of the player's own moves when following began. */
  private followMoves = 0;
  private theirView = new Glide(650);

  follow(player: number): void {
    this.following = this.following === player ? 0 : player;
    this.theirView.aim(null, 0);
    this.followMoves = this.renderer.controller.userMoves;
    const name = this.net?.session.players.find((p) => p.id === player)?.name;
    if (this.following && name)
      this.toast(`Following ${name}'s view. Move the camera to stop.`, 'info', 3500);
    this.notify();
  }

  // ---------------------------------------------------------------- shared cities (phase 4)

  /** The room this city is shared in, if it is (M30). */
  net: Multiplayer | null = null;
  /** The speed the worker paces a shared city at (the room's), as last told. */
  private workerSpeed: Speed | -1 = -1;
  /** The shared region this city stands in, if it does (M32), and its code. */
  region: RegionLink | null = null;
  regionCode: string | null = null;
  /** A peer-to-peer region's key (F2): its invite carries it, so the code alone finds nothing. */
  regionKey: string | null = null;

  /** What friends type or follow to bring their cities in: the code, and the key for one in a browser. */
  get regionInvite(): string | null {
    return this.regionCode ? formatInvite({ code: this.regionCode, key: this.regionKey }) : null;
  }
  private regionHost: P2PHost | null = null;
  /** The region a peer-to-peer host's browser runs (M43: its record goes with a rematch's reload). */
  private regionHub: RegionRoom | null = null;
  /** Looking round another player's city in the region: nothing can be changed (M32). */
  readOnly = false;
  /** Problem reports (M41): the page's reporter, set at boot (null in tests that make a Game alone). */
  reporter: Reporter | null = null;

  /**
   * A desync in a shared city (M41): the page that fell out of step files a report, and so does the
   * pacer's (whose run agrees with the room by definition, and which, for a city founded on its
   * machine, carries everything a replay needs). Asked of the worker before the catching-up snapshot
   * replaces this run.
   */
  private async reportCityDesync(m: Extract<RoomMsg, { t: 'resync' }>, you: number): Promise<void> {
    const mine = m.player === you;
    if (!mine && m.pacer !== you) return;
    const log = await this.client.desyncLog().catch(() => null);
    const sums = m.sums ?? [];
    const last = sums.at(-1);
    reportProblem(
      'desync',
      {
        message: mine
          ? 'A shared city fell out of step on this machine'
          : 'A shared city fell out of step on another machine (this is the pacer’s side)',
        stack: '',
      },
      {
        desync: {
          where: 'city',
          tick: m.tick ?? last?.[0] ?? 0,
          mine: last ? (mine ? last[2] : last[1]) : '',
          theirs: last ? (mine ? last[1] : last[2]) : '',
          ...(log ? { sums: log.sums, cut: log.cut } : {}),
          theirSums: sums.map(([t, pacer, player]) => [t, mine ? pacer : player] as [number, string]),
          // Checked again by the report's cleaning: founding options without a seed aren't a start.
          ...(log?.start ? { start: log.start as unknown as NonNullable<ReportDesync['start']> } : {}),
          ...(log && !log.cut ? { events: log.events } : {}),
        },
      },
    );
  }
  /** Battles away from the city (M35): fought by this page when the city's forces arrive. */
  readonly away = new AwayBattles({
    query: (q) => this.client.query(q),
    report: async (expedition, result) =>
      (await this.dispatch({ type: 'battleReport', expedition, result })).ok,
    tick: () => this.world.stats.tick,
    changed: () => this.notify(),
    fetchSave: (slot) =>
      this.region ? this.region.fetchSave(slot) : Promise.reject(new Error('Not in a region')),
    reachable: () => (this.region ? this.region.state === 'in' : !this.boundRegion),
    // Out of touch: waits (its region may come back); in no region at all now: nothing will answer.
    postBattle: (slot, input, away) =>
      this.region
        ? this.region.sendBattle(slot, input, away)
        : Promise.resolve(
            this.boundRegion ? null : { kept: false, reason: 'the city is in no region now', again: false },
          ),
    // As the region room would decide it (it has the last word, before the city takes anything).
    mayStrike: (slot) => {
      const link = this.region;
      const c = link?.view?.cities.find((x) => x.slot === slot);
      if (!link?.view || !c) return null;
      const v = raidVerdict(link.view, link.slot, c, link.atWar.has(c.slot));
      return v === 'neutral'
        ? `${c.name} is neutral`
        : v === 'new'
          ? `${c.name} is too young or small to raid, unless it strikes first`
          : v === 'spent'
            ? `${c.name} has taken the region’s raids for today`
            : v === 'absent'
              ? `${c.name}’s player isn’t here, and this region keeps nothing for them`
              : null;
    },
    recall: async (expedition, why) => {
      await this.dispatch({ type: 'recallForce', expedition });
      this.notice(`recalled:${expedition}`, `The force turns for home: ${why}.`, 'info');
    },
    settle: async (expedition, on, force?: ForceIn) =>
      (await this.dispatch({ type: 'battleSettling', expedition, on, ...(force ? { force } : {}) })).ok,
    live: (city, expedition) => this.live.attack(city, expedition),
  });
  /** The battle map's state (M39): units chosen, the order waiting for its target, the zoom. */
  readonly battleMap = new BattleMapState();
  /**
   * Live battles with friends (M39): this page's part in a battle the region room orders between two
   * players' cities, as the defender hosting it in the city's sim or the attacker running it in a worker.
   */
  readonly live: LiveBattles = new LiveBattles({
    now: () => performance.now(),
    city: {
      query: (q) => this.client.query(q),
      preview: (cmd) => this.client.preview(cmd),
      command: (cmd) => this.client.command(cmd),
      save: () => this.client.save(),
      autosave: () => this.saveTo('auto', 'Autosave', true),
      cityName: () => this.world.stats.cityName,
      tick: () => this.world.stats.tick,
      speed: () => this.speed,
      setSpeed: (speed) => this.setSpeed(speed),
      notice: (key, text, tone) => this.notice(key, text, tone),
    },
    store: { keepTown, keepBattle },
    runner: (input, on) => this.away.liveRunner(input, on),
    report: async (expedition, result) =>
      (await this.dispatch({ type: 'battleReport', expedition, result })).ok,
    settle: async (expedition, on, force?: ForceIn) =>
      (await this.dispatch({ type: 'battleSettling', expedition, on, ...(force ? { force } : {}) })).ok,
    fetchSave: (slot) =>
      this.region ? this.region.fetchSave(slot) : Promise.reject(new Error('Not in a region')),
  });
  /**
   * Operations against friends' cities (M37): put to the region by this page, their verdicts handed
   * to the city. Out of touch, they wait; in no region at all, they're turned back (and refunded).
   */
  readonly ops = new RegionOps({
    command: (cmd) => this.dispatch(cmd),
    post: (op) =>
      this.region
        ? this.region.sendOp(op)
        : Promise.resolve(this.boundRegion ? null : { kept: false, reason: 'the city is in no region now' }),
    fetchSave: (slot) =>
      this.region ? this.region.fetchSave(slot) : Promise.reject(new Error('Not in a region')),
    // The atom bomb the region kept at a friend (M40): the city has fired it, and is saved then, so a crash
    // cannot take the firing back while the region holds the bomb as used.
    keep: () => this.saveTo('auto', 'Autosave', true),
    changed: () => this.notify(),
  });
  /**
   * Wars and treaties with friends (M39): this page asks the region for them, mirrors what it says in
   * the city's sim, and tells it how the city's end of a friend's raid went.
   */
  readonly friends: FriendsWarClient = new FriendsWarClient({
    command: (cmd) => this.client.command(cmd),
    query: (q) => this.client.query(q),
    keep: async () => !!(await this.saveTo('auto', 'Autosave', true)),
    notice: (key, text, tone) => this.notice(key, text, tone),
    now: () => performance.now(),
    changed: () => this.notify(),
  });
  /**
   * The atom bomb among friends (M40 step 10): the region's record of it, the winters it began and
   * the first finisher, handed to the city's sim; a friend's cloud over the border; and the city's
   * own race stage told to the region as it changes.
   */
  readonly atomRegion: AtomRegion = new AtomRegion({
    command: (cmd) => this.client.command(cmd),
    now: () => performance.now(),
    changed: () => this.notify(),
  });
  /**
   * The atom bomb on the page (M40 step 11): the card a bomb leaves behind, and the missile the effects
   * (step 11b) hand to the countdown card.
   */
  readonly atomUi: AtomUi = new AtomUi({ notify: () => this.notify() });
  /**
   * The region's replays (M39 step 7): which finished live battles it keeps, and getting one ready for
   * the viewer (the City history panel's Watch buttons).
   */
  readonly replays: RegionReplays = new RegionReplays({
    cityName: () => this.world.stats.cityName,
    tick: () => this.world.stats.tick,
    now: () => Date.now(),
    loadTown,
    keepTown,
    keepBattle,
    changed: () => this.notify(),
  });
  /**
   * A quick match (M43): the match as the region room tells it, the city's clock, the scoreboard, and
   * the rematch's reload into the next round.
   */
  readonly match: MatchClient = new MatchClient({
    matchClock: (c) => this.client.matchClock(c),
    hash: () => this.client.query<string>({ type: 'hash' }),
    tick: () => this.world.stats.tick,
    population: () => this.world.stats.population,
    // The speed buttons show the match's speed while it plays (the player can't change it).
    showSpeed: (playing) => {
      this.speed = playing ? MATCH.speed : 0;
    },
    notify: () => this.notify(),
    rematch: (next) => this.toNextRound(next),
    place: (at) => this.keepMatchPlace(at),
    figures: () => this.client.query<RegionReport>({ type: 'regionReport' }),
    ...(IS_TEST_BUILD ? { log: (line: string) => console.info(`[match] ${line}`) } : {}),
  });
  /** In the battle viewer, a replay of a live battle: how its run ended against the battle as fought. */
  replayCheck: { verdict: ReplayVerdict; step: number; want: number } | null = null;
  /** The battle viewer starts its battle this many frames after the town is first drawn (M35). */
  viewerStart = 0;
  /** Watching a battle away from the city (M35, `?battle=`): its record and the slot to go back to. */
  viewing: { record: BattleRecord; back: string | null } | null = null;
  /** City Life on the page: the residents, the newspaper and the sticker book. */
  readonly life = new CityLife(this);
  /** The city's timelapse (M45): small frames from fixed views, kept on this device as it plays. */
  readonly timelapse = new TimelapseRecorder(this);
  /** Make timelapse's card is open (M45). */
  timelapseCard = false;
  /** That card is making a video: the city behind it is hardly drawn meanwhile (`frameLimit`). */
  makingVideo = false;
  /** Its way out was pressed meanwhile: it stays, and says the video is still being made. */
  timelapseWait = false;
  /** Leave Make timelapse (its Back, Escape, the browser's Back), unless it is making a video. */
  closeTimelapse(): void {
    if (this.makingVideo) this.timelapseWait = true;
    else this.timelapseCard = false;
    this.notify();
  }
  /** The player's own models, and friends' that came with a city or a room (M46). */
  readonly buildings = new MyBuildings();
  /** Models passed between players in a shared city (M46). */
  readonly roomModels = new RoomModels(this);
  /** Buildings made in the builder, or being made. */
  readonly works = new Works();
  /** What the builder opens on: a building of the player's, one to make their own, or (null) its front page. */
  builderOn: BuilderOpening | null = null;

  /** The open builder, as the tests read it (`getBuilder`). */
  builderProbe: (() => BuilderState | null) | null = null;

  /** One step back inside the open builder; false when there is none left to take but out of it. */
  builderBack: (() => boolean) | null = null;

  /** What stands in the open builder, for the lesson about it: how many pieces off each shelf, and any painted. */
  builderNow: (() => { shelves: Partial<Record<ShelfId, number>>; painted: boolean } | null) | null = null;

  openBuilder(on: BuilderOpening | null = null): void {
    this.builderOn = on;
    void this.works.ready;
    if (this.panel === 'buildings') this.closePanel('buildings');
    if (this.screen !== 'builder') this.openScreen('builder');
    else this.drawNow();
  }

  /** Something is open over everything, wherever they are (the wardrobe): its way out. */
  cover: (() => void) | null = null;

  /** The door the player has gone in by, and the open room as the tests read it (`getInside`). */
  insideOn: RoomOpening | null = null;
  insideProbe: ((finger?: readonly [number, number][]) => RoomState) | null = null;
  /** The open room's own way of ending: into the street it was come in from. */
  insideLeave: (() => Promise<void>) | null = null;

  /** Into a building, by a door of it. The city goes on outside, at its own pace or not at all. */
  goInside(on: RoomOpening): void {
    if (!this.walks) return;
    this.insideOn = on;
    if (this.screen === 'inside') return this.drawNow();
    const alone = this.mode === 'play' && !this.net && !this.screens.length;
    this.openScreen('inside');
    if (alone && this.speedBeforeMenu) this.setSpeed(1);
  }
  /** Out onto the street again. */
  comeOut(): void {
    if (this.screen !== 'inside') return;
    if (this.insideLeave) void this.insideLeave();
    else this.closeScreen();
  }

  /** My buildings' tab (M47): the player's models, or the Workshop. */
  buildingsTab: 'mine' | 'workshop' = 'mine';
  /** Where the player is in the Workshop (M47). */
  readonly workshop = new WorkshopState();

  /** Open the Workshop (M47): My buildings on its Workshop tab. */
  openWorkshop(): void {
    this.buildingsTab = 'workshop';
    if (this.panel !== 'buildings') this.openPanel('buildings');
    else this.notify();
  }
  /** The weekly challenge's board (M44); offline (no relay), the challenge still plays. */
  readonly challenges = new ChallengeClient(relayHttpBase(relayUrl()));
  /** Ideas and buildings sent in (M48). */
  readonly submissions = new SubmitClient(relayHttpBase(relayUrl()));
  /** What the Send it in screen opens on: a tab, and a building of the player's to send. */
  submitDraft: { tab: 'send' | 'mine' | 'accepted'; building: string | null } = {
    tab: 'send',
    building: null,
  };

  /** Open Send it in (M48), on a tab or with a building of the player's ready to send. */
  openSubmit(o: { tab?: 'send' | 'mine' | 'accepted'; building?: string } = {}): void {
    this.submitDraft = { tab: o.tab ?? 'send', building: o.building ?? null };
    this.openScreen('submit');
  }
  /** This week's challenge as the board last told it (M44), for the menu and the challenge screen. */
  challengeNow: ChallengeNow | null = null;
  /** In a challenge city: posting its run, and what the board said (M44). */
  challengePost: { busy: boolean; reply: PostReply | null } = { busy: false, reply: null };
  /**
   * Watching a weekly challenge run (M44, `?challengeRun=`): whose, what it claims, where it ends, and
   * once it has, whether it came to the same city.
   */
  watchingRun: {
    id: number;
    name: string;
    week: number;
    score: number;
    end: number;
    rush: boolean;
    result: { ok: boolean; score: number } | null;
  } | null = null;
  /** The region this city stands in, kept in its saves (F6); null when it stands in none. */
  boundRegion: RegionBinding | null = null;

  /** What the page does when a live battle (M39) changes: the panels redraw, and the player is told of a battle. */
  private wireLive(): void {
    this.live.onChange = () => {
      // The map closes with the battle it showed when there is nothing left to show.
      if (this.panel === 'battleMap' && !this.live.view() && !this.live.watchingId()) this.panel = null;
      this.notify();
    };
    this.live.onBegin = (v) => {
      this.battleMap.forBattle(v.id);
      const other = v.role === 'attacker' ? v.input.defender.name : v.input.attacker.name;
      if (v.role === 'attacker')
        this.notice(
          `live-begin:${v.id}`,
          `Your force is fighting in ${other}: a live battle. Command it from the battle map (O).`,
          'info',
        );
      else
        this.notice(
          `live-begin:${v.id}`,
          `${other}’s force is attacking: a live battle. Command your defences from the battle map (O).`,
          'bad',
        );
    };
    this.live.onSpectacle = (b) => {
      const name = (slot: number) =>
        this.region?.view?.cities.find((c) => c.slot === slot)?.name ?? 'A neighbour';
      this.notice(
        `live-spectacle:${b.id}`,
        `${name(b.from)} and ${name(b.to)} are fighting a live battle: you can watch it.`,
        'info',
      );
    };
  }

  /** What a region link needs from this city. */
  private cityPort(): CityPort {
    return {
      command: (cmd) => this.client.command(cmd),
      report: () => this.client.query<RegionReport>({ type: 'regionReport' }),
      save: async () => {
        const s = await this.client.save();
        // The models its buildings wear, so a friend visiting sees them (M46), within the region's cap.
        const models = this.buildings.forSave(this.looksInCity(), REGION_MODEL_CHARS);
        if (models.length) s.meta.models = models;
        // And the lamps, buses and flag the player's sticker book has dressed it in.
        const looks = lookIds(this.life.stickers.record.looks);
        if (looks.length) s.meta.life = { ...s.meta.life, looks };
        return s;
      },
      cityName: () => this.world.stats.cityName,
      gifts: () => this.client.query<RegionGift[]>({ type: 'regionGifts' }),
      thumb: () => this.thumbnail(),
      battle: (input, meta) => this.takeBattle(input, meta),
      op: (o) => this.takeOp(o),
    };
  }

  /**
   * An operation a friend's city made against this one, as the region decided it (M37): the city's
   * own sim takes it once (choosing what a saboteur closes), and the city is saved before the region
   * is told, so closing the page never loses one.
   */
  private async takeOp(o: OpOn): Promise<BattleAnswer> {
    if (this.readOnly) return 'later';
    if (!this.region?.view?.cities.some((c) => c.slot === o.from)) return 'refused';
    // (An atom bomb from a friend (M40) is taken the same way; one that comes while another is still
    // in the air waits in the region and is offered again.)
    const answer = await resolveOp({ command: (cmd) => this.client.command(cmd) }, o);
    if (answer !== 'taken') return answer;
    return (await this.saveTo('auto', 'Autosave', true)) ? 'taken' : 'later';
  }

  /**
   * A battle a friend's city fought against this one (M35): the city as it stands is kept as the
   * replay's backdrop, then its own sim takes the battle: as it happens while the player is here,
   * all at once if it was fought while they were away (the report then waits in the war room).
   * The city is saved before the region is told it has the battle, so closing the page never
   * loses one; a battle offered again (that word was lost) is known and only acknowledged.
   */
  private async takeBattle(input: BattleInput, meta: BattleMeta): Promise<BattleAnswer> {
    if (this.readOnly) return 'later';
    // Only from a city of the region, and named as the region names it.
    const sender = this.region?.view?.cities.find((c) => c.slot === meta.from);
    if (!sender || typeof input !== 'object' || !input?.attacker) return 'refused';
    input = { ...input, attacker: { ...input.attacker, name: sender.name } };
    // Made while the player was away: half the damage, kept that way for the replay (M36).
    if (meta.away && typeof input.caps === 'object' && input.caps) input = awayCaps(input);
    const id = `def-${input.id}`.slice(0, 60);
    // Who sent it (a newcomer or a neutral city refuses friends' raids), and whether the player was
    // away when it came: then it does half the damage (M36).
    const cmd = {
      type: 'battleResolve',
      input,
      mode: meta.late ? 'instant' : 'watch',
      replay: id,
      from: meta.from,
      ...(meta.away ? { away: true } : {}),
      // Counted by the region as bringing a superweapon (M37): the city takes nothing from one not.
      ...(meta.super ? { super: true } : {}),
    } as const;
    const pre = await this.client.preview(cmd);
    if (!pre.ok) {
      if (pre.reason === BATTLE_BUSY) return 'later';
      if (pre.reason === BATTLE_TAKEN)
        return (await this.saveTo('auto', 'Autosave', true)) ? 'taken' : 'later';
      return 'refused';
    }
    try {
      const backdrop = await this.client.save();
      await keepTown(`replay:${id}`, backdrop);
      await keepBattle({
        id,
        city: this.world.stats.cityName,
        other: input.attacker.name,
        tick: this.world.stats.tick,
        input,
        townKey: `replay:${id}`,
        savedAt: new Date().toISOString(),
      });
    } catch {
      /* the replay is a nicety: the battle still counts */
    }
    const r = await this.client.command(cmd);
    if (!r.ok) return r.reason === BATTLE_BUSY ? 'later' : 'refused';
    // A live battle's record for a battle this city hosts finishes the hosted one; when it is not the same
    // battle it takes its place, and says why (M39).
    if (r.info?.standIn === 'replaced')
      console.warn(`[live] ${input.id}: the room’s record took the place of the hosted battle`, r.info.why);
    if (meta.late)
      this.notice(
        `late:${id}`,
        `While you were away, ${input.attacker.name} raided the city${meta.away ? ' (with you away, it did half the damage it could)' : ''}. The war room has the report, and you can watch it.`,
        'bad',
      );
    return (await this.saveTo('auto', 'Autosave', true)) ? 'taken' : 'later';
  }

  /** Battles against friends' cities the region hasn't confirmed it keeps: sent again (M35). */
  private async repostBattles(): Promise<void> {
    const link = this.region;
    if (!link) return;
    for (const r of await unpostedBattles()) if (r.postTo !== undefined) link.sendBattle(r.postTo, r.input);
  }

  /**
   * A picture of the game for "Report a problem" (M41): the 3D view only (the interface is drawn over
   * it, never in it), at most 960 pixels wide, as a JPEG small enough for the report's cap.
   */
  reportShot(): string | null {
    try {
      this.renderer.frame(0);
      const src = this.renderer.canvas;
      if (!src.width || !src.height) return null;
      for (const [width, quality] of [
        [960, 0.72],
        [800, 0.6],
        [640, 0.5],
      ] as const) {
        const c = document.createElement('canvas');
        c.width = Math.min(width, src.width);
        c.height = Math.round((c.width * src.height) / src.width);
        const ctx = c.getContext('2d');
        if (!ctx) return null;
        ctx.drawImage(src, 0, 0, c.width, c.height);
        const url = c.toDataURL('image/jpeg', quality);
        if (url.length <= REPORT_CAPS.shot) return url;
      }
      return null;
    } catch {
      return null;
    }
  }

  /** A small picture of the city as the camera sees it, for the region view; null: it isn't what is before the player. */
  thumbnail(): string | null {
    // (The region keeps the last one, and asks again with the next word of how the city stands.)
    if (!overMap(this)) return null;
    try {
      this.renderer.frame(0);
      const src = this.renderer.canvas;
      const c = document.createElement('canvas');
      c.width = 192;
      c.height = 120;
      const ctx = c.getContext('2d');
      if (!ctx) return null;
      const k = Math.max(c.width / src.width, c.height / src.height);
      const w = src.width * k;
      const h = src.height * k;
      ctx.drawImage(src, (c.width - w) / 2, (c.height - h) / 2, w, h);
      return c.toDataURL('image/jpeg', 0.6);
    } catch {
      return null;
    }
  }

  /** Start a shared region with this city in it (M32), online or from this browser. */
  async startRegion(kind: 'online' | 'p2p', name: string, rules?: RegionWarRules): Promise<boolean> {
    if (this.region || this.net || this.readOnly) return false;
    const code = makeCode(kind);
    const key = kind === 'p2p' ? makeKey() : null;
    try {
      let connect: () => Promise<Link>;
      if (kind === 'online') {
        const url = relayUrl();
        if (!url) throw new Error("Online regions aren't set up yet: start one on this computer instead");
        connect = () => webSocketLink(`${url}/region/${code}?create=1`);
      } else {
        const { MemoryRegionStore, P2PHost, RegionRoom } = await hostingKit();
        const hub = new RegionRoom(code, 'p2p', new MemoryRegionStore(), { now: wallClock });
        this.regionHost = new P2PHost(code, key!, signalling(), null, hub);
        await this.regionHost.listen();
        const host = this.regionHost;
        connect = () => host.connectSelf();
      }
      await this.attachRegion(
        code,
        key,
        connect,
        { create: { name, ...(rules?.war ? { rules } : {}) } },
        kind === 'p2p',
      );
      this.toast(
        `Your region is open: code ${formatInvite({ code, key })}. Friends join it with their own cities.`,
        'ok',
        8000,
      );
      return true;
    } catch (err) {
      this.leaveRegion(false);
      this.toast(err instanceof Error ? err.message : String(err), 'bad', 8000);
      return false;
    }
  }

  /**
   * Bring this city into a shared region by its invite: the code, and the key for one in a browser
   * (M32, F2); as its old self with `rejoin` (see `regionRejoin`, F6), else as a new city.
   */
  async joinRegion(invite: string, rejoin: { slot: number; secret: string } | null = null): Promise<boolean> {
    if (this.region || this.net || this.readOnly) return false;
    const inv = parseInvite(invite);
    const why = inviteProblem(inv);
    if (why) {
      this.toast(why.replace('a room', 'a region'), 'bad', 8000);
      return false;
    }
    const { code, key } = inv!;
    const url = relayUrl();
    const connect: () => Promise<Link> =
      codeKind(code) === 'online'
        ? url
          ? () => webSocketLink(`${url}/region/${code}`)
          : () => Promise.reject(new Error("Online regions aren't set up yet"))
        : () => p2pConnect(code, key!, signalling());
    try {
      // A region in its host's browser is gone while they aren't playing: stop after a few tries (F10).
      await this.attachRegion(code, key, connect, {
        ...(rejoin ? { rejoin } : {}),
        ...(codeKind(code) === 'p2p' ? { giveUpAfter: 3 } : {}),
      });
      this.toast(`${this.world.stats.cityName} joined the region.`, 'ok', 5000);
      return true;
    } catch (err) {
      this.leaveRegion(false);
      this.toast(err instanceof Error ? err.message : String(err), 'bad', 8000);
      return false;
    }
  }

  private async attachRegion(
    code: string,
    key: string | null,
    connect: () => Promise<Link>,
    extra: Partial<RegionLinkOptions>,
    /** The region runs in this browser. */
    hosted = false,
  ): Promise<void> {
    const profile = loadProfile();
    const link = new RegionLink(this.cityPort(), connect, {
      mayor: profile.name,
      color: profile.color,
      // A quick match's city reports every few seconds, its picture every minute (M43).
      ...(this.match.active
        ? { reportEvery: MATCH.reportMs, saveEvery: MATCH.saveMs, thumbEvery: MATCH.thumbMs }
        : {}),
      // The region's fair clock caps the war clock (M37); a test build's spec that fast-forwards its
      // cities far past the region's 1× pace may turn it off (localStorage `citybloom.fairClock`).
      ...(IS_TEST_BUILD && fairClockOff() ? { fairClock: false } : {}),
      ...extra,
    });
    this.region = link;
    this.mates.use(link.street);
    this.regionCode = code;
    this.regionKey = key;
    this.live.attach(link);
    this.friends.attach(link);
    this.atomRegion.attach(link);
    this.replays.attach(link);
    if (this.match.active) {
      this.match.invite ||= formatInvite({ code, key });
      this.match.attach(link);
    }
    // The race among friends is in the notification log, and the bomb in hand, a launch, a bomb fired
    // or fallen are red alerts (`raceNotice`); any other line of the room's is a toast.
    link.onNotice = (t) => {
      if (ownRaceLine(t, this.world.stats.cityName)) return;
      const race = raceNotice(t);
      if (race) this.notice(race.kind, race.text, race.tone);
      else this.toast(asSentence(t), 'info', 4500);
    };
    // Battles between friends (M35): sent again until the region keeps them; a friend's force on
    // its way is announced, with the siren.
    link.onBattleKept = (id) => void battlePosted(id);
    // Turned away (M36): a battle reposted from before is not sent again; a force's own battle is
    // its page's to settle (forgotten, fought again, or asked again later).
    link.onBattleRefused = (id) =>
      void loadBattle(id).then((r) => (r && r.expedition === undefined ? battlePosted(id) : undefined));
    link.onIncoming = ({ from, units, hours, super: sup, gate }) => {
      const who = link.view?.cities.find((c) => c.slot === from)?.name ?? 'A neighbour';
      // With a superweapon, or through the express gate (M37), the siren says so.
      const name = (UNIT.get(sup!)?.name ?? 'superweapon').toLowerCase();
      const what = sup
        ? `a ${name}${units > 1 ? ` and ${units - 1} more unit${units === 2 ? '' : 's'}` : ''}`
        : `${units} unit${units === 1 ? '' : 's'}`;
      // A superweapon coming: whether the city's dome will rise over the battle.
      const dome = this.world.stats.war?.supers?.dome;
      const shield =
        !sup || !dome
          ? ''
          : dome.mode !== 'off' && dome.charge >= 1
            ? ' The dome shield will rise over the battle.'
            : dome.mode === 'off'
              ? ' The dome shield is switched off.'
              : dome.down > 0
                ? ` The dome shield is down for ${Math.ceil(dome.down / 24)} more day${Math.ceil(dome.down / 24) === 1 ? '' : 's'} after stopping a bomb: it won’t rise.`
                : ` The dome shield is only ${Math.floor(dome.charge * 100)}% charged: it won’t rise.`;
      this.notice(
        `incoming:${from}`,
        (gate
          ? `Sirens! A gate swirls open on the border: ${who} is sending ${what} through it.`
          : `Sirens! ${who} is sending ${what} against the city: about ${hours} hours of their time away.`) +
          shield,
        'bad',
      );
      this.audio?.play('raid');
    };
    let welcomed = false;
    // Until it's in, a failure is the caller's to report (one toast, not two).
    let started = false;
    link.onChange = () => {
      // The city's place in the region travels with the city, in its saves (F6). Only while it stands
      // there: a link says a last word after the player has left, which would tie the city to the region
      // again. (A match's city stands in no region: its place is the tab's, `MatchSession`.)
      if (this.region === link && link.state !== 'closed' && link.slot && link.secret && !this.match.active) {
        keepRegionSecret(code, link.slot, link.secret);
        this.boundRegion = {
          invite: formatInvite({ code, key }),
          slot: link.slot,
          ...(hosted ? { hosted } : {}),
        };
      }
      // Each time it's in (again), battles the region hasn't confirmed are sent again.
      if (link.state === 'in' && !welcomed) {
        welcomed = true;
        void this.repostBattles();
      } else if (link.state !== 'in') welcomed = false;
      if (link.state === 'closed' && this.region === link) {
        // A quick match whose region went (its peer-to-peer host left): it ends here as it stood.
        const inMatch = this.match.active;
        const told = inMatch && started && this.match.closed(link.error ?? 'The match has closed');
        if (link.error && started && !told)
          this.toast(inMatch ? cutWords(link.error, this.match.kind) : link.error, 'bad', 8000);
        // The region shut for good (its host left it): the city's saves no longer name it (F10). One
        // that no longer exists is let go too, if it's the one the city is bound to (M37: its fair
        // clock would otherwise hold the city's war clock for good).
        if (
          link.gone ||
          (link.missing && this.boundRegion && parseInvite(this.boundRegion.invite)?.code === code)
        )
          this.forgetRegion();
        // A region in its host's browser that can't be found again won't answer for a gift either.
        else if (codeKind(code) === 'p2p') void this.client.command({ type: 'giftsBack' });
        this.leaveRegion(false);
        // Its time is its player's alone from here.
        this.pageAway.wait();
      }
      this.notify();
    };
    await link.start();
    started = true;
    this.notify();
  }

  /**
   * The city no longer stands in its region: drop the binding its saves carry, and its secret (F6). Money
   * it gave the great work that the region never answered for is its own again, once the link has had its
   * last word (`left`).
   */
  private forgetRegion(left: Promise<void> = Promise.resolve()): void {
    void left.catch(() => undefined).then(() => this.client.command({ type: 'giftsBack' }));
    const bound = this.boundRegion;
    const code = bound ? parseInvite(bound.invite)?.code : null;
    if (bound && code) forgetRegionSecret(code, bound.slot);
    this.boundRegion = null;
    // A city of its own again: the region's fair clock no longer caps its war clock, and what it
    // knew of friends there by their places is forgotten (M37).
    if (this.world.stats.war) void this.dispatch({ type: 'warClock', cap: null, left: true });
  }

  leaveRegion(say = true): void {
    const link = this.region;
    this.region = null;
    this.mates.use(null);
    this.regionCode = null;
    this.regionKey = null;
    this.live.detach();
    this.friends.detach();
    this.atomRegion.detach();
    this.replays.detach();
    const inMatch = this.match.active;
    this.match.detach();
    const left = link?.leave();
    // A region in this browser closes with it, and its cities are told (F10).
    this.regionHost?.close(
      inMatch
        ? `${loadProfile().name} left, and the match ran in their browser: it ends here.`
        : `${loadProfile().name}’s region closed: it ran in their browser. Your city keeps its neighbours as they last were.`,
    );
    this.regionHost = null;
    this.regionHub = null;
    if (say) {
      // Left for good: the city's saves no longer name the region.
      this.forgetRegion(left);
      this.toast('Your city left the region: its neighbours stay as they last were.', 'info', 6000);
    }
    this.notify();
  }
  // ---- Quick matches (M43) ----------------------------------------------------------------------

  /**
   * Open a quick match with this city, founded on the match's seed (online, or in this browser); a
   * peer-to-peer host coming back for a rematch opens the region again from its record (`hub`).
   */
  async hostMatch(
    kind: 'online' | 'p2p',
    settings: MatchSettings,
    again?: { invite: string; slot: number; secret: string; hub: unknown },
  ): Promise<boolean> {
    if (this.region || this.net || this.readOnly) return false;
    const inv = again ? parseInvite(again.invite) : null;
    const code = inv?.code ?? makeCode(kind);
    const key = kind === 'p2p' ? (inv?.key ?? makeKey()) : null;
    try {
      let connect: () => Promise<Link>;
      if (kind === 'online') {
        const url = relayUrl();
        if (!url) throw new Error("Online matches aren't set up yet: start one in this browser instead");
        connect = () => webSocketLink(`${url}/region/${code}${again ? '' : '?create=1'}`);
      } else {
        const { MemoryRegionStore, P2PHost, RegionRoom } = await hostingKit();
        const store = new MemoryRegionStore();
        if (again?.hub) store.meta = again.hub as RegionMeta;
        const hub = new RegionRoom(
          code,
          'p2p',
          store,
          {
            now: wallClock,
            later: (ms, fn) => {
              const t = setTimeout(fn, ms);
              return () => clearTimeout(t);
            },
          },
          IS_TEST_BUILD ? { testMatches: true } : {},
        );
        this.regionHub = hub;
        this.regionHost = new P2PHost(code, key!, signalling(), null, hub);
        await this.regionHost.listen();
        const host = this.regionHost;
        connect = () => host.connectSelf();
      }
      await this.attachRegion(
        code,
        key,
        connect,
        again
          ? { rejoin: { slot: again.slot, secret: again.secret } }
          : { create: { name: 'Quick match', match: settings } },
        kind === 'p2p',
      );
      return true;
    } catch (err) {
      this.leaveRegion(false);
      this.toast(err instanceof Error ? err.message : String(err), 'bad', 8000);
      return false;
    }
  }

  /** Bring this match city into its match by the invite (as its old self after a rematch's reload). */
  async joinMatch(invite: string, rejoin: { slot: number; secret: string } | null): Promise<boolean> {
    if (this.region || this.net || this.readOnly) return false;
    const inv = parseInvite(invite);
    if (!inv || inviteProblem(inv)) return false;
    const { code, key } = inv;
    const url = relayUrl();
    const connect: () => Promise<Link> =
      codeKind(code) === 'online'
        ? url
          ? () => webSocketLink(`${url}/region/${code}`)
          : () => Promise.reject(new Error("Online matches aren't set up yet"))
        : () => p2pConnect(code, key!, signalling());
    try {
      // A host's browser reloading for a rematch takes a few seconds to be there again.
      await this.attachRegion(code, key, connect, {
        ...(rejoin ? { rejoin } : {}),
        ...(codeKind(code) === 'p2p' ? { giveUpAfter: 8 } : {}),
      });
      return true;
    } catch (err) {
      this.leaveRegion(false);
      this.toast(err instanceof Error ? err.message : String(err), 'bad', 8000);
      return false;
    }
  }

  /** The invite friends join this match by (code, and the key of one in a browser). */
  matchInvite(): string | null {
    return this.regionCode ? formatInvite({ code: this.regionCode, key: this.regionKey }) : null;
  }

  /**
   * The room started the next round (a rematch): this page reloads into a new city on the new seed,
   * keeping its place in the region. A peer-to-peer host keeps the region's record too, and waits a
   * moment so the others hear of the new round before its region goes with the page.
   */
  private toNextRound(next: MatchSession): void {
    const host = !!this.regionHub;
    saveMatchSession({ ...next, ...(host ? { hub: this.regionHub!.record() } : {}) });
    setTimeout(
      () => location.replace(`${location.pathname}?match=${encodeURIComponent(next.invite)}&again=1`),
      host ? 1500 : 0,
    );
  }

  /** Where this page's place in its match is kept for a later tab (`places.ts`). */
  private matchPlace: { code: string; slot: number } | null = null;

  /**
   * Keep this page's place in its match, so that a reload (or a phone closing the page) comes back to
   * it as the same player: in the tab, with the address leading there, and for a later tab. A
   * peer-to-peer host's region goes with the page: its record is kept in the tab, to open again from.
   */
  private keepMatchPlace(at: MatchSession | null): void {
    const code = at && parseInvite(at.invite)?.code;
    if (!at || !code) {
      const place = this.match.slot;
      if (place) void forgetMatchSave(place).catch(() => undefined);
      saveMatchSession(null);
      if (this.matchPlace) places.forget('match', this.matchPlace.code, this.matchPlace.slot);
      this.matchPlace = null;
      history.replaceState(history.state, '', location.pathname);
      return;
    }
    saveMatchSession({ ...at, ...(this.regionHub ? { hub: this.regionHub.record() } : {}) });
    if (!this.regionHub) {
      this.matchPlace = { code, slot: at.slot };
      places.keep('match', code, at.slot, at, this.match.isHost);
    }
    history.replaceState(
      history.state,
      '',
      `${location.pathname}?match=${encodeURIComponent(at.invite)}&again=1`,
    );
  }

  /**
   * A quick match's city as it stands, for this page's return to it (`cityInMatch`): every minute, and as the page
   * goes. A phone closes a page it needs the room of, and the player came back to an empty map in the ninth minute.
   */
  private async keepMatch(now: number): Promise<boolean> {
    this.keepMatchHub();
    this.lastSavedAt = now;
    const at = this.match.running && this.match.session();
    if (!at) return false;
    this.saving = true;
    let done = (): void => undefined;
    this.saveDone = new Promise((r) => (done = r));
    try {
      await keepMatchSave(at.slot, await this.client.savePacked({ city: matchCityId(at) }));
      return true;
    } catch {
      // (No room for it, say: the match goes on as it did, and a page that comes back starts afresh.)
      this.autosaveFailed = now;
      return false;
    } finally {
      this.saving = false;
      done();
    }
  }

  /** The page is going: a match it runs for the others is kept as it stands now, for the reload. */
  keepMatchHub(): void {
    const at = this.regionHub && this.match.session(this.match.info?.round);
    if (at) saveMatchSession({ ...at, hub: this.regionHub!.record() });
  }

  /**
   * Keep the match city as an ordinary save (M43): its fast start goes (`endMatch`), it's saved to a
   * new slot, and the player may carry on with it (the match's result stays on screen until then).
   */
  async keepMatchCity(): Promise<string | null> {
    if (!this.match.active || this.match.kept) return this.match.kept;
    const r = await this.client.command({ type: 'endMatch' });
    if (!r.ok) {
      this.toast(r.reason, 'bad');
      return null;
    }
    // The fast start is over, here as in the sim: what opens when goes by the ordinary figures again.
    delete this.world.options.match;
    const label = `${this.world.stats.cityName} (match)`;
    this.match.keptAs(label);
    const slot = `s${Date.now().toString(36)}`;
    if (!(await this.saveTo(slot, label, true))) return null;
    this.toast(`Kept as “${label}”: open it from Load city any time.`, 'ok', 6000);
    return label;
  }

  /**
   * After keeping the match city (M43): leave the match's region and carry on with the city as an
   * ordinary one, at the player's own speed (it's in its new slot, so it autosaves as any city does).
   */
  playOnAfterMatch(): void {
    if (!this.match.kept) return;
    this.match.leave();
    this.leaveRegion(false);
    this.match.resultsOpen = false;
    // City Life starts here for it: nobody is followed and no paper printed in a match.
    this.life.begin(null);
    this.toast(`Carry on with ${this.world.stats.cityName}: it’s yours now, at your own speed.`, 'ok', 6000);
    this.notify();
  }

  /** Leave the match (out of it if it's still on; it goes on without this city) and go to the main menu. */
  leaveMatch(): void {
    this.match.leave();
    this.leaveRegion(false);
    location.replace(location.pathname);
  }

  /**
   * A new city founded from the friends screen is shared at once, online or from this browser; or it
   * goes into a region (`newregion=…` or `region=CODE`). Both last only while the friends and new-city
   * screens are open (F4).
   */
  hostKind: 'online' | 'p2p' | null = null;
  regionParam: string | null = null;

  forgetFriendsChoice(): void {
    this.hostKind = null;
    this.regionParam = null;
  }
  /** A region's invite link opened on the main menu: its code, for the friends screen (M32). */
  pendingRegion: string | null = null;

  /** Share this city: make a room online or in this browser; resolves once it's open. */
  async hostRoom(kind: 'online' | 'p2p'): Promise<boolean> {
    if (this.net) return true;
    // A visit isn't this player's city to share (F5).
    if (this.readOnly) return false;
    // A city in a shared region is played alone, at its own speed (M32): not also in a room.
    if (this.region) {
      this.toast(
        'A city in a shared region can’t also be shared in a room: leave the region first.',
        'bad',
        6000,
      );
      return false;
    }
    try {
      // The room starts at the speed the city was at (before a menu paused it), a paused one paused.
      const mp = await Multiplayer.host(
        kind,
        this.client,
        loadProfile(),
        this.world.stats.cityName,
        () => this.saveHead(),
        this.pace,
      );
      mp.mine = sharedCity(this.city);
      this.attachNet(mp, true);
      await mp.session.start();
      this.toast(
        `Your city is shared: room ${mp.code}. Send friends the invite link from the room button.`,
        'ok',
        8000,
      );
      return true;
    } catch (err) {
      this.leaveRoom(false);
      this.toast(err instanceof Error ? err.message : String(err), 'bad', 8000);
      return false;
    }
  }

  /** `ours`: this page opened the room. (Its session only knows once the room has answered.) */
  attachNet(mp: Multiplayer, ours = false): void {
    this.net = mp;
    this.mates.use(new RoomLine(mp.session));
    // (What was said in the last room stays there.)
    this.chatLog = [];
    this.recentOthers = [];
    this.roomModels.attach(mp.session);
    mp.session.onPaper = (from, data) => this.life.paper.posted(from, data);
    mp.session.onPaperNeed = (by, since) => this.life.paper.wanted(by, since);
    // Joining a friend's room for the first time (M42): a short card on how rooms work.
    // (A tip for new players: not for a player who has turned tips off.)
    const host = ours || mp.session.isHost;
    if (!this.settings.roomIntro && this.settings.tips && !host) this.roomIntro = true;
    this.workerSpeed = -1;
    this.askedSpeed = null;
    this.client.onPreview = (cmd) => {
      const shape = commandShape(cmd);
      if (shape) {
        this.here.ghost = shape;
        this.here.ghostAt = performance.now();
      }
    };
    if (!this.pingKey) {
      // Shift+G over the map: "look here" for the others.
      this.pingKey = (e: KeyboardEvent) => {
        if (e.code !== 'KeyG' || !e.shiftKey || e.metaKey || e.ctrlKey || !this.net || !this.here.at) return;
        if (typingIn(e)) return;
        this.pingAt({ x: this.here.at[0], z: this.here.at[1] });
      };
      window.addEventListener('keydown', this.pingKey);
    }
    mp.session.onApplied = (a) => {
      if (a.ev.kind !== 'cmd' || a.ev.by === mp.session.you || !a.result?.ok) return;
      let shape: Shape | null = null;
      try {
        shape = commandShape(a.ev.cmd);
      } catch {
        return;
      }
      if (shape)
        this.recentOthers = [...this.recentOthers, { by: a.ev.by, shape, at: performance.now() }].slice(-12);
    };
    mp.session.onPing = (from, at) => {
      const p = mp.session.players.find((x) => x.id === from);
      if (!p) return;
      this.renderer.presence.ping(at, PLAYER_COLORS[p.color], p.name, performance.now());
      this.audio?.play('alert');
      this.toast(`${p.name}: look here`, 'info', 4000, { x: at[0], z: at[1] });
    };
    mp.session.onCheer = (from, e) => {
      const p = mp.session.players.find((x) => x.id === from);
      if (!p) return;
      this.showCheer(p, e);
      this.audio?.play('pop');
      // (In the same room it is over their head, and nowhere else.)
      if (!this.mates.here?.withMe(from)) this.toast(`${p.name}: ${MATCH.emotes[e]}`, 'info', 2500);
    };
    // A player fell out of step (M41): that page and the pacer's each file a desync report.
    mp.session.onResync = (m) => void this.reportCityDesync(m, mp.session.you);
    // Menus and photo mode don't pause a shared city; it runs at the room's speed.
    this.speedBeforeMenu = null;
    mp.session.onNotice = (n) => {
      if (n.kind === 'chat') {
        const who = mp.session.players.find((p) => p.id === n.from);
        this.chatLog = [
          ...this.chatLog,
          { name: who?.name ?? 'Someone', color: who?.color ?? 0, text: n.text },
        ].slice(-40);
        if (this.panel !== 'room') this.toast(`${who?.name ?? 'Someone'}: ${n.text}`, 'info', 6000);
      } else this.toast(n.text, n.kind === 'warn' ? 'bad' : 'info', 4500);
    };
    mp.session.onChange = ((prev) => () => {
      prev?.();
      const room = mp.session.room;
      if (room && this.askedSpeed?.speed === room.speed) this.askedSpeed = null;
      // The worker paces the city at the room's speed between the pacer's clock messages.
      if (room && !this.askedSpeed) this.showRoomSpeed(room.speed);
      this.shareLooks();
      if (mp.session.state === 'closed' && this.net === mp) {
        if (mp.session.error) this.toast(mp.session.error, 'bad', 8000);
        this.leaveRoom(false);
      }
      this.notify();
    })(mp.session.onChange);
    // (Now, too, and not only when next something changes: whoever joined a city that stood still was shown it running.)
    if (mp.session.room) this.showRoomSpeed(mp.session.room.speed);
    this.shareLooks();
    this.notify();
  }

  /** The looks the host last asked the room for, and when: a room that is slow to answer isn't asked twice. */
  private looksSent = { ids: '', at: -Infinity };

  /** The town in a shared room wears its host's looks: told by the host's page, put on by the others'. */
  shareLooks(): void {
    const s = this.net?.session;
    const room = s?.room;
    if (!s || !room || s.state !== 'playing') return;
    const book = this.life.stickers;
    if (!s.isHost) {
      const host = s.players.find((p) => p.host);
      return book.dressAs(host ? { name: host.name, looks: cleanLooks(room.looks) } : null);
    }
    const ids = lookIds(book.record.looks);
    const key = ids.join();
    const now = performance.now();
    if (key === (room.looks ?? []).join() || (key === this.looksSent.ids && now - this.looksSent.at < 3000))
      return;
    this.looksSent = { ids: key, at: now };
    s.setLooks(ids);
  }

  /**
   * The city on this page, as its saves know it: whose the autosave is (`autosave.ts`). Set where a city
   * is opened or joined; one founded here is new.
   */
  city: PageCity = newCity();
  /** The slot this page last saved to: where the city is opened again from. */
  savedIn: string | null = null;

  /** The city on this page was opened from a slot: where a save by hand goes, and where it can go back to. */
  openedFrom(slot: string): void {
    this.slot = slot === 'import' ? null : slot;
    this.savedIn = slot;
    this.lastSavedAt = performance.now();
  }

  /** Stop sharing (the others carry on, unless this browser was the room). */
  leaveRoom(say = true): void {
    const mp = this.net;
    if (!mp) return;
    this.net = null;
    this.mates.use(null);
    this.following = 0;
    this.panelGone();
    this.roomKept = -Infinity;
    // (Left by its button, or shut for good. One that couldn't be reached may be there again in a minute.)
    if (say || mp.session.gone) forgetLastRoom(mp.invite);
    // From here on it's a city of its own: going back to the room later mustn't write over it.
    this.city = ownCopy(this.city, this.world.stats.tick);
    this.life.stickers?.dressAs(null);
    this.roomModels.detach();
    mp.leave();
    this.client.setSpeed(0);
    this.speed = 0;
    if (say)
      this.toast('You left the room. This copy of the city is yours to play on your own.', 'info', 6000);
    this.notify();
  }

  /**
   * Open a panel, or put it away if it is the one open: what its button and its key do. The second
   * click of a double click undoes neither (the panel stays open, or closed).
   */
  openPanel(p: Game['panel']): void {
    const was = this.panel;
    // The second press of a double click: it doesn't put away what the first brought out, however late a busy page
    // hears of it, nor bring back what the first put away.
    if (p && p === was && this.presses.second()) return;
    if (p && p === this.panelBefore && this.presses.again()) return;
    this.setPanel(was === p ? null : p);
  }

  /** Close the open panel, or `p` if that is the one open: a panel's ×. Twice is the same as once. */
  closePanel(p: Game['panel'] = this.panel): void {
    if (p && this.panel === p) this.setPanel(null);
  }

  /**
   * A panel whose subject has gone (the room was left, the war is over) is closed with it: it stayed open with
   * nothing to see, the thoughts and tips waiting for it and the first Escape spent on it.
   */
  private panelGone(): void {
    const st = this.world.stats;
    if ((this.panel === 'room' && !this.net) || (this.panel === 'war' && !st.war)) this.setPanel(null);
  }

  private setPanel(p: Game['panel']): void {
    const was = this.panel;
    this.panel = p;
    if (p === 'advisors') void this.refreshAdvice();
    this.panelBefore = was;
    // (The zone tool's hint lay across the budget's title.)
    if (p) this.setHint(null);
    // Watching a friend's battle lasts as long as its map is open.
    if (was === 'battleMap' && p !== 'battleMap') this.live.unwatch();
    if (p) this.oneSheet('panel');
    this.drawNow();
  }

  /** Open a pop-up over the city in place of any other, or close the one open (null). */
  openPopup(p: Popup | null): void {
    if (this.popup === p) return;
    this.popup = p;
    // The last tool's hint would float over what opened.
    if (p) this.setHint(null);
    if (p && BAR_SHEETS.has(p)) this.oneSheet('bar');
    this.drawNow();
  }

  /** A pop-up's own button: open it, or put it away (but not with the second click of a double click). */
  togglePopup(p: Popup): void {
    if (this.popup !== p) this.openPopup(p);
    else if (!this.presses.second()) this.openPopup(null);
  }

  /**
   * The card that covers the city until it is answered, if there is one: that it has stopped, a scenario's
   * brief, how it ended, or the bankruptcy. The shortcuts and the tools' keys wait behind it.
   */
  get modal(): 'stopped' | 'brief' | 'end' | 'bankrupt' | null {
    const st = this.world.stats;
    if (this.health.trouble && this.mode === 'play') return 'stopped';
    if (this.scenarioBrief && st.scenario) return 'brief';
    if (this.scenarioEnd && st.scenario) return 'end';
    return st.bankrupt ? 'bankrupt' : null;
  }

  /** Begin the scenario from its brief: the clock starts. */
  beginScenario(): void {
    this.scenarioBrief = false;
    this.setSpeed(1);
    this.drawNow();
  }

  /** A key pressed with a card over the city; true if it did something. */
  modalKey(e: KeyboardEvent): boolean {
    if (e.code === 'Escape') return this.leaveModal();
    // A focused button on the card answers Enter and Space itself.
    if ((e.target as HTMLElement | null)?.closest?.('.modal button')) return false;
    if (this.modal !== 'brief' || !['Enter', 'NumpadEnter', 'Space'].includes(e.code)) return false;
    this.beginScenario();
    return true;
  }

  /**
   * Escape or a phone's Back with a card over the city: the brief goes with the clock still stopped, the
   * end card is "Keep playing", and from a bankrupt or a stopped city there is only the pause menu to go to.
   * False when there is no card.
   */
  leaveModal(): boolean {
    const m = this.modal;
    if (!m) return false;
    if (m === 'brief') this.scenarioBrief = false;
    else if (m === 'end') this.scenarioEnd = null;
    else this.openScreen('pause');
    this.drawNow();
    return true;
  }

  /**
   * A phone has room for one sheet at a time (the polish update): a panel, what was tapped on the map, or
   * the bar's own (Build, More, the maps), so opening one puts the others away. A building tapped with the
   * Advisors open had its card come up underneath them, and a tool picked with the budget open had
   * nowhere to be used. `keep` is what is being opened, or shown ('map'); `but` is a panel that comes with
   * the tool being picked. True when a panel was closed.
   */
  oneSheet(keep: 'panel' | 'card' | 'bar' | 'tool' | 'map', but?: Game['panel']): boolean {
    if (!isPhone()) return false;
    if (keep !== 'bar' && this.popup) this.openPopup(null);
    // (The Districts panel goes with its tool.)
    if (keep === 'bar' && this.panel === 'districts') this.tools.use('select');
    const closes = keep !== 'panel' && !!this.panel && this.panel !== but;
    if (closes) this.closePanel();
    if (keep !== 'card' && this.selected) this.select(null);
    return closes;
  }

  /**
   * What a finger picked on the map and where it came down (a phone moves it clear of its card), and whether the
   * card is up.
   */
  private picked: { sel: Selection; x: number; z: number; up: boolean } | null = null;

  /** Inspect what a finger picked, `at` that spot of ground (null: nothing there). */
  selectByTouch(sel: Selection | null, at: { x: number; z: number } | null): void {
    this.picked = sel && at && { sel, x: at.x, z: at.z, up: false };
    this.select(sel, at);
  }

  /**
   * On a phone the inspector is a sheet over the lower half (or the right) of the screen, and what was
   * tapped there was under it, its outline with it. Once the sheet is up, the view eases just far enough
   * to bring the spot out (not for a car or a walker, which move on; not under a finger already
   * moving the map). False while the card isn't up yet: it waits for what the city says of the building, which a big
   * city can take longer than a frame over, and is asked for again.
   */
  clearOfSheet(): boolean {
    if (!this.picked) return true;
    if (!document.querySelector('#ui aside.inspector')) return false;
    this.picked.up = true;
    this.bringOut();
    return true;
  }

  /** The finger that was held on the map has left it: what it picked comes out from under its card now. */
  fingerLifted(): void {
    if (this.picked?.up) this.bringOut();
  }

  private bringOut(): void {
    const at = this.picked;
    const sel = this.selected;
    const c = this.renderer.controller;
    // (A finger held on a building brings its card up while it is still there: `fingerLifted` asks again.)
    if (at && c.fingers === 1 && !c.isDragging) return;
    this.picked = null;
    if (!at || !sel || !isPhone() || sel.kind === 'car' || sel.kind === 'walker') return;
    if (sel.kind !== at.sel.kind || ('id' in sel && 'id' in at.sel && sel.id !== at.sel.id)) return;
    const sheet = document.querySelector<HTMLElement>('#ui aside.inspector');
    if (!sheet || c.isDragging || c.fingers) return;
    const thing =
      sel.kind === 'building'
        ? this.world.buildings.get(sel.id)
        : sel.kind === 'civic'
          ? this.world.civics.get(sel.id)
          : undefined;
    const p = thing ? { x: thing.x, z: thing.z } : at;
    const screen = { width: window.innerWidth, height: window.innerHeight };
    const to = clearSpot(c.groundToScreen(p.x, p.z), freeMap(sheet), screen);
    if (to) c.moveSpot(p.x, p.z, to);
  }

  /**
   * Open the battle map (M39) on the live battle this page fights, or watches, or fought last: false
   * when there is none. A narrow window's inspector steps aside for it, as for the war room.
   */
  openBattleMap(): boolean {
    const v = this.live.view();
    const id = v?.id ?? this.live.watchingId();
    if (!id) return false;
    this.battleMap.forBattle(id);
    if (this.panel !== 'battleMap') {
      this.openPanel('battleMap');
      const w = typeof document === 'undefined' ? undefined : document.getElementById('ui')?.dataset.width;
      if (w === 'xs' || w === 's') this.select(null);
    }
    return true;
  }

  /** The battle map's key and buttons: open it, or close it if it is open. */
  toggleBattleMap(): void {
    if (this.panel === 'battleMap') this.closePanel();
    else this.openBattleMap();
  }

  /** Watch a battle between two other cities, from the region (M39): the map opens when the room starts it. */
  watchLive(id: string): boolean {
    if (!this.live.watch(id)) return false;
    this.battleMap.forBattle(id);
    if (this.panel !== 'battleMap') this.openBattleMap();
    return true;
  }

  /**
   * Open the war room (M34) without closing it if it's open; on a narrow window the inspector
   * (which covers it) steps aside.
   */
  openWarRoom(tab?: WarTab): void {
    if (tab) this.warTab = tab;
    if (this.panel !== 'war') this.openPanel('war');
    else if (tab) this.notify();
    const w = typeof document === 'undefined' ? undefined : document.getElementById('ui')?.dataset.width;
    if (w === 'xs' || w === 's') this.select(null);
  }

  /** The road a selection was on, now that its segment has gone: the piece at the spot clicked, or null. */
  private sameRoad(sel: Selection): Selection | null {
    const at = sel.on;
    if (!at) return null;
    const hit = this.world.net.nearestSegment(at, 6, (id) => {
      const s = this.world.net.segment(id);
      return s.type === at.type && s.name === at.name;
    });
    return hit && { kind: 'road', id: hit.seg, on: at };
  }

  /** Inspect something, or nothing. `at`: the ground clicked, for a road (else its middle). */
  select(sel: Selection | null, at?: { x: number; z: number } | null): void {
    const was = this.selected;
    this.high?.tapped();
    this.home?.tapped();
    if (sel?.kind === 'road' && !sel.on && this.world.netState.segments.has(sel.id)) {
      const curve = this.world.net.curve(sel.id);
      const { x, z } = at ? curve.project(at) : curve.pointAt(curve.length / 2);
      const { type, name } = this.world.net.segment(sel.id);
      sel = { ...sel, on: { x, z, type, name } };
    }
    this.selected = sel;
    if (sel) {
      this.setHint(null);
      this.oneSheet('card');
    }
    let rect: { x: number; z: number; hw: number; hd: number; angle: number } | null = null;
    // A selected car shows its whole route; a selected depot shows its bus loop.
    const car =
      sel?.kind === 'car'
        ? this.renderer.traffic.car(sel.id)
        : sel?.kind === 'walker'
          ? this.renderer.pedestrians.walker(sel.id)
          : undefined;
    // A depot or station, or a stop (M20), shows the line it runs or is on.
    const line =
      sel?.kind === 'civic'
        ? this.world.lines.find(
            (l) =>
              l.depot === sel.id || ((l.mode === 'train' || l.mode === 'ferry') && l.stops.includes(sel.id)),
          )
        : sel?.kind === 'stop'
          ? this.world.lines.find((l) => l.mode !== 'train' && l.stops.includes(sel.id))
          : undefined;
    const legs = car?.legs ?? line?.legs;
    const net = this.world.net;
    const road = sel?.kind === 'road' ? this.world.netState.segments.get(sel.id) : undefined;
    this.renderer.routeTint.show(
      line?.path
        ? ferryDashes(line.path)
        : legs
          ? [...new Set(legs.map((l) => l.seg))]
              .filter((id) => this.world.netState.segments.has(id))
              .map((id) => ({
                curve: net.curve(id),
                v: [1, 1],
                half: 2.5,
                deck: this.world.deckOf(id),
              }))
          : road && !road.high
            ? [
                {
                  curve: net.curve(road.id),
                  v: [1, 1],
                  half: net.halfWidth(road.id),
                  deck: this.world.deckOf(road.id),
                },
              ]
            : null,
    );
    if (sel?.kind === 'building') {
      const b = this.world.buildings.get(sel.id);
      if (b) rect = { x: b.x, z: b.z, hw: b.w * 4, hd: b.d * 4, angle: b.angle };
    } else if (sel?.kind === 'civic') {
      const c = this.world.civics.get(sel.id);
      const d = c ? CIVIC.get(c.def) : undefined;
      if (c && d) rect = { x: c.x, z: c.z, hw: d.w / 2, hd: d.d / 2, angle: c.angle };
    } else if (sel?.kind === 'dig' && this.dig.spot) {
      // (As much of the lawn as the first hole would have.)
      const { w, d } = CIVIC.get('dig')!;
      rect = { ...this.dig.spot, hw: w / 2, hd: d / 2 };
    }
    this.renderer.ghost.showSelection(rect);
    // (What is told about a card comes with it, not two seconds later.)
    if (!!was !== !!sel) this.checkGuidance();
    // (A building that grew while it is inspected is selected again: nothing opened or closed.)
    if (was?.kind === sel?.kind && was?.id === sel?.id) this.notify();
    else this.drawNow();
  }

  toast(
    text: string,
    tone: 'info' | 'ok' | 'bad' = 'info',
    ms = 3500,
    at?: { x: number; z: number },
  ): number {
    if (touchScreen()) text = touchWords(text);
    const id = this.toastId++;
    // (The same words again take the place of the first: two of them side by side say nothing more.)
    const others = this.toasts.filter((t) => t.text !== text || t.tone !== tone);
    this.toasts = [...others, { id, text, tone, at }].slice(-4);
    this.notify();
    setTimeout(() => this.dropToast(id), ms);
    return id;
  }

  /**
   * A panel opened, or something was clicked on, and the sim couldn't answer for it: it isn't left open on
   * nothing (its button lit and nothing there), and the player hears that it isn't their doing.
   */
  noAnswer(what: 'budget' | 'history' | 'selected'): void {
    if (what === 'selected') this.select(null);
    else if (this.panel === what) this.closePanel(what);
    this.toast(
      'That can’t be shown just now: something went wrong in the city. Try again in a moment.',
      'bad',
      5000,
    );
  }

  /** Take a notice away before its time: what it asked for has been done. */
  private dropToast(id: number): void {
    this.toasts = this.toasts.filter((t) => t.id !== id);
    this.notify();
  }

  private told = new Told();

  /** Where an event happened (its building or civic building), for flying the camera there. */
  private placeOf(id: number): { x: number; z: number } | undefined {
    const b = this.world.buildings.get(id) ?? this.world.civics.get(id);
    return b ? { x: b.x, z: b.z } : undefined;
  }

  /** Log a notification (repeats of the same kind collapse) and toast it unless one just showed. */
  notice(
    kind: string,
    text: string,
    tone: 'info' | 'ok' | 'bad',
    at?: { x: number; z: number },
    toast = true,
  ): void {
    // (Every notice ends as a sentence: the sim's diplomacy notes and the room's lines are kept without a stop.)
    text = asSentence(text);
    if (touchScreen()) text = touchWords(text);
    const now = performance.now();
    const head = this.notifications.find((n) => n.kind === kind && now - n.time < 60_000);
    if (head) {
      head.count++;
      head.text = text;
      head.time = now;
      head.tick = this.world.stats.tick;
      if (at) head.at = at;
    } else {
      this.notifications = [
        { id: this.noticeId++, kind, text, tone, at, count: 1, time: now, tick: this.world.stats.tick },
        ...this.notifications,
      ].slice(0, 60);
    }
    if (toast && this.told.shows(kind, text, now))
      this.afterCard.say(tone === 'bad', () => {
        this.toast(text, tone, 5000, at);
        this.audio?.play(tone === 'bad' ? 'alert' : tone === 'ok' ? 'good' : 'click');
      });
    this.notify();
  }
  /** On a phone a card that asks something has the screen to itself: what can wait is told once it is answered. */
  readonly afterCard = new AfterCard(() => isPhone() && (this.home.offered || this.justPaid));

  private lastAdviceKeys = new Set<string>();

  /** A disaster starting: notify, fly-to point, and a sound to match. */
  private disasterNotice(id: number): void {
    const d = this.world.disasters.active.find((x) => x.id === id);
    // (A saucer's and a duck's are the silly disasters' own: `sillyWords.ts`.)
    if (!d || isSilly(d.kind)) return;
    const where = this.names.address(d.x, d.z);
    const at = { x: d.x, z: d.z };
    if (d.kind === 'earthquake') {
      this.notice(`disaster:${id}`, `Earthquake! Magnitude ${d.size.toFixed(1)} near ${where}.`, 'bad', at);
      this.audio?.play('quake');
    } else if (d.kind === 'tornado') {
      this.notice(`disaster:${id}`, `A tornado has touched down near ${where}!`, 'bad', at);
      this.audio?.play('siren');
    } else if (d.kind === 'flood') {
      this.notice(`disaster:${id}`, `Flood warning: the water is rising near ${where}.`, 'bad', at);
      this.audio?.play('alert');
    } else {
      this.notice(`disaster:${id}`, `Meteor incoming! It will strike near ${where}.`, 'bad', at);
      this.audio?.play('whoosh');
    }
  }

  private lastPop = 0;
  private lastBoom = 0;

  /** A battle on screen (M35): a few toy pops for its guns and a boom now and then for its shells. */
  private battleSounds(f: BattleFrame): void {
    const now = performance.now();
    if (f.shots.length && now - this.lastPop > 330) {
      this.lastPop = now;
      this.audio?.play('pop');
    }
    if (f.shots.some((s) => s.kind === 1 && s.hit) && now - this.lastBoom > 1200) {
      this.lastBoom = now;
      this.audio?.play('boom');
    }
  }

  /** What a battle in the city left behind (M35). */
  private battleReport(id: number, info: Record<string, number | string>): void {
    const { text, tone } = raidOverNotice(info);
    this.notice(`battleEnded:${id}`, text, tone);
  }

  /** What a disaster left behind, when it's over. */
  private disasterReport(info: Record<string, number | string>): void {
    const silly = sillyReport(info);
    if (silly) {
      this.notice(`over:${String(info.kind)}`, silly.text, silly.tone, silly.at);
      return;
    }
    const name = { earthquake: 'earthquake', tornado: 'tornado', flood: 'flood', meteor: 'meteor strike' }[
      String(info.kind)
    ];
    const parts: string[] = [];
    const n = (v: unknown) => Number(v) || 0;
    const plural = (k: number, one: string) => `${k} ${one}${k === 1 ? '' : 's'}`;
    if (n(info.destroyed)) parts.push(`${plural(n(info.destroyed), 'building')} destroyed`);
    if (n(info.damaged)) parts.push(`${n(info.damaged)} damaged or flooded`);
    if (n(info.roads)) parts.push(`${plural(n(info.roads), 'road')} closed for repairs`);
    if (n(info.casualties)) parts.push(`${plural(n(info.casualties), 'home')} needing ambulances`);
    const text = parts.length
      ? `The ${name} is over: ${parts.join(', ')}. Crews are clearing up; the lots will be rebuilt.`
      : `The ${name} is over, and the city came through unharmed.`;
    this.notice(`over:${String(info.kind)}`, text, parts.length ? 'info' : 'ok', {
      x: n(info.x),
      z: n(info.z),
    });
  }

  /** Turn sim events into notifications (DESIGN §5). */
  private onEvents(events: { kind: string; id: number; info?: Record<string, number | string> }[]): void {
    const nameOf = (id: number) => {
      const c = this.world.civics.get(id);
      return nameInSentence((c && CIVIC.get(c.def)?.name) ?? 'building');
    };
    // City buildings hit or repaired: each by its own name, those of one moment in one line.
    // (A flying saucer's or a giant duck's card says it already: those only go in the list.)
    const visited = this.world.disasters.active.some((d) => d.visit);
    for (const n of buildingNotices(events, nameOf))
      this.notice(n.key, n.text, n.tone, this.placeOf(n.at), n.toast && !visited);
    this.dig.heard(events);
    this.home.heard(events);
    for (const e of events) {
      const at = this.placeOf(e.id);
      // (Said inside a sentence: "The enrichment plant is open!")
      const civicName = () => nameOf(e.id);
      // The city's own bomb: a strike put to the room, a launch held, a bomb gone (`atomNotices.ts`).
      const atomEvent = atomEventNotice(e);
      // City Life: festivals, match days and the water (`lifeNotices.ts`).
      const life = lifeNotice(e);
      if (life) this.notice(life.key, life.text, life.tone, life.at ?? at, life.toast);
      const silly = sillyNotice(e, this.world.disasters.active, (x, z) => this.names.address(x, z));
      if (silly) {
        // (On a phone an open sheet covers the card.)
        const card = e.kind === 'sillyComing' || e.kind === 'disaster';
        this.notice(
          silly.key,
          silly.text,
          silly.tone,
          silly.at ?? at,
          silly.toast || (card && isPhone() && !!this.panel),
        );
        if (card) this.audio?.play(e.info?.what === 'duck' ? 'squeak' : 'saucer');
      }
      if (e.kind === 'closed')
        this.notice('closed', 'A business closed: no power or water for 12 hours.', 'bad', at);
      else if (e.kind === 'abandoned')
        this.notice('abandoned', 'A building was abandoned. Click it to see why.', 'bad', at);
      else if (e.kind === 'bankrupt') this.notice('bankrupt', 'The city is bankrupt.', 'bad');
      else if (e.kind === 'moneyNegative') this.notice('money', 'The treasury is empty!', 'bad');
      else if (e.kind === 'fire') {
        this.notice('fire', 'Fire! A building is burning.', 'bad', at);
        this.audio?.play('siren');
      } else if (e.kind === 'destroyed') this.notice('destroyed', 'A building burned down.', 'bad', at);
      else if (e.kind === 'fireOut') this.notice('fireOut', 'Firefighters put out a fire.', 'ok', at);
      else if (e.kind === 'crime' || e.kind === 'death') {
        const { text, tone, toast } = unanswered(e.kind, this.world);
        this.notice(e.kind, text, tone, at, toast);
      } else if (e.kind === 'crimeStopped')
        this.notice('crimeStopped', 'Police stopped a crime.', 'ok', at, false);
      else if (e.kind === 'patientSaved')
        this.notice('patientSaved', 'An ambulance got a patient to care.', 'ok', at, false);
      else if (e.kind === 'milestone') {
        const m = MILESTONES[e.id];
        if (m) {
          this.notice(
            `milestone:${e.id}`,
            `${m.name}! The city has ${m.population.toLocaleString('en-US')} residents.`,
            'ok',
            undefined,
            false,
          );
          this.celebrate(e.id);
        }
      } else if (e.kind === 'achievement') {
        const a = ACHIEVEMENTS[e.id];
        // (A sticker the book hasn't got is the news: this notice is only kept.)
        const say = !(a && this.life.stickers?.willStick(a.id));
        if (a) this.notice(`achievement:${a.id}`, `Achievement: ${a.name}. ${a.blurb}`, 'ok', undefined, say);
      } else if (e.kind === 'disaster') this.disasterNotice(e.id);
      else if (e.kind === 'disasterOver' && e.info) this.disasterReport(e.info);
      else if (e.kind === 'collapsed') this.notice('collapsed', 'A building collapsed.', 'bad', at, false);
      else if (e.kind === 'civicDestroyed') {
        const name = CIVIC.get(String(e.info?.def))?.name ?? 'building';
        const where = e.info ? { x: Number(e.info.x), z: Number(e.info.z) } : undefined;
        this.notice(
          `civicDestroyed:${e.id}`,
          `The ${nameInSentence(name)} was destroyed. It will have to be rebuilt.`,
          'bad',
          where,
        );
      } else if (e.kind === 'season') {
        // Seasons and weather (M22); under a nuclear winter (M40) the warm seasons stay cold.
        const { winter, climate, intensity } = this.world.stats.weather;
        const text = seasonNotice(e.id, winter > 0, climate, intensity === 0);
        if (text) this.notice('season', text, 'info', undefined, true);
      } else if (e.kind === 'weather') {
        const text = weatherNotice(e.id, this.world.stats.weather.mean);
        if (text) this.notice('weather', text, 'info', undefined, true);
      } else if (e.kind === 'roadRepaired')
        this.notice('roadRepaired', 'A damaged road reopened.', 'ok', undefined, false);
      else if (e.kind === 'unitTrained') {
        // War (M34): a unit finished training at its base.
        const base = Number(e.info?.base);
        this.notice(
          'unitTrained',
          `${String(e.info?.unit ?? 'A unit')} trained and ready.`,
          'ok',
          this.placeOf(base),
          false,
        );
      } else if (e.kind === 'bondRepaid')
        this.notice('bondRepaid', 'A war bond is repaid in full.', 'ok', undefined, false);
      // Battles (M35).
      else if (e.kind === 'raidsOpen')
        this.notice(
          'raidsOpen',
          'The city has grown enough for its rivals to take notice: from now on they may raid it. The war room’s Map tab shows who and how far.',
          'info',
        );
      else if (e.kind === 'raidWarning') {
        const i = e.info ?? {};
        const words = shelterSentence(Number(i.near), Number(i.sheltered), 'nearby', 'head for the shelters');
        const shelter = words ? ` ${words}` : '';
        this.notice(
          `raid:${e.id}`,
          `Sirens! ${String(i.from)} is sending ${String(i.units)} unit${i.units === 1 ? '' : 's'} against the city: they arrive in ${String(i.hours)} hour${i.hours === 1 ? '' : 's'}.${shelter}`,
          'bad',
        );
        this.audio?.play('raid');
      } else if (e.kind === 'bombWarning') {
        // An atom bomb is on its way (M40): the siren, and the game drops to 1x once if it is faster.
        // The speed buttons stay the player's (pausing only holds the missile: it flies on the city's
        // own clock, and the sim runs only while a page does).
        const i = e.info ?? {};
        const words = shelterSentence(
          Number(i.near),
          Number(i.sheltered),
          'in its path',
          'head for the shelters',
        );
        const shelter = words ? ` ${words}` : '';
        this.notice(
          `bomb:${e.id}`,
          `Sirens! ${String(i.from)} has fired an atom bomb at the city: it lands in ${String(i.hours)} hour${i.hours === 1 ? '' : 's'}.${i.stops ? ' The dome shield is charged and will stop it.' : ''}${shelter}`,
          'bad',
        );
        this.audio?.play('raid');
        if (this.speed > 1) this.slowTo(1);
        // (An old card from the last bomb makes way for the countdown.)
        this.atomUi.dismissAfter();
      } else if (e.kind === 'bombLanded') {
        // (Its sounds come with its flash, when the display clock reaches the landing: `renderer.onBlast`.)
      } else if (e.kind === 'bombStopped') {
        this.notice(
          `bomb:${e.id}`,
          `The dome shield stopped ${String(e.info?.from)}’s atom bomb: it is down for a long while to recharge.`,
          'ok',
        );
        this.atomUi.showAfter('stopped', { from: String(e.info?.from ?? '') });
      } else if (atomEvent) this.notice(atomEvent.kind, atomEvent.text, atomEvent.tone);
      else if (e.kind === 'rivalBomb')
        // A computer neighbour's race for the bomb (M40, Hard): each stage is public.
        this.notice(
          `rivalBomb:${e.id}:${String(e.info?.stage)}`,
          String(e.info?.text),
          Number(e.info?.stage) >= 5 ? 'bad' : 'info',
        );
      else if (e.kind === 'nuclearWinter')
        this.notice(
          'nuclearWinter',
          'A nuclear winter has begun. Ash dims the sky and the cold stays in every month for about six game years: solar plants give less and heating costs more.',
          'bad',
        );
      else if (e.kind === 'falloutCleaned')
        this.notice(
          'falloutCleaned',
          'A clean-up crew has finished: the ground there has half the fallout it had.',
          'ok',
        );
      else if (e.kind === 'atomImpact') {
        this.notice(
          'atomImpact',
          e.info?.to !== undefined
            ? `The atom bomb has landed on ${String(e.info.to)}.`
            : `${formatNumber(Number(e.info?.fled ?? 0))} residents have left the city; ${formatNumber(Number(e.info?.levelled ?? 0))} buildings were levelled.`,
          'bad',
        );
        // The card says the same in the middle of the screen, once the blast is over (a strike the city
        // fired at a neighbour has no card: the event names its target).
        if (e.info?.to === undefined)
          this.atomUi.showAfter('hit', {
            fled: Number(e.info?.fled ?? 0),
            levelled: Number(e.info?.levelled ?? 0),
          });
      } else if (e.kind === 'battleStarted') {
        this.notice(
          `battle:${e.id}`,
          `${String(e.info?.from)}'s force has reached the city, and the defences are fighting back.`,
          'bad',
        );
        this.audio?.play('raid');
      } else if (e.kind === 'battleEnded') {
        this.checkReplay(e.info ?? {});
        this.battleReport(e.id, e.info ?? {});
      } else if (e.kind === 'forceArrived')
        this.notice(
          `force:${e.id}`,
          `Our force has reached ${String(e.info?.to)}: the battle is on.`,
          'info',
          undefined,
          false,
        );
      else if (e.kind === 'expeditionReport') {
        const { text, tone } = forceReportNotice(e.info ?? {});
        this.notice(`force:${e.id}`, text, tone);
      } else if (e.kind === 'forceHome')
        this.notice(
          `forceHome:${e.id}`,
          `Our force is home from ${String(e.info?.from)}.`,
          'ok',
          undefined,
          false,
        );
      // Diplomacy (M36): declarations, treaties, pacts, capitulations and conquests.
      else if (e.kind === 'diplomacy') {
        const what = String(e.info?.what ?? '');
        const text = String(e.info?.text ?? '');
        // The sim says which way news cuts when it can go either way (a hold, terms signed).
        const tone = e.info?.tone;
        const bad =
          tone === 'bad' ||
          (!tone &&
            ['declaredOn', 'capitulated', 'fell', 'broken', 'pactsEnded', 'theyBroke'].includes(what));
        const good =
          tone === 'good' ||
          (!tone && ['theyCapitulate', 'conquered', 'tributeDone', 'boughtBack'].includes(what));
        // Keyed by its words too: two different notes of a kind (theirs and ours) never merge.
        this.notice(`dip:${what}:${e.id}:${text}`, text, bad ? 'bad' : good ? 'ok' : 'info');
        if (what === 'declaredOn' || what === 'fell' || (what === 'hold' && bad)) this.audio?.play('raid');
      }
      // Weapon development and intelligence (M37).
      else if (e.kind === 'researchDone')
        this.notice(`research:${String(e.info?.key)}`, `Research done: ${String(e.info?.name)}.`, 'ok');
      else if (e.kind === 'researchWaiting')
        this.notice('researchWaiting', `The weapons labs are waiting: ${String(e.info?.text)}.`, 'bad');
      else if (e.kind === 'spinoff')
        this.notice(
          `spinoff:${String(e.info?.key)}`,
          `A civilian spin-off: ${String(e.info?.name)}. The research pays off in the city too.`,
          'ok',
        );
      else if (e.kind === 'trialRun')
        this.notice(
          `trial:${e.id}`,
          `${String(e.info?.name)} trial: run ${String(e.info?.run)} of 3 done.`,
          'info',
          this.placeOf(e.id),
          false,
        );
      else if (e.kind === 'trialPassed')
        this.notice(
          `trial:${e.id}`,
          `The ${String(e.info?.name).toLowerCase()} passed its trial: it can be trained now.`,
          'ok',
          this.placeOf(e.id),
        );
      else if (e.kind === 'superTowed')
        this.notice(
          `super:${e.id}`,
          `Our ${String(UNIT.get(e.info?.kind as UnitKind)?.name ?? 'superweapon').toLowerCase()} was knocked out: it is being towed home, and will wind up again twice as slowly.`,
          'bad',
        );
      else if (e.kind === 'superReady')
        this.notice(
          `super:${e.id}`,
          `The ${String(UNIT.get(e.info?.kind as UnitKind)?.name ?? 'superweapon').toLowerCase()} is wound up and ready.`,
          'ok',
          undefined,
          false,
        );
      else if (DOME_NOTICES[e.kind])
        this.notice(e.kind, DOME_NOTICES[e.kind]!.text, DOME_NOTICES[e.kind]!.tone);
      else if (e.kind === 'blackoutCharging')
        this.notice(
          `blackout:${e.id}`,
          `The blackout tower is charging at ${String(e.info?.to)}: an hour to go.`,
          'info',
        );
      else if (e.kind === 'blackout') {
        this.audio?.play('powerDown');
        // (News of its own: an hour is six seconds, and the charging had only just been said.)
        this.notice(
          `blackoutDone:${e.id}`,
          e.info?.friend
            ? `${String(e.info?.to)} is blacked out for ${String(e.info?.hours)} hours: its power plants falter and its radars give it no warning.`
            : `${String(e.info?.to)} is blacked out for ${String(e.info?.hours)} hours: no raids or spies from it, and its guns are half-blind.`,
          'ok',
        );
      } else if (e.kind === 'blackoutRefused')
        this.notice(
          `blackoutDone:${e.id}`,
          `The region turned the blackout at ${String(e.info?.to)} away${e.info?.reason ? `: ${String(e.info.reason)}` : ''}. The tower stands ready.`,
          'bad',
        );
      // A friend's blackout tower aimed at the city (M37, step 9): an hour's warning.
      else if (e.kind === 'blackoutWarning') {
        if (e.info?.late)
          this.notice(
            `blackoutWarning:${e.id}`,
            `${String(e.info?.by)} aimed a blackout tower at the city while you were away: it has passed.`,
            'info',
          );
        else {
          this.audio?.play('siren');
          this.notice(
            `blackoutWarning:${e.id}`,
            `${String(e.info?.by)} is charging a blackout tower at the city! In ${String(e.info?.in)} hour${e.info?.in === 1 ? '' : 's'} its power plants falter for ${String(e.info?.hours)} hours, and the radars go dark.`,
            'bad',
          );
        }
      } else if (e.kind === 'spyArrived')
        this.notice(
          `spy:${e.id}`,
          `Our agent is in ${String(e.info?.to)}: the region decides how it goes.`,
          'info',
          undefined,
          false,
        );
      else if (e.kind === 'clockHeld') this.notice('clockHeld', String(e.info?.text), 'info');
      else if (e.kind === 'intel') {
        const tone = e.info?.tone;
        this.notice(
          `intel:${String(e.info?.text)}`,
          String(e.info?.text),
          tone === 'good' ? 'ok' : tone === 'bad' ? 'bad' : 'info',
          undefined,
          !quietIntel(String(e.info?.text)),
        );
      } else if (e.kind === 'sabotaged') this.audio?.play('raid');
      else if (e.kind === 'rivalTech')
        this.notice(
          `rivalTech:${e.id}`,
          `${String(e.info?.name)} has better weapons now (tech ${String(e.info?.tech)} of 4): your weapons lab has your neighbours worried.`,
          'info',
        );
      else if (e.kind === 'decayed')
        this.notice(
          'decayed',
          'An abandoned building fell into ruin; the lot will clear.',
          'info',
          at,
          false,
        );
      // Big projects and elections (M17).
      else if (e.kind === 'projectStage')
        this.notice(`project:${e.id}`, `The ${civicName()} moves on to its next stage.`, 'info', at, false);
      else if (e.kind === 'projectWaiting')
        this.notice(
          `projectWaiting:${e.id}`,
          `Work on the ${civicName()} has stopped: the treasury can't pay for the next stage yet.`,
          'bad',
          at,
        );
      else if (e.kind === 'projectDone') {
        this.notice(`projectDone:${e.id}`, `The ${civicName()} is open!`, 'ok', at);
        this.audio?.play('place');
      } else if (e.kind === 'matchDay')
        this.notice('matchDay', 'Match day at the stadium: fans are driving in from all over.', 'info', at);
      else if (e.kind === 'launch')
        this.notice('launch', 'A rocket lifted off from the launch complex.', 'ok', at, false);
      else if (e.kind === 'seasonsNew')
        this.notice(
          'seasonsNew',
          'Seasons have come to this city. Cold weather now needs power for heating (and hot weather some for cooling): this first winter the city is spared, and from spring it eases in to count in full by next winter. The utilities advisor says how much power that will take.',
          'info',
        );
      else if (e.kind === 'campaign')
        this.notice(
          'campaign',
          'The election is six months away. Make up to two promises in the city panel (P → Election).',
          'info',
        );
      else if ((e.kind === 'scenarioWon' || e.kind === 'scenarioLost') && this.watchingRun) {
        // Watching someone's challenge run (M44): its end is the viewer bar's, never this player's.
      } else if (e.kind === 'scenarioWon' || e.kind === 'scenarioLost') {
        const sc = this.world.stats.scenario;
        const months = sc ? sc.monthsTaken : 0;
        const won = e.kind === 'scenarioWon';
        // Which of the two star rules a win met ('10': the first only).
        const rules = e.info?.rules === undefined ? undefined : String(e.info.rules);
        this.scenarioEnd = { won, stars: e.id, reason: String(e.info?.reason ?? ''), months, rules };
        // A weekly challenge (M44) keeps its best score on this device; a scenario its stars.
        const ch = this.challengeDef;
        if (ch) {
          // (One played with friends has no run of its own, and never goes on the board.)
          const score = sc?.challenge?.score;
          if (score !== undefined)
            void this.client
              .challengeRun()
              .catch(() => true)
              .then((run) => run && keepBest(ch.week, score));
          // Kept as it ended, so the score can still be posted another day.
          if (this.savesFirst) void this.saveTo(AUTO, 'Autosave', true);
        } else if (won && sc) recordWin(sc.id, e.id, months, rules);
        this.slowTo(0);
        this.notify();
      } else if (e.kind === 'electionWon' || e.kind === 'electionLost') {
        const share = Math.round(Number(e.info?.share ?? 0) * 100);
        this.notice(
          'election',
          e.kind === 'electionWon'
            ? `Re-elected with ${share}% of the vote! The region sends a grant, and residents are in a good mood.`
            : `Lost the election with ${share}% of the vote. For a year the council blocks tax rises and new loans.`,
          e.kind === 'electionWon' ? 'ok' : 'bad',
        );
      }
    }
  }

  /**
   * Urgent advice becomes a notification the first time it appears. Only the first new one pops
   * up as a toast; the rest go straight to the log, so a bad moment isn't a wall of red.
   */
  private adviceNotices(): void {
    // (In somebody else's town it is somebody else's business: a visitor can build no clinic.)
    if (this.readOnly) return;
    const keys = new Set<string>();
    let toasted = false;
    for (const a of this.advice) {
      // Homes a day or less from emptying (M42): said once, plainly, while there's time to act.
      if (a.emptying && a.emptying.hours <= 24) {
        const key = `emptying:${a.emptying.why}`;
        keys.add(key);
        if (!this.lastAdviceKeys.has(key)) {
          const what =
            a.emptying.why === 'utility' ? a.title.toLowerCase() : 'unhappy homes without services';
          this.notice(
            key,
            `Homes will start to empty soon (${what}). The advisors (J) say what to do: ${a.text}`,
            'bad',
            a.at,
            !toasted,
          );
          toasted = true;
        }
        continue;
      }
      // Disasters announce themselves; don't repeat them as advice.
      if (a.severity < 3 || a.title.endsWith('under way') || seenTo(a)) continue;
      const key = adviceKey(a);
      keys.add(key);
      if (this.lastAdviceKeys.has(key)) continue;
      this.notice(key, `${a.title}. ${a.text}`, 'bad', a.at, !toasted);
      toasted = true;
    }
    this.lastAdviceKeys = keys;
  }

  /** A milestone to show: its card waits for room, then stays a while (`MilestoneBanner`). */
  celebrate(index: number): void {
    this.celebration = index;
    this.audio?.play('fanfare');
    this.notify();
  }

  dismissCelebration(): void {
    this.celebration = null;
    this.notify();
  }

  /** Random disasters on? The disasters menu and Settings switch it, and in a shared city so may friends. */
  get randomDisasters(): boolean {
    return this.chosenDisasters ?? this.world.stats.randomDisasters;
  }

  setRandomDisasters(on: boolean): void {
    this.chosenDisasters = on;
    void this.dispatch({ type: 'setDisasters', on }).then((r) => {
      if (this.chosenDisasters === on) this.chosenDisasters = null;
      // (In a friend's city it may not be this player's to choose.)
      if (!r.ok) this.toast(r.reason, 'bad');
      this.notify();
    });
    this.notify();
  }

  /** "Step inside" as it was just switched, until the city says the same. */
  private chosenWalk: boolean | null = null;
  /** How the switch stands (`setWalk`). In a shared city only the host may move it. */
  get stepInside(): boolean {
    return this.chosenWalk ?? this.walks;
  }

  setStepInside(on: boolean): void {
    this.chosenWalk = on;
    void this.dispatch({ type: 'setWalk', on }).then((r) => {
      if (this.chosenWalk === on) this.chosenWalk = null;
      if (!r.ok) this.toast(r.reason, 'bad');
      this.notify();
    });
    this.notify();
  }

  updateSettings(patch: Partial<Settings>): void {
    // Choosing graphics by hand ends a check in progress: the player has decided.
    if (this.graphicsCheck && ('quality' in patch || 'shadows' in patch || 'drawDistance' in patch)) {
      this.graphicsCheck = null;
      patch = { ...patch, graphicsChecked: true };
    }
    const friends = this.settings.showFriendsBuildings;
    this.settings = { ...this.settings, ...patch };
    saveSettings(this.settings);
    this.applySettings();
    if (friends !== this.settings.showFriendsBuildings) this.renderer.civics.redrawLooks();
    this.notify();
  }

  /**
   * A player's own model to draw (M46): here, a friend's only with friends' buildings shown, and (with
   * `def`) only on a building it fits (its site, budget and kind: a room could name any model).
   */
  customModel(hash: string, def?: string): BakedModel | null {
    const m = this.buildings.get(hash);
    if (!m || (!m.mine && !m.stood && !this.settings.showFriendsBuildings)) return null;
    // The host turned custom buildings off in this room: everyone sees the game's own.
    if (this.net?.session.room?.rules.customBuildings === false) return null;
    if (def && !fitsTarget(m, targetOfDef(def))) return null;
    return m.baked;
  }

  /** The player's own that stand in a city stay on the device, whatever becomes of them (`StoredModel.stood`). */
  private watchLooks(): void {
    void this.buildings.standing(this.looksInCity());
    this.world.onCivics((changed) => {
      const looks = changed.flatMap((id) => this.world.civics.get(id)?.look ?? []);
      if (looks.length) void this.buildings.standing(looks);
    });
  }

  /** The hashes of the models the city's buildings wear (M46). */
  looksInCity(): string[] {
    const out = new Set<string>();
    for (const c of this.world.civics.values()) if (c.look && LOOK_HASH.test(c.look)) out.add(c.look);
    return [...out];
  }

  /**
   * Time the next few seconds of frames at the high preset and switch to the preset this device can
   * hold (M15): on the first launch's main menu, and from Settings.
   */
  startGraphicsCheck(): void {
    const gl = this.renderer.renderer.getContext();
    const device = currentDevice();
    const check = new GraphicsCheck(gpuName(gl), navigator.hardwareConcurrency || 0, device);
    // A phone needs no timing (M49): it starts on the Phone preset, never drawing High first.
    if (device === 'phone') {
      this.finishGraphicsCheck(check.frame(0, true)!);
      return;
    }
    this.updateSettings(GRAPHICS_PRESETS.high);
    this.graphicsCheck = check;
    this.notify();
  }

  private finishGraphicsCheck(r: CheckResult): void {
    this.graphicsCheck = null;
    this.graphicsResult = r;
    // A phone, or a device light enough for the Phone preset, draws 30 frames a second (M49).
    const cap = r.device === 'phone' || r.preset === 'phone' ? { fpsCap: 30 as const } : {};
    this.updateSettings({
      ...GRAPHICS_PRESETS[r.preset],
      graphicsChecked: true,
      autoGraphics: r.preset,
      ...cap,
    });
    const name = r.preset[0]!.toUpperCase() + r.preset.slice(1);
    this.toast(
      `Graphics set to ${name} for this device (${r.reason}). Change them any time in Settings.`,
      'info',
      7000,
    );
  }

  /** Push the settings to the audio engine, renderer, camera and interface. */
  applySettings(): void {
    const s = this.settings;
    this.audio?.apply(s);
    const q = QUALITY_PARAMS[s.quality];
    const d = DRAW_DISTANCE_PARAMS[s.drawDistance];
    this.renderer.tiltShiftOn = s.tiltShift;
    this.renderer.applyGraphics({
      // Battery saver (M49) draws three pixels in four (a ratio of 0.87 each way).
      pixelRatio: q.pixelRatio * (s.batterySaver ? 0.87 : 1),
      maxPixels: q.maxPixels * (s.batterySaver ? 0.75 : 1),
      trees: q.trees,
      water: q.water,
      effects: q.effects,
      lodGap: q.lodGap,
      lodDistance: q.lodDistance,
      shadows: s.shadows,
      shadowMap: q.shadowMap,
      fogScale: d.fog,
      treeDetail: d.treeDetail,
      crowd: q.crowd,
      post: { aoSamples: q.ao, aoBlur: q.aoBlur, glow: q.glow, samples: q.samples, aoFar: q.aoFar },
      cascades: q.cascades,
      ground: q.ground,
      closeShadowHz: q.closeShadowHz,
      units: q.units,
      quality: s.quality,
    });
    this.renderer.calm.reduceFlashes = s.reduceFlashes;
    this.renderer.controller.edgeScroll = s.edgeScroll;
    // A flicked map glides on, unless the system asks for less motion.
    this.renderer.controller.glide = !prefersReducedMotion();
    this.renderer.controller.pointerDevice = s.pointer;
    applyUiScale(s.uiScale);
  }

  /** The weekly challenge this city plays (or played), if it's a challenge city (M44). */
  get challengeDef(): ChallengeDef | null {
    const ch = this.world.options.challenge;
    return ch && this.world.stats.scenario?.id === ch.id ? ch : null;
  }

  /** Ask the board for this week's challenge (M44); offline, the generator's on the page's clock. */
  async refreshChallenge(): Promise<ChallengeNow> {
    const now = await this.challenges.current();
    this.challengeNow = now;
    this.notify();
    return now;
  }

  /**
   * Post this challenge city's run to the board (M44), under `name`, with the player's groups. Only a
   * finished challenge's run goes: it is the run as it stood when the challenge ended.
   */
  async postChallenge(name: string): Promise<PostReply> {
    const def = this.challengeDef;
    const fail = (why: string): PostReply => ({ ok: false, why, status: 0 });
    if (!def) return fail('This isn’t a challenge city');
    if (this.challengePost.busy) return fail('Already posting');
    this.challengePost = { busy: true, reply: this.challengePost.reply };
    this.notify();
    let reply: PostReply;
    try {
      const run = await this.client.challengeRun();
      if (!run) reply = fail('Played with friends, this try’s score can’t go on the board');
      else if (!run.final) reply = fail('Finish the challenge first');
      else if (!this.challenges.online) reply = fail('The board isn’t available right now');
      else reply = await this.challenges.post(def.week, run, name, loadGroups());
      if (reply.ok && run) keepPosted(def.week, run.score);
    } catch (e) {
      reply = fail(e instanceof Error ? e.message : String(e));
    }
    this.challengePost = { busy: false, reply };
    this.notify();
    return reply;
  }

  /** This city's weekly challenge is over, and the board would still take its score. */
  get scoreToPost(): boolean {
    const ch = this.world.stats.scenario?.challenge;
    return (
      !!ch?.final && !!this.challengeDef && !this.watchingRun && this.challenges.online && boardOpen(ch.week)
    );
  }

  /**
   * A weekly challenge's end card again, which is where its score is posted from. It comes by itself once, as
   * the challenge ends, and there was no way back to it.
   */
  openChallengeEnd(): void {
    const sc = this.world.stats.scenario;
    if (!sc || !this.scoreToPost) return;
    const { stars, reason } = sc;
    this.scenarioEnd = { won: sc.status === 'won', stars, reason, months: sc.monthsTaken };
    if (!this.net) this.setSpeed(0);
    this.drawNow();
  }

  /** Watching a run (M44): straight to its end, or back to watching it play. */
  rushRun(on: boolean): void {
    if (!this.watchingRun || this.watchingRun.result) return;
    this.watchingRun.rush = on;
    this.client.watchRush(on);
    this.notify();
  }

  inMenu(): boolean {
    return this.mode === 'menu';
  }

  get screen(): Screen | null {
    return this.screens[this.screens.length - 1] ?? null;
  }

  /** Open a menu screen on top of any others; in a city, the game pauses while menus are up. */
  openScreen(s: Screen): void {
    // A new city founded from anywhere but the friends screen is the player's own (F4).
    if (s === 'newGame' && this.screen !== 'friends') this.forgetFriendsChoice();
    if (this.mode === 'play' && this.screens.length === 0) {
      // (On a phone what was being said lay across the menu's buttons. All of it is in Notifications.)
      if (isPhone()) this.toasts = [];
      if (!this.net) {
        this.speedBeforeMenu = this.speed;
        this.setSpeed(0);
      }
      this.tools.use('select');
      this.select(null);
    }
    this.popup = null;
    this.screens = [...this.screens, s];
    this.renderer.controller.inputEnabled = false;
    this.drawNow();
  }

  /** Back out of the top screen (the main menu itself never closes). */
  closeScreen(): void {
    if (this.mode === 'menu' && this.screens.length <= 1) return;
    // Backing out of the friends or new-city screen drops what the lobby chose (F4): a city founded
    // later must not be shared, or put in a region, without the player knowing.
    if (this.screen === 'friends' || this.screen === 'newGame') this.forgetFriendsChoice();
    this.screens = this.screens.slice(0, -1);
    if (this.screens.length === 0) this.resumeFromMenu();
    this.drawNow();
  }

  /** Out of the screen on top, by Escape or Back: in the builder a step at a time, as there is a building in it. */
  stepOut(): void {
    if (this.cover) return this.cover();
    if (this.screen === 'inside') return this.comeOut();
    if (this.screen !== 'builder' || !this.builderBack?.()) this.closeScreen();
  }

  /** Close every menu and carry on playing. */
  resume(): void {
    if (this.mode !== 'play') return;
    this.screens = [];
    this.resumeFromMenu();
    this.drawNow();
  }

  /** The speed the city's time has: with a menu up, the one it goes back to as the menus close. */
  get pace(): Speed {
    return this.speedBeforeMenu ?? this.speed;
  }

  /**
   * Set time's speed without starting it behind an open menu: there it is what closing the menus gives back.
   * (Saved from the menu, as the tutorial's card says to, the city ran on under "Paused", and Resume stopped it.)
   */
  setPace(speed: Speed): void {
    if (this.speedBeforeMenu === null) this.setSpeed(speed);
    else this.speedBeforeMenu = speed;
  }

  private resumeFromMenu(): void {
    this.renderer.controller.inputEnabled = true;
    if (this.speedBeforeMenu !== null) this.setSpeed(this.speedBeforeMenu);
    this.speedBeforeMenu = null;
    this.quitUnsaved = false;
  }

  /** What the page keeps beside the city, for a save's head: a slot's and an exported file's alike. */
  private saveHead(): Partial<SaveMeta> {
    const add: Partial<SaveMeta> = {};
    // The key its timelapse is kept under on this device goes with the city (M45).
    if (this.timelapse.key) add.timelapse = this.timelapse.key;
    // And the players' own models its buildings wear, so it opens anywhere with them (M46).
    const models = this.buildings.forSave(this.looksInCity());
    if (models.length) add.models = models;
    // And the residents the player follows (City Life).
    this.life.save(add);
    // Whose save it is: an autosave never lands on another city's (`autosave.ts`).
    add.city = this.city.id;
    // For its picture in the lists: a desert town isn't drawn in a meadow.
    add.climate = this.world.stats.weather.climate;
    return add;
  }

  /**
   * The city as a file to keep or send, with all a save by hand has in its head but the city's seat in a
   * shared region: whoever opens the file isn't to sit in it.
   */
  async exportCity(): Promise<void> {
    try {
      const save = await this.client.save();
      Object.assign(save.meta, this.saveHead());
      if ((await exportSave(save)) !== 'cancelled') this.backedUp();
    } catch (e) {
      this.toast('The city couldn’t be exported. Try again in a moment.', 'bad', 6000);
      reportProblem('save', e, { message: 'An export failed' });
    }
  }

  /** Save the city to a slot (with an optional label for the slot list). */
  async saveTo(slot: string, label?: string, quiet = false): Promise<boolean> {
    // A neighbour's city seen read-only is theirs: it never lands in this browser's saves (F5).
    if (this.readOnly) {
      if (!quiet) this.toast('You’re visiting a neighbour’s city: nothing here is saved.', 'info');
      return false;
    }
    // A lesson's town is practice: autosaves leave the player's own cities alone (a save on purpose goes).
    if (this.lessonTown && slot === 'auto') return false;
    // Likewise a quick match's city (M43): kept only when the player chooses to.
    if (this.match.active && !this.match.kept && slot === 'auto') return false;
    // A weekly challenge city (M44) autosaves to a slot of its own, leaving the player's city alone (a
    // friend's challenge played in their room is the friend's: it goes with the autosaves).
    const auto = slot === AUTO;
    const challenge = this.challengeDef;
    if (challenge && auto && !inFriendsRoom(this.city)) {
      slot = CHALLENGE;
      label = `Challenge, week ${challenge.week + 1}`;
    } else if (!auto && gamesOwn(slot)) {
      // An autosave set aside is another city's, and the challenge's goes with the next one, as a room's own
      // copy does: none is the place for a save by hand.
      slot = newSlotId();
      label = undefined;
    }
    // One at a time: asked for while another is being written (leaving for the menu in the middle of an
    // autosave), it's written after that one. It was said the city couldn't be saved.
    for (let k = 0; this.saving; k++) {
      if (k >= SAVE_TURNS) return false;
      await Promise.race([this.saveDone, new Promise((r) => setTimeout(r, SAVE_WAIT_MS))]);
    }
    // A city that has stopped never takes the place of its last good save by itself (`saveAndReopen` keeps it).
    if (auto && this.halted && this.savedIn) return false;
    this.saving = true;
    let done = (): void => undefined;
    this.saveDone = new Promise((r) => (done = r));
    this.notify();
    try {
      const add = this.saveHead();
      // A city in a shared region rejoins it when this save is opened again (M32); the binding is the
      // city's, so another city saved over this slot later doesn't inherit it (F6).
      if (this.boundRegion) add.region = { ...this.boundRegion };
      // The worker makes the file itself: turning a big city into text and gzipping it here stopped the page.
      const s = await this.client.savePacked(add);
      let info: SlotInfo;
      // (Not over the player's own try, by a friend's they went on with, say.)
      if (slot === CHALLENGE && !isTheTry(this.city, await slotInfo(CHALLENGE))) slot = AUTO;
      if (slot === AUTO)
        info = await writeAutosave(this.city, s, challenge ? undefined : this.world.stats.scenario?.id);
      else info = await (slot === CHALLENGE ? writeChallenge(s, label) : writeSlot(slot, s, label));
      if (auto) this.city = { ...this.city, wrote: info.savedAt };
      if (auto && this.net?.mine) this.net.saved(sharedCity(this.city));
      this.savedIn = info.slot;
      this.lastSavedAt = performance.now();
      this.quitUnsaved = false;
      this.unsavedAway = null;
      if (!auto) {
        this.slot = slot;
        this.manualSaves++;
      }
      // The slot's name, as the load list shows it, not the city's (P22).
      if (!quiet) this.toast(`Saved “${info.label}”`, 'ok');
      return true;
    } catch (e) {
      // (By itself it is tried again before long: said now and then, not each time.)
      const now = performance.now();
      const words = `The city couldn’t be saved. ${storageWords(e)}`;
      // (Said to a page on its way into a pocket, nobody read it, and it wasn't said again: `cameBack`.)
      if (auto && this.pageAway?.gone) this.unsavedAway = words;
      else if (!auto || now - this.unsavedSaid > UNSAVED_SAY_MS) {
        if (auto) this.unsavedSaid = now;
        this.toast(words, 'bad', 9000);
      }
      if (auto) this.autosaveFailed = now;
      reportProblem('save', e, { message: auto ? 'An autosave failed' : 'A save failed' });
      return false;
    } finally {
      this.saving = false;
      done();
      this.notify();
    }
  }

  /**
   * Autosave now and then (settings), unless the city has gone bankrupt or isn't this player's (a
   * visit, F5). `force` skips the wait (tests); resolves with whether it saved.
   */
  autosave(now: number, force = false): Promise<boolean> {
    const inMatch = this.match.active && !this.match.kept;
    const every = inMatch ? MATCH_KEEP_MS : this.settings.autosaveMinutes * 60_000;
    if (
      this.mode !== 'play' ||
      this.readOnly ||
      (every <= 0 && !force) ||
      this.saving ||
      this.world.stats.bankrupt
    )
      return Promise.resolve(false);
    if (!this.lastSavedAt) this.lastSavedAt = now;
    if (now - this.lastSavedAt < every && !force) return Promise.resolve(false);
    // One that failed (a full device) was tried again with every frame, the city stopping for each.
    if (!force && now - this.autosaveFailed < AUTOSAVE_AGAIN_MS) return Promise.resolve(false);
    return inMatch ? this.keepMatch(now) : this.saveTo('auto', 'Autosave', true);
  }

  /**
   * The page was hidden (another app, the lock screen, another tab): a phone may close a hidden page
   * without a word, so the autosave is brought up to date first. Only where autosaving is on, and not
   * straight after a save (or the city's opening).
   */
  saveOnHide(now = performance.now()): Promise<boolean> {
    // (A map being edited is no city: its draft, if anything on it has changed.)
    if (this.editor?.dirty) return this.editor.save(true);
    this.keepMatchHub();
    if (this.freshlySaved(now)) return Promise.resolve(false);
    this.hideSaves++;
    return this.autosave(now, true);
  }

  /**
   * The page is back, gone since `at`. A city played on in another tab meanwhile (a friend's invite opened one, and
   * Continue went on from there) goes on from that: here it stood as it was an hour before, and saved itself over
   * the newer one, which Continue then passed by. Nothing is lost by it, as this page saved itself as it went.
   */
  async cameBack(at: number): Promise<void> {
    await this.saveDone;
    if (this.unsavedAway) {
      this.toast(this.unsavedAway, 'bad', 9000);
      this.unsavedSaid = performance.now();
      this.unsavedAway = null;
    }
    if (!this.keepsSaves || this.region || this.makingVideo || this.settings.autosaveMinutes <= 0) return;
    const { id, wrote } = this.city;
    for (const slot of [AUTO, asideSlot(id)]) {
      const s = await slotInfo(slot).catch(() => undefined);
      if (s?.city !== id || s.savedAt === wrote || !(Date.parse(s.savedAt) > at)) continue;
      if (s.tick > this.world.stats.tick) return goTo(`${location.pathname}?load=${slot}&tab=1`);
    }
  }

  /** The autosave brought up to date before something a phone may not live through (`goDown`). */
  private saveIfDue(now = performance.now()): Promise<boolean> {
    return this.freshlySaved(now) ? Promise.resolve(false) : this.autosave(now, true);
  }

  /** Is there nothing to bring up to date: autosaving is off, or the city was saved or opened just now? */
  private freshlySaved(now: number): boolean {
    if (this.settings.autosaveMinutes <= 0 && !(this.match.active && !this.match.kept)) return true;
    return !!this.lastSavedAt && now - this.lastSavedAt < SAVE_ON_HIDE_AFTER_MS;
  }

  /** When an autosave last failed, and when the player was last told of it (page clock). */
  private autosaveFailed = -Infinity;
  private unsavedSaid = -Infinity;
  /** What went wrong with the save made as the page went, to say as it is back. */
  private unsavedAway: string | null = null;

  /** Saves made because the page was hidden (tests). */
  hideSaves = 0;

  /** The guard on the browser's Back (`backGuard.ts`; set at start-up). */
  backGuard: BackGuard | null = null;

  /**
   * The browser's Back in a city (`backGuard.ts`): close the screen on top or Make timelapse's card,
   * else what Escape does (leave the tool, close the panel, open the pause menu).
   */
  back(): void {
    if (this.screen || this.cover) this.stepOut();
    else if (this.seat) this.seat.leave();
    else if (this.street) this.street.leave();
    else if (this.timelapseCard) this.closeTimelapse();
    else this.tools.back();
  }

  /** Quit couldn't save, and the next Quit leaves without: until the player plays on, or a save goes in. */
  private quitUnsaved = false;

  /** Whether the city still runs (`cityHealth.ts`). */
  readonly health = new CityHealth({
    messages: () => this.client.messages,
    blind: () => this.renderer.blind || this.undrawn,
    visible: () => document.visibilityState === 'visible',
    giveUp: (why) => {
      reportProblem('worker', why);
      this.client.giveUp(why);
    },
    changed: () => {
      // Its clock stands still, and says so.
      if (this.health.trouble === 'stopped' && !this.net && !this.match.active) this.speed = 0;
      this.drawNow();
    },
  });

  /** The latest frame couldn't be drawn (`runFrames`). */
  undrawn = false;

  /** The city can't go on, so that what it is now is no good save of it (its picture gone, it is). */
  get halted(): boolean {
    const t = this.health?.trouble;
    return t === 'stopped' || t === 'silent';
  }

  /** Is this a city whose saves are the player's: not a visit's, a lesson's, a friend's room's or a match's? */
  get keepsSaves(): boolean {
    return this.savesFirst && !this.net;
  }

  /** The save this city was opened from or last written to, and when that was (page clock). */
  get lastSave(): { slot: string; at: number } | null {
    return this.savedIn ? { slot: this.savedIn, at: this.lastSavedAt } : null;
  }

  /** That save, as an address goes back to it: an autosave by its city, which another tab's may move aside. */
  private get wayBack(): string {
    return !this.savedIn || isAutosave(this.savedIn) ? asideSlot(this.city.id) : this.savedIn;
  }

  /** Back to the city's last save (it has stopped). */
  async openLastSave(): Promise<void> {
    if (this.savedIn) await openSave(this.wayBack);
  }

  /**
   * A city that has stopped, saved as it stands and opened again: what the sim works out beside its saved state
   * is worked out afresh then, which is most of what can go wrong. In a slot of its own, so the last good save
   * is still there if it isn't put right.
   */
  async saveAndReopen(): Promise<void> {
    if (!this.halted) {
      if (await this.saveTo('auto', 'Autosave', true)) await this.openLastSave();
      return;
    }
    const slot = 'stopped';
    if (await this.saveTo(slot, `${this.world.stats.cityName}, as it stopped`, true))
      goTo(`${location.pathname}?load=${slot}`);
  }

  /** Autosave, then go back to the main menu (if saving fails, a second try leaves without it). */
  async quitToMenu(): Promise<void> {
    // A quick match's city (M43) isn't autosaved: its player leaves the match (out; it goes on).
    if (this.match.active && !this.match.kept) return this.leaveMatch();
    if (
      !this.readOnly &&
      !this.lessonTown &&
      !this.world.stats.bankrupt &&
      !this.quitUnsaved &&
      // (A stopped city's last save is left as it is.)
      !(this.halted && this.savedIn) &&
      !(await this.saveTo('auto', 'Autosave', true))
    ) {
      this.quitUnsaved = true;
      this.toast('The city could not be saved. Choose Quit again to leave without saving.', 'bad', 8000);
      return;
    }
    this.leaveRoom(false);
    // A city in a shared region leaves it as its player does, keeping its place: its last save goes
    // to the region first, so a friend's raid while it's away is fought in the city as it was left.
    const link = this.region;
    if (link) {
      this.region = null;
      // (A last report that couldn't be made is no reason to stay: leaving did nothing.)
      await Promise.race([link.leave().catch(() => undefined), new Promise((r) => setTimeout(r, 6000))]);
    }
    goTo(location.pathname);
  }

  /**
   * Is there a city here to save before the page goes? Not a visit's, a lesson's (practice: it starts afresh
   * from Learn), a quick match's or a bankrupt one.
   */
  get savesFirst(): boolean {
    return (
      this.mode === 'play' &&
      !this.readOnly &&
      !this.lessonTown &&
      !(this.match.active && !this.match.kept) &&
      !this.world.stats.bankrupt
    );
  }

  /** Switch to a downloaded new version: save the city first (to the autosave), then reload. */
  async applyUpdate(): Promise<void> {
    if (this.updating) return;
    this.updating = true;
    this.notify();
    if (this.savesFirst && !(await this.saveTo('auto', 'Autosave', true))) {
      this.updating = false;
      this.toast(
        'The city could not be saved, so the new version waits. Try again after saving.',
        'bad',
        8000,
      );
      return;
    }
    this.updates.apply();
  }

  // ------------------------------------------------------------------ down in the street (src/street)

  /** The player down in the street, on foot or at the wheel; null up here. */
  street: Street | null = null;
  private goingDown = false;
  /** Friends down there too. */
  readonly mates = new StreetMates(this);

  /** Is this a city players go down into as a person? (Chosen when it is founded, and later on: `setWalk`.) */
  get walks(): boolean {
    return !this.world.stats.fromAbove;
  }
  private broughtUp = false;

  /**
   * "Step inside" is off, and the player is down there still: a shared city's host may switch it under anybody. They
   * are told once, and go up the way they would have by themselves: out of the room first, off the ride, then up.
   */
  private bringUp(): void {
    const indoors = this.screen === 'inside';
    if (!indoors && !this.seat && !this.street) return void (this.broughtUp = false);
    if (!this.broughtUp) {
      this.broughtUp = true;
      const host = this.net?.session.isHost ? null : this.net?.session.players.find((p) => p.host)?.name;
      this.toast(
        host
          ? `${host} switched “Step inside” off for this city, so you’re back up above it`
          : '“Step inside” is off for this city now, so you’re back up above it',
        'info',
        9000,
      );
    }
    this.cover?.();
    if (indoors) this.comeOut();
    else if (this.seat) this.seat.leave();
    else this.street?.leave();
  }

  /** May the player go down into the street now? */
  get canGoDown(): boolean {
    return this.walks && this.mode === 'play' && !this.photo && !this.screen && !this.modal && !this.viewing;
  }

  /**
   * Down into the city: on foot on the pavement nearest (x, z), or, `facing` a way, at that very spot; or at the wheel of
   * the car with this number.
   */
  async goDown(at: { x: number; z: number; car?: number; facing?: number }): Promise<boolean> {
    if (this.street || this.goingDown || !this.canGoDown) return false;
    this.goingDown = true;
    const slow = setTimeout(() => this.toast('On the way down…', 'info', 2500), 700);
    try {
      const part = await STREET.load();
      if (this.street || this.seat || !this.canGoDown) return false;
      this.onlyTheView();
      this.street = part.goDown(this, at);
      this.mates.down();
      // A phone asks the most of itself down there, and may close the page for it: what the player has
      // built up to now is kept first.
      void this.saveIfDue();
    } finally {
      this.goingDown = false;
      clearTimeout(slow);
    }
    this.notify();
    return true;
  }

  /** The camera is back up where it was. */
  streetOver(): void {
    const from = this.street && { x: this.street.self.x, z: this.street.self.z };
    this.street?.dispose();
    this.street = null;
    if (from) this.dig.cameUp(from);
    this.drawNow();
  }

  // ------------------------------------------------------------------ on a ride (src/seat)

  /** The player in the seat of a coaster of the theme park, or of another ride; null anywhere else. */
  seat: ParkSeat | null = null;
  private sittingDown = false;

  /** Into the front seat of this ride, from the map or from the street. */
  async rideCoaster(id: number): Promise<boolean> {
    if (this.seat || this.sittingDown || !this.canGoDown) return false;
    this.sittingDown = true;
    try {
      const [part] = await Promise.all([SEAT.load(), this.mates.aboard()]);
      if (this.seat || !this.canGoDown) return false;
      if (!this.street) this.onlyTheView();
      // (The card goes in one picture and they set out in the next: both at once held a phone up.)
      this.drawNow();
      await this.renderer.drawn(1);
      if (this.seat || !this.canGoDown) return false;
      this.seat = part.sitDown(this, id);
      if (!this.seat) return false;
      // (And what is over the view comes after the first picture.)
      await this.renderer.drawn(1);
    } finally {
      this.sittingDown = false;
    }
    this.notify();
    return true;
  }

  /** They are off it, and the camera is where it was. */
  seatOver(): void {
    this.seat?.dispose();
    this.seat = null;
    this.drawNow();
  }

  /** Nothing in hand, nothing picked and nothing open: the view is about to be somebody's own. */
  private onlyTheView(): void {
    this.tools.use('select');
    this.select(null);
    this.overlay.set(null);
    this.panel = null;
    this.popup = null;
    this.shortcutsOpen = false;
  }

  /** Something has just been paid for, and is looked at with nothing else in the way. */
  get justPaid(): boolean {
    return this.high.showing || !!this.home.moment;
  }

  /** The player (or their system) asks for less movement on screen. */
  get lessMotion(): boolean {
    return prefersReducedMotion();
  }

  // ------------------------------------------------------------------ photo mode (M16)

  /** Photo mode: the interface hides and the camera is free to come down to street level. */
  enterPhoto(): void {
    if (this.photo || this.street || this.seat || this.mode !== 'play' || this.screen) return;
    this.tools.use('select');
    this.select(null);
    this.overlay.set(null);
    this.panel = null;
    this.popup = null;
    this.shortcutsOpen = false;
    this.setHint(null);
    this.photoSpeed = this.speed || 1;
    this.photo = {
      hour: null,
      season: null,
      weather: null,
      fov: DEFAULT_FOV,
      zones: false,
      dof: 0,
      tiltShift: 0,
      focus: 100,
      grade: 'natural',
      panel: true,
      running: this.speed > 0,
      scale: 1,
      follow: null,
      picking: false,
      saved: null,
      note: null,
    };
    this.renderer.setPhoto(this.photo);
    this.notify();
  }

  exitPhoto(): void {
    if (!this.photo) return;
    this.photo = null;
    this.followLast = null;
    this.renderer.controller.follow = null;
    this.renderer.setPhoto(null);
    this.notify();
  }

  setPhoto(patch: Partial<PhotoState>): void {
    const p = this.photo;
    if (!p) return;
    // A season or weather picked for the photo shows at once (M22).
    if ('season' in patch || 'weather' in patch) this.renderer.weather.snapNext = true;
    if ('running' in patch && patch.running !== p.running && !this.net) {
      if (patch.running) this.setSpeed(this.photoSpeed);
      else {
        this.photoSpeed = this.speed || this.photoSpeed;
        this.setSpeed(0);
      }
    }
    if ('follow' in patch) {
      this.followLast = null;
      if (!patch.follow) this.renderer.controller.follow = null;
      else this.renderer.controller.setPose({ distance: 16, tilt: -0.12 });
    }
    Object.assign(p, patch);
    this.notify();
  }

  /** Where something that can be followed is this frame. */
  private followPose(f: FollowTarget): { x: number; y: number; z: number; heading?: number } | null {
    const r = this.renderer;
    if (f.kind === 'car') return r.traffic.car(f.id) ?? null;
    if (f.kind === 'walker') return r.pedestrians.walker(f.id) ?? null;
    if (f.kind === 'bus') return r.transit.busPoses[f.id] ?? null;
    return r.vehicles.positions.get(f.id) ?? null;
  }

  /** The car, bus, walker or service vehicle nearest a point on the ground, within `reach` metres. */
  private followableNear(
    x: number,
    z: number,
    reach: number,
    kinds?: FollowTarget['kind'][],
  ): FollowTarget | null {
    const r = this.renderer;
    let best: FollowTarget | null = null;
    let bestD = reach;
    const consider = (kind: FollowTarget['kind'], id: number, px: number, pz: number) => {
      if (kinds && !kinds.includes(kind)) return;
      const d = Math.hypot(px - x, pz - z);
      if (d < bestD) {
        bestD = d;
        best = { kind, id };
      }
    };
    const car = r.traffic.carAt(x, z, reach);
    if (car) consider('car', car.id, car.x, car.z);
    const walker = r.pedestrians.walkerAt(x, z, Math.min(reach, 6));
    if (walker) consider('walker', walker.id, walker.x, walker.z);
    r.transit.busPoses.forEach((b, i) => consider('bus', i, b.x, b.z));
    for (const [id, v] of r.vehicles.positions) consider('vehicle', id, v.x, v.z);
    return best;
  }

  /** A click in photo mode: while picking, follow what's under it; with the controls hidden, they come back. */
  photoClick(clientX: number, clientY: number): void {
    const p = this.photo;
    // (A phone has no H to press: hidden there, they were gone for good.)
    if (p && !p.panel && !p.picking) return this.setPhoto({ panel: true });
    if (!p?.picking) return;
    const g = this.renderer.controller.screenToGround(clientX, clientY);
    const f = g ? this.followableNear(g.x, g.z, 12) : null;
    if (f) this.setPhoto({ follow: f, picking: false, note: null });
    else this.setPhoto({ note: 'Nothing to follow there: click a car, bus or person.' });
  }

  /**
   * Follow a car, bus, person or service vehicle near the middle of the view: of those within a few
   * hundred metres, one with a good stretch of its trip still ahead (a car about to park makes a
   * short ride).
   */
  followNearest(kinds?: FollowTarget['kind'][]): boolean {
    const r = this.renderer;
    const t = r.controller.current;
    const want = (k: FollowTarget['kind']) => !kinds || kinds.includes(k);
    let best: FollowTarget | null = null;
    let score = -Infinity;
    const consider = (f: FollowTarget, x: number, z: number, ahead: number) => {
      const d = Math.hypot(x - t.x, z - t.z);
      if (d > 400) return;
      // Nearer is better, but a long way still to go matters more.
      const s = Math.min(ahead, 600) - d * 0.5;
      if (s > score) {
        score = s;
        best = f;
      }
    };
    // A car held at a junction makes a dull start to a ride: prefer one on the move.
    if (want('car'))
      for (const c of r.traffic.cars)
        consider({ kind: 'car', id: c.id }, c.x, c.z, r.traffic.remaining(c) - (c.waited > 0 ? 400 : 0));
    if (want('walker'))
      for (const w of r.pedestrians.walkers)
        consider({ kind: 'walker', id: w.id }, w.x, w.z, r.pedestrians.remaining(w) * 4);
    // Buses run their loop for good; service vehicles are followed to wherever they're going.
    if (want('bus')) r.transit.busPoses.forEach((b, i) => consider({ kind: 'bus', id: i }, b.x, b.z, 600));
    if (want('vehicle'))
      for (const [id, v] of r.vehicles.positions) consider({ kind: 'vehicle', id }, v.x, v.z, 300);
    const f = best as FollowTarget | null;
    if (f) this.setPhoto({ follow: f, picking: false, note: null });
    else this.setPhoto({ note: 'Nothing like that is moving near here to follow.' });
    return !!f;
  }

  /** Each frame in photo mode: keep the follow camera on its target and focus on what it looks at. */
  private photoFrame(dt: number): void {
    const p = this.photo!;
    const c = this.renderer.controller;
    if (p.follow) {
      const pos = this.followPose(p.follow);
      if (!pos) {
        this.setPhoto({
          follow: null,
          note: `The ${p.follow.kind === 'vehicle' ? 'vehicle' : p.follow.kind} has arrived.`,
        });
      } else {
        // The camera sits behind it. (In a paused city it has yet to be seen moving: which way it faces will do.
        // From wherever the view was, the camera was as likely as not inside a shop.)
        const { heading } = pos;
        this.followLast ??= new FollowHeading(
          pos.x,
          pos.z,
          heading === undefined ? c.goal.yaw : behind(heading),
        );
        c.follow = { x: pos.x, y: pos.y, z: pos.z, yaw: this.followLast.move(pos.x, pos.z, dt) };
      }
    }
    // Autofocus: keep what the camera looks at sharp.
    p.focus = c.current.distance;
  }

  /** Save the view as a PNG (photo mode): to a computer's downloads, or through a phone's share sheet. */
  async savePhoto(): Promise<PhotoState['saved']> {
    const p = this.photo;
    if (!p) return null;
    const shot = this.renderer.capture(p.scale);
    const blob = await shot.blob;
    if (!blob) {
      this.setPhoto({ note: 'The photo could not be saved (the browser refused to encode it).' });
      return null;
    }
    const d = dateOf(this.world.stats.tick);
    const name = `${this.world.stats.cityName} ${MONTH_NAMES[d.month]} year ${d.year}.png`;
    // (On a phone the share sheet, with Save Image in it: a plain download went to an iPhone's Files, where
    // nobody looks for a photo.)
    const how = await shareOrDownload(blob, name, this.world.stats.cityName);
    if (how === 'cancelled') return null;
    this.audio?.play('place');
    const saved = { width: shot.width, height: shot.height, bytes: blob.size, shared: how === 'shared' };
    this.setPhoto({ saved, note: null });
    this.life.stickers.count('photos');
    return saved;
  }

  /** The first-city tutorial (M42): its cards, pauses, camera moves and first-problem lessons. */
  tutorial!: TutorialRunner;
  /** Which tip's moment has come (`tutorial.ts`). */
  private pickTip!: Town['pickTip'];

  /** What a city's page has and the menu hasn't: the people, the paper and the stickers, and who teaches. */
  bringTown(town: Pick<Town, 'People' | 'Paper' | 'StickerBook' | 'TutorialRunner' | 'pickTip'>): void {
    this.life.bring(town);
    this.tutorial = new town.TutorialRunner(this);
    this.pickTip = town.pickTip;
  }

  /** What the tutorial has seen the player open: the budget, the advisors, a coverage map. */
  get tutorialSaw(): Set<string> {
    return this.tutorial.saw;
  }
  /** Saves the player made themselves since the page opened (the tutorial's Save step). */
  manualSaves = 0;
  /** The card on how a friend's room works is open (M42). */
  roomIntro = false;

  openRoomIntro(): void {
    this.roomIntro = true;
    // (On a phone the room's panel, whose button this is, would lie over it.)
    this.oneSheet('card');
    this.notify();
  }

  closeRoomIntro(): void {
    this.roomIntro = false;
    this.updateSettings({ roomIntro: true });
  }

  /**
   * The first-city tutorial is for a city of the player's own: in a lesson's practice town, a neighbour's on a visit,
   * a friend's room, and where a scenario, a challenge or a match has goals of its own, it waits at its step.
   */
  get tutorialMay(): boolean {
    if (this.lessonTown || this.readOnly || inFriendsRoom(this.city)) return false;
    return !this.match.active && !this.world.stats.scenario;
  }

  /** And it is this one's: a second city, founded without it, opened with the first one's step on show. */
  get tutorialHere(): boolean {
    const whose = this.settings.tutorialCity;
    return this.tutorialMay && (!whose || whose === this.city.id);
  }

  startTutorial(): void {
    // Started from Settings with a panel left open behind the menu, its first card didn't show: a panel
    // hides the cards that aren't about it.
    this.closePanel();
    this.tutorial.start();
  }
  tutorialCard() {
    return this.tutorial?.card() ?? null;
  }
  tutorialNext(): void {
    this.tutorial.next();
  }
  leaveTutorial(): void {
    this.tutorial.leave();
  }
  continueTutorial(): void {
    this.tutorial.resume();
  }
  endTutorial(): void {
    this.tutorial.end();
  }
  /** A lesson's prepared town (M42): never autosaved over the player's own cities. */
  lessonTown = false;

  /** Play one of Learn's lessons on the town it opened (M42). */
  startLesson(id: string): boolean {
    this.lessonTown = true;
    return this.tutorial.startLesson(id);
  }

  /** Back to the main menu's Learn screen, the lesson's town left as it is (it isn't saved). */
  backToLearn(): void {
    this.tutorial.next();
    goTo(`${location.pathname}?screen=learn`);
  }
  endLesson(): void {
    this.tutorial.endLesson();
  }

  /** The city came to the size for a theme park just now (a tip says so). */
  readonly parkOpens = new ParkOpens();

  /** Advance past tutorial steps the player has already done; show a tip whose moment has come. */
  private checkGuidance(): void {
    // (No card shows in photo mode: one that came stopped the city unseen, and flew the photographer's camera away.)
    if (this.mode !== 'play' || !this.tutorial || this.photo) return;
    this.tutorial.check();
    // Tips wait for the tutorial (where it isn't waiting itself), and come one at a time.
    const taught = this.tutorialHere && this.settings.tutorialStep >= 0;
    this.parkOpens.look(this.world.stats, taught, parkMay(this) && !this.readOnly);
    if (!this.settings.tips) return;
    // (Its last card is one thing to read, too.)
    if (taught || this.tutorial.card()) return void (this.tipGone = performance.now());
    const hidden = !!this.screen || !!this.panel;
    const soon = performance.now() - this.tipGone < TIP_REST;
    const seen = new Set(this.settings.seenTips);
    const tip = this.pickTip(this, this.tip, hidden, seen, soon, this.home.alone());
    if (tip === this.tip) return;
    if (this.tip) this.tipGone = performance.now();
    this.tip = tip;
    // (On a phone the present goes as a tip comes, and comes back as it goes: in one go, never both.)
    if (this.home.offered) this.drawNow();
    if (tip && !this.settings.seenTips.includes(tip.id))
      this.updateSettings({ seenTips: [...this.settings.seenTips, tip.id] });
    else this.notify();
  }

  dismissTip(turnOff = false): void {
    if (this.tip) this.tipGone = performance.now();
    this.tip = null;
    if (turnOff) this.updateSettings({ tips: false });
    else this.notify();
  }

  /** Ask before acting (P2); a question already open is answered no. */
  ask(q: ToolQuestion): void {
    this.answer(false);
    this.question = q;
    this.askedAt = performance.now();
    this.drawNow();
  }

  /** Answer the open question, if there is one. */
  answer(yes: boolean): void {
    const q = this.question;
    if (!q) return;
    this.question = null;
    this.drawNow();
    (yes ? q.onYes : q.onNo)();
  }

  setHint(h: ToolHint | null): void {
    if (!h && !this.hint) return;
    // The tools' words are a mouse's: a finger reads them as taps (phase 6 end).
    const shown = h && touchScreen() ? { ...h, text: touchWords(h.text) } : h;
    this.hint = shown;
    // A finger has no pointer to take off the map: what it left to read goes by itself.
    if (this.hintTimer) clearTimeout(this.hintTimer);
    this.hintTimer = null;
    if (shown && this.pointerType === 'touch')
      this.hintTimer = setTimeout(() => {
        if (this.hint === shown) this.setHint(null);
      }, TOUCH_HINT_MS);
    this.notify();
  }

  /** Undo or redo the last action (M14), saying what was taken back or why it can't be. */
  async undo(): Promise<CommandResult> {
    return this.history('undo');
  }

  async redo(): Promise<CommandResult> {
    return this.history('redo');
  }

  private async history(dir: 'undo' | 'redo'): Promise<CommandResult> {
    const r = await this.act({ type: dir });
    const label = (r.info?.label as string | undefined) ?? '';
    if (r.ok) {
      this.audio?.play(dir === 'undo' ? 'bulldoze' : 'build');
      // (In the map editor it is a change to the map like any other: checked, and kept.)
      this.editor?.changed();
      this.toast(`${dir === 'undo' ? 'Undone' : 'Redone'}: ${label}`, 'info', 1800);
    } else {
      this.audio?.play('error');
      this.toast(r.reason.endsWith('.') ? r.reason : `${r.reason}.`, 'bad', 4000);
    }
    return r;
  }

  /** The page out of sight: a city played alone waits for it (`pageAway.ts`). */
  readonly pageAway = new PageAway({
    speed: () => this.speed,
    playedAlone: () => this.playedAlone(),
    run: (speed) => this.client.setSpeed(speed),
    saveOnHide: () => this.saveOnHide(),
    autosave: (now) => this.autosave(now),
    say: (text) => this.toast(text, 'info', 4000),
    cameBack: (at) => void this.cameBack(at),
  });

  /** Is this player the only one whose time runs with the city, and nothing under way that must go on? */
  private playedAlone(): boolean {
    const inMatch = this.match.active && !this.match.kept;
    return (
      this.mode === 'play' &&
      !this.readOnly &&
      !this.net &&
      !this.region &&
      !inMatch &&
      !(this.makingVideo && this.timelapseCard)
    );
  }

  /** The speed this player has just asked the room for, until it says so back (or doesn't). */
  private askedSpeed: { speed: Speed; until: number } | null = null;

  /** The shared city's speed, for the buttons, this page's clock and the worker that paces the city. */
  private showRoomSpeed(speed: Speed): void {
    if (speed === this.speed && speed === this.workerSpeed) return;
    this.speed = speed;
    if (speed !== this.workerSpeed) {
      this.workerSpeed = speed;
      this.client.setSpeed(speed);
    }
    this.notify();
  }

  setSpeed(speed: Speed): void {
    // A quick match runs at one speed for everyone, and nothing stops its clock (M43).
    if (this.match.active && !this.match.kept) return;
    if (speed > 0) this.health.again();
    if (this.net) {
      // The room's speed: everyone's city changes together (the room says so back). The button and this
      // page's own time don't wait for that.
      const s = this.net.session;
      s.setSpeed(speed);
      if (s.state === 'playing' && s.room && speed !== s.room.speed && may(s.room.rules, s.you, 'speed')) {
        const until = performance.now() + 3000;
        this.askedSpeed = { speed, until };
        this.showRoomSpeed(speed);
        setTimeout(() => {
          if (this.askedSpeed?.until !== until) return;
          this.askedSpeed = null;
          if (this.net?.session === s && s.room) this.showRoomSpeed(s.room.speed);
        }, 3000);
      }
      return;
    }
    this.speed = speed;
    if (speed > 0) this.openedStill = false;
    if (!this.pageAway.waits) this.client.setSpeed(speed);
    this.notify();
  }

  /**
   * The game stops or slows the city itself (a scenario over, a bomb on its way). In a shared city the players
   * who may do it: the others were told that the host hasn't let them, and had touched nothing.
   */
  private slowTo(speed: Speed): void {
    const s = this.net?.session;
    if (!s?.room || may(s.room.rules, s.you, 'speed')) this.setSpeed(speed);
  }

  /** Fly the camera to a spot (advisors, notifications), optionally opening a data map. */
  /**
   * Watch a battle fought in a neighbour's town (M35): the city is saved, and the town opens in this
   * page, read-only, where the battle plays out again. "Back to my city" reopens the save, which is the
   * autosave: the one made by hand is a moment its player kept, and was written over without a word.
   */
  async watchBattle(id: string): Promise<void> {
    // Only when this browser keeps the battle and its town: otherwise there's nothing to show.
    const rec = await loadBattle(id);
    if (!rec || (rec.townKey && !(await loadTown(rec.townKey)))) {
      this.toast('That battle’s replay isn’t kept in this browser.', 'info');
      return;
    }
    if (!this.readOnly && !(await this.saveTo(AUTO, 'Autosave', true))) {
      this.toast('The city couldn’t be saved first, so the battle can’t be shown now.', 'bad');
      return;
    }
    if (!this.readOnly) keepOwnName(ownName(this.world));
    goTo(`${location.pathname}?battle=${encodeURIComponent(id)}&back=${encodeURIComponent(this.wayBack)}`);
  }

  /**
   * Watch a finished live battle the region keeps (M39 step 7): its record and the town it is shown in
   * are fetched and kept in this browser, then the battle opens in the viewer as any kept battle does.
   */
  async watchReplay(from: number, id: string): Promise<void> {
    const ref = this.replays.list().find((r) => r.from === from && r.id === id);
    if (!ref) {
      this.toast('The region doesn’t keep that battle any more.', 'info');
      return;
    }
    const got = await this.replays.prepare(ref);
    if (got.ok) await this.watchBattle(got.id);
    else this.toast(`${got.why}.`, 'info', 6000);
  }

  /**
   * A replay's battle ended in the viewer: it has to end where the battle ended when it was fought
   * (the same step and `hash()`), else it says it differs.
   */
  private checkReplay(info: Record<string, number | string>): void {
    const want = this.viewing?.record.region?.expect;
    if (!want) return;
    const step = Number(info.step);
    this.replayCheck = {
      verdict: replayVerdict(want, { step, hash: String(info.hash ?? '') }),
      step,
      want: want.step,
    };
    this.notify();
  }

  /** What a battle's side is called now (`sideNames.ts`); `slot`: its place in the region, if it has one. */
  sideName(name: string, slot?: number): string {
    const own = this.viewing ? keptOwnName() : ownName(this.world);
    return sideName(name, own, slot, this.region?.view?.cities);
  }

  /** The two sides of the battle in this town, as they are called now: attacker, defender. */
  battleSides(): [string, string] {
    const live = this.live.view();
    const f = this.world.battle;
    const of = (k: 0 | 1, slot?: number) => this.sideName(f?.sides[k]?.name ?? '', slot);
    return [of(0, live?.attacker), of(1, live?.defender)];
  }

  /** Leave a battle being watched for the city it came from. */
  backToCity(): void {
    const back = this.viewing?.back;
    if (back) void openSave(back);
    else goTo(location.pathname);
  }

  /** The camera staying with the fighting (`followBattle`). */
  readonly battleFollow = new BattleFollow();

  /** Look at the battle in the city (M35), and stay with it: the raiders still in it, close enough to see. */
  followBattle(): void {
    const c = this.renderer.controller;
    this.following = 0;
    const view = this.battleFollow.start(this.world.battle, c.goal);
    if (view) {
      c.setPose(view, false);
      this.battleFollow.sent(c.goal);
    } else this.openWarRoom('reports');
    this.notify();
  }

  /** The battle bar's button: follow the fighting, or stop. */
  toggleBattleFollow(): void {
    if (!this.battleFollow.on) return this.followBattle();
    this.battleFollow.stop();
    this.notify();
  }

  /** Something under the hill (docs/plans/the-dig.md). */
  readonly dig: DigClient;
  /** The mayor's house (docs/plans/mayors-house.md). */
  readonly home: HomeClient;
  /** The High Street, and whoever looks for one. */
  readonly high: HighClient;
  /** The camera staying with a flying saucer or a giant duck (`toggleSillyFollow`). */
  readonly sillyFollow = new SillyFollow();
  private get sillyLens(): Lens {
    const { controller, camera } = this.renderer;
    const half = Math.tan((camera.fov * Math.PI) / 360);
    return {
      pitch: (v) => controller.pitchFor(v),
      ground: (x, z) => Math.max(0, this.world.ground.h(x, z)),
      half,
      wide: half * camera.aspect,
    };
  }

  /** What the card about one of them says now, or null with none about. */
  sillyNow(): SillyNow | null {
    const w = this.world;
    return sillyNow(w.disasters, w.displayTick, (id) => dishOf(w.civics.get(id)?.def), this.lightsCost());
  }

  /** What an hour with the lights out costs (the sim's `lightsCost`). */
  lightsCost(): number {
    return Math.max(10, Math.round(this.world.stats.population * SILLY.lights.perResident));
  }

  /** Every window and street lamp out, or on again: a flying saucer finds nothing to look at in the dark. */
  setLightsOut(on: boolean): void {
    void this.dispatch({ type: 'lightsOut', on }).then((r) => {
      if (r.ok) this.audio?.play(on ? 'powerDown' : 'click');
      else this.toast(r.reason, 'bad');
    });
  }

  /** The one that is here as it is drawn, or, in the moment before it first is, about where it stands. */
  private sillySeen(): Watched | null {
    const drawn = this.renderer.silly.watched;
    if (drawn) return drawn;
    const now = this.sillyNow();
    if (!now || now.coming) return null;
    const { x, z } = now.at;
    return { x, y: this.world.ground.h(x, z) + 25, z, tall: 50, across: 45, a: null };
  }

  /** The card's "Watch it": fly to it and stay with it, or stop. */
  toggleSillyFollow(): void {
    const c = this.renderer.controller;
    if (this.sillyFollow.on) this.sillyFollow.stop();
    else {
      const now = this.sillyNow();
      const seen = this.sillySeen();
      if (!seen || !now) return;
      const over = ['.topbar', '.toolbar-wrap', '.phone-bar', '.silly-card']
        .map((what) => document.querySelector(what)?.getBoundingClientRect())
        .filter((r) => r !== undefined);
      this.sillyFollow.free = freePart(window.innerWidth, window.innerHeight, over);
      this.following = 0;
      this.battleFollow.stop();
      this.oneSheet('map');
      c.setPose(this.sillyFollow.start(now.kind, seen, c.goal, this.sillyLens), false);
      this.sillyFollow.sent(c.goal);
    }
    this.notify();
  }

  /** Fly to a building or city building by id. */
  flyToId(id: number): void {
    const at = this.placeOf(id);
    if (at) this.flyTo(at);
  }

  flyTo(at: { x: number; z: number }, map?: string): void {
    this.following = 0;
    // (On a phone "Show me" flew to a spot under the very sheet it was pressed in.)
    this.oneSheet('map');
    const cur = this.renderer.controller.goal;
    this.renderer.controller.setPose(
      {
        x: at.x,
        z: at.z,
        distance: Math.min(Math.max(cur.distance, 180), 320),
        yaw: cur.yaw,
        tilt: cur.tilt,
      },
      false,
    );
    if (map) this.overlay.set(map as never);
    this.dig.shown(at);
    this.high.shown(at);
    this.notify();
  }

  /** The advisors have been asked and haven't answered yet. */
  private advising = false;

  async refreshAdvice(): Promise<void> {
    // The main menu's backdrop map has nothing to advise on.
    if (this.inMenu() || this.advising) return;
    this.advising = true;
    const advice = await this.client
      .query<Advice[]>({ type: 'advisors' })
      // (Nothing new to say, then.)
      .catch(() => null)
      .finally(() => (this.advising = false));
    // (The mode is set just after construction, possibly while the first query is out.)
    if (!advice || this.inMenu()) return;
    this.advice = advice;
    this.adviceNotices();
    this.notify();
  }

  setCamera(preset: CameraPresetName | Partial<CameraPose>, instant = true): void {
    this.following = 0;
    if (typeof preset === 'string') this.renderer.controller.preset(preset, instant);
    else this.renderer.controller.setPose(preset, instant);
  }

  toggleDebug(): void {
    this.debugOpen = !this.debugOpen;
    this.notify();
  }

  /** The keyboard and trackpad cheat sheet (M14), on `?`. */
  shortcutsOpen = false;

  toggleShortcuts(open = !this.shortcutsOpen): void {
    this.shortcutsOpen = open;
    this.notify();
  }

  /** The war models asked for (phase 5): once, when a city with war on is open. */
  private warAsked = false;

  /**
   * A city with war on (rival neighbours, or a region whose rules allow it, M34) fetches the war
   * models once, when it opens or when war comes on; its military buildings are drawn again with
   * them when they arrive. A peaceful city, and the main menu, never ask.
   */
  private warModels(): void {
    if (this.warAsked || !this.world.stats?.war) return;
    this.warAsked = true;
    // What fights its battles away from home, for playing it offline (M15).
    this.updates.keep('battleWorker');
    void loadWarModels().then(({ models }) => {
      if (models) this.renderer.civics.redraw((def) => CIVIC.get(def)?.category === 'military');
    });
  }

  /** What draws a war (`WAR_PICTURE`): brought as it opens or comes on, or a battle is watched. */
  warPicture(): void {
    if (this.renderer.war || !(this.world.stats?.war || this.viewing || this.world.battle)) return;
    const { here } = WAR_PICTURE;
    if (here) this.renderer.bringWar(here.WarPicture);
    else void WAR_PICTURE.load();
  }

  /** The display tick the atom bomb's beats were last read at (M40 step 11b), and when the fallout's tint was last asked for. */
  private atomBeatAt = -1;
  /** The bomb in the air the siren is sounding for (its warning tick), and when it last sounded (real ms). */
  private atomSirenFor = -1;
  private atomSirenAt = 0;
  private atomTintAt = -Infinity;
  private atomTintAsking = false;
  private atomLook = false;

  /**
   * The atom bomb's page side, a frame at a time (M40 step 11b): the siren every few seconds of real
   * time and the last ten seconds' ticks while a bomb is in the air (only while the display clock runs:
   * a pause holds them as it holds the missile), and the fallout's tint on the ground, asked of the sim
   * every few seconds while the city has fallout and the quality draws it.
   */
  private atomFrame(now: number): void {
    const w = this.world;
    const a = w.stats.war?.atom;
    const tick = w.displayTick;
    if (a?.inbound && this.atomSirenFor !== a.inbound.warn) {
      // A new bomb in the air: the warning's own siren has just sounded.
      this.atomSirenFor = a.inbound.warn;
      this.atomSirenAt = now;
    }
    if (a?.inbound && this.atomBeatAt >= 0 && !this.readOnly) {
      const b = atomBeats(a.inbound, this.atomBeatAt, tick, (now - this.atomSirenAt) / 1000);
      if (b.siren) {
        this.audio?.play('atomWarn');
        this.atomSirenAt = now;
      }
      if (b.ticks) this.audio?.play('atomTick');
    }
    this.atomBeatAt = tick;
    // The countdown card offers "Look at the missile" only while there is one in the sky: it is told
    // when that changes (a paused city sends no updates of its own to redraw it).
    const look = this.atomUi.canLook;
    if (look !== this.atomLook) {
      this.atomLook = look;
      this.notify();
    }
    const tint = QUALITY_PARAMS[this.settings.quality].units.atomTint === 1;
    if (!a?.fallout || !tint) {
      if (this.atomTintAt > -Infinity) {
        this.atomTintAt = -Infinity;
        this.renderer.war?.atom.setRadiation(null);
      }
      return;
    }
    if (this.atomTintAsking || now - this.atomTintAt < 4000) return;
    this.atomTintAt = now;
    this.atomTintAsking = true;
    void this.client
      .query<OverlayResult>({ type: 'overlay', map: 'radiation' })
      .then((r) => {
        if (this.world.stats.war?.atom?.fallout) this.renderer.war?.atom.setRadiation(r.values);
      })
      .catch(() => {})
      .finally(() => {
        this.atomTintAsking = false;
      });
  }

  /**
   * Suggest exporting a backup (M49): on an iPhone or iPad, after 20 minutes in a city the first time,
   * then a week after the last export or answer. Shown as a card (App's BackupCard).
   */
  backupNudge = false;
  private cityOpenedAt = 0;
  private backupCheckAt = 0;

  /**
   * While a city is on screen, keep the marker that tells the next visit the page closed without
   * warning (M49, `alive.ts`); it goes when the page is hidden (main.ts) or the city is left.
   */
  private aliveAt = 0;
  private keepAlive(now: number): void {
    if (now - this.aliveAt < 15_000) return;
    this.aliveAt = now;
    if (this.mode !== 'play' || document.visibilityState !== 'visible') return;
    markAlive({
      at: Date.now(),
      build: BUILD_ID,
      population: this.world.stats.population,
      quality: this.settings.quality,
    });
  }

  private checkBackup(now: number): void {
    if (now - this.backupCheckAt < 10_000) return;
    this.backupCheckAt = now;
    if (this.backupNudge || this.net || this.readOnly || this.lessonTown || !isIOS()) return;
    if (!this.cityOpenedAt) this.cityOpenedAt = now;
    const last = this.settings.backupAt;
    const due = last ? Date.now() - last > BACKUP.everyMs : now - this.cityOpenedAt > BACKUP.firstMs;
    if (!due) return;
    this.backupNudge = true;
    this.notify();
  }

  /** A city was exported, or the backup card answered: the next suggestion is a week away. */
  backedUp(): void {
    this.backupNudge = false;
    this.updateSettings({ backupAt: Date.now() });
  }

  /** The last drawn frame's place in the frame cap's schedule (ms, `frameTurn`; M49). */
  private frameAt = -Infinity;
  /** When the player last pointed, tapped, scrolled or pressed a key (ms; M49's still scenes). */
  lastInputAt = 0;
  /**
   * Whether a still scene draws fewer frames (M49). Test builds keep every frame unless asked
   * (localStorage `citybloom.idle=on`), so the e2e suite and the frame benchmarks aren't slowed.
   */
  idleFrames = !IS_TEST_BUILD || localFlag('citybloom.idle') === 'on';

  /**
   * Is nothing on screen moving (M49)? The city is paused (or under a menu), the camera is at
   * rest, and nobody has touched anything for a moment and a half. A shared city, the main menu's
   * turning view, photo mode and a battle on show always move.
   */
  isStill(now: number): boolean {
    if (this.mode !== 'play' || this.photo || this.street || this.seat || this.net || this.viewing)
      return false;
    if (this.mates.here?.anyDown) return false;
    if (now - this.lastInputAt < 1500) return false;
    if (this.speed !== 0 && this.screens.length === 0) return false;
    if (this.world.stats.war?.battle) return false;
    // A town being painted takes a block a frame: at a still scene's pace a paint tried on would crawl over it.
    if (this.renderer.buildings.paintwork.busy) return false;
    return this.renderer.controller.settled();
  }

  /** The most frames a second to draw now (0: every one the screen offers), M49. */
  frameLimit(now: number): number {
    // Behind the builder nothing of the city is seen: the graphics chip is the builder's.
    // (Nor in a room, once it is all there: its windows have a view of their own.)
    if (this.screen === 'builder' || this.renderer.resting) return BEHIND_FPS;
    if (this.seat?.fps) return this.seat.fps;
    if (this.street) return this.street.fps;
    return frameCap({
      fpsCap: this.settings.fpsCap,
      batterySaver: this.settings.batterySaver,
      still: this.idleFrames && this.isStill(now),
      makingVideo: this.makingVideo && this.timelapseCard,
    });
  }

  /** Is a frame due at `now` (the animation frame's time)? The first-launch check times every frame. */
  frameDue(now: number): boolean {
    (this.seat?.gears ?? this.street)?.offered(now);
    const cap = this.graphicsCheck ? 0 : this.frameLimit(now);
    if (!frameDue(now, this.frameAt, cap)) return false;
    this.frameAt = frameTurn(now, this.frameAt, cap);
    return true;
  }

  frame(now: number): void {
    const interval = this.lastFrameAt ? now - this.lastFrameAt : 0;
    const dt = this.lastFrameAt ? Math.min(0.1, interval / 1000) : 1 / 60;
    this.lastFrameAt = now;
    this.fps = this.fps * 0.9 + (1 / Math.max(dt, 1e-4)) * 0.1;
    const t0 = performance.now();
    const w = this.world;
    this.warPicture();
    if (this.speed > 0) {
      const tps = SPEED_TICKS_PER_SECOND[this.speed];
      w.displayTick = this.net
        ? showTime(w.displayTick, w.stats.tick, dt, tps)
        : Math.min(w.displayTick + dt * tps, w.stats.tick + 8);
    }
    if (this.photo) this.photoFrame(dt);
    // (Something that must be answered came up over the city: back up to it.)
    if (this.seat && (this.modal || this.viewing)) this.seatOver();
    if (this.street && (this.modal || this.viewing)) this.streetOver();
    if (!this.walks) this.bringUp();
    this.seat?.frame(dt);
    this.street?.frame(dt);
    if (this.battleFollow.on) {
      const c = this.renderer.controller;
      const view = this.battleFollow.aim(w.battle, c.goal);
      if (view) {
        c.setPose(view, false);
        this.battleFollow.sent(c.goal);
      } else this.notify();
    }
    if (this.sillyFollow.on) {
      const c = this.renderer.controller;
      const view = this.sillyFollow.aim(this.sillySeen(), c.goal, this.sillyLens, dt, prefersReducedMotion());
      if (view) {
        c.setPose(view, false);
        this.sillyFollow.sent(c.goal);
      } else this.notify();
    }
    this.mates.frame(now);
    this.afterCard.look(now);
    this.presenceFrame(now);
    if (this.net) this.roomModels.frame(now);
    const check = this.graphicsCheck?.frame(now, document.visibilityState === 'visible');
    if (check) this.finishGraphicsCheck(check);
    // The main menu slowly circles the backdrop map.
    if (this.mode === 'menu') this.renderer.controller.goal.yaw += dt * 0.025;
    else {
      void this.autosave(now);
      this.warModels();
      this.checkBackup(now);
      this.keepAlive(now);
    }
    this.renderer.icons.show = this.mode === 'play';
    this.districts.update();
    this.regionView.update();
    this.editor?.update();
    // The city's forces wear its player's colour; a shared city's wear the host's, so every player
    // sees the same (M34). Looked up once a second.
    const units = this.renderer.war?.units;
    if (units && w.forces && now - this.ownerAt > 1000) {
      this.ownerAt = now;
      const host = this.net?.session.players.find((p) => p.host);
      // (In a region, the colour the region has it by, which may not be the one asked for.)
      const mine = this.region?.view?.cities.find((c) => c.slot === this.region!.slot)?.color;
      units.owner = this.net ? (host?.color ?? 0) : (mine ?? storedProfile()?.color ?? 0);
      // Watching a battle in another town: that town's units wear its colour, not this player's.
      const seen = this.viewing?.record;
      units.ours = ourSide(seen ?? null, keptOwnName()?.was);
      units.townColour =
        seen && units.ours !== 1
          ? sideColours(units.ours, units.mine, [seen.input.attacker, seen.input.defender])[1]
          : null;
    }
    if (this.mode !== 'menu') this.atomFrame(now);
    // A timelapse frame, when one is due, drawn before the player's own (M45).
    if (!this.street && !this.seat && !this.renderer.resting) this.timelapse.frame();
    this.renderer.frame(dt);
    this.mates.here?.names();
    this.tools.follow();
    if (this.viewerStart > 0 && --this.viewerStart === 0) {
      this.setSpeed(1);
      setTimeout(() => this.followBattle(), 1500);
    }
    this.labels.update();
    if (this.audio && now - this.ambientAt > 250) {
      this.ambientAt = now;
      this.audio.update(ambientScene(w, this.renderer, this.speed === 0));
    }
    const work = performance.now() - t0;
    this.frameMs = this.frameMs * 0.9 + work * 0.1;
    if (this.frameSamples && interval > 0) this.frameSamples.push(interval, work);
    this.street?.timed(interval, work);
    this.seat?.timed(interval, work);
  }
}

/** A test build's spec may turn the region's fair clock off (M37): it fast-forwards its cities. */
function fairClockOff(): boolean {
  try {
    return localStorage.getItem('citybloom.fairClock') === 'off';
  } catch {
    return false;
  }
}

/** Why something couldn't be kept in the browser, and what can be done about it. */
function storageWords(e: unknown): string {
  return outOfRoom(e)
    ? 'There’s no room left for saves here: delete one you don’t need, or export the city to a file.'
    : 'Try again, or export the city to a file.';
}

/** When an iPhone is asked to export a backup (M49): after 20 minutes the first time, then weekly. */
export const BACKUP = { firstMs: 20 * 60_000, everyMs: 7 * 24 * 3600_000 };

/** How often a quick match's city is kept for its page's return (ms). */
const MATCH_KEEP_MS = 60_000;
/** An autosave that failed is tried again after this long, and the player told again after that (ms). */
export const AUTOSAVE_AGAIN_MS = 60_000;
const UNSAVED_SAY_MS = 10 * 60_000;

/** A page being hidden saves the city unless it was saved (or opened) within this long (ms). */
export const SAVE_ON_HIDE_AFTER_MS = 15_000;
/** How long a save waits for the one being written before it (ms), and how many it lets go first. */
const SAVE_WAIT_MS = 10_000;
const SAVE_TURNS = 3;

/** A value kept in localStorage by a spec or a player's browser (null where storage is shut). */
export function localFlag(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
