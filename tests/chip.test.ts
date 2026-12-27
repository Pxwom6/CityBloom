import type { WebGLRenderer } from 'three';
import { describe, expect, it } from 'vitest';
import { GraphicsTaken, bootProblem } from '../src/client/bootProblem';
import { takeChip } from '../src/render/chip';

/** A page's canvas, and how often another has taken its place. */
function page() {
  const p = { now: null as unknown as HTMLCanvasElement, fresh: 0 };
  const canvas = (n: number): HTMLCanvasElement =>
    ({
      n,
      cloneNode: () => canvas(n + 1),
      replaceWith(o: HTMLCanvasElement) {
        expect(p.now, 'the one on the page').toBe(this);
        p.now = o;
        p.fresh++;
      },
    }) as unknown as HTMLCanvasElement;
  p.now = canvas(0);
  return p;
}
/** three, which finds the chip as `chip` says at each try: there, gone as it asks or as it is done, none at all, or not to its liking. */
type Chip = 'there' | 'gone' | 'late' | 'none' | 'broken';
function three(...chip: Chip[]) {
  const seen = { asked: 0, thrown: 0 };
  const make = (canvas: HTMLCanvasElement) => {
    const how = chip[Math.min(seen.asked++, chip.length - 1)]!;
    canvas.getContext = (() => (how === 'none' ? null : { isContextLost: () => how !== 'broken' })) as never;
    if (how === 'broken') throw new TypeError('x is not a function');
    if (how === 'gone') throw new TypeError("null is not an object (evaluating 'glVersion.indexOf')");
    if (how === 'none') throw new Error('THREE.WebGLRenderer: Error creating WebGL context.');
    return {
      domElement: canvas,
      getContext: () => ({ isContextLost: () => how === 'late' }),
      dispose: () => seen.thrown++,
    } as unknown as WebGLRenderer;
  };
  return { seen, make };
}
const TRIES = [0, 1, 1, 1];

describe('the graphics a city opens with', () => {
  it('are asked for once where they are there', async () => {
    const [p, t] = [page(), three('there')];
    expect((await takeChip(p.now, TRIES, t.make)).domElement).toBe(p.now);
    expect([t.seen.asked, p.fresh]).toEqual([1, 0]);
  });

  it('taken away while three.js is made, or as it is done, are asked for again on a fresh canvas', async () => {
    for (const how of ['gone', 'late'] as const) {
      const [p, t] = [page(), three(how, how, 'there')];
      expect((await takeChip(p.now, TRIES, t.make)).domElement).toBe(p.now);
      expect([t.seen.asked, p.fresh, t.seen.thrown]).toEqual([3, 2, how === 'late' ? 2 : 0]);
    }
  });

  it('that never stay: the loading screen says what may help', async () => {
    const t = three('gone');
    const err: unknown = await takeChip(page().now, TRIES, t.make).catch((e: unknown) => e);
    expect(t.seen.asked).toBe(TRIES.length);
    expect(err).toBeInstanceOf(GraphicsTaken);
    expect(bootProblem(err)).toMatch(/Close some other tabs/);
    // (And the crash report says what came of it.)
    expect((err as Error).message).toContain('glVersion.indexOf');
  });

  it('that are there, with something else wrong: that is what is told, at once', async () => {
    const t = three('broken');
    await expect(takeChip(page().now, TRIES, t.make)).rejects.toThrow('x is not a function');
    expect(t.seen.asked).toBe(1);
  });

  it('that this browser hasn’t got: it says so, and soon', async () => {
    const t = three('none');
    const err: unknown = await takeChip(page().now, TRIES, t.make).catch((e: unknown) => e);
    expect(t.seen.asked).toBe(2);
    expect(bootProblem(err)).toMatch(/can’t draw 3D/);
  });
});
