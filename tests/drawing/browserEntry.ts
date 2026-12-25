import { STARTS } from '../../src/builder/starts';
import { DRESSES } from '../../src/data/dress';
import type { BakedModel } from '../../src/models/baked';
import { makeDesign } from '../../src/models/kit/design';
import type { ModelData } from '../../src/render/assets/builder';
import { buildHandModel } from '../../src/render/assets/handmade';
import { RECORD, stand } from '../../src/render/dress/afar';
import { dressing, fromAfar } from '../../src/render/dress/sets';
import { appendModel, Arrays, casterVertices } from '../../src/render/modelMerge';

/**
 * A city's worth of blocks of buildings put together as the game does it, one after another, and a hash of every
 * number in them (e2e-xb/drawing.spec.ts: the same in every browser as in Node). It has to go on for long: a
 * browser makes the code fast only once it has run a while, and Safari 26 made it wrong.
 */
export function blocksOfBuildings(blocks: number): { looks: number; bad: number; hash: string } {
  const looks = STARTS.flatMap(({ recipe: r }, i): ModelData[] => {
    const m = buildHandModel(makeDesign(r, { kind: 'civic', def: 'landmark2', design: 1 }), {
      W: r.w,
      D: r.d,
      seed: i,
      lit: 0.6,
      mirror: i % 2 === 1,
      base: null,
    });
    return [m, m.far!, m.sky!];
  });
  if (!looks.some((m) => m.turning)) throw new Error('none of these looks has a part that turns');
  let [n, bad, h] = [0, 0, 0x811c9dc5];
  const add = (a: ArrayBufferView) => {
    const words = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
    for (let i = 0; i < words.length; i++) h = Math.imul(h ^ words[i]!, 0x01000193);
  };
  for (let b = 0; b < blocks; b++) {
    const list = Array.from({ length: 12 }, (_, i) => looks[(b * 5 + i * 7) % looks.length]!);
    const casters = list.reduce((s, m) => s + casterVertices(m), 0);
    const all = list.reduce((s, m) => s + m.pos.length / 3, 0);
    // (Mostly the city's blocks, sized beforehand; now and then a building site's, which grow.)
    const out = b % 6 === 5 ? new Arrays(true) : new Arrays(false, true, { casters, rest: all - casters });
    for (const m of list) {
      n++;
      const yaw = [0, Math.PI / 2, -Math.PI / 2, Math.PI][n % 4]!;
      // (On a slope a lot's base goes further down: part of what the engine got wrong.)
      const foot = n % 7 ? -5 : -6.25;
      // (Two in three with a row of the table of what turns, as clocks have in the city: one more loop over the look.)
      const row = n % 3 ? 1 + (n % 5000) : 0;
      appendModel(out, m, 100.5 + (n % 900), 10.25, 200 + (n % 700), yaw, false, undefined, n, foot, row);
    }
    const g = out.geometry();
    const pos = g.getAttribute('position').array;
    for (let i = 0; i < pos.length; i++) if (!Number.isFinite(pos[i]!)) bad++;
    // (Every number of each tenth block: a hash takes longer than the block.)
    if (b % 10 === 9) for (const k of ['position', 'face', 'paint', 'pane']) add(g.getAttribute(k).array);
  }
  return { looks: n, bad, hash: (h >>> 0).toString(16) };
}
(globalThis as unknown as { blocksOfBuildings: typeof blocksOfBuildings }).blocksOfBuildings =
  blocksOfBuildings;

/**
 * What designs are dressed up with: how many faces close up, how many records from afar, and a hash of where they are,
 * to the millimetre, as they are drawn (a hook found or a bulb hung differently in one browser would tell).
 */
export function dressedUp(designs: BakedModel[]): string[] {
  return designs.flatMap((m) =>
    DRESSES.map(({ id }, k) => {
      const one = { x: 0, z: 0, mirror: k % 2 === 1, joinPos: false, joinNeg: false };
      const of = [m, [one], m.id.startsWith('R') ? 'homes' : 'shops', id, k] as const;
      const near = dressing(...of);
      let h = 0x811c9dc5;
      const out = new Arrays(false);
      appendModel(out, near, 100, 10, 200, Math.PI / 2, false, undefined, 1);
      const g = out.geometry();
      const records = fromAfar(...of);
      const afar = new Float32Array(records.length);
      stand(afar, 0, { x: 100, y: 10, z: 200, yaw: Math.PI / 2, height: 0, records });
      for (const v of [...g.getAttribute('position').array, ...afar])
        h = Math.imul(h ^ Math.round(v * 1000), 0x01000193);
      for (const v of g.getAttribute('paint').array) h = Math.imul(h ^ v, 0x01000193);
      const count = `${near.pos.length / 9}/${afar.length / RECORD}`;
      return `${m.id} ${id} ${count} ${(h >>> 0).toString(16)}`;
    }),
  );
}
Object.assign(globalThis, { dressedUp });
