import { Frustum, Matrix4, MeshBasicMaterial, PerspectiveCamera, Sphere, Vector3, type Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import type { ModelData } from '../src/render/assets/builder';
import { LodChunks, View, type LodRange } from '../src/render/lodChunks';

/**
 * Which blocks of buildings are built when (src/render/lodChunks.ts): those in the picture at once, those beside
 * and behind the camera one a frame, and all of them when a picture is taken.
 */
const RANGE: LodRange = { nearStart: 170, nearEnd: 230, skyStart: 520, skyEnd: 680 };

const flat = (): ModelData => ({
  pos: new Float32Array([0, 0, 0, 0, 4, 0, 4, 0, 0]),
  nrm: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1]),
  col: new Float32Array(9).fill(1),
  emi: new Float32Array(3),
  height: 4,
});
const model: ModelData = { ...flat(), far: flat(), sky: flat() };

/** A house every 32 m for 400 m all round, seen from its middle. */
function town(budget?: number) {
  const at = new Map<number, { x: number; z: number }>();
  for (let x = -400; x <= 400; x += 32) for (let z = -400; z <= 400; z += 32) at.set(at.size + 1, { x, z });
  const mat = Array.from({ length: 4 }, () => new MeshBasicMaterial());
  const chunks = new LodChunks(
    'town',
    [64, 64, 128, 256],
    { colour: mat, depth: [undefined, ...mat.slice(1)] },
    (id) => ({ ...at.get(id)!, y: 0, yaw: 0, model, look: false, seed: id, reach: 6 }),
    budget,
  );
  for (const [id, p] of at) chunks.set(id, p);
  return chunks;
}
const eye = new Vector3(0, 40, 0);
const camera = (yaw: number) => {
  const c = new PerspectiveCamera(45, 390 / 664, 1, 14000);
  c.position.copy(eye);
  c.lookAt(Math.sin(yaw) * 200, 0, Math.cos(yaw) * 200);
  return c;
};
/** Meshes a camera would draw, by three's own reckoning. */
const wanted = (chunks: LodChunks, c: PerspectiveCamera) => {
  c.updateMatrixWorld();
  const f = new Frustum().setFromProjectionMatrix(
    new Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse),
  );
  return chunks.group.children
    .filter((m) => m.visible && f.intersectsObject(m))
    .map((m) => m.name)
    .sort();
};

