/** Layout rules for the interface: pure, so tests can pin them, but for `markMore`. */

export type WidthClass = 'xs' | 's' | 'm' | 'l';
export type BarsClass = 'compact' | 'tight' | 'full';

/** Window width in scaled rem (pixels over 16 times the interface scale) below which the bars fold. */
export const COMPACT_BELOW_REM = 72.5;
/**
 * Below this the top bar closes its gaps up, and the advisors' button is a picture: a war city's bar with every
 * button on it (City Life's three too) needs 94 rem with room between them, a scenario's (its Goals button, name and
 * progress, is the widest item) 90.
 */
export const TIGHT_BELOW_REM = 96;

/**
 * Size class of the interface for a window `rem` wide in scaled rem (`#ui[data-width]`): layouts
 * tighten as it narrows.
 */
export function widthClass(rem: number): WidthClass {
  return rem < 60 ? 'xs' : rem < 68 ? 's' : rem < 78 ? 'm' : 'l';
}

/** What stands beside a menu, by the town (`#ui[data-beside]`). */
export type BesideClass = 'none' | 'menu';

/**
 * Whether there's room beside the main menu (27 rem) for notices, in a window `rem` wide in scaled rem:
 * `none` in a narrow window or on a phone, where they go under the name. (A media query's rem doesn't grow
 * with the interface size; this does.)
 */
export function besideClass(rem: number, phone: boolean): BesideClass {
  return phone || rem < 56 ? 'none' : 'menu';
}

/** A window lower than this in scaled rem (`#ui[data-short]`) has the main menu closer together. */
export const SHORT_BELOW_REM = 45;

/**
 * `#ui[data-bars]`: `compact` below the width the bottom toolbar needs, when it wraps onto two rows
 * and the top bar folds its lesser buttons into the More menu; `tight` up to the width the top bar needs with
 * room between its buttons, when it closes its gaps up; `full` above. The toolbar is about 70.2 rem of
 * buttons plus its margins, so raise `COMPACT_BELOW_REM` if a tool is added (the e2e in
 * fix-layout.spec.ts fails when the toolbar clips at 1160 px).
 */
export function barsClass(rem: number): BarsClass {
  return barsClassWith(rem, 0);
}

/** Width of one toolbar button and its gap, in rem (24 buttons at `tight` are about 70.2 rem). */
export const TOOL_REM = 3.1;

/**
 * As `barsClass`, for a toolbar with `extra` buttons beyond the peaceful city's: a city with war on
 * (M34) shows the Military category too, so its bar folds a button's width sooner.
 */
export function barsClassWith(rem: number, extra: number): BarsClass {
  const compact = COMPACT_BELOW_REM + extra * TOOL_REM;
  return rem < compact ? 'compact' : rem < Math.max(TIGHT_BELOW_REM, compact) ? 'tight' : 'full';
}

/**
 * Whether the top bar wraps onto more than one row (F11): one row needs about 44 rem (city, treasury,
 * population, demand, the More menu, the date, speed and the menu) and about 6 rem more for a shared
 * city's room button, so a phone held upright, and a tablet in a room, wrap.
 */
export function topbarRows(rem: number, inRoom: boolean): boolean {
  return rem < (inRoom ? 52 : 46);
}

/**
 * How far (px) to slide a tooltip sideways so it stays inside the window: `left` and `right` are its
 * edges where it was centred on its button, `viewport` the window's width.
 */
export function tipShift(left: number, right: number, viewport: number, margin = 8): number {
  if (left < margin) return margin - left;
  if (right > viewport - margin) return viewport - margin - right;
  return 0;
}

/**
 * How far the top bar folds: 0 not at all, 1 its lesser buttons into the More menu (the advisors, the notices and
 * the war room stay out where the window isn't narrow), 2 all of them and pinched as well, 3 (a phone held sideways
 * only) without the population.
 */
export type TopbarFold = 0 | 1 | 2 | 3;

/**
 * How far the top bar folds for what it shows now to fit (phase 5 checks: a raid's or a bomb's chip, a
 * nuclear winter's badge, pushed the speed buttons and the menu off a 1280 px window). One step a call:
 * `content` is the bar's content width as it is now (px), `room` the most it may be, `saved` what the
 * last step of folding saved (measured then). It unfolds a step only once that would fit with a few px
 * to spare, so it doesn't flicker at the edge. The second step (the polish update) drops the jobs, the
 * time of day and the longer words: on a 1,100 px window, whose bar is always folded, $21,815,643 beside
 * "Atom bomb from Adaville in 7:12" still pushed the menu button out of the window. `most` is the last step
 * this window has: the third is for the narrowest phones sideways, where a raid still cost the menu button.
 */
