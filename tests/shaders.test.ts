/** Shaders made ahead (`src/render/shaders.ts`): each kind once, as it will be drawn, and the city left as it is. */
import {
  BackSide,
  BoxGeometry,
  Color,
  Fog,
  InstancedMesh,
  Mesh,
  MeshDepthMaterial,
  MeshLambertMaterial,
  PerspectiveCamera,
  Scene,
  WebGLRenderTarget,
  type Material,
  type Object3D,
  type WebGLRenderer,
} from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameRenderer } from '../src/render/renderer';
import { oneOfEach, Shaders, standIn, wearing } from '../src/render/shaders';
import { Paints } from '../src/seat/paints';

/** What was asked of three: with which material, into what, in which fog. */
interface Asked {
  material: Material;
  many: boolean;
  target: unknown;
  fog: unknown;
}

function stage() {
  const asked: Asked[] = [];
  const programs: { type: string; usedTimes: number; isReady: () => boolean }[] = [];
  let target: unknown = 'screen';
  let left = 3;
  const renderer = {
    info: { programs },
    getRenderTarget: () => target,
    setRenderTarget: (t: unknown) => (target = t),
    compile(things: Object3D, _camera: unknown, scene: Scene) {
      things.traverse((o) => {
        const m = o as InstancedMesh;
        asked.push({ material: m.material as Material, many: !!m.isInstancedMesh, target, fog: scene.fog });
        programs.push({ type: (m.material as Material).type, usedTimes: 1, isReady: () => --left < 0 });
      });
    },
  };
  const scene = new Scene();
  scene.fog = new Fog(new Color('white'));
  return {
    asked,
    programs,
    scene,
    renderer,
    make: new Shaders(renderer as unknown as WebGLRenderer, scene, new PerspectiveCamera()),
  };
}

const box = new BoxGeometry();

describe('shaders made ahead', () => {
  beforeEach(() => vi.stubGlobal('requestAnimationFrame', (fn: () => void) => queueMicrotask(fn)));
  afterEach(() => vi.unstubAllGlobals());

  it('are asked for once a kind, however many things are drawn with them', () => {
    const [a, b] = [new MeshLambertMaterial(), new MeshLambertMaterial()];
    const things = [new Mesh(box, a), new Mesh(box, a), new Mesh(box, b), new InstancedMesh(box, a, 3)];
    expect(oneOfEach(things)).toEqual([things[0], things[2], things[3]]);
    // Two materials on one mesh are two kinds.
    expect(oneOfEach([new Mesh(box, [a, b])]).map((o) => o.material)).toEqual([a, b]);
  });

  it('are asked for with stand-ins that leave the city’s own things as they are', () => {
    const [a, b] = [new MeshLambertMaterial(), new MeshDepthMaterial()];
    const many = new InstancedMesh(box, a, 3);
    const other = wearing(many, a, b);
    expect([other.material, other.customDepthMaterial, other.isInstancedMesh]).toEqual([a, b, true]);
    expect(standIn(many, { castShadow: true }).castShadow).toBe(true);
    expect([many.castShadow, many.customDepthMaterial]).toEqual([false, undefined]);
    // (Were one the other's prototype, every loop over the scene would be the slower for it.)
    expect(Object.getPrototypeOf(other)).toBe(InstancedMesh.prototype);
  });

  it('are those of the picture and of the shadows, each into its own and with the lamps as they will be', async () => {
    const { asked, scene, renderer, make } = stage();
    const picture = new WebGLRenderTarget(2, 2);
    const [plain, own] = [new MeshLambertMaterial(), new MeshDepthMaterial()];
    const caster = new Mesh(box, plain);
    caster.castShadow = true;
    const many = new InstancedMesh(box, plain, 3);
    many.castShadow = true;
    const floor = new Mesh(box, new MeshLambertMaterial());
    let lit = 0;
    await make.make([caster, many, floor, wearing(caster, plain, own)], picture, () => {
      lit++;
      return () => void lit--;
    });
    const { fog } = scene;
    const shades = asked.filter((x) => x.target !== picture);
    expect(shades.map((x) => [x.material.type, x.many, x.fog])).toEqual([
      ['MeshDepthMaterial', false, null],
      ['MeshDepthMaterial', true, null],
      ['MeshDepthMaterial', false, null],
    ]);
    // (Thrown from the far side, as three has it; a building's own shade material is taken as it is.)
    for (const s of shades) expect(s.material.side).toBe(BackSide);
    expect(shades[2]!.material).toBe(own);
    const seen = asked.filter((x) => x.target === picture);
    expect(seen.map((x) => x.material)).toEqual([plain, plain, floor.material, plain]);
    for (const s of seen) expect(s.fog).toBe(fog);
    // All as it was: the lamps, the fog, and what three draws into.
    expect([lit, scene.fog, renderer.getRenderTarget()]).toEqual([0, fog, 'screen']);
  });

  it('stay for the next time, but for those a material wrote itself, and are only ever kept once', async () => {
    const { programs, make } = stage();
    await make.make([new Mesh(box, new MeshLambertMaterial())], null, () => () => undefined);
    programs.push({ type: 'ShaderMaterial', usedTimes: 1, isReady: () => true });
    make.keep();
    make.keep();
    expect(programs.map((p) => p.usedTimes)).toEqual([2, 1]);
  });

  it('for one ride after another are drawn aside into one and the same thing: nothing stays on the chip of each', async () => {
    const { asked, scene, renderer } = stage();
    const picture = new WebGLRenderTarget(2, 2);
    const r = { renderer, scene, camera: new PerspectiveCamera(), post: { into: picture } };
    for (let ride = 0; ride < 4; ride++) {
      const on = new Mesh(box, new MeshLambertMaterial());
      on.castShadow = true;
      const paints = new Paints(r as unknown as GameRenderer, on, null as never);
      await vi.waitFor(() => expect(paints.ready).toBe(true));
      paints.dispose();
    }
    const aside = asked.filter((x) => x.target !== picture).map((x) => x.target);
    expect(aside.length).toBe(4);
    expect(new Set(aside).size).toBe(1);
  });
});
