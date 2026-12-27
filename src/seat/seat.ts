import { Group, Light, Matrix4, Mesh, PerspectiveCamera, Vector3, Vector4, type Scene } from 'three';
import { SeatSounds } from '../audio/seatSounds';
import { fileName, shareOrDownload } from '../client/shareFile';
import { myColour } from '../client/profile';
import type { Game } from '../game';
import { myLook } from '../look/look';
import { Person } from '../look/person';
import { SKINS } from '../look/wardrobe';
import { bare } from './rides/floor';
import type { CameraController } from '../render/camera';
import { byLamps, flashed } from '../render/parkTrain';
import { STAND_IN } from '../sim/ahead';
import { frameOf, type ParkThing } from '../sim/park/plan';
import type { Speed } from '../sim/time';
import { beside, stationsOf } from './stations';
import { Glide } from '../street/glide';
import { SETS_OUT } from './arrive';
import { dressing, type Sitter } from './crew';
import { eyesFor, turnHead } from './eyes';
import { RideGears } from './gears';
import { Hands } from './hands';
import { riddenOf } from './kinds';
import { asFile, printed, takePicture } from './photo';
import { chipReady, Paints } from './paints';
import { oneForAll, roundOf } from './ridable';
import type { Ridden, Sat } from './ridden';
import { seated } from './sit';
import { Together, WAITS } from './together';
import { making } from './rides/machine';
import { DROPS } from './turns';
import { stand, townFrom } from './town';

/** Seconds: from the map into the seat, sitting there before it goes, and back out. */
const TIMES = { in: 1.7, sit: 1.5, out: 1.3 };
/** Their page runs a little quicker or slower until it is where the others' trains are; further off (s), it is there at once. */
const CATCH = { far: 2.5, over: 1.2, slower: -0.15, quicker: 0.3 };
/** How long a word about a friend stands (ms). */
export const SAYS = 2600;
/** How far they may turn their head: to the sides and behind, up and down (radians). */
const NECK = { yaw: 2.5, up: 0.9, down: 0.8 };
/** How bright the photographer's flash is (1: as the park's own lamps after dark). */
const FLASH = 0.75;
/** So long at a time what a ride has of its own is made while they get on (ms). */
const SLICE = 2.5;
/** … and so long the graphics chip is waited for at the most (s after they pressed). */
const CHIP = 0.7;
/** So many corners at a time of that are drawn once before it matters, on a layer of their own. */
const TRIES = { corners: 18_000, layer: 9 } as const;
const TRY = new PerspectiveCamera();
const DOT = new Vector4();
/** How far shadows reach from here (m). */
const SHADE = { phone: 45, else: 170 };

export type SeatPhase = 'in' | 'sit' | 'on' | 'home' | 'out';

/** What was taken on the way down, to look at and to keep. */
export interface SeatPhoto {
  url: string;
  /** Its size (px), so that its card is as large as it will be before it has been read. */
  w: number;
  h: number;
  blob: Blob;
  /** Were their hands up? */
  brave: boolean;
  /** What is written under it. */
  line: string;
}

const LOOK = new Vector3();
const UP = new Vector3();
const SIDE = new Vector3();
const AT = new Matrix4();
const NOD = new Matrix4();

/**
 * A seat on a ride (docs/plans/theme-park.md): the player's own train or pot goes round in place of the one there, on
 * their own clock, so that it sets out the moment they sit down whatever the city is doing. With friends in it, it is the
 * ride of all of them, and its clock is the one they share (`Together`). The city's camera is theirs meanwhile, as it is
 * down in the street, and goes back to where it came from: the map, or the street. What kind of ride it is, `on` knows.
 */
export class ParkSeat implements Sat {
  phase: SeatPhase = 'in';
  /** Seconds into the round, and how fast it goes (m/s). */
  t = 0;
  speed = 0;
  /** The player wants their hands in the air. */
  handsUp = false;
  /** Where their thumb pushes (`Ridden.steers`). */
  thumb: { x: number; y: number } | null = null;
  /** Seconds they had them there, on this round. */
  brave = 0;
  photo: SeatPhoto | null = null;
  /** When the camera by the track went off (`performance.now()`). */
  flash = -Infinity;
  /** Rounds they have been on. */
  rounds = 0;
  /** Who else is in it, and when it goes. */
  readonly together: Together;
  /** The last thing there was to say of a friend: that they hopped in, or got off. */
  said: { text: string; at: number } | null = null;

