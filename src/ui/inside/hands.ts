import { atScreenEdge, hold, loneFinger } from '../touch';
import type { Aim, RoomStage } from './stage';

/**
 * Hands in a room: the street's own (`src/street/controls.ts`), so that whoever walks in goes on as they went. A finger
 * put down on the walking side and drawn is the thumb stick, wherever it was put down; on the other side it turns the
 * room, two fingers there come nearer, and a finger that hasn't moved is a tap. The mouse: drag to turn, wheel to come
 * nearer, click a thing to use it or the floor to walk there. Keys: W A S D to walk, with Shift to run, the space bar to
 * jump, Q and E or the arrows to turn, G for what is in reach.
 */

/** A press this still is a tap (CSS px). */
const SLOP = { mouse: 5, touch: 10 };
/** How far a thumb goes for full tilt (px), how far past that the stick comes along, and what a px turns (radians). */
export const STICK = 52;
const DRAG = 1.2;
const TURN = 0.0058;
/** Two fingers put down so soon after one another (ms) are one hand's: a pinch, on whichever side they are. */
const PAIR = 160;
/** A finger lifted within this (ms) means what it was put on; after that, what has come to be under it. */
const TAP = 500;

interface Down {
  x: number;
  y: number;
  x0: number;
  y0: number;
  touch: boolean;
  /** When it was put down (ms), and what it was on then. */
  t: number;
  aim: Aim | null;
  as: 'wait' | 'stick' | 'turn' | 'pinch' | 'done';
}

const read = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
export function keep(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // (No storage: it holds for this visit.)
  }
}
export const kept = read;

export class Hands {
  /** The stick in use: where it was put down, and how far it is drawn (px). Null: at rest. */
  stick: { x: number; y: number; dx: number; dy: number } | null = null;
  onStick: () => void = () => undefined;
  private down = new Map<number, Down>();
  private stops: (() => void)[] = [];

