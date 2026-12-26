/**
 * A theme park two players share, each with an undo of their own (the bug swarm's rules for the rest of the city): an
 * undo never puts a park on a street, a ride on a ride or a field under nothing, and nobody takes a friend's rides away
 * with the gate.
 */
import { describe, expect, it } from 'vitest';
import type { Command, CommandResult } from '../../src/sim/commands';
import { checkInvariants } from '../../src/sim/invariants';
import {
  boxOf,
  fineKey,
  frameOf,
  landAt,
  landKey,
  LAND_M,
  snapTo,
  squaresOf,
  toWorld,
  whyNot,
} from '../../src/sim/park/plan';
import type { SharedRules } from '../../src/sim/rules';
import type { Vec2 } from '../../src/sim/geom';
import type { Sim } from '../../src/sim/sim';
import { connectPoint, newSim, road } from '../helpers';

/** Ada is 1 and Sam 2: a city with an avenue, everything open and money no matter. */
function shared(rules: SharedRules | null = null): Sim {
  const sim = newSim({ seed: 'zoo', sandbox: true });
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  sim.dispatch({ type: 'setWeather', seasons: false, intensity: 0 });
  const c = connectPoint(sim);
  road(sim, [c, { x: c.x + 620, z: c.z }], 'avenue');
  sim.setHistoryState([]);
  sim.shared = true;
  sim.rules = rules;
  return sim;
}
const did = (sim: Sim, by: number, cmd: Command) => {
  const r = sim.dispatch(cmd, by);
  if (!r.ok) throw new Error(`${cmd.type}: ${r.reason}`);
  checkInvariants(sim);
  return r;
};
const undo = (sim: Sim, by: number): CommandResult => sim.dispatch({ type: 'undo' }, by);
const redo = (sim: Sim, by: number): CommandResult => sim.dispatch({ type: 'redo' }, by);
/** Turned away, and the city left to the bit as it was. */
const refused = (sim: Sim, what: () => CommandResult, why: RegExp) => {
  const before = sim.hash();
  const r = what();
  expect(r.ok ? 'done' : r.reason).toMatch(why);
  expect(sim.hash()).toBe(before);
};

/** The best place along the avenue for a gate, and one beside it for something else. */
function gate(sim: Sim, by: number, not = -1000): number {
  const c = connectPoint(sim);
  let best: { x: number; z: number; n: number } | null = null;
  for (let x = c.x + 80; x < c.x + 560; x += 20)
    for (const dz of [-20, 20]) {
      if (Math.abs(x - not) < 40) continue;
      const r = sim.preview({ type: 'buildPark', x, z: c.z + dz });
      const n = r.ok ? (r.info!.squares as number[]).length : 0;
      if (n > (best?.n ?? 0)) best = { x, z: c.z + dz, n };
    }
  return did(sim, by, { type: 'buildPark', x: best!.x, z: best!.z }).created![0]!;
}
/** Where a carousel finds room, and a path to it. */
function spot(sim: Sim): { u: number; v: number; turn: 0 } {
  for (let v = 8; v < 160; v += 4)
    for (const u of [16, -16, 24, -24, 32, -32]) {
      const at = snapTo({ kind: 'carousel', turn: 0 }, u, v);
      const cmd = { u: at.x, v: at.z, turn: 0 as const };
      if (sim.preview({ type: 'placeRide', kind: 'carousel', ...cmd }).ok) return cmd;
    }
  throw new Error('no room');
}
const carousel = (sim: Sim, by: number, at = spot(sim)): number =>
  did(sim, by, { type: 'placeRide', kind: 'carousel', ...at }).created![0]!;
/** The furthest square back of the field, straight behind the gate, and its middle in the world. */
function back(sim: Sim) {
  const { land } = sim.state.park!;
  let j = 0;
  while (land[landKey(0, j + 1)]) j++;
  return landKey(0, j);
}
/** A street from the avenue straight back through the field, the way in at the gate. */
const through = (sim: Sim): [Vec2, Vec2] => {
  const f = frameOf(sim.state.park)!;
  const on = sim.net.nearestSegment({ x: f.x, z: f.z }, 40, () => true)!;
  return [{ x: on.x, z: on.z }, toWorld(f, 0, 60)];
};

describe('a park that comes back', () => {
  it('stays away from a street a friend has built over its field since', () => {
    const sim = shared();
    const id = gate(sim, 1);
    const f = frameOf(sim.state.park)!;
    const points = through(sim);
    did(sim, 1, { type: 'removeRide', id });
    did(sim, 2, { type: 'buildRoad', road: 'street', points });
    refused(sim, () => undo(sim, 1), /something else has been built there since/);
    did(sim, 2, { type: 'undo' });
    did(sim, 1, { type: 'undo' });
    expect(frameOf(sim.state.park)).toEqual(f);
  });

  it('nor does what a friend has cleared come back into it', () => {
    const sim = shared();
    gate(sim, 1);
    const points = through(sim);
    did(sim, 1, { type: 'undo' });
    const street = did(sim, 2, { type: 'buildRoad', road: 'street', points }).created!;
    for (const seg of street) did(sim, 2, { type: 'bulldoze', target: { kind: 'segment', id: seg } });
    gate(sim, 1);
    refused(sim, () => undo(sim, 2), /the theme park is there now/);
    did(sim, 1, { type: 'undo' });
    did(sim, 2, { type: 'undo' });
  });
});

