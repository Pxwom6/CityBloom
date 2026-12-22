import { Scene, ShaderChunk, type ShaderMaterial } from 'three';
import { describe, expect, it } from 'vitest';
import { QUALITY_PARAMS } from '../src/client/settings';
import { Lighting } from '../src/render/lighting';
import '../src/render/lightChunks';

/** M26: the light patches and each effect's cost switch. */
describe('light and sky', () => {
  it("patches three.js's lighting with bounced light and its fog with a gentle haze", () => {
    // Patterns, not exact text: a new three.js with other whitespace still matches, and one
    // that changed these chunks fails here rather than drawing without the light.
    expect(ShaderChunk.lights_fragment_begin).toContain('bounceDir');
    expect(ShaderChunk.lights_fragment_begin.match(/bounceDir/g)!.length).toBeGreaterThan(1);
    expect(ShaderChunk.fog_fragment).toMatch(/fogFactor = max\( fogFactor, 0\.2 \* smoothstep/);
  });

  it('gives every new effect a cost switch: full at High, cheaper at Medium, off at Low', () => {
    const { low, medium, high } = QUALITY_PARAMS;
    expect(high.ao).toBeGreaterThan(medium.ao);
    expect(medium.ao).toBeGreaterThan(0);
    expect(low.ao).toBe(0);
    expect(high.aoBlur).toBe(true);
    expect(medium.aoBlur).toBe(false);
    expect([high.glow, medium.glow, low.glow]).toEqual([true, true, false]);
    expect([high.cascades, medium.cascades, low.cascades]).toEqual([2, 1, 1]);
  });
});

/** The polish update: a night to play in, and a sky without jumps. */
describe('the light through the day', () => {
  const lum = (c: { r: number; g: number; b: number }) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
  const clear = { overcast: 0, haze: 0, flash: 0, fog: 0 };
  /** The light on level ground (the fill, and the sun or moon by its height) as the picture is exposed. */
  const ground = (l: Lighting) =>
    l.exposure(500) *
    (lum(l.hemi.color) * l.hemi.intensity + lum(l.sun.color) * l.sun.intensity * Math.max(0, l.sunDir.y));

  it('keeps the ground readable all night, and dusk and dawn no darker than midnight', () => {
    const l = new Lighting(new Scene());
    l.update(0);
    const midnight = ground(l);
    l.update(13);
    // Under the moon there is about a quarter to a third of noon's light: dark enough for lit windows.
    expect(midnight / ground(l)).toBeGreaterThan(0.2);
    expect(midnight / ground(l)).toBeLessThan(0.4);
    for (let h = 0; h < 24; h += 0.1) {
      l.update(h);
      expect(ground(l), `at ${h.toFixed(1)} h`).toBeGreaterThan(midnight * 0.9);
    }
  });

  it('never jumps: under cloud and in a heatwave the sky changes a little each game minute', () => {
    for (const w of [clear, { ...clear, overcast: 1 }, { ...clear, haze: 1 }]) {
      const l = new Lighting(new Scene());
      let was: number[] | null = null;
      for (let m = 0; m < 1440; m++) {
        l.update(m / 60);
        l.applyWeather(w);
        const now = [...l.zenith.toArray(), ...l.horizon.toArray()];
        if (was)
          for (let i = 0; i < 6; i++) expect(Math.abs(now[i]! - was[i]!), `minute ${m}`).toBeLessThan(0.03);
        was = now;
      }
    }
  });

  it('hides the stars behind cloud and fog, and keeps a heatwave night dark', () => {
    const l = new Lighting(new Scene());
    const stars = (w: Partial<typeof clear>) => {
      l.update(0);
      l.applyWeather({ ...clear, ...w });
      return (l.sky.material as ShaderMaterial).uniforms.uClear!.value as number;
    };
    expect(stars({})).toBe(1);
    expect(stars({ overcast: 0.9 })).toBe(0);
    expect(stars({ fog: 0.8 })).toBe(0);
    stars({ haze: 1 });
    expect(lum(l.horizon)).toBeLessThan(0.08);
  });
});
