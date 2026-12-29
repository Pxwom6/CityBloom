import { describe, expect, it } from 'vitest';
import { Sim } from '../src/sim/sim';
import { HISTORY_LIMIT } from '../src/sim/history';
import { SAVE_VERSION, type SaveFile } from '../src/sim/save';
import { TICKS_PER_HOUR, TICKS_PER_MONTH as TICKS_PER_DAY } from '../src/sim/time';
import { buildTown, connectPoint, newSim, placeAlong, road, roadsidePose, serveTown } from './helpers';
import { moveFee } from '../src/sim/world/civic';
import { challengeFor, LANDS_WEEK } from '../src/data/challenges';
import { CIVIC, GARBAGE } from '../src/data/civic';
import { ZONE_R } from '../src/data/zones';
import { BState, footprint, type Building } from '../src/sim/world/buildings';
import { reshapeGround, seatHeight } from '../src/sim/world/earthworks';
import { HEIGHT_RES, HEIGHT_STEP } from '../src/data/world';

/** A served town a day old: roads, zoned lots with buildings, utilities and services. */
function grownTown(): { sim: Sim; streets: number[] } {
  const sim = newSim();
  const town = buildTown(sim);
  serveTown(sim);
  sim.advance(TICKS_PER_DAY);
  return { sim, streets: town.streets };
}

/** Do `cmd`, then undo and redo it, checking the city's hash matches before and after each time. */
function roundTrip(sim: Sim, cmd: Parameters<Sim['dispatch']>[0]) {
  const before = sim.hash();
  const r = sim.dispatch(cmd);
  expect(r.ok, r.ok ? '' : r.reason).toBe(true);
  const after = sim.hash();
  expect(after).not.toBe(before);
  const u = sim.dispatch({ type: 'undo' });
  expect(u.ok, u.ok ? '' : u.reason).toBe(true);
  expect(sim.hash()).toBe(before);
  const d = sim.dispatch({ type: 'redo' });
  expect(d.ok, d.ok ? '' : d.reason).toBe(true);
  expect(sim.hash()).toBe(after);
  return { before, after };
}

