import {
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  Quaternion,
  Vector3,
  type BufferGeometry,
} from 'three';
import { myColour } from '../client/profile';
import { accentOf, myLook, PLAIN, sameLook, type Look } from '../look/look';
import { Person } from '../look/person';
import { HAIR_DYES, HATS, SKINS, SUITS } from '../look/wardrobe';
import type { CloseBy } from '../render/crowd';
import { withColours } from '../render/geom';
import { SHIRTS, type Walker } from '../render/pedestrians';
import type { Blobs } from './blobs';
import type { Face } from './mirrors';
import { limbs, WAVE, type Limbs, type Stance } from './limbs';
import { PlainFolk } from './plain';
import { BODY, personParts, type PersonParts } from './toys';

export { limbs, WAVE, type Limbs, type Stance } from './limbs';

const fresh = (): Limbs => ({ armL: 0, armR: 0, out: 0, outL: 0, legL: 0, legR: 0, bob: 0, lean: 0 });

/** The player's own figure: what they have on, and their colour (`color`: the one the room gave them). */
export const myself = (color?: number | null): { look: Look; shirt: string } => ({
  look: myLook(),
  shirt: myColour(color),
});

/** Somebody who plays: the one whose page it is, or a friend, in whatever they have on (`look/person.ts`). */
export class Figure {
  readonly group = new Group();
  private person: Person;
  private readonly pose = fresh();

  constructor(who: { shirt: string; look?: Look }) {
    this.person = new Person(who.look ?? PLAIN, who.shirt);
    this.group.add(this.person.group);
    this.group.name = 'street-self';
  }

  /** Into something else, in the same place. */
  wear(look: Look, shirt: string): boolean {
    const was = this.person;
    if (shirt === was.mine && sameLook(look, was.look)) return false;
    this.person = new Person(look, shirt);
    this.group.add(this.person.group);
    was.dispose();
    return true;
  }

  get look(): Look {
    return this.person.look;
  }
  /** What a mirror shows of them: the colour of what is on their head (or their hair), of their skin and their hair. */
  get face(): Face {
    const { look, mine } = this.person;
    const hair = HAIR_DYES[look.hairDye]!;
    const bare = HATS[look.hat]![0] === 'none' && SUITS[look.suit]![0] === 'none';
    return { cap: bare ? hair : accentOf(look, mine), skin: SKINS[look.skin]!, hair };
  }
  /** How high over their feet their hat ends (m). */
  get crown(): number {
    return this.person.crown;
  }
  get triangles(): number {
    return this.person.triangles;
  }

  set(x: number, y: number, z: number, heading: number, s: Stance): void {
    const l = limbs(s, this.pose);
    const { person: p } = this;
    this.group.position.set(x, y + l.bob, z);
    // (Half out of a window all of them is tipped over, and their head holds itself half upright.)
    const aside = s.aside ?? 0;
    this.group.rotation.set(aside, -heading, this.group.rotation.z);
    p.joint('head', 0, -aside / 2);
    p.lean(l.lean);
    p.joint('legL', l.legR);
    p.joint('legR', l.legL);
    // (Theirs is on the right of a body that faces north: the look's `armL` is at +x.)
    p.joint('armL', l.armR, l.out);
    p.joint('armR', l.armL, l.outL);
    p.moved({ speed: s.speed, air: !!s.air, sit: !!s.sit, time: s.still ? 0 : s.time });
  }

  /** At the wheel after dark, in the light of what is on the dashboard (0 to 1): one still sees who drives. */
  glow(k: number): void {
    this.person.glow(k);
  }

  dispose(): void {
    this.person.dispose();
  }
}

/** Somebody on the pavement, or strolling about a park or a zoo. */
type Passer = Pick<Walker, 'id' | 'x' | 'y' | 'z' | 'heading' | 'shirt' | 'indoors'> &
  Partial<Pick<CloseBy, 'size' | 'lift' | 'sits'>>;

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
  /** Near enough to be drawn as they are from close to. */
  close: boolean;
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
/**
 * So many of them, the nearest to the camera, and none further off from it than this (m), are drawn as they are from close
 * to: 1,750 triangles each. Whoever else there is has the same body, plainer (`PlainFolk`): 330, and one call for all of them.
 */
export const CLOSE_TO = { phone: { most: 6, within: 12 }, else: { most: 60, within: 40 } };
/** (Whoever is one of those stays one for so much longer, or they would change on every step; and one comes in later.) */
const STAYS = 1.15;
const HAIR = ['#2c2320', '#5b3a24', '#8a5a2b', '#c99a4b', '#a9a39c', '#7a2f1d'].map((c) => new Color(c));
const HOP = 0.42;

/**
 * How far somebody is from the camera that looks at the player (m). Whoever is behind it, or beside it out of the picture (60
 * degrees off; a phone on its side shows 50), isn't seen, and is as good as far off.
 */
