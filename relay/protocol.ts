/**
 * The room protocol (phase 4, M30): what players and a room say to each other, the same over every
 * transport (a WebSocket to the local relay or to a Cloudflare Durable Object, or a WebRTC data
 * channel to a host's browser). JSON text, one message per frame.
 *
 * A room orders the players' commands: it stamps each with the tick it applies at and a sequence
 * number, and says how far every sim may run (`allow`). Time moves when the pacer (the host, or
 * whoever stands in for them) sends `clock`; the room's only timer writes events it's holding, so an
 * online room sleeps whenever it has nothing unsaved. Snapshots of the city travel as opaque
 * compressed parts.
 */
import type { Stamped } from '../src/sim/lockstep';
import { PERMISSIONS, type Permission, type SharedRules } from '../src/sim/rules';
import type { Term } from '../src/data/diplomacy';
import { cleanLooks, lookIds } from '../src/data/looks';
import { MATCH } from '../src/data/match';
import { cleanStreet, type NoMsg, type StreetMsg, type StreetNews } from './street';

/**
 * 2: war (M34): a region's war rules, and the war commands a shared city may carry. 3: battles
 * between friends (M35). 4: the region's daily raid limit, raids on absent players, diplomacy's
 * commands in a shared city (M36). 5: spies and blackouts between friends decided by the region,
 * superweapon battles flagged and counted, research tiers and the fair clock in reports (M37).
 * 6: live battles between friends, ordered by the region room (M39): `blive`, `bcall`, `binput`,
 * `bstart`, `bstep`, `ballow`, `bend`, watching, replays and allies' help (`bhelp`: stamped into the
 * battle's log like an order; `bhelpoff` turns it down); wars and treaties between friends,
 * kept by the region (M39, design calls 9 and 10): `wdeclare`, `tprop`, `tans`, `tbreak`, `tseen`,
 * `battleResult` and the room's `war`, `tsign`, `pacts`, `history` (see `FriendsClientMsg`). A region
 * accepts protocol 5 pages as well (`MIN_REGION_PROTOCOL`): they never get a live or a friends'
 * message, a live battle against one falls back to the old way and a war against one is refused.
 * 7: the atom bomb (M40, design calls 16 and 17): a race in the report (`RegionReport.atom`), which the
 * region announces with `race` and `bomb` history lines and keeps in `RegionMeta.atoms`; the nuclear
 * winter's reach (`winters`) and the first finisher (`atomFirst`); fallout between friends (the
 * report's plume); and a strike on a friend (`op: 'atom'`). A page on 5 or 6 can neither race nor be
 * struck, and every refusal says so; it is sent none of the new events, lists or messages.
 * 8: quick matches (M43): a region made with `create.match`, the match in its view, and `mready`,
 * `mset`, `mstart`, `mnext`, `mleave`, `emote`, `mchat` and the room's `mscores`, `memote`, `mchat`. A
 * match region turns away a page below 8; an ordinary region still takes 5 to 8.
 * 9: players' own buildings (M46): a shared city's commands may carry a model's hash (`placeBuilding`'s
 * `look`, `setLook`), the host's `customBuildings` rule, and the models themselves pass between
 * players through the room by hash (`mneed`, `mpart`), relayed and never kept. A region takes 5 to 9.
 * A room (a shared city) is stricter: every player runs the same sim.
 * 10: City Life. A shared city's commands may be festivals, the club's backing, sand and piers, and its
 * ground islands or desert: a page on 9 can play none of it, so a room keeps to 10. A region still takes 5
 * to 10 (its cities share no sim, and a battle carries its town by facts, never by a building's name), but
 * a quick match on one of the new lands is for pages that know them (`LIFE_PROTOCOL`): an older one would
 * found its city on another map and be scored against the rest. In a room, too: the host's looks for the town
 * (`looks`, kept with the room), one page's paper for everybody (`paper`, `pneed`) and a quick reaction (`cheer`),
 * both only passed on; and `here` names what is being built.
 * 11: buildings put together in the builder, paints, and silly disasters, which ship together as one version. A
 * building goes by its recipe, a few kilobytes of text, as a model does (`mneed`, `mpart` with `kit`), in one part and
 * with no name: a page on 10 wouldn't know one for what it is. A shared city's commands may be `setPaint`, for the
 * city or a district, and `layBread` and `lightsOut`, for a giant duck or a flying saucer that comes to it: a page on
 * 10 can play none of these and would come to another town.
 * 12: the bug swarm's fixes (`docs/plans/swarm-finds/`). No new message, but rules of the sim changed (where a road, a
 * pump or a pier may stand, how buses, deals, raids and undo go), and a page on 11 would come to another town with
 * the same commands.
 * 13: Step Inside, with mates (docs/plans/street-mates.md): friends down in the street (`st`) and the games they play
 * there (`sg`), passed on and never kept, in a shared city and round a city of a region somebody is visiting (`stin`,
 * `stwho`); `l` there is what somebody has on, a few small numbers. And two more commands a shared city may have, which
 * a page on 12 can't play: `setDress` (what buildings are dressed up with, for the city or a district) and `zooPen`
 * (who lives in a zoo's enclosure, and the star's name), with the zoo's buildings. The theme park, too, which ships
 * together with these: `buildPark`, `paintPark`, `paintPath`, `placeRide`, `moveRide`, `setCoaster`, `removeRide` and
 * `setPark`. A region tells the street's news to pages that know it, but whoever visits a city there needs 13: it may
 * have a zoo or a park in it.
 * 14: the bug swarm's second round and three hunts after Step Inside. No new message, but rules of the sim changed again
 * (who counts as a rider for a goal, when a computer neighbour pays for peace, how a ferry goes round a pump, what a
 * flood puts out, how an engine gets out of a closed road), so a room kept to 14.
 * 15: one more command a shared city may have, `setWalk` ("Step inside" switched in a running city, the host's alone),
 * and a rule of the sim: a theme park may be built from 1,000 residents, not from 5,000. A region takes 5 to 15.
 * 16: more of the street and of the park, all of it at once. Two in one car (docs/plans/two-in-a-car.md): three more
 * fields in the street's word, `a` (whose car somebody sits in, and where), `o` (whom they threw to, for their driver and
 * nobody else) and `j` (the driver's job, in whole numbers, for those who ride along and nobody else). The dodgems, driven
 * (docs/plans/theme-park.md): one more, `d`, which way somebody's thumb pushed in each tenth of a second of the round. And
 * a rule of the sim (docs/plans/first-ride.md): a city's first theme park costs less, and its first helter-skelter
 * nothing; a page on 15 would come to another treasury. No new message and no new command. A shared city takes only its
 * own version, so everybody in one has all of it. A region takes 5 to 16: there every city is reckoned by its own page,
 * and one on 13 to 15 sees whoever rides along as somebody behind a door (a name that says "indoors" and comes after the
 * car every few seconds, and nobody in the seat), and whoever drives a dodgem as somebody who sits in a car a guest has.
 * 17: two more commands a shared city may have, `digOn` and `digBrush`, and two buildings (docs/plans/the-dig.md); and one more
 * field in the street's word, `g`, what somebody's hands have just done down there. A region takes 5 to 17.
 * 18: five more, `homeDo`, `homePut` (with `back`, a thing sold a moment ago is had back), `homeSell`, `ringBell` and
 * `slideDown`, and a building (docs/plans/mayors-house.md). Nothing new in the street's word: what is on in its rooms goes
 * the way any room's does, and who comes down the slide is a command.
 * 19: one more command a shared city may have, `highStreet` (docs/plans/high-street.md): a street closed to cars, which
 * a page on 18 would still send its traffic down. A region takes 5 to 19.
 */