  private readonly root = new Group();
  private readonly hands: Hands;
  /** Themselves as the camera by the track sees them, dressed when there is time for it. */
  private get me(): Person {
    if (this.self) return this.self;
    const { steers } = this.on;
    const me = (this.self = seated(steers ? bare(this.wears) : this.wears, this.shirt));
    // (On what they drive themselves they are seen all the time, as everybody else is.)
    if (steers) this.on.pose(me, this, false);
    else me.group.visible = false;
    this.root.add(me.group);
    return me;
  }
  private self: Person | null = null;
  private readonly wears: ReturnType<typeof myLook>;
  private readonly shirt: string;
  /** Their own legs, on a ride that shows them. */
  private legs: Person | null = null;
  private sitters: Sitter[] = [];
  /** A look over at whoever has just sat down beside them: how far round (radians), and seconds left of it. */
  private glance = { to: 0, left: 0 };
  /** What they see out of. */
  private readonly sees = eyesFor();
  /** When this page last drew a moment of the ride (page clock, ms). */
  private last = 0;
  private readonly sounds: SeatSounds;
  private glide: Glide | null = null;
  /** How fine a phone's picture may be to come on time (null on a computer). */
  readonly gears: RideGears | null;
  private readonly home: { pose: CameraController['goal']; camera: PerspectiveCamera };
  private readonly before: CameraController['eye'];
  private readonly speedWas: Speed;
  private readonly stood: string;
  /** There is only one of it (`oneForAll`). */
  private readonly one: boolean;
  private seen = -1;
  up = 0;
  private posing = false;
  clock = 0;
  /** Where they look, beside straight ahead; and is a finger on it? */
  readonly head = { yaw: 0, pitch: 0, held: false, let: 0 };

  constructor(
    readonly game: Game,
    readonly id: number,
    /** What it is, and everything about how it goes. */
    readonly on: Ridden,
  ) {
    const { world, renderer: r } = game;
    const t = world.park!.things.get(id)!;
    this.stood = where(t);
    const mine = myLook();
    const shirt = myColour(game.mates.line?.color);
    this.hands = new Hands(shirt, SKINS[mine.skin]!);
    this.wears = mine;
    this.shirt = shirt;
    this.root.add(on.carrier.group, this.hands.group);
    if (on.feet)
      making.do(() => {
        if (this.gone) return;
        this.legs = new Person(mine, shirt, 'legs');
        this.legs.group.matrixAutoUpdate = false;
        this.root.add(this.legs.group);
      });
    stand(this.root, frameOf(world.park)!, t);
    this.root.name = 'seat';
    r.scene.add(this.root);
    r.life.park.ridden = id;
    this.sounds = new SeatSounds(() => game.audio?.bus() ?? null);
    this.together = new Together(
      id,
      on.seconds * 1000,
      () => game.mates.here?.aboard ?? null,
      (who, came) => this.company(who, came),
      ((game.lessMotion ? 0 : TIMES.in) + TIMES.sit) * 1000,
      (this.one = oneForAll(t)),
    );
    this.together.beats = !!on.beats;
    this.together.drive = on.drives ?? null;
    on.dresses?.(mine, shirt);
    this.board();

    const c = r.controller;
    this.home = { pose: { ...c.goal }, camera: c.camera.clone() };
    this.before = c.eye;
    this.speedWas = game.speed;
    const phone = game.settings.quality === 'phone';
    // (Down in the street already: the city is drawn for somebody in it.)
    if (!game.street) {
      r.setStreet({
        ...{ slice: 3, haze: 0.5, shadows: phone ? SHADE.phone : SHADE.else },
      });
      if (game.speed > 1 && !game.net) game.setSpeed(1);
    }
    this.gears = phone ? new RideGears(game) : null;
    this.place(0);
    this.glide = new Glide(c.camera, game.lessMotion ? 0 : TIMES.in, true);
    c.eye = this.eye;
  }

