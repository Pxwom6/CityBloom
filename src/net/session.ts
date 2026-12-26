/**
 * A player's side of a room (M30): says hello, loads the city from a snapshot (or uploads it when
 * making the room), feeds the room's events to the sim, reports progress and hourly checksums,
 * keeps time when it's this game's turn to, sends commands and hands their results back, and
 * reconnects after a dropped connection without a reload. The same class drives a real game's
 * worker and a headless test player.
 */
import type { Command, CommandResult } from '../sim/commands';
import type { Applied } from '../sim/lockstep';
import { SPEED_TICKS_PER_SECOND } from '../sim/time';
import {
  COMMAND_RATE,
  MAX_CLOCK_STEP,
  MAX_PAPER,
  MAX_SPEND_LIMIT,
  PROTOCOL_VERSION,
  type AdminAction,
  type ClientMsg,
  type CreateRoom,
  type PlayerInfo,
  type Presence,
  type RoomInfo,
  type RoomMsg,
  type ModelPartMsg,
  type Speed,
} from '../../relay/protocol';
import type { SharedMessage } from '../client/simClient';
import type { SimDriver } from './driver';
import { TokenBucket } from '../../relay/limits';
import { permsOf, setPerms, type Permission } from '../sim/rules';
import { MATCH } from '../data/match';
import { KeepUp } from './keepUp';
import type { Link } from './link';
import type { StreetMsg } from '../../relay/street';
import { StreetBox } from './streetLine';
import { decodeSnapshot, encodeSnapshot, SnapshotAssembler } from './snapshot';

export type SessionState = 'connecting' | 'joining' | 'playing' | 'reconnecting' | 'closed';

export interface SessionOptions {
  name: string;
  color: number;
  /** Make the room from the city the driver holds. */
  create?: CreateRoom;
  /** Come back as this player (a reloaded page), asking for the city afresh. */
  rejoin?: { id: number; secret: string };
  /** How often to report progress, and how often the pacer moves time (ms). */
  statusEvery?: number;
  clockEvery?: number;
  /** Is this game in front? (Background tabs don't keep time.) */
  visible?: () => boolean;
  now?: () => number;
  /** Game ticks a second at each speed (tests run the city faster than any player would). */
  ticksPerSecond?: readonly number[];
  /**
   * Stop reconnecting after this many tries in a row that couldn't reach the room (F10): a room in
   * the host's browser is gone once the host has, so a guest isn't left on "Reconnecting…" for ever.
   */
  giveUpAfter?: number;
}

/** What a guest sees when the room in the host's browser has gone with it (F10). */
export const HOST_GONE =
  'The host’s game has closed, and the room with it: it ran in their browser. This copy of the city is yours to play on your own.';

/** What a player is told of a command the room never got, and of one nobody can answer for (`Waiting`). */
export const NOT_REACHED = 'The connection dropped before this reached the room: try it again';
const NO_ANSWER = 'before the room answered: see whether it’s there, and try again if not';

/** How long a command may go unanswered after a fresh copy of the city, which may hold it already (ms). */
const COPY_WAIT = 5_000;
/** A change of the host's the room hasn't shown yet is asked again this often (ms), this many times. */
const ASK_AGAIN = 1_500;
const ASK_TRIES = 6;

/** A command sent to the room and not yet done here. */
interface Waiting {
  resolve(r: CommandResult): void;
  /** The room has ordered it: this game's sim will say how it went. */
  ordered: boolean;
  /** Its number, once the room has ordered it. */
  seq?: number;
  /** The connection it was sent on has gone. */
  dropped?: true;
  /**
   * When a fresh copy of the city was loaded over this one (ms). The command may be in that copy, whose
   * events are never applied here, so nothing will say.
   */
  copied?: number;
}

const samePerms = (a: readonly Permission[], b: readonly Permission[]): boolean =>
  a.length === b.length && a.every((p) => b.includes(p));

export interface NetNotice {
  text: string;
  kind: 'info' | 'warn' | 'chat';
  from?: number;
}

/**
 * How many game ticks the pacer lets the city run ahead of the furthest player: four seconds of play, at any
 * speed. (Whoever is slower than that player is late on their own: `KeepUp`, `relay/late.ts`.)
 */
export function leadTicks(speed: Speed, tps: readonly number[] = SPEED_TICKS_PER_SECOND): number {
  return tps[speed]! * 4;
}

/**
 * Does the pacer keep time within its lead of this player? Anyone in step whose game is in front, and
 * (M49) a player catching up while the room holds the city for them.
 */
/**
 * How far ahead of a player catching up the pacer may run (ticks, M49): inside the room's reach for
 * being in step (`CAUGHT_UP`, 120), so a held joiner always gets there.
 */
export const CATCH_UP_LEAD = 60;

