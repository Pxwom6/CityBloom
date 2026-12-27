import {
  Color,
  Group,
  Vector3,
  type PerspectiveCamera,
  type InstancedMesh,
  type BufferGeometry,
} from 'three';
import DOORS from 'virtual:citybloom-doors';
import type { Game } from '../game';
import type { CameraController, CameraPose } from '../render/camera';
import { closeBy, endCloseBy, nextCloseBy } from '../render/crowd';
import type { Stranger } from '../render/roadFlow';
import { wearing, type Drawn } from '../render/shaders';
import type { Car } from '../render/traffic';
import { noEntry } from '../client/entry';
import { FLOOR, roadAt } from '../client/roadAt';
import { ROAD_TYPES } from '../data/roads';
import { fileName, shareOrDownload } from '../client/shareFile';
import { accentOf, myLook } from '../look/look';
import type { Speed } from '../sim/time';
import { Blobs } from './blobs';
import { Around, slide, wrap, type Moved } from './body';
import { DRIVE, type ToyCar } from './car';
import { forgetCars, OwnCar } from './cars';
import { CityPlace, type NearBuilding } from './cityPlace';
import { Controls } from './controls';
import { doorOf, doorPart } from './doors';
import { Firsts, type First } from './firsts';
import { nextCalled } from './garage';
import { Indoors } from './indoors';
import { Glide } from './glide';
import { AFTER_YOU, backOnRoad, lead, leapTo, turnedRound } from './guide';
import { landing, streetAt } from './landing';
import { Lawn } from './lawn';
import { laneFor } from './rescue';
import { Stonework } from './stonework';
import { offTheTrack } from './trains';
import { GEARS, Pace, streetFps, THIRTY } from './pace';
import { placeName, stoodAs } from './placeName';
import { Figure, myself, Townsfolk, type Coming, WAVE } from './people';
import {
  PARTS,
  type Lens,
  type Lift,
  type Offer,
  type Stay,
  type StreetHost,
  type StreetPart,
} from './parts';
import { Puffs } from './puffs';
import type { StreetSelf } from './self';
import { lookPast, lookPastNobody } from './seeThrough';
import { keepWarm, warm } from './ready';
import { FOLLOW, Shoulder, type Followed } from './shoulder';
import { pull, StreetSound, type Bus, type Under } from './sound';
import { manyPainted, wholeCar, type CarModel } from './toys';
import { underfoot } from './underfoot';
import { WALK, Walker } from './walker';

/** How long after a finger is up the phone has counted it as a press (ms): its share sheet opens for one, not before. */
const SHUTTER_MS = 60;
/** How far off a car may be to hop into (m): the button shows within the first, a press reaches to the second. */
const HOP_IN = 6.5;
const HOP_REACH = 11;
/** Seconds the hop in takes. */
const HOP = 0.42;
/** Cars left standing at once: the oldest is driven home. */
const KEPT = 2;
/**
 * One left in the road goes once they are so far from it (m) for so long (s): nobody waits behind it for ever. Sooner
 * once they sit in another: they are who would wait behind it.
 */
const ALONE = { far: 9, after: 7, next: 2 };
const DOWN = { glide: 1.7, up: 1.1 };
/** How far off things still throw shadows (m). */
const SHADE = { phone: 45, else: 170 };

/** What the big button does now. */
export type Act = 'in' | 'call' | 'out' | null;

/**
 * On a phone a car this far off (m) is the plain one the map has: a lorry's back is six pixels wide there. (At 90 m one
 * still saw that it had lost its window and its lights.)
 */
const CARS_NEAR = 200;

/** Which gear the last visit ended in (`Pace`): the next starts one up from it. */
let lastGear = 0;

/** A driver who has given up their car: they stand by the road, wave, and are gone. */
interface Bystander {
  x: number;
  y: number;
  z: number;
  heading: number;
  t: number;
  shirt: Color;
  id: number;
}

/** What this player has been told down here: the thumbs in a setting of their own, the rest among the tips seen. */
const toldTo = (game: Game) => ({
  has: (what: First) =>
    what === 'walk' || what === 'look'
      ? game.settings.streetCard
      : !game.settings.tips || game.settings.seenTips.includes(`street:${what}`),
  add: (what: First) => {
    if (what === 'walk') return game.updateSettings({ streetCard: true });
    if (what === 'look') return;
    game.updateSettings({ seenTips: [...game.settings.seenTips, `street:${what}`] });
  },
});

/** How long it is up, how high it goes (m), and how much of its bounce is left as it lands (`OwnCar.drop`). */
const TWIRL = { round: { for: 0.7, high: 1.9 }, over: { for: 0.95, high: 4 }, lands: 0.42 };
interface Pose {
  x: number;
  y: number;
  z: number;
  heading: number;
}

/**
 * Down in the street: the player on foot or at the wheel in the city they built, from the moment the camera glides down
 * until it is back where it was. It reads the page's copy of the city and changes nothing in it: no command, no save.
 */
export class Street implements StreetHost {
  readonly controls = new Controls();
  readonly place: CityPlace;
  readonly walker = new Walker();
  readonly view = new Shoulder();
  readonly self: StreetSelf;
  /** The car they are in. */
  car: OwnCar | null = null;
  /** A friend's car they ride along in (docs/plans/two-in-a-car.md), and how it stood when they last looked. */
  guest: Lift | null = null;
  private lift: { car: OwnCar; at: Followed } | null = null;
  /** Cars they left standing. */
  readonly left: OwnCar[] = [];
  phase: 'down' | 'on' | 'up' = 'down';
  /** What the big button would do now. */
  act: Act = null;
  /** What the nearest of the parts offers them (`parts.ts`), for the button over the big ones. */
  offer: Offer | null = null;
  /** Something they are bent over (`Lens`): the view is its, and their hands. */
  lens: Lens | null = null;
  /** Where they stay put: a chair, a counter. */
  stay: Stay | null = null;
  /** A few words over the view, and when they were said (page clock, ms). */
  said: { words: string; at: number } | null = null;
  readonly parts: StreetPart[] = [];
  /** At a door, behind it, out of it again (`Game.goInside`). */
  readonly indoors = new Indoors(this);
  /** What they are told the first time (`firsts.ts`). */
  readonly firsts: Firsts;
  /** The name of the street they have just come into, and when (page clock, ms), for the sign. */
  sign: { name: string; at: number } | null = null;
  readonly scene = new Group();
  /** What waits a moment for its shaders (`warm`). */
  private readonly soon = new Group();
  private warming = true;
  private readonly figure: Figure;
  private readonly people = new Townsfolk();
  private readonly blobs = new Blobs();
  private readonly foot: Stranger = { x: 0, z: 0, heading: 0, half: 0.4, wide: 0.4 };
  private readonly me: Coming = { x: 0, z: 0, heading: 0, speed: 0, half: 0.4, wide: 0.4 };
  private glide: Glide | null;
  private readonly home: { pose: CameraPose; camera: PerspectiveCamera };
  private readonly speedWas: Speed;
  /** The city stood still since it was opened, and goes on while they are down in it. */
  private readonly woke: boolean;
  private wave = -1;
  private clock = 0;
  /** Hopping into a car: from where, and how far through it (s). */
  private hop: { x: number; y: number; z: number; t: number } | null = null;
  /** Picked up and turned round where the road ends (a long one): from where, to where, and how far through it (s). */
  private twirl: { from: Pose; to: Pose; t: number; over: boolean } | null = null;
  private bystanders: Bystander[] = [];
  /** What the camera follows eases from one thing to the next: how far it still is from it. */
  private readonly off = { x: 0, y: 0, z: 0 };
  private readonly pace: Pace | null;
  private dressed: BufferGeometry[] = [];
  private readonly paint = manyPainted();
  /** (A lorry is in the way long before its middle is.) */
  private readonly lorry = manyPainted({ half: 4, wide: 1.2 });
  private actAt = 0;
  private signFor = '';
  private wasOn: string | null = null;
  private onIt = 0;
  private lookedFor = 0;
  /** When they last took a picture (page clock, ms): the view blinks. */
  flash = -Infinity;
  readonly sounds: StreetSound;
  private readonly puffs = new Puffs();
  private readonly lawn: Lawn;
  private readonly stones = new Stonework();
  private under: Under = 'stone';
  private dust = 0;

