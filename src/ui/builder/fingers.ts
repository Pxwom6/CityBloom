import { atScreenEdge, loneFinger } from '../touch';
import type { Studio } from './studio';

/**
 * Hands on the builder's view. One finger on nothing turns it, and flicked, lets it turn on; on the piece in hand,
 * it carries that. Held still on any other piece, it takes hold of it. Two fingers pinch and slide. The mouse: drag
 * to turn, right-drag to slide, wheel to come nearer; a piece in hand is dragged as with a finger.
 */

/** A press this still is a tap (CSS px). */
const SLOP = { mouse: 4, touch: 9 };
/** Held this long on a piece, it is taken hold of (ms). */
const HOLD = 380;
/** How wide of a piece a finger may be (CSS px). */
export const REACH = 13;

interface Down {
  x: number;
  y: number;
  x0: number;
  y0: number;
  touch: boolean;
  button: number;
}

export class Fingers {
  private down = new Map<number, Down>();
  private doing: 'nothing' | 'wait' | 'held' | 'turn' | 'slide' | 'carry' | 'pinch' | 'done' = 'nothing';
  private onPiece = false;
  private timer = 0;
  private lastX = 0;
  private lastAt = 0;
  private speed = 0;
  private stops: (() => void)[] = [];

  constructor(
    private readonly el: HTMLElement,
    private readonly studio: Studio,
  ) {
    const on = <K extends keyof HTMLElementEventMap>(
      type: K,
      fn: (e: HTMLElementEventMap[K]) => void,
      o?: AddEventListenerOptions,
    ) => {
      el.addEventListener(type, fn, o);
      this.stops.push(() => el.removeEventListener(type, fn, o));
    };
    on('pointerdown', (e) => this.press(e));
    on('pointermove', (e) => this.move(e));
    on('pointerup', (e) => this.lift(e, false));
    on('pointercancel', (e) => this.lift(e, true));
    on('contextmenu', (e) => e.preventDefault());
    on('wheel', (e) => this.wheel(e), { passive: false });
    // Safari's swipe back from the screen's edge isn't a way to leave a building.
    on(
      'touchstart',
      (e) => {
        const t = e.changedTouches[0];
        if (t && e.cancelable && atScreenEdge(t.clientX, window.innerWidth)) e.preventDefault();
      },
      { passive: false },
    );
  }

  stop(): void {
    clearTimeout(this.timer);
    if (this.doing === 'carry' || this.doing === 'held') this.studio.letGo();
    for (const s of this.stops) s();
  }

  private at(e: { clientX: number; clientY: number }): [number, number] {
    const r = this.el.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  }

  private press(e: PointerEvent): void {
    const { studio } = this;
    if (!studio.session) return;
    if (loneFinger(e) && this.down.size) this.forget();
    const [x, y] = this.at(e);
    const touch = e.pointerType !== 'mouse';
    this.el.setPointerCapture(e.pointerId);
    this.down.set(e.pointerId, { x, y, x0: x, y0: y, touch, button: e.button });
    studio.view?.stop();
    (document.activeElement as HTMLElement | null)?.blur?.();
    if (this.down.size === 2) {
      clearTimeout(this.timer);
      if (this.doing === 'carry' || this.doing === 'held') studio.cancel();
      this.doing = 'pinch';
      return;
    }
    if (this.down.size > 2) return;
    // Another finger is bringing a piece from the tray: this one does nothing till it is lifted.
    if (studio.session.carrying) {
      this.doing = 'done';
      return;
    }
    if (e.button === 1 || e.button === 2) {
      this.doing = 'slide';
      return;
    }
    this.doing = 'wait';
    this.speed = 0;
    this.lastX = x;
    this.lastAt = e.timeStamp;
    this.onPiece = studio.onHand(x, y, touch ? REACH : 0);
    clearTimeout(this.timer);
    if (!this.onPiece && touch)
      this.timer = window.setTimeout(() => {
        const d = this.down.get(e.pointerId);
        if (this.doing !== 'wait' || !d) return;
        const i = studio.pickAt(d.x, d.y, REACH);
        if (i < 0) return;
        studio.session!.select(i);
        if (!studio.lift(d.x, d.y)) return;
        studio.play('click');
        this.doing = 'held';
      }, HOLD);
  }

  private move(e: PointerEvent): void {
    const d = this.down.get(e.pointerId);
    if (!d) return;
    const { studio } = this;
    const [x, y] = this.at(e);
    const [dx, dy] = [x - d.x, y - d.y];
    if (this.doing === 'pinch') {
      const other = [...this.down.entries()].find(([id]) => id !== e.pointerId)?.[1];
      if (!other) return;
      const was = Math.hypot(d.x - other.x, d.y - other.y);
      [d.x, d.y] = [x, y];
      const now = Math.hypot(d.x - other.x, d.y - other.y);
      if (was > 8 && now > 8) studio.view?.zoom(now / was);
      studio.view?.slide(dx / 2, dy / 2);
      return;
    }
    if ((this.doing === 'wait' || this.doing === 'held') && !this.goes(d, x, y)) return;
    // (No finger is quite still: until this one goes somewhere, what it holds stays where it stood.)
    if (this.doing === 'held') this.doing = 'carry';
    if (this.doing === 'wait') {
      clearTimeout(this.timer);
      if (!this.onPiece) this.doing = 'turn';
      else this.doing = studio.lift(d.x0, d.y0) ? 'carry' : 'done';
    }
    [d.x, d.y] = [x, y];
    if (this.doing === 'turn') {
      studio.view?.orbit(dx, dy);
      const dt = Math.max(1, e.timeStamp - this.lastAt);
      this.speed = this.speed * 0.6 + ((x - this.lastX) / dt) * 0.4;
      [this.lastX, this.lastAt] = [x, e.timeStamp];
    } else if (this.doing === 'slide') studio.view?.slide(dx, dy);
    else if (this.doing === 'carry') studio.carryTo(x, y);
  }

  /** The fingers it counts on went without a word: a piece one of them carried goes back where it stood. */
  private forget(): void {
    this.down.clear();
    clearTimeout(this.timer);
    if (this.doing === 'carry' || this.doing === 'held') this.studio.cancel();
    this.doing = 'nothing';
  }

  /** It has moved, and isn't only not quite still. */
  private goes(d: Down, x: number, y: number): boolean {
    return Math.hypot(x - d.x0, y - d.y0) >= (d.touch ? SLOP.touch : SLOP.mouse);
  }

  private lift(e: PointerEvent, cancelled: boolean): void {
    const d = this.down.get(e.pointerId);
    if (!d) return;
    this.down.delete(e.pointerId);
    clearTimeout(this.timer);
    const { studio } = this;
    if (this.doing === 'carry' || this.doing === 'held') {
      if (cancelled) studio.cancel();
      else studio.drop();
    } else if (this.doing === 'wait' && !cancelled) {
      studio.session?.select(studio.pickAt(d.x, d.y, d.touch ? REACH : 0));
    } else if (this.doing === 'turn' && !cancelled && e.timeStamp - this.lastAt < 60) {
      studio.view?.glide(this.speed);
    }
    // One finger of two let go: the other does nothing until it is lifted too.
    this.doing = this.down.size ? 'done' : 'nothing';
  }

  private wheel(e: WheelEvent): void {
    e.preventDefault();
    const by = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    this.studio.view?.zoom(Math.exp(-Math.max(-160, Math.min(160, by)) * (e.ctrlKey ? 0.009 : 0.0016)));
  }
}
