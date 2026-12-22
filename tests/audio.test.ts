import { describe, expect, it } from 'vitest';
import { AmbientBed } from '../src/audio/ambient';
import { ambientMix, listenRadius, sirenGap, sirenHeard, type AmbientScene } from '../src/audio/mix';
import { DEFAULT_SETTINGS, loadSettings, saveSettings } from '../src/client/settings';

const scene = (s: Partial<AmbientScene>): AmbientScene => ({
  distance: 150,
  cars: 0,
  buildings: 0,
  construction: 0,
  fires: 0,
  sirens: 0,
  trees: 0,
  night: 0,
  paused: false,
  tornado: Infinity,
  flood: 0,
  ...s,
});

describe('ambient mix', () => {
  it('a busy street is traffic and building work, not birdsong', () => {
    const m = ambientMix(scene({ cars: 40, buildings: 60, construction: 5, trees: 0.05 }));
    expect(m.traffic).toBeGreaterThan(0.8);
    expect(m.construction).toBeGreaterThan(0.8);
    expect(m.birds).toBeLessThan(0.05);
  });

  it('woods are birds by day and crickets by night', () => {
    const day = ambientMix(scene({ trees: 0.7 }));
    const night = ambientMix(scene({ trees: 0.7, night: 1 }));
    expect(day.traffic).toBe(0);
    expect(day.birds).toBeGreaterThan(0.5);
    expect(day.crickets).toBe(0);
    expect(night.crickets).toBeGreaterThan(0.5);
    expect(night.birds).toBe(0);
  });

  it('high above the city it is mostly wind', () => {
    const near = ambientMix(scene({ cars: 30, buildings: 40 }));
    const far = ambientMix(scene({ cars: 30, buildings: 40, distance: 2200 }));
    expect(far.wind).toBeGreaterThan(near.wind);
    expect(far.traffic).toBeLessThan(near.traffic * 0.2);
    expect(listenRadius(2200)).toBeGreaterThan(listenRadius(150));
  });

  it('pausing stops traffic and building work; fires and sirens are heard', () => {
    const m = ambientMix(scene({ cars: 40, construction: 4, paused: true, fires: 2 }));
    expect(m.traffic).toBe(0);
    expect(m.construction).toBe(0);
    expect(m.fire).toBeGreaterThan(0.5);
    expect(ambientMix(scene({ sirens: 2 })).sirens).toBeGreaterThan(0.5);
    for (const v of Object.values(ambientMix(scene({ cars: 1e6, trees: 5, fires: 99, night: 3 }))))
      expect(v).toBeLessThanOrEqual(1);
  });
});

/** A Web Audio context with a clock the test moves and no sound: enough to count what is scheduled. */
function silentContext() {
  const param = () => ({
    value: 0,
    setValueAtTime() {},
    setTargetAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
  });
  const node = () => ({
    frequency: param(),
    Q: param(),
    gain: param(),
    connect: (to: unknown) => to,
    start() {},
    stop() {},
  });
  return {
    currentTime: 0,
    sampleRate: 8000,
    createBuffer: (_: number, n: number) => ({ getChannelData: () => new Float32Array(n) }),
    createBufferSource: node,
    createBiquadFilter: node,
    createGain: node,
    createOscillator: node,
  };
}

/** Sirens heard in `seconds` of a view whose mix never changes, ticked four times a second as the game does. */
function sirensIn(seconds: number, sirens: number): number {
  const ctx = silentContext();
  let k = 0;
  const bed = new AmbientBed(
    ctx as unknown as BaseAudioContext,
    {} as AudioNode,
    () => (k = (k * 9301 + 49297) % 233280) / 233280,
  );
  bed.setMix({ ...ambientMix(scene({})), sirens });
  for (; ctx.currentTime < seconds; ctx.currentTime += 0.25) bed.tick();
  return bed.events.sirens;
}

describe('sirens', () => {
  it('wail now and then, not end to end', () => {
    // The mix of a town of 20,000 (0.68) wailed 40 times a minute.
    expect(sirensIn(60, 0.68)).toBeGreaterThanOrEqual(4);
    expect(sirensIn(60, 0.68)).toBeLessThanOrEqual(8);
    expect(sirensIn(60, 1)).toBeLessThanOrEqual(9);
    expect(sirensIn(60, 0)).toBe(0);
  });

  it('leave a real pause, shorter with more engines out', () => {
    for (const level of [0.05, 0.3, 0.68, 1])
      for (const r of [0, 0.5, 1]) {
        expect(sirenGap(level, r)).toBeGreaterThanOrEqual(7);
        expect(sirenGap(level, r)).toBeLessThanOrEqual(18);
      }
    expect(sirenGap(1, 0.5)).toBeLessThan(sirenGap(0.3, 0.5));
  });

  it('a fire engine is heard across the view, a routine call only close by and quieter', () => {
    const r = listenRadius(900);
    expect(sirenHeard('fire', 0, r)).toBe(1);
    expect(sirenHeard('fire', r - 1, r)).toBe(1);
    expect(sirenHeard('fire', r + 1, r)).toBe(0);
    for (const kind of ['police', 'ambulance']) {
      expect(sirenHeard(kind, 100, r)).toBeGreaterThan(0);
      expect(sirenHeard(kind, 100, r)).toBeLessThanOrEqual(0.35);
      expect(sirenHeard(kind, 160, r)).toBe(0);
      // Closer in than that, no farther than the view listens.
      expect(sirenHeard(kind, 95, listenRadius(100))).toBe(0);
    }
    for (const kind of ['garbage', 'bus', 'plough']) expect(sirenHeard(kind, 0, r)).toBe(0);
  });

  it('one ambulance on a routine call is far quieter than a fire', () => {
    const call = ambientMix(scene({ distance: 620, sirens: sirenHeard('ambulance', 100, 341) }));
    const fire = ambientMix(scene({ distance: 620, sirens: 2 }));
    expect(call.sirens).toBeGreaterThan(0);
    expect(call.sirens).toBeLessThan(fire.sirens * 0.25);
  });
});

describe('settings', () => {
  it('persist, and damaged records fall back to defaults field by field', () => {
    const store = new Map<string, string>();
    (globalThis as { localStorage?: unknown }).localStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
    };
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
    saveSettings({ ...DEFAULT_SETTINGS, masterVolume: 0.3, muted: true });
    expect(loadSettings().masterVolume).toBe(0.3);
    expect(loadSettings().muted).toBe(true);
    store.set('citybloom.settings', JSON.stringify({ masterVolume: 'loud', effectsVolume: 7 }));
    const s = loadSettings();
    expect(s.masterVolume).toBe(DEFAULT_SETTINGS.masterVolume);
    expect(s.effectsVolume).toBe(1);
    store.set('citybloom.settings', '{nope');
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
    delete (globalThis as { localStorage?: unknown }).localStorage;
  });
});
