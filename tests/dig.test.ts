import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { decodeSave, encodeSave } from '../src/client/saves';
import { CIVIC, CIVIC_DEFS } from '../src/data/civic';
import { DIG, DIG_DEFS, DRAWN, FIND_IDS, FINDS, PIT_STATES } from '../src/data/dig';
import { unlocksAt } from '../src/data/unlocks';
import { onBuildMenu } from '../src/client/buildMenu';
import type { Command, CommandOk } from '../src/sim/commands';
import { checkInvariants } from '../src/sim/invariants';
import { migrations, SAVE_VERSION, type SaveFile } from '../src/sim/save';
import { Sim } from '../src/sim/sim';
import { checksum } from '../src/sim/sync';
import { digIn, digPrice, digSpot, dugOut, findOf, piecesIn, type Dig } from '../src/sim/systems/dig';
import { TICKS_PER_HOUR, TICKS_PER_MONTH } from '../src/sim/time';
import { BState } from '../src/sim/world/buildings';
import type { Civic } from '../src/sim/world/civic';
import { buildTown, connectPoint, newSim, road } from './helpers';

/**
 * Something under the hill (docs/plans/the-dig.md): where the flag stands, what a dig costs and when its pieces come
 * out, what a brush does to it, and what is left of it by undo, a bulldozer, a save and a friend.
 */

/** A town with homes and shops in it, money in hand, and room beside its roads. */
function town(sandbox = false): Uint8Array {
  const sim = newSim({ seed: 'clonk', sandbox, disasters: false });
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
  return encodeSave(sim.save());
}
let file: Uint8Array;
beforeAll(() => {
  file = town();
}, 120_000);

const packed = (sim: Sim): SaveFile => decodeSave(encodeSave(sim.save()));
/** The town, opened again, with this much in the bank. */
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
  if (!sim.state.options.sandbox) expect(was - sim.state.treasury).toBeCloseTo(r.cost, 6);
  checkInvariants(sim);
  return r;
};
const why = (sim: Sim, cmd: Command, by = 0): string => {
  const before = checksum(sim);
  const r = sim.dispatch(cmd, by);
  if (!r.ok) expect(checksum(sim)).toBe(before);
  return r.ok ? 'done' : r.reason;
};
/** So many hours a piece of the first hole takes the diggers. */
const EACH = Math.ceil(DIG.hours / FINDS[findOf('clonk')].pieces[0]);
/** Where the flag is, as the page would order it. */
const clonk = (sim: Sim): Command => {
  const { cost: _, on: __, ...at } = digSpot(sim)!;
  return { type: 'placeBuilding', def: 'dig', ...at };
};
/** A lane somebody lays over the place, and doesn't ask. */
const across = (sim: Sim, at: { x: number; z: number; angle: number }, by = 0): void => {
  const [dx, dz] = [Math.cos(at.angle) * 40, Math.sin(at.angle) * 40];
  const points = [
    { x: at.x - dx, z: at.z - dz },
    { x: at.x + dx, z: at.z + dz },
  ];
  must(sim, { type: 'buildRoad', road: 'street', points }, by);
};
/** Every lot there is, wanted. */
const zoneAll = (sim: Sim): void => {
  for (const b of sim.state.net.blocks.values())
    for (let i = 0; i < b.zone.length; i++) if (b.valid[i] && !b.zone[i]) b.zone[i] = 1;
};
const begin = (sim: Sim, by = 0): Civic => sim.state.civics.get(must(sim, clonk(sim), by).created![0]!)!;
const pit = (sim: Sim): Civic & { dig: Dig } => digIn(sim.state) as Civic & { dig: Dig };
const hours = (sim: Sim, n: number): void => sim.advance(n * TICKS_PER_HOUR);
/** Until the diggers wait for the word. */
const dig = (sim: Sim): number => {
  let n = 0;
  for (; !dugOut(pit(sim).dig) && n < 60; n++) hours(sim, 1);
  return n;
};

