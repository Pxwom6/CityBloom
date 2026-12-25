/**
 * Undo after the city, or a friend, has moved on: what an edit takes away must not be leant on, and what it brings
 * back must have something to stand on. Otherwise it is refused, and says why.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { ClientWorld } from '../src/client/world';
import { CIVIC } from '../src/data/civic';
import type { Command } from '../src/sim/commands';
import { pointRectDistance } from '../src/sim/geom';
import { checkInvariants } from '../src/sim/invariants';
import type { SaveFile } from '../src/sim/save';
import { Sim } from '../src/sim/sim';
import { TICKS_PER_MONTH } from '../src/sim/time';
import { spawnVehicle } from '../src/sim/systems/vehicles';
import { civicRect } from '../src/sim/world/civic';
import { footprint } from '../src/sim/world/buildings';
import {
  buildTown,
  connectPoint,
  newSim,
  overlappingValidCells,
  placeAlong,
  road,
  roadsidePose,
  serveTown,
} from './helpers';

const segAt = (sim: Sim, p: { x: number; z: number }) => sim.net.nearestSegment(p, 3)!.seg;
const clear = (id: number): Command => ({ type: 'bulldoze', target: { kind: 'segment', id } });
/** The city goes on, drawn and played. */
const goesOn = (sim: Sim) => {
  checkInvariants(sim);
  sim.collectFrame();
  sim.advance(300);
  sim.transitData();
  checkInvariants(sim);
};

describe('two players’ undos in a shared city', () => {
  /** An avenue in a city two are playing, each with a history of their own. */
  const shared = () => {
    const sim = newSim({ sandbox: true });
    sim.testMode = true;
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    const c = connectPoint(sim);
    const at = (dx: number, dz: number) => ({ x: c.x + dx, z: c.z + dz });
    road(sim, [at(0, 0), at(400, 0)], 'avenue');
    return { sim, at };
  };
  const play = (sim: Sim) => {
    sim.setHistoryState([]);
    sim.shared = true;
  };

  it('a road a friend has carried on stays', () => {
    const { sim, at } = shared();
    play(sim);
    const street = (a: { x: number; z: number }, b: { x: number; z: number }): Command => ({
      type: 'buildRoad',
      road: 'street',
      points: [a, b],
    });
    expect(sim.dispatch(street(at(150, 0), at(150, 120)), 1).ok).toBe(true);
    expect(sim.dispatch(street(at(150, 120), at(150, 260)), 2).ok).toBe(true);
    expect(sim.dispatch({ type: 'undo' }, 1)).toMatchObject({
      ok: false,
      reason: "Can't undo the road: the roads there have changed since",
    });
    goesOn(sim);
    // The friend takes theirs back, and then it goes.
    expect(sim.dispatch({ type: 'undo' }, 2).ok).toBe(true);
    expect(sim.dispatch({ type: 'undo' }, 1).ok).toBe(true);
    goesOn(sim);
  });

  it('a road doesn’t come back to a corner a friend has cleared', () => {
    const { sim, at } = shared();
    road(sim, [at(150, 0), at(150, 120)]);
    road(sim, [at(150, 120), at(150, 260)]);
    play(sim);
    expect(sim.dispatch(clear(segAt(sim, at(150, 60))), 1).ok).toBe(true);
    expect(sim.dispatch(clear(segAt(sim, at(150, 200))), 2).ok).toBe(true);
    expect(sim.dispatch({ type: 'undo' }, 1)).toMatchObject({ ok: false });
    goesOn(sim);
    expect(sim.dispatch({ type: 'undo' }, 2).ok).toBe(true);
    expect(sim.dispatch({ type: 'undo' }, 1).ok).toBe(true);
    goesOn(sim);
  });

  it('a bus stop doesn’t come back to a street a friend has cleared', () => {
    const { sim, at } = shared();
    road(sim, [at(150, 0), at(150, 260)]);
    road(sim, [at(300, 0), at(300, 260)]);
    placeAlong(sim, 'busdepot', segAt(sim, at(300, 130)));
    for (const [x, z] of [
      [150, 200],
      [250, 0],
      [300, 200],
    ] as const)
      expect(sim.dispatch({ type: 'placeStop', ...at(x, z) }).ok).toBe(true);
    play(sim);
    const seg = segAt(sim, at(150, 200));
    const stop = [...sim.state.transit.stops.values()].find((s) => s.seg === seg)!;
    expect(sim.dispatch({ type: 'bulldoze', target: { kind: 'stop', id: stop.id } }, 1).ok).toBe(true);
    expect(sim.dispatch(clear(seg), 2).ok).toBe(true);
    expect(sim.dispatch({ type: 'undo' }, 1)).toMatchObject({ ok: false });
    goesOn(sim);
  });
});

