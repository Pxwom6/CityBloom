/**
 * Riding with a bus heading straight down the map, the view whirled round it several times a second:
 * its heading read as half a turn one frame and minus half a turn the next.
 */
import { describe, expect, it } from 'vitest';
import { FollowHeading } from '../src/client/followHeading';

const FRAME = 1 / 60;

describe('the follow camera’s heading', () => {
  it('is steady behind something driving straight, whichever way it goes', () => {
    for (let way = 0; way < 16; way++) {
      const a = (way / 16) * Math.PI * 2;
      const f = new FollowHeading(0, 0, a);
      let last = f.yaw;
      let most = 0;
      for (let i = 1; i < 600; i++) {
        // A hair's breadth of drift either side, as a bus's place on its road has.
        const drift = (i % 2 ? 1 : -1) * 1e-9;
        f.move(-Math.sin(a) * 0.24 * i + drift, -Math.cos(a) * 0.24 * i + drift, FRAME);
        most = Math.max(most, Math.abs(f.yaw - last));
        last = f.yaw;
      }
      expect(most, `heading ${way}/16 of a turn`).toBeLessThan(1e-3);
    }
  });

  it('takes a corner the short way, on past half a turn', () => {
    const f = new FollowHeading(0, 0, Math.PI);
    let x = 0;
    let z = 0;
    // Down the map, then a right turn (to the west): a quarter turn of the camera, not three.
    for (let i = 0; i < 120; i++) f.move(x, (z += 0.24), FRAME);
    const before = f.yaw;
    let most = 0;
    let last = before;
    for (let i = 0; i < 240; i++) {
      f.move((x -= 0.24), z, FRAME);
      most = Math.max(most, Math.abs(f.yaw - last));
      last = f.yaw;
    }
    expect(Math.abs(f.yaw - before)).toBeCloseTo(Math.PI / 2, 1);
    expect(most).toBeLessThan(0.2);
  });

  it('holds its last heading while what it follows stands still', () => {
    const f = new FollowHeading(0, 0, 0);
    for (let i = 1; i < 120; i++) f.move(0.24 * i, 0, FRAME);
    const yaw = f.yaw;
    for (let i = 0; i < 600; i++) f.move(0.24 * 119, 0, FRAME);
    expect(f.yaw).toBeCloseTo(yaw, 3);
  });
});
