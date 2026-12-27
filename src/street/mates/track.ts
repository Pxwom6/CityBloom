import { DOINGS, type Doing, type StreetSample } from '../../../relay/street';

/** Where somebody is, in metres and seconds. */
export interface Pose {
  x: number;
  y: number;
  z: number;
  heading: number;
  /** Along the way they face; backwards is less than nothing. */
  speed: number;
  doing: Doing;
}

/** A place as it is sent: whole centimetres and thousandths of a turn (`relay/street.ts`). */
export function toSample(p: Readonly<Pose>, now: number): StreetSample {
  const h = Math.atan2(Math.sin(p.heading), Math.cos(p.heading));
  return [
    Math.round(now),
    Math.round(p.x * 100),
    Math.round(p.y * 100),
    Math.round(p.z * 100),
    Math.round(h * 1000),
    Math.round(p.speed * 100),
    DOINGS.indexOf(p.doing),
  ];
}

export const fromSample = (s: StreetSample): Pose => ({
  x: s[1] / 100,
  y: s[2] / 100,
  z: s[3] / 100,
  heading: s[4] / 1000,
  speed: s[5] / 100,
  doing: DOINGS[s[6]] ?? 'stand',
});

/** How they are thought to go on when nothing more is heard: straight on, for this long (s), and then they slow down. */
const ON = 1.2;
const SLOW = 0.8;
/** Where they would be `t` seconds later. The sender works out the same, to know when it is no longer so (`Teller`). */
export function ahead(p: Readonly<Pose>, t: number, out: Pose): Pose {
  // (Up in the air or waving, they are where they are.)
  const s = Math.min(t, ON) + SLOW * (1 - Math.exp(-Math.max(0, t - ON) / SLOW));
  const go = p.speed * s;
  out.x = p.x + Math.cos(p.heading) * go;
  out.y = p.y;
  out.z = p.z + Math.sin(p.heading) * go;
  out.heading = p.heading;
  out.speed = t > ON ? p.speed * Math.exp(-(t - ON) / SLOW) : p.speed;
  out.doing = p.doing;
  return out;
}

const turn = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

/** How far behind them we show them (ms): most words are in by then, and the next one is on its way. */
const BEHIND = 160;
/** A leap further than anybody goes between two words is not walked: they are there (m). */
const LEAP = 14;
/** No word is so much longer on its way than the ones before it (ms): then the sender's clock stood still for a while. */
const STOOD = 3000;
/** How soon what we showed and what we now know come together (s). */
const EASE = 0.14;

/**
 * Somebody else's way, from the few words a second that are heard of it: smooth between two, straight on after the
 * last, and eased over to the truth when that turns out otherwise. The words carry the sender's clock, so a line that
 * delivers three at once changes nothing.
 */
export class Track {
  private readonly heard: { at: number; pose: Pose }[] = [];
  /** Our clock less theirs, by the quickest word there has been. */
  private lag = Infinity;
  private readonly off = { x: 0, y: 0, z: 0, heading: 0 };
  private readonly now_ = { x: 0, y: 0, z: 0, heading: 0, speed: 0, doing: 'stand' as Doing } as Pose;
  private readonly was: Pose = { ...this.now_ };

  /** The last word itself. */
  get last(): Pose | null {
    return this.heard.at(-1)?.pose ?? null;
  }

  hear(s: StreetSample, now: number): void {
    const at = s[0];
    const pose = fromSample(s);
    const last = this.heard.at(-1);
    // Their clock went back: a page opened again.
    if (last && at < last.at - 1000) this.forget();
    else if (last && at <= last.at) return;
    const shown = this.heard.length > 0;
    if (shown) this.work(now, this.was);
    // (Clocks drift, and lines get slower for good: the quickest word counts for a little less all the time.)
    // (And while their computer slept their clock did too: from then on every word is so much later by it, and the quickest
    // there was before says nothing any more. They would be shown seconds ahead of themselves, and pulled back at every word.)
    const late = now - at;
    this.lag = late > this.lag + STOOD ? late : Math.min(this.lag + 4, late);
    this.heard.push({ at, pose });
    if (this.heard.length > 12) this.heard.shift();
    if (!shown) return;
    const next = this.work(now, this.now_);
    const { off, was } = this;
    off.x += was.x - next.x;
    off.y += was.y - next.y;
    off.z += was.z - next.z;
    off.heading += turn(next.heading, was.heading);
    if (Math.hypot(off.x, off.z) > LEAP) off.x = off.y = off.z = off.heading = 0;
  }

  private forget(): void {
    this.heard.length = 0;
    this.lag = Infinity;
    Object.assign(this.off, { x: 0, y: 0, z: 0, heading: 0 });
  }

  /** Where they are, by what has been heard and nothing else. */
  private work(now: number, out: Pose): Pose {
    const { heard } = this;
    const t = now - this.lag - BEHIND;
    const last = heard.at(-1)!;
    if (t >= last.at) return ahead(last.pose, (t - last.at) / 1000, out);
    let k = heard.length - 1;
    while (k > 0 && heard[k - 1]!.at > t) k--;
    const b = heard[k]!;
    const a = heard[k - 1];
    if (!a) return Object.assign(out, b.pose);
    const d = (b.at - a.at) / 1000;
    // (Long after the last word they stood still till then: they set off just before the next one.)
    const from = d > 0.7 && Math.abs(a.pose.speed) < 0.2 ? Math.max(a.at, b.at - 250) : a.at;
    if (t <= from) return Object.assign(out, a.pose);
    const span = (b.at - from) / 1000;
    const u = (t - from) / (b.at - from);
    const [p, q] = [a.pose, b.pose];
    if (Math.hypot(q.x - p.x, q.z - p.z) > LEAP + Math.max(Math.abs(p.speed), Math.abs(q.speed)) * span * 1.5)
      return Object.assign(out, u < 0.5 ? p : q);
    const turned = turn(p.heading, q.heading);
    // Along a curve that leaves the one and comes into the other the way they were going.
    const u2 = u * u;
    const u3 = u2 * u;
    const [h0, h1, h2, h3] = [2 * u3 - 3 * u2 + 1, u3 - 2 * u2 + u, 3 * u2 - 2 * u3, u3 - u2];
    const pv = p.speed * span;
    const qv = q.speed * span;
    out.x = h0 * p.x + h1 * pv * Math.cos(p.heading) + h2 * q.x + h3 * qv * Math.cos(q.heading);
    out.z = h0 * p.z + h1 * pv * Math.sin(p.heading) + h2 * q.z + h3 * qv * Math.sin(q.heading);
    out.y = p.y + (q.y - p.y) * u;
    out.heading = p.heading + turned * u;
    out.speed = p.speed + (q.speed - p.speed) * u;
    out.doing = u < 0.5 ? p.doing : q.doing;
    return out;
  }

  /** Where to show them now; null before the first word. `dt` in seconds. */
  at(now: number, dt: number): Pose | null {
    if (!this.heard.length) return null;
    const out = this.work(now, this.now_);
    const { off } = this;
    const k = Math.exp(-dt / EASE);
    off.x *= k;
    off.y *= k;
    off.z *= k;
    off.heading *= k;
    out.x += off.x;
    out.y += off.y;
    out.z += off.z;
    out.heading += off.heading;
    return out;
  }
}
