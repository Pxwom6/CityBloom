import { h, type FunctionComponent } from 'preact';
import { Color, Mesh, Vector3, type BufferGeometry } from 'three';
import { wrap } from '../body';
import type { OwnCar } from '../cars';
import type { NearBuilding } from '../cityPlace';
import type { MakePart, Offer, StreetHost, StreetPart } from '../parts';
import { WAVE } from '../people';
import type { Loop } from '../../audio/streetSounds';
import type { CarModel } from '../toys';
import { JobView } from '../../ui/street/JobView';
import { cityShape } from './front';
import { earn, keepPurse, readPurse, type Purse } from './best';
import { Chase } from './chase';
import { CityMap, Follow } from './cityMap';
import { Delivery, type Been } from './delivery';
import { Fire } from './fire';
import { sack, scooter, Someone, type Mood, type Role } from './folk';
import { aim, type P3 } from './hose';
import { TINT, type IconName } from './icons';
import { Offers, type Waiting } from './offers';
import { queued } from './queue';
import { RULES } from './rules';
import { goOf, readJob, wordOf, type Shown } from './shared';
import { Bubbles, JobScene } from './scene';
import { jobSound, type JobSound } from './sound';
import { Taxi } from './taxi';
import type { Job, JobEvent, JobKind, Me, Result, Stop } from './types';
import { callsOut, goodsShape, Hat, isFor, jobCar, roofOf, wearsHat } from './vehicle';
import { GOODS, NAMES, NEEDS, WAITS } from './words';

const TINTS = Object.fromEntries(Object.entries(TINT).map(([k, v]) => [k, new Color(v)])) as Record<
  JobKind,
  Color
>;
/** Seconds from the job's own vehicle dropping out of the sky to the hop in. */
const DROP = 0.85;
/** Off the arrows by so much (m) for so long (s), and they are laid anew. */
/** How far the engine rolls on once they are out at a fire (m). */
const ROLL = 8;
const LOST = { far: 14, long: 0.9 };
/** How often it is noted where the car is, for the throws of whoever rides along (s). */
const NOTED = 0.05;
/** The nearest the button for somebody by the kerb shows (m), at the wheel and on foot. */
const BESIDE = { car: 10, foot: 5.5 };

/** How high over a car the arrow floats: clear of what is on its roof (m). */
const OVER: Partial<Record<CarModel, number>> = {
  ...{ sedan: 2.75, hatch: 2.75, van: 3.2, truck: 4.1 },
  ...{ taxi: 3, police: 3, delivery: 4.2, fire: 4 },
};
const over = (m: CarModel) => OVER[m] ?? roofOf(m)[1] + 1.2;

/** The card at the end of a go. */
export interface EndCard {
  result: Result;
  record: boolean;
  best: number;
  /** The part's clock when it may show. */
  at: number;
}

/**
 * A job nobody finished before they went up to the city: it waits there for them, whoever is in the taxi and all, until
 * they come down again. (One of them, on this page, and gone with the city it is in.)
 */
let kept: { job: Job; map: CityMap; game: StreetHost['game'] } | null = null;

/** Something that plays itself out on the street over a few seconds: true while it goes on. */
type Act = (dt: number) => boolean;

/** Something to do down in the street: who has a job, the one that is on, and everything of it that is seen. */
export class Jobs implements StreetPart {
  readonly name = 'jobs';
  job: Job | null = null;
  card: EndCard | null = null;
  /** The job is a friend's, beside whom they sit or whom they came to a fire with: their page plays it, this one shows it. */
  shared: Shown | null = null;
  /** Which go it is, of this player's own or of that friend's; and theirs that has been put away already. */
  private go = Math.floor(Math.random() * 1000);
  private done = -1;
  listOpen = false;
  purse: Purse;
  /** Which way to go, for the arrow beside the words (radians, 0 is straight on), and how far (m). */
  readonly hud = { arrow: null as number | null, far: null as number | null };
  clock = 0;
  readonly View: FunctionComponent<{ street: StreetHost }>;
  map: CityMap | null = null;
  private offers: Offers | null = null;
  private readonly scene: JobScene;
  private readonly bubbles: Bubbles;
  /** The way there, as its arrows lie. */
  follow: Follow | null = null;
  private to: Stop | null = null;
  private lost = 0;
  /** Where the car has been lately, the oldest first, and how long ago (s): `Delivery.caught`. */
  private readonly been: (Been & { ago: number })[] = [];
  private look = 0;
  private hat: { hat: Hat | null; car: OwnCar } | null = null;
  private coming: { car: OwnCar; t: number; gone: () => void } | null = null;
  private rider: Someone | null = null;
  private acts: Act[] = [];
  private readonly people = new Map<string, { who: Someone; seen: number }>();
  private frames = 0;
  private readonly shapes: Partial<Record<'scooter' | 'sack', BufferGeometry>> = {};
  private turn: { to: P3; t: number } | null = null;
  private hissed = 0;
  private endedAt = { x: 0, z: 0 };

  constructor(readonly host: StreetHost) {
    const { world } = host.game;
    this.scene = new JobScene((x, z) => this.map?.top(x, z) ?? world.ground.h(x, z));
    this.bubbles = new Bubbles(this.scene.group);
    host.scene.add(this.scene.group);
    this.purse = readPurse(storage());
    this.View = () => h(JobView, { jobs: this });
  }

  private readonly roll = Math.random;

  /** Who has a job for them by the kerb. */
  get waiting(): readonly Waiting[] {
    return this.offers?.list ?? [];
  }

  /** The roads, worked out the first time they are wanted: the way down has enough to do. */
  private ready(): { map: CityMap; offers: Offers } {
    this.map ??= new CityMap(this.host.game.world, this.host.game.renderer.traffic.flow.movers);
    this.offers ??= new Offers(this.map, this.roll, (s) => cityShape(this.host.game, s, this.roll));
    return { map: this.map, offers: this.offers };
  }

  /** Down here, with nothing over the view? */
  get live(): boolean {
    const { game } = this.host;
    return game.street?.phase === 'on' && game.settings.streetCard;
  }

