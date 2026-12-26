import {
  BoxGeometry,
  BufferGeometry,
  Color,
  Frustum,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  Sphere,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Quality } from '../client/settings';
import type { ClientWorld } from '../client/world';
import { CIVIC } from '../data/civic';
import { ZOO, type AnimalId } from '../data/zoo';
import type { CivicData } from '../sim/protocol';
import { hourOfDay } from '../sim/time';
import { joinedPieces } from '../sim/world/zooPlan';
import { buildingYaw } from './buildings';
import type { Calm } from './calm';
import { Crowd, SHIRTS } from './crowd';
import { Sent } from './geom';
import type { LifeFrame } from './life';
import { Herd, type Beast } from './zooHerd';
import {
  PENS,
  Way,
  circuitWay,
  type Act,
  type Gait,
  type P3,
  type PenLife,
  type Round,
  type Seat,
} from './zooPens';

/**
 * The zoo come to life (docs/plans/zoo.md): its animals about their day in their enclosures and asleep at night, the
 * visitors on the paths between, a shower running, a bath steaming. What each does is worked out from a clock of its
 * own that stops with the city's; nothing here is the sim's, and nobody's city depends on it.
 */

export interface ZooQuality {
  /** Metres from the camera within which an enclosure's animals are drawn close up, and beyond which not at all. */
  near: number;
  far: number;
  /** Visitors on the paths at most, and drops, puffs and snores. */
  people: number;
  puffs: number;
  shadows: boolean;
}
export const ZOO_QUALITY: Record<Quality, ZooQuality> = {
  phone: { near: 75, far: 480, people: 34, puffs: 40, shadows: false },
  low: { near: 75, far: 520, people: 40, puffs: 40, shadows: false },
  medium: { near: 140, far: 800, people: 70, puffs: 80, shadows: true },
  high: { near: 200, far: 1_100, people: 120, puffs: 120, shadows: true },
};
/** Past this share of the distance they are drawn to, they stand still: nobody can see a leg move from there. */
const STILL = 0.5;
/** Visitors are drawn to here (m). */
const PEOPLE_FAR = 420;
/** Seconds of real time the show's clock may run ahead by for each that passes: at 3× nobody runs. */
const SHOW_MOST = 1.35;
const YOUNG = 0.52;
const TAU = Math.PI * 2;

