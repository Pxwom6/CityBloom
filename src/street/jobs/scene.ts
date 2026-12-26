import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Quaternion,
  ShaderMaterial,
  Shape,
  Sprite,
  SpriteMaterial,
  Vector3,
  type Material,
} from 'three';
import { Toy } from '../toys';
import type { Follow } from './cityMap';
import type { Dropped } from './chase';
import { arc, type Flame, type P3 } from './hose';
import { ICONS, type IconName } from './icons';
import type { Stop } from './types';

/**
 * What the jobs put in the street: arrows along the road, a ring to stop in, bubbles over people's heads, coins,
 * flames with faces, water, and little balls of steam and confetti. Everything many of a kind is drawn at once.
 */

const m4 = new Matrix4();
const q = new Quaternion();
const q2 = new Quaternion();
const v1 = new Vector3();
const v2 = new Vector3();
const UP = new Vector3(0, 1, 0);
const ACROSS = new Vector3(0, 0, 1);

/** Many of one shape. */
class Many {
  readonly mesh: InstancedMesh;
  private n = 0;
  constructor(
    geometry: BufferGeometry,
    material: Material,
    private readonly most: number,
    name: string,
  ) {
    this.mesh = new InstancedMesh(geometry, material, most);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.mesh.name = `street-job-${name}`;
  }
  begin(): void {
    this.n = 0;
  }
  put(m: Matrix4, colour?: Color): void {
    if (this.n >= this.most) return;
    this.mesh.setMatrixAt(this.n, m);
    if (colour) this.mesh.setColorAt(this.n, colour);
    this.n++;
  }
  end(): void {
    this.mesh.count = this.n;
    this.mesh.visible = this.n > 0;
    if (!this.n) return;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
  dispose(): void {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    (this.mesh.material as Material).dispose();
    this.mesh.dispose();
  }
}

/** Two flat strokes that point along x: a chevron painted on the road, white all round. */
function chevron(): BufferGeometry {
  const pos: number[] = [];
  const col: number[] = [];
  const quad = (a: number[], b: number[], c: number[], d: number[], y: number, k: number) => {
    for (const p of [a, c, b, a, d, c]) {
      pos.push(p[0]!, y, p[1]!);
      col.push(k, k, k);
    }
  };
  /** One stroke of it, from the tip back and out, `o` wider all round. */
  const arm = (side: number, o: number, y: number, k: number) => {
    const out = side * (1.3 + o);
    quad([1.5 + o * 1.3, 0], [0 + o * 0.7, out], [-1.5 - o, out], [0.1 - o, 0], y, k);
  };
  for (const side of [1, -1]) arm(side, 0.2, 0, 1);
  for (const side of [1, -1]) arm(side, 0, 0.012, 0);
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(Float32Array.from(pos), 3));
  g.setAttribute('color', new BufferAttribute(Float32Array.from(col), 3));
  return g;
}

/** A flame the size of a cat, with a face. */
function flameShape(): BufferGeometry {
  const lick = (tall: number) => (v: Vector3) => {
    const up = v.y;
    if (up > 0) {
      const k = Math.max(0, 1 - up * 1.35);
      v.x *= 0.35 + 0.65 * k;
      v.z = v.z * (0.25 + 0.75 * k) + Math.sin(up * 5) * 0.07;
      v.y = up * tall;
    } else v.y *= 0.8;
  };
  return new Toy()
    .ball(0.55, '#ff6a2b', [0, 0.45, 0], lick(2))
    .ball(0.38, '#ffc93d', [0.2, 0.36, 0], lick(1.7))
    .ball(0.11, '#ffffff', [0.53, 0.52, 0.16])
    .ball(0.11, '#ffffff', [0.53, 0.52, -0.16])
    .ball(0.055, '#26282d', [0.62, 0.53, 0.14])
    .ball(0.055, '#26282d', [0.62, 0.53, -0.18])
    .block([0.5, 0.26, -0.15], [0.6, 0.33, 0.15], '#8a2416', 0.03)
    .build();
}

