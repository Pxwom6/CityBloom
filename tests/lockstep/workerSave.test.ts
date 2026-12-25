import { afterAll, describe, expect, it, vi } from 'vitest';
import { decodeSave, encodeSave, slotRecord } from '../../src/client/saves';
import type { MainToWorker, WorkerToMain } from '../../src/sim/protocol';
import { challengeFor, challengeOptions } from '../../src/data/challenges';
import { CHALLENGE_TOWN, replayRun, RUN_VERSION, type RunEntry } from '../../src/sim/runReplay';
import type { PackedSave, RunFinal, SaveFile } from '../../src/sim/save';
import { Sim } from '../../src/sim/sim';
import { TICKS_PER_MONTH } from '../../src/sim/time';

/**
 * Autosaves without a stop (December 2026): the worker turns the city into a finished save file (JSON,
 * gzipped, with what the page adds to its head) and the page only puts the bytes away. The page did both
 * itself, a sixth to half a second at a time on a phone. The file is the one the page made.
 */
const out: { msg: WorkerToMain; moved: Transferable[] }[] = [];
const scope = {
  postMessage: (msg: WorkerToMain, moved: Transferable[]) => out.push({ msg, moved }),
  onmessage: null as ((e: { data: MainToWorker }) => void) | null,
};
vi.useFakeTimers();
(globalThis as unknown as { self: unknown }).self = scope;
await import('../../src/sim/worker');
const send = (data: MainToWorker) => scope.onmessage!({ data });
afterAll(() => vi.useRealTimers());

const reply = (id: number) => {
  const r = out.find((o) => o.msg.type === 'reply' && o.msg.id === id)!;
  return { ...(r.msg as Extract<WorkerToMain, { type: 'reply' }>), moved: r.moved };
};
/** Gzip notes the time it was made (bytes 4 to 7): everything else must match. */
const undated = (b: Uint8Array) => Buffer.from([...b.slice(0, 4), 0, 0, 0, 0, ...b.slice(8)]);

describe('a save made in the worker', () => {
  it('is the file the page made, to the byte, with the page’s own lines in it', () => {
    send({ type: 'init', options: { seed: 'pack', preset: 'river', sandbox: true, cityName: 'Packham' } });
    send({ type: 'advance', id: 1, ticks: TICKS_PER_MONTH + 7 });
    const add = {
      region: { invite: '7ABC', slot: 2 },
      timelapse: 'tl1',
      models: [{ hash: '0123456789abcdef', name: 'Hall', target: { civic: 'landmark1' }, glb: 'AAAA' }],
    };
    send({ type: 'save', id: 2, pack: add });
    send({ type: 'save', id: 3 });
    const packed = reply(2).result as PackedSave;
    const plain = reply(3).result as SaveFile;
    // What the page did: its lines after the worker's, then JSON and gzip.
    plain.meta = { ...plain.meta, savedAt: packed.meta.savedAt, ...add };
    expect(undated(packed.data).equals(undated(encodeSave(plain)))).toBe(true);
    // The city in it is the city.
    const back = decodeSave(packed.data);
    expect(back.meta).toEqual(plain.meta);
    expect(Sim.fromSave(back).hash()).toBe(Sim.fromSave(plain).hash());
    // The bytes are handed over, not copied, and the page isn't sent the models it already has.
    expect(reply(2).moved).toEqual([packed.data.buffer]);
    expect(packed.meta).toMatchObject({ cityName: 'Packham', tick: TICKS_PER_MONTH + 7, timelapse: 'tl1' });
    expect(packed.meta).not.toHaveProperty('models');
    // It goes in the slot as it is.
    const rec = slotRecord('auto', packed);
    expect(rec.data).toBe(packed.data);
    expect(rec).toMatchObject({
      slot: 'auto',
      label: 'Autosave',
      cityName: 'Packham',
      bytes: packed.data.byteLength,
      savedAt: packed.meta.savedAt,
      tick: TICKS_PER_MONTH + 7,
    });
    // An imported save, whole, still goes in too.
    expect(decodeSave(slotRecord('s1', plain).data).meta).toEqual(plain.meta);
  });

  it('says when it couldn’t be made, so the page isn’t left waiting', () => {
    const save = vi.spyOn(Sim.prototype, 'save').mockImplementationOnce(() => {
      throw new Error('Out of memory');
    });
    send({ type: 'save', id: 4, pack: {} });
    expect(reply(4).failed).toMatch(/Out of memory/);
    save.mockRestore();
  });

  it('says when a test’s time failed: the page waited for ever, and nothing said why', () => {
    const step = vi.spyOn(Sim.prototype, 'step').mockImplementationOnce(() => {
      throw new Error('No such street');
    });
    send({ type: 'advance', id: 5, ticks: 10 });
    expect(reply(5).failed).toMatch(/No such street/);
    step.mockRestore();
    send({ type: 'advance', id: 6, ticks: 1 });
    expect(reply(6).result).toBeGreaterThan(0);
  });

  it('says when a city couldn’t be founded, so the loading screen isn’t left waiting', () => {
    const create = vi.spyOn(Sim, 'create').mockImplementationOnce(() => {
      throw new Error('No room for a highway');
    });
    out.length = 0;
    send({ type: 'init', options: { seed: 'no', preset: 'river' } });
    expect(out.map((o) => o.msg)).toContainEqual({ type: 'loadFailed', message: 'No room for a highway' });
    create.mockRestore();
  });
});

describe('a weekly challenge shared with friends', () => {
  const def = { ...challengeFor(51), months: 2 };
  const found = () => send({ type: 'init', options: challengeOptions(def, CHALLENGE_TOWN) });
  const save = (id: number) => {
    send({ type: 'save', id, pack: {} });
    return slotRecord('challenge', reply(id).result as PackedSave);
  };
  const run = (id: number) => {
    send({ type: 'challengeRun', id });
    return reply(id).result as (RunFinal & { entries: RunEntry[] }) | null;
  };

  it('is still the challenge in its saves, and has no run to post: what friends did isn’t in it', () => {
    found();
    send({ type: 'advance', id: 20, ticks: 300 });
    expect(save(21).challenge).toEqual({ week: 51, done: false });
    expect(run(22)!.entries).toEqual([{ tick: 300, settle: true }]);
    send({ type: 'share', player: 1, lastSeq: -1 });
    const cmd = { type: 'setTax', zone: 'R', wealth: 'all', rate: 0.12 } as const;
    send({ type: 'stamped', events: [{ tick: 300, seq: 0, ev: { kind: 'cmd', by: 2, cmd } }], allow: 340 });
    vi.advanceTimersByTime(3000);
    expect(save(23).challenge).toEqual({ week: 51, done: false });
    send({ type: 'unshare' });
    send({ type: 'advance', id: 24, ticks: 3 * TICKS_PER_MONTH });
    expect(save(25).challenge).toEqual({ week: 51, done: true });
    expect(run(26)).toBeNull();
  });

  it('once it is over keeps the run it ended with, which replays to the same score', () => {
    found();
    send({ type: 'advance', id: 30, ticks: 3 * TICKS_PER_MONTH });
    const ended = run(31)!;
    send({ type: 'share', player: 1, lastSeq: -1 });
    send({ type: 'save', id: 32 });
    send({ type: 'load', save: structuredClone(reply(32).result as SaveFile) });
    expect(run(33)).toEqual(ended);
    expect(replayRun({ v: RUN_VERSION, week: 51, def, ...ended })).toMatchObject({ ok: true });
  });
});
