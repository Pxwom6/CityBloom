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

describe('the bulldozer over the High Street', () => {
  it('asks a mouse too before a piece of it goes, and the question waits for the mouse to get there', async () => {
    const quiet: object = new Proxy({}, { get: () => () => undefined });
    const asked: ToolQuestion[] = [];
    const cleared: number[] = [];
    const hints: string[] = [];
    const game = {
      world: {
        stopAt: () => undefined,
        netState: { segments: new Map([[5, { id: 5 }], [6, { id: 6, high: 2 }]]) }, // prettier-ignore
        net: {
          nearestSegment: ({ x }: { x: number }) => ({ seg: x < 50 ? 5 : 6, d: 0 }),
          halfWidth: () => 6,
          curve: () => ({ length: 40, pointAt: (s: number) => ({ x: s, z: 0 }) }),
        },
      },
      renderer: { ghost: quiet, pick: () => null, pickNear: () => null },
      client: { preview: () => Promise.resolve({ ok: true, cost: -100 }) },
      tools: { activeId: 'bulldoze' },
      question: null as ToolQuestion | null,
      notify: () => {},
      act: (c: { target: { id: number } }) => {
        cleared.push(c.target.id);
        return Promise.resolve({ ok: false });
      },
      setHint: (h: ToolHint | null) => void (h && hints.push(h.text)),
      ask(q: ToolQuestion) {
        this.question = q;
        asked.push(q);
      },
    };
    const tool = new BulldozeTool(game as unknown as Game);
    const at = (x: number) =>
      ({ clientX: x, clientY: 0, ground: { x, z: 0 }, button: 0, type: 'mouse' }) as ToolPointer;
    tool.pointerDown(at(10));
    expect(cleared).toEqual([5]);
    tool.pointerMove(at(90));
    await Promise.resolve();
    expect(hints.at(-1)).toBe('Bulldoze a piece of your High Street · refund $100');
    tool.pointerDown(at(90));
    await Promise.resolve();
    expect(cleared).toEqual([5]);
    expect(asked).toHaveLength(1);
    expect(asked[0]!.text).toBe('Clear this piece of your High Street? Refund $100.');
    // On its way to the button.
    tool.pointerMove(at(70));
    tool.pointerMove(at(20));
    expect(game.question).toBe(asked[0]);
    asked[0]!.onYes();
    expect(cleared).toEqual([5, 6]);
    // Pressed somewhere else instead, that is what is meant.
    tool.pointerDown(at(90));
    await Promise.resolve();
    expect(game.question).toBe(asked[1]);
    tool.pointerDown(at(10));
    expect(game.question).toBeNull();
    expect(cleared).toEqual([5, 6, 5]);
  });
});
