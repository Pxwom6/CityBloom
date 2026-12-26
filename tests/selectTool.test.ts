import { describe, expect, it, vi } from 'vitest';
import type { Game } from '../src/game';
import { SelectTool } from '../src/tools/selectTool';
import type { ToolPointer } from '../src/tools/tool';

const at = (x: number, y: number, type: 'mouse' | 'touch' = 'mouse'): ToolPointer =>
  ({ clientX: x, clientY: y, button: 0, type, ground: { x, z: y } }) as unknown as ToolPointer;

describe('a click on the map with no tool out', () => {
  // A road under everything, and Malik, whose name is over it from 100 to 160 px across.
  const road = { kind: 'road', id: 7 };
  const malik = { kind: 'walker', id: 41 };
  const page = () => {
    const select = vi.fn();
    const canvas = { style: { cursor: '' } };
    const game = {
      select,
      selectByTouch: select,
      selected: null,
      setHint: () => {},
      life: { people: { tagAt: (x: number) => (x >= 100 && x <= 160 ? malik : null) } },
      // (The flag of something under the hill, further along the road.)
      dig: { hit: (x: number) => x > 400 },
      renderer: { canvas, pick: () => road, pickNear: () => road },
    } as unknown as Game;
    return { tool: new SelectTool(game), select, canvas };
  };

  it('on a resident’s name is on the resident, by mouse or finger, and beside it on what is there', () => {
    for (const type of ['mouse', 'touch'] as const) {
      const { tool, select } = page();
      for (const x of [130, 300]) {
        tool.pointerDown(at(x, 50, type));
        tool.pointerUp(at(x, 50, type));
      }
      expect(select.mock.calls.map((c) => c[0])).toEqual([malik, road]);
    }
  });

  it('on the flag of something under the hill is on the flag', () => {
    for (const type of ['mouse', 'touch'] as const) {
      const { tool, select, canvas } = page();
      tool.pointerMove(at(420, 50, type));
      expect(canvas.style.cursor).toBe(type === 'mouse' ? 'pointer' : '');
      tool.pointerDown(at(420, 50, type));
      tool.pointerUp(at(420, 50, type));
      expect(select.mock.calls[0]![0]).toEqual({ kind: 'dig', id: 0 });
    }
  });

  it('shows a hand over the name, and not once another tool is taken out', () => {
    const { tool, canvas } = page();
    tool.pointerMove(at(130, 50));
    expect(canvas.style.cursor).toBe('pointer');
    tool.pointerMove(at(300, 50));
    expect(canvas.style.cursor).toBe('');
    tool.pointerMove(at(130, 50));
    tool.deactivate();
    expect(canvas.style.cursor).toBe('');
  });
});
