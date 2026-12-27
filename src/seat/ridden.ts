import type { Group, PerspectiveCamera, Scene, Vector3 } from 'three';
import type { SeatSounds } from '../audio/seatSounds';
import type { Look } from '../look/look';
import type { Person } from '../look/person';
import type { Sitter } from './crew';
import type { Eyes } from './eyes';
import type { Hands } from './hands';
import type { Driven } from './rides/wheels';
import type { Turn } from './turns';

/**
 * What a seat needs to know of the ride it is on (docs/plans/theme-park.md, "The other rides, sat in"): one of these for
 * every kind. The seat itself (`seat.ts`) has the player, their friends, the time and the camera; the ride has
 * everything that goes round, where its people sit in it, and what there is to see, hear and say on the way.
 */

/** Everybody on a ride at a moment of it. */
export interface Aboard {
  all: readonly Sitter[];
  /** Seconds into the round (0: it stands there). */
  t: number;
  /** Since the last time (s; 0: at once), and what waves and sways go by (s). */
  dt: number;
  time: number;
  /** The player's own seat, if this is their ride; and is it seen from there? */
  mine?: number;
  eyes?: boolean;
  /** It is on its way round. */
  out?: boolean;
  /** When it left, since when the player is on it and what they did with their hands (`turns.ts`; the friends' clock, ms). */
  left?: number;
  told?: { since: number; turns: readonly Turn[] } | undefined;
}

/** The part of a ride that carries people, drawn with those who sit in it, in the ride's own metres. */
export interface Carrier {
  readonly group: Group;
  /** It goes under the open sky: a friend who comes or leaves meanwhile does so by balloons (`arrive.ts`). */
  readonly open?: boolean;
  show(a: Aboard): void;
  /** Where the name of whoever has this seat goes, over their head; those of one car or pot share a place. */
  over(seat: number, out: Vector3): Vector3;
  dispose(): void;
}

/** The player in it, as the ride asks about them. */
export interface Sat {
  readonly seat: number;
  readonly mates: readonly Sitter[];
  /** How far up their hands are (0 to 1), and whether they want them there. */
  readonly up: number;
  readonly handsUp: boolean;
  /** Seconds this page has been on it: what waves and sways go by. */
  readonly clock: number;
  /** How fast it goes (m/s). */
  readonly speed: number;
  /** They asked for less movement; and for nothing that flashes or shakes. */
  readonly calm: boolean;
  readonly soft: boolean;
  /** Which way their thumb pushes on the glass (x to the right, y up), where that is the wheel; null: it doesn't. */
  readonly thumb?: { x: number; y: number } | null;
  /** What a friend is called. */
  nameOf?(id: number): string;
}

/** Somewhere a ride goes through that isn't the city: drawn in its place while the player is in there. */
export interface Stage {
  readonly scene: Scene;
  /** Are the eyes of whoever has this seat in there, so many seconds into the round? */
  holds(t: number, seat: number): boolean;
  /** All of the ride is in that scene from now on, or back in the city. (Whatever isn't made yet is, at once.) */
  within(yes: boolean): void;
  /** Makes what there is in there, for about so long (ms): is it all there now? */
  ready(ms: number): boolean;
}

/** The dodgems from above (tests and pictures): each car, whose hats are in its pile, and a number for all of it. */
export interface FloorView {
  /** Which way the player looks (radians, from x to z). */
  yaw: number;
  cars: { x: number; z: number; a: number; speed: number; hats: number[] }[];
  /** How many bumps there were, whose pile the hen has chosen, and the state's own number at a step of the round. */
  bumps: number;
  tallest: number;
  sum: string;
  /** Triangles of all there is on the floor but the people. */
  triangles: number;
}

