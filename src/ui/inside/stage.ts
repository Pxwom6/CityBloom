import type { Game } from '../../game';
import { prefersReducedMotion } from '../../client/settings';
import { Crowd, wayTo } from '../../inside/crowd';
import { samePlace, type Carried } from '../../inside/carried';
import { blocked } from '../../inside/ground';
import { insidePlan } from '../../inside/plan';
import { bellsOf, siteAt, whenOf, type Bell } from '../../inside/census';
import { burns, noEntry, type Door } from '../../client/entry';
import { aside, HOLD, inHand, soles, steppedOn, Used } from '../../inside/hand';
import type { Box, Pair } from '../../inside/maker';
import { NOISES, tuneBeat } from '../../inside/noises';
import { Company, type CompanyEar } from '../../inside/company';
import { BEAT, TUNE } from '../../inside/disco';
import { WAVES } from '../../inside/figure';
import type { Place } from '../../inside/maker';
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
import type { Mates } from '../../street/mates/mates';
import type { Pose } from '../../street/mates/track';
import type { Behind } from '../../street/roomHum';
import { Around, slide, type Moved } from '../../street/body';
import type { Walker } from '../../street/walker';
import { openWardrobe } from '../look/open';
import { FURNISH } from '../../home/parts';
import type { HomeThing } from '../../data/homeThings';
import type { HomeRoom } from '../../home/homeRoom';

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
      /** Test builds: another design's room behind that door, so that friends can meet in any of them. */
      pretend?: Pretend;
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
  /** The middle of the floor: where on the canvas. */
  mid: { x: number; y: number };
  /** How much of a party it is, 0 to 1. */
  party: number;
  /** The last beat of the tune, and when (this device's own time, ms). */
  tune: { beat: number; at: number };
  /** `spots`: where on the canvas each of its things is: left, top, right, bottom. */
  toys: {
    name: string;
    kind: string;
    on: boolean;
    /** When it was last set going (this device's own time, ms), as this page has it; 0: it isn't. */
    since: number;
    tread: boolean;
    /** Where to step, if it goes by foot. */
    pads: { x: number; z: number }[];
    /** What is said when another thing is on as well, and the two come to something. */
    both: readonly string[];
    reached: boolean;
    x: number;
    y: number;
    spots: [number, number, number, number][];
  }[];
  people: { name: string; as: string; role: string; pose: string; x: number; y: number }[];
  /** In the mayor's house: what stands about, and where on the canvas its middle is. */
  things: (HomeThing & { at: [number, number] })[];
  hand: string | null;
  /** The toy (its number) that a tap at each spot asked about would set going, or -1. */
  found: number[];
  /** And what it means there besides: whoever is waved to or greeted, a seat, or where in the room it walks to. */
  means: ({ toy: number } | { who: string } | { seat: number } | { floor: [x: number, z: number] | null })[];
  /** The toy that is really at each of those spots (nothing before it), or -1; and the toys that are in use. */
  under: number[];
  inUse: number[];
  said: string | null;
  /** Friends in here, as this page shows them, by their numbers in the city. */
  friends: ({
    id: number;
    name: string;
    state: string;
    seen: number;
    waving: boolean;
    on: { x: number; y: number };
  } & Pose)[];
  /** What the player is at, where they aren't simply on their feet. */
  doing: 'sit' | 'lie' | 'dance' | 'wave' | null;
  /** Everywhere one can sit or lie, whether somebody does, and which toy a finger there is on besides. */
  seats: {
    pose: string;
    at: number[];
    taken: boolean;
    x: number;
    y: number;
    before: { toy: number; far: number } | null;
  }[];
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
type Hand = { toy: number } | { who: string } | { seat: number };
/** What a finger is on as it comes down, and in which room: a toy, somebody (null: a friend), a free seat, or the floor. */
export interface Aim {
  room: Opened;
  it: { toy: number } | { who: InRoom | null } | { seat: number } | { floor: [number, number] | null };
}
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

/** How near a person or a chair is within reach (m); a toy: `hand.ts`. */
const NEAR = 0.95;
/** (A thing on a chair, or somebody by it, comes before the chair.) */
const SEAT = 0.2;
/** How near a seat a finger must be to mean it (px); and where it is on a toy that stands before the seat. */
const ON_SEAT = { touch: 26, mouse: 14, through: 10 };
/** What is no longer in reach keeps its button so long (ms): a finger may be on its way to it. */
const LINGER = 300;
/** A switch a friend has set so short a time ago (ms) was as it had been when this player reached for it. */
const AT_ONCE = 350;
/** A chair tapped while the other thumb walks waits so long (ms) for that thumb to be lifted. */
const LATER = 2500;
/** Said of a chair somebody else was quicker to. */
const TAKEN = ['Too late: somebody’s sitting there now.', 'Taken! It looked like a good one, too.'];
/** How long what somebody sends stands over their head (ms). */
const EMOTE = 3200;
/** Things a friend touched in one word are heard so far apart (s). */
const RUN = 0.05;
/** A beat of the tune is handed to the loudspeaker so long before it is due (ms). */
const AHEAD = 260;

