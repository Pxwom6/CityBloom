import { expect, it, vi } from 'vitest';
import { AfterCard } from '../src/client/afterCard';

/** On a phone's small screen a card that asks something comes first, and the notices after it. */

it('news waits for the answer, the newest two of it, and what is urgent never does', () => {
  let card = true;
  const after = new AfterCard(() => card);
  const said: string[] = [];
  const say = (what: string, urgent = false, at = 0) => after.say(urgent, () => said.push(what), at);
  say('Town Day would be next month.');
  say('A new shop.');
  say('Fire!', true);
  say('A crime.');
  after.look(1_000);
  expect(said).toEqual(['Fire!']);
  card = false;
  after.look(9_000);
  expect(said).toEqual(['Fire!', 'A new shop.', 'A crime.']);
  after.look(9_100);
  expect(said).toHaveLength(3);
  // With no card there it is said at once.
  say('The market is open.');
  expect(said.at(-1)).toBe('The market is open.');
});

it('what is no news any more when the card goes is only in the list', () => {
  let card = true;
  const after = new AfterCard(() => card);
  const [old, fresh] = [vi.fn(), vi.fn()];
  after.say(false, old, 0);
  after.say(false, fresh, 60_000);
  card = false;
  after.look(90_000);
  expect(old).not.toHaveBeenCalled();
  expect(fresh).toHaveBeenCalledOnce();
});
