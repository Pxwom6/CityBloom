import { describe, expect, it } from 'vitest';
import { Ahead, piecesOf } from '../src/client/ahead';
import { ClientWorld, STAND_IN } from '../src/client/world';
import { CIVIC } from '../src/data/civic';
import { ZONE_LETTERS } from '../src/data/zones';
import type { Command, CommandResult } from '../src/sim/commands';
import type { FrameDiff } from '../src/sim/protocol';
import { Rng } from '../src/sim/rng';
import { Sim } from '../src/sim/sim';
import { roadEndPose, roadsidePose } from '../src/sim/world/civic';
import { SHORE_HEIGHT } from '../src/data/world';
import { buildTown, connectPoint, road, serveTown } from './helpers';

/**
 * What a player does in a shared city is on show before the room has answered (net-smooth). The picture is
 * tried against a second one that is told nothing beforehand: whatever was shown, and however the room
 * decided, the two are the same city once the answers are in.
 */
function town() {
  const sim = Sim.create({ seed: 'ahead', preset: 'river' });
  buildTown(sim, { zone: true });
  serveTown(sim);
  sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 500_000 });
  for (let k = 0; k < 60 * 24 * 3; k++) sim.step();
  sim.collectFrame();
  const [shown, plain] = [new ClientWorld(sim.snapshot()), new ClientWorld(sim.snapshot())];
  const roads = new Set<number>();
  const ahead = new Ahead(shown, { show: (k) => roads.add(k), drop: (k) => roads.delete(k) });
  /** The worker's next frame, for both. */
  const frame = () => {
    const diff = sim.collectFrame();
    plain.applyFrame(structuredClone(diff) as FrameDiff);
    shown.applyFrame(diff);
    ahead.frame(diff);
  };
  frame();
  return { sim, shown, plain, ahead, roads, frame };
}

/** Everything of the city this page draws that a command ahead of its answer may touch. */
const picture = (w: ClientWorld) => ({
  civics: [...w.civics.values()].sort((a, b) => a.id - b.id),
  buildings: [...w.buildings.values()].sort((a, b) => a.id - b.id),
  zones: [...w.netState.blocks.values()]
    .sort((a, b) => a.id - b.id)
    .map((b) => [b.id, [...b.zone].join(''), [...b.bld].join()]),
  roads: [...w.netState.segments.keys()].sort((a, b) => a - b),
});

/** A spot for a civic building the sim would take. */
function spot(sim: Sim, def: string, skip = 0): Extract<Command, { type: 'placeBuilding' }> {
  const d = CIVIC.get(def)!;
  for (const [id, seg] of sim.state.net.segments) {
    if (seg.type !== 'street' && seg.type !== 'avenue') continue;
    const len = sim.net.curve(id).length;
    for (let s = d.w; s < len - d.w; s += 12)
      for (const side of [1, -1] as const) {
        const cmd = { type: 'placeBuilding' as const, def, ...roadsidePose(sim.net, id, s, side, d.d) };
        if (sim.preview(cmd).ok && skip-- <= 0) return cmd;
      }
  }
  throw new Error(`nowhere for ${def}`);
}