describe('what is down there', () => {
  it('is one of a list, by the city’s seed, and a surprise', () => {
    for (const f of FIND_IDS) for (const n of FINDS[f].pieces) expect(n).toBeLessThan(31);
    for (let i = 0; i < 20; i++) expect(FIND_IDS).toContain(findOf(`town ${i}`));
    expect(findOf('clonk')).toBe(findOf('clonk'));
    expect(DIG.costs).toHaveLength(PIT_STATES);
    for (const d of DIG_DEFS) {
      expect(CIVIC.get(d.id)).toBe(d);
      expect([d.w % 8, d.d % 8]).toEqual([0, 0]);
      // Nothing gives it away: not the menu, nor what a milestone says has opened.
      expect(onBuildMenu(d, open().stats()), d.id).toBe(false);
      expect(unlocksAt(DIG.from), d.id).not.toContain(d.name);
    }
    expect(CIVIC_DEFS.filter((d) => d.dig)).toEqual(DIG_DEFS);
  });
});

describe('the flag', () => {
  it('stands beside a road, near the town, on ground nobody has asked for', () => {
    const sim = open();
    const at = digSpot(sim)!;
    const list = [...sim.state.buildings.values()];
    const [mx, mz] = [0, 0].map((_, k) => list.reduce((a, b) => a + (k ? b.z : b.x), 0) / list.length);
    const away = Math.hypot(at.x - mx!, at.z - mz!);
    expect(away).toBeGreaterThanOrEqual(DIG.near[0]);
    expect(away).toBeLessThanOrEqual(DIG.near[1]);
    const r = sim.preview({
      type: 'placeBuilding',
      def: 'dig',
      x: at.x,
      z: at.z,
      angle: at.angle,
      side: at.side,
    });
    expect(r).toMatchObject({ ok: true, cost: at.cost, info: { demolish: 0 } });
    expect(at.cost).toBeGreaterThanOrEqual(DIG.costs[0]!);
    expect(at.cost).toBeLessThanOrEqual(DIG.costs[0]! + DIG.level);
  });

  it('is nothing the city keeps: asking changes no bit of it, and it is there again after a save', () => {
    const sim = open();
    const before = [sim.hash(), checksum(sim)];
    const at = digSpot(sim);
    expect([sim.hash(), checksum(sim)]).toEqual(before);
    expect(digSpot(sim)).toEqual(at);
    expect(digSpot(Sim.fromSave(packed(sim)))).toEqual(at);
    // (Nor does it matter that the city can't pay: it stands there all the same.)
    expect(digSpot(open(12))).toEqual(at);
    expect(Object.keys(sim.state)).not.toContain('dig');
  });

  it('makes way for whoever builds or zones there, and stands somewhere else', () => {
    const sim = open();
    const at = digSpot(sim)!;
    must(sim, {
      type: 'zone',
      zone: 'R',
      area: { kind: 'brush', points: [{ x: at.x, z: at.z }], radius: 40 },
    });
    const next = digSpot(sim)!;
    expect(Math.hypot(next.x - at.x, next.z - at.z)).toBeGreaterThan(20);
    across(sim, next);
    const third = digSpot(sim)!;
    expect(Math.hypot(third.x - next.x, third.z - next.z)).toBeGreaterThan(20);
  });

  it('is on an empty lot where every place by a road is zoned: the hole takes the zone’s place', () => {
    const sim = open();
    zoneAll(sim);
    const at = digSpot(sim)!;
    expect(at.on).toBe('lot');
    expect(digSpot(sim)).toEqual(at);
    const zones = () => {
      let n = 0;
      for (const b of sim.state.net.blocks.values()) for (const z of b.zone) if (z) n++;
      return n;
    };
    const homes = sim.state.buildings.size;
    const before = zones();
    const c = begin(sim);
    expect(sim.state.buildings.size).toBe(homes);
    expect(zones()).toBeLessThan(before);
    expect(CIVIC.get(c.def)!.dig).toBe('pit');
    // Undone, the lot is as it was, and the flag stands on it again.
    must(sim, { type: 'undo' });
    expect(zones()).toBe(before);
    expect(digSpot(sim)).toEqual(at);
  });

  it('is in the fields behind the houses where every lot is built on, with a path to the road', () => {
    const sim = open();
    zoneAll(sim);
    const like = [...sim.state.buildings.values()][0]!;
    let id = 9_000_000;
    for (const b of sim.state.net.blocks.values())
      for (let i = 0; i < b.zone.length; i++) {
        if (!b.valid[i]) continue;
        const { x, z } = sim.net.cellCenter(b.id, i);
        sim.state.buildings.set(++id, { ...like, id, x, z });
        sim.bldHash.insert(id, { minX: x - 8, minZ: z - 8, maxX: x + 8, maxZ: z + 8 });
      }
    const at = digSpot(sim)!;
    expect(at.on).toBe('field');
    expect(digSpot(sim)).toEqual(at);
    const { cost: _, on: __, ...place } = at;
    const r = sim.dispatch({ type: 'placeBuilding', def: 'dig', ...place });
    expect(r).toMatchObject({ ok: true, cost: at.cost, info: { demolish: 0, access: true } });
    const c = pit(sim);
    const road = sim.net.curve(c.access!.seg).pointAt(c.access!.s);
    const far = Math.hypot(road.x - c.x, road.z - c.z);
    expect(far).toBeGreaterThan(DIG.d / 2 + 16);
    expect(far).toBeLessThan(DIG.d / 2 + DIG.path + 16);
    // It is dug and roofed like any other, and its hall has a road to be come to by.
    for (; id > 9_000_000; id--) {
      sim.state.buildings.delete(id);
      sim.bldHash.remove(id);
    }
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 200_000 });
    for (let state = 1; state < 5; state++) {
      dig(sim);
      expect(sim.dispatch({ type: 'digOn', civic: pit(sim).id }).ok).toBe(true);
    }
    hours(sim, DIG.hours + 1);
    expect(pit(sim).def).toBe(FINDS[findOf('clonk')].hall);
    expect(pit(sim).access).not.toBeNull();
  });

  it('is not there in a village, in a match, a scenario, a challenge or the map editor', () => {
    const small = newSim({ seed: 'clonk' });
    expect(digSpot(small)).toBeNull();
    const young = open();
    young.state.unlockAll = false;
    young.state.progress.peak = 0;
    expect(digSpot(young)).toBeNull();
    for (const [key, say] of [
      ['match', /quick match/],
      ['editor', /map/],
    ] as const) {
      const sim = open();
      const cmd = clonk(sim);
      Object.assign(sim.state.options, { [key]: key === 'match' ? { growth: 1 } : true });
      expect(digSpot(sim), key).toBeNull();
      expect(why(sim, cmd)).toMatch(say);
    }
    const sim = open();
    const cmd = clonk(sim);
    sim.state.scenario = { id: 'x', status: 'playing' } as never;
    expect(digSpot(sim)).toBeNull();
    const r = sim.preview(cmd);
    expect(r.ok).toBe(false);
  });
});

