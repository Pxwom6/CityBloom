import { describe, expect, it } from 'vitest';
import { sideName } from '../src/client/sideNames';
import { newSim } from './helpers';

/** A renamed city's battles (City Life's last round): their records keep the founding name, and nobody reads it. */
describe('the sides of a battle', () => {
  it('go by the names their cities have now', () => {
    const own = { was: 'Stonehaven', now: 'Port Stone' };
    expect(sideName('Stonehaven', own)).toBe('Port Stone');
    expect(sideName('Ravenmoor', own)).toBe('Ravenmoor');
    expect(sideName('Stonehaven', { was: 'Stonehaven', now: 'Stonehaven' })).toBe('Stonehaven');
    // With friends: each by its place in the region, whatever it was founded as (two may share a name).
    const cities = [
      { slot: 1, name: 'Port Stone' },
      { slot: 2, name: 'Mateville' },
    ];
    expect(sideName('Stonehaven', own, 1, cities)).toBe('Port Stone');
    expect(sideName('Stonehaven', own, 2, cities)).toBe('Mateville');
    // One that has left the region since is what the record says.
    expect(sideName('Oldtown', own, 3, cities)).toBe('Oldtown');
    expect(sideName('Stonehaven', null)).toBe('Stonehaven');
  });

  it('are still recorded by the name each was founded with, which is part of what every page comes to', () => {
    const sim = newSim({ cityName: 'Stonehaven' });
    expect(sim.dispatch({ type: 'renameCity', name: 'Port Stone' }).ok).toBe(true);
    expect(sim.state.cityName).toBe('Port Stone');
    expect(sim.state.options.cityName).toBe('Stonehaven');
  });
});
