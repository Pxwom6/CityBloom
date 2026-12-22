import { describe, expect, it } from 'vitest';
import { noticeSpot } from '../src/ui/menus/notices';

describe('a notice over a menu screen', () => {
  // A screen as wide as `left`–`right`, its lid at the top with the name ending at `from`, its foot at `foot`.
  const screen = (left: number, right: number, from: number, to: number, foot: number) => ({
    left,
    right,
    lid: { top: 16, bottom: 92, from, to },
    foot,
  });

  it('stands beside the screen where the window has room, by the town', () => {
    expect(noticeSpot(1280, 800, 16, screen(90, 794, 300, 794, 700))).toMatchObject({
      top: 'auto',
      right: '16px',
      bottom: '16px',
      maxWidth: '416px',
    });
  });

  it('else on the empty end of its lid, no wider than that', () => {
    // New city on a laptop: its name ends at 410 px, the lid at 1146.
    const at = noticeSpot(1280, 800, 16, screen(90, 1146, 410, 1146, 720));
    expect(at).toMatchObject({ top: '16px', bottom: 'auto', right: '150px', maxWidth: '464px' });
    expect(1280 - 150 - 464).toBeGreaterThan(410);
  });

  it('else just above the buttons at its foot: a phone, or a lid with something at its end', () => {
    expect(noticeSpot(390, 664, 16, screen(8, 382, 200, 382, 480))).toMatchObject({
      top: 'auto',
      bottom: `${664 - 480 + 6}px`,
      maxWidth: '350px',
    });
    // Play with friends in a smaller window: you, at the right of its lid.
    expect(noticeSpot(1160, 800, 16, screen(81, 977, 451, 760, 692)).bottom).toBe('114px');
  });
});
