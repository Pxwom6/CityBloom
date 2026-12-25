import { Group, Matrix4, Quaternion, Vector3, type PerspectiveCamera } from 'three';
import { SeatSounds } from '../audio/seatSounds';
import { fileName, shareOrDownload } from '../client/shareFile';
import { myColour } from '../client/profile';
import type { Game } from '../game';
import { myLook } from '../look/look';
import type { Person } from '../look/person';
import { SKINS } from '../look/wardrobe';
import { coasterName } from '../data/park';
import { COASTER_LOOKS } from '../models/park/looks';
import type { CameraController } from '../render/camera';
import { FRONT, ParkTrain } from '../render/parkTrain';
import { STAND_IN } from '../sim/ahead';
import { along, placeAt, spotAt, TRAIN, type Ride, type Track } from '../sim/park/track';
import { coasterOf, frameOf, type ParkThing } from '../sim/park/plan';
import type { Speed } from '../sim/time';
import { beside, stationsOf } from '../street/coasters';
import { Glide } from '../street/glide';
import { Pace, THIRTY } from '../street/pace';
import { acrossOf, ASIDE, Crew, rowOf, seated, sitIn, type Sitter } from './crew';
import { Hands } from './hands';
import { kindAt, LEAD, Level, LINK, momentsOf, passed, speedAt, type Moments } from './moments';
import { asFile, printed, takePicture } from './photo';
import { stand } from './riders';
import { Together, WAITS } from './together';

/** Seconds: from the map into the seat, sitting there before it goes, and back out. */
const TIMES = { in: 1.7, sit: 1.5, out: 1.3 };
/** Their page runs a little quicker or slower until it is where the others' trains are; further off (s), it is there at once. */
const CATCH = { far: 2.5, over: 1.2, slower: -0.15, quicker: 0.3 };
/** Behind the front row there is no big head to look over (m). */
const HIGH = 1.85;
/** How long a word about a friend stands (ms). */
export const SAYS = 2600;
/** The view (degrees, upright), and how much wider it gets flat out. */
const FOV = { wide: 62, tall: 80, fast: 11 };
/** How far they may turn their head: to the sides and behind, up and down (radians). */
const NECK = { yaw: 2.5, up: 0.9, down: 0.8 };
/** How far shadows reach from here (m). */
const SHADE = { phone: 45, else: 170 };
/** Where the photographer hangs on: so far ahead of the front car, up from the rails and to the side (m). */
const PHOTO = { ahead: 2.9, up: 2.4, side: 2.6, fov: 40 };
/** And with somebody in the car beside them: more from the front, on their own side, or one would hide the other. */
const BOTH = { ahead: 3.6, up: 2.5, side: 1.6, fov: 36 };
/** From behind others: over the front of the train, with them in it too. */
const BEHIND = { ahead: 5.5, up: 3.1, side: 2.2, fov: 36 };
/** With somebody beside them they sit back a little and see a little wider, towards them (m, degrees, radians). */
const BESIDE = { back: 0.12, wider: 8, to: 0.03 };

/** The gear a phone's last ride ended in (`Pace`): the next starts one up from it. */
let lastGear = 0;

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
}

const EYE = new Vector3();
const LOOK = new Vector3();
const UP = new Vector3();
const SIDE = new Vector3();
const AT = new Matrix4();
const TURN = new Quaternion();

/**
 * A seat on a coaster (docs/plans/theme-park.md): the player's own train goes round in place of the one there, on their
 * own clock, so that it sets out the moment they sit down whatever the city is doing. With friends in it, it is the
 * train of all of them, and its clock is the one they share (`Together`). The city's camera is
 * theirs meanwhile, as it is down in the street, and goes back to where it came from: the map, or the street.
 */
