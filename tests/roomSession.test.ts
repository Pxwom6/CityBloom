import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryStore, Room, type Conn } from '../relay/room';
import { PROTOCOL_VERSION, type RoomMsg } from '../relay/protocol';
import type { Stamped } from '../src/sim/lockstep';
import type { SharedMessage } from '../src/client/simClient';
import type { SaveFile } from '../src/sim/save';
import type { SimDriver } from '../src/net/driver';
import type { Link } from '../src/net/link';
import { RoomSession, type NetNotice, type SessionOptions } from '../src/net/session';
import { permsOf, type Permission } from '../src/sim/rules';

/**
 * A player's side of a room against the real room, on a clock the test moves (December 2026): what was
 * sent as the line dropped is answered, a host's quick clicks all count, and the notices say what
 * happened to the others, once. The city itself is a stand-in that applies every event it's given.
 */
const SAVE = { meta: { tick: 0, cityName: 'Twinbrook', population: 0 }, state: {} } as unknown as SaveFile;

class StubDriver implements SimDriver {
  tick = 0;
  /** Hold the events it's given, as a city still running up to them does. */
  hold = false;
  private held: Stamped[] = [];
  private listeners: ((m: SharedMessage) => void)[] = [];
  private player = 0;
  emit(m: SharedMessage): void {
    for (const l of this.listeners) l(m);
  }
  share(player: number, lastSeq: number): void {
    this.player = player;
    this.emit({
      type: 'snapshot',
      tick: 0,
      reason: 'upload',
      snapshot: { save: SAVE, history: [], seq: lastSeq, eventHash: 0 },
    });
  }
  stamped(events: Stamped[], allow: number): void {
    this.held.push(...events);
    this.tick = allow;
    if (!this.hold) this.release();
  }
  release(): void {
    this.hold = false;
    for (const e of this.held.splice(0)) {
      if (e.ev.kind === 'cmd')
        this.emit({ type: 'applied', list: [{ ...e, tick: e.tick, result: { ok: true, cost: 0 } }] });
      else if (e.ev.kind === 'settle' && e.ev.taker === this.player)
        this.emit({
          type: 'snapshot',
          tick: e.tick,
          reason: e.ev.reason,
          snapshot: { save: SAVE, history: [], seq: e.seq, eventHash: 0 },
        });
    }
  }
  async loadShared(): Promise<void> {
    /* the city as the room has it */
  }
  unshare(): void {
    /* alone again */
  }
  save(): Promise<SaveFile> {
    return Promise.resolve(SAVE);
  }
  onShared(l: (m: SharedMessage) => void): () => void {
    this.listeners.push(l);
    return () => (this.listeners = this.listeners.filter((x) => x !== l));
  }
}

/** A link to the room whose messages take `lag` ms each way, and may be lost going up. */
function wire(room: () => Room, state: { lag: number; eat: boolean; closed?: () => void }) {
  return async (): Promise<Link> => {
    let open = true;
    const link: Link = {
      onmessage: null,
      onclose: null,
      send: (t) => {
        if (state.eat) return;
        setTimeout(() => open && room().message(conn, t), state.lag);
      },
      close: () => {
        if (!open) return;
        open = false;
        room().closed(conn);
      },
    };
    const conn: Conn = {
      send: (m: RoomMsg) => {
        const t = JSON.stringify(m);
        setTimeout(() => open && link.onmessage?.(t), state.lag);
      },
      // (What was said just before is heard first, as on a real socket.)
      close: () => {
        if (!open) return;
        setTimeout(() => {
          if (!open) return;
          open = false;
          link.onclose?.('closed');
        }, state.lag);
      },
    };
    // The network goes: the room hears the socket close, and so does the page.
    state.closed = () => {
      if (!open) return;
      open = false;
      room().closed(conn);
      link.onclose?.('gone');
    };
    room().open(conn);
    return link;
  };
}

const running: RoomSession[] = [];

