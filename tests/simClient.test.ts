import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bootProblem } from '../src/client/bootProblem';
import { SimClient } from '../src/client/simClient';
import type { Command } from '../src/sim/commands';
import type { MainToWorker, WorkerToMain } from '../src/sim/protocol';
import type { SaveFile } from '../src/sim/save';

/** A stand-in for the browser's worker: what it's sent, and its answers and errors by hand. */
class FakeWorker {
  static last: FakeWorker;
  sent: MainToWorker[] = [];
  onmessage: ((e: { data: WorkerToMain }) => void) | null = null;
  onerror: ((e: { message?: string }) => void) | null = null;
  constructor() {
    FakeWorker.last = this;
  }
  postMessage(m: MainToWorker) {
    this.sent.push(m);
  }
  terminate() {}
}

/** Whether a promise has settled yet, and how. */
async function state(p: Promise<unknown>): Promise<string> {
  return Promise.race([
    p.then(
      () => 'done',
      (e: Error) => `failed: ${e.message}`,
    ),
    new Promise<string>((r) => setTimeout(() => r('waiting'), 5)),
  ]);
}

describe('a sim worker that can’t start', () => {
  beforeEach(() => vi.stubGlobal('Worker', FakeWorker));
  afterEach(() => vi.unstubAllGlobals());

  const make = () => {
    const client = new SimClient();
    client.onError = () => {};
    return { client, worker: FakeWorker.last };
  };

  it('fails whatever was asked of it, and says part of the game didn’t arrive', async () => {
    const { client, worker } = make();
    const city = client.init({ seed: 'x' });
    expect(await state(city)).toBe('waiting');
    // A script that doesn't download: an error event with no message.
    worker.onerror!({});
    expect(await state(city)).toMatch(/^failed/);
    const err = await city.catch((e: unknown) => e);
    expect(bootProblem(err)).toBe('Part of the game didn’t arrive. Check your connection, then try again.');
    // And what's asked afterwards (the page was still reading a save when the worker failed).
    expect(await state(client.load({} as SaveFile))).toMatch(/^failed/);
    expect(await state(client.init({}))).toMatch(/^failed/);
    // Joining a room, which waits on the room rather than the worker, hears of it too.
    const heard: Error[] = [];
    client.onDead((e) => heard.push(e));
    expect(heard).toEqual([err]);
  });

  it('carries on through an error in a worker that has started', async () => {
    const { client, worker } = make();
    const heard: Error[] = [];
    client.onDead((e) => heard.push(e));
    const city = client.init({});
    worker.onmessage!({ data: { type: 'ready', snapshot: {} as never } });
    expect(await state(city)).toBe('done');
    worker.onerror!({ message: 'boom' });
    expect(heard).toEqual([]);
    const next = client.init({});
    expect(await state(next)).toBe('waiting');
    worker.onmessage!({ data: { type: 'loadFailed', message: 'No such map' } });
    expect(await state(next)).toBe('failed: No such map');
  });

  it('keeps what happened in a friend’s city while this page was still being set out', async () => {
    const { client, worker } = make();
    const says = (data: unknown) => worker.onmessage!({ data: data as WorkerToMain });
    const frame = (tick: number) => ({ type: 'frame', diff: { tick, stats: { tick } }, perf: {}, speed: 1 });
    // (Of a city there was before: no business of this one's.)
    says(frame(1));
    const city = client.loadShared({} as never, 2);
    says({ type: 'ready', snapshot: {} });
    await city;
    // The room's city runs on: roads and houses the page has only its snapshot without.
    says(frame(10));
    says(frame(11));
    const seen: number[] = [];
    client.onFrame((diff) => seen.push(diff.tick));
    // Not before whoever listens has finished being made, and before anything that comes after.
    expect(seen).toEqual([]);
    await Promise.resolve();
    expect(seen).toEqual([10, 11]);
    says(frame(12));
    expect(seen).toEqual([10, 11, 12]);
  });

  it('has plain words for a browser without 3D, and for anything else', () => {
    expect(bootProblem(new Error('Error creating WebGL context.'))).toMatch(/can’t draw 3D/);
    expect(bootProblem('x is not a function')).toMatch(/couldn’t start/);
  });

  it('waits no longer for a worker given up as lost, and asks it again once it speaks', async () => {
    const { client, worker } = make();
    const all = [client.save(), client.query({ type: 'budget' }), client.command({} as never)];
    client.giveUp(new Error('The city isn’t answering'));
    expect(await Promise.all(all.map(state))).toEqual([
      'failed: The city isn’t answering',
      'failed: The city isn’t answering',
      'done',
    ]);
    // A command always comes to something its button can show.
    expect(await all[2]).toEqual({ ok: false, reason: 'The city isn’t answering' });
    const asked = worker.sent.length;
    expect(await state(client.save())).toMatch(/^failed/);
    expect(await client.preview({} as never)).toMatchObject({ ok: false });
    expect(worker.sent.length, 'nothing piles up in front of it').toBe(asked);
    worker.onmessage!({ data: { type: 'error', message: 'back' } });
    const again = client.save();
    expect(await state(again)).toBe('waiting');
    worker.onmessage!({ data: { type: 'reply', id: 4, result: 'saved' } });
    expect(await state(again)).toBe('done');
  });

  it('fails what is asked of a worker that never came', async () => {
    const { client, worker } = make();
    const before = client.query({ type: 'budget' });
    worker.onerror!({});
    expect(await state(before)).toMatch(/^failed/);
    expect(await state(client.save())).toMatch(/^failed/);
  });
});

describe('what a tool has just been told (net-smooth)', () => {
  beforeEach(() => vi.stubGlobal('Worker', FakeWorker));
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
  const park = (x: number): Command => ({
    type: 'placeBuilding',
    def: 'park_small',
    x,
    z: 0,
    angle: 0,
    side: 1,
  });

  it('is known when it is pressed: that very command’s, for a few seconds, and once', async () => {
    vi.useFakeTimers({ toFake: ['performance'] });
    const client = new SimClient();
    const worker = FakeWorker.last;
    const looked: Command[] = [];
    client.onPreview = (c) => looked.push(c);
    const look = async (x: number, cost: number, quiet = false) => {
      const p = client.preview(park(x), quiet);
      const id = (worker.sent.at(-1) as { id: number }).id;
      worker.onmessage!({ data: { type: 'reply', id, result: { ok: true, cost } } });
      return p;
    };
    await look(8, 100);
    await look(16, 200);
    expect(client.justLooked(park(16))).toEqual({ ok: true, cost: 200 });
    expect(client.takeLooked(park(8))).toEqual({ ok: true, cost: 100 });
    // Something was pressed: the rest was said of the city before it.
    expect(client.takeLooked(park(16))).toBeNull();
    await look(24, 300);
    expect(client.takeLooked(park(25))).toBeNull();
    await look(24, 300);
    vi.advanceTimersByTime(1500);
    expect(client.justLooked(park(24), 1000)).toBeNull();
    expect(client.justLooked(park(24))).toEqual({ ok: true, cost: 300 });
    vi.advanceTimersByTime(4500);
    expect(client.takeLooked(park(24))).toBeNull();
    // What is asked after a press is no tool looking round: nobody is shown it, nothing is kept.
    await look(32, 400, true);
    expect(client.takeLooked(park(32))).toBeNull();
    expect(looked).toHaveLength(4);
  });
});
