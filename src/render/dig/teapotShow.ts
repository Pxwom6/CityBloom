import { Color, Group, Matrix4, MeshLambertMaterial, Vector3, type Camera } from 'three';
import type { Quality } from '../../client/settings';
import { prefersReducedMotion } from '../../client/settings';
import type { ClientWorld } from '../../client/world';
import { PIT_STATES } from '../../data/dig';
import { Clods } from './clods';
import type { FindPost, FindShow } from './find';
import { toLot, type Seat } from './hole';
import { warmed } from './lamplight';
import { DEEPEST, floorAt, FLOORS, RIM as LAWN } from './pit';
import { ALL, Bits, FAR, FOOT, MID, type Bit } from './shipKit';
import { FLIES, onItsWay } from './shipPieces';
import { Soup, type P } from './soup';
import { Steam } from './steam';
import { CHINA, PLACES, potBits, RIM, type Sight } from './teapotBody';
import { CUP_AT, heapAt, homeOf, HOPS, LANDS, LID, LID_AT, lidAt, LUMPS, lumpWay, PIECES, pieceOf, POPS, poseAt, POT, potAt, seenFrom, SHUT, SIDES, SPOUT_ROPE, stuckOf, SUNK, tipOf, type Lift, type PotBit, type PotPiece } from './teapotPieces'; // prettier-ignore
import { cupSolid } from './teapotSolid';
import { crockery, CUP, vent } from './teapotThings';

/**
 * The giant's teapot as it is drawn in the pit (docs/plans/the-dig.md): as much of it as the state shows, what lies about
 * it, its heaps of earth with steam coming out of them, and how it hops out of the ground when there is enough of that.
 */

interface PotCost {
  /** So near it is drawn whole (m). */
  near: number;
  clods: number;
  puffs: number;
  shadows: boolean;
  slim: boolean;
}
const SMALL: PotCost = { near: 110, clods: 50, puffs: 34, shadows: false, slim: true };
export const POT_COST: Record<Quality, PotCost> = {
  phone: SMALL,
  low: SMALL,
  medium: { near: 190, clods: 90, puffs: 60, shadows: true, slim: false },
  high: { near: 280, clods: 140, puffs: 90, shadows: true, slim: false },
};

const EARTHS = ['#7d5336', '#8d6040', '#9c6d49', '#a9764c'].map((c) => new Color(c));
/** Its painted windows, at night. */
const GLOWS = [[CHINA.pane, new Color(4, 2.7, 1.1)]] as const;

const rough = (n: number): number => {
  const s = Math.sin(n * 91.7 + 3.1) * 43758.5453;
  return s - Math.floor(s);
};
/** A face of earth, whichever way round its corners are given: it looks away from under the heap. */
function clay(s: Soup, p: [P, P, P, P], c: Color): void {
  const v = p.map((q) => new Vector3(...q));
  const across = (a: number, b: number) => v[a]!.clone().sub(v[0]!).cross(v[b]!.clone().sub(v[0]!));
  let n = across(1, 2);
  if (n.lengthSq() < 1e-9) n = across(2, 3);
  const out = v[0]!
    .clone()
    .add(v[2]!)
    .multiplyScalar(0.5)
    .sub(new Vector3(0.2, -0.1, 0));
  if (n.dot(out) < 0) {
    p = [p[3], p[2], p[1], p[0]];
    n.negate();
  }
  n.normalize();
  const m: P = [n.x, n.y, n.z];
  s.patch(p, [m, m, m, m], [c, c, c, c]);
}
/** A third of a heap, lying along +x from its middle: a lump that comes off whole. */
function lump(wide: number, high: number, seed: number, coarse: boolean): Soup {
  const s = new Soup();
  const n = coarse ? 3 : 5;
  const rows = [[1.12, -0.12], [1, 0.36], [0.72, 0.8], [0.3, 1.02], [0, 1]] as const; // prettier-ignore
  const at = (i: number, j: number): P => {
    const a = ((i / n) * 2 - 1) * (Math.PI / 3);
    const [r, y] = rows[j]!;
    // (Fat in the middle and thin where it meets the next: one sees that there are three.)
    const belly = Math.cos(a * 1.5);
    const fat = (0.86 + 0.2 * belly + (rough(seed * 7 + j * 31 + i) - 0.5) * 0.1) * r * wide;
    return [Math.cos(a) * fat, y * high * (0.86 + 0.16 * belly), Math.sin(a) * fat];
  };
  for (let i = 0; i < n; i++)
    for (let j = 0; j + 1 < rows.length; j++)
      clay(s, [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)], EARTHS[(i + j + seed) % 4]!);
  // Its two sides, where the others were.
  for (const i of [0, n]) {
    const m: P = [-Math.sin(Math.PI / 3), 0, i ? Math.cos(Math.PI / 3) : -Math.cos(Math.PI / 3)];
    for (let j = 0; j + 2 < rows.length; j++) {
      const [a, b] = [at(i, j), at(i, j + 1)];
      const p: [P, P, P, P] = [[0, a[1], 0], a, b, [0, b[1], 0]];
      const c = EARTHS[0]!;
      s.patch(i ? p : [p[3], p[2], p[1], p[0]], [m, m, m, m], [c, c, c, c]);
    }
  }
  return s;
}

