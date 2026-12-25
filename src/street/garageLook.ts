import { MeshLambertMaterial, type IUniform, type Matrix4 } from 'three';
import { LAMP } from './chunky';
import { seeThrough } from './seeThrough';

/**
 * What the garage's vehicles are drawn with. One program for all of them: the paint goes on what is white, lamps shine
 * by what they are (`LAMP`), and on those drawn in one piece the wheels roll and steer in the vertex shader, so that a
 * street full of one kind is two draw calls.
 */

/** How bright each lamp is now, by its number in `LAMP`. */
export type Glow = IUniform<number[]>;
/** Half how long and how wide it is (m): what fades when it is in the way (`seeThrough`). */
type Size = { half: number; wide: number };
export const noGlow = (): Glow => ({ value: Object.keys(LAMP).map(() => 0) });

/** How the lamps stand at `night` (0 to 1), braking or not, the blue ones going round for `call` seconds now. */
export function glowAt(
  out: number[],
  night: number,
  braking: boolean,
  call: number | null,
  soft: boolean,
): number[] {
  const dark = Math.max(0, Math.min(1, (night - 0.2) / 0.4));
  out[LAMP.none] = 0;
  out[LAMP.front] = 1.25 * dark;
  out[LAMP.back] = braking ? 1.5 : 0.7 * dark;
  out[LAMP.sign] = 0.25 + 0.75 * dark;
  out[LAMP.inside] = 0.1 + 0.9 * dark;
  out[LAMP.window] = 0.55 * dark;
  // (Seen from below, by whoever rides in it: with only the ground to light it, it was mud.)
  out[LAMP.ceiling] = 0.42 - 0.27 * dark;
  // One and then the other; softened, both of them glowing up and down.
  const beat = call === null ? 0 : soft ? 0.55 + 0.35 * Math.sin(call * 3) : (call * 3.1) % 1 < 0.5 ? 1 : 0;
  out[LAMP.blueA] = call === null ? 0 : beat * 2.2;
  out[LAMP.blueB] = call === null ? 0 : (soft ? beat : 1 - beat) * 2.2;
  return out;
}

const LIT_VERTEX = /* glsl */ `
  attribute float aLamp;
  uniform float uGlow[${Object.keys(LAMP).length}];
  varying float vGlow;
  // (A bus lit inside is seen as one warm window.)
  vec3 lit(vec3 c) {
    return int(aLamp + 0.5) == ${LAMP.window} ? mix(c, vec3(1.0, 0.74, 0.36), min(1.0, uGlow[${LAMP.window}] * 1.5)) : c;
  }`;
const LIT_FRAGMENT = /* glsl */ `totalEmissiveRadiance += vColor.rgb * vGlow;`;

/** Lamps on a vehicle in parts (one the player drives), whose colours are its own already. */
export function lampLit(m: MeshLambertMaterial, glow: Glow, body: Matrix4 | null, size?: Size): void {
  m.onBeforeCompile = (s) => {
    s.uniforms.uGlow = glow;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${LIT_VERTEX}`)
      .replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb = lit(vColor.rgb);')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = uGlow[int(aLamp + 0.5)];');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vGlow;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${LIT_FRAGMENT}`);
  };
  seeThrough(m, body, '-garage-lamps', size);
}

/** Many in one piece each: `aRun` is how far each has rolled (m), how it steers (over 50: nobody aboard), its
 * blue lights (0 or 1), braking. */
export function fleetMaterial(glow: Glow, size?: Size): MeshLambertMaterial {
  const m = new MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    s.uniforms.uGlow = glow;
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        ${LIT_VERTEX}
        attribute vec4 aTurn;
        attribute vec4 aRun;
        vec3 turned(vec3 v) {
          if (aTurn.w < 0.5) return v;
          if (aTurn.w < 2.5) {
            float a = -aRun.x / max(0.05, aTurn.y);
            float c = cos(a), s = sin(a);
            v = vec3(c * v.x - s * v.y, s * v.x + c * v.y, v.z);
            if (aTurn.w > 1.5) {
              c = cos(aRun.y); s = sin(aRun.y);
              v = vec3(c * v.x - s * v.z, v.y, s * v.x + c * v.z);
            }
          } else if (aTurn.w < 3.5) {
            float a = -aRun.x * 0.8;
            float c = cos(a), s = sin(a);
            v = vec3(v.x, c * v.y - s * v.z, s * v.y + c * v.z);
          } else if (aTurn.w > 5.5 && aRun.y > 50.0) v = vec3(0.0);
          return v;
        }`,
      )
      .replace(
        '#include <color_vertex>',
        `vColor = vec4(lit(color.rgb), 1.0);
        #ifdef USE_INSTANCING_COLOR
          if (color.x + color.y + color.z > 2.99) vColor.rgb = instanceColor.rgb;
        #endif`,
      )
      .replace(
        '#include <beginnormal_vertex>',
        '#include <beginnormal_vertex>\nobjectNormal = turned(objectNormal);',
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        if (aTurn.w > 0.5) transformed = turned(position - aTurn.xyz) + aTurn.xyz;
        int lamp = int(aLamp + 0.5);
        vGlow = uGlow[lamp];
        if (lamp == ${LAMP.blueA} || lamp == ${LAMP.blueB}) vGlow *= aRun.z;
        if (lamp == ${LAMP.back}) vGlow = max(vGlow, 1.5 * aRun.w);`,
      );
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vGlow;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${LIT_FRAGMENT}`);
  };
  return seeThrough(m, null, '-garage-fleet', size);
}

/** Their windows: seen through, a little. */
export function windowMaterial(glow: Glow, size?: Size): MeshLambertMaterial {
  const m = new MeshLambertMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.45,
    depthWrite: false,
  });
  lampLit(m, glow, null, size);
  return m;
}