/** How a player's connection is, in the players' list; `behind`: their game is late. */
export type LineState = 'good' | 'slow' | 'behind' | 'lost';
/** What makes it one or the other (ms; `behind` in seconds of play). */
const LINE = { askEvery: 10_000, slow: 450, quiet: 2500, lost: 8000, behind: 1.5, late: 4 } as const;

export function waitedFor(p: PlayerInfo): boolean {
  return p.online && p.visible && (!p.joining || !!p.catchUp);
}

export class RoomSession {
  state: SessionState = 'connecting';
  you = 0;
  private secret = '';
  room: RoomInfo | null = null;
  players: PlayerInfo[] = [];
  /** The last event received, and how far the room lets the sims run. */
  lastSeq = -1;
  allowed = 0;
  /** Why the session ended, if it did. */
  error: string | null = null;
  /** The room has nobody by this player's name to come back to: removed by the host, or the room is gone. */
  gone = false;
  /** Who the city is waiting for, if anyone ("Waiting for Sam…"). */
  waitingFor: string | null = null;

  private link: Link | null = null;
  private chain: Promise<void> = Promise.resolve();
  private assembler = new SnapshotAssembler();
  /**
   * The next command's number. Not from 1: a player back in a later page is sent the events of the one
   * before too, and theirs would answer for this page's.
   */
  private nextRef = 1 + Math.floor(Math.random() * 1e9);
  private pending = new Map<number, Waiting>();
  /** Commands as the room takes them, a shade slower, and those waiting their turn to go. */
  private cmds: TokenBucket;
  private queue: { ref: number; cmd: Command }[] = [];
  private queueTimer: ReturnType<typeof setTimeout> | null = null;
  /** Back in the room with the events missed on their way: what isn't among them never got there. */
  private missed = false;
  /** The room as it last said, and what the host has asked players may do that it hasn't shown yet. */
  private said: RoomInfo | null = null;
  private asked = new Map<number, { perms: Permission[]; at: number; tries: number }>();
  /** Players who came in while this one was here, still loading the city; and any being caught up. */
  private newcomers = new Set<number>();
  private resynced = new Set<number>();
  /** Lines of chat, as the room takes them (one a second, three at once), a shade slower. */
  private lines: TokenBucket;
  private sums: [number, string][] = [];
  /** The snapshot this game's city came from (`SnapshotMeta.seq`; -2: none, it made the room). */
  private copy = -2;
  private lastStatus = { tick: -1, at: 0, visible: true };
  /** The line to the room: when it was last heard, a question out on it, and how long the last answer took (ms). */
  private heardAt = 0;
  private askedAt = 0;
  private trip: number | null = null;
  private clockAcc = 0;
  /**
   * How far this game, keeping time, has asked the room to let the city go. The room's answer to the last word
   * can be on its way still when the next is due (a slow line): reckoned from the answer, the time between was
   * lost, and the whole city ran a quarter slow.
   */
  private clockAt = 0;
  private keepUp = new KeepUp();
  private lastClock = 0;
  private lastAllowAt = 0;
  private timers: ReturnType<typeof setInterval>[] = [];
  private unsub: (() => void) | null = null;
  private retry = 0;
  /** Tries in a row that couldn't reach the room (`giveUpAfter`). */
  private misses = 0;
  private started: { resolve: () => void; reject: (e: Error) => void } | null = null;
  private readonly now: () => number;
  /** Messages this player sent and their bytes (the network budget). */
  sent = { messages: 0, bytes: 0 };
  received = { messages: 0, bytes: 0 };

  /** Where the others are and what they're doing (M31), with when it was heard (ms). */
  readonly presence = new Map<number, Presence & { heard: number }>();
  /** Friends down in the street (Step Inside). */
  readonly street = new StreetBox();
  onPing: ((from: number, at: [number, number]) => void) | null = null;
  /** A quick reaction from another player, by its place in `MATCH.emotes`. */
  onCheer: ((from: number, e: number) => void) | null = null;
  /** The room says a player fell out of step (M41: the page files a desync report). */
  onResync: ((m: Extract<RoomMsg, { t: 'resync' }>) => void) | null = null;
  onChange: (() => void) | null = null;
  onNotice: ((n: NetNotice) => void) | null = null;
  /** Every command the room ordered, once this sim applied it (for "who did what"). */
  onApplied: ((a: Applied) => void) | null = null;
  /** Players' own models (M46): another page lacks one; a part of one this page asked for. */
  onModelNeed: ((from: number, hash: string) => void) | null = null;
  onModelPart: ((m: ModelPartMsg & { from: number }) => void) | null = null;
  /** The town's paper (City Life): an issue another page printed, and a page asking for those since a month. */
  onPaper: ((from: number, data: string) => void) | null = null;
  onPaperNeed: ((from: number, since: number) => void) | null = null;