function coinShape(): BufferGeometry {
  return new Toy()
    .wheel(0.42, 0.12, '#f2b632', [0, 0, 0], 16)
    .wheel(0.31, 0.15, '#ffd868', [0, 0, 0], 16)
    .block([-0.05, -0.17, -0.085], [0.05, 0.17, 0.085], '#c47f0c', 0.02)
    .build();
}

/** A fat arrow lying flat that points along x: its body, or the white edge round it. */
function arrowShape(edge: number): BufferGeometry {
  const s = new Shape();
  const [e, w] = [edge, 0.24 + edge];
  s.moveTo(1.05 + e * 1.7, 0);
  s.lineTo(0.1 - e, 0.82 + e * 1.5);
  s.lineTo(0.1 - e, w);
  s.lineTo(-0.95 - e, w);
  s.lineTo(-0.95 - e, -w);
  s.lineTo(0.1 - e, -w);
  s.lineTo(0.1 - e, -0.82 - e * 1.5);
  s.closePath();
  const deep = edge ? 0.12 : 0.26;
  const bevel = { bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 2 };
  return new ExtrudeGeometry(s, { depth: deep, ...bevel }).translate(0, 0, -deep / 2).rotateX(-Math.PI / 2);
}

interface Bit {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  t: number;
  last: number;
  size: number;
  /** How hard it falls (m/s a second; less than nothing: it rises), and whether it swells as it goes. */
  fall: number;
  swell: number;
  colour: Color;
}

const CONFETTI = ['#ffc629', '#ff8a5c', '#59b7f0', '#58b86c', '#ff9fc0', '#ffffff'].map((c) => new Color(c));
const STEAM = [new Color('#ffffff'), new Color('#e6eef4')];
const GOLD = [new Color('#ffd257'), new Color('#fff3c4')];
const SPLASH = [new Color('#bfe6ff'), new Color('#ffffff'), new Color('#7cc4f2')];

export class JobScene {
  readonly group = new Group();
  readonly material = new MeshLambertMaterial({ vertexColors: true });
  private readonly arrows: Many;
  private readonly coins: Many;
  private readonly flames: Many;
  private readonly drops: Many;
  private readonly balls: Many;
  private bits: Bit[] = [];
  private seed = 11;
  private readonly rings: Ring[] = [];
  private readonly arrow = new Group();
  private readonly paint = new MeshLambertMaterial({ emissiveIntensity: 0.55 });
  private readonly edge = new MeshLambertMaterial({
    color: '#ffffff',
    emissive: '#ffffff',
    emissiveIntensity: 0.5,
  });
  private readonly p = { x: 0, y: 0, z: 0, heading: 0 };
  private readonly to = { x: 0, y: 0, z: 0, heading: 0 };

