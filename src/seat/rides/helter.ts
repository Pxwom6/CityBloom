import {
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  Quaternion,
  Vector3,
  type BufferGeometry,
  type PerspectiveCamera,
} from 'three';
import type { SeatSounds } from '../../audio/seatSounds';
import type { Person } from '../../look/person';
import { HEAP, SKELTER } from '../../models/park/chute';
import { Crayon, orb } from '../../models/park/crayon';
import type { Coloured } from '../../models/park/train';
import {
  catShape,
  courseShape,
  crownShape,
  cushionShape,
  MATS,
  matShape,
  stairsShape,
} from '../../models/park/helter';
import type { ParkPicture } from '../../render/parkPicture';
import { byLamps } from '../../render/parkTrain';
import type { ParkThing } from '../../sim/park/plan';
import { People, type Known, type Sitter } from '../crew';
import { square, type Eyes } from '../eyes';
import { guest } from '../guests';
import type { Hands } from '../hands';
import { rideName } from '../ridable';
import type { Aboard, Carrier, Ridden, Sat } from '../ridden';
import { GLOW } from '../sit';
import { clamp, FLIES, high, landsAt, smooth, spot, STAIRS, theChute, whereIs, wrap, type Spot } from './climb'; // prettier-ignore
import { Machine, Toy, ToyPaint, unmade } from './machine';
import { BOP, courseOf, LONG, RACE, Race, SEATS } from './race';
import { H, RATE, Watched, type Did } from './replay';

/**
 * The helter-skelter, for whoever goes on it (docs/plans/theme-park.md, "The helter-skelter"): up the stairs inside with a
 * mat over their heads, which is just the thing to bop whoever goes before; and a race down it into a heap of cushions.
 */

const UP = new Vector3(0, 1, 0);
const TAU = Math.PI * 2;
/** From somebody's soles to their hips, sitting on something (m); and their eyes, standing, and sitting on a mat. */
const HIPS = 0.66;
/** How far over they lean on a mat (radians). */
const LEANS = 0.2;
const EYE = { stands: 1.5, sits: 0.92, before: 0.06, sinks: 0.14, aside: 0.1 } as const;
/** The mat over their heads: how high its middle is, and how far before them they hold it (m). */
const OVER = { y: 1.86, x: 0.1, reach: 0.56, back: 0.3, upright: 0.56 } as const;
/** A bop: when it is right up, when it lands, and when it is back over their own head (s). */
const SWING = { up: 0.13, hits: 0.22, stays: 0.34, back: 0.72 } as const;
/** From the end of the race on the winner has a crown (s). */
const CROWNS = 0.5;
/** Where the photo is taken from (m), and how long after they left the chute (s). */
const PHOTO = { at: [7.3, 1.95, -2.4], to: [2.9, 1.2, -3.65], fov: 47, after: 0.3 } as const;

const M = new Matrix4();
const N = new Matrix4();
const TURN = new Matrix4();
const [A, B, V, W] = [new Vector3(), new Vector3(), new Vector3(), new Vector3()];

/**
 * How far on a bop is, `ago` seconds after it began: how high its front goes (radians; `to`: where it lands), and how far
 * it is reached out (0 to 1).
 */
function swung(ago: number, to: number): { tips: number; reach: number } {
  if (ago >= SWING.back) return { tips: 0, reach: 0 };
  const up = smooth(clamp(ago / SWING.up));
  const down = clamp((ago - SWING.up) / (SWING.hits - SWING.up)) ** 2;
  const home = smooth(clamp((ago - SWING.stays) / (SWING.back - SWING.stays)));
  return { tips: (1.3 * up - (1.3 - to) * down) * (1 - home), reach: up * (1 - home) };
}

const TINY = new Vector3();
/** Little things that fly about: suds, jam, dust and cushions. One mesh, however many there are. */
class Bits {
  readonly mesh: InstancedMesh;
  private n = 0;
  constructor(
    shape: (made: (g: BufferGeometry) => void) => unknown,
    paint: ToyPaint,
    most: number,
    private readonly off: Vector3,
  ) {
    this.mesh = new InstancedMesh(unmade(), paint.lit, most);
    shape((g) => (this.mesh.geometry = g));
    this.mesh.frustumCulled = false;
    this.mesh.setColorAt(0, new Color());
  }
  begin(): void {
    this.n = 0;
  }
  put(m: Matrix4, dye: Color): void {
    if (this.n >= this.mesh.instanceMatrix.count) return;
    this.mesh.setMatrixAt(this.n, m);
    this.mesh.setColorAt(this.n++, dye);
  }
  bit(x: number, y: number, z: number, size: number, dye: Color): void {
    if (size > 0.004 && this.off.distanceToSquared(TINY.set(x, y, z)) > 0.5)
      this.put(TURN.makeScale(size, size, size).setPosition(x, y, z), dye);
  }
  end(): void {
    this.mesh.count = this.n;
    this.mesh.visible = this.n > 0;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}
const dice = (i: number, k: number): number => {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
};
const DYE = {
  suds: new Color('#ffffff'),
  jam: new Color('#e8432e'),
  dust: new Color('#f7e9cf'),
  star: new Color('#ffcf3f'),
  heap: ['#e8432e', '#2f86c9', '#f2b632', '#2b9a94'].map((c) => new Color(c)),
};

export class HelterCarrier implements Carrier {
  readonly group = new Group();
  private readonly machine: Machine;
  private readonly paint = new ToyPaint();
  /** Inside, the lamps are always lit. */
  private readonly warm = new ToyPaint(1);
  private readonly people = new People();
  private readonly mats: Toy[];
  private readonly course: Toy;
  private readonly stairs: Toy;
  private readonly cat: Toy;
  private readonly crown: Toy;
  private readonly made: Toy[] = [];
  private readonly bits: Bits;
  private readonly loose: Bits;
  readonly race: Race;
  private readonly watched = new Watched();
  /** Which of the city's turns is its own people on the slide, and which the flag. */
  private readonly folk: number;
  private readonly stood: number[];
  readonly spots: Spot[] = Array.from({ length: SEATS }, spot);
  private readonly lean = Array.from({ length: SEATS }, () => 0);
  private was = 0;
  t = 0;
  /** What has happened since the last picture. */
  news: Did[] = [];
  private heard = 0;
  /** The player: their hands, their seat; and everybody looks at the photographer. */
  mine = false;
  seat = -1;
  posing = false;
  private within = false;
  /** The player's picture is taller than wide; and where their eyes are (nothing flies right into those). */
  upright = false;
  readonly eye = new Vector3();