  constructor(
    private readonly el: HTMLElement,
    private readonly stage: RoomStage,
  ) {
    const on = (
      target: EventTarget,
      type: string,
      fn: (e: never) => void,
      o?: AddEventListenerOptions,
    ): void => {
      target.addEventListener(type, fn as (e: Event) => void, o);
      this.stops.push(() => target.removeEventListener(type, fn as (e: Event) => void, o));
    };
    on(el, 'pointerdown', (e: PointerEvent) => this.press(e));
    on(el, 'pointermove', (e: PointerEvent) => this.move(e));
    on(el, 'pointerup', (e: PointerEvent) => this.lift(e, false));
    on(el, 'pointercancel', (e: PointerEvent) => this.lift(e, true));
    on(el, 'contextmenu', (e: Event) => e.preventDefault());
    on(
      el,
      'wheel',
      (e: WheelEvent) => {
        e.preventDefault();
        stage.view?.zoom(Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016)));
      },
      { passive: false },
    );
    // (Safari's swipe back from the screen's edge isn't the door.)
    on(
      el,
      'touchstart',
      (e: TouchEvent) => {
        const t = e.changedTouches[0];
        if (t && e.cancelable && atScreenEdge(t.clientX, window.innerWidth)) e.preventDefault();
      },
      { passive: false },
    );
    on(window, 'keydown', (e: KeyboardEvent) => this.key(e, true));
    on(window, 'keyup', (e: KeyboardEvent) => this.key(e, false));
    on(window, 'blur', () => this.letGo());
  }

  private walks(x: number): boolean {
    const { width, left } = this.el.getBoundingClientRect();
    const k = (x - left) / width;
    return this.stage.leftHanded ? k > 0.54 : k < 0.46;
  }

  private press(e: PointerEvent): void {
    if (e.pointerType === 'mouse' && e.button > 2) return;
    if (loneFinger(e) && this.down.size) {
      this.down.clear();
      if (this.stick) this.dropStick();
    }
    const touch = e.pointerType !== 'mouse';
    const [x, y] = [e.clientX, e.clientY];
    const { left, top } = this.el.getBoundingClientRect();
    const aim = this.stage.aim(x - left, y - top, touch);
    this.down.set(e.pointerId, { x, y, x0: x, y0: y, touch, t: e.timeStamp, aim, as: 'wait' });
    hold(this.el, e.pointerId);
  }

  /**
   * This finger is drawn, and no tap any more: it pinches with one that came down with it, or that is drawn as well. (One
   * that only rests there has no part in it, and what is tapped beside a resting thumb is tapped: it used to be a pinch
   * as soon as there were two, and neither came to anything.)
   */
  private drawn(d: Down): void {
    const others = [...this.down.values()].filter((o) => o !== d);
    const walks = d.touch && this.walks(d.x0) && !this.stick;
    const two =
      others.find((o) => o.as === 'wait' && Math.abs(o.t - d.t) < PAIR) ??
      (walks ? undefined : others.find((o) => o.as === 'turn'));
    if (two) d.as = two.as = 'pinch';
    else d.as = walks ? 'stick' : others.some((o) => o.as === 'pinch') ? 'done' : 'turn';
  }

  private move(e: PointerEvent): void {
    const d = this.down.get(e.pointerId);
    if (!d) return;
    const [dx, dy] = [e.clientX - d.x, e.clientY - d.y];
    const all = [...this.down.values()].filter((o) => o.as === 'pinch');
    const gap = () => Math.hypot(all[0]!.x - all[1]!.x, all[0]!.y - all[1]!.y);
    const before = d.as === 'pinch' && all.length === 2 ? gap() : 0;
    [d.x, d.y] = [e.clientX, e.clientY];
    if (d.as === 'wait' && Math.hypot(d.x - d.x0, d.y - d.y0) > (d.touch ? SLOP.touch : SLOP.mouse))
      this.drawn(d);
    const { controls } = this.stage;
    if (d.as === 'stick') {
      let [sx, sy] = [d.x - d.x0, d.y - d.y0];
      const far = Math.hypot(sx, sy);
      // (A thumb that slides on takes the stick with it, so that turning back answers at once.)
      if (far > STICK * DRAG) {
        const k = 1 - (STICK * DRAG) / far;
        d.x0 += sx * k;
        d.y0 += sy * k;
        [sx, sy] = [d.x - d.x0, d.y - d.y0];
      }
      const now = Math.max(STICK, Math.hypot(sx, sy));
      const { left, top } = this.el.getBoundingClientRect();
      this.stick = { x: d.x0 - left, y: d.y0 - top, dx: (sx / now) * STICK, dy: (sy / now) * STICK };
      Object.assign(controls.stick, { x: sx / now, y: -sy / now, held: true });
      this.onStick();
    } else if (d.as === 'turn') controls.look(dx * TURN, -dy * TURN * 0.8);
    else if (before > 0 && all.length === 2) this.stage.view?.zoom(gap() / before);
  }

  private lift(e: PointerEvent, cancelled: boolean): void {
    const d = this.down.get(e.pointerId);
    if (!d) return;
    this.down.delete(e.pointerId);
    if (d.as === 'stick') this.dropStick();
    else if (d.as === 'wait' && !cancelled) {
      const { left, top } = this.el.getBoundingClientRect();
      const aim = (e.timeStamp - d.t < TAP && d.aim) || undefined;
      this.stage.tap(e.clientX - left, e.clientY - top, d.touch, aim);
    } else if (d.as === 'pinch') for (const o of this.down.values()) if (o.as === 'pinch') o.as = 'done';
  }

  private dropStick(): void {
    this.stick = null;
    Object.assign(this.stage.controls.stick, { x: 0, y: 0, held: false });
    this.onStick();
  }

  // ---- keys

  private key(e: KeyboardEvent, down: boolean): void {
    if (e.target instanceof HTMLElement && /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
    // (The way out is Escape's, as on every screen; a key let go is let go whatever else is held.)
    if (e.code === 'Escape' || (down && (e.metaKey || e.ctrlKey || e.altKey))) return;
    // (Enter and the space bar press the button that has the focus, if one has.)
    if ((e.code === 'Enter' || e.code === 'Space') && onButton(e.target)) return;
    if (!this.stage.controls.key(e.code, down, e.repeat)) return;
    e.preventDefault();
    e.stopPropagation();
  }

  private letGo(): void {
    this.down.clear();
    this.dropStick();
    this.stage.controls.release();
  }

  /** They are on their way out: the thumb is let go of, but a key held goes on being held in the street. */
  stop(): void {
    this.down.clear();
    if (this.stick) this.dropStick();
    for (const s of this.stops) s();
    this.stops = [];
  }
}

const onButton = (t: EventTarget | null): boolean => t instanceof HTMLElement && !!t.closest('button');
