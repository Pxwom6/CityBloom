import { describe, expect, it } from 'vitest';
import { readLastRoom } from '../src/client/lastRoom';

/** The way back to a friends' room from the main menu, as this browser kept it. */
describe('the last room', () => {
  const now = 1_800_000_000_000;
  const HOUR = 3_600_000;
  const kept = (r: object) =>
    JSON.stringify({ invite: '7KQ2MX', city: 'Port Mates', host: 'Ada', at: now, ...r });

  it('leads back for two weeks to a room online, and for two hours to one in a friend’s browser', () => {
    expect(readLastRoom(kept({}), now + 5_000)).toEqual({
      invite: '7KQ2MX',
      city: 'Port Mates',
      host: 'Ada',
      at: now,
    });
    expect(readLastRoom(kept({}), now + 13 * 24 * HOUR)).not.toBeNull();
    expect(readLastRoom(kept({}), now + 15 * 24 * HOUR)).toBeNull();
    const p2p = { invite: 'A7KQ2M-BCDF-GHJK-MNPQ' };
    expect(readLastRoom(kept(p2p), now + HOUR)?.invite).toBe(p2p.invite);
    expect(readLastRoom(kept(p2p), now + 3 * HOUR)).toBeNull();
    expect(readLastRoom(kept({ host: null }), now)?.host).toBeNull();
  });

  it('is nothing when the record isn’t one', () => {
    for (const raw of [null, '', '{', 'null', '7', '[]', '{}', kept({ invite: 'nope' }), kept({ at: 'x' })])
      expect(readLastRoom(raw, now), String(raw)).toBeNull();
    // (A room in a browser without its key can't be found; a clock set back an age isn't believed.)
    expect(readLastRoom(kept({ invite: 'A7KQ2M' }), now)).toBeNull();
    expect(readLastRoom(kept({ at: now + 9 * HOUR }), now)).toBeNull();
    expect(readLastRoom(kept({ city: 7, host: '' }), now)).toMatchObject({
      city: 'the city',
      host: 'a friend',
    });
  });
});
