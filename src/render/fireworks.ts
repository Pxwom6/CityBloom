/**
 * Fireworks (City Life, feature 3): rockets that climb on a trail and burst into shells of sparks. All of
 * them are one draw call: a spark is a quad stretched along its flight, worked out in the vertex shader
 * from its burst's place, age and kind (eight bursts at once, a uniform each), so nothing is uploaded
 * from one frame to the next but those. `schedule` is what makes a display of it: a slow start, pauses,
 * and a finale; its clock is the show's own (`FestivalEffects.show`), so three times the speed is not
 * three times the flashing. With flashes softened there is no white burst at the heart, the sparks are
 * dimmer and the shells come further apart.
 */
import {
  AdditiveBlending,
  Color,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  type Matrix4,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  Vector3,
  Vector4,
} from 'three';
import { hash2 } from '../sim/rng';

/** Bursts in the sky at once. */
export const BURSTS = 8;
/** Seconds a rocket climbs. */
export const CLIMB = 1.15;

/** The kinds of shell, by the number the shader knows them by. */
export const Shell = { Peony: 0, Ring: 1, Willow: 2, Palm: 3, Crackle: 4, Heart: 5 } as const;
export type Shell = (typeof Shell)[keyof typeof Shell];

/** A colour as the screen shows it: what adds light here is laid over the finished picture's own values. */
export const glowing = (hex: string): Color => new Color(hex).convertLinearToSRGB();
/** How far each kind opens (m), and how long it lasts (s). */
const SHELL: Record<Shell, { r: number; life: number }> = {
  [Shell.Peony]: { r: 27, life: 2.1 },
  [Shell.Ring]: { r: 24, life: 1.9 },
  [Shell.Willow]: { r: 27, life: 3.4 },
  [Shell.Palm]: { r: 30, life: 2.4 },
  [Shell.Crackle]: { r: 25, life: 2.5 },
  [Shell.Heart]: { r: 21, life: 2.3 },
};

const COLOURS = ['#ff5a4a', '#ffd24a', '#5ad1ff', '#7dff8a', '#ff8ad8', '#ffffff', '#ffa03c', '#a98bff'].map(
  glowing,
);
const GOLD = glowing('#ffc56a');