  constructor(private readonly ground: (x: number, z: number) => number) {
    const flat = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -6,
      polygonOffsetUnits: -6,
      // The dark part of the shape takes the job's colour, the rest is white; both keep their colour at night.
      vertexShader: /* glsl */ `
        attribute vec3 color;
        varying vec3 vTint;
        varying float vFar;
        void main() {
          vTint = mix(instanceColor, vec3(1.0), color.r);
          vec4 at = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
          vFar = -at.z;
          gl_Position = projectionMatrix * at;
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vTint;
        varying float vFar;
        void main() {
          gl_FragColor = vec4(vTint, 0.94 * (1.0 - smoothstep(70.0, 120.0, vFar)));
          #include <colorspace_fragment>
        }`,
    });
    this.arrows = new Many(chevron(), flat, 30, 'arrows');
    this.arrows.mesh.setColorAt(0, new Color('#fff'));
    this.arrows.mesh.renderOrder = 4;
    this.coins = new Many(
      coinShape(),
      new MeshLambertMaterial({ vertexColors: true, emissive: '#6b4a08' }),
      48,
      'coins',
    );
    this.flames = new Many(flameShape(), new MeshBasicMaterial({ vertexColors: true }), 12, 'flames');
    const ball = () => new IcosahedronGeometry(0.5, 1);
    this.drops = new Many(
      ball(),
      new MeshBasicMaterial({ color: '#b9e6ff', transparent: true, opacity: 0.9 }),
      54 * 4,
      'water',
    );
    this.balls = new Many(ball(), new MeshLambertMaterial(), 220, 'bits');
    this.balls.mesh.setColorAt(0, new Color('#fff'));
    for (const m of [this.arrows, this.coins, this.flames, this.drops, this.balls]) this.group.add(m.mesh);
    this.arrow.add(new Mesh(arrowShape(0), this.paint), new Mesh(arrowShape(0.1), this.edge));
    this.arrow.visible = false;
    this.arrow.scale.setScalar(0.55);
    this.group.add(this.arrow);
    this.group.name = 'street-jobs';
  }

  private roll(): number {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 2 ** 32;
  }

  // The way there -------------------------------------------------------------------------------------

  /** Chevrons along the road from a little ahead of the player, creeping forwards. */
  trail(follow: Follow | null, colour: Color, time: number, still: boolean): void {
    const { arrows, p, to } = this;
    arrows.begin();
    if (follow) {
      const step = 6.5;
      const creep = still ? 0 : (time * 5) % step;
      for (let k = 0; k < 17; k++) {
        const m = 7 + k * step + creep - ((follow.at * 2.5) % step);
        if (m < 5 || m > follow.left - 5) continue;
        if (!follow.ahead(m - 0.9, p) || !follow.ahead(m + 0.9, to)) break;
        const long = Math.hypot(to.x - p.x, to.z - p.z) || 1;
        q.setFromAxisAngle(UP, -Math.atan2(to.z - p.z, to.x - p.x));
        q2.setFromAxisAngle(ACROSS, Math.atan2(to.y - p.y, long));
        const near = Math.min(1, (m - 5) / 3);
        m4.compose(
          v1.set((p.x + to.x) / 2, (p.y + to.y) / 2 + 0.09, (p.z + to.z) / 2),
          q.multiply(q2),
          v2.setScalar(0.35 + 0.65 * near),
        );
        arrows.put(m4, colour);
      }
    }
    arrows.end();
  }

  /** The arrow over them: seen from behind (`yaw`), leaning to the eye, turned `way` to the right of straight on. */
  pointer(at: P3 | null, yaw = 0, way = 0, colour?: Color): void {
    this.arrow.visible = !!at;
    if (!at || !colour) return;
    this.arrow.position.set(at.x, at.y, at.z);
    q.setFromAxisAngle(UP, -yaw);
    q2.setFromAxisAngle(ACROSS, 0.72);
    this.arrow.quaternion.copy(q.multiply(q2)).multiply(q2.setFromAxisAngle(UP, -way));
    this.paint.color.copy(colour);
    this.paint.emissive.copy(colour);
  }

  /** A ring on the ground at each place to stop, with a column of light over it. */
  ringsAt(stops: readonly Stop[], colour: Color, time: number, still: boolean): void {
    stops.forEach((s, k) => {
      const ring = (this.rings[k] ??= this.addRing());
      ring.lay(s, this.ground);
      ring.show(colour, k === 0 ? 1 : 0.55, still ? 0 : time);
    });
    for (let k = stops.length; k < this.rings.length; k++) this.rings[k]!.mesh.visible = false;
  }

  private addRing(): Ring {
    const r = new Ring();
    this.group.add(r.mesh);
    return r;
  }

  // Coins, flames, water ------------------------------------------------------------------------------

  coinsAt(dropped: readonly Dropped[], time: number): void {
    this.coins.begin();
    dropped.forEach((c, k) => {
      const rise = Math.min(1, c.t / 0.3);
      let size = 1.15;
      let y = c.y + 0.75 + Math.sin(time * 3 + k) * 0.08 + Math.sin(rise * Math.PI) * 0.9;
      if (c.got >= 0) {
        const gone = (c.t - c.got) / 0.3;
        if (gone >= 1) return;
        y += gone * 1.7;
        size *= 1 - gone * gone;
      } else if (c.t > 45) return;
      q.setFromAxisAngle(UP, time * 3.2 + k);
      this.coins.put(m4.compose(v1.set(c.x, y, c.z), q, v2.setScalar(size)));
    });
    this.coins.end();
  }

  flamesAt(flames: readonly Flame[], time: number, wet: number): void {
    this.flames.begin();
    flames.forEach((f, k) => {
      if (f.heat <= 0) return;
      const t = time * 5 + k * 2.1;
      const size = 0.55 + 0.75 * f.heat;
      const shiver = k === wet ? Math.sin(time * 55) * 0.07 : 0;
      q.setFromAxisAngle(UP, -Math.atan2(f.nz, f.nx) + Math.sin(t * 0.6) * 0.22);
      q2.setFromAxisAngle(AHEAD, Math.sin(t) * 0.13);
      const tall = size * (1 + Math.sin(t * 1.7) * 0.09);
      m4.compose(
        v1.set(
          f.x + f.nx * 0.6 + shiver,
          f.y - 0.45 + Math.abs(Math.sin(t * 0.5)) * 0.12,
          f.z + f.nz * 0.6 + shiver,
        ),
        q.multiply(q2),
        v2.set(size * (2 - tall / size), tall, size * (2 - tall / size)),
      );
      this.flames.put(m4);
    });
    this.flames.end();
  }

  /** The jet from the nozzle to where it lands, or none. */
  /** Every hose that is on: from whoever holds it to where its water lands. */
  water(jets: readonly { from: P3; to: P3 }[], time: number): void {
    this.drops.begin();
    for (const { from, to } of jets) {
      const n = 54;
      const at = { x: 0, y: 0, z: 0 };
      for (let k = 0; k < n; k++) {
        const f = (k / n + time * 1.9) % 1;
        arc(from, to, f, at);
        const loose = 0.03 + f * 0.16;
        const a = k * 2.4;
        m4.compose(
          v1.set(at.x + Math.cos(a) * loose, at.y + Math.sin(a * 1.7) * loose, at.z + Math.sin(a) * loose),
          q.identity(),
          v2.setScalar(0.24 + f * 0.26),
        );
        this.drops.put(m4);
      }
    }
    this.drops.end();
  }

  // Little balls --------------------------------------------------------------------------------------

  private throw(
    at: P3,
    n: number,
    o: {
      colours: readonly Color[];
      hard: number;
      up: number;
      last: number;
      size: number;
      fall: number;
      swell?: number;
    },
  ): void {
    for (let k = 0; k < n; k++) {
      const a = this.roll() * Math.PI * 2;
      const v = o.hard * (0.3 + this.roll() * 0.7);
      this.bits.push({
        ...{ x: at.x, y: at.y, z: at.z, vx: Math.cos(a) * v, vz: Math.sin(a) * v },
        ...{ vy: o.up * (0.5 + this.roll() * 0.7), t: 0, last: o.last * (0.7 + this.roll() * 0.5) },
        ...{ size: o.size * (0.6 + this.roll() * 0.7), fall: o.fall, swell: o.swell ?? 0 },
        colour: o.colours[Math.floor(this.roll() * o.colours.length)]!,
      });
    }
    if (this.bits.length > 220) this.bits.splice(0, this.bits.length - 220);
  }
  confetti(at: P3, n = 34): void {
    this.throw(at, n, { colours: CONFETTI, hard: 2.9, up: 6.5, last: 1.5, size: 0.17, fall: 11 });
  }
  steam(at: P3, n = 9): void {
    this.throw(at, n, { colours: STEAM, hard: 1, up: 2.2, last: 1.1, size: 0.55, fall: -0.4, swell: 1.6 });
  }
  glint(at: P3): void {
    this.throw(at, 6, { colours: GOLD, hard: 2.4, up: 3.4, last: 0.45, size: 0.13, fall: 7 });
  }
  splash(at: P3): void {
    this.throw(at, 2, { colours: SPLASH, hard: 2.6, up: 2.2, last: 0.4, size: 0.15, fall: 9 });
  }

  /** Those in the air go on. */
  frame(dt: number): void {
    this.balls.begin();
    this.bits = this.bits.filter((b) => (b.t += dt) < b.last);
    for (const b of this.bits) {
      b.vy -= b.fall * dt;
      const drag = Math.exp(-dt * 1.6);
      b.vx *= drag;
      b.vz *= drag;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.z += b.vz * dt;
      const k = b.t / b.last;
      const size = b.size * (1 + b.swell * k) * (k > 0.6 ? (1 - k) / 0.4 : 1);
      this.balls.put(m4.compose(v1.set(b.x, b.y, b.z), q.identity(), v2.setScalar(size)), b.colour);
    }
    this.balls.end();
  }

  dispose(): void {
    this.group.removeFromParent();
    for (const m of [this.arrows, this.coins, this.flames, this.drops, this.balls]) m.dispose();
    for (const r of this.rings) r.dispose();
    for (const m of this.arrow.children) (m as Mesh).geometry.dispose();
    this.paint.dispose();
    this.edge.dispose();
    this.material.dispose();
  }
}

