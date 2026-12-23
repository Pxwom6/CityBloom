import { describe, expect, it } from 'vitest';
import { ClientWorld } from '../src/client/world';
import { MAP_SIZE } from '../src/data/world';
import { Sim } from '../src/sim/sim';

/**
 * Beyond the city limit the ground is drawn in 32 m triangles, which cut the desert river's banks into teeth: near
 * the map they are drawn finer (City Life's last round).
 */
describe('the desert’s river beyond the map', () => {
  for (const seed of ['land1', 'land2', 'mesa'])
    it(`has banks as they lie, not in steps, on seed ${seed}`, () => {
      const world = new ClientWorld(Sim.create({ seed, preset: 'desert' }).snapshot());
      const { ground } = world;
      // Where it leaves the map.
      let out = { x: 0, z: 0, h: Infinity, dx: 0, dz: 0 };
      for (let v = 96; v < MAP_SIZE - 96; v += 8)
        for (const [x, z, dx, dz] of [
          [v, 0, 0, -1],
          [v, MAP_SIZE, 0, 1],
          [MAP_SIZE, v, 1, 0],
        ] as const)
          if (world.heightAt(x, z) < out.h) out = { x, z, h: world.heightAt(x, z), dx, dz };
      expect(out.h).toBeLessThan(-1);
      // Along it, out from the limit: the waterline as drawn against the waterline as it is.
      const bank = (h: (x: number, z: number) => number, far: number, side: 1 | -1, from: number) => {
        for (let o = from; o < from + 400; o += 0.5) {
          const x = out.x + out.dx * far + out.dz * o * side;
          const z = out.z + out.dz * far + out.dx * o * side;
          if (h(x, z) > 0) return o;
        }
        return NaN;
      };
      let worst = 0;
      let looked = 0;
      let mid = 0;
      for (let far = 20; far < 640; far += 7) {
        // (The river bends: its middle is found again from the last.)
        const left = bank((x, z) => world.heightAt(x, z), far, -1, -mid);
        const right = bank((x, z) => world.heightAt(x, z), far, 1, mid);
        if (!Number.isFinite(left + right)) break;
        for (const [side, at] of [
          [-1, left],
          [1, right],
        ] as const) {
          const drawn = bank((x, z) => ground.h(x, z), far, side, side * mid);
          if (!Number.isFinite(drawn)) continue;
          looked++;
          worst = Math.max(worst, Math.abs(drawn - at));
        }
        mid = (right - left) / 2;
      }
      expect(looked).toBeGreaterThan(60);
      expect(worst, 'metres a bank is drawn from where it lies').toBeLessThan(6);
    });
});