describe('undo and redo (M14)', () => {
  it('bulldozing a road restores it with its lots and buildings, exactly, and redoes it exactly', () => {
    const { sim, streets } = grownTown();
    // The side street with the most buildings along it.
    const onSeg = (id: number) => {
      const s = sim.state.net.segments.get(id)!;
      let n = 0;
      for (const bid of [s.left, s.right])
        for (const x of sim.state.net.blocks.get(bid)?.bld ?? []) if (x) n++;
      return n;
    };
    const seg = streets
      .filter((id) => sim.state.net.segments.has(id))
      .sort((a, b) => onSeg(b) - onSeg(a))[0]!;
    expect(onSeg(seg)).toBeGreaterThan(4);
    const buildings = sim.state.buildings.size;
    const t0 = sim.state.treasury;
    roundTrip(sim, { type: 'bulldoze', target: { kind: 'segment', id: seg } });
    // After the redo the road and its buildings are gone again, the refund paid again.
    expect(sim.state.net.segments.has(seg)).toBe(false);
    expect(sim.state.buildings.size).toBeLessThan(buildings);
    expect(sim.state.treasury).toBeGreaterThan(t0);
    // And undone once more, the city plays on as if nothing happened.
    expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
    const twin = Sim.fromSave(JSON.parse(JSON.stringify(sim.save())));
    twin.testMode = true;
    sim.advance(600);
    twin.advance(600);
    expect(twin.hash()).toBe(sim.hash());
  });

  it('bulldozing a civic building restores it with its add-ons', () => {
    const { sim } = grownTown();
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 50_000 });
    const fs = [...sim.state.civics.values()].find((c) => c.def === 'landfill')!;
    expect(sim.dispatch({ type: 'addModule', civic: fs.id, module: 'garbageTruck' }).ok).toBe(true);
    sim.advance(120);
    const modules = [...fs.modules];
    roundTrip(sim, { type: 'bulldoze', target: { kind: 'civic', id: fs.id } });
    expect(sim.state.civics.has(fs.id)).toBe(false);
    expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
    expect(sim.state.civics.get(fs.id)!.modules).toEqual(modules);
  });

  it('bulldozing a zoned building, and placing one, undo and redo exactly', () => {
    const { sim } = grownTown();
    const b = [...sim.state.buildings.values()].find((x) => x.state === 1)!;
    roundTrip(sim, { type: 'bulldoze', target: { kind: 'building', id: b.id } });
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 50_000 });
    const before = sim.hash();
    const seg = [...sim.state.net.segments.keys()].at(-1)!;
    placeAlong(sim, 'police', seg);
    const after = sim.hash();
    expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
    expect(sim.hash()).toBe(before);
    expect(sim.dispatch({ type: 'redo' }).ok).toBe(true);
    expect(sim.hash()).toBe(after);
  });

  it('a zoning stroke undoes and redoes as one step, exactly', () => {
    const sim = newSim();
    const c = connectPoint(sim);
    road(sim, [c, { x: c.x + 400, z: c.z }]);
    const before = sim.hash();
    const undoSteps = sim.history.undo.length;
    // One drag, painted as several commands.
    for (let k = 0; k < 5; k++)
      sim.dispatch({
        type: 'zone',
        zone: 'R',
        area: { kind: 'brush', points: [{ x: c.x + 40 + k * 60, z: c.z - 20 }], radius: 24 },
        stroke: 7,
      });
    expect(sim.history.undo.length).toBe(undoSteps + 1);
    const after = sim.hash();
    expect(after).not.toBe(before);
    expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
    expect(sim.hash()).toBe(before);
    expect(sim.dispatch({ type: 'redo' }).ok).toBe(true);
    expect(sim.hash()).toBe(after);
    // Dezoning is undone the same way.
    roundTrip(sim, {
      type: 'zone',
      zone: 'none',
      area: { kind: 'segment', id: [...sim.state.net.segments.keys()].at(-1)! },
    });
  });

  it('road upgrades and new roads undo and redo exactly', () => {
    const { sim, streets } = grownTown();
    const seg = streets.find((id) => sim.state.net.segments.has(id))!;
    roundTrip(sim, { type: 'upgradeRoad', seg, road: 'avenue' });
    const c = connectPoint(sim);
    roundTrip(sim, {
      type: 'buildRoad',
      road: 'street',
      points: [
        { x: c.x + 100, z: c.z - 220 },
        { x: c.x + 400, z: c.z - 220 },
      ],
    });
  });

  it('refuses to undo what later growth depends on, and says why', () => {
    const sim = newSim();
    buildTown(sim, { zone: false });
    serveTown(sim);
    const c = connectPoint(sim);
    // A street along the north ends of the side streets, joining them, zoned in one stroke.
    const r = road(sim, [
      { x: c.x + 96, z: c.z - 160 },
      { x: c.x + 384, z: c.z - 160 },
    ]);
    const segs = r.created!;
    sim.dispatch({
      type: 'zone',
      zone: 'R',
      area: {
        kind: 'brush',
        points: [
          { x: c.x + 100, z: c.z - 185 },
          { x: c.x + 380, z: c.z - 185 },
        ],
        radius: 22,
      },
    });
    sim.advance(TICKS_PER_DAY * 2);
    const blocks = segs.flatMap((id) => {
      const g = sim.state.net.segments.get(id)!;
      return [g.left, g.right].map((bid) => sim.state.net.blocks.get(bid)!).filter((b) => b);
    });
    expect(blocks.some((b) => b.bld.some((x) => x))).toBe(true);
    // Undoing the zoning leaves the lots that have homes on them zoned.
    expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
    for (const b of blocks) for (let i = 0; i < b.bld.length; i++) if (b.bld[i]) expect(b.zone[i]).toBe(1);
    // The road itself now has homes along it: undoing it would demolish them, so it's refused.
    const u = sim.dispatch({ type: 'undo' });
    expect(u.ok).toBe(false);
    expect(!u.ok && u.reason).toMatch(/^Can't undo the road: buildings have grown/);
    for (const id of segs) expect(sim.state.net.segments.has(id)).toBe(true);
  });

  it(`keeps the last ${HISTORY_LIMIT} actions, and a new action clears redo`, () => {
    const sim = newSim();
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 1_000_000 });
    const c = connectPoint(sim);
    road(sim, [c, { x: c.x + 900, z: c.z }]);
    for (let k = 0; k < HISTORY_LIMIT + 5; k++)
      sim.dispatch({
        type: 'zone',
        zone: k % 2 ? 'C' : 'R',
        area: { kind: 'brush', points: [{ x: c.x + 30 + k * 20, z: c.z - 20 }], radius: 12 },
      });
    expect(sim.history.undo.length).toBe(HISTORY_LIMIT);
    expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
    expect(sim.history.redo.length).toBe(1);
    sim.dispatch({
      type: 'zone',
      zone: 'I',
      area: { kind: 'brush', points: [{ x: c.x + 800, z: c.z + 20 }], radius: 12 },
    });
    expect(sim.history.redo.length).toBe(0);
    expect(sim.dispatch({ type: 'redo' }).ok).toBe(false);
  });

  it('history is not saved; saves from before M14 drop theirs and load', () => {
    const { sim } = grownTown();
    expect(sim.history.undo.length).toBeGreaterThan(0);
    const save = JSON.parse(JSON.stringify(sim.save())) as {
      version: number;
      state: Record<string, unknown>;
    };
    expect(save.version).toBe(SAVE_VERSION);
    expect('undo' in save.state).toBe(false);
    const loaded = Sim.fromSave(save as never);
    expect(loaded.history.undo.length).toBe(0);
    expect(loaded.hash()).toBe(sim.hash());
    // A version-12 save still carries its old undo list (and has no city history, M16).
    const { chronicle: _history, ...v12 } = save.state;
    const old = {
      ...save,
      version: 12,
      state: { ...v12, undo: [{ kind: 'road', tick: 0, cost: 0 }] },
    };
    const fromOld = Sim.fromSave(old as never);
    // Its history starts when it's loaded; everything else is as saved.
    expect(fromOld.state.chronicle.series[0]).toEqual([]);
    fromOld.state.chronicle = structuredClone(sim.state.chronicle);
    expect(fromOld.hash()).toBe(sim.hash());
    fromOld.advance(60);
  });
});

