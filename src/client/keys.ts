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
 * A button, link or tab the keyboard moved to is pressed by Space or Enter, as everywhere else. One
 * that was clicked keeps its focus too, but not visibly: Space still pauses for a mouse player.
 */
const PRESSED = 'button, a[href], summary, [role="button"], [role="tab"]';
const pressing = (e: KeyboardEvent, t: HTMLElement): boolean =>
  (e.key === ' ' || e.key === 'Enter') && !!t.matches?.(PRESSED) && t.matches(':focus-visible');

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
