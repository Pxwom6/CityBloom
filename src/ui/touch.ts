/**
 * Touch helpers for the whole interface (M49), installed once at start-up:
 * - a long press on anything with a `title` shows that title in a bubble (desktop's tooltip), and the
 *   lifted finger doesn't also press it;
 * - on a phone, a panel opened as a sheet closes when its header is dragged down (upright) or to the
 *   right (sideways), as sheets do on phones.
 */
import { LONG_PRESS_MS } from '../tools/manager';

/** How far (px) a finger may wander and still be a long press; how far a sheet is dragged to close. */
const SLOP = 10;
const CLOSE_DRAG = 80;
/** How long a title's bubble stays (ms). */
const BUBBLE_MS = 4000;
/** How near a side of the screen (px) a touch on the map begins for the browser's back swipe to be turned down. */
export const EDGE_SWIPE = 24;

/** Whether a touch that begins at `x` on a screen `width` wide begins at its left or right edge. */
export function atScreenEdge(x: number, width: number): boolean {
  return x < EDGE_SWIPE || x > width - EDGE_SWIPE;
}

/**
 * Whether this press is the only finger on the glass, so that whatever is still counted as held was let go without a
 * word. A phone takes the fingers away when something of its own comes up (the share sheet, a call, the way home),
 * and doesn't always say so: the thumb stick then belonged to a finger long gone, and no thumb could walk again
 * until they had been up in the city and down once more.
 */
export const loneFinger = (e: PointerEvent): boolean => e.pointerType === 'touch' && e.isPrimary;

/** A press stays the element's own wherever the finger slides; one that is over already is still a press. */
export function hold(el: Element, id: number): void {
  try {
    el.setPointerCapture(id);
  } catch {
    // (The browser knows no such pointer any more, or it was made by a page: it counts all the same.)
  }
}

/**
 * Keep the browser's own touch gestures off the game (phones, Safari above all):
 * - a pinch anywhere zooms the map or nothing, never the page (Safari asks first with `gesturestart`;
 *   the stylesheet's `touch-action` says the same to every browser);
 * - a finger that starts on the map at a side of the screen pans or draws: Safari would take it as
 *   its back or forward swipe (the back guard, `backGuard.ts`, catches the swipes it still takes).
 */
export function installPageGestures(canvas: HTMLElement, doc: Document = document): void {
  if (!(navigator.maxTouchPoints > 0)) return;
  const stop = (e: Event) => e.preventDefault();
  for (const type of ['gesturestart', 'gesturechange'] as const) doc.addEventListener(type, stop);
  canvas.addEventListener(
    'touchstart',
    (e) => {
      const t = e.changedTouches[0];
      if (t && e.cancelable && atScreenEdge(t.clientX, window.innerWidth)) e.preventDefault();
    },
    { passive: false },
  );
}

/**
 * What the player last used, on the page itself (`data-input`: touch, mouse or keys). The ring round what has
 * the focus is for the keyboard: Safari draws it after a finger too, wherever the game moves the focus
 * itself (Cancel wore it on the owner's phone, as if it were the one to press).
 */
export function installInputKind(doc: Document = document): void {
  const page = doc.documentElement;
  const set = (kind: string) => page.dataset.input !== kind && (page.dataset.input = kind);
  if (typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches) set('touch');
  doc.addEventListener('pointerdown', (e) => set(e.pointerType === 'mouse' ? 'mouse' : 'touch'), true);
  // (A letter typed on a phone's own keyboard is no way of moving about.)
  doc.addEventListener(
    'keydown',
    (e) => {
      if (/^(Tab|Arrow|Enter|Escape| $)/.test(e.key) && !e.isComposing) set('keys');
    },
    true,
  );
}

