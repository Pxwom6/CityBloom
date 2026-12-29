import { beforeAll, describe, expect, it } from 'vitest';
import { decodeSave, encodeSave } from '../src/client/saves';
import { onBuildMenu } from '../src/client/buildMenu';
import { CIVIC, takesLook } from '../src/data/civic';
import { HOME, HOME_WORKS, straightCost } from '../src/data/home';
import {
  fitsThere,
  HOME_KIND,
  HOME_KINDS,
  HOME_LIMITS,
  HOME_ROOMS,
  rectOf,
  type HomeKind,
} from '../src/data/homeThings';
import { unlocksAt } from '../src/data/unlocks';
import type { Command, CommandOk } from '../src/sim/commands';
import { checkInvariants } from '../src/sim/invariants';
import { migrations, SAVE_VERSION, type SaveFile } from '../src/sim/save';
import { Sim } from '../src/sim/sim';
import { checksum } from '../src/sim/sync';
import { homeIn, newHome, type Home } from '../src/sim/systems/home';
import { TICKS_PER_MONTH } from '../src/sim/time';
import type { Civic } from '../src/sim/world/civic';
import { homeSite } from './homeTown';
import { buildTown, connectPoint, newSim, road } from './helpers';

/**
 * The mayor's house (docs/plans/mayors-house.md): when a city gets it, what one can have done to it, what may stand
 * where in it, what a sale pays back, and what is left of it by undo, a move, a bulldozer, a save and a friend.
 */

let file: Uint8Array;
beforeAll(() => {
  const sim = newSim({ seed: 'house', disasters: false });
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  sim.dispatch({ type: 'setWeather', seasons: false, intensity: 0 });
  sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 900_000 });
  buildTown(sim, { length: 520, streets: 3 });
  const c = connectPoint(sim);
  road(sim, [
    { x: c.x + 60, z: c.z },
    { x: c.x + 60, z: c.z - 420 },
  ]);
  sim.advance(TICKS_PER_MONTH);
  file = encodeSave(sim.save());
}, 120_000);

const packed = (sim: Sim): SaveFile => decodeSave(encodeSave(sim.save()));
function open(cash = 100_000, from: SaveFile = decodeSave(file)): Sim {
  const sim = Sim.fromSave(from);
  sim.testMode = true;
  sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: cash - sim.state.treasury });
  return sim;
}
const must = (sim: Sim, cmd: Command, by = 0): CommandOk => {
  const dry = sim.preview(cmd, by);
  const was = sim.state.treasury;
  const r = sim.dispatch(cmd, by);
  if (!r.ok) throw new Error(`${cmd.type}: ${r.reason}`);
  // What it was said to cost, it costs; and that is what goes from the city's money.
  expect(dry.ok && dry.cost).toBe(r.cost);
  expect(was - sim.state.treasury).toBeCloseTo(r.cost, 6);
  checkInvariants(sim);
  return r;
};
const why = (sim: Sim, cmd: Command, by = 0): string => {
  const before = checksum(sim);
  const r = sim.dispatch(cmd, by);
  if (!r.ok) expect(checksum(sim)).toBe(before);
  return r.ok ? 'done' : r.reason;
};
/** A city with the house in it. */
function housed(cash?: number): { sim: Sim; id: number; home: () => Home } {
  const sim = open(cash);
  must(sim, homeSite(sim));
  return { sim, id: homeIn(sim.state)!.id, home: () => homeIn(sim.state)!.home! };
}
const put = (id: number, kind: string, x: number, z: number, turn = 0, room = 0): Command => ({
  ...{ type: 'homePut', civic: id, kind, room, x, z, turn },
});