export function topbarFolds(
  fold: TopbarFold,
  content: number,
  room: number,
  saved: number,
  most: 2 | 3 = 2,
): TopbarFold {
  if (content > room + 1) return Math.min(fold + 1, most) as TopbarFold;
  if (fold && content + saved <= room - 8) return (fold - 1) as TopbarFold;
  return fold;
}

/**
 * How much of the city's name the top bar has cut off (px): the name gives way before anything else does, so the
 * bar counts what is missing as content, and folds its lesser buttons away first. A name longer than most (about
 * 24 letters, by its own type's size) is cut short all the same.
 */
export function nameCut(shown: number, whole: number, type: number): number {
  const want = Math.min(whole, 12.5 * type);
  return want - shown > 1 ? Math.ceil(want - shown) : 0;
}

/**
 * The phone layout (M49, `#ui[data-phone]`): a touch screen whose short side is under 600 px, held
 * either way. The bottom bar becomes one row with groups that open as sheets, and panels open as
 * sheets from the bottom (upright) or the side (sideways).
 */
export function phoneLayout(width: number, height: number, coarse: boolean): boolean {
  return coarse && Math.min(width, height) < 600;
}

/**
 * Which way a row that scrolls sideways has more to show (a phone's tool options): `end`, `start`,
 * `both`, or '' when it all fits (a few pixels don't count). That end of the row fades out.
 */
export function moreOf(scrollLeft: number, width: number, content: number): 'end' | 'start' | 'both' | '' {
  const after = content - width - scrollLeft > 4;
  const before = scrollLeft > 4;
  return after && before ? 'both' : after ? 'end' : before ? 'start' : '';
}

/**
 * Keep a sideways-scrolling row's `data-more` (`moreOf`, which fades that end of it) right as it scrolls and
 * as its contents change size. Returns what stops it.
 */
export function markMore(row: HTMLElement): () => void {
  const mark = () => {
    row.dataset.more = moreOf(row.scrollLeft, row.clientWidth, row.scrollWidth);
  };
  mark();
  row.addEventListener('scroll', mark, { passive: true });
  const watch = new ResizeObserver(mark);
  watch.observe(row);
  for (const child of row.children) watch.observe(child);
  return () => {
    row.removeEventListener('scroll', mark);
    watch.disconnect();
  };
}

/**
 * Where a row that scrolls sideways should scroll to for a button (`left` from the start of the row's content)
 * to stand clear of its faded ends, `room` px in: where it is already, if it does.
 */
export function scrollFor(
  scrollLeft: number,
  width: number,
  content: number,
  left: number,
  size: number,
  room = 56,
): number {
  let to = scrollLeft;
  if (left + size + room > to + width) to = left + size + room - width;
  if (left - room < to) to = left - room;
  return Math.max(0, Math.min(content - width, to));
}

/** Bring a button of a sideways-scrolling row into plain view (`scrollFor`). */
export function bringIn(row: HTMLElement, el: HTMLElement): void {
  const left = el.getBoundingClientRect().left - row.getBoundingClientRect().left + row.scrollLeft;
  const to = scrollFor(row.scrollLeft, row.clientWidth, row.scrollWidth, left, el.offsetWidth);
  if (Math.abs(to - row.scrollLeft) > 1) row.scrollLeft = to;
}

export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/**
 * Where on a phone's screen a spot of the map should move to, to be seen beside an open sheet: `at` is where
 * it is now and `free` the part of the map nothing covers (px). Under something, or as good as (`near` its
 * edge), it moves to `margin` inside that part, less where the part is small; in plain sight, or off the
 * screen, not at all (null).
 */
export function clearSpot(
  at: { x: number; y: number },
  free: Box,
  screen: { width: number; height: number },
  margin = 56,
  near = 12,
): { x: number; y: number } | null {
  if (at.x < 0 || at.y < 0 || at.x > screen.width || at.y > screen.height) return null;
  const within = (v: number, lo: number, hi: number) => {
    if (v >= lo + near && v <= hi - near) return v;
    const m = Math.min(margin, Math.max(0, (hi - lo) / 2));
    return Math.min(Math.max(v, lo + m), hi - m);
  };
  const to = { x: within(at.x, free.left, free.right), y: within(at.y, free.top, free.bottom) };
  return to.x === at.x && to.y === at.y ? null : to;
}

/** The part of two boxes that lies on each other (px²). */
const lap = (a: Box, b: Box) =>
  Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) *
  Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));