  constructor(
    private readonly driver: SimDriver,
    private readonly connect: () => Promise<Link>,
    private readonly opts: SessionOptions,
  ) {
    this.now = opts.now ?? (() => performance.now());
    this.tps = opts.ticksPerSecond ?? SPEED_TICKS_PER_SECOND;
    this.lines = new TokenBucket(0.9, 3, this.now());
    this.cmds = new TokenBucket(COMMAND_RATE.rate * 0.95, COMMAND_RATE.burst - 5, this.now());
    if (opts.rejoin) {
      this.you = opts.rejoin.id;
      this.secret = opts.rejoin.secret;
    }
  }

  /** Who this player is in the room (to rejoin after a reload). */
  get credentials(): { id: number; secret: string } | null {
    return this.you ? { id: this.you, secret: this.secret } : null;
  }

  private readonly tps: readonly number[];

  /** Connect and get into the city; resolves once this game is playing, rejects with the reason. */
  start(): Promise<void> {
    this.unsub = this.driver.onShared((m) => this.fromSim(m));
    const p = new Promise<void>((resolve, reject) => (this.started = { resolve, reject }));
    void this.open(!!this.opts.rejoin);
    // A second between progress reports and half a second between clock moves: well inside the
    // four-second lead, and few enough messages for an online room's free plan (M33).
    this.timers.push(setInterval(() => this.statusTick(), this.opts.statusEvery ?? 1000));
    this.timers.push(setInterval(() => this.clockTick(), this.opts.clockEvery ?? 500));
    this.timers.push(setInterval(() => this.askLine(), LINE.askEvery));
    if (typeof window !== 'undefined') {
      window.addEventListener?.('online', this.woken);
      window.document?.addEventListener?.('visibilitychange', this.woken);
    }
    return p;
  }

  get me(): PlayerInfo | undefined {
    return this.players.find((p) => p.id === this.you);
  }

  get isHost(): boolean {
    return !!this.me?.host;
  }

  /** Ask the room for a word back, to know how long the way there and back is. (It answers in its sleep.) */
  private askLine(): void {
    if (!this.link || this.state !== 'playing' || this.askedAt || !(this.opts.visible?.() ?? true)) return;
    this.askedAt = this.now();
    this.link.send('ping');
  }

  /**
   * How a player's connection is, for the players' list: this one's own by how long the room takes to answer
   * and how long it has been silent, the others' by how far their game is behind the city.
   */
  lineOf(p: PlayerInfo): LineState | null {
    if (!p.online || this.state === 'closed') return null;
    const tps = this.pacedAt;
    if (p.id === this.you) {
      if (this.state !== 'playing' && this.state !== 'joining') return 'lost';
      const quiet = this.now() - this.heardAt;
      // (A city standing still says nothing by itself; one that runs, twice a second.)
      const silent = tps > 0 || (this.askedAt && this.trip !== null) ? quiet : 0;
      if (silent > LINE.lost) return 'lost';
      if (silent > LINE.quiet || (this.trip ?? 0) > LINE.slow) return 'slow';
    }
    const left = tps > 0 && !p.joining ? this.keepUp.left(p.id) : 0;
    return left > LINE.late ? 'behind' : left > LINE.behind ? 'slow' : 'good';
  }

  /** How far this game is behind the city (seconds of play at the speed it goes), once that is worth saying. */
  get late(): number {
    if (this.state !== 'playing' || !this.room) return 0;
    const s = (this.allowed - this.driver.tick) / (this.pacedAt || this.tps[1]!);
    return s > LINE.late ? Math.round(s) : 0;
  }

  get isPacer(): boolean {
    return !!this.room && this.room.pacer === this.you;
  }

  private changed(): void {
    this.onChange?.();
  }

  private notice(text: string, kind: NetNotice['kind'] = 'info', from?: number): void {
    this.onNotice?.({ text, kind, ...(from ? { from } : {}) });
  }

  private async open(rejoin: boolean): Promise<void> {
    try {
      const link = await this.connect();
      if (this.state === 'closed') return link.close();
      this.link = link;
      link.onmessage = (t) => {
        // (A line given up for dead may still bring something: this player is back on another, or will be.)
        if (this.link !== link) return;
        this.received.messages++;
        this.received.bytes += t.length;
        this.heardAt = this.now();
        if (t === 'pong') return;
        let m: RoomMsg;
        try {
          m = JSON.parse(t) as RoomMsg;
        } catch {
          return;
        }
        this.chain = this.chain
          .then(() => this.receive(m))
          .catch((err: unknown) => this.fail(err instanceof Error ? err.message : String(err)));
      };
      link.onpong = () => {
        this.heardAt = this.now();
        if (this.askedAt) this.street.clock.trip((this.trip = this.now() - this.askedAt));
        this.askedAt = 0;
      };
      // After any messages still being handled (an error comes just before its close).
      link.onclose = (why) => {
        this.chain = this.chain.then(() => (this.link === link ? this.dropped(why) : undefined));
      };
      this.retry = 0;
      this.send({
        t: 'hello',
        v: PROTOCOL_VERSION,
        name: this.opts.name,
        color: this.opts.color,
        ...(this.opts.create && !rejoin ? { create: this.opts.create } : {}),
        ...(rejoin
          ? {
              rejoin: {
                id: this.you,
                secret: this.secret,
                ...(this.loadedOnce ? { seq: this.lastSeq, allow: this.allowed } : { seq: -2 }),
              },
            }
          : {}),
      });
    } catch (err) {
      if (rejoin && this.loadedOnce) {
        if (this.opts.giveUpAfter && ++this.misses >= this.opts.giveUpAfter) return this.fail(HOST_GONE);
        return this.dropped(err instanceof Error ? err.message : String(err));
      }
      this.fail(`Couldn't reach the room (${err instanceof Error ? err.message : String(err)})`);
    }
  }