describe('a dig', () => {
  it('is paid for in five bites, dug in four months and roofed in one', () => {
    const sim = open(DIG.costs.reduce((a, c) => a + c, 0) + DIG.hall + 40_000);
    const c = begin(sim);
    expect(c.dig).toMatchObject({ find: findOf('clonk'), state: 1, free: 0 });
    expect(sim.state.civics.get(c.id)!.build).toBeUndefined();
    for (let state = 1; state <= PIT_STATES; state++) {
      expect(pit(sim).dig.state).toBe(state);
      expect(why(sim, { type: 'digOn', civic: c.id })).toMatch(/still at the last bit/);
      const n = piecesIn(pit(sim).dig);
      const took = dig(sim);
      expect(took).toBeGreaterThan(DIG.hours - DIG.hours / n - 2);
      expect(took).toBeLessThanOrEqual(DIG.hours + 1);
      // Then they sit down: a month more, and nothing has come of it but sandwiches.
      const before = { ...pit(sim).dig };
      hours(sim, 30);
      expect(pit(sim).dig).toEqual(before);
      const cost = state < PIT_STATES ? DIG.costs[state]! : DIG.hall;
      expect(digPrice(pit(sim).dig)).toBe(cost);
      expect(must(sim, { type: 'digOn', civic: c.id }).cost).toBe(cost);
    }
    expect(pit(sim).def).toBe('dig');
    const { visitors } = sim.stats(true);
    expect(why(sim, { type: 'digOn', civic: c.id })).toMatch(/going up already/);
    hours(sim, DIG.hours + 1);
    const hall = pit(sim);
    expect(hall).toMatchObject({
      id: c.id,
      def: FINDS[findOf('clonk')].hall,
      x: c.x,
      z: c.z,
      dig: { state: 5, free: 0 },
    });
    expect(hall.dig.next).toBeUndefined();
    expect(why(sim, { type: 'digOn', civic: c.id })).toMatch(/all dug up/);
    checkInvariants(sim);
    // People come to see it.
    expect(visitors).toBe(0);
    hours(sim, 24);
    expect(sim.stats(true).visitors).toBeGreaterThan(200);
  }, 60_000);

  it('waits for money, and never takes it by itself', () => {
    const sim = open(DIG.costs[0]! + DIG.level + 100);
    const c = begin(sim);
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 10 - sim.state.treasury });
    dig(sim);
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 10 - sim.state.treasury });
    expect(why(sim, { type: 'digOn', civic: c.id })).toBe('Not enough money');
  });

  it('is one a city, begun at its flag and not moved', () => {
    const sim = open();
    const at = clonk(sim);
    const c = begin(sim);
    expect(digSpot(sim)).toBeNull();
    const far = { ...at, x: (at as { x: number }).x + 200 } as Command;
    expect(why(sim, far)).toMatch(/digging in this city already/);
    expect(why(sim, { ...at, def: 'dighall' } as Command)).toMatch(/built over what was found/);
    expect(
      why(sim, { type: 'moveBuilding', id: c.id, x: c.x + 60, z: c.z, angle: c.angle, side: c.side }),
    ).toBe('You can’t move a hole. We tried');
  });

  it('ends in a hall of its own, whatever it was, and is saved as that', () => {
    for (const find of DRAWN) {
      const sim = open(200_000);
      const c = begin(sim);
      expect(sim.dispatch({ type: 'cheat', cheat: 'dig', find, state: PIT_STATES }).ok).toBe(true);
      checkInvariants(sim);
      dig(sim);
      must(sim, { type: 'digOn', civic: c.id });
      hours(sim, DIG.hours + 1);
      expect(pit(sim).def).toBe(FINDS[find].hall);
      checkInvariants(sim);
      const again = Sim.fromSave(packed(sim));
      expect(pit(again)).toMatchObject({ def: FINDS[find].hall, dig: { find, state: 5, free: 0 } });
      expect(checksum(again)).toBe(checksum(sim));
    }
  });

  it('costs nothing in a sandbox', () => {
    const sim = Sim.fromSave(decodeSave(town(true)));
    sim.testMode = true;
    const c = begin(sim);
    dig(sim);
    expect(sim.dispatch({ type: 'digOn', civic: c.id }).ok).toBe(true);
    expect(pit(sim).dig.state).toBe(2);
  }, 60_000);

  it('waits while it stands under water or in what a quake left of it', () => {
    const sim = open();
    const c = begin(sim);
    c.damage = 40;
    hours(sim, 30);
    expect(pit(sim).dig.free).toBe(0);
    expect(why(sim, { type: 'digBrush', civic: c.id, piece: 0 })).toMatch(/dry out and be mended/);
    c.damage = 0;
    hours(sim, EACH + 3);
    expect(pit(sim).dig.free).toBeGreaterThan(0);
  });
});

