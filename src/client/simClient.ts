import type { RunEntry } from '../sim/runReplay';
import type { Command, CommandResult } from '../sim/commands';
import type {
  BreakDown,
  FrameDiff,
  MainToWorker,
  Query,
  SharedSnapshot,
  Snapshot,
  WatchedRun,
  WorkerPerf,
  WorkerToMain,
} from '../sim/protocol';
import type { Stamped } from '../sim/lockstep';
import type { SimDriver } from '../net/driver';
import type { PackedSave, SaveFile, SaveMeta } from '../sim/save';
import type { GameOptions, SimState } from '../sim/state';
import type { MapData } from '../sim/terrain/customMap';
import type { Speed } from '../sim/time';
import type { DesyncLogData } from '../sim/desyncLog';
import { NotDownloaded } from './bootProblem';
import { LandBeyond } from './landBeyond';

type FrameListener = (diff: FrameDiff, perf: WorkerPerf, speed: Speed) => void;
/** What a shared city's worker reports (M29): applied events, checksums, snapshots, late events. */
export type SharedMessage = Extract<
  WorkerToMain,
  { type: 'applied' | 'checksum' | 'monthHashes' | 'snapshot' | 'late' }
>;
type SharedListener = (msg: SharedMessage) => void;

/** What a command or a preview comes to when the worker is not there to try it. */
const NOBODY_THERE: CommandResult = { ok: false, reason: 'The city isn’t answering' };

/** How long the sim's answer to a tool looking round is good for, once the thing is pressed (ms). */
const LOOKED_MS = 5000;

/** Typed wrapper around the sim worker: request/reply by id, frames to listeners. */
export class SimClient implements SimDriver {
  private worker: Worker;
  private nextId = 1;
  private pending = new Map<number, { resolve: (v: unknown) => void; reject: (e: Error) => void }>();
  /** Messages from the worker so far (`CityHealth` watches that they go on coming). */
  messages = 0;
  /** The worker has been silent too long and is not waited for (`giveUp`), until it is heard again. */
  private lost: Error | null = null;
  /** The city can't go on, and why; or (null) it goes on again. */
  onStuck: ((why: string | null) => void) | null = null;
  private frameListeners: FrameListener[] = [];
  /**
   * What the worker told of the city while nobody listened yet: a friend's city runs on while the page that joins
   * it is still being set out, and a frame says only what changed, so one missed is a house missing for good.
   */
  private unheard: Parameters<FrameListener>[] = [];
  /** The city asked for is another one, not this one brought up to date (`loadShared`). */
  private another = false;
  private sharedListeners: SharedListener[] = [];
  private readyResolve: ((s: Snapshot) => void) | null = null;
  private readyReject: ((e: Error) => void) | null = null;
  /** The worker has answered: its code came. */
  private heard = false;
  /** It never will (its code didn't come, or can't run here): what's asked of it fails with this. */
  private dead: Error | null = null;
  private deadListeners: ((e: Error) => void)[] = [];
  /** The sim's tick and, in a shared city, how far behind the room it is (from the latest frame). */
  tick = 0;
  behind = 0;
  /** Test builds pass test mode on to every city the worker opens. */
  testMode = false;
  onError: (message: string) => void = (m) => console.error(`[sim] ${m}`);
  /** A watched challenge run reached its end (M44). */
  onRunDone: ((r: { ok: boolean; hash: string; score: number; tick: number }) => void) | null = null;

  constructor() {
    this.worker = new Worker(new URL('../sim/worker.ts', import.meta.url), { type: 'module' });
    this.worker.onmessage = (e: MessageEvent<WorkerToMain>) => {
      this.heard = true;
      this.receive(e.data);
    };
    this.worker.onerror = (e) => {
      // (A script that never came is an error with no message.)
      const err = e.message ? new Error(e.message) : new NotDownloaded('The simulation');
      this.onError(err.message);
      if (this.heard || this.dead) return;
      this.dead = err;
      this.readyReject?.(err);
      this.readyResolve = this.readyReject = null;
      this.failPending(err);
      for (const l of this.deadListeners) l(err);
    };
  }

  /**
   * The worker has gone silent (the browser stopped it, or it is going round in circles): whatever is waiting for
   * it fails now, and so does what is asked from here on, until it speaks again. Leaving the city, saving first,
   * waited for an answer that never came.
   */
  giveUp(why: Error): void {
    this.lost = why;
    this.failPending(why);
  }

  private failPending(why: Error): void {
    const all = [...this.pending.values()];
    this.pending.clear();
    for (const r of all) r.reject(why);
  }