async function players(opts: Partial<SessionOptions>[], lag = 5) {
  const room = new Room('7ROOMS', 'local', new MemoryStore(), { now: () => performance.now() });
  const all = [];
  for (const [k, o] of opts.entries()) {
    const net: { lag: number; eat: boolean; closed?: () => void } = { lag, eat: false };
    const driver = new StubDriver();
    const session = new RoomSession(
      driver,
      wire(() => room, net),
      {
        name: ['Ada', 'Sam', 'Kit'][k]!,
        color: k,
        ...(k === 0 ? { create: { cityName: 'Twinbrook' } } : {}),
        ...o,
      },
    );
    const notices: NetNotice[] = [];
    session.onNotice = (n) => notices.push(n);
    running.push(session);
    let ready = false;
    const started = session.start().then(() => (ready = true));
    for (let t = 0; t < 40 && !ready; t++) await vi.advanceTimersByTimeAsync(100);
    await started;
    all.push({ session, driver, net, notices, texts: () => notices.map((n) => n.text) });
  }
  // Joiners are in step at their first report.
  await vi.advanceTimersByTimeAsync(3000);
  return { room, all };
}
const later = (ms: number) => vi.advanceTimersByTimeAsync(ms);
const ROAD = { type: 'setPolicy', id: 'recycling', on: true } as never;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'performance'] });
});
afterEach(() => {
  for (const s of running.splice(0)) s.leave();
  vi.useRealTimers();
});

describe('one player in two tabs', () => {
  it('the tab they came in from last has the place, and the other says so and stops', async () => {
    const { room, all } = await players([{}, {}]);
    const sam = all[1]!;
    const other = new RoomSession(
      new StubDriver(),
      wire(() => room, { lag: 5, eat: false }),
      { name: 'Sam', color: 1, rejoin: sam.session.credentials! },
    );
    running.push(other);
    let states = 0;
    other.onChange = () => states++;
    void other.start();
    await later(30_000);
    expect(other.state).toBe('playing');
    expect(sam.session.state).toBe('closed');
    expect(sam.session.error).toMatch(/another tab/);
    // Neither puts the other out again.
    expect(sam.texts().filter((t) => t === 'Reconnecting…')).toHaveLength(0);
    expect(room.info.pacer).toBe(1);
    expect(states).toBeLessThan(20);
  });

  it('a line that was given up for dead doesn’t put out the player who is back on a new one', async () => {
    const { all } = await players([{}, {}]);
    const sam = all[1]!;
    // Sam's page gives the line up; the room hasn't noticed, and says goodbye to it as Sam comes back.
    (sam.session as unknown as { dropped(why: string): void }).dropped('nothing came down it any more');
    await later(3000);
    expect(sam.session.state).toBe('playing');
    expect(sam.texts()).toEqual(expect.arrayContaining(['Reconnecting…', 'Back in the room']));
  });
});

describe('a lid shut on a friend’s laptop', () => {
  /** The page says nothing more, and its connection stays open. */
  const asleep = (p: { net: { eat: boolean } }, on: boolean) => (p.net.eat = on);

  it('stops the city for a few seconds, not for good: the next player keeps time till they’re back', async () => {
    const { room, all } = await players([{}, {}, {}]);
    const [ada, sam, kit] = all;
    ada!.session.setSpeed(1);
    await later(3000);
    expect(room.info.pacer).toBe(1);
    asleep(ada!, true);
    const at = sam!.driver.tick;
    await later(5000);
    // (No sooner than a page might be held up by a long save.)
    expect(room.info.pacer).toBe(1);
    await later(15_000);
    expect(room.info.pacer).toBe(2);
    expect(sam!.driver.tick).toBeGreaterThan(at + 50);
    expect(kit!.driver.tick).toBeGreaterThan(at + 50);
    expect([sam!.session.waitingFor, kit!.session.waitingFor]).toEqual([null, null]);
    // The lid opens: the host keeps time again.
    asleep(ada!, false);
    await later(3000);
    expect(room.info.pacer).toBe(1);
    const back = sam!.driver.tick;
    await later(3000);
    expect(sam!.driver.tick).toBeGreaterThan(back);
  });

  it('not at all when it’s a guest’s (`relay/late.ts`), and nobody who only waits is taken for asleep', async () => {
    const { room, all } = await players([{}, {}, {}]);
    const [ada, sam, kit] = all;
    ada!.session.setSpeed(1);
    await later(3000);
    asleep(kit!, true);
    const at = ada!.driver.tick;
    const names = new Set<string | null>();
    for (let k = 0; k < 18; k++) {
      const was = ada!.driver.tick;
      await later(1000);
      expect(ada!.driver.tick).toBeGreaterThan(was);
      names.add(ada!.session.waitingFor);
    }
    expect(ada!.driver.tick).toBeGreaterThan(at + 50);
    expect([...names]).toEqual([null]);
    expect(room.info.pacer).toBe(1);
    const shown = (id: number) => ada!.session.players.find((p) => p.id === id)!.visible;
    expect([1, 2, 3].map(shown)).toEqual([true, true, false]);
    asleep(kit!, false);
    await later(1500);
    expect([1, 2, 3].map(shown)).toEqual([true, true, true]);
    expect(sam!.session.state).toBe('playing');
  });

  it('nobody is taken for asleep because the city was paused for a while', async () => {
    const { room, all } = await players([{}, {}]);
    const [ada, sam] = all;
    ada!.session.setSpeed(0);
    await later(10 * 60_000);
    sam!.session.setSpeed(1);
    await later(200);
    expect(room.info.pacer).toBe(1);
    expect(sam!.session.players.map((p) => p.visible)).toEqual([true, true]);
  });
});

