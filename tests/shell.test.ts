import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS, parseSettings, prefersReducedMotion } from '../src/client/settings';
import { decodeSave } from '../src/client/saves';
import { Sim } from '../src/sim/sim';
import { checkInvariants } from '../src/sim/invariants';
import { BState } from '../src/sim/world/buildings';
import { ZONE_NONE } from '../src/data/zones';
import { DIFFICULTY } from '../src/data/economy';
import { monthlyRates } from '../src/sim/systems/economy';
import { TICKS_PER_HOUR, TICKS_PER_MONTH } from '../src/sim/time';
import { buildTown, connectPoint, newSim, road, serveTown } from './helpers';
import { TUTORIAL } from '../src/client/tutorial';
import { ClientWorld } from '../src/client/world';
import type { Game } from '../src/game';

describe('settings', () => {
  it('fall back to defaults field by field for missing, damaged or out-of-range values', () => {
    expect(parseSettings(undefined)).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings('nonsense')).toEqual(DEFAULT_SETTINGS);
    const s = parseSettings({
      masterVolume: 3,
      effectsVolume: -1,
      ambientVolume: 'loud',
      quality: 'ultra',
      drawDistance: 'far',
      uiScale: 9,
      shadows: 0,
      autosaveMinutes: 7,
      seenTips: ['noPower', 4, 'money'],
      tutorialStep: 2,
    });
    expect(s.masterVolume).toBe(1);
    expect(s.effectsVolume).toBe(0);
    expect(s.ambientVolume).toBe(DEFAULT_SETTINGS.ambientVolume);
    expect(s.quality).toBe(DEFAULT_SETTINGS.quality);
    expect(s.drawDistance).toBe('far');
    expect(s.uiScale).toBe(1.4);
    expect(s.shadows).toBe(true);
    expect(s.autosaveMinutes).toBe(DEFAULT_SETTINGS.autosaveMinutes);
    expect(s.seenTips).toEqual(['noPower', 'money']);
    expect(s.tutorialStep).toBe(2);
  });

  describe('reduceFlashes (M40: the atom bomb’s flash, softened)', () => {
    afterEach(() => vi.unstubAllGlobals());

    it('is checked like the other switches: a stored true or false stands, anything else is the default', () => {
      expect(parseSettings({ reduceFlashes: true }).reduceFlashes).toBe(true);
      expect(parseSettings({ reduceFlashes: false }).reduceFlashes).toBe(false);
      for (const junk of ['yes', 1, 0, null, {}, []])
        expect(parseSettings({ reduceFlashes: junk }).reduceFlashes).toBe(DEFAULT_SETTINGS.reduceFlashes);
      expect(parseSettings({}).reduceFlashes).toBe(DEFAULT_SETTINGS.reduceFlashes);
    });

    it('follows the system’s reduce-motion setting by default, and is off where there is nothing to ask', () => {
      // (No window here: nothing asks, so the flash is as it was.)
      expect(prefersReducedMotion()).toBe(false);
      vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduce') }));
      expect(prefersReducedMotion()).toBe(true);
      vi.stubGlobal('matchMedia', () => ({ matches: false }));
      expect(prefersReducedMotion()).toBe(false);
      vi.stubGlobal('matchMedia', () => {
        throw new Error('no media');
      });
      expect(prefersReducedMotion()).toBe(false);
    });
  });

  it('round-trip through JSON unchanged', () => {
    const s = {
      ...DEFAULT_SETTINGS,
      quality: 'low' as const,
      uiScale: 1.2,
      edgeScroll: true,
      autosaveMinutes: 10,
      seenTips: ['jobs'],
    };
    expect(parseSettings(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });
});

describe('difficulty', () => {
  it('sets starting money and scales upkeep; the ledger still balances to the dollar', () => {
    const ledger = (sim: ReturnType<typeof newSim>) => {
      const e = sim.state.economy;
      const sum = (lines: Record<string, number>) => Object.values(lines).reduce((a, v) => a + v, 0);
      return sum(e.month) + e.history.reduce((a, m) => a + sum(m.lines), 0);
    };
    const upkeep = (d: 'easy' | 'normal' | 'hard') => {
      const sim = newSim({ difficulty: d });
      expect(sim.state.treasury).toBe(DIFFICULTY[d].funds);
      buildTown(sim);
      serveTown(sim);
      const costs = Object.entries(monthlyRates(sim))
        .filter(([k]) => k === 'roadUpkeep' || k.startsWith('upkeep:'))
        .reduce((a, [, v]) => a + v, 0);
      // Over a month, the treasury moves by exactly what the ledger books.
      const t0 = sim.state.treasury;
      const l0 = ledger(sim);
      sim.advance(TICKS_PER_MONTH);
      expect(sim.state.treasury - t0).toBe(ledger(sim) - l0);
      return -costs;
    };
    // The same town costs more to run on harder settings.
    const normal = upkeep('normal');
    expect(upkeep('easy') / normal).toBeCloseTo(DIFFICULTY.easy.upkeep, 5);
    expect(upkeep('hard') / normal).toBeCloseTo(DIFFICULTY.hard.upkeep, 5);
  });
});

describe('main menu demo town', () => {
  it('opens with the current save format and keeps running as a calm, served town', () => {
    const save = decodeSave(readFileSync('public/demo.citybloom'));
    const sim = Sim.fromSave(save);
    sim.testMode = true;
    expect(sim.state.options.disasters).toBe(false);
    expect(sim.state.totals.population).toBeGreaterThan(2_000);
    // Nothing zoned is left empty (the town looks finished behind the menu).
    for (const b of sim.state.net.blocks.values())
      for (let k = 0; k < b.zone.length; k++) if (b.zone[k] !== ZONE_NONE) expect(b.bld[k]).not.toBe(0);
    // A few game hours behind the menu: invariants hold every tick and nobody walks out.
    const pop = sim.state.totals.population;
    sim.advance(TICKS_PER_HOUR * 6);
    checkInvariants(sim);
    expect(sim.state.totals.population).toBeGreaterThan(pop * 0.95);
    const abandoned = [...sim.state.buildings.values()].filter((x) => x.state === BState.Abandoned);
    expect(abandoned.length).toBeLessThan(5);
  });
});

describe('the first road (P9)', () => {
  // A new city already has the regional highway and the regional railway's mainline: neither is a
  // road the player built, so "Lay a road" and "Breaking ground" wait for one.
  it('is neither ticked off in the tutorial nor awarded until a street is drawn', () => {
    const sim = newSim();
    expect([...sim.state.net.segments.values()].map((s) => s.type).sort()).toEqual(['highway', 'mainline']);
    const step = TUTORIAL.find((t) => t.title === 'Lay a road')!;
    const asGame = () => ({ world: new ClientWorld(sim.snapshot()) }) as unknown as Game;
    sim.advance(TICKS_PER_HOUR * 3);
    expect(step.done!(asGame())).toBe(false);
    expect(sim.state.progress.achievements.firstStreet).toBeUndefined();
    // A street beside the highway's end, joined to nothing: nobody can ever move in along it.
    const c = connectPoint(sim);
    road(sim, [
      { x: c.x + 126, z: c.z + 90 },
      { x: c.x + 306, z: c.z + 90 },
    ]);
    sim.advance(TICKS_PER_HOUR * 2);
    expect(step.done!(asGame())).toBe(false);
    expect(sim.state.progress.achievements.firstStreet).toBeUndefined();
    // Joined to the highway, both are.
    road(sim, [c, { x: c.x + 126, z: c.z + 90 }]);
    expect(step.done!(asGame())).toBe(true);
    sim.advance(TICKS_PER_HOUR);
    expect(sim.state.progress.achievements.firstStreet).toBeDefined();
  });
});
