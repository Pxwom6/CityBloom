import { ROAD_TYPES } from '../../data/roads';
import type { Leg } from '../../sim/systems/graph';
import { evenly, type CityMap } from './cityMap';
import { shopNear } from './choose';
import { result, RULES } from './rules';
import type { Reader } from './tell';
import {
  pick,
  type Clock,
  type Job,
  type JobEvent,
  type Me,
  type Result,
  type Roll,
  type Stop,
} from './types';
import { CHASE, where } from './words';

const R = RULES.chase;
/** His path is laid this far ahead of him (m), so that he can turn away from whoever follows. */
const AHEAD = 45;
const GRAVITY = 19;

/** A coin on the road. */
export interface Dropped {
  x: number;
  y: number;
  z: number;
  /** Seconds since it fell; picked up at `got` (less than nothing: still there). */
  t: number;
  got: number;
}

/** The road under the robber: laid a street at a time, always away from the player where there is a choice. */
export class Getaway {
  private raw: number[] = [];
  private pts: Float32Array = new Float32Array(0);
  private metres = 0;
  private leg: Leg;
  private lead = 0;
  /** How far along it he is (m). */
  at: number;
  readonly pos = { x: 0, y: 0, z: 0, heading: 0 };

  /** From a place on a road, going the way `heading` does, `on` metres further. Null: no road there. */
  static from(map: CityMap, me: { x: number; z: number; heading: number }, on: number, roll: Roll) {
    const here = map.on(me.x, me.z);
    if (!here) return null;
    const curve = map.world.net.curve(here.seg);
    const t = curve.tangentAt(here.s);
    const way = map.world.netState.segments.get(here.seg)!.oneway;
    const fwd = way ? way > 0 : Math.cos(me.heading) * t.x + Math.sin(me.heading) * t.z >= 0;
    const g = new Getaway(map, { seg: here.seg, s0: here.s, s1: fwd ? curve.length : 0 }, on, roll);
    g.lay(me);
    g.place();
    return g;
  }

  private constructor(
    private readonly map: CityMap,
    leg: Leg,
    on: number,
    private readonly roll: Roll,
  ) {
    this.leg = leg;
    this.at = on;
  }

  /** Do houses or shops stand along a road? He would rather be seen. */
  private lively(id: number): boolean {
    const { world } = this.map;
    const curve = world.net.curve(id);
    const off = ROAD_TYPES[world.netState.segments.get(id)!.type].width / 2 + 9;
    return [0.25, 0.5, 0.75].some((k) => {
      const p = curve.pointAt(curve.length * k);
      const t = curve.tangentAt(curve.length * k);
      return [off, -off].some((m) => world.buildingAt(p.x - t.z * m, p.z + t.x * m));
    });
  }

  /** Which road next: not back, not into a dead end nor on to a highway, and away from whoever is after him. */
  private next(me: { x: number; z: number }): Leg {
    const { world } = this.map;
    const { net, netState } = world;
    const seg = netState.segments.get(this.leg.seg)!;
    const node = this.leg.s1 > this.leg.s0 ? seg.b : seg.a;
    const at = netState.nodes.get(node)!;
    const far = Math.hypot(at.x - me.x, at.z - me.z) || 1;
    const away = { x: (at.x - me.x) / far, z: (at.z - me.z) / far };
    let best: Leg | null = null;
    let top = -Infinity;
    const slow = (id: number) => this.map.drivable(id) && ROAD_TYPES[netState.segments.get(id)!.type].access;
    const fast = !slow(seg.id);
    for (const id of net.segmentsAt(node)) {
      const s = netState.segments.get(id)!;
      if (id === seg.id || !(fast ? this.map.drivable(id) : slow(id))) continue;
      const fwd = s.a === node;
      if (s.oneway && s.oneway > 0 !== fwd) continue;
      const d = net.directionAt(id, node);
      const end = fwd ? s.b : s.a;
      const on = net.segmentsAt(end).filter(slow).length > 1;
      const worth =
        d.x * away.x +
        d.z * away.z +
        this.roll() * 1.1 -
        (on ? 0 : 4) -
        (slow(id) ? 0 : 3) +
        (this.lively(id) ? 1.4 : 0);
      const long = net.curve(id).length;
      if (worth > top) [best, top] = [{ seg: id, s0: fwd ? 0 : long, s1: fwd ? long : 0 }, worth];
    }
    // The end of the road: round he turns, and past them.
    return (
      best ?? { seg: seg.id, s0: this.leg.s1, s1: this.leg.s1 > this.leg.s0 ? 0 : net.curve(seg.id).length }
    );
  }

