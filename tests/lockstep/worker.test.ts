import { readFileSync } from 'node:fs';
import { afterAll, describe, expect, it, vi } from 'vitest';
import type { MainToWorker, WorkerToMain } from '../../src/sim/protocol';
import type { Stamped } from '../../src/sim/lockstep';
import { Lockstep } from '../../src/sim/lockstep';
import { TICKS_PER_HOUR, TICKS_PER_MONTH } from '../../src/sim/time';
import { Sim } from '../../src/sim/sim';
import { ClientWorld } from '../../src/client/world';
import type { Command } from '../../src/sim/commands';
import { CHALLENGE_TOWN, type ChallengeRun } from '../../src/sim/runReplay';
import { challengeOptions } from '../../src/data/challenges';
import { placeAlong } from '../helpers';

/**
 * The worker's shared mode (M29), run in Node with a stand-in worker scope: it applies stamped
 * events at their ticks, never drops one, reports how far behind it is and an hourly checksum that
 * matches a runner fed the same events, settles and snapshots on request, and flags late events.
 */
const out: WorkerToMain[] = [];
const scope = {
  postMessage: (m: WorkerToMain) => out.push(m),
  onmessage: null as ((e: { data: MainToWorker }) => void) | null,
};
vi.useFakeTimers();
(globalThis as unknown as { self: unknown }).self = scope;
await import('../../src/sim/worker');
const send = (data: MainToWorker) => scope.onmessage!({ data });
afterAll(() => vi.useRealTimers());

const OPTIONS = { seed: 'worker', preset: 'river' as const, sandbox: true };