describe('what a friend has built since', () => {
  const taken = { ok: false, reason: expect.stringMatching(/: something else has been built there since$/) };
  /** An avenue two are playing beside, with a street of player 1's across it. */
  const town = () => {
    const sim = newSim({ sandbox: true });
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    const c = connectPoint(sim);
    const at = (dx: number, dz: number) => ({ x: c.x + dx, z: c.z + dz });
    road(sim, [at(0, 0), at(400, 0)], 'avenue');
    sim.setHistoryState([]);
    sim.shared = true;
    const street = (by: number, a: [number, number], b: [number, number]) => {
      const r = sim.dispatch({ type: 'buildRoad', road: 'street', points: [at(...a), at(...b)] }, by);
      expect(r.ok, r.ok ? '' : r.reason).toBe(true);
    };
    street(1, [150, 0], [150, 170]);
    const seg = () => segAt(sim, at(150, 100));
    const undo = (by: number) => sim.dispatch({ type: 'undo' }, by);
    return { sim, at, street, seg, undo };
  };
  /** That building beside a road, wherever there is room from `from` on. */
  const beside = (sim: Sim, def: string, seg: number, by: number, from = 20, sides: (1 | -1)[] = [1, -1]) => {
    const { length } = sim.net.curve(seg);
    for (let s = from; s < length - 10; s += 4)
      for (const side of sides) {
        const pose = roadsidePose(sim, seg, s, side, CIVIC.get(def)!.d);
        const r = sim.dispatch({ type: 'placeBuilding', def, ...pose }, by);
        if (r.ok) return r.created![0]!;
      }
    throw new Error(`no room for ${def}`);
  };

  it('is not crossed, or covered, by a street brought back', () => {
    for (const [a, b] of [
      [
        [80, 90],
        [230, 90],
      ],
      // The very same street drawn again, and one beside it whose lots are where the old one's were.
      [
        [150, 0],
        [150, 170],
      ],
      [
        [185, 0],
        [185, 170],
      ],
    ] as [number, number][][]) {
      const { sim, street, seg, undo } = town();
      expect(sim.dispatch(clear(seg()), 1).ok).toBe(true);
      street(2, a!, b!);
      expect(undo(1), `${a} to ${b}`).toMatchObject(taken);
      expect(overlappingValidCells(sim)).toBe(0);
      goesOn(sim);
      // The friend's gone again, back it comes.
      expect(undo(2).ok).toBe(true);
      expect(undo(1)).toMatchObject({ ok: true });
      expect(overlappingValidCells(sim)).toBe(0);
      goesOn(sim);
    }
  });

  it('is no reason to refuse where it is out of the way', () => {
    const { sim, at, street, seg, undo } = town();
    expect(sim.dispatch(clear(seg()), 1).ok).toBe(true);
    street(2, [240, 60], [240, 230]);
    beside(sim, 'primary', segAt(sim, at(240, 100)), 2, 60, [1]);
    const r = undo(1);
    expect(r.ok, r.ok ? '' : r.reason).toBe(true);
    expect(overlappingValidCells(sim)).toBe(0);
    goesOn(sim);
  });

  it('keeps an avenue made narrower from being widened into it, and a street’s lots from under it', () => {
    const one = town();
    const wide = segAt(one.sim, one.at(300, 0));
    expect(one.sim.dispatch({ type: 'upgradeRoad', seg: wide, road: 'dirt' }, 1).ok).toBe(true);
    const school = beside(one.sim, 'primary', wide, 2);
    expect(one.undo(1)).toMatchObject(taken);
    expect(one.sim.net.segment(wide).type).toBe('dirt');
    goesOn(one.sim);

    // One moved there is as much in the way as a new one.
    const pose = roadsidePose(one.sim, wide, 120, 1, CIVIC.get('primary')!.d);
    one.sim.historyOf(1).undo.at(-1)!.since = one.sim.state.nextId;
    expect(one.sim.dispatch({ type: 'moveBuilding', id: school, ...pose }, 2).ok).toBe(true);
    expect(one.undo(1)).toMatchObject(taken);

    // On the ground the street's lots had, though not on the street itself.
    const two = town();
    expect(two.sim.dispatch(clear(two.seg()), 1).ok).toBe(true);
    const site = beside(two.sim, 'primary', segAt(two.sim, two.at(300, 0)), 2, 24, [-1]);
    const { x } = two.sim.state.civics.get(site)!;
    expect(Math.abs(x - two.at(150, 0).x)).toBeLessThan(60);
    expect(two.undo(1)).toMatchObject(taken);
    goesOn(two.sim);
  });

  it('may be a street carried on from the junction the road made', () => {
    // (The undo threw, on every machine: the corner under the friend's street had gone from the picture of the ground.)
    const { sim, street, undo } = town();
    street(2, [150, 0], [150, -120]);
    const before = JSON.stringify(sim.net.st, (_k, v: unknown) => (v instanceof Map ? [...v] : v));
    expect(undo(1)).toMatchObject(taken);
    expect(JSON.stringify(sim.net.st, (_k, v: unknown) => (v instanceof Map ? [...v] : v))).toBe(before);
    goesOn(sim);
    // Once the friend's is gone, so may this one.
    expect(undo(2)).toMatchObject({ ok: true });
    expect(undo(1)).toMatchObject({ ok: true });
    goesOn(sim);
  });

  it('may have been there before, and be back by an undo of their own, or be a road made wider', () => {
    // Both clear a street, where the second crossed the first one's: the two came back with no junction.
    const one = town();
    expect(one.sim.dispatch(clear(one.seg()), 1).ok).toBe(true);
    one.street(2, [80, 90], [230, 90]);
    expect(one.sim.dispatch(clear(segAt(one.sim, one.at(200, 90))), 2).ok).toBe(true);
    expect(one.undo(1)).toMatchObject({ ok: true });
    expect(one.undo(2)).toMatchObject(taken);
    expect(overlappingValidCells(one.sim)).toBe(0);
    goesOn(one.sim);

    // A school beside an avenue made narrower and wide again.
    const two = town();
    const wide = segAt(two.sim, two.at(300, 0));
    expect(two.sim.dispatch({ type: 'upgradeRoad', seg: wide, road: 'dirt' }, 1).ok).toBe(true);
    beside(two.sim, 'primary', wide, 2);
    expect(two.undo(2)).toMatchObject({ ok: true });
    expect(two.undo(1)).toMatchObject({ ok: true });
    expect(two.sim.dispatch({ type: 'redo' }, 2)).toMatchObject(taken);
    goesOn(two.sim);

    // And one cleared beside a street that is a boulevard by now.
    const three = town();
    const school = beside(three.sim, 'primary', three.seg(), 1, 60);
    expect(three.sim.dispatch({ type: 'bulldoze', target: { kind: 'civic', id: school } }, 1).ok).toBe(true);
    const wider = three.sim.dispatch({ type: 'upgradeRoad', seg: three.seg(), road: 'boulevard' }, 2);
    expect(wider.ok, wider.ok ? '' : wider.reason).toBe(true);
    expect(three.undo(1)).toMatchObject(taken);
    goesOn(three.sim);
  });

  it('may be the one there can be of its kind', () => {
    const { sim, at, seg, undo } = town();
    const tower = beside(sim, 'clocktower', seg(), 1);
    expect(sim.dispatch({ type: 'bulldoze', target: { kind: 'civic', id: tower } }, 1).ok).toBe(true);
    const theirs = beside(sim, 'clocktower', segAt(sim, at(300, 0)), 2);
    expect(undo(1)).toMatchObject({
      ok: false,
      reason: "Can't undo the bulldozing: the city has another clock tower now",
    });
    expect(sim.dispatch({ type: 'bulldoze', target: { kind: 'civic', id: theirs } }, 2).ok).toBe(true);
    expect(undo(1)).toMatchObject({ ok: true });
    goesOn(sim);
  });
});

