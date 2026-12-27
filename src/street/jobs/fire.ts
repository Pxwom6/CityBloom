import { Arrive } from './arrive';
import { fireFrom } from './choose';
import type { CityMap } from './cityMap';
import type { Flame } from './hose';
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
import { FIRE, short, where } from './words';

const R = RULES.fire;
const REST = { heading: 0, speed: 0, driving: true, bump: 0, rough: false };

/** Get there, aim the hose, put the cheeky flames out. The city's own fires are the fire service's all the while. */
export class Fire implements Job {
  readonly kind = 'fire';
  readonly strict = false;
  hosing = false;
  flames: Flame[] = [];
  coins = 0;
  result: Result | null = null;
  of = 0;
  private par = 0;
  private took = 0;
  private hosed = 0;
  /** The flames that water is on this frame, one for each hose. */
  private wet: number[] = [];
  /** Friends have their hoses on: it goes on though the player has none in their hands. */
  helped = false;
  private quick = 0;
  private events: JobEvent[] = [{ what: 'start' }];
  private readonly arrive = new Arrive();
  private at: Me;

  /** `perch` finds where on a building's front flames can sit (the picture knows its shape). */
  static make(
    map: CityMap,
    me: Me,
    not: ReadonlySet<number>,
    roll: Roll,
    perch: (s: Stop) => Flame[],
  ): Fire | null {
    const call = fireFrom(map, me.x, me.z, not, roll);
    return call && new Fire(map, me, call.stop, call.real, roll, perch);
  }

  private constructor(
    private readonly map: CityMap,
    me: Me,
    public to: Stop,
    public real: boolean,
    private readonly roll: Roll,
    private readonly perch: (s: Stop) => Flame[],
  ) {
    this.at = me;
    this.flames = perch(to);
    this.clock();
    this.events.push({ what: 'say', words: `Flames at ${where(to)}!` });
  }

  private clock(): void {
    const way = this.map.route(this.at, this.to);
    this.par = (way?.seconds ?? 20) + RULES.setOff;
    this.of = this.par * R.slack;
    this.took = 0;
  }

  get goals(): readonly Stop[] {
    return this.result || (this.hosing && this.near) ? [] : [this.to];
  }

  /** Is the player where the hose reaches? */
  get near(): boolean {
    return Math.hypot(this.at.x - this.to.px, this.at.z - this.to.pz) < R.reach - 5;
  }

  /** The hose is on: they are out of the car, and near enough. */
  get spraying(): boolean {
    return this.hosing && !this.at.driving && this.near && !this.result;
  }

  get burningLeft(): number {
    return this.flames.filter((f) => f.heat > 0).length;
  }

  get line(): string {
    if (!this.hosing) return `Fire at ${short(this.to)}!`;
    if (this.at.driving) return 'Hop out and grab the hose!';
    if (!this.near) return 'Back to the fire!';
    const n = this.burningLeft;
    return `Look at a flame to soak it · ${n} left`;
  }

  get left(): number | null {
    return this.hosing ? null : Math.max(0, this.of - this.took);
  }

  /** Which flame the water is on this frame (`aim`), or -1: once for each who has a hose. */
  soak(k: number): void {
    if (k >= 0) this.wet.push(k);
  }

  step(me: Me, dt: number): void {
    this.at = me;
    if (this.result) return;
    if (!this.hosing) {
      if (!me.held) this.took += dt;
      if (this.real && !(this.map.world.buildings.get(this.to.id)?.fire ?? 0)) return this.beaten();
      if (!this.arrive.step(me, dt, [this.to])) return;
      this.hosing = true;
      this.quick = quickness(R.quick, this.took, this.par, R.slack);
      this.coins = R.call + this.quick;
      // (Its front may have looked otherwise from afar, or have been a scaffold then.)
      if (!this.flames.length) this.flames = this.perch(this.to);
      this.events.push({ what: 'arrived' });
      if (!this.flames.length) this.finish();
      return;
    }
    if (!this.spraying && !this.helped) return;
    this.hosed += dt;
    this.flames.forEach((f, k) => {
      if (f.heat <= 0) return;
      // (Two hoses on one flame: twice as quick.)
      const wet = this.wet.filter((w) => w === k).length;
      if (!wet) f.heat = Math.min(1, f.heat + R.regrow * dt);
      else if ((f.heat -= (dt * wet) / R.soak) <= 0) {
        f.heat = 0;
        this.coins += R.each;
        this.events.push({ what: 'out' }, { what: 'say', words: pick(FIRE.out, this.roll) });
      } else this.events.push({ what: 'hiss' });
    });
    this.wet = [];
    if (!this.burningLeft) this.finish();
  }

  /** The fire service was quicker: no matter, they are thanked for coming. */
  private beaten(): void {
    this.result = result('fire', true, 'Already out!', FIRE.beaten, [{ label: 'For coming', coins: 50 }]);
    this.coins = this.result.coins;
    this.events.push({ what: 'done', won: true });
  }

