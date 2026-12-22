import { Color, Mesh, PlaneGeometry, ShaderMaterial, UniformsLib, UniformsUtils, Vector3 } from 'three';
import { MAP_SIZE, SCENERY_MARGIN, WATER_LEVEL } from '../data/world';
import { PAL } from './palette';
import type { LandLook } from './landLook';
import type { TerrainUniforms } from './terrain';
import { LIMIT_COLOUR, LIMIT_GLSL } from './cityLimit';
import { sunThrough } from './lighting';

/** When the lake is drawn among what is see-through (three.js `renderOrder`). */
export const WATER_ORDER = 5;

/** One large animated water plane at the water level; the riverbed shows through at the shallows. */
export class WaterRenderer {
  readonly mesh: Mesh;
  readonly material: ShaderMaterial;

  /** `limit`: the terrain's own uniforms for the city limit, shared so the line is drawn over water too. */
  constructor(limit: Pick<TerrainUniforms, 'uMapSize' | 'uLimitPx' | 'uLimitAlpha'>) {
    const size = MAP_SIZE + SCENERY_MARGIN * 2 + 2000;
    const geo = new PlaneGeometry(size, size, 1, 1);
    geo.rotateX(-Math.PI / 2);
    geo.translate(MAP_SIZE / 2, WATER_LEVEL, MAP_SIZE / 2);
    const uniforms = UniformsUtils.merge([
      UniformsLib.fog,
      {
        uTime: { value: 0 },
        uShallow: { value: PAL.water.clone() },
        uDeep: { value: PAL.waterDeep.clone() },
        uSky: { value: new Color('#bfe0f5') },
        uSunDir: { value: new Vector3(0.3, 0.8, 0.2).normalize() },
        uSunColor: { value: new Color('#fff4dc') },
        uLight: { value: 1 },
        uPixelM: { value: 0.001 },
        uClear: { value: 0.72 },
      },
    ]);
    // (After the merge, which clones: these stay the terrain's own objects.)
    Object.assign(uniforms, {
      uMapSize: limit.uMapSize,
      uLimitPx: limit.uLimitPx,
      uLimitAlpha: limit.uLimitAlpha,
    });
    this.material = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: true,
      uniforms,
      vertexShader: /* glsl */ `
        #include <fog_pars_vertex>
        varying vec3 vWorld;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorld = wp.xyz;
          vec4 mvPosition = viewMatrix * wp;
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: /* glsl */ `
        #include <common>
        #include <fog_pars_fragment>
        uniform float uTime;
        uniform vec3 uShallow;
        uniform vec3 uDeep;
        uniform vec3 uSky;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform float uLight;
        uniform float uPixelM;
        uniform float uClear;
        uniform float uMapSize;
        uniform float uLimitPx;
        uniform float uLimitAlpha;
        varying vec3 vWorld;
        ${LIMIT_GLSL}
        float wHash(vec2 q) { return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }
        // The slope of a small random ripple about a metre and a half across.
        vec2 ripple(vec2 q) {
          vec2 i = floor(q), f = fract(q);
          vec2 u = f * f * (3.0 - 2.0 * f), du = 6.0 * f * (1.0 - f);
          float a = wHash(i), b = wHash(i + vec2(1.0, 0.0)), c = wHash(i + vec2(0.0, 1.0)), d = wHash(i + vec2(1.0, 1.0));
          return du * vec2(mix(b - a, d - c, u.y), mix(c - a, d - b, u.x));
        }
        void main() {
          vec2 p = vWorld.xz;
          float t = uTime;
          // Analytic ripples: sum of travelling waves; derivatives give the normal. The Phone preset
          // (M49) keeps the two long swells.
          float dx = 0.0, dz = 0.0;
          dx += 0.050 * cos(p.x * 0.050 + t * 0.9) ;
          dz += 0.040 * cos(p.y * 0.063 - t * 0.7);
          #ifndef WATER_SIMPLE
          dx += 0.030 * cos((p.x + p.y) * 0.110 + t * 1.4);
          dz += 0.030 * cos((p.x + p.y) * 0.110 + t * 1.4);
          dx += 0.020 * cos((p.x * 0.8 - p.y) * 0.21 - t * 1.9) * 0.8;
          dz -= 0.020 * cos((p.x * 0.8 - p.y) * 0.21 - t * 1.9);
          #endif
          vec3 n = normalize(vec3(-dx, 1.0, -dz));
          vec3 v = normalize(cameraPosition - vWorld);
          float fres = pow(1.0 - max(dot(n, v), 0.0), 3.0);
          vec3 base = mix(uShallow, uDeep, 0.35 + 0.25 * sin(p.x * 0.004 + p.y * 0.003));
          vec3 col = mix(base, uSky, fres * 0.55) * uLight;
          // At night the water takes the night sky's colour (it lit itself teal, the brightest
          // thing in a dark whole-city view: walk-through after M28).
          col = mix(col, uSky * 0.5, (1.0 - uLight) * 0.75);
          // The sun on the water: a soft sheen round where it would be seen, and glitter on it, the
          // small ripples that happen to face the right way (it was one flat white slab).
          float toSun = max(dot(reflect(-uSunDir, n), v), 0.0);
          float sheen = pow(toSun, 40.0) * 0.16;
          #ifndef WATER_SIMPLE
          if (sheen > 0.002) {
            // Ripples smaller than a couple of pixels would only flicker: from far off, bigger ones.
            float cell = max(1.6, uPixelM * length(cameraPosition - vWorld) * 3.0);
            vec2 q = p / cell;
            vec2 s = ripple(q + vec2(t * 0.55, t * 0.3)) + ripple(q * 1.7 + vec2(-t * 0.4, t * 0.62) + 31.0);
            vec3 m = normalize(vec3(-dx - s.x * 0.11, 1.0, -dz - s.y * 0.11));
            sheen += pow(max(dot(reflect(-uSunDir, m), v), 0.0), 420.0) * 0.5;
          }
          #endif
          col += uSunColor * min(sheen, 0.55) * uLight;
          float alpha = uClear + fres * (0.97 - uClear);
          // The city limit where it crosses water (P21): the plane would hide the ground's own line.
          float limit = cityLimit(p, uMapSize, uLimitPx) * uLimitAlpha;
          col = mix(col, ${LIMIT_COLOUR} * (0.2 + 0.8 * uLight), limit);
          alpha = max(alpha, limit);
          gl_FragColor = vec4(col, alpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`,
    });
    this.mesh = new Mesh(geo, this.material);
    this.mesh.renderOrder = WATER_ORDER;
    this.mesh.name = 'water';
  }

  /** The land's own water (City Life): a warm sea is clear and turquoise, a desert's river green. */
  setLand(w: LandLook['water']): void {
    const u = this.material.uniforms;
    u.uShallow!.value.copy(w.shallow);
    u.uDeep!.value.copy(w.deep);
    u.uClear!.value = w.alpha;
  }

  update(time: number): void {
    this.material.uniforms.uTime!.value = time;
  }

  /**
   * The light on the water: the sky it mirrors, the sun (none of it through cloud: a storm's lake shone
   * as at noon) and `pxPerMetre`, how big a metre a metre off is on screen, for the glitter's size.
   */
  setLight(
    l: { horizon: Color; sunDir: Vector3; sunColor: Color; light: number },
    overcast: number,
    pxPerMetre: number,
  ): void {
    const u = this.material.uniforms;
    u.uSky!.value.copy(l.horizon);
    u.uSunDir!.value.copy(l.sunDir);
    u.uSunColor!.value.copy(l.sunColor).multiplyScalar(sunThrough(overcast));
    u.uLight!.value = l.light;
    u.uPixelM!.value = 1 / Math.max(1, pxPerMetre);
  }

  /** The Phone preset's water (M49): the two long swells only. */
  get simple(): boolean {
    return 'WATER_SIMPLE' in this.material.defines;
  }
  set simple(on: boolean) {
    if (on === this.simple) return;
    if (on) this.material.defines.WATER_SIMPLE = '';
    else delete this.material.defines.WATER_SIMPLE;
    this.material.needsUpdate = true;
  }
}
