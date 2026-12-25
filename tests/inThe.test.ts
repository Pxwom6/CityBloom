import { describe, expect, it } from 'vitest';
import { CIVIC } from '../src/data/civic';
import { inThe } from '../src/street/inThe';

/** Where a friend is, as their name over a door says it. */
describe('“Sam is …”', () => {
  it('in a place with a name of its own, a plain one, and one nobody knows', () => {
    expect(inThe('Chocolate works')).toBe('in the chocolate works');
    expect(inThe('Archway office')).toBe('in the archway office');
    expect(inThe('The hot tub')).toBe('in the hot tub');
    expect(inThe('City’s umbrella')).toBe('in the city’s umbrella');
    expect(inThe('Military HQ')).toBe('in the Military HQ');
    expect(inThe('Your landmark (2×2)')).toBe('in the landmark');
    expect(inThe('Somewhere')).toBe('indoors');
  });

  it('every building of the city’s own reads like one', () => {
    const zoned = ['Pile of teacups', 'Doctor’s bag', 'Three bears’ terrace', 'Little-bus bay', 'Moon base'];
    for (const name of [...zoned, ...[...CIVIC.values()].map((c) => c.name)]) {
      const words = inThe(name);
      expect(words, name).toMatch(/^in (the|a|an) \S/);
      expect(words, name).not.toMatch(/\b(the|a|an) (the|a|an)\b/i);
    }
  });
});
