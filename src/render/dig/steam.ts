import { DynamicDrawUsage, IcosahedronGeometry, InstancedMesh, Matrix4, MeshLambertMaterial, Quaternion, Vector3 } from 'three'; // prettier-ignore

/** Steam as a toy has it: white balls that swell as they go up, and are gone. In the metres of whatever holds the mesh. */

interface Puff {
  p: Vector3;
  v: Vector3;
  size: number;
  age: number;
  life: number;
}

export class Steam {
  readonly mesh: InstancedMesh;
  private readonly all: Puff[] = [];
  private readonly m = new Matrix4();
  private readonly q = new Quaternion();
  private readonly s = new Vector3();
  private readonly round: number;

  /** `coarse`: a ball has twenty faces, and not eighty. */
  constructor(
    private readonly max: number,
    coarse: boolean,
  ) {
    const geo = new IcosahedronGeometry(1, coarse ? 0 : 1);
    // (Smooth, for all its corners: each looks away from its middle.)
    const [pos, nrm] = [geo.getAttribute('position'), geo.getAttribute('normal')];
    for (let k = 0; k < pos.count; k++) nrm.setXYZ(k, pos.getX(k), pos.getY(k), pos.getZ(k));
    this.round = pos.count / 3;
    const mat = new MeshLambertMaterial({ color: '#ffffff', emissive: '#5f6670' });
    this.mesh = new InstancedMesh(geo, mat, max);
    this.mesh.name = 'dig-steam';
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }

  get triangles(): number {
    return this.all.length * this.round;
  }

  /** One more: from where, how fast, how big at its biggest, and for how long (s). The oldest makes room. */
  puff(at: Vector3, vx: number, vy: number, vz: number, size: number, life = 1.5): void {
    if (this.all.length >= this.max) this.all.shift();
    this.all.push({ p: at.clone(), v: new Vector3(vx, vy, vz), size, life, age: 0 });
  }

  update(dt: number): void {
    const { all, mesh } = this;
    if (!all.length && !mesh.visible) return;
    const step = Math.min(dt, 0.05);
    for (let k = all.length - 1; k >= 0; k--) {
      const o = all[k]!;
      o.age += step;
      if (o.age > o.life) {
        all.splice(k, 1);
        continue;
      }
      // Fast out of its hole, and then as slow as steam is; it goes along with a wind there isn't.
      const slow = Math.exp(-step * 1.9);
      o.v.set(o.v.x * slow + 0.12 * step, 0.55 + (o.v.y - 0.55) * slow, o.v.z * slow);
      o.p.addScaledVector(o.v, step);
    }
    all.forEach((o, k) => {
      const t = o.age / o.life;
      const size = o.size * Math.min(1, 0.35 + t * 2.2) * Math.min(1, (1 - t) * 2.4);
      mesh.setMatrixAt(k, this.m.compose(o.p, this.q, this.s.set(size, size * 0.92, size)));
    });
    mesh.count = all.length;
    mesh.visible = all.length > 0;
    mesh.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    (this.mesh.material as MeshLambertMaterial).dispose();
    this.mesh.dispose();
  }
}
