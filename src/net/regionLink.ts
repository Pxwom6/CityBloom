/**
 * A city's place in a shared region (M32): it reports itself to the region now and then (offers,
 * people, deals, a small picture, and a save for visitors), takes in the others' news as a
 * `regionUpdate` command in its own sim, and pays into the region project. The city itself stays
 * single player: it runs at its own speed on its owner's machine.
 */
import type { Command, CommandResult } from '../sim/commands';
import type { RaidVerdict, RegionGift, RegionReport, RegionUpdate } from '../sim/systems/region';
import type { SaveFile } from '../sim/save';
import { DEAL_RESOURCES, type DealDirection, type DealResource } from '../data/region';
import {
  FAIR,
  PROTOCOL_VERSION,
  REGION_PROJECT,
  makeSecret,
  type FriendsClientMsg,
  type FriendsWelcome,
} from '../../relay/protocol';
import type {
  LiveRecord,
  OpOutcome,
  RegionAtomMark,
  RegionClientMsg,
  RegionOp,
  RegionRoomMsg,
  RegionView,
  RegionWinter,
} from '../../relay/region';
import { whenBack, type Link } from './link';
import { RegionLine } from './streetLine';
import type { RegionWarRules, UnitKind } from '../data/war';
import type { SabotageTarget } from '../data/intel';
import type { Branch, TierKey } from '../data/research';
import type { AtomReport, RegionAtom } from '../data/atom';
import type { MatchSettings } from '../data/match';
import { decodeBattle, decodeSnapshot, encodeBattle, encodeSnapshot } from './snapshot';
import { inputOfRecord } from './liveRecord';
import type { BattleInput } from '../sim/battle/types';
import { battleHasSuper } from '../sim/systems/regionOps';
import { formatInt } from '../sim/dmath';
import { partedWords } from '../client/regionWords';

/** What a region link needs from the city: its own commands and queries, and a save. */
export interface CityPort {
  command(cmd: Command): Promise<CommandResult>;
  report(): Promise<RegionReport>;
  save(): Promise<SaveFile>;
  cityName(): string;
  /** Its gifts to the great work the region hasn't answered for (none from a port that doesn't say). */
  gifts?(): Promise<RegionGift[]>;
  /** A small picture of the city (a data URL), or null. */
  thumb?(): string | null;
  /**
   * A battle another city of the region fought against this one (M35): `late` when it was kept while
   * this city was away. `taken`: the city has it, saved (the region then forgets it); `later`: not
   * now (it's offered again); `refused`: never (unreadable, or not from a city of the region).
   */
  battle?(input: BattleInput, meta: BattleMeta): Promise<BattleAnswer>;
  /**
   * An operation another city of the region made against this one (M37), as the region decided it:
   * `taken` (or `refused`, never to be taken) and the region forgets it; `later`: offered again.
   */
  op?(o: OpOn): Promise<BattleAnswer>;
}

/** An operation against this city, as the region passes it on (M37). */
export interface OpOn {
  from: number;
  id: string;
  op: RegionOp;
  outcome: OpOutcome;
  target?: SabotageTarget;
  late: boolean;
}

/** An operation this city sends the region (M37). */
export interface OpOut {
  to: number;
  id: string;
  op: RegionOp;
  target?: SabotageTarget;
  branch?: Branch;
}

/** What the region answered about an operation: kept (its outcome), turned away, or no word. */
export type OpSent =
  | { kept: true; outcome: OpOutcome; stole?: TierKey }
  | { kept: false; reason: string; later?: number }
  | null;

export type BattleAnswer = 'taken' | 'later' | 'refused';

/** Where a battle came from: the sending city's place, its id, kept while away; `away` (M36): the
 * player wasn't here when it came, so it does half the damage. */
export interface BattleMeta {
  from: number;
  id: string;
  late: boolean;
  away?: boolean;
  /** It brings a superweapon, and the region counted it so (M37). */
  super?: boolean;
}

/**
 * Whether the region would let the city in `slot` raid city `c` now (M36), as the room decides it:
 * not a neutral city, not a newcomer that hasn't raided it lately, not one raided out for the day.
 */
export function raidVerdict(
  view: RegionView,
  slot: number,
  c: RegionView['cities'][number],
  /** A war between the two is open (M39): the newcomer shield doesn't stand between cities at war. */
  atWar = false,
): RaidVerdict {
  const me = view.cities.find((x) => x.slot === slot);
  if (c.report?.shield === 'neutral') return 'neutral';
  if (c.report?.shield === 'new' && !atWar && !(me?.raidedBy ?? []).includes(c.slot)) return 'new';
  if (c.raidsLeft === 0) return 'spent';
  if (view.kind === 'p2p' && !c.online) return 'absent';
  return 'open';
}

/** What the room answered about a battle sent: kept, turned away (perhaps to fight again), or no word. */
export type BattleSent =
  | { kept: true }
  /** `again`: fight it again (at half strength); `later`: ask again after this many ms. */
  | { kept: false; reason: string; again: boolean; later?: number }
  | null;

/**
 * A city's race as it reaches the city in `slot` (M40, call 16): the report's, with the plume cut down
 * to the entry for this city (`friendFallout` takes the cumulative total from it). The others'
 * entries are not this city's business and are not passed on.
 */
export function atomFor(atom: AtomReport, slot: number): RegionAtom {
  const { plume, ...rest } = atom;
  const mine = plume?.find((p) => p.slot === slot);
  return { ...rest, ...(mine ? { plume: mine.total } : {}) };
}

/**
 * What a city offers the one in `slot`, from its report: what its deals with the others leave, and never less
 * than it sent that city last hour. So a deal doesn't eat into the offer it was signed for, no friend is
 * offered what another has already, and what the buyer gets is what the seller sends when that is less than
 * was agreed. What the city needs is worked out the same way; sent too much, it takes a share from each.
 */
