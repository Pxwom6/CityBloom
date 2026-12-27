import type { ParkKind } from '../data/park';
import type { Turn } from './park/plan';
import type { CoasterWish } from './systems/themePark';
import type { WeatherIntensity, WeatherKind } from '../data/climate';
import type { DealDirection, DealResource } from '../data/region';
import type { Branch, DomeMode, TierKey } from '../data/research';
import type { SabotageTarget, SpyOp } from '../data/intel';
import type { PromiseId } from '../data/elections';
import type { RoadTypeId } from '../data/roads';
import type { ZoneLetter } from '../data/zones';
import type { Vec2 } from './geom';
import type { Dept } from '../data/economy';
import type { DisasterKind } from './systems/disasters';
import type { PolicyId } from '../data/policies';
import type { TerraformMode } from '../data/terraform';
import type { MapBrush } from '../data/mapEditor';
import type { ClimateId } from '../data/climate';
import type { BattleRoute, BattleTarget, Stance } from '../data/battle';
import type { AwayResult, HelpResult } from './systems/expeditions';
import type { BattleInput, ForceIn } from './battle/types';
import type { StampedOrder } from './battle/live';
import type { RegionUpdate } from './systems/region';
import type { Dossier, MissionOutcome, OpInput } from './systems/regionOps';
import type { AtomStage, RivalStage } from '../data/atom';
import type { UnitKind } from '../data/war';
import type { DeclaredScale, Term } from '../data/diplomacy';
import type { FriendPactsIn, FriendTreatyIn, FriendWarFacts } from './systems/friendsWar';
import type { FestivalId, FestivalSize } from '../data/festivals';
import type { DressChoice } from '../data/dress';
import type { FindId } from '../data/dig';
import type { HomeWork } from '../data/home';
import type { PaintId } from '../data/paints';
import type { AnimalId } from '../data/zoo';

export type ZoneArea = { kind: 'brush'; points: Vec2[]; radius: number } | { kind: 'segment'; id: number };
export type BulldozeTarget =
  | { kind: 'segment'; id: number }
  | { kind: 'building'; id: number }
  | { kind: 'civic'; id: number }
  | { kind: 'stop'; id: number };