describe('the house', () => {
  it('comes at two thousand residents, for nothing', () => {
    const def = CIVIC.get('mayorhouse')!;
    expect([def.cost, def.upkeep]).toEqual([0, 0]);
    expect(unlocksAt(HOME.from)).toContain('Mayor’s house');
    expect(onBuildMenu(def, {} as never)).toBe(true);
    // (What is done to it says how it looks: no other model stands in for it.)
    expect(takesLook('mayorhouse')).toBe(false);
    const { home } = housed();
    expect(home()).toEqual(newHome());
    const small = open();
    const site = homeSite(small);
    small.state.unlockAll = false;
    small.state.progress.peak = 1_999;
    expect(why(small, site)).toMatch(/2,000 residents/);
    small.state.progress.peak = 2_000;
    expect(why(small, site)).toBe('done');
  });

  it('there is one of it', () => {
    const { sim } = housed();
    const c = homeIn(sim.state)!;
    const at = { x: c.x + 60, z: c.z, angle: c.angle, side: c.side };
    expect(why(sim, { type: 'placeBuilding', def: 'mayorhouse', ...at })).toMatch(/already|Already/);
  });

  it('stands in no challenge, match or scenario while it is played, and on no map', () => {
    const sim = open();
    const site = homeSite(sim);
    const { options } = sim.state;
    options.match = {} as never;
    expect(why(sim, site)).toBe('No house for the mayor in a quick match');
    delete options.match;
    sim.state.scenario = { status: 'playing', id: 'none' } as never;
    expect(sim.preview(site).ok).toBe(false);
  });
});

describe('what is done to it', () => {
  it('costs what it says, is there at once, and once only', () => {
    const { sim, id, home } = housed();
    const had = homeIn(sim.state)!.cost;
    must(sim, { type: 'homeDo', civic: id, work: 'pond' });
    must(sim, { type: 'homeDo', civic: id, work: 'slide' });
    // (In the order of the list, whichever was first: two cities with the same house are the same city.)
    expect(home().did).toEqual(['slide', 'pond']);
    expect(homeIn(sim.state)!.cost - had).toBe(HOME.costs.slide + HOME.costs.pond);
    expect(why(sim, { type: 'homeDo', civic: id, work: 'slide' })).toBe('That is done already');
  });

  it('is put straight as often as anybody likes, for twice as much each time', () => {
    const { sim, id, home } = housed(200_000);
    const paid = [0, 1, 2, 3].map(() => must(sim, { type: 'homeDo', civic: id, work: 'straight' }).cost);
    expect(paid).toEqual([500, 1_000, 2_000, 4_000]);
    expect(home().straight).toBe(4);
    expect(straightCost(7)).toBe(HOME.straightMost);
    expect(straightCost(4_000)).toBe(HOME.straightMost);
  });

  it('nothing is had for no money, and everything for nothing in a sandbox', () => {
    const { sim, id } = housed(7_999);
    expect(why(sim, { type: 'homeDo', civic: id, work: 'slide' })).toBe('Not enough money');
    expect(why(sim, put(id, 'bones', 0, 0))).toBe('Not enough money');
    sim.state.options.sandbox = true;
    must(sim, { type: 'homeDo', civic: id, work: 'slide' });
    must(sim, put(id, 'bones', 0, 0));
  });
});

