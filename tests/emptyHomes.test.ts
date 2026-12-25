import { describe, expect, it } from 'vitest';
import { whyEmpty } from '../src/client/whyEmpty';
import { GROWTH } from '../src/data/balance';
import { challengeFor, LANDS_WEEK } from '../src/data/challenges';
import { Sim } from '../src/sim/sim';
import { lifeForbids } from '../src/sim/systems/scenario';
import { TICKS_PER_HOUR, TICKS_PER_MONTH } from '../src/sim/time';
import { BState, type Building } from '../src/sim/world/buildings';
import { buildTown, newSim, serveTown } from './helpers';

/**
 * What the inspector says will come of an empty building must be what comes: people back within the hours
 * it gives, or the ruin. (A home joined up again with 16 hours left was promised people within 24, and a
 * home that had stood dark for days was promised them for good: all of them fell down.)
 */
function town(): { sim: Sim; civics: number[] } {
  const sim = newSim({ disasters: false });
  buildTown(sim);
  const { civics } = serveTown(sim);
  sim.advance(TICKS_PER_MONTH * 2);
  return { sim, civics };
}

const abandoned = (sim: Sim): Building[] =>
  [...sim.state.buildings.values()].filter((b) => b.state === BState.Abandoned && b.zone === 1);

const says = (sim: Sim, id: number) => whyEmpty(sim.buildingDetails(id)!, sim.stats().utilities);

/** What became of each: lived in again, or in ruins (or cleared). */
function later(sim: Sim, ids: number[], hours: number): { back: number; ruin: number } {
  const seen = new Map<number, 'back' | 'ruin'>();
  for (let h = 0; h < hours; h++) {
    sim.advance(TICKS_PER_HOUR);
    for (const id of ids) {
      const b = sim.state.buildings.get(id);
      if (seen.has(id) || b?.state === BState.Abandoned) continue;
      seen.set(id, b?.state === BState.Active ? 'back' : 'ruin');
    }
  }
  const n = (what: string) => [...seen.values()].filter((v) => v === what).length;
  return { back: n('back'), ruin: n('ruin') };
}

/** The road to the highway taken up. */
function cutLink(sim: Sim): void {
  const c = sim.state.highway.connect;
  const link = [...sim.state.net.segments.values()].find(
    (s) => s.type === 'avenue' && (s.a === c || s.b === c),
  )!;
  expect(sim.dispatch({ type: 'bulldoze', target: { kind: 'segment', id: link.id } }).ok).toBe(true);
}

/** The road to the highway gone for `hours`, and back (undone) for two more. */
function cutOff(hours: number): { sim: Sim; empty: number[] } {
  const { sim } = town();
  cutLink(sim);
  sim.advance(hours * TICKS_PER_HOUR);
  expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
  sim.advance(2 * TICKS_PER_HOUR);
  return { sim, empty: abandoned(sim).map((b) => b.id) };
}

/** The coal plant gone for `hours`, and back (undone) for two more. */
function inTheDark(hours: number, sim: Sim, civics: number[]): number[] {
  const plant = civics.find((id) => sim.state.civics.get(id)?.def === 'coal')!;
  expect(sim.dispatch({ type: 'bulldoze', target: { kind: 'civic', id: plant } }).ok).toBe(true);
  sim.advance(hours * TICKS_PER_HOUR);
  expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
  sim.advance(2 * TICKS_PER_HOUR);
  // (Dark ones only: a home may have emptied for reasons of its own.)
  return abandoned(sim)
    .filter((b) => b.power < 0.5)
    .map((b) => b.id);
}

const PEOPLE = /^Things are better here now: people should move back within about \d+ hours\.$/;
const TOO_LATE =
  /^Things are better here now, but it has stood empty too long for anyone to move back\. It falls into ruin in about .+, and something new can grow here\.$/;

