import { BufferGeometry, Color, Matrix4, Mesh, MeshLambertMaterial, Quaternion, Vector3, type PerspectiveCamera } from 'three'; // prettier-ignore
import { GOODS, STALL_WORDS as WORDS, type Good } from '../../data/highStall';
import { closeBy, SHIRTS } from '../../render/crowd';
import type { Stall } from '../../render/festivalPlan';
import { good, SHELF } from '../../render/high/goods';
import { hash2 } from '../../sim/rng';
import type { Lens, Offer, StreetHost } from '../parts';
import { fromHand, hears, orderOf, pairSeed, toHand, whichOne, type Order } from './orders';
import { away, by, did, front, nameOf, Turns, type Here, type Mate, type Play } from './play';
import { highSound } from './sounds';

/**
 * Behind the counter of one of the stalls (docs/plans/high-street.md): somebody comes up and says what they want, but not in
 * so many words. With a friend there as well, one of them understands the customers and the other has the things.
 */

/** Where the two of them stand behind it (m along and across it); how near one has to come to be asked. */
const SLOT = { u: 0.55, w: 0.25 };
/** Where the friend is drawn meanwhile: at the end of the counter, or a quarter of the goods was behind their back. */
const ASIDE = 1.25;
const NEAR = 2.6;
/** The view from behind them, and what it looks at. */
const EYE = { u: 0.3, y: 1.62, w: 1.75 };
const LOOK = { y: 1.24, w: -1.9 };
const LEAN = { in: 0.4, out: 0.3 };
/** A customer's way: from so far along, at so far in front, there and away again in so long (s). */
const LINE = { far: 4.2, w: -1.95, comes: 1.3, goes: 1.15 };
/** With a friend just come, nobody comes up yet: until both pages know of it (s). */
const SETTLES = 1.6;
/** A thing on its way over the counter (s); and how long a word stands (s). */
const FLIES = 0.35;
const STANDS = 1.5;

export class Serving implements Lens {
  leaving = false;
  sold = 0;
  slips = 0;
  mate: Mate | null = null;
  /** The customer: which one, and whether they are coming, asking or going; for how long (s). */
  n = 0;
  phase: 'comes' | 'asks' | 'goes' = 'comes';
  t = 0;
  /** What was last said over the counter, and how long ago (s). */
  said: string | null = null;
  private saidFor = 0;
  /** What the friend points at, and what was the wrong thing. */
  pointed = -1;
  wrong = -1;
  flying: { item: number; t: number } | null = null;
  private order: Order;
  /** What the last customer went off with. */
  private went = -1;
  private seed: number;
  private lean = 0;
  private person = 0;
  private readonly turns = new Turns();
  private readonly eye = new Vector3();
  private readonly look = new Quaternion();

  constructor(
    private readonly street: StreetHost,
    readonly stall: Stall,
    /** Which of the street's stalls, and which of its two places is theirs. */
    readonly index: number,
    readonly slot: 0 | 1,
    readonly View: Lens['View'],
    private readonly over: () => void,
  ) {
    this.seed = Math.floor(Math.random() * 2 ** 30);
    this.order = this.next();
  }

  get goods(): readonly Good[] {
    return GOODS[this.stall.kind];
  }
  /** Do they understand what is said, and may they give anything out? Alone, both. */
  get role(): 'both' | 'ears' | 'hands' {
    const me = this.street.game.mates.line?.you ?? 0;
    return !this.mate ? 'both' : hears(me, this.mate.id, this.n) ? 'ears' : 'hands';
  }
  /** What the customer says, as this player hears it; null: nobody stands there. */
  get asked(): string | null {
    if (this.phase !== 'asks') return null;
    if (this.role === 'hands') return WORDS.mumble[this.n % WORDS.mumble.length]!;
    return `“${this.goods[this.order.want]!.asks[this.order.ask]}”`;
  }
  /** What the two of them are told of it. */
  get hint(): string | null {
    if (!this.mate) return null;
    const name = nameOf(this.street, this.mate.id);
    return this.role === 'ears' ? WORDS.ears(name) : WORDS.hands(name);
  }

  private next(): Order {
    this.person = 3e9 + Math.floor(hash2(this.seed, this.n, 74) * 1e8);
    return orderOf(this.seed, this.n, 2);
  }

  /** On to this customer, who has yet to come up. */
  private turn(n: number, waits = 0): void {
    this.n = n;
    this.order = this.next();
    this.phase = 'comes';
    this.t = -waits;
    this.pointed = this.wrong = -1;
  }

  private say(words: string): void {
    this.said = words;
    this.saidFor = 0;
    this.street.game.drawNow();
  }

  /** A press on one of the four: given, or (whoever only hears) pointed at. */
  press(item: number): void {
    if (this.leaving || this.phase !== 'asks' || !this.goods[item]) return;
    const how = this.role === 'ears' ? 'point' : 'give';
    if (this.mate) did(this.street, toHand(how, item, this.n));
    if (how === 'give') return this.judge(item);
    this.pointed = item;
    this.street.game.drawNow();
  }

