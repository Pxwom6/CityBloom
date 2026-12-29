import {
  BufferAttribute,
  Color,
  Group,
  IcosahedronGeometry,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  Quaternion,
  Vector3,
  type BufferGeometry,
} from 'three';
import { prefersReducedMotion, type Quality } from '../../client/settings';
import { HOUSE, onLot, onMap, STEP, WATER, type Lot } from '../../home/plot';
import { Ride, wade } from '../../home/ride';
import type { CivicData } from '../../sim/protocol';
import { buildingYaw } from '../buildings';
import { closeBy, Crowd } from '../crowd';
import { solidGeometry } from '../dig/bunch';
import { Soup } from '../dig/soup';
import { FarOff, mayorsFlag } from '../farOff';
import type { LifeFrame } from '../life';
import { Pond, type Duck } from './ducks';

/**
 * What moves about the mayor's house: the ducks (the town's own, and one for every friend who has rung the bell, in a
 * hat), somebody on the slide, a splash, and the dust when it is put straight. A handful of small things in four draws,
 * and none from further off than one can see a duck.
 */

/** Seen from no further than this (m). */
const SEEN = 420;
/** How high its ridge is (m). */
const ROOF = 8;
/** So much larger than a duck they are, for one to be seen at all from up there. */
const SIZE = 1.35;
/** The town's own, with the pond: their colours, and their numbers, which are nobody's. */
const TOWNS = [
  { of: -1, c: '#fdf9ee' },
  { of: -2, c: '#f7cf46' },
  { of: -3, c: '#a9774c' },
];
const DROPS: Record<Quality, number> = { phone: 26, low: 20, medium: 40, high: 60 };

interface Drop {
  at: Vector3;
  v: Vector3;
  /** Seconds it has left, and had. */
  left: number;
  long: number;
  size: number;
  /** Falls (water), or hangs and swells (dust). */
  dust: boolean;
}

/** So many can be on the slide at once, and so far apart (s): what comes after that is let go. */
const RIDERS = 4;
const APART = 0.75;
/** Nobody has looked for so long (ms): whoever was to come down then has done so. */
const STALE = 2500;

interface Rider {
  ride: Ride;
  shirt: Color;
  /** Still to wait at the top (s); how long they have been down; and when they were told of (page clock, ms). */
  wait: number;
  after: number;
  at: number;
  begun: boolean;
  /** Somebody who is drawn already: a friend on foot. */
  foot: boolean;
}

export class HomeEffects {
  readonly group = new Group();
  /** Its flag, for whoever looks from high up. */
  readonly mark = new FarOff(mayorsFlag(), 85, true);
  quality: Quality = 'high';
  house: CivicData | null = null;
  lot: Lot | null = null;
  readonly pond = new Pond();
  private readonly bodies: InstancedMesh;
  private readonly bits: InstancedMesh;
  private readonly hats: InstancedMesh;
  private readonly spray: InstancedMesh;
  private readonly crowd = new Crowd(RIDERS, 0);
  private drops: Drop[] = [];
  /** Whoever is on their way down, the first of them first, and what they have on. */
  private riders: Rider[] = [];
  /** How far off the camera is (m). */
  private off = Infinity;
  private time = 0;
  private straight = 0;
  private asked = true;