  constructor(
    readonly game: Game,
    at: { x: number; z: number; car?: number; facing?: number },
  ) {
    const r = game.renderer;
    const c = r.controller;
    const world = game.world;
    this.firsts = new Firsts(toldTo(game));
    this.home = { pose: { ...c.goal }, camera: c.camera.clone() };
    this.speedWas = game.speed;
    const phone = game.settings.quality === 'phone';
    const { look, shirt } = myself(game.mates.line?.color);
    this.self = {
      ...{ x: at.x, y: 0, z: at.z, heading: 0, speed: 0, doing: 'stand', car: null, street: null },
      ...{ look, colours: { cap: accentOf(look, shirt), shirt } },
    };
    this.place = new CityPlace({
      world,
      building: (b) => r.buildings.model(b),
      civic: (v) => r.civics.model(v),
      stood: (kind, id) => stoodAs(world, r.buildings, kind, id),
      doors: DOORS,
      road: (key) => r.roads.shapeOf(key),
      props: (id) => r.streetProps.shapeOf(id),
      lamps: () => ({ at: r.streetLights.places, count: r.streetLights.count }),
      trees: () => r.trees.group.children as InstancedMesh[],
      park: () => (world.park ? (r.life.park.picture?.stood() ?? null) : null),
      movers: r.traffic.flow.movers,
    });
    this.figure = new Figure({ shirt, look });
    this.blobs.shaded(game.settings.shadows);
    this.sounds = new StreetSound(() => this.sound());
    this.lawn = new Lawn(r.weather.uniforms);
    this.soon.add(this.figure.group, this.people.group, this.puffs.mesh);
    this.soon.add(this.lawn.mesh, this.lawn.blooms, ...this.stones.meshes);
    this.soon.add(this.blobs.mesh);
    this.soon.visible = false;
    this.scene.add(this.soon);
    this.scene.name = 'street';
    r.scene.add(this.scene);
    r.pedestrians.group.visible = false;
    r.setStreet({
      ...{ slice: 3, haze: 0.5, shadows: phone ? SHADE.phone : SHADE.else },
      lamps: (l) => this.car?.light(l, this.braking, r.calm.soft),
    });

    this.pace = phone
      ? new Pace(Math.max(0, lastGear - 1), streetFps(GEARS[0]!, game.settings) <= 30 ? THIRTY : 0)
      : null;
    this.shift();

    const car = at.car === undefined ? undefined : r.traffic.car(at.car);
    if (car) this.place.look(car.x, car.z);
    else {
      const lamps = this.place.city.lamps();
      const { x, z, facing } = at;
      const l =
        facing === undefined
          ? landing(world, x, z, c.goal.yaw, lamps)
          : { x, z, y: world.ground.h(x, z), heading: facing };
      this.place.look(l.x, l.z);
      if (!this.walker.put(this.place, l.x, l.z, l.y + 3, l.heading)) Object.assign(this.walker, l);
      this.place.look(this.walker.x, this.walker.z);
    }
    r.traffic.flow.strangers.push(this.foot);
    this.view.set(this.walker, false);
    if (car) this.take(car, false);
    this.glide = new Glide(c.camera, game.lessMotion ? 0 : DOWN.glide, true);
    // (Nobody would move, down in a city that opened standing still. One stopped by hand stays so.)
    this.woke = game.openedStill && !game.net;
    if ((game.speed > 1 && !game.net) || this.woke) game.setSpeed(1);
    this.record();
    c.eye = this.eye;
    for (const make of [doorPart, ...PARTS]) this.parts.push(make(this));

    // (The car they are in was on the road already.)
    this.scene.visible = !!this.car;
    const [any] = r.traffic.group.children as Drawn[];
    const cars = any ? [wearing(any, this.paint), wearing(any, this.lorry)] : [];
    const ready = () => this.appear();
    void warm(r, this.shade, [this.scene, ...cars]).then(ready, ready);
  }

  /** Is the player's hand on it (not while the camera is on its way)? */
  get live(): boolean {
    return this.phase === 'on' && !this.indoors.busy;
  }

  /** How fine and how often the picture is drawn, on a phone (`GEARS`). */
  get gear(): number | null {
    return this.pace?.gear ?? null;
  }

  /** The most frames a second worth drawing here (0: all the screen offers). */
  get fps(): number {
    return streetFps(this.pace, this.game.settings);
  }

  /** The browser's Back, Escape and the button that is always there: up to the city. */
  leave(): void {
    if (this.phase === 'up') return;
    // (Bent over something, they get up first.)
    if (this.lens && this.phase === 'on') return this.lens.leave();
    this.alight();
    this.phase = 'up';
    this.controls.release();
    const c = this.game.renderer.controller;
    this.glide = new Glide(c.camera, this.game.lessMotion ? 0 : DOWN.up, false);
    this.on('up');
    this.game.drawNow();
  }

