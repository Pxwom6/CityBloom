import { Vector3, type Matrix4, type MeshLambertMaterial } from 'three';

/**
 * A vehicle that draws up between the camera and the player fades away, in dots, as long as it stands there: the
 * camera needn't jump about for it, nobody loses sight of themselves, and a car behind one's back is not missed.
 */
const cut = {
  /** Where the player is, and how near to them a thing must be to be left whole (m): their own car is. */
  uWho: { value: new Vector3(0, -1e4, 0) },
  uClear: { value: 1 },
};

/** Once a frame: who is looked at, and so far round them nothing fades. */
export function lookPast(x: number, y: number, z: number, clear: number): void {
  cut.uWho.value.set(x, y, z);
  cut.uClear.value = clear;
}

/** Everything is whole again. */
export function lookPastNobody(): void {
  cut.uWho.value.y = -1e4;
}

/**
 * For whatever may get between the camera and the player: vehicles. `body` is where the whole vehicle stands (a wheel
 * knows only of itself), or nothing for a mesh that draws many of them. `key` tells its program from others.
 */
export function seeThrough<M extends MeshLambertMaterial>(m: M, body: Matrix4 | null, key = ''): M {
  const before = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    before.call(m, s, r);
    Object.assign(s.uniforms, cut);
    if (body) s.uniforms.uBody = { value: body };
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 uWho;
        uniform float uClear;
        ${body ? 'uniform mat4 uBody;' : ''}
        varying float vWhole;
        // (u: how far along it this bit of it is. A bus fades where it is in the way.)
        float wholeOf(mat4 body, float u) {
          vec3 at = body[3].xyz;
          if (abs(at.y - uWho.y) > 3.0) return 1.0;
          vec2 way = uWho.xz - cameraPosition.xz;
          float far = max(length(way), 0.01);
          way /= far;
          vec2 axis = normalize(body[0].xz) * 1.5;
          float whole = 1.0;
          for (int k = -1; k <= 2; k++) {
            if (k == 2 && abs(u) < 2.6) break;
            vec2 q = at.xz + axis * (k == 2 ? u / 1.5 : float(k)) - cameraPosition.xz;
            float along = dot(q, way);
            float off = abs(q.x * way.y - q.y * way.x) - 0.35 * clamp(along / far, 0.0, 1.0);
            float between = smoothstep(-2.0, -1.2, along) * (1.0 - smoothstep(far - uClear - 0.8, far - uClear, along));
            whole = min(whole, max(smoothstep(0.75, 1.05, off), 1.0 - between));
          }
          return whole;
        }`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vWhole = wholeOf(${body ? 'uBody' : 'modelMatrix * instanceMatrix'}, position.x);`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        varying float vWhole;
        float dots(vec2 p) {
          vec2 a = mod(floor(p), 2.0);
          vec2 b = mod(floor(p * 0.5), 2.0);
          float fine = a.x * 2.0 + a.y * 3.0 - a.x * a.y * 4.0;
          float coarse = b.x * 2.0 + b.y * 3.0 - b.x * b.y * 4.0;
          return (fine * 4.0 + coarse + 0.5) / 16.0;
        }`,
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