describe('a brush', () => {
  it('has a piece free there and then, and the state done before the diggers would', () => {
    const sim = open();
    const c = begin(sim);
    const n = piecesIn(c.dig!);
    for (let k = n - 1; k >= 0; k--) {
      expect(dugOut(pit(sim).dig)).toBe(false);
      expect(must(sim, { type: 'digBrush', civic: c.id, piece: k }).cost).toBe(0);
      expect(pit(sim).dig.free & (1 << k)).toBeTruthy();
      if (k) expect(why(sim, { type: 'digBrush', civic: c.id, piece: k })).toBe('It is free already');
    }
    expect(pit(sim).dig).toEqual({ find: c.dig!.find, state: 1, free: (1 << n) - 1 });
    must(sim, { type: 'digOn', civic: c.id });
    expect(pit(sim).dig).toMatchObject({ state: 2, free: 0 });
  });

  it('is for a piece there is, in a pit there is', () => {
    const sim = open();
    const c = begin(sim);
    for (const piece of [-1, piecesIn(c.dig!), 1.5, NaN])
      expect(why(sim, { type: 'digBrush', civic: c.id, piece })).toBe('No such piece');
    expect(why(sim, { type: 'digBrush', civic: c.id + 999, piece: 0 })).toBe('Nobody digs there');
  });

  it('and the diggers take the pieces that are left', () => {
    const sim = open();
    const c = begin(sim);
    must(sim, { type: 'digBrush', civic: c.id, piece: 0 });
    const took = dig(sim);
    expect(took).toBeLessThan(DIG.hours);
    expect(dugOut(pit(sim).dig)).toBe(true);
  });
});

