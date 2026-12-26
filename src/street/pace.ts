import { frameCap } from '../client/frameCap';

/** How sharp the picture is (pixels to a CSS pixel), how often it is drawn and whether things throw shadows, from the finest down. */
export interface Gear {
  fps: number;
  sharp: number;
  shade: boolean;
}

export const GEARS: readonly Gear[] = [
  { fps: 60, sharp: 1.6, shade: true },
  { fps: 60, sharp: 1.25, shade: true },
  { fps: 60, sharp: 1.25, shade: false },
  { fps: 30, sharp: 1.6, shade: true },
  { fps: 30, sharp: 1.25, shade: true },
  { fps: 30, sharp: 1.25, shade: false },
  { fps: 30, sharp: 1, shade: false },
];
/** The first of them at thirty frames a second: where somebody who saves battery starts. */
export const THIRTY = GEARS.findIndex((g) => g.fps === 30);

/**
 * The most frames a second to draw in the street (0: all the screen offers): what the gear says, and never more than
 * the player allows the city.
 */
export function streetFps(
  gear: Pick<Gear, 'fps'> | null,
  o: { fpsCap: number; batterySaver: boolean },
): number {
  const allowed = frameCap({ ...o, still: false });
  return gear && allowed ? Math.min(gear.fps, allowed) : (gear?.fps ?? allowed);
}

/** Frames looked at before deciding, and the share of them that may come late. */
const LOOK = 75;
const LATE = 0.22;
/**
 * Every frame at thirty a second has two reasons: a screen that offers no more (an iPhone saving power), and a picture
 * that takes a hair longer than a sixtieth, so that each waits for the screen's next but one. To tell, nothing is drawn
 * for so long (ms), once, and what the screen offers meanwhile is counted.
 */
const ASK = 120;

const middle = (a: readonly number[]): number => [...a].sort((x, y) => x - y)[a.length >> 1]!;

/**
 * Down in the street a phone starts with a sharp picture sixty times a second, and shifts down until its frames come on
 * time. It never shifts up again in one visit (a picture that keeps changing its mind is worse than either); the next
 * visit starts one gear up from where the last one ended, in case the phone had been busy.
 */
export class Pace {
  private frames: { gap: number; work: number }[] = [];
  /** Moments a block of houses was being put up or the page came back: not the phone's fault. */
  private skip = 30;
  /** While the screen is asked: when it offered a frame. */
  private asked: number[] | null = null;
  /** It has been, and offers sixty. */
  private sixty = false;

  constructor(
    public gear: number,
    /** The first gear allowed (a player who saves battery, or wants thirty frames a second, starts there). */
    readonly first = 0,
    /** What it shifts through: a ride has gears of its own (src/seat/gears.ts). */
    private readonly gears = GEARS,
  ) {
    this.gear = Math.max(first, Math.min(gears.length - 1, gear));
  }

  get now(): Gear {
    return this.gears[this.gear]!;
  }

  /** The most frames a second to draw now: the gear's, or next to none while the screen is asked. */
  get fps(): number {
    return this.asked ? 1000 / ASK : this.now.fps;
  }

  /** The screen offers a frame, drawn or not (the animation frame's time). */
  offered(now: number): void {
    this.asked?.push(now);
  }

  /** They were indoors, and the picture is being made anew: not the phone's fault either. */
  again(): void {
    this.frames = [];
    this.skip = 30;
    this.asked = null;
  }

  /** A frame came `gap` ms after the last, and took `work` ms of the page. True when the gear changed. */
  note(gap: number, work: number): boolean {
    if (this.skip > 0) {
      this.skip--;
      return false;
    }
    // (Half a second and more is the page having been away.)
    if (gap > 400) {
      this.asked = null;
      return false;
    }
    if (this.asked) return this.answered(this.asked);
    this.frames.push({ gap, work });
    const due = 1000 / this.now.fps;
    const late = this.frames.filter((f) => f.gap > due * 1.4).length;
    // (As soon as it is settled: a ride is over in a minute.)
    if (late < LATE * LOOK && this.frames.length < LOOK) return false;
    const gaps = this.frames.map((f) => f.gap);
    const works = this.frames.map((f) => f.work);
    this.frames = [];
    if (late < LATE * LOOK || this.gear >= this.gears.length - 1) return false;
    // A screen that only offers thirty: no use making the picture coarser for it.
    const every = middle(gaps);
    if (!this.sixty && this.now.fps === 60 && every > 30 && every < 37 && middle(works) < 12) {
      this.asked = [];
      return false;
    }
    return this.shift(this.gear + 1);
  }

  private answered(at: number[]): boolean {
    this.asked = null;
    this.sixty = at.length > 2 && middle(at.slice(1).map((t, k) => t - at[k]!)) < 25;
    return this.shift(this.sixty ? this.gear + 1 : this.gears.findIndex((g) => g.fps === 30));
  }

  private shift(gear: number): boolean {
    this.gear = gear;
    this.skip = 20;
    return true;
  }
}
