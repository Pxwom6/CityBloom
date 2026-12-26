import {
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  Group,
  IcosahedronGeometry,
  Mesh,
  ShaderMaterial,
  Vector3,
  type IUniform,
} from 'three';
import { insidePlan } from './plan';
import type { Built } from './recipe';

/**
 * Dancing (docs/plans/mates-inside.md): the floor lights up in squares round whoever dances; with two of them the room
 * goes dim, a mirror ball comes down and its spots go round the walls, and with every one more there is more of it.
 * Nothing of it is anybody's to switch on: each page makes it of who is dancing, and of what time it is in the room they
 * are all in touch with (`RoomClock`), so that the squares change and the tune plays on every phone at once.
 */

/** So many dancers light the floor (a room holds eight players). */
const MOST = 8;
/** A square (m), and the gap between two. */
const TILE = { side: 0.5, gap: 0.035 };
/** How far round a dancer the floor is lit (m): alone, and for each one more. */
const REACH = { one: 0.95, more: 0.65 };
/** A beat (s): the squares change with it. */
export const BEAT = 0.5;
/** The tune is so many beats long. */
export const TUNE = 4;
/** The squares' colours go round after so many changes, and the ball turns so fast (radians a second). */
const ROUND = 64;
const SPIN = 0.35;
const TURN = Math.PI * 2;

/** (The lamps' colours, as light: linear.) */
const PALETTE = /* glsl */ `
vec3 party(float k) {
  k = floor(fract(k) * 6.0);
  if (k < 1.0) return vec3(1.0, 0.03, 0.20);
  if (k < 2.0) return vec3(1.0, 0.33, 0.01);
  if (k < 3.0) return vec3(1.0, 0.80, 0.04);
  if (k < 4.0) return vec3(0.03, 0.72, 0.18);
  if (k < 5.0) return vec3(0.02, 0.32, 1.0);
  return vec3(0.38, 0.08, 1.0);
}
float roll(float n) { return fract(sin(n * 91.7) * 43758.5453); }`;

/** In every surface's own light (`ROOM_FRAG`): the spots of the mirror ball. */
export const SPOTS = /* glsl */ `
/** The ball, and how much of a party it is (0: none); how far round it has turned. */
uniform vec4 uBall;
uniform float uSpin;
${PALETTE}
vec3 spots(vec3 at, vec3 n) {
  vec3 to = at - uBall.xyz;
  vec3 v = to / max(length(to), 0.2);
  float high = asin(clamp(v.y, -0.99, 0.99));
  float row = floor(high / 0.24);
  float many = max(5.0, floor(22.0 * cos((row + 0.5) * 0.24)));
  float along = fract((atan(v.z, v.x) + uSpin * (mod(row, 2.0) * 2.0 - 1.0)) / 6.28318 + row * 0.13) * many;
  vec2 f = vec2((fract(along) - 0.5) * 6.28318 / many * cos(high) / 0.24, fract(high / 0.24) - 0.5);
  float id = floor(along) + row * 31.0;
  float on = (1.0 - smoothstep(0.17, 0.25, length(f))) * step(0.35, roll(id));
  return party(roll(id + 5.0)) * on * (0.35 + 0.65 * max(dot(n, -v), 0.0));
}`;

const FLOOR_VERT = /* glsl */ `
attribute vec3 aTile;
varying vec3 vTile;
varying vec2 vUv;
varying vec3 vAt;
void main() {
  vTile = aTile;
  vUv = uv;
  vAt = position;
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0);
}`;
const FLOOR_FRAG = /* glsl */ `
uniform vec3 uDancers[${MOST}];
uniform float uReach;
uniform float uBeat;
uniform float uEven;
varying vec3 vTile;
varying vec2 vUv;
varying vec3 vAt;
${PALETTE}
void main() {
  float lit = 0.0;
  for (int i = 0; i < ${MOST}; i++) {
    float d = distance(vTile.xy, uDancers[i].xy);
    lit = max(lit, (1.0 - smoothstep(uReach - 0.55, uReach, d)) * uDancers[i].z);
  }
  if (lit < 0.02) discard;
  float n = floor(uBeat);
  float k = uBeat - n;
  float turn = smoothstep(0.0, 0.35, k);
  vec3 was = party(roll(vTile.z + mod(n + ${ROUND - 1}.0, ${ROUND}.0) * 3.1));
  vec3 now = party(roll(vTile.z + n * 3.1));
  vec3 c = mix(was, now, turn);
  float pulse = mix(1.18 - 0.38 * k, 1.0, uEven);
  vec2 q = abs(vUv - 0.5);
  float edge = 1.0 - smoothstep(0.38, 0.5, max(q.x, q.y));
  c = c * pulse * (0.62 + 0.38 * edge) + vec3(0.05) * edge;
  gl_FragColor = vec4(c, lit * 0.93);
  #include <colorspace_fragment>
}`;