  /** A frame of the player's own doings, before the city is drawn. */
  frame(dt: number): void {
    if (this.phase === 'up') return;
    // (They are in a room, or on a coaster: all of it waits as they left it, and the others are told.)
    if (this.indoors.phase === 'in' || this.game.seat) {
      this.alight();
      if (this.game.seat) this.figure.group.visible = false;
      endCloseBy();
      for (const p of this.parts) p.indoors?.(dt);
      return this.record();
    }
    this.clock += dt;
    const { controls, walker, place } = this;
    if (this.indoors.away || this.lens) controls.wait();
    else if (this.phase === 'on') {
      if (controls.took('up')) return this.leave();
      if (controls.took('wave')) this.greet();
      if (controls.took('act')) this.doAct();
      if (controls.took('enter') && !this.hop && this.live) this.offer?.go();
      if (controls.took('horn')) {
        if (this.car) this.honk();
        else this.guest?.toot();
      }
      if (this.guest && controls.took('jump')) this.guest.toot();
      if (controls.took('photo')) void this.snap();
      const look = controls.takeLook(dt, !!this.car || !!this.guest);
      // (The view's right is a heading that grows.)
      this.view.turn(look.x, look.y);
    } else controls.wait();
    if (this.wave >= 0 && (this.wave += dt) > WAVE) this.wave = -1;

    if (this.guest) this.ridden(this.guest, dt);
    else if (this.hop) this.hopping(this.car!, dt);
    else if (this.car && this.twirl) this.twirling(this.car, dt);
    else if (this.car) {
      const b = this.car.body;
      place.look(b.x, b.z);
      const { roads } = this.game.renderer;
      this.readRoad(b, dt);
      const ask = this.live ? controls.drive() : REST;
      this.braking = ask.brake > 0 && b.v > 0.5;
      b.step(place, ask, dt, (x, z) => roads.onRoad(x, z, 0.4));
      this.sounds.motor(b.v, pull(b, ask.go), this.car.model);
      const quick = Math.abs(b.v);
      if (b.rough && quick > 3 && (this.dust += dt * quick) > 1.6) {
        this.dust = 0;
        const c = Math.cos(b.heading) * b.size.axle;
        const s = Math.sin(b.heading) * b.size.axle;
        this.puffs.throw(b.x - c, b.y, b.z - s, b.heading, 1 + quick * 0.12, this.litter(), 3);
      }
      if (b.bumped) this.on('bump', b.bumped);
      this.car.stranger.stuck = ask.go > 0.3 && b.held > AFTER_YOU;
      if (b.ends) this.turnBack(b);
      if (b.lost) this.hopBack(this.car);
    } else if (this.stay && !this.indoors.away) this.staying(this.stay, dt);
    else {
      place.look(walker.x, walker.z);
      const was = walker.gone;
      const flying = !walker.grounded;
      const led = this.indoors.frame(dt);
      const { yaw: ahead } = this.view;
      const yaw = led ? ahead : (this.indoors.carry?.yaw(ahead) ?? ahead);
      const ask =
        this.live && !led && !this.lens ? controls.steps(yaw) : { x: 0, z: 0, jump: false, side: 0 };
      const out = led ? null : place.outOf(walker);
      if (out && walker.put(place, out.x, out.z, out.y + 0.3))
        this.say('Out of the way, something new stands here!');
      if (!led) walker.step(place, ask, dt);
      if (this.wave >= 0 && walker.speed > 1) this.wave = -1;
      if (!flying && !walker.grounded && walker.vy > 0) this.on('jump');
      if (walker.landed > 1) this.on('land', walker.landed);
      if (Math.floor(was / STEP) !== Math.floor(walker.gone / STEP)) {
        this.under = this.underfoot();
        this.on('step', walker.speed);
        if (walker.speed > 3.6 && this.under !== 'stone' && this.under !== 'wood')
          this.puffs.throw(walker.x, walker.y, walker.z, walker.heading, 1.1, this.litter(), 2);
      }
      this.side = ask.side;
    }
    if (!this.hop && !this.guest) this.mindTheTrain(dt);
    this.lookFor(dt);
    this.record();
    for (const p of this.parts) p.frame?.(dt);
    this.tellFirsts(dt);
    this.show(dt);
  }

  /** On their chair, until they would rather go. */
  private staying(at: Stay, dt: number): void {
    this.place.look(at.x, at.z);
    const ask = this.live && !this.lens ? this.controls.steps(this.view.yaw) : null;
    if (ask && (ask.jump || Math.hypot(ask.x, ask.z) > 0.2)) this.settle(null);
    else this.walker.led(at, 0, dt);
    this.side = 0;
  }

  settle(at: Stay | null): void {
    const { stay: was, walker, place, off } = this;
    if (at ? this.car || this.guest || this.hop || this.indoors.away : !was) return;
    const { x, y, z } = walker;
    this.stay = at;
    this.wave = -1;
    if (at) {
      place.look(at.x, at.z);
      walker.led(at, 0, 0);
    } else if (was) {
      const to = was.out ?? was;
      place.look(to.x, to.z);
      walker.put(place, to.x, to.z, Math.max(was.y, this.game.world.ground.h(to.x, to.z)) + 1.2);
    }
    // (The view comes after, it doesn't leap.)
    Object.assign(off, { x: off.x + x - walker.x, y: off.y + y - walker.y, z: off.z + z - walker.z });
    was?.up?.();
    this.game.drawNow();
  }

  /** (Not while they are led to a door, or the camera is still coming.) */
  private tellFirsts(dt: number): void {
    if (!this.live || this.hop || this.guest) return;
    const { walker, view, car, self } = this;
    const way = this.parts.some((p) => p.showsWay?.() ?? false);
    const seen = { walked: walker.gone, yaw: view.yaw, driving: !!car, speed: self.speed, way };
    if (this.firsts.frame(dt, seen)) this.game.drawNow();
  }

  private side = 0;
  braking = false;

  on(what: StreetEvent, how?: number, under = this.under): void {
    this.sounds.play(what, how, under);
    for (const p of this.parts) p.heard?.(what, how);
  }

  /** What they walk on: for its sound, and for what flies up. */
  private underfoot(): Under {
    const { world, renderer } = this.game;
    const { x, y, z } = this.self;
    const { roads, weather } = renderer;
    return underfoot(world, (a, b, margin) => roads.onRoad(a, b, margin), weather.look.snow, x, y, z);
  }

  /** What flies up from it: in autumn, leaves. */
  private litter(): Under | 'leaf' {
    const under = this.underfoot();
    const { season } = this.game.renderer.weather.look;
    return under === 'grass' && season[2] > 0.45 ? 'leaf' : under;
  }

  /** Jammed for good, whatever it tried: it is a toy, and is set down on its road again. */
  private hopBack(car: OwnCar): void {
    const { flow } = this.game.renderer.traffic;
    const b = car.body;
    const { world } = this.game;
    // Over what holds it, if it is a long one; it needs room for its tail as well.
    const { x, y, z, heading } = b;
    const over = b.long && leapTo(world, flow.shape, this.place, b);
    if (over) {
      this.twirl = { from: { x, y, z, heading }, to: over, t: 0, over: true };
      b.v = b.wheel = 0;
      return this.on('hop');
    }
    const to = b.long
      ? laneFor(world, flow.shape, this.place, b)
      : backOnRoad(world, flow.shape, b, flow.movers);
    // (Traffic all along it: once there is room.)
    if (!to) return;
    this.place.look(to.x, to.z);
    b.put(this.place, to.x, to.z, to.y + 1.5, to.heading);
    car.drop = 0;
    Object.assign(this.off, { x: x - b.x, y: y - b.y, z: z - b.z });
    this.on('call');
  }

  /** The road just ends, and it is too long to turn round in it: a big hand picks it up. */
  private turnBack(b: ToyCar): void {
    const { world, renderer } = this.game;
    const to = turnedRound(world, renderer.traffic.flow.shape, this.place, b);
    if (!to) return;
    const { x, y, z, heading } = b;
    this.twirl = { from: { x, y, z, heading }, to, t: 0, over: false };
    b.v = b.wheel = b.pitch = b.roll = 0;
    this.on('hop');
  }

  /** A long one is in the air just now, over or round. */
  get aloft(): boolean {
    return this.twirl !== null;
  }

