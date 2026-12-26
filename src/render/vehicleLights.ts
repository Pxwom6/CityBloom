import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  DynamicDrawUsage,
  MeshLambertMaterial,
  Points,
  ShaderMaterial,
} from 'three';
import type { ModelData } from './assets/builder';
import { GlowPools } from './glowPools';
import type { Lamp, Lit, Rgb } from './navLights';

/** Most points of light at once: four a vehicle on the roads, and room kept for what flies and sails. */
const ON_ROADS = 4096;
const MAX = ON_ROADS + 768;

/** Down in the street: from where (`eye`) who is looked at, and so far round them (m) nothing fades. */
export interface Sight {
  eye: { x: number; z: number };
  x: number;
  y: number;
  z: number;
  clear: number;
}

/** Half how wide a car is, to that sum (m). */
const WIDE = 0.75;

const smooth = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * How much of a vehicle is drawn, 0 to 1: one between the camera and the player fades, and its lamps with it. The same
 * sum as the paint's (`street/seeThrough.ts`), or lamps would hang in the air without their car. `half`: how long it is.
 */
export function wholeIn(
  s: Sight,
  v: { x: number; y: number; z: number; heading: number },
  half: number,
): number {
  if (Math.abs(v.y - s.y) > 3) return 1;
  const far = Math.max(0.01, Math.hypot(s.x - s.eye.x, s.z - s.eye.z));
  const [wx, wz] = [(s.x - s.eye.x) / far, (s.z - s.eye.z) / far];
  const reach = Math.max(0, half - WIDE) / 2;
  let whole = 1;
  for (let k = -2; k <= 2; k++) {
    const x = v.x + Math.cos(v.heading) * reach * k - s.eye.x;
    const z = v.z + Math.sin(v.heading) * reach * k - s.eye.z;
    const along = x * wx + z * wz;
    const off = Math.abs(x * wz - z * wx) - 0.35 * Math.min(1, Math.max(0, along / far));
    const between = smooth(-2, -1.2, along) * (1 - smooth(far - s.clear - 0.8, far - s.clear, along));
    whole = Math.min(whole, Math.max(smooth(WIDE, WIDE + 0.3, off), 1 - between));
  }
  return whole;
}

/**
 * The lights of everything that moves, after dark: white in front, red behind. Cars, buses, trams,
 * trains and service vehicles all add theirs to this one list, drawn together, and the windows of
 * buses, trams, trains, planes and ships glow with it (`glowing`). What flies and sails has its lamps where
 * they are on its model (`shine`, render/navLights.ts), and they light the water under them (`pools`).
 * (Blue lights are in render/effects.ts.)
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
  /** How big each is, in lamps of a car; 0 for whatever is on the roads. */
  private big = new Float32Array(MAX);
  private glow = { value: 0 };
  /** Their light on the water and on a runway. */
  readonly pools = new GlowPools();
  /** The city's own lights, 0 to 1: put out by its mayor or by a friend's tower, a runway goes dark too. */
  town = 1;
  /** Down in the street: who is looked at from where. Null: nobody. */
  past: Sight | null = null;

  constructor() {
    const g = new BufferGeometry();
    for (const [name, a, size] of [
      ['position', this.pos, 3],
      ['color', this.col, 3],
      ['aBig', this.big, 1],
    ] as const) {
      const attr = new BufferAttribute(a, size);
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
        uniforms: { uScale: { value: 1 } },
        vertexShader: /* glsl */ `
          attribute float aBig;
          varying vec3 vCol;
          uniform float uScale;
          void main() {
            vCol = color;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            gl_Position = projectionMatrix * mv;
            // (A dot of two pixels at least on the roads; what flies and sails is alone out there, and shows on any
            // screen as it does on a phone's.)
            float big = aBig > 0.0 ? aBig : 1.0;
            float least = aBig > 0.0 ? (1.4 + 0.6 * aBig) * clamp(uScale / 470.0, 1.0, 2.2) : 2.0;
            gl_PointSize = max(least, 0.9 * big * uScale / max(1.0, -mv.z));
            // (Down in the street a car may brush by the camera: its lamps don't fill the picture.)
            vCol *= smoothstep(1.0, 3.2, -mv.z);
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
    // (No lamp, no light under it: it goes with them.)
    this.points.add(this.pools.mesh);
  }

  /** Pixels per metre at distance 1, for sizing the points. */
  setScale(pxPerMetre: number): void {
    (this.points.material as ShaderMaterial).uniforms.uScale!.value = pxPerMetre;
  }

  /** A new frame: no lights yet. `time`: seconds, for the ripples. */
  begin(time = 0): void {
    this.count = 0;
    this.pools.begin(time);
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
    const k = this.strength && this.strength * (this.past ? wholeIn(this.past, v, Math.max(nose, tail)) : 1);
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

  /** How bright lamps are at this hour, 0 to 1. */
  get lit(): number {
    return this.strength;
  }

  /** One lamp by itself: a runway's. */
  lamp(x: number, y: number, z: number, c: Rgb, size: number, k = 1): void {
    k *= this.strength;
    if (k > 0.01) this.put(x, y, z, c[0] * k, c[1] * k, c[2] * k, size, MAX);
  }

  /**
   * The lamps on something that is drawn by matrix `m` (from number `o` on), each sort as bright as `lit` has it; the
   * ones over water light it too. `turned`: it goes the way of its own −x (a ferry on its way back).
   */
  shine(lamps: readonly Lamp[], m: ArrayLike<number>, o: number, lit: Lit, turned = false): void {
    if (this.strength <= 0) return;
    const s = turned ? -1 : 1;
    for (const l of lamps) {
      const k = lit[l.for] ?? 0;
      if (k <= 0) continue;
      const [a, b, c] = [l.at[0] * s, l.at[1], l.at[2] * s];
      const x = m[o]! * a + m[o + 4]! * b + m[o + 8]! * c + m[o + 12]!;
      const y = m[o + 1]! * a + m[o + 5]! * b + m[o + 9]! * c + m[o + 13]!;
      const z = m[o + 2]! * a + m[o + 6]! * b + m[o + 10]! * c + m[o + 14]!;
      this.lamp(x, y, z, l.c, l.size, k);
      if (l.wet) this.pools.streak(x, 0, z, y, l.wet, l.c, 0.5 * k * this.strength);
    }
  }

  private put(
    x: number,
    y: number,
    z: number,
    r: number,
    g: number,
    b: number,
    big = 0,
    most = ON_ROADS,
  ): void {
    if (this.count >= most) return;
    this.big[this.count] = big;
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
    this.pools.end();
    if (this.count > 0)
      for (const name of ['position', 'color', 'aBig']) {
        const a = g.getAttribute(name) as BufferAttribute;
        a.clearUpdateRanges();
        a.addUpdateRange(0, this.count * a.itemSize);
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
