import { describe, expect, it } from 'vitest';
import { CIVIC } from '../src/data/civic';
import { brush, commandShape, doing, shapeBox } from '../src/net/shapes';
import { parseClientMsg } from '../relay/protocol';

/** What a friend's tool looks like to the others in a room (M31, and City Life's new ones). */
describe('a friend’s tool on the map', () => {
  it('a long stroke is shown from end to end, in as many circles as a room takes', () => {
    const points = Array.from({ length: 64 }, (_, k) => ({ x: 100 + k * 10, z: 200 }));
    const s = brush(points, 32);
    expect(s.circles).toHaveLength(8);
    expect(s.circles![0]).toEqual([100, 200, 32]);
    expect(s.circles![7]).toEqual([730, 200, 32]);
    expect(shapeBox(s)).toEqual([68, 168, 762, 232]);
    const cmd = { type: 'paintBeach', on: true, area: { kind: 'brush', points, radius: 32 } } as const;
    expect(commandShape({ ...cmd, area: { ...cmd.area, points: [...points] } })).toEqual(s);
    // The room lets it through (a shape it can't read would close the connection).
    expect(
      parseClientMsg(JSON.stringify({ t: 'here', at: [100, 200], tool: 'beach', ghost: s })),
    ).toMatchObject({
      ghost: s,
    });
    expect(brush([{ x: 1, z: 2 }], 8)).toEqual({ circles: [[1, 2, 8]] });
  });

  it('is named by what this page knows, never by what was sent', () => {
    expect(doing('place:ferrypier')).toBe('ferry pier');
    expect(doing('beach')).toBe('beach');
    for (const t of ['select', 'ping', '', 'place', 'place:hello there', 'constructor', 'place:toString'])
      expect(doing(t), t).toBeNull();
    // Every building's name fits in what a room takes.
    for (const id of CIVIC.keys())
      expect(parseClientMsg(JSON.stringify({ t: 'here', at: null, tool: `place:${id}` })), id).not.toBeNull();
  });
});
