import { InstancedMesh, Matrix4, PlaneGeometry, ShaderMaterial, Vector3 } from 'three';

const MOST = 160;

/** How dark they are: alone, and with the sun's own shadows beside them. */
const DARK = { alone: 0.42, shaded: 0.34 };

/**
 * A soft dark patch under whatever moves near the player: instead of a shadow where the picture has none, and right
 * under them where it has, or a car whose shadow falls to one side seems to float.
 */
export class Blobs {
  readonly mesh: InstancedMesh;
  private readonly m = new Matrix4();
  private readonly x = new Vector3();
  private readonly y = new Vector3();
  private readonly z = new Vector3();
  private n = 0;

  private readonly dark = { value: DARK.alone };

  constructor() {
    const mat = new ShaderMaterial({
      uniforms: { uDark: this.dark },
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
        uniform float uDark;
        varying vec2 vAt;
        void main() {
          vec2 a = abs(vAt);
          float d = pow(a.x * a.x * a.x + a.y * a.y * a.y, 1.0 / 3.0);
          gl_FragColor = vec4(0.05, 0.07, 0.12, uDark * (1.0 - smoothstep(0.45, 1.0, d)));
        }`,
    });
    this.mesh = new InstancedMesh(new PlaneGeometry(2, 2).rotateX(-Math.PI / 2), mat, MOST);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
    this.mesh.name = 'street-blobs';
  }

  /** Does the sun throw shadows as well? */
  shaded(on: boolean): void {
    this.dark.value = on ? DARK.shaded : DARK.alone;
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
    roll = 0,
  ): void {
    if (this.n >= MOST) return;
    const k = Math.max(0.3, 1 - lift * 0.35);
    const c = Math.cos(heading);
    const s = Math.sin(heading);
    this.x.set(c, Math.tan(pitch), s).multiplyScalar(half * k);
    this.y.set(0, 1, 0);
    this.z.set(-s, -Math.tan(roll), c).multiplyScalar(wide * k);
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
