import type { Game } from '../../game';
import { prefersReducedMotion } from '../../client/settings';
import { Crowd, wayTo } from '../../inside/crowd';
import { bellsOf, siteAt, whenOf, type Bell } from '../../inside/census';
import { noEntry, type Door } from '../../client/entry';
import { HIGH } from '../../inside/ground';
import type { Box } from '../../inside/maker';
import { NOISES } from '../../inside/noises';
import type { Pretend } from '../../inside/pretend';
import { pretend } from '../../inside/pretend';
import { roomOf } from '../../inside/rooms';
import type { RoomSound } from '../../inside/sounds';
import { openAt, openSite, type Opened, type Site } from '../../inside/site';
import type { InRoom } from '../../inside/who';
import { RoomView, type Rect, type Shown } from '../../inside/view';
import { BODY, faceOf, RoomPlace, Stroll, walkerIn } from '../../inside/roomPlace';
import { myColour } from '../../client/profile';
import { myLook } from '../../look/look';
import { Carry, Controls } from '../../street/controls';
import type { Behind } from '../../street/roomHum';
import type { Walker } from '../../street/walker';
import { openWardrobe } from '../look/open';

/**
 * Being in a room: the site behind the door, its view, whoever is walking about in it, and what a finger or a key
 * does there. The screen round it (`Room.tsx`) draws the buttons and tells it when to stop.
 */

/** What the room screen opens on: a door in the city, or (test builds) a made-up one. */
export type RoomOpening = (
  | {
      door: Door;
      /** Which of a home's doors. */
      n?: number;
      /** Where there are several, the bells are looked at first. */
      bells?: boolean;
    }
  | { pretend: Pretend }
) & {
  /** Told once they are out again: whoever walks the street puts them back on the pavement. */
  left?: () => void;
  /** They came in on foot from the street: the hands go on as they were, and the city's picture may rest. */
  controls?: Controls;
  /** What the building is called out there. */
  name?: string;
  /** A room is open, the first or the next one: what it is, for the ear. */
  entered?: (room: Behind) => void;
  /** Their steps, and their jumps, are heard as in the street. */
  heard?: (what: 'step' | 'jump' | 'land', how: number) => void;
};

/** What the test API tells of an open room. */
export interface RoomState {
  phase: Phase;
  design: string;
  name: string;
  /** Whether the design has a room of its own, or was dressed for its trade. */
  own: boolean;
  door: number;
  doors: number;
  hour: number;
  you: { x: number; z: number; y: number; face: number };
  /** Just inside the door: where on the canvas. */
  mat: { x: number; y: number };
  /** `spots`: where on the canvas each of its things is: left, top, right, bottom. */
  toys: {
    name: string;
    on: boolean;
    tread: boolean;
    reached: boolean;
    x: number;
    y: number;
    spots: [number, number, number, number][];
  }[];
  people: { name: string; as: string; role: string; pose: string; x: number; y: number }[];
  hand: string | null;
  /** The toy (its number) a finger finds at each spot asked about, or -1. */
  found: number[];
  said: string | null;
  /** Whoever or whatever said it, and how many lines there have been. */
  by: { name: string; n: number } | null;
  free: Rect;
  view: {
    frames: number;
    calls: number;
    tris: number;
    ms: number;
    bytes: number;
    held: { geometries: number; textures: number } | null;
  };
}

type Phase = 'coming' | 'bells' | 'open' | 'shut' | 'blind';
type Hand = { toy: number } | { who: string };
export interface Said {
  /** Over whom, or over which toy. */
  over: Hand;
  title: string;
  text: string;
  n: number;
}

/** How old the player looks beside the rest: not quite grown up. */
const AGE = 16;
/** Metres to a step, for its sound. */
const STEP = 0.8;
/** How long a line stays up (ms), and a toy's. */
const SAID = 5_200;
/** How near a toy or a person is within reach (m). */
const REACH = 0.95;

