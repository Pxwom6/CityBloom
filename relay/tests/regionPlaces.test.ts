import { afterEach, describe, expect, it } from 'vitest';
import { MemoryRegionStore, RegionRoom, type RegionConn } from '../region';
import { loopbackPair, type Link } from '../../src/net/link';
import { RegionLink, type CityPort } from '../../src/net/regionLink';
import { dealRows } from '../../src/client/regionWords';
import { Sim } from '../../src/sim/sim';
import { capacity, initialRegion, regionReport, regionSummary } from '../../src/sim/systems/region';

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
  });

  it('can end a friend’s deal only once the city is out of the region', async () => {
    const ada = player('Ada');
    const sam = player('Sam');
    await meet(newRoom('RGNABE'), [ada, sam]);
    const n = sam.sim.state.region.neighbours.find((x) => x.player)!;
    sam.sim.dispatch({ type: 'setDeal', neighbour: n.id, resource: 'power', direction: 'buy', amount: 40 });
    await everyoneReports([sam, ada]);
    const at = ada.sim.state.region.neighbours.find((x) => x.player)!;
    at.player!.offers.buy.power = 100;
    const set = (amount: number) =>
      ada.sim.dispatch({ type: 'setDeal', neighbour: at.id, resource: 'power', direction: 'sell', amount });
    // A deal of Ada's own stands beside his, and ends first.
    set(20);
    expect(dealsOf(ada)).toEqual(['theirs: sell 40 power, Samton', 'own: sell 20 power, Samton']);
    set(0);
    expect(dealsOf(ada)).toEqual(['theirs: sell 40 power, Samton']);
    // In the region his is back with the next news; out of it, it is over.
    set(0);
    await everyoneReports([sam, ada]);
    expect(dealsOf(ada)).toEqual(['theirs: sell 40 power, Samton']);
    await ada.link!.leave();
    set(0);
    expect(dealsOf(ada)).toEqual([]);
  });
});

describe('friends who meet again in another region', () => {
  /** Who each city has for neighbours: a friend by name, `x` for a town of the computer's. */
  const neighboursOf = (p: Player) =>
    p.sim.state.region.neighbours.map((n) => n.player?.mayor ?? 'x').sort((a, b) => a.localeCompare(b));
  const towns = (p: Player) => initialRegion(p.sim.state.options.seed).neighbours.map((n) => n.name);

  it('all have each other, whatever order they come in, and bring no deal with them', async () => {
    const [ada, bob, cy, di] = ['Ada', 'Bob', 'Cy', 'Di'].map(player) as [Player, Player, Player, Player];
    const all = [ada, bob, cy, di];
    await meet(newRoom('RGNABC'), all);
    for (const p of all) expect(neighboursOf(p)).toEqual(all.filter((o) => o !== p).map((o) => o.name));
    const bobs = ada.sim.state.region.neighbours.find((n) => n.player?.mayor === 'Bob')!;
    ada.sim.dispatch({
      type: 'setDeal',
      neighbour: bobs.id,
      resource: 'power',
      direction: 'buy',
      amount: 40,
    });
    await everyoneReports(all);
    expect(dealsOf(bob)).toEqual(['theirs: sell 40 power, Adaton']);
    // The region closes: some leave it properly, and one just shuts the page.
    for (const p of all) {
      if (p === di) p.link!.forget();
      else await p.link!.leave();
    }

    // The next evening's region, in another order: three of them first, then the fourth.
    const room = newRoom('RGNXYZ');
    await meet(room, [bob, di, ada]);
    for (const [p, others] of [
      [ada, ['Bob', 'Di', 'x']],
      [bob, ['Ada', 'Di', 'x']],
      [di, ['Ada', 'Bob', 'x']],
    ] as const)
      expect(neighboursOf(p)).toEqual(others);
    // The place nobody has taken is its own town's again.
    for (const p of [ada, bob, di])
      expect(towns(p)).toContain(p.sim.state.region.neighbours.find((n) => !n.player)!.name);
    for (const p of [ada, bob, di]) expect(dealsOf(p)).toEqual([]);
    expect(ada.told).toContain('Your deals with Bobton have ended: it isn’t your neighbour any more');
    await meet(room, [cy]);
    await everyoneReports([bob, di, ada, cy]);
    for (const p of all) expect(neighboursOf(p)).toEqual(all.filter((o) => o !== p).map((o) => o.name));
  });

  it('a city that comes back to its place in a region keeps its friends there and its deals with them', async () => {
    const ada = player('Ada');
    const bob = player('Bob');
    const room = newRoom('RGNABC');
    await meet(room, [ada, bob]);
    const n = ada.sim.state.region.neighbours.find((x) => x.player)!;
    ada.sim.dispatch({ type: 'setDeal', neighbour: n.id, resource: 'power', direction: 'buy', amount: 40 });
    await everyoneReports([ada, bob]);
    const { slot, secret } = ada.link!;
    await ada.link!.leave();
    const back = new RegionLink(portOf(ada.sim), loopTo(room), {
      mayor: 'Ada',
      color: 0,
      rejoin: { slot, secret },
    });
    links.push((ada.link = back));
    await back.start();
    await everyoneReports([ada, bob]);
    expect(dealsOf(ada)).toEqual(['own: buy 40 power, Bobton']);
    expect(dealsOf(bob)).toEqual(['theirs: sell 40 power, Adaton']);
  });

  it('a city that already holds a friend twice makes room for the one it was missing', () => {
    // (Saved in its second region by an older version: three places held, two by friends who aren’t here.)
    const { sim } = player('Ada');
    const none = { power: 0, water: 0, garbage: 0 };
    const friend = (slot: number, mayor: string) => ({
      slot,
      name: `${mayor}ton`,
      mayor,
      color: slot,
      population: 4_000,
      kind: 'suburb' as const,
      offers: { buy: { ...none }, sell: { ...none } },
      workers: 0,
      jobs: 0,
      shoppers: 0,
      online: true,
    });
    const say = (...cities: ReturnType<typeof friend>[]) =>
      sim.dispatch({ type: 'regionUpdate', update: { cities, contracts: [], project: null } });
    say(friend(2, 'Bob'), friend(3, 'Cy'), friend(5, 'Di'));
    say(friend(1, 'Bob'), friend(2, 'Di'), friend(4, 'Cy'));
    expect(sim.state.region.neighbours.map((n) => `${n.player?.mayor} ${n.player?.slot}`).sort()).toEqual([
      'Bob 1',
      'Cy 4',
      'Di 2',
    ]);
  });

  it('in a city at war, the towns that come back are its rivals again', async () => {
    const [ada, bob, cy] = ['Ada', 'Bob', 'Cy'].map(player) as [Player, Player, Player];
    await meet(newRoom('RGNABC'), [ada, bob, cy]);
    ada.link!.setRules({ war: true, scale: 'war', supers: true });
    await everyoneReports([ada, bob, cy]);
    expect(cy.sim.state.war).toBeDefined();
    cy.link!.forget();
    ada.link!.forget();
    await meet(newRoom('RGNXYZ'), [cy, ada]);
    const n = cy.sim.state.region.neighbours;
    expect(neighboursOf(cy)).toEqual(['Ada', 'x', 'x']);
    expect(n.filter((x) => x.rival).map((x) => x.name)).toEqual(towns(cy).filter((_, k) => !n[k]!.player));
  });
});
