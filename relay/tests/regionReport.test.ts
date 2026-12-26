import { describe, expect, it } from 'vitest';
import { PROTOCOL_VERSION } from '../protocol';
import { MemoryRegionStore, RegionRoom, type RegionConn } from '../region';
import { FakeClock } from './harness';

/** What a city says of itself goes to the others field by field: nothing its page adds to it does. */
function region() {
  const clock = new FakeClock();
  const store = new MemoryRegionStore();
  const room = new RegionRoom('7REP7R', 'online', store, clock);
  const join = (mayor: string, extra: object = {}) => {
    const got: string[] = [];
    const conn: RegionConn = { send: (m) => got.push(JSON.stringify(m)), close: () => undefined };
    room.open(conn);
    const say = (m: object) => room.message(conn, JSON.stringify(m));
    say({ t: 'rhello', v: PROTOCOL_VERSION, mayor, color: 0, city: `${mayor}ton`, ...extra });
    return { got, say };
  };
  return { clock, store, join };
}
const none = { power: 0, water: 0, garbage: 0 };

describe('a city’s report', () => {
  it('passes on the figures of its offers and deals, and no word its page wrote beside them', () => {
    const { clock, store, join } = region();
    const mal = join('Mal', { create: { name: 'Vale' } });
    const ada = join('Ada');
    ada.got.length = 0;
    const deal = { slot: 2, resource: 'power', direction: 'sell', amount: 20 };
    const report = {
      ...{ population: 5000, kind: 'suburb', workers: 10, jobs: 10, shoppers: 5, projectBuilt: false },
      offers: { buy: { ...none, say: 'rude words' }, sell: { ...none, power: 40, say: ['rude words'] } },
      deals: [{ ...deal, say: 'rude words'.repeat(1000) }],
    };
    mal.say({ t: 'report', city: 'Malton', report });
    clock.advance(400_000);
    expect(ada.got.join()).toContain('"amount":20');
    expect(ada.got.join()).not.toMatch(/rude/);
    expect(JSON.stringify(store.meta)).not.toMatch(/rude/);
    const kept = store.meta!.cities[0]!.report!;
    expect(kept.deals).toEqual([deal]);
    expect(kept.offers).toEqual({ buy: none, sell: { ...none, power: 40 } });
  });

  it('a mayor’s colour is one of the list’s', () => {
    const { join, store } = region();
    join('Ada', { create: { name: 'Vale' } });
    const mal = join('Mal', { color: 0.5 });
    expect(mal.got[0]).toMatch(/"t":"error"/);
    expect(store.meta!.cities).toHaveLength(1);
  });
});
