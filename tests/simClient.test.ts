import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bootProblem } from '../src/client/bootProblem';
import { SimClient } from '../src/client/simClient';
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

  it('has plain words for a browser without 3D, and for anything else', () => {
    expect(bootProblem(new Error('Error creating WebGL context.'))).toMatch(/can’t draw 3D/);
    expect(bootProblem('x is not a function')).toMatch(/couldn’t start/);
  });
});
