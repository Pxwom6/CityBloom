import { Chase } from './chase';
import { fareNear, fireFrom, rideTo, shopNear, somewhere } from './choose';
import type { CityMap } from './cityMap';
import { Delivery } from './delivery';
import { Fire } from './fire';
import type { Flame } from './hose';
import { Taxi } from './taxi';
import { JOBS, pick, type Job, type JobKind, type Me, type Roll, type Stop } from './types';
import type { Goods } from './words';

/** Somebody by the kerb with something to do for whoever comes by. */
export interface Waiting {
  kind: JobKind;
  stop: Stop;
  goods?: Goods;
}

/** They wait this near the player (m), and give up on one who has gone further. */
const FAR = 230;
const EVERY = 1.6;
/** As many at once: enough to see one from anywhere, not a crowd. */
const MOST = 3;
/** Places done lately aren't asked again. */
const LATELY = 8;

/** Who has a job for the player near them, and the making of any of the four. */
export class Offers {
  list: Waiting[] = [];
  private wait = 0;
  private readonly lately: number[] = [];

  constructor(
    private readonly map: CityMap,
    private readonly roll: Roll,
    private readonly perch: (s: Stop) => Flame[],
  ) {}

  private get not(): ReadonlySet<number> {
    return new Set([...this.lately, ...this.list.map((o) => o.stop.id)]);
  }

  note(s: Stop | null): void {
    if (!s) return;
    this.lately.push(s.id);
    if (this.lately.length > LATELY) this.lately.shift();
  }

  /** Once a frame while nothing else is on: somebody goes, somebody comes, one at a time. */
  step(me: Me, dt: number): void {
    if ((this.wait -= dt) > 0) return;
    this.wait = EVERY;
    this.list = this.list.filter(
      (o) => Math.hypot(o.stop.x - me.x, o.stop.z - me.z) < FAR && this.map.stands(o.stop),
    );
    if (this.list.length >= MOST) return;
    const missing = JOBS.filter((k) => !this.list.some((o) => o.kind === k));
    // (A fire that really burns comes first.)
    const real = missing.includes('fire') && [...this.map.world.buildings.values()].some((b) => b.fire > 0);
    const o = this.find(real ? 'fire' : pick(missing, this.roll), me);
    if (o && Math.hypot(o.stop.x - me.x, o.stop.z - me.z) < FAR * 0.85) this.list.push(o);
  }

  /** Somebody with that job for them, near by. */
  find(kind: JobKind, me: { x: number; z: number }): Waiting | null {
    const { map, roll, not } = this;
    if (kind === 'taxi') {
      const stop = fareNear(map, me.x, me.z, not, roll);
      return stop && rideTo(map, stop, not, roll) ? { kind, stop } : null;
    }
    if (kind === 'delivery') {
      const shop = shopNear(map, me.x, me.z, not, roll);
      return shop && { kind, stop: shop.stop, goods: shop.goods };
    }
    if (kind === 'fire' && !fireFrom(map, me.x, me.z, not, roll)) return null;
    // Whoever saw it stands by the kerb: outside a shop, if one was robbed.
    const only = (s: Stop) => (kind === 'chase' ? s.kind === 'shop' : s.kind !== 'civic');
    const near = { from: 3, to: 14, least: 0.8, not };
    const stop =
      somewhere(map, me.x, me.z, { ...near, only }, roll) ?? somewhere(map, me.x, me.z, near, roll);
    return stop && { kind, stop };
  }

  /** The job itself, from whoever waits or straight out of the list. Null: this town has none of it. */
  make(kind: JobKind, me: Me, from: Waiting | null): Job | null {
    const { map, roll } = this;
    const o = from ?? this.list.find((w) => w.kind === kind) ?? this.find(kind, me);
    const not = this.not;
    let job: Job | null = null;
    if (kind === 'taxi') job = o && Taxi.make(map, o.stop, not, roll);
    else if (kind === 'delivery') job = o && Delivery.make(map, o.stop, o.goods ?? 'parcel', roll);
    else if (kind === 'fire') job = Fire.make(map, me, not, roll, this.perch);
    else job = Chase.make(map, me, not, roll);
    if (!job) return null;
    this.note(o?.stop ?? null);
    if (job instanceof Fire || job instanceof Taxi) this.note(job.to);
    this.list = this.list.filter((w) => w !== o);
    return job;
  }

  /** Is there any of it to be had in this town, from here? For the list; nothing is taken or kept. */
  able(kind: JobKind, me: Me): boolean {
    if (this.list.some((o) => o.kind === kind)) return true;
    if (kind === 'chase') return !!Chase.make(this.map, me, new Set(), this.roll);
    if (kind === 'fire') return !!fireFrom(this.map, me.x, me.z, new Set(), this.roll);
    const o = this.find(kind, me);
    return !!o && (kind === 'taxi' || !!Delivery.make(this.map, o.stop, 'parcel', this.roll));
  }
}
