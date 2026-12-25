import {
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  Quaternion,
  Vector3,
  type BufferGeometry,
} from 'three';
import { OUTFIT } from '../client/profile';
import { SHIRTS, type Walker as Passer } from '../render/pedestrians';
import type { Blobs } from './blobs';
import { BODY, capShape, packShape, personParts, type PersonParts } from './toys';

/** How somebody holds themselves this frame. */
export interface Stance {
  /** Metres walked (their legs go by it) and how fast they go (m/s). */
  gone: number;
  speed: number;
  /** Up in the air, or sitting. */
  air?: boolean;
  sit?: boolean;
  /** Sitting, how far forward their legs go (radians). */
  legs?: number;
  /** Seconds into a wave, or less than nothing. */
  wave: number;
  /** Seconds of the page's clock, for standing about (0: stand like a post). */
  time: number;
}

export interface Limbs {
  armL: number;
  armR: number;
  /** The right arm held out to the side as it waves. */
  out: number;
  legL: number;
  legR: number;
  bob: number;
  lean: number;
}

const STRIDE = 1.55;
export const WAVE = 1.5;

/** Where the limbs are: swings from the hip and the shoulder (radians, forward positive), a bob and a lean. */
export function limbs(s: Stance, out: Limbs): Limbs {
  const run = Math.min(1, s.speed / 5.6);
  const go = Math.min(1, s.speed / 1.2);
  const step = (s.gone / (STRIDE * (0.8 + 0.5 * run))) * Math.PI;
  const swing = Math.sin(step) * go;
  out.legL = swing * (0.5 + 0.45 * run);
  out.legR = -out.legL;
  out.armL = -swing * (0.45 + 0.6 * run);
  out.armR = swing * (0.45 + 0.6 * run);
  out.out = 0;
  out.bob = Math.abs(Math.cos(step)) * go * (0.025 + 0.05 * run);
  out.lean = run * 0.16;
  if (go < 0.05 && s.time) {
    out.bob = Math.sin(s.time * 1.9) * 0.006;
    out.armL = out.armR = Math.sin(s.time * 1.3) * 0.04;
  }
  if (s.air) {
    [out.legL, out.legR, out.armL, out.armR] = [0.65, -0.45, -1.1, 1.15];
    out.lean = 0.1;
  }
  if (s.sit) {
    const legs = s.legs ?? 1.5;
    [out.legL, out.legR, out.armL, out.armR] = [legs, legs, 1.05, 1.05];
    out.lean = out.bob = 0;
  }
  if (s.wave >= 0 && s.wave < WAVE) {
    const up = Math.min(1, s.wave / 0.18, (WAVE - s.wave) / 0.2);
    out.armR = out.armR * (1 - up) + 2.75 * up;
    out.out = (0.25 + 0.4 * Math.sin(s.wave * 13)) * up;
  }
  return out;
}

const fresh = (): Limbs => ({ armL: 0, armR: 0, out: 0, legL: 0, legR: 0, bob: 0, lean: 0 });

/** The player, as they are seen from behind: cap, rucksack and all. */
export class Figure {
  readonly group = new Group();
  private readonly body = new Group();
  private readonly parts: Record<'armL' | 'armR' | 'legL' | 'legR', Mesh>;
  private readonly made: { geo: BufferGeometry[]; mat: MeshLambertMaterial[] } = { geo: [], mat: [] };
  private readonly pose = fresh();

