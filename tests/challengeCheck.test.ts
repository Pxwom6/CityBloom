/**
 * Checking the runs on the weekly challenge's board (M44): a page replays the top ones it hasn't checked and
 * tells the board. The board's honesty rests on it, so whatever comes back for a run there has to be an answer:
 * one that doesn't open, or can't be played, didn't replay. Only a request that failed says nothing.
 * The worker is the page's own (`runCheckWorker.ts`), run in this thread.
 */
import { gzipSync } from 'node:zlib';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CHALLENGE_PAGE,
  ChallengeClient,
  checkBoard,
  packRun,
  wasChecked,
  type BoardRow,
} from '../src/client/challenge';
import type { RunCheckReply } from '../src/client/runCheckWorker';
import { challengeFor } from '../src/data/challenges';
import { RUN_VERSION, replayRun, type RunEntry } from '../src/sim/runReplay';
import { Sim } from '../src/sim/sim';

const WEEK = 46;
const def = challengeFor(WEEK);

/** What the worker's module sees as itself, and the page's end of the one at work. */
const scope: {
  onmessage: ((e: { data: unknown }) => void) | null;
  postMessage: (r: RunCheckReply) => void;
} = {
  onmessage: null,
  postMessage: () => undefined,
};
class InThread {
  onmessage: ((e: { data: RunCheckReply }) => void) | null = null;
  onerror: ((e: { message: string }) => void) | null = null;
  postMessage(job: unknown): void {
    setTimeout(() => {
      scope.postMessage = (data) => this.onmessage?.({ data });
      scope.onmessage!({ data: structuredClone(job) });
    }, 0);
  }
  terminate(): void {
    this.onmessage = null;
  }
}

/** A board that hands out these runs (`null`: it doesn't answer) and keeps what it's told. */
function boardOf(runs: Record<number, { run: string; hash?: string; score?: number } | null>) {
  const told: { id: number; ok: boolean }[] = [];
  const client = new ChallengeClient('https://board.test', (async (url: string, init?: RequestInit) => {
    if (init?.method === 'POST') {
      told.push(JSON.parse(init.body as string) as { id: number; ok: boolean });
      return new Response('{"ok":true}');
    }
    const id = Number(new URL(url).searchParams.get('id'));
    const r = runs[id];
    if (!r) throw new TypeError('Failed to fetch');
    return new Response(
      JSON.stringify({ id, week: WEEK, name: 'Ada', score: 11_000, hash: '0123abcd', def, ...r }),
    );
  }) as unknown as typeof fetch);
  const rows: BoardRow[] = Object.keys(runs).map((id, k) => ({
    id: Number(id),
    rank: k + 1,
    name: 'Ada',
    score: 11_000,
    checked: false,
    run: true,
  }));
  return { client, rows, told };
}