/** What was drawn last frame (the test API's `getZoo()`). */
export interface ZooStats {
  pens: number;
  animals: number;
  asleep: number;
  people: number;
  draws: number;
  triangles: number;
  ms: number;
}

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v));
const smooth = (v: number): number => {
  const u = clamp01(v);
  return u * u * (3 - 2 * u);
};
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
/** Between two directions, the short way round. */
const turn = (a: number, b: number, t: number): number => {
  const d = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + d * t;
};
const own = (id: number, k: number): number => {
  const v = Math.sin(id * 12.9898 + k * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

/** Those that lie down to sleep; the others shut their eyes where they stand. */
const LIES: ReadonlySet<AnimalId> = new Set<AnimalId>(['elephant', 'giraffe', 'lion', 'panda', 'capybara']);
/** Quick to wave, and to stop again. */
const QUICK: ReadonlySet<AnimalId> = new Set<AnimalId>(['monkey', 'penguin']);

/** One of them: where it belongs, and how far it has got. */
interface One {
  round?: Round;
  way?: Way;
  seat?: Seat;
  /** In the penguins' circuit: its place in the queue. */
  place?: number;
  k: number;
  young: boolean;
  own: number;
  /** Seconds it has been up and about, how fast asleep it is, and how far over on its belly. */
  life: number;
  sleep: number;
  belly: number;
}
interface Pen {
  id: number;
  animal: AnimalId;
  life: PenLife;
  x: number;
  y: number;
  z: number;
  yaw: number;
  cos: number;
  sin: number;
  ones: One[];
  /** Whole, and joined to a gate: a damaged one's animals are staying with the keeper. */
  whole: boolean;
  dist: number;
  shown: boolean;
  near: boolean;
}

/** Drops, steam and splashes: small round things that come and go. */
class Puffs {
  readonly mesh: InstancedMesh;
  private readonly at: Sent;
  private readonly tint: Sent;
  n = 0;
  constructor(
    geo: BufferGeometry,
    readonly max: number,
    name: string,
  ) {
    this.mesh = new InstancedMesh(
      geo,
      new MeshLambertMaterial({ emissive: '#ffffff', emissiveIntensity: 0.18 }),
      max,
    );
    this.mesh.setColorAt(0, new Color(1, 1, 1));
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.name = name;
    this.at = new Sent(this.mesh.instanceMatrix);
    this.tint = new Sent(this.mesh.instanceColor!);
  }
  add(x: number, y: number, z: number, s: number, c: Color, tall = s, yaw = 0): void {
    if (this.n >= this.max || s <= 0) return;
    const i = this.n++;
    this.at.place(i, x, y, z, yaw, 0, 0, s, tall, s);
    this.tint.colour(i * 3, c);
  }
  end(): void {
    this.mesh.count = this.n;
    this.mesh.visible = this.n > 0;
    if (!this.n) return;
    this.at.send();
    this.tint.send();
  }
}
const WATER = new Color('#7fd0f2');
const STEAM = new Color('#ffffff');
const SNORE = new Color('#fffdf2');

/** A letter z, standing up: what a sleeper says. */
function snoreGeometry(): BufferGeometry {
  const bar = (w: number, h: number, x: number, y: number, a = 0) => {
    const g = new BoxGeometry(w, h, 0.16);
    g.rotateZ(a);
    g.translate(x, y, 0);
    return g;
  };
  return mergeGeometries([bar(1, 0.2, 0, 0.5), bar(1, 0.2, 0, -0.5), bar(1.15, 0.2, 0, 0, 0.8)]);
}

/** People keep to the middle of the paths, this far from an enclosure's middle. */
const PATH = 14.95;
/** Where along the square path round an enclosure `s` metres is, and which way it runs there. */
function alongPath(s: number, out: { x: number; z: number; yaw: number }): void {
  const side = 2 * PATH;
  s = ((s % (4 * side)) + 4 * side) % (4 * side);
  const k = Math.floor(s / side);
  const u = s - k * side - PATH;
  const [x, z, yaw] = [
    [u, -PATH, 0],
    [PATH, u, -Math.PI / 2],
    [-u, PATH, Math.PI],
    [-PATH, -u, Math.PI / 2],
  ][k]!;
  out.x = x!;
  out.z = z!;
  out.yaw = yaw!;
}

/** Where somebody stands at a snack stall: at the counter, and round the tables. */
const TABLES: readonly [x: number, z: number, yaw: number][] = [
  [-0.6, -1.4, -1.57],
  [0.8, -1.7, -1.4],
  [4.7, -5.1, -1.6],
  [6, -3.2, 2.7],
  [-4.6, -5.1, -1.5],
  [-3.4, -3.1, 0.2],
];

export class ZooEffects {
  readonly group = new Group();
  readonly stats: ZooStats = { pens: 0, animals: 0, asleep: 0, people: 0, draws: 0, triangles: 0, ms: 0 };
  quality: ZooQuality = ZOO_QUALITY.high;
  private pens: Pen[] = [];
  private others: {
    part: 'gate' | 'snacks';
    x: number;
    y: number;
    z: number;
    cos: number;
    sin: number;
    yaw: number;
  }[] = [];
  private dirty = true;
  private show = 0;
  private lastTime = 0;
  private lastTick = -1;
  private shownKey = '';
  private readonly herd = new Herd(56);
  private readonly crowd = new Crowd(128, 1);
  private readonly drops = new Puffs(new IcosahedronGeometry(1, 0), 120, 'zoo-drops');
  private readonly snores = new Puffs(snoreGeometry(), 24, 'zoo-snores');
  private readonly frustum = new Frustum();
  private readonly eye = new Vector3();
  private readonly tmp = { x: 0, y: 0, z: 0, yaw: 0, rise: 0 };
  private readonly spot = { x: 0, z: 0, yaw: 0 };
  private readonly circuit = circuitWay(PENS.penguin.circuit!.way);

  constructor(
    private readonly world: ClientWorld,
    private readonly calm: Calm,
  ) {
    this.group.name = 'zoo';
    this.group.add(this.herd.group, this.crowd.group, this.drops.mesh, this.snores.mesh);
    world.onCivics(() => (this.dirty = true));
  }

  // ---------------------------------------------------------------- what there is

  private refresh(): void {
    this.dirty = false;
    const had = new Map(this.pens.map((p) => [p.id, p]));
    const pieces = [...this.world.civics.values()].filter((c) => CIVIC.get(c.def)?.zoo);
    const joined = joinedPieces(pieces);
    this.pens = [];
    this.others = [];
    for (const c of pieces) {
      const zoo = CIVIC.get(c.def)!.zoo!;
      const yaw = buildingYaw(c);
      const at = { x: c.x, y: c.y, z: c.z, yaw, cos: Math.cos(yaw), sin: Math.sin(yaw) };
      if (zoo.part === 'pen') this.pens.push(this.penOf(c, zoo.animal!, at, joined.has(c.id), had.get(c.id)));
      else if (joined.has(c.id) && c.damage <= 0 && (zoo.part === 'gate' || zoo.part === 'snacks'))
        this.others.push({ part: zoo.part, ...at });
    }
    this.pens.sort((a, b) => a.id - b.id);
    this.shownKey = 'changed';
  }

  private penOf(
    c: CivicData,
    animal: AnimalId,
    at: Pick<Pen, 'x' | 'y' | 'z' | 'yaw' | 'cos' | 'sin'>,
    joined: boolean,
    was?: Pen,
  ): Pen {
    const whole = joined && c.damage <= 0 && !c.flooded;
    if (was?.animal === animal) return Object.assign(was, at, { whole });
    const life = PENS[animal];
    const ones: One[] = [];
    const add = (o: Partial<One> & { k: number; young: boolean }) =>
      ones.push({ own: own(c.id, ones.length + 1), life: 0, sleep: -1, belly: 0, ...o });
    for (const round of life.rounds) {
      const way = new Way(round.way);
      for (let k = 0; k < round.many; k++)
        add({ round, way, k, young: k >= round.many - (round.young ?? 0) });
    }
    life.seats.forEach((seat, k) => add({ seat, k, young: !!seat.young }));
    if (life.circuit) for (let k = 0; k < life.circuit.many; k++) add({ place: k, k, young: false });
    return { id: c.id, animal, life, ...at, ones, whole, dist: 0, shown: false, near: false };
  }

  // ---------------------------------------------------------------- a frame

  update(f: LifeFrame): void {
    const t0 = performance.now();
    const real = Math.max(0, Math.min(0.1, f.time - this.lastTime));
    this.lastTime = f.time;
    const ticks = this.lastTick < 0 ? 0 : Math.max(0, Math.min(30, f.tick - this.lastTick));
    this.lastTick = f.tick;
    if (this.dirty) this.refresh();
    // (Asked for less movement, they stand still, as the sails and the flags do.)
    const dt = this.calm.rest ? 0 : Math.min(ticks / 8, real * SHOW_MOST);
    this.show += dt;
    const { camera } = f;
    this.eye.copy(camera.position);
    this.frustum.setFromProjectionMatrix(
      new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    const hour = hourOfDay(f.tick);
    const { quality: q, stats } = this;
    const ball = new Sphere(new Vector3(), 26);
    let key = '';
    let live = false;
    for (const p of this.pens) {
      ball.center.set(p.x, p.y + 3, p.z);
      p.dist = ball.center.distanceTo(this.eye);
      p.shown = p.whole && p.dist < q.far && this.frustum.intersectsSphere(ball);
      p.near = p.shown && p.dist < q.near * (p.near ? 1.08 : 1);
      if (p.shown) {
        key += `${p.id}${p.near ? 'n' : 'f'} `;
        live ||= p.dist < q.far * STILL;
      }
    }
    this.drops.n = this.snores.n = 0;
    // Nothing near enough to move, and the same ones on show as last time: they are drawn as they stand.
    if (live || key !== this.shownKey) {
      this.shownKey = live ? 'live' : key;
      stats.asleep = 0;
      stats.pens = 0;
      this.herd.shadows = q.shadows;
      this.herd.begin();
      for (const p of [...this.pens].filter((p) => p.shown).sort((a, b) => a.dist - b.dist)) {
        stats.pens++;
        this.drawPen(p, p.dist < q.far * STILL ? dt : 0, hour);
      }
      this.herd.end(this.show);
      stats.animals = this.herd.count;
      Object.assign(stats, this.herd.cost);
    }
    this.visitors(hour);
    this.drops.end();
    this.snores.end();
    stats.people = this.crowd.count;
    stats.ms = stats.ms * 0.9 + (performance.now() - t0) * 0.1;
  }

  /** How sleepy one is, 0 or 1: up with the sun, give or take. */
  private static bed(o: One, hour: number): boolean {
    return hour > 19.5 + o.own * 1.4 || hour < 5.4 + o.own * 1.3;
  }

  private drawPen(p: Pen, dt: number, hour: number): void {
    const { life, animal } = p;
    const b: Beast = {
      x: 0,
      y: 0,
      z: 0,
      yaw: 0,
      pitch: 0,
      roll: 0,
      size: 1,
      step: 0,
      stride: 0,
      own: 0,
      extra: 0,
      head: 0,
      lie: 0,
      special: 0,
      shut: 0,
    };
    for (const o of p.ones) {
      const bed = ZooEffects.bed(o, hour);
      // As it is first seen it is up already, or asleep already.
      if (o.sleep < 0) {
        o.sleep = bed ? 1 : 0;
        o.life = o.round ? this.stopOf(o, 3 + Math.floor(o.own * 20)) : o.own * 60;
        if (o.place !== undefined) o.life = bed ? this.circuit.legs.at(-3)!.from : 0;
      }
      Object.assign(b, { pitch: 0, roll: 0, step: 0, stride: 0, extra: 0, head: 0, lie: 0, special: 0 });
      b.own = o.own;
      b.shut = 0;
      b.size = o.young ? YOUNG : 0.94 + 0.12 * o.own;
      if (o.round) this.walker(p, o, b, dt, bed);
      else if (o.seat) this.sitter(p, o, b, dt, bed);
      else this.slider(p, o, b, dt, bed);
      if (o.sleep > 0) {
        const s = smooth(o.sleep);
        const lies = LIES.has(animal);
        b.lie = Math.max(b.lie, lies ? s : 0);
        b.shut = Math.max(b.shut, s);
        b.head = lerp(b.head, lies ? 0.22 : animal === 'flamingo' ? 0.1 : 0.28, s);
        b.special = lerp(b.special, animal === 'flamingo' ? 1 : 0, s);
        if (o.sleep > 0.9) this.stats.asleep++;
      }
      const { x, z } = b;
      b.x = p.x + x * p.cos + z * p.sin;
      b.z = p.z - x * p.sin + z * p.cos;
      b.y += p.y;
      b.yaw += p.yaw;
      this.herd.add(animal, !p.near, b);
      if (o.sleep > 0.9 && p.near && dt >= 0) this.snore(p, o, b);
    }
    // (Turned off at night: whoever is in the pool has gone to sleep.)
    if (p.near && life.shower && hour > 6 && hour < 20) this.shower(p, life.shower);
    if (p.dist < this.quality.near * 1.5 && life.steam) this.steam(p, life.steam.at, life.steam.r);
  }

  /** The moment (in seconds of its life) that a walker comes to its `n`th stop. */
  private stopOf(o: One, n: number): number {
    const { walk, rest } = this.beat(o);
    return n * (walk + rest) + walk + 0.01;
  }
  private beat(o: One): { walk: number; rest: number; leg: number } {
    const r = o.round!;
    const leg = o.way!.length * (r.leg ?? 0.25);
    // (Eased at both ends: it takes half as long again as at full speed.)
    return { walk: (leg / r.speed) * 1.5, rest: r.rest, leg };
  }

  private walker(p: Pen, o: One, b: Beast, dt: number, bed: boolean): void {
    const r = o.round!;
    const { walk, rest, leg } = this.beat(o);
    const now = () => ((o.life % (walk + rest)) + walk + rest) % (walk + rest);
    // Tired, it goes on to its next stop and lies down there; up again, it has a moment to itself first.
    const tired = bed && now() >= walk;
    o.sleep = clamp01(o.sleep + (tired ? dt : -dt) / 4);
    if (!tired && o.sleep <= 0) o.life += dt;
    // (Where it is comes after: a step behind its own count, it would be a stop too far on for a frame.)
    const at = now();
    const stopped = at >= walk;
    const n = Math.floor(o.life / (walk + rest));
    const u = clamp01(at / walk);
    const gone = n * leg + leg * smooth(u);
    const start = r.train ? -o.k * r.train : (o.k * o.way!.length) / r.many;
    o.way!.place(start + gone, this.tmp);
    const { x, y, z, yaw } = this.tmp;
    b.x = x;
    b.y = y;
    b.z = z;
    b.yaw = yaw;
    // How fast it is going now, of its best.
    const pace = stopped ? 0 : Math.min(1, 5 * u * (1 - u));
    const step = ((gone / p.life.stride) * TAU) / (o.young ? YOUNG * 1.3 : 1);
    this.go(p, b, r.gait, step, pace);
    if (stopped) this.act(p, o, b, r.acts[(n + o.k) % r.acts.length]!, (at - walk) / rest, rest);
  }

  /** Legs, sway and bounce for a way of getting about. */
  private go(p: Pen, b: Beast, gait: Gait, step: number, pace: number): void {
    b.step = step;
    b.stride = p.life.swing * pace;
    if (gait === 'waddle' || gait === 'climb') b.roll = 0.13 * Math.sin(step) * pace;
    else if (gait === 'hop') {
      const h = Math.abs(Math.sin(step / 2));
      b.y += h * 1.15 * pace * b.size;
      b.pitch = (0.32 * Math.cos(step / 2) * Math.sign(Math.sin(step / 2)) - 0.12) * pace;
      b.stride = 0;
      b.step = Math.PI / 2;
      b.stride = -0.7 * h * pace;
    } else if (gait === 'swim') b.y += 0.05 * Math.sin(this.show * 1.6 + b.own * 9);
    else b.y += 0.03 * Math.abs(Math.sin(step)) * pace;
  }

  /** What it does where it is, `u` of the way through its stop of `rest` seconds. */
  private act(p: Pen, o: One, b: Beast, act: Act, u: number, rest: number): void {
    const e = Math.min(smooth(u / 0.14), smooth((1 - u) / 0.14));
    const t = u * rest;
    const lies = LIES.has(p.animal);
    b.yaw += e * 0.28 * Math.sin(t * 0.7 + o.own * 6);
    switch (act) {
      case 'look':
        b.head += e * (0.14 * Math.sin(t * 1.1 + o.own * 9) - 0.06);
        break;
      case 'eat':
      case 'drink':
        b.head += e * p.life.down * (0.92 + 0.08 * Math.sin(t * (act === 'eat' ? 4.5 : 2)));
        break;
      case 'lie':
        b.lie = lies ? e : 0;
        b.head += 0.08 * e;
        b.shut = 0.35 * e;
        break;
      case 'doze':
        b.lie = lies ? e : 0;
        b.shut = e;
        b.head += 0.2 * e;
        break;
      case 'bathe':
        break;
      case 'show':
        b.special = QUICK.has(p.animal)
          ? e * (0.62 + 0.3 * Math.sin(t * 9))
          : e * (0.85 + 0.15 * Math.sin(t * 1.5));
    }
  }

  private sitter(p: Pen, o: One, b: Beast, dt: number, bed: boolean): void {
    const s = o.seat!;
    o.life += dt;
    // Those that doze are half awake now and then by day.
    const drowsy = s.act === 'doze' || (p.animal === 'koala' && s.act === 'lie');
    const stirs = Math.sin(o.life * 0.21 + o.own * 20) > 0.55;
    const down = bed || (drowsy && !stirs);
    o.sleep = clamp01(o.sleep + (down ? dt : -dt) / 3);
    [b.x, b.y, b.z] = s.at;
    b.yaw = s.yaw;
    b.extra = s.extra ? 1 : 0;
    if (s.up) {
      b.pitch = s.up;
      b.head = s.up;
    }
    const t = o.life + o.own * 40;
    const u = (t % 14) / 14;
    switch (s.act) {
      case 'show':
        if (p.animal === 'flamingo') b.special = 1;
        else this.act(p, o, b, u < 0.5 ? 'show' : 'look', (u * 2) % 1, 7);
        break;
      case 'eat':
        if (s.up) b.head += 0.08 * Math.sin(t * 5) * (u < 0.7 ? 1 : 0);
        else this.act(p, o, b, 'eat', u, 14);
        break;
      case 'drink':
        this.act(p, o, b, u < 0.6 ? 'drink' : 'look', u < 0.6 ? u / 0.6 : (u - 0.6) / 0.4, 8);
        break;
      case 'lie':
        b.lie = LIES.has(p.animal) ? 1 : 0;
        b.head = 0.05 + 0.07 * Math.sin(t * 0.5);
        break;
      case 'bathe':
        b.y += 0.04 * Math.sin(this.show * 1.2 + o.own * 9);
        b.shut = 0.62;
        b.head = -0.06;
        break;
      default:
        b.yaw += 0.3 * Math.sin(t * 0.45);
        b.head += 0.1 * Math.sin(t * 0.8);
    }
  }

  /** The penguins' way: up the steps, a look down, whee, a swim round and back to the end of the queue. */
  private slider(p: Pen, o: One, b: Beast, dt: number, bed: boolean): void {
    const { line, legs, round } = this.circuit;
    const { many, beds } = p.life.circuit!;
    const home = legs.at(-3)!.from;
    const now = () => (((o.life + (o.place! * round) / many) % round) + round) % round;
    // Bedtime: each gets off as it comes past the igloo.
    const past = bed && now() >= home && now() < home + 1.5;
    o.sleep = clamp01(o.sleep + (past ? dt : -dt) / 5);
    if (!past && o.sleep <= 0) o.life += dt;
    const at = now();
    let leg = legs[0]!;
    for (const l of legs) if (at >= l.from) leg = l;
    const u = leg.to > leg.from ? (at - leg.from) / (leg.to - leg.from) : 0;
    const s = lerp(leg.s0, leg.s1, u);
    line.place(s, this.tmp);
    b.x = this.tmp.x;
    b.y = this.tmp.y;
    b.z = this.tmp.z;
    b.yaw = this.tmp.yaw;
    const over = leg.gait === 'slide' || leg.gait === 'swim';
    o.belly = clamp01(o.belly + (over ? dt : -dt) * 4);
    const pace = leg.s1 > leg.s0 && !over ? 1 : 0;
    this.go(p, b, leg.gait, (s / p.life.stride) * TAU * 0.5, pace);
    if (o.belly > 0) {
      const k = smooth(o.belly);
      b.pitch = lerp(0, -1.42 + (leg.gait === 'slide' ? this.tmp.rise : 0), k);
      b.head = -0.75 * k;
      b.y += (leg.gait === 'slide' ? 0.3 : 0.02) * k;
      b.x -= Math.cos(b.yaw) * 0.6 * k;
      b.z += Math.sin(b.yaw) * 0.6 * k;
      b.special = leg.gait === 'slide' ? 0.75 * k : 0.15;
    }
    // In it goes.
    if (leg.gait === 'swim' && p.near) {
      const since = at - legs.find((l) => l.gait === 'swim')!.from;
      if (since < 0.9) this.splash(p, b.x, 0.25, b.z, since / 0.9);
    }
    if (o.sleep > 0) {
      const to = beds[o.k % beds.length]!;
      const k = smooth(o.sleep * 1.4);
      b.yaw = turn(b.yaw, Math.atan2(-(to[2] - b.z), to[0] - b.x), Math.min(1, 4 * k * (1 - k)));
      b.x = lerp(b.x, to[0], k);
      b.y = lerp(b.y, to[1], k);
      b.z = lerp(b.z, to[2], k);
    }
  }

  // ---------------------------------------------------------------- water, steam and snores

  private puff(p: Pen, x: number, y: number, z: number, s: number, c: Color, tall = s): void {
    if (this.drops.n < this.quality.puffs)
      this.drops.add(p.x + x * p.cos + z * p.sin, p.y + y, p.z - x * p.sin + z * p.cos, s, c, tall);
  }
  private splash(p: Pen, x: number, y: number, z: number, u: number): void {
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      const r = 0.4 + 1.5 * u;
      this.puff(
        p,
        x + Math.cos(a) * r,
        y + 1.5 * u * (1 - u) * 4 * 0.5,
        z + Math.sin(a) * r,
        0.15 * (1 - u),
        WATER,
      );
    }
  }
  private shower(p: Pen, [x, y, z]: P3): void {
    for (let i = 0; i < 26; i++) {
      const u = (this.show * 0.9 + i / 26 + own(i, 3)) % 1;
      const a = i * 2.4;
      const r = (0.25 + 0.55 * own(i, 7)) * (0.7 + 0.6 * u);
      const fall = y - (y - 0.3) * u * u;
      this.puff(p, x - 0.5 * u + Math.cos(a) * r, fall, z + Math.sin(a) * r, 0.075, WATER, 0.2);
    }
  }
  private steam(p: Pen, [x, y, z]: P3, r: number): void {
    for (let i = 0; i < 12; i++) {
      const u = (this.show * 0.13 + own(i, 11)) % 1;
      const a = i * 2.4 + 0.7;
      const q = r * Math.sqrt((i + 0.5) / 12);
      const s = 0.42 * Math.sin(Math.PI * u) * (0.6 + 0.4 * own(i, 2));
      this.puff(p, x + Math.cos(a) * q + 0.5 * u, y + 2.6 * u, z + Math.sin(a) * q, s, STEAM);
    }
  }
  /** Three z's, one after another, over whoever sleeps nearest. */
  private snore(p: Pen, o: One, b: Beast): void {
    if (o.k % 3 && !o.seat) return;
    const face = Math.atan2(this.eye.x - b.x, this.eye.z - b.z);
    const high = { elephant: 3.6, giraffe: 5.4, flamingo: 3, kangaroo: 2.7 }[p.animal as 'elephant'] ?? 2;
    for (let i = 0; i < 2; i++) {
      const u = (this.show * 0.16 + o.own * 3 + i / 2) % 1;
      const s = 0.34 * Math.sin(Math.PI * Math.min(1, u * 1.15)) * (0.6 + 0.6 * u);
      this.snores.add(b.x + 0.45 * Math.sin(u * 7), b.y + high * b.size + 1.7 * u, b.z, s, SNORE, s, face);
    }
  }

  // ---------------------------------------------------------------- who has come to see them

  private visitors(hour: number): void {
    const { crowd, quality: q, show } = this;
    const zoo = this.world.stats.zoo;
    crowd.begin();
    // They come from when it opens and are gone by when it shuts.
    const share =
      zoo && zoo.guests > 0 ? smooth((hour - ZOO.opens) / 1.5) * smooth((ZOO.shuts - hour) / 1.5) : 0;
    const near = this.pens.some((p) => p.dist < PEOPLE_FAR);
    if (share > 0 && near && this.pens.length) {
      const many = Math.min(q.people, 8 + zoo!.guests / 5) * share;
      const at = this.spot;
      for (let i = 0; i < many; i++) {
        const mine = own(i, 21);
        // The last of them is only just arriving: nobody pops up out of the path.
        const here = Math.min(1, many - i);
        const kid = i % 3 === 2;
        const size = (kid ? 0.62 : 0.95 + 0.1 * mine) * here;
        const shirt = SHIRTS[Math.floor(own(i, 5) * SHIRTS.length)]!;
        // One in eight is at the gate or buying an ice cream.
        const other = i % 8 === 7 && this.others.length ? this.others[(i >> 3) % this.others.length]! : null;
        if (other) {
          if (other.part === 'gate') {
            const u = (show * 0.055 + mine) % 1;
            const out = i % 16 === 7;
            const z = lerp(-7.6, 9.5, out ? 1 - u : u);
            this.person(
              other,
              (out ? -1.3 : 1.3) + 0.5 * Math.sin(i),
              z,
              out ? Math.PI / 2 : -Math.PI / 2,
              shirt,
              size,
              i,
            );
          } else {
            const [x, z, yaw] = TABLES[(i >> 4) % TABLES.length]!;
            this.person(other, x, z, yaw + 0.2 * Math.sin(show * 0.6 + i), shirt, size, i);
          }
          continue;
        }
        // A child keeps close to the one before it.
        const lead = kid ? i - 1 : i;
        const p = this.pens[lead % this.pens.length]!;
        if (!p.whole || p.dist > PEOPLE_FAR || !p.shown) continue;
        const o = own(lead, 9);
        const [walk, rest] = [9 + 7 * own(lead, 13), 6 + 7 * own(lead, 17)];
        const t = show + o * 200;
        const n = Math.floor(t / (walk + rest));
        const u = Math.min(1, (t - n * (walk + rest)) / walk);
        const back = lead % 4 === 1 ? -1 : 1;
        const leg = walk * 0.95;
        const s = back * (n * leg + leg * (u < 1 ? u : 1)) + o * 119 + (kid ? 0.8 : 0);
        alongPath(s, at);
        const stands = t - n * (walk + rest) - walk;
        // Stopped, they turn to the animals; and the little ones jump up and down to see.
        const facing = stands > 0 ? Math.min(smooth(stands / 0.6), smooth((rest - stands) / 0.6)) : 0;
        const goes = back > 0 ? at.yaw : at.yaw + Math.PI;
        const looks = Math.atan2(at.z, -at.x);
        const inside =
          Math.abs(at.x) > Math.abs(at.z) ? (at.x > 0 ? Math.PI : 0) : at.z > 0 ? Math.PI / 2 : -Math.PI / 2;
        const yaw = turn(goes, turn(inside, looks, 0.3), facing);
        const up = kid && facing > 0.9 ? 0.28 * Math.abs(Math.sin(show * 5 + i)) : 0;
        this.person(p, at.x, at.z, yaw, shirt, size, i, up);
      }
    }
    crowd.end(show);
  }

  private person(
    p: Pick<Pen, 'x' | 'y' | 'z' | 'cos' | 'sin' | 'yaw'>,
    x: number,
    z: number,
    yaw: number,
    shirt: Color,
    size: number,
    id: number,
    up = 0,
  ): void {
    this.crowd.stroll(
      id,
      p.x + x * p.cos + z * p.sin,
      p.y + 0.09,
      p.z - x * p.sin + z * p.cos,
      yaw + p.yaw,
      shirt,
      up,
      size,
    );
  }
}
