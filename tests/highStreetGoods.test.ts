import { Color, MeshLambertMaterial, ShaderLib } from 'three';
import { describe, expect, it } from 'vitest';
import { GOODS } from '../src/data/highStall';
import { fairMaterial } from '../src/render/festivalLights';
import { BRIGHT, LIT, Merger, stall } from '../src/render/festivalModels';
import { good, goods, SHELF } from '../src/render/high/goods';
import { Standing } from '../src/render/high/standing';
import { HEAP } from '../src/render/high/thin';
import { by } from '../src/street/high/play';
import { lookPast, lookPastNobody, seeUnder } from '../src/street/seeThrough';

/** What lies on the counters of the High Street: the four things each stall sells, in the order of their buttons. */

const KINDS = Object.keys(GOODS) as (keyof typeof GOODS)[];
interface Box {
  lo: number[];
  hi: number[];
}
const boxOf = (pos: ArrayLike<number>): Box => {
  const [lo, hi] = [
    [9, 9, 9],
    [-9, -9, -9],
  ];
  for (let i = 0; i < pos.length; i++) {
    lo[i % 3] = Math.min(lo[i % 3]!, pos[i]!);
    hi[i % 3] = Math.max(hi[i % 3]!, pos[i]!);
  }
  return { lo, hi };
};