/** Every player (and test, debug, replay) action is one of these. DESIGN.md §1.4. */
export type Command =
  | { type: 'cheat'; cheat: 'addMoney'; amount: number }
  | { type: 'renameCity'; name: string }
  /** points = [a, c, b, c, b, ...] (anchors and quadratic control points) or [a, b] for a straight road. */
  /** `oneway`: the new road runs one way, as drawn (M19). */
  | { type: 'buildRoad'; road: RoadTypeId; points: Vec2[]; oneway?: boolean }
  | { type: 'bulldoze'; target: BulldozeTarget }
  /** Place a bus stop beside the road nearest (x, z), or a tram stop on a road with tram track (M20). */
  | { type: 'placeStop'; x: number; z: number; tram?: boolean }
  /** Change a road segment to another type in place. */
  | { type: 'upgradeRoad'; seg: number; road: RoadTypeId }
  /** Make a road one-way (1: from its start to its end, -1: the other way) or two-way (0) (M19). */
  | { type: 'setOneWay'; seg: number; dir: 0 | 1 | -1 }
  /** Lay (`on`) or take up tram track along a road (M20); `stroke` groups a drag into one undo step. */
  | { type: 'setTram'; seg: number; on: boolean; stroke?: number }
  /** A roundabout on a junction (`node`) or a road (`at`), with the ring's radius (M19). */
  | { type: 'roundabout'; node?: number; at?: Vec2; radius?: number }
  | { type: 'removeRoundabout'; node: number }
  /** `stroke` groups several paint commands from one drag into a single undo step. */
  | { type: 'zone'; zone: ZoneLetter | 'none'; area: ZoneArea; stroke?: number }
  /** Take back the last action, or put back the last one taken back (M14). */
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'setTax'; zone: 'R' | 'C' | 'I'; wealth: 0 | 1 | 2 | 'all'; rate: number }
  | { type: 'setFunding'; dept: Dept; pct: number }
  | { type: 'takeLoan'; amount: number }
  /** Elections (M17): make or withdraw a campaign promise. */
  | { type: 'promise'; promise: PromiseId; on: boolean }
  | { type: 'repayLoan'; id: number }
  /** Place a civic building: centre, road tangent angle and which side of the road it stands on. */
  /** `look`: a player's own model for it (M46), by hash. */
  | { type: 'placeBuilding'; def: string; x: number; z: number; angle: number; side: 1 | -1; look?: string }
  /** A player's own model for a civic building (M46), by hash; null: the game's own look again. */
  | { type: 'setLook'; civic: number; look: string | null }
  /** An enclosure at the zoo: another animal moves in, or its star has another name (of `ZOO_NAMES`). */
  | { type: 'zooPen'; civic: number; animal?: AnimalId; name?: string }
  /** Something under the hill: dig on (the next state, or the hall over it), and a piece brushed free by hand. */
  | { type: 'digOn'; civic: number }
  | { type: 'digBrush'; civic: number; piece: number }
  /**
   * The mayor's house: something done to it; a thing bought and put into a room, or (`n`) moved, or (`back`) had back that
   * was only just sold; one sold; and somebody at the door.
   */
  | { type: 'homeDo'; civic: number; work: HomeWork | 'straight' }
  | {
      type: 'homePut';
      civic: number;
      n?: number;
      back?: boolean;
      kind?: string;
      room: number;
      x: number;
      z: number;
      turn: number;
    }
  | { type: 'homeSell'; civic: number; n: number }
  | { type: 'ringBell'; civic: number }
  /** `foot`: they are down in the street, where friends see them anyhow. */
  | { type: 'slideDown'; civic: number; foot?: boolean }
  /** The High Street: its next step; the first says where (a piece of the street), 0 gives it back to the cars. */
  | { type: 'highStreet'; step: number; seg?: number }
  | { type: 'cheat'; cheat: 'unlockAll' }
  /** Start a fire in a building (debug panel, tests). */
  | { type: 'cheat'; cheat: 'ignite'; id: number }
  /** Test mode only: bring the next vote to `months` months away (e2e). */
  | { type: 'cheat'; cheat: 'electionIn'; months: number }
  /** Test mode: take the regional rail link away, as an old city whose edge was full had none. */
  | { type: 'cheat'; cheat: 'removeRailLink' }
  /**
   * Test mode only (M35): a computer neighbour (the first rival, or `neighbour`) sets off to raid the
   * city now, arriving in `hours` (0: the battle begins at once).
   */
  | {
      type: 'cheat';
      cheat: 'raidIn';
      hours: number;
      neighbour?: number;
      seat?: boolean;
      /** M37: the raiders themselves (a heavy battle staged for measuring), 24 at most. */
      units?: UnitKind[];
    }
  /** Test mode (M36): a computer neighbour puts these terms to the city. */
  | { type: 'cheat'; cheat: 'proposal'; neighbour: number; terms: Term[] }
  /** Test mode (M36): the city falls to a computer neighbour at once. */
  | { type: 'cheat'; cheat: 'fall'; neighbour: number }
  /** Test mode (M36): friends may raid the city though it's a newcomer. */
  | { type: 'cheat'; cheat: 'unshield' }
  /** Test mode (M37): research points poured into the queue, or tiers done at once (scripted tests). */
  | { type: 'cheat'; cheat: 'researchPoints'; points: number }
  | { type: 'cheat'; cheat: 'research'; tiers: TierKey[] }
  /** Test mode (M37): every superweapon wound up at once, and the superweapon buildings charged. */
  | { type: 'cheat'; cheat: 'superReady' }
  /** Test mode (M37): a project building's stages done at once. */
  | { type: 'cheat'; cheat: 'finishStages'; civic: number }
  /** Test mode (M37): a computer neighbour's spy arrives now; a computer neighbour's tech set. */
  | { type: 'cheat'; cheat: 'spyIn'; neighbour: number; op: SpyOp; target?: SabotageTarget }
  | { type: 'cheat'; cheat: 'rivalTech'; neighbour: number; tech: number }
  /** Test mode (M38): a computer neighbour makes the city an offer of this kind now. */
  | { type: 'cheat'; cheat: 'offer'; neighbour: number; offer: 'arms' | 'invest' | 'loan' }
  /**
   * Test mode (M40): the race for the atom bomb standing at a stage, its waits skipped. Sets every
   * research tier done (from the plant stage on), finishes the plant and silo the stage needs
   * (placed already), and sets the facts: fuel, the bomb's build, `have`, a launch half prepared at
   * `to` (default: the first computer neighbour), `fired`. `none` forgets the race.
   */
  | { type: 'cheat'; cheat: 'atom'; stage: AtomStage; to?: number }
  /**
   * Test mode (M40): a computer neighbour (the first rival, or `from`) has fired an atom bomb at the
   * city: it lands in `hours` (default a game day; 0: at once), ground zero fixed by this city's own sim.
   */
  | { type: 'cheat'; cheat: 'bombIn'; hours?: number; from?: number }
  | {
      type: 'cheat';
      cheat: 'rivalBomb';
      neighbour: number;
      stage: RivalStage | 'none';
      hours?: number;
    }
  /** Test mode only (M35): set a computer neighbour's forces and defences (e2e battles to win). */
  | { type: 'cheat'; cheat: 'rival'; neighbour: number; forces: number; defences: number }
  /** Start a disaster at a point (the disasters menu). `size` and `heading` are for tests. */
  | { type: 'disaster'; kind: DisasterKind; at: Vec2; size?: number; heading?: number }
  /** Random disasters on or off. */
  | { type: 'setDisasters'; on: boolean }
  /** "Step inside" (`GameOptions.walk`) for a city already begun. In a shared one the host's alone; never undone. */
  | { type: 'setWalk'; on: boolean }
  /** Bread put out for a giant duck, and the town's lights out (or on again) for a flying saucer (`silly.ts`). */
  | { type: 'layBread'; at: Vec2 }
  | { type: 'lightsOut'; on: boolean }
  /** Seasons on or off and how wild the weather is (M22). */
  | { type: 'setWeather'; seasons?: boolean; intensity?: WeatherIntensity }
  /** Sign, change or end (amount 0) a deal with a neighbouring town (M23). */
  | { type: 'setDeal'; neighbour: number; resource: DealResource; direction: DealDirection; amount: number }
  /** Test mode only: set the weather now for `hours` (e2e and dev scenes). */
  | { type: 'cheat'; cheat: 'weather'; kind: WeatherKind; strength: number; hours: number }
  | { type: 'setElections'; on: boolean }
  /** Begin a scenario (M18) on the loaded starting city. */
  | { type: 'startScenario'; id: string }
  /** Enact or repeal a policy. */
  | { type: 'setPolicy'; id: PolicyId; on: boolean }
  /** Pick up a civic building and put it down elsewhere, keeping its add-ons (M14). */
  | { type: 'moveBuilding'; id: number; x: number; z: number; angle: number; side: 1 | -1 }
  /** Districts (M21): name a new one; paint (0 erases) with a brush, a drag as one undo step. */
  | { type: 'createDistrict'; name: string }
  | {
      type: 'paintDistrict';
      district: number;
      area: { kind: 'brush'; points: Vec2[]; radius: number };
      stroke?: number;
    }
  | { type: 'renameDistrict'; district: number; name: string }
  | { type: 'removeDistrict'; district: number }
  /** Put a policy in force in one district, or lift it (M21). */
  | { type: 'setDistrictPolicy'; district: number; policy: PolicyId; on: boolean }
  /**
   * Paint the whole city, or one district: a set of `src/data/paints.ts`, 'built' for as built, or null for a
   * district that wears the city's again. Colours alone, and free.
   */
  | { type: 'setPaint'; paint: PaintId | 'built' | null; district?: number }
  /** … and what they are dressed up with (src/data/dress.ts): `null` for a district that does as the city does. */
  | { type: 'setDress'; dress: DressChoice | 'none' | null; district?: number }
  /**
   * A regional rail link for a city without one (Phase 2 review): the mainline link coming in at
   * `z` on the west edge, with its junction building.
   */
  | { type: 'buildRailLink'; z: number }
  /**
   * Terraforming (M24): raise, lower, level (to `level` metres) or smooth the ground with a round
   * brush along `points`; `stroke` groups a drag into one undo step.
   */
  | {
      type: 'terraform';
      mode: TerraformMode;
      points: Vec2[];
      radius: number;
      level?: number;
      stroke?: number;
    }
  /**
   * The map editor (M24): a brush along `points` (sculpt, water, forests, ore and oil); `level` is
   * the height the level brush flattens to; `stroke` groups a drag into one undo step.
   */
  | {
      type: 'editMap';
      brush: MapBrush;
      points: Vec2[];
      radius: number;
      strength?: number;
      level?: number;
      stroke?: number;
    }
  /** Where the highway or railway comes in on the map's west edge (null: no railway). */
  | { type: 'setMapEntry'; entry: 'highway' | 'rail'; z: number | null }
  | { type: 'setMapInfo'; name?: string; climate?: ClimateId }
  /**
   * A shared region's news (M32): the other cities in the neighbours' places, the deals they signed
   * with this city, and the region project's progress. Sent by the page from the region room.
   */
  | { type: 'regionUpdate'; update: RegionUpdate }
  /** Pay into the shared region's project (M32). */
  | { type: 'contributeProject'; amount: number; gift?: string }
  /**
   * The region's answer about a gift to its project (page only): `counted` of it stands and the rest
   * comes back to the treasury, once. `giftsBack`: no region will answer any more (left for good, or
   * gone), so every gift still held comes back.
   */
  | { type: 'settleGift'; gift: string; counted: number }
  | { type: 'giftsBack' }
  /** Add a module (extra engines, beds, classrooms, buses...) to a civic building. */
  | { type: 'addModule'; civic: number; module: string }
  /** War (M34): train a unit at a military building, call training off, or stand a unit down. */
  | { type: 'trainUnit'; base: number; kind: UnitKind }
  /** Battles (M35): send a force to raid a neighbour, or call it back before it arrives. */
  | {
      type: 'sendForce';
      units: number[];
      to: number;
      route: BattleRoute;
      target: BattleTarget;
      stance: Stance;
      /** Send it even though it breaks a pact (M36; the page asks first). */
      breakPact?: boolean;
      /** Through the express gate (M37): there in an hour. */
      gate?: boolean;
    }
  | { type: 'recallForce'; expedition: number }
  /** The page's account of an expedition's battle, fought in the other town (page only). */
  | { type: 'battleReport'; expedition: number; result: AwayResult }
  /** A force's battle with a friend's city is with the region: pinned until it answers (page only, M36). */
  | { type: 'battleSettling'; expedition: number; on: boolean; force?: ForceIn }
  /**
   * Units go to help a friend in a live battle (M39 step 6, page only: the page sends them to the
   * region room, which decides whether they go in), and what happened to them when it ended (`result`
   * absent: they never fought, and come home).
   */
  | { type: 'helpSend'; units: number[]; to: number; battle: string; route: BattleRoute }
  | { type: 'helpEnd'; expedition: number; result?: HelpResult }
  /** Host a battle fought elsewhere: watch it play out, or take its result at once (page only). */
  | {
      type: 'battleResolve';
      input: BattleInput;
      mode: 'watch' | 'instant' | 'live';
      replay?: string;
      /** A friend's city that fought it (its place in the region), and whether the player was away (M36). */
      from?: number;
      away?: boolean;
      /** The region flagged it as bringing a superweapon, and counted it so (M37). */
      super?: boolean;
      /**
       * A replay of a battle others fought (M39 step 7): its course stays exactly as it was fought
       * whatever the city it is shown in looks like now; only buildings that stand there take damage.
       */
      asFought?: boolean;
    }
  /**
   * The region room's word on a live battle this city hosts (M39, page only): its stamped orders not
   * taken yet, how far the battle may now run, or (`abort`) that it never began.
   */
  | { type: 'battleLive'; id: string; allow: number; orders: StampedOrder[]; abort?: boolean }
  | { type: 'cancelTraining'; order: number }
  | { type: 'disbandUnit'; unit: number }
  /** War bonds (M34): borrow from the residents, or pay one off early. */
  | { type: 'issueBond'; amount: number }
  | { type: 'repayBond'; id: number }
  /**
   * Diplomacy (M36): declare war on a computer neighbour, put terms to it or answer its own, take a
   * proposal back, end a pact, buy an occupied district back, or stand neutral.
   */
  | { type: 'declareWar'; neighbour: number; scale: DeclaredScale; reason: string; breakPact?: boolean }
  | { type: 'propose'; neighbour: number; terms: Term[]; counters?: number }
  | { type: 'answerProposal'; proposal: number; accept: boolean }
  | { type: 'withdrawProposal'; proposal: number }
  | { type: 'endPact'; pact: number; breakPact?: boolean }
  | { type: 'buyBack'; pact: number }
  | { type: 'setNeutral'; on: boolean }
  /** Weapons research (M37): put a tier in the labs' queue, or take it out. */
  | { type: 'queueResearch'; key: TierKey }
  | { type: 'unqueueResearch'; key: TierKey }
  /** A prototype's trial at a proving ground (M37), or calling it off. */
  | { type: 'startTrial'; ground: number; kind: UnitKind }
  | { type: 'stopTrial'; ground: number }
  /** The superweapon buildings (M37): the dome's mode, and the blackout tower aimed at a rival. */
  | { type: 'setDome'; mode: DomeMode }
  | { type: 'useBlackout'; neighbour: number; breakPact?: boolean }
  /** Send an agent (M37): look round a rival, sabotage its power or depot, or steal its research. */
  | {
      type: 'spyMission';
      neighbour: number;
      op: SpyOp;
      target?: SabotageTarget;
      branch?: Branch;
      breakPact?: boolean;
    }
  /**
   * Operations between friends (M37, page only): an operation of the city's pinned while the region
   * decides on it, the region's verdict on it, an operation against the city as the region decided
   * it, and the cap the region's fair clock puts on the war clock.
   */
  | { type: 'spySettling'; mission: number; on: boolean }
  | {
      type: 'missionResult';
      mission: number;
      outcome: MissionOutcome;
      stole?: TierKey;
      dossier?: Dossier;
      reason?: string;
    }
  | ({ type: 'opResolve' } & OpInput)
  | { type: 'warClock'; cap: number | null; left?: true }
  /**
   * A quick match's city kept as an ordinary save (M43, page only): the fast start is taken away and
   * the city carries on at the ordinary pace and unlocks.
   */
  | { type: 'endMatch' }
  /**
   * Wars and treaties between friends (M39, page only): the region's state of a war with a friend's
   * city (applied again with every word about it), a treaty it signed (applied once), and the pacts
   * and vassals it keeps for this city (the mirror holds what the region lists).
   */
  | ({ type: 'friendWar' } & FriendWarFacts)
  | ({ type: 'friendTreaty' } & FriendTreatyIn)
  | ({ type: 'friendPacts' } & FriendPactsIn)
  /**
   * The war economy (M38): buy `share` percent (a multiple of 5) of a computer neighbour's industry
   * or sell the whole stake; lend an ally money; fund an ally's war `perMonth` dollars (0 stops).
   */
  | { type: 'buyStake'; neighbour: number; share: number }
  | { type: 'sellStake'; neighbour: number }
  | { type: 'lendAlly'; neighbour: number; amount: number }
  | { type: 'fundAlly'; neighbour: number; perMonth: number }
  /**
   * Arms trade (M38): sell an ally `crates` of munitions a month from the war stores (0 ends the
   * deal), or one of the city's units outright. Sanctions: put them on a neighbour or lift them.
   */
  | { type: 'setArmsDeal'; neighbour: number; crates: number }
  | { type: 'sellUnit'; unit: number; neighbour: number }
  | { type: 'setSanction'; neighbour: number; on: boolean }
  /** Answer a computer neighbour's offer (M38): take it up (`accept`) or turn it down. */
  | { type: 'answerOffer'; offer: number; accept: boolean }
  /**
   * The atom bomb (M40): start building it (the first of twelve instalments is paid), stop building
   * it, prepare a launch at a neighbour in a total war, or call the launch off (half the price back).
   */
  | { type: 'buildBomb' }
  | { type: 'cancelBomb' }
  | { type: 'launchBomb'; to: number }
  | { type: 'cancelLaunch' }
  /** Send a crew to clear the fallout within 128 m of a spot (M40): $350,000, 96 hours, three at a time. */
  | { type: 'cleanFallout'; x: number; z: number }
  /**
   * The atom bomb among friends (M40 step 10, page only, each applied again harmlessly): a friend's
   * cloud over the border (its cumulative air towards this city), a nuclear winter the region began
   * (by its id, applied once), and the region's word that this city finished the bomb first.
   */
  | { type: 'friendFallout'; from: number; total: number; base?: number }
  | { type: 'friendWinter'; id: string }
  | { type: 'atomFirst' }
  /**
   * Festivals (City Life): how big the city holds a celebration, every year until it is changed, and where
   * (`at`: a park or plaza; null: the best there is; left out: as it was).
   */
  | { type: 'setFestival'; festival: FestivalId; size: FestivalSize; at?: number | null }
  /** The stadium's team (City Life): how much the city backs it, every match day until it is changed. */
  | { type: 'setClub'; size: FestivalSize }
  /** The beach (City Life): sand along a shore with a round brush (`on` false takes it up); a drag is one undo step. */
  | {
      type: 'paintBeach';
      on: boolean;
      area: { kind: 'brush'; points: Vec2[]; radius: number };
      stroke?: number;
    }
  /**
   * The theme park (docs/plans/theme-park.md): its gate by the road at a spot; a ride, a stall or a coaster put down
   * in it (its place in the park's own metres, `src/sim/park/plan.ts`), moved, or taken away (with the gate goes the
   * whole park); its field and paths painted a square at a time; the price, whether it is open, and its name by number;
   * and a coaster changed, from the `rev` it was begun from.
   */
  | { type: 'buildPark'; x: number; z: number }
  | {
      type: 'placeRide';
      kind: ParkKind | 'coaster';
      u: number;
      v: number;
      turn: Turn;
      coaster?: CoasterWish;
      /** Only as the travelling fair's present: whoever was shown "Free" never pays, if a friend was quicker. */
      gift?: true;
    }
  | { type: 'moveRide'; id: number; u: number; v: number; turn: Turn }
  | { type: 'removeRide'; id: number }
  | { type: 'paintPark'; on: boolean; squares: number[]; stroke?: number }
  | { type: 'paintPath'; on: boolean; squares: number[]; stroke?: number }
  | { type: 'setPark'; price?: number; open?: boolean; name?: number }
  | ({ type: 'setCoaster'; id: number; rev: number } & CoasterWish)
  /** Test mode (City Life): hold this festival now, whatever the calendar and the mayor say. */
  | { type: 'cheat'; cheat: 'festival'; festival: FestivalId; size: Exclude<FestivalSize, 'none'> }
  /** Test mode: the city's dig is of this find, so far along (6: its hall is open), with those pieces free. */
  | { type: 'cheat'; cheat: 'dig'; find: FindId; state: number; free?: number };

