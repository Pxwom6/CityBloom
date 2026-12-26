import { Vector3, type PerspectiveCamera } from 'three';
import type { SeatSounds } from '../../audio/seatSounds';
import type { Person } from '../../look/person';
import type { Look } from '../../look/look';
import type { ParkPicture } from '../../render/parkPicture';
import type { ParkThing } from '../../sim/park/plan';
import { square, type Eyes } from '../eyes';
import { rideName } from '../ridable';
import type { Aboard, FloorView, Ridden, Sat } from '../ridden';
import { CARS, DODGE, HATS_LATE, HEN, RATE, SEATS, type Knock } from './bump';
import { DECK, DodgemsCarrier } from './floor';
import { pushed, type Driven } from './wheels';

/**
 * The dodgems, driven (docs/plans/theme-park.md, "The dodgems"): everybody has a pile of hats, a bump takes the top one, nose
 * to nose swaps them all, and the hen sits down on the tallest. What decides it is `bump.ts`, how it looks `floor.ts`; here
 * are the player's thumb, their view of it, what there is to hear and what is said.
 */

export { DodgemsCarrier } from './floor';

/** Behind the car and over it: so far back and up (m), how far ahead of it one looks, and how wide (degrees, upright). */
const BEHIND = {
  wide: { back: 4.7, up: 3.05, to: 2.3, high: 0.95, fov: 60 },
  tall: { back: 6.1, up: 3.25, to: 1.4, high: 0.85, fov: 78 },
} as const;
/**
 * From one side, for whoever doesn't want the world to turn: over the rim, and as far along as the car is, nearly. (From the
 * back: over the way in there is a sign, as high as a house.) That way they look (radians).
 */
const ASIDE = {
  wide: { x: 0.5, y: 7.9, z: 6.3, fov: 58 },
  tall: { x: 0.92, y: 8.6, z: 6.6, fov: 74 },
} as const;
const ACROSS = -Math.PI / 2;
/** How soon the view comes round after the car, and at the most (1/s, radians a second); and with less movement. */
const ROUND = { soon: 1.5, most: 1.7, calm: 0.9 };
/** The posts of its roof, and how far past one the view goes that would have it before the car (m). */
const POSTS = [-10, 0, 10].flatMap((x) => [-6.15, 6.15].map((z) => [x, z] as const));
const PAST = { by: 0.95, most: 2.6 };
/** Somebody right behind them, hats and all: they look over those, from nearer and higher up (m). */
const OVER = { back: 3.35, up: 3.42, aside: 1.05 };
/** Once it is over they look at whoever the hen likes best (s). */
const LOOKS = { from: DODGE.bell + 1.2, till: DODGE.bell + 2.6 } as const;

const UP = new Vector3(0, 1, 0);
const A = new Vector3();
const B = new Vector3();
const wrap = (a: number) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
const smooth = (u: number) => u * u * (3 - 2 * u);
/** Somebody in the middle of a sentence. (Theo stays Theo.) */
const within = (name: string) => (name === 'The hen' ? 'the hen' : name);

/** Steps after which nothing about a bump changes any more, on an ordinary line: then something is said of it. */
const SURE = (HATS_LATE + 1) * (RATE / 10);

export class DodgemsRide implements Ridden {
  readonly name: string;
  readonly seconds = DODGE.seconds;
  readonly photoAt = DODGE.photo;
  readonly shouts = 0;
  readonly does = ['Hats on!', 'Let go'] as const;
  readonly icon = 'hats';
  readonly bare = true;
  readonly beats = true;
  readonly outside = true;
  readonly steers = true;
  readonly carrier: DodgemsCarrier;
  readonly drives: Driven;
  /** Whoever wants it sees it from one side, which never turns (the seat's own screen says so). */
  steady = false;
  /** How far it is from one of the two to the other (0: behind; 1: from the side). */
  private aside = -1;
  /** The way the car goes, as they follow it (radians, from x to z), and the way they look: up on the glass. */
  private yaw = 0;
  private looks = 0;
  /** So far aside they stand to see past a post (m). */
  private stands = 0;
  /** … and so far up and near to see over somebody (0 to 1). */
  private rises = 0;
  private readonly by = new Vector3();
  private high = 0;
  private begun = false;
  private seat = 0;
  private s: Sat | null = null;
  private t = 0;
  private lines: string[] = [];
  private told = 0;
  private said = { mine: -1, swap: 0, tired: false, last: false, end: false };
  private drop = false;
  private organ = 0;
  private heard = Infinity;
  private bumps = 0;