export function offersTo(r: RegionReport, slot: number): RegionReport['offers'] {
  const went = (res: DealResource, dir: DealDirection, mine: boolean) =>
    (r.went ?? []).reduce(
      (n, d) => (d.resource === res && d.direction === dir && (d.slot === slot) === mine ? n + d.amount : n),
      0,
    );
  const out: RegionReport['offers'] = { buy: { ...r.offers.buy }, sell: { ...r.offers.sell } };
  for (const res of DEAL_RESOURCES) {
    out.sell[res] = Math.max(went(res, 'sell', true), r.offers.sell[res] - went(res, 'sell', false));
    const need = r.offers.buy[res];
    const got = went(res, 'buy', true);
    const all = got + went(res, 'buy', false);
    out.buy[res] = Math.max(all > need ? Math.floor((got * need) / all) : got, need - (all - got));
  }
  return out;
}

/** The region's news as this city's `regionUpdate` (pure: tested on its own). */
export function regionUpdateFor(
  view: RegionView,
  slot: number,
  /** The places of the cities this one has an open war with (M39). */
  atWar: ReadonlySet<number> = new Set(),
): RegionUpdate {
  const others = view.cities.filter((c) => c.slot !== slot && c.report);
  const p = view.project;
  const mine = p.by[slot] ?? 0;
  // What this city said it needs: a deal a friend signed to sell it something brings, and costs, no more. (Only
  // the friend can end that deal, and one who is away for weeks would go on being paid for what it once needed.)
  const me = view.cities.find((c) => c.slot === slot)?.report;
  const need = (from: number, res: DealResource) => (me ? offersTo(me, from).buy[res] : Infinity);
  return {
    endDeals: true,
    cities: others.map((c) => ({
      slot: c.slot,
      name: c.name,
      mayor: c.mayor,
      color: c.color,
      population: c.report!.population,
      kind: c.report!.kind,
      offers: offersTo(c.report!, slot),
      workers: c.report!.workers,
      jobs: c.report!.jobs,
      shoppers: c.report!.shoppers,
      online: c.online,
      // War (M36): whether the region would let this city raid it now, as the region decides.
      ...(view.rules?.war ? { raid: raidVerdict(view, slot, c, atWar.has(c.slot)) } : {}),
      // War (M37): a coast to sail to, its research tiers and its counter-intelligence.
      ...(view.rules?.war && c.report!.coast ? { coast: true as const } : {}),
      ...(view.rules?.war && c.report!.tiers ? { tiers: [...c.report!.tiers] } : {}),
      ...(view.rules?.war && c.report!.counter !== undefined ? { counter: c.report!.counter } : {}),
      // War (M39): what this city says it pays this one as its vassal.
      ...(view.rules?.war && c.report!.dues?.slot === slot ? { dues: c.report!.dues.amount } : {}),
      // The atom bomb (M40): its race, with the plume cut to what its air sends this way.
      ...(view.rules?.war && c.report!.atom ? { atom: atomFor(c.report!.atom, slot) } : {}),
    })),
    // The others' deals with this city, from this city's side. Where the one that signed does the sending
    // (power and water sold, garbage taken off its hands), what came is what it says it sent.
    contracts: others.flatMap((c) =>
      c
        .report!.deals.filter((d) => d.slot === slot)
        .map((d) => {
          const sends = (d.resource === 'garbage') === (d.direction === 'buy');
          const sent = c.report!.went?.find(
            (w) => w.own && w.slot === slot && w.resource === d.resource && w.direction === d.direction,
          );
          return {
            slot: c.slot,
            resource: d.resource,
            direction: d.direction === 'buy' ? ('sell' as const) : ('buy' as const),
            amount: Math.min(
              d.amount,
              sends && sent ? sent.amount : Infinity,
              d.direction === 'sell' ? need(c.slot, d.resource) : Infinity,
            ),
          };
        }),
    ),
    project: {
      total: p.total,
      goal: p.goal,
      funded: p.funded,
      host: p.host === slot,
      built: p.built,
      power: p.built ? Math.round((p.power * mine) / p.goal) : 0,
    },
    // War (M34): what the region's host allows (an older region sends none: peace).
    ...(view.rules?.war ? { rules: { ...view.rules } } : {}),
  };
}

/**
 * The cap the region's fair clock puts on this city's war clock (M37, design call 15): the hours the
 * region has seen it play at 1×, and a bank of two game days; none where war is off or before the
 * region has heard the city's clock.
 */
export function fairCap(view: RegionView, slot: number): number | null {
  if (!view.rules?.war) return null;
  const fair = view.cities.find((c) => c.slot === slot)?.fair;
  return fair === undefined ? null : Math.floor(fair) + FAIR.bank;
}

/**
 * What takes the region's live-battle messages (M39, `src/client/liveBattles.ts`): every one of the
 * room's `bcall`, `bliveoff`, `bstart`, `ballow`, `bend`, `blivenow`, `breplaydata` and `bhelpoff`, and the
 * moment the link is in the region (again), when a battle in progress is taken up afresh.
 */
export interface LiveSink {
  message(m: RegionRoomMsg): void;
  welcome(): void;
}

/**
 * What takes the region's word on the atom bomb (M40, `docs/plans/M40-design.md` calls 16 and 17;
 * `src/client/atomRegion.ts`): the room's `atoms` (the permanent record, in full), `winters` (this
 * city's, in full: each id is applied once, a late one on return) and `atomFirst` (this city finished
 * the bomb before any other), and the lists and the mark in the welcome.
 */
export interface AtomSink {
  message(m: RegionRoomMsg): void;
  welcome(info: { atoms?: RegionAtomMark[]; winters?: RegionWinter[] }): void;
  /**
   * The region's news was taken into the city (step 10): a friend's cloud over the border is in it,
   * for the sink to hand to the sim (`friendFallout`). Never throws; waited for.
   */
  update?(update: RegionUpdate): Promise<void> | void;
}

