import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { MemoryRegionStore, RegionRoom, type RegionConn } from '../region';
import { loopbackPair, type Link } from '../../src/net/link';
import { RegionLink, offersTo, type CityPort } from '../../src/net/regionLink';
import { REGION, type DealDirection, type DealResource } from '../../src/data/region';
import type { SaveFile } from '../../src/sim/save';
import { Sim } from '../../src/sim/sim';
import { capacity, regionRates, regionReport } from '../../src/sim/systems/region';
import { TICKS_PER_HOUR, TICKS_PER_MONTH } from '../../src/sim/time';
import { buildTown, placeAlong, serveTown } from '../../tests/helpers';

/**
 * Deals between two players' cities (M32), an hour at a time with real reports between: what one sends and is
 * paid for is what the other gets and pays, however much was agreed and whatever happens to either city.
 */
const flush = () => new Promise((r) => setTimeout(r, 10));

function loopTo(room: RegionRoom): () => Promise<Link> {
  return async () => {
    const [mine, theirs] = loopbackPair();
    const conn: RegionConn = { send: (m) => theirs.send(JSON.stringify(m)), close: () => theirs.close() };
    room.open(conn);
    theirs.onmessage = (t) => room.message(conn, t);
    theirs.onclose = () => room.closed(conn);
    return mine;
  };
}
const portOf = (sim: Sim): CityPort => ({
  command: async (cmd) => sim.dispatch(cmd),
  report: async () => regionReport(sim),
  save: async () => sim.save(),
  cityName: () => sim.state.cityName,
});

/** One grown town on coal and pumps with a landfill: each city below is a copy of it. */
let grown: string;
beforeAll(() => {
  const sim = Sim.create({ seed: 'region', preset: 'river', cityName: 'Town', disasters: false });
  sim.testMode = true;
  buildTown(sim);
  serveTown(sim, false);
  sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 900_000 });
  sim.advance(TICKS_PER_MONTH);
  grown = JSON.stringify(sim.save());
}, 120_000);

interface City {
  sim: Sim;
  link: RegionLink;
}
let links: RegionLink[] = [];
afterEach(() => {
  for (const l of links) l.forget();
  links = [];
});

async function region(...towns: [mayor: string, change?: (sim: Sim) => void][]): Promise<City[]> {
  const room = new RegionRoom(
    'RGNABC',
    'local',
    new MemoryRegionStore(),
    { now: () => performance.now() },
    { rate: 1000, burst: 5000 },
  );
  const out: City[] = [];
  for (const [mayor, change] of towns) {
    const sim = Sim.fromSave(JSON.parse(grown) as SaveFile);
    sim.testMode = true;
    sim.state.cityName = `${mayor}ton`;
    change?.(sim);
    const link = new RegionLink(portOf(sim), loopTo(room), {
      mayor,
      color: 0,
      ...(room.exists ? {} : { create: { name: 'R' } }),
    });
    links.push(link);
    await link.start();
    out.push({ sim, link });
  }
  for (let k = 0; k < 2; k++) for (const c of out) await reports(c);
  return out;
}
async function reports(c: City): Promise<void> {
  await c.link.reportNow();
  await flush();
}
/** An hour goes by in a city, and it tells the region. */
async function hour(c: City): Promise<void> {
  c.sim.advance(TICKS_PER_HOUR);
  await reports(c);
}

const bulldoze = (sim: Sim, def: string) => {
  for (const c of [...sim.state.civics.values()].filter((x) => x.def === def))
    sim.dispatch({ type: 'bulldoze', target: { kind: 'civic', id: c.id } });
};
const put = (sim: Sim, def: string): void => {
  for (const s of sim.state.net.segments.values()) {
    if (s.type === 'highway') continue;
    try {
      placeAlong(sim, def, s.id);
      return;
    } catch {
      /* the next road */
    }
  }
  throw new Error(`no room for ${def}`);
};
const at = (c: City, other: City) =>
  c.sim.state.region.neighbours.find((n) => n.player?.slot === other.link.slot)!;
const deal = (c: City, other: City, resource: DealResource, direction: DealDirection) =>
  c.sim.state.region.deals.find(
    (d) => d.neighbour === at(c, other).id && d.resource === resource && d.direction === direction,
  );
