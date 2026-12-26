import { afterEach, describe, expect, it, vi } from 'vitest';
import { steady } from '../src/client/paperPicture';
import { Game } from '../src/game';

/** When the newspaper's photographer may borrow the view for a moment (`steady`). */
describe('a picture for the newspaper', () => {
  afterEach(() => vi.unstubAllGlobals());

  const page = (over: object = {}) =>
    ({
      ...{ photo: null, street: null, seat: null, makingVideo: false, timelapse: { busy: false } },
      renderer: {
        controller: { isDragging: false, fingers: 0, gliding: false },
        resting: false,
        buildings: { paintwork: { trying: false } },
      },
      ...over,
    }) as unknown as Game;

  it('is taken over a quiet map, and not while the player walks, or sits on a ride', () => {
    vi.stubGlobal('document', { visibilityState: 'visible' });
    expect(steady(page())).toBe(true);
    expect(steady(page({ street: {} }))).toBe(false);
    // (It would have been the inside of the haunted house on the front page.)
    expect(steady(page({ seat: {} }))).toBe(false);
  });

  it('nor does the friends’ region get one then: it keeps the last', () => {
    const drew = vi.fn();
    const over = (o: object) =>
      Game.prototype.thumbnail.call({ ...page(o), renderer: { frame: drew } } as never);
    for (const o of [{ street: {} }, { seat: {} }, { photo: {} }]) expect(over(o)).toBe(null);
    expect(drew).not.toHaveBeenCalled();
    // (Over the map it draws one; there is no canvas here to keep it on.)
    over({});
    expect(drew).toHaveBeenCalledTimes(1);
  });
});
