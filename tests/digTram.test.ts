import { Color, InstancedMesh, PerspectiveCamera } from 'three';
import { describe, expect, it, vi } from 'vitest';
import { PUSH_WORDS } from '../src/data/digs/tram';
import { floorAt } from '../src/render/dig/pit';
import type { DigEffects } from '../src/render/dig/show';
import { TramShow } from '../src/render/dig/tram';
import { figures, TRAM_HALF } from '../src/render/dig/tramShape';
import { Soup } from '../src/render/dig/soup';
import { tram } from '../src/street/dig/tram';
import type { FindPlay } from '../src/street/dig/find';
import type { StreetHost } from '../src/street/parts';

/** The 8:14 under the hill (docs/plans/the-dig.md): wound up on to its rails, rung for, eaten in, and rocked by two. */

const AT = { x: 0, y: 0, z: 0, yaw: 0 };
const camera = new PerspectiveCamera();
const play = (show: TramShow) => {
  const said: string[] = [];
  const did: number[] = [];
  const street = {
    say: (t: string) => said.push(t),
    sound: () => null,
    sounds: { play: vi.fn() },
    game: { mates: { here: { did: (p: number) => did.push(p) } }, drawNow: vi.fn() },
  } as unknown as StreetHost;
  const it = tram.play!(street, { find: show } as unknown as DigEffects, () => null) as FindPlay;
  const frame = (me = { x: 0, y: 0, z: 0 }, dt = 0.05) => {
    show.lookFrom(me);
    show.update(dt, camera);
    it.frame(dt, { show, at: AT, camera, me, friends: [], busy: false });
  };
  frame();
  return { it, said, did, frame };
};
const END = { driver: { x: 2 - TRAM_HALF - 0.6, z: 10.5 }, back: { x: 2 + TRAM_HALF + 0.6, z: 10.5 } };

describe('the 8:14', () => {
  it('goes up a corner at a time as it is wound, down again when let go, and is ready with the fourth', () => {
    const show = new TramShow(4, 0, 'high');
    const [body] = show.group.children;
    const settle = () => {
      for (let k = 0; k < 90; k++) show.update(1 / 30, camera);
      return body!.position.y;
    };
    const low = settle();
    show.wind(0, 1);
    const held = settle();
    expect(held).toBeGreaterThan(low + 0.1);
    show.wind(0, 0);
    expect(settle()).toBeCloseTo(low, 1);
    for (const free of [1, 3, 7]) {
      show.set(free);
      settle();
      expect(show.ready).toBe(false);
      expect(Math.abs(body!.rotation.x) + Math.abs(body!.rotation.z)).toBeGreaterThan(0.01);
    }
    show.set(15);
    expect(settle()).toBeCloseTo(-4, 1);
    expect(show.ready).toBe(true);
    expect(Math.abs(body!.rotation.x) + Math.abs(body!.rotation.z)).toBeLessThan(0.01);
    show.dispose();
  });

  it('says when it goes the right way round, from the road and from behind', () => {
    // (The 4 has its long stroke on the right of whoever reads it: on the road that is where x is less.)
    for (const side of [-1, 1] as const) {
      const s = new Soup();
      figures(s, '4', [0, 0, 0], [side, 0, 0], [0, 0, side], 5, new Color('#fff'));
      const tall = Array.from({ length: s.triangles }, (_, t) => s.pos.slice(t * 9, t * 9 + 9)).filter(
        (p) => Math.max(p[1]!, p[4]!, p[7]!) - Math.min(p[1]!, p[4]!, p[7]!) > 4,
      );
      expect(tall.length).toBeGreaterThan(0);
      for (const p of tall) expect(Math.sign(p[0]! + p[3]! + p[6]!)).toBe(side);
    }
  });

  it('has something to do at the bell, at the lunch and at both ends, and tells friends of it', () => {
    const show = new TramShow(4, 15, 'phone');
    const { it: p, said, did, frame } = play(show);
    expect(p.offer!({ x: 2, z: 4 })).toBeNull();
    for (const [at, label] of [
      [END.driver, 'Push'],
      [END.back, 'Push'],
    ] as const) {
      const o = p.offer!(at);
      expect(o?.label).toBe(label);
      o!.go();
    }
    const labels = new Set<string>();
    for (let x = -12; x < 16; x += 0.5)
      for (let z = 7; z < 14; z += 0.5) {
        const o = p.offer!({ x, z });
        if (o) labels.add(o.label);
      }
    expect([...labels].sort()).toEqual(['Bite', 'Push', 'Ring']);
    frame();
    expect(new Set(did)).toEqual(new Set([2, 3]));
    expect(said).toContain(PUSH_WORDS.two);
    show.dispose();
  });

  it('rocks a little for one, and for two until the umbrellas pour out; they land in the pit and stay there', () => {
    const count = (two: boolean) => {
      const show = new TramShow(4, 15, 'high');
      const { it: p, said, frame } = play(show);
      let most = 0;
      for (let t = 0; t < 40; t += 0.05) {
        // (Each of them as often as a thumb does it, when it comes their way.)
        const n = Math.round(t / 0.05);
        if (n % 50 === 0) p.offer!(END.driver)!.go();
        if (two && n % 50 === 25) p.heard!({ id: 2, ...END.back, way: 0 }, 3);
        frame();
        most = Math.max(most, Math.abs(show.places()[0]!.x - (2 - 6.05)));
      }
      const { fallen } = show;
      const mesh = show.group.children.find(
        (o): o is InstancedMesh => o instanceof InstancedMesh && o !== show.clods.mesh,
      )!;
      for (let k = 0; k < mesh.count; k++) {
        const [x, z] = [mesh.instanceMatrix.array[k * 16 + 12]!, mesh.instanceMatrix.array[k * 16 + 14]!];
        expect(floorAt(4, x, z, 'tram'), `${x}, ${z}`).not.toBeNull();
      }
      show.lookFrom(null);
      expect(show.fallen).toBe(0);
      show.dispose();
      return { fallen, most, said };
    };
    const [one, both] = [count(false), count(true)];
    expect(one.fallen).toBeGreaterThan(0);
    expect(both.fallen).toBeGreaterThan(one.fallen * 2);
    expect(both.most).toBeGreaterThan(one.most * 1.3);
    expect(one.said).toContain(PUSH_WORDS.first);
    expect(one.said).not.toContain(PUSH_WORDS.two);
    expect(both.said).toContain(PUSH_WORDS.two);
  });

  it('has a sandwich that is never finished', () => {
    const show = new TramShow(4, 15, 'high');
    const seen = new Set<number>();
    for (let k = 0; k < 9; k++) {
      show.bite();
      seen.add(show.bites);
    }
    expect(seen.size).toBeGreaterThan(2);
    expect(Math.min(...seen)).toBe(1);
    show.dispose();
  });
});
