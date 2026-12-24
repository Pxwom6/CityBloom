import { describe, expect, it } from 'vitest';
import { StillMouse } from '../src/ui/stillMouse';

describe('a button that comes up under the mouse', () => {
  it('is not one the mouse came to: only a mouse that has moved is asking', () => {
    const m = new StillMouse();
    // A page just opened: the browser says the mouse is over a button, and nobody has moved it.
    expect(m.came({ x: 1030, y: 757 })).toBe(false);
    m.heard({ x: 1030, y: 757 });
    // A panel closed, and the button under it is now under the mouse.
    expect(m.came({ x: 1030, y: 757 })).toBe(false);
    expect(m.came({ x: 1030, y: 758 })).toBe(true);
  });
});
