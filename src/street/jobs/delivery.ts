import { Arrive } from './arrive';
import { doorsFrom } from './choose';
import type { CityMap } from './cityMap';
import { result, RULES } from './rules';
import { stopWord, type Reader } from './tell';
import {
  pick,
  type Clock,
  type Job,
  type JobEvent,
  type Me,
  type Result,
  type Roll,
  type Stop,
  type Thrown,
} from './types';
import { DELIVERY, GOODS, short, type Goods } from './words';

const R = RULES.delivery;
/** Which home is nearest is asked again this often (s): the road ahead decides, not the order they were rung up in. */
const AGAIN = 1.2;
const KINDS = Object.keys(GOODS) as Goods[];

/** Where the car was, and how fast it went (m/s). */
export interface Been {
  x: number;
  z: number;
  speed: number;
}

/** Fetch what a shop sends out and throw it to whoever ordered it, before it goes cold. */
export class Delivery implements Job {
  readonly kind = 'delivery';
  readonly strict = true;
  loaded = false;
  coins = 0;
  given = 0;
  great = 0;
  result: Result | null = null;
  of = 0;
  left: number | null = null;
  private doors: Stop[];
  readonly all: number;
  /** A friend's go: it ends when their page says so, whatever has been thrown from this one. */
  private theirs = false;
  /** Those this player threw to, and for how much longer their page is waited for to say so too (s). */
  private flying: { id: number; t: number }[] = [];
  private ask = 0;
  private hurried = false;
  /** Somebody rides along: a throw of theirs may still be on its way when the time is up (`caught`). */
  helped = false;
  private late = 0;
  private events: JobEvent[] = [{ what: 'start' }];
  private readonly arrive = new Arrive();
  private at: Me | null = null;

  static make(map: CityMap, shop: Stop, goods: Goods, roll: Roll): Delivery | null {
    const doors = doorsFrom(map, shop, roll);
    return doors.length ? new Delivery(map, shop, goods, doors, roll) : null;
  }

  private constructor(
    private readonly map: CityMap,
    public shop: Stop,
    readonly goods: Goods,
    doors: Stop[],
    private readonly roll: Roll,
    all = doors.length,
  ) {
    this.doors = doors;
    this.all = all;
  }

  get goals(): readonly Stop[] {
    return this.result ? [] : this.loaded ? this.doors : [this.shop];
  }

  get line(): string {
    const g = GOODS[this.goods];
    if (!this.loaded) return `Fetch the ${this.all > 1 ? g.many : g.one}`;
    const n = this.doors.length;
    if (!n) return 'All out!';
    return `${n > 1 ? `${n} ${g.many}` : `Last ${g.one}`} · ${short(this.doors[0]!)}`;
  }

  /** The home near enough to throw to, if there is one. */
  inReach(me: Me): Stop | null {
    if (!this.loaded || this.result) return null;
    // (A friend's go whose time is up on this page is up, though theirs still waits for what was thrown before.)
    if (this.theirs && !this.left) return null;
    let best: Stop | null = null;
    let d: number = me.driving ? R.reach : R.onFoot;
    for (const s of this.doors) {
      const a = Math.hypot(me.x - s.px, me.z - s.pz);
      if (a < d) [best, d] = [s, a];
    }
    return best;
  }

  /** The big button: over to them it flies. Null: there is nobody near enough. */
  throwTo(me: Me): Thrown | null {
    const to = this.inReach(me);
    if (!to) return null;
    return this.toss(to, me.driving && Math.abs(me.speed) >= R.fly, me);
  }

  /**
   * A throw of a friend's who rides along: it goes to whom they saw it go to, as well as they saw it go, if the car
   * was there a moment ago (`been`: where, and how fast, in the last `RULES.delivery.ago` seconds).
   */
  caught({ id, great }: Thrown, been: readonly Been[]): boolean {
    const to = this.loaded && !this.result ? this.doors.find((s) => s.id === id) : undefined;
    if (!to) return false;
    const near = been.filter((p) => Math.hypot(p.x - to.px, p.z - to.pz) < R.reach + R.spare);
    if (!near.length) return false;
    this.toss(to, great && near.some((p) => Math.abs(p.speed) >= R.fly * 0.8), near.at(-1)!);
    return true;
  }

