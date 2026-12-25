import type { Vec2 } from '../sim/geom';

/**
 * Where this visit's strokes start: anywhere at all. Counted from 0 on every visit, the first stroke after a weekly
 * challenge was opened again bore the number of the very first, and whoever replayed the run (one city from
 * beginning to end) had one Undo take back both.
 */
let last = Math.floor(Math.random() * 2 ** 30);

/**
 * A number for a brush stroke, new for every stroke of every tool: the sim makes one undo step of the edits that
 * share one, so two brushes counting for themselves had one Undo take back a beach and the zoning before it.
 * (Kept here, not told apart in the sim: a weekly challenge's recorded undos must go on meaning what they did.)
 */
export const nextStroke = (): number => ++last;

/** The most points a stroke may have as a command (`commandCheck.ts`): a room refuses a longer one. */
export const STROKE_MOST = 64;

/** A stroke short enough to send: every other point goes when it is full, and the brush covers what is between. */
export function thinned(path: Vec2[]): Vec2[] {
  if (path.length <= STROKE_MOST) return path;
  return path.filter((_, i) => i % 2 === 0 || i === path.length - 1);
}

/**
 * How long a brush waits in a shared city for each command it sent (ms): five a second. The room takes ten of a player
 * (`COMMAND_RATE`) and the page keeps the rest until it will: a small brush dragged briskly sent thirty, so a long
 * drag went on being painted half a minute after the hand had stopped, and all else the player did waited behind it.
 */
export const ROOM_GAP_MS = 200;
/** What a drag may send ahead of that (ms), so that a short one shows as it is drawn, as it does alone. */
export const ROOM_AHEAD_MS = 1000;

/**
 * A drag's points on their way to the city. Alone each step goes as it is drawn; in a shared city so do the first, and
 * then they are gathered and go a few times a second, many to a command.
 */
export class DragPath {
  /** Not sent yet, from the last point that was (so that the next line starts there). */
  private points: Vec2[] = [];
  /** When all that was sent has had its time. */
  private due = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;

  /** `send` paints along a line (a dab, for a single point) and says how many commands it took. */
  constructor(
    private shared: () => boolean,
    private send: (points: Vec2[]) => number,
  ) {}

  /** The drag begins: a dab where it does. */
  start(at: Vec2): void {
    this.end();
    this.points = [at];
    this.go();
  }

  /** On to here, in a line from the last point. */
  to(at: Vec2): void {
    this.points.push(at);
    const wait = this.shared() ? this.due - performance.now() - ROOM_AHEAD_MS : 0;
    if (wait <= 0 || this.points.length >= STROKE_MOST) this.go();
    else this.timer ??= setTimeout(() => this.go(), wait);
  }

  /** What is gathered goes now: the brush changes, or the drag is over. */
  flush(): void {
    if (this.points.length > 1) this.go();
  }

  end(): void {
    this.flush();
    this.drop();
  }

  /** The city won't have it: what is gathered is forgotten. */
  drop(): void {
    this.points = [];
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
  }

  private go(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
    const line = this.points;
    this.points = line.slice(-1);
    this.due = Math.max(this.due, performance.now()) + this.send(line) * ROOM_GAP_MS;
  }
}