  constructor(t: ParkThing, picture: ParkPicture) {
    this.name = rideName(t);
    this.carrier = new DodgemsCarrier(t, picture);
    this.drives = this.carrier.dodge.driven;
  }

  /** The two rules, one after the other. */
  get hint(): { text: string; till: number } {
    const text = this.t < 9 ? 'Bump them: their top hat is yours!' : 'Nose to nose? You swap your piles!';
    return { text, till: 16 };
  }

  /** What they wear, hat and all: that is in the ride's hands from now on. */
  dresses(look: Look, shirt: string): void {
    this.carrier.wears = { look, shirt };
  }

  private get bump() {
    return this.carrier.bump;
  }
  /** Hats on their head, as far as that is settled. */
  private get hats(): number {
    return this.bump.count(this.seat, this.t < DODGE.nest ? HATS_LATE : 0);
  }

  speedAt(): number {
    const { vx, vz } = this.carrier.car(this.seat).is;
    return Math.hypot(vx, vz);
  }
  gauge(t: number): readonly [number, string] {
    const n = this.hats;
    const left = Math.max(0, Math.ceil(DODGE.bell - Math.max(DODGE.go, t)));
    const clock = `${Math.floor(left / 60)}:${`${left % 60}`.padStart(2, '0')}`;
    return [n, `${n === 1 ? 'hat' : 'hats'}${left ? ` · ${clock}` : ''}`];
  }
  counts(t: number): string | null {
    if (t < DODGE.go) return `${Math.max(1, Math.ceil(DODGE.go - t))}`;
    return t < DODGE.go + 0.9 ? 'Go!' : null;
  }
  /** Somebody comes at them, nose first, and there is a hat to lose. */
  now(s: Sat): boolean {
    const { is: me } = this.carrier.car(this.seat);
    if (s.handsUp || me.spent || this.hats < 2 || this.t < DODGE.go || this.t > DODGE.bell) return false;
    for (let i = 0; i < CARS; i++) {
      if (i === this.seat) continue;
      const { is: o } = this.carrier.car(i);
      const [dx, dz] = [me.x - o.x, me.z - o.z];
      const far = Math.hypot(dx, dz);
      const comes = ((o.vx - me.vx) * dx + (o.vz - me.vz) * dz) / (far || 1);
      if (far < 4.4 && comes > 2 && (o.nx * dx + o.nz * dz) / (far || 1) > 0.8) return true;
    }
    return false;
  }

  /** What their thumb says, in the floor's own directions. */
  private push(): number {
    const { s } = this;
    if (!s) return 0;
    const { thumb, handsUp } = s;
    if (!thumb) return pushed(null, handsUp);
    // (Up on the glass is away from them; from the side that is always the same way.)
    return pushed(this.looks + Math.atan2(thumb.x, thumb.y), handsUp);
  }

  place(a: Aboard): void {
    const { carrier } = this;
    this.seat = (a.mine ?? 0) % SEATS;
    if (a.t < this.t - 0.5) this.again();
    this.t = a.t;
    carrier.pushes = this.push();
    carrier.show(a);
    if (a.out) {
      this.bumps += carrier.news.filter((o) => o.by === this.seat || o.of === this.seat).length;
      this.tale();
      if (a.t > DODGE.nest) this.keeps();
    }
    // (That arm is worn out: it lets go by itself.)
    if (carrier.car(this.seat).is.spent && this.s?.handsUp) this.drop = true;
  }
  private again(): void {
    this.lines = [];
    this.told = 0;
    this.bumps = 0;
    this.said = { mine: -1, swap: 0, tired: false, last: false, end: false };
    this.begun = false;
  }

