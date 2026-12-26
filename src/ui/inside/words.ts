import { placeWords, tailOf, Taken, type Frame, type Placed } from './bubble';
import type { RoomStage } from './stage';

/** So often is it looked at again whether the words are still clear (ms). */
const AGAIN = 200;
/** So much of them may be over what moves before they step aside: a corner. */
const CORNER = 0.02;
/** What is on the screen besides the room, and stays there. */
const BUTTONS = '.ins-top > :not(.ins-gap), .ins-stick, .ins-row > *, .ins-act, .ins-how';
/** And no nearer than this do they go to any of that as the room is turned (px). */
const NEAR = 4;
/** Above the big button there is room kept for the one that comes and goes: what is in reach (px). */
const ACT = { w: 224, h: 64 };

/** Puts what is said on the page: near what it is about, clear of whatever is in use, and there it stays while it is read. */
export class Words {
  private n = -1;
  private el: HTMLElement | null = null;
  private shapes: [number, number][] = [];
  private coming: ReturnType<RoomStage['coming']> | null = null;
  private inUse = '';
  private placed: Placed | null = null;
  /** What it is about, where that was when they were put there. */
  private from: readonly [number, number] = [0, 0];
  private eye = { x: 0, y: 0, z: 0 };
  private last = 0;
  private within: Frame = [0, 0, 1, 1];
  private keep: readonly Frame[] = [];
  /** Where they were last. */
  private x = 0;
  private y = 0;
  /** What is in use, as it lay on the screen when it was last looked at. */
  private busy: Taken | null = null;

  constructor(private readonly root: HTMLElement) {}

  /** The part of the screen they take up, or none while there is nothing to say. */
  place(stage: RoomStage, el: HTMLElement): Frame | null {
    const at = stage.said && stage.over(stage.said.over);
    if (!at || !stage.said) return (this.busy = null);
    const now = performance.now();
    const fresh = stage.said.n !== this.n || el !== this.el;
    if (fresh) this.measure(el, stage.said.n);
    if (fresh || now - this.last > AGAIN) {
      this.last = now;
      this.look(stage, at, fresh);
    }
    const p = this.placed!;
    const [w, h] = this.shapes[p.shape]!;
    // (They go with what they are about as the room is turned, as far as the edge or a button.)
    const [x0, y0, x1, y1] = this.within;
    let x = Math.max(x0, Math.min(x1 - w, p.x + at[0] - this.from[0]));
    let y = Math.max(y0, Math.min(y1 - h, p.y + at[1] - this.from[1]));
    const onButton = (x: number, y: number) =>
      this.keep.some((k) => x + w > k[0] - NEAR && x < k[2] + NEAR && y + h > k[1] - NEAR && y < k[3] + NEAR);
    if (onButton(x, y)) {
      if (!onButton(x, this.y)) y = this.y;
      else if (!onButton(this.x, y)) x = this.x;
      else [x, y] = [this.x, this.y];
    }
    [this.x, this.y] = [x, y];
    const { side, tail } = tailOf(at, x, y, w, h);
    if (el.dataset.side !== side) el.dataset.side = side;
    el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    el.style.setProperty('--tail', `${tail.toFixed(1)}px`);
    el.style.visibility = 'visible';
    return [x, y, x + w, y + h];
  }

  /** Is this over what is in use, while something is said of it? (The name of whoever sits behind it.) */
  overIt([x0, y0, x1, y1]: Frame): boolean {
    return !!this.busy && this.busy.of(x0, y0, x1, y1) > 0.1;
  }

  private measure(el: HTMLElement, n: number): void {
    [this.el, this.n, this.placed] = [el, n, null];
    this.shapes = [false, true].map((narrow) => {
      el.toggleAttribute('data-narrow', narrow);
      return [el.offsetWidth, el.offsetHeight] as [number, number];
    });
  }

  /** Is where they are still a good place? If it isn't, the best there is. */
  private look(stage: RoomStage, at: readonly [number, number], fresh: boolean): void {
    const inUse = [...stage.inUse].join();
    const { x, y, z } = stage.eye;
    const turned = Math.hypot(x - this.eye.x, y - this.eye.y, z - this.eye.z) > 0.02;
    if (!fresh && !turned && inUse === this.inUse) return;
    if (fresh || !this.coming || inUse !== this.inUse) this.coming = stage.coming();
    [this.inUse, this.eye] = [inUse, { x, y, z }];
    const all = this.root.getBoundingClientRect();
    const frame = (r: DOMRect): Frame => [
      r.left - all.left,
      r.top - all.top,
      r.right - all.left,
      r.bottom - all.top,
    ];
    const keep = [...this.root.querySelectorAll(BUTTONS)].map((b) => frame(b.getBoundingClientRect()));
    const row = this.root.querySelector('.ins-row');
    if (row && !this.root.querySelector('.ins-act')) {
      const [l, t, r] = frame(row.getBoundingClientRect());
      const left = this.root.dataset.side === 'right';
      keep.push(left ? [l, t - ACT.h, l + ACT.w, t] : [r - ACT.w, t - ACT.h, r, t]);
    }
    this.keep = keep;
    const { free } = stage;
    const top = Math.min(free.y, ...keep.map((k) => k[1]));
    this.within = [free.x, top, free.x + free.w, free.y + free.h];
    const busy = stage.framesOf(this.coming.toys);
    this.busy = new Taken(this.within, busy);
    if (!fresh && this.placed) {
      const [w, h] = this.shapes[this.placed.shape]!;
      const [px, py] = [this.placed.x + at[0] - this.from[0], this.placed.y + at[1] - this.from[1]];
      if (this.busy.of(px, py, px + w, py + h) <= CORNER) return;
    }
    const others = [stage.bodies, stage.framesOf(this.coming.rest)].flatMap((f) => [...f]);
    this.placed = placeWords({ within: this.within, keep, at, shapes: this.shapes, busy, others });
    this.from = at;
    [this.x, this.y] = [this.placed.x, this.placed.y];
    this.el!.toggleAttribute('data-narrow', this.placed.shape === 1);
  }
}
