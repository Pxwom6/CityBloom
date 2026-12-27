import { afterEach, describe, expect, it, vi } from 'vitest';
import { RegionLink, type CityPort } from '../../src/net/regionLink';
import { loopbackPair, type Link } from '../../src/net/link';
import { Sim } from '../../src/sim/sim';
import { regionReport } from '../../src/sim/systems/region';
import { MemoryRegionStore, RegionRoom, type RegionConn } from '../region';

/** A city's line to its region, or a quick match's, once its player is back on the page. */
describe('a phone taken out of a pocket', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('is back in its region at once, and not when the next try is due', async () => {
    vi.useFakeTimers();
    const ears = new Map<string, () => void>();
    const target = {
      addEventListener: (what: string, ear: () => void) => ears.set(what, ear),
      removeEventListener: (what: string) => ears.delete(what),
    };
    const page = { ...target, hidden: false };
    vi.stubGlobal('window', { ...target, document: page });
    const sim = Sim.create({ seed: 'wake', preset: 'river', cityName: 'Adaton' });
    const port: CityPort = {
      command: async (cmd) => sim.dispatch(cmd),
      report: async () => regionReport(sim),
      save: async () => sim.save(),
      cityName: () => sim.state.cityName,
    };
    const room = new RegionRoom('7WAKES', 'online', new MemoryRegionStore(), { now: () => Date.now() });
    let net = true;
    let tries = 0;
    let cut = () => {};
    const connect = async (): Promise<Link> => {
      tries++;
      if (!net) throw new Error('no network');
      const [mine, theirs] = loopbackPair();
      const conn: RegionConn = {
        send: (m) => theirs.send(JSON.stringify(m)),
        close: () => theirs.close(),
      };
      room.open(conn);
      theirs.onmessage = (t) => room.message(conn, t);
      theirs.onclose = () => room.closed(conn);
      cut = () => theirs.close();
      return mine;
    };
    const link = new RegionLink(port, connect, { mayor: 'Ada', color: 0, create: { name: 'Vale' } });
    const began = link.start();
    await vi.advanceTimersByTimeAsync(10);
    await began;
    expect(link.state).toBe('in');
    page.hidden = true;
    net = false;
    cut();
    // (Long enough for the tries to be a quarter of a minute apart; and one has only just been made.)
    await vi.advanceTimersByTimeAsync(120_000);
    const were = tries;
    expect(await vi.waitUntil(() => tries > were, { timeout: 20_000, interval: 10 })).toBe(true);
    net = true;
    page.hidden = false;
    const at = tries;
    ears.get('visibilitychange')!();
    ears.get('online')!();
    await vi.advanceTimersByTimeAsync(100);
    expect([link.state, tries]).toEqual(['in', at + 1]);
    link.forget();
    expect(ears.size).toBe(0);
  });
});