describe('taken back', () => {
  it('by undo while nothing has come out of the ground, and the money with it', () => {
    const sim = open();
    const cash = sim.state.treasury;
    begin(sim);
    must(sim, { type: 'undo' });
    expect(digIn(sim.state)).toBeNull();
    expect(sim.state.treasury).toBe(cash);
    expect(digSpot(sim)).not.toBeNull();
    must(sim, { type: 'redo' });
    dig(sim);
    expect(why(sim, { type: 'undo' })).toMatch(/changed since/);
    must(sim, { type: 'digOn', civic: pit(sim).id });
    must(sim, { type: 'undo' });
    expect(dugOut(pit(sim).dig)).toBe(true);
    expect(pit(sim).dig.state).toBe(1);
  });

  it('by the bulldozer for no money, and it is still down there', () => {
    const sim = open();
    const c = begin(sim);
    const { find } = c.dig!;
    const cash = sim.state.treasury;
    must(sim, { type: 'bulldoze', target: { kind: 'civic', id: c.id } });
    expect(sim.state.treasury).toBe(cash);
    expect(digSpot(sim)).not.toBeNull();
    expect(begin(sim).dig).toMatchObject({ find, state: 1, free: 0 });
  });

  it('and brought back after days, they go on from there and don’t make up for lost time', () => {
    const sim = open();
    const c = begin(sim);
    must(sim, { type: 'bulldoze', target: { kind: 'civic', id: c.id } });
    hours(sim, 60);
    must(sim, { type: 'undo' });
    hours(sim, 3);
    expect(pit(sim).dig.free).toBe(0);
    hours(sim, EACH);
    // (The diggers begin with the last of them, and there is time for that one only.)
    expect(pit(sim).dig.free).toBe(1 << (FINDS[findOf('clonk')].pieces[0] - 1));
  });
});

describe('between friends', () => {
  const shared = (): Sim => {
    const sim = open();
    sim.setHistoryState([]);
    sim.shared = true;
    return sim;
  };

  it('a second dig is never brought back beside the first', () => {
    const sim = shared();
    const c = begin(sim, 1);
    must(sim, { type: 'bulldoze', target: { kind: 'civic', id: c.id } }, 1);
    // (Somebody else's flag is somewhere else by then.)
    const at = digSpot(sim)!;
    across(sim, at, 2);
    begin(sim, 2);
    expect(why(sim, { type: 'undo' }, 1)).not.toBe('done');
    expect([...sim.state.civics.values()].filter((o) => o.dig)).toHaveLength(1);
  });

  it('both at the same piece: it is free once, and nobody is out of step', () => {
    const [a, b] = [shared(), shared()];
    for (const sim of [a, b]) {
      const c = begin(sim, 1);
      expect(sim.dispatch({ type: 'digBrush', civic: c.id, piece: 1 }, 1).ok).toBe(true);
      expect(sim.dispatch({ type: 'digBrush', civic: c.id, piece: 1 }, 2).ok).toBe(false);
      hours(sim, 24);
    }
    expect(a.hash()).toBe(b.hash());
    expect(checksum(a)).toBe(checksum(b));
  });
});

