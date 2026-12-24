import { h, render, type ComponentType } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Apart } from '../src/ui/Apart';
import { miniPage, type MiniNode } from './miniPage';

describe('parts of the screen', () => {
  let page: MiniNode;
  beforeEach(() => {
    vi.useFakeTimers();
    page = miniPage();
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('stand or fall by themselves: one that can’t be drawn stops none of the others, and comes back', async () => {
    let broken = false;
    let drawn = 0;
    // A top bar, an inspector and a toolbar, each drawn again as the city's news comes in.
    const news = new Set<(n: number) => void>();
    const part = (name: string, fails = false): ComponentType => {
      return function Bar() {
        const [n, setN] = useState(0);
        useEffect(() => {
          news.add(setN);
          return () => void news.delete(setN);
        }, []);
        if (fails) drawn++;
        if (fails && broken) throw new Error('no such building');
        return h('p', null, `${name}${n} `);
      };
    };
    const set = (n: number) => news.forEach((f) => f(n));
    const parts = [part('bar'), part('card', true), part('tools')];
    render(h(Apart, null, null, ...parts.map((c) => h(c, null))), page as never);
    await vi.advanceTimersByTimeAsync(100);
    expect(page.text).toBe('bar0 card0 tools0 ');
    set(1);
    await vi.advanceTimersByTimeAsync(10);
    expect(page.text).toBe('bar1 card1 tools1 ');
    broken = true;
    set(2);
    await vi.advanceTimersByTimeAsync(10);
    expect(page.text).toBe('bar2 tools2 ');
    set(3);
    await vi.advanceTimersByTimeAsync(10);
    expect(page.text, 'the others go on').toBe('bar3 tools3 ');
    // Tried again, less and less often, while it goes on failing.
    drawn = 0;
    await vi.advanceTimersByTimeAsync(20_000);
    expect(drawn).toBeLessThan(6);
    broken = false;
    await vi.advanceTimersByTimeAsync(20_000);
    expect(page.text, 'and it comes back in its place').toBe('bar3 card0 tools3 ');
    set(4);
    await vi.advanceTimersByTimeAsync(10);
    expect(page.text).toBe('bar4 card4 tools4 ');
  });
});