describe('what I do in a shared city is on show at once (net-smooth)', () => {
  it('a building stands there, its money gone; then the real one takes its place', () => {
    const { sim, shown, plain, ahead, frame } = town();
    const cmd = spot(sim, 'park_small');
    const before = shown.civics.size;
    const p = sim.preview(cmd);
    expect(ahead.show(1, cmd, p)).toBe('place');
    expect(shown.civics.size).toBe(before + 1);
    expect(ahead.spent).toBe(p.ok ? p.cost : NaN);
    expect(ahead.spent).toBeGreaterThan(0);
    // It can't be picked: there is nothing to ask the sim about it.
    expect(shown.civicAt(cmd.x, cmd.z)).toBeNull();
    // The city's own news doesn't move it.
    sim.step();
    frame();
    expect(shown.civics.size).toBe(before + 1);
    const r = sim.dispatch(cmd);
    ahead.answer(1, r.ok);
    // Still there until the real one comes, so nothing flickers.
    expect(shown.civics.size).toBe(before + 1);
    frame();
    expect([...shown.civics.keys()].some((id) => id >= STAND_IN)).toBe(false);
    expect(shown.civicAt(cmd.x, cmd.z)?.def).toBe('park_small');
    expect(ahead.spent).toBe(0);
    expect(picture(shown)).toEqual(picture(plain));
  });

  it('a pier at a street’s end stands at its own height from the first, not down on the river bed', () => {
    const sim = Sim.create({ seed: 's1', preset: 'river', sandbox: true });
    sim.testMode = true;
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    const z = 530;
    const dry = (x: number) => sim.terrain.heightAt(x, z) >= SHORE_HEIGHT;
    let x = 200;
    while (!(dry(x) && !dry(x + 4) && sim.terrain.heightAt(x - 60, z) >= 0.8)) x += 4;
    const street = [
      { x: x - 64, z },
      { x: x - 4, z },
    ];
    const seg = road(sim, street).created![0]!;
    for (const def of ['ferrypier', 'fishingpier', 'outflow']) {
      const cmd = {
        type: 'placeBuilding' as const,
        def,
        ...roadEndPose(sim.net, seg, 1, CIVIC.get(def)!.d),
      };
      const shown = new ClientWorld(sim.snapshot());
      const ahead = new Ahead(shown, { show: () => undefined, drop: () => undefined });
      expect(ahead.show(1, cmd, sim.preview(cmd)), def).toBe('place');
      const early = [...shown.civics.values()].find((c) => c.def === def)!;
      const r = sim.dispatch(cmd);
      if (!r.ok) throw new Error(r.reason);
      const real = new ClientWorld(sim.snapshot()).civics.get(r.created![0]!)!;
      expect(early.y, def).toBeCloseTo(real.y, 1);
      sim.dispatch({ type: 'undo' });
    }
  });

  it('refused, it is taken back; what the sim wouldn’t take isn’t shown', () => {
    const { sim, shown, plain, ahead, roads } = town();
    const cmd = spot(sim, 'park_small');
    ahead.show(1, cmd, sim.preview(cmd));
    ahead.answer(1, false);
    expect(picture(shown)).toEqual(picture(plain));
    expect(ahead.show(2, cmd, { ok: false, reason: 'no' } as CommandResult)).toBeNull();
    expect(ahead.size).toBe(0);
    const c = connectPoint(sim);
    const road: Command = {
      type: 'buildRoad',
      road: 'street',
      points: [
        { x: c.x + 60, z: c.z },
        { x: c.x + 60, z: c.z + 90 },
      ],
    };
    ahead.show(3, road, { ok: true, cost: 100, info: { pieces: piecesOf(road.points) } } as CommandResult);
    expect(roads.has(3)).toBe(true);
    expect(ahead.spent).toBe(100);
    ahead.answer(3, false);
    expect(roads.size).toBe(0);
    expect(ahead.spent).toBe(0);
  });

  it('a bulldozed house is gone, whatever news of it comes, and back if the room says no', () => {
    const { sim, shown, plain, ahead, frame } = town();
    const [a, b] = [...shown.buildings.keys()] as [number, number];
    const gone = (id: number): Command => ({ type: 'bulldoze', target: { kind: 'building', id } });
    for (const [k, id] of [a, b].entries())
      expect(ahead.show(k, gone(id), sim.preview(gone(id)))).toBe('bulldoze');
    expect(shown.buildings.has(a) || shown.buildings.has(b)).toBe(false);
    for (const id of [a, b]) sim.markBuildingDirty(id);
    frame();
    expect(shown.buildings.has(a) || shown.buildings.has(b)).toBe(false);
    // One is refused; a friend cleared the other first, and it doesn't come back.
    sim.dispatch(gone(b), 2);
    frame();
    ahead.answer(0, false);
    ahead.answer(1, false);
    expect(shown.buildings.has(a)).toBe(true);
    expect(shown.buildings.has(b)).toBe(false);
    expect(picture(shown)).toEqual(picture(plain));
  });

  it('zones are painted at once, on top of what a friend paints meanwhile', () => {
    const { sim, shown, plain, ahead, frame } = town();
    // A block with open ground: mine over one half, a friend's over the other.
    const b = [...sim.state.net.blocks.values()].find(
      (b) => b.cols >= 6 && b.valid.every((v, i) => v && !b.bld[i]),
    )!;
    const brush = (zone: 'C' | 'I', i: number): Command => ({
      type: 'zone',
      zone,
      area: { kind: 'brush', points: [sim.net.cellCenter(b.id, i)], radius: 5 },
    });
    const mine = brush('C', 0);
    const theirs = brush('I', 5);
    const now = (w: ClientWorld, i: number) => w.netState.blocks.get(b.id)!.zone[i];
    const was = now(shown, 0);
    ahead.show(1, mine, sim.preview(mine));
    expect(now(shown, 0)).toBe(ZONE_LETTERS.C);
    sim.dispatch(theirs, 2);
    frame();
    expect(now(shown, 0)).toBe(ZONE_LETTERS.C);
    expect(now(shown, 5)).toBe(ZONE_LETTERS.I);
    ahead.answer(1, false);
    expect(now(shown, 0)).toBe(was);
    expect(picture(shown)).toEqual(picture(plain));
  });

  it('zones painted over each other go back to what was there, whichever of them the room turns down', () => {
    const { sim, shown, plain, ahead } = town();
    const b = [...sim.state.net.blocks.values()].find(
      (b) => b.cols >= 6 && b.valid.every((v, i) => v && !b.bld[i]),
    )!;
    const brush = (zone: 'R' | 'C' | 'I', radius: number): Command => ({
      type: 'zone',
      zone,
      area: { kind: 'brush', points: [sim.net.cellCenter(b.id, 0)], radius },
    });
    const now = () => shown.netState.blocks.get(b.id)!.zone[0];
    const was = now();
    // A line that drops answers them all at once, in the order they were asked; a room, one by one.
    for (const order of [
      [1, 2, 3],
      [3, 2, 1],
      [2, 1, 3],
      [1, 3, 2],
    ]) {
      for (const [k, zone, radius] of [
        [1, 'C', 12],
        [2, 'I', 20],
        [3, 'C', 5],
      ] as const) {
        const cmd = brush(zone, radius);
        ahead.show(k, cmd, sim.preview(cmd));
      }
      expect(now()).toBe(ZONE_LETTERS.C);
      ahead.answer(order[0]!, false);
      ahead.answer(order[1]!, false);
      // The one still on its way is on show, and nothing of the others.
      expect([order, now()]).toEqual([order, ZONE_LETTERS[order[2] === 2 ? 'I' : 'C']]);
      ahead.answer(order[2]!, false);
      expect([order, now()]).toEqual([order, was]);
      expect(picture(shown)).toEqual(picture(plain));
    }
  });

  it('whatever is shown and however the room decides, it comes to the same city', () => {
    const { sim, shown, plain, ahead, roads, frame } = town();
    const rng = Rng.fromSeed('ahead-soak');
    const c = connectPoint(sim);
    /** Sent, and when the room answers (frames from now); some never get there. */
    const line: { key: number; cmd: Command; due: number; lost: boolean }[] = [];
    let shownCount = 0;
    let refused = 0;
    for (let k = 1; k <= 400; k++) {
      const pick = rng.int(6);
      let cmd: Command | null = null;
      const x = c.x + rng.int(480);
      const z = c.z - 200 + rng.int(400);
      if (pick < 3)
        cmd = {
          type: 'zone',
          zone: (['R', 'C', 'I', 'none'] as const)[rng.int(4)]!,
          area: { kind: 'brush', points: [{ x, z }], radius: 8 + rng.int(20) },
        };
      else if (pick === 3) {
        const ids = [...shown.buildings.keys()];
        if (ids.length)
          cmd = { type: 'bulldoze', target: { kind: 'building', id: ids[rng.int(ids.length)]! } };
      } else if (pick === 4 && k % 5 === 0) {
        try {
          cmd = spot(sim, 'park_small', rng.int(3));
        } catch {
          cmd = null;
        }
      } else if (pick === 5) {
        const ids = [...shown.civics.values()].filter((c) => c.def === 'park_small' && c.id < STAND_IN);
        if (ids.length)
          cmd = { type: 'bulldoze', target: { kind: 'civic', id: ids[rng.int(ids.length)]!.id } };
      }
      if (cmd) {
        // A friend's go straight in; mine are shown and wait for the room.
        if (rng.int(3) === 0) sim.dispatch(cmd, 2);
        else {
          ahead.show(k, cmd, sim.preview(cmd));
          if (ahead.shows(k)) shownCount++;
          line.push({ key: k, cmd, due: k + 1 + rng.int(6), lost: rng.int(8) === 0 });
        }
      }
      for (const w of [...line]) {
        if (w.due > k) break;
        line.shift();
        const ok = !w.lost && sim.dispatch(w.cmd, 1).ok;
        if (!ok) refused++;
        ahead.answer(w.key, ok);
      }
      for (let i = 0; i < 4; i++) sim.step();
      frame();
    }
    for (const w of line) ahead.answer(w.key, sim.dispatch(w.cmd, 1).ok);
    frame();
    expect(shownCount).toBeGreaterThan(100);
    expect(refused).toBeGreaterThan(10);
    expect(ahead.size).toBe(0);
    expect(roads.size).toBe(0);
    expect(picture(shown)).toEqual(picture(plain));
  });
});
