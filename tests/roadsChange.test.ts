/**
 * What drives in a city whose roads are being built: a player draws a street or tries a roundabout, and whatever
 * is on the roads goes on from where it is. Nobody hops, and nobody ends up in anybody else.
 */
import { describe, expect, it } from 'vitest';
import type { Command } from '../src/sim/commands';
import { collisions, drawn, streets, type Streets } from './streets';

const RAIL = new URL('./fixtures/streets/rail.citybloom', import.meta.url);
const FRAME = 8 / 60;

/** The town with its trams, buses and roundabout, at `hour` once its streets have filled, with money to build. */
function town(hour: number): Streets {
  const s = streets(RAIL);
  s.sim.testMode = true;
  s.sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 9_000_000 });
  s.sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  const from = s.tick + 400;
  while (s.tick < from || s.hour < hour || s.hour > hour + 1) s.step(0.5);
  return s;
}

/** Vehicles standing in one another, a second at a time, for `seconds`; and the farthest a car moved in a frame. */
function after(s: Streets, seconds: number): { hits: number[]; hop: number } {
  const hits: number[] = [];
  let hop = 0;
  let was = new Map(s.traffic.cars.map((c) => [c.id, { x: c.x, z: c.z }]));
  for (let k = 0; k < seconds; k++) {
    let n = 0;
    for (let f = 0; f < 60; f++) {
      s.step(FRAME);
      for (const c of s.traffic.cars) {
        const p = was.get(c.id);
        if (p) hop = Math.max(hop, Math.hypot(c.x - p.x, c.z - p.z));
      }
      was = new Map(s.traffic.cars.map((c) => [c.id, { x: c.x, z: c.z }]));
      if (f % 10 === 0) n += collisions(drawn(s)).length;
    }
    hits.push(n / 6);
  }
  return { hits, hop };
}

describe('a roundabout', () => {
  const busiest = (s: Streets) => {
    const near = (n: { x: number; z: number }) =>
      s.traffic.cars.filter((c) => Math.hypot(c.x - n.x, c.z - n.z) < 40).length;
    return [...s.sim.state.net.nodes.values()]
      .filter((n) => !n.roundabout && s.sim.net.segmentsAt(n.id).length >= 3)
      .sort((a, b) => near(b) - near(a));
  };
  for (const [name, off] of [
    ['taken off again', (node: number): Command => ({ type: 'removeRoundabout', node })],
    ['undone', (): Command => ({ type: 'undo' })],
  ] as const)
    it(`${name} with cars on it leaves none standing in another, and none hops`, () => {
      const s = town(8);
      const at = busiest(s).find((n) => s.sim.dispatch({ type: 'roundabout', node: n.id }).ok)!;
      const on = after(s, 50);
      const ring = [...s.sim.state.net.nodes.values()].find(
        (n) => n.roundabout && Math.hypot(n.x - at.x, n.z - at.z) < 10,
      )!;
      // (Taken off at a busy moment, whenever that comes.)
      const round = () => s.flow.movers.filter((m) => m.ring?.node === ring.id).length;
      for (let f = 0; f < 6000 && round() <= 4; f++) s.step(FRAME);
      expect(round(), 'cars on it').toBeGreaterThan(4);
      expect(s.sim.dispatch(off(ring.id)).ok).toBe(true);
      const gone = after(s, 20);
      for (const { hits, hop } of [on, gone]) {
        expect(Math.max(...hits), 'vehicles in one another').toBeLessThan(1.5);
        expect(hits.reduce((a, b) => a + b, 0) / hits.length, 'and on the whole').toBeLessThan(0.1);
        expect(hop, 'the farthest a car moved in one frame, m').toBeLessThan(2);
      }
    }, 120_000);
});

