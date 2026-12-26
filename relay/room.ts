/**
 * A room (phase 4, M30): orders the players' commands, keeps the city between sessions and catches
 * players up. The same class runs in the local relay (Node), in a Cloudflare Durable Object and in a
 * host's browser for peer-to-peer; each gives it connections and a store. Time moves when the
 * pacer's game sends `clock`. Its one timer writes the events it holds as a batch (F8: a row per
 * batch, not per command), so an online room sleeps whenever it has nothing unsaved.
 *
 * It keeps within Cloudflare's free plan under abuse (F8): every connection is rate limited, commands
 * and the host's controls more tightly; one snapshot is held in flight, of at most
 * `MAX_SNAPSHOT_PARTS`; the room stops writing at a daily row budget; and it says when it may be
 * forgotten (`expiresAt`).
 *
 * The city itself is opaque here: snapshots arrive as compressed parts from a player's game and are
 * kept and passed on as they are. Commands are checked for shape only; the sim decides what they mean.
 */
import type { Stamped } from '../src/sim/lockstep';
import {
  MAX_PLAYERS,
  PROTOCOL_VERSION,
  versionWords,
  MODEL_LIMITS,
  type ModelPartMsg,
  makeSecret,
  parseClientMsg,
  type ClientMsg,
  type PlayerInfo,
  type RoomInfo,
  type RoomMsg,
  type SnapshotMeta,
  type AdminAction,
  type Speed,
  playerColor,
  MAX_CLOCK_STEP,
  COMMAND_RATE,
} from './protocol';
import { may, roomRefusal, setPerms, type SharedRules } from '../src/sim/rules';
import { MATCH } from '../src/data/match';
import { checkCommand } from '../src/sim/commandCheck';
import { LATE, Lateness } from './late';
import { DAY_MS, DailyRows, TokenBucket, dailyLimitText, type RowBudget } from './limits';
import { StreetDesk } from './street';

export interface Conn {
  send(msg: RoomMsg): void;
  close(code: number, reason: string): void;
  /** The player this connection now is (a Durable Object keeps it on the socket through hibernation). */
  bind?(player: number): void;
  /**
   * May this connection make a room (F8)? Online, only a socket opened with `?create=1`, so the
   * Worker knows a creation when it sees one; left out (loopback, peer-to-peer, tests), it may.
   */
  mayCreate?: boolean;
}

export interface StoredSnapshot {
  meta: SnapshotMeta;
  parts: string[];
}

/** What a room keeps between sessions. Synchronous, as a Durable Object's SQLite is. */
export interface RoomStore {
  loadMeta(): RoomMeta | null;
  saveMeta(meta: RoomMeta): void;
  /**
   * Events since the stored snapshot, in order (a batch the snapshot cut through may bring a few it
   * already holds; the room drops those).
   */
  loadEvents(): Stamped[];
  /** Keep a batch of events, in order, as one row. */
  appendEvents(list: Stamped[]): void;
  /** Store a snapshot and drop the batches it holds whole (every seq ≤ its seq). */
  saveSnapshot(s: StoredSnapshot): void;
  loadSnapshot(): StoredSnapshot | null;
  /** Forget the room (it expired). */
  deleteAll(): void;
  /** Rows written so far, as a Durable Object's SQLite counts them (the free plan's limit). */
  readonly rowsWritten: number;
}

export interface RoomMeta {
  info: RoomInfo;
  players: { id: number; name: string; color: number; host: boolean; secret: string; tick: number }[];
  nextPlayer: number;
  seq: number;
  allowed: number;
  kicked: number[];
  /** The stored snapshot's sequence number, or null before the first. */
  snapshotSeq: number | null;
  /**
   * Sequence numbers handed out up to here (F8). Events are written in batches, so a room that's
   * lost (a deploy, a crash) loses its last few; their numbers are never handed out again.
   */
  seqReserved?: number;
  /** Numbers players may have seen whose events were lost, as (after, upTo] ranges. */
  lost?: [number, number][];
  /** When the room's record was last saved (ms): it expires a while after (F8). */
  lastActive?: number;
  /** Rows written today (F8). */
  budget?: RowBudget;
}

export interface RoomEnv {
  /** Milliseconds, for rate limits and how often to save (never for the city's time). */
  now(): number;
  /**
   * Run `fn` once after `ms`; returns a cancel. Online rooms pass `setTimeout`: a pending timer keeps
   * a Durable Object awake, so events waiting for their batch are never lost to hibernation. Left
   * out, every event is written at once.
   */
  later?(ms: number, fn: () => void): () => void;
}

/** What one connection may send, and what the room may write (F8). */
export interface RoomLimits {
  /** Messages a second per connection and a burst: past it they're dropped; past twice it, closed. */
  rate: number;
  burst: number;
  /** Commands a second per connection and a burst: past it, refused ("Slow down a little"). */
  cmdRate: number;
  cmdBurst: number;
  /** Speed, rules and admin changes a second per connection, and a burst. */
  ctlRate: number;
  ctlBurst: number;
  /** Rows the room may write in a UTC day. */
  dailyRows: number;
  /** How long a room nobody comes back to is kept (ms). */
  ttl: number;
  /** Connections at once (players and sockets yet to say hello). */
  maxConns: number;
}

/**
 * Online defaults. An honest game sends about 8 messages a second at most (progress 1, clock 2,
 * presence 4, the odd command), and up to `COMMAND_RATE` more while a brush is dragged; a four-player
 * eight-hour day writes well under a tenth of the budget.
 */
export const ROOM_LIMITS: RoomLimits = {
  rate: 20,
  burst: 80,
  cmdRate: COMMAND_RATE.rate,
  cmdBurst: COMMAND_RATE.burst,
  ctlRate: 2,
  ctlBurst: 10,
  dailyRows: 5000,
  ttl: 60 * DAY_MS,
  maxConns: 24,
};

interface Player {
  id: number;
  name: string;
  color: number;
  host: boolean;
  secret: string;
  tick: number;
  visible: boolean;
  /** When they were last heard from (ms, the room's clock), and whether that's too long ago (`SILENT`). */
  heard: number;
  silent: boolean;
  joining: boolean;
  /**
   * Until when the city waits for this player catching up after a snapshot (ms, the room's clock; 0:
   * not waited for), M49: a slow phone joining a busy city fell behind for good.
   */
  holdUntil: number;
  /** The last snapshot sent on this connection (its `seq`): what they say of an older copy isn't news. */
  copy?: number;
  conn: Conn | null;
}

interface ConnState {
  player: number;
  /** Every message; commands; speed, rules and admin; chat. */
  all: TokenBucket;
  cmds: TokenBucket;
  ctl: TokenBucket;
  chat: TokenBucket;
  /** Players' own models (M46): asks for one, and base64 characters of them sent. */
  asks: TokenBucket;
  modelChars: TokenBucket;
  /** Issues of the town's paper, and asks for them (City Life). */
  papers: TokenBucket;
  /** When it last cheered (ms). */
  cheered: number;
  /** Order of opening, to drop the oldest silent socket when full. */
  n: number;
}

/** A snapshot arriving in parts. */
interface Incoming {
  meta: SnapshotMeta;
  parts: (string | null)[];
  got: number;
  from: number;
}

