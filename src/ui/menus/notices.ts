import { useEffect } from 'preact/hooks';

/**
 * Where notices stand over an open menu screen (the menu refresh). The screens differ in width, in height
 * and in what is on their lid, so the open one is measured rather than guessed at: a notice never lies on
 * its name, nor on the buttons at its foot.
 */

/** What is measured of a screen, in px of the window. */
export interface ScreenShape {
  left: number;
  right: number;
  /** The lid's top and bottom, and its empty stretch: from the end of the name to what stands at its right. */
  lid: { top: number; bottom: number; from: number; to: number };
  /** The top of the buttons at its foot (its own bottom edge, if it has none). */
  foot: number;
}

export interface NoticeSpot {
  top: string;
  right: string;
  bottom: string;
  left: string;
  maxWidth: string;
  minHeight: string;
  justifyContent: string;
}

/**
 * The spot in a window `w` by `h` px, with `rem` px to a rem: beside the screen, by the town, where there's
 * room; else on the empty end of its lid; else over the end of what scrolls, just above its foot.
 */
export function noticeSpot(w: number, h: number, rem: number, s: ScreenShape): NoticeSpot {
  const px = (v: number) => `${Math.round(v)}px`;
  const spot = { top: 'auto', bottom: 'auto', left: 'auto', minHeight: '0' };
  const beside = w - s.right - 2 * rem;
  if (beside >= 16 * rem)
    return {
      ...spot,
      right: px(rem),
      bottom: px(rem),
      maxWidth: px(Math.min(26 * rem, beside)),
      justifyContent: 'flex-end',
    };
  const lid = s.lid.to - s.lid.from - 2 * rem;
  if (lid >= 21 * rem)
    return {
      ...spot,
      top: px(s.lid.top),
      right: px(w - s.lid.to + rem),
      maxWidth: px(Math.min(29 * rem, lid)),
      minHeight: px(s.lid.bottom - s.lid.top),
      justifyContent: 'center',
    };
  return {
    ...spot,
    right: px(w - s.right + 0.75 * rem),
    bottom: px(h - s.foot + 0.4 * rem),
    maxWidth: px(Math.min(26 * rem, s.right - s.left - 1.5 * rem)),
    justifyContent: 'flex-end',
  };
}

/**
 * The spot for the menu screen that's open, over the main menu's town or a city being played, or null when
 * there's none (the main menu keeps its own places, and so does a phone's city).
 */
function spotOverScreen(): NoticeSpot | null {
  // (Make a timelapse is a screen of the same kind, opened from a panel.)
  const screen = document.querySelector<HTMLElement>('.tlback > .mscreen, .shell > .mscreen');
  if (!screen) return null;
  const box = screen.getBoundingClientRect();
  const head = screen.querySelector('.mscreen-head');
  // (The pause menu's postcard is no lid: nothing stands on it.)
  const lid = head?.getBoundingClientRect() ?? new DOMRect(box.left, box.top, box.width, 0);
  // (The words themselves: the title's own box takes all the lid that's left.)
  const words = document.createRange();
  let from = head ? lid.left : lid.right;
  for (const el of head?.querySelectorAll('.mscreen-title > *') ?? []) {
    words.selectNodeContents(el);
    from = Math.max(from, words.getBoundingClientRect().right);
  }
  const aside = head?.querySelector('.mscreen-aside')?.getBoundingClientRect();
  return noticeSpot(
    innerWidth,
    innerHeight,
    parseFloat(getComputedStyle(document.documentElement).fontSize),
    {
      left: box.left,
      right: box.right,
      lid: { top: lid.top, bottom: lid.bottom, from, to: aside?.width ? aside.left : lid.right },
      foot: screen.querySelector(':scope > .mscreen-foot')?.getBoundingClientRect().top ?? box.bottom,
    },
  );
}

const VARS: Record<keyof NoticeSpot, string> = {
  top: '--notice-top',
  right: '--notice-right',
  bottom: '--notice-bottom',
  left: '--notice-left',
  maxWidth: '--notice-width',
  minHeight: '--notice-height',
  justifyContent: '--notice-from',
};

/** While a menu screen is open (`MenuScreen`), keep where notices stand on #ui, for menus/main.css. */
export function useNoticesClear(): void {
  useEffect(() => {
    const ui = document.getElementById('ui');
    if (!ui) return;
    const place = () => {
      const spot = spotOverScreen();
      if (spot)
        for (const [k, v] of Object.entries(VARS)) ui.style.setProperty(v, spot[k as keyof NoticeSpot]);
    };
    place();
    const timer = setInterval(place, 250);
    return () => clearInterval(timer);
  }, []);
}
