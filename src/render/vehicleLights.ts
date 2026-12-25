import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  DynamicDrawUsage,
  MeshLambertMaterial,
  Points,
  ShaderMaterial,
  Vector4,
} from 'three';
import type { ModelData } from './assets/builder';

/** Most points of light at once: four a vehicle. */
const MAX = 4096;

/**
 * The lights of everything that moves, after dark: white in front, red behind. Cars, buses, trams,
 * trains and service vehicles all add theirs to this one list, drawn together, and the windows of
 * buses, trams and trains glow with it (`glowing`). (Blue lights are in render/effects.ts.)
 */
export class VehicleLights {
  readonly points: Points;
  /** How dark it is, 0 to 1. */
  night = 0;
  /** Points lit this frame. */
  count = 0;
  private strength = 0;
  private pos = new Float32Array(MAX * 3);
  private col = new Float32Array(MAX * 3);
  private glow = { value: 0 };
  /**
   * Down in the street: who is looked at, and so far from them (m) a lamp counts as before them. Whatever stands between
   * them and the camera fades (`street/seeThrough.ts`), and its lamps with it.
   */
  readonly past = { value: new Vector4(0, -1e4, 0, 1) };

  constructor() {
    const g = new BufferGeometry();
    for (const [name, a] of [
      ['position', this.pos],
      ['color', this.col],
    ] as const) {
      const attr = new BufferAttribute(a, 3);
      attr.setUsage(DynamicDrawUsage);
      g.setAttribute(name, attr);
    }
    g.setDrawRange(0, 0);
    this.points = new Points(
      g,
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        vertexColors: true,
        uniforms: { uScale: { value: 1 }, uPast: this.past },
        vertexShader: /* glsl */ `
          varying vec3 vCol;
          uniform float uScale;
          uniform vec4 uPast;
          void main() {
            vCol = color;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            gl_Position = projectionMatrix * mv;
            gl_PointSize = max(2.0, 0.9 * uScale / max(1.0, -mv.z));
            // (Down in the street a car may brush by the camera: its lamps don't fill the picture.)
            vCol *= smoothstep(1.0, 3.2, -mv.z);
            if (abs(position.y - uPast.y) < 3.0) {
              vec2 way = uPast.xz - cameraPosition.xz;
              float far = max(length(way), 0.01);
              way /= far;
              vec2 q = position.xz - cameraPosition.xz;
              float along = dot(q, way);
              float off = abs(q.x * way.y - q.y * way.x);
              vCol *= max(smoothstep(1.0, 1.4, off), smoothstep(far - uPast.w - 0.4, far - uPast.w, along));
            }
          }`,
        fragmentShader: /* glsl */ `
          varying vec3 vCol;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            if (d > 0.5) discard;
            float a = smoothstep(0.5, 0.0, d);
            gl_FragColor = vec4(vCol * a * 1.5, a);
          }`,
      }),
    );
    this.points.frustumCulled = false;
    this.points.renderOrder = 9;
    this.points.name = 'vehicle-lights';
  }

  /** Pixels per metre at distance 1, for sizing the points. */
  setScale(pxPerMetre: number): void {
    (this.points.material as ShaderMaterial).uniforms.uScale!.value = pxPerMetre;
  }

  /** A new frame: no lights yet. */
  begin(): void {
    this.count = 0;
    this.strength = this.night > 0.25 ? Math.min(1, (this.night - 0.25) / 0.4) : 0;
    this.glow.value = this.strength;
  }

  /**
   * A vehicle's lamps: `nose` and `tail` metres ahead of and behind its middle (0 for an end without
   * any: a carriage in the middle of a train), `side` out from its middle line and `up` from the road.
   */
  add(
    v: { x: number; y: number; z: number; heading: number; pitch: number },
    nose: number,
    tail: number,
    side: number,
    up: number,
  ): void {
    const k = this.strength;
    if (k <= 0) return;
    const flat = Math.cos(v.pitch);
    const hx = Math.cos(v.heading);
    const hz = Math.sin(v.heading);
    const rise = Math.sin(v.pitch);
    for (let end = 0; end < 2; end++) {
      const f = end ? -tail : nose;
      if (!f) continue;
      for (let s = -1; s <= 1; s += 2) {
        const x = v.x + hx * flat * f - hz * s * side;
        const z = v.z + hz * flat * f + hx * s * side;
        if (end) this.put(x, v.y + up + rise * f, z, 0.9 * k, 0.08 * k, 0.05 * k);
        else this.put(x, v.y + up + rise * f, z, k, 0.92 * k, 0.7 * k);
      }
    }
  }

  private put(x: number, y: number, z: number, r: number, g: number, b: number): void {
    if (this.count >= MAX) return;
    const i = this.count++ * 3;
    this.pos[i] = x;
    this.pos[i + 1] = y;
    this.pos[i + 2] = z;
    this.col[i] = r;
    this.col[i + 1] = g;
    this.col[i + 2] = b;
  }

  /** All added: only those in use are sent to the GPU. */
  end(): void {
    const g = this.points.geometry;
    if (this.count > 0)
      for (const name of ['position', 'color']) {
        const a = g.getAttribute(name) as BufferAttribute;
        a.clearUpdateRanges();
        a.addUpdateRange(0, this.count * 3);
        a.needsUpdate = true;
      }
    g.setDrawRange(0, this.count);
    this.points.visible = this.count > 0;
  }

  /** A material whose window panes (`panes`) light up from inside after dark. */
  readonly glowing: MeshLambertMaterial = (() => {
    const mat = new MeshLambertMaterial({ vertexColors: true });
    mat.onBeforeCompile = (sh) => {
      sh.uniforms.uGlow = this.glow;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aPane;\nvarying float vPane;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPane = aPane;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vPane;\nuniform float uGlow;')
        .replace(
          '#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vPane * uGlow * vec3(1.0, 0.84, 0.52) * 0.7;',
        );
    };
    mat.customProgramCacheKey = () => 'vehicle-panes';
    return mat;
  })();
}

/** A vehicle's mesh, its window panes marked to glow after dark (`VehicleLights.glowing`). */
export function vehicleGeometry(body: ModelData, panes?: ModelData): BufferGeometry {
  const parts = panes ? [body, panes] : [body];
  const g = new BufferGeometry();
  for (const [name, key] of [
    ['position', 'pos'],
    ['normal', 'nrm'],
    ['color', 'col'],
  ] as const) {
    const all = new Float32Array(parts.reduce((n, p) => n + p[key].length, 0));
    let at = 0;
    for (const p of parts) {
      all.set(p[key], at);
      at += p[key].length;
    }
    g.setAttribute(name, new BufferAttribute(all, 3));
  }
  const pane = new Float32Array(g.getAttribute('position').count);
  pane.fill(1, body.pos.length / 3);
  g.setAttribute('aPane', new BufferAttribute(pane, 1));
  return g;
}