  constructor(colours: { cap: string; shirt: string }) {
    const p = personParts(OUTFIT.trousers, OUTFIT.skin, OUTFIT.shoes);
    const paint = (c: string) => {
      const m = new MeshLambertMaterial({ vertexColors: true, color: new Color(c) });
      this.made.mat.push(m);
      return m;
    };
    const plain = paint('#ffffff');
    const shirt = paint(colours.shirt);
    const cap = paint(colours.cap);
    const mesh = (g: BufferGeometry, m: MeshLambertMaterial, to: Group = this.body) => {
      const o = new Mesh(g, m);
      o.castShadow = true;
      this.made.geo.push(g);
      to.add(o);
      return o;
    };
    mesh(p.rest, plain);
    mesh(p.shirt, shirt);
    mesh(p.hair, paint(OUTFIT.hair));
    mesh(capShape(), cap);
    mesh(packShape(), paint(OUTFIT.pack));
    this.parts = {
      armL: mesh(p.arm, plain),
      armR: mesh(p.arm, plain),
      legL: mesh(p.leg, plain, this.group),
      legR: mesh(p.leg, plain, this.group),
    };
    this.parts.armL.position.set(0, BODY.shoulder, -BODY.arms);
    this.parts.armR.position.set(0, BODY.shoulder, BODY.arms);
    this.parts.legL.position.set(0, BODY.hip, -BODY.apart);
    this.parts.legR.position.set(0, BODY.hip, BODY.apart);
    this.group.add(this.body);
    this.group.name = 'street-self';
  }

  set(x: number, y: number, z: number, heading: number, s: Stance): void {
    const l = limbs(s, this.pose);
    this.group.position.set(x, y + l.bob, z);
    this.group.rotation.y = -heading;
    this.body.rotation.z = -l.lean;
    this.parts.legL.rotation.z = l.legL;
    this.parts.legR.rotation.z = l.legR;
    this.parts.armL.rotation.z = l.armL;
    this.parts.armR.rotation.set(l.out, 0, l.armR);
  }

  /** At the wheel after dark, in the light of what is on the dashboard (0 to 1): one still sees who drives. */
  glow(k: number): void {
    for (const m of this.made.mat) {
      const { r, g, b } = m.color;
      // (Their face and hands are painted on what is white, and need less.)
      const much = k * (r + g + b > 2.9 ? 0.07 : 0.3);
      m.emissive.setRGB(r * much, g * much * 0.85, b * much * 0.7);
    }
  }

  dispose(): void {
    for (const g of new Set(this.made.geo)) g.dispose();
    for (const m of this.made.mat) m.dispose();
  }
}

/** Who else is on the pavements, near enough to see their legs go. */
interface Neighbour {
  x: number;
  z: number;
  gone: number;
  speed: number;
  /** Out of the way of the player: how far (m), and which way. */
  ox: number;
  oz: number;
  /** Seconds into a hop aside and into a wave back (less than nothing: neither). */
  hop: number;
  wave: number;
  seen: number;
  /** Drawn, 0 to 1: less while they stand between the camera and the player. */
  shown: number;
}

/** What makes people step aside: the player, on foot or at the wheel. */
export interface Coming {
  x: number;
  z: number;
  heading: number;
  /** Metres a second along it. */
  speed: number;
  half: number;
  wide: number;
}

const NEAR = 85;
const MOST = 220;
const HAIR = ['#2c2320', '#5b3a24', '#8a5a2b', '#c99a4b', '#a9a39c', '#7a2f1d'].map((c) => new Color(c));
const HOP = 0.42;

/** Everybody else out on foot, drawn close up while the player is down among them (render/pedestrians.ts moves them). */
export class Townsfolk {
  readonly group = new Group();
  private readonly meshes: Record<
    'rest' | 'shirt' | 'hair' | 'armL' | 'armR' | 'legL' | 'legR',
    InstancedMesh
  >;
  private readonly parts: PersonParts;
  private readonly mat = new MeshLambertMaterial({ vertexColors: true });
  private readonly known = new Map<number, Neighbour>();
  private frame = 0;
  private readonly pose = fresh();
  private readonly body = new Matrix4();
  private readonly whole = new Matrix4();
  private readonly limb = new Matrix4();
  private readonly q = new Quaternion();
  private readonly q2 = new Quaternion();
  private readonly p = new Vector3();
  private readonly one = new Vector3(1, 1, 1);
  private n = 0;
  /** People who hopped out of the way since last asked (a small sound). */
  hopped = 0;