export { MAX_CLOCK_STEP };
/** A joining player is in step once within this many ticks of the frontier (the city keeps moving). */
const CAUGHT_UP = 120;
/**
 * How long the city waits for a player catching up after loading its snapshot (ms, M49): the pacer
 * keeps time within its lead of them, as for anyone in step. Past it, the city carries on and they
 * catch up as before (a page that can't, a tab put away, never holds a room up for longer).
 */
export const JOIN_HOLD = 30_000;
/** How long to wait for the pacer's snapshot before falling back to the stored one (ms). */
const SETTLE_WAIT = 8_000;
/**
 * While the city runs, every page says where it is every second or two. One not heard from for this long (ms) has
 * a lid shut on it or a phone asleep, whatever its connection says: nobody waits for it till it speaks again.
 * Longer than a page is ever held up by a big city's save.
 */
const SILENT = 10_000;
/** How long a room waits for its host to be back with the city it was never sent whole (ms). */
const HOST_BACK = 20_000;
/** How long a room stays up for the next part of a city on its way (ms): a phone's line may take a minute over one. */
const PART_WAIT = 2 * 60_000;
/** Checksums kept for comparing (game hours). */
const KEEP_SUMS = 96;
/** Save the room's clock at most this often while it runs (ms); always on pause and when all leave. */
const META_EVERY = 60_000;
/** Events wait at most this long for their batch while the city runs (ms)… */
const BATCH_RUNNING = 30_000;
/** …and this long when it stands still or nobody keeps time, so the room can soon sleep. */
const BATCH_STILL = 2_000;
/** How long time must have stood still before the record is saved with where it stopped (ms). */
const TIME_STILL = 3_000;
/** A batch is written at once at this many events or characters (a row stays well under 2 MB). */
const BATCH_EVENTS = 100;
const BATCH_CHARS = 256_000;
/** Sequence numbers reserved at a time (a row per this many events). */
const SEQ_BLOCK = 256;
/** Past the day's budget, the record is still saved as the room empties, but at most this often. */
const OVER_BUDGET_SAVE = 10 * 60_000;
const SLOW_DOWN = 'Slow down a little';
const NO_CITY = 'This room has no city yet: ask the host to open it';
const CITY_LOST =
  'The page closed before your city reached this room: open the city again and make a new room';
/** Take a snapshot this often while the city runs (ms), so a returning player catches up quickly. */
export const SNAPSHOT_EVERY = 10 * 60_000;

export class Room {
  info: RoomInfo;
  private players = new Map<number, Player>();
  private conns = new Map<Conn, ConnState>();
  /**
   * Players' own models being passed on (M46), by hash: who waits for each, the one player whose
   * parts are relayed (the first to answer) and when it was asked for. Only in memory: a room
   * that sleeps forgets, and a page asks again.
   */
  private models = new Map<
    string,
    { waiting: Set<number>; from: number | null; at: number; not: Set<number> }
  >();
  /** What the whole room passes on of players' models (M46), whoever sends it. */
  private modelRoom: TokenBucket | null = null;
  private nextPlayer = 1;
  private seq = -1;
  allowed = 0;
  /** Since when the city runs (ms, the room's clock): while it's paused, nobody has anything to say. */
  private movingSince = 0;
  private events: Stamped[] = [];
  private kicked = new Set<number>();
  /** The one snapshot arriving in parts (F8: a script can't fill memory with half-sent ones). */
  private incoming: Incoming | null = null;
  /** Keeps the room from being put to sleep between two parts of it, when it would forget those it has. */
  private staysUp: (() => void) | null = null;
  /** Players waiting for the next snapshot, and why. */
  private waiting = new Map<number, 'join' | 'resync' | 'late'>();
  /** Whose games are behind the city (net-smooth). */
  private late = new Lateness();
  /** A settle asked of the pacer and not yet answered. */
  private settleAsked: { seq: number; taker: number; at: number } | null = null;
  /** Hourly checksums by tick: player → sum. */
  private sums = new Map<number, Map<number, string>>();
  private metaSaved = 0;
  private snapshotSeq: number | null = null;
  private lastSnapshot = 0;
  /** Friends down in the street, once anybody has been (Step Inside): in memory only. */
  private street: StreetDesk | null = null;
  /** Messages this room has received, for the free-plan accounting in tests. */
  received = 0;
  private readonly limits: RoomLimits;
  /** Events ordered and sent but not yet written, and the timer that will write them. */
  private pending: Stamped[] = [];
  private pendingChars = 0;
  private batchTimer: (() => void) | null = null;
  private batchDue = 0;
  private seqReserved = -1;
  private lost: [number, number][] = [];
  private lastActive: number;
  private readonly budget: DailyRows;
  private overSaved = -Infinity;
  private opened = 0;

  constructor(
    code: string,
    kind: RoomInfo['kind'],
    private readonly store: RoomStore,
    private readonly env: RoomEnv,
    limits: Partial<RoomLimits> = {},
  ) {
    this.limits = { ...ROOM_LIMITS, ...limits };
    this.info = {
      code,
      kind,
      locked: false,
      chat: true,
      speed: 1,
      pacer: 0,
      cityName: '',
      rules: { perms: {}, host: 0, spendLimit: null },
      muted: [],
    };
    const now = env.now();
    this.lastActive = now;
    const meta = store.loadMeta();
    this.budget = new DailyRows(this.limits.dailyRows, () => store.rowsWritten, meta?.budget, now);
    if (meta) this.restore(meta);
  }

  /** Has the room been made? */
  get exists(): boolean {
    return this.players.size > 0;
  }

  /**
   * Is its first city still on the way up from the host? Its code is on the host's screen by then, so friends may
   * be in already. Nothing is ordered until it is here: the city says which event comes first, and at what tick.
   */
  private get cityComing(): boolean {
    return this.snapshotSeq === null && this.seq === -1;
  }

  /** When the host's line dropped with the city on its way (ms). */
  private hostLeft = -Infinity;

  get online(): number {
    let n = 0;
    for (const p of this.players.values()) if (p.conn) n++;
    return n;
  }

  /** Sockets open now (players and those yet to say hello). */
  get connections(): number {
    return this.conns.size;
  }

  /**
   * When this room may be forgotten (F8): a while after its record was last saved, which is when the
   * last player left. Never while anyone is connected, nor for a room that holds nothing.
   */
  expiresAt(): number | null {
    if (!this.exists || this.conns.size) return null;
    return this.lastActive + this.limits.ttl;
  }

  /** The frontier as the record in the store has it. */
  private savedAllowed = 0;

  /** Brought back from the store and not yet moved on by the pacer. */
  private restored = false;