const VERT = /* glsl */ `
#define N ${BURSTS}
uniform vec4 uAt[N];    // where it bursts, and its size
uniform vec4 uFrom[N];  // where it was lit, and its kind
uniform vec4 uAge[N];   // seconds since the burst (below 0: climbing), life, turn, seed
uniform vec3 uColA[N];
uniform vec3 uColB[N];
uniform vec3 uAcross[N]; // a flat shell's own two directions (facing)
uniform vec3 uUp[N];
uniform float uSoft;
uniform float uPx;      // pixels a metre covers at one metre
attribute vec4 iSpark;  // burst, u, v, w: which one it belongs to, and three throws
varying vec3 vCol;
varying vec2 vUv;
varying float vShow;

vec3 outward(int b, float kind, float turn, vec3 k) {
  // (A ring has a small ball of sparks at its heart.)
  bool ball = kind > 0.5 && kind < 1.5 && k.z > 0.6;
  if (ball || kind < 0.5 || kind > 3.5 && kind < 4.5 || kind > 1.5 && kind < 2.5) {
    float z = k.x * 2.0 - 1.0;
    float a = k.y * 6.2832;
    float r = sqrt(1.0 - z * z);
    return vec3(r * cos(a), z, r * sin(a)) * (0.9 + 0.1 * k.z) * (ball ? 0.4 : 1.0);
  }
  float a = k.x * 6.2832;
  if (kind < 1.5) return (uAcross[b] * cos(a) + uUp[b] * sin(a)) * (0.94 + 0.06 * k.y);
  if (kind < 3.5) {
    // A palm: arms that droop as they reach out, the sparks loose along each. (In a line they were striped sticks.)
    float n = floor(k.x * 11.0);
    float arm = n / 11.0 * 6.2832 + turn;
    float up = -0.05 + 0.95 * fract(n * 0.382);
    float along = 0.25 + 0.75 * sqrt(k.y);
    vec3 loose = fract(vec3(7.3, 3.7, 5.1) * (k.x * 11.0 - n) + vec3(1.0, 5.0, 3.0) * k.z) - 0.5;
    return (normalize(vec3(cos(arm), up, sin(arm))) + loose * 0.16) * along - vec3(0.0, 0.32 * along * along, 0.0);
  }
  // A heart.
  float x = 0.82 * sin(a) * sin(a) * sin(a);
  float y = 0.68 * cos(a) - 0.26 * cos(2.0 * a) - 0.1 * cos(3.0 * a) - 0.05 * cos(4.0 * a);
  return (uAcross[b] * x + uUp[b] * y) * (0.98 + 0.02 * k.y);
}

vec3 placeAt(int b, float age, vec3 k) {
  float kind = uFrom[b].w;
  vec3 dir = outward(b, kind, uAge[b].z, k);
  float drag = kind > 1.5 && kind < 2.5 ? 1.9 : 3.1;
  float open = 1.0 - exp(-drag * age);
  float fall = kind > 1.5 && kind < 2.5 ? 7.5 : 4.0;
  return uAt[b].xyz + dir * uAt[b].w * open - vec3(0.0, fall * age * age * 0.5, 0.0);
}

void main() {
  int b = int(iSpark.x + 0.5);
  vec3 k = iSpark.yzw;
  float age = uAge[b].x;
  float life = uAge[b].y;
  float kind = uFrom[b].w;
  vShow = 0.0;
  vCol = vec3(1.0);
  vUv = position.xy;
  vec3 p = vec3(0.0);
  vec3 q = p;
  float size = 0.0;
  if (life > 0.0 && age < 0.0) {
    // Climbing: the first few sparks are its trail.
    if (k.z < 0.06) {
      float t = 1.0 + age / ${CLIMB.toFixed(2)};
      float back = t - k.x * 0.22;
      if (back > 0.0) {
        float e = 1.0 - (1.0 - back) * (1.0 - back);
        p = mix(uFrom[b].xyz, uAt[b].xyz, e);
        p.x += sin(back * 19.0 + uAge[b].w * 9.0) * 0.7;
        q = p - vec3(0.0, 2.2, 0.0);
            size = 0.55;
        vShow = (1.0 - k.x) * (1.0 - 0.45 * uSoft);
        vCol = vec3(1.0, 0.78, 0.42);
      }
    }
  } else if (life > 0.0 && age < life * (0.72 + 0.28 * k.z)) {
    float share = age / (life * (0.72 + 0.28 * k.z));
    p = placeAt(b, age, k);
    q = placeAt(b, max(0.0, age - (kind > 1.5 && kind < 3.5 ? 0.26 : 0.1)), k);
    size = 0.62;
    vShow = 1.0 - share * share;
    if (kind > 3.5 && kind < 4.5 && share > 0.45) {
      // Crackling out: each spark blinks on its own, or with flashes softened only fades.
      float blink = step(0.5, fract(sin(dot(k.xy, vec2(12.99, 78.23)) + floor(age * 18.0)) * 43758.5));
      vShow *= mix(0.35 + 1.1 * blink, 0.7, uSoft);
    }
    vCol = mix(uColA[b], uColB[b], step(0.62, k.z) * step(kind, 4.5));
    // White hot at first.
    vCol = mix(vec3(1.0, 0.97, 0.9), vCol, clamp(0.35 + age * 6.0 + uSoft, 0.0, 1.0));
    vShow *= 1.0 - 0.45 * uSoft;
    // A young shell is all its sparks in one place: held back until they spread, or that is a flash too.
    float open = 1.0 - exp(-3.0 * age);
    vShow *= mix(min(1.0, 0.25 + open), open * open, uSoft);
  }
  if (vShow <= 0.002) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  vec4 a = viewMatrix * vec4(p, 1.0);
  vec4 c = viewMatrix * vec4(q, 1.0);
  // Never thinner than a pixel and a half: from over the whole city a shell is still a shell.
  size = max(size, 1.5 * -a.z / uPx);
  vec2 along = a.xy - c.xy;
  float len = length(along);
  vec2 dir = len > 0.001 ? along / len : vec2(0.0, 1.0);
  vec2 side = vec2(dir.y, -dir.x);
  vec4 at = mix(c, a, position.y * 0.5 + 0.5);
  at.xy += side * position.x * size + dir * position.y * size;
  gl_Position = projectionMatrix * at;
}`;