/**
 * What takes the region's messages about wars and treaties between friends (M39,
 * `src/client/friendsWar.ts`): the room's `war`, `wrefused`, `tprop`, `tsign`, `trefused`, `pacts` and
 * `history`, what the room says about them on joining (`welcome`), and the moment the region's view of
 * the cities changes (`viewChanged`: a friend that wasn't a neighbour yet may be one now).
 */
export interface FriendsSink {
  message(m: RegionRoomMsg): void;
  welcome(info: FriendsWelcome | undefined): void;
  viewChanged(): void;
}

/** The id the room knows a battle by: its own id, cut down to what the room keeps. */
export function roomBattleId(id: string): string {
  return (
    String(id)
      .replace(/[^\w-]/g, '')
      .slice(0, 40) || 'battle'
  );
}

/**
 * A quick match (M43): who takes the room's word on it. The city stands alone (no news from the
 * others goes into its sim); its reports carry what the page adds (the round, Race's tick, the last
 * report's hash), and the room's score lines, emotes and chat go here.
 */
export interface MatchSink {
  /** The region's view changed (it carries the match). */
  view(view: RegionView): void;
  /** The connection to the match went, or is back. */
  linkChanged?(): void;
  /** A message of the match's: taken here. */
  message(m: RegionRoomMsg): boolean;
  /** The city's report, with what the page adds. */
  extend(r: RegionReport): Promise<RegionReport> | RegionReport;
}

export interface RegionLinkOptions {
  mayor: string;
  color: number;
  create?: { name: string; rules?: RegionWarRules; match?: MatchSettings };
  rejoin?: { slot: number; secret: string };
  /** How often to report (ms) and to keep a save for visitors. */
  reportEvery?: number;
  saveEvery?: number;
  /** How often to send the city's picture with a report (ms; two minutes unless said). */
  thumbEvery?: number;
  /**
   * Stop reconnecting after this many tries in a row that couldn't reach the region (F10): a region in
   * its host's browser is gone while the host isn't playing.
   */
  giveUpAfter?: number;
  /**
   * The region's fair clock caps the city's war clock (M37): on unless a test that fast-forwards its
   * cities far past the region's 1× pace turns it off.
   */
  fairClock?: boolean;
}

export class RegionLink {
  state: 'connecting' | 'in' | 'reconnecting' | 'closed' = 'connecting';
  slot = 0;
  secret = '';
  view: RegionView | null = null;
  error: string | null = null;
  /** The region shut for good (its host's browser left it, F10): the city's place there is gone. */
  gone = false;
  /** No region has this code (any more): a city bound to it should let it go (M37). */
  missing = false;
  private link: Link | null = null;
  /** The city has a new place in this region, and its sim hasn't been told yet. */
  private fresh = false;
  private misses = 0;
  private timers: ReturnType<typeof setInterval>[] = [];
  private started: { resolve: () => void; reject: (e: Error) => void } | null = null;
  private retry = 0;
  private lastSave = 0;
  private lastThumb = 0;
  onChange: (() => void) | null = null;
  onNotice: ((text: string) => void) | null = null;
  /** Live battles with friends (M39): who takes the room's messages about them. */
  live: LiveSink | null = null;
  /** Wars and treaties with friends (M39): who takes the room's messages about them. */
  friends: FriendsSink | null = null;
  /** The atom bomb (M40): who takes the room's word on the race, the winters and the first finisher. */
  atom: AtomSink | null = null;
  /** The region's replays (M39 step 7): sees every message first, and takes the records it asked for. */
  replays: { message(m: RegionRoomMsg): boolean } | null = null;
  /** A quick match (M43): see `MatchSink`. */
  match: MatchSink | null = null;
  /** Whoever is looking round this city, down in its street with its player (Step Inside). */
  readonly street = new RegionLine((m) => this.send(m as RegionClientMsg));
  /**
   * The room's words about wars and treaties that came while a welcome was still being taken (the view
   * and the first report take a moment): they wait for it, because the welcome sets the lists they change.
   */
  private friendsHeld: RegionRoomMsg[] | null = null;
  /** The places of the cities this one has an open war with (M39): set by `friends`, read when the region's news is taken. */
  atWar: ReadonlySet<number> = new Set();
  /** The region keeps a battle this city sent (M35), and another city's force is on its way here. */
  onBattleKept: ((id: string) => void) | null = null;
  /** The region turned a battle away (M36: its target has taken the day's raids). */
  onBattleRefused: ((id: string, reason: string) => void) | null = null;
  onIncoming:
    ((m: { from: number; units: number; hours: number; super?: UnitKind; gate?: boolean }) => void) | null =
    null;
  /** Operations against this city taken already and acknowledged, by `sender:id` (M37). */
  private opsDone = new Set<string>();
  private opsTaking = new Set<string>();
  /** Operations the city couldn't take yet (M40: an atom bomb already in the air): tried again with each report. */
  private opsWaiting = new Map<string, OpOn>();
  /** Operations sent, waiting for the region's answer, by id (M37). */
  private opWaits = new Map<string, (a: OpSent) => void>();
  /** The war-clock cap last given the city (M37): undefined until the region first says. */
  private cap: number | null | undefined = undefined;
  /**
   * Battles coming in, in parts, and those taken already (M35); all by `sender:id` (M36: two
   * cities' battles may share an id).
   */
  private battlesIn = new Map<string, (string | null)[]>();
  private battlesTaken = new Set<string>();
  /** Taken and acknowledged: offered again (the word was lost), they're acknowledged again. */
  private battlesDone = new Set<string>();
  /** Battles the city couldn't take yet (one was on already): tried again with each report. */
  private battlesWaiting = new Map<
    string,
    { id: string; input: BattleInput; from: number; late: boolean; away?: boolean; super?: boolean }
  >();
  /** Whether this region says how much of a gift it counted; an older one doesn't. */
  private answersGifts = false;
  /** Gifts waiting for the region's word, by id: told what was counted, or null if the wait is over. */
  private giftWaits = new Map<string, (counted: number | null) => void>();
  sent = { messages: 0, bytes: 0 };
  /** What the room sent this page (M43: a match's network budget). */
  received = { messages: 0, bytes: 0 };