/** A thing by its own name, whichever way it is drawn. */
const plain = (name: string): PotBit => name.replace('Far', '') as PotBit;
const isSight = (name: string): boolean => /\d$/.test(name);
const shift = (x: number, y: number, z: number): Matrix4 => new Matrix4().makeTranslation(x, y, z);

/** What somebody down there does to it: `TeapotPlay` says so every frame. */
export interface Played {
  lift: Lift;
  /** How far it bows and how much comes out (0 to 1), and how high the tea is in the cup (m over its foot). */
  bow: number;
  pour: number;
  level: number;
}
/** As high as it is when nobody has poured any. */
export const COLD = 1.02;

/** What one sees of a town from afar, and how much each counts for. */
const COUNTS: Record<Sight, number> = { tree: 0, house: 1, works: 1.7, block: 2, tower: 3.4 };
const PLAIN = ['house', 'tree', 'house', 'block', 'tree'] as const;

export class TeapotShow implements FindShow {
  readonly group = new Group();
  readonly clods: Clods;
  readonly steam: Steam;
  shifted = true;
  solid: ReturnType<typeof cupSolid> | null = null;
  near: number;
  readonly played: Played = { lift: { ...SHUT }, bow: 0, pour: 0, level: COLD };

  private readonly names: string[] = [];
  private readonly bits: Bits;
  private readonly at = new Map<PotBit, Matrix4>();
  private readonly material = new MeshLambertMaterial({ vertexColors: true });
  /** Where in the mesh the first heap's first lump is: each heap has its lumps, and then their holes. */
  private readonly heaps: number;
  private readonly pieces: readonly PotPiece[];
  /** Lumps that are off, a bit each; and how long ago a piece came out (s; null: it is in there). */
  private readonly off: number[];
  private readonly out: (number | null)[];
  /** A thumb is on this hole: which heap, which lump, and how full it is (0 to 1). */
  private swollen: { k: number; i: number; p: number } | null = null;
  /** Seconds since it began to rattle; below nought: it hasn't. */
  private up: number;
  private clock = 0;
  private breath = 0;
  private toots = 0;
  private shone = 0;
  private still = '';
  private stale = true;
  private who = false;
  /** What is painted on it. Until it is told of the town it stands by, that is what is on any teapot. */
  private town: Sight[] = Array.from({ length: PLACES }, (_, k) => PLAIN[k % PLAIN.length]!);
  private pot = new Matrix4();
  private filled = 0;
  private readonly eye = new Vector3();

