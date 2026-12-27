import { PerspectiveCamera, Vector3 } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { DigClient } from '../src/client/dig';
import type { ClientWorld } from '../src/client/world';
import { DIG } from '../src/data/dig';
import type { Game } from '../src/game';
import { DigEffects } from '../src/render/dig/show';
import { pitModel } from '../src/render/dig/pit';
import type { LifeFrame } from '../src/render/life';
import { GameRenderer } from '../src/render/renderer';
import { Tops } from '../src/render/tops';

/**
 * Whoever points at a town with a flag in it (docs/plans/the-dig.md) means the flag right on it, and beside it only where
 * there is nothing else: a house next to one is the house, from near by and from high up.
 */

const [W, H] = [844, 390];
interface House {
  id: number;
  x: number;
  y: number;
  z: number;
  half: number;
}

/** A flag at 0, 0 on a plain, a road along z = −30, one house, and somebody who looks from so far off, so steeply. */
function view(house: Omit<House, 'id' | 'y'>, far: number, tilt = 0.75) {
  const b: House = { id: 9, y: 0, ...house };
  const at = (x: number, z: number) => (Math.abs(x - b.x) < b.half && Math.abs(z - b.z) < b.half ? b : null);
  const world = {
    civics: new Map(),
    buildings: new Map([[9, b]]),
    ground: { h: () => 0, holes: [], bare: null },
    stats: { tick: 0 },
    on: () => undefined,
    onCivics: () => undefined,
    buildingAt: at,
    civicAt: () => null,
    beachAt: () => null,
    heightAt: () => 0,
    net: {
      nearestSegment: (p: { z: number }) => ({ seg: 4, d: Math.abs(p.z + 30) }),
      halfWidth: () => 6,
    },
  };
  const camera = new PerspectiveCamera(40, W / H, 1, 5000);
  camera.position.set(0, Math.sin(tilt) * far, -Math.cos(tilt) * far);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld(true);
  const effects = new DigEffects(world as unknown as ClientWorld, { terrain: {}, civics: { redraw: vi.fn() } } as never, 'phone'); // prettier-ignore
  effects.look({ x: 0, z: 0, angle: 0, side: 1 });
  effects.update({ time: 1, tick: 1, camera, night: 0, pxPerMetre: 600, distance: far } as unknown as LifeFrame); // prettier-ignore
  const ground = (x: number, y: number) => {
    const way = new Vector3((x / W) * 2 - 1, 1 - (y / H) * 2, 0.5).unproject(camera).sub(camera.position);
    return way.y < 0 ? camera.position.clone().addScaledVector(way, -camera.position.y / way.y) : null;
  };
  const renderer = {
    ...{ canvas: { getBoundingClientRect: () => ({ left: 0, top: 0, width: W, height: H }) }, camera, world },
    controller: { screenToGround: ground },
    buildings: { heights: new Map([[9, 22]]) },
    civics: { heights: new Map(), topAt: () => 0 },
    pedestrians: { walkerAt: () => null },
    traffic: { carAt: () => null },
    transit: { stopAt: () => null },
    life: { park: { at: () => null } },
    dig: { effects, flag: null },
    pick: (x: number, y: number) => GameRenderer.prototype.pick.call(renderer as never, x, y),
  };
  const client = new DigClient({ world, renderer } as unknown as Game);
  client.spot = { x: 0, z: 0, angle: 0, side: 1, cost: 5_000 } as DigClient['spot'];
  const screen = (x: number, y: number, z: number): [number, number] => {
    const p = new Vector3(x, y, z).project(camera);
    return [((p.x + 1) / 2) * W, ((1 - p.y) / 2) * H];
  };
  const { group, cloth } = (effects as unknown as { flag: { group: DigEffects['group']; cloth: DigEffects['group'] } }).flag; // prettier-ignore
  /** Its pole, so far up; and the middle of its cloth. */
  const pole = (up: number) => screen(...group.localToWorld(new Vector3(0.05 * up, 4.5 * up, 0)).toArray());
  const flying = () => screen(...cloth.localToWorld(new Vector3(1, 0, 0)).toArray());
  const what = (x: number, y: number) => renderer.pick(x, y)?.kind ?? null;
  const flagOff = (x: number, y: number) => effects.flagOff(x, y, W, H)!.px;
  return { client, pole, flying, what, screen, flagOff };
}

