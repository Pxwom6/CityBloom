import type { RoomSpot, RoomToys, StreetLook, StreetPlace, StreetSample } from '../../relay/street';
import { DOINGS } from '../../relay/street';
import { PACE, Teller, type Watcher } from '../street/mates/teller';
import type { Pose } from '../street/mates/track';

/** Which room: a building that grew (0) or one of the city's own (1), its number, and which of its doors. */
export type RoomIs = readonly [kind: 0 | 1, id: number, door: number];

/** Who may be listening: nobody else is in the city; somebody is, but not in this room; somebody is in here too. */
export type Listening = 'nobody' | 'elsewhere' | 'here';

/**
 * What the others are told of the player in a room, and when (docs/plans/mates-inside.md). While no friend is in the same
 * one: which room it is, said twice, and not a word more however they walk about. While one is, as in the street
 * (`Teller`): nothing while they stand still, and otherwise as little as still looks right.
 */
export class RoomTeller {
  private readonly own = new Teller();
  private entry: { at: number; again: boolean } | null = null;
  private was: Listening = 'nobody';
  private due = false;
  private waves = 0;
  /** Words so far (tests, and the network budget). */
  count = 0;

  constructor(private readonly room: RoomIs) {}

  /** The room has asked everybody to be brief. */
  set slow(on: boolean) {
    this.own.slow = on;
  }

  /** Somebody new is in here, or the line is: they are told where the player is. */
  fresh(): void {
    this.own.fresh();
    this.entry = null;
  }

  /** Something was set going, or there is a call: it goes with the next word, at once. */
  nudge(): void {
    this.due = true;
    this.own.nudge();
  }

  wave(): void {
    this.waves++;
    this.nudge();
  }

  /** What to send now, or null. `door`: where the room's door is in the city, as the street has them. */
  next(
    me: Readonly<Pose>,
    door: Readonly<{ x: number; y: number; z: number; heading: number }>,
    look: StreetLook,
    who: Listening,
    toys: RoomToys | null,
    now: number,
  ): StreetPlace | null {
    if (who !== this.was) {
      this.was = who;
      this.own.fresh();
    }
    if (who === 'nobody') {
      this.entry = null;
      return null;
    }
    let w: StreetLook | undefined;
    if (who === 'here') {
      const m = this.own.next(me, look, HERE(me), now);
      if (!m || !('s' in m)) return null;
      w = m.w;
    } else {
      const { entry } = this;
      if (entry && !this.due && (entry.again || now - entry.at < PACE.twice)) return null;
      if (!entry) w = look;
    }
    // (To them who aren't in here one word is like another: that it was said.)
    this.entry = { at: now, again: !!this.entry };
    this.due = false;
    this.count++;
    return {
      ...{ t: 'st', s: this.sample(door, now), r: this.spot(me) },
      ...(w ? { w } : {}),
      ...(toys && who === 'here' ? { y: toys } : {}),
      ...(this.waves ? { h: this.waves } : {}),
    };
  }

  /** Their last word before the page is out of sight: the others see them fade. */
  away(
    me: Readonly<Pose>,
    door: Readonly<{ x: number; y: number; z: number; heading: number }>,
    now: number,
  ): StreetPlace {
    this.fresh();
    this.count++;
    return { t: 'st', s: this.sample(door, now), r: this.spot({ ...me, speed: 0, doing: 'away' }) };
  }

  private sample(
    p: Readonly<{ x: number; y: number; z: number; heading: number }>,
    now: number,
  ): StreetSample {
    return [Math.round(now), cm(p.x), cm(p.y), cm(p.z), milli(p.heading), 0, DOINGS.indexOf('inside')];
  }

  private spot(p: Readonly<Pose>): RoomSpot {
    const at = [cm(p.x), cm(p.y), cm(p.z), milli(p.heading), cm(p.speed), DOINGS.indexOf(p.doing)];
    return [...this.room, ...at] as RoomSpot;
  }
}

/** (Whoever is in here is as near as can be.) */
const HERE = (me: Readonly<Pose>): Watcher[] => [{ x: me.x, z: me.z, reach: 0 }];
const cm = (v: number): number => Math.round(v * 100);
const milli = (a: number): number => Math.round(Math.atan2(Math.sin(a), Math.cos(a)) * 1000);

/** Where somebody is in there, as a sample of the street's own has it: with the time of the word it came with. */
export const sampleIn = (s: StreetSample, r: RoomSpot): StreetSample => [
  ...([s[0], r[3], r[4], r[5], r[6], r[7], r[8]] as const),
];
