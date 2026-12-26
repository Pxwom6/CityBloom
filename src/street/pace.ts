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
export function streetFps(gear: Gear | null, o: { fpsCap: number; batterySaver: boolean }): number {
  const allowed = frameCap({ ...o, still: false });
  return gear && allowed ? Math.min(gear.fps, allowed) : (gear?.fps ?? allowed);
}

/** Frames looked at before deciding, and the share of them that may come late. */
const LOOK = 75;
const LATE = 0.22;

/**
 * Down in the street a phone starts with a sharp picture sixty times a second, and shifts down until its frames come on
 * time. It never shifts up again in one visit (a picture that keeps changing its mind is worse than either); the next
 * visit starts one gear up from where the last one ended, in case the phone had been busy.
 */
export class Pace {
  private frames: { gap: number; work: number }[] = [];
  /** Moments a block of houses was being put up or the page came back: not the phone's fault. */
  private skip = 30;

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

  /** They were indoors, and the picture is being made anew: not the phone's fault either. */
  again(): void {
    this.frames = [];
    this.skip = 30;
  }

  /** A frame came `gap` ms after the last, and took `work` ms of the page. True when the gear changed. */
  note(gap: number, work: number): boolean {
    if (this.skip > 0) {
      this.skip--;
      return false;
    }
    // (Half a second and more is the page having been away.)
    if (gap > 400) return false;
    this.frames.push({ gap, work });
    if (this.frames.length < LOOK) return false;
    const due = 1000 / this.now.fps;
    const late = this.frames.filter((f) => f.gap > due * 1.4).length / this.frames.length;
    const gaps = this.frames.map((f) => f.gap).sort((a, b) => a - b);
    const works = this.frames.map((f) => f.work).sort((a, b) => a - b);
    const mid = LOOK >> 1;
    this.frames = [];
    if (late < LATE || this.gear >= this.gears.length - 1) return false;
    // A screen that only offers thirty (an iPhone saving power): no use making the picture coarser for it.
    const held = this.now.fps === 60 && gaps[mid]! > 30 && gaps[mid]! < 37 && works[mid]! < 12;
    this.gear = held ? this.gears.findIndex((g) => g.fps === 30) : this.gear + 1;
    this.skip = 20;
    return true;
  }
}