  /** Up, once round, and down on the other side of the road; or over what held it. */
  private twirling(car: OwnCar, dt: number): void {
    const { from, to, over } = this.twirl!;
    const how = over ? TWIRL.over : TWIRL.round;
    const k = Math.min(1, (this.twirl!.t += dt) / (this.game.lessMotion ? 0.01 : how.for));
    const b = car.body;
    const ease = k * k * (3 - 2 * k);
    b.x = from.x + (to.x - from.x) * ease;
    b.z = from.z + (to.z - from.z) * ease;
    b.y = from.y + (to.y - from.y) * ease + Math.sin(k * Math.PI) * how.high;
    // (Its nose goes round the way it would have turned: over the middle of the road.)
    const round = wrap(to.heading - from.heading);
    b.heading = wrap(from.heading + (round > 0 && !over ? round - 2 * Math.PI : round) * ease);
    b.pitch = over ? Math.cos(k * Math.PI) * 0.22 : 0;
    this.sounds.motor(0, 0, car.model);
    if (k < 1) return;
    this.twirl = null;
    const { x, y, z } = b;
    this.place.look(to.x, to.z);
    b.put(this.place, to.x, to.z, to.y + 1, to.heading);
    Object.assign(this.off, { x: x - b.x, y: y - b.y, z: z - b.z });
    car.drop = TWIRL.lands;
    this.on('land', 4);
  }

  /** Off the railway, on foot or car and all, as a train comes by (`trains.ts`). */
  private mindTheTrain(dt: number): void {
    const { walker, place, game } = this;
    const body = this.car?.body;
    if (body && !body.steers) return;
    const who = body ?? walker;
    const half = body ? body.size.half : WALK.r;
    const to = offTheTrack(game.world, game.renderer.railVehicles.fronts, who, half);
    if (!to) {
      this.aside = false;
      return;
    }
    const [dx, dz] = [to.x - who.x, to.z - who.z];
    const far = Math.hypot(dx, dz);
    const go = Math.min(far, 9 * dt) / (far || 1);
    const r = body ? body.size.wide : WALK.r;
    this.around.gather(place, who.x, who.z, r + 1, who.y + 0.5, who.y + 1.4);
    slide(this.around, who, dx * go, dz * go, r, this.moved);
    who.x = this.moved.x;
    who.z = this.moved.z;
    if (!body && walker.grounded && !this.aside) {
      walker.vy = 3;
      walker.grounded = false;
    }
    if (!this.aside) {
      this.aside = true;
      this.on('jump');
      this.say('Mind the train!');
    }
  }
  private aside = false;
  private readonly around = new Around();
  private readonly moved: Moved = { x: 0, z: 0, nx: 0, nz: 0, hit: false };

  /** The road under the wheels, and where it goes on: how fast it may be taken, and the lane ahead. */
  private readRoad(b: ToyCar, dt: number): void {
    const { world, renderer } = this.game;
    const hit = roadAt(world, b, 14);
    const type = hit && ROAD_TYPES[world.netState.segments.get(hit.seg)!.type];
    // A little more than the traffic does on the wide ones: 60 km/h is what a boulevard's cars drive at.
    const quick = type && hit.d < type.width / 2 + 1 && type.lanes > 0 ? type.speed : 0;
    b.top = quick > 60 ? 38 : quick >= 60 ? 30 : DRIVE.top;
    const { flow } = renderer.traffic;
    lead(world, flow.shape, b, flow.movers, TICKS * this.game.speed, dt);
  }

  /** `CameraController.eye`: the camera's turn, after the player has moved and before the city is drawn. */
  private readonly eye = { place: (dt: number, c: CameraController) => this.aim(dt, c) };

  private aim(dt: number, c: CameraController): void {
    const { self, view, off } = this;
    const fade = Math.exp(-dt / 0.16);
    off.x *= fade;
    off.y *= fade;
    off.z *= fade;
    const car = this.car ?? this.lift?.car;
    const who = this.indoors.eyes ?? {
      x: self.x + off.x,
      y: self.y + off.y,
      z: self.z + off.z,
      heading: self.heading,
      speed: self.speed,
    };
    view.tall = c.camera.aspect < 1;
    if (this.phase !== 'up') view.follow(this.place.still, who, dt, car ? 0 : this.side, this.place.roof);
    const cam = c.camera;
    const { aspect } = cam;
    cam.near = 0.2;
    cam.far = 14000;
    if (this.phase === 'up') {
      cam.position.copy(this.home.camera.position);
      cam.quaternion.copy(this.home.camera.quaternion);
      cam.fov = this.home.camera.fov;
    } else {
      const fast = car && !this.game.lessMotion ? Math.max(0, Math.abs(self.speed) - 9) * 0.55 : 0;
      cam.fov = (aspect > 1 ? 54 : 70) + fast;
      cam.position.set(view.x, view.y, view.z);
      const p = Math.cos(view.tip);
      cam.lookAt(
        view.x + Math.cos(view.look) * p,
        view.y + Math.sin(view.tip),
        view.z + Math.sin(view.look) * p,
      );
      this.lens?.aim(cam, dt);
    }
    const there = this.glide?.place(cam, dt) ?? true;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    const clear = car ? car.body.size.half + 0.3 : 0.5;
    const lamps = this.game.renderer.vehicleLights;
    if (this.phase === 'on') {
      lookPast(who.x, who.y, who.z, clear, !car && !this.lens);
      lamps.past = { eye: { x: cam.position.x, z: cam.position.z }, x: who.x, y: who.y, z: who.z, clear };
    } else {
      lookPastNobody();
      lamps.past = null;
    }
    c.target.set(self.x, self.y + 1.4, self.z);
    for (const pose of [c.goal, c.current])
      Object.assign(pose, { x: self.x, z: self.z, distance: 14, yaw: -view.yaw - Math.PI / 2, tilt: 0 });
    // From inside a doorway the camera is all but in their hat: they aren't drawn then.
    this.figure.group.visible = !this.lens && (!!car || view.distance > 0.85 || this.phase !== 'on');
    if (!there) return;
    this.glide = null;
    if (this.phase === 'down') {
      this.phase = 'on';
      this.appear();
      this.on('down');
      this.game.drawNow();
    } else if (this.phase === 'up') this.game.streetOver();
  }

  /** Hop into a car: one of the city's, whose driver gets out and waves, or their own. */
  private take(car: Car, hop = true): void {
    const r = this.game.renderer;
    const mine = new OwnCar(car.model, `#${car.color.getHexString()}`);
    const v = car.v * TICKS;
    r.traffic.flow.remove(car);
    mine.body.put(this.place, car.x, car.z, car.y + 2, car.heading, Math.min(v, 6));
    this.scene.add(mine.group);
    const side = mine.beside(-1);
    this.bystanders.push({
      ...{ x: side.x, z: side.z, y: this.place.floor(side.x, side.z, car.y + 1.5) ?? car.y },
      ...{
        heading: car.heading + Math.PI / 2,
        t: 0,
        id: car.id,
        shirt: new Color(SHIRT[car.id % SHIRT.length]!),
      },
    });
    this.board(mine, hop);
  }

  inTheWay(body: Stranger & { y: number }): () => void {
    const { strangers } = this.game.renderer.traffic.flow;
    strangers.push(body);
    this.place.parked.push(body);
    return () => {
      drop(strangers, body);
      drop(this.place.parked, body);
    };
  }

  sound(): Bus | null {
    return this.game.audio?.bus() ?? null;
  }