  /** Hear if the worker turns out never to answer (at once, if that's known already). */
  onDead(l: (e: Error) => void): void {
    if (this.dead) l(this.dead);
    else this.deadListeners.push(l);
  }

  /** Ask for a city: its first snapshot, or why there is none. */
  private city(msg: MainToWorker): Promise<Snapshot> {
    return new Promise((resolve, reject) => {
      if (this.dead) return reject(this.dead);
      this.readyResolve = resolve;
      this.readyReject = reject;
      this.another = !(msg.type === 'loadShared' && msg.resync);
      this.post(msg);
    });
  }

  private receive(msg: WorkerToMain): void {
    this.messages++;
    this.lost = null;
    switch (msg.type) {
      case 'ready':
        // (All that was said before is in its snapshot, or of a city there was before.)
        if (this.another) this.unheard = [];
        this.readyResolve?.(msg.snapshot);
        this.readyResolve = this.readyReject = null;
        break;
      case 'loadFailed':
        this.readyReject?.(new Error(msg.message));
        this.readyResolve = this.readyReject = null;
        break;
      case 'frame':
        this.tick = msg.diff.stats.tick;
        this.behind = msg.perf.behind ?? 0;
        if (!this.frameListeners.length) this.unheard.push([msg.diff, msg.perf, msg.speed]);
        for (const l of this.frameListeners) l(msg.diff, msg.perf, msg.speed);
        break;
      case 'reply': {
        const r = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.failed !== undefined) r?.reject(new Error(msg.failed));
        else r?.resolve(msg.result);
        break;
      }
      case 'error':
        this.onError(msg.message);
        break;
      case 'stuck':
        this.onStuck?.(msg.message);
        break;
      case 'runDone':
        this.onRunDone?.(msg);
        break;
      case 'applied':
      case 'checksum':
      case 'monthHashes':
      case 'snapshot':
      case 'late':
        for (const l of this.sharedListeners) l(msg);
        break;
    }
  }

  private post(msg: MainToWorker): void {
    this.worker.postMessage(msg);
  }

  private request<T>(make: (id: number) => MainToWorker): Promise<T> {
    const gone = this.dead ?? this.lost;
    if (gone) return Promise.reject(gone);
    const id = this.nextId++;
    return new Promise<T>((resolve, reject) => {
      this.pending.set(id, { resolve: resolve as (v: unknown) => void, reject });
      this.post(make(id));
    });
  }

  init(options: Partial<GameOptions>, testMode = false, map: MapData | null = null): Promise<Snapshot> {
    const city = this.city({ type: 'init', options, testMode, map });
    this.begin(options, map);
    return city;
  }

  /** Open a saved city; rejects if the save can't be read (the worker is then empty). */
  load(save: SaveFile, testMode = false): Promise<Snapshot> {
    const city = this.city({ type: 'load', save, testMode });
    const state = save.state as Partial<SimState> | null;
    this.begin(state?.options ?? {}, state?.map);
    return city;
  }

  /** The country round the city being opened, which the page works on while the worker is at the rest (`ClientWorld`). */
  beyond: LandBeyond | null = null;
  private begin({ seed, preset, terrain }: Partial<GameOptions>, map?: MapData | null): void {
    this.beyond?.want();
    this.beyond = null;
    if (!seed || !preset) return;
    try {
      this.beyond = LandBeyond.of({ seed, preset, terrain }, map);
      this.beyond.ahead();
    } catch {
      // (A save that isn't what it says: the worker says so.)
    }
  }

  onFrame(l: FrameListener): () => void {
    this.frameListeners.push(l);
    // What there was to hear before anybody listened: as soon as whoever does now is ready for it.
    if (this.unheard.length)
      queueMicrotask(() => {
        for (const f of this.unheard.splice(0)) l(...f);
      });
    return () => {
      this.frameListeners = this.frameListeners.filter((x) => x !== l);
    };
  }

  /** Always answers, if only that it couldn't be done (as `preview`): a refusal the player can read. */
  command(cmd: Command): Promise<CommandResult> {
    return this.request<CommandResult>((id) => ({ type: 'command', id, cmd })).catch(() => NOBODY_THERE);
  }

  /** Every preview the tools ask for (a shared city shows it to the others as this player's ghost). */
  onPreview: ((cmd: Command) => void) | null = null;

  /** (`quiet`: not a tool looking round, but what has just been done.) */
  preview(cmd: Command, quiet = false): Promise<CommandResult> {
    if (!quiet) this.onPreview?.(cmd);
    const answer = this.request<CommandResult>((id) => ({ type: 'preview', id, cmd })).catch(
      () => NOBODY_THERE,
    );
    if (quiet) return answer;
    return answer.then((r) => {
      this.looked.push({ cmd: JSON.stringify(cmd), r, at: performance.now() });
      if (this.looked.length > 4) this.looked.shift();
      return r;
    });
  }

  /** A shared city: `cmd` is on its way to the room under `ref`, to be shown at once; null: it has its answer. */
  ahead(ref: number, cmd: Command | null): void {
    this.post({ type: 'ahead', ref, cmd });
  }

  /** What the sim last said of what the tools were looking at. */
  private looked: { cmd: string; r: CommandResult; at: number }[] = [];

  /**
   * What the sim has just said of this very command (`within` ms), if a tool asked before it was pressed: no need
   * to ask again (a slow phone waits a quarter of a second for it).
   */
  justLooked(cmd: Command, within = LOOKED_MS): CommandResult | null {
    const key = JSON.stringify(cmd);
    return this.looked.findLast((l) => l.cmd === key && performance.now() - l.at < within)?.r ?? null;
  }

  /** The same, used up: whatever is pressed may change the rest. */
  takeLooked(cmd: Command): CommandResult | null {
    const known = this.justLooked(cmd);
    this.looked = [];
    return known;
  }

  /** Ask the sim. It may fail (a fault in the sim, or no worker to ask): whoever asks says what then. */
  query<T>(q: Query): Promise<T> {
    return this.request((id) => ({ type: 'query', id, q }));
  }

  /** A quick match's clock (M43): see the worker's `matchClock`. */
  matchClock(clock: { startIn: number; endTick: number } | 'stop' | 'off'): void {
    this.post({
      type: 'matchClock',
      ...(clock === 'stop' ? { stop: true as const } : clock === 'off' ? { off: true as const } : clock),
    });
  }

  setSpeed(speed: Speed): void {
    this.post({ type: 'setSpeed', speed });
  }

  advance(ticks: number): Promise<number> {
    return this.request((id) => ({ type: 'advance', id, ticks }));
  }

  save(): Promise<SaveFile> {
    return this.request((id) => ({ type: 'save', id }));
  }

  /** The city as a finished save, made in the worker, with `add` in its head (`saveBytes.ts`). */
  savePacked(add: Partial<SaveMeta>): Promise<PackedSave> {
    return this.request((id) => ({ type: 'save', id, pack: add }));
  }

  /**
   * A weekly challenge city's run (M44), or null in any other city: as it stood when the challenge
   * ended (`final`), or so far.
   */
  challengeRun(): Promise<{
    entries: RunEntry[];
    end: number;
    hash: string;
    score: number;
    final: boolean;
  } | null> {
    return this.request((id) => ({ type: 'challengeRun', id }));
  }

  /** Watch a challenge run in the city just founded from its challenge (M44). */
  watchRun(run: WatchedRun): void {
    this.post({ type: 'watchRun', run });
  }

  /** Watching a run: straight to its end, or back to the chosen speed. */
  watchRush(on: boolean): void {
    this.post({ type: 'watchRush', on });
  }

  /** Shared city (M29): hand the clock to the room; this machine is `player`. */
  share(player: number, lastSeq: number): void {
    this.post({ type: 'share', player, lastSeq });
  }

  /** Test builds: knock this machine's city out of step. */
  /** What a desync's replay needs (M41), asked before a catching-up snapshot replaces it. */
  desyncLog(): Promise<DesyncLogData | null> {
    return this.request((id) => ({ type: 'desyncLog', id }));
  }

  perturb(kind?: 'id'): void {
    this.post({ type: 'perturb', ...(kind ? { kind } : {}) });
  }

  /** Test builds: something goes wrong in the worker, for good. */
  breakDown(kind: BreakDown): void {
    this.post({ type: 'breakDown', kind });
  }

  unshare(): void {
    this.post({ type: 'unshare' });
  }

  /** The room's events in order, and how far the sim may run. */
  stamped(events: Stamped[], allow: number): void {
    this.post({ type: 'stamped', events, allow });
  }

  /** Join or resync from a room snapshot. */
  loadShared(snapshot: SharedSnapshot, player: number, resync = false): Promise<Snapshot> {
    return this.city({ type: 'loadShared', snapshot, player, testMode: this.testMode, resync });
  }

  onShared(l: SharedListener): () => void {
    this.sharedListeners.push(l);
    return () => {
      this.sharedListeners = this.sharedListeners.filter((x) => x !== l);
    };
  }

  terminate(): void {
    this.worker.terminate();
  }
}
