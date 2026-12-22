import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Redraws, answersPress } from '../src/ui/redraws';

describe('panel redraws', () => {
  beforeEach(() => void vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] }));
  afterEach(() => void vi.useRealTimers());

  it('news 400 ms after a redraw waits the 100 ms that are left, not another 500', () => {
    const draw = vi.fn();
    const r = new Redraws(500, draw);
    r.ask(false);
    expect(draw).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(400);
    r.ask(false);
    vi.advanceTimersByTime(99);
    expect(draw).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(2);
    expect(draw).toHaveBeenCalledTimes(2);
  });

  it('a stream of news redraws every 500 ms and no more', () => {
    const draw = vi.fn();
    const r = new Redraws(500, draw);
    for (let t = 0; t < 5000; t += 20) {
      r.ask(false);
      vi.advanceTimersByTime(20);
    }
    expect(draw.mock.calls.length).toBeGreaterThanOrEqual(10);
    expect(draw.mock.calls.length).toBeLessThanOrEqual(11);
  });

  it('what the player did is drawn at once, and only once', () => {
    const draw = vi.fn();
    const r = new Redraws(500, draw);
    r.ask(false);
    vi.advanceTimersByTime(50);
    r.ask(false);
    r.ask(true);
    expect(draw).toHaveBeenCalledTimes(2);
    vi.advanceTimersByTime(499);
    expect(draw).toHaveBeenCalledTimes(2);
  });

  it('a click, a tap and a key are the player’s; a frame, a message and a held key are not', () => {
    const e = (type: string, more = {}) => ({ type, ...more }) as unknown as Event;
    expect(['click', 'pointerup', 'keydown'].map((t) => answersPress(e(t)))).toEqual([true, true, true]);
    expect(answersPress(undefined)).toBe(false);
    expect(answersPress(e('message'))).toBe(false);
    expect(answersPress(e('pointermove'))).toBe(false);
    expect(answersPress(e('keydown', { repeat: true }))).toBe(false);
  });
});