describe('an undo and a redo with time in between', () => {
  /** Every id in the city, of whatever kind, and the most of them. */
  const lastId = (sim: Sim) => {
    const s = sim.state;
    const all = [s.net.nodes, s.net.segments, s.net.blocks, s.buildings, s.civics, s.vehicles, s.incidents];
    return Math.max(...all.flatMap((m) => [...m.keys()]));
  };
  /** Each road's own record and its lots', as they stand. */
  const roads = (sim: Sim) => {
    const { segments, blocks } = sim.state.net;
    return new Map(
      [...segments.values()].map((g) => [
        g.id,
        JSON.stringify([g.a, g.b, g.cx, g.cz, blocks.get(g.left)?.seg, blocks.get(g.right)?.seg]),
      ]),
    );
  };

  it('roads redone after the city has grown keep their ids to themselves: the next road takes new ones', () => {
    const { sim } = grownTown();
    const c = connectPoint(sim);
    const out = (x: number) =>
      road(sim, [
        { x: c.x + x, z: c.z - 100 },
        { x: c.x + x, z: c.z + 200 },
      ]);
    const free = sim.state.nextId;
    for (const x of [600, 700, 800]) out(x);
    const built = sim.state.nextId;
    for (let k = 0; k < 3; k++) expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
    // The ids they had are given back, and what comes along in the meantime takes the first of them.
    expect(sim.state.nextId).toBe(free);
    for (let k = 0; k < 2_000 && sim.state.nextId === free; k++) sim.step();
    expect(sim.state.nextId).toBeGreaterThan(free);
    expect(sim.state.nextId).toBeLessThan(built);
    for (let k = 0; k < 3; k++) {
      const r = sim.dispatch({ type: 'redo' });
      expect(r.ok, r.ok ? '' : r.reason).toBe(true);
      expect(sim.state.nextId).toBeGreaterThan(lastId(sim));
    }
    const before = roads(sim);
    out(900);
    const after = roads(sim);
    for (const [id, was] of before) expect(after.get(id), `road ${id}`).toBe(was);
    expect(after.size).toBe(before.size + 1);
    // And back through them both, as far as the undo goes, no id comes round again.
    for (let k = 0; k < 6 && sim.dispatch({ type: 'undo' }).ok; k++) {
      expect(sim.state.nextId).toBeGreaterThan(lastId(sim));
      sim.advance(60);
    }
  });

  it('a landfill undone takes the trucks it has sent out with it, as a bulldozed one does', () => {
    const { sim, streets } = grownTown();
    // The town's own goes first, so there is something to collect.
    const old = [...sim.state.civics.values()].find((c) => c.def === 'landfill')!;
    expect(sim.dispatch({ type: 'bulldoze', target: { kind: 'civic', id: old.id } }).ok).toBe(true);
    sim.advance(2 * TICKS_PER_DAY);
    const landfill = placeAlong(sim, 'landfill', streets.at(-1)!);
    const out = () => [...sim.state.vehicles.values()].filter((v) => v.home === landfill).length;
    for (let k = 0; k < 600 && !out(); k++) sim.step();
    expect(out()).toBeGreaterThan(0);
    const u = sim.dispatch({ type: 'undo' });
    expect(u.ok, u.ok ? '' : u.reason).toBe(true);
    expect(sim.state.civics.has(landfill)).toBe(false);
    expect(out()).toBe(0);
  });

  it('houses that grew on made ground stand on what is there when it is undone, and redone', () => {
    const sim = newSim();
    buildTown(sim);
    serveTown(sim);
    // A low rise over the empty lots, a day for the town to grow on it, and the rise undone.
    const lots = [...sim.state.net.blocks.values()].flatMap((b) => {
      const c = sim.net.curve(b.seg);
      const p = c.pointAt(c.length / 2);
      return [{ x: p.x, z: p.z }];
    });
    const r = sim.dispatch({ type: 'terraform', mode: 'raise', points: lots, radius: 120 });
    expect(r.ok, r.ok ? '' : r.reason).toBe(true);
    const seats = () =>
      [...sim.state.buildings.values()].filter((b) => {
        const seat = seatHeight((x, z) => sim.terrain.heightAt(x, z), footprint(b), false);
        return Math.abs(seat - b.y) > 1e-9;
      }).length;
    const heights = () => [...sim.state.buildings.values()].map((b) => b.y);
    sim.advance(TICKS_PER_DAY);
    expect(sim.state.buildings.size).toBeGreaterThan(20);
    expect(seats()).toBe(0);
    const raised = heights();
    expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
    expect(heights()).not.toEqual(raised);
    expect(seats(), 'houses off the ground after the undo').toBe(0);
    expect(sim.dispatch({ type: 'redo' }).ok).toBe(true);
    expect(seats(), 'houses off the ground after the redo').toBe(0);
    expect(heights()).toEqual(raised);
  });

  it('ground undone and redone is the same to the bit for a player who came into the city since', () => {
    const sim = newSim();
    buildTown(sim);
    const c = connectPoint(sim);
    const at = { x: c.x + 260, z: c.z - 330 };
    // Ground a hair lower than it was: a tenth of a centimetre rounds to nought, never to minus nought.
    const i = Math.round(at.z / HEIGHT_STEP) * HEIGHT_RES + Math.round(at.x / HEIGHT_STEP);
    reshapeGround(sim, [i], [sim.terrain.base[i]! - 0.001]);
    expect(Object.is(sim.state.terrainDelta[i], 0)).toBe(true);
    // (A city saved before has some.)
    sim.state.terrainDelta[i] = -0;
    const r = sim.dispatch({ type: 'terraform', mode: 'raise', points: [at], radius: 60 });
    expect(r.ok, r.ok ? '' : r.reason).toBe(true);
    expect(sim.state.terrainDelta[i]).toBeGreaterThan(0);
    // The room sends a newcomer the save and everyone's history, as JSON.
    const { save, history } = JSON.parse(
      JSON.stringify({ save: sim.save(), history: sim.historyState() }),
    ) as { save: SaveFile; history: ReturnType<Sim['historyState']> };
    const joined = Sim.fromSave(save);
    joined.setHistoryState(history);
    for (const type of ['undo', 'redo', 'undo'] as const) {
      expect(sim.dispatch({ type }).ok).toBe(true);
      expect(joined.dispatch({ type }).ok).toBe(true);
      expect(joined.hash(), type).toBe(sim.hash());
    }
  });

  it('a burning house bulldozed and brought back burns on, and is put out or falls down', () => {
    const { sim } = grownTown();
    const home = [...sim.state.buildings.values()].find((b) => b.state === BState.Active)!;
    expect(sim.dispatch({ type: 'cheat', cheat: 'ignite', id: home.id }).ok).toBe(true);
    expect(sim.dispatch({ type: 'bulldoze', target: { kind: 'building', id: home.id } }).ok).toBe(true);
    sim.step();
    expect(sim.state.burning).toEqual([]);
    expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
    const back = sim.state.buildings.get(home.id)!;
    expect(back.fire).toBeGreaterThan(0);
    expect(sim.state.burning).toEqual([home.id]);
    // On no list of fires it burned for ever: it never grew, no engine came, and it never fell down.
    sim.advance(2 * TICKS_PER_DAY);
    expect(back.fire > 0 && back.state === BState.Active).toBe(false);
  });

  it('a house that burned for ever in a save is put right as the city is opened', () => {
    const { sim } = grownTown();
    const home = [...sim.state.buildings.values()].find((b) => b.state === BState.Active)!;
    expect(sim.dispatch({ type: 'cheat', cheat: 'ignite', id: home.id }).ok).toBe(true);
    // As an undo left it before undo saw to it: alight, and on no list.
    sim.state.burning = [];
    const stuck = JSON.stringify(sim.save());
    const open = (challenge?: { week: number; end: number }) => {
      const save = JSON.parse(stuck) as SaveFile;
      const state = save.state as { options: object; scenario: unknown };
      if (challenge) {
        const def = challengeFor(challenge.week);
        state.options = { ...state.options, challenge: def };
        const at = { id: def.id, start: 0, status: 'playing', stars: 0, reason: '', held: [] };
        state.scenario = { ...at, end: challenge.end };
      }
      const back = Sim.fromSave(save);
      back.testMode = true;
      return back;
    };
    const back = open();
    expect(back.state.burning).toEqual([home.id]);
    back.advance(2 * TICKS_PER_DAY);
    const after = back.state.buildings.get(home.id);
    expect(!!after && after.fire > 0 && after.state === BState.Active).toBe(false);
    // A challenge from before City Life is played as its run is recorded, and put right once it is over.
    expect(open({ week: LANDS_WEEK - 1, end: -1 }).state.burning).toEqual([]);
    expect(open({ week: LANDS_WEEK - 1, end: 1 }).state.burning).toEqual([home.id]);
    expect(open({ week: LANDS_WEEK, end: -1 }).state.burning).toEqual([home.id]);
  });

  it('what was under way at a house comes back with it, and goes on', () => {
    const { sim, streets } = grownTown();
    const { net, buildings, civics } = sim.state;
    const along = (id: number) => {
      const s = net.segments.get(id)!;
      return [...buildings.values()].filter((b) => b.block === s.left || b.block === s.right);
    };
    const seg = streets
      .filter((id) => net.segments.has(id))
      .sort((a, b) => along(b).length - along(a).length)[0]!;
    const homes = along(seg).filter((b) => b.state === BState.Active && b.zone === ZONE_R && b.pop > 0);
    expect(homes.length).toBeGreaterThan(5);
    const [alight, ill, full, dark, wet, site] = homes as [Building, Building, Building, Building, Building, Building]; // prettier-ignore
    expect(sim.dispatch({ type: 'cheat', cheat: 'ignite', id: alight.id }).ok).toBe(true);
    ill.sick = ill.pop;
    full.garbage = GARBAGE.maxPile;
    [dark.power, dark.water, dark.noPowerH, dark.noWaterH] = [0, 0, 30, 30];
    wet.flooded = 5;
    // (Nobody lives on a building site, so nobody there is ill or goes to work.)
    Object.assign(site, { state: BState.Construction, progress: 0.4, pop: 0, sick: 0, employed: 0 });
    // The road goes, and for a day and more nobody thinks of it.
    expect(sim.dispatch({ type: 'bulldoze', target: { kind: 'segment', id: seg } }).ok).toBe(true);
    expect(buildings.has(site.id)).toBe(false);
    sim.advance(30 * TICKS_PER_HOUR);
    expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
    const at = (b: Building) => buildings.get(b.id)!;
    expect(sim.state.burning).toContain(alight.id);
    expect(at(ill).sick).toBe(ill.pop);
    expect(at(full).garbage).toBe(GARBAGE.maxPile);
    expect(at(site)).toMatchObject({ state: BState.Construction, progress: 0.4 });
    // An hour, and it has light and water again and is dry; two days, and everybody has been seen to.
    sim.advance(2 * TICKS_PER_HOUR);
    expect(at(wet).flooded).toBe(0);
    expect(at(dark).power).toBe(1);
    expect(at(dark).water).toBe(1);
    sim.advance(2 * TICKS_PER_DAY);
    expect(buildings.get(alight.id)?.fire ?? 0).toBe(0);
    expect(at(ill).sick).toBeLessThan(ill.pop / 2);
    expect(at(full).garbage).toBeLessThan(GARBAGE.maxPile / 2);
    expect(at(site).state).toBe(BState.Active);
    expect(at(dark).noPowerH).toBe(0);
    // And every station has as many out as there are.
    for (const c of civics.values())
      expect(c.out).toBe([...sim.state.vehicles.values()].filter((v) => v.home === c.id).length);
  });

  it('in a shared city, who built it is forgotten with an undo and known again with a redo', () => {
    const { sim } = grownTown();
    sim.shared = true;
    const c = connectPoint(sim);
    const r = sim.dispatch(
      {
        type: 'buildRoad',
        road: 'street',
        points: [
          { x: c.x + 700, z: c.z - 100 },
          { x: c.x + 700, z: c.z + 200 },
        ],
      },
      2,
    );
    expect(r.ok, r.ok ? '' : r.reason).toBe(true);
    const mine = () => [...sim.state.builtBy].filter(([, by]) => by === 2).map(([id]) => id);
    const built = mine();
    expect(built.length).toBeGreaterThan(0);
    const known = sim.hash();
    expect(sim.dispatch({ type: 'undo' }, 2).ok).toBe(true);
    // Its ids go to whatever comes next, which player 2 didn't build.
    expect(mine()).toEqual([]);
    expect(sim.dispatch({ type: 'redo' }, 2).ok).toBe(true);
    expect(mine()).toEqual(built);
    expect(sim.hash()).toBe(known);
  });
});

