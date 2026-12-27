/** The jobs down in the street, in plain words and numbers: what the rules, the picture and the buttons all speak of. */
export type JobKind = 'taxi' | 'delivery' | 'fire' | 'chase';
export const JOBS: readonly JobKind[] = ['taxi', 'delivery', 'fire', 'chase'];

/** A place by a kerb: in front of a real building, or along a named street. */
export interface Stop {
  kind: 'home' | 'shop' | 'work' | 'civic' | 'street';
  /** The building's id (a road's for `street`). */
  id: number;
  /** As said in a sentence: "the clock tower", "the cottage". */
  name: string;
  /** The street it is on, if that has a name. */
  street: string | null;
  seg: number;
  /** Along the road, and which side of it (+1: right of the way the road was drawn). */
  s: number;
  side: 1 | -1;
  /** On the road by the kerb, where a car stops, and how near is near enough (m). */
  x: number;
  z: number;
  r: number;
  /** On the pavement, where somebody stands, and which way the road is from there. */
  px: number;
  pz: number;
  faces: number;
}

/** The player as the rules see them, a frame at a time. */
export interface Me {
  x: number;
  /** How high: a flyover is another road than the street under it. */
  y?: number;
  z: number;
  heading: number;
  /** Metres a second. */
  speed: number;
  driving: boolean;
  /** How hard they bumped into something this frame (0: they didn't), and whether they are off the road. */
  bump: number;
  rough: boolean;
  /** Stuck behind somebody: no clock runs. */
  held?: boolean;
}

/** Something that has just happened, for the sounds, the words over the view and the figures. */
export type JobEvent =
  | { what: 'start' }
  | { what: 'aboard'; stop: Stop }
  | { what: 'away'; stop: Stop }
  | { what: 'thrown'; n: number; from: { x: number; z: number }; to: Stop; good: boolean }
  | { what: 'ouch' }
  | { what: 'cheer' }
  | { what: 'coin'; n: number }
  | { what: 'boing' }
  | { what: 'cheeky' }
  | { what: 'hiss' }
  | { what: 'out' }
  | { what: 'arrived' }
  | { what: 'hurry' }
  | { what: 'changed' }
  | { what: 'say'; words: string }
  | { what: 'done'; won: boolean };

/** How a go went, for the card at its end. */
export interface Result {
  kind: JobKind;
  won: boolean;
  title: string;
  /** What somebody says about it. */
  words: string;
  /** What the coins are made of, in the order they are counted out. */
  lines: { label: string; coins: number }[];
  coins: number;
  stars: 1 | 2 | 3;
}

/** One job under way. The rules step it; the picture and the words read it. */
export interface Job {
  readonly kind: JobKind;
  /** Where to go now, the one to make for first. Empty: nowhere, stay and do. */
  readonly goals: readonly Stop[];
  /** What to do now, in a few words. */
  readonly line: string;
  /** Seconds left and out of how many, or null while no clock runs. */
  readonly left: number | null;
  readonly of: number;
  /** The clock only shrinks a tip (false), or ends the go (true). */
  readonly strict: boolean;
  /** Coins so far. */
  readonly coins: number;
  readonly result: Result | null;
  step(me: Me, dt: number): void;
  /** What has happened since last asked. */
  told(): JobEvent[];
  /** The roads or the buildings have changed: swap what isn't there any more. */
  changed(): void;
  /** They were up in the city for a while and are down again, wherever that is: time enough from there. */
  back(me: Me): void;
}

/** How long is left of a friend's go, and out of how much, as their page last said (s). */
export interface Clock {
  left: number | null;
  of: number;
}

/** A throw as whoever threw it saw it: to which home, and whether it was a great one. */
export interface Thrown {
  id: number;
  great: boolean;
}

/** Dice: 0 up to 1. */
export type Roll = () => number;
export const pick = <T>(list: readonly T[], roll: Roll): T => list[Math.floor(roll() * list.length)]!;