  setDown({ x, z, facing }: { x: number; z: number; facing: number }): void {
    const { walker, place, game } = this;
    if (this.car || this.guest) return;
    this.settle(null);
    place.look(x, z);
    if (walker.put(place, x, z, game.world.ground.h(x, z) + 0.6, facing)) this.view.set(walker, false);
  }

  say(words: string): void {
    this.said = { words, at: performance.now() };
    this.game.drawNow();
  }

  /** Beside a friend, in their car: the street is theirs to drive through, and the player's to look at. */
  along(lift: Lift): void {
    const { car } = lift;
    if (!this.live || this.hop || this.twirl || this.guest || !car) return;
    if (this.car) this.getOut();
    // (What they were at by themselves is over: they do what their friend does now.)
    for (const p of this.parts) p.called?.();
    this.settle(null);
    const { walker, view } = this;
    this.guest = lift;
    drop(this.game.renderer.traffic.flow.strangers, this.foot);
    Object.assign(view, { driving: true, carried: true });
    this.wave = -1;
    this.hop = { x: walker.x, y: walker.y, z: walker.z, t: 0 };
    this.on('hop');
    this.game.drawNow();
  }

  /** A moment in it: the car has gone on, wherever its driver took it, and they with it. */
  private ridden(lift: Lift, dt: number): void {
    const at = lift.ride(dt);
    const { car } = lift;
    if (!at || !car) return this.alight();
    const { walker, view, figure } = this;
    const { x, y, z, heading, speed } = at;
    this.place.look(x, z);
    // (Round behind the car as they get in, whichever way they came: that is where it will go.)
    if (!this.lift) view.face(heading);
    this.lift = { car, at: { x, y, z, heading, speed } };
    view.car = car.view ?? FOLLOW.car;
    view.half = car.body.size.half;
    // (It pulls as long as it goes: nobody says what the pedal does.)
    this.sounds.motor(speed, Math.min(1, Math.abs(speed) / 9), car.model);
    if (this.hop) {
      this.hopping(this.lift.at, dt);
      if (this.hop) return;
    }
    Object.assign(walker, { x, y, z, heading, vx: 0, vz: 0, vy: 0, grounded: true });
    car.hold(lift.seat, figure, this.wave, this.game.lessMotion ? 0 : this.clock);
  }

  /**
   * Out of it again, by themselves or because there is no riding on: on to the pavement on the kerb's side, a step behind
   * whoever drove, however fast it goes (a cartoon hop: nobody is hurt).
   */
  alight(): void {
    const { guest, lift, walker, place, figure } = this;
    if (!guest) return;
    this.guest = this.lift = null;
    guest.over();
    lift?.car.letGo(figure);
    this.scene.add(figure.group);
    if (lift && !this.hop) {
      const { x, y, z, heading } = lift.at;
      const { wide } = lift.car.body.size;
      const [c, s] = [Math.cos(heading), Math.sin(heading)];
      const back = 1 + guest.seat * 0.8;
      for (const side of [-1, 1]) {
        const out = (wide + 0.6) * side;
        const [px, pz] = [x - c * back + s * out, z - s * back - c * out];
        if (walker.put(place, px, pz, y + 1, heading) && Math.hypot(walker.x - px, walker.z - pz) < 1.2)
          break;
      }
      this.ease(x, y, z);
    } else walker.put(place, walker.x, walker.z, walker.y + 0.3, walker.heading);
    this.hop = null;
    this.sounds.motor(null, 0);
    this.game.renderer.traffic.flow.strangers.push(this.foot);
    Object.assign(this.view, { driving: false, carried: false });
    this.on('door');
    this.game.drawNow();
  }

  board(car: OwnCar, hop = true): void {
    this.alight();
    if (this.hop || this.twirl) return;
    this.settle(null);
    // (Out of one and into the next.)
    if (this.car) this.getOut();
    if (!car.group.parent) this.scene.add(car.group);
    const { walker, game } = this;
    this.car = car;
    const i = this.left.indexOf(car);
    if (i >= 0) this.left.splice(i, 1);
    const { strangers } = game.renderer.traffic.flow;
    drop(strangers, this.foot);
    if (!strangers.includes(car.stranger)) strangers.push(car.stranger);
    drop<Stranger>(this.place.parked, car.stranger);
    this.view.driving = true;
    this.view.car = car.view ?? FOLLOW.car;
    this.view.half = car.body.size.half;
    this.wave = -1;
    if (hop) {
      this.hop = { x: walker.x, y: walker.y, z: walker.z, t: 0 };
      this.on('hop');
    } else {
      car.seat(this.figure);
      this.view.set({ ...car.body, speed: 0 }, true);
    }
  }

  /** The car they drive is another from now on, there and then, and goes on as it went. */
  swap(car: OwnCar): void {
    const { car: was, place } = this;
    if (!was) return;
    const { x, y, z, heading, v } = was.body;
    car.body.put(place, x, z, y + 1, heading, v);
    this.car = car;
    this.view.car = car.view ?? FOLLOW.car;
    this.view.half = car.body.size.half;
    this.scene.add(car.group);
    const { strangers } = this.game.renderer.traffic.flow;
    drop(strangers, was.stranger);
    strangers.push(car.stranger);
    // (Still on their way in, they land in this one.)
    if (!this.hop) car.seat(this.figure);
    car.show(0, this.game.lessMotion);
    was.dispose();
  }

  private hopping(into: OwnCar | Followed, dt: number): void {
    const h = this.hop!;
    const mine = into instanceof OwnCar ? into : null;
    h.t += dt;
    const k = Math.min(1, h.t / (this.game.lessMotion ? 0.01 : HOP));
    const { walker } = this;
    const b = into instanceof OwnCar ? into.body : into;
    walker.x = h.x + (b.x - h.x) * k;
    walker.z = h.z + (b.z - h.z) * k;
    walker.y = h.y + (b.y - h.y) * k + Math.sin(k * Math.PI) * 1.3;
    walker.heading = Math.atan2(b.z - h.z, b.x - h.x);
    if (k < 1) return;
    this.hop = null;
    this.off.x = 0;
    mine?.seat(this.figure);
    this.on('door');
  }

  /** Out of the car, which stays where it is; its people-sized door is on the left, or the right by a wall. */
  private getOut(): void {
    const car = this.car;
    if (!car || this.hop || this.twirl) return;
    const { walker, place, game } = this;
    const b = car.body;
    b.v = 0;
    const stranger = car.stranger;
    stranger.stuck = false;
    this.place.parked.push(Object.assign(stranger, { y: b.y }) as (typeof this.place.parked)[number]);
    // Out on the kerb's side if there is room, away from the traffic.
    for (const side of car.door < 0 ? ([-1, 1] as const) : ([1, -1] as const)) {
      const at = car.beside(side);
      if (
        walker.put(place, at.x, at.z, Math.max(b.y + 1, (at.y ?? 0) + 0.5), b.heading) &&
        Math.hypot(walker.x - at.x, walker.z - at.z) < 1.2
      )
        break;
    }
    this.scene.add(this.figure.group);
    this.car = null;
    car.leave();
    this.sounds.motor(null, 0);
    this.left.push(car);
    while (this.left.length > KEPT) this.giveUp(this.left[0]!);
    game.renderer.traffic.flow.strangers.push(this.foot);
    this.ease(b.x, b.y, b.z);
    this.view.driving = false;
    this.on('door');
  }