  constructor(
    readonly state: number,
    private free: number,
    cost: PotCost,
  ) {
    this.near = cost.near;
    const seen = Math.min(state, PIT_STATES);
    const list: Bit[] = [];
    const all: Record<string, Bit> = { ...potBits(cost.slim), ...crockery(cost.slim) };
    for (const [name, bit] of Object.entries(all)) {
      const picture = isSight(name) || name === 'smudge';
      if (picture ? seen < PIT_STATES : seenFrom(plain(name)) > seen) continue;
      this.names.push(name);
      list.push(bit);
    }
    this.pieces = state <= PIT_STATES ? PIECES[state - 1]! : [];
    this.heaps = list.length;
    this.pieces.forEach((p, k) => {
      for (let i = 0; i < LUMPS; i++)
        list.push({ soup: lump(...p.heap, i + k * 3 + state * 9, cost.slim), on: ALL });
      for (let i = 0; i < LUMPS; i++) list.push({ soup: vent(), on: MID | FOOT });
    });
    this.bits = new Bits(list, this.material, 'dig-teapot');
    this.bits.mesh.castShadow = cost.shadows;
    this.off = this.pieces.map((_, k) => (free & (1 << k) ? 7 : 0));
    this.out = this.pieces.map((_, k) => (free & (1 << k) ? Infinity : null));
    this.up = this.all ? Infinity : -1;
    this.clods = new Clods(cost.clods, (x, z) => floorAt(state, x, z) ?? LAWN);
    this.steam = new Steam(cost.puffs, cost.slim);
    this.fill();
    this.group.add(this.bits.mesh, this.clods.mesh, this.steam.mesh);
    this.place();
    this.bits.send();
  }

  private get all(): boolean {
    return this.state > PIT_STATES || (this.state === PIT_STATES && this.out.every((o) => o !== null));
  }
  /** It stands there with its lid on. */
  get stands(): boolean {
    return this.up >= POPS;
  }
  /** Seconds since it began to rattle; below nought: it hasn't. */
  get rising(): number {
    return this.up;
  }
  get triangles(): number {
    return this.bits.triangles + this.steam.triangles;
  }
  places(): { x: number; z: number; yaw: number }[] {
    return [...this.at.values()].map((m) => ({ x: m.elements[12]!, z: m.elements[14]!, yaw: 0 }));
  }
  /** Where a thing is, on the lot; null: it isn't there. */
  where(b: PotBit): Matrix4 | null {
    return this.at.get(b) ?? null;
  }

  // ---------------------------------------------------------------- its picture

  /**
   * The town it stands by is the one that is painted on it, as one would see it who turned round once. It goes all the way
   * round the pot, wherever it lies: most digs are at the edge of a town, and from three sides there would be trees.
   */
  look(world: Pick<ClientWorld, 'buildings'>, at: Seat): void {
    const seen: { what: Sight; a: number; far: number }[] = [];
    for (const b of world.buildings.values()) {
      const p = toLot(at, b.x, b.z);
      const [x, z] = [p.x - POT.x, p.z - POT.z];
      const far = Math.hypot(x, z);
      if (far > 1_500) continue;
      const what: Sight = b.def.startsWith('I') ? 'works' : b.density > 2 ? 'tower' : b.density > 1 ? 'block' : 'house'; // prettier-ignore
      seen.push({ what, a: Math.atan2(z, x), far });
    }
    seen.sort((p, q) => p.a - q.a || p.far - q.far);
    // (Now and then a tree. And high and low by turns, as long as there are both: towers all round would be a fence.)
    const share = seen.length / (PLACES - PLACES / 5);
    let from = 0;
    this.town = Array.from({ length: PLACES }, (_, k): Sight => {
      if (k % 5 === 4) return 'tree';
      const high = k % 2 === 1;
      let [best, most]: [Sight, number] = ['tree', 0];
      for (const o of seen.slice(Math.floor(from * share), Math.floor((from + 1) * share))) {
        const its = (COUNTS[o.what] / (60 + o.far)) * ((o.what === 'tower' || o.what === 'block') === high ? 12 : 1); // prettier-ignore
        if (its > most) [best, most] = [o.what, its];
      }
      from++;
      return best;
    });
    this.stale = true;
  }
  get picture(): readonly Sight[] {
    return this.town;
  }

  // ---------------------------------------------------------------- everything to its place

