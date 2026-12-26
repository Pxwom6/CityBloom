import { describe, expect, it } from 'vitest';
import { decodeSave, encodeSave } from '../../src/client/saves';
import { challengeFor, challengeOptions, LANDS_WEEK } from '../../src/data/challenges';
import { PARK, PARK_INFO, READY_COASTERS } from '../../src/data/park';
import { checkCommand } from '../../src/sim/commandCheck';
import type { Command, CommandOk } from '../../src/sim/commands';
import { checkInvariants } from '../../src/sim/invariants';
import { comers, funOf, gladToPay, worthOf } from '../../src/sim/park/crowd';
import {
  boxOf,
  fenceOf,
  fineKey,
  firstPath,
  frameOf,
  gateOf,
  isJoined,
  landKey,
  lineOf,
  passageOf,
  reachedPaths,
  snapTo,
  squaresOf,
  toPark,
  toWorld,
  whole,
  type ParkThing,
  type Turn,
} from '../../src/sim/park/plan';
import { simRefusal, type SharedRules, type Stakes } from '../../src/sim/rules';
import type { SaveFile } from '../../src/sim/save';
import { Sim } from '../../src/sim/sim';
import { monthlyRates } from '../../src/sim/systems/economy';
import { parkReport, parkUpkeep, repairPark } from '../../src/sim/systems/themePark';
import { TICKS_PER_HOUR, TICKS_PER_MONTH } from '../../src/sim/time';
import { buildTown, connectPoint, newSim, road } from '../helpers';

const packed = (sim: Sim): SaveFile => decodeSave(encodeSave(sim.save()));

/** A city with a long avenue, everything open and money no matter. */
function city(seed = 'zoo', sandbox = true) {
  const sim = newSim({ seed, sandbox });
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  sim.dispatch({ type: 'setWeather', seasons: false, intensity: 0 });
  const c = connectPoint(sim);
  road(sim, [c, { x: c.x + 620, z: c.z }], 'avenue');
  return sim;
}
const must = (sim: Sim, cmd: Command): CommandOk => {
  const dry = sim.preview(cmd);
  const r = sim.dispatch(cmd);
  if (!r.ok) throw new Error(`${cmd.type}: ${r.reason}`);
  expect(dry.ok && dry.cost).toBe(r.cost);
  checkInvariants(sim);
  return r;
};
/** A gate somewhere along the avenue, with as much of the field as there is room for. */
function withPark(sim = city()) {
  const c = connectPoint(sim);
  let best: { x: number; z: number; n: number } | null = null;
  for (let x = c.x + 80; x < c.x + 560; x += 20)
    for (const dz of [-20, 20]) {
      const r = sim.preview({ type: 'buildPark', x, z: c.z + dz });
      const n = r.ok ? (r.info!.squares as number[]).length : 0;
      if (n > (best?.n ?? 0)) best = { x, z: c.z + dz, n };
    }
  const r = must(sim, { type: 'buildPark', x: best!.x, z: best!.z });
  return { sim, gate: r.created![0]!, squares: best!.n };
}
/** Something on the first spot of the grid that takes it, from so far back. */
function put(sim: Sim, kind: ParkThing['kind'], ready?: string, turn: Turn = 0, back = 8): number {
  const info = READY_COASTERS.find((x) => x.id === ready);
  for (let v = back; v < 200; v += 4)
    for (const u0 of [-1, 1])
      for (let u = 0; u < 120; u += 4) {
        const at = snapTo({ kind, turn, w: info?.w, d: info?.d }, u * u0, v);
        const cmd = {
          type: 'placeRide',
          kind,
          u: at.x,
          v: at.z,
          turn,
          ...(info ? { coaster: { ready: info.id } } : {}),
        } as Command;
        const dry = sim.preview(cmd);
        if (dry.ok && dry.info!.joined) return must(sim, cmd).created![0]!;
      }
  throw new Error(`nowhere for ${kind}`);
}
/** The field made as big as the ground lets it, that many squares to each side and back. */
function grow(sim: Sim, wide: number, deep: number): void {
  for (let ring = 0; ring < 8; ring++) {
    const squares: number[] = [];
    for (let j = 0; j < deep; j++) for (let i = -wide; i < wide; i++) squares.push(landKey(i, j));
    if (!sim.dispatch({ type: 'paintPark', on: true, squares }).ok) return;
  }
}