  private lay(me: { x: number; z: number }): void {
    for (let k = 0; k < 40 && this.metres - this.at < AHEAD; k++) {
      const next = this.next(me);
      this.lead = this.map.pave(this.raw, this.leg, this.lead, next);
      this.leg = next;
      const e = evenly(this.raw);
      this.pts = e.pts;
      this.metres = e.metres;
    }
    // What is far behind him is forgotten.
    if (this.at > 220 && this.raw.length > 300) {
      const { x, z } = this.pos;
      const e = this.pts.slice(Math.floor((this.at - 120) / 2.5) * 3);
      this.raw = [...e];
      const now = evenly(this.raw);
      this.pts = now.pts;
      this.metres = now.metres;
      let least = Infinity;
      for (let i = 0; i < this.pts.length / 3; i++) {
        const d = Math.hypot(this.pts[i * 3]! - x, this.pts[i * 3 + 2]! - z);
        if (d < least) [least, this.at] = [d, i * 2.5];
      }
    }
  }

  private place(): void {
    const n = this.pts.length / 3;
    const f = Math.min(n - 1.001, this.at / 2.5);
    const k = Math.max(0, Math.floor(f));
    const w = f - k;
    const at = (i: number, j: number) => this.pts[i * 3 + j]!;
    const p = this.pos;
    p.x = at(k, 0) + (at(k + 1, 0) - at(k, 0)) * w;
    p.y = at(k, 1) + (at(k + 1, 1) - at(k, 1)) * w;
    p.z = at(k, 2) + (at(k + 1, 2) - at(k, 2)) * w;
    p.heading = Math.atan2(at(k + 1, 2) - at(k, 2), at(k + 1, 0) - at(k, 0));
  }

  go(metres: number, me: { x: number; z: number }): void {
    this.at += metres;
    this.lay(me);
    this.place();
  }

  /** The point `m` metres further on. */
  ahead(m: number, out: { x: number; z: number }): void {
    const k = Math.min(this.pts.length / 3 - 1, Math.round((this.at + m) / 2.5));
    out.x = this.pts[k * 3]!;
    out.z = this.pts[k * 3 + 2]!;
  }

  /** He comes by where they are now. Null: there is no road there. */
  anew(me: { x: number; z: number; heading: number }, on: number): Getaway | null {
    return Getaway.from(this.map, me, on, this.roll);
  }

  /** The roads have changed: what is laid ahead may be gone. False: he stands where there is no road any more. */
  again(me: { x: number; z: number }): boolean {
    const g = Getaway.from(this.map, this.pos, 0, this.roll);
    if (!g) return false;
    Object.assign(this, { raw: g.raw, leg: g.leg, lead: g.lead, at: 0, metres: 0 });
    this.lay(me);
    this.place();
    return true;
  }
}

/** A toy robber on a scooter, a sack that leaks coins, and somebody after him. */
export class Chase implements Job {
  readonly kind = 'chase';
  readonly strict = true;
  readonly of = R.last;
  left: number | null = R.last;
  result: Result | null = null;
  dropped: Dropped[] = [];
  picked = 0;
  /** How high he is in a hop (m), and how fast he goes (m/s). */
  up = 0;
  speed = 0;
  /** Tagged: he stands and says sorry. */
  tagged = false;
  private vy = 0;
  private near = 0;
  private quiet = 4;
  private hurried = false;
  private fell = 0;
  private events: JobEvent[] = [{ what: 'start' }];
  private readonly spot = { x: 0, z: 0 };
  /** How high whatever stands at a spot on the road is (m; 0: nothing). */
  roof: (x: number, z: number) => number = () => 0;

  static make(map: CityMap, me: Me, not: ReadonlySet<number>, roll: Roll): Chase | null {
    const way = Getaway.from(map, me, 24, roll);
    // (A town of one short street is no place for a chase.)
    const reach = map.reach(me.x, me.z, 60);
    if (!way || !reach) return null;
    let long = 0;
    for (const id of map.world.net.segHash.queryPoint(me.x, me.z, 500)) {
      if (!map.drivable(id)) continue;
      const curve = map.world.net.curve(id);
      if (reach.seconds(map.middle(id)) < Infinity) long += curve.length;
      if (long > 140) return new Chase(way, shopNear(map, me.x, me.z, not, roll)?.stop ?? null, roll);
    }
    return null;
  }

  private constructor(
    public way: Getaway,
    readonly shop: Stop | null,
    private readonly roll: Roll,
  ) {
    const from = shop ? ` from ${where(shop)}` : '';
    this.events.push({ what: 'say', words: `Stop! That sack’s${from || ' ours'}!` });
  }