const FRAG = /* glsl */ `
varying vec3 vCol;
varying vec2 vUv;
varying float vShow;
void main() {
  float r = length(vec2(vUv.x, vUv.y * 0.85));
  float core = smoothstep(1.0, 0.0, r);
  // The colour is the thing: only the very middle of a spark burns towards white.
  vec3 c = mix(vCol, vec3(1.0), 0.3 * smoothstep(0.25, 0.0, r)) * core * vShow;
  gl_FragColor = vec4(c, 1.0);
}`;

/**
 * The two directions a flat shell opens in (a ring, a heart) for an eye at `eye`: always well towards it, leaned or
 * turned a little by `turn` (radians) and `roll` (0 to 1). A ring that lay one way in the sky was a striped stick
 * across it for whoever looked along its edge. `upright`: for a heart, which turns but never leans.
 */
export function facing(
  at: { x: number; y: number; z: number },
  eye: { x: number; y: number; z: number },
  turn: number,
  roll: number,
  upright: boolean,
  across: Vector3,
  up: Vector3,
): void {
  const v = new Vector3(eye.x - at.x, eye.y - at.y, eye.z - at.z);
  if (v.lengthSq() < 1e-6) v.set(0, 0, 1);
  v.normalize();
  // Level and square to the line of sight, and what is up from there. (Straight overhead, any way will do.)
  const level = new Vector3(v.z, 0, -v.x);
  if (level.lengthSq() < 1e-6) level.set(1, 0, 0);
  level.normalize();
  const above = new Vector3().crossVectors(v, level);
  if (upright) {
    const yaw = (roll - 0.5) * 1.1;
    across.copy(level).multiplyScalar(Math.cos(yaw)).addScaledVector(v, Math.sin(yaw));
    up.copy(above);
    return;
  }
  // From nearly round to not quite half as deep as it is wide, whichever way it leans.
  const lean = 0.35 + 0.65 * roll;
  across.copy(level).multiplyScalar(Math.cos(turn)).addScaledVector(above, Math.sin(turn));
  up.copy(level).multiplyScalar(-Math.sin(turn)).addScaledVector(above, Math.cos(turn));
  up.multiplyScalar(Math.cos(lean)).addScaledVector(v, Math.sin(lean));
}

/** One shell: when it bursts by the show's clock, where from and to, and what it is. */
interface Burst {
  at: number;
  shell: Shell;
  life: number;
  bang: boolean;
}

export class Fireworks {
  readonly mesh: Mesh;
  /** A shell has burst (its kind, and how big): for the sound. */
  onBurst: ((shell: Shell, x: number, z: number) => void) | null = null;
  /** The light of the burst just gone, 0 to 1 (never with flashes softened): a glow on whoever asks. */
  light = 0;
  readonly lightColour = new Color();
  /** Sparks in the sky (its stats). */
  alive = 0;
  /** Shells at their widest just now: what a photographer waits for. */
  bloom = 0;
  private mat: ShaderMaterial;
  private geo: InstancedBufferGeometry;
  private bursts: (Burst | null)[] = new Array<Burst | null>(BURSTS).fill(null);
  private next = 0;
  private count = 0;
  private sparks = 0;

