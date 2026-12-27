import { beforeAll, describe, expect, it } from 'vitest';
import { decodeSave, encodeSave } from '../src/client/saves';
import { ClientWorld } from '../src/client/world';
import { HIGH } from '../src/data/highStreet';
import { ZONE_R } from '../src/data/zones';
import type { Command, CommandOk } from '../src/sim/commands';
import { checkInvariants } from '../src/sim/invariants';
import { roomRefusal } from '../src/sim/rules';
import { SAVE_VERSION, type SaveFile } from '../src/sim/save';
import { Sim } from '../src/sim/sim';
import { checksum } from '../src/sim/sync';
import { attachmentOf, MatchRound } from '../src/sim/systems/commute';
import { highChoices, stretchAt, type HighStreet, type Stretch } from '../src/sim/systems/highStreet';
import { highPieces } from '../src/sim/systems/highWays';
import { kerbOf } from '../src/sim/systems/kerbs';
import { coverageNear } from '../src/sim/systems/services';
import { route } from '../src/sim/systems/vehicles';
import { TICKS_PER_HOUR, TICKS_PER_MONTH } from '../src/sim/time';
import { accessOf, BState, type Building } from '../src/sim/world/buildings';
import { stemOf } from '../src/sim/world/streetNames';
import { avenue, highTown, pieceAt } from './highTown';
import { connectPoint, newSim, placeAlong, road, roadsidePose } from './helpers';

/**
 * The High Street's rules (docs/plans/high-street.md): which street can be one, what each step costs and who pays it
 * once, and a street closed to cars: how everybody gets round it, that nobody is ever cut off, and what is left of it by
 * undo, a bulldozer, a flood, a save and a friend.
 */

let file: Uint8Array;
beforeAll(() => {
  file = encodeSave(highTown().save());
}, 120_000);