export class RoomStage {
  phase: Phase = 'coming';
  why = '';
  site: Site | null = null;
  opened: Opened | null = null;
  own = false;
  view: RoomView | null = null;
  hand: Hand | null = null;
  said: Said | null = null;
  /** The street's own hands, if they walked in from there. */
  readonly controls: Controls;
  bells: Bell[] = [];
  walker: Walker | null = null;
  private floor: RoomPlace | null = null;
  private carry: Carry | null = null;
  private you: Pick<Shown, 'key' | 'build' | 'pose'>;
  private crowd: Crowd | null = null;
  /** On their way to a spot that was tapped. */
  private stroll: Stroll | null = null;
  private size = { w: 0, h: 0 };
  free: Rect = { x: 0, y: 0, w: 1, h: 1 };
  /** Where the buttons along the top end. */
  bar = 0;
  private raf = 0;
  private last = 0;
  private drawn = -Infinity;
  private clock = 0;
  private hour = 0;
  private asking = 0;
  /** How near this shape of screen looks from: 0 until a room is on show. */
  private near = 0;
  private on = new Set<number>();
  private greeted = new Set<string>();
  private turns = new Map<string, number>();
  private saidUntil = 0;
  /** Sounds still to come of toys that are on, by the view's clock. */
  private due: { toy: number; at: number; sound: RoomSound; note: number }[] = [];
  /** Out through the door: not until they have come away from it once. */
  private away = false;
  private readonly calm = prefersReducedMotion();
  private readonly told = new Set<() => void>();
  /** Each frame, once drawn: the names over heads follow. */
  onFrame: () => void = () => undefined;
  /** The colour of what is round the room at this hour: what is behind it as it comes and goes. */
  get tone(): string {
    const c = this.view?.light.back[1] ?? [0.94, 0.91, 0.86];
    return `rgb(${c.map((v) => Math.round(v * 255)).join(' ')})`;
  }
  /** They walked out of the door. */
  onOut: () => void = () => undefined;

  constructor(
    private readonly game: Game,
    private readonly to: RoomOpening,
  ) {
    this.controls = to.controls ?? new Controls();
    this.controls.wait();
    this.you = this.self();
  }

  /** Who walks about in here: the player, in what they have on. */
  private self(): Pick<Shown, 'key' | 'build' | 'pose'> {
    return {
      key: 'you',
      build: {
        face: { skin: 1, hair: 1, cut: 0, hat: 0, shirt: 0, glasses: false },
        age: AGE,
        outfit: { look: myLook(), mine: myColour(this.game.mates.line?.color) },
      },
      pose: 'stand',
    };
  }

  /** What stands over the room: the building, as the street has it. */
  get name(): string {
    return this.to.name ?? (this.own ? this.opened!.recipe.name : this.site?.name) ?? '';
  }

  /** Did they walk in from the street? */
  get onFoot(): boolean {
    return !!this.to.controls;
  }
  get leftHanded(): boolean {
    return this.game.settings.leftHanded;
  }

  subscribe(fn: () => void): () => void {
    this.told.add(fn);
    return () => this.told.delete(fn);
  }
  notify(): void {
    for (const fn of this.told) fn();
  }

  /** What sort of room it is, for whoever makes it sound like one. */
  get behind(): Behind {
    const { site, opened } = this;
    return {
      kind: site!.kind,
      pieces: opened!.recipe.pieces.map((p) => ('p' in p ? p.p : p.nook)),
      people: this.people.length,
      hour: this.hour,
    };
  }

  // ---- coming in

  private siteFor(n: number): Promise<Site | null> {
    return 'pretend' in this.to
      ? Promise.resolve(pretend(this.to.pretend))
      : siteAt(this.game, this.to.door, n);
  }

  /** To the door: where there are several bells and none is asked for, those first. */
  async enter(n = 'n' in this.to ? this.to.n : undefined): Promise<void> {
    const ask = ++this.asking;
    this.phase = 'coming';
    this.said = this.hand = null;
    this.notify();
    const no = 'door' in this.to ? noEntry(this.game, this.to.door) : null;
    if (n === undefined && !no && 'door' in this.to && this.to.bells) {
      this.bells = await bellsOf(this.game, this.to.door).catch(() => []);
      if (ask !== this.asking) return;
      if (this.bells.length > 1) {
        this.phase = 'bells';
        return this.notify();
      }
    }
    const site = no ? null : await this.siteFor(n ?? 0).catch(() => null);
    const recipe = site && (await roomOf(site.design));
    if (ask !== this.asking) return;
    if (!site) {
      this.phase = 'shut';
      this.why = no ?? 'Nobody answered the door.';
      this.notify();
      return;
    }
    this.site = site;
    this.own = !!recipe;
    this.opened = openSite(site, recipe);
    this.walker = walkerIn(this.opened.ground);
    this.floor = new RoomPlace(this.opened.ground);
    // (A key held at the door goes on taking them in, whichever way the room lies on the screen.)
    this.carry = new Carry(this.controls, this.walker.heading);
    this.crowd = new Crowd(this.opened.ground, this.opened.cast, this.calm);
    this.hour = site.when.hour;
    // In over the doorstep, on to the mat.
    const { start, door } = this.opened.ground;
    this.stroll = this.calm ? null : new Stroll([[start.x, 0, start.z]]);
    if (!this.calm) {
      const k = 0.55;
      this.walker.x += (door.x - start.x) * k;
      this.walker.z += (door.z - start.z) * k;
    }
    this.on.clear();
    this.greeted.clear();
    this.due = [];
    this.away = false;
    if (this.phase === 'coming') this.phase = 'open';
    this.show();
    // A shop's bell, or the latch.
    this.sound(site.kind === 'C' ? 'chime' : 'clunk');
    this.notify();
  }

