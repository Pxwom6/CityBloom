import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Vector3 } from 'three';
import { insidePlan } from '../../src/inside/plan';
import { page, SIDEWAYS, Together } from './glass';

/**
 * What is drawn along with a finger (docs/plans/mayors-house.md, "Furnishing by thumb") goes as far as the finger does,
 * also over a wall: the flat of the floor runs on behind it. (A tap there means the foot of the wall, `floorAt`: a
 * bookcase picked up by its top would have stuck to that until the finger had come down to the floor.)
 */
beforeEach(page);
afterEach(() => vi.unstubAllGlobals());

it.each(['R003-3', 'C001'])(
  '%s: the flat of the floor is the same behind the walls as between them',
  async (design) => {
    const w = new Together();
    const p = await w.enter(design, 1, null);
    w.run(1500);
    const v = p.stage.view!;
    const { walls } = p.stage.opened!.ground;
    let [within, behind] = [0, 0];
    for (let y = 60; y < SIDEWAYS.h - 20; y += 20)
      for (let x = 60; x < SIDEWAYS.w - 60; x += 40) {
        const at = v.flatAt(x, y);
        if (!at) continue;
        const q = new Vector3(at[0], 0, at[1]).project(v.camera);
        expect(((q.x + 1) / 2) * SIDEWAYS.w).toBeCloseTo(x, 1);
        expect(((1 - q.y) / 2) * SIDEWAYS.h).toBeCloseTo(y, 1);
        if (!insidePlan(walls, ...at)) behind++;
        else {
          within++;
          const same = v.floorAt(x, y)!;
          expect(Math.hypot(same[0] - at[0], same[1] - at[1])).toBeLessThan(1e-6);
        }
      }
    expect(Math.min(within, behind)).toBeGreaterThan(20);
  },
);
