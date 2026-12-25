import { describe, expect, it } from 'vitest';
import { ClientWorld } from '../src/client/world';
import { STAND_IN, canForesee, speaksOfAhead } from '../src/sim/ahead';
import { READY_COASTERS } from '../src/data/park';
import { readRing } from '../src/sim/park/ring';
import { AheadFrames } from '../src/sim/aheadFrames';
import type { Command, CommandResult } from '../src/sim/commands';
import { foresee } from '../src/sim/foresee';
import type { FrameDiff } from '../src/sim/protocol';
import { Rng } from '../src/sim/rng';
import { Sim } from '../src/sim/sim';
import { partHashes } from '../src/sim/sync';
import { roadsidePose } from '../src/sim/world/civic';
import { buildTown, connectPoint, serveTown } from './helpers';

/**
 * What a player does in a shared city, worked out on a piece of it before the room has answered (net-smooth,
 * part two). Two things are held to: the city itself is never touched, not by one bit, and what is shown at
 * the press is what the city then becomes.
 */
const ME = 1;
const MATE = 2;

/** A town in a room, with two pages looking at it: one shown its own work ahead, one told nothing. */
function town(seed = 'ahead') {
  const sim = Sim.create({ seed, preset: 'river' });
  buildTown(sim, { zone: true });
  serveTown(sim);
  sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 900_000 });
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  for (let k = 0; k < 60 * 24 * 3; k++) sim.step();
  sim.shared = true;
  sim.viewer = ME;
  sim.collectFrame();
  const errors: unknown[] = [];
  const frames = new AheadFrames((e) => errors.push(e));
  const shown = new ClientWorld(sim.snapshot());
  const plain = new ClientWorld(sim.snapshot());
  let last: FrameDiff | null = null;
  const frame = () => {
    const diff = sim.collectFrame();
    plain.applyFrame(structuredClone(diff));
    last = frames.lay(sim, diff);
    shown.applyFrame(structuredClone(last));
    expect(errors).toEqual([]);
    return last;
  };
  frame();
  return { sim, frames, shown, plain, frame };
}
type Town = ReturnType<typeof town>;

const round = (n: number) => Math.round(n * 1000) / 1000;

/**
 * Everything on a page's map, told by where it is and what it is rather than by its number (nor by a new street's
 * name, which comes of its number).
 */
function map(w: ClientWorld, ids = false) {
  const { nodes, segments, blocks } = w.netState;
  const at = (id: number) => {
    const n = nodes.get(id)!;
    return `${round(n.x)},${round(n.z)}`;
  };
  const road = (id: number) => {
    const s = segments.get(id)!;
    return `${at(s.a)}>${at(s.b)}~${round(s.cx)},${round(s.cz)}`;
  };
  const no = (id: number) => (ids ? `#${id} ` : '');
  return {
    nodes: [...nodes.values()].map((n) => `${no(n.id)}${at(n.id)} ${n.roundabout ?? ''}`).sort(),
    roads: [...segments.values()]
      .map((s) => `${no(s.id)}${road(s.id)} ${s.type} ${s.oneway ?? ''} ${s.tram ?? ''} ${ids ? s.name : ''}`)
      .sort(),
    lots: [...blocks.values()]
      .map(
        (b) =>
          `${no(b.id)}${road(b.seg)} ${b.side} ${round(b.s0)} ${b.cols} ${b.zone.join('')} ${b.valid.join('')} ${b.bld.join()}`,
      )
      .sort(),
    buildings: [...w.buildings.values()].sort((a, b) => a.id - b.id),
    civics: [...w.civics.values()]
      .map((c) => ({ ...c, id: ids || c.id < STAND_IN ? c.id : 0, variant: 0 }))
      .map((c) => JSON.stringify(ids ? c : { ...c, id: 0 }))
      .sort(),
    stops: [...w.stops.values()].map((s) => `${no(s.id)}${round(s.x)},${round(s.z)} ${s.tram ?? ''}`).sort(),
    trees: Buffer.from(w.trees).toString('base64'),
    ground: Buffer.from(w.heights.buffer, w.heights.byteOffset, w.heights.byteLength).toString('base64'),
    districts: [...w.districts.values()].map((d) => ({ ...d, id: 0 })),
    beach: w.beach ? Buffer.from(w.beach).toString('base64') : null,
    park: w.park && {
      things: [...w.park.things.values()].map((p) => JSON.stringify({ ...p, id: ids ? p.id : 0 })).sort(),
      land: Buffer.from(w.park.land).toString('base64'),
      paths: Buffer.from(w.park.paths).toString('base64'),
    },
  };
}