describe('a page that catches up', () => {
  it('keeps the corners of a street drawn after one was undone, which have the same numbers', () => {
    const sim = newSim({ sandbox: true });
    const c = connectPoint(sim);
    const at = (dx: number, dz: number) => ({ x: c.x + dx, z: c.z + dz });
    road(sim, [at(0, 0), at(300, 0)]);
    road(sim, [at(100, -90), at(100, 90)]);
    const page = new ClientWorld(sim.snapshot());
    sim.collectFrame();
    // A friend's line is quiet over both, and the park beside them.
    expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
    road(sim, [at(180, -90), at(180, 90)]);
    placeAlong(sim, 'park_small', segAt(sim, at(180, 60)));
    const frame = sim.collectFrame();
    expect(frame.net!.removedNodes.some((id) => frame.net!.nodes.some((n) => n.id === id))).toBe(true);
    page.applyFrame(frame);
    const fresh = new ClientWorld(sim.snapshot());
    const sorted = <T>(m: Map<number, T>) => [...m].sort((a, b) => a[0] - b[0]);
    expect(sorted(page.netState.nodes)).toEqual(sorted(fresh.netState.nodes));
    expect(sorted(page.net.adj)).toEqual(sorted(fresh.net.adj));
    expect([...page.civics.keys()]).toEqual([...fresh.civics.keys()]);
    for (const n of page.netState.nodes.keys()) expect(page.junctionKind(n)).toBe(fresh.junctionKind(n));
    expect(page.roadIslands().list).toEqual(fresh.roadIslands().list);
  });
});