  private restore(meta: RoomMeta): void {
    this.restored = true;
    this.info = {
      ...meta.info,
      pacer: 0,
      rules: meta.info.rules ?? { perms: {}, host: 0, spendLimit: null },
      muted: meta.info.muted ?? [],
    };
    for (const p of meta.players)
      this.players.set(p.id, {
        ...p,
        visible: false,
        heard: 0,
        silent: false,
        joining: false,
        holdUntil: 0,
        conn: null,
      });
    this.nextPlayer = meta.nextPlayer;
    this.allowed = this.savedAllowed = meta.allowed;
    this.kicked = new Set(meta.kicked);
    this.snapshotSeq = meta.snapshotSeq;
    this.lastActive = meta.lastActive ?? this.lastActive;
    const base = this.snapshotSeq ?? -1;
    // A batch the snapshot cut through still holds events the snapshot has.
    this.events = this.store.loadEvents().filter((e) => this.snapshotSeq === null || e.seq > base);
    let kept = Math.max(meta.seq, base);
    for (const e of this.events) {
      kept = Math.max(kept, e.seq);
      this.allowed = Math.max(this.allowed, e.tick);
    }
    // Numbers handed out after the last event kept may have reached players with events now lost
    // (the room went before their batch was written): never hand them out again, and catch anyone
    // who saw them up from a snapshot.
    this.seq = Math.max(kept, meta.seqReserved ?? -1);
    this.seqReserved = this.seq;
    this.lost = (meta.lost ?? []).filter(([, upTo]) => upTo > base);
    if (this.seq > kept && !this.lost.some(([a, b]) => a === kept && b === this.seq))
      this.lost.push([kept, this.seq]);
  }

  private connState(player: number): ConnState {
    const now = this.env.now();
    const l = this.limits;
    return {
      player,
      all: new TokenBucket(l.rate, l.burst, now),
      cmds: new TokenBucket(l.cmdRate, l.cmdBurst, now),
      ctl: new TokenBucket(l.ctlRate, l.ctlBurst, now),
      chat: new TokenBucket(1, 3, now),
      asks: new TokenBucket(MODEL_LIMITS.asksPerMinute / 60, 10, now),
      modelChars: new TokenBucket(MODEL_LIMITS.charsPerMinute / 60, MODEL_LIMITS.charsPerMinute / 2, now),
      // (One a month, which is a minute at the fastest; and a newcomer is sent the last few at once.)
      papers: new TokenBucket(0.2, 24, now),
      cheered: -Infinity,
      n: ++this.opened,
    };
  }

  /**
   * After a Durable Object wakes from hibernation: put a socket back with the player it carried.
   * Its game is in step (it was before the room slept).
   */
  reattach(conn: Conn, player: number): void {
    const p = this.players.get(player);
    if (!p) return conn.close(4000, 'gone');
    p.conn = conn;
    p.visible = true;
    p.heard = this.env.now();
    this.conns.set(conn, this.connState(player));
    this.choosePacer();
  }

  /**
   * Save the room's record, after the events it holds (a record never claims an event the store
   * doesn't have). Past the day's budget, only what keeps sequence numbers unique is saved, and the
   * record as the room empties, now and then.
   */
  private saveMeta(why: 'change' | 'seq' | 'empty' = 'change'): void {
    const now = this.env.now();
    this.flush();
    if (why !== 'seq' && this.budget.over(now)) {
      if (why !== 'empty' || now - this.overSaved < OVER_BUDGET_SAVE) return;
      this.overSaved = now;
    }
    this.metaSaved = now;
    this.savedAllowed = this.allowed;
    this.lastActive = now;
    this.store.saveMeta({
      info: this.info,
      players: [...this.players.values()].map((p) => ({
        id: p.id,
        name: p.name,
        color: p.color,
        host: p.host,
        secret: p.secret,
        tick: p.tick,
      })),
      nextPlayer: this.nextPlayer,
      seq: this.seq,
      allowed: this.allowed,
      kicked: [...this.kicked],
      snapshotSeq: this.snapshotSeq,
      seqReserved: this.seqReserved,
      lost: this.lost,
      lastActive: now,
      budget: this.budget.record(now),
    });
  }

  // ---------------------------------------------------------------- batches (F8)

  /** Keep an event: in the batch to come, or written at once with no timer to write a batch. */
  private keep(e: Stamped): void {
    if (!this.env.later) return this.store.appendEvents([e]);
    this.pending.push(e);
    this.pendingChars += JSON.stringify(e).length;
    if (this.pending.length >= BATCH_EVENTS || this.pendingChars >= BATCH_CHARS) this.flush();
    else this.schedule();
  }

  /** Make sure the batch is written in time: soon if the city stands still, so the room can sleep. */
  private schedule(): void {
    const later = this.env.later;
    if (!later || !this.pending.length) return;
    const wait = this.info.speed > 0 && this.info.pacer ? BATCH_RUNNING : BATCH_STILL;
    const due = this.env.now() + wait;
    if (this.batchTimer && this.batchDue <= due) return;
    this.batchTimer?.();
    this.batchDue = due;
    this.batchTimer = later(wait, () => {
      this.batchTimer = null;
      this.flush();
    });
  }

  /** When time last moved, and the timer that sees it stop. */
  private movedAt = 0;
  private stillTimer = false;

  /**
   * Time has moved on. Once it stops (the city paused, its pacer's laptop shut) the record is saved with
   * where it stopped: a room that slept and woke with an older one stamped what its players did at a tick
   * their games had passed, and none of them took it. A pause nearly always has a clock or two still on
   * their way behind it.
   */
  private timeMoved(now: number): void {
    this.movedAt = now;
    this.late.moved(this.allowed, now);
    if (!this.env.later) {
      // (No timers: where time stands still, each move is written as it comes.)
      if (this.info.speed === 0) this.saveMeta('seq');
      return;
    }
    if (this.stillTimer) return;
    this.stillTimer = true;
    this.watchTime(TIME_STILL);
  }

  private watchTime(ms: number): void {
    this.env.later!(ms, () => {
      const now = this.env.now();
      // Past the day's budget, no oftener than a running city's record.
      const from = this.budget.over(now) ? Math.max(this.movedAt, this.metaSaved + META_EVERY) : this.movedAt;
      const wait = from + TIME_STILL - now;
      if (this.savedAllowed === this.allowed) this.stillTimer = false;
      else if (wait > 0) this.watchTime(wait);
      else {
        this.stillTimer = false;
        this.saveMeta('seq');
      }
    });
  }

  /**
   * Write the events waiting, as one row (also called by a relay shutting down). Always, past the
   * budget too: everyone has them already.
   */
  flush(): void {
    this.batchTimer?.();
    this.batchTimer = null;
    if (!this.pending.length) return;
    const list = this.pending;
    this.pending = [];
    this.pendingChars = 0;
    this.store.appendEvents(list);
  }

  // ---------------------------------------------------------------- connections

  open(conn: Conn): void {
    // A shut room answers whatever comes next (the hello) with why.
    if (this.shut) return;
    if (this.conns.size >= this.limits.maxConns) {
      // Sockets opened by a script mustn't crowd players out: the oldest yet to say hello goes.
      let oldest: [Conn, ConnState] | null = null;
      for (const e of this.conns) if (!e[1].player && (!oldest || e[1].n < oldest[1].n)) oldest = e;
      if (!oldest) {
        conn.send({ t: 'error', code: 'full', text: 'Too many connections to this room' });
        return conn.close(4000, 'full');
      }
      this.conns.delete(oldest[0]);
      oldest[0].close(4000, 'full');
    }
    this.conns.set(conn, this.connState(0));
  }

  /** Why the room shut for good, once it has (F10). */
  private shut: string | null = null;

  /**
   * The room shuts for good: a peer-to-peer host's browser is leaving, and the city with it (F10).
   * Everyone still here is told why, and nobody new gets in.
   */
  close(text: string): void {
    this.shut = text;
    for (const c of [...this.conns.keys()]) {
      c.send({ t: 'error', code: 'closed', text });
      c.close(1000, 'closed');
    }
    this.conns.clear();
    for (const p of this.players.values()) p.conn = null;
    this.street?.close();
  }

