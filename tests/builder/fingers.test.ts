import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Fingers } from '../../src/ui/builder/fingers';
import type { Studio } from '../../src/ui/builder/studio';

/** Fingers on the builder's view, made by hand on a stand-in canvas: what a piece held on to does. */

type Kind = 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel';
function hands() {
  const on = new Map<string, (e: unknown) => void>();
  const el = {
    addEventListener: (k: string, fn: (e: unknown) => void) => on.set(k, fn),
    removeEventListener: (k: string) => on.delete(k),
    getBoundingClientRect: () => ({ left: 0, top: 0 }),
    setPointerCapture: () => undefined,
  };
  const did: string[] = [];
  const say =
    (what: string, back?: unknown) =>
    (...a: number[]) => (did.push([what, ...a].join(' ')), back);
  const studio = {
    session: { carrying: false, select: say('select') },
    view: { stop: () => undefined, zoom: () => undefined, slide: () => undefined, orbit: () => undefined },
    onHand: () => false,
    pickAt: () => 3,
    lift: say('lift', true),
    carryTo: say('carry'),
    drop: say('drop'),
    cancel: say('cancel'),
    letGo: say('let go'),
    play: () => undefined,
  };
  const f = new Fingers(el as unknown as HTMLElement, studio as unknown as Studio);
  let t = 0;
  const finger = (kind: Kind, x: number, y: number, id = 1) =>
    on.get(kind)!({ pointerId: id, pointerType: 'touch', button: 0, clientX: x, clientY: y, timeStamp: ++t });
  return { f, did, finger };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('window', globalThis);
  vi.stubGlobal('document', { activeElement: null });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('a piece held on to', () => {
  it('stays where it stands until the finger goes somewhere with it', () => {
    const { did, finger } = hands();
    finger('pointerdown', 100, 100);
    vi.advanceTimersByTime(500);
    // (No finger is quite still.)
    finger('pointermove', 102, 99);
    finger('pointermove', 97, 103);
    expect(did).toEqual(['select 3', 'lift 100 100']);
    finger('pointerup', 97, 103);
    expect(did.slice(2)).toEqual(['drop']);
  });

  it('comes along once it does', () => {
    const { did, finger } = hands();
    finger('pointerdown', 100, 100);
    vi.advanceTimersByTime(500);
    finger('pointermove', 100, 120);
    finger('pointermove', 101, 121);
    finger('pointerup', 101, 121);
    expect(did.slice(2)).toEqual(['carry 100 120', 'carry 101 121', 'drop']);
  });

  it('is let go of by a second finger, or the page going', () => {
    const two = hands();
    two.finger('pointerdown', 100, 100);
    vi.advanceTimersByTime(500);
    two.finger('pointerdown', 200, 100, 2);
    expect(two.did.slice(2)).toEqual(['cancel']);
    const gone = hands();
    gone.finger('pointerdown', 100, 100);
    vi.advanceTimersByTime(500);
    gone.f.stop();
    expect(gone.did.slice(2)).toEqual(['let go']);
  });
});
