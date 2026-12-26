import {
  BufferAttribute,
  BufferGeometry,
  DataTexture,
  FloatType,
  Group,
  Matrix4,
  Mesh,
  MeshDepthMaterial,
  MeshLambertMaterial,
  Object3D,
  RGBADepthPacking,
  RGBAFormat,
  Sphere,
  Vector3,
} from 'three';
import { JOINTS, STREET_BODY, type Joint } from './body';
import { dressed, type Dressed, type Only } from './dressed';
import type { Look } from './look';
import { shaded } from './sewing';

/**
 * Somebody in what they wear, for the street and the wardrobe: one mesh and one draw call whatever they have on, its
 * limbs moved by a small table on the graphics chip (three's own skinning, each corner on one joint). It faces +x, as
 * everything in the street does.
 */

/** The parts as one shape: places, normals, colours and the joint of each corner. */
export function shapeOf(d: Dressed): BufferGeometry {
  const n = d.parts.reduce((s, p) => s + p.part.t.length / 3, 0);
  const pos = new Float32Array(n * 3);
  const nrm = new Int8Array(n * 3);
  const col = new Uint8Array(n * 3);
  const bone = new Uint8Array(n * 4);
  const hold = new Uint8Array(n * 4);
  let at = 0;
  for (const { joint, part } of d.parts) {
    const j = JOINTS.indexOf(joint);
    const [r, g, b] = shaded(part.c).map(linear) as [number, number, number];
    for (let i = 0; i < part.t.length; i += 3, at++) {
      const k = at * 3;
      // (Facing −z, turned to face +x.)
      pos[k] = -part.t[i + 2]!;
      pos[k + 1] = part.t[i + 1]!;
      pos[k + 2] = part.t[i]!;
      nrm[k] = Math.round(-part.n[i + 2]! * 127);
      nrm[k + 1] = Math.round(part.n[i + 1]! * 127);
      nrm[k + 2] = Math.round(part.n[i]! * 127);
      col[k] = r;
      col[k + 1] = g;
      col[k + 2] = b;
      bone[at * 4] = j;
      hold[at * 4] = 255;
    }
  }
  const out = new BufferGeometry();
  out.setAttribute('position', new BufferAttribute(pos, 3));
  out.setAttribute('normal', new BufferAttribute(nrm, 3, true));
  out.setAttribute('color', new BufferAttribute(col, 3, true));
  out.setAttribute('skinIndex', new BufferAttribute(bone, 4));
  out.setAttribute('skinWeight', new BufferAttribute(hold, 4, true));
  return out;
}

/** A colour's share of light, 0 to 255, from what a screen calls it (three does the same with `new Color('#…')`). */
const linear = (v: number): number => {
  const c = v / 255;
  return Math.round((c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4) * 255);
};

/** All of them share these: the colours are in the corners. */
let cloth: { colour: MeshLambertMaterial; lit: MeshLambertMaterial; depth: MeshDepthMaterial } | null = null;
/** How much of the night it is for everybody at a wheel (0 to 1). */
const dash = { value: 0 };
export const materials = () =>
  (cloth ??= {
    colour: new MeshLambertMaterial({ vertexColors: true }),
    lit: byTheDash(),
    // (Their own: the city's shared one would be changed over and back again for each of them.)
    depth: new MeshDepthMaterial({ depthPacking: RGBADepthPacking }),
  });

