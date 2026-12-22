import { describe, expect, it } from 'vitest';
import { hasCoast } from '../../src/sim/systems/expeditions';
import { travelHours } from '../../src/sim/systems/raids';
import { ON_FOOT, incomingLine, laneHours, routeShut } from '../../src/ui/sendView';
import { ofKind, rivals, warCity } from './economyHelpers';

/**
 * The war room's map drew a sea lane to every town once the city had a boat, and the Send form offered it,
 * worked out the hours, and refused only after the press; the two gave different hours too (the war polish).
 */
describe('the ways to a neighbour', () => {
  it('go by sea only to a town on the coast, on the map and in the form alike', () => {
    const sim = warCity();
    const inland = rivals(sim).find((n) => n.kind !== 'resort')!;
    const boats = { rail: true, sea: true };
    expect(hasCoast(inland)).toBe(false);
    expect(routeShut('sea', inland, boats)).toBe(`${inland.name} is inland`);
    expect(laneHours(inland, boats, 1)).toMatchObject({ sea: false });
    expect(laneHours(inland, boats, 1).text).not.toContain('sea');
    const resort = { ...inland, kind: 'resort' as const };
    expect(routeShut('sea', resort, boats)).toBeNull();
    expect(laneHours(resort, boats, 1).text).toContain('sea');
    // Without a boat there is no lane to draw, but the form's way is open to whoever gets one.
    expect(laneHours(resort, { rail: true, sea: false }, 1).sea).toBe(false);
    expect(routeShut('rail', resort, { rail: false })).toBe('no rail link');
    expect(routeShut('highway', inland, { rail: false })).toBeNull();
    expect(routeShut('air', inland, { rail: false })).toBeNull();
  });

  it('take the same hours in both, the city’s Supply lines counted', () => {
    const sim = warCity();
    const n = ofKind(sim, rivals(sim)[0]!.kind);
    for (const travel of [1, 0.75]) {
      const { text } = laneHours(n, { rail: true, sea: false }, travel);
      expect(text).toContain(`rail ${travelHours('rail', n.side, [{ kind: 'tank' }], travel)} h`);
    }
    expect(ON_FOOT).toBe('40%');
  });
});

describe('a raid on its way, above the map', () => {
  const raid = { from: 'Elmcombe', units: 6, target: 'military' };
  const unit = (id: number, away?: number) => ({
    id,
    kind: 'tank' as const,
    base: 1,
    hp: 1,
    ...(away ? { away } : {}),
  });

  it('says who, how many, what for, and what will meet them', () => {
    expect(incomingLine(raid, { units: [unit(1), unit(2), unit(3, 9)] }, { manned: 3, all: 3 })).toBe(
      'Elmcombe is sending 6 units against military buildings. 2 units at home and 3 manned defences will meet them.',
    );
  });

  it('counts out the defences with nobody in them', () => {
    expect(incomingLine({ ...raid, units: 1 }, { units: [] }, { manned: 1, all: 3 })).toBe(
      'Elmcombe is sending 1 unit against military buildings. No units at home and 1 manned defence (2 stand empty) will meet it.',
    );
    expect(incomingLine(raid, null, { manned: 0, all: 0 })).toMatch(
      /No units at home and no defences will meet them\.$/,
    );
  });
});