export class ParkSeat {
  phase: SeatPhase = 'in';
  readonly name: string;
  readonly track: Track;
  readonly ride: Ride;
  readonly moments: Moments;
  /** Seconds into the round, and how fast it goes (m/s). */
  t = 0;
  speed = 0;
  /** The player wants their hands in the air. */
  handsUp = false;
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
  private readonly train: ParkTrain;
  private readonly hands: Hands;
  private readonly me: Person;
  private readonly crew = new Crew();
  private sitters: Sitter[] = [];
  /** Where across their car they sit (m), and a look over at whoever has just sat down beside them (s left). */
  private across = 0;
  private glance = 0;
  /** When this page last drew a moment of the ride (page clock, ms). */
  private last = 0;
  private readonly sounds: SeatSounds;
  private readonly level = new Level();
  private readonly high: number;
  private glide: Glide | null = null;
  /** How fine a phone's picture may be to come on time; the street keeps its own (null then, and on a computer). */
  private readonly pace: Pace | null;
  private readonly home: { pose: CameraController['goal']; camera: PerspectiveCamera };
  private readonly before: CameraController['eye'];
  private readonly speedWas: Speed;
  private readonly stood: string;
  private seen = -1;
  private s = 0;
  private links = 0;
  private up = 0;
  private posing = false;
  private clock = 0;
  /** Where they look, beside straight ahead; and is a finger on it? */
  readonly head = { yaw: 0, pitch: 0, held: false, let: 0 };
  private shook = 0;

  constructor(
    readonly game: Game,
    readonly id: number,
  ) {
    const { world, renderer: r } = game;
    const t = world.park!.things.get(id)!;
    const { track, ride } = coasterOf(t.ring!);
    this.track = track;
    this.ride = ride;
    this.moments = momentsOf(track);
    this.name = coasterName(t.called ?? [0, 0]);
    this.stood = where(t);
    const look = COASTER_LOOKS[t.look ?? 'noodle']!.train;
    this.high = FRONT.up[look];
    this.train = new ParkTrain(track, ride, look, false, 1);
    const mine = myLook();
    const shirt = myColour(game.mates.line?.color);
    this.hands = new Hands(shirt, SKINS[mine.skin]!);
    this.me = seated(mine, shirt);
    this.me.group.visible = false;
    this.root.add(this.train.group, this.hands.group, this.me.group, this.crew.group);
    stand(this.root, frameOf(world.park)!, t);
    this.root.name = 'seat';
    r.scene.add(this.root);
    r.life.park.ridden = id;
    this.sounds = new SeatSounds(() => game.audio?.bus() ?? null);
    this.together = new Together(
      id,
      ride.seconds * 1000,
      () => game.mates.here?.aboard ?? null,
      (who, came) => this.company(who, came),
      ((game.lessMotion ? 0 : TIMES.in) + TIMES.sit) * 1000,
    );
    this.board();

    const c = r.controller;
    this.home = { pose: { ...c.goal }, camera: c.camera.clone() };
    this.before = c.eye;
    this.speedWas = game.speed;
    const phone = game.settings.quality === 'phone';
    this.pace =
      phone && !game.street
        ? new Pace(Math.max(0, lastGear - 1), game.settings.batterySaver ? THIRTY : 0)
        : null;
    // (Down in the street already: the city is drawn for somebody in it.)
    if (!game.street) {
      r.setStreet({
        ...{ slice: 3, haze: 0.5, shadows: phone ? SHADE.phone : SHADE.else },
      });
      if (game.speed > 1 && !game.net) game.setSpeed(1);
    }
    this.shift();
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
    mates.here!.sit({ ...beside(by), y: world.park!.things.get(this.id)!.y }, this.together);
  }
  private told = false;

  /** The train's top speed as they know it (km/h). */
  get kmh(): number {
    return Math.round(this.speed * 3.6);
  }

  /** Seconds into the round that the photo is taken. */
  get photoAt(): number {
    const { track, ride, moments } = this;
    for (let t = 0.1; t < ride.seconds; t += 0.1)
      if (passed(track, placeAt(track, ride, t - 0.1) + LEAD, placeAt(track, ride, t) + LEAD, moments.photo))
        return t;
    return 0;
  }

  /** The most frames a second worth drawing here (0: nothing of its own to say). */
  get fps(): number {
    return this.pace?.now.fps ?? 0;
  }

