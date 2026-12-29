import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { RoomStage } from '../../src/ui/inside/stage';
import { Words } from '../../src/ui/inside/words';

/**
 * What is said in a room goes with what it is about as the room is turned, and stops at a button: placed just clear of
 * the big one, its corner came to lie on it a moment later (December 2026).
 */
type Box = [number, number, number, number];
const rect = ([left, top, right, bottom]: Box) => ({ left, top, right, bottom });
const at = (box: Box) => ({ getBoundingClientRect: () => rect(box) });

let now = 0;
beforeEach(() => vi.stubGlobal('performance', { now: () => now }));
afterEach(() => vi.unstubAllGlobals());

/** An iPhone held sideways: a jump, a wave and a dance in a row, and (or not yet) the button for what is in reach. */
function room(act: Box | null) {
  const there = { act };
  const row: Box = [640, 288, 848, 372];
  const buttons = [[640, 318, 694, 372], [702, 318, 756, 372], [764, 288, 848, 372]] as Box[]; // prettier-ignore
  const root = {
    dataset: {},
    getBoundingClientRect: () => rect([0, 0, 874, 402]),
    querySelectorAll: () => [...buttons, ...(there.act ? [there.act] : [])].map(at),
    querySelector: (q: string) =>
      q === '.ins-row' ? at(row) : q === '.ins-act' && there.act ? at(there.act) : null,
  } as unknown as HTMLElement;
  const spot: [number, number] = [660, 240];
  const stage = {
    said: { n: 1, over: { who: 'x' } },
    over: () => [...spot],
    eye: { x: 0, y: 0, z: 0 },
    inUse: [1],
    coming: () => ({ toys: [], rest: [] }),
    framesOf: () => [],
    bodies: [],
    free: { x: 62, y: 70, w: 750, h: 320 },
  } as unknown as RoomStage;
  const el = {
    ...{ offsetWidth: 236, offsetHeight: 32, dataset: {} as Record<string, string> },
    ...{ style: { setProperty() {} }, toggleAttribute() {} },
  } as unknown as HTMLElement;
  return { words: new Words(root), stage, el, spot, there, taken: buttons };
}

it('what is said in a room goes with its toy, and never on to a button', () => {
  for (const act of [null, [780, 224, 848, 276] as Box]) {
    // (Nothing is there yet, or a short word, and a long one may come: the place it will have is kept free.)
    const kept: Box = [848 - 224, 288 - 64, 848, 288];
    const { words, stage, el, spot, taken } = room(act);
    const first = words.place(stage, el)!;
    let went = 0;
    for (let k = 1; k <= 60; k++) {
      // The room turns under it: what it is about goes down the picture and to the right, and back up again.
      const way = k <= 30 ? k : 60 - k;
      [spot[0], spot[1]] = [660 + way * 2, 240 + way * 1.5];
      (stage.eye as { x: number }).x = way * 0.01;
      now += 30;
      const [l, t, r, b] = words.place(stage, el)!;
      went = Math.max(went, Math.hypot(l - first[0], t - first[1]));
      for (const [x0, y0, x1, y1] of [...taken, kept])
        expect(
          l < x1 && r > x0 && t < y1 && b > y0,
          `${[l, t, r, b].join()} on ${[x0, y0, x1, y1].join()}`,
        ).toBe(false);
    }
    expect(went, 'it goes along').toBeGreaterThan(8);
    const last = words.place(stage, el)!;
    expect(Math.hypot(last[0] - first[0], last[1] - first[1])).toBeLessThan(1);
  }
});

it('nor does a button that comes to say more come to lie on what is said', () => {
  // “Sit down” is in reach as somebody taps the band, and a moment later “A cockerel with a trombone”.
  const { words, stage, el, there } = room([780, 224, 848, 276]);
  words.place(stage, el);
  there.act = [630, 224, 848, 276];
  for (let k = 0; k < 20; k++) {
    now += 60;
    const [l, t, r, b] = words.place(stage, el)!;
    const [x0, y0, x1, y1] = there.act;
    expect(l < x1 && r > x0 && t < y1 && b > y0, `${[l, t, r, b].join()} on it`).toBe(false);
  }
});
