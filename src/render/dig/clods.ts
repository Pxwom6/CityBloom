import { Color, DynamicDrawUsage, IcosahedronGeometry, InstancedMesh, Matrix4, MeshLambertMaterial, Quaternion, Vector3 } from 'three'; // prettier-ignore

/** Lumps of earth that fall, roll a little, and are gone. In the metres of whatever holds the mesh. */

const COLOURS = ['#7d5336', '#8d6040', '#9c6d49', '#b98256'].map((c) => new Color(c));
const GRAVITY = 11;

interface Clod {
  p: Vector3;
  v: Vector3;
  turn: Quaternion;
  spin: Vector3;
  size: number;
  age: number;
  life: number;
}

export class Clods {
  readonly mesh: InstancedMesh;
  private readonly all: Clod[] = [];
  private readonly m = new Matrix4();
  private readonly q = new Quaternion();
  private readonly s = new Vector3();

  constructor(
    private readonly max: number,
    /** How high the ground is at a place. */
    private readonly floor: (x: number, z: number) => number,
  ) {
    this.mesh = new InstancedMesh(
      new IcosahedronGeometry(1, 0),
      new MeshLambertMaterial({ flatShading: true }),
      max,
    );
    this.mesh.name = 'dig-clods';
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    for (let k = 0; k < max; k++) this.mesh.setColorAt(k, COLOURS[k % COLOURS.length]!);
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }

  get count(): number {
    return this.all.length;
  }

  /** One more: from where, how fast, how big. The oldest makes room. */
  drop(x: number, y: number, z: number, vx: number, vy: number, vz: number, size: number): void {
    if (this.all.length >= this.max) this.all.shift();
    const r = Math.random;
    this.all.push({
      p: new Vector3(x, y, z),
      v: new Vector3(vx, vy, vz),
      turn: new Quaternion().setFromAxisAngle(
        new Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize(),
        r() * 6,
      ),
      spin: new Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(9),
      size,
      age: 0,
      life: 1.1 + r() * 0.8,
    });
  }

  update(dt: number): void {
    const { all, mesh } = this;
    if (!all.length && !mesh.visible) return;
    const step = Math.min(dt, 0.05);
    for (let k = all.length - 1; k >= 0; k--) {
      const c = all[k]!;
      c.age += step;
      if (c.age > c.life) {
        all.splice(k, 1);
        continue;
      }
      c.v.y -= GRAVITY * step;
      c.p.addScaledVector(c.v, step);
      const low = this.floor(c.p.x, c.p.z) + c.size * 0.6;
      if (c.p.y < low) {
        c.p.y = low;
        c.v.set(c.v.x * 0.45, Math.abs(c.v.y) * 0.28, c.v.z * 0.45);
        c.spin.multiplyScalar(0.5);
      }
      const w = this.s.copy(c.spin).multiplyScalar(step * 0.5);
      c.turn.multiply(this.q.set(w.x, w.y, w.z, 1)).normalize();
    }
    all.forEach((c, k) => {
      const size = c.size * Math.min(1, (c.life - c.age) * 4);
      mesh.setMatrixAt(k, this.m.compose(c.p, c.turn, this.s.set(size, size * 0.85, size)));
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
