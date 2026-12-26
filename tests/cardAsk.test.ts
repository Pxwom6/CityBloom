import { h, render } from 'preact';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Presses } from '../src/client/presses';
import type { Game } from '../src/game';
import { GameContext } from '../src/ui/hooks';
import { CardAsk } from '../src/ui/menus/Saves';
import { miniPage, type MiniNode } from './miniPage';

/** "Replace it?" on a save's card: its Overwrite stands where the button that asked was. */
describe('a saved city written over, or deleted', () => {
  let page: MiniNode;
  let now = 0;
  let gone = 0;
  const presses = new Presses(() => now);
  const ask = () =>
    render(
      h(GameContext.Provider, {
        value: { presses } as unknown as Game,
        children: h(CardAsk, {
          ask: 'Replace it?',
          yes: 'Overwrite',
          yesTestid: 'yes',
          asker: 'asker',
          onYes: () => void gone++,
          no: () => {},
        }),
      }),
      page as never,
    );
  /** A finger on Yes at `t`, whose click the page gets to `late` ms after. */
  const tap = (t: number, late = 0) => {
    presses.press({ clientX: 206, clientY: 662, timeStamp: t, pointerType: 'touch' }, true);
    now = t + late;
    page.find('yes')!.fire('click', { timeStamp: t + 40 });
  };

  beforeEach(() => {
    page = miniPage();
    vi.stubGlobal('window', { addEventListener() {}, removeEventListener() {} });
    gone = 0;
  });
  afterEach(() => void vi.unstubAllGlobals());

  it('never by the second tap of the double tap that asked, however busy the phone', () => {
    for (const late of [50, 3_000]) {
      presses.press({ clientX: 206, clientY: 662, timeStamp: 10_000, pointerType: 'touch' }, true);
      ask();
      tap(10_180, late);
      expect(gone, `heard ${late} ms later`).toBe(0);
      render(null, page as never);
    }
  });

  it('by a tap that was meant, and by the keys', () => {
    presses.press({ clientX: 206, clientY: 662, timeStamp: 20_000, pointerType: 'touch' }, true);
    ask();
    tap(20_900, 50);
    expect(gone).toBe(1);
    // Enter, on the button the arrows or Tab went to.
    presses.key();
    page.find('yes')!.fire('click', { timeStamp: 21_000 });
    expect(gone).toBe(2);
  });
});