  constructor(
    private readonly city: CityPort,
    private readonly connect: () => Promise<Link>,
    private readonly opts: RegionLinkOptions,
  ) {
    if (opts.rejoin) {
      this.slot = opts.rejoin.slot;
      this.secret = opts.rejoin.secret;
    }
  }

  start(): Promise<void> {
    const p = new Promise<void>((resolve, reject) => (this.started = { resolve, reject }));
    void this.open();
    this.unlisten = whenBack(() => this.wake());
    // (A report the city couldn't make is left out: the next one is due soon enough.)
    this.timers.push(
      setInterval(() => void this.reportNow().catch(() => undefined), this.opts.reportEvery ?? 30_000),
    );
    return p;
  }

  /** A live battle's message to the region (M39): dropped while the link is down (the page asks again on its return). */
  sendLive(m: RegionClientMsg): void {
    if (this.state === 'in') this.send(m);
  }

  /** A quick match's word to the room (M43): dropped while the link is down. Whether it went. */
  sendMatch(
    m: Extract<RegionClientMsg, { t: 'mready' | 'mset' | 'mstart' | 'mnext' | 'mleave' | 'emote' | 'mchat' }>,
  ): boolean {
    if (this.state !== 'in' || !this.link) return false;
    this.send(m);
    return true;
  }

  /** A word about a war or a treaty to the region (M39): dropped while the link is down. Whether it went. */
  sendFriends(m: FriendsClientMsg): boolean {
    if (this.state !== 'in' || !this.link) return false;
    this.send(m);
    return true;
  }

  /** The region's latest news into this city's sim again: something this page knows has changed what it says (a war opened). */
  refresh(): void {
    if (this.view && this.state === 'in') void this.take(this.view);
  }

  private send(m: RegionClientMsg): void {
    if (!this.link) return;
    const t = JSON.stringify(m);
    this.sent.messages++;
    this.sent.bytes += t.length;
    this.link.send(t);
  }

  private async open(): Promise<void> {
    try {
      const link = await this.connect();
      if (this.state === 'closed') return link.close();
      this.link = link;
      link.onmessage = (t) => {
        if (t === 'pong') return;
        this.received.messages++;
        this.received.bytes += t.length;
        try {
          void this.receive(JSON.parse(t) as RegionRoomMsg);
        } catch {
          /* not for us */
        }
      };
      link.onclose = () => this.dropped();
      this.send({
        t: 'rhello',
        v: PROTOCOL_VERSION,
        mayor: this.opts.mayor,
        color: this.opts.color,
        city: this.city.cityName(),
        for: this.what,
        ...(this.opts.create && !this.slot ? { create: this.opts.create } : {}),
        ...(this.slot ? { rejoin: { slot: this.slot, secret: this.secret } } : {}),
      });
    } catch (err) {
      if (this.opts.giveUpAfter && ++this.misses >= this.opts.giveUpAfter)
        return this.fail(
          this.match
            ? 'The match isn’t there any more: it ran in its host’s browser, and they’ve gone.'
            : 'The region isn’t open: it runs in its host’s browser while they play. Your city keeps its neighbours as they last were.',
        );
      if (this.slot) return this.dropped();
      this.fail(`Couldn't reach the ${this.what} (${err instanceof Error ? err.message : String(err)})`);
    }
  }

  private dropped(): void {
    this.link = null;
    this.street.dropped();
    if (this.state === 'closed') return;
    if (!this.slot) return this.fail('The connection closed');
    if (this.state !== 'reconnecting') this.onNotice?.(`Reconnecting to the ${this.what}…`);
    this.state = 'reconnecting';
    this.match?.linkChanged?.();
    this.onChange?.();
    clearTimeout(this.tryAgain ?? undefined);
    this.tryAgain = setTimeout(
      () => {
        this.tryAgain = null;
        if (this.state === 'reconnecting') void this.open();
      },
      Math.min(15_000, 500 * 2 ** this.retry++),
    );
  }

  /** The next try to get back into the region, while one is waited for. */
  private tryAgain: ReturnType<typeof setTimeout> | null = null;
  private unlisten: (() => void) | null = null;
  /** The player is back on the page, or on a network: the next try is made now (as `RoomSession.wake`). */
  private wake(): void {
    if (this.state !== 'reconnecting' || !this.tryAgain) return;
    clearTimeout(this.tryAgain);
    this.tryAgain = null;
    this.retry = 0;
    void this.open();
  }

  private fail(text: string): void {
    if (this.state === 'closed') return;
    this.state = 'closed';
    this.error = text;
    this.started?.reject(new Error(text));
    this.started = null;
    this.unlisten?.();
    for (const t of this.timers) clearInterval(t);
    this.timers = [];
    for (const w of [...this.giftWaits.values()]) w(null);
    this.onChange?.();
  }