describe('an empty building is promised only what comes', () => {
  it('joined up again in time, people are back within the hours it gives', () => {
    const { sim, empty } = cutOff(70);
    const promised = empty.filter((id) => says(sim, id).better?.match(PEOPLE));
    expect(promised.length).toBeGreaterThan(50);
    const within = Math.max(...promised.map((id) => sim.buildingDetails(id)!.empty!.back!));
    expect(within).toBeLessThan(GROWTH.reoccupyHours);
    expect(later(sim, promised, within)).toEqual({ back: promised.length, ruin: 0 });
  });

  it('joined up again too late, it is told so, and falls into ruin', () => {
    const { sim, empty } = cutOff(100);
    const late = empty.filter((id) => says(sim, id).better?.match(TOO_LATE));
    expect(late.length).toBeGreaterThan(50);
    expect(empty.filter((id) => says(sim, id).better?.match(PEOPLE))).toEqual([]);
    expect(later(sim, late, GROWTH.reoccupyHours)).toEqual({ back: 0, ruin: late.length });
  });

  it('the lights back within two days bring people home, and later than that do not', () => {
    // (Nobody moves back to a street without a school, a doctor or a shop, dark or light: those are told what
    // they lack, and are promised nothing.)
    const soon = town();
    const lit = inTheDark(80, soon.sim, soon.civics);
    for (const id of lit) {
      const { better, open } = says(soon.sim, id);
      if (better) expect(better).toMatch(PEOPLE);
      else expect(open).not.toEqual([]);
    }
    // (Only just good enough, a home may slip under it again before the hours are up.)
    const good = lit.filter(
      (id) => soon.sim.buildingDetails(id)!.happiness > GROWTH.reoccupyHappiness + 0.02,
    );
    expect(good.length).toBeGreaterThan(20);
    for (const id of good) expect(says(soon.sim, id).better).toMatch(PEOPLE);
    expect(later(soon.sim, good, GROWTH.reoccupyHours).back).toBe(good.length);

    const late = town();
    const dark = inTheDark(100, late.sim, late.civics);
    const lost = dark.filter((id) => says(late.sim, id).better?.match(TOO_LATE));
    expect(lost.length).toBeGreaterThan(20);
    // (One that held out longer may have stood empty for less than the two days when the lights came back.)
    for (const id of dark.filter((x) => says(late.sim, x).better?.match(PEOPLE))) {
      const b = late.sim.state.buildings.get(id)!;
      expect(b.distress - b.good).toBeLessThan(GROWTH.abandonAt + GROWTH.darkHours);
    }
    expect(later(late.sim, lost, GROWTH.abandonedDecayHours)).toEqual({ back: 0, ruin: lost.length });
  });

  it('in a challenge from before the lights brought anyone back, nobody is promised', () => {
    const { sim, civics } = town();
    const def = challengeFor(LANDS_WEEK - 5);
    sim.state.options = { ...sim.state.options, challenge: def };
    sim.state.scenario = {
      id: def.id,
      start: sim.state.tick,
      status: 'playing',
      stars: 0,
      end: -1,
      reason: '',
      held: def.goals.map(() => 0),
    };
    expect(lifeForbids(sim)).not.toBeNull();
    const dark = inTheDark(60, sim, civics);
    const late = dark.filter((id) => says(sim, id).better?.match(TOO_LATE));
    expect(late.length).toBeGreaterThan(20);
    // (But for one so well placed that people come back to it in the dark, as they did then.)
    for (const id of dark.filter((x) => says(sim, x).better?.match(PEOPLE)))
      expect(sim.buildingDetails(id)!.factors.map((f) => f.label)).toContain('No power');
    expect(later(sim, late, GROWTH.abandonedDecayHours).back).toBe(0);
  });
});

describe('the hours a home is given are the hours it has', () => {
  const lived = (sim: Sim) =>
    [...sim.state.buildings.values()].filter((b) => b.state === BState.Active && b.zone === 1 && b.pop > 0);

  it('cut off from the highway it empties in half the time, and is told so', () => {
    const { sim } = town();
    cutLink(sim);
    sim.advance(TICKS_PER_HOUR);
    const homes = lived(sim).filter((b) => b.distress === 2);
    expect(homes.length).toBeGreaterThan(20);
    for (const b of homes) expect(sim.buildingDetails(b.id)!.leaving).toBe(23);
    sim.advance(22 * TICKS_PER_HOUR);
    expect(homes.every((b) => b.state === BState.Active)).toBe(true);
    sim.advance(TICKS_PER_HOUR);
    expect(homes.every((b) => b.state === BState.Abandoned)).toBe(true);
  });

  it('with the lights back on nobody is leaving, though it takes a while to forget', () => {
    const { sim, civics } = town();
    const plant = civics.find((id) => sim.state.civics.get(id)?.def === 'coal')!;
    expect(sim.dispatch({ type: 'bulldoze', target: { kind: 'civic', id: plant } }).ok).toBe(true);
    sim.advance(20 * TICKS_PER_HOUR);
    const dark = lived(sim).filter((b) => b.distress >= 15 && b.power < 0.5);
    expect(dark.length).toBeGreaterThan(20);
    for (const b of dark) expect(sim.buildingDetails(b.id)!.leaving).toBe(GROWTH.abandonAt - b.distress);
    expect(sim.dispatch({ type: 'undo' }).ok).toBe(true);
    sim.advance(3 * TICKS_PER_HOUR);
    const well = dark.filter((b) => b.happiness >= GROWTH.distressHappiness && b.power >= 0.5);
    expect(well.length).toBeGreaterThan(20);
    for (const b of well) {
      expect(b.distress).toBeGreaterThan(0);
      expect(sim.buildingDetails(b.id)!.leaving).toBeNull();
    }
  });
});