  closed(conn: Conn): void {
    const st = this.conns.get(conn);
    this.conns.delete(conn);
    if (!st?.player) return;
    const p = this.players.get(st.player);
    if (!p || p.conn !== conn) return;
    p.conn = null;
    this.waiting.delete(p.id);
    this.late.forget(p.id);
    if (this.incoming?.from === p.id) this.incoming = null;
    if (p.host) this.hostLeft = this.env.now();
    this.forgetModels(p.id);
    this.street?.left(p.id);
    if (!this.online) {
      this.street?.close();
      this.street = null;
    }
    this.choosePacer();
    this.broadcastPlayers();
    this.broadcastRoom();
    if (!this.online) this.saveMeta('empty');
  }

  message(conn: Conn, raw: string): void {
    // A keep-alive (a Durable Object answers these itself without waking).
    if (raw === 'ping') return;
    if (this.shut) {
      conn.send({ t: 'error', code: 'closed', text: this.shut });
      return conn.close(1000, 'closed');
    }
    this.received++;
    const st = this.conns.get(conn);
    if (!st) return;
    // A token bucket per connection: a burst is fine, a flood is dropped, a torrent closes it.
    const now = this.env.now();
    const left = st.all.spend(now);
    if (left < -this.limits.burst) return this.reject(conn, 'rate', 'Too many messages');
    if (left < 0) return;
    const msg = parseClientMsg(raw);
    if (!msg) return this.reject(conn, 'bad-message', 'A message the room could not read');
    this.checkStall(now);
    this.checkHost(now);
    this.checkHolds(now);
    if (!this.conns.has(conn)) return;
    if (msg.t === 'hello') return this.hello(conn, msg);
    const p = st.player ? this.players.get(st.player) : null;
    if (!p) return this.reject(conn, 'bad-message', 'Say hello first');
    this.checkSilent(p, now);
    this.handle(p, st, msg, now);
  }

  /**
   * Somebody spoke: is anyone else holding the city up who hasn't for a while? Its connection may stay open for
   * minutes after a lid is shut. (Asked as the others speak, so a room with nobody in it can sleep.)
   */
  private checkSilent(speaker: Player, now: number): void {
    speaker.heard = now;
    let changed = speaker.silent;
    speaker.silent = false;
    if (this.info.speed > 0 && !this.cityComing)
      for (const p of this.players.values()) {
        if (!p.conn || p.silent || p.joining || !p.visible) continue;
        if (now - Math.max(p.heard, this.movingSince) < SILENT) continue;
        if (p.id !== this.info.pacer && p.tick >= this.allowed) continue;
        p.silent = changed = true;
      }
    if (!changed) return;
    this.choosePacer();
    this.broadcastPlayers();
  }

  private reject(conn: Conn, code: Extract<RoomMsg, { t: 'error' }>['code'], text: string): void {
    conn.send({ t: 'error', code, text });
    conn.close(4000, code);
    this.closed(conn);
  }

  private hello(conn: Conn, m: Extract<ClientMsg, { t: 'hello' }>): void {
    if (m.v !== PROTOCOL_VERSION)
      return this.reject(conn, 'version', versionWords('city', m.v < PROTOCOL_VERSION, this.info.kind, m.v));
    const st = this.conns.get(conn)!;
    if (st.player) return;
    if (m.create) {
      if (conn.mayCreate === false)
        return this.reject(conn, 'version', 'Making a room needs a newer Citybloom: reload to update');
      if (this.exists) return this.reject(conn, 'exists', 'That room code is taken');
      const p = this.addPlayer(conn, m.name, m.color, true);
      this.info.cityName = m.create.cityName;
      // At the speed its host had it: a paused city stays paused while the invites go out.
      if (m.create.speed !== undefined) this.info.speed = m.create.speed;
      this.info.rules.host = p.id;
      this.info.pacer = p.id;
      p.joining = true;
      conn.send(this.welcome(p, 'upload'));
      this.saveMeta();
      return;
    }
    if (!this.exists) return this.reject(conn, 'no-room', 'No room with that code');
    // A removed player's record is gone, but not their id: their old secret doesn't let them back.
    if (m.rejoin && this.kicked.has(m.rejoin.id))
      return this.reject(conn, 'kicked', 'The host removed you from this room');
    if (m.rejoin) {
      const p = this.players.get(m.rejoin.id);
      if (p && p.secret === m.rejoin.secret) {
        // The same player on a new connection: the old one is stale.
        if (p.conn && p.conn !== conn) {
          const old = p.conn;
          this.conns.delete(old);
          // (Said for a tab still there: it would take a bare close for a dropped line, come back, and put this one out.)
          old.send({ t: 'error', code: 'replaced', text: 'You’re in this room from another tab' });
          old.close(4001, 'replaced');
        }
        p.conn = conn;
        p.heard = this.env.now();
        p.silent = false;
        delete p.copy;
        p.name = m.name;
        p.color = this.colourFor(m.color, p);
        st.player = p.id;
        conn.bind?.(p.id);
        // Caught up from the events the room holds: those after the stored snapshot, less any lost
        // with an earlier incarnation of the room (F8), whose numbers this player may have seen.
        const seq = m.rejoin.seq;
        if (p.host && this.cityComing && seq < -1) return this.cityLost(conn);
        const from = this.snapshotSeq ?? (this.events[0]?.seq ?? this.seq + 1) - 1;
        const lost = this.lost.some(([after, upTo]) => seq > after && seq <= upTo);
        const missed = this.events.filter((e) => e.seq > seq);
        // Their game may run as far as it was let. A room back from its record (a new version of it went
        // up) may have forgotten the last minute's clock: time carries on from there, never behind them.
        const ran = m.rejoin.allow ?? 0;
        if (this.restored && ran > this.allowed && ran <= this.allowed + MAX_CLOCK_STEP) {
          this.allowed = ran;
          this.timeMoved(this.env.now());
        }
        const behind = ran > this.allowed || missed.some((e) => e.tick < ran);
        if (p.host && this.cityComing) {
          // The line dropped with their city on its way: they send it again, whole.
          this.incoming = null;
          p.joining = true;
          conn.send(this.welcome(p, 'upload'));
        } else if (seq >= from && seq <= this.seq && !lost && !behind && !this.waiting.has(p.id)) {
          p.joining = false;
          conn.send(this.welcome(p, 'events'));
          conn.send({ t: 'ev', list: missed, allow: this.allowed });
        } else {
          p.joining = true;
          conn.send(this.welcome(p, 'snapshot'));
          this.serveSnapshot(p, 'join');
        }
        this.choosePacer();
        this.broadcastPlayers();
        this.broadcastRoom();
        this.street?.came(p.id);
        return;
      }
    }
    if (this.info.locked) return this.reject(conn, 'locked', 'The host has locked this room');
    if (this.online >= MAX_PLAYERS)
      return this.reject(
        conn,
        'full',
        `This room is full: ${MAX_PLAYERS} players are in it. Try again when someone leaves`,
      );
    if (this.budget.over(this.env.now())) return this.reject(conn, 'limit', dailyLimitText('room'));
    const p = this.addPlayer(conn, m.name, m.color, false);
    p.joining = true;
    conn.send(this.welcome(p, 'snapshot'));
    this.broadcast({ t: 'notice', text: `${p.name} is joining` }, p.id);
    this.serveSnapshot(p, 'join');
    this.broadcastPlayers();
    this.saveMeta();
    this.street?.came(p.id);
  }