describe('the park’s own metres', () => {
  it('go to the world and back, with the road at the front', () => {
    const f = { x: 500, z: 700, angle: 0.7 };
    for (const [u, v] of [
      [0, 0],
      [31, 12],
      [-40, 90],
    ] as const) {
      const w = toWorld(f, u, v);
      const p = toPark(f, w.x, w.z);
      expect(p.x).toBeCloseTo(u, 9);
      expect(p.z).toBeCloseTo(v, 9);
    }
  });

  it('keep every site on the grid, whichever way it is turned', () => {
    for (const { id } of PARK_INFO)
      for (const turn of [0, 1, 2, 3] as const) {
        const at = snapTo({ kind: id, turn }, 13.7, 45.2);
        const b = boxOf({ kind: id, u: at.x, v: at.z, turn });
        for (const m of [b.u0, b.u1, b.v0, b.v1]) expect(Math.abs(m % 4), `${id} ${turn}`).toBe(0);
        expect(squaresOf(b).length * 16).toBe((b.u1 - b.u0) * (b.v1 - b.v0));
      }
  });

  it('fence a field in, with a gap for the gate', () => {
    const land = new Uint8Array(1024);
    for (const i of [-1, 0]) for (const j of [0, 1]) land[landKey(i, j)] = 1;
    const fence = fenceOf(land);
    const long = fence.reduce((n, [a, b, c, d]) => n + Math.abs(a - c) + Math.abs(b - d), 0);
    expect(long).toBe(32 * 4 - 16);
    expect(whole(land).size).toBe(4);
    land[landKey(5, 5)] = 1;
    expect(whole(land).size).toBe(4);
  });

  it('make one path of a wobbly line, with no corner cut', () => {
    const line = lineOf([
      { x: 1, z: 9 },
      { x: 19, z: 27 },
    ]);
    // From (0, 2) to (4, 6): every step is to a square beside the last.
    expect(line).toContain(fineKey(0, 2));
    expect(line).toContain(fineKey(4, 6));
    expect(line.length).toBe(9);
  });
});