  private dropped(why: string): void {
    this.link = null;
    this.street.hear({ t: 'gone' });
    this.askedAt = 0;
    this.clockAt = 0;
    if (this.state === 'closed') return;
    // (Those still waiting to go are told so with the rest: the city may have changed by the time the line is back.)
    this.queue = [];
    for (const w of this.pending.values()) if (!w.ordered) w.dropped = true;
    if (!this.you) return this.fail(`The connection closed: ${why}`);
    if (this.state !== 'reconnecting') this.notice('Reconnecting…', 'warn');
    this.state = 'reconnecting';
    this.changed();
    const wait = Math.min(15_000, 500 * 2 ** this.retry++);
    this.tryAgain = setTimeout(() => {
      this.tryAgain = null;
      if (this.state === 'reconnecting') void this.open(true);
    }, wait);
  }

  /** The next try to get back into the room, while one is waited for. */
  private tryAgain: ReturnType<typeof setTimeout> | null = null;

  /**
   * Back on the page, or on a network: the next try is made now. (The tries of a page out of sight come ever
   * further apart, and its player sat looking at "Reconnecting…" for what was left of the last wait.)
   */
  wake(): void {
    if (this.state !== 'reconnecting' || !this.tryAgain || !(this.opts.visible?.() ?? true)) return;
    clearTimeout(this.tryAgain);
    this.tryAgain = null;
    this.retry = 0;
    void this.open(true);
  }
  private readonly woken = (): void => this.wake();

  private fail(text: string): void {
    if (this.state === 'closed') return;
    this.state = 'closed';
    this.error = text;
    this.started?.reject(new Error(text));
    this.started = null;
    this.stopTimers();
    // Removed, or the room closed: the city on screen is this player's own now (F9), not one still
    // waiting for a room that will never move it on.
    this.unsub?.();
    this.unsub = null;
    this.driver.unshare();
    this.settle(() => 'Not connected to the room');
    this.changed();
  }

  /** Answer the commands `why` has a reason for: nothing else will. */
  private settle(why: (w: Waiting) => string | null): number {
    let n = 0;
    for (const [ref, w] of [...this.pending]) {
      const reason = why(w);
      if (reason === null) continue;
      this.pending.delete(ref);
      w.resolve({ ok: false, reason });
      n++;
    }
    return n;
  }

  private stopTimers(): void {
    if (typeof window !== 'undefined') {
      window.removeEventListener?.('online', this.woken);
      window.document?.removeEventListener?.('visibilitychange', this.woken);
    }
    for (const t of this.timers) clearInterval(t);
    this.timers = [];
    if (this.queueTimer) clearTimeout(this.queueTimer);
    this.queueTimer = null;
    this.queue = [];
  }

  private send(m: ClientMsg): void {
    if (!this.link) return;
    const t = JSON.stringify(m);
    this.sent.messages++;
    this.sent.bytes += t.length;
    this.link.send(t);
  }

  private playing(): void {
    this.misses = 0;
    if (this.state !== 'playing') {
      const back = this.state === 'reconnecting';
      this.state = 'playing';
      if (back) this.notice('Back in the room');
      this.started?.resolve();
      this.started = null;
      this.changed();
    }
  }

  // ---------------------------------------------------------------- from the room