  /** The colour a player gets: theirs alone, and nobody else's changed for it. */
  private colourFor(wanted: number, p?: Player): number {
    const others = [...this.players.values()].filter((x) => x !== p);
    return playerColor(
      wanted,
      others.map((x) => x.color),
      others.filter((x) => x.conn).map((x) => x.color),
      p?.color,
    );
  }

  private addPlayer(conn: Conn, name: string, color: number, host: boolean): Player {
    const p: Player = {
      id: this.nextPlayer++,
      name,
      color: this.colourFor(color),
      host,
      secret: makeSecret(),
      tick: this.allowed,
      visible: true,
      heard: this.env.now(),
      silent: false,
      joining: false,
      holdUntil: 0,
      conn,
    };
    this.players.set(p.id, p);
    this.conns.get(conn)!.player = p.id;
    conn.bind?.(p.id);
    return p;
  }

  private welcome(p: Player, join: 'upload' | 'snapshot' | 'events'): RoomMsg {
    return { t: 'welcome', you: p.id, secret: p.secret, room: this.info, players: this.playerList(), join };
  }

  // ---------------------------------------------------------------- messages

  private handle(p: Player, st: ConnState, m: ClientMsg, now: number): void {
    switch (m.t) {
      case 'cmd': {
        // Commands have their own limit (F8); one over it is turned down in words, never lost.
        if (!st.cmds.take(now)) {
          p.conn?.send({ t: 'refused', ref: m.ref, reason: SLOW_DOWN });
          return;
        }
        if (this.budget.over(now)) {
          p.conn?.send({ t: 'refused', ref: m.ref, reason: dailyLimitText('room') });
          return;
        }
        if (this.cityComing) {
          const reason = 'The city is still on its way to the room: try again in a moment';
          p.conn?.send({ t: 'refused', ref: m.ref, reason });
          return;
        }
        // Every field checked, and only a clean copy ordered (F7): a malformed command would throw
        // or hang in every player's game. Cheats and page-only commands never come from players.
        const checked = checkCommand(m.cmd);
        if ('problem' in checked) {
          p.conn?.send({ t: 'refused', ref: m.ref, reason: checked.problem });
          return;
        }
        const why = roomRefusal(this.info.rules, p.id, checked.cmd);
        if (why) {
          p.conn?.send({ t: 'refused', ref: m.ref, reason: why });
          return;
        }
        this.order({ kind: 'cmd', cmd: checked.cmd, by: p.id, ref: m.ref });
        return;
      }
      case 'clock': {
        if (p.id !== this.info.pacer || this.cityComing) return;
        if (m.allow <= this.allowed || m.allow > this.allowed + MAX_CLOCK_STEP) return;
        this.allowed = m.allow;
        this.restored = false;
        this.broadcastEvents([]);
        this.timeMoved(now);
        if (now - this.metaSaved > META_EVERY) this.saveMeta();
        if (now - this.lastSnapshot > SNAPSHOT_EVERY && this.events.length) this.askSettle('snapshot');
        return;
      }
      case 'status': {
        // A room woken from sleep may have lost its last few clock moves: never stamp behind a player.
        if (this.restored && m.tick > this.allowed && m.tick <= this.allowed + MAX_CLOCK_STEP) {
          this.allowed = m.tick;
          this.timeMoved(now);
        }
        const moved = p.tick !== m.tick;
        p.tick = m.tick;
        // (How far behind its own word its game is goes along, for the page keeping time: `KeepUp`.)
        if (moved)
          this.broadcast(
            { t: 'ticks', ticks: [m.back === undefined ? [p.id, p.tick] : [p.id, p.tick, m.back]] },
            p.id,
          );
        // (Said before the fresh copy reached them, or while it was loading.)
        const old = p.copy !== undefined && m.copy !== undefined && m.copy !== p.copy;
        const turned = !old && this.late.heard(p.id, m.tick, this.allowed, now);
        if (p.joining && !old && !this.waiting.has(p.id) && m.tick >= this.allowed - CAUGHT_UP) {
          p.joining = false;
          p.holdUntil = 0;
          this.choosePacer();
          this.broadcastPlayers();
        }
        if (p.visible !== m.visible) {
          p.visible = m.visible;
          this.choosePacer();
          this.broadcastPlayers();
        }
        if (turned) this.choosePacer();
        if (!old) this.catchUpLate(p, now);
        if (m.sums && !old) for (const [tick, sum] of m.sums) this.checkSum(p, tick, sum);
        return;
      }
      case 'snap':
        this.snapPart(p, m);
        return;
      case 'speed':
        if (!st.ctl.take(now)) {
          p.conn?.send({ t: 'notice', text: SLOW_DOWN });
          return;
        }
        if (!may(this.info.rules, p.id, 'speed')) {
          p.conn?.send({ t: 'notice', text: "The host hasn't let you pause or change the speed" });
          return;
        }
        // The others hear who did it (M31); the player who did knows.
        if (m.speed !== this.info.speed)
          this.broadcast(
            {
              t: 'notice',
              text: `${p.name} ${m.speed === 0 ? 'paused the city' : this.info.speed === 0 ? 'set the city going' : `set the speed to ${['', 'normal', 'fast', 'fastest'][m.speed]}`}`,
            },
            p.id,
          );
        this.setSpeed(m.speed);
        return;
      case 'rules': {
        if (!p.host) return;
        if (!st.ctl.take(now)) {
          p.conn?.send({ t: 'notice', text: SLOW_DOWN });
          return;
        }
        if (this.budget.over(now)) {
          p.conn?.send({ t: 'notice', text: dailyLimitText('room') });
          return;
        }
        const r = this.info.rules;
        const before = JSON.stringify(r);
        // Lists set before the roles of war (M39) keep the roles they were read as allowing.
        if (m.player !== undefined && m.perms) setPerms(r, m.player, m.perms);
        if (m.spendLimit !== undefined) r.spendLimit = m.spendLimit;
        // Players' own buildings (M46): absent means on, so rooms made before keep them.
        if (m.customBuildings === true) delete r.customBuildings;
        else if (m.customBuildings === false) r.customBuildings = false;
        if (JSON.stringify(r) === before) return;
        // Every game applies the same rules at the same tick: the sim checks what the room can't.
        // (Set before the city is up, they follow it: `snapPart`.)
        if (!this.cityComing) this.orderRules();
        this.broadcastRoom();
        this.saveMeta();
        return;
      }
      case 'here': {
        const { t: _t, ...rest } = m;
        this.broadcast({ t: 'here', from: p.id, ...rest }, p.id);
        if (m.cam) this.street?.saw(p.id, m.cam[0], m.cam[1], m.cam[2]);
        return;
      }
      case 'st':
      case 'sg':
        this.street ??= new StreetDesk(this.env, () => this.streetPeers());
        return this.street.message(p.id, m, this.info.muted.includes(p.id));
      case 'none':
        return;
      case 'ping':
        this.broadcast({ t: 'ping', from: p.id, at: m.at }, p.id);
        return;
      case 'looks': {
        // (Written with the room's record, so a change costs what a rule's does.)
        if (!p.host || !st.ctl.take(now) || this.budget.over(now)) return;
        if (JSON.stringify(m.looks) === JSON.stringify(this.info.looks ?? [])) return;
        if (m.looks.length) this.info.looks = m.looks;
        else delete this.info.looks;
        this.broadcastRoom();
        this.saveMeta();
        return;
      }
      case 'cheer':
        // (Chat or no chat, as in a quick match; one who is muted is muted.)
        if (this.info.muted.includes(p.id) || now - st.cheered < MATCH.emoteEveryMs) return;
        st.cheered = now;
        this.broadcast({ t: 'cheer', from: p.id, e: m.e }, p.id);
        return;
      case 'paper': {
        if (!st.papers.take(now)) return;
        const out: RoomMsg = { t: 'paper', from: p.id, data: m.data };
        if (m.to === undefined) this.broadcast(out, p.id);
        else if (m.to !== p.id) this.players.get(m.to)?.conn?.send(out);
        return;
      }
      case 'pneed':
        if (m.to !== p.id && st.papers.take(now))
          this.players.get(m.to)?.conn?.send({ t: 'pneed', from: p.id, since: m.since });
        return;
      case 'mneed':
        return this.needModel(p.id, m.hash, st, now, m.not);
      case 'mpart':
        return this.modelPart(p.id, m, st, now);
      case 'chat':
        if (!this.info.chat || this.info.muted.includes(p.id) || !st.chat.take(now)) return;
        this.broadcast({ t: 'chat', from: p.id, text: m.text });
        return;
      case 'admin':
        if (!p.host) return;
        if (!st.ctl.take(now)) {
          p.conn?.send({ t: 'notice', text: SLOW_DOWN });
          return;
        }
        this.admin(m.action, m.player);
        return;
      case 'bye':
        if (p.conn) {
          const c = p.conn;
          c.close(1000, 'bye');
          this.closed(c);
        }
        return;
    }
  }