const BALL_VERT = /* glsl */ `
varying vec3 vN;
varying vec3 vP;
void main() {
  vN = normal;
  vec4 w = modelMatrix * vec4(position, 1.0);
  vP = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const BALL_FRAG = /* glsl */ `
uniform float uSpin;
varying vec3 vN;
varying vec3 vP;
${PALETTE}
void main() {
  vec3 n = normalize(vN);
  float row = floor(asin(clamp(n.y, -0.99, 0.99)) / 0.3);
  float many = max(4.0, floor(20.0 * cos((row + 0.5) * 0.3)));
  float id = floor(fract((atan(n.z, n.x) + uSpin) / 6.28318) * many) + row * 31.0;
  vec3 eye = normalize(cameraPosition - vP);
  float bright = 0.35 + 0.65 * roll(id + 2.0) + pow(max(dot(n, normalize(eye + vec3(0.2, 0.8, 0.1))), 0.0), 12.0);
  vec3 c = mix(vec3(0.72, 0.80, 0.90), party(roll(id + 9.0)), 0.45) * bright;
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`;

/** The squares that lie on the floor of a room, whole ones only. */
export function tilesOf(room: Pick<Built, 'w' | 'd' | 'walls'>): [number, number][] {
  const { side } = TILE;
  const out: [number, number][] = [];
  const [nx, nz] = [Math.ceil(room.w / side / 2) + 1, Math.ceil(room.d / side / 2) + 1];
  for (let j = -nz; j < nz; j++)
    for (let i = -nx; i < nx; i++) {
      const [x, z] = [(i + 0.5) * side, (j + 0.5) * side];
      const h = side / 2 - TILE.gap;
      if ([-h, h].every((a) => [-h, h].every((b) => insidePlan(room.walls, x + a, z + b)))) out.push([x, z]);
    }
  return out;
}

export class Disco {
  readonly group = new Group();
  private readonly floor: Mesh<BufferGeometry, ShaderMaterial>;
  private readonly ball: Mesh<BufferGeometry, ShaderMaterial>;
  private readonly string: Mesh;
  private readonly top: number;
  /** 0 to 1 for each dancer's own light, by who they are; and how much of a party it is. */
  private readonly lights = new Map<string, { x: number; z: number; k: number }>();
  party = 0;
  private reach: number = REACH.one;
  private spin = 0;

  constructor(
    room: Built,
    /** The light on everything in the room: `uBall` and `uSpin` are set here. */
    private readonly light: Record<string, IUniform>,
  ) {
    const tiles = tilesOf(room);
    const pos = new Float32Array(tiles.length * 12);
    const uv = new Float32Array(tiles.length * 8);
    const own = new Float32Array(tiles.length * 12);
    const index: number[] = [];
    const h = TILE.side / 2 - TILE.gap;
    tiles.forEach(([x, z], i) => {
      [
        [-1, -1],
        [-1, 1],
        [1, 1],
        [1, -1],
      ].forEach(([a, b], k) => {
        const q = i * 4 + k;
        pos.set([x + a! * h, 0.036, z + b! * h], q * 3);
        uv.set([(a! + 1) / 2, (b! + 1) / 2], q * 2);
        own.set([x, z, (i * 7) % 97], q * 3);
      });
      index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
    });
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(pos, 3));
    g.setAttribute('uv', new BufferAttribute(uv, 2));
    g.setAttribute('aTile', new BufferAttribute(own, 3));
    g.setIndex(index);
    this.floor = new Mesh(
      g,
      new ShaderMaterial({
        ...{ vertexShader: FLOOR_VERT, fragmentShader: FLOOR_FRAG, transparent: true, depthWrite: false },
        uniforms: {
          uDancers: { value: Array.from({ length: MOST }, () => new Vector3(0, 0, 0)) },
          ...{ uReach: { value: REACH.one }, uBeat: { value: 0 }, uEven: { value: 0 } },
        },
      }),
    );
    this.floor.renderOrder = 1;
    const shiny = new ShaderMaterial({
      ...{ vertexShader: BALL_VERT, fragmentShader: BALL_FRAG, uniforms: { uSpin: { value: 0 } } },
    });
    this.ball = new Mesh(new IcosahedronGeometry(0.27, 3), shiny);
    this.string = new Mesh(new CylinderGeometry(0.012, 0.012, 9, 5).translate(0, 4.7, 0), shiny);
    this.ball.add(this.string);
    this.top = room.h + 0.15;
    for (const m of [this.floor, this.ball, this.string]) m.frustumCulled = false;
    this.group.add(this.floor, this.ball);
    this.group.visible = false;
  }

  /**
   * A frame, with who is dancing now. `beat`: how many there have been, by the room's clock; `soft`: no beat in the
   * lights; `calm`: nothing turns. False: it is over.
   */
  frame(
    dt: number,
    beat: number,
    who: readonly { key: string; x: number; z: number }[],
    soft: boolean,
    calm: boolean,
  ): boolean {
    const { lights } = this;
    for (const d of who) {
      const l = lights.get(d.key);
      if (l) Object.assign(l, { x: d.x, z: d.z });
      else if (lights.size < MOST) lights.set(d.key, { x: d.x, z: d.z, k: 0 });
    }
    const dancing = new Set(who.map((d) => d.key));
    for (const [key, l] of lights) {
      l.k = Math.max(0, Math.min(1, l.k + (dancing.has(key) ? dt : -dt) / 0.35));
      if (!l.k && !dancing.has(key)) lights.delete(key);
    }
    const n = who.length;
    const to = n > 1 ? Math.min(1, 0.7 + (n - 2) * 0.15) : 0;
    this.party += Math.max(-dt / 0.8, Math.min(dt / 0.8, to - this.party));
    this.reach += (REACH.one + REACH.more * Math.max(0, n - 1) - this.reach) * (1 - Math.exp(-dt * 4));
    if (!calm) this.spin = (beat * BEAT * SPIN) % TURN;
    const u = this.floor.material.uniforms;
    const spots = u.uDancers!.value as Vector3[];
    const all = [...lights.values()];
    spots.forEach((v, i) => v.set(all[i]?.x ?? 0, all[i]?.z ?? 0, all[i]?.k ?? 0));
    u.uReach!.value = this.reach;
    // (Two beats a second; softened, a slow change every four.)
    u.uBeat!.value = calm ? 1 : (soft ? beat / 8 : beat) % ROUND;
    u.uEven!.value = soft || calm ? 1 : 0;
    const down = 1 - (1 - Math.min(1, this.party / 0.7)) ** 2;
    this.ball.position.set(0, this.top + (1 - down) * 5, 0);
    this.ball.visible = this.party > 0;
    this.ball.material.uniforms.uSpin!.value = this.spin * 2;
    (this.light.uBall!.value as { set(...v: number[]): void }).set(0, this.top, 0, this.party);
    this.light.uSpin!.value = this.spin;
    this.group.visible = lights.size > 0 || this.party > 0;
    return this.group.visible;
  }

  dispose(): void {
    (this.light.uBall!.value as { set(...v: number[]): void }).set(0, 0, 0, 0);
    for (const m of [this.floor, this.ball, this.string]) m.geometry.dispose();
    this.floor.material.dispose();
    this.ball.material.dispose();
  }
}
