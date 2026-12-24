import { InstancedMesh, Matrix4, PlaneGeometry, ShaderMaterial, Vector3 } from 'three';

const MOST = 160;

/** A soft dark patch under whatever moves near the player, where the quality draws no shadows of its own. */
export class Blobs {
  readonly mesh: InstancedMesh;
  private readonly m = new Matrix4();
  private readonly x = new Vector3();
  private readonly y = new Vector3();
  private readonly z = new Vector3();
  private n = 0;

  constructor() {
    const mat = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
      vertexShader: /* glsl */ `
        varying vec2 vAt;
        void main() {
          vAt = uv * 2.0 - 1.0;
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        varying vec2 vAt;
        void main() {
          float d = length(vAt);
          gl_FragColor = vec4(0.05, 0.07, 0.12, 0.42 * (1.0 - smoothstep(0.35, 1.0, d)));
        }`,
    });
    this.mesh = new InstancedMesh(new PlaneGeometry(2, 2).rotateX(-Math.PI / 2), mat, MOST);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
    this.mesh.name = 'street-blobs';
  }

  begin(): void {
    this.n = 0;
  }

  /** One, `half` long and `wide` wide (m), tipped as what stands over it is; `lift` metres up it is fainter: smaller. */
  add(
    x: number,
    y: number,
    z: number,
    heading: number,
    half: number,
    wide: number,
    pitch = 0,
    lift = 0,
  ): void {
    if (this.n >= MOST) return;
    const k = Math.max(0.3, 1 - lift * 0.35);
    const c = Math.cos(heading);
    const s = Math.sin(heading);
    this.x.set(c, Math.tan(pitch), s).multiplyScalar(half * k);
    this.y.set(0, 1, 0);
    this.z.set(-s, 0, c).multiplyScalar(wide * k);
    this.m.makeBasis(this.x, this.y, this.z).setPosition(x, y + 0.03, z);
    this.mesh.setMatrixAt(this.n++, this.m);
  }

  end(): void {
    this.mesh.count = this.n;
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    (this.mesh.material as ShaderMaterial).dispose();
    this.mesh.dispose();
  }
}
