import { describe, expect, it } from 'vitest';
import { BattleFollow, fightingAt, type View } from '../../src/client/battleFollow';
import type { BattleUnitView } from '../../src/sim/battle/types';

/** The camera stays with the fighting; it jumped once and left the player looking at an empty road. */

const unit = (id: number, side: 0 | 1, x: number, state: 0 | 1 | 2 = 0): BattleUnitView => ({
  id,
  kind: 'tank',
  side,
  x,
  z: 825,
  y: 0,
  yaw: 0,
  aim: 0,
  hp: 1,
  state,
});
const raid = (x: number) => ({ units: [unit(-1, 0, x), unit(-2, 0, x + 8), unit(9, 1, 400)] });
const view: View = { x: 500, z: 500, distance: 600, yaw: 0.4, tilt: 0.2 };

describe('following the fighting', () => {
  it('keeps the raiders in the middle as they drive on, at the player’s own turn and zoom', () => {
    const f = new BattleFollow();
    let cam = f.start(raid(-65), view)!;
    expect(cam).toMatchObject({ x: -61, z: 825, yaw: 0.4, tilt: 0.2, distance: 120 });
    for (let x = -65; x < 74; x += 2) {
      cam = f.aim(raid(x), cam)!;
      expect(Math.abs(cam.x - (x + 4))).toBeLessThan(5);
    }
    // Zoomed and turned by the player: still following, from there.
    cam = f.aim(raid(80), { ...cam, x: cam.x + 3, distance: 260, yaw: 1 })!;
    expect(cam).toMatchObject({ x: 84, distance: 260, yaw: 1 });
    expect(f.on).toBe(true);
  });

  it('lets go when the player moves the map, and when the battle is over', () => {
    const f = new BattleFollow();
    const cam = f.start(raid(0), view)!;
    expect(f.aim(raid(2), { ...cam, x: cam.x + 25 })).toBeNull();
    expect(f.on).toBe(false);
    const again = f.start(raid(0), view)!;
    expect(f.aim(null, again)).toBeNull();
    expect(f.on).toBe(false);
    expect(f.start(null, view)).toBeNull();
    expect(f.on).toBe(false);
  });

  it('looks at the raiders still in it, then at whoever is left', () => {
    expect(fightingAt({ units: [unit(-1, 0, 0, 2), unit(-2, 0, 100), unit(9, 1, 400)] })!.x).toBe(100);
    expect(fightingAt({ units: [unit(-1, 0, 0, 2), unit(9, 1, 400)] })!.x).toBe(400);
    expect(fightingAt({ units: [] })).toBeNull();
  });
});