  constructor(
    private readonly t0: ParkThing,
    private readonly picture: ParkPicture,
  ) {
    const model = picture.models.get(t0)!;
    this.machine = new Machine(model, picture.plain);
    this.folk = model.turns!.findIndex((q) => Math.abs(q.at[0]) > 100);
    this.machine.shows(this.folk, false);
    this.stood = [...picture.angles(t0.id)];
    this.race = new Race(courseOf(t0.id));
    const toy = (c: () => Coloured, round = true, paint = this.paint, made?: (g: BufferGeometry) => void) => {
      const one = new Toy(c, paint, round, made);
      this.made.push(one);
      return one;
    };
    const small = (c: () => Coloured) => (made: (g: BufferGeometry) => void) =>
      toy(c, true, this.paint, made);
    this.mats = Array.from({ length: SEATS }, (_, k) => toy(() => matShape(k), false));
    this.course = toy(() => courseShape(this.race.course.patches, theChute));
    this.course.at(M.identity());
    this.stairs = toy(() => stairsShape(theChute, high, STAIRS), false, this.warm);
    this.stairs.at(M);
    this.cat = toy(catShape);
    this.crown = toy(crownShape, false);
    this.bits = new Bits(small(() => new Crayon().part('snow', (t) => orb(t, [0, 0, 0], 1, 1, 7)).done()), this.paint, 110, this.eye); // prettier-ignore
    this.loose = new Bits(
      small(() => cushionShape('white')),
      this.paint,
      24,
      this.eye,
    );
    for (const o of [...this.mats, this.course, this.stairs, this.cat, this.crown]) this.group.add(o.group);
    this.group.add(this.bits.mesh, this.loose.mesh, this.machine.group, this.people.group);
    this.stairs.group.name = 'stairs';
    this.course.group.name = 'course';
    this.machine.group.name = 'machine';
    this.people.group.name = 'people';
  }

  /** Nobody floats in through a wall by balloons. */
  get open(): boolean {
    return this.t > RACE.go;
  }

  show(a: Aboard): void {
    const { all, t, dt, time, mine = -1, eyes = false } = a;
    const { race, bits, loose } = this;
    if (t < this.was - 0.5) {
      race.again();
      this.watched.again();
      this.heard = 0;
      this.lean.fill(0);
    }
    this.was = this.t = t;
    this.seat = mine < 0 ? -1 : mine % SEATS;
    this.within = eyes && !this.posing;
    this.warm.lights();
    race.to(t, this.watched.riders(a, SEATS, this.mine));
    const { riders } = race;
    const done = race.sums.done;
    if (dt) {
      // (Reckoned again, some of it may be told twice: only what is fresh is news.)
      this.news = done.slice(Math.min(this.heard, done.length)).filter((o) => o.tick * H > t - 0.6);
      this.heard = done.length;
    }

    const turns = this.machine.model.turns!;
    const angles = turns.map((q, i) =>
      i === this.folk ? 0 : (q.swing ?? 0) * Math.sin((time * q.rate * TAU) / 60 + (this.stood[i] ?? 0)),
    );
    this.machine.set(angles);
    this.picture.carry(this.t0.id, this, angles);

    const late = clamp(t * RATE - race.now.n) * H;
    const { spots } = this;
    for (let k = 0; k < SEATS; k++) {
      whereIs(k, t, race.mat(k), late, spots[k]!);
      const want = t > RACE.ready && race.mat(k).leans && !race.mat(k).done ? 1 : 0;
      this.lean[k]! += (want - this.lean[k]!) * (dt ? 1 - Math.exp(-dt * 9) : 1);
      if (this.posing && spots[k]!.how === 'sinks') spots[k]!.way = 0.12;
    }
    for (let k = 0; k < SEATS; k++) {
      const turns = this.turnsTo(k);
      this.ahead[k] = spots[k]!.way;
      if (!turns) continue;
      const [p, q] = [spots[k]!, spots[race.mat(k).aims]!];
      const to = this.from[k]!.set(q.at[0] - p.at[0], q.at[1] + 1.6 - p.at[1] - OVER.y, q.at[2] - p.at[2]);
      p.way += wrap(Math.atan2(to.z, to.x) - p.way) * turns;
    }
    this.mats.forEach((mat, k) => {
      mat.group.visible = riders.has(k);
      if (riders.has(k)) mat.at(this.mat(k, M));
    });
    // (They are only there for whoever is inside.)
    const me = spots[this.seat];
    this.stairs.group.visible = eyes && !!me && me.how === 'climbs' && !this.posing;

    bits.begin();
    loose.begin();
    for (const o of done) this.burst(o, t - o.tick * H);
    bits.end();
    loose.end();

    const put = (o: Sitter, m: Known) => {
      this.tall(o.seat % SEATS, m.p.crown);
      this.sits(m.p, o.seat % SEATS, { time, up: m.up, id: o.id });
    };
    this.people.show(this.with(all, riders), dt, put, this.open);
    this.catNaps(t, time);
    this.crowns(t);
  }
  private with(all: readonly Sitter[], riders: ReadonlyMap<number, { player: boolean }>): Sitter[] {
    const out = [...all];
    for (const [seat, r] of riders)
      if (!r.player) out.push(guest(this.t0.id, seat, this.race.mat(seat).leans));
    return out;
  }

