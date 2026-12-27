import { Color, Group, Matrix4, MeshLambertMaterial, Vector3, type Camera } from 'three';
import type { Quality } from '../../client/settings';
import { prefersReducedMotion } from '../../client/settings';
import { PIT_STATES } from '../../data/dig';
import { Clods } from './clods';
import type { FindPost, FindShow } from './find';
import { warmed } from './lamplight';
import { DEEPEST, floorAt, RIM } from './pit';
import { BOW, half, MAST, PAINT, shipBits, STERN } from './shipBody';
import { ALL, Bits, FAR, FOOT, hose, MID, NEAR, type Bit } from './shipKit';
import { berth, FLIES, heapAt, homeOf, LAIN, lieAt, LINE, onItsWay, onLine, PIECES, pieceOf, POPS, seenFrom, sprungAt, stuckOf, tieOf, type Lie, type ShipBit } from './shipPieces'; // prettier-ignore
import { shipSolid } from './shipSolid';
import { Soup, type P } from './soup';
import { thingBits } from './shipThings';

/**
 * The pirate ship as she is drawn in the pit (docs/plans/the-dig.md): whatever of her the state shows, in one mesh, with
 * its heaps of earth; what is pulled out of them; and, when nothing holds her any more, the whole of her coming up like a
 * cork, with her masts and her sails after her.
 */

/** What a picture has room for. */
interface ShipCost {
  /** So near she is drawn whole (m). */
  near: number;
  clods: number;
  shadows: boolean;
  slim: boolean;
}
const SMALL: ShipCost = { near: 110, clods: 60, shadows: false, slim: true };
export const SHIP_COST: Record<Quality, ShipCost> = {
  phone: SMALL,
  low: SMALL,
  medium: { near: 190, clods: 110, shadows: true, slim: false },
  high: { near: 280, clods: 160, shadows: true, slim: false },
};

const EARTHS = ['#7d5336', '#8d6040', '#9c6d49'].map((c) => new Color(c));
/** A rope to pull on: one sees from the lawn where there is one. */
export const ROPE = ['#e2452c', '#fff4df'].map((c) => new Color(c)) as [Color, Color];

/** Bits of rnd that stay the same. */
const rough = (n: number): number => {
  const s = Math.sin(n * 91.7 + 3.1) * 43758.5453;
  return s - Math.floor(s);
};
/** A face of earth, whichever way round its corners are given: it looks up. */
function clay(s: Soup, p: [P, P, P, P], c: Color): void {
  const [a, b, d] = [0, 1, 2].map((k) => new Vector3(...p[k]!)) as [Vector3, Vector3, Vector3];
  let n = b.sub(a).cross(d.sub(a));
  if (n.lengthSq() < 1e-9) n = new Vector3(...p[2]).sub(a).cross(new Vector3(...p[3]).sub(a));
  n.normalize();
  if (n.y < 0) {
    p = [p[3], p[2], p[1], p[0]];
    n.negate();
  }
  const m: P = [n.x, n.y, n.z];
  s.patch(p, [m, m, m, m], [c, c, c, c]);
}

/** A third of a heap of earth, its foot at nought: so wide and so high. */
function lump(wide: number, high: number, third: number, seed: number, coarse: boolean): Soup {
  const s = new Soup();
  const sides = coarse ? 2 : 4;
  const rows = [
    [1.15, -0.12],
    [0.86, 0.42],
    [0.46, 0.86],
    [0, 1],
  ] as const;
  const at = (i: number, j: number): P => {
    const k = (third * sides + i) % (sides * 3);
    const a = (k / (sides * 3)) * Math.PI * 2;
    const f = 0.88 + rough(seed * 7 + j * 31 + k) * 0.26;
    const [r, y] = rows[j]!;
    return [Math.cos(a) * r * wide * f, y * high * (j === 1 ? f : 1), Math.sin(a) * r * wide * f];
  };
  for (let i = 0; i < sides; i++)
    for (let j = 0; j + 1 < rows.length; j++)
      clay(s, [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)], EARTHS[(i + j + third) % 3]!);
  return s;
}

/** The end of a rope that lies before a heap: striped, with a knot in it. */
function tail(coarse: boolean): Soup {
  const s = new Soup(coarse ? 4 : 99);
  const line: P[] = [[0, 0.5, 0], [0.5, 0.2, 0.1], [0.95, 0.06, -0.06], [1.4, 0.06, 0.12], [1.8, 0.06, 0.02]]; // prettier-ignore
  hose(s, line, 0.075, (k) => ROPE[k % 2]!, 5);
  s.egg([1.88, 0.09, 0.02], [0.15, 0.12, 0.15], ROPE[0], 6, 4);
  return s;
}

