import { readFileSync } from 'node:fs';
import { Color } from 'three';
import { describe, expect, it } from 'vitest';
import { LESSONS } from '../src/client/lessons';
import { markOver, RAMP_STOPS, rampColor, rampGradient, type Ramp } from '../src/client/ramps';
import { SCENARIOS } from '../src/data/scenarios';

/**
 * The data maps, demand bars and charts as someone with red-green colour blindness sees them (SPEC.md:
 * "colour-blind-friendly palettes on data maps"): each colour through a simulation of deuteranopia and
 * protanopia (Machado, Oliveira and Fernandes, 2009, as browsers' own emulation uses), measured in Lab.
 * The traffic map ran from green to red with little change in lightness: a jammed road and an empty one
 * were the same olive.
 */
const SIGHT = {
  normal: [1, 0, 0, 0, 1, 0, 0, 0, 1],
  deuteranopia: [0.367322, 0.860646, -0.227968, 0.280085, 0.672501, 0.047413, -0.01182, 0.04294, 0.968881],
  protanopia: [0.152286, 1.052583, -0.204868, 0.114503, 0.786281, 0.099216, -0.003882, -0.048116, 1.051998],
};
type Sight = keyof typeof SIGHT;
const SIGHTS = Object.keys(SIGHT) as Sight[];

/** A colour's Lab values as seen: L is its lightness (0–100). */
function lab(c: Color, sight: Sight): [number, number, number] {
  const m = SIGHT[sight];
  // (three.js keeps colours in linear light, which is what the simulation and Lab want.)
  const [r, g, b] = [0, 1, 2].map((k) =>
    Math.min(1, Math.max(0, m[k * 3]! * c.r + m[k * 3 + 1]! * c.g + m[k * 3 + 2]! * c.b)),
  ) as [number, number, number];
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : ((24389 / 27) * t + 16) / 116);
  const x = f((0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047);
  const y = f(0.2126729 * r + 0.7151522 * g + 0.072175 * b);
  const z = f((0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
const apart = (a: Color, b: Color, s: Sight) => {
  const p = lab(a, s);
  const q = lab(b, s);
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
};
const ramps = Object.keys(RAMP_STOPS) as Ramp[];
const list = (r: Ramp) => RAMP_STOPS[r].map((h) => new Color(h));

describe('data maps without telling red from green', () => {
  it.each(ramps)('the %s map’s ends, and each colour and the next, are told apart', (ramp) => {
    const c = list(ramp);
    for (const s of SIGHTS) {
      expect(apart(c[0]!, c.at(-1)!, s), `${s}: end to end`).toBeGreaterThan(60);
      for (let i = 1; i < c.length; i++)
        expect(apart(c[i - 1]!, c[i]!, s), `${s}: ${i - 1} to ${i}`).toBeGreaterThan(11);
    }
  });

  it.each(['traffic', 'sequential', 'hazard'] as Ramp[])(
    'the %s map darkens steadily all the way',
    (ramp) => {
      for (const s of SIGHTS) {
        const light = Array.from({ length: 21 }, (_, i) => lab(rampColor(ramp, i / 20), s)[0]);
        for (let i = 1; i < light.length; i++)
          expect(light[i]!, `${s} at ${i / 20}`).toBeLessThan(light[i - 1]!);
      }
    },
  );

  it('a road that flows and one that is full are far apart', () => {
    // (The map divides load over capacity by 1.5: two thirds is a road exactly full.)
    for (const s of SIGHTS)
      expect(apart(rampColor('traffic', 0.1), rampColor('traffic', 2 / 3), s), s).toBeGreaterThan(35);
  });

  it('the legend shows the map’s own colours', () => {
    for (const r of ramps) {
      const shown = rampGradient(r);
      for (const h of RAMP_STOPS[r]) expect(shown).toContain(h);
    }
    // No screen keeps a copy of its own.
    const bar = readFileSync('src/ui/Toolbar.tsx', 'utf8');
    for (const h of Object.values(RAMP_STOPS).flat()) expect(bar).not.toContain(h);
  });

  it('chevrons show on every colour of the traffic map', () => {
    const light = (c: Color) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b + 0.05;
    for (let i = 0; i <= 20; i++) {
      const c = rampColor('traffic', i / 20);
      const [a, b] = [light(c), light(new Color(markOver(c)))];
      expect(Math.max(a, b) / Math.min(a, b), `at ${i / 20}`).toBeGreaterThan(3);
    }
  });

  it('the demand bars’ and the charts’ colours are told apart too', () => {
    const css = readFileSync('src/ui/styles/tokens.css', 'utf8');
    const token = (name: string) => new Color(css.match(new RegExp(`--${name}: (#[0-9a-f]{6})`))![1]!);
    for (const s of SIGHTS) {
      const [r, c, i] = ['color-zone-r', 'color-zone-c', 'color-zone-i'].map(token) as [Color, Color, Color];
      for (const [a, b] of [
        [r, c],
        [c, i],
        [r, i],
        [token('chart-positive'), token('chart-negative')],
        [token('chart-series-1'), token('chart-negative')],
      ] as const)
        expect(apart(a, b, s), s).toBeGreaterThan(40);
    }
  });
});

describe('words for the traffic map', () => {
  it('name its dark end and its pale end, not red against green', () => {
    const look = LESSONS.find((l) => l.id === 'traffic')!.steps.map((s) => s.text);
    expect(look.join(' ')).toContain('Dark red roads are full; pale blue ones have room.');
    expect(look.join(' ')).not.toMatch(/green/i);
    expect(JSON.stringify(SCENARIOS)).toContain('a dark red one is where cars queue');
  });
});