  private place(): void {
    this.stale = false;
    this.pot = potAt(poseAt(this.up), this.stands ? this.played.bow : 0);
    this.names.forEach((name, k) => {
      const b = plain(name);
      const m = this.spot(b);
      if (m) this.at.set(b, m);
      else this.at.delete(b);
      this.bits.put(k, m);
    });
    this.pieces.forEach((p, k) => {
      for (let i = 0; i < LUMPS; i++) {
        const m = this.off[k]! & (1 << i) ? null : this.lumpAt(k, i);
        const at = this.heaps + k * LUMPS * 2 + i;
        this.bits.put(at, m);
        this.bits.put(at + LUMPS, m && m.clone().multiply(this.hole(p)));
      }
    });
  }
  private lumpAt(k: number, i: number): Matrix4 {
    const h = heapAt(this.state, k);
    const s = this.swollen;
    const full = s?.k === k && s.i === i ? s.p : 0;
    const way = lumpWay(this.pieces[k]!, i);
    // (It swells, and at the last it can hardly hold itself.)
    const wild = full > 0.6 ? Math.sin(this.clock * 55) * 0.09 * (full - 0.6) : 0;
    const out = 0.2 * full;
    const m = new Matrix4().makeRotationY(-way);
    m.setPosition(h.x + Math.cos(way) * out, h.y + 0.06 * full, h.z + Math.sin(way) * out);
    const wide = 1 + 0.34 * full + wild;
    return m.scale(new Vector3(wide, 1 + 0.5 * full - wild, wide));
  }
  /** Where the hole in a lump is, in the lump's own metres. */
  private hole({ heap: [wide, high] }: PotPiece): Matrix4 {
    return shift(wide * 0.66, high * 0.86, 0).multiply(new Matrix4().makeRotationZ(-0.62));
  }

  private spot(b: PotBit): Matrix4 | null {
    const { up, played, pot, stands } = this;
    if (isSight(b)) {
      const k = Number(/\d+$/.exec(b)![0]);
      return up > 0 && b === `${this.town[k]!}${k}` ? pot : null;
    }
    switch (b) {
      case 'pot':
      case 'arms':
      case 'trim':
      case 'tea':
        return pot;
      case 'smudge':
        return up > 0 ? pot : null;
      case 'moles': {
        const o = played.lift.open;
        if (!stands || o <= 0.02) return null;
        const y = RIM.tea - 1.4 + 1.62 * Math.min(1, o * 1.4) + 0.05 * Math.sin(this.clock * 2.4);
        return pot.clone().multiply(shift(0, y, 0));
      }
      case 'pullL':
      case 'pullR': {
        if (!stands) return null;
        const side = b === 'pullL' ? 'l' : 'r';
        const m = pot.clone().multiply(shift(0, -0.32 * played.lift[side], 0));
        return m.multiply(new Matrix4().makeRotationY(-SIDES[side]));
      }
      case 'pullS': {
        if (!stands) return null;
        const p = new Vector3(SPOUT_ROPE.x, SPOUT_ROPE.y, SPOUT_ROPE.z).applyMatrix4(pot);
        return new Matrix4().makeRotationY(0.8).setPosition(p);
      }
      case 'stream': {
        if (!stands || played.pour < 0.03) return null;
        const p = tipOf(pot);
        const low = DEEPEST + CUP.foot + played.level;
        const m = shift(p.x + 0.12, p.y - 0.1, p.z).multiply(new Matrix4().makeRotationZ(0.06));
        return m.scale(new Vector3(played.pour, p.y - 0.1 - low, played.pour));
      }
      case 'pool':
        return homeOf('cup', this.state)!.multiply(shift(0, played.level, 0));
      case 'lid':
        if (this.all) return lidAt(up, this.clock, pot, played.lift);
    }
    const home = homeOf(b, this.state, this.clock);
    const k = pieceOf(this.state, b);
    const free = k < 0 ? Infinity : this.out[k]!;
    if (!home || (free !== null && free > FLIES + 0.3)) return home;
    const done = LUMPS - this.left(k).length;
    const full = this.swollen?.k === k ? this.swollen.p : 0;
    return onItsWay(stuckOf(this.state, this.pieces[k]!), home, done * 0.3 + full * 0.12, free);
  }

