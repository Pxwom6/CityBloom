/**
 * Worker entry: owns the Sim, runs the fixed-timestep loop at the chosen speed and posts compact
 * frames to the main thread. This is the only sim file allowed to touch worker globals and timers.
 *
 * In a shared city (M29) the room keeps time instead: the worker applies the room's stamped events
 * at their ticks, runs as far as the room allows, as fast as its time budget lets it, and never
 * drops a tick; it reports how far behind it is, an hourly checksum, and snapshots it's asked for.
 */
import { Sim } from './sim';
import { isMonthStart, SPEED_TICKS_PER_SECOND, type Speed } from './time';
import { partHashes } from './sync';
import { Lockstep, type Applied } from './lockstep';
import type { MainToWorker, SharedSnapshot, WatchedRun, WorkerPerf, WorkerToMain } from './protocol';
import { DesyncLog, type FoundingOptions } from './desyncLog';
import { SharedPace } from './sharedPace';
import type { Command, CommandLogEntry, CommandResult } from './commands';
import { NOT_A_MOVE, entriesProblem, type RunEntry } from './runReplay';
import { challengeDef, challengeScoreNow } from './systems/scenario';
import type { RunFinal } from './save';
import { packSave } from './saveBytes';
import { checksum } from './sync';
import { AheadFrames } from './aheadFrames';
import { NOT_YET, speaksOfAhead } from './ahead';

interface WorkerScope {
  postMessage(msg: unknown, transfer: Transferable[]): void;
  onmessage: ((e: MessageEvent<MainToWorker>) => void) | null;
}
const ctx = self as unknown as WorkerScope;

let sim: Sim | null = null;
let speed: Speed = 0;
let due = 0;
let last = performance.now();
const MAX_TICKS_PER_LOOP = 60;
/** Shared city: milliseconds of ticks per loop when catching up (the loop runs every 50 ms). */
const SHARED_BUDGET_MS = 35;
/**
 * Far behind (joining a busy city, M49): ticks run for most of each loop, and the page hears of them
 * only every `BULK_FRAME_MS` (a frame's diff of everything changed since), so a slow phone spends its
 * time catching up, not drawing each step on the way.
 */
const BULK_BUDGET_MS = 45;
const BULK_FRAME_MS = 400;
/** How far behind (ticks) counts as far, at least, and in seconds of the room's speed. */
const BULK_BEHIND = 240;
const BULK_SECONDS = 8;
let bulk = false;
/** A shared city: seconds of play this machine is behind; over so many, the page hears of it this often (ms). */
let late = 0;
let wasLate = false;
const LATE_SECONDS = 1.5;
const LATE_FRAME_MS = 150;
let lastFrameAt = 0;
/** A paused city on its own tells the page this often (ms) unless asked something (M49). */
const IDLE_FRAME_MS = 1000;
let wake = true;
const perf: WorkerPerf = { tickMsAvg: 0, tickMsMax: 0, ticksPerSecond: 0, droppedTicks: 0 };
let perfWindowStart = performance.now();
let perfWindowTicks = 0;
let perfWindowMax = 0;

/**
 * A quick match's clock (M43): when it started (this worker's performance clock) and the tick it ends
 * at. The city runs towards the tick the time allows at the match speed; `stopAt` holds it.
 */
let match: { start: number; end: number } | null = null;
const MATCH_TPS = SPEED_TICKS_PER_SECOND[3];

/**
 * A weekly challenge city's run (M44): the player's commands and the save points since it was founded,
 * at their ticks, so the run can be posted and replayed. Kept in its saves (`meta.run`).
 */
let run: { entries: RunEntry[]; final?: RunFinal } | null = null;

/**
 * A challenge city whose challenge has just ended (M44): the run as it stood then, which is what gets
 * posted (playing on afterwards adds entries, never changes it).
 */
function freezeRun(): void {
  if (!run || run.final || !sim) return;
  const sc = sim.state.scenario;
  if (!sc || sc.status === 'playing' || !challengeDef(sim)) return;
  run.final = {
    count: run.entries.length,
    end: sim.tick,
    hash: sim.runHash(),
    score: challengeScoreNow(sim),
  };
}