/** What each road says it is called, by where it runs. */
function names(w: ClientWorld): Map<string, string | undefined> {
  const { nodes, segments } = w.netState;
  const at = (id: number) => `${round(nodes.get(id)!.x)},${round(nodes.get(id)!.z)}`;
  return new Map([...segments.values()].map((s) => [`${at(s.a)}>${at(s.b)}`, s.name]));
}

/** The city down to the last bit, and all it keeps beside its save. */
function whole(sim: Sim): string {
  const { net } = sim;
  return JSON.stringify([
    sim.hash(),
    partHashes(sim),
    sim.state.nextId,
    sim.historyState(),
    [net.dirty, net.removed].map((d) => [[...d.nodes], [...d.segments], [...d.blocks]]),
    sim.events,
  ]);
}

/** One command, from the press to the city having it. */
function press(t: Town, cmd: Command, ref = 7): CommandResult {
  const before = whole(t.sim);
  t.frames.add(ref, cmd, ME);
  const news = t.frame().ahead;
  // (The frame itself was taken from the city; nothing else has changed in it.)
  expect(whole(t.sim)).toBe(before);
  const ahead = map(t.shown);
  const called = names(t.shown);
  const spent = news?.cost ?? 0;
  const label = t.shown.stats.undoLabel;
  const purse = t.sim.state.treasury;
  const r = t.sim.dispatch(cmd, ME);
  expect(!!news, r.ok ? 'shown' : r.reason).toBe(r.ok);
  t.frames.done(ref);
  t.frame();
  if (r.ok) {
    expect(t.sim.state.treasury).toBe(purse - spent);
    // What stood there at the press is what the city has now.
    expect(ahead).toEqual(map(t.shown));
    expect(label).toBe(t.plain.stats.undoLabel);
    // (A road that is new has no name yet, never a wrong one.)
    const real = names(t.plain);
    for (const [road, name] of called) if (name) expect(real.get(road)).toBe(name);
  }
  // And the page that was told nothing shows the same, number by number.
  expect(map(t.shown, true)).toEqual(map(t.plain, true));
  return r;
}

const ok = (r: CommandResult) => expect(r.ok, r.ok ? '' : r.reason).toBe(true);

/** A spot beside a street for a civic building the city would take. */
function spots(sim: Sim, def: string, d: number, want: (cmd: Command) => boolean) {
  const out: { x: number; z: number; angle: number; side: 1 | -1 }[] = [];
  for (const [id, seg] of sim.state.net.segments) {
    if (seg.type !== 'street' && seg.type !== 'avenue') continue;
    const len = sim.net.curve(id).length;
    for (let s = 20; s < len - 20; s += 14)
      for (const side of [1, -1] as const) {
        const at = roadsidePose(sim.net, id, s, side, d);
        if (want({ type: 'placeBuilding', def, ...at })) out.push(at);
      }
  }
  return out;
}

const streets = (sim: Sim) =>
  [...sim.state.net.segments.values()].filter((s) => s.type === 'street').sort((a, b) => a.id - b.id);

