import { Vector3, type Camera, type MeshLambertMaterial } from 'three';

/**
 * A vehicle that draws up between the camera and the player is seen through, in dots, just where they stand: the
 * camera needn't jump about for it, and nobody loses sight of themselves.
 */
const cut = {
  /** The player as the camera sees them (m), and how near to them a thing must be to be left whole. */
  uWho: { value: new Vector3(0, 0, -1e3) },
  uWhole: { value: 1 },
  /** 1: as said. 0: everything is whole. */
  uCut: { value: 0 },
};

/** Once a frame: who is looked at (their middle), and so far round them nothing is cut (their own car). */
export function lookPast(camera: Camera, x: number, y: number, z: number, whole: number): void {
  cut.uWho.value.set(x, y, z).applyMatrix4(camera.matrixWorldInverse);
  cut.uWhole.value = whole;
  cut.uCut.value = 1;
}

/** Everything is whole again. */
export function lookPastNobody(): void {
  cut.uCut.value = 0;
}

/** For whatever may get between the camera and the player: vehicles. (`key` tells its program from others.) */
export function seeThrough<M extends MeshLambertMaterial>(m: M, key = ''): M {
  const before = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    before.call(m, s, r);
    Object.assign(s.uniforms, cut);
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 uWho;
        uniform float uWhole;
        uniform float uCut;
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
        if (uCut > 0.0) {
          vec3 at = -vViewPosition;
          float far = length(uWho);
          float along = dot(at, uWho) / far;
          if (along < far - uWhole) {
            float off = length(at - uWho * (along / far)) * far / max(along, 0.05);
            float whole = smoothstep(1.0, 1.9, off) * smoothstep(0.4, 1.2, length(at));
            if (whole <= dots(gl_FragCoord.xy)) discard;
          }
        }`,
      );
  };
  m.customProgramCacheKey = () => `street-through${key}`;
  return m;
}
