import { describe, expect, it } from 'vitest';
import { unanswered } from '../src/client/unanswered';
import { SERVICES_WANTED } from '../src/data/civic';
import { advise } from '../src/sim/systems/advisors';
import { ZONE_R } from '../src/data/zones';
import { BState } from '../src/sim/world/buildings';
import { TICKS_PER_MONTH } from '../src/sim/time';
import { buildTown, newSim } from './helpers';

type World = Parameters<typeof unanswered>[1];
const town = (population: number, ...defs: string[]): World =>
  ({ civics: new Map(defs.map((def, id) => [id, { id, def }])), stats: { population } }) as unknown as World;

/** The first hour, played: red words about police and a clinic in a village that couldn't pay for either. */
describe('a crime or a patient nobody came to', () => {
  it('is no fault of a town with no station: it is told what is missing, and not in red', () => {
    const crime = unanswered('crime', town(400, 'wind', 'firestation'));
    expect(crime).toMatchObject({ tone: 'info', toast: true });
    expect(crime.text).toMatch(/no police here yet/);
    const ill = unanswered('death', town(400, 'police'));
    expect(ill).toMatchObject({ tone: 'info', toast: true });
    expect(ill.text).toMatch(/no clinic here yet/);
  });

  it('is only a line in the list while the town is too small to pay for one', () => {
    for (const kind of ['crime', 'death'] as const) {
      expect(unanswered(kind, town(SERVICES_WANTED - 1)).toast).toBe(false);
      expect(unanswered(kind, town(SERVICES_WANTED)).toast).toBe(true);
    }
  });

  it('is a fault to mend where there is one, however small the town', () => {
    expect(unanswered('crime', town(90, 'police'))).toEqual({
      text: 'A crime went unanswered. Police coverage is thin.',
      tone: 'bad',
      toast: true,
    });
    for (const def of ['clinic', 'hospital'])
      expect(unanswered('death', town(90, def))).toEqual({
        text: 'An ambulance could not reach a patient in time.',
        tone: 'bad',
        toast: true,
      });
  });
});

describe('the health advisor', () => {
  it('calls two in bed in a village without a clinic worth a look, and in a town urgent', () => {
    const sim = newSim();
    buildTown(sim);
    sim.advance(TICKS_PER_MONTH);
    const homes = [...sim.state.buildings.values()].filter(
      (b) => b.zone === ZONE_R && b.state === BState.Active && b.pop > 0,
    );
    for (const b of homes) Object.assign(b, { sick: b.pop / 10, treated: 0 });
    const urgency = (population: number) => {
      sim.state.totals.population = population;
      for (const b of homes) b.sick = population / 10 / homes.length;
      return advise(sim).find((a) => / without care$/.test(a.title))!.severity;
    };
    expect(urgency(SERVICES_WANTED - 10)).toBe(1);
    expect(urgency(SERVICES_WANTED + 10)).toBe(3);
  });
});
