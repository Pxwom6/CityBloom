/** The number a brush stroke carries: the sim makes one undo step of the edits that share one. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { checkCommand } from '../src/sim/commandCheck';
import type { Vec2 } from '../src/sim/geom';
import { DragPath, ROOM_AHEAD_MS, ROOM_GAP_MS, STROKE_MOST } from '../src/tools/strokes';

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

describe('a drag on its way to the city', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());
  const at = (x: number): Vec2 => ({ x, z: 0 });
  const rig = (shared: boolean, commands = 1) => {
    const sent: number[][] = [];
    const path = new DragPath(
      () => shared,
      (points) => {
        sent.push(points.map((p) => p.x));
        return commands;
      },
    );
    return { path, sent };
  };

  it('goes step by step alone', () => {
    const { path, sent } = rig(false);
    path.start(at(0));
    path.to(at(1));
    path.to(at(2));
    path.end();
    expect(sent).toEqual([[0], [0, 1], [1, 2]]);
  });

  it('is gathered in a shared city, and joined up: nothing is left out and nothing sent after its end', () => {
    const { path, sent } = rig(true, 2);
    path.start(at(0));
    // As it is drawn at first.
    const first = ROOM_AHEAD_MS / ROOM_GAP_MS / 2;
    let x = 0;
    while (sent.length <= first) path.to(at(++x));
    const n = sent.length;
    expect(sent.at(-1)).toEqual([x - 1, x]);
    path.to(at(x + 1));
    path.to(at(x + 2));
    expect(sent).toHaveLength(n);
    // (Two commands went each time: twice the wait.)
    vi.advanceTimersByTime(2 * ROOM_GAP_MS + 1);
    expect(sent.slice(n)).toEqual([[x, x + 1, x + 2]]);
    path.to(at(x + 3));
    path.end();
    expect(sent.at(-1)).toEqual([x + 2, x + 3]);
    vi.advanceTimersByTime(20 * ROOM_GAP_MS);
    expect(sent).toHaveLength(n + 2);
    // The next stroke has nothing to do with the last.
    path.start(at(500));
    expect(sent.at(-1)).toEqual([500]);
  });

  it('never has more points than a room takes', () => {
    const { path, sent } = rig(true);
    path.start(at(0));
    for (let i = 1; i <= 200; i++) path.to(at(i));
    path.end();
    expect(Math.max(...sent.map((l) => l.length))).toBeLessThanOrEqual(STROKE_MOST);
    expect(new Set(sent.flat()).size).toBe(201);
  });
});