  setSpeed(speed: Speed): void {
    if (this.info.speed === speed) return;
    if (this.info.speed === 0) this.movingSince = this.env.now();
    this.info.speed = speed;
    this.broadcastRoom();
    if (speed === 0) this.saveMeta();
  }

  private admin(action: AdminAction, player?: number): void {
    // Written only when something changed (F8): a host's script repeating "lock" writes nothing.
    const before = JSON.stringify(this.info);
    if (action === 'lock' || action === 'unlock') this.info.locked = action === 'lock';
    else if ((action === 'mute' || action === 'unmute') && player) {
      this.info.muted = this.info.muted.filter((x) => x !== player);
      if (action === 'mute') this.info.muted.push(player);
    } else if (action === 'chatOff' || action === 'chatOn') this.info.chat = action === 'chatOn';
    else if (action === 'kick' && player) {
      const target = this.players.get(player);
      if (!target || target.host) return;
      this.kicked.add(player);
      if (target.conn) {
        target.conn.send({ t: 'error', code: 'kicked', text: 'The host removed you from this room' });
        const c = target.conn;
        c.close(4000, 'kicked');
        this.closed(c);
      }
      this.players.delete(player);
      this.waiting.delete(player);
      // Rooms have no accounts, so the code alone would let them straight back in as someone new:
      // the room locks behind them (players already in it still come back after a dropped link).
      const wasLocked = this.info.locked;
      this.info.locked = true;
      this.broadcast({ t: 'notice', text: `${target.name} was removed by the host` });
      const host = [...this.players.values()].find((p) => p.host);
      host?.conn?.send({
        t: 'notice',
        text: wasLocked
          ? `The room stays locked so they can’t come back.`
          : `The room is now locked so they can’t come back. Unlock it to let someone new join.`,
      });
      this.broadcastPlayers();
      this.broadcastRoom();
      this.saveMeta();
      return;
    }
    if (JSON.stringify(this.info) === before) return;
    this.broadcastRoom();
    this.saveMeta();
  }

  private orderRules(): void {
    this.order({ kind: 'rules', rules: JSON.parse(JSON.stringify(this.info.rules)) as SharedRules });
  }

  /** Stamp an event at the frontier and send it to everyone in step. */
  private order(ev: Stamped['ev']): Stamped {
    // Its number goes on record before anyone sees it (F8), a block at a time.
    if (this.seq + 1 > this.seqReserved) {
      this.seqReserved = this.seq + SEQ_BLOCK;
      this.saveMeta('seq');
    }
    const e: Stamped = { tick: this.allowed, seq: ++this.seq, ev };
    this.events.push(e);
    this.keep(e);
    this.broadcastEvents([e]);
    return e;
  }

  private broadcastEvents(list: Stamped[]): void {
    const msg: RoomMsg = { t: 'ev', list, allow: this.allowed };
    for (const p of this.players.values()) if (p.conn && !this.waiting.has(p.id)) p.conn.send(msg);
  }

  /**
   * A page lacks a model (M46): the others are asked once (a page that has it answers), unless the
   * room is already waiting for it. With custom buildings off, nobody is asked.
   */
  private needModel(player: number, hash: string, st: ConnState, now: number, not?: number[]): void {
    if (this.info.rules.customBuildings === false || !st.asks.take(now)) return;
    // Forget what went quiet: an ask nobody answered, or a transfer that stopped, for half a minute
    // (whoever had it left, a page dropped it, or a player asked for models nobody has).
    for (const [h, x] of this.models) if (now - x.at > MODEL_LIMITS.staleMs) this.models.delete(h);
    const w = this.models.get(hash);
    // A page that found an answer wrong asks again without that player: the transfer starts afresh.
    if (w && not?.length) {
      for (const id of not) w.not.add(id);
      if (w.from !== null && w.not.has(w.from)) {
        w.from = null;
        w.at = now;
        this.broadcast({ t: 'mneed', from: player, hash }, player);
      }
    }
    if (w) {
      // Asked again, and nobody has begun to answer: whoever has it may have been busy, or not had it yet.
      if (w.waiting.has(player) && w.from === null && now - w.at > MODEL_LIMITS.repeatMs) {
        w.at = now;
        this.broadcast({ t: 'mneed', from: player, hash }, player);
      }
      w.waiting.add(player);
      return;
    }
    let mine = 0;
    for (const x of this.models.values()) if (x.waiting.has(player)) mine++;
    if (this.models.size >= MODEL_LIMITS.waiting || mine >= MODEL_LIMITS.waitingEach) return;
    this.models.set(hash, { waiting: new Set([player]), from: null, at: now, not: new Set(not ?? []) });
    this.broadcast({ t: 'mneed', from: player, hash }, player);
  }

  /** A part of a model someone asked for: passed to them from the first player to answer, never kept. */
  private modelPart(player: number, m: ModelPartMsg, st: ConnState, now: number): void {
    const w = this.models.get(m.hash);
    if (!w || w.waiting.has(player) || w.not.has(player)) return;
    // Custom buildings turned off mid-transfer: nothing more is passed on.
    if (this.info.rules.customBuildings === false) {
      this.models.delete(m.hash);
      return;
    }
    if (w.from === null) {
      if (m.part !== 0) return;
      w.from = player;
    }
    if (w.from !== player) return;
    this.modelRoom ??= new TokenBucket(
      MODEL_LIMITS.roomCharsPerMinute / 60,
      MODEL_LIMITS.roomCharsPerMinute / 2,
      now,
    );
    if (!st.modelChars.takeMany(now, m.data.length) || !this.modelRoom.takeMany(now, m.data.length)) {
      // Over this player's share: the transfer stops, and an ask later starts it again.
      this.models.delete(m.hash);
      return;
    }
    w.at = now;
    const out: RoomMsg = { ...m, from: player };
    for (const id of w.waiting) this.players.get(id)?.conn?.send(out);
    if (m.part === m.parts - 1) this.models.delete(m.hash);
  }

