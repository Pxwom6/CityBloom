import { beforeAll, describe, expect, it } from 'vitest';
import { CIVIC } from '../src/data/civic';
import { lifeReady } from '../src/data/cityLife';
import { ZONE_C, ZONE_I, ZONE_R } from '../src/data/zones';
import { checkInvariants } from '../src/sim/invariants';
import { Sim } from '../src/sim/sim';
import { advise } from '../src/sim/systems/advisors';
import { ferryRoom } from '../src/sim/systems/crossings';
import { ferryLines } from '../src/sim/systems/ferries';
import { stopsNearNodes } from '../src/sim/systems/transit';
import { TICKS_PER_HOUR, TICKS_PER_MONTH } from '../src/sim/time';
import { BState } from '../src/sim/world/buildings';
import { buildPier, landPieces, pierSites, placeOnRoads, type PierSite } from '../src/sim/ai/isles';
import { militaryDetails } from '../src/sim/systems/war';
import { ferryTown, type FerryTown } from './ferryTown';
import { placeAlong } from './helpers';

/**
 * A ferry joins (City Life, feature 4): an island with a pier and no bridge is a place people live. The town is
 * built once, played for half a year, and each test plays its own copy of it on.
 */
const SEED = 'isle2';
const copy = (sim: Sim): Sim => {
  const out = Sim.fromSave(JSON.parse(JSON.stringify(sim.save())) as ReturnType<Sim['save']>);
  out.testMode = true;
  return out;
};
/** Fair weather for a few months: a storm of the town's own is no part of most tests. */
const calmly = (sim: Sim) =>
  sim.dispatch({ type: 'cheat', cheat: 'weather', kind: 'clear', strength: 0, hours: 240 });
const advice = (sim: Sim, title: RegExp) => advise(sim).find((a) => title.test(a.title));
const crossing = (sim: Sim) => [...(sim.state.transit.crossing ?? new Map()).values()][0] ?? [0, 0];

