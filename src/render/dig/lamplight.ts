import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Mesh,
  ShaderMaterial,
  Vector3,
  type Color,
} from 'three';
import type { ModelData } from '../assets/builder';
import { RIM } from './pit';

/**
 * What the lamps of a dig throw on its walls and its floor after dark (docs/plans/the-dig.md): the same faces once more, with
 * nothing but the light on them, by how far each is from a lamp and which way it looks. In the lot's own metres. (A lamp of
 * three.js's would have every material of the city made again.)
 */

/** What stands in it takes the same light: the colour of everything that is drawn there, by how much the lamps are on. */
export function warmed(c: Color, on: number): void {
  c.setRGB(1 + 2.2 * on, 1 + 1.65 * on, 1 + 0.9 * on);
}

const MOST = 4;
/** So high they hang (m), so far they reach before half of it is gone, and how much there is of it. */
const LAMP = { high: 3.1, half: 8.5, strong: 0.34 };

const VERT = /* glsl */ `
varying vec3 vAt;
varying vec3 vWay;
void main() {
  vAt = position;
  vWay = normal;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const FRAG = /* glsl */ `
uniform vec3 uLamps[${MOST}];
uniform float uOn;
varying vec3 vAt;
varying vec3 vWay;
void main() {
  float sum = 0.0;
  for (int k = 0; k < ${MOST}; k++) {
    vec3 to = uLamps[k] - vAt;
    float d = length(to);
    float turned = max(dot(vWay, to / d), 0.0) * 0.8 + 0.2;
    sum += turned / (1.0 + (d * d) / ${(LAMP.half ** 2).toFixed(1)});
  }
  gl_FragColor = vec4(vec3(1.0, 0.68, 0.38) * min(sum, 1.4) * uOn, 1.0);
}`;

export class Lamplight {
  readonly mesh: Mesh;
  private readonly mat = new ShaderMaterial({
    ...{ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false },
    ...{ blending: AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 },
    uniforms: { uOn: { value: 0 }, uLamps: { value: Array.from({ length: MOST }, () => new Vector3(0, 1e4, 0)) } }, // prettier-ignore
  });

  constructor() {
    this.mesh = new Mesh(new BufferGeometry(), this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 3;
    this.mesh.visible = false;
    this.mesh.name = 'dig-lamplight';
  }

  /** Another hole, with its lamps (x, z each); null: none. */
  shine(m: Pick<ModelData, 'pos' | 'nrm'> | null, lamps: readonly (readonly [number, number])[]): void {
    this.mesh.geometry.dispose();
    this.mesh.geometry = new BufferGeometry();
    const [pos, nrm]: [number[], number[]] = [[], []];
    for (let t = 0; m && t < m.pos.length; t += 9) {
      // (Only what is in the hole: what stands on the lawn has the night to itself.)
      if (Math.max(m.pos[t + 1]!, m.pos[t + 4]!, m.pos[t + 7]!) > RIM + 0.01) continue;
      for (let k = t; k < t + 9; k++) {
        pos.push(m.pos[k]!);
        nrm.push(m.nrm[k]!);
      }
    }
    this.mesh.geometry.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    this.mesh.geometry.setAttribute('normal', new BufferAttribute(new Float32Array(nrm), 3));
    const at = this.mat.uniforms.uLamps!.value as Vector3[];
    at.forEach((v, k) => (lamps[k] ? v.set(lamps[k][0], LAMP.high, lamps[k][1]) : v.set(0, 1e4, 0)));
  }

  /** How much of the night it is (0 to 1). */
  update(on: number): void {
    this.mat.uniforms.uOn!.value = on * LAMP.strong;
    this.mesh.visible = on > 0.02 && !!this.mesh.geometry.getAttribute('position')?.count;
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mat.dispose();
  }
}
