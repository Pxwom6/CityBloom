import { describe, expect, it } from 'vitest';
import { kindAt, LEAD, Level, momentsOf, passed, speedAt } from '../../src/seat/moments';
import { READY_COASTERS } from '../../src/data/park';
import { along, placeAt, spotAt } from '../../src/sim/park/track';
import { coasterOf } from '../../src/sim/park/plan';

/** What the front seat makes of a track (docs/plans/theme-park.md, step 4). */
describe.each(READY_COASTERS.map((r) => [r.name, r.ring] as const))('in the front of %s', (_, ring) => {
  const { track, ride, thrill } = coasterOf(ring);
  const m = momentsOf(track);

  it('has a drop to shout at, and the photo is on the way down the biggest', () => {
    expect(m.drops.length).toBeGreaterThan(0);
    expect(m.over).toHaveLength(thrill.facts.over);
    const big = Math.max(...m.drops.map((d) => d.fall));
    // (What the coaster's card says of it counts the gentle beginning and end as well.)
    expect(big).toBeGreaterThan(thrill.facts.drop * 0.6);
    expect(big).toBeLessThanOrEqual(thrill.facts.drop + 1);
    expect(spotAt(track, m.photo).way[1]).toBeLessThan(-0.35);
    for (const d of m.drops) {
      expect(d.steep).toBeGreaterThanOrEqual(d.s);
      // Nobody shouts on the way up the chain.
      expect(kindAt(track, d.s)).not.toBe('station');
    }
  });

  it('meets each of them once a round, at sixty frames a second and at ten', () => {
    for (const dt of [1 / 60, 1 / 10]) {
      let [photos, drops, far] = [0, 0, 0];
      let s = placeAt(track, ride, 0);
      for (let t = dt; t < ride.seconds; t += dt) {
        const now = placeAt(track, ride, t);
        if (passed(track, s + LEAD, now + LEAD, m.photo)) photos++;
        for (const d of m.drops) if (passed(track, s + LEAD, now + LEAD, d.s)) drops++;
        far += along(track, now - s);
        s = now;
      }
      expect(photos).toBe(1);
      expect(drops).toBe(m.drops.length);
      expect(far).toBeGreaterThan(track.length * 0.97);
    }
  });

  it('knows how fast it goes: as the ride does, and standing still at both ends', () => {
    let top = 0;
    for (let t = 0; t < ride.seconds; t += 0.05) top = Math.max(top, speedAt(track, ride, t));
    expect(top).toBeGreaterThan(ride.top * 0.96);
    expect(top).toBeLessThan(ride.top * 1.04);
    expect(speedAt(track, ride, 0)).toBeLessThan(3);
    expect(speedAt(track, ride, ride.seconds)).toBeLessThan(3);
  });

  it('with less motion asked for, never rolls, never looks steeply up or down, and turns no faster than a head', () => {
    const level = new Level();
    const dt = 1 / 60;
    let was = NaN;
    for (let t = 0; t < ride.seconds; t += dt) {
      const p = spotAt(track, placeAt(track, ride, t) + LEAD);
      level.step(p.way, p.up, dt);
      expect(Math.abs(level.pitch)).toBeLessThan(0.33);
      if (!Number.isNaN(was)) {
        const turned = Math.atan2(Math.sin(level.yaw - was), Math.cos(level.yaw - was));
        // (Radians a second: a quarter of a circle takes most of one.)
        expect(Math.abs(turned) / dt).toBeLessThan(2.4);
      }
      was = level.yaw;
    }
  });
});

it('a step back, or a leap, passes nothing', () => {
  const { track } = coasterOf(READY_COASTERS[0]!.ring);
  expect(passed(track, 10, 12, 11)).toBe(true);
  expect(passed(track, 12, 10, 11)).toBe(false);
  // Round the end of it and on.
  expect(passed(track, track.length - 1, 1, 0.5)).toBe(true);
});
