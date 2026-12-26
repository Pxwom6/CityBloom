import { describe, expect, it } from 'vitest';
import { PARK, PARK_INFO } from '../../src/data/park';
import { gateRisk, gateNo } from '../../src/tools/parkRisk';

const town = { treasury: 60_000, netMonthly: 900, sandbox: false };
const ask = (o: Partial<typeof town>) => gateRisk({ ...town, ...o }, PARK.cost);

/** A park opens to a town of a thousand: it says so first where its price would leave the town in trouble. */
describe('the gate of a theme park, bought by a small town', () => {
  it('goes up without a word where there is money left for a ride', () => {
    expect(ask({})).toBeNull();
    expect(ask({ treasury: PARK.cost + 12_000 })).toBeNull();
  });

  it('says that nobody comes without a ride, where no ride could follow', () => {
    const least = Math.min(...PARK_INFO.filter((i) => i.what === 'ride').map((i) => i.cost));
    expect(least).toBe(12_000);
    expect(ask({ treasury: 19_637 })).toEqual({
      words: 'That leaves $7,637. Nobody comes to a park without a ride, and the cheapest costs $12,000.',
      bad: false,
    });
    // (A town that earns well has the money for one in a month or two.)
    expect(ask({ treasury: 19_637, netMonthly: 4_200 })).toBeNull();
  });

  it('says how long the money would last a town that loses some every month', () => {
    expect(ask({ treasury: 14_000, netMonthly: -400 })).toEqual({
      words: 'The city loses $400 a month. With $2,000 left, that lasts 5 months.',
      bad: true,
    });
    expect(ask({ treasury: 12_300, netMonthly: -400 })?.words).toBe(
      'The city loses $400 a month. With $300 left, that lasts less than a month.',
    );
    // (Two years off is time enough to mend it: only the ride is spoken of, or nothing.)
    expect(ask({ treasury: 60_000, netMonthly: -400 })).toBeNull();
  });

  it('asks nothing of a sandbox, where money is no matter', () => {
    expect(ask({ treasury: 0, netMonthly: -5_000, sandbox: true })).toBeNull();
  });

  it('is told the price, and not that the spot is wrong, where the money isn’t there', () => {
    expect(gateNo('Not enough money', 8_478)).toEqual({
      yet: true,
      why: 'The gate and a field cost $12,000, and the city has $8,478',
    });
    expect(gateNo('Too steep there', 8_478)).toEqual({ yet: false, why: 'Too steep there' });
  });
});
