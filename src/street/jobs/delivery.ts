import { Arrive } from './arrive';
import { doorsFrom } from './choose';
import type { CityMap } from './cityMap';
import { result, RULES } from './rules';
import { pick, type Job, type JobEvent, type Me, type Result, type Roll, type Stop } from './types';
import { DELIVERY, GOODS, short, type Goods } from './words';

const R = RULES.delivery;
/** Which home is nearest is asked again this often (s): the road ahead decides, not the order they were rung up in. */
const AGAIN = 1.2;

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
  private ask = 0;
  private hurried = false;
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
  ) {
    this.doors = doors;
    this.all = doors.length;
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
    let best: Stop | null = null;
    let d: number = me.driving ? R.reach : R.onFoot;
    for (const s of this.doors) {
      const a = Math.hypot(me.x - s.px, me.z - s.pz);
      if (a < d) [best, d] = [s, a];
    }
    return best;
  }

  /** The big button: over to them it flies. */
  throwTo(me: Me): boolean {
    const to = this.inReach(me);
    if (!to) return false;
    const great = me.driving && Math.abs(me.speed) >= R.fly;
    this.doors = this.doors.filter((s) => s !== to);
    this.given++;
    this.coins += R.each + (great ? R.great : 0);
    if (great) this.great++;
    this.events.push({ what: 'thrown', n: this.given, from: { x: me.x, z: me.z }, to, good: great });
    this.events.push({ what: 'say', words: pick(great ? DELIVERY.great : DELIVERY.caught, this.roll) });
    this.ask = 0;
    if (!this.doors.length) this.finish();
    return true;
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
    if (this.left! <= 0) this.finish();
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

  told(): JobEvent[] {
    return this.events.splice(0);
  }
}
