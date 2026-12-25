import { h, render } from 'preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SpendLimit } from '../src/ui/SpendLimit';
import { miniPage, type MiniNode } from './miniPage';

describe('the room panel’s spending limit', () => {
  let page: MiniNode;
  beforeEach(() => {
    vi.useFakeTimers();
    page = miniPage();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('can be typed while the city’s news draws the panel again and again', async () => {
    let limit: number | null = null;
    const sent: (number | null)[] = [];
    /** The panel as it's drawn with the city's news, about three times a second. */
    const draw = async () => {
      render(h(SpendLimit, { limit, set: (v) => void sent.push(v) }), page as never);
      await vi.advanceTimersByTimeAsync(300);
    };
    await draw();
    const box = Object.assign(page.find('room-spend-limit')!, { value: '' });
    const shown = () => box.value;
    for (const typed of ['5', '50', '500', '5000']) {
      box.value = typed;
      box.fire('input');
      await draw();
      expect(String(shown())).toBe(typed);
    }
    expect(sent).toEqual([]);
    box.fire('change');
    await draw();
    expect(sent).toEqual([5000]);
    // Still there while the room hears of it, and the room's own from then on.
    expect(String(shown())).toBe('5000');
    limit = 5000;
    await draw();
    limit = 2000;
    await draw();
    expect(String(shown())).toBe('2000');
    // Emptied, there's no limit; and a number past the most there is, is the most there is.
    box.value = '';
    box.fire('input');
    await draw();
    box.fire('change');
    box.value = '99999999999';
    box.fire('input');
    await draw();
    box.fire('change');
    expect(sent).toEqual([5000, null, 1_000_000_000]);
  });
});
