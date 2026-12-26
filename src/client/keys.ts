/**
 * Is a key press the player's typing (or a control's own key), so the game's shortcuts leave it
 * alone? Text fields, text areas, selects and editable text keep every key; a ticked box or a radio
 * button keeps only Space and Enter, and a slider only the keys that move it, so after ticking or
 * moving one the shortcuts still work.
 */
const CONTROLS = new Set(['checkbox', 'radio', 'button', 'submit', 'reset', 'color', 'file', 'image']);
const SLIDER_KEYS = new Set([
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Home',
  'End',
  'PageUp',
  'PageDown',
]);

/**
 * How the focus got where it is: by the keyboard, or by a click. The browser's own `:focus-visible` says
 * so as the focus arrives, but turns true for a clicked button at the next key pressed, so it is asked
 * once, then.
 */
export const focusRing = {
  at: null as EventTarget | null,
  byKeyboard: false,
  /** The window lost the focus: coming back to the same button changes nothing. */
  away: false,
  moved(t: HTMLElement): void {
    const back = this.away && t === this.at;
    this.away = false;
    if (back) return;
    this.at = t;
    this.byKeyboard = !!t.matches?.(':focus-visible');
  },
};
if (typeof window !== 'undefined') {
  window.addEventListener('focusin', (e) => focusRing.moved(e.target as HTMLElement), true);
  window.addEventListener('pointerdown', () => (focusRing.byKeyboard = false), true);
  window.addEventListener('blur', () => (focusRing.away = true));
}

/**
 * A button, link or tab the keyboard moved to is pressed by Space or Enter, as everywhere else. One
 * that was clicked keeps the focus too, but Space still pauses for a mouse player.
 */
const PRESSED = 'button, a[href], summary, [role="button"], [role="tab"]';
const pressing = (e: KeyboardEvent, t: HTMLElement): boolean =>
  (e.key === ' ' || e.key === 'Enter') &&
  focusRing.byKeyboard &&
  focusRing.at === t &&
  !!t.matches?.(PRESSED);

export function typingIn(e: KeyboardEvent): boolean {
  const t = e.target as HTMLElement | null;
  if (!t || typeof t.tagName !== 'string') return false;
  if (t.isContentEditable || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT') return true;
  if (t.tagName !== 'INPUT') return pressing(e, t);
  const type = (t as HTMLInputElement).type;
  if (CONTROLS.has(type)) return e.key === ' ' || e.key === 'Enter';
  if (type === 'range') return SLIDER_KEYS.has(e.key);
  return true;
}

/**
 * The key of a shortcut with Ctrl or Cmd, by the letter on it (`KeyZ`): a German keyboard has Z and Y the other
 * way round, and its Ctrl+Z was the redo. Where the letters aren't Latin, by its place.
 */
export function letterKey(e: KeyboardEvent): string {
  return /^[a-z]$/i.test(e.key) ? `Key${e.key.toUpperCase()}` : e.code;
}

/**
 * The keys of a field that a name is changed in: Enter keeps what was typed, Escape puts back the name it
 * had, and both leave the field (what is in it then is the name). The rest is typing, never a shortcut.
 */
export function nameKeys(e: KeyboardEvent, was: string): void {
  e.stopPropagation();
  const box = e.target as HTMLInputElement;
  if (e.key === 'Escape') box.value = was;
  if (e.key === 'Enter' || e.key === 'Escape') box.blur();
}