  constructor() {
    this.parts = personParts('#3a4150', '#dfae88', '#2e3138');
    const mesh = (g: BufferGeometry, name: string) => {
      const m = new InstancedMesh(g, this.mat, MOST);
      m.frustumCulled = false;
      m.castShadow = true;
      m.name = `street-people-${name}`;
      m.count = 0;
      this.group.add(m);
      return m;
    };
    const { rest, shirt, hair, arm, leg } = this.parts;
    this.meshes = {
      rest: mesh(rest, 'rest'),
      shirt: mesh(shirt, 'shirt'),
      hair: mesh(hair, 'hair'),
      armL: mesh(arm, 'armL'),
      armR: mesh(arm, 'armR'),
      legL: mesh(leg, 'legL'),
      legR: mesh(leg, 'legR'),
    };
  }

  /** The player waved: whoever is near waves back. */
  greet(x: number, z: number): number {
    let n = 0;
    for (const k of this.known.values())
      if (Math.hypot(k.x - x, k.z - z) < 14 && k.wave < 0) {
        k.wave = -0.0001 - 0.25 - n * 0.12;
        n++;
      }
    return n;
  }

  update(
    walkers: readonly Passer[],
    eye: { x: number; z: number },
    me: Coming,
    dt: number,
    time: number,
    blobs: Blobs,
    cam: { x: number; z: number } | null = null,
  ): void {
    this.frame++;
    this.n = 0;
    for (const w of walkers) {
      if (this.n >= MOST) break;
      if (Math.abs(w.x - eye.x) > NEAR || Math.abs(w.z - eye.z) > NEAR) continue;
      let k = this.known.get(w.id);
      if (!k) {
        k = {
          x: w.x,
          z: w.z,
          gone: w.id * 0.7,
          speed: 0,
          ox: 0,
          oz: 0,
          hop: -1,
          wave: -9,
          seen: 0,
          shown: 1,
        };
        this.known.set(w.id, k);
      }
      const d = Math.hypot(w.x - k.x, w.z - k.z);
      if (dt > 0) k.speed += ((d < 2 ? d / dt : 0) - k.speed) * Math.min(1, dt / 0.12);
      if (d < 2) k.gone += d;
      k.x = w.x;
      k.z = w.z;
      k.seen = this.frame;
      this.stepAside(w, k, me, dt);
      // A wave that was asked for starts when its little wait is over.
      if (k.wave > -5) k.wave = k.wave < 0 && k.wave + dt >= 0 ? 0 : k.wave + dt;
      if (k.wave > WAVE) k.wave = -9;
      const waving = k.wave >= 0;
      const heading = waving ? Math.atan2(me.z - w.z, me.x - w.x) : w.heading;
      const inView = cam && blocks(w.x + k.ox, w.z + k.oz, cam, me) ? 0 : 1;
      k.shown += (inView - k.shown) * (1 - Math.exp(-dt / 0.09));
      const size = (1 - (w.indoors ?? 0)) * (k.shown > 0.97 ? 1 : k.shown);
      const lift = k.hop >= 0 ? Math.sin((k.hop / HOP) * Math.PI) * 0.45 : 0;
      this.put(
        w.x + k.ox,
        w.y,
        w.z + k.oz,
        heading,
        size,
        lift,
        w.shirt ?? SHIRTS[w.id % SHIRTS.length]!,
        w.id,
        {
          gone: k.gone,
          speed: waving ? 0 : k.speed,
          air: lift > 0.05,
          wave: k.wave,
          time: time + w.id,
        },
      );
      if (size > 0.02) blobs.add(w.x + k.ox, w.y, w.z + k.oz, heading, 0.34 * size, 0.36 * size, 0, lift);
    }
    if (this.frame % 240 === 0)
      for (const [id, k] of this.known) if (k.seen < this.frame - 200) this.known.delete(id);
  }