/** The town, opened again. (Unlocked: it has half the residents a High Street wants.) */
function open(sandbox = false): Sim {
  const sim = Sim.fromSave(decodeSave(file));
  sim.testMode = true;
  sim.state.options.sandbox = sandbox;
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  return sim;
}
const must = (sim: Sim, cmd: Command, by = 0): CommandOk => {
  const before = checksum(sim);
  const dry = sim.preview(cmd, by);
  expect(checksum(sim)).toBe(before);
  const was = sim.state.treasury;
  const r = sim.dispatch(cmd, by);
  if (!r.ok) throw new Error(`${cmd.type}: ${r.reason}`);
  // What it was said to cost, it costs; and that is what goes from the town's money.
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
/** The piece in the middle of the shops. */
const spot = (sim: Sim): number => avenue(sim)[1]!;
const found = (sim: Sim): number[] => {
  must(sim, { type: 'highStreet', step: 1, seg: spot(sim) });
  return highPieces(sim.state);
};
const close = (sim: Sim): number[] => {
  const segs = found(sim);
  must(sim, { type: 'highStreet', step: 2 });
  return segs;
};
const shut = (sim: Sim): number[] => [...(sim.graph().high?.shut ?? [])].sort((a, b) => a - b);
const live = (sim: Sim): Building[] =>
  [...sim.state.buildings.values()].filter((b) => b.state === BState.Active);
/** The houses whose door is on it. */
const along = (sim: Sim, segs: readonly number[]): Building[] =>
  live(sim).filter((b) => segs.includes(accessOf(sim, b)?.seg ?? -1));
const rounds = (sim: Sim, n = 8): void => {
  for (let i = 0; i < n; i++) new MatchRound(sim).finish();
};
/** Everywhere a car can get to from the highway, by the arrows, and back again. */
function driven(sim: Sim): (node: number) => boolean {
  const g = sim.graph();
  const closed = g.high?.shut ?? new Set<number>();
  const reach = (back: boolean) => {
    const start = g.index.get(sim.state.highway.connect)!;
    const seen = new Set([start]);
    for (const u of seen)
      for (let k = 0; k < g.seg.length; k++) {
        const [a, b] = back ? [g.to[k]!, g.from[k]!] : [g.from[k]!, g.to[k]!];
        if (a === u && g.cost[k]! < Infinity && !closed.has(g.seg[k]!)) seen.add(b);
      }
    return seen;
  };
  const [out, home] = [reach(false), reach(true)];
  return (n) => out.has(n) && home.has(n);
}
/** Houses that no car can come to and go from. */
const cutOff = (sim: Sim): number => {
  const ok = driven(sim);
  return live(sim).filter((b) => {
    const at = attachmentOf(sim, sim.graph(), b);
    return !at || !ok(at.node);
  }).length;
};
const station = (sim: Sim, def: string) => [...sim.state.civics.values()].find((c) => c.def === def)!;

describe('which street can be the High Street', () => {
  it('the one pointed at, and what goes on from it by the same name; not the way into town', () => {
    const sim = open();
    const [first, ...rest] = avenue(sim);
    expect(stretchAt(sim, first!)).toMatchObject({
      no: 'Everybody drives in here: pick a street further in',
    });
    const st = stretchAt(sim, rest[0]!) as Stretch;
    expect(st.segs).toEqual([...st.segs].sort((a, b) => a - b));
    expect(st.segs).toContain(rest[0]);
    expect(st.long).toBeGreaterThan(HIGH.long[0]);
    expect(st.long).toBeLessThanOrEqual(HIGH.long[1]);
    expect(st.shops).toBeGreaterThanOrEqual(HIGH.shops);
    expect(new Set(st.segs.map((id) => sim.net.segment(id).name)).size).toBe(1);
    // The rest of it goes on past its end: a street of that name with cars on it.
    expect(rest.some((id) => !st.segs.includes(id))).toBe(true);
  });

  it('not a highway, a dirt road, a road with houses that need theirs, or one with a bus stop or a tram', () => {
    const sim = open();
    const of = (id: number) => {
      const r = stretchAt(sim, id);
      return 'no' in r ? r.no : 'yes';
    };
    expect(of(sim.state.highway.segment)).toMatch(/Nobody strolls along a|Everybody drives in/);
    expect(of(station(sim, 'firestation').access!.seg)).toBe('The fire station needs this road');
    expect(of(999_999)).toBe('No road here');
    const [, a] = avenue(sim);
    const p = sim.net.curve(a!).pointAt(sim.net.curve(a!).length / 2);
    must(sim, { type: 'placeStop', x: p.x, z: p.z });
    expect(of(a!)).toBe('The bus stops here: move the stop round the corner first');
    must(sim, { type: 'undo' });
    must(sim, { type: 'setTram', seg: a!, on: true });
    expect(of(a!)).toBe('The tram runs here');
    must(sim, { type: 'undo' });
    expect(of(a!)).toBe('yes');
    const c = connectPoint(sim);
    road(sim, [{ x: c.x + 384, z: c.z - 160 }, { x: c.x + 470, z: c.z - 160 }], 'dirt'); // prettier-ignore
    expect(of(pieceAt(sim, 430, -160))).toBe('A High Street has pavements: make this one a street first');
  });

  it('not the only way to anywhere: a road behind it first', () => {
    const sim = open();
    // The lane and the road the works stand on, taken away between the second street and the third.
    for (const id of [pieceAt(sim, 240, -160), pieceAt(sim, 240, 230)])
      must(sim, { type: 'bulldoze', target: { kind: 'segment', id } });
    const only = stretchAt(sim, pieceAt(sim, 216, 0));
    expect(only).toMatchObject({ no: 'Cars have no other way round: build a road behind it first' });
    // And a lane is all it takes.
    const c = connectPoint(sim);
    road(sim, [{ x: c.x + 192, z: c.z - 160 }, { x: c.x + 288, z: c.z - 160 }]); // prettier-ignore
    expect(stretchAt(sim, pieceAt(sim, 216, 0))).not.toHaveProperty('no');
  });

  it('nor by arrows alone: a way round that runs one way is only half of one', () => {
    const sim = open();
    must(sim, { type: 'bulldoze', target: { kind: 'segment', id: pieceAt(sim, 240, 230) } });
    expect(stretchAt(sim, pieceAt(sim, 216, 0))).not.toHaveProperty('no');
    must(sim, { type: 'setOneWay', seg: pieceAt(sim, 240, -160), dir: 1 });
    expect(stretchAt(sim, pieceAt(sim, 216, 0))).toMatchObject({ no: /no other way round/ });
  });

  it('a dead end as well, and says that an engine turns round at the end of it', () => {
    const sim = open();
    const last = avenue(sim).at(-1)!;
    const { here } = highChoices(sim, last);
    expect(here).toMatchObject({ nowhere: true });
    expect(highChoices(sim, spot(sim)).here).toMatchObject({ nowhere: false });
    must(sim, { type: 'highStreet', step: 1, seg: last });
    must(sim, { type: 'highStreet', step: 2 });
    const { nowhere } = sim.graph().high!;
    const { b } = sim.net.segment(last);
    const end = sim.net.segmentsAt(b).length === 1;
    expect([...nowhere]).toEqual([[last, [!end, end]]]);
    // The page knows it too, by itself.
    const world = new ClientWorld(sim.snapshot());
    expect(world.leadsNowhere(last)).toEqual([!end, end]);
    // Joined to another road it leads somewhere.
    const p = sim.net.node(end ? b : sim.net.segment(last).a);
    const c = connectPoint(sim);
    road(sim, [{ x: p.x, z: p.z }, { x: p.x, z: c.z - 160 }, { x: c.x + 384, z: c.z - 160 }]); // prettier-ignore
    expect(sim.graph().high!.nowhere.size).toBe(0);
  });

  it('nor a busy one, when the way round is too narrow for its cars: it says which road to widen', () => {
    const sim = open();
    must(sim, { type: 'bulldoze', target: { kind: 'segment', id: pieceAt(sim, 240, 230) } });
    const round = [pieceAt(sim, 192, -80), pieceAt(sim, 240, -160), pieceAt(sim, 288, -80)];
    const busy = (cars: number) => {
      for (const id of avenue(sim)) sim.state.traffic.set(id, cars);
      return stretchAt(sim, pieceAt(sim, 216, 0)) as Stretch & { no?: string; narrow?: number };
    };
    // Fewer cars, or, one after another, the roads it names made wider.
    expect(busy(900)).not.toHaveProperty('no');
    const said: number[] = [];
    for (let i = 0; i < 4; i++) {
      const { no, narrow } = busy(3_500);
      if (!no) break;
      const by = sim.net.segment(narrow!).name;
      expect(no).toBe(`That one would jam ${by}: 3,500 cars a day would go round by it. Make it wider first`);
      expect(round).toContain(narrow);
      expect(said).not.toContain(narrow);
      said.push(narrow!);
      must(sim, { type: 'upgradeRoad', seg: narrow!, road: 'avenue' });
    }
    expect(said.length).toBeGreaterThan(0);
    expect(busy(3_500)).not.toHaveProperty('no');
  });

  it('nor when the way round is a long one', () => {
    const sim = open();
    for (const id of [pieceAt(sim, 240, -160), pieceAt(sim, 240, 230)])
      must(sim, { type: 'bulldoze', target: { kind: 'segment', id } });
    // A track out into the country and back again: a kilometre for a hundred metres.
    const c = connectPoint(sim);
    const far = [[192, -160], [192, -560], [288, -560], [288, -160]] as const; // prettier-ignore
    for (let i = 0; i < 3; i++)
      road(sim, [far[i]!, far[i + 1]!].map(([x, z]) => ({ x: c.x + x, z: c.z + z })), 'dirt'); // prettier-ignore
    for (const id of avenue(sim)) sim.state.traffic.set(id, 400);
    expect(stretchAt(sim, pieceAt(sim, 216, 0))).toMatchObject({
      no: 'That one would send 400 cars a day a long way round: build them a shorter one behind it first',
    });
    // For next to nobody it will do.
    for (const id of avenue(sim)) sim.state.traffic.set(id, 60);
    expect(stretchAt(sim, pieceAt(sim, 216, 0))).not.toHaveProperty('no');
  });

  it('from three thousand residents, with shops on it, and once', () => {
    const sim = open();
    const small = Sim.fromSave(decodeSave(file));
    small.state.options.sandbox = false;
    small.state.unlockAll = false;
    small.state.progress.peak = 0;
    expect(why(small, { type: 'highStreet', step: 1, seg: spot(small) })).toBe(
      'A town has a High Street from 3,000 residents',
    );
    for (const b of live(sim).filter((x) => x.zone !== ZONE_R))
      sim.dispatch({ type: 'bulldoze', target: { kind: 'building', id: b.id } });
    expect(why(sim, { type: 'highStreet', step: 1, seg: spot(sim) })).toBe(
      'No shops here: a High Street has at least 3',
    );
    const other = open();
    const segs = found(other);
    const { name } = other.net.segment(segs[0]!);
    expect(why(other, { type: 'highStreet', step: 1, seg: avenue(other).at(-1)! })).toBe(
      `This town has its High Street: ${name}`,
    );
  });

  it('none in a match, a scenario being played or the map editor', () => {
    for (const [set, no] of [
      [(s: Sim) => (s.state.options.match = { growth: 1, unlock: 1, funds: 1 } as never), /quick match/],
      [(s: Sim) => (s.state.scenario = { id: 'x', status: 'playing' } as never), /scenario/],
      [(s: Sim) => (s.state.options.editor = true), /map/],
    ] as const) {
      const sim = open();
      set(sim);
      const r = sim.preview({ type: 'highStreet', step: 1, seg: spot(sim) });
      expect(r.ok ? 'done' : r.reason).toMatch(no);
    }
  });
});

describe('the streets that would do, for whoever looks for one', () => {
  const ask = (sim: Sim, seg?: number) => {
    const before = checksum(sim);
    const r = highChoices(sim, seg);
    expect(checksum(sim)).toBe(before);
    return r;
  };

  it('each can be the High Street, has its shops and its name, and is shown once', () => {
    const sim = open();
    const { here, others } = ask(sim);
    expect(here).toBeNull();
    expect(others.length).toBeGreaterThan(0);
    const seen = new Set<number>();
    for (const o of others) {
      expect(stretchAt(sim, o.seg)).toMatchObject({ segs: o.segs, shops: o.shops });
      expect(o.name).toBe(sim.net.segment(o.segs[0]!).name);
      expect(o.shops).toBeGreaterThanOrEqual(HIGH.shops);
      // Its middle is on it.
      expect(o.segs).toContain(sim.net.nearestSegment(o, 1)?.seg);
      for (const id of o.segs) {
        expect(seen.has(id)).toBe(false);
        seen.add(id);
      }
    }
    // The liveliest first.
    expect(others.map((o) => o.shops)).toEqual(others.map((o) => o.shops).sort((a, b) => b - a));
    expect(others[0]!.segs.some((id) => avenue(sim).includes(id))).toBe(true);
  });

  it('and of the one that is pointed at: that it would do, or what is in the way', () => {
    const sim = open();
    expect(ask(sim, spot(sim)).here).toMatchObject({ segs: (stretchAt(sim, spot(sim)) as Stretch).segs });
    const no = ask(sim, avenue(sim)[0]!);
    expect(no.here).toMatchObject({ no: 'Everybody drives in here: pick a street further in' });
    expect(no.others.length).toBeGreaterThan(0);
    // Homes only: how many shops it is short of, by the same words as the order.
    const quiet = pieceAt(sim, 240, -160);
    const { here } = ask(sim, quiet);
    if (here && 'no' in here) expect(why(sim, { type: 'highStreet', step: 1, seg: quiet })).toBe(here.no);
    expect(ask(sim, 999_999).here).toMatchObject({ no: 'No road here' });
  });

  it('none once there is one; and the page hears how many of its steps are paid for', () => {
    const sim = open();
    expect(sim.stats().highStreet).toBe(0);
    close(sim);
    expect(ask(sim, spot(sim))).toEqual({ here: null, others: [] });
    expect(sim.stats().highStreet).toBe(2);
    must(sim, { type: 'highStreet', step: 0 });
    expect(sim.stats().highStreet).toBe(0);
    sim.state.scenario = { id: 'x', status: 'playing' } as never;
    expect(sim.stats().highStreet).toBeNull();
  });
});

describe('its five steps', () => {
  it('are paid one at a time and in turn; the second closes it to cars', () => {
    const sim = open();
    const segs = (stretchAt(sim, spot(sim)) as Stretch).segs;
    expect(why(sim, { type: 'highStreet', step: 2 })).toBe('Pick a street first');
    expect(must(sim, { type: 'highStreet', step: 1, seg: spot(sim) }).cost).toBe(8_000);
    expect(highPieces(sim.state)).toEqual(segs);
    expect(shut(sim)).toEqual([]);
    expect(why(sim, { type: 'highStreet', step: 3 })).toBe('One step at a time');
    expect(must(sim, { type: 'highStreet', step: 2 }).cost).toBe(14_000);
    expect(shut(sim)).toEqual(segs);
    for (const [step, cost] of [
      [3, 20_000],
      [4, 28_000],
      [5, 40_000],
    ] as const)
      // prettier-ignore
      expect(must(sim, { type: 'highStreet', step }).cost).toBe(cost);
    expect(why(sim, { type: 'highStreet', step: 5 })).toBe('That is paid for already');
    expect(why(sim, { type: 'highStreet', step: 6 })).toBe('There is no more to do to it');
    expect(sim.state.highStreet).toEqual({ step: 5, stem: 'Hornbeam' });
    // Given back to the cars: a quarter of it all.
    expect(must(sim, { type: 'highStreet', step: 0 }).cost).toBe(-27_500);
    expect(sim.state).not.toHaveProperty('highStreet');
    expect(highPieces(sim.state)).toEqual([]);
    expect(sim.graph().high).toBeNull();
    expect(why(sim, { type: 'highStreet', step: 0 })).toBe('This town has no High Street');
  });

  it('not without the money', () => {
    const sim = open();
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 9_000 - sim.state.treasury });
    found(sim);
    expect(why(sim, { type: 'highStreet', step: 2 })).toBe('Not enough money');
  });

  it('two friends who press at the same moment pay for it once, and their towns agree', () => {
    const [a, b] = [open(), open()];
    for (const sim of [a, b]) {
      sim.shared = true;
      const was = sim.state.treasury;
      const at = spot(sim);
      const other = avenue(sim).at(-1)!;
      // Both pick a street, and not the same one: the first to be heard has it.
      expect(sim.dispatch({ type: 'highStreet', step: 1, seg: at }, 1).ok).toBe(true);
      expect(sim.dispatch({ type: 'highStreet', step: 1, seg: other }, 2)).toMatchObject({ ok: false });
      // Both press for the tables.
      expect(sim.dispatch({ type: 'highStreet', step: 2 }, 2).ok).toBe(true);
      expect(sim.dispatch({ type: 'highStreet', step: 2 }, 1)).toMatchObject({
        reason: 'That is paid for already',
      });
      expect(was - sim.state.treasury).toBe(22_000);
      expect(sim.state.highStreet).toMatchObject({ step: 2 });
    }
    // One of the two has looked at its traffic map meanwhile, the other hasn't.
    a.trafficData();
    a.lines();
    for (const sim of [a, b]) sim.advance(3 * 24 * TICKS_PER_HOUR);
    expect(checksum(a)).toBe(checksum(b));
    expect(a.hash()).toBe(b.hash());
  });

  it('is for whoever may start big projects', () => {
    const rules = { perms: { 2: ['money'], 3: ['projects'] }, host: 1, spendLimit: null } as never;
    expect(roomRefusal(rules, 2, { type: 'highStreet', step: 1, seg: 3 })).toMatch(/hasn't let you/);
    expect(roomRefusal(rules, 3, { type: 'highStreet', step: 1, seg: 3 })).toBeNull();
  });
});

