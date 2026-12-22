import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  MemoryRegionStore,
  REGION_PROJECT,
  RegionRoom,
  type RegionConn,
  type RegionRoomMsg,
} from '../region';
import { PROTOCOL_VERSION } from '../protocol';
import { FakeClock } from './harness';
import { RegionLink, type CityPort } from '../../src/net/regionLink';
import { loopbackPair, type Link } from '../../src/net/link';
import { decodeSave, encodeSave } from '../../src/client/saves';
import { Sim } from '../../src/sim/sim';
import { regionReport } from '../../src/sim/systems/region';

/**
 * Money for the region's great work (December 2026): a gift made as the connection dropped, or a moment
 * after somebody else's reached the goal, left the treasury and was never counted, and the game said
 * thank you. Now the city holds what it gave until the region says how much of it was counted, the
 * rest comes back once, and nothing is taken while the region can't be reached.
 */
const GOAL = REGION_PROJECT.goal;

/** What passes between a page and the region, and what's lost on the way. */
interface Wire {
  up: number;
  /** Messages of these kinds never arrive: from the page, and to it. */
  eatUp: Set<string>;
  eatDown: Set<string>;
  cut(): void;
}

function world() {
  const store = new MemoryRegionStore();
  const at = { room: new RegionRoom('7GIFTS', 'online', store, { now: () => Date.now() }) };
  const city = (name: string, money = 1_000_000) => {
    const sim = Sim.create({ seed: name, preset: 'river', cityName: name });
    sim.state.treasury = money;
    return sim;
  };
  const port = (at: { sim: Sim }): CityPort => ({
    command: async (cmd) => at.sim.dispatch(cmd),
    report: async () => regionReport(at.sim),
    save: async () => at.sim.save(),
    cityName: () => at.sim.state.cityName,
    gifts: async () => at.sim.query({ type: 'regionGifts' }) as { id: string; amount: number }[],
  });
  const join = async (
    who: { sim: Sim },
    extra: { create?: { name: string }; rejoin?: { slot: number; secret: string } } = {},
  ) => {
    const wire: Wire = { up: 0, eatUp: new Set(), eatDown: new Set(), cut: () => undefined };
    let reachable = true;
    const connect = async (): Promise<Link> => {
      if (!reachable) throw new Error('no network');
      const [mine, theirs] = loopbackPair();
      const conn: RegionConn = {
        send: (m: RegionRoomMsg) => {
          if (!wire.eatDown.has(m.t)) theirs.send(JSON.stringify(m));
        },
        close: () => theirs.close(),
      };
      const room = at.room;
      room.open(conn);
      theirs.onmessage = (t) => {
        wire.up++;
        if (!wire.eatUp.has((JSON.parse(t) as { t: string }).t)) room.message(conn, t);
      };
      theirs.onclose = () => room.closed(conn);
      wire.cut = () => theirs.close();
      return mine;
    };
    const link = new RegionLink(port(who), connect, {
      mayor: who.sim.state.cityName,
      color: 0,
      ...extra,
    });
    links.push(link);
    await link.start();
    return {
      link,
      wire,
      reach: (on: boolean) => {
        reachable = on;
        if (!on) wire.cut();
      },
    };
  };
  return { store, at, city, join };
}
let links: RegionLink[] = [];
const mine = (sim: Sim): number => sim.state.region.project?.mine ?? 0;
const flush = () => new Promise((r) => setTimeout(r, 30));

