import { Vector2, Vector3, type Matrix4, type MeshLambertMaterial } from 'three';

/**
 * A vehicle that draws up between the camera and the player fades away, in dots, as long as it stands there: the
 * camera needn't jump about for it, nobody loses sight of themselves, and a car behind one's back is not missed.
 */
const cut = {
  /** Where the player is, and how near to them a thing must be to be left whole (m): their own car is. */
  uWho: { value: new Vector3(0, -1e4, 0) },
  uClear: { value: 1 },
  /** Does what hangs over the street fade as well (1)? Not from behind a counter, nor at the wheel. */
  uOver: { value: 0 },
};

/** Once a frame: who is looked at, and so far round them nothing fades. */
export function lookPast(x: number, y: number, z: number, clear: number, over = false): void {
  cut.uWho.value.set(x, y, z);
  cut.uClear.value = clear;
  cut.uOver.value = over ? 1 : 0;
}

/** Everything is whole again. */
export function lookPastNobody(): void {
  cut.uWho.value.y = -1e4;
  cut.uOver.value = 0;
}

const DOTS = /* glsl */ `
        float dots(vec2 p) {
          vec2 a = mod(floor(p), 2.0);
          vec2 b = mod(floor(p * 0.5), 2.0);
          float fine = a.x * 2.0 + a.y * 3.0 - a.x * a.y * 4.0;
          float coarse = b.x * 2.0 + b.y * 3.0 - b.x * b.y * 4.0;
          return (fine * 4.0 + coarse + 0.5) / 16.0;
        }`;

/** What counts as a car's (m). */
const CAR = { half: 2.25, wide: 0.75 };

/**
 * For whatever may get between the camera and the player: vehicles. `body` is where the whole vehicle stands (a wheel
 * knows only of itself), or nothing for a mesh that draws many of them. `key` tells its program from others; `size` is
 * half how long and how wide it is (m), if it is more than a car: a bus is in the way long before its middle is.
 */
export function seeThrough<M extends MeshLambertMaterial>(
  m: M,
  body: Matrix4 | null,
  key = '',
  size: { half: number; wide: number } = CAR,
): M {
  const before = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    before.call(m, s, r);
    Object.assign(s.uniforms, cut);
    if (body) s.uniforms.uBody = { value: body };
    s.uniforms.uSize = { value: new Vector2(size.half - size.wide, size.wide) };
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 uWho;
        uniform float uClear;
        uniform vec2 uSize;
        ${body ? 'uniform mat4 uBody;' : ''}
        varying float vWhole;
        float wholeOf(mat4 body) {
          vec3 at = body[3].xyz;
          if (abs(at.y - uWho.y) > 3.0) return 1.0;
          vec2 way = uWho.xz - cameraPosition.xz;
          float far = max(length(way), 0.01);
          way /= far;
          vec2 axis = normalize(body[0].xz) * uSize.x * 0.5;
          float whole = 1.0;
          for (int k = -2; k <= 2; k++) {
            vec2 q = at.xz + axis * float(k) - cameraPosition.xz;
            float along = dot(q, way);
            float off = abs(q.x * way.y - q.y * way.x) - 0.35 * clamp(along / far, 0.0, 1.0);
            float between = smoothstep(-2.0, -1.2, along) * (1.0 - smoothstep(far - uClear - 0.8, far - uClear, along));
            whole = min(whole, max(smoothstep(uSize.y, uSize.y + 0.3, off), 1.0 - between));
          }
          return whole;
        }`,
      )
      .replace(
        // (Not `begin_vertex`: the garage's wheels turn there, and nothing would be left to put this after.)
        '#include <project_vertex>',
        `#include <project_vertex>
        vWhole = wholeOf(${body ? 'uBody' : 'modelMatrix * instanceMatrix'});`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying float vWhole;
        ${DOTS}`,
      )
      .replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
        if (vWhole <= dots(gl_FragCoord.xy)) discard;`,
      );
  };
  m.customProgramCacheKey = () => `street-through${body ? '' : '-many'}${key}`;
  return m;
}

/** From so high over the player's feet to so high, so far to the side of the line to them and so far short of them (m) it fades. */
const HANGS = { from: 1.7, to: 3.4, aside: 1.2, short: 0.9 };

/**
 * For what stands along a street with a roof over it, an awning or a parasol: with the camera under one, all the upper half
 * of the picture would be cloth. Nearly as far as the player it fades there, in the same dots. (Not what is marked
 * `aWhole`: of a lamp post there was a stump left, and a light with nothing under it.)
 */
export function seeUnder<M extends MeshLambertMaterial>(m: M): M {
  // (Its key as it was: three.js takes it from the function that is about to be another.)
  const [before, key] = [m.onBeforeCompile, m.customProgramCacheKey()];
  m.onBeforeCompile = (s, r) => {
    before.call(m, s, r);
    Object.assign(s.uniforms, cut);
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute float aWhole;\nvarying vec3 vHangs;\nflat varying float vStays;',
      )
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vec4 hangs = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          hangs = instanceMatrix * hangs;
        #endif
        vHangs = (modelMatrix * hangs).xyz;
        vStays = aWhole;`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 uWho;
        uniform float uOver;
        varying vec3 vHangs;
        flat varying float vStays;
        ${DOTS}`,
      )
      .replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
        float hangsAt = vHangs.y - uWho.y;
        if (uOver > 0.5 && vStays < 0.5 && hangsAt > ${HANGS.from.toFixed(1)} && hangsAt < ${HANGS.to.toFixed(1)}) {
          vec2 way = uWho.xz - cameraPosition.xz;
          float far = max(length(way), 0.01);
          vec2 q = vHangs.xz - cameraPosition.xz;
          float past = smoothstep(far - ${HANGS.short.toFixed(1)}, far - 0.1, dot(q, way) / far);
          float aside = smoothstep(${HANGS.aside.toFixed(1)}, ${(HANGS.aside + 0.5).toFixed(1)}, abs(q.x * way.y - q.y * way.x) / far);
          if (max(past, aside) <= dots(gl_FragCoord.xy)) discard;
        }`,
      );
  };
  m.customProgramCacheKey = () => `${key}-under`;
  return m;
}
