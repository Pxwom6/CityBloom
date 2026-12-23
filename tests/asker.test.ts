import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Asker } from '../src/client/asker';

/** What a panel shows of the city, asked for again while it is open (`src/client/asker.ts`). */
describe('a question asked again and again', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  /** Questions put, to be answered by hand. */
  const city = () => {
    const waiting: { answer: (n: number) => void; fail: () => void }[] = [];
    let put = 0;
    const ask = () =>
      new Promise<number>((answer, reject) => {
        put++;
        waiting.push({ answer, fail: () => reject(new Error('no')) });
      });
    return { ask, waiting, put: () => put };
  };

  it('puts one at a time: a city held up for a minute is asked once, not once a second', async () => {
    const { ask, waiting, put } = city();
    const heard: number[] = [];
    const asker = new Asker(ask, 1000, (n) => heard.push(n));
    await vi.advanceTimersByTimeAsync(60_000);
    expect(put()).toBe(1);
    waiting.shift()!.answer(1);
    await vi.advanceTimersByTimeAsync(0);
    expect(put(), 'a late answer is brought up to date at once').toBe(2);
    waiting.shift()!.answer(2);
    await vi.advanceTimersByTimeAsync(999);
    expect(put()).toBe(2);
    await vi.advanceTimersByTimeAsync(1);
    expect(put()).toBe(3);
    // Closed with a question out: its answer is let go, and nothing more is asked.
    asker.stop();
    waiting.shift()!.answer(3);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(heard).toEqual([1, 2]);
    expect(put()).toBe(3);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('asks again after a failure, less and less often, and says how many there have been', async () => {
    let bad = true;
    const put: number[] = [];
    const fails: number[] = [];
    const heard = vi.fn();
    const from = performance.now();
    const asker = new Asker(
      async () => {
        put.push(Math.round((performance.now() - from) / 1000));
        if (bad) throw new Error('no');
        return 7;
      },
      700,
      heard,
      (n) => fails.push(n),
    );
    await vi.advanceTimersByTimeAsync(70_000);
    expect(put).toEqual([0, 1, 3, 7, 15, 31, 61]);
    expect(fails).toEqual([1, 2, 3, 4, 5, 6, 7]);
    bad = false;
    await vi.advanceTimersByTimeAsync(30_000);
    expect(heard).toHaveBeenCalledWith(7);
    asker.stop();
  });

  it('asks once when once is enough', async () => {
    const heard = vi.fn();
    new Asker(async () => 1, null, heard);
    await vi.advanceTimersByTimeAsync(60_000);
    expect(heard).toHaveBeenCalledTimes(1);
  });
});