export const PROTOCOL_VERSION = 19;
/** The oldest page a region still serves (no live battles for it). */
export const MIN_REGION_PROTOCOL = 5;
/** The first protocol with live battles. */
export const LIVE_PROTOCOL = 6;
/** The first protocol with the atom bomb (M40): races, strikes, winters and fallout between friends. */
export const ATOM_PROTOCOL = 7;
/** The first protocol with quick matches (M43). */
export const MATCH_PROTOCOL = 8;
/** The first protocol with City Life: its commands in a shared city, and matches on its two lands. */
export const LIFE_PROTOCOL = 10;
/** The first protocol with buildings from the builder. */
export const KIT_PROTOCOL = 11;
/** The first protocol whose pages see each other down in the street (Step Inside). */
export const STREET_PROTOCOL = 13;

/**
 * What a page is told that can't play here for its version. `old`: the page is the older one, and a reload
 * brings it up to date. Otherwise the room is: a friend's page keeps it (`p2p`), or the server, which is
 * minutes behind the site at most. `v`: the page's own version, to say what it is missing.
 */
export function versionWords(
  what: 'city' | 'region' | 'match',
  old: boolean,
  kind: string,
  v: number = STREET_PROTOCOL,
): string {
  if (old) {
    const news = what === 'city' && v < STREET_PROTOCOL;
    return `This ${what} is on a newer version of Citybloom: reload to update, then come back with the same code${news ? '. New in it: meet your friends down in the street, race them and play hide and seek' : ''}`;
  }
  return kind === 'p2p'
    ? `You have a newer version of Citybloom than the player this ${what} belongs to: ask them to reload the page and invite you again`
    : `You have a newer version of Citybloom than the server: try again in a few minutes`;
}
export const MAX_PLAYERS = 8;
/** Room codes: no look-alike characters (no I, L, O, 0 or 1). */
export const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH = 6;
/** The biggest message a room accepts (snapshot parts are cut smaller than this). */
export const MAX_MESSAGE = 300_000;
/** Snapshot parts, in characters of base64. */
export const SNAPSHOT_PART = 200_000;
/**
 * The most parts a snapshot (or a region's city save) may have (F8): 8 MB of base64, about 6 MB of
 * gzipped city. Rooms and regions refuse more, so a script can't fill an object's 128 MB.
 */
export const MAX_SNAPSHOT_PARTS = 40;
/** A player's own model through a room (M46): parts of base64 at most this long. */
export const MODEL_PART = 160_000;
/** The most parts a model comes in: 1 MB of base64, and a part to spare. */
export const MODEL_PARTS = Math.ceil(Math.ceil((1_048_576 * 4) / 3) / MODEL_PART) + 1;
/**
 * What a room relays of players' models: asks a player may make a minute, base64 characters a player
 * may send a minute (about four 1 MB models), and models a room waits for at once. Nothing is kept.
 */
export const MODEL_LIMITS = {
  asksPerMinute: 40,
  charsPerMinute: 6_000_000,
  waiting: 64,
  /** Models one player may wait for at once. */
  waitingEach: 8,
  /** Base64 characters the whole room passes on a minute, whoever sends them. */
  roomCharsPerMinute: 12_000_000,
  /** An ask nobody answers, or a transfer that stops, is forgotten after this long (ms). */
  staleMs: 30_000,
  /** Asked again by a player still waiting for it after this long (ms), the others are asked again too. */
  repeatMs: 5_000,
} as const;
/** A model's hash (M46): the first 16 hex digits of its SHA-256. */
const MODEL_HASH = /^[0-9a-f]{16}$/;
export const MAX_NAME = 20;
export const MAX_CHAT = 280;
/** The highest spending limit a host may set in a shared city (M31). */
export const MAX_SPEND_LIMIT = 1e9;
/** An issue of the town's paper through a room (City Life), in characters: a full page is about 4,000. */
export const MAX_PAPER = 12_000;
/** A tool's name with what it builds (`Presence.tool`). */
const MAX_TOOL = 32;

/**
 * Live battles (M39, design call 3): what the region room asks of a battle between two players'
 * cities. The room orders it as a room orders a city: each combatant's page says how far it has run,
 * and the room lets every page run `lead` steps past the slowest (the frontier, `allow`); an order
 * is stamped at the frontier and sent to every page. All times are the room's own clock, noticed
 * when a message reaches it (no timers).
 */
export const LIVE = {
  /**
   * Steps the frontier runs ahead of the slowest combatant. A step stands for half a game second
   * (`BATTLE.dt`) and a page runs 16 of them a second at 1× (8 city ticks of 2 steps), so 32 steps are
   * 2 s of real time at 1× (16 s of game time): a combatant is never held up by the room's reply
   * unless it takes longer than that, and an order lands about that far ahead of the step both pages
   * are on.
   */
  lead: 32,
  /** A combatant silent this long (ms) is handed over to the battle's own judgement. */
  silent: 10_000,
  /** A battle nobody has spoken in for this long (ms) ends abandoned. */
  abandon: 60_000,
  /** A defender has this long (ms) to answer a call, and the attacker's force falls back to the old way. */
  call: 20_000,
  /** Live battles in a region at once, calling or running. */
  sessions: 2,
  /** Orders a battle's log keeps, with `reserve` of them kept for handovers (the sim takes 256). */
  maxOrders: 256,
  reserve: 16,
  /** Orders in a message, a side's orders at one step, and units an order may name. */
  perMessage: 4,
  perStep: 4,
  units: 64,
  /** The biggest force a call carries (characters of JSON). */
  forceChars: 40_000,
  /** Parts a battle's input may come in (200 KB each; a normal one is one part of about 10 KB). */
  inputParts: 3,
  /** Finished battles the region keeps for replays. */
  replays: 20,
  /** Watchers (connections) of one battle. */
  watchers: 8,
  /**
   * Allied help (step 6): the forces that may join one battle (the battle takes three), the most units
   * one sends (a force's cap), the ids its units are numbered in (`helpUnitId`: `helpBase + owner ×
   * helpIds + k`, a range above any id a city's sim mints, so a helper's unit never shares an id with a
   * combatant's: the cities' ids are one counter that a grown city takes well past 10,000), and the steps
   * from the frontier it was stamped at to its arrival by each route: 30 s of play (480 steps at 16 a
   * second) by road, rail or air, 45 s by sea. A force that could not arrive before the battle's last
   * step (`lastStep`, the battle's own `maxSteps`) is refused.
   */
  helpers: 3,
  helpUnits: 24,
  helpBase: 0x4000_0000,
  helpIds: 10_000,
  helpTravel: { highway: 480, rail: 480, air: 480, sea: 720 },
  lastStep: 1_440,
} as const;