  private sound(name: RoomSound, note = 0): void {
    const noise = NOISES[name];
    this.game.audio?.playThis(`room:${name}:${note}`, (ctx, out, t, v) =>
      noise(ctx, out, t, v, 2 ** (note / 12)),
    );
  }

  /** The rooms' picture goes into `frame`. */
  attach(frame: HTMLElement): void {
    const { quality } = this.game.settings;
    const small = Math.min(window.innerWidth, window.innerHeight) < 600;
    try {
      this.view = RoomView.borrow({
        pixelRatio: Math.min(quality === 'low' ? 1 : 2, window.devicePixelRatio || 1),
        shadows: quality !== 'low',
        shadowSize: small || quality === 'phone' ? 1024 : 1536,
      });
      this.view.calm = this.calm;
      frame.append(this.view.canvas);
    } catch (e) {
      console.warn('A room can’t be drawn here', e);
      this.phase = 'blind';
      this.why = 'This browser has no picture left to draw a room with. Close another tab, and knock again.';
      this.notify();
      return;
    }
    this.show();
    this.raf = requestAnimationFrame((t) => this.frame(t));
  }

  private isOut = false;
  /** They are out: whoever minds the street puts them back there. The room is still on show till `leave`. */
  out(): void {
    if (this.isOut) return;
    this.isOut = true;
    this.said = null;
    this.controls.wait();
    this.to.left?.();
  }

  /** It is over: everything on the graphics chip goes back. */
  leave(): void {
    this.asking++;
    cancelAnimationFrame(this.raf);
    if (this.view) RoomView.giveBack(this.view);
    this.view = this.crowd = this.opened = null;
    this.told.clear();
    this.out();
  }

  private show(): void {
    const { view, opened, site } = this;
    if (!view || !opened || !site) return;
    view.show(opened.built);
    view.setWhen(site.when);
    this.near = 0;
    if (this.size.w) this.fit();
  }

  place(w: number, h: number, free: Rect): void {
    this.size = { w, h };
    this.free = free;
    this.fit();
  }
  private fit(): void {
    const { w, h } = this.size;
    this.view?.resize(w, h, this.free);
    // Upright, a room is a strip across the middle: nearer, then, and it goes along with the player.
    const tall = this.free.h / Math.max(1, this.free.w);
    const near = tall > 1.1 ? Math.min(2.1, 1 + (tall - 0.7) * 0.85) : 1;
    // (Safari's bars come and go: whatever the player has zoomed to stays, unless the phone was turned.)
    if (Math.abs(near - this.near) > 0.25) this.view?.setPose({ near });
    this.near = near;
  }

  // ---- a frame

  private frame(now: number): void {
    this.raf = requestAnimationFrame((t) => this.frame(t));
    if (document.hidden || this.game.cover || this.isOut || !this.view || !this.opened || !this.walker)
      return;
    const { fpsCap, batterySaver } = this.game.settings;
    const cap = batterySaver ? 30 : fpsCap;
    if (cap && now - this.drawn < 1000 / cap - 3) return;
    const dt = this.last ? Math.min(0.05, (now - this.last) / 1000) : 1 / 60;
    this.last = this.drawn = now;
    this.walk(dt);
    this.crowd!.step(dt);
    this.look();
    const w = this.walker;
    if (this.you.build.outfit!.look !== myLook()) this.you = this.self();
    const you: Shown = {
      ...this.you,
      ...{ at: [w.x, w.y, w.z], face: faceOf(w.heading), pose: w.grounded ? 'stand' : 'jump' },
      ...{ walk: w.grounded ? Math.min(1, w.speed / 3.2) : 0, phase: w.gone },
    };
    this.view.setPeople([...this.crowd!.shown, you]);
    this.view.follow(w.x, w.z);
    this.view.draw(now);
    this.ring();
    if (this.said && now > this.saidUntil) {
      this.said = null;
      this.notify();
    }
    this.onFrame();
    if ((this.clock += dt) > 0.5) {
      this.clock = 0;
      this.time();
    }
  }

