import { BufferAttribute, BufferGeometry, Mesh, ShaderMaterial, type Group } from 'three';
import type { ClientWorld } from '../client/world';
import { GRID_CELL, GRID_RES } from '../data/world';
import { builtUpon, sandyAt } from '../sim/systems/waterLeisure';
import { WATER_ORDER } from './water';

/**
 * The shore a beach could be painted along, while the brush is out: every cell with sand a pale gold, and
 * those under the brush bright, or red to be taken up.
 */
export class BrushCells {
  private readonly mesh: Mesh;
  private readonly cells: number[] = [];
  private readonly col: BufferAttribute;
  private static readonly EDGE = 1.2;

  constructor(world: ClientWorld, group: Group) {
    const h = (x: number, z: number) => world.heightAt(x, z);
    for (let k = 0; k < GRID_RES * GRID_RES; k++)
      if (world.beach?.[k] || (sandyAt(h, k) && !builtUpon(world, k))) this.cells.push(k);
    const N = 4;
    const pos: number[] = [];
    const idx: number[] = [];
    const g = new BufferGeometry();
    for (const k of this.cells) {
      const x0 = (k % GRID_RES) * GRID_CELL + BrushCells.EDGE;
      const z0 = Math.floor(k / GRID_RES) * GRID_CELL + BrushCells.EDGE;
      const step = (GRID_CELL - 2 * BrushCells.EDGE) / N;
      const base = pos.length / 3;
      for (let j = 0; j <= N; j++)
        for (let i = 0; i <= N; i++) {
          const x = x0 + i * step;
          const z = z0 + j * step;
          pos.push(x, Math.max(0.1, world.ground.h(x, z)) + 0.35, z);
        }
      for (let j = 0; j < N; j++)
        for (let i = 0; i < N; i++) {
          const a = base + j * (N + 1) + i;
          idx.push(a, a + N + 1, a + 1, a + 1, a + N + 1, a + N + 2);
        }
    }
    this.col = new BufferAttribute(new Float32Array((pos.length / 3) * 4), 4);
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('aCol', this.col);
    g.setIndex(idx);
    this.mesh = new Mesh(
      g,
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        depthTest: true,
        vertexShader: `attribute vec4 aCol; varying vec4 vCol;
          void main() { vCol = aCol; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: `varying vec4 vCol;
          void main() { gl_FragColor = vCol;
            #include <colorspace_fragment>
          }`,
      }),
    );
    this.mesh.name = 'beach-brush';
    this.mesh.renderOrder = WATER_ORDER + 1;
    this.mesh.frustumCulled = false;
    group.add(this.mesh);
  }

  set(under: ReadonlySet<number>, on: boolean, beach: Uint8Array | null): void {
    // Laying sand marks where there is none yet, taking it up where there is some.
    const free = on ? ([1, 0.62, 0.05, 0.42] as const) : ([1, 0.42, 0.3, 0.32] as const);
    const none = [0, 0, 0, 0] as const;
    const hot = on ? ([1, 0.75, 0.1, 0.85] as const) : ([0.88, 0.2, 0.14, 0.75] as const);
    const per = this.col.count / Math.max(1, this.cells.length);
    this.cells.forEach((k, c) => {
      const v = under.has(k) ? hot : !!beach?.[k] !== on ? free : none;
      for (let i = 0; i < per; i++) this.col.setXYZW(c * per + i, v[0], v[1], v[2], v[3]);
    });
    this.col.needsUpdate = true;
  }

  /** (Nothing of it moves; far out it is lifted a little, clear of the ground's far version.) */
  update(distance: number): void {
    this.mesh.position.y = Math.min(6, distance / 400);
  }

  dispose(group: Group): void {
    group.remove(this.mesh);
    this.mesh.geometry.dispose();
    (this.mesh.material as ShaderMaterial).dispose();
  }
}
