/**
 * How the buses, trams, trains, lorries and service vehicles move (the polish round): round a
 * roundabout and not over it, standing at their stops, short of a lowered barrier, tipped with the
 * slope, and never through each other.
 */
import type { InstancedMesh } from 'three';
import { describe, expect, it } from 'vitest';
import { GAP } from '../src/render/roadFlow';
import { drawn, streets, type Streets } from './streets';

const RAIL = new URL('./fixtures/streets/rail.citybloom', import.meta.url);
const HILL = new URL('./fixtures/streets/hill.citybloom', import.meta.url);
const FRAME = 8 / 60;

/** Goods trains to the terminal in the rail town, on the passenger trains' line. */
function withGoods(s: Streets): void {
  const rail = [...s.world.netState.segments.values()].filter(
    (x) => x.type === 'mainline' || x.type === 'rail',
  );
  const at = (x: { a: number }) => s.world.netState.nodes.get(x.a)!.x;
  rail.sort((a, b) => at(a) - at(b));
  const freight = [
    {
      id: 1,
      trucks: 5,
      legs: rail.map((x, i) => ({
        seg: x.id,
        s0: 0,
        s1: s.world.net.curve(x.id).length * (i === rail.length - 1 ? 0.5 : 1),
      })),
    },
  ];
  // (The sim says there are none whenever it sends the lines.)
  const apply = s.world.applyFrame.bind(s.world);
  s.world.applyFrame = (diff) =>
    apply(diff.transit ? { ...diff, transit: { ...diff.transit, freight } } : diff);
  s.world.freight = freight;
  s.world.transitVersion++;
}

