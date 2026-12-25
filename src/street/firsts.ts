/**
 * What is told the first time (docs/plans/first-steps.md): a few words where the hand goes, each gone at the first right
 * move. No card, nothing to press: whoever knows already never waits for it. Pure sums, no screen: `StreetView` draws
 * whatever `now` says.
 */

/**
 * `walk` and `look`: the two thumbs, the first time down. `go`: the first time at a wheel. `way`: the first job.
 */
export type First = 'walk' | 'look' | 'go' | 'way';

/** How far they have to have gone by themselves before it goes (m), and turned the view (radians). */
export const ENOUGH = { walk: 1.2, look: 0.25, go: 8, way: 25 } as const;
/** The thumb that looks round is told for so long after they have begun to walk (s), and the job's way at most this long. */
const LINGER = { look: 7, way: 9 } as const;

/** What the first steps are read from, once a frame. */
export interface Seen {
  /** Metres walked since they came down. */
  walked: number;
  /** The way the camera looks. */
  yaw: number;
  driving: boolean;
  /** Metres a second. */
  speed: number;
  /** A job is on, and shows its way. */
  way: boolean;
}

/** Where it is kept that they have been told: the settings, by the words of a tip (`seenTips`). */
export interface Told {
  has(what: First): boolean;
  add(what: First): void;
}

export class Firsts {
  private readonly on = new Set<First>();
  private walkedAt: number | null = null;
  private yaw: number | null = null;
  private looked = 0;
  private walkedFor = 0;
  private driven = 0;
  private gone = 0;
  private wayFor = 0;

  constructor(private readonly told: Told) {
    if (told.has('walk')) return;
    this.on.add('walk');
    this.on.add('look');
  }

  /** What to say now, by the hand it is for. */
  get now(): readonly First[] {
    return [...this.on];
  }

  is(what: First): boolean {
    return this.on.has(what);
  }

  /** One frame of theirs. True when what is told has changed. */
  frame(dt: number, s: Seen): boolean {
    const was = this.on.size && [...this.on].join();
    this.feet(dt, s);
    this.wheel(dt, s);
    this.way(dt, s);
    return (this.on.size && [...this.on].join()) !== was;
  }

  private done(what: First): void {
    if (this.on.delete(what)) this.told.add(what);
  }

  private feet(dt: number, s: Seen): void {
    if (this.yaw !== null) {
      const by = s.yaw - this.yaw;
      // (The view swings round by itself behind somebody who walks or drives: only what they turn standing counts whole.)
      this.looked += Math.abs(Math.atan2(Math.sin(by), Math.cos(by))) * (s.speed > 0.3 ? 0.35 : 1);
    }
    this.yaw = s.yaw;
    this.walkedAt ??= s.walked;
    // (Whoever is in a car already knows their thumbs.)
    if (this.is('walk') && (s.driving || s.walked - this.walkedAt >= ENOUGH.walk)) this.done('walk');
    if (!this.is('look')) return;
    if (!this.is('walk')) this.walkedFor += dt;
    if (this.looked >= ENOUGH.look || this.walkedFor > LINGER.look || s.driving) this.done('look');
  }

  private wheel(dt: number, s: Seen): void {
    if (!s.driving) {
      this.on.delete('go');
      this.driven = 0;
      return;
    }
    if (!this.is('go')) {
      if (this.told.has('go')) return;
      this.on.add('go');
    }
    this.driven += Math.abs(s.speed) * dt;
    if (this.driven >= ENOUGH.go) this.done('go');
  }

  /** (After the wheel's own words, never with them.) */
  private way(dt: number, s: Seen): void {
    if (!s.way) {
      this.on.delete('way');
      return;
    }
    if (this.is('go') || this.is('walk')) return;
    if (!this.is('way')) {
      if (this.told.has('way')) return;
      this.on.add('way');
      this.gone = this.wayFor = 0;
    }
    this.gone += Math.abs(s.speed) * dt;
    this.wayFor += dt;
    if (this.gone >= ENOUGH.way || this.wayFor > LINGER.way) this.done('way');
  }
}
