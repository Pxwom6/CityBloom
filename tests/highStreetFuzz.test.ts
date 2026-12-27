import { readFileSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import { decodeSave, encodeSave } from '../src/client/saves';
import { BUILDABLE_ROADS } from '../src/data/roads';
import type { Command } from '../src/sim/commands';
import type { Vec2 } from '../src/sim/geom';
import { checkInvariants } from '../src/sim/invariants';
import { Rng } from '../src/sim/rng';
import { Sim } from '../src/sim/sim';
import { attachmentOf, MatchRound } from '../src/sim/systems/commute';
import type { RoadGraph } from '../src/sim/systems/graph';
import { stretchAt } from '../src/sim/systems/highStreet';
import { highPieces } from '../src/sim/systems/highWays';
import { route, roadEnds } from '../src/sim/systems/vehicles';
import { TICKS_PER_HOUR } from '../src/sim/time';
import { stemOf } from '../src/sim/world/streetNames';
import { accessOf, BState } from '../src/sim/world/buildings';
import { highTown } from './highTown';

/**
 * A town with a High Street, and somebody who builds, bulldozes, turns arrows round, floods and undoes at random, in and
 * out of it (docs/plans/high-street.md). After every one of them: whoever could be driven to with cars let in can be
 * driven to, no car is on the closed street, engines and dustcarts still come to its doors, no time is NaN, and the town
 * is sound. Then it is saved and opened, and both play on alike.
 */

const NODES = (g: RoadGraph) => Array.from({ length: g.size }, (_, i) => i);

/** From the highway outwards and home again, by the arrows; without the closed street, or with it. */
function driven(sim: Sim, g: RoadGraph, closed: ReadonlySet<number>): Set<number> {
  const walk = (home: boolean) => {
    const seen = new Set([g.index.get(sim.state.highway.connect)!]);
    const edges = new Map<number, number[]>();
    for (const u of NODES(g))
      for (let k = g.start[u]!; k < g.start[u + 1]!; k++) {
        if (g.cost[k] === Infinity || closed.has(g.seg[k]!)) continue;
        const [a, b] = home ? [g.to[k]!, u] : [u, g.to[k]!];
        edges.set(a, [...(edges.get(a) ?? []), b]);
      }
    for (const u of seen) for (const v of edges.get(u) ?? []) seen.add(v);
    return seen;
  };
  const back = walk(true);
  return new Set([...walk(false)].filter((u) => back.has(u)));
}

/** What has to hold of any town, whatever was done to it. */
function sound(sim: Sim): void {
  checkInvariants(sim);
  const g = sim.graph();
  const none = new Set<number>();
  const pieces = new Set(highPieces(sim.state));
  const shut = g.high?.shut ?? none;
  for (const id of shut) expect(pieces.has(id)).toBe(true);
  if ((sim.state.highStreet?.step ?? 0) < 2) expect(shut.size).toBe(0);
  if (g.high?.needed) expect(shut.size).toBe(0);
  // Every corner a car could come to and go from, it still can; and so to every house, at its corner.
  const [now, open] = [driven(sim, g, shut), driven(sim, g, none)];
  const inside = new Set<number>();
  for (const id of shut)
    for (const n of [sim.net.segment(id).a, sim.net.segment(id).b]) inside.add(g.index.get(n)!);
  for (const u of open) if (!inside.has(u)) expect(now.has(u)).toBe(true);
  for (const b of sim.state.buildings.values()) {
    if (b.state !== BState.Active) continue;
    const door = accessOf(sim, b);
    const at = attachmentOf(sim, g, b);
    if (!door || !shut.has(door.seg)) continue;
    // (Its street may hang on nothing: then nobody drives there, cars or no cars.)
    const seg = sim.net.segment(door.seg);
    const before = [seg.a, seg.b].some((n) => open.has(g.index.get(n) ?? -1));
    if (before) expect(at && now.has(at.node), `house ${b.id}`).toBe(true);
    if (at) expect(at.offset).toBeLessThan(600);
  }
}

/** The traffic, worked out afresh: none of it on the closed street, all of it numbers. */
function traffic(sim: Sim): void {
  new MatchRound(sim).finish();
  const shut = sim.graph().high?.shut ?? new Set<number>();
  for (const v of sim.state.traffic.values()) expect(Number.isFinite(v)).toBe(true);
  for (const id of shut) expect(sim.state.traffic.get(id) ?? 0).toBe(0);
  for (const t of sim.tripSamples)
    for (const l of [...t.legs, ...(t.back ?? [])])
      expect(shut.has(l.seg), `${JSON.stringify(t)} over ${[...shut].join()}`).toBe(false);
  for (const l of sim.lines()) expect(Number.isFinite(l.loopTime)).toBe(true);
  for (const b of sim.state.buildings.values())
    for (const v of [b.commute, b.shop, b.employed, b.pop]) expect(Number.isFinite(v)).toBe(true);
  // Whoever could be served with cars let in is served: from the first station of each kind there is.
  const stations = (['firestation', 'landfill', 'clinic'] as const).flatMap((def) =>
    [...sim.state.civics.values()].filter((c) => c.def === def && c.access).slice(0, 1),
  );
  const g = sim.graph();
  const houses = [...sim.state.buildings.values()].filter((b) => shut.has(accessOf(sim, b)?.seg ?? -1));
  for (const b of houses.slice(0, 6))
    for (const c of stations) {
      const kind = c.def === 'landfill' ? 'garbage' : c.def === 'clinic' ? 'ambulance' : 'fire';
      const ends = (at: { seg: number; s: number }) => roadEnds(sim, g, at, 'either').map((e) => e.node);
      const joined = ends(c.access!).some((u) =>
        ends(accessOf(sim, b)!).some((v) => g.component[u] === g.component[v]),
      );
      if (joined && !g.hasOneWay) expect(route(sim, c.access!, accessOf(sim, b)!, kind)).not.toBeNull();
    }
}

/** Something somebody might do near the High Street, or to it. */
function something(r: Rng, sim: Sim): Command {
  const s = sim.state;
  const pieces = highPieces(s);
  const all = [...s.net.segments.keys()];
  // Mostly near it: where a car going round it would drive.
  const near = all.filter((id) => {
    if (!pieces.length) return true;
    const p = sim.net.curve(id).pointAt(0);
    const q = sim.net.curve(pieces[0]!).pointAt(0);
    return Math.hypot(p.x - q.x, p.z - q.z) < 400;
  });
  const seg = () => r.pick(pieces.length && r.chance(0.2) ? pieces : near);
  const at = (id: number): Vec2 => sim.net.curve(id).pointAt(sim.net.curve(id).length * r.next());
  const k = r.next();
  const step = s.highStreet?.step ?? 0;
  if (k < 0.18 || (step < 2 && k < 0.4)) {
    const next = r.chance(0.8) ? step + 1 : r.int(7);
    return { type: 'highStreet', step: next, ...(next === 1 ? { seg: r.pick(all) } : {}) };
  }
  if (k < 0.42) return { type: 'bulldoze', target: { kind: 'segment', id: seg() } };
  if (k < 0.62) {
    const [a, b] = [at(seg()), at(seg())];
    return { type: 'buildRoad', road: r.pick(['street', 'avenue']), points: [a, b], ...(r.chance(0.2) ? { oneway: true } : {}) }; // prettier-ignore
  }
  if (k < 0.7) return { type: 'setOneWay', seg: seg(), dir: r.pick([0, 1, -1]) };
  if (k < 0.75) return { type: 'upgradeRoad', seg: seg(), road: r.pick(BUILDABLE_ROADS) };
  if (k < 0.79) return { type: 'setTram', seg: seg(), on: r.chance(0.7) };
  if (k < 0.83) {
    const p = at(seg());
    return { type: 'placeStop', x: p.x, z: p.z };
  }
  if (k < 0.87) return { type: 'roundabout', node: r.pick([...s.net.nodes.keys()]) };
  if (k < 0.97) return { type: 'undo' };
  return { type: 'redo' };
}

/** Over all of them: for how many of the moves it was closed, and for how many cars were let in for want of a way round. */
let [shutFor, neededFor] = [0, 0];

const towns: Record<string, () => Uint8Array> = {
  'the tests’ own town': () => encodeSave(highTown().save()),
  Ashton: () => readFileSync('Saves/Ashton.citybloom'),
  'the coast, 34': () => readFileSync('Saves/legacy/v34-coast.citybloom'),
};
/** Runs that once found something: a corner one can drive to and never leave. */
const FOUND: Record<string, [string, number][]> = {
  'the tests’ own town': [['the tests’ own town-dusk25', 140]],
  Ashton: [['Ashton-long10', 140]],
  'the coast, 34': [['the coast, 34-long23', 140]],
};
const RUNS = Number(process.env.RUNS ?? 6);
const STEPS = Number(process.env.STEPS ?? 60);

for (const [name, make] of Object.entries(towns))
  describe(`anything at all, in ${name}`, () => {
    let file: Uint8Array;
    beforeAll(() => {
      file = make();
    }, 120_000);
    const open = () => {
      const sim = Sim.fromSave(decodeSave(file));
      sim.testMode = true;
      sim.shared = true;
      sim.state.options.sandbox = true;
      sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
      return sim;
    };

    it.each([
      ...Array.from({ length: RUNS }, (_, i): [string, number] => [
        `${name}-${process.env.SEED ?? ''}${i}`,
        STEPS,
      ]),
      ...(FOUND[name] ?? []),
    ])(
      '%s',
      (seed, steps) => {
        const r = Rng.fromSeed(seed);
        const sim = open();
        // (A town of these has few shops on a street: it is founded by hand where four are asked for.)
        const spots = [...sim.state.net.segments.keys()].filter((id) => !('no' in stretchAt(sim, id)));
        expect(spots.length).toBeGreaterThan(0);
        const st = stretchAt(sim, r.pick(spots));
        if ('no' in st) throw new Error(st.no);
        for (const id of st.segs) sim.net.segment(id).high = 1;
        sim.state.highStreet = { step: 1, stem: stemOf(sim.net.segment(st.segs[0]!).name ?? '') };
        sim.markNetworkChanged();
        expect(sim.dispatch({ type: 'highStreet', step: 2 }).ok).toBe(true);
        let closed = 0;
        let let_in = 0;
        const did: string[] = [];
        const lean = (fn: () => void) => {
          try {
            fn();
          } catch (err) {
            throw new Error(`${(err as Error).message}\nafter ${did.join('\n')}`);
          }
        };
        for (let i = 0; i < steps; i++) {
          const by = r.int(3);
          const cmd = something(r, sim);
          const dry = r.chance(0.3) ? sim.preview(structuredClone(cmd), by) : null;
          const res = sim.dispatch(structuredClone(cmd), by);
          // (Undo is asked only whether there is one: what stands in its way it says when it is pressed.)
          if (dry && cmd.type !== 'undo' && cmd.type !== 'redo')
            expect(dry.ok, JSON.stringify(cmd)).toBe(res.ok);
          if (res.ok) did.push(`${by} ${JSON.stringify(cmd)}`);
          if (r.chance(0.12)) {
            // Under water, or full of holes, for a while.
            const id = r.pick([...sim.state.net.segments.keys()]);
            sim.state.roadDamage.set(id, 1 + r.int(9));
            sim.roadsBlockedChanged();
            did.push(`damage ${id}`);
          }
          if (r.chance(0.25)) sim.advance(1 + r.int(3 * TICKS_PER_HOUR));
          lean(() => sound(sim));
          if (r.chance(0.3)) {
            sim.finishMatching();
            lean(() => traffic(sim));
          }
          if (sim.graph().high?.shut.size) closed++;
          if (sim.graph().high?.needed) let_in++;
        }
        shutFor += closed;
        neededFor += let_in;
        sim.finishMatching();
        const back = Sim.fromSave(decodeSave(encodeSave(sim.save())));
        back.testMode = true;
        back.shared = true;
        expect(back.hash()).toBe(sim.hash());
        for (const s of [sim, back]) s.advance(8 * TICKS_PER_HOUR);
        expect(back.hash()).toBe(sim.hash());
      },
      60_000,
    );
  });

it('it was closed for much of that, and for some of it had to let the cars in', () => {
  const moves = RUNS * STEPS * Object.keys(towns).length;
  expect(shutFor / moves).toBeGreaterThan(0.2);
  expect(neededFor).toBeGreaterThan(0);
});
