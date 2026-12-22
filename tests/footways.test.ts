/**
 * People keep to the pavements (the polish round): they walked out into the middle of the crossroads,
 * where vans drove through them, and jumped ten metres to the next street when their way turned.
 */
import { describe, expect, it } from 'vitest';
import { ROAD_TYPES, isRail } from '../src/data/roads';
import { PedestrianRenderer } from '../src/render/pedestrians';
import { drawn, streets } from './streets';

const RAIL = new URL('./fixtures/streets/rail.citybloom', import.meta.url);

describe('people on foot', () => {
  it('turn at the corner, cross at the crossings and are never driven over', () => {
    const s = streets(RAIL);
    const people = new PedestrianRenderer(s.world, s.flow.shape.heightOn, s.flow);
    const net = s.world.net;
    const last = new Map<number, { x: number; z: number; leg: number }>();
    let frames = 0;
    let corners = 0;
    let crossed = 0;
    let astray = 0;
    let hit = 0;
    let hop = 0;
    // Round the crossroads in the middle of town, then the roundabout; morning.
    while (s.hour < 8 || s.hour > 9) s.step(0.8);
    for (const cam of [
      { x: 344, z: 1000, distance: 60 },
      { x: 244, z: 1100, distance: 60 },
    ]) {
      last.clear();
      const end = s.tick + 260;
      while (s.tick < end) {
        s.step(8 / 60);
        const random = Math.random;
        let n = 0;
        Math.random = () => ((n += 0.6180339887) + s.tick * 0.137) % 1;
        people.update(s.tick, cam);
        Math.random = random;
        frames++;
        const cars = drawn(s, (m) => !m.startsWith('rail-tra') || m.includes('tram'));
        for (const w of people.walkers) {
          const p = last.get(w.id);
          if (p) {
            hop = Math.max(hop, Math.hypot(w.x - p.x, w.z - p.z));
            if (w.leg > p.leg) corners++;
          }
          last.set(w.id, { x: w.x, z: w.z, leg: w.leg });
          for (const id of net.segHash.queryPoint(w.x, w.z, 1)) {
            const seg = s.world.netState.segments.get(id)!;
            if (isRail(seg.type)) continue;
            const curve = net.curve(id);
            const at = curve.project(w);
            if (at.d > ROAD_TYPES[seg.type].width / 2 - 0.3) continue;
            // On the road: only where people cross it.
            const near = [
              Math.abs(at.s - (s.flow.shape.node(seg.a).foot.get(id) ?? -99)),
              Math.abs(curve.length - at.s - (s.flow.shape.node(seg.b).foot.get(id) ?? -99)),
            ];
            if (Math.min(...near) < 1) crossed++;
            else astray++;
          }
          for (const c of cars) {
            const along = Math.abs((w.x - c.x) * c.hx + (w.z - c.z) * c.hz);
            const across = Math.abs(-(w.x - c.x) * c.hz + (w.z - c.z) * c.hx);
            if (along < c.half && across < c.width) hit++;
          }
        }
      }
    }
    expect(frames).toBeGreaterThan(3000);
    expect(corners, 'corners turned').toBeGreaterThan(20);
    expect(crossed, 'frames someone was crossing a road').toBeGreaterThan(100);
    expect(hop, 'the farthest anyone moved in a frame, m').toBeLessThan(0.5);
    expect(astray, 'frames someone was out on the road elsewhere').toBe(0);
    expect(hit, 'frames someone was under a vehicle').toBe(0);
  }, 120_000);
});