  get me(): Me {
    const { self, car, guest } = this.host;
    const driving = (!!car && self.doing === 'drive') || !!guest;
    return {
      ...{ x: self.x, y: self.y, z: self.z, heading: self.heading, speed: self.speed, driving },
      ...{ bump: car && driving ? car.body.bumped : 0, rough: !!car && driving && car.body.rough },
      held: !!car && driving && queued(car.body, this.host.game.renderer.traffic.flow.movers),
    };
  }

  /** What they are in, whoever drives it. */
  private get ridden(): OwnCar | null {
    const { car, guest } = this.host;
    return car ?? guest?.car ?? null;
  }
  /** Beside a friend, or at a fire with them: what is to be done is theirs to say. */
  get guest(): boolean {
    return !!this.shared || !!this.host.guest;
  }

  private sound(name: JobSound, how = 0): void {
    jobSound(this.host.sounds, this.host.sound(), name, how);
  }

  /** What goes on while it lasts: the siren on the way to a call, and the hose. */
  private goesOn: Partial<Record<'siren' | 'hose', Loop>> = {};
  private keepOn(name: 'siren' | 'hose', n: number | null): void {
    const l = this.goesOn[name];
    if (n !== null) (this.goesOn[name] ??= this.host.sounds.loop(name, { n })).set({ n });
    else if (l) {
      l.stop();
      delete this.goesOn[name];
    }
  }

  private hum(): void {
    const { job } = this;
    const called = !!this.ridden && !job?.result && (job instanceof Fire || job instanceof Chase);
    this.keepOn('siren', called ? (job instanceof Chase ? 0.8 : 0.4) : null);
    // (Water on the flames sounds fuller than water in the air.)
    const wet = job instanceof Fire && !job.result && job.spraying;
    this.keepOn('hose', wet ? (this.clock - this.hissed < 0.3 ? 1 : 0.6) : null);
  }

  /** Arrows on the road to where they are to go. */
  showsWay(): boolean {
    return !!this.follow && !!this.job && !this.job.result && this.hud.arrow !== null;
  }

  /** Behind a door they hear no more of it; it is all there again when they come out. */
  indoors(): void {
    this.keepOn('siren', null);
    this.keepOn('hose', null);
  }

  // Starting and stopping -----------------------------------------------------------------------------

  /** What the list says of each job: is there any of it in this town? */
  able(kind: JobKind): string | null {
    return this.ready().offers.able(kind, this.me) ? null : NEEDS[kind];
  }

  toggleList(open = !this.listOpen): void {
    if (open && this.guest) return;
    this.listOpen = open && !this.job?.result;
    if (this.card && open) this.dismiss();
    if (open) this.listOpen = true;
    this.sound('press');
    this.host.game.drawNow();
  }

  /** Take a job: from whoever waits by the kerb, or out of the list. False: this town has none of it. */
  start(kind: JobKind, from: Waiting | null = null): boolean {
    if (this.guest) return false;
    const { offers } = this.ready();
    this.clear();
    this.go = (this.go + 1) % 1e6;
    const job = offers.make(kind, this.me, from);
    this.listOpen = false;
    if (!job) {
      this.host.say(NEEDS[kind]);
      return false;
    }
    this.job = job;
    if (job instanceof Chase) job.roof = this.roof;
    if (!this.host.car) this.bring(kind);
    else if (!isFor(kind, this.host.car)) this.turnInto(kind);
    this.host.game.drawNow();
    return true;
  }

  /** Enough of this one. */
  giveUp(): void {
    // (A friend's isn't theirs to stop: they hop out of it.)
    if (this.shared && !this.card) return;
    if (this.rider) this.hopOut(this.rider, null);
    this.rider = null;
    this.clear();
    this.sound('press');
    this.host.game.drawNow();
  }

  /** Friends want them for a race: the job, its card or the list makes way. */
  called(): void {
    this.listOpen = false;
    if (this.shared) return this.clear();
    if (this.job || this.card) this.giveUp();
  }

  /** The card is put away, and the street is as it was. */
  dismiss(): void {
    this.clear();
    this.host.game.drawNow();
  }

  /** Straight into another of the same. */
  again(): void {
    const kind = this.card?.result.kind;
    if (kind) this.start(kind);
  }

  /** Down again: what they had on goes on from here, in a vehicle for it if they came without. */
  private resume(): void {
    const was = kept;
    kept = null;
    const { host, me } = this;
    if (!was || was.game !== host.game || was.map.world !== host.game.world || this.job) return;
    const { job } = was;
    this.map = was.map;
    this.offers = null;
    this.job = job;
    if (job instanceof Chase) job.roof = this.roof;
    // (They may have pulled its road up while they were up there.)
    if (was.map.refresh()) job.changed();
    job.back(me);
    if (job instanceof Taxi && job.aboard) {
      this.rider = this.borrow(`taxi/${job.fare.id}`, 'fare');
      // (Out of sight until there is a seat to put them in.)
      this.rider.group.removeFromParent();
    }
    if (host.car) {
      if (!isFor(job.kind, host.car)) this.turnInto(job.kind);
    } else if (!(job instanceof Fire && job.hosing && job.near)) this.bring(job.kind);
    host.game.drawNow();
  }

  /** The driver's job as whoever rides with them must know it. */
  tells(): number[] | null {
    if (this.shared) return null;
    const { job } = this;
    return job ? wordOf(job, this.go, this.hosing) : [];
  }

  /** The job of the friend beside them, from that friend's page. */
  hears(w: readonly number[] | null): void {
    if (!w?.length) {
      // (The card at the end of it is theirs to put away.)
      if (this.shared && !this.card) this.clear();
      return;
    }
    const go = goOf(w);
    if (go === this.done) return;
    const { map } = this.ready();
    const was = this.shared && go === this.go ? this.shared : null;
    const job = readJob(map, w, was, this.roll);
    if (!job || was) return;
    // (Over before they got in, its card still on the other screen: there is nothing in that for them.)
    if (job.result) return;
    this.clear();
    this.listOpen = false;
    this.go = go;
    this.job = this.shared = job;
    if (job instanceof Taxi && job.aboard) {
      // (Already on the way: whoever it is sits there.)
      this.rider = this.borrow(`taxi/${job.fare.id}`, 'fare');
      this.rider.group.removeFromParent();
    }
    this.host.game.drawNow();
  }

