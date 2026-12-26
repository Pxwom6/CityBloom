import { afterEach, describe, expect, it, vi } from 'vitest';
import { installTouch } from '../src/ui/touch';

/** The interface as `installTouch` needs it: one button with a title, on an event target of Node's own. */
function page() {
  const el = () => ({
    dataset: {},
    style: {},
    setAttribute() {},
    remove() {},
    offsetWidth: 90,
    offsetHeight: 30,
  });
  const root = Object.assign(new EventTarget(), {
    dataset: {},
    closest: (what: string) => (what === '[title]' ? root : null),
    getAttribute: () => 'What it is',
    getBoundingClientRect: () => ({ left: 0, right: 44, top: 0, bottom: 44, width: 44, height: 44 }),
    appendChild: () => {},
  });
  vi.stubGlobal('document', { createElement: el });
  vi.stubGlobal('innerWidth', 874);
  vi.stubGlobal('innerHeight', 402);
  vi.stubGlobal('navigator', {});
  installTouch(root as unknown as HTMLElement);
  let pressed = 0;
  root.addEventListener('click', (e) => e.defaultPrevented || pressed++);
  // (An event says when it was made, which can be long before a busy page hears of it.)
  const send = (type: string, made = performance.now()) =>
    root.dispatchEvent(
      Object.defineProperty(
        Object.assign(new Event(type, { cancelable: true }), {
          pointerType: 'touch',
          pointerId: 1,
          clientX: 20,
          clientY: 20,
        }),
        'timeStamp',
        { value: made },
      ),
    );
  return {
    down: () => send('pointerdown'),
    up: (made?: number) => (send('pointerup', made), send('click', made)),
    liftedQuietly: () => send('pointerup'),
    click: () => send('click'),
    pressed: () => pressed,
  };
}

describe('a title read with a finger held on its button', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('is only read, however long the finger stays', () => {
    vi.useFakeTimers();
    for (const ms of [600, 1_400, 1_600, 6_000]) {
      const p = page();
      p.down();
      vi.advanceTimersByTime(ms);
      p.up();
      expect(p.pressed(), `held for ${ms} ms`).toBe(0);
    }
  });

  it('takes nothing from the next tap, nor from a key later on', () => {
    vi.useFakeTimers();
    const p = page();
    // (Some browsers click after a long press, and some don't.)
    p.down();
    vi.advanceTimersByTime(600);
    p.liftedQuietly();
    vi.advanceTimersByTime(100);
    p.down();
    p.up();
    expect(p.pressed()).toBe(1);
    p.down();
    vi.advanceTimersByTime(600);
    p.liftedQuietly();
    vi.advanceTimersByTime(3_000);
    p.click();
    expect(p.pressed()).toBe(2);
  });

  it('is no title read, but a tap, when a busy page hears late that the finger had left', () => {
    vi.useFakeTimers();
    const p = page();
    const down = performance.now();
    p.down();
    vi.advanceTimersByTime(900);
    p.up(down + 80);
    expect(p.pressed()).toBe(1);
  });
});
