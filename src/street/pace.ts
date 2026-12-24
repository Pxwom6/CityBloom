/** How sharp the picture is (pixels to a CSS pixel) and how often it is drawn, from the finest down. */
export interface Gear {
  fps: number;
  sharp: number;
}

export const GEARS: readonly Gear[] = [
  { fps: 60, sharp: 1.6 },
  { fps: 60, sharp: 1.25 },
  { fps: 30, sharp: 1.6 },
  { fps: 30, sharp: 1.25 },
  { fps: 30, sharp: 1 },
];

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
    /** The first gear allowed (a player who saves battery starts at thirty). */
    readonly first = 0,
  ) {
    this.gear = Math.max(first, Math.min(GEARS.length - 1, gear));
  }

  get now(): Gear {
    return GEARS[this.gear]!;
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
    if (late < LATE || this.gear >= GEARS.length - 1) return false;
    // A screen that only offers thirty (an iPhone saving power): no use making the picture coarser for it.
    const held = this.now.fps === 60 && gaps[mid]! > 30 && gaps[mid]! < 37 && works[mid]! < 12;
    this.gear = held ? GEARS.findIndex((g) => g.fps === 30) : this.gear + 1;
    this.skip = 20;
    return true;
  }
}
