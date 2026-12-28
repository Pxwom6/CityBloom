import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DigClient } from '../src/client/dig';
import { HighClient } from '../src/client/high';
import { HomeClient } from '../src/client/home';
import { TIPS, type Tip, pickTip } from '../src/client/tutorial';
import { CIVIC } from '../src/data/civic';
import { DIG } from '../src/data/dig';
import { HIGH } from '../src/data/highStreet';
import { HOME } from '../src/data/home';
import { WORDS } from '../src/data/homeWords';
import type { Game } from '../src/game';
import { HOME_PART } from '../src/home/parts';
import { DIG_PART } from '../src/render/digShow';
import { HIGH_PART } from '../src/render/highShow';
import type { DigSpot } from '../src/sim/systems/dig';
import { TICKS_PER_HOUR } from '../src/sim/time';

/**
 * At 2,000 residents two things begin: the town gives its mayor a house, and a spade goes clonk under a hill
 * (docs/plans/mayors-house.md, docs/plans/the-dig.md); at 3,000 one of its streets could be the High Street
 * (docs/plans/high-street.md). One at a time: the present first, the flag a month after it, the street a month after that.
 */

const SPOT = { x: 100, z: 200, angle: 0, side: 1, cost: 5_600 } as DigSpot;
const STREET = { seg: 3, segs: [3], name: 'Mill Lane', x: 40, z: 50 };

function page(settings: { tips: boolean }, spot: DigSpot | null = SPOT) {
  const on: (() => void)[] = [];
  const world = {
    stats: {
      ...{ tick: 0, peak: HOME.from - 1, population: 0, unlockAll: false, treasury: 9_000 },
      highStreet: null as number | null,
    },
    options: {},
    civics: new Map<number, object>(),
    buildings: new Map(),
    civHash: { queryPoint: (): number[] => [] },
    bldHash: { queryPoint: (): number[] => [] },
    on: (_: string, l: () => void) => on.push(l),
    onCivics: (l: () => void) => on.push(l),
  };
  const notices: string[] = [];
  const game = {
    ...{ world, settings, notices, mode: 'play', readOnly: false, city: { id: 'c1' }, selected: null },
    screen: null as string | null,
    client: {
      query: vi.fn((q: { type: string }) =>
        Promise.resolve<unknown>(q.type === 'digSpot' ? spot : { others: [STREET] }),
      ),
    },
    renderer: { dig: { flag: null as DigSpot | null }, home: {} },
    names: { address: () => 'Mill Lane' },
    tools: {
      activeId: 'select',
      place: {
        armed: false,
        def: 'wind',
        setDef: (def: string) => Object.assign(game.tools.place, { def, armed: true }),
      },
      choose: (id: string, _: boolean, then: () => void) => {
        game.tools.activeId = id;
        then();
      },
      use: (id: string) => (game.tools.activeId = id),
    },
    select: vi.fn(),
    notice: (key: string) => notices.push(key),
    notify: vi.fn(),
  };
  const dig = new DigClient(game as unknown as Game);
  const home = new HomeClient(Object.assign(game, { dig }) as unknown as Game);
  const high = new HighClient(game as unknown as Game);
  high.waits = () => home.first || dig.first;
  /** Some game hours later, one after the other. */
  const go = async (hours: number) => {
    for (let h = 0; h < Math.max(1, hours); h++) {
      if (hours) world.stats.tick += TICKS_PER_HOUR;
      for (const l of on) l();
      await Promise.all([HOME_PART.load(), DIG_PART.load(), HIGH_PART.load()]);
      for (let k = 0; k < 8; k++) await Promise.resolve();
    }
  };
  /** The house stands: `n` of the city's. */
  const built = () => {
    world.civics.set(5, { id: 5, def: 'mayorhouse', x: 0, z: 0, home: { did: [], things: [] } });
    home.stands();
  };
  return { dig, home, game, world, notices, go, built };
}

