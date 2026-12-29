import type { Group, PerspectiveCamera } from 'three';
import type { ComponentType } from 'preact';
import type { Game } from '../game';
import type { Stranger } from '../render/roadFlow';
import type { OwnCar } from './cars';
import type { CityPlace, NearBuilding } from './cityPlace';
import { coasters } from './coasters';
import { dig } from './dig/part';
import { home } from './home/part';
import { garagePart } from './garagePart';
import { highPart } from './highPart';
import { jobs } from './jobs/jobs';
import { mates } from './mates/part';
import type { StreetSelf } from './self';
import { ear } from './ear';
import type { Bus, StreetSound } from './sound';
import type { StreetEvent } from './street';

/**
 * How anything else joins in down in the street (jobs, friends, more to drive) without `street.ts` knowing of it: a
 * part is made when the player comes down and put away when they go back up. Add yours to `PARTS` below.
 */
export type MakePart = (street: StreetHost) => StreetPart;

export interface StreetPart {
  /** Every frame once the player has moved, before the city is drawn (`dt` in seconds of real time). */
  frame?(dt: number): void;
  /** Several times a second: something to do here, for the button over the thumb; null when there is nothing. */
  offer?(): Offer | null;
  /** The same for somebody who sits beside a friend (`StreetHost.guest`), who is offered nothing else from there. */
  aboard?(): Offer | null;
  /** What a friend who rides along with the player must know of this, in whole numbers (`StreetPlace.j`); null: nothing. */
  tells?(): number[] | null;
  /** The friend whose car the player sits in says that of theirs; null: they are along with nobody any more. */
  hears?(of: readonly number[] | null): void;
  /** Instead of `frame`, while they are in a room and the street waits: what goes on by itself falls silent. */
  indoors?(dt: number): void;
  /** Something happened to the player: a step, a horn, a bump (`StreetEvent`; `how` is how hard, or how many). */
  heard?(what: StreetEvent, how?: number): void;
  /** A race or hide and seek with friends begins, and they are in it: what they were at by themselves is over. */
  called?(): void;
  /** Why nobody goes in at a building just now, in a few words; null: nothing of this part's is in the way. */
  shut?(b: NearBuilding): string | null;
  /** Is where they stand no place for a car to come to? */
  noCar?(): boolean;
  /** Does it show the player a way to go now, with arrows on the road? (`firsts.ts` says so the first time.) */
  showsWay?(): boolean;
  /** Drawn over the view, between the two top corners: keep it small, and under 44 px high on a phone. */
  View?: ComponentType<{ street: StreetHost }>;
  /** The player goes back up: take down whatever isn't in `scene` (that goes by itself, but dispose of what you made). */
  dispose?(): void;
}

/** A part has the view to itself for a while, and the player's hands with it: they are bent over something. */
export interface Lens {
  /** Every frame, once the street has put the camera where it would have it: move it, but bring it back to leave. */
  aim(camera: PerspectiveCamera, dt: number): void;
  /** Over the view, in place of the street's buttons. */
  readonly View: ComponentType<{ street: StreetHost }>;
  /** Escape, or the browser's Back. */
  leave(): void;
  /** Where a friend who stands at (x, z) is drawn meanwhile, not to be in the way of it; null: nowhere. */
  past?(x: number, z: number): { x: number; z: number } | null;
}

/** Somewhere they stay put: on a chair, behind a counter. They walk off, or jump up, and it is over. */
export interface Stay {
  /** Where their feet's zero is, and the way they look. (Sitting, their hips are `BODY.hip` over it.) */
  x: number;
  y: number;
  z: number;
  heading: number;
  sits: boolean;
  /** Where they stand when they get up, if that isn't there. */
  out?: { x: number; z: number };
  /** They are up. */
  up?(): void;
}

/** A button that shows while the player is near something: the nearest offer has it. */
export interface Offer {
  /** One or two words: "Go in", "Pick up". */
  label: string;
  /** What it is, under that, smaller: a building's name. */
  note?: string;
  /** How far off it is (m): the nearest is shown. */
  away: number;
  go(): void;
}

/** A friend's car, for as long as the player sits in it (`mates/along.ts`): where it is and what they do there. */
export interface Lift {
  /** As this page shows it; null: it has gone from under them. */
  readonly car: OwnCar | null;
  /** Which of its places is theirs (`OwnCar.places`). */
  readonly seat: number;
  /** A moment on. Where the car is now, and how fast; null: there is no riding with them any more, and why has been said. */
  ride(dt: number): Readonly<{ x: number; y: number; z: number; heading: number; speed: number }> | null;
  /** Their own horn, and a wave. */
  toot(): void;
  wave(): void;
  /** They have got out. */
  over(): void;
}

/** What a part is given of the street. */
export interface StreetHost {
  readonly game: Game;
  /** The player, as they are now: read it, never write it. */
  readonly self: Readonly<StreetSelf>;
  /** Put your meshes in here (the city's own metres). */
  readonly scene: Group;
  /** The ground, the walls and what stands about, for anything of yours that walks or drives. */
  readonly place: CityPlace;
  /** The car they are in; null on foot. */
  readonly car: OwnCar | null;
  /** The friend's car they sit in, who drives it; null: in nobody's. (`car` is null then.) */
  readonly guest: Lift | null;
  /** Are they on its brake, still rolling forward? */
  readonly braking: boolean;
  /** That car is in the air just now, on its way over something or round: nothing to offer until it is down. */
  readonly aloft: boolean;
  /** Put them at the wheel of a car you made (`OwnCar`), with the hop. */
  board(car: OwnCar): void;
  /** Set by a part that wants the view to itself, and null again when it is done with it. */
  lens: Lens | null;
  /** Turn the car they drive into another you made: in its place, as fast as it goes. Theirs is gone for good. */
  swap(car: OwnCar): void;
  /** A body the traffic must brake for and the player bumps into, until the function it returns is called. Move it freely. */
  inTheWay(body: Stranger & { y: number }): () => void;
  /** The street's sounds, by name: `sounds.play('coins')` (docs/plans/street-sounds.md). */
  readonly sounds: StreetSound;
  /** Where to play a sound of your own making, or null (muted, or nothing touched yet). */
  sound(): Bus | null;
  /** A few words over the view for a moment ("Delivered!"). */
  say(words: string): void;
  /** On foot: put down there, turned that way, with the view behind them (a hole got bigger under them). */
  setDown(at: { x: number; z: number; facing: number }): void;
  /** On foot: they are to stay there until they walk off or jump up; null: up with them. */
  settle(at: Stay | null): void;
  /** Where they stay just now. */
  readonly stay: Stay | null;
  /** Through one of a building's doors (`place.doors`), on foot; a knock, where nobody can go in. */
  enter(b: NearBuilding, door: number): void;
  /** Why nobody can go in at a building just now, in a few words, or null: come in. */
  shut(b: NearBuilding): string | null;
  /** They stand by lamps after dark: how much those light them (0: as the night has them; on foot only). */
  lamplight(on: number): void;
  /** What a building is called. */
  nameOf(b: NearBuilding): string;
  /** The design it wears, if it wears one. */
  designOf(b: NearBuilding): string | null;
}

/** Everything that joins in, in the order it is asked. (The dig hears of all friends' hands that nobody before it wanted.) */
export const PARTS: MakePart[] = [ear, garagePart, jobs, mates, coasters, highPart, home, dig];
