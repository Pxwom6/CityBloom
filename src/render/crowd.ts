/**
 * A crowd in one draw call (City Life, feature 3): people drawn as the ones on the pavements are, each with
 * a shirt, hair and skin of their own, and a scarf at a match. Whoever asks says where each stands; how
 * they bob, dance and jump is here.
 */
import {
  Color,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  MeshLambertMaterial,
  Vector3,
  type BufferGeometry,
} from 'three';
import { Sent } from './geom';
import { PART, PERSON_THIN, flagGeometry, personGeometry } from './festivalModels';

const SKIN = ['#e0b48f', '#c98f66', '#8d5a3a', '#f0cdb0', '#6b4229'];
const HAIR = ['#3a2a1e', '#7a5230', '#1f1c1b', '#c9a24f', '#a34a28', '#8f8f93'];
export const SHIRTS = [
  '#c94c4c',
  '#3f6fb5',
  '#e8c547',
  '#4f9a6a',
  '#e07b39',
  '#8e5bb5',
  '#f2f2ef',
  '#2b2d31',
  '#ea8fb0',
  '#59b3b8',
].map((h) => new Color(h));

const vec = (hex: string) => {
  const c = new Color(hex);
  return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`;
};
const pick = (name: string, list: string[]) =>
  `vec3 ${name}(float h) { ${list
    .slice(0, -1)
    .map((c, i) => `if (h < ${((i + 1) / list.length).toFixed(4)}) return ${vec(c)};`)
    .join(' ')} return ${vec(list[list.length - 1]!)}; }`;

/** What moves of its own accord in a crowd: the display's clock, and how the stands feel (`MatchEffects.stand`). */
export interface CrowdUniforms {
  uTime: { value: number };
  /** How far the city's supporters and the visitors' are on their feet, and where a wave round the ground has got to. */
  uMood: { value: Vector3 };
}

/**
 * One material for everybody: the people, their flags and the full stands, so that going from one to the next is
 * no change of paint for the graphics card (on a phone that is most of what a draw costs). Colours are by part
 * (`PART`): the shirt by the instance, the skin and hair by who they are, the scarf by the crowd. A flag's parts
 * are the same with `PART.waves` more, and stream in the wind; a spectator's (`PART.seat`, `PART.face`) jump, by
 * `iWho`: a throw of their own, the visitors' (1) or the city's (0), and where round the ground they sit.
 */
function crowdMaterial(): { mat: MeshLambertMaterial; uniforms: CrowdUniforms } {
  const uniforms: CrowdUniforms = { uTime: { value: 0 }, uMood: { value: new Vector3(0, 0, -9) } };
  const mat = new MeshLambertMaterial({ vertexColors: true });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
attribute float aPart;
attribute vec4 iWho; // a throw of their own, and the scarf's colour
uniform float uTime;
uniform vec3 uMood;
${pick('skinOf', SKIN)}
${pick('hairOf', HAIR)}`,
      )
      .replace(
        '#include <color_vertex>',
        `vColor = vec4(color, 1.0);
float part = mod(aPart, ${PART.waves.toFixed(1)});
if (part > 5.5) vColor.rgb *= 0.55 + 0.6 * fract(iWho.x * 5.3);
else if (part > 4.5) vColor.rgb *= instanceColor.rgb;
else if (part > 3.5) vColor.rgb *= iWho.yzw;
else if (part > 2.5) vColor.rgb *= skinOf(iWho.x);
else if (part > 1.5) vColor.rgb *= hairOf(fract(iWho.x * 7.13));
else if (part > 0.5) vColor.rgb *= instanceColor.rgb;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
if (aPart > ${(PART.waves - 0.5).toFixed(1)}) transformed.z += 0.16 * sin(uTime * 7.0 + position.x * 4.2 + iWho.x * 9.0) * position.x;
else if (aPart > ${(PART.seat - 0.5).toFixed(1)}) {
  float mood = mix(uMood.x, uMood.y, iWho.y);
  float jump = mood * abs(sin(uTime * 7.5 + iWho.x * 6.28)) * 0.75;
  float wave = uMood.z < -4.0 ? 9.0 : abs(atan(sin(iWho.z - uMood.z), cos(iWho.z - uMood.z)));
  transformed.y += max(jump, 0.95 * smoothstep(0.34, 0.0, wave));
}`,
      );
  };
  mat.customProgramCacheKey = () => 'festival-crowd';
  return { mat, uniforms };
}

/** People, or their flags: a mesh, and what is written to it afresh each frame. */
class Ranks {
  readonly mesh: InstancedMesh;
  readonly at: Sent;
  readonly shirt: Sent;
  readonly who: Sent;
  n = 0;

  constructor(
    geo: BufferGeometry,
    mat: MeshLambertMaterial,
    readonly max: number,
    name: string,
  ) {
    const who = new InstancedBufferAttribute(new Float32Array(max * 4), 4);
    for (let i = 0; i < max; i++) who.setXYZW(i, (i * 0.618034) % 1, 1, 1, 1);
    geo.setAttribute('iWho', who);
    this.mesh = new InstancedMesh(geo, mat, max);
    this.mesh.setColorAt(0, new Color(1, 1, 1));
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = true;
    this.mesh.name = name;
    this.at = new Sent(this.mesh.instanceMatrix);
    this.shirt = new Sent(this.mesh.instanceColor!);
    this.who = new Sent(who);
  }

