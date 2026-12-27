import { Group, Matrix4 } from 'three';
import type { Person } from '../look/person';
import { henShape } from '../models/park/hen';
import type { Eyes } from './eyes';
import type { Aboard, Sat } from './ridden';
import { Toy, ToyPaint } from './rides/machine';
import { RATE, Watched, type Rider } from './rides/replay';

/**
 * The hen (docs/plans/theme-park.md, "All eight, one after another"): the one thing friends do to each other on every ride
 * whose button says "Hands up!". Whoever holds on as it falls away while a friend has both hands in the air gets a hen on
 * their head, for the photo and all the way home. It goes by when everybody's hands went up as the room heard of it, so it
 * sits on the same head on every page.
 */

/** It matters who has their hands up so long before the photo (s); it comes down in so long, `big` as toys are, … */
const HEN = { asks: 1, before: 0.45, comes: 0.4, goes: 0.6, home: 1.4, big: 1.35 } as const;
/** … and leans over its owner's forehead to look them in the eye: so long after the photo, for so long (s). */
const PEEKS = { after: 0.5, long: 1.9, eases: 0.28 } as const;

/** Which of them held on at that moment (s into the round), if there was somebody who didn't. */
export function heldOn(
  riders: ReadonlyMap<number, Pick<Rider, 'moves' | 'since'>>,
  at: number,
): { held: number[]; up: number } {
  const tick = Math.floor(at * RATE);
  const [held, up]: [number[], number[]] = [[], []];
  for (const [seat, { moves, since }] of riders) {
    // (Whoever came later wasn't there.)
    if ((since ?? 0) > tick) continue;
    let out = false;
    for (const o of moves) if (o.tick <= tick) out = o.out;
    (out ? up : held).push(seat);
  }
  return { held: up.length ? held.sort((a, b) => a - b) : [], up: up.length };
}

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (v: number) => clamp(v) ** 2 * (3 - 2 * clamp(v));
const M = new Matrix4();
const TURN = new Matrix4();
const HEAD = new Matrix4();

export class Hens {
  readonly group = new Group();
  private readonly paint = new ToyPaint();
  private readonly toys: Toy[] = [];
  private readonly watched = new Watched();
  private last = 0;
  /** In which seats there is one, how many had their hands up, and how many there were. */
  private on: readonly number[] = [];
  private up = 0;
  private many = 0;
  private said = false;
  /** The player themself, while the photo is taken; otherwise they only see it as it looks them in the eye. */
  me: Person | null = null;
  /** What the card at the end says of it. */
  card: string | null = null;

  /** `root`: what they are drawn in, once there is one. `photoAt`, `seconds`: into the round. */
  constructor(
    private readonly root: Group,
    private readonly photoAt: number,
    private readonly seconds: number,
  ) {}

  /** Is there one at all? (A photo needs more room at the top then.) */
  get any(): boolean {
    return this.on.length > 0;
  }
  has(seat: number): boolean {
    return this.on.includes(seat);
  }

  /** Everybody where they are; `who` has their looks, as they are drawn just now. */
  show(a: Aboard, who: { of(id: number): Person | undefined }): void {
    const { t, time, mine = -1 } = a;
    if (t < this.last) {
      this.watched.again();
      this.on = [];
      this.up = this.many = 0;
      this.said = false;
    }
    // (In the queue the last round's is still to be read.)
    if (t && t < 1) this.card = null;
    this.last = t;
    const riders = t && t < this.photoAt + 1.5 ? this.watched.riders(a, Infinity, false) : null;
    // (None comes to an empty seat.)
    for (const seat of riders?.keys() ?? [])
      if (seat !== mine && !a.all.some((o) => o.seat === seat)) riders!.delete(seat);
    if (riders && t >= this.photoAt - HEN.before) {
      this.many = riders.size;
      const { held, up } = heldOn(riders, this.photoAt - HEN.asks);
      this.up = up;
      this.on = this.many > 1 ? held : [];
    }
    // (Made while they are still in the queue, and not as it falls.)
    if (a.all.length && !this.toys.length) this.toy(0);
    let n = 0;
    const [u, v] = [
      clamp((t - this.photoAt + HEN.before) / HEN.comes),
      clamp((t - this.seconds + HEN.home) / HEN.goes),
    ];
    if (t && v < 1)
      for (const seat of this.on) {
        const o = a.all.find((q) => q.seat === seat);
        const p = seat === mine ? this.me : o && who.of(o.id);
        if (!p) continue;
        const wobble = time ? Math.sin(time * 7 + seat * 2) * 0.06 : 0;
        M.multiplyMatrices(p.group.matrix, p.onTop(HEAD));
        M.multiply(TURN.makeTranslation(-0.02, -0.035 + 1.4 * (1 - u) ** 2 + 1.3 * v * v, 0));
        M.multiply(TURN.makeRotationY((1 - u) * 4 + v * 5)).multiply(TURN.makeRotationZ(wobble));
        const k = HEN.big * (1 - v);
        M.multiply(TURN.makeScale(k, k, k));
        this.toy(n++).at(M);
      }
    this.drawn(n);
  }