/** The id the city at `slot` gives its `k`th helping unit in a battle (see `LIVE.helpBase`). */
export const helpUnitId = (slot: number, k: number): number => LIVE.helpBase + slot * LIVE.helpIds + k;

/** Is `id` one the city at `slot` may give a helping unit? */
export function isHelpUnitId(slot: number, id: unknown): id is number {
  const lo = helpUnitId(slot, 0);
  return typeof id === 'number' && Number.isInteger(id) && id >= lo && id < lo + LIVE.helpIds;
}

/**
 * Steps from the frontier to a force's arrival by `route`, or null for anything but one of the routes
 * (an own property: `constructor` or `__proto__` are names an object answers to, not routes).
 */
export function helpTravelOf(route: unknown): number | null {
  return typeof route === 'string' && Object.hasOwn(LIVE.helpTravel, route)
    ? LIVE.helpTravel[route as keyof typeof LIVE.helpTravel]
    : null;
}

/** The pact of mutual aid a city keeps with a friend: an alliance, else a defensive pact, else none. */
export type AidPact = 'alliance' | 'defensivePact' | null;

/**
 * Which combatant of a live battle an ally's help fights for, from the pacts it keeps with the attacker
 * and with the defender (M39 step 6, design call 7): an alliance with either, a defensive pact with the
 * one attacked. The room decides with it, and the page uses the same rule to know when to offer the
 * button. `none` says why not: `both` (pacts on both sides: it can't take sides), `attacking` (only a
 * defensive pact with the attacker, which is for a friend who is attacked) or `nopact`.
 */
export function helpSideOf(
  withAttacker: AidPact,
  withDefender: AidPact,
): { side: 0 | 1 } | { none: 'both' | 'attacking' | 'nopact' } {
  const forAttacker = withAttacker === 'alliance';
  const forDefender = withDefender !== null;
  if (forAttacker && forDefender) return { none: 'both' };
  if (forDefender) return { side: 1 };
  if (forAttacker) return { side: 0 };
  return { none: withAttacker === 'defensivePact' ? 'attacking' : 'nopact' };
}

/** Player colours (an index into this list travels). */
export const PLAYER_COLORS = [
  '#e4572e',
  '#2e86de',
  '#2bb673',
  '#f2a541',
  '#9b5de5',
  '#00b8a9',
  '#e75a9b',
  '#6c757d',
] as const;

/**
 * The colour a player gets (December 2026): the one they ask for if nobody else has it, else the one
 * they have already if that's still theirs alone, else the next free one after what they asked for. The
 * others' never change. `taken` is everyone else's; where that leaves none free (more have come and gone
 * than there are colours), only `here`, the ones here now, count.
 */
export function playerColor(
  wanted: number,
  taken: readonly number[],
  here: readonly number[] = taken,
  has?: number,
): number {
  for (const others of [taken, here]) {
    if (!others.includes(wanted)) return wanted;
    if (has !== undefined && !others.includes(has)) return has;
    for (let k = 1; k < PLAYER_COLORS.length; k++) {
      const c = (wanted + k) % PLAYER_COLORS.length;
      if (!others.includes(c)) return c;
    }
  }
  return wanted;
}

export type Speed = 0 | 1 | 2 | 3;

export interface PlayerInfo {
  id: number;
  name: string;
  color: number;
  online: boolean;
  host: boolean;
  /** The last tick the player reported, and whether their game is in front (not a background tab). */
  tick: number;
  visible: boolean;
  /** Loading a snapshot and catching up (not waited for until they're in step). */
  joining: boolean;
  /**
   * Catching up with its city loaded, and waited for (M49): for a while after its snapshot the room
   * has the pacer keep time within its lead of this player too. Absent from rooms before M49.
   */
  catchUp?: boolean;
}

export interface RoomInfo {
  code: string;
  /** Where the city lives: an online room, or a host's browser (peer-to-peer). */
  kind: 'online' | 'p2p' | 'local';
  locked: boolean;
  chat: boolean;
  speed: Speed;
  /** The player whose game sets the pace (0: nobody online). */
  pacer: number;
  cityName: string;
  /** Who may do what (M31). */
  rules: SharedRules;
  /** Players the host has muted in the chat. */
  muted: number[];
  /** The looks the town wears (City Life): its host's, by their ids. Absent: the game's own. */
  looks?: string[];
}

/** A snapshot's description; its data travels in parts (`snap`). */
export interface SnapshotMeta {
  /** Identifies one snapshot's parts. */
  id: string;
  tick: number;
  /** The last event applied before it (the receiver gets the events after it). */
  seq: number;
  eventHash: number;
  parts: number;
  cityName: string;
  population: number;
}

/**
 * A tool's ghost in outline, for the others to see (M31): polylines as flat [x, z, x, z…] lists,
 * circles [x, z, r] and rectangles [x, z, half width, half depth, angle].
 */
export interface Shape {
  lines?: number[][];
  circles?: number[][];
  rects?: number[][];
}

/** Where a player is and what they're doing (M31): not ordered, not kept, just passed on. */
export interface Presence {
  /** The cursor on the ground, or null when it's off the map. */
  at: [number, number] | null;
  /** The tool in hand ('select', 'road', 'zone'…), and what it builds ('place:ferrypier'). */
  tool: string;
  ghost?: Shape;
  /** The camera, for following: x, z, distance, yaw, tilt. */
  cam?: [number, number, number, number, number];
}

/** What a player asks for when making a room (the city comes after, as a snapshot). */
export interface CreateRoom {
  cityName: string;
  /**
   * The speed the city was at (0: paused), for the room to start at. Absent from older pages (the room
   * starts at 1×), and an older room ignores it: the page then asks for it itself.
   */
  speed?: Speed;
}

// ---------------------------------------------------------------- player → room