describe('the worker in a shared city (M29)', () => {
  it('runs to the tick the room allows, applying events at their ticks, with matching checksums', () => {
    send({ type: 'init', options: OPTIONS });
    send({ type: 'share', player: 2, lastSeq: -1 });
    const ref = new Lockstep(Sim.create(OPTIONS));
    const n = ref.sim.state.net.nodes.get(ref.sim.state.highway.connect)!;
    const events: Stamped[] = [
      {
        tick: 5,
        seq: 0,
        ev: {
          kind: 'cmd',
          by: 1,
          ref: 7,
          cmd: {
            type: 'buildRoad',
            road: 'avenue',
            points: [
              { x: n.x, z: n.z },
              { x: n.x + 300, z: n.z },
            ],
          },
        },
      },
      {
        tick: 5,
        seq: 1,
        ev: {
          kind: 'cmd',
          by: 2,
          cmd: {
            type: 'zone',
            zone: 'R',
            area: {
              kind: 'brush',
              points: [
                { x: n.x + 30, z: n.z - 30 },
                { x: n.x + 280, z: n.z - 30 },
              ],
              radius: 25,
            },
          },
        },
      },
      { tick: 130, seq: 2, ev: { kind: 'settle', taker: 2, reason: 'snapshot' } },
      { tick: 131, seq: 3, ev: { kind: 'cmd', by: 1, cmd: { type: 'cheat', cheat: 'addMoney', amount: 5 } } },
    ];
    for (const e of events) ref.push(structuredClone(e));
    const allow = 3 * TICKS_PER_HOUR + 7;
    ref.allow(allow);
    ref.run();
    send({ type: 'stamped', events, allow });
    // The worker's loop catches up in 35 ms slices every 50 ms.
    for (let i = 0; i < 400; i++) {
      vi.advanceTimersByTime(50);
      const frame = out.filter((m) => m.type === 'frame').at(-1);
      if (frame?.type === 'frame' && frame.perf.behind === 0) break;
    }
    const frame = out.filter((m) => m.type === 'frame').at(-1)!;
    expect(frame.type === 'frame' && frame.perf.behind).toBe(0);
    const sums = out.filter((m) => m.type === 'checksum');
    expect(sums.map((m) => m.type === 'checksum' && m.tick)).toEqual([60, 120, 180]);
    for (const m of sums) if (m.type === 'checksum') expect(m.sum).toBe(ref.checksums.get(m.tick));
    const applied = out.flatMap((m) => (m.type === 'applied' ? m.list : []));
    expect(applied.map((a) => [a.tick, a.seq, a.result?.ok])).toEqual([
      [5, 0, true],
      [5, 1, true],
      [131, 3, false],
    ]);
    expect(applied[2]!.result).toMatchObject({ reason: 'Cheats are off in a shared city' });
    const snap = out.find((m) => m.type === 'snapshot' && m.reason === 'snapshot');
    expect(out.find((m) => m.type === 'snapshot' && m.reason === 'upload')).toBeTruthy();
    expect(snap?.type === 'snapshot' && snap.tick).toBe(130);
    if (snap?.type === 'snapshot') {
      expect(snap.snapshot.seq).toBe(2);
      // A joiner from the snapshot, given what came after, ends where the others are.
      const joiner = new Lockstep(Sim.fromSave(snap.snapshot.save), snap.snapshot.seq);
      joiner.sim.setHistoryState(snap.snapshot.history);
      joiner.eventHash = snap.snapshot.eventHash;
      for (const e of events) joiner.push(structuredClone(e));
      joiner.allow(allow);
      joiner.run();
      expect(joiner.checksums.get(180)).toBe(ref.checksums.get(180));
    }
  });

  it('commands and time from the page are refused while shared; a late event is reported', () => {
    out.length = 0;
    send({ type: 'command', id: 1, cmd: { type: 'setPolicy', id: 'recycling', on: true } });
    send({ type: 'advance', id: 2, ticks: 100 });
    const replies = out.filter((m) => m.type === 'reply');
    expect(replies[0]).toMatchObject({ result: { ok: false } });
    expect(replies[1]).toMatchObject({ result: 3 * TICKS_PER_HOUR + 7 });
    send({
      type: 'stamped',
      events: [{ tick: 10, seq: 9, ev: { kind: 'cmd', by: 1, cmd: { type: 'undo' } } }],
      allow: TICKS_PER_MONTH,
    });
    expect(out.find((m) => m.type === 'late')).toMatchObject({ tick: 10, seq: 9 });
  });

  it('a player brought back from an older copy doesn’t hear the same news twice', () => {
    const at = Sim.create(OPTIONS);
    const n = at.state.net.nodes.get(at.state.highway.connect)!;
    const cmd = (tick: number, seq: number, c: Command): Stamped => ({
      tick,
      seq,
      ev: { kind: 'cmd', by: 1, cmd: c },
    });
    const events = [
      cmd(5, 0, {
        type: 'buildRoad',
        road: 'avenue',
        points: [
          { x: n.x, z: n.z },
          { x: n.x + 400, z: n.z },
        ],
      }),
    ];
    // Two parks along it, one before the copy's news was heard and one after.
    at.dispatch(events[0]!.ev.kind === 'cmd' ? events[0]!.ev.cmd : (null as never));
    const avenue = [...at.state.net.segments.values()].find((s) => s.type === 'avenue')!.id;
    const parks = [0, 1].map((): Command => {
      const { def, x, z, angle, side } = at.state.civics.get(placeAlong(at, 'park_small', avenue))!;
      return { type: 'placeBuilding', def, x, z, angle, side };
    });
    events.push(cmd(100, 1, parks[0]!), cmd(300, 2, parks[1]!));

    send({ type: 'init', options: OPTIONS });
    out.length = 0;
    send({ type: 'share', player: 1, lastSeq: -1 });
    const copy = out.find((m) => m.type === 'snapshot');
    if (copy?.type !== 'snapshot') throw new Error('no copy of the city');
    const built = () =>
      out
        .flatMap((m) => (m.type === 'frame' ? (m.diff.events ?? []) : []))
        .filter((e) => e.kind === 'civicBuilt').length;
    send({ type: 'stamped', events: events.slice(0, 2), allow: 200 });
    vi.advanceTimersByTime(1000);
    expect(built()).toBe(1);
    // Out of step: the room's copy, from before the park, played over again and past where it was.
    send({ type: 'loadShared', snapshot: copy.snapshot, player: 1, resync: true });
    send({ type: 'stamped', events, allow: 400 });
    vi.advanceTimersByTime(2000);
    const last = out.filter((m) => m.type === 'frame').at(-1);
    expect(last?.type === 'frame' && last.diff.tick).toBe(400);
    expect(built(), 'the first park once, and the second').toBe(2);
    // (Somebody new to the city hears it all.)
    out.length = 0;
    send({ type: 'loadShared', snapshot: copy.snapshot, player: 2 });
    send({ type: 'stamped', events, allow: 400 });
    vi.advanceTimersByTime(2000);
    expect(built()).toBe(2);
  });

  it('a page brought back from a copy sees the city as it is, not as it left it', () => {
    send({ type: 'init', options: OPTIONS });
    const frames = () => out.filter((m) => m.type === 'frame').map((m) => m.diff);
    const first = out.filter((m) => m.type === 'ready').at(-1)!;
    const world = new ClientWorld(structuredClone(first.snapshot));
    send({ type: 'share', player: 2, lastSeq: -1 });
    const { x, z } = world.netState.nodes.get(world.highway.connect)!;
    const road = (ax: number, az: number, bx: number, bz: number): Command => ({
      type: 'buildRoad',
      road: 'street',
      points: [
        { x: x + ax, z: z + az },
        { x: x + bx, z: z + bz },
      ],
    });
    // One street that both have; then the page's line goes, and the others build on: a crossing that cuts the
    // street in two, and homes along it.
    const both = [road(0, 0, 320, 0)];
    const others: Command[] = [
      road(160, -140, 160, 140),
      {
        type: 'zone',
        zone: 'R',
        area: { kind: 'brush', points: [{ x: x + 160, z: z - 100 }], radius: 90 },
      },
    ];
    const theirs = new Lockstep(Sim.create(OPTIONS));
    const events = (list: Command[], from: number): Stamped[] =>
      list.map((cmd, k) => ({ tick: 5, seq: from + k, ev: { kind: 'cmd', by: 1, cmd } }));
    const shared = events(both, 0);
    send({ type: 'stamped', events: shared, allow: 5 });
    vi.advanceTimersByTime(400);
    out.splice(0).forEach((m) => m.type === 'frame' && world.applyFrame(structuredClone(m.diff)));
    for (const e of [...shared, ...events(others, 1)]) theirs.push(structuredClone(e));
    theirs.allow(20);
    theirs.run();
    const save = theirs.rebirth();

    send({
      type: 'loadShared',
      snapshot: { save, history: [], seq: 2, eventHash: theirs.eventHash },
      player: 2,
      resync: true,
    });
    // On for a day with nothing said but the time: every frame can be drawn, homes going up and all.
    send({ type: 'stamped', events: [], allow: 1_500 });
    vi.advanceTimersByTime(20_000);
    for (const diff of frames()) world.applyFrame(structuredClone(diff));
    theirs.allow(1_500);
    theirs.run();
    const { state } = theirs.sim;
    const ids = (m: ReadonlyMap<number, unknown>) => [...m.keys()].sort((a, b) => a - b);
    expect(world.stats.tick).toBe(1_500);
    expect(state.buildings.size).toBeGreaterThan(0);
    expect(ids(world.netState.segments)).toEqual(ids(state.net.segments));
    expect(ids(world.netState.blocks)).toEqual(ids(state.net.blocks));
    expect(ids(world.buildings)).toEqual(ids(state.buildings));
    expect([...world.trees]).toEqual([...state.trees]);
  });

  it('a challenge run watched to its end comes to the town and score it claims', () => {
    const run = JSON.parse(readFileSync('tests/fixtures/challenge/live-week50.json', 'utf8')) as ChallengeRun;
    send({ type: 'unshare' });
    send({ type: 'init', options: challengeOptions(run.def, CHALLENGE_TOWN) });
    out.length = 0;
    send({ type: 'watchRun', run });
    send({ type: 'watchRush', on: true });
    for (let i = 0; i < 2000 && !out.some((m) => m.type === 'runDone'); i++) vi.advanceTimersByTime(50);
    expect(out.find((m) => m.type === 'runDone')).toMatchObject({
      ok: true,
      hash: run.hash,
      score: run.score,
    });
  });

  it('single player keeps its own clock', () => {
    send({ type: 'unshare' });
    send({ type: 'init', options: OPTIONS });
    out.length = 0;
    send({ type: 'setSpeed', speed: 1 });
    vi.advanceTimersByTime(1000);
    send({ type: 'setSpeed', speed: 0 });
    const frame = out.filter((m) => m.type === 'frame').at(-1);
    expect(frame?.type === 'frame' && frame.diff.stats.tick).toBeGreaterThan(4);
    expect(frame?.type === 'frame' && frame.perf.behind).toBeUndefined();
  });
});
