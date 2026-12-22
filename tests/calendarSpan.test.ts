import { describe, expect, it } from 'vitest';
import { calendarSpan } from '../src/sim/time';

/**
 * How long something takes, in the words of the date on screen: a day and night moves it on a month,
 * so "72 days" of landfill was six years, and read "72 days" (the first hour, December 2026). The war
 * room's rule: hours under a day, months above.
 */
describe('calendarSpan', () => {
  it('counts hours under a day', () => {
    expect(calendarSpan(0)).toBe('1 hour');
    expect(calendarSpan(1)).toBe('1 hour');
    expect(calendarSpan(7.4)).toBe('7 hours');
    expect(calendarSpan(23)).toBe('23 hours');
  });

  it('counts months from a day, and years from two of them', () => {
    expect(calendarSpan(23.8)).toBe('a month');
    expect(calendarSpan(24)).toBe('a month');
    expect(calendarSpan(48)).toBe('2 months');
    expect(calendarSpan(23 * 24)).toBe('23 months');
    expect(calendarSpan(24 * 24)).toBe('2 years');
    expect(calendarSpan(72 * 24)).toBe('6 years');
    expect(calendarSpan(12_000 * 24)).toBe('1,000 years');
  });
});
