import type { Game } from '../game';
import { GEARS, Pace, streetFps, THIRTY, type Gear } from '../street/pace';

/**
 * How a phone draws a ride, from the finest down. The world rushes by, so sixty frames a second is the last thing to
 * go: the picture is made coarser first, further than the street ever does it at sixty.
 */
export const RIDE: readonly Gear[] = [
  ...GEARS.filter((g) => g.fps === 60),
  { fps: 60, sharp: 1, shade: false },
  ...GEARS.filter((g) => g.fps === 30),
];
const SLOW = RIDE.findIndex((g) => g.fps === 30);

/** The gear this page's last ride ended in: the next starts one up from it. */
let last: number | null = null;

/**
 * A ride's own gears (`Pace`), whether they sat down from the map or from the street. The street's were chosen for the
 * street, and never go up again there: a phone that had been busy for two seconds on the way to the park drew every
 * ride afterwards at thirty frames a second, with three quarters of each frame left over.
 */
export class RideGears {
  private pace: Pace;

  constructor(private readonly game: Game) {
    this.pace = this.from(last === null ? this.asInStreet() : last - 1);
    this.shift();
  }

  /** Where the street has got to, as long as that is still sixty: no need to find it all out again. */
  private asInStreet(): number {
    const { gear } = this.game.street ?? { gear: 0 };
    return gear && gear < THIRTY ? gear : 0;
  }
  private from(gear: number): Pace {
    return new Pace(gear, streetFps(RIDE[0]!, this.game.settings) <= 30 ? SLOW : 0, RIDE, true);
  }

  get gear(): number {
    return this.pace.gear;
  }
  get fps(): number {
    return streetFps(this.pace, this.game.settings);
  }

  /** The screen offers a frame, drawn or not. */
  offered(now: number): void {
    this.pace.offered(now);
  }

  /** A frame took so long: the picture is made to fit. */
  timed(gap: number, work: number): void {
    if (!this.pace.note(gap, work)) return;
    last = this.pace.gear;
    this.shift();
  }

  /** Round once more: one gear up, in case the phone had been busy. */
  again(): void {
    this.pace = this.from(this.pace.gear - 1);
    this.shift();
  }

  /** Dev: this gear and no other. */
  pin(gear: number): void {
    this.pace = new Pace(gear, 0, RIDE);
    this.pace.note = () => false;
    this.shift();
  }

  private shift(): void {
    const { renderer, settings } = this.game;
    renderer.sharpness(this.pace.now.sharp);
    renderer.setShadows(this.pace.now.shade || settings.shadows);
  }

  /** Off it: the picture is the street's again, or the map's. */
  dispose(): void {
    const { street, renderer, settings } = this.game;
    if (street) street.offRide();
    else renderer.setShadows(settings.shadows);
  }
}