  constructor(private readonly colourOf: (id: number) => string) {
    const mat = new MeshLambertMaterial({ vertexColors: true });
    const some = (g: BufferGeometry, name: string, n = 16) => {
      const m = new InstancedMesh(g, mat, n);
      m.instanceColor = new InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3);
      m.count = 0;
      m.frustumCulled = false;
      m.name = name;
      this.group.add(m);
      return m;
    };
    this.bodies = some(solidGeometry(body()), 'home-ducks');
    this.bits = some(solidGeometry(bits()), 'home-duck-bits');
    this.hats = some(solidGeometry(hat()), 'home-duck-hats');
    this.bodies.castShadow = true;
    const ball = new IcosahedronGeometry(1, 1);
    const white = new Float32Array(ball.getAttribute('position').count * 3).fill(1);
    ball.setAttribute('color', new BufferAttribute(white, 3));
    this.spray = some(ball, 'home-spray', 64);
    this.group.add(this.crowd.group);
  }

  /** The city's buildings have changed: here is the house now, if there is one. */
  look(house: CivicData | null): void {
    this.house = house;
    this.asked = true;
  }

  private again(): void {
    this.asked = false;
    const c = this.house;
    const was = this.lot;
    this.lot = c && { x: c.x, y: c.y, z: c.z, yaw: buildingYaw(c) };
    const home = c?.home;
    if (!home || !this.lot) return void this.pond.house([]);
    const friends = home.ducks.map((id) => id);
    this.pond.house(home.did.includes('pond') ? [...TOWNS.map((d) => d.of), ...friends] : []);
    if (was && was.x === this.lot.x && was.z === this.lot.z && home.straight > this.straight) this.dust();
    this.straight = home.straight;
  }

  // ---- what happens

  /** Somebody comes down the slide, seen from the map; `landed`: when they do, and how far off that is. */
  slide(shirt: string, landed: (pond: boolean, off: number) => void, foot = false): void {
    const { riders } = this;
    const home = this.house?.home;
    if (!home || riders.length >= RIDERS) return;
    if (this.asked) this.again();
    const ride = new Ride(this.lot!, home);
    ride.onLand = () => {
      this.landed();
      landed(home.did.includes('pond'), this.off);
    };
    // (Never two on one spot: the next waits till the last one is on their way.)
    const wait = foot ? 0 : Math.max(0, ...riders.map((r) => (r.foot ? 0 : APART + r.wait - r.ride.time)));
    riders.push({ ride, shirt: new Color(shirt), wait, after: 0, at: performance.now(), begun: false, foot });
  }

  /** Somebody has come down off the slide, whoever drew them: a splash, or some grass. */
  landed(): void {
    const home = this.house?.home;
    if (!home || !this.lot) return;
    const p = new Ride(this.lot, home).end;
    const wet = home.did.includes('pond');
    const l = onLot(this.lot, p.x, p.z);
    if (wet) this.pond.splash(l.x, l.z);
    const n = Math.round(DROPS[this.quality] * (wet ? 1 : 0.3));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random();
      const v = wet ? 1.2 + Math.random() * 2 : 0.8 + Math.random();
      const up = wet ? 3 + Math.random() * 3.4 : 1.6 + Math.random();
      this.throw(p.x, p.y + 0.2, p.z, [Math.cos(a) * v, up, Math.sin(a) * v], wet ? WET[i % WET.length]! : GREEN, 1.1, wet ? 0.13 : 0.07); // prettier-ignore
    }
  }

  /** The builder has been: dust all round it. */
  private dust(): void {
    const { lot } = this;
    if (!lot) return;
    const n = Math.min(40, DROPS[this.quality]);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const [u, v] = [HOUSE.x + Math.cos(a) * 5, HOUSE.z + Math.sin(a) * 4.6];
      const p = onMap(lot, u, v);
      const q = onMap(lot, u + Math.cos(a) * 1.6, v + Math.sin(a) * 1.6);
      this.throw(p.x, lot.y + 0.4 + Math.random() * 0.8, p.z, [q.x - p.x, 0.7 + Math.random(), q.z - p.z], DUST, 1.3, 0.75 + Math.random() * 0.5, true); // prettier-ignore
    }
  }

  private throw(
    x: number,
    y: number,
    z: number,
    v: [number, number, number],
    c: Color,
    long: number,
    size: number,
    dust = false,
  ): void {
    if (this.drops.length >= 64) return;
    this.spray.setColorAt(this.drops.length, c);
    this.drops.push({ at: new Vector3(x, y, z), v: new Vector3(...v), left: long, long, size, dust });
    this.colours.push(c);
  }
  private colours: Color[] = [];

  /** How far down in the pond's water somebody stands who is there on foot (m). */
  deep(x: number, y: number, z: number): number {
    return this.lot && this.house?.home?.did.includes('pond') ? wade(this.lot, x, y, z) : 0;
  }

  // ---- a frame

  update(f: LifeFrame): void {
    if (this.asked) this.again();
    const dt = Math.min(0.05, Math.max(0, f.time - this.time));
    this.time = f.time;
    const { lot, house } = this;
    this.off = lot ? f.camera.position.distanceTo(TMP.set(lot.x, lot.y, lot.z)) : Infinity;
    if (lot) {
      const roof = onMap(lot, HOUSE.x, HOUSE.z);
      this.mark.group.position.set(roof.x, lot.y + ROOF, roof.z);
      this.mark.update(f.camera.position, f.time, f.night, prefersReducedMotion());
    } else this.mark.group.visible = false;
    const far = this.off > SEEN;
    this.group.visible = !far;
    if (far || !house?.home) return void (this.riders.length = 0);
    const calm = prefersReducedMotion();
    this.swim(dt, calm);
    this.ride(dt);
    this.fly(dt);
  }

  private swim(dt: number, calm: boolean): void {
    const { pond, lot, house } = this;
    const { did, ducks } = house!.home!;
    let guest: { x: number; z: number } | null = null;
    if (closeBy.on) {
      const p = onLot(lot!, closeBy.x, closeBy.z);
      const off = Math.hypot((p.x - WATER.x) / WATER.rx, (p.z - WATER.z) / WATER.rz);
      if (off > 1.05 && off < 2.6) guest = p;
    }
    if (did.includes('pond')) pond.step(calm ? dt * 0.4 : dt, guest);
    let [n, hats] = [0, 0];
    const put = (d: Omit<Duck, 'of'>, of: number, c: string) => {
      if (n >= 16) return;
      const p = onMap(lot!, d.x, d.z);
      TURN.setFromAxisAngle(UP, lot!.yaw - d.way);
      if (d.dips) TURN.multiply(DIP.setFromAxisAngle(ACROSS, -1.25 * d.dips));
      AT.compose(TMP.set(p.x, lot!.y + d.y - d.dips * 0.1, p.z), TURN, BIG);
      this.bodies.setMatrixAt(n, AT);
      this.bits.setMatrixAt(n, AT);
      this.bodies.setColorAt(n, TINT.set(c));
      n++;
      if (of > 0) this.hats.setMatrixAt(hats++, AT);
    };
    if (did.includes('pond'))
      for (const d of pond.ducks) put(d, d.of, TOWNS.find((t) => t.of === d.of)?.c ?? this.colourOf(d.of));
    // No pond yet: they sit in a row at the door, and look from one side to the other.
    else
      ducks.forEach((of, k) => {
        const t = this.time * 0.4 + of * 1.7;
        const looks = calm ? 0 : Math.sin(t) > 0.55 ? 0.5 : Math.sin(t) < -0.6 ? -0.5 : 0;
        const row = Math.floor(k / 4);
        put({ x: STEP.x + 1.5 + (k % 4) * 1.05, z: STEP.z - 0.1 - row * 0.9, y: 0.06, way: -Math.PI / 2 + looks, dips: 0 }, of, this.colourOf(of)); // prettier-ignore
      });
    for (const m of [this.bodies, this.bits]) {
      m.count = n;
      m.visible = n > 0;
      m.instanceMatrix.needsUpdate = true;
    }
    this.bodies.instanceColor!.needsUpdate = true;
    this.hats.count = hats;
    this.hats.visible = hats > 0;
    this.hats.instanceMatrix.needsUpdate = true;
  }

  private ride(dt: number): void {
    const { crowd } = this;
    const now = performance.now();
    crowd.begin();
    this.riders = this.riders.filter((r) => {
      if (!r.begun && now - r.at > STALE) return false;
      r.begun = true;
      r.wait -= dt;
      if (r.wait > 0) return true;
      const at = r.ride.on(dt);
      if (r.ride.done) r.after += dt;
      if (r.foot) return !r.ride.done;
      // (Then they stand there, dripping, and are off home.)
      const size = Math.min(1, Math.max(0, (1.6 - r.after) / 0.25));
      crowd.add(at.x, at.y, at.z, -at.heading, r.shirt, 0, size, r.ride.sits ? -0.85 : 0);
      return size > 0;
    });
    crowd.end(this.time);
  }

  private fly(dt: number): void {
    const { drops, spray } = this;
    let n = 0;
    for (let i = 0; i < drops.length; i++) {
      const d = drops[i]!;
      d.left -= dt;
      if (d.left <= 0 || (!d.dust && d.at.y < this.lot!.y)) continue;
      if (d.dust) d.v.multiplyScalar(Math.exp(-dt * 1.6));
      else d.v.y -= 12 * dt;
      d.at.addScaledVector(d.v, dt);
      const t = 1 - d.left / d.long;
      const size = d.size * (d.dust ? Math.sin(Math.min(1, t * 1.15 + 0.12) * Math.PI) : 1 - t * 0.5);
      AT.compose(d.at, STILL, TMP.setScalar(Math.max(0.001, size)));
      spray.setMatrixAt(n, AT);
      spray.setColorAt(n, this.colours[i]!);
      drops[n] = d;
      this.colours[n++] = this.colours[i]!;
    }
    drops.length = this.colours.length = n;
    spray.count = n;
    spray.visible = n > 0;
    if (!n) return;
    spray.instanceMatrix.needsUpdate = true;
    spray.instanceColor!.needsUpdate = true;
  }

  /** For the tests: the ducks that are drawn, and whether somebody is on the slide. */
  get state(): { ducks: number; hats: number; rider: boolean; riders: number; drops: number } {
    const riders = this.riders.filter((r) => !r.foot).length;
    const { bodies, hats, drops } = this;
    return { ducks: bodies.count, hats: hats.count, rider: riders > 0, riders, drops: drops.length };
  }
}