/**
 * Where a small card stands on a touch screen: as near `at` (what it is about) as it can, inside `free`,
 * off the spots it is about (`clear`, with `gap` px round them) and off what else stands on the map
 * (`others`). Above what it is about rather than below, where the hand is. Returns its top left corner.
 */
export function placeNear(
  size: { width: number; height: number },
  at: { x: number; y: number },
  clear: readonly { x: number; y: number }[],
  free: Box,
  others: readonly Box[],
  gap = 14,
): { x: number; y: number } {
  const [w, h] = [size.width, size.height];
  const maxX = Math.max(free.left, free.right - w);
  const maxY = Math.max(free.top, free.bottom - h);
  let best = { x: free.left, y: free.top };
  let least = Infinity;
  const step = 8;
  for (let y = free.top; ; y = Math.min(y + step, maxY)) {
    for (let x = free.left; ; x = Math.min(x + step, maxX)) {
      const box = { left: x, top: y, right: x + w, bottom: y + h };
      let cost = Math.hypot(
        Math.max(box.left - at.x, 0, at.x - box.right),
        Math.max(box.top - at.y, 0, at.y - box.bottom),
      );
      cost += 0.2 * Math.hypot(x + w / 2 - at.x, y + h / 2 - at.y);
      if (y + h / 2 > at.y) cost += 24;
      for (const p of clear)
        if (p.x > x - gap && p.x < x + w + gap && p.y > y - gap && p.y < y + h + gap) cost += 2_000;
      for (const o of others) cost += (lap(box, o) / (w * h)) * 50_000;
      if (cost < least) {
        least = cost;
        best = { x, y };
      }
      if (x >= maxX) break;
    }
    if (y >= maxY) break;
  }
  return best;
}

/** Which way the guide's arrow points: at a button above it (`up`), below it, to its left or its right. */
export type ArrowWay = 'up' | 'down' | 'left' | 'right';
/** The arrow, and the room it bobs in (px): across the way it points, and along it. */
export const ARROW = { across: 22, along: 27 };

/**
 * Where the guide's arrow may stand to point at a button: beside it, inside `free`, covering none of `taken`
 * (the other buttons and words). Null where there is no such place: the button's own ring says it (on the
 * owner's phone the arrow lay on Police to point at Power, and on Roads to point at Build).
 */
export function arrowAt(
  button: Box,
  taken: readonly Box[],
  free: Box,
): { x: number; y: number; way: ArrowWay } | null {
  const cx = (button.left + button.right) / 2;
  const cy = (button.top + button.bottom) / 2;
  const half = ARROW.across / 2;
  const box: Record<ArrowWay, Box> = {
    up: { left: cx - half, right: cx + half, top: button.bottom + 1, bottom: button.bottom + ARROW.along },
    down: { left: cx - half, right: cx + half, top: button.top - ARROW.along, bottom: button.top - 1 },
    left: { left: button.right + 1, right: button.right + ARROW.along, top: cy - half, bottom: cy + half },
    right: { left: button.left - ARROW.along, right: button.left - 1, top: cy - half, bottom: cy + half },
  };
  const high = cy < (free.top + free.bottom) / 2;
  for (const way of [
    ...(high ? (['up', 'down'] as const) : (['down', 'up'] as const)),
    'left',
    'right',
  ] as const) {
    const b = box[way];
    if (b.left < free.left || b.right > free.right || b.top < free.top || b.bottom > free.bottom) continue;
    if (taken.some((t) => lap(b, t) > 0)) continue;
    return way === 'up'
      ? { x: cx, y: button.bottom, way }
      : way === 'down'
        ? { x: cx, y: button.top, way }
        : way === 'left'
          ? { x: button.right, y: cy, way }
          : { x: button.left, y: cy, way };
  }
  return null;
}

/**
 * Where the card of a held button stands: over the middle of the button, slid in from the edges of `free`; under
 * it where there is no room over it, and beside it where there is room for neither (the tools, held sideways).
 */
export function heldTipAt(
  size: { width: number; height: number },
  button: Box,
  free: Box,
  gap = 8,
): { x: number; y: number } {
  const { width: w, height: h } = size;
  const slide = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
  const x = slide((button.left + button.right - w) / 2, free.left, free.right - w);
  const beside = button.right <= free.left;
  if (!beside) {
    if (button.top - gap - h >= free.top) return { x, y: button.top - gap - h };
    if (button.bottom + gap + h <= free.bottom) return { x, y: button.bottom + gap };
  }
  const right = Math.max(button.right + gap, free.left);
  const y = slide((button.top + button.bottom - h) / 2, free.top, free.bottom - h);
  return { x: right + w <= free.right ? right : slide(button.left - gap - w, free.left, free.right - w), y };
}