  // ---- everybody

  /** Whoever bops somebody turns to them for it, right round if they are behind (0 to 1). */
  turnsTo(seat: number): number {
    const { bops, aims } = this.race.mat(seat);
    if (bops > SWING.back || aims < 0) return 0;
    return smooth(clamp(bops / 0.12)) * (1 - smooth(clamp((bops - 0.42) / 0.3)));
  }
  /** Which way each of them goes, wherever they look. */
  readonly ahead: number[] = [];
  /** Where the head of the one they bop is, from their own shoulders (m). */
  private readonly from = Array.from({ length: SEATS }, () => new Vector3(1, 0, 0));

  /** Somebody's own metres: from between their feet, their nose to +x; on the chute, from the middle of their mat. */
  frame(seat: number, out: Matrix4): Matrix4 {
    const { at, way, down, roll } = this.spots[seat]!;
    A.set(Math.cos(way), -down, Math.sin(way)).normalize();
    B.set(-Math.sin(way), -roll, Math.cos(way));
    V.crossVectors(B, A).normalize();
    B.crossVectors(A, V);
    return out.makeBasis(A, V, B).setPosition(...at);
  }
  /** How much of a sitter they are (0 to 1): on the way down onto a mat they fold up. */
  private folds(seat: number): number {
    const { how, into } = this.spots[seat]!;
    if (how === 'sits' || how === 'flies' || how === 'sinks') return 1;
    return how === 'hops' ? smooth(clamp((into - 0.45) / 0.55)) : how === 'runs' ? 1 - smooth(clamp(into / 0.2)) : 0; // prettier-ignore
  }
  /** And how much of a slider, who can be bumped (1 just after one). */
  private jolt(seat: number): number {
    const { bumped, shoved } = this.race.mat(seat);
    return bumped < 1.2 ? Math.exp(-bumped * 4) * Math.cos(bumped * 13) * (shoved || 0.6) : 0;
  }

  /** Where their mat is. */
  mat(seat: number, out: Matrix4): Matrix4 {
    const s = this.spots[seat]!;
    this.frame(seat, out);
    const m = this.race.mat(seat);
    if (s.how === 'sits') return out.multiply(TURN.makeRotationY(this.jolt(seat) * 0.3).setPosition(0, 0.03, 0)); // prettier-ignore
    const to = this.from[seat]!;
    const { tips, reach } = swung(m.bops, Math.atan2(to.y, Math.hypot(to.x, to.z)));
    // (Their own is a bit further back, or it would be all they see.)
    const x =
      OVER.x +
      reach * 0.3 -
      (this.within && seat === this.seat ? (this.upright ? OVER.upright : OVER.back) * (1 - reach) : 0);
    const over = TURN.makeRotationZ(tips - 0.06).setPosition(x, OVER.y - reach * 0.12, 0);
    if (s.how === 'stands' || s.how === 'climbs') {
      return out.multiply(over).multiply(TURN.makeTranslation(reach * OVER.reach, 0, 0));
    }
    if (s.how === 'hops') {
      // Down before them, and they onto it.
      const k = smooth(clamp(s.into / 0.6));
      out.multiply(over);
      return blend(out, this.lies(seat, N), k, out);
    }
    if (s.how === 'flies') {
      const u = s.into;
      return out.multiply(TURN.makeRotationZ(-u * 5.4).setPosition(-0.5 * u, 0.05 - 0.4 * u, 0));
    }
    // It lies beside the heap until they fetch it.
    const lain = (to: Matrix4) => {
      const [x, , z] = landsAt(m.place);
      const a = Math.atan2(z - HEAP.z, x - HEAP.x) + (m.place < 2 ? 2.2 : 0);
      const r = HEAP.r + 0.12;
      return to
        .makeRotationY(-a - Math.PI / 2)
        .multiply(TURN.makeRotationX(0.42))
        .setPosition(HEAP.x + Math.cos(a) * r, 0.3, HEAP.z + Math.sin(a) * r);
    };
    if (s.how === 'sinks') return lain(out);
    out.multiply(over);
    return blend(lain(N), out, smooth(clamp((s.into - 0.02) / 0.3)), out);
  }
  /** Where it lies before they set off. */
  private lies(seat: number, out: Matrix4): Matrix4 {
    const m = this.race.mat(seat);
    const at = theChute.at(m.s, m.line);
    out.makeRotationY(-at.way);
    return out.setPosition(at.at[0], at.at[1] + 0.03, at.at[2]);
  }

