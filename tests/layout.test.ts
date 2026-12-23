import { describe, expect, it } from 'vitest';
import {
  bannerSpot,
  nameCut,
  barsClass,
  besideClass,
  clearSpot,
  moreOf,
  scrollFor,
  tipShift,
  topbarFolds,
  topbarRows,
  widthClass,
} from '../src/ui/layout';

describe('interface size classes', () => {
  it('sorts a window by its width in scaled rem', () => {
    expect([59.9, 60, 67.9, 68, 77.9, 78].map(widthClass)).toEqual(['xs', 's', 's', 'm', 'm', 'l']);
  });

  it('wraps the toolbar below the width its buttons need, and tightens the top bar below 96 rem', () => {
    // 1160 px at the normal interface size: the toolbar is 70.7 rem of buttons plus margins.
    expect([59.9, 67.9, 72.4].map(barsClass)).toEqual(['compact', 'compact', 'compact']);
    expect([72.5, 77.9, 95.9].map(barsClass)).toEqual(['tight', 'tight', 'tight']);
    expect([96, 120].map(barsClass)).toEqual(['full', 'full']);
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

describe('a milestone’s banner', () => {
  const box = (left: number, top: number, right: number, bottom: number) => ({ left, top, right, bottom });
  const panel = box(12, 76, 412, 700);
  const inspector = box(948, 76, 1268, 600);
  it('stands in the middle of the window, or of what the panels leave of it', () => {
    expect(bannerSpot(1280, 72, 480, 272, [], [])).toEqual({ left: 400, top: 72, width: 480 });
    // A panel as wide as this reaches the banner's place: it moves over by as much as it must.
    expect(bannerSpot(1280, 72, 480, 272, [panel], [])).toEqual({ left: 424, top: 72, width: 480 });
    // The inspector too: narrower, and clear of both.
    const at = bannerSpot(1100, 72, 480, 272, [panel, box(768, 76, 1088, 600)], [])!;
    expect(at).toEqual({ left: 424, top: 72, width: 332 });
    expect(bannerSpot(1280, 72, 480, 272, [inspector], [])).toEqual({ left: 400, top: 72, width: 480 });
  });
  it('goes under a warning that has the middle, and waits where there is no room for it', () => {
    expect(bannerSpot(1280, 72, 480, 272, [], [box(300, 72, 980, 108)])!.top).toBe(120);
    expect(bannerSpot(900, 72, 480, 272, [panel, box(568, 76, 888, 600)], [])).toBeNull();
  });
});

describe('the city’s name in the top bar', () => {
  it('counts as cut until all of it shows, but for one longer than most', () => {
    expect(nameCut(180, 180, 16)).toBe(0);
    expect(nameCut(62, 104, 16)).toBe(42);
    expect(nameCut(179.5, 180, 16)).toBe(0);
    // Forty letters are cut at any width: no buttons go for them.
    expect(nameCut(200, 330, 16)).toBe(0);
    expect(nameCut(100, 330, 16)).toBe(100);
    // A war city at 1280 px: its bar is as wide as it may be with the name cut, so it folds a step.
    expect(topbarFolds(0, 1256 + nameCut(62, 104, 16), 1256, 0)).toBe(1);
  });
});

describe('the top bar’s last step, for a phone held sideways (the polish update)', () => {
  it('drops the population only when a pinched bar still doesn’t fit, and only on a phone', () => {
    expect(topbarFolds(2, 700, 651, 60, 3)).toBe(3);
    expect(topbarFolds(3, 700, 651, 50, 3)).toBe(3);
    expect(topbarFolds(2, 700, 651, 60)).toBe(2);
    // One step a call, up and down.
    expect(topbarFolds(0, 700, 651, 0, 3)).toBe(1);
    expect(topbarFolds(3, 590, 651, 50, 3)).toBe(2);
    expect(topbarFolds(3, 600, 651, 50, 3)).toBe(3);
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

describe('a spot tapped on a phone comes out from under its sheet', () => {
  const screen = { width: 390, height: 664 };
  /** Upright: the map between the top bar (113) and the inspector (286). */
  const free = { left: 0, top: 113, right: 390, bottom: 286 };

  it('moves a spot under the sheet up beside it, no further than it must', () => {
    expect(clearSpot({ x: 200, y: 471 }, free, screen)).toEqual({ x: 200, y: 230 });
  });

  it('keeps it off the side of the screen and out from under the top bar', () => {
    expect(clearSpot({ x: 380, y: 471 }, free, screen)).toEqual({ x: 334, y: 230 });
    expect(clearSpot({ x: 200, y: 90 }, free, screen)).toEqual({ x: 200, y: 169 });
  });

  it('leaves what is in plain sight, and what is off the screen, alone', () => {
    expect(clearSpot({ x: 200, y: 200 }, free, screen)).toBeNull();
    // (Near a side of the screen, but nothing over it: the map doesn't jump about at every tap.)
    expect(clearSpot({ x: 25, y: 140 }, free, screen)).toBeNull();
    expect(clearSpot({ x: 200, y: 900 }, free, screen)).toBeNull();
    expect(clearSpot({ x: -1e6, y: -1e6 }, free, screen)).toBeNull();
  });

  it('stands in the middle of a strip too thin for its margins', () => {
    expect(clearSpot({ x: 200, y: 400 }, { ...free, bottom: 193 }, screen)).toEqual({ x: 200, y: 153 });
  });

  it('sideways, moves it left out from under the sheet', () => {
    const side = { left: 118, top: 60, right: 280, bottom: 375 };
    expect(clearSpot({ x: 416, y: 266 }, side, { width: 667, height: 375 })).toEqual({ x: 224, y: 266 });
  });
});

describe('a phone’s row of options', () => {
  it('scrolls just far enough for the one picked to stand clear of its faded ends', () => {
    // Six buttons in 390 px, the fourth (at 316, 74 wide) half under the fade.
    expect(scrollFor(0, 390, 560, 316, 74)).toBe(56);
    // In plain view it stays; near the start it comes back; and never past either end.
    expect(scrollFor(0, 390, 560, 120, 80)).toBe(0);
    expect(scrollFor(170, 390, 560, 0, 90)).toBe(0);
    expect(scrollFor(0, 390, 560, 480, 80)).toBe(170);
    expect(scrollFor(0, 390, 300, 200, 80)).toBe(0);
  });
});