const [TMP, UP, ACROSS] = [new Vector3(), new Vector3(0, 1, 0), new Vector3(0, 0, 1)];
const BIG = new Vector3(SIZE, SIZE, SIZE);
const [AT, TURN, DIP, STILL] = [new Matrix4(), new Quaternion(), new Quaternion(), new Quaternion()];
const TINT = new Color();
const WET = ['#dff4fb', '#a9ddf0', '#7cc8e6', '#ffffff'].map((c) => new Color(c));
const GREEN = new Color('#77b255');
const DUST = new Color('#e9e0d0');

/** A duck, facing +x: what of it is its own colour. */
function body(): Soup {
  const s = new Soup();
  const w = new Color('#ffffff');
  const shade = new Color('#e6e6e6');
  s.egg([0, 0.12, 0], [0.36, 0.2, 0.23], w, 9, 5);
  s.egg([-0.36, 0.24, 0], [0.13, 0.09, 0.08], shade, 6, 4);
  s.egg([0.25, 0.42, 0], [0.16, 0.16, 0.15], w, 8, 5);
  s.pipe([0.17, 0.18, 0], [0.24, 0.38, 0], 0.11, w, 7, 0.1);
  for (const z of [-1, 1]) s.egg([-0.06, 0.18, z * 0.19], [0.22, 0.11, 0.06], shade, 7, 4);
  return s;
}

/** Its bill and its eyes. */
function bits(): Soup {
  const s = new Soup();
  s.egg([0.43, 0.39, 0], [0.1, 0.035, 0.075], new Color('#f08a24'), 7, 4);
  for (const z of [-1, 1]) s.egg([0.36, 0.46, z * 0.09], [0.03, 0.035, 0.025], new Color('#26262c'), 5, 4);
  return s;
}

/** A top hat, for calling on the mayor in. */
function hat(): Soup {
  const s = new Soup();
  const [black, band] = [new Color('#2d2f3a'), new Color('#ffd34d')];
  s.lathe([0.24, 0.55, 0], [[0.2, 0], [0.2, 0.025], [0.115, 0.03]], 10, black); // prettier-ignore
  s.lathe([0.24, 0.55, 0], [[0.12, 0.03], [0.12, 0.09]], 10, band); // prettier-ignore
  s.lathe([0.24, 0.55, 0], [[0.115, 0.09], [0.125, 0.27], [0, 0.27]], 10, black); // prettier-ignore
  return s;
}
