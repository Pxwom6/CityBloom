import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { challengeFor, challengeOptions } from '../src/data/challenges';
import { SERVICES } from '../src/data/civic';
import { challengeWeek, weekStart } from '../relay/week';
import { CHALLENGE_TOWN, replayRun, type ChallengeRun } from '../src/sim/runReplay';
import { Sim } from '../src/sim/sim';
import { callAmbulance, emergencyChance, type Incident } from '../src/sim/systems/incidents';
import { despawnVehicle } from '../src/sim/systems/vehicles';
import { BState } from '../src/sim/world/buildings';
import { ZONE_R } from '../src/data/zones';
import { buildTown, newSim, serveTown } from './helpers';

/**
 * The game's rules may change while a weekly challenge is on. Its board holds runs recorded under the
 * rules it began with, and every page replays the runs it shows: one that comes to another town is
 * dropped. So a challenge keeps the rules it was set with (here, the ambulances' calls of December 2026).
 *
 * The runs in `fixtures/challenge` were recorded by the balance mayor on the live build of 22 December
 * 2026 (main at e8012af), before that change, as the worker records a player's.
 */
const live = (week: number) =>
  JSON.parse(readFileSync(`tests/fixtures/challenge/live-week${week}.json`, 'utf8')) as ChallengeRun;
const rules = SERVICES as { emergencyChallengeWeek: number };
const from = rules.emergencyChallengeWeek;

describe('a weekly challenge keeps the rules it was set with', () => {
  afterEach(() => void (rules.emergencyChallengeWeek = from));

  it('runs recorded before the ambulances changed still replay to the same town and score', () => {
    for (const week of [50, 52]) {
      const r = replayRun(live(week));
      expect(r.ok, `week ${week}: ${r.why}`).toBe(true);
    }
  });

  it('(and would not without it: the runs do have calls that the new rules change)', () => {
    rules.emergencyChallengeWeek = 0;
    for (const week of [50, 52]) expect(replayRun(live(week)).ok, `week ${week}`).toBe(false);
  });

  it('the first challenge by the new rules is the one of Monday 11 January 2027', () => {
    expect(challengeWeek(Date.UTC(2026, 11, 22))).toBe(50);
    expect(new Date(weekStart(from)).toISOString()).toBe('2027-01-10T13:30:00.000Z');
    const smoky = (week: number) => {
      const sim = Sim.create(challengeOptions(challengeFor(week), CHALLENGE_TOWN));
      sim.state.airPollution.fill(0.5);
      const home = { x: 1000, z: 1000, pop: 10, sick: 0, water: 1, polluted: 0, garbage: 0 };
      return emergencyChance(sim, home as never);
    };
    expect(smoky(from - 1)).toBeCloseTo(10 * (SERVICES.emergencyRate + 0.15 * 0.015 * 0.5), 6);
    expect(smoky(from)).toBeCloseTo(10 * (SERVICES.emergencyRate + SERVICES.emergencyPollutedMax), 6);
  });

  it('a town played on after its challenge has ended is like any other', () => {
    const sim = newSim({ disasters: false });
    buildTown(sim);
    serveTown(sim);
    sim.advance(3 * 1440);
    const home = [...sim.state.buildings.values()].find(
      (b) => b.zone === ZONE_R && b.state === BState.Active && b.pop > 0,
    )!;
    /** Is an ambulance sent to a call it can't reach in time? */
    const sent = () => {
      const inc: Incident = {
        id: sim.state.nextId++,
        kind: 'emergency',
        building: home.id,
        deadline: sim.state.tick + 2,
        responder: 0,
      };
      callAmbulance(sim, inc);
      const v = sim.state.vehicles.get(inc.responder);
      // (Home again for the next question: the town may have only the one.)
      if (v) despawnVehicle(sim, v);
      return !!v;
    };
    expect(sent()).toBe(false);
    sim.state.options.challenge = challengeFor(from - 1);
    sim.state.scenario = { id: '', start: 0, status: 'playing', stars: 0, end: -1, reason: '', held: [] };
    expect(sent()).toBe(true);
    sim.state.scenario.end = sim.state.tick;
    expect(sent(), 'the tick it ends is still the run’s').toBe(true);
    sim.state.scenario.end = sim.state.tick - 1;
    expect(sent()).toBe(false);
  });
});
