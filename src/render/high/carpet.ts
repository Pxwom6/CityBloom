import { BufferAttribute, BufferGeometry, Color, Mesh, MeshBasicMaterial } from 'three';
import type { ClientWorld } from '../../client/world';
import { onStreet } from '../festivalPlan';
import type { HighPlan } from './plan';

/**
 * From high up the High Street is a grey line like all the others: the further off one is, the more it is a warm bright
 * ribbon instead, by day the colour of its paving in the sun, and at night that of its lanterns. From near by, nothing.
 */
const FROM = 170;
const WHOLE = 420;
const DAY = new Color('#ffd98a');
const NIGHT = new Color('#ffb84d');
/** From one corner of it to the next (m), and how far over the paving it lies. */
const STEP = 6;
const LIFT = 0.22;

export class Carpet {
  readonly mesh: Mesh<BufferGeometry, MeshBasicMaterial>;

  constructor(world: ClientWorld, plan: HighPlan) {
    const pos: number[] = [];
    for (const p of plan.pieces) {
      const [from, to] = [p.from, p.to];
      const n = Math.max(1, Math.round((to - from) / STEP));
      const row = (i: number) =>
        [-1, 1].map((e) => onStreet(world, p, from + ((to - from) * i) / n, e * (p.half - 0.3)));
      for (let i = 0; i < n; i++) {
        const [[a, b], [c, d]] = [row(i), row(i + 1)];
        for (const q of [a!, b!, c!, b!, d!, c!]) pos.push(q.x, q.y + LIFT, q.z);
      }
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(Float32Array.from(pos), 3));
    const mat = new MeshBasicMaterial({ transparent: true, depthWrite: false, side: 2 });
    mat.polygonOffset = true;
    mat.polygonOffsetFactor = mat.polygonOffsetUnits = -4;
    this.mesh = new Mesh(g, mat);
    this.mesh.name = 'high-carpet';
    this.mesh.visible = false;
  }

  update(off: number, night: number): void {
    const t = Math.max(0, Math.min(1, (off - FROM) / (WHOLE - FROM)));
    this.mesh.visible = t > 0.01;
    const { material } = this.mesh;
    material.opacity = t * (0.72 - 0.1 * night);
    material.color.copy(DAY).lerp(NIGHT, night);
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