  /** What the camera follows is suddenly elsewhere: it eases over from (x, y, z). */
  private ease(x: number, y: number, z: number): void {
    const t = this.car ? this.car.body : this.walker;
    Object.assign(this.off, { x: x - t.x, y: y - t.y, z: z - t.z });
  }

  private giveUp(car: OwnCar): void {
    const i = this.left.indexOf(car);
    if (i >= 0) this.left.splice(i, 1);
    drop<Stranger>(this.place.parked, car.stranger);
    drop(this.game.renderer.traffic.flow.strangers, car.stranger);
    car.dispose();
  }

  private doAct(): void {
    if (this.guest) return this.alight();
    if (this.hop) return;
    if (this.car) return this.getOut();
    const own = this.nearOwn(HOP_REACH);
    const car = this.nearCar(HOP_REACH);
    if (own && (!car || own.away(this.walker.x, this.walker.z) < 3)) this.board(own, true);
    else if (car) this.take(car);
    else this.call();
  }

  /** No car about: one of their own drops out of the sky on to the road beside them. */
  private call(): void {
    const { walker, game, place } = this;
    const { net, netState } = game.world;
    const shut = game.world.closedToCars();
    const road = roadAt(game.world, walker, 40, (id) => {
      const seg = netState.segments.get(id);
      return !!seg && ROAD_TYPES[seg.type].lanes > 0 && !RAILS.has(seg.type) && !shut.has(id);
    });
    const next = nextCalled(this.self.colours.cap);
    const car = new OwnCar(next.kind, next.colour);
    const { half, wide } = car.body.size;
    let at = { x: walker.x + Math.cos(this.view.yaw) * 5, z: walker.z + Math.sin(this.view.yaw) * 5 };
    let heading = this.view.yaw;
    // (A road down in a dip or up on a bank is not as high as they are.)
    let high = walker.y + 2.5;
    if (road) {
      const curve = net.curve(road.seg);
      const type = ROAD_TYPES[netState.segments.get(road.seg)!.type];
      const { flow } = game.renderer.traffic;
      // Ahead of them if the road goes that way, as near as may be, with no lamp post where it stands or pulls out.
      const t0 = curve.tangentAt(road.s);
      const ahead = Math.cos(this.view.yaw) * t0.x + Math.sin(this.view.yaw) * t0.z < 0 ? -1 : 1;
      const tries = [7, 9, 11, 14, 5, 17, -7, -10, 20, -14].map((d) => d * ahead);
      const around = new Around();
      for (const along of tries) {
        const s = Math.max(3, Math.min(curve.length - 3, road.s + along));
        const p = curve.pointAt(s);
        const t = curve.tangentAt(s);
        // Half up on the kerb on their side of the road, pointing the way that side drives: the rest get by.
        const side = (walker.x - p.x) * -t.z + (walker.z - p.z) * t.x > 0 ? 1 : -1;
        // (A long one has the lamp posts to think of, and stays in the road.)
        const off = (type.width / 2 + (half > 2.8 ? -wide - 0.3 : 0.35)) * side;
        at = { x: p.x - t.z * off, z: p.z + t.x * off };
        const way = netState.segments.get(road.seg)!.oneway || side;
        heading = Math.atan2(t.z * way, t.x * way);
        const nose = half + 0.4;
        const front = { x: at.x + Math.cos(heading) * nose, z: at.z + Math.sin(heading) * nose };
        const y = game.world.roadHeight(road.seg, s, at.x, at.z);
        high = y + 1.5;
        if (flow.movers.some((m) => Math.hypot(m.x - at.x, m.z - at.z) < half + 5)) continue;
        around.gather(place, front.x, front.z, 5, y + 0.5, y + 1.4);
        if (around.clearance(front.x, front.z, 5) > wide + 0.18) break;
      }
    }
    place.look(at.x, at.z);
    car.body.put(place, at.x, at.z, high, heading);
    car.drop = 0;
    car.settle(place);
    car.show(0, true);
    this.scene.add(car.group);
    this.left.push(car);
    while (this.left.length > KEPT) this.giveUp(this.left[0]!);
    this.place.parked.push(
      Object.assign(car.stranger, { y: car.body.y }) as (typeof this.place.parked)[number],
    );
    game.renderer.traffic.flow.strangers.push(car.stranger);
    this.on('call');
    // Into view, and beside the player, not behind their own head.
    const beside = game.renderer.controller.camera.aspect > 1 ? 0.28 : 0.15;
    const bearing = Math.atan2(at.z - walker.z, at.x - walker.x);
    const off = wrap(bearing - this.view.yaw);
    if (off < 0.1 || off > beside + 0.15) this.view.face(bearing - beside);
  }

  private nearOwn(reach: number): OwnCar | null {
    const { x, y, z } = this.walker;
    let best: OwnCar | null = null;
    let d = reach;
    for (const c of this.left) {
      if (Math.abs(c.body.y - y) > FLOOR) continue;
      const a = c.away(x, z);
      if (a < d) [best, d] = [c, a];
    }
    return best;
  }

  private nearCar(reach: number): Car | null {
    const { x, y, z } = this.walker;
    let best: Car | null = null;
    let d = reach;
    for (const c of this.game.renderer.traffic.cars) {
      if (c.gone || c.leaving || c.size < 0.9 || Math.abs(c.y - y) > 2.5) continue;
      const a = Math.max(0, Math.hypot(c.x - x, c.z - z) - 1.5);
      if (a < d) [best, d] = [c, a];
    }
    return best;
  }

  /**
   * A tap or a click on the view, as shares of it: a car near enough is hopped into, somebody on the pavement waved to.
   * False: there was nothing there.
   */
  tap(nx: number, ny: number, w: number, h: number): boolean {
    if (!this.live || this.car || this.guest) return false;
    const cam = this.game.renderer.camera;
    const { x, z } = this.walker;
    const hit = <T extends { x: number; y: number; z: number }>(
      list: Iterable<T>,
      up: number,
      px: number,
    ) => {
      let best: T | null = null;
      let d = px;
      for (const o of list) {
        if (Math.hypot(o.x - x, o.z - z) > 32) continue;
        AT.set(o.x, o.y + up, o.z).project(cam);
        if (AT.z > 1) continue;
        const off = Math.hypot(((AT.x + 1) / 2 - nx) * w, ((1 - AT.y) / 2 - ny) * h);
        if (off < d) [best, d] = [o, off];
      }
      return best;
    };
    const { traffic, pedestrians } = this.game.renderer;
    const mine = hit(this.left.map((c) => c.body) as { x: number; y: number; z: number }[], 0.9, 60);
    const car = hit(traffic.cars, 0.9, 55);
    const own = mine && this.left.find((c) => (c.body as unknown) === mine);
    if (own && own.away(x, z) < HOP_REACH) this.board(own, true);
    else if (car && Math.hypot(car.x - x, car.z - z) < HOP_REACH + 2) this.take(car);
    else if (hit(pedestrians.walkers, 1, 45)) this.greet();
    else return false;
    return true;
  }

  /** The finger on the camera button: settled once it is up, null when none is on it. */
  private pressed: { up: Promise<void>; lift: () => void } | null = null;