/**
 * Watching a challenge run (M44): the entries still to take, where it ends and what it claims; `rush`
 * runs it to the end as fast as the worker can. Done once it reaches the end (the city then waits).
 */
let watching: (WatchedRun & { i: number; rush: boolean; done: boolean }) | null = null;
/** How long a loop may spend rushing a watched run to its end before the page hears how it's going. */
const RUSH_BUDGET_MS = 180;

/** One tick of a watched run: the entries due now, then the tick (or, at the end, the verdict). */
function watchTick(): boolean {
  const w = watching!;
  const s = sim!;
  while (w.i < w.entries.length && w.entries[w.i]!.tick === s.tick) {
    const e = w.entries[w.i++]!;
    if ('settle' in e) s.settle();
    else s.dispatch(e.cmd);
  }
  if (s.tick >= w.end) {
    w.done = true;
    speed = 0;
    const hash = s.runHash();
    const score = challengeScoreNow(s);
    post({ type: 'runDone', ok: hash === w.hash && score === w.score, hash, score, tick: s.tick });
    return false;
  }
  timeTick(() => s.step());
  return true;
}

/** The room's runner while the city is shared, and who this machine is. */
let lockstep: Lockstep | null = null;
let pace = new SharedPace();
let player = 0;
let applied: Applied[] = [];
let lastChecksum = 0;
/** What this player has just done, laid over the frames until the room has answered (net-smooth). */
const ahead = new AheadFrames(
  (err) => post({ type: 'error', message: errorText(err) }),
  () => performance.now(),
);
/** The tick of the last frame the page was sent: it has heard the city's news up to there. */
let toldTick = 0;

function post(msg: WorkerToMain, transfer: Transferable[] = []): void {
  ctx.postMessage(msg, transfer);
}

/**
 * A city that can't go on: a fault that throws at every tick, or each time the page is to be told how the city
 * stands. After this many in a row it has stopped, and the page is told so every `STUCK_SAY_MS` (the clock stood
 * still and nothing said why). One that comes once is passed over, as ever: the next tick goes on.
 */
const STUCK_AFTER = 10;
const STUCK_SAY_MS = 1000;
let ticking = false;
let badTicks = 0;
let badFrames = 0;
let stuck = false;
let stuckSaidAt = 0;

function timeTick(fn: () => void): void {
  const t0 = performance.now();
  ticking = true;
  fn();
  ticking = false;
  badTicks = 0;
  const dt = performance.now() - t0;
  perf.tickMsAvg = perf.tickMsAvg * 0.98 + dt * 0.02;
  if (dt > perfWindowMax) perfWindowMax = dt;
  perfWindowTicks++;
}

function runTicks(n: number): void {
  if (!sim) return;
  if (watching) {
    for (let i = 0; i < n && !watching.done; i++) watchTick();
    return;
  }
  for (let i = 0; i < n; i++) {
    timeTick(() => sim!.step());
    if (run && !run.final) freezeRun();
  }
}

/** Shared city: run towards the allowed tick within the time budget. */
/**
 * Shared city: run at the room's speed up to the tick it allows, so the city moves smoothly between
 * the pacer's clock messages; far behind (joining, a slow spell, a background tab), as fast as the
 * time budget lets it until caught up.
 */
function runShared(elapsed: number): void {
  const ls = lockstep!;
  const t0 = performance.now();
  if (ls.behind === 0 && ls.pending) ls.run(0);
  const tps = SPEED_TICKS_PER_SECOND[speed];
  bulk = ls.behind > Math.max(BULK_BEHIND, tps * BULK_SECONDS);
  // A slow machine gives the city nearly all of its time as soon as it is late, and tells the page less often:
  // nobody waits for it any more, so it had better keep up.
  late = tps > 0 ? ls.behind / tps : 0;
  const budget = bulk || late > LATE_SECONDS ? BULK_BUDGET_MS : SHARED_BUDGET_MS;
  const n = pace.turn(elapsed, tps, ls.behind, ls.ordered);
  let ran = 0;
  while (ran < n && ls.behind > 0 && performance.now() - t0 < budget) {
    ran++;
    timeTick(() => ls.run(1));
    // The full check at each month's end (about 40 ms at 100k residents, outside the tick).
    if (isMonthStart(ls.sim.tick))
      post({ type: 'monthHashes', tick: ls.sim.tick, parts: partHashes(ls.sim) });
  }
  // What is ordered at the tick reached stands now, not a turn later.
  if (ls.pending && ls.ordered === 0) ls.run(0);
  pace.ran(ran, ls.behind);
  for (const [tick, sum] of ls.checksums)
    if (tick > lastChecksum) {
      post({ type: 'checksum', tick, sum });
      desyncLog.sum(tick, sum);
      lastChecksum = tick;
    }
}