  private async receive(m: RoomMsg): Promise<void> {
    // Left while messages waited behind a copy being opened: a welcome among them had this player back in the
    // room with nobody at the page (the city stood still for the others, waiting for them), and a copy took
    // the place of the city they had just been left with, waiting for a room that would never move it on.
    if (this.state === 'closed') return;
    switch (m.t) {
      case 'welcome':
        this.you = m.you;
        this.secret = m.secret;
        this.takeRoom(m.room);
        for (const p of m.players)
          if (p.joining && p.id !== m.you && !this.players.some((x) => x.id === p.id))
            this.newcomers.add(p.id);
        this.players = m.players;
        this.missed = m.join === 'events';
        if (m.join === 'upload') {
          // An older room starts every city at 1×: at the speed this one had, before its time moves.
          const speed = this.opts.create?.speed;
          if (speed !== undefined && m.room.speed !== speed) this.setSpeed(speed);
          this.upload();
        } else if (m.join === 'snapshot') {
          this.copyGone();
          this.state = 'joining';
          this.changed();
        } else this.playing();
        return;
      case 'ev':
        for (const e of m.list) {
          if (e.seq > this.lastSeq) this.lastSeq = e.seq;
          const w =
            e.ev.kind === 'cmd' && e.ev.by === this.you ? this.pending.get(e.ev.ref ?? -1) : undefined;
          if (w) {
            w.ordered = true;
            w.seq = e.seq;
          }
        }
        if (this.missed) {
          // Everything ordered while the line was down is in this message: the rest never arrived.
          this.missed = false;
          if (this.settle((w) => (w.dropped && !w.ordered && w.copied === undefined ? NOT_REACHED : null)))
            this.notice('What you did as the connection dropped didn’t reach the room: try it again', 'warn');
        }
        if (m.allow !== this.allowed) this.lastAllowAt = this.now();
        this.allowed = m.allow;
        this.driver.stamped(m.list, m.allow);
        if (this.state === 'joining' && this.loadedOnce) this.playing();
        return;
      case 'snap': {
        const parts = this.assembler.add(m.meta, m.part, m.data);
        if (!parts) return;
        const snap = decodeSnapshot(parts);
        await this.driver.loadShared(snap, this.you, m.reason === 'resync' || this.loadedOnce);
        // (`state` may have changed meanwhile, whatever the compiler makes of it.)
        if ((this.state as string) === 'closed') return this.driver.unshare();
        this.lastSeq = snap.seq;
        this.copy = snap.seq;
        this.loadedOnce = true;
        // Sums not yet sent are of the copy that's gone: held against the others', they said this game had
        // fallen out of step the moment it was back in it.
        this.sums = [];
        // What was sent before may be in this copy, and then no event of it will follow. (What the room had
        // ordered by then is, however it went: `inCopy`, for whoever shows it by the city itself.)
        const unsent = new Set(this.queue.map((q) => q.ref));
        for (const [ref, w] of [...this.pending]) {
          if (unsent.has(ref)) continue;
          if (w.ordered && w.seq !== undefined && w.seq <= snap.seq) {
            this.pending.delete(ref);
            const reason = `Your game was caught up with the others ${NO_ANSWER}`;
            w.resolve({ ok: false, reason, info: { inCopy: true } });
            continue;
          }
          w.ordered = false;
          w.copied = this.now();
        }
        return;
      }
      case 'players': {
        const before = new Map(this.players.map((p) => [p.id, p]));
        this.players = m.list;
        for (const p of m.list) if (!p.online) this.presence.delete(p.id);
        for (const p of m.list) {
          const was = before.get(p.id);
          if (p.id === this.you) continue;
          if (!was) {
            if (p.joining) this.newcomers.add(p.id);
            continue;
          }
          if (was.online && !p.online) {
            this.newcomers.delete(p.id);
            this.resynced.delete(p.id);
            this.notice(`${p.name} left`);
          } else if (!was.online && p.online) this.notice(`${p.name} is back`);
          // In step with the city: somebody new has joined; one who fell out of step is back in it (one
          // who came back was said to be already).
          if (was.joining && !p.joining && p.online) {
            if (this.newcomers.delete(p.id)) this.notice(`${p.name} joined`);
            else if (this.resynced.delete(p.id)) this.notice(`${p.name} is back in step`);
          }
        }
        this.changed();
        return;
      }
      case 'here': {
        const { t: _t, from, ...rest } = m;
        this.presence.set(from, { ...rest, heard: this.now() });
        return;
      }
      case 'ping':
        this.onPing?.(m.from, m.at);
        return;
      case 'cheer':
        this.onCheer?.(m.from, m.e);
        return;
      case 'st':
      case 'sg':
        this.street.hear(m);
        return;
      case 'mneed':
        this.onModelNeed?.(m.from, m.hash);
        return;
      case 'mpart':
        this.onModelPart?.(m);
        return;
      case 'paper':
        this.onPaper?.(m.from, m.data);
        return;
      case 'pneed':
        this.onPaperNeed?.(m.from, m.since);
        return;
      case 'ticks':
        for (const [id, tick, back] of m.ticks) {
          const p = this.players.find((x) => x.id === id);
          if (!p) continue;
          p.tick = tick;
          this.keepUp.note(
            id,
            tick,
            back ?? null,
            Math.max(this.allowed, this.clockAt),
            this.pacedAt,
            this.now(),
          );
        }
        return;
      case 'room':
        this.takeRoom(m.room);
        this.changed();
        return;
      case 'resync':
        try {
          this.onResync?.(m);
        } catch {
          /* a report is never worth breaking the catching-up for */
        }
        this.notice(m.player === this.you ? 'Your game fell out of step; catching up' : m.text, 'warn');
        if (m.player === this.you) {
          this.copyGone();
          this.state = 'joining';
          this.changed();
        } else this.resynced.add(m.player);
        return;
      case 'refused': {
        const w = this.pending.get(m.ref);
        this.pending.delete(m.ref);
        w?.resolve({ ok: false, reason: m.reason });
        return;
      }
      case 'chat':
        this.notice(m.text, 'chat', m.from);
        return;
      case 'notice':
        this.notice(m.text);
        return;
      case 'error':
        this.gone = m.code === 'kicked' || m.code === 'no-room' || m.code === 'closed';
        this.fail(m.text);
        this.link?.close();
        return;
    }
  }

