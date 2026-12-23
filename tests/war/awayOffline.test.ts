import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { AwayBattles } from '../../src/client/battles';
import { FakeIdb } from '../fakeIdb';

/**
 * A force that reaches a friend's city while its own player's connection is down (a phone asleep, a tunnel):
 * the battle waits for the region, however long that takes, instead of being given up in three seconds.
 */
let now = 0;
beforeEach(() => {
  now = 1000;
  vi.stubGlobal('indexedDB', new FakeIdb());
  vi.spyOn(performance, 'now').mockImplementation(() => now);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('is fought when the connection is back', async () => {
  let up = false;
  const reports: unknown[] = [];
  const asked = vi.fn(() =>
    up ? Promise.resolve({} as never) : Promise.reject(new Error('not in the region')),
  );
  const away = new AwayBattles({
    query: async () =>
      ({ seed: 's', cityName: 'Adaville', neighbour: { id: 'east', name: 'Samford', slot: 2 } }) as never,
    report: async (_id, result) => reports.push(result) > 0,
    tick: () => 0,
    changed: () => undefined,
    reachable: () => up,
    fetchSave: asked,
    postBattle: async () => ({ kept: true }) as never,
  });
  // (The battle worker's part.)
  Object.assign(away, {
    run: async (job: { id: number }) => ({
      type: 'away',
      id: job.id,
      input: { id: 'exp-1' },
      result: { won: true },
    }),
  });
  const look = async (seconds: number) => {
    for (let k = 0; k < seconds; k++) {
      now += 1000;
      away.check([{ id: 1, state: reports.length ? 'home' : 'fighting' }]);
      await vi.waitFor(() => expect((away as unknown as { busy: Set<number> }).busy.size).toBe(0));
    }
  };
  await look(40);
  expect(reports).toEqual([]);
  up = true;
  await look(4);
  expect(reports).toHaveLength(1);
  expect(asked).toHaveBeenCalledTimes(1);
});
