import { describe, expect, it } from 'vitest';
import {
  ARROW,
  arrowAt,
  nameCut,
  barsClass,
  besideClass,
  clearSpot,
  moreOf,
  placeNear,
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

describe('a card beside what it asks about (the owner’s phone)', () => {
  // An iPhone held sideways: right of the tools, under the top bar.
  const free = { left: 176, top: 60, right: 854, bottom: 382 };
  const size = { width: 190, height: 84 };
  const inside = (p: { x: number; y: number }) =>
    p.x >= free.left && p.y >= free.top && p.x + size.width <= free.right && p.y + size.height <= free.bottom;
  const over = (p: { x: number; y: number }, s: { x: number; y: number }) =>
    s.x > p.x && s.x < p.x + size.width && s.y > p.y && s.y < p.y + size.height;
  const road = (a: { x: number; y: number }, b: { x: number; y: number }) =>
    Array.from({ length: 17 }, (_, k) => ({
      x: a.x + ((b.x - a.x) * k) / 16,
      y: a.y + ((b.y - a.y) * k) / 16,
    }));

  it('stands near the end of a road, off all of it, wherever the road runs', () => {
    for (const [a, b] of [
      [
        { x: 340, y: 200 },
        { x: 730, y: 255 },
      ],
      [
        { x: 730, y: 255 },
        { x: 340, y: 200 },
      ],
      [
        { x: 500, y: 90 },
        { x: 510, y: 370 },
      ],
      [
        { x: 200, y: 370 },
        { x: 840, y: 80 },
      ],
      [
        { x: 184, y: 70 },
        { x: 190, y: 64 },
      ],
    ] as const) {
      const spots = road(a, b);
      const p = placeNear(size, b, spots, free, []);
      expect(inside(p)).toBe(true);
      expect(
        spots.filter((s) => over(p, s)),
        JSON.stringify([a, b, p]),
      ).toEqual([]);
      const far = Math.hypot(
        Math.max(p.x - b.x, 0, b.x - p.x - size.width),
        Math.max(p.y - b.y, 0, b.y - p.y - size.height),
      );
      expect(far, JSON.stringify([a, b, p])).toBeLessThan(100);
    }
  });

  it('keeps off what else stands on the map, and inside the map even where there is too little of it', () => {
    const at = { x: 300, y: 150 };
    const card = { left: 184, top: 64, right: 430, bottom: 200 };
    const p = placeNear(size, at, [at], free, [card]);
    expect(p.x >= card.right || p.y >= card.bottom || p.x + size.width <= card.left).toBe(true);
    const tight = { left: 176, top: 60, right: 300, bottom: 120 };
    expect(placeNear(size, at, [at], tight, [])).toEqual({ x: 176, y: 60 });
  });
});

describe('the guide’s arrow', () => {
  const screen = { left: 62, top: 0, right: 812, bottom: 402 };
  /** A phone’s tools held sideways: two columns of buttons, 50 by 46. */
  const tools = Array.from({ length: 8 }, (_, k) => ({
    left: 66 + (k % 2) * 52,
    right: 116 + (k % 2) * 52,
    top: 190 + Math.floor(k / 2) * 48,
    bottom: 236 + Math.floor(k / 2) * 48,
  }));

  it('covers no other button: above the top row, beside the outer column, and not at all in the inner one', () => {
    for (const [k, b] of tools.entries()) {
      const others = tools.filter((o) => o !== b);
      const at = arrowAt(b, others, screen);
      if (k < 2) expect(at).toMatchObject({ way: 'down', y: b.top });
      else if (k % 2) expect(at).toMatchObject({ way: 'left', x: b.right });
      else expect(at).toBeNull();
    }
  });

  it('hangs under a button of the top bar, unless a card stands there', () => {
    const b = { left: 640, right: 684, top: 8, bottom: 52 };
    expect(arrowAt(b, [], screen)).toEqual({ x: 662, y: 52, way: 'up' });
    const card = { left: 500, right: 800, top: 56, bottom: 200 };
    const beside = { left: 590, right: 636, top: 8, bottom: 52 };
    const after = { left: 688, right: 734, top: 8, bottom: 52 };
    expect(arrowAt(b, [card, beside, after], screen)).toBeNull();
    expect(ARROW.along).toBeGreaterThan(20);
  });
});