  private toss(to: Stop, great: boolean, me: { x: number; z: number }): Thrown {
    this.doors = this.doors.filter((s) => s !== to);
    this.given++;
    this.coins += R.each + (great ? R.great : 0);
    if (great) this.great++;
    this.events.push({ what: 'thrown', n: this.given, from: { x: me.x, z: me.z }, to, good: great });
    this.events.push({ what: 'say', words: pick(great ? DELIVERY.great : DELIVERY.caught, this.roll) });
    this.ask = 0;
    // (Longer than their page may take over it: or the door came back and was thrown to twice.)
    if (this.theirs) this.flying.push({ id: to.id, t: R.ago + R.waits });
    else if (!this.doors.length) this.finish();
    return { id: to.id, great };
  }

  step(me: Me, dt: number): void {
    this.at = me;
    if (this.result) return;
    const there = this.arrive.step(me, dt, this.goals);
    if (!this.loaded) {
      if (there) this.load(me);
      return;
    }
    if (!me.held) this.left = Math.max(0, this.left! - dt);
    // (Stopped at the door without a throw: handed over, as anybody would.)
    if (there && this.throwTo(me)) return;
    if (this.result) return;
    if ((this.ask -= dt) <= 0) {
      this.ask = AGAIN;
      this.order(me);
    }
    if (!this.hurried && this.left! < 8) {
      this.hurried = true;
      this.events.push({ what: 'hurry' });
    }
    this.late = this.left! > 0 ? 0 : this.late + dt;
    if (this.late > (this.helped ? R.waits : 0)) this.finish();
  }

  /** The nearest over the roads first; the one the arrows lead to stays unless another is a good deal nearer. */
  private order(me: Me): void {
    if (this.doors.length < 2) return;
    const reach = this.map.reach(me.x, me.z, 120);
    if (!reach) return;
    const now = this.doors[0];
    const far = new Map(this.doors.map((s) => [s, reach.seconds(s) - (s === now ? 3 : 0)]));
    this.doors = [...this.doors].sort((a, b) => far.get(a)! - far.get(b)!);
  }

  private load(me: Me): void {
    this.loaded = true;
    this.events.push({ what: 'aboard', stop: this.shop });
    this.time(me);
    const n = this.all;
    const g = GOODS[this.goods];
    this.events.push({
      what: 'say',
      words: `${n > 1 ? `${n} ${g.many}` : `One ${g.one}`}, quick as you can!`,
    });
  }

  /** What the whole round takes over the roads, and a quarter more: a careful driver has some to spare. */
  private time(from: { x: number; z: number }): void {
    let at: { x: number; z: number } = from;
    let seconds = 0;
    for (const d of this.doors) {
      seconds += (this.map.route(at, d)?.seconds ?? 20) + RULES.setOff * 0.6;
      at = d;
    }
    this.of = this.left = seconds * R.slack;
    this.hurried = false;
  }

  private finish(): void {
    const g = GOODS[this.goods];
    const all = !this.doors.length;
    // (A round of one or two is worth what a round of three is: a small town's players are no worse.)
    const fair = R.drops / this.all;
    const quick = all ? Math.round(R.quick * Math.min(1, (this.left! / this.of) * 1.9)) : 0;
    const title = all ? 'All delivered!' : `${this.given} of ${this.all} delivered`;
    this.result = result('delivery', all, title, all ? pick(DELIVERY.all, this.roll) : g.late, [
      { label: 'Delivered', coins: Math.round(this.given * R.each * fair) },
      { label: 'Great throws', coins: Math.round(this.great * R.great * fair) },
      { label: 'Quick', coins: quick },
    ]);
    this.coins = this.result.coins;
    this.events.push({ what: 'done', won: all });
  }