describe('a park is built', () => {
  it('with its gate at the road and a field behind it', () => {
    const { sim, gate, squares } = withPark();
    const { park } = sim.state;
    expect(squares).toBe(30);
    const f = frameOf(park)!;
    // The front is at the road's edge, and the field goes away from it.
    const front = sim.net.nearestSegment(f, 40)!;
    expect(front.d).toBeCloseTo(sim.net.halfWidth(front.seg) + 0.5, 6);
    const back = toWorld(f, 0, 40);
    expect(sim.net.nearestSegment(back, 80)!.d).toBeGreaterThan(front.d + 30);
    expect(gateOf(park)!.id).toBe(gate);
    expect(firstPath(park!.land).every((k) => park!.paths[k])).toBe(true);
    expect(sim.dispatch({ type: 'buildPark', x: f.x, z: f.z })).toMatchObject({ ok: false });
  });

  it('and nothing of the city gets in: no road, no house, no school, and no spade', () => {
    const { sim } = withPark();
    const f = frameOf(sim.state.park)!;
    const [a, b] = [toWorld(f, -70, 40), toWorld(f, 70, 40)];
    expect(sim.preview({ type: 'buildRoad', road: 'street', points: [a, b] })).toMatchObject({
      ok: false,
      reason: 'The theme park is there',
    });
    const mid = toWorld(f, 0, 40);
    const before = sim.terrain.heightAt(mid.x, mid.z);
    sim.dispatch({ type: 'terraform', mode: 'raise', points: [mid], radius: 24 });
    expect(sim.terrain.heightAt(mid.x, mid.z)).toBe(before);
    // Lots along the avenue in front of it can't be built on.
    for (const blk of sim.state.net.blocks.values())
      for (let i = 0; i < blk.valid.length; i++) {
        if (!blk.valid[i]) continue;
        const r = sim.net.cellRect(blk.id, i);
        const p = toPark(f, r.x, r.z);
        const k = landKey(Math.floor(p.x / 16), Math.floor(p.z / 16));
        expect(k >= 0 && sim.state.park!.land[k] === 1).toBe(false);
      }
  });

  it('opens at a thousand residents, the tutorial’s last step, and in no weekly challenge at any size', () => {
    /** A long road and money enough: is there to be a park, once so many live here? */
    const asked = (sim: Sim, peak: number) => {
      const c = connectPoint(sim);
      road(sim, [c, { x: c.x + 420, z: c.z }], 'avenue');
      sim.state.progress.peak = peak;
      sim.state.treasury = 100_000;
      const r = sim.preview({ type: 'buildPark', x: c.x + 200, z: c.z + 20 });
      return r.ok ? 'yes' : r.reason;
    };
    expect(asked(newSim({ seed: 'zoo' }), 999)).toBe('Unlocks at 1,000 residents');
    expect(asked(newSim({ seed: 'zoo' }), 1_000)).toBe('yes');
    // (The board's runs are made and played again without one: it can't open earlier there than it did.)
    for (const week of [LANDS_WEEK - 1, LANDS_WEEK])
      for (const peak of [1_000, 6_000])
        expect(asked(Sim.create(challengeOptions(challengeFor(week), 'Challenge town')), peak)).toBe(
          'No theme park in this challenge',
        );
  });

  it('refuses a scenario, a quick match and a village', () => {
    const sim = newSim({ seed: 'zoo' });
    const c = connectPoint(sim);
    road(sim, [c, { x: c.x + 420, z: c.z }], 'avenue');
    expect(sim.preview({ type: 'buildPark', x: c.x + 200, z: c.z + 20 })).toMatchObject({
      ok: false,
      reason: 'Unlocks at 1,000 residents',
    });
    sim.state.options.match = { growth: 2 } as NonNullable<typeof sim.state.options.match>;
    expect(sim.preview({ type: 'buildPark', x: c.x + 200, z: c.z + 20 })).toMatchObject({
      ok: false,
      reason: 'No theme park in a quick match',
    });
  });

  it('grows and shrinks a square at a time, all in one piece', () => {
    const { sim } = withPark();
    const n = () => sim.state.park!.land.reduce((a, b) => a + b, 0);
    expect(sim.dispatch({ type: 'paintPark', on: true, squares: [landKey(12, 12)] })).toMatchObject({
      ok: false,
    });
    const at = [landKey(-1, 5), landKey(0, 5)];
    const r = must(sim, { type: 'paintPark', on: true, squares: at });
    expect(r.cost).toBe(2 * PARK.square);
    expect(n()).toBe(32);
    must(sim, { type: 'paintPark', on: false, squares: at });
    expect(n()).toBe(30);
    // Not the squares the gate stands in, nor one that would leave others behind.
    expect(sim.dispatch({ type: 'paintPark', on: false, squares: [landKey(0, 0)] })).toMatchObject({
      ok: false,
    });
  });
});

