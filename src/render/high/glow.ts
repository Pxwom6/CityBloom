import {
  AdditiveBlending,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  type Color,
} from 'three';
import { hash2 } from '../../sim/rng';
import type { Spot } from '../festivalPlan';
import { BASIN } from './plan';
import { POOL } from './models';

/** The High Street's lanterns, each a glow of its own that comes on and goes down by itself, and the fountain's water. */

function quads(n: number, attributes: Record<string, InstancedBufferAttribute>): InstancedBufferGeometry {
  const quad = new PlaneGeometry(2, 2);
  const g = new InstancedBufferGeometry();
  g.index = quad.index;
  g.setAttribute('position', quad.getAttribute('position'));
  for (const [name, a] of Object.entries(attributes)) g.setAttribute(name, a);
  g.instanceCount = n;
  return g;
}

const LAMP_VERT = /* glsl */ `
attribute vec3 iAt;
attribute float iOn;
uniform float uNight;
uniform float uPx;
varying vec2 vUv;
varying float vShow;
void main() {
  vUv = position.xy;
  vShow = uNight * iOn;
  vec4 mv = modelViewMatrix * vec4(iAt, 1.0);
  float r = 0.75 + 0.75 * iOn;
  float least = 2.6 * -mv.z / uPx;
  if (r < least) vShow *= max(0.42, r / least);
  mv.xy += position.xy * max(r, least);
  mv.xyz *= 1.0 - 0.3 / max(1.0, -mv.z);
  gl_Position = vShow > 0.01 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0);
}`;
const LAMP_FRAG = /* glsl */ `
uniform vec3 uCol;
varying vec2 vUv;
varying float vShow;
void main() {
  float d = length(vUv);
  if (d > 1.0) discard;
  float halo = (1.0 - d) * (1.0 - d) * 0.6;
  float core = smoothstep(0.26, 0.08, d);
  gl_FragColor = vec4((uCol * halo + mix(uCol, vec3(1.0), 0.45) * core * 0.9) * vShow, 1.0);
}`;

export class Lanterns {
  readonly mesh: Mesh;
  count = 0;
  private on = new InstancedBufferAttribute(new Float32Array(0), 1);
  private readonly mat: ShaderMaterial;

  constructor(colour: Color) {
    this.mat = new ShaderMaterial({
      vertexShader: LAMP_VERT,
      fragmentShader: LAMP_FRAG,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { uNight: { value: 0 }, uPx: { value: 1000 }, uCol: { value: colour } },
    });
    this.mesh = new Mesh(quads(0, {}), this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
    this.mesh.name = 'high-lanterns';
    this.mesh.visible = false;
  }

  hang(at: readonly Spot[]): void {
    const spots = new Float32Array(at.length * 3);
    at.forEach((p, i) => spots.set([p.x, p.y, p.z], i * 3));
    this.on = new InstancedBufferAttribute(new Float32Array(at.length), 1).setUsage(DynamicDrawUsage);
    this.mesh.geometry.dispose();
    this.mesh.geometry = quads(at.length, { iAt: new InstancedBufferAttribute(spots, 3), iOn: this.on });
    this.count = at.length;
  }

  /** How brightly each burns (0 to 1), as a list this keeps. */
  update(on: Float32Array, night: number, pxPerMetre: number): void {
    this.mesh.visible = this.count > 0 && night > 0.02;
    if (!this.mesh.visible) return;
    const a = this.on.array as Float32Array;
    let changed = false;
    for (let i = 0; i < this.count; i++) {
      if (a[i] === on[i]) continue;
      a[i] = on[i]!;
      changed = true;
    }
    if (changed) this.on.needsUpdate = true;
    this.mat.uniforms.uNight!.value = night;
    this.mat.uniforms.uPx!.value = pxPerMetre;
  }
}

const DROP_VERT = /* glsl */ `
attribute vec4 iSeed;
uniform float uTime;
uniform float uPx;
uniform vec3 uFrom; // how high it leaves, how far out it lands, how high the water is
varying vec2 vUv;
varying float vShow;
void main() {
  vUv = position.xy;
  float t = fract(uTime * 0.9 + iSeed.y);
  float a = floor(iSeed.x * 8.0) / 8.0 * 6.28319 + 0.2 + (iSeed.w - 0.5) * 0.13;
  float out_ = uFrom.y * (0.75 + 0.25 * iSeed.z) * t;
  float up = uFrom.x + 1.5 * t * (1.0 + 0.2 * iSeed.w) - (1.5 + uFrom.x - uFrom.z) * t * t;
  vec4 mv = modelViewMatrix * vec4(cos(a) * out_, up, sin(a) * out_, 1.0);
  vShow = smoothstep(0.0, 0.08, t) * smoothstep(1.0, 0.9, t);
  float r = max(0.055 + 0.035 * iSeed.w, 1.1 * -mv.z / uPx);
  mv.xy += position.xy * vec2(r, r * 1.35);
  gl_Position = projectionMatrix * mv;
}`;
const DROP_FRAG = /* glsl */ `
uniform float uLight;
varying vec2 vUv;
varying float vShow;
void main() {
  if (dot(vUv, vUv) > 1.0) discard;
  gl_FragColor = vec4(mix(vec3(0.62, 0.86, 0.95), vec3(1.0), vUv.y * 0.5 + 0.5) * uLight, vShow * 0.85);
}`;

/** The water the fish spouts, in the fountain's own metres: it goes down with it. */
export class Drops {
  readonly mesh: Mesh;
  private readonly mat: ShaderMaterial;

  constructor(n: number) {
    const seed = new Float32Array(n * 4);
    for (let i = 0; i < n; i++)
      seed.set([(i % 8) / 8 + 0.01, hash2(i, 2, 4), hash2(i, 3, 4), hash2(i, 4, 4)], i * 4);
    this.mat = new ShaderMaterial({
      vertexShader: DROP_VERT,
      fragmentShader: DROP_FRAG,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uPx: { value: 1000 },
        uLight: { value: 1 },
        uFrom: { value: [POOL.top, BASIN - 0.45, POOL.water] },
      },
    });
    this.mesh = new Mesh(quads(n, { iSeed: new InstancedBufferAttribute(seed, 4) }), this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 4;
    this.mesh.name = 'high-water';
  }

  update(time: number, light: number, pxPerMetre: number): void {
    const u = this.mat.uniforms;
    u.uTime!.value = time;
    u.uLight!.value = light;
    u.uPx!.value = pxPerMetre;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mat.dispose();
  }
}
