import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Fingers } from '../src/ui/builder/fingers';
import type { Studio } from '../src/ui/builder/studio';
import { Hands } from '../src/ui/inside/hands';
import type { RoomStage } from '../src/ui/inside/stage';

/**
 * A finger the phone took away without a word (its share sheet, a call, the way home): the next one alone on the glass
 * starts afresh, in a room and in the builder. (The street and the map: e2e/iphone-round.spec.ts, cameraTouch.test.ts.)
 */
const saved = { window: globalThis.window, document: globalThis.document };
beforeAll(() => {
  const none = { addEventListener: () => {}, removeEventListener: () => {}, innerWidth: 874 };
  Object.assign(globalThis, {
    window: { ...none, setTimeout, clearTimeout },
    document: { activeElement: null },
  });
});
afterAll(() => void Object.assign(globalThis, saved));

function glass() {
  const on = new Map<string, ((e: unknown) => void)[]>();
  const el = {
    addEventListener: (type: string, fn: (e: unknown) => void) => on.set(type, [...(on.get(type) ?? []), fn]),
    removeEventListener: () => {},
    setPointerCapture: () => {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 874, height: 402 }),
  } as unknown as HTMLElement;
  const send = (type: string, pointerId: number, clientX: number, clientY: number, isPrimary = true) => {
    const e = { type, pointerId, clientX, clientY, isPrimary, pointerType: 'touch', button: 0, timeStamp: 0 };
    for (const fn of on.get(type) ?? []) fn(e);
  };
  return { el, send };
}

describe('a finger lost on the way', () => {
  it('in a room, the next thumb walks', () => {
    const { el, send } = glass();
    const stick = { x: 0, y: 0, held: false };
    const looked: number[] = [];
    const controls = { stick, look: (x: number) => looked.push(x), release: () => {} };
    new Hands(el, { controls, leftHanded: false, aim: () => null } as unknown as RoomStage);
    send('pointerdown', 1, 150, 300);
    send('pointermove', 1, 150, 250);
    expect(stick).toMatchObject({ held: true, y: expect.closeTo(1, 1) as number });
    // (Never lifted.) Another thumb, alone.
    send('pointerdown', 2, 160, 300);
    expect(stick.held, 'the first is let go of').toBe(false);
    send('pointermove', 2, 210, 300);
    expect(stick).toMatchObject({ held: true, x: expect.closeTo(1, 1) as number });
    // And a second beside it is a second still: it turns the room, and the thumb walks on.
    send('pointerdown', 3, 700, 200, false);
    send('pointermove', 3, 740, 200, false);
    expect(looked.length).toBeGreaterThan(0);
    expect(stick.held).toBe(true);
  });

  it('in the builder, the next finger turns the building and pinches with nobody', () => {
    const { el, send } = glass();
    const did = { turned: 0, zoomed: 0 };
    const view = {
      ...{ stop: () => {}, slide: () => {}, glide: () => {} },
      orbit: () => did.turned++,
      zoom: () => did.zoomed++,
    };
    const studio = { session: { carrying: false }, view, onHand: () => false, pickAt: () => -1 };
    new Fingers(el, studio as unknown as Studio);
    send('pointerdown', 1, 300, 200);
    send('pointermove', 1, 340, 200);
    expect(did).toEqual({ turned: 1, zoomed: 0 });
    send('pointerdown', 2, 500, 200);
    send('pointermove', 2, 540, 200);
    expect(did).toEqual({ turned: 2, zoomed: 0 });
    // Two at once pinch, as ever.
    send('pointerdown', 3, 600, 200, false);
    send('pointermove', 3, 660, 200, false);
    expect(did.zoomed).toBe(1);
  });
});
