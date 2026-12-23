import { expect, it } from 'vitest';
import { runFrames } from '../src/client/frameLoop';

it('one frame that can’t be drawn isn’t the last', () => {
  let waiting: ((now: number) => void) | null = null;
  const drawn: number[] = [];
  const failed: boolean[] = [];
  runFrames({
    next: (f) => void (waiting = f),
    draw: (now) => {
      if (now === 3) throw new Error('no such building');
      if (now === 4) return false;
      drawn.push(now);
      return true;
    },
    failed: (yes) => failed.push(yes),
  });
  const said: string[] = [];
  for (let now = 1; now <= 6; now++) {
    const f = waiting!;
    waiting = null;
    try {
      f(now);
    } catch (e) {
      said.push((e as Error).message);
    }
  }
  expect(drawn).toEqual([1, 2, 5, 6]);
  // (The fourth was skipped, by the frame cap: that says nothing of how drawing goes.)
  expect(failed).toEqual([false, false, true, false, false]);
  expect(said, 'the problem reports hear of it').toEqual(['no such building']);
});
