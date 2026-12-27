import { HANDS, type StreetLook, type StreetMsg } from '../../../relay/street';
import { ahead, fromSample, toSample, type Pose } from './track';

/** Somebody who may be looking: where, and how far they see the player from there (m). */
export interface Watcher {
  x: number;
  z: number;
  reach: number;
}

/** How often the others hear of the player (ms), by how near the nearest who looks is (m). */
export const PACE = {
  near: { within: 90, every: 200 },
  mid: { within: 320, every: 420 },
  far: { every: 1000 },
  /** A room with nobody in front of it, and one that has asked everybody to be brief. */
  asleep: 5000,
  slow: 1000,
  /** Moving just as they are thought to, they say so this often. */
  sure: 1000,
  /** The last word is said once more, in case it was one too many for the room. */
  twice: 2600,
  /** What they look like is said again now and then, for a room that slept and forgot. */
  look: 30_000,
  /** What their hands do goes out no oftener than this, the last few in one word, and is said again for so long. */
  hands: { every: 200, again: 1500 },
} as const;

/** How far out the others may have them (m, radians) before they are put right, near and at a distance. */
const OUT = { near: 0.18, far: 1.2, turned: 0.14, faster: 0.8 };

/**
 * What the others are told of the player down in the street, and when: nothing while nobody else is there, nothing
 * while they stand still, and otherwise as little as still looks right from where the nearest of the others is.
 */
export class Teller {
  private sent: { pose: Pose; at: number; look: string; again: boolean } | null = null;
  private lookAt = -Infinity;
  private beeps = 0;
  private told = 0;
  private due = false;
  private readonly guess: Pose = { x: 0, y: 0, z: 0, heading: 0, speed: 0, doing: 'stand' };
  /** The room asked everybody to be brief. */
  slow = false;
  /** Messages so far (tests, and the network budget). */
  count = 0;

  /** Somebody new is there, or the line is: they are told everything again. */
  fresh(): void {
    this.sent = null;
    this.lookAt = -Infinity;
  }

  beep(): void {
    this.beeps++;
  }
  /** How often they have sounded one, at the wheel or beside somebody who is. */
  get toots(): number {
    return this.beeps;
  }
  /** When the last word went (page clock, ms). */
  get at(): number {
    return this.sent?.at ?? -Infinity;
  }

  /** They have done something with their hands to something out there: which part of it (`HANDS`). */
  did(part: number, now: number): void {
    this.hands = {
      n: this.hands.n + 1,
      last: [...this.hands.last, part].slice(-HANDS.last),
      at: now,
      due: true,
    };
  }
  private hands = { n: 0, last: [] as number[], at: -Infinity, due: false };

  /** Something else is news (a call to the others): it goes with the next word, and that goes soon. */
  nudge(): void {
    this.due = true;
  }

  /** What to send now, or null. `others`: null when nobody else is in the room at all. */
  next(
    me: Readonly<Pose>,
    look: StreetLook,
    others: readonly Watcher[] | null,
    now: number,
  ): StreetMsg | null {
    if (!others) {
      this.sent = null;
      return null;
    }
    const { sent } = this;
    const wear = JSON.stringify(look);
    const news = !sent || wear !== sent.look;
    const beeped = this.beeps !== this.told || this.due;
    let every: number = PACE.asleep;
    let away = Infinity;
    for (const o of others) away = Math.min(away, Math.hypot(o.x - me.x, o.z - me.z) - o.reach);
    if (away < PACE.near.within) every = PACE.near.every;
    else if (away < PACE.mid.within) every = PACE.mid.every;
    else if (others.length) every = PACE.far.every;
    if (this.slow) every = Math.max(every, PACE.slow);
    if (sent) {
      const since = now - sent.at;
      const { due } = this.hands;
      if (since < (news || beeped ? 120 : due ? Math.min(every, PACE.hands.every) : every)) return null;
      if (!news && !beeped && !due && !this.changed(me, sent, now, away)) return null;
    }
    const s = toSample(me, now);
    const say = news || now - this.lookAt > PACE.look;
    if (say) this.lookAt = now;
    this.told = this.beeps;
    this.due = this.hands.due = false;
    const { n, last, at } = this.hands;
    const did = n && now - at < PACE.hands.again;
    this.sent = { pose: fromSample(s), at: now, look: wear, again: !this.changing(me) && !!sent?.again };
    this.count++;
    return { t: 'st', s, ...(say ? { w: look } : {}), ...(this.beeps ? { b: this.beeps } : {}), ...(did ? { g: [n, ...last] } : {}) }; // prettier-ignore
  }

  private changing(me: Readonly<Pose>): boolean {
    return Math.abs(me.speed) > 0.05 || me.doing === 'jump' || me.doing === 'wave';
  }

  /** Are they no longer where, or doing what, the others think? */
  private changed(me: Readonly<Pose>, sent: NonNullable<Teller['sent']>, now: number, away: number): boolean {
    const since = now - sent.at;
    if (me.doing !== sent.pose.doing) return true;
    if (!this.changing(me)) {
      const moved =
        Math.hypot(me.x - sent.pose.x, me.z - sent.pose.z) > 0.03 || Math.abs(sent.pose.speed) > 0.05;
      if (moved || Math.abs(Math.sin((me.heading - sent.pose.heading) / 2)) > 0.05) return true;
      // Standing: said once more, and then no more.
      if (!sent.again && since > PACE.twice) {
        sent.again = true;
        return true;
      }
      return false;
    }
    if (since >= PACE.sure) return true;
    const g = ahead(sent.pose, since / 1000, this.guess);
    const far = Math.min(1, Math.max(0, (away - 20) / 200));
    if (Math.hypot(me.x - g.x, me.z - g.z) > OUT.near + (OUT.far - OUT.near) * far) return true;
    if (Math.abs(me.y - g.y) > 0.25 + far) return true;
    if (Math.abs(me.speed - g.speed) > OUT.faster + far * 2) return true;
    return Math.abs(Math.sin((me.heading - g.heading) / 2)) * 2 > OUT.turned + far * 0.3;
  }
}