  /** A player gone: off every list it waits on, and what it was sending can be asked for again. */
  private forgetModels(player: number): void {
    for (const [hash, w] of this.models) {
      w.waiting.delete(player);
      if (!w.waiting.size || w.from === player) this.models.delete(hash);
    }
  }

  private streetPeers(): { id: number; send(m: RoomMsg): void }[] {
    return [...this.players.values()].flatMap((p) =>
      p.conn ? [{ id: p.id, send: (m: RoomMsg) => p.conn?.send(m) }] : [],
    );
  }

  private broadcast(msg: RoomMsg, except = 0): void {
    for (const p of this.players.values()) if (p.conn && p.id !== except) p.conn.send(msg);
  }

  private playerList(): PlayerInfo[] {
    const now = this.env.now();
    return [...this.players.values()].map((p) => ({
      id: p.id,
      name: p.name,
      color: p.color,
      online: !!p.conn,
      host: p.host,
      tick: p.tick,
      visible: p.visible && !p.silent,
      joining: p.joining,
      // Catching up with its city loaded, and waited for (M49).
      ...(p.joining && p.holdUntil > now && !this.waiting.has(p.id) ? { catchUp: true } : {}),
    }));
  }

  private broadcastPlayers(): void {
    this.broadcast({ t: 'players', list: this.playerList() });
  }

  private broadcastRoom(): void {
    this.broadcast({ t: 'room', room: this.info });
  }

  /**
   * The pacer: the host while their game is in front, else the first player whose game is, else
   * anyone online and in step. Background tabs are slowed by the browser, so they don't keep time, and one
   * that has gone silent least of all. Nor does a game that is behind the city, while there is one in front that
   * isn't: it saves the city too, for a friend coming in.
   */
  private choosePacer(): void {
    const ready = [...this.players.values()].filter((p) => p.conn && !p.joining).sort((a, b) => a.id - b.id);
    const awake = ready.filter((p) => !p.silent);
    const level = awake.filter((p) => p.visible && !this.late.isLate(p.id));
    const pick =
      level.find((p) => p.host) ??
      level[0] ??
      awake.find((p) => p.host && p.visible) ??
      awake.find((p) => p.visible) ??
      awake.find((p) => p.host) ??
      awake[0] ??
      ready[0];
    const id = pick?.id ?? 0;
    if (id !== this.info.pacer) {
      this.info.pacer = id;
      this.broadcastRoom();
      // Nobody keeping time: write what's waiting soon, so the room can sleep.
      if (!id) this.schedule();
    }
  }

  // ---------------------------------------------------------------- snapshots

  /**
   * Ask the pacer's game to settle and save the city at the frontier. Past the day's budget, those
   * waiting get the stored snapshot and the events since instead.
   */
  private askSettle(reason: 'snapshot' | 'autosave'): boolean {
    const taker = this.info.pacer;
    if (!taker || this.cityComing || this.budget.over(this.env.now())) return false;
    // One at a time, unless it was never answered: a line may drop with the city on its way up it.
    const asked = this.settleAsked;
    if (asked?.taker === taker && this.env.now() - asked.at < SETTLE_WAIT) return true;
    const e = this.order({ kind: 'settle', taker, reason });
    this.setSettle({ seq: e.seq, taker, at: this.env.now() });
    this.lastSnapshot = this.env.now();
    return true;
  }

  /** The settle the room waits on, or none: parts of any snapshot from before are dropped. */
  private setSettle(asked: Room['settleAsked']): void {
    this.settleAsked = asked;
    this.incoming = null;
  }

  /**
   * A snapshot asked of a game that hasn't answered (its tab frozen, its connection dead but not yet
   * closed): those waiting get the stored one and the events since instead.
   */
  private checkStall(now: number): void {
    const asked = this.settleAsked;
    if (!asked || now - asked.at < SETTLE_WAIT || !this.waiting.size) return;
    this.setSettle(null);
    const stored = this.snapshotSeq === null ? null : this.store.loadSnapshot();
    if (!stored) return;
    for (const [id, reason] of [...this.waiting]) {
      const w = this.players.get(id);
      // (An older copy would only put a late game further back.)
      if (reason === 'late') this.waiting.delete(id);
      else if (w) this.sendSnapshot(w, stored, reason);
    }
  }

  /** A game that only falls further behind is sent the city as it stands, saved by one that is level. */
  private catchUpLate(p: Player, now: number): void {
    // (One that came in and never got level is in the same boat once its hold is over.)
    if (p.holdUntil || !p.visible || p.id === this.info.pacer || this.waiting.has(p.id)) return;
    if (!this.late.isStuck(p.id, now) || now - this.lastSnapshot < LATE.apart) return;
    if (!this.info.pacer || this.late.isLate(this.info.pacer)) return;
    if (this.askSettle('snapshot')) this.waiting.set(p.id, 'late');
  }

  /** Friends waiting for a city whose host has gone and not come back are told so, not left waiting. */
  private checkHost(now: number): void {
    if (!this.waiting.size || !this.cityComing || !this.hostGone(now)) return;
    for (const id of [...this.waiting.keys()]) {
      const conn = this.players.get(id)?.conn;
      if (conn) this.reject(conn, 'gone', NO_CITY);
    }
  }

  /** The host's page was opened afresh with the city on its way: it has none to send again, and nobody waits for it. */
  private cityLost(conn: Conn): void {
    this.reject(conn, 'gone', CITY_LOST);
    this.hostLeft = -Infinity;
    this.checkHost(this.env.now());
  }

  private hostGone(now: number): boolean {
    const host = [...this.players.values()].find((p) => p.host);
    return !host?.conn && now - this.hostLeft > HOST_BACK;
  }

  /** Get a player the city: a fresh snapshot from the pacer if anyone's playing, else the stored one. */
  private serveSnapshot(p: Player, reason: 'join' | 'resync'): void {
    this.waiting.set(p.id, reason);
    // (The first is on its way up, or its host will be back in a moment to send it: `snapPart` serves those waiting.)
    if (this.cityComing && !this.hostGone(this.env.now())) return;
    if (this.info.pacer && this.info.pacer !== p.id && this.askSettle('snapshot')) return;
    const stored = this.snapshotSeq === null ? null : this.store.loadSnapshot();
    if (!stored) return this.reject(p.conn!, 'gone', NO_CITY);
    this.sendSnapshot(p, stored, reason);
  }

