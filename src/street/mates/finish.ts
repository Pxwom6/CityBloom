import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  ShaderMaterial,
  Vector3,
} from 'three';
import { Toy } from '../toys';

/** Something on the road, facing along it. */
export interface Mark {
  x: number;
  y: number;
  z: number;
  heading: number;
}

const MOST = 9;

/** What a game puts in the street: a race's finish and the way there, and how far off anybody may hide. */
export class GameMarks {
  readonly group = new Group();
  private arch: Mesh | null = null;
  private column: Mesh | null = null;
  private arrows: InstancedMesh | null = null;
  private fence: Mesh | null = null;
  private readonly m = new Matrix4();
  private readonly at = new Vector3();
  private time = 0;

  constructor() {
    this.group.name = 'street-game';
  }

  /** The finish: an arch over the street, chequered, and a light over it to be seen from all over town. */
  finish(at: Mark, wide: number): void {
    this.clear();
    const t = new Toy();
    const half = wide / 2 + 0.7;
    for (const s of [-1, 1])
      for (let k = 0; k < 6; k++)
        t.block(
          [-0.22, k * 0.95, s * half - 0.22],
          [0.22, (k + 1) * 0.95, s * half + 0.22],
          k % 2 ? '#ffffff' : '#e2483b',
          0.05,
        );
    const n = Math.max(8, Math.round((half * 2) / 0.8));
    const step = (half * 2) / n;
    for (let k = 0; k < n; k++)
      for (const row of [0, 1])
        t.block(
          [-0.13, 5.0 + row * 0.75, -half + k * step],
          [0.13, 5.75 + row * 0.75, -half + (k + 1) * step],
          (k + row) % 2 ? '#1f2730' : '#ffffff',
          0.01,
        );
    for (let k = 0; k < n; k++)
      for (const row of [0, 1])
        t.block(
          [-0.4 + row * 0.4, 0.02, -wide / 2 + (k * wide) / n],
          [row * 0.4, 0.05, -wide / 2 + ((k + 1) * wide) / n],
          (k + row) % 2 ? '#1f2730' : '#ffffff',
          0.005,
        );
    this.arch = new Mesh(t.build(), new MeshLambertMaterial({ vertexColors: true }));
    this.arch.castShadow = true;
    this.arch.position.set(at.x, at.y, at.z);
    this.arch.rotation.y = -at.heading;
    this.column = new Mesh(
      new CylinderGeometry(3.2, 3.2, 150, 20, 1, true).translate(0, 75, 0),
      glow('#ffd23d', 0.5),
    );
    this.column.position.set(at.x, at.y + 6.4, at.z);
    this.column.renderOrder = 6;
    this.group.add(this.arch, this.column);
  }

  /** The way there: arrows lying on the road, each a little after the last. */
  way(marks: readonly Mark[]): void {
    if (!marks.length) {
      if (this.arrows) this.arrows.count = 0;
      return;
    }
    if (!this.arrows) {
      this.arrows = new InstancedMesh(
        chevron(),
        new MeshBasicMaterial({
          ...{ color: '#ffd23d', transparent: true, opacity: 0.9, side: DoubleSide, depthWrite: false },
          ...{ polygonOffset: true, polygonOffsetFactor: -10, polygonOffsetUnits: -10 },
        }),
        MOST,
      );
      this.arrows.frustumCulled = false;
      this.arrows.renderOrder = 4;
      this.group.add(this.arrows);
    }
    const n = Math.min(MOST, marks.length);
    for (let k = 0; k < n; k++) {
      const a = marks[k]!;
      this.m.makeRotationY(-a.heading).setPosition(a.x, a.y + 0.09, a.z);
      this.arrows.setMatrixAt(k, this.m);
    }
    this.arrows.count = n;
    this.arrows.instanceMatrix.needsUpdate = true;
  }

  /** Hide and seek: as far as anybody may go, a curtain of light that shows when one comes near it. */
  area(x: number, y: number, z: number, r: number): void {
    this.clear();
    this.fence = new Mesh(
      new CylinderGeometry(r, r, 60, 72, 1, true).translate(0, 10, 0),
      glow('#59c7ff', 0),
    );
    this.fence.position.set(x, y, z);
    this.fence.renderOrder = 6;
    this.group.add(this.fence);
  }

  frame(dt: number, eye: { x: number; z: number }, r: number): void {
    this.time += dt;
    if (this.column) {
      // (Not in the face of whoever stands under it.)
      const far = Math.hypot(this.column.position.x - eye.x, this.column.position.z - eye.z);
      shine(this.column, Math.min(0.55, Math.max(0, far - 14) / 60));
    }
    if (this.fence) {
      const off = r - Math.hypot(this.fence.position.x - eye.x, this.fence.position.z - eye.z);
      shine(this.fence, 0.5 * Math.max(0, 1 - Math.abs(off) / 45));
    }
    if (this.arrows)
      (this.arrows.material as MeshBasicMaterial).opacity = 0.75 + 0.2 * Math.sin(this.time * 5);
  }

  clear(): void {
    for (const m of [this.arch, this.column, this.arrows, this.fence]) {
      if (!m) continue;
      m.removeFromParent();
      m.geometry.dispose();
      (m.material as MeshBasicMaterial).dispose();
      if (m instanceof InstancedMesh) m.dispose();
    }
    this.arch = this.column = this.arrows = this.fence = null;
  }

  dispose(): void {
    this.clear();
    this.group.removeFromParent();
    this.at.set(0, 0, 0);
  }
}

const shine = (m: Mesh, a: number): void => {
  (m.material as ShaderMaterial).uniforms.uA!.value = a;
  m.visible = a > 0.01;
};

/** Light that fades upwards. */
function glow(colour: string, a: number): ShaderMaterial {
  return new ShaderMaterial({
    ...{ transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending },
    uniforms: { uC: { value: new Color(colour) }, uA: { value: a } },
    vertexShader: /* glsl */ `
      varying float vUp;
      void main() {
        vUp = uv.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uC;
      uniform float uA;
      varying float vUp;
      void main() {
        gl_FragColor = vec4(uC * uA * pow(1.0 - vUp, 1.6), 1.0);
      }`,
  });
}

/** A chevron lying flat, its point along x. */
function chevron(): BufferGeometry {
  const g = new BufferGeometry();
  const [a, b, c, d, e, f] = [
    [1.1, 0, 0],
    [0.35, 0, 0],
    [-0.5, 0, 1.15],
    [-1.25, 0, 1.15],
    [-0.5, 0, -1.15],
    [-1.25, 0, -1.15],
  ];
  const tri = [a, c, d, a, d, b, a, b, f, a, f, e].flat() as number[];
  g.setAttribute('position', new Float32BufferAttribute(tri, 3));
  return g;
}