describe('what is in it', () => {
  it('is bought, moved and sold for half', () => {
    const { sim, id, home } = housed();
    const worth = homeIn(sim.state)!.cost;
    const n = must(sim, put(id, 'sofa', 4, 36)).info!.n as number;
    expect(n).toBe(3);
    expect(homeIn(sim.state)!.cost - worth).toBe(HOME_KIND.get('sofa')!.cost);
    expect(must(sim, { type: 'homePut', civic: id, n, room: 0, x: 0, z: 14, turn: 3 }).cost).toBe(0);
    expect(home().things.at(-1)).toEqual({ n, kind: 'sofa', room: 0, x: 0, z: 14, turn: 3 });
    // Up the stairs with it.
    must(sim, { type: 'homePut', civic: id, n, room: 1, x: 0, z: 20, turn: 3 });
    expect(must(sim, { type: 'homeSell', civic: id, n }).cost).toBe(-HOME_KIND.get('sofa')!.cost / 2);
    expect(homeIn(sim.state)!.cost).toBe(worth);
    expect(why(sim, { type: 'homeSell', civic: id, n })).toBe('Somebody has sold it');
    // (No number is given out twice.)
    expect(must(sim, put(id, 'cat', 4, 36)).info!.n).toBe(4);
  });

  it('sold by a slip of the thumb, it is had back for what it fetched, as if nothing had happened', () => {
    const { sim, id, home } = housed();
    const n = must(sim, put(id, 'sofa', 4, 36)).info!.n as number;
    const [cash, worth, things] = [
      sim.state.treasury,
      homeIn(sim.state)!.cost,
      structuredClone(home().things),
    ];
    const back = { type: 'homePut', civic: id, n, back: true, room: 0, x: 4, z: 36, turn: 0 } as const;
    expect(why(sim, back)).toBe('The shop has sold it on');
    must(sim, { type: 'homeSell', civic: id, n });
    // (Only for whoever says so: a friend who was moving it when it went doesn't buy it by that.)
    expect(why(sim, { type: 'homePut', civic: id, n, room: 0, x: 8, z: 14, turn: 3 })).toBe(
      'Somebody has sold it',
    );
    expect(must(sim, back).info!.n).toBe(n);
    expect([sim.state.treasury, homeIn(sim.state)!.cost, home().things]).toEqual([cash, worth, things]);
    // Once.
    expect(why(sim, back)).toBe('The shop has sold it on');
    expect(home().sold).toEqual([]);
    // The old bed as well, which was worth nothing; and what the money for is gone stays in the shop.
    must(sim, { type: 'homeSell', civic: id, n: 1 });
    must(sim, { type: 'homePut', civic: id, n: 1, back: true, room: 0, x: 26, z: 24, turn: 1 });
    must(sim, { type: 'homeSell', civic: id, n });
    const left = (n: number) =>
      sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: n - sim.state.treasury });
    left(HOME_KIND.get('sofa')!.cost / 2 - 1);
    expect(why(sim, back)).toBe('Not enough money');
    left(HOME_KIND.get('sofa')!.cost / 2);
    must(sim, back);
    expect(sim.state.treasury).toBe(0);
  });

  it('the shop keeps the last few for them, and no more', () => {
    const { sim, id, home } = housed();
    const ns = Array.from({ length: HOME.back + 2 }, () => {
      const n = must(sim, put(id, 'chair', 0, 0)).info!.n as number;
      must(sim, { type: 'homeSell', civic: id, n });
      return n;
    });
    expect(home().sold.map((t) => t.n)).toEqual(ns.slice(2));
    const back = (n: number): Command => ({
      type: 'homePut',
      civic: id,
      n,
      back: true,
      room: 0,
      x: 0,
      z: 0,
      turn: 0,
    });
    expect(why(sim, back(ns[1]!))).toBe('The shop has sold it on');
    must(sim, back(ns[2]!));
  });

  it('stands on nobody’s toes, in no wall, and not before the door; a rug lies under things', () => {
    const { sim, id } = housed();
    must(sim, put(id, 'table', 10, 10));
    const taken = 'There is something there already';
    expect(why(sim, put(id, 'chair', 12, 12))).toBe(taken);
    must(sim, put(id, 'chair', 22, 10));
    must(sim, put(id, 'rug', 8, 8));
    expect(why(sim, put(id, 'heartrug', 10, 10))).toBe(taken);
    const { w, d, keep } = HOME_ROOMS[0]!;
    for (const [x, z] of [
      [-1, 0],
      [0, -1],
      [w - 3, 0],
      [0, d - 4],
      [keep[0]![0], keep[0]![1]],
    ] as const)
      expect(why(sim, put(id, 'chair', x, z)), `${x},${z}`).toBe(taken);
  });

  it('nobody buys what was there, or what there isn’t, and a room is full some time', () => {
    const { sim, id, home } = housed(900_000);
    expect(why(sim, put(id, 'oldbed', 0, 0))).toBe('There is no such thing');
    expect(why(sim, put(id, 'throne', 0, 0))).toBe('There is no such thing');
    expect(why(sim, put(id, 'cat', 0, 0, 0, 2))).toBe('There is something there already');
    let last = '';
    for (let z = 12; z + 4 <= 44 && !last; z += 4)
      for (let x = 0; x + 4 <= 56 && !last; x += 4) {
        const r = sim.dispatch(put(id, 'lamp', x, z));
        if (!r.ok && !/already/.test(r.reason)) last = r.reason;
      }
    expect(last).toBe('The room is full. Something has to go first');
    expect(home().things.filter((t) => t.room === 0)).toHaveLength(HOME_LIMITS.things);
    // And of what is heavy to draw, sooner.
    const { sim: two, id: at, home: its } = housed(900_000);
    for (const [x, z] of [
      [0, 0],
      [8, 0],
      [16, 0],
      [0, 36],
      [8, 36],
    ] as const)
      two.dispatch(put(at, 'claw', x, z));
    expect(its().things.filter((t) => t.kind === 'claw')).toHaveLength(3);
  });
});