export type ClientMsg =
  | {
      t: 'hello';
      v: number;
      name: string;
      color: number;
      /** Making the room (the first player, who then uploads the city). */
      create?: CreateRoom;
      /**
       * Coming back after a dropped connection: who, the proof, and the last event received (-2: this
       * page has no city yet, send a snapshot), and how far the room had let this game run.
       */
      rejoin?: { id: number; secret: string; seq: number; allow?: number };
    }
  /** A command for the room to order; `ref` comes back with its result. */
  | { t: 'cmd'; ref: number; cmd: { type: string } & Record<string, unknown> }
  /** The pacer moves time on: sims may run to `allow`. */
  | { t: 'clock'; allow: number }
  /**
   * How far this player's game has got, new hourly checksums, and whether it's in front. `copy` is the
   * snapshot its city came from (`SnapshotMeta.seq`; -2: none), so that what it said of the city it had
   * isn't taken for the fresh one the room has just sent it.
   */
  | { t: 'status'; tick: number; visible: boolean; sums?: [number, string][]; copy?: number; back?: number }
  /** A snapshot part (the city at a settle event, or the first upload). */
  | { t: 'snap'; meta: SnapshotMeta; part: number; data: string }
  | { t: 'speed'; speed: Speed }
  | ({ t: 'here' } & Presence)
  /** "Look here" (M31). */
  | { t: 'ping'; at: [number, number] }
  | { t: 'chat'; text: string }
  /** A quick reaction (City Life: a goal cheered), one of a quick match's fixed ones (`MATCH.emotes`). */
  | { t: 'cheer'; e: number }
  | { t: 'admin'; action: AdminAction; player?: number }
  /** The host sets a player's permissions, or the spending limit (M31), or custom buildings on or off (M46). */
  | {
      t: 'rules';
      player?: number;
      perms?: Permission[];
      spendLimit?: number | null;
      customBuildings?: boolean;
    }
  /**
   * This page lacks a model the city's buildings wear (M46): who has it? `not`: players whose answer
   * for it was wrong (bytes that aren't the model its hash names), not to be passed on again.
   */
  | { t: 'mneed'; hash: string; not?: number[] }
  /**
   * The town's paper (City Life): the page that prints it sends each issue as it comes out to the others (or an
   * older one to the player who asked), and one who has just come in asks whoever has them for those since month
   * `since`. The room only passes them on; what is in one, the page that gets it checks, word by word
   * (`src/client/paperCheck.ts`).
   */
  | { t: 'paper'; data: string; to?: number }
  | { t: 'pneed'; to: number; since: number }
  /** The host: the looks the town wears for everyone in it (City Life), ids from the game's own list. */
  | { t: 'looks'; looks: string[] }
  /**
   * A part of a model another page asked for (M46): `parts` in all, the first with its name and what
   * it was made for (the receiving page cleans and checks both, and the model, again).
   */
  | ModelPartMsg
  /** Down in the street (`relay/street.ts`): where this player is, and the games there. */
  | StreetMsg
  | NoMsg
  | { t: 'bye' };

/** A part of a player's model passing through a room (M46). */
export interface ModelPartMsg {
  t: 'mpart';
  hash: string;
  part: number;
  parts: number;
  data: string;
  /** From the builder: `data` is its recipe's text, whole. It has no name: that is its maker's own. */
  kit?: true;
  name?: string;
  target?: { kind: 'landmark'; size: number } | { kind: 'look'; def: string };
}

// ---------------------------------------------------------------- room → player

export type RoomMsg =
  | {
      t: 'welcome';
      you: number;
      secret: string;
      room: RoomInfo;
      players: PlayerInfo[];
      /**
       * `upload`: you made the room, send the city; `snapshot`: a snapshot follows; `events`:
       * welcome back, the events you missed follow.
       */
      join: 'upload' | 'snapshot' | 'events';
    }
  | { t: 'ev'; list: Stamped[]; allow: number }
  | { t: 'players'; list: PlayerInfo[] }
  /** How far each player's game has got (sent as they report it, for the pacer and "Waiting for…"). */
  | { t: 'ticks'; ticks: [id: number, tick: number, back?: number][] }
  | { t: 'room'; room: RoomInfo }
  | { t: 'snap'; meta: SnapshotMeta; part: number; data: string; reason: 'join' | 'resync' }
  /** A player fell out of step and is being caught up (shown to everyone). */
  | {
      t: 'resync';
      player: number;
      text: string;
      /**
       * Where it was seen (M41, for the desync report): the hour's tick, the pacer whose sums are
       * right by definition, and both sides' recent hourly sums the room kept (tick, pacer's, player's).
       * Older pages ignore them.
       */
      tick?: number;
      pacer?: number;
      sums?: [number, string, string][];
    }
  /** The room turned a command down before ordering it (roles, rate). */
  | { t: 'refused'; ref: number; reason: string }
  | { t: 'chat'; from: number; text: string }
  | { t: 'cheer'; from: number; e: number }
  | ({ t: 'here'; from: number } & Presence)
  | { t: 'ping'; from: number; at: [number, number] }
  /** A player's page lacks this model (M46): a page that has it answers with `mpart`. */
  | { t: 'mneed'; from: number; hash: string }
  /** A part of a model this page asked for, from the player answering. */
  | (ModelPartMsg & { from: number })
  /** An issue of the town's paper from another player's page, and a page asking this one for them. */
  | { t: 'paper'; from: number; data: string }
  | { t: 'pneed'; from: number; since: number }
  /** Friends down in the street, and the game they play (`relay/street.ts`). */
  | StreetNews
  | { t: 'notice'; text: string }
  | { t: 'error'; code: ErrorCode; text: string };

export type AdminAction = 'lock' | 'unlock' | 'chatOff' | 'chatOn' | 'kick' | 'mute' | 'unmute';

export type ErrorCode =
  | 'version'
  | 'no-room'
  | 'full'
  | 'locked'
  | 'kicked'
  | 'bad-message'
  | 'rate'
  | 'exists'
  | 'gone'
  /** The room shut for good: a peer-to-peer host's browser left (F10). */
  | 'closed'
  /** The same player came in from somewhere else: another tab has their place now. */
  | 'replaced'
  /** The room has written all it may today (F8). */
  | 'limit';

// ---------------------------------------------------------------- checks

const DIGITS = CODE_ALPHABET.replace(/[A-Z]/g, '');
const LETTERS = CODE_ALPHABET.replace(/[0-9]/g, '');

/**
 * A whole number in [0, n) from the platform's cryptographic source (the browser, Node and a Worker
 * all have `crypto.getRandomValues`), without the bias a plain modulo would give. Codes and secrets
 * must not be guessable, so they never come from `Math.random`.
 */
export function secureIndex(n: number): number {
  const limit = Math.floor(0x1_0000_0000 / n) * n;
  const a = new Uint32Array(1);
  for (;;) {
    crypto.getRandomValues(a);
    if (a[0]! < limit) return a[0]! % n;
  }
}

/** A player's or city's secret: 128 random bits in hex. */
export function makeSecret(): string {
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
}

/**
 * A fresh room code. Online rooms' codes start with a digit and peer-to-peer rooms' with a letter, so
 * a code says where to find its room.
 */
export function makeCode(kind: 'online' | 'p2p' = 'online'): string {
  const first = kind === 'online' ? DIGITS : LETTERS;
  let s = first[secureIndex(first.length)]!;
  for (let i = 1; i < CODE_LENGTH; i++) s += CODE_ALPHABET[secureIndex(CODE_ALPHABET.length)];
  return s;
}