describe('checking the runs on the board', () => {
  let honest: { run: string; hash: string; score: number };
  beforeAll(async () => {
    vi.stubGlobal('self', scope);
    vi.stubGlobal('Worker', InThread);
    await import('../src/client/runCheckWorker');
    // An empty town left alone for ten ticks: the hash and score it really comes to.
    const r = replayRun({ v: RUN_VERSION, week: WEEK, def, entries: [], end: 10, hash: '', score: -1 });
    honest = { run: await packRun([], 10), hash: r.hash, score: r.score };
  });
  beforeEach(() => {
    const kept = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => kept.get(k) ?? null,
      setItem: (k: string, v: string) => void kept.set(k, v),
    });
  });
  afterAll(() => vi.unstubAllGlobals());

  it('says yes to one that replays, and no to one that comes to something else', async () => {
    const b = boardOf({ 1: { run: honest.run }, 2: honest });
    await checkBoard(b.client, b.rows, 5);
    expect(b.told).toEqual([
      { id: 1, ok: false },
      { id: 2, ok: true },
    ]);
  });

  it('says no to one that doesn’t open, or holds what no player could have done', async () => {
    const cheat = [
      { tick: 1, cmd: { type: 'cheat', cheat: 'addMoney', amount: 1 } },
    ] as unknown as RunEntry[];
    const b = boardOf({ 1: { run: 'AAAA' }, 2: { run: await packRun(cheat, 10) } });
    expect(await checkBoard(b.client, b.rows, 5)).toEqual(b.told);
    expect(b.told).toEqual([
      { id: 1, ok: false },
      { id: 2, ok: false },
    ]);
  });

  it('says no to one the game can’t play through, but not for want of memory', async () => {
    const step = vi.spyOn(Sim.prototype, 'step');
    try {
      step.mockImplementation(() => {
        throw new RangeError('Array buffer allocation failed');
      });
      const b = boardOf({ 1: honest });
      await checkBoard(b.client, b.rows, 5);
      expect(b.told).toEqual([]);
      step.mockImplementation(() => {
        throw new TypeError('Cannot read properties of undefined');
      });
      await checkBoard(b.client, b.rows, 5);
      expect(b.told).toEqual([{ id: 1, ok: false }]);
    } finally {
      step.mockRestore();
    }
  });

  it('checks one that others have found right as well, once', async () => {
    const b = boardOf({ 1: { run: honest.run } });
    const rows = b.rows.map((r) => ({ ...r, checked: true }));
    expect(await checkBoard(b.client, rows, 5)).toEqual([{ id: 1, ok: false }]);
    expect(await checkBoard(b.client, rows, 5)).toEqual([]);
    expect(b.told).toEqual([{ id: 1, ok: false }]);
  });

  it('says nothing of one it couldn’t fetch, or in a browser that opens none, and asks again next time', async () => {
    const b = boardOf({ 1: null });
    expect(await checkBoard(b.client, b.rows, 5)).toEqual([]);
    const c = boardOf({ 1: honest });
    const opens = globalThis.DecompressionStream;
    vi.stubGlobal('DecompressionStream', undefined);
    expect(await checkBoard(c.client, c.rows, 5)).toEqual([]);
    vi.stubGlobal('DecompressionStream', opens);
    expect(await checkBoard(c.client, c.rows, 5)).toEqual([{ id: 1, ok: true }]);
    expect([b.told, c.told]).toEqual([[], [{ id: 1, ok: true }]]);
  });

  it('opens a run no further than any player’s could go', async () => {
    // It would replay, but for all that comes with it.
    const padded = gzipSync(`{"v":1,"entries":[],"end":10,"more":"${'0'.repeat(40_000_000)}"}`);
    const b = boardOf({ 1: { ...honest, run: padded.toString('base64') } });
    await checkBoard(b.client, b.rows, 5);
    expect(b.told).toEqual([{ id: 1, ok: false }]);
  });

  it('leaves one that takes too long to other pages, and goes on to the next', async () => {
    const b = boardOf({ 1: honest, 2: honest, 3: honest });
    let hung = 0;
    let ended = 0;
    class Hangs extends InThread {
      override postMessage(job: unknown): void {
        if (hung++) super.postMessage(job);
        // The first never answers: its time is up at once.
        else void vi.advanceTimersByTimeAsync(CHALLENGE_PAGE.checkMs);
      }
      override terminate(): void {
        ended++;
      }
    }
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'], shouldAdvanceTime: true });
    vi.stubGlobal('Worker', Hangs);
    try {
      // (Two at a time are asked of this page: the slow one is one of them.)
      expect(await checkBoard(b.client, b.rows, 2)).toEqual([{ id: 2, ok: true }]);
      expect(b.told).toEqual([{ id: 2, ok: true }]);
      expect([ended, wasChecked(1), wasChecked(3)]).toEqual([2, true, false]);
    } finally {
      vi.useRealTimers();
      vi.stubGlobal('Worker', InThread);
    }
  });
});
