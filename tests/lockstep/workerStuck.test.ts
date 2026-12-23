import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MainToWorker, WorkerToMain } from '../../src/sim/protocol';
import { Sim } from '../../src/sim/sim';

/**
 * When something goes wrong in the city's worker (December 2026): everything asked for by number is answered, and a
 * city whose every tick fails says that it has stopped. A question that threw was never answered (the panel
 * that asked waited for good), and a city that couldn't go on stood still with nothing said.
 */
const out: WorkerToMain[] = [];
const scope = {
  postMessage: (msg: WorkerToMain) => void out.push(msg),
  onmessage: null as ((e: { data: MainToWorker }) => void) | null,
};
vi.useFakeTimers();
(globalThis as unknown as { self: unknown }).self = scope;
await import('../../src/sim/worker');
const send = (data: MainToWorker) => scope.onmessage!({ data });
const reply = (id: number) =>
  out.find((m): m is Extract<WorkerToMain, { type: 'reply' }> => m.type === 'reply' && m.id === id);
const stuck = () =>
  out.filter((m): m is Extract<WorkerToMain, { type: 'stuck' }> => m.type === 'stuck').map((m) => m.message);
const tick = () => out.findLast((m) => m.type === 'frame')!.diff.stats.tick;
afterAll(() => void vi.useRealTimers());

describe('a worker something goes wrong in', () => {
  it('answers what is asked of it with no city open', () => {
    send({ type: 'query', id: 1, q: { type: 'budget' } });
    send({ type: 'command', id: 2, cmd: { type: 'rename', name: 'X' } as never });
    send({ type: 'save', id: 3 });
    expect(reply(1)?.failed).toBe('No city is open');
    expect(reply(2)?.result).toMatchObject({ ok: false });
    expect(reply(3)?.failed).toBe('No city is open');
  });

  describe('with a city', () => {
    beforeEach(() => {
      vi.restoreAllMocks();
      send({ type: 'init', options: { seed: 'stuck', preset: 'river' } });
      send({ type: 'setSpeed', speed: 3 });
      out.length = 0;
    });

    it('answers a question that threw, and says what of once', () => {
      vi.spyOn(Sim.prototype, 'query').mockImplementation(() => {
        throw new Error('No such ledger');
      });
      for (const id of [10, 11, 12]) send({ type: 'query', id, q: { type: 'budget' } });
      for (const id of [10, 11, 12]) expect(reply(id)?.failed).toBe('No such ledger');
      expect(out.filter((m) => m.type === 'error')).toHaveLength(1);
    });

    it('passes over a tick that fails, and goes on', () => {
      const step = Sim.prototype.step;
      let bad = 1;
      vi.spyOn(Sim.prototype, 'step').mockImplementation(function (this: Sim) {
        step.call(this);
        if (this.tick === 5 && bad-- > 0) throw new Error('One bad hour');
      });
      vi.advanceTimersByTime(3_000);
      expect(tick()).toBeGreaterThan(40);
      expect(stuck()).toEqual([]);
      expect(out.filter((m) => m.type === 'error')).toHaveLength(1);
    });

    it('says a city whose every tick fails has stopped, waits, still saves, and tries again when asked', () => {
      const step = Sim.prototype.step;
      const broken = vi.spyOn(Sim.prototype, 'step').mockImplementation(function (this: Sim) {
        step.call(this);
        if (this.tick > 5) throw new Error('No such street');
      });
      vi.advanceTimersByTime(3_000);
      expect(stuck()[0]).toMatch(/^No such street/);
      // It waits where it is, telling the page so (which may have missed it), and isn't dragged on.
      const at = tick();
      expect(at).toBeLessThan(30);
      vi.advanceTimersByTime(5_000);
      expect(tick()).toBe(at);
      expect(stuck().length).toBeGreaterThan(3);
      expect(stuck()).not.toContain(null);
      // A save that can't be settled first is made of the city as it stands.
      vi.spyOn(Sim.prototype as unknown as { finishMatching(): void }, 'finishMatching').mockImplementation(
        () => {
          throw new Error('No such street');
        },
      );
      send({ type: 'save', id: 20 });
      expect(reply(20)?.failed).toBeUndefined();
      expect(reply(20)?.result).toMatchObject({ meta: { tick: at } });
      // Put right, it goes on.
      broken.mockRestore();
      out.length = 0;
      send({ type: 'setSpeed', speed: 3 });
      vi.advanceTimersByTime(2_000);
      expect(tick()).toBeGreaterThan(at + 30);
      expect(stuck()).toEqual([]);
    });

    it('says so too when it is the telling that fails', () => {
      vi.spyOn(Sim.prototype, 'collectFrame').mockImplementation(() => {
        throw new Error('No such district');
      });
      vi.advanceTimersByTime(3_000);
      expect(stuck()[0]).toMatch(/^No such district/);
      vi.restoreAllMocks();
      vi.advanceTimersByTime(3_000);
      expect(stuck().at(-1)).toBeNull();
    });
  });
});