describe('a flag with a house beside it', () => {
  // (From near by, as one plays, and from high up, where the flag is drawn many times its size.)
  it.each([90, 260, 700, 1600])('is not what a tap on the house means, %d m off', (far) => {
    for (const [x, z] of [
      [24, 0],
      [-26, 8],
      [3, 30],
      [0, -22],
    ] as const) {
      const v = view({ x, z, half: 11 }, far);
      let [house, near] = [0, 0];
      for (let px = 0; px < W; px += 3)
        for (let py = 0; py < H; py += 3) {
          if (v.what(px, py) !== 'building') continue;
          house++;
          const off = Math.min(...[0, 0.25, 0.5, 0.75, 1].map((t) => Math.hypot(px - v.pole(t)[0], py - v.pole(t)[1]))); // prettier-ignore
          if (off < 40) near++;
          for (const touch of [true, false]) {
            if (!v.client.hit(px, py, touch)) continue;
            // It is the flag's only right on the flag, and only where the house stands behind it.
            const f = v.flagOff(px, py);
            expect(f, `${x}, ${z}: ${px}, ${py}`).toBeLessThanOrEqual(touch ? 7 : 4);
            expect(z, `${px}, ${py} is the house before it`).toBeGreaterThan(-20);
          }
        }
      expect(house, `${x}, ${z}`).toBeGreaterThan(3);
      if (far > 200 && far < 800) expect(near, `${x}, ${z}`).toBeGreaterThan(3);
    }
  });

  it.each([90, 260, 700, 1600])('is what a tap right on it means, whatever is behind it, %d m off', (far) => {
    for (const z of [0, 30]) {
      const v = view({ x: z ? 3 : 24, z, half: 11 }, far);
      for (const touch of [true, false]) {
        for (const up of [0.1, 0.5, 0.9]) expect(v.client.hit(...v.pole(up), touch), `pole ${up}`).toBe(true);
        expect(v.client.hit(...v.flying(), touch)).toBe(true);
      }
    }
  });

  it('has the bare ground round it for a finger, and a little of it for a mouse, but not a road', () => {
    const v = view({ x: 60, z: 40, half: 8 }, 260);
    const [x, y] = v.pole(0);
    expect(v.what(x - 30, y)).toBeNull();
    expect([v.client.hit(x - 30, y, true), v.client.hit(x - 30, y, false)]).toEqual([true, false]);
    expect([v.client.hit(x - 14, y, true), v.client.hit(x - 14, y, false)]).toEqual([true, true]);
    expect(v.client.hit(x - 70, y, true)).toBe(false);
    // The road before it, within a finger's reach of its foot.
    const w = view({ x: 60, z: 40, half: 8 }, 700);
    const [fx, fy] = w.screen(-1, 0, -28);
    expect(w.what(fx, fy)).toBe('road');
    expect(Math.hypot(fx - w.pole(0)[0], fy - w.pole(0)[1])).toBeLessThan(40);
    expect(w.client.hit(fx, fy, true)).toBe(false);
  });
});

describe('a pit', () => {
  it('is as high as what stands there, for whoever points past it at the houses behind', () => {
    for (const state of [1, 2, 3, 4]) {
      const m = pitModel(state, () => undefined);
      const tops = new Tops(m, DIG.w, DIG.d);
      expect(m.height).toBeGreaterThan(3);
      // Along the back of its lot there is a lamp or two, and nothing else.
      const back = Array.from({ length: 24 }, (_, k) => tops.at(-23 + k * 2, DIG.d / 2 - 0.5));
      expect(back.filter((y) => y > 0.5).length, `state ${state}`).toBeLessThan(5);
      expect(Math.max(...Array.from({ length: 480 }, (_, k) => tops.at(-23 + (k % 24) * 2, -19 + Math.floor(k / 24) * 2)))).toBeCloseTo(m.height, 1); // prettier-ignore
    }
  });
});