describe('a street built out of town', () => {
  it('leaves the buses where they are: on their corner, or waiting at their stop', () => {
    const s = town(8);
    const nodes = [...s.sim.state.net.nodes.values()];
    const spots: { x: number; z: number; d: number }[] = [];
    for (let x = 100; x < 1950; x += 90)
      for (let z = 100; z < 1950; z += 90) {
        const d = Math.min(...nodes.map((n) => Math.hypot(n.x - x, n.z - z)));
        if (d > 150) spots.push({ x, z, d });
      }
    spots.sort((a, b) => a.d - b.d);
    let built = 0;
    let turning = 0;
    let waiting = 0;
    for (const p of spots) {
      if (built === 15) break;
      for (let i = 0; i < 40; i++) s.step(FRAME);
      if (!s.sim.dispatch({ type: 'buildRoad', road: 'street', points: [p, { x: p.x + 40, z: p.z }] }).ok)
        continue;
      built++;
      let was = s.transit.busPoses.map((b) => ({ x: b.x, z: b.z, h: b.heading, dwell: b.dwell }));
      turning += s.transit.busPoses.filter((b) => b.join).length;
      waiting += was.filter((b) => b.dwell > 2).length;
      for (let f = 0; f < 12; f++) {
        s.step(FRAME);
        const now = s.transit.busPoses.map((b) => ({ x: b.x, z: b.z, h: b.heading, dwell: b.dwell }));
        expect(now.length).toBe(was.length);
        for (const b of was) {
          const to = [...now].sort(
            (a, c) => Math.hypot(a.x - b.x, a.z - b.z) - Math.hypot(c.x - b.x, c.z - b.z),
          )[0]!;
          expect(Math.hypot(to.x - b.x, to.z - b.z), 'metres in one frame').toBeLessThan(0.6);
          expect(Math.abs(Math.sin((to.h - b.h) / 2)), 'and turned').toBeLessThan(0.1);
          if (b.dwell > 1) expect(to.dwell).toBeCloseTo(b.dwell - FRAME, 5);
        }
        was = now;
      }
    }
    expect(built).toBe(15);
    expect(turning, 'buses on a corner or a roundabout as a street was built').toBeGreaterThan(2);
    expect(waiting, 'and at a stop').toBeGreaterThan(2);
  }, 120_000);

  it('and the trucks and engines at their work', () => {
    const s = town(8);
    const nodes = [...s.sim.state.net.nodes.values()];
    const spots: { x: number; z: number }[] = [];
    for (let x = 100; x < 1950; x += 90)
      for (let z = 100; z < 1950; z += 90)
        if (Math.min(...nodes.map((n) => Math.hypot(n.x - x, n.z - z))) > 100) spots.push({ x, z });
    const service = () => s.flow.movers.filter((m) => m.kind === 'service' && !m.leaving);
    // (At the very end of its way: a door at the corner of a street, most often.)
    const atWork = () => service().filter((m) => m.parked && m.leg === m.legs.length - 1 && m.t > m.len - 4);
    let met = 0;
    for (const p of spots) {
      if (met >= 4) break;
      for (let f = 0; f < 2000 && !atWork().length; f++) s.step(FRAME);
      const there = atWork().map((m) => ({ m, x: m.x, z: m.z }));
      if (!s.sim.dispatch({ type: 'buildRoad', road: 'street', points: [p, { x: p.x + 40, z: p.z }] }).ok)
        continue;
      met += there.length;
      const roads = s.world.roadsVersion;
      while (s.world.roadsVersion === roads) s.step(FRAME);
      for (const { m, x, z } of there) {
        expect(m.leaving || m.gone, `${m.id} went from its work`).toBe(false);
        expect(Math.hypot(m.x - x, m.z - z)).toBeLessThan(0.5);
      }
    }
    expect(met, 'at work as a street was built').toBeGreaterThanOrEqual(4);
  }, 120_000);
});

describe('a street built off a busy road', () => {
  it('ends the trips that led along it before a junction, not in the middle of one', () => {
    const s = town(8);
    const ways = new Map<number, number>();
    for (const c of s.traffic.cars)
      for (const l of c.legs.slice(c.leg)) ways.set(l.seg, (ways.get(l.seg) ?? 0) + 1);
    const split = [...ways]
      .sort((a, b) => b[1] - a[1])
      .find(([seg]) => {
        const c = s.sim.net.curve(seg);
        if (c.length < 60) return false;
        const p = c.pointAt(c.length / 2);
        const t = c.tangentAt(c.length / 2);
        return [1, -1].some(
          (d) =>
            s.sim.dispatch({
              type: 'buildRoad',
              road: 'street',
              points: [p, { x: p.x - t.z * d * 45, z: p.z + t.x * d * 45 }],
            }).ok,
        );
      })![0];
    const far = new Set(
      s.traffic.cars.filter((c) => c.legs.findIndex((l) => l.seg === split) > c.leg + 1).map((c) => c.id),
    );
    expect(far.size, 'cars farther off that were going that way').toBeGreaterThan(20);
    let ended = 0;
    let was = new Map(s.traffic.cars.map((c) => [c.id, c.size]));
    for (let f = 0; f < 3000; f++) {
      s.step(FRAME);
      for (const c of s.traffic.cars) {
        if (!far.has(c.id) || c.join || c.leg < c.legs.length - 1) continue;
        const l = c.legs[c.leg]!;
        const stop = s.flow.shape.node(s.flow.shape.endNode(l)).stop.get(l.seg);
        if (stop)
          expect(c.t + c.half, 'its nose over the line').toBeLessThan(Math.abs(l.s1 - l.s0) - stop + 0.5);
      }
      const now = new Map(s.traffic.cars.map((c) => [c.id, c.size]));
      for (const [id, size] of was)
        if (far.has(id) && !now.has(id)) {
          ended++;
          expect(size, `car ${id} as it went`).toBeLessThan(0.4);
        }
      was = now;
    }
    expect(ended).toBeGreaterThan(15);
  }, 120_000);
});