  /** A person who isn't on the pavement's lines (a driver who has got out). */
  put(
    x: number,
    y: number,
    z: number,
    heading: number,
    size: number,
    lift: number,
    shirt: Color,
    id: number,
    s: Stance,
  ): void {
    if (this.n >= MOST || size <= 0.02) return;
    const l = limbs(s, this.pose);
    const m = this.meshes;
    const i = this.n++;
    this.q.setFromAxisAngle(UP, -heading);
    this.p.set(x, y + l.bob + lift, z);
    this.whole.compose(this.p, this.q, this.one.setScalar(size));
    this.q2.setFromAxisAngle(ACROSS, -l.lean);
    this.body.multiplyMatrices(this.whole, this.limb.makeRotationFromQuaternion(this.q2));
    for (const k of ['rest', 'shirt', 'hair'] as const) m[k].setMatrixAt(i, this.body);
    m.shirt.setColorAt(i, shirt);
    m.hair.setColorAt(i, HAIR[id % HAIR.length]!);
    const hang = (mesh: InstancedMesh, on: Matrix4, y0: number, z0: number, swing: number, out = 0) => {
      this.q2.setFromAxisAngle(ACROSS, swing);
      if (out) this.q2.premultiply(TIP.setFromAxisAngle(AHEAD, out));
      this.limb.makeRotationFromQuaternion(this.q2).setPosition(0, y0, z0);
      mesh.setMatrixAt(i, this.limb.premultiply(on));
    };
    hang(m.armL, this.body, BODY.shoulder, -BODY.arms, l.armL);
    hang(m.armR, this.body, BODY.shoulder, BODY.arms, l.armR, l.out);
    hang(m.legL, this.whole, BODY.hip, -BODY.apart, l.legL);
    hang(m.legR, this.whole, BODY.hip, BODY.apart, l.legR);
  }

  end(): void {
    for (const m of Object.values(this.meshes)) {
      m.count = this.n;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }

  /** Out of the way of a car that is coming, with a hop; round the player on foot, with a step. */
  private stepAside(w: Passer, k: Neighbour, me: Coming, dt: number): void {
    const dx = w.x - me.x;
    const dz = w.z - me.z;
    const c = Math.cos(me.heading);
    const s = Math.sin(me.heading);
    const along = (dx * c + dz * s) * (Math.sign(me.speed) || 1);
    const aside = dz * c - dx * s;
    const quick = Math.abs(me.speed);
    const reach = me.half + 0.9 + quick * 0.5;
    const clear = me.wide + 0.6;
    let want = 0;
    if (along > -me.half - 0.5 && along < reach && Math.abs(aside) < clear)
      want = clear + 0.35 - Math.abs(aside);
    const way = aside >= 0 ? 1 : -1;
    const [tx, tz] = [-s * way * want, c * way * want];
    const far = Math.hypot(tx - k.ox, tz - k.oz);
    if (want > 0.5 && k.hop < 0 && far > 0.5 && quick > 2.5) {
      k.hop = 0;
      this.hopped++;
    }
    if (k.hop >= 0 && (k.hop += dt) > HOP) k.hop = -1;
    // Out quickly, back at a stroll.
    const ease = 1 - Math.exp(-dt / (want > 0 ? 0.09 : 0.7));
    k.ox += (tx - k.ox) * ease;
    k.oz += (tz - k.oz) * ease;
  }

  dispose(): void {
    for (const g of Object.values(this.parts)) (g as BufferGeometry).dispose();
    for (const m of Object.values(this.meshes)) m.dispose();
    this.mat.dispose();
  }
}

/** Does somebody at (x, z) stand in the camera's face, or between it and the player? They aren't drawn then. */
function blocks(x: number, z: number, cam: { x: number; z: number }, me: Coming): boolean {
  const dx = me.x - cam.x;
  const dz = me.z - cam.z;
  const long = dx * dx + dz * dz;
  // (Up to a step short of the player: who stands beside them is seen.)
  const t = Math.max(0, Math.min(0.8, ((x - cam.x) * dx + (z - cam.z) * dz) / (long || 1)));
  const off = Math.hypot(x - cam.x - dx * t, z - cam.z - dz * t);
  return off < 0.62 + 0.75 * (1 - t);
}

const UP = new Vector3(0, 1, 0);
const ACROSS = new Vector3(0, 0, 1);
const AHEAD = new Vector3(1, 0, 0);
const TIP = new Quaternion();