/**
 * A quick match: run up to the tick the time since the start allows, never past it or the end, and
 * catch up (a slow device, a background tab) as fast as the time budget lets.
 */
function runMatch(m: { start: number; end: number }): void {
  if (!sim) return;
  const t0 = performance.now();
  const target = Math.min(m.end, Math.floor(((t0 - m.start) * MATCH_TPS) / 1000));
  const behind = target - sim.tick;
  bulk = behind > Math.max(BULK_BEHIND, MATCH_TPS * BULK_SECONDS);
  const budget = bulk ? BULK_BUDGET_MS : SHARED_BUDGET_MS;
  while (sim.tick < target && performance.now() - t0 < budget) timeTick(() => sim!.step());
}

function flush(): void {
  if (!sim) return;
  const now = performance.now();
  if (now - perfWindowStart >= 1000) {
    perf.ticksPerSecond = (perfWindowTicks * 1000) / (now - perfWindowStart);
    perf.tickMsMax = perfWindowMax;
    perfWindowStart = now;
    perfWindowTicks = 0;
    perfWindowMax = 0;
  }
  if (applied.length) {
    post({ type: 'applied', list: applied });
    applied = [];
  }
  if (lockstep) perf.behind = lockstep.behind;
  else delete perf.behind;
  // A quick match's city runs at the match speed between its start and its end (M43), whatever was chosen.
  const shown: Speed = match ? (now >= match.start && sim.tick < match.end ? 3 : 0) : speed;
  toldTick = Math.max(toldTick, sim.tick);
  // (Late, what the others have done is on its way here as well.)
  const upcoming = lockstep && (late > LATE_SECONDS || wasLate) ? lockstep.upcoming : [];
  // (Until the last of it is here: what was on show doesn't go again for its last second.)
  wasLate = upcoming.length > 0;
  ahead.theirs(upcoming, player);
  post({ type: 'frame', diff: ahead.lay(sim, sim.collectFrame()), perf: { ...perf }, speed: shown });
  badFrames = 0;
}

/**
 * What a desync's replay needs (M41): this run's start, the room's events since and the hourly sums.
 * `origin` is how the city was founded here, when it was (a fresh city, no custom map), so a city
 * shared from its founding can be replayed from nothing at all.
 */
const desyncLog = new DesyncLog();
let origin: FoundingOptions | null = null;
/** Single player's saves since founding (each finishes the commute round under way): where in the log. */
let originSaves: { tick: number; at: number }[] = [];

/** The last error the loop reported, so a sim that fails every tick says so once, not 20 times a second. */
let lastLoopError = '';

function errorText(err: unknown): string {
  return err instanceof Error ? `${err.message}\n${err.stack ?? ''}` : String(err);
}

function loop(): void {
  try {
    step();
  } catch (err) {
    const message = errorText(err);
    if (message !== lastLoopError) post({ type: 'error', message });
    lastLoopError = message;
    failed();
  }
  if (!stuck) return;
  if (badTicks < STUCK_AFTER && badFrames < STUCK_AFTER) {
    stuck = false;
    post({ type: 'stuck', message: null });
  } else if (performance.now() - stuckSaidAt >= STUCK_SAY_MS) sayStuck();
}