  private async receive(m: RegionRoomMsg): Promise<void> {
    // (Left: what was still on its way is nobody's.)
    if (this.state === 'closed') return;
    if (this.replays?.message(m)) return;
    if (this.match?.message(m)) return;
    if (this.street.take(m)) return;
    switch (m.t) {
      case 'rwelcome':
        if (m.region.match && !this.match) {
          // A quick match's code typed as a region's, let in by a relay from before `for`: out of its
          // lobby again at once, or nobody there could start.
          this.send({ t: 'mleave' });
          this.missing = true;
          this.fail(
            'That code is a quick match’s, not a region’s: join it from the main menu, under Multiplayer, Quick match',
          );
          this.link?.close();
          return;
        }
        // (Not the place it held before, if it had one: the friends its city knows are another region's.)
        if (m.slot !== this.slot || m.secret !== this.secret) this.fresh = true;
        this.slot = m.slot;
        this.secret = m.secret;
        this.retry = 0;
        this.misses = 0;
        if (this.state === 'reconnecting') this.onNotice?.(`Back in the ${this.what}`);
        this.state = 'in';
        this.answersGifts = m.gifts === true;
        this.match?.linkChanged?.();
        // The bomb's record and the winters in the welcome are the room's word as of the welcome, and the
        // room says them whole again whenever they change (`atoms`, `winters`), which it does when the report
        // below tells it a bomb fell, while this handler is still waiting for the city's save. So the welcome's
        // copy is taken first, before anything is awaited, in the order the room sent it: a later `atoms` or
        // `winters` then replaces it, and the older copy can never be put back over the newer one (M40).
        this.atom?.welcome({
          ...(m.atoms ? { atoms: m.atoms } : {}),
          ...(m.winters ? { winters: m.winters } : {}),
        });
        {
          // (A treaty or proposal the room sends right after the welcome, or an event of the history,
          // is handled after the welcome has set what it changes; one from a link since lost is dropped.)
          const held: RegionRoomMsg[] = (this.friendsHeld = []);
          try {
            await this.take(this.newer(m.region));
            await this.sendGifts();
            // (The city's figures may come later; it is in the region now.)
            await this.reportNow(true).catch(() => undefined);
            this.started?.resolve();
            this.started = null;
            this.live?.welcome();
            this.friends?.welcome(m.friends);
          } finally {
            if (this.friendsHeld === held) {
              this.friendsHeld = null;
              for (const w of held) this.friends?.message(w);
            }
          }
        }
        return;
      case 'region':
        await this.take(this.newer(m.region));
        return;
      case 'gave':
        await this.giftAnswered(m.id, m.counted);
        return;
      case 'notice':
        this.onNotice?.(m.text);
        return;
      case 'error':
        if (m.code === 'closed') this.gone = true;
        // No region by that code (it expired): a city bound to it is in it no more (M37).
        if (m.code === 'no-region') this.missing = true;
        this.fail(m.text);
        this.link?.close();
        return;
      case 'citysave':
        return;
      case 'battle': {
        // A battle fought against this city (M35): once whole, the city's own sim re-runs it.
        const key = `${m.from}:${m.id}`;
        let list = this.battlesIn.get(key);
        if (!list || list.length !== m.parts)
          this.battlesIn.set(key, (list = new Array<string | null>(m.parts).fill(null)));
        list[m.part] = m.data;
        if (list.some((x) => x === null)) return;
        this.battlesIn.delete(key);
        if (this.battlesDone.has(key)) return this.send({ t: 'battleSeen', id: m.id, from: m.from });
        if (this.battlesTaken.has(key)) return;
        let input: BattleInput;
        try {
          // A live battle this city's player wasn't here to see the end of (M39): the room's record,
          // the input and the orders stamped in it; the city takes it as any late battle.
          input = m.live
            ? inputOfRecord(JSON.parse((list as string[]).join('')) as LiveRecord)
            : decodeBattle(list as string[]);
        } catch {
          // Unreadable: it never will be, so the region needn't keep offering it.
          this.send({ t: 'battleSeen', id: m.id, from: m.from });
          return;
        }
        await this.takeBattle({
          id: m.id,
          input,
          from: m.from,
          late: m.late,
          ...(m.away ? { away: true } : {}),
          ...(m.super ? { super: true } : {}),
        });
        return;
      }
      case 'opKept':
        this.opAnswered(m.id, {
          kept: true,
          outcome: m.outcome,
          ...(m.stole ? { stole: m.stole } : {}),
        });
        return;
      case 'opRefused':
        this.opAnswered(m.id, {
          kept: false,
          reason: m.reason,
          ...(typeof m.later === 'number' ? { later: m.later } : {}),
        });
        return;
      case 'opOn':
        return this.takeOp({
          from: m.from,
          id: m.id,
          op: m.op,
          outcome: m.outcome,
          ...(m.target ? { target: m.target } : {}),
          late: m.late,
        });
      case 'battleKept':
        this.answered(m.id, { kept: true });
        this.onBattleKept?.(m.id);
        return;
      case 'battleRefused':
        this.answered(m.id, {
          kept: false,
          reason: m.reason,
          again: m.again === true,
          ...(typeof m.later === 'number' ? { later: m.later } : {}),
        });
        this.onBattleRefused?.(m.id, m.reason);
        return;
      case 'war':
      case 'wrefused':
      case 'tprop':
      case 'tsign':
      case 'trefused':
      case 'pacts':
      case 'history':
        if (this.friendsHeld) this.friendsHeld.push(m);
        else this.friends?.message(m);
        return;
      case 'atoms':
      case 'winters':
      case 'atomFirst':
        this.atom?.message(m);
        return;
      case 'bcall':
      case 'bliveoff':
      case 'bstart':
      case 'ballow':
      case 'bend':
      case 'blivenow':
      case 'breplaydata':
      case 'breplaygone':
      case 'bhelpoff':
        this.live?.message(m);
        return;
      case 'incoming':
        this.onIncoming?.({
          from: m.from,
          units: m.units,
          hours: m.hours,
          ...(m.super ? { super: m.super } : {}),
          ...(m.gate ? { gate: true } : {}),
        });
        return;
    }
  }

  /**
   * An operation against this city (M37): its own sim takes it once; then the region can forget it.
   * Offered again (the word was lost), it's only acknowledged.
   */
  private async takeOp(o: OpOn): Promise<void> {
    const key = `${o.from}:${o.id}`;
    if (this.opsDone.has(key)) return this.send({ t: 'opSeen', id: o.id, from: o.from });
    if (this.opsTaking.has(key)) return;
    this.opsTaking.add(key);
    try {
      const answer = (await this.city.op?.(o)) ?? 'later';
      if (answer === 'later') {
        this.opsWaiting.set(key, o);
        return;
      }
      this.opsWaiting.delete(key);
      this.opsDone.add(key);
      this.send({ t: 'opSeen', id: o.id, from: o.from });
    } finally {
      this.opsTaking.delete(key);
    }
  }