  private finish(): void {
    const n = Math.max(1, this.flames.length);
    // (Six flames' worth, however many there was room for on its front.)
    const flames = Math.round(R.each * R.flames * (this.flames.length ? 1 : 0));
    const tidy = quickness(R.tidy, this.hosed, R.hose * (n / R.flames) + 4, 2.2);
    this.result = result('fire', true, 'Fire’s out!', this.real ? FIRE.real : pick(FIRE.done, this.roll), [
      { label: 'Call-out', coins: R.call },
      { label: 'Quick', coins: this.quick },
      { label: 'Flames', coins: flames },
      { label: 'Good aim', coins: this.flames.length ? tidy : 0 },
    ]);
    this.coins = this.result.coins;
    this.events.push({ what: 'cheer' }, { what: 'done', won: true });
  }

  changed(): void {
    if (this.result) return;
    const { map, at } = this;
    if (this.hosing) {
      // (The house comes down while they spray it: its flames hang in the air no longer, and the job is done.)
      const { kind, id } = this.to;
      if (kind === 'street' || (kind === 'civic' ? map.world.civics : map.world.buildings).has(id)) return;
      for (const f of this.flames) f.heat = 0;
      return this.finish();
    }
    if (map.stands(this.to) && map.route(at, this.to)) return;
    const next = fireFrom(map, at.x, at.z, new Set([this.to.id]), this.roll);
    if (!next) {
      this.result = result('fire', false, 'False alarm', 'The road has gone, and so has the fire.', []);
      this.events.push({ what: 'done', won: false });
      return;
    }
    this.to = next.stop;
    this.real = next.real;
    this.flames = this.perch(this.to);
    this.clock();
    this.events.push({ what: 'changed' }, { what: 'say', words: `Another one! ${where(this.to)}!` });
  }

  back(me: Me): void {
    this.at = me;
    if (this.result) return;
    const { of, took, par } = this;
    this.clock();
    if (this.of < of - took) Object.assign(this, { of, took, par });
    this.events.push({ what: 'say', words: FIRE.back });
  }

  // With a friend who rides along (`shared.ts`) ----------------------------------------------------------

  /** `hose`: what the driver's own is doing (`Fellow.hose`). */
  tells(hose = 0): number[] {
    const { hosing, real, to, flames } = this;
    const near = (v: number, to: number) => (v - to) * 100;
    return [
      ...[+hosing, +real, ...stopWord(to), hose, flames.length],
      ...flames.flatMap((f) => [
        ...[near(f.x, to.px), f.y * 100, near(f.z, to.pz)],
        ...[Math.atan2(f.nz, f.nx) * 100, Math.ceil(f.heat * 100)],
      ]),
    ];
  }
  /** On a friend's go: what the driver's hose is doing, and how hot the flames are by the last that was heard. */
  theirs = 0;
  private heats: number[] = [];

  /** A friend's go as their page tells it: a new one, or this page's own of it made to be the same. */
  static shown(r: Reader, was: Fire | null, clock: Clock, roll: Roll): Fire | null {
    const [hosing, real] = [r.yes(), r.yes()];
    const to = r.stop([was?.to]);
    const hose = r.num(0, R.flames + 2);
    const said = Array.from({ length: r.num(0, R.flames) }, () => {
      const [x, y, z] = [r.num(-3000, 3000), r.num(-1e4, 4e4), r.num(-3000, 3000)];
      const turn = r.num(-315, 315) / 100;
      return { x, y, z, nx: Math.cos(turn), nz: Math.sin(turn), heat: r.num(0, 100) / 100 };
    });
    if (r.bad || !to) return null;
    const flames = said.map((f) => ({ ...f, x: to.px + f.x / 100, y: f.y / 100, z: to.pz + f.z / 100 }));
    const t = was ?? new Fire(r.map, { ...REST, x: to.x, z: to.z }, to, real, roll, () => flames);
    if (!was) t.events = [{ what: 'say', words: `Flames at ${where(to)}!` }];
    if (t.flames.length !== flames.length || t.to !== to) t.flames = flames;
    if (hosing && !t.hosing) t.events.push({ what: 'arrived' });
    flames.forEach((f, k) => {
      if (f.heat > 0 || t.flames[k]!.heat <= 0) return;
      t.flames[k]!.heat = 0;
      if (was) t.events.push({ what: 'out' }, { what: 'say', words: pick(FIRE.out, roll) });
    });
    t.heats = flames.map((f) => f.heat);
    const took = clock.of - (clock.left ?? clock.of);
    return Object.assign(t, { hosing, real, to, theirs: hose, of: clock.of, took });
  }
  drift(me: Me, dt: number): void {
    this.at = me;
    if (!this.hosing && !this.result) this.took += dt;
    const k = 1 - Math.exp(-dt / 0.12);
    this.flames.forEach((f, n) => f.heat > 0 && (f.heat += ((this.heats[n] ?? f.heat) - f.heat) * k));
  }
  ends(r: Result): void {
    for (const f of this.flames) f.heat = 0;
    this.result = r;
    this.coins = r.coins;
    if (r.won) this.events.push({ what: 'cheer' });
    this.events.push({ what: 'done', won: r.won });
  }

  told(): JobEvent[] {
    return this.events.splice(0);
  }
}
