import { touchScreen } from './touchWords';

/**
 * The size of the page as it is on show, and what keeps the game to it.
 *
 * A browser says the window changed size once, with `resize`, and an iPhone may say it before the new size is
 * in: turned on its side, back from the lock screen or the app switcher, opened from the Home Screen, or as
 * Safari's bars slide away. The game measured then, got the old size, and stayed wrong until the next change:
 * the city drawn for an upright screen and pulled wide, with the upright layout over it. So no event is
 * trusted: each asks for a measure and has the page watched every frame for a while, and it is looked at five
 * times a second whatever is said (`ScreenFit.frame`), with the page put back in its place first (`PagePlace`).
 */
export interface ScreenSize {
  w: number;
  h: number;
  /** The screen's pixels to a page's. */
  ratio: number;
}

/** What the page shows the city at now, in px: the canvas fills it. */
export function screenSize(): ScreenSize {
  const canvas = typeof document === 'undefined' ? null : document.getElementById('scene');
  return {
    w: canvas?.clientWidth || window.innerWidth,
    h: canvas?.clientHeight || window.innerHeight,
    ratio: window.devicePixelRatio || 1,
  };
}

/**
 * Where the game's box must stand in the page to be the part of it on show, `top` and `height` in px: null while
 * it simply fills the page. `page` is the page's own height, `top` and `height` what is on show of it.
 */
export function boxOnShow(
  page: number,
  shown: { top: number; height: number; scale: number },
): { top: number; height: number } | null {
  // (Zoomed in by hand, as a reader may ask of any page: that is theirs.)
  if (Math.abs(shown.scale - 1) > 0.01) return null;
  const [top, height] = [Math.round(shown.top), Math.round(shown.height)];
  return top === 0 && Math.abs(height - page) <= 1 ? null : { top, height };
}

/** Fields the phone's keyboard comes up for: it moves the page itself, to keep them in sight. */
const TYPED = 'input:not([type=range], [type=checkbox], [type=radio], [type=button], [type=file]), textarea';

/**
 * An iPhone can turn a page and leave it out of place (both seen in its simulator):
 * - opened from the Home Screen, scrolled by the height of the status bar that has gone: everything looked right
 *   and every tap landed 47 px above it (Build was pressed, and Roads picked);
 * - in Safari with its bars put away, taller than what is on show, with the top bar above the glass.
 * So before each measure the page is put back at its top, and the game's box over the part on show.
 */
class PagePlace {
  private placed = '';
  private askedAt = -Infinity;

  settle(): void {
    const app = document.getElementById('app');
    const view = window.visualViewport;
    if (!app || !view || !(touchScreen() || navigator.maxTouchPoints > 0)) return;
    if (document.activeElement?.matches(TYPED)) return;
    if (window.scrollX || window.scrollY) {
      // (Where asking doesn't help, not sixty times a second.)
      const now = performance.now();
      if (now - this.askedAt > 250) {
        this.askedAt = now;
        window.scrollTo(0, 0);
      }
    }
    const box = boxOnShow(document.documentElement.clientHeight, {
      top: view.offsetTop,
      height: view.height,
      scale: view.scale,
    });
    const key = box ? `${box.top}:${box.height}` : '';
    if (key === this.placed) return;
    this.placed = key;
    const root = document.documentElement;
    app.toggleAttribute('data-placed', !!box);
    if (box) {
      root.style.setProperty('--app-top', `${box.top}px`);
      root.style.setProperty('--app-height', `${box.height}px`);
      root.style.setProperty('--vh', `${box.height / 100}px`);
    } else for (const name of ['--app-top', '--app-height', '--vh']) root.style.removeProperty(name);
  }
}

/**
 * After anything that may have changed the size the page is measured every frame for this long, in ms: a turn
 * takes an iPhone under a second, and its sizes come in as it goes.
 */
const WATCHED = 2000;
/**
 * And how often otherwise. (Every frame, it was a dozen questions of the page sixty times a second, each of
 * which has the browser see to its layout first, when nearly every answer is the last one again.)
 */
const GLANCE = 200;

const same = (a: ScreenSize, b: ScreenSize) => a.w === b.w && a.h === b.h && a.ratio === b.ratio;

export class ScreenFit {
  private fitted: ScreenSize | null = null;
  /** Times the game was fitted to a new size (tests). */
  fits = 0;

  /** Watched every frame until then, and last looked at then (`performance.now()`). */
  private until = -Infinity;
  private looked = -Infinity;

  /** `fit` lays everything out for a size; `measure` reads it off the page; `clock` is what frames are timed by. */
  constructor(
    private fit: (s: ScreenSize) => void,
    private measure: () => ScreenSize = screenSize,
    private clock: () => number = () => performance.now(),
  ) {}

  /** The size the game is fitted to: what a frame goes by, which needn't ask the page again. */
  get size(): Readonly<ScreenSize> {
    return this.fitted ?? this.measure();
  }

  private page = typeof document === 'undefined' ? null : new PagePlace();

  /** Before every frame: measure the page while its size may be changing, and now and then whatever happens. */
  frame(now: number): boolean {
    if (now >= this.until && now - this.looked < GLANCE) return false;
    this.looked = now;
    return this.check();
  }

  /** Measure the page, and fit the game to it if that has changed. */
  check = (): boolean => {
    this.page?.settle();
    const now = this.measure();
    if (this.fitted && same(now, this.fitted)) return false;
    this.fitted = now;
    this.fits++;
    // (One change often comes with another: the bars go once the screen has turned.)
    this.watching();
    this.fit(now);
    return true;
  };

  private watching(): void {
    this.until = this.clock() + WATCHED;
  }

  /** The size may have changed, or be about to: measure it, and keep measuring for a while. */
  private readonly said = (): void => {
    this.watching();
    this.check();
  };

  /** Ask for a measure at everything a browser says when the size may have changed. */
  watch(win: Window = window, doc: Document = document): void {
    for (const type of ['resize', 'orientationchange', 'pageshow'] as const)
      win.addEventListener(type, this.said);
    doc.addEventListener('visibilitychange', this.said);
    win.visualViewport?.addEventListener('resize', this.said);
    if (typeof ResizeObserver === 'undefined') return;
    const seen = new ResizeObserver(this.said);
    seen.observe(doc.documentElement);
    const canvas = doc.getElementById('scene');
    if (canvas) seen.observe(canvas);
  }
}