  private walk(dt: number): void {
    const { ground } = this.opened!;
    const { controls } = this;
    const w = this.walker!;
    const view = this.view!;
    const turn = controls.takeLook(dt, false);
    if (turn.x || turn.y) view.turn(turn.x, turn.y);
    if (controls.took('enter') || controls.took('act')) this.act();
    // (Away is up the picture, right is right of it, whichever way the room is turned.)
    const ahead = Math.PI / 2 - view.yaw;
    const ask = controls.steps(this.carry?.yaw(ahead) ?? ahead);
    if (ask.x * ask.x + ask.z * ask.z > 0.0025) this.stroll = null;
    else if (this.stroll) {
      const go = this.stroll.ask(w, dt);
      if (go) Object.assign(ask, go);
      else this.stroll = null;
    }
    const [was, flying] = [w.gone, !w.grounded];
    w.step(this.floor!, ask, dt);
    const { heard } = this.to;
    if (!flying && !w.grounded && w.vy > 0) heard?.('jump', 1);
    if (w.landed > 1) heard?.('land', w.landed);
    if (Math.floor(was / STEP) !== Math.floor(w.gone / STEP)) heard?.('step', w.speed);
    const [dx, dz] = [ask.x, ask.z];

    // Out by the door they came in at.
    const { door } = ground;
    const wall = ground.walls[door.wall]!;
    const off = (w.x - wall.mid[0]) * wall.n[0] + (w.z - wall.mid[1]) * wall.n[1];
    const side = Math.hypot(w.x - door.x - wall.n[0] * off, w.z - door.z - wall.n[1] * off);
    if (off > 1 || side > 1.3) this.away = true;
    else if (this.away && off < 0.34 && side < door.w / 2 && dx * wall.n[0] + dz * wall.n[1] < -0.3) {
      this.away = false;
      this.onOut();
    }
  }

  /** What is underfoot, what is within reach, and who. */
  private look(): void {
    const { built, ground } = this.opened!;
    const w = this.walker!;
    let hand: Hand | null = null;
    let least = REACH;
    built.toys.forEach((t, i) => {
      const off = ({ min, max }: Box) =>
        Math.hypot(Math.max(min[0] - w.x, 0, w.x - max[0]), Math.max(min[2] - w.z, 0, w.z - max[2]));
      if (t.tread) {
        const here = t.boxes.some((b) => off(b) < 0.02 && Math.abs(w.y - b.max[1]) < 0.4);
        if (here && !this.on.has(i)) this.use(i, false);
        if (here) this.on.add(i);
        else this.on.delete(i);
        return;
      }
      if (!ground.toys[i]?.from) return;
      for (const b of t.boxes) {
        // (Upstairs is out of reach from under it.)
        if (b.min[1] > w.y + HIGH || b.max[1] < w.y - 0.4) continue;
        const d = off(b);
        if (d < least) [hand, least] = [{ toy: i }, d];
      }
    });
    for (const p of this.crowd!.shown) {
      const d = Math.hypot(p.at[0] - w.x, p.at[2] - w.z) - 0.2;
      if (Math.abs(p.at[1] - w.y) > 1 || d > REACH) continue;
      if (d < least) [hand, least] = [{ who: p.key }, d];
      if (!this.greeted.has(p.key) && !this.said && this.away && d < 0.7) this.greet(p);
    }
    if (JSON.stringify(hand) !== JSON.stringify(this.hand)) {
      this.hand = hand;
      this.notify();
    }
  }

  /** The city's clock goes on out there: the light with it, and on the hour, whoever is in. */
  private time(): void {
    const { site, view } = this;
    if (!site || !view || 'pretend' in this.to) return;
    site.when = whenOf(this.game, site.when.high);
    view.setWhen(site.when);
    const { hour } = site.when;
    if (Math.floor(hour) === Math.floor(this.hour) || this.phase !== 'open') return;
    const before = this.hour;
    this.hour = hour;
    const ask = this.asking;
    void this.siteFor(site.door).then(
      (next) => {
        if (!next || ask !== this.asking || !this.crowd) return;
        this.crowd.update(next.guests, before, hour, site.roll);
        site.guests = next.guests;
        this.notify();
      },
      () => undefined,
    );
  }