  constructor() {
    const vec4s = () => Array.from({ length: BURSTS }, () => new Vector4());
    const vec3s = () => Array.from({ length: BURSTS }, () => new Vector3(1, 1, 1));
    this.mat = new ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: {
        uAt: { value: vec4s() },
        uFrom: { value: vec4s() },
        uAge: { value: vec4s() },
        uColA: { value: vec3s() },
        uColB: { value: vec3s() },
        uAcross: { value: vec3s() },
        uUp: { value: vec3s() },
        uSoft: { value: 0 },
        uPx: { value: 1000 },
      },
    });
    const quad = new PlaneGeometry(2, 2);
    this.geo = new InstancedBufferGeometry();
    this.geo.index = quad.index;
    this.geo.setAttribute('position', quad.getAttribute('position'));
    this.geo.instanceCount = 0;
    this.mesh = new Mesh(this.geo, this.mat);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.mesh.renderOrder = 6;
    this.mesh.name = 'fireworks';
    // For each picture's own camera: the paper's photographer stands somewhere else.
    this.mesh.onBeforeRender = (_renderer, _scene, camera) => this.face(camera.matrixWorld);
  }

  /** How many sparks in all (quality): shared out among the bursts. */
  setSparks(n: number): void {
    const each = Math.max(12, Math.floor(n / BURSTS));
    if (each * BURSTS === this.sparks) return;
    this.sparks = each * BURSTS;
    const a = new Float32Array(this.sparks * 4);
    for (let i = 0; i < this.sparks; i++) {
      const k = Math.floor(i / BURSTS);
      a[i * 4] = i % BURSTS;
      // Evenly round (a golden turn each), with a little of their own.
      a[i * 4 + 1] = ((k + 0.5) / each + hash2(k, 1, 7) * (0.6 / each)) % 1;
      a[i * 4 + 2] = (k * 0.618034 + hash2(k, 2, 7) * 0.03) % 1;
      a[i * 4 + 3] = hash2(k, 3, 7);
    }
    this.geo.setAttribute('iSpark', new InstancedBufferAttribute(a, 4));
    this.geo.instanceCount = this.sparks;
  }

  /** Turn the flat shells to a camera, by where it stands. */
  private face(camera: Matrix4): void {
    const eye = new Vector3().setFromMatrixPosition(camera);
    const u = this.mat.uniforms;
    for (const [i, b] of this.bursts.entries()) {
      if (b?.shell !== Shell.Ring && b?.shell !== Shell.Heart) continue;
      const { z: turn, w: roll } = (u.uAge!.value as Vector4[])[i]!;
      facing(
        (u.uAt!.value as Vector4[])[i]!,
        eye,
        turn,
        roll,
        b.shell === Shell.Heart,
        (u.uAcross!.value as Vector3[])[i]!,
        (u.uUp!.value as Vector3[])[i]!,
      );
    }
    this.mat.uniformsNeedUpdate = true;
  }

  /** Stop at once and forget the show. */
  clear(): void {
    this.bursts.fill(null);
    this.mesh.visible = false;
    this.alive = 0;
    this.bloom = 0;
    this.light = 0;
    this.next = 0;
  }

  /**
   * Draw the sky at `now` (s, the show's clock). `k` is how far through the display it is, 0 to 1, or null
   * when no more are to go up; `big` how grand it is.
   */
  update(
    now: number,
    k: number | null,
    from: readonly { x: number; y: number; z: number }[],
    big: boolean,
    soft: boolean,
    seed: number,
    pxPerMetre: number,
  ): void {
    const u = this.mat.uniforms;
    if (k !== null && from.length) {
      if (now - this.next > 4) this.next = now + 0.2;
      while (now >= this.next) this.light_(this.next, k, from, big, soft, seed);
    }
    this.light = Math.max(0, this.light);
    let alive = 0;
    this.bloom = 0;
    let light = 0;
    const ages = u.uAge!.value as Vector4[];
    for (const [i, b] of this.bursts.entries()) {
      if (!b) continue;
      const age = now - b.at;
      ages[i]!.x = age;
      if (age >= 0 && !b.bang) {
        b.bang = true;
        const at = (u.uAt!.value as Vector4[])[i]!;
        if (age < 0.6) this.onBurst?.(b.shell, at.x, at.z);
      }
      if (age > b.life) {
        this.bursts[i] = null;
        ages[i]!.set(0, 0, 0, 0);
        continue;
      }
      alive += this.sparks / BURSTS;
      if (age > 0.3 && age < b.life * 0.6) this.bloom++;
      if (age >= 0 && !soft) {
        const glow = Math.max(0, 1 - age / 0.7) ** 2;
        if (glow > light) {
          light = glow;
          const c = (u.uColA!.value as Vector3[])[i]!;
          this.lightColour.setRGB(c.x, c.y, c.z);
        }
      }
    }
    this.light = light;
    this.alive = Math.round(alive);
    u.uSoft!.value = soft ? 1 : 0;
    u.uPx!.value = pxPerMetre;
    this.mesh.visible = alive > 0;
  }

  /** Light the next one, and say when the one after goes. */
  private light_(
    now: number,
    k: number,
    from: readonly { x: number; y: number; z: number }[],
    big: boolean,
    soft: boolean,
    seed: number,
  ): void {
    const n = this.count++;
    const roll = (i: number) => hash2(n, i, seed);
    // A slow start, a middle that takes its time, and a finale over the last fifth.
    const finale = k > 0.8;
    const gap = (finale ? 0.34 : k < 0.15 ? 1.5 : 0.95) * (big ? 1 : 1.9) * (soft ? 1.7 : 1);
    // Now and then nobody lights anything for a breath, and then two go together.
    const breath = !finale && n % 7 === 6 ? 1.4 : 0;
    this.next = now + gap * (0.6 + 0.8 * roll(0)) + breath;
    const slot = this.bursts.findIndex((b) => !b);
    if (slot < 0) return;
    const kinds: Shell[] = big
      ? [Shell.Peony, Shell.Ring, Shell.Willow, Shell.Palm, Shell.Crackle, Shell.Peony, Shell.Heart]
      : [Shell.Peony, Shell.Ring, Shell.Crackle, Shell.Peony];
    const shell = finale && roll(1) < 0.4 ? Shell.Willow : kinds[Math.floor(roll(1) * kinds.length)]!;
    const { r, life } = SHELL[shell];
    const size = r * (big ? 1 : 0.7) * (0.85 + 0.35 * roll(2));
    const p = from[Math.floor(roll(3) * from.length)]!;
    const u = this.mat.uniforms;
    // Low enough to be in the picture: a player looks down on the town, and a real shell's height is off the
    // top of the screen.
    const high = (big ? 42 : 30) + roll(4) * (big ? 30 : 14);
    const a = roll(5) * Math.PI * 2;
    const out = roll(6) * (big ? 46 : 20);
    (u.uAt!.value as Vector4[])[slot]!.set(
      p.x + Math.cos(a) * out,
      p.y + high,
      p.z + Math.sin(a) * out,
      size,
    );
    (u.uFrom!.value as Vector4[])[slot]!.set(p.x, p.y, p.z, shell);
    (u.uAge!.value as Vector4[])[slot]!.set(-CLIMB, life, roll(7) * Math.PI * 2, roll(8));
    const gold = shell === Shell.Willow;
    const c = gold ? GOLD : shell === Shell.Heart ? COLOURS[4]! : COLOURS[Math.floor(roll(9) * 8)]!;
    const d = gold || roll(10) < 0.45 ? c : COLOURS[Math.floor(roll(11) * 8)]!;
    (u.uColA!.value as Vector3[])[slot]!.set(c.r, c.g, c.b);
    (u.uColB!.value as Vector3[])[slot]!.set(d.r, d.g, d.b);
    this.bursts[slot] = { at: now + CLIMB, shell, life, bang: false };
  }
}
