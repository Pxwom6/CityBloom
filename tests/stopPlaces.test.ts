import { describe, expect, it } from 'vitest';
import { challengeFor, LANDS_WEEK } from '../src/data/challenges';
import { connectPoint, newSim, road } from './helpers';

describe('where a bus or tram stop stands', () => {
  const town = () => {
    const sim = newSim({ seed: 'goods' });
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 3_000_000 });
    const c = connectPoint(sim);
    const at = (x: number, z: number) => ({ x: c.x + x, z: c.z + z });
    road(sim, [c, at(390, 0)]);
    sim.dispatch({
      type: 'setTram',
      seg: sim.net.nearestSegment(at(200, 0), 3)!.seg,
      on: true,
    });
    const stop = (x: number, tram = true) => {
      const r = sim.dispatch({ type: 'placeStop', ...at(x, 0), tram });
      if (!r.ok) throw new Error(r.reason);
      return r.created![0]!;
    };
    /** Metres along the street from the highway's end. */
    const x = (id: number) => sim.state.transit.stops.get(id)!.x - c.x;
    return { sim, at, stop, x };
  };

  it('is clear of a side street, a level crossing and a roundabout built there later', () => {
    const { sim, at, stop, x } = town();
    const [side, rails, ring, far] = [100, 180, 260, 330].map((p) => stop(p)) as [
      number,
      number,
      number,
      number,
    ];
    expect([side, rails, ring, far].map(x)).toEqual([100, 180, 260, 330]);
    const before = sim.hash();
    road(sim, [at(100, -100), at(100, 100)]);
    // The platform (seven metres either way) is past the side street's kerb.
    expect(Math.abs(x(side) - 100)).toBeGreaterThan(12);
    expect(Math.abs(x(side) - 100)).toBeLessThan(25);
    road(sim, [at(180, -150), at(180, 150)], 'rail');
    expect(Math.abs(x(rails) - 180)).toBeGreaterThan(12);
    const r = sim.dispatch({ type: 'roundabout', at: at(260, 0) });
    if (!r.ok) throw new Error(r.reason);
    const node = [...sim.state.net.nodes.values()].find((n) => n.roundabout)!;
    expect(Math.abs(x(ring) - 260)).toBeGreaterThan(node.roundabout! + 7);
    expect(x(far)).toBe(330);
    // Each still stands on its street, and undo puts them back.
    for (const st of sim.state.transit.stops.values())
      expect(sim.net.curve(st.seg).project(st)).toMatchObject({ d: expect.closeTo(0, 3) });
    for (let k = 0; k < 3; k++) sim.dispatch({ type: 'undo' });
    expect(sim.hash()).toBe(before);
  });

  it('and of one that is there already: it slides along to where there is room', () => {
    const { sim, at, stop, x } = town();
    road(sim, [at(100, -100), at(100, 100)]);
    const bus = stop(102, false);
    expect(x(bus)).toBeGreaterThan(108);
    expect(x(bus)).toBeLessThan(120);
    // The hint shows it there before it is paid for.
    expect(sim.preview({ type: 'placeStop', ...at(101, 0), tram: true }).info).toMatchObject({
      x: expect.closeTo(at(100, 0).x + 14, -1),
    });
    // Changing something else on the road leaves it where it is.
    const was = { ...sim.state.transit.stops.get(bus)! };
    road(sim, [at(300, 0), at(300, 100)]);
    expect(sim.state.transit.stops.get(bus)).toMatchObject({
      x: expect.closeTo(was.x, 6),
      z: expect.closeTo(was.z, 6),
    });
  });

  it('and one an older version left on a corner moves with the first road built, which can be undone and redone', () => {
    const { sim, at, stop, x } = town();
    const id = stop(200, false);
    road(sim, [at(100, -100), at(100, 100)]);
    const corner = sim.net.nearestSegment(at(100, 0), 3)!;
    Object.assign(sim.state.transit.stops.get(id)!, corner);
    const was = sim.state.transit.stops.get(id)!.x - at(0, 0).x;
    road(sim, [at(300, 0), at(300, 100)]);
    const now = x(id);
    expect(Math.abs(now - 100)).toBeGreaterThan(8);
    for (let k = 0; k < 2; k++) {
      expect(sim.dispatch({ type: 'undo' })).toMatchObject({ ok: true });
      expect(x(id)).toBe(was);
      expect(sim.dispatch({ type: 'redo' })).toMatchObject({ ok: true });
      expect(x(id)).toBe(now);
    }
  });

  it('nor past the end of a short street off a big roundabout', () => {
    const { sim, at, stop } = town();
    const id = stop(385);
    expect(sim.dispatch({ type: 'roundabout', at: at(337, 0), radius: 40 })).toMatchObject({ ok: true });
    const st = sim.state.transit.stops.get(id)!;
    expect(st.s).toBeGreaterThanOrEqual(0);
    expect(st.s).toBeLessThanOrEqual(sim.net.curve(st.seg).length);
  });

  it('(a challenge from before week 56 puts it where its runs did)', () => {
    const { sim, at, stop, x } = town();
    road(sim, [at(100, -100), at(100, 100)]);
    const def = challengeFor(LANDS_WEEK - 1);
    sim.state.options.challenge = def;
    sim.state.scenario = {
      id: def.id,
      start: 0,
      status: 'playing',
      stars: 0,
      end: -1,
      reason: '',
      held: [],
    };
    expect(x(stop(102))).toBeCloseTo(102, 6);
  });
});