  private loadedOnce = false;

  /**
   * The room is sending a fresh copy of the city, which may be the very one this game came from (all that a room
   * whose server crashed has kept): what is said of the game that goes, until it is in, is said of neither.
   */
  private copyGone(): void {
    this.copy = -2;
    this.sums = [];
  }

  /** Making the room: this game shares its city, which sends it up as the room's first snapshot. */
  private upload(): void {
    this.loadedOnce = true;
    this.state = 'joining';
    this.driver.share(this.you, -1);
  }

  // ---------------------------------------------------------------- from the sim

  private fromSim(m: SharedMessage): void {
    switch (m.type) {
      case 'checksum':
        this.sums.push([m.tick, m.sum]);
        if (this.sums.length > 64) this.sums.shift();
        return;
      case 'applied':
        for (const a of m.list) {
          if (a.ev.kind !== 'cmd') continue;
          if (a.ev.by === this.you && a.ev.ref !== undefined) {
            const w = this.pending.get(a.ev.ref);
            this.pending.delete(a.ev.ref);
            w?.resolve(a.result!);
          }
          try {
            this.onApplied?.(a);
          } catch {
            /* what the page shows of it; the next commands' results still go back */
          }
        }
        return;
      case 'snapshot': {
        const id = m.reason === 'upload' ? `${this.you}-up` : `${this.you}-${m.tick}`;
        let snap: ReturnType<typeof encodeSnapshot>;
        try {
          snap = encodeSnapshot(m.snapshot, id);
        } catch (err) {
          // Past the cap no room would take it (F8): say so, rather than leave everyone waiting.
          this.fail(err instanceof Error ? err.message : String(err));
          this.link?.close();
          return;
        }
        snap.parts.forEach((data, part) => this.send({ t: 'snap', meta: snap.meta, part, data }));
        return;
      }
      case 'late':
        // An event for a tick already passed: this game can't agree any more. The hourly checksum
        // will show it within the hour and the room will resync it. Nothing here will say how it went.
        this.settle((w) => (w.seq === m.seq ? `Your game fell out of step ${NO_ANSWER}` : null));
        return;
      case 'monthHashes':
        return;
    }
  }

  // ---------------------------------------------------------------- timers

  private statusTick(): void {
    if (!this.link || (this.state !== 'playing' && this.state !== 'joining')) return;
    const tick = this.driver.tick;
    const visible = this.opts.visible?.() ?? true;
    const now = this.now();
    const back = Math.max(0, this.allowed - tick);
    this.keepUp.note(this.you, tick, back, Math.max(this.allowed, this.clockAt), this.pacedAt, now);
    const quiet = tick === this.lastStatus.tick && visible === this.lastStatus.visible && !this.sums.length;
    // Who the city waits for, also while it stands still waiting for them (M49: a held joiner).
    this.updateWaiting(now);
    // Commands a fresh copy of the city may hold already: nobody will say any more.
    this.settle((w) =>
      w.copied !== undefined && !w.ordered && now - w.copied > COPY_WAIT
        ? `${w.dropped ? 'The connection dropped' : 'Your game was caught up with the others'} ${NO_ANSWER}`
        : null,
    );
    this.askAgain(now);
    // Report while the city runs; when it stands still, only a keep-alive now and then, which an
    // online room answers without waking up.
    // While joining, keep the room hearing from us (it checks on a stalled snapshot as messages come).
    // So does a player the room still counts as catching up (M49: its hold ends on a message), and one whose
    // city stands still though its time runs: the room stops waiting for whoever says nothing at all.
    const catching = this.players.some((p) => p.id === this.you && p.joining);
    const held = (this.room?.speed ?? 0) > 0;
    if (quiet && (this.state === 'joining' || catching || held) && now - this.lastStatus.at > 2000) {
      this.lastStatus.at = now;
      this.send({ t: 'status', tick, visible, copy: this.copy });
      return;
    }
    if (quiet) {
      if (now - this.lastStatus.at > 25_000) {
        this.lastStatus.at = now;
        this.link.send('ping');
      }
      return;
    }
    this.lastStatus = { tick, at: now, visible };
    const sums = this.sums.splice(0);
    this.send({ t: 'status', tick, visible, copy: this.copy, back, ...(sums.length ? { sums } : {}) });
  }