describe('money spent since', () => {
  it('keeps a redo from building what the city can no longer pay for, until it can', () => {
    const sim = newSim();
    const c = connectPoint(sim);
    road(sim, [c, { x: c.x + 300, z: c.z }], 'avenue');
    const built = placeAlong(sim, 'clinic', segAt(sim, { x: c.x + 150, z: c.z }));
    const price = CIVIC.get('clinic')!.cost;
    expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
    // The money goes on something else in the meantime.
    const had = sim.state.treasury;
    sim.state.treasury = price - 1_000;
    const no = { ok: false, reason: "Can't redo the clinic: not enough money" };
    expect(sim.preview({ type: 'redo' })).toMatchObject(no);
    expect(sim.dispatch({ type: 'redo' })).toMatchObject(no);
    expect(sim.state.treasury).toBe(price - 1_000);
    sim.state.treasury = had;
    expect(sim.dispatch({ type: 'redo' }).ok).toBe(true);
    expect(sim.state.civics.has(built)).toBe(true);
    // An undo that takes back a refund always may: the mistake can be put right in a city in debt.
    expect(sim.dispatch({ type: 'bulldoze', target: { kind: 'civic', id: built } }).ok).toBe(true);
    sim.state.treasury = -500;
    expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
    expect(sim.state.civics.has(built)).toBe(true);
  });
});