describe('the region’s word on a gift', () => {
  it('comes once it’s written down: a relay restarted before that has the gift asked about again', () => {
    const clock = new FakeClock();
    const store = new MemoryRegionStore();
    let room = new RegionRoom('7GIFTS', 'online', store, clock);
    const hello = (extra: object) => {
      const got: RegionRoomMsg[] = [];
      const conn: RegionConn = { send: (m) => got.push(m), close: () => undefined };
      room.open(conn);
      const say = (m: object) => room.message(conn, JSON.stringify(m));
      say({ t: 'rhello', v: PROTOCOL_VERSION, mayor: 'Sam', color: 1, city: 'Samford', ...extra });
      const w = got.find((m) => m.t === 'rwelcome') as Extract<RegionRoomMsg, { t: 'rwelcome' }>;
      return { say, w, gave: () => got.flatMap((m) => (m.t === 'gave' ? [[m.id, m.counted]] : [])) };
    };
    const a = hello({ create: { name: 'Vale' } });
    const names = Array.from({ length: 8 }, (_, k) => `7GIFTS.1.${k}`);
    for (const id of names) a.say({ t: 'contribute', amount: 10_000, id });
    // The first few are written at once; the rest wait their turn (F8), and so does the word on them.
    const told = a.gave();
    expect(told.length).toBeGreaterThan(0);
    expect(told.length).toBeLessThan(8);
    expect(store.meta!.project.total).toBe(told.length * 10_000);
    // The relay goes there and then. The city still holds what it wasn't told of, and asks again.
    room = new RegionRoom('7GIFTS', 'online', store, clock);
    const b = hello({ rejoin: { slot: a.w.slot, secret: a.w.secret } });
    expect(b.w.gifts).toBe(true);
    for (const id of names) b.say({ t: 'contribute', amount: 10_000, id });
    clock.advance(5 * 60_000);
    expect(new Map(b.gave() as [string, number][])).toEqual(new Map(names.map((id) => [id, 10_000])));
    expect(store.meta!.project.total).toBe(80_000);
    // Leaving with some still to be written: they're written with its last save, and it hears first.
    const more = Array.from({ length: 8 }, (_, k) => `7GIFTS.1.more${k}`);
    for (const id of more) b.say({ t: 'contribute', amount: 10_000, id });
    expect(b.gave().length).toBeLessThan(16);
    b.say({ t: 'save', id: 's1', part: 0, parts: 1, data: 'x', last: true });
    expect(b.gave()).toHaveLength(16);
    expect(store.meta!.project.total).toBe(160_000);
  });
});