describe('what becomes of it', () => {
  it('undo takes back the house, but not once something has been bought for it', () => {
    const sim = open();
    must(sim, homeSite(sim));
    must(sim, { type: 'undo' });
    expect(homeIn(sim.state)).toBeNull();
    must(sim, { type: 'redo' });
    must(sim, { type: 'homeDo', civic: homeIn(sim.state)!.id, work: 'pond' });
    // (And says what does.)
    expect(why(sim, { type: 'undo' })).toMatch(/changed since.*only the bulldozer/);
  });

  it('bulldozed, half of what was spent comes back; and the old bed is worth nothing', () => {
    const { sim, id } = housed();
    must(sim, { type: 'homeDo', civic: id, work: 'pond' });
    must(sim, put(id, 'sofa', 4, 36));
    const back = must(sim, { type: 'bulldoze', target: { kind: 'civic', id } }).cost;
    expect(back).toBe(-(12_000 + 800) / 2);
    must(sim, homeSite(sim));
    const again = homeIn(sim.state)!;
    expect(again.home).toEqual(newHome());
    expect(must(sim, { type: 'homeSell', civic: again.id, n: 2 }).cost).toBe(-0);
  });

  it('a friend’s first ring brings a duck, and everybody hears every ring', () => {
    const { sim, id, home } = housed();
    sim.shared = true;
    sim.events.length = 0;
    for (const by of [2, 2, 5, 0]) must(sim, { type: 'ringBell', civic: id }, by);
    expect(home().ducks).toEqual([2, 5]);
    expect(sim.events.filter((e) => e.kind === 'homeBell').map((e) => e.info!.first)).toEqual([1, 0, 1, 0]);
  });

  it('whoever goes down the slide is seen by everybody, once there is one, and the city is as it was', () => {
    const { sim, id } = housed();
    const slide: Command = { type: 'slideDown', civic: id };
    expect(why(sim, slide)).toBe('There is no slide there yet');
    must(sim, { type: 'homeDo', civic: id, work: 'slide' });
    sim.shared = true;
    sim.events.length = 0;
    const was = checksum(sim);
    must(sim, slide, 2);
    must(sim, { ...slide, foot: true }, 3);
    expect(checksum(sim)).toBe(was);
    const seen = sim.events.filter((e) => e.kind === 'homeSlide').map((e) => e.info);
    expect(seen).toEqual([{ by: 2, foot: 0 }, { by: 3, foot: 1 }]); // prettier-ignore
  });

  it('is saved, and plays on to the same city', () => {
    const { sim, id } = housed();
    must(sim, { type: 'homeDo', civic: id, work: 'slide' });
    must(sim, put(id, 'piano', 0, 0, 3));
    must(sim, { type: 'homeSell', civic: id, n: 1 });
    const back = Sim.fromSave(packed(sim));
    expect(homeIn(back.state)!.home).toEqual(homeIn(sim.state)!.home);
    expect(back.hash()).toBe(sim.hash());
  });

  it('an older save has none, and a spoilt one keeps what is sound', () => {
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(37);
    const s = Sim.fromSave({ ...packed(open()), version: 36 });
    expect(homeIn(s.state)).toBeNull();
    expect(migrations[36]!({ a: 1 } as never)).toEqual({ a: 1 });

    const { sim, id } = housed();
    must(sim, put(id, 'sofa', 4, 36));
    const c = homeIn(sim.state) as unknown as Omit<Civic, 'home'> & { home: unknown };
    const good = structuredClone(c.home) as Home;
    c.home = {
      did: ['pond', 'moat', 'pond'],
      straight: -4,
      next: 2,
      ducks: [3, 3, 'x', -1],
      things: [
        ...good.things,
        { n: 3, kind: 'cat', room: 0, x: 0, z: 0, turn: 0 },
        { n: 9, kind: 'cat', room: 0, x: 5, z: 37, turn: 0 },
        { n: 10, kind: 'cat', room: 0, x: 0.5, z: 0, turn: 0 },
        { n: 11, kind: 'throne', room: 0, x: 0, z: 0, turn: 0 },
        { n: 12, kind: 'cat', room: 0, x: 0, z: 0, turn: 0 },
        null,
      ],
      // (One that stands there again, one nobody makes, one twice, and no number at all.)
      sold: [
        { n: 3, kind: 'sofa' },
        { n: 20, kind: 'throne' },
        { n: 21, kind: 'cat' },
        { n: 21, kind: 'cat' },
        { kind: 'cat' },
        null,
      ],
    };
    const mended = homeIn(Sim.fromSave(packed(sim)).state)!.home!;
    expect(mended.did).toEqual(['pond']);
    expect([mended.straight, mended.ducks, mended.next]).toEqual([0, [3], 22]);
    expect(mended.sold).toEqual([{ n: 21, kind: 'cat' }]);
    expect(mended.things.map((t) => t.n)).toEqual([1, 2, 3, 12]);
    for (const v of [null, 7, 'house']) {
      c.home = v;
      const { civics } = Sim.fromSave(packed(sim)).state;
      expect(civics.get(c.id)!.home, String(v)).toEqual(newHome());
    }
  });
});