export interface Ridden {
  /** Its name, and seconds once round. */
  readonly name: string;
  readonly seconds: number;
  /** When the photo is taken (seconds into the round). */
  readonly photoAt: number;
  /** How many moments it has that are worth a shout. */
  readonly shouts: number;
  /** The button for both hands: to do it, and to stop. */
  readonly does: readonly [string, string];
  /** What is on that button, where it isn't two hands; and there is no bar to put them back on. */
  readonly icon?: 'carrot' | 'wheel' | 'ghost' | 'mat' | 'hats';
  readonly bare?: boolean;
  /** It matters to everybody when they press it: it counts from the next beat (`turns.ts`). */
  readonly beats?: boolean;
  /**
   * They drive it: a thumb anywhere on the glass is the wheel, what everybody does with theirs goes to the others, and one sees
   * oneself in it, from outside. (`dresses`: their hat is in the ride's hands, and not on their head.)
   */
  readonly steers?: boolean;
  readonly drives?: Driven;
  /** Everybody's car as this page has it (tests and pictures). */
  floor?(): FloorView;
  dresses?(look: Look, shirt: string): void;
  /** What is counted down in the middle of the view just now: "3", "2", "1", "Go!"; null: nothing. */
  counts?(t: number): string | null;
  /** It spins: whoever wants to sit still while it does says so with a button of its own. */
  steady?: boolean;
  /** The game is over, and the round isn't yet: that button is gone, and the names over friends one drives with. */
  rests?(t: number): boolean;
  /** Is this the moment to press it? (Where it matters when: the button says so by itself.) */
  now?(s: Sat): boolean;
  /** How far out what they sit in swings (radians), if it does. */
  swing?(s: Sat): number;
  /** What somebody on it for the first time is told, and until when (s into the round). */
  readonly hint?: { text: string; till: number };
  readonly carrier: Carrier;
  readonly stage?: Stage;
  /** Metres a second, so many seconds into the round. */
  speedAt(t: number): number;
  /** The number in the corner, and what it counts. */
  gauge(t: number, s: Sat): readonly [number | string, string];

  /** Everything where it is at this moment. */
  place(a: Aboard): void;
  /** Where the player's eyes are and the way they look by themselves, in the ride's own metres (`aspect`: the picture's). */
  eyes(s: Sat, out: Eyes, dt: number, aspect: number): void;
  /** How far round their head is by itself (radians to the right), and how wide they see (degrees, upright). */
  turned(s: Sat, aspect: number): number;
  /** How far up their head is by itself (radians), where what they sit in pitches. */
  nod?(s: Sat, aspect: number): number;
  view(s: Sat, aspect: number): number;
  /** How much further out than ever their right arm is (m): somebody's face is there. */
  past?(s: Sat, aspect: number): number;
  /** An arm in the air goes up beside their own head, out of sight (0 to 1; the right one, or below 0 the left). */
  beside?(s: Sat, aspect: number): number;
  /** Where their own two hands are, on a ride that gives them something else to hold. */
  holds?(s: Sat, hands: Hands): void;
  /** Something to tell them just now, once; and is what they held out gone from their hand? (Asked after every `place`.) */
  tells?(): string | null;
  drops?(): boolean;
  /** How far round to whoever has just sat down in this seat (radians to the right); 0: they can't be seen from here. */
  towards(seat: number, s: Sat): number;

  /** Their own legs, where there is nothing under them but the town. */
  feet?(legs: Person, s: Sat): void;

  /** What there is to hear on the way from one moment to the next. */
  hear(sounds: SeatSounds, from: number, to: number, s: Sat): void;
  /** The player in their own seat, for the picture; and from where it is taken (its view in degrees comes back). */
  pose(me: Person, s: Sat, brave: boolean): void;
  photographer(s: Sat, cam: PerspectiveCamera, look: Vector3, up: Vector3, nth?: 0 | 1): number;
  /** Is the photo two in one, from two places (`nth`)? */
  twoInOne?(s: Sat): boolean;
  /** Under the photo, beside its name; and on the card at the end, `brave` seconds with their hands up. */
  caption(s: Sat, brave: boolean): string;
  words(brave: number): { fact: string; said: string };
  dispose(): void;
}
