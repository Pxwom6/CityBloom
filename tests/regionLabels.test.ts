import { describe, expect, it } from 'vitest';
import { keptInside, neighbourLabel } from '../src/client/regionView';
import type { PlayerNeighbour } from '../src/sim/systems/region';

/** The neighbours' labels at the map's edge (multiplayer review, minor). */
describe('a neighbour’s label', () => {
  it('names a player’s city by its mayor, and a small town by its real size', () => {
    const player = { mayor: 'Sam' } as PlayerNeighbour;
    expect(neighbourLabel('↑', { name: 'Samford', kind: 'industrial', population: 240, player })).toBe(
      '↑ Samford · Sam’s city · 240',
    );
    expect(neighbourLabel('↓', { name: 'Millbrook', kind: 'industrial', population: 4230 })).toMatch(
      /^↓ Millbrook · .+ · 4\.2k$/,
    );
    expect(neighbourLabel('←', { name: 'Oakvale', kind: 'suburb', population: 38_400 })).toMatch(/ · 38k$/);
  });
});

describe('a neighbour’s label by the screen’s edge', () => {
  it('is moved in until all of it can be read, and stays where it is otherwise', () => {
    // (A label 200 wide on a phone's 844: its middle at the very edge, half of it was off the screen.)
    expect(keptInside(12, 200, 844)).toBe(106);
    expect(keptInside(840, 200, 844)).toBe(738);
    expect(keptInside(400, 200, 844)).toBe(400);
    // Wider than the screen: in the middle.
    expect(keptInside(0, 900, 844)).toBe(422);
  });
});
