import { beforeAll, describe, expect, it } from 'vitest';
import { decodeSave, encodeSave } from '../src/client/saves';
import { HIGH, HIGH_STEPS, highShare } from '../src/data/highStreet';
import { ZONE_R } from '../src/data/zones';
import { Sim } from '../src/sim/sim';
import { MatchRound } from '../src/sim/systems/commute';
import { highCustomers, highMood, highValue, highVisitors } from '../src/sim/systems/highGains';
import { highPieces } from '../src/sim/systems/highWays';
import { updateLandValue } from '../src/sim/systems/landValue';
import { specialisationsHour } from '../src/sim/systems/specialisations';
import { BState, type Building } from '../src/sim/world/buildings';
import { avenue, highTown, pieceAt } from './highTown';

/** What a town has of its High Street (docs/plans/high-street.md): a little, more with every step, and only while it stands. */

let file: Uint8Array;
beforeAll(() => {
  file = encodeSave(highTown().save());
}, 120_000);
function town(steps: number): Sim {
  const sim = Sim.fromSave(decodeSave(file));
  sim.testMode = true;
  sim.state.options.sandbox = true;
  sim.dispatch({ type: 'cheat', cheat: 'unlockAll' });
  for (let step = 1; step <= steps; step++) {
    const r = sim.dispatch({ type: 'highStreet', step, ...(step === 1 ? { seg: avenue(sim)[1]! } : {}) });
    if (!r.ok) throw new Error(r.reason);
  }
  return sim;
}
const middle = (sim: Sim) => {
  const c = sim.net.curve(highPieces(sim.state)[0]!);
  return c.pointAt(c.length / 2);
};

describe('what a town has of its High Street', () => {
  it('nothing without one', () => {
    const sim = town(0);
    expect(highMood(sim, { x: 500, z: 500 })).toBe(0);
    expect(highValue(sim)).toBeNull();
    expect(highCustomers(sim)).toBeNull();
    expect(highVisitors(sim)).toBe(0);
  });

  it('more with every step, near by and no further', () => {
    let [mood, visitors] = [0, 0];
    for (let step = 1; step <= HIGH_STEPS; step++) {
      const sim = town(step);
      const at = middle(sim);
      expect(highMood(sim, at)).toBeCloseTo(HIGH.gain.mood * HIGH.gain.share[step]!, 5);
      expect(highMood(sim, at)).toBeGreaterThan(mood);
      expect(highVisitors(sim)).toBeGreaterThan(visitors);
      [mood, visitors] = [highMood(sim, at), highVisitors(sim)];
      expect(highMood(sim, { x: at.x, z: at.z + 150 })).toBeLessThan(mood);
      expect(highMood(sim, { x: at.x, z: at.z + HIGH.gain.reach + 30 })).toBe(0);
    }
    expect(visitors).toBe(HIGH.gain.visitors);
  });

  it('is told of in a home’s mood, and in what the land is worth', () => {
    const [plain, sim] = [town(0), town(HIGH_STEPS)];
    const at = middle(sim);
    const off = (b: Building) => Math.hypot(b.x - at.x, b.z - at.z);
    const home = [...sim.state.buildings.values()]
      .filter((b) => b.zone === ZONE_R && b.state === BState.Active)
      .sort((a, b) => off(a) - off(b))[0]!;
    const told = (s: Sim) =>
      s.buildingDetails(home.id)!.factors.find((f) => f.label === 'High Street nearby');
    expect(told(plain)).toBeUndefined();
    expect(told(sim)!.value).toBeGreaterThan(0.01);
    for (const s of [plain, sim]) updateLandValue(s, true);
    const more = highValue(sim)!;
    let raised = 0;
    more.forEach((v, k) => {
      const d = sim.state.landValue[k]! - plain.state.landValue[k]!;
      if (v > 0.01 && sim.state.landValue[k]! < 1 && plain.state.landValue[k]! > 0) {
        expect(d).toBeCloseTo(v, 4);
        raised++;
      } else if (!v) expect(Math.abs(d)).toBeLessThan(1e-6);
    });
    expect(raised).toBeGreaterThan(20);
  });

  it('its shops have more custom, and nobody else’s have', () => {
    // (Before it is closed: everybody still goes where they went.)
    const [plain, sim] = [town(0), town(1)];
    for (const s of [plain, sim]) new MatchRound(s).finish();
    const more = 1 + HIGH.gain.shops * highShare(1, false);
    const segs = new Set(highPieces(sim.state));
    let on = 0;
    for (const b of sim.state.buildings.values()) {
      const was = plain.state.buildings.get(b.id)!.shop;
      const seg = sim.state.net.blocks.get(b.block)?.seg;
      const shop = b.zone !== ZONE_R && seg !== undefined && segs.has(seg) && was > 0;
      expect(b.shop).toBeCloseTo(shop ? Math.min(1, was * more) : was, 9);
      if (shop) on++;
    }
    expect(on).toBeGreaterThan(2);
  });

  it('people come to look at it', () => {
    const [plain, sim] = [town(0), town(HIGH_STEPS)];
    for (const s of [plain, sim]) specialisationsHour(s);
    const more = sim.state.tourism.visitors - plain.state.tourism.visitors;
    expect(more).toBeGreaterThan(HIGH.gain.visitors * 0.7);
    expect(more).toBeLessThan(HIGH.gain.visitors * 1.3);
  });

  it('with the cars back on it there is as much as flags are worth, and given back, none', () => {
    const sim = town(HIGH_STEPS);
    const at = middle(sim);
    for (const id of [pieceAt(sim, 240, -160), pieceAt(sim, 240, 230)])
      sim.dispatch({ type: 'bulldoze', target: { kind: 'segment', id } });
    // (Some of it may still have a way round.)
    const shut = !sim.graph().high?.needed && !!sim.graph().high;
    expect(highVisitors(sim)).toBeCloseTo(HIGH.gain.visitors * highShare(HIGH_STEPS, shut), 6);
    expect(highShare(HIGH_STEPS, false)).toBe(HIGH.gain.share[1]);
    sim.dispatch({ type: 'highStreet', step: 0 });
    expect(highVisitors(sim)).toBe(0);
    expect(highMood(sim, at)).toBe(0);
    // Another one is another one, at the same step in the same moment.
    const next = avenue(sim).at(-1)!;
    const r = sim.dispatch({ type: 'highStreet', step: 1, seg: next });
    if (r.ok) expect(highMood(sim, middle(sim))).toBeGreaterThan(0);
  });

  it('a city opened again, and a friend’s page, have the same of it', () => {
    const sim = town(4);
    const again = Sim.fromSave(decodeSave(encodeSave(sim.save())));
    expect(highValue(again)).toEqual(highValue(sim));
    expect(highVisitors(again)).toBe(highVisitors(sim));
  });
});