  /** Whoever has that seat, as the player calls them; null: one of the park's guests. */
  private who(seat: number): string | null {
    if (seat === HEN) return 'The hen';
    const o = this.s?.mates.find((q) => q.seat === seat);
    const name = o ? (this.s!.nameOf?.(o.id) ?? 'A friend') : null;
    // (What is said has to fit between two thumbs.)
    return name && name.length > 12 ? `${name.slice(0, 11).trim()}…` : name;
  }

  /** What there is to say about what is settled by now. */
  private tale(): void {
    const { bump, seat, said, lines } = this;
    const till = bump.n - SURE;
    for (const o of bump.done) {
      if (o.tick <= this.told || o.tick > till) continue;
      if (o.by === seat || o.of === seat) this.bumped(o);
    }
    this.told = Math.max(this.told, till);
    if (this.t < DODGE.go) return;
    if (this.t > DODGE.nest) {
      if (!said.end) lines.push(this.verdict());
      said.end = true;
      return;
    }
    // Their own hat: the one thing a player really minds about.
    const has = this.keeper(seat);
    if (has !== said.mine) {
      const name = has < 0 ? null : (this.who(has) ?? 'Somebody');
      if (has >= 0 && has !== seat) lines.push(`${name} has YOUR hat!`);
      else if (has === seat && said.mine >= 0) lines.push('Your own hat! You got it back.');
      said.mine = has;
    }
    const { spent } = this.carrier.car(seat).is;
    if (spent && !said.tired) lines.push('Phew! That arm needs a rest.');
    said.tired ||= spent;
    if (!said.last && this.t > DODGE.bell - 10) {
      said.last = true;
      lines.push('Ten seconds! Get those hats!');
    }
  }
  private verdict(): string {
    const best = this.bump.tallest();
    if (best === this.seat) return 'The hen picks YOURS. You win!';
    const name = this.who(best);
    return name ? `The hen picks ${name}’s!` : 'The hen picks somebody else’s. Next time!';
  }
  /** On whose head somebody's own hat is; -1: on nobody's (it can't be). */
  private keeper(seat: number, ago: number = HATS_LATE): number {
    for (let i = 0; i < CARS; i++) if (this.bump.pile(i, ago).includes(seat)) return i;
    return -1;
  }
  private bumped(o: Knock): void {
    const { seat, said, lines } = this;
    const other = o.by === seat ? o.of : o.by;
    const name = this.who(other);
    if (o.what === 'swap' && (name || !said.swap)) {
      said.swap++;
      lines.push(`Nose to nose! You swap with ${name ? within(name) : 'them'}.`);
    } else if (o.what === 'hat' && o.by === seat && o.hat < CARS && o.hat !== seat && this.who(o.hat))
      lines.push(`That’s ${within(this.who(o.hat)!)}’s own hat. Ha!`);
    else if (o.what === 'held' && o.of === seat) lines.push('Boing! Not one hat for them.');
  }
  tells(): string | null {
    // (The latest is what one wants to know.)
    const line = this.lines.pop() ?? null;
    this.lines = [];
    return line;
  }
  drops(): boolean {
    const { drop } = this;
    this.drop = false;
    return drop;
  }