  private clear(): void {
    const { job } = this;
    if (this.shared && (this.card || this.shared.result)) this.done = this.go;
    this.shared = null;
    if (job instanceof Chase) this.puffOff(this.beaten?.to ?? job.way.pos);
    this.beaten?.scooter.removeFromParent();
    this.beaten = null;
    this.job = null;
    this.card = null;
    this.follow = null;
    this.to = null;
    this.turn = null;
    this.dropHat();
    if (this.rider) {
      this.loose.delete(this.rider);
      this.rider.dispose();
    }
    this.rider = null;
  }

  private puffOff(p: P3): void {
    this.scene.steam({ x: p.x, y: p.y + 0.8, z: p.z }, 14);
  }

  private end(result: Result): void {
    const { purse, record } = earn(this.purse, result);
    this.purse = purse;
    keepPurse(storage(), purse);
    this.card = { result, record, best: purse.best[result.kind]?.coins ?? 0, at: this.clock + 1.3 };
    this.endedAt = { x: this.host.self.x, z: this.host.self.z };
    this.follow = null;
    this.sound(result.won ? 'done' : 'away');
  }

  // The vehicle ---------------------------------------------------------------------------------------

  /** The first of these places along a road's kerb (metres from `on`) with nothing standing or driving there. */
  private freeKerb(on: { seg: number; s: number }, side: 1 | -1, along: readonly number[]) {
    const { game, place } = this.host;
    const { map } = this.ready();
    const long = game.world.net.curve(on.seg).length;
    const others = [...game.renderer.traffic.flow.movers, ...place.parked];
    for (const far of along) {
      if (on.s + far < 3 || on.s + far > long - 3) continue;
      const k = map.kerb(on.seg, on.s + far, side);
      if (others.every((m) => Math.hypot(m.x - k.x, m.z - k.z) > 7)) return k;
    }
    return null;
  }

  /** At the wheel already: a puff, and what they drive is the job's own. (Off the roads it only gets the hat.) */
  private turnInto(kind: JobKind): void {
    const { host } = this;
    const { x, y, z } = host.car!.body;
    if (!this.ready().map.on(x, z, 14, y)) return;
    const car = jobCar(kind);
    host.swap(car);
    this.wearHat(car);
    this.puffOff({ x, y, z });
    if (host.game.lessMotion) return;
    // It pops up a little too big, and settles.
    let t = 0;
    this.acts.push((dt) => {
      t = Math.min(1, t + dt / 0.4);
      car.group.scale.setScalar(1 + 0.3 * Math.sin(t * Math.PI * 1.5) * (1 - t) - 0.35 * (1 - t) ** 4);
      return t < 1;
    });
  }

  /** On foot, the job's own vehicle drops out of the sky on to the road beside them, and they hop in. */
  private bring(kind: JobKind): void {
    const { host } = this;
    const { map } = this.ready();
    const { x, y: high, z } = host.self;
    const on = map.on(x, z, 45, high);
    this.sendBack();
    if (!on) return;
    const { net } = host.game.world;
    const p = net.curve(on.seg).pointAt(on.s);
    const t = net.curve(on.seg).tangentAt(on.s);
    const side = (x - p.x) * -t.z + (z - p.z) * t.x >= 0 ? 1 : -1;
    const at = this.freeKerb(on, side, [4, 7, -5, 11, -9, 15, -14]) ?? map.kerb(on.seg, on.s + 4, side);
    const way = net.curve(on.seg).tangentAt(at.s);
    const car = jobCar(kind);
    const y = host.game.world.roadHeight(on.seg, at.s, at.x, at.z);
    car.body.put(host.place, at.x, at.z, y + 1.5, Math.atan2(way.z * side, way.x * side));
    car.drop = 0;
    car.show(0, host.game.lessMotion);
    host.scene.add(car.group);
    this.wearHat(car);
    this.coming = { car, t: 0, gone: host.inTheWay(Object.assign(car.stranger, { y: car.body.y })) };
    this.puffOff({ x: at.x, y: car.body.y - 0.6, z: at.z });
  }

  /** The one still in the air was for another job. */
  private sendBack(): void {
    const c = this.coming;
    if (!c) return;
    c.gone();
    if (this.hat?.car === c.car) this.dropHat();
    c.car.dispose();
    this.coming = null;
  }

  private comingDown(dt: number): void {
    const c = this.coming;
    if (!c) return;
    c.t += dt;
    c.car.show(dt, this.host.game.lessMotion);
    if (c.t < DROP) return;
    // (They took another while it fell: this one isn't wanted.)
    if (this.host.car || !this.job) return this.sendBack();
    c.gone();
    this.coming = null;
    this.host.board(c.car);
  }

  private wearHat(car: OwnCar): void {
    const { job } = this;
    if (!job || this.hat?.car === car) return;
    this.dropHat();
    const goods = job instanceof Delivery && job.loaded ? { what: job.goods, n: job.all - job.given } : null;
    const hat = wearsHat(job.kind, car) ? new Hat(job.kind, car.model, this.scene.material, goods) : null;
    if (hat) car.wear(hat.group);
    if (callsOut(job.kind, car)) car.beacons(true);
    this.hat = { hat, car };
    if (this.rider) this.seat(this.rider, car);
  }

  private dropHat(): void {
    this.hat?.hat?.dispose();
    this.hat?.car.beacons(false);
    this.hat = null;
  }

  private seat(who: Someone, car: OwnCar): void {
    const at = car.passenger;
    this.seated = `${car.model}/${at.join()}`;
    car.wear(who.group);
    who.set(...at, 0, { gone: 0, speed: 0, sit: true, wave: -1, time: 0 });
  }
  /** Where the fare sits; they move over, or into the back, for a friend. */
  private seated = '';
  private moveOver(): void {
    const { rider, hat } = this;
    if (!rider || !hat || !this.seated || rider.group.parent === this.scene.group) return;
    if (this.seated !== `${hat.car.model}/${hat.car.passenger.join()}`) this.seat(rider, hat.car);
  }