/** At the wheel after dark: what they wear in the little light of the dashboard, pale things less than dark ones. */
function byTheDash(): MeshLambertMaterial {
  const m = new MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    s.uniforms.uDash = dash;
    s.fragmentShader = `uniform float uDash;\n${s.fragmentShader}`.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
      vec3 worn = diffuseColor.rgb;
      totalEmissiveRadiance += worn * vec3(1.0, 0.85, 0.7) * uDash
        * mix(0.32, 0.07, smoothstep(0.15, 0.75, max(worn.r, max(worn.g, worn.b))));`,
    );
  };
  m.customProgramCacheKey = () => 'person-by-the-dash';
  return m;
}

/** A table of where each joint has gone, for the graphics chip: four spots of four numbers a joint, eight in a row. */
class Joints {
  /** (The renderer's: the frame it last asked for them in.) */
  frame = -1;
  private readonly table = new Float32Array(8 * 8 * 4);
  readonly boneTexture = new DataTexture(this.table, 8, 8, RGBAFormat, FloatType);
  /** Where each was made. None of them is turned there. */
  private readonly from: readonly number[];

  constructor(readonly joints: readonly Object3D[]) {
    this.from = joints.flatMap((j) => j.matrixWorld.elements.slice(12, 15));
    this.update();
  }

  update(): void {
    const { table, from } = this;
    this.joints.forEach((joint, n) => {
      const e = joint.matrixWorld.elements;
      const [x, y, z] = [from[n * 3]!, from[n * 3 + 1]!, from[n * 3 + 2]!];
      const at = n * 16;
      for (let i = 0; i < 12; i++) table[at + i] = e[i]!;
      for (let r = 0; r < 3; r++)
        table[at + 12 + r] = e[12 + r]! - (e[r]! * x + e[4 + r]! * y + e[8 + r]! * z);
      table[at + 15] = 1;
    });
    this.boneTexture.needsUpdate = true;
  }
}

/**
 * A mesh on joints: as much of three's own `SkinnedMesh` as its renderer asks for. (Three's would be in what everybody
 * fetches before the menu, for a street they may never go down to.)
 */
export class Jointed<J extends Pick<Joints, 'frame' | 'boneTexture' | 'update'> = Joints> extends Mesh<
  BufferGeometry,
  MeshLambertMaterial
> {
  readonly isSkinnedMesh = true;
  readonly bindMatrix = new Matrix4();
  readonly bindMatrixInverse = new Matrix4();
  constructor(
    shape: BufferGeometry,
    material: MeshLambertMaterial,
    readonly skeleton: J,
  ) {
    super(shape, material);
  }
}

/** What the person does this frame, as far as their things care. */
export interface Going {
  speed: number;
  air: boolean;
  /** At the wheel: wings folded. */
  sit?: boolean;
  /** Seconds of their own clock; 0: nothing moves by itself. */
  time: number;
}

export class Person {
  readonly group = new Group();
  /** How high they reach (m), and how high the top of their hat is. */
  readonly top: number;
  readonly crown: number;
  readonly triangles: number;
  readonly mesh: Jointed;
  /** From the joint of their neck to the top of their hat (m). */
  private readonly over: number;
  private readonly bones: Record<Joint, Object3D>;
  private readonly root = new Object3D();
  private readonly wears: Pick<Dressed, 'wings' | 'tail' | 'spins'>;
  /** Kept between frames, so that a cape follows and doesn't jump. */
  private flown = 0;
  private spun = 0;
  private last = 0;

  constructor(
    readonly look: Look,
    readonly mine: string,
    only: Only = 'all',
  ) {
    const d = dressed(look, STREET_BODY, mine, only);
    this.top = d.top;
    this.crown = d.crown;
    this.over = d.crown - d.pivots.head[1];
    this.wears = d;
    const shape = shapeOf(d);
    this.triangles = shape.attributes.position!.count / 3;
    shape.boundingSphere = new Sphere(new Vector3(0, d.top / 2, 0), Math.max(1.3, d.top / 2 + 0.5));
    this.bones = {} as Record<Joint, Object3D>;
    for (const j of JOINTS) {
      const [x, y, z] = d.pivots[j];
      const b = new Object3D();
      b.position.set(-z, y, x);
      this.bones[j] = b;
    }
    // The body carries all but the legs; the limbs' places are told from its own.
    const { body } = this.bones;
    const [bx, by, bz] = body.position.toArray();
    for (const j of JOINTS) {
      const b = this.bones[j];
      if (j === 'body' || j === 'legL' || j === 'legR') this.root.add(b);
      else if (j === 'spin') this.bones.head.add(b);
      else body.add(b);
    }
    for (const j of ['head', 'armL', 'armR', 'wingL', 'wingR', 'tail'] as const)
      this.bones[j].position.sub(new Vector3(bx, by, bz));
    this.bones.spin.position.set(0, d.pivots.spin[1] - d.pivots.head[1], 0);
    this.root.updateMatrixWorld(true);
    const { colour, depth } = materials();
    // (The joints move about the person's own feet, never the city's: numbers a city wide would make them tremble.)
    this.mesh = new Jointed(shape, colour, new Joints(JOINTS.map((j) => this.bones[j])));
    this.mesh.castShadow = true;
    this.mesh.customDepthMaterial = depth;
    this.group.add(this.mesh);
  }

  /** Turn a joint: `swing` forward, `out` to the side, `turn` about the upright. */
  joint(j: Joint, swing: number, out = 0, turn = 0): void {
    this.bones[j].rotation.set(out, turn, swing);
  }

  /** Joints that were turned are where they were turned to: call once a frame. */
  moved(go: Going): void {
    const { bones, wears } = this;
    const { time, speed, air } = go;
    const dt = Math.max(0, Math.min(0.1, time - this.last));
    this.last = time;
    const run = Math.min(1, speed / 5.6);
    const still = time ? 1 : 0;
    const to = air ? 1.25 : run;
    this.flown += (to - this.flown) * (1 - Math.exp(-dt / 0.16));
    if (wears.wings) {
      const quick = wears.wings === 'flutter' ? 3 : 1;
      const beat = air ? 17 : (2.1 + run * 6) * quick;
      const by = air ? 0.62 : wears.wings === 'flutter' ? 0.2 + run * 0.12 : 0.13 + run * 0.17;
      this.spun += dt * beat;
      const a = go.sit ? 1.32 : 0.42 - Math.sin(this.spun) * by * still;
      bones.wingL.rotation.y = -a;
      bones.wingR.rotation.y = a;
    }
    const { rotation, scale } = bones.tail;
    if (wears.tail === 'cape')
      rotation.set(
        0,
        0,
        -(this.flown * 0.95 + Math.sin(time * (3 + run * 9)) * (0.025 + this.flown * 0.07) * still),
      );
    else if (wears.tail === 'sway')
      rotation.set(0, Math.sin(time * (1.9 + run * 6)) * (0.16 + run * 0.2) * still, 0);
    else if (wears.tail === 'float')
      rotation.set(
        Math.sin(time * 0.9) * 0.09 * still,
        0,
        -this.flown * 0.42 + Math.sin(time * 1.3) * 0.05 * still,
      );
    else if (wears.tail === 'jet') {
      const flame = air ? 1.25 : 0.3 + run * 0.35;
      scale.set(1, flame * (1 + Math.sin(time * 31) * 0.16 * still), 1);
    }
    if (wears.spins) bones.spin.rotation.y = time * 2.2 + this.gone(dt * (run * 16 + (air ? 22 : 0)));
    this.root.updateMatrixWorld(true);
  }
  private turned = 0;
  private gone(by: number): number {
    return (this.turned += by);
  }

  /** In the light of a dashboard (0 to 1); 0: as everybody else. */
  glow(k: number): void {
    const { colour, lit } = materials();
    this.mesh.material = k > 0 ? lit : colour;
    if (k > 0) dash.value = k;
  }

  /** The top of their hat as they hold their head since the last `moved`, in their own metres. */
  onTop(out: Matrix4): Matrix4 {
    return out.makeTranslation(0, this.over, 0).premultiply(this.bones.head.matrixWorld);
  }

  /** … and the middle of their head: whatever is worn on it is made round that. */
  inHead(out: Matrix4): Matrix4 {
    return out.makeTranslation(0, this.bones.spin.position.y, 0).premultiply(this.bones.head.matrixWorld);
  }

  /** Lean the whole of them but their legs forward. */
  lean(by: number): void {
    this.bones.body.rotation.z = -by;
  }

  dispose(): void {
    this.group.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.skeleton.boneTexture.dispose();
  }
}
