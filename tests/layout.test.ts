import { describe, expect, it } from 'vitest';
import {
  barsClass,
  besideClass,
  moreOf,
  tipShift,
  topbarFolds,
  topbarRows,
  widthClass,
} from '../src/ui/layout';
import { noticeSpot } from '../src/ui/menus/notices';

describe('interface size classes', () => {
  it('sorts a window by its width in scaled rem', () => {
    expect([59.9, 60, 67.9, 68, 77.9, 78].map(widthClass)).toEqual(['xs', 's', 's', 'm', 'm', 'l']);
  });

  it('wraps the toolbar below the width its buttons need, and tightens a scenario top bar below 90 rem', () => {
    // 1160 px at the normal interface size: the toolbar is 70.7 rem of buttons plus margins.
    expect([59.9, 67.9, 72.4].map(barsClass)).toEqual(['compact', 'compact', 'compact']);
    expect([72.5, 77.9, 89.9].map(barsClass)).toEqual(['tight', 'tight', 'tight']);
    expect([90, 120].map(barsClass)).toEqual(['full', 'full']);
  });
});

describe('what stands beside the main menu', () => {
  it('goes by the window in scaled rem: a laptop at 140 % keeps its corner, a tablet and any phone don’t', () => {
    expect(besideClass(1280 / 16, false)).toBe('menu');
    expect(besideClass(1280 / (16 * 1.4), false)).toBe('menu');
    expect(besideClass(768 / 16, false)).toBe('none');
    expect(besideClass(1024 / (16 * 1.4), false)).toBe('none');
    // (A big phone held sideways at 80 % is wide enough in rem, but it's still a phone.)
    expect(besideClass(932 / (16 * 0.8), true)).toBe('none');
  });
});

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

describe('tooltip placement', () => {
  it('leaves a tooltip that fits where it is', () => {
    expect(tipShift(100, 300, 1280)).toBe(0);
    expect(tipShift(8, 300, 1280)).toBe(0);
    expect(tipShift(100, 1272, 1280)).toBe(0);
  });

  it('slides one that runs off the left edge right, and off the right edge left', () => {
    expect(tipShift(-17, 228, 1280)).toBe(25);
    expect(tipShift(1039, 1311, 1280)).toBe(-39);
    expect(tipShift(-145, 100, 1024)).toBe(153);
  });
});

describe('the top bar on a phone (F11)', () => {
  it('wraps onto two rows when one row would clip, sooner in a room', () => {
    // 390 px (a phone held upright) and 768 px (a tablet) at the normal interface size.
    expect(topbarRows(390 / 16, false)).toBe(true);
    expect(topbarRows(390 / 16, true)).toBe(true);
    expect(topbarRows(768 / 16, false)).toBe(false);
    expect(topbarRows(768 / 16, true)).toBe(true);
    expect(topbarRows(1280 / 16, true)).toBe(false);
  });
});

describe('the top bar folding when what it shows doesn’t fit (phase 5 checks)', () => {
  it('folds when its content passes the room it has, and unfolds only with room to spare', () => {
    // 1280 px window: room 1256 px. A war city's bar with a nuclear winter's badge: 1430 px.
    expect(topbarFolds(0, 1180, 1256, 0)).toBe(0);
    expect(topbarFolds(0, 1430, 1256, 0)).toBe(1);
    // Folded it is 1120 px; folding saved 310 px. The badge still there: it stays folded.
    expect(topbarFolds(1, 1120, 1256, 310)).toBe(1);
    // The winter over (the bar 890 px folded, 1200 unfolded): it unfolds.
    expect(topbarFolds(1, 890, 1256, 310)).toBe(0);
    // At the edge it doesn't flicker: 4 px short of the room is still folded.
    expect(topbarFolds(1, 1252 - 310, 1256, 310)).toBe(1);
  });

  it('is pinched when folding is not enough, and comes back a step at a time', () => {
    // 1100 px window: room 1076 px, the bar always folded there. $21,815,643 and a bomb's chip: 1160 px.
    expect(topbarFolds(0, 1160, 1076, 0)).toBe(1);
    expect(topbarFolds(1, 1160, 1076, 0)).toBe(2);
    // Pinched it is 850 px (310 px saved): it stays so while the chip is there, and there is no more to fold.
    expect(topbarFolds(2, 850, 1076, 310)).toBe(2);
    expect(topbarFolds(2, 1100, 1076, 310)).toBe(2);
    // The bomb stopped: back to folded, then to the full bar where that fits.
    expect(topbarFolds(2, 740, 1076, 310)).toBe(1);
    expect(topbarFolds(1, 1050, 1076, 0)).toBe(0);
  });
});

describe("a row that scrolls sideways says which way it has more (a phone's tool options)", () => {
  it('nothing when it all fits, give or take a few pixels', () => {
    expect(moreOf(0, 390, 390)).toBe('');
    expect(moreOf(0, 390, 393)).toBe('');
  });
  it('the end at first, both ways in the middle, the start at the end', () => {
    expect(moreOf(0, 390, 900)).toBe('end');
    expect(moreOf(200, 390, 900)).toBe('both');
    expect(moreOf(510, 390, 900)).toBe('start');
    expect(moreOf(507, 390, 900)).toBe('start');
  });
});