  /** Puts them where they are, and as they are. */
  sits(p: Person, seat: number, to: { time: number; up: number; id: number }): void {
    const s = this.spots[seat]!;
    const m = this.race.mat(seat);
    const { time } = to;
    const fold = this.folds(seat);
    const lean = this.lean[seat]!;
    const jolt = this.jolt(seat);
    const step = s.pace ? Math.sin(time * (5 + s.pace * 2.6) + seat * 1.3) : 0;
    const strides = 0.72 * Math.min(1, s.pace / 1.4) * (1 - fold);
    // (Up the stairs a knee comes higher.)
    const lifts = s.how === 'climbs' ? 0.34 * Math.min(1, s.pace) : 0;
    const kicks = s.how === 'flies' ? Math.sin(time * 14 + seat) * 0.3 : s.how === 'sinks' ? Math.sin(time * 5 + seat) * 0.12 : 0; // prettier-ignore
    p.joint('legL', 1.42 * fold + (step * strides + lifts) * (1 - fold) + kicks, 0.06 * fold);
    p.joint('legR', 1.42 * fold + (-step * strides + lifts) * (1 - fold) - kicks, -0.06 * fold);
    // Both arms hold the mat over their heads; or its front, on the way down; or are in the air.
    const flung = s.how === 'flies' ? 1 : s.how === 'sinks' ? 1 - smooth(clamp((this.t - m.done * H - FLIES - 1) / 0.8)) : 0; // prettier-ignore
    const cheers = s.how === 'sinks' ? (this.isCrowned(seat) ? 1 : to.up) : 0;
    const bumped = m.shoved ? clamp(1 - m.bumped / 0.6) : 0;
    const upTo = Math.max(flung, bumped, cheers, this.posing && s.how === 'sinks' ? 0.8 : 0);
    const { reach } = swung(m.bops, 0);
    const holds = 2.92 - 0.5 * reach;
    for (const [arm, side] of [
      ['armL', 1],
      ['armR', -1],
    ] as const) {
      const waves = Math.sin(time * 12 + seat * 2 + side) * 0.2 * upTo;
      const front = 0.98 + 0.05 * jolt;
      const low = front + (2.75 - front) * upTo + waves;
      p.joint(arm, holds + (low - holds) * fold, side * (0.1 + 0.26 * upTo * fold));
    }
    // Whoever is bopped ducks, and looks at their feet for a moment.
    const hit = m.gotIt - SWING.hits;
    const duck = hit > 0 && hit < 0.7 ? Math.sin(Math.PI * Math.min(1, hit / 0.7)) * Math.exp(-hit * 2) : 0;
    const looks = fold * lean * -0.35 + Math.sin(time * 0.7 + to.id) * 0.18 * (1 - Math.abs(jolt));
    p.joint('head', -0.7 * duck + (s.how === 'climbs' ? 0.24 : 0) + 0.12 * upTo, 0, looks);
    p.lean(0.12 * (1 - fold) * Math.min(1, s.pace) + 0.5 * duck + fold * (-0.12 - 0.3 * jolt));
    p.glow(byLamps.value * GLOW);
    p.moved({ speed: s.pace, air: s.how === 'flies', sit: fold > 0.5, time: time || 1 });
    this.frame(seat, p.group.matrix);
    p.group.matrix.multiply(TURN.makeRotationX(lean * LEANS * fold));
    p.group.matrix.multiply(TURN.makeTranslation(-0.1 * fold, (0.07 - HIPS) * fold + Math.abs(step) * 0.05 * (1 - fold), 0)); // prettier-ignore
    if (duck) p.group.matrix.multiply(TURN.makeScale(1 + 0.12 * duck, 1 - 0.2 * duck, 1 + 0.12 * duck));
    p.group.matrixWorldNeedsUpdate = true;
  }
  leaning(seat: number): number {
    return this.lean[seat]!;
  }
  shaken(seat: number): number {
    return this.jolt(seat);
  }
  isCrowned(seat: number): boolean {
    const { over } = this.race.now;
    return !!over && this.t > over * H + CROWNS && this.race.mat(seat).place === 1;
  }

  /** Over somebody's head (`up` m over where hats end), in their own metres. */
  private head(seat: number, up: number, out: Matrix4): Matrix4 {
    const s = this.spots[seat]!;
    const fold = this.folds(seat);
    this.frame(seat, out);
    out.multiply(TURN.makeRotationX(this.lean[seat]! * LEANS * fold));
    const p = this.crowns_[seat] ?? 1.5;
    return out.multiply(TURN.makeTranslation(-0.1 * fold + 0.02, p + up + (0.07 - HIPS) * fold, 0)).multiply(TURN.makeRotationZ(s.how === 'sits' ? -0.05 : 0)); // prettier-ignore
  }
  /** How tall each of them is with what they have on (m); the player's own page doesn't draw them. */
  private readonly crowns_: number[] = [];
  tall(seat: number, crown: number): void {
    this.crowns_[seat] = crown;
  }

  /** The cat: where it always sleeps, or on a head. It never wakes up. */
  private catNaps(t: number, time: number): void {
    const { cat, sits } = this.race.now;
    const breath = 1 + 0.03 * Math.sin(time * 2.2);
    if (cat < 0) {
      const { s, line } = this.race.course.cat;
      const at = theChute.at(s, line);
      M.makeRotationY(-at.way - 2.4).setPosition(at.at[0], at.at[1] + 0.01, at.at[2]);
    } else {
      this.head(cat, -0.03, M);
      const jump = clamp(sits / 0.5);
      if (jump < 1) M.multiply(TURN.makeRotationY((1 - jump) * 5).setPosition(0.3 * (1 - jump), 1.6 * jump * (1 - jump) + 0.1 * (1 - jump), 0)); // prettier-ignore
      // (On their own it hangs over their forehead: that much of it they see.)
      if (cat === this.seat && !this.posing) M.multiply(TURN.makeTranslation(0.3, -0.06, 0.02));
    }
    M.multiply(TURN.makeScale(breath, breath, breath));
    this.cat.group.visible = t < RACE.back || cat < 0;
    this.cat.at(M);
  }