describe('one thing at a time at 2,000 residents', () => {
  beforeEach(() => {
    const kept = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => kept.get(k) ?? null,
      setItem: (k: string, v: string) => kept.set(k, v),
    });
  });

  it('begins with as many residents for both', () => expect(HOME.from).toBe(DIG.from));

  it('the present is told of first, and as long as its card is there the flag waits', async () => {
    const { dig, home, game, world, notices, go } = page({ tips: true });
    await go(3);
    expect(notices).toEqual([]);
    world.stats.peak = HOME.from;
    await go(1);
    expect(notices).toEqual(['mayorhouse']);
    expect(home.offered).toBe(true);
    await go(60);
    expect(notices).toEqual(['mayorhouse']);
    expect(dig.spot).toBeNull();
    expect(game.renderer.dig.flag).toBeNull();
  });

  it('“Later” is an answer, and a month after it the spade goes clonk', async () => {
    const { dig, home, world, notices, go } = page({ tips: true });
    world.stats.peak = HOME.from;
    await go(1);
    home.done();
    await go(23);
    expect(dig.spot).toBeNull();
    await go(2);
    expect(dig.spot).toBe(SPOT);
    expect(notices).toEqual(['mayorhouse', 'dig']);
  });

  it('the card never comes a second time, so it says where the house is to be found after “Later”', async () => {
    const { home, world, notices, go } = page({ tips: true });
    world.stats.peak = HOME.from;
    await go(1);
    expect(WORDS.giftText).toMatch(/later: it waits in Build, among the parks/);
    expect(CIVIC.get('mayorhouse')!.category).toBe('parks');
    home.done();
    await go(200);
    expect(home.offered).toBe(false);
    expect(notices.filter((n) => n === 'mayorhouse')).toHaveLength(1);
  });

  it('it waits while the house is in hand, a month after it stands, and for whoever is still in a room', async () => {
    const { dig, home, game, world, notices, go, built } = page({ tips: true });
    world.stats.peak = HOME.from;
    await go(1);
    home.choosePlot();
    await go(40);
    expect(dig.spot).toBeNull();
    built();
    expect(game.select).toHaveBeenLastCalledWith({ kind: 'civic', id: 5 });
    await go(10);
    game.screen = 'inside';
    await go(30);
    expect(dig.spot).toBeNull();
    game.screen = null;
    await go(1);
    expect(dig.spot).toBe(SPOT);
    expect(notices).toEqual(['mayorhouse', 'dig']);
  });

  it('nothing is said while they walk about or ride: no notice shows down there, and it is said once', async () => {
    const { home, game, world, notices, go } = page({ tips: true });
    world.stats.peak = HIGH.from;
    world.stats.highStreet = 0;
    await go(1);
    home.done();
    await go(10);
    Object.assign(game, { street: {} });
    await go(60);
    expect(notices).toEqual(['mayorhouse']);
    Object.assign(game, { street: null });
    await go(1);
    expect(notices).toEqual(['mayorhouse', 'dig']);
    Object.assign(game, { seat: {} });
    await go(60);
    expect(notices).toEqual(['mayorhouse', 'dig']);
    Object.assign(game, { seat: null });
    await go(1);
    expect(notices).toEqual(['mayorhouse', 'dig', 'high']);
  });

  it('put back in the box, the house in hand holds nothing up', async () => {
    const { dig, home, game, world, go } = page({ tips: true });
    world.stats.peak = HOME.from;
    await go(1);
    home.choosePlot();
    game.tools.use('select');
    await go(25);
    expect(dig.spot).toBe(SPOT);
  });

  it('where no cards are wanted neither waits, though the city stands still', async () => {
    const { dig, home, world, notices, go } = page({ tips: false });
    world.stats.peak = HOME.from;
    await go(0);
    await go(0);
    expect(home.offered).toBe(false);
    expect(dig.spot).toBe(SPOT);
    expect(notices.toSorted()).toEqual(['dig', 'mayorhouse']);
  });

  it('a flag that stands already stays where it is when a present comes', async () => {
    const { dig, home, world, notices, go } = page({ tips: true });
    world.stats.peak = HOME.from;
    await go(1);
    home.done();
    await go(25);
    expect(dig.spot).toBe(SPOT);
    home.offered = true;
    await go(30);
    expect(dig.spot).toBe(SPOT);
    expect(notices).toEqual(['mayorhouse', 'dig']);
  });

  it('the High Street comes a month after the flag, in a town that has been big enough for all three all along', async () => {
    const { home, world, notices, go } = page({ tips: true });
    world.stats.peak = HIGH.from;
    world.stats.highStreet = 0;
    await go(30);
    expect(notices).toEqual(['mayorhouse']);
    home.done();
    await go(25);
    expect(notices).toEqual(['mayorhouse', 'dig']);
    await go(22);
    expect(notices).toEqual(['mayorhouse', 'dig']);
    await go(3);
    expect(notices).toEqual(['mayorhouse', 'dig', 'high']);
  });

  it('and doesn’t wait for a flag that has nowhere to stand', async () => {
    const { home, world, notices, go } = page({ tips: true }, null);
    world.stats.peak = HIGH.from;
    world.stats.highStreet = 0;
    await go(1);
    home.done();
    await go(27);
    expect(notices).toEqual(['mayorhouse', 'high']);
  });

  it('where no cards are wanted it waits for neither of them', async () => {
    const { world, notices, go } = page({ tips: false });
    world.stats.peak = HIGH.from;
    world.stats.highStreet = 0;
    await go(0);
    await go(0);
    expect(notices.toSorted()).toEqual(['dig', 'high', 'mayorhouse']);
  });

  it('a city that knows of its present from another day has its flag at once', async () => {
    const first = page({ tips: true });
    first.world.stats.peak = HOME.from;
    await first.go(1);
    const again = page({ tips: true });
    again.world.stats.peak = HOME.from;
    await again.go(1);
    expect(again.notices).toEqual(['dig']);
  });
});