/** The washing line itself, in two swags. */
function line(up: 0 | 1): Soup {
  const s = new Soup();
  for (const k of [0, 1] as const) {
    const at = (t: number): P => [...onLine(k, t, { ...LAIN, line: up }), 0];
    for (let i = 0; i < 5; i++) s.pipe(at(i / 5), at((i + 1) / 5), 0.035, ROPE[1], 3);
  }
  return s;
}
/** The pole in her bow it goes to. */
const jack = (): Soup =>
  new Soup(5).pipe([LINE.lay[2][0], -1.4, 0], [LINE.lay[2][0], 2.55, 0], 0.09, new Color('#c98f55'), 5);

/** Earth that lies along her sides, as a sea does. */
function swell(coarse: boolean): Soup {
  const s = new Soup();
  const n = coarse ? 14 : 22;
  const at = (i: number, out: number, y: number): P => {
    const k = i % n;
    const a = (k / n) * Math.PI * 2;
    const f = rough(k + 11);
    const x = Math.cos(a) * 11.4;
    const z = Math.sin(a) * Math.max(0.9, half(Math.max(STERN, Math.min(BOW, x))));
    const o = out * (0.8 + f * 0.5);
    return [x * 0.93 + Math.cos(a) * o, y * (0.7 + f * 0.6), z * 0.9 + Math.sin(a) * o];
  };
  const rows: readonly (readonly [number, number])[] = [
    [-0.4, 0.55],
    [0.55, 0.4],
    [1.5, -0.06],
  ];
  for (let k = 0; k < n; k++)
    for (let j = 0; j < 2; j++)
      clay(s, [at(k, ...rows[j]!), at(k + 1, ...rows[j]!), at(k + 1, ...rows[j + 1]!), at(k, ...rows[j + 1]!)], EARTHS[(k + j) % 3]!); // prettier-ignore
  return s;
}

/** What shines at night: her windows and her lantern. */
const GLOWS = [
  [PAINT.glass, new Color(3.4, 2.1, 0.8)],
  [PAINT.lamp, new Color(4.5, 3, 1.2)],
] as const;
const WASHING: readonly ShipBit[] = ['sock1', 'pants', 'sock2', 'jersey', 'sock3', 'towel'];

/** What hangs is stirred by a wind there isn't: so far (radians), and how slowly (s). */
const STIRS: Partial<Record<ShipBit, readonly [by: number, every: number]>> = {
  flag: [0.16, 2.3],
  sock1: [0.13, 1.9],
  pants: [0.09, 2.4],
  sock2: [0.13, 2.1],
  jersey: [0.08, 2.6],
  sock3: [0.16, 1.7],
  towel: [0.07, 2.9],
};
/** A thing by its own name, whichever way it is drawn. */
const plain = (name: string): ShipBit => name.replace('Far', '') as ShipBit;

export class ShipShow implements FindShow {
  readonly group = new Group();
  readonly clods: Clods;
  shifted = true;
  solid: ReturnType<typeof shipSolid> | null = null;
  /** How near she is drawn as more than what one sees from the clouds (m). */
  near: number;
  /** Told once she stands there with everything up. */
  popped: (() => void) | null = null;

  private readonly names: string[] = [];
  private readonly bits: Bits;
  /** Where each thing is now, on the lot. */
  private readonly at = new Map<ShipBit, Matrix4>();
  private readonly material = new MeshLambertMaterial({ vertexColors: true });
  /** Where in the mesh the first heap's first lump is (each has three, and a rope), and the earth along her sides. */
  private readonly heaps: number;
  private readonly swell: number;
  /** How far each piece has been pulled (0 to 1), and how long ago it came out (s; null: it is in there). */
  private readonly pulled: number[];
  private readonly out: (number | null)[];
  /** Lumps that have fallen, a bit each. */
  private readonly fallen: number[];
  private readonly held = new Set<number>();
  /** Seconds since she began to come up; below nought: she hasn't. */
  private up: number;
  /** Seconds since her pole shot up out of the first hole (Infinity: long ago); below nought: it hasn't. */
  sprang: number;
  private clock = 0;
  private stirred = 0;
  private shone = 0;
  /** The washing that hangs before the nose of whoever has a rope in his hands: it is held aside. */
  private aside = '';
  private stir = false;
  private stale = true;
  private who = false;
  private readonly eye = new Vector3();
  /** Turned by somebody: her wheel, and which way her cannon looks (radians); it has jumped back so far (m). */
  private wheel = 0;
  private aim = 0;
  private kick = 0;

