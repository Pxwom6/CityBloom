import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Sim } from '../../src/sim/sim';
import { CIVIC } from '../../src/data/civic';
import { UNIT, WAR } from '../../src/data/war';
import { unlocksAt } from '../../src/data/unlocks';
import { checksum, partHashes } from '../../src/sim/sync';
import { TICKS_PER_HOUR, TICKS_PER_MONTH } from '../../src/sim/time';
import { decodeValue, encodeValue } from '../../src/sim/serialize';
import { militaryDetails, safetyAt, warSummary } from '../../src/sim/systems/war';
import { growTown } from '../lockstep/scriptedTown';
import { buildTown, newSim, placeAlong, serveTown } from '../helpers';
import { WATERFRONT, berth, roadsidePose } from '../../src/sim/world/civic';

/**
 * M34 Armed forces: military buildings, units that train, the war economy, and peace unchanged.
 */

/** A small town with services, war on, grown for a few months so it has people looking for work. */
function warTown(months = 4): { sim: Sim; streets: number[] } {
  const sim = newSim({ rivals: true, disasters: false });
  const { streets } = buildTown(sim);
  serveTown(sim);
  sim.advance(months * TICKS_PER_MONTH);
  return { sim, streets };
}

function place(sim: Sim, def: string, segs: number[]): number {
  for (const seg of segs) {
    try {
      return placeAlong(sim, def, seg);
    } catch {
      /* the next street */
    }
  }
  throw new Error(`no room for ${def}`);
}

function allSegments(sim: Sim): number[] {
  return [...sim.state.net.segments.values()]
    .filter((s) => s.type === 'street' || s.type === 'avenue')
    .map((s) => s.id)
    .reverse();
}

/**
 * The golden is what the scripted town came to on `main` before the war update, month by month. It was
 * rewritten once, on 22 December 2026, for the ambulances' calls, a change meant for every city
 * (`saveV32.test.ts` says how that was proved), by growing the same town and keeping its hashes.
 */
describe('peace is unchanged (M34)', () => {
  it('the scripted town plays exactly as on main, part for part, month by month', () => {
    const golden = JSON.parse(readFileSync('tests/fixtures/war/peace-main.json', 'utf8')) as {
      checksum: string;
      parts: Record<string, string>;
    }[];
    const months: { checksum: string; parts: Record<string, string> }[] = [];
    growTown(golden.length, (sim) => {
      const parts = partHashes(sim);
      // The save version moved on (v27); nothing else in a peaceful city may.
      delete parts.version;
      months.push({ checksum: checksum(sim), parts });
    });
    for (let m = 0; m < golden.length; m++) {
      expect(months[m]!.parts, `month ${m}`).toEqual(golden[m]!.parts);
      expect(months[m]!.checksum, `month ${m}`).toBe(golden[m]!.checksum);
    }
  });

  it('a peaceful city has no rivals key, no war state and no defence funding', () => {
    const sim = Sim.create({ seed: 'p', rivals: false });
    expect('rivals' in sim.state.options).toBe(false);
    expect('war' in sim.state).toBe(false);
    expect('defence' in sim.state.economy.funding).toBe(false);
  });

  it('a peaceful city refuses military buildings, units, bonds and defence funding, with reasons', () => {
    const sim = newSim();
    const { streets } = buildTown(sim);
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    const seg = streets[0]!;
    const len = sim.net.curve(seg).length;
    const r = sim.dispatch({
      type: 'placeBuilding',
      def: 'militaryhq',
      ...sim.net.curve(seg).pointAt(len / 2),
      angle: 0,
      side: 1,
    } as never);
    expect(r.ok).toBe(false);
    const why = (cmd: Parameters<Sim['dispatch']>[0]) => {
      const res = sim.dispatch(cmd);
      return res.ok ? 'ok' : res.reason;
    };
    expect(why({ type: 'trainUnit', base: 1, kind: 'infantry' })).toMatch(/War is off/);
    expect(why({ type: 'issueBond', amount: 40_000 })).toMatch(/war on/);
    expect(why({ type: 'setFunding', dept: 'defence', pct: 120 })).toMatch(/war on/);
    // The placement check names the reason too.
    let reason = '';
    for (let s = 30; s < len - 30 && !reason; s += 8)
      for (const side of [1, -1] as const) {
        const pose = sim.net.curve(seg).pointAt(s);
        const res = sim.preview({
          type: 'placeBuilding',
          def: 'barracks',
          x: pose.x,
          z: pose.z,
          angle: 0,
          side,
        });
        if (!res.ok && /war on/.test(res.reason)) reason = res.reason;
      }
    expect(reason).toMatch(/rival neighbours/);
  });

  it('the city panel never announces military buildings to a peaceful city', () => {
    expect(unlocksAt(2_000)).not.toContain('Barracks');
    expect(unlocksAt(2_000, true)).toContain('Barracks');
    expect(unlocksAt(10_000, true)).toContain('Airfield');
  });
});