  /** The pacer moves time on, at the room's speed, never more than a lead ahead of the furthest player. */
  private clockTick(): void {
    const now = this.now();
    const room = this.room;
    if (!room || !this.isPacer || room.speed === 0 || this.state !== 'playing' || !this.link) {
      this.lastClock = now;
      this.clockAcc = 0;
      this.clockAt = 0;
      return;
    }
    const waited = this.players.filter((p) => p.id === this.you || waitedFor(p));
    const pace = this.keepUp.pace(waited.filter((p) => !p.joining).map((p) => p.id));
    this.clockAcc += ((now - this.lastClock) / 1000) * this.tps[room.speed]! * pace;
    this.lastClock = now;
    const n = Math.floor(this.clockAcc);
    if (n < 1) return;
    let furthest = this.driver.tick;
    let catching = Infinity;
    // Not waited for: games in a background tab (the browser slows them right down), and players
    // catching up once the room's hold for them is over (M49); they catch up when they come back.
    for (const p of waited) {
      if (p.id === this.you) continue;
      // A player catching up is waited for closer, so they come within the room's in-step reach.
      if (p.joining) catching = Math.min(catching, p.tick);
      else furthest = Math.max(furthest, Math.min(p.tick, this.allowed));
    }
    const lead = leadTicks(room.speed, this.tps);
    const from = Math.max(this.allowed, this.clockAt);
    const target = Math.min(
      from + n,
      furthest + lead,
      catching + Math.min(lead, CATCH_UP_LEAD),
      this.allowed + MAX_CLOCK_STEP,
    );
    if (target <= from) {
      // Waiting: don't bank the time, or the city would race to catch up afterwards.
      this.clockAcc = Math.min(this.clockAcc, 2);
      return;
    }
    this.clockAcc -= target - from;
    this.clockAt = target;
    this.lastAllowAt = now;
    this.send({ t: 'clock', allow: target });
  }

  /** The ticks a second the room's speed asks for. */
  private get pacedAt(): number {
    return this.tps[this.room?.speed ?? 0]!;
  }

  private updateWaiting(now: number): void {
    const speed = this.room?.speed ?? 0;
    let who: string | null = null;
    if (speed > 0 && this.state === 'playing' && now - this.lastAllowAt > 1500) {
      // Only a player catching up is waited for (M49).
      let slow: PlayerInfo | null = null;
      for (const p of this.players)
        if (waitedFor(p) && p.joining && p.id !== this.you && (!slow || p.tick < slow.tick)) slow = p;
      const reach = Math.min(leadTicks(speed, this.tps), CATCH_UP_LEAD);
      if (slow && slow.tick < this.allowed - reach / 2) who = slow.name;
      // Or the word of whoever keeps the time.
      const keeper = this.players.find((p) => p.id === this.room!.pacer);
      if (!who && keeper && keeper.id !== this.you && now - this.lastAllowAt > 4000) who = keeper.name;
    }
    if (who !== this.waitingFor) {
      this.waitingFor = who;
      this.changed();
    }
  }

  // ---------------------------------------------------------------- the player's actions

  /** Send a command for the room to order; resolves with the sim's result once applied here. */
  command(cmd: Command): Promise<CommandResult> {
    return this.order(cmd).answer;
  }

  /** The same, with the number it goes under (`Stamped.ev.ref`; 0: there was no line to send it on). */
  order(cmd: Command): { ref: number; answer: Promise<CommandResult> } {
    if (!this.link || this.state === 'closed')
      return {
        ref: 0,
        answer: Promise.resolve({
          ok: false,
          reason: this.state === 'reconnecting' ? 'Reconnecting…' : 'Not connected to the room',
        }),
      };
    const ref = this.nextRef++;
    const answer = new Promise<CommandResult>((resolve) => {
      this.pending.set(ref, { resolve, ordered: false });
      this.queue.push({ ref, cmd });
      if (!this.queueTimer) this.sendCommands();
    });
    return { ref, answer };
  }

  /** Send the commands waiting, in order, as fast as the room takes them: it refuses what comes faster. */
  private sendCommands(): void {
    this.queueTimer = null;
    while (this.queue.length && this.cmds.take(this.now())) {
      const { ref, cmd } = this.queue.shift()!;
      this.send({ t: 'cmd', ref, cmd: cmd as unknown as { type: string } });
    }
    if (this.queue.length)
      this.queueTimer = setTimeout(() => this.sendCommands(), this.cmds.wait(this.now()) + 1);
  }

  /** Tell the others where this player is and what they're doing (the caller keeps it sparing). */
  sendPresence(p: Presence): void {
    if (this.state === 'playing') this.send({ t: 'here', ...p });
  }

  ping(at: [number, number]): void {
    this.send({ t: 'ping', at });
  }

