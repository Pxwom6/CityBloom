import { Group, Mesh, Scene, Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { atRest } from '../src/render/atRest';

describe('what never moves', () => {
  it('is placed when it comes, however deep and however late, and never worked out again', () => {
    const scene = new Scene();
    scene.matrixAutoUpdate = false;
    const [town, blocks, moving] = [new Group(), new Group(), new Group()];
    town.add(blocks);
    scene.add(town, moving);
    atRest(town);
    const early = new Mesh();
    early.position.set(1, 2, 3);
    blocks.add(early);
    const car = new Mesh();
    moving.add(car);
    const at = (o: Mesh) => o.getWorldPosition(new Vector3()).toArray();
    scene.updateMatrixWorld();
    const works = [town, blocks, early, car].map((o) => vi.spyOn(o, 'updateMatrix'));
    for (let k = 1; k <= 3; k++) {
      car.position.x = k;
      scene.updateMatrixWorld();
      expect(car.matrixWorld.elements[12]).toBe(k);
    }
    expect(works.map((w) => w.mock.calls.length)).toEqual([0, 0, 0, 3]);
    expect(early.matrixWorld.elements.slice(12, 15)).toEqual([1, 2, 3]);
    // One that comes while the game runs stands where it should from its first frame.
    const late = new Mesh();
    late.position.set(9, 0, 0);
    blocks.add(late);
    scene.updateMatrixWorld();
    expect(late.matrixWorld.elements[12]).toBe(9);
    expect(at(early)).toEqual([1, 2, 3]);
  });
});
