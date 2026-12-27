import { doorOf, doorstep, type StreetDoor } from './doors';
import type { NearBuilding } from './cityPlace';
import { Carry } from './controls';
import { INSIDE } from '../ui/parts';
import { humOf, type Behind } from './roomHum';
import type { Followed } from './shoulder';
import type { Street } from './street';
import type { Ride } from '../home/ride';
import { WALK } from './walker';

/** Somewhere to stand, and the way they face there. */
interface Spot {
  x: number;
  y: number;
  z: number;
  heading: number;
}

/** How fast they go through a door (m/s), and how long it takes at the least and the most (s). */
const THROUGH = 3.2;
const LONG = { least: 0.18, most: 0.75, climb: 0.9 };
/** Seconds before they knock again, and before they give up, while the rooms' part of the game is on its way. */
const KNOCK = 0.7;
const GIVE_UP = 10;
/** How far round from straight ahead the camera may look as they come out (radians), and how much room it wants (m). */
const TURNS = [0, 0.5, -0.5, 0.85, -0.85, 1.15, -1.15];
const ROOM = 2.5;
/** Which way the camera looks at whoever comes down the mayor's slide: from the garden, back up at the house. */
const FROM_BELOW = Math.PI * 0.8;
/** How far before the sill they stop to knock (m). */
const BEFORE = 0.3;

/** A few steps that are taken for them: to a door, or out of one. */
export class Led {
  private t = 0;
  private readonly from: Spot;
  private readonly long: number;
  /** How far up it is, where that is more than a step: a lot's wall, which they hop on to first of all (`doorUp`). */
  private readonly climb: number;

  constructor(
    from: Readonly<Spot>,
    private readonly to: Readonly<Spot>,
  ) {
    const { x, y, z, heading } = from;
    this.from = { x, y, z, heading };
    this.climb = to.y - y > WALK.step ? to.y - y : 0;
    this.long = this.climb ? LONG.climb : Math.max(LONG.least, Math.min(LONG.most, this.far / THROUGH));
  }

  private get far(): number {
    return Math.hypot(this.to.x - this.from.x, this.to.z - this.from.z);
  }
  get done(): boolean {
    return this.t >= this.long;
  }
  get climbs(): boolean {
    return this.climb > 0;
  }

  /** `dt` seconds on: where they are, which way they face, how fast they go. */
  on(dt: number): Spot & { speed: number } {
    this.t = Math.min(this.long, this.t + dt);
    const t = this.t / this.long;
    const { from, to, climb } = this;
    // (Up and over the edge before they are off towards the door.)
    const k = climb ? t * t : t;
    const up = climb ? Math.sin(Math.min(1, t / 0.45) * (Math.PI / 2)) : t;
    const hop = climb ? Math.sin(Math.min(1, t / 0.6) * Math.PI) * 0.35 : 0;
    const turn = Math.atan2(Math.sin(to.heading - from.heading), Math.cos(to.heading - from.heading));
    return {
      ...{
        x: from.x + (to.x - from.x) * k,
        y: from.y + (to.y - from.y) * up + hop,
        z: from.z + (to.z - from.z) * k,
      },
      heading: from.heading + turn * Math.min(1, k * 2.2),
      speed: this.done ? 0 : this.far / this.long,
    };
  }
}

/**
 * The player at a door of the city, behind it, and out of it again. While they are in a room the street rests as they
 * left it: a job, a parked car, whoever was near. The place of the door is remembered, not the building: whatever
 * becomes of that meanwhile, they come out where they went in.
 */
export class Indoors {
  /** On the pavement; walking to a door or waiting at it; behind it; walking out of it. */
  phase: 'out' | 'at' | 'in' | 'leaving' = 'out';
  private door: StreetDoor | null = null;
  private steps: Led | Ride | null = null;
  private ask: (() => void) | null = null;
  /** A key held as they came out goes on meaning "away from the door" until it is let go of. */
  carry: Carry | null = null;

  constructor(
    private readonly s: Street,
    /** Is the rooms' part of the game here? (Asked for as they come near a door.) */
    private readonly ready: () => boolean = () => !!INSIDE.here,
  ) {}

  /** Is the street not the player's to walk in just now? */
  get busy(): boolean {
    return this.phase !== 'out';
  }
  /** Are they at a door or behind it: what is over the street is out of the way? */
  get away(): boolean {
    return this.phase === 'at' || this.phase === 'in';
  }

  /** Are they on their behind, on the mayor's slide? */
  get slides(): boolean {
    return this.phase === 'leaving' && !!this.steps && 'sits' in this.steps && this.steps.sits;
  }

  /** `n`: which of its homes, for somebody who knows; or the bells are looked at first, where there are several. */
  enter(b: NearBuilding, door: number, n?: number): void {
    const { s } = this;
    const { game, walker } = s;
    const way = s.place.doors(b)[door];
    if (!way || this.busy || s.car || !s.live) return;
    const on = doorOf(b);
    const no = s.shut(b);
    if (no) {
      s.on('knock');
      return s.say(no);
    }
    if (game.mates.here?.hiding) return s.say('No hiding indoors!');
    this.phase = 'at';
    this.waited = 0;
    void INSIDE.load();
    this.door = way;
    s.on('knock');
    const to = {
      ...{ x: way.x + Math.cos(way.out) * BEFORE, y: way.y, z: way.z + Math.sin(way.out) * BEFORE },
      heading: way.out + Math.PI,
    };
    this.steps = new Led(walker, to);
    if (this.steps.climbs) s.on('jump');
    this.ask = () =>
      game.goInside({
        ...{
          door: on,
          controls: s.controls,
          name: s.nameOf(b),
          ...(n === undefined ? { bells: true } : { n }),
        },
        entered: (room) => this.entered(room),
        left: () => this.back(),
        heard: (what, how) => s.on(what, how, 'wood'),
      });
    game.drawNow();
  }

