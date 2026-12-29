import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  Quaternion,
  Vector3,
} from 'three';
import type { ModelData } from '../render/assets/builder';
import { SEASON_GLSL, type WeatherLook, type WeatherUniforms } from '../render/weather';
import { inPark } from '../sim/park/plan';
import type { CityPlace } from './cityPlace';

/** How far round the player there are tufts (m), from where they shrink away, and after how many metres it is done anew. */
const REACH = 19;
const FADE = 12;
const STIR = 2;
const MOST = { tufts: 420, blooms: 130 };
/** Tufts to a square metre of lawn, the most a design gets, and metres between them out on the open ground. */
const THICK = 0.5;
const DESIGN = 200;
const OPEN = 1.6;
/** The share of them that is a flower (or, in autumn, a leaf come down). */
const BLOOM = 0.26;
const LAWN = new Color('#8fc062');
const FLOWERS = ['#ffffff', '#ffd84d', '#ff8fb3', '#ff6b57', '#b48be8'].map((c) => new Color(c));
const LEAVES = ['#d98a2b', '#c65a2e', '#e2b13c'].map((c) => new Color(c));

const hash = (a: number, b: number) => {
  const h = Math.imul(a ^ Math.imul(b, 0x27d4eb2d), 0x165667b1);
  return ((h ^ (h >>> 15)) >>> 0) / 2 ** 32;
};

/** Where tufts grow on a design's own lawns (x, y, z in its metres and a share each) and how green it is there. */
interface Grown {
  spots: Float32Array;
  colours: Color[];
}
const grown = new WeakMap<ModelData, Grown>();
export function lawnSpots(m: ModelData): Grown {
  const had = grown.get(m);
  if (had) return had;
  const out: number[] = [];
  const { pos, nrm, emi, col } = m;
  const colours: Color[] = [];
  let owed = 0.5;
  for (let t = 0; t * 9 + 8 < pos.length && out.length < DESIGN * 4; t++) {
    // (-1 in the light a corner gives off says lawn: `ModelData`.)
    const tag = emi[t * 3]!;
    if (tag > -0.5 || tag < -1.5 || nrm[t * 9 + 1]! < 0.9) continue;
    const i = t * 9;
    const ux = pos[i + 3]! - pos[i]!;
    const uz = pos[i + 5]! - pos[i + 2]!;
    const vx = pos[i + 6]! - pos[i]!;
    const vz = pos[i + 8]! - pos[i + 2]!;
    owed += (Math.abs(ux * vz - vx * uz) / 2) * THICK;
    for (let k = 0; owed >= 1 && out.length < DESIGN * 4; owed--, k++) {
      let a = hash(t * 31 + k, 7);
      let b = hash(t * 17 + k, 11);
      if (a + b > 1) [a, b] = [1 - a, 1 - b];
      out.push(
        pos[i]! + ux * a + vx * b,
        pos[i + 1]! + (pos[i + 4]! - pos[i + 1]!) * a + (pos[i + 7]! - pos[i + 1]!) * b,
        pos[i + 2]! + uz * a + vz * b,
        hash(t + k * 101, 23),
      );
      colours.push(new Color(col[i]!, col[i + 1]!, col[i + 2]!));
    }
  }
  const made = { spots: Float32Array.from(out), colours };
  grown.set(m, made);
  return made;
}

/** Grass blades that stand in the lawn's own light: their normals point up, as its does. */
function shape(tris: number[], shades: number[]): BufferGeometry {
  const g = new BufferGeometry();
  const n = tris.length / 3;
  const up = new Float32Array(tris.length);
  const col = new Float32Array(tris.length);
  for (let i = 0; i < n; i++) {
    up[i * 3 + 1] = 1;
    col.fill(shades[i]!, i * 3, i * 3 + 3);
  }
  g.setAttribute('position', new BufferAttribute(Float32Array.from(tris), 3));
  g.setAttribute('normal', new BufferAttribute(up, 3));
  g.setAttribute('color', new BufferAttribute(col, 3));
  return g;
}

function tuft(): BufferGeometry {
  const tris: number[] = [];
  const shades: number[] = [];
  // Fat blades, as a toy's: a clump of them, the outer ones leaning.
  const n = 8;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + (k % 2) * 0.5;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const inner = k % 2;
    const tall = (inner ? 0.2 : 0.13) + 0.07 * hash(k, 3);
    const lean = (inner ? 0.04 : 0.12) + 0.05 * hash(k, 5);
    tris.push(c * 0.04 - s * 0.045, 0, s * 0.04 + c * 0.045);
    tris.push(c * 0.04 + s * 0.045, 0, s * 0.04 - c * 0.045);
    tris.push(c * (0.04 + lean), tall, s * (0.04 + lean));
    shades.push(0.96, 0.96, 1.42);
  }
  return shape(tris, shades);
}

/** Five petals held up to the sky (its stem is lost in the grass). */
function bloom(): BufferGeometry {
  const tris: number[] = [];
  const shades: number[] = [];
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2;
    const at = (r: number, d: number, y: number) => [Math.cos(a + d) * r, y, Math.sin(a + d) * r];
    tris.push(0, 0.2, 0, ...at(0.115, 0.6, 0.25), ...at(0.115, -0.6, 0.25));
    shades.push(0.7, 1, 1);
  }
  return shape(tris, shades);
}

/**
 * Tufts and flowers in the grass at the player's feet, on lawns and open ground alike: enough that a lawn is no flat
 * sheet of green from down here, few enough that nobody's phone notices. Drawing only; nobody bumps into them.
 */