  shutter(on: boolean): void {
    this.pressed?.lift();
    this.pressed = null;
    if (!on) return;
    let lift = () => {};
    const up = new Promise<void>((done) => (lift = done));
    this.pressed = { up, lift };
  }

  /**
   * A picture of what they see, without a button in it, handed over as the game's photos are. Taken as the finger
   * comes down, and handed over once it is up: an iPhone opens its share sheet for a finger lifted, and for one still
   * on the glass it opens nothing, so the photo came as a file to download instead.
   */
  private async snap(): Promise<void> {
    const { game } = this;
    const { up } = this.pressed ?? {};
    this.on('photo');
    this.flash = performance.now();
    game.drawNow();
    // (Twice as fine as a phone shows it, within what a school laptop makes in a moment.)
    const shot = game.renderer.capture(1);
    const blob = await shot.blob;
    if (!blob) return;
    if (up) {
      await up;
      // (The phone counts the lifting itself just after it has told the page of it.)
      await new Promise((r) => setTimeout(r, SHUTTER_MS));
    }
    const { cityName } = game.world.stats;
    const where = this.self.street ? `-${this.self.street.replace(/[^a-z0-9]+/gi, '_')}` : '';
    await shareOrDownload(blob, fileName(cityName, `street${where}.png`), `Down in ${cityName}`);
  }

  enter(b: NearBuilding, door: number): void {
    this.settle(null);
    this.indoors.enter(b, door);
  }

  shut(b: NearBuilding): string | null {
    const no = noEntry(this.game, doorOf(b));
    return no ?? this.parts.reduce<string | null>((why, p) => why ?? p.shut?.(b) ?? null, null);
  }

  lamplight(on: number): void {
    // (In a car, their own or a friend's, it is the car's lamp that is on them.)
    if (!this.car && !this.guest) this.figure.glow(on);
  }

  nameOf(b: NearBuilding): string {
    return placeName(this.game, b.kind, b.id);
  }

  /** The design it wears (`C011-2`, `firestation`), if it wears one: whose room is behind its door. */
  designOf(b: NearBuilding): string | null {
    const { world, renderer } = this.game;
    return stoodAs(world, renderer.buildings, b.kind, b.id)?.design ?? null;
  }

  /** They are back from indoors: the picture that rested meanwhile is made anew, which is not the phone's fault. */
  rested(): void {
    this.game.renderer.rest(false);
    this.pace?.again();
    Object.assign(this.off, { x: 0, y: 0, z: 0 });
  }

  /** They are off a ride, which has gears of its own: the picture is the street's again. */
  offRide(): void {
    this.pace?.again();
    this.shift();
  }

  private greet(): void {
    if (this.car || !this.walker.grounded || this.hop) return;
    this.wave = 0;
    this.guest?.wave();
    const n = this.people.greet(this.walker.x, this.walker.z);
    this.on('wave', n);
  }

  private honk(): void {
    const b = this.car!.body;
    this.car!.honk();
    this.on('horn');
    // Somebody near answers.
    const near = this.game.renderer.traffic.cars.filter((c) => Math.hypot(c.x - b.x, c.z - b.z) < 45);
    if (near.length) this.on('answer', near[near.length >> 1]!.id);
  }

  /** What the big button would do, and which street this is: a few times a second. */
  private lookFor(dt: number): void {
    this.lookedFor -= dt;
    if (this.lookedFor > 0) return;
    this.lookedFor = 0.15;
    const was = this.act;
    if (this.guest) this.act = 'out';
    else if (this.car) this.act = Math.abs(this.car.body.v) < 9 && this.car.lands(this.place) ? 'out' : null;
    else if (this.stay) this.act = null;
    else if (this.nearOwn(HOP_REACH) ?? this.nearCar(HOP_IN)) {
      this.act = 'in';
      this.actAt = this.clock;
    } else if (this.clock - this.actAt > 0.7) this.act = this.parts.some((p) => p.noCar?.()) ? null : 'call';
    const from = (p: StreetPart) => (this.guest ? p.aboard?.() : p.offer?.()) ?? [];
    const best = this.parts.flatMap(from).sort((a, b) => a.away - b.away)[0] ?? null;
    if (best?.label !== this.offer?.label || best?.note !== this.offer?.note) this.game.drawNow();
    this.offer = best;
    const name = streetAt(this.game.world, this.self);
    this.self.street = name;
    // (Over a junction the names come and go: a new one counts once they have been on it for a moment.)
    this.onIt = name === this.wasOn ? this.onIt + 0.15 : 0;
    this.wasOn = name;
    if (name && name !== this.signFor && (this.onIt > 0.8 || !this.signFor)) {
      this.signFor = name;
      this.sign = { name, at: performance.now() };
      this.game.drawNow();
    }
    if (this.act !== was) this.game.drawNow();
  }

  /** Their one plain record, written here and nowhere else. */
  private record(): void {
    const { self, walker, car, hop, lift } = this;
    const at = car && !hop ? car.body : lift && !hop ? lift.at : walker;
    self.x = at.x;
    self.y = at.y;
    self.z = at.z;
    self.heading = at.heading;
    self.speed = car ? car.body.v : (lift?.at.speed ?? walker.speed);
    self.car = car ? { model: car.model, colour: car.colour } : null;
    self.doing = car
      ? 'drive'
      : this.guest || this.indoors.phase === 'in'
        ? 'inside'
        : this.stay?.sits
          ? 'sit'
          : !walker.grounded
            ? 'jump'
            : this.wave >= 0
              ? 'wave'
              : self.speed < 0.3
                ? 'stand'
                : self.speed < 3.2
                  ? 'walk'
                  : 'run';
    Object.assign(this.foot, { x: walker.x, y: walker.y, z: walker.z, heading: walker.heading });
    const size = (car ?? lift?.car)?.body.size ?? FOOT;
    Object.assign(this.me, {
      ...{ x: self.x, z: self.z, heading: self.heading, speed: self.speed },
      ...size,
    });
  }

  /** Something else on, out of the wardrobe: seen at once. */
  private change(): void {
    const { self, game, car } = this;
    const { look, shirt } = myself(game.mates.line?.color);
    Object.assign(self, { look, colours: { cap: accentOf(look, shirt), shirt } });
    this.figure.wear(look, shirt);
    if (car && !this.hop) car.seat(this.figure);
  }