/** A turn of the loop threw: in a tick, or telling the page how the city stands. */
function failed(): void {
  const inTick = ticking;
  ticking = false;
  if (inTick) {
    badTicks++;
    // What did happen before it is still told: the page's picture is the city as it stands.
    try {
      flush();
    } catch {
      badFrames++;
    }
  } else badFrames++;
  if (stuck || (badTicks < STUCK_AFTER && badFrames < STUCK_AFTER)) return;
  stuck = true;
  // Played alone it waits, rather than being dragged on a piece of a tick at a time; choosing a speed tries again.
  if (!lockstep && !match) speed = 0;
  sayStuck();
}

function sayStuck(): void {
  stuckSaidAt = performance.now();
  post({ type: 'stuck', message: lastLoopError });
}

/** Another city, or another try at this one. */
function unstick(): void {
  badTicks = badFrames = 0;
  ticking = stuck = false;
  lastLoopError = '';
}

function step(): void {
  const now = performance.now();
  const elapsed = Math.min(250, now - last);
  last = now;
  if (lockstep) runShared(elapsed);
  else if (match) runMatch(match);
  else if (sim && watching?.rush && !watching.done) {
    while (performance.now() - now < RUSH_BUDGET_MS && watchTick());
  } else if (sim && speed > 0) {
    due += (elapsed / 1000) * SPEED_TICKS_PER_SECOND[speed];
    let n = Math.floor(due);
    if (n > MAX_TICKS_PER_LOOP) {
      perf.droppedTicks += n - MAX_TICKS_PER_LOOP;
      n = MAX_TICKS_PER_LOOP;
      due = 0;
    } else {
      due -= n;
    }
    if (n > 0) runTicks(n);
  }
  // Far behind, the page hears every BULK_FRAME_MS; the frame then carries everything since. A
  // paused city on its own (M49) tells the page only after a message or every IDLE_FRAME_MS: its
  // frames were empty, but each one woke the page's interface (a phone's battery).
  const every = bulk ? BULK_FRAME_MS : lockstep && late > LATE_SECONDS ? LATE_FRAME_MS : 0;
  const tell =
    lockstep || match ? now - lastFrameAt >= every : speed > 0 || wake || now - lastFrameAt >= IDLE_FRAME_MS;
  if (sim && tell) {
    lastFrameAt = now;
    wake = false;
    flush();
  }
}

setInterval(loop, 50);

function share(s: Sim, lastSeq: number, eventHash?: number): void {
  lockstep = new Lockstep(s, lastSeq);
  pace = new SharedPace();
  if (eventHash !== undefined) lockstep.eventHash = eventHash;
  s.viewer = player;
  lastChecksum = s.tick;
  // At a settle every machine carries on from a fresh copy of the saved city (Lockstep.rebirth):
  // the page's mirror is brought up to date from the old one.
  lockstep.onRebirth = (old) => {
    sim = lockstep!.sim;
    sim.takeOverFrom(old);
  };
  // A command that threw counts as refused on every machine (F7); the page hears why.
  lockstep.onError = (what, err) =>
    post({
      type: 'error',
      message: `A ${what.type} command from player ${what.by} failed at tick ${what.tick}: ${errorText(err)}`,
    });
  lockstep.onApplied = (a) => {
    if (a.ev.kind === 'cmd') {
      applied.push(a);
      if (a.ev.by === player && a.ev.ref !== undefined) ahead.done(a.ev.ref);
    } else if (a.ev.kind === 'settle' && a.ev.taker === player && a.save) {
      const snapshot: SharedSnapshot = {
        save: a.save,
        rules: lockstep!.sim.rules,
        history: lockstep!.sim.historyState(),
        seq: a.seq,
        eventHash: lockstep!.eventHash,
      };
      post({ type: 'snapshot', tick: a.tick, reason: a.ev.reason, snapshot });
    }
  };
}

