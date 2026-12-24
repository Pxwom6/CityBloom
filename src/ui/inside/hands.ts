import { atScreenEdge } from '../touch';
import type { RoomStage } from './stage';

/**
 * Hands in a room. A finger put down on the walking side and drawn is the thumb stick, wherever it was put down; on
 * the other side it turns the room, two fingers there come nearer, and a finger that hasn't moved is a tap. The
 * mouse: drag to turn, wheel to come nearer, click a thing to use it or the floor to walk there. Keys: the arrows
 * or W A S D to walk, E, Enter or the space bar for what is in reach, Q and R to turn.
 */

/** A press this still is a tap (CSS px); how far a thumb goes for full tilt. */
const SLOP = { mouse: 5, touch: 10 };
export const STICK = 46;
/** Which thumb walks, kept on this device. */
const SIDE = 'citybloom.insideHand';

interface Down {
  x: number;
  y: number;
  x0: number;
  y0: number;
  touch: boolean;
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
  side: 'left' | 'right' = read(SIDE) === 'right' ? 'right' : 'left';
  /** The stick in use: where it was put down, and how far it is drawn (px). Null: at rest. */
  stick: { x: number; y: number; dx: number; dy: number } | null = null;
  onStick: () => void = () => undefined;
  private down = new Map<number, Down>();
  private keys = new Set<string>();
  private raf = 0;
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

  setSide(side: 'left' | 'right'): void {
    this.side = side;
    keep(SIDE, side);
  }

  private walks(x: number): boolean {
    const { width, left } = this.el.getBoundingClientRect();
    const k = (x - left) / width;
    return this.side === 'left' ? k < 0.45 : k > 0.55;
  }

  private press(e: PointerEvent): void {
    if (e.pointerType === 'mouse' && e.button > 2) return;
    this.el.setPointerCapture(e.pointerId);
    const touch = e.pointerType !== 'mouse';
    const d: Down = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, touch, as: 'wait' };
    this.down.set(e.pointerId, d);
    const others = [...this.down.values()].filter((o) => o !== d && o.as !== 'stick');
    // Two that aren't on the stick: a pinch, and no tap comes of either.
    if (others.length && !(this.walks(d.x0) && !this.stick)) for (const o of [...others, d]) o.as = 'pinch';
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
      d.as = d.touch && this.walks(d.x0) && !this.stick ? 'stick' : 'turn';
    if (d.as === 'stick') {
      const [sx, sy] = [d.x - d.x0, d.y - d.y0];
      const l = Math.hypot(sx, sy);
      const k = l > STICK ? STICK / l : 1;
      const { left, top } = this.el.getBoundingClientRect();
      this.stick = { x: d.x0 - left, y: d.y0 - top, dx: sx * k, dy: sy * k };
      // (Nothing at all near the middle, then gently more.)
      const p = Math.max(0, Math.min(1, l / STICK) - 0.14) / 0.86;
      this.stage.push = l ? { x: (sx / l) * p, y: (-sy / l) * p } : { x: 0, y: 0 };
      this.onStick();
    } else if (d.as === 'turn') this.stage.view?.orbit(-dx, dy);
    else if (before > 0 && all.length === 2) this.stage.view?.zoom(gap() / before);
  }

  private lift(e: PointerEvent, cancelled: boolean): void {
    const d = this.down.get(e.pointerId);
    if (!d) return;
    this.down.delete(e.pointerId);
    if (d.as === 'stick') {
      this.stick = null;
      this.stage.push = { x: 0, y: 0 };
      this.onStick();
    } else if (d.as === 'wait' && !cancelled) {
      const { left, top } = this.el.getBoundingClientRect();
      this.stage.tap(e.clientX - left, e.clientY - top, d.touch);
    } else if (d.as === 'pinch') for (const o of this.down.values()) if (o.as === 'pinch') o.as = 'done';
  }

  // ---- keys

  private key(e: KeyboardEvent, down: boolean): void {
    if (e.target instanceof HTMLElement && /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const walk = /^(Arrow(Up|Down|Left|Right)|Key[WASDQR])$/.test(e.code);
    if (walk) {
      if (down) this.keys.add(e.code);
      else this.keys.delete(e.code);
      if (down) e.preventDefault();
      e.stopPropagation();
      this.steer();
      return;
    }
    // (Enter and the space bar press the button that has the focus, if one has.)
    const press = e.code === 'KeyE' || ((e.code === 'Enter' || e.code === 'Space') && !onButton(e.target));
    if (!press) return;
    e.preventDefault();
    e.stopPropagation();
    if (down && !e.repeat) this.stage.act();
  }

  private steer(): void {
    const has = (...c: string[]) => (c.some((k) => this.keys.has(k)) ? 1 : 0);
    const x = has('ArrowRight', 'KeyD') - has('ArrowLeft', 'KeyA');
    const y = has('ArrowUp', 'KeyW') - has('ArrowDown', 'KeyS');
    const l = Math.hypot(x, y) || 1;
    this.stage.push = { x: x / l, y: y / l };
    const turning = this.keys.has('KeyQ') || this.keys.has('KeyR');
    if (turning && !this.raf) this.raf = requestAnimationFrame(() => this.turn());
  }
  private turn(): void {
    this.raf = 0;
    const by = (this.keys.has('KeyR') ? 1 : 0) - (this.keys.has('KeyQ') ? 1 : 0);
    if (!by) return;
    this.stage.view?.orbit(by * 5, 0);
    this.raf = requestAnimationFrame(() => this.turn());
  }

  private letGo(): void {
    this.keys.clear();
    this.down.clear();
    this.stick = null;
    this.stage.push = { x: 0, y: 0 };
    this.onStick();
  }

  stop(): void {
    this.letGo();
    cancelAnimationFrame(this.raf);
    for (const s of this.stops) s();
  }
}

const onButton = (t: EventTarget | null): boolean => t instanceof HTMLElement && !!t.closest('button');