  // ---- hands

  /** A tap or a click at a spot of the canvas: what is there answers, or the player walks to it. */
  tap(x: number, y: number, touch: boolean): void {
    const { view, crowd, opened, walker } = this;
    if (!view || !crowd || !opened || !walker) return;
    const hit = view.pick(x, y, touch ? 24 : 7);
    if (hit && 'toy' in hit) this.use(hit.toy);
    else if (hit) {
      const p = crowd.shown[hit.who];
      if (p) this.greet(p);
    } else {
      const at = view.floorAt(x, y);
      const way = at && wayTo(opened.ground, [walker.x, walker.y, walker.z], [at[0], 0, at[1]], BODY.r);
      if (way) this.stroll = new Stroll(way.slice(1));
    }
  }

  /** The thing in reach, by its button or a key. */
  act(): void {
    const { hand } = this;
    if (!hand) return;
    if ('toy' in hand) {
      this.use(hand.toy, !this.dresses(hand.toy));
      if (this.dresses(hand.toy)) {
        this.controls.release();
        void openWardrobe(this.game);
      }
      return;
    }
    const p = this.crowd?.shown.find((q) => q.key === hand.who);
    if (p) this.greet(p);
  }

  /** What is due to be heard by now, of toys that are still on. */
  private ring(): void {
    if (!this.due.length) return;
    const { time, toys } = this.view!;
    const now = this.due.filter((d) => d.at <= time);
    if (now.length) this.due = this.due.filter((d) => d.at > time);
    for (const d of now) if (toys[d.toy]?.on) this.sound(d.sound, d.note);
  }

  private use(i: number, aloud = true): void {
    const toy = this.opened!.built.toys[i]!;
    const on = this.view!.press(i);
    this.sound(toy.sound, toy.note);
    this.due = this.due.filter((d) => d.toy !== i);
    if (on)
      for (const [sound, after, note = 0] of toy.then ?? [])
        this.due.push({ toy: i, at: this.view!.time + after, sound, note });
    if (toy.says.length && (on || toy.kind === 'once') && aloud)
      this.say({ toy: i }, '', this.next(`toy:${toy.name}`, toy.says));
    else if (aloud) this.notify();
  }

  private greet(p: InRoom): void {
    const { guest: g } = p;
    this.greeted.add(p.key);
    const own = this.own || !this.opened ? this.opened?.recipe.says : undefined;
    // Whoever works here has the room's own lines, and now and then says what is on their mind.
    const lines =
      own?.length && (g.as === 'work' || g.as === 'teacher') && !g.asleep ? [...own, g.says] : [g.says];
    const at = (this.site!.roll + [...p.key].reduce((n, c) => n + c.charCodeAt(0), 0)) % lines.length;
    this.say(
      { who: p.key },
      `${g.person.first} ${g.person.family}${g.role ? ` · ${g.role}` : ''}`,
      this.next(`who:${p.key}`, lines, at),
    );
  }

  private next(key: string, of: readonly string[], first = 0): string {
    const n = this.turns.get(key) ?? first;
    this.turns.set(key, n + 1);
    return of[n % of.length]!;
  }

  private say(over: Hand, title: string, text: string): void {
    this.said = { over, title, text, n: (this.said?.n ?? 0) + 1 };
    this.saidUntil = performance.now() + SAID;
    this.notify();
  }

  // ---- for the screen

  /** The words on the button for what is in reach. */
  /** A wardrobe, or a mirror to look in: the player changes there. */
  private dresses(i: number): boolean {
    return /^(wardrobe|mirror)$/.test(this.opened!.built.toys[i]!.name);
  }

  get handWords(): string | null {
    const { hand } = this;
    if (!hand || !this.opened) return null;
    if ('toy' in hand) {
      if (this.dresses(hand.toy)) return 'Change clothes';
      const { name } = this.opened.built.toys[hand.toy]!;
      return name[0]!.toUpperCase() + name.slice(1);
    }
    const p = this.crowd?.shown.find((q) => q.key === hand.who);
    return p ? `Talk to ${p.guest.person.first}` : null;
  }

