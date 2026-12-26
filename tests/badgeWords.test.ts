import { describe, expect, it } from 'vitest';
import { badgeWords } from '../src/client/badgeWords';
import { iconFor, ICONS } from '../src/render/icons';

/**
 * What the badge over a building means, on its card (December 2026): every home of a first town wore a little skull, a
 * tap on one opened a card that said "Occupied", and what was wrong stood below the fold as "Polluted tap water −10%".
 */
describe('the badge over a building', () => {
  it('is said on its card: what is wrong, and what would help', () => {
    expect(badgeWords(64)).toMatch(/tap water is dirty/i);
    expect(badgeWords(2)).toMatch(/no power/i);
    expect(badgeWords(0)).toBeNull();
    // The one that shows, where there are several.
    expect(badgeWords(64 | 2)).toBe(badgeWords(2));
    // People ill where the tap water is dirty: that is what makes them so, and a clinic wouldn't clean it.
    expect(badgeWords(256)).toMatch(/clinic/);
    expect(badgeWords(256 | 64)).toMatch(/dirty tap water.*pump/i);
  });

  it('every badge there is has its words, or a line of the card’s own', () => {
    const seen = new Set<string>();
    for (let bit = 1; bit <= 1024; bit *= 2) {
      const badge = ICONS[iconFor(bit)]!;
      seen.add(badge);
      const words = badgeWords(bit);
      // (Fire, a flood and a lost road have had lines of theirs from the start.)
      if (['fire', 'flood', 'road'].includes(badge)) expect(words, badge).toBeNull();
      else {
        expect(words, badge).toBeTruthy();
        expect(words!.length, words!).toBeLessThanOrEqual(100);
      }
    }
    // (A spanner is for the city's own buildings.)
    expect(ICONS.filter((i) => !seen.has(i))).toEqual(['repair']);
  });
});