  add(
    x: number,
    y: number,
    z: number,
    yaw: number,
    lean: number,
    size: number,
    main: Color,
    trim: Color,
  ): void {
    if (this.n >= this.max) return;
    const i = this.n++;
    this.at.place(i, x, y, z, yaw, lean, 0, size);
    this.shirt.colour(i * 3, main);
    this.who.colour(i * 4 + 1, trim);
  }

  end(): void {
    this.mesh.count = this.n;
    this.mesh.visible = this.n > 0;
    this.at.send();
    this.shirt.send();
    this.who.send();
  }
}

/** Somebody of a crowd close to the player down in the street: drawn there, as the passers-by are (`street/people.ts`). */
export interface CloseBy {
  id: number;
  x: number;
  y: number;
  z: number;
  /** As the vehicles have it: (cos, sin) of it is (x, z). */
  heading: number;
  shirt: Color;
  size: number;
  lift: number;
  /** On a chair: `y` is then where the feet of whoever stood up there would be, their hips on it. */
  sits?: boolean;
}

/** So near the player they are handed over (m), and no more of them than this on a phone, and on a computer. */
const CLOSE = 26;
const HANDED = { phone: 40, else: 120 };
/** Where the player is, while they are down there (`on`), and who has been handed over since the street last drew. */
export const closeBy = {
  on: false,
  x: 0,
  z: 0,
  /** Whoever is nearer than this (m): the nearest, where there are more than may be. */
  reach: CLOSE,
  /** How far off each of them was who might have been. */
  far: [] as number[],
  list: [] as CloseBy[],
};
let crowds = 0;

/** The street has drawn them: from here on they are handed over round (x, z). */
export function nextCloseBy(x: number, z: number, phone: boolean): void {
  const { far, list } = closeBy;
  const most = phone ? HANDED.phone : HANDED.else;
  // (By where they were a moment ago, which is as good: nobody runs.)
  const reach = far.length > most ? far.sort((a, b) => a - b)[most]! : CLOSE;
  far.length = list.length = 0;
  Object.assign(closeBy, { on: true, x, z, reach });
}

/** The crowds draw everybody themselves again. */
export function endCloseBy(): void {
  closeBy.far.length = closeBy.list.length = 0;
  Object.assign(closeBy, { on: false, reach: CLOSE });
}

export class Crowd {
  /** (Their numbers are nobody else's: not another crowd's, nor a passer-by's.) */
  private readonly first = 1e9 + 1e4 * crowds++;
  readonly group = new Group();
  private readonly crowd: Ranks;
  private readonly cloth: Ranks;
  /** What they are all painted with, and a match's full stands beside them. */
  readonly material: MeshLambertMaterial;
  readonly uniforms: CrowdUniforms;

  constructor(
    readonly max: number,
    readonly maxFlags: number,
  ) {
    const { mat, uniforms } = crowdMaterial();
    this.material = mat;
    this.uniforms = uniforms;
    this.crowd = new Ranks(personGeometry(), mat, max, 'festival-crowd');
    this.cloth = new Ranks(flagGeometry(), mat, maxFlags, 'festival-flags');
    this.group.add(this.crowd.mesh, this.cloth.mesh);
  }

  get people(): InstancedMesh {
    return this.crowd.mesh;
  }
  get count(): number {
    return this.crowd.n;
  }
  get flags(): number {
    return this.cloth.n;
  }

  begin(): void {
    this.crowd.n = 0;
    this.cloth.n = 0;
  }
  /** Seen from far off: nobody's arms are drawn. */
  thin(is: boolean): void {
    this.crowd.mesh.geometry.setDrawRange(0, is ? PERSON_THIN : Infinity);
  }

  /**
   * One more of them: standing at (x, y, z), turned `yaw` (they face +x), `up` metres off the ground in a
   * jump, `lean` radians, `size` 1 for a grown-up. `scarf`: its colour, or the shirt's own.
   */
  add(
    x: number,
    y: number,
    z: number,
    yaw: number,
    shirt: Color,
    up = 0,
    size = 1,
    lean = 0,
    scarf: Color | null = null,
  ): void {
    this.crowd.add(x, y + up, z, yaw, lean, size, shirt, scarf ?? shirt);
  }

  /** Somebody who strolls about, by a number of their own: if the player stands near by, the street draws them. */
  stroll(
    id: number,
    x: number,
    y: number,
    z: number,
    yaw: number,
    shirt: Color,
    up: number,
    /** Drawn here, and how much of a grown-up they are. */
    size: number,
    tall = size,
    /** On a chair, and the `y` the street has for them there. */
    sits?: number,
    lean = 0,
  ): void {
    const { on, list, far, reach } = closeBy;
    const off = on ? Math.hypot(x - closeBy.x, z - closeBy.z) : CLOSE;
    if (off < CLOSE && far.length < 999) far.push(off);
    if (off < reach && list.length < HANDED.else)
      list.push({
        ...{ id: this.first + id, x, y: sits ?? y, z, heading: -yaw },
        ...{ shirt, size: tall, lift: up, sits: sits !== undefined },
      });
    else this.add(x, y, z, yaw, shirt, up, size, lean);
  }

  /** A flag held up by whoever stands there. */
  flag(x: number, y: number, z: number, yaw: number, main: Color, trim: Color): void {
    this.cloth.add(x, y, z, yaw, 0, 1, main, trim);
  }

  end(time: number): void {
    this.uniforms.uTime.value = time;
    this.crowd.end();
    this.cloth.end();
  }
}