  private judge(item: number): void {
    const bus = this.street.sound();
    this.flying = { item, t: 0 };
    this.pointed = -1;
    if (item === this.order.want) {
      this.sold++;
      this.went = item;
      this.phase = 'goes';
      this.t = 0;
      highSound(bus, 'till', { after: 0.15 });
      return this.say(this.turns.next(WORDS.right));
    }
    this.slips++;
    this.wrong = item;
    highSound(bus, 'nope', { after: 0.2 });
    this.say(WORDS.wrong(this.goods[item]!.name));
  }

  /** The friend has given something out, or points. */
  heard(who: Mate, part: number): void {
    const o = fromHand(part);
    if (!o || who.id !== this.mate?.id || this.leaving) return;
    const n = whichOne(this.n, o.four);
    // (They are still at the one before, who is long gone here: a word was lost on its way to them, so once more.)
    if (n === null && o.how === 'point' && this.went >= 0)
      did(this.street, toHand('give', this.went, this.n - 1));
    if (n === null || (n === this.n && this.phase === 'goes')) return;
    // (They were a customer further on there: a word was lost, or they are quicker.)
    if (n !== this.n) this.turn(n);
    if (this.phase === 'comes') [this.phase, this.t] = ['asks', 0];
    if (o.how === 'give') return this.judge(o.item);
    this.pointed = o.item;
    highSound(this.street.sound(), 'coin', { gain: 0.5 });
    this.street.game.drawNow();
  }

  frame(dt: number, h: Here): void {
    const mate =
      h.friends.find((m) => away(m, by(this.stall, this.slot ? -SLOT.u : SLOT.u, SLOT.w)) < 0.45) ?? null;
    if (mate?.id !== this.mate?.id) this.company(mate, h);
    this.mate = mate;
    this.t += dt;
    if (this.said && (this.saidFor += dt) > STANDS) {
      this.said = null;
      this.street.game.drawNow();
    }
    if (this.flying && (this.flying.t += dt) > FLIES) this.flying = null;
    if (this.phase === 'comes' && this.t >= LINE.comes) {
      this.phase = 'asks';
      this.t = 0;
      highSound(this.street.sound(), 'hello', { pitch: 0.85 + hash2(this.n, this.seed, 75) * 0.5 });
      this.street.game.drawNow();
    } else if (this.phase === 'goes' && this.t >= LINE.goes) this.turn(this.n + 1);
    if (this.t >= 0) this.walk();
  }

  /** Somebody has come behind the counter as well, or has gone. */
  private company(mate: Mate | null, h: Here): void {
    const me = this.street.game.mates.line?.you ?? 0;
    this.seed = mate ? pairSeed(me, mate.id, this.index, Math.floor(h.now / 3600)) : Math.floor(Math.random() * 2 ** 30); // prettier-ignore
    this.went = -1;
    this.turn(0, SETTLES);
    const who = mate ?? this.mate;
    if (who) this.say((mate ? WORDS.joined : WORDS.left)(nameOf(this.street, who.id)));
  }

  /** The customer, one of those the street draws close up. */
  private walk(): void {
    const { stall, t, phase } = this;
    const ease = (k: number) => k * k * (3 - 2 * k);
    const k = phase === 'comes' ? t / LINE.comes : phase === 'goes' ? t / LINE.goes : 0;
    const u = phase === 'comes' ? LINE.far * (1 - ease(Math.min(1, k))) : phase === 'goes' ? -LINE.far * k * k : 0; // prettier-ignore
    // They go along the counter, and turn to it for as long as they stand there.
    const along = phase === 'comes' ? 1 - ease(Math.max(0, k - 0.75) * 4) : phase === 'goes' ? ease(Math.min(1, k * 4)) : 0; // prettier-ignore
    const p = by(stall, u, LINE.w);
    const y = this.street.place.floor(p.x, p.z, stall.y + 1) ?? stall.y;
    const child = hash2(this.n, this.seed, 76) < 0.25;
    // (Somebody who has what they wanted jumps for it.)
    const glad = phase === 'goes' && t < 0.4 && !this.street.game.lessMotion ? Math.sin((t / 0.4) * Math.PI) * 0.3 : 0; // prettier-ignore
    const shirt: Color = SHIRTS[Math.floor(hash2(this.n, this.seed, 77) * SHIRTS.length)]!;
    closeBy.list.push({
      ...{ id: this.person, x: p.x, y, z: p.z, heading: -stall.yaw + Math.PI / 2 + (along * Math.PI) / 2 },
      ...{ shirt, size: child ? 0.78 : 0.96 + hash2(this.seed, this.n, 78) * 0.1, lift: glad },
    });
  }

  leave(): void {
    if (this.leaving) return;
    this.leaving = true;
    if (this.sold) this.street.say(WORDS.done(this.sold, this.slips));
    this.street.game.drawNow();
  }

  past(x: number, z: number): { x: number; z: number } {
    const side = this.slot ? -1 : 1;
    const { x: u, z: w } = by(this.stall, side * SLOT.u, SLOT.w);
    return this.leaving || Math.hypot(x - u, z - w) > 0.45 ? { x, z } : by(this.stall, side * ASIDE, SLOT.w);
  }