describe('closed to cars', () => {
  it('nobody drives along it, nobody is cut off, and everybody still gets to work', () => {
    const sim = open();
    rounds(sim);
    const was = { jobs: sim.state.totals.employed, cut: cutOff(sim) };
    expect(was.cut).toBe(0);
    const segs = close(sim);
    const shops = along(sim, segs);
    expect(shops.length).toBeGreaterThan(3);
    rounds(sim);
    for (const id of segs) expect(sim.state.traffic.get(id) ?? 0).toBe(0);
    expect(sim.tripSamples.length).toBeGreaterThan(20);
    for (const t of sim.tripSamples)
      for (const l of [...t.legs, ...(t.back ?? [])]) expect(segs).not.toContain(l.seg);
    expect(cutOff(sim)).toBe(0);
    expect(sim.state.totals.employed).toBeGreaterThan(was.jobs * 0.97);
    for (const b of live(sim)) expect(Number.isFinite(b.commute)).toBe(true);
    for (const v of sim.state.traffic.values()) expect(Number.isFinite(v)).toBe(true);
    // Those who live or work there leave the car round the corner, on a road with cars, and walk: a minute or three.
    const g = sim.graph();
    for (const b of shops) {
      const kerb = kerbOf(sim, g, b)!;
      expect(segs).not.toContain(kerb.seg);
      const at = attachmentOf(sim, g, b)!;
      expect(at.offset).toBeLessThan(200);
      const corner = sim.net.node(g.ids[at.node]!);
      expect(Math.hypot(corner.x - b.x, corner.z - b.z)).toBeLessThan(HIGH.long[1] / 2 + 40);
    }
  });

  it('nobody leaves the car at a corner that can be driven to and never left', () => {
    // The street runs east from x to y, one way, and so does the road round it: at y one is stuck, cars or no cars.
    const sim = newSim({ seed: 'elm', disasters: false });
    const c = connectPoint(sim);
    const at = (x: number, z: number) => ({ x: c.x + x, z: c.z + z });
    const lay = (points: { x: number; z: number }[], oneway = false) =>
      must(sim, { type: 'buildRoad', road: 'street', points, ...(oneway ? { oneway } : {}) });
    lay([at(0, 0), at(100, 0)]);
    lay([at(100, 0), at(200, 0)], true);
    lay([at(200, 0), at(260, 0)]);
    lay([at(100, 0), at(100, -80)], true);
    lay([at(100, -80), at(200, -80)], true);
    lay([at(200, -80), at(200, 0)], true);
    const street = sim.net.segment(pieceAt(sim, 150, 0));
    street.high = 2;
    sim.state.highStreet = { step: 2, stem: stemOf(street.name ?? '') };
    sim.markNetworkChanged();
    expect(shut(sim)).toEqual([street.id]);
    const { corner } = sim.graph().high!;
    const [x, y] = [street.a, street.b].sort((a, b) => sim.net.node(a).x - sim.net.node(b).x);
    expect(corner.get(x!)).toMatchObject({ walk: 0 });
    expect(corner.get(y!)!.node).toBe(corner.get(x!)!.node);
    expect(corner.get(y!)!.walk).toBeCloseTo(100, 0);
  });

  it('its shops still have their goods and their customers', () => {
    const sim = open();
    const ids = along(sim, (stretchAt(sim, spot(sim)) as Stretch).segs).map((b) => b.id);
    const trade = () => {
      const bs = ids.map((id) => sim.state.buildings.get(id)!);
      return bs.reduce((n, b) => n + b.shop, 0) / bs.length;
    };
    rounds(sim);
    const was = trade();
    close(sim);
    rounds(sim);
    expect(trade()).toBeGreaterThan(was * 0.9);
    const lorries = sim.tripSamples.filter((t) => t.purpose === 'freight' || t.purpose === 'import');
    expect(lorries.length).toBeGreaterThan(0);
  });

  it('those who come to see something there, or to a festival, walk the last of it too', () => {
    const sim = open(true);
    const segs = close(sim);
    for (const b of along(sim, segs))
      sim.dispatch({ type: 'bulldoze', target: { kind: 'building', id: b.id } });
    for (const def of ['clocktower', 'plaza']) {
      const seg = segs.find((id) => {
        try {
          return !!placeAlong(sim, def, id);
        } catch {
          return false;
        }
      });
      expect(seg, def).toBeDefined();
      expect(segs).toContain(station(sim, def).access!.seg);
    }
    // (The day's visitors are counted at its turn.)
    sim.advance(30 * TICKS_PER_HOUR);
    sim.finishMatching();
    must(sim, { type: 'cheat', cheat: 'festival', festival: 'harvest', size: 'big' });
    expect(sim.state.festivals!.now!.civic).toBe(station(sim, 'plaza').id);
    rounds(sim, 2);
    expect(sim.regionFlows!.visitors.road).toBeGreaterThan(0);
    for (const purpose of ['visit', 'event']) {
      const trips = sim.tripSamples.filter((t) => t.purpose === purpose);
      expect(trips.length, purpose).toBeGreaterThan(0);
    }
    for (const t of sim.tripSamples) for (const l of t.legs) expect(segs).not.toContain(l.seg);
    for (const id of segs) expect(sim.state.traffic.get(id) ?? 0).toBe(0);
  });

  it('an engine and an ambulance drive in, to every door; nobody on a round takes it for a short cut', () => {
    const sim = open();
    const segs = close(sim);
    for (const b of along(sim, segs)) {
      const door = accessOf(sim, b)!;
      for (const [def, kind] of [
        ['firestation', 'fire'],
        ['clinic', 'ambulance'],
        ['police', 'police'],
        ['landfill', 'garbage'],
      ] as const) {
        // prettier-ignore
        const home = station(sim, def).access!;
        const there = route(sim, home, door, kind)!;
        expect(there.at(-1)!.seg).toBe(door.seg);
        expect(route(sim, door, home, kind)).not.toBeNull();
      }
    }
    // As quickly as ever, so every station still looks after whom it did.
    const plain = open();
    for (const kind of ['fire', 'police', 'health', 'education', 'park'] as const)
      for (const b of live(sim))
        expect(coverageNear(sim, sim.coverage, b.x, b.z, kind)).toBe(
          coverageNear(plain, plain.coverage, b.x, b.z, kind),
        );
    // From one end to the other: a dustcart goes round by the back.
    const [west, east] = [pieceAt(sim, 60, 0), avenue(sim).at(-1)!];
    const cart = route(sim, { seg: west, s: 5 }, { seg: east, s: 5 }, 'garbage')!;
    for (const l of cart) expect(segs).not.toContain(l.seg);
  });

  it('a fire on it is put out', () => {
    const sim = open();
    const segs = close(sim);
    const house = along(sim, segs).sort((a, b) => a.id - b.id)[0]!;
    must(sim, { type: 'cheat', cheat: 'ignite', id: house.id });
    let seen = false;
    for (let i = 0; i < 8 * TICKS_PER_HOUR && !seen; i++) {
      sim.advance(1);
      seen = [...sim.state.vehicles.values()].some(
        (v) => v.kind === 'fire' && segs.includes(v.legs[v.leg]?.seg ?? -1),
      );
    }
    expect(seen).toBe(true);
    sim.advance(24 * TICKS_PER_HOUR);
    expect(sim.state.burning).not.toContain(house.id);
    expect(sim.state.buildings.get(house.id)?.state).toBe(BState.Active);
  });

  it('its bins are emptied, for months', () => {
    const sim = open();
    const plain = open();
    const segs = close(sim);
    let carts = 0;
    for (let i = 0; i < 60; i++) {
      sim.advance(TICKS_PER_HOUR);
      for (const v of sim.state.vehicles.values())
        if (v.kind === 'garbage' && segs.includes(v.legs[v.leg]?.seg ?? -1)) carts++;
    }
    expect(carts).toBeGreaterThan(0);
    sim.advance(3 * TICKS_PER_MONTH - 60 * TICKS_PER_HOUR);
    plain.advance(3 * TICKS_PER_MONTH);
    const bins = (s: Sim) => Math.max(...along(s, segs).map((b) => b.garbage));
    expect(bins(sim)).toBeLessThan(Math.max(20, bins(plain) * 1.5));
    expect(cutOff(sim)).toBe(0);
    // Nobody has moved out over it.
    expect(sim.state.totals.population).toBeGreaterThan(plain.state.totals.population * 0.95);
  });

  it('a bus goes round it, and stops at its end', () => {
    const sim = open();
    placeAlong(sim, 'busdepot', pieceAt(sim, 330, 230));
    const c = connectPoint(sim);
    for (const [x, z] of [
      [96, -100],
      [96, 100],
      [384, -100],
      [384, 100],
    ] as const)
      // prettier-ignore
      must(sim, { type: 'placeStop', x: c.x + x, z: c.z + z });
    const segs = close(sim);
    const [line] = sim.lines().filter((l) => l.mode === 'bus');
    expect(line!.stops).toHaveLength(4);
    expect(Number.isFinite(line!.loopTime)).toBe(true);
    for (const l of line!.legs) expect(segs).not.toContain(l.seg);
    const p = sim.net.curve(segs[0]!).pointAt(20);
    expect(why(sim, { type: 'placeStop', x: p.x, z: p.z })).toBe(
      'Buses go round the High Street: put the stop at its end',
    );
  });

  it('a depot, a tram and a roundabout go elsewhere; it can be widened, and no arrow is painted on it', () => {
    const sim = open();
    const segs = close(sim);
    const [seg] = segs;
    expect(why(sim, { type: 'setTram', seg: seg!, on: true })).toMatch(/No tram runs down the High Street/);
    expect(why(sim, { type: 'setOneWay', seg: seg!, dir: 1 })).toMatch(/No car drives along the High Street/);
    expect(why(sim, { type: 'upgradeRoad', seg: seg!, road: 'dirt' })).toBe(
      'The High Street keeps its pavements',
    );
    const inside = [sim.net.segment(segs[0]!), sim.net.segment(segs[1]!)];
    const node = [inside[0]!.a, inside[0]!.b].find((n) => n === inside[1]!.a || n === inside[1]!.b)!;
    expect(why(sim, { type: 'roundabout', node })).toMatch(/roundabout can't go in the middle/);
    for (const b of along(sim, segs))
      sim.dispatch({ type: 'bulldoze', target: { kind: 'building', id: b.id } });
    const at = (def: string) => {
      const len = sim.net.curve(seg!).length;
      for (const side of [1, -1] as const)
        for (let s = 14; s < len - 14; s += 4) {
          const r = sim.preview({ type: 'placeBuilding', def, ...roadsidePose(sim, seg!, s, side, 24) });
          if (r.ok || /High Street/.test(r.reason)) return r.ok ? 'done' : r.reason;
        }
      return 'no room';
    };
    expect(at('firestation')).toBe('Nobody drives out onto the High Street: put it on another road');
    must(sim, { type: 'upgradeRoad', seg: seg!, road: 'boulevard' });
    expect(sim.net.segment(seg!).high).toBe(2);
    expect(shut(sim)).toEqual(segs);
  });

  it('lorries that a district keeps out find another way still', () => {
    const sim = open();
    const segs = close(sim);
    const c = connectPoint(sim);
    must(sim, { type: 'createDistrict', name: 'Hometown' });
    const [district] = [...sim.state.districts.keys()];
    must(sim, {
      type: 'paintDistrict',
      district: district!,
      area: { kind: 'brush', points: [{ x: c.x + 96, z: c.z - 130 }, { x: c.x + 384, z: c.z - 130 }], radius: 60 }, // prettier-ignore
    } as Command);
    must(sim, { type: 'setDistrictPolicy', district: district!, policy: 'heavyTrafficBan', on: true });
    rounds(sim);
    expect(cutOff(sim)).toBe(0);
    for (const id of segs) expect(sim.state.traffic.get(id) ?? 0).toBe(0);
  });
});

describe('what becomes of it', () => {
  it('undo and redo, each step', () => {
    const sim = open();
    const at: string[] = [sim.hash()];
    must(sim, { type: 'highStreet', step: 1, seg: spot(sim) });
    at.push(sim.hash());
    must(sim, { type: 'highStreet', step: 2 });
    at.push(sim.hash());
    must(sim, { type: 'highStreet', step: 0 });
    at.push(sim.hash());
    for (const h of at.slice(0, -1).reverse()) {
      must(sim, { type: 'undo' });
      expect(sim.hash()).toBe(h);
    }
    expect(sim.graph().high).toBeNull();
    for (const h of at.slice(1)) {
      must(sim, { type: 'redo' });
      expect(sim.hash()).toBe(h);
    }
  });

  it('a step a friend has built on since can’t be undone from under it, nor paid back', () => {
    const sim = open();
    sim.shared = true;
    must(sim, { type: 'highStreet', step: 1, seg: spot(sim) }, 1);
    must(sim, { type: 'highStreet', step: 2 }, 1);
    must(sim, { type: 'highStreet', step: 3 }, 2);
    expect(why(sim, { type: 'undo' }, 1)).toBe(
      "Can't undo the High Street: the High Street has changed since",
    );
    // The friend's first, and then one's own.
    must(sim, { type: 'undo' }, 2);
    must(sim, { type: 'undo' }, 1);
    expect(sim.state.highStreet).toMatchObject({ step: 1 });
    expect(shut(sim)).toEqual([]);
  });

  it('a piece of it bulldozed by one friend and brought back later is what the street is by then', () => {
    const sim = open();
    sim.shared = true;
    const segs = close(sim);
    const last = segs.at(-1)!;
    must(sim, { type: 'bulldoze', target: { kind: 'segment', id: last } }, 2);
    must(sim, { type: 'highStreet', step: 0 }, 1);
    must(sim, { type: 'undo' }, 2);
    // The cars have it back, and so have they this piece.
    expect(sim.net.segment(last)).not.toHaveProperty('high');
    expect(sim.state).not.toHaveProperty('highStreet');
  });

  it('the only way round taken away, cars go along it until there is one again', () => {
    const sim = open();
    const segs = close(sim);
    for (const id of [pieceAt(sim, 240, -160), pieceAt(sim, 240, 230)])
      must(sim, { type: 'bulldoze', target: { kind: 'segment', id } });
    expect(sim.graph().high).toMatchObject({ needed: true });
    expect(shut(sim)).toEqual([]);
    expect(highPieces(sim.state)).toEqual(segs);
    expect(cutOff(sim)).toBe(0);
    rounds(sim);
    expect(segs.reduce((n, id) => n + (sim.state.traffic.get(id) ?? 0), 0)).toBeGreaterThan(0);
    const c = connectPoint(sim);
    road(sim, [{ x: c.x + 192, z: c.z - 160 }, { x: c.x + 288, z: c.z - 160 }]); // prettier-ignore
    expect(shut(sim)).toEqual(segs);
    rounds(sim, 1);
    for (const id of segs) expect(sim.state.traffic.get(id) ?? 0).toBe(0);
  });

  it('so with an arrow, and with a road that is under water or full of holes', () => {
    const sim = open();
    const segs = close(sim);
    must(sim, { type: 'bulldoze', target: { kind: 'segment', id: pieceAt(sim, 240, 230) } });
    expect(shut(sim)).toEqual(segs);
    const behind = pieceAt(sim, 240, -160);
    must(sim, { type: 'setOneWay', seg: behind, dir: 1 });
    expect(shut(sim)).toEqual([]);
    must(sim, { type: 'setOneWay', seg: behind, dir: 0 });
    expect(shut(sim)).toEqual(segs);
    sim.state.roadDamage.set(behind, 5);
    sim.roadsBlockedChanged();
    expect(shut(sim)).toEqual([]);
    expect(cutOff(sim)).toBe(0);
    // Mended, it is a High Street again, without anybody seeing to it.
    sim.advance(8 * TICKS_PER_HOUR);
    expect(sim.state.roadDamage.size).toBe(0);
    expect(shut(sim)).toEqual(segs);
  });

  it('a piece of it bulldozed, the rest goes on; all of it, and the town has none', () => {
    const sim = open();
    const segs = close(sim);
    const before = sim.hash();
    must(sim, { type: 'bulldoze', target: { kind: 'segment', id: segs[1]! } });
    expect(highPieces(sim.state)).toEqual(segs.filter((x) => x !== segs[1]));
    expect(cutOff(sim)).toBe(0);
    for (const id of segs.filter((x) => x !== segs[1]))
      must(sim, { type: 'bulldoze', target: { kind: 'segment', id } });
    expect(sim.state).not.toHaveProperty('highStreet');
    expect(sim.graph().high).toBeNull();
    for (const _ of segs) must(sim, { type: 'undo' });
    expect(sim.hash()).toBe(before);
    expect(shut(sim)).toEqual(segs);
  });

  it('a street built across it: both halves are it, and undone it is whole', () => {
    const sim = open();
    const segs = close(sim);
    const c = connectPoint(sim);
    const long = segs.find((id) => sim.net.curve(id).length > 80)!;
    const mid = sim.net.curve(long).pointAt(sim.net.curve(long).length / 2);
    for (const b of live(sim).filter((x) => Math.abs(x.x - mid.x) < 20 && Math.abs(x.z - c.z) < 90))
      sim.dispatch({ type: 'bulldoze', target: { kind: 'building', id: b.id } });
    const cleared = sim.hash();
    const cross = [{ x: mid.x, z: c.z - 80 }, { x: mid.x, z: c.z + 80 }]; // prettier-ignore
    must(sim, { type: 'buildRoad', road: 'street', points: cross });
    const now = highPieces(sim.state);
    expect(now).toHaveLength(segs.length + 1);
    expect(now).not.toContain(long);
    // (The new street hangs on it by nothing else, so it can't be closed: until it is joined up behind.)
    expect(shut(sim)).toEqual([]);
    expect(cutOff(sim)).toBe(0);
    for (const z of [-80, 80]) road(sim, [{ x: mid.x, z: c.z + z }, { x: c.x + 192, z: c.z + z }]); // prettier-ignore
    expect(shut(sim)).toEqual(now);
    while (sim.hash() !== cleared) must(sim, { type: 'undo' });
    expect(highPieces(sim.state)).toEqual(segs);
  });

  it('saved and opened it is the same town, and plays on the same', () => {
    const sim = open();
    close(sim);
    sim.advance(30 * TICKS_PER_HOUR);
    const back = Sim.fromSave(decodeSave(encodeSave(sim.save())));
    back.testMode = true;
    expect(back.hash()).toBe(sim.hash());
    expect(shut(back)).toEqual(shut(sim));
    for (const s of [sim, back]) s.advance(4 * 24 * TICKS_PER_HOUR);
    expect(back.hash()).toBe(sim.hash());
  });

  it('a town without one saves nothing of it; one from before opens as it was; a spoilt one has none', () => {
    const sim = open();
    const plain = JSON.stringify(sim.save());
    expect(plain).not.toMatch(/highStreet|"high"/);
    const old = JSON.parse(plain) as SaveFile;
    old.version = 36;
    (old.state as { version: number }).version = 36;
    const back = Sim.fromSave(old);
    expect(back.state.version).toBe(SAVE_VERSION);
    expect(back.hash()).toBe(sim.hash());
    close(sim);
    for (const spoil of [
      (s: Sim) => (s.state.highStreet!.step = 9),
      (s: Sim) => (s.state.highStreet!.step = 1),
      (s: Sim) => delete (s.state.highStreet as Partial<HighStreet>).stem,
      (s: Sim) => delete s.state.highStreet,
      (s: Sim) => (s.net.segment(highPieces(s.state)[0]!).tram = true),
      (s: Sim) => highPieces(s.state).forEach((id) => delete s.net.segment(id).high),
    ]) {
      const bad = Sim.fromSave(decodeSave(encodeSave(sim.save())));
      spoil(bad);
      const mended = Sim.fromSave(decodeSave(encodeSave(bad.save())));
      expect(mended.state).not.toHaveProperty('highStreet');
      expect(highPieces(mended.state)).toEqual([]);
      checkInvariants(mended);
    }
  });
});