/** Where a code's room lives. */
export function codeKind(code: string): 'online' | 'p2p' {
  return /^[0-9]/.test(code) ? 'online' : 'p2p';
}

/**
 * A peer-to-peer room's or region's key (F2): twelve more characters from the code alphabet, about
 * 59 bits. Its players find each other on public relays by a topic made from the code and the key,
 * and encrypt their connection details with it, so the short code alone (which anyone watching the
 * relays could try one by one) finds nothing. Online rooms are found through our own relay by code.
 */
export const KEY_LENGTH = 12;
/** The longest invite a player types: the code, the key and the dashes between their groups. */
export const INVITE_INPUT_MAX = 32;

export function makeKey(): string {
  let s = '';
  for (let i = 0; i < KEY_LENGTH; i++) s += CODE_ALPHABET[secureIndex(CODE_ALPHABET.length)];
  return s;
}

/** What an invite names: a room's or region's code and, for one in a player's browser, its key. */
export interface Invite {
  code: string;
  key: string | null;
}

/**
 * An invite as typed or linked: `7KQ2MX` (an online room) or `A7KQ2M-BCDF-GHJK-MNPQ` (peer-to-peer:
 * the code and its key), in any case, with spaces or dashes anywhere and look-alikes mapped as in
 * `normaliseCode`. Null if it can't be one. A peer-to-peer code without its key parses with `key:
 * null`: the caller says what's missing. An online code ignores a key.
 */
export function parseInvite(input: string): Invite | null {
  const s = input.toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  if (s.length !== CODE_LENGTH && s.length !== CODE_LENGTH + KEY_LENGTH) return null;
  for (const ch of s) if (!CODE_ALPHABET.includes(ch)) return null;
  const code = s.slice(0, CODE_LENGTH);
  const key = s.length > CODE_LENGTH && codeKind(code) === 'p2p' ? s.slice(CODE_LENGTH) : null;
  return { code, key };
}

/** An invite as shown and linked: the code, then the key in groups of four. */
export function formatInvite(inv: Invite): string {
  return inv.key ? [inv.code, ...(inv.key.match(/.{1,4}/g) ?? [])].join('-') : inv.code;
}

/** Why an invite can't be used, or null: a peer-to-peer code needs its key. */
export function inviteProblem(inv: Invite | null): string | null {
  if (!inv) return 'That code isn’t one of ours: a code has six letters and numbers, like 7KQ2MX.';
  if (codeKind(inv.code) === 'p2p' && !inv.key)
    return 'That code is missing its second part: a room on someone’s computer has a longer code, like A7KQ2M-BCDF-GHJK-MNPQ. Ask them for the whole code or the invite link.';
  return null;
}

/** A code as typed by a player: upper case, look-alikes mapped (O→0 isn't in it, so O→Q…), or null. */
export function normaliseCode(input: string): string | null {
  const s = input.toUpperCase().replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1');
  // 0 and 1 aren't in the alphabet: someone typed a look-alike; we can't guess which.
  if (s.length !== CODE_LENGTH) return null;
  for (const ch of s) if (!CODE_ALPHABET.includes(ch)) return null;
  return s;
}

/** A display name with control characters, markup and extra spaces removed. */
/**
 * Characters a name never shows: control characters, and the invisible ones that reorder or hide text
 * (zero-width spaces and joiners, right-to-left overrides and isolates, the byte-order mark).
 */
// eslint-disable-next-line no-control-regex -- stripping control characters is the point
const UNSEEN = /[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g;

export function cleanName(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const s = input.replace(UNSEEN, '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);
  return s.length ? s : null;
}

/** A city's or region's longest name. */
export const MAX_CITY_NAME = 40;

/**
 * A city's or region's name as the others will see it (review, minor): cleaned as players' names are,
 * and never empty, since every city shows one.
 */
export function cleanCityName(input: string): string {
  const s = input
    .replace(UNSEEN, ' ')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_CITY_NAME)
    .trim();
  return s.length ? s : 'A city';
}

export function cleanChat(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const s = input
    // eslint-disable-next-line no-control-regex -- stripping control characters is the point
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '')
    .trim()
    .slice(0, MAX_CHAT);
  return s.length ? s : null;
}

/**
 * Is this a plain, bounded JSON value (finite numbers, short strings, short arrays, shallow)? Commands
 * are checked this deep by the room; the sim checks what they mean.
 */
export function boundedJson(v: unknown, depth = 0): boolean {
  if (depth > 6) return false;
  if (v === null || typeof v === 'boolean') return true;
  if (typeof v === 'number') return Number.isFinite(v);
  if (typeof v === 'string') return v.length <= 200;
  if (Array.isArray(v)) return v.length <= 600 && v.every((x) => boundedJson(x, depth + 1));
  if (typeof v === 'object') {
    const keys = Object.keys(v as object);
    return (
      keys.length <= 24 &&
      keys.every((k) => k.length <= 40 && boundedJson((v as Record<string, unknown>)[k], depth + 1))
    );
  }
  return false;
}

const finite = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 1e6;

/** A ground point [x, z]; undefined if it isn't one. */
function point(v: unknown): [number, number] | undefined {
  return Array.isArray(v) && v.length === 2 && finite(v[0]) && finite(v[1]) ? [v[0], v[1]] : undefined;
}

function numberLists(v: unknown, lists: number, len: number, even: boolean): number[][] | null {
  if (!Array.isArray(v) || v.length > lists) return null;
  for (const l of v)
    if (!Array.isArray(l) || l.length > len || (even && l.length % 2) || !l.every(finite)) return null;
  return v as number[][];
}

/** A ghost outline within bounds, or null. */
function shape(v: unknown): Shape | null {
  if (!v || typeof v !== 'object') return null;
  const g = v as Record<string, unknown>;
  const out: Shape = {};
  if (g.lines !== undefined) {
    const l = numberLists(g.lines, 8, 128, true);
    if (!l) return null;
    out.lines = l;
  }
  if (g.circles !== undefined) {
    const c = numberLists(g.circles, 8, 3, false);
    if (!c || c.some((x) => x.length !== 3)) return null;
    out.circles = c;
  }
  if (g.rects !== undefined) {
    const r = numberLists(g.rects, 8, 5, false);
    if (!r || r.some((x) => x.length !== 5)) return null;
    out.rects = r;
  }
  return out;
}

const isInt = (v: unknown, lo: number, hi: number): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= lo && v <= hi;
const isSpeed = (v: unknown): v is Speed => v === 0 || v === 1 || v === 2 || v === 3;

