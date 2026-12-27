import { Vector3 } from 'three';
import { POT_WORDS } from '../../data/digs/teapot';
import type { DigEffects } from '../../render/dig/show';
import { HOPS, homeOf, LANDS, LID, POPS, potAt, poseAt, POURS, pullAt } from '../../render/dig/teapotPieces';
import { COLD, TeapotShow } from '../../render/dig/teapotShow';
import { RIM } from '../../render/dig/teapotBody';
import { DEEPEST } from '../../render/dig/pit';
import type { Offer, StreetHost } from '../parts';
import type { Down, FindPlay, Mate } from './find';
import { Peek } from './teapotPeek';
import { potSound } from './teapotSounds';

/**
 * Round the teapot, once it stands there (docs/plans/the-dig.md): two ropes to its lid, six steps apart, for two people or
 * one with quick legs; a spout that pours into a cup one can sit in; and a jug. Every page works it out by itself: all it
 * hears of a friend is which rope they have pulled.
 */

/** What a friend's page is told of (`Hands.did`). */
export const PART = { l: 1, r: 2, pour: 3, moo: 4 } as const;
/** So near one has to be (m), and so far out from the pot's middle one stands for a rope. */
const NEAR = 2.1;
const STANDS = 5.6;
/** A rope stays down for so long (s): in that time the other one has to be. And the lid stays up for so long. */
export const HOLDS = 4.2;
export const OPEN = 6.5;
/** How the tea gets into the cup: so long (s), so much higher each time (m), and how full is full. */
const POUR = { long: 3.1, each: 0.075, full: 1.4, empty: 0.72, slurps: 1.5 };
/** One sees it, and then one is told (s). */
const PAUSE = 0.7;
/** The lid is off, and so soon after one has a look in (s). */
const LOOKS = 0.35;

type Side = 'l' | 'r';
const toward = (from: number, to: number, by: number): number =>
  from + Math.max(-by, Math.min(by, to - from));

export class TeapotPlay implements FindPlay {
  private clock = 0;
  private show: TeapotShow | null = null;
  /** Until when each rope is down, and the lid up. */
  private readonly down: Record<Side, number> = { l: -1, r: -1 };
  private open = -1;
  private splashed = false;
  /** Until when a rope the player pulled is down: whoever helped has a look in. And when that is, and what is said. */
  private mine = -1;
  private peek: { at: number; words: string } | null = null;
  /** Since when it has been pouring (s), and how high the tea is to be. */
  private poured = Infinity;
  private level = COLD;
  /** Somebody very big has the cup, since when (s). */
  private slurp = Infinity;
  private inCup = false;
  private readonly said = new Map<string, number>();
  private soon: { words: string; at: number } | null = null;
  private was: number;

  constructor(
    private readonly street: StreetHost,
    private readonly effects: DigEffects,
  ) {
    this.was = effects.find instanceof TeapotShow ? effects.find.rising : Infinity;
  }

  /** The next of a list of words: each in its turn. */
  private next(name: string, list: readonly string[]): string {
    const n = this.said.get(name) ?? 0;
    this.said.set(name, n + 1);
    return list[n % list.length]!;
  }
  /** (Once one has seen what they are about.) */
  private say(name: string, list: readonly string[]): void {
    this.soon = { words: this.next(name, list), at: this.clock + PAUSE };
  }