  /** In their own eyes: it leans over their forehead. Asked after every `show`. */
  eyes(s: Sat, e: Eyes): void {
    this.sat = s;
    const since = this.last - this.photoAt - PEEKS.after;
    if (!this.has(s.seat) || since <= 0 || since >= PEEKS.long) return;
    const k = smooth(since / PEEKS.eases) * smooth((PEEKS.long - since) / PEEKS.eases);
    const nods = s.calm ? 0 : Math.max(0, Math.sin(since * 9)) * 0.12;
    M.makeBasis(e.look, e.up, e.side).setPosition(e.at);
    M.multiply(TURN.makeTranslation(0.56, 0.57 + 0.3 * (1 - k), 0));
    M.multiply(TURN.makeRotationZ(-2.5 + nods));
    this.toy(this.shown).at(M);
    this.drawn(this.shown + 1);
  }

  /** Has it just sat down on somebody, or found nobody? What to say about it, once. */
  tells(): string | null {
    const s = this.sat;
    if (!s || this.said || this.last < this.photoAt + 0.35 || this.many < 2) return null;
    this.said = true;
    const { on, up } = this;
    if (this.last > this.photoAt + 3) return null;
    if (on.includes(s.seat)) {
      this.card = 'And a hen on your head. Cluck!';
      return 'Cluck! You held on, so the hen is yours.';
    }
    if (on.length) {
      const one = on.length === 1 && s.mates.find((o) => o.seat === on[0]);
      const who = (one && s.nameOf?.(one.id)) || 'Your friends';
      this.card = `And ${one ? who : 'your friends'} got the hen!`;
      return `${who} held on. Cluck, cluck!`;
    }
    return up ? 'All hands up! The hen has nowhere to sit.' : 'Nobody’s hands up? Cluck, cluck, cluck!';
  }

  /** Is it just now that one sits down on somebody (0: no; the louder the nearer)? */
  clucks(from: number, to: number, seat: number): number {
    const at = this.photoAt - HEN.before + HEN.comes;
    const home = this.seconds - HEN.home;
    if (!this.on.length || !((from < at && to >= at) || (from < home && to >= home))) return 0;
    return this.has(seat) ? 1 : 0.6;
  }

  /** The player, as they were asked for last. */
  private sat: Sat | null = null;
  private shown = 0;
  private toy(i: number): Toy {
    let toy = this.toys[i];
    if (!toy) {
      this.toys[i] = toy = new Toy(HEN_SHAPE, this.paint);
      this.group.add(toy.group);
    }
    return toy;
  }
  private drawn(n: number): void {
    this.shown = n;
    if (n && !this.group.parent) this.root.add(this.group);
    this.toys.forEach((o, i) => (o.group.visible = i < n));
  }

  dispose(): void {
    for (const o of this.toys) o.dispose();
    this.paint.dispose();
    this.group.removeFromParent();
  }
}

let shape: ReturnType<typeof henShape> | null = null;
const HEN_SHAPE = () => (shape ??= henShape());
