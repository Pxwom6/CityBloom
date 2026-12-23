/**
 * Buses and trams don't turn round in the road (City Life's last round): where a line turns back at a stop they go
 * on round the block and come back past it, as buses do.
 */
import { describe, expect, it } from 'vitest';
import type { Leg } from '../src/sim/systems/graph';
import { turnRound } from '../src/render/turnRound';
import { collisions, drawn, streets, type Streets } from './streets';

const RAIL = new URL('./fixtures/streets/rail.citybloom', import.meta.url);
const COAST = new URL('../Saves/legacy/v34-coast.citybloom', import.meta.url);

const long = (l: Leg) => Math.abs(l.s1 - l.s0);
/** Places a way turns straight back on itself out in a street. */
function inTheRoad(s: Streets, legs: readonly Leg[]): number {
  let n = 0;
  legs.forEach((a, i) => {
    const b = legs[(i + 1) % legs.length]!;
    if (a.seg !== b.seg || Math.abs(a.s1 - b.s0) > 0.5 || a.s1 >= a.s0 === b.s1 >= b.s0) return;
    const len = s.world.net.curve(a.seg).length;
    if (a.s1 > 0.05 && a.s1 < len - 0.05) n++;
  });
  return n;
}

describe('a line that turns back', () => {
  for (const [name, file] of [
    ['a town with trams and a roundabout', RAIL],
    ['a harbour town', COAST],
  ] as const)
    it(`goes round a block to do it in ${name}, and calls where it did`, () => {
      const s = streets(file);
      s.sim.advance(60);
      s.world.applyFrame(s.sim.collectFrame());
      let [was, now, lines] = [0, 0, 0];
      for (const l of s.world.lines) {
        if ((l.mode !== 'bus' && l.mode !== 'tram') || !l.legs.length) continue;
        lines++;
        let raw = 0;
        const calls = l.legs.map((leg) => {
          raw += long(leg);
          return { leg, stop: l.stopDist.some((x) => Math.abs(x - raw) < 0.5) };
        });
        const out = turnRound(s.world, calls, l.mode === 'tram');
        const legs = out.map((c) => c.leg);
        was += inTheRoad(s, l.legs);
        now += inTheRoad(s, legs);
        // The same calls in the same order, at the same places, the same way along the street.
        const at = (list: typeof calls) =>
          list.filter((c) => c.stop).map((c) => [c.leg.seg, Math.round(c.leg.s1), c.leg.s1 >= c.leg.s0]);
        expect(at(out)).toEqual(at(calls));
        // One way without a break, by streets a bus may take and never the wrong way up one.
        legs.forEach((a, i) => {
          const b = legs[(i + 1) % legs.length]!;
          const end = s.world.net.curve(a.seg).pointAt(a.s1);
          const start = s.world.net.curve(b.seg).pointAt(b.s0);
          expect(Math.hypot(end.x - start.x, end.z - start.z)).toBeLessThan(0.6);
          const { oneway, tram } = s.world.netState.segments.get(a.seg)!;
          if (oneway && long(a) > 0.5) expect(a.s1 >= a.s0 ? 1 : -1).toBe(oneway);
          if (l.mode === 'tram') expect(tram).toBeTruthy();
        });
        const metres = (list: readonly Leg[]) => list.reduce((d, x) => d + long(x), 0);
        expect(metres(legs)).toBeLessThan(metres(l.legs) + 900 * (inTheRoad(s, l.legs) + 0.01));
      }
      expect(lines).toBeGreaterThan(0);
      expect(now).toBeLessThan(Math.max(1, was));
    });

  it('and a tram changes ends: it never folds up on itself in the road, nor drives through anything', () => {
    const s = streets(RAIL);
    s.sim.advance(60);
    let [shortest, ends, seen] = [Infinity, 0, 0];
    const facing = new Map<number, { x: number; z: number; hx: number; hz: number }>();
    let hit = 0;
    let hop = 0;
    let stood = 0;
    for (let k = 0; k < 9_000; k++) {
      s.step(0.4);
      for (const m of s.flow.movers)
        if (m.kind === 'tram' && m.out?.flip && !m.join) stood = Math.max(stood, m.waited);
      if (k % 5 === 0) hit += collisions(drawn(s)).filter((c) => c.includes('tram')).length;
      s.rail.tramBodies.forEach((t, i) => {
        seen++;
        shortest = Math.min(shortest, Math.hypot(t.fx - t.rx, t.fz - t.rz));
        const was = facing.get(i);
        const at = { x: (t.fx + t.rx) / 2, z: (t.fz + t.rz) / 2, hx: t.hx, hz: t.hz };
        if (was && was.hx * t.hx + was.hz * t.hz < -0.9) {
          ends++;
          hop = Math.max(hop, Math.hypot(at.x - was.x, at.z - was.z));
        }
        facing.set(i, at);
      });
    }
    expect(seen).toBeGreaterThan(1_000);
    expect(ends, 'times one changed ends').toBeGreaterThan(1);
    expect(hit, 'times something was in one place with a tram').toBe(0);
    expect(stood, 'ticks one stood waiting to').toBeLessThan(60);
    expect(hop, 'metres it moved as it did').toBeLessThan(1.5);
    // (Round a corner its ends are nearer together than it is long, but never by much.)
    expect(shortest, 'metres from end to end').toBeGreaterThan(17);
  }, 120_000);

  it('and the buses drive it: none turns in the road where there is a block to go round', () => {
    const s = streets(COAST);
    s.sim.advance(180);
    const turned = new Set<string>();
    let there = 0;
    for (let k = 0; k < 2500; k++) {
      s.step(0.5);
      for (const m of s.flow.movers)
        if (m.kind === 'bus' && !m.gone) {
          there++;
          if (m.join?.kind === 'back') {
            const { a } = m.join;
            const len = s.world.net.curve(a.seg).length;
            if (a.s1 > 0.05 && a.s1 < len - 0.05) turned.add(`${a.seg}:${Math.round(a.s1)}`);
          }
        }
    }
    expect(there).toBeGreaterThan(1000);
    // (The first stop here is on the avenue the highway runs into: that way there is no street to go on to.)
    const nowhere = [...turned].filter((k) => {
      const seg = s.world.netState.segments.get(Number(k.split(':')[0]))!;
      return [seg.a, seg.b].some((n) =>
        s.world.net
          .segmentsAt(n)
          .every((id) => id === seg.id || s.world.netState.segments.get(id)!.type === 'highway'),
      );
    });
    expect([...turned]).toEqual(nowhere);
    expect(turned.size).toBeLessThan(2);
  }, 60_000);
});
