import { describe, expect, it } from 'vitest';
import { drawnWater } from './drawnWater';
import { newSim } from './helpers';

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