  /** How high whatever is on the road at a spot stands: the robber hops over it. */
  private readonly roof = (x: number, z: number): number => {
    for (const m of this.host.game.renderer.traffic.flow.movers) {
      if (m.gone || m.size < 0.6 || Math.abs(m.x - x) > 9 || Math.abs(m.z - z) > 9) continue;
      const c = Math.cos(m.heading);
      const s = Math.sin(m.heading);
      const dx = x - m.x;
      const dz = z - m.z;
      if (Math.abs(dx * c + dz * s) < m.half + 0.5 && Math.abs(dz * c - dx * s) < 1.4)
        return m.kind === 'bus' || m.kind === 'tram' ? 3.1 : m.kind === 'service' ? 2.6 : 1.65;
    }
    return 0;
  };

  // Every frame ---------------------------------------------------------------------------------------

  frame(dt: number): void {
    const { host } = this;
    this.clock += dt;
    this.frames++;
    const step = Math.min(dt, 0.1);
    this.comingDown(dt);
    if (host.game.street?.phase === 'on') {
      if (kept) this.resume();
      const { map, offers } = this.ready();
      const { me } = this;
      if ((this.look -= dt) <= 0) {
        this.look = 0.5;
        if (map.refresh()) {
          this.job?.changed();
          this.follow = null;
          this.to = null;
        }
      }
      if (this.job) {
        const { ridden, shared } = this;
        if (ridden && this.hat?.car !== ridden) this.wearHat(ridden);
        this.moveOver();
        this.hose(step);
        if (shared) shared.drift(me, step);
        else {
          this.friendsHelp(me, step);
          this.job.step(me, step);
        }
        this.tell(this.job.told());
        if (this.job.result && !this.card) this.end(this.job.result);
        const away = Math.hypot(me.x - this.endedAt.x, me.z - this.endedAt.z);
        if (this.card && this.clock > this.card.at + 2 && away > 45) this.dismiss();
      } else if (this.live && !this.guest) offers.step(me, step);
      this.guide(me, step);
    }
    this.hum();
    this.show(dt);
  }

  /** The arrows to where they are to go, laid anew when that changes or they have left them. */
  private guide(me: Me, dt: number): void {
    const { job, hud } = this;
    const { map } = this.ready();
    const goal = job?.goals[0] ?? null;
    if (goal && (goal !== this.to || !this.follow || this.lost > LOST.long)) {
      this.lost = 0;
      const way = map.route(me, goal);
      this.follow = way && new Follow(way);
    }
    if (!goal) this.follow = null;
    this.to = goal;
    let [far, x, z] = [null as number | null, 0, 0];
    if (job instanceof Chase && !job.result) {
      ({ x, z } = job.way.pos);
      far = Math.hypot(x - me.x, z - me.z);
    } else if (goal) {
      const f = this.follow;
      f?.move(me.x, me.z);
      this.lost = f && f.off > LOST.far ? this.lost + dt : 0;
      const straight = Math.hypot(goal.x - me.x, goal.z - me.z);
      far = f ? Math.max(straight, f.left) : straight;
      ({ x, z } = f && f.ahead(16, POINT) ? POINT : goal);
    }
    hud.far = far;
    const yaw = this.host.game.street!.view.yaw;
    hud.arrow = far === null ? null : wrap(Math.atan2(z - me.z, x - me.x) - yaw);
  }

  /** The house that is on fire in this job is for the hose. */
  shut(b: NearBuilding): string | null {
    const { job } = this;
    if (!(job instanceof Fire) || job.result || b.id !== job.to.id) return null;
    return (job.to.kind === 'civic') === (b.kind === 'civic') ? 'Put the fire out first!' : null;
  }

  /** What the big button would do here. */
  offer(): Offer | null {
    if (!this.live || this.card || this.listOpen || this.shared) return null;
    const { job, me } = this;
    // (With a friend beside them the throwing is theirs; whoever drives has only to get there.)
    if (job instanceof Delivery && this.along?.full) return null;
    if (job instanceof Delivery)
      return job.inReach(me) ? { label: 'Throw it!', away: 0, go: () => void job.throwTo(this.me) } : null;
    if (job || this.coming) return null;
    const o = this.beside(me);
    return (
      o && {
        label: o.goods ? `Take the ${GOODS[o.goods].many}` : NAMES[o.kind].go,
        away: Math.hypot(o.stop.px - me.x, o.stop.pz - me.z),
        go: () => void this.start(o.kind, o),
      }
    );
  }

  /** From the seat beside a friend: out of the window with it. */
  aboard(): Offer | null {
    const { shared: job } = this;
    if (!this.live || this.card || !(job instanceof Delivery) || !job.inReach(this.me)) return null;
    const go = () => {
      const thrown = job.throwTo(this.me);
      if (thrown) this.along?.threw(thrown);
    };
    return { label: 'Throw it!', note: `the ${GOODS[job.goods].one}`, away: 0, go };
  }

  private get along() {
    return this.host.game.mates.here?.along ?? null;
  }

  /** What friends do for the player's own job: the throwing on a delivery, a hose each at a fire. */
  private friendsHelp(me: Me, dt: number): void {
    const { job, along, been } = this;
    const throws = along?.takeThrows() ?? [];
    if (job instanceof Delivery) {
      for (const p of been) p.ago += dt;
      while (been[0] && been[0].ago > RULES.delivery.ago) been.shift();
      if (!been.length || been.at(-1)!.ago >= NOTED) been.push({ x: me.x, z: me.z, speed: me.speed, ago: 0 });
      job.helped = !!along?.full;
      // (They saw the car a moment later than it was, and it is a moment more since they pressed.)
      for (const t of throws) job.caught(t, been);
    } else been.length = 0;
    if (!(job instanceof Fire)) return;
    const hoses = along?.fellows.filter((f) => f.seat < 0 && f.hose > 0) ?? [];
    job.helped = hoses.length > 0;
    for (const f of hoses) job.soak(f.hose - 2);
  }

  private beside(me: Me): Waiting | null {
    const near = (o: Waiting) =>
      Math.min(Math.hypot(o.stop.px - me.x, o.stop.pz - me.z), Math.hypot(o.stop.x - me.x, o.stop.z - me.z));
    const list = this.offers?.list ?? [];
    const best = [...list].sort((a, b) => near(a) - near(b))[0];
    return best && near(best) < (me.driving ? BESIDE.car : BESIDE.foot) ? best : null;
  }

