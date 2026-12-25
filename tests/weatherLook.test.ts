import { describe, expect, it } from 'vitest';
import { Vector3, type ShaderMaterial } from 'three';
import type { ClientWorld } from '../src/client/world';
import type { WeatherKind } from '../src/data/climate';
import { Calm } from '../src/render/calm';
import { fallBox, overcastOf, WeatherRenderer, type WeatherLook } from '../src/render/weather';

/** Weather on screen (the polish update): it eases without a jump, and falls on the whole view. */
const world = {
  roadSnowVersion: 0,
  netState: { segments: new Map(), nodes: new Map() },
} as unknown as ClientWorld;
const look = (kind: WeatherKind, strength = 1, o: Partial<WeatherLook> = {}): WeatherLook => ({
  season: [0, 1, 0, 0],
  kind,
  strength,
  snow: 0,
  wet: 0,
  winter: 0,
  ...o,
});

describe('weather changing on screen', () => {
  const play = (w: WeatherRenderer, to: WeatherLook, seconds: number, each: () => void) => {
    for (let i = 0; i < seconds * 60; i++) {
      w.update(1 / 60, 0, to, new Vector3(), 400, 800);
      each();
    }
  };

  it('the cloud never jumps, from any weather to any other', () => {
    const kinds: WeatherKind[] = ['clear', 'cloudy', 'rain', 'storm', 'snow', 'fog', 'heat'];
    for (const a of kinds)
      for (const b of kinds) {
        const w = new WeatherRenderer(world, new Calm(() => false));
        play(w, look(a), 1, () => {});
        let was = w.overcast;
        expect(was).toBeCloseTo(overcastOf(look(a)), 5);
        play(w, look(b), 12, () => {
          expect(Math.abs(w.overcast - was), `${a} to ${b}`).toBeLessThan(0.03);
          was = w.overcast;
        });
        expect(was, `${a} to ${b}`).toBeCloseTo(overcastOf(look(b)), 2);
      }
  });

  it('a storm turning to rain stays cloudy on the way', () => {
    const w = new WeatherRenderer(world, new Calm(() => false));
    play(w, look('storm'), 1, () => {});
    play(w, look('rain'), 10, () => expect(w.overcast).toBeGreaterThan(0.74));
  });

  it('a look picked in photo mode or by a script is there at once', () => {
    const w = new WeatherRenderer(world, new Calm(() => false));
    play(w, look('storm'), 1, () => {});
    w.snapNext = true;
    w.update(1 / 60, 0, look('clear', 0), new Vector3(), 400, 800);
    expect(w.overcast).toBe(0);
    expect(w.look.kind).toBe('clear');
    w.snapNext = true;
    w.update(1 / 60, 0, look('snow', 0.85, { snow: 0.7 }), new Vector3(), 400, 800);
    expect(w.overcast).toBeCloseTo(0.7, 5);
    expect(w.look.snow).toBeCloseTo(0.7, 5);
  });
});

describe('the box rain and snow fall in', () => {
  it('is a street wide down in the street, and as it was once the camera is up over the city', () => {
    const w = new WeatherRenderer(world, new Calm());
    const at = new Vector3(500, 12, 500);
    const wide = (distance: number, camera: Vector3) => {
      w.update(1 / 60, 0, look('rain'), at, distance, 800, camera);
      return (w.points.material as ShaderMaterial).uniforms.uSize!.value as number;
    };
    const close = new Vector3(507, 15, 500);
    const city = wide(14, close);
    expect(city).toBe(fallBox(14));
    w.street = true;
    // A phone's 2,250 drops: so many of them in every ten metres' cube.
    const box = wide(14, close);
    expect((2250 / (box * box * box * 0.7)) * 1000).toBeGreaterThan(50);
    expect(wide(400, new Vector3(500, 380, 700))).toBe(fallBox(400));
    w.street = false;
    expect(wide(14, close)).toBe(city);
  });

  it('is about as wide as the camera is far, up to the whole-city view and beyond', () => {
    for (let d = 14; d <= 3400; d *= 1.1) {
      const w = fallBox(d);
      expect(w).toBeGreaterThanOrEqual(120);
      if (d > 120) {
        expect(w / d, `${d.toFixed(0)} m`).toBeGreaterThan(0.8);
        expect(w / d, `${d.toFixed(0)} m`).toBeLessThan(1.25);
      }
    }
  });

  it('changes size a few times over the whole zoom, and not back and forth at one height', () => {
    let w = 0;
    let changes = 0;
    for (let d = 100; d <= 3400; d *= 1.01) {
      const n = fallBox(d, w);
      if (n !== w) changes++;
      w = n;
    }
    expect(changes).toBeLessThanOrEqual(9);
    for (let d = 150; d < 3000; d *= 1.02) {
      const a = fallBox(d);
      // A wobble of a few per cent never changes it twice.
      const seen = [a];
      for (const k of [1.03, 0.97, 1.03, 0.97]) seen.push(fallBox(d * k, seen.at(-1)));
      expect(new Set(seen.slice(1)).size, `${d.toFixed(0)} m`).toBe(1);
    }
  });
});