  constructor(
    readonly state: number,
    private free: number,
    cost: ShipCost,
  ) {
    this.near = cost.near;
    const seen = Math.min(state, PIT_STATES);
    const list: Bit[] = [];
    const add = (bit: Bit): number => list.push(bit) - 1;
    const all: Record<string, Bit> = {
      ...shipBits(cost.slim),
      ...thingBits(cost.slim),
      line: { soup: line(0), on: NEAR },
      lineUp: { soup: line(1), on: NEAR },
      jack: { soup: jack(), on: ALL },
    };
    for (const [name, bit] of Object.entries(all)) {
      if (seenFrom(plain(name)) > seen) continue;
      this.names.push(name);
      add(bit);
    }
    const pieces = state <= PIT_STATES ? PIECES[state - 1]! : [];
    this.heaps = list.length;
    pieces.forEach((p, k) => {
      for (let i = 0; i < 3; i++) add({ soup: lump(...p.heap, i, k + state * 9, cost.slim), on: ALL });
      add({ soup: tail(cost.slim), on: NEAR });
    });
    this.swell = seen >= PIT_STATES ? add({ soup: swell(cost.slim), on: ALL }) : -1;
    this.bits = new Bits(list, this.material, 'dig-ship');
    this.bits.mesh.castShadow = cost.shadows;
    this.pulled = pieces.map(() => 0);
    this.out = pieces.map((_, k) => (free & (1 << k) ? Infinity : null));
    this.fallen = pieces.map((_, k) => (free & (1 << k) ? 7 : 0));
    this.up = this.all ? Infinity : -1;
    this.sprang = state > 1 || this.out.every((o) => o !== null) ? Infinity : -1;
    this.clods = new Clods(cost.clods, (x, z) => floorAt(state, x, z) ?? RIM);
    if (seen >= 3) this.solid = shipSolid(this.lie);
    this.group.add(this.bits.mesh, this.clods.mesh);
    this.place();
    this.bits.send();
  }

  /** All of her is out: she may stand up. */
  private get all(): boolean {
    return this.state > PIT_STATES || (this.state === PIT_STATES && this.out.every((o) => o !== null));
  }
  /** She stands there with everything up. */
  get stands(): boolean {
    return this.up >= POPS;
  }
  /** Seconds since she began to come up; below nought: she hasn't. */
  get rising(): number {
    return this.up;
  }
  get lie(): Lie {
    return lieAt(this.up, sprungAt(this.sprang));
  }

  get triangles(): number {
    return this.bits.triangles;
  }

  places(): { x: number; z: number; yaw: number }[] {
    return [...this.at.values()].map((m) => ({ x: m.elements[12]!, z: m.elements[14]!, yaw: 0 }));
  }

  /** A place of hers (her own metres; 0: on her deck), on the lot. */
  deckAt(x: number, z: number, y = 0): Vector3 {
    return new Vector3(x, y, z).applyMatrix4(berth(this.lie));
  }
  /** Where a thing of hers is, on the lot; null: it isn't there. */
  where(b: ShipBit): Matrix4 | null {
    return this.at.get(b) ?? null;
  }

  // ---------------------------------------------------------------- everything to its place

  private place(): void {
    this.stale = false;
    const lie = this.lie;
    this.names.forEach((name, k) => {
      const m = this.spot(plain(name), lie);
      if (m) this.at.set(plain(name), m);
      else this.at.delete(plain(name));
      this.bits.put(k, m);
    });
    this.pulled.forEach((_, k) => {
      const h = heapAt(this.state, k);
      const m = new Matrix4().makeTranslation(h.x, h.y, h.z);
      for (let i = 0; i < 3; i++)
        this.bits.put(this.heaps + k * 4 + i, this.fallen[k]! & (1 << i) ? null : m);
      this.bits.put(this.heaps + k * 4 + 3, this.out[k] === null && !this.held.has(k) ? this.rope(k) : null);
    });
    if (this.swell >= 0) this.bits.put(this.swell, berth({ ...lie, deck: 0, heel: 0, pitch: 0 }));
  }

  /** Its rope lies toward whoever will pull it. */
  private rope(k: number): Matrix4 {
    const h = heapAt(this.state, k);
    const p = PIECES[this.state - 1]![k]!;
    const way = p.from + (rough(k + this.state) - 0.5) * 0.7;
    const r = p.heap[0] * 0.7;
    const m = new Matrix4().makeRotationY(-way);
    return m.setPosition(h.x + Math.cos(way) * r, h.y, h.z + Math.sin(way) * r);
  }