describe('homes that have grown since', () => {
  let grown: SaveFile;
  beforeAll(() => {
    const sim = newSim({ sandbox: true });
    buildTown(sim);
    serveTown(sim);
    sim.advance(TICKS_PER_MONTH * 2);
    grown = sim.save('Grown', true) as SaveFile;
  }, 120_000);
  const town = () => {
    const sim = Sim.fromSave(JSON.parse(JSON.stringify(grown)) as SaveFile);
    sim.testMode = true;
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    return sim;
  };
  /** The street with the most homes along it. */
  const busiest = (sim: Sim) => {
    const homes = (id: number) => {
      const s = sim.state.net.segments.get(id)!;
      return new Set([s.left, s.right].flatMap((b) => [...(sim.state.net.blocks.get(b)?.bld ?? [])])).size;
    };
    return [...sim.state.net.segments.values()]
      .filter((s) => s.type === 'street')
      .sort((a, b) => homes(b.id) - homes(a.id) || a.id - b.id)[0]!.id;
  };

  it('keep a road from changing back to a width that would put it through them', () => {
    const sim = town();
    const seg = busiest(sim);
    const lots = sim.net.segment(seg);
    // Cleared of homes and made a boulevard: new ones grow along the wide road.
    for (const b of [lots.left, lots.right])
      for (const id of new Set(sim.state.net.blocks.get(b)?.bld ?? []))
        if (id) sim.dispatch({ type: 'bulldoze', target: { kind: 'building', id } });
    expect(sim.dispatch({ type: 'upgradeRoad', seg, road: 'boulevard' }).ok).toBe(true);
    // At once it goes back as ever.
    expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
    expect(sim.dispatch({ type: 'redo' }).ok).toBe(true);
    sim.advance(TICKS_PER_MONTH);
    const homes = [lots.left, lots.right].flatMap((b) => [...(sim.state.net.blocks.get(b)?.bld ?? [])]);
    expect(homes.some((x) => x)).toBe(true);
    expect(sim.dispatch({ type: 'undo' })).toMatchObject({
      ok: false,
      reason: expect.stringMatching(/^Can't undo the road change: buildings have grown/),
    });
    expect(sim.net.segment(seg).type).toBe('boulevard');
  });

  it('keep a cleared school from coming back on top of them', () => {
    const sim = town();
    const school = [...sim.state.civics.values()].find((c) => c.def === 'primary')!;
    const site = civicRect(school);
    expect(sim.dispatch({ type: 'bulldoze', target: { kind: 'civic', id: school.id } }).ok).toBe(true);
    const area = { kind: 'brush' as const, points: [{ x: school.x, z: school.z }], radius: 40 };
    expect(sim.dispatch({ type: 'zone', zone: 'R', area }).ok).toBe(true);
    const onSite = () =>
      [...sim.state.buildings.values()].filter((b) => pointRectDistance({ x: b.x, z: b.z }, site) < 1);
    for (let i = 0; i < 16 && !onSite().length; i++) sim.advance(TICKS_PER_MONTH / 2);
    expect(onSite().length).toBeGreaterThan(0);
    // The zoning goes (from under no home), the clearing stays done.
    expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
    const u = sim.dispatch({ type: 'undo' });
    expect(u).toMatchObject({ ok: false, reason: expect.stringMatching(/buildings have grown/) });
    expect([...sim.state.civics.values()].some((c) => c.id === school.id)).toBe(false);
    for (const b of onSite()) expect(pointRectDistance({ x: b.x, z: b.z }, footprint(b))).toBe(0);
    checkInvariants(sim);
  });
});

describe('engines on the road', () => {
  it('are counted as they are when a station’s move is done again after one has come home', () => {
    const sim = newSim({ sandbox: true });
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    const c = connectPoint(sim);
    const at = (dx: number, dz: number) => ({ x: c.x + dx, z: c.z + dz });
    const main = road(sim, [at(0, 0), at(700, 0)]).created![0]!;
    const apart = road(sim, [at(100, 300), at(400, 300)]).created![0]!;
    const station = placeAlong(sim, 'firestation', main);
    const engines = () => [...sim.state.vehicles.values()].filter((v) => v.home === station);
    for (const s of [500, 650])
      spawnVehicle(sim, 'fire', station, 0, [{ seg: main, s0: s, s1: 0 }]).phase = 'back';
    const out = () => sim.state.civics.get(station)!.out;
    expect(out()).toBe(2);
    // Moved to a road joined to nothing, neither can get home.
    const { d } = CIVIC.get('firestation')!;
    const pose = roadsidePose(sim, apart, 100, 1, d);
    expect(sim.dispatch({ type: 'moveBuilding', id: station, ...pose })).toMatchObject({ ok: true });
    expect([out(), engines().length]).toEqual([0, 0]);
    expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
    expect([out(), engines().length]).toEqual([2, 2]);
    for (let t = 0; t < 600 && engines().length > 1; t++) sim.step();
    expect([out(), engines().length]).toEqual([1, 1]);
    expect(sim.dispatch({ type: 'redo' }).ok).toBe(true);
    expect([out(), engines().length]).toEqual([0, 0]);
    // And back again, with the one that was still out and not the one that was home.
    expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
    expect([out(), engines().length]).toEqual([1, 1]);
  });
});

describe('one stroke that changes a thing and then takes it away', () => {
  /** An avenue with a street across it, both tracked, and a tram stop a few metres from where they cross. */
  const tracks = () => {
    const sim = newSim({ sandbox: true });
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    const c = connectPoint(sim);
    road(sim, [c, { x: c.x + 300, z: c.z }], 'avenue');
    road(sim, [
      { x: c.x + 150, z: c.z - 100 },
      { x: c.x + 150, z: c.z + 100 },
    ]);
    const segs = [...sim.state.net.segments.values()]
      .filter((s) => s.type === 'avenue' || s.type === 'street')
      .map((s) => s.id);
    const lay = (seg: number, on: boolean, stroke: number) =>
      expect(sim.dispatch({ type: 'setTram', seg, on, stroke }).ok).toBe(true);
    for (const seg of segs) lay(seg, true, 1);
    return { sim, segs, lay, stop: { x: c.x + 140, z: c.z } };
  };

  it('is undone as one: tram track taken up over a crossing with a stop beside it', () => {
    const { sim, segs, lay, stop } = tracks();
    expect(sim.dispatch({ type: 'placeStop', ...stop, tram: true }).ok).toBe(true);
    const before = sim.hash();
    // The stop goes to the next piece of track as each is taken up, and then there is none.
    const seg = [...sim.state.transit.stops.values()][0]!.seg;
    for (const s of [seg, ...segs.filter((x) => x !== seg)]) lay(s, false, 2);
    expect(sim.state.transit.stops.size).toBe(0);
    const after = sim.hash();
    expect(sim.dispatch({ type: 'undo' })).toMatchObject({ ok: true });
    expect(sim.hash()).toBe(before);
    expect(sim.dispatch({ type: 'redo' })).toMatchObject({ ok: true });
    expect(sim.hash()).toBe(after);
    checkInvariants(sim);
  });
});

describe('zoning undone after a home has grown on it', () => {
  it('can be done again at once, the home keeping its lot all along', () => {
    const sim = newSim({ sandbox: true });
    buildTown(sim, { zone: false });
    serveTown(sim);
    sim.advance(600);
    const c = connectPoint(sim);
    const points = [
      { x: c.x + 20, z: c.z - 100 },
      { x: c.x + 470, z: c.z - 100 },
    ];
    expect(sim.dispatch({ type: 'zone', zone: 'R', area: { kind: 'brush', points, radius: 60 } }).ok).toBe(
      true,
    );
    const zoned = () =>
      [...sim.state.net.blocks.values()].reduce((n, b) => n + b.zone.reduce((m, z) => m + (z ? 1 : 0), 0), 0);
    const all = zoned();
    for (let k = 0; k < 600 && !sim.state.buildings.size; k++) sim.step();
    expect(sim.state.buildings.size).toBeGreaterThan(0);
    expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
    const under = zoned();
    expect(under).toBeGreaterThan(0);
    expect(under).toBeLessThan(all);
    expect(sim.dispatch({ type: 'redo' })).toMatchObject({ ok: true });
    expect(zoned()).toBe(all);
    expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
    expect(zoned()).toBe(under);
    checkInvariants(sim);
  });
});

describe('the weather on a road', () => {
  it('doesn’t keep it from being undone: laid in snow, undone once it has melted, and the other way about', () => {
    for (const [then, now] of [
      [0.6, undefined],
      [undefined, 0.4],
    ]) {
      const sim = newSim({ sandbox: true });
      const c = connectPoint(sim);
      road(sim, [c, { x: c.x + 300, z: c.z }], 'avenue');
      const snow = (depth: number | undefined) => {
        for (const s of sim.state.net.segments.values())
          if (depth === undefined) delete s.snow;
          else s.snow = depth;
      };
      snow(then);
      const built = road(sim, [
        { x: c.x + 150, z: c.z },
        { x: c.x + 150, z: c.z + 160 },
      ]).created!;
      snow(now);
      expect(sim.dispatch({ type: 'undo' })).toMatchObject({ ok: true });
      for (const id of built) expect(sim.state.net.segments.has(id)).toBe(false);
      snow(then);
      expect(sim.dispatch({ type: 'redo' })).toMatchObject({ ok: true });
      checkInvariants(sim);
    }
  });
});

describe('a road narrowed', () => {
  it('keeps the civic buildings along it on it', () => {
    for (const wide of ['avenue', 'boulevard'] as const) {
      const sim = newSim({ sandbox: true });
      sim.testMode = true;
      sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
      const c = connectPoint(sim);
      const seg = road(sim, [c, { x: c.x + 380, z: c.z }], wide).created![0]!;
      const ids = ['primary', 'firestation', 'wind', 'clinic'].map((def) => placeAlong(sim, def, seg));
      for (const to of ['street', 'dirt'] as const) {
        expect(sim.dispatch({ type: 'upgradeRoad', seg, road: to }).ok).toBe(true);
        for (const id of ids) {
          const b = sim.state.civics.get(id)!;
          expect(b.access?.seg, `${b.def} beside a ${wide} made a ${to}`).toBe(seg);
        }
      }
      // A new one still goes up at the kerb, no further off.
      sim.advance(200);
      const kept = Sim.fromSave(JSON.parse(JSON.stringify(sim.save('n', true))) as SaveFile);
      for (const id of ids) expect(kept.state.civics.get(id)!.access?.seg).toBe(seg);
    }
  });
});