  get goals(): readonly Stop[] {
    return [];
  }

  get coins(): number {
    return this.result?.coins ?? this.picked;
  }

  get line(): string {
    return this.near < 14 ? 'Nearly! Get beside them!' : 'Catch the robber!';
  }

  /** As fast as he can go now, with somebody `d` metres behind. */
  pace(d: number, t: number, driving: boolean): number {
    const [fresh, spent] = R.breath;
    const breath = 1 - (1 - R.tired) * Math.max(0, Math.min(1, (t - fresh) / (spent - fresh)));
    const base = (driving ? R.speed : R.walk) * breath;
    // Hard on his heels he sprints; far ahead he dawdles, and looks round for them.
    const k = d < 13 ? 1.22 : d < R.lead ? 1 : d < 45 ? 0.72 : d < 70 ? 0.4 : 0.12;
    return base * k;
  }

  step(me: Me, dt: number): void {
    for (const c of this.dropped) c.t += dt;
    // (Caught in the middle of a hop, he comes down first.)
    if (this.tagged) return this.fall(dt, 0);
    if (this.result) return;
    if (!me.held) this.left = Math.max(0, this.left! - dt);
    const t = R.last - this.left!;
    const p = this.way.pos;
    const d = (this.near = Math.hypot(me.x - p.x, me.z - p.z));
    this.speed += (this.pace(d, t, me.driving) - this.speed) * (1 - Math.exp(-dt / 0.5));
    const gone = this.speed * dt;
    this.way.go(gone, me);
    this.hop(dt);
    if ((this.fell += gone) > R.every && this.dropped.length < R.coins && this.speed > 1) {
      this.fell = 0;
      // (To one side and the other of his line, for the player to weave after.)
      const side = Math.sin(this.dropped.length * 1.3) * 1.3;
      this.dropped.push({
        ...{ x: p.x - Math.sin(p.heading) * side, y: p.y, z: p.z + Math.cos(p.heading) * side },
        ...{ t: 0, got: -1 },
      });
    }
    for (const c of this.dropped)
      if (c.got < 0 && c.t > 0.25 && Math.hypot(c.x - me.x, c.z - me.z) < R.pick) {
        c.got = c.t;
        this.picked++;
        this.events.push({ what: 'coin', n: this.picked });
      }
    this.quiet -= dt;
    if (this.quiet < 0 && d < 60) {
      this.quiet = 7 + this.roll() * 6;
      this.events.push({ what: 'cheeky' }, { what: 'say', words: pick(CHASE.cheeky, this.roll) });
    }
    if (!this.hurried && this.left! < 12) {
      this.hurried = true;
      this.events.push({ what: 'hurry' });
    }
    if (d < (me.driving ? R.tag : R.onFoot)) this.tag();
    else if (this.left! <= 0) this.away();
  }

  /** Over whatever stands in the road: the scooter has a good spring in it. */
  private hop(dt: number): void {
    const { pos } = this.way;
    const under = this.roof(pos.x, pos.z);
    if (this.up <= under + 0.01 && this.vy <= 0) {
      let tall = 0;
      for (const m of [2, 4, 6, 8]) {
        if (m > this.speed * 0.62 + 2) break;
        this.way.ahead(m, this.spot);
        tall = Math.max(tall, this.roof(this.spot.x, this.spot.z));
      }
      if (tall > 0 || under > 0) {
        // (Off a roof he has only to get down the other side.)
        this.vy = under > 0 ? 6.5 : Math.sqrt(2 * GRAVITY * (tall + 0.7));
        this.events.push({ what: 'boing' });
      }
    }
    this.fall(dt, under);
  }

  private fall(dt: number, under: number): void {
    if (this.vy > 0 || this.up > under) {
      this.vy -= GRAVITY * dt;
      this.up = Math.max(under, this.up + this.vy * dt);
    }
    if (this.up <= under) {
      this.up = under;
      this.vy = Math.min(0, this.vy);
      if (this.vy < 0) this.vy = 0;
    }
  }

  private tag(): void {
    this.tagged = true;
    this.speed = 0;
    const words = pick(CHASE.sorry, this.roll);
    this.result = result('chase', true, 'Gotcha!', words, [
      { label: 'Caught', coins: R.caught },
      { label: 'Coins picked up', coins: this.picked },
      { label: 'Quick', coins: Math.round((R.quick * this.left!) / R.last) },
    ]);
    this.events.push({ what: 'cheer' }, { what: 'say', words }, { what: 'done', won: true });
  }