/** Parse and check a player's message; null if it isn't one (the room then drops the player). */
export function parseClientMsg(raw: string): ClientMsg | null {
  if (raw.length > MAX_MESSAGE) return null;
  let m: Record<string, unknown>;
  try {
    m = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return null;
  }
  if (!m || typeof m !== 'object' || Array.isArray(m)) return null;
  switch (m.t) {
    case 'hello': {
      const name = cleanName(m.name);
      if (!isInt(m.v, 0, 1e6) || !name || !isInt(m.color, 0, PLAYER_COLORS.length - 1)) return null;
      const out: ClientMsg = { t: 'hello', v: m.v, name, color: m.color };
      if (m.create !== undefined) {
        const c = m.create as Record<string, unknown>;
        if (!c || typeof c !== 'object' || typeof c.cityName !== 'string') return null;
        out.create = {
          cityName: cleanCityName(c.cityName),
          ...(isSpeed(c.speed) ? { speed: c.speed } : {}),
        };
      }
      if (m.rejoin !== undefined) {
        const r = m.rejoin as Record<string, unknown>;
        if (
          !r ||
          !isInt(r.id, 1, 1e6) ||
          typeof r.secret !== 'string' ||
          r.secret.length > 64 ||
          !isInt(r.seq, -2, 1e12)
        )
          return null;
        out.rejoin = {
          id: r.id,
          secret: r.secret,
          seq: r.seq,
          ...(isInt(r.allow, 0, 1e12) ? { allow: r.allow } : {}),
        };
      }
      return out;
    }
    case 'cmd': {
      const cmd = m.cmd as Record<string, unknown>;
      if (!isInt(m.ref, 0, 1e12) || !cmd || typeof cmd !== 'object' || typeof cmd.type !== 'string')
        return null;
      if (JSON.stringify(cmd).length > 32_000 || !boundedJson(cmd)) return null;
      return { t: 'cmd', ref: m.ref, cmd: cmd as { type: string } };
    }
    case 'clock':
      return isInt(m.allow, 0, 1e12) ? { t: 'clock', allow: m.allow } : null;
    case 'status': {
      if (!isInt(m.tick, 0, 1e12) || typeof m.visible !== 'boolean') return null;
      const out: ClientMsg = { t: 'status', tick: m.tick, visible: m.visible };
      if (m.sums !== undefined) {
        if (!Array.isArray(m.sums) || m.sums.length > 64) return null;
        for (const s of m.sums)
          if (!Array.isArray(s) || !isInt(s[0], 0, 1e12) || typeof s[1] !== 'string' || s[1].length > 40)
            return null;
        out.sums = m.sums as [number, string][];
      }
      if (m.copy !== undefined) {
        if (!isInt(m.copy, -2, 1e12)) return null;
        out.copy = m.copy as number;
      }
      // (How many ticks it has been allowed and not run yet: nothing to refuse a page over.)
      if (isInt(m.back, 0, 1e12)) out.back = m.back as number;
      return out;
    }
    case 'snap': {
      const meta = m.meta as Record<string, unknown>;
      if (!meta || typeof meta !== 'object') return null;
      if (typeof meta.id !== 'string' || meta.id.length > 40) return null;
      if (
        !isInt(meta.tick, 0, 1e12) ||
        !isInt(meta.seq, -1, 1e12) ||
        !isInt(meta.parts, 1, MAX_SNAPSHOT_PARTS)
      )
        return null;
      if (typeof meta.eventHash !== 'number' || !Number.isFinite(meta.eventHash)) return null;
      if (typeof meta.cityName !== 'string' || !isInt(meta.population, 0, 1e9)) return null;
      if (!isInt(m.part, 0, meta.parts - 1) || typeof m.data !== 'string' || m.data.length > SNAPSHOT_PART)
        return null;
      return {
        t: 'snap',
        meta: {
          id: meta.id,
          tick: meta.tick,
          seq: meta.seq,
          eventHash: meta.eventHash,
          parts: meta.parts,
          cityName: cleanCityName(meta.cityName),
          population: meta.population,
        },
        part: m.part,
        data: m.data,
      };
    }
    case 'speed':
      return isSpeed(m.speed) ? { t: 'speed', speed: m.speed } : null;
    case 'here': {
      const at = m.at === null ? null : point(m.at);
      if (at === undefined || typeof m.tool !== 'string' || m.tool.length > MAX_TOOL) return null;
      const out: ClientMsg = { t: 'here', at, tool: m.tool };
      if (m.ghost !== undefined) {
        const g = shape(m.ghost);
        if (!g) return null;
        out.ghost = g;
      }
      if (m.cam !== undefined) {
        if (
          !Array.isArray(m.cam) ||
          m.cam.length !== 5 ||
          !m.cam.every((v) => typeof v === 'number' && Number.isFinite(v))
        )
          return null;
        out.cam = m.cam as Presence['cam'];
      }
      return out;
    }
    case 'ping': {
      const at = point(m.at);
      return at ? { t: 'ping', at } : null;
    }
    case 'chat': {
      const text = cleanChat(m.text);
      return text ? { t: 'chat', text } : null;
    }
    case 'rules': {
      const out: ClientMsg = { t: 'rules' };
      if (m.player !== undefined) {
        if (!isInt(m.player, 1, 1e6) || !Array.isArray(m.perms)) return null;
        const ids = PERMISSIONS.map((p) => p.id) as string[];
        if (!m.perms.every((x) => typeof x === 'string' && ids.includes(x))) return null;
        out.player = m.player;
        out.perms = [...new Set(m.perms as Permission[])];
      }
      if (m.spendLimit !== undefined) {
        if (m.spendLimit !== null && !isInt(m.spendLimit, 0, MAX_SPEND_LIMIT)) return null;
        out.spendLimit = m.spendLimit as number | null;
      }
      if (m.customBuildings !== undefined) {
        if (typeof m.customBuildings !== 'boolean') return null;
        out.customBuildings = m.customBuildings;
      }
      return out;
    }
    case 'mneed': {
      if (typeof m.hash !== 'string' || !MODEL_HASH.test(m.hash)) return null;
      const out: ClientMsg = { t: 'mneed', hash: m.hash };
      if (m.not !== undefined) {
        if (!Array.isArray(m.not) || m.not.length > MAX_PLAYERS * 2 || !m.not.every((x) => isInt(x, 1, 1e6)))
          return null;
        out.not = [...new Set(m.not as number[])];
      }
      return out;
    }
    case 'mpart':
      return cleanModelPart(m);
    case 'st':
    case 'sg':
      return cleanStreet(m);
    case 'cheer':
      return isInt(m.e, 0, MATCH.emotes.length - 1) ? { t: 'cheer', e: m.e } : null;
    case 'paper': {
      if (typeof m.data !== 'string' || !m.data || m.data.length > MAX_PAPER) return null;
      if (m.to !== undefined && !isInt(m.to, 1, 1e6)) return null;
      return { t: 'paper', data: m.data, ...(m.to !== undefined ? { to: m.to } : {}) };
    }
    case 'pneed':
      return isInt(m.to, 1, 1e6) && isInt(m.since, -1, 1e6) ? { t: 'pneed', to: m.to, since: m.since } : null;
    case 'looks':
      return Array.isArray(m.looks) ? { t: 'looks', looks: lookIds(cleanLooks(m.looks)) } : null;
    case 'admin': {
      const actions: AdminAction[] = ['lock', 'unlock', 'chatOff', 'chatOn', 'kick', 'mute', 'unmute'];
      if (typeof m.action !== 'string' || !actions.includes(m.action as AdminAction)) return null;
      if (m.player !== undefined && !isInt(m.player, 1, 1e6)) return null;
      return {
        t: 'admin',
        action: m.action as 'lock',
        ...(m.player !== undefined ? { player: m.player as number } : {}),
      };
    }
    case 'bye':
      return { t: 'bye' };
    default:
      return null;
  }
}