  /**
   * Put an operation to the region (M37): its spy's verdict, or the blackout tower's. The promise is
   * the region's answer, or null when none came within `wait` ms (the link is down: ask again later
   * with the same id, and the region gives the same answer).
   */
  sendOp(op: OpOut, wait = 30_000): Promise<OpSent> {
    const answer = new Promise<OpSent>((resolve) => {
      const timer = setTimeout(() => {
        if (this.opWaits.get(op.id) === settle) this.opWaits.delete(op.id);
        resolve(null);
      }, wait);
      const settle = (a: OpSent) => {
        clearTimeout(timer);
        resolve(a);
      };
      this.opWaits.get(op.id)?.(null);
      this.opWaits.set(op.id, settle);
    });
    if (!this.link) this.opAnswered(op.id, null);
    else
      this.send({
        t: 'op',
        to: op.to,
        id: op.id,
        op: op.op,
        ...(op.target ? { target: op.target } : {}),
        ...(op.branch ? { branch: op.branch } : {}),
      });
    return answer;
  }

  private opAnswered(id: string, a: OpSent): void {
    const w = this.opWaits.get(id);
    if (!w) return;
    this.opWaits.delete(id);
    w(a);
  }

  /** Hand a whole battle to the city; once it has it, the region can forget it. */
  private async takeBattle(b: {
    id: string;
    input: BattleInput;
    from: number;
    late: boolean;
    away?: boolean;
    super?: boolean;
  }): Promise<void> {
    const key = `${b.from}:${b.id}`;
    if (this.battlesTaken.has(key)) return;
    this.battlesTaken.add(key);
    this.battlesWaiting.delete(key);
    const answer =
      (await this.city.battle?.(b.input, {
        from: b.from,
        id: b.id,
        late: b.late,
        ...(b.away ? { away: true } : {}),
        ...(b.super ? { super: true } : {}),
      })) ?? 'later';
    if (answer !== 'later') {
      this.battlesDone.add(key);
      this.send({ t: 'battleSeen', id: b.id, from: b.from });
    } else {
      this.battlesTaken.delete(key);
      this.battlesWaiting.set(key, b);
    }
  }

  /**
   * A force of this city's has set off against another city of the region (M35): it's told, with
   * the superweapon it brings and whether it comes through the express gate (M37).
   */
  forceOut(to: number, units: number, hours: number, extra: { super?: UnitKind; gate?: boolean } = {}): void {
    this.send({
      t: 'forceOut',
      to,
      units,
      hours,
      ...(extra.super ? { super: extra.super } : {}),
      ...(extra.gate ? { gate: true as const } : {}),
    });
  }

  /** The id the room knows a battle by. */
  static battleId(input: BattleInput): string {
    return roomBattleId(input.id);
  }

  /**
   * Send a battle fought against another city of the region (M35), to keep until it's seen; `away`
   * (M36): fought at half strength, as against a player who isn't here. The promise is the room's
   * answer, or null when none came within `wait` ms (the link is down: send it again later).
   */
  sendBattle(to: number, input: BattleInput, away = false, wait = 30_000): Promise<BattleSent> {
    const id = RegionLink.battleId(input);
    const parts = encodeBattle(input);
    // A battle bringing a superweapon says so (M37): the region counts it, and the target's sim
    // takes nothing from one it didn't.
    const sup = battleHasSuper(input);
    const answer = new Promise<BattleSent>((resolve) => {
      const timer = setTimeout(() => {
        if (this.battleWaits.get(id) === settle) this.battleWaits.delete(id);
        resolve(null);
      }, wait);
      const settle = (a: BattleSent) => {
        clearTimeout(timer);
        resolve(a);
      };
      this.battleWaits.get(id)?.(null);
      this.battleWaits.set(id, settle);
    });
    if (!this.link) this.answered(id, null);
    else
      parts.forEach((data, part) =>
        this.send({
          t: 'battle',
          to,
          id,
          part,
          parts: parts.length,
          data,
          ...(away ? { away: true } : {}),
          ...(sup ? { super: true as const } : {}),
        }),
      );
    return answer;
  }

  private battleWaits = new Map<string, (a: BattleSent) => void>();

  private answered(id: string, a: BattleSent): void {
    const w = this.battleWaits.get(id);
    if (!w) return;
    this.battleWaits.delete(id);
    w(a);
  }

  /** The latest save the region keeps of a city in it (M35: battles fought there are fought in it). */
  fetchSave(slot: number): Promise<SaveFile> {
    return fetchCitySave(this.connect, slot, this.opts.mayor);
  }

  /** Each city's newest report this page has had, and when it was made (this page's clock, ms). */
  private newest = new Map<number, { at: number; report: RegionReport | null; fair?: number }>();

  /**
   * An online region sleeps between reports and wakes with its last record, minutes old: whoever speaks
   * first is told of the others as they were then. What this page has heard since stands (their power for
   * sale went and came back every quarter minute, and with it the lights of whoever bought it).
   */
  private newer(view: RegionView): RegionView {
    // (A match's figures are its own: `MatchSink`.)
    if (this.match) return view;
    // (The clock on the wall: a laptop's other one stands still while its lid is shut.)
    const now = Date.now();
    return {
      ...view,
      cities: view.cities.map((c) => {
        if (c.toldFor === undefined) return c;
        const at = now - c.toldFor;
        const had = this.newest.get(c.slot);
        // (Give or take what the line takes.)
        if (had && had.report && at < had.at - 5_000)
          return { ...c, report: had.report, ...(had.fair !== undefined ? { fair: had.fair } : {}) };
        this.newest.set(c.slot, { at, report: c.report, ...(c.fair !== undefined ? { fair: c.fair } : {}) });
        return c;
      }),
    };
  }