describe('a spending limit', () => {
  it('as big as the host likes is the most a room takes, and they stay in their room', async () => {
    const { room, all } = await players([{}, {}]);
    const host = all[0]!.session;
    for (const [limit, held] of [
      [5000, 5000],
      [10_000_000_000, 1_000_000_000],
      [Number.MAX_VALUE, 1_000_000_000],
      [null, null],
    ] as const) {
      host.setSpendLimit(limit);
      await later(500);
      expect([host.state, room.info.rules.spendLimit]).toEqual(['playing', held]);
    }
  });
});

describe('a brush dragged briskly', () => {
  it('paints all it passes over, however fast it goes, and the player stays in the room', async () => {
    const { all } = await players([{}, {}]);
    const sam = all[1]!;
    const answers: unknown[] = [];
    // Fourteen seconds of the smallest brush at thirty strokes a second, its hand on show all the while.
    for (let k = 0; k < 420; k++) {
      void sam.session.command(ROAD).then((r) => answers.push(r));
      if (k % 7 === 0) sam.session.sendPresence({ at: [k, 0], tool: 'zone' });
      await later(33);
    }
    expect(sam.session.state).toBe('playing');
    await later(40_000);
    expect(answers).toHaveLength(420);
    expect(new Set(answers.map((a) => JSON.stringify(a)))).toEqual(new Set(['{"ok":true,"cost":0}']));
    expect(sam.session.state).toBe('playing');
  });

  it('strokes still to go when the line drops are answered with the rest, and none goes late', async () => {
    const { room, all } = await players([{}, {}]);
    const sam = all[1]!;
    const answers: { ok: boolean }[] = [];
    for (let k = 0; k < 100; k++) void sam.session.command(ROAD).then((r) => answers.push(r));
    await later(20);
    sam.net.closed!();
    await later(3000);
    expect(sam.session.state).toBe('playing');
    expect(answers).toHaveLength(100);
    const done = answers.filter((a) => a.ok).length;
    expect(done).toBeGreaterThan(30);
    expect(done).toBeLessThan(60);
    const before = room.received;
    await later(500);
    expect(room.received - before).toBeLessThan(8);
  });
});