  // ---------------------------------------------------------------- what is done to it

  /** Lumps of a heap that are still on it. */
  left(k: number): number[] {
    return [0, 1, 2].filter((i) => !(this.off[k]! & (1 << i)));
  }
  /** Where the hole of a lump is, and the way out of it, on the lot. */
  ventAt(k: number, i: number): { at: Vector3; out: Vector3 } {
    const m = this.lumpAt(k, i).multiply(this.hole(this.pieces[k]!));
    return { at: new Vector3(0, 0.12, 0).applyMatrix4(m), out: new Vector3(0, 1, 0).transformDirection(m) };
  }
  heap(k: number): { x: number; y: number; z: number; wide: number; high: number; from: number } {
    const p = this.pieces[k]!;
    return { ...heapAt(this.state, k), wide: p.heap[0], high: p.heap[1], from: p.from };
  }

  /** A thumb is on a hole, and behind it there is so much (0 to 1); null: there is none on any. */
  swell(s: { k: number; i: number; p: number } | null): void {
    if (!s && !this.swollen) return;
    this.swollen = s;
    this.stale = true;
  }
  /** Out of the holes of a heap nobody has a thumb on it comes the harder. */
  hiss(k: number, but: number, hard: number): void {
    for (const i of this.left(k)) {
      if (i === but) continue;
      const { at, out } = this.ventAt(k, i);
      const v = 0.8 + hard * 2.6;
      this.steam.puff(at, out.x * v, out.y * v, out.z * v, 0.13 + hard * 0.12, 0.55 + hard * 0.3);
    }
  }
  /** A lump comes off. */
  pop(k: number, i: number): void {
    if (this.off[k]! & (1 << i)) return;
    this.off[k]! |= 1 << i;
    this.stale = true;
    const { x, y, z, wide, high } = this.heap(k);
    const way = lumpWay(this.pieces[k]!, i);
    const r = Math.random;
    for (let n = 0; n < 9; n++) {
      const a = way + (r() - 0.5) * 1.7;
      const [out, v] = [wide * (0.35 + r() * 0.5), 1.2 + r() * 2];
      this.clods.drop(x + Math.cos(a) * out, y + high * (0.2 + r() * 0.7), z + Math.sin(a) * out, Math.cos(a) * v, 1.8 + r() * 2.6, Math.sin(a) * v, 0.09 + r() * 0.15); // prettier-ignore
    }
    for (let n = 0; n < 5; n++) {
      const a = way + (r() - 0.5) * 1.4;
      const at = new Vector3(x + Math.cos(a) * wide * 0.5, y + high * 0.5, z + Math.sin(a) * wide * 0.5);
      this.steam.puff(at, Math.cos(a) * 1.4, 1.2 + r() * 1.6, Math.sin(a) * 1.4, 0.3 + r() * 0.16, 1.1);
    }
  }

  set(free: number): void {
    const fresh = free & ~this.free;
    this.free = free;
    if (!fresh) return;
    this.out.forEach((o, k) => {
      if (o !== null || !(fresh & (1 << k))) return;
      this.out[k] = 0;
      for (const i of this.left(k)) this.pop(k, i);
    });
    this.stale = this.shifted = true;
    if (this.all && this.up < 0) this.up = -FLIES - 0.5;
    // Its nose is free: it blows.
    if (this.state === 1 && fresh & 1) this.toot(5, 0.24);
  }

  /** Out of the spout. */
  toot(n: number, size: number): void {
    const at = tipOf(this.pot);
    const o = new Vector3(0.72, 0.69, 0).transformDirection(this.pot);
    for (let k = 0; k < n; k++) {
      const v = 1.4 + k * 0.55;
      const big = size * (0.8 + Math.random() * 0.4);
      this.steam.puff(at, o.x * v, o.y * v, (Math.random() - 0.5) * 0.4, big, 1.4 + k * 0.1);
    }
  }