describe('the blocks of buildings', () => {
  it('in the picture are there from the first frame, wherever the camera turns; the others come one a frame', () => {
    for (const budget of [1, Infinity]) {
      const whole = town(budget);
      whole.update(eye, RANGE, true);
      const all = whole.group.children.length;
      const chunks = town(budget);
      const view = new View();
      chunks.update(eye, RANGE, false, view.from(camera(0)), 0);
      const first = chunks.group.children.length;
      expect(first).toBeLessThan(all / 2);
      expect(wanted(chunks, camera(0))).toEqual(wanted(whole, camera(0)));
      expect(wanted(chunks, camera(0)).length).toBeGreaterThan(3);
      chunks.update(eye, RANGE, false, view.from(camera(0)), 16);
      expect(chunks.group.children.length).toBe(first + 1);
      // Turned right round before the rest have come: nothing is missing.
      for (const yaw of [Math.PI, Math.PI / 2, 4]) {
        chunks.update(eye, RANGE, false, view.from(camera(yaw)), 32);
        expect(wanted(chunks, camera(yaw))).toEqual(wanted(whole, camera(yaw)));
      }
      for (let i = 0; i < all; i++) chunks.update(eye, RANGE, false, view, 48 + i * 16);
      expect(chunks.group.children.length).toBe(all);
    }
  });

  it('put together a slice at a time (the street view) are never missing from the picture, and come to the same', () => {
    const whole = town();
    whole.update(eye, RANGE, true);
    const chunks = town();
    // (So short a slice that a frame puts one house in.)
    chunks.slice = 1e-6;
    const view = new View();
    chunks.update(eye, RANGE, false, view.from(camera(0)), 0);
    expect(wanted(chunks, camera(0))).toEqual(wanted(whole, camera(0)));
    for (let i = 1; i < 4000 && chunks.group.children.length < whole.group.children.length; i++)
      chunks.update(eye, RANGE, false, view, i * 16);
    const corners = (c: LodChunks) =>
      c.group.children.map((m) => `${m.name} ${(m as Mesh).geometry.getAttribute('position').count}`).sort();
    expect(corners(chunks)).toEqual(corners(whole));
    // Back up on the map: the block in hand is let go and built the usual way.
    chunks.set(1, { x: -400, z: -400 });
    chunks.update(eye, RANGE, false, view, 90_000);
    chunks.slice = 0;
    for (let i = 0; i < 8; i++) chunks.update(eye, RANGE, false, view, 100_000 + i * 1000);
    expect(corners(chunks)).toEqual(corners(whole));
  });

  it('are let go behind somebody driving across town on a phone, the longest unseen first; what is on show never is', () => {
    const at = new Map<number, { x: number; z: number }>();
    for (let x = 0; x <= 2400; x += 32) at.set(at.size + 1, { x, z: 20 });
    const mat = Array.from({ length: 4 }, () => new MeshBasicMaterial());
    const drive = (spare: number) => {
      const chunks = new LodChunks(
        'street',
        [64, 64, 128, 256],
        { colour: mat, depth: [undefined, ...mat.slice(1)] },
        (id) => ({ ...at.get(id)!, y: 0, yaw: 0, model, look: false, seed: id, reach: 6 }),
      );
      chunks.spare = spare;
      for (const [id, p] of at) chunks.set(id, p);
      const range = { nearStart: 73, nearEnd: 99, skyStart: 223, skyEnd: 292 };
      const held = (level: string) => chunks.group.children.filter((m) => m.name.includes(`-${level}-`));
      const go = (x: number, now: number) => chunks.update(new Vector3(x, 3, 0), range, false, null, now);
      const most = { near: 0, far: 0, sky: 0 };
      for (let x = 0; x <= 2400; x += 4) {
        go(x, x * 40);
        for (const l of ['near', 'far', 'sky'] as const) most[l] = Math.max(most[l], held(l).length);
        // (99 m each way, of blocks of 64: three at the least.)
        const shown = held('near').filter((m) => m.visible).length;
        expect(shown).toBeGreaterThan(x < 200 || x > 2200 ? 1 : 2);
      }
      const { rebuilt } = chunks;
      // Back a little way, and on: what was left last is still there.
      for (let k = 0; k < 40; k++) go(2400 - (k % 2) * 100, 2e5 + k * 16);
      expect(chunks.rebuilt).toBe(rebuilt);
      return most;
    };
    // (A house here is a triangle.)
    const [all, few] = [drive(Infinity), drive(12)];
    expect(all.far).toBe(19);
    expect(few.far).toBeLessThan(12);
    expect(few.near).toBeLessThan(all.near);
    // The skyline's blocks stay: zooming out, they are all wanted at once.
    expect(few.sky).toBe(all.sky);
  });

  it('are all built at once for a picture', () => {
    const [a, b] = [town(), town()];
    a.update(eye, RANGE, true);
    b.update(eye, RANGE, true, new View().from(camera(1)));
    expect(b.group.children.length).toBe(a.group.children.length);
  });
});

describe('a camera’s view', () => {
  it('never leaves out what three.js would draw, and leaves out most of what it wouldn’t', () => {
    let k = 7;
    const dice = () => (k = (k * 48271) % 2147483647) / 2147483647;
    let [spared, unseen] = [0, 0];
    for (let i = 0; i < 40; i++) {
      const c = new PerspectiveCamera(20 + dice() * 60, 0.4 + dice() * 2, 1, 14000);
      c.position.set(dice() * 900, 10 + dice() * 600, dice() * 900);
      c.lookAt(dice() * 900, 0, dice() * 900);
      c.updateMatrixWorld();
      const f = new Frustum().setFromProjectionMatrix(
        new Matrix4().multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse),
      );
      const v = new View().from(c);
      for (let j = 0; j < 100; j++) {
        const s = new Sphere(new Vector3(dice() * 2000 - 500, dice() * 40, dice() * 2000 - 500), dice() * 90);
        const seen = v.sees(s.center.x, s.center.y, s.center.z, s.radius);
        if (f.intersectsSphere(s)) expect(seen).toBe(true);
        else {
          unseen++;
          if (!seen) spared++;
        }
      }
    }
    expect(spared).toBeGreaterThan(unseen * 0.75);
  });
});