describe('what was sent as the line dropped', () => {
  it('a command that never reached the room is answered once the player is back in it', async () => {
    const { all } = await players([{}, {}]);
    const sam = all[1]!;
    // One that arrived, still to be applied here; then one that goes nowhere, and the line drops.
    sam.driver.hold = true;
    const first = vi.fn();
    void sam.session.command(ROAD).then(first);
    await later(50);
    sam.net.eat = true;
    const lost = vi.fn();
    void sam.session.command(ROAD).then(lost);
    await later(50);
    sam.net.closed!();
    sam.net.eat = false;
    await later(2000);
    expect(sam.session.state).toBe('playing');
    expect(lost).toHaveBeenCalledWith({
      ok: false,
      reason: 'The connection dropped before this reached the room: try it again',
    });
    // The one the room has is still coming, and says so when it's done.
    expect(first).not.toHaveBeenCalled();
    sam.driver.release();
    await later(1);
    expect(first).toHaveBeenCalledWith({ ok: true, cost: 0 });
  });

  it('one ordered while the player was away is told as done, not lost', async () => {
    const { all } = await players([{}, {}]);
    const sam = all[1]!;
    const sent = vi.fn();
    void sam.session.command(ROAD).then(sent);
    // It gets there; the answer doesn't.
    await later(7);
    sam.net.closed!();
    await later(2000);
    expect(sent).toHaveBeenCalledTimes(1);
    expect(sent).toHaveBeenCalledWith({ ok: true, cost: 0 });
  });

  it('after a fresh copy of the city, one nobody can answer for says to look first', async () => {
    const { room, all } = await players([{}, {}]);
    const sam = all[1]!;
    sam.net.eat = true;
    const lost = vi.fn();
    void sam.session.command(ROAD).then(lost);
    await later(50);
    // The room was lost with its last events meanwhile, so it catches Sam up from a snapshot.
    (room as unknown as { lost: [number, number][] }).lost = [[-2, 1_000_000]];
    sam.net.closed!();
    sam.net.eat = false;
    await later(12_000);
    expect(sam.session.state).toBe('playing');
    expect(lost).toHaveBeenCalledTimes(1);
    expect((lost.mock.calls[0]![0] as { reason: string }).reason).toMatch(
      /^The connection dropped.*see whether it’s there/,
    );
  });

  it('chat says whether it went, so the box can keep what didn’t', async () => {
    const { all } = await players([{}, {}]);
    const [ada, sam] = all;
    expect(sam!.session.chat('hello')).toBe(true);
    await later(50);
    expect(ada!.texts()).toContain('hello');
    sam!.net.closed!();
    await later(1);
    expect(sam!.session.state).toBe('reconnecting');
    expect(sam!.session.chat('are you there?')).toBe(false);
    await later(2000);
    // Faster than the room takes lines: not sent, rather than sent and dropped.
    const went = Array.from({ length: 6 }, (_, k) => sam!.session.chat(`line ${k}`));
    expect(went).toEqual([true, true, true, false, false, false]);
    await later(50);
    expect(ada!.texts().filter((t) => t.startsWith('line'))).toEqual(['line 0', 'line 1', 'line 2']);
  });
});

describe('the host’s say over what a player may do', () => {
  const OFF: Permission[] = ['bulldoze', 'money', 'policies', 'projects'];

  it.each([
    [60, 250],
    [150, 450],
    [5, 5],
  ])(
    'four boxes unticked one after another stay unticked (%i ms each way, a click every %i ms)',
    async (lag, every) => {
      const { room, all } = await players([{}, {}], lag);
      const [ada, sam] = all;
      const now = () => permsOf(ada!.session.room!.rules, sam!.session.you);
      for (const p of OFF) {
        // As the panel does: the whole list, from what it shows now.
        ada!.session.setPermissions(
          sam!.session.you,
          now().filter((x) => x !== p),
        );
        expect(now()).not.toContain(p);
        await later(every);
      }
      await later(5000);
      for (const p of OFF) {
        expect(now()).not.toContain(p);
        expect(permsOf(room.info.rules, sam!.session.you)).not.toContain(p);
        expect(permsOf(sam!.session.room!.rules, sam!.session.you)).not.toContain(p);
      }
      expect(now()).toHaveLength(5);
    },
  );

  it('a change the room turned away for going too fast is asked again', async () => {
    const { room, all } = await players([{}, {}], 20);
    const [ada, sam] = all;
    const now = () => permsOf(ada!.session.room!.rules, sam!.session.you);
    for (let k = 0; k < 15; k++) {
      const has = now().includes('speed');
      ada!.session.setPermissions(
        sam!.session.you,
        has ? now().filter((x) => x !== 'speed') : [...now(), 'speed'],
      );
      await later(30);
    }
    await later(10_000);
    expect(now()).not.toContain('speed');
    expect(permsOf(room.info.rules, sam!.session.you)).not.toContain('speed');
  });
});