  frame(dt: number, o: Down): void {
    const show = (this.show = o.show instanceof TeapotShow ? o.show : null);
    this.clock += dt;
    if (!show) return;
    this.rises(show);
    if (!show.stands) return;
    this.lids(show, dt, o);
    this.tea(show, dt);
    const { me } = o;
    const inCup = TeapotShow.inCup(me.x, me.z) && me.y < DEEPEST + 1.35 && me.y > DEEPEST + 0.6;
    if (inCup && !this.inCup) {
      potSound(this.street.sound(), 'plunge');
      this.say('swim', POT_WORDS.swim);
    }
    this.inCup = inCup;
    if (this.peek && this.clock >= this.peek.at) {
      // (The pot is three floors high: from beside it one would hear of them, and never see them.)
      // (And whoever has hopped into a car meanwhile, their own or a friend's, is on their way.)
      const { lens, car, guest } = this.street;
      if (!lens && !car && !guest) this.street.lens = new Peek(this.street, this.effects, this.peek.words);
      this.peek = null;
      this.street.game.drawNow();
    }
    if (this.soon && this.clock >= this.soon.at) {
      this.street.say(this.soon.words);
      this.soon = null;
    }
  }

  /** What one hears as it comes up, for whoever is down there. */
  private rises(show: TeapotShow): void {
    const [a, b] = [this.was, show.rising];
    this.was = b;
    if (a >= POPS || b <= a) return;
    const past = (t: number) => a < t && b >= t;
    const bus = this.street.sound();
    if (past(0)) potSound(bus, 'rattle');
    for (const h of HOPS) if (past(h.at + 0.02)) potSound(bus, 'clink', { how: h.from / 3 });
    if (past(HOPS[0].at)) potSound(bus, 'pop', { how: 0.2 });
    if (past(LID.from)) potSound(bus, 'saucer');
    if (past(LANDS)) potSound(bus, 'clink', { how: 1 });
    if (past(LID.on)) potSound(bus, 'clatter');
    if (past(LID.on + 0.45)) potSound(bus, 'toot');
    if (past(POPS - 0.1)) this.street.sounds.play('wellDone');
  }

  // ---------------------------------------------------------------- the lid

  private pull(side: Side, mine: boolean): void {
    const { down, clock } = this;
    if (mine) this.street.game.mates.here?.did(PART[side]);
    if (this.open > clock) return;
    down[side] = clock + HOLDS;
    if (mine) this.mine = clock + HOLDS;
    const bus = this.street.sound();
    potSound(bus, 'lid', { gain: mine ? 1 : 0.8 });
    if (down.l <= clock || down.r <= clock) {
      if (!mine) return;
      const n = this.said.get('shut') ?? 0;
      potSound(bus, 'moles', { gain: 0.5, after: 0.2 });
      // (The second time one is told how, too.)
      if (n === 1) this.soon = { words: POT_WORDS.help, at: clock + PAUSE };
      else this.say('shut', POT_WORDS.shut);
      this.said.set('shut', n + 1);
      return;
    }
    this.open = clock + OPEN;
    down.l = down.r = -1;
    this.splashed = false;
    potSound(bus, 'lid', { how: 1, after: 0.12 });
    potSound(bus, 'moles', { after: 0.5 });
    if (this.mine <= clock) return this.say('open', POT_WORDS.open);
    this.peek = { at: clock + LOOKS, words: this.next('open', POT_WORDS.open) };
    this.soon = null;
  }

  private lids(show: TeapotShow, dt: number, { me }: Down): void {
    const { lift } = show.played;
    const { clock, down } = this;
    const up = this.open > clock;
    for (const side of ['l', 'r'] as const) {
      const on = up || down[side] > clock;
      lift[side] = toward(lift[side], on ? 1 : 0, dt * (on ? 5 : 3));
    }
    const was = lift.open;
    lift.open = toward(lift.open, up ? 1 : 0, dt * (up ? 1.5 : 1.9));
    if (was > 0 && lift.open === 0) potSound(this.street.sound(), 'clatter', { gain: 0.8 });
    // They splash whoever let the draught in.
    if (this.splashed || !up || clock < this.open - OPEN + 2.4) return;
    this.splashed = true;
    const from = new Vector3(0, RIM.y + 0.5, 0).applyMatrix4(potAt(poseAt(Infinity)));
    const { lens } = this.street;
    const to = lens instanceof Peek ? lens.from : new Vector3(me.x, me.y + 1.7, me.z);
    const far = Math.hypot(to.x - from.x, to.z - from.z);
    if (far > 14) return;
    potSound(this.street.sound(), 'plunge', { gain: 0.8 });
    for (let k = 0; k < 9; k++) {
      const v = to
        .clone()
        .sub(from)
        .multiplyScalar(1.9 + Math.random() * 0.3);
      show.steam.puff(from, v.x + Math.random() - 0.5, 3.4 + Math.random(), v.z + Math.random() - 0.5, 0.1 + Math.random() * 0.14, 1.3); // prettier-ignore
    }
  }

