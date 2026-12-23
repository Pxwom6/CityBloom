import { describe, expect, it } from 'vitest';
import { tripWords } from '../src/client/tripWords';

/**
 * What the inspector says a clicked car or walker is doing. City Life's playthrough met a man "Walking to the
 * shops" on his way home from them: half of all traffic is on the way back, and only commuters said so.
 */
describe('a trip in words', () => {
  const purposes = [
    'work',
    'shop',
    'freight',
    'export',
    'import',
    'incommute',
    'outcommute',
    'regionshop',
    'visit',
  ];
  it('says when somebody is on the way back, whatever they went for', () => {
    for (const purpose of purposes)
      for (const walker of [false, true])
        for (const by of [null, 'rail', 'sea', 'van'] as const) {
          const [title, there] = tripWords(purpose, { walker, by });
          const [same, back] = tripWords(purpose, { walker, by, back: true });
          expect(same).toBe(title);
          if (!there) continue;
          expect(back, `${purpose}, ${by}`).not.toBe(there);
          expect(back).toMatch(/home|back/i);
        }
  });

  it('knows a walker, a driver and what the goods go on by', () => {
    expect(tripWords('shop', { walker: true, back: true })).toEqual([
      'Pedestrian',
      'Walking home from the shops',
    ]);
    expect(tripWords('shop')).toEqual(['Shopper', 'Off to the shops']);
    expect(tripWords('export', { by: 'sea' })[1]).toContain('seaport');
    expect(tripWords('import', { by: 'rail' })[1]).toContain('off the train');
    expect(tripWords('freight', { by: 'van' })[0]).toBe('Delivery van');
    // (The ferry carries commuters as they are.)
    expect(tripWords('work', { by: 'van' })).toEqual(['Commuter', 'Driving to work']);
    expect(tripWords('something new')).toEqual(['Vehicle', '']);
  });
});