  /** What the rules say has happened is seen and heard. */
  private tell(events: JobEvent[]): void {
    const { host, scene, job } = this;
    for (const e of events)
      switch (e.what) {
        case 'start':
          this.sound('start');
          break;
        case 'say':
          host.say(e.words);
          break;
        case 'aboard':
          this.sound('aboard');
          if (job instanceof Taxi) this.hopIn(e.stop);
          else if (job instanceof Delivery) this.load(e.stop);
          break;
        case 'away':
          this.sound('cheer');
          if (this.rider) this.hopOut(this.rider, e.stop);
          this.rider = null;
          scene.confetti(this.over(e.stop));
          break;
        case 'thrown':
          this.fly(e.to, e.good);
          break;
        case 'coin':
          this.sound('coin', e.n);
          scene.glint({ x: host.self.x, y: host.self.y + 1.3, z: host.self.z });
          break;
        case 'cheeky':
          this.sound('giggle');
          break;
        case 'arrived':
          // (Out with them on the fire's side, hose in hand, and looking at it; the engine pulls up out of the way.)
          if (host.car) {
            const { car } = host;
            const { x, z, heading } = car.body;
            const right =
              ((job as Fire).to.px - x) * -Math.sin(heading) + ((job as Fire).to.pz - z) * Math.cos(heading) >
              0;
            car.door = right ? -1 : 1;
            host.game.street!.controls.press('act');
            this.pullUp(car);
          }
          this.turn = { to: this.heart(), t: 0 };
          this.outs.clear();
          this.sound('aboard');
          break;
        case 'hiss':
          // (The hose sounds the fuller for it: `hose`.)
          this.hissed = this.clock;
          break;
        case 'cheer':
          this.sound('cheer');
          // (Over whoever or whatever it was about, not in the player's eyes.)
          if (job instanceof Fire) scene.confetti({ ...this.heart(), y: host.self.y + 3 }, 60);
          else if (job instanceof Chase) this.caught(job);
          break;
        case 'ouch':
        case 'hurry':
        case 'boing':
        case 'out':
          this.sound(e.what);
          break;
        case 'changed':
          this.to = null;
          break;
        case 'done':
          break;
      }
  }

  // The hose ------------------------------------------------------------------------------------------

  /** The middle of the flames. */
  private heart(): P3 {
    const { flames, to } = this.job as Fire;
    const n = flames.length;
    if (!n) return { x: to.px, y: this.host.self.y + 3, z: to.pz };
    const sum = flames.reduce((a, f) => ({ x: a.x + f.x, y: a.y + f.y, z: a.z + f.z }), { x: 0, y: 0, z: 0 });
    return { x: sum.x / n, y: sum.y / n, z: sum.z / n };
  }

  private wet = -1;
  private jet: { from: P3; to: P3 } | null = null;
  /** What this player's hose is doing, as the others are told (`Fellow.hose`). */
  private get hosing(): number {
    return this.jet ? this.wet + 2 : 0;
  }

  /** Water goes where they look, for as long as they stand there with the hose. */
  private hose(dt: number): void {
    const { job, host } = this;
    this.jet = null;
    this.wet = -1;
    if (!(job instanceof Fire)) return;
    const street = host.game.street!;
    this.steams(job);
    if (this.turn && !this.ridden) {
      const { to } = this.turn;
      const cam = host.game.renderer.camera.position;
      const k = 1 - Math.exp(-dt / 0.13);
      const flat = Math.hypot(to.x - host.self.x, to.z - host.self.z);
      const yaw = wrap(Math.atan2(to.z - host.self.z, to.x - host.self.x) - street.view.yaw);
      const pitch = Math.atan2(to.y - cam.y, flat + 3) - street.view.pitch;
      street.view.turn(yaw * k, pitch * k);
      if ((this.turn.t += dt) > 0.9) this.turn = null;
    }
    if (!job.spraying || this.ridden) {
      if (this.shared && this.along) this.along.hose = 0;
      return;
    }
    const cam = host.game.renderer.camera;
    cam.getWorldDirection(DIR);
    const land = aim(cam.position, DIR, job.flames, RULES.fire.reach + 4);
    const { x, y, z } = host.self;
    const c = Math.cos(street.view.yaw);
    const s = Math.sin(street.view.yaw);
    this.jet = { from: { x: x + c * 0.6 - s * 0.3, y: y + 1.18, z: z + s * 0.6 + c * 0.3 }, to: land };
    this.wet = land.hit;
    if (this.shared && this.along) this.along.hose = this.hosing;
    else job.soak(land.hit);
    this.scene.splash(land);
    // Standing still, they face what they spray.
    if (host.self.speed < 0.4) {
      const w = street.walker;
      w.heading = wrap(w.heading + wrap(street.view.yaw - w.heading) * (1 - Math.exp(-dt / 0.1)));
    }
  }

  /** One that has just gone out, whoever's water it was, is a puff of steam. */
  private steams(job: Fire): void {
    for (const f of job.flames) {
      if (f.heat > 0 || this.outs.has(f)) continue;
      this.outs.add(f);
      this.scene.steam(f, 16);
    }
  }
  private readonly outs = new Set<P3>();

  /** Every hose there is water in: the player's, and those of the friends they are here with. */
  private jets(): { from: P3; to: P3 }[] {
    const { job, along, jet, shared } = this;
    if (!(job instanceof Fire) || job.result || !along) return jet ? [jet] : [];
    const { lead } = along;
    const theirs = [
      ...along.fellows.filter((f) => f.seat < 0),
      ...(shared && lead ? [{ at: lead, hose: (job as Fire).theirs }] : []),
    ];
    const out = theirs.flatMap(({ at, hose }) => {
      if (hose <= 0) return [];
      const [c, s] = [Math.cos(at.heading), Math.sin(at.heading)];
      const from = { x: at.x + c * 0.6 - s * 0.3, y: at.y + 1.18, z: at.z + s * 0.6 + c * 0.3 };
      const to = job.flames[hose - 2] ?? { x: at.x + c * 11, y: at.y + 3.2, z: at.z + s * 11 };
      return [{ from, to }];
    });
    return jet ? [jet, ...out] : out;
  }

  // What is seen --------------------------------------------------------------------------------------