function lookedAt(
  w: { x: number; z: number },
  cam: { x: number; z: number } | null,
  eye: { x: number; z: number },
) {
  if (!cam) return Math.hypot(w.x - eye.x, w.z - eye.z);
  const [dx, dz] = [w.x - cam.x, w.z - cam.z];
  const [ex, ez] = [eye.x - cam.x, eye.z - cam.z];
  const off = Math.hypot(dx, dz);
  return off + (dx * ex + dz * ez < 0.5 * off * Math.hypot(ex, ez) ? NEAR : 0);
}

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
  readonly plain = new PlainFolk(MOST);
  /** On a phone. */
  few = false;
  /** How far off each of them was this frame. */
  private readonly far: number[] = [];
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
      shirt: withColours(mesh(shirt, 'shirt')),
      hair: withColours(mesh(hair, 'hair')),
      armL: mesh(arm, 'armL'),
      armR: mesh(arm, 'armR'),
      legL: mesh(leg, 'legL'),
      legR: mesh(leg, 'legR'),
    };
    this.group.add(this.plain.mesh);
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
    /** Whoever strolls about a park or a zoo near by (`closeBy`). */
    strollers: readonly Passer[],
    eye: { x: number; z: number },
    me: Coming,
    dt: number,
    time: number,
    blobs: Blobs,
    cam: { x: number; z: number } | null = null,
  ): void {
    this.frame++;
    this.n = 0;
    const { most, within } = CLOSE_TO[this.few ? 'phone' : 'else'];
    // (By where they were a moment ago, which is as good: nobody runs.)
    const { far } = this;
    far.sort((a, b) => a - b);
    // Nearer than the last of the nearest is near enough to be one of them, and whoever is the last is still one.
    const [comes, stays] = [Math.min(within, far[most - 1] ?? Infinity), Math.min(within * STAYS, far[most] ?? Infinity)]; // prettier-ignore
    far.length = 0;
    for (let i = 0; i < walkers.length + strollers.length; i++) {
      const w = walkers[i] ?? strollers[i - walkers.length]!;
      if (this.n + this.plain.n >= MOST) break;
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
          close: false,
        };
        this.known.set(w.id, k);
      }
      // (Whoever isn't drawn, for they stand before the player, takes nobody's turn.)
      const off = lookedAt(w, cam, eye) + (k.shown < 0.5 ? NEAR : 0);
      far.push(off);
      k.close = off < (k.close ? stays : comes);
      const d = Math.hypot(w.x - k.x, w.z - k.z);
      if (dt > 0) k.speed += ((d < 2 ? d / dt : 0) - k.speed) * Math.min(1, dt / 0.12);
      if (d < 2) k.gone += d;
      k.x = w.x;
      k.z = w.z;
      k.seen = this.frame;
      if (!w.sits) this.stepAside(w, k, me, dt);
      // A wave that was asked for starts when its little wait is over.
      if (k.wave > -5) k.wave = k.wave < 0 && k.wave + dt >= 0 ? 0 : k.wave + dt;
      if (k.wave > WAVE) k.wave = -9;
      const waving = k.wave >= 0;
      const heading = waving && !w.sits ? Math.atan2(me.z - w.z, me.x - w.x) : w.heading;
      const inView = cam && blocks(w.x + k.ox, w.z + k.oz, cam, me) ? 0 : 1;
      k.shown += (inView - k.shown) * (1 - Math.exp(-dt / 0.09));
      const size = (w.size ?? 1) * (1 - (w.indoors ?? 0)) * (k.shown > 0.97 ? 1 : k.shown);
      // (Whoever waits in a queue hops up and down; on the way their legs do it.)
      const up = k.speed < 0.4 ? (w.lift ?? 0) : 0;
      const lift = k.hop >= 0 ? Math.sin((k.hop / HOP) * Math.PI) * 0.45 : up;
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
          sit: w.sits,
          wave: k.wave,
          time: time + w.id,
        },
        !k.close,
      );
      if (size > 0.02 && !w.sits)
        blobs.add(w.x + k.ox, w.y, w.z + k.oz, heading, 0.34 * size, 0.36 * size, 0, lift);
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
    plain = false,
  ): void {
    if (this.n >= MOST || size <= 0.02) return;
    const l = limbs(s, this.pose);
    const hair = HAIR[id % HAIR.length]!;
    if (plain) return this.plain.add(x, y + l.bob + lift, z, heading, size, shirt, hair, l);
    const m = this.meshes;
    const i = this.n++;
    this.q.setFromAxisAngle(UP, -heading);
    this.p.set(x, y + l.bob + lift, z);
    this.whole.compose(this.p, this.q, this.one.setScalar(size));
    this.q2.setFromAxisAngle(ACROSS, -l.lean);
    this.body.multiplyMatrices(this.whole, this.limb.makeRotationFromQuaternion(this.q2));
    for (const k of ['rest', 'shirt', 'hair'] as const) m[k].setMatrixAt(i, this.body);
    m.shirt.setColorAt(i, shirt);
    m.hair.setColorAt(i, hair);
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
    this.plain.end();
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