  /** The others in the city hear where they sit (once the part that tells them is here). */
  private board(): void {
    const { world, mates } = this.game;
    const by = !this.told && mates.here && stationsOf(world).find((s) => s.id === this.id);
    if (!by) return;
    this.told = true;
    const at = { ...beside(by), y: world.park!.things.get(this.id)!.y };
    mates.here!.sit(at, this.together, this.on.steers ? (id) => this.named(id) : undefined);
  }
  private told = false;

  // ---- what a ride asks about whoever sits in it (`Sat`)

  get seat(): number {
    return this.together.seat;
  }
  get calm(): boolean {
    return this.game.lessMotion;
  }
  get soft(): boolean {
    return this.game.renderer.calm.soft;
  }
  nameOf(id: number): string {
    return this.game.mates.here?.name(id) ?? 'a friend';
  }
  get name(): string {
    return this.on.name;
  }

  /** The most frames a second worth drawing here (0: nothing of its own to say). */
  get fps(): number {
    return this.gears?.fps ?? 0;
  }

  /** A frame took so long: the picture is made to fit. */
  timed(gap: number, work: number): void {
    if (this.riding) this.gears?.timed(gap, work);
  }

  /** Is it the ride, or the way there and back? */
  get riding(): boolean {
    return this.phase === 'on' || this.phase === 'sit';
  }

  /** Once more round, from the station. */
  again(): void {
    if (this.phase !== 'home') return;
    this.phase = 'sit';
    this.t = this.brave = 0;
    this.together.again(this.together.now());
    this.gears?.again();
    this.forget();
    this.place(0);
    this.sounds.play('bar');
    this.game.drawNow();
  }

  /** Out of it, at any moment: the button that is always there, Escape and the browser's Back. */
  leave(): void {
    if (this.phase === 'out') return;
    this.phase = 'out';
    this.goes(false);
    this.sounds.stop();
    this.handsUp = false;
    // (The others see an empty seat from here on.)
    this.game.mates.here?.sit(null);
    // (A wheel goes on with those who are still on it: from here on it is drawn as anybody else sees it.)
    if (this.one && this.sitters.length) this.on.carrier.group.visible = false;
    const { camera } = this.game.renderer.controller;
    this.glide = new Glide(camera, this.game.lessMotion ? 0 : TIMES.out, false);
    this.game.drawNow();
  }

  /** They turn their head by so much (radians). */
  look(yaw: number, pitch: number): void {
    const h = this.head;
    h.yaw = Math.min(NECK.yaw, Math.max(-NECK.yaw, h.yaw + yaw));
    h.pitch = Math.min(NECK.up, Math.max(-NECK.down, h.pitch + pitch));
    h.let = 0;
  }
  holdLook(on: boolean): void {
    this.head.held = on;
    this.head.let = 0;
  }

  setHands(up: boolean): void {
    if (this.handsUp === up) return;
    this.handsUp = this.together.hands = up;
    if (!up && !this.on.bare) this.sounds.play('bar');
    this.game.drawNow();
  }

  /** Keep the photo: the share sheet on a phone, a file on a computer. */
  async keep(): Promise<void> {
    const { photo, game } = this;
    if (!photo) return;
    const { cityName } = game.world.stats;
    const name = this.name.replace(/[^a-z0-9]+/gi, '_');
    const how = await shareOrDownload(photo.blob, fileName(cityName, `${name}.jpg`), this.name);
    if (how === 'downloaded') game.toast('The photo is with your downloads', 'ok', 2500);
  }

