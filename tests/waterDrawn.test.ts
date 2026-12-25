import { describe, expect, it } from 'vitest';
import { drawnWater } from './drawnWater';
import { newSim } from './helpers';
import { riverTown } from './waterTown';

/** The boats and the beach as a frame draws them. */

describe('sails and rowing boats', () => {
  it('keep to the river, off its banks, all the way round', () => {
    let boats = 0;
    for (const seed of ['d', 'f', 'g', 'a']) {
      const s = drawnWater(newSim({ seed, preset: 'river' }));
      const noon = Math.floor(s.sim.tick / 1440) * 1440 + 300;
      // (Every boat's own way round, at the same hour of a day: they are drawn by the clock alone.)
      for (let k = 0; k < 90; k++) {
        s.draw(noon + 1440 * k, { kind: 'clear', strength: 0 });
        for (const b of s.where('sail', 'sail2', 'motor', 'row')) {
          boats++;
          expect(s.world.ground.h(b.x, b.z), `river:${seed} at ${b.x},${b.z}`).toBeLessThan(-0.5);
        }
      }
    }
    expect(boats).toBeGreaterThan(300);
  });
});

describe('a ferry in port for a storm', () => {
  it('stays there when ground is moved somewhere else on the map', () => {
    const sim = newSim({ seed: 'd', preset: 'river', sandbox: true });
    const town = riverTown(sim);
    town.piers();
    const s = drawnWater(sim);
    for (let k = 0; k < 400; k++) s.step(0.5);
    sim.dispatch({ type: 'cheat', cheat: 'weather', kind: 'storm', strength: 0.9, hours: 30 });
    for (let k = 0; k < 2400; k++) s.step(0.5);
    const lying = s.life.ferries.map((f) => ({ x: f.x, z: f.z }));
    expect(lying.length).toBeGreaterThan(0);
    expect(s.world.stats.weather.kind).toBe('storm');
    const ground = s.world.terrainVersion;
    expect(
      sim.dispatch({ type: 'terraform', mode: 'raise', points: [{ x: 1900, z: 1900 }], radius: 40 }).ok,
    ).toBe(true);
    for (let k = 0; k < 8; k++) s.step(0.5);
    expect(s.world.terrainVersion).toBeGreaterThan(ground);
    s.life.ferries.forEach((f, i) =>
      expect(Math.hypot(f.x - lying[i]!.x, f.z - lying[i]!.z), 'metres it moved').toBeLessThan(0.5),
    );
  }, 60_000);
});