describe('what stands in it', () => {
  it('goes on the grass, on nothing else, and gets its own path', () => {
    const { sim } = withPark();
    const id = must(sim, { type: 'placeRide', kind: 'carousel', u: 24, v: 40, turn: 0 }).created![0]!;
    const t = sim.state.park!.things.get(id)!;
    expect(isJoined(t, reachedPaths(sim.state.park!))).toBe(true);
    expect(sim.preview({ type: 'placeRide', kind: 'slide', u: 26, v: 42, turn: 0 })).toMatchObject({
      ok: false,
      reason: 'The carousel is there already',
    });
    expect(sim.preview({ type: 'placeRide', kind: 'slide', u: 90, v: 42, turn: 0 })).toMatchObject({
      ok: false,
      reason: 'Inside the fence, please: move it, or make the park bigger',
    });
    expect(sim.preview({ type: 'placeRide', kind: 'bench', u: 2, v: 6, turn: 0 })).toMatchObject({
      ok: false,
      reason: 'Leave the way in free',
    });
    // Moved free of charge but for the path; taken away it pays all of it back while the month lasts, half after.
    must(sim, { type: 'moveRide', id, u: -24, v: 40, turn: 1 });
    expect(sim.state.park!.things.get(id)).toMatchObject({ u: -24, v: 40, turn: 1 });
    expect(sim.preview({ type: 'removeRide', id })).toMatchObject({ ok: true, cost: -18_000 });
    sim.advance(TICKS_PER_MONTH);
    expect(must(sim, { type: 'removeRide', id }).cost).toBe(-9_000);
  });

  it('may be one of three coasters, with room to walk under the high bits', () => {
    const { sim } = withPark();
    grow(sim, 6, 9);
    // (Behind the paved square, which would lie under all of its high bit.)
    const id = put(sim, 'coaster', 'caterpillar', 0, 60);
    const t = sim.state.park!.things.get(id)!;
    expect(t).toMatchObject({ look: 'caterpillar', called: [2, 2], rev: 0 });
    expect(t.cost).toBeGreaterThan(20_000);
    expect(t.fun).toBeGreaterThan(20);
    const way = passageOf(t);
    const low = [...way].find(([, [y]]) => y < 2)![0];
    expect(sim.dispatch({ type: 'paintPath', on: true, squares: [low] }).ok).toBe(false);
    const high = [...way].filter(([k, [y]]) => y > 3.6 && !sim.state.park!.paths[k]);
    expect(high.length).toBeGreaterThan(2);
    must(sim, { type: 'paintPath', on: true, squares: [high[0]![0]] });
    // Other colours, another name, and not from an old copy of it.
    must(sim, { type: 'setCoaster', id, rev: 0, look: 'noodle', called: [4, 7] });
    expect(sim.dispatch({ type: 'setCoaster', id, rev: 0, look: 'dipper' })).toMatchObject({ ok: false });
    expect(sim.state.park!.things.get(id)).toMatchObject({ look: 'noodle', called: [4, 7], rev: 1 });
  });

  it('every kind of thing finds a place in a big field', () => {
    const { sim } = withPark();
    grow(sim, 8, 12);
    put(sim, 'coaster', 'caterpillar');
    for (const i of PARK_INFO) put(sim, i.id);
    const report = parkReport(sim)!;
    expect(report.things.filter((t) => !t.joined)).toEqual([]);
  });
});

describe('a day at the park', () => {
  function busy() {
    const { sim, gate } = withPark();
    for (const k of ['carousel', 'teacups', 'slide', 'popcorn', 'icecream', 'bench'] as const) put(sim, k);
    sim.state.totals.population = 12_000;
    sim.advance(TICKS_PER_HOUR);
    return { sim, gate };
  }

  it('guests come, pay, and are counted in the books', () => {
    const { sim } = busy();
    const { now } = sim.state.park!;
    expect(now.guests).toBeGreaterThan(30);
    expect(now.tickets).toBe(now.guests * PARK.price.first);
    expect(now.stalls).toBeGreaterThan(0);
    const rates = monthlyRates(sim);
    expect(rates.park).toBe(now.tickets + now.stalls);
    expect(rates.parkCare).toBeLessThan(0);
    expect(sim.state.park!.opened).toBeGreaterThan(0);
  });

  it('nobody comes when it is shut, when its road is gone, or for a bench', () => {
    const { sim } = busy();
    const open = parkUpkeep(sim.state);
    must(sim, { type: 'setPark', open: false });
    expect(sim.state.park!.now.guests).toBe(0);
    expect(parkReport(sim)!.why).toBe('shut');
    expect(parkUpkeep(sim.state)).toBe(open * PARK.shut);
    must(sim, { type: 'setPark', open: true });
    expect(sim.state.park!.now.guests).toBeGreaterThan(0);
    const f = frameOf(sim.state.park)!;
    sim.dispatch({
      type: 'bulldoze',
      target: { kind: 'segment', id: sim.net.nearestSegment(f, 40)!.seg },
    });
    sim.advance(TICKS_PER_HOUR);
    expect(sim.state.park!.now.guests).toBe(0);
    expect(parkReport(sim)!.why).toBe('road');
  });

  it('the best price is a little under what it is worth', () => {
    for (const fun of [40, 120, 240]) {
      const worth = worthOf(fun);
      let [best, most] = [0, 0];
      for (let p = 0; p <= 40; p++)
        if (p * gladToPay(p, fun) > most) [best, most] = [p, p * gladToPay(p, fun)];
      expect(best / worth, `${fun}`).toBeGreaterThan(0.75);
      expect(best / worth, `${fun}`).toBeLessThan(1.05);
      expect(gladToPay(worth * 2, fun)).toBeLessThan(0.2);
    }
  });

  it('a second of a kind is worth half, and rain sends some home', () => {
    const one = { kind: 'carousel' } as ParkThing;
    expect(funOf([one, one, one])).toBe(16 + 8 + 4);
    const o = { price: 8, population: 20_000, sky: 1, care: 1 };
    expect(comers([one], { ...o, sky: 0.4 }).guests).toBeLessThan(comers([one], o).guests);
    expect(comers([{ kind: 'bench' } as ParkThing], o).guests).toBe(0);
  });
});

