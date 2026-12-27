import { describe, expect, it } from 'vitest';
import type { Advice } from '../src/sim/systems/advisors';
import { adviceOrder } from '../src/ui/adviceOrder';

/** On a phone the first two advisors fill the screen: they had "All good" to say, and what needed doing was below. */
describe('the advisors', () => {
  const IDS = ['finance', 'utilities', 'safety', 'health'] as const;
  const say = (advisor: Advice['advisor'], severity: Advice['severity']) => ({ advisor, severity });

  it('stand in the order of what needs doing, and the good news last', () => {
    const advice = [say('finance', 0), say('utilities', 3), say('safety', 0), say('health', 2)];
    expect(adviceOrder([], IDS, advice)).toEqual(['utilities', 'health', 'finance', 'safety']);
    // Each by the worst they have to say.
    expect(adviceOrder([], IDS, [...advice, say('safety', 3)])[1]).toBe('safety');
    // Nobody with nothing to say.
    expect(adviceOrder([], IDS, [say('safety', 1)])).toEqual(['safety']);
  });

  it('keep their places while the list is open: a newcomer comes in below', () => {
    const open = adviceOrder([], IDS, [say('finance', 0), say('health', 1)]);
    expect(open).toEqual(['health', 'finance']);
    expect(adviceOrder(open, IDS, [say('finance', 3), say('health', 0), say('utilities', 3)])).toEqual([
      'health',
      'finance',
      'utilities',
    ]);
  });

  it('have the one the list was opened for on top, if there is something to say', () => {
    const advice = [say('finance', 1), say('utilities', 1), say('safety', 2), say('health', 2)];
    expect(adviceOrder([], IDS, advice)).toEqual(['safety', 'health', 'finance', 'utilities']);
    expect(adviceOrder([], IDS, advice, 'utilities')).toEqual(['utilities', 'safety', 'health', 'finance']);
    expect(adviceOrder([], IDS, [say('safety', 1)], 'utilities')).toEqual(['safety']);
  });
});