describe('money given to the region’s great work', () => {
  afterEach(() => {
    for (const l of links) void l.leave();
    links = [];
    vi.useRealTimers();
  });

  it('isn’t taken while the region can’t be reached', async () => {
    const w = world();
    const sam = { sim: w.city('Samford') };
    const s = await w.join(sam, { create: { name: 'Vale' } });
    s.reach(false);
    await vi.waitFor(() => expect(s.link.state).toBe('reconnecting'));
    const r = await s.link.contribute(100_000);
    expect(r).toMatchObject({ ok: false, reason: 'Reconnecting to the region: try again in a moment' });
    expect(sam.sim.state.treasury).toBe(1_000_000);
    expect(sam.sim.state.region.gifts).toBeUndefined();
  });

  it('two gifts at once over the goal add up to the goal, and the second city gets its difference back', async () => {
    const w = world();
    const ada = { sim: w.city('Adaville') };
    const sam = { sim: w.city('Samford') };
    const a = await w.join(ada, { create: { name: 'Vale' } });
    const s = await w.join(sam);
    expect(await a.link.contribute(GOAL - 75_000)).toMatchObject({ ok: true, cost: GOAL - 75_000 });
    await flush();
    const before = { ada: ada.sim.state.treasury, sam: sam.sim.state.treasury };
    const [ra, rs] = await Promise.all([a.link.contribute(50_000), s.link.contribute(75_000)]);
    await flush();
    const p = w.at.room.view().project;
    expect(p.total).toBe(GOAL);
    expect(ra).toMatchObject({ ok: true, cost: 50_000 });
    expect(rs).toMatchObject({ ok: true, cost: 25_000, info: { back: 50_000 } });
    expect(ada.sim.state.treasury).toBe(before.ada - 50_000);
    expect(sam.sim.state.treasury).toBe(before.sam - 25_000);
    expect(p.by).toEqual({ [a.link.slot]: GOAL - 25_000, [s.link.slot]: 25_000 });
    expect(mine(sam.sim)).toBe(25_000);
    expect(sam.sim.state.region.gifts).toBeUndefined();
  });

  it('a gift that reached a finished work comes back whole, and the giver is told', async () => {
    const w = world();
    const ada = { sim: w.city('Adaville') };
    const sam = { sim: w.city('Samford') };
    const a = await w.join(ada, { create: { name: 'Vale' } });
    const s = await w.join(sam);
    const [, rs] = await Promise.all([a.link.contribute(GOAL), s.link.contribute(100_000)]);
    expect(rs.ok).toBe(false);
    expect(rs.ok ? '' : rs.reason).toMatch(/paid for just before yours.*\$100,000 is back/);
    expect(sam.sim.state.treasury).toBe(1_000_000);
    expect(w.at.room.view().project.by).toEqual({ [a.link.slot]: GOAL });
  });

  it('a gift lost as the line dropped is sent again when it’s back, and counted once', async () => {
    const w = world();
    const sam = { sim: w.city('Samford') };
    const s = await w.join(sam, { create: { name: 'Vale' } });
    // It never arrives, and the line goes.
    s.wire.eatUp.add('contribute');
    void s.link.contribute(100_000);
    await flush();
    expect(sam.sim.state.treasury).toBe(900_000);
    expect(w.at.room.view().project.total).toBe(0);
    s.wire.eatUp.clear();
    s.wire.cut();
    await vi.waitFor(() => expect(w.at.room.view().project.total).toBe(100_000), { timeout: 4000 });
    await vi.waitFor(() => expect(sam.sim.state.region.gifts).toBeUndefined());
    expect(sam.sim.state.treasury).toBe(900_000);
  });

  it('a gift counted whose answer was lost isn’t counted again', async () => {
    const w = world();
    const sam = { sim: w.city('Samford') };
    const s = await w.join(sam, { create: { name: 'Vale' } });
    s.wire.eatDown.add('gave');
    void s.link.contribute(100_000);
    await flush();
    expect(w.at.room.view().project.total).toBe(100_000);
    expect(sam.sim.state.region.gifts).toHaveLength(1);
    s.wire.eatDown.clear();
    s.wire.cut();
    await vi.waitFor(() => expect(sam.sim.state.region.gifts).toBeUndefined(), { timeout: 4000 });
    expect(w.at.room.view().project.total).toBe(100_000);
    expect(sam.sim.state.treasury).toBe(900_000);
    // And an answer that comes twice pays back once.
    const back = sam.sim.dispatch({ type: 'settleGift', gift: 'nothing-held', counted: 0 });
    expect(back.ok).toBe(true);
    expect(sam.sim.state.treasury).toBe(900_000);
  });

  it('an answer that comes late still says what came back', async () => {
    const w = world();
    const ada = { sim: w.city('Adaville') };
    const sam = { sim: w.city('Samford') };
    const a = await w.join(ada, { create: { name: 'Vale' } });
    const s = await w.join(sam);
    const said: string[] = [];
    s.link.onNotice = (t) => said.push(t);
    s.wire.eatDown.add('gave');
    const [, late] = await Promise.all([a.link.contribute(GOAL - 25_000), s.link.contribute(75_000, 50)]);
    expect(late).toMatchObject({ ok: true, cost: 0, info: { waiting: 75_000 } });
    s.wire.eatDown.clear();
    s.wire.cut();
    await vi.waitFor(() => expect(sam.sim.state.region.gifts).toBeUndefined(), { timeout: 4000 });
    expect(sam.sim.state.treasury).toBe(975_000);
    await vi.waitFor(() =>
      expect(said).toContain('Sunfield Commons needed no more: $50,000 of your gift is back'),
    );
  });

  it('closed and opened again with a gift on its way, the city settles it once from its save', async () => {
    const w = world();
    const sam = { sim: w.city('Samford') };
    const s = await w.join(sam, { create: { name: 'Vale' } });
    s.wire.eatDown.add('gave');
    void s.link.contribute(100_000);
    await flush();
    // Saved with the money gone and the answer never heard; the page closes, and the region sleeps.
    const save = decodeSave(encodeSave(sam.sim.save()));
    const place = { slot: s.link.slot, secret: s.link.secret };
    s.wire.cut();
    s.link.forget();
    w.at.room = new RegionRoom('7GIFTS', 'online', w.store, { now: () => Date.now() });
    const again = { sim: Sim.fromSave(save) };
    expect(again.sim.state.treasury).toBe(900_000);
    await w.join(again, { rejoin: place });
    await vi.waitFor(() => expect(again.sim.state.region.gifts).toBeUndefined());
    expect(again.sim.state.treasury).toBe(900_000);
    expect(w.at.room.view().project).toMatchObject({ total: 100_000 });
  });

  it('leaving waits for the region’s word on a gift; one that never came is the city’s again', async () => {
    const w = world();
    const sam = { sim: w.city('Samford') };
    const s = await w.join(sam, { create: { name: 'Vale' } });
    const gift = s.link.contribute(100_000);
    await s.link.leave();
    expect(await gift).toMatchObject({ ok: true, cost: 100_000 });
    expect(w.at.room.view().project.total).toBe(100_000);
    expect(sam.sim.dispatch({ type: 'giftsBack' }).ok).toBe(true);
    expect(sam.sim.state.treasury).toBe(900_000);

    // Another city's gift that never got out: leaving for good, it has its money back, once.
    const kit = { sim: w.city('Kitsbury') };
    const k = await w.join(kit);
    k.wire.eatUp.add('contribute');
    void k.link.contribute(100_000);
    await flush();
    k.reach(false);
    await k.link.leave();
    for (let i = 0; i < 2; i++) expect(kit.sim.dispatch({ type: 'giftsBack' }).ok).toBe(true);
    expect(kit.sim.state.treasury).toBe(1_000_000);
    expect(kit.sim.state.region.gifts).toBeUndefined();
  });

  it('a gift from a region the city has left isn’t given to the next one', async () => {
    const w = world();
    const sam = { sim: w.city('Samford') };
    await w.join({ sim: w.city('Adaville') }, { create: { name: 'Vale' } });
    // Held for another region (a save from before, opened into this one).
    sam.sim.state.region.project = {
      mine: 0,
      total: 0,
      goal: GOAL,
      funded: false,
      host: false,
      built: false,
      power: 0,
    };
    expect(sam.sim.dispatch({ type: 'contributeProject', amount: 50_000, gift: '7OTHER.2.x' }).ok).toBe(true);
    await w.join(sam);
    await vi.waitFor(() => expect(sam.sim.state.region.gifts).toBeUndefined());
    expect(sam.sim.state.treasury).toBe(1_000_000);
    expect(w.at.room.view().project.total).toBe(0);
  });

  it('works both ways with a page or a region from before: counted as it was, held for no answer', async () => {
    const w = world();
    const sam = { sim: w.city('Samford') };
    const s = await w.join(sam, { create: { name: 'Vale' } });
    // A region that doesn't answer gifts says so by not saying it does.
    (s.link as unknown as { answersGifts: boolean }).answersGifts = false;
    expect(await s.link.contribute(100_000)).toMatchObject({ ok: true, cost: 100_000 });
    await flush();
    expect(sam.sim.state.region.gifts).toBeUndefined();
    expect(w.at.room.view().project.total).toBe(100_000);
    // A page that doesn't name its gift is counted, and sent nothing new.
    const got: RegionRoomMsg[] = [];
    const conn: RegionConn = { send: (m) => got.push(m), close: () => undefined };
    w.at.room.open(conn);
    const say = (m: object) => w.at.room.message(conn, JSON.stringify(m));
    say({ t: 'rhello', v: PROTOCOL_VERSION, mayor: 'Old', color: 1, city: 'Oldton' });
    say({ t: 'contribute', amount: 25_000 });
    expect(w.at.room.view().project.total).toBe(125_000);
    expect(got.some((m) => m.t === 'gave')).toBe(false);
  });
});
