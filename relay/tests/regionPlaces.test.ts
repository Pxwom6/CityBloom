import { afterEach, describe, expect, it } from 'vitest';
import { MemoryRegionStore, RegionRoom, type RegionConn } from '../region';
import { loopbackPair, type Link } from '../../src/net/link';
import { RegionLink, type CityPort } from '../../src/net/regionLink';
import { dealRows } from '../../src/client/regionWords';
import { Sim } from '../../src/sim/sim';
import { capacity, regionReport, regionSummary } from '../../src/sim/systems/region';

/**
 * Who stands at a city's neighbours' places in a shared region (M32), and whose the deals there are:
 * a friend's city that takes a town's place takes none of the deals the city had with the town.
 */
const flush = () => new Promise((r) => setTimeout(r, 20));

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

/** A city's page, which has a hundred megawatts for sale whatever stands in the city. */
const portOf = (sim: Sim): CityPort => ({
  command: async (cmd) => sim.dispatch(cmd),
  report: async () => {
    const r = regionReport(sim);
    r.offers.sell.power = 100;
    return r;
  },
  save: async () => sim.save(),
  cityName: () => sim.state.cityName,
});

const newRoom = (code: string) =>
  new RegionRoom(code, 'local', new MemoryRegionStore(), { now: () => performance.now() }, { burst: 5000 });

const city = (name: string) =>
  Sim.create({ seed: name.toLowerCase(), preset: 'river', cityName: `${name}ton` });

interface Player {
  name: string;
  sim: Sim;
  link: RegionLink | null;
  told: string[];
}
const player = (name: string): Player => ({ name, sim: city(name), link: null, told: [] });

let links: RegionLink[] = [];
afterEach(() => {
  for (const l of links) l.forget();
  links = [];
});

/** These players' cities join a region in this order (the first makes it), and everybody hears of everybody. */
async function meet(room: RegionRoom, players: Player[]): Promise<void> {
  for (const p of players) {
    const l = new RegionLink(portOf(p.sim), loopTo(room), {
      mayor: p.name,
      color: 0,
      ...(room.exists ? {} : { create: { name: 'Three Rivers' } }),
    });
    l.onNotice = (t) => p.told.push(t);
    links.push((p.link = l));
    await l.start();
  }
  await everyoneReports(players);
}

async function everyoneReports(players: Player[]): Promise<void> {
  for (let k = 0; k < 2; k++) {
    for (const p of players) await p.link!.reportNow();
    await flush();
  }
}

const dealsOf = (p: Player) =>
  p.sim.state.region.deals.map((d) => {
    const n = p.sim.state.region.neighbours.find((x) => x.id === d.neighbour)!;
    return `${d.remote ? 'theirs' : 'own'}: ${d.direction} ${d.amount} ${d.resource}, ${n.name}`;
  });

describe('a friend’s city in a town’s place', () => {
  it('takes on none of the town’s deals: nobody is billed for what they never agreed to', async () => {
    const ada = player('Ada');
    const sam = player('Sam');
    // Sam has long traded with the town that Ada's city will stand in for.
    const town = sam.sim.state.region.neighbours[0]!;
    const was = town.name;
    for (const res of ['power', 'water', 'garbage'] as const)
      for (const direction of ['buy', 'sell'] as const) {
        const cap = capacity(sam.sim, town, res, direction);
        if (cap > 0)
          sam.sim.dispatch({ type: 'setDeal', neighbour: town.id, resource: res, direction, amount: cap });
      }
    const next = sam.sim.state.region.neighbours[1]!;
    const other = (['power', 'water', 'garbage'] as const)
      .flatMap((res) => (['buy', 'sell'] as const).map((direction) => ({ res, direction })))
      .find((o) => capacity(sam.sim, next, o.res, o.direction) > 0)!;
    sam.sim.dispatch({
      type: 'setDeal',
      neighbour: next.id,
      resource: other.res,
      direction: other.direction,
      amount: 5,
    });
    expect(dealsOf(sam).length).toBeGreaterThan(1);

    await meet(newRoom('RGNABC'), [ada, sam]);
    expect(town.player?.mayor).toBe('Ada');
    // The town's deals went with it (the other town's stands), and Sam is told.
    expect(dealsOf(ada)).toEqual([]);
    expect(dealsOf(sam)).toEqual([`own: ${other.direction} 5 ${other.res}, ${next.name}`]);
    expect(sam.told).toContain(`Your deals with ${was} have ended: it isn’t your neighbour any more`);
    expect(ada.told.some((t) => t.includes('have ended'))).toBe(false);

    // A deal of Sam's own with Ada stands through whatever the region says next, and is said once.
    sam.sim.dispatch({
      type: 'setDeal',
      neighbour: town.id,
      resource: 'power',
      direction: 'buy',
      amount: 40,
    });
    await everyoneReports([sam, ada]);
    expect(dealsOf(sam)).toContain('own: buy 40 power, Adaton');
    expect(dealsOf(ada)).toEqual(['theirs: sell 40 power, Samton']);
    expect(sam.told.filter((t) => t.includes('have ended'))).toHaveLength(1);
  });

  it('always leaves a deal of the city’s own on show to be ended, whatever is on offer', async () => {
    const ada = player('Ada');
    const sam = player('Sam');
    await meet(newRoom('RGNABD'), [ada, sam]);
    const n = sam.sim.state.region.neighbours.find((x) => x.player)!;
    const rows = (p: Player) => {
      const r = regionSummary(p.sim);
      return dealRows(
        r.neighbours.find((x) => x.player)!,
        r.deals,
      ).map((o) => `${o.dir} ${o.res}`);
    };
    expect(rows(sam)).toEqual(['buy power']);
    sam.sim.dispatch({ type: 'setDeal', neighbour: n.id, resource: 'power', direction: 'buy', amount: 40 });
    await everyoneReports([sam, ada]);
    // Ada has nothing for sale any more; Sam's deal is still his to end. (Hers is a line, not a row.)
    n.player!.offers.sell.power = 0;
    expect(rows(sam)).toEqual(['buy power']);
    expect(rows(ada)).not.toContain('sell power');
    sam.sim.dispatch({ type: 'setDeal', neighbour: n.id, resource: 'power', direction: 'buy', amount: 0 });
    expect(rows(sam)).toEqual([]);
    // And a friend's deal isn't the city's to change.
    const at = ada.sim.state.region.neighbours.find((x) => x.player)!;
    at.player!.offers.buy.power = 100;
    ada.sim.dispatch({ type: 'setDeal', neighbour: at.id, resource: 'power', direction: 'sell', amount: 0 });
    expect(dealsOf(ada)).toEqual(['theirs: sell 40 power, Samton']);
  });
});