describe('buses and service vehicles', () => {
  it('go round a roundabout, wait for the barriers, and buses stand at every stop', () => {
    const s = streets(RAIL);
    const nodes = [...s.world.netState.nodes.values()];
    const rings = nodes.filter((n) => n.roundabout);
    const crossings = nodes.filter((n) => s.world.junctionKind(n.id) === 'crossing');
    expect(rings.length).toBeGreaterThan(0);
    expect(crossings.length).toBeGreaterThan(0);
    const stood = new Map<number, number>();
    let onRing = 0;
    let over = 0;
    let onRails = 0;
    const end = s.tick + 1440;
    while (s.tick < end) {
      s.step(FRAME * 2);
      const all = drawn(s, (m) => m === 'buses' || m.startsWith('vehicles') || m.startsWith('rail-tram'));
      for (const v of all) {
        for (const n of rings) {
          const d = Math.hypot(v.x - n.x, v.z - n.z);
          if (d < n.roundabout! + 3) onRing++;
          if (d < n.roundabout! - 3) over++;
        }
        for (const n of crossings)
          if ((s.down.get(n.id) ?? 0) > 0.95 && Math.hypot(v.x - n.x, v.z - n.z) < 5) onRails++;
      }
      for (const st of s.world.stops.values())
        if (!st.tram && s.transit.busPoses.some((b) => b.v === 0 && Math.hypot(b.x - st.x, b.z - st.z) < 14))
          stood.set(st.id, (stood.get(st.id) ?? 0) + FRAME * 2);
    }
    expect(onRing, 'they did go round it').toBeGreaterThan(100);
    expect(over, 'on the island').toBe(0);
    expect(onRails, 'on a crossing with its barriers down').toBe(0);
    for (const st of s.world.stops.values())
      if (!st.tram) expect(stood.get(st.id) ?? 0, `ticks a bus stood at stop ${st.id}`).toBeGreaterThan(8);
  }, 120_000);

  it('and trams wait with their noses behind the line, stops just before a corner included', () => {
    const s = streets(RAIL);
    // Stops as near a junction as the player may put them (the tram's nose is 13 m ahead of its middle).
    let waits = 0;
    let out = 0;
    const end = s.tick + 1440;
    while (s.tick < end) {
      s.step(FRAME * 2);
      for (const m of s.flow.movers) {
        if (m.kind === 'service' || m.kind === 'car' || m.v > 0 || m.join || m.go >= 0) continue;
        // Beyond the line on the leg it is on, or on the next when this one only runs on into it.
        if (!Number.isFinite(m.line_)) continue;
        waits++;
        if (m.t + m.half > m.line_ + 0.5) out++;
      }
    }
    expect(waits, 'frames one stood waiting or calling').toBeGreaterThan(1000);
    expect(out, 'frames its nose was out in the junction').toBe(0);
  }, 60_000);

  it('tip with the slope of the road, wheels on it at both ends', () => {
    const s = streets(HILL);
    let steep = 0;
    let worst = 0;
    const end = s.tick + 700;
    while (s.tick < end) {
      s.step(FRAME * 4);
      for (const b of s.transit.busPoses) {
        if (b.join) continue;
        const seg = b.legs[b.leg]!.seg;
        const curve = s.world.net.curve(seg);
        for (const at of [-4.3, 4.3]) {
          const x = b.x + Math.cos(b.heading) * Math.cos(b.pitch) * at;
          const z = b.z + Math.sin(b.heading) * Math.cos(b.pitch) * at;
          const p = curve.project({ x, z });
          if (p.s < 0.5 || p.s > curve.length - 0.5) continue;
          const wheel = b.y + Math.sin(b.pitch) * at;
          worst = Math.max(worst, Math.abs(wheel - s.world.roadHeight(seg, p.s, x, z)));
        }
        if (Math.abs(b.pitch) > 0.1) steep++;
      }
    }
    expect(steep, 'buses on a street of 10 % or more').toBeGreaterThan(20);
    expect(worst, 'a wheel off the road or in it, m').toBeLessThan(0.15);
  }, 60_000);

  it('queue a length apart, a lorry as well as a small car', () => {
    const s = streets(RAIL);
    let pairs = 0;
    let lorries = 0;
    let least = Infinity;
    const end = s.tick + 900;
    while (s.tick < end) {
      s.step(0.4);
      const lanes = new Map<number, { u: number; half: number }[]>();
      for (const m of s.flow.movers)
        // (Not those pulled aside, or passing between them with blue lights on.)
        if (m.waited > 3 && !m.join && !m.parked && m.go < 0 && m.dwell <= 0 && Math.abs(m.side) < 0.3)
          lanes.set(m.key, [...(lanes.get(m.key) ?? []), { u: m.base + m.t, half: m.half }]);
      for (const list of lanes.values()) {
        list.sort((a, b) => a.u - b.u);
        for (let i = 0; i + 1 < list.length; i++) {
          pairs++;
          if (list[i]!.half === 4 || list[i + 1]!.half === 4) lorries++;
          least = Math.min(least, list[i + 1]!.u - list[i + 1]!.half - (list[i]!.u + list[i]!.half));
        }
      }
    }
    expect(pairs).toBeGreaterThan(200);
    expect(lorries).toBeGreaterThan(20);
    expect(least, 'the gap between two in a queue, m').toBeGreaterThan(GAP - 0.3);
  }, 60_000);

  it('stay where they are when a street is built off the road they are on', () => {
    const s = streets(RAIL);
    while (s.hour < 10 || s.hour > 11) s.step(0.8);
    const before = s.transit.busPoses.map((b) => ({ x: b.x, z: b.z }));
    expect(before.length).toBeGreaterThan(3);
    // Off the street the first bus is on, halfway along it.
    const bus = s.transit.busPoses[0]!;
    const seg = s.sim.state.net.segments.get(bus.legs[bus.leg]!.seg)!;
    const curve = s.sim.net.curve(seg.id);
    const at = curve.pointAt(curve.length / 2);
    const tan = curve.tangentAt(curve.length / 2);
    s.sim.testMode = true;
    s.sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 1_000_000 });
    const built = [1, -1].some(
      (side) =>
        s.sim.dispatch({
          type: 'buildRoad',
          road: 'street',
          points: [at, { x: at.x - tan.z * side * 40, z: at.z + tan.x * side * 40 }],
        }).ok,
    );
    expect(built).toBe(true);
    // Until the sim has worked out its lines again, and a moment after.
    for (let i = 0; i < 40; i++) s.step(1);
    const after = s.transit.busPoses;
    expect(after.length).toBe(before.length);
    const kept = before.filter((p) => after.some((b) => Math.hypot(b.x - p.x, b.z - p.z) < 100)).length;
    expect(kept, 'buses still near where they were').toBeGreaterThanOrEqual(before.length - 1);
  }, 60_000);
});