  changed(): void {
    if (this.result) return;
    const { map } = this;
    const from = this.at ?? this.shop;
    if (!this.loaded) {
      if (map.stands(this.shop) && map.route(from, this.shop)) {
        this.doors = this.doors.filter((d) => map.stands(d) && !!map.route(this.shop, d));
        if (this.doors.length) return;
      }
      return this.giveIn();
    }
    const kept = this.doors.filter((d) => map.stands(d) && !!map.route(from, d));
    if (kept.length === this.doors.length) return;
    const here = { ...this.shop, x: from.x, z: from.z };
    const lost = this.doors.length - kept.length;
    const more = doorsFrom(map, here, this.roll, lost).filter((d) => kept.every((k) => k.id !== d.id));
    this.doors = [...kept, ...more];
    if (!this.doors.length) return this.giveIn();
    this.time(from);
    this.events.push(
      { what: 'changed' },
      { what: 'say', words: 'The road’s gone! Somebody else will want it.' },
    );
  }

  back(me: Me): void {
    this.at = me;
    if (this.result) return;
    const { left, of } = this;
    if (this.loaded) {
      this.order(me);
      this.time(me);
      if (this.left! < left!) Object.assign(this, { left, of });
    }
    const words = this.loaded ? GOODS[this.goods].back : `They kept the ${GOODS[this.goods].many} for you!`;
    this.events.push({ what: 'say', words });
  }

  private giveIn(): void {
    const won = this.given > 0;
    this.result = result(
      'delivery',
      won,
      'Change of plan',
      'The road has gone, but the thought was lovely.',
      [{ label: 'Delivered', coins: this.given * R.each }],
    );
    this.coins = this.result.coins;
    this.events.push({ what: 'done', won: false });
  }

  // With a friend who rides along (`shared.ts`) ----------------------------------------------------------

  tells(): number[] {
    const { loaded, goods, all, given, great, shop, doors } = this;
    return [
      ...[+loaded, KINDS.indexOf(goods), all, given, great, ...stopWord(shop), doors.length],
      ...doors.flatMap(stopWord),
    ];
  }

  /** A friend's go as their page tells it: a new one, or this page's own of it made to be the same. */
  static shown(r: Reader, was: Delivery | null, clock: Clock, roll: Roll): Delivery | null {
    const [loaded, goods, all] = [r.yes(), r.of(KINDS), r.num(1, R.drops)];
    const [given, great] = [r.num(0, all * 2), r.num(0, all * 2)];
    const shop = r.stop([was?.shop]);
    const doors = Array.from({ length: r.num(0, R.drops) }, () => r.stop(was?.doors));
    if (r.bad || !shop || doors.some((d) => !d)) return null;
    const list = doors as Stop[];
    const t = was ?? new Delivery(r.map, shop, goods, list, roll, all);
    const before = was && { loaded: was.loaded, doors: was.doors, great: was.great };
    // (What this player has just thrown is on its way, though the other page hasn't said so yet.)
    t.flying = t.flying.filter((f) => list.some((d) => d.id === f.id) && f.t > 0);
    const left = list.filter((d) => t.flying.every((f) => f.id !== d.id));
    Object.assign(t, { loaded, shop, great, left: clock.left, of: clock.of, theirs: true, doors: left });
    t.given = Math.max(given, given + t.flying.length);
    if (!before) t.events = [];
    else if (loaded && !before.loaded) t.events.push({ what: 'aboard', stop: shop });
    else
      for (const d of before.doors)
        if (left.every((o) => o.id !== d.id))
          t.events.push({
            what: 'thrown',
            n: given,
            from: { x: d.x, z: d.z },
            to: d,
            good: great > before.great,
          });
    return t;
  }
  drift(_me: Me, dt: number): void {
    if (this.loaded && !this.result && this.left !== null) this.left = Math.max(0, this.left - dt);
    for (const f of this.flying) f.t -= dt;
  }
  ends(r: Result): void {
    this.result = r;
    this.coins = r.coins;
    this.events.push({ what: 'done', won: r.won });
  }

  told(): JobEvent[] {
    return this.events.splice(0);
  }
}