  /** And the crown, which comes down on whoever was first. */
  private crowns(t: number): void {
    const { over, mats } = this.race.now;
    const since = over ? t - over * H - CROWNS : -1;
    const first = mats.findIndex((m) => m.place === 1);
    this.crown.group.visible = since > 0 && first >= 0 && t < RACE.back;
    if (!this.crown.group.visible) return;
    const drop = clamp(since / 0.7);
    const cat = this.race.now.cat === first ? 0.27 : 0;
    this.head(first, -0.05 + cat + 2.2 * (1 - drop) ** 2 * (1 - drop), M);
    // (Their own they see the rim of.)
    if (first === this.seat && this.within) M.multiply(TURN.makeTranslation(0.3, -0.1, 0));
    M.multiply(TURN.makeRotationY((1 - drop) * 7));
    this.crown.at(M);
  }

  /** What flies about because of something, so long ago. */
  private burst({ seat, what, tick }: Did, ago: number): void {
    if (ago < 0 || ago > 1.5) return;
    const { bits, loose } = this;
    const fly = (
      n: number,
      from: Vector3,
      o: { dye: Color; size: number; out: number; up: number; lasts: number; falls?: number },
    ) => {
      // prettier-ignore
      if (ago > o.lasts) return;
      for (let i = 0; i < n; i++) {
        const a = dice(i, tick % 97) * TAU;
        const v = 0.45 + 0.55 * dice(i, (tick % 97) + 9);
        const go = 1 - Math.exp(-ago * 4);
        const size = o.size * (0.6 + 0.8 * dice(i, 5)) * Math.sin(Math.PI * clamp(0.12 + ago / o.lasts));
        bits.bit(
          from.x + Math.cos(a) * o.out * v * go,
          from.y + o.up * v * go - (o.falls ?? 0) * ago * ago,
          from.z + Math.sin(a) * o.out * v * go,
          size,
          o.dye,
        );
      }
    };
    if (what === 'bop') {
      const hit = this.race.mat(seat).aims;
      if (hit < 0 || ago < SWING.hits) return;
      ago -= SWING.hits;
      V.setFromMatrixPosition(this.head(hit, 0, M));
      fly(9, V, { dye: DYE.dust, size: 0.1, out: 0.55, up: 0.25, lasts: 0.75 });
      fly(4, V, { dye: DYE.star, size: 0.05, out: 0.7, up: 0.6, lasts: 0.6, falls: 1 });
      return;
    }
    if (what === 'home') {
      // Cushions, all over the place.
      const [x, y, z] = landsAt(this.race.mat(seat).place);
      const since = ago - FLIES;
      if (since < 0 || since > 0.85) return;
      for (let i = 0; i < 5; i++) {
        const a = dice(i, seat) * TAU;
        const v = 0.6 + dice(i, seat + 20) * 0.8;
        const lands = 0.5 + 0.3 * dice(i, seat + 7);
        const u = Math.min(1, since / lands);
        const size = 1 - smooth(clamp((since - lands) / 0.2));
        if (size <= 0) continue;
        M.makeRotationY(a + since * 6).multiply(TURN.makeRotationZ(since * 7 * (i % 2 ? 1 : -1)));
        M.scale(V.setScalar(size)).setPosition(x + Math.cos(a) * v * u, y + 0.1 + 4 * v * 1.3 * u * (1 - u), z + Math.sin(a) * v * u); // prettier-ignore
        loose.put(M, DYE.heap[(i + seat) % 4]!);
      }
      return;
    }
    const mat = this.race.mat(seat);
    if (mat.done) return;
    V.set(...this.spots[seat]!.at);
    // (It is left behind where it was.)
    const at = theChute.at(Math.max(0, mat.s - mat.v * ago * 0.8), mat.line).at;
    V.set(at[0], at[1] + 0.12, at[2]);
    if (what === 'soap') fly(9, V, { dye: DYE.suds, size: 0.085, out: 0.6, up: 1.0, lasts: 1.2 });
    else if (what === 'jam') fly(8, V, { dye: DYE.jam, size: 0.06, out: 0.6, up: 1.1, lasts: 0.8, falls: 1.9 });
    else if (what === 'bump' || what === 'nudge') fly(6, V.setY(V.y + 0.5), { dye: DYE.star, size: 0.055, out: 0.7, up: 0.5, lasts: 0.6, falls: 0.7 }); // prettier-ignore
  }

  over(seat: number, out: Vector3): Vector3 {
    return out.setFromMatrixPosition(this.head(seat % SEATS, 0.5, M));
  }

  dispose(): void {
    this.picture.carry(this.t0.id, this, null);
    this.people.dispose();
    this.machine.dispose();
    this.bits.mesh.dispose();
    this.loose.mesh.dispose();
    for (const o of this.made) o.dispose();
    this.paint.dispose();
    this.warm.dispose();
    this.group.removeFromParent();
  }
}
/** From one place to another, `k` of the way. */
function blend(a: Matrix4, b: Matrix4, k: number, out: Matrix4): Matrix4 {
  for (const [i, m] of [a, b].entries()) m.decompose(AT[i]!, ROUND[i]!, SIZE);
  return out.compose(AT[0]!.lerp(AT[1]!, k), ROUND[0]!.slerp(ROUND[1]!, k), SIZE.setScalar(1));
}
const AT = [new Vector3(), new Vector3()] as const;
const ROUND = [new Quaternion(), new Quaternion()] as const;
const SIZE = new Vector3();

const ORDER = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'] as const;
const REST = [new Vector3(), new Vector3()] as const;
const THROWN = { x: 0.34, y: 0.3, z: -0.62 } as const;

export class HelterRide implements Ridden {
  readonly name: string;
  readonly seconds = RACE.seconds;
  readonly shouts = 0;
  readonly icon = 'mat';
  readonly bare = true;
  readonly beats = true;
  readonly carrier: HelterCarrier;
  private seat = 0;
  private t = 0;
  private line: string | null = null;
  private drop = false;
  private last = 0;
  private said = new Set<string>();
  private tally = { place: 0, many: 0, time: 0, cat: false, bops: 0, got: 0 };
  /** Where they look (a head doesn't fly round with every corner of the way), and for how long it is so. */
  private readonly looks = new Vector3(1, 0, 0);
  private fresh = true;
  /** "Dizzy?": nothing bobs, jolts or leans, and they look down at the slide before them, not at the town that flies past. */
  steady = false;
  /** How steady it is just now (0 to 1). */
  private still = 0;
  private sat: Sat | null = null;
  private names: readonly Sitter[] = [];