  eyes(s: Sat, e: Eyes, dt: number, aspect: number): void {
    this.s = s;
    const { carrier } = this;
    carrier.calm = s.calm;
    const c = carrier.car(this.seat);
    const tall = aspect < 1;
    const want = this.steady || s.calm ? 1 : 0;
    this.aside = this.aside < 0 ? want : this.aside + Math.max(-dt / 0.9, Math.min(dt / 0.9, want - this.aside)); // prettier-ignore

    // The view goes the way the car goes, never the way it is knocked about.
    const { vx, vz, dazed } = c.is;
    const goes = Math.hypot(vx, vz);
    if (!this.begun) this.yaw = c.a;
    else if (!dazed && goes > 0.7 && this.t > DODGE.go && this.t < DODGE.bell) {
      const to = wrap(Math.atan2(vz, vx) - this.yaw);
      // (Backing off is no reason to turn round at once.)
      const most = (s.calm ? ROUND.calm : ROUND.most) * dt * Math.min(1, goes / 2.5);
      this.yaw += Math.max(-most, Math.min(most, to * (1 - Math.exp(-dt * ROUND.soon))));
    }
    // (And round to the winner in the end.)
    const best = this.bump.tallest();
    const won = this.t > LOOKS.from && best !== this.seat ? carrier.car(best) : null;
    const over = smooth(Math.max(0, Math.min(1, (this.t - LOOKS.from) / (LOOKS.till - LOOKS.from))));
    if (won) {
      const to = wrap(Math.atan2(won.z - c.z, won.x - c.x) - this.yaw);
      this.yaw +=
        Math.max(-1.5 * dt, Math.min(1.5 * dt, to * (1 - Math.exp(-dt * 2.5)))) * (s.calm ? 0.6 : 1);
    }
    const k = this.begun ? 1 - Math.exp(-dt * 9) : 1;
    this.by.x += (c.x - this.by.x) * k;
    this.by.z += (c.z - this.by.z) * k;
    this.high += (Math.min(9, this.bump.count(this.seat)) - this.high) * (this.begun ? 1 - Math.exp(-dt * 1.5) : 1); // prettier-ignore
    this.begun = true;

    const b = BEHIND[tall ? 'tall' : 'wide'];
    const [fx, fz] = [Math.cos(this.yaw), Math.sin(this.yaw)];
    // (A tall pile before their eyes: a little further back from it.)
    const far = b.back + this.high * 0.12;
    this.rises += (this.somebodyBehind(far, fx, fz) - this.rises) * (k === 1 ? 1 : 1 - Math.exp(-dt * 3.5));
    const back = far + (OVER.back - far) * this.rises;
    const up = b.up + (OVER.up - b.up) * this.rises;
    this.stands += (this.behindPost(back, fx, fz) - this.stands) * (k === 1 ? 1 : 1 - Math.exp(-dt * 5));
    A.set(this.by.x - fx * back - fz * this.stands, DECK + up, this.by.z - fz * back + fx * this.stands);
    B.set(this.by.x + fx * b.to, DECK + b.high + this.high * 0.05, this.by.z + fz * b.to);
    if (won) B.lerp(e.up.set(won.x, DECK + 2, won.z), over * 0.7);
    else if (over) B.y += over * 1.5;
    if (this.aside > 0) {
      const o = ASIDE[tall ? 'tall' : 'wide'];
      const u = smooth(Math.min(1, this.aside));
      A.lerp(e.up.set(this.by.x * o.x, o.y, o.z + this.by.z * 0.3), u);
      e.up.set(this.by.x * (o.x + 0.14), DECK + 0.4, this.by.z * 0.62 - 0.5);
      if (won) e.up.lerp(e.side.set(won.x, DECK + 1.2, won.z), over * 0.6);
      B.lerp(e.up, u);
    }
    this.looks = this.aside > 0.5 ? ACROSS : Math.atan2(B.z - A.z, B.x - A.x);
    e.at.copy(A);
    e.look.copy(B).sub(A).normalize();
    e.up.copy(UP);
    square(e);
  }
  /** Is there a car between them and their own? */
  private somebodyBehind(back: number, fx: number, fz: number): number {
    for (let i = 0; i < CARS; i++) {
      if (i === this.seat) continue;
      const { x, z } = this.carrier.car(i);
      const [dx, dz] = [x - this.by.x, z - this.by.z];
      const behind = -(dx * fx + dz * fz);
      if (behind > 0.8 && behind < back + 0.4 && Math.abs(dz * fx - dx * fz) < OVER.aside) return 1;
    }
    return 0;
  }
  /** How far aside one has to stand, so far behind the car, for no post to be before it. */
  private behindPost(back: number, fx: number, fz: number): number {
    let [want, near] = [0, PAST.by];
    for (const [x, z] of POSTS) {
      const [dx, dz] = [x - this.by.x, z - this.by.z];
      // (So far behind the car it stands, and so far to the right of the way they look.)
      const behind = -(dx * fx + dz * fz);
      const right = dz * fx - dx * fz;
      if (behind < 0.9 || behind > back + 0.6 || Math.abs(right) >= near) continue;
      near = Math.abs(right);
      want = ((right > 0 ? -1 : 1) * (PAST.by - near)) / Math.max(0.35, behind / back);
    }
    return Math.max(-PAST.most, Math.min(PAST.most, want));
  }
  turned(): number {
    return 0;
  }
  view(_: Sat, aspect: number): number {
    const k = aspect < 1 ? 'tall' : 'wide';
    const u = smooth(Math.max(0, Math.min(1, this.aside)));
    return BEHIND[k].fov + (ASIDE[k].fov - BEHIND[k].fov) * u;
  }
  towards(): number {
    return 0;
  }