  /** A frame of the ride, before the city is drawn. */
  frame(dt: number): void {
    const { game, on, sounds } = this;
    // The coaster was changed or taken away under them: off, before anything looks odd.
    if (this.seen !== game.world.parkVersion) {
      this.seen = game.world.parkVersion;
      const t = game.world.park?.things.get(this.id);
      if (!t || where(t) !== this.stood) {
        const why = 'Somebody is at work on this ride. Off you hop!';
        // (Down in the street the map's notices aren't drawn.)
        if (game.street) game.street.say(why);
        else game.toast(why, 'info', 3500);
        return game.seatOver();
      }
    }
    this.clock += dt;
    this.busy = this.warm();
    // (Their hands come once there is time for them: nobody sees them on the way there.)
    this.hands.group.visible = !on.steers && (!this.busy || !this.glide);
    const { together } = this;
    if (this.phase !== 'out') {
      this.board();
      const now = together.now();
      if (together.frame(now, this.phase === 'sit', performance.now())) {
        this.phase = 'on';
        this.rounds++;
        this.t = this.sitters.length ? Math.max(0, now - together.at) / 1000 : 0;
        this.last = performance.now();
        sounds.play('bell');
        game.drawNow();
      }
      this.gather();
    }
    if (this.phase === 'on') {
      const was = this.t;
      this.t = this.still ?? this.further(dt);
      if (this.t >= on.seconds) return this.arrive();
      this.speed = on.speedAt(this.t);
      this.place(dt);
      on.hear(sounds, was, this.t, this);
      if (this.handsUp) this.brave += dt;
      const line = on.tells?.();
      if (line) this.said = { text: line, at: performance.now() };
      if (on.drops?.()) {
        this.setHands(false);
        together.later(DROPS);
      }
      if (!this.photo && !this.shot && was < on.photoAt && this.t >= on.photoAt) this.snap();
    } else if (this.phase !== 'out') {
      // (Friends have it going, and there is only the one: whoever sits in it still goes along.)
      const was = this.t;
      this.t = (together.gone(together.now()) ?? 0) / 1000;
      this.speed = this.t ? on.speedAt(this.t) : 0;
      this.place(dt);
      if (was && this.t > was) on.hear(sounds, was, this.t, this);
    }
    // They look ahead again by themselves, a moment after the finger is gone.
    const h = this.head;
    // Over to whoever has just sat down beside them, and back.
    const { glance } = this;
    if (glance.left > 0 && !h.held && this.phase !== 'on') {
      glance.left -= dt;
      const to = glance.left > 0.35 ? glance.to : 0;
      h.yaw += (to - h.yaw) * (1 - Math.exp(-dt * 5));
    } else if (!h.held && (h.let += dt) > 0.9) {
      const k = Math.exp(-dt / 0.35);
      h.yaw *= k;
      h.pitch *= k;
    }
  }
  private shot = false;
  /** Dev pictures: stopped at this many seconds into the round. */
  still: number | null = null;

  /** Where they are a moment later (s into the round): alone by this page's own time, with friends by the time they share. */
  private further(dt: number): number {
    const was = this.last;
    this.last = performance.now();
    if (!this.sitters.length) return this.t + dt;
    const { together } = this;
    // (A slow page's long frames count whole: nobody else's train waits for it.)
    dt = Math.max(dt, (this.last - was) / 1000);
    const off = (together.now() - together.at) / 1000 - (this.t + dt);
    if (Math.abs(off) > CATCH.far) return Math.max(0, this.t + dt + off);
    return this.t + dt * (1 + Math.min(CATCH.quicker, Math.max(CATCH.slower, off / CATCH.over)));
  }

  /** Friends in it with them, in what they wear. */
  private gather(): void {
    const { here } = this.game.mates;
    this.sitters = here ? this.together.here().map((o) => ({ ...o, ...here.wearing(o.id) })) : [];
  }

  /** A friend sat down in the train, or is gone from it. */
  private company(id: number, came: boolean): void {
    const { game, together } = this;
    if (this.phase === 'out') return;
    const name = game.mates.here?.name(id) ?? 'A friend';
    // (`t`: friends have it going already; see `arrive.ts`.)
    const flies = this.on.carrier.open && this.t > SETS_OUT;
    const how = came ? (flies ? 'floated in!' : 'hopped in!') : flies ? 'floated off' : 'got off';
    this.said = { text: `${name} ${how}`, at: performance.now() };
    if (came) this.sounds.play('bar');
    const seat = together.here().find((o) => o.id === id)?.seat;
    const to = came && seat !== undefined && !game.lessMotion ? this.on.towards(seat, this) : 0;
    if (to) this.glance = { to, left: 1.5 };
    game.drawNow();
  }

