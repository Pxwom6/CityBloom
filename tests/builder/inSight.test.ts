import { describe, expect, it } from 'vitest';
import { comeRound } from '../../src/builder/comeRound';
import type { Eye } from '../../src/builder/place';
import { BuilderSession } from '../../src/builder/session';
import { facing, onWall } from '../../src/builder/shapes';
import { blankPlot } from '../../src/builder/starts';

/** How squarely a wall looks at a player who looks that way (1: straight on; below 0: from behind). */
const seen = (yaw: number, turn: number) => {
  const [nx, nz] = facing(turn);
  return nx * -Math.sin(yaw) + nz * -Math.cos(yaw);
};

describe('the view comes round to a piece put on a wall that looks away', () => {
  it('leaves the view alone for a wall in sight', () => {
    expect(comeRound(0.5, 0)).toBeNull();
    for (let turn = 0; turn < 8; turn++)
      for (let yaw = -7; yaw < 7; yaw += 0.3)
        expect(comeRound(yaw, turn) === null).toBe(seen(yaw, turn) > 0.1);
  });

  it('shows any other a little from one side, the short way round', () => {
    let turned = 0;
    for (let turn = 0; turn < 8; turn++)
      for (let yaw = -7; yaw < 7; yaw += 0.3) {
        const to = comeRound(yaw, turn);
        if (to === null) continue;
        turned++;
        expect(seen(to, turn)).toBeGreaterThan(0.8);
        expect(Math.abs(to - yaw)).toBeLessThanOrEqual(Math.PI);
      }
    expect(turned).toBeGreaterThan(50);
  });
});

describe('a balcony put on by a tap', () => {
  const eye: Eye = [-Math.sin(0.5), -Math.cos(0.5)];
  const on = (...tiles: string[]) => {
    const s = new BuilderSession(blankPlot(16, 16));
    for (const t of tiles) expect(s.tap(t, eye), t).toBe(true);
    return s.recipe.pieces.filter((u) => ['balcony', 'flat_balcony', 'flat_teacup'].includes(u.p));
  };

  it('goes upstairs in a house of two blocks, one on the other, and not over the front door', () => {
    for (const t of ['balcony', 'balcony-door', 'teacup']) {
      const [b] = on('block', 'block-round', 'door', t);
      // (A block is a storey of three metres and a half.)
      expect(b!.at[1], t).toBeGreaterThan(3.5);
      expect(seen(0.5, b!.turn ?? 0), t).toBeGreaterThan(0.3);
    }
  });

  it('never goes in front of another', () => {
    const [a, b] = on('block', 'block', 'balcony', 'balcony-door');
    const [p, q] = [onWall(a!), onWall(b!)];
    const over = p.u0 < q.u1 && p.u1 > q.u0 && p.y0 < q.y1 && p.y1 > q.y0;
    expect((a!.turn ?? 0) === (b!.turn ?? 0) && over).toBe(false);
  });
});