  update(dt: number, camera: Camera): void {
    this.clock += dt;
    // (The lid is never still, nor is what somebody has a thumb on.)
    let moving = !!this.swollen || (this.state >= 3 && !this.stands);
    this.out.forEach((o, k) => {
      if (o === null || o === Infinity) return;
      this.out[k] = o > FLIES + 0.4 ? Infinity : o + dt;
      moving = true;
      if (o <= FLIES && o + dt > FLIES && this.pieces[k]!.bits.includes('cup')) this.fill();
    });
    if (this.all && this.up !== Infinity) {
      const was = this.up;
      this.up += dt;
      moving = true;
      this.hops(was, this.up);
      if (this.stands) {
        this.up = Infinity;
        this.shifted = true;
      }
    }
    camera.getWorldPosition(this.eye);
    const off = this.eye.distanceTo(this.group.getWorldPosition(new Vector3()));
    // (Not to and fro for a step.)
    const far = !this.who && off > this.near * (this.bits.level === FAR ? 0.92 : 1);
    this.bits.level = this.who ? FOOT : far ? FAR : MID;
    this.breathe(dt, off);
    const { lift, bow, pour, level } = this.played;
    const now = [lift.l, lift.r, lift.open, bow, pour, level].map((v) => v.toFixed(3)).join();
    if (now !== this.still || lift.open > 0) moving = true;
    this.still = now;
    if (Math.abs(level - this.filled) > 0.035) this.fill();
    if (moving || this.stale) this.place();
    this.bits.send();
    this.clods.update(dt);
    this.steam.update(dt);
  }

  /** What one stands on in the cup goes up with what is in it. */
  private fill(): void {
    const { state } = this;
    const k = pieceOf(state, 'cup');
    if (state < 3 || (k >= 0 && this.out[k] === null)) return;
    this.filled = this.played.level;
    const floor = FLOORS[Math.min(state, PIT_STATES) - 1]!;
    this.solid = cupSolid(floor - DEEPEST, this.filled, state >= PIT_STATES);
  }

  /** The earth it throws about on its way up, and what drives it. */
  private hops(was: number, now: number): void {
    const past = (t: number) => was < t && now >= t;
    const foot = new Vector3(0, 0, 0).applyMatrix4(potAt(poseAt(Math.max(0, now))));
    const round = (n: number, r: number, v: number, size: number) => {
      for (let k = 0; k < n; k++) {
        const a = ((k + Math.random()) / n) * Math.PI * 2;
        const [c, s] = [Math.cos(a), Math.sin(a)];
        const at = new Vector3(foot.x + c * r, Math.max(DEEPEST, foot.y) + 0.2, foot.z + s * r);
        this.steam.puff(at, c * v, 0.4, s * v, size * (0.8 + Math.random() * 0.5), 1.5);
      }
    };
    HOPS.forEach((h, i) => {
      if (past(h.at)) this.burst(i ? 12 : 26);
    });
    if (past(HOPS[0].at)) round(10, 4.1, 2.2, 0.5);
    // Up it goes, on nothing but steam.
    const flies = now > HOPS[2].at + 0.1 && now < LANDS;
    if (flies && Math.floor(now * 16) !== Math.floor(was * 16)) round(3, 1.6, 1.2, 0.55);
    if (past(LANDS)) round(14, 2.6, 3.4, 0.6);
    if (past(LID.on)) this.toot(8, 0.5);
  }
  private burst(n: number): void {
    const r = Math.random;
    for (let k = 0; k < n; k++) {
      const a = r() * Math.PI * 2;
      const v = 1 + r() * 2.4;
      this.clods.drop(POT.x + Math.cos(a) * 4, DEEPEST + 0.3, POT.z + Math.sin(a) * 4, Math.cos(a) * v, 2 + r() * 3.6, Math.sin(a) * v, 0.12 + r() * 0.2); // prettier-ignore
    }
  }

