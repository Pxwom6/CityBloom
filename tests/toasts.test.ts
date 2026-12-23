import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Game as GameClass } from '../src/game';

/** Passing messages: the same words twice are one message, said again. */
describe('passing messages', () => {
  let g: GameClass;
  beforeEach(async () => {
    const { Game } = await import('../src/game');
    vi.useFakeTimers();
    g = Object.create(Game.prototype) as GameClass;
    Object.assign(g, { toasts: [], toastId: 1, notify: () => {} });
  });
  afterEach(() => vi.useRealTimers());
  const shown = () => g.toasts.map((t) => t.text);

  it('says the same thing once, and starts its time again', () => {
    g.toast('No room for even a mini roundabout.', 'bad', 3_000);
    g.toast('Saved.', 'ok', 5_000);
    vi.advanceTimersByTime(2_000);
    g.toast('No room for even a mini roundabout.', 'bad', 3_000);
    expect(shown()).toEqual(['Saved.', 'No room for even a mini roundabout.']);
    // The first one's time runs out here: the second stays for all of its own.
    vi.advanceTimersByTime(1_500);
    expect(shown()).toContain('No room for even a mini roundabout.');
    vi.advanceTimersByTime(1_600);
    expect(shown()).toEqual([]);
  });

  it('keeps different messages side by side, four at most', () => {
    for (const t of ['a', 'b', 'c', 'd', 'e']) g.toast(t);
    expect(shown()).toEqual(['b', 'c', 'd', 'e']);
  });
});
