import { Arrive } from './arrive';
import { rideTo } from './choose';
import type { CityMap } from './cityMap';
import { quickness, result, RULES } from './rules';
import { stopWord, type Reader } from './tell';
import {
  pick,
  type Clock,
  type Job,
  type JobEvent,
  type Me,
  type Result,
  type Roll,
  type Stop,
} from './types';
import { FIRST, short, TAXI, where } from './words';

const R = RULES.taxi;
const capital = (words: string) => words[0]!.toUpperCase() + words.slice(1);

/** Somebody wants to go somewhere: fetch them, take them there, quickly and without spilling them. */
export class Taxi implements Job {
  readonly kind = 'taxi';
  readonly strict = false;
  readonly who: string;
  aboard = false;
  /** How they feel about it: 1 beaming, 0 rather green. */
  smile = 1;
  coins = 0;
  result: Result | null = null;
  of = 0;
  private took = 0;
  private par = 0;
  private quiet = 0;
  private hurried = false;
  private events: JobEvent[] = [];
  private readonly arrive = new Arrive();
  private at: Me | null = null;

  /** Null where nobody can be taken anywhere. */
  static make(map: CityMap, fare: Stop, not: ReadonlySet<number>, roll: Roll): Taxi | null {
    const to = rideTo(map, fare, not, roll);
    return to && new Taxi(map, fare, to, roll);
  }

  private constructor(
    private readonly map: CityMap,
    public fare: Stop,
    public to: Stop,
    private readonly roll: Roll,
    who?: string,
  ) {
    this.who = who ?? pick(FIRST, roll);
    this.events.push({ what: 'start' });
  }

  get goals(): readonly Stop[] {
    return this.result ? [] : [this.aboard ? this.to : this.fare];
  }

  get line(): string {
    return this.aboard ? `${this.who} to ${short(this.to)}` : `Pick up ${this.who}`;
  }

  get left(): number | null {
    return this.aboard ? Math.max(0, this.of - this.took) : null;
  }

  private clock(from: { x: number; z: number; heading?: number }): void {
    const way = this.map.route(from, this.to);
    this.par = (way?.seconds ?? 20) + RULES.setOff;
    this.of = this.par * R.slack;
    this.took = 0;
    this.hurried = false;
  }

  step(me: Me, dt: number): void {
    this.at = me;
    if (this.result) return;
    const there = this.arrive.step(me, dt, this.goals);
    if (!this.aboard) {
      if (!there || !me.driving) return;
      this.aboard = true;
      this.clock(me);
      this.events.push({ what: 'aboard', stop: this.fare });
      this.say(pick(TAXI.hop, this.roll).replace('{place}', where(this.to)));
      return;
    }
    if (!me.held) this.took += dt;
    this.quiet -= dt;
    if (me.bump > 1.5) {
      this.smile = Math.max(0, this.smile - Math.min(R.most, me.bump * R.bump));
      this.events.push({ what: 'ouch' });
      this.grumble(TAXI.ouch);
    }
    if (me.rough && Math.abs(me.speed) > 3) {
      this.smile = Math.max(0, this.smile - R.rough * dt);
      this.grumble(TAXI.rough);
    }
    if (!this.hurried && this.of - this.took < 6) {
      this.hurried = true;
      this.events.push({ what: 'hurry' });
    }
    if (there) this.finish();
  }

  private grumble(words: readonly string[]): void {
    if (this.quiet > 0) return;
    this.quiet = 3.5;
    this.say(pick(words, this.roll));
  }

  private say(words: string): void {
    this.events.push({ what: 'say', words: capital(words) });
  }

  private finish(): void {
    const quick = quickness(R.quick, this.took, this.par, R.slack);
    const smooth = Math.round(R.smooth * this.smile);
    const words = this.smile > 0.8 ? TAXI.happy : this.smile > 0.4 ? TAXI.fine : TAXI.shaken;
    this.result = result('taxi', true, `${this.who} is there!`, pick(words, this.roll), [
      { label: 'Fare', coins: R.fare },
      { label: 'Quick', coins: quick },
      { label: 'Smooth', coins: smooth },
    ]);
    this.coins = this.result.coins;
    this.events.push({ what: 'away', stop: this.to }, { what: 'done', won: true });
  }

  changed(): void {
    if (this.result) return;
    const { map, at } = this;
    const from = at ?? this.fare;
    const good = (s: Stop) => map.stands(s) && !!map.route(from, s);
    if (!this.aboard) {
      // Whoever waited has another way home: nothing was earned, and nothing lost.
      if (good(this.fare) && map.stands(this.to) && map.route(this.fare, this.to)) return;
      this.giveIn('The street they were on has gone.');
      return;
    }
    if (good(this.to)) return;
    const on = map.on(from.x, from.z);
    const here = on && { ...this.fare, id: this.fare.id, x: from.x, z: from.z };
    const to = here && rideTo(map, here, new Set([this.to.id]), this.roll);
    if (!to) return this.giveIn('The road has gone! I’ll walk from here. Thank you!');
    this.to = to;
    this.clock(from);
    this.events.push({ what: 'changed' });
    this.say(`Oh! The road’s gone. ${where(to)}, then!`);
  }

  back(me: Me): void {
    this.at = me;
    if (this.result) return;
    if (!this.aboard) return this.say(`${this.who} is still waiting for you!`);
    const way = this.map.route(me, this.to)?.seconds ?? 20;
    if ((way + RULES.setOff) * R.slack > this.left!) this.clock(me);
    this.say(pick(TAXI.back, this.roll).replace('{place}', capital(where(this.to))));
  }

  private giveIn(words: string): void {
    const paid = this.aboard ? R.fare : 0;
    this.result = result('taxi', this.aboard, 'Change of plan', words, [{ label: 'Fare', coins: paid }]);
    this.coins = this.result.coins;
    this.events.push({ what: 'done', won: false });
  }

  // With a friend who rides along (`shared.ts`) ----------------------------------------------------------

  tells(): number[] {
    const { aboard, who, smile, fare, to } = this;
    return [+aboard, FIRST.indexOf(who), smile * 100, ...stopWord(fare), ...stopWord(to)];
  }

  /** A friend's go as their page tells it: a new one, or this page's own of it made to be the same. */
  static shown(r: Reader, was: Taxi | null, clock: Clock, roll: Roll): Taxi | null {
    const [aboard, who, smile] = [r.yes(), r.of(FIRST), r.num(0, 100) / 100];
    const [fare, to] = [r.stop([was?.fare]), r.stop([was?.to])];
    if (r.bad || !fare || !to) return null;
    const t = was ?? new Taxi(r.map, fare, to, roll, who);
    const before = was && { aboard: was.aboard, smile: was.smile };
    Object.assign(t, { aboard, smile, fare, to, of: clock.of, took: clock.of - (clock.left ?? clock.of) });
    if (!before) t.events = [];
    else if (aboard && !before.aboard) {
      t.events.push({ what: 'aboard', stop: fare });
      t.say(pick(TAXI.hop, roll).replace('{place}', where(to)));
    } else if (smile < before.smile - 0.03) {
      t.events.push({ what: 'ouch' });
      t.grumble(TAXI.ouch);
    }
    return t;
  }
  drift(_me: Me, dt: number): void {
    if (this.aboard && !this.result) this.took += dt;
    this.quiet -= dt;
  }
  ends(r: Result): void {
    this.result = r;
    this.coins = r.coins;
    if (r.won) this.events.push({ what: 'away', stop: this.to });
    this.events.push({ what: 'done', won: r.won });
  }

  told(): JobEvent[] {
    return this.events.splice(0);
  }
}