  /** The others in it, and how long till it goes (ms; null: it isn't waiting). */
  get mates(): readonly Sitter[] {
    return this.sitters;
  }
  get leavesIn(): number | null {
    return this.phase === 'in' || this.phase === 'sit' ? this.together.leavesIn(this.together.now()) : null;
  }
  /** Friends it waits for: on their way round, or back and not sure if they will go again. */
  get waitsFor(): string[] {
    const { here } = this.game.mates;
    return here ? this.together.waitsFor(this.together.now()).map((o) => here.name(o.id)) : [];
  }
  /** Friends who sit there again while this one looks at the photo, and how long the train waits (ms). */
  get calls(): { names: string[]; ms: number } | null {
    const { together, game } = this;
    const all = this.phase === 'home' ? together.here().filter((o) => o.state === WAITS) : [];
    if (!all.length) return null;
    const ms = Math.max(...all.map((o) => o.at)) - together.now();
    return { names: all.map((o) => game.mates.here!.name(o.id)), ms };
  }
  /** "Go!": now, with whoever is in it. */
  go(): void {
    this.together.go(this.together.now());
    this.game.drawNow();
  }

  /** Back in the station. */
  private arrive(): void {
    this.phase = 'home';
    this.together.back();
    this.t = 0;
    this.speed = 0;
    this.handsUp = false;
    this.place(0);
    this.sounds.speed(0);
    this.sounds.play('home');
    this.game.drawNow();
  }

  /** Everybody on it just now, and what they did with their hands since it left. */
  private aboard() {
    const { sitters: all, t, clock: time, together } = this;
    const { at, told, seat: mine } = together;
    // (Whoever only sits there while friends have it going sees their round.)
    const left = this.on.steers && this.phase !== 'on' ? together.now() - t * 1000 : at;
    return { all, t, time, mine, left, told };
  }
  /** All of it where the clock says. */
  private place(dt: number, eyes = true): void {
    this.goes(!this.glide && !!this.on.stage?.holds(this.t, this.seat));
    // (What they sit in is made while the player is on the way there, and then whoever sits in it is dressed: one after
    // another, and never two such things for one picture.)
    const { phase } = this;
    const all = this.game.lessMotion || (phase !== 'in' && phase !== 'sit');
    dressing.most = all ? Infinity : this.busy ? 0 : 1;
    making.later = phase === 'in' && !all;
    this.on.place({ ...this.aboard(), dt, eyes, out: this.phase === 'on' });
    making.later = false;
    dressing.most = Infinity;
    const want = this.handsUp && this.riding ? 1 : 0;
    this.up = dt ? this.up + (want - this.up) * Math.min(1, dt * 9) : want;
  }

  /** Into a place of the ride's own that is drawn in place of the city, or out of it again (`Stage`). */
  private goes(within: boolean): void {
    const { on, game } = this;
    const r = game.renderer;
    if (!on.stage || within === !!r.stage) return;
    (within ? on.stage.scene : r.scene).add(this.root);
    r.stage = within ? on.stage.scene : null;
    on.stage.within(within);
  }
  /**
   * What there is still to do for the ride's own place: to make it; to have the graphics card make a program for each paint
   * in there; and to draw every mesh once.
   */
  private cold: 'all' | { paints: Mesh[]; meshes: Mesh[] } | null = 'all';
  /** Something was made for this picture already (and the first of all has enough to do with the seat itself). */
  private busy = true;
  /**
   * It is made ready while they get on, a little with every picture, so that nothing stops: neither here nor at its door. Has
   * that used up what time there is for this one?
   */
  private warm(): boolean {
    const { stage } = this.on;
    const { renderer: r } = this.game;
    if (this.pictures++ < 1) return true;
    if (!this.self) return !!this.me;
    this.paints ??= new Paints(r, this.root, this.self);
    if (!this.paints.ready && this.clock < CHIP) return true;
    if (making.jobs.length) {
      making.some(SLICE);
      return true;
    }
    if (!stage || !this.cold || r.stage) return false;
    // (Turn about with those who are still to be dressed.)
    if (dressing.waits && this.pictures % 2) return false;
    if (this.cold === 'all') {
      if (!stage.ready(SLICE)) return true;
      const paints = new Map<unknown, Mesh>();
      const meshes: Mesh[] = [];
      this.goes(true);
      this.root.traverse((o) => {
        if (o instanceof Mesh) {
          paints.set(o.material, o);
          meshes.push(o);
        } else if (o instanceof Light) o.layers.enable(TRIES.layer);
      });
      this.goes(false);
      this.cold = { paints: [...paints.values()], meshes };
      return true;
    }
    const { paints, meshes } = this.cold;
    if (!paints.length && !chipReady(r)) return false;
    this.goes(true);
    // (The chip's own part of it takes its time, and nobody waits for that.)
    if (paints.length) r.renderer.compile(paints.pop()!, r.controller.camera, stage.scene);
    else this.tries(meshes, stage.scene);
    this.goes(false);
    if (!meshes.length) this.cold = null;
    return true;
  }
  private pictures = 0;
  private paints: Paints | null = null;
  /** Draws a few of them into one dot in a corner, which the picture itself covers at once: then they are on the card. */
  private tries(meshes: Mesh[], scene: Scene): void {
    const { renderer: r } = this.game;
    const lot: Mesh[] = [];
    for (let n = 0; meshes.length && n < TRIES.corners;) {
      const m = meshes.pop()!;
      n += m.geometry.attributes.position?.count ?? 0;
      m.layers.enable(TRIES.layer);
      if (m.frustumCulled) lot.push(m);
      m.frustumCulled = false;
    }
    TRY.copy(r.controller.camera, false).layers.set(TRIES.layer);
    const g = r.renderer;
    g.setRenderTarget(null);
    g.getScissor(DOT);
    g.setScissor(0, 0, 1, 1);
    g.setScissorTest(true);
    g.render(scene, TRY);
    g.setScissorTest(false);
    g.setScissor(DOT);
    for (const m of lot) m.frustumCulled = true;
    scene.traverse((o) => o instanceof Mesh && o.layers.disable(TRIES.layer));
  }