  /** A room is open: they are behind the door, and the street waits for them. (Or they have gone on to the next one.) */
  private entered(room: Behind): void {
    if (this.phase === 'at' || this.phase === 'in') this.s.sounds.room(humOf(room));
    if (this.phase !== 'at') return;
    this.phase = 'in';
    this.steps = null;
    this.s.game.drawNow();
  }

  /** Out of it (`RoomOpening.left`): a step or two away from the door, back to it. */
  private back(): void {
    const { s, door } = this;
    const { game, place, walker, view } = s;
    // (Nobody came to the door: they stand at it still.)
    if (this.phase === 'at') return this.over();
    if (this.phase !== 'in' || !door) return;
    s.rested();
    s.sounds.room(null);
    if (this.slideOut()) return;
    place.look(door.x, door.z);
    const at = doorstep(place, door, WALK.r);
    const here = { x: door.x, y: at?.y ?? door.y, z: door.z, heading: door.out };
    this.eyes = at && { ...at, speed: 0 };
    this.carry = new Carry(s.controls, door.out);
    this.phase = 'leaving';
    if (at) {
      this.steps = game.lessMotion ? null : new Led(here, at);
      Object.assign(walker, this.steps ? here : at, { vx: 0, vz: 0, vy: 0, grounded: true });
    } else walker.put(place, here.x, here.z, here.y + 0.5, here.heading);
    if (this.eyes) this.lookOut(this.eyes);
    else view.set(walker, false);
    if (!this.steps) this.over();
    s.sounds.play('doorShut');
  }

  /** Out of the mayor's bedroom window (docs/plans/mayors-house.md), if that is the way they left. */
  private slideOut(): boolean {
    const { s } = this;
    const way = s.game.home.way();
    if (!way) return false;
    const { ride } = way;
    const { end } = ride;
    s.place.look(end.x, end.z);
    ride.onLand = () => {
      way.landed();
      s.on('land', 4);
      if (ride.wet) s.game.audio?.play('splash');
    };
    const { heading } = end;
    this.eyes = end;
    this.carry = new Carry(s.controls, heading + FROM_BELOW);
    this.phase = 'leaving';
    this.steps = ride;
    // (A walker's speed is its own to say.)
    const { speed: _, ...at } = s.game.lessMotion ? end : ride.on(0);
    Object.assign(s.walker, at, { vx: 0, vz: 0, vy: 0, grounded: true });
    s.view.set({ ...end, heading: heading + FROM_BELOW }, false);
    if (s.game.lessMotion) this.over();
    return true;
  }

  /** The camera over their shoulder, or, with the wall at its back, turned along it until there is room for it. */
  private lookOut(who: Followed): void {
    const { view, place } = this.s;
    let [best, far] = [0, -1];
    for (const turn of TURNS) {
      view.set({ ...who, heading: who.heading + turn }, false);
      view.follow(place.still, who, 0);
      if (view.distance > far + 0.3) [best, far] = [turn, view.distance];
      if (far > ROOM) break;
    }
    view.set({ ...who, heading: who.heading + best }, false);
  }
  /** Where the camera looks while they walk out: at the spot they will stand on. */
  eyes: Followed | null = null;

  /** They are wanted in the street at once (a race begins). */
  drop(): void {
    if (!this.busy) return;
    const was = this.phase;
    this.over();
    if (was === 'in') this.s.rested();
    this.s.game.comeOut();
  }

  private over(): void {
    this.phase = 'out';
    this.s.sounds.room(null);
    this.door = this.steps = this.ask = this.eyes = null;
    this.s.game.drawNow();
  }

  /** Their steps to a door and out of one. False: the player walks for themselves. */
  frame(dt: number): boolean {
    if (this.phase === 'out') return false;
    const { walker } = this.s;
    const { steps } = this;
    if (steps && !steps.done) {
      const at = steps.on(dt);
      walker.led(at, at.speed, dt);
      return true;
    }
    walker.led(walker, 0, dt);
    if (this.phase === 'leaving') this.over();
    else if (this.ask && !this.ready()) this.waitFor(dt);
    else if (this.ask) {
      const { ask } = this;
      this.ask = null;
      ask();
      // (Something else is in front: a card that must be answered.)
      if (this.s.game.screen !== 'inside') this.over();
    }
    return true;
  }
  /** The rooms are still on their way (a first visit, a slow line): not a word at first, and not for ever. */
  private waitFor(dt: number): void {
    const was = this.waited;
    this.waited += dt;
    if (was < KNOCK && this.waited >= KNOCK) this.s.say('Knock, knock…');
    if (this.waited < GIVE_UP) return;
    this.s.say('Nobody has come to the door yet. Try again soon.');
    this.over();
  }
  private waited = 0;
}