describe('what I do is worked out on a piece of the city (net-smooth, part two)', () => {
  it('a road over the others: cut in, junctions and all, its trees gone; and undone, and done again', () => {
    const t = town();
    const c = connectPoint(t.sim);
    const road: Command = {
      type: 'buildRoad',
      road: 'avenue',
      points: [
        { x: c.x + 130, z: c.z - 230 },
        { x: c.x + 130, z: c.z + 190 },
      ],
    };
    const segs = t.sim.state.net.segments.size;
    const trees = t.sim.state.trees.reduce((a, b) => a + b, 0);
    ok(press(t, road));
    expect(t.sim.state.net.segments.size).toBeGreaterThan(segs + 2);
    expect(t.sim.state.trees.reduce((a, b) => a + b, 0)).toBeLessThan(trees);
    ok(press(t, { type: 'undo' }));
    expect(t.sim.state.net.segments.size).toBe(segs);
    ok(press(t, { type: 'redo' }));
    ok(press(t, { type: 'undo' }));
    // Nothing left of my own to take back but what the town was made with, which wasn't mine.
    expect(press(t, { type: 'undo' }).ok).toBe(false);
  });

  it('a street made wider, one way, with a tram and without; and one taken away with its houses', () => {
    const t = town();
    const busy = streets(t.sim).sort((a, b) => housesOn(t.sim, b.id) - housesOn(t.sim, a.id));
    const [one, two] = [busy[0]!.id, busy[1]!.id];
    expect(housesOn(t.sim, one)).toBeGreaterThan(2);
    ok(press(t, { type: 'setOneWay', seg: two, dir: 1 }));
    ok(press(t, { type: 'setTram', seg: two, on: true }));
    ok(press(t, { type: 'setTram', seg: two, on: false }));
    ok(press(t, { type: 'upgradeRoad', seg: two, road: 'avenue' }));
    ok(press(t, { type: 'undo' }));
    const houses = t.sim.state.buildings.size;
    ok(press(t, { type: 'bulldoze', target: { kind: 'segment', id: one } }));
    expect(t.sim.state.buildings.size).toBeLessThan(houses);
    ok(press(t, { type: 'undo' }));
    expect(t.sim.state.buildings.size).toBe(houses);
  });

  it('a roundabout, and the junction back again', () => {
    const t = town();
    const node = [...t.sim.state.net.nodes.values()].find(
      (n) => t.sim.preview({ type: 'roundabout', node: n.id }, ME).ok,
    )!;
    ok(press(t, { type: 'roundabout', node: node.id }));
    ok(press(t, { type: 'removeRoundabout', node: node.id }));
  });

  it('stops, a moved building, one placed and one cleared away', () => {
    const t = town();
    const street = streets(t.sim)[2]!;
    const p = t.sim.net.curve(street.id).pointAt(40);
    ok(press(t, { type: 'placeStop', x: p.x, z: p.z }));
    expect(press(t, { type: 'placeStop', x: p.x + 4, z: p.z }).ok).toBe(false);
    const stop = [...t.sim.state.transit.stops.keys()].pop()!;
    ok(press(t, { type: 'bulldoze', target: { kind: 'stop', id: stop } }));
    ok(press(t, { type: 'undo' }));
    const park = spots(t.sim, 'park_small', 16, (cmd) => t.sim.preview(cmd, ME).ok)[0]!;
    const r = press(t, { type: 'placeBuilding', def: 'park_small', ...park });
    ok(r);
    const id = (r as { created: number[] }).created[0]!;
    const to = spots(t.sim, 'park_small', 16, () => true).filter(
      (at) => t.sim.preview({ type: 'moveBuilding', id, ...at }, ME).ok,
    );
    ok(press(t, { type: 'moveBuilding', id, ...to[to.length - 1]! }));
    ok(press(t, { type: 'undo' }));
    ok(press(t, { type: 'bulldoze', target: { kind: 'civic', id } }));
    const house = [...t.sim.state.buildings.keys()][3]!;
    ok(press(t, { type: 'bulldoze', target: { kind: 'building', id: house } }));
    ok(press(t, { type: 'undo' }));
  });

  it('the ground, zones, a district and the city’s paint', () => {
    const t = town();
    const c = connectPoint(t.sim);
    const at = { x: c.x + 420, z: c.z + 260 };
    for (const mode of ['raise', 'raise', 'smooth'] as const)
      ok(press(t, { type: 'terraform', mode, points: [at], radius: 48 }));
    ok(press(t, { type: 'undo' }));
    ok(press(t, { type: 'terraform', mode: 'level', level: 3, points: [at], radius: 32 }));
    const street = streets(t.sim)[1]!;
    ok(press(t, { type: 'zone', zone: 'none', area: { kind: 'segment', id: street.id } }));
    ok(press(t, { type: 'zone', zone: 'C', area: { kind: 'segment', id: street.id } }));
    ok(press(t, { type: 'createDistrict', name: 'Oakfield' }));
    const [d] = [...t.sim.state.districts.keys()];
    ok(press(t, { type: 'paintDistrict', district: d!, area: { kind: 'brush', points: [at], radius: 60 } }));
    ok(press(t, { type: 'undo' }));
    ok(press(t, { type: 'removeDistrict', district: d! }));
  });

  it('a theme park: its gate, field, paths and rides, a coaster bent, and all of it undone', () => {
    const t = town();
    const gates = streets(t.sim).flatMap((s) => {
      const line = t.sim.net.curve(s.id);
      return [0.2, 0.5, 0.8].flatMap((k) => {
        const p = line.pointAt(line.length * k);
        const n = line.tangentAt(line.length * k);
        return [14, -14].map((d) => ({ type: 'buildPark' as const, x: p.x - n.z * d, z: p.z + n.x * d }));
      });
    });
    const tried = gates.map((cmd) => ({ cmd, r: t.sim.preview(cmd, ME) })).filter(({ r }) => r.ok);
    // (One that takes houses with it, where there is one: they are gone at the press, too.)
    const gate = tried.sort((a, b) => Number(b.r.info?.demolish ?? 0) - Number(a.r.info?.demolish ?? 0))[0]!;
    ok(press(t, gate.cmd));
    expect(t.shown.park?.things.size).toBe(1);
    ok(press(t, { type: 'undo' }));
    expect(t.shown.park).toBeNull();
    // A ride can be tried in a park that is only on its way.
    const cups: Command = { type: 'placeRide', kind: 'teacups', u: 24, v: 40, turn: 0 };
    expect(t.frames.preview(t.sim, cups, ME).ok).toBe(false);
    t.frames.add(1, gate.cmd, ME);
    t.frame();
    expect(t.frames.preview(t.sim, cups, ME)).toMatchObject({ ok: true });
    t.frames.done(1);
    t.frame();
    ok(press(t, { type: 'redo' }));
    const place = (what: Partial<Command> & { kind: 'teacups' | 'icecream' | 'coaster' }): Command => {
      for (let v = 12; v < 120; v += 4)
        for (let u = -60; u <= 60; u += 4) {
          const cmd = { type: 'placeRide', turn: 0, u, v, ...what } as Command;
          if (t.sim.preview(cmd, ME).ok) return cmd;
        }
      throw new Error(`no room for ${what.kind}`);
    };
    const more = [...Array(1024).keys()].filter(
      (k) => t.sim.preview({ type: 'paintPark', on: true, squares: [k] }, ME).ok,
    );
    ok(press(t, { type: 'paintPark', on: true, squares: more.slice(0, 6) }));
    ok(press(t, place({ kind: 'teacups' })));
    ok(press(t, place({ kind: 'icecream' })));
    const [, first] = [...t.sim.state.park!.things.values()];
    const to = place({ kind: 'teacups' }) as Extract<Command, { type: 'placeRide' }>;
    ok(press(t, { type: 'moveRide', id: first!.id, u: to.u, v: to.v, turn: to.turn }));
    ok(press(t, { type: 'undo' }));
    const path = [...Array(16384).keys()].filter(
      (k) => t.sim.preview({ type: 'paintPath', on: true, squares: [k] }, ME).ok,
    );
    ok(press(t, { type: 'paintPath', on: true, squares: path.slice(0, 9) }));
    const { ring, called } = READY_COASTERS[0]!;
    const wish = { ring: readRing(ring)!, look: 'caterpillar' as const, called };
    ok(press(t, place({ kind: 'coaster', coaster: wish })));
    const own = [...t.sim.state.park!.things.values()].find((p) => p.kind === 'coaster')!;
    ok(press(t, { type: 'setCoaster', id: own.id, rev: own.rev ?? 0, ...wish, look: 'noodle' }));
    ok(press(t, { type: 'removeRide', id: own.id }));
    // (Back through all eight of them, the gate last.)
    for (let k = 0; k < 8; k++) ok(press(t, { type: 'undo' }));
    expect(t.shown.park).toBeNull();
    // What is only on its way can't be moved or changed yet.
    expect(speaksOfAhead({ type: 'removeRide', id: STAND_IN + 3 })).toBe(true);
    expect(speaksOfAhead({ type: 'moveRide', id: first!.id, u: 0, v: 0, turn: 0 })).toBe(false);
  });

  it('several at once, each on top of the last, and the ones in the way of each other', () => {
    const t = town();
    const c = connectPoint(t.sim);
    const across: Command = {
      type: 'buildRoad',
      road: 'street',
      points: [
        { x: c.x + 130, z: c.z - 230 },
        { x: c.x + 130, z: c.z + 190 },
      ],
    };
    // It leaves the one before it, which the city hasn't yet.
    const onwards: Command = {
      type: 'buildRoad',
      road: 'street',
      points: [
        { x: c.x + 130, z: c.z - 230 },
        { x: c.x + 260, z: c.z - 230 },
      ],
    };
    t.frames.add(1, across, ME);
    t.frame();
    t.frames.add(2, onwards, ME);
    expect(t.frame().ahead?.seen.map(([ref]) => ref)).toEqual([1, 2]);
    const both = map(t.shown);
    // The room's word on the first: the second stays where it is, now on the real one.
    ok(t.sim.dispatch(across, ME));
    t.frames.done(1);
    expect(t.frame().ahead?.seen.map(([ref]) => ref)).toEqual([2]);
    expect(map(t.shown)).toEqual(both);
    ok(t.sim.dispatch(onwards, ME));
    t.frames.done(2);
    expect(t.frame().ahead).toBeUndefined();
    expect(map(t.shown)).toEqual(both);
    expect(map(t.shown, true)).toEqual(map(t.plain, true));
  });

  it('a street can be built on from, and beside, before the city has it', () => {
    const t = town();
    const c = connectPoint(t.sim);
    const z = c.z + 190;
    const road: Command = {
      type: 'buildRoad',
      road: 'street',
      points: [
        { x: c.x + 130, z: c.z },
        { x: c.x + 130, z },
      ],
    };
    const zone: Command = {
      type: 'zone',
      zone: 'R',
      area: { kind: 'brush', points: [{ x: c.x + 130, z: z - 60 }], radius: 40 },
    };
    const now = t.frames.preview(t.sim, zone, ME);
    t.frames.add(1, road, ME);
    t.frame();
    const then = t.frames.preview(t.sim, zone, ME);
    ok(t.sim.dispatch(road, ME));
    expect(then).toEqual(t.sim.preview(zone, ME));
    expect(then).not.toEqual(now);
  });

  it('undone before the room had it: it is gone at once, and the city’s own older work stays', () => {
    const t = town();
    const [a, b] = [...t.sim.state.buildings.keys()] as [number, number];
    const gone = (id: number): Command => ({ type: 'bulldoze', target: { kind: 'building', id } });
    ok(press(t, gone(a)));
    t.frames.add(1, gone(b), ME);
    t.frame();
    expect(t.shown.buildings.has(b)).toBe(false);
    t.frames.add(2, { type: 'undo' }, ME);
    t.frame();
    expect(t.shown.buildings.has(b)).toBe(true);
    expect(t.shown.buildings.has(a)).toBe(false);
    for (const cmd of [gone(b), { type: 'undo' } as const]) t.sim.dispatch(cmd, ME);
    t.frames.done(1);
    t.frames.done(2);
    t.frame();
    expect(map(t.shown, true)).toEqual(map(t.plain, true));
  });

  it('on a machine that is late the others’ work is on show too, and mine in its place among it', () => {
    const t = town();
    const c = connectPoint(t.sim);
    const road: Command = {
      type: 'buildRoad',
      road: 'street',
      points: [
        { x: c.x + 130, z: c.z - 230 },
        { x: c.x + 130, z: c.z + 190 },
      ],
    };
    const [a, b] = streets(t.sim);
    // Ordered by the room and not come to here: a mate's, then mine, then theirs over mine, and their undo.
    const queue = [
      { seq: 11, by: MATE, ref: 3, cmd: road },
      { seq: 12, by: ME, ref: 7, cmd: { type: 'upgradeRoad', seg: a!.id, road: 'avenue' } as Command },
      {
        seq: 13,
        by: MATE,
        ref: 4,
        cmd: { type: 'bulldoze', target: { kind: 'segment', id: b!.id } } as Command,
      },
    ];
    t.frames.add(7, queue[1]!.cmd, ME);
    const before = whole(t.sim);
    t.frames.theirs(queue, ME);
    // (Only my own are told of by their numbers.)
    expect(t.frame().ahead?.seen.map(([ref]) => ref)).toEqual([7]);
    expect(whole(t.sim)).toBe(before);
    const ahead = map(t.shown);
    expect(ahead).not.toEqual(map(t.plain));
    // The city comes to them one by one: nothing on show changes any more.
    while (queue.length) {
      const e = queue.shift()!;
      ok(t.sim.dispatch(e.cmd, e.by));
      if (e.by === ME) t.frames.done(e.ref);
      t.frames.theirs(queue, ME);
      t.frame();
      expect(map(t.shown)).toEqual(ahead);
    }
    expect(map(t.shown, true)).toEqual(map(t.plain, true));
    // What a mate takes back is taken back when the city gets there: their steps are theirs.
    t.frames.theirs([{ seq: 14, by: MATE, cmd: { type: 'undo' } }], ME);
    t.frame();
    expect(map(t.shown, true)).toEqual(map(t.plain, true));
  });

  it('a slow machine shows as much of the others’ work as it has time for', () => {
    const t = town();
    let clock = 0;
    const frames = new AheadFrames(undefined, () => (clock += 60));
    const c = connectPoint(t.sim);
    const raise = (k: number): Command => ({
      type: 'terraform',
      mode: 'raise',
      points: [{ x: c.x + 700 + k * 40, z: c.z + 300 }],
      radius: 20,
    });
    const queue = Array.from({ length: 10 }, (_, k) => ({ seq: k, by: MATE, cmd: raise(k) }));
    const raised = () => {
      const w = new ClientWorld(t.sim.snapshot());
      w.applyFrame(structuredClone(frames.lay(t.sim, t.sim.collectFrame())));
      return queue.filter(
        (_, k) =>
          w.heightAt(c.x + 700 + k * 40, c.z + 300) >
          t.sim.terrain.heightAt(c.x + 700 + k * 40, c.z + 300) + 0.1,
      ).length;
    };
    frames.theirs(queue, ME);
    expect(raised()).toBe(10);
    // (That took it six milliseconds each: on to a machine that takes thirty.)
    const slow = new AheadFrames(undefined, () => (clock += 600));
    slow.theirs(queue, ME);
    slow.lay(t.sim, t.sim.collectFrame());
    slow.theirs(queue, ME);
    expect(slow.size).toBe(3);
  });

  it('refused, or lost on the way, it is as if it had never been', () => {
    const t = town();
    const c = connectPoint(t.sim);
    const before = map(t.shown, true);
    t.frames.add(1, { type: 'bulldoze', target: { kind: 'segment', id: streets(t.sim)[1]!.id } }, ME);
    t.frames.add(
      2,
      { type: 'terraform', mode: 'raise', points: [{ x: c.x + 420, z: c.z + 260 }], radius: 48 },
      ME,
    );
    t.frame();
    expect(map(t.shown, true)).not.toEqual(before);
    t.frames.done(1);
    t.frames.drop();
    t.frame();
    expect(map(t.shown, true)).toEqual(before);
  });

  it('what is only on its way can’t be spoken of, and what isn’t on the map isn’t foreseen', () => {
    expect(speaksOfAhead({ type: 'upgradeRoad', seg: STAND_IN + 4, road: 'avenue' })).toBe(true);
    expect(speaksOfAhead({ type: 'bulldoze', target: { kind: 'civic', id: 4 } })).toBe(false);
    expect(canForesee({ type: 'undo' })).toBe(true);
    expect(canForesee({ type: 'setTax', zone: 'R', wealth: 'all', rate: 9 })).toBe(false);
    const t = town();
    expect(foresee(t.sim, [], ME, t.sim.stats(true))).toBeNull();
  });
});