  /** Down in the street: where this player is, and the games there (`src/street/mates` keeps it sparing). */
  sendStreet(m: StreetMsg): void {
    if (this.state === 'playing') this.send(m);
  }

  setSpeed(speed: Speed): void {
    this.send({ t: 'speed', speed });
  }

  private cheeredAt = -Infinity;
  /** A quick reaction for the others. False while the room wouldn't take another so soon. */
  cheer(e: number): boolean {
    const now = this.now();
    if (!this.link || this.state !== 'playing' || now - this.cheeredAt < MATCH.emoteEveryMs) return false;
    this.cheeredAt = now;
    this.send({ t: 'cheer', e });
    return true;
  }

  /**
   * Say something. False when it didn't go (the line is down, or it's faster than the room takes lines):
   * the box keeps what was typed.
   */
  chat(text: string): boolean {
    if (!this.link || this.state !== 'playing' || !this.lines.take(this.now())) return false;
    this.send({ t: 'chat', text });
    return true;
  }

  /**
   * The host: what a player may do (M31). The whole list goes each time, so the host's own latest stands
   * here (`room`) until the room shows it: a box clicked before the room has answered the last click
   * would otherwise be worked out from the list before it, and put that one back.
   */
  setPermissions(player: number, perms: Permission[]): void {
    this.asked.set(player, { perms: [...perms], at: this.now(), tries: 1 });
    this.send({ t: 'rules', player, perms });
    this.showAsked();
    this.changed();
  }

  /** The room as it says it is, with what the host has asked for since on top. */
  private takeRoom(room: RoomInfo): void {
    this.said = room;
    for (const [id, a] of this.asked) if (samePerms(permsOf(room.rules, id), a.perms)) this.asked.delete(id);
    this.showAsked();
  }

  private showAsked(): void {
    const room = this.said;
    if (!room || !this.asked.size) {
      this.room = room;
      return;
    }
    const rules = JSON.parse(JSON.stringify(room.rules)) as RoomInfo['rules'];
    for (const [id, a] of this.asked) setPerms(rules, id, a.perms);
    this.room = { ...room, rules };
  }

  /** The room turned a change away (too many at once) or never got it: asked again, then given up. */
  private askAgain(now: number): void {
    for (const [player, a] of [...this.asked]) {
      if (now - a.at < ASK_AGAIN) continue;
      if (this.said && samePerms(permsOf(this.said.rules, player), a.perms)) this.asked.delete(player);
      else if (a.tries >= ASK_TRIES) {
        this.asked.delete(player);
        const who = this.players.find((p) => p.id === player)?.name ?? 'that player';
        this.notice(`The room didn’t take the change to what ${who} may do: try it again`, 'warn');
      } else {
        a.tries++;
        a.at = now;
        this.send({ t: 'rules', player, perms: a.perms });
        continue;
      }
      this.showAsked();
      this.changed();
    }
  }

  setSpendLimit(limit: number | null): void {
    const spendLimit = limit === null ? null : Math.min(MAX_SPEND_LIMIT, Math.max(0, Math.round(limit) || 0));
    this.send({ t: 'rules', spendLimit });
  }

  /** The host: players' own buildings on or off in the room (M46). */
  setCustomBuildings(on: boolean): void {
    this.send({ t: 'rules', customBuildings: on });
  }

  /** The host: the looks the town wears for everyone in the room (City Life), by their ids. */
  setLooks(looks: string[]): void {
    this.send({ t: 'looks', looks });
  }

  /** An issue of the town's paper for the others, or for the one who asked (City Life). */
  sendPaper(data: string, to?: number): void {
    if (data.length <= MAX_PAPER) this.send({ t: 'paper', data, ...(to ? { to } : {}) });
  }

  /** Ask a player's page for the issues since a month (−1: any). */
  askPaper(to: number, since: number): void {
    this.send({ t: 'pneed', to, since });
  }

  /** Ask the others for a model the city's buildings wear (M46). */
  askModel(hash: string, not?: number[]): void {
    this.send({ t: 'mneed', hash, ...(not?.length ? { not } : {}) });
  }

  /** A part of a model another page asked for. */
  sendModelPart(m: ModelPartMsg): void {
    this.send(m);
  }

  admin(action: AdminAction, player?: number): void {
    this.send({ t: 'admin', action, ...(player ? { player } : {}) });
  }

  /** Leave the room (the city carries on for the others). */
  leave(): void {
    if (this.state === 'closed') return;
    this.send({ t: 'bye' });
    this.state = 'closed';
    this.stopTimers();
    this.unsub?.();
    this.unsub = null;
    this.link?.close();
    this.link = null;
    this.driver.unshare();
    this.settle(() => 'You left the room');
    this.changed();
  }

  /** For tests: drop the connection as a network would (the session reconnects by itself). */
  dropForTest(): void {
    const l = this.link;
    if (!l) return;
    l.close();
    this.dropped('dropped for a test');
  }
}