  /** Where on the canvas to hang a name or a line. */
  over(h: Hand): [number, number] | null {
    const { view, opened, crowd } = this;
    if (!view || !opened || !crowd) return null;
    if ('toy' in h) {
      // (Over the part of it that is nearest.)
      const w = this.walker;
      const off = ({ min, max }: Box) =>
        w ? Math.hypot((min[0] + max[0]) / 2 - w.x, (min[2] + max[2]) / 2 - w.z) : 0;
      const boxes = opened.built.toys[h.toy]!.boxes;
      const { min, max } = boxes.reduce((a, b) => (off(b) < off(a) ? b : a));
      return view.toScreen((min[0] + max[0]) / 2, Math.min(max[1], 2.6), (min[2] + max[2]) / 2);
    }
    const p = crowd.shown.find((q) => q.key === h.who);
    if (!p) return null;
    const tall = p.pose === 'lie' ? 0.75 : p.pose === 'sit' ? 1.02 : 1.52;
    return view.toScreen(p.at[0], p.at[1] + tall * (p.guest.person.age < 12 ? 0.78 : 1), p.at[2]);
  }

  get people(): InRoom[] {
    return this.crowd?.shown ?? [];
  }

  /** Under the name: whose it is, or that nobody is in, and when they will be. */
  get underName(): string {
    const { site } = this;
    if (!site) return '';
    const n = site.guests.length;
    if (site.kind === 'R') {
      const family = site.house?.people[0]?.family;
      if (!family) return 'Nobody lives here yet';
      const who =
        site.house!.people.length > 1
          ? `The ${/(s|x|z|ch|sh)$/.test(family) ? `${family}es` : `${family}s`}`
          : `${site.house!.people[0]!.first} ${family}`;
      return n ? who : `${who}: nobody in just now`;
    }
    if (site.guests.some((g) => g.as !== 'night') || openAt(site, site.when.hour)) return site.where ?? '';
    return 'Closed for the night. The door was open.';
  }

  /** `finger`: spots of the canvas to say what a finger there would find (`found`). */
  state(finger: readonly [number, number][] = []): RoomState {
    const { site, opened, view, walker } = this;
    const at = (h: Hand) => {
      const p = this.over(h) ?? [0, 0];
      return { x: Math.round(p[0]), y: Math.round(p[1]) };
    };
    const start = opened?.ground.start;
    const mat = (start && view?.toScreen(start.x, 0, start.z)) ?? [0, 0];
    return {
      phase: this.phase,
      design: site?.design ?? '',
      name: opened?.recipe.name ?? '',
      own: this.own,
      door: site?.door ?? 0,
      doors: site?.doors ?? 1,
      hour: site?.when.hour ?? 0,
      you: walker
        ? { x: walker.x, z: walker.z, y: walker.y, face: faceOf(walker.heading) }
        : { x: 0, z: 0, y: 0, face: 0 },
      mat: { x: Math.round(mat[0]), y: Math.round(mat[1]) },
      toys: (opened?.built.toys ?? []).map((t, i) => {
        const m = opened!.ground.toys[i]!;
        const p = view?.toScreen(m.x, m.y, m.z) ?? [0, 0];
        return {
          name: t.name,
          on: !!view?.toys[i]?.on,
          tread: !!t.tread,
          reached: !!opened!.ground.toys[i]?.from,
          x: Math.round(p[0]),
          y: Math.round(p[1]),
          spots: view ? t.boxes.map((b) => view.frameOf(b.min, b.max)) : [],
        };
      }),
      people: this.people.map((p) => ({
        name: `${p.guest.person.first} ${p.guest.person.family}`,
        as: p.guest.as,
        role: p.guest.role ?? '',
        pose: p.pose,
        ...at({ who: p.key }),
      })),
      hand: this.handWords,
      found: finger.map(([x, y]) => {
        const hit = view?.pick(x, y, 24);
        return hit && 'toy' in hit ? hit.toy : -1;
      }),
      said: this.said?.text ?? null,
      by: this.said && {
        name: 'toy' in this.said.over ? opened!.built.toys[this.said.over.toy]!.name : this.said.title,
        n: this.said.n,
      },
      free: this.free,
      view: {
        ...(view?.stats ?? { frames: 0, calls: 0, tris: 0, ms: 0 }),
        bytes: view?.bytes() ?? 0,
        held: view?.held() ?? null,
      },
    };
  }

  get ready(): boolean {
    return this.phase === 'open' && !!this.view;
  }
}
