import { describe, expect, it } from 'vitest';
import { DRAW_DISTANCE_PARAMS } from '../src/client/settings';
import { fogRange, fogShare } from '../src/render/fog';

/** Fog closes the view in without ever hiding what the camera looks at (it blanked the whole-city view). */
describe('the fog’s range', () => {
  it('hides at most about half of the ground looked at, at any height, strength and draw distance', () => {
    for (const { fog: scale } of Object.values(DRAW_DISTANCE_PARAMS))
      for (let d = 14; d <= 3400; d *= 1.15)
        for (let f = 0; f <= 1.001; f += 0.05)
          for (const haze of [0, 1]) {
            const r = fogRange(d, scale, f, haze);
            expect(r.far).toBeGreaterThan(r.near);
            expect(fogShare(d, r), `${d.toFixed(0)} m at ${f.toFixed(2)}`).toBeLessThan(0.65);
          }
  });

  it('thick fog still closes the view in: from the usual height the far town is lost in it', () => {
    const r = fogRange(760, 1, 1, 0);
    expect(fogShare(2000, r)).toBeGreaterThan(0.95);
    expect(fogShare(2000, fogRange(760, 1, 0, 0))).toBeLessThan(0.15);
  });

  it('is as it was in clear weather', () => {
    expect(fogRange(200, 1, 0, 0)).toEqual({ near: 900, far: 7500 });
    expect(fogRange(3000, 1, 0, 0)).toEqual({ near: 3300.0000000000005, far: 10500 });
  });

  it('grows without a jump as the camera rises', () => {
    let was = fogRange(14, 1, 1, 0);
    for (let d = 14; d < 3400; d += 5) {
      const r = fogRange(d, 1, 1, 0);
      expect(Math.abs(r.far - was.far)).toBeLessThan(20);
      expect(Math.abs(r.near - was.near)).toBeLessThan(20);
      was = r;
    }
  });
});