describe('saved', () => {
  it('in every state, it plays on to the same city', () => {
    const sim = open(200_000);
    const c = begin(sim);
    for (let step = 0; step < 12; step++) {
      const again = Sim.fromSave(packed(sim));
      expect(again.hash()).toBe(sim.hash());
      again.advance(7 * TICKS_PER_HOUR);
      hours(sim, 7);
      expect(again.hash()).toBe(sim.hash());
      if (dugOut(pit(sim).dig)) must(sim, { type: 'digOn', civic: c.id });
    }
  }, 60_000);

  it('older saves come up a version with nothing changed', () => {
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(36);
    const state = { x: 1 };
    expect(migrations[35]!(state)).toBe(state);
    const sim = open();
    const old = Sim.fromSave({ ...packed(sim), version: 35 });
    expect(old.hash()).toBe(sim.hash());
  });

  it('an old city with a house that burned for ever comes up too, and is put right on the way', () => {
    // (As an undo left it: alight, and on no list. `Sim.fromSave` sees to it, whatever version it comes from.)
    const save = decodeSave(new Uint8Array(readFileSync('Saves/legacy/v34-coast.citybloom')));
    expect(save.version).toBe(34);
    const old = Sim.fromSave(save);
    const home = [...old.state.buildings.values()].find((b) => b.state === BState.Active && b.pop > 0)!;
    home.fire = 1;
    old.state.burning = [];
    for (const version of [34, 35, SAVE_VERSION]) {
      const sim = Sim.fromSave({ ...packed(old), version });
      expect(sim.state.version).toBe(SAVE_VERSION);
      expect(sim.state.burning, `from ${version}`).toEqual([home.id]);
      sim.advance(2 * TICKS_PER_MONTH);
      const after = sim.state.buildings.get(home.id);
      expect(!!after && after.fire > 0 && after.state === BState.Active).toBe(false);
      checkInvariants(sim);
      // And once it is one of today's, a dig is begun in it like in any other.
      sim.testMode = true;
      const at = digSpot(sim);
      if (at) begin(sim);
      expect(Sim.fromSave(packed(sim)).hash()).toBe(sim.hash());
    }
  }, 60_000);

  it('tampered with, it is a pit in a state there is, and the only one', () => {
    const base = open();
    const c = begin(base);
    const tries: [unknown, object][] = [
      [undefined, { state: 1, free: 0 }],
      [
        { find: 'gold', state: 3, free: 1 },
        { state: 3, free: 1 },
      ],
      [
        { find: findOf('clonk'), state: 9, free: -4, next: 1e12 },
        { state: 1, free: 0 },
      ],
      [
        { find: findOf('clonk'), state: 2, free: 2 ** 30 + 5, next: 'soon' },
        { state: 2, free: 5 },
      ],
      [
        { find: findOf('clonk'), state: 5, free: 3 },
        { state: 5, free: 0 },
      ],
    ];
    for (const [dig, want] of tries) {
      const sim = Sim.fromSave(packed(base));
      const p = pit(sim);
      if (dig) p.dig = dig as Dig;
      else delete (p as Civic).dig;
      const back = Sim.fromSave(packed(sim));
      expect(pit(back).dig).toMatchObject({ find: findOf('clonk'), ...want });
      checkInvariants(back);
      hours(back, 30);
      checkInvariants(back);
    }
    const sim = Sim.fromSave(packed(base));
    const twin = { ...sim.state.civics.get(c.id)!, id: sim.state.nextId++, x: c.x + 200 };
    sim.state.civics.set(twin.id, twin);
    const park = [...sim.state.civics.values()].find((o) => !o.dig);
    if (park) park.dig = { find: 'gnomes', state: 1, free: 0 };
    const back = Sim.fromSave(packed(sim));
    expect([...back.state.civics.values()].filter((o) => o.dig).map((o) => o.id)).toEqual([c.id]);
  });
});
