import {
  AdditiveBlending,
  DoubleSide,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
} from 'three';
import type { Rgb } from './navLights';
import { WATER_ORDER } from './water';

/** Pools there is room for. */
const MAX = 256;
/** How far above what it lies on a pool is drawn (m): the water, or a runway with its paint. */
const LIFT = 0.08;

/**
 * Light on the water and on the ground, after dark: under a lamp over water a streak that runs towards whoever looks,
 * broken up by the ripples; round a boat the glow of its windows; ahead of a plane what its landing lights light of the
 * runway. Flat, see-through and all in one draw, two triangles each. (Lamps and pools come from `VehicleLights`.)
 */
export class GlowPools {
  readonly mesh: Mesh<InstancedBufferGeometry, ShaderMaterial>;
  /** Drawn at the most: the graphics quality's (0: none). */
  most = MAX;
  /** Lit this frame. */
  count = 0;
  private readonly at = attribute(4);
  private readonly col = attribute(4);
  private readonly lie = attribute(2);

  constructor() {
    const g = new InstancedBufferGeometry();
    const quad = new PlaneGeometry(2, 2);
    g.index = quad.index;
    g.setAttribute('position', quad.getAttribute('position'));
    g.setAttribute('aAt', this.at);
    g.setAttribute('aCol', this.col);
    g.setAttribute('aLie', this.lie);
    g.instanceCount = 0;
    this.mesh = new Mesh(
      g,
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        blending: AdditiveBlending,
        // (Over a runway its paint is a hand's breadth below: from a kilometre off they are one.)
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
        uniforms: { uTime: { value: 0 } },
        vertexShader: /* glsl */ `
          attribute vec4 aAt;
          attribute vec4 aCol;
          attribute vec2 aLie;
          varying vec3 vCol;
          varying vec2 vUv;
          varying vec2 vOn;
          varying float vWet;
          void main() {
            vUv = position.xy;
            vCol = aCol.rgb;
            vec2 c = aAt.xz;
            vec2 u = aLie;
            vWet = step(0.0, aAt.w);
            if (aAt.w > 0.0) {
              // Where still water would show the lamp, and as far to either side as ripples carry it.
              vec2 to = cameraPosition.xz - c;
              float d = max(1.0, length(to));
              float m = min(d * aAt.w / (max(1.0, cameraPosition.y - aAt.y) + aAt.w), 60.0);
              c += to / d * m;
              u = to / d * (aCol.a + m * 0.8);
            }
            vec2 v = vec2(-u.y, u.x) / max(0.001, length(u)) * aCol.a;
            vec2 p = c + u * vUv.x + v * vUv.y;
            vOn = p;
            gl_Position = projectionMatrix * viewMatrix * vec4(p.x, aAt.y + ${LIFT.toFixed(2)}, p.y, 1.0);
          }`,
        fragmentShader: /* glsl */ `
          uniform float uTime;
          varying vec3 vCol;
          varying vec2 vUv;
          varying vec2 vOn;
          varying float vWet;
          void main() {
            float a = max(0.0, 1.0 - dot(vUv, vUv));
            float ripple = sin(vOn.x * 1.1 + vOn.y * 0.5 + uTime * 1.6) * sin(vOn.y * 1.3 - vOn.x * 0.4 - uTime * 1.2);
            gl_FragColor = vec4(vCol * a * a * (1.0 + vWet * 0.55 * ripple), 1.0);
          }`,
      }),
    );
    this.mesh.name = 'glow-pools';
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = WATER_ORDER + 0.3;
    this.mesh.visible = false;
  }

  begin(time: number): void {
    this.count = 0;
    this.mesh.material.uniforms.uTime!.value = time;
  }

  /** Under a lamp `up` metres over the water at (x, z): `wide` metres to either side, `k` as bright as its colour. */
  streak(x: number, y: number, z: number, up: number, wide: number, c: Rgb, k: number): void {
    this.put(x, y, z, Math.max(0.05, up), wide, c, k, 1, 0);
  }

  /**
   * Round (x, z), as far along (`u`, `v`) and `wide` metres to either side of that; `wet`: on water, which ripples.
   */
  pool(
    x: number,
    y: number,
    z: number,
    u: number,
    v: number,
    wide: number,
    c: Rgb,
    k: number,
    wet: boolean,
  ): void {
    this.put(x, y, z, wet ? 0 : -1, wide, c, k, u, v);
  }

  private put(
    x: number,
    y: number,
    z: number,
    up: number,
    wide: number,
    c: Rgb,
    k: number,
    u: number,
    v: number,
  ): void {
    if (k <= 0.004 || this.count >= Math.min(MAX, this.most)) return;
    const i = this.count++;
    this.at.setXYZW(i, x, y, z, up);
    this.col.setXYZW(i, c[0] * k, c[1] * k, c[2] * k, wide);
    this.lie.setXY(i, u, v);
  }

  end(): void {
    this.mesh.visible = this.count > 0;
    this.mesh.geometry.instanceCount = this.count;
    if (this.count)
      for (const a of [this.at, this.col, this.lie]) {
        a.clearUpdateRanges();
        a.addUpdateRange(0, this.count * a.itemSize);
        a.needsUpdate = true;
      }
  }
}

function attribute(size: number): InstancedBufferAttribute {
  const a = new InstancedBufferAttribute(new Float32Array(MAX * size), size);
  a.setUsage(DynamicDrawUsage);
  return a;
}
