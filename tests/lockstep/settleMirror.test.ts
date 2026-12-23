import { describe, expect, it } from 'vitest';
import { ClientWorld } from '../../src/client/world';
import type { Command } from '../../src/sim/commands';
import { Sim } from '../../src/sim/sim';
import { connectPoint } from '../helpers';

/**
 * A shared city settles (a friend comes in, ten minutes have gone by) and every page carries on from a fresh copy:
 * the page's picture must still be told what had changed since its last frame, a twentieth of a second ago.
 */
describe('a settle between two frames', () => {
  it('leaves nothing on the map that neither city has', () => {
    const sim = Sim.create({ seed: 'settle', disasters: false });
    sim.testMode = true;
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 500_000 });
    const c = connectPoint(sim);
    const road = (ax: number, az: number, bx: number, bz: number): Command => ({
      type: 'buildRoad',
      road: 'street',
      points: [
        { x: c.x + ax, z: c.z + az },
        { x: c.x + bx, z: c.z + bz },
      ],
    });
    const go = (cmd: Command) => expect(sim.dispatch(cmd)).toMatchObject({ ok: true });
    go(road(0, 0, 400, 0));
    go(road(120, -150, 120, 0));
    const world = new ClientWorld(structuredClone(sim.snapshot()));
    sim.collectFrame();
    const treesNow = () => [...sim.state.trees];
    // The street is cut in two by one across it, and one is taken away: the page hasn't heard.
    const before = treesNow();
    go(road(240, -150, 240, 150));
    const gone = [...sim.state.net.segments.values()].find((s) => {
      const p = sim.net.curve(s.id).pointAt(sim.net.curve(s.id).length / 2);
      return Math.abs(p.x - c.x - 120) < 2 && p.z < c.z - 20;
    })!;
    go({ type: 'bulldoze', target: { kind: 'segment', id: gone.id } });
    expect(treesNow()).not.toEqual(before);

    const fresh = Sim.fromSave(sim.save(''));
    fresh.takeOverFrom(sim);
    world.applyFrame(structuredClone(fresh.collectFrame()));
    const net = fresh.state.net;
    const ids = (m: ReadonlyMap<number, unknown>) => [...m.keys()].sort((a, b) => a - b);
    expect(ids(world.netState.segments)).toEqual(ids(net.segments));
    expect(ids(world.netState.nodes)).toEqual(ids(net.nodes));
    expect(ids(world.netState.blocks)).toEqual(ids(net.blocks));
    expect([...world.trees]).toEqual([...fresh.state.trees]);
  });
});
