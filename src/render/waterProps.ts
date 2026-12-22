/**
 * What life on the water is drawn with (City Life, feature 4; `waterLife.ts`): instanced things that take their
 * colours part by part, the foam behind a boat, and how a boat rides the swell.
 */
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DynamicDrawUsage,
  Euler,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  Quaternion,
  ShaderMaterial,
  Vector3,
} from 'three';
import { uploadInstances } from './geom';
import { WATER_ORDER } from './water';

const WHITE = new Color('#ffffff');

/**
 * The material of everything here: a part's own colour, or with `aPart` the instance's (1), one of a few
 * skin tones the instance's colour picks (2), or a window that glows after dark (3).
 */
export function propMaterial(glow: { value: number }): MeshLambertMaterial {
  const mat = new MeshLambertMaterial({ vertexColors: true });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uGlow = glow;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aPart;\nvarying float vLit;')
      .replace(
        '#include <color_vertex>',
        `vColor = vec4(color, 1.0);
        vLit = step(2.5, aPart);
        #ifdef USE_INSTANCING_COLOR
          if (aPart > 0.5 && aPart < 1.5) vColor.rgb *= instanceColor.rgb;
          if (aPart > 1.5 && aPart < 2.5) {
            float who = fract(dot(instanceColor.rgb, vec3(17.31, 41.17, 29.93)) + instanceMatrix[3].x * 0.137);
            vColor.rgb *= mix(mix(vec3(0.24, 0.13, 0.08), vec3(0.52, 0.3, 0.18), smoothstep(0.0, 0.5, who)),
                              vec3(0.8, 0.54, 0.38), smoothstep(0.35, 0.8, who));
          }
        #endif`,
      );
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vLit;\nuniform float uGlow;')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        totalEmissiveRadiance += vLit * uGlow * (vec3(1.0, 0.82, 0.5) * 0.55 + diffuseColor.rgb * 0.5);`,
      );
  };
  mat.customProgramCacheKey = () => 'water-life';
  return mat;
}

/** One kind of thing, drawn all together. */
export class Flock {
  readonly mesh: InstancedMesh;
  private static m = new Matrix4();
  private static q = new Quaternion();
  private static e = new Euler(0, 0, 0, 'YZX');
  private static p = new Vector3();
  private static s = new Vector3();
  n = 0;

  constructor(
    name: string,
    geo: BufferGeometry,
    mat: MeshLambertMaterial,
    readonly max: number,
    shadow = true,
  ) {
    this.mesh = new InstancedMesh(geo, mat, max);
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    this.mesh.setColorAt(0, WHITE);
    this.mesh.instanceColor!.setUsage(DynamicDrawUsage);
    this.mesh.name = name;
    this.mesh.castShadow = shadow;
    this.mesh.receiveShadow = shadow;
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.mesh.visible = false;
  }

  begin(): void {
    this.n = 0;
  }

  /** Put one down: `yaw` turns it from +x towards −z, `roll` leans it to its right, `pitch` lifts its bow. */
  add(
    x: number,
    y: number,
    z: number,
    yaw: number,
    size: number | readonly [number, number, number] = 1,
    color: Color = WHITE,
    roll = 0,
    pitch = 0,
  ): boolean {
    if (this.n >= this.max) return false;
    Flock.e.set(roll, yaw, pitch);
    Flock.q.setFromEuler(Flock.e);
    Flock.p.set(x, y, z);
    if (typeof size === 'number') Flock.s.setScalar(Math.max(0.001, size));
    else Flock.s.set(size[0], size[1], size[2]);
    this.mesh.setMatrixAt(this.n, Flock.m.compose(Flock.p, Flock.q, Flock.s));
    this.mesh.setColorAt(this.n++, color);
    return true;
  }

  /** Nothing of it any more. */
  clear(): void {
    this.begin();
    this.end();
  }

  end(): void {
    this.mesh.count = this.n;
    this.mesh.visible = this.n > 0;
    uploadInstances(this.mesh);
  }
}

/** The foam behind whatever moves: ribbons over the water, one buffer for them all. */
export class Wakes {
  readonly mesh: Mesh;
  private static readonly RIBS = 13;
  private static readonly MAX = 40;
  private pos: BufferAttribute;
  private foam: BufferAttribute;
  private readonly light = { value: 1 };
  private readonly time = { value: 0 };
  private n = 0;