export type CommandType = Command['type'];

/**
 * Every command type, written out so the compiler checks the list against `Command`: a new type
 * fails to compile until it's added here (and to the room's checks in `commandCheck.ts`).
 */
const COMMAND_KINDS = {
  cheat: true,
  renameCity: true,
  buildRoad: true,
  bulldoze: true,
  placeStop: true,
  upgradeRoad: true,
  setOneWay: true,
  setTram: true,
  roundabout: true,
  removeRoundabout: true,
  zone: true,
  undo: true,
  redo: true,
  setTax: true,
  setFunding: true,
  takeLoan: true,
  promise: true,
  repayLoan: true,
  placeBuilding: true,
  disaster: true,
  setDisasters: true,
  setWalk: true,
  layBread: true,
  lightsOut: true,
  setWeather: true,
  setDeal: true,
  setElections: true,
  startScenario: true,
  setPolicy: true,
  moveBuilding: true,
  createDistrict: true,
  paintDistrict: true,
  renameDistrict: true,
  removeDistrict: true,
  setDistrictPolicy: true,
  setPaint: true,
  setDress: true,
  buildRailLink: true,
  terraform: true,
  editMap: true,
  setMapEntry: true,
  setMapInfo: true,
  regionUpdate: true,
  contributeProject: true,
  settleGift: true,
  giftsBack: true,
  addModule: true,
  trainUnit: true,
  sendForce: true,
  recallForce: true,
  battleReport: true,
  battleSettling: true,
  helpSend: true,
  helpEnd: true,
  battleResolve: true,
  battleLive: true,
  cancelTraining: true,
  disbandUnit: true,
  issueBond: true,
  repayBond: true,
  declareWar: true,
  propose: true,
  answerProposal: true,
  withdrawProposal: true,
  endPact: true,
  buyBack: true,
  setNeutral: true,
  queueResearch: true,
  unqueueResearch: true,
  startTrial: true,
  stopTrial: true,
  setDome: true,
  useBlackout: true,
  spyMission: true,
  spySettling: true,
  missionResult: true,
  opResolve: true,
  warClock: true,
  endMatch: true,
  friendWar: true,
  friendTreaty: true,
  friendPacts: true,
  buyStake: true,
  sellStake: true,
  lendAlly: true,
  fundAlly: true,
  setArmsDeal: true,
  sellUnit: true,
  setSanction: true,
  answerOffer: true,
  buildBomb: true,
  cancelBomb: true,
  launchBomb: true,
  cancelLaunch: true,
  cleanFallout: true,
  friendFallout: true,
  friendWinter: true,
  atomFirst: true,
  setLook: true,
  zooPen: true,
  digOn: true,
  digBrush: true,
  homeDo: true,
  homePut: true,
  homeSell: true,
  ringBell: true,
  slideDown: true,
  highStreet: true,
  setFestival: true,
  setClub: true,
  paintBeach: true,
  buildPark: true,
  placeRide: true,
  moveRide: true,
  removeRide: true,
  paintPark: true,
  paintPath: true,
  setPark: true,
  setCoaster: true,
} as const satisfies Record<CommandType, true>;

export const COMMAND_TYPES = Object.keys(COMMAND_KINDS) as CommandType[];

export interface CommandOk {
  ok: true;
  cost: number;
  /** Ids of anything created, for undo and for callers that need them. */
  created?: number[];
  info?: Record<string, unknown>;
}
export interface CommandErr {
  ok: false;
  reason: string;
  at?: Vec2;
  info?: Record<string, unknown>;
}
export type CommandResult = CommandOk | CommandErr;

export interface CommandLogEntry {
  tick: number;
  cmd: Command;
  /** The player who issued it, in a shared city (M29); absent for player 0. */
  by?: number;
}

export const ok = (cost = 0, extra: Partial<CommandOk> = {}): CommandOk => ({ ok: true, cost, ...extra });
export const fail = (reason: string, extra: Partial<CommandErr> = {}): CommandErr => ({
  ok: false,
  reason,
  ...extra,
});