/** The other way round from `faceOf`: a heading for a room's degrees. */
const headingOf = (face: number): number => {
  const a = (face * Math.PI) / 180;
  return Math.atan2(-Math.cos(a), -Math.sin(a));
};

export class RoomStage {
  phase: Phase = 'coming';
  why = '';
  site: Site | null = null;
  opened: Opened | null = null;
  own = false;
  /** This is one of the mayor's own rooms (docs/plans/mayors-house.md): what stands in it can be put elsewhere. */
  home: HomeRoom | null = null;
  view: RoomView | null = null;
  hand: Hand | null = null;
  /** When it was last in reach. */
  private handAt = -Infinity;
  private readonly used = new Used();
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
  /** How many lines there have been. */
  private lines = 0;
  /** Sounds still to come of toys that are on, by the view's clock. */
  private due: { toy: number; at: number; sound: RoomSound; note: number }[] = [];
  /** Out through the door: not until they have come away from it once. */
  private away = false;
  private readonly calm = prefersReducedMotion();
  /** When a friend last set each toy on or off. */
  private readonly theirs = new Map<number, number>();
  /** Friends in the same room, and the line to them; null in a city played alone. */
  company: Company | null = null;
  private met: Mates | null = null;
  private crew = '';
  /** What the player sits or lies on: its number among the room's places. */
  seat: number | null = null;
  dancing = false;
  /** Seconds into a wave; less than nothing: none. */
  private waving = -1;
  /** The last beat of the tune that was played, and when it is heard (page clock, ms). */
  private tune = { beat: 0, at: 0 };
  /** On their way to a seat that was tapped. */
  private sitAt: number | null = null;
  /** A thumb, or a key, has them walking; and a seat that was tapped meanwhile. */
  private steered = false;
  private sitLater: { seat: number; until: number } | null = null;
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
    return 'pretend' in this.to && this.to.pretend
      ? Promise.resolve(pretend(this.to.pretend))
      : 'door' in this.to
        ? siteAt(this.game, this.to.door, n)
        : Promise.resolve(null);
  }

  /** To the door: where there are several bells and none is asked for, those first. */
  async enter(n = 'n' in this.to ? this.to.n : undefined): Promise<void> {
    const ask = ++this.asking;
    this.part();
    this.seat = this.sitAt = null;
    this.dancing = false;
    this.phase = 'coming';
    this.said = this.hand = null;
    this.used.forget();
    this.notify();
    const no = 'door' in this.to && !this.to.pretend ? noEntry(this.game, this.to.door) : null;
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
    const furnish = site?.home && recipe ? await FURNISH.within(8_000) : null;
    if (ask !== this.asking) return;
    if (!site) {
      this.phase = 'shut';
      this.why = no ?? 'Nobody answered the door.';
      this.notify();
      return;
    }
    this.site = site;
    this.own = !!recipe;
    this.home = furnish && new furnish.HomeRoom(this.game, this.homeStage, site, recipe!);
    this.opened = this.home?.open() ?? openSite(site, recipe);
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
    // (Until now the room before this one was still there: whatever was reached for in it is not in here.)
    this.hand = this.said = this.sitAt = this.sitLater = null;
    this.used.forget();
    this.theirs.clear();
    this.on.clear();
    this.greeted.clear();
    this.due = [];
    this.away = false;
    this.gather(site.door);
    if (this.phase === 'coming') this.phase = 'open';
    this.show();
    // A shop's bell, or the latch.
    this.sound(site.kind === 'C' ? 'chime' : 'clunk');
    this.notify();
  }

  /** What the mayor's own room does to this one. */
  private readonly homeStage = ((s: RoomStage) => ({
    get view() {
      return s.view;
    },
    redo: (opened: Opened, was: Carried) => s.redo(opened, was),
    play: (name: RoomSound, note = 0) => s.sound(name, note),
    press: (toy: number) => s.press(toy),
    refit: () => s.refit(),
    settle: () => s.settle(),
    notify: () => s.notify(),
  }))(this);

  /**
   * The same room with something else in it, or somewhere else: whoever is in it stays where they are, and what is on stays
   * on, and a chair that is moved takes whoever sits on it along.
   */
  private redo(opened: Opened, was: Carried): void {
    const { walker, view, said } = this;
    if (!this.site || !walker || !this.opened) return;
    const now = (toy: number) => was.toys.indexOf(toy);
    const { places } = this.opened.ground;
    const seat = this.seat === null ? -1 : samePlace(opened.ground.places, places, this.seat, was);
    if (seat < 0) this.getUp();
    this.opened = opened;
    this.floor = new RoomPlace(opened.ground);
    this.crowd = new Crowd(opened.ground, opened.cast, this.calm);
    const under = [...this.on].map(now).filter((i) => i >= 0);
    this.on.clear();
    for (const i of under) this.on.add(i);
    this.due = this.due.map((d) => ({ ...d, toy: now(d.toy) })).filter((d) => d.toy >= 0);
    if (said && 'toy' in said.over) {
      const toy = now(said.over.toy);
      this.said = toy < 0 ? null : { ...said, over: { toy } };
    }
    this.sitAt = this.sitLater = this.hand = this.stroll = null;
    this.used.forget();
    const set = [...this.theirs].map(([toy, at]) => [now(toy), at] as const);
    this.theirs.clear();
    for (const [toy, at] of set) if (toy >= 0) this.theirs.set(toy, at);
    this.seat = seat < 0 ? null : seat;
    view?.show(opened.built, was.toys);
    this.company?.refurnished(opened, was.toys);
    if (this.home?.arranging) return;
    // (Something stands where they stood: they are on the mat again.)
    if (blocked(opened.ground, walker.x, walker.z, walker.y, BODY.r)) {
      const { start } = opened.ground;
      Object.assign(walker, { x: start.x, z: start.z, vx: 0, vz: 0 });
    }
  }
  /** Things are about to be put about: nobody is on their way anywhere, and nothing is in reach. */
  private settle(): void {
    this.stroll = this.sitAt = this.sitLater = this.hand = this.said = null;
    this.controls.release();
  }
  private refit(): void {
    this.near = 0;
    this.fit();
  }

  // ---- friends in here too

  /** The room as friends know it, in a city that others are in. */
  private gather(n: number): void {
    const { to, game } = this;
    if (!('door' in to) || !game.mates.line) return;
    const { door } = to;
    const room = 'building' in door ? ([0, door.building, n] as const) : ([1, door.civic, n] as const);
    const ear: CompanyEar = {
      toy: (i, on, ago, nth) => {
        if (!this.opened!.built.toys[i]) return;
        this.view!.set(i, on, ago);
        this.theirs.set(i, performance.now());
        this.heard(i, on, ago, nth);
        // (The two of us have done it: that is said on both pages.)
        const words = on && ago < 1 ? this.paired(i) : undefined;
        if (words) this.say({ toy: i }, '', this.next(`pair:${i}`, words.says));
      },
      heard: (what) => {
        if (what === 'wave') game.street?.sounds.play('wave');
        else this.sound(what === 'in' && this.site?.kind === 'C' ? 'chime' : 'clunk');
      },
    };
    this.company = new Company(room, this.opened!, ear, this.calm);
    // (From above, through a building's own card: whoever is in the street or in here is asked for now.)
    game.mates.down();
  }

  /** The line to them, once it is there (or there again), and what they do. */
  private together(now: number, dt: number): void {
    const { company, game } = this;
    if (!company) return;
    const { here } = game.mates;
    if (here !== this.met) {
      this.met?.indoors(null);
      this.met = here;
      here?.indoors(company, this.doorOut());
    }
    company.frame(now, dt, this.pose());
    for (const [who, e] of company.emotes) if (now - e.at > EMOTE) company.emotes.delete(who);
    // Somebody came or went, or has something over their head: the names over them are drawn again.
    const crew =
      [...company.here.values()].map((f) => `${f.key}${f.state}${f.away}${f.at.doing === 'dance'}`).join() +
      [...company.emotes.values()].map((e) => e.at).join();
    if (crew !== this.crew) {
      this.crew = crew;
      this.notify();
    }
  }

  /** Where this door is in the city. */
  private doorOut(): { x: number; y: number; z: number; heading: number } {
    const { world, street } = this.game;
    // (In by its building's card, they never stood at a door.)
    if (street?.indoors.busy) return { ...street.self };
    const door = 'door' in this.to ? this.to.door : { civic: 0 };
    const b = 'building' in door ? world.buildings.get(door.building) : world.civics.get(door.civic);
    return b ? { x: b.x, y: world.ground.h(b.x, b.z), z: b.z, heading: 0 } : { x: 0, y: 0, z: 0, heading: 0 };
  }

  /** The player, as friends are told: on their feet, or where they sit. */
  private pose(): Pose {
    const w = this.walker!;
    const p = this.seatPlace;
    if (p) {
      const [x, y, z] = p.at;
      return { x, y, z, heading: headingOf(p.face), speed: 0, doing: p.pose === 'lie' ? 'lie' : 'sit' };
    }
    const { x, y, z, heading, speed } = w;
    const doing = !w.grounded
      ? 'jump'
      : this.dancing
        ? 'dance'
        : speed < 0.05
          ? 'stand'
          : speed < 3.2
            ? 'walk'
            : 'run';
    return { x, y, z, heading, speed, doing };
  }

  /** "Sam is in here", for one of the doors behind this one. */
  matesAt(n: number): string | null {
    if (!('door' in this.to)) return null;
    const { door } = this.to;
    const { here } = this.game.mates;
    const words =
      'building' in door
        ? here?.hereWords('building', door.building, n)
        : here?.hereWords('civic', door.civic, n);
    return words ?? null;
  }

  /** Out of the room as far as friends know. */
  private part(): void {
    this.met?.indoors(null);
    this.met = this.company = null;
  }

  wave(): void {
    if (this.waving >= 0) return;
    this.waving = 0;
    this.company?.teller.wave();
    this.game.street?.sounds.play('wave');
  }

  dance(): void {
    this.getUp();
    this.stroll = null;
    this.dancing = !this.dancing;
    this.notify();
  }

  private rest(): void {
    this.dancing = false;
    this.notify();
  }

  /** The floor for whoever dances, and the tune; from two of them on the townspeople who stand about join in. */
  private party(dt: number, you: Shown): readonly Shown[] {
    const who = this.dancing ? [{ key: 'you', x: you.at[0], z: you.at[2] }] : [];
    for (const f of this.company?.here.values() ?? [])
      if (f.state === 'in' && !f.away && f.at.doing === 'dance')
        who.push({ key: f.key, x: f.at.x, z: f.at.z });
    const now = performance.now();
    const beats = (this.company?.time(now) ?? Date.now()) / 1000 / BEAT;
    this.view!.dancing(who, dt, beats, this.game.settings.reduceFlashes);
    // (A little before it is due, so that it comes on time whatever a frame takes.)
    const beat = Math.ceil(beats);
    const due = now + (beat - beats) * BEAT * 1000;
    if (who.length && beat !== this.tune.beat && due - now < AHEAD) {
      this.tune = { beat, at: due };
      const play = tuneBeat(beat % TUNE);
      this.game.audio?.playThis('room:tune', (ctx, out, t, v) => play(ctx, out, t, v, 1), due);
    }
    const { shown } = this.crowd!;
    if (who.length < 2) return shown;
    return shown.map((p) => (p.pose === 'stand' && p.build.age > 3 ? { ...p, pose: 'dance' } : p));
  }
  /** Is a friend dancing while this player isn't? */
  get asked(): boolean {
    return (
      !this.dancing && !!this.company && [...this.company.here.values()].some((f) => f.at.doing === 'dance')
    );
  }

  // ---- sitting down

  /** What they sit or lie on. */
  private get seatPlace(): Place | null {
    return this.seat === null ? null : (this.opened?.ground.places[this.seat] ?? null);
  }

  private seatable(i: number): boolean {
    const p = this.opened!.ground.places[i]!;
    if ((p.pose !== 'sit' && p.pose !== 'lie') || p.use === 'baby') return false;
    const near = (q: { at: readonly number[] }) =>
      Math.hypot(q.at[0]! - p.at[0], q.at[2]! - p.at[2]) < 0.3 && Math.abs(q.at[1]! - p.at[1]) < 0.7;
    return !this.crowd?.shown.some(near) && !this.company?.taken(p.at);
  }

  private sit(i: number): void {
    this.stroll = this.sitAt = null;
    // (Free when it was tapped, or offered; somebody has sat down in it on the way.)
    if (!this.seatable(i)) return this.tooLate(i);
    this.seat = i;
    this.dancing = false;
    Object.assign(this.walker!, { vx: 0, vz: 0 });
    this.sound('swish');
    this.notify();
  }

  private tooLate(seat: number): void {
    this.say({ seat }, '', this.next('taken', TAKEN));
  }

  private getUp(): void {
    const p = this.seatPlace;
    if (!p) return;
    this.seat = null;
    this.walker!.heading = headingOf(p.face);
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
    this.part();
    this.said = null;
    this.controls.wait();
    this.to.left?.();
  }

  /** It is over: everything on the graphics chip goes back. */
  leave(): void {
    this.asking++;
    cancelAnimationFrame(this.raf);
    if (this.view) RoomView.giveBack(this.view);
    this.view = this.crowd = this.opened = this.home = null;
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
    // (With the tray out the room has what that leaves, and `Furnish` sees to it. A phone that was turned has the margins
    // of its new side a moment later, and the room went from there into what the buttons leave: as big as a stamp.)
    if (!this.home?.arranging) this.fit();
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
    this.home?.frame(dt);
    if (this.home?.arranging) return this.arrange(now, dt);
    this.walk(dt);
    this.crowd!.step(dt);
    this.look();
    this.together(now, dt);
    const w = this.walker;
    if (this.you.build.outfit!.look !== myLook()) this.you = this.self();
    if (this.waving >= 0 && (this.waving += dt) > WAVES) this.waving = -1;
    const p = this.seatPlace;
    const you: Shown = {
      ...this.you,
      ...(p
        ? { at: p.at, face: p.face, pose: p.pose, walk: 0 }
        : {
            ...{ at: [w.x, w.y, w.z], face: faceOf(w.heading) },
            pose: !w.grounded ? 'jump' : this.dancing ? 'dance' : 'stand',
            walk: w.grounded ? Math.min(1, w.speed / 3.2) : 0,
          }),
      ...{ phase: w.gone, wave: this.waving },
    };
    this.shownYou = you;
    const town = this.party(dt, you);
    this.view.setPeople([...town, ...(this.company?.shown ?? []), you]);
    this.view.follow(you.at[0], you.at[2]);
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

  /** Things are being put about: nobody walks, and the thumb is the tray's. */
  private arrange(now: number, dt: number): void {
    this.together(now, dt);
    this.view!.setPeople(this.company?.shown ?? []);
    this.view!.draw(now);
    this.shownYou = null;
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
    if (controls.took('wave')) this.wave();
    // (Away is up the picture, right is right of it, whichever way the room is turned.)
    const ahead = Math.PI / 2 - view.yaw;
    const ask = controls.steps(this.carry?.yaw(ahead) ?? ahead);
    this.steered = ask.x * ask.x + ask.z * ask.z > 0.0025;
    if (this.steered) this.stroll = this.sitAt = null;
    else if (this.sitLater) {
      const { seat, until } = this.sitLater;
      this.sitLater = null;
      if (performance.now() < until) this.goTo(ground.places[seat]!.at, seat);
    } else if (this.stroll) {
      const go = this.stroll.ask(w, dt);
      if (go) Object.assign(ask, go);
      else {
        this.stroll = null;
        if (this.sitAt !== null) this.sit(this.sitAt);
      }
    }
    if (ask.jump || ask.x || ask.z) {
      this.getUp();
      // (Only the dance is over: whoever has tapped the floor or a chair is on their way there.)
      if (this.dancing) this.rest();
    }
    // (Of two who sat down in one place at once, one gets up.)
    const p = this.seatPlace;
    if (p && this.company?.taken(p.at, true)) {
      const seat = this.seat!;
      this.getUp();
      this.tooLate(seat);
    }
    if (this.seatPlace) return void w.led(w, 0, dt);
    this.makeRoom(dt);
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

  /** Two friends in one place: this player makes room, but never into a chair or a wall. */
  private makeRoom(dt: number): void {
    const w = this.walker!;
    const go = this.company?.apart(this.pose(), dt);
    if (!go) return;
    this.around.gather(this.floor!, w.x, w.z, BODY.r + 0.3, w.y + BODY.step, w.y + BODY.tall);
    slide(this.around, w, go.x, go.z, BODY.r, this.moved);
    Object.assign(w, { x: this.moved.x, z: this.moved.z });
  }
  private readonly around = new Around();
  private readonly moved: Moved = { x: 0, z: 0, nx: 0, nz: 0, hit: false };

  /** What is underfoot, what is within reach, and who. */
  private look(): void {
    const { built, ground } = this.opened!;
    const w = this.walker!;
    if (this.seat !== null) return this.reach({ seat: this.seat });
    // (Told of as a tap is: what goes for one goes for all, whoever's foot it was.)
    for (const i of steppedOn(built.toys, this.on, w)) this.use(i, false);
    // The nearest of all, by the way they look: things first. (What they have in hand stays, if it is a near thing.)
    const had = this.hand;
    const used = this.used.at(w);
    const toy =
      used >= 0
        ? { toy: used, far: -Infinity }
        : inHand(built.toys, ground, w, had && 'toy' in had ? had.toy : -1);
    let hand: Hand | null = toy && { toy: toy.toy };
    let least = toy?.far ?? Infinity;
    for (const p of this.crowd!.shown) {
      const d = Math.hypot(p.at[0] - w.x, p.at[2] - w.z) - 0.2;
      if (Math.abs(p.at[1] - w.y) > 1 || d > NEAR) continue;
      const held = had && 'who' in had && had.who === p.key;
      const far = d + aside(w, p.at[0], p.at[2]) - (held ? HOLD : 0);
      if (far < least) [hand, least] = [{ who: p.key }, far];
      if (!this.greeted.has(p.key) && !this.said && this.away && d < 0.7) this.greet(p);
    }
    ground.places.forEach((p, i) => {
      const d = Math.hypot(p.at[0] - w.x, p.at[2] - w.z) - 0.3 + SEAT;
      if (d >= NEAR || Math.abs(p.at[1] - w.y) >= 1.2 || !this.seatable(i)) return;
      const held = had && 'seat' in had && had.seat === i;
      const far = d + aside(w, p.at[0], p.at[2]) - (held ? HOLD : 0);
      if (far < least) [hand, least] = [{ seat: i }, far];
    });
    this.reach(hand);
  }

  private reach(hand: Hand | null): void {
    const now = performance.now();
    if (hand) this.handAt = now;
    else if (this.hand && now - this.handAt < LINGER) return;
    if (JSON.stringify(hand) === JSON.stringify(this.hand)) return;
    this.hand = hand;
    this.notify();
  }

  /** The city's clock goes on out there: the light with it, and on the hour, whoever is in. */
  private time(): void {
    const { site, view } = this;
    if (!site || !view || ('pretend' in this.to && this.to.pretend)) return;
    if (this.phase === 'open' && 'door' in this.to && burns(this.game, this.to.door)) {
      // (Nobody is ever hurt: they are out on the pavement before it is more than warm.)
      const words = 'Phew, warm in there! Everybody’s out.';
      if (this.game.street) this.game.street.say(words);
      else this.game.toast(words);
      return this.onOut();
    }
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

  /**
   * What a finger that has just come down is on, for its tap: by the time it is lifted the picture may have gone on under
   * it, as they walk with the other thumb, and what they saw when they put it there is what they meant.
   */
  aim(x: number, y: number, touch: boolean): Aim | null {
    const { view, crowd, opened } = this;
    // (While the next room is on its way the last one is no longer there to be tapped: "Knock, knock…")
    if (this.phase !== 'open' || !view || !crowd || !opened) return null;
    const it = this.meant(x, y, touch);
    if (it && 'who' in it) return { room: opened, it: { who: crowd.shown[it.who] ?? null } };
    return { room: opened, it: it ?? { floor: view.floorAt(x, y) } };
  }

  /** A tap or a click at a spot of the canvas: what is there answers, or the player walks to it. */
  tap(x: number, y: number, touch: boolean, aim = this.aim(x, y, touch)): void {
    const { opened } = this;
    if (this.phase !== 'open' || !opened) return;
    // (Put down while another room was here: it is this one's now.)
    if (aim?.room !== opened) aim = this.aim(x, y, touch);
    if (!aim) return;
    const { it } = aim;
    if ('toy' in it) return this.use(it.toy);
    // (One of the friends: one waves to them.)
    if ('who' in it) return it.who ? this.greet(it.who) : this.wave();
    const seat = 'seat' in it ? it.seat : null;
    this.sitLater = seat !== null && this.steered ? { seat, until: performance.now() + LATER } : null;
    if (seat !== null) return this.steered ? undefined : this.goTo(opened.ground.places[seat]!.at, seat);
    const at = 'floor' in it ? it.floor : null;
    if (at) this.goTo([at[0], 0, at[1]], null);
  }

  /** On their own feet to a spot of the floor, or to a seat and down on it. */
  private goTo(to: readonly [number, number, number], seat: number | null): void {
    const { ground } = this.opened!;
    const w = this.walker!;
    const go = (near?: number) => wayTo(ground, [w.x, w.y, w.z], to, BODY.r, near);
    // (Into a pond, or behind a counter: as near as they get. Beyond the walls there is nowhere to go.)
    const way = go() ?? (seat === null && insidePlan(ground.walls, to[0], to[2]) ? go(Infinity) : null);
    if (!way) {
      if (seat !== null) this.say({ seat }, '', 'There’s no way round to that one.');
      return;
    }
    this.getUp();
    this.stroll = new Stroll(way.slice(1));
    this.sitAt = seat;
  }

  /** What a finger at a spot of the canvas means: a toy, somebody, a free seat; or (null) the floor. */
  private meant(
    x: number,
    y: number,
    touch: boolean,
  ): { toy: number } | { who: number } | { seat: number } | null {
    const hit = this.view!.pick(x, y, touch ? 24 : 7);
    if (hit && 'who' in hit) return hit;
    // A chair behind a toy: whichever the finger is nearer the middle of. (On the toy itself, the chair only at its very
    // middle: a finger on one end of the see-saw used to walk its player off to a chair a metre behind it, and to
    // whoever was waiting at the other end nothing had happened.)
    const by = touch ? ON_SEAT.touch : ON_SEAT.mouse;
    const seat = this.seatAt(x, y, hit ? Math.min(by, hit.far, hit.on ? ON_SEAT.through : by) : by);
    return seat === null ? hit : { seat };
  }

  /** The free seat a finger is on, or null. */
  private seatAt(x: number, y: number, by: number): number | null {
    let [best, least] = [null as number | null, by];
    this.opened!.ground.places.forEach((p, i) => {
      const [a, b] = this.view!.toScreen(p.at[0], p.at[1] + 0.1, p.at[2]);
      const d = Math.hypot(a - x, b - y);
      if (d < least && this.seatable(i)) [best, least] = [i, d];
    });
    return best;
  }

  /** The thing in reach, by its button or a key. */
  act(): void {
    const { hand } = this;
    if (!hand || this.phase !== 'open') return;
    if ('seat' in hand) return this.seat === null ? this.sit(hand.seat) : this.getUp();
    if ('toy' in hand) {
      this.used.use(hand.toy, this.walker!);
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

  /**
   * A toy has just been set on or off, by this player or a friend: its sound, and those that follow while it is on.
   * `ago`: it has been going for so long (s) where they are, so what was heard before then isn't heard now. `nth`: so many
   * were touched just before it: one after the other, a tune stays a tune.
   */
  private heard(i: number, on: boolean, ago = 0, nth = 0): void {
    const toy = this.opened!.built.toys[i]!;
    this.due = this.due.filter((d) => d.toy !== i);
    if (!ago && on && nth > 0)
      this.due.push({ toy: i, at: this.view!.time + nth * RUN, sound: toy.sound, note: toy.note ?? 0 });
    else if (!ago) this.sound(toy.sound, toy.note);
    if (on)
      for (const [sound, after, note = 0] of toy.then ?? [])
        if (after >= ago) this.due.push({ toy: i, at: this.view!.time + after - ago, sound, note });
    if (on && ago < 1)
      for (const [sound, after, note = 0] of this.paired(i)?.then ?? [])
        this.due.push({ toy: i, at: this.view!.time + after, sound, note });
  }

  /** What it comes to together with another thing, if that is on as well. */
  private paired(i: number): Pair | undefined {
    const { pair } = this.opened!.built.toys[i]!;
    return pair && this.view!.toys[pair.with]?.on ? pair : undefined;
  }

  /** On or off, for everybody in here. */
  private press(i: number): boolean {
    const on = this.view!.press(i);
    this.heard(i, on);
    this.company?.touched(i, on);
    return on;
  }
  private use(i: number, aloud = true): void {
    const toy = this.opened!.built.toys[i]!;
    if (this.home?.tapped(toy.name)) return;
    // (Two who reach for one switch at once have pressed it once, though the other's word was here a moment before this
    // finger: else the light went on and off again, and neither had what they wanted.)
    const theirs = toy.kind === 'switch' && performance.now() - (this.theirs.get(i) ?? -Infinity) < AT_ONCE;
    this.theirs.delete(i);
    const on = theirs ? this.view!.toys[i]!.on : this.press(i);
    const both = on ? this.paired(i) : undefined;
    // (By foot nothing is said, but for what two have done together.)
    if (both) this.say({ toy: i }, '', this.next(`pair:${i}`, both.says));
    else if (toy.says.length && (on || toy.kind === 'once') && aloud)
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
    this.said = { over, title, text, n: ++this.lines };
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
    if ('seat' in hand)
      return this.seat !== null
        ? 'Get up'
        : this.opened.ground.places[hand.seat]!.pose === 'lie'
          ? 'Lie down'
          : 'Sit down';
    if ('toy' in hand) {
      if (this.dresses(hand.toy)) return 'Change clothes';
      const { name } = this.opened.built.toys[hand.toy]!;
      return name[0]!.toUpperCase() + name.slice(1);
    }
    const p = this.crowd?.shown.find((q) => q.key === hand.who);
    return p ? `Talk to ${p.guest.person.first}` : null;
  }

  /**
   * The toys that words must keep clear of: what they are about, what goes with it, and whatever else somebody has just
   * set going. (A lamp that is on may be on for days: it is in nobody's way.)
   */
  get inUse(): Set<number> {
    const { view, opened, said } = this;
    const out = new Set<number>();
    if (!view || !opened) return out;
    opened.built.toys.forEach((t, i) => {
      const about = said && 'toy' in said.over && said.over.toy === i;
      if (about || (t.kind === 'once' && view.toys[i]!.on && view.toys[i]!.touched)) out.add(i);
    });
    return out;
  }
  /** Where on the canvas everybody is, the player as well: four numbers each. */
  get bodies(): Float32Array {
    const { view } = this;
    const all = [...this.people, ...(this.company?.shown ?? []), ...(this.shownYou ? [this.shownYou] : [])];
    const out = new Float32Array(all.length * 4);
    all.forEach((p, i) => {
      const [x, y, z] = p.at;
      const tall = p.pose === 'lie' ? 0.5 : p.pose === 'sit' ? 1.1 : 1.6;
      out.set(view!.frameOf([x - 0.24, y, z - 0.24], [x + 0.24, y + tall, z + 0.24]), i * 4);
    });
    return out;
  }
  /** Where everything in use is about to be while the words are read; and the parts of the canvas such boxes are in. */
  coming(): { toys: Float32Array; rest: Float32Array } {
    return (
      this.view?.coming(this.inUse, SAID / 1000) ?? { toys: new Float32Array(), rest: new Float32Array() }
    );
  }
  framesOf(corners: Float32Array): Float32Array {
    return this.view?.framesOf(corners) ?? new Float32Array();
  }
  get eye(): Readonly<{ x: number; y: number; z: number }> {
    return this.view?.eye ?? { x: 0, y: 0, z: 0 };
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
    if ('seat' in h) {
      const { at } = opened.ground.places[h.seat]!;
      return view.toScreen(at[0], at[1] + 0.4, at[2]);
    }
    const p = crowd.shown.find((q) => q.key === h.who);
    const small = p && p.guest.person.age < 12 ? 0.78 : 1;
    const q = p ?? (h.who === 'you' ? this.shownYou : this.company?.shown.find((o) => o.key === h.who));
    if (!q) return null;
    const hat = p ? 0 : 0.16;
    const tall = q.pose === 'lie' ? 0.75 : (q.pose === 'sit' ? 1.02 : 1.52) + hat;
    return view.toScreen(q.at[0], q.at[1] + tall * small, q.at[2]);
  }
  private shownYou: Shown | null = null;

  get people(): InRoom[] {
    return this.crowd?.shown ?? [];
  }

  /** Under the name: whose it is, or that nobody is in, and when they will be. */
  get underName(): string {
    const { site } = this;
    if (!site) return '';
    if (site.home) return site.home.room ? 'Upstairs' : (site.where ?? '');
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
    const before = (seat: number) => {
      const p = at({ seat });
      const hit = view?.pick(p.x, p.y, 24);
      return hit && 'toy' in hit ? { toy: hit.toy, far: hit.far } : null;
    };
    const start = opened?.ground.start;
    const mat = (start && view?.toScreen(start.x, 0, start.z)) ?? [0, 0];
    const mid = view?.toScreen(0, 0, 0) ?? [0, 0];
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
      mid: { x: Math.round(mid[0]), y: Math.round(mid[1]) },
      party: view?.party ?? 0,
      things: this.home?.seen() ?? [],
      tune: { beat: this.tune.beat, at: performance.timeOrigin + this.tune.at },
      toys: (opened?.built.toys ?? []).map((t, i) => {
        const m = opened!.ground.toys[i]!;
        const p = view?.toScreen(m.x, m.y, m.z) ?? [0, 0];
        return {
          name: t.name,
          kind: t.kind,
          on: !!view?.toys[i]?.on,
          since: view?.toys[i]?.on
            ? performance.timeOrigin + performance.now() - view.toys[i]!.since * 1000
            : 0,
          tread: !!t.tread,
          pads: t.tread
            ? soles(t).map((b) => ({ x: (b.min[0] + b.max[0]) / 2, z: (b.min[2] + b.max[2]) / 2 }))
            : [],
          both: t.pair?.says ?? [],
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
        const it = view && opened ? this.meant(x, y, true) : null;
        return it && 'toy' in it ? it.toy : -1;
      }),
      means: finger.map(([x, y]) => {
        const it = this.aim(x, y, true)?.it ?? { floor: null };
        if ('who' in it) return { who: it.who?.key ?? '' };
        const to = 'floor' in it ? it.floor : null;
        return to && !insidePlan(opened!.ground.walls, ...to) ? { floor: null } : it;
      }),
      under: finger.map(([x, y]) => {
        const hit = view?.under(x, y);
        return hit && 'toy' in hit ? hit.toy : -1;
      }),
      inUse: [...this.inUse],
      said: this.said?.text ?? null,
      friends: [...(this.company?.here.values() ?? [])].map((f) => ({
        ...f.at,
        ...{ id: f.of.id, name: this.met?.name(f.of.id) ?? '', state: f.away ? 'away' : f.state },
        ...{ seen: f.seen, waving: f.wave >= 0, on: at({ who: f.key }) },
      })),
      doing: this.seatPlace
        ? this.seatPlace.pose === 'lie'
          ? 'lie'
          : 'sit'
        : this.waving >= 0
          ? 'wave'
          : this.dancing
            ? 'dance'
            : null,
      seats: (opened?.ground.places ?? []).flatMap((p, i) =>
        p.pose === 'sit' || p.pose === 'lie'
          ? [{ pose: p.pose, at: [...p.at], taken: !this.seatable(i), ...at({ seat: i }), before: before(i) }]
          : [],
      ),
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
