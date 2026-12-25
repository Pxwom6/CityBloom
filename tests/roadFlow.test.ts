/**
 * The visible traffic keeps moving (the polish round). A small town's streets had filled bumper to
 * bumper by the first afternoon and never moved again: a car waited in the middle of a junction for
 * room on the road beyond, and nobody else could ever cross it.
 */
import { describe, expect, it } from 'vitest';
import { GIVE_UP_TICKS } from '../src/render/roadFlow';
import { collisions, drawn, streets, type Streets } from './streets';

const ASHTON = new URL('../Saves/Ashton.citybloom', import.meta.url);
const RAIL = new URL('./fixtures/streets/rail.citybloom', import.meta.url);

/** Play a city on for `ticks`: how long anyone stood still, who ran into whom, and who hopped or spun. */
function play(s: Streets, ticks: number, dt: number) {
  const last = new Map<number, { x: number; z: number; h: number }>();
  const out = { cars: 0, frames: 0, samples: 0, longest: 0, hits: 0, hops: 0, spins: 0, night: Infinity };
  const end = s.tick + ticks;
  while (s.tick < end) {
    s.step(dt);
    out.frames++;
    for (const c of s.traffic.cars) {
      out.longest = Math.max(out.longest, c.waited);
      const p = last.get(c.id);
      if (p) {
        // The fastest road is 5 m a tick.
        if (Math.hypot(c.x - p.x, c.z - p.z) > 5.2 * dt + 0.6) out.hops++;
        const turn = Math.abs(Math.atan2(Math.sin(c.heading - p.h), Math.cos(c.heading - p.h)));
        if (turn > 0.3 + 0.7 * dt) out.spins++;
      }
      last.set(c.id, { x: c.x, z: c.z, h: c.heading });
    }
    if (out.frames % 20) continue;
    out.samples++;
    out.cars += s.traffic.cars.length;
    out.hits += collisions(drawn(s)).length;
    if (s.hour > 2 && s.hour < 4) out.night = Math.min(out.night, s.traffic.cars.length);
  }
  return out;
}

