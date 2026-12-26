import { describe, expect, it } from 'vitest';
import { ScreenFit, boxOnShow, type ScreenSize } from '../src/client/screenSize';

/** A page whose size a test sets, and what the game was last fitted to. */
function page(w: number, h: number) {
  const at: ScreenSize = { w, h, ratio: 3 };
  let fitted: ScreenSize | null = null;
  const fit = new ScreenFit(
    (s) => (fitted = { ...s }),
    () => ({ ...at }),
  );
  return { at, fit, fitted: () => fitted };
}

describe('the game fits the screen it is on', () => {
  it('notices a turn nobody told it of at the next look, and does nothing while the size stays', () => {
    const p = page(402, 874);
    expect(p.fit.check()).toBe(true);
    expect(p.fit.check()).toBe(false);
    Object.assign(p.at, { w: 874, h: 402 });
    expect(p.fit.check()).toBe(true);
    expect(p.fitted()).toEqual({ w: 874, h: 402, ratio: 3 });
    expect(p.fit.fits).toBe(2);
    expect(p.fit.check()).toBe(false);
  });

  it('isn’t fooled by an event that comes before the size does', () => {
    const p = page(402, 874);
    p.fit.check();
    const told: (() => void)[] = [];
    const listener = (_: string, f: () => void) => told.push(f);
    p.fit.watch(
      { addEventListener: listener, visualViewport: { addEventListener: listener } } as unknown as Window,
      { addEventListener: listener, getElementById: () => null } as unknown as Document,
    );
    // Turned: the events come first, with the old size still there, and then nothing more is said.
    for (const f of told) f();
    expect(p.fitted()).toMatchObject({ w: 402, h: 874 });
    Object.assign(p.at, { w: 874, h: 402 });
    expect(p.fit.check(), 'the next frame’s look').toBe(true);
    expect(p.fitted()).toMatchObject({ w: 874, h: 402 });
  });

  it('follows two changes one after the other, and a change of the screen’s pixels alone', () => {
    const p = page(402, 874);
    p.fit.check();
    Object.assign(p.at, { w: 874, h: 402 });
    p.fit.check();
    Object.assign(p.at, { w: 402, h: 760 });
    p.fit.check();
    expect(p.fitted()).toMatchObject({ w: 402, h: 760 });
    p.at.ratio = 2;
    expect(p.fit.check()).toBe(true);
  });
});

describe('how often the page is asked its size', () => {
  const FRAME = 1000 / 60;

  /** A page that counts how often it is measured, with frames drawn on a clock of its own. */
  function drawn() {
    const at: ScreenSize = { w: 402, h: 874, ratio: 3 };
    let [now, asked] = [1000, 0];
    const fit = new ScreenFit(
      () => {},
      () => (asked++, { ...at }),
      () => now,
    );
    const told: (() => void)[] = [];
    const listener = (_: string, f: () => void) => told.push(f);
    fit.watch(
      { addEventListener: listener, visualViewport: { addEventListener: listener } } as unknown as Window,
      { addEventListener: listener, getElementById: () => null } as unknown as Document,
    );
    return {
      at,
      fit,
      /** Draws frames for so many ms: how often the page was asked meanwhile. */
      draw: (ms: number) => {
        const was = asked;
        for (const end = now + ms; now < end; now += FRAME) fit.frame(now);
        return asked - was;
      },
      /** What the browser says when the size may have changed. */
      say: () => told[0]!(),
    };
  }

  it('a few times a second while nothing is going on, not every frame', () => {
    const p = drawn();
    p.draw(3000);
    expect(p.draw(10_000)).toBeLessThanOrEqual(52);
  });

  it('a turn nobody tells of is seen within a quarter of a second all the same', () => {
    const p = drawn();
    p.draw(10_000);
    Object.assign(p.at, { w: 874, h: 402 });
    p.draw(250);
    expect(p.fit.size).toEqual({ w: 874, h: 402, ratio: 3 });
    // The bars going after it, as said by nobody either, are followed at once.
    Object.assign(p.at, { h: 340 });
    p.draw(FRAME);
    expect(p.fit.size.h).toBe(340);
  });

  it('after a word from the browser every frame looks, so a size that comes in late is taken at once', () => {
    const p = drawn();
    p.draw(10_000);
    p.say();
    p.draw(900);
    expect(p.fit.size.w, 'still upright: the word came first').toBe(402);
    Object.assign(p.at, { w: 874, h: 402 });
    p.draw(FRAME);
    expect(p.fit.size.w).toBe(874);
  });
});

describe('the game’s box over the part of the page on show', () => {
  it('fills the page while all of it shows, a fraction of a pixel out or not', () => {
    expect(boxOnShow(402, { top: 0, height: 402, scale: 1 })).toBeNull();
    expect(boxOnShow(402, { top: 0.3, height: 401.5, scale: 1 })).toBeNull();
  });

  it('stands lower and shorter where Safari left the page taller than the screen', () => {
    expect(boxOnShow(365, { top: 85, height: 280, scale: 1 })).toEqual({ top: 85, height: 280 });
    expect(boxOnShow(365, { top: 0, height: 280, scale: 1 })).toEqual({ top: 0, height: 280 });
  });

  it('leaves a page zoomed by hand alone', () => {
    expect(boxOnShow(402, { top: 90, height: 201, scale: 2 })).toBeNull();
  });
});