  /** Where the name of a friend goes who drives about in front of them; null: nowhere just now. */
  private named(id: number): Vector3 | null {
    // (The game is over: a name would lie before the hen.)
    if (this.on.rests?.(this.t)) return null;
    const m = this.riding && this.together.here().find((o) => o.id === id);
    return m ? this.root.localToWorld(this.on.carrier.over(m.seat, new Vector3())) : null;
  }

  /** Which half of a photo that is two in one is taken just now. */
  private nth: 0 | 1 = 0;

  /** The camera by the track goes off: the player in the front car, from outside. */
  private snap(): void {
    const { game, me, on } = this;
    making.some(Infinity);
    this.shot = true;
    const brave = this.handsUp;
    // (Faces turned from the sun were half in the dark.)
    flashed.value = FLASH;
    byLamps.value = Math.max(byLamps.value, FLASH);
    // (In a place of the ride's own, if it is taken in there.)
    if (on.stage) this.goes(on.stage.holds(on.photoAt, this.seat));
    on.pose(me, this, brave);
    this.posing = true;
    on.carrier.show({ ...this.aboard(), dt: 0, time: this.clock || 1, out: true });
    const { legs } = this;
    this.hands.group.visible = false;
    if (legs) legs.group.visible = false;
    me.group.visible = true;
    const pic = takePicture(game.renderer, on.twoInOne?.(this) ? (nth) => (this.nth = nth) : null);
    this.nth = 0;
    flashed.value = 0;
    this.posing = false;
    this.hands.group.visible = !on.steers;
    if (legs) legs.group.visible = true;
    me.group.visible = !!on.steers;
    if (on.stage) this.place(0);
    this.flash = performance.now();
    this.sounds.play('snap');
    game.drawNow();
    const line = on.caption(this, brave);
    const card = printed(pic, { name: this.name, line }, me.mine);
    void asFile(card).then((blob) => {
      if (!blob || this.gone) return;
      this.photo = { url: URL.createObjectURL(blob), w: card.width, h: card.height, blob, brave, line };
      game.drawNow();
    });
  }

  /** `CameraController.eye`: the city's camera, for as long as they are on it. */
  private readonly eye = { place: (dt: number, c: CameraController) => this.aim(dt, c) };

