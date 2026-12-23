import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import type { ClientWorld } from '../src/client/world';
import { impactTick, type Disaster } from '../src/sim/systems/disasters';
import { Calm, LIGHTNING, strikeFlash } from '../src/render/calm';
import { DisasterRenderer } from '../src/render/disasters';
import { WeatherRenderer, type WeatherLook } from '../src/render/weather';

/** The polish update: one place says how much the picture may shake and flash, and everything asks it. */

const quake: Disaster = {
  id: 1,
  kind: 'earthquake',
  x: 500,
  z: 500,
  size: 7,
  start: 0,
  end: 600,
} as Disaster;

function city(active: Disaster[] = []) {
  return {
    disasters: { active, damaged: [], craters: [] },
    disastersVersion: 0,
    buildings: new Map(),
    onBuildings: () => () => {},
    heightAt: () => 0,
    roadSnowVersion: 0,
    netState: { segments: new Map(), nodes: new Map() },
  } as unknown as ClientWorld;
}

describe('a meteor’s fire in the sky', () => {
  // With none about, its trail stood over the map's corner: a column of red dots, a pixel each.
  const lit = (active: Disaster[], tick: number) => {
    const fx = new DisasterRenderer(city(active), new Calm(() => false));
    fx.update(1 / 60, tick, 800);
    return fx.group.children.filter((c) => c.name.startsWith('meteor') && c.visible).map((c) => c.name);
  };
  it('is drawn while one falls, and flashes as it lands, and otherwise not at all', () => {
    const meteor = { ...quake, kind: 'meteor', start: 0, end: 200 } as Disaster;
    const hit = impactTick(meteor);
    expect(lit([], 10)).toEqual([]);
    expect(lit([quake], 10)).toEqual([]);
    expect(lit([meteor], hit - 5)).toEqual(['meteor']);
    expect(lit([meteor], hit + 1)).toEqual(['meteor-flash']);
    expect(lit([meteor], hit + 20)).toEqual([]);
  });
});

describe('how much the picture may shake', () => {
  /** An earthquake's shake over a second of frames, the city's clock at `tick(frame)`. */
  const shaken = (calm: Calm, tick: (i: number) => number) => {
    const fx = new DisasterRenderer(city([quake]), calm);
    let most = 0;
    for (let i = 0; i < 60; i++) {
      calm.frame(tick(i));
      fx.update(1 / 60, tick(i), 800);
      most = Math.max(most, fx.shake.length());
    }
    return most;
  };

  it('an earthquake shakes the view while the game runs, and not at all while it is paused', () => {
    expect(shaken(new Calm(() => false), (i) => 100 + i / 6)).toBeGreaterThan(0.5);
    const calm = new Calm(() => false);
    calm.frame(100);
    expect(shaken(calm, () => 100)).toBe(0);
  });

  it('nothing shakes with "Soften flashes" on, or where the system asks for less motion', () => {
    const soft = new Calm(() => false);
    soft.reduceFlashes = true;
    expect(shaken(soft, (i) => 100 + i)).toBe(0);
    expect(shaken(new Calm(() => true), (i) => 100 + i)).toBe(0);
  });
});

describe('lightning', () => {
  /** Rises of the light in one strike, its brightest, and how long it is seen (s), at a frame rate. */
  const strike = (soft: boolean, fps: number, lasts = 0.2) => {
    let was = 0;
    let rising = false;
    let rises = 0;
    let peak = 0;
    let seen = 0;
    for (let i = 0; i <= 2 * fps; i++) {
      const f = strikeFlash(i / fps, lasts, 1, soft);
      if (f > was + 1e-6 && !rising) rises++;
      if (f !== was) rising = f > was;
      if (f > 0.01) seen = i / fps;
      peak = Math.max(peak, f);
      was = f;
    }
    return { rises, peak, seen };
  };

  it('flickers and is gone in a third of a second, as long at 30 frames a second as at 120', () => {
    expect(strike(false, 120).peak).toBe(1);
    expect(strike(false, 120).rises).toBeGreaterThan(1);
    for (const fps of [30, 60, 120]) expect(strike(false, fps).seen).toBeCloseTo(0.3, 1);
  });

  it('softened, is one gentle glow that never flickers', () => {
    for (const fps of [30, 60, 120]) {
      const s = strike(true, fps);
      expect(s.rises).toBe(1);
      expect(s.peak).toBeLessThanOrEqual(LIGHTNING.softPeak);
      expect(s.peak).toBeGreaterThan(0.2);
      expect(s.seen).toBeGreaterThan(0.5);
    }
  });

  const storm: WeatherLook = { season: [0, 1, 0, 0], kind: 'storm', strength: 1, snow: 0, wet: 1, winter: 0 };
  /** A storm watched for `seconds`: its strikes and its brightest flash, the clock moving or not. */
  const watch = (calm: Calm, seconds: number, moving = true) => {
    const w = new WeatherRenderer(city(), calm);
    let peak = 0;
    for (let i = 0; i < seconds * 60; i++) {
      calm.frame(moving ? i : 0);
      w.update(1 / 60, i / 60, storm, new Vector3(), 400, 800);
      if (i > 1) peak = Math.max(peak, w.flash);
    }
    return { peak, strikes: w.stats.strikes };
  };

  it('the storm obeys the setting: softened it still strikes and thunders, but never flashes', () => {
    const loud = watch(new Calm(() => false), 30);
    expect(loud.strikes).toBeGreaterThan(3);
    expect(loud.peak).toBe(1);
    const calm = new Calm(() => false);
    calm.reduceFlashes = true;
    const soft = watch(calm, 30);
    expect(soft.strikes).toBe(loud.strikes);
    expect(soft.peak).toBeGreaterThan(0.2);
    expect(soft.peak).toBeLessThanOrEqual(LIGHTNING.softPeak);
  });

  it('never strikes while the game is paused', () => {
    const calm = new Calm(() => false);
    calm.frame(0);
    expect(watch(calm, 30, false)).toEqual({ peak: 0, strikes: 0 });
  });
});