export class Lawn {
  readonly mesh: InstancedMesh;
  readonly blooms: InstancedMesh;
  private readonly at = { x: Infinity, z: Infinity, seen: null as unknown };
  private readonly m = new Matrix4();
  private readonly q = new Quaternion();
  private readonly p = new Vector3();
  private readonly s = new Vector3();

  constructor(weather: WeatherUniforms) {
    const grass = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
    grass.onBeforeCompile = (sh) => {
      sh.uniforms.uSeason = weather.uSeason;
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>\nuniform vec4 uSeason;\n${SEASON_GLSL}`)
        .replace(
          '#include <color_fragment>',
          '#include <color_fragment>\ndiffuseColor.rgb = seasonGrass(diffuseColor.rgb);',
        );
    };
    grass.customProgramCacheKey = () => 'street-lawn';
    this.mesh = new InstancedMesh(tuft(), grass, MOST.tufts);
    this.blooms = new InstancedMesh(
      bloom(),
      new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }),
      MOST.blooms,
    );
    for (const mesh of [this.mesh, this.blooms]) {
      mesh.frustumCulled = false;
      mesh.count = 0;
      mesh.receiveShadow = true;
      mesh.name = 'street-lawn';
    }
    this.mesh.setColorAt(0, LAWN);
    this.blooms.setColorAt(0, FLOWERS[0]!);
  }

  update(
    place: CityPlace,
    x: number,
    z: number,
    look: WeatherLook,
    onRoad: (x: number, z: number) => boolean,
  ): void {
    const { at } = this;
    if (Math.abs(x - at.x) < STIR && Math.abs(z - at.z) < STIR && at.seen === place.buildings) return;
    at.x = x;
    at.z = z;
    at.seen = place.buildings;
    let n = 0;
    let f = 0;
    const [, , autumn, winter] = look.season;
    const bare = look.snow > 0.3;
    const wear = autumn > 0.45 ? LEAVES : FLOWERS;
    const put = (px: number, y: number, pz: number, roll: number, green: Color) => {
      const away = Math.hypot(px - x, pz - z);
      if (away > REACH || bare) return;
      const size = Math.min(1, (REACH - away) / (REACH - FADE)) * (0.7 + 0.75 * roll);
      this.q.setFromAxisAngle(UP, roll * 40);
      this.m.compose(this.p.set(px, y, pz), this.q, this.s.setScalar(size));
      const kind = (roll * 13) % 1;
      if (kind < BLOOM && winter < 0.5) {
        if (f >= MOST.blooms) return;
        this.blooms.setMatrixAt(f, this.m);
        this.blooms.setColorAt(f++, wear[Math.floor(kind * 97) % wear.length]!);
      } else if (n < MOST.tufts) {
        this.mesh.setMatrixAt(n, this.m);
        this.mesh.setColorAt(n++, green);
      }
    };
    for (const b of place.buildings) {
      const { standing } = b;
      if (!standing.reaches(x, z, REACH)) continue;
      const { spots, colours } = lawnSpots(b.model);
      for (let i = 0; i < spots.length; i += 4) {
        const [u, y, v] = [spots[i]!, spots[i + 1]!, spots[i + 2]!];
        const o = standing.out(u, v);
        if (Math.abs(o.x - x) > REACH || Math.abs(o.z - z) > REACH) continue;
        // (Not through a step, a path or a doorstep laid on the grass.)
        if (standing.solid.floor(u, v, y + 1.8) > y + 0.02) continue;
        put(o.x, standing.at.y + y, o.z, spots[i + 3]!, colours[i / 4]!);
      }
    }
    const { world } = place.city;
    // (Sand, out on the desert's open ground.)
    if (world.gen.params.land?.kind === 'desert') return this.done(n, f);
    const [i0, j0] = [Math.ceil((x - REACH) / OPEN), Math.ceil((z - REACH) / OPEN)];
    for (let i = i0; i * OPEN < x + REACH; i++)
      for (let j = j0; j * OPEN < z + REACH; j++) {
        const roll = hash(i, j);
        const px = (i + hash(i, j + 9001) * 0.9) * OPEN;
        const pz = (j + hash(i + 9001, j) * 0.9) * OPEN;
        if ((px - x) ** 2 + (pz - z) ** 2 > REACH * REACH) continue;
        const y = world.ground.h(px, pz);
        if (
          y < GREEN ||
          onRoad(px, pz) ||
          world.ground.bare?.(px, pz) ||
          world.buildingAt(px, pz) ||
          world.civicAt(px, pz) !== null
        )
          continue;
        // (Nor through the theme park's paths, or a stall's floor.)
        if (inPark(world.park, px, pz) && (place.floor(px, pz, y + 1.8) ?? y) > y + 0.02) continue;
        put(px, y, pz, roll, LAWN);
      }
    this.done(n, f);
  }

  private done(n: number, f: number): void {
    this.mesh.count = n;
    this.blooms.count = f;
    this.mesh.instanceMatrix.needsUpdate = this.blooms.instanceMatrix.needsUpdate = true;
    this.mesh.instanceColor!.needsUpdate = this.blooms.instanceColor!.needsUpdate = true;
  }

  dispose(): void {
    for (const mesh of [this.mesh, this.blooms]) {
      mesh.geometry.dispose();
      (mesh.material as MeshLambertMaterial).dispose();
      mesh.dispose();
    }
  }
}

const UP = new Vector3(0, 1, 0);
/** Lower than this is beach (m). */
const GREEN = 2.2;
