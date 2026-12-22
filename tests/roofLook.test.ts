import { describe, expect, it } from 'vitest';
import { Vector2, Vector4 } from 'three';
import { makeMaterial, type BuildingUniforms } from '../src/render/buildings';
import type { TerrainUniforms } from '../src/render/terrain';

/** The sticker book's roof tints (City Life) are for homes and businesses, and only once one is worn. */
describe('roofs', () => {
  const uniforms = {
    uLod: { value: new Vector4() },
    uPx: { value: new Vector2() },
  } as unknown as BuildingUniforms;
  const shaderOf = (roofs: boolean) => {
    const mat = makeMaterial(uniforms, {} as TerrainUniforms, false, null, 0, roofs);
    const shader = {
      uniforms: {} as Record<string, { value: Vector4 }>,
      vertexShader: '',
      fragmentShader: '',
    };
    mat.onBeforeCompile(shader as never, null as never);
    return shader;
  };

  it('keep their own colours with no look worn, the city’s own buildings always', () => {
    for (const roofs of [false, true])
      expect(shaderOf(roofs).uniforms.uRoof!.value.w, roofs ? 'homes' : 'city buildings').toBe(0);
  });
});
