/**
 * The host's rules and everything Step Inside brought: what a guest may not do is turned away by the room where the
 * command alone says it, and by the city where it takes knowing whose work it is or what it costs, and doing it by way
 * of a redo is doing it all the same.
 */
import { describe, expect, it } from 'vitest';
import { DRESSES } from '../../src/data/dress';
import type { Command, CommandResult } from '../../src/sim/commands';
import { PERMISSIONS, roomRefusal, type Permission, type SharedRules } from '../../src/sim/rules';
import type { Sim } from '../../src/sim/sim';
import { landKey, snapTo } from '../../src/sim/park/plan';
import { zooPieces } from '../../src/sim/systems/zoo';
import { zooSpots } from '../../src/sim/world/zooPlan';
import { connectPoint, newSim, road } from '../helpers';
import { layZoo } from '../zooTown';

/** The host is 1; Ben, 2, may do what is named and nothing else. */
const letting = (...perms: Permission[]): SharedRules => ({
  ...{ host: 1, perms: { 2: perms }, spendLimit: null, roles: true },
});
const did = (sim: Sim, by: number, cmd: Command) => {
  const r = sim.dispatch(cmd, by);
  if (!r.ok) throw new Error(`${cmd.type}: ${r.reason}`);
  return r;
};
const said = (r: CommandResult) => (r.ok ? 'done' : r.reason);
const undo: Command = { type: 'undo' };
const redo: Command = { type: 'redo' };
const DRESS_UP: Command = { type: 'setDress', dress: DRESSES[0]!.id };

/** A park and a zoo of the host's, with a coaster and a carousel in the one and two pens in the other. */
function city() {
  const sim = newSim({ seed: 'zoo', sandbox: true });
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  sim.dispatch({ type: 'setWeather', seasons: false, intensity: 0 });
  const c = connectPoint(sim);
  road(sim, [c, { x: c.x + 620, z: c.z }], 'avenue');
  road(sim, [
    { x: c.x + 300, z: c.z },
    { x: c.x + 300, z: c.z - 260 },
  ]);
  const zoo = layZoo(sim, ['giraffe', 'monkey']);
  let best = { x: 0, z: 0, n: 0 };
  for (let x = c.x + 80; x < c.x + 560; x += 20)
    for (const z of [c.z - 20, c.z + 20]) {
      const r = sim.preview({ type: 'buildPark', x, z });
      const n = r.ok ? (r.info!.squares as number[]).length : 0;
      if (n > best.n) best = { x, z, n };
    }
  did(sim, 0, { type: 'buildPark', x: best.x, z: best.z });
  const ride = (kind: 'coaster' | 'carousel'): Extract<Command, { type: 'placeRide' }> => {
    for (let v = 8; v < 160; v += 4)
      for (const u of [0, 16, -16, 24, -24, 32, -32, 48, -48]) {
        const at = snapTo({ kind, turn: 0 }, u, v);
        const cmd = {
          ...{ type: 'placeRide' as const, kind, u: at.x, v: at.z, turn: 0 as const },
          ...(kind === 'coaster' ? { coaster: { ready: 'dragon' as never } } : {}),
        };
        if (sim.preview(cmd).ok) return cmd;
      }
    throw new Error(`no room for a ${kind}`);
  };
  const carousel = did(sim, 0, ride('carousel')).created![0]!;
  sim.setHistoryState([]);
  sim.shared = true;
  return { sim, zoo, carousel, ride };
}

