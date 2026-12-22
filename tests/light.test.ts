import { Color, Mesh, Points, Scene, ShaderChunk, type Material, type ShaderMaterial, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import type { ClientWorld } from '../src/client/world';
import { QUALITY_PARAMS } from '../src/client/settings';
import { BattleEffects } from '../src/render/battle';
import { DisasterRenderer, FLOOD_ORDER } from '../src/render/disasters';
import { Lighting } from '../src/render/lighting';
import { WATER_ORDER, WaterRenderer } from '../src/render/water';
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

/** Things that aren't lights take the light of the hour: a flood glowed in a dark town. */
describe('disasters, battles and water in the light of the hour', () => {
  const world = {
    disasters: {
      active: [
        { id: 1, kind: 'flood', x: 500, z: 500, size: 6, start: 0, end: 4000 },
        { id: 2, kind: 'tornado', x: 500, z: 500, size: 30, start: 0, end: 4000, heading: 1, seed: 1 },
      ],
      damaged: [],
      craters: [{ x: 300, z: 300, r: 20 }],
    },
    disastersVersion: 0,
    battle: {
      units: [{ side: 'attacker', id: 1, kind: 'tank', state: 2, x: 1, y: 0, z: 1, yaw: 0 }],
      shots: [],
    },
    battlePrev: null,
    battleVersion: 1,
    buildings: new Map(),
    onBuildings: () => () => {},
    heightAt: () => 0,
    netState: { segments: new Map(), nodes: new Map() },
  } as unknown as ClientWorld;

  it('floods, tornadoes, craters, dust and the smoke of battle dim at night; fire and flashes don’t', () => {
    const fx = new DisasterRenderer(world);
    const battle = new BattleEffects(world);
    const lights = () => {
      const lit: number[] = [];
      let own = 0;
      for (const g of [fx.group, battle.group])
        g.traverse((o) => {
          const m = (o as Mesh | Points).material as ShaderMaterial | undefined;
          if (!m?.uniforms) return;
          if (!m.uniforms.uLight) return void own++;
          expect(m.fragmentShader, 'the shader uses it').toMatch(/\*=? uLight/);
          lit.push(m.uniforms.uLight.value as number);
        });
      return { lit, own };
    };
    fx.update(1 / 60, 1000, 800, 1);
    battle.update(1, 800, 1);
    const day = lights();
    // Dust, the funnel, its debris and cloud, the flood, the crater, and battle smoke.
    expect(day.lit).toEqual(Array(7).fill(1));
    // The meteor's fireball and flash are lights of their own.
    expect(day.own).toBe(2);
    fx.update(1 / 60, 1000, 800, 0.4);
    battle.update(1.1, 800, 0.4);
    expect(lights().lit).toEqual(Array(7).fill(0.4));
  });

  it('draws the flood over the lake it stands above', () => {
    const fx = new DisasterRenderer(world);
    fx.update(1 / 60, 1000, 800, 1);
    const flood = fx.group.children.filter((o) => o.renderOrder === FLOOD_ORDER);
    expect(flood).toHaveLength(1);
    expect(FLOOD_ORDER).toBeGreaterThan(WATER_ORDER);
  });

  it('whirls brown earth, not the funnel’s grey, round a tornado’s foot', () => {
    const fx = new DisasterRenderer(world);
    fx.update(1 / 60, 1000, 800, 1);
    const shaders = new Set<string>();
    fx.group.traverse((o) => {
      const m = (o as Points).material as (Material & { fragmentShader?: string }) | undefined;
      if (m?.fragmentShader?.includes('vH')) shaders.add(m.fragmentShader);
    });
    expect(shaders.size).toBe(2);
    for (const s of shaders) expect(s).not.toContain('FUNNEL_COLOUR');
  });

  it('no sun glitters on the water through a storm', () => {
    const w = new WaterRenderer({
      uMapSize: { value: 2048 },
      uLimitPx: { value: 1 },
      uLimitAlpha: { value: 1 },
    } as unknown as ConstructorParameters<typeof WaterRenderer>[0]);
    const l = {
      horizon: new Color(1, 1, 1),
      sunDir: new Vector3(0, 1, 0),
      sunColor: new Color(1, 1, 1),
      light: 1,
    };
    const sun = (overcast: number) => {
      w.setLight(l, overcast, 800);
      return lum(w.material.uniforms.uSunColor!.value as Color);
    };
    expect(sun(0)).toBeCloseTo(1, 5);
    expect(sun(0.95)).toBeLessThan(0.15);
  });
  const lum = (c: Color) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
});