  /** How high the pavement is where somebody stands at a stop (asked for all the time: worked out once). */
  private readonly heights = new WeakMap<Stop, number>();
  private height(s: Stop): number {
    let y = this.heights.get(s);
    if (y === undefined) this.heights.set(s, (y = this.ready().map.top(s.px, s.pz)));
    return y;
  }
  private over(s: Stop): P3 {
    return { x: s.px, y: this.height(s) + 1.9, z: s.pz };
  }

  /** Somebody who stands about for as long as they are asked for. */
  private someone(key: string, role: Role): Someone {
    let p = this.people.get(key);
    if (!p) {
      const who = new Someone(role, this.roll, this.scene.material);
      this.scene.group.add(who.group);
      this.people.set(key, (p = { who, seen: 0 }));
      if (role === 'robber') {
        const mesh = (g: BufferGeometry) => new Mesh(g, this.scene.material);
        who.carry(mesh((this.shapes.sack ??= sack())));
        const ride = mesh((this.shapes.scooter ??= scooter()));
        ride.name = 'scooter';
        who.group.add(ride);
      }
    }
    p.seen = this.frames;
    return p.who;
  }

  private readonly loose = new Set<Someone>();
  /** Taken off the pavement for a part of their own: they stand there no more. */
  private borrow(key: string, role: Role): Someone {
    const who = this.someone(key, role);
    this.people.delete(key);
    this.loose.add(who);
    return who;
  }

  private stand(key: string, role: Role, s: Stop, far: number): void {
    const { self } = this.host;
    const who = this.someone(key, role);
    const near = far < 75;
    // They turn to whoever comes, a little.
    const to = Math.atan2(self.z - s.pz, self.x - s.px);
    const heading = near ? s.faces + Math.max(-1, Math.min(1, wrap(to - s.faces))) : s.faces;
    const mood: Mood = near ? 'hail' : 'plain';
    who.set(
      s.px,
      this.height(s),
      s.pz,
      heading,
      {
        ...{ gone: 0, speed: 0, wave: -1, time: this.clock + (s.id % 7) },
      },
      mood,
    );
  }

  private show(dt: number): void {
    const { scene, bubbles, job, host } = this;
    const { game } = host;
    const still = game.lessMotion;
    const cam = game.renderer.camera.position;
    const far = (p: { x: number; z: number }) => Math.hypot(p.x - cam.x, p.z - cam.z);
    bubbles.begin();
    const over = (icon: IconName, kind: JobKind, s: Stop, through: boolean, size = 1) =>
      bubbles.put(icon, TINT[kind], s.px, this.height(s) + 2.15, s.pz, far(s), through, size);
    if (!job && this.live && !this.guest)
      for (const o of this.offers?.list ?? []) {
        const d = far({ x: o.stop.px, z: o.stop.pz });
        if (d > 170) continue;
        const role = o.kind === 'fire' ? 'crew' : o.kind === 'taxi' ? 'fare' : 'cook';
        this.stand(`${o.kind}/${o.stop.id}`, role, o.stop, d);
        over(o.goods ?? o.kind, o.kind, o.stop, false);
      }
    if (job && !job.result) {
      if (job instanceof Taxi) {
        if (!job.aboard) {
          this.stand(`taxi/${job.fare.id}`, 'fare', job.fare, far(job.fare));
          over('taxi', 'taxi', job.fare, true);
        } else over('flag', 'taxi', job.to, true);
      } else if (job instanceof Delivery) {
        if (!job.loaded) {
          this.stand(`delivery/${job.shop.id}`, 'cook', job.shop, far(job.shop));
          over(job.goods, 'delivery', job.shop, true);
        } else
          job.goals.forEach((s, k) => {
            const d = far(s);
            if (d < 150) this.stand(`home/${s.id}`, 'home', s, d);
            over(job.goods, 'delivery', s, true, k ? 0.72 : 1);
          });
      } else if (job instanceof Fire && !job.hosing) over('fire', 'fire', job.to, true);
    }
    if (job instanceof Chase) this.showRobber(job, dt);
    scene.coinsAt(job instanceof Chase ? job.dropped : [], this.clock);
    scene.flamesAt(job instanceof Fire ? job.flames : [], this.clock, this.wet);
    scene.water(this.jets(), this.clock);
    const rings = job && !(job instanceof Fire && job.hosing) ? job.goals : [];
    scene.ringsAt(rings, TINTS[job?.kind ?? 'taxi'], this.clock, still);
    this.point(dt, still);
    scene.trail(job && !job.result ? this.follow : null, TINTS[job?.kind ?? 'taxi'], this.clock, still);
    this.hat?.hat?.frame(this.clock, game.settings.reduceFlashes || still);
    // (One may start the next as it goes: those come on the end.)
    const now = this.acts;
    this.acts = [];
    const on = now.filter((a) => a(dt));
    this.acts = [...on, ...this.acts];
    scene.frame(dt);
    bubbles.end();
    for (const [key, p] of this.people)
      if (p.seen < this.frames) {
        p.who.dispose();
        this.people.delete(key);
      }
  }

  /** The arrow over their head or their roof, turned the way they are to go. */
  private pointAt: number | null = null;
  private point(dt: number, still: boolean): void {
    const { hud, job, host } = this;
    const yaw = host.game.street!.view.yaw;
    // (The robber in plain sight ahead needs none: it would only hide him.)
    const seen = job instanceof Chase && Math.abs(hud.arrow ?? 0) < 0.4 && (hud.far ?? 0) < 60;
    if (
      !this.live ||
      !job ||
      job.result ||
      hud.arrow === null ||
      (hud.far ?? 0) < 15 ||
      seen ||
      this.coming
    ) {
      this.pointAt = null;
      return this.scene.pointer(null);
    }
    // (Round to the new way in a moment, the short way.)
    this.pointAt =
      this.pointAt === null || still
        ? hud.arrow
        : wrap(this.pointAt + wrap(hud.arrow - this.pointAt) * (1 - Math.exp(-dt / 0.1)));
    const { x, y, z } = host.self;
    const { ridden } = this;
    const up = ridden ? over(ridden.model) : 2.35;
    const nod = still ? 0 : Math.sin(this.clock * 4) * 0.07;
    this.scene.pointer({ x, y: y + up + nod, z }, yaw, this.pointAt, TINTS[job.kind]);
  }

