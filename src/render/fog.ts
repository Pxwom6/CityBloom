/**
 * How far the frame's fog reaches (m), kept pure so tests can pin it. In clear weather it only softens
 * the far country and grows with the camera's height; fog, rain and snow (`fog`, 0 to 1) close the
 * view in, and heat (`haze`) hazes the distance. `scale` is the draw distance setting's.
 */
export function fogRange(
  distance: number,
  scale: number,
  fog: number,
  haze: number,
): { near: number; far: number } {
  const near = Math.max(900, distance * 1.1) * scale * (1 - 0.92 * fog) * (1 - 0.3 * haze);
  const far = Math.max(7500, distance * 3.5) * scale * (1 - 0.8 * fog) * (1 - 0.35 * haze);
  // Whatever the weather, the ground the camera looks at is never more than about half gone: thick fog
  // over the whole-city view was a blank sheet.
  return { near, far: Math.max(far, distance * FOG_REACH) };
}

/** The fog's far end is at least this many camera distances away. */
const FOG_REACH = 1.9;

/** How much of something `depth` metres off the fog hides, 0 to 1 (three.js's own curve). */
export function fogShare(depth: number, range: { near: number; far: number }): number {
  const k = Math.min(1, Math.max(0, (depth - range.near) / (range.far - range.near)));
  return k * k * (3 - 2 * k);
}

/**
 * GLSL for a point sprite (smoke, flames) that takes the scene's fog as everything round it does. In the
 * vertex shader the view-space position must be called `mvPosition`; the material needs `fog: true` and
 * `UniformsLib.fog`. A light added over the picture (`FOG_FADE`) fades out in it instead of turning grey.
 */
export const FOG_VERT_PARS = '#include <fog_pars_vertex>';
export const FOG_VERT = '#include <fog_vertex>';
export const FOG_FRAG_PARS = '#include <fog_pars_fragment>';
export const FOG_FRAG = '#include <fog_fragment>';
export const FOG_FADE = `
#ifdef USE_FOG
  gl_FragColor *= 1.0 - smoothstep(fogNear, fogFar, vFogDepth);
#endif`;