  /** A frame took so long: the picture is made to fit (`Pace`). */
  timed(gap: number, work: number): void {
    if (!this.riding || !this.pace?.note(gap, work)) return;
    lastGear = this.pace.gear;
    this.shift();
  }
  private shift(): void {
    if (!this.pace) return;
    const { sharp, shade } = this.pace.now;
    const { renderer, settings } = this.game;
    renderer.sharpness(sharp);
    renderer.setShadows(shade || settings.shadows);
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
    this.forget();
    this.place(0);
    this.sounds.play('bar');
    this.game.drawNow();
  }

  /** Out of it, at any moment: the button that is always there, Escape and the browser's Back. */
  leave(): void {
    if (this.phase === 'out') return;
    this.phase = 'out';
    this.sounds.stop();
    this.handsUp = false;
    // (The others see an empty seat from here on.)
    this.game.mates.here?.sit(null);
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
    if (!up) this.sounds.play('bar');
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
    const { game, track, ride, sounds } = this;
    // The coaster was changed or taken away under them: off, before anything looks odd.
    if (this.seen !== game.world.parkVersion) {
      this.seen = game.world.parkVersion;
      const t = game.world.park?.things.get(this.id);
      if (!t || where(t) !== this.stood) {
        const why = 'Somebody is at work on this coaster. Off you hop!';
        // (Down in the street the map's notices aren't drawn.)
        if (game.street) game.street.say(why);
        else game.toast(why, 'info', 3500);
        return game.seatOver();
      }
    }
    this.clock += dt;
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
      this.gather(dt);
    }
    if (this.phase === 'on') {
      const was = this.s;
      this.t = this.still ?? this.on(dt);
      if (this.t >= ride.seconds) return this.arrive();
      this.speed = speedAt(track, ride, this.t);
      this.place(dt);
      this.hear(was + LEAD, this.s + LEAD, dt);
      if (this.handsUp) this.brave += dt;
      if (!this.photo && !this.shot && passed(track, was + LEAD, this.s + LEAD, this.moments.photo))
        this.snap();
    } else if (this.phase !== 'out') this.place(dt);
    // They look ahead again by themselves, a moment after the finger is gone.
    const h = this.head;
    // Over to whoever has just sat down beside them, and back.
    if (this.glance > 0 && !h.held && this.phase !== 'on') {
      this.glance -= dt;
      const to = this.glance > 0.35 ? (this.together.seat % 2 ? -0.42 : 0.42) : 0;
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
  private on(dt: number): number {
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

  /** Friends in the train, each where they sit; and the player's own place beside them. */
  private gather(dt: number): void {
    const { together, train, game } = this;
    const { here } = game.mates;
    this.sitters = here ? together.here().map((o) => ({ ...o, ...here.wearing(o.id) })) : [];
    const { seat } = together;
    const row = rowOf(seat);
    // (Out on the track a car stays empty once whoever was in it has got off.)
    const rows = Math.max(Crew.rows(this.sitters), row + 1);
    if (this.phase === 'on' ? rows > train.kept : rows !== train.kept) train.keep(rows);
    const to = acrossOf(
      seat,
      this.sitters.some((o) => rowOf(o.seat) === row),
    );
    this.across += (to - this.across) * (dt ? 1 - Math.exp(-dt * 5) : 1);
  }

  /** A friend sat down in the train, or is gone from it. */
  private company(id: number, came: boolean): void {
    const { game, together } = this;
    if (this.phase === 'out') return;
    const name = game.mates.here?.name(id) ?? 'A friend';
    this.said = { text: `${name} ${came ? 'hopped in!' : 'got off'}`, at: performance.now() };
    if (came) this.sounds.play('bar');
    const seat = together.here().find((o) => o.id === id)?.seat;
    if (came && seat !== undefined && rowOf(seat) === rowOf(together.seat) && !game.lessMotion)
      this.glance = 1.5;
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

  /** Train, arms and everything where the clock says. */
  private place(dt: number): void {
    const { track, train, ride } = this;
    this.s = placeAt(track, ride, this.t);
    train.update(this.s, dt, this.clock);
    this.crew.show(this.sitters, track, this.s, dt, this.clock, this.together.seat, true);
    const want = this.handsUp && this.riding ? 1 : 0;
    this.up = dt ? this.up + (want - this.up) * Math.min(1, dt * 9) : want;
  }

  /** What there is to hear on the way from `a` to `b` (the front car's metres). */
  private hear(a: number, b: number, dt: number): void {
    const { track, sounds, moments } = this;
    sounds.speed(this.speed);
    const kind = kindAt(track, b);
    if (kind === 'lift') {
      this.links += along(track, b - a);
      if (this.links > LINK) {
        this.links %= LINK;
        sounds.play('clack');
      }
    }
    if (kind === 'brakes' && kindAt(track, a) !== 'brakes') sounds.play('brakes');
    // A little before the edge, so that the shout goes over it with them.
    const early = Math.min(6, this.speed * 0.25);
    for (const d of moments.drops)
      if (passed(track, a + early, b + early, d.s)) {
        sounds.play('cheer', Math.min(1, d.fall / 24));
        if (this.handsUp) sounds.play('mine');
      }
    for (const s of moments.over) if (passed(track, a, b, s)) sounds.play('cheer', 0.8);
    void dt;
  }

  /** The camera by the track goes off: the player in the front car, from outside. */
  private snap(): void {
    const { game, me } = this;
    this.shot = true;
    const brave = this.handsUp;
    this.pose(brave);
    this.posing = true;
    this.crew.show(this.sitters, this.track, this.s, 0, this.clock || 1, this.together.seat);
    this.hands.group.visible = false;
    me.group.visible = true;
    const pic = takePicture(game.renderer);
    this.posing = false;
    this.hands.group.visible = true;
    me.group.visible = false;
    this.flash = performance.now();
    this.sounds.play('snap');
    game.drawNow();
    const all = this.sitters.filter((o) => o.hands).length + (brave ? 1 : 0);
    const line = `${this.kmh} km/h${all > 1 ? ` · ${all} pairs of hands up!` : all ? ' · hands up!' : ''}`;
    const card = printed(pic, { name: this.name, line }, me.mine);
    void asFile(card).then((blob) => {
      if (!blob || this.gone) return;
      this.photo = { url: URL.createObjectURL(blob), w: card.width, h: card.height, blob, brave };
      game.drawNow();
    });
  }

  /** The player in their own seat, for the picture. */
  private pose(brave: boolean): void {
    const row = rowOf(this.together.seat);
    const at = { row, across: this.across, up: brave ? 1 : 0, time: this.clock || 1 };
    sitIn(this.me, this.track, this.s, at);
  }

  /** `CameraController.eye`: the city's camera, for as long as they are on it. */
  private readonly eye = { place: (dt: number, c: CameraController) => this.aim(dt, c) };

  private aim(dt: number, c: CameraController): void {
    const { track, game } = this;
    const cam = c.camera;
    cam.near = 0.12;
    cam.far = 14000;
    const row = rowOf(this.together.seat);
    const front = along(track, this.s + LEAD + FRONT.back - row * TRAIN.gap);
    if (this.phase === 'out') {
      cam.position.copy(this.home.camera.position);
      cam.quaternion.copy(this.home.camera.quaternion);
      cam.fov = this.home.camera.fov;
    } else if (this.posing) this.photographer(cam);
    else this.seat(cam, front, dt);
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

  /** Out of the front seat, the way they look. */
  private seat(cam: PerspectiveCamera, front: number, dt: number): void {
    const { track, head, game } = this;
    // (0: nobody beside them; 1: somebody is, and has their half of the seat.)
    const both = Math.min(1, Math.abs(this.across) / ASIDE);
    const p = spotAt(track, along(track, front - BESIDE.back * both));
    const calm = game.lessMotion;
    const high = rowOf(this.together.seat) ? HIGH : this.high;
    EYE.set(...p.at).addScaledVector(UP.set(...p.up), high);
    EYE.addScaledVector(
      SIDE.set(...p.way)
        .cross(UP)
        .normalize(),
      this.across,
    );
    if (calm) {
      this.level.step(p.way, p.up, dt);
      const { yaw, pitch } = this.level;
      LOOK.set(Math.cos(yaw) * Math.cos(pitch), Math.sin(pitch), Math.sin(yaw) * Math.cos(pitch));
      UP.set(0, 1, 0);
    } else {
      const q = spotAt(track, front + FRONT.ahead);
      LOOK.set(...q.at).addScaledVector(SIDE.set(...q.up), high * 0.75);
      LOOK.addScaledVector(SIDE.cross(UP.set(...q.way)).normalize(), -this.across);
      LOOK.sub(EYE).normalize();
      UP.set(...p.up);
      // The rails under the wheels: more of a tremble the faster it goes.
      if (!game.renderer.calm.soft) {
        this.shook += dt * 34;
        const much = Math.min(1, this.speed / 24) ** 2 * 0.016;
        EYE.y += Math.sin(this.shook * 1.7) * much;
        EYE.x += Math.sin(this.shook * 2.3) * much * 0.7;
      }
    }
    SIDE.crossVectors(LOOK, UP).normalize();
    UP.crossVectors(SIDE, LOOK);
    // (Their arms go where they face, not where the car's nose does: in a bend that is off to the side.)
    AT.makeBasis(SIDE, UP, LOOK.negate()).setPosition(EYE);
    LOOK.negate();
    this.hands.pose(this.up, calm ? 0 : this.clock, cam.aspect * 0.8, AT);
    // Their head: round about the way up, then up or down.
    LOOK.applyQuaternion(TURN.setFromAxisAngle(UP, -head.yaw + Math.sign(this.across) * BESIDE.to * both));
    SIDE.applyQuaternion(TURN);
    LOOK.applyQuaternion(TURN.setFromAxisAngle(SIDE, head.pitch));
    UP.applyQuaternion(TURN);
    cam.position.copy(EYE);
    this.out(cam, LOOK, UP);
    const fast = calm ? 0 : Math.min(1, this.speed / 24) * FOV.fast;
    cam.fov = (cam.aspect > 1 ? FOV.wide + BESIDE.wider * both : FOV.tall) + fast;
  }

  /** From a pole beside the track, back at whoever comes down it. */
  private photographer(cam: PerspectiveCamera): void {
    const { track } = this;
    const { across } = this;
    const row = rowOf(this.together.seat);
    const from = row ? BEHIND : across ? BOTH : PHOTO;
    const at = along(track, this.s + LEAD - row * TRAIN.gap);
    const p = spotAt(track, at);
    const q = spotAt(track, at + from.ahead);
    EYE.set(...q.at).addScaledVector(UP.set(...q.up), from.up);
    SIDE.set(...q.way)
      .cross(UP)
      .normalize();
    EYE.addScaledVector(SIDE, across < 0 ? -from.side : from.side);
    LOOK.set(...p.at)
      .addScaledVector(UP.set(...p.up), 1.35)
      .sub(EYE)
      .normalize();
    // (Half way between the train's up and everybody's: it leans, but the sky is on top.)
    UP.set(p.up[0] * 0.35, 0.65 + p.up[1] * 0.35, p.up[2] * 0.35);
    cam.position.copy(EYE);
    this.out(cam, LOOK, UP);
    cam.fov = from.fov;
  }

  /** From the coaster's own metres into the city's. */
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
    this.sounds.stop();
    this.forget();
    c.eye = this.before;
    Object.assign(c.goal, home.pose);
    Object.assign(c.current, home.pose);
    if (!game.street) {
      r.setStreet(null);
      if (this.pace) r.setShadows(game.settings.shadows);
      if (this.speedWas > 1 && game.speed === 1 && !game.net) game.setSpeed(this.speedWas);
    }
    r.life.park.ridden = null;
    game.mates.here?.sit(null);
    this.crew.dispose();
    this.train.dispose();
    this.hands.dispose();
    this.me.dispose();
    r.scene.remove(this.root);
  }
}

/** Where a coaster stands and which way it goes: while that is the same, so is the ride. */
const where = (t: ParkThing): string => JSON.stringify([t.u, t.v, t.turn, t.y, t.ring]);

/** May the player sit down in it: is it there, a coaster, and one that runs all the way round? */
export const canRide = (game: Game, id: number): boolean => {
  const t = game.world.park?.things.get(id);
  // (One that is only on its way to the room gets its own number in a moment: then.)
  return !!t && t.id < STAND_IN && t.kind === 'coaster' && !!t.ring && !coasterOf(t.ring).ride.stops;
};