function handle(msg: MainToWorker): void {
  // Asked of no city at all (the last one asked for wouldn't open): answered too, or it would be waited for.
  if (!sim && 'id' in msg && msg.type !== 'desyncLog') return cantAnswer(msg, 'No city is open');
  switch (msg.type) {
    case 'init': {
      unstick();
      toldTick = 0;
      lockstep = null;
      match = null;
      player = 0;
      ahead.reset();
      desyncLog.clear();
      sim = Sim.create(msg.options, msg.map ?? null);
      run = msg.options.challenge ? { entries: [] } : null;
      watching = null;
      // Founded here from options alone: a replay can found it again (never its name).
      const { cityName: _name, editor, ...founding } = msg.options;
      origin = msg.map || editor ? null : founding;
      originSaves = [];
      sim.testMode = !!msg.testMode;
      post({ type: 'ready', snapshot: sim.snapshot() });
      break;
    }
    case 'load':
      unstick();
      toldTick = 0;
      lockstep = null;
      match = null;
      player = 0;
      ahead.reset();
      origin = null;
      desyncLog.clear();
      // A save that can't be read leaves the worker empty; the page falls back to a fresh map.
      try {
        sim = Sim.fromSave(msg.save);
        // A challenge city picks its run up where its save left it (M44).
        const kept = msg.save.meta.run;
        run =
          sim.state.options.challenge && kept
            ? { entries: [...kept.entries], ...(kept.final ? { final: { ...kept.final } } : {}) }
            : null;
        watching = null;
      } catch (err) {
        sim = null;
        post({ type: 'loadFailed', message: err instanceof Error ? err.message : String(err) });
        return;
      }
      sim.testMode = !!msg.testMode;
      post({ type: 'ready', snapshot: sim.snapshot() });
      break;
    case 'loadShared': {
      unstick();
      const old = sim;
      try {
        sim = Sim.fromSave(msg.snapshot.save);
      } catch (err) {
        sim = null;
        lockstep = null;
        post({ type: 'loadFailed', message: err instanceof Error ? err.message : String(err) });
        return;
      }
      sim.testMode = !!msg.testMode;
      sim.setHistoryState(msg.snapshot.history);
      sim.rules = msg.snapshot.rules ?? null;
      // A resync keeps the page's city and brings it up to date in the next frame. (Marked after the snapshot is
      // taken, which wipes the marks: a page caught up went on showing the city as it was before, with what had
      // been built since missing, and stopped at the first house to grow on a street it had never heard of.)
      const again = !!msg.resync && !!old;
      const snapshot = sim.snapshot();
      if (again) sim.takeOverFrom(old);
      // (Any of this player's own may be in the copy already.)
      if (again) ahead.drop();
      else ahead.reset();
      player = msg.player;
      origin = null;
      share(sim, msg.snapshot.seq, msg.snapshot.eventHash);
      // The room's copy is a little old, and is played over to where the others are: news the page has had
      // (a festival begun, a match won) isn't news a second time.
      if (again) lockstep!.heardTo = toldTick;
      else toldTick = 0;
      desyncLog.begin({
        tick: sim.tick,
        seq: msg.snapshot.seq,
        sum: checksum(sim),
        eventHash: lockstep!.eventHash,
        rules: sim.rules,
      });
      applied = [];
      post({ type: 'ready', snapshot });
      break;
    }
    case 'share':
      if (!sim) return;
      player = msg.player;
      // Single player's undo history belongs to the city before it was shared, and a new room has
      // no rules until its host sets some.
      sim.setHistoryState([]);
      sim.rules = null;
      // A challenge's run is one player's: from here on it would be missing what friends do, and come to another
      // city when replayed. (One that is over stands as it was.)
      if (run && !run.final) run = null;
      share(sim, msg.lastSeq);
      {
        // The city the room is made from: this machine carries on from it as the others will.
        // Its commands since founding, with its saves among them (a save settles the city).
        let pre: (CommandLogEntry | { tick: number; settle: true })[] | undefined;
        if (origin) {
          pre = [];
          let k = 0;
          sim.log.forEach((e, i) => {
            while (k < originSaves.length && originSaves[k]!.at <= i)
              pre!.push({ tick: originSaves[k++]!.tick, settle: true });
            pre!.push(e);
          });
          while (k < originSaves.length) pre.push({ tick: originSaves[k++]!.tick, settle: true });
        }
        const save = lockstep!.rebirth();
        sim = lockstep!.sim;
        desyncLog.begin({
          tick: sim.tick,
          seq: msg.lastSeq,
          sum: checksum(sim),
          eventHash: lockstep!.eventHash,
          rules: sim.rules,
          ...(origin ? { founded: origin, pre } : {}),
        });
        // The reborn city's own log starts here: a later share isn't "from its founding" any more.
        origin = null;
        post({
          type: 'snapshot',
          tick: sim.tick,
          reason: 'upload',
          snapshot: { save, history: [], seq: msg.lastSeq, eventHash: lockstep!.eventHash },
        });
      }
      break;
    case 'desyncLog':
      post({ type: 'reply', id: msg.id, result: lockstep ? desyncLog.data() : null });
      break;
    case 'perturb':
      // One draw from a random stream: nothing visible changes, but a later checksum differs (a draw
      // can be absorbed for a while). Or an id skipped, which the next hourly checksum always shows
      // (and no invariant minds, unlike a dollar that isn't in the ledger).
      if (sim?.testMode) {
        if (msg.kind === 'id') sim.state.nextId += 1;
        else sim.rng.growth.next();
      }
      break;
    case 'breakDown': {
      if (!sim?.testMode) break;
      const fail = () => {
        throw new Error('Broken for a test');
      };
      if (msg.kind === 'ticks') sim.step = fail;
      else if (msg.kind === 'questions') sim.query = fail;
      else for (;;);
      break;
    }
    case 'unshare':
      // This copy is the player's own now (F9): their undo, no room rules, no other players.
      sim?.leaveShared();
      desyncLog.clear();
      lockstep = null;
      player = 0;
      ahead.drop();
      applied = [];
      delete perf.behind;
      break;
    case 'stamped': {
      if (!lockstep) return;
      for (const e of msg.events) {
        const r = lockstep.push(e);
        if (r === 'late') post({ type: 'late', tick: e.tick, seq: e.seq });
        if (r !== 'repeat') desyncLog.event(e);
      }
      lockstep.allow(msg.allow);
      // Something a player did: done now rather than at the loop's next turn.
      if (msg.events.length && !bulk) loop();
      break;
    }
    case 'command': {
      if (!sim) return;
      // In a shared city every command goes through the room, so all machines apply it at once.
      if (lockstep) {
        post({
          type: 'reply',
          id: msg.id,
          result: { ok: false, reason: 'In a shared city, commands go through the room' },
        });
        return;
      }
      const tick = sim.tick;
      const result = sim.dispatch(msg.cmd);
      // A challenge's run keeps what the city took (M44).
      if (run && result.ok && !NOT_A_MOVE.has(msg.cmd.type)) {
        run.entries.push({ tick, cmd: JSON.parse(JSON.stringify(msg.cmd)) as Command });
        freezeRun();
      }
      flush();
      post({ type: 'reply', id: msg.id, result });
      break;
    }
    case 'preview': {
      if (!sim) return;
      const result: CommandResult =
        lockstep && speaksOfAhead(msg.cmd)
          ? { ok: false, reason: NOT_YET }
          : ahead.size
            ? ahead.preview(sim, msg.cmd, player)
            : sim.preview(msg.cmd, player);
      post({ type: 'reply', id: msg.id, result });
      break;
    }
    case 'ahead':
      if (!sim || !lockstep) return;
      if (msg.cmd) ahead.add(msg.ref, msg.cmd, player);
      else ahead.done(msg.ref);
      // On show now, not at the loop's next turn.
      flush();
      break;
    case 'query':
      if (!sim) return;
      post({ type: 'reply', id: msg.id, result: sim.query(msg.q) });
      break;
    case 'setSpeed':
      if (stuck && msg.speed > 0) unstick();
      speed = msg.speed;
      due = 0;
      break;
    case 'matchClock':
      if ('off' in msg) match = null;
      else if ('stop' in msg) match = sim ? { start: -Infinity, end: sim.tick } : null;
      else match = { start: performance.now() + msg.startIn, end: msg.endTick };
      bulk = false;
      break;
    case 'advance':
      if (!sim) return;
      // A shared city's time is the room's: advancing on one machine would split it.
      if (!lockstep) runTicks(msg.ticks);
      flush();
      post({ type: 'reply', id: msg.id, result: sim.tick });
      break;
    case 'save':
      if (!sim) return;
      // A single player's save settles the city: a replay from its founding does the same here.
      if (!lockstep && origin) originSaves.push({ tick: sim.tick, at: sim.log.length });
      {
        const at = new Date().toISOString();
        let file;
        try {
          file = sim.save(at, !lockstep);
        } catch (err) {
          // A city that has stopped may not be settled first either: kept as it stands, then, rather than not at all.
          if (!stuck) throw err;
          file = sim.save(at, false);
        }
        // A challenge city's save settles it too, and carries its run (M44).
        if (run) {
          if (!lockstep) run.entries.push({ tick: sim.tick, settle: true });
          file.meta.run = { entries: run.entries, ...(run.final ? { final: run.final } : {}) };
        }
        // It says whose challenge it is with or without one: a save that didn't was taken for a city of the
        // player's own, and each autosave of a shared challenge moved the last to a slot of its own.
        const week = sim.state.options.challenge?.week;
        if (week !== undefined)
          file.meta.challenge = {
            week,
            done: run ? !!run.final : sim.state.scenario?.status !== 'playing',
          };
        if (msg.pack) {
          Object.assign(file.meta, msg.pack);
          const packed = packSave(file);
          post({ type: 'reply', id: msg.id, result: packed }, [packed.data.buffer as ArrayBuffer]);
        } else post({ type: 'reply', id: msg.id, result: file });
      }
      break;
    case 'challengeRun':
      // The run so far (M44): its entries, the tick now, and the city's hash and score there.
      if (!sim) return;
      post({
        type: 'reply',
        id: msg.id,
        result: !run
          ? null
          : run.final
            ? { ...run.final, entries: run.entries.slice(0, run.final.count), final: true }
            : {
                entries: run.entries,
                end: sim.tick,
                hash: sim.runHash(),
                score: challengeScoreNow(sim),
                final: false,
              },
      });
      break;
    case 'watchRun':
      if (!sim) return;
      // The run's own entries now; the player's city takes none of its own (the page is read-only).
      run = null;
      watching = { ...msg.run, i: 0, rush: false, done: false };
      // Watching is checking, and as strict: a run that holds what no player could give isn't played at all.
      if (entriesProblem(msg.run)) {
        watching.done = true;
        post({ type: 'runDone', ok: false, hash: '', score: 0, tick: sim.tick });
      }
      break;
    case 'watchRush':
      if (watching) watching.rush = msg.on;
      break;
  }
}

