import { h, render, type ComponentType } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Apart } from '../src/ui/Apart';

/** Enough of a page for the interface to be drawn into: elements, text, and their order. */
class FakeNode {
  parentNode: FakeNode | null = null;
  childNodes: FakeNode[] = [];
  attributes: { name: string; value: string }[] = [];
  data = '';
  constructor(
    readonly nodeType: number,
    readonly localName: string,
  ) {}
  get firstChild() {
    return this.childNodes[0] ?? null;
  }
  get nextSibling(): FakeNode | null {
    const all = this.parentNode?.childNodes ?? [];
    return all[all.indexOf(this) + 1] ?? null;
  }
  insertBefore(n: FakeNode, before: FakeNode | null) {
    n.parentNode?.removeChild(n);
    const at = before ? this.childNodes.indexOf(before) : this.childNodes.length;
    this.childNodes.splice(at, 0, n);
    n.parentNode = this;
    return n;
  }
  removeChild(n: FakeNode) {
    this.childNodes = this.childNodes.filter((c) => c !== n);
    n.parentNode = null;
  }
  get text(): string {
    return this.nodeType === 3 ? this.data : this.childNodes.map((c) => c.text).join('');
  }
}
const element = (name: string) => new FakeNode(1, name);

describe('parts of the screen', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('document', {
      createElement: element,
      createElementNS: (_: string, name: string) => element(name),
      createTextNode: (data: string) => Object.assign(new FakeNode(3, ''), { data }),
    });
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
    const page = element('div');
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
