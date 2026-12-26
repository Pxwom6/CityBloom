import { afterEach, describe, expect, it, vi } from 'vitest';
import { steady } from '../src/client/paperPicture';
import type { Game } from '../src/game';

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
});