  /** Everything of theirs is drawn where it is now. */
  private show(dt: number): void {
    const { game, walker, car, people, blobs } = this;
    const still = game.lessMotion;
    if (myLook() !== this.self.look) this.change();
    blobs.begin();
    const near = this.self;
    this.puffs.update(dt);
    const { roads, weather } = game.renderer;
    this.lawn.update(this.place, near.x, near.z, weather.look, (x, z) => roads.onRoad(x, z, 0.3));
    this.stones.update(this.place);
    const { walkers } = game.renderer.pedestrians;
    // (Over a counter one looks from elsewhere: whoever stands before the view behind them isn't in the way of that.)
    const cam = this.lens ? null : this.view;
    people.few = !!this.pace;
    people.update(walkers, closeBy.list, near, this.me, dt, this.clock, blobs, cam);
    // (Handed over by the park's and the zoo's crowds from here on.)
    nextCloseBy(near.x, near.z, !!this.pace);
    if (people.hopped) {
      this.on('hopped', people.hopped);
      people.hopped = 0;
    }
    for (const b of this.bystanders) {
      b.t += dt;
      const size = Math.min(1, b.t / 0.15, Math.max(0, (6 - b.t) / 0.4));
      const lift = b.t < 0.3 ? Math.sin((b.t / 0.3) * Math.PI) * 0.4 : 0;
      const heading = b.t < 3.4 ? Math.atan2(near.z - b.z, near.x - b.x) : b.heading;
      const wave = b.t > 0.4 && b.t < 3.4 ? (b.t - 0.4) % WAVE : -1;
      people.put(b.x, b.y, b.z, heading, size, lift, b.shirt, b.id, {
        ...{ gone: 0, speed: 0, air: lift > 0.05, wave, time: b.t },
      });
      blobs.add(b.x, b.y, b.z, 0, 0.34 * size, 0.36 * size);
    }
    this.bystanders = this.bystanders.filter((b) => b.t < 6);
    people.end();
    for (const c of car ? [car, ...this.left] : this.left) {
      c.show(dt, still);
      const b = c.body;
      for (const p of b.stands)
        blobs.add(p.x, p.y, p.z, p.heading, b.size.half * 1.08, b.size.wide * 1.22, p.pitch, 0, b.roll);
    }
    if ((!car && !this.guest) || this.hop) {
      const deep = game.renderer.home.deep(walker.x, walker.y, walker.z);
      this.figure.set(walker.x, walker.y - deep, walker.z, walker.heading, {
        gone: walker.gone,
        speed: this.hop ? 0 : walker.speed,
        air: !walker.grounded || !!this.hop,
        sit: this.indoors.slides || !!this.stay?.sits,
        wave: this.wave,
        time: this.clock,
        still,
      });
      const floor = this.place.floor(walker.x, walker.z, walker.y + 0.2) ?? walker.y;
      blobs.add(walker.x, floor, walker.z, walker.heading, 0.36, 0.38, 0, walker.y - floor);
    }
    for (const m of game.renderer.traffic.flow.movers) {
      if (Math.abs(m.x - near.x) > 60 || Math.abs(m.z - near.z) > 60) continue;
      blobs.add(m.x, m.y + 0.2, m.z, m.heading, m.half * 1.1, m.half > 3 ? 1.6 : 1.12, m.pitch);
    }
    blobs.end();
    // One left far behind has been driven home; sooner where it stands in everybody's way.
    for (const c of [...this.left]) {
      const away = c.away(near.x, near.z);
      const next = !!car && !this.hop;
      c.alone = (next || away > ALONE.far) && this.inLane(c) ? c.alone + dt : 0;
      if (away <= 140 && c.alone <= (next ? ALONE.next : ALONE.after)) continue;
      if (away < 60) this.puffs.throw(c.body.x, c.body.y, c.body.z, c.body.heading, 1.5, 'stone', 5);
      this.giveUp(c);
    }
  }

  /** Does a car they left stand where others drive (and not up on the kerb)? */
  private inLane(c: OwnCar): boolean {
    const { net, netState } = this.game.world;
    const hit = net.nearestSegment(c.body, 24);
    // (Its width is what is driven on, the pavements beside it.)
    return !!hit && hit.d < ROAD_TYPES[netState.segments.get(hit.seg)!.type].width / 2 - 0.2;
  }

  /** The screen offers a frame, drawn or not. */
  offered(now: number): void {
    this.pace?.offered(now);
  }

  /** A frame took so long: the picture is made to fit (`Pace`). */
  timed(gap: number, work: number): void {
    if (this.phase !== 'on' || this.indoors.phase === 'in' || this.game.seat) return;
    if (!this.pace?.note(gap, work)) return;
    lastGear = this.pace.gear;
    this.shift();
  }

  /** Does the sun throw shadows down here? Whatever the city does, on a phone in all but the slowest gear. */
  private get shade(): boolean {
    return !!this.pace?.now.shade || this.game.settings.shadows;
  }

  /** The picture as fine as the gear a phone is in: sharpness, and shadows (soft patches in their place). */
  private shift(): void {
    if (!this.pace) return;
    const { renderer, settings } = this.game;
    renderer.sharpness(this.pace.now.sharp);
    renderer.setShadows(this.warming ? settings.shadows : this.shade);
    this.blobs.shaded(this.shade);
  }

  /** The shadows, and what is only there for somebody in the street: once it can be drawn, or as they set foot in it. */
  private appear(): void {
    if (!this.warming) return;
    this.warming = false;
    this.soon.visible = this.scene.visible = true;
    const dress = {} as Record<CarModel, BufferGeometry>;
    for (const m of ['sedan', 'hatch', 'van', 'truck'] as const) this.dressed.push((dress[m] = wholeCar(m)));
    const near = this.pace ? CARS_NEAR : undefined;
    const own = { truck: this.lorry };
    this.game.renderer.traffic.dress({ shapes: dress, paint: this.paint, own, near });
    this.shift();
  }

  /** The whole of it is put away, and the map's camera is where it was. */
  dispose(): void {
    const { game, home } = this;
    const r = game.renderer;
    const c = r.controller;
    if (!this.warming) keepWarm(r);
    this.warming = false;
    this.lift?.car.letGo(this.figure);
    for (const p of this.parts) p.dispose?.();
    c.eye = null;
    r.setStreet(null);
    if (this.pace) r.setShadows(game.settings.shadows);
    Object.assign(c.goal, home.pose);
    Object.assign(c.current, home.pose);
    r.scene.remove(this.scene);
    r.pedestrians.group.visible = true;
    r.traffic.dress(null);
    for (const g of this.dressed) g.dispose();
    this.paint.dispose();
    this.lorry.dispose();
    r.traffic.flow.strangers.length = 0;
    for (const o of [this.car, ...this.left]) o?.dispose();
    forgetCars();
    lookPastNobody();
    r.vehicleLights.past = null;
    this.figure.dispose();
    this.people.dispose();
    this.puffs.dispose();
    endCloseBy();
    this.lawn.dispose();
    this.stones.dispose();
    this.sounds.dispose();
    this.blobs.dispose();
    this.place.clear();
    if ((this.speedWas > 1 || this.woke) && game.speed === 1 && !game.net) game.setSpeed(this.speedWas);
    game.openedStill ||= this.woke && game.speed === 0;
  }
}

export type StreetEvent =
  | 'down'
  | 'up'
  | 'step'
  | 'jump'
  | 'land'
  | 'hop'
  | 'hopped'
  | 'door'
  | 'knock'
  | 'bump'
  | 'horn'
  | 'answer'
  | 'wave'
  | 'call'
  | 'photo';

const AT = new Vector3();
const REST = { go: 0, brake: 0, steer: 0 };
const FOOT = { half: 0.4, wide: 0.4 };
const STEP = 0.8;
/** Ticks of the city's clock to a second at 1x: vehicles' speeds are by the tick. */
const TICKS = 8;
const RAILS = new Set(['rail', 'mainline']);
const SHIRT = ['#e07b39', '#4f9a6a', '#8e5bb5', '#3f6fb5', '#c94c4c', '#e8c547'];
const drop = <T>(list: T[], one: T) => {
  const i = list.indexOf(one);
  if (i >= 0) list.splice(i, 1);
};
