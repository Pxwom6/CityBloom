import type { Mesh } from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ClientWorld } from '../src/client/world';
import { Calm } from '../src/render/calm';
import { SillyEffects } from '../src/render/silly';
import { newSim } from './helpers';

/** What the silly ones leave behind, as a frame draws it (no screen: its pictures are painted on nothing). */
describe('a crop circle', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('lies on the ground as it is, raised or lowered under it', () => {
    const paint: unknown = new Proxy(() => paint, { get: () => paint, set: () => true });
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => paint }) });
    const sim = newSim({ seed: 'd', preset: 'river', sandbox: true });
    const world = new ClientWorld(sim.snapshot());
    world.applyFrame(sim.collectFrame());
    const at = { x: 1900, z: 1900 };
    world.disasters = {
      ...world.disasters,
      silly: { marks: [{ k: 'circle', ...at, a: 0, r: 20, from: 0, until: 1e9 }] },
    };
    const fx = new SillyEffects(world, new Calm(() => false));
    const draw = () => {
      (fx as unknown as { layMarks(marks: unknown, f: unknown): void }).layMarks(
        world.disasters.silly!.marks,
        {
          tick: 100,
          time: 1,
          look: { snow: 0 },
        },
      );
      const circle = fx.group.getObjectByProperty('name', 'silly-circle') as Mesh;
      const p = circle.geometry.getAttribute('position');
      let off = 0;
      for (let i = 0; i < p.count; i++)
        off = Math.max(off, Math.abs(p.getY(i) - world.ground.h(p.getX(i), p.getZ(i)) - 0.45));
      return off;
    };
    expect(draw()).toBeLessThan(0.01);
    const before = world.ground.h(at.x, at.z);
    for (let k = 0; k < 6; k++)
      expect(sim.dispatch({ type: 'terraform', mode: 'raise', points: [at], radius: 40 }).ok).toBe(true);
    world.applyFrame(sim.collectFrame());
    expect(world.ground.h(at.x, at.z)).toBeGreaterThan(before + 1);
    expect(draw(), 'metres off the ground').toBeLessThan(0.01);
  });
});
