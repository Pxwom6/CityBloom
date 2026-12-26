import { describe, expect, it } from 'vitest';
import { decodeSave, encodeSave } from '../src/sim/saveBytes';
import { Sim } from '../src/sim/sim';
import { partHashes } from '../src/sim/sync';
import { TICKS_PER_MONTH } from '../src/sim/time';

/**
 * "Step inside", the new-city switch: a city founded with it off is seen from above only. It is kept with the city,
 * like its other choices, and changes nothing about how the city plays.
 */
describe('a city nobody goes down into', () => {
  it('says so in its options; every other city’s options are as they were before the switch', () => {
    expect(Sim.create({ seed: 'w', walk: false }).state.options.walk).toBe(false);
    for (const opts of [{}, { walk: true }, { walk: undefined }])
      expect('walk' in Sim.create({ seed: 'w', ...opts }).state.options).toBe(false);
  });

  it('is still one after saving and loading, and a city saved before the switch lets everybody down', () => {
    const again = (sim: Sim) => Sim.fromSave(decodeSave(encodeSave(sim.save()))).state.options;
    expect(again(Sim.create({ seed: 'w', walk: false })).walk).toBe(false);
    expect('walk' in again(Sim.create({ seed: 'w' }))).toBe(false);
  });

  it('plays to the same city, whichever way the switch stands', () => {
    const [on, off] = [{}, { walk: false }].map((o) => {
      const sim = Sim.create({ seed: 'w', ...o });
      sim.advance(TICKS_PER_MONTH);
      expect(sim.tick).toBeGreaterThan(0);
      const { options, ...rest } = partHashes(sim);
      return { options, rest };
    });
    expect(off!.rest).toEqual(on!.rest);
    expect(off!.options).not.toBe(on!.options);
  });
});