describe('what the stalls of the High Street sell', () => {
  it.each(KINDS)('%s: four things, on the counter, each in a place of its own', (kind) => {
    expect(GOODS[kind]).toHaveLength(4);
    const shapes = GOODS[kind].map((_, i) => boxOf(good(kind, i).getAttribute('position').array));
    for (const [i, { lo, hi }] of shapes.entries()) {
      // It stands on something, is big enough to be seen from behind the counter, and small enough to be handed over.
      expect(lo[1], `${GOODS[kind][i]!.name} stands`).toBeCloseTo(0, 2);
      expect(hi[1]).toBeGreaterThan(0.07);
      expect(hi[1]).toBeLessThan(0.6);
      expect(hi[0]! - lo[0]!).toBeGreaterThan(0.12);
      // (A kite is thin.)
      expect(hi[2]! - lo[2]!).toBeGreaterThan(0.09);
      // (The counter goes from −0.98 to −0.42.)
      expect(SHELF.z + lo[2]!).toBeGreaterThan(-1.0);
      expect(SHELF.z + hi[2]!).toBeLessThan(-0.4);
      // Not in the next one, nor over the end.
      expect(hi[0]! - (shapes[i + 1]?.lo[0] ?? 0)).toBeLessThan(i === 3 ? 1.35 - (SHELF.from + 3 * SHELF.step) : SHELF.step); // prettier-ignore
      expect(SHELF.from + i * SHELF.step + lo[0]!).toBeGreaterThan(-1.35);
    }
  });

  it('is cheap: a stall with its goods has fewer than 600 triangles, and only from close to', () => {
    for (const kind of KINDS) {
      const all = goods(kind).model.pos.length / 9 + stall(kind, BRIGHT[0]!, HEAP[kind]).model.pos.length / 9;
      expect(all, kind).toBeLessThan(600);
    }
  });

  it('every triangle faces the way it is lit', () => {
    for (const kind of KINDS) {
      const { pos, nrm } = goods(kind).model;
      for (let i = 0; i < pos.length; i += 9) {
        const p = (c: number, k: number) => pos[i + c * 3 + k]!;
        const [a, b] = [1, 2].map((c) => [0, 1, 2].map((k) => p(c, k) - p(0, k)));
        const n = [a![1]! * b![2]! - a![2]! * b![1]!, a![2]! * b![0]! - a![0]! * b![2]!, a![0]! * b![1]! - a![1]! * b![0]!]; // prettier-ignore
        const with_ = n.reduce((s, v, k) => s + v * nrm[i + k]!, 0);
        expect(with_, `${kind}, triangle ${i / 9}`).toBeGreaterThanOrEqual(-1e-6);
      }
    }
  });

  it('has something white swimming in the cocoa', () => {
    const at = GOODS.drinks.findIndex((g) => g.name === 'Cocoa');
    const g = good('drinks', at);
    const [pos, col] = [g.getAttribute('position').array, g.getAttribute('color').array];
    const white: number[] = [];
    for (let i = 0; i < pos.length; i += 3) if (Math.min(col[i]!, col[i + 1]!, col[i + 2]!) > 0.7) white.push(pos[i + 1]!); // prettier-ignore
    expect(white.length).toBeGreaterThan(0);
    expect(Math.min(...white)).toBeGreaterThan(0.1);
    // Nobody could take it for the lemonade.
    const mean = (i: number) => {
      const c = good('drinks', i).getAttribute('color').array;
      const sum = [0, 0, 0];
      for (let k = 0; k < c.length; k++) sum[k % 3]! += c[k]! / (c.length / 3);
      return new Color(sum[0], sum[1], sum[2]);
    };
    const [cocoa, lemon] = [mean(at), mean(0)];
    expect(lemon.r - cocoa.r).toBeGreaterThan(0.2);
  });

  it('flies from where it stood, whichever way the stall faces', () => {
    for (const yaw of [0, 0.7, 2.4, -1.9]) {
      const s = { x: 12, y: 3, z: -7, yaw };
      const m = new Merger();
      m.add({ model: { ...goods('drinks').model }, lamps: [] }, s, yaw);
      const pos = m.build().getAttribute('position').array;
      for (let i = 0; i < 4; i++) {
        const p = by(s, SHELF.from + i * SHELF.step, SHELF.z);
        let near = 9;
        for (let k = 0; k < pos.length; k += 3)
          if (pos[k + 1]! > s.y + SHELF.y + 0.1)
            near = Math.min(near, Math.hypot(pos[k]! - p.x, pos[k + 2]! - p.z));
        expect(near, `thing ${i} at ${yaw}`).toBeLessThan(0.16);
      }
    }
  });

  it('shines a little of itself under its awning, and nothing else on the street does', () => {
    const all = new Merger();
    all.add(stall('food', BRIGHT[0]!, HEAP.food), { x: 0, y: 0, z: 0 }, 0);
    const from = all.corners;
    all.add(goods('food'), { x: 0, y: 0, z: 0 }, 0, 1, 1);
    const upTo = all.corners;
    all.line([{ x: 0, y: 5, z: 0 }, { x: 4, y: 5, z: 0 }], BRIGHT[1]!); // prettier-ignore
    const { mat } = fairMaterial(0.35);
    const thing = { x: 0, y: 1, z: 0, near: [0, all.corners], far: [0, from] } as const;
    const sway = new Standing(all.build(), [thing], mat, 'all').mesh.geometry.getAttribute('aSway');
    // (As the shader reads it: over a half hangs from a string, and what is under it is in its own light.)
    for (let i = 0; i < all.corners; i++) {
      const v = sway.getX(i);
      if (i < from) expect(v).toBe(0);
      else if (i < upTo) expect(v).toBeCloseTo(LIT, 2);
      else expect(v).toBe(1);
    }
    const shader = {
      uniforms: {},
      vertexShader: '#include <common>\nvoid main() {\n#include <begin_vertex>\n}',
      fragmentShader: '#include <common>\nvoid main() {\n#include <emissivemap_fragment>\n}',
    };
    mat.onBeforeCompile(shader as never, undefined as never);
    expect(shader.fragmentShader).toContain('totalEmissiveRadiance += diffuseColor.rgb * vLit * 0.350');
    expect(shader.vertexShader).toContain('vLit = aSway > 0.5 ? 0.0');
    // The fairs' own is as it was, and is another program.
    expect(fairMaterial().mat.customProgramCacheKey()).toBe('festival-fair');
    expect(mat.customProgramCacheKey()).not.toBe('festival-fair');
  });

  it('an awning over the camera fades as far as the player, in a program of its own that three.js has the places for', () => {
    const { mat } = fairMaterial(0.35);
    const was = mat.customProgramCacheKey();
    seeUnder(mat);
    expect(mat.customProgramCacheKey()).toBe(`${was}-under`);
    const { vertexShader, fragmentShader } = ShaderLib.lambert;
    const s = { uniforms: {} as Record<string, { value: unknown }>, vertexShader, fragmentShader };
    mat.onBeforeCompile(s as never, undefined as never);
    expect(s.vertexShader).toContain('vHangs = (modelMatrix * hangs).xyz');
    expect(s.fragmentShader).toContain('discard;');
    // (Not a post: of that there was a stump left, with a light over it.)
    expect(s.vertexShader).toContain('vStays = aWhole;');
    expect(s.fragmentShader).toContain('vStays < 0.5');
    // (Two that do different things stay two programs.)
    const plain = new MeshLambertMaterial();
    const own = new MeshLambertMaterial();
    own.onBeforeCompile = (shader) => void (shader.vertexShader += '// its own');
    expect(seeUnder(own).customProgramCacheKey()).not.toBe(seeUnder(plain).customProgramCacheKey());
    // (What it was before is still in there.)
    expect(s.fragmentShader).toContain('vLit * 0.350');
    const over = () => s.uniforms.uOver!.value;
    lookPast(1, 2, 3, 0.5, true);
    expect(over()).toBe(1);
    // Not behind a counter, nor at the wheel, nor from the map.
    lookPast(1, 2, 3, 0.5);
    expect(over()).toBe(0);
    lookPast(1, 2, 3, 0.5, true);
    lookPastNobody();
    expect(over()).toBe(0);
  });
});