  private spot(b: ShipBit, lie: Lie): Matrix4 | null {
    const home = homeOf(b, lie);
    const k = pieceOf(this.state, b);
    const free = k < 0 ? Infinity : this.out[k]!;
    if (k >= 0 && (free === null || free < FLIES + 0.3)) {
      const p = PIECES[this.state - 1]![k]!;
      return onItsWay(stuckOf(this.state, p, b), home ?? homeOf(b, LAIN)!, this.pulled[k]!, free);
    }
    if (!home) return null;
    if (b === 'wheel' && this.wheel) return home.multiply(new Matrix4().makeRotationX(this.wheel));
    if (b === 'gun')
      return home
        .multiply(new Matrix4().makeRotationY(this.aim))
        .multiply(new Matrix4().makeTranslation(0, 0, -this.kick));
    if (this.aside.includes(`${b} `)) return null;
    const stir = STIRS[b];
    if (!stir || !this.stir) return home;
    const a = stir[0] * Math.sin((this.clock / stir[1]) * Math.PI * 2 + home.elements[12]!);
    return home.multiply(b === 'flag' ? new Matrix4().makeRotationY(a) : new Matrix4().makeRotationX(a));
  }

  // ---------------------------------------------------------------- what is done to her

  /** Somebody has this piece's rope in their hands: they draw it; or (false) has put it down. */
  hold(k: number, on: boolean): void {
    if (on) this.held.add(k);
    else this.held.delete(k);
    this.stale = true;
  }

  /** A piece has been pulled so far (0 to 1): it creeps, and its heap comes apart. */
  pull(k: number, by: number): void {
    if (this.out[k] !== null) return;
    this.pulled[k] = by;
    this.stale = true;
    for (let i = 0; i < 2; i++) if (by > 0.34 + i * 0.33) this.fall(k, i);
  }

  /** Where the rope is tied to a piece, on the lot; where its heap is; and from which way one pulls (radians). */
  tied(k: number): { at: Vector3; heap: { x: number; y: number; z: number }; high: number; from: number } {
    const p = PIECES[this.state - 1]![k]!;
    const b = p.bits[0]!;
    const m = this.at.get(b) ?? stuckOf(this.state, p, b);
    return { at: tieOf(p, m), heap: heapAt(this.state, k), high: p.heap[1], from: p.from };
  }

  private fall(k: number, i: number): void {
    if (this.fallen[k]! & (1 << i)) return;
    this.fallen[k]! |= 1 << i;
    this.stale = true;
    const h = heapAt(this.state, k);
    const [wide, high] = PIECES[this.state - 1]![k]!.heap;
    for (let n = 0; n < 7; n++) {
      const a = ((i + Math.random()) / 3) * Math.PI * 2;
      const r = wide * (0.3 + Math.random() * 0.6);
      const out = 0.7 + Math.random() * 1.6;
      this.clods.drop(h.x + Math.cos(a) * r, h.y + high * Math.random(), h.z + Math.sin(a) * r, Math.cos(a) * out, 0.8 + Math.random() * 1.8, Math.sin(a) * out, 0.07 + Math.random() * 0.13); // prettier-ignore
    }
  }

  set(free: number): void {
    const fresh = free & ~this.free;
    this.free = free;
    if (!fresh) return;
    this.out.forEach((o, k) => {
      if (o !== null || !(fresh & (1 << k))) return;
      this.out[k] = 0;
      for (let i = 0; i < 3; i++) this.fall(k, i);
    });
    this.stale = this.shifted = true;
    if (this.all && this.up < 0) this.up = -FLIES - 0.4;
    if (this.sprang < 0 && this.out.every((o) => o !== null)) this.sprang = -FLIES - 0.5;
  }

  /** Her wheel is turned on by so much (radians). */
  turnWheel(by: number): void {
    this.wheel += by;
    this.stale = true;
  }
  /** Which way her cannon looks, and how far it has jumped back. */
  point(aim: number, kick: number): void {
    if (aim === this.aim && kick === this.kick) return;
    this.aim = aim;
    this.kick = kick;
    this.stale = true;
  }