const sign = (c: City, other: City, resource: DealResource, direction: DealDirection, amount?: number) => {
  const all = capacity(c.sim, at(c, other), resource, direction);
  const r = c.sim.dispatch({
    type: 'setDeal',
    neighbour: at(c, other).id,
    resource,
    direction,
    amount: amount ?? all,
  });
  if (!r.ok) throw new Error(r.reason);
  return all;
};
const dark = (c: City) => [...c.sim.state.buildings.values()].filter((b) => b.power < 0.5).length;

describe('a power deal between two friends’ cities', () => {
  it('for everything on offer brings all of it, hour after hour', async () => {
    const [ada, sam] = (await region(['Ada'], ['Sam'])) as [City, City];
    const all = sign(sam, ada, 'power', 'buy');
    expect(all).toBeGreaterThan(100);
    await reports(sam);
    for (let h = 0; h < 6; h++) {
      await hour(ada);
      await hour(sam);
      expect(deal(ada, sam, 'power', 'sell')!.delivered).toBe(all);
      expect(deal(sam, ada, 'power', 'buy')!.delivered).toBe(all);
      expect(regionRates(ada.sim).exports).toBe(-regionRates(sam.sim).imports);
    }
    // It may still be put up to what the seller has to spare, and no other friend is offered it.
    const said = ada.link.view!.cities.find((c) => c.slot === ada.link.slot)!.report!;
    expect(offersTo(said, sam.link.slot).sell.power).toBeGreaterThanOrEqual(all);
    expect(offersTo(said, 9).sell.power).toBeLessThan(all * 0.1);
  });

  it('brings the buyer just what the seller still sends when the seller runs short', async () => {
    const [ada, sam] = (await region(['Ada', (s) => put(s, 'wind')], ['Sam'])) as [City, City];
    const all = sign(sam, ada, 'power', 'buy');
    await reports(sam);
    await hour(ada);
    await hour(sam);
    // Ada's coal plant is gone: her turbine may keep a few lights on, and there is next to nothing to sell.
    bulldoze(ada.sim, 'coal');
    for (let h = 0; h < 4; h++) {
      await hour(ada);
      await hour(sam);
      const sent = deal(ada, sam, 'power', 'sell')!.delivered;
      expect(sent).toBeLessThan(all);
      expect(deal(sam, ada, 'power', 'buy')!.delivered).toBe(sent);
    }
    // Back in business, she sends all that was agreed again.
    put(ada.sim, 'coal');
    ada.sim.advance(TICKS_PER_MONTH);
    for (let h = 0; h < 3; h++) {
      await hour(ada);
      await hour(sam);
    }
    expect(deal(ada, sam, 'power', 'sell')!.delivered).toBe(all);
    expect(deal(sam, ada, 'power', 'buy')!.delivered).toBe(all);
  });

  it('signed by the seller keeps the buyer’s lights on, and both count the same power', async () => {
    const [ada, sam] = (await region(['Ada'], ['Sam', (s) => bulldoze(s, 'coal')])) as [City, City];
    const need = sign(ada, sam, 'power', 'sell');
    expect(need).toBeGreaterThan(10);
    await reports(ada);
    for (let h = 0; h < 6; h++) {
      await hour(sam);
      await hour(ada);
      expect(deal(sam, ada, 'power', 'buy')!.delivered).toBe(need);
      expect(deal(ada, sam, 'power', 'sell')!.delivered).toBe(need);
    }
    // Sam's town has grown meanwhile: Ada is told what he needs now, and may sell him that.
    const now = sign(ada, sam, 'power', 'sell');
    expect(now).toBeGreaterThan(need);
    for (let h = 0; h < 2; h++) {
      await hour(ada);
      await hour(sam);
    }
    expect(deal(sam, ada, 'power', 'buy')!.delivered).toBe(now);
    expect(dark(sam)).toBeLessThan(5);
    // Sam's need is met, so no other friend is asked for it as well.
    await reports(sam);
    const said = sam.link.view!.cities.find((c) => c.slot === sam.link.slot)!.report!;
    expect(offersTo(said, 9).buy.power).toBeLessThan(need * 0.3);
  });

  it('signed by a friend who went away brings, and costs, no more than the city needs', async () => {
    const [ada, sam] = (await region(['Ada'], ['Sam', (s) => bulldoze(s, 'coal')])) as [City, City];
    const need = sign(ada, sam, 'power', 'sell');
    await reports(ada);
    await hour(ada);
    await hour(sam);
    await ada.link.leave();
    await flush();
    // Nobody but Ada can end it, and while Sam is short it is still welcome.
    await hour(sam);
    expect(deal(sam, ada, 'power', 'buy')!.delivered).toBe(need);
    put(sam.sim, 'coal');
    for (let h = 0; h < 2; h++) await hour(sam);
    expect(deal(sam, ada, 'power', 'buy')).toMatchObject({ delivered: 0, remote: true });
    expect(regionRates(sam.sim).imports).toBe(0);
    expect(dark(sam)).toBeLessThan(5);
    // Short again, he has it again.
    bulldoze(sam.sim, 'coal');
    for (let h = 0; h < 2; h++) await hour(sam);
    expect(deal(sam, ada, 'power', 'buy')!.delivered).toBe(need);
  });

  it('shares out what there is between two friends who both signed for all of it', async () => {
    const [ada, sam, kit] = (await region(['Ada'], ['Sam'], ['Kit'])) as [City, City, City];
    const all = sign(sam, ada, 'power', 'buy');
    sign(kit, ada, 'power', 'buy');
    await reports(sam);
    await reports(kit);
    for (let h = 0; h < 4; h++) {
      await hour(ada);
      await hour(sam);
      await hour(kit);
      for (const c of [sam, kit]) {
        const sent = deal(ada, c, 'power', 'sell')!.delivered;
        expect(sent).toBeGreaterThan(all * 0.4);
        expect(sent).toBeLessThan(all);
        expect(deal(c, ada, 'power', 'buy')!.delivered).toBe(sent);
      }
    }
  });

  it('is never for power the city only buys in itself', async () => {
    const [ada, sam] = (await region(['Ada', (s) => bulldoze(s, 'coal')], ['Sam'])) as [City, City];
    const town = ada.sim.state.region.neighbours.find((n) => !n.player)!;
    // (Whatever kind of town it is, it has plenty to sell.)
    town.kind = 'industrial';
    town.population = 60_000;
    ada.sim.dispatch({
      type: 'setDeal',
      neighbour: town.id,
      resource: 'power',
      direction: 'buy',
      amount: 400,
    });
    ada.sim.advance(2 * TICKS_PER_HOUR);
    const u = ada.sim.state.utilityStats.power;
    expect(u.supply - u.demand).toBeGreaterThan(100);
    await reports(ada);
    expect(at(sam, ada).player!.offers.sell.power).toBe(0);
    // Nor does she ask her friends for what the town sends her already.
    expect(at(sam, ada).player!.offers.buy.power).toBe(0);
  });
});