  hear(sounds: SeatSounds, from: number, to: number, s: Sat): void {
    if (to < this.heard) this.organ = 0;
    this.heard = to;
    const { carrier, seat } = this;
    const past = (t: number) => from < t && to >= t;
    for (const t of [0.02, 1, 2]) if (past(t)) sounds.play('pip', 0);
    if (past(DODGE.go)) sounds.play('pip', 1);
    const on = to > DODGE.go && to < DODGE.bell;
    sounds.speed(on || to < DODGE.bell + 2 ? this.speedAt() * 2.2 : 0, true);
    sounds.hums(on ? 0.35 + this.speedAt() / 6 : 0);
    // The organ is in a hurry, and in more of one for the last ten seconds.
    if (on) {
      const at = this.organ + Math.min(0.2, Math.max(0, to - from)) * (to > DODGE.bell - 10 ? 1.55 : 1.28);
      sounds.tune(this.organ || -1e-3, at, 0.62, to > DODGE.bell - 10 ? 1.19 : 1.06);
      this.organ = at;
      if (to > DODGE.bell - 5.02 && Math.floor(to) !== Math.floor(from)) sounds.play('pip', 0);
    }
    const me = carrier.car(seat);
    for (const o of carrier.news) {
      const mine = o.by === seat || o.of === seat;
      const far = Math.hypot(o.x - me.x, o.z - me.z);
      const near = mine ? 1 : Math.max(0.12, 0.55 - far * 0.045);
      sounds.play('bump', near * Math.min(1, 0.45 + o.hard / 9));
      if (o.what === 'swap') sounds.play('swap', near);
      else if (o.what === 'held') sounds.play('boing', near * 0.7);
      else if (o.what === 'hat') sounds.play('hat', mine ? (o.by === seat ? 1 : 0.8) : near * 0.6);
      if (o.by === HEN || o.of === HEN) sounds.play('cluck', near * 0.6);
    }
    if (past(DODGE.bell)) {
      sounds.play('bell');
      sounds.play('brakes');
    }
    if (past(DODGE.nest - 2.4)) sounds.play('cluck', 0.6);
    if (past(DODGE.nest)) {
      sounds.play('cluck', 1);
      sounds.play(this.bump.tallest() === seat ? 'fanfare' : 'cheer', s.mates.length ? 0.8 : 0.5);
    }
  }

