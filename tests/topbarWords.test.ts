import { describe, expect, it } from 'vitest';
import { formatMoneyShort } from '../src/ui/hooks';
import { demandWords } from '../src/ui/Rci';

describe('money in the top bar of a phone', () => {
  it('is in full below ten million, and to three figures above', () => {
    expect([0, 885_695, 9_999_999].map((v) => formatMoneyShort(v))).toEqual(['$0', '$885,695', '$9,999,999']);
    expect([10_000_000, 21_815_643, 152_400_000].map((v) => formatMoneyShort(v))).toEqual([
      '$10.0M',
      '$21.8M',
      '$152M',
    ]);
    expect([999_499_999, 999_999_999, 12_345_678_901].map((v) => formatMoneyShort(v))).toEqual([
      '$999M',
      '$1.00B',
      '$12.3B',
    ]);
  });

  it('keeps its minus, and takes another start for a month\u2019s income', () => {
    expect(formatMoneyShort(-60_000)).toBe('\u2212$60,000');
    expect(formatMoneyShort(-12_600_000)).toBe('\u2212$12.6M');
    expect(formatMoneyShort(1_254_732, 1_000_000)).toBe('$1.25M');
    expect(formatMoneyShort(9_996_000, 1_000_000)).toBe('$10.0M');
  });
});

describe('the demand bars for a screen reader', () => {
  it('says each figure with its sign', () => {
    expect(demandWords({ R: 0.82, C: -0.19, I: 0 })).toBe('Demand: homes +82, shops \u221219, industry 0');
  });
});
