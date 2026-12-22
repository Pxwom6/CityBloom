import { PerspectiveCamera, Vector3 } from 'three';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { townPose } from '../src/client/townPose';
import { CameraController } from '../src/render/camera';
import { savedWorld } from './drawn';

/** Where an opened city's buildings are on a screen, as shares of its width and height. */
function shown(file: string, w: number, h: number) {
  const world = savedWorld(file);
  const camera = new PerspectiveCamera(45, w / h, 1, 20000);
  const canvas = {
    addEventListener: () => {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: w, height: h }),
  };
  const cam = new CameraController(camera, canvas as unknown as HTMLElement, (x, z) => world.heightAt(x, z));
  const pose = townPose(world.buildings.values(), w / h);
  if (typeof pose === 'string') throw new Error('No town');
  cam.setPose(pose, true);
  camera.updateMatrixWorld(true);
  const at = [...world.buildings.values()].map((b) => {
    const p = new Vector3(b.x, world.heightAt(b.x, b.z), b.z).project(camera);
    return { x: (p.x + 1) / 2, y: (1 - p.y) / 2 };
  });
  const middle = (v: number[]) => v.sort((a, b) => a - b)[v.length >> 1]!;
  return {
    x: middle(at.map((p) => p.x)),
    y: middle(at.map((p) => p.y)),
    seen: at.filter((p) => p.x > 0 && p.x < 1 && p.y > 0 && p.y < 1).length / at.length,
    distance: pose.distance!,
  };
}

describe('the view an opened city starts with', () => {
  const saved = (globalThis as { window?: unknown }).window;
  beforeAll(() => void ((globalThis as { window?: unknown }).window = { addEventListener: () => {} }));
  afterAll(() => void ((globalThis as { window?: unknown }).window = saved));

  // An upright phone, one on its side, and a computer; a big town, a middling one and a young one,
  // which starts at the map's edge: the middle of the map showed 30 of its 192 buildings on a phone.
  for (const [w, h] of [
    [390, 664],
    [750, 342],
    [1280, 800],
  ] as const)
    for (const file of ['Saves/Town20k.citybloom', 'public/demo.citybloom', 'Saves/Ashton.citybloom'])
      it(`is its town: ${file.split('/').pop()} at ${w} by ${h}`, () => {
        const s = shown(file, w, h);
        expect(s.x).toBeGreaterThan(0.25);
        expect(s.x).toBeLessThan(0.75);
        expect(s.y).toBeGreaterThan(0.25);
        expect(s.y).toBeLessThan(0.75);
        expect(s.seen).toBeGreaterThan(0.7);
        // Never from further back than the view of the whole map.
        expect(s.distance).toBeLessThanOrEqual(2750);
      });

  it('is the whole map where nothing is built yet', () => {
    expect(townPose([], 1.6)).toBe('overview');
  });
});
