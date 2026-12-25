import { describe, expect, it } from 'vitest';
import { focusRing, letterKey, nameKeys, typingIn } from '../src/client/keys';

describe('a field that a name is changed in', () => {
  const press = (key: string) => {
    const box = { value: 'Oops', left: false, blur: () => (box.left = true) };
    let passed = true;
    nameKeys({ key, target: box, stopPropagation: () => (passed = false) } as never, 'Old Quarter');
    return { name: box.value, left: box.left, passed };
  };
  it('Escape puts the old name back, Enter keeps the new one, and nothing typed is a shortcut', () => {
    expect(press('Escape')).toEqual({ name: 'Old Quarter', left: true, passed: false });
    expect(press('Enter')).toEqual({ name: 'Oops', left: true, passed: false });
    expect(press('m')).toEqual({ name: 'Oops', left: false, passed: false });
  });
});

/** Shortcuts and typing: a ticked box doesn't swallow the game's shortcuts (M35 e2e). */
describe('typing or a shortcut', () => {
  const press = (target: object | null, key: string) => typingIn({ target, key } as unknown as KeyboardEvent);
  const input = (type: string) => ({ tagName: 'INPUT', type, isContentEditable: false });

  it('text fields, selects and editable text keep every key', () => {
    for (const t of [input('text'), input('number'), input('search')]) expect(press(t, 'M')).toBe(true);
    expect(press({ tagName: 'TEXTAREA' }, 'N')).toBe(true);
    expect(press({ tagName: 'SELECT' }, 'ArrowUp')).toBe(true);
    expect(press({ tagName: 'DIV', isContentEditable: true }, 'M')).toBe(true);
  });

  it('a ticked box or radio keeps only Space and Enter', () => {
    for (const t of [input('checkbox'), input('radio')]) {
      expect(press(t, 'M')).toBe(false);
      expect(press(t, 'N')).toBe(false);
      expect(press(t, ' ')).toBe(true);
      expect(press(t, 'Enter')).toBe(true);
    }
  });

  it('a slider keeps the keys that move it, and passes the rest on (fast hands)', () => {
    const slider = input('range');
    for (const k of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'PageUp', 'PageDown'])
      expect(press(slider, k), k).toBe(true);
    for (const k of [' ', 'Escape', 't', '3', 'x', 'd', 'Enter']) expect(press(slider, k), k).toBe(false);
  });

  it('a button the keyboard moved to keeps Space and Enter; a clicked one leaves them to the game', () => {
    /** A button (or a plain panel) that has just been given the focus; `ringed` as after Tab. */
    const focused = (selector: string, ringed: boolean) => {
      const el = {
        tagName: selector === 'button' ? 'BUTTON' : 'DIV',
        matches: (s: string) => (s === ':focus-visible' ? ringed : s.split(', ').includes(selector)),
      };
      focusRing.moved(el as unknown as HTMLElement);
      return el;
    };
    for (const el of ['button', '[role="tab"]', 'a[href]']) {
      for (const k of [' ', 'Enter']) {
        expect(press(focused(el, true), k), `${el} ${k}`).toBe(true);
        expect(press(focused(el, false), k), `${el} ${k}, clicked`).toBe(false);
      }
      // Its other keys are the game's either way.
      expect(press(focused(el, true), 'm')).toBe(false);
      expect(press(focused(el, true), 'Escape')).toBe(false);
    }
    // Something else that has the focus (a panel that scrolls) presses nothing.
    expect(press(focused('[tabindex]', true), ' ')).toBe(false);

    // The browser rings a clicked button at the next key: how the focus came is what counts.
    let ringed = false;
    const clicked = {
      tagName: 'BUTTON',
      matches: (s: string) => (s === ':focus-visible' ? ringed : s.split(', ').includes('button')),
    };
    focusRing.moved(clicked as unknown as HTMLElement);
    ringed = true;
    expect(press(clicked, ' ')).toBe(false);
    // Away to another window and back, it is still the button that was clicked.
    focusRing.away = true;
    focusRing.moved(clicked as unknown as HTMLElement);
    expect(press(clicked, ' ')).toBe(false);
    // Tabbed back to, it is the keyboard's.
    focusRing.moved(clicked as unknown as HTMLElement);
    expect(press(clicked, ' ')).toBe(true);
  });

  it('anything else is a shortcut', () => {
    expect(press({ tagName: 'CANVAS' }, 'M')).toBe(false);
    expect(press({ tagName: 'BUTTON' }, 'M')).toBe(false);
    expect(press(null, 'M')).toBe(false);
  });
});

describe('a shortcut with Ctrl or Cmd', () => {
  const key = (code: string, k: string) => letterKey({ code, key: k } as KeyboardEvent);
  it('goes by the letter on the key, in the city and in the builder alike', () => {
    expect(key('KeyZ', 'z')).toBe('KeyZ');
    // With Shift, or caps lock.
    expect(key('KeyZ', 'Z')).toBe('KeyZ');
    // A German keyboard, then a Dvorak one's copy.
    expect(key('KeyY', 'z')).toBe('KeyZ');
    expect(key('KeyH', 'd')).toBe('KeyD');
    // Not a Latin letter, or no letter: its place.
    expect(key('KeyZ', 'я')).toBe('KeyZ');
    expect(key('Escape', 'Escape')).toBe('Escape');
  });
});