  /** The region's news into this city's sim. */
  private async take(view: RegionView): Promise<void> {
    this.view = view;
    // A quick match's city stands alone (M43): the others are rivals, not neighbours it trades with.
    if (this.match) {
      this.match.view(view);
      this.onChange?.();
      return;
    }
    if (this.slot) {
      const news = {
        ...regionUpdateFor(view, this.slot, this.atWar),
        ...(this.fresh ? { fresh: true as const } : {}),
      };
      this.fresh = false;
      const update = this.city.command({ type: 'regionUpdate', update: news });
      // The fair clock (M37): the city's war clock may run this far, told again once it moves by an
      // hour or more (or comes off, where war is off). The first word on a link is always told: a cap
      // the city saved from before (war turned off meanwhile) mustn't hold it for good.
      const cap = this.opts.fairClock === false ? null : fairCap(view, this.slot);
      const moved =
        this.cap === undefined ||
        (cap === null ? this.cap !== null : this.cap === null || cap - this.cap >= 1 || cap < this.cap);
      if (moved) {
        this.cap = cap;
        void this.city.command({ type: 'warClock', cap });
      }
      const r = await update;
      const parted = r.ok ? (r.info?.parted as string[] | undefined) : undefined;
      if (parted) this.onNotice?.(partedWords(parted));
      // A friend's cloud over the border (M40): now that the city knows the friend, its sim takes it in.
      await this.atom?.update?.(news);
      // A friend that wasn't a neighbour yet may be one now: what the region said of it is applied.
      this.friends?.viewChanged();
    }
    this.onChange?.();
  }

  /** Tell the region how this city stands (and, now and then, its picture and a save for visitors). */
  async reportNow(force = false, last = false): Promise<void> {
    if (this.state !== 'in' || !this.link) return;
    if (!last) for (const b of [...this.battlesWaiting.values()]) await this.takeBattle(b);
    if (!last) for (const o of [...this.opsWaiting.values()]) await this.takeOp(o);
    // A gift with no answer yet (its message, or the word on it, never came): asked about again.
    if (!last && !force) await this.sendGifts();
    const now = performance.now();
    const raw = await this.city.report();
    const report = this.match ? await this.match.extend(raw) : raw;
    // Leaving, the save goes first and no picture is drawn (a slow device could take seconds over
    // it, and the page is going): the region keeps the last one.
    const thumb =
      !last && (force || now - this.lastThumb > (this.opts.thumbEvery ?? 120_000))
        ? this.city.thumb?.()
        : null;
    if (thumb) this.lastThumb = now;
    this.send({ t: 'report', city: this.city.cityName(), report, ...(thumb ? { thumb } : {}) });
    if (force || now - this.lastSave > (this.opts.saveEvery ?? 300_000)) {
      this.lastSave = now;
      const save = await this.city.save();
      let parts: string[];
      try {
        parts = encodeSnapshot({ save, history: [], seq: -1, eventHash: 0 }, `${this.slot}`).parts;
      } catch {
        // Too big to keep for visitors (F8): the region still has the numbers and the picture.
        return;
      }
      const id = `${this.slot}-${Math.round(now)}`;
      parts.forEach((data, part) =>
        this.send({
          t: 'save',
          id,
          part,
          parts: parts.length,
          data,
          ...(last ? { last: true as const } : {}),
        }),
      );
    }
  }

  /** Set the region's war rules (M34): only its host's are taken. */
  setRules(rules: RegionWarRules): void {
    this.send({ t: 'rrules', rules });
  }

  /** Is this city the region's host (it made the region and sets its rules, M34)? */
  get isHost(): boolean {
    return !!this.slot && (this.view?.host ?? 1) === this.slot;
  }

  /** What the player calls it: a quick match is a region underneath (M43), with its sink attached. */
  private get what(): 'match' | 'region' {
    return this.match ? 'match' : 'region';
  }

  /**
   * Pay into the region project. The city's sim takes the money and holds it as a gift until the region
   * says how much of it was counted: two cities' gifts may meet at the goal, and the line may drop with
   * one on its way. What wasn't counted comes back, once (`settleGift`). `cost` is what was counted, and
   * `info` says what came `back`, or that the gift is still `waiting` for the region's word.
   */
  async contribute(amount: number, wait = 8_000): Promise<CommandResult> {
    if (this.state !== 'in' || !this.link)
      return { ok: false, reason: 'Reconnecting to the region: try again in a moment' };
    // An older region counts what it's sent and never says (as every region did).
    if (!this.answersGifts) {
      const r = await this.city.command({ type: 'contributeProject', amount });
      if (r.ok && r.cost > 0) this.send({ t: 'contribute', amount: r.cost });
      return r;
    }
    const id = `${this.giftsFrom}${makeSecret().slice(0, 12)}`;
    const r = await this.city.command({ type: 'contributeProject', amount, gift: id });
    if (!r.ok || !(r.cost > 0)) return r;
    const answer = new Promise<number | null>((resolve) => {
      const timer = setTimeout(() => settle(null), wait);
      const settle = (counted: number | null) => {
        clearTimeout(timer);
        if (this.giftWaits.get(id) === settle) this.giftWaits.delete(id);
        resolve(counted);
      };
      this.giftWaits.set(id, settle);
    });
    // (Lost if the line went meanwhile: the city has it down as waiting, and it's sent again.)
    if (this.state === 'in') this.send({ t: 'contribute', amount: r.cost, id });
    const counted = await answer;
    if (counted === null) return { ok: true, cost: 0, info: { waiting: r.cost } };
    const back = r.cost - Math.min(counted, r.cost);
    if (counted > 0) return { ok: true, cost: counted, ...(back ? { info: { back } } : {}) };
    return {
      ok: false,
      reason: `${REGION_PROJECT.name} was paid for just before yours arrived: your $${formatInt(back)} is back`,
      info: { back },
    };
  }