  /** Traffic before it and behind it: in a puff it is by the kerb further along. */
  private parkElsewhere(car: OwnCar): void {
    const b = car.body;
    const { map } = this.ready();
    const on = map.on(b.x, b.z, 14, b.y);
    if (!on) return;
    const t = this.host.game.world.net.curve(on.seg).tangentAt(on.s);
    const side = Math.cos(b.heading) * t.x + Math.sin(b.heading) * t.z >= 0 ? 1 : -1;
    const at = this.freeKerb(on, side, [9, -9, 12, -12, 16, -16, 21, -21, 28, -28]);
    if (!at) return;
    const { x, y, z } = b;
    this.acts.push(() => {
      if (this.host.car === car) return true;
      this.puffOff({ x, y, z });
      const way = this.host.game.world.net.curve(on.seg).tangentAt(at.s);
      const high = this.host.game.world.roadHeight(on.seg, at.s, at.x, at.z);
      b.put(this.host.place, at.x, at.z, high + 1.5, Math.atan2(way.z * side, way.x * side));
      Object.assign(car.stranger, { x: b.x, z: b.z, heading: b.heading, y: b.y });
      this.puffOff({ x: b.x, y: b.y, z: b.z });
      return false;
    });
  }

  /** The engine rolls on by a length or so, if the road there is free, or back: it stood between them and the fire. */
  private pullUp(car: OwnCar): void {
    const b = car.body;
    const { half } = b.size;
    const c = Math.cos(b.heading);
    const s = Math.sin(b.heading);
    const free = (way: number) => {
      const spots = [...this.host.game.renderer.traffic.flow.movers, ...this.host.place.parked];
      return spots.every((m) => {
        const [dx, dz] = [m.x - b.x, m.z - b.z];
        const on = (dx * c + dz * s) * way;
        const near = m.x === b.x && m.z === b.z;
        return near || on < 0 || on > half * 2 + ROLL + 3 || Math.abs(dz * c - dx * s) > 2.6;
      });
    };
    const way = free(1) ? 1 : free(-1) ? -1 : 0;
    if (!way) return this.parkElsewhere(car);
    const from = { x: b.x, z: b.z };
    let t = 0;
    this.acts.push((dt) => {
      // (Not while they are still in it.)
      if (this.host.car === car) return t === 0;
      const { place } = this.host;
      t = Math.min(1, t + dt / 1.1);
      const gone = t * t * (3 - 2 * t) * ROLL * way;
      const { heading } = b;
      const y = b.y;
      b.put(place, from.x + c * gone, from.z + s * gone, y + 1, heading);
      Object.assign(car.stranger, { x: b.x, z: b.z, heading, y: b.y });
      return t < 1;
    });
  }

  /** Where he stands once he is caught: beside the road ahead, on the side the card leaves free. */
  private beaten: { from: P3; to: P3; t: number; scooter: Mesh } | null = null;
  private caught(job: Chase): void {
    const { host, scene } = this;
    const { self, game } = host;
    const p = job.way.pos;
    const yaw = game.street!.view.yaw;
    const [on, over] = this.ridden ? [8, 3.8] : [3.6, 1.2];
    const side = game.settings.leftHanded ? -1 : 1;
    const x = self.x + Math.cos(yaw) * on - Math.sin(yaw) * over * side;
    const z = self.z + Math.sin(yaw) * on + Math.cos(yaw) * over * side;
    const y = host.place.floor(x, z, self.y + 0.7) ?? p.y;
    const left = new Mesh((this.shapes.scooter ??= scooter()), scene.material);
    left.scale.setScalar(1.18);
    left.position.set(p.x, p.y + 0.12, p.z);
    left.rotation.set(1.35, -p.heading, 0, 'YXZ');
    scene.group.add(left);
    this.beaten = { from: { x: p.x, y: p.y + job.up, z: p.z }, to: { x, y, z }, t: 0, scooter: left };
    scene.confetti({ x, y: y + 2.4, z }, 46);
  }

  private showRobber(job: Chase, dt: number): void {
    const { self, game } = this.host;
    const who = this.someone('robber', 'robber');
    const p = job.way.pos;
    const t = this.clock;
    who.group.scale.setScalar(1.18);
    const b = this.beaten;
    if (job.tagged && b) {
      // Off the scooter with a hop, a look at their toes, then a wave.
      b.t += dt;
      const k = Math.min(1, b.t / 0.6);
      const x = b.from.x + (b.to.x - b.from.x) * k;
      const z = b.from.z + (b.to.z - b.from.z) * k;
      const y = b.from.y + (b.to.y - b.from.y) * k + Math.sin(k * Math.PI) * 1.4;
      const to = Math.atan2(self.z - z, self.x - x);
      const ride = who.group.getObjectByName('scooter');
      if (ride) ride.visible = false;
      who.set(x, y, z, to, { gone: 0, speed: 0, air: k < 1, wave: -1, time: t }, b.t < 3 ? 'sorry' : 'hail');
      return;
    }
    if (job.result) {
      who.group.visible = false;
      return;
    }
    who.set(
      p.x,
      p.y + job.up + 0.02,
      p.z,
      p.heading,
      { gone: job.way.at, speed: job.speed, wave: -1, time: t },
      'ride',
    );
    const d = Math.hypot(p.x - game.renderer.camera.position.x, p.z - game.renderer.camera.position.z);
    this.bubbles.put('chase', TINT.chase, p.x, p.y + job.up + 2.5, p.z, d, true);
  }

  /** From the kerb into the seat beside them. */
  private hopIn(s: Stop): void {
    const who = this.borrow(`taxi/${s.id}`, 'fare');
    this.rider = who;
    const from = { x: s.px, y: this.height(s), z: s.pz };
    let t = 0;
    this.acts.push((dt) => {
      if (this.rider !== who) return false;
      const car = this.ridden;
      if (!car) return true;
      t += dt / 0.45;
      if (t >= 1) {
        this.seat(who, car);
        return false;
      }
      const b = this.host.self;
      who.set(
        from.x + (b.x - from.x) * t,
        from.y + (b.y - from.y) * t + Math.sin(t * Math.PI) * 1.4,
        from.z + (b.z - from.z) * t,
        Math.atan2(b.z - from.z, b.x - from.x),
        { gone: 0, speed: 0, air: true, wave: -1, time: 0 },
      );
      return true;
    });
  }

