import { Color, Group, Mesh, MeshLambertMaterial, type Vector3 } from 'three';
import { solidGeometry } from './dig/bunch';
import { Soup } from './dig/soup';

/**
 * What marks the High Street and the mayor's house from high up. From the height the game opens at both are lost among
 * the roofs, and behind the first tower; a mark stands over them that is as tall in the picture wherever one looks from,
 * as the dig's flag is. From near by, where the things themselves are to be seen, there is none.
 */

/** Up to here there is none (m), and by here it has its whole size. */
const FROM = 170;
const WHOLE = 300;

/** How many times its own size a mark has that is `off` metres away; `at`: from so far it is as large as it is made. */
export function farSize(off: number, at: number): number {
  const t = Math.max(0, Math.min(1, (off - FROM) / (WHOLE - FROM)));
  return (t * t * (3 - 2 * t) * off) / at;
}

export class FarOff {
  readonly group = new Group();
  private readonly shine = { value: 0 };
  private readonly mesh: Mesh;

  /** `turns`: it is flat, and is turned to whoever looks. */
  constructor(
    shape: Soup,
    private readonly at: number,
    private readonly turns = false,
  ) {
    const mat = new MeshLambertMaterial({ vertexColors: true });
    mat.onBeforeCompile = (s) => {
      s.uniforms.uShine = this.shine;
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uShine;')
        .replace(
          '#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uShine;',
        );
    };
    mat.customProgramCacheKey = () => 'far-off';
    this.mesh = new Mesh(solidGeometry(shape), mat);
    this.mesh.name = 'far-off';
    this.group.add(this.mesh);
    this.group.visible = false;
  }

  /** `night`: 0 by day; then it shines by itself. */
  update(eye: Vector3, time: number, night: number, still: boolean): void {
    const { group, mesh } = this;
    const { x, y, z } = group.position;
    const size = farSize(Math.hypot(eye.x - x, eye.y - y, eye.z - z), this.at);
    group.visible = size > 0.01;
    if (!group.visible) return;
    group.scale.setScalar(size);
    this.shine.value = 0.16 + 0.75 * night;
    if (this.turns) group.rotation.y = Math.atan2(x - eye.x, z - eye.z);
    mesh.rotation.z = still ? 0 : Math.sin(time * 0.7) * 0.05;
    mesh.rotation.x = still || this.turns ? 0 : Math.sin(time * 0.53 + 1) * 0.04;
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    (this.mesh.material as MeshLambertMaterial).dispose();
  }
}

const C = (hex: string) => new Color(hex);

/** Five balloons on their strings, for a street where every day is Saturday. */
export function balloons(): Soup {
  const s = new Soup();
  const all: [number, number, number, number, string][] = [
    [-1.25, 6.1, 0.35, 1, '#e0483e'],
    [1.2, 6.3, -0.3, 1, '#2f7fd6'],
    [0, 7.7, 0.1, 1.12, '#f2b430'],
    [-0.35, 5.2, -1.05, 0.85, '#3aa35c'],
    [0.5, 5, 1.05, 0.85, '#8e5bb5'],
  ];
  for (const [x, y, z, r, c] of all) {
    s.egg([x, y, z], [r, r * 1.2, r], C(c), 9, 6);
    s.pipe([0, 0, 0], [x, y - r * 1.15, z], 0.05, C('#fff6e4'), 3);
  }
  return s;
}

/** The mayor's own flag: the green of the roof, with two tails and a gold button, on a pole with a knob. */
export function mayorsFlag(): Soup {
  const s = new Soup();
  s.pipe([0, 0, 0], [0, 5.4, 0], 0.1, C('#fff6e4'), 5);
  s.egg([0, 5.55, 0], [0.24, 0.24, 0.24], C('#f2c23e'), 7, 5);
  const [green, gold] = [C('#12a08c'), C('#ffcf40')];
  const [x0, x1, x2] = [0.1, 2.5, 3.9];
  const [foot, middle, top] = [2.7, 4, 5.3];
  // (Both sides of it: it is turned to whoever looks, but from high up one may see its back.)
  for (const side of [-1, 1] as const) {
    const n = [0, 0, side] as const;
    for (const [y0, y1, end0, end1] of [
      [foot, middle, x2, x1],
      [middle, top, x1, x2],
    ] as const) {
      const p: [P, P, P, P] = [[x0, y0, 0], [x0, y1, 0], [end1, y1, 0], [end0, y0, 0]]; // prettier-ignore
      s.patch(side > 0 ? [p[3], p[2], p[1], p[0]] : p, [n, n, n, n], [green, green, green, green]);
    }
  }
  s.egg([1.35, middle, 0], [0.75, 0.75, 0.06], gold, 10, 6);
  return s;
}
type P = readonly [number, number, number];
