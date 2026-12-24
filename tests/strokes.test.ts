/** The number a brush stroke carries: the sim makes one undo step of the edits that share one. */
import { describe, expect, it, vi } from 'vitest';
import { checkCommand } from '../src/sim/commandCheck';

/** A page just opened. */
const page = async () => {
  vi.resetModules();
  return (await import('../src/tools/strokes')).nextStroke;
};

describe('brush strokes', () => {
  it('are numbered one after another', async () => {
    const next = await page();
    const first = next();
    expect([next(), next()]).toEqual([first + 1, first + 2]);
  });

  it('never carry on an earlier visit\u2019s numbers: a weekly challenge replays both visits as one', async () => {
    const seen = new Set<number>();
    for (let visit = 0; visit < 20; visit++) {
      const next = await page();
      for (let i = 0; i < 50; i++) seen.add(next());
    }
    expect(seen.size).toBe(1000);
  });

  it('are numbers a room takes', async () => {
    const stroke = (await page())();
    const area = { kind: 'brush', points: [{ x: 0, z: 0 }], radius: 20 };
    expect(checkCommand({ type: 'zone', zone: 'R', area, stroke })).not.toHaveProperty('problem');
  });
});