  private sendSnapshot(p: Player, s: StoredSnapshot, why: 'join' | 'resync' | 'late'): void {
    const reason = why === 'late' ? 'resync' : why;
    this.waiting.delete(p.id);
    if (!p.conn) return;
    s.parts.forEach((data, part) => p.conn!.send({ t: 'snap', meta: s.meta, part, data, reason }));
    p.conn.send({ t: 'ev', list: this.events.filter((e) => e.seq > s.meta.seq), allow: this.allowed });
    p.copy = s.meta.seq;
    // The hours of the copy it had go with that copy (a slower player's sum for one of them would find
    // it out of step again).
    for (const at of this.sums.values()) at.delete(p.id);
    this.late.fresh(p.id);
    // (Nobody waits for a game that was late, or the city would stand still for it after all.)
    if (why === 'late') {
      if (p.joining) {
        p.joining = false;
        this.broadcastPlayers();
      }
      return;
    }
    p.joining = true;
    // The city waits a while for them to catch up (M49); everyone hears so (the pacer counts them).
    p.holdUntil = this.env.now() + JOIN_HOLD;
    this.broadcastPlayers();
  }

  /** A player waited for too long: the city carries on without waiting (M49). */
  private checkHolds(now: number): void {
    let changed = false;
    for (const p of this.players.values())
      if (p.holdUntil && (now > p.holdUntil || !p.joining || !p.conn)) {
        p.holdUntil = 0;
        changed = true;
      }
    if (changed) this.broadcastPlayers();
  }

  private snapPart(p: Player, m: Extract<ClientMsg, { t: 'snap' }>): void {
    const upload = p.host && this.cityComing;
    const asked = this.settleAsked && this.settleAsked.taker === p.id && m.meta.seq === this.settleAsked.seq;
    if (!upload && !asked) return;
    // One snapshot in flight (F8): a new one from the player the room waits on replaces the last,
    // and parts that don't match it are dropped.
    let inc = this.incoming;
    if (!inc || inc.from !== p.id || inc.meta.id !== m.meta.id)
      inc = this.incoming = {
        meta: m.meta,
        parts: new Array<string | null>(m.meta.parts).fill(null),
        got: 0,
        from: p.id,
      };
    if (JSON.stringify(inc.meta) !== JSON.stringify(m.meta)) return;
    if (inc.parts[m.part] === null) inc.got++;
    inc.parts[m.part] = m.data;
    this.staysUp?.();
    this.staysUp = null;
    if (inc.got < inc.parts.length) {
      this.staysUp = this.env.later?.(PART_WAIT, () => (this.staysUp = null)) ?? null;
      return;
    }
    this.incoming = null;
    const snap: StoredSnapshot = { meta: inc.meta, parts: inc.parts as string[] };
    const now = this.env.now();
    // Past the day's budget a snapshot is passed on but not kept: the stored one and the events
    // since still catch anyone up.
    const keep = upload || !this.budget.over(now);
    if (keep) {
      // Events it holds needn't be written; the rest are, with the room's record, just after.
      this.pending = this.pending.filter((e) => e.seq > snap.meta.seq);
      this.pendingChars = this.pending.reduce((n, e) => n + JSON.stringify(e).length, 0);
      this.store.saveSnapshot(snap);
      this.snapshotSeq = snap.meta.seq;
      this.events = this.events.filter((e) => e.seq > snap.meta.seq);
      this.lost = this.lost.filter(([, upTo]) => upTo > snap.meta.seq);
    }
    this.lastSnapshot = now;
    if (upload) {
      // The city the room was made from: time starts where it stands.
      this.allowed = snap.meta.tick;
      this.seq = snap.meta.seq;
      this.info.cityName = snap.meta.cityName;
      p.joining = false;
      p.tick = snap.meta.tick;
      p.conn?.send({ t: 'ev', list: [], allow: this.allowed });
      this.choosePacer();
      this.broadcastRoom();
    } else this.setSettle(null);
    for (const [id, reason] of [...this.waiting]) {
      const w = this.players.get(id);
      if (w) this.sendSnapshot(w, snap, reason);
    }
    this.broadcastPlayers();
    // What the host allowed while the city was on its way.
    const { perms, spendLimit, customBuildings } = this.info.rules;
    if (upload && (Object.keys(perms).length || spendLimit !== null || customBuildings === false))
      this.orderRules();
    if (keep) this.saveMeta();
  }

  // ---------------------------------------------------------------- out of step

  /** Compare a player's hourly checksum with the pacer's; resync whoever disagrees with the pacer. */
  private checkSum(p: Player, tick: number, sum: string): void {
    let at = this.sums.get(tick);
    if (!at) {
      at = new Map();
      this.sums.set(tick, at);
      if (this.sums.size > KEEP_SUMS) this.sums.delete(this.sums.keys().next().value!);
    }
    at.set(p.id, sum);
    const ref = at.get(this.info.pacer);
    if (ref === undefined) return;
    for (const [id, s] of at) {
      if (id === this.info.pacer || s === ref) continue;
      const q = this.players.get(id);
      if (!q?.conn || this.waiting.has(id) || q.joining) continue;
      // Both sides' recent sums go with it, for the desync reports the two pages file (M41).
      const sums: [number, string, string][] = [];
      for (const [t, m] of this.sums) {
        const a = m.get(this.info.pacer);
        const b = m.get(id);
        if (a !== undefined && b !== undefined && t <= tick) sums.push([t, a, b]);
      }
      this.broadcast({
        t: 'resync',
        player: id,
        text: `${q.name}'s game fell out of step; catching up`,
        tick,
        pacer: this.info.pacer,
        sums,
      });
      q.joining = true;
      this.serveSnapshot(q, 'resync');
      this.broadcastPlayers();
    }
  }
}

/** A store in memory (the local relay's default, a host's browser, tests). */
export class MemoryStore implements RoomStore {
  meta: RoomMeta | null = null;
  /** Events since the stored snapshot, in order. */
  events: Stamped[] = [];
  snapshot: StoredSnapshot | null = null;
  /** Rows written and read, as a Durable Object's SQLite counts them (`relay/sqlStore.ts`). */
  rowsWritten = 0;
  rowsRead = 0;
  /** The rows the events are kept in: each batch's first and last sequence number. */
  private batches: { first: number; last: number }[] = [];
  loadMeta() {
    this.rowsRead++;
    return this.meta ? (JSON.parse(JSON.stringify(this.meta)) as RoomMeta) : null;
  }
  saveMeta(meta: RoomMeta) {
    this.rowsWritten++;
    this.meta = JSON.parse(JSON.stringify(meta)) as RoomMeta;
  }
  loadEvents() {
    this.rowsRead += this.batches.length;
    return this.events.slice();
  }
  appendEvents(list: Stamped[]) {
    if (!list.length) return;
    this.rowsWritten++;
    this.events.push(...list);
    this.batches.push({ first: list[0]!.seq, last: list.at(-1)!.seq });
  }
  saveSnapshot(s: StoredSnapshot) {
    // Each part upserted, old parts past the new count deleted, its description, and every batch
    // it holds whole deleted.
    const old = this.snapshot?.parts.length ?? 0;
    const whole = this.batches.filter((b) => b.last <= s.meta.seq).length;
    this.rowsWritten += s.parts.length + Math.max(0, old - s.parts.length) + 1 + whole;
    this.batches = this.batches.filter((b) => b.last > s.meta.seq);
    this.snapshot = s;
    this.events = this.events.filter((e) => e.seq > s.meta.seq);
  }
  loadSnapshot() {
    if (this.snapshot) this.rowsRead += this.snapshot.parts.length + 1;
    return this.snapshot;
  }
  deleteAll() {
    this.meta = null;
    this.events = [];
    this.batches = [];
    this.snapshot = null;
  }
}