describe('the present’s card and a tip', () => {
  const tip = (id: string) => TIPS.find((t) => t.id === id)!;
  const ID = { plain: 'nearLimit', urgent: 'raidComing' };
  /** A town whose present has just been told of, on a phone or not; and its tips, looked through once at `ms`. */
  async function told(phone: boolean) {
    vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => undefined });
    vi.stubGlobal('document', { getElementById: () => ({ dataset: phone ? { phone: '' } : {} }) });
    const { home, game, world, go } = page({ tips: true });
    Object.assign(game, { tip: null, tipGone: -Infinity, roomIntro: null, net: null });
    const g = game as unknown as Game & { tip: Tip | null; tipGone: number };
    const now: string[] = [];
    for (const id of Object.values(ID)) vi.spyOn(tip(id), 'when').mockImplementation(() => now.includes(id));
    const seen = new Set(TIPS.map((t) => t.id).filter((id) => !Object.values(ID).includes(id)));
    const look = (ms: number) => {
      g.tip = pickTip(g, g.tip, false, seen, false, home.alone(ms));
      return { tip: g.tip?.id ?? null, present: home.shows };
    };
    /** The tip's own button. */
    const gone = (ms: number) => {
      seen.add(g.tip!.id);
      g.tip = null;
      g.tipGone = ms;
    };
    world.stats.peak = HOME.from;
    return { home, g, now, look, gone, comes: () => go(1) };
  }
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('are both there where there is room, and neither waits', async () => {
    const { home, now, look, comes } = await told(false);
    await comes();
    expect(look(0)).toEqual({ tip: null, present: true });
    now.push(ID.plain);
    expect(look(100)).toEqual({ tip: ID.plain, present: true });
    expect(home.offered).toBe(true);
  });

  it('on a phone the present has its first twelve seconds to itself, and then steps aside for the tip', async () => {
    const { home, now, look, gone, comes } = await told(true);
    await comes();
    now.push(ID.plain);
    expect(look(1_000)).toEqual({ tip: null, present: true });
    expect(look(12_900)).toEqual({ tip: null, present: true });
    expect(look(13_000)).toEqual({ tip: ID.plain, present: false });
    // However long it is read: the present is still offered, and is back once the tip is gone.
    expect(look(90_000)).toEqual({ tip: ID.plain, present: false });
    expect(home.offered).toBe(true);
    gone(90_100);
    expect(look(90_100)).toEqual({ tip: null, present: true });
  });

  it('and as long again when it is back, so that no card changes for another under a finger', async () => {
    const { now, look, gone, comes } = await told(true);
    await comes();
    look(0);
    now.push(ID.urgent);
    expect(look(20_000).tip).toBe(ID.urgent);
    now.push(ID.plain);
    gone(30_000);
    expect(look(30_000)).toEqual({ tip: null, present: true });
    expect(look(41_900)).toEqual({ tip: null, present: true });
    expect(look(42_000)).toEqual({ tip: ID.plain, present: false });
  });

  it('an urgent tip doesn’t wait', async () => {
    const { home, now, look, comes } = await told(true);
    await comes();
    now.push(ID.plain, ID.urgent);
    expect(look(0)).toEqual({ tip: ID.urgent, present: false });
    expect(home.offered).toBe(true);
  });

  it('a present that comes while a tip is up waits for that to go', async () => {
    const { home, now, look, gone, comes } = await told(true);
    now.push(ID.plain);
    expect(look(0)).toEqual({ tip: ID.plain, present: false });
    await comes();
    expect(home.offered).toBe(true);
    expect(look(5_000)).toEqual({ tip: ID.plain, present: false });
    gone(6_000);
    expect(look(6_000)).toEqual({ tip: null, present: true });
  });

  it('nor is it there beside the card on how a friend’s room works, or down in the street', async () => {
    const { home, g, comes } = await told(false);
    await comes();
    Object.assign(g, { roomIntro: true, net: {} });
    expect(home.shows).toBe(false);
    Object.assign(g, { roomIntro: null });
    expect(home.shows).toBe(true);
    Object.assign(g, { street: {} });
    expect(home.shows).toBe(false);
  });
});