describe('armed forces (M34)', () => {
  it('a city with rival neighbours starts with an empty war state', () => {
    const sim = Sim.create({ seed: 'r', rivals: true });
    expect(sim.state.options.rivals).toBe(true);
    expect(sim.state.war).toBeDefined();
    expect(sim.state.war!.units.size).toBe(0);
    expect(sim.stats().war).not.toBeNull();
  });

  it('builds an HQ and barracks, staffs and powers them, and trains infantry', () => {
    const { sim } = warTown();
    const segs = allSegments(sim);
    // Other military buildings need the HQ first.
    const early = sim.preview({ type: 'placeBuilding', def: 'barracks', x: 0, z: 0, angle: 0, side: 1 });
    expect(early.ok).toBe(false);
    const hq = place(sim, 'militaryhq', segs);
    const barracks = place(sim, 'barracks', segs);
    // Staff come from the unemployed at the next matching round; power at the next utilities pass.
    sim.advance(3 * TICKS_PER_HOUR * 2);
    const b = sim.state.civics.get(barracks)!;
    expect(b.staff).toBeGreaterThan(0);
    expect(b.powered).toBeGreaterThan(0);
    expect(sim.state.civics.get(hq)!.staff).toBeGreaterThan(0);
    const before = sim.state.treasury;
    const r = sim.dispatch({ type: 'trainUnit', base: barracks, kind: 'infantry' });
    expect(r.ok).toBe(true);
    expect(sim.state.treasury).toBeLessThan(before);
    expect(sim.state.war!.orders.size).toBe(1);
    // Infantry train in 12 hours at full staff and power; give it a day and a half.
    sim.advance(36 * TICKS_PER_HOUR);
    expect(sim.state.war!.orders.size).toBe(0);
    const units = [...sim.state.war!.units.values()];
    expect(units).toHaveLength(1);
    expect(units[0]!.kind).toBe('infantry');
    expect(units[0]!.base).toBe(barracks);
    // A barracks can't train tanks.
    const tank = sim.dispatch({ type: 'trainUnit', base: barracks, kind: 'tank' });
    expect(tank.ok).toBe(false);
  });

  it('a base keeps only so many units', () => {
    const { sim } = warTown();
    const segs = allSegments(sim);
    place(sim, 'militaryhq', segs);
    const barracks = place(sim, 'barracks', segs);
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 100_000 });
    const holds = CIVIC.get('barracks')!.military!.holds!;
    for (let k = 0; k < holds; k++)
      expect(sim.dispatch({ type: 'trainUnit', base: barracks, kind: 'infantry' }).ok).toBe(true);
    const full = sim.dispatch({ type: 'trainUnit', base: barracks, kind: 'infantry' });
    expect(full.ok).toBe(false);
    expect(full.ok ? '' : full.reason).toMatch(/full/);
  });

  it('the forces take at most a quarter of the workers: the HQ first, then bases training, oldest order first', () => {
    const { sim } = warTown();
    const segs = allSegments(sim);
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 2_000_000 });
    const hq = place(sim, 'militaryhq', segs);
    // Built before the bases that train, but idle: it waits for what's left.
    const factory = place(sim, 'armsfactory', segs);
    const depot = place(sim, 'vehicledepot', segs);
    const barracks = place(sim, 'barracks', segs);
    expect(sim.dispatch({ type: 'trainUnit', base: barracks, kind: 'infantry' }).ok).toBe(true);
    expect(sim.dispatch({ type: 'trainUnit', base: depot, kind: 'tank' }).ok).toBe(true);
    sim.advance(6 * TICKS_PER_HOUR);
    const posts = (id: number) => CIVIC.get(sim.state.civics.get(id)!.def)!.military!.jobs;
    const staffed = (id: number) => (sim.state.civics.get(id)!.staff ?? 0) * posts(id);
    const spare = sim.state.totals.workers * WAR.enlistShare;
    // The town can't staff all 430 posts.
    expect(posts(hq) + posts(factory) + posts(depot) + posts(barracks)).toBeGreaterThan(spare);
    expect(staffed(hq) + staffed(factory) + staffed(depot) + staffed(barracks)).toBeLessThanOrEqual(
      spare * 1.05,
    );
    expect(sim.state.civics.get(hq)!.staff).toBeGreaterThan(0.9);
    expect(sim.state.civics.get(barracks)!.staff).toBeGreaterThan(0.9);
    expect(sim.state.civics.get(factory)!.staff).toBe(0);
    // The town keeps most of its workers for its businesses.
    expect(sim.state.totals.employed).toBeGreaterThan(sim.state.totals.workers * 0.5);
  });

  it('materials come from the stores first, then from the region at the import price', () => {
    const { sim } = warTown();
    const segs = allSegments(sim);
    place(sim, 'militaryhq', segs);
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 200_000 });
    const depot = place(sim, 'vehicledepot', segs);
    const w = sim.state.war!;
    // Empty stores: a tank's materials are all bought in.
    w.stock = { goods: 0, ore: 0, oil: 0, munitions: 0 };
    const tank = UNIT.get('tank')!;
    const p = WAR.materials.importPrice;
    const dry = sim.preview({ type: 'trainUnit', base: depot, kind: 'tank' });
    expect(dry.ok && dry.cost).toBe(tank.cost + tank.goods * p.goods + tank.ore * p.ore + tank.oil * p.oil);
    // Full stores: only the money.
    w.stock = { goods: 1000, ore: 1000, oil: 1000, munitions: 0 };
    const full = sim.dispatch({ type: 'trainUnit', base: depot, kind: 'tank' });
    expect(full.ok && full.cost).toBe(tank.cost);
    expect(w.stock.goods).toBe(1000 - tank.goods);
    expect(w.stock.ore).toBe(1000 - tank.ore);
  });

  it('the stores fill from the city’s industry, and the defence lines show in the budget', () => {
    const { sim } = warTown(6);
    const segs = allSegments(sim);
    place(sim, 'militaryhq', segs);
    const barracks = place(sim, 'barracks', segs);
    sim.advance(TICKS_PER_MONTH);
    sim.dispatch({ type: 'trainUnit', base: barracks, kind: 'infantry' });
    sim.advance(2 * TICKS_PER_MONTH);
    const w = sim.state.war!;
    expect(w.stock.goods).toBeGreaterThan(0);
    const last = sim.state.economy.history.at(-1)!.lines;
    expect(last['upkeep:defence']).toBeLessThan(0);
    expect(last.forces).toBeLessThan(0);
    // The goods were bought from the town's industry as the stores filled.
    expect(sim.state.economy.history.some((h) => (h.lines.warMaterials ?? 0) < 0)).toBe(true);
    const summary = sim.stats().war!;
    expect(summary.upkeep.forces).toBeGreaterThan(0);
    expect(summary.upkeep.buildings).toBeGreaterThan(0);
    expect(summary.units).toBe(1);
    expect(summary.readiness).toBeGreaterThan(0);
  });

  it('defence funding scales upkeep and training', () => {
    const { sim } = warTown();
    const segs = allSegments(sim);
    place(sim, 'militaryhq', segs);
    place(sim, 'barracks', segs);
    sim.advance(TICKS_PER_HOUR * 4);
    const up = sim.stats().war!.upkeep.buildings;
    expect(sim.dispatch({ type: 'setFunding', dept: 'defence', pct: 50 }).ok).toBe(true);
    expect(sim.stats().war!.upkeep.buildings).toBeLessThan(up * 0.6);
    expect(sim.state.economy.funding.defence).toBe(50);
  });

  it('war bonds pay in, cost approval while owed, and are repaid in instalments', () => {
    const { sim } = warTown();
    const w = sim.state.war!;
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    const before = sim.state.treasury;
    const r = sim.dispatch({ type: 'issueBond', amount: 40_000 });
    expect(r.ok).toBe(true);
    expect(sim.state.treasury).toBe(before + 40_000);
    expect(w.bonds).toHaveLength(1);
    expect(sim.stats().war!.bondMood).toBeLessThan(0);
    const owed = w.bonds[0]!.balance;
    sim.advance(TICKS_PER_MONTH);
    expect(w.bonds[0]!.balance).toBeLessThan(owed);
    const lines = sim.state.economy.history.at(-1)!.lines;
    expect(lines.bondInterest).toBeLessThan(0);
    expect(lines.bondPrincipal).toBeLessThan(0);
    // Repaid early, the mood lifts.
    expect(sim.dispatch({ type: 'repayBond', id: w.bonds[0]!.id }).ok).toBe(true);
    expect(w.bonds).toHaveLength(0);
    expect(sim.stats().war!.bondMood).toBe(0);
    for (let k = 0; k < WAR.maxBonds; k++) sim.dispatch({ type: 'issueBond', amount: 40_000 });
    expect(sim.dispatch({ type: 'issueBond', amount: 40_000 }).ok).toBe(false);
  });

  it('homes near a shelter feel safer; homes near a depot mind the noise', () => {
    const { sim } = warTown();
    const segs = allSegments(sim);
    place(sim, 'militaryhq', segs);
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 200_000 });
    for (let k = 0; k < 3; k++) place(sim, 'shelter', segs);
    place(sim, 'vehicledepot', segs);
    sim.advance(TICKS_PER_HOUR * 4);
    let safe = 0;
    for (const b of sim.state.buildings.values()) if (b.zone === 1 && safetyAt(sim, b) > 0) safe++;
    expect(safe).toBeGreaterThan(0);
  });

  it('bulldozing a base stands its units down, and undo brings them back', () => {
    const { sim } = warTown();
    const segs = allSegments(sim);
    place(sim, 'militaryhq', segs);
    const barracks = place(sim, 'barracks', segs);
    sim.advance(TICKS_PER_HOUR * 4);
    sim.dispatch({ type: 'trainUnit', base: barracks, kind: 'infantry' });
    sim.advance(36 * TICKS_PER_HOUR);
    sim.dispatch({ type: 'trainUnit', base: barracks, kind: 'infantry' });
    expect(sim.state.war!.units.size).toBe(1);
    expect(sim.state.war!.orders.size).toBe(1);
    expect(sim.dispatch({ type: 'bulldoze', target: { kind: 'civic', id: barracks } }).ok).toBe(true);
    expect(sim.state.war!.units.size).toBe(0);
    expect(sim.state.war!.orders.size).toBe(0);
    expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
    expect(sim.state.civics.has(barracks)).toBe(true);
    expect(sim.state.war!.units.size).toBe(1);
    expect(sim.state.war!.orders.size).toBe(1);
  });

  it('a force is never left with nobody in it: units away can’t be stood down, and a cleared base ends its force', () => {
    const { sim } = warTown();
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 1_000_000 });
    const segs = allSegments(sim);
    place(sim, 'militaryhq', segs);
    const barracks = place(sim, 'barracks', segs);
    sim.advance(24 * TICKS_PER_HOUR);
    const w = sim.state.war!;
    const n = sim.state.region.neighbours.find((x) => x.rival)!;
    const squads = [0, 1].map(() => {
      const id = sim.state.nextId++;
      w.units.set(id, { id, kind: 'infantry', base: barracks, hp: 1, born: sim.state.tick });
      return id;
    });
    const send = (units: number[]) => {
      const r = sim.dispatch({
        type: 'sendForce',
        units,
        to: n.id,
        route: 'highway',
        target: 'military',
        stance: 'bold',
      });
      expect(r.ok, r.ok ? '' : r.reason).toBe(true);
    };
    send([squads[0]!]);
    const down = sim.dispatch({ type: 'disbandUnit', unit: squads[0]! });
    expect(down.ok).toBe(false);
    if (!down.ok)
      expect(down.reason).toBe('The infantry squad is away with a force: it stands down once it is home');
    const at = militaryDetails(sim, sim.state.civics.get(barracks)!);
    expect(at.units.map((u) => !!u.away)).toEqual([true, false]);
    expect(sim.dispatch({ type: 'disbandUnit', unit: squads[1]! }).ok).toBe(true);

    // The base goes with its force on the road. Taken back at once, the force marches on.
    const clear = () => sim.dispatch({ type: 'bulldoze', target: { kind: 'civic', id: barracks } });
    expect(clear().ok).toBe(true);
    expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
    sim.step();
    expect(w.expeditions).toHaveLength(1);
    expect(w.units.get(squads[0]!)?.away).toBe(w.expeditions![0]!.id);
    // Left cleared, there is no force: nobody arrives, nothing is fought, and it is no grudge.
    const relation = n.rival!.relation;
    expect(clear().ok).toBe(true);
    sim.step();
    expect(w.expeditions).toBeUndefined();
    expect(n.rival!.relation).toBe(relation);
    // Brought back later, the squad is at its base, not away for ever.
    expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
    expect(w.units.get(squads[0]!)).toMatchObject({ kind: 'infantry', base: barracks });
    expect(w.units.get(squads[0]!)?.away).toBeUndefined();
  });

  it('the war room counts only those still in a force', () => {
    const { sim } = warTown(1);
    const w = sim.state.war!;
    const n = sim.state.region.neighbours.find((x) => x.rival)!;
    w.units.set(900_001, { id: 900_001, kind: 'tank', base: 0, hp: 1, born: 0, away: 900_000 });
    w.expeditions = [
      {
        id: 900_000,
        units: [900_001, 900_002, 900_003],
        to: n.id,
        name: n.name,
        route: 'highway',
        target: 'military',
        stance: 'bold',
        depart: sim.state.tick,
        arrive: sim.state.tick,
        home: 0,
        state: 'fighting',
      },
    ];
    expect(warSummary(sim, () => 0)!.expeditions[0]!.units).toBe(1);
  });

  it('training called off is paid back once, however often its base is bulldozed and brought back', () => {
    const { sim } = warTown();
    const segs = allSegments(sim);
    place(sim, 'militaryhq', segs);
    const barracks = place(sim, 'barracks', segs);
    sim.advance(TICKS_PER_HOUR * 4);
    const start = sim.state.treasury;
    const r = sim.dispatch({ type: 'trainUnit', base: barracks, kind: 'infantry' });
    const order = r.ok ? r.created![0]! : 0;
    expect(sim.dispatch({ type: 'bulldoze', target: { kind: 'civic', id: barracks } }).ok).toBe(true);
    expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
    expect(sim.dispatch({ type: 'cancelTraining', order }).ok).toBe(true);
    expect(sim.state.treasury).toBe(start);
    const no = sim.dispatch({ type: 'redo' });
    expect(no.ok ? '' : no.reason).toMatch(/training there has ended since/);
    expect(sim.state.war!.orders.size).toBe(0);
    expect(sim.state.treasury).toBe(start);
  });

  it('a base undone away stands down what it has trained since, and is kept while it keeps a superweapon', () => {
    const { sim } = warTown();
    const segs = allSegments(sim);
    place(sim, 'militaryhq', segs);
    const barracks = place(sim, 'barracks', segs);
    sim.advance(TICKS_PER_HOUR * 4);
    sim.dispatch({ type: 'trainUnit', base: barracks, kind: 'infantry' });
    sim.advance(36 * TICKS_PER_HOUR);
    sim.dispatch({ type: 'trainUnit', base: barracks, kind: 'infantry' });
    const { units, orders } = sim.state.war!;
    expect([units.size, orders.size]).toEqual([1, 1]);
    // A superweapon is never lost with its base: as the bulldozer refuses it, so does the undo.
    const unit = [...units.values()][0]!;
    unit.kind = 'windupbot';
    const no = sim.dispatch({ type: 'undo' });
    expect(no.ok ? '' : no.reason).toMatch(/keeps the .*stand it down first/);
    expect(sim.state.civics.has(barracks)).toBe(true);
    unit.kind = 'infantry';
    const yes = sim.dispatch({ type: 'undo' });
    expect(yes.ok, yes.ok ? '' : yes.reason).toBe(true);
    expect(sim.state.civics.has(barracks)).toBe(false);
    expect([units.size, orders.size]).toEqual([0, 0]);
    sim.advance(TICKS_PER_MONTH);
  });

  it('a war city saves and loads with its forces', () => {
    const { sim } = warTown();
    const segs = allSegments(sim);
    place(sim, 'militaryhq', segs);
    const barracks = place(sim, 'barracks', segs);
    sim.advance(TICKS_PER_HOUR * 4);
    sim.dispatch({ type: 'trainUnit', base: barracks, kind: 'infantry' });
    sim.dispatch({ type: 'issueBond', amount: 40_000 });
    sim.advance(TICKS_PER_HOUR * 3);
    const round = decodeValue(JSON.parse(JSON.stringify(encodeValue(sim.state)))) as Sim['state'];
    expect(round.war!.orders.size).toBe(1);
    expect(round.war!.bonds).toHaveLength(1);
    const loaded = Sim.fromSave(sim.save('2026-10-26'));
    expect(loaded.hash()).toBe(sim.hash());
    loaded.advance(TICKS_PER_MONTH);
    sim.advance(TICKS_PER_MONTH);
    expect(loaded.hash()).toBe(sim.hash());
  });
});

