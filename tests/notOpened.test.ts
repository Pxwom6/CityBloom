import { describe, expect, it } from 'vitest';
import { notOpened } from '../src/client/notOpened';

const got = { opened: false, arrived: false, newer: false, map: false, editMap: false };
const ask = (address: string, more: Partial<typeof got> = {}) =>
  notOpened(new URLSearchParams(address), { ...got, ...more });

describe('what an address asked for and didn’t get (never an empty city in its place)', () => {
  it('is said on the main menu, at the screen to try again from', () => {
    expect(ask('scenario=brink')).toEqual({
      text: 'That scenario didn’t download. Check your connection, then try again.',
      sub: 'play',
      screen: 'scenarios',
      query: '?screen=scenarios&pick=brink',
    });
    expect(ask('lesson=traffic')).toMatchObject({ sub: 'play', screen: 'learn' });
    expect(ask('workshop=1')).toMatchObject({ sub: 'create', screen: null });
    expect(ask('load=s1')).toEqual({
      text: 'That save couldn’t be found in this browser.',
      sub: 'play',
      screen: 'load',
    });
    expect(ask('load=s1', { arrived: true })?.text).toBe('That save wouldn’t open.');
    expect(ask('load=s1', { arrived: true, newer: true })?.text).toBe(
      'That save is from a newer version of the game. Reload the page to update, then open it again.',
    );
    expect(ask('scenario=brink', { arrived: true })?.text).toBe('That scenario wouldn’t open.');
    // A new city on one of the player's maps, and a map to edit.
    expect(ask('new=1&map=m1')).toMatchObject({ sub: 'create', screen: 'maps' });
    expect(ask('editor=m1')).toMatchObject({ sub: 'create', screen: 'maps' });
  });

  it('is nothing when it came, or when nothing was asked for', () => {
    for (const address of ['scenario=brink', 'lesson=traffic', 'workshop=1', 'load=s1'])
      expect(ask(address, { opened: true, arrived: true }), address).toBeNull();
    expect(ask('new=1&map=m1', { map: true })).toBeNull();
    expect(ask('editor=m1', { editMap: true })).toBeNull();
    for (const address of ['', 'new=1&name=Brookton', 'editor=new&flat=1', 'seed=x&paused=1', 'join=ABC'])
      expect(ask(address), address).toBeNull();
  });
});
