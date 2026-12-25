/**
 * What another player's page says of itself a few times a second (where they point, what they hold, what
 * they look at), moved evenly between the words instead of from one to the next (net-smooth).
 */
export class Glide {
  private from: number[] | null = null;
  private to: number[] | null = null;
  private at = 0;

  /** `span`: how long a word lasts (ms), about as far apart as they come; `far`: further than this is a jump. */
  constructor(
    private readonly span: number,
    private readonly far = Infinity,
  ) {}

  /** The latest word. The same one again changes nothing. */
  aim(to: readonly number[] | null, now: number): void {
    if (!to) {
      this.from = this.to = null;
      return;
    }
    const was = this.to;
    if (was && was.length === to.length && was.every((v, i) => v === to[i])) return;
    const here = this.now(now);
    this.to = [...to];
    this.at = now;
    // The first word, another kind of thing, or a leap across the map: straight there.
    const same = here && here.length === to.length;
    this.from =
      same && Math.hypot(...to.slice(0, 2).map((v, i) => v - here[i]!)) <= this.far ? here : [...to];
  }

  /** Where it is now. */
  now(now: number): number[] | null {
    if (!this.to || !this.from) return null;
    const k = Math.min(1, Math.max(0, (now - this.at) / this.span));
    if (k === 1) return this.to;
    return this.to.map((v, i) => this.from![i]! + (v - this.from![i]!) * k);
  }
}

/** `yaw` said again as the turn nearest to `near`, so a view glides the short way round. */
export function nearTurn(yaw: number, near: number): number {
  const d = (((yaw - near + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  return near + d - Math.PI;
}