  aim(cam: PerspectiveCamera, dt: number): void {
    const still = this.street.game.lessMotion;
    const step = still ? 1 : dt / (this.leaving ? LEAN.out : LEAN.in);
    this.lean = Math.max(0, Math.min(1, this.lean + (this.leaving ? -step : step)));
    if (this.leaving && this.lean <= 0) return this.over();
    const { stall } = this;
    const e = by(stall, this.slot ? EYE.u : -EYE.u, EYE.w);
    const to = by(stall, 0, LOOK.w);
    this.eye.set(e.x, stall.y + EYE.y, e.z);
    const at = new Vector3(to.x, stall.y + LOOK.y, to.z);
    this.look.setFromRotationMatrix(new Matrix4().lookAt(this.eye, at, new Vector3(0, 1, 0)));
    const k = this.lean * this.lean * (3 - 2 * this.lean);
    cam.position.lerp(this.eye, k);
    cam.quaternion.slerp(this.look, k);
    cam.updateMatrixWorld();
  }
}

export class Stalls implements Play {
  private at: Serving | null = null;
  private readonly thing: Mesh;
  private readonly paint = new MeshLambertMaterial({ vertexColors: true });
  /** What has been given out so far, each as it stands on the counter. */
  private readonly shapes = new Map<string, BufferGeometry>();

  constructor(
    private readonly street: StreetHost,
    private readonly view: Lens['View'],
  ) {
    this.thing = new Mesh(new BufferGeometry(), this.paint);
    this.thing.visible = false;
    this.thing.name = 'high-thing';
    street.scene.add(this.thing);
  }

  frame(dt: number, h: Here): void {
    // Where a player serves nobody else does.
    const { served } = h.fx;
    served.clear();
    for (const [i, s] of h.plan.stalls.entries())
      if (
        this.at?.index === i ||
        h.friends.some((m) => [-1, 1].some((e) => away(m, by(s, e * SLOT.u, SLOT.w)) < 0.45))
      )
        // prettier-ignore
        served.add(i);
    this.at?.frame(dt, h);
    const f = this.at?.flying;
    this.thing.visible = !!f;
    if (!this.at || !f) return;
    const k = f.t / FLIES;
    const { stall } = this.at;
    const p = by(
      stall,
      (SHELF.from + f.item * SHELF.step) * (1 - k),
      SHELF.z + (LINE.w + 0.35 - SHELF.z) * k,
    );
    this.thing.position.set(p.x, stall.y + SHELF.y + Math.sin(k * Math.PI) * 0.35 + 0.1 * k, p.z);
    this.thing.rotation.y = stall.yaw;
    this.thing.geometry = this.shape(stall.kind, f.item);
  }

  private shape(kind: Stall['kind'], item: number): BufferGeometry {
    const key = `${kind} ${item}`;
    if (!this.shapes.has(key)) this.shapes.set(key, good(kind, item));
    return this.shapes.get(key)!;
  }

  offer(h: Here): Offer | null {
    if (this.street.stay || this.street.lens) return null;
    let best: { i: number; away: number } | null = null;
    for (const [i, s] of h.plan.stalls.entries()) {
      const off = away(s, h.me);
      if (off < NEAR && (!best || off < best.away) && this.free(s, h) !== null) best = { i, away: off };
    }
    if (!best) return null;
    const { i, away: off } = best;
    return { ...WORDS.serve, away: off, go: () => this.serve(i, h) };
  }

  /** The place behind it nobody stands at, or null. */
  private free(s: Stall, h: Here): 0 | 1 | null {
    const taken = (slot: 0 | 1) =>
      h.friends.some((m) => away(m, by(s, slot ? SLOT.u : -SLOT.u, SLOT.w)) < 0.45);
    return !taken(0) ? 0 : !taken(1) ? 1 : null;
  }

  private serve(i: number, h: Here): void {
    const { street } = this;
    const s = h.plan.stalls[i];
    const slot = s ? this.free(s, h) : null;
    if (!s || slot === null) return;
    const u = slot ? SLOT.u : -SLOT.u;
    const p = by(s, u, SLOT.w);
    const it = new Serving(street, s, i, slot, this.view, () => street.settle(null));
    street.settle({
      ...{ x: p.x, y: street.place.floor(p.x, p.z, s.y + 1) ?? s.y, z: p.z },
      ...{ heading: front(s.yaw), sits: false, out: by(s, u, LINE.w - 0.1) },
      up: () => this.stop(),
    });
    if (!street.stay) return;
    this.at = it;
    street.lens = it;
    street.game.drawNow();
  }

  private stop(): void {
    if (this.at && this.street.lens === this.at) this.street.lens = null;
    this.at = null;
  }

  heard(who: Mate, part: number): void {
    this.at?.heard(who, part);
  }

  anew(): void {
    if (this.at) this.street.settle(null);
  }

  dispose(): void {
    this.stop();
    this.thing.removeFromParent();
    for (const g of this.shapes.values()) g.dispose();
    this.paint.dispose();
  }
}