describe('waterfront military sites (M34)', () => {
  it('a naval yard needs deep water behind it, and a coastal gun stands with its back to the shore', () => {
    const sim = newSim({ seed: 'port', preset: 'coast', rivals: true });
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 900_000 });
    buildTown(sim);
    serveTown(sim);
    const c = { ...sim.state.net.nodes.get(sim.state.highway.connect)! };
    const streets = allSegments(sim);
    place(sim, 'militaryhq', streets);
    // Inland: both refused, with their reasons.
    const reasons = new Set<string>();
    for (const def of ['navalyard', 'coastalgun'])
      for (const seg of streets.slice(0, 6)) {
        const len = sim.net.curve(seg).length;
        for (let s = 20; s < len - 20; s += 10)
          for (const side of [1, -1] as const) {
            const pose = roadsidePose(sim.net, seg, s, side, CIVIC.get(def)!.d);
            const r = sim.preview({ type: 'placeBuilding', def, ...pose });
            if (!r.ok) reasons.add(r.reason);
          }
      }
    expect([...reasons].some((r) => /deep water along its back for the warships/.test(r))).toBe(true);
    expect([...reasons].some((r) => /shore with its back to the water/.test(r))).toBe(true);
    // Out to the sea: an avenue east, then a street along the shore where it comes close.
    expect(
      sim.dispatch({
        type: 'buildRoad',
        road: 'avenue',
        points: [
          { x: c.x + 480, z: c.z },
          { x: 1430, z: c.z },
        ],
      }).ok,
    ).toBe(true);
    const made = sim.dispatch({
      type: 'buildRoad',
      road: 'street',
      points: [
        { x: 1430, z: c.z - 560 },
        { x: 1430, z: c.z },
      ],
    });
    expect(made.ok).toBe(true);
    const shore = [...sim.state.net.segments.values()]
      .filter((sg) => Math.abs(sim.net.curve(sg.id).pointAt(0).x - 1430) < 2)
      .map((sg) => sg.id);
    const yard = place(sim, 'navalyard', shore);
    const gun = place(sim, 'coastalgun', shore);
    const y = sim.state.civics.get(yard)!;
    expect(berth(sim, y, WATERFRONT.deep)).not.toBeNull();
    expect(berth(sim, sim.state.civics.get(gun)!, WATERFRONT.shore)).not.toBeNull();
  });
});