describe('its field and its rides', () => {
  it('a field stays under what a friend has set on it, and a given up one stays a friend’s street', () => {
    const sim = shared();
    gate(sim, 1);
    const more = landKey(0, landAt(back(sim))[1] + 1);
    did(sim, 1, {
      type: 'paintPark',
      on: true,
      squares: [more, more + 1, more - 1, more - 2].filter((k) => k >= 0),
    });
    const [i, j] = landAt(more);
    const at = snapTo({ kind: 'carousel', turn: 0 }, i * LAND_M, j * LAND_M + 4);
    carousel(sim, 2, { u: at.x, v: at.z, turn: 0 });
    refused(sim, () => undo(sim, 1), /the park has changed there since/);
    did(sim, 2, { type: 'undo' });
    did(sim, 1, { type: 'undo' });
    expect(sim.state.park!.land[more]).toBe(0);
  });

  it('grass stays under a friend’s path', () => {
    const sim = shared();
    gate(sim, 1);
    const more = landKey(0, landAt(back(sim))[1] + 1);
    did(sim, 1, { type: 'paintPark', on: true, squares: [more] });
    const [i, j] = landAt(more);
    const path = fineKey(4 * i + 1, 4 * j + 1);
    did(sim, 2, { type: 'paintPath', on: true, squares: [path] });
    refused(sim, () => undo(sim, 1), /the park has changed there since/);
    // (Theirs taken up again, it goes.)
    did(sim, 2, { type: 'undo' });
    did(sim, 1, { type: 'undo' });
    expect(sim.state.park!.land[more]).toBe(0);
  });

  it('a ride comes back beside a friend’s path, never on it', () => {
    const sim = shared();
    gate(sim, 1);
    const at = spot(sim);
    const id = carousel(sim, 1, at);
    did(sim, 1, { type: 'removeRide', id });
    const [k] = squaresOf(boxOf({ kind: 'carousel', ...at }));
    did(sim, 2, { type: 'paintPath', on: true, squares: [k!] });
    refused(sim, () => undo(sim, 1), /the park has changed there since/);
    did(sim, 2, { type: 'undo' });
    did(sim, 1, { type: 'undo' });
    expect(sim.state.park!.things.has(id)).toBe(true);
  });

  it('a path comes back beside what a friend has set down there, never under it', () => {
    const sim = shared();
    gate(sim, 1);
    // A path across the lawn, taken up again by Ada; Sam's carousel goes there.
    const at = spot(sim);
    const under = squaresOf(boxOf({ kind: 'carousel', ...at }));
    did(sim, 1, { type: 'paintPath', on: true, squares: under });
    did(sim, 1, { type: 'paintPath', on: false, squares: under });
    carousel(sim, 2, at);
    refused(sim, () => undo(sim, 1), /the park has changed there since/);
    did(sim, 2, { type: 'undo' });
    did(sim, 1, { type: 'undo' });
    expect(under.every((k) => sim.state.park!.paths[k])).toBe(true);
  });

  it('two carousels never stand in one another', () => {
    const sim = shared();
    gate(sim, 1);
    const at = spot(sim);
    const id = carousel(sim, 1, at);
    did(sim, 1, { type: 'removeRide', id });
    const other = carousel(sim, 2, at);
    refused(sim, () => undo(sim, 1), /the park has changed there since/);
    // Moved away and back again, over one that took its place meanwhile.
    did(sim, 2, { type: 'moveRide', id: other, ...spot(sim) });
    const mine = carousel(sim, 1, at);
    refused(sim, () => undo(sim, 2), /the park has changed there since/);
    const { park } = sim.state;
    for (const t of park!.things.values()) if (t.kind !== 'gate') expect(whyNot(park!, t, t.id)).toBeNull();
    did(sim, 1, { type: 'removeRide', id: mine });
    did(sim, 2, { type: 'undo' });
  });

  it('what was done in one park is never undone in another, nor where there is none', () => {
    const sim = shared();
    const id = gate(sim, 1);
    const x = frameOf(sim.state.park)!.x;
    const k = back(sim);
    did(sim, 2, { type: 'paintPark', on: false, squares: [k] });
    const path = sim.state.park!.paths.indexOf(1);
    did(sim, 2, { type: 'paintPath', on: false, squares: [path] });
    did(sim, 1, { type: 'removeRide', id });
    refused(sim, () => undo(sim, 2), /the park has changed there since/);
    expect(sim.state.park).toBeUndefined();
    gate(sim, 1, x);
    refused(sim, () => undo(sim, 2), /the park has changed there since/);
    // The first one back again, and it is as it was.
    did(sim, 1, { type: 'undo' });
    did(sim, 1, { type: 'undo' });
    did(sim, 2, { type: 'undo' });
    did(sim, 2, { type: 'undo' });
    expect([sim.state.park!.paths[path], sim.state.park!.land[k]]).toEqual([1, 1]);
    did(sim, 2, { type: 'redo' });
    expect(redo(sim, 2).ok).toBe(true);
    checkInvariants(sim);
  });
});

describe('whose it is', () => {
  it('a guest’s gate stays while a friend’s ride is behind it; theirs alone may go', () => {
    const sim = shared({ host: 1, perms: { 2: [] }, spendLimit: null });
    const id = gate(sim, 2);
    const theirs = carousel(sim, 2);
    const mine = carousel(sim, 1);
    refused(sim, () => sim.dispatch({ type: 'removeRide', id }, 2), /let you take down what others built/);
    refused(sim, () => sim.dispatch({ type: 'removeRide', id: mine }, 2), /let you take down/);
    did(sim, 2, { type: 'removeRide', id: theirs });
    did(sim, 1, { type: 'removeRide', id: mine });
    did(sim, 2, { type: 'removeRide', id });
    expect(sim.state.park).toBeUndefined();
    expect(sim.state.builtBy.has(id)).toBe(false);
  });
});