  /** It is still warm: out of every hole there is, and out of its spout once that is free. */
  private breathe(dt: number, off: number): void {
    if (off > this.near * 1.6) return;
    const calm = prefersReducedMotion() ? 0.4 : 1;
    this.breath += dt * calm;
    this.toots += dt * calm;
    if (this.breath > 0.42) {
      this.breath = 0;
      const holes = this.out.flatMap((o, k) =>
        o === null && this.swollen?.k !== k ? this.left(k).map((i) => [k, i] as const) : [],
      );
      const one = holes[Math.floor(Math.random() * holes.length)];
      if (one) {
        const { at, out } = this.ventAt(...one);
        // (From the map it is what shows that something is down there.)
        this.steam.puff(at, out.x * 0.9, out.y * 1.3, out.z * 0.9, this.who ? 0.15 : 0.27, this.who ? 1.1 : 1.8); // prettier-ignore
      }
    }
    const nose = this.state > 1 || this.out[0] !== null;
    if (nose && this.toots > (this.stands ? 0.5 : 1.3) && !this.played.pour) {
      this.toots = 0;
      this.toot(1, this.stands ? 0.55 : 0.26);
    }
  }

  lit(on: number): void {
    warmed(this.material.color, on);
    const white = this.steam.mesh.material as MeshLambertMaterial;
    white.emissive.setRGB(0.11 + 0.3 * on, 0.13 + 0.24 * on, 0.16 + 0.16 * on);
    if (Math.abs(on - this.shone) < 0.04 && (on > 0 || !this.shone)) return;
    this.shone = on;
    this.bits.glow(Math.min(1, on), GLOWS);
  }

  lookFrom(at: { x: number; z: number } | null): void {
    this.who = !!at;
  }

  posts(): readonly FindPost[] {
    const out: FindPost[] = [];
    const s = Math.min(this.state, PIT_STATES);
    const floor = FLOORS[s - 1]!;
    const post = (x: number, z: number, r: number, h: number, from = 0) =>
      out.push({ x, z, r, y0: floor + from, y1: floor + h });
    // The pot: whatever of it is over the floor.
    if (this.up > 0) {
      post(POT.x, POT.z, 3.95, 4.4);
      post(POT.x + 4.7, POT.z, 1.05, 3);
      post(POT.x - 5.3, POT.z, 0.5, 6, 1.05);
    } else {
      const under = floor - (DEEPEST - SUNK);
      if (s >= 3) post(POT.x, POT.z, s > 3 ? 4.1 : 3.3, RIM.y - under);
      if (s >= 2) for (const x of s > 2 ? [-3.9, -7.7] : [-4.7, -7.6]) post(POT.x + x, POT.z, 0.5, 1.6);
      post(POT.x + 6.05, POT.z, 0.7, 7 - under);
    }
    const own = (b: PotBit): Matrix4 | null => {
      const k = pieceOf(this.state, b);
      return seenFrom(b) <= s && (k < 0 || this.out[k] !== null) ? homeOf(b, this.state) : null;
    };
    for (const [b, r, h] of [
      ['sugar', 0.75, 1],
      ['jug', 1, 2.1],
      ['duck', 0.5, 1.1],
      ['bag', 0.75, 0.6],
    ] as const) {
      // prettier-ignore
      const m = own(b);
      if (m) post(m.elements[12]!, m.elements[14]!, r, h);
    }
    if (own('lid') && !(this.up > 0)) post(LID_AT.x, LID_AT.z, 2.1, 1.9);
    this.out.forEach((o, k) => {
      if (o !== null) return;
      const { x, z, wide, high } = this.heap(k);
      post(x, z, wide * 0.85, high + 0.4);
    });
    return out;
  }

  /** Is that place in the cup? */
  static inCup(x: number, z: number): boolean {
    return Math.hypot(x - CUP_AT.x, z - CUP_AT.z) < CUP.r - 0.15;
  }

  dispose(): void {
    this.bits.dispose();
    this.clods.dispose();
    this.steam.dispose();
    this.material.dispose();
    this.group.removeFromParent();
  }
}