  /** They are drawn as all the others are; the camera by the kerb has nothing to add. */
  pose(me: Person): void {
    this.carrier.me = me;
  }
  twoInOne(): boolean {
    return this.bump.tallest() !== this.seat;
  }
  /** Before whoever has the hen on their hats; or before the player and theirs. */
  photographer(_: Sat, cam: PerspectiveCamera, look: Vector3, up: Vector3, nth: 0 | 1 = 0): number {
    const { carrier } = this;
    const i = nth ? this.seat : this.bump.tallest();
    const c = carrier.car(i);
    carrier.top(i, B);
    const hen = i === this.bump.tallest() ? 0.75 : 0.1;
    const top = B.y + hen;
    const mid = (top + DECK + 0.35) / 2;
    const half = (top - DECK - 0.35) / 2 + 0.3;
    const fov = 42;
    const far = Math.max(3.3, half / Math.tan((fov * Math.PI) / 360));
    // From where nobody else is in the way: as straight before them as there is a gap.
    let best = Infinity;
    for (const by of [0.35, -0.35, 0.7, -0.7, 0.05, 1.1, -1.1, 1.6, -1.6, 2.4, -2.4]) {
      const a = c.a + by;
      let bad = Math.abs(by) * 0.5;
      // (Nor a post.)
      for (const [x, z] of POSTS) {
        const [dx, dz] = [x - c.x, z - c.z];
        const along = dx * Math.cos(a) + dz * Math.sin(a);
        if (along > 0 && along < far) bad += Math.max(0, 1.1 - Math.abs(dz * Math.cos(a) - dx * Math.sin(a))) * 3; // prettier-ignore
      }
      for (let j = 0; j < CARS; j++) {
        if (j === i) continue;
        const o = carrier.car(j);
        const [dx, dz] = [o.x - c.x, o.z - c.z];
        const along = dx * Math.cos(a) + dz * Math.sin(a);
        const off = Math.abs(dz * Math.cos(a) - dx * Math.sin(a));
        if (along > 0 && along < far + 1.6) bad += Math.max(0, 1.7 - off) * 2;
      }
      if (bad >= best) continue;
      best = bad;
      cam.position.set(c.x + Math.cos(a) * far, Math.max(1.5, mid + 0.25), c.z + Math.sin(a) * far);
    }
    look.set(c.x, mid, c.z).sub(cam.position).normalize();
    up.copy(UP);
    return fov;
  }

  caption(): string {
    const { seat } = this;
    const n = this.hats;
    const hats = n ? `${n} ${n === 1 ? 'hat' : 'hats'}` : 'No hats at all';
    if (this.bump.tallest() === seat) return `${hats} · and a hen on top`;
    const has = this.keeper(seat, 0);
    // (A name of any length has to fit under the photo.)
    const name = has === seat ? null : this.who(has);
    if (name) return `${hats} · ${within(name)} has my hat`;
    const other = this.bump.pile(seat).find((h) => h < SEATS && h !== seat && this.who(h));
    if (other !== undefined) return `${hats} · one is ${this.who(other)}’s own`;
    return `${hats} · ${this.bumps} bumps`;
  }
  words(): { fact: string; said: string } {
    const { bump, seat } = this;
    const n = this.final[seat] ?? 0;
    const best = this.best;
    const fact = n ? `${n} ${n === 1 ? 'hat' : 'hats'}` : 'No hats at all';
    if (best === seat) return { fact, said: 'The hen took yours for a nest. You win!' };
    const name = this.names[best] ?? null;
    const most = this.final[best] ?? bump.count(best);
    return {
      fact,
      said: `The hen sat down on ${name ? `${name}’s` : 'a guest’s'} ${most}.${most - n < 2 ? ' So close!' : ''}`,
    };
  }
  /** As it stood at the end, for the card: the floor is cleared by then. */
  private final: number[] = [];
  private names: (string | null)[] = [];
  private best = 0;
  /** (Asked for with every picture of the last seconds.) */
  private keeps(): void {
    this.final = Array.from({ length: CARS }, (_, i) => this.bump.count(i));
    this.names = this.final.map((_, i) => this.who(i));
    this.best = this.bump.tallest();
  }

  floor(): FloorView {
    const { bump, carrier } = this;
    return {
      yaw: this.looks,
      cars: Array.from({ length: CARS }, (_, i) => {
        const { x, z, a, is } = carrier.car(i);
        return { x, z, a, speed: Math.hypot(is.vx, is.vz), hats: bump.pile(i) };
      }),
      ...{ bumps: bump.done.length, tallest: bump.tallest(), sum: `${bump.n}/${bump.sum.toString(16)}` },
      triangles: carrier.triangles,
    };
  }

  dispose(): void {
    this.carrier.dispose();
  }
}
