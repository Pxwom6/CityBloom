import type { Box } from './layout';

/** The bars, whose room is never the map's. */
const BARS = '.topbar, .match-bar';
/** The panels and menus that open over the map. */
const SHEETS = 'aside.panel, .phone-sheet, .maps-menu, .topbar-panels.open, .rci-pop, .weather-pop';
/** What stands over the map: a hint, a question or the guide's arrow keeps off it. */
const STANDS =
  SHEETS +
  ', .guide, .toast, .legend, .battle-bar, .atom-countdown, .cleanup-bar, .banner, .backup-card, .milestone-banner, .sticker-note, .subbar, .phone-bar, .toolbar, .road-done-row .btn, .run-viewer, .visit-banner, .viewer-bar, .walk-down';

const boxOf = (el: Element): Box => {
  const r = el.getBoundingClientRect();
  return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
};
const onShow = (el: Element) => {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
};
const all = (s: string) => [...document.querySelectorAll<HTMLElement>(`#ui :is(${s})`)].filter(onShow);

/** Which panels and menus are open, and where they stand: the same words while nothing of that changes. */
export const openSheets = (): string =>
  all(SHEETS)
    .map((el) => Object.values(boxOf(el)).map(Math.round).join())
    .join(' ');

/** How far a phone's own parts reach in from its sides (px): the camera's island and the home bar. (main.css) */
export function insets(): Box {
  const s = getComputedStyle(document.getElementById('ui')!);
  const px = (side: string) => parseFloat(s.getPropertyValue(`scroll-padding-${side}`)) || 0;
  return { left: px('left'), top: px('top'), right: px('right'), bottom: px('bottom') };
}

/**
 * The part of the screen left between the bars (px): under the top bar, above the bottom one with whatever
 * stands on it, and on a phone held sideways to the right of the tools. `stands`: what else is on the map there.
 */
export function openMap(but?: Element | null): { free: Box; stands: Box[] } {
  const edge = 8;
  const own = insets();
  const free: Box = {
    left: Math.max(edge, own.left),
    top: Math.max(edge, own.top),
    right: innerWidth - Math.max(edge, own.right),
    bottom: innerHeight - Math.max(edge, own.bottom),
  };
  for (const el of all(BARS)) free.top = Math.max(free.top, boxOf(el).bottom + edge);
  const stands: Box[] = [];
  for (const el of all(STANDS)) {
    if (but && (el === but || el.contains(but))) continue;
    const b = boxOf(el);
    const bar = el.matches('.phone-bar, .toolbar, .subbar');
    if (bar && b.right - b.left > innerWidth * 0.6) free.bottom = Math.min(free.bottom, b.top - edge);
    else if (el.matches('.phone-bar')) free.left = Math.max(free.left, b.right + edge);
    // (With a little room round it.)
    else stands.push({ left: b.left - 6, top: b.top - 6, right: b.right + 6, bottom: b.bottom + 6 });
  }
  return { free, stands };
}

/** The buttons and words a mark beside `target` must not cover: those of its own bar or panel, and all else that stands about. */
export function wordsAround(target: Element): Box[] {
  const out: Box[] = [];
  const homes = [
    ...all(
      `${BARS}, ${STANDS}, .tool-question, .tool-hint, .topbar-panels.open, .rci-pop, .weather-pop, .shell, .modal`,
    ),
  ];
  for (const home of homes) {
    if (!home.contains(target)) {
      out.push(boxOf(home));
      continue;
    }
    for (const el of home.querySelectorAll<HTMLElement>(
      'button, input, select, a, summary, [role=tab], h1, h2, h3, h4, p, span, strong, label, li, dt, dd, td, th',
    )) {
      if (el === target || target.contains(el) || el.contains(target) || !onShow(el)) continue;
      out.push(boxOf(el));
    }
  }
  return out;
}