/** Houses and shops on the lots of a road. */
function housesOn(sim: Sim, id: number): number {
  const s = sim.state.net.segments.get(id)!;
  const on = new Set<number>();
  for (const bid of [s.left, s.right])
    for (const x of sim.state.net.blocks.get(bid)?.bld ?? []) if (x) on.add(x);
  return on.size;
}

describe('a long evening’s play', () => {
  it.each(['ahead', 'b', 'goods'])(
    'seed %s: the city plays as its twin does, and the page ends up with it',
    (seed) => {
      const t = town(seed);
      // The same city, played the same, on a machine that is shown nothing.
      const twin = Sim.fromSave(t.sim.save(''));
      twin.shared = true;
      t.sim.finishMatching();
      const rng = Rng.fromSeed(`evening:${seed}`);
      const pick = <T>(l: readonly T[]): T => l[Math.floor(rng.next() * l.length)]!;
      const c = connectPoint(t.sim);
      const spot = () => ({ x: c.x + 40 + rng.next() * 480, z: c.z - 260 + rng.next() * 520 });
      const some = (by: number): Command => {
        const s = t.sim.state;
        const seg = pick([...s.net.segments.keys()]);
        const a = spot();
        switch (Math.floor(rng.next() * 12)) {
          case 0:
          case 1:
            return {
              type: 'buildRoad',
              road: pick(['street', 'avenue', 'dirt'] as const),
              points: [a, { x: a.x + (rng.next() - 0.5) * 220, z: a.z + (rng.next() - 0.5) * 220 }],
            };
          case 2:
            return { type: 'upgradeRoad', seg, road: pick(['street', 'avenue'] as const) };
          case 3:
            return { type: 'bulldoze', target: { kind: 'segment', id: seg } };
          case 4:
            return { type: 'bulldoze', target: { kind: 'building', id: pick([...s.buildings.keys()]) ?? 1 } };
          case 5:
            return {
              type: 'zone',
              zone: pick(['R', 'C', 'none'] as const),
              area: { kind: 'segment', id: seg },
            };
          case 6:
            return {
              type: 'terraform',
              mode: pick(['raise', 'lower', 'smooth'] as const),
              points: [a],
              radius: 40,
            };
          case 7: {
            const p = t.sim.net.curve(seg).pointAt(20);
            return { type: 'placeStop', x: p.x, z: p.z };
          }
          case 8:
            return { type: 'setOneWay', seg, dir: pick([0, 1, -1] as const) };
          case 9: {
            const id = pick([...s.civics.keys()]);
            const len = t.sim.net.curve(seg).length;
            return {
              type: 'moveBuilding',
              id: id ?? 1,
              ...roadsidePose(t.sim.net, seg, rng.next() * len, by === ME ? 1 : -1, 16),
            };
          }
          case 10:
            return { type: 'redo' };
          default:
            return { type: 'undo' };
        }
      };
      /** On their way to the room, in its order; answered some frames later. */
      const line: { ref: number; cmd: Command; by: number; at: number }[] = [];
      let shownAhead = 0;
      let took = 0;
      for (let k = 0; k < 260; k++) {
        if (rng.next() < 0.5) {
          const by = rng.next() < 0.7 ? ME : MATE;
          const cmd = some(by);
          line.push({ ref: k + 1, cmd, by, at: k + 1 + Math.floor(rng.next() * 5) });
          // (The room turns some down, without a word to the city.)
          if (by === ME) t.frames.add(k + 1, cmd, ME);
        }
        while (line.length && line[0]!.at <= k) {
          const { ref, cmd, by } = line.shift()!;
          if (rng.next() < 0.1) t.frames.done(ref);
          else {
            const r = t.sim.dispatch(cmd, by);
            expect(twin.dispatch(cmd, by)).toEqual(r);
            if (r.ok) took++;
            if (by === ME) t.frames.done(ref);
          }
        }
        for (let n = Math.floor(rng.next() * 20); n > 0; n--) {
          t.sim.step();
          twin.step();
        }
        if (t.frame().ahead) shownAhead++;
      }
      for (const { ref } of line) t.frames.done(ref);
      t.frame();
      expect(took).toBeGreaterThan(30);
      expect(shownAhead).toBeGreaterThan(60);
      expect(partHashes(t.sim)).toEqual(partHashes(twin));
      expect(map(t.shown, true)).toEqual(map(t.plain, true));
    },
  );
});