describe('notices about the others', () => {
  it('a new player joined, once; one who comes back is back, and no more', async () => {
    const { all } = await players([{}, {}]);
    const [ada, sam] = all;
    expect(ada!.texts()).toEqual(['Sam is joining', 'Sam joined']);
    ada!.notices.length = 0;
    sam!.net.closed!();
    await later(5000);
    expect(ada!.texts()).toEqual(['Sam left', 'Sam is back']);
  });

  it('a player who came back by a fresh copy of the city is back, not new', async () => {
    const { room, all } = await players([{}, {}]);
    const [ada, sam] = all;
    ada!.notices.length = 0;
    (room as unknown as { lost: [number, number][] }).lost = [[-2, 1_000_000]];
    sam!.net.closed!();
    await later(12_000);
    expect(sam!.session.state).toBe('playing');
    expect(ada!.texts()).toEqual(['Sam left', 'Sam is back']);
  });

  it('a player caught up after falling out of step is back in step, and never “joined”', async () => {
    const { all } = await players([{}, {}]);
    const [ada, sam] = all;
    ada!.notices.length = 0;
    for (const [p, sum] of [
      [ada!, 'right'],
      [sam!, 'wrong'],
    ] as const)
      p.driver.emit({ type: 'checksum', tick: 60, sum });
    await later(12_000);
    expect(ada!.texts()).toEqual(["Sam's game fell out of step; catching up", 'Sam is back in step']);
  });
});

describe('a room back from a crash with the city as it last kept it', () => {
  it('doesn’t judge a player given the very copy they came in by on the game they had', async () => {
    const { room, all } = await players([{}, {}]);
    const [ada, sam] = all;
    // What was done last is lost, and with it the game each of them has.
    (room as unknown as { lost: [number, number][] }).lost = [[-2, 1_000_000]];
    sam!.driver.loadShared = () => new Promise((loaded) => setTimeout(loaded, 3000));
    sam!.driver.emit({ type: 'checksum', tick: 60, sum: 'lost' });
    sam!.net.closed!();
    await later(100);
    ada!.net.closed!();
    // Sam is back first, and his city opens while Ada's plays on.
    await later(2000);
    ada!.driver.emit({ type: 'checksum', tick: 60, sum: 'kept' });
    await later(8000);
    sam!.driver.emit({ type: 'checksum', tick: 60, sum: 'kept' });
    await later(2000);
    expect([ada, sam].map((p) => p!.session.state)).toEqual(['playing', 'playing']);
    for (const p of all) expect(p.texts().filter((t) => /out of step/.test(t))).toEqual([]);
  });
});

describe('sharing a city', () => {
  it('starts the room at the speed the city had, and asks an older room for it before time moves', async () => {
    const { room, all } = await players([{ create: { cityName: 'Twinbrook', speed: 0 } }]);
    expect(room.info.speed).toBe(0);
    await later(5000);
    expect(room.allowed).toBe(0);
    expect(all[0]!.texts()).toEqual([]);
    // A room from before this starts everyone at 1× whatever it's told: the page then asks for the speed.
    const says: { t: string; speed?: number }[] = [];
    const old: Link = {
      onmessage: null,
      onclose: null,
      close: () => undefined,
      send: (t) => {
        const m = JSON.parse(t) as { t: string; speed?: number };
        says.push(m);
        if (m.t === 'hello')
          setTimeout(() =>
            old.onmessage?.(
              JSON.stringify({
                t: 'welcome',
                you: 1,
                secret: 's',
                join: 'upload',
                players: [],
                room: { ...room.info, speed: 1 },
              }),
            ),
          );
      },
    };
    const s = new RoomSession(new StubDriver(), async () => old, {
      name: 'Ada',
      color: 0,
      create: { cityName: 'Twinbrook', speed: 0 },
    });
    running.push(s);
    void s.start().catch(() => undefined);
    await later(50);
    expect(says.find((m) => m.t === 'speed')).toEqual({ t: 'speed', speed: 0 });
    expect(says.findIndex((m) => m.t === 'speed')).toBeLessThan(says.findIndex((m) => m.t === 'snap'));
    // (Asked for, so it needed no new protocol; City Life, the builder, paints and a duck, friends down in the street,
    // and the bug swarm's rules have raised it since, and what came after.)
    expect(PROTOCOL_VERSION).toBe(17);
  });
});