const AHEAD = new Vector3(1, 0, 0);
const AROUND = 40;

/** A ring laid on the ground as it lies, and the light over it. */
class Ring {
  readonly mesh = new Group();
  private readonly flat = new BufferGeometry();
  private readonly at = new Float32Array((AROUND + 1) * 2 * 3);
  private readonly ink = new MeshBasicMaterial({
    ...{ transparent: true, depthWrite: false, side: DoubleSide },
    ...{ polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 },
  });
  private readonly light = new ShaderMaterial({
    ...{ transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending },
    uniforms: { uTint: { value: new Color() }, uShare: { value: 1 }, uTime: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vAt;
      void main() {
        vAt = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uTint;
      uniform float uShare;
      uniform float uTime;
      varying vec2 vAt;
      void main() {
        float up = pow(1.0 - vAt.y, 2.2);
        float band = 0.75 + 0.25 * sin(vAt.y * 26.0 - uTime * 5.0);
        gl_FragColor = vec4(uTint * up * band * 0.5 * uShare, 1.0);
      }`,
  });
  private readonly beam: Mesh;
  private stop: Stop | null = null;

  constructor() {
    const index: number[] = [];
    for (let k = 0; k < AROUND; k++) {
      const a = k * 2;
      index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    this.flat.setAttribute('position', new BufferAttribute(this.at, 3));
    this.flat.setIndex(index);
    const ring = new Mesh(this.flat, this.ink);
    ring.renderOrder = 4;
    ring.frustumCulled = false;
    this.beam = new Mesh(new CylinderGeometry(1, 1, 1, 28, 1, true).translate(0, 0.5, 0), this.light);
    this.beam.renderOrder = 6;
    this.mesh.add(ring, this.beam);
  }

  lay(s: Stop, ground: (x: number, z: number) => number): void {
    this.mesh.visible = true;
    if (this.stop === s) return;
    this.stop = s;
    // (Drawn smaller than it reaches: whoever looks to be in it is.)
    const r = Math.min(3.6, s.r * 0.5);
    for (let k = 0; k <= AROUND; k++) {
      const a = (k / AROUND) * Math.PI * 2;
      [r - 0.45, r].forEach((d, i) => {
        const x = s.x + Math.cos(a) * d;
        const z = s.z + Math.sin(a) * d;
        this.at.set([x, ground(x, z) + 0.07, z], (k * 2 + i) * 3);
      });
    }
    this.flat.attributes.position!.needsUpdate = true;
    this.beam.position.set(s.x, ground(s.x, s.z), s.z);
    this.beam.scale.set(r - 0.2, 9, r - 0.2);
  }

  show(colour: Color, share: number, time: number): void {
    this.ink.color.copy(colour);
    this.ink.opacity = share * (0.8 + 0.2 * Math.sin(time * 4));
    this.light.uniforms.uTint!.value.copy(colour);
    this.light.uniforms.uShare!.value = share;
    this.light.uniforms.uTime!.value = time;
  }

  dispose(): void {
    this.mesh.removeFromParent();
    this.flat.dispose();
    this.ink.dispose();
    this.light.dispose();
    this.beam.geometry.dispose();
  }
}

/** Bubbles with a picture in them, over whoever has something to say and over where to go. */
export class Bubbles {
  private readonly kinds = new Map<string, SpriteMaterial>();
  private readonly all: Sprite[] = [];
  private used = 0;

  constructor(private readonly group: Group) {}

  begin(): void {
    this.used = 0;
  }

  /** One over (x, y, z), `far` metres from the eye: never smaller than a thumbnail; `through` is seen through walls. */
  put(
    icon: IconName,
    tint: string,
    x: number,
    y: number,
    z: number,
    far: number,
    through: boolean,
    size = 1,
  ): void {
    let s = this.all[this.used];
    if (!s) {
      s = new Sprite();
      s.renderOrder = 8;
      s.center.set(0.5, 0);
      this.all.push(s);
      this.group.add(s);
    }
    this.used++;
    s.visible = true;
    s.material = this.kind(icon, tint, through);
    s.position.set(x, y, z);
    s.scale.setScalar(Math.max(1.25, far * 0.052) * size);
  }

  end(): void {
    for (let k = this.used; k < this.all.length; k++) this.all[k]!.visible = false;
  }

  private kind(icon: IconName, tint: string, through: boolean): SpriteMaterial {
    const key = `${icon}/${tint}/${through}`;
    let m = this.kinds.get(key);
    if (!m) {
      const map = new CanvasTexture(bubble(icon, tint));
      map.colorSpace = 'srgb';
      m = new SpriteMaterial({ map, transparent: true, depthWrite: false, depthTest: !through, fog: false });
      m.toneMapped = false;
      this.kinds.set(key, m);
    }
    return m;
  }

  dispose(): void {
    for (const s of this.all) s.removeFromParent();
    for (const m of this.kinds.values()) {
      m.map?.dispose();
      m.dispose();
    }
  }
}

function bubble(icon: IconName, tint: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  const n = 160;
  c.width = c.height = n;
  const g = c.getContext('2d')!;
  const u = n / 32;
  g.scale(u, u);
  const shape = (r: number) => {
    g.beginPath();
    g.arc(16, 14.5, r, Math.PI * 0.62, Math.PI * 0.38);
    g.lineTo(16, 14.5 + r + (r - 9.5));
    g.closePath();
  };
  g.fillStyle = 'rgba(20, 30, 40, 0.28)';
  g.translate(0, 0.7);
  shape(14);
  g.fill();
  g.translate(0, -0.7);
  g.fillStyle = tint;
  shape(13.6);
  g.fill();
  g.fillStyle = '#fffdf8';
  shape(11.6);
  g.fill();
  g.translate(7.4, 5.9);
  g.scale(17.2 / 24, 17.2 / 24);
  for (const s of ICONS[icon]) {
    const p = new Path2D(s.d);
    if (s.fill) {
      g.fillStyle = s.fill;
      g.fill(p);
    }
    if (s.line) {
      g.strokeStyle = s.line;
      g.lineWidth = s.wide ?? 1.5;
      g.lineCap = 'round';
      g.stroke(p);
    }
  }
  return c;
}