  constructor(t: ParkThing, picture: ParkPicture) {
    this.name = rideName(t);
    this.carrier = new HelterCarrier(t, picture);
  }

  private get race(): Race {
    return this.carrier.race;
  }
  private get me() {
    return this.race.mat(this.seat);
  }
  private get here(): Spot {
    return this.carrier.spots[this.seat]!;
  }
  private get climbs(): boolean {
    return this.t < BOP.till + 0.6;
  }

  get does(): readonly [string, string] {
    if (this.me.done && this.t > 1) return ['Cheer!', 'Sit back'];
    return this.climbs ? ['Bop!', 'Bop!'] : ['Lean in!', 'Lean out'];
  }
  get hint(): { text: string; till: number } {
    return this.climbs
      ? { text: '“Bop!” whoever is in front!', till: BOP.till }
      : { text: 'White is quick, red is sticky. Hold to lean in!', till: RACE.go + 5 };
  }
  /** In the air over the cushions. */
  get photoAt(): number {
    const { done } = this.me;
    return done ? done * H + PHOTO.after : RACE.seconds - 0.5;
  }
  speedAt(): number {
    return this.t > RACE.go && !this.me.done ? this.me.v : 0;
  }
  gauge(): readonly [string, string] {
    const { me, race, t } = this;
    if (t < RACE.go) return [`${Math.round(Math.max(0, this.here.at[1] - 0.25))}`, 'm up'];
    if (!me.done) return [ORDER[race.place(this.seat) - 1]!, `of ${race.many}`];
    return [race.time(this.seat)!.toFixed(1), 'seconds'];
  }
  /** Somebody to bop; soap on the other side, a moment ahead. */
  now(s: Sat): boolean {
    const { t, me } = this;
    if (t < RACE.go) return t > BOP.from && t < BOP.till && me.bops > 1.6;
    if (me.done) return false;
    const next = this.race.course.patches.find((p) => p.what === 'soap' && p.till > me.s + 0.8);
    const ahead = next ? next.from - me.s : 99;
    return ahead < 4.6 && ahead > -1 && (next!.line === 0) !== s.handsUp;
  }

  place(a: Aboard): void {
    const { carrier } = this;
    carrier.posing = false;
    this.seat = (a.mine ?? 0) % SEATS;
    this.names = a.all;
    this.t = a.t;
    if (a.t < 0.5) {
      this.said.clear();
      this.last = 0;
    }
    carrier.show(a);
    for (const o of carrier.news) this.tell(o);
    const { me, race } = this;
    if (a.out && a.t > 0.5) {
      const { tally } = this;
      if (a.t < 1.5) Object.assign(tally, { bops: 0, got: 0 });
      tally.many = race.many;
      tally.place = me.place;
      tally.time = race.time(this.seat) ?? 0;
      tally.cat = race.now.cat === this.seat;
    }
    if (a.t > RACE.go - 1 && this.once('ready')) this.line = 'Ready…';
    if (a.t > RACE.go && this.once('go')) this.line = 'Go!';
    const { over } = race.now;
    if (over && a.t > over * H + CROWNS + 0.5 && this.once('crown')) {
      const first = race.now.mats.findIndex((m) => m.place === 1);
      const who = this.whose(first);
      this.line = first === this.seat ? 'You win! The crown is yours!' : `${who ?? 'Somebody from the queue'} wins the crown!`; // prettier-ignore
    }
  }
  private once(what: string): boolean {
    if (this.said.has(what)) return false;
    this.said.add(what);
    return true;
  }
  /** The friend in this seat, by name; null: a guest. */
  private whose(seat: number): string | null {
    const o = this.names.find((q) => q.seat % SEATS === seat);
    return o ? (this.sat?.nameOf?.(o.id) ?? 'A friend') : null;
  }
  private tell({ seat, what, tick }: Did): void {
    const { me, race, tally } = this;
    const mine = seat === this.seat;
    if (what === 'bop') {
      const next = race.mat(seat).aims;
      if (mine) {
        tally.bops++;
        this.drop = true;
        const who = this.whose(next);
        this.line = who ? `You bopped ${who}!` : 'Bop!';
      } else if (next === this.seat) {
        tally.got++;
        this.line = `${this.whose(seat) ?? 'Somebody'} bopped you!`;
      }
    } else if (what === 'cat') {
      if (mine) this.line = 'A cat on your head! Bump to pass it on.';
      else if (this.said.has('cat'))
        this.line = `The cat likes ${this.whose(seat) ?? 'somebody else'} better.`;
      if (mine) this.said.add('cat');
      else this.said.delete('cat');
    } else if (what === 'bump' && me.bumped < 0.2 && me.shoved) {
      this.line = me.shoved > 0 ? 'Bump! Off you go!' : 'Bump!';
    } else if (what === 'home' && mine && tick !== this.last) {
      this.last = tick;
      this.drop = true;
      this.line = `${ORDER[me.place - 1]}! ${race.time(this.seat)!.toFixed(1)} seconds!`;
    }
  }
  tells(): string | null {
    const { line } = this;
    this.line = null;
    return line;
  }
  /** One bop to a press. */
  drops(): boolean {
    const { drop } = this;
    this.drop = false;
    return drop;
  }