/** Everything asked for by number is answered, whatever goes wrong: the page would wait for it for ever. */
function cantAnswer(msg: Extract<MainToWorker, { id: number }>, why: string): void {
  // A command or preview is refused, in words the player may read; the rest fail, and their askers see to it.
  if (msg.type === 'command' || msg.type === 'preview')
    post({
      type: 'reply',
      id: msg.id,
      result: { ok: false, reason: 'The game could not carry out that command' },
    });
  else post({ type: 'reply', id: msg.id, result: null, failed: why });
}

/** What answering has gone wrong with, told once each: a panel asks for its figures again and again. */
const toldErrors = new Set<string>();

ctx.onmessage = (e: MessageEvent<MainToWorker>) => {
  // Anything the page asks may change the city: the next loop tells the page at once.
  wake = true;
  const msg = e.data;
  try {
    handle(msg);
  } catch (err) {
    ticking = false;
    const text = errorText(err);
    if (msg.type !== 'query' || !toldErrors.has(text)) post({ type: 'error', message: text });
    if (msg.type === 'query' && toldErrors.size < 100) toldErrors.add(text);
    const why = err instanceof Error ? err.message : String(err);
    if ('id' in msg) cantAnswer(msg, why);
    // A city that can't be founded or opened says so (the loading screen would wait for good).
    if (msg.type === 'init' || msg.type === 'load' || msg.type === 'loadShared')
      post({ type: 'loadFailed', message: why });
  }
};