  /** How this city's gifts to this region begin: its code and the city's place in it. */
  private get giftsFrom(): string {
    return `${this.view?.code ?? ''}.${this.slot}.`;
  }

  /**
   * Gifts the city holds that this region hasn't answered for: sent (again), and it answers the same
   * whether it had them or not. One held for another region the city has left is the city's again.
   */
  private async sendGifts(): Promise<void> {
    if (!this.answersGifts || !this.city.gifts) return;
    for (const g of await this.city.gifts()) {
      if (this.state !== 'in') return;
      if (g.id.startsWith(this.giftsFrom)) this.send({ t: 'contribute', amount: g.amount, id: g.id });
      else await this.city.command({ type: 'settleGift', gift: g.id, counted: 0 });
    }
  }

  private async giftAnswered(id: string, counted: number): Promise<void> {
    if (typeof id !== 'string' || typeof counted !== 'number') return;
    const r = await this.city.command({ type: 'settleGift', gift: id, counted });
    const waiting = this.giftWaits.get(id);
    const back = r.ok ? Number(r.info?.back ?? 0) : 0;
    if (waiting) waiting(counted);
    // The player was told it was on its way: now what came back of it.
    else if (back > 0)
      this.onNotice?.(`${REGION_PROJECT.name} needed no more: $${formatInt(back)} of your gift is back`);
    this.onChange?.();
  }

  /** The region's word on gifts still on their way, waited for a moment as the city leaves. */
  private giftsSettled(ms: number): Promise<void> {
    if (this.state !== 'in' || !this.giftWaits.size) return Promise.resolve();
    return new Promise((resolve) => {
      const over = performance.now() + ms;
      const look = () =>
        !this.giftWaits.size || this.state !== 'in' || performance.now() > over
          ? resolve()
          : void setTimeout(look, 20);
      look();
    });
  }

  /** Leave the region: the city's last report and save go first (resolves once they're sent). */
  leave(): Promise<void> {
    if (this.state === 'closed') return Promise.resolve();
    // The save sent as the player leaves is the one the region keeps (a raid while away is fought in it).
    return this.reportNow(true, true)
      .then(() => this.giftsSettled(3_000))
      .finally(() => this.forget());
  }

  /** Out of the region at once, with nothing more said (the page is done with it). */
  forget(): void {
    if (this.state === 'closed') return;
    this.state = 'closed';
    this.unlisten?.();
    for (const t of this.timers) clearInterval(t);
    this.timers = [];
    this.link?.close();
    this.link = null;
    for (const w of [...this.giftWaits.values()]) w(null);
    this.onChange?.();
  }

  /** For tests: the connection drops (it comes back by itself). */
  dropForTest(): void {
    const l = this.link;
    l?.close();
    this.dropped();
  }
}

/** A neighbour's latest city from the region, to look round read-only (M32). */
export function fetchCitySave(
  connect: () => Promise<Link>,
  slot: number,
  mayor: string,
  timeoutMs = 30_000,
): Promise<SaveFile> {
  return new Promise((resolve, reject) => {
    let link: Link | null = null;
    const parts: (string | null)[] = [];
    const timer = setTimeout(() => {
      link?.close();
      reject(new Error('The region didn’t send that city in time'));
    }, timeoutMs);
    const done = (err: Error | null, save?: SaveFile) => {
      clearTimeout(timer);
      link?.close();
      if (err) reject(err);
      else resolve(save!);
    };
    connect().then(
      (l) => {
        link = l;
        l.onmessage = (t) => {
          if (t === 'pong') return;
          const m = JSON.parse(t) as RegionRoomMsg;
          if (m.t === 'rwelcome') l.send(JSON.stringify({ t: 'visit', slot } satisfies RegionClientMsg));
          else if (m.t === 'error') done(new Error(m.text));
          else if (m.t === 'citysave' && m.slot === slot) {
            if (parts.length !== m.parts)
              parts.splice(0, parts.length, ...new Array<string | null>(m.parts).fill(null));
            parts[m.part] = m.data;
            if (parts.every((x) => x !== null)) done(null, decodeSnapshot(parts as string[]).save);
          }
        };
        l.onclose = () => done(new Error('The region closed the connection'));
        l.send(
          JSON.stringify({
            t: 'rhello',
            v: PROTOCOL_VERSION,
            mayor,
            color: 0,
            city: '',
            visitor: true,
          } satisfies RegionClientMsg),
        );
      },
      (err: unknown) => done(err instanceof Error ? err : new Error(String(err))),
    );
  });
}

/**
 * A region's view as a visitor sees it (M43: a quick match's settings, read before the player's city
 * is founded on its seed). Rejects with the room's reason (no region, a newer version needed).
 */
export function fetchRegionView(
  connect: () => Promise<Link>,
  mayor: string,
  timeoutMs = 20_000,
): Promise<RegionView> {
  return new Promise((resolve, reject) => {
    let link: Link | null = null;
    let over = false;
    const timer = setTimeout(() => done(new Error('The match didn’t answer in time')), timeoutMs);
    const done = (err: Error | null, view?: RegionView) => {
      if (over) return;
      over = true;
      clearTimeout(timer);
      link?.close();
      if (err) reject(err);
      else resolve(view!);
    };
    connect().then(
      (l) => {
        link = l;
        if (over) return l.close();
        l.onmessage = (t) => {
          if (t === 'pong') return;
          const m = JSON.parse(t) as RegionRoomMsg;
          if (m.t === 'rwelcome') done(null, m.region);
          else if (m.t === 'error') done(new Error(m.text));
        };
        l.onclose = () => done(new Error('The match closed the connection'));
        l.send(
          JSON.stringify({
            t: 'rhello',
            v: PROTOCOL_VERSION,
            mayor,
            color: 0,
            city: '',
            visitor: true,
            for: 'match',
          } satisfies RegionClientMsg),
        );
      },
      (err: unknown) => done(err instanceof Error ? err : new Error(String(err))),
    );
  });
}
