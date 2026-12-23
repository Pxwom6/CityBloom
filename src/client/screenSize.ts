/**
 * The size of the page as it is on show, and what keeps the game to it.
 *
 * A browser says the window changed size once, with `resize`, and an iPhone may say it before the new size is
 * in: turned on its side, back from the lock screen or the app switcher, opened from the Home Screen, or as
 * Safari's bars slide away. The game measured then, got the old size, and stayed wrong until the next change:
 * the city drawn for an upright screen and pulled wide, with the upright layout over it. So no event is
 * trusted: each asks for a measure, and one is taken every frame as well (`ScreenFit.check`).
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

const same = (a: ScreenSize, b: ScreenSize) => a.w === b.w && a.h === b.h && a.ratio === b.ratio;

export class ScreenFit {
  private fitted: ScreenSize | null = null;
  /** Times the game was fitted to a new size (tests). */
  fits = 0;

  /** `fit` lays everything out for a size; `measure` reads it off the page. */
  constructor(
    private fit: (s: ScreenSize) => void,
    private measure: () => ScreenSize = screenSize,
  ) {}

  /** Measure the page, and fit the game to it if that has changed. Cheap: called every frame. */
  check = (): boolean => {
    const now = this.measure();
    if (this.fitted && same(now, this.fitted)) return false;
    this.fitted = now;
    this.fits++;
    this.fit(now);
    return true;
  };

  /** Ask for a measure at everything a browser says when the size may have changed. */
  watch(win: Window = window, doc: Document = document): void {
    for (const type of ['resize', 'orientationchange', 'pageshow'] as const)
      win.addEventListener(type, this.check);
    doc.addEventListener('visibilitychange', this.check);
    win.visualViewport?.addEventListener('resize', this.check);
    if (typeof ResizeObserver === 'undefined') return;
    const seen = new ResizeObserver(this.check);
    seen.observe(doc.documentElement);
    const canvas = doc.getElementById('scene');
    if (canvas) seen.observe(canvas);
  }
}