  eyes(s: Sat, e: Eyes, dt: number, aspect: number): void {
    const { carrier, here, me } = this;
    carrier.mine = s.handsUp;
    this.sat = s;
    const { how, at, into } = here;
    const calm = this.steady || s.calm ? 1 : 0;
    this.still = this.fresh || !dt ? calm : clamp(this.still + (calm ? dt : -dt) / 0.6);
    const { still } = this;
    const moves = 1 - still;
    const down = how === 'sits' || how === 'flies' || how === 'sinks' ? 1 : how === 'hops' ? smooth(clamp((into - 0.45) / 0.55)) : how === 'runs' ? 1 - smooth(clamp(into / 0.2)) : 0; // prettier-ignore
    carrier.frame(this.seat, M);
    const bob = here.pace ? Math.abs(Math.sin(s.clock * (5 + here.pace * 2.6) * 0.5)) * 0.045 * moves : 0;
    const leans = carrier.leaning(this.seat);
    const sinks = how === 'sinks' ? EYE.sinks * into : 0;
    e.at.set(EYE.before - 0.22 * down, EYE.stands + bob + (EYE.sits - EYE.stands - bob) * down + sinks, leans * 0.1 * down + EYE.aside * (1 - down)); // prettier-ignore
    const hit = me.gotIt - SWING.hits;
    if (hit > 0 && hit < 0.6) e.at.y -= 0.16 * moves * Math.sin((hit / 0.6) * Math.PI);
    e.at.x += 0.05 * moves * carrier.shaken(this.seat);
    e.at.applyMatrix4(M);
    // What there is to see: whoever goes up before them, the way ahead, the cushions, and who comes down after them.
    if (how === 'stands' || how === 'climbs' || how === 'runs' || (how === 'hops' && into < 0.3)) {
      const way = carrier.ahead[this.seat]!;
      W.set(Math.cos(way), 0, Math.sin(way));
      const up = clamp((at[1] - 0.3) / 1.2) * clamp((SKELTER.h - 0.4 - at[1]) / 1.2);
      W.y = (0.38 - 0.2 * still) * up + (aspect < 1 ? 0.12 : 0.02);
      // (Whom they bop they look at.)
      const turns = carrier.turnsTo(this.seat) * moves;
      if (turns)
        W.lerp(
          carrier
            .over(me.aims, V)
            .setY(V.y - 0.75)
            .sub(e.at)
            .normalize(),
          turns,
        );
    } else if (how === 'flies') {
      W.set(HEAP.x + 0.6, 0.25 + 0.9 * into, HEAP.z).sub(e.at);
    } else if (how === 'sinks') {
      const back = smooth(clamp((this.t - me.done * H - FLIES - 0.45) / (0.8 + 0.8 * still)));
      // Back to where the others come from; and once all are down, to whoever has the crown.
      const { over, mats } = this.race.now;
      V.set(1.0, 1.35, -3.5);
      if (over && this.t > over * H + 0.2) {
        const first = mats.findIndex((m) => m.place === (me.place === 1 ? 2 : 1));
        if (first >= 0) carrier.over(first, V).setY(V.y - 0.62);
      }
      W.set(3, -0.1, 0).lerp(V.sub(e.at), back);
    } else {
      const on = Math.max(me.s, -2.5) + 3.3 - 0.8 * still;
      const p = theChute.at(Math.min(on, LONG + 1), 0.45 + (me.line - 0.45) * 0.35).at;
      W.set(p[0], p[1] + 0.42 - 0.34 * still, p[2]).sub(e.at);
    }
    W.normalize();
    if (this.fresh || !dt) this.looks.copy(W);
    else
      this.looks
        .lerp(W, 1 - Math.exp(-dt * (how === 'sits' ? 9 : carrier.turnsTo(this.seat) ? 16 : 5.5)))
        .normalize();
    this.fresh = false;
    e.look.copy(this.looks);
    e.up.copy(UP);
    if (how === 'sits') e.up.addScaledVector(V.setFromMatrixColumn(M, 2), 0.1 * leans * moves).normalize();
    square(e);
    this.wide = aspect > 1;
    carrier.upright = aspect < 1;
    carrier.eye.copy(e.at);
    this.sees.makeBasis(e.side, e.up, V.copy(e.look).negate()).setPosition(e.at);
  }
  /** On the edges of their mat: over their head, or before them; or up in the air. */
  holds(s: Sat, hands: Hands): void {
    const { here, carrier, me } = this;
    const e = this.sees;
    carrier.mat(this.seat, M).premultiply(N.copy(e).invert());
    const race = here.how === 'sits' || (here.how === 'hops' && here.into > 0.6);
    const loose =
      here.how === 'flies' || here.how === 'sinks' ? 1 : me.shoved ? clamp(1 - me.bumped / 0.45) : 0;
    const waves = here.how === 'sinks' ? Math.max(s.up, smooth(clamp(1 - (this.t - me.done * H - FLIES - 1) / 0.8))) : loose; // prettier-ignore
    for (const [i, side] of [-1, 1].entries()) {
      const v = REST[i]!;
      v.set(race ? MATS.long * 0.5 : 0.1, race ? 0.24 : 0, side * (race ? 0.24 : MATS.wide / 2)).applyMatrix4(M); // prettier-ignore
      if (here.how === 'sinks') v.set(side * 0.3, -0.42, -0.62);
      const wave = s.calm ? 0 : Math.sin(s.clock * 12 + side) * 0.05;
      v.lerp(V.set(side * THROWN.x * (this.wide ? 1 : 0.55), THROWN.y + wave, THROWN.z), waves);
      // (As far as an arm goes.)
      if (v.length() > 1.05) v.setLength(1.05);
    }
    hands.hold(e, REST[0], REST[1]);
  }
  /** Their eyes as they face, for what they hold. */
  private readonly sees = new Matrix4();
  private wide = true;
  turned(): number {
    return 0;
  }
  view(_: Sat, aspect: number): number {
    const quick = this.me.v ? clamp((this.speedAt() - 3) / 3) * 7 * (1 - this.still) : 0;
    // (What flies past at the edges makes the most of it.)
    return (aspect > 1 ? 66 : 84) - 8 * this.still + quick;
  }
  towards(seat: number, s: Sat): number {
    this.carrier.over(seat, V).applyMatrix4(this.carrier.frame(s.seat % SEATS, M).invert());
    const right = Math.atan2(V.z, V.x);
    return Math.abs(right) < 0.35 ? 0 : right * 0.55;
  }
  feet(legs: Person, s: Sat): void {
    this.carrier.tall(this.seat, legs.crown);
    this.carrier.sits(legs, this.seat, { time: s.calm ? 0 : s.clock, up: 0, id: 0 });
  }