export function installTouch(root: HTMLElement): void {
  let press: { timer: ReturnType<typeof setTimeout>; x: number; y: number; id: number } | null = null;
  /** The press now on has shown a title: until a moment after it is let go, however long it was read, a click is its own. */
  let swallowTill = 0;
  /** When the press now on, or the last, began (by the events' own clock). */
  let downAt = 0;
  let bubble: HTMLDivElement | null = null;
  let bubbleTimer: ReturnType<typeof setTimeout> | null = null;

  const hideBubble = () => {
    bubble?.remove();
    bubble = null;
    if (bubbleTimer) clearTimeout(bubbleTimer);
    bubbleTimer = null;
  };
  const showBubble = (el: HTMLElement, text: string) => {
    hideBubble();
    const b = document.createElement('div');
    b.className = 'touch-tip';
    b.setAttribute('role', 'tooltip');
    b.dataset.testid = 'touch-tip';
    b.textContent = text;
    root.appendChild(b);
    const r = el.getBoundingClientRect();
    const w = b.offsetWidth;
    const h = b.offsetHeight;
    const x = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), innerWidth - w - 8);
    // Above the finger where there's room, else below.
    const y = r.top - h - 10 > 8 ? r.top - h - 10 : Math.min(innerHeight - h - 8, r.bottom + 10);
    b.style.left = `${x}px`;
    b.style.top = `${y}px`;
    bubble = b;
    bubbleTimer = setTimeout(hideBubble, BUBBLE_MS);
  };
  const endPress = () => {
    if (press) clearTimeout(press.timer);
    press = null;
  };

  root.addEventListener(
    'pointerdown',
    (e) => {
      hideBubble();
      swallowTill = 0;
      if (e.pointerType === 'mouse') return;
      const target = e.target as HTMLElement | null;
      // The toolbar's own tooltips open themselves (Toolbar's Tip); a − or + is held to step on.
      if (!target || target.closest('.tip-anchor, [data-hold]')) return;
      const el = target.closest<HTMLElement>('[title]');
      const text = el?.getAttribute('title');
      if (!el || !text) return;
      endPress();
      downAt = e.timeStamp;
      press = {
        x: e.clientX,
        y: e.clientY,
        id: e.pointerId,
        timer: setTimeout(() => {
          press = null;
          swallowTill = Infinity;
          showBubble(el, text);
          navigator.vibrate?.(10);
        }, LONG_PRESS_MS),
      };
    },
    true,
  );
  root.addEventListener(
    'pointermove',
    (e) => {
      if (press && e.pointerId === press.id && Math.hypot(e.clientX - press.x, e.clientY - press.y) > SLOP)
        endPress();
    },
    true,
  );
  const lifted = (e: PointerEvent) => {
    endPress();
    if (!swallowTill) return;
    // (A quick tap, on a page too busy to hear at once that the finger had left: it was no hold, and it presses.)
    const quick = e.type === 'pointerup' && e.timeStamp - downAt < LONG_PRESS_MS;
    if (quick) hideBubble();
    swallowTill = quick ? 0 : performance.now() + 1000;
  };
  root.addEventListener('pointerup', lifted, true);
  root.addEventListener('pointercancel', lifted, true);
  root.addEventListener(
    'click',
    (e) => {
      // The long press showed the title: lifting the finger isn't a press of what it was on.
      if (performance.now() >= swallowTill) return;
      swallowTill = 0;
      e.stopPropagation();
      e.preventDefault();
    },
    true,
  );

  // Sheets (phones): drag a panel's header down, or right when held sideways, to close it.
  let drag: { panel: HTMLElement; x: number; y: number; id: number; side: boolean; d: number } | null = null;
  root.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' || root.dataset.phone === undefined) return;
    const target = e.target as HTMLElement | null;
    const head = target?.closest<HTMLElement>('aside.panel > header');
    if (!head || target!.closest('button, input, select, a, [role=tab]')) return;
    const panel = head.parentElement!;
    drag = {
      panel,
      x: e.clientX,
      y: e.clientY,
      id: e.pointerId,
      side: root.dataset.orient === 'landscape',
      d: 0,
    };
    panel.style.transition = 'none';
  });
  root.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    drag.d = Math.max(0, drag.side ? e.clientX - drag.x : e.clientY - drag.y);
    drag.panel.style.transform = drag.side ? `translateX(${drag.d}px)` : `translateY(${drag.d}px)`;
  });
  const dropSheet = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    const { panel, d } = drag;
    drag = null;
    panel.style.transition = '';
    panel.style.transform = '';
    if (d < CLOSE_DRAG) return;
    const close = panel.querySelector<HTMLElement>(':scope > header [aria-label^="Close"]');
    close?.click();
  };
  root.addEventListener('pointerup', dropSheet);
  root.addEventListener('pointercancel', dropSheet);
}
