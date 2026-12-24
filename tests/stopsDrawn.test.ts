import { Frustum, Matrix4, OrthographicCamera, type InstancedMesh } from 'three';
import { describe, expect, it } from 'vitest';
import { ClientWorld } from '../src/client/world';
import { TransitRenderer } from '../src/render/transit';
import { connectPoint, newSim, road } from './helpers';

describe('bus and tram stops on the street', () => {
  it('are drawn in a city that had none when it opened, wherever the next one goes', () => {
    const sim = newSim();
    sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
    sim.dispatch({ type: 'cheat', cheat: 'addMoney', amount: 200_000 });
    const c = connectPoint(sim);
    const street = road(sim, [c, { x: c.x + 400, z: c.z }]).created!;
    for (const seg of street) sim.dispatch({ type: 'setTram', seg, on: true });
    const world = new ClientWorld(sim.snapshot());
    const transit = new TransitRenderer(world, (seg, s, x, z) => world.roadHeight(seg, s, x, z));
    const mesh = (name: string) => transit.group.getObjectByName(name) as InstancedMesh;
    /** Would a camera over (x, z) that sees 60 m of street draw it? As three.js asks before every frame. */
    const seen = (name: string, x: number): boolean => {
      const cam = new OrthographicCamera(-30, 30, 30, -30, 1, 2000);
      cam.position.set(c.x + x, 1000, c.z);
      cam.lookAt(c.x + x, 0, c.z);
      cam.updateMatrixWorld();
      cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
      const m = new Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
      return new Frustum().setFromProjectionMatrix(m).intersectsObject(mesh(name));
    };
    const draw = () => {
      world.applyFrame(sim.collectFrame());
      transit.update(sim.tick);
    };
    draw();
    for (const name of ['bus-stops', 'tram-stops']) expect(seen(name, 60)).toBe(false);
    for (const x of [60, 340]) {
      for (const tram of [false, true])
        expect(sim.dispatch({ type: 'placeStop', x: c.x + x, z: c.z, ...(tram ? { tram } : {}) }).ok).toBe(
          true,
        );
      draw();
      for (const name of ['bus-stops', 'tram-stops']) expect(seen(name, x), `${name} at ${x}`).toBe(true);
    }
  });
});