  // ---------------------------------------------------------------- the tea

  private pours(mine: boolean): void {
    if (this.poured < POUR.long || this.slurp < POUR.slurps + 1.6) return;
    if (mine) this.street.game.mates.here?.did(PART.pour);
    this.poured = 0;
    this.level = Math.min(POUR.full, this.level + POUR.each);
    potSound(this.street.sound(), 'pour', { after: 0.55, gain: mine ? 1 : 0.8 });
    if (mine) this.say('poured', POT_WORDS.poured);
  }

  private tea(show: TeapotShow, dt: number): void {
    const { played } = show;
    this.poured += dt;
    this.slurp += dt;
    const t = this.poured;
    const bows = t < POUR.long - 0.5;
    played.bow = toward(played.bow, bows ? 1 : 0, dt * 1.7);
    played.pour = toward(played.pour, bows && t > 0.55 ? 1 : 0, dt * 5);
    if (t > 0.9 && t - dt <= POUR.long + 0.3 && t > POUR.long + 0.3 && this.level >= POUR.full - 0.01) {
      // That is a cup of tea, and somebody has been waiting for one.
      this.slurp = 0;
      this.level = POUR.empty;
      potSound(this.street.sound(), 'slurp');
      this.say('slurp', POT_WORDS.slurp);
      if (this.soon) this.soon.at = this.clock + 1.9;
    }
    // (The one is poured, and the other isn't.)
    const by = this.slurp < POUR.slurps + 1 ? (POUR.full - POUR.empty) / POUR.slurps : POUR.each / 1.6;
    if (this.slurp > 0.1 && (t > 0.9 || played.level > this.level)) played.level = toward(played.level, this.level, dt * by); // prettier-ignore
  }

  private moo(mine: boolean): void {
    potSound(this.street.sound(), 'moo', { gain: mine ? 1 : 0.7 });
    if (!mine) return;
    this.street.game.mates.here?.did(PART.moo);
    this.say('moo', POT_WORDS.moo);
  }

  // ----------------------------------------------------------------

  heard(_who: Mate, part: number): void {
    if (!this.show?.stands) return;
    if (part === PART.l) this.pull('l', false);
    if (part === PART.r) this.pull('r', false);
    if (part === PART.pour) this.pours(false);
    if (part === PART.moo) this.moo(false);
  }

  offer(me: { x: number; z: number }): Offer | null {
    const { show } = this;
    if (!show?.stands || this.inCup) return null;
    const away = (p: { x: number; z: number }) => Math.hypot(p.x - me.x, p.z - me.z);
    const jug = homeOf('jug', show.state)!.elements;
    const list: Offer[] = [];
    if (this.open <= this.clock)
      for (const side of ['l', 'r'] as const)
        if (this.down[side] <= this.clock)
          list.push({ ...POT_WORDS.pull, away: away(pullAt(side, STANDS)), go: () => this.pull(side, true) });
    if (this.poured >= POUR.long) list.push({ ...POT_WORDS.pour, away: away(POURS), go: () => this.pours(true) }); // prettier-ignore
    list.push({ ...POT_WORDS.jug, away: away({ x: jug[12]!, z: jug[14]! }) - 0.4, go: () => this.moo(true) });
    return list.filter((o) => o.away < NEAR).sort((a, b) => a.away - b.away)[0] ?? null;
  }
}