describe('undo, a save and a shared city', () => {
  it('undo takes each step back to the bit, and redo does it again', () => {
    const sim = city();
    const steps: string[] = [sim.hash()];
    const { gate } = withPark(sim);
    steps.push(sim.hash());
    must(sim, { type: 'placeRide', kind: 'carousel', u: 24, v: 40, turn: 0 });
    steps.push(sim.hash());
    must(sim, { type: 'paintPark', on: true, squares: [landKey(0, 5), landKey(1, 5)] });
    steps.push(sim.hash());
    must(sim, { type: 'paintPath', on: true, squares: [fineKey(-6, 8), fineKey(-7, 8)] });
    steps.push(sim.hash());
    must(sim, { type: 'removeRide', id: gate });
    expect(sim.state.park).toBeUndefined();
    steps.push(sim.hash());
    const forward = [...steps];
    steps.pop();
    while (steps.length) {
      expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
      checkInvariants(sim);
      expect(sim.hash(), `${steps.length}`).toBe(steps.pop());
    }
    expect(sim.state.park).toBeUndefined();
    for (const h of forward.slice(1)) {
      expect(sim.dispatch({ type: 'redo' }).ok).toBe(true);
      expect(sim.hash()).toBe(h);
    }
  });

  it('a save plays on to the same city', () => {
    const { sim } = withPark();
    grow(sim, 6, 9);
    put(sim, 'coaster', 'caterpillar', 0);
    put(sim, 'teacups');
    sim.state.totals.population = 9_000;
    sim.advance(TICKS_PER_HOUR * 3);
    const back = Sim.fromSave(packed(sim));
    expect(back.hash()).toBe(sim.hash());
    sim.advance(TICKS_PER_MONTH);
    back.advance(TICKS_PER_MONTH);
    expect(back.hash()).toBe(sim.hash());
  });

  it('a city without one has no such key, and what is no park is dropped', () => {
    const sim = city();
    sim.advance(TICKS_PER_MONTH);
    expect('park' in sim.state).toBe(false);
    expect(monthlyRates(sim)).not.toHaveProperty('park');
    expect(repairPark({ things: [], land: 1 })).toBeUndefined();
    const { sim: with1 } = withPark();
    const id = put(with1, 'teacups');
    const p = with1.state.park!;
    // A stranger's save: a ride worth a fortune, one that isn't there, a second gate, a price from the moon.
    p.things.get(id)!.cost = 1e9;
    p.things.set(9001, { ...p.things.get(id)!, id: 9001, kind: 'volcano' as ParkThing['kind'] });
    p.things.set(9002, { ...gateOf(p)!, id: 9002 });
    gateOf(p)!.price = 1e6;
    const r = repairPark(p)!;
    expect([...r.things.values()].map((t) => t.kind)).toEqual(['gate', 'teacups']);
    expect(r.things.get(id)!.cost).toBe(16_000);
    expect(gateOf(r)!.price).toBe(PARK.price.first);
  });

  it('what a friend sends is checked and capped', () => {
    const bad: unknown[] = [
      { type: 'placeRide', kind: 'volcano', u: 0, v: 40, turn: 0 },
      { type: 'placeRide', kind: 'carousel', u: 0.5, v: 40, turn: 0 },
      { type: 'placeRide', kind: 'carousel', u: 0, v: 4e9, turn: 0 },
      { type: 'placeRide', kind: 'coaster', u: 0, v: 40, turn: 0 },
      { type: 'placeRide', kind: 'coaster', u: 0, v: 40, turn: 0, coaster: { ready: '__proto__' } },
      { type: 'paintPark', on: true, squares: Array.from({ length: 5000 }, (_, i) => i) },
      { type: 'paintPath', on: true, squares: [-1] },
      { type: 'setPark', price: 1e6 },
      { type: 'setPark' },
      { type: 'setCoaster', id: 3, rev: 0 },
      { type: 'setCoaster', id: 3, rev: 0, called: [99, 0] },
    ];
    for (const cmd of bad)
      expect(checkCommand(cmd), JSON.stringify(cmd).slice(0, 90)).toHaveProperty('problem');
    const ring = { ...READY_COASTERS[0]!.ring, evil: 'x'.repeat(1000) };
    const ok = checkCommand({
      type: 'placeRide',
      kind: 'coaster',
      u: 0,
      v: 40,
      turn: 0,
      coaster: { ring, look: 'dipper', name: 'something rude' },
      more: 1,
    });
    expect(JSON.stringify(ok)).not.toMatch(/evil|rude|more/);
  });

  it('a guest needs the host’s word to take somebody else’s ride away, or to set the price', () => {
    const rules: SharedRules = { host: 1, perms: { 2: [] }, spendLimit: null };
    // (5 is the guest's own gate, and 7 a friend's ride behind it.)
    const stakes: Stakes = {
      builder: (id) => (id === 7 ? 1 : 2),
      within: (id) => (id === 5 ? [5, 7, 8] : [id]),
      road: () => undefined,
      movesRules: () => false,
      cost: 0,
    };
    const no = (cmd: Command) => simRefusal(rules, 2, cmd, stakes);
    expect(no({ type: 'removeRide', id: 7 })).toMatch(/let you take down what others built/);
    expect(no({ type: 'removeRide', id: 8 })).toBeNull();
    expect(no({ type: 'removeRide', id: 5 })).toMatch(/let you take down what others built/);
    expect(no({ type: 'moveRide', id: 7, u: 0, v: 40, turn: 0 })).toMatch(/let you move what others built/);
    expect(no({ type: 'setCoaster', id: 7, rev: 0, look: 'noodle' })).toMatch(/change a coaster others/);
    expect(no({ type: 'setPark', price: 9 })).toMatch(/prices/);
    expect(no({ type: 'placeRide', kind: 'slide', u: 0, v: 40, turn: 0 })).toBeNull();
    expect(no({ type: 'paintPath', on: false, squares: [4] })).toMatch(/take up the park/);
  });
});

describe('beside a town', () => {
  it('homes near it like it, and visitors come from out of town', () => {
    const sim = newSim({ seed: 'zoo', sandbox: true });
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    buildTown(sim, { length: 420, streets: 2 });
    sim.advance(TICKS_PER_MONTH * 4);
    const twin = Sim.fromSave(packed(sim));
    const c = connectPoint(sim);
    let built = false;
    for (let x = c.x + 40; x < c.x + 420 && !built; x += 20)
      for (const dz of [-20, 20]) built ||= sim.dispatch({ type: 'buildPark', x, z: c.z + dz }).ok;
    expect(built).toBe(true);
    for (const k of ['carousel', 'slide', 'popcorn'] as const) put(sim, k);
    sim.advance(TICKS_PER_MONTH);
    twin.advance(TICKS_PER_MONTH);
    expect(sim.state.tourism.visitors).toBeGreaterThan(twin.state.tourism.visitors);
  });
});