describe('the list of things', () => {
  it('has names, prices and footprints that fit a room, and what is dear is dear', () => {
    expect(new Set(HOME_KINDS.map((k) => k.id)).size).toBe(HOME_KINDS.length);
    expect(new Set(HOME_KINDS.map((k) => k.name)).size).toBe(HOME_KINDS.length);
    for (const k of HOME_KINDS) {
      expect(!!k.old, k.id).toBe(k.cost === 0);
      // (Half of it is whole dollars.)
      expect(k.cost % 2, k.id).toBe(0);
      expect(k.tris, k.id).toBeLessThanOrEqual(HOME_LIMITS.tris);
      const free = (room: number) => {
        const r = HOME_ROOMS[room]!;
        for (let turn = 0; turn < 4; turn++)
          for (let z = 0; z < r.d; z++)
            for (let x = 0; x < r.w; x++) if (fitsThere(room, k as HomeKind, { x, z, turn }, [])) return true;
        return false;
      };
      expect([free(0), free(1)], k.id).toEqual([true, true]);
    }
    const sum = HOME_KINDS.reduce((s, k) => s + k.cost, 0);
    expect(sum + HOME_WORKS.reduce((s, w) => s + HOME.costs[w], 0)).toBeGreaterThan(50_000);
  });

  it('what was in the house stands where it may', () => {
    const { things } = newHome();
    for (const t of things)
      expect(fitsThere(t.room, HOME_KIND.get(t.kind)!, t, things, t.n), t.kind).toBe(true);
    expect(rectOf(HOME_KIND.get('sofa')!, 0, 0, 1)).toEqual([0, 0, 8, 17]);
  });
});
