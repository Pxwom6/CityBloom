import { h, render } from 'preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TimeChart } from '../src/ui/charts';
import { miniPage, type MiniNode } from './miniPage';

/** What the panels say and do, drawn without a browser. */
let page: MiniNode;
beforeEach(() => {
  vi.useFakeTimers();
  page = miniPage();
  vi.stubGlobal('requestAnimationFrame', () => 0);
  vi.stubGlobal('cancelAnimationFrame', () => undefined);
});
afterEach(() => {
  render(null, page as never);
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
const all = (n: MiniNode, is: (n: MiniNode) => boolean): MiniNode[] => [
  ...(is(n) ? [n] : []),
  ...n.childNodes.flatMap((c) => all(c, is)),
];

describe('City history’s charts', () => {
  const chart = (months: number) =>
    h(TimeChart, {
      title: 'Traffic',
      series: [{ name: 'Traffic', cls: 'chart-line', values: Array.from({ length: months }, (_, i) => i) }],
      months: Array.from({ length: months }, (_, i) => i + 0.5),
      step: 1,
      from: 0,
      to: months,
      markers: [],
      fmt: (v) => `${v.toFixed(1)} min`,
      axis: 'minutes',
      monthLabel: (m) => `month ${Math.floor(m)}`,
    });

  it('go on with fewer points under a mouse that rests at their end', async () => {
    render(chart(26), page as never);
    const plot = all(page, (n) => n.localName === 'rect').at(-1)!;
    Object.assign(plot, { getBoundingClientRect: () => ({ left: 0, width: 260 }) });
    plot.fire('MouseMove', { currentTarget: plot, clientX: 260 });
    await vi.advanceTimersByTimeAsync(50);
    expect(page.text).toContain('month 25 25.0 min');
    // A year of months gone from the range, or an old city's points folded two into one.
    render(chart(13), page as never);
    expect(page.text).toContain('month 12 12.0 min');
  });
});