  private away(): void {
    this.result = result('chase', false, 'Got away!', CHASE.away, [
      { label: 'Coins picked up', coins: this.picked },
    ]);
    this.events.push({ what: 'done', won: false });
  }

  changed(): void {
    if (this.result || this.tagged) return;
    if (this.way.again({ x: this.way.pos.x, z: this.way.pos.z })) return;
    // The road went from under his wheels: that is as good as caught.
    this.tag();
  }

  back(me: Me): void {
    if (this.result || this.tagged) return;
    // (Whoever shakes them off can't leave it at that: round he comes again.)
    this.way = this.way.anew(me, R.lead) ?? this.way;
    this.up = this.vy = this.speed = this.fell = 0;
    this.dropped = this.dropped.filter((c) => c.got >= 0);
    this.left = Math.max(this.left!, R.last / 2);
    this.events.push({ what: 'say', words: CHASE.back });
  }

  // With a friend who rides along (`shared.ts`) ----------------------------------------------------------

  tells(): number[] {
    const { x, y, z, heading } = this.way.pos;
    return [
      ...[x * 100, y * 100, z * 100, heading * 1000, this.up * 100, this.speed * 100],
      ...[this.dropped.length, this.picked],
    ];
  }
  /** On a friend's go: how far he is shown from where he was last said to be, and how high he was. */
  private off = { x: 0, y: 0, z: 0, up: 0 };
  private high = 0;

  /** A friend's go as their page tells it: a new one, or this page's own of it made to be the same. */
  static shown(r: Reader, was: Chase | null, clock: Clock, roll: Roll): Chase | null {
    const [x, y, z] = [r.num(-1e6, 1e6) / 100, r.num(-6e4, 6e4) / 100, r.num(-1e6, 1e6) / 100];
    const [heading, up, speed] = [r.num(-6300, 6300) / 1000, r.num(0, 1500) / 100, r.num(0, 6000) / 100];
    const [fell, picked] = [r.num(0, R.coins), r.num(0, R.coins)];
    if (r.bad) return null;
    const way = was?.way ?? Getaway.from(r.map, { x, z, heading }, 0, roll);
    if (!way) return null;
    const t = was ?? new Chase(way, null, roll);
    if (!was) t.events = [{ what: 'start' }];
    const { pos } = way;
    const off = { x: pos.x - x, y: pos.y - y, z: pos.z - z, up: t.up - up };
    t.off = was && Math.hypot(off.x, off.z) < 20 ? off : { x: 0, y: 0, z: 0, up: 0 };
    Object.assign(pos, { x: x + t.off.x, y: y + t.off.y, z: z + t.off.z, heading });
    if (up > 0.3 && t.high <= 0.3 && was) t.events.push({ what: 'boing' });
    t.high = up;
    Object.assign(t, { speed, left: clock.left ?? 0 });
    // (Where each coin lies is this page's own to say: by his wheels, as he loses it.)
    while (t.dropped.length < fell) t.dropped.push({ x: pos.x, y: pos.y, z: pos.z, t: 0, got: -1 });
    while (t.picked < picked) t.pick();
    return t;
  }
  /** The driver has got one: the oldest that lies there. */
  private pick(): void {
    const c = this.dropped.find((d) => d.got < 0);
    if (c) c.got = c.t;
    this.picked++;
    this.events.push({ what: 'coin', n: this.picked });
  }
  drift(me: Me, dt: number): void {
    for (const c of this.dropped) c.t += dt;
    if (this.result) return;
    const { pos } = this.way;
    this.left = Math.max(0, this.left! - dt);
    this.near = Math.hypot(me.x - pos.x, me.z - pos.z);
    // On along the way he was going, and over to where he really was.
    const k = 1 - Math.exp(-dt / 0.15);
    const { off } = this;
    const go = this.speed * dt;
    pos.x += Math.cos(pos.heading) * go - off.x * k;
    pos.z += Math.sin(pos.heading) * go - off.z * k;
    pos.y -= off.y * k;
    off.x -= off.x * k;
    off.y -= off.y * k;
    off.z -= off.z * k;
    off.up -= off.up * k;
    this.up = Math.max(0, this.high + off.up);
    this.way.at += go;
  }
  ends(r: Result): void {
    this.result = r;
    this.tagged = r.won;
    if (r.won) this.events.push({ what: 'cheer' }, { what: 'say', words: r.words });
    this.events.push({ what: 'done', won: r.won });
  }

  told(): JobEvent[] {
    return this.events.splice(0);
  }
}