  update(dt: number, camera: Camera): void {
    this.clock += dt;
    let moving = false;
    this.out.forEach((o, k) => {
      if (o === null || o === Infinity) return;
      this.out[k] = o > FLIES + 0.4 ? Infinity : o + dt;
      moving = true;
    });
    if (this.sprang !== Infinity && this.out.every((o) => o !== null)) {
      this.sprang = this.sprang > 1.2 ? Infinity : this.sprang + dt;
      moving = true;
    }
    if (this.all && this.up !== Infinity) {
      const was = this.up;
      this.up += dt;
      moving = true;
      if (was < 0.9 && this.up >= 0.9) this.burst();
      // (Whoever stands on her deck comes up with it.)
      if (this.up > 0 && this.up < 2.3) this.solid = shipSolid(this.lie);
      if (this.up >= POPS) {
        this.up = Infinity;
        this.solid = shipSolid(this.lie);
        this.shifted = true;
        this.popped?.();
      }
    }
    camera.getWorldPosition(this.eye);
    const off = this.eye.distanceTo(this.group.getWorldPosition(new Vector3()));
    // (Not to and fro for a step.)
    const far = !this.who && off > this.near * (this.bits.level === FAR ? 0.92 : 1);
    this.bits.level = this.who ? FOOT : far ? FAR : MID;
    // What hangs is stirred a little, twenty times a second, for whoever is near enough to see it.
    this.stir = !far && (this.who || off < 90) && !prefersReducedMotion();
    if (this.stir && this.clock - this.stirred > 0.05) {
      this.stirred = this.clock;
      moving = true;
    }
    this.part();
    if (moving || this.stale) this.place();
    this.bits.send();
    this.clods.update(dt);
  }

  /** Whoever hauls sees what he hauls at: the washing nearer to him than that is out of the way. */
  private part(): void {
    let aside = '';
    if (this.held.size) {
      const at = this.group.worldToLocal(this.eye.clone());
      const [k] = this.held;
      const { heap } = this.tied(k!);
      const far = Math.hypot(at.x - heap.x, at.z - heap.z);
      for (const b of WASHING) {
        const m = this.at.get(b) ?? homeOf(b, this.lie);
        if (!m || pieceOf(this.state, b) === k) continue;
        const e = m.elements;
        if (Math.hypot(e[12]! - at.x, e[14]! - at.z) < Math.min(far + 0.4, 4.4)) aside += `${b} `;
      }
    }
    if (aside === this.aside) return;
    this.aside = aside;
    this.stale = true;
  }

  /** She comes up: earth flies all round her. */
  private burst(): void {
    const m = berth(LAIN);
    for (let n = 0; n < 60; n++) {
      const x = STERN + Math.random() * (BOW - STERN);
      const side = Math.random() < 0.7 ? 1 : -1;
      const p = new Vector3(x, 0, side * (half(x) + 0.3)).applyMatrix4(m);
      const out = 1 + Math.random() * 2.6;
      this.clods.drop(p.x, DEEPEST + 0.3, p.z, (Math.random() - 0.5) * 2, 2 + Math.random() * 4, -side * out, 0.1 + Math.random() * 0.2); // prettier-ignore
    }
  }

  lit(on: number): void {
    warmed(this.material.color, on);
    // (Somebody has left the light on, all this time.)
    if (Math.abs(on - this.shone) < 0.04 && (on > 0 || !this.shone)) return;
    this.shone = on;
    // (From the map more light than all of it is asked for: a lamp is on, or it isn't.)
    this.bits.glow(Math.min(1, on), GLOWS);
  }

  lookFrom(at: { x: number; z: number } | null): void {
    this.who = !!at;
  }

  posts(): readonly FindPost[] {
    const out: FindPost[] = [];
    // Her masts, as they stick out of a floor she lies under. (Once she stands they are of a piece with her: `solid`.)
    if (!this.stands)
      for (const x of this.state < 2 ? [MAST.x] : LINE.lay.map(([x]) => x)) {
        const p = new Vector3(x, 1.4, 0).applyMatrix4(berth(LAIN));
        out.push({ x: p.x, z: p.z, r: 0.35, y0: DEEPEST, y1: DEEPEST + 3.9 });
      }
    this.out.forEach((o, k) => {
      if (o !== null) return;
      const h = heapAt(this.state, k);
      const [wide, high] = PIECES[this.state - 1]![k]!.heap;
      out.push({ x: h.x, z: h.z, r: wide * 0.8, y0: DEEPEST, y1: h.y + high + 0.4 });
    });
    return out;
  }

  dispose(): void {
    this.bits.dispose();
    this.clods.dispose();
    this.material.dispose();
    this.group.removeFromParent();
  }
}