describe('what the host hasn’t let a guest do', () => {
  it('each of the new tools wants what its kind has always wanted', () => {
    const { sim, zoo, carousel, ride } = city();
    const pen = { type: 'zooPen', civic: zoo.pens[0]!, animal: 'flamingo' } as const;
    const squares = [landKey(0, 1)];
    const at = sim.state.park!.things.get(carousel)!;
    /** What it needs, and whether the room can tell by itself. */
    const table: [Command, Permission, 'room' | 'city'][] = [
      [DRESS_UP, 'policies', 'room'],
      [{ type: 'setPark', price: 5 }, 'money', 'room'],
      [{ type: 'paintPark', on: false, squares }, 'bulldoze', 'room'],
      [{ type: 'paintPath', on: false, squares: [0] }, 'bulldoze', 'room'],
      [{ type: 'removeRide', id: carousel }, 'bulldoze', 'city'],
      [{ type: 'moveRide', id: carousel, u: at.u + 2, v: at.v, turn: at.turn }, 'bulldoze', 'city'],
      [pen, 'bulldoze', 'city'],
    ];
    for (const [cmd, need, who] of table) {
      const others = PERMISSIONS.map((p) => p.id).filter((p) => p !== need);
      const without = letting(...others);
      expect(roomRefusal(without, 2, cmd) !== null, cmd.type).toBe(who === 'room');
      expect(roomRefusal(letting(need), 2, cmd), cmd.type).toBeNull();
      sim.rules = without;
      const before = sim.hash();
      const r = sim.dispatch(cmd, 2);
      expect(r.ok, `${cmd.type}: ${said(r)}`).toBe(false);
      // (Squares with no path on them may be turned away for that first.)
      if (cmd.type !== 'paintPath') expect(said(r), cmd.type).toMatch(/^The host hasn't let you/);
      expect(sim.hash(), cmd.type).toBe(before);
      // The host does as they like.
      expect(roomRefusal(without, 1, cmd)).toBeNull();
    }
    // A ride that is one's own is one's own.
    sim.rules = letting();
    const mine = did(sim, 2, ride('carousel')).created![0]!;
    did(sim, 2, { type: 'removeRide', id: mine });
    // What costs money is held to what may be spent at once.
    sim.rules = { ...letting(), spendLimit: 100 };
    expect(said(sim.dispatch(ride('carousel'), 2))).toMatch(/Spending over \$100/);
    sim.rules = letting('policies');
    did(sim, 2, DRESS_UP);
  });

  it('doing it again is doing it: a redo is held to the rules as they are by then', () => {
    const { sim, carousel } = city();
    sim.rules = letting('policies', 'bulldoze', 'spend');
    did(sim, 2, DRESS_UP);
    did(sim, 2, undo);
    // The host thinks again.
    sim.rules = letting();
    const before = sim.hash();
    expect(said(sim.dispatch(redo, 2))).toBe("The host hasn't let you dress up the city");
    expect(sim.hash()).toBe(before);
    expect(sim.state.dress ?? null).toBeNull();
    // And again: it goes through, and may always be taken back.
    sim.rules = letting('policies');
    did(sim, 2, redo);
    expect(sim.state.dress).toBeDefined();
    sim.rules = letting();
    did(sim, 2, undo);

    sim.rules = letting('bulldoze');
    did(sim, 2, { type: 'removeRide', id: carousel });
    did(sim, 2, undo);
    sim.rules = letting();
    expect(said(sim.dispatch(redo, 2))).toBe("The host hasn't let you take down what others built");
    expect(sim.state.park!.things.has(carousel)).toBe(true);
    // A friend who comes in now is told the same: the rules hold on every page, whoever joined when.
    const list = JSON.parse(JSON.stringify(sim.historyState())) as ReturnType<Sim['historyState']>;
    sim.setHistoryState(list);
    expect(said(sim.dispatch(redo, 2))).toMatch(/take down what others built/);
  });

  it('money spent again is held to the spending limit', () => {
    const { sim, ride } = city();
    sim.rules = letting();
    did(sim, 2, ride('carousel'));
    did(sim, 2, undo);
    sim.rules = { ...letting(), spendLimit: 100 };
    expect(said(sim.dispatch(redo, 2))).toMatch(/Spending over \$100/);
    sim.rules = null;
    did(sim, 2, redo);
  });

  it('one player’s own history is as it always was: nothing more is kept of a city played alone', () => {
    const { sim, ride } = city();
    sim.shared = false;
    did(sim, 0, ride('carousel'));
    did(sim, 0, undo);
    const h = sim.historyState()[0]![1];
    expect(h.redo[0]).not.toHaveProperty('did');
    expect(h.redo[0]).not.toHaveProperty('ids');
  });
});

describe('whose a thing is, after an undo', () => {
  it('a ride brought back keeps its number: no friend’s pen has it meanwhile, nor a say over the ride', () => {
    const { sim, ride } = city();
    sim.rules = letting('spend');
    const mine = did(sim, 1, ride('carousel')).created![0]!;
    did(sim, 1, undo);
    // Ben builds in the meantime.
    const def = 'zoo_flamingo';
    const at = zooSpots(zooPieces(sim.state), def).find(
      (p) => sim.preview({ type: 'placeBuilding', def, ...p }).ok,
    )!;
    const pen = did(sim, 2, { type: 'placeBuilding', def, ...at }).created![0]!;
    expect(pen).not.toBe(mine);
    did(sim, 1, redo);
    expect(sim.state.park!.things.has(mine)).toBe(true);
    expect([sim.state.builtBy.get(mine), sim.state.builtBy.get(pen)]).toEqual([1, 2]);
    expect(said(sim.dispatch({ type: 'removeRide', id: mine }, 2))).toMatch(/take down what others built/);
  });
});