  hear(sounds: SeatSounds, from: number, to: number, s: Sat): void {
    const { carrier, race, me, here } = this;
    if (to < this.heard) {
      this.organ = 0;
      this.due = [];
      this.lands = [];
    }
    this.heard = to;
    // The wind, and the mat on the slide.
    sounds.air(this.speedAt() / 5.5);
    if (to - from > 1) return;
    const at = (t: number) => from < t && to >= t;
    const steps = (t: number) => Math.floor(t * 3.1);
    if (here.pace > 0.5 && steps(to) !== steps(from)) sounds.play('pad', 0.5);
    for (const t of [RACE.ready, RACE.ready + 1]) if (at(t)) sounds.play('pip');
    if (at(RACE.go)) {
      sounds.play('pip', 1);
      sounds.play('cheer', 0.4);
    }
    for (const o of carrier.news) {
      // (What is near is loud; what is round the tower isn't.)
      const near = o.seat === this.seat ? 1 : clamp(1 - Math.abs(race.mat(o.seat).s - me.s) / 9) * 0.6;
      const got = o.what === 'bop' && race.mat(o.seat).aims === this.seat;
      if (o.what === 'bop') this.due.push({ t: o.tick * H + SWING.hits, how: got || near === 1 ? 1 : 0.35 });
      else if (o.what === 'home') this.lands.push({ t: o.tick * H + FLIES, how: near === 1 ? 1 : 0.55 });
      else if (near > 0.1) {
        if (o.what === 'soap') sounds.play('suds', near);
        else if (o.what === 'jam') sounds.play('squelch', near);
        else if (o.what === 'cat') sounds.play('miaow', near);
        else if (o.what === 'bump') sounds.play('boing', near * 0.8);
        else if (near === 1) sounds.play('bar');
      }
      if (o.what === 'home' && o.seat === this.seat) sounds.play('mine');
    }
    this.due = this.due.filter(({ t, how }) => t > to || (sounds.play('bop', how), false));
    this.lands = this.lands.filter(({ t, how }) => t > to || (sounds.play('flump', how), false));
    const { over } = race.now;
    if (over && at(over * H + CROWNS + 0.55)) {
      sounds.play('fanfare');
      sounds.play('cheer', s.mates.length ? 0.8 : 0.5);
    }
    // The organ plays for the race, a little quicker than for the horses.
    if (to > RACE.up && to < RACE.back) {
      const next = this.organ + (to - from) * (to > RACE.go ? 1.22 : 0.96);
      sounds.tune(this.organ || -1e-3, next, 0.75, to > RACE.go ? 1.06 : 1);
      this.organ = next;
    }
  }
  private organ = 0;
  /** What they last heard of the round (s): once, at the start of one, the organ begins again. */
  private heard = Infinity;
  private due: { t: number; how: number }[] = [];
  private lands: { t: number; how: number }[] = [];

  pose(me: Person, s: Sat): void {
    this.carrier.posing = true;
    this.carrier.tall(this.seat, me.crown);
    this.carrier.sits(me, this.seat, { time: s.clock || 1, up: 0, id: 0 });
  }
  photographer(_: Sat, cam: PerspectiveCamera, look: Vector3, up: Vector3): number {
    cam.position.set(...PHOTO.at);
    look
      .set(...PHOTO.to)
      .sub(cam.position)
      .normalize();
    up.copy(UP);
    return PHOTO.fov;
  }

  caption(): string {
    const { me, race } = this;
    if (!me.place) return 'all the way down';
    const cat = race.now.cat === this.seat ? ' · with a cat' : '';
    return `${ORDER[me.place - 1]} of ${race.many} · ${race.time(this.seat)!.toFixed(1)} s${cat}`;
  }
  words(): { fact: string; said: string } {
    const { place, many, time, cat, bops, got } = this.tally;
    if (!place) return { fact: 'All the way down on a mat', said: 'And the cushions caught you.' };
    const fact = `${ORDER[place - 1]} of ${many}, in ${time.toFixed(1)} seconds`;
    const said = cat
      ? 'The cat never woke up.'
      : place === 1
        ? 'Nobody has a quicker mat!'
        : place === many
          ? 'You saw the most of the view, then.'
          : got > bops
            ? 'And somebody still wants a bop back.'
            : 'More soap next time!';
    return { fact, said };
  }

  dispose(): void {
    this.carrier.dispose();
  }
}