// ---------------------------------------------------------------- wars and treaties between friends

/**
 * Wars and treaties between friends (M39, design calls 9 and 10): what the region room keeps of them
 * and the times it counts in. Time is the room's own clock (real time, noticed when a message reaches
 * it); a game hour is 7.5 s at 1× (the fair clock's pace), so M36's durations, which count game time,
 * keep their feel (`relay/tests/friendsWar.test.ts` checks the derived ones against `DIPLOMACY`).
 */
export const FRIENDS = {
  /** A game hour in real time at 1× (ms): the fair clock's pace (`FAIR.msPerHour`). */
  hour: 7_500,
  /** A game month is a game day: 24 hours. */
  month: 24 * 7_500,
  /** From a declaration to the war opening: 2 minutes (design call 9; M36's 12 game hours is 90 s at 1×). */
  warning: 120_000,
  /**
   * After a war ends, no new declaration between the two for M36's three game months: 72 game hours,
   * 9 minutes at 1×.
   */
  cooldown: 3 * 24 * 7_500,
  /**
   * A proposal waits for its answer this long (ms): a day of real time. M36's 48 game hours would be
   * six minutes, too short for a friend who isn't at the computer: the proposal is kept for an absent
   * player and delivered when they come back.
   */
  proposal: 24 * 3_600_000,
  /**
   * The winner of a capitulation has this long to impose its terms (ms), then plain peace stands: the
   * same day (the winner may be away, like a proposal's target); M36's seven game days would be 21 minutes.
   */
  terms: 24 * 3_600_000,
  /** A vassal that rises against its overlord is free when its score in that war reaches this (design call 9). */
  freeAt: 30,
  /** Terms in a treaty, and a reason's longest (as M36's). */
  maxTerms: 8,
  reasonMax: 80,
  /**
   * Proposals waiting for an answer in the region together (a city may have one for each other city:
   * three at most with four cities).
   */
  proposals: 8,
  /** War events kept (design call 10). */
  history: 100,
  /** Signed treaties kept for a city until it has seen them (oldest dropped past this: never reached in play). */
  queue: 64,
  /** Proposals answered lately, remembered so one sent again isn't signed twice; battles counted per war. */
  done: 32,
  counted: 16,
  /** A city's diplomatic moves (declarations, proposals, ended pacts): one every few seconds, a few at once. */
  actEvery: 5_000,
  actBurst: 6,
} as const;

/** A war between friends may be fought at any scale the region's rules allow. */
export type FriendScale = 'skirmish' | 'war' | 'total';

/**
 * A term in a treaty between friends: M36's terms less those that need a computer town's state
 * (a demilitarised zone, occupied districts, a liberated town), plus `vassal` (the other city becomes
 * the proposer's vassal: imposed only, after it capitulated in a total war). `payer` and `side` are
 * from the point of view of the treaty's `a` (the proposer, or the winner): 'us' is `a`, 'them' is `b`.
 */
export type FriendTerm =
  | Extract<
      Term,
      {
        k:
          | 'ceasefire'
          | 'peace'
          | 'reparations'
          | 'tribute'
          | 'nonAggression'
          | 'alliance'
          | 'defensivePact'
          | 'embargo'
          | 'trade'
          | 'independence';
      }
    >
  | { k: 'vassal' };

export type FriendWarState = 'declared' | 'open' | 'ceasefire' | 'capitulated' | 'ended';

/** A battle's outcome, as the battle reports it: `raided` is the attacker's win. */
export type BattleOutcome = 'raided' | 'repelled' | 'withdrew';

/** A war between two cities of the region (slots). The score is from `a`'s side, −100 to 100. */
export interface FriendWar {
  id: number;
  /** The city that declared it, and the other. */
  a: number;
  b: number;
  scale: FriendScale;
  reason: string;
  /** When it was declared and when it opens (the room's ms). */
  declared: number;
  opens: number;
  score: number;
  /** Battles counted. */
  battles: number;
  state: FriendWarState;
  /** Who capitulated (a slot), and when. */
  capitulated?: { by: number; at: number };
  /** A vassal's rising against its overlord. */
  rebellion?: true;
  /**
   * Total war: `by` holds the other side's seat of power since `since`; the score was counted to
   * `scored`. While it stands the score grows by M36's `holdPerHour` for each game hour (7.5 s) it
   * has held, counted when the room next looks and sent with the war's next message.
   */
  hold?: { by: number; since: number; scored: number };
  /** Under a ceasefire: when it began (the hold and the warning wait for it). */
  paused?: number;
  /** The room's tally of the battles counted (`from:id`); not sent. */
  counted?: string[];
}

export type PactKind = 'ceasefire' | 'nonAggression' | 'alliance' | 'defensivePact' | 'embargo' | 'trade';
export const PACT_KINDS: readonly PactKind[] = [
  'ceasefire',
  'nonAggression',
  'alliance',
  'defensivePact',
  'embargo',
  'trade',
];
/** Pacts that stand in the way of a war or a raid against the friend they are held with (and of help sent against it). */
export const BINDING_PACTS: readonly PactKind[] = ['ceasefire', 'nonAggression', 'alliance', 'defensivePact'];
export const PACT_NAMES: Record<PactKind, string> = {
  ceasefire: 'ceasefire',
  nonAggression: 'non-aggression pact',
  alliance: 'alliance',
  defensivePact: 'defensive pact',
  embargo: 'embargo',
  trade: 'trade agreement',
};

/** A pact in force between two cities (a ceasefire also pauses its war). */
export interface FriendPact {
  id: number;
  /** The proposer and the other. */
  a: number;
  b: number;
  kind: PactKind;
  since: number;
  /** When it ends by itself (a ceasefire, a non-aggression pact). */
  until?: number;
  /** A ceasefire's war. */
  war?: number;
}

/** `vassal` pays `overlord` this `share` of its taxes each game month, until it is freed. */
export interface Vassal {
  vassal: number;
  overlord: number;
  since: number;
  share: number;
}

export interface FriendProposal {
  id: string;
  from: number;
  to: number;
  /** From `from`'s point of view: 'us' is `from`. */
  terms: FriendTerm[];
  made: number;
  expires: number;
}

/** A treaty signed, kept for each of its two cities until it says `tseen`. `a` is the proposer (or the winner). */
export interface SignedTreaty {
  id: string;
  a: number;
  b: number;
  terms: FriendTerm[];
  imposed?: true;
  at: number;
}