  /** Out of the car on to the pavement, a wave, and off home. */
  private hopOut(who: Someone, s: Stop | null): void {
    const { self } = this.host;
    const from = { x: self.x, y: self.y, z: self.z };
    const to = s
      ? { x: s.px, y: this.height(s), z: s.pz }
      : { x: self.x + Math.sin(self.heading) * 2.4, y: self.y, z: self.z - Math.cos(self.heading) * 2.4 };
    this.scene.group.add(who.group);
    let t = 0;
    this.acts.push((dt) => {
      t += dt;
      const k = Math.min(1, t / 0.5);
      const me = this.host.self;
      const at = Math.atan2(me.z - to.z, me.x - to.x);
      who.set(
        from.x + (to.x - from.x) * k,
        from.y + (to.y - from.y) * k + Math.sin(k * Math.PI) * 1.3,
        from.z + (to.z - from.z) * k,
        k < 1 ? Math.atan2(to.z - from.z, to.x - from.x) : at,
        { gone: 0, speed: 0, air: k < 1, wave: k < 1 ? -1 : (t - 0.5) % WAVE, time: t },
        t > 0.5 && t < 2 ? 'cheer' : 'plain',
      );
      return this.shrink(who, t, 5.5);
    });
  }

  /** The last third of a second they get smaller, and are gone. */
  private shrink(who: Someone, t: number, last: number): boolean {
    who.group.scale.setScalar(Math.max(0.01, Math.min(1, (last - t) / 0.3)));
    if (t < last) return true;
    this.loose.delete(who);
    who.dispose();
    return false;
  }

  /** One thing sent through the air, up and over, and what happens when it lands. */
  private send(shape: BufferGeometry, from: P3, to: P3, long: number, landed: () => void): void {
    const mesh = new Mesh(shape, this.scene.material);
    this.scene.group.add(mesh);
    let t = 0;
    this.acts.push((dt) => {
      t += dt / long;
      const k = Math.min(1, t);
      const lift = Math.sin(k * Math.PI) * 2.1;
      mesh.position.set(
        from.x + (to.x - from.x) * k,
        from.y + (to.y - from.y) * k + lift,
        from.z + (to.z - from.z) * k,
      );
      mesh.rotation.set(0, k * 9, k * 0.5);
      if (k < 1) return true;
      mesh.removeFromParent();
      landed();
      return false;
    });
  }

  private readonly goods = new Map<string, BufferGeometry>();
  private goodsOf(job: Delivery): BufferGeometry {
    let g = this.goods.get(job.goods);
    if (!g) this.goods.set(job.goods, (g = goodsShape(job.goods)));
    return g;
  }

  private load(s: Stop): void {
    const job = this.job as Delivery;
    const who = this.borrow(`delivery/${s.id}`, 'cook');
    const { self } = this.host;
    for (let k = 0; k < job.all; k++) {
      const last = k === job.all - 1;
      const wait = k * 0.16;
      let t = 0;
      this.acts.push((dt) => {
        if ((t += dt) < wait) return true;
        this.send(this.goodsOf(job), this.over(s), { x: self.x, y: self.y + 1.9, z: self.z }, 0.42, () => {
          this.sound('coin', k);
          // The pile on the roof is theirs from now on.
          if (last && this.job === job && this.hat) {
            const { car } = this.hat;
            this.dropHat();
            this.wearHat(car);
          }
        });
        return false;
      });
    }
    this.waveOff(who, s, 'plain', 4);
  }

  private waveOff(who: Someone, s: Stop, mood: Mood, last: number): void {
    let t = 0;
    const y = this.height(s);
    this.acts.push((dt) => {
      t += dt;
      const me = this.host.self;
      who.set(
        ...([s.px, y, s.pz, Math.atan2(me.z - s.pz, me.x - s.px)] as const),
        { gone: 0, speed: 0, wave: mood === 'plain' ? t % WAVE : -1, time: t },
        mood,
      );
      return this.shrink(who, t, last);
    });
  }

  private fly(to: Stop, great: boolean): void {
    const job = this.job as Delivery;
    const { self } = this.host;
    this.sound('throw');
    this.hat?.hat?.take();
    const who = this.borrow(`home/${to.id}`, 'home');
    const y = this.height(to);
    let caught = false;
    let t = 0;
    // Arms up while it flies, and a dance when it has landed in them.
    this.acts.push((dt) => {
      if (caught) return false;
      t += dt;
      who.set(
        to.px,
        y,
        to.pz,
        Math.atan2(self.z - to.pz, self.x - to.px),
        {
          ...{ gone: 0, speed: 0, wave: -1, time: t },
        },
        'cheer',
      );
      return true;
    });
    this.send(
      this.goodsOf(job),
      { x: self.x, y: self.y + 1.9, z: self.z },
      { x: to.px, y: y + 1.5, z: to.pz },
      0.62,
      () => {
        caught = true;
        this.sound('cheer');
        this.scene.confetti(this.over(to), great ? 60 : 26);
        this.waveOff(who, to, 'cheer', 3);
      },
    );
  }

  dispose(): void {
    const { job, map } = this;
    const { game } = this.host;
    if (job && !job.result && map && !this.shared) {
      kept = { job, map, game };
      game.toast(WAITS[job.kind].replace('{who}', job instanceof Taxi ? job.who : ''), 'info', 5000);
    }
    this.indoors();
    this.sendBack();
    this.dropHat();
    this.rider?.dispose();
    for (const p of this.people.values()) p.who.dispose();
    for (const who of this.loose) who.dispose();
    for (const g of [...Object.values(this.shapes), ...this.goods.values()]) g.dispose();
    this.bubbles.dispose();
    this.scene.dispose();
  }
}

const DIR = new Vector3();
const POINT = { x: 0, y: 0, z: 0, heading: 0 };

function storage(): Storage | null {
  try {
    return localStorage;
  } catch {
    return null;
  }
}

export const jobs: MakePart = (host) => new Jobs(host);