describe('a garbage deal between two friends’ cities', () => {
  it('takes the garbage to the friend who is paid for it, and pays for no more than came', async () => {
    const [ada, sam] = (await region(['Ada', (s) => put(s, 'recycling')], ['Sam'])) as [City, City];
    const fill = [...sam.sim.state.civics.values()].find((c) => c.def === 'landfill')!;
    fill.stored = 20_000;
    const all = sign(sam, ada, 'garbage', 'buy');
    expect(all).toBeGreaterThan(100);
    await reports(sam);
    for (let h = 0; h < 4; h++) {
      await hour(sam);
      await hour(ada);
      expect(deal(sam, ada, 'garbage', 'buy')!.delivered).toBe(all);
      expect(deal(ada, sam, 'garbage', 'sell')!.delivered).toBe(all);
      expect(regionRates(ada.sim).exports).toBe(all * REGION.playerPrice.garbage);
      expect(regionRates(sam.sim).imports).toBe(-all * REGION.playerPrice.garbage);
    }
    // Sam has no garbage left to send: Ada is paid for none, and the deal stands.
    bulldoze(sam.sim, 'landfill');
    await hour(sam);
    await hour(ada);
    expect(deal(sam, ada, 'garbage', 'buy')!.delivered).toBe(0);
    expect(deal(ada, sam, 'garbage', 'sell')).toMatchObject({ delivered: 0, remote: true });
  });
});