  private aim(dt: number, c: CameraController): void {
    const { game } = this;
    const cam = c.camera;
    cam.near = 0.12;
    cam.far = 14000;
    if (this.phase === 'out') {
      cam.position.copy(this.home.camera.position);
      cam.quaternion.copy(this.home.camera.quaternion);
      cam.fov = this.home.camera.fov;
    } else if (this.posing) {
      cam.fov = this.on.photographer(this, cam, LOOK, UP, this.nth);
      this.out(cam, LOOK, UP);
    } else this.ahead(cam, dt);
    const there = this.glide?.place(cam, dt) ?? true;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    // The map's own idea of where the camera is keeps near them: what is built, lit and heard goes by it.
    const { x, y, z } = cam.position;
    c.target.set(x, y, z);
    for (const p of [c.goal, c.current]) Object.assign(p, { x, z, distance: 14, tilt: 0 });
    if (!there) return;
    this.glide = null;
    if (this.phase === 'in') {
      this.phase = 'sit';
      this.sounds.play('bar');
      game.drawNow();
    } else if (this.phase === 'out') game.seatOver();
  }

  /** Out of their own eyes, the way they look. */
  private ahead(cam: PerspectiveCamera, dt: number): void {
    const { head, on, sees: e } = this;
    on.eyes(this, e, dt, cam.aspect);
    if (this.legs) on.feet!(this.legs, this);
    const { at, look, up, side } = e;
    // (Their arms go where they face, not where the car's nose does: in a bend that is off to the side.)
    AT.makeBasis(side, up, look.negate()).setPosition(at);
    look.negate();
    // (In the air they go with the head, or they would be two posts before it wherever it nods down.)
    const nod = on.nod?.(this, cam.aspect) ?? 0;
    if (nod) AT.multiply(NOD.makeRotationX(nod * this.up));
    if (on.holds) on.holds(this, this.hands);
    else
      this.hands.pose(
        this.up,
        this.calm ? 0 : this.clock,
        cam.aspect * 0.8,
        AT,
        on.past?.(this, cam.aspect),
        on.beside?.(this, cam.aspect),
      );
    // Their head: round about the way up, then up or down.
    turnHead(e, head.yaw + on.turned(this, cam.aspect), head.pitch + nod);
    cam.position.copy(at);
    this.out(cam, look, up);
    cam.fov = on.view(this, cam.aspect);
  }

  /** From the ride's own metres into the city's. */
  private out(cam: PerspectiveCamera, look: Vector3, up: Vector3): void {
    this.root.updateMatrixWorld(true);
    const m = this.root.matrixWorld;
    cam.position.applyMatrix4(m);
    cam.up.copy(up).transformDirection(m);
    cam.lookAt(SIDE.copy(look).transformDirection(m).add(cam.position));
    cam.up.set(0, 1, 0);
  }

  private forget(): void {
    if (this.photo) URL.revokeObjectURL(this.photo.url);
    this.photo = null;
    this.shot = false;
  }
  private gone = false;

  /** All of it away, and the camera where it was. */
  dispose(): void {
    const { game, home } = this;
    const r = game.renderer;
    const c = r.controller;
    this.gone = true;
    this.goes(false);
    making.jobs.length = 0;
    this.sounds.stop();
    this.forget();
    c.eye = this.before;
    Object.assign(c.goal, home.pose);
    Object.assign(c.current, home.pose);
    if (!game.street) {
      r.setStreet(null);
      if (this.speedWas > 1 && game.speed === 1 && !game.net) game.setSpeed(this.speedWas);
    }
    this.gears?.dispose();
    r.life.park.ridden = null;
    game.mates.here?.sit(null);
    this.on.dispose();
    this.hands.dispose();
    this.self?.dispose();
    this.paints?.dispose();
    this.legs?.dispose();
    r.scene.remove(this.root);
  }
}

/** Where a ride stands and which way it goes: while that is the same, so is the round. */
const where = (t: ParkThing): string => JSON.stringify([t.u, t.v, t.turn, t.y, t.ring]);

/** The player sits down in it; null: it isn't there, or it is nothing to sit in. */
export function sitDown(game: Game, id: number): ParkSeat | null {
  const t = game.world.park?.things.get(id);
  // (One that is only on its way to the room gets its own number in a moment: then.)
  if (!t || t.id >= STAND_IN || roundOf(t) === null) return null;
  making.later = !game.lessMotion;
  try {
    const on = riddenOf(t, game.renderer.life.park.picture, townFrom(game.world, t));
    // (Only just built: its picture is still being made.)
    if (!on) game.toast('The paint is still wet. Try again in a moment!', 'info', 3000);
    return on && new ParkSeat(game, id, on);
  } finally {
    making.later = false;
  }
}
