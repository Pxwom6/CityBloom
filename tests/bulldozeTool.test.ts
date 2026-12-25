import { describe, expect, it } from 'vitest';
import type { Game } from '../src/game';
import { BulldozeTool } from '../src/tools/bulldozeTool';
import type { ToolHint, ToolPointer, ToolQuestion } from '../src/tools/tool';

describe('the bulldozer over a stop', () => {
  /** A bus stop and a tram stop side by side, as they may stand. */
  const stops = new Map([
    [1, { id: 1, x: 100, z: 0, tram: false }],
    [2, { id: 2, x: 104, z: 0, tram: true }],
  ]);
  const quiet: object = new Proxy({}, { get: () => () => undefined });

  it('says which of the two would go, by mouse and by finger', async () => {
    const seen = { hint: null as ToolHint | null, question: null as ToolQuestion | null };
    const game = {
      world: { stops, stopAt: (x: number) => stops.get(x < 102 ? 1 : 2) },
      renderer: { ghost: quiet, pick: () => null, pickNear: () => null },
      client: { preview: () => Promise.resolve({ ok: true, cost: -100 }) },
      tools: { activeId: 'bulldoze' },
      setHint: (h: ToolHint | null) => void (seen.hint = h),
      ask: (q: ToolQuestion) => void (seen.question = q),
    };
    const tool = new BulldozeTool(game as unknown as Game);
    const at = (x: number) => ({ clientX: x, clientY: 0, ground: { x, z: 0 }, button: 0 }) as ToolPointer;
    const said = async (x: number) => {
      tool.pointerMove(at(x));
      await Promise.resolve();
      const h = seen.hint!.text;
      tool.tap(at(x));
      await Promise.resolve();
      return [h, seen.question!.text];
    };
    expect(await said(100)).toEqual(['Remove bus stop · refund $100', 'Clear this bus stop? Refund $100.']);
    expect(await said(104)).toEqual(['Remove tram stop · refund $100', 'Clear this tram stop? Refund $100.']);
  });
});