  constructor() {
    const verts = Wakes.MAX * Wakes.RIBS * 2;
    const g = new BufferGeometry();
    this.pos = new BufferAttribute(new Float32Array(verts * 3), 3).setUsage(
      DynamicDrawUsage,
    ) as BufferAttribute;
    this.foam = new BufferAttribute(new Float32Array(verts * 2), 2).setUsage(
      DynamicDrawUsage,
    ) as BufferAttribute;
    g.setAttribute('position', this.pos);
    g.setAttribute('aFoam', this.foam);
    const idx: number[] = [];
    for (let w = 0; w < Wakes.MAX; w++)
      for (let r = 0; r + 1 < Wakes.RIBS; r++) {
        const a = (w * Wakes.RIBS + r) * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2, a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    g.setIndex(idx);
    g.setDrawRange(0, 0);
    this.mesh = new Mesh(
      g,
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uTime: this.time, uLight: this.light },
        vertexShader: /* glsl */ `
          attribute vec2 aFoam;
          varying vec2 vFoam;
          varying vec2 vAt;
          void main() {
            vFoam = aFoam;
            vAt = position.xz;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }`,
        fragmentShader: /* glsl */ `
          varying vec2 vFoam;
          varying vec2 vAt;
          uniform float uTime;
          uniform float uLight;
          float h(vec2 q) { return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }
          float n(vec2 q) {
            vec2 i = floor(q), f = fract(q);
            vec2 u = f * f * (3.0 - 2.0 * f);
            return mix(mix(h(i), h(i + vec2(1.0, 0.0)), u.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), u.x), u.y);
          }
          void main() {
            // Two arms of foam and a churned middle, breaking up as they fade.
            float across = abs(vFoam.x);
            float arms = smoothstep(0.55, 0.85, across) * (1.0 - smoothstep(0.88, 1.0, across));
            float churn = (1.0 - smoothstep(0.1, 0.6, across)) * vFoam.y * vFoam.y;
            float lace = n(vAt * 1.1 + uTime * 0.4) * 0.6 + n(vAt * 2.7 - uTime * 0.3) * 0.4;
            float a = (arms * 0.75 + churn * 0.9) * vFoam.y * smoothstep(0.25, 0.7, lace + vFoam.y * 0.35);
            gl_FragColor = vec4(vec3(0.95, 0.98, 1.0) * uLight, a * 0.85);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }),
    );
    this.mesh.name = 'wakes';
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = WATER_ORDER + 0.2;
    this.mesh.visible = false;
  }

  begin(time: number, night: number): void {
    this.n = 0;
    this.time.value = time;
    this.light.value = 1 - 0.78 * night;
  }

  /**
   * One boat's wake: `behind(m)` gives where it was `m` metres ago, `long` how far back the foam lasts,
   * `wide` its width at the boat, and `strength` how hard it is going (0 to 1).
   */
  add(
    behind: (m: number, out: { x: number; z: number }) => void,
    long: number,
    wide: number,
    strength: number,
  ): void {
    if (this.n >= Wakes.MAX || strength < 0.04) return;
    const at = { x: 0, z: 0 };
    const next = { x: 0, z: 0 };
    const base = this.n++ * Wakes.RIBS * 2;
    for (let r = 0; r < Wakes.RIBS; r++) {
      const k = r / (Wakes.RIBS - 1);
      behind(k * long, at);
      behind(k * long + 0.8, next);
      const hx = at.x - next.x;
      const hz = at.z - next.z;
      const l = Math.hypot(hx, hz) || 1;
      const w = (wide / 2) * (1 + k * 2.1);
      const fade = strength * (1 - k) ** 1.2;
      for (const s of [-1, 1]) {
        const v = base + r * 2 + (s > 0 ? 1 : 0);
        this.pos.setXYZ(v, at.x - (hz / l) * w * s, 0.07, at.z + (hx / l) * w * s);
        this.foam.setXY(v, s, fade);
      }
    }
  }

  end(): void {
    const verts = this.n * Wakes.RIBS * 2;
    this.mesh.visible = this.n > 0;
    if (!this.n) return;
    for (const [a, size] of [
      [this.pos, 3],
      [this.foam, 2],
    ] as const) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, verts * size);
      a.needsUpdate = true;
    }
    this.mesh.geometry.setDrawRange(0, this.n * (Wakes.RIBS - 1) * 12);
  }
}

/** How a boat rides at a point: its height, roll and pitch, the same for boats side by side. */
export function swell(
  x: number,
  z: number,
  heading: number,
  time: number,
  k: number,
): [number, number, number] {
  const a = x * 0.05 + time * 0.9;
  const b = z * 0.063 - time * 0.7;
  const c = (x + z) * 0.11 + time * 1.4;
  const dx = 0.02 * Math.cos(a) + 0.012 * Math.cos(c);
  const dz = 0.017 * Math.cos(b) + 0.012 * Math.cos(c);
  const h = 0.05 * Math.sin(a) + 0.045 * Math.sin(b) + 0.02 * Math.sin(c);
  const fx = Math.cos(heading);
  const fz = -Math.sin(heading);
  return [h * k, (dx * fz - dz * fx) * 1.6 * k, (dx * fx + dz * fz) * k];
}