describe('lights after dark', () => {
  it('are on every bus, tram, train and service vehicle, not only the cars', () => {
    const s = streets(RAIL);
    // The middle of the day, then late in the evening.
    for (const [hour, night] of [
      [12, 0],
      [22, 1],
    ] as const) {
      while (Math.abs(s.hour - hour) > 0.05) s.step(0.8);
      s.lights.night = night;
      s.step(0.1);
      const cars = s.traffic.cars.filter((c) => c.size > 0.6).length;
      const services = s.vehicles.positions.size;
      const buses = s.transit.busPoses.length;
      expect(buses).toBeGreaterThan(0);
      expect(s.rail.counts).toMatchObject({ tram: 1, train: 1 });
      if (!night) expect(s.lights.count).toBe(0);
      // Two white and two red for each (one driving home with its work done is not listed).
      else expect(s.lights.count).toBeGreaterThanOrEqual(4 * (cars + services + buses + 2));
    }
    // The windows of buses, trams and trains are marked to glow; the rest of them isn't.
    for (const [group, name] of [
      [s.transit.group, 'buses'],
      [s.rail.group, 'rail-tramEnd'],
      [s.rail.group, 'rail-trainMid'],
    ] as const) {
      const mesh = group.children.find((o) => o.name === name) as InstancedMesh;
      const pane = mesh.geometry.getAttribute('aPane').array as Float32Array;
      const lit = pane.reduce((n, x) => n + x, 0) / pane.length;
      expect(lit, name).toBeGreaterThan(0.1);
      expect(lit, name).toBeLessThan(0.8);
    }
  }, 60_000);
});

describe('trains', () => {
  it('never run through each other, hop across the tracks or shoot off from a standstill', () => {
    const s = streets(RAIL);
    s.step(0);
    withGoods(s);
    let last: { x: number; z: number }[] = [];
    let near = Infinity;
    let hop = 0;
    let goods = 0;
    let stood = 0;
    const end = s.tick + 2880;
    while (s.tick < end) {
      s.step(FRAME);
      // (The far end of the regional railway, off the map, is where a goods train comes from and goes to.)
      const on = drawn(s, (m) => m.startsWith('rail-') && !m.includes('tram')).filter((d) => d.z > 100);
      const pass = on.filter((d) => d.mesh.includes('train'));
      const load = on.filter((d) => !d.mesh.includes('train'));
      if (load.length) goods++;
      for (const a of pass)
        for (const b of load) {
          // Side by side on the two tracks they are 4 m apart; end to end on one, clear of each other.
          const along = Math.abs((b.x - a.x) * a.hx + (b.z - a.z) * a.hz) - a.half - b.half;
          const across = Math.abs(-(b.x - a.x) * a.hz + (b.z - a.z) * a.hx);
          near = Math.min(near, Math.max(along, across));
        }
      if (last.length === pass.length)
        pass.forEach((d) => {
          hop = Math.max(hop, Math.min(...last.map((o) => Math.hypot(o.x - d.x, o.z - d.z))));
        });
      if (
        pass.length &&
        pass.length === last.length &&
        pass.every((d, i) => Math.hypot(d.x - last[i]!.x, d.z - last[i]!.z) < 1e-6)
      )
        stood += FRAME;
      last = pass.map((d) => ({ x: d.x, z: d.z }));
    }
    expect(goods, 'frames with a goods train on the map').toBeGreaterThan(1000);
    expect(near, 'the nearest two trains came, m').toBeGreaterThan(3.2);
    expect(hop, 'the farthest a carriage moved in a frame, m').toBeLessThan(1);
    expect(stood, 'ticks at a platform over two days').toBeGreaterThan(200);
  }, 120_000);
});