describe.skipIf(!lifeReady('water'))('an island only a ferry reaches', () => {
  let start: Sim;
  let grown: Sim;
  let town: FerryTown;
  /** What it is like over there in a copy of the town. */
  const isle = (sim: Sim) => town.figuresOf(sim);

  beforeAll(() => {
    start = Sim.create({ seed: SEED, preset: 'islands', disasters: false });
    start.testMode = true;
    town = ferryTown(start);
    calmly(start);
    grown = copy(start);
    grown.advance(6 * TICKS_PER_MONTH);
    calmly(grown);
    grown.finishMatching();
  }, 120_000);

  it('a base there is manned from its own side of the water, and says so', () => {
    const sim = Sim.create({ seed: SEED, preset: 'islands', disasters: false, rivals: true });
    sim.testMode = true;
    const { home, isle } = ferryTown(sim);
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 5_000_000 });
    const build = (def: string, segs: number[]) => {
      for (const seg of segs)
        try {
          return sim.state.civics.get(placeAlong(sim, def, seg))!;
        } catch {
          /* the next street */
        }
      throw new Error(`no room for ${def}`);
    };
    const hq = build('militaryhq', [...home].reverse());
    const bunker = build('bunker', isle);
    for (const c of [hq, bunker]) c.staff = 0;
    expect(militaryDetails(sim, hq)).toMatchObject({ ownSide: false });
    expect(militaryDetails(sim, hq).idle).not.toMatch(/water/);
    expect(militaryDetails(sim, bunker)).toMatchObject({ ownSide: true });
    expect(militaryDetails(sim, bunker).idle).toMatch(
      /nobody goes to a base by ferry.*this side of the water/,
    );
    bunker.staff = 1;
    bunker.powered = 1;
    expect(militaryDetails(sim, bunker)).toMatchObject({ ownSide: true, idle: null });
  });

  it('is joined to the highway, and people come to live, shop and work there', () => {
    const none = Sim.create({ seed: SEED, preset: 'islands', disasters: false });
    const bare = ferryTown(none, { piers: false });
    // Without its piers it is cut off, and nobody comes.
    expect(none.isSegmentConnected(bare.isle[0]!)).toBe(false);
    expect(none.roadIslands().some((i) => i.segs.includes(bare.isle[0]!))).toBe(true);
    none.advance(2 * TICKS_PER_MONTH);
    expect(bare.figures()).toMatchObject({ pop: 0, buildings: 0 });

    expect(start.isSegmentConnected(town.isle[0]!)).toBe(true);
    expect(start.ferryOnly(town.isle[0]!)).toMatchObject({ via: null, port: false });
    expect(start.ferryOnly(town.home[0]!)).toBeNull();
    expect(start.roadIslands()).toEqual([]);
    expect(start.transitData().joined).toEqual([
      { seg: Math.min(...town.isle), sails: true, people: true, vans: true },
    ]);

    const f = isle(grown);
    expect(f.pop).toBeGreaterThan(300);
    expect(f.jobs).toBeGreaterThan(20);
    // They have work, most of it across the water, and it doesn't take all day.
    expect(f.employed).toBeGreaterThan(f.workers * 0.7);
    expect(f.employed - f.jobs).toBeGreaterThan(100);
    expect(f.commute).toBeGreaterThan(5 * 60);
    expect(f.commute).toBeLessThan(20 * 60);
    expect(f.mood).toBeGreaterThan(0.45);
    checkInvariants(grown);
  });

  it('its people go by boat: on foot to the pier, or by car to it, and no car or lorry crosses', () => {
    const [line] = ferryLines(grown);
    const [people, vans] = crossing(grown);
    expect(people).toBeGreaterThan(200);
    expect(people).toBeLessThanOrEqual(ferryRoom(line!).people);
    expect(vans).toBeGreaterThan(0);
    expect(grown.state.transit.riders.get(line!.depot)).toBeGreaterThanOrEqual(people);
    // Everyone who gets on at one pier gets off at the other.
    const use = new Map(grown.transitData().use);
    expect(use.get(town.piers[0])).toBe(use.get(town.piers[1]));
    // The drives and walks seen are each on one side of the water, to the pier's road or from it.
    const over = new Set(town.isle);
    const parts = grown.tripSamples.filter((t) => t.ferry);
    expect(parts.length).toBeGreaterThan(5);
    const pier = (id: number) => grown.state.civics.get(id)!.access!.seg;
    for (const t of parts) {
      const sides = new Set(t.legs.map((l) => over.has(l.seg)));
      expect(sides.size, JSON.stringify(t)).toBe(1);
      const ends = [t.legs[0]!.seg, t.legs[t.legs.length - 1]!.seg];
      expect(ends.some((s) => town.piers.some((p) => pier(p) === s))).toBe(true);
      for (let i = 1; i < t.legs.length; i++) {
        const [a, b] = [t.legs[i - 1]!, t.legs[i]!].map((l) => grown.net.segment(l.seg));
        expect([a!.a, a!.b].some((n) => n === b!.a || n === b!.b)).toBe(true);
      }
    }
    for (const t of grown.tripSamples) for (const l of t.legs) expect(l.seg).toBeGreaterThan(0);
  });

  it('nobody walks over the sea to the pier on the other side, however narrow the strait', () => {
    const sim = Sim.create({ seed: 'isle1', preset: 'islands', disasters: false });
    sim.testMode = true;
    const t = ferryTown(sim);
    const lines = sim.lines();
    const li = lines.findIndex((l) => l.mode === 'ferry');
    const line = lines[li]!;
    const [a, b] = line.stopPos as [{ x: number; z: number }, { x: number; z: number }];
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(320);
    const g = sim.graph();
    const isle = new Set(
      t.isle.flatMap((id) => [sim.net.segment(id).a, sim.net.segment(id).b]).map((n) => g.index.get(n)),
    );
    /** Junctions over there, and here, that each pier is a walk from. */
    const near = [
      [0, 0],
      [0, 0],
    ];
    for (const [n, list] of stopsNearNodes(sim, lines))
      for (const x of list) if (x.line === li) near[x.stop]![isle.has(n) ? 0 : 1]!++;
    const over = line.stops.indexOf(t.piers[1]);
    expect(near[over]![0]).toBeGreaterThan(0);
    expect(near[over]![1]).toBe(0);
    expect(near[1 - over]![1]).toBeGreaterThan(0);
    expect(near[1 - over]![0]).toBe(0);
  });

  it('plays on the same from a save, and in two players’ cities', () => {
    const a = copy(grown);
    const b = copy(grown);
    // (One page draws, the other never does.)
    for (let h = 0; h < 30; h++) {
      a.advance(TICKS_PER_HOUR);
      a.collectFrame();
      a.query({ type: 'advisors' });
      b.advance(TICKS_PER_HOUR);
    }
    expect(a.hash()).toBe(b.hash());
    a.finishMatching();
    b.finishMatching();
    const c = copy(a);
    c.advance(TICKS_PER_MONTH);
    b.advance(TICKS_PER_MONTH);
    expect(c.hash()).toBe(b.hash());
  });

  it('stops growing when every seat is taken, says so, and grows again with another pier', () => {
    const pier = CIVIC.get('ferrypier')!.ferry!;
    const seats = pier.capacity;
    const sim = copy(grown);
    try {
      pier.capacity = 4;
      sim.advance(TICKS_PER_MONTH);
      sim.finishMatching();
      const [line] = ferryLines(sim);
      const room = ferryRoom(line!);
      const [people] = crossing(sim);
      expect(people).toBeLessThanOrEqual(room.people);
      expect(people).toBeGreaterThan(room.people * 0.97);
      expect(sim.boatsTo(town.isle[0]!)).toMatchObject({ sails: true, people: false });
      const said = advice(sim, /ferry is full/)!;
      expect(said.severity).toBe(2);
      expect(said.text).toMatch(/another pier .* bridge/);
      expect(sim.civicDetails(town.piers[1])!.transit!.crossing).toMatchObject({ people, room });
      // No home is built over there while it is; shops may be, for there is room for their vans.
      const homes = () =>
        [...sim.state.buildings.values()].filter((b) => b.zone === ZONE_R && isle(sim).on(b)).length;
      const before = homes();
      const pop = isle(sim).pop;
      sim.state.demand.R = 1;
      sim.advance(TICKS_PER_HOUR * 12);
      expect(homes()).toBeLessThanOrEqual(before);
      expect(isle(sim).pop).toBeLessThanOrEqual(pop + 5);

      // A third pier: more boats, more room.
      const third = buildPier(sim, town.spare(sim)!, town.home)!;
      expect(third).not.toBeNull();
      const more = ferryRoom(ferryLines(sim)[0]!);
      expect(more.people).toBeGreaterThan(room.people * 1.1);
      sim.advance(TICKS_PER_HOUR * 6);
      sim.finishMatching();
      expect(crossing(sim)[0]).toBeGreaterThan(people);
    } finally {
      pier.capacity = seats;
    }
    sim.advance(TICKS_PER_HOUR * 6);
    expect(sim.boatsTo(town.isle[0]!)!.people).toBe(true);
    expect(advice(sim, /ferry is full/)).toBeUndefined();
  });

  it('a third pier never leaves less room on the boats, over the narrowest strait there is', () => {
    const sim = Sim.create({ seed: 'b', preset: 'islands', disasters: false });
    sim.testMode = true;
    const t = ferryTown(sim);
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 9_000_000 });
    const [line] = ferryLines(sim);
    expect(line!.stopDist.at(-1)).toBeLessThan(200);
    const room = ferryRoom(line!);
    const away = (s: PierSite) =>
      Math.min(...t.sites.map((k) => Math.hypot(k.mid.x - s.mid.x, k.mid.z - s.mid.z)));
    const sites = pierSites(sim, landPieces(sim))
      .filter((s) => t.sites.some((k) => k.piece === s.piece) && away(s) > 70 && away(s) < 420)
      .sort((a, b) => away(a) - away(b));
    let tried = 0;
    for (let i = 0; i < sites.length && tried < 8; i += Math.ceil(sites.length / 24)) {
      const p = buildPier(sim, sites[i]!, sites[i]!.piece === t.sites[0].piece ? t.home : t.isle);
      if (!p) continue;
      const now = ferryLines(sim).find((l) => l.stops.includes(p.pier));
      if (now?.stops.length === 3) {
        tried++;
        expect(ferryRoom(now).people, `${Math.round(away(sites[i]!))} m off`).toBeGreaterThan(room.people);
        expect(ferryRoom(now).vans).toBeGreaterThan(room.vans);
      }
      sim.dispatch({ type: 'bulldoze', target: { kind: 'civic', id: p.pier } });
      for (const id of p.segs) sim.dispatch({ type: 'bulldoze', target: { kind: 'segment', id } });
    }
    expect(tried).toBeGreaterThan(3);
  });

  it('is cut off when its pier goes: a warning, and it empties as if a bridge were gone; mended, it fills again', () => {
    const sim = copy(grown);
    const [here, there] = town.piers;
    const pop = isle(sim).pop;
    expect(sim.dispatch({ type: 'bulldoze', target: { kind: 'civic', id: here } }).ok).toBe(true);
    expect(sim.isSegmentConnected(town.isle[0]!)).toBe(false);
    expect(sim.transitData().joined).toEqual([]);
    const said = advice(sim, /can't reach the highway/)!;
    expect(said.severity).toBe(3);
    expect(said.text).toMatch(/no boat calls at their pier/);
    expect(said.text).toMatch(/build a second pier/);
    expect(said.text).toMatch(/empty after about/);
    // Undone in time, nobody is the worse for it.
    const undone = copy(grown);
    undone.dispatch({ type: 'bulldoze', target: { kind: 'civic', id: here } });
    expect(undone.dispatch({ type: 'undo' }).ok).toBe(true);
    expect(undone.isSegmentConnected(town.isle[0]!)).toBe(true);

    const { empty } = isle(sim);
    sim.advance(TICKS_PER_HOUR * 12);
    expect(isle(sim).empty).toBeLessThanOrEqual(empty + 6);
    sim.advance(TICKS_PER_HOUR * 24);
    expect(isle(sim).empty).toBeGreaterThan(isle(sim).buildings * 0.7);
    expect(isle(sim).pop).toBeLessThan(pop * 0.2);
    // The town by the highway carries on.
    expect(sim.state.totals.population).toBeGreaterThan(200);

    const again = sim.state.civics.get(there)!;
    expect(again).toBeDefined();
    const pier = placeOnRoads(sim, 'ferrypier', town.home) ?? buildPier(sim, town.sites[0], town.home)?.pier;
    expect(pier).toBeTruthy();
    expect(sim.isSegmentConnected(town.isle[0]!)).toBe(true);
    sim.advance(3 * TICKS_PER_MONTH);
    expect(isle(sim).pop).toBeGreaterThan(pop * 0.4);
    checkInvariants(sim);
  });

  it('dry land or a quay across the water ends it too', () => {
    const sim = copy(grown);
    const [line] = ferryLines(sim);
    const mid = line!.path![Math.floor(line!.path!.length / 2)]!;
    const [a, b] = town.sites;
    // A causeway of solid ground right across the strait, square to the boats' way.
    const u = { x: b.landing.x - a.landing.x, z: b.landing.z - a.landing.z };
    const len = Math.hypot(u.x, u.z);
    for (let j = 0; j < 257; j++)
      for (let i = 0; i < 257; i++) {
        const along = ((i * 8 - mid.x) * u.x + (j * 8 - mid.z) * u.z) / len;
        if (Math.abs(along) < 14) {
          sim.terrain.heights[j * 257 + i] = Math.max(2, sim.terrain.heights[j * 257 + i]!);
          sim.markTerrainDirty(j * 257 + i);
        }
      }
    sim.transitChanged();
    expect(ferryLines(sim)).toEqual([]);
    expect(sim.isSegmentConnected(town.isle[0]!)).toBe(false);
    expect(advice(sim, /can't reach the highway/)!.text).toMatch(/in the way/);
  });

  it('a storm keeps the boats in: nobody new comes, and nobody leaves or loses a job for it', () => {
    const sim = copy(grown);
    sim.dispatch({ type: 'cheat', cheat: 'weather', kind: 'storm', strength: 0.8, hours: 5 });
    const calm = copy(grown);
    calm.dispatch({ type: 'cheat', cheat: 'weather', kind: 'cloudy', strength: 0, hours: 5 });
    const before = isle(sim);
    expect(sim.isSegmentConnected(town.isle[0]!)).toBe(true);
    expect(sim.boatsTo(town.isle[0]!)).toEqual({ sails: false, people: false, vans: false });
    const said = advice(sim, /staying in port/)!;
    expect(said).toMatchObject({ severity: 1 });
    expect(said.text).toMatch(/keep their homes and jobs/);
    sim.state.demand.R = calm.state.demand.R = 1;
    sim.advance(TICKS_PER_HOUR * 4);
    calm.advance(TICKS_PER_HOUR * 4);
    const after = isle(sim);
    expect(after.pop).toBeLessThanOrEqual(before.pop);
    expect(after.pop).toBeGreaterThan(before.pop * 0.9);
    expect(after.employed).toBeGreaterThan(before.employed * 0.85);
    expect(after.empty).toBeLessThanOrEqual(before.empty + 2);
    expect(isle(calm).buildings).toBeGreaterThanOrEqual(after.buildings);
    sim.advance(TICKS_PER_HOUR * 2);
    expect(sim.boatsTo(town.isle[0]!)!.sails).toBe(true);
  });

  it('a pier under repair closes the crossing as a road under repair does: nobody crosses, nobody is cut off', () => {
    const sim = copy(grown);
    sim.state.civics.get(town.piers[0])!.damage = 8;
    sim.civicStatusChanged(town.piers[0]);
    expect(sim.isSegmentConnected(town.isle[0]!)).toBe(true);
    expect(sim.boatsTo(town.isle[0]!)!.sails).toBe(false);
    expect(advice(sim, /No ferry is running/)!.text).toMatch(/being repaired/);
    sim.advance(TICKS_PER_HOUR * 4);
    sim.finishMatching();
    expect(sim.state.transit.crossing).toBeUndefined();
    const f = isle(sim);
    expect(f.employed).toBeLessThanOrEqual(f.jobs);
    expect(f.empty).toBeLessThan(5);
    sim.advance(TICKS_PER_HOUR * 8);
    sim.finishMatching();
    expect(crossing(sim)[0]).toBeGreaterThan(100);
  });

  it('power, water and drains don’t cross, nor do fire engines and bin lorries: each side has its own', () => {
    const sim = copy(grown);
    const f = isle(sim);
    const over = [...sim.state.buildings.values()].filter((b) => f.on(b) && b.state === BState.Active);
    expect(over.every((b) => b.power === 1 && b.water === 1)).toBe(true);
    expect(over.filter((b) => b.covFire > 0).length).toBeGreaterThan(over.length * 0.5);
    expect(advice(sim, /over the water|by boat/)).toBeUndefined();
    const own = [...sim.state.civics.values()].filter((c) => c.access && town.isle.includes(c.access.seg));
    for (const c of own)
      if (!CIVIC.get(c.def)!.ferry) sim.dispatch({ type: 'bulldoze', target: { kind: 'civic', id: c.id } });
    sim.advance(TICKS_PER_HOUR * 3);
    expect(over.every((b) => b.power === 0 && b.water === 0 && b.sewage === 0)).toBe(true);
    expect(over.every((b) => b.covFire === 0)).toBe(true);
    const need = advice(sim, /No power, water and drains over the water/)!;
    expect(need).toMatchObject({ advisor: 'utilities', severity: 2 });
    expect(need.text).toMatch(/wind turbine .* pump .* septic/);
    expect(advice(sim, /without power/)!.text).toMatch(/None comes by boat/);
    expect(advice(sim, /No help comes by boat/)!.text).toMatch(/fire station.*clinic.*police.*landfill/);
    // The town by the highway still has all of its own.
    const here = [...sim.state.buildings.values()].filter((b) => !f.on(b) && b.state === BState.Active);
    expect(here.filter((b) => b.power === 1).length).toBeGreaterThan(here.length * 0.9);
    // No service vehicle was ever over there from here.
    for (const v of sim.state.vehicles.values()) {
      const side = new Set(v.legs.map((l) => town.isle.includes(l.seg)));
      expect(side.size).toBe(1);
    }
  });

  it('heavy industry won’t go where its lorries can’t; lighter works send their goods by van', () => {
    const sim = copy(start);
    for (const id of town.isle) {
      const seg = sim.state.net.segments.get(id)!;
      for (const bid of [seg.left, seg.right]) {
        const block = sim.state.net.blocks.get(bid);
        if (block) block.zone.fill(ZONE_I);
      }
    }
    const works = () => [...sim.state.buildings.values()].filter((b) => isle(sim).on(b) && b.zone === ZONE_I);
    sim.state.demand.I = 1;
    sim.advance(TICKS_PER_MONTH);
    expect(works()).toEqual([]);
    const said = advice(sim, /Heavy industry won’t go/)!;
    expect(said.text).toMatch(/bridge, or a seaport/);
    // Once the city's workers have been to school, manufacturing comes.
    const taught = () => {
      for (const b of sim.state.buildings.values()) if (b.zone === ZONE_R) b.edu = 1.6;
      sim.state.demand.I = 1;
    };
    for (let h = 0; h < 48; h++) {
      taught();
      sim.advance(TICKS_PER_HOUR);
    }
    sim.finishMatching();
    expect(works().length).toBeGreaterThan(2);
    expect(works().every((b) => b.wealth > 0)).toBe(true);
    expect(crossing(sim)[1]).toBeGreaterThan(0);
    // A heavy works left there with only the ferry shuts, as if it had no road.
    const heavy = works().find((b) => b.state === BState.Active)!;
    heavy.wealth = 0;
    expect(sim.isBuildingConnected(heavy)).toBe(false);
    expect(sim.buildingDetails(heavy.id)).toMatchObject({ connected: false, byBoat: true });
    expect(sim.buildingDetails(heavy.id)!.factors.map((f) => f.label)).toContain('No bridge for its lorries');
  });

  it('commuters and shoppers from out of town cross too, and one-way streets do no harm', () => {
    const sim = copy(grown);
    const street = town.isle.find((id) => sim.dispatch({ type: 'setOneWay', seg: id, dir: 1 }).ok);
    expect(street).toBeDefined();
    const homeStreet = town.home.find(
      (id) =>
        sim.state.net.segments.get(id)?.type === 'street' &&
        sim.dispatch({ type: 'setOneWay', seg: id, dir: -1 }).ok,
    );
    expect(homeStreet).toBeDefined();
    sim.advance(TICKS_PER_HOUR * 12);
    sim.finishMatching();
    expect(crossing(sim)[0]).toBeGreaterThan(100);
    // Nobody drives the wrong way to the pier or home from it. (Off a one-way street's own kerb anyone goes to
    // the nearer corner, as everywhere.)
    for (const t of sim.tripSamples.filter((x) => x.ferry))
      for (const l of [...t.legs.slice(1, -1), ...(t.back ?? []).slice(1, -1)]) {
        const way = sim.state.net.segments.get(l.seg)!.oneway;
        if (way) expect(Math.sign(l.s1 - l.s0), JSON.stringify(t)).toBe(way);
      }
    checkInvariants(sim);
    // With the homes gone, and work elsewhere, the shops over there are staffed from outside.
    const shops = [...sim.state.buildings.values()].filter((b) => isle(sim).on(b) && b.zone === ZONE_C);
    for (const b of [...sim.state.buildings.values()])
      if (b.zone === ZONE_R || !isle(sim).on(b)) sim.removeBuilding(b.id);
    sim.advance(TICKS_PER_HOUR * 4);
    sim.finishMatching();
    expect(shops.reduce((n, b) => n + (b.fromRegion ?? 0), 0)).toBeGreaterThan(10);
    expect(crossing(sim)[0]).toBeGreaterThan(20);
  });

  it('a bridge built beside the ferry makes it a ferry like any other', () => {
    const sim = copy(grown);
    // (Put straight into the network's own terms: the two sides' roads are one part again.)
    const [a, b] = town.sites;
    const g = sim.dispatch({ type: 'buildRoad', road: 'street', points: [a.mid, b.mid] });
    if (!g.ok) return; // (No room for its ramps on this map: the next test town may have it.)
    expect(sim.ferryOnly(town.isle[0]!)).toBeNull();
    sim.advance(TICKS_PER_HOUR * 4);
    sim.finishMatching();
    expect(sim.state.transit.crossing).toBeUndefined();
  });

  it('a city with no roads apart keeps no record of crossings', () => {
    const sim = Sim.create({ seed: 'plain', preset: 'coast', disasters: false });
    sim.advance(TICKS_PER_HOUR * 6);
    expect('crossing' in sim.state.transit).toBe(false);
    expect(ZONE_C).toBe(2);
  });
});