export type WarEventKind =
  | 'declared'
  | 'opened'
  | 'battle'
  | 'ceasefire'
  | 'treaty'
  | 'capitulated'
  | 'vassal'
  | 'freed'
  | 'hold'
  | 'broken'
  | 'ended'
  /** M40 (protocol 7 only): a city's race for the atom bomb, stage by stage, and the bomb itself. */
  | 'race'
  | 'bomb';

/** One line of the region's war history (design call 10). An event with an id seen again replaces the first. */
export interface WarEvent {
  id: number;
  at: number;
  kind: WarEventKind;
  /** The two cities (slots) it concerns. */
  a: number;
  b: number;
  text: string;
  war?: number;
  /** A battle (attacker `from`, its id): watch it again from the region's replays if kept. */
  battle?: { from: number; id: string; live?: true };
  outcome?: BattleOutcome;
  /** The war's score from its `a`'s side, after a battle. */
  score?: number;
}

/** What a protocol-6 city is told when it joins: the region's wars, pacts and vassals, its own outstanding proposals, and the history. */
export interface FriendsWelcome {
  /** The room's clock (ms): the times in the lists are on it. */
  now: number;
  wars: FriendWar[];
  pacts: FriendPact[];
  vassals: Vassal[];
  /** The proposals this city has made and not had answered. */
  proposals: FriendProposal[];
  /** The last 100 war events, oldest first. */
  history: WarEvent[];
}

/** Page → room (protocol 6). */
export type FriendsClientMsg =
  /** Declare war on `to`; `breakPact` agrees to break the pacts in the way (a refusal says when there are any). */
  | { t: 'wdeclare'; to: number; scale: FriendScale; reason: string; breakPact?: true }
  /** Put terms to `to`; `imposed`: the winner of a capitulated war sets them (signed at once). */
  | { t: 'tprop'; id: string; to: number; terms: unknown[]; imposed?: true }
  | { t: 'tans'; id: string; accept: boolean }
  /** End a pact early. */
  | { t: 'tbreak'; pact: number }
  /** A signed treaty has been applied: forget it. */
  | { t: 'tseen'; id: string }
  /**
   * How a battle `from` fought against `to` ended, from `to`'s sim (the defender, whose truth it is for
   * its city): `decisive` 0–1 (objectives down for an attacker's win, attackers knocked out for a
   * defender's), `worth` the dollars of its buildings knocked down, `seatDown` its seat of power fell
   * (a total war's hold), `away` its player wasn't here (no hold starts).
   */
  | {
      t: 'battleResult';
      id: string;
      from: number;
      to: number;
      outcome: BattleOutcome;
      decisive?: number;
      worth?: number;
      seatDown?: true;
      away?: true;
    };

/** Room → page (protocol 6). `at` is the room's clock when it was sent (ms): the times inside are on it. */
export type FriendsRoomMsg =
  /** A war's state, to both its cities (and a `notice` to the others). */
  | { t: 'war'; war: FriendWar; at: number; text?: string }
  /** A declaration turned down; `breaks`: a pact is in the way (send again with `breakPact` to break it). */
  | { t: 'wrefused'; to: number; why: string; breaks?: true }
  /** A proposal for this city to answer (now if it is here, else when it comes back). */
  | {
      t: 'tprop';
      id: string;
      from: number;
      to: number;
      terms: FriendTerm[];
      made: number;
      expires: number;
      at: number;
    }
  /** A treaty signed: apply this city's side once, then say `tseen`. Sent again until it does. */
  | { t: 'tsign'; id: string; a: number; b: number; terms: FriendTerm[]; imposed?: true; at: number }
  /**
   * A proposal, an answer or a pact end the region turned down (`id` is the proposal's, or the pact's number
   * in text), or a proposal that was `declined` or `expired`.
   */
  | { t: 'trefused'; id: string; why: string; declined?: true; expired?: true }
  /** Every pact and vassal in the region, whenever one changes. */
  | { t: 'pacts'; pacts: FriendPact[]; vassals: Vassal[]; at: number }
  | { t: 'history'; event: WarEvent }
  | { t: 'notice'; text: string };

/** The terms of a treaty as the city on side `mine` of it ('a': the proposer) reads them: 'us' is that city. */
export function termsFor(terms: readonly FriendTerm[], mine: 'a' | 'b'): FriendTerm[] {
  if (mine === 'a') return terms.map((t) => ({ ...t }));
  const flip = (p: 'us' | 'them'): 'us' | 'them' => (p === 'us' ? 'them' : 'us');
  return terms.map((t) =>
    t.k === 'reparations' || t.k === 'tribute' ? { ...t, payer: flip(t.payer) } : { ...t },
  );
}

/** A model's part as a room takes it (M46): the hash, a part within the cap, its base64; or null. */
export function cleanModelPart(m: Record<string, unknown>): ModelPartMsg | null {
  if (typeof m.hash !== 'string' || !MODEL_HASH.test(m.hash)) return null;
  if (!isInt(m.parts, 1, MODEL_PARTS) || !isInt(m.part, 0, (m.parts as number) - 1)) return null;
  if (typeof m.data !== 'string' || !m.data.length || m.data.length > MODEL_PART) return null;
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(m.data)) return null;
  const out: ModelPartMsg = {
    t: 'mpart',
    hash: m.hash,
    part: m.part as number,
    parts: m.parts as number,
    data: m.data,
  };
  if (m.kit !== undefined) {
    if (m.kit !== true || m.parts !== 1) return null;
    out.kit = true;
  }
  if (m.part === 0) {
    if (typeof m.name === 'string' && !out.kit) out.name = cleanCityName(m.name).slice(0, 40);
    const t = m.target as { kind?: unknown; size?: unknown; def?: unknown } | undefined;
    if (t?.kind === 'landmark' && isInt(t.size, 1, 4))
      out.target = { kind: 'landmark', size: t.size as number };
    else if (t?.kind === 'look' && typeof t.def === 'string' && /^[a-z0-9_]{1,32}$/.test(t.def))
      out.target = { kind: 'look', def: t.def };
  }
  return out;
}

/** How far the pacer may move time in one message (30 game minutes). */
export const MAX_CLOCK_STEP = 30 * 60;

/**
 * Commands a second a room takes of a player, and a burst (F8). A page keeps a shade under both and sends what is
 * over as the room will take it (`RoomSession.command`): a brush dragged briskly asks for more than this.
 */
export const COMMAND_RATE = { rate: 10, burst: 50 } as const;

/** The region project: what it costs all told, and the power it gives its contributors (MW). */
export const REGION_PROJECT = { name: 'Sunfield Commons', goal: 600_000, power: 1_600 };

/**
 * The fair clock (M37, design call 15): a city's war clock may run at most this far ahead of the
 * hours the region has seen it play at 1× (a game hour is 7.5 s), and a report adds at most two
 * minutes' worth however long since the last.
 */
export const FAIR = { msPerHour: 7_500, gapMax: 120_000, bank: 48 };