describe('visible traffic', () => {
  for (const [name, file, fps] of [
    ['a small town (Ashton)', ASHTON, 60],
    ['a town with trams, buses, a roundabout and a railway', RAIL, 60],
    ['the same town on a slow machine', RAIL, 12],
  ] as const)
    it(`flows for a day and a half in ${name}: nobody stands for ever, nobody drives through anybody`, () => {
      const s = streets(file);
      const r = play(s, 2160, 8 / fps);
      expect(r.cars / r.samples, 'cars out').toBeGreaterThan(20);
      // A car that gets nowhere for this long turns off, so no jam can last.
      expect(r.longest, 'the longest anyone stood still, ticks').toBeLessThan(GIVE_UP_TICKS * 1.5 + 2);
      expect(s.flow.gaveUp, 'cars that had to').toBeLessThan(12);
      expect(r.night, 'cars still out in the small hours').toBeLessThan(25);
      expect(r.hits / r.samples, 'vehicles inside each other at a time').toBeLessThan(0.05);
      expect(r.hops, 'cars that hopped sideways').toBe(0);
      expect(r.spins, 'cars that turned in one frame').toBe(0);
    }, 120_000);

  it('stands still while the game is paused', () => {
    const s = streets(RAIL);
    for (let i = 0; i < 600; i++) s.step(0.4);
    const before = JSON.stringify(drawn(s));
    for (let i = 0; i < 5; i++) s.step(0);
    expect(JSON.stringify(drawn(s))).toBe(before);
  });

  it('keeps cars off a street closed to them', () => {
    const s = streets(ASHTON);
    for (let i = 0; i < 1500; i++) s.step(0.4);
    const busy = new Map<number, number>();
    for (const c of s.traffic.cars) busy.set(c.legs[c.leg]!.seg, (busy.get(c.legs[c.leg]!.seg) ?? 0) + 1);
    const [street] = [...busy].sort((a, b) => b[1] - a[1])[0]!;
    // On it already, or halfway round the corner into it.
    const on = new Set(
      s.traffic.cars
        .filter((c) => c.legs[c.leg]!.seg === street || c.join?.b.seg === street || c.go >= 0)
        .map((c) => c.id),
    );
    expect(on.size).toBeGreaterThan(0);
    s.flow.closeStreets(new Set([street]));
    let came = 0;
    for (let i = 0; i < 1500; i++) {
      s.step(0.4);
      for (const c of s.traffic.cars)
        if (c.legs[c.leg]!.seg === street && !on.has(c.id) && !c.join) {
          came++;
          on.add(c.id);
        }
    }
    expect(came, 'cars that drove into it').toBe(0);
  });

  // In real time (8 ticks a second), at three times that, and as a city is fast-forwarded, a jump a frame.
  for (const [speed, dt] of [
    ['real time', 0.13],
    ['3×', 0.4],
    ['a fast-forward', 60],
  ] as const)
    it(`clears a street that is closed with cars on it in a few seconds, in ${speed}`, () => {
      const s = streets(ASHTON);
      for (let i = 0; i < 1500; i++) s.step(0.4);
      const busy = new Map<number, number>();
      for (const c of s.traffic.cars) busy.set(c.legs[c.leg]!.seg, (busy.get(c.legs[c.leg]!.seg) ?? 0) + 1);
      const [street, many] = [...busy].sort((a, b) => b[1] - a[1])[0]!;
      expect(many).toBeGreaterThan(8);
      const on = () => s.traffic.cars.filter((c) => c.legs[c.leg]!.seg === street && !c.join).length;
      s.flow.closeStreets(new Set([street]));
      s.step(dt);
      if (dt < 1) expect(on(), 'gone at a blow').toBeGreaterThan(many / 2);
      const until = s.tick + 80;
      while (s.tick < until) s.step(dt);
      expect(on(), 'cars still on it').toBe(0);
      for (let i = 0; i < 200; i++) s.step(0.4);
      expect(on(), 'cars on it later').toBe(0);
      // Open again, it fills again.
      s.flow.closeStreets(new Set());
      let back = 0;
      for (let i = 0; i < 1500; i++) {
        s.step(0.4);
        back = Math.max(back, on());
      }
      expect(back).toBeGreaterThan(2);
    });

  it('goes by the arrows of a street made one-way, from the moment it is', () => {
    const s = streets(ASHTON);
    s.sim.testMode = true;
    for (let i = 0; i < 1500; i++) s.step(0.4);
    const busy = new Map<number, number>();
    for (const c of s.traffic.cars) busy.set(c.legs[c.leg]!.seg, (busy.get(c.legs[c.leg]!.seg) ?? 0) + 1);
    const street = [...busy]
      .sort((a, b) => b[1] - a[1])
      .map(([seg]) => seg)
      .find((seg) => s.sim.dispatch({ type: 'setOneWay', seg, dir: 1 }).ok)!;
    /** Those on it that way, and against it. */
    const on = (way: 1 | -1) =>
      s.traffic.cars.filter((c) => {
        const l = c.legs[c.leg]!;
        return l.seg === street && !c.join && Math.sign(l.s1 - l.s0) === way;
      }).length;
    s.step(0.4);
    expect(on(-1), 'cars that were on it already').toBeGreaterThan(0);
    // They turn off within a few seconds, and none comes after them, today or tomorrow.
    let end = s.tick + 80;
    while (s.tick < end) s.step(0.4);
    let [withIt, against] = [0, 0];
    end = s.tick + 2 * 1440;
    while (s.tick < end) {
      s.step(0.8);
      withIt += on(1);
      against += on(-1);
    }
    expect(against, 'frames with a car against the arrows').toBe(0);
    expect(withIt).toBeGreaterThan(200);
    // What the sim shows goes by them too, and there is a way home for each that needs another.
    const { segments } = s.sim.state.net;
    for (const t of s.sim.tripSamples)
      for (const way of [t.legs, t.back ?? []])
        for (const l of way)
          expect((l.s1 - l.s0) * (segments.get(l.seg)!.oneway ?? 0)).toBeGreaterThanOrEqual(0);
  });

  it('leaves the middle free for blue lights on a one-way street too, each lane to its own side', () => {
    const s = streets(ASHTON);
    s.sim.testMode = true;
    for (let i = 0; i < 1500; i++) s.step(0.4);
    const busy = new Map<number, number>();
    for (const c of s.traffic.cars) busy.set(c.legs[c.leg]!.seg, (busy.get(c.legs[c.leg]!.seg) ?? 0) + 1);
    const seg = [...busy]
      .sort((a, b) => b[1] - a[1])
      .map(([seg]) => seg)
      .find((seg) => s.sim.dispatch({ type: 'setOneWay', seg, dir: 1 }).ok)!;
    s.step(0.4);
    // Somebody stands in it with their blue lights on, half way along, for half a day.
    const curve = s.world.net.curve(seg);
    const [at, t] = [curve.pointAt(curve.length / 2), curve.tangentAt(curve.length / 2)];
    const mid = s.flow.shape.between(seg);
    const me = {
      x: at.x - t.z * mid,
      z: at.z + t.x * mid,
      heading: Math.atan2(t.z, t.x),
      half: 3,
      wide: 1.1,
    };
    s.flow.strangers.push({ ...me, blue: true });
    const by = { left: 0, right: 0, over: 0 };
    const end = s.tick + 720;
    while (s.tick < end) {
      s.step(0.4);
      for (const c of s.traffic.cars) {
        const [dx, dz] = [c.x - me.x, c.z - me.z];
        if (c.legs[c.leg]!.seg !== seg || Math.abs(dx * t.x + dz * t.z) > 4) continue;
        const right = dz * t.x - dx * t.z;
        by[Math.abs(right) < 1.9 ? 'over' : right > 0 ? 'right' : 'left']++;
      }
    }
    console.log('past blue lights on a one-way street:', JSON.stringify(by));
    expect(by.left + by.right).toBeGreaterThan(20);
    expect(by.over).toBeLessThan((by.left + by.right) / 20);
  });

  it('keeps off the roads an earthquake has closed', () => {
    const s = streets(ASHTON);
    s.sim.testMode = true;
    for (let i = 0; i < 1000; i++) s.step(0.4);
    const bs = [...s.sim.state.buildings.values()];
    const at = {
      x: bs.reduce((n, b) => n + b.x, 0) / bs.length,
      z: bs.reduce((n, b) => n + b.z, 0) / bs.length,
    };
    expect(s.sim.dispatch({ type: 'disaster', kind: 'earthquake', at, size: 7 }).ok).toBe(true);
    while (!s.world.disasters.damaged.length) s.step(0.4);
    expect(s.world.disasters.damaged.length).toBeGreaterThan(3);
    // Those on their way when it struck turn off in a few seconds.
    let end = s.tick + 80;
    while (s.tick < end) s.step(0.4);
    let [cars, on, frames] = [0, 0, 0];
    end = s.tick + 8 * 60;
    while (s.tick < end) {
      s.step(0.4);
      const shut = new Set(s.world.disasters.damaged);
      cars += s.traffic.cars.length;
      on += s.traffic.cars.filter((c) => shut.has(c.legs[c.leg]!.seg) && !c.join && !c.leaving).length;
      frames++;
    }
    expect(on, 'cars on a closed road').toBe(0);
    expect(cars / frames, 'cars out on the others').toBeGreaterThan(5);
  });
});