describe('moving buildings (M14)', () => {
  it('a civic building moves with its add-ons for a small fee, frees its old site, and undoes exactly', () => {
    const { sim, streets } = grownTown();
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 100_000 });
    const fs = [...sim.state.civics.values()].find((c) => c.def === 'firestation')!;
    expect(sim.dispatch({ type: 'addModule', civic: fs.id, module: 'engineBay' }).ok).toBe(true);
    const was = { x: fs.x, z: fs.z, angle: fs.angle, side: fs.side, modules: [...fs.modules] };
    // Somewhere else: the far end of a side street.
    const seg = streets.filter((id) => sim.state.net.segments.has(id)).at(-1)!;
    const curve = sim.net.curve(seg);
    let to: ReturnType<typeof roadsidePose> | null = null;
    for (let s = 20; s < curve.length - 20 && !to; s += 8)
      for (const side of [1, -1] as const) {
        const pose = roadsidePose(sim, seg, s, side, 30);
        if (Math.hypot(pose.x - fs.x, pose.z - fs.z) < 80) continue;
        if (sim.preview({ type: 'moveBuilding', id: fs.id, ...pose }).ok) {
          to = pose;
          break;
        }
      }
    expect(to).not.toBeNull();
    const t0 = sim.state.treasury;
    const cmd = { type: 'moveBuilding' as const, id: fs.id, ...to! };
    const pre = sim.preview(cmd);
    const { before, after } = roundTrip(sim, cmd);
    expect(before).not.toBe(after);
    const moved = sim.state.civics.get(fs.id)!;
    expect(Math.hypot(moved.x - was.x, moved.z - was.z)).toBeGreaterThan(80);
    expect(moved.modules).toEqual(was.modules);
    expect(pre.ok && t0 - sim.state.treasury).toBe(pre.ok ? pre.cost : -1);
    expect(pre.ok && pre.cost).toBeGreaterThanOrEqual(moveFee('firestation'));
    expect(moveFee('firestation')).toBeLessThan(CIVIC.get('firestation')!.cost / 5);
    // Its old site can be built on again: another building fits where it stood.
    const again = sim.preview({
      type: 'placeBuilding',
      def: 'firestation',
      x: was.x,
      z: was.z,
      angle: was.angle,
      side: was.side,
    });
    expect(again.ok, again.ok ? '' : again.reason).toBe(true);
  });

  it("vehicles on their way back drive to the building's new site", () => {
    const { sim, streets } = grownTown();
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 100_000 });
    const lf = [...sim.state.civics.values()].find((c) => c.def === 'landfill')!;
    const returning = () =>
      [...sim.state.vehicles.values()].filter((v) => v.home === lf.id && v.phase === 'back');
    for (let h = 0; h < 48 && !returning().length; h++) sim.advance(60);
    expect(returning().length).toBeGreaterThan(0);
    let to: ReturnType<typeof roadsidePose> | null = null;
    for (const seg of [...streets].reverse().filter((id) => sim.state.net.segments.has(id))) {
      const curve = sim.net.curve(seg);
      for (let s = 30; s < curve.length - 30 && !to; s += 8)
        for (const side of [1, -1] as const) {
          const pose = roadsidePose(sim, seg, s, side, CIVIC.get('landfill')!.d);
          if (
            Math.hypot(pose.x - lf.x, pose.z - lf.z) > 100 &&
            sim.preview({ type: 'moveBuilding', id: lf.id, ...pose }).ok
          ) {
            to = pose;
            break;
          }
        }
      if (to) break;
    }
    expect(to).not.toBeNull();
    expect(sim.dispatch({ type: 'moveBuilding', id: lf.id, ...to! }).ok).toBe(true);
    const access = sim.state.civics.get(lf.id)!.access!;
    for (const v of returning()) expect(v.legs.at(-1)!.seg).toBe(access.seg);
  });

  it('refuses a site a new building would be refused, with the same reason', () => {
    const { sim } = grownTown();
    const [a, b] = [...sim.state.civics.values()];
    const r = sim.preview({
      type: 'moveBuilding',
      id: a!.id,
      x: b!.x + 1,
      z: b!.z,
      angle: b!.angle,
      side: b!.side,
    });
    expect(r.ok).toBe(false);
    expect(!r.ok && r.reason).toMatch(/Overlaps/);
    expect(sim.preview({ type: 'moveBuilding', id: 999_999, x: 0, z: 0, angle: 0, side: 1 }).ok).toBe(false);
  });
});
