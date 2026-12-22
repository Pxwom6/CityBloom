import { describe, expect, it } from 'vitest';
import { axisMargin, axisTicks, type AxisKind } from '../src/ui/chartAxis';

/** Every tick says something different, briefly, and the ticks cover the range at equal steps. */
function check(min: number, max: number, kind: AxisKind): string[] {
  const { ticks, labels } = axisTicks(min, max, kind);
  const what = `${kind} ${min} to ${max}: ${labels.join(' ')}`;
  expect(new Set(labels).size, what).toBe(labels.length);
  for (const l of labels)
    expect(l.replace('−', '').length, what).toBeLessThanOrEqual(kind === 'minutes' ? 8 : 7);
  expect(ticks[0]!, what).toBeLessThanOrEqual(min);
  expect(ticks[ticks.length - 1]!, what).toBeGreaterThanOrEqual(max);
  expect(ticks.length, what).toBeGreaterThanOrEqual(2);
  expect(ticks.length, what).toBeLessThanOrEqual(6);
  const step = ticks[1]! - ticks[0]!;
  for (let i = 1; i < ticks.length; i++) expect(ticks[i]! - ticks[i - 1]!, what).toBeCloseTo(step, 5);
  return labels;
}

describe('chart axes', () => {
  it('a city with no crime reads 0% and 1%, not 0%, 1%, 1%', () => {
    expect(check(0, 0, 'percent')).toEqual(['0%', '1%']);
    expect(check(0, 1.4, 'percent')).toEqual(['0%', '1%', '2%']);
    expect(check(0, 100, 'percent')).toEqual(['0%', '50%', '100%']);
  });

  it('a big treasury’s equal steps look equal, with the $ and within seven characters', () => {
    expect(check(994.4e6, 995.1e6, 'money')).toEqual(['$994.0M', '$994.5M', '$995.0M', '$995.5M']);
    expect(check(0, 1e9, 'money')).toEqual(['$0', '$0.5B', '$1.0B']);
    expect(check(999.2e6, 1000.3e6, 'money').every((l) => l.startsWith('$'))).toBe(true);
    expect(check(-1.2e6, 0.4e6, 'money')).toContain('−$1M');
  });

  it('holds for any range a city can make', () => {
    for (const kind of ['money', 'count', 'percent', 'minutes'] as const)
      for (const base of [0, 3, 990, 12_345, 994_400_000, 1_234_567_890])
        for (const span of [0, 0.4, 1, 2, 7, 60, 999, 40_000, 700_000, 5_500_000]) {
          const top = kind === 'money' ? Infinity : kind === 'count' ? 1_000_000 : 1000;
          if (base + span < top) check(base, base + span, kind);
        }
  });

  it('never runs away to a silly scale when no short label will do', () => {
    const { ticks } = axisTicks(0, 250_000, 'minutes');
    expect(ticks[ticks.length - 1]!).toBeLessThanOrEqual(500_000);
  });

  it('makes room for the longest label', () => {
    expect(axisMargin(['$0', '$50k'])).toBe(44);
    expect(axisMargin(['$994.5M'])).toBeGreaterThan(48);
  });
});
